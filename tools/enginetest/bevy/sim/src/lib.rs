//! the traffic and people logic from web/think.js, in rust. same math in the same order, so both end up in the same place.
//! plain wasm for the three.js versions (the extern "C" bit at the bottom), a normal crate for the bevy one.
use std::f64::consts::{PI, TAU};

const REAR: f64 = 0.28;
const AC: f64 = 16.0;
pub const B: usize = 24;
pub const ROW: usize = 76;

fn sign(v: f64) -> f64 { if v > 0.0 { 1.0 } else if v < 0.0 { -1.0 } else { 0.0 } }
fn or1(v: f64) -> f64 { if v == 0.0 { 1.0 } else { v } }
fn clamp(v: f64, a: f64, b: f64) -> f64 { if v < a { a } else if v > b { b } else { v } }
fn lerp(a: f64, b: f64, t: f64) -> f64 { a + (b - a) * t }
fn hyp(x: f64, y: f64) -> f64 { (x * x + y * y).sqrt() }
fn ang_diff(a: f64, b: f64) -> f64 { let mut d = (a - b) % TAU; if d > PI { d -= TAU } if d < -PI { d += TAU } d }
fn pow4(v: f64) -> f64 { let q = v * v; q * q }

struct Dice(f64);
impl Dice { fn roll(&mut self) -> f64 { self.0 = (self.0 * 16807.0) % 2147483647.0; self.0 / 2147483647.0 } }

/// reads the flat list of numbers think-wasm.js makes out of the pack
struct Read<'a> { d: &'a [f64], i: usize }
impl Read<'_> {
    fn f(&mut self) -> f64 { self.i += 1; self.d[self.i - 1] }
    fn n(&mut self) -> usize { self.f() as usize }
    fn list(&mut self, n: usize) -> Vec<f64> { self.i += n; self.d[self.i - n..self.i].to_vec() }
    fn list32(&mut self, n: usize) -> Vec<f32> { self.i += n; self.d[self.i - n..self.i].iter().map(|&v| v as f32).collect() }
    fn colors(&mut self) -> Vec<[f32; 3]> { let n = self.n(); (0..n).map(|_| [self.f() as f32, self.f() as f32, self.f() as f32]).collect() }
}

/// one point on a line, everything about it side by side
#[derive(Clone, Copy)]
struct Pt { s: f64, x: f64, y: f64, z: f64, v: f64 }
struct Line { p: Vec<Pt>, len: f64 }
#[derive(Clone, Copy)]
struct Loc { x: f64, y: f64, z: f64, hx: f64, hy: f64, i: usize }
impl Line {
    fn read(r: &mut Read) -> Line {
        let n = r.n(); let len = r.f();
        Line { p: (0..n).map(|_| Pt { x: r.f(), y: r.f(), z: r.f(), v: r.f(), s: r.f() }).collect(), len }
    }
    fn at(&self, s: f64, mut i: usize) -> Loc {
        let p = &self.p[..]; let n = p.len();
        while i > 0 && p[i].s > s { i -= 1 }
        while i < n - 2 && p[i + 1].s < s { i += 1 }
        let (a, b) = (p[i], p[i + 1]); let d = or1(b.s - a.s); let t = (s - a.s) / d; let hx = (b.x - a.x) / d; let hy = (b.y - a.y) / d;
        Loc { x: a.x + hx * d * t, y: a.y + hy * d * t, z: lerp(a.z, b.z, clamp(t, 0.0, 1.0)), hx, hy, i }
    }
    fn vmax(&self, i: usize, s: f64) -> f64 {
        let (a, b) = (self.p[i], self.p[i + 1]); let t = clamp((s - a.s) / or1(b.s - a.s), 0.0, 1.0);
        lerp(a.v * a.v, b.v * b.v, t).sqrt()
    }
}

/// who's where: one flat table, sorted by square. lists come back in the same order the javascript one gives them
#[derive(Default)]
struct Grid { x0: i32, y0: i32, w: i32, h: i32, start: Vec<u32>, items: Vec<u32> }
impl Grid {
    fn cell(&self, i: i32, j: i32) -> usize { ((i - self.x0).clamp(0, self.w - 1) * self.h + (j - self.y0).clamp(0, self.h - 1)) as usize }
    fn fill(&mut self, at: impl Iterator<Item = (usize, u32)> + Clone) {
        let n = (self.w * self.h) as usize; self.start.clear(); self.start.resize(n + 1, 0);
        let mut total = 0; for (c, _) in at.clone() { self.start[c + 1] += 1; total += 1 }
        for i in 0..n { self.start[i + 1] += self.start[i] }
        self.items.resize(total, 0);
        // fill it back to front of each square, then put the starts back
        for (c, id) in at { let s = self.start[c] as usize; self.items[s] = id; self.start[c] += 1 }
        for i in (1..=n).rev() { self.start[i] = self.start[i - 1] } self.start[0] = 0;
    }
    fn near(&self, x: f64, y: f64, rad: f64, mut f: impl FnMut(u32) -> bool) {
        let (i0, i1) = (((x - rad) / AC).floor() as i32, ((x + rad) / AC).floor() as i32); let (j0, j1) = (((y - rad) / AC).floor() as i32, ((y + rad) / AC).floor() as i32);
        for i in i0.max(self.x0)..=i1.min(self.x0 + self.w - 1) {
            let j0 = j0.max(self.y0); let j1 = j1.min(self.y0 + self.h - 1); if j1 < j0 { continue }
            let (a, b) = (self.start[self.cell(i, j0)], self.start[self.cell(i, j1) + 1]);
            for &id in &self.items[a as usize..b as usize] { if f(id) { return } }
        }
    }
}

#[derive(Clone, Copy)]
struct Bx { x: f64, y: f64, c: f64, s: f64, hw: f64, hl: f64 }
struct Solid { b: Bx, r: f64, seen: u32 }
fn over(a: &Bx, b: &Bx) -> Option<f64> {
    let (dx, dy) = (b.x - a.x, b.y - a.y); let mut best = f64::INFINITY;
    for (x, y) in [(a.c, a.s), (-a.s, a.c), (b.c, b.s), (-b.s, b.c)] {
        let d = dx * x + dy * y;
        let ra = (a.c * x + a.s * y).abs() * a.hw + (-a.s * x + a.c * y).abs() * a.hl;
        let rb = (b.c * x + b.s * y).abs() * b.hw + (-b.s * x + b.c * y).abs() * b.hl;
        let pen = ra + rb - d.abs(); if pen <= 0.0 { return None } if pen < best - 1e-6 { best = pen }
    }
    Some(best)
}
fn round(x: f64, y: f64, r: f64, b: &Bx) -> Option<(f64, f64, f64)> {
    let (dx, dy) = (x - b.x, y - b.y); let u = dx * b.c + dy * b.s; let v = -dx * b.s + dy * b.c; let qu = clamp(u, -b.hw, b.hw); let qv = clamp(v, -b.hl, b.hl);
    let q = |i: f64, j: f64| (i * b.c - j * b.s, i * b.s + j * b.c);
    if qu != u || qv != v { let d = hyp(u - qu, v - qv); if d >= r { return None } let (nx, ny) = q((u - qu) / d, (v - qv) / d); return Some((nx, ny, r - d)) }
    let (pu, pv) = (b.hw - u.abs(), b.hl - v.abs());
    if pu < pv { let (a, c) = q(if u < 0.0 { -1.0 } else { 1.0 }, 0.0); Some((a, c, pu + r)) } else { let (a, c) = q(0.0, if v < 0.0 { -1.0 } else { 1.0 }); Some((a, c, pv + r)) }
}

#[derive(Clone, Copy)]
struct Lead { ped: bool, s: f64, vel: f64, t: f64 }
#[derive(Clone, Copy)]
pub struct Car {
    pub x: f64, pub y: f64, pub z: f64, pub a: f64, pub v: f64, len: f64, wid: f64, mass: f64, temper: f64, tk: f64, s: f64, sh: f64, shv: f64, wheel: f64, acc: f64,
    pub nose: f64, pub pitch: f64, pub roll: f64, stuck: f64, skip: f64, pi: u32, path: u32, pub kind: u32, lead: Option<Lead>, pub color: [f32; 3],
}
impl Car {
    fn bx(&self, grow: f64) -> Bx { Bx { x: self.x, y: self.y, c: self.a.cos(), s: self.a.sin(), hw: self.wid / 2.0 + grow, hl: self.len / 2.0 + grow } }
    fn start(&mut self, l: &Line, s: f64) {
        self.s = s; let q = l.at(s, 0); self.pi = q.i as u32; self.a = q.hx.atan2(-q.hy); self.x = q.x + q.hx * self.len * REAR; self.y = q.y + q.hy * self.len * REAR; self.z = q.z; self.v = l.p[q.i].v * 0.6;
        self.sh = 0.0; self.shv = 0.0; self.wheel = 0.0; self.acc = 0.0; self.nose = 0.0; self.pitch = 0.0; self.roll = 0.0; self.stuck = 0.0; self.skip = 0.0; self.lead = None;
    }
}
struct Body { x: f64, y: f64, v: f64, t: f64, mix: f64, seed: f64, clip: usize, gait: usize, q: [f32; B * 4], from: [f32; B * 4], h: [f32; 3], fh: [f32; 3] }
pub struct Person { pub x: f64, pub y: f64, pub z: f64, pub a: f64, vx: f64, vy: f64, s: f64, dir: f64, speed: f64, lane: f64, wait: f64, pub tall: f64, go_t: f64, go_k: f64, pi: u32, walk: u32, pub kind: u32, body: Box<Body> }
struct CarKind { len: f64, wid: f64, mass: f64 }
struct Kind { leg: f64, j: Vec<f32>, a: Vec<f32> }
struct Clip { dur: f64, n: usize, q: Vec<f32>, h: Vec<f32> }

/// one version of a pile, ready for the chip: shadow casters first
pub struct Out { pub m: Vec<f32>, pub c: Vec<f32>, sm: Vec<f32>, sc: Vec<f32>, order: Vec<u16>, pub count: u32, pub casts: u32, pub lo: u32, pub hi: i32 }
pub struct Pile { pub n: usize, pub max: usize, reach: f32, cast: bool, close: f32, folk: bool, pub m: Vec<f32>, pub c: Vec<f32>, pub out: Vec<Out> }
impl Pile { pub fn casts(&self) -> bool { self.cast } pub fn close(&self) -> f32 { self.close } pub fn reach(&self) -> f32 { self.reach } }
struct Swath { s0: f64, n: usize, p: [[f64; 4]; 70] }

pub struct Sim {
    pub cars: Vec<Car>, pub people: Vec<Person>, pub piles: Vec<Pile>, pub bones: Vec<f32>, pub first_car: usize, pub first_folk: usize,
    paths: Vec<Line>, walks: Vec<Line>, solids: Vec<Solid>, kinds: Vec<Kind>, clips: Vec<Clip>, par: Vec<i32>, hips: f64,
    all: Grid, walls: Grid, stamp: u32, clock: f64, dice: Dice, pass: Vec<u8>, seen: Vec<u16>, cs: Vec<u32>, es: Vec<u32>, pub info: Vec<i32>,
}

fn nl(a: &[f32], b: &[f32], t: f32) -> [f32; 4] {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; let s = if d < 0.0 { -t } else { t }; let u = 1.0 - t;
    let r = [a[0] * u + b[0] * s, a[1] * u + b[1] * s, a[2] * u + b[2] * s, a[3] * u + b[3] * s]; let l = 1.0 / (r[0] * r[0] + r[1] * r[1] + r[2] * r[2] + r[3] * r[3]).sqrt(); r.map(|v| v * l)
}

impl Sim {
    pub fn new(data: &[f64], n_cars: usize, n_people: usize) -> Sim {
        let r = &mut Read { d: data, i: 0 }; let at = (r.f(), r.f());
        let solids: Vec<Solid> = (0..r.n()).map(|_| { let b = Bx { x: r.f(), y: r.f(), c: r.f(), s: r.f(), hw: r.f(), hl: r.f() }; Solid { b, r: hyp(b.hw, b.hl), seen: 0 } }).collect();
        let paths: Vec<Line> = (0..r.n()).map(|_| Line::read(r)).collect(); let walks: Vec<Line> = (0..r.n()).map(|_| Line::read(r)).collect();
        let mut piles = vec![];
        let mk = |n: usize, max: usize, reach: f64, cast: bool, close: f64, folk: bool, lods: usize| { let max = max.max(1); Pile { n, max, reach: reach as f32, cast, close: close as f32, folk, m: vec![0.0; max * 16], c: vec![0.0; max * 3], out: (0..lods).map(|_| Out { m: vec![0.0; max * 16], c: vec![0.0; max * 3], sm: vec![f32::NAN; max * 16], sc: vec![f32::NAN; max * 3], order: vec![0; max], count: 0, casts: 0, lo: 0, hi: 0 }).collect() } };
        for _ in 0..r.n() { let (n, reach, cast, close, lods) = (r.n(), r.f(), r.f(), r.f(), r.n()); let mut p = mk(n, n, reach, cast > 0.0, close, false, lods); if n > 0 { p.m = r.list32(n * 16); p.c = r.list32(n * 3) } piles.push(p) }
        let first_car = piles.len(); let nk = r.n(); let mut car_kinds = vec![];
        for _ in 0..nk { car_kinds.push(CarKind { len: r.f(), wid: r.f(), mass: r.f() }); let (reach, lods) = (r.f(), r.n()); piles.push(mk(0, n_cars.div_ceil(nk), reach, true, 0.0, false, lods)) }
        let first_folk = piles.len(); let nk = r.n(); let mut kinds = vec![];
        for _ in 0..nk { let lods = r.n(); kinds.push(Kind { leg: r.f(), j: r.list32(B * 3), a: r.list32(B * 4) }); piles.push(mk(0, n_people.div_ceil(nk), 3.0, true, 0.0, true, lods)) }
        let hips = r.f(); let par = r.list(B).iter().map(|&v| v as i32).collect();
        let clips = (0..4).map(|_| { let dur = r.f(); let n = r.n(); Clip { dur, n, q: r.list32(n * B * 4), h: r.list32(n * 3) } }).collect();
        let (colors, shirts, pants, hairs) = (r.colors(), r.colors(), r.colors(), r.colors());

        // the square everything's in, with room around it
        let (mut lo, mut hi) = ((f64::MAX, f64::MAX), (f64::MIN, f64::MIN)); let mut take = |x: f64, y: f64| { lo = (lo.0.min(x), lo.1.min(y)); hi = (hi.0.max(x), hi.1.max(y)) };
        for s in &solids { take(s.b.x - s.r, s.b.y - s.r); take(s.b.x + s.r, s.b.y + s.r) } for l in paths.iter().chain(&walks) { for p in &l.p { take(p.x, p.y) } }
        let g = |v: f64| (v / AC).floor() as i32; let (x0, y0) = (g(lo.0) - 2, g(lo.1) - 2); let (w, h) = (g(hi.0) + 3 - x0, g(hi.1) + 3 - y0);
        let grid = || Grid { x0, y0, w, h, ..Default::default() };
        let mut walls = grid(); let mut at_ = vec![];
        for (k, s) in solids.iter().enumerate() { for i in g(s.b.x - s.r)..=g(s.b.x + s.r) { for j in g(s.b.y - s.r)..=g(s.b.y + s.r) { at_.push((walls.cell(i, j), k as u32)) } } }
        walls.fill(at_.iter().copied());

        let mut taken = std::collections::BTreeSet::new(); let mut slots = vec![];
        for (k, p) in paths.iter().enumerate() { let mut s = 6.0; while s < p.len - 8.0 { let q = p.at(s, 0); if taken.insert(((q.x / 6.0 + 0.5).floor() as i64, (q.y / 6.0 + 0.5).floor() as i64)) { slots.push((k, s, hyp(q.x - at.0, q.y - at.1))) } s += 9.0 } }
        slots.sort_by(|a, b| a.2.total_cmp(&b.2));
        let mut dice = Dice(409.0); let mut cars = vec![];
        for i in 0..n_cars {
            let (k, s, _) = slots[i % slots.len()]; let t = i % car_kinds.len(); let c = &car_kinds[t]; let temper = dice.roll(); let tk = dice.roll() * 0.05; let color = colors[(dice.roll() * colors.len() as f64) as usize];
            let mut a = Car { x: 0.0, y: 0.0, z: 0.0, a: 0.0, v: 0.0, len: c.len, wid: c.wid, mass: c.mass, temper, tk, s: 0.0, sh: 0.0, shv: 0.0, wheel: 0.0, acc: 0.0, nose: 0.0, pitch: 0.0, roll: 0.0, stuck: 0.0, skip: 0.0, pi: 0, path: k as u32, kind: t as u32, lead: None, color };
            a.start(&paths[k], (paths[k].len - 8.0).min(s + (i / slots.len()) as f64 * 4.0)); cars.push(a);
        }
        let mut people = vec![]; let mut bones = vec![0f32; ROW * 4 * n_people.max(1)];
        for i in 0..n_people {
            let wk = (dice.roll() * walks.len() as f64) as usize; let w = &walks[wk]; let s = dice.roll() * w.len; let dir = if dice.roll() < 0.5 { 1.0 } else { -1.0 }; let speed = 1.0 + dice.roll() * 0.6; let lane = dice.roll() * 1.4 - 0.7; let tall = 0.94 + dice.roll() * 0.12; let a = dice.roll() * 6.0;
            let q = w.at(s, 0); let (x, y) = (q.x - q.hy * lane, q.y + q.hx * lane); let seed = dice.roll(); let gait = if dice.roll() < 0.5 { 1 } else { 2 }; let mut bq = [0f32; B * 4]; for b in 0..B { bq[b * 4 + 3] = 1.0 }
            people.push(Person { x, y, z: 0.17, a, vx: 0.0, vy: 0.0, s, dir, speed, lane, wait: 0.0, tall, go_t: 0.0, go_k: 1.0, pi: 0, walk: wk as u32, kind: (i % kinds.len()) as u32, body: Box::new(Body { x, y, v: 0.0, t: 0.0, mix: 1.0, seed, clip: 9, gait, q: bq, from: [0.0; B * 4], h: [0.0; 3], fh: [0.0; 3] }) });
            for (e, c) in [&shirts, &pants, &hairs].iter().enumerate() { let h = c[(dice.roll() * c.len() as f64) as usize]; let o = i * ROW * 4 + B * 12 + e * 4; bones[o..o + 3].copy_from_slice(&h) }
        }
        let most = piles.iter().map(|p| p.max).max().unwrap(); let outs: usize = piles.iter().map(|p| p.out.len()).sum();
        Sim { cars, people, piles, bones, first_car, first_folk, paths, walks, solids, kinds, clips, par, hips, all: grid(), walls, stamp: 1, clock: 0.0, dice, pass: vec![0; most], seen: Vec::with_capacity(most), cs: Vec::with_capacity(4096), es: Vec::with_capacity(4096), info: vec![0; outs * 4] }
    }

    fn rehash(&mut self) {
        let n = self.cars.len(); let (cars, people) = (&self.cars, &self.people); let mut g = std::mem::take(&mut self.all); let (x0, y0, w, h) = (g.x0, g.y0, g.w, g.h); let d = Grid { x0, y0, w, h, ..Default::default() };
        g.fill(cars.iter().enumerate().map(|(i, a)| (a.x, a.y, i)).chain(people.iter().enumerate().map(|(i, p)| (p.x, p.y, n + i))).map(|(x, y, i)| (d.cell((x / AC).floor() as i32, (y / AC).floor() as i32), i as u32)));
        self.all = g;
    }

    fn swath(a: &Car, p: &Line, far: f64) -> Swath {
        let mut w = Swath { s0: a.s - (0.5 - REAR) * a.len, n: (far / 1.5).ceil().min(70.0).max(2.0) as usize, p: [[0.0; 4]; 70] }; let mut i = a.pi as usize;
        for k in 0..w.n { let s = w.s0 + k as f64 * 1.5; if s > p.len + 3.0 { w.n = k; break } let q = p.at(s, i); i = q.i; let sh = if a.sh == 0.0 { 0.0 } else { a.sh * (-(s - a.s).max(0.0) / 14.0).exp() }; w.p[k] = [q.x - q.hy * sh, q.y + q.hx * sh, q.hx, q.hy] }
        w
    }
    fn leader(&self, me: usize, a: &Car, w: &Swath, sf: f64) -> Option<Lead> {
        let mut gap = f64::INFINITY; let mut lead = None; let far = w.n as f64 * 1.5; let (fx, fy) = (a.a.sin(), a.a.cos()); let nc = self.cars.len();
        self.all.near(a.x, a.y, far.min(80.0), |id| {
            let id = id as usize; if id == me { return false } let car = (id < nc).then(|| &self.cars[id]);
            let (ox, oy, oz) = match car { Some(o) => (o.x, o.y, o.z), None => { let p = &self.people[id - nc]; (p.x, p.y, p.z) } };
            if (oz - a.z).abs() > 3.0 || a.skip > 0.0 && car.is_some_and(|o| o.v < 0.5) { return false }
            let (dx, dy) = (ox - a.x, oy - a.y); if dx * fx - dy * fy < -a.len * 0.4 && dx * dx + dy * dy > 200.0 { return false }
            let (mut b, mut k) = (1e9, 0); for (i, q) in w.p[..w.n].iter().enumerate() { let q = (q[0] - ox) * (q[0] - ox) + (q[1] - oy) * (q[1] - oy); if q < b { b = q; k = i } } if b > 60.0 || k == 0 { return false }
            let [wx, wy, hx, hy] = w.p[k]; let (ex, ey) = (ox - wx, oy - wy); let al = ex * hx + ey * hy; let lat = (-ex * hy + ey * hx).abs(); let (mut hl, mut hw, mut c) = (0.4, 0.4, 1.0);
            if let Some(o) = car { let (ux, uy) = (o.a.sin(), -o.a.cos()); let s = (ux * hy - uy * hx).abs(); c = ux * hx + uy * hy; hl = c.abs() * o.len / 2.0 + s * o.wid / 2.0; hw = s * o.len / 2.0 + c.abs() * o.wid / 2.0 }
            let ped = car.is_none(); let s = w.s0 + k as f64 * 1.5 + al; if s < sf - a.len * 0.35 || lat > a.wid / 2.0 + hw + if ped { 0.75 } else { 0.2 } { return false }
            if s - hl < sf - 1.0 && !ped && c > 0.5 && id < me && s < sf { return false }
            let g = s - hl - sf; if g < gap { gap = g; let vel = match car { Some(o) => (o.v * c).max(0.0), None => { let p = &self.people[id - nc]; (p.vx * hx + p.vy * hy).max(0.0) } }; lead = Some(Lead { ped, s: 0.0, vel, t: self.clock }) }
            false
        });
        lead.map(|l| Lead { s: gap + sf, ..l })
    }
    fn drive(&mut self, me: usize, a: &mut Car, dt: f64) {
        let v = a.v; let pk = a.path as usize; if self.paths[pk].len - a.s < 4.0 { a.start(&self.paths[pk], 3.0); return }
        let sf = a.s + (REAR + 0.5) * a.len; if a.skip > 0.0 { a.skip -= dt } a.tk -= dt;
        if a.tk <= 0.0 { let w = Self::swath(a, &self.paths[pk], a.len + 16.0 + v * 2.6); a.lead = self.leader(me, a, &w, sf); a.tk = 0.03 + self.dice.roll() * 0.02 }
        let p = &self.paths[pk]; let gap = a.lead.map_or(f64::INFINITY, |l| (l.s + l.vel * (self.clock - l.t) - sf).max(0.01)); let pull = (if a.mass > 3.0 { 1.1 } else { 1.8 }) + a.temper * 0.8; let b = 2.3; let v0 = p.vmax(a.pi as usize, a.s);
        let free = pow4(v / v0.max(0.5)); let mut acc = if v > v0 { ((v0 - v) * 2.5).max(-4.5) } else { pull * (1.0 - free) };
        if let Some(l) = a.lead { let (s0, hw) = if l.ped { (2.0, 0.5) } else { (1.9, 1.25 - a.temper * 0.5) }; let s = s0 + (v * hw + v * (v - l.vel) / (2.0 * (pull * b).sqrt())).max(0.0); let k = s / gap.max(0.1); acc = acc.min(pull * (1.0 - free - k * k)); if gap < 0.6 { acc = acc.min(-6.0) } }
        acc = clamp(acc, -8.5, pull); a.acc += (acc - a.acc) * (dt * if acc < -4.0 { 20.0 } else { 7.0 }).min(1.0); a.v = (v + a.acc * dt).max(0.0); if a.v < 0.04 && a.acc < 0.05 { a.v = 0.0 }
        if a.v < 0.4 && a.lead.is_some() && gap < 8.0 { a.stuck += dt; if a.stuck > 6.0 { a.stuck = 0.0; a.skip = 3.0; a.lead = None } } else if a.v > 2.0 { a.stuck = 0.0 }
        let most = (a.v * 0.24).min(1.8); let rate = clamp((0.0 - a.sh) * 1.1, -most, most); a.shv += (rate - a.shv) * (dt * 4.0).min(1.0); a.sh += a.shv * dt;
        let (fx, fy) = (a.a.sin(), -a.a.cos()); let wb = a.len * 0.58; let mut rx = a.x - fx * a.len * REAR; let mut ry = a.y - fy * a.len * REAR; let ld = clamp(a.v * 0.42 + wb * 0.7, wb * 0.9, 16.0);
        let q = p.at(a.s + ld, a.pi as usize); let sh = a.sh + a.shv * ld / a.v.max(3.0); let tx = q.x - q.hy * sh - rx; let ty = q.y + q.hx * sh - ry;
        let al = ang_diff(tx.atan2(-ty), a.a); let full = (wb * 7.5 / (a.v * a.v).max(1.0)).atan().min(0.66); let aim = if al.abs() > 1.5 { full * sign(al) } else { clamp((2.0 * wb * al.sin()).atan2(hyp(tx, ty).max(1.0)), -full, full) }; a.wheel += clamp(aim - a.wheel, -dt * 2.6, dt * 2.6) * (0.25 + a.v * 0.5).min(1.0);
        let yaw = a.v * a.wheel.tan() / wb; let step = a.v * dt; a.a += yaw * dt; let (gx, gy) = (a.a.sin(), -a.a.cos()); rx += (fx + gx) / 2.0 * step; ry += (fy + gy) / 2.0 * step; a.x = rx + gx * a.len * REAR; a.y = ry + gy * a.len * REAR;
        let c = p.at(a.s + step, a.pi as usize); let e = (rx - c.x) * c.hx + (ry - c.y) * c.hy; a.s = clamp(a.s + step + clamp(e, -step * 0.6, step * 0.6 + 0.02), 0.0, p.len); a.pi = p.at(a.s, c.i).i as u32;
        let e = a.len * 0.32; let zr = p.at((a.s + a.len * REAR - e).max(0.0), a.pi as usize).z; let zf = p.at((a.s + a.len * REAR + e).min(p.len), a.pi as usize).z; let rise = (zf - zr) / (2.0 * e); let k = (dt * 14.0).min(1.0); a.z += rise * step; a.z += ((zf + zr) / 2.0 - a.z) * k; a.nose += (rise.atan() - a.nose) * k;
        a.pitch += (clamp(a.acc * 0.0035, -0.026, 0.018) - a.pitch) * (dt * 5.0).min(1.0); a.roll += (clamp(yaw * a.v * 0.007, -0.035, 0.035) - a.roll) * (dt * 5.0).min(1.0);
    }
    fn hold(&mut self, me: usize, dt: f64) {
        let was = self.cars[me]; let mut a = was; let nc = self.cars.len(); let r = (a.len + a.wid) / 2.0 + 2.0; let mut company = false;
        self.all.near(a.x, a.y, 11.0, |id| { let id = id as usize; if id != me && id < nc { let o = &self.cars[id]; if (o.z - a.z).abs() < 4.0 { let d = r + (o.len + o.wid) / 2.0; let (x, y) = (o.x - a.x, o.y - a.y); company = x * x + y * y < d * d } } company });
        self.drive(me, &mut a, dt);
        if company {
            let (now, then) = (a.bx(-0.04), was.bx(-0.04)); let mut by = false;
            self.all.near(a.x, a.y, 11.0, |id| { let id = id as usize; if id == me || id >= nc || a.skip > 0.0 { return false } let o = &self.cars[id]; if (o.z - a.z).abs() > 2.0 { return false } let b = o.bx(-0.04); let Some(h) = over(&now, &b) else { return false }; by = over(&then, &b).is_none_or(|h0| h > h0 + 0.0005); by });
            if by { let (tk, stuck) = (a.tk, a.stuck); a = was; a.tk = tk; a.stuck = stuck + dt; a.v = 0.0 }
        }
        self.cars[me] = a;
    }

    fn walker(&mut self, me: usize, dt: f64) {
        let nc = self.cars.len(); let p = &mut self.people[me]; let w = &self.walks[p.walk as usize]; let (ox, oy) = (p.x, p.y);
        if p.wait > 0.0 { p.wait -= dt } else { p.s += p.speed * p.dir * dt } if p.s <= 0.0 || p.s >= w.len { p.s = clamp(p.s, 0.0, w.len); p.dir = -p.dir; p.wait = self.dice.roll() * 4.0 }
        let q = w.at(p.s, p.pi as usize); let (gx, gy, hx, hy) = (q.x - q.hy * p.lane, q.y + q.hx * p.lane, q.hx * p.dir, q.hy * p.dir); p.pi = q.i as u32; let (dx, dy) = (gx - p.x, gy - p.y); let d = hyp(dx, dy); if d > 0.01 { let m = d.min(p.speed * 1.5 * dt); p.x += dx / d * m; p.y += dy / d * m } if d > 2.0 { p.s -= p.speed * p.dir * dt }
        p.a += ang_diff(if d > 0.4 { dx.atan2(-dy) } else { hx.atan2(-hy) }, p.a) * (dt * 6.0).min(1.0);
        // around
        let (sp, r) = (p.speed, 0.3); let (mut x, mut y, z, mut a, mut go_t, mut go_k) = (p.x, p.y, p.z, p.a, p.go_t, p.go_k); let (cs, es) = (&mut self.cs, &mut self.es); cs.clear(); es.clear(); let (qx, qy) = (x, y);
        self.all.near(qx, qy, 7.0, |id| { let id = id as usize; if id < nc { if (self.cars[id].z - z).abs() < 1.6 { cs.push(id as u32) } } else if id - nc != me { let o = &self.people[id - nc]; let (dx, dy) = (x - o.x, y - o.y); let d = hyp(dx, dy); if d < 0.45 && d > 0.01 { x += dx / d * (0.45 - d) * 0.5; y += dy / d * (0.45 - d) * 0.5 } } false });
        self.stamp += 1; let (stamp, solids) = (self.stamp, &mut self.solids); self.walls.near(x, y, 1.0, |k| { let e = &mut solids[k as usize]; if e.seen != stamp { e.seen = stamp; if (e.b.x - x).abs() < 1.0 + e.r && (e.b.y - y).abs() < 1.0 + e.r { es.push(k) } } false });
        let mut hit: Option<((f64, f64), Bx)> = None;
        for _ in 0..3 {
            let mut any = false;
            for &id in cs.iter() { let o = &self.cars[id as usize]; let b = o.bx(0.0); let Some(mut h) = round(x, y, r, &b) else { continue }; any = true; if o.v > 1.0 { let l = (x - o.x) * b.c + (y - o.y) * b.s; let k = or1(sign(l)); h = (b.c * k, b.s * k, (b.hw + r - l.abs()).min(dt * 9.0)) } x += h.0 * (h.2 + 0.005); y += h.1 * (h.2 + 0.005); if hit.is_none() { hit = Some(((h.0, h.1), b)) } }
            for &k in es.iter() { let b = solids[k as usize].b; let Some(h) = round(x, y, r, &b) else { continue }; any = true; x += h.0 * (h.2 + 0.005); y += h.1 * (h.2 + 0.005); if hit.is_none() { hit = Some(((h.0, h.1), b)) } }
            if !any { break }
        }
        if let Some(((nx, ny), b)) = hit {
            let (tx, ty) = (-ny, nx); let (dx, dy) = (gx - x, gy - y); let dot = dx * tx + dy * ty; if !(go_t > 0.0) { let bias = (x - b.x) * tx + (y - b.y) * ty; go_k = if dot.abs() > 0.8 { sign(dot) } else { or1(sign(bias)) } } go_t = 1.2;
            if dx * nx + dy * ny < 0.1 { x += tx * go_k * sp * dt; y += ty * go_k * sp * dt; a += ang_diff((tx * go_k).atan2(-ty * go_k), a) * (dt * 7.0).min(1.0) }
        } else if go_t > 0.0 { go_t -= dt }
        let p = &mut self.people[me]; p.x = x; p.y = y; p.a = a; p.go_t = go_t; p.go_k = go_k; p.vx = (x - ox) / dt; p.vy = (y - oy) / dt;
    }
    fn apart(&mut self, dt: f64) {
        let nc = self.cars.len();
        for me in 0..self.people.len() {
            let (px, py) = (self.people[me].x, self.people[me].y); let (mut mx, mut my) = (0.0, 0.0);
            self.all.near(px, py, 2.5, |id| { let id = id as usize; if id < nc || id - nc == me { return false } let o = &self.people[id - nc]; let (dx, dy) = (px - o.x, py - o.y); let d = hyp(dx, dy); if d >= 0.62 || d < 0.02 { return false } let k = (0.62 - d) * 0.5 / d; mx += dx * k; my += dy * k; false });
            let m = hyp(mx, my); if m < 1e-4 { continue } let k = (2.4 * dt / m).min(1.0); let p = &mut self.people[me]; p.x += mx * k; p.y += my * k;
        }
    }
    pub fn step(&mut self, dt: f64) {
        self.clock += dt; self.rehash();
        for i in (0..self.cars.len()).rev() { self.hold(i, dt) } for i in (0..self.people.len()).rev() { self.walker(i, dt) }
        self.apart(dt);
    }

    fn sample(clips: &[Clip], k: usize, t: f64, o: &mut [f32; B * 4], h: &mut [f32; 3]) {
        let c = &clips[k]; let n = c.n - 1; let f = t / c.dur; let f = (f - f.floor()) * n as f64; let i = (n - 1).min(f as usize); let u = (f - i as f64) as f32; let (a, d) = (&c.q[i * B * 4..(i + 1) * B * 4], &c.q[(i + 1) * B * 4..(i + 2) * B * 4]);
        for ((o, a), d) in o.chunks_exact_mut(4).zip(a.chunks_exact(4)).zip(d.chunks_exact(4)) { o.copy_from_slice(&nl(a, d, u)) } for e in 0..3 { h[e] = c.h[i * 3 + e] * (1.0 - u) + c.h[i * 3 + 3 + e] * u }
    }
    pub fn pose(&mut self, dt: f64) {
        for (row, p) in self.people.iter_mut().enumerate() {
            let kind = &self.kinds[p.kind as usize]; let a = &mut *p.body; let d = hyp(p.x - a.x, p.y - a.y); a.x = p.x; a.y = p.y; if d < 3.0 { a.v += (d / dt - a.v) * (dt * 9.0).min(1.0) }
            let want = if a.v > 2.1 { 3 } else if a.v > 0.22 { a.gait } else { 0 }; if want != a.clip { a.from = a.q; a.fh = a.h; a.mix = 0.0; a.clip = want; a.t = a.seed * self.clips[want].dur }
            a.t += dt * if want > 0 { clamp(a.v / [0.0, 1.25, 1.25, 2.9][want] / kind.leg, 0.5, 1.7) } else { 1.0 }; if a.mix < 1.0 { a.mix = (a.mix + dt * 5.0).min(1.0) } Self::sample(&self.clips, want, a.t, &mut a.q, &mut a.h);
            if a.mix < 1.0 { let k = (a.mix * a.mix * (3.0 - 2.0 * a.mix)) as f32; for (q, f) in a.q.chunks_exact_mut(4).zip(a.from.chunks_exact(4)) { let r = nl(f, q, k); q.copy_from_slice(&r) } for e in 0..3 { a.h[e] = a.fh[e] * (1.0 - k) + a.h[e] * k } }
            let o = row * ROW * 4; Self::solve(&mut self.bones[o..o + B * 12], &self.par, kind, (kind.j[1] as f64 / self.hips) as f32, &a.q, &a.h);
        }
    }
    fn solve(buf: &mut [f32], par: &[i32], who: &Kind, k: f32, q: &[f32; B * 4], h: &[f32; 3]) {
        let j = &who.j; let mut pw = [[0f32; 3]; B];
        for b in 0..B {
            let &[x, y, z, w] = q[b * 4..].first_chunk().unwrap(); let &[xx, yy, zz, vv] = who.a[b * 4..].first_chunk().unwrap(); let jb: &[f32; 3] = j[b * 3..].first_chunk().unwrap();
            let (a, c, d, e) = (w * xx + x * vv + y * zz - z * yy, w * yy - x * zz + y * vv + z * xx, w * zz + x * yy - y * xx + z * vv, w * vv - x * xx - y * yy - z * zz);
            let at = if par[b] < 0 { [jb[0] + h[0] * k, jb[1] + h[1] * k, jb[2] + h[2] * k] } else { let p = par[b] as usize; let m: &[f32; 12] = buf[p * 12..].first_chunk().unwrap(); let jp = &j[p * 3..p * 3 + 3]; let (u, v, n) = (jb[0] - jp[0], jb[1] - jp[1], jb[2] - jp[2]); std::array::from_fn(|r| pw[p][r] + m[r * 4] * u + m[r * 4 + 1] * v + m[r * 4 + 2] * n) };
            pw[b] = at; let r = [[1.0 - 2.0 * (c * c + d * d), 2.0 * (a * c - d * e), 2.0 * (a * d + c * e)], [2.0 * (a * c + d * e), 1.0 - 2.0 * (a * a + d * d), 2.0 * (c * d - a * e)], [2.0 * (a * d - c * e), 2.0 * (c * d + a * e), 1.0 - 2.0 * (a * a + c * c)]];
            let m: &mut [f32; 12] = buf[b * 12..].first_chunk_mut().unwrap(); for i in 0..3 { m[i * 4] = r[i][0]; m[i * 4 + 1] = r[i][1]; m[i * 4 + 2] = r[i][2]; m[i * 4 + 3] = at[i] - r[i][0] * jb[0] - r[i][1] * jb[1] - r[i][2] * jb[2] }
        }
    }

    pub fn place(&mut self) {
        fn put(q: &mut Pile, x: f64, y: f64, z: f64, a: f64, pitch: f64, roll: f64, k: f32, c: [f32; 3]) {
            let i = q.n; q.n += 1; let (sa, ca) = (-a as f32).sin_cos(); let (sp, cp) = (pitch as f32).sin_cos(); let (sr, cr) = (roll as f32).sin_cos();
            q.m[i * 16..i * 16 + 16].copy_from_slice(&[(ca * cr + sa * sp * sr) * k, cp * sr * k, (-sa * cr + ca * sp * sr) * k, 0.0, (-ca * sr + sa * sp * cr) * k, cp * cr * k, (sa * sr + ca * sp * cr) * k, 0.0, sa * cp * k, -sp * k, ca * cp * k, 0.0, x as f32, z as f32, y as f32, 1.0]); q.c[i * 3..i * 3 + 3].copy_from_slice(&c);
        }
        for q in &mut self.piles[self.first_car..] { q.n = 0 }
        for a in &self.cars { put(&mut self.piles[self.first_car + a.kind as usize], a.x, a.y, a.z + 0.118, a.a, a.pitch + a.nose, a.roll, 1.0, a.color) }
        for (i, p) in self.people.iter().enumerate() { put(&mut self.piles[self.first_folk + p.kind as usize], p.x, p.y, p.z, p.a + PI, 0.0, 0.0, (1.08 * p.tall) as f32, [i as f32, 0.0, 0.0]) }
    }
    /// what's on screen or throwing a shadow, how simple it can be, and only the numbers that changed
    pub fn sift(&mut self, e: &[f32; 13], f: &[f32; 24]) {
        let (pass, seen) = (&mut self.pass, &mut self.seen); let mut at = 0;
        for m in &mut self.piles {
            let l = m.out.len(); let (px, span) = (e[3], e[12] + 1.0); let mut tally = [0u32; 3];
            for (a, pass) in m.m[..m.n * 16].chunks_exact(16).zip(pass.iter_mut()) {
                *pass = 0; let a: &[f32; 16] = a.try_into().unwrap(); let (x, y, z) = (a[12], a[13], a[14]); let big = (a[0] * a[0] + a[1] * a[1] + a[2] * a[2]).max(a[4] * a[4] + a[5] * a[5] + a[6] * a[6]).max(a[8] * a[8] + a[9] * a[9] + a[10] * a[10]).sqrt(); let r = m.reach * big; let (dx, dy, dz) = (x - e[0], y - e[1], z - e[2]); let far = (dx * dx + dy * dy + dz * dz).sqrt();
                if m.close > 0.0 && far > 38.0 || m.close < 0.0 && far <= 38.0 { continue }
                let mut q = if m.cast && (x * e[4] + y * e[5] + z * e[6] - e[10]).abs() < span + r && (x * e[7] + y * e[8] + z * e[9] - e[11]).abs() < span + r { 4 } else if f.chunks_exact(4).all(|p| p[0] * x + p[1] * y + p[2] * z + p[3] >= -r) { 8 } else { continue };
                let k = if m.folk { (far > 9.0) as u8 } else if l > 1 { let miss = big * px / (far - r).max(0.5); if l > 2 && 0.06 * miss < 0.5 { 2 } else if 0.02 * miss < 0.5 { 1 } else { 0 } } else { 0 }; q |= k; *pass = q; tally[k as usize] += 1;
            }
            for (k, w) in m.out.iter_mut().enumerate() {
                seen.clear(); let mut s = 0; if tally[k] > 0 { for (i, &q) in pass[..m.n].iter().enumerate() { if q == 0 || (q & 3) as usize != k { continue } if q & 4 != 0 { w.order[s] = i as u16; s += 1 } else { seen.push(i as u16) } } }
                w.order[s..s + seen.len()].copy_from_slice(seen); w.casts = s as u32; w.count = (s + seen.len()) as u32; w.lo = 1_000_000_000; w.hi = -1;
                for i in 0..w.count as usize {
                    let o = w.order[i] as usize; let (a, b) = (&m.m[o * 16..o * 16 + 16], &m.c[o * 3..o * 3 + 3]); let (wa, wb) = (&mut w.sm[i * 16..i * 16 + 16], &mut w.sc[i * 3..i * 3 + 3]);
                    if a != wa || b != wb { wa.copy_from_slice(a); wb.copy_from_slice(b); w.m[i * 16..i * 16 + 16].copy_from_slice(a); w.c[i * 3..i * 3 + 3].copy_from_slice(b); w.lo = w.lo.min(i as u32); w.hi = i as i32 }
                }
                self.info[at..at + 4].copy_from_slice(&[w.count as i32, w.casts as i32, w.lo as i32, w.hi]); at += 4;
            }
        }
    }
    pub fn dump(&self) -> Vec<f64> { self.cars.iter().flat_map(|a| [a.x, a.y, a.z, a.a, a.v]).chain(self.people.iter().flat_map(|p| [p.x, p.y, p.a])).collect() }
}

// ---------------------------------------------------------------- what the page calls. one sim at a time
#[cfg(feature = "page")]
mod page {
    use super::*;
    static mut SIM: Option<Sim> = None; static mut EYE: [f32; 37] = [0.0; 37]; static mut OUT: Vec<f64> = vec![];
    fn sim() -> &'static mut Sim { unsafe { (*std::ptr::addr_of_mut!(SIM)).as_mut().unwrap() } }
    #[unsafe(no_mangle)] extern "C" fn room(n: usize) -> *mut f64 { let mut v = vec![0f64; n]; let p = v.as_mut_ptr(); std::mem::forget(v); p }
    #[unsafe(no_mangle)] unsafe extern "C" fn build(p: *mut f64, n: usize, cars: usize, people: usize) { unsafe { let d = Vec::from_raw_parts(p, n, n); SIM = None; SIM = Some(Sim::new(&d, cars, people)) } }
    #[unsafe(no_mangle)] extern "C" fn step(dt: f64) { sim().step(dt) }
    #[unsafe(no_mangle)] extern "C" fn pose(dt: f64) { sim().pose(dt) }
    #[unsafe(no_mangle)] extern "C" fn place() { sim().place() }
    #[unsafe(no_mangle)] extern "C" fn eye() -> *mut f32 { std::ptr::addr_of_mut!(EYE) as *mut f32 }
    #[unsafe(no_mangle)] extern "C" fn sift() { let e = unsafe { *std::ptr::addr_of!(EYE) }; sim().sift(e.first_chunk().unwrap(), e.last_chunk().unwrap()) }
    #[unsafe(no_mangle)] extern "C" fn info() -> *const i32 { sim().info.as_ptr() }
    #[unsafe(no_mangle)] extern "C" fn bones() -> *const f32 { sim().bones.as_ptr() }
    #[unsafe(no_mangle)] extern "C" fn out_m(p: usize, k: usize) -> *const f32 { sim().piles[p].out[k].m.as_ptr() }
    #[unsafe(no_mangle)] extern "C" fn out_c(p: usize, k: usize) -> *const f32 { sim().piles[p].out[k].c.as_ptr() }
    #[unsafe(no_mangle)] extern "C" fn dump() -> *const f64 { unsafe { OUT = sim().dump(); (*std::ptr::addr_of!(OUT)).as_ptr() } }
}
