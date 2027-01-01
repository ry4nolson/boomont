// trains. ryan: "it needs trains." one freight line, west edge of town to east, right through downtown and over the river.
// the map only has the real tracks in 119 broken pieces, because the city got squeezed. WAY sews the good ones together and that's the one with trains on it.
// where every train is only depends on NPC.clock, so friends in the same room get the same trains with nothing extra to send.
// a train doesn't stop for you, a bus or the law. it stops when it feels like it, on a crossing.
"use strict";
const TRAINS = (() => {
  // the line, west to east. it's on real track from pinchback to dowlen, by 11th, and from college all the way over the river. the rest is ours
  const WAY = [[-4300, 1130], [-3700, 1122], [-3230, 1122], [-3130, 1126], [-3050, 1112], [-2970, 1083], [-2890, 1058], [-2715, 1016], [-2540, 1003], [-2430, 1019], [-2338, 1038], [-2206, 1048], [-2110, 1042], [-1900, 1010], [-1699, 985], [-1570, 997], [-1395, 1000], [-1290, 1012], [-1245, 1040], [-1167, 1078], [-1100, 1093], [-978, 1096], [-843, 1099], [-700, 1105], [-600, 1118], [-400, 1150], [-300, 1174], [-192, 1204], [-119, 1207], [-20, 1197], [80, 1185], [170, 1155], [265, 1097], [329, 1042], [547, 848], [732, 689], [834, 595], [1015, 434], [1082, 375], [1180, 298], [1350, 190], [1500, 110], [1700, 60], [1900, 120], [2100, 280], [2300, 322], [2600, 330], [3000, 360], [3330, 378]];
  const STEP = 4, SPEED = 15, EVERY = 170, START = 430, WARN = 8.5, HALF = 1.55, TOP = 4.3;      // SPEED is about 34 mph. EVERY is seconds between trains, WARN is how long the arms are down before one shows up
  const DOOR = 40, BRIDGE = [928, 1070];      // how far in from the ends the tunnels are, and the river, in x
  // the other one, the short line that cuts the corner at 11th and washyursister. it's real, and so's the light (stupid.js). comes out of a hill down by NotOK and gets on the main line
  // where JOIN is, so past there it's just another train. LATE is how far behind the regular one it runs, in seconds. enough that they never meet, even when the regular one takes a break
  const SPUR = [[-1101, 1575], [-1101, 1505], [-1095, 1465], [-1078, 1428], [-1050, 1396], [-1026, 1372], [-975, 1320], [-930, 1262], [-885, 1187], [-846, 1137], [-800, 1108]], JOIN = -748, LATE = 145;
  const X = [], Y = []; let LEN = 0, N = 0, S0 = 0, SJ = 0, LS = 0;      // both lines are in one list. the short one starts at number N, S0 meters in. SJ is where it gets on, LS is how long it is
  // a soft curve through all of it, then a point every 4 meters
  const soften = WAY => {
    const n = WAY.length, Q = [WAY[0].map((v, k) => 2 * v - WAY[1][k]), ...WAY, WAY[n - 1].map((v, k) => 2 * v - WAY[n - 2][k])], P = [], mix = (a, b, ta, tb, u) => [0, 1].map(k => ((tb - u) * a[k] + (u - ta) * b[k]) / (tb - ta));
    for (let i = 1; i < n; i++) {
      const q = Q.slice(i - 1, i + 3), t = [0]; for (let k = 0; k < 3; k++) t.push(t[k] + Math.sqrt(Math.hypot(q[k + 1][0] - q[k][0], q[k + 1][1] - q[k][1]))); const m = Math.max(2, Math.floor(Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1])));
      for (let k = 0; k < m; k++) { const u = lerp(t[1], t[2], k / m), A = [0, 1, 2].map(j => mix(q[j], q[j + 1], t[j], t[j + 1], u)); P.push(mix(mix(A[0], A[1], t[0], t[2], u), mix(A[1], A[2], t[1], t[3], u), t[1], t[2], u)); }
    }
    P.push(WAY[n - 1]); let s = 0, next = 0; const from = X.length; for (let i = 0; i < P.length; i++) { const d = i ? Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) : 0; while (s + d >= next) { const t = d ? (next - s) / d : 0, a = P[i - 1] || P[0]; X.push(lerp(a[0], P[i][0], t)); Y.push(lerp(a[1], P[i][1], t)); next += STEP; } s += d; } return [(X.length - from - 1) * STEP, s];
  };
  LEN = soften(WAY)[0]; N = X.length; S0 = N * STEP;
  { let j = 0; while (X[j] < JOIN) j++; SJ = j * STEP; LS = soften([...SPUR, [X[j], Y[j]]])[1]; }
  // s meters down the line. it leaves the answer in one spot, so take what you need before asking again
  const _a = { x: 0, y: 0, hx: 0, hy: 0 };
  function at(s) { const i = s < S0 ? clamp(Math.floor(s / STEP), 0, N - 2) : clamp(Math.floor(s / STEP), N, X.length - 2), t = s / STEP - i, dx = X[i + 1] - X[i], dy = Y[i + 1] - Y[i], l = Math.hypot(dx, dy) || 1; _a.x = X[i] + dx * t; _a.y = Y[i] + dy * t; _a.hx = dx / l; _a.hy = dy / l; return _a; }
  // a train knows how far it's gone (d). s is where on the list that is. along goes the other way, and it's -1 if that train never goes there
  const spot = (T, d) => !T.sp ? d : d < LS ? S0 + d : SJ + d - LS, along = (T, s) => !T.sp ? s < S0 ? s : -1 : s >= S0 ? s - S0 : s >= SJ ? s - SJ + LS : -1, whole = T => T.sp ? LS + LEN - SJ : LEN;
  const rand0 = n => { let s = (Math.abs(n * 48271 + 409) % 2147483646) + 1; for (let i = 0; i < 4; i++) s = s * 16807 % 2147483647; return () => (s = s * 16807 % 2147483647) / 2147483647; };

  // ---------------------------------------------------------------- the tracks
  // before the map gets indexed. the pieces our line runs over come out, the ones beside it stay, and the interstate goes up and over
  function build(map) {
    const cells = new Map(), K = (i, j) => i * 4096 + j; for (let i = 0; i < X.length; i++) { const k = K(Math.floor(X[i] / 16), Math.floor(Y[i] / 16)); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(i); }
    const on = (x, y, r) => { const a = Math.floor(x / 16), b = Math.floor(y / 16); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const k of cells.get(K(i, j)) || []) if (Math.hypot(X[k] - x, Y[k] - y) < r) return true; return false; };
    const keep = []; for (const p of map.rails) { let run = null; for (let i = 0; i < p.length; i += 2) { const last = i + 2 >= p.length, n = last ? 1 : Math.max(1, Math.ceil(Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) / 8)); for (let k = 0; k < n; k++) { const x = last ? p[i] : lerp(p[i], p[i + 2], k / n), y = last ? p[i + 1] : lerp(p[i + 1], p[i + 3], k / n); if (on(x, y, 4.2)) run = null; else { if (!run) keep.push(run = []); if (k === 0 || run.length === 0 || k === n - 1) run.push(x, y); } } } }
    map.rails = keep.filter(p => p.length >= 4);
    for (const [a, b] of [[0, N - 1], [N, X.length - 1]]) for (let i = a; i < b; i += 40) { const p = []; for (let k = i; k <= Math.min(b, i + 40); k++) p.push(X[k], Y[k]); p.main = 1; map.rails.push(p); }
    lift(map);
  }
  // the interstate's only 1.4 meters up where the tracks go under it, and nobody's stopping i-10 for a train. so that stretch gets lifted and the ramps work themselves out
  function lift(map) {
    const out = []; for (const r of map.roads) {
      if (r.c || r.up || !cross(r)) { out.push(r); continue; } const s = cross(r), a = s - 34, b = s + 34, D = [0]; for (let i = 2; i < r.p.length; i += 2) D.push(D[D.length - 1] + Math.hypot(r.p[i] - r.p[i - 2], r.p[i + 1] - r.p[i - 1])); const L = D[D.length - 1], pt = u => { let i = 0; while (i < D.length - 2 && D[i + 1] < u) i++; const t = (u - D[i]) / (D[i + 1] - D[i]); return [Math.round(lerp(r.p[2 * i], r.p[2 * i + 2], t) * 10) / 10, Math.round(lerp(r.p[2 * i + 1], r.p[2 * i + 3], t) * 10) / 10]; };
      if (a < 5 || b > L - 5) { out.push(r); continue; } const cut = (u, v) => { const p = u <= 0 ? [r.p[0], r.p[1]] : pt(u); for (let i = 1; i < D.length; i++) if (D[i] > u + 0.5 && D[i] < v - 0.5) p.push(r.p[2 * i], r.p[2 * i + 1]); p.push(...(v >= L ? r.p.slice(-2) : pt(v))); return p; };
      out.push({ ...r, p: cut(0, a) }, { ...r, p: cut(a, b), up: 1 }, { ...r, p: cut(b, L) });
    } map.roads = out;
  }
  const cross = r => { let d = 0; for (let i = 0; i + 3 < r.p.length; i += 2) { const h = meet(r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3])[0], l = Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1]); if (h && h.x > -1400 && h.x < -1200) return d + h.t * l; d += l; } return 0; };
  // everywhere a line from a to b goes over the tracks
  let bins = null;
  function meet(ax, ay, bx, by) {
    if (!bins) { bins = new Map(); for (let i = 0; i + 1 < X.length; i++) if (i !== N - 1) for (const k of new Set([Math.floor(X[i] / 64) + "," + Math.floor(Y[i] / 64), Math.floor(X[i + 1] / 64) + "," + Math.floor(Y[i + 1] / 64)])) { if (!bins.has(k)) bins.set(k, []); bins.get(k).push(i); } }
    const out = [], seen = new Set(), ex = bx - ax, ey = by - ay; for (let i = Math.floor(Math.min(ax, bx) / 64); i <= Math.floor(Math.max(ax, bx) / 64); i++) for (let j = Math.floor(Math.min(ay, by) / 64); j <= Math.floor(Math.max(ay, by) / 64); j++) for (const k of bins.get(i + "," + j) || []) {
      if (seen.has(k)) continue; seen.add(k); const dx = X[k + 1] - X[k], dy = Y[k + 1] - Y[k], D = ex * dy - ey * dx; if (Math.abs(D) < 1e-9) continue; const t = ((X[k] - ax) * dy - (Y[k] - ay) * dx) / D, u = ((X[k] - ax) * ey - (Y[k] - ay) * ex) / D; if (t < 0 || t >= 1 || u < 0 || u >= 1) continue; out.push({ t, s: (k + u) * STEP, x: ax + ex * t, y: ay + ey * t });
    } return out;
  }

  // ---------------------------------------------------------------- the crossings
  // every street the line cuts at ground level. worked out once, the first time somebody asks
  let list = null; const byCell = new Map(), mlk = r => /martin luther king/i.test(MAP.names[r.n] || "");
  function crossings() {
    if (list) return list; if (typeof MAP === "undefined" || !MAP) return []; list = [];
    for (const r of MAP.roads) if (r.c <= 7) for (let i = 0; i + 3 < r.p.length; i += 2) for (const h of meet(r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3])) {
      if (r.z && lerp(r.z[i / 2], r.z[i / 2 + 1], h.t) > 0.5) continue; const q = at(h.s), rx = q.hx, ry = q.hy, l = Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1]) || 1, dx = (r.p[i + 2] - r.p[i]) / l, dy = (r.p[i + 3] - r.p[i + 1]) / l, c = { i: list.length, s: h.s, x: h.x, y: h.y, rx, ry, r, w: r.w, sin: Math.abs(dx * ry - dy * rx), dx, dy, sides: [], down: 0, u: 0 }; for (let k = 0; k < i; k += 2) c.u += Math.hypot(r.p[k + 2] - r.p[k], r.p[k + 3] - r.p[k + 1]); c.u += h.t * l;
      for (const d of r.o ? [1] : [1, -1]) {
        const ux = dx * d, uy = dy * d, far = (x, y) => Math.abs((x - c.x) * -ry + (y - c.y) * rx), e = r.w / 2, reach = r.o ? r.w - 0.3 : e - 0.2; let best = null;
        // back from the rails until the post and the end of the arm are both clear of a train. then it has to be somewhere that isn't the middle of another street
        for (let g = 3.4; g < 16; g += 0.4) { const mx = c.x - ux * g - uy * (e + 0.75), my = c.y - uy * g + ux * (e + 0.75), tx = mx + uy * reach, ty = my - ux * reach; if (far(mx, my) < 3.3 || far(tx, ty) < 2.7 || far(c.x - ux * g, c.y - uy * g) < 3) continue; if (!best) best = { g, x: mx, y: my, d, ux, uy, ax: uy, ay: -ux, post: 0, reach: reach + 0.6 }; if (g > best.g + 5) break; if (open(mx, my, r) && !buildingAt(mx, my)) { best = { g, x: mx, y: my, d, ux, uy, ax: uy, ay: -ux, post: 1, reach: reach + 0.6 }; break; } }
        if (best) c.sides.push(best);
        // 11th's got a concrete island on each side with another gate on it, so each arm only has to cover half. ax, ay is the way an arm points
        if (best && r.w > 13 && dumb(c)) { best.reach = e / 2 + 0.6; c.sides.push({ ...best, x: c.x - ux * best.g, y: c.y - uy * best.g, ax: -uy, ay: ux, post: 1, mid: 1, reach: e / 2 + 0.2 }); }
      }
      list.push(c); const k = cellKey(Math.floor(c.x / 64), Math.floor(c.y / 64)); if (!byCell.has(k)) byCell.set(k, []); byCell.get(k).push(c);
    }
    list.sort((a, b) => a.s - b.s); for (const c of list) c.dumb = dumb(c) ? 1 : 0; let last = -999; for (const c of list) { c.horn = c.r.c <= 4 && c.s - last > 220; if (c.horn) last = c.s; } return list;
  }
  const dumb = c => c.s >= S0 && /washington|11th/i.test(MAP.names[c.r.n] || "");      // the stupid light. see stupid.js
  const open = (x, y, r) => !query(x - 1, y - 1, x + 1, y + 1, "segs").some(s => s.r.c <= 7 && Math.min(s.az, s.bz) < 2 && segDist2(x, y, s.ax, s.ay, s.bx, s.by) < (s.r.w / 2 + 0.35) ** 2);
  const nearby = (x, y) => { crossings(); const i = Math.floor(x / 64), j = Math.floor(y / 64), out = []; for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) { const l = byCell.get(cellKey(a, b)); if (l) out.push(...l); } return out; };

  // ---------------------------------------------------------------- the trains
  // what's in one. two engines, a mess of cars, and a caboose. same number, same train
  const LONG = { tloco: 18.6, tbox: 15.4, ttank: 14.6, thop: 14.2, tflat: 17.4, tboose: 11 }, PAINTS = { tbox: [0x7a3b26, 0x6d3a2a, 0x8a5a2a, 0x2f4a63, 0x4a5a3a, 0x8f8b80], ttank: [0x1d1e20, 0x24262a, 0xb9b6ac, 0x1d1e20], thop: [0x74706a, 0x4a4c4e, 0x7c5a44, 0x8b8a84], tflat: [0x2d5f8a, 0x9a3a26, 0x3f6b4a, 0xb5782a, 0x7d7f82] }, LOCO = [0x7d1f1a, 0x1f3d5c, 0x2c4a33, 0xb4691f];
  const made = new Map();
  function train(n, sp = 0) {
    const id = sp ? n + 0.5 : n; if (made.has(id)) return made.get(id); const R = rand0(sp ? n * 2 + 90001 : n), cars = [], col = LOCO[Math.floor(R() * LOCO.length)], add = (k, c, back) => cars.push({ k, col: c, back, len: LONG[k] }); add("tloco", col, 0); if (!sp) add("tloco", col, 1); if (R() < 0.3) add("tloco", col, 0);
    for (let left = sp ? 4 + Math.floor(R() * 4) : 12 + Math.floor(R() * 6); left > 0;) { const k = ["tbox", "ttank", "thop", "tflat"][Math.floor(R() * 4)], m = Math.min(left, 1 + Math.floor(R() * 5)), one = R() < 0.5 && k !== "tbox" && k !== "tflat", c = PAINTS[k]; let q = c[Math.floor(R() * c.length)]; for (let i = 0; i < m; i++) { if (!one) q = c[Math.floor(R() * c.length)]; add(k, q, R() < 0.5 ? 1 : 0); } left -= m; } add("tboose", 0x9c2018, 0);
    let b = 0; for (const c of cars) { c.off = b + c.len / 2; b += c.len + 0.9; } const T = { n: id, sp, t0: n * EVERY + (sp ? LATE : 0), cars, len: b, x: [], stop: null }, spots = crossings().filter(c => c.s < S0 && c.r.c <= 4 && !mlk(c.r) && !/interstate|409/i.test(MAP.names[c.r.n] || ""));
    if (!sp && n % 3 === 1 && spots.length) { const c = spots[Math.floor(R() * spots.length)]; T.stop = { s: c.s + b * 0.5, wait: 14 + R() * 18, c }; }      // this one takes a break
    if (made.size > 40) made.clear(); made.set(id, T); return T;
  }
  const EASE = 26;                               // seconds to stop, and to get going again
  const called = new Set();                      // breaks that got called off. nobody loses a job because a train parked in the way
  // how far the front of train T has gone at time t
  function head(T, t) {
    if (T.parked) return T.parked;
    const u = t - T.t0, q = T.stop; if (!q || called.has(T.n)) return SPEED * u; const d = SPEED * EASE / 2, t0 = (q.s - d) / SPEED; if (u <= t0) return SPEED * u;
    const a = u - t0; if (a < EASE) return q.s - d + SPEED * a - SPEED * a * a / (2 * EASE); if (a < EASE + q.wait) return q.s; const b = a - EASE - q.wait; return b < EASE ? q.s + SPEED * b * b / (2 * EASE) : q.s + d + SPEED * (b - EASE);
  }
  // the one a job leaves stalled on a crossing (boudin.js). it's the only train there is till it's gone. s is how far down the line the front of it is
  let PK = null; const park = s => { PK = s ? { ...train(7), stop: null, parked: s } : null; shutAt = -1; };
  const now = () => NPC.clock + START, running = t => { if (PK) return [[PK, PK.parked]]; const out = [], n1 = Math.floor(t / EVERY); for (let n = n1; n > n1 - 7; n--) for (const sp of [0, 1]) { const T = train(n, sp), h = head(T, t); if (h - T.len < whole(T) - DOOR && h > DOOR - 5) out.push([T, h]); } return out; };
  // is that crossing closed? from a little before the front gets there till the caboose is by
  // the two at the stupid light come down whenever they feel like it, train or no train. that part goes by the clock like everything else, so friends get the same lies at the same time.
  // snap is stupid.js, when it sees somebody under one and can't help itself
  const FIB = 19; function lies(c, t) { const n = Math.floor(t / FIB), R = rand0(n * 2 + (/^w/i.test(MAP.names[c.r.n]) ? 1 : 0)), a = 1 + R() * 8; return R() < 0.62 && t - n * FIB > a && t - n * FIB < a + 3.5 + R() * 5; }
  let soon = false, shutAt = -1;      // soon: about half a minute before a train gets to the stupid light, till it's gone
  const shutNow = new Set();
  function shut(c) {
    const t = now(); if (t !== shutAt) { shutAt = t; shutNow.clear(); soon = false; const l = crossings(); if (PK) { for (const c of l) if (c.s < PK.parked + 5 && c.s > PK.parked - PK.len - 4) shutNow.add(c); return shutNow.has(c); } const n1 = Math.floor((t + WARN) / EVERY); for (let n = n1; n > n1 - 7; n--) for (const sp of [0, 1]) { const T = train(n, sp), a = head(T, t + WARN) + 5, b = head(T, t) - T.len - 4; if (a < DOOR || b > whole(T)) continue; for (const c of l) { const d = along(T, c.s); if (d >= 0 && d < a && d > b) shutNow.add(c); if (c.dumb && d >= 0 && d > b && d < a + SPEED * 20) soon = true; } } for (const c of l) if (c.dumb && (c.snap > t || lies(c, t))) shutNow.add(c); }
    return shutNow.has(c);
  }
  // every car close enough to matter, as a spot and a heading. the ends of a car follow the rails and the middle cuts the corner, like a real one
  const pool = [], got = [];
  function around(x, y, far) {
    got.length = 0; const t = now(); let m = 0; for (const [T, h] of running(t)) {
      const v = (head(T, t + 0.05) - h) / 0.05; for (let i = 0; i < T.cars.length; i++) {
        const c = T.cars[i], s = h - c.off; if (s < DOOR - c.len / 2 - 1 || s > whole(T) - DOOR + c.len / 2 + 1) continue; let q = at(spot(T, s)); if (Math.abs(q.x - x) > far || Math.abs(q.y - y) > far) continue;
        q = at(spot(T, s + c.len * 0.34)); const ax = q.x, ay = q.y; q = at(spot(T, s - c.len * 0.34)); const dx = ax - q.x, dy = ay - q.y, l = Math.hypot(dx, dy) || 1, o = pool[m] || (pool[m] = { q: {} }); m++; o.x = (ax + q.x) / 2; o.y = (ay + q.y) / 2; o.hx = dx / l; o.hy = dy / l; o.v = v; o.c = c; o.T = T; o.i = i; o.s = s; got.push(o);
      }
    } return got;
  }

  // ---------------------------------------------------------------- traffic
  // where a car's path goes over the tracks, for traffic.js. line is where the front bumper stops, end is where the back one's clear
  function marks(P) {
    const n = P.X.length, out = []; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { x0 = Math.min(x0, P.X[i]); x1 = Math.max(x1, P.X[i]); y0 = Math.min(y0, P.Y[i]); y1 = Math.max(y1, P.Y[i]); }
    for (const c of crossings()) { if (c.x < x0 - 12 || c.x > x1 + 12 || c.y < y0 - 12 || c.y > y1 + 12) continue; for (let i = 0; i + 1 < n; i++) {
      const u = (P.X[i] - c.x) * c.dx + (P.Y[i] - c.y) * c.dy, v = (P.X[i + 1] - c.x) * c.dx + (P.Y[i + 1] - c.y) * c.dy; if (u < 0 === v < 0 || P.Z[i] > 0.6) continue; const t = u / (u - v), x = lerp(P.X[i], P.X[i + 1], t), y = lerp(P.Y[i], P.Y[i + 1], t); if (Math.hypot(x - c.x, y - c.y) > c.w / 2 + 2) continue;
      const s = lerp(P.S[i], P.S[i + 1], t), d = v > u ? 1 : -1, q = c.sides.find(q => q.d === d) || c.sides[0], g = q ? q.g : 5; out.push({ c, dumb: c.dumb ? g + 1 : 0, line: s - g - 1, end: s + Math.min(g, 3.2 / Math.max(0.3, c.sin) + c.w * 0.3) }); break;
    } } return out.sort((a, b) => a.line - b.line);
  }
  // people stand there too
  // is a train the reason you're sitting there? stopped, looking at it, no more than a few cars back, and the way you're headed (path, from the gps) goes over it.
  // the job clock holds still for this, so it has to quit the second the arms go up or you turn around
  // it says which crossing, or false
  function stuck(v, path) {
    if (!path || !path.length || Math.hypot(v.vx, v.vy) > 1.5) return false; const fx = Math.sin(v.a), fy = -Math.cos(v.a);
    for (const c of nearby(v.x, v.y)) {
      const dx = c.x - v.x, dy = c.y - v.y, d = Math.hypot(dx, dy); if (d > 45 || Math.abs(dx * -c.ry + dy * c.rx) < 1.7 || dx * fx + dy * fy < d * 0.4 || !shut(c)) continue;
      let x = v.x, y = v.y, far = 0; for (let i = path.length > 1 ? 1 : 0; i < path.length && far < 60; i++) { const [px, py] = path[i]; if (segDist2(c.x, c.y, x, y, px, py) < 25) return c; far += Math.hypot(px - x, py - y); x = px; y = py; }
    } return false;
  }
  function waits(a, fx, fy) { for (const c of nearby(a.x, a.y)) { const dx = a.x - c.x, dy = a.y - c.y, d = dx * -c.ry + dy * c.rx, g = fx * -c.ry + fy * c.rx; if (Math.abs(d) > 5.5 || Math.abs(d) < 2.7 || d * g > -0.1 || Math.abs(dx * c.rx + dy * c.ry) > c.w / 2 / Math.max(0.35, c.sin) + 7) continue; if (shut(c)) return true; } return false; }

  // ---------------------------------------------------------------- it wins
  const busy = () => typeof MISSIONS !== "undefined" && MISSIONS.cur || typeof NET !== "undefined" && NET.friends.length;
  const DROP = 0.4; let was = -1, told = -99, griped = -1; const flying = [];      // DROP is how long the stupid ones take to come down. the regular ones take 2 seconds, like they should
  function step(dt) {
    const t = now(), jump = Math.abs(t - was) > 0.6; was = t; for (const c of crossings()) if (c.dumb) { const d = c.down; c.down = clamp(d + (shut(c) ? dt / DROP : -dt / 1.6), 0, 1); if (jump) continue; if (d < 0.8 && c.down >= 0.8) for (const f of slams) f(c); }
    if (jump) return;      // the clock just got set to match a friend's. nobody gets hit by a train that wasn't there a second ago
    // a break only happens if nobody's working and nobody else is watching
    for (const [T, h] of running(t)) if (T.stop && !called.has(T.n) && h < T.stop.s - SPEED * EASE / 2 && h > T.stop.s - SPEED * EASE / 2 - SPEED && busy()) called.add(T.n);
    // parked across the street you're on? the councilman's going to want to say something
    if (t > griped) { griped = t + 1; for (const [T, h] of running(t)) if (T.stop && Math.abs(h - T.stop.s) < 0.5 && Math.hypot(T.stop.c.x - car.x, T.stop.c.y - car.y) < 60) { const r = nearestRoad(car.x, car.y, 12); if (r && r.s.r.n === T.stop.c.r.n) CORKY.post("train"); } }
    for (const o of around(car.x, car.y, 330)) {
      const B = { x: o.x, y: o.y, c: -o.hy, s: o.hx, hw: HALF, hl: o.c.len / 2 }, vx = o.hx * o.v, vy = o.hy * o.v, moving = o.v > 0.4;
      for (const e of NPC.near(o.x, o.y, o.c.len / 2 + 4)) {
        if (e.gone || e.hidden || e.aboard || e.away || (e.z || 0) > TOP - 0.6) continue;
        if (e.isPed) {
          if (e.down) continue; const h = BUMP.round(e.x, e.y, 0.34, B); if (!h) continue; e.x += h[0] * h[2]; e.y += h[1] * h[2]; const n = vx * h[0] + vy * h[1]; if (moving && n > 2) { GAME.ram(e, { x: o.x, y: o.y, z: 0, a: Math.atan2(o.hx, -o.hy), vx, vy, len: o.c.len, wid: HALF * 2, ht: TOP }, 400); if (e === player) say("the train won. it always does."); } continue;
        }
        const A = BUMP.carBox(e), h = BUMP.over(B, A); if (!h) continue; const [nx, ny, deep, hx, hy] = h; e.x += nx * deep; e.y += ny * deep; const rx = e.vx - vx, ry = e.vy - vy, vn = rx * nx + ry * ny; if (vn > -0.3) continue;
        if (e.mode === "lane" || e.mode === "lot") { if (e.lot) PARK.drop(e); e.mode = "free"; e.idle = 0; e.stuck = 0; } e.slick = Math.max(e.slick || 0, 1.4); e.vx -= nx * vn * 1.3; e.vy -= ny * vn * 1.3; const tx = -ny, ty = nx, vt = rx * tx + ry * ty, drag = clamp(vt, vn * 0.5, -vn * 0.5); e.vx -= tx * drag; e.vy -= ty * drag; e.av = clamp((e.av || 0) + ((hx - e.x) * ny - (hy - e.y) * nx) * vn * 0.12, -5, 5);
        const hit = -vn, nose = moving && nx * o.hx + ny * o.hy > 0.7; if (nose) { const k = Math.sign((e.x - o.x) * -o.hy + (e.y - o.y) * o.hx) || 1; e.vx += -o.hy * k * 4; e.vy += o.hx * k * 4; e.vz = Math.max(e.vz || 0, hit * 0.22); } if (hit > 2) { SFX.crash(hx, hy, hit * (nose ? 2 : 1)); GAME.hurtCar(e, hit * hit * (nose ? 0.85 : 0.3), null, hx, hy); if (e === car && nose && hit > 6) say("the train won. it always does."); }
      }
    }
    // through the arms. they're a board
    for (const c of nearby(car.x, car.y)) if (c.down > (c.dumb ? 0.8 : 0.6)) for (const q of c.sides) {
      if (!q.post || q.broke > t || q.p && q.p.hit) continue; const B = arm(q), { x, y } = B;
      for (const e of NPC.near(x, y, q.reach / 2 + 4)) { if (e.isPed || e.half || (e.z || 0) > 1 || Math.hypot(e.vx, e.vy) < (c.dumb && e !== car ? 6 : 1.5) || !BUMP.over(BUMP.carBox(e), B)) continue; q.broke = t + (c.dumb ? 12 : 60); const p = { k: "tarm", x: q.x + q.ax * 0.2, y: q.y + q.ay * 0.2, z: 0.9, a: Math.atan2(q.ay, q.ax), col: 0xffffff, s: q.reach / 6 }; BUMP.knock({ o: p, x, y, c: q.ax, s: q.ay, hw: 0.9, hl: 0.08, ht: 0.2, k: "tarm", at: [] }, e.vx, e.vy); flying.push([p, t + 40]); SFX.slap(x, y, Math.hypot(e.vx, e.vy)); break; }
    }
    while (flying.length && flying[0][1] < t) flying.shift();
  }
  const slams = [];      // who wants to know when a stupid one lands
  const arm = q => { const m = q.reach / 2 + 0.3; return { x: q.x + q.ax * m, y: q.y + q.ay * m, c: q.ax, s: q.ay, hw: q.reach / 2, hl: 0.08 }; };
  const say = s => { if (now() - told < 20) return; told = now(); HUD.toast(s, 3); };
  hooks.step.push(step);

  // ---------------------------------------------------------------- what to draw
  const out = []; let last = 0;
  function show(x, y) {
    out.length = 0; const t = now(), dt = clamp(t - last, 0, 1); last = t;
    for (const o of around(x, y, 420)) { const q = o.q; q.k = o.c.k; q.x = o.x; q.y = o.y; q.z = 0.08; q.a = Math.atan2(o.hx, -o.hy) + (o.c.back ? Math.PI : 0); q.col = o.c.col; q.pr = Math.sin(o.s * 0.11 + o.i) * 0.006 * Math.min(1, o.v / 8); out.push(q); }
    for (const c of crossings()) { if (Math.abs(c.x - x) > 260 || Math.abs(c.y - y) > 260) { if (!c.dumb) c.down = shut(c) ? 1 : 0; continue; } if (!c.dumb) c.down = clamp(c.down + (shut(c) ? dt / 2.2 : -dt / 2.8), 0, 1); for (const q of c.sides) { if (!q.post || q.broke > t || q.p && q.p.hit) continue; const g = q.arm || (q.arm = { k: "tarm", x: q.x + q.ax * 0.2, y: q.y + q.ay * 0.2, z: 1.02, a: Math.atan2(q.ay, q.ax), col: 0xffffff, s: q.reach / 6 }); g.pr = (1 - c.down * c.down * (3 - 2 * c.down)) * 1.45; out.push(g); } }
    for (const [p] of flying) out.push(p); return out;
  }
  // lights: the front of the train, and the red ones that take turns
  hooks.frame.push((dt, night) => {
    const t = now(), odd = Math.floor(t * 1.9) % 2; for (const o of got) if (!o.i) {
      const x = o.x + o.hx * 9.2, y = o.y + o.hy * 9.2; R3.aim(x, y, 3.05, 2.4 + night * 1.6, 7, 6.4, 5, o.hx, o.hy, 0); for (const k of [-0.95, 0.95]) R3.aim(x - o.hy * k, y + o.hx * k, 1.5, 1.3 + night, 5, 4.6, 3.6, o.hx, o.hy, 0); if (night > 0.02) R3.light(x + o.hx * 17, y + o.hy * 17, 24, 2.4 * night, 2.2 * night, 1.7 * night);
      if (Math.random() < dt * 14) R3.puff({ x: o.x + o.hx * -1, y: o.y + o.hy * -1, z: 4.7, vx: o.hx * o.v * 0.6 + rand(-0.3, 0.3), vy: o.hy * o.v * 0.6 + rand(-0.3, 0.3), vz: 2.6, life: 1.7, size: 0.5, grow: 1.5, r: 0.12, g: 0.12, b: 0.12, a: 0.3, drag: 0.8 });
    }
    for (const c of nearby(camX, camY)) if (c.down > 0.02 && (shut(c) || c.down > 0.1)) for (const q of c.sides) { if (!q.post || q.p && q.p.hit) continue; const k = odd ? 0.42 : -0.42, x = q.x + q.uy * k, y = q.y - q.ux * k; for (const f of [1, -1]) R3.aim(x - q.ux * 0.2 * f, y - q.uy * 0.2 * f, 2.62, 1.5, 7, 0.4, 0.3, -q.ux * f, -q.uy * f, 0, 0.12); if (night > 0.02) R3.light(x, y, 9, 1.6 * night, 0.1 * night, 0.08 * night); }
    noise(t);
  });

  // ---------------------------------------------------------------- what you hear
  // made up on the spot like everything else in audio.js. a horn's five notes at once, long long short long, before every crossing that matters
  let S = null, ding = 0; const CHORD = [311, 370, 415, 494, 622];
  function noise(t) {
    const A = SFX.kit; if (!A) return; const { ac, fx } = A, w = A.now(); let best = null, bd = 460, front = null; for (const o of got) { const d = Math.hypot(o.x - car.x, o.y - car.y); if (d < bd) { bd = d; best = o; } if (!o.i && (!front || d < front[1])) front = [o, d]; }
    if (!S) { if (!best) return; const out = () => { const g = ac.createGain(), p = ac.createStereoPanner(); g.gain.value = 0; g.connect(p).connect(fx); return { g, p }; }; S = { roll: out(), horn: out() }; const n = ac.createBufferSource(), f = ac.createBiquadFilter(), l = ac.createBiquadFilter(); n.buffer = A.noise; n.loop = true; f.type = "lowpass"; f.frequency.value = 240; n.connect(f).connect(S.roll.g); n.start(); const o = ac.createOscillator(), og = ac.createGain(); o.type = "sawtooth"; o.frequency.value = 38; og.gain.value = 0.22; o.connect(og).connect(f); o.start(); l.type = "lowpass"; l.frequency.value = 2300; l.connect(S.horn.g); for (const h of CHORD) { const q = ac.createOscillator(), a = ac.createGain(); q.type = "sawtooth"; q.frequency.value = h * (1 + rand(-0.004, 0.004)); a.gain.value = 0.2; q.connect(a).connect(l); q.start(); } }
    const set = (p, v, k = 0.08) => p.setTargetAtTime(v, w, k), run = best ? clamp(best.v / SPEED, 0.12, 1) : 0; set(S.roll.g.gain, best ? 0.85 * run / (1 + (bd / 30) ** 1.5) : 0, 0.15); if (best) set(S.roll.p.pan, A.at(best.x, best.y).p);
    let blow = 0; if (front && front[0].v > 6) { const h = front[0].s + front[0].c.off; for (const c of list) { if (!c.horn) continue; const w = along(front[0].T, c.s), e = w < 0 ? 99 : (w - h) / SPEED; if (e < 13.5 && e > 10.6 || e < 9.6 && e > 6.8 || e < 5.8 && e > 4.9 || e < 3.9 && e > -0.4) blow = 1; } } set(S.horn.g.gain, front ? blow * 0.55 / (1 + (front[1] / 75) ** 1.4) : 0, 0.05); if (front) set(S.horn.p.pan, A.at(front[0].x, front[0].y).p);
    if (t > ding) { const c = nearby(car.x, car.y).filter(shut).sort((a, b) => Math.hypot(a.x - car.x, a.y - car.y) - Math.hypot(b.x - car.x, b.y - car.y))[0]; if (c) { ding = t + 0.36; A.play(c.x, c.y, 16, (o, t) => { A.tone(o, t, 0.5, "sine", 1180, 1175, 0.16); A.tone(o, t, 0.3, "sine", 2870, 2860, 0.07); }); } }
  }

  // ---------------------------------------------------------------- what they look like
  const P = PART_(), code = (r, g, b) => Math.round(r * 31) * 1024 + Math.round(g * 31) * 32 + Math.round(b * 31), C = (r, g, b) => 100 + code(r, g, b), DARK = C(0.09, 0.09, 0.1), STEEL = C(0.36, 0.35, 0.34), RUST = C(0.34, 0.2, 0.13), CREAM = C(0.93, 0.9, 0.8), RED = C(0.72, 0.08, 0.06), GRIME = C(0.2, 0.17, 0.15);
  function PART_() { return typeof PART === "undefined" ? {} : PART; }      // the map checks load this with no models
  const wheels = (m, z, L = 1.9) => { for (const k of [-L / 2, L / 2]) { for (const x of [-0.74, 0.74]) m.cyl(x, 0.55, z + k, 0.47, 0.14, "x", STEEL, 12); m.cyl(0, 0.55, z + k, 0.09, 1.5, "x", DARK, 6); } for (const x of [-0.95, 0.95]) { m.box(x, 0.45, z, 0.14, 0.34, L + 0.9, DARK); m.box(x, 0.35, z, 0.16, 0.5, 0.5, DARK); } m.box(0, 0.7, z, 1.7, 0.25, 0.6, DARK); };
  const hook = (m, l) => { for (const k of [-1, 1]) m.box(0, 0.78, k * (l / 2 + 0.1), 0.28, 0.26, 0.75, DARK); };
  // letters down both sides. letters() only does fronts, so it gets written on a front and turned
  const side = (m, str, z, y, h, x, t) => { for (const k of [-1, 1]) { const q = new Mesh3(); letters(q, str, -z, y, k * x, h, t); for (let i = 0; i < q.p.length; i += 3) m.p.push(q.p[i + 2], q.p[i + 1], -q.p[i]); m.a.push(...q.a); } };
  const ladder = (m, x, z, y0, y1) => { for (const k of [-0.22, 0.22]) m.box(x, y0, z + k, 0.05, y1 - y0, 0.05, STEEL); for (let y = y0 + 0.2; y < y1; y += 0.36) m.box(x, y, z, 0.05, 0.05, 0.44, STEEL); };
  const BUILD = {
    tloco(m) {
      const L = 17.6; hook(m, L); wheels(m, -5.9, 3); wheels(m, 5.9, 3); m.box(0, 1.15, 0, 2.95, 0.28, L, DARK); m.box(0, 0.42, 0, 2.3, 0.75, 5, DARK, 0.92); m.box(0, 1.43, 2.55, 1.86, 2.35, 11.6, P.paint); m.box(0, 3.78, 2.55, 1.6, 0.2, 11.2, DARK);
      m.box(0, 1.43, -4.75, 2.9, 2.75, 2.7, P.paint); m.box(0, 4.18, -4.75, 2.96, 0.14, 2.95, DARK, 0.86); m.box(0, 1.43, -7.15, 1.75, 1.35, 2.1, P.paint, 0.94); m.box(0, 1.55, -8.24, 1.72, 0.22, 0.05, CREAM); m.box(0, 2.3, -8.2, 0.5, 0.3, 0.14, DARK); for (const x of [-0.11, 0.11]) m.cyl(x, 2.45, -8.3, 0.09, 0.06, "z", P.head, 8);
      for (const x of [-0.72, 0.72]) { m.box(x, 2.95, -6.12, 0.85, 0.72, 0.05, P.glass); m.box(x * 1.32, 1.42, -8.72, 0.2, 0.2, 0.1, P.head); } for (const k of [-1, 1]) { m.box(k * 1.455, 2.95, -4.85, 0.04, 0.72, 1.7, P.glass); m.box(k * 1.45, 1.75, 0, 0.03, 0.2, 0.2, CREAM); }
      m.box(0, 3.05, -6.16, 0.34, 0.3, 0.1, DARK); for (const x of [-0.1, 0.1]) m.cyl(x, 3.2, -6.22, 0.09, 0.05, "z", P.head, 8);
      for (const k of [-1, 1]) { m.box(k * 0.945, 1.5, 2.55, 0.03, 0.26, 11.5, CREAM); for (const [z, l] of [[7, 2], [4.4, 1.5], [-1.2, 1.6]]) for (let i = 0; i < 5; i++) m.box(k * 0.94, 2.25 + i * 0.26, z, 0.04, 0.14, l, DARK); m.box(k * 1.42, 2.3, 2.4, 0.045, 0.045, 11.7, CREAM); for (let z = -3.2; z < 8.4; z += 1.93) m.box(k * 1.42, 1.43, z, 0.045, 0.9, 0.045, CREAM); m.box(k * 1.38, 2.3, -7.4, 0.045, 0.045, 2.5, CREAM); for (const z of [-8.6, -7.4]) m.box(k * 1.38, 1.43, z, 0.045, 0.9, 0.045, CREAM); for (const z of [-8.35, 8.35]) for (let i = 0; i < 3; i++) m.box(k * 1.3, 0.35 + i * 0.32, z, 0.35, 0.05, 0.45, STEEL); }
      for (const z of [7.2, 5.6, 4]) m.cyl(0, 4.02, z, 0.62, 0.14, "y", STEEL, 14); m.box(0, 3.95, 1.1, 0.5, 0.35, 0.9, DARK); m.box(0, 3.95, -1.4, 1.2, 0.25, 1.1, STEEL); for (const x of [-0.2, 0, 0.2]) m.cyl(x, 4.45, -4.4, 0.07, 0.55, "z", STEEL, 6, 0.12);
      m.quad([-1.4, 0.28, -8.95], [1.4, 0.28, -8.95], [1.4, 1.2, -8.8], [-1.4, 1.2, -8.8], CREAM, [0, 0.8, 0]); m.quad([-1.4, 0.28, 8.9], [1.4, 0.28, 8.9], [1.4, 1.2, 8.8], [-1.4, 1.2, 8.8], CREAM, [0, 0.8, 0]); side(m, "409", -4.75, 1.72, 0.85, 1.48, CREAM); side(m, "LATE AS USUAL", 2.6, 2.72, 0.62, 0.99, CREAM);
    },
    tbox(m) {
      const L = 14.6; hook(m, L); wheels(m, -5.2); wheels(m, 5.2); m.box(0, 0.88, 0, 2.6, 0.24, L, DARK); m.box(0, 1.1, 0, 2.86, 3, L, P.paint); m.quad([-1.45, 4.1, -L / 2], [-1.45, 4.1, L / 2], [0, 4.34, L / 2], [0, 4.34, -L / 2], GRIME, [0, 0, 0]); m.quad([1.45, 4.1, -L / 2], [1.45, 4.1, L / 2], [0, 4.34, L / 2], [0, 4.34, -L / 2], GRIME, [0, 0, 0]); for (const k of [-1, 1]) m.tri([-1.43, 4.1, k * L / 2], [1.43 * 1, 4.1, k * L / 2], [0, 4.34, k * L / 2], P.paint).tri([1.43, 4.1, k * L / 2], [-1.43, 4.1, k * L / 2], [0, 4.34, k * L / 2], P.paint);
      for (const k of [-1, 1]) { for (let i = 0; i < 13; i++) { const z = -7 + i * 14 / 12; if (Math.abs(z) > 1.4) m.box(k * 1.45, 1.1, z, 0.07, 2.98, 0.11, P.paint); } m.box(k * 1.47, 1.2, 0, 0.08, 2.75, 2.5, P.paint); for (const z of [-0.7, 0, 0.7]) m.box(k * 1.52, 1.25, z, 0.04, 2.6, 0.05, GRIME); for (const y of [1.14, 3.95]) m.box(k * 1.5, y, 0.9, 0.09, 0.09, 4.9, DARK); ladder(m, k * 1.5, -6.9, 1, 3.9); m.box(k * 1.45, 1.1, 0, 0.05, 0.3, L, GRIME); }
      side(m, "NO RUSH", -4.3, 2.75, 0.72, 1.52, CREAM); side(m, "LINES", -4.3, 1.8, 0.6, 1.52, CREAM); side(m, "409", 5, 3.05, 0.45, 1.52, CREAM); side(m, "DO NOT HUMP", 4.4, 1.75, 0.3, 1.52, CREAM);
    },
    ttank(m) {
      const L = 13.6; hook(m, L); wheels(m, -4.9); wheels(m, 4.9); m.box(0, 0.95, 0, 0.9, 0.3, L, DARK); for (const k of [-1, 1]) m.box(0, 0.95, k * 6.5, 2.8, 0.18, 0.7, DARK); m.cyl(0, 2.62, 0, 1.42, 12, "z", P.paint, 18); for (const k of [-1, 1]) m.cyl(0, 2.62, k * 6.25, k > 0 ? 1.42 : 0.7, 0.5, "z", P.paint, 18, k > 0 ? 0.7 : 1.42);
      for (const z of [-5.2, 5.2]) m.cyl(0, 2.62, z, 1.45, 0.14, "z", DARK, 18); m.cyl(0, 4.2, 0, 0.42, 0.5, "y", P.paint, 12); m.cyl(0, 4.48, 0, 0.46, 0.06, "y", DARK, 12); for (const k of [-1, 1]) { m.box(k * 0.75, 4.02, 0, 0.36, 0.05, 2.4, STEEL); m.box(k * 0.92, 4.75, 0, 0.04, 0.04, 2.4, STEEL); for (const z of [-1.2, 0, 1.2]) m.box(k * 0.92, 4.02, z, 0.04, 0.75, 0.04, STEEL); ladder(m, k * 1.47, 0, 0.9, 4); }
      side(m, "MOSTLY WATER", 0.0001 - 3.4, 2.45, 0.42, 1.46, CREAM); side(m, "ITS FINE", 3.6, 2.42, 0.5, 1.46, CREAM);
    },
    thop(m) {
      const L = 13.4; hook(m, L); wheels(m, -5); wheels(m, 5); m.box(0, 0.9, 0, 0.7, 0.3, L, DARK); const T = L / 2 - 0.1, S = (z, y0, w0) => [[-w0, y0, z], [w0, y0, z], [1.42, 1.9, z], [1.42, 3.75, z], [-1.42, 3.75, z], [-1.42, 1.9, z]]; m.loft([S(-T, 1.9, 1.42), S(-3.6, 0.85, 0.7), S(-1.2, 1.35, 0.9), S(0, 1.6, 1), S(1.2, 1.35, 0.9), S(3.6, 0.85, 0.7), S(T, 1.9, 1.42)], P.paint);
      for (const k of [-1, 1]) { m.box(k * 1.45, 3.62, 0, 0.14, 0.18, L - 0.2, P.paint); for (let i = 0; i < 10; i++) m.box(k * 1.45, 1.75, -6 + i * 12 / 9, 0.1, 1.9, 0.12, P.paint); ladder(m, k * 1.5, -6.5, 1, 3.7); }
      m.loft([[-6.4, 0.1, 3.78], [-4.6, 1.15, 4.05], [-2.4, 0.85, 3.9], [0, 1.2, 4.2], [2.3, 0.9, 3.9], [4.5, 1.15, 4.1], [6.4, 0.1, 3.78]].map(([z, w, y]) => [[-1.38, 3.55, z], [-w * 0.6, y, z], [w * 0.5, y - 0.05, z], [1.38, 3.55, z]]), C(0.16, 0.15, 0.15)); side(m, "ROCKS N STUFF", 0, 2.55, 0.5, 1.51, CREAM);
    },
    tflat(m) {
      const L = 16.6; hook(m, L); wheels(m, -6.1); wheels(m, 6.1); m.box(0, 0.92, 0, 2.7, 0.32, L, DARK); const T2 = C(0.74, 0.71, 0.62); for (const [z, t] of [[-4.12, P.paint], [4.12, T2]]) { m.box(0, 1.24, z, 2.5, 2.75, 7.9, t); for (const k of [-1, 1]) { for (let i = 0; i < 17; i++) m.box(k * 1.255, 1.4, z - 3.6 + i * 0.45, 0.05, 2.4, 0.2, t); for (const e of [-3.9, 3.9]) m.box(k * 1.2, 1.24, z + e, 0.16, 2.78, 0.14, GRIME); } m.box(0, 3.98, z, 2.4, 0.03, 7.7, GRIME); }
      side(m, "SLOW FREIGHT", -4.12, 2.35, 0.62, 1.3, CREAM); side(m, "LOST CARGO", 4.12, 2.35, 0.62, 1.3, C(0.2, 0.3, 0.45));
    },
    tboose(m) {
      const L = 10.2; hook(m, L); wheels(m, -3.4, 1.6); wheels(m, 3.4, 1.6); m.box(0, 0.95, 0, 2.8, 0.25, L, DARK); m.box(0, 1.2, 0, 2.6, 2.4, 7.6, P.paint); m.box(0, 3.6, 0, 2.95, 0.12, L - 0.1, DARK, 0.92); m.box(0, 3.7, -0.8, 2.3, 0.95, 2.4, P.paint); m.box(0, 4.63, -0.8, 2.6, 0.1, 2.8, DARK, 0.92); for (const k of [-1, 1]) { for (const z of [-2.6, 2.4]) m.box(k * 1.305, 2.2, z, 0.04, 0.75, 0.9, P.glass); m.box(k * 1.155, 3.9, -0.8, 0.04, 0.5, 1.6, P.glass); m.box(0, 1.25, k * 3.82, 0.8, 2, 0.05, DARK); for (const x of [-1.3, 1.3]) m.box(x, 1.2, k * 5, 0.06, 2.4, 0.06, CREAM); m.box(0, 2.05, k * 5, 2.6, 0.05, 0.05, CREAM); for (const x of [-1.15, 1.15]) m.cyl(x, 3.35, k * 5.08, 0.1, 0.08, "z", P.tail, 8); }
      m.cyl(0.7, 4.2, 2.4, 0.09, 1.1, "y", DARK, 8); m.box(0, 1.3, 5.06, 1.9, 0.62, 0.05, CREAM); letters(m, "THE END", 0, 1.4, 5.1, 0.4, RED); side(m, "409", 0, 1.35, 0.6, 1.33, CREAM);
    },
    // the post with the lights. the arm's its own thing, it moves
    tgate(m) {
      m.box(0, 0, 0, 0.6, 0.18, 0.6, C(0.6, 0.58, 0.54)); m.cyl(0, 1.95, 0, 0.075, 3.9, "y", C(0.72, 0.73, 0.74), 8); m.box(0, 0.7, 0.12, 0.42, 0.75, 0.4, C(0.72, 0.73, 0.74)); m.box(0, 2.58, 0, 1.0, 0.07, 0.07, DARK); for (const k of [-0.42, 0.42]) { m.cyl(k, 2.62, 0, 0.27, 0.05, "z", DARK, 14); for (const e of [-1, 1]) m.cyl(k, 2.62, e * 0.07, 0.13, 0.1, "z", C(0.4, 0.03, 0.03), 10); }
      for (const e of [-1, 1]) for (const d of [-1, 1]) { const a = d * 0.72, c = Math.cos(a), s = Math.sin(a), z = e * (0.1 + (d > 0 ? 0.02 : 0)), q = (u, v) => [u * c - v * s, 3.45 + u * s + v * c, z]; m.quad(q(-0.62, -0.11), q(0.62, -0.11), q(0.62, 0.11), q(-0.62, 0.11), CREAM, [0, 3.45, 0]); m.quad(q(-0.56, -0.03), q(0.56, -0.03), q(0.56, 0.03), q(-0.56, 0.03), DARK, [0, 3.45, 0]); }
      m.box(0, 2.0, -0.09, 0.62, 0.3, 0.02, CREAM); letters(m, "LOOK UP", 0, 2.07, -0.11, 0.13, DARK);
    },
    tarm(m) { for (let i = 0; i < 9; i++) m.box(0.33 + i * 0.66, -0.055, 0, 0.66, 0.11, 0.05, i % 2 ? CREAM : RED); m.box(-0.45, -0.14, 0, 0.7, 0.3, 0.16, DARK); m.cyl(0, 0, 0, 0.14, 0.24, "z", STEEL, 10); for (const x of [2.2, 4, 5.8]) m.cyl(x, 0.1, 0, 0.045, 0.09, "y", RED, 6); },
    tstop(m) { m.box(0, 0, 0, 0.07, 2.5, 0.07, STEEL); m.box(0, 1.5, -0.06, 0.66, 1.0, 0.03, CREAM); [["STOP", 2.28, 0.17], ["HERE", 2.07, 0.15], ["ON RED", 1.88, 0.12], ["OR DON'T", 1.6, 0.085]].forEach(([s, y, h]) => letters(m, s, 0, y, -0.085, h, DARK)); m.box(0, 1.71, -0.085, 0.4, 0.035, 0.01, DARK); },
    thill(m) { for (const x of [-1.5, 1.5]) m.box(x, 0, 0, 0.14, 1.4, 0.14, P.wood); m.box(0, 1, 0, 4, 1.35, 0.1, C(0.1, 0.33, 0.2)); letters(m, "LOOK A HILL", 0, 1.75, -0.07, 0.36, CREAM); letters(m, "IT IS NOT REAL", 0, 1.2, -0.07, 0.26, CREAM); },
  };
  Object.assign(window.YARD_BUILD || {}, BUILD);
  // the posts, a block at a time
  const mine = (c, x, y) => Math.floor(x / 250) === c.i && Math.floor(y / 250) === c.j;
  function place(c, prop) {
    for (const x of crossings()) for (const q of x.sides) if (q.post && mine(c, q.x, q.y)) { prop("tgate", q.x, q.y, q.mid ? 0.17 : 0, Math.atan2(-q.ux, q.uy), 0xffffff); q.p = c.props[c.props.length - 1]; if (x.dumb) { const g = q.mid ? 6.4 : 1.7; prop("tstop", q.x - q.ux * g, q.y - q.uy * g, q.mid ? 0.17 : 0, Math.atan2(-q.ux, q.uy), 0xffffff); } }
    for (const [s, k] of [[DOOR + 9, 1], [LEN - DOOR - 9, -1], [S0 + DOOR + 9, 1]]) { const q = at(s), x = q.x - q.hy * 7, y = q.y + q.hx * 7; if (mine(c, x, y)) prop("thill", x, y, 0, Math.atan2(q.hx * k, -q.hy * k), 0xffffff); }
  }

  // ---------------------------------------------------------------- the parts that don't move
  // ties, rails, the boards in the street, the river bridge and both ends of the line
  function raise(c, { bucket, solid, tw }) {
    const i0 = X.findIndex((x, i) => mine(c, x, Y[i])); if (i0 < 0 && !X.some((x, i) => Math.abs(x - c.i * 250 - 125) < 190 && Math.abs(Y[i] - c.j * 250 - 125) < 190)) return; const b = bucket("kit"), UP = [0, 1, 0], pt = (q, o, y) => [q.x - q.hy * o, y, q.y + q.hx * o, 0.125, 0.875], cp = q => ({ ...q });
    for (let i = 0; i + 1 < X.length; i++) {
      if (i === N - 1 || !mine(c, X[i], Y[i])) continue; const s = i * STEP, A = cp(at(s + 1e-6)), Z = cp(at(s + STEP - 1e-6)), p = i && i !== N ? cp(at(s - 1e-6)) : A, n = i + 2 < X.length && i !== N - 2 ? cp(at(s + STEP + 1e-6)) : Z, soft = (a, b) => { const x = a.hx + b.hx, y = a.hy + b.hy, l = Math.hypot(x, y); return { x: a.x, y: a.y, hx: x / l, hy: y / l }; }, a = soft(A, p), z = soft(Z, n);
      for (let k = 0; k < 6; k++) { const q = cp(at(s + (k + 0.5) * STEP / 6)), w = 0.12, L = 1.28, g = 0.8 + ((i * 6 + k) * 37 % 11) / 28, B = (o, d, y) => { const v = pt(q, o, y); return [v[0] + q.hx * d, v[1], v[2] + q.hy * d, v[3], v[4]]; }, col = [0.25 * g, 0.19 * g, 0.14 * g]; b.quad(B(-L, -w, 0.098), B(L, -w, 0.098), B(L, w, 0.098), B(-L, w, 0.098), UP, col); }
      for (const o of [-0.72, 0.72]) { b.quad(pt(a, o - 0.045, 0.165), pt(a, o + 0.045, 0.165), pt(z, o + 0.045, 0.165), pt(z, o - 0.045, 0.165), UP, [0.62, 0.6, 0.58]); for (const e of [-1, 1]) b.quad(pt(a, o + e * 0.045, 0.165), pt(z, o + e * 0.045, 0.165), pt(z, o + e * 0.07, 0.05), pt(a, o + e * 0.07, 0.05), [-a.hy * e, 0.2, a.hx * e], [0.3, 0.17, 0.11]); }
    }
    for (const x of crossings()) if (mine(c, x.x, x.y)) {
      const n = Math.max(2, Math.round((x.w / x.sin + 1) / 1.8)), l = (x.w / x.sin + 1) / n; for (let k = 0; k < n; k++) for (const [o0, o1] of [[-1.55, -0.81], [-0.63, 0.63], [0.81, 1.55]]) { const s = x.s + (k - n / 2) * l, a = cp(at(s + 0.02)), z = cp(at(s + l - 0.02)), g = 0.24 + (k * 5 % 3) * 0.025; b.quad(pt(a, o0, 0.148), pt(a, o1, 0.148), pt(z, o1, 0.148), pt(z, o0, 0.148), UP, [g, g, g * 0.97]); }
      for (const q of x.sides) { if (q.mid) { island(b, x, q); continue; } const w = x.r.o ? x.w / 2 : 0.1, R = (g, v) => [x.x - q.ux * g - q.uy * v, 0.14, x.y - q.uy * g + q.ux * v, 0.125, 0.875], W = [0.8, 0.79, 0.74]; b.quad(R(q.g + 0.75, -w), R(q.g + 0.75, x.w / 2 - 0.15), R(q.g + 1.2, x.w / 2 - 0.15), R(q.g + 1.2, -w), UP, W); if (x.r.c <= 4 && x.sin > 0.6) { const v = x.r.o ? 0 : x.w / 4, g = q.g + 9; for (const k of [-1, 1]) b.quad(R(g - 1.5, v - k * 0.95), R(g - 1.5, v - k * 0.65), R(g + 1.5, v + k * 0.95), R(g + 1.5, v + k * 0.65), UP, W); } }
    }
    bridge(c, b, solid); for (const e of [0, 1, 2]) hill(c, e, bucket, solid, tw);
  }
  // the island on 11th. the end by the rails is cut at the same angle they are, the edges got painted yellow once, and nobody's ever pulled the weeds
  function island(b, x, q) {
    const P = (g, v, y) => [x.x - q.ux * g - q.uy * v, y, x.y - q.uy * g + q.ux * v, 0.125, 0.875], f = v => { let g = 2; while (g < 14) { const p = P(g, v, 0); if (Math.abs((p[0] - x.x) * -x.ry + (p[2] - x.y) * x.rx) > 2.5) break; g += 0.1; } return g; }, W = 0.62, H = 0.27, far = q.g + 7.5, a = f(-W), z = f(W), C0 = [0.6, 0.57, 0.5], YEL = [0.72, 0.55, 0.12], up = [0, 1, 0], n = [q.uy, 0, -q.ux];
    b.quad(P(a, -W, H), P(z, W, H), P(far, W, H), P(far, -W, H), up, C0); for (const [v, g, s] of [[-W, a, 1], [W, z, -1]]) { b.quad(P(g, v, 0.1), P(far, v, 0.1), P(far, v, H), P(g, v, H), n.map(k => k * s), YEL); b.quad(P(g, v, H + 0.004), P(far, v, H + 0.004), P(far, v + s * 0.1, H + 0.004), P(g, v + s * 0.1, H + 0.004), up, YEL); }
    b.quad(P(a, -W, 0.1), P(z, W, 0.1), P(z, W, H), P(a, -W, H), [q.ux, 0, q.uy], C0); b.quad(P(far, -W, 0.1), P(far, W, 0.1), P(far, W, H), P(far, -W, H), [-q.ux, 0, -q.uy], C0);
    const R = rand0(Math.round(q.y)); for (let i = 0; i < 90; i++) { const g = q.g + 0.7 + R() * R() * 5.6, v = (R() - 0.5) * 0.95, h = 0.2 + R() * 0.45, t = R() * TAU, l = (R() - 0.5) * 0.3, m = (R() - 0.5) * 0.3, w = 0.02 + R() * 0.02, k = R(), c = [0.3 + k * 0.16, 0.22 + k * 0.12, 0.1 + k * 0.04]; b.quad(P(g - Math.cos(t) * w, v - Math.sin(t) * w, H), P(g + Math.cos(t) * w, v + Math.sin(t) * w, H), P(g + l + 0.006, v + m, H + h), P(g + l, v + m, H + h), up, c); }
  }
  function bridge(c, b, solid) {
    let s0 = 0, s1 = 0; for (let i = 0; i < N; i++) { if (!s0 && X[i] > BRIDGE[0] && X[i] < BRIDGE[1] && i * STEP > 5000) s0 = i * STEP; if (X[i] < BRIDGE[1]) s1 = i * STEP; } const n = Math.round((s1 - s0) / 8.5), l = (s1 - s0) / n, W = 2.75, H = 7.2, col = [0.21, 0.23, 0.23], low = 0.5;
    for (let k = 0; k <= n; k++) {
      const a = { ...at(s0 + k * l) }, z = { ...at(s0 + (k + 1) * l) }; if (!mine(c, a.x, a.y)) continue; const { limb } = CROWBAR.shaper(b, (u, v) => ({ x: u, y: v }), [1, 0], [0, 1]), at3 = (q, o, y) => [q.x - q.hy * o, y, q.y + q.hx * o], end = k === 0 || k === n, bar = (p, q, r) => limb(p, q, r, r, col, 4);
      for (const o of [-W, W]) { if (!end) bar(at3(a, o, 0), at3(a, o, H), 0.15); if (k < n) { const tall = k === 0 ? [low, H] : k === n - 1 ? [H, low] : null; bar(at3(a, o, low), at3(z, o, low), 0.24); if (tall) bar(at3(a, o, tall[0]), at3(z, o, tall[1]), 0.24); else { bar(at3(a, o, H), at3(z, o, H), 0.24); bar(k % 2 ? at3(a, o, low) : at3(a, o, H), k % 2 ? at3(z, o, H) : at3(z, o, low), 0.13); } const m = at3(a, o, 0), q = at3(z, o, 0); solid((m[0] + q[0]) / 2, (m[2] + q[2]) / 2, l / 2, 0.2, Math.atan2(z.y - a.y, z.x - a.x), 0, 1.2); } }
      if (!end) { bar(at3(a, -W, H), at3(a, W, H), 0.17); if (k === 1 || k === n - 1) bar(at3(a, -W, H - 1.1), at3(a, W, H - 1.1), 0.14); } if (k < n && k > 0 && k < n - 1) { bar(at3(a, -W, H), at3(z, W, H), 0.07); bar(at3(a, W, H), at3(z, -W, H), 0.07); }
      if (k < n) for (let j = 0; j < 3; j++) { const p = { ...at(s0 + (k + j / 3) * l) }, q = { ...at(s0 + (k + (j + 1) / 3) * l) }, f = (q, o) => [q.x - q.hy * o, 0.085, q.y + q.hx * o, 0.125, 0.875]; b.quad(f(p, -W), f(p, W), f(q, W), f(q, -W), [0, 1, 0], [0.16, 0.15, 0.14]); }
    }
  }
  // the end of the line. boomont's flat as a table, so somebody had to build a hill to put the tunnel in
  function hill(c, e, bucket, solid, tw) {
    const q = { ...at(e > 1 ? S0 + DOOR : e ? LEN - DOOR : DOOR) }, k = e === 1 ? 1 : -1, ux = q.hx * k, uy = q.hy * k; if (!mine(c, q.x, q.y)) return; const P = (u, v) => [q.x + ux * u - uy * v, q.y + uy * u + ux * v], sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, H = (u, v) => 10.5 * sm((27 - Math.abs(v)) / 21) * sm((64 - u) / 34), [gw, gt] = tw.lawn, g = bucket("lawn"), kit = bucket("kit"), V = (u, v) => { const [x, y] = P(u, v); return [x, H(u, v), y, x / gw, -y / gt]; }, N = (u, v) => { const a = (H(u + 0.5, v) - H(u - 0.5, v)), b = (H(u, v + 0.5) - H(u, v - 0.5)), n = [-(a * ux - b * uy), 1, -(a * uy + b * ux)], l = Math.hypot(...n); return n.map(t => t / l); };
    for (let i = 0; i < 16; i++) for (let j = -9; j < 9; j++) { const a = i * 4, d = j * 3; g.quad(V(a, d), V(a + 4, d), V(a + 4, d + 3), V(a, d + 3), N(a + 2, d + 1.5), [0.8, 0.9, 0.62], [N(a, d), N(a + 4, d), N(a + 4, d + 3), N(a, d + 3)]); }
    const out = [-ux, 0, -uy], F = (v, y, d = 0) => { const [x, z] = P(d, v); return [x, y, z, 0.125, 0.875]; }, GRAY = [0.62, 0.6, 0.55]; for (let j = -9; j < 9; j++) { const a = j * 3, d = a + 3; for (const [v0, v1] of a >= -3 && a < 3 ? a < 0 ? [[a, -2.5]] : [[2.5, d]] : [[a, d]]) kit.quad(F(v0, 0), F(v1, 0), F(v1, H(0, v1) + 0.5), F(v0, H(0, v0) + 0.5), out, GRAY); kit.quad(F(a, H(0, a) + 0.5), F(d, H(0, d) + 0.5), F(d, H(0, d) + 0.5, 0.6), F(a, H(0, a) + 0.5, 0.6), [0, 1, 0], [0.74, 0.72, 0.67]); }
    kit.quad(F(-2.5, 5.8), F(2.5, 5.8), F(2.5, 11), F(-2.5, 11), out, GRAY); kit.quad(F(-2.5, 0, 0.5), F(2.5, 0, 0.5), F(2.5, 5.8, 0.5), F(-2.5, 5.8, 0.5), out, [0.01, 0.01, 0.012]); for (const [v, w] of [[-2.9, 0.4], [2.9, 0.4]]) kit.quad(F(v - w, 0, -0.12), F(v + w, 0, -0.12), F(v + w, 6.4, -0.12), F(v - w, 6.4, -0.12), out, [0.78, 0.76, 0.7]); kit.quad(F(-3.3, 5.8, -0.12), F(3.3, 5.8, -0.12), F(3.3, 6.5, -0.12), F(-3.3, 6.5, -0.12), out, [0.78, 0.76, 0.7]);
    const m = P(27, 0); solid(m[0], m[1], 26, 19, Math.atan2(uy, ux), 0, 9);
  }
  // is this spot on the tracks, or close enough to get clipped?
  function onLine(x, y, pad) { for (const { p } of query(x - pad, y - pad, x + pad, y + pad, "rails")) for (let i = 0; i + 3 < p.length; i += 2) if (segDist2(x, y, p[i], p[i + 1], p[i + 2], p[i + 3]) < (pad + (p.main ? 2.2 : 1.6)) ** 2) return true; return false; }
  // the main line only. r is measured from the middle of the tracks
  function over(x, y, r) { for (const { p } of query(x - r, y - r, x + r, y + r, "rails")) if (p.main) for (let i = 0; i + 3 < p.length; i += 2) if (segDist2(x, y, p[i], p[i + 1], p[i + 2], p[i + 3]) < r * r) return true; return false; }
  // a power pole d meters down a street scoots over if that's where the tracks are
  function beside(r, d) { for (const c of crossings()) if (c.r === r && Math.abs(d - c.u) < 6 / c.sin) return Math.max(1, c.u + (d < c.u ? -6 : 6) / c.sin); return d; }
  // whatever else ended up where a train goes: a street lamp, a hydrant, a tree
  function clean(c) { const off = q => (q.z || 0) < TOP && over(q.x, q.y, 3); for (const q of c.props) if (off(q) && q.k !== "powerpole") { q.off = 1; if (/lamp/.test(q.k)) c.lamps = c.lamps.filter(l => Math.hypot(l.x - q.x, l.y - q.y) > 2.6); } c.props = c.props.filter(q => !q.off); c.trees = c.trees.filter(q => !over(q.x, q.y, 4)); }
  // for the maps: every train as a line
  function lines() { const t = now(); return running(t).map(([T, h]) => { const p = []; for (let s = Math.min(h, whole(T)); s > Math.max(0, h - T.len); s -= 24) { const q = at(spot(T, s)); p.push(q.x, q.y); } const q = at(spot(T, Math.max(0, h - T.len))); p.push(q.x, q.y); return p; }).filter(p => p.length > 3); }
  return { get soon() { if (list) shut(list[0]); return soon; }, KINDS: Object.keys(BUILD), build, crossings, shut, park, stuck, marks, waits, over, beside, clean, step, show, place, raise, onLine, lines, around, at, train, head, along, spot, whole, arm, slams, running, now, nearby, get len() { return LEN; }, get spur() { return [S0, LS, SJ]; }, SPEED, EVERY };
})();
