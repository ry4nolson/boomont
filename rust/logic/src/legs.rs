//! picking a route. a leg is one straight piece of road, and a route is a list of them
use crate::math::*;
use crate::roads::*;
use std::rc::Rc;

#[derive(Clone)]
pub struct Leg {
    pub r: R, pub i: i32, pub d: i32, pub fx: f64, pub fy: f64, pub len: f64, pub ax: f64, pub ay: f64, pub x: f64, pub y: f64, pub za: f64, pub zb: f64, pub k: Key,
    /// lane is which one they're in, want is which one they've got to be in by the end of it, or -1
    pub lane: usize, pub want: i32,
    /// which way they turn at the end of it, and how much
    pub turn: i32, pub th: f64, pub uturn: bool, pub pick: Option<(R, i32, i32)>,
}
pub fn leg(r: &R, i: i32, d: i32, lane: usize) -> Leg {
    let (fx, fy, len) = r.way(i, d); let e = (i + d) as usize; let (a, b) = (r.p[i as usize], r.p[e]); let z = |i: usize| r.z.as_ref().map_or(0.0, |z| z[i]);
    Leg { r: r.clone(), i, d, fx, fy, len, ax: a[0], ay: a[1], x: b[0], y: b[1], za: z(i as usize), zb: z(e), k: Key(b[0], b[1]), lane: lane.min(r.lanes().len() - 1), want: -1, turn: 0, th: 0.0, uturn: false, pick: None }
}
impl Leg { pub fn off(&self) -> f64 { self.r.lanes()[self.lane] } }

/// how the road bends from one leg to the next, and which lane you have to be in for it
pub fn meet(a: &mut Leg, b: &mut Leg) {
    a.th = atan2(a.fx * b.fy - a.fy * b.fx, a.fx * b.fx + a.fy * b.fy); a.turn = if a.th.abs() > 0.6 { sign(a.th) as i32 } else { 0 }; let (n, m) = (a.r.lanes().len(), b.r.lanes().len()); a.want = -1;
    if a.turn != 0 { a.want = if a.turn > 0 { n as i32 - 1 } else { 0 }; b.lane = if a.turn > 0 { m - 1 } else { 0 }; return; }
    if !same(&a.r, &b.r) && a.r.one && b.r.one && node(a.k).n > 2 { // freeway forks and merges: which side is the other road on?
        let o = meets(a.k); let other = if b.r.c > a.r.c { o.iter().find(|q| !same(&q.0, &b.r) && !same(&q.0, &a.r) && q.0.one && q.1 == 0).or_else(|| o.iter().find(|q| same(&q.0, &a.r) && (q.1 as i32) < a.r.last())) } else { None };
        if let Some((r, i)) = other && n > 1 { let (ox, oy, _) = r.way(*i as i32, 1); let s = ox * b.fy - oy * b.fx; if s.abs() > 0.01 { a.want = if s > 0.0 { n as i32 - 1 } else { 0 }; } }
        if b.r.c < a.r.c && m > 1 { b.lane = if a.fx * b.fy - a.fy * b.fx < 0.0 { m - 1 } else { 0 }; return; }
    }
    let at = a.off(); let l = b.r.lanes(); let mut best = 0; for (k, o) in l.iter().enumerate() { if (o - at).abs() < (l[best] - at).abs() { best = k; } } b.lane = best;
}

/// everything about somebody that changes which way they'd go
#[derive(Clone, Copy)]
pub struct Taste { pub wild: bool, pub slow: bool, pub big: bool, /// where you are, for the ones who want you to hear them
    pub you: [f64; 2], /// somebody with somewhere to be. rescue.js picks for them
    pub way: Option<usize> }
#[link(wasm_import_module = "g")]
unsafe extern "C" { /// which of the n options on the scratch paper, three numbers each. the leg they're on is the first three
    fn way(who: usize, n: usize) -> i32; }

pub fn choose(l: &Leg, straight: bool, t: Taste) -> Option<Opt> {
    let mut o = options(&l.r, l.i + l.d, l.fx, l.fy);
    if let Some(who) = t.way && !straight && !o.is_empty() {
        paper(3 + o.len() * 3); let p = pad(); p[0] = l.r.id as f64; p[1] = l.i as f64; p[2] = l.d as f64; for (k, q) in o.iter().enumerate() { p[3 + k * 3] = q.r.id as f64; p[4 + k * 3] = q.i as f64; p[5 + k * 3] = q.d as f64; }
        let k = unsafe { way(who, o.len()) }; if k >= 0 { return Some(o.swap_remove(k as usize)); }
    }
    if straight { o.retain(|q| q.dx * l.fx + q.dy * l.fy > 0.83); } if o.is_empty() { return None; }
    if t.wild { if o.iter().any(|q| q.r.c > 1) { o.retain(|q| q.r.c > 1); } for q in &mut o { if q.dx * (t.you[0] - l.x) + q.dy * (t.you[1] - l.y) > 0.0 { q.w *= 4.0; } } } // dirt bikes stay off the interstate, and mostly somewhere you can hear them
    if t.slow { let ok = |q: &Opt| q.r.c > 1 && q.r.c != 5; if o.iter().any(ok) { o.retain(ok); } for q in &mut o { if q.r.c < 4 && l.r.c >= q.r.c + 1 { q.w *= 0.3; } } } // a golf cart's got no business on a ramp
    if t.big { let ok = |q: &Opt| (q.r.c < 4 || q.r.c == 5) && (q.r.one || !dead_end(&q.r, q.d)); if o.iter().any(ok) { o.retain(ok); } for q in &mut o { q.w *= [4.0, 3.0, 2.0, 0.5, 0.1, 1.5, 0.05][(q.r.c as usize).min(6)]; if q.dx * l.fx + q.dy * l.fy < 0.0 { q.w *= 0.1; } } } // an 18 wheeler sticks to the interstate and the wide ones, and doesn't try the hairpins
    let many = o.len() > 1; for q in &mut o { if !q.r.one && many && dead_end(&q.r, q.d) { q.w *= 0.08; } }
    let mut t = random() * o.iter().fold(0.0, |s, q| s + q.w); let mut k = o.len() - 1; for (i, q) in o.iter().enumerate() { t -= q.w; if t <= 0.0 { k = i; break; } } Some(o.swap_remove(k))
}

/// the next work zone on a route. shut: they're in a lane that ends. at: how far down their line it ends
#[derive(Clone)]
pub struct Work { pub z: Rc<Zone>, pub shut: bool, pub at: f64 }
/// how far down its road a leg starts, the way work zones count it
pub fn from(l: &Leg) -> f64 { let d = &l.r.far; if l.d > 0 { d[l.i as usize] } else { d[d.len() - 1] - d[l.i as usize] } }
/// within `look` meters of their bumper. lane says which lane they'd be in on each leg
pub fn work_ahead(legs: &[Leg], cur: usize, start: &[f64], s: f64, look: f64, lane: impl Fn(&Leg) -> usize) -> Option<Work> {
    for j in cur..legs.len() {
        if j >= start.len() || !(start[j] - s < look) { break; } let l = &legs[j]; let zones = l.r.zones.borrow();
        if !zones.is_empty() { let u0 = from(l); for z in zones.iter() { if z.d == l.d && z.c > u0 && z.a < u0 + l.len {
            let k = z.neck.get(lane(l)).copied().flatten(); let s0 = start[j] - u0; let at = s0 + k.unwrap_or(z.a); if s0 + z.c > s && at - s < look { return Some(Work { z: z.clone(), shut: k.is_some(), at }); }
        } } }
        if l.turn != 0 { break; }
    }
    None
}
