// the giant climbing out through the roof of the house behind the skeleton yard, the skull you park under, and the sand worm around
// the oak. all of it is sculpted with bones.js, in map meters around O: x is east, y is up, z is south, the street is off to the west.
// each one gets made twice, the second time with half the points, for when you're down the block. yard.js puts them in the game
"use strict";
const COLOSSUS = (() => {
  const { Sculpt, C, E, add, mix, unit, cross, curve, skull, long, hand, trunk, boneC } = BONES, O = [-2578, 768], HP = Math.PI / 2, sin = Math.sin, cos = Math.cos;
  let sd = 77; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, rgb = (r, g, b, w = 0.12) => { const k = 1 - w / 2 + R() * w; return C(r * k, g * k, b * k); }, HOLE = C(0.03, 0.025, 0.025);
  // same shapes, half the points each way
  class Rough extends Sculpt { surf(nu, nv, f, t, o = {}) { const a = nu > 5 ? Math.max(5, nu >> 1) : nu, b = nv > 3 ? Math.max(3, Math.ceil(nv / 2)) : nv; return super.surf(a, b, f, t, o.mid ? { ...o, mid: j => o.mid(Math.round(j / b * nv)) } : o); } }
  // how high the roof is. the long part runs north and south, the wing in back runs the other way
  const roofY = (x, z) => Math.max(2.5 + (5.65 - Math.abs(x - 5.1)) * 0.5, x > 6 ? 2.5 + (4.55 - Math.abs(z - 4.9)) * 0.5 : 0, 3.1);

  function colossus(m) {
    const S = 18, hip = [8.4, 2.6, 0], lean = -0.86; m.at(...hip, -HP, lean, 0, S, () => m.at(0, -0.95, 0, 0, 0, 0, 1, () => trunk(m)));
    const at = (x, y, z) => { y -= 0.95; const b = y * cos(lean) - z * sin(lean), d = y * sin(lean) + z * cos(lean); return [hip[0] + d * S, hip[1] + b * S, hip[2] - x * S]; };
    const big = (a, b, r) => long(m, a, b, r, 1, 12), arm = (sh, el, wr) => { m.ball(...sh, 0.75, 0.75, 0.75, boneC(sh), 14, 9); big(sh, el, 0.42); m.ball(...el, 0.62, 0.6, 0.62, boneC(el, 0.9), 14, 9); for (const q of [-0.28, 0.28]) big(add(el, [0, 0, q]), add(wr, [0, 0, q]), 0.24); };
    // one arm holds it up on the lawn, the other one found a car
    const n = at(0.198, 1.445, 0.01), s = at(-0.198, 1.445, 0.01), wS = [-11.8, 1.9, 6.2], wN = [-9.6, 16.6, -8.6];
    arm(s, [-5.8, 9.4, 10.2], wS); hand(m, wS, [-0.94, -0.34, 0], [0, -1, 0], -1, 0.13, 27);
    arm(n, [-3.6, 11.2, -9.4], wN); hand(m, wN, [-0.5, 0.86, 0.1], [-0.86, -0.5, 0], 1, 0.55, 27); m.at(-12.7, 19.0, -8.3, 0.2, 0.15, 0.45, 1.25, () => junker(m));
    // the head, looking right at whoever's in the street
    const nk = at(0, 1.575, 0.02), H = [-7.6, 12.6, 0]; m.tube(curve([nk, [-3.2, 11.3, 0], [-5.2, 11.9, 0]], 14), t => (Math.round(t * 14) % 2 ? 0.52 : 0.36), 10, (t, p) => boneC(p, 0.92)); skull(m, ...H, 33, -HP, -0.2, 0.08, 0.5);
    for (const k of [-1, 1]) { const p = [H[0] - 1.72, H[1] - 0.72, H[2] + k * 0.86]; m.ball(p[0] + 0.12, p[1], p[2], 0.76, 0.68, 0.7, HOLE, 16, 10); m.ball(p[0] - 0.32, p[1], p[2], 0.42, 0.42, 0.42, E(0.2, 1, 0.35), 12, 8); }
    // what's left of the roof
    const cx = 6.8; m.surf(30, 4, (u, v) => { const a = u * TAU, r = v * (4.5 + 0.35 * sin(a * 7) + 0.2 * sin(a * 11)), x = cx + cos(a) * r, z = sin(a) * r * 1.08; return [x, roofY(x, z) + 0.09, z]; }, HOLE, { wrap: 1, mid: () => [cx, 0, 0] });
    for (let i = 0; i < 46; i++) { const a = i / 46 * TAU, r = 4.5 + R() * 1.2, x = cx + cos(a) * r, z = sin(a) * r * 1.08; m.at(x, roofY(x, z) - 0.1, z, a + HP + R() * 0.5, -0.5 - R() * 0.7, R() - 0.5, 1, () => m.box(0, 0, 0, 0.5 + R() * 1.1, 0.9 + R() * 1.5, 0.09, i % 4 ? rgb(0.44, 0.33, 0.27) : rgb(0.76, 0.6, 0.4))); }
    for (let i = 0; i < 16; i++) { const a = R() * TAU, r = 4.3, x = cx + cos(a) * r, z = sin(a) * r * 1.05, p = [x, roofY(x, z) - 0.2, z]; m.board(p, add(p, [cos(a) * 1.4, 1.2 + R() * 1.6, sin(a) * 1.4]), 0.12, 0.24, rgb(0.78, 0.62, 0.42)); }
    for (let i = 0; i < 18; i++) { const a = R() * TAU, r = 1.4 + R() * 2.7, x = cx + cos(a) * r, z = sin(a) * r, k = 0.16 + R() * 0.22; m.ball(x, roofY(x, z) + 0.12, z, k, k * 0.7, k, E(0.15, 0.95, 0.3), 8, 5); }
  }

  // the carport is a skull and the driveway goes in its mouth
  function skullport(m) {
    const A = m.a.length, cy = 8.1, ky = 0.84, low = 3.5; skull(m, 5.6, cy, -13.1, 47, -HP, 0, 0, 0);
    // squashed a little, or it's taller than the giant. its own jaw goes in the trash, ours is on the ground with a gap to drive in through
    for (let k = A; k < m.a.length; k++) { m.p[k * 3 + 1] *= ky; m.p[k * 3 + 2] = -13.1 + (m.p[k * 3 + 2] + 13.1) * 1.08; }
    for (let k = A; k < m.a.length; k += 3) if ([0, 1, 2].every(q => m.p[(k + q) * 3 + 1] < low)) for (let q = 0; q < 9; q++) m.p[k * 3 + q] = m.p[k * 3 + q % 3];
    const lip = u => { const a = (u - 0.5) * 2.5; return [5.4 - cos(a) * 4.6, 3.75, -13.1 + sin(a) * 3.0]; }; m.tube(Array.from({ length: 25 }, (_, i) => lip(i / 24)), [0.35, 0.5, 0.52, 0.5, 0.35], 12, C(0.8, 0.77, 0.68));
    for (let i = 0; i < 11; i++) { const u = (i + 0.5) / 11, a = (u - 0.5) * 2.5, p = lip(u); m.at(p[0] - 0.12 * cos(a), 0, p[2], Math.atan2(cos(a) * 3, sin(a) * 4.6), 0, 0, 1, () => m.tube([[0, 3.7, 0], [0, 3.1, 0], [0, 2.62 + (i % 3) * 0.08, 0]], [0.36, 0.37, 0.25], 8, C(0.95, 0.92, 0.82), { flat: [1, 0.55], side: [1, 0, 0] })); }
    for (const k of [-1, 1]) {
      const z = -13.1 + k * 3.45; m.tube(curve([[8.6, 4.4, z], [8.2, 1.4, z], [6, 0.35, z], [0, 0.3, z + k * 0.05], [-1.6, 0.35, z - k * 0.25]], 18), [0.35, 0.5, 0.5, 0.45, 0.4], 10, (t, p) => boneC(p, 0.95)); for (let q = 0; q < 8; q++) m.tube([[-1.3 + q * 0.95, 0.4, z], [-1.3 + q * 0.95, 1.0, z], [-1.3 + q * 0.95, 1.35 + (q % 3) * 0.1, z]], [0.36, 0.37, 0.24], 8, C(0.95, 0.92, 0.82), { flat: [1, 0.55], side: [1, 0, 0] });
      const p = [3.05, cy * ky - 0.45, -13.1 + k * 1.22]; m.ball(p[0] + 0.25, p[1] + 0.12, p[2], 1.1, 1.02, 1.12, HOLE, 16, 10); m.ball(p[0] - 0.45, ...p.slice(1), 0.58, 0.52, 0.58, E(1, 0.22, 0.05), 12, 8);
    }
  }
  // nobody's car in particular
  function junker(m) {
    const body = rgb(0.62, 0.16, 0.12, 0), gl = C(0.1, 0.12, 0.14), prof = [[-2.3, 0.62], [-2.2, 0.86], [-1.0, 0.98], [-0.35, 1.42], [0.95, 1.45], [1.6, 1.02], [2.25, 0.95], [2.3, 0.6]];
    m.surf(8, prof.length - 1, (u, v) => { const [z, h] = prof[Math.round(v * (prof.length - 1))], a = -1 + u * 2, w = 0.88 - Math.max(0, h - 1) * 0.32; return [a * w, h - Math.abs(a) ** 6 * 0.1, z]; }, (u, v) => { const j = Math.floor(v * (prof.length - 1)); return j === 2 || j === 4 ? gl : body; }, { two: 1 });
    for (const k of [-1, 1]) m.surf(prof.length - 1, 2, (u, v) => { const [z, h] = prof[Math.round(u * (prof.length - 1))], w = 0.88 - Math.max(0, h - 1) * 0.32; return [k * (v ? 0.88 + (w - 0.88) * v : 0.86), v === 0 ? 0.35 : v === 0.5 ? Math.min(0.9, h - 0.05) : h - 0.1, z]; }, (u, v) => (v > 0.5 && u > 0.3 && u < 0.75 ? gl : body), { two: 1 });
    m.box(0, 0.32, 0, 1.6, 0.1, 4.4, C(0.12, 0.11, 0.1)); for (const x of [-0.8, 0.8]) for (const z of [-1.4, 1.4]) m.at(x, 0.36, z, 0, 0, HP, 1, () => m.lathe(0, -0.11, 0, [[0.01, 0], [0.36, 0], [0.36, 0.22], [0.01, 0.22]], 14, C(0.09, 0.09, 0.09))); for (const x of [-0.6, 0.6]) { m.ball(x, 0.72, -2.27, 0.15, 0.12, 0.07, E(1, 0.9, 0.6), 8, 5); m.box(x, 0.72, 2.3, 0.35, 0.13, 0.05, E(1, 0.08, 0.05)); }
  }

  // black and white, and way too long. what's between the humps is under the lawn. r is how fat, [x, y, z] the way it goes
  const BLK = [0.055, 0.05, 0.06], PALE = [0.86, 0.85, 0.74], LIP = C(0.42, 0.12, 0.4), SAND = [0.76, 0.6, 0.38];
  function body(m, pts, rad, rings, spikes = 1) {
    const N = rings * 4, P = curve(pts, N), r = t => rad(t) * (0.9 + 0.13 * Math.abs(sin(t * rings * Math.PI)));
    m.tube(P, r, 18, (t, p) => { const i = Math.floor(t * rings * 0.999), c = i % 2 ? BLK : PALE, k = 0.93 + 0.07 * sin(i * 2.7); return C(c[0] * k, c[1] * k, c[2] * k); }, { cap: false });
    // spikes down its back. the back is whatever faces away from the middle of the curve
    if (spikes) for (let i = 2; i < N - 1; i += 4) { const p = P[i], q = r(i / N), d = unit(add(P[i + 1], P[i - 1], -1)), up = unit(add([0, 1, 0], d, -d[1])); const b = add(p, up, q * 0.9); m.tube([add(b, d, 0), add(add(b, up, q * 0.34), d, -q * 0.12), add(add(b, up, q * 0.62), d, -q * 0.38)], [q * 0.2, q * 0.12, 0.01], 6, LIP, { cap: false }); }
  }
  const mound = (m, x, z, r, h) => m.surf(22, 5, (u, v) => { const a = u * TAU, q = r * (0.35 + v * 0.65) * (1 + 0.13 * sin(a * 3 + x) + 0.07 * sin(a * 7 + z)); return [x + cos(a) * q, 0.03 + h * Math.pow(1 - v, 1.5) * (1 + 0.25 * sin(a * 5 + x)), z + sin(a) * q]; }, (u, v, p) => { const k = 0.9 + 0.14 * sin(p[0] * 9) * sin(p[2] * 8); return C(SAND[0] * k, SAND[1] * k, SAND[2] * k); }, { wrap: 1, mid: () => [x, -4, z] });
  // a mouth with another mouth in it, faces -z. wide is how far it's open
  function maw(m, s, wide, inner) {
    m.at(0, 0, 0, 0, 0, 0, s, () => {
      const pr = [0.98, 1.16, 1.24, 1.2, 1.04, 0.74, 0.3], len = 2.3, rad = v => { const q = v * 6, i = Math.min(5, q | 0); return pr[i] + (pr[i + 1] - pr[i]) * (q - i); };
      for (const k of [1, -1]) m.at(0, 0, 0, 0, k * wide, 0, 1, () => {
        const sh = (o, c) => m.surf(16, 12, (u, v) => { const a = Math.PI * u, q = rad(v) - o; return [cos(a) * q, k * sin(a) * q * (k > 0 ? 0.88 : 0.62), -v * len]; }, c, { mid: () => [0, o ? k * 9 : -k * 0.5, -1] });
        sh(0, (u, v) => (v > 0.9 ? LIP : C(...(Math.floor(v * 7) % 2 ? PALE : BLK)))); sh(0.09, (u, v) => C(0.42 - v * 0.1, 0.05, 0.11)); m.tube(Array.from({ length: 23 }, (_, i) => { const j = i / 11 - 1, v = 1 - Math.abs(j); return [-Math.sign(j) * (rad(v) - 0.04), 0, -v * len]; }), 0.09, 7, LIP);
        for (let i = 0; i < 17; i++) { const j = i / 8 - 1, v = 0.98 - Math.abs(j) * 0.78, x = -Math.sign(j) * (rad(v) - 0.1), h = 0.26 + (i % 3) * 0.09; m.tube([[x, k * 0.03, -v * len], [x * 0.95, -k * h * 0.55, -v * len], [x * 0.86, -k * h, -v * len + 0.05]], [0.1, 0.07, 0.006], 6, C(0.93, 0.88, 0.66), { cap: false }); }
        if (k > 0) for (const e of [-1, 1]) { m.ball(e * 0.72, 0.84, -1.0, 0.36, 0.34, 0.36, C(...BLK), 14, 9); m.ball(e * 0.8, 0.95, -1.16, 0.27, 0.27, 0.27, E(0.85, 1, 0.12), 12, 8); m.ball(e * 0.85, 0.98, -1.4, 0.07, 0.14, 0.06, HOLE, 8, 6); }
      });
      m.ball(0, 0, -0.05, 0.95, 0.85, 0.4, C(0.2, 0.02, 0.05), 12, 6);
      if (inner) { const pts = [[0, 0, 0], [0.05, 0.02, -1.1], [-0.05, 0.12, -2.0], [0, 0.3, -2.75]]; body(m, pts, t => 0.42 - t * 0.08, 9, 0); m.at(0, 0.3, -2.7, 0, 0.1, 0, 0.36, () => maw(m, 1, 0.42, 0)); }
    });
  }
  // around the big oak out front. it goes in and out of the lawn a couple times and comes up by the street
  const OAK = [-16.5, 11];
  function sandworm(m) {
    body(m, [[-12.9, -0.9, 14.4], [-12.3, 1.7, 13.6], [-11.9, 2.9, 11.9], [-12.2, 1.7, 10.1], [-12.9, -0.9, 9.3]], t => 0.78 + 0.12 * sin(t * Math.PI), 11);
    body(m, [[-14.2, -0.9, 14.5], [-15.4, 1.5, 14.7], [-17.2, 2.5, 14.8], [-19, 1.5, 14.5], [-20.2, -0.9, 14.1]], t => 0.88 + 0.1 * sin(t * Math.PI), 11);
    const H = [-22.2, 6.5, 6.9]; body(m, [[-20.4, -0.8, 11.9], [-20.9, 1.6, 11.8], [-21.0, 4.2, 11.4], [-21.1, 6.3, 9.9], [-21.6, 7.0, 8.3], H], t => 1.12 - t * 0.02, 17);
    m.at(...H, -0.42, -0.2, 0.06, 1.12, () => maw(m, 1, 0.36, 1));
    for (const [x, z, r, h] of [[-12.8, 14.3, 1.9, 0.6], [-12.8, 9.5, 1.8, 0.55], [-14.4, 14.5, 1.9, 0.5], [-20.0, 14.2, 2.0, 0.6], [-20.5, 11.9, 2.3, 0.75]]) mound(m, x, z, r, h);
    // the tail
    body(m, [[-9.2, -0.6, 14.6], [-8.7, 1.1, 14.5], [-8.9, 2.5, 14.1], [-9.7, 3.4, 13.6]], t => 0.62 * (1 - t) + 0.05, 9); mound(m, -9.1, 14.6, 1.5, 0.45);
  }
  const MAKE = { colossus, skullport, sandworm }, KINDS = Object.keys(MAKE);
  const sculpt = k => { sd = 77; const rough = k.endsWith("~"), m = new (rough ? Rough : Sculpt)(); MAKE[rough ? k.slice(0, -1) : k](m); return m.geometry(); };
  // [x, z, half as wide, half as long, bottom, top, turned]. only what a car can reach
  const SOLID = [[-12.3, 6.2, 1.3, 0.8, 0, 3], [-14.6, 6.2, 1.5, 1.4, 0, 0.9], [2.6, -16.6, 4.4, 0.45, 0, 1.4], [2.6, -9.6, 4.4, 0.45, 0, 1.4], [-12.7, 13.9, 0.9, 1.1, 0, 2], [-12.6, 9.8, 0.9, 0.9, 0, 2], [-12.0, 11.9, 0.8, 1.2, 2, 3.8], [-15, 14.6, 1.1, 0.9, 0, 2], [-19.4, 14.4, 1.1, 0.9, 0, 2], [-17.2, 14.8, 1.4, 0.9, 1.5, 3.5], [-20.7, 11.8, 1.15, 1.15, 0, 5], [-9.0, 14.5, 0.6, 0.6, 0, 2.5]];
  // what each one lights up at night: x, y, height, how far, color
  const GLOW = [[8, 0, 6, 11, [0.3, 3.2, 0.7]], [-10.5, 0, 9, 9, [0.2, 2.2, 0.5]], [-3, -13, 2, 8, [4, 0.6, 0.15]], [3, -13, 2, 6, [4, 0.6, 0.15]], [-22.6, 5, 5.5, 6, [1.6, 1.9, 0.25]]];
  function place(c, prop) {
    for (const k of KINDS) { prop(k, ...O, 0, 0, 0xffffff); Object.assign(c.props[c.props.length - 1], { fix: 1, s: 1 }); }
    for (const [x, z, hw, hl, z0, z1] of SOLID) c.solids.push({ x: O[0] + x, y: O[1] + z, c: 1, s: 0, hw, hl, z0, z1 });
    for (const [x, y, z, r, col] of GLOW) c.strings.push({ x: O[0] + x, y: O[1] + y, z, i: c.strings.length, c: col, spill: r, size: 0 });
  }
  return { KINDS, FAR: KINDS.map(k => k + "~"), sculpt, place };
})();
