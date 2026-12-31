// parking lots with people in them. somebody walks out of the store, gets in, backs out and drives off. somebody else turns in off the street, parks, gets out and goes inside.
// before anybody walks out to a car we work out how it gets to the street, so nobody ever gets in one that can't leave. that's a list of spots to roll through, forward and back, that a
// real car could do: front wheels turn, back wheels follow. pulling in is the same thing figured out backwards from the empty stall. while they do it their mode is "lot".
// getting on and off the street is traffic.js, doors and climbing in are doors.js.
"use strict";
const PARK = window.PARK = (() => {
  const R = 100, N = R * 2, REAR = 0.28, ARC = 1.2, BIT = 0.3, WHEEL = [-0.6, -0.3, 0, 0.3, 0.6], PAVED = 1, GRASS = 5, HEAD = 24;      // how far they'll look for a street, then how the planning gets cut up
  const st = { left: 0, parked: 0, plans: 0, dud: 0, wish: 0, match: 0, miss: 0, ms: 0, quit: 0 };
  const carOK = r => r.c <= 6, joins = r => r.c >= 2 && r.c <= 6 && r.c !== 5 && !r.z && !r._wk;      // nobody pulls out onto a ramp, or into a work zone

  // ---------------------------------------------------------------- the lay of the land
  // everything that can't be driven through, the pavement, and how far every square meter is from a lane. a little at a time, it yields all over the place
  function* survey(v, into) {
    const X0 = Math.floor(v.x) - R, Y0 = Math.floor(v.y) - R, cost = new Uint8Array(N * N).fill(GRASS), box = [X0, Y0, X0 + N, Y0 + N], hash = new Map(), z = v.z || 0;
    const fill = (p, c) => {      // a shape, one row at a time
      let y0 = 1e9, y1 = -1e9; for (let i = 1; i < p.length; i += 2) { y0 = Math.min(y0, p[i]); y1 = Math.max(y1, p[i]); }
      for (let j = Math.max(0, Math.ceil(y0 - Y0 - 0.5)); j <= Math.min(N - 1, Math.floor(y1 - Y0 - 0.5)); j++) { const y = Y0 + j + 0.5, xs = []; for (let i = 0, n = p.length; i < n; i += 2) { const k = (i + 2) % n, a = p[i + 1], b = p[k + 1]; if (a > y !== b > y) xs.push(p[i] + (y - a) / (b - a) * (p[k] - p[i])); } xs.sort((a, b) => a - b); for (let q = 0; q + 1 < xs.length; q += 2) for (let i = Math.max(0, Math.ceil(xs[q] - X0 - 0.5)); i <= Math.min(N - 1, Math.floor(xs[q + 1] - X0 - 0.5)); i++) cost[j * N + i] = c; }
    };
    const box4 = (b, g) => { const u = b.hw + g, w = b.hl + g; return [[1, 1], [1, -1], [-1, -1], [-1, 1]].flatMap(([i, j]) => [b.x + b.c * u * i - b.s * w * j, b.y + b.s * u * i + b.c * w * j]); };
    const block = (b, thick) => { const e = { b, r: Math.hypot(b.hw, b.hl), h: 0 }; for (let i = Math.floor((b.x - e.r) / 8); i <= Math.floor((b.x + e.r) / 8); i++) for (let j = Math.floor((b.y - e.r) / 8); j <= Math.floor((b.y + e.r) / 8); j++) { const k = i * 7919 + j; let l = hash.get(k); if (!l) hash.set(k, l = []); l.push(e); } if (thick) fill(box4(b, 0.7), 0); };
    for (const a of query(...box, "areas")) if (a.k === "lot" || a.k === "pad") fill(a.p, PAVED); yield;
    const segs = query(...box, "segs"), lanes = [], roads = [];
    for (const s of segs) {
      const dx = s.bx - s.ax, dy = s.by - s.ay, L = Math.hypot(dx, dy); if (L < 0.1 || s.r.c > 8) continue; const u = dx / L, w = dy / L, high = Math.max(s.az || 0, s.bz || 0), h = s.r.w / 2, strip = [s.ax - w * h, s.ay + u * h, s.bx - w * h, s.by + u * h, s.bx + w * h, s.by - u * h, s.ax + w * h, s.ay - u * h];
      if (high > 0.5) { if (Math.min(s.az || 0, s.bz || 0) < 4) fill(strip, 0); continue; } fill(strip, PAVED); if (carOK(s.r)) roads.push(s);
      if (!joins(s.r) || s.r.w < 5) continue; const k = NPC.lanes(s.r), off = k[k.length - 1], busy = e => { const l = NPC.junction.get(NPC.key(...(e ? [s.bx, s.by] : [s.ax, s.ay]))) || []; return l.length > 1 && l.some(q => q.r !== s.r && carOK(q.r)) ? 11 : 0; }, m0 = busy(0), m1 = busy(1);
      for (const d of s.r.o ? [1] : [1, -1]) for (let t = m0; t <= L - m1; t += 1) lanes.push({ x: s.ax + u * t - w * d * off, y: s.ay + w * t + u * d * off, a: Math.atan2(u * d, -w * d), r: s.r, i: d > 0 ? s.i : s.i + 1, d, t: d > 0 ? t : L - t });
    }
    yield; const homes = query(...box, "buildings").filter(b => !b.gas && !b.thin); for (const b of homes) { fill(b.p, 0); for (let i = 0; i < b.p.length; i += 2) block({ x: b.p[i], y: b.p[i + 1], c: 1, s: 0, hw: 0.06, hl: 0.06 }); }
    yield; for (const e of BUMP.near(v.x, v.y, R)) if (!e.soft && e.z1 > z + 0.2 && e.z0 < z + 1.2) block(e, 1); yield;
    for (const o of cars) if (o !== v && !o.gone && !o.float && o.mode !== "lane" && (o.mode !== "lot" || v.lot && v.lot.tries && o.lot.v < 0.3) && Math.abs(o.x - v.x) < R && Math.abs(o.y - v.y) < R && Math.abs((o.z || 0) - z) < 2 && !(o === car && Math.hypot(o.vx, o.vy) > 1)) block(BUMP.carBox(o), 1);
    yield; for (let j = 1; j < N; j += 2) { for (let i = 1; i < N; i += 2) if (cost[j * N + i] === GRASS && inWater(X0 + i, Y0 + j)) for (const o of [0, -1, -N, -N - 1]) cost[j * N + i + o] = 0; if (j % 16 === 1) yield; }
    // the way there, backwards from every bit of lane. buckets instead of sorting, everything costs a whole number
    const far = new Uint16Array(N * N).fill(65535), at = new Map(), wave = []; for (const g of lanes) { const i = Math.floor(g.x - X0), j = Math.floor(g.y - Y0); if (i < 1 || j < 1 || i > N - 2 || j > N - 2) continue; const c = j * N + i; if (!cost[c]) continue; let l = at.get(c); if (!l) at.set(c, l = []); l.push(g); if (far[c]) { far[c] = 0; (wave[0] = wave[0] || []).push(c); } }
    const me = R * N + R; let done = 0; for (let d = 0; d < wave.length; d++) { const l = wave[d]; if (!l) continue; for (const c of l) { if (far[c] !== d) continue; const i = c % N, j = c / N | 0; if (i < 1 || j < 1 || i > N - 2 || j > N - 2) continue; for (const [o, k] of [[1, 5], [-1, 5], [N, 5], [-N, 5], [N + 1, 7], [N - 1, 7], [1 - N, 7], [-N - 1, 7]]) { const q = c + o; if (!cost[q]) continue; const e = d + k * cost[q]; if (e < far[q]) { far[q] = e; (wave[e] = wave[e] || []).push(q); } } if (++done % 700 === 0) yield; } wave[d] = null; if (d > far[me] + 60) break; }
    let start = 65535; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) start = Math.min(start, far[me + j * N + i]); if (start > 3500) return null;
    // would it fit? boxes are a hair big. something it's already that close to only counts if it gets closer
    const G = 0.13, B = { x: 0, y: 0, c: 0, s: 0, hw: v.wid / 2 + G, hl: v.len / 2 + G }, Rr = Math.hypot(B.hw, B.hl), set = (x, y, a) => { B.x = x; B.y = y; B.c = Math.cos(a); B.s = Math.sin(a); };
    set(v.x, v.y, v.a); for (const l of hash.values()) for (const e of l) if (Math.hypot(e.b.x - v.x, e.b.y - v.y) < e.r + Rr) { const h = BUMP.over(B, e.b); e.h = h ? h[2] : 0; }
    const near = homes.map(b => [b, b.bb[0] - 3, b.bb[1] - 3, b.bb[2] + 3, b.bb[3] + 3]);
    const free = (x, y, a) => {
      if (x < X0 + 4 || y < Y0 + 4 || x > X0 + N - 4 || y > Y0 + N - 4) return false; set(x, y, a);
      for (let i = Math.floor((x - Rr) / 8); i <= Math.floor((x + Rr) / 8); i++) for (let j = Math.floor((y - Rr) / 8); j <= Math.floor((y + Rr) / 8); j++) for (const e of hash.get(i * 7919 + j) || []) { const dx = e.b.x - x, dy = e.b.y - y, r = e.r + Rr; if (dx * dx + dy * dy > r * r) continue; const h = BUMP.over(B, e.b); if (h && h[2] > e.h + 0.0005) return false; }
      for (const [b, x0, y0, x1, y1] of near) if (x > x0 && y > y0 && x < x1 && y < y1) for (const [i, j] of BUMP.corners(B)) if (inPoly(i, j, b.p)) return false; return true;
    };
    const cell = (x, y) => Math.floor(y - Y0) * N + Math.floor(x - X0); return { free, roads, cost: (x, y) => cost[cell(x, y)] || GRASS, far: (x, y) => { const f = far[cell(x, y)]; return f === 65535 ? 9999 : f / 5; }, lanes: (x, y) => { const c = cell(x, y), l = []; for (const o of [0, 1, -1, N, -N]) if (at.has(c + o)) l.push(...at.get(c + o)); return l; } };
  }

  // ---------------------------------------------------------------- figuring it out
  function roll(len, x, y, a, w, d) { const h = a + d * Math.tan(w) / (len * 0.58), k = len * REAR, fx = Math.sin(a), fy = -Math.cos(a), gx = Math.sin(h), gy = -Math.cos(h); return [x - fx * k + (fx + gx) / 2 * d + gx * k, y - fy * k + (fy + gy) / 2 * d + gy * k, h]; }
  // the short way from here to a lane, pointed the right way. into: this is an empty stall and we want the way in, so everything's backwards
  function* think(v, into) {
    st.plans++; const M = yield* survey(v, into); if (!M) return null; const want = into ? -1 : 1, heap = [], seen = new Map();
    const push = n => { let i = heap.push(n) - 1; while (i) { const p = i - 1 >> 1; if (heap[p].f <= n.f) break; heap[i] = heap[p]; i = p; } heap[i] = n; }, pop = () => { const top = heap[0], n = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[c].f >= n.f) break; heap[i] = heap[c]; i = c; } heap[i] = n; } return top; };
    const key = (x, y, a, g) => ((Math.round(x * 1.25) & 1023) * 1024 + (Math.round(y * 1.25) & 1023)) * 64 + (Math.round(a / TAU * HEAD) % HEAD + HEAD) % HEAD * 2 + (g > 0 ? 1 : 0);
    push({ x: v.x, y: v.y, a: v.a, g: 0, w: 0, c: 0, f: 0, up: null }); let n = 0, end = null, goal = null;
    while (heap.length && n < 5000) {
      const q = pop(), k = key(q.x, q.y, q.a, q.g); if (seen.has(k)) continue; seen.set(k, 1); if (++n % 12 === 0) yield;
      if (q.g === want) { for (const g of M.lanes(q.x, q.y)) { const fx = Math.sin(g.a), fy = -Math.cos(g.a), dx = q.x - g.x, dy = q.y - g.y; if (Math.abs(dx * fx + dy * fy) > 0.6 || Math.abs(-dx * fy + dy * fx) > (into ? 0.7 : 0.8) || Math.abs(angDiff(g.a, q.a)) > (into ? 0.26 : 0.3)) continue; goal = g; break; } if (goal) { end = q; break; } }
      for (const g of [1, -1]) for (const w of WHEEL) {
        const m = roll(v.len, q.x, q.y, q.a, w, g * ARC / 2); if (!M.free(...m)) continue; const p = roll(v.len, ...m, w, g * ARC / 2); if (seen.has(key(p[0], p[1], p[2], g)) || !M.free(...p)) continue;
        const c = q.c + ARC * M.cost(p[0], p[1]) * (g === want ? 1 : 1.5) + (q.g && q.g !== g ? 3 : 0) + Math.abs(w - q.w) * 0.8 + Math.abs(w) * 0.25; push({ x: p[0], y: p[1], a: p[2], g, w, c, f: c + M.far(p[0], p[1]) * 1.35, up: q });
      }
    }
    if (!end) return null; const back = []; for (let q = end; q.up; q = q.up) back.push(q); back.reverse(); const P = { x: [v.x], y: [v.y], a: [v.a], g: [], w: [], goal, into: !!into };
    for (const q of back) { let p = [q.up.x, q.up.y, q.up.a]; for (let d = 0; d < ARC / BIT - 0.01; d++) { p = roll(v.len, ...p, q.w, q.g * BIT); P.x.push(p[0]); P.y.push(p[1]); P.a.push(p[2]); P.g.push(q.g); P.w.push(q.w); } }
    if (into) { for (const k of ["x", "y", "a", "g", "w"]) P[k].reverse(); P.g = P.g.map(g => -g); }
    // where it's on the street, where it stops to change direction, and how fast
    const L = P.n = P.g.length, on = (x, y) => M.roads.some(s => segDist2(x, y, s.ax, s.ay, s.bx, s.by) < (s.r.w / 2 + 0.2) ** 2), h = v.len / 2; P.road = P.x.map((x, i) => { const fx = Math.sin(P.a[i]) * h, fy = -Math.cos(P.a[i]) * h; return on(x, P.y[i]) || on(x + fx, P.y[i] + fy) || on(x - fx, P.y[i] - fy); }); yield;
    P.v = new Array(L + 1).fill(0); for (let i = 0; i <= L; i++) { const g = P.g[Math.min(i, L - 1)], turn = Math.max(Math.abs(P.w[Math.min(i, L - 1)]), Math.abs(P.w[Math.max(0, i - 1)])); P.v[i] = g < 0 ? 1.9 : (P.road[i] ? 4.6 : 4.2) - turn * 2.6; if (i && i < L && P.g[i] !== P.g[i - 1]) P.v[i] = 0; } if (into) P.v[L] = 0; for (let i = L - 1; i >= 0; i--) P.v[i] = Math.min(P.v[i], Math.sqrt(P.v[i + 1] ** 2 + 2 * 1.5 * BIT));
    // turning in across the other side of the street. out of a lot it's everything
    { const fx = Math.sin(goal.a), fy = -Math.cos(goal.a); P.cross = into ? !goal.r.o && P.x.some((x, i) => P.road[i] && (x - goal.x) * -fy + (P.y[i] - goal.y) * fx < -1.6) : true; } P.edge = into ? 0 : Math.max(0, P.road.indexOf(true) - 2); return P;
  }
  // one at a time, about a millisecond of it a step
  let job = null; const line = [];
  function ask(v, into, done) { line.push({ v, into, done }); }
  function ponder() {
    if (!job) { if (!(job = line.shift())) return; job.gen = think(job.v, job.into); } const t = performance.now(); let r; do r = job.gen.next(); while (!r.done && performance.now() - t < 0.7); st.ms = Math.max(st.ms, performance.now() - t);
    if (r.done) { const j = job; job = null; if (!r.value) st.dud++; j.done(r.value); }
  }

  // ---------------------------------------------------------------- driving it
  function go(v, P, spot) { Object.assign(v, { mode: "lot", lot: { P, s: 0, v: 0, tk: 0, room: 99, wait: 0.5, stuck: 0, spot: spot || null, fix: null, ok: false, held: 0, tries: 0 }, idle: 0, slick: 0, vx: 0, vy: 0, av: 0, wheel: v.wheel || 0 }); }
  // nobody coming? it goes by when we'd be in each spot on the street and when they would
  function clear(v, P, i0) {
    const g = P.goal, gx = Math.sin(g.a), gy = -Math.cos(g.a), T = v.lot, tight = T.held > 14 ? 0.4 : 1, m = Math.min(P.n, i0 + 40);
    for (const o of NPC.near(P.x[m], P.y[m], 62)) {
      if (o === v || o.isPed || o.parked || o.dead || Math.abs((o.z || 0) - (v.z || 0)) > 2) continue; const sp = Math.hypot(o.vx, o.vy); if (sp < 1) continue; const fx = o.vx / sp, fy = o.vy / sp; if (P.into && fx * gx + fy * gy > 0.7 && (o.x - v.x) * gx + (o.y - v.y) * gy < 0) continue;
      let t = 0.5; for (let i = i0; i <= P.n; i += 3) { t += 3 * BIT / Math.max(1.4, P.v[i]); if (!P.road[i]) { if (P.into && i > i0 + 12) break; continue; } const dx = P.x[i] - o.x, dy = P.y[i] - o.y, al = dx * fx + dy * fy; if (Math.abs(-dx * fy + dy * fx) > (o.wid + v.len) / 2 - 0.6 || al < -4) continue; if ((al - o.len) / sp < t + 2.6 * tight && (al + o.len + 2) / sp > t - 1.2 * tight) return false; }
    } return true;
  }
  // how far it can roll before it'd be in something. people too
  // two of them nose to nose: after a couple tries the one that got here last stops caring about the other
  function room(v, P, i, far) { if (v.lot.tries > 2) { const o = NPC.near(v.x, v.y, 9).filter(o => o.mode === "lot" && o.id < v.id); for (const q of o) q.hidden = 1; const r = room_(v, P, i, far); for (const q of o) q.hidden = 0; return r; } return room_(v, P, i, far); }
  function room_(v, P, i, far) { const hit = BUMP.scene(v, far, 0.11); for (let k = 2, d = BIT * 2; d <= far && i + k <= P.n; k += 2, d += BIT * 2) if (hit(P.x[i + k], P.y[i + k], P.a[i + k])) return d - BIT * 2; return 99; }
  // somebody's just standing there. they get the idea
  function shoo(v) { for (const p of NPC.near(v.x, v.y, v.len / 2 + 2)) if (p.isPed && p !== player && !p.down && !p.climb && !p.away && (p.walk || p.job === "shop")) { const d = Math.hypot(p.x - v.x, p.y - v.y) || 1; p.flee = 0.6; p.fx = (p.x - v.x) / d; p.fy = (p.y - v.y) / d; } }
  // one of them's coming in and the other's going out, and it's the same driveway. whoever isn't in it yet waits
  const same = (P, Q) => { for (let i = 0; i <= P.n; i += 5) for (let j = 0; j <= Q.n; j += 5) if (Math.abs(P.x[i] - Q.x[j]) < 2.4 && Math.abs(P.y[i] - Q.y[j]) < 2.4) return true; return false; };
  const coming = (v, P) => cars.some(o => o !== v && (o.into && Math.hypot(o.x - o.into.P.goal.x, o.y - o.into.P.goal.y) < 50 && same(P, o.into.P) || o.lot && o.lot.P.into && !o.lot.done && same(P, o.lot.P)));
  const going = P => cars.some(o => o.lot && !o.lot.P.into && (o.lot.s > 0.3 || o.lot.think) && same(P, o.lot.P));
  const drop = v => { const T = v.lot; if (T && T.spot && T.P.into) T.spot.used = false; v.lot = null; };
  function drive(v, dt) {
    const T = v.lot; if (!T || v.float || v.dead || v.burn || v.sinking || !v.driver) { drop(v); if (v.mode === "lot") v.mode = "free"; return; } const P = T.P;
    if (T.think) { still(v, dt); return; }
    if (T.done) { still(v, dt); if ((T.done -= dt) <= 0) out(v); return; }
    let i = Math.min(P.n - 1, Math.floor(T.s / BIT)); const g = P.g[i]; if (!P.into && T.s < 0.3 && T.wait <= 0 && T.tries < 1 && coming(v, P)) T.wait = 0.8; if (T.wait > 0) { T.wait -= dt; still(v, dt); v.wheel += clamp(P.w[i] - v.wheel, -dt * 2.4, dt * 2.4); v.brake = 1; return; }
    let top = Math.sqrt(lerp(P.v[i] ** 2, P.v[i + 1] ** 2, T.s / BIT - i)); if (top < 0.25) top = 0.25;
    // look both ways. then nobody changes their mind halfway out
    if (!T.ok && P.cross) { const d = P.edge * BIT - T.s; if (d < 5) { if ((T.look = (T.look || 0) - dt) < 0) { T.look = 0.15; if (d < 1.2 && clear(v, P, P.edge)) T.ok = true; } if (!T.ok) { top = Math.min(top, Math.sqrt(2 * 1.8 * Math.max(0, d - 0.05))); if (T.v < 0.1) T.held += dt; } } }
    if ((T.tk -= dt) < 0) { T.tk = 0.09; T.room = room(v, P, i, 1.8 + T.v * 1.5); T.from = T.s; } if (T.room < 90) top = Math.min(top, Math.sqrt(2 * 2.4 * Math.max(0, T.room - (T.s - T.from) - 0.45)));
    T.v = top < T.v ? Math.max(top, T.v - 5 * dt) : Math.min(top, T.v + 1.5 * dt); if (top < 0.03) T.v = 0;
    if (T.v < 0.05 && T.room < 1 && !(T.held && !T.ok && P.edge * BIT - T.s < 1)) { T.stuck += dt; if (T.stuck > 1.2 && !T.shoo) { T.shoo = 1; shoo(v); } if (T.stuck > 2.5 && !T.honk) { T.honk = 1; SFX.horn(v, 0.3); } if (T.stuck > 6) return again(v); } else if (T.v > 0.5) { T.stuck = T.honk = T.shoo = 0; }
    const was = i; T.s = Math.min(P.n * BIT, T.s + T.v * dt); i = Math.min(P.n - 1, Math.floor(T.s / BIT + 1e-6)); const u = clamp(T.s / BIT - i, 0, 1), e = T.fix ? (1 - clamp(T.s / 7, 0, 1)) ** 2 : 0; let x = lerp(P.x[i], P.x[i + 1], u), y = lerp(P.y[i], P.y[i + 1], u), a = lerp(P.a[i], P.a[i + 1], u); if (e) { x += T.fix[0] * e; y += T.fix[1] * e; a += T.fix[2] * e; }
    v.vx = (x - v.x) / dt; v.vy = (y - v.y) / dt; v.av = angDiff(a, v.a) / dt; v.x = x; v.y = y; v.a = a; v.wheel += clamp(P.w[i] - v.wheel, -dt * 1.8, dt * 1.8); v.brake = top < T.v + 0.02 && T.v < 1.2 || top <= 0.3; v.speedF = T.v * g; ground(v, dt);
    v.sig = P.road[Math.min(P.n, i + 26)] && !P.into || P.into && T.s < 14 ? T.way ??= sway(P) : 0; if (i !== was && P.g[i] !== P.g[was]) { T.wait = 0.45; T.v = 0; }
    if (T.s >= P.n * BIT - 0.001) { if (P.into) { T.done = 1.1; T.v = 0; still(v, dt); st.parked++; v.sig = 0; } else street(v); }
  }
  // which way the blinker goes: left or right of the way it was pointed at the edge of the street
  const sway = P => { const d = P.into ? angDiff(P.a[P.a.length - 1], P.a[0]) : angDiff(P.goal.a, P.a[P.edge]); return P.into ? P.cross ? -1 : 1 : Math.abs(d) < 0.3 ? 0 : Math.sign(d); };
  function ground(v, dt) { const k = Math.min(1, dt * 12); v.z += (groundAt(v.x, v.y, v.z || 0).z - v.z) * k; v.pitch *= 1 - k * 0.4; v.roll *= 1 - k * 0.4; v.nose = (v.nose || 0) * (1 - k * 0.4); v.bob = 0; }
  function still(v, dt) { v.vx = v.vy = v.av = 0; v.speedF = 0; v.lot.v = 0; ground(v, dt); }
  // on the street now, so it's regular traffic
  function street(v) { const g = v.lot.P.goal, t = g.t + (v.x - g.x) * Math.sin(g.a) - (v.y - g.y) * Math.cos(g.a); v.lot = null; v.temper ??= Math.random() * 0.8; v.sig = 0; v.parked = null; NPC.merge(v, g.r, g.i, g.d, Math.max(0, t - v.len * REAR)); st.left++; }
  // something's in the way that wasn't. work out another way, and if there isn't one get out and walk
  function again(v) {
    const T = v.lot; if (++T.tries > 9 || T.tries > 4 && NPC.hiddenSpot(v.x, v.y, 6)) { st.quit++; drop(v); v.mode = "free"; v.vx = v.vy = 0; if (NPC.hiddenSpot(v.x, v.y, 6)) v.gone = 1; else GAME.eject(v); return; }
    if (T.P.into && T.tries < 4) { T.stuck = 0; return; }      // almost there. give it a minute
    T.think = 1; T.stuck = 0; const tries = T.tries; if (T.spot && P_in(T)) T.spot.used = false; ask(v, false, P => { if (v.lot !== T) return; if (!P) { T.think = 0; T.stuck = -4; return; } go(v, P); v.lot.tries = tries; });
  }
  const P_in = T => T.P.into;

  // ---------------------------------------------------------------- leaving
  // they're in, the door's shut. the car's somebody's now
  function leave(v) { const P = v.plan; v.plan = null; v.driver = 1; v.idle = 0; if (!P) return; if (v.parked) v.parked.used = false; v.parked = null; go(v, P); v.lot.wait = rand(0.8, 2.2); }
  const busy = () => cars.reduce((s, c) => s + (c.mode === "lot" || c.plan || c.into ? 1 : 0), 0);
  const isOut = () => env.hour > 6 && env.hour < 22.5;
  let outT = 3, inT = 6, asking = 0;
  function sendOut() {
    for (const c of cars) if (c.plan && !people.some(p => p.v === c && p.job === "shop" && p.out)) c.plan = null;      // whoever was coming for it isn't anymore
    const l = cars.filter(c => c.parked && !c.parked.own && !c.plan && !c.driver && !c.dead && !c.keep && !c.away && !c.mission && !c.buggy && !c.spec.bike && !c.spec.rig && c !== car && !(c.noWay > performance.now()) && Math.hypot(c.x - camX, c.y - camY) < 95); if (!l.length) return; let v = null, e = null, far = 1e9; for (let i = 0; i < 5; i++) { const c = pick(l), o = NPC.errand(c), d = o ? Math.hypot(o.d[0] - c.x, o.d[1] - c.y) : 1e9; if (d < far) { far = d; v = c; e = o; } } if (!v) return;      // the closest to its door out of a few. it's a long walk otherwise
    asking++; ask(v, false, P => { asking--; if (!P) { v.noWay = performance.now() + 6e4; return; } if (v.parked && !v.driver && v !== car && cars.includes(v) && !v.dead && NPC.fetch(v, e)) v.plan = P; });
  }

  // ---------------------------------------------------------------- showing up
  // an empty stall by a store, and the way into it from the street. then we wait for the right car to come along
  let wish = null;
  function sendIn() {
    // stalls nobody painted a car in, plus the ones that have a car some days
    const l = []; for (const a of query(camX - 100, camY - 100, camX + 100, camY + 100, "areas")) if (a.k === "lot" && a.st) l.push(...a.st); for (const c of WORLD.near(camX, camY, 95)) for (const q of c.spots || []) if (!q.used && !q.own) l.push(q); if (!l.length) return;
    for (let n = 0; n < 24; n++) {
      const q = pick(l), d = Math.hypot(q.x - camX, q.y - camY); if (d > 95 || d < 9 && env.camMode < 2 || BRAWL.bare(q) || CROWBAR.bare(q) || AWFUL.bare(q) || Math.hypot(q.x - car.x, q.y - car.y) < 7) continue; const v = { type: "suv", spec: VEH.suv, x: q.x, y: q.y, z: 0, a: q.a, len: 4.9, wid: 2, vx: 0, vy: 0 };
      if (NPC.near(q.x, q.y, 6).some(o => !o.isPed && Math.hypot(o.x - q.x, o.y - q.y) < 2.2) || BUMP.hits(v, q.x, q.y, q.a) || wish) continue; const e = NPC.errand(v); if (!e) continue;
      asking++; ask(v, true, P => { asking--; if (P) { wish = { P, e, q, t: 45, looks: 0 }; st.wish++; } }); return;
    }
  }
  // anybody going by who'd fit, and is going to be in that lane at that spot
  function match(w) {
    const g = w.P.goal; for (const v of cars) {
      if (v.mode !== "lane" || !v.route || v.into || v.cop || v.call || v.wild || v.trip || v.pack || v.halt || v.way || v.away || v.keep || v.rig || v.mission || ["late", "max", "gta"].includes(v.nuts) || v.panic > 0 || v.spec.bike || v.spec.rig || v.len > 5.4 || v.wid > 2.15 || v.type === "cop" || v.type === "taxi" || v.flip || v.around) continue; const d = Math.hypot(v.x - g.x, v.y - g.y); if (d < 24 || d > 130) continue;
      const R = NPC.route(v), L = R.legs; let j = R.cur; while (j < L.length && !(L[j].r === g.r && L[j].i === g.i && L[j].d === g.d)) j++; if (j >= L.length || L[j].lane !== NPC.lanes(g.r).length - 1) continue; const to = L[j].start + g.t - R.s; if (to < 22 + v.v * 2 || to > 140) continue; return v;
    } return null;
  }
  // slow down for the driveway. traffic.js asks this for how fast
  function slow(v) { const g = v.into.P.goal, d = ahead(v, g); return d > 60 || d < -2 ? 99 : Math.sqrt(3.2 ** 2 + 2 * 1.5 * Math.max(0, d - 1)); }
  const ahead = (v, g) => (g.x - v.x) * Math.sin(g.a) - (g.y - v.y) * Math.cos(g.a);
  function arrive(v) {
    const w = v.into, g = w.P.goal, d = Math.hypot(v.x - g.x, v.y - g.y); if ((w.t -= 1 / 120) < 0 || v.mode !== "lane") return miss(v); if (d > 9) return; const f = ahead(v, g); if (f > 0.15) { v.sig = sway(w.P); return; }
    if (f < -1.5 || Math.abs(angDiff(g.a, v.a)) > 0.3 || d > 2 || v.v > 5.5) return miss(v); if (NPC.near(w.q.x, w.q.y, 8).some(o => o !== v && !o.isPed && Math.hypot(o.x - w.q.x, o.y - w.q.y) < 2.4)) return miss(v);      // somebody got it first
    const sp = v.v, P = w.P; v.into = null; go(v, P, w.spot); const T = v.lot; T.wait = 0; T.v = Math.min(sp, 4); T.e = w.e; T.fix = [v.x - P.x[0], v.y - P.y[0], angDiff(v.a, P.a[0])]; T.ok = !P.cross; if (P.cross && clear(v, P, 0)) T.ok = true;
  }
  function miss(v) { st.miss++; if (v.into) v.into.spot.used = false; v.into = null; }
  // parked. they get out and go in the store
  function out(v) {
    const T = v.lot; v.lot = null; v.mode = "free"; v.parked = T.spot; v.driver = 0; v.lamp = undefined; v.brake = 0; v.sig = 0; const p = v.who && !v.who.cop ? v.who : makePerson(v.x, v.y); v.who = null; Object.assign(p, { z: v.z, a: v.a, hidden: 0, flee: 0 }); NPC.visit(p, v, T.e); people.push(p); window.DOORS?.out(p, v, -1, 0.75); if (!window.DOORS) { p.x = v.x - Math.cos(v.a) * 1.6; p.y = v.y - Math.sin(v.a) * 1.6; }
  }

  function step(dt) {
    ponder(); if (env.frozen && (env.trafficMul ?? 1) === 0) return;
    if (wish) { if ((wish.t -= dt) < 0) wish = null; else if ((wish.looks -= dt) < 0) { wish.looks = 0.4; const v = match(wish); if (v && !going(wish.P)) { let s = null; for (const c of WORLD.near(wish.q.x, wish.q.y, 5)) for (const q of c.spots || []) if (Math.hypot(q.x - wish.q.x, q.y - wish.q.y) < 1) s = q; s = s || { x: wish.q.x, y: wish.q.y, a: wish.q.a }; s.used = true; st.match++; v.into = { ...wish, spot: s, t: 40 }; v.laneT = 0; wish = null; } } }
    const k = (env.trafficMul ?? 1) && isOut() ? 1 : 0; if (!k || asking || line.length) return;
    if ((outT -= dt) < 0) { outT = rand(4, 9); if (busy() < 5) sendOut(); } if ((inT -= dt) < 0) { inT = rand(4, 8); if (!wish && busy() < 5) sendIn(); }
  }
  hooks.step.push(step);
  return { drive, arrive, slow, leave, drop, ask, think, st, miss, get wish() { return wish; } };
})();
