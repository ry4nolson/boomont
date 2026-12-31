//! getting out of a jam: around a wreck, or back and forth till it's pointed home
use crate::drive::*;
use crate::math::*;
use crate::near::{any, body, GONE, OUT, PERSON};
use crate::roads::{dead_end, pieces, same, Seg, R};
use std::cell::RefCell;
use std::rc::Rc;

#[link(wasm_import_module = "g")]
unsafe extern "C" {
    /// anything there that wouldn't just fall over? wall() in bump.js
    pub fn wall(who: usize, x: f64, y: f64, a: f64) -> i32;
    /// would sitting there put it in something? blocked() in bump.js
    fn blocked(who: usize, x: f64, y: f64, a: f64) -> i32;
    /// look around once, as far as `reach`, then ask as many times as you want
    fn scene(who: usize, reach: f64); fn touches(who: usize, x: f64, y: f64, a: f64) -> i32;
    pub fn ground(x: f64, y: f64, z: f64) -> f64;
    /// back to a lane, if there's one it can get to. npc.js does the looking and comes right back to resume()
    fn rejoin(who: usize) -> i32;
}

/// around a wreck, or somebody parked in the road. never into a car coming the other way
pub fn pass(a: usize, o: usize, wide: bool) -> bool {
    let d = drive(a); let l = d.legs[d.cur].clone(); let (fx, fy) = facing(a); let (me, b, ang) = (*body(a), *body(o), ride(a).a); let (dx, dy) = (b.x - me.x, b.y - me.y); let lat = -dx * fy + dy * fx + d.sh; let s = sin(ride(o).a - ang).abs(); let hw = s * len(o) / 2.0 + (1.0 - s) * wid(o) / 2.0;
    let need = hw + wid(a) / 2.0 + if is(a, CALL) { 0.3 } else { 0.7 }; let edge = l.r.w / 2.0 - wid(a) / 2.0 + if !wide { 0.0 } else if rush(a) { 4.6 } else { 2.8 }; let ahead = dx * fx + dy * fy; let at = l.off(); let (left, right) = (lat - need, lat + need); let sh = d.sh;
    let mut opts: Vec<f64> = vec![]; if at + left >= -edge { opts.push(left); } if at + right <= edge + 0.6 { opts.push(right); } opts.sort_by(|p, q| p.abs().total_cmp(&q.abs()));
    for to in opts {
        if !l.r.one && at + to < wid(a) / 2.0 && any(a, me.x + fx * 25.0, me.y + fy * 25.0, 40.0, |n, q| { if boss(n) == o || q.is(PERSON) { return false; } let r = ride(n); let (ox, oy) = facing(n); hypot(r.vx, r.vy) > 1.0 && ox * fx + oy * fy < -0.5 && (q.x - me.x) * fx + (q.y - me.y) * fy > 0.0 }) { continue; }
        // anybody already sitting where we'd be going by? people walking by will move. anybody else on foot might not, you included
        if any(a, b.x - fy * (to - lat), b.y + fx * (to - lat), 9.0, |n, q| {
            if boss(n) == o || q.is(OUT | GONE) || q.is(PERSON) && (q.is(WALKS) || !wide) || (q.z - me.z).abs() > 3.0 { return false; } let (ex, ey) = (q.x - me.x, q.y - me.y); let (al, la) = (ex * fx + ey * fy - ahead, -ex * fy + ey * fx + sh);
            let (ql, qw) = if q.is(PERSON) { (3.0, 0.5) } else { let s = sin(ride(n).a - ang).abs(); let c = 1.0 - s; (s * wid(n) / 2.0 + c * len(n) / 2.0, s * len(n) / 2.0 + c * wid(n) / 2.0) }; al.abs() < len(a) / 2.0 + ql && (la - to).abs() < wid(a) / 2.0 + qw + 0.2
        }) { continue; }
        if !wide && l.r.lanes().len() > 1 && !clear(a, to - sh) { continue; } // somebody's coming up in the next lane
        // up on the grass: nothing hard from here to past them
        if wide && (at + to).abs() > l.r.w / 2.0 - wid(a) / 2.0 { let mut k = 3.0; let mut bad = false; while k < ahead + 7.0 { if unsafe { wall(a, me.x + fx * k - fy * (to - sh), me.y + fy * k + fx * (to - sh), ang) } != 0 { bad = true; break; } k += 2.0; } if bad { continue; } }
        let d = drive(a); d.around = Some(who(o)); d.to = to; return true;
    }
    false
}

/// one: just back up. g is which gear, w is where the wheel's going, go is how far this roll is and far is how much of it's done
struct Turn { one: bool, did: bool, back: f64, to: f64, wait: f64, g: f64, w: f64, go: f64, far: f64, t: f64, dud: u32, no: Option<u32>, think: Option<Plan> }
#[derive(Clone)]
pub struct Flip(Rc<RefCell<Turn>>);
impl Flip { pub fn back(&self) -> bool { self.0.borrow().g < 0.0 } }

/// no way by. work it back and forth like anybody would till it's pointed home. on a one way it only backs up, to get a run at going around.
/// it's still only steering and rolling, and it never rolls into anything. nobody gets to drive through what's in the way
#[unsafe(no_mangle)]
pub extern "C" fn turn_back(a: usize) -> i32 {
    if !drives(a) || drive(a).path.is_none() { return 0; } let d = drive(a); if d.flip.is_some() { return 1; } if d.rest > 0.0 || mate(a).is_some() { return 0; } // nobody's turning a trailer around in the street
    if path(a).rail.iter().any(|q| q.dumb > 0.0 && q.end > d.s && q.line < d.s + 80.0) { return 0; } // everybody knows the stupid light takes forever. turning around there only plugs it up, and whatever's in the road gets dragged off
    let l = &d.legs[d.cur]; let p = d.cur.checked_sub(1).map(|i| &d.legs[i]); let out = if p.is_some_and(|p| p.uturn) && d.s - path(a).start[d.cur] < 16.0 { 1.0 } else { -1.0 }; // halfway around the end of a dead end, home is the way it was going
    begin(a, l.r.one, 7.0, atan2(l.fx * out, -l.fy * out)); wheel_out(a); 1
}
/// the one in front needs to back up and we're on their bumper
pub fn give_room(a: usize) { let d = drive(a); if d.flip.is_none() && !(d.rest > 0.0) && mate(a).is_none() { begin(a, true, 4.0, 0.0); } }
fn begin(a: usize, one: bool, back: f64, to: f64) {
    let (d, r) = (drive(a), ride(a)); d.flip = Some(Flip(Rc::new(RefCell::new(Turn { one, did: false, back, to, wait: 0.2, g: -1.0, w: 0.0, go: 0.0, far: 0.0, t: 0.0, dud: 0, no: None, think: None }))));
    r.v = 0.0; r.blink = 0.0; r.sig = 0.0; r.stuck = 0.0; d.acc = 0.0; d.stop = INF; d.lead = None; d.zip = None; d.at = None; d.inside = false; d.around = None; d.to = 0.0; d.wait_t = 0.0;
}

type Pose = [f64; 3];
/// roll it d meters with the wheel at w. d under zero is backing up
fn roll(l: f64, p: Pose, w: f64, d: f64) -> Pose { let h = p[2] + d * tan(w) / (l * 0.58); let k = l * REAR; let (fx, fy, gx, gy) = (sin(p[2]), -cos(p[2]), sin(h), -cos(h)); [p[0] - fx * k + (fx + gx) / 2.0 * d + gx * k, p[1] - fy * k + (fy + gy) / 2.0 * d + gy * k, h] }

const WHEEL: [f64; 5] = [-0.62, -0.3, 0.0, 0.3, 0.62];
const LONG: f64 = 6.0;
const BIT: f64 = 0.5;
#[derive(Clone, Copy)]
struct Move { g: f64, w: usize, go: f64, p: Pose, v: f64 }
/// looks two moves ahead: every way to turn the wheel, forward and back, how far each one goes before it's in something, and which leaves it best off.
/// it thinks a little at a time, one slice a step, so it never costs a frame.
/// the longer they're stuck the less they care about the grass
struct Plan { a: usize, l: f64, hw: f64, hl: f64, segs: Vec<Seg>, ends: Vec<[f64; 2]>, here: Pose, grass: f64, to: f64, step: u32, one: Vec<Move>, pool: Vec<Move>, best: Option<Move> }
enum Thought { More, Done(Option<Move>) }
impl Plan {
    fn new(a: usize, t: f64, to: f64) -> Plan {
        unsafe { scene(a, LONG * 2.0 + 4.0) }; let b = body(a); let segs: Vec<Seg> = pieces(b.x, b.y, 22.0).into_iter().filter(|s| s.r.drives()).collect(); let mut ends = vec![]; let mut done: Vec<R> = vec![];
        for s in &segs { if done.iter().any(|r| same(r, &s.r)) { continue; } done.push(s.r.clone()); for d in [1, -1] { if !s.r.one && dead_end(&s.r, d) { ends.push(s.r.p[if d > 0 { s.r.p.len() - 1 } else { 0 }]); } } } // a dead end's round, there's more room there than the street says
        let here = [b.x, b.y, ride(a).a]; let mut p = Plan { a, l: len(a), hw: b.hw, hl: b.hl, segs, ends, here, grass: 0.0, to, step: 0, one: vec![], pool: vec![], best: None }; p.grass = (1.6 + clamp((t - 6.0) * 0.2, 0.0, 3.5)).max(p.off(here)); p
    }
    /// how far off the pavement the worst corner is
    fn off(&self, [x, y, h]: Pose) -> f64 {
        let (c, s) = (cos(h), sin(h)); let mut m: f64 = 0.0;
        for (i, j) in [(1.0, 1.0), (1.0, -1.0), (-1.0, -1.0), (-1.0, 1.0)] {
            let (cx, cy) = (x + c * self.hw * i - s * self.hl * j, y + s * self.hw * i + c * self.hl * j); let mut b: f64 = 99.0; for q in &self.segs { b = b.min(seg(cx, cy, q) - q.r.w / 2.0); } for e in &self.ends { b = b.min(hypot(cx - e[0], cy - e[1]) - 8.5); } m = m.max(b);
        }
        m
    }
    fn hit(&self, p: Pose) -> bool { unsafe { touches(self.a, p[0], p[1], p[2]) != 0 } }
    /// no good being pointed home with your nose on somebody's door
    fn open(&self, p: Pose) -> f64 { let mut n = 0.0; while n < 5.0 { if self.hit([p[0] + sin(p[2]) * (n + 1.0), p[1] - cos(p[2]) * (n + 1.0), p[2]]) { break; } n += 1.0; } n }
    fn worth(&self, p: Pose) -> f64 { let e = turn(self.to, p[2]).abs(); -e * 3.0 + if e < 0.9 { self.open(p) * 0.5 } else { 0.0 } }
    fn moves(&self, from: Pose, g: f64, no: u32, out: &mut Vec<Move>) {
        for (w, wheel) in WHEEL.iter().enumerate() {
            if no & bit(g, w) != 0 { continue; } let mut p = from; let mut d = BIT;
            while d <= LONG { let q = roll(self.l, p, *wheel, g * BIT); if self.hit(q) || self.off(q) > self.grass + 0.01 { break; } p = q; if d == 1.0 || d == 2.5 || d == 4.0 || d == LONG { out.push(Move { g, w, go: d, p, v: 0.0 }); } d += BIT; }
        }
    }
    fn think(&mut self, f_no: u32, gear: f64) -> Thought {
        self.step += 1; let n = self.step as usize;
        match n {
            1 => {}
            2 | 3 => { let mut l = std::mem::take(&mut self.one); self.moves(self.here, if n == 2 { 1.0 } else { -1.0 }, f_no, &mut l); self.one = l; }
            4 => { for i in 0..self.one.len() { let m = self.one[i]; self.one[i].v = self.worth(m.p) - m.go * 0.04 - if m.g == gear { 0.0 } else { 0.1 }; } self.one.sort_by(|p, q| q.v.total_cmp(&p.v)); self.best = self.one.first().copied(); }
            _ => {
                if n == 5 { self.pool = self.one[..self.one.len().min(4)].to_vec(); for w in 0..WHEEL.len() { let mut b: Option<Move> = None; for m in &self.one { if m.g < 0.0 && m.w == w && b.is_none_or(|b| m.go > b.go) { b = Some(*m); } } self.pool.extend(b); } }
                let Some(&m) = self.pool.get(n - 5) else { return Thought::Done(self.best) }; let mut l = vec![]; self.moves(m.p, -m.g, 0, &mut l);
                for q in l { let v = self.worth(q.p) - (m.go + q.go) * 0.04 - 0.4; if self.best.is_none_or(|b| v > b.v) { self.best = Some(Move { v, ..m }); } }
            }
        }
        Thought::More
    }
}
fn seg(x: f64, y: f64, q: &Seg) -> f64 { seg_d2(x, y, q.a[0], q.a[1], q.b[0], q.b[1]).sqrt() }
fn bit(g: f64, w: usize) -> u32 { 1 << (w + if g > 0.0 { 5 } else { 0 }) }

pub fn maneuver(a: usize, dt: f64) {
    let (d, r) = (drive(a), ride(a)); let flip = d.flip.clone().unwrap(); let mut f = flip.0.borrow_mut(); f.t += dt; r.wheel += clamp(f.w - r.wheel, -dt * 2.4, dt * 2.4); let k = 1.0 - (dt * 5.0).min(1.0); r.pitch *= k; r.roll *= k; r.brake = (f.wait > 0.0) as i32 as f64;
    let still = || { let r = ride(a); r.v = 0.0; r.vx = 0.0; r.vy = 0.0; r.av = 0.0; }; let halt = |f: &mut Turn, t: f64| { still(); f.wait = t; f.go = 0.0; f.far = 0.0; };
    let home = |rest: f64| { let (d, r) = (drive(a), ride(a)); d.flip = None; r.v = 0.0; r.stuck = 0.0; d.wait_t = 0.0; d.rest = rest; };
    if f.wait > 0.0 { f.wait -= dt; still(); return; }
    let back = || { settle(a); let d = drive(a); let p = path(a); while d.cur > 0 && d.s < p.start[d.cur] { d.cur -= 1; } d.fails = 2.0; };
    if f.go == 0.0 { // stopped. what now?
        if f.one { if f.did { back(); home(1.5); return; } f.did = true; f.g = -1.0; f.w = 0.0; f.go = f.back; }
        else {
            let (x, y, h) = (body(a).x, body(a).y, r.a);
            if f.think.is_none() && turn(f.to, h).abs() < 0.45 && unsafe { blocked(a, x + sin(h) * 2.5, y - cos(h) * 2.5, h) } == 0 { d.flip = None; if unsafe { rejoin(a) } != 0 { let (d, r) = (drive(a), ride(a)); r.jam = 0.0; r.stuck = 0.0; d.fails = 0.0; d.rest = 2.0; return; } drive(a).flip = Some(flip.clone()); }
            let mut pick = None; if f.t < 45.0 { let (t, to, g, no) = (f.t, f.to, f.g, f.no.unwrap_or(0)); let p = f.think.get_or_insert_with(|| Plan::new(a, t, to)); match p.think(no, g) { Thought::More => return, Thought::Done(m) => { f.think = None; pick = m; } } }
            let r = ride(a); let Some(m) = pick else { // boxed in. lean on the horn and look again
                r.jam = 1.0; f.no = None; if f.t >= 45.0 { back(); home(2.0); return; } f.dud += 1; if (f.dud - 1) % 3 == 0 { blow(a, 0.3 + r.temper * 0.6); } halt(&mut f, 0.5 + random() * 0.6); return;
            };
            f.dud = 0; f.g = m.g; f.w = WHEEL[m.w]; f.go = m.go; f.far = 0.0; r.sig = sign(m.g * f.w); f.wait = 0.12 + (f.w - r.wheel).abs() / 2.4; return; // turn the wheel, then go
        }
    }
    let (r, b) = (ride(a), body(a)); let left = f.go - f.far; let top = 3.2f64.min(len(a) * 1.3).min((2.0 * 3.0 * left.max(0.02)).sqrt()); r.v = top.min(r.v + 2.6 * dt); let step = left.min(r.v * dt); let p = roll(len(a), [b.x, b.y, r.a], r.wheel, f.g * step);
    if left < 0.005 || unsafe { blocked(a, p[0], p[1], p[2]) } != 0 { if f.far < 0.1 { let w = WHEEL.iter().position(|w| *w == f.w).unwrap_or(2); f.no = Some(f.no.unwrap_or(0) | bit(f.g, w)); } let t = 0.2 + (1.0 - r.temper) * 0.3; halt(&mut f, t); return; } // somebody pulled up while we were rolling
    r.vx = (p[0] - b.x) / dt; r.vy = (p[1] - b.y) / dt; r.av = (p[2] - r.a) / dt; b.x = p[0]; b.y = p[1]; r.a = p[2]; b.z += (unsafe { ground(b.x, b.y, b.z) } - b.z) * (dt * 12.0).min(1.0); f.far += step; if f.far > 0.5 { f.no = None; } if f.go - f.far < 0.01 { let t = 0.15 + (1.0 - r.temper) * 0.25; halt(&mut f, t); }
}
