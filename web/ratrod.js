// ryan's car, all of it from numbers like the rest (cars.js is the toolbox). it's off his own photos and a tape measure's worth of real sizes:
// 2.4 m between the axles, 1.75 wide, 245s up front and 275s out back. z is minus at the nose, the front axle is at -1.425 and the rear at .975.
// the front half is an engine in a cage, the back half is a body. to move something, find its number.
// `dash` near the bottom is the inside.
"use strict";
const RATROD = (() => {
  const { Car, cab, crv, sm, mix, span } = CARS, P = PART, BED = 13, ORANGE = 14, GRATE = 15;
  const hex = h => { const k = s => Math.round(Math.sqrt(Math.pow((h >> s & 255) / 255, 2.2)) * 31); return 100 + k(16) * 1024 + k(8) * 32 + k(0); };
  const C = { cloth: hex(0x2b2b2a), seal: hex(0x131313), dark: hex(0x171717), rim: hex(0x232323), alu: hex(0x8f9294), cast: hex(0x62605c), rib: hex(0x877b6d), rust: hex(0x6b3a22), red: hex(0xa3161b), hose: hex(0x2149d6), cream: hex(0xd9cfae), yellow: hex(0xd8b020), fins: hex(0x2c2e30), steel: hex(0x6d7072), lens: hex(0x4a4645), amber: P.amber };
  const F = { z: -1.425, r: 0.314, x: 0.735, w: 0.245 }, R = { z: 0.975, r: 0.325, x: 0.755, w: 0.275 };      // axles and tires
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };

  // ---------------------------------------------------------------- the body, from the doors back
  // one skin that starts at the front of the door, runs down the side and wraps around to the middle of the tail. a is how far along it you are, 0 to 1.
  // each stop: [x, z] seen from above, how low it hangs, how high the shoulder is, then how much it's door, fender and tail
  const STOPS = [
    [0.822, -0.585, 0.150, 0.800, 1, 0, 0], [0.834, -0.30, 0.148, 0.822, 1, 0, 0], [0.838, 0.00, 0.148, 0.842, 1, 0, 0], [0.838, 0.30, 0.148, 0.862, 1, 0, 0], [0.848, 0.55, 0.150, 0.880, 1, 0, 0], [0.866, 0.78, 0.26, 0.898, 0.6, 0.4, 0],
    [0.877, 1.00, 0.45, 0.910, 0, 1, 0], [0.874, 1.18, 0.55, 0.912, 0, 1, 0], [0.855, 1.34, 0.575, 0.906, 0, 1, 0], [0.812, 1.485, 0.600, 0.894, 0, 0.75, 0.25], [0.735, 1.59, 0.625, 0.884, 0, 0.3, 0.7], [0.610, 1.655, 0.640, 0.882, 0, 0, 1], [0.43, 1.695, 0.648, 0.898, 0, 0, 1], [0.22, 1.718, 0.650, 0.912, 0, 0, 1], [0, 1.725, 0.650, 0.916, 0, 0, 1],
  ];
  // how far in from the widest line it is on the way up. the sill, the gap over it, the flat of the door, then the shoulder rolling over
  const SIDE = [
    crv([[0, 0.040], [0.035, 0.012], [0.09, 0.001], [0.15, 0.004], [0.185, 0.016], [0.20, 0.032], [0.225, 0.030], [0.34, 0.016], [0.5, 0.005], [0.64, 0], [0.76, 0.005], [0.85, 0.017], [0.91, 0.034], [0.955, 0.058], [0.985, 0.088], [1, 0.125]]),
    crv([[0, 0.012], [0.12, 0.002], [0.3, 0], [0.5, 0.008], [0.68, 0.022], [0.82, 0.045], [0.91, 0.072], [0.97, 0.105], [1, 0.14]]),
    crv([[0, 0.016], [0.08, 0.002], [0.3, 0.003], [0.55, 0.011], [0.74, 0.010], [0.85, 0.002], [0.91, 0.003], [0.96, 0.018], [1, 0.050]])];
  const LEVELS = [0, 0.035, 0.09, 0.15, 0.185, 0.20, 0.225, 0.34, 0.5, 0.64, 0.76, 0.85, 0.91, 0.955, 0.985, 1];
  const CROWN = crv([[0.5, 0.02], [0.8, 0.045], [1.2, 0.052], [1.5, 0.034], [1.65, 0.014], [1.725, 0]]);
  const skin = (() => {
    const pts = [...STOPS, ...STOPS.slice(0, -1).reverse().map(s => [-s[0], ...s.slice(1)])], d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = d[STOPS.length - 1], on = pts[0].map((_, k) => crv(pts.map((p, i) => [d[i] / L, p[k]]))), [X, Z, B, T, ...W] = on;
    const plan = a => { const e = 1e-3, tx = X(a + e) - X(a - e), tz = Z(a + e) - Z(a - e), l = Math.hypot(tx, tz) || 1; return [X(a), Z(a), tz / l, -tx / l]; };
    const at = (f, v, up) => { let a = 0, b = 1; for (let i = 0; i < 26; i++) { const h = (a + b) / 2; (up ? f(h) < v : f(h) > v) ? a = h : b = h; } return (a + b) / 2; };
    // past 1 is the other side of the tail, minus is the other side of the car
    const S = { L, ca: [], lv: LEVELS, hts: a => [B(Math.abs(a)), T(Math.abs(a))], v: (a, y) => { const [b, t] = S.hts(a); return clamp((y - b) / (t - b), 0, 1); }, z: z => at(Z, z, 1), x: x => at(X, x < 0 ? -x : x, 0) < 0.3 ? 1 : (() => { let a = S.z(1.0), b = 1; for (let i = 0; i < 26; i++) { const h = (a + b) / 2; X(h) > Math.abs(x) ? a = h : b = h; } return x < 0 ? 2 - a : a; })(),
      pt(a, v) { const k = a < 0 ? -1 : 1, q = Math.abs(a), [x, z, nx, nz] = plan(q), w = W.map(f => clamp(f(q), 0, 1)), [b, t] = S.hts(q), y = mix(b, t, v); let i = (w[0] * SIDE[0](v) + w[1] * SIDE[1](v) + w[2] * SIDE[2](v)) / (w[0] + w[1] + w[2]);
        const e = Math.hypot(z - R.z, y - 0.335) - ARCH; if (e < 0.2 && Math.abs(x) > 0.7) i -= 0.012 * Math.exp(-Math.pow(Math.max(0, e) / 0.06, 2)) * (1 - sm(0.75, 1, v)); return [k * (x - nx * i), y, z - nz * i]; },
      nor(a, v) { const e = 0.003, k = a < 0 ? -1 : 1, q = Math.abs(a), A = S.pt(q - e, v), D = S.pt(q + e, v), U = S.pt(q, Math.max(0, v - 0.02)), V = S.pt(q, Math.min(1, v + 0.02)), n = unit(cross(sub(V, U), sub(D, A))), o = plan(q), s = n[0] * o[2] + n[2] * o[3] < 0 ? -1 : 1; return [n[0] * s * k, n[1] * s, n[2] * s]; } };
    return S;
  })();
  const ARCH = 0.352;
  // the top, anywhere behind the cab
  const deck = (x, z) => { const e = skin.pt(skin.z(Math.min(z, 1.7)), 1), k = Math.min(1, Math.abs(x) / Math.max(0.01, e[0])); return e[1] + CROWN(z) * (1 - k * k); };

  // ---------------------------------------------------------------- tools
  // a piece laid on a skin, any outline. lo and hi are its bottom and top edges, in meters, by how far across you are
  function lay(m, sh, a0, a1, lo, hi, off, part, o = {}) {
    const nu = m.hi ? o.nu || 6 : Math.max(2, (o.nu || 6) >> 1), nv = m.hi ? o.nv || 3 : 1, dp = o.depth === undefined ? 0.012 : o.depth, f = q => typeof q === "function" ? q : () => q, L = f(lo), H = f(hi);
    for (const k of o.one ? [1] : [1, -1]) {
      const G = span(0, 1, nu).map(t => { const a = mix(a0, a1, t); return span(0, 1, nv).map(u => { const v = sh.v(a, mix(L(t), H(t), u)), p = sh.pt(a, v), n = sh.nor(a, v), g = (e => [e[0] * k, e[1], e[2]]); return [g(add(p, n, off)), g(add(p, n, off - dp)), g(add(p, n, -1))]; }); });
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) m.q4(G[i][j][0], G[i + 1][j][0], G[i + 1][j + 1][0], G[i][j + 1][0], part, G[i][j][2]);
      if (dp && (m.hi || o.rim)) { const e = o.edge === undefined ? part : o.edge, wall = (A, B, q) => m.q4(A[0], B[0], B[1], A[1], e, q); for (let i = 0; i < nu; i++) { wall(G[i][0], G[i + 1][0], G[i][nv][0]); wall(G[i][nv], G[i + 1][nv], G[i][0][0]); } for (let j = 0; j < nv; j++) { wall(G[0][j], G[0][j + 1], G[nu][j][0]); wall(G[nu][j], G[nu][j + 1], G[0][j][0]); } }
    }
  }
  // a round one, bent to the skin. r0 makes it a ring
  function dot(m, sh, a, y, r, off, part, r0 = 0, n = 18) {
    n = m.hi ? n : 6; const c = sh.pt(a, sh.v(a, y)), N = sh.nor(a, sh.v(a, y));
    for (const k of [1, -1]) { const g = (q, R) => { const t = q / n * TAU, b = a + Math.cos(t) * R / sh.L, v = sh.v(b, y + Math.sin(t) * R), p = add(sh.pt(b, v), sh.nor(b, v), off); return [p[0] * k, p[1], p[2]]; }, o = add(c, N, -1), O = [o[0] * k, o[1], o[2]]; for (let i = 0; i < n; i++) r0 ? m.q4(g(i, r0), g(i + 1, r0), g(i + 1, r), g(i, r), part, O) : m.tri3(g(0, 0), g(i, r), g(i + 1, r), part, O); }
  }
  // a thin dark line along points, for the gaps between panels
  const line = (m, l, up, w, part = C.seal) => { for (let i = 0; i + 1 < l.length; i++) { const d = unit(sub(l[i + 1], l[i])), s = unit(cross(d, up[i])), a = [add(l[i], s, w / 2), add(l[i + 1], s, w / 2), add(l[i + 1], s, -w / 2), add(l[i], s, -w / 2)]; m.q4(...a, part, add(l[i], up[i], -1)); } };
  const both = f => { for (const k of [-1, 1]) f(k); };
  // square tube from a to b. up is which way its top faces
  function bar(m, a, b, w, part, up = [0, 1, 0], h = w, ends = 0) {
    const d = unit(sub(b, a)), s = unit(cross(d, Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) > 0.95 ? [0, 0, 1] : up)), t = cross(s, d); a = add(a, d, -ends); b = add(b, d, ends); const at = (p, i) => add(add(p, s, (i === 1 || i === 2 ? 1 : -1) * w / 2), t, (i > 1 ? 1 : -1) * h / 2), c = add(a, sub(b, a), 0.5);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; m.q4(at(a, i), at(a, j), at(b, j), at(b, i), part, c); } m.q4(at(a, 0), at(a, 1), at(a, 2), at(a, 3), part, c); m.q4(at(b, 0), at(b, 1), at(b, 2), at(b, 3), part, c);
  }
  // a box turned any way you like: middle, then half sizes along x, y, z, leaned around the car's long axis
  const block = (m, p, w, h, l, part, lean = 0, tap = 1) => { const c = Math.cos(lean), s = Math.sin(lean), f = (x, y, z) => { const X = x * w * (y > 0 ? tap : 1), Y = y * h; return [p[0] + X * c - Y * s, p[1] + X * s + Y * c, p[2] + z * l * (y > 0 ? tap : 1)]; }, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; m.q4(...q.map(([a, b]) => f(a, 1, b)), part, p); m.q4(...q.map(([a, b]) => f(a, -1, b)), part, p); for (const e of [-1, 1]) { m.q4(...q.map(([a, b]) => f(e, a, b)), part, p); m.q4(...q.map(([a, b]) => f(a, b, e)), part, p); } };
  // a sheet through a grid of points
  const sheet = (m, G, part, out) => { for (let i = 0; i + 1 < G.length; i++) for (let j = 0; j + 1 < G[0].length; j++) { const t = typeof part === "function" ? part(i, j) : part; if (t >= 0) m.q4(G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1], t, out(G[i][j], i, j)); } };

  // ---------------------------------------------------------------- doors, quarters, trunk, tail
  function shell(m) {
    const hi = m.hi, lv = hi ? LEVELS : [0, 0.09, 0.225, 0.64, 0.91, 1], cy = 0.335, cols = [];
    const zs = hi ? [...span(-0.585, 0.56, 11), 0.6] : [-0.585, 0, 0.55], rear = hi ? [1.33, 1.38, 1.43, 1.48, 1.52, 1.56] : [1.4, 1.52]; for (const z of zs) cols.push({ a: skin.z(z), vb: 0 }); cols.push({ a: skin.z(R.z - ARCH), vb: 0 });
    let end = 0; for (let i = 0, n = hi ? 22 : 7; i <= n; i++) { const t = i / n * Math.PI, z = R.z - Math.cos(t) * ARCH, y = cy + Math.sin(t) * ARCH, a = skin.z(z); if (z > R.z && y <= skin.hts(a)[0] + 0.004) { end = z; break; } cols.push({ a: a + 1e-7, vb: skin.v(a, y), arch: 1 }); }
    const zE = R.z + Math.sqrt(ARCH * ARCH - (0.567 - cy) ** 2); cols.push({ a: skin.z(zE), vb: 0, arch: 1 }); for (const z of rear) cols.push({ a: skin.z(z), vb: 0 }); for (const x of hi ? [0.68, 0.6, 0.52, 0.44, 0.35, 0.25, 0.13, 0] : [0.6, 0.35, 0]) cols.push({ a: x ? skin.x(x) : 1, vb: 0 });
    cols.sort((p, q) => p.a - q.a); m.skin(skin, cols, lv, () => BED);
    // the lip of the arch and the dark in behind it
    m.piece("stay", () => { const l = cols.filter(c => c.arch).map(c => skin.pt(c.a, c.vb)); l.unshift(skin.pt(skin.z(R.z - ARCH), 0)); both(k => sheet(m, l.map(p => [[p[0] * k, p[1], p[2]], [(p[0] - 0.03) * k, p[1] + 0.004, p[2]], [0.5 * k, p[1] + 0.012, p[2]]]), (i, j) => j ? C.dark : BED, p => [p[0], p[1] * 2 - cy, p[2] * 2 - R.z])); both(k => m.box(k * 0.5, 0.2, R.z, 0.03, 0.5, 0.74, C.dark)); });
    // the front end of the door, with the hinges showing
    m.piece("left", () => both(k => sheet(m, lv.map(v => { const p = skin.pt(0, v); return [[p[0] * k, p[1], p[2]], [(p[0] - 0.075) * k, p[1], p[2] + 0.004]]; }), C.dark, p => [p[0], p[1], 0])));      // left does both, wreck.js sorts out which is which
    // on top: the strip under the windows, then the trunk
    const xs = hi ? [0, 0.12, 0.24, 0.36, 0.47, 0.56, 0.63, 0.69, 0.735] : [0, 0.4, 0.68], E = cols.map(c => skin.pt(c.a, 1)), G = E.map(e => { const zc = e[2] < 1.25 ? e[2] : 1.25 + (e[2] - 1.25) * 0.5; return [...xs.map(x => { const k = x / 0.78, X = e[0] * k, z = mix(zc, e[2], k * k); return [X, e[2] < 0.45 ? e[1] + 0.006 * (1 - k) : deck(X, z), z]; }), e]; });      // back at the tail the lines lean in toward the middle
    both(k => sheet(m, G.map(r => r.map(p => [p[0] * k, p[1], p[2]])), (i, j) => G[i][j][2] < 0.62 && G[i][j][0] < 0.6 ? -1 : BED, p => [p[0], p[1] - 1, p[2]]));
    m.piece("stay", () => { m.box(0, 0.17, 0.0, 1.5, 0.05, 1.2, C.dark); m.box(0, 0.30, 1.1, 0.94, 0.1, 1.1, C.dark); });
    // gaps: around the door, around the trunk lid
    if (hi) m.piece("stay", () => {
      const on = (z, y) => { const a = skin.z(z), v = skin.v(a, y); return [add(skin.pt(a, v), skin.nor(a, v), 0.003), skin.nor(a, v)]; }, run = l => { const q = l.flatMap((p, i) => i ? [0.33, 0.67, 1].map(t => [mix(l[i - 1][0], p[0], t), mix(l[i - 1][1], p[1], t)]) : [p]).map(p => on(...p)); both(k => line(m, q.map(p => [p[0][0] * k, p[0][1], p[0][2]]), q.map(p => [p[1][0] * k, p[1][1], p[1][2]]), 0.007)); };
      run([[0.605, 0.874], [0.618, 0.84], [0.618, 0.78], [0.604, 0.68], [0.575, 0.56], [0.535, 0.44], [0.50, 0.35], [0.47, 0.303]]); run(span(-0.583, 0.47, 8).map(z => [z, 0.301]));
      const lid = [[0, 0.845], [0.3, 0.85], [0.55, 0.868], [0.632, 0.90], [0.648, 0.97], [0.645, 1.1], [0.63, 1.25], [0.605, 1.4], [0.57, 1.5], [0.53, 1.565]], q = lid.map(([x, z]) => [x, deck(x, z) + 0.0025, z]); both(k => line(m, q.map(p => [p[0] * k, p[1], p[2]]), q.map(() => [0, 1, 0]), 0.008));
      both(k => { for (const y of [0.36, 0.62]) { m.box(k * 0.775, y, -0.605, 0.05, 0.075, 0.045, C.seal); m.cyl(k * 0.8, y + 0.0375, -0.612, 0.012, 0.09, "y", C.dark, 8); } });
    });
    // a pull handle in a scoop
    if (hi) m.piece("left", () => {
      const h0 = skin.z(0.315), h1 = skin.z(0.485), oval = (c, h, s) => t => c + s * h * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(2 * t - 1), 3))); lay(m, skin, h0, h1, oval(0.725, 0.03, -1), oval(0.725, 0.03, 1), 0.0015, C.seal, { nu: 10, nv: 2, depth: 0 }); lay(m, skin, skin.z(0.33), skin.z(0.468), oval(0.734, 0.017, -1), oval(0.734, 0.017, 1), 0.012, BED, { nu: 8, nv: 2 });
    });
  }
  function tail(m) {
    const hi = m.hi, x = q => skin.x(q);
    // the lamps wrap the corner. dark inside, clear cover, and three round ones: white, amber in a red ring, red
    const a0 = x(0.812), a1 = x(0.375), X = t => skin.pt(mix(a0, a1, t), 0.5)[0], top = crv([[0.37, 0.688], [0.40, 0.735], [0.44, 0.790], [0.49, 0.826], [0.56, 0.842], [0.68, 0.849], [0.79, 0.850], [0.84, 0.842]]), low = crv([[0.37, 0.672], [0.45, 0.664], [0.6, 0.658], [0.72, 0.664], [0.79, 0.682], [0.84, 0.725]]);
    lay(m, skin, a0, a1, t => low(X(t)) - 0.008, t => top(X(t)) + 0.008, 0.001, C.seal, { nu: 18, nv: 3, depth: 0 }); lay(m, skin, a0, a1, t => low(X(t)), t => top(X(t)), 0.006, C.lens, { nu: 18, nv: 3, edge: P.chrome });
    dot(m, skin, x(0.700), 0.758, 0.071, 0.0085, P.chrome, 0.064, 22); dot(m, skin, x(0.700), 0.758, 0.064, 0.0095, P.tail, 0, 22); dot(m, skin, x(0.555), 0.750, 0.060, 0.0085, P.dred, 0.046, 20); dot(m, skin, x(0.555), 0.750, 0.046, 0.0095, P.amber, 0, 20); dot(m, skin, x(0.452), 0.728, 0.035, 0.0095, P.lens, 0, 14);
    lay(m, skin, x(0.803), x(0.768), t => mix(0.742, 0.722, t), t => mix(0.80, 0.826, t), 0.0095, P.dred, { nu: 2, nv: 2, depth: 0 });
    // the third one, on the lip of the trunk
    const b0 = x(0.36), b1 = 2 - b0, eye = (h, s) => t => 0.888 + s * h * (1 - (2 * t - 1) ** 2); lay(m, skin, b0, b1, eye(0.019, -1), eye(0.013, 1), 0.003, P.dred, { one: 1, nu: 16, nv: 2, depth: 0 }); lay(m, skin, x(0.17), 2 - x(0.17), 0.880, 0.897, 0.006, P.tail, { one: 1, nu: 6, nv: 1 });
    if (hi) { const p = skin.pt(x(0.185), skin.v(1, 0.765)); m.disc(p, [0, 0, 1], 0.013, 0.006, P.chrome, P.chrome, 10); m.box(p[0], 0.752, p[2] + 0.018, 0.004, 0.024, 0.03, C.steel); m.box(p[0], 0.70, p[2] + 0.032, 0.022, 0.05, 0.005, C.steel); }      // he leaves the keys in it
    // no bumper: the panel the plate's on, and the molded corners that hang under the fenders
    const wall = [[0.60, 1.60], [0.45, 1.645], [0.25, 1.665], [0, 1.67]]; both(k => sheet(m, wall.map(([q, z]) => [[q * k, 0.37, z - 0.02], [q * k, 0.40, z], [q * k, 0.61, z], [q * k, 0.66, z - 0.01]]), C.dark, p => [p[0], p[1], 0]));
    both(k => sheet(m, [[0.815, 1.275, 0.52], [0.803, 1.36, 0.47], [0.755, 1.47, 0.43], [0.68, 1.55, 0.45], [0.58, 1.60, 0.49]].map(([q, z, y]) => [[(q - 0.05) * k, y - 0.012, z - 0.02], [q * k, y, z], [(q + 0.004) * k, (y + 0.6) / 2, z + 0.004], [q * k, 0.60, z], [(q - 0.03) * k, 0.65, z - 0.02]]), BED, p => [p[0] * 0.4, p[1], p[2] - 0.6]));
    // 3x2 tube across the back on two legs
    m.piece("rear", () => { bar(m, [-0.68, 0.603, 1.785], [0.68, 0.603, 1.785], 0.051, C.dark, [0, 1, 0], 0.076); both(k => { bar(m, [k * 0.42, 0.40, 1.785], [k * 0.42, 0.57, 1.785], 0.051, C.dark); bar(m, [k * 0.42, 0.425, 1.785], [k * 0.42, 0.425, 1.62], 0.051, C.dark); });
    m.box(0, 0.40, 1.678, 0.305, 0.152, 0.008, P.white); });
    // the pipes. up over the axle and out to a red glasspack each side, and the glasspack is the tip
    both(k => { const e = [k * 0.52, 0.405, 1.83], d = unit([k * 0.16, -0.05, 1]), s = add(e, d, -0.4); if (hi) m.tube([[k * 0.24, 0.12, -0.6], [k * 0.2, 0.12, 0], [k * 0.2, 0.14, 0.55], [k * 0.3, 0.19, 0.9], [k * 0.34, 0.3, 1.2], add(s, d, -0.05), add(s, d, 0.02)], 0.028, C.rust, 7);
      const u = unit(cross([0, 1, 0], d)), w = cross(d, u), n = hi ? 14 : 6, ring = ([t, r]) => Array.from({ length: n + 1 }, (_, i) => { const q = i / n * TAU; return add(add(add(s, d, t), u, Math.cos(q) * r), w, Math.sin(q) * r); }), pr = [[0, 0.03], [0.03, 0.031], [0.075, 0.053], [0.32, 0.053], [0.365, 0.032], [0.4, 0.032]]; sheet(m, pr.map(ring), C.red, (p, i) => add(s, d, pr[i][0])); const g = ring([0.399, 0.026]), c = add(s, d, 0.399); for (let i = 0; i < n; i++) m.tri3(c, g[i], g[i + 1], P.black, s); });
  }

  // ---------------------------------------------------------------- windshield, cloth top, mirrors
  function roof(m, fine) {
    const sill = crv([[-0.75, 0.775], [-0.5, 0.800], [0, 0.848], [0.4, 0.878], [0.65, 0.905], [0.85, 0.912]]), post = (z, v) => z < mix(-0.433, -0.113, clamp((v - 0.06) / 0.78, -0.1, 1)) + 0.001;      // the windshield frame is steel, the rest is cloth
    const s0 = m.p.length / 3, sh = cab(m, { fine, zf: -0.735, zr: 0.86, w: 0.755, Rf: 0.25, Rr: 0.3, nf: 2.6, nr: 2.7, plan: crv([[-0.5, 1], [0.2, 1], [0.5, 0.965], [0.85, 0.88]]), bot: z => sill(z) + 0.03, top: crv([[-0.25, 1.184], [-0.1, 1.210], [0.13, 1.228], [0.36, 1.214], [0.55, 1.160]]), front: [[0, 0], [0.5, 0.265], [0.88, 0.452], [1, 0.525]], rear: [[0, 0], [0.16, 0.055], [0.5, 0.185], [0.84, 0.335], [1, 0.45]], side: [[0, 0], [0.45, 0.04], [0.8, 0.095], [0.9, 0.125], [0.96, 0.16], [1, 0.215]],
      wins: [[-0.455, 0.42, -0.135, 0.33, "G", "p", 0.07]], crown: 0.03, g0: 0.06, g1: 0.84, gR: 0.2, rx: v => 0.70 - 0.05 * v - 0.32 * Math.pow(clamp((v - 0.5) / 0.34, 0, 1), 3), wx: 0.9, paint: (z, v) => post(z, v) ? BED : C.cloth, roof: () => C.cloth, lid: 1, wipe: [[-0.6, -0.1], [0.0, 0.5]] });
    for (let i = s0; i < m.p.length / 3; i += 3) { const c = [0, 1, 2].map(e => (m.p[i * 3 + e] + m.p[i * 3 + 3 + e] + m.p[i * 3 + 6 + e]) / 3); if (m.a[i] !== P.glass && m.a[i] !== BED && (soft(c) || m.a[i] === C.cloth && c[1] > 1.18)) loose(m, i, i + 3, 8.5); }
    return sh;
  }
  // ---------------------------------------------------------------- the top going down
  // everything that folds is marked with its seam number: 8.5 is cloth, 9.4 is the rolls you only see once it's down, 20 and up is glass (cars.js does that one).
  // `FOLD` moves those corners, the same way outside (shaders.js), in the shadow, and from the seat (cockpit.js). k is 0 up, 1 down
  const loose = (m, a, b, s) => { for (let i = a; i < b; i++) m.s.push([i, s, 0.5]); }, marked = (m, s, f) => { const a = m.p.length / 3; f(); loose(m, a, m.p.length / 3, s); };
  // is this spot on the part that folds: over the sills and behind the windshield frame
  const soft = c => c[1] > crv([[-0.75, 0.775], [0, 0.848], [0.4, 0.878], [0.65, 0.905], [0.85, 0.912]])(c[2]) + 0.022 && c[2] > Math.min(-0.105, -0.425 + (c[1] - 0.827) * 1.022);
  // the back bow swings back on a pivot by the deck. the front half hangs off that bow and stays right side up, so it ends up as the lid on the pile. the back half gets folded up under it.
  // the side windows roll down first
  const FOLD = `
vec2 swing(vec2 v, float a) { return vec2(v.x * cos(a) + v.y * sin(a), v.y * cos(a) - v.x * sin(a)); }
void fold(inout vec3 p, inout vec3 n, float s, float k) {
  if (s < 8.) { float b = k * smoothstep(1.1, 1.14, p.y) * (1. - smoothstep(.1, .58, abs(p.x))) * step(-.29, p.z) * step(p.z, .02), d = (p.z + .29) * .62 * b; p.z -= d; p.y -= d * .3; return; }
  if (s > 9.8 && s < 19.5) return;
  if (s > 19.5 && p.z < .45) { p.y -= .42 * smoothstep(0., .3, k); if (k > .3) p = vec3(0., .3, 0.); return; }
  if (s > 9. && s < 9.8) { if (k < .6) p = vec3(0., .3, .7); else p.y = mix(.86, p.y, smoothstep(.6, .95, k)); return; }
  if (k <= 0.) return;
  vec2 P = vec2(.52, .88), M = vec2(.30, 1.222), q = p.zy; float t = smoothstep(.16, 1., k), a = t * 1.8, b = sin(t * 3.1416) * .6;
  vec2 bow = P + swing(M - P, a), front = bow + swing(q - M, b), back = P + swing(q - P, a); back.y = max(back.y, .95);
  float f = smoothstep(.31, .37, q.x), w = smoothstep(0., 1., (q.y - .945) / .2); vec2 r = mix(front, mix(q, back, w), f); float e = mix(b, a * w, f);
  p = vec3(p.x * (1. - .03 * t), r.y, r.x); n.zy = swing(n.zy, e);
}`;
  function top(m) {
    const sh = roof(m, m.hi);
    if (m.hi) {
      // the bows under the cloth, and a blue sticker down in the corner of the windshield
      const roof = m.cab.F, high = (x, z) => { let i = 0; while (i < roof.length - 2 && roof[i + 1][0][2] < z) i++; const t = clamp((z - roof[i][0][2]) / (roof[i + 1][0][2] - roof[i][0][2] || 1), 0, 1), y = r => { let j = 0; while (j < r.length - 2 && r[j + 1][0] < x) j++; return mix(r[j][1], r[j + 1][1], clamp((x - r[j][0]) / (r[j + 1][0] - r[j][0] || 1), 0, 1)); }; return mix(y(roof[i]), y(roof[i + 1]), t); };
      for (const z of [0.02, 0.2]) { const l = span(-0.5, 0.5, 10).map(q => [q, high(Math.abs(q), z) + 0.003, z]); marked(m, 8.5, () => line(m, l, l.map(() => [0, 1, 0]), 0.016, hex(0x222221))); }
      // a rubber lip on the back of the windshield frame, and the same on the front of the cloth where it lands on it
      const end = sh.z(-0.12, 1), lip = d => m.tube(span(-end, end, 18).map(a => { const p = sh.pt(a, 1); return [p[0], p[1] - 0.006, p[2] + d]; }), 0.011, C.seal, 6); lip(0.004); marked(m, 8.5, () => lip(0.014));
      // folds in the pile, and the two straps that hold it down
      marked(m, 9.4, () => { for (const [z, y, r, w] of [[0.475, 0.945, 0.020, 0.63], [0.52, 0.955, 0.024, 0.655], [0.60, 0.958, 0.024, 0.665], [0.69, 0.955, 0.026, 0.665], [0.78, 0.957, 0.024, 0.655], [0.86, 0.950, 0.028, 0.635]]) m.tube(span(-1, 1, 12).map(q => [q * w, y + 0.018 * (1 - q * q) - 0.09 * Math.pow(q, 12), z - 0.02 * q * q]), r, C.cloth, 8); });
      m.patch(sh, -sh.x(0.80), -sh.x(0.70), 0.875, 0.92, 0.003, hex(0x2c5fc9), { one: 1, depth: 0.001 });
      m.patch(sh, sh.z(-0.36, 0.05), sh.z(0.44, 0.05), 0.868, 0.888, 0.004, C.seal, { fine: 1, depth: 0.004 });
    }
    both(k => { m.egg(k * 0.888, 0.905, -0.335, 0.088, 0.056, 0.062, BED, P.glass, 0.8); bar(m, [k * 0.80, 0.86, -0.36], [k * 0.76, 0.825, -0.39], 0.05, BED, [0, 0, 1], 0.05, 0.02); }); m.mir = [0.888, 0.905, -0.27, 0.085, 0.055];
  }

  // ---------------------------------------------------------------- the front: what's left of the fenders, then his cage
  const N = { z: -1.945, top: 0.62, low: 0.15, w: 0.46, zc: -1.805, yc: 0.64, wc: 0.73, wi: 0.55 };      // the face, then the bar behind it
  function front(m) {
    const hi = m.hi, arc = (z, y) => { const d = Math.hypot(z - F.z, y - F.r), r = 0.36; return d < r ? [F.z + (z - F.z) * r / d, F.r + (y - F.r) * r / d] : [z, y]; }, run = z => clamp((-0.69 - z) / 0.95, 0, 1);
    const up = z => 0.785 - 0.105 * run(z), dn = z => 0.545 + 0.115 * clamp((-0.72 - z) / 0.5, 0, 1), out = z => mix(0.782, 0.70, sm(-0.62, -1.05, z)), zs = n => span(-0.60, -1.62, hi ? n : 6);
    both(k => {
      // black on top, thinning out toward the nose
      sheet(m, zs(16).map(z => { const y0 = dn(z), y1 = up(z), x = out(z); return [[x - 0.10, y0 - 0.004], [x + 0.004, y0], [x + 0.010, y0 + 0.02], [x, y0 + 0.05], [x - 0.006, y1 - 0.035], [x - 0.03, y1 - 0.006], [x - 0.10, y1 + 0.006]].map(([a, b]) => { const [zz, yy] = arc(z, b); return [a * k, yy, zz]; }); }), BED, p => [p[0] * 0.8, p[1] - (p[1] > dn(p[2]) + 0.06 ? 0.3 : -0.1), p[2]]);
      // the post the door hangs on, down to the sill
      sheet(m, [-0.60, -0.66, -0.72, -0.745].map((z, i) => [0.38, 0.45, 0.56].map(y => [(i === 3 ? 0.68 : 0.776) * k, y, z])), BED, p => [0, p[1], p[2] + 0.1]);
      // orange inner fender with the boxed end
      sheet(m, span(-0.745, -1.42, hi ? 14 : 5).map(z => { const b = mix(0.40, 0.53, sm(-0.94, -1.03, z)), x = mix(0.735, 0.662, sm(-0.95, -1.0, z)); return [[0.60, b], [x, b + 0.008], [x, Math.max(b + 0.02, 0.50)], [0.668, Math.max(b + 0.05, 0.53)], [0.668, dn(z) + 0.01]].map(([a, y]) => { const [zz, yy] = arc(z, y); return [a * k, yy, zz]; }); }), ORANGE, p => [0, p[1] + 0.2, p[2] + 0.1]);
      sheet(m, [[0.40, 0.735], [0.56, 0.735]].map(([y, x]) => [[x * k, y, -0.745], [0.6 * k, y, -0.745]]), ORANGE, p => [p[0], p[1], 0]);
      // the fat rounded end of the sill
      const nb = hi ? 9 : 4; sheet(m, span(0, 1, nb).map(t => { const z = mix(-0.60, -1.085, t), r = Math.sqrt(Math.max(0, 1 - Math.pow(t, 5))), hh = mix(0.30, 0.235, t) * mix(0.75, 1, r); return [[0.60, 0.155], [0.60 + 0.17 * r, 0.158], [0.60 + 0.215 * r, 0.20], [0.60 + 0.215 * r, 0.27], [0.60 + 0.195 * r, 0.155 + hh * 0.75], [0.60 + 0.13 * r, 0.155 + hh * 0.96], [0.60, 0.16 + hh]].map(([x, y]) => [x * k, y, z]); }), BED, p => [0.58 * k, 0.28, -0.7]);
      if (hi) { m.disc([k * 0.668, 0.585, -1.07], [k, 0, 0], 0.022, 0.003, P.black, P.black, 12); for (const [z, y] of [[-0.80, 0.70], [-1.10, 0.685]]) m.disc([k * out(z), y, z], [k, 0, 0], 0.013, 0.004, P.black, P.black, 10); }
      // wheel well, frame rail, shock tower with its red cap
      sheet(m, span(0.35, 2.75, hi ? 12 : 5).map(t => [0.5, 0.665].map(x => [x * k, F.r + 0.372 * Math.sin(t), F.z + 0.372 * Math.cos(t)])), C.dark, p => [p[0], p[1] * 2 - F.r, p[2] * 2 - F.z]);
      bar(m, [k * 0.4, 0.23, -1.0], [k * 0.36, 0.2, N.z + 0.05], 0.075, BED); m.cyl(k * 0.48, 0.54, -1.475, 0.105, 0.34, "y", BED, hi ? 16 : 7, 0.08); if (hi) { m.cyl(k * 0.48, 0.715, -1.475, 0.036, 0.018, "y", C.red, 12); m.cyl(k * 0.48, 0.728, -1.475, 0.014, 0.012, "y", P.black, 8); }
      if (hi) for (const [a, b] of [[[0.605, 0.17, -1.425], [0.3, 0.19, -1.655]], [[0.605, 0.17, -1.425], [0.3, 0.19, -1.205]], [[0.585, 0.465, -1.425], [0.36, 0.505, -1.565]], [[0.585, 0.465, -1.425], [0.36, 0.505, -1.295]], [[0.6, 0.22, -1.535], [0.05, 0.22, -1.535]]]) m.tube([[a[0] * k, a[1], a[2]], [b[0] * k, b[1], b[2]]], 0.013, C.dark, 5);
    });
    // cowl plate and firewall
    const cw = span(-1, 1, hi ? 10 : 4); sheet(m, cw.map(q => { const x = q * 0.70, b = 0.05 * (1 - q * q); return [[x, 0.800 + b * 0.5, -0.50 - b * 3.4], [x, 0.792 + b * 0.5, -0.74 - b], [x, 0.768 + b * 0.6, -0.945 - b], [x, 0.735, -0.955 - b]]; }), BED, (p, i, j) => j > 1 ? [p[0], p[1], 0] : [p[0], p[1] - 1, p[2]]);
    m.box(0, 0.2, -0.95, 1.24, 0.555, 0.02, C.dark);
    cage(m);
  }
  function cage(m) {
    const hi = m.hi, w = 0.038, { z, top, low, zc, yc, wc, wi } = N, fw = N.w, ch = 0.08, bz = -1.645, by = 0.705, T = (a, b, up, k = 0.4) => bar(m, a, b, w, ORANGE, up, w, w * k), G = (p, k) => [p[0] * k, p[1], p[2]];
    T([-wc, yc, zc], [wc, yc, zc]); m.piece("front", () => { T([-fw, top, z], [fw, top, z]); T([-(fw - ch), low, z], [fw - ch, low, z]); T([0, low, z], [0, top, z], undefined, 0); bar(m, [-fw, 0.24, z + 0.05], [fw, 0.24, z + 0.05], 0.03, ORANGE);
    if (hi) { m.box(-0.26, 0.135, z - 0.03, 0.03, 0.03, 0.05, C.red); m.tube(span(0, 1, 10).map(t => [-0.26 + Math.cos(t * TAU) * 0.03, 0.15, z - 0.065 + Math.sin(t * TAU) * 0.03]), 0.008, C.red, 5); } });
    both(k => {
      const o = [0.7206, by, bz], i = [0.565, by, bz - 0.02]; m.piece("front", () => { T(G([fw - ch, low, z], k), G([fw, low + ch, z], k)); T(G([fw, low + ch, z], k), G([fw, top, z], k), undefined, 0.2); T(G([fw, top, z], k), G([wi, yc, zc], k)); }); T(G([wc, yc, zc], k), G(o, k)); T(G(o, k), G([0.69, 0.815, -0.70], k)); T(G([wi, yc, zc], k), G(i, k)); T(G(i, k), G([0.645, 0.815, -0.73], k));
      if (hi) { m.box(k * 0.3, yc + 0.02, zc + 0.012, 0.035, 0.05, 0.008, C.alu); for (const q of [0.12, 0.5, 0.88]) for (const [a, b] of [[o, [0.69, 0.815, -0.70]], [i, [0.645, 0.815, -0.73]]]) { const p = add(a, sub(b, a), q); m.cyl(p[0] * k, p[1] + 0.024, p[2], 0.008, 0.008, "y", C.steel, 6); } }
      m.piece("front", () => {
      // expanded metal, split by the middle post
      const y0 = low, y1 = top, f = (x, y) => [x * k, y, z + 0.006], uv = p => [p[0] + 1, p[1]], q = [f(0, y0), f(fw - ch, y0), f(fw, y0 + ch), f(fw, y1), f(0, y1)]; m.q4(q[0], q[1], q[2], f(0, y0 + ch), GRATE, [0, 0.4, 0], ...[q[0], q[1], q[2], f(0, y0 + ch)].map(uv)); m.q4(f(0, y0 + ch), q[2], q[3], q[4], GRATE, [0, 0.4, 0], ...[f(0, y0 + ch), q[2], q[3], q[4]].map(uv));
      // a plate each side, angled out, with two round lights stacked on it
      const a = [fw + 0.01, 0, z + 0.004], b = [wc, 0, zc - 0.01], P2 = (t, y, e = 0) => { const n = unit([z - zc < 0 ? zc - z : 0, 0, -(wc - fw)]), p = add(add(a, sub(b, a), t), n, e); return [p[0] * k, y, p[2]]; }, nn = unit([zc - z, 0, -(wc - fw)]), n = [nn[0] * k, 0, nn[2]], pl = [[0, 0.27], [0, 0.61], [0.7, 0.625], [1, 0.56], [1, 0.31]]; for (const e of [0, -0.012]) for (let i = 1; i < 4; i++) m.tri3(P2(...pl[0], e), P2(...pl[i], e), P2(...pl[i + 1], e), BED, P2(0.5, 0.45, e ? 1 : -1)); for (let i = 0; i < 5; i++) { const c = pl[i], d = pl[(i + 1) % 5]; m.q4(P2(...c), P2(...d), P2(...d, -0.012), P2(...c, -0.012), BED, P2(0.5, 0.45)); }
      for (const y of [0.395, 0.54]) { const p = P2(0.5, y, 0.008); m.disc(p, n, 0.058, 0.065, C.dark, C.dark, 20, 0.071); const p2 = P2(0.5, y, 0.073); m.disc(p2, n, 0.071, 0.034, C.dark, C.seal, 20, 0.069); m.disc(P2(0.5, y, 0.1065), n, 0.0615, 0.004, P.chrome, P.head, 20, 0.057); }
      });
    });
  }

  // ---------------------------------------------------------------- the engine. an ls with the truck intake
  function engine(m) {
    const hi = m.hi, z0 = -1.335, y0 = 0.36, at = (x, y, z) => [x, y0 + y, z0 + z], B = (x, y, z, w, h, l, t, lean = 0, tap = 1) => block(m, at(x, y, z), w / 2, h / 2, l / 2, t, lean, tap);
    B(0, -0.02, 0, 0.36, 0.3, 0.56, C.cast); if (hi) B(0, -0.215, 0.02, 0.3, 0.11, 0.5, C.alu);
    both(k => { const L = -k * Math.PI / 4, on = (d, s = 0) => [Math.sin(-L) * d + Math.cos(L) * s * k, Math.cos(L) * d - Math.sin(-L) * s * k * k * (k < 0 ? -1 : 1) * k]; const b = (d, w, h, l, t, z = 0, s = 0, tap = 1) => { const [x, y] = [k * (Math.SQRT1_2 * d + Math.SQRT1_2 * s), Math.SQRT1_2 * d - Math.SQRT1_2 * s]; B(x, y, z, w, h, l, t, L, tap); };
      b(0.2, 0.2, 0.15, 0.55, C.cast); b(0.3, 0.2, 0.075, 0.54, C.cast); b(0.36, 0.15, 0.06, 0.52, C.steel, 0, 0, 0.86); if (hi) for (let i = 0; i < 4; i++) { const z = -0.195 + i * 0.13; b(0.405, 0.075, 0.035, 0.055, P.black, z, 0.01, 0.85); m.tube([at(k * 0.31, 0.24, z), at(k * 0.36, 0.17, z), at(k * 0.31, 0.09, z)], 0.006, P.black, 4); m.tube([at(k * 0.27, 0.1, z), at(k * 0.36, 0.06, z + 0.02), at(k * 0.33, -0.12, z + 0.06), at(k * 0.27, -0.2, z * 0.4 + 0.3)], 0.021, C.rust, 6); } });
    // eight fat ribs with a fuel rail down each side
    const n = hi ? 8 : 0, r = 0.022; B(0, 0.35, -0.02, 0.25, 0.09, 0.42, hi ? C.dark : C.rib, 0, 0.8); for (let i = 0; i < n; i++) { const z = z0 - 0.19 + i * 0.05; m.tube(span(0, Math.PI, 8).map(t => [-Math.cos(t) * 0.13, y0 + 0.335 + Math.sin(t) * 0.12, z]), r * 1.1, C.rib, 6); }
    if (hi) both(k => { m.cyl(k * 0.17, y0 + 0.415, z0 + 0.0, 0.0095, 0.46, "z", C.steel, 6); for (let i = 0; i < 4; i++) m.cyl(k * 0.165, y0 + 0.385, z0 - 0.17 + i * 0.12, 0.009, 0.05, "y", P.black, 5); });
    B(0, 0.39, -0.255, 0.1, 0.1, 0.05, C.cast); m.cyl(0, y0 + 0.40, z0 - 0.30, 0.047, 0.08, "z", C.alu, hi ? 16 : 6);
    // blue elbow into a cone filter
    { const l = [at(0, 0.40, -0.33), at(-0.005, 0.395, -0.375), at(-0.05, 0.385, -0.415), at(-0.12, 0.37, -0.425)]; m.tube(l, 0.048, C.hose, 12); m.disc(at(-0.12, 0.37, -0.425), [-1, -0.12, 0.1], 0.072, 0.17, C.dark, C.seal, 20, 0.052); }
    // water pump, alternator, the belt around it all
    B(0, 0.04, -0.3, 0.22, 0.32, 0.04, C.cast);
    if (hi) { for (const [x, y, z, q, t] of [[0, 0.205, -0.33, 0.066, C.steel], [0, -0.02, -0.33, 0.092, P.black], [-0.2, 0.25, -0.31, 0.055, C.alu], [0.19, 0.25, -0.33, 0.05, C.steel], [0.13, 0.07, -0.34, 0.035, P.black]]) m.cyl(x, y0 + y, z0 + z, q, 0.03, "z", t, 14); m.cyl(-0.2, y0 + 0.25, z0 - 0.23, 0.075, 0.12, "z", C.alu, 14); m.cyl(0.19, y0 + 0.25, z0 - 0.25, 0.055, 0.1, "z", C.cast, 12);
      const b = [[0, -0.115], [-0.1, -0.05], [-0.27, 0.2], [-0.21, 0.31], [-0.03, 0.27], [0.12, 0.3], [0.24, 0.27], [0.235, 0.2], [0.17, 0.07], [0.09, -0.05]]; for (let i = 0; i < b.length; i++) { const p = b[i], q = b[(i + 1) % b.length]; bar(m, at(p[0], p[1], -0.352), at(q[0], q[1], -0.352), 0.02, P.black, [0, 0, 1], 0.006, 0.004); }
      m.cyl(0.24, y0 + 0.43, z0 - 0.17, 0.026, 0.03, "y", P.black, 10); m.tube([at(-0.26, 0.3, -0.08), at(-0.27, 0.42, -0.1), at(-0.27, 0.45, -0.1)], 0.005, C.yellow, 4); m.tube(span(0, 1, 8).map(t => at(-0.27 + Math.cos(t * TAU) * 0.018, 0.468 + Math.sin(t * TAU) * 0.018, -0.1)), 0.005, C.yellow, 4);
      // hoses and wires
      m.tube([at(0.3, 0.3, -0.44), at(0.24, 0.33, -0.38), at(0.1, 0.27, -0.36), at(0, 0.24, -0.33)], 0.021, P.black, 7); m.tube([at(0.2, 0.36, 0.26), at(0.17, 0.44, 0.1), at(0.2, 0.42, -0.1), at(0.12, 0.44, -0.24)], 0.009, P.black, 5); m.tube([at(-0.16, 0.4, 0.24), at(-0.32, 0.43, 0.3), at(-0.45, 0.4, 0.3)], 0.009, C.steel, 5); }
    // radiator, up behind the grate
    { const c = [0, 0.43, -1.835], q = (x, y, z) => { const a = -0.12, Y = y * Math.cos(a) - z * Math.sin(a), Z = y * Math.sin(a) + z * Math.cos(a); return [x, c[1] + Y, c[2] + 0.02 - Z]; }, slab = (x0, x1, y1, y2, a, b, t) => { const v = [[x0, y1], [x1, y1], [x1, y2], [x0, y2]], o = q((x0 + x1) / 2, (y1 + y2) / 2, (a + b) / 2); m.q4(...v.map(p => q(p[0], p[1], a)), t, o); m.q4(...v.map(p => q(p[0], p[1], b)), t, o); for (let i = 0; i < 4; i++) { const e = v[i], f = v[(i + 1) % 4]; m.q4(q(e[0], e[1], a), q(f[0], f[1], a), q(f[0], f[1], b), q(e[0], e[1], b), t, o); } };
      slab(-0.35, 0.35, -0.21, 0.19, -0.02, 0.03, C.fins); slab(-0.36, 0.36, 0.19, 0.235, -0.028, 0.035, C.alu); slab(-0.36, 0.36, -0.25, -0.21, -0.028, 0.035, C.alu); if (hi) { slab(-0.3, 0.3, -0.19, 0.17, -0.055, -0.02, P.black); m.disc(q(0.25, 0.235, 0.004), [0, 1, 0], 0.026, 0.018, C.alu, C.alu, 10); } }
    // brake booster and the two little tanks
    m.cyl(-0.42, 0.655, -1.035, 0.112, 0.1, "z", P.black, hi ? 18 : 7); m.cyl(-0.42, 0.655, -1.16, 0.03, 0.16, "z", C.alu, hi ? 10 : 5); if (hi) { m.cyl(-0.42, 0.725, -1.15, 0.036, 0.07, "y", C.cream, 10); m.cyl(-0.42, 0.768, -1.15, 0.032, 0.02, "y", P.black, 10); m.cyl(-0.28, 0.72, -1.04, 0.026, 0.06, "y", C.cream, 10); m.cyl(-0.28, 0.757, -1.04, 0.024, 0.016, "y", P.black, 10); }
  }

  // ---------------------------------------------------------------- his dash, for cockpit.js
  // a box he built and sprayed with bedliner. orange plate with five yellow gauges on your side, a panel in the middle that runs down to the console, and nothing much on the other side.
  // k is cockpit.js's own tools. pictures come off one sheet, 512 x 384, that `gauges` draws
  function dash({ m, T, f, cx, grid, pad, lump, limb, tie, on }) {
    const { x, E, HW, hub, ax, up, wr, yT, zL, fl } = f, cy = E[1] - 0.62, Z = zL, F0 = 0.004, q = (a, b, c, d, t, o) => m.q4(a, b, c, d, t, o);
    // a round picture, and a flat one. u, v and r are on the sheet
    const pic = (X, y, z, r, u, v, R, n = 20) => { const at = (a, k) => [[X + Math.cos(a) * r * k, y + Math.sin(a) * r * k, z], [(u + Math.cos(a) * R * k) / 512, 1 - (v - Math.sin(a) * R * k) / 384]]; for (let i = 0; i < n; i += 2) { const p = [[0, 0], [i, 1], [i + 1, 1], [i + 2, 1]].map(([a, k]) => at(a / n * TAU, k)); m.q4(...p.map(e => e[0]), T.screen, [X, y, z - 1], ...p.map(e => e[1])); } };
    const plate = (l, z, t) => { const c = [0, 1].map(i => l.reduce((a, p) => a + p[i], 0) / l.length); l.forEach((p, i) => { const e = l[(i + 1) % l.length]; m.tri3([...c, z], [...p, z], [...e, z], t, [...c, z - 1]); }); }, bolt = (X, y, z = Z + F0) => m.disc([X, y, z], [0, 0, 1], 0.0045, 0.002, T.chrome, T.chrome, 6);
    // the box: a flat top back to the glass, then a face that's deep on your side, deepest in the middle and shallow on the other
    const c0 = cx - 0.125, c1 = cx + 0.125, lip = yT - 0.004; grid((u, v) => { const X = mix(-HW, HW, u), p = f.dash(X, 0); return v > 0.99 ? [X, lip, Z] : [X, mix(p[1], yT, Math.min(1, v * 1.6)), mix(p[2], Z - 0.006, v)]; }, 14, 4, T.top, (u, v) => [0, yT - 1, Z]);
    for (const [a, b, h, back] of [[-HW, c0, 0.205, 0.22], [c0, c1, lip - cy + 0.02, 0.1], [c1, HW, 0.135, 0.26]]) { const y = lip - h, o = [(a + b) / 2, lip - h / 2, Z - 0.1]; q([a, lip, Z], [b, lip, Z], [b, y, Z], [a, y, Z], T.top, o); q([a, y, Z], [b, y, Z], [b, y, Z - back], [a, y, Z - back], T.top, o); for (const X of [a, b]) q([X, lip - 0.02, Z], [X, y, Z], [X, y, Z - back], [X, lip - 0.02, Z - back], T.top, o); }
    q([-HW, yT - 0.1, Z - 0.2], [HW, yT - 0.1, Z - 0.2], [HW, fl, Z - 0.29], [-HW, fl, Z - 0.29], T.floor, [0, 0, Z - 9]);
    for (const X of [c0 + 0.0, c0 - 0.004]) q([X, lip, Z + 0.001], [X + 0.003, lip, Z + 0.001], [X + 0.003, lip - 0.2, Z + 0.001], [X, lip - 0.2, Z + 0.001], T.black, [X, lip, 0 - 9]);
    // the orange plate, corners clipped. fuel, water, speed, revs, oil
    const py = yT - 0.108, ph = 0.072, L = x - 0.302, W = x + 0.2, k = 0.03; plate([[L + k, py + ph], [W - k, py + ph], [W, py + ph - k], [W, py - ph + k], [W - k, py - ph], [L + k, py - ph], [L, py - ph + k], [L, py + ph - k]], Z + F0, T.paint);
    for (const [X, r, u, v, R] of [[-0.262, 0.030, 424, 48, 46], [-0.187, 0.030, 424, 146, 46], [-0.082, 0.049, 94, 94, 92], [0.034, 0.049, 282, 94, 92], [0.130, 0.030, 48, 208, 46]]) { m.disc([x + X, py, Z + F0], [0, 0, 1], r + 0.005, 0.012, T.chrome, T.chrome, 24, r + 0.002); pic(x + X, py, Z + F0 + 0.0135, r, u, v, R); }
    for (const X of [-0.272, -0.225, -0.14, -0.024, 0.094, 0.172]) for (const e of [-1, 1]) bolt(x + X, py + e * (ph - 0.011)); pic(x + 0.226, py - 0.01, Z + 0.006, 0.007, 350, 290, 20, 10);
    // the middle: ignition, the big red kill switch, then sockets, knobs and five lit switches
    { const z = Z + F0, a = cx - 0.057, b = cx + 0.062, y = lip - 0.062; m.box(a, y - 0.036, Z, 0.074, 0.074, 0.008, T.black); m.box(b, y - 0.03, Z, 0.062, 0.062, 0.008, T.black); pic(a - 0.02, y + 0.014, z + 0.002, 0.0095, 290, 290, 20, 12); limb([[a + 0.004, y + 0.014, z], [a + 0.006, y + 0.018, z + 0.02]], [0.0035, 0.0045], T.chrome); m.disc([a + 0.004, y - 0.018, z], [0, 0, 1], 0.014, 0.006, T.chrome, T.chrome, 16); m.disc([a + 0.004, y - 0.018, z + 0.006], [0, 0, 1], 0.0115, 0.004, T.red, T.red, 16);
      m.disc([b, y, z], [0, 0, 1], 0.017, 0.006, T.chrome, T.chrome, 16); m.disc([b + 0.005, y, z + 0.006], [0, 0, 1], 0.014, 0.014, T.red, T.red, 14, 0.012); pad(b - 0.012, y + 0.002, z + 0.013, 0.02, 0.006, 0.006, T.red, 0.5); for (const e of [-1, 1]) for (const g of [-1, 1]) bolt(b + e * 0.026, y + 0.001 + g * 0.026);
      const w = 0.094, by = lip - 0.178, t = by + 0.031; m.box(cx + 0.006, by - 0.056, Z, w * 2, 0.112, 0.008, T.black); for (const X of [-0.062, -0.008]) { m.disc([cx + X, t, z], [0, 0, 1], 0.019, 0.006, T.vent, T.vent, 16); m.disc([cx + X, t, z + 0.006], [0, 0, 1], 0.012, 0.003, T.face, T.face, 14); } m.disc([cx + 0.058, t, z], [0, 0, 1], 0.019, 0.005, T.vent, T.vent, 16); pic(cx + 0.058, t, z + 0.006, 0.0155, 456, 312, 50, 16);
      for (let i = 0; i < 5; i++) { const X = cx - 0.062 + i * 0.034; m.disc([X, by - 0.003, z], [0, 0, 1], 0.0075, 0.014, T.vent, T.vent, 10, 0.006); const y0 = by - 0.05, y1 = by - 0.014, s = 0.0145, u0 = (4 + i * 50) / 512, u1 = (48 + i * 50) / 512, v0 = 1 - 364 / 384, v1 = 1 - 260 / 384, o = [X, by, z - 1]; q([X - s, y0, z + 0.004], [X + s, y0, z + 0.004], [X + s, y0, z - 0.004], [X - s, y0, z - 0.004], T.vent, [X, by, z]); m.q4([X - s, y0, z + 0.004], [X + s, y0, z + 0.004], [X + s, y1, z + 0.009], [X - s, y1, z + 0.009], T.screen, o, [u0, v0], [u1, v0], [u1, v1], [u0, v1]); q([X - s, y1, z + 0.009], [X + s, y1, z + 0.009], [X + s, y1, z - 0.004], [X - s, y1, z - 0.004], T.vent, [X, by, z]); } }
    // console, more bedliner. a gray ball on a short stick, the hand brake, and a hole he hasn't filled yet
    { const w = 0.115, z1 = E[2] + 0.28, o = [cx, cy - 0.2, (Z + z1) / 2]; q([cx - w, cy, Z - 0.05], [cx + w, cy, Z - 0.05], [cx + w, cy, z1], [cx - w, cy, z1], T.top, o); for (const e of [-1, 1]) q([cx + e * w, cy, Z - 0.05], [cx + e * w, cy, z1], [cx + e * w, fl, z1], [cx + e * w, fl, Z - 0.05], T.top, o); q([cx - w, cy, z1], [cx + w, cy, z1], [cx + w, fl, z1], [cx - w, fl, z1], T.top, o);
      const s = [cx - 0.02, cy, Z + 0.13]; m.disc(s, [0, 1, 0], 0.036, 0.002, T.black, T.vent, 18); limb([s, [s[0], cy + 0.03, s[2]]], [0.024, 0.013], T.vent); limb([[s[0], cy + 0.03, s[2]], [s[0] - 0.003, cy + 0.075, s[2] + 0.006]], [0.007, 0.006], T.chrome); lump([s[0] - 0.004, cy + 0.093, s[2] + 0.008], [0.026, 0, 0], [0, 0.026, 0], [0, 0, 0.026], T.metal, 1); m.disc([cx - 0.02, cy, Z + 0.27], [0, 1, 0], 0.036, 0.002, T.black, T.vent, 18);
      limb([[cx + 0.07, cy + 0.01, Z + 0.36], [cx + 0.07, cy + 0.045, Z + 0.27], [cx + 0.07, cy + 0.07, Z + 0.19]], [0.017, 0.015, 0.013], T.vent); }
    // the wheel. suede, three fat spokes, red stitching around the inside, six bolts and a plain button
    limb([on(0, 0, -0.02), on(0, 0, -0.24)], [0.024, 0.024], T.vent); tie(1, () => {
      const rm = 0.0165; grid((u, v) => { const a = u * TAU, b = v * TAU; return on(wr + Math.cos(b) * rm, a, Math.sin(b) * rm); }, 40, 9, T.wheel, u => on(wr, (u + 0.0125) * TAU)); grid((u, v) => { const b = 2.55 + v * 0.13; return on(wr + Math.cos(b) * (rm + 0.0006), u * TAU, Math.sin(b) * (rm + 0.0006)); }, 40, 1, T.red, u => on(wr, (u + 0.0125) * TAU));
      for (const a of [-Math.PI / 2, Math.PI / 2, Math.PI]) grid((u, v) => { const r = mix(0.036, wr - 0.004, u), w = mix(0.027, 0.03, u) + 0.024 * Math.pow(u, 5), e = (v - 0.5) * 2; const p = on(r, a, mix(-0.012, 0.004, u) - 0.004 * e * e), s = on(1, a + Math.PI / 2), d = [0, 1, 2].map(i => s[i] - hub[i]); return p.map((n, i) => n + d[i] * e * w); }, 8, 4, (u) => u < 0.45 ? T.face : T.wheel, on(0, 0, -1));
      m.disc(on(0, 0, -0.022), ax, 0.047, 0.026, T.black, T.face, 24, 0.044); m.disc(on(0, 0, 0.004), ax, 0.026, 0.005, T.chrome, T.chrome, 20, 0.025); m.disc(on(0, 0, 0.009), ax, 0.0225, 0.003, T.black, T.black, 18, 0.018); for (let i = 0; i < 6; i++) m.disc(on(0.035, (i + 0.5) / 6 * TAU, 0.004), ax, 0.0042, 0.003, T.chrome, T.chrome, 6);
    });
  }

  // way off there's no real inside, so this is what you see in there with the top down
  function tub(m) { m.q4([-0.7, 0.72, -0.5], [0.7, 0.72, -0.5], [0.7, 0.72, 0.64], [-0.7, 0.72, 0.64], C.dark, [0, 0, 0]); m.box(0, 0.8, -0.44, 1.36, 0.14, 0.2, C.dark); for (const k of [-1, 1]) m.box(k * 0.35, 0.86, 0.2, 0.42, 0.3, 0.12, C.seal); }

  // ---------------------------------------------------------------- putting it up and down
  // v.down is where you want it, v.top is how far along it is. it's in SAVE, so it's how you left it next time
  const TAKES = 2.6;
  function flip(v) { if (!v || v.type !== "ratrod" || v.dead) return false; v.down = v.down ? 0 : 1; if (!v.away) { SAVE.top = v.down; save(); } SFX.roof(v); return true; }
  function step(dt) { for (const v of cars) if (v.type === "ratrod") { if (v.down === undefined) v.top = v.down = v.away ? 0 : SAVE.top ? 1 : 0; if (v.top !== v.down) v.top = clamp(v.top + Math.sign(v.down - v.top) * dt / TAKES, 0, 1); } }
  hooks.step.push(step);

  return {
    dash, soft, FOLD, flip, on: () => car !== player && car.type === "ratrod",
    cab: m => roof(m, false),      // for cockpit.js, so the inside has the same windows
    geometry(hi = true) {
      const m = new Car(hi); m.half = VEH.ratrod.wid / 2; shell(m); m.piece("stay", () => { tail(m); top(m); front(m); engine(m); if (!hi) tub(m); }); { const d = [0.3, 0.872, -0.6, 0.545]; m.cuts = [[WRECK.Z.left, -9, -0.6, ...d], [WRECK.Z.right, 0.6, 9, ...d], [WRECK.Z.trunk, -0.64, 0.64, 0.7, 1.1, 0.85, 1.555]]; }
      const st = { n: 10, seg: 32, rim: 0.688, col: C.rim, fat: 0.010, fat2: 0.011, rot: hex(0x4b3c33), deep: 0.075 }; m.wheel(F.z, F.r, F.w, F.x + F.w / 2, { ...st, cal: C.alu }); m.wheel(R.z, R.r, R.w, R.x + R.w / 2, { ...st, rim: 0.665, deep: 0.05 });
      return m.done();
    },
  };
})();
