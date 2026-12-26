// ryan's side by side. a work one: bench seat, dump bed, a winch he uses. off two of his photos, made from numbers like the rest (cars.js is the toolbox).
// 2.06 m between the axles, 1.5 wide, no doors. z is minus at the nose, y 0 is the ground. everything on the right gets mirrored to the left by `both`.
// no names or badges on it, the real one's covered in them. keep it that way.
"use strict";
const SXS = (() => {
  const { Car, crv, sm, mix, span } = CARS, P = PART, GRATE = 15;
  const hex = h => { const k = s => Math.round(Math.sqrt(Math.pow((h >> s & 255) / 255, 2.2)) * 31); return 100 + k(16) * 1024 + k(8) * 32 + k(0); };
  const C = { plas: hex(0x3a3b3c), dark: hex(0x161718), bed: hex(0x4b4c4a), rail: hex(0x2c2d2e), tube: hex(0x1c1d1f), seat: hex(0x1b1b1d), red: hex(0xc4161c), decal: hex(0x85898a), slow: hex(0xff4a08), steel: hex(0x6b6660), hook: hex(0xa8925a) };
  const F = -1.0, R = 1.06, r = 0.33;                      // axles, and how big around the tires are
  const both = f => { for (const k of [1, -1]) f(k); };
  // a flat piece with any outline, facing away from `from`
  const slab = (m, l, part, from) => { for (let i = 1; i + 1 < l.length; i++) m.tri3(l[0], l[i], l[i + 1], part, from); };
  // a flat piece on the side of it: [z, y] corners and how far out it is, facing out
  const side = (m, k, x, l, part) => slab(m, l.map(([z, y]) => [k * (typeof x === "function" ? x(z, y) : x), y, z]), part, [0, l[0][1], l[0][0]]);
  const sheet = (m, G, part, out) => { for (let i = 0; i + 1 < G.length; i++) for (let j = 0; j + 1 < G[0].length; j++) m.q4(G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1], typeof part === "function" ? part(i, j) : part, out(G[i][j])); };
  const mesh = (m, x0, x1, y0, y1, z) => m.q4([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], GRATE, [0, y0, z + 9], ...[[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([a, b]) => [(a + 1) * 1.6, b * 1.6]));

  // ---------------------------------------------------------------- the front
  // the hood, anywhere on it: a raised middle that runs back to the glass, and it falls away toward the fenders
  const EDGE = crv([[-1.40, 0.335], [-1.27, 0.47], [-1.08, 0.615], [-0.85, 0.675], [-0.64, 0.70]]), RISE = crv([[-1.40, 0.955], [-1.22, 1.045], [-0.95, 1.135], [-0.64, 1.215]]);
  const hood = (x, z) => { x = Math.abs(x); return RISE(z) + 0.028 * sm(0.34, 0.29, x) - 0.075 * Math.pow(x / 0.70, 3) - 0.018 * sm(0.215, 0.195, x) * sm(-1.12, -1.06, z) * sm(-0.70, -0.76, z); };
  // a stripe on it. a and b are its two edges, [x, z] points
  const stripe = (m, k, a, b, part) => { const n = m.hi ? 7 : 3, on = (l, t) => { const x = mix(l[0][0], l[1][0], t), z = mix(l[0][1], l[1][1], t); return [k * x, hood(x, z) + 0.004, z]; }, w = m.hi ? 2 : 1, at = (i, j) => { const p = on(a, i / n), q = on(b, i / n), x = mix(p[0], q[0], j / w), z = mix(p[2], q[2], j / w); return [x, hood(x, z) + 0.004, z]; }; for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) m.q4(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), part, [0, 0, -1]); };
  function nose(m, plain) {
    const hi = m.hi, zs = hi ? span(-1.40, -0.64, 12) : span(-1.40, -0.64, 4), xs = hi ? [0, 0.1, 0.19, 0.22, 0.285, 0.345, 0.45, 0.6, 0.8, 1] : [0, 0.28, 0.35, 0.6, 1];
    both(k => {
      sheet(m, zs.map(z => xs.map(q => { const e = EDGE(z), x = q === 1 ? e : Math.min(e, q < 0.4 ? q : mix(0.345, e, (q - 0.345) / 0.655)); return [k * x, hood(x, z), z]; })), P.paint, p => [p[0], p[1] - 1, p[2]]);
      // black and red slashes, from the glass down toward the headlights
      if (!plain) { stripe(m, k, [[0.40, -0.70], [0.375, -1.17]], [[0.66, -0.70], [0.40, -1.17]], C.dark); stripe(m, k, [[0.365, -0.80], [0.352, -1.24]], [[0.395, -0.80], [0.375, -1.17]], C.red); }
      // the silver down each side of the grille
      slab(m, [[0.335, 0.948, -1.40], [0.262, 0.985, -1.408], [0.272, 0.80, -1.435], [0.315, 0.775, -1.43], [0.375, 0.86, -1.40]].map(p => [p[0] * k, p[1], p[2]]), P.paint, [0, 0.9, 0]);
      // headlight: a long one that sweeps back, dark end, amber corner
      const lamp = (t, v, o = 0) => { const x = mix(0.375, 0.68, t), z = mix(-1.385, -1.06, Math.pow(t, 1.25)), lo = mix(0.852, 0.895, t), up = Math.min(mix(0.935, 1.005, t), hood(x, z) - 0.004); return [k * (x + o * 0.6), mix(lo, up, v), z - o]; };
      const strip = (t0, t1, v0, v1, o, part, n = 4) => { for (let i = 0; i < (hi ? n : 1); i++) { const N = hi ? n : 1, a = mix(t0, t1, i / N), b = mix(t0, t1, (i + 1) / N); m.q4(lamp(a, v0, o), lamp(b, v0, o), lamp(b, v1, o), lamp(a, v1, o), part, [0, 0.9, -0.8]); } };
      strip(0, 0.74, 0, 1, 0, P.gun, 6); strip(0.08, 0.36, 0.2, 0.86, 0.006, P.head); strip(0.42, 0.68, 0.24, 0.82, 0.006, P.head); strip(0.74, 0.8, 0, 1, 0.002, C.dark, 1); strip(0.8, 1, 0, 1, 0, P.amber, 2);
      // silver over the lamp, joining it to the hood
      if (hi) sheet(m, span(0, 1, 8).map(t => { const p = lamp(t, 1), x = Math.abs(p[0]), z = p[2], e = EDGE(z); return [p, [k * e, hood(e, z), z]]; }), P.paint, () => [0, 0.5, -0.7]);
      // black plastic under it all, and the fender sweeping back over the tire
      const arc = span(0.34, 2.72, hi ? 13 : 5).map(t => [F - Math.cos(t) * 0.47, r + 0.05 + Math.sin(t) * 0.475]), lip = arc.map(([z, y], i) => { const f = i / (arc.length - 1), out = mix(0.60, 0.755, sm(0, 0.3, f)); return [[0.33, y + 0.02], [out - 0.05, y + 0.018], [out, y], [out + 0.004, y - 0.035], [out - 0.03, y - 0.05]].map(([x, h]) => [k * x, h, z]); });
      sheet(m, lip, C.plas, p => [p[0] * 0.9, p[1] > r + 0.4 ? 0.2 : r, F]); sheet(m, arc.map(([z, y]) => [[k * 0.36, y - 0.04, z], [k * 0.74, y - 0.05, z]]), C.dark, p => [p[0], 2 * p[1] - r, 2 * p[2] - F]);
      // the side panel: silver, black and red, down to the floorboard
      const X = 0.712; side(m, k, (z, y) => y > 1.0 ? EDGE(z) + 0.012 : X, [[-1.06, 0.99], [-0.88, 1.10], [-0.64, 1.195], [-0.585, 1.17], [-0.565, 0.86], [-0.70, 0.84], [-0.90, 0.90]], P.paint); side(m, k, X, [[-0.70, 0.84], [-0.565, 0.86], [-0.49, 0.42], [-0.60, 0.42]], P.paint);
      if (!plain) { side(m, k, X + 0.006, [[-0.89, 0.985], [-0.60, 1.045], [-0.585, 0.88]], C.dark); side(m, k, X + 0.01, [[-0.845, 0.975], [-0.715, 0.995], [-0.665, 0.945], [-0.615, 1.02], [-0.60, 0.88]], C.red); side(m, k, X + 0.012, [[-0.745, 0.998], [-0.635, 1.018], [-0.665, 0.955]], C.dark);
      side(m, k, (z, y) => EDGE(z) + 0.018, [[-0.80, 1.115], [-0.665, 1.165], [-0.665, 1.125]], C.red); side(m, k, X + 0.006, [[-0.625, 0.77], [-0.59, 0.77], [-0.54, 0.47], [-0.575, 0.47]], C.dark); }
      m.q4([k * X, 1.17, -0.585], [k * X, 0.42, -0.49], [k * 0.60, 0.42, -0.49], [k * 0.60, 1.17, -0.585], C.dark, [k * X, 0.8, -2]);
    });
    // grille, then the plastic face under it with another one in it
    m.box(0, 0.44, -0.98, 0.66, 0.50, 0.74, C.dark); mesh(m, -0.268, 0.268, 0.812, 0.965, -1.40); m.q4([-0.29, 0.79, -1.385], [0.29, 0.79, -1.385], [0.29, 0.98, -1.385], [-0.29, 0.98, -1.385], P.black, [0, 0.9, 0]);
    const face = [[0, -1.452], [0.30, -1.44], [0.42, -1.385], [0.60, -1.22]], row = [[0.60, 0.05], [0.70, 0.01], [0.765, 0], [0.80, 0.03], [0.862, 0.075]]; both(k => sheet(m, face.map(([x, z]) => row.map(([y, i]) => [k * x, y + (x > 0.4 ? 0.02 : 0), z + i])), C.plas, () => [0, 0.72, -0.8]));
    mesh(m, -0.24, 0.24, 0.605, 0.70, -1.449);
  }
  // brush guard and the winch. it's the first thing to come off
  function guard(m, plain) {
    m.piece("front", () => {
      const z = -1.50, t = (l, q = 0.024) => m.tube(l, q, C.tube, 8); t([[-0.66, 0.66, -1.24], [-0.60, 0.655, -1.40], [-0.44, 0.64, z], [0.44, 0.64, z], [0.60, 0.655, -1.40], [0.66, 0.66, -1.24]]); t([[-0.52, 0.43, -1.28], [-0.36, 0.42, z + 0.03], [0.36, 0.42, z + 0.03], [0.52, 0.43, -1.28]]);
      both(k => { t([[k * 0.36, 0.42, z + 0.03], [k * 0.37, 0.64, z], [k * 0.40, 0.86, z + 0.02], [k * 0.43, 0.95, z + 0.075]]); t([[k * 0.60, 0.655, -1.40], [k * 0.50, 0.43, -1.29]], 0.018); m.cyl(k * 0.66, 0.66, -1.232, 0.026, 0.02, "z", C.red, m.hi ? 10 : 5); });
      m.q4([-0.36, 0.42, z + 0.03], [0.36, 0.42, z + 0.03], [0.36, 0.62, z + 0.02], [-0.36, 0.62, z + 0.02], P.black, [0, 0.5, 0]); if (m.hi) for (const [a, b] of [[-0.35, -0.13], [0.13, 0.35]]) mesh(m, a, b, 0.44, 0.60, z + 0.012);
      if (plain) return; m.box(0, 0.475, z + 0.005, 0.235, 0.085, 0.03, P.alloy); m.box(0, 0.495, z - 0.012, 0.165, 0.045, 0.006, P.black); if (m.hi) { m.tube([[0.03, 0.517, z], [0.01, 0.512, z - 0.05], [-0.07, 0.50, z - 0.07], [-0.10, 0.515, z - 0.05], [-0.075, 0.535, z - 0.045]], 0.010, C.hook, 6); for (const e of [-1, 1]) m.cyl(e * 0.098, 0.518, z - 0.014, 0.012, 0.012, "z", C.steel, 8); }
      m.cyl(0, 0.52, z + 0.12, 0.05, 0.36, "x", C.dark, m.hi ? 12 : 5);
    });
  }

  // ---------------------------------------------------------------- the middle
  // this is only here for its shape. the windshield is cut from it, and cockpit.js and seats.js measure it to know where you sit
  const cab = m => CARS.cab(m, { zf: -0.70, zr: 0.40, w: 0.69, Rf: 0.10, Rr: 0.05, nf: 7, nr: 9, bot: () => 1.225, top: () => 1.865, front: [[0, 0], [1, 0.385]], rear: [[0, 0], [1, 0.01]], side: [[0, 0], [1, 0.055]], g0: 0.05, g1: 0.955, wins: [], noR: 1, wx: 0.95, wipe: [] });
  const cage = [[0.688, 1.17, -0.66], [0.672, 1.42, -0.515], [0.655, 1.66, -0.375], [0.644, 1.80, -0.285], [0.636, 1.86, -0.20], [0.632, 1.875, -0.06], [0.632, 1.872, 0.32], [0.636, 1.845, 0.405], [0.644, 1.74, 0.43], [0.672, 1.18, 0.445], [0.69, 0.50, 0.46]];
  function tub(m, plain) {
    const hi = m.hi, sh = (d => cab(d) && d.cab.sh)(new Car(hi));
    // floor, sills, firewall, and the big plastic box the bench sits on
    m.box(0, 0.38, -0.06, 1.30, 0.05, 1.10, C.dark); m.box(0, 0.42, -0.64, 1.28, 0.74, 0.05, C.dark); both(k => {
      sheet(m, [[-0.56, 0], [-0.3, 0.02], [0.36, 0.02], [0.56, 0]].map(([z, o]) => [[0.60, 0.355], [0.70 + o, 0.36], [0.725 + o, 0.385], [0.72 + o, 0.43], [0.62, 0.445]].map(([x, y]) => [k * x, y, z])), C.plas, p => [k * 0.6, 0.40, 0]);
      side(m, k, 0.66, [[-0.06, 0.43], [-0.10, 0.70], [-0.05, 0.765], [0.50, 0.765], [0.50, 0.43]], C.plas); if (hi) { side(m, k, 0.668, [[0.0, 0.50], [-0.03, 0.67], [0.02, 0.70], [0.22, 0.70], [0.26, 0.50]], C.rail); side(m, k, 0.674, [[0.05, 0.55], [0.03, 0.645], [0.18, 0.655], [0.21, 0.55]], C.plas); }
      sheet(m, [[0.38, 0.46], [0.36, 0.72], [0.36, 0.98], [0.40, 1.17]].map(([z, y]) => [[0.60, z], [0.715, z], [0.715, z + 0.16], [0.60, z + 0.16]].map(([x, q]) => [k * x, y, q])), C.plas, p => [k * 0.64, p[1], 0.46]);      // around the back post
      m.tube([[k * 0.66, 0.78, 0.10], [k * 0.69, 0.98, 0.08], [k * 0.69, 1.12, 0.14], [k * 0.67, 1.14, 0.36]], 0.015, C.tube, 6);      // keeps your hip in
    });
    m.q4([-0.66, 0.43, -0.06], [0.66, 0.43, -0.06], [0.66, 0.70, -0.10], [-0.66, 0.70, -0.10], C.plas, [0, 0.6, 0.5]); m.q4([-0.66, 0.70, -0.10], [0.66, 0.70, -0.10], [0.66, 0.765, -0.05], [-0.66, 0.765, -0.05], C.plas, [0, 0.6, 0.5]); m.q4([-0.66, 0.765, -0.05], [0.66, 0.765, -0.05], [0.66, 0.765, 0.50], [-0.66, 0.765, 0.50], C.dark, [0, 0, 0]); m.box(0, 0.76, 0.42, 1.32, 0.40, 0.05, C.plas);
    if (!hi) { m.box(0, 0.76, 0.14, 1.24, 0.10, 0.48, C.seat); m.box(0, 0.84, 0.36, 1.24, 0.52, 0.10, C.seat); m.box(0, 1.0, -0.50, 1.24, 0.2, 0.24, C.dark); }      // the up close one gets its bench from seats.js
    // cage: two hoops, bars across, and the v behind your head
    both(k => { m.tube(cage.map(p => [p[0] * k, p[1], p[2]]), 0.027, C.tube, 9); m.tube([[k * 0.645, 1.73, 0.43], [k * 0.05, 1.215, 0.445]], 0.022, C.tube, 7); });
    m.tube([[-0.636, 1.845, 0.405], [0.636, 1.845, 0.405]], 0.024, C.tube, 7); m.tube([[-0.644, 1.81, -0.27], [0.644, 1.81, -0.27]], 0.02, C.tube, 6); m.tube([[-0.67, 1.20, 0.445], [0.67, 1.20, 0.445]], 0.024, C.tube, 7);
    // windshield. it folds, that's the wavy strip. 30 and up in the seam numbers means it's scratched (shaders.js)
    const W = m.half, aE = sh.x(0.95), nu = hi ? 6 : 2, vs = hi ? [0.05, 0.2, 0.36, 0.55, 0.75, 0.955] : [0.05, 0.955], p = (a, v, o = 0) => { const q = sh.pt(a, v), n = sh.nor(a, v); return q.map((e, i) => e + n[i] * o); }, uv = (a, v) => [30 + v, p(a, v)[0] / W];
    for (let i = -nu; i < nu; i++) for (let j = 0; j + 1 < vs.length; j++) { const a = i / nu * aE, b = (i + 1) / nu * aE; m.q4(p(a, vs[j]), p(b, vs[j]), p(b, vs[j + 1]), p(a, vs[j + 1]), P.glass, [0, 1.3, 0.3], uv(a, vs[j]), uv(b, vs[j]), uv(b, vs[j + 1]), uv(a, vs[j + 1])); }
    if (hi) { const wave = u => 0.36 + 0.055 * sm(0.72, 0.38, Math.abs(u)); m.tube(span(-1, 1, 18).map(u => p(u * aE, wave(u), 0.004)), 0.009, P.black, 5); for (const v of [0.045, 0.96]) m.tube([-1, 0, 1].map(u => p(u * aE, v)), 0.008, P.black, 4); both(k => { for (const v of [0.34, 0.12, 0.93]) { const q = p(k * aE * 0.985, v, 0.01); m.box(q[0], q[1] - 0.02, q[2], 0.05, 0.045, 0.035, P.black); } }); }
    // the roof. molded plastic with ribs front to back, thick around the edge, and a light bar under the front
    const zf = -0.43, zr = 0.52, rs = hi ? [zf, -0.40, -0.33, -0.1, 0.18, 0.40, 0.49, zr] : [zf, -0.36, 0.45, zr], cs = hi ? [0, 0.13, 0.16, 0.28, 0.31, 0.46, 0.49, 0.6, 0.655, 0.69] : [0, 0.4, 0.62, 0.69], hgt = (x, z) => 1.945 - 0.028 * Math.pow(x / 0.69, 2) - 0.035 * sm(0.58, 0.69, x) - 0.04 * sm(-0.34, zf, z) - 0.035 * sm(0.42, zr, z) - (x > 0.15 && x < 0.29 || x > 0.48 ? 0 : 0.013) * sm(zf, -0.33, z) * sm(zr, 0.42, z), wide = z => 1 - 0.05 * sm(-0.3, zf, z) - 0.03 * sm(0.4, zr, z);
    const top = plain ? P.paint : C.plas;
    both(k => { sheet(m, rs.map(z => cs.map(x => [k * x * wide(z), hgt(x, z), z])), top, q => [q[0], 0, q[2]]); sheet(m, rs.map(z => [[k * 0.69 * wide(z), hgt(0.69, z), z], [k * 0.685 * wide(z), 1.845, z]]), top, q => [0, q[1], q[2]]); sheet(m, rs.map(z => [0, 0.35, 0.685].map(x => [k * x * wide(z), 1.885, z])), C.dark, q => [q[0], 9, q[2]]);
      for (const [z, o] of [[zf, 9], [zr, -9]]) sheet(m, cs.map(x => [[k * x * wide(z), hgt(x, z), z], [k * x * wide(z), 1.845, z]]), top, q => [q[0], q[1], z + o]); });
    m.box(0, 1.822, -0.445, 0.86, 0.036, 0.035, P.black); if (hi) for (let i = 0; i < 20; i++) m.box((i - 9.5) * 0.0415, 1.829, -0.466, 0.033, 0.022, 0.008, P.lens); else m.box(0, 1.829, -0.466, 0.82, 0.022, 0.008, P.lens);
    // big square mirrors out on the posts
    both(k => { m.egg(k * 0.83, 1.40, -0.50, 0.075, 0.125, 0.04, C.dark, P.glass, 0.4); m.tube([[k * 0.68, 1.36, -0.545], [k * 0.79, 1.38, -0.52]], 0.013, P.black, 5); }); m.mir = [0.83, 1.40, -0.455, 0.075, 0.125];
  }

  // ---------------------------------------------------------------- the bed and what's under it
  function bed(m, plain) {
    const hi = m.hi, z0 = 0.54, z1 = 1.475, y0 = 0.90, y1 = 1.225, inn = 0.675, X = y => y > 1.12 ? 0.75 : mix(0.70, 0.75, clamp((y - 0.86) / 0.26, 0, 1));
    m.box(0, y0 - 0.03, (z0 + z1) / 2, inn * 2, 0.03, z1 - z0 - 0.02, C.bed); if (hi) for (let i = -4; i <= 4; i++) m.box(i * 0.14, y0, (z0 + z1) / 2, 0.05, 0.008, z1 - z0 - 0.1, C.rail);
    m.box(0, y0 - 0.02, z0 + 0.02, 1.42, 0.40, 0.045, C.bed); m.box(0, 0.55, 0.96, 0.62, 0.32, 0.72, C.dark);      // that last one's the engine, more or less
    both(k => {
      const lo = [[z0, 0.96], [0.66, 0.875], [1.38, 0.875], [z1, 0.90]], n = lo.length; for (let i = 0; i + 1 < n; i++) { const [a, ya] = lo[i], [b, yb] = lo[i + 1]; for (const [u, v] of [[ya, 1.12], [1.12, y1]]) { const ub = u === ya ? yb : u; m.q4([k * X(u), u, a], [k * X(ub), ub, b], [k * X(v), v, b], [k * X(v), v, a], C.bed, [0, 1, 1]); } m.q4([k * X(ya), ya, a], [k * X(yb), yb, b], [k * inn, yb, b], [k * inn, ya, a], C.dark, [k * 0.7, 9, 1]); }
      m.q4([k * inn, y0, z0], [k * inn, y0, z1], [k * inn, y1, z1], [k * inn, y1, z0], C.bed, [k * 9, 1, 1]); m.box(k * 0.712, y1 - 0.012, (z0 + z1) / 2 - 0.01, 0.086, 0.022, z1 - z0 - 0.02, C.rail); if (hi) for (let i = 0; i < 5; i++) m.box(k * 0.752, y1 - 0.035, 0.66 + i * 0.165, 0.014, 0.03, 0.05, P.black);
      if (plain) side(m, k, (z, y) => X(y) + 0.005, [[0.66, 0.93], [0.62, 1.10], [1.36, 1.10], [1.32, 0.93]], P.paint); else { side(m, k, (z, y) => X(y) + 0.005, [[0.68, 0.905], [0.63, 1.10], [1.33, 1.10], [1.29, 1.06], [1.29, 0.905]], C.decal); side(m, k, (z, y) => X(y) + 0.008, [[0.80, 1.05], [0.92, 1.085], [1.24, 1.085], [1.02, 1.06]], C.red); side(m, k, (z, y) => X(y) + 0.008, [[0.68, 0.905], [0.665, 0.965], [0.80, 0.965], [0.90, 0.905]], C.dark); }
      m.box(k * 0.725, 0.93, 1.445, 0.075, 0.24, 0.075, C.dark); m.box(k * 0.733, 0.95, 1.453, 0.07, 0.20, 0.075, P.tail, 0.94); if (hi) m.box(k * 0.728, 1.02, 1.462, 0.05, 0.05, 0.068, P.dred);
    });
    m.piece("rear", () => {      // tailgate
      m.box(0, 0.875, z1 - 0.02, 1.37, 0.335, 0.045, C.bed); const z = z1 + 0.004, q = (l, t, o = 0) => slab(m, l.map(([x, y]) => [x, y, z + o]), t, [0, 1, 0]);
      both(k => q([[k * 0.62, 1.17], [k * 0.50, 1.17], [k * 0.30, 1.03], [k * 0.36, 1.03]], C.rail)); q([[-0.36, 1.03], [0.36, 1.03], [0.33, 1.005], [-0.33, 1.005]], C.rail); q([[-0.14, 1.03], [0.14, 1.03], [0.09, 1.075], [-0.09, 1.075]], C.decal, 0.002); q([[-0.12, 1.085], [0.12, 1.085], [0.14, 1.185], [-0.14, 1.185]], P.black, 0.002); m.box(0, 1.12, z + 0.008, 0.18, 0.035, 0.014, C.rail);
    });
    // slow moving triangle on the back left post. his is on upside down
    if (!plain) { const c = [-0.44, 1.36, 0.505], t = (w, h, cut, part, o) => { const l = [[-w + cut, h], [w - cut, h], [w, h - cut * 1.5], [cut * 0.8, -h], [-cut * 0.8, -h], [-w, h - cut * 1.5]].map(([x, y]) => [c[0] + x, c[1] + y, c[2] + o]); slab(m, l, part, [c[0], c[1], c[2] - 1]); return l; }; const b = t(0.205, 0.18, 0.045, C.red, 0); slab(m, b.map(p => [p[0], p[1], p[2] - 0.004]), P.alloy, [c[0], c[1], 9]); t(0.142, 0.122, 0.022, C.slow, 0.004); }
  }
  function under(m, plain) {
    const hi = m.hi, spring = plain ? C.plas : C.red; both(k => {
      m.box(k * 0.27, 0.36, 0.0, 0.06, 0.07, 2.3, C.dark);
      for (const [z, e] of [[F, -1], [R, 1]]) { m.tube([[k * 0.22, 0.42, z], [k * 0.62, r, z]], 0.02, C.steel, 6); if (hi) { for (const q of [-0.13, 0.13]) m.tube([[k * 0.24, 0.30, z + q], [k * 0.61, 0.25, z]], 0.014, C.dark, 5); m.tube([[k * 0.24, 0.50, z + 0.08 * e], [k * 0.61, 0.44, z]], 0.014, C.dark, 5); } }
      // the springs. red coils over black shocks
      for (const [a, b, n] of [[[0.52, 0.34, R + 0.13], [0.40, 0.82, R + 0.10], 6], [[0.56, 0.36, F - 0.10], [0.46, 0.80, F - 0.08], 5]]) { const at = t => [k * mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; m.tube([at(0), at(1)], 0.02, C.dark, 6); if (hi) m.tube(span(0, 1, n * 7).map(t => { const p = at(0.32 + t * 0.62), w = t * n * TAU; return [p[0] + Math.cos(w) * 0.044, p[1], p[2] + Math.sin(w) * 0.044]; }), 0.011, spring, 4); else m.tube([at(0.35), at(0.92)], 0.042, spring, 4); }
    });
    m.box(0, 0.34, R, 0.26, 0.2, 0.3, C.dark); m.box(0, 0.40, R + 0.24, 0.5, 0.035, 0.05, C.dark);
    if (plain) return;
    // hitch, with a ball on top and another one hanging under
    m.box(0, 0.355, R + 0.36, 0.07, 0.06, 0.40, C.steel); m.cyl(0, 0.385, R + 0.52, 0.018, 0.17, "y", C.steel, hi ? 8 : 5); for (const y of [0.475, 0.29]) m.egg(0, y, R + 0.52, 0.032, 0.032, 0.032, C.steel, undefined, 1);
  }

  return {
    cab, hex,
    // plain is everybody else's: painted roof and bed, black springs, none of the stuff that makes ryan's his
    geometry(hi = true, plain) {
      const m = new Car(hi); m.half = VEH.sxs.wid / 2; m.piece("stay", () => { nose(m, plain); guard(m, plain); tub(m, plain); bed(m, plain); under(m, plain); }); m.cuts = [];      // it says itself what comes off, nothing gets sliced
      const st = { n: 6, seg: 24, rim: 0.55, col: P.black, rot: C.steel, fat: 0.03, fat2: 0.022, kind: "twin", knob: 1, deep: 0.03 }; m.wheel(F, r, 0.24, 0.755, st); m.wheel(R, r, 0.27, 0.765, st);
      return m.done();
    },
  };
})();
