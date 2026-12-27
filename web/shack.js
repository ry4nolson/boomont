// the shack. way out past the last house, on the road up by the bayou, somebody built a place to get away from everybody and you found it.
// he'll come out and stand there, that's as friendly as it gets. what he says changes with how close you get and what time it is.
// he's in crew/list.json with "at": "shack", so whoever's playing as him isn't also standing in the yard yelling at you.
"use strict";
const SHACK = (() => {
  const NAME = "go away", C = { x: -572.1, y: -1702.8 }, U_ = [-0.146, 0.989], N = [0.989, 0.146];      // the middle of the shack, along the road (south), and toward the road
  const at = (u, n) => ({ x: C.x + U_[0] * u + N[0] * n, y: C.y + U_[1] * u + N[1] * n }), ALONG = Math.atan2(U_[1], U_[0]), UV = [0.125, 0.875];
  const W = 2.6, BACK = -1.9, FRONT = 1.6, PORCH = 3.5, DECK = 0.22, EDGE = 14.2;      // half as long as it is, the two long walls, where the porch stops, how high it sits, and where the road starts
  const here = c => c.i === Math.floor(C.x / 250) && c.j === Math.floor(C.y / 250), rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;

  // ---------------------------------------------------------------- his signs, all on one 512 by 256 picture. no background on the roof one, that's straight onto the tin
  const PX = matchMedia("(pointer: coarse)").matches ? 1 : 2, CELL = { roof: [0, 0, 256, 176], ear: [0, 176, 256, 80], turn: [256, 0, 256, 64], still: [256, 64, 256, 64], rules: [256, 128, 160, 128], no: [416, 128, 96, 64], mail: [416, 192, 96, 64] };
  const sheet = () => TEX.canvas(512 * PX, 256 * PX, g => {
    const F = f => `800 ${f}px "Barlow Condensed", "Arial Narrow", sans-serif`, line = (t, x, y, f, max, col, tilt = 0) => { g.save(); g.translate(x, y); g.rotate(tilt); g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, 0, 0); g.restore(); };
    const ply = (k, bg) => { const [x, y, w, h] = CELL[k], R = rng(k.length * 409 + w); g.fillStyle = bg; g.fillRect(x, y, w, h); for (let i = 0; i < h; i += 5) { g.fillStyle = `rgba(50,30,12,${0.08 + R() * 0.16})`; g.fillRect(x, y + i, w, 1 + R() * 1.5); } return [x + w / 2, y + h / 2]; };
    g.clearRect(0, 0, 512 * PX, 256 * PX); g.scale(PX, PX); g.textAlign = "center"; g.textBaseline = "middle"; const RED = "#a3160e", DK = "#22150c", WT = "#f1ece0";
    line("GO", 122, 46, 118, 236, WT, -0.03); line("AWAY", 128, 132, 118, 250, WT, 0.02);
    { const [x, y] = ply("turn", "#b89468"); line("TURN AROUND", x, y + 3, 56, 236, RED, -0.015); } { const [x, y] = ply("still", "#a8845a"); line("still coming, huh", x, y + 2, 46, 236, DK, 0.02); }
    { const [x, y] = ply("rules", "#c4a070"); ["no visiting", "no selling", "no waving"].forEach((t, i) => line(t, x + (i - 1) * 3, y - 38 + i * 39, 38, 144, i === 2 ? RED : DK, (i - 1) * 0.02)); }
    { const [x, y] = ply("no", "#b48c5c"); line("NO.", x, y + 4, 62, 86, RED, 0.04); } { const [x, y] = ply("mail", "#d8d2c2"); line("no mail", x, y - 11, 27, 84, DK); line("either", x, y + 15, 27, 84, DK); }
    { const [x, y] = ply("ear", "#b08a5e"); line("i can hear you from 409 feet", x, y - 17, 32, 236, DK); line("i counted", x, y + 20, 32, 236, RED); }
  });

  function build(map) { map.areas.push({ k: "clear", own: 1, p: [[-9, -6], [9, -6], [9, EDGE - 1], [-9, EDGE - 1]].flatMap(([u, n]) => { const p = at(u, n); return [p.x, p.y]; }) }); }
  function place(c) {
    if (!here(c)) return; const R = rng(409);
    for (const [k, u, n, s] of [["oak", -7.2, -5.4, 1.35], ["pine", 0.4, -7.6, 1.2], ["pine", 4.8, -6.6, 1], ["oak", 8.8, -4.6, 1.05], ["pine", -10.6, 0.5, 1.1], ["pine", -4, -9.4, 1.3], ["bush", -4.4, -1.6, 1.3], ["bush", 4.3, -2.4, 1.1], ["bush", -8.6, 6, 1.2], ["bush", 8.4, 5.4, 1.4], ["pine", 10.8, 2.2, 1.15]]) c.trees.push({ k, ...at(u, n), a: R() * TAU, s, col: k === "pine" ? [0.12, 0.22, 0.1] : k === "oak" ? [0.16, 0.27, 0.09] : [0.17, 0.27, 0.09] });
    c.lamps.push({ ...at(1.2, FRONT + 0.7), z: 2, wall: 12, lot: 1, rgb: [4.5, 3, 1.4] });      // the one bulb
    (c.autoSpots = c.autoSpots || []).unshift({ ...at(6.4, 1.4), a: Math.atan2(N[0], -N[1]) + 0.12, t: "pickup", used: false });
  }

  function raise(c, { loose, box, bucket, solid }) {
    if (!here(c)) return; const kit = bucket("kit"), { P, blob, limb } = CROWBAR.shaper(kit, at, U_, N), R = rng(1409), B = (u, n, h, w, t, d, col, a = 0) => { const q = at(u, n); box(q.x, h, q.y, w, t, d, ALONG + a, "kit", col); };
    const GREY = [[0.33, 0.29, 0.24], [0.4, 0.33, 0.25], [0.27, 0.21, 0.16], [0.43, 0.38, 0.31], [0.36, 0.25, 0.16], [0.3, 0.28, 0.26]], ST = [0.5, 0.52, 0.54], BK = [0.05, 0.05, 0.06], WD = [0.4, 0.27, 0.15], RUST = [0.2, 0.075, 0.03], TIN = [0.25, 0.26, 0.27], CONE = [0.95, 0.32, 0.03], WT = [0.9, 0.89, 0.84], plank = () => { const c = GREY[R() * GREY.length | 0], k = 0.88 + R() * 0.24; return c.map(v => v * k); };
    // side 1 looks at the road, -1 looks away from it
    const sign = (k, u, n, h0, w, side = 1) => { const [x, y, cw, ch] = CELL[k], e = 0.8, u0 = (x + e) / 512, u1 = (x + cw - e) / 512, v0 = 1 - (y + ch - e) / 256, v1 = 1 - (y + e) / 256, h = w * ch / cw, p = (i, z, a, b) => { const q = at(u - i * side * w / 2, n); return [q.x, z, q.y, a, b]; }; bucket("shack").quad(p(-1, h0, u0, v0), p(1, h0, u1, v0), p(1, h0 + h, u1, v1), p(-1, h0 + h, u0, v1), [N[0] * side, 0, N[1] * side], [1.01, 1.01, 1.01]); return h; };
    const top = n => lerp(2.36, 3.1, (n - BACK) / (FRONT - BACK));      // the roof goes up toward the road
    // where he drives in, and where the grass gave up. two ruts and a lot of dirt
    { const mix = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), q = (u, n, y) => { const p = at(u, n); return [p.x, y, p.y, p.x / 8, -p.y / 8]; };
      // rows of [left edge, right edge, how far toward the road], with a curve run through them. nobody's dirt has corners
      const d = (l, y, col, k = 6) => { const m = []; for (let i = 0; i + 1 < l.length; i++) for (let j = 0; j < k; j++) m.push([0, 1, 2].map(e => mix(l[Math.max(0, i - 1)][e], l[i][e], l[i + 1][e], l[Math.min(l.length - 1, i + 2)][e], j / k))); m.push(l[l.length - 1]); for (let i = 0; i + 1 < m.length; i++) { const [a, b, n] = m[i], [e, f, o] = m[i + 1]; bucket("dirt").quad(q(a, n, y), q(b, n, y), q(f, o, y), q(e, o, y), [0, 1, 0], col); } };
      d([[-2.4, 2.2, EDGE + 0.4], [-1.4, 1.3, 12.4], [-1.2, 1.1, 10.6], [-1.6, 1.7, 8.2], [-3.4, 4.6, 6], [-4.3, 7.7, 4], [-4.5, 8.5, 1.6], [-4, 8.2, -1], [-3, 6.6, -2.8], [-1, 3.6, -3.8], [0.9, 1.3, -4.1]], 0.05, [0.72, 0.62, 0.5]); for (const e of [-0.95, 0.75]) d([[e - 0.2, e + 0.22, EDGE + 0.3], [e - 0.12, e + 0.26, 10], [e - 0.1, e + 0.3, 7.5], [e + 0.5, e + 0.55, 5]], 0.056, [0.5, 0.42, 0.33]); }
    // the shack. a dark box you can't walk through, with whatever boards he had nailed on the outside of it
    { const q = at(0, (FRONT + BACK) / 2); solid(q.x, q.y, W, (FRONT - BACK) / 2, ALONG, 0, 2.6); }
    const wall = (long, k, lo, hi) => { for (let t = lo; t < hi - 0.05;) { const w = Math.min(hi - t, 0.2 + R() * 0.16), m = t + w / 2, h = (long ? top(k) : top(m)) - 0.06 - (R() < 0.12 ? 0.07 : 0), y0 = DECK - 0.1 + R() * 0.06, col = plank(); if (long) B(m, k, y0, w - 0.018, h - y0, 0.07 + R() * 0.03, col); else B(k, m, y0, 0.07 + R() * 0.03, h - y0, w - 0.018, col); t += w; } };
    B(0, (FRONT + BACK) / 2, 0.1, 2 * W - 0.12, 2.2, FRONT - BACK - 0.12, [0.03, 0.025, 0.02]); wall(1, FRONT, -W, W); wall(1, BACK, -W, W); wall(0, -W, BACK, FRONT); wall(0, W, BACK, FRONT);
    for (const u of [-W, W]) for (const n of [BACK, FRONT]) B(u, n, 0, 0.16, top(n) - 0.05, 0.16, WD.map(v => v * 0.7));
    // the front: a door that came off something nicer, two locks, and a window with one eye hole left in it
    { const n = FRONT + 0.06; B(-0.55, n, DECK, 1, 2, 0.07, [0.12, 0.24, 0.2]); for (const h of [0.45, 1.3]) B(-0.55, n + 0.035, DECK + h - 0.1, 0.7, 0.55, 0.02, [0.09, 0.18, 0.15]); for (const h of [0.95, 1.15, 1.5, 1.65]) blob(-0.94, DECK + h, n + 0.06, 0.035, 0.035, 0.035, [0.75, 0.55, 0.2], 7, 5); sign("no", -0.55, n + 0.052, DECK + 1.36, 0.6);
      B(1.25, n - 0.02, 1.08, 1.12, 0.92, 0.06, WD); B(1.25, n + 0.005, 1.15, 0.96, 0.78, 0.05, [1.5, 0.85, 0.25]); B(1.25, n + 0.03, 1.15, 0.05, 0.78, 0.04, WD); B(1.25, n + 0.03, 1.52, 0.96, 0.05, 0.04, WD); B(0.98, n + 0.03, 1.15, 0.42, 0.78, 0.02, [0.3, 0.29, 0.3]);      // foil, on the side he sleeps on
      // hubcaps. he's got a road out front and it's our road, so he gets a new one about once a week
      for (const [u, h, r] of [[2.05, 2.35, 0.2], [1.45, 2.42, 0.17], [0.85, 2.36, 0.19], [2.25, 1.75, 0.17], [2.2, 1.2, 0.2], [-1.6, 2.35, 0.19], [-2.1, 2.1, 0.18]]) { limb([u, h, n - 0.02], [u, h, n + 0.04], r, r * 0.92, [0.72, 0.74, 0.77], 14); limb([u, h, n + 0.04], [u, h, n + 0.07], r * 0.4, r * 0.2, [0.5, 0.52, 0.55], 10); }
      sign("rules", -1.82, n + 0.05, 0.85, 1.1); }
    // some of the wall used to belong to the city
    for (const [h, a] of [[0.75, 0.05], [1.35, -0.04]]) for (let i = 0; i < 8; i++) { const n = -1.35 + i * 0.32; B(-W - 0.075, n, h + n * a, 0.05, 0.22, 0.32, i % 2 ? CONE : WT); }
    // tin, tar and hope
    { const rise = (3.1 - 2.36) / (FRONT - BACK), n0 = BACK - 0.35, n1 = FRONT + 0.35, y = n => top(n) + 0.02, m = 20, w = (2 * W + 0.7) / m, up = [-rise * N[0], 1, -rise * N[1]]; for (let i = 0; i < m; i++) { const a = -W - 0.35 + i * w, col = R() < 0.24 ? RUST : TIN.map(v => v * (0.82 + R() * 0.25)), k = i % 2 * 0.035, e = R() * 0.14, q = (u, n, d = 0) => P(u, y(n) + k + d, n); const cut = n0 + 0.6 + R() * 2.4; kit.quad(q(a, n0 - e), q(a + w, n0 - e), q(a + w, cut), q(a, cut), up, R() < 0.4 ? RUST.map(v => v * 1.2) : col); kit.quad(q(a, cut), q(a + w, cut), q(a + w, n1 + e), q(a, n1 + e), up, col); kit.quad(q(a, n0 - e, -0.05), q(a, n1 + e, -0.05), q(a + w, n1 + e, -0.05), q(a + w, n0 - e, -0.05), up.map(v => -v), [0.12, 0.1, 0.09]); kit.quad(q(a, n1 + e, -0.05), q(a, n1 + e), q(a + w, n1 + e), q(a + w, n1 + e, -0.05), [N[0], 0, N[1]], col.map(v => v * 0.7)); }
      // painted for whoever's looking down. north's up, so you can read it from straight above
      const [x, Y, cw, ch] = CELL.roof, u0 = (x + 1) / 512, u1 = (x + cw - 1) / 512, v0 = 1 - (Y + ch - 1) / 256, v1 = 1 - (Y + 1) / 256, r = (u, n, a, b) => [...P(u, y(n) + 0.07, n).slice(0, 3), a, b]; bucket("shack").quad(r(1.55, -2, u0, v0), r(1.55, 1.8, u1, v0), r(-1.1, 1.8, u1, v1), r(-1.1, -2, u0, v1), up, [1.01, 1.01, 1.01]);
      for (const [u, n] of [[2.35, 0.9], [2.2, -1.4]]) limb([u, y(n) + 0.04, n], [u, y(n) + 0.22, n], 0.32, 0.3, BK, 14);      // tires, so it stays on
      limb([-2, 2.3, -0.9], [-2, 3.6, -0.9], 0.1, 0.1, ST, 9); limb([-2, 3.6, -0.9], [-1.86, 4.1, -0.86], 0.1, 0.1, ST, 9); limb([-1.86, 4.16, -0.86], [-1.86, 4.3, -0.86], 0.2, 0.03, RUST, 10);
      limb([2.3, 2.6, -0.4], [2.36, 5.1, -0.4], 0.025, 0.02, ST, 5); limb([2.35, 4.9, -1.1], [2.35, 4.9, 0.3], 0.014, 0.014, ST, 4); for (let i = 0; i < 6; i++) { const L = 0.62 - i * 0.07; limb([2.35 - L, 4.9 + (i === 2 ? 0.12 : 0), -1.05 + i * 0.26], [2.35 + L, 4.9 - (i === 4 ? 0.16 : 0), -1.05 + i * 0.26], 0.01, 0.01, ST, 4); } }      // gets one channel. he doesn't like it
    // the porch: boards, posts that lean the same way, and more tin with a tarp on the bad part
    for (let i = 0; i < 11; i++) { const u = -W + (i + 0.5) * 2 * W / 11; B(u, (FRONT + PORCH) / 2, 0.02, 2 * W / 11 - 0.02, DECK - 0.02 - (i === 7 ? 0.03 : 0), PORCH - FRONT + R() * 0.12, plank()); } B(-0.55, PORCH + 0.3, 0, 1.1, 0.12, 0.44, [0.5, 0.49, 0.46]);
    { const n1 = PORCH + 0.25, y = (n, u) => lerp(2.52, 2.12, (n - FRONT) / (n1 - FRONT)) - 0.07 * (1 - (u / W) ** 2) * (n - FRONT) / 2; for (const u of [-W + 0.1, 0.35, W - 0.1]) { const e = u > 0 ? 0.13 : 0.08, q = at(u, PORCH - 0.12); solid(q.x, q.y, 0.06, 0.06, ALONG, 0, 2); limb([u, 0, PORCH - 0.12], [u + e, y(PORCH, u) - 0.03, PORCH - 0.08], 0.065, 0.055, WD, 7); }
      const m = 18, w = (2 * W + 0.5) / m; for (let i = 0; i < m; i++) { const a = -W - 0.25 + i * w, k = i % 2 * 0.03, tarp = i > 9 && i < 15, col = tarp ? [0.05, 0.17, 0.42] : R() < 0.35 ? RUST : TIN.map(v => v * (0.75 + R() * 0.3)), q = (u, n, d = 0) => P(u, y(n, u) + (tarp ? 0.045 : k) + d, n), e = tarp ? 0.16 : R() * 0.1, up = [N[0] * 0.18, 1, N[1] * 0.18]; kit.quad(q(a, FRONT), q(a + w, FRONT), q(a + w, n1 + e), q(a, n1 + e), up, col); kit.quad(q(a, FRONT, -0.05), q(a, n1 + e, -0.05), q(a + w, n1 + e, -0.05), q(a + w, FRONT, -0.05), up.map(v => -v), [0.1, 0.09, 0.08]); } limb([1.2, 2.3, FRONT + 0.7], [1.2, 2.02, FRONT + 0.7], 0.008, 0.008, BK, 4); blob(1.2, 1.97, FRONT + 0.7, 0.05, 0.07, 0.05, [1, 0.85, 0.5], 8, 6);
      for (let i = 0; i < 12; i++) { const u = 0.46 + i * 0.18, sag = j => 0.2 * (1 - ((j - 5.5) / 5.5) ** 2), h = 1.72 - sag(i) - 0.14; if (i !== 7) limb([u, h, PORCH - 0.02], [u, h + 0.11, PORCH - 0.02], 0.034, 0.034, i % 3 ? [0.62, 0.64, 0.66] : [0.6, 0.1, 0.06], 8); if (i < 11) limb([u, h + 0.14, PORCH - 0.02], [u + 0.18, 1.72 - sag(i + 1), PORCH - 0.02], 0.005, 0.005, BK, 3); } }      // the alarm system
    // his chair. it was a nice one, inside, once
    { const u = 1.75, n = 2.75, g = [0.2, 0.22, 0.1], q = at(u, n); loose("recliner", q.x, q.y, ALONG, 0.46, 0.45, 1.2, () => { const y = DECK; B(u, n, y + 0.08, 0.86, 0.3, 0.76, g.map(v => v * 0.8)); B(u, n + 0.06, y + 0.38, 0.56, 0.14, 0.66, g); for (const e of [-0.37, 0.37]) { B(u + e, n + 0.04, y + 0.08, 0.17, 0.54, 0.76, g); limb([u + e, y + 0.62, n - 0.3], [u + e, y + 0.62, n + 0.4], 0.09, 0.09, g, 9); } blob(u, y + 0.78, n - 0.34, 0.37, 0.42, 0.14, g, 12, 8); blob(u, y + 0.99, n - 0.26, 0.28, 0.14, 0.12, g.map(v => v * 1.15), 10, 6); B(u + 0.1, n + 0.12, y + 0.525, 0.3, 0.012, 0.1, [0.6, 0.6, 0.58], 0.3); }, { keep: 0.8, hard: 1.4, col: g, low: DECK }); }      // that's duct tape
    { const u = 0.92, n = 2.95, q = at(u, n); loose("crate", q.x, q.y, ALONG, 0.22, 0.22, 0.7, () => { B(u, n, DECK, 0.42, 0.44, 0.42, WD); limb([u - 0.08, DECK + 0.44, n], [u - 0.08, DECK + 0.57, n], 0.05, 0.05, [0.5, 0.06, 0.04], 9); B(u + 0.1, n - 0.03, DECK + 0.44, 0.16, 0.15, 0.09, BK); limb([u + 0.16, DECK + 0.58, n - 0.03], [u + 0.24, DECK + 0.98, n - 0.03], 0.006, 0.004, ST, 4); }, { keep: 0.85, hard: 0.8, col: WD, low: DECK }); }      // coffee, and a radio that's off
    // the yard
    { const u = -4.3, n = 0.6, q = at(u, n); loose("logs", q.x, q.y, ALONG, 0.5, 1.2, 0.9, () => { for (let r = 0; r < 4; r++) for (let i = 0; i < 9 - r; i++) limb([u - 0.45 + R() * 0.08, 0.13 + r * 0.21, n - 1.05 + (i + r * 0.5) * 0.25], [u + 0.45 + R() * 0.08, 0.13 + r * 0.21, n - 1.05 + (i + r * 0.5) * 0.25], 0.12, 0.12, R() < 0.5 ? [0.3, 0.19, 0.11] : [0.42, 0.28, 0.15], 7); }, { keep: 0.75, hard: 1.6, col: WD }); }
    { const u = -4.6, n = 3.4, q = at(u, n); loose("stump", q.x, q.y, 0, 0.3, 0.3, 0.5, () => { limb([u, 0, n], [u, 0.46, n], 0.34, 0.29, [0.28, 0.18, 0.1], 11); limb([u, 0.46, n], [u, 0.465, n], 0.29, 0.01, [0.6, 0.43, 0.25], 11); limb([u + 0.02, 0.5, n], [u + 0.5, 1.02, n + 0.1], 0.018, 0.022, [0.55, 0.36, 0.18], 6); B(u, n, 0.44, 0.2, 0.13, 0.035, ST, -0.2); }, { keep: 0.6, hard: 2, col: WD }); }
    { const u = -3.1, n = 1.75, q = at(u, n); loose("rainbarrel", q.x, q.y, 0, 0.32, 0.32, 0.95, () => { limb([u, 0, n], [u, 0.46, n], 0.28, 0.33, [0.12, 0.25, 0.45], 14); limb([u, 0.46, n], [u, 0.92, n], 0.33, 0.28, [0.12, 0.25, 0.45], 14); limb([u, 0.9, n], [u, 0.905, n], 0.26, 0.01, [0.08, 0.12, 0.12], 14); }, { keep: 0.7, hard: 1.8, col: [0.12, 0.25, 0.45] }); }
    // one flower. don't
    { const u = 3.4, n = 5.4, q = at(u, n); loose("tires", q.x, q.y, 0, 0.36, 0.36, 0.6, () => { limb([u, 0, n], [u, 0.2, n], 0.37, 0.37, BK, 16); limb([u, 0.2, n], [u, 0.205, n], 0.27, 0.01, [0.16, 0.1, 0.06], 12); limb([u, 0.2, n], [u + 0.03, 0.56, n], 0.012, 0.01, [0.1, 0.3, 0.07], 5); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; blob(u + 0.03 + Math.cos(a) * 0.075, 0.58, n + Math.sin(a) * 0.075, 0.05, 0.02, 0.05, [0.95, 0.75, 0.08], 6, 4); } blob(u + 0.03, 0.59, n, 0.045, 0.03, 0.045, [0.25, 0.1, 0.03], 7, 5); }, { keep: 0.75, hard: 0.7, col: BK }); }
    // the way in, one sign at a time
    for (const [k, u, n, w, h0] of [["turn", 2.7, EDGE - 1.6, 1.9, 0.75], ["still", -2.8, 9.8, 1.8, 0.7], ["ear", 3.1, 7.4, 1.9, 0.6]]) { const q = at(u, n), h = w * CELL[k][3] / CELL[k][2]; loose("handsign", q.x, q.y, ALONG, w / 2, 0.06, h0 + h, () => { sign(k, u, n + 0.045, h0, w); B(u, n, h0, w, h, 0.05, [0.46, 0.33, 0.19]); for (const e of [-0.36, 0.36]) limb([u + e * w, 0, n - 0.06], [u + e * w + 0.03, h0 + h + 0.08, n - 0.06], 0.035, 0.03, WD, 5); }, { keep: 0.85, hard: 0.7, col: WD }); }
    { const u = -2.6, n = EDGE - 1.1, q = at(u, n); loose("mailbox", q.x, q.y, 0, 0.16, 0.26, 1.3, () => { limb([u, 0, n], [u + 0.1, 1, n], 0.05, 0.05, WD, 6); B(u + 0.1, n, 1, 0.24, 0.24, 0.5, [0.3, 0.31, 0.32]); limb([u + 0.1, 1.24, n - 0.25], [u + 0.1, 1.24, n + 0.25], 0.12, 0.12, [0.3, 0.31, 0.32], 10); B(u + 0.1, n + 0.26, 0.98, 0.6, 0.4, 0.02, WD); sign("mail", u + 0.1, n + 0.275, 0.98, 0.6); }, { keep: 0.85, hard: 0.7, col: ST }); }
    // the flag's the one thing out here that gets looked after
    { const u = -5.6, n = 6, q = at(u, n); loose("flagpole", q.x, q.y, 0, 0.06, 0.06, 6.2, () => { limb([u, 0, n], [u, 6.2, n], 0.055, 0.035, [0.8, 0.8, 0.82], 7); blob(u, 6.22, n, 0.08, 0.08, 0.08, [0.85, 0.62, 0.15], 8, 5); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; blob(u + Math.cos(a) * 0.55, 0.05, n + Math.sin(a) * 0.55, 0.15, 0.11, 0.13, WT, 6, 4); } FLAGS.fly(bucket("flags"), q.x, q.y, 6, 2.1, "us"); }, { keep: 0.8, hard: 2.5, col: ST }); }
  }

  // ---------------------------------------------------------------- him
  const SAY = {
    road: ["i can hear you slowing down. don't.", "whatever it is, i already got one.", "you lost? good. stay that way.", "there's signs. there's a bunch of signs.", "road goes both ways. pick the other one.", "i'm not home. this is somebody else."],
    yard: ["who is it? no. don't answer that.", "i moved out here to get away from you. i don't even know you.", "i've seen some things. i've seen the mall parking lot in december.", "you selling something? no. giving something away? leave it.", "it was quiet out here. it was real quiet.", "you want directions? turn around. there's your directions.", "i had a doorbell. somebody rang it.", "don't step on the flower. there's one flower."],
    porch: ["that's the porch. we talked about the porch.", "you're standing on the good board.", "you read all five signs and you're still up here.", "okay. i've had a look at you. you're about how i figured.", "sit down if you want. not in the chair."],
    late: ["it's the middle of the night. even i'm asleep.", "i'm asleep. this is me talking in my sleep. go home.", "nobody with good news ever came by at this hour."],
    broke: ["that was mine! that was the good one!", "i saw that. i've got more boards.", "that's fine. i'll just build it back meaner.", "you're the reason there's signs!"],
    home: ["finally. nobody.", "still quiet. good.", "flower's fine.", "somebody's been in this yard. it was me."],      // you're him
  };
  // out in front of the step, where you can see him from straight above. on the porch he'd be under the tin
  const POST = { ...at(-1.75, 4.5), z: 0, a: Math.atan2(N[0], -N[1]) }, him = () => CREW.folks.find(f => f.at === "shack");
  const bag = {}, next = k => { const l = bag[k] && bag[k].length ? bag[k] : bag[k] = SAY[k].map(s => [Math.random(), s]).sort((a, b) => a[0] - b[0]).map(q => q[1]); return l[l.length - 1]; };      // never the same one twice till you've heard them all
  let t = 0, talk = 0, deep = 0, down = null, puff = 0;
  const things = () => WORLD.near(C.x, C.y, 6).flatMap(c => c.things || []).filter(q => Math.hypot(q.x0 - C.x, q.y0 - C.y) < 17), quiet = () => { const S = GAME.S; return !S.stars && !S.dead && !S.busted && !MISSIONS.cur && !DEMO.on && !STRESS.on; };
  // how far in you are. 0 is not here, then the road, the yard, the porch
  function where() { const x = car.x - C.x, y = car.y - C.y, u = x * U_[0] + y * U_[1], n = x * N[0] + y * N[1]; return Math.abs(u) < W + 0.4 && n > FRONT - 0.5 && n < PORCH + 1 ? 3 : Math.abs(u) < 9 && n > -6 && n < EDGE - 2 ? 2 : Math.hypot(u, n - EDGE) < 14 ? 1 : 0; }
  hooks.step.push(dt => {
    const far = Math.hypot(camX - C.x, camY - C.y); if (far > 90) { deep = 0; down = null; return; }
    if ((puff -= dt) < 0) { puff = 0.28; const q = at(-1.86, -0.86); R3.puff({ x: q.x, y: q.y, z: 4.35, vx: rand(0.1, 0.35), vy: rand(0, 0.2), vz: rand(0.5, 0.8), life: rand(1.6, 2.6), size: 0.16, grow: 0.4, r: 0.6, g: 0.6, b: 0.61, a: 0.2 }); }
    talk -= dt; if ((t -= dt) > 0) return; t = 0.25; if (!quiet()) return; const f = him(), me = f && SAVE.me === f.n; if (f && !me && (NET.is(f.n) || f.p && f.p.down)) return;      // a friend's him, or he's laying down for a minute
    const n = things().filter(q => q.hit).length, w = where(), was = down; down = n; let k = null;
    if (was !== null && n > was) k = "broke"; else if (!w) { deep = 0; return; } else if (Math.hypot(car.vx, car.vy) < 8 && (talk < 0 || w > deep && talk < 9)) k = me ? "home" : w === 3 ? "porch" : env.hour > 22.5 || env.hour < 5.5 ? "late" : w === 2 ? "yard" : "road";
    if (!k || me && k !== "home") return; const s = next(k); if (!HUD.chat(me ? s : `${f && f.p ? f.n : "from inside"}: "${s}"`, 1.8 + s.length * 0.05)) return; bag[k].pop(); deep = Math.max(deep, w); talk = me ? 40 : 13;      // walk farther in and he's got something to say about it right then
  });
  return { NAME, C, N, SAY, POST, at, sheet, build, place, raise, where, things };
})();
