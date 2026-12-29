//! the streets, the lights and the road work, the way traffic sees them. npc.js hands them over when a town shows up
use crate::math::*;
use std::cell::{Cell, OnceCell, RefCell};
use std::collections::HashMap;
use std::hash::{BuildHasherDefault, Hasher};
use std::ptr::addr_of_mut;
use std::rc::Rc;

/// where two roads touch. they only connect if it's the exact same spot
#[derive(Clone, Copy, PartialEq)]
pub struct Key(pub f64, pub f64);
impl Eq for Key {}
impl std::hash::Hash for Key { fn hash<H: Hasher>(&self, h: &mut H) { h.write_u64((self.0 + 0.0).to_bits()); h.write_u64((self.1 + 0.0).to_bits()); } }
#[derive(Default)]
pub struct Mix(u64);
impl Hasher for Mix { fn finish(&self) -> u64 { self.0 ^ (self.0 >> 29) } fn write(&mut self, _: &[u8]) {} fn write_u64(&mut self, v: u64) { self.0 = (self.0.rotate_left(23) ^ v ^ (v >> 31)).wrapping_mul(0x9E37_79B9_7F4A_7C15); } }
type Map<V> = HashMap<Key, V, BuildHasherDefault<Mix>>;

/// m/s, by what kind of road it is. 0 is the interstate, 7 is a back street
pub const SPEED: [f64; 8] = [29.0, 24.0, 16.0, 15.0, 13.0, 12.0, 10.0, 6.5];

/// one work zone. works.js explains the letters
pub struct Zone { pub d: i32, pub a: f64, pub c: f64, pub pace: f64, pub keep: f64, pub to: i32, pub n: i32, pub first: f64, pub neck: Vec<Option<f64>> }
pub struct Road {
    pub id: usize, pub w: f64, pub c: i32, pub one: bool, pub med: bool, pub five: bool, pub p: Vec<[f64; 2]>, pub z: Option<Vec<f64>>,
    lanes: OnceCell<Vec<f64>>, stops: [Cell<Option<bool>>; 2], pub far: Vec<f64>, pub zones: RefCell<Vec<Rc<Zone>>>,
}
pub type R = Rc<Road>;
pub fn same(a: &R, b: &R) -> bool { Rc::ptr_eq(a, b) }
#[derive(Clone, Copy, Default)]
pub struct Control { pub sig: Option<u32>, pub stop: bool, pub cross: bool }
/// arms, widest road and biggest road at a point
pub struct Node { pub n: i32, pub w: f64, pub arms: Vec<(f64, f64, R)> }
struct City { roads: Vec<Option<R>>, meets: Map<Vec<(R, usize)>>, control: Map<Control>, nodes: Map<Rc<Node>>, pad: Vec<f64> }
static mut CITY: Option<City> = None;
// one thread, and nothing in here hangs on to it past its own line
fn city() -> &'static mut City { unsafe { (*addr_of_mut!(CITY)).get_or_insert_with(|| City { roads: vec![], meets: Map::default(), control: Map::default(), nodes: Map::default(), pad: vec![] }) } }

/// scratch paper both sides write on. anything too long to pass one at a time goes through here
pub fn pad() -> &'static mut Vec<f64> { &mut city().pad }
#[unsafe(no_mangle)] pub extern "C" fn paper(n: usize) -> *mut f64 { let p = pad(); if p.len() < n { p.resize(n, 0.0); } p.as_mut_ptr() }

/// a new road, off the scratch paper: how wide, what class, flags, then its points, then how high each one is
#[unsafe(no_mangle)]
pub extern "C" fn road(n: usize) -> usize {
    let c = city(); let q = &c.pad; let f = q[2] as i32; let p: Vec<[f64; 2]> = (0..n).map(|i| [q[3 + 2 * i], q[4 + 2 * i]]).collect(); let z = (f & 8 != 0).then(|| q[3 + 2 * n..3 + 3 * n].to_vec());
    let mut far = vec![0.0]; for i in 1..n { far.push(far[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); }
    let id = c.roads.len(); let r = Rc::new(Road { id, w: q[0], c: q[1] as i32, one: f & 1 != 0, med: f & 2 != 0, five: f & 4 != 0, p, z, lanes: OnceCell::new(), stops: [Cell::new(None), Cell::new(None)], far, zones: RefCell::new(vec![]) });
    c.roads.push(Some(r)); id
}
/// now it connects to whatever it touches
#[unsafe(no_mangle)] pub extern "C" fn connect(id: usize) { let c = city(); let Some(r) = &c.roads[id] else { return }; for (i, p) in r.p.iter().enumerate() { c.meets.entry(Key(p[0], p[1])).or_default().push((r.clone(), i)); } }
/// that town's gone. a car that's still on one of its roads keeps it till it's off
#[unsafe(no_mangle)]
pub extern "C" fn unroad(id: usize) {
    let c = city(); let Some(r) = c.roads[id].take() else { return };
    for p in &r.p { let k = Key(p[0], p[1]); c.nodes.remove(&k); if let Some(l) = c.meets.get_mut(&k) { l.retain(|q| !same(&q.0, &r)); if l.is_empty() { c.meets.remove(&k); } } }
}
/// 1 is a light, 2 a stop sign, 3 a crosswalk, and 0 takes it down
#[unsafe(no_mangle)]
pub extern "C" fn control(x: f64, y: f64, kind: u32, sig: u32) { let c = city(); let k = Key(x, y); if kind == 0 { c.control.remove(&k); } else { c.control.insert(k, Control { sig: (kind == 1).then_some(sig), stop: kind == 2, cross: kind == 3 }); } }
/// road work on one of them, off the scratch paper
#[unsafe(no_mangle)]
pub extern "C" fn dug(id: usize, n: usize) {
    let c = city(); let q = &c.pad; let Some(r) = &c.roads[id] else { return };
    r.zones.borrow_mut().push(Rc::new(Zone { d: q[0] as i32, a: q[1], c: q[2], pace: q[3], keep: q[4], to: q[5] as i32, n: q[6] as i32, first: q[7], neck: q[8..8 + n].iter().map(|v| (!v.is_nan()).then_some(*v)).collect() }));
}

#[link(wasm_import_module = "g")]
unsafe extern "C" {
    /// puts every piece of road that touches this box on the scratch paper, five numbers each: both ends, and which road. says how many
    fn segs(x0: f64, y0: f64, x1: f64, y1: f64) -> usize;
    fn signal(light: u32, dx: f64, dy: f64) -> u32;
}
pub struct Seg { pub a: [f64; 2], pub b: [f64; 2], pub r: R }
pub fn pieces(x: f64, y: f64, far: f64) -> Vec<Seg> {
    let n = unsafe { segs(x - far, y - far, x + far, y + far) }; let c = city();
    (0..n).filter_map(|i| { let q = &c.pad[i * 5..i * 5 + 5]; if q[4] < 0.0 { return None; } Some(Seg { a: [q[0], q[1]], b: [q[2], q[3]], r: c.roads[q[4] as usize].clone()? }) }).collect()
}
pub fn by_id(id: usize) -> Option<R> { city().roads.get(id)?.clone() }
pub fn meets(k: Key) -> &'static [(R, usize)] { city().meets.get(&k).map_or(&[], |v| v) }
pub fn control_at(k: Key) -> Option<Control> { city().control.get(&k).copied() }

impl Road {
    pub fn last(&self) -> i32 { self.p.len() as i32 - 1 }
    pub fn drives(&self) -> bool { self.c <= 6 }
    /// which way it goes from point i, and how far to the next one
    pub fn way(&self, i: i32, d: i32) -> (f64, f64, f64) { let (a, b) = (self.p[i as usize], self.p[(i + d) as usize]); let (x, y) = (b[0] - a[0], b[1] - a[1]); let mut l = hypot(x, y); if l == 0.0 { l = 1.0; } (x / l, y / l, l) }
    /// lanes match the paint in world.js. 0 is the one by the middle line (or the far left on a one way)
    pub fn lanes(&self) -> &[f64] {
        self.lanes.get_or_init(|| {
            let half = self.w / 2.0; if self.five { return vec![self.w * 0.2, self.w * 0.4]; }
            if !self.one && half < 5.25 { return vec![(half / 2.0).max(half - 1.6)]; } // one lane each way. stay over by the curb, not in the middle of your half
            let wide = if self.one { self.w } else { half }; let n = (wide / 3.5 + 0.5).floor().max(1.0); let w = wide / n;
            let mut l: Vec<f64> = (0..n as i32).map(|k| (if self.one { -half } else { 0.0 }) + (k as f64 + 0.5) * w + if self.med && k == 0 { 0.6 } else { 0.0 }).collect();
            // the two halves of a divided road get drawn over each other when the map has them too close. stay on our side of the middle
            if self.one && n > 1.0 && self.c > 1 {
                let mut d: f64 = 99.0;
                for i in 0..self.p.len() - 1 {
                    let (p, q) = (self.p[i], self.p[i + 1]); let (dx, dy) = (q[0] - p[0], q[1] - p[1]); let len = hypot(dx, dy); if len < 12.0 { continue; } let (x, y) = (p[0] + dx / 2.0, p[1] + dy / 2.0);
                    for s in pieces(x, y, 12.0) {
                        if s.r.id == self.id || !s.r.one || s.r.c > 6 { continue; } let (ex, ey) = (s.b[0] - s.a[0], s.b[1] - s.a[1]); let mut e = hypot(ex, ey); if e == 0.0 { e = 1.0; }
                        if (ex * dx + ey * dy) / e / len > -0.9 || seg_t(x, y, s.a[0], s.a[1], s.b[0], s.b[1]) % 1.0 == 0.0 { continue; } d = d.min(seg_d2(x, y, s.a[0], s.a[1], s.b[0], s.b[1]).sqrt());
                    }
                }
                let ok: Vec<f64> = l.iter().copied().filter(|o| -o < d / 2.0 - 1.1).collect(); l = if ok.is_empty() { vec![l[l.len() - 1]] } else { ok };
            }
            l
        })
    }
}
#[unsafe(no_mangle)] pub extern "C" fn lanes(id: usize) -> usize { let Some(r) = by_id(id) else { return 0 }; let l = r.lanes(); paper(l.len()); pad()[..l.len()].copy_from_slice(l); l.len() }

pub fn node(k: Key) -> Rc<Node> {
    if let Some(q) = city().nodes.get(&k) { return q.clone(); }
    let mut q = Node { n: 0, w: 0.0, arms: vec![] };
    for (r, i) in meets(k) { if !r.drives() { continue; } q.w = q.w.max(r.w); let i = *i as i32; for d in [1, -1] { if i + d >= 0 && i + d <= r.last() { q.n += 1; let (x, y, _) = r.way(i, d); q.arms.push((x, y, r.clone())); } } }
    let q = Rc::new(q); city().nodes.insert(k, q.clone()); q
}

#[derive(Clone)]
pub struct Opt { pub r: R, pub i: i32, pub d: i32, pub w: f64, pub dx: f64, pub dy: f64 }
/// where to go from point i of road r, headed (hx, hy). the same as options() in npc.js, for cars
pub fn options(r: &R, i: i32, hx: f64, hy: f64) -> Vec<Opt> {
    let p = r.p[i as usize]; let at = meets(Key(p[0], p[1])); let me = [(r.clone(), i as usize)]; let at = if at.is_empty() { &me[..] } else { at }; let mut out = vec![];
    for (q, j) in at {
        if !q.drives() { continue; } let j = *j as i32;
        for d in [1, -1] {
            if d == 1 && j >= q.last() || d == -1 && (j <= 0 || q.one) { continue; }
            let (dx, dy, _) = q.way(j, d); let dot = dx * hx + dy * hy; if dot < -0.9 { continue; } // no u-turns
            let mut w = pow(dot + 1.15, 3.0); if q.c > r.c + 1 { w *= 0.3; } out.push(Opt { r: q.clone(), i: j, d, w, dx, dy });
        }
    }
    out
}
/// a road that just stops. nobody drives down one unless they live there
pub fn dead_end(r: &R, d: i32) -> bool {
    let at = &r.stops[(d > 0) as usize]; if let Some(v) = at.get() { return v; }
    let i = if d > 0 { r.last() } else { 0 }; let (x, y, _) = r.way(i, -d); let v = options(r, i, -x, -y).is_empty(); at.set(Some(v)); v
}

#[derive(Clone, Copy, PartialEq)]
pub enum Light { Green, Yellow, Red }
/// what color's that light, if you're headed (dx, dy)? npc.js runs those, and the movie bosses them around
pub fn light(c: u32, dx: f64, dy: f64) -> Light { match unsafe { signal(c, dx, dy) } { 0 => Light::Green, 1 => Light::Yellow, _ => Light::Red } }
