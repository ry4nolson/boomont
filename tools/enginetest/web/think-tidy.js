// think.js again, same results, tidied up for speed: one flat table for who's where, no lists made and thrown away. here to see how much is rust and how much is just tidying.
"use strict";
const THINK_TIDY = (W, nCars, nPeople) => {
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2, angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  const hyp = (x, y) => Math.sqrt(x * x + y * y); let seed = 409; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let clock = 0; const cars = [], people = [], REAR = 0.28;

  // ---------------------------------------------------------------- who's where
  const AC = 16, all = [], gx0 = Math.floor(W.at[0] / AC) - 64, gy0 = Math.floor(W.at[1] / AC) - 64, first = new Int32Array(128 * 128 + 1); let ids = new Int32Array(0), at = new Int32Array(0);
  const cell = (x, y) => clamp(Math.floor(x / AC) - gx0, 0, 127) * 128 + clamp(Math.floor(y / AC) - gy0, 0, 127);
  function rehash() { if (!all.length) { for (const a of cars) all.push(a); for (const p of people) all.push(p); ids = new Int32Array(all.length); at = new Int32Array(all.length); } first.fill(0); const n = all.length; for (let i = 0; i < n; i++) first[(at[i] = cell(all[i].x, all[i].y)) + 1]++; for (let i = 0; i < 16384; i++) first[i + 1] += first[i]; for (let i = 0; i < n; i++) ids[first[at[i]]++] = i; for (let i = 16384; i > 0; i--) first[i] = first[i - 1]; first[0] = 0; }
  const pool = [[], [], [], []]; let turn = 0;
  function near(x, y, rad) { const out = pool[turn = turn + 1 & 3]; let c = 0; const a0 = clamp(Math.floor((x - rad) / AC) - gx0, 0, 127), a1 = clamp(Math.floor((x + rad) / AC) - gx0, 0, 127), b0 = clamp(Math.floor((y - rad) / AC) - gy0, 0, 127), b1 = clamp(Math.floor((y + rad) / AC) - gy0, 0, 127); for (let i = a0; i <= a1; i++) for (let k = first[i * 128 + b0], e = first[i * 128 + b1 + 1]; k < e; k++) out[c++] = all[ids[k]]; out.length = c; return out; }
  const cells = new Map(); let stamp = 1;
  for (const [x, y, c, s, hw, hl] of W.solids) { const e = { x, y, c, s, hw, hl, r: hyp(hw, hl), _s: 0 }; for (let i = Math.floor((x - e.r) / AC); i <= Math.floor((x + e.r) / AC); i++) for (let j = Math.floor((y - e.r) / AC); j <= Math.floor((y + e.r) / AC); j++) { const k = i * 7919 + j; let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(e); } }
  function solids(x, y, rad) { stamp++; const out = []; for (let i = Math.floor((x - rad) / AC); i <= Math.floor((x + rad) / AC); i++) for (let j = Math.floor((y - rad) / AC); j <= Math.floor((y + rad) / AC); j++) for (const e of cells.get(i * 7919 + j) || []) if (e._s !== stamp) { e._s = stamp; if (Math.abs(e.x - x) < rad + e.r && Math.abs(e.y - y) < rad + e.r) out.push(e); } return out; }

  // ---------------------------------------------------------------- boxes
  const carBox = (v, x = v.x, y = v.y, a = v.a, grow = 0) => ({ x, y, c: Math.cos(a), s: Math.sin(a), hw: v.wid / 2 + grow, hl: v.len / 2 + grow });
  function over(A, B) {
    const dx = B.x - A.x, dy = B.y - A.y; let best = Infinity;
    for (let i = 0; i < 4; i++) { const x = i === 0 ? A.c : i === 1 ? -A.s : i === 2 ? B.c : -B.s, y = i === 0 ? A.s : i === 1 ? A.c : i === 2 ? B.s : B.c; const d = dx * x + dy * y, ra = Math.abs(A.c * x + A.s * y) * A.hw + Math.abs(-A.s * x + A.c * y) * A.hl, rb = Math.abs(B.c * x + B.s * y) * B.hw + Math.abs(-B.s * x + B.c * y) * B.hl, pen = ra + rb - Math.abs(d); if (pen <= 0) return null; if (pen < best - 1e-6) best = pen; }
    return [best];
  }
  function round(x, y, r, b) {
    const dx = x - b.x, dy = y - b.y, u = dx * b.c + dy * b.s, v = -dx * b.s + dy * b.c, qu = clamp(u, -b.hw, b.hw), qv = clamp(v, -b.hl, b.hl), Q = (i, j) => [i * b.c - j * b.s, i * b.s + j * b.c];
    if (qu !== u || qv !== v) { const d = hyp(u - qu, v - qv); if (d >= r) return null; const [nx, ny] = Q((u - qu) / d, (v - qv) / d); return [nx, ny, r - d]; }
    const pu = b.hw - Math.abs(u), pv = b.hl - Math.abs(v); return pu < pv ? [...Q(u < 0 ? -1 : 1, 0), pu + r] : [...Q(0, v < 0 ? -1 : 1), pv + r];
  }

  // ---------------------------------------------------------------- driving
  const Q = { x: 0, y: 0, z: 0, hx: 0, hy: 0, i: 0 };
  function loc(P, s, i = 0) { const S = P.S, n = S.length; while (i > 0 && S[i] > s) i--; while (i < n - 2 && S[i + 1] < s) i++; const d = S[i + 1] - S[i] || 1, t = (s - S[i]) / d, dx = (P.X[i + 1] - P.X[i]) / d, dy = (P.Y[i + 1] - P.Y[i]) / d; Q.x = P.X[i] + dx * d * t; Q.y = P.Y[i] + dy * d * t; Q.z = lerp(P.Z[i], P.Z[i + 1], clamp(t, 0, 1)); Q.hx = dx; Q.hy = dy; Q.i = i; return Q; }
  const vmax = (P, i, s) => { const d = P.S[i + 1] - P.S[i] || 1, t = clamp((s - P.S[i]) / d, 0, 1); return Math.sqrt(lerp(P.V[i] ** 2, P.V[i + 1] ** 2, t)); };
  const SW = { s0: 0, n: 0, x: new Float64Array(70), y: new Float64Array(70), hx: new Float64Array(70), hy: new Float64Array(70) };
  function swath(a, far) { const P = a.path, s0 = a.s - (0.5 - REAR) * a.len, n = Math.max(2, Math.min(70, Math.ceil(far / 1.5))), W = SW; W.s0 = s0; W.n = n; let i = a.pi; for (let k = 0; k < n; k++) { const s = s0 + k * 1.5; if (s > P.len + 3) { W.n = k; break; } const q = loc(P, s, i); i = q.i; const sh = a.sh ? a.sh * Math.exp(-Math.max(0, s - a.s) / 14) : 0; W.x[k] = q.x - q.hy * sh; W.y[k] = q.y + q.hx * sh; W.hx[k] = q.hx; W.hy[k] = q.hy; } return W; }
  function leader(a, W, sf) {
    let gap = Infinity, who = null, vel = 0; const far = W.n * 1.5;
    for (const o of near(a.x, a.y, Math.min(80, far))) {
      if (o === a || Math.abs(o.z - a.z) > 3 || a.skipT > 0 && o.path && o.v < 0.5) continue; const dx = o.x - a.x, dy = o.y - a.y; if (dx * Math.sin(a.a) - dy * Math.cos(a.a) < -a.len * 0.4 && dx * dx + dy * dy > 200) continue;
      let b = 1e9, k = 0; for (let i = 0; i < W.n; i++) { const q = (W.x[i] - o.x) * (W.x[i] - o.x) + (W.y[i] - o.y) * (W.y[i] - o.y); if (q < b) { b = q; k = i; } } if (b > 60 || !k) continue;
      const hx = W.hx[k], hy = W.hy[k], ex = o.x - W.x[k], ey = o.y - W.y[k], al = ex * hx + ey * hy, lat = Math.abs(-ex * hy + ey * hx); let hl = 0.4, hw = 0.4, c = 1;
      if (!o.isPed) { const ox = Math.sin(o.a), oy = -Math.cos(o.a), s = Math.abs(ox * hy - oy * hx); c = ox * hx + oy * hy; hl = Math.abs(c) * o.len / 2 + s * o.wid / 2; hw = s * o.len / 2 + Math.abs(c) * o.wid / 2; }
      const s = W.s0 + k * 1.5 + al; if (s < sf - a.len * 0.35 || lat > a.wid / 2 + hw + (o.isPed ? 0.75 : 0.2)) continue; if (s - hl < sf - 1 && !o.isPed && c > 0.5 && o.id < a.id && s < sf) continue;
      const g = s - hl - sf; if (g < gap) { gap = g; who = o; vel = o.isPed ? Math.max(0, o.vx * hx + o.vy * hy) : Math.max(0, o.v * c); }
    }
    return who && { who, s: gap + sf, vel, t: clock };
  }
  function start(a, P, s) { a.path = P; a.s = s; a.pi = 0; const q = loc(P, s, 0); a.pi = q.i; a.a = Math.atan2(q.hx, -q.hy); a.x = q.x + q.hx * a.len * REAR; a.y = q.y + q.hy * a.len * REAR; a.z = q.z; a.v = P.V[a.pi] * 0.6; a.sh = a.shv = a.wheel = a.acc = a.nose = a.pitch = a.roll = a.stuck = a.skipT = 0; a.lead = null; }
  function drive(a, dt) {
    const P = a.path, v = a.v; if (P.len - a.s < 4) { start(a, P, 3); return; }
    const sf = a.s + (REAR + 0.5) * a.len; if (a.skipT > 0) a.skipT -= dt; a.tk -= dt;
    if (a.tk <= 0) { a.lead = leader(a, swath(a, a.len + 16 + v * 2.6), sf); a.tk = 0.03 + rnd() * 0.02; }
    const lead = a.lead, gap = lead ? Math.max(0.01, lead.s + lead.vel * (clock - lead.t) - sf) : Infinity, heavy = a.mass > 3, pull = (heavy ? 1.1 : 1.8) + a.temper * 0.8, b = 2.3, v0 = vmax(P, a.pi, a.s);
    let acc = v > v0 ? Math.max(-4.5, (v0 - v) * 2.5) : pull * (1 - (v / Math.max(v0, 0.5)) ** 4);
    const ease = (g, vo, s0, hw) => { const s = s0 + Math.max(0, v * hw + v * (v - vo) / (2 * Math.sqrt(pull * b))); acc = Math.min(acc, pull * (1 - (v / Math.max(v0, 0.5)) ** 4 - (s / Math.max(0.1, g)) ** 2)); };
    if (lead) { const o = lead.who; ease(gap, lead.vel, o.isPed ? 2 : 1.9, o.isPed ? 0.5 : 1.25 - a.temper * 0.5); if (gap < 0.6) acc = Math.min(acc, -6); }
    acc = clamp(acc, -8.5, pull); a.acc += (acc - a.acc) * Math.min(1, dt * (acc < -4 ? 20 : 7)); a.v = Math.max(0, v + a.acc * dt); if (a.v < 0.04 && a.acc < 0.05) a.v = 0;
    if (a.v < 0.4 && lead && gap < 8) { a.stuck += dt; if (a.stuck > 6) { a.stuck = 0; a.skipT = 3; a.lead = null; } } else if (a.v > 2) a.stuck = 0;
    const most = Math.min(1.8, a.v * 0.24), rate = clamp((0 - a.sh) * 1.1, -most, most); a.shv += (rate - a.shv) * Math.min(1, dt * 4); a.sh += a.shv * dt;
    const fx = Math.sin(a.a), fy = -Math.cos(a.a), wb = a.len * 0.58; let rx = a.x - fx * a.len * REAR, ry = a.y - fy * a.len * REAR; const ld = clamp(a.v * 0.42 + wb * 0.7, wb * 0.9, 16), q = loc(P, a.s + ld, a.pi), sh = a.sh + a.shv * ld / Math.max(3, a.v), tx = q.x - q.hy * sh - rx, ty = q.y + q.hx * sh - ry;
    const al = angDiff(Math.atan2(tx, -ty), a.a), full = Math.min(0.66, Math.atan(wb * 7.5 / Math.max(1, a.v * a.v))), aim = Math.abs(al) > 1.5 ? full * Math.sign(al) : clamp(Math.atan2(2 * wb * Math.sin(al), Math.max(1, hyp(tx, ty))), -full, full); a.wheel += clamp(aim - a.wheel, -dt * 2.6, dt * 2.6) * Math.min(1, 0.25 + a.v * 0.5);
    const yaw = a.v * Math.tan(a.wheel) / wb, step = a.v * dt; a.a += yaw * dt; const gx = Math.sin(a.a), gy = -Math.cos(a.a); rx += (fx + gx) / 2 * step; ry += (fy + gy) / 2 * step; a.x = rx + gx * a.len * REAR; a.y = ry + gy * a.len * REAR;
    { const c = loc(P, a.s + step, a.pi), e = (rx - c.x) * c.hx + (ry - c.y) * c.hy; a.s = clamp(a.s + step + clamp(e, -step * 0.6, step * 0.6 + 0.02), 0, P.len); const u = loc(P, a.s, c.i); a.pi = u.i; }
    const e = a.len * 0.32, zr = loc(P, Math.max(0, a.s + a.len * REAR - e), a.pi).z, zf = loc(P, Math.min(P.len, a.s + a.len * REAR + e), a.pi).z, rise = (zf - zr) / (2 * e), k = Math.min(1, dt * 14); a.z += rise * step; a.z += ((zf + zr) / 2 - a.z) * k; a.nose += (Math.atan(rise) - a.nose) * k;
    a.pitch += (clamp(a.acc * 0.0035, -0.026, 0.018) - a.pitch) * Math.min(1, dt * 5); a.roll += (clamp(yaw * a.v * 0.007, -0.035, 0.035) - a.roll) * Math.min(1, dt * 5);
  }
  function company(a) { const r = (a.len + a.wid) / 2 + 2; for (const o of near(a.x, a.y, 11)) if (o !== a && !o.isPed && Math.abs(o.z - a.z) < 4) { const d = r + (o.len + o.wid) / 2, x = o.x - a.x, y = o.y - a.y; if (x * x + y * y < d * d) return true; } return false; }
  const olds = new WeakMap();
  function hold(a, dt) {
    if (!company(a)) return drive(a, dt);
    let was = olds.get(a); if (!was) olds.set(a, was = {}); was.x = a.x; was.y = a.y; was.z = a.z; was.a = a.a; was.v = a.v; was.tk = a.tk; was.s = a.s; was.sh = a.sh; was.shv = a.shv; was.wheel = a.wheel; was.acc = a.acc; was.nose = a.nose; was.pitch = a.pitch; was.roll = a.roll; was.stuck = a.stuck; was.skipT = a.skipT; was.pi = a.pi; was.lead = a.lead; was.len = a.len; was.wid = a.wid; drive(a, dt);
    const now = carBox(a, a.x, a.y, a.a, -0.04), then = carBox(was, was.x, was.y, was.a, -0.04); let by = null;
    for (const o of near(a.x, a.y, 11)) { if (o === a || o.isPed || a.skipT > 0 || Math.abs(o.z - a.z) > 2) continue; const b = carBox(o, o.x, o.y, o.a, -0.04), h = over(now, b); if (!h) continue; const h0 = over(then, b); if (!h0 || h[0] > h0[0] + 0.0005) { by = o; break; } }
    if (!by) return; const tk = a.tk, stuck = a.stuck; a.x = was.x; a.y = was.y; a.z = was.z; a.a = was.a; a.v = was.v; a.tk = was.tk; a.s = was.s; a.sh = was.sh; a.shv = was.shv; a.wheel = was.wheel; a.acc = was.acc; a.nose = was.nose; a.pitch = was.pitch; a.roll = was.roll; a.stuck = was.stuck; a.skipT = was.skipT; a.pi = was.pi; a.lead = was.lead; a.tk = tk; a.stuck = stuck + dt; a.v = 0;
  }

  // ---------------------------------------------------------------- on foot
  const CS = [];
  function around(p, gx, gy, sp, dt, r = 0.3) {
    let hit = null; const list = near(p.x, p.y, 7); for (const o of list) if (o.isPed && o !== p) { const dx = p.x - o.x, dy = p.y - o.y, d = hyp(dx, dy); if (d < 0.45 && d > 0.01) { p.x += dx / d * (0.45 - d) * 0.5; p.y += dy / d * (0.45 - d) * 0.5; } }
    const cs = CS; cs.length = 0; for (const o of list) if (!o.isPed && Math.abs(o.z - p.z) < 1.6) cs.push(o); for (const e of solids(p.x, p.y, 1)) cs.push(e);
    for (let it = 0; it < 3; it++) { let any = false;
      for (const o of cs) { const car_ = !!o.path, b = car_ ? carBox(o) : o; let h = round(p.x, p.y, r, b); if (!h) continue; any = true;
        if (car_ && o.v > 1) { const rx = b.c, ry = b.s, k = Math.sign((p.x - o.x) * rx + (p.y - o.y) * ry) || 1, lat = Math.abs((p.x - o.x) * rx + (p.y - o.y) * ry); h = [rx * k, ry * k, Math.min(b.hw + r - lat, dt * 9)]; }
        p.x += h[0] * (h[2] + 0.005); p.y += h[1] * (h[2] + 0.005); if (!hit) hit = { h, b }; }
      if (!any) break; }
    if (hit) { const [nx, ny] = hit.h, tx = -ny, ty = nx, dx = gx - p.x, dy = gy - p.y, dot = dx * tx + dy * ty; if (!(p.goT > 0)) { const bias = (p.x - hit.b.x) * tx + (p.y - hit.b.y) * ty; p.goK = Math.abs(dot) > 0.8 ? Math.sign(dot) : Math.sign(bias) || 1; } p.goT = 1.2;
      if (dx * nx + dy * ny < 0.1) { p.x += tx * p.goK * sp * dt; p.y += ty * p.goK * sp * dt; p.a += angDiff(Math.atan2(tx * p.goK, -ty * p.goK), p.a) * Math.min(1, dt * 7); }
    } else if (p.goT > 0) p.goT -= dt;
  }
  function walker(p, dt) {
    const w = p.walk, ox = p.x, oy = p.y; if (p.wait > 0) p.wait -= dt; else p.s += p.speed * p.dir * dt; if (p.s <= 0 || p.s >= w.len) { p.s = clamp(p.s, 0, w.len); p.dir = -p.dir; p.wait = rnd() * 4; }
    const q = loc(w, p.s, p.pi), gx = q.x - q.hy * p.lane, gy = q.y + q.hx * p.lane, hx = q.hx * p.dir, hy = q.hy * p.dir; p.pi = q.i; const dx = gx - p.x, dy = gy - p.y, d = hyp(dx, dy); if (d > 0.01) { const m = Math.min(d, p.speed * 1.5 * dt); p.x += dx / d * m; p.y += dy / d * m; } if (d > 2) p.s -= p.speed * p.dir * dt;
    p.a += angDiff(d > 0.4 ? Math.atan2(dx, -dy) : Math.atan2(hx, -hy), p.a) * Math.min(1, dt * 6); around(p, gx, gy, p.speed, dt); p.vx = (p.x - ox) / dt; p.vy = (p.y - oy) / dt;
  }
  function apart(dt) {
    for (const p of people) { let mx = 0, my = 0;
      const push = (x, y, r, share) => { const dx = p.x - x, dy = p.y - y, d = hyp(dx, dy); if (d >= r || d < 0.02) return; const k = (r - d) * share / d; mx += dx * k; my += dy * k; };
      for (const o of near(p.x, p.y, 2.5)) { if (!o.isPed || o === p) continue; push(o.x, o.y, 0.62, 0.5); }
      const m = hyp(mx, my); if (m < 1e-4) continue; const k = Math.min(1, 2.4 * dt / m); p.x += mx * k; p.y += my * k; }
  }
  function step(dt) { clock += dt; rehash(); for (let n = cars.length - 1; n >= 0; n--) hold(cars[n], dt); for (let n = people.length - 1; n >= 0; n--) walker(people[n], dt); apart(dt); }

  // ---------------------------------------------------------------- bodies
  const B = 24, ROW = 76, bones = new Float32Array(ROW * 4 * Math.max(1, nPeople)), T = new Float32Array(B * 4), Rw = new Float32Array(B * 4), Pw = new Float32Array(B * 3), hT = [0, 0, 0], GAIT = { walk: 1.25, stroll: 1.25, jog: 2.9 };
  function nl(o, i, a, ai, b, bi, t) { let d = a[ai] * b[bi] + a[ai + 1] * b[bi + 1] + a[ai + 2] * b[bi + 2] + a[ai + 3] * b[bi + 3], s = d < 0 ? -t : t, u = 1 - t, x = a[ai] * u + b[bi] * s, y = a[ai + 1] * u + b[bi + 1] * s, z = a[ai + 2] * u + b[bi + 2] * s, w = a[ai + 3] * u + b[bi + 3] * s, l = 1 / Math.sqrt(x * x + y * y + z * z + w * w); o[i] = x * l; o[i + 1] = y * l; o[i + 2] = z * l; o[i + 3] = w * l; }
  function sample(name, t, o, h) { const c = W.clips[name], n = c.n - 1; let f = t / c.dur; f = f - Math.floor(f); f *= n; const i = Math.min(n - 1, f | 0), u = f - i, A = i * B * 4, D = A + B * 4; for (let b = 0; b < B; b++) nl(o, b * 4, c.q, A + b * 4, c.q, D + b * 4, u); for (let e = 0; e < 3; e++) h[e] = c.h[i * 3 + e] * (1 - u) + c.h[i * 3 + 3 + e] * u; }
  function pose(p, dt) {
    const a = p.body, d = hyp(p.x - a.x, p.y - a.y); a.x = p.x; a.y = p.y; if (d < 3) a.v += (d / dt - a.v) * Math.min(1, dt * 9);
    const want = a.v > 2.1 ? "jog" : a.v > 0.22 ? a.gait : "idle"; if (want !== a.clip) { a.from.set(a.q); a.fh = [...a.h]; a.mix = 0; a.clip = want; a.t = a.seed * W.clips[want].dur; }
    a.t += dt * (GAIT[want] ? clamp(a.v / GAIT[want] / p.kind.leg, 0.5, 1.7) : 1); if (a.mix < 1) a.mix = Math.min(1, a.mix + dt * 5); sample(want, a.t, T, hT);
    if (a.mix < 1) { const k = a.mix * a.mix * (3 - 2 * a.mix); for (let b = 0; b < B; b++) nl(T, b * 4, a.from, b * 4, T, b * 4, k); for (let e = 0; e < 3; e++) hT[e] = a.fh[e] * (1 - k) + hT[e] * k; }
    a.q.set(T); a.h = [...hT];
  }
  function solve(row, who, q, h) {
    const par = W.par, J = who.J, A = who.A, o = row * ROW * 4, k = who.J[1] / W.hips, buf = bones;
    for (let b = 0; b < B; b++) {
      const i = b * 4, x = q[i], y = q[i + 1], z = q[i + 2], w = q[i + 3], X = A[i], Y = A[i + 1], Z = A[i + 2], V = A[i + 3], a = w * X + x * V + y * Z - z * Y, c = w * Y - x * Z + y * V + z * X, d = w * Z + x * Y - y * X + z * V, e = w * V - x * X - y * Y - z * Z; Rw[i] = a; Rw[i + 1] = c; Rw[i + 2] = d; Rw[i + 3] = e;
      const p = par[b], j = b * 3; if (p < 0) { Pw[0] = J[0] + h[0] * k; Pw[1] = J[1] + h[1] * k; Pw[2] = J[2] + h[2] * k; } else { const M = o + p * 12, u = J[j] - J[p * 3], v = J[j + 1] - J[p * 3 + 1], n = J[j + 2] - J[p * 3 + 2]; for (let r = 0; r < 3; r++) Pw[j + r] = Pw[p * 3 + r] + buf[M + r * 4] * u + buf[M + r * 4 + 1] * v + buf[M + r * 4 + 2] * n; }
      const m = o + b * 12; buf[m] = 1 - 2 * (c * c + d * d); buf[m + 1] = 2 * (a * c - d * e); buf[m + 2] = 2 * (a * d + c * e); buf[m + 4] = 2 * (a * c + d * e); buf[m + 5] = 1 - 2 * (a * a + d * d); buf[m + 6] = 2 * (c * d - a * e); buf[m + 8] = 2 * (a * d - c * e); buf[m + 9] = 2 * (c * d + a * e); buf[m + 10] = 1 - 2 * (a * a + c * c);
      for (let r = 0; r < 3; r++) buf[m + r * 4 + 3] = Pw[j + r] - buf[m + r * 4] * J[j] - buf[m + r * 4 + 1] * J[j + 1] - buf[m + r * 4 + 2] * J[j + 2];
    }
  }
  function poseAll(dt) { let row = 0; for (const p of people) { pose(p, dt); solve(row++, p.kind, p.body.q, p.body.h); } }

  // ---------------------------------------------------------------- piles. everything there's more than one of
  // {n, reach, tris: [full, simple, simpler], max, m, c, casts}. out[k] is what's going to the chip for each version
  const piles = W.piles.map(p => { const n = p.count, q = { still: 1, n, max: Math.max(1, n), reach: p.reach, cast: p.cast, tris: p.tris, close: p.close, m: p.m, c: p.c }; return q; });
  const carPile = W.cars.map(k => { const q = { n: 0, max: Math.max(1, Math.ceil(nCars / W.cars.length)), reach: k.reach, cast: 1, tris: k.tris, close: 0 }; q.m = new Float32Array(q.max * 16); q.c = new Float32Array(q.max * 3); piles.push(q); return q; });
  const folkPile = W.kinds.map(k => { const q = { n: 0, max: Math.max(1, Math.ceil(nPeople / W.kinds.length)), reach: 3, cast: 1, tris: k.tris, close: 0, folk: 1 }; q.m = new Float32Array(q.max * 16); q.c = new Float32Array(q.max * 3); piles.push(q); return q; });
  for (const q of piles) q.out = q.tris.map(() => ({ m: new Float32Array(q.max * 16), c: new Float32Array(q.max * 3), sm: new Float32Array(q.max * 16).fill(NaN), sc: new Float32Array(q.max * 3).fill(NaN), count: 0, casts: 0, lo: 0, hi: 0, order: new Uint16Array(q.max) }));
  const pass_ = new Uint8Array(4096), tally = [0, 0, 0], seen = [], cast_ = [];
  function place(q, i, x, y, z, a, pitch, roll, k) { const o = i * 16, m = q.m, ca = Math.cos(-a), sa = Math.sin(-a), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll); m[o] = (ca * cr + sa * sp * sr) * k; m[o + 1] = cp * sr * k; m[o + 2] = (-sa * cr + ca * sp * sr) * k; m[o + 4] = (-ca * sr + sa * sp * cr) * k; m[o + 5] = cp * cr * k; m[o + 6] = (sa * sr + ca * sp * cr) * k; m[o + 8] = sa * cp * k; m[o + 9] = -sp * k; m[o + 10] = ca * cp * k; m[o + 12] = x; m[o + 13] = z; m[o + 14] = y; m[o + 15] = 1; }
  function placeAll() {
    for (const q of carPile) q.n = 0; for (const a of cars) { const q = carPile[a.type], i = q.n++; place(q, i, a.x, a.y, a.z + 0.118, a.a, a.pitch + a.nose, a.roll, 1); q.c.set(a.color, i * 3); }
    for (const q of folkPile) q.n = 0; let row = 0; for (const p of people) { const q = folkPile[p.type], i = q.n++; place(q, i, p.x, p.y, p.z, p.a + Math.PI, 0, 0, 1.08 * p.tall); q.c[i * 3] = row++; }
  }
  const inside = (f, x, y, z, r) => { for (const p of f) if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) return false; return true; };
  // e: eye x y z, pixels a meter at one meter, the sun's two sides, where it's looking and how wide. f: six planes
  function sift(m, e, f) {
    const n = m.n, a = m.m, L = m.tris.length, X = e[4], Y = e[5], Z = e[6], X2 = e[7], Y2 = e[8], Z2 = e[9], sunX = e[10], sunY = e[11], span = e[12] + 1, px = e[3]; tally[0] = tally[1] = tally[2] = 0;
    for (let i = 0; i < n; i++) {
      pass_[i] = 0; const o = i * 16, x = a[o + 12], y = a[o + 13], z = a[o + 14], big = Math.sqrt(Math.max(a[o] * a[o] + a[o + 1] * a[o + 1] + a[o + 2] * a[o + 2], a[o + 4] * a[o + 4] + a[o + 5] * a[o + 5] + a[o + 6] * a[o + 6], a[o + 8] * a[o + 8] + a[o + 9] * a[o + 9] + a[o + 10] * a[o + 10])), R = m.reach * big, far = Math.sqrt((x - e[0]) * (x - e[0]) + (y - e[1]) * (y - e[1]) + (z - e[2]) * (z - e[2]));
      if (m.close > 0 && far > 38 || m.close < 0 && far <= 38) continue;
      if (m.cast && Math.abs(x * X + y * Y + z * Z - sunX) < span + R && Math.abs(x * X2 + y * Y2 + z * Z2 - sunY) < span + R) pass_[i] = 4; else if (inside(f, x, y, z, R)) pass_[i] = 8; else continue;
      let k = 0; if (m.folk) k = far > 9 ? 1 : 0; else if (L > 1) { const miss = big * px / Math.max(0.5, far - R); if (L > 2 && 0.06 * miss < 0.5) k = 2; else if (0.02 * miss < 0.5) k = 1; } pass_[i] |= k; tally[k]++;
    }
    for (let k = 0; k < L; k++) {
      const w = m.out[k], order = w.order; let s = 0, v = 0; seen.length = 0; if (tally[k]) for (let i = 0; i < n; i++) { const q = pass_[i]; if (!q || (q & 3) !== k) continue; if (q & 4) order[s++] = i; else seen[v++] = i; } for (let i = 0; i < v; i++) order[s + i] = seen[i]; w.casts = s; w.count = s + v; w.lo = 1e9; w.hi = -1;
      for (const [d, g, was, q] of [[w.m, m.m, w.sm, 16], [w.c, m.c, w.sc, 3]]) for (let i = 0, t = 0; i < w.count; i++) { let o = order[i] * q; for (let h = 0; h < q; h++, t++, o++) { const x = d[t] = g[o]; if (was[t] !== x) { was[t] = x; if (i < w.lo) w.lo = i; if (i > w.hi) w.hi = i; } } }
    }
  }

  // ---------------------------------------------------------------- setting it up. the same dice as the rust one
  const slots = []; { const taken = new Set(); W.paths.forEach((P, k) => { for (let s = 6; s < P.len - 8; s += 9) { const q = loc(P, s, 0), c = Math.round(q.x / 6) * 100003 + Math.round(q.y / 6); if (taken.has(c)) continue; taken.add(c); slots.push([k, s, hyp(q.x - W.at[0], q.y - W.at[1])]); } }); slots.sort((a, b) => a[2] - b[2]); }
  for (let i = 0; i < nCars; i++) { const [k, s] = slots[i % slots.length], t = i % W.cars.length, K = W.cars[t], a = { id: i, type: t, len: K.len, wid: K.wid, mass: K.mass, temper: rnd(), tk: rnd() * 0.05, color: W.colors[Math.floor(rnd() * W.colors.length)], x: 0, y: 0, z: 0, a: 0, v: 0 }; start(a, W.paths[k], Math.min(W.paths[k].len - 8, s + (i / slots.length | 0) * 4)); cars.push(a); }
  for (let i = 0; i < nPeople; i++) { const w = W.walks[Math.floor(rnd() * W.walks.length)], t = i % W.kinds.length, p = { isPed: 1, id: i, type: t, kind: W.kinds[t], walk: w, s: rnd() * w.len, pi: 0, dir: rnd() < 0.5 ? 1 : -1, speed: 1 + rnd() * 0.6, lane: rnd() * 1.4 - 0.7, wait: 0, tall: 0.94 + rnd() * 0.12, x: 0, y: 0, z: 0.17, a: rnd() * 6, vx: 0, vy: 0, goT: 0, goK: 1 }; const q = loc(w, p.s, 0); p.x = q.x - q.hy * p.lane; p.y = q.y + q.hx * p.lane; p.body = { x: p.x, y: p.y, v: 0, t: 0, mix: 1, seed: rnd(), clip: "", gait: rnd() < 0.5 ? "walk" : "stroll", q: new Float32Array(B * 4), from: new Float32Array(B * 4), h: [0, 0, 0], fh: [0, 0, 0] }; for (let b = 0; b < B; b++) p.body.q[b * 4 + 3] = 1; people.push(p);
    const o = i * ROW * 4 + B * 12; for (let e = 0; e < 3; e++) { const c = [W.shirts, W.pants, W.hairs][e], h = c[Math.floor(rnd() * c.length)]; bones.set(h, o + e * 4); } }
  return { name: "tidy javascript", cars, people, piles, bones, step, pose: poseAll, place: placeAll, sift(e, f) { const F = []; for (let i = 0; i < 6; i++) F.push(f.subarray ? [...f.subarray(i * 4, i * 4 + 4)] : f.slice(i * 4, i * 4 + 4)); for (const m of piles) sift(m, e, F); }, sum() { let s = 0; for (const a of cars) s += a.x + a.y + a.a + a.v; for (const p of people) s += p.x + p.y + p.a; return s; }, dump: () => [...cars.flatMap(a => [a.x, a.y, a.z, a.a, a.v]), ...people.flatMap(p => [p.x, p.y, p.a])] };
};
if (typeof module !== "undefined") module.exports = THINK_TIDY;
