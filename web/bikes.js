// the dirt bike, the quad, the two motorcycles, the scooter and the minibike: what they look like, how the rider sits on one, and how they lean. riders.js has the ones out in a bunch, the rest are just in traffic.
// made from numbers like the rest (cars.js is the toolbox). z is minus at the nose, y 0 is the ground. no real makes, no badges, keep it that way.
"use strict";
const BIKES = (() => {
  const { Car, crv, mix, span } = CARS, P = PART, { hex } = SXS, sq = (v, k) => Math.sign(v) * Math.pow(Math.abs(v), k);
  const C = { plas: hex(0x222325), dark: hex(0x121213), seat: hex(0x18181a), motor: hex(0x3c3e40), steel: hex(0x8d9094), gold: hex(0xb8862e), red: hex(0xc22018), pipe: hex(0x6e655c), grip: hex(0x0c0c0d), num: hex(0xe9e6dc), ink: hex(0x141416), chain: hex(0x4a4640), hide: hex(0x2a1d15) };
  const both = f => { for (const k of [1, -1]) f(k); };
  // what steers does it around a line that leans back, like real forks. shaders.js knows the same slant. hub is the bottom of that line
  const RAKE = [0.891, 0.454], KIND = {
    dirtbike: { hub: [0, 0.35, -0.74], rear: [0, 0.33, 0.74], grip: [0.35, 1.215, -0.235], peg: [0.2, 0.40, 0.17], sit: [0, 0.965, 0.22], bar: 0.93, top: 0.42, lean: 0.78, wheelie: 0.72, lamp: [0.98, -0.62], tail: [0.93, 1.03] },
    quad: { hub: [0, 0.44, -0.55], rear: [0, 0.27, 0.6], grip: [0.35, 1.085, -0.16], peg: [0.31, 0.36, 0.06], sit: [0, 0.80, 0.27], bar: 0.62, top: 0.34, lean: 0, wheelie: 0.5, lamp: [0.72, -0.94], tail: [0.72, 0.93] },
    // feet out front, laid back, nose stays down. sits: nobody stands up on one of these
    possum: { hub: [0, 0.33, -0.86], rear: [0, 0.32, 0.76], grip: [0.40, 1.27, -0.12], peg: [0.26, 0.31, -0.40], sit: [0, 0.70, 0.33], bar: 0.84, top: 0.4, lean: 0.55, wheelie: 0, sits: 1, lamp: [0.80, -0.75], tail: [0.62, 1.05] },
    // folded up over the tank
    badidea: { hub: [0, 0.30, -0.70], rear: [0, 0.31, 0.66], grip: [0.31, 0.90, -0.30], peg: [0.19, 0.42, 0.34], sit: [0, 0.80, 0.30], bar: 0.66, top: 0.4, lean: 0.85, wheelie: 0.6, sits: 1, hunch: 0.88, lamp: [0.78, -0.86], tail: [0.86, 0.98] },
    // knees together, feet flat on the floor
    scooter: { hub: [0, 0.215, -0.66], rear: [0, 0.215, 0.56], grip: [0.30, 0.985, -0.22], peg: [0.11, 0.275, -0.16], sit: [0, 0.725, 0.36], bar: 0.80, top: 0.5, lean: 0.55, wheelie: 0, sits: 1, lamp: [0.86, -0.42], tail: [0.62, 0.86] },
    // knees up around your ears
    minibike: { hub: [0, 0.19, -0.43], rear: [0, 0.19, 0.43], grip: [0.29, 0.86, -0.08], peg: [0.22, 0.20, 0.02], sit: [0, 0.555, 0.24], bar: 0.70, top: 0.5, lean: 0.6, wheelie: 0.7, sits: 1, lamp: [0.64, -0.36], tail: [0.50, 0.55] },
  };
  // nobody rides in their church clothes
  const ROUGH = ["tee", "tee", "gym", "gym", "overall", "stripes", "long", "jeans", "shorts"], DRESS = { dirtbike: ROUGH, quad: ROUGH, minibike: ROUGH, possum: ["dad", "jeans", "jeans", "overall", "tee", "long"], badidea: ["tee", "gym", "long", "track", "jeans"], scooter: ["polo", "plant", "stripes", "sunday", "tank", "shorts", "tee", "suit"] };
  const slant = (hub, s, o = 0) => [0, hub[1] + RAKE[0] * s + RAKE[1] * o, hub[2] + RAKE[1] * s - RAKE[0] * o];      // s up that line, o out in front of it

  // ---------------------------------------------------------------- shapes
  // rings joined up. each one is [middle, half width, half height] and they stand square to z unless it's told otherwise
  function loft(m, l, part, seg = 10, k = 0.7, cap = true) {
    const N = m.hi ? seg : Math.max(5, seg >> 1), ring = l.map(([[x, y, z], w, h]) => Array.from({ length: N + 1 }, (_, i) => { const a = (i + 0.5) / N * TAU; return [x + w * sq(Math.cos(a), k), y + h * sq(Math.sin(a), k), z]; }));
    for (let i = 0; i + 1 < l.length; i++) { const o = [0, 1, 2].map(e => (l[i][0][e] + l[i + 1][0][e]) / 2); for (let j = 0; j < N; j++) m.q4(ring[i][j], ring[i][j + 1], ring[i + 1][j + 1], ring[i + 1][j], typeof part === "function" ? part(i, (j + 1) / N) : part, o); }
    if (cap) for (const [i, d] of [[0, -1], [l.length - 1, 1]]) for (let j = 0; j < N; j++) m.tri3(l[i][0], ring[i][j], ring[i][j + 1], typeof part === "function" ? part(Math.min(i, l.length - 2), 0.5) : part, [l[i][0][0], l[i][0][1], l[i][0][2] - d]);
  }
  // a pipe that gets fatter and thinner
  function pipe(m, l, part, seg = 9) {
    const N = m.hi ? seg : 4, ring = l.map(([p, r], i) => { const a = l[Math.max(0, i - 1)][0], b = l[Math.min(l.length - 1, i + 1)][0], n = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), d = [0, 1, 2].map(e => (b[e] - a[e]) / n), q = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], c = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; let u = c(q, d); const ul = Math.hypot(...u); u = u.map(v => v / ul); const w = c(d, u); return Array.from({ length: N + 1 }, (_, k) => { const s = Math.sin(k / N * TAU) * r, t = Math.cos(k / N * TAU) * r; return p.map((v, e) => v + u[e] * t + w[e] * s); }); });
    for (let i = 0; i + 1 < l.length; i++) for (let k = 0; k < N; k++) m.q4(ring[i][k], ring[i][k + 1], ring[i + 1][k + 1], ring[i + 1][k], part, l[i][0].map((v, e) => (v + l[i + 1][0][e]) / 2));
  }
  // a coil spring from a to b, around a shock
  function coil(m, a, b, r, n, part) { m.tube([a, b], r * 0.42, C.steel, 6); if (!m.hi) return m.tube([a.map((v, i) => mix(v, b[i], 0.15)), a.map((v, i) => mix(v, b[i], 0.9))], r, part, 4); const T = n * 8, d = a.map((v, i) => b[i] - v), L = Math.hypot(...d), u = [1, 0, 0], w = [0, d[2] / L, -d[1] / L]; m.tube(Array.from({ length: T + 1 }, (_, i) => { const t = i / T, q = i / 8 * TAU, k = 0.12 + t * 0.8; return a.map((v, e) => v + d[e] * k + (u[e] * Math.cos(q) + w[e] * Math.sin(q)) * r); }), 0.0075, part, 4); }
  // one skinny wheel down the middle: knobs, a rim, and wires out to it
  // street is a smooth round tire. it's how many fat spokes it's got, or 1 for wires
  function hoop(m, z, r, w, front, rim, street) {
    const s0 = m.p.length / 3, hi = m.hi, seg = hi ? 30 : 12, T = P.rubber, h = w / 2, in_ = r - 0.085, y = r;
    if (street) m.lathe(0, 1, y, z, (hi ? [-1, -0.92, -0.62, -0.2, 0.2, 0.62, 0.92, 1] : [-1, -0.7, 0.7, 1]).map(u => [u * h * (Math.abs(u) === 1 ? 0.7 : 1), Math.abs(u) === 1 ? in_ : r - 0.06 * Math.pow(Math.abs(u), 2.6), T]), seg); else m.lathe(0, 1, y, z, hi ? [[-h * 0.55, in_, T], [-h, r - 0.05, T], [-h * 0.86, r - 0.022, T], [-h * 0.4, r - 0.012, T], [h * 0.4, r - 0.012, T], [h * 0.86, r - 0.022, T], [h, r - 0.05, T], [h * 0.55, in_, T]] : [[-h * 0.6, in_, T], [-h, r - 0.04, T], [-h * 0.5, r, T], [h * 0.5, r, T], [h, r - 0.04, T], [h * 0.6, in_, T]], seg);
    m.lathe(0, 1, y, z, [[h * 0.55, in_, rim], [h * 0.5, in_ - 0.02, rim], [-h * 0.5, in_ - 0.02, rim], [-h * 0.55, in_, rim]], seg);
    const at = (x, q, a) => [x, y + Math.cos(a) * q, z + Math.sin(a) * q];
    if (hi && !street) for (let i = 0; i < 28; i++) for (const [x, xw, d] of i & 1 ? [[0, 0.3, 0]] : [[-0.62, 0.24, 0.008], [0.62, 0.24, 0.008]]) { const a = i / 28 * TAU, c = 0.052, R = r - d, X0 = (x - xw) * h, X1 = (x + xw) * h, o = at(x * h, r - 0.06, a); m.q4(at(X0, R, a - c), at(X1, R, a - c), at(X1, R, a + c), at(X0, R, a + c), T, o); for (const e of [-c, c]) m.q4(at(X0, R, a + e), at(X1, R, a + e), at(X1, r - 0.03, a + e * 1.2), at(X0, r - 0.03, a + e * 1.2), T, o); for (const X of [X0, X1]) m.q4(at(X, R, a - c), at(X, R, a + c), at(X, r - 0.035, a + c), at(X, r - 0.035, a - c), T, o); }
    m.cyl(0, y, z, 0.034, 0.15, "x", C.steel, hi ? 10 : 5); if (street > 1) for (let i = 0; i < street; i++) { const a = i / street * TAU, c = 0.13; for (const e of [1, -1]) m.q4(at(e * 0.035, 0.03, a - c * 2), at(e * 0.035, 0.03, a + c * 2), at(e * 0.022, in_, a + c), at(e * 0.022, in_, a - c), rim, [-e, y, z]); if (hi) for (const e of [1, -1]) m.q4(at(-0.03, 0.03, a + e * c * 2), at(0.03, 0.03, a + e * c * 2), at(0.022, in_, a + e * c), at(-0.022, in_, a + e * c), rim, at(0, 0.1, a)); }
    const n = street > 1 ? 0 : hi ? 24 : 6; for (let i = 0; i < n; i++) { const a = i / n * TAU, e = i & 1 ? 1 : -1; m.tube([at(e * 0.05, 0.03, a + (i & 2 ? 0.5 : -0.5)), at(0, in_ - 0.015, a)], hi ? 0.0028 : 0.006, C.steel, 3); }
    // the brake, and a sprocket on the other side out back
    if (street && front) m.disc([0.066, y, z], [1, 0, 0], 0.15, 0.004, C.steel, C.steel, 16); const X = front ? -0.066 : 0.066; m.disc([X, y, z], [Math.sign(X), 0, 0], street && front ? 0.15 : front ? 0.125 : 0.105, 0.004, C.steel, C.steel, 16); if (!front) m.disc([-0.064, y, z], [-1, 0, 0], 0.1, 0.005, C.gold, C.gold, 16);
    m.w.push([s0, m.p.length / 3, 0, r, z, front ? 3 : 0]);
  }
  // everything made in f turns with the bars
  const steers = (m, hub, f) => { const s = m.p.length / 3; f(); m.w.push([s, m.p.length / 3, ...hub, 2]); };
  function bars(m, hub, s, grip, pad, tube = C.steel) {
    const c = slant(hub, s), g = grip; both(k => { m.tube([[k * 0.04, c[1], c[2]], [k * 0.12, c[1] + 0.004, c[2]], [k * (g[0] - 0.14), g[1] - 0.008, mix(c[2], g[2], 0.5)], [k * (g[0] - 0.08), g[1], g[2] - 0.025], [k * (g[0] + 0.065), g[1], g[2] + 0.02]], 0.0125, tube, 7); m.tube([[k * (g[0] - 0.065), g[1], g[2] - 0.021], [k * (g[0] + 0.065), g[1], g[2] + 0.02]], 0.019, C.grip, 8); if (m.hi && pad !== null) { m.tube([[k * 0.25, g[1] - 0.004, g[2] - 0.045], [k * 0.29, g[1] - 0.008, g[2] - 0.075], [k * 0.40, g[1] - 0.014, g[2] - 0.05]], 0.006, C.steel, 5); m.tube([[k * 0.26, g[1] - 0.01, g[2] - 0.03], [k * 0.17, g[1] - 0.05, g[2] - 0.10], [k * 0.06, c[1] - 0.14, c[2] - 0.05]], 0.005, C.dark, 4); } });
    if (pad !== null) m.tube([[-0.19, g[1] - 0.012, mix(c[2], g[2], 0.42)], [0.19, g[1] - 0.012, mix(c[2], g[2], 0.42)]], 0.008, C.steel, 5); if (pad !== null) loft(m, [[[-0.0, g[1] - 0.012, mix(c[2], g[2], 0.42) - 0.03], 0.085, 0.022], [[0, g[1] - 0.012, mix(c[2], g[2], 0.42) + 0.03], 0.085, 0.022]], pad, 8, 0.6);
  }
  // a big number on a plate, out of strokes. it's anybody's guess what it means
  const SEG = { 4: "bcfg", 0: "abcdef", 9: "abcdfg", 7: "abc", 2: "abdeg" }, LINE = { a: [0, 1, 1, 1], b: [1, 0.5, 1, 1], c: [1, 0, 1, 0.5], d: [0, 0, 1, 0], e: [0, 0, 0, 0.5], f: [0, 0.5, 0, 1], g: [0, 0.5, 1, 0.5] };
  function number(m, text, at, w, h, gap) { if (!m.hi) return; const t = 0.24 * w; [...text].forEach((ch, i) => { const u0 = (i - (text.length - 1) / 2) * (w + gap) - w / 2; for (const s of SEG[ch]) { const [a, b, c, d] = LINE[s], x0 = u0 + a * w, x1 = u0 + c * w, y0 = (b - 0.5) * h, y1 = (d - 0.5) * h, e = t / 2, q = a === c ? [[x0 - e, y0 - e], [x0 + e, y0 - e], [x0 + e, y1 + e], [x0 - e, y1 + e]] : [[x0 - e, y0 - e], [x1 + e, y0 - e], [x1 + e, y0 + e], [x0 - e, y0 + e]]; const pts = q.map(([u, v]) => at(u, v)), o = at(0, 0, -1); m.q4(...pts, C.ink, o); } }); }

  // ---------------------------------------------------------------- the dirt bike
  function dirtbike(m) {
    const K = KIND.dirtbike, H = K.hub, hi = m.hi, A = (s, o, x = 0) => { const p = slant(H, s, o); p[0] = x; return p; };
    hoop(m, H[2], 0.35, 0.085, 1, C.steel); hoop(m, K.rear[2], 0.33, 0.12, 0, C.steel);
    // forks, fender, the plate and the bars
    steers(m, H, () => {
      both(k => { m.tube([A(-0.04, 0, k * 0.098), A(0.44, 0, k * 0.098)], 0.027, C.dark, 10); m.tube([A(0.40, 0, k * 0.098), A(0.87, 0, k * 0.098)], 0.031, C.gold, 10); if (hi) { m.tube([A(0.38, 0, k * 0.098), A(0.45, 0, k * 0.098)], 0.034, C.dark, 10); m.disc(A(0, 0, k * 0.09), [k, 0, 0], 0.022, 0.04, C.steel, C.dark, 8); } const g = [A(-0.02, 0.05, k * 0.128), A(0.2, 0.052, k * 0.13), A(0.38, 0.042, k * 0.128)]; m.tube(g, 0.026, P.paint, 5); });
      for (const s of [0.62, 0.84]) loft(m, [[A(s, 0.055), 0.135, 0.024], [A(s, -0.055), 0.125, 0.024]], C.steel, 8, 0.6);
      m.tube([A(0.60, -0.02), A(0.94, 0)], 0.024, C.dark, 8); bars(m, H, K.bar, K.grip, P.paint);
      // the front fender, way up over the tire, kicked up at the tip
      const n = hi ? 12 : 5, top = crv([[-1.17, 0.845], [-1.0, 0.862], [-0.78, 0.875], [-0.6, 0.86], [-0.42, 0.80]]), wide = crv([[-1.17, 0.028], [-1.05, 0.066], [-0.85, 0.088], [-0.62, 0.078], [-0.42, 0.05]]), row = z => [-1, -0.72, 0, 0.72, 1].map(u => [u * wide(z), top(z) - Math.abs(u) ** 3 * 0.045, z]), zs = span(-1.17, -0.42, n);
      for (let i = 0; i < n; i++) { const a = row(zs[i]), b = row(zs[i + 1]); for (let j = 0; j < 4; j++) { const o = [0, 0.4, zs[i]], d = p => [p[0], p[1] - 0.008, p[2]]; m.q4(a[j], a[j + 1], b[j + 1], b[j], P.paint, o); m.q4(d(a[j]), d(a[j + 1]), d(b[j + 1]), d(b[j]), C.plas, [0, 2, zs[i]]); } }
      // number plate with a little lamp under it
      const pl = [[-0.075, 0.585], [-0.112, 0.70], [-0.112, 0.86], [-0.085, 0.93], [0.085, 0.93], [0.112, 0.86], [0.112, 0.70], [0.075, 0.585]], f = (x, s) => A(s, 0.10 - x * x * 3, x), c = f(0, 0.76); for (let i = 0; i < pl.length; i++) { const a = pl[i], b = pl[(i + 1) % pl.length]; m.tri3(c, f(...a), f(...b), C.num, A(0.76, -1)); m.tri3(A(0.76, 0.09), A(a[1], 0.09 - a[0] * a[0] * 3, a[0]), A(b[1], 0.09 - b[0] * b[0] * 3, b[0]), C.plas, A(0.76, 2)); }
      number(m, "409", (u, v, o = 0) => A(0.80 + v, 0.104 - u * u * 3 + o, -u), 0.036, 0.10, 0.018); { const q = A(0.655, 0.098); m.disc(q, [0, 0.2, -1], 0.042, 0.012, P.gun, P.gun, 14); m.disc([q[0], q[1] + 0.002, q[2] - 0.012], [0, 0.2, -1], 0.034, 0.006, P.lens, P.head, 14); }
    });
    // the frame
    const t = (l, r = 0.017, part = C.steel) => m.tube(l, r, part, 7); t([A(0.80, -0.02), [0, 0.90, -0.10], [0, 0.80, 0.18]], 0.026); both(k => { t([A(0.62, -0.02, k * 0.02), [k * 0.05, 0.46, -0.33], [k * 0.075, 0.285, -0.20], [k * 0.08, 0.27, 0.10], [k * 0.085, 0.42, 0.22], [k * 0.08, 0.72, 0.20], [k * 0.03, 0.82, 0.12]]); t([[k * 0.055, 0.79, 0.18], [k * 0.06, 0.90, 0.72]], 0.012, C.dark); t([[k * 0.075, 0.56, 0.23], [k * 0.06, 0.87, 0.62]], 0.012, C.dark); });
    // swingarm, shock, chain
    both(k => pipe(m, [[[k * 0.07, 0.44, 0.20], 0.034], [[k * 0.088, 0.42, 0.42], 0.032], [[k * 0.088, 0.335, 0.70], 0.026], [[k * 0.088, 0.325, 0.80], 0.024]], C.steel, 8)); m.box(0, 0.40, 0.36, 0.15, 0.06, 0.06, C.steel); coil(m, [0, 0.40, 0.33], [0, 0.75, 0.21], 0.043, 7, C.red); both(k => m.disc([k * 0.075, 0.33, 0.74], [k, 0, 0], 0.02, 0.045, C.steel, C.dark, 8));
    for (const y of [0.052, -0.052]) m.box(-0.066, 0.41 + y - 0.006, 0.48, 0.012, 0.012, 0.001, C.chain); m.tube([[-0.066, 0.485, 0.19], [-0.066, 0.425, 0.74]], 0.007, C.chain, 4); m.tube([[-0.066, 0.395, 0.19], [-0.066, 0.235, 0.74]], 0.007, C.chain, 4);
    // the motor: cases, a leaned over jug with fins, a radiator behind each shroud
    loft(m, [[[0, 0.40, -0.21], 0.07, 0.07], [[0, 0.405, -0.16], 0.105, 0.115], [[0, 0.41, 0.02], 0.118, 0.13], [[0, 0.42, 0.14], 0.10, 0.10], [[0, 0.42, 0.20], 0.065, 0.06]], C.motor, 12, 0.55); both(k => m.disc([k * 0.112, 0.40, k > 0 ? 0.02 : -0.07], [k, 0, 0], 0.095, 0.022, C.motor, k > 0 ? C.steel : C.motor, 16, 0.075));
    { const j = s => [0, 0.52 + s * 0.97, -0.09 - s * 0.24], n = hi ? 7 : 2; m.tube([j(0), j(0.21)], 0.062, C.motor, 8); for (let i = 0; i < n; i++) { const c = j(0.02 + i / (n - 1) * 0.15); loft(m, [[[0, c[1], c[2] - 0.088], 0.082, 0.007], [[0, c[1] + 0.02, c[2] + 0.088], 0.082, 0.007]], C.steel, 6, 0.4); } m.tube([j(0.2), j(0.24)], 0.02, C.dark, 6); }
    both(k => { m.box(k * 0.115, 0.61, -0.33, 0.07, 0.24, 0.035, C.dark); });
    // the pipe. a two stroke's has that big belly on it
    pipe(m, [[[0.02, 0.60, -0.19], 0.022], [[0.05, 0.56, -0.29], 0.026], [[0.09, 0.42, -0.355], 0.036], [[0.12, 0.31, -0.27], 0.052], [[0.145, 0.32, -0.12], 0.058], [[0.15, 0.43, 0.02], 0.046], [[0.14, 0.56, 0.14], 0.030], [[0.125, 0.67, 0.30], 0.019], [[0.125, 0.715, 0.42], 0.018]], C.pipe, 12); pipe(m, [[[0.128, 0.71, 0.40], 0.02], [[0.13, 0.715, 0.425], 0.04], [[0.135, 0.79, 0.74], 0.041], [[0.136, 0.796, 0.765], 0.026]], C.steel, 12); m.tube([[0.136, 0.796, 0.76], [0.137, 0.805, 0.80]], 0.014, C.dark, 7);
    // plastic: tank, the wings on it, side plates, tail
    loft(m, [[[0, 0.90, -0.40], 0.045, 0.045], [[0, 0.905, -0.34], 0.085, 0.085], [[0, 0.905, -0.20], 0.118, 0.105], [[0, 0.905, -0.04], 0.10, 0.09], [[0, 0.905, 0.08], 0.07, 0.055]], P.paint, 12, 0.72); m.disc([0, 1.005, -0.20], [0, 1, 0], 0.03, 0.018, C.dark, C.dark, 10);
    const poly = (k, l, part, off = 0) => { const q = l.map(([x, y, z]) => [k * (x + off), y, z]), c = [0, 1, 2].map(e => q.reduce((s, p) => s + p[e], 0) / q.length); q.forEach((a, i) => { const b = q[(i + 1) % q.length]; m.tri3(c, a, b, part, [0, c[1], c[2]]); if (!off) m.tri3([c[0] - k * 0.01, c[1], c[2]], [a[0] - k * 0.006, a[1], a[2]], [b[0] - k * 0.006, b[1], b[2]], C.plas, [k * 9, c[1], c[2]]); }); };
    both(k => { m.piece(k < 0 ? "left" : "right", () => {
      poly(k, [[0.125, 0.985, -0.35], [0.11, 0.975, -0.10], [0.092, 0.94, 0.08], [0.115, 0.82, -0.04], [0.165, 0.60, -0.20], [0.185, 0.56, -0.29], [0.19, 0.64, -0.385], [0.165, 0.86, -0.42]], P.paint); poly(k, [[0.150, 0.90, -0.33], [0.112, 0.915, -0.06], [0.135, 0.80, -0.14], [0.18, 0.66, -0.34]], C.num, 0.012); if (hi) poly(k, [[0.163, 0.80, -0.35], [0.128, 0.85, -0.10], [0.135, 0.80, -0.14], [0.176, 0.68, -0.335]], C.ink, 0.016);
      const s = [[0.115, 0.90, 0.20], [0.10, 0.93, 0.46], [0.088, 0.945, 0.76], [0.10, 0.80, 0.62], [0.13, 0.64, 0.42], [0.13, 0.62, 0.26]]; poly(k, s, C.num); number(m, "409", (u, v, o = 0) => [k * (0.128 + o * 0.5 - v * 0.02), 0.785 + v, 0.42 - u * k], 0.045, 0.12, 0.022);
    }); });
    loft(m, [[[0, 0.945, 0.40], 0.10, 0.02], [[0, 0.955, 0.70], 0.105, 0.017], [[0, 0.985, 0.92], 0.085, 0.012], [[0, 1.02, 1.09], 0.045, 0.008]], P.paint, 8, 0.6); m.box(0, 0.935, 0.93, 0.08, 0.035, 0.03, P.tail);
    loft(m, [[[0, 0.965, -0.17], 0.05, 0.02], [[0, 0.955, -0.05], 0.068, 0.035], [[0, 0.935, 0.18], 0.085, 0.045], [[0, 0.945, 0.50], 0.092, 0.04], [[0, 0.975, 0.76], 0.08, 0.025], [[0, 0.985, 0.82], 0.05, 0.012]], C.seat, 12, 0.6);
    both(k => { m.box(k * 0.185, 0.355, 0.17, 0.12, 0.018, 0.05, C.steel); m.tube([[k * 0.09, 0.33, 0.14], [k * 0.14, 0.345, 0.17]], 0.012, C.dark, 5); }); m.tube([[-0.13, 0.36, 0.10], [-0.145, 0.345, -0.04], [-0.17, 0.355, -0.06]], 0.007, C.steel, 5); m.tube([[0.13, 0.33, 0.12], [0.15, 0.33, -0.02], [0.185, 0.34, -0.04]], 0.008, C.steel, 5);
  }

  // ---------------------------------------------------------------- the quad
  function quad(m) {
    const K = KIND.quad, H = K.hub, hi = m.hi, st = { col: C.dark, knob: 1, rim: 0.52, n: 4, seg: 18, fat: 0.03, fat2: 0.05 }; m.wheel(-0.60, 0.28, 0.20, 0.575, st); m.wheel(0.60, 0.27, 0.26, 0.585, st);
    steers(m, H, () => { m.tube([slant(H, -0.05), slant(H, 0.60)], 0.018, C.dark, 7); bars(m, H, K.bar, K.grip, P.paint); });
    const t = (l, r = 0.016, part = C.dark) => m.tube(l, r, part, 7); both(k => {
      t([[k * 0.10, 0.52, -0.80], [k * 0.13, 0.30, -0.72], [k * 0.14, 0.27, -0.1], [k * 0.14, 0.28, 0.35], [k * 0.11, 0.46, 0.52], [k * 0.10, 0.66, 0.70]], 0.018); t([[k * 0.10, 0.52, -0.80], [k * 0.09, 0.70, -0.45], [k * 0.08, 0.70, 0.30], [k * 0.10, 0.66, 0.70]], 0.018);
      for (const [y, y2] of [[0.30, 0.255], [0.42, 0.34]]) { t([[k * 0.13, y, -0.72], [k * 0.40, y2, -0.60]], 0.013, P.paint); t([[k * 0.13, y, -0.48], [k * 0.40, y2, -0.60]], 0.013, P.paint); } coil(m, [k * 0.33, 0.33, -0.60], [k * 0.15, 0.70, -0.57], 0.036, 6, C.red); t([[k * 0.05, 0.40, -0.52], [k * 0.40, 0.32, -0.52]], 0.009, C.steel);
      // foot wells, with the bar around the outside
      t([[k * 0.15, 0.30, -0.36], [k * 0.44, 0.32, -0.28], [k * 0.46, 0.32, 0.10], [k * 0.43, 0.32, 0.22], [k * 0.15, 0.33, 0.30]], 0.016, C.steel); m.box(k * 0.29, 0.315, -0.04, 0.24, 0.012, 0.42, C.plas); m.box(k * 0.32, 0.33, 0.06, 0.20, 0.022, 0.06, C.steel);
      m.disc([k * 0.30, 0.27, 0.60], [k, 0, 0], 0.05, 0.03, C.motor, C.motor, 10);
    });
    m.cyl(0, 0.27, 0.60, 0.025, 0.72, "x", C.steel, 8); pipe(m, [[[0, 0.36, 0.22], 0.07], [[0, 0.30, 0.50], 0.055], [[0, 0.27, 0.66], 0.06]], C.steel, 8); coil(m, [0, 0.36, 0.42], [0, 0.66, 0.22], 0.045, 6, C.red); m.disc([0.09, 0.27, 0.60], [1, 0, 0], 0.10, 0.006, C.steel, C.steel, 14);
    loft(m, [[[0, 0.42, -0.34], 0.07, 0.08], [[0, 0.42, -0.26], 0.125, 0.15], [[0, 0.42, 0.06], 0.13, 0.15], [[0, 0.42, 0.18], 0.08, 0.09]], C.motor, 12, 0.55); m.tube([[0, 0.55, -0.12], [0, 0.72, -0.16]], 0.07, C.motor, 8); if (hi) for (let i = 0; i < 5; i++) loft(m, [[[0, 0.575 + i * 0.026, -0.235], 0.09, 0.006], [[0, 0.585 + i * 0.026, -0.05], 0.09, 0.006]], C.steel, 6, 0.4); both(k => m.disc([k * 0.125, 0.41, -0.06], [k, 0, 0], 0.10, 0.02, C.steel, C.motor, 16, 0.08));
    pipe(m, [[[0.03, 0.62, -0.22], 0.022], [[0.13, 0.55, -0.30], 0.024], [[0.17, 0.48, -0.10], 0.024], [[0.16, 0.52, 0.25], 0.024], [[0.17, 0.60, 0.50], 0.026]], C.pipe, 9); pipe(m, [[[0.17, 0.60, 0.48], 0.03], [[0.17, 0.61, 0.51], 0.05], [[0.175, 0.66, 0.88], 0.05], [[0.175, 0.665, 0.905], 0.03]], C.steel, 12);
    // bodywork. fenders are one sheet each, high over the tire and down behind it
    const sheet = (rows, part, from) => { for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[0].length; j++) { const o = from(rows[i][j]), a = rows[i][j], b = rows[i + 1][j], c = rows[i + 1][j + 1], d = rows[i][j + 1], u = p => [p[0], p[1] - 0.008, p[2]]; m.q4(a, b, c, d, part, o); m.q4(u(a), u(b), u(c), u(d), C.plas, [a[0], a[1] + 9, a[2]]); } }, ns = hi ? 10 : 4;
    const fy = crv([[-0.98, 0.60], [-0.86, 0.66], [-0.62, 0.69], [-0.38, 0.65], [-0.24, 0.50]]), fw = crv([[-0.98, 0.34], [-0.80, 0.55], [-0.60, 0.60], [-0.36, 0.57], [-0.24, 0.46]]), ry = crv([[0.18, 0.60], [0.34, 0.72], [0.60, 0.755], [0.88, 0.76], [1.0, 0.74]]), rw = crv([[0.18, 0.40], [0.36, 0.57], [0.62, 0.61], [0.86, 0.54], [1.0, 0.36]]);
    m.piece("front", () => both(k => sheet(span(-0.98, -0.24, ns).map(z => [0, 0.35, 0.7, 0.93, 1].map(u => [k * mix(0.10, fw(z), u), fy(z) + 0.10 * (1 - u) ** 2 - 0.035 * u ** 8, z])), P.paint, p => [p[0] * 0.8, 0.2, -0.6])));
    m.piece("rear", () => both(k => sheet(span(0.18, 1.0, ns).map(z => [0, 0.35, 0.7, 0.93, 1].map(u => [k * mix(0.08, rw(z), u), ry(z) + 0.02 * (1 - u) - 0.04 * u ** 8, z])), P.paint, p => [p[0] * 0.8, 0.2, 0.6])));
    loft(m, [[[0, 0.60, -1.02], 0.045, 0.03], [[0, 0.64, -0.94], 0.13, 0.075], [[0, 0.70, -0.78], 0.165, 0.09], [[0, 0.77, -0.55], 0.14, 0.085], [[0, 0.80, -0.30], 0.125, 0.085], [[0, 0.80, -0.08], 0.105, 0.07], [[0, 0.785, 0.04], 0.09, 0.04]], P.paint, 12, 0.7); m.disc([0, 0.885, -0.22], [0, 1, 0], 0.032, 0.02, C.dark, C.dark, 10);
    both(k => { m.disc([k * 0.095, 0.655, -0.955], [k * 0.25, 0.1, -1], 0.048, 0.016, P.gun, P.gun, 14); m.disc([k * 0.099, 0.657, -0.971], [k * 0.25, 0.1, -1], 0.039, 0.006, P.lens, P.head, 14); const q = [[k * 0.172, 0.74, -0.70], [k * 0.145, 0.835, -0.42], [k * 0.125, 0.86, -0.16], [k * 0.13, 0.80, -0.22], [k * 0.165, 0.71, -0.60]]; for (let i = 1; i < 4; i++) m.tri3(q[0], q[i], q[i + 1], C.num, [0, 0.76, -0.4]); });
    loft(m, [[[0, 0.80, -0.08], 0.075, 0.03], [[0, 0.785, 0.06], 0.105, 0.045], [[0, 0.765, 0.30], 0.125, 0.05], [[0, 0.78, 0.62], 0.125, 0.045], [[0, 0.80, 0.78], 0.09, 0.02]], C.seat, 12, 0.6);
    m.piece("front", () => { t([[-0.20, 0.36, -0.86], [-0.15, 0.40, -1.03], [0.15, 0.40, -1.03], [0.20, 0.36, -0.86]], 0.017, C.steel); both(k => t([[k * 0.13, 0.40, -1.03], [k * 0.12, 0.54, -1.05], [k * 0.05, 0.57, -1.05], [0, 0.57, -1.05]], 0.014, C.steel)); m.box(0, 0.30, -0.88, 0.26, 0.20, 0.02, C.plas); });
    m.piece("rear", () => { t([[-0.12, 0.70, 0.80], [-0.17, 0.74, 1.0], [0, 0.75, 1.04], [0.17, 0.74, 1.0], [0.12, 0.70, 0.80]], 0.014, C.steel); m.box(0, 0.68, 0.96, 0.14, 0.04, 0.025, P.tail); });
  }
  // ---------------------------------------------------------------- the two you see in traffic
  // a fender that follows the tire. a is where it starts and stops, 0 is straight up and minus is toward the front
  function fender(m, y, z, r, w, a0, a1, part, side = 0.05) {
    const n = m.hi ? 12 : 5, us = [-1, -0.92, -0.5, 0.5, 0.92, 1], row = a => us.map(u => { const q = r - (Math.abs(u) === 1 ? side : Math.abs(u) > 0.9 ? 0.012 : 0); return [u * w, y + Math.cos(a) * q, z + Math.sin(a) * q]; }), As = span(a0, a1, n);
    for (let i = 0; i < n; i++) { const p = row(As[i]), q = row(As[i + 1]); for (let j = 0; j < 5; j++) { m.q4(p[j], p[j + 1], q[j + 1], q[j], part, [0, y, z]); if (m.hi) { const d = e => [e[0] * 0.95, y + (e[1] - y) * 0.985, z + (e[2] - z) * 0.985]; m.q4(d(p[j]), d(p[j + 1]), d(q[j + 1]), d(q[j]), C.dark, [p[j][0] * 3, y + (p[j][1] - y) * 3, z + (p[j][2] - z) * 3]); } } }
  }
  // a cylinder with fins on it, from a to b
  function jug(m, a, b, r, part) { m.tube([a, b], r * 0.78, C.dark, m.hi ? 10 : 5); const n = m.hi ? 7 : 2; for (let i = 0; i < n; i++) { const t0 = 0.12 + i / n * 0.6, p = t => a.map((v, e) => mix(v, b[e], t)); m.tube([p(t0), p(t0 + 0.045)], r, part, m.hi ? 12 : 6); } m.tube([a.map((v, e) => mix(v, b[e], 0.8)), b], r * 0.95, P.chrome, m.hi ? 12 : 6); }
  // the big loud one
  function possum(m) {
    const K = KIND.possum, H = K.hub, hi = m.hi, A = (s, o, x = 0) => { const p = slant(H, s, o); p[0] = x; return p; }, seg = hi ? 14 : 6, Z = K.rear[2];
    hoop(m, H[2], 0.33, 0.12, 1, P.chrome, 1); hoop(m, Z, 0.32, 0.18, 0, P.chrome, 1);
    steers(m, H, () => {
      both(k => { m.tube([A(-0.03, 0, k * 0.105), A(0.30, 0, k * 0.105)], 0.030, P.chrome, 10); m.tube([A(0.28, 0, k * 0.105), A(0.78, 0, k * 0.105)], 0.036, P.chrome, 10); });
      for (const s of [0.50, 0.76]) loft(m, [[A(s, 0.05), 0.14, 0.022], [A(s, -0.05), 0.13, 0.022]], P.chrome, 8, 0.6);
      fender(m, H[1], H[2], 0.375, 0.085, -0.75, 1.55, P.paint, 0.11);
      // one big headlight and a little one on each side of it
      { const q = A(0.62, 0.13); m.tube([[0, q[1], q[2] + 0.12], [0, q[1], q[2] + 0.06], [0, q[1], q[2] - 0.05]], 0.098, P.chrome, seg); m.disc([0, q[1], q[2] - 0.052], [0, 0, -1], 0.088, 0.012, P.chrome, P.head, seg); both(k => { m.tube([[k * 0.19, q[1] - 0.05, q[2] + 0.05], [k * 0.19, q[1] - 0.05, q[2] - 0.03]], 0.05, P.chrome, hi ? 10 : 5); m.disc([k * 0.19, q[1] - 0.05, q[2] - 0.032], [0, 0, -1], 0.043, 0.008, P.chrome, P.head, hi ? 10 : 5); m.box(k * 0.19, q[1] - 0.135, q[2], 0.05, 0.035, 0.05, P.amber); }); m.tube([[-0.19, q[1] - 0.05, q[2] + 0.04], [0.19, q[1] - 0.05, q[2] + 0.04]], 0.013, P.chrome, 5); }
      bars(m, H, K.bar, K.grip, null, P.chrome); both(k => { m.egg(k * 0.42, 1.385, -0.25, 0.062, 0.042, 0.018, P.chrome, P.glass, 0.7); m.tube([[k * 0.33, 1.27, -0.15], [k * 0.41, 1.37, -0.23]], 0.008, P.chrome, 4); });
    });
    const t = (l, r = 0.017, part = C.dark) => m.tube(l, r, part, 7); t([A(0.72, -0.03), [0, 0.80, -0.20], [0, 0.66, 0.25]], 0.03); both(k => { t([A(0.60, -0.03, k * 0.03), [k * 0.10, 0.30, -0.42], [k * 0.13, 0.20, -0.30], [k * 0.13, 0.20, 0.35], [k * 0.12, 0.44, 0.50], [k * 0.05, 0.66, 0.30]], 0.02); m.tube([[k * 0.12, 0.33, 0.38], [k * 0.125, 0.32, Z + 0.03]], 0.024, P.chrome, 7); m.tube([[k * 0.135, 0.34, Z - 0.02], [k * 0.14, 0.62, 0.62]], 0.026, P.chrome, 8); });
    // the motor. two cylinders in a v, and more chrome than it needs
    loft(m, [[[0, 0.33, -0.27], 0.09, 0.08], [[0, 0.335, -0.20], 0.135, 0.13], [[0, 0.34, 0.10], 0.14, 0.135], [[0, 0.36, 0.30], 0.12, 0.10], [[0, 0.36, 0.38], 0.08, 0.06]], C.motor, 12, 0.55); jug(m, [0, 0.42, -0.10], [0, 0.72, -0.25], 0.092, C.steel); jug(m, [0, 0.42, 0.02], [0, 0.71, 0.13], 0.092, C.steel);
    m.disc([0.14, 0.34, -0.06], [1, 0, 0], 0.105, 0.03, P.chrome, P.chrome, hi ? 18 : 8); m.disc([0.15, 0.61, -0.05], [1, 0, 0], 0.088, 0.045, P.chrome, C.dark, hi ? 16 : 8, 0.06); loft(m, [[[-0.15, 0.33, -0.18], 0.012, 0.06], [[-0.155, 0.33, -0.10], 0.03, 0.10], [[-0.155, 0.33, 0.24], 0.03, 0.095], [[-0.15, 0.33, 0.32], 0.012, 0.05]], P.chrome, 10, 0.7);
    if (hi) for (const [z, e] of [[-0.10, -0.12], [0.0, 0.10]]) for (const o of [-0.015, 0.02]) m.tube([[0.10, 0.44, z + o], [0.085, 0.67, z + o + e]], 0.007, P.chrome, 5);
    // both pipes down the right side, all the way out the back
    pipe(m, [[[0.07, 0.62, -0.30], 0.024], [[0.13, 0.50, -0.40], 0.026], [[0.17, 0.27, -0.33], 0.027], [[0.185, 0.24, 0.10], 0.028], [[0.19, 0.24, 0.40], 0.044], [[0.195, 0.245, 1.02], 0.046], [[0.195, 0.246, 1.05], 0.036]], P.chrome, 10); pipe(m, [[[0.08, 0.61, 0.15], 0.024], [[0.15, 0.52, 0.18], 0.026], [[0.185, 0.37, 0.28], 0.027], [[0.195, 0.345, 0.45], 0.042], [[0.20, 0.35, 0.96], 0.044], [[0.20, 0.352, 0.99], 0.034]], P.chrome, 10);
    // tank, seat, back fender, bags
    loft(m, [[[0, 0.86, -0.50], 0.05, 0.05], [[0, 0.865, -0.44], 0.115, 0.10], [[0, 0.86, -0.28], 0.155, 0.12], [[0, 0.83, -0.06], 0.135, 0.105], [[0, 0.785, 0.12], 0.075, 0.07], [[0, 0.76, 0.20], 0.03, 0.035]], P.paint, 14, 0.85); m.disc([0, 0.975, -0.28], [0, 1, 0.1], 0.062, 0.016, P.chrome, C.dark, hi ? 14 : 6); both(k => { if (hi) m.egg(k * 0.147, 0.86, -0.27, 0.012, 0.035, 0.10, P.chrome, undefined, 0.8); });
    loft(m, [[[0, 0.735, 0.06], 0.07, 0.03], [[0, 0.70, 0.18], 0.14, 0.05], [[0, 0.69, 0.36], 0.175, 0.055], [[0, 0.735, 0.50], 0.155, 0.065], [[0, 0.775, 0.56], 0.11, 0.045], [[0, 0.775, 0.76], 0.10, 0.04], [[0, 0.76, 0.86], 0.06, 0.015]], C.hide, 12, 0.6);
    fender(m, K.rear[1], Z, 0.385, 0.118, -0.62, 1.5, P.paint, 0.14); m.box(0, 0.56, Z + 0.375, 0.09, 0.05, 0.04, P.tail); both(k => { m.box(k * 0.15, 0.55, Z + 0.33, 0.04, 0.04, 0.05, P.amber); m.tube([[0, 0.565, Z + 0.33], [k * 0.15, 0.565, Z + 0.33]], 0.008, P.chrome, 4); }); m.box(0, 0.42, Z + 0.40, 0.17, 0.09, 0.008, P.white);
    m.tube([[-0.10, 0.70, 0.84], [-0.10, 1.02, 0.94], [0.10, 1.02, 0.94], [0.10, 0.70, 0.84]], 0.012, P.chrome, 6); loft(m, [[[0, 0.93, 0.885], 0.10, 0.07], [[0, 0.93, 0.93], 0.10, 0.07]], C.hide, 8, 0.7);
    m.piece("rear", () => both(k => { loft(m, [[[k * 0.25, 0.56, 0.48], 0.05, 0.09], [[k * 0.255, 0.55, 0.54], 0.085, 0.13], [[k * 0.26, 0.54, 0.98], 0.085, 0.125], [[k * 0.255, 0.545, 1.06], 0.045, 0.075]], P.paint, 12, 0.55); if (hi) { m.box(k * 0.342, 0.585, 0.76, 0.008, 0.012, 0.42, P.chrome); m.box(k * 0.345, 0.555, 0.76, 0.012, 0.05, 0.05, P.chrome); m.box(k * 0.26, 0.53, 1.06, 0.07, 0.04, 0.02, P.tail); } }));
    both(k => { m.box(k * 0.255, 0.275, -0.38, 0.10, 0.018, 0.27, C.dark); m.tube([[k * 0.12, 0.27, -0.34], [k * 0.24, 0.27, -0.34]], 0.012, P.chrome, 5); }); m.tube([[-0.14, 0.24, 0.02], [-0.24, 0.10, 0.20]], 0.010, P.chrome, 5);
    m.piece("front", () => both(k => { m.tube([[k * 0.10, 0.62, -0.42], [k * 0.33, 0.58, -0.42], [k * 0.34, 0.34, -0.44], [k * 0.12, 0.24, -0.38]], 0.015, P.chrome, 7); }));
  }
  // the fast one. all plastic, and the plastic's all there is to look at
  function badidea(m) {
    const K = KIND.badidea, H = K.hub, hi = m.hi, A = (s, o, x = 0) => { const p = slant(H, s, o); p[0] = x; return p; };
    hoop(m, H[2], 0.30, 0.12, 1, C.dark, 5); hoop(m, K.rear[2], 0.31, 0.18, 0, C.dark, 5);
    steers(m, H, () => {
      both(k => { m.tube([A(-0.03, 0, k * 0.10), A(0.28, 0, k * 0.10)], 0.027, C.dark, 9); m.tube([A(0.26, 0, k * 0.10), A(0.68, 0, k * 0.10)], 0.031, C.gold, 9); const c = A(0.66, 0, k * 0.10); m.tube([c, [k * 0.38, K.grip[1], K.grip[2] + 0.03]], 0.012, C.dark, 6); m.tube([[k * 0.25, K.grip[1] + 0.004, K.grip[2] - 0.035], [k * 0.38, K.grip[1], K.grip[2] + 0.03]], 0.018, C.grip, 8); if (hi) m.tube([[k * 0.22, 0.895, -0.37], [k * 0.27, 0.885, -0.41], [k * 0.36, 0.88, -0.36]], 0.006, C.dark, 4); if (hi) m.box(k * 0.085, 0.36, H[2] + 0.13, 0.03, 0.10, 0.06, C.gold); });
      loft(m, [[A(0.64, 0.05), 0.13, 0.016], [A(0.64, -0.05), 0.12, 0.016]], C.dark, 8, 0.6); fender(m, H[1], H[2], 0.33, 0.075, -0.9, 0.9, P.paint, 0.07);
    });
    // frame, motor, swingarm
    both(k => { pipe(m, [[[k * 0.05, 0.80, -0.40], 0.035], [[k * 0.13, 0.70, -0.15], 0.04], [[k * 0.12, 0.50, 0.18], 0.04], [[k * 0.11, 0.40, 0.24], 0.035]], C.steel, 8); pipe(m, [[[k * 0.10, 0.40, 0.22], 0.035], [[k * 0.115, 0.38, 0.45], 0.034], [[k * 0.118, 0.31, 0.68], 0.028]], C.steel, 8); }); loft(m, [[[0, 0.42, -0.30], 0.12, 0.12], [[0, 0.41, -0.18], 0.16, 0.17], [[0, 0.40, 0.12], 0.16, 0.17], [[0, 0.40, 0.22], 0.10, 0.10]], C.motor, 10, 0.5); coil(m, [0, 0.42, 0.28], [0, 0.66, 0.24], 0.04, 5, C.red);
    // the nose, two mean little eyes in it, and a bubble on top
    const fr = [[[0, 0.76, -1.02], 0.045, 0.03], [[0, 0.78, -0.97], 0.12, 0.075], [[0, 0.79, -0.86], 0.185, 0.115], [[0, 0.79, -0.70], 0.215, 0.13], [[0, 0.785, -0.52], 0.205, 0.105]]; m.piece("front", () => {
      loft(m, hi ? fr : [fr[0], fr[2], fr[4]], P.paint, 14, 0.75); both(k => { const e = [[k * 0.045, 0.775, -1.003], [k * 0.135, 0.805, -0.945], [k * 0.165, 0.80, -0.895], [k * 0.135, 0.755, -0.955], [k * 0.055, 0.745, -1.006]].map(p => [p[0] * 1.03, p[1], p[2] - 0.022]); for (let i = 1; i < 4; i++) m.tri3(e[0], e[i], e[i + 1], P.head, [0, 0.77, -0.7]); });
      const g = (u, v) => [u * mix(0.155, 0.10, v), mix(0.865, 1.07, Math.sin(v * 1.35)) - u * u * mix(0.05, 0.075, v), mix(-0.90, -0.52, v) + u * u * 0.09], n = hi ? 4 : 2; for (let i = -n; i < n; i++) for (let j = 0; j < n; j++) m.q4(g(i / n, j / n), g((i + 1) / n, j / n), g((i + 1) / n, (j + 1) / n), g(i / n, (j + 1) / n), P.glass, [0, 0.8, -0.5]);
      both(k => { m.egg(k * 0.29, 0.99, -0.62, 0.055, 0.032, 0.022, C.dark, P.glass, 0.7); m.tube([[k * 0.16, 0.89, -0.72], [k * 0.27, 0.98, -0.63]], 0.009, C.dark, 5); });
    });
    // side plastic, one bent sheet each, with a slash through it
    const poly = (k, l, part, off = 0) => { const q = l.map(([x, y, z]) => [k * (x + off), y, z]), c = [0, 1, 2].map(e => q.reduce((s, p) => s + p[e], 0) / q.length); c[0] += k * 0.015; q.forEach((a, i) => { const b = q[(i + 1) % q.length]; m.tri3(c, a, b, part, [0, c[1], c[2]]); }); };
    both(k => m.piece(k < 0 ? "left" : "right", () => { poly(k, [[0.205, 0.87, -0.66], [0.20, 0.80, -0.30], [0.185, 0.66, -0.06], [0.175, 0.36, 0.10], [0.13, 0.20, 0.08], [0.13, 0.20, -0.28], [0.18, 0.42, -0.42], [0.205, 0.68, -0.66]], P.paint); poly(k, [[0.215, 0.74, -0.58], [0.205, 0.68, -0.30], [0.185, 0.34, 0.02], [0.18, 0.32, -0.10], [0.20, 0.52, -0.38]], C.dark, 0.014); m.tri3([k * 0.236, 0.70, -0.52], [k * 0.226, 0.66, -0.34], [k * 0.215, 0.46, -0.20], P.white, [0, 0.6, -0.3]); }));
    loft(m, [[[0, 0.24, -0.34], 0.07, 0.03], [[0, 0.22, -0.24], 0.13, 0.05], [[0, 0.21, 0.06], 0.125, 0.045], [[0, 0.22, 0.14], 0.07, 0.03]], P.paint, 10, 0.6);
    // tank, seat, and a tail that sticks up in the air
    loft(m, [[[0, 0.86, -0.42], 0.08, 0.05], [[0, 0.885, -0.32], 0.145, 0.10], [[0, 0.88, -0.16], 0.155, 0.11], [[0, 0.83, 0.04], 0.11, 0.09], [[0, 0.79, 0.14], 0.07, 0.05]], P.paint, 12, 0.7); m.disc([0, 0.995, -0.22], [0, 1, 0], 0.035, 0.012, C.dark, C.dark, 10);
    loft(m, [[[0, 0.80, 0.08], 0.07, 0.03], [[0, 0.785, 0.22], 0.12, 0.035], [[0, 0.80, 0.42], 0.13, 0.035], [[0, 0.84, 0.50], 0.09, 0.02]], C.seat, 10, 0.6); m.piece("rear", () => { loft(m, [[[0, 0.72, 0.28], 0.10, 0.04], [[0, 0.77, 0.46], 0.125, 0.06], [[0, 0.845, 0.72], 0.10, 0.055], [[0, 0.90, 0.92], 0.055, 0.03], [[0, 0.915, 0.98], 0.025, 0.012]], P.paint, 12, 0.6); m.box(0, 0.855, 0.955, 0.09, 0.03, 0.03, P.tail); m.tube([[0, 0.82, 0.80], [0, 0.66, 0.92]], 0.012, C.dark, 5); m.box(0, 0.57, 0.93, 0.17, 0.09, 0.008, P.white); both(k => m.box(k * 0.12, 0.67, 0.92, 0.07, 0.025, 0.03, P.amber)); });
    pipe(m, [[[0.10, 0.26, 0.05], 0.026], [[0.15, 0.30, 0.25], 0.028], [[0.175, 0.36, 0.36], 0.045], [[0.20, 0.47, 0.68], 0.05], [[0.20, 0.475, 0.70], 0.036]], C.steel, 10); both(k => { m.box(k * 0.17, 0.41, 0.34, 0.12, 0.018, 0.04, C.steel); m.tube([[k * 0.10, 0.44, 0.24], [k * 0.13, 0.42, 0.34]], 0.012, C.dark, 5); }); m.tube([[-0.12, 0.26, 0.14], [-0.22, 0.09, 0.24]], 0.010, C.dark, 5);
  }
  // the scooter. a shield to hide behind, a floor to put your feet on, and a big round butt
  function scooter(m) {
    const K = KIND.scooter, H = K.hub, hi = m.hi, seg = hi ? 14 : 6, A = (s, o, x = 0) => { const p = slant(H, s, o); p[0] = x; return p; }, Z = K.rear[2];
    hoop(m, H[2], 0.215, 0.10, 1, P.chrome, 5); hoop(m, Z, 0.215, 0.11, 0, P.chrome, 5);
    steers(m, H, () => {
      both(k => m.tube([A(-0.02, 0, k * 0.075), A(0.24, 0, k * 0.075)], 0.02, P.chrome, 7)); fender(m, H[1], H[2], 0.255, 0.08, -1.0, 1.15, P.paint, 0.09);
      loft(m, [[[0, 0.90, -0.47], 0.05, 0.05], [[0, 0.905, -0.42], 0.095, 0.085], [[0, 0.915, -0.32], 0.11, 0.085], [[0, 0.93, -0.22], 0.075, 0.05]], P.paint, 12, 0.85); m.disc([0, 0.90, -0.475], [0, 0, -1], 0.066, 0.02, P.chrome, P.head, seg); m.tube([A(0.24, 0), A(0.76, 0)], 0.03, C.dark, 7);
      bars(m, H, K.bar, K.grip, null, P.chrome); both(k => { m.egg(k * 0.29, 1.16, -0.33, 0.05, 0.05, 0.014, P.chrome, P.glass, 0.9); m.tube([[k * 0.24, 0.98, -0.25], [k * 0.28, 1.12, -0.32]], 0.007, P.chrome, 4); });
    });
    // the shield, bent around your knees, with the floor coming off the bottom of it
    const n = hi ? 8 : 3, w = crv([[0, 0.15], [0.3, 0.19], [0.75, 0.185], [1, 0.11]]), row = t => [-1, -0.6, 0, 0.6, 1].map(u => [u * w(t), mix(0.27, 0.86, t), mix(-0.40, -0.335, t) + u * u * 0.075]);
    for (let i = 0; i < n; i++) { const a = row(i / n), b = row((i + 1) / n); for (let j = 0; j < 4; j++) { m.q4(a[j], a[j + 1], b[j + 1], b[j], P.paint, [0, a[j][1], 0.4]); const d = p => [p[0], p[1], p[2] + 0.02]; m.q4(d(a[j]), d(a[j + 1]), d(b[j + 1]), d(b[j]), C.plas, [0, a[j][1], -2]); } } if (hi) both(k => m.tube([0, 0.25, 0.5, 0.75, 1].map(t => { const p = row(t)[k > 0 ? 4 : 0]; return [p[0], p[1], p[2] + 0.01]; }), 0.011, P.chrome, 5));
    both(k => m.box(k * 0.13, 0.62, -0.425, 0.055, 0.03, 0.03, P.amber)); m.box(0, 0.235, -0.13, 0.32, 0.055, 0.50, P.paint); m.box(0, 0.268, -0.13, 0.28, 0.012, 0.46, C.plas); m.box(0, 0.70, -0.31, 0.03, 0.05, 0.03, P.chrome);
    // the back half, the seat, a rack
    loft(m, [[[0, 0.46, 0.05], 0.10, 0.20], [[0, 0.48, 0.12], 0.135, 0.215], [[0, 0.48, 0.38], 0.18, 0.20], [[0, 0.50, 0.62], 0.175, 0.165], [[0, 0.55, 0.80], 0.115, 0.10], [[0, 0.58, 0.87], 0.05, 0.045]], P.paint, 14, 0.8); both(k => { if (hi) for (let i = 0; i < 4; i++) m.box(k * 0.178, 0.42 + i * 0.03, 0.42, 0.02, 0.01, 0.14, C.dark); });
    loft(m, [[[0, 0.70, 0.04], 0.08, 0.025], [[0, 0.71, 0.14], 0.13, 0.045], [[0, 0.70, 0.36], 0.15, 0.045], [[0, 0.715, 0.62], 0.14, 0.045], [[0, 0.71, 0.70], 0.09, 0.025]], C.hide, 12, 0.6);
    m.disc([0, 0.60, 0.865], [0, 0.1, 1], 0.045, 0.02, P.chrome, P.tail, hi ? 12 : 6); both(k => { m.box(k * 0.13, 0.57, 0.80, 0.05, 0.035, 0.04, P.amber); m.tube([[k * 0.08, 0.66, 0.70], [k * 0.09, 0.70, 0.86], [0, 0.70, 0.93]], 0.009, P.chrome, 5); }); m.box(0, 0.45, 0.86, 0.16, 0.09, 0.008, P.white);
    loft(m, [[[-0.07, 0.24, 0.16], 0.05, 0.06], [[-0.085, 0.23, 0.40], 0.055, 0.075], [[-0.085, 0.22, 0.60], 0.045, 0.07]], C.motor, 8, 0.6); pipe(m, [[[0.09, 0.22, 0.16], 0.02], [[0.12, 0.20, 0.36], 0.024], [[0.13, 0.24, 0.48], 0.045], [[0.13, 0.27, 0.78], 0.045], [[0.13, 0.275, 0.80], 0.025]], P.chrome, 9); m.tube([[-0.08, 0.21, 0.05], [-0.19, 0.07, 0.14]], 0.009, P.chrome, 5);
  }
  // the minibike. two loops of pipe, a flat seat and somebody's lawnmower
  function minibike(m) {
    const K = KIND.minibike, H = K.hub, hi = m.hi, A = (s, o, x = 0) => { const p = slant(H, s, o); p[0] = x; return p; };
    hoop(m, H[2], 0.19, 0.13, 1, C.steel, 3); hoop(m, K.rear[2], 0.19, 0.14, 0, C.steel, 3);
    steers(m, H, () => { both(k => m.tube([A(-0.02, 0, k * 0.09), A(0.62, 0, k * 0.09)], 0.016, P.paint, 7)); for (const s of [0.36, 0.60]) m.box(0, A(s, 0)[1], A(s, 0)[2], 0.20, 0.018, 0.06, P.paint); bars(m, H, K.bar, K.grip, null, P.chrome); fender(m, H[1], H[2], 0.215, 0.07, -0.5, 0.9, P.paint, 0.01); const q = A(0.50, 0.05); m.disc([0, q[1], q[2] - 0.02], [0, 0, -1], 0.05, 0.03, C.dark, P.head, hi ? 12 : 6); });
    const t = (l, r = 0.015, part = P.paint) => m.tube(l, r, part, 7); t([A(0.62, -0.02), [0, 0.60, -0.08], [0, 0.52, 0.06]], 0.018);
    both(k => { t([A(0.56, -0.03, k * 0.03), [k * 0.09, 0.52, -0.02], [k * 0.10, 0.50, 0.44], [k * 0.09, 0.46, 0.54]]); t([A(0.38, -0.03, k * 0.03), [k * 0.10, 0.17, -0.10], [k * 0.105, 0.16, 0.18], [k * 0.10, 0.19, 0.46], [k * 0.10, 0.49, 0.42]]); t([[k * 0.10, 0.17, 0.02], [k * 0.27, 0.175, 0.02]], 0.011, C.steel); m.tube([[k * 0.16, 0.18, 0.02], [k * 0.27, 0.18, 0.02]], 0.019, C.grip, 7); });
    loft(m, [[[0, 0.525, 0.00], 0.09, 0.02], [[0, 0.535, 0.05], 0.115, 0.032], [[0, 0.535, 0.46], 0.115, 0.032], [[0, 0.525, 0.52], 0.08, 0.02]], C.seat, 10, 0.5); fender(m, K.rear[1], K.rear[2], 0.225, 0.075, -0.6, 1.0, P.paint, 0.01); m.box(0, 0.45, 0.555, 0.07, 0.035, 0.02, P.tail);
    // the motor: a box, a fan cover with the rope handle hanging out, a tank on top and a muffler that'll get your leg
    m.box(0, 0.25, 0.10, 0.17, 0.15, 0.19, C.motor); m.disc([-0.105, 0.30, 0.10], [-1, 0, 0], 0.085, 0.045, C.dark, C.steel, hi ? 16 : 7, 0.05); m.box(-0.15, 0.36, 0.05, 0.03, 0.018, 0.06, C.red); loft(m, [[[0, 0.42, 0.01], 0.07, 0.03], [[0, 0.425, 0.04], 0.09, 0.045], [[0, 0.425, 0.17], 0.09, 0.045], [[0, 0.42, 0.20], 0.07, 0.03]], P.paint, 9, 0.6);
    if (hi) for (let i = 0; i < 5; i++) m.box(0.05, 0.30 + i * 0.018, -0.02, 0.13, 0.006, 0.10, C.steel); pipe(m, [[[0.09, 0.33, 0.02], 0.016], [[0.13, 0.33, 0.06], 0.018], [[0.135, 0.33, 0.12], 0.035], [[0.135, 0.33, 0.24], 0.035], [[0.135, 0.33, 0.26], 0.015]], C.pipe, 8); m.disc([0.10, 0.22, 0.10], [1, 0, 0], 0.05, 0.012, C.gold, C.gold, 10); m.disc([0.075, 0.19, K.rear[2]], [1, 0, 0], 0.09, 0.006, C.gold, C.gold, 14); for (const y of [0.05, -0.05]) m.tube([[0.105, 0.22 + y * 0.9, 0.10], [0.085, 0.19 + y * 1.6, K.rear[2]]], 0.006, C.chain, 4);
  }
  const MAKE = { dirtbike, quad, possum, badidea, scooter, minibike };
  function geometry(type, hi) { const m = new Car(hi); m.half = VEH[type].wid / 2; MAKE[type](m); m.cuts = []; return m.done(); }

  // a helmet with a bill on it, or without one for the street. it's made around the middle of a head that's looking down z
  function helmet(street) {
    const m = new Car(true); m.egg(0, 0.02, -0.012, 0.122, 0.135, 0.148, P.paint, undefined, 0.9); if (street) { m.egg(0, 0.014, 0.036, 0.108, 0.046, 0.105, C.dark, undefined, 0.8); m.egg(0, 0.014, 0.05, 0.102, 0.04, 0.098, P.lens, undefined, 0.8); m.egg(0, -0.062, 0.05, 0.094, 0.05, 0.10, P.paint, undefined, 0.8); m.cuts = []; return m.done(); }
    m.egg(0, 0.008, 0.052, 0.098, 0.052, 0.092, C.dark, undefined, 0.8); m.egg(0, 0.012, 0.085, 0.078, 0.036, 0.066, P.lens, undefined, 0.8);
    const bar = l => l.map(([x, y, z]) => [x, y, z]); both(k => pipe(m, bar([[k * 0.108, -0.055, 0.0], [k * 0.098, -0.068, 0.07], [k * 0.058, -0.076, 0.135], [0, -0.078, 0.155]]).map((p, i) => [p, [0.042, 0.042, 0.038, 0.034][i]]), P.paint, 8)); m.box(0, -0.09, 0.186, 0.05, 0.026, 0.006, C.dark);
    const row = t => [-1, -0.6, 0, 0.6, 1].map(u => [u * mix(0.098, 0.072, t), mix(0.112, 0.155, t) - Math.abs(u) ** 2.4 * 0.03, mix(0.055, 0.215, t)]); for (let i = 0; i < 3; i++) { const a = row(i / 3), b = row((i + 1) / 3); for (let j = 0; j < 4; j++) { const d = p => [p[0], p[1] - 0.007, p[2]]; m.q4(a[j], a[j + 1], b[j + 1], b[j], P.paint, [0, 0, 0.1]); m.q4(d(a[j]), d(a[j + 1]), d(b[j + 1]), d(b[j]), C.dark, [0, 2, 0.1]); } } m.cuts = []; return m.done();
  }

  // ---------------------------------------------------------------- the rider
  // seated or up on the pegs, hands on the bars wherever they're pointed. worked out every frame, there's never but a few of them. q is where each bone points, same as people.js
  const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const turn = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; }, about = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
  const Qp = new Float32Array(24 * 4 * 4);
  function pose(v, Pn) {
    const K = KIND[v.type], J = b => [Pn.J[b * 3], Pn.J[b * 3 + 1], Pn.J[b * 3 + 2]], d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), q = Qp, st = v.stand || 0, side = v.hang || 0, tuck = v.tuck || 0; q.fill(0);
    const put = (b, r) => { q[b * 4] = r[0]; q[b * 4 + 1] = r[1]; q[b * 4 + 2] = r[2]; q[b * 4 + 3] = r[3]; }, aim = (b, k, arm, to) => { const l = Math.hypot(...to), x = to[0] / l, y = to[1] / l, z = to[2] / l, F = arm ? [k, 0, 0] : [0, -1, 0], w = [F[1] * z - F[2] * y, F[2] * x - F[0] * z, F[0] * y - F[1] * x, 1 + F[0] * x + F[1] * y + F[2] * z], n = Math.hypot(...w) || 1; put(b, w.map(e => e / n)); };
    for (let b = 0; b < q.length / 4; b++) q[b * 4 + 3] = 1;
    // the person faces down z and is turned around to go on the bike, so left and right and front and back swap here
    const j0 = J(0), legs = d3(J(16), J(17)) + d3(J(17), J(18)), s = clamp(0.92 / legs, 0.82, 1.12) * (legs > 0.7 ? 1 : 1), hip = [side * 0.10, mix(K.sit[1] + 0.055, Math.max(K.sit[1] + 0.2, K.peg[1] + legs * s * 0.86), st) - tuck * 0.02, K.sit[2] + mix(0, 0.10, st) + tuck * 0.05], toP = p => [-(p[0] - hip[0]) / s, (p[1] - hip[1]) / s, -(p[2] - hip[2]) / s];
    // where the grips are, with the bars turned
    const a = -(v.wheel || 0) * BAR, ax = [0, RAKE[0], RAKE[1]], qb = [ax[0] * Math.sin(a / 2), ax[1] * Math.sin(a / 2), ax[2] * Math.sin(a / 2), Math.cos(a / 2)], grip = k => { const p = [k * K.grip[0], K.grip[1] - K.hub[1], K.grip[2] - K.hub[2]], r = turn(qb, p); return toP([r[0], r[1] + K.hub[1], r[2] + K.hub[2]]); };
    // bend at the waist till the hands get there
    let lean = mix(K.hunch || 0.3, 0.64, st) + tuck * 0.45, body; const L1 = d3(J(7), J(8)), L2 = d3(J(8), J(9)), roll = about(0, 0, 1, side * 0.35);
    for (let i = 0; i < 14; i++) { body = qm(roll, about(1, 0, 0, lean)); let far = 0; for (const [b, k] of [[7, 1], [12, -1]]) { const S = turn(body, J(b).map((v, e) => v - j0[e])), G = grip(-k); far = Math.max(far, d3(S, [G[0], G[1] + 0.02, G[2] - 0.05]) / (L1 + L2)); } if (far < 0.93) break; if (i === 13) { lean = 0.3; body = qm(roll, about(1, 0, 0, lean)); } else lean += 0.07; }      // some people's arms will never get there, those sit up
    for (const b of [0, 1, 2, 3, 6, 11]) put(b, qm(roll, about(1, 0, 0, b === 0 ? lean * 0.7 : b === 1 ? lean * 0.9 : b === 2 ? lean * 1.05 : lean))); const look = clamp(-(v.wheel || 0) * 0.8 + (v.gaze || 0), -0.7, 0.7); put(4, qm(about(0, 1, 0, look * 0.4), about(1, 0, 0, lean * 0.45 + (v.wh || 0) * 0.3))); put(5, qm(about(0, 1, 0, look), about(1, 0, 0, 0.05 + lean * 0.1 + (v.wh || 0) * 0.55)));
    // where the shoulders really ended up, one bone at a time down the back
    const reach = b => { let p = [0, 0, 0], c = b, l = []; while (c > 0) { l.push(c); c = FOLK.data.par[c]; } l.reverse(); let from = 0; for (const e of l) { const g = [q[from * 4], q[from * 4 + 1], q[from * 4 + 2], q[from * 4 + 3]], o = turn(g, J(e).map((v, i) => v - J(from)[i])); p = p.map((v, i) => v + o[i]); from = e; } return p; };
    const two = (S, G, A, B, hint) => { let w = G.map((x, i) => x - S[i]), D = Math.hypot(...w); const far = Math.min(D, (A + B) * 0.985); w = w.map(x => x / D); const u = clamp((A * A + far * far - B * B) / (2 * far), -A, A), h = Math.sqrt(Math.max(0, A * A - u * u)), t = hint[0] * w[0] + hint[1] * w[1] + hint[2] * w[2]; let o = hint.map((x, i) => x - w[i] * t); const ol = Math.hypot(...o) || 1; o = o.map(x => x / ol); const mid = w.map((x, i) => x * u + o[i] * h); return [mid, w.map((x, i) => x * far - mid[i])]; };
    for (const [b, l, k] of [[7, 16, 1], [12, 20, -1]]) {
      const G = grip(-k), W = [G[0] + k * 0.005, G[1] + 0.035, G[2] - 0.075], [up, fore] = two(reach(b), W, L1, L2, [k * 0.9, rides(v) && v === car ? -0.8 : mix(0.05, 0.35, st), -0.25]); aim(b, k, 1, up); aim(b + 1, k, 1, fore); aim(b + 2, k, 1, [k * 0.05, -0.28, 0.95]); aim(b + 3, k, 1, [0, -0.95, 0.25]);
      const T1 = d3(J(l), J(l + 1)), T2 = d3(J(l + 1), J(l + 2)), foot = v.driver && v.foot && k === 1 ? toP([-0.34, 0.09, 0.02]) : toP([-k * K.peg[0], K.peg[1] + 0.085, K.peg[2] + 0.07]), hipJ = J(l).map((v, i) => v - j0[i]), [thigh, shin] = two(hipJ, foot, T1, T2, [k * 0.42, 0.35, 1]); aim(l, k, 0, thigh); aim(l + 1, k, 0, shin); put(l + 2, about(1, 0, 0, 0.06)); put(l + 3, about(1, 0, 0, 0));
    }
    return { q, s, hip };
  }
  // the bars don't turn as far as a car's front tires do
  const BAR = 0.55;

  // ---------------------------------------------------------------- leaning and wheelies
  // every bike there is, yours, theirs and a friend's, goes by how fast it's going and turning, so nobody has to send any of it
  function step(dt) {
    for (const v of cars) {
      const K = KIND[v.type]; if (!K) continue; const sp = Math.hypot(v.vx, v.vy), vf = v.vx * Math.sin(v.a) - v.vy * Math.cos(v.a), on = v.driver && !v.dead, e = t => Math.min(1, dt * t), acc = dt > 0 ? clamp((vf - (v.vfWas ?? vf)) / dt, -20, 14) : 0; v.vfWas = vf; v.accS = (v.accS || 0) + (acc - (v.accS || 0)) * e(8);
      if (on) v.fell = 0; const side = clamp((v.av || 0) * vf / 9.8, -1, 1); let to = K.lean ? on || sp > 1.5 && !v.fell ? -Math.atan(side * 1.1) : v.fell ? v.fell * 1.38 : 0.17 : 0; to = clamp(to, -1.4, 1.4); if (K.lean && on) to = clamp(to, -K.lean, K.lean); v.lean = (v.lean || 0) + (to - (v.lean || 0)) * e(v.fell ? 5 : 8); v.hang = (v.hang || 0) + (side * (K.lean ? 0.5 : 1.6) - (v.hang || 0)) * e(6); v.hang = clamp(v.hang, -1, 1);
      // on the gas from slow the front end comes up. riders.js sets pop when one of them's showing off
      const mine = v === car, gas = mine ? GAME.S.gas || 0 : 0; if (mine && on && K.wheelie && gas > 0.9 && vf > 2.2 && vf < 9 && Math.abs(v.av || 0) < 0.5 && !(v.pop > 0) && !(v.popRest > 0)) { v.pop = 1.9; v.popRest = 5; } if (v.popRest > 0 && gas < 0.5) v.popRest = 0; else if (v.popRest > 0) v.popRest -= dt; if (v.pop > 0) { v.pop -= dt; if (mine && gas < 0.6 || !on || vf < 2 || Math.abs(v.av || 0) > 0.9 || v.air) v.pop = 0; }
      const up = v.pop > 0 ? K.wheelie * (0.85 + 0.15 * Math.sin((v.pop + v.id) * 5)) * Math.min(1, v.pop * 2.5) : on ? clamp(v.accS * 0.008, -0.05, 0.05) : 0; v.whV = (v.whV || 0) + ((up - (v.wh || 0)) * 26 - (v.whV || 0) * 7) * dt; v.wh = (v.wh || 0) + v.whV * dt; if (v.wh < -0.07) { v.wh = -0.07; v.whV = 0; }
      const rough = !K.sits && !v.road && !(v.mode === "lane") && sp > 5; v.stand = (v.stand || 0) + ((on && (rough || !K.sits && (v.air || v.hv)) ? 1 : v.pop > 0 ? 0.35 : 0) - (v.stand || 0)) * e(5); v.tuck = (v.tuck || 0) + (clamp((sp - 19) / 12, 0, 1) * (1 - v.stand) - (v.tuck || 0)) * e(3); v.foot = K.lean && on && sp < 0.8 ? 1 : 0;
    }
  }
  // what the drawing needs: nose up, over on its side, and how far to lift it so the back tire stays on the ground
  const S3 = [0, 0, 0]; function stand(v) { const K = KIND[v.type], w = v.wh || 0, r = K.rear, l = v.lean || 0; S3[0] = w; S3[1] = l; S3[2] = r[1] * (1 - Math.cos(w)) + r[2] * Math.sin(w) * Math.sign(w || 1) * (w < 0 ? -K.hub[2] / r[2] * 1 : 1) + Math.abs(Math.sin(l)) * (Math.abs(l) > 0.9 ? 0.16 : 0.03); return S3; }

  // ---------------------------------------------------------------- your own eyes
  const E = typeof THREE === "undefined" ? null : { m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(0, 0, 0, "YXZ"), p: new THREE.Vector3(), d: new THREE.Vector3(), u: new THREE.Vector3(), one: new THREE.Vector3(1, 1, 1) };
  function eye(v, o, dir) {
    const K = KIND[v.type], s = stand(v), st = v.stand || 0, up = K.sit[1] + mix(0.72, 0.80, st) - (v.tuck || 0) * 0.08, z = K.sit[2] - mix(-0.05, -0.03, st) - (v.tuck || 0) * 0.08; E.e.set((v.pitch || 0) + (v.nose || 0) + s[0] * 0.85, -v.a, (v.roll || 0) + (v.tip || 0) + s[1] * 0.75); E.q.setFromEuler(E.e); o.set((v.hang || 0) * 0.1, up, z).applyQuaternion(E.q); o.x += v.x; o.y += (v.z || 0) + (v.bob || 0) + (v.lift ?? 0.118) + s[2]; o.z += v.y;
    const y = angDiff(camYaw, v.a), p = clamp(-0.27 - look.p * 0.9, -1.2, 0.6), c = Math.cos(p); return dir.set(Math.sin(y) * c, Math.sin(p), -Math.cos(y) * c).applyQuaternion(E.q);
  }
  function seat(camera, v, sx, sy) { eye(v, E.p, E.d); camera.position.copy(E.p); camera.position.y += sy * 0.02; camera.near = 0.14; camera.far = 2600; camera.up.set(0, 1, 0).applyQuaternion(E.q).lerp(E.u.set(0, 1, 0), 0.3).normalize(); camera.lookAt(E.d.add(camera.position)); }
  const rides = v => env.camMode === 4 && !!v && !v.isPed && !!KIND[v.type] && !v.dead && !env.cine;
  hooks.step.push(step);
  return { geometry, helmet, pose, step, stand, eye, seat, rides, KIND, DRESS, BAR, is: v => !!KIND[v.type], lids: null, shells: null };
})();
