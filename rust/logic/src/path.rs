//! the line a car drives. straight down the lane, with a real curve through every corner.
//! each point knows how fast you can be going there and still make what's next
use crate::legs::*;
use crate::math::*;
use crate::roads::*;
use std::cell::Cell;
use std::rc::Rc;

#[derive(Clone, Copy, PartialEq)]
pub enum Kind { None, Sig, Stop, In, Merge, Yield, Main, Even, Bend }
/// a place on the way with a rule. line is where your front bumper goes, jn is the middle of the junction, w is half how wide it is
#[derive(Clone)]
pub struct Mark { pub line: f64, pub jn: f64, pub w: f64, pub k: Key, pub fx: f64, pub fy: f64, pub turn: i32, pub real: bool, pub kind: Kind, pub sig: Option<u32>, pub from: Option<Kind>, pub red: Cell<bool> }
/// where it crosses the tracks. end is where the back bumper's clear
pub struct Rail { pub c: u32, pub line: f64, pub end: f64, pub dumb: f64 }
#[derive(Default)]
pub struct Path { pub x: Vec<f64>, pub y: Vec<f64>, pub z: Vec<f64>, pub s: Vec<f64>, pub v: Vec<f64>, pub start: Vec<f64>, pub marks: Vec<Rc<Mark>>, pub rail: Vec<Rail>, pub len: f64, pub last: Cell<bool> }
/// a spot on the line, and which way it's headed there
#[derive(Clone, Copy)]
pub struct Spot { pub x: f64, pub y: f64, pub z: f64, pub hx: f64, pub hy: f64, pub i: usize }
/// what matters about the driver
pub struct Driver { pub len: f64, pub heavy: bool, pub big: bool, pub rush: bool, pub pace: f64, pub side: f64, pub wet: f64, pub temper: f64, pub cruise: f64 }

#[link(wasm_import_module = "g")]
unsafe extern "C" { /// where a line of n points crosses the tracks. trains.js puts three numbers each on the scratch paper: which crossing, line, end
    fn rails(x: *const f64, y: *const f64, z: *const f64, s: *const f64, n: usize) -> usize; }

impl Path {
    pub fn at(&self, s: f64, mut i: usize) -> Spot {
        let q = &self.s; let n = q.len(); while i > 0 && q[i] > s { i -= 1; } while i + 2 < n && q[i + 1] < s { i += 1; }
        let mut d = q[i + 1] - q[i]; if d == 0.0 { d = 1.0; } let t = (s - q[i]) / d; let (dx, dy) = ((self.x[i + 1] - self.x[i]) / d, (self.y[i + 1] - self.y[i]) / d);
        Spot { x: self.x[i] + dx * d * t, y: self.y[i] + dy * d * t, z: lerp(self.z[i], self.z[i + 1], clamp(t, 0.0, 1.0)), hx: dx, hy: dy, i }
    }
    pub fn fast(&self, i: usize, s: f64) -> f64 { let mut d = self.s[i + 1] - self.s[i]; if d == 0.0 { d = 1.0; } let t = clamp((s - self.s[i]) / d, 0.0, 1.0); lerp(sq(self.v[i]), sq(self.v[i + 1]), t).sqrt() }
    fn add(&mut self, p: [f64; 3]) { let n = self.x.len(); if n > 0 { let d = hypot(p[0] - self.x[n - 1], p[1] - self.y[n - 1]); if d < 0.05 { return; } self.s.push(self.s[n - 1] + d); } self.x.push(p[0]); self.y.push(p[1]); self.z.push(p[2]); }
    fn so_far(&self) -> f64 { self.s[self.s.len() - 1] }
    fn curve(&mut self, p: [f64; 3], q: [f64; 3], l: &Leg, m: &Leg, h: f64, g: f64) {
        let n = (hypot(q[0] - p[0], q[1] - p[1]) / 0.9).ceil().max(3.0) as usize;
        for i in 0..=n {
            let t = i as f64 / n as f64; let u = 1.0 - t; let (b0, b1, b2, b3) = (u * u * u, 3.0 * u * u * t, 3.0 * u * t * t, t * t * t); if i == n >> 1 { self.start.push(self.so_far()); }
            self.add([b0 * p[0] + b1 * (p[0] + l.fx * h) + b2 * (q[0] - m.fx * g) + b3 * q[0], b0 * p[1] + b1 * (p[1] + l.fy * h) + b2 * (q[1] - m.fy * g) + b3 * q[1], lerp(p[2], q[2], t)]);
        }
    }
}
fn on(l: &Leg, t: f64) -> [f64; 3] { let o = l.off(); [l.ax + l.fx * t - l.fy * o, l.ay + l.fy * t + l.fx * o, lerp(l.za, l.zb, clamp(t / l.len, 0.0, 1.0))] }
/// a stretch gets split between the corners at its two ends. the sharper one gets more of it
fn share(p: Option<&Leg>, l: &Leg) -> f64 { let (u, w) = (p.map_or(0.0, |p| p.th.abs()), l.th.abs()); if u > 0.6 && w < 0.3 { 0.15 } else if w > 0.6 && u < 0.3 { 0.85 } else { 0.5 } }
struct Wide { g: usize, ta: f64, tb: f64 }

pub fn build(a: &Driver, l: &[Leg]) -> Path {
    let mut p = Path { s: vec![0.0], start: vec![0.0], ..Path::default() }; let many = l.len(); let (right, left) = if a.big { (11.0, 15.0) } else { (7.0, 11.0) }; // how tight they turn
    // where a road bends its way into a corner the last few pieces are too short to turn in. then the turn starts further back and ends further on, right over them
    let mut wide: Vec<Option<Wide>> = Vec::new(); wide.resize_with(many, || None); let soft = |e: usize| l[e].turn == 0 && !l[e].uturn && l[e].th.abs() < 0.35 && same(&l[e].r, &l[e + 1].r) && l[e].lane == l[e + 1].lane;
    let (mut j, mut from) = (0, 0);
    while j + 1 < many {
        let q = &l[j]; if q.turn == 0 || q.uturn { j += 1; continue; } let at = q.th.abs(); let (s, c) = (sin(q.th), cos(q.th)); let (oa, ob) = (q.off(), l[j + 1].off()); let r = (if a.big { 20f64 } else { 16.0 }).min((if q.turn > 0 { right } else { left }) * tan(at.min(2.2) / 2.0));
        let need = |v: f64| if s.abs() < 0.3 { 8.0 } else { clamp(v, 2.0, 20.0) }; let (mut ta, mut tb) = (need(r - (oa * c - ob) / s), need(r + (oa - ob * c) / s)); let (mut e, mut g) = (j, j);
        while ta > l[e].len * 0.5 && e > from && soft(e - 1) { ta -= l[e].len; e -= 1; } while tb > l[g + 1].len * 0.5 && g + 2 < many && soft(g + 1) { g += 1; tb -= l[g].len; }
        if e == j && g == j { from = j + 1; j += 1; continue; } wide[e] = Some(Wide { g, ta: clamp(ta, 0.3, l[e].len * if e > from { 0.6 } else { 0.5 }), tb: clamp(tb, 0.3, l[g + 1].len * 0.5) }); j = g + 1; from = g + 1;
    }
    p.add(on(&l[0], 0.0)); let mut cut: Vec<[f64; 2]> = vec![]; // cut: where the corner starts, and how far short of the junction that is
    let mut j = 0;
    while j + 1 < many {
        if let Some(w) = &wide[j] {
            let (l0, m) = (&l[j], &l[w.g + 1]); let (a, b) = (on(l0, l0.len - w.ta), on(m, w.tb)); let d = hypot(b[0] - a[0], b[1] - a[1]); let f = 2.6f64.min(atan2(l0.fx * m.fy - l0.fy * m.fx, l0.fx * m.fx + l0.fy * m.fy).abs());
            let h = d * if f > 0.1 { 4.0 / 3.0 * tan(f / 4.0) / (2.0 * sin(f / 2.0)) } else { 0.35 }; p.add(a); let s0 = p.so_far(); let mut at = vec![w.ta]; for e in j + 1..=w.g { at.push(at[at.len() - 1] + l[e].len); }
            let n0 = p.start.len(); p.curve(a, b, l0, m, h, h); p.start.truncate(n0); let s1 = p.so_far(); let all = at[at.len() - 1] + w.tb; for t in at { p.start.push(s0 + (s1 - s0) * t / all); cut.push([s0, t]); } j = w.g + 1; continue;
        }
        let (q, m) = (&l[j], &l[j + 1]); let (room, next) = (q.len * share(j.checked_sub(1).map(|i| &l[i]), q), m.len * (1.0 - share(Some(q), m))); let th = q.th; let (oa, ob, at) = (q.off(), m.off(), th.abs());
        if q.uturn { // end of the road. swing wide and come back
            let k = 1f64.min(q.len / 31.0); const R: f64 = 4.6; let pt = |f: f64, s: f64| [q.x + q.fx * f * k - q.fy * s, q.y + q.fy * f * k + q.fx * s, q.zb]; let mut c = vec![pt(-15.0, oa), pt(-9.0, oa + 0.8), pt(-5.5, R - 0.4)];
            for i in 0..=12 { let g = i as f64 / 12.0 * PI; c.push(pt(-3.2 + sin(g) * R, cos(g) * R)); } c.extend([pt(-5.5, 0.4 - R), pt(-9.0, -ob - 0.8), pt(-15.0, -ob)]);
            p.add(c[0]); cut.push([p.so_far(), 15.0 * k]);
            for i in 0..c.len() - 1 {
                let (c0, d, e, f) = (c[i.max(1) - 1], c[i], c[i + 1], c[(i + 2).min(c.len() - 1)]); if i == 9 { p.start.push(p.so_far()); }
                for s in 1..=3 { let t = s as f64 / 3.0; let w = |o: usize| 0.5 * (2.0 * d[o] + (e[o] - c0[o]) * t + (2.0 * c0[o] - 5.0 * d[o] + 4.0 * e[o] - f[o]) * t * t + (3.0 * d[o] - c0[o] - 3.0 * e[o] + f[o]) * t * t * t); p.add([w(0), w(1), d[2]]); }
            }
            j += 1; continue;
        }
        let (mut ta, mut tb, mut h, mut g) = (0.0, 0.0, 0.0, 0.0); // how far before and after the junction the curve runs
        if at > 0.12 {
            let (s, c) = (sin(th), cos(th)); let (ia, ib) = ((oa * c - ob) / s, (oa - ob * c) / s); let r = if q.turn > 0 { right } else if q.turn < 0 { left } else { 400.0 }; let tn = tan(at / 2.0); let w = 4.0 / 3.0 * tan(at / 4.0) / tn; let (x, y) = ((r * tn).min(room + ia), (r * tn).min(next - ib));
            if x.min(y) > 0.8 { let t = if q.turn != 0 { 0.0 } else { x.min(y) }; let or = |a: f64, b: f64| if a != 0.0 { a } else { b }; ta = or(t, x) - ia; tb = or(t, y) + ib; h = w * or(t, x); g = w * or(t, y); }
        }
        if h == 0.0 { let far = 1f64.max(8.0 * (oa - ob).abs()).max(if q.turn != 0 { 6.0 } else { 3.0 }); ta = room.min(far); tb = next.min(far); }
        let (a, b) = (on(q, q.len - ta), on(m, tb)); if h == 0.0 { g = hypot(b[0] - a[0], b[1] - a[1]) * 0.38; h = g; } p.add(a); cut.push([p.so_far(), ta]); p.curve(a, b, q, m, h, g); j += 1;
    }
    p.add(on(&l[many - 1], l[many - 1].len)); let slow = roadwork(l, &mut p); let n = p.x.len(); p.start.push(p.s[n - 1]); p.len = p.s[n - 1];
    // speed for the bend, looked at over the length of a car so a kink in the map isn't a hairpin. then work backwards so there's room to slow down
    let mut head: Vec<f64> = Vec::with_capacity(n); for i in 0..n.max(1) - 1 { let mut h = atan2(p.y[i + 1] - p.y[i], p.x[i + 1] - p.x[i]); if i > 0 { h = head[i - 1] + turn(h, head[i - 1]); } head.push(h); } head.push(head.last().copied().unwrap_or(0.0));
    let (mut lo, mut hi, mut j) = (0, 0, 0); let s = &p.s; let mut v = vec![0.0; n];
    for i in 0..n {
        while s[lo] < s[i] - 6.0 { lo += 1; } while hi + 1 < n && s[hi + 1] < s[i] + 6.0 { hi += 1; } while j + 1 < many && s[i] > p.start[j + 1] { j += 1; } let c = (head[hi] - head[lo.max(1) - 1]).abs() / 12.0; let r = &l[j].r;
        let hurry = if r.c < 2 && a.pace > 1.0 { 1.0 + (a.pace - 1.0) * 0.5 } else { a.pace }; // the interstate's already fast
        v[i] = (SPEED[r.c as usize] * (0.88 + a.temper * 0.24) * a.wet * hurry).min(48.0).min(if a.cruise > 0.0 { a.cruise * (0.88 + a.temper * 0.24) } else { 99.0 }).min((a.side / c.max(1e-4)).sqrt() * a.wet).min(if r.c >= 6 && l[j].uturn { 8.0 } else { 99.0 });
        for q in &slow { if s[i] > q.a - 1.0 && s[i] < q.b + 1.0 { v[i] = v[i].min(q.z.pace * (0.9 + a.temper * 0.25)); } }
    }
    let ease = if a.heavy { 1.5 } else if a.rush { 4.5 } else { 3.0 }; for i in (0..n.max(1) - 1).rev() { v[i] = v[i].min((sq(v[i + 1]) + 2.0 * ease * (s[i + 1] - s[i])).sqrt()); } p.v = v;
    let marks = marks(a.len, l, &p, &cut); p.marks = marks.into_iter().map(Rc::new).collect();
    let n = unsafe { rails(p.x.as_ptr(), p.y.as_ptr(), p.z.as_ptr(), p.s.as_ptr(), n) }; p.rail = pad()[..n * 4].chunks(4).map(|q| Rail { c: q[0] as u32, line: q[1], end: q[2], dumb: q[3] }).collect(); p
}

struct Slow { a: f64, b: f64, z: Rc<Zone> }
/// work zones on the way. straight road has no points on it to hang a speed on, so this puts some there
fn roadwork(l: &[Leg], p: &mut Path) -> Vec<Slow> {
    let mut out: Vec<Slow> = vec![];
    for (j, l) in l.iter().enumerate() { if l.r.zones.borrow().is_empty() { continue; } let q = work_ahead(std::slice::from_ref(l), 0, &[0.0], 0.0, 1e4, |l| l.lane); if let (Some(q), Some(&s0)) = (q, p.start.get(j)) { let (to, a) = (s0 + q.z.c - from(l), s0 + q.z.a - from(l)); match out.last_mut() { Some(o) if Rc::ptr_eq(&o.z, &q.z) => o.b = to, _ => out.push(Slow { a, b: to, z: q.z }) } } }
    for q in &out { let (a, b) = (q.a, q.b); let spots = if q.z.n != 0 { vec![a, b] } else { vec![a - 8.0, a + 6.0, b, b + 12.0] }; for s in spots {
        let mut i = 0; while i + 1 < p.s.len() && p.s[i + 1] < s { i += 1; } if s <= p.s[0] || i + 1 >= p.s.len() || s - p.s[i] < 1.0 || p.s[i + 1] - s < 1.0 { continue; }
        let t = (s - p.s[i]) / (p.s[i + 1] - p.s[i]); for v in [&mut p.x, &mut p.y, &mut p.z] { let m = lerp(v[i], v[i + 1], t); v.insert(i + 1, m); } p.s.insert(i + 1, s);
    } }
    // one lane each way and a hole by the curb. lean over toward the middle till you're past it
    for q in &out { if q.z.n != 0 { continue; } let by = q.z.keep - q.z.first; let n = p.x.len(); let mut mv = vec![];
        for i in 0..n { let k = clamp((p.s[i] - q.a + 8.5) / 14.0, 0.0, 1.0).min(clamp((q.b + 12.5 - p.s[i]) / 12.0, 0.0, 1.0)); if k <= 0.05 { continue; } let (u, w) = (i.max(1) - 1, (i + 1).min(n - 1)); let (dx, dy) = (p.x[w] - p.x[u], p.y[w] - p.y[u]); let mut l = hypot(dx, dy); if l == 0.0 { l = 1.0; } mv.push((i, -dy / l * by * k, dx / l * by * k)); }
        for (i, x, y) in mv { p.x[i] += x; p.y[i] += y; } }
    out
}

/// every place on the way with a rule: lights, stop signs, bigger roads
fn marks(len: f64, legs: &[Leg], p: &Path, cut: &[[f64; 2]]) -> Vec<Mark> {
    let mut out: Vec<Mark> = vec![]; let (mut last_sig, mut sig_s) = (None, -99.0); let mut app: Option<(Kind, f64)> = None; let many = legs.len();
    for j in 0..many - 1 {
        let l = &legs[j]; let q = node(l.k); let c = control_at(l.k); let real = q.n >= 3; let [cs, ta] = cut[j]; let at = |d: f64| if d >= ta { cs - (d - ta) } else { cs + 1f64.min(ta - d) }; let jn = p.start[j + 1]; let w = q.w / 2.0;
        let blank = Mark { line: 0.0, jn, w, k: l.k, fx: l.fx, fy: l.fy, turn: l.turn, real, kind: Kind::None, sig: None, from: None, red: Cell::new(false) };
        if !real && c.is_none_or(|c| c.cross) { if l.th.abs() > 1.0 { out.push(Mark { line: cs - 4.5, w: 3.0, real: true, kind: Kind::Bend, ..blank }); } continue; } // a blind corner. the outside lane gives the inside one room
        if !real {
            let mut ahead = 0.0; for e in j + 1..many { ahead += legs[e].len; if node(legs[e].k).n >= 3 { break; } if e == many - 1 { ahead = 999.0; } }
            let mut behind = l.len; let mut e = j; loop { if e == 0 { behind = 998.0; break; } e -= 1; if node(legs[e].k).n >= 3 { break; } behind += legs[e].len; } if behind < 45.0 && behind < ahead { continue; } // that sign was for the folks going the other way
        }
        let sig = c.and_then(|c| c.sig); let mut m = Mark { line: at(if real { w + if sig.is_some() { 6.8 } else { 3.0 } } else { 1.0 }), ..blank };
        if let Some(n) = sig { if last_sig == Some(n) && jn - sig_s < 60.0 { m.kind = Kind::In; } else { m.kind = Kind::Sig; m.sig = Some(n); } last_sig = Some(n); sig_s = jn; if !real { app = Some((m.kind, jn)); } }
        else if c.is_some_and(|c| c.stop) { m.kind = Kind::Stop; if !real { app = Some((m.kind, jn)); } }
        else if let Some((k, _)) = app.filter(|a| jn - a.1 < 45.0) { m.kind = Kind::In; m.from = Some(k); app = None; if k == Kind::Sig && m.turn == 0 { for e in &mut out { if e.sig.is_some() && jn - e.jn < 45.0 { e.turn = m.turn; } } } }
        else { // no sign. the bigger road goes first, and the one that ends gives way to the one that doesn't
            let big = q.arms.iter().filter(|e| !same(&e.2, &l.r)).map(|e| e.2.c).min().unwrap_or(9).min(9); let thru = q.arms.iter().any(|e| e.0 * l.fx + e.1 * l.fy > 0.8); let c = l.r.c;
            m.kind = if c == 5 && legs[j + 1].r.c < 5 && l.turn == 0 || c <= 1 { Kind::Merge } else if c > big || !thru && q.n == 3 { Kind::Yield } else if c < big || q.n == 3 { Kind::Main } else { Kind::Even };
        }
        // two junctions nearly on top of each other are one junction. there's nowhere to wait in between
        if let Some(p) = out.last() && real && p.real && m.kind != Kind::Merge && p.kind != Kind::Merge && p.kind != Kind::Bend && m.line < p.jn + p.w + len * 0.5 {
            if m.kind == Kind::Sig && !(p.sig.is_some() || p.from == Some(Kind::Sig)) { m.line = (jn - 4.0).min(p.jn + 2.0); } else if m.kind != Kind::In || m.from.is_none() { m.from = if p.kind == Kind::In { p.from } else { Some(p.kind) }; m.kind = Kind::In; }
        }
        out.push(m);
    }
    out
}
