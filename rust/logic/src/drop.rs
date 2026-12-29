//! the delivery trucks. they pick a house up the road, pull over, whoever's driving hops out, throws some boxes at it, takes a picture and leaves.
//! now and then they don't even stop. sometimes the house is you. every box in the air is in here too.
//! web/drops.js is the javascript side: what it looks like, what it sounds like and what gets said.
use crate::drive::*;
use crate::legs::from;
use crate::math::*;
use crate::near::{any, body, GONE, PERSON};
use crate::path::Path;
use crate::roads::{pad, paper};
use std::collections::HashMap;
use std::ptr::addr_of_mut;

const MOST: usize = 28; // boxes laying around. the oldest one goes first
const FAR: f64 = 140.0; // nobody works this far from you
const AGAIN: f64 = 120.0; // how long a house gets left alone
const OPEN: f64 = 0.95; // getting out, and getting back in
const THROW: f64 = 1.15; // one box, start to finish
const LET_GO: f64 = 0.6; // how far into that it leaves their hands
const G: f64 = 9.8;

#[derive(Clone, Copy, PartialEq)]
pub enum Step { Coming, Out, Walk, Throw, Shot, Back, In }
/// one stop. s is where the front bumper goes, (wx, wy) is the wall they're aiming for, over is if the truck's in the way, (x, y) is whoever got out
#[derive(Clone, Copy)]
pub struct Mail { pub s: f64, pub step: Step, house: u32, over: bool, wx: f64, wy: f64, t: f64, left: u32, threw: bool, at_you: bool, x: f64, y: f64, a: f64, door: [f64; 2], to: [f64; 2] }
impl Mail { pub fn parked(&self) -> bool { self.step != Step::Coming } }
/// stopped, with nobody in it. everybody else goes around
pub fn posted(n: usize) -> bool { drives(n) && drive(n).mail.is_some_and(|m| m.parked()) }

/// one box. the first eleven are what the javascript draws, so drops.js has them in the same order
#[repr(C)]
#[derive(Clone, Copy)]
struct Parcel { x: f64, y: f64, z: f64, a: f64, tip: f64, size: f64, look: f64, vx: f64, vy: f64, vz: f64, still: f64, spin: f64, roll: f64, from: usize, turn: Option<Who>, down: bool, near: bool }
const WIDE: usize = 11;
struct Post { parcels: Vec<Parcel>, had: HashMap<u32, f64>, now: f64, out: Vec<f64> }
static mut POST: Option<Post> = None;
fn post() -> &'static mut Post { unsafe { (*addr_of_mut!(POST)).get_or_insert_with(|| Post { parcels: vec![], had: HashMap::new(), now: 0.0, out: vec![0.0; MOST * WIDE] }) } }

#[link(wasm_import_module = "g")]
unsafe extern "C" {
    /// every house this close, on the scratch paper: how many corners, its number, then the corners. says how many houses
    fn houses(x: f64, y: f64, far: f64) -> usize;
    /// how tall is the building here? 0 is there isn't one
    fn tall(x: f64, y: f64) -> f64; /// what a box would land on
    fn floor(x: f64, y: f64, z: f64) -> f64; /// nothing in between?
    fn open(x0: f64, y0: f64, x1: f64, y1: f64) -> i32;
    /// somebody gets out. where the door left them comes back on the scratch paper. 0 is they can't
    fn hop(truck: usize, secs: f64) -> i32; fn climb(truck: usize, secs: f64);
    /// where they are now. arms is 0 carrying a box, 1 it's all the way back over their head, 2 it's gone, -1 is nothing in their hands, -2 is a phone
    fn stand(truck: usize, x: f64, y: f64, a: f64, go: f64, arms: f64);
    fn threw(truck: usize, x: f64, y: f64); fn landed(truck: i32, x: f64, y: f64, first: i32); fn picture(truck: usize);
    /// a car ran it over. by is which one
    fn smash(x: f64, y: f64, by: usize); /// it got you
    fn bonk(x: f64, y: f64, z: f64, vx: f64, vy: f64);
}

/// the closest bit of wall to (x, y), not right on a corner
fn wall(p: &[f64], x: f64, y: f64) -> (f64, f64, f64) {
    let (mut best, n) = ((0.0, 0.0, INF), p.len()); for i in (0..n).step_by(2) { let (ax, ay, bx, by) = (p[i], p[i + 1], p[(i + 2) % n], p[(i + 3) % n]); let t = clamp(seg_t(x, y, ax, ay, bx, by), 0.15, 0.85); let (qx, qy) = (lerp(ax, bx, t), lerp(ay, by, t)); let d = hypot(qx - x, qy - y); if d < best.2 { best = (qx, qy, d); } } best
}
fn each(x: f64, y: f64, far: f64, mut f: impl FnMut(u32, &[f64])) {
    let n = unsafe { houses(x, y, far) }; let q = pad().clone(); let (mut k, o) = (0, post()); for _ in 0..n { let (many, id) = (q[k] as usize, q[k + 1] as u32); if o.had.get(&id).is_none_or(|t| *t < o.now) { f(id, &q[k + 2..k + 2 + many]); } k += 2 + many; }
}
/// can you stop here? nowhere near a corner or the tracks, and nobody's parked there already
fn fine(a: usize, p: &Path, s: f64) -> bool {
    let l = len(a); if p.marks.iter().any(|m| m.jn > s - l - 8.0 && m.jn < s + 11.0) || p.rail.iter().any(|r| r.line < s + 12.0 && r.end > s - l - 10.0) { return false; }
    let j = p.start.partition_point(|v| *v <= s).saturating_sub(1); let d = drive(a); let Some(g) = d.legs.get(j) else { return false }; let c = g.r.c;
    c > 2 && c < 7 && c != 5 && g.r.z.is_none() && { let u = from(g) + s - p.start[j]; !g.r.zones.borrow().iter().any(|z| z.d == g.d && u > z.a - 25.0 && u - l < z.c + 15.0) } && g.lane + 1 == g.r.lanes().len()
}
/// the next house worth stopping for. better if it's on the side the door's on. if it isn't, it goes over the truck
fn pick(a: usize) -> Option<Mail> {
    let d = drive(a); let (p, sf, v, l) = (path(a), front(a), ride(a).v, len(a)); if d.around.is_some() || d.pulled { return None; } let me = *body(a); let (hx, hy) = facing(a); let near = sf + v * v / 3.0 + 9.0;
    let spots: Vec<(f64, f64, f64, f64, f64)> = (0..18).map(|k| near + k as f64 * 3.5).filter(|s| *s < p.len - 8.0 && fine(a, &p, *s)).map(|s| { let q = p.at(s - l / 2.0, d.pi); (s, q.x - q.hy, q.y + q.hx, q.hx, q.hy) }).filter(|q| !any(a, q.1, q.2, 9.0, |_, o| !o.is(PERSON) && hypot(o.x - q.1, o.y - q.2) < 6.0)).collect();
    if spots.is_empty() { return None; } let mut best: Option<(f64, Mail)> = None; let r = v * v / 6.0 + 34.0;
    each(me.x + hx * r, me.y + hy * r, r + 30.0, |id, w| for &(s, x, y, fx, fy) in &spots {
        let (wx, wy, far) = wall(w, x, y); if !(5.0..34.0).contains(&far) { continue; } let (dx, dy) = ((wx - x) / far, (wy - y) / far); let over = -dx * fy + dy * fx; if over.abs() < 0.7 { continue; }
        let score = s + (far - 13.0).abs() * 1.5 + if over < 0.0 { 14.0 } else { 0.0 }; if best.as_ref().is_none_or(|b| score < b.0) { best = Some((score, Mail { s, step: Step::Coming, house: id, over: over < 0.0, wx, wy, t: 0.0, left: 0, threw: false, at_you: false, x: 0.0, y: 0.0, a: 0.0, door: [0.0; 2], to: [0.0; 2] })); }
    });
    best.map(|b| b.1)
}

/// one box, from here to there
fn toss(a: usize, from: [f64; 3], to: [f64; 3], secs: f64, look: f64, near: bool) {
    let o = post(); let k = (look * 3.0 + (random() * 3.0).floor()).min(5.0); if o.parcels.len() >= MOST { o.parcels.remove(0); }
    o.parcels.push(Parcel { x: from[0], y: from[1], z: from[2], a: random() * TAU, tip: 0.0, size: rand(0.85, 1.35), look: k, vx: (to[0] - from[0]) / secs, vy: (to[1] - from[1]) / secs, vz: (to[2] - from[2] + G / 2.0 * secs * secs) / secs, still: 0.0, spin: rand(-7.0, 7.0), roll: rand(-6.0, 6.0), from: a, turn: Some(who(a)), down: false, near }); unsafe { threw(a, from[0], from[1]) }
}
/// at a house. most of them come down short, in the yard. the rest hit it
fn at_house(a: usize, x: f64, y: f64, z: f64, wx: f64, wy: f64, look: f64) {
    let far = hypot(wx - x, wy - y).max(0.1); let (ux, uy) = ((wx - x) / far, (wy - y) / far); let wild = random() < 0.35; let d = (far - if wild { -0.5 } else { rand(1.5, 4.5) }).max(2.5); let off = rand(-1.5, 1.5);
    toss(a, [x, y, z], [x + ux * d - uy * off, y + uy * d + ux * off, body(a).z + if wild { rand(1.0, 2.8) } else { 0.1 }], 0.5 + d / 22.0, look, false);
}
/// at you. they lead you a little, and they're not that good
fn at_you(a: usize, x: f64, y: f64, z: f64, look: f64) { let (o, r) = (body(car()), ride(car())); let far = hypot(o.x - x, o.y - y); let secs = 0.3 + far / 21.0; let miss = far * 0.03; toss(a, [x, y, z], [o.x + r.vx * secs + rand(-miss, miss), o.y + r.vy * secs + rand(-miss, miss), o.z + 1.15], secs, look, true); }
/// close enough to throw one at, and nothing in the way
fn reach(x: f64, y: f64, z: f64) -> bool { let o = body(car()); let d = hypot(o.x - x, o.y - y); d > 2.0 && d < 24.0 && (o.z - z).abs() < 1.5 && unsafe { open(x, y, o.x, o.y) } != 0 }

/// one truck. look is whose boxes they are, mean is if they're allowed to throw them at you
fn work(a: usize, look: f64, mean: bool, dt: f64) {
    let d = drive(a); let (b, r) = (*body(a), ride(a)); let near = hypot(b.x - body(car()).x, b.y - body(car()).y) < FAR;
    let Some(mut m) = d.mail else {
        d.mail_t -= dt; if d.mail_t > 0.0 || !near || b.z > 1.0 || r.panic > 0.0 { return; } d.mail_t = 0.5;
        if random() < 0.12 && r.v > 3.0 { // no time to stop. it goes out the door on the way by
            let (hx, hy) = facing(a); let mut to = None; each(b.x, b.y, 30.0, |id, w| { let (wx, wy, far) = wall(w, b.x, b.y); if far > 5.0 && far < 30.0 && (-(wx - b.x) * hy + (wy - b.y) * hx).abs() > far * 0.8 && to.is_none_or(|t: (u32, f64, f64, f64)| far < t.3) { to = Some((id, wx, wy, far)); } });
            if let Some((id, wx, wy, _)) = to { let o = post(); let k = if -(wx - b.x) * hy + (wy - b.y) * hx > 0.0 { 1.3 } else { -1.3 }; let (x, y) = (b.x - hy * k, b.y + hx * k); o.had.insert(id, o.now + AGAIN); at_house(a, x, y, b.z + 1.7, wx, wy, look); d.mail_t = rand(3.0, 7.0); return; }
        }
        d.mail = pick(a); return;
    };
    m.t += dt; if m.step == Step::Coming {
        let gap = m.s - front(a); if gap < -2.5 || m.t > 25.0 || r.panic > 0.0 || d.pulled { d.mail = None; d.mail_t = 2.0; return; }
        if gap < 1.6 && r.v < 0.12 { paper(4); if unsafe { hop(a, OPEN) } != 0 { let q = pad(); m.door = [q[0], q[1]]; m.x = q[0]; m.y = q[1]; m.step = Step::Out; m.t = 0.0; m.left = 1 + (random() * 3.0) as u32; let o = post(); o.had.insert(m.house, o.now + AGAIN);
            let far = hypot(m.wx - m.x, m.wy - m.y).max(0.1); let k = (far - 5.0).clamp(0.0, 1.8) / far; let k = if m.over { -1.4 / far } else { k }; m.to = [m.x + (m.wx - m.x) * k, m.y + (m.wy - m.y) * k]; m.a = atan2(m.wx - m.x, m.y - m.wy); } else { d.mail = None; d.mail_t = 4.0; return; } }
        d.mail = Some(m); return;
    }
    let (mut go, mut arms) = (0.0, if m.left > 0 { 0.0 } else { -1.0 }); let head = |m: &mut Mail, x: f64, y: f64, k: f64| m.a += turn(atan2(x, -y), m.a) * (dt * k).min(1.0);
    let mut walk = |m: &mut Mail, to: [f64; 2], fast: f64| { let (dx, dy) = (to[0] - m.x, to[1] - m.y); let l = hypot(dx, dy); if l < 0.08 { return true; } let s = (fast * dt).min(l); m.x += dx / l * s; m.y += dy / l * s; head(m, dx, dy, 12.0); go = fast; false };
    match m.step {
        Step::Coming => {}
        Step::Out => if m.t > OPEN { m.step = Step::Walk; m.t = 0.0; },
        Step::Walk => { let to = m.to; if walk(&mut m, to, 2.7) || m.t > 3.0 { m.step = Step::Throw; m.t = 0.0; m.threw = false; } }
        Step::Throw => {
            if m.t < dt * 1.5 { m.at_you = mean && random() < 0.55 && reach(m.x, m.y, b.z); } let (tx, ty) = if m.at_you { let o = body(car()); (o.x, o.y) } else { (m.wx, m.wy) }; let (tx, ty) = (tx - m.x, ty - m.y); head(&mut m, tx, ty, 9.0);
            arms = if m.t < LET_GO { (m.t / 0.42).min(1.0) } else { (1.0 + (m.t - LET_GO) / 0.16).min(2.0) };
            if m.t > LET_GO && !m.threw { m.threw = true; m.left -= 1; let (x, y, z) = (m.x + sin(m.a) * 0.1, m.y - cos(m.a) * 0.1, b.z + 2.05); if m.at_you && reach(m.x, m.y, b.z) { at_you(a, x, y, z, look); } else { at_house(a, x, y, z, m.wx, m.wy, look); } }
            if m.t > THROW { m.t = 0.0; m.threw = false; if m.left == 0 { m.step = Step::Shot; } }
        }
        Step::Shot => { arms = -2.0; let (tx, ty) = (m.wx - m.x, m.wy - m.y); head(&mut m, tx, ty, 9.0); if m.t > 0.35 && !m.threw { m.threw = true; unsafe { picture(a) } } if m.t > 0.75 { m.step = Step::Back; m.t = 0.0; } }
        Step::Back => { let to = m.door; if walk(&mut m, to, 3.4) || m.t > 3.0 { m.step = Step::In; m.t = 0.0; unsafe { climb(a, OPEN) } } }
        Step::In => if m.t > OPEN + 0.25 { d.mail = None; d.mail_t = rand(2.0, 6.0); return; },
    }
    if !matches!(m.step, Step::Out | Step::In) { unsafe { stand(a, m.x, m.y, m.a, go, arms) } } d.mail = Some(m);
}

fn fly(b: &mut Parcel, dt: f64) {
    b.vz -= G * dt; let (x, y) = (b.x + b.vx * dt, b.y + b.vy * dt); let h = unsafe { tall(x, y) }; b.z += b.vz * dt; let who_ = match b.turn { Some(w) if w.here() && drives(b.from) => b.from as i32, _ => -1 };
    if h > 0.0 && b.z < h + 0.2 { b.vx *= -0.28; b.vy *= -0.28; b.near = false; unsafe { landed(who_, b.x, b.y, 0) } } else { b.x = x; b.y = y; } // off the wall
    b.a += b.spin * dt; b.tip += b.roll * dt; let g = unsafe { floor(b.x, b.y, b.z) };
    if b.z <= g { b.z = g; b.near = false; unsafe { landed(who_, b.x, b.y, !b.down as i32) } b.down = true; b.vz *= -0.32; b.vx *= 0.5; b.vy *= 0.5; b.spin *= 0.5; b.roll *= 0.2; if b.vz < 0.9 { b.vz = 0.0; b.tip = 0.0; b.still = 1.0; } }
}
/// is it in this car? grow is how much closer than touching counts
fn inside(b: &Parcel, n: usize, grow: f64) -> bool { let o = body(n); let (dx, dy) = (b.x - o.x, b.y - o.y); (dx * o.c + dy * o.s).abs() < o.hw + grow && (dy * o.c - dx * o.s).abs() < o.hl + grow }

/// a step of everything. n trucks are on the scratch paper, two numbers each: who, and whose boxes. mean is if they can throw at you, high is how tall what you're in is. says how many boxes there are
#[unsafe(no_mangle)]
pub extern "C" fn deliver(n: usize, dt: f64, mean: i32, high: f64) -> usize {
    let list: Vec<(usize, f64)> = pad()[..n * 2].chunks(2).map(|q| (q[0] as usize, q[1])).collect(); let o = post(); o.now += dt; if o.had.len() > 400 { let now = o.now; o.had.retain(|_, t| *t > now); }
    for (a, look) in list { if drives(a) && drive(a).path.is_some() { work(a, look, mean != 0, dt); } }
    let you = car(); let me = *body(you); let foot = me.is(PERSON);
    post().parcels.retain_mut(|b| {
        if b.still == 0.0 { fly(b, dt); } if hypot(b.x - me.x, b.y - me.y) > 240.0 { return false; }
        // it got you
        if b.near && b.z > me.z && b.z < me.z + high && if foot { hypot(b.x - me.x, b.y - me.y) < 0.55 } else { inside(b, you, 0.2) } { b.near = false; unsafe { bonk(b.x, b.y, b.z, b.vx, b.vy) } if !foot { return false; } b.vx *= -0.2; b.vy *= -0.2; b.vz = 1.5; }
        // somebody drove over it
        let mut by = None; if b.z < 1.2 { any(usize::MAX, b.x, b.y, 5.0, |n, o| { if o.is(PERSON | GONE) || !b.down && n == b.from || (o.z - b.z).abs() > 1.4 { return false; } let r = ride(n); if hypot(r.vx, r.vy) < 1.5 || !inside(b, n, 0.25) { return false; } by = Some(n); true }); }
        if let Some(n) = by { unsafe { smash(b.x, b.y, n) } return false; } true
    });
    let o = post(); for (i, b) in o.parcels.iter().enumerate() { o.out[i * WIDE..][..WIDE].copy_from_slice(&[b.x, b.y, b.z, b.a, b.tip, b.size, b.look, b.vx, b.vy, b.vz, b.still]); } o.parcels.len()
}
#[unsafe(no_mangle)] pub extern "C" fn parcels() -> *const f64 { post().out.as_ptr() }
/// whoever was working it isn't anymore: somebody took the truck, or hit them. true if they'd gotten out
#[unsafe(no_mangle)] pub extern "C" fn quit(a: usize) -> i32 { if !drives(a) { return 0; } let d = drive(a); d.mail_t = 9.0; d.mail.take().is_some_and(|m| m.parked()) as i32 }
/// something loud. they drop it and get back in
#[unsafe(no_mangle)] pub extern "C" fn bail(a: usize) { if !drives(a) { return; } if let Some(m) = &mut drive(a).mail && matches!(m.step, Step::Walk | Step::Throw | Step::Shot) { m.step = Step::Back; m.t = 0.0; m.left = 0; } }
/// what it's up to, for the checks: 0 is just driving, 1 is headed for a house, then out, walking, throwing, picture, back, in
#[unsafe(no_mangle)] pub extern "C" fn errand(a: usize) -> i32 { if !drives(a) { return 0; } drive(a).mail.map_or(0, |m| m.step as i32 + 1) }
/// for filming and the checks. forget which houses had one, and go look right now
#[unsafe(no_mangle)] pub extern "C" fn hurry(a: usize) { post().had.clear(); if drives(a) { drive(a).mail_t = 0.0; } }
#[unsafe(no_mangle)] pub extern "C" fn sweep() { post().parcels.clear(); }
