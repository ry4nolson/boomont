// the golf cart. six inch lift, mud tires, a light bar, and it's never seen a golf course. made from numbers like the rest (cars.js is the toolbox).
// 1.7 m between the axles, no doors. z is minus at the nose, y 0 is the ground. everything on the right gets mirrored to the left by `both`.
// no real makes, no badges, keep it that way. the roof's green because the roof is what you see from straight up.
"use strict";
const CART = (() => {
  const { Car, sm, mix, span } = CARS, P = PART, { hex } = SXS;
  const C = { plas: hex(0x2b2c2d), dark: hex(0x141516), tube: hex(0x1b1c1e), tan: hex(0xb79a70), welt: hex(0x7d6442), steel: hex(0x74706a), coil: hex(0xd8a516), mat: hex(0x232324), bagA: hex(0x1f3d6b), bagB: hex(0x8a1c1c) };
  const F = -0.86, R = 0.84, r = 0.35, SMALL = 0.27, FLOOR = 0.64, LIFT = 0.17, LOW = -0.07;      // axles, how big around the tires are, how high your feet would be, and how far up somebody jacked it. everything below but the axles is at the stock height
  const both = f => { for (const k of [1, -1]) f(k); };
  const sheet = (m, G, part, from) => { for (let i = 0; i + 1 < G.length; i++) for (let j = 0; j + 1 < G[0].length; j++) m.q4(G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1], part, from(G[i][j])); };
  // a rounded shell. each ring is [z, half width, bottom, top], sides go up and roll over to the middle
  const ROLL = [[0.97, 0, 0], [1, 0.3, 0], [0.985, 1, -0.13], [0.94, 1, -0.055], [0.84, 1, -0.015], [0.45, 1, 0.008], [0, 1, 0.014]];
  const shell = (m, l, part) => both(k => sheet(m, l.map(([z, w, lo, hi]) => ROLL.map(([x, t, o]) => [k * w * x, mix(lo, hi, t) + o, z])), part, p => [0, p[1] - 0.25, p[2]]));
  const cap = (m, [z, w, lo, hi], part, d) => both(k => { const l = ROLL.map(([x, t, o]) => [k * w * x, mix(lo, hi, t) + o, z]), c = [0, (lo + hi) / 2, z]; l.unshift([0, lo, z]); for (let i = 0; i + 1 < l.length; i++) m.tri3(c, l[i], l[i + 1], part, [0, c[1], z - d]); });
  // only here for its shape: the windshield gets cut from it, and cockpit.js and seats.js measure it to know where you sit
  const cab = (m, up = LIFT) => CARS.cab(m, { zf: -0.66, zr: 0.62, w: 0.6, Rf: 0.08, Rr: 0.05, nf: 8, nr: 9, bot: () => 1.24 + up, top: () => 2.13 + up, front: [[0, 0], [1, 0.2]], rear: [[0, 0], [1, 0.01]], side: [[0, 0], [1, 0.03]], g0: 0.04, g1: 0.955, wins: [], noR: 1, wx: 0.95, wipe: [] });

  function nose(m, stock) {
    const hi = m.hi, l = [[-1.33, 0.30, 0.66, 0.90], [-1.30, 0.40, 0.63, 0.96], [-1.22, 0.47, 0.60, 1.02], [-1.05, 0.52, 0.60, 1.10], [-0.84, 0.55, 0.60, 1.18], [-0.64, 0.565, 0.60, 1.25]];
    shell(m, hi ? l : [l[1], l[3], l[5]], P.paint); cap(m, hi ? l[0] : l[1], P.paint, -1); m.box(0, FLOOR, -0.66, 1.06, 0.58, 0.05, C.plas);
    // black grille, two round lamps in black cups
    if (hi) { m.box(0, 0.72, -1.335, 0.34, 0.11, 0.02, P.black); for (let i = 0; i < 4; i++) m.box(0, 0.733 + i * 0.026, -1.35, 0.32, 0.009, 0.012, C.plas); }
    both(k => { m.cyl(k * 0.31, 0.86, -1.275, 0.092, 0.13, "z", P.black, hi ? 16 : 7); m.cyl(k * 0.31, 0.86, -1.345, 0.073, 0.02, "z", P.head, hi ? 14 : 6); m.box(k * 0.47, 0.83, -1.2, 0.03, 0.05, 0.1, P.amber); });
    if (stock) m.piece("front", () => m.box(0, 0.58, -1.36, 0.92, 0.09, 0.06, C.plas)); else m.piece("front", () => {      // brush guard
      const z = -1.44, t = (a, q = 0.021) => m.tube(a, q, C.tube, 7); t([[-0.50, 0.50, -1.12], [-0.46, 0.50, -1.36], [-0.36, 0.50, z], [0.36, 0.50, z], [0.46, 0.50, -1.36], [0.50, 0.50, -1.12]], 0.026); t([[-0.44, 0.52, z + 0.04], [-0.42, 0.98, z + 0.03], [-0.34, 1.03, z + 0.04], [0.34, 1.03, z + 0.04], [0.42, 0.98, z + 0.03], [0.44, 0.52, z + 0.04]]);
      both(k => t([[k * 0.15, 0.50, z], [k * 0.15, 1.03, z + 0.04]], 0.017)); m.box(0, 0.45, z + 0.02, 0.24, 0.09, 0.05, P.alloy); m.box(0, 0.47, z - 0.01, 0.16, 0.04, 0.02, P.black);
    });
  }
  // black flares over the tires, front and back
  function flares(m, stock) { const out = stock ? 0.6 : 0.725, big = stock ? 0.35 : 0.42; for (const [z, w] of [[F, 0.52], [R, 0.56]]) both(k => { const A = span(0.42, 2.72, m.hi ? 12 : 5).map(t => [z - Math.cos(t) * big, 0.34 + Math.sin(t) * big]); sheet(m, A.map(([q, y]) => [[k * w, y + 0.015, q], [k * (out - 0.025), y, q], [k * out, y - 0.035, q], [k * (out - 0.025), y - 0.05, q]]), stock ? P.paint : C.plas, p => [p[0] * 0.9, 0.31, z]); sheet(m, A.map(([q, y]) => [[k * w, y - 0.04, q], [k * (out - 0.025), y - 0.05, q]]), C.dark, p => [p[0], 2 * p[1] - 0.31, 2 * p[2] - z]); }); }
  function tub(m, up, stock) {
    const hi = m.hi, sh = (d => cab(d, 0) && d.cab.sh)(new Car(hi));
    m.box(0, FLOOR - 0.05, -0.33, 1.14, 0.05, 0.72, C.mat); both(k => { m.box(k * 0.585, FLOOR - 0.10, -0.10, 0.05, 0.12, 0.74, P.paint); if (!stock) m.tube([[k * 0.56, 0.52, -0.44], [k * 0.70, 0.45, -0.38], [k * 0.70, 0.45, 0.32], [k * 0.56, 0.52, 0.38]], 0.024, C.tube, 7); });      // rocker, and a bar to step on
    // the back half: a box with the motor in it, that everybody sits on
    const l = [[-0.17, 0.56, 0.60, 0.93], [-0.13, 0.585, 0.60, 0.94], [0.5, 0.595, 0.60, 0.95], [1.05, 0.585, 0.60, 0.93], [1.16, 0.55, 0.62, 0.90]]; shell(m, hi ? l : [l[1], l[3], l[4]], P.paint); cap(m, hi ? l[0] : l[1], P.paint, -1); cap(m, l[4], P.paint, 1); both(k => { m.box(k * 0.43, 0.72, 1.165, 0.17, 0.08, 0.02, P.tail); if (hi) m.box(k * 0.43, 0.705, 1.16, 0.2, 0.11, 0.012, P.black); });
    // the bench that looks backward, and the shelf for your feet. the front one comes from seats.js when you're close
    const pad = (x, y, z, w, h, d, t, q = 0.35) => m.egg(x, y, z, w, h, d, t, undefined, q); if (!hi) { m.box(0, 0.94, 0.10, 1.06, 0.12, 0.46, C.tan); m.box(0, 1.08, 0.34, 1.06, 0.42, 0.10, C.tan); }
    if (stock) bags(m); else { pad(0, 0.985, 0.86, 0.53, 0.065, 0.24, C.tan); pad(0, 1.30, 0.56, 0.53, 0.21, 0.055, C.tan); if (hi) for (const x of [-0.18, 0.18]) { m.box(x, 1.12, 0.612, 0.012, 0.36, 0.012, C.welt); m.box(x, 1.045, 0.86, 0.012, 0.012, 0.42, C.welt); } }
    if (!stock) m.piece("rear", () => { m.box(0, 0.55, 1.33, 1.0, 0.045, 0.36, C.plas); if (hi) for (let i = 0; i < 5; i++) m.box(0, 0.594, 1.21 + i * 0.06, 0.92, 0.008, 0.02, C.dark); both(k => m.tube([[k * 0.46, 0.57, 1.47], [k * 0.46, 0.92, 1.44], [k * 0.40, 1.0, 1.43]], 0.018, C.tube, 6)); m.tube([[-0.40, 1.0, 1.43], [0.40, 1.0, 1.43]], 0.018, C.tube, 6); });
    // posts, front ones lean with the glass
    const edge = v => sh.pt(sh.x(0.95), v); both(k => { const a = edge(0), b = edge(0.96); m.tube([[k * (a[0] + 0.015), a[1] - 0.05, a[2]], [k * (b[0] + 0.015), 2.12, b[2]]], 0.022, C.tube, 7); m.tube([[k * 0.575, 0.92, 0.46], [k * 0.585, 1.4, 0.45], [k * 0.565, 2.12, 0.47]], 0.022, C.tube, 7); m.tube([[k * 0.555, 0.90, 1.08], [k * 0.565, 1.5, 1.10], [k * 0.55, 2.12, 1.04]], 0.020, C.tube, 7); m.tube([[k * 0.58, 1.16, 0.45], [k * 0.60, 1.18, 0.30], [k * 0.60, 1.14, 0.06], [k * 0.585, 0.94, 0.02]], 0.015, C.tube, 6); });
    // windshield, folds in the middle
    const W = m.half, aE = sh.x(0.95), nu = hi ? 5 : 2, vs = hi ? [0.04, 0.27, 0.5, 0.73, 0.955] : [0.04, 0.955], p = (a, v, o = 0) => { const q = sh.pt(a, v), n = sh.nor(a, v); return q.map((e, i) => e + n[i] * o); }, uv = (a, v) => [10 + v, p(a, v)[0] / W];
    for (let i = -nu; i < nu; i++) for (let j = 0; j + 1 < vs.length; j++) { const a = i / nu * aE, b = (i + 1) / nu * aE; m.q4(p(a, vs[j]), p(b, vs[j]), p(b, vs[j + 1]), p(a, vs[j + 1]), P.glass, [0, 1.5, 0.3], uv(a, vs[j]), uv(b, vs[j]), uv(b, vs[j + 1]), uv(a, vs[j + 1])); }
    if (hi) for (const v of [0.04, 0.5, 0.955]) m.tube(span(-1, 1, 6).map(u => p(u * aE, v, 0.003)), v === 0.5 ? 0.011 : 0.008, P.black, 5);
    // the roof
    const top = stock ? P.white : P.paint, zf = -0.64, zr = 1.18, zs = hi ? [zf, -0.6, -0.5, -0.1, 0.3, 0.7, 1.05, 1.14, zr] : [zf, -0.5, 1.05, zr], xs = hi ? [0, 0.12, 0.15, 0.32, 0.35, 0.5, 0.58, 0.63] : [0, 0.35, 0.58, 0.63], h = (x, z) => 2.205 - 0.03 * Math.pow(x / 0.63, 2) - 0.03 * sm(0.52, 0.63, x) - 0.035 * sm(-0.5, zf, z) - 0.035 * sm(1.05, zr, z) - (x > 0.13 && x < 0.34 ? 0.014 : 0) * sm(zf, -0.5, z) * sm(zr, 1.05, z), wd = z => 1 - 0.06 * sm(-0.5, zf, z) - 0.06 * sm(1.05, zr, z);
    both(k => { const at = (x, z, y) => [k * x * wd(z), y === undefined ? h(x, z) : y, z]; sheet(m, zs.map(z => xs.map(x => at(x, z))), top, q => [q[0], 0, q[2]]); sheet(m, zs.map(z => [at(0.63, z), at(0.625, z, 2.10)]), top, q => [0, q[1], q[2]]); sheet(m, zs.map(z => [0, 0.35, 0.625].map(x => at(x, z, 2.115))), C.dark, q => [q[0], 9, q[2]]); for (const [z, o] of [[zf, 9], [zr, -9]]) sheet(m, xs.map(x => [at(x, z), at(x, z, 2.10)]), top, q => [q[0], q[1], z + o]); });
    // light bar up front, because of course
    if (!stock) { m.box(0, 2.215, -0.55, 0.92, 0.065, 0.06, P.black); if (hi) for (let i = 0; i < 12; i++) m.box((i - 5.5) * 0.074, 2.226, -0.584, 0.06, 0.044, 0.01, P.lens); else m.box(0, 2.226, -0.584, 0.88, 0.044, 0.01, P.lens); both(k => m.box(k * 0.40, 2.15, -0.55, 0.03, 0.08, 0.04, P.black)); }
    both(k => { m.egg(k * (stock ? 0.68 : 0.75), 1.50, -0.52, 0.07, 0.085, 0.035, C.dark, P.glass, 0.5); m.tube([[k * 0.59, 1.46, -0.60], [k * 0.70, 1.49, -0.54]], 0.011, P.black, 5); }); m.mir = [stock ? 0.68 : 0.75, 1.50 + up, -0.483, 0.07, 0.085];
  }
  // all the stuff you can see under it now that it's this far up
  // two bags in the back where the other one's got a seat. somebody golfs, or wants you to think so
  function bags(m) {
    m.box(0, 0.93, 0.80, 1.0, 0.05, 0.5, C.plas); m.tube([[-0.55, 1.42, 0.72], [0.55, 1.42, 0.72]], 0.016, C.tube, 6);
    both(k => { const part = k > 0 ? C.bagA : C.bagB, x = k * 0.27; m.tube([[x, 0.95, 0.90], [x, 1.62, 0.80]], 0.125, part, m.hi ? 12 : 6); m.tube([[x, 1.58, 0.805], [x, 1.65, 0.795]], 0.135, C.dark, m.hi ? 12 : 6); m.box(x, 1.02, 1.005, 0.17, 0.3, 0.06, part); if (m.hi) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + k, u = x + Math.cos(a) * 0.075, w = 0.80 + Math.sin(a) * 0.075, h = 1.84 + (i * 7 % 5) * 0.035; m.tube([[u, 1.6, w], [u + Math.cos(a) * 0.03, h, w - 0.03]], 0.009, C.steel, 4); m.egg(u + Math.cos(a) * 0.03, h, w - 0.045, 0.028, 0.026, i & 1 ? 0.05 : 0.036, i & 1 ? C.dark : P.chrome, undefined, 0.8); } });
  }
  function under(m, up, r, X) {
    const hi = m.hi; both(k => {
      m.box(k * 0.25, 0.46 + up, 0, 0.06, 0.08, 2.4, C.dark); m.tube([[k * 0.25, 0.46 + up, F + 0.42], [k * 0.30, r + 0.02, F + 0.03]], 0.02, C.steel, 6); m.tube([[k * 0.25, 0.46 + up, R - 0.42], [k * 0.30, r + 0.02, R - 0.03]], 0.02, C.steel, 6); for (const z of [F, R]) { m.tube([[0, r + 0.05, z], [k * X, r, z]], 0.022, C.steel, 6); if (hi) for (const q of [-0.14, 0.14]) m.tube([[k * 0.25, 0.44 + up, z + q], [k * X, r - 0.03, z]], 0.015, C.dark, 5);
        const a = [X - 0.06, r + 0.01, z + 0.1], b = [0.38, 0.64 + up, z + 0.08], at = t => [k * mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; m.tube([at(0), at(1)], 0.018, C.steel, 6); if (hi) m.tube(span(0, 1, 40).map(t => { const p = at(0.2 + t * 0.75), w = t * 5 * TAU; return [p[0] + Math.cos(w) * 0.042, p[1], p[2] + Math.sin(w) * 0.042]; }), 0.010, C.coil, 4); else m.tube([at(0.25), at(0.95)], 0.04, C.coil, 4); }
    });
    m.box(0, r - 0.03, R, 0.24, 0.2, 0.28, C.dark); m.cyl(0.33, 0.44 + up, 1.2, 0.03, 0.18, "z", C.steel, hi ? 8 : 5);
  }
  return {
    cab, LOW, FLOOR: FLOOR + LIFT, STREET: FLOOR + LOW,
    // stock is the one everybody else has: no lift, little tires, no light bar, white roof, golf bags
    geometry(hi = true, stock) {
      const m = new Car(hi); m.half = VEH[stock ? "earlybird" : "cart"].wid / 2; const up = stock ? LOW : LIFT; m.piece("stay", () => { nose(m, stock); flares(m, stock); tub(m, up, stock); for (let i = 1; i < m.p.length; i += 3) m.p[i] += up; under(m, up, stock ? SMALL : r, stock ? 0.43 : 0.52); }); m.cuts = [];      // it says itself what comes off, nothing gets sliced
      if (stock) { const st = { n: 5, seg: 20, rim: 0.6, col: P.alloy, rot: C.steel, fat: 0.022, fat2: 0.018, deep: 0.03 }; m.wheel(F, SMALL, 0.17, 0.60, st); m.wheel(R, SMALL, 0.18, 0.60, st); return m.done(); }
      const st = { n: 6, seg: 22, rim: 0.56, col: P.chrome, rot: C.steel, fat: 0.03, fat2: 0.022, kind: "twin", knob: 1, deep: 0.03 }; m.wheel(F, r, 0.23, 0.735, st); m.wheel(R, r, 0.24, 0.735, st);
      return m.done();
    },
  };
})();
