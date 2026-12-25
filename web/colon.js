// two places for one job. the colonoscopy is the strip mall on felon and downleaux, on the real one's lot: this adds the columns and the walk roof to
// buildings that were already there. aspartame's is the jazz place on south boobie, where the boss sits out front. the mission "clean getaway" uses both.
// the names and the jokes are all made up. every joke's on the boss or the building, none are on anybody who's sick.
"use strict";
const COLON = (() => {
  const NAME = "the colonoscopy", CLUB = "aspartame's", F = (f, i = "") => `${i} 800 ${f}px "Barlow Condensed", "Arial Narrow", sans-serif`;
  // out front of aspartame's. N points at the street, U runs along the wall
  const N = [-0.657, -0.753], U_ = [0.753, -0.657], FRONT = [208.75, 427.9], out = (u, n) => ({ x: FRONT[0] + U_[0] * u + N[0] * n, y: FRONT[1] + U_[1] * u + N[1] * n, z: 0 });
  const TABLE = out(-3.2, 2.9), BOSS = out(-3.2, 1.75), SEAT = out(-3.2, 4.15), SAX = out(6.6, 2.6);
  // the walls the walk runs along: from, to, and which way is out
  const WALKS = [[-1864.2, -65, -1859.6, 2, 1, 0], [-1859.5, 4, -1859.5, 39, 1, 0], [-1843, -26.9, -1804, -27.4, 0, 1], [-1770.2, -23, -1768.9, 55, -1, 0]], DEEP = 3;
  // the three guys waiting under the columns on the west side
  const GUYS = [{ x: -1857.9, y: 30.5, z: 0 }, { x: -1857.9, y: 16.7, z: 0 }, { x: -1858.6, y: -2.6, z: 0 }], LOT = { x: -1846, y: 20 }, GATE = { x: -1801, y: 102, z: 0, r: 7 };      // GATE is the way out. the gps doesn't do parking lots

  // ---------------------------------------------------------------- the two tall signs, each in its own spot in the big picture of them (world.js), so they cost no picture memory
  function line(g, t, x, y, f, max, col) { g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, x, y); }
  const ART = {
    [NAME](g) {
      const RED = "#7c2230", CREAM = "#f3ead6"; g.fillStyle = RED; g.fillRect(0, 0, 512, 256); g.fillStyle = CREAM; g.fillRect(9, 9, 494, 238); g.fillStyle = "#d9ccb0"; g.fillRect(9, 176, 494, 4);
      for (const x of [22, 454]) { g.fillStyle = RED; g.fillRect(x, 24, 36, 9); g.fillRect(x + 3, 33, 30, 5); g.fillRect(x, 156, 36, 10); for (let i = 0; i < 4; i++) g.fillRect(x + 6 + i * 6.6, 40, 4, 114); }      // a column on each end. it's that kind of place
      line(g, "THE", 256, 48, 50, 200, "#a98f5c"); line(g, "COLONOSCOPY", 256, 120, 96, 372, RED); line(g, "in and out in 20 minutes", 256, 213, 48, 470, RED);
    },
    [CLUB](g) {
      const PINK = "#ff9ec4", GOLD = "#f2c14e"; g.fillStyle = GOLD; g.fillRect(0, 0, 512, 256); g.fillStyle = "#2a1236"; g.fillRect(8, 8, 496, 240);
      line(g, "ASPARTAME'S", 260, 88, 116, 460, "#7a1f55"); line(g, "ASPARTAME'S", 256, 83, 116, 460, PINK); line(g, "deep fried south & jazz", 256, 162, 50, 460, GOLD); line(g, "tastes like the real thing", 256, 214, 38, 460, "#fff4e0");
    },
  };
  function spare(g, nm, x, y, w) { if (!ART[nm]) return false; g.save(); g.translate(x, y); g.scale(w / 512, w / 512); g.textAlign = "center"; g.textBaseline = "middle"; ART[nm](g); g.restore(); return true; }

  // ---------------------------------------------------------------- what's standing there
  const inChunk = (c, x, y) => c.i === Math.floor(x / 250) && c.j === Math.floor(y / 250);
  // every column and the piece of wall behind it
  const BAYS = WALKS.flatMap(([x0, y0, x1, y1, nx, ny]) => { const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, n = Math.round(L / 4.6), w = L / n; return Array.from({ length: n }, (_, i) => { const wx = x0 + ux * (i + 0.5) * w, wy = y0 + uy * (i + 0.5) * w; return { i, w, wx, wy, nx, ny, a: Math.atan2(uy, ux), x: wx + nx * (DEEP - 0.4), y: wy + ny * (DEEP - 0.4) }; }); });
  // once a block: where nobody parks, and the lights
  const busy = (x, y) => [TABLE, SAX].some(q => Math.hypot(q.x - x, q.y - y) < 3.2) || BAYS.some(q => Math.hypot(q.x - x, q.y - y) < 1.6);      // no junk on the table
  function place(c) {
    const posts = BAYS.filter(q => inChunk(c, q.x, q.y)); if (posts.length) for (const k of ["autoSpots", "lotSpots"]) if (c[k]) c[k] = c[k].filter(s => !posts.some(q => Math.hypot(s.x - q.x, s.y - q.y) < 3.6));
    for (const q of posts) if (q.i % 3 === 1) c.lamps.push({ x: q.wx + q.nx * 1.5, y: q.wy + q.ny * 1.5, z: 2.85, wall: 6, lot: 1, rgb: [1.7, 1.45, 1.05] });
    if (!inChunk(c, TABLE.x, TABLE.y)) return; const S = c.strings = c.strings || []; for (let i = 0; i < 22; i++) { const u = -9 + i * 18 / 21, q = out(u, 2.1), s = Math.sin((i % 7) / 7 * Math.PI) * 0.25; S.push({ x: q.x, y: q.y, z: 3.2 - s, size: 0.1, c: i % 2 ? [1, 0.75, 0.35] : [1, 0.45, 0.7], spill: i % 4 ? 0 : 5, i }); }
    for (const u of [-3.2, 6]) { const q = out(u, 2.6); c.lamps.push({ ...q, z: 3, wall: 7, lot: 1, rgb: [2, 1.5, 0.9] }); }
  }
  // what's built. this happens again every time you come back
  function raise(c, { loose, box, bucket }) {
    const wt = [0.93, 0.9, 0.83], tan = [0.78, 0.7, 0.56], red = [0.42, 0.1, 0.13], bk = [0.05, 0.045, 0.06], gold = [1, 0.62, 0.12], UV = [0.125, 0.875];
    // a round post. r0 at the bottom, r1 at the top
    const post = (x, y, z0, z1, r0, r1, col, n = 12) => { const b = bucket("kit"), P = (i, z, r) => { const a = i / n * TAU; return [x + Math.cos(a) * r, z, y + Math.sin(a) * r, ...UV]; }; for (let i = 0; i < n; i++) { const m = (i + 0.5) / n * TAU; b.quad(P(i, z0, r0), P(i + 1, z0, r0), P(i + 1, z1, r1), P(i, z1, r1), [Math.cos(m), 0, Math.sin(m)], col); } };
    for (const { x, y, w, wx, wy, nx, ny, a } of BAYS) if (inChunk(c, x, y)) loose("column", x, y, a, 0.3, 0.3, 3.4, () => {      // one column and the piece of roof it's holding up. take out the column and you get both
      const mx = wx + nx * DEEP / 2, my = wy + ny * DEEP / 2; box(mx, 2.95, my, w - 0.03, 0.3, DEEP, a, "kit", wt); box(mx, 3.25, my, w - 0.03, 0.09, DEEP + 0.16, a, "kit", red);
      box(x, 0, y, 0.74, 0.16, 0.74, a, "kit", tan); post(x, y, 0.16, 0.28, 0.33, 0.3, wt); post(x, y, 0.28, 2.68, 0.27, 0.22, wt, 14); post(x, y, 2.68, 2.8, 0.24, 0.33, wt); box(x, 2.8, y, 0.68, 0.15, 0.68, a, "kit", tan);
    }, { keep: 0.72, hard: 3, col: [0.92, 0.89, 0.82], low: 0.08 });
    if (!inChunk(c, TABLE.x, TABLE.y)) return; const A = Math.atan2(U_[1], U_[0]);
    // the boss's table. white cloth, one chair on his side, one on yours, and nothing on it he can eat
    loose("clubtable", TABLE.x, TABLE.y, A, 0.5, 0.5, 1, () => {
      const { x, y } = TABLE; post(x, y, 0, 0.06, 0.3, 0.3, bk); post(x, y, 0.06, 0.74, 0.05, 0.05, bk, 8); post(x, y, 0.4, 0.76, 0.6, 0.52, [0.96, 0.94, 0.9], 18); post(x, y, 0.76, 0.775, 0.53, 0.001, [0.98, 0.97, 0.94], 18);
      post(x + U_[0] * 0.18, y + U_[1] * 0.18, 0.77, 0.93, 0.035, 0.042, [0.75, 0.88, 0.95], 10); post(x, y, 0.77, 0.87, 0.045, 0.045, [2.6, 1.7, 0.6], 8);
    }, { keep: 0.95, hard: 0.6, col: [0.95, 0.93, 0.9], low: 0.1 });
    for (const [u, n] of [[-1.55, 2.9], [-4.85, 2.9]]) { const q = out(u, n), s = u > -3.2 ? 1 : -1; loose("clubchair", q.x, q.y, A, 0.24, 0.24, 1, () => { box(q.x, 0.44, q.y, 0.46, 0.06, 0.46, A, "kit", red); for (const i of [-1, 1]) for (const j of [-1, 1]) box(q.x + U_[0] * i * 0.19 + N[0] * j * 0.19, 0, q.y + U_[1] * i * 0.19 + N[1] * j * 0.19, 0.045, 0.44, 0.045, A, "kit", bk); box(q.x + U_[0] * s * 0.21, 0.5, q.y + U_[1] * s * 0.21, 0.05, 0.52, 0.44, A, "kit", red); }, { keep: 0.98, hard: 0.4, col: red, low: 0.1 }); }
    // a sax as tall as the awning, so you can find it. it's bent pieces of round pipe
    loose("bigsax", SAX.x, SAX.y, A, 0.7, 0.45, 3.4, () => {
      const PATH = [[-0.62, 3.25, 0.05], [-0.42, 3.36, 0.06], [-0.18, 3.3, 0.08], [-0.1, 3.1, 0.09], [-0.06, 2.2, 0.13], [0, 1.2, 0.18], [0.06, 0.72, 0.22], [0.24, 0.46, 0.25], [0.5, 0.42, 0.27], [0.74, 0.58, 0.3], [0.84, 0.9, 0.33], [0.9, 1.4, 0.38], [0.98, 1.86, 0.52]], b = bucket("kit"), K = 14;
      const at = (i, k) => { const [u, z, r] = PATH[i], p = PATH[Math.max(0, i - 1)], q = PATH[Math.min(PATH.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], a = k / K * TAU, e = Math.cos(a) * r, d = Math.sin(a) * r, uu = u - t[1] * e, zz = z + t[0] * e; return { p: [SAX.x + U_[0] * uu + N[0] * d, zz + 0.22, SAX.y + U_[1] * uu + N[1] * d, ...UV], n: [-t[1] * Math.cos(a), t[0] * Math.cos(a), Math.sin(a)] }; };
      for (let i = 0; i + 1 < PATH.length; i++) for (let k = 0; k < K; k++) { const n = at(i, k + 0.5).n; b.quad(at(i, k).p, at(i, k + 1).p, at(i + 1, k + 1).p, at(i + 1, k).p, [U_[0] * n[0] + N[0] * n[2], n[1], U_[1] * n[0] + N[1] * n[2]], gold); }
      { const e = PATH.length - 1, m = PATH[e]; for (let k = 0; k < K; k++) b.tri(at(e, k).p, at(e, k + 1).p, [SAX.x + U_[0] * m[0], m[1] + 0.1, SAX.y + U_[1] * m[0], ...UV], [0, 1, 0], [0.3, 0.14, 0.02]); }
      for (let i = 0; i < 7; i++) { const z = 1.2 + i * 0.26, u = -0.03 - i * 0.012, q = [SAX.x + U_[0] * u + N[0] * 0.17, SAX.y + U_[1] * u + N[1] * 0.17]; box(q[0], z, q[1], 0.15, 0.15, 0.1, A, "kit", i % 3 ? [1.2, 0.86, 0.3] : [0.95, 0.93, 0.88]); }
      box(SAX.x + U_[0] * 0.3, 0, SAX.y + U_[1] * 0.3, 1.5, 0.24, 0.8, A, "kit", bk);
    }, { keep: 0.8, hard: 2.5, col: [1, 0.7, 0.2], low: 0.1 });
  }
  hooks.ready.push(() => FOLK.lend("boss", "suit", () => BOSS));
  return { NAME, CLUB, TABLE, BOSS, SEAT, GUYS, LOT, GATE, N, U: U_, out, busy, spare, place, raise };
})();
