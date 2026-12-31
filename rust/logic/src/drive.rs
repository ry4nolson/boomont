//! who's driving, and what they do about everybody else. every car plans a route a few blocks ahead, turns it into one smooth line down real lanes, and then
//! steers along it like a car: front wheels turn, back wheels follow. it can't slide sideways or spin in place, because
//! nothing in here ever sets where a car is or which way it points, only how hard it steers and how hard it brakes.
//! wheel.rs is the hands and feet, stuck.rs is getting out of a jam. npc.js spawns them.
use crate::drop::Mail;
use crate::legs::*;
use crate::math::*;
use crate::near::{any, body, MOST, OUT, PERSON, GONE, TOWED};
use crate::path::*;
use crate::roads::*;
use crate::stuck::Flip;
use std::ptr::addr_of_mut;
use std::rc::Rc;

pub const REAR: f64 = 0.28; // back axle, as a share of length behind the middle
pub const AHEAD: f64 = 120.0; // how far ahead a route gets planned
pub const LANE: u32 = 32; // driving down the street
pub const LOT: u32 = 64; // parking.js has it
pub const DEAD: u32 = 128;
pub const PARKED: u32 = 256;
pub const WALKS: u32 = 512;
pub const AWAY: u32 = 1024; // a friend's playing from somewhere else
pub const WILD: u32 = 2048;
pub const INTO: u32 = 4096; // about to pull into a lot
pub const WAY: u32 = 8192; // rescue.js picks where it turns
pub const CALL: u32 = 16384; // siren's on and it's going somewhere
pub const HALT: u32 = 32768; // there's somebody it's supposed to stop for

/// what the javascript reads and writes about somebody. near.js has the same list, in the same order
#[repr(C)]
#[derive(Clone, Copy)]
pub struct Ride {
    pub a: f64, pub vx: f64, pub vy: f64, pub v: f64, pub av: f64, pub wheel: f64, pub pitch: f64, pub roll: f64, pub nose: f64, pub sig: f64, pub blink: f64, pub brake: f64,
    pub stuck: f64, pub jam: f64, pub panic: f64, pub ghost: f64, pub back: f64, pub lane_t: f64, pub temper: f64, pub id: f64, pub nuts: f64, pub gait: f64, /// how fast parking.js wants it going
    pub slow: f64, /// where whoever they came for is, how far back to stop, and how far off the road they can be
    pub hx: f64, pub hy: f64, pub hback: f64, pub hr: f64, /// who it's going around, or -1
    pub around: f64, pub flip: f64, pub swing: f64, pub road: f64, /// it's in the middle of a crossing, and which way down the road it's going, and if it's over at the curb for a siren
    pub inside: f64, pub dir: f64, pub pulled: f64, /// what it's hooked to, or -1. a trailer has its truck in here and the truck has its trailer
    pub tow: f64,
}
const NOBODY: Ride = Ride { a: 0.0, vx: 0.0, vy: 0.0, v: 0.0, av: 0.0, wheel: 0.0, pitch: 0.0, roll: 0.0, nose: 0.0, sig: 0.0, blink: 0.0, brake: 0.0, stuck: 0.0, jam: 0.0, panic: 0.0, ghost: 0.0, back: 0.0, lane_t: 0.0, temper: 0.0, id: 0.0, nuts: 0.0, gait: 0.0, slow: INF, hx: 0.0, hy: 0.0, hback: 0.0, hr: 0.0, around: -1.0, flip: 0.0, swing: 0.0, road: -1.0, inside: 0.0, dir: 0.0, pulled: 0.0, tow: -1.0 };
pub const LATE: f64 = 1.0;
pub const PHONE: f64 = 2.0;
pub const LOST: f64 = 3.0;
pub const MAX: f64 = 4.0;
pub const GTA: f64 = 5.0;

/// somebody, and which somebody. numbers get used again after they leave, and this knows the difference
#[derive(Clone, Copy, PartialEq)]
pub struct Who { pub n: usize, turn: u32 }
#[derive(Clone, Copy)]
pub struct Lead { pub s: f64, pub who: Who, pub vel: f64, pub t: f64 }
#[derive(Clone, Copy, Default)]
pub struct Spec { pub mass: f64, pub slow: bool, pub bike: bool, pub two: bool, pub cruise: f64, pub sway: f64, pub badidea: bool, pub possum: bool, /// an 18 wheeler. swings wide, and stays on the big roads
    pub big: bool }

/// how fast a regular person goes, next to what the road's made for. nobody in this town does the limit
const NORMAL: f64 = 1.4;

/// everything about how somebody drives that only matters in here
#[derive(Clone)]
pub struct Drive {
    pub spec: Spec, pub on: Option<R>, pub legs: Rc<Vec<Leg>>, pub path: Option<Rc<Path>>, pub cur: usize, /// how far along the line their back axle is, and how far off to the side of it
    pub s: f64, pub sh: f64, pub shv: f64, pub pi: usize, pub acc: f64, pub at: Option<Rc<Mark>>, pub inside: bool, pub lead: Option<Lead>, pub zip: Option<(f64, f64)>, /// where they've got to stop. infinity is nowhere
    pub stop: f64, pub cf: f64, pub cf_t: f64, pub tk: f64, pub td: f64, pub skip: Option<Who>, pub skip_t: f64, pub around: Option<Who>, pub to: f64, pub swing: f64, pub flip: Option<Flip>,
    pub wait_t: f64, pub fails: f64, pub rest: f64, pub arr: f64, pub line_t: f64, pub line_k: Option<Key>, pub stop_done: Option<Key>, pub pass_sig: Option<u32>, pub pass_t: f64, pub yel: Option<Key>, pub yel_go: bool, pub slow_s: f64,
    pub clear_l: bool, pub slow_t: f64, pub left_t: f64, pub work: Option<Work>, pub wk_t: f64, pub let_t: f64, pub let_c: f64, pub let_o: Option<Who>,
    pub pulled: bool, pub shut: bool, pub shove: f64, pub mid: f64, pub honked: bool, pub horn_t: f64, pub lost: f64,
    pub odd_t: f64, pub wrong: f64, pub text: f64, pub blind: bool, pub nap: f64, pub tap: f64, /// the house it's stopping for (drop.rs), and how long till it looks for the next one
    pub mail: Option<Mail>, pub mail_t: f64, /// seconds of sitting there for no good reason, the last time there was a good one, and when they get to try something again
    pub mad: f64, pub calm: f64, pub try_t: f64, pub wedge: f64,
}
impl Drive { fn new() -> Drive { Drive { spec: Spec::default(), on: None, legs: Rc::new(vec![]), path: None, cur: 0, s: 0.0, sh: 0.0, shv: 0.0, pi: 0, acc: 0.0, at: None, inside: false, lead: None, zip: None, stop: INF, cf: INF, cf_t: 0.0, tk: 0.0, td: 0.0, skip: None, skip_t: 0.0, around: None, to: 0.0, swing: 0.0, flip: None,
    wait_t: 0.0, fails: 0.0, rest: 0.0, arr: 0.0, line_t: 0.0, line_k: None, stop_done: None, pass_sig: None, pass_t: 0.0, yel: None, yel_go: false, slow_s: INF, clear_l: false, slow_t: 0.0, left_t: 0.0, work: None, wk_t: 0.0, let_t: 0.0, let_c: 0.0, let_o: None,
    pulled: false, shut: false, shove: 0.0, mid: 0.0, honked: false, horn_t: 0.0, lost: 0.0, odd_t: 0.0, wrong: 0.0, text: 0.0, blind: false, nap: 0.0, tap: 0.0, mail: None, mail_t: 2.0, mad: 0.0, calm: -9.0, try_t: 0.0, wedge: 0.0 } } }

/// spots along the way, every meter and a half, from the back bumper to as far as it matters
const SPOTS: usize = 70;
pub struct Swath { t: f64, pub s0: f64, pub n: usize, pub x: [f64; SPOTS], pub y: [f64; SPOTS], pub hx: [f64; SPOTS], pub hy: [f64; SPOTS] }
impl Swath { fn new() -> Swath { Swath { t: -1.0, s0: 0.0, n: 0, x: [0.0; SPOTS], y: [0.0; SPOTS], hx: [0.0; SPOTS], hy: [0.0; SPOTS] } } }

struct Crowd { ride: Vec<Ride>, turn: Vec<u32>, drive: Vec<Option<Box<Drive>>>, was: Drive, swath: Vec<Option<Box<Swath>>>, clock: f64, car: usize, you: [f64; 2], rain: bool, loud: Vec<usize> }
static mut CROWD: Option<Crowd> = None;
fn crowd() -> &'static mut Crowd { unsafe { (*addr_of_mut!(CROWD)).get_or_insert_with(|| { let mut d = vec![]; d.resize_with(MOST, || None); let mut s = vec![]; s.resize_with(MOST, || None); Crowd { ride: vec![NOBODY; MOST], turn: vec![0; MOST], drive: d, was: Drive::new(), swath: s, clock: 0.0, car: 0, you: [0.0; 2], rain: false, loud: vec![] } }) } }
// one thread, and nobody holds on to what these two hand back past the line they're on
pub fn ride(n: usize) -> &'static mut Ride { &mut crowd().ride[n] }
pub fn drive(n: usize) -> &'static mut Drive { crowd().drive[n].as_mut().unwrap() }
pub fn drives(n: usize) -> bool { crowd().drive[n].is_some() }
pub fn who(n: usize) -> Who { Who { n, turn: crowd().turn[n] } }
impl Who { pub fn here(&self) -> bool { crowd().turn[self.n] == self.turn } }
pub fn clock() -> f64 { crowd().clock }
pub fn car() -> usize { crowd().car }
pub fn is(n: usize, k: u32) -> bool { body(n).is(k) }
pub fn len(n: usize) -> f64 { body(n).hl * 2.0 }
pub fn wid(n: usize) -> f64 { body(n).hw * 2.0 }
/// the other half of a truck and its trailer
pub fn mate(n: usize) -> Option<usize> { if n >= MOST { return None; } let t = ride(n).tow; if t >= 0.0 { Some(t as usize) } else { None } }
/// a trailer isn't anybody. whoever's pulling it is
pub fn boss(n: usize) -> usize { if is(n, TOWED) { mate(n).unwrap_or(n) } else { n } }
/// how far the trailer sticks out past the back bumper
pub fn tail(n: usize) -> f64 { if is(n, TOWED) { return 0.0; } mate(n).map_or(0.0, |t| (hypot(body(t).x - body(n).x, body(t).y - body(n).y) + body(t).hl - body(n).hl).max(0.0)) }
pub fn facing(n: usize) -> (f64, f64) { let a = ride(n).a; (sin(a), -cos(a)) }
/// siren's on, or late for work
pub fn rush(n: usize) -> bool { pushy(n) || is(n, CALL) }
/// the three that don't wait their turn. asshole beaumont, mad max, and actual gta players
pub fn pushy(n: usize) -> bool { let k = ride(n).nuts; k == LATE || k >= MAX }
/// the two that'll do anything
pub fn feral(n: usize) -> bool { ride(n).nuts >= MAX }
/// how done they are with this, 0 to 1. sitting there builds it up, moving again lets it back down
pub fn nerve(n: usize) -> f64 { if is(n, CALL) { return 1.0; } let k = ride(n).nuts; let t = ride(n).temper; let base = if k == GTA { 1.0 } else if k == MAX { 0.5 + t * 0.35 } else if k == LATE { 0.15 + t * 0.35 } else { t * 0.2 }; clamp(base + clamp((drive(n).mad - 3.5 + t * 2.5) / (20.0 - t * 10.0), 0.0, 1.0), 0.0, 1.0) }
/// waiting on something you're supposed to wait on: a red light, a train, a siren. or behind somebody who is
pub fn lawful(n: usize) -> bool { clock() - drive(n).calm < 1.5 }
pub fn front(n: usize) -> f64 { drive(n).s + (REAR + 0.5) * len(n) }
pub fn path(n: usize) -> Rc<Path> { drive(n).path.clone().unwrap() }

#[link(wasm_import_module = "g")]
unsafe extern "C" { fn horn(who: usize, loud: f64); fn shut(crossing: u32) -> i32; }
pub fn blow(n: usize, loud: f64) { unsafe { horn(n, loud) } }

#[unsafe(no_mangle)] pub extern "C" fn rides() -> *const Ride { crowd().ride.as_ptr() }
/// the start of a step. car is what you're in
#[unsafe(no_mangle)] pub extern "C" fn now(rain: f64, car: usize, x: f64, y: f64) { let c = crowd(); c.rain = rain > 0.4; c.car = car; c.you = [x, y]; }
#[unsafe(no_mangle)] pub extern "C" fn tick(dt: f64) { crowd().clock += dt; }
/// everybody with a siren going, off the scratch paper
#[unsafe(no_mangle)] pub extern "C" fn sirens(n: usize) { let p = pad(); crowd().loud = p[..n].iter().map(|v| *v as usize).collect(); }
/// that one's gone for good, and somebody else gets the number
#[unsafe(no_mangle)] pub extern "C" fn forget(n: usize) { let c = crowd(); c.turn[n] += 1; c.drive[n] = None; c.swath[n] = None; *ride(n) = NOBODY; }
/// bump.js takes a step back if it put somebody in somebody else. it calls keep() first, and undo() if it has to
#[unsafe(no_mangle)] pub extern "C" fn keep(n: usize) { let c = crowd(); if let Some(d) = &c.drive[n] { c.was.clone_from(d); } }
#[unsafe(no_mangle)] pub extern "C" fn undo(n: usize) { let c = crowd(); if let Some(d) = &mut c.drive[n] { (**d).clone_from(&c.was); } }
/// is a waiting on b?
#[unsafe(no_mangle)] pub extern "C" fn behind(a: usize, b: usize) -> i32 { (drives(a) && drive(a).lead.is_some_and(|l| l.who == who(b))) as i32 }
#[unsafe(no_mangle)]
pub extern "C" fn spec(n: usize, mass: f64, cruise: f64, sway: f64, k: u32) {
    let d = crowd().drive[n].get_or_insert_with(|| Box::new(Drive::new())); d.spec = Spec { mass, cruise, sway, slow: k & 1 != 0, bike: k & 2 != 0, two: k & 4 != 0, badidea: k & 8 != 0, possum: k & 16 != 0, big: k & 32 != 0 };
}
/// where somebody's headed, on the scratch paper, for parking.js and the checks: how far along they are, which leg, then six numbers a leg (road, point, direction, lane, turn, where it starts)
#[unsafe(no_mangle)]
pub extern "C" fn route(n: usize) -> usize {
    if !drives(n) || drive(n).path.is_none() { return 0; } let d = drive(n); let p = path(n); paper(2 + d.legs.len() * 6); let q = pad(); q[0] = d.s; q[1] = d.cur as f64;
    for (j, l) in d.legs.iter().enumerate() { q[2 + j * 6..8 + j * 6].copy_from_slice(&[l.r.id as f64, l.i as f64, l.d as f64, l.lane as f64, l.turn as f64, p.start[j]]); } d.legs.len()
}

// ---------------------------------------------------------------- the route
fn taste(a: usize) -> Taste { Taste { wild: is(a, WILD), slow: drive(a).spec.slow, big: drive(a).spec.big, you: crowd().you, way: is(a, WAY).then_some(a) } }
/// plan more road. true if there isn't any more. nobody changes a list of legs in place, so whoever kept the old one still has a good one
pub fn extend(a: usize, legs: Option<Vec<Leg>>) -> bool {
    let d = drive(a); let mut legs = legs.unwrap_or_else(|| d.legs.to_vec()); let drop = d.cur.saturating_sub(5); legs.drain(..drop); d.cur -= drop;
    let mut have = 0.0; for l in legs.iter().skip(d.cur) { have += l.len; }
    // whichever road they're on now, which might not be on the list yet
    let c = d.on.as_ref().map_or(legs[d.cur].r.c, |r| r.c); let want = AHEAD + SPEED[c as usize] * 4.0; let mut end = false;
    while have < want && legs.len() < 90 {
        let l = legs.last_mut().unwrap(); let q = l.pick.clone().or_else(|| choose(l, false, taste(a)).map(|o| (o.r, o.i, o.d)));
        let b = if let Some((r, i, d)) = q { let mut b = leg(&r, i, d, 0); meet(l, &mut b); b } else if !l.r.one { let b = leg(&l.r, l.i + l.d, -l.d, 0); l.th = -PI; l.turn = -1; l.want = 0; l.uturn = true; b } else { end = true; break };
        have += b.len; legs.push(b);
    }
    drive(a).legs = Rc::new(legs); lay(a, drop); end
}
/// draws the line for whatever route they've got now
fn lay(a: usize, drop: usize) {
    let (d, r) = (drive(a), ride(a)); let old = d.path.take(); let (heavy, rush, wild) = (d.spec.mass > 3.0, rush(a), is(a, WILD));
    let pace = if wild { if r.gait != 0.0 { r.gait } else { 1.15 } } else if rush { if d.spec.badidea || r.nuts == GTA { 2.6 } else if is(a, CALL) { 1.7 } else if r.nuts == MAX { 2.2 } else { 2.0 } } else if r.nuts == LOST { 0.75 } else { NORMAL };
    let side = (if heavy { 1.9 } else if d.spec.slow { 1.5 } else { 3.4 }) + r.temper * 1.2 + if wild { 2.0 } else if rush { 3.2 } else { 0.0 };
    let p = build(&Driver { len: len(a), heavy, big: d.spec.big, rush, pace, side, wet: if crowd().rain { 0.85 } else { 1.0 }, temper: r.temper, cruise: d.spec.cruise }, &d.legs);
    if let Some(old) = old { let by = p.start[d.cur] - old.start[d.cur + drop]; if let Some(m) = &mut d.mail { m.s += by; } d.s = clamp(d.s - old.start[d.cur + drop] + p.start[d.cur], 0.0, p.len); d.stop = INF; d.lead = None; } d.path = Some(Rc::new(p)); d.pi = 0; d.cf_t = 0.0; d.tk = 0.0;
}
/// move over: same route, different lane, and the car eases across
fn relane(a: usize, lane: usize) {
    let mut legs = drive(a).legs.to_vec(); let cur = drive(a).cur; legs[cur].lane = lane; let mut j = cur; while j + 1 < legs.len() && legs[j].turn == 0 { let (l, r) = legs.split_at_mut(j + 1); meet(&mut l[j], &mut r[0]); j += 1; }
    drive(a).legs = Rc::new(legs); lay(a, 0); settle(a);
}
/// find ourselves on a new line: how far along, and how far off to the side
pub fn settle(a: usize) {
    let (fx, fy) = facing(a); let (d, b) = (drive(a), body(a)); let p = path(a); let l = len(a); let (rx, ry) = (b.x - fx * l * REAR, b.y - fy * l * REAR);
    for _ in 0..2 { let q = p.at(d.s, d.pi); d.pi = q.i; d.s = clamp(d.s + (rx - q.x) * q.hx + (ry - q.y) * q.hy, 0.0, p.len); } let q = p.at(d.s, d.pi); d.pi = q.i; d.sh = clamp(-(rx - q.x) * q.hy + (ry - q.y) * q.hx, -12.0, 12.0);
}

// ---------------------------------------------------------------- getting on the road
/// t meters along that stretch. v is how fast they're already going, nan if this is where they start out. lane is -1 if it doesn't matter
#[unsafe(no_mangle)]
pub extern "C" fn start(a: usize, road: usize, i: i32, d: i32, t: f64, v: f64, lane: i32) -> i32 {
    let Some(r) = by_id(road) else { return 0 }; let n = r.lanes().len(); let fresh = v.is_nan(); let lane = if lane >= 0 { lane as usize } else if random() < 0.6 { n - 1 } else { (random() * n as f64).floor() as usize };
    { let (q, w) = (drive(a), ride(a)); q.legs = Rc::new(vec![leg(&r, i, d, lane)]); q.cur = 0; q.path = None; q.s = 0.0; q.sh = 0.0; q.shv = 0.0; q.pi = 0; q.acc = 0.0; q.at = None; q.around = None; q.zip = None; q.stop = INF; q.wait_t = 0.0; q.arr = 0.0; q.line_t = 0.0; q.skip_t = 0.0; q.flip = None; w.v = 0.0; w.wheel = 0.0; w.stuck = 0.0; w.blink = 0.0; q.on = Some(r.clone()); }
    extend(a, None); drive(a).s = clamp(t, 0.0, path(a).len);
    // stuff that's already on the road starts in the lane it's going to need
    let l = drive(a).legs.clone(); let mut j = 0; while j + 1 < l.len() && l[j].want < 0 { j += 1; } if l[j].want >= 0 && l[j].lane as i32 != l[j].want && fresh && path(a).start[j + 1] < 90.0 { relane(a, (n - 1).min(l[j].want as usize)); drive(a).sh = 0.0; }
    if fresh && !r.zones.borrow().is_empty() { let q = drive(a); let w = work_ahead(&q.legs, q.cur, &path(a).start, q.s - 4.0, 90.0, |l| l.lane); if let Some(w) = w && w.shut { relane(a, w.z.to as usize); drive(a).sh = 0.0; } } // nobody starts out behind the barrels
    if fresh {
        let p = path(a); let q = p.at(drive(a).s, 0); let (b, w, l) = (body(a), ride(a), len(a)); w.a = atan2(q.hx, -q.hy); b.x = q.x + q.hx * l * REAR; b.y = q.y + q.hy * l * REAR; b.z = q.z; let f = front(a);
        let m = p.marks.iter().find(|m| m.line > f && m.kind != Kind::Merge && m.kind != Kind::Main); w.v = (p.fast(q.i, drive(a).s) * 0.85).min(m.map_or(99.0, |m| (3.0 * (m.line - f)).sqrt()));
    }
    wheel_out(a); 1
}
/// a car that got knocked around eases back into its lane from wherever it ended up
#[unsafe(no_mangle)] pub extern "C" fn resume(a: usize, road: usize, i: i32, d: i32, t: f64, lane: i32) -> i32 { if start(a, road, i, d, t, 1.0, lane) == 0 { return 0; } settle(a); let w = ride(a); w.v = clamp(w.vx * sin(w.a) - w.vy * cos(w.a), 0.0, 40.0); 1 }
/// somebody just told them where to go. keep the piece they're on and the next one, forget the rest
#[unsafe(no_mangle)] pub extern "C" fn reroute(a: usize) { if !drives(a) || drive(a).path.is_none() || drive(a).flip.is_some() { return; } let d = drive(a); let mut l = d.legs[..d.legs.len().min(d.cur + 2)].to_vec(); l.last_mut().unwrap().pick = None; extend(a, Some(l)); wheel_out(a); }
/// the handful of things the javascript wants to know that don't live in `Ride`
pub fn wheel_out(a: usize) { let (d, r) = (drive(a), ride(a)); r.around = d.around.filter(|w| w.here()).map_or(-1.0, |w| w.n as f64); r.flip = d.flip.is_some() as i32 as f64; r.swing = d.swing; r.inside = d.inside as i32 as f64; r.pulled = d.pulled as i32 as f64; r.dir = d.legs.get(d.cur).map_or(0.0, |l| l.d as f64); r.road = d.on.as_ref().map_or(-1.0, |r| r.id as f64); }

// ---------------------------------------------------------------- who's in the way
pub fn swath(a: usize, far: f64, w: &mut Swath) {
    let d = drive(a); let p = path(a); let s0 = d.s - (0.5 - REAR) * len(a); let n = (far / 1.5).ceil().min(SPOTS as f64).max(2.0) as usize; w.s0 = s0; w.n = n; let mut i = d.pi; let l = &d.legs[d.cur];
    let mid = if is(a, CALL) && d.around.is_none() { d.mid } else { 0.0 }; let to = if mid != 0.0 { p.start[d.cur + 1] - if l.turn > 0 { 20.0 } else if l.turn != 0 { 4.0 } else { -40.0 } } else { 0.0 };
    for k in 0..n {
        let s = s0 + k as f64 * 1.5; if s > p.len + 3.0 { w.n = k; break; } let q = p.at(s, i); i = q.i; let e = (s - d.s).max(0.0);
        let sh = if mid != 0.0 && s < to { mid + (d.sh - mid) * exp(-e / 10.0) } else if d.sh == 0.0 { 0.0 } else { d.sh * exp(-e / 14.0) }; w.x[k] = q.x - q.hy * sh; w.y[k] = q.y + q.hx * sh; w.hx[k] = q.hx; w.hy[k] = q.hy;
    }
}
pub fn way_ahead(a: usize, far: f64) -> Swath { let mut w = Swath::new(); swath(a, far, &mut w); w }
/// nothing they can do about this one. skip is who they've quit waiting on, or anybody who's just sitting there
fn skips(a: usize, o: usize) -> bool { let d = drive(a); d.skip_t > 0.0 && match d.skip { Some(w) => w == who(o), None => is(o, LANE) && ride(o).v < 0.5 && cos(ride(o).a - ride(a).a) < 0.7 } }
/// somebody on foot they're not stopping for. a siren doesn't stop for anybody. gta players only stop for you. anybody up on the curb figures people will move
fn over(a: usize, o: usize) -> bool { if is(o, AWAY) { return false; } is(a, CALL) || o != car() && is(o, WALKS) && (ride(a).nuts == GTA || drive(a).around.is_some() && nerve(a) > 0.4) }
/// the closest thing sitting on our line
pub fn leader(a: usize, w: &Swath, sf: f64) -> Option<Lead> {
    const WIDE: f64 = 7.75; // a hair over the square root of 60
    let me = *body(a); let around = drive(a).around; let (hx, hy) = facing(a); let (al, aw) = (len(a), wid(a)); let id = ride(a).id; let call = is(a, CALL); let (mut gap, mut best) = (INF, None);
    let (mut x0, mut x1, mut y0, mut y1) = (INF, -INF, INF, -INF); for k in 0..w.n { x0 = x0.min(w.x[k]); x1 = x1.max(w.x[k]); y0 = y0.min(w.y[k]); y1 = y1.max(w.y[k]); }
    any(a, me.x, me.y, 80f64.min(w.n as f64 * 1.5), |n, o| {
        if o.x < x0 - WIDE || o.x > x1 + WIDE || o.y < y0 - WIDE || o.y > y1 + WIDE { return false; }
        if o.is(OUT) || (o.z - me.z).abs() > 3.0 || around == Some(who(boss(n))) || skips(a, boss(n)) || o.is(PERSON) && over(a, n) { return false; } let (dx, dy) = (o.x - me.x, o.y - me.y); if dx * hx + dy * hy < -al * 0.4 && dx * dx + dy * dy > 200.0 { return false; }
        let (mut b, mut k) = (1e9, 0); for i in 0..w.n { let q = sq(w.x[i] - o.x) + sq(w.y[i] - o.y); if q < b { b = q; k = i; } } if b > 60.0 || k == 0 { return false; }
        let (hx, hy, ex, ey) = (w.hx[k], w.hy[k], o.x - w.x[k], o.y - w.y[k]); let (along, lat) = (ex * hx + ey * hy, (-ex * hy + ey * hx).abs()); let (mut hl, mut hw, mut c) = (0.4, 0.4, 1.0); let ped = o.is(PERSON); let r = ride(n);
        if !ped { let (ox, oy) = facing(n); let s = (ox * hy - oy * hx).abs(); c = ox * hx + oy * hy; hl = c.abs() * len(n) / 2.0 + s * wid(n) / 2.0; hw = s * len(n) / 2.0 + c.abs() * wid(n) / 2.0; }
        let s = w.s0 + k as f64 * 1.5 + along; if s < sf - al * 0.35 || lat > aw / 2.0 + hw + if ped { 0.75 } else if call { 0.05 } else { 0.2 } { return false; } if s - hl < sf - 1.0 && !ped && c > 0.5 && is(boss(n), LANE) && r.id < id && s < sf { return false; }
        let g = s - hl - sf; if g < gap { gap = g; best = Some((boss(n), if is(boss(n), LANE) { (ride(boss(n)).v * c).max(0.0) } else { (r.vx * hx + r.vy * hy).max(0.0) })); } false
    });
    best.map(|(n, vel)| Lead { s: sf + gap, who: who(n), vel, t: clock() })
}

// ---------------------------------------------------------------- junctions
/// who goes first. bigger number wins
fn rank(a: usize) -> f64 {
    let d = drive(a); let call = is(a, CALL); let Some(m) = &d.at else { return if call { 20.0 } else { 6.0 } }; let inside = d.inside as i32 as f64; if call { return 20.0 + inside; } let t = m.turn;
    let r = match if m.kind == Kind::In { m.from.unwrap_or(Kind::Sig) } else { m.kind } { Kind::Sig => if m.red.get() { 1.0 } else if t < 0 { 4.0 } else if t > 0 { 5.5 } else { 6.0 }, Kind::Stop => if t != 0 { 1.5 } else { 2.0 }, Kind::Yield => if t != 0 { 2.0 } else { 2.5 }, Kind::Even => 3.0, _ => if t < 0 { 4.0 } else { 6.0 } };
    r + inside + if d.wait_t > 5.0 + ride(a).temper * 2.0 { 5.0 + d.wait_t * 0.2 } else { 0.0 } + nerve(a) * if ride(a).nuts == GTA { 6.0 } else { 2.5 }
}
/// seconds to cover d meters pulling away from v
fn pull_away(d: f64, v: f64) -> f64 { if d <= 0.0 { 0.0 } else { (-v + (v * v + 4.0 * d).sqrt()) / 2.0 } }
pub fn conflict(a: usize, sf: f64) -> f64 {
    let p = path(a); let m = drive(a).at.clone().unwrap(); let mut end = m.jn + m.w + 7.0; for q in &p.marks { if q.kind == Kind::In && q.real && q.jn > m.jn && q.jn < end + 18.0 { end = q.jn + q.w + 7.0; } }
    let (al, aw, av, az, back) = (len(a), wid(a), ride(a).v, body(a).z, tail(a)); let w = way_ahead(a, end - drive(a).s + al); let i0 = ((sf - w.s0) / 1.5).floor().max(1.0) as usize; let ra = rank(a); let call = is(a, CALL) || ride(a).nuts == GTA; let guts = nerve(a); let ok = 1.0 - guts * 0.7; let (mut hold, mut zip): (f64, Option<(f64, f64)>) = (INF, None);
    any(a, m.k.0, m.k.1, 50.0, |n, o| {
        if o.is(PERSON | PARKED | DEAD) || (o.z - az).abs() > 3.0 || skips(a, boss(n)) { return false; } let r = ride(n); let ol = len(n); let lane = o.is(LANE) && drives(n) && drive(n).path.is_some();
        let mut line; let (u, many, of, vo): (&Swath, usize, f64, f64);
        if lane {
            of = front(n); let s = drive(n).stop; let stop = if s > of - 1.0 && (r.v < 0.3 || r.v * r.v / 8.0 < s - of) { s + 0.4 } else { INF }; let far = (ol + 12.0 + r.v * 4.2).min(stop - drive(n).s + ol * (0.5 - REAR));
            let k = crowd().swath[n].get_or_insert_with(|| Box::new(Swath::new())); if k.t != clock() { swath(n, ol + 12.0 + r.v * 4.2, k); k.t = clock(); } u = k; many = k.n.min((far / 1.5).floor().max(1.0) as usize); vo = r.v;
        } else {
            let v = hypot(r.vx, r.vy); if v < 2.0 { return false; } let (ux, uy) = (r.vx / v, r.vy / v); let c = ((ol + v * 2.2) / 1.5).ceil().min(40.0) as usize; line = Swath::new(); line.n = c;
            for k in 0..c { let d = k as f64 * 1.5 - ol / 2.0; line.x[k] = o.x + ux * d; line.y[k] = o.y + uy * d; line.hx[k] = ux; line.hy[k] = uy; } u = &line; many = c; of = ol; vo = v;
        }
        let lim = sq((aw + wid(n)) / 2.0 + 0.45);
        // nearly everybody's nowhere near our line, so rule those out all at once
        let (mut x0, mut x1, mut y0, mut y1) = (INF, -INF, INF, -INF); for j in 0..many { x0 = x0.min(u.x[j]); x1 = x1.max(u.x[j]); y0 = y0.min(u.y[j]); y1 = y1.max(u.y[j]); } let pad = lim.sqrt() + 0.001; let mut hit = None;
        'out: for i in i0..w.n { let (x, y) = (w.x[i], w.y[i]); if x < x0 - pad || x > x1 + pad || y < y0 - pad || y > y1 + pad { continue; } for j in 0..many { if sq(x - u.x[j]) + sq(y - u.y[j]) < lim { hit = Some((i, j)); break 'out; } } }
        let Some((i, j)) = hit else { return false }; let c = w.hx[i] * u.hx[j] + w.hy[i] * u.hy[j]; let (da, dd) = (w.s0 + i as f64 * 1.5 - sf, u.s0 + j as f64 * 1.5 - of); if c > 0.9 && (i <= i0 + 1 || dd <= 0.0) { return false; } // one of us is already behind the other
        if guts > 0.25 && vo < 0.8 { return false; } if call && (vo < 1.5 || dd > vo * vo / 9.0) { return false; } // they're stopped, or they've got room to
        let ro = if lane { rank(n) } else if o.is(TOWED) && drives(boss(n)) { rank(boss(n)) + 1.0 } else { 20.0 };
        if c > 0.7 && (m.kind == Kind::Merge || drive(a).inside && ro <= ra + 1.0) { if dd < da && zip.is_none_or(|z| da - dd < z.0) { zip = Some(((da - dd - ol).max(0.5), vo)); } return false; } // zipper
        let (to, out_o, ta, out_a) = (if dd <= 0.0 { 0.0 } else { dd / vo.max(3.0) }, (dd + ol + 3.0) / vo.max(2.5), da / av.max(3.0), pull_away(da + al + back + 3.0, av)); if da < av * av / 13.0 && av > 2.0 && !(dd <= 0.0) { return false; }
        let go = if dd <= 0.0 { vo > 1.0 && out_o < ta - 0.2 } else if dd < vo * vo / 9.0 && vo > 2.0 { out_a < to - 0.6 * ok || out_o < ta } else if ra > ro { true } else if ra < ro { out_a < to - 0.8 * ok || out_o < ta }
            else { let or = |v: f64| if v != 0.0 { v } else { 1e9 }; let (x, y) = (or(drive(a).arr), or(if drives(n) { drive(n).arr } else { 0.0 })); x < y || x == y && ride(a).id < r.id };
        if !go { hold = hold.min(sf + da); } false
    });
    drive(a).zip = zip; if hold == INF { return hold; } let mut at = sf.max(hold - 1.4); for q in &p.marks { if q.real && q.line > sf - 0.7 && q.line < at { at = q.line; } } at
}
/// the line we have to stop at, if there is one
pub fn rules(a: usize, sf: f64, dt: f64) -> f64 {
    let p = path(a); let (d, r) = (drive(a), ride(a)); let v = r.v; let look = (v * v / 3.4 + 12.0).max(16.0); let mut stop = INF; let (call, wild, l, now) = (is(a, CALL) || r.nuts == GTA, is(a, WILD), len(a), clock()); d.at = None; d.inside = false;
    for m in &p.marks { if m.kind == Kind::Sig && sf > m.line + 0.8 && d.s - l < m.jn + m.w { d.pass_sig = m.sig; d.pass_t = now + 15.0; } } // been through this one. the far half of the same light doesn't count
    d.slow_s = INF;
    for m in &p.marks {
        if d.s - l * 0.3 > m.jn + m.w || m.line > sf + look && m.jn > sf + look { if m.line > sf + look { break; } continue; }
        if d.at.is_none() && m.real { d.at = Some(m.clone()); d.inside = sf > m.line + 0.8; } if sf > m.line + 0.8 || m.line > stop { continue; } let far = m.line - sf;
        if call && (m.kind == Kind::Stop || m.kind == Kind::Sig && light(m.sig.unwrap(), m.fx, m.fy) != Light::Green) { d.slow_s = d.slow_s.min(m.line); continue; } // siren's on. slow down, look, go
        if m.kind == Kind::Sig {
            if m.sig == d.pass_sig && now < d.pass_t { continue; } let st = light(m.sig.unwrap(), m.fx, m.fy); m.red.set(false); if st == Light::Green { d.yel = None; continue; }
            if st == Light::Yellow && d.yel != Some(m.k) { d.yel = Some(m.k); d.yel_go = v > 2.0 && (v * v / 6.0 > far || pushy(a) && far < v * 3.8); } if d.yel_go && d.yel == Some(m.k) { continue; } // make up your mind once
            if d.line_k != Some(m.k) { d.line_k = Some(m.k); d.line_t = 0.0; } if far < 2.0 && v < 0.3 { d.line_t += dt; } if st == Light::Red && (m.turn > 0 || wild || d.pulled || r.nuts == MAX) && d.line_t > if d.pulled || r.nuts == MAX { 0.4 } else { 1.2 + r.temper } { m.red.set(true); continue; } stop = m.line; d.calm = now; // right on red, after a stop
        } else if m.kind == Kind::Stop && d.stop_done != Some(m.k) {
            if d.line_k != Some(m.k) { d.line_k = Some(m.k); d.line_t = 0.0; } if far < 1.6 && v < 0.35 { d.line_t += dt; if d.arr == 0.0 { d.arr = now; } if d.line_t > if wild || pushy(a) { 0.05 } else { 0.7 + r.temper * 0.8 } { d.stop_done = Some(m.k); d.line_t = 0.0; } } stop = m.line;
        }
    }
    if d.at.is_none() { d.at = p.marks.iter().find(|m| m.real && m.jn > sf && m.jn < sf + look).cloned(); if d.at.is_none() { d.arr = 0.0; } }
    if let Some(m) = &d.at { if m.kind == Kind::Even && d.arr == 0.0 && m.line - sf < 8.0 { d.arr = now; } if v > 3.0 && !d.inside && m.line - sf > 10.0 { d.arr = 0.0; d.line_t = 0.0; } }
    stop
}
/// how far they can go before they have to wait on a train. already on the tracks, they keep going. no room on the other side, they don't start.
/// q.dumb is how far past the line the rails are, and it only counts at the stupid light. most people there pull up for the second red one and stop right on top of them.
/// red is where a red light just past the tracks has them stopping, if there is one
pub fn tracks(a: usize, sf: f64, look: f64, red: f64) -> f64 {
    let p = path(a); let (l, v) = (len(a), ride(a).v); let all = l + tail(a);
    for q in &p.rail { let fool = q.dumb > 0.0 && ride(a).temper > 0.2; let on = q.line + q.dumb + l * 0.5; let sit = fool && p.marks.iter().any(|m| m.kind == Kind::Sig && m.line > on && m.line < q.end + 45.0 && light(m.sig.unwrap(), m.fx, m.fy) == Light::Red) && sf < on + 2.5 && v * v / 14.0 < on - sf + 1.0; if q.end < sf - all || sf > q.line + 0.8 && !sit { continue; } if q.line > sf + look { break; } let d = q.line - sf; if sf > q.line + 0.8 { return on; } if v * v / 12.0 < d + 1.5 && unsafe { shut(q.c) } != 0 { return q.line; } if sit { return on; } if fool { continue; } if let Some(o) = drive(a).lead && o.vel < 1.2 && o.s > q.line && o.s < q.end + all + 1.5 { return q.line; } if red > q.line && red < q.end + all + 1.0 { return q.line; } }
    INF
}

// ---------------------------------------------------------------- changing lanes
/// room beside us, sh meters to the right?
pub fn clear(a: usize, sh: f64) -> bool {
    let (fx, fy) = facing(a); let (me, l, w, av) = (*body(a), len(a), wid(a), ride(a).v); let (room, t) = if pushy(a) { (0.7, 0.9) } else { (1.5, 2.0) }; let back = tail(a); // the bad ones cut in and let you worry about it
    !any(a, me.x, me.y, 45.0, |n, o| { if o.is(PERSON) || (o.z - me.z).abs() > 3.0 { return false; } let r = ride(n); let (dx, dy) = (o.x - me.x, o.y - me.y); let (al, lat, v, reach) = (dx * fx + dy * fy, -dx * fy + dy * fx, r.vx * fx + r.vy * fy - av, (l + len(n)) / 2.0 + room); (lat - sh).abs() < (w + wid(n)) / 2.0 + 0.3 && al > -reach - back - v.max(0.0) * t && al < reach + (-v).max(0.0) * t })
}
pub fn lanework(a: usize, sf: f64, dt: f64) {
    let d = drive(a); let legs = d.legs.clone(); let l = &legs[d.cur]; let lanes = l.r.lanes(); let n = lanes.len(); let call = is(a, CALL); if call { d.clear_l = clear(a, lanes[0] - l.off() - d.sh); }
    let r = ride(a); r.lane_t -= dt; if r.lane_t > 0.0 || is(a, INTO) { return; } r.lane_t = 0.25; let (mut want, mut due) = (-1, false); let p = path(a); let late = pushy(a); let lead = d.lead;
    for j in d.cur..legs.len() {
        let room = p.start[j + 1] - sf; if room > 60.0 + r.v * 7.0 { break; } let q = &legs[j]; if q.want < 0 { continue; } due = true; want = if q.r.lanes().len() == n { q.want } else if q.want != 0 { n as i32 - 1 } else { 0 };
        if q.lane as i32 == q.want { want = -1; } else if room < 26.0 && room > 14.0 && !q.uturn { let o = choose(q, true, Taste { wild: false, slow: d.spec.slow, big: d.spec.big, you: [0.0; 2], way: None }); if let Some(o) = o && !is(a, WAY) { let mut l = legs[..=j].to_vec(); l[j].pick = Some((o.r, o.i, o.d)); extend(a, Some(l)); return; } } break; // missed it. go straight, turn somewhere else
    }
    if n < 2 || r.v < 2.0 || d.sh.abs() > 0.6 && !call || call && want < 0 { return; }
    if want < 0 && let Some(o) = lead && (is(o.who.n, LANE) || late && o.who.n == car()) && o.vel < p.fast(d.pi, d.s) * if late { 0.95 } else { 0.8 } && o.s - sf < if late { 55.0 } else { 35.0 } { d.slow_t += 0.25; if d.slow_t > if late { 0.0 } else { 0.8 } && !p.marks.iter().any(|m| m.line > sf && m.line < sf + if late { 15.0 } else { 50.0 }) { want = if l.lane > 0 { l.lane as i32 - 1 } else { 1 }; } } else { d.slow_t = 0.0; }
    // the left lane's for getting by somebody or turning left. done with that, get back over
    if want < 0 && !due && l.lane < n - 1 { d.left_t += 0.25; if d.left_t > 3.0 + r.temper * 5.0 && !slow_right(a, lanes[l.lane + 1] - l.off()) { want = l.lane as i32 + 1; } } else { d.left_t = 0.0; }
    if want < 0 || want == l.lane as i32 { return; } let to = if want > l.lane as i32 { l.lane + 1 } else { l.lane - 1 }; let sh = lanes[to] - l.off(); if d.work.is_some() && work_ahead(&legs, d.cur, &p.start, sf, 250.0, |q| if q.r.lanes().len() == n { to } else { q.lane }).is_some_and(|w| w.shut) { return; }
    r.blink = sign(sh); if !clear(a, if call { sh - d.sh } else { sh }) { return; } relane(a, to); let d = drive(a); d.slow_t = 0.0; d.left_t = 0.0; ride(a).lane_t = if late { 0.8 } else { 1.8 };
}
/// the lane ends up ahead. get over when there's room. no room, wait at the barrels till somebody's nice. says where to stop
pub fn closing(a: usize, sf: f64, dt: f64) -> f64 {
    let (d, r) = (drive(a), ride(a)); d.work = work_ahead(&d.legs, d.cur, &path(a).start, sf - 2.0, 70.0 + r.v * (5.0 + (1.0 - r.temper) * 5.0), |l| l.lane); let Some(w) = d.work.clone() else { return INF }; let legs = d.legs.clone(); let l = &legs[d.cur]; let z = &w.z;
    if w.shut {
        d.wk_t -= dt; let mine = l.r.zones.borrow().iter().any(|q| Rc::ptr_eq(q, z));
        if mine && d.wk_t <= 0.0 && (d.sh.abs() < 0.6 || r.v < 1.0) { let to = (l.lane as i32 + (z.to - l.lane as i32).signum()) as usize; d.wk_t = 0.2; let sh = l.r.lanes()[to] - l.off() - d.sh; r.blink = sign(sh); if (w.at - sf > r.v * sh.abs() / 1.5 || w.at < sf) && clear(a, sh) { relane(a, to); drive(a).wk_t = 1.0; ride(a).lane_t = 2.5; return INF; } }
        return if w.at - 18.0 > sf - 2.0 { w.at - 18.0 } else { INF }; // already past the barrels? then just get out of there
    }
    // the zipper. whoever's got the open lane lets one in, then goes
    let (fx, fy) = facing(a); let (me, al) = (*body(a), len(a)); d.let_c -= dt; let waits = |n: usize| is(n, LANE) && drives(n) && drive(n).work.as_ref().is_some_and(|w| w.shut);
    if d.let_t > 0.0 {
        d.let_t -= dt; if let Some(o) = d.let_o && o.here() && waits(o.n) && !is(o.n, GONE) { let b = body(o.n); let f = (b.x - me.x) * fx + (b.y - me.y) * fy - (al + len(o.n)) / 2.0 - 2.2; if f > -1.5 { return sf + f.max(0.0); } } d.let_t = 0.0; d.let_c = 5.0; return INF;
    }
    if d.let_c <= 0.0 && w.at - sf < 60.0 && w.at - sf > -4.0 {
        let (mut b, mut best) = (30.0, None); any(a, me.x, me.y, 32.0, |n, o| { if !waits(n) || ride(n).v > 5.0 || !drive(n).work.as_ref().is_some_and(|w| Rc::ptr_eq(&w.z, z)) { return false; } let (dx, dy) = (o.x - me.x, o.y - me.y); let f = dx * fx + dy * fy; let g = f - (al + len(n)) / 2.0; if (-dx * fy + dy * fx).abs() < 5.0 && g > 2.0 + r.v * r.v / 6.0 && f < b { b = f; best = Some(who(n)); } false });
        if best.is_some() { d.let_o = best; d.let_t = 5.0; }
    }
    INF
}
/// no sense getting over if you'd just be stuck behind somebody
fn slow_right(a: usize, sh: f64) -> bool { let (fx, fy) = facing(a); let (me, v) = (*body(a), ride(a).v); any(a, me.x, me.y, 45.0, |n, o| { if o.is(PERSON) || (o.z - me.z).abs() > 3.0 { return false; } let (dx, dy) = (o.x - me.x, o.y - me.y); dx * fx + dy * fy > 0.0 && (-dx * fy + dy * fx - sh).abs() < 1.8 && ride(n).vx * fx + ride(n).vy * fy < v * 0.85 }) }
/// is somebody with a siren coming up on us? anybody close, and anybody further back if we're on the same road
pub fn siren(a: usize) -> bool {
    if is(a, CALL) { return false; } let me = *body(a);
    crowd().loud.iter().any(|&n| { let o = body(n); if n == a || (o.z - me.z).abs() > 3.0 { return false; } let (dx, dy) = (me.x - o.x, me.y - o.y); let d = hypot(dx, dy); if d > 75.0 { return false; } let (fx, fy) = facing(n); dx * fx + dy * fy > 0.0 && (d < 38.0 || (-dx * fy + dy * fx).abs() < 9.0) })
}
/// over to the curb. if there's somebody in the next lane, keep rolling till there's a hole
pub fn curb(a: usize, l: &Leg) -> f64 { (l.r.w / 2.0 - wid(a) / 2.0 - 0.1 - l.off()).max(0.0) }
/// where somebody with a siren drives: down the middle on a two lane, the fast lane on anything bigger, back in line to turn right
pub fn middle(a: usize, l: &Leg, sf: f64) -> f64 {
    let d = drive(a); let p = path(a); let (lanes, o) = (l.r.lanes(), l.off()); if d.work.is_some() || d.around.is_some() || l.r.z.is_some() || l.turn > 0 && p.start[d.cur + 1] - sf < 26.0 || d.cur > 0 && d.legs[d.cur - 1].turn != 0 && d.s - p.start[d.cur] < 9.0 { return 0.0; }
    if !l.r.one && lanes.len() < 2 && !l.r.med { return clamp(o - 2.3, -0.5, 0.1) - o; } let e = lanes[0] - o; if (d.sh - e).abs() < 0.4 || d.clear_l { e } else { d.sh }
}

// ---------------------------------------------------------------- the bad ones
// ryan's numbers: 20% slowpokes, 40% normal, 40% speeders, counting everything on the road. golf carts, scooters and slabs are slowpokes just by being there and the big trucks don't speed,
// so the two numbers down here are off to make up for it. what kind of driver somebody is and how short their fuse is (temper) are two different dice, so there's angry slowpokes too
// lost: slowpoke. brakes for nothing, blinker's been on since tuesday
// phone: a few of the normal ones. wanders in the lane and looks down for a few seconds at a time. usually looks up before it hits something
// the speeders come three ways, and it gets worse as you go down:
// late: asshole beaumont. twice what everybody ought to be doing, on your bumper, on the horn, through the yellow, around you on a two lane
// max: mad max. all that, and a red light's a suggestion. won't wait behind anybody, goes up over the curb and around
// gta: actual gta players. doesn't stop for anything, people on foot included. shoves whoever's in the way
// nobody texts on a motorcycle, and the fast ones nearly always speed. the slow stuff can't, it hasn't got it in it
const SLOWPOKES: f64 = 0.13;
const SPEEDERS: f64 = 0.47;
const MAD_MAX: f64 = 0.27; // of the speeders
const PLAYER: f64 = 0.18; // same. the rest are assholes
const TEXTING: f64 = 0.1; // of the normal ones
#[unsafe(no_mangle)]
pub extern "C" fn oddball(a: usize) {
    let (d, r) = (drive(a), ride(a)); let s = d.spec; if s.sway != 0.0 || s.mass > 3.0 { return; } let fast = if s.slow { 0.0 } else if s.badidea { 0.8 } else if s.possum { 0.05 } else { SPEEDERS }; let slow = if s.bike && !s.slow || s.possum { 0.0 } else { SLOWPOKES };
    let (t, u) = (random(), random()); if t < fast { r.nuts = if s.bike || u >= MAD_MAX + PLAYER { LATE } else if u < PLAYER { GTA } else { MAX }; } else if t < fast + slow { r.nuts = LOST; } else if u < TEXTING && !s.bike && !s.slow { r.nuts = PHONE; } else { return; }
    d.odd_t = rand(2.0, 7.0); d.wrong = if random() < 0.5 { 1.0 } else { -1.0 };
}
pub fn honk(a: usize, loud: f64) { if !drives(a) || drive(a).horn_t > clock() { return; } drive(a).horn_t = clock() + rand(3.0, 7.0) * (1.0 - nerve(a) * 0.5); blow(a, loud); }
/// they looked down. what they'd have stopped for doesn't count till they look up. most look up just in time and stand on it. people on foot always get seen
fn eyes(a: usize, sf: f64, stop: f64) -> f64 { let d = drive(a); let v = ride(a).v; let far = (stop - sf).min(d.lead.map_or(INF, |o| o.s - sf - o.vel * 1.2)); if d.lead.is_some_and(|o| is(o.who.n, PERSON)) || !d.blind && far < v * v / 11.0 + 3.0 { d.text = 0.0; return stop; } d.lead = None; d.zip = None; INF }
/// around somebody slow, on the wrong side of the road, if there's a gap in what's coming
fn swing(a: usize, sf: f64) {
    let (d, r) = (drive(a), ride(a)); let l = &d.legs[d.cur]; let p = path(a); let Some(o) = d.lead else { return }; let e = o.who.n;
    if d.around.is_some() || d.work.is_some() || l.lane > 0 || l.r.one || l.r.med || l.r.z.is_some() || l.r.lanes().len() > 1 || r.v < 5.0 || o.vel < 3.0 || o.vel > r.v + 1.0 || o.s - sf > 20.0 || pushy(e) && nerve(a) < 0.4 || d.sh.abs() > 0.8 { return; }
    let (fx, fy) = facing(a); let need = 28.0 + r.v * 2.8; if p.marks.iter().any(|m| m.line > sf - 5.0 && m.line < sf + need) || p.len < d.s + need { return; } let mut s = 10.0; while s < need { let q = p.at(d.s + s, d.pi); if q.hx * fx + q.hy * fy < 0.97 { return; } s += 10.0; }
    let me = *body(a); let gap = o.s - sf;
    if any(a, me.x + fx * 70.0, me.y + fy * 70.0, 90.0, |n, q| { if n == e { return false; } let (dx, dy) = (q.x - me.x, q.y - me.y); let (al, la) = (dx * fx + dy * fy, -dx * fy + dy * fx); let (ox, oy) = facing(n); la.abs() < l.r.w && al > -8.0 && al < if ox * fx + oy * fy < 0.0 && !q.is(PARKED) { 115.0 } else { gap + 25.0 } }) { return; }
    let b = body(e); let to = -(b.x - me.x) * fy + (b.y - me.y) * fx + d.sh - (wid(a) + wid(e)) / 2.0 - 0.9; if l.off() + to < wid(a) / 2.0 - l.r.w / 2.0 { return; } d.around = Some(o.who); d.to = to; d.swing = clock() + 7.0; honk(a, 0.5);
}
/// up over the curb, or wherever there's room, around anybody who isn't going fast enough. they don't even slow down
fn dive(a: usize, sf: f64) {
    let (d, r) = (drive(a), ride(a)); let Some(o) = d.lead else { return }; let e = o.who.n; if d.around.is_some() || d.work.is_some() || d.try_t > clock() || !(is(e, LANE) || e == car() && !is(e, PERSON)) || r.v < 1.0 || o.s - sf > 8.0 + r.v * 1.3 || o.vel > 14.0 || o.vel > path(a).fast(d.pi, d.s) * 0.85 { return; }
    d.try_t = clock() + 0.5; if crate::stuck::pass(a, e, true) { honk(a, 0.8); }
}
/// swangin. a slab with nobody in front of it drifts from one side of its lane to the other, nice and slow
pub fn swang(a: usize) -> f64 { sin(clock() * 1.15 + ride(a).id) * drive(a).spec.sway }
pub fn wander(a: usize) -> f64 { let id = ride(a).id; let s = sin(clock() * 0.8 + id * 1.7) * 0.6 + sin(clock() * 0.31 + id) * 0.5; s * if drive(a).text > 0.0 { 1.1 } else { 0.55 } }
/// what they feel like doing right now. runs when they look around, not every step
pub fn whim(a: usize, sf: f64, mut stop: f64, t: f64) -> f64 {
    let (d, r) = (drive(a), ride(a)); d.odd_t -= t; let o = d.lead;
    if pushy(a) { swing(a, sf); if feral(a) { dive(a, sf); } if let Some(o) = o && o.s - sf < 7.0 && (r.v > 2.0 || o.who.n == car() && !(stop < sf + 12.0)) && o.vel < 14.0 { honk(a, rand(0.3, 1.0)); } }
    else if r.nuts == PHONE {
        if d.text > 0.0 { d.text -= t; stop = eyes(a, sf, stop); if !(d.text > 0.0) { d.odd_t = rand(3.0, 9.0); } }
        else if r.v > 5.0 && d.odd_t < 0.0 { d.text = rand(1.5, 3.5); d.blind = random() < 0.22; }
        // light's been green a while
        if r.v < 0.2 && d.at.as_ref().is_some_and(|m| m.kind == Kind::Sig) && stop < sf + 3.0 { d.nap = rand(2.0, 4.5); }
        else if d.nap > 0.0 && r.v < 0.5 { d.nap -= t; if o.is_none_or(|o| o.s - sf > 6.0) { stop = stop.min(sf + 0.3); let me = *body(a); let nap = d.nap; any(a, me.x, me.y, 14.0, |n, _| { if behind(n, a) != 0 && nap < 2.0 { honk(n, 0.6); } false }); } } else { d.nap = 0.0; }
    } else if d.odd_t < 0.0 { d.tap = clock() + rand(0.6, 1.6); d.odd_t = rand(5.0, 13.0); if random() < 0.3 { d.wrong = -d.wrong; } }
    stop
}
/// stop short of whoever they came for. the closest the road gets to them, less however far back they want to be
pub fn pull_over(a: usize, sf: f64) -> f64 {
    let (r, b) = (ride(a), body(a)); if hypot(r.hx - b.x, r.hy - b.y) > 70.0 { return INF; } let w = way_ahead(a, 85.0); let (mut best, mut k) = (1e9, 0); for i in 0..w.n { let d = hypot(w.x[i] - r.hx, w.y[i] - r.hy); if d < best { best = d; k = i; } }
    if k + 1 < w.n && best < r.hr { (sf - 0.5).max(w.s0 + k as f64 * 1.5 - r.hback) } else { INF }
}
