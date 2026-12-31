//! behind the wheel. one step of one car
use crate::drive::*;
use crate::drop::posted;
use crate::legs::Leg;
use crate::math::*;
use crate::near::{body, GONE, PERSON};
use crate::path::Kind;
use crate::stuck::*;

#[link(wasm_import_module = "g")]
unsafe extern "C" { /// can the camera see this spot?
    fn seen(x: f64, y: f64, margin: f64, up: f64) -> i32; /// somebody on foot gets out of the way
    fn flee(who: usize, fx: f64, fy: f64); }

/// quit stopping for this one and lean on it. bump.js shoves it out of the way when they touch
fn ram(a: usize, w: Who) { let d = drive(a); d.skip = Some(w); d.skip_t = 3.0; }

/// 0 is it's not on a road, 1 is it drove, 2 is it's gone, take it out
#[unsafe(no_mangle)]
pub extern "C" fn step(a: usize, dt: f64) -> i32 { if !drives(a) || drive(a).path.is_none() { return 0; } let d = drive(a); if d.rest > 0.0 { d.rest -= dt; } if d.flip.is_some() { maneuver(a, dt); wheel_out(a); return 1; } let k = go(a, dt); wheel_out(a); k }

fn go(a: usize, dt: f64) -> i32 {
    if posted(a) { let (d, r) = (drive(a), ride(a)); r.v = 0.0; r.vx = 0.0; r.vy = 0.0; r.av = 0.0; r.brake = 1.0; r.sig = 1.0; r.stuck = 0.0; d.acc = 0.0; d.shv = 0.0; d.lead = None; d.tk = 0.0; return 1; } // somebody's out throwing boxes
    let mut p = path(a); let r = ride(a); let v = r.v; let (al, call, heavy, late) = (len(a), is(a, CALL), drive(a).spec.mass > 3.0, pushy(a));
    { let d = drive(a); while d.cur + 1 < d.legs.len() && d.s > p.start[d.cur + 1] { d.cur += 1; } d.on = Some(d.legs[d.cur].r.clone()); }
    let l: Leg = drive(a).legs[drive(a).cur].clone();
    if p.len - drive(a).s < AHEAD * 0.75 && !p.last.get() { let end = extend(a, None); p = path(a); if end { p.last.set(true); } }
    if p.last.get() && (p.len - drive(a).s < 4.0 || unsafe { seen(body(a).x, body(a).y, 6.0, 1.5) } == 0) { return 2; } // the road leaves the map. go as soon as nobody's looking
    let sf = front(a); let panic = r.panic > 0.0; if panic { r.panic -= dt; } { let d = drive(a); if d.skip_t > 0.0 { d.skip_t -= dt; } }
    // look around about 25 times a second, and at crossing traffic about 7. the hands and feet run every step
    let mut stop = drive(a).stop; { let d = drive(a); d.tk -= dt; d.td += dt; }
    if drive(a).tk <= 0.0 {
        let t = drive(a).td; drive(a).td = 0.0; stop = if panic { INF } else { rules(a, sf, t) }; let d = drive(a); d.cf_t -= t; let at = d.at.clone();
        if let Some(m) = &at && !panic && stop > m.line { if d.cf_t <= 0.0 { d.cf_t = 0.12 + random() * 0.06; let c = conflict(a, sf); drive(a).cf = c; } stop = stop.min(drive(a).cf); } else { d.cf = INF; d.zip = None; }
        let d = drive(a); if let Some(m) = &at && m.kind == Kind::Yield && !d.inside && !panic && v > 5.0 { stop = stop.min(m.line + 5.0); }
        let o = leader(a, &way_ahead(a, al + 16.0 + v * 2.6), sf); drive(a).lead = o;
        if let (Some(o), Some(m)) = (o, &at) && !call && m.kind != Kind::Merge && m.kind != Kind::Bend && !drive(a).inside && is(o.who.n, LANE) && o.vel < 1.5 && o.s > m.line && o.s < m.jn + m.w + al + tail(a) + 3.0 { stop = stop.min(m.line); } // don't block the box
        let mut tracks_t = INF; if !panic { tracks_t = tracks(a, sf, (v * v / 3.4 + 14.0).max(20.0), if at.as_ref().is_some_and(|m| m.kind == Kind::Sig) { stop } else { INF }); stop = stop.min(tracks_t); } drive(a).stop = stop; let q = tracks_t; if q < INF { drive(a).calm = clock(); }
        if is(a, HALT) && !panic { let h = pull_over(a, sf); if h < stop { stop = h; } drive(a).stop = stop; }
        if let Some(m) = &drive(a).mail && !panic && m.s < stop { stop = m.s; drive(a).stop = stop; }
        let hear = siren(a) && !feral(a) && nerve(a) < 0.6; if hear { let c = curb(a, &l); let shut = c > 0.5 && !clear(a, c - drive(a).sh); drive(a).shut = shut; } drive(a).pulled = hear; drive(a).tk = 0.03 + random() * 0.02;
        if !panic && drive(a).legs.iter().any(|q| !q.r.zones.borrow().is_empty()) { stop = stop.min(closing(a, sf, t)); drive(a).stop = stop; } else { drive(a).work = None; }
        if !drive(a).work.as_ref().is_some_and(|w| w.shut) { lanework(a, sf, t); } p = path(a); if ride(a).nuts != 0.0 && !panic { stop = whim(a, sf, stop, t); drive(a).stop = stop; }
    }
    let (d, r, b) = (drive(a), ride(a), body(a)); let now = clock();
    // how long have they been sitting here, and is there a good reason? whoever's behind somebody with a good reason has one too
    if let Some(o) = d.lead && is(o.who.n, LANE) && drives(o.who.n) { d.calm = d.calm.max(drive(o.who.n).calm); } if v < 2.0 { if !lawful(a) { d.mad = (d.mad + dt * (0.8 + r.temper * 0.6)).min(40.0); } } else if v > 4.0 { d.mad = (d.mad - dt * 2.0).max(0.0); } let guts = nerve(a); let lead = d.lead; let rush = late || call; let gap = lead.map_or(INF, |o| (o.s + o.vel * (now - o.t) - sf).max(0.01));

    if let Some(o) = lead && (if call { v < 7.0 } else { d.shove > now + 0.5 }) && is(o.who.n, LANE) && gap < 22.0 && drives(o.who.n) && drive(o.who.n).pulled { drive(o.who.n).shove = if call { now + 3.0 } else { d.shove - 0.02 }; } // no room to get by. they move up till there is
    // gas and brakes. ease off toward whatever's ahead, harder the closer it gets
    let pull = (if heavy { 1.3 } else { 2.8 } + r.temper * 0.8 + guts * 0.5) * if is(a, WILD) || rush { 1.6 } else { 1.0 }; let hard = if rush { 4.0 } else { 2.3 }; let top = p.fast(d.pi, d.s) * if panic { 1.4 } else { 1.0 }; let mut v0 = top;
    if d.swing != 0.0 && (d.around.is_none() || now > d.swing) { d.swing = 0.0; d.around = None; d.to = 0.0; } if d.around.is_some() && d.swing == 0.0 { let e = d.lead.map_or(0.0, |o| o.vel); v0 = v0.min((4.0 + guts * 6.0).max(if feral(a) { e + 5.0 } else { 0.0 })); if d.tk <= 0.0 { rub(a); } } if r.back != 0.0 { v0 = v0.min(4.0); } if d.tap > now { v0 = v0.min((top * 0.35).max(3.0)); }
    if r.back != 0.0 && d.sh.abs() < 1.0 { r.back = 0.0; } if d.lost > 1.4 { v0 = v0.min(3.0); } if is(a, INTO) { v0 = v0.min(r.slow); }
    let pulled = d.pulled; if pulled { v0 = v0.min(if d.shove > now { 13.0 } else if d.shut { 9.0 } else { 3.0 }); } if call && d.slow_s < INF { let e = d.slow_s - sf; v0 = v0.min(if e > 0.0 { (72.0 + 3.6 * e).sqrt() } else { 8.5 }); }
    let free = pow(v / v0.max(0.5), 4.0); let mut acc = if v > v0 { ((v0 - v) * 2.5).max(-4.5) } else { pull * (1.0 - free) };
    let ease = |acc: f64, g: f64, vo: f64, s0: f64, hw: f64| { let s = s0 + (v * hw + v * (v - vo) / (2.0 * (pull * hard).sqrt())).max(0.0); acc.min(pull * (1.0 - free - sq(s / g.max(0.1)))) };
    if stop < INF { let g = stop - sf; acc = if g < 0.35 && v < 1.2 { acc.min(-3.0) } else { ease(acc, g + 0.6, 0.0, 0.6, 0.15) }; }
    if let Some(l) = lead { let o = l.who.n; let ped = is(o, PERSON); if !(panic && ped) {
        let still = !ped && (!is(o, LANE) || posted(o)) && o != car() && l.vel < 0.5; acc = ease(acc, gap, l.vel, if ped { 2.0 } else if still { 5.5 } else if call { 4.0 } else { 1.9 - guts * 0.8 }, if ped { 0.5 } else if rush { 0.25 } else { 0.85 - r.temper * 0.35 - guts * 0.25 }); if gap < 0.6 { acc = acc.min(-6.0); }
    } }
    if let Some((g, vo)) = d.zip && !panic { acc = ease(acc, g, vo, 1.5, 0.8); }
    acc = clamp(acc, -8.5, if panic { 5.0 } else { pull }); d.acc += (acc - d.acc) * (dt * if acc < -4.0 { 20.0 } else { 7.0 }).min(1.0); r.v = (v + d.acc * dt).max(0.0); if r.v < 0.04 && d.acc < 0.05 { r.v = 0.0; }
    r.brake = (d.acc < -0.7 || r.v < 0.15) as i32 as f64; if r.v < 0.3 && stop < INF && d.at.is_some() && stop > sf - 1.0 && d.cf < INF { d.wait_t += dt; } else if r.v > 2.0 { d.wait_t = 0.0; } if d.wait_t > 14.0 { d.wait_t = 6.0; d.skip = None; d.skip_t = 3.0; r.ghost = 3.0; }

    // stuck behind something that isn't moving: lean on the horn, then go around. if there's a person in it (you), they might just be waiting on a light
    match lead {
        Some(l) if r.v < (if call && l.vel < 4.0 { 6.0 } else { 0.4 }) && gap < (if call { 16.0 } else { 8.0 }) && !(d.stop < sf + gap) => jammed(a, l, gap, dt),
        _ => if r.v > 2.0 { r.stuck = 0.0; r.jam = 0.0; d.honked = false; d.fails = 0.0; } else if lead.is_none() { r.jam = 0.0; }
    }
    if let Some(w) = d.around { let o = body(w.n); let (dx, dy) = (o.x - b.x, o.y - b.y); let (fx, fy) = facing(a); if !w.here() || dx * fx + dy * fy < -(al + len(w.n)) / 2.0 - 0.5 - tail(a) || hypot(dx, dy) > 24.0 + tail(w.n) + tail(a) || o.is(GONE) { d.around = None; d.to = 0.0; } }

    // halfway around somebody and it isn't happening. back off and let them move
    if d.around.is_some() && r.v < 0.3 { d.wedge += dt; if d.wedge > 1.5 || d.around.is_some_and(|w| is(w.n, LANE) && ride(w.n).flip != 0.0) { d.wedge = 0.0; d.fails += 1.0; d.try_t = now + 3.0; d.around = None; d.to = 0.0; if !call { give_room(a); return 1; } } } else { d.wedge = 0.0; }

    // the wheel. aim at a spot down the line and turn the front tires toward it
    let v = r.v; let drop = d.mail.is_some_and(|m| m.s - sf < 24.0); let want = if drop && d.around.is_none() && !pulled { curb(a, &l) } else if pulled { if d.shut { d.sh } else { curb(a, &l) } } else if call && d.around.is_none() { let m = middle(a, &l, sf); d.mid = m; m } else if d.around.is_some() { d.to } else if r.nuts == PHONE && d.work.is_none() && v > 4.0 { wander(a) } else if d.spec.sway != 0.0 && d.work.is_none() && lead.is_none() && v > 5.0 { swang(a) } else { 0.0 };
    let most = if r.back != 0.0 { v * 0.7 } else if d.swing != 0.0 { 3.0 } else if d.around.is_some() { v * 0.45 } else if call { (0.7 + v * 0.3).min(3.0) } else { (v * 0.24).min(1.8) }; let rate = clamp((want - d.sh) * 1.1, -most, most); d.shv += (rate - d.shv) * (dt * 4.0).min(1.0); d.sh += d.shv * dt;
    let (fx, fy) = facing(a); let wb = al * 0.58; let (mut rx, mut ry) = (b.x - fx * al * REAR, b.y - fy * al * REAR); let ld = clamp(v * 0.42 + wb * 0.7, wb * 0.9, 16.0); let q = p.at(d.s + ld, d.pi); let sh = d.sh + d.shv * ld / v.max(3.0); let (tx, ty) = (q.x - q.hy * sh - rx, q.y + q.hx * sh - ry);
    // something this short could whip around on its own nose, so it doesn't get all the wheel it's got
    let e = turn(atan2(tx, -ty), r.a); let full = 0.66f64.min(atan(wb * 7.5 / (v * v).max(1.0))).min(if al < 3.0 { atan(wb * 1.6 / v.max(1.0)) } else { 1.0 }); let aim = if e.abs() > 1.5 { full * sign(e) } else { clamp(atan2(2.0 * wb * sin(e), hypot(tx, ty).max(1.0)), -full, full) };
    r.wheel += clamp(aim - r.wheel, -dt * 2.6, dt * 2.6) * (0.25 + v * 0.5).min(1.0);
    let yaw = v * tan(r.wheel) / wb; let step = v * dt; r.a += yaw * dt; let (gx, gy) = facing(a); rx += (fx + gx) / 2.0 * step; ry += (fy + gy) / 2.0 * step; let (ox, oy) = (b.x, b.y); b.x = rx + gx * al * REAR; b.y = ry + gy * al * REAR; r.av = yaw;
    // where that put the back axle along the line
    let c = p.at(d.s + step, d.pi); let e = (rx - c.x) * c.hx + (ry - c.y) * c.hy; d.s = clamp(d.s + step + clamp(e, -step * 0.6, step * 0.6 + 0.02), 0.0, p.len); let u = p.at(d.s, c.i); d.pi = u.i; d.lost = (-(rx - u.x) * u.hy + (ry - u.y) * u.hx - d.sh).abs();
    // height, and leaning on the springs
    // both axles sit on the road, so the car tips with an overpass instead of pushing its tires through it. k is only there for the odd step in the map
    let e = al * 0.32; let zr = p.at((d.s + al * REAR - e).max(0.0), d.pi).z; let zf = p.at(p.len.min(d.s + al * REAR + e), d.pi).z; let off = l.off() + d.sh; let up = d.around.is_some() && l.r.z.is_none() && off.abs() > l.r.w / 2.0 - wid(a) / 2.0; let (zr, zf) = if up { let g = unsafe { ground(b.x, b.y, b.z) }; (g, g) } else { (zr, zf) }; let rise = (zf - zr) / (2.0 * e); let k = (dt * 14.0).min(1.0); b.z += rise * step; b.z += ((zf + zr) / 2.0 - b.z) * k; r.nose += (atan(rise) - r.nose) * k;
    let k = (dt * 5.0).min(1.0); r.pitch += (clamp(d.acc * 0.0035, -0.026, 0.018) - r.pitch) * k; r.roll += (clamp(yaw * v * 0.007, -0.035, 0.035) * if d.spec.two { 0.0 } else { 1.0 } - r.roll) * k; r.vx = (b.x - ox) / dt; r.vy = (b.y - oy) / dt;
    // blinkers, a few seconds before the turn. about one in seven down here doesn't bother
    let mut sig = 0.0;
    if r.temper < 0.85 {
        let q = &d.legs[d.cur]; let t = if d.cur > 0 { d.legs[d.cur - 1].turn } else { 0 }; if t != 0 && d.s - p.start[d.cur] < 25.0 && turn(atan2(q.fx, -q.fy), r.a).abs() > 0.14 { sig = t as f64; } // finish this one before you say anything about the next one
        if sig == 0.0 { for j in d.cur..d.legs.len() { if p.start[j + 1] - sf > 14.0 + v * 3.0 { break; } if d.legs[j].turn != 0 { sig = d.legs[j].turn as f64; break; } } } if sig == 0.0 { sig = if drop { 1.0 } else if d.around.is_some() { sign(d.to) } else { r.blink }; }
    }
    if r.lane_t < 0.1 && d.sh.abs() < 0.5 { r.blink = 0.0; } r.sig = if rush { 0.0 } else if r.nuts == LOST { d.wrong } else { sig }; 1
}

/// up on the grass with something hard coming up? forget it, get back over
fn rub(a: usize) {
    let d = drive(a); let l = &d.legs[d.cur]; if (l.off() + d.to).abs() < l.r.w / 2.0 - wid(a) / 2.0 { return; } let (fx, fy) = facing(a); let (b, r) = (*body(a), ride(a)); let e = d.to - d.sh;
    if [0.4, 1.0].iter().any(|k| { let s = 2.0 + r.v * k; let m = e * (s / 6.0).min(1.0); unsafe { wall(a, b.x + fx * s - fy * m, b.y + fy * s + fx * m, r.a) != 0 } }) { d.around = None; d.to = 0.0; d.try_t = clock() + 1.5; d.fails += 1.0; }
}

/// they've been rubbing on somebody halfway around them. bump.js says so
#[unsafe(no_mangle)]
pub extern "C" fn back_off(a: usize) { if !drives(a) || drive(a).around.is_none() { return; } let d = drive(a); d.wedge = 0.0; d.fails += 1.0; d.try_t = clock() + 3.0; d.around = None; d.to = 0.0; d.swing = 0.0; give_room(a); }

fn jammed(a: usize, l: Lead, gap: f64, dt: f64) {
    let (d, r) = (drive(a), ride(a)); let o = l.who.n; let (call, ped) = (is(a, CALL), is(o, PERSON)); r.stuck += dt; let guts = nerve(a); let now = clock(); if guts > 0.3 && !call && r.stuck > 1.0 && (!lawful(a) || feral(a)) { honk(a, 0.3 + guts * 0.6); } if r.stuck > 1.8 && !d.honked { d.honked = true; if o == car() || ped { blow(a, 0.3 + r.temper * 0.5); } }
    let push = |a: usize, w: Option<Who>| { let d = drive(a); d.skip = w; d.skip_t = 3.0; ride(a).ghost = 3.0; }; // ghost tells bump.js to let it
    if ped {
        if (call || guts > 0.5) && r.stuck > 0.3 && is(o, WALKS) && !is(o, AWAY) { let (c, s) = (cos(r.a), sin(r.a)); let k = if (body(o).x - body(a).x) * c + (body(o).y - body(a).y) * s < 0.0 { -1.0 } else { 1.0 }; unsafe { flee(o, k * c, k * s) }; r.stuck = 0.0; } else if !call && !is(o, WALKS) && r.stuck > 2.2 - guts * 1.6 && d.try_t < now { d.try_t = now + 0.8; if !pass(a, o, false) && guts > 0.3 { pass(a, o, true); } } if r.stuck > 12.0 { r.stuck = 0.0; d.honked = false; }
    } else if !is(o, LANE) || posted(o) {
        let mail = posted(o); r.jam = !mail as i32 as f64; let you = o == car() || is(o, AWAY); let first = if call { 0.3 } else if you { 3.2 - guts * 2.4 } else if is(o, LOT) { 9.0 - guts * 7.0 } else { 1.6 - guts };
        if r.stuck > first { r.stuck = first - 1.0; let by = pass(a, o, call || guts > 0.4 || d.fails > 1.0); if !by && (call || r.nuts == GTA) && d.fails > if call { 0.0 } else { 2.0 } { ram(a, l.who); } d.fails += if by { 0.3 } else { 1.0 }; if d.fails > if you { 22.0 } else if call { 25.0 } else if mail { 30.0 } else { 1.0 + (1.0 - r.temper) * 2.0 } { turn_back(a); } }
    } else if call { // the siren goes around, wherever there's room
        if r.stuck > 0.8 { r.stuck = 0.0; if !pass(a, o, true) { d.fails += 1.0; if d.fails > 0.5 { d.fails = 0.0; ram(a, l.who); } } }
    } else if guts > 0.1 && (ride(o).jam == 0.0 || d.legs[d.cur].r.lanes().len() > 1) && d.try_t < now && (!lawful(a) || feral(a)) && r.stuck > if feral(a) { 0.4 } else { 3.0 - guts * 2.0 } && { d.try_t = now + 0.8; pass(a, o, false) || guts > 0.4 && pass(a, o, true) } { // had enough. around, over the curb if that's what it takes
    } else if r.nuts == GTA && r.stuck > 2.5 { r.stuck = 0.0; ram(a, l.who);
    } else if ride(o).jam != 0.0 && (ride(o).v < 0.3 || drives(o) && drive(o).flip.is_some()) {
        r.jam = 1.0; if drives(o) && drive(o).flip.as_ref().is_some_and(|f| f.back()) && gap < 4.0 && r.stuck > 0.5 { give_room(a); } else if r.stuck > 2.5 + (1.0 - r.temper) * 2.0 { r.stuck = 2.0; turn_back(a); }
    } else if r.stuck > 9.0 && sin(r.a) * sin(ride(o).a) + cos(r.a) * cos(ride(o).a) < 0.9 { push(a, Some(l.who)); r.stuck = 0.0; } // two cars nosed into each other. somebody has to blink
}
