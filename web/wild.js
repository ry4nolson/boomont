// three rough ideas for the house behind the skeleton yard. add ?house=bones, ?house=ship or ?house=truck to the address to see one.
// without that nothing changes. these are drafts to pick from, not finished: you can still drive through the new parts.
// everything is in map meters around O. x is east, y is up, z is south, the street is off to the west
"use strict";
(() => {
  const pick = new URLSearchParams(location.search).get("house"); if (!["bones", "ship", "truck"].includes(pick)) return;
  const { Sculpt, C, E, add, mix, unit, curve, skull, long, hand, trunk, boneC, DARK } = BONES, O = [-2578, 768], HP = Math.PI / 2, LIFT = 5.2;
  let sd = 77; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, sin = Math.sin, cos = Math.cos;
  const rgb = (r, g, b, w = 0.12) => { const k = 1 - w / 2 + R() * w; return C(r * k, g * k, b * k); };
  // a round thing whose axis points at the street, or off to the side
  const west = (m, x, y, z, s, f) => m.at(x, y, z, -HP, -HP, 0, s, f), across = (m, x, y, z, s, f) => m.at(x, y, z, 0, HP, 0, s, f);

  // ---------------------------------------------------------------- one: a giant climbing out through the roof
  function bones(m) {
    const S = 18, hip = [8.4, 2.6, 0], lean = -0.86; m.at(...hip, -HP, lean, 0, S, () => m.at(0, -0.95, 0, 0, 0, 0, 1, () => trunk(m)));
    const at = (x, y, z) => { y -= 0.95; const b = y * cos(lean) - z * sin(lean), d = y * sin(lean) + z * cos(lean); return [hip[0] + d * S, hip[1] + b * S, hip[2] - x * S]; };
    const big = (a, b, r) => long(m, a, b, r, 1, 12), arm = (sh, el, wr) => { m.ball(...sh, 0.75, 0.75, 0.75, boneC(sh), 14, 9); big(sh, el, 0.42); m.ball(...el, 0.62, 0.6, 0.62, boneC(el, 0.9), 14, 9); for (const q of [-0.28, 0.28]) big(add(el, [0, 0, q]), add(wr, [0, 0, q]), 0.24); };
    // one arm holds it up on the lawn, the other one found a car
    const n = at(0.198, 1.445, 0.01), s = at(-0.198, 1.445, 0.01), wS = [-13.2, 1.9, 7.4], wN = [-9.6, 16.6, -8.6];
    arm(s, [-6.2, 9.4, 10.6], wS); hand(m, wS, [-0.9, -0.34, -0.2], [0, -1, 0], -1, 0.13, 27);
    arm(n, [-3.6, 11.2, -9.4], wN); hand(m, wN, [-0.5, 0.86, 0.1], [-0.86, -0.5, 0], 1, 0.55, 27);
    m.at(-12.7, 19.0, -8.3, 0.2, 0.15, 0.45, 1.25, () => junker(m));
    // the head, looking right at whoever's in the street
    const nk = at(0, 1.575, 0.02), H = [-7.6, 12.6, 0]; m.tube(curve([nk, [-3.2, 11.3, 0], [-5.2, 11.9, 0]], 14), t => (Math.round(t * 14) % 2 ? 0.52 : 0.36), 10, (t, p) => boneC(p, 0.92)); skull(m, ...H, 33, -HP, -0.2, 0.08, 0.5);
    for (const k of [-1, 1]) { const p = [H[0] - 1.72, H[1] - 0.72, H[2] + k * 0.86]; m.ball(...p, 0.5, 0.5, 0.5, E(0.2, 1, 0.35), 12, 8); }
    // what's left of the roof
    for (let i = 0; i < 46; i++) { const a = i / 46 * TAU, r = 4.6 + R() * 1.3, x = hip[0] - 1.6 + cos(a) * r * 0.95, z = sin(a) * r * 1.12, y = 4.3 - Math.abs(x - 5.1) * 0.35 + R() * 0.5; m.at(x, y, z, a + HP + R() * 0.5, -0.5 - R() * 0.7, R() - 0.5, 1, () => m.box(0, 0, 0, 0.5 + R() * 1.1, 0.9 + R() * 1.5, 0.09, i % 4 ? rgb(0.44, 0.33, 0.27) : rgb(0.76, 0.6, 0.4))); }
    for (let i = 0; i < 16; i++) { const a = R() * TAU, r = 4.4, p = [hip[0] - 1.6 + cos(a) * r, 3.3, sin(a) * r * 1.1]; m.board(p, add(p, [cos(a) * 1.4, 1.8 + R() * 1.6, sin(a) * 1.4]), 0.12, 0.24, rgb(0.78, 0.62, 0.42)); }
    m.lathe(hip[0] - 1.6, 3.95, 0, [[4.7, 0], [0.01, 0.25]], 24, C(0.05, 0.05, 0.04)); for (let i = 0; i < 26; i++) { const a = R() * TAU, r = R() * 4; m.ball(hip[0] - 1.6 + cos(a) * r, 4.35, sin(a) * r, 0.35, 0.2, 0.35, E(0.15, 0.95, 0.3), 7, 4); }
    skullport(m);
  }
  // the carport is a skull and the driveway goes in its mouth
  function skullport(m) {
    const i = m.p.length, s = 47, cy = 8.1, ky = 0.84; skull(m, 5.6, cy, -13.1, s, -HP, 0, 0, 0); let w = i; const j = m.a.length;
    const A = i / 3; for (let k = A; k < j; k++) m.p[k * 3 + 1] *= ky;      // squashed a little, or it's taller than the giant
    // throw out its jaw. ours is laying on the ground with a gap to drive in through
    const low = 2.2; for (let k = A; k < j; k += 3) if ([0, 1, 2].every(q => m.p[(k + q) * 3 + 1] < low + 0.35)) for (let q = 0; q < 9; q++) m.p[k * 3 + q] = m.p[k * 3 + q % 3];
    for (const k of [-1, 1]) { const z = -13.1 + k * 3.45; m.tube(curve([[8.6, 4.4, z], [8.2, 1.4, z], [6, 0.35, z], [0, 0.3, z + k * 0.05], [-1.6, 0.35, z - k * 0.25]], 18), [0.35, 0.5, 0.5, 0.45, 0.4], 10, (t, p) => boneC(p, 0.95)); for (let q = 0; q < 8; q++) m.box(-1.3 + q * 0.95, 0.55, z, 0.62, 0.75 + (q % 3) * 0.12, 0.42, C(0.93, 0.9, 0.8), 0, 0); m.ball(3.05, cy * ky - 0.45, -13.1 + k * 1.22, 0.72, 0.62, 0.72, E(1, 0.22, 0.05), 12, 8); }
  }
  // nobody's car in particular
  function junker(m) {
    const body = rgb(0.62, 0.16, 0.12, 0), gl = C(0.1, 0.12, 0.14), prof = [[-2.3, 0.62], [-2.2, 0.86], [-1.0, 0.98], [-0.35, 1.42], [0.95, 1.45], [1.6, 1.02], [2.25, 0.95], [2.3, 0.6]];
    m.surf(8, prof.length - 1, (u, v) => { const [z, h] = prof[Math.round(v * (prof.length - 1))], a = -1 + u * 2, w = 0.88 - Math.max(0, h - 1) * 0.32; return [a * w, h - Math.abs(a) ** 6 * 0.1, z]; }, (u, v) => { const j = Math.floor(v * (prof.length - 1)); return j === 2 || j === 4 ? gl : body; }, { two: 1 });
    for (const k of [-1, 1]) m.surf(prof.length - 1, 2, (u, v) => { const [z, h] = prof[Math.round(u * (prof.length - 1))], w = 0.88 - Math.max(0, h - 1) * 0.32; return [k * (v ? 0.88 + (w - 0.88) * v : 0.86), v === 0 ? 0.35 : v === 0.5 ? Math.min(0.9, h - 0.05) : h - 0.1, z]; }, (u, v) => (v > 0.5 && u > 0.3 && u < 0.75 ? gl : body), { two: 1 });
    m.box(0, 0.32, 0, 1.6, 0.1, 4.4, C(0.12, 0.11, 0.1)); for (const x of [-0.8, 0.8]) for (const z of [-1.4, 1.4]) m.at(x, 0.36, z, 0, 0, HP, 1, () => m.lathe(0, -0.11, 0, [[0.01, 0], [0.36, 0], [0.36, 0.22], [0.01, 0.22]], 14, C(0.09, 0.09, 0.09))); for (const x of [-0.6, 0.6]) { m.ball(x, 0.72, -2.27, 0.15, 0.12, 0.07, E(1, 0.9, 0.6), 8, 5); m.box(x, 0.72, 2.3, 0.35, 0.13, 0.05, E(1, 0.08, 0.05)); }
  }

  // ---------------------------------------------------------------- two: how'd that get up there
  function ship(m) {
    m.at(1.2, 3.7, 0.2, -HP, 0.14, 0.09, 1, () => {
      const L = 29, half = t => 4.3 * Math.min(1, Math.pow(Math.max(0, t) / 0.36, 0.58)) * (t > 0.6 ? 1 - (t - 0.6) * 0.42 : 1), deck = t => 5 + 2.2 * Math.pow(1 - t, 3) + (t > 0.72 ? 0.5 : 0), keel = t => 3.1 * Math.pow(Math.max(0, 0.24 - t) / 0.24, 1.7), Z = t => -L / 2 + t * L, wood = [[0.3, 0.19, 0.11], [0.36, 0.23, 0.13], [0.26, 0.16, 0.1]];
      const rail = t => deck(t) + 0.95 + (t > 0.72 ? 2.3 : 0) + (t < 0.2 ? 0.7 : 0);
      for (const k of [-1, 1]) m.surf(46, 14, (u, v) => { const b = half(u), y0 = keel(u), y1 = rail(u), y = y0 + (y1 - y0) * v; return [k * b * Math.pow(Math.min(1, v * 1.45), 0.5) * (1 - Math.max(0, v - 0.7) * 0.3), y, Z(u)]; }, (u, v) => { const j = Math.floor(v * 14); if (j === 8) return C(0.62, 0.47, 0.16); if (j === 11) return C(0.42, 0.08, 0.07); return rgb(...(j < 5 ? [0.17, 0.19, 0.14] : wood[j * 5 % 3]), 0.1); }, { two: 1 });
      const floor = (a, b, h) => m.surf(10, 16, (u, v) => { const t = a + (b - a) * v; return [(u * 2 - 1) * half(t) * 0.95, deck(t) + h, Z(t)]; }, u => rgb(...(Math.floor(u * 10) % 2 ? [0.52, 0.4, 0.27] : [0.4, 0.3, 0.19]), 0.05), { two: 1, mid: () => [0, 0, 0] });
      floor(0.02, 0.74, 0); floor(0.72, 1, 2.3); { const t = 0.72, b = half(t); for (let i = 0; i < 12; i++) m.box((i - 5.5) * b * 0.16, deck(t) - 0.5, Z(t), b * 0.155, 2.85, 0.12, rgb(...wood[i % 3])); for (const x of [-2, 0, 2]) m.box(x, deck(t) + 0.3, Z(t) - 0.09, 0.8, 1.2, 0.06, E(1, 0.62, 0.18)); }
      // the back of it, with the captain's windows
      m.surf(8, 6, (u, v) => { const y = keel(1) + (rail(1) - keel(1)) * v; return [(u * 2 - 1) * half(1) * Math.pow(Math.min(1, v * 1.45), 0.5) * (1 - Math.max(0, v - 0.7) * 0.3), y, Z(1)]; }, (u, v) => rgb(...wood[Math.floor(v * 6) % 3]), { two: 1 }); for (const y of [4.1, 6.1]) for (const x of [-2.1, -0.7, 0.7, 2.1]) { m.box(x, y, Z(1) + 0.05, 1.05, 1.35, 0.1, C(0.66, 0.5, 0.17)); m.box(x, y + 0.12, Z(1) + 0.12, 0.8, 1.1, 0.06, E(1, 0.62, 0.18)); }
      for (const k of [-1, 1]) { m.tube([0, 0.1, 0.2, 0.3, 0.45, 0.6, 0.715].map(t => [k * half(t) * 0.92, rail(t), Z(t)]), 0.13, 6, C(0.2, 0.13, 0.08)); m.tube([0.725, 0.85, 1].map(t => [k * half(t) * 0.92, rail(t), Z(t)]), 0.15, 6, C(0.62, 0.47, 0.16)); m.ball(k * half(1) * 0.8, rail(1) + 0.9, Z(1), 0.42, 0.6, 0.42, E(1, 0.7, 0.2), 8, 6); for (let i = 0; i < 6; i++) { const t = 0.27 + i * 0.075, x = k * half(t), y = deck(t) - 1.55; m.box(x * 0.97, y - 0.45, Z(t), 0.25, 0.95, 0.95, E(0.9, 0.2, 0.03)); m.tube([[x * 0.8, y, Z(t)], [x + k * 1.1, y + 0.1, Z(t)]], [0.3, 0.25], 10, C(0.08, 0.08, 0.09)); } }
      // sticks and rags
      const mast = (z, h, sails) => { const y0 = 5; m.tube([[0, y0 - 1, z], [0, y0 + h * 0.6, z], [0, y0 + h, z]], [0.42, 0.3, 0.14], 10, C(0.28, 0.18, 0.1)); m.lathe(0, y0 + h * 0.7, z, [[0.35, 0], [0.95, 0.15], [1.05, 1.0], [0.92, 1.0]], 12, C(0.24, 0.15, 0.09));
        for (const [w, lo, hi, em] of sails) { const yh = y0 + hi, yl = y0 + lo; m.tube([[-w / 2 - 0.5, yh, z - 0.35], [0, yh + 0.1, z - 0.4], [w / 2 + 0.5, yh, z - 0.35]], [0.1, 0.2, 0.1], 7, C(0.28, 0.18, 0.1)); const sd = R() * 9;
          m.surf(em ? 44 : 26, em ? 34 : 18, (u, v) => { const a = u * 2 - 1, rag = v > 0.93 ? (sin(u * 34 + sd) + sin(u * 71 + sd)) * 0.3 : 0; return [a * w / 2 * (0.92 + v * 0.12), yh - (yh - yl) * v - rag * 1.1 + a * a * v * 0.6, z - 0.45 - sin(Math.PI * Math.min(1, v * 0.9 + 0.05)) * (1 - a * a * 0.55) * 2.1]; }, (u, v) => {
            if (sin(u * 23 + sd) * sin(v * 17 + sd * 2) > (em ? 0.985 : 0.96) || (v > 0.8 && sin(u * 41 + sd) > 0.93)) return -1; if (em) { const x = (u - 0.5) * w, y = (0.47 - v) * (yh - yl), q = (a, b, rx, ry) => ((x - a) / rx) ** 2 + ((y - b) / ry) ** 2 < 1; const bar = s => Math.abs(y + 1.35 - s * x * 0.42) < 0.24 && Math.abs(x) < 3.1; if (q(0.68, 0.5, 0.48, 0.52) || q(-0.68, 0.5, 0.48, 0.52) || q(0, -0.25, 0.2, 0.32)) return C(0.05, 0.04, 0.05); if (q(0, 0.6, 1.6, 1.45) || (Math.abs(x) < 0.95 && y < 0.1 && y > -1.15 && !(y < -0.7 && Math.abs(x * 3 % 1) < 0.25))) return C(0.86, 0.82, 0.72); if (bar(1) || bar(-1)) return C(0.86, 0.82, 0.72); }
            return rgb(0.17, 0.05, 0.06, 0.06); }, { two: 1 }); } };
      mast(-7.6, 14, [[8.2, 2.6, 7.9], [6.2, 8.7, 12.8]]); mast(0.2, 18, [[10.6, 2.8, 10.2, 1], [7.4, 11, 16.2]]); mast(8.4, 14.5, [[7.6, 5.2, 9.8], [5.6, 10.6, 13.6]]);
      m.tube([[0, 7.4, -12.6], [0, 9.5, -18], [0, 11, -21.6]], [0.42, 0.3, 0.12], 9, C(0.28, 0.18, 0.1)); m.surf(10, 8, (u, v) => mix(mix([0, 17.5, -8], [0, 10.8, -20.6], u), mix([0.9, 8.3, -9.2], [0.9, 9.6, -18.6], u), v), (u, v) => (sin(u * 19) * sin(v * 13) > 0.8 ? -1 : rgb(0.2, 0.06, 0.07, 0.06)), { two: 1 });
      for (const [a, b] of [[[0, 11, -21.6], [0, 19, -7.6]], [[0, 19, -7.6], [0, 23, 0.2]], [[0, 23, 0.2], [0, 19.5, 8.4]], [[0, 19.5, 8.4], [0, 9, 14.3]]]) m.tube([a, b], 0.045, 4, C(0.12, 0.1, 0.08)); for (const [z, h] of [[-7.6, 14], [0.2, 18], [8.4, 14.5]]) for (const k of [-1, 1]) for (const d of [-0.2, 1.1, 2.4]) m.tube([[k * 3.9, 6.2, z + d], [0, 5 + h * 0.68, z]], 0.05, 4, C(0.12, 0.1, 0.08));
      { const fl = (u, v) => { const x = u * 4.2; return [sin(x * 1.4) * 0.35 * u, 25.4 - v * 2.4 + sin(x * 1.1) * 0.2 - u * 0.4, 0.2 + x]; }; m.tube([[0, 22.5, 0.2], [0, 25.6, 0.2]], 0.08, 5, C(0.3, 0.2, 0.1)); m.surf(20, 12, fl, (u, v) => { const x = u * 4.2 - 1.9, y = 1.2 - v * 2.4, q = (a, b, r) => (x - a) ** 2 + (y - b) ** 2 < r * r; if (q(-0.22, 0.35, 0.16) || q(0.22, 0.35, 0.16)) return C(0.04, 0.04, 0.04); return q(0, 0.3, 0.58) || (Math.abs(x) < 0.32 && y < 0 && y > -0.5) || Math.abs(Math.abs(y + 0.6) - Math.abs(x) * 0.35) < 0.11 && Math.abs(x) < 1 ? C(0.9, 0.88, 0.8) : C(0.06, 0.05, 0.06); }, { two: 1 }); }
      // who's on the front, and who's driving
      skull(m, 0, 6.0, -15.6, 15, 0, -0.1, 0, 0.35); for (const k of [-1, 1]) { m.ball(k * 0.47, 5.95, -16.65, 0.2, 0.2, 0.2, E(0.1, 1, 0.75), 9, 6); m.tube(curve([[k * 1.0, 6.9, -15.2], [k * 2.4, 7.9, -15.2], [k * 2.7, 9.2, -16.2]], 10), [0.36, 0.28, 0.03], 8, (t, p) => boneC(p, 0.85)); }
      const guy = (x, y, z, a, s, up) => m.at(x, y, z, a, 0, 0, s, () => BONES.human(m, { arm: k => (k === up ? [[k * 0.36, 1.62, -0.05], [k * 0.42, 1.92, -0.1], [0, 1, 0], [0, 0, -1], 0.4] : [[k * 0.34, 1.2, -0.05], [k * 0.26, 1.12, -0.36], [0, 0, -1], [0, -1, 0], 0.7]), leg: k => [[k * 0.15, 0.48, -0.03], [k * 0.16, 0.08, 0.01]] })); guy(0, 7.8, 9.9, 0, 1.6, 0); m.at(0, 8.6, 8.9, 0, HP, 0, 1, () => { m.lathe(0, 0, 0, [[0.75, 0], [0.9, 0], [0.9, 0.1], [0.75, 0.1]], 16, C(0.4, 0.25, 0.12)); for (let i = 0; i < 4; i++) m.box(0, 0, 0, 2.3, 0.07, 0.08, C(0.4, 0.25, 0.12), i * Math.PI / 4); });
    });
    // and something came with it
    const arm = (pts, r0, sd) => { const P = curve(pts, 46), r = t => r0 * Math.pow(1 - t, 0.75) + 0.07; m.tube(P, r, 14, t => C(...mix([0.27, 0.1, 0.36], [0.55, 0.19, 0.46], 0.5 + 0.5 * sin(t * 44 + sd)))); for (let i = 2; i < 44; i++) { const p = P[i], d = unit(add(P[i + 1], P[i - 1], -1)), q = r(i / 46), nx = unit(BONES.cross(d, [0, 0, 1])); for (const k of [-0.42, 0.42]) { const o = unit(add(nx.map(v => v * -1), [0, 0, 1], k)); const c = add(p, o, q * 0.96); m.ball(...c, q * 0.27, q * 0.27, q * 0.27, E(0.15, 0.95, 0.85), 7, 4); } } };
    arm([[-13.6, -0.8, 5.8], [-15.2, 5.6, 5.6], [-12.4, 11.6, 4.6], [-8.2, 13.2, 1.8], [-6, 10.4, -2.4], [-7.6, 7.6, -4.4]], 1.25, 1); arm([[-4, -0.8, 13.4], [-5.2, 7, 14], [-2.6, 14.5, 11], [1, 17, 7], [0.4, 20.5, 4.6], [-2.6, 21.6, 5.6], [-2.4, 19.6, 7]], 1.35, 2); arm([[8, -0.8, 13], [9.6, 6.5, 14.2], [12, 12.2, 11.4], [10.8, 13, 5.4], [8.4, 11, 1.6]], 1.2, 3); arm([[12.2, 2.5, -7.4], [14.6, 9.4, -9.8], [11.6, 15.6, -10.6], [7, 16.4, -8], [6, 19, -6.6]], 1.1, 5);
    for (let i = 0; i < 60; i++) { const a = R() * TAU, x = 5 + cos(a) * (7 + R() * 2.4), z = sin(a) * (5 + R() * 3), y = 3.4 + R() * 0.9; m.at(x, y, z, R() * TAU, R() - 0.5, R() - 0.5, 1, () => m.box(0, 0, 0, 0.4 + R() * 1.3, 0.1, 0.4 + R(), i % 3 ? rgb(0.44, 0.33, 0.27) : rgb(0.76, 0.6, 0.4))); }
  }

  // ---------------------------------------------------------------- three: lifted
  const CH = C(0.68, 0.71, 0.76), CH2 = C(0.45, 0.48, 0.53), RUB = C(0.075, 0.075, 0.08);
  function truck(m) {
    const B = LIFT, r = 3.05, w = 2.9;
    for (const x of [-0.9, 12.6]) for (const z of [-8, 8]) {
      const k = Math.sign(z); across(m, x, r, z, 1, () => { const d = w / 2; m.lathe(0, 0, 0, [[1.55, -d * 0.86], [2.3, -d], [2.8, -d * 0.93], [r - 0.12, -d * 0.7], [r - 0.12, d * 0.7], [2.8, d * 0.93], [2.3, d], [1.55, d * 0.86]], 40, RUB); m.lathe(0, 0, 0, [[1.6, d * 0.9], [1.42, d * 0.93], [1.3, d * 0.5], [0.5, d * 0.66], [0.42, d * 0.98], [0.01, d * 1.02]], 24, i => (i % 2 ? CH2 : CH)); m.lathe(0, 0, 0, [[1.6, -d * 0.9], [1.3, -d * 0.5], [0.5, -d * 0.66], [0.42, -d * 0.98], [0.01, -d]], 24, i => (i % 2 ? CH2 : CH));
        for (let i = 0; i < 22; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? 0.5 : 0)) / 22 * TAU; m.at(cos(a) * (r - 0.08), s * d * 0.42, sin(a) * (r - 0.08), 0, 0, 0, 1, () => m.at(0, 0, 0, a, 0, 0, 1, () => m.box(0, -d * 0.44, 0, 0.42, d * 0.88, 0.46, C(0.1, 0.1, 0.105), 0, 0))); } for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; for (const s of [-1, 1]) m.ball(cos(a) * 0.95, s * d * 0.62, sin(a) * 0.95, 0.24, 0.12, 0.24, C(0.06, 0.06, 0.06), 8, 4); } });
      m.tube([[x, r, z - k * 1.2], [x, r, 0]], 0.32, 10, C(0.16, 0.16, 0.17)); for (const q of [-0.8, 0.8]) { const a = [x + q * 0.5, r + 0.2, z - k * 2.5], b = [x + q * 1.9, B + 0.1, z - k * 3.1]; m.tube([a, b], 0.17, 8, CH); m.tube(curve(Array.from({ length: 31 }, (_, i) => { const t = 0.12 + i / 30 * 0.76, g = i / 30 * TAU * 5; return add(mix(a, b, t), [cos(g) * 0.36, 0, sin(g) * 0.36]); }), 90), 0.075, 5, C(0.95, 0.75, 0.05)); }
    }
    for (const x of [-0.9, 12.6]) m.ball(x, r, 0, 0.85, 0.8, 0.85, C(0.7, 0.1, 0.08), 14, 9); m.tube([[-0.9, r, 0], [12.6, r, 0]], 0.2, 8, CH2); for (const z of [-4.6, 4.6]) { m.box(5.6, B - 0.75, z, 17.5, 0.6, 0.5, C(0.72, 0.1, 0.07)); for (const x of [-0.9, 12.6]) m.tube([[x, r, z * 0.8], [5.8, B - 0.6, z]], 0.13, 7, C(0.72, 0.1, 0.07)); } for (const x of [-2, 3, 8, 13]) m.box(x, B - 0.7, 0, 0.4, 0.45, 9.4, C(0.72, 0.1, 0.07));
    // the front porch is up there too, with a grille under it
    m.box(-1.8, B - 0.25, -2.1, 3.4, 0.27, 14.4, C(0.5, 0.37, 0.25)); m.tube(curve([[-3.0, B - 2.2, -8.6], [-3.9, B - 2.2, -6], [-4.1, B - 2.2, -2], [-3.9, B - 2.2, 2.5], [-3.0, B - 2.2, 5]], 16), 0.34, 10, CH); for (const z of [-7, -4.6, 0.4, 3.4]) m.tube([[-3.6, B - 2.2, z], [-1.4, B - 0.4, z]], 0.13, 7, CH2);
    for (let i = 0; i < 13; i++) { const z = -7.2 + i * 0.86; m.surf(4, 1, (u, v) => { const a = u * TAU; return v ? [-3.7, B - 1.75 + 0.0, z] : [-3.55 + cos(a) * 0.12, B - 0.28, z + sin(a) * 0.4]; }, C(0.94, 0.92, 0.84), { wrap: 1, mid: () => [-3.6, B - 1, z] }); if (i < 12) m.surf(4, 1, (u, v) => { const a = u * TAU; return v ? [-3.8, B - 0.75, z + 0.43] : [-3.75 + cos(a) * 0.12, B - 1.95, z + 0.43 + sin(a) * 0.38]; }, C(0.94, 0.92, 0.84), { wrap: 1, mid: () => [-3.7, B - 1.2, z + 0.43] }); }
    for (const z of [-8.9, 5.3]) west(m, -4.5, B - 0.5, z, 1, () => { m.lathe(0, 0, 0, [[0.5, -1.1], [1.05, -0.3], [1.15, 0.2], [0.98, 0.24]], 20, CH); m.lathe(0, 0, 0, [[0.98, 0.12], [0.6, 0.24], [0.01, 0.3]], 20, E(1, 0.92, 0.65)); });
    // flames up the front of the roof
    const RY = (x, z) => B + 2.5 + (5.65 - Math.abs(x - 5.1)) * 0.5 + 0.02;
    for (let i = 0; i < 9; i++) { const z0 = -8.2 + i * 2.15, len = 3.6 + (i % 3) * 0.7 + R() * 0.5, sway = (R() - 0.5) * 1.3; for (const [k, col, up] of [[1, C(0.8, 0.09, 0.04), 0.05], [0.72, C(0.96, 0.42, 0.04), 0.08], [0.42, C(1, 0.82, 0.12), 0.11]]) m.surf(4, 12, (u, v) => { const wd = 1.16 * k * Math.pow(1 - v, 0.8) * (0.8 + 0.35 * sin(v * 5 + i)), x = -0.55 + v * len * (0.5 + 0.5 * k), z = z0 + sin(v * 4.2) * sway * v + (u * 2 - 1) * wd; return [x, RY(x, z) + up, z]; }, col, { two: 1 }); }
    // the motor. it wouldn't fit under the hood because there isn't one
    m.at(4.6, B + 3.9, 0.2, -HP, 0, 0, 2.3, () => {
      m.box(0, -0.7, 0, 1.0, 1.3, 2.5, C(0.75, 0.12, 0.07)); for (const k of [-1, 1]) {
        m.at(k * 0.62, 0.35, 0, 0, 0, -k * 0.75, 1, () => { m.box(0, -0.3, 0, 0.66, 0.75, 2.4, C(0.75, 0.12, 0.07)); m.box(0, 0.45, 0, 0.7, 0.2, 2.45, CH2); m.box(0, 0.65, 0, 0.5, 0.26, 2.3, CH); for (let i = 0; i < 7; i++) m.box(0, 0.9, -0.9 + i * 0.3, 0.42, 0.04, 0.1, CH2); });
        for (let i = 0; i < 4; i++) { const z = -0.9 + i * 0.6, e = [k * (3.0 + i * 0.12), 2.15 + i * 0.16, z + 0.75]; m.tube(curve([[k * 0.95, 0.35, z], [k * 1.55, 0.28, z + 0.05], [k * 2.2, 0.75, z + 0.3], e], 14), t => 0.15 + t * 0.09, 12, (t) => (t > 0.85 ? C(0.42, 0.3, 0.5) : t < 0.2 ? C(0.66, 0.5, 0.3) : CH), { cap: false }); m.ball(...e, 0.2, 0.2, 0.2, E(1, 0.35, 0.05), 8, 5);
          const d = unit([k * 0.75, 0.8, 0.35]); for (const [ln, rr, c, o] of [[2.1, 0.36, E(1, 0.24, 0.02), 0], [1.5, 0.24, E(1, 0.6, 0.08), 0.03], [0.9, 0.13, E(0.5, 0.65, 1), 0.06]]) m.tube(curve([0, 0.3, 0.6, 1].map(t => add(add(e, d, ln * t), [sin(t * 7 + i) * 0.16 * t, sin(t * 5 + i * 2) * 0.1, o])), 12), t => rr * Math.pow(1 - t, 0.7) * (0.75 + 0.5 * sin(t * 3)) + 0.01, 8, c); } }
      m.box(0, 0.75, 0, 0.8, 0.4, 2.0, CH2); m.box(0, 1.12, 0, 1.15, 0.85, 1.9, CH); for (let i = 0; i < 9; i++) m.box(0, 1.1, -0.82 + i * 0.205, 1.24, 0.9, 0.07, CH2);
      m.surf(16, 6, (u, v) => { const a = u * TAU, c = Math.sign(cos(a)) * Math.pow(Math.abs(cos(a)), 0.45), s = Math.sign(sin(a)) * Math.pow(Math.abs(sin(a)), 0.45); return [c * (0.62 + v * 0.42), 2.35 + s * (0.32 + v * 0.2) + v * 0.15, 0.85 - v * 2.0]; }, C(0.75, 0.12, 0.07), { wrap: 1, mid: j => [0, 2.4, 0.85 - j / 6 * 2], }); m.box(0, 1.95, -0.98, 1.95, 1.1, 0.05, C(0.03, 0.03, 0.03)); for (const x of [-0.62, 0, 0.62]) m.at(x, 2.5, -1.06, 0, -0.5, 0, 1, () => m.ball(0, 0, 0, 0.27, 0.42, 0.03, CH, 14, 6));
      for (const [y, rr] of [[1.55, 0.42], [-0.15, 0.5]]) m.at(0, y, -1.42, 0, -HP, 0, 1, () => m.lathe(0, 0, 0, [[0.01, 0.2], [rr, 0.2], [rr, -0.2], [0.01, -0.2]], 18, CH2)); for (const k of [-1, 1]) m.board([k * 0.45, 1.55, -1.42], [k * 0.52, -0.15, -1.42], 0.3, 0.05, C(0.05, 0.05, 0.05), [0, 0, 1]);
    });
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, p = [4.7 + cos(a) * 3.2, B + 3.6, 0.2 + sin(a) * 2.9]; m.at(...p, a + HP, -0.8, R() - 0.5, 1, () => m.box(0, 0, 0, 1.2, 0.5 + R() * 0.7, 0.08, i % 2 ? CH2 : rgb(0.44, 0.33, 0.27))); }
    // wing, stacks, and the back end
    const wy = B + 8.6; m.surf(2, 10, (u, v) => { const a = v * TAU; return [13.1 + cos(a) * 1.75, wy + sin(a) * (cos(a) > 0 ? 0.12 : 0.24) + (cos(a) + 1) * 0.35, -9.6 + u * 19.2]; }, C(0.75, 0.12, 0.07), { two: 1 }); for (const z of [-9.7, 9.7]) m.box(13.2, wy - 0.9, z, 4.2, 2.3, 0.14, C(0.95, 0.75, 0.05)); for (const z of [-5, 5]) for (const x of [12.2, 14]) m.tube([[x, B + 2.6, z], [x + 0.3, wy + 0.1, z]], 0.13, 7, CH);
    for (const z of [-7.4, 7.8]) { m.tube([[10.2, B + 1, z], [10.2, B + 8.2, z], [10.8, B + 9.4, z]], 0.36, 12, CH, { cap: false }); m.tube([[10.75, B + 9.2, z], [11.5, B + 10.6, z], [12.1, B + 12.4, z]], t => 0.42 * Math.pow(1 - t, 0.8) + 0.02, 8, E(1, 0.3, 0.03)); }
    { const a = [-2.6, B, 4.9], b = [-6.4, 0, 4.9]; for (const k of [-0.4, 0.4]) m.tube([add(a, [0, 0, k]), add(b, [0, 0, k])], 0.07, 6, CH2); for (let i = 1; i < 14; i++) { const p = mix(b, a, i / 14); m.box(p[0], p[1], p[2], 0.1, 0.05, 0.8, CH2); } }
  }

  const MAKE = { bones, ship, truck }, sculpt = YARD.sculpt, place = YARD.place, build = YARD.build;
  YARD.KINDS.push("wild"); window.YARD_BUILD.wild = m => m.box(0, 0, 0, 0.1, 0.1, 0.1, PART.white);
  YARD.sculpt = k => { if (k !== "wild") return sculpt(k); const m = new Sculpt(); MAKE[pick](m); return m.geometry(); };
  YARD.place = (c, prop) => {
    place(c, prop); prop("wild", ...O, 0, 0, 0xffffff); const p = c.props[c.props.length - 1]; p.fix = 1; p.s = 1;
    const glow = (x, y, z, r, col) => c.strings.push({ x: O[0] + x, y: O[1] + y, z, i: c.strings.length, c: col, spill: r, size: 0 }), G = [0.3, 3.2, 0.7], F = [5, 1.7, 0.25];
    if (pick === "bones") { for (const q of [[6, 0, 6, 11], [-11, 0, 3, 8], [6, -4, 6, 7]]) glow(...q, G); glow(-2, -13, 2, 8, [4, 0.6, 0.15]); }
    if (pick === "ship") { for (const [x, y] of [[-14, 6], [-4, 13], [8, 13]]) glow(x, y, 2, 8, [0.2, 2.2, 2]); glow(2, 9, 5, 8, F); glow(2, -9, 5, 8, F); glow(15, 0, 6, 7, F); }
    if (pick === "truck") { for (const y of [-9, 9]) glow(4, y, 9, 11, F); glow(-10, -8.5, 1, 9, [5, 4.6, 3.2]); glow(-10, 5, 1, 9, [5, 4.6, 3.2]); c.props = c.props.filter(q => !(Math.hypot(q.x + 2582, q.y - 773) < 1.4)); for (const q of c.props) if (q.k === "porch" || q.k === "porchbits") q.z = LIFT; c.solids = c.solids.filter(s => Math.abs(s.x + 2581) > 1 || s.y < 759 || s.y > 773); }
  };
  YARD.build = T => {
    const f = build(T), { walls, band, roof, side, windw, kit, flat, K, CELL } = T, wt = [1.24, 1.22, 1.17];
    if (pick === "bones") f.carport = () => {};
    if (pick === "truck") f.ranchhouse = (b, S) => {
      const p = b.p, z = LIFT, h = z + b.h, br = [1.15, 1.45, 1.35], rf = [0.66, 0.49, 0.41], Q = { c: 1, s: 0 }; walls(p, z, h, "brick", br, 3.2, 3, false); band(p, z - 0.1, z + 0.12, 0.05, [0.3, 0.3, 0.32], "metal", false); T.floorUnder && T.floorUnder(p, z);
      b.signY = roof(Q, [-2578.15, 758.8, -2567.6, 777.15], h, 0.42, 0, "shingle", rf, "siding", [1.1, 1.08, 1.02], wt, 0.5).top; roof(Q, [-2572, 768.75, -2562.85, 777.05], h, 0.42, 0, "shingle", rf, "siding", [1.1, 1.08, 1.02], wt, 0.5);
      for (const E of S.Es) { const n = Math.max(1, Math.round(E.l / 4)); for (let i = 0; i < n; i++) windw(E, (i + 0.5) * E.l / n, z + 1.1, 0.85, 1.2, CELL.sash, 2, { trim: wt }); }
      for (const l of [[-2602.3, 757.3, -2562, 757.3, -2562, 781, -2602.3, 781], [-2602.3, 745.9, -2589.2, 744.3, -2586.6, 747.7, -2577.5, 746.5, -2577.5, 753.8, -2602.3, 757.4]]) flat(l, [], K.Y.drive, "lawn", [1.22, 1.12, 0.98]);
      flat([-2602.3, 755.9, -2589.7, 755, -2577.4, 753.4, -2577.3, 758.2, -2583, 758.3, -2602.3, 758.5], [], K.Y.drive + 0.004, "concrete", [0.6, 0.5, 0.41]);
    };
    return f;
  };
})();
