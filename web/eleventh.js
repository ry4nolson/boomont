// 11th hour north of i-10: whispering overpass, the apartments right by the interstate, and famished hamish's, the bar and grill up the street.
// both are made up. so are the names and the jokes, and none of the jokes are on whoever lives there. the map part is tools/eleventh.py, then tools/north.py moves them to where they are.
// to change a name, change NAME or HOME and the sign that goes with it in ART. the bar's name is in tools/eleventh.py too.
"use strict";
const ELEVENTH = (() => {
  const NAME = "famished hamish's", HOME = "whispering overpass", F = f => `800 ${f}px "Barlow Condensed", "Arial Narrow", sans-serif`, GREEN = "#17452f", CREAM = "#f6ecd2", INK = "#1b1613", RED = "#a8281c", GOLD = "#f0b52c", BROWN = "#4a3122";
  // every sign, on one 512 by 256 picture: [left, top, wide, tall]
  const CELL = { name: [0, 0, 512, 96], grill: [0, 96, 256, 40], kilt: [256, 96, 256, 40], home: [0, 136, 300, 72], lease: [300, 136, 212, 36], pool: [300, 172, 212, 36], free: [0, 208, 200, 48], eat: [200, 208, 156, 48], b1: [356, 208, 52, 48], b2: [408, 208, 52, 48], b4: [460, 208, 52, 48] };
  // same deal as brutus.js: a phone draws it in this place's own spot in the big picture of tall signs, a computer gets a sharper one
  const small = matchMedia("(pointer: coarse)").matches, MAT = small ? "sign2" : "eleventh"; let home = [0, 0, 1 / 512, 1 / 256];
  const line = (g, t, x, y, f, max, col) => { g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, x, y); };
  const two = (a, b, ca, cb, fa = 0.5, fb = 0.4) => (g, w, h) => { line(g, a, w / 2, h * 0.3, h * fa, w - 14, ca); line(g, b, w / 2, h * 0.74, h * fb, w - 14, cb); };
  // his tartan. it isn't anybody's
  function plaid(g, w, h) { g.fillStyle = GREEN; g.fillRect(0, 0, w, h); for (let i = -1; i < w / 64 + 1; i++) { g.fillStyle = "rgba(12,24,48,.55)"; g.fillRect(i * 64, 0, 26, h); g.fillStyle = "rgba(168,40,28,.75)"; g.fillRect(i * 64 + 40, 0, 5, h); g.fillStyle = "rgba(240,181,44,.5)"; g.fillRect(i * 64 + 52, 0, 2, h); } for (let j = 0; j < h / 48 + 1; j++) { g.fillStyle = "rgba(12,24,48,.45)"; g.fillRect(0, j * 48 - 10, w, 20); g.fillStyle = "rgba(168,40,28,.7)"; g.fillRect(0, j * 48 + 20, w, 4); } }
  const number = n => [BROWN, (g, w, h) => { g.strokeStyle = CREAM; g.lineWidth = 2; g.strokeRect(3, 3, w - 6, h - 6); line(g, n, w / 2, h / 2 + 3, 40, w - 12, CREAM); }];
  const ART = {
    name: [GREEN, (g, w, h) => { plaid(g, w, h); g.fillStyle = "rgba(10,26,18,.72)"; g.fillRect(10, 10, w - 20, h - 20); g.strokeStyle = GOLD; g.lineWidth = 3; g.strokeRect(10, 10, w - 20, h - 20); line(g, "FAMISHED HAMISH'S", w / 2 + 3, h / 2 + 7, 72, w - 48, "rgba(0,0,0,.6)"); line(g, "FAMISHED HAMISH'S", w / 2, h / 2 + 4, 72, w - 48, CREAM); }],
    grill: [RED, (g, w, h) => line(g, "bar & grill & regret", w / 2, h / 2 + 2, 30, w - 16, CREAM)],
    kilt: [CREAM, (g, w, h) => line(g, "thursday is kilt night. sit right.", w / 2, h / 2 + 2, 26, w - 14, RED)],
    home: ["#6b4a30", (g, w, h) => { for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? "rgba(0,0,0,.12)" : "rgba(255,230,190,.07)"; g.fillRect(0, i * h / 5, w, h / 5 - 1.5); } g.strokeStyle = CREAM; g.lineWidth = 2; g.strokeRect(4, 4, w - 8, h - 8); line(g, "whispering overpass", w / 2, 28, 38, w - 24, CREAM); line(g, "apartments. quiet hours start when the trucks stop.", w / 2, 56, 18, w - 22, GOLD); }],
    lease: ["#1d4f9c", (g, w, h) => line(g, "now leasing. 409-555-0140", w / 2, h / 2 + 2, 28, w - 14, "#fff")],
    pool: ["#f2efe6", (g, w, h) => line(g, "pool's closed. look at it.", w / 2, h / 2 + 2, 24, w - 14, RED)],
    free: [GOLD, two("first month free*", "*of hot water", INK, RED)],
    eat: [INK, two("all you can eat", "we've seen you eat", GOLD, CREAM)],
    b1: number("1"), b2: number("2"), b4: number("4"),      // nobody talks about 3
  };
  function panel(g, x, y, k) { g.save(); g.translate(x, y); g.scale(k, k); g.textAlign = "center"; g.textBaseline = "middle"; for (const c in CELL) { const [X, Y, w, h] = CELL[c]; g.save(); g.beginPath(); g.rect(X, Y, w, h); g.clip(); g.translate(X, Y); g.fillStyle = ART[c][0]; g.fillRect(0, 0, w, h); ART[c][1](g, w, h); g.restore(); } g.restore(); }
  const sheet = () => TEX.canvas(1536, 768, g => panel(g, 0, 0, 3));
  function spare(g, nm, x, y, w, W) { if (!small || nm !== NAME) return false; panel(g, x, y, w / 512); home = [x / W, y / W, w / 512 / W, w / 512 / W]; return true; }
  const uv = c => { const [x, y, w, h] = CELL[c], [X, Y, a, b] = home, e = 0.6; return [X + (x + e) * a, 1 - Y - (y + h - e) * b, X + (x + w - e) * a, 1 - Y - (y + e) * b]; }, tallness = c => CELL[c][3] / CELL[c][2];

  // out by the road, on two old telephone poles
  function tall(q, { box, bucket }) {
    const a = Math.atan2(q.ux, -q.uy), DK = [0.12, 0.09, 0.07], WD = [0.4, 0.27, 0.17], bx = (e, y, w, h, l, c, m = "kit") => box(q.x - q.uy * e, y, q.y + q.ux * e, w, h, l, a, m, c);
    const face = (k, e, y, w, T) => { const h = w * tallness(k), [u0, v0, u1, v1] = uv(k); bx(e, y - 0.08, w + 0.16, h + 0.16, T * 2, DK); for (const s of [1, -1]) { const nx = q.ux * s, nz = q.uy * s, cx = q.x - q.uy * e, cz = q.y + q.ux * e, P = (i, Y, u, v) => [cx + nz * i * w / 2 + nx * (T + 0.03), Y, cz - nx * i * w / 2 + nz * (T + 0.03), u, v]; bucket(MAT).quad(P(-1, y, u0, v0), P(1, y, u1, v0), P(1, y + h, u1, v1), P(-1, y + h, u0, v1), [nx, 0, nz], [0.95, 0.95, 0.95]); } return y + h; };
    bx(-2.1, 0, 0.36, 12.6, 0.36, WD); bx(2.1, 0, 0.36, 11.9, 0.36, WD); let y = face("eat", 0, 5.4, 4.6, 0.2); y = face("grill", 0, y + 0.24, 7, 0.24); y = face("name", 0, y + 0.2, 10.4, 0.36); bx(0, y + 0.1, 10.8, 0.14, 1, [0.62, 0.6, 0.56], "metal");
  }

  function build(T) {
    const { loose, kit, bump, post, lean, windw, tube, rail, roof, rects, at, pt, flat, box, walls, bucket, mul, band, CELL: K, plain, beam, blk, slab, NEON, K: { Y } } = T, UP = [0, 1, 0], wd = [0.62, 0.44, 0.29], dk = [0.26, 0.18, 0.13], wt = [1.12, 1.1, 1.02], gy = [0.62, 0.63, 0.65];
    const side = (S, x, y) => S.Es.find(e => e.nx * x + e.ny * y > 0.9), pave = (x0, y0, x1, y1, h = Y.drive + 0.012, col = [0.96, 0.93, 0.88]) => flat([x0, y0, x1, y0, x1, y1, x0, y1], [], h, "concrete", col);
    function sign(E, k, u, y0, w, d) { const h = w * tallness(k), [u0, v0, u1, v1] = uv(k), P = (i, j, a, b) => { const q = at(E, u - i * w / 2, d); return [q[0], y0 + j * h, q[1], a, b]; }; bucket(MAT).quad(P(-1, 0, u0, v0), P(1, 0, u1, v0), P(1, 1, u1, v1), P(-1, 1, u0, v1), [E.nx, 0, E.ny], [0.88, 0.88, 0.88]); }
    const board = (E, k, u, y, w, d, col = dk) => { bump(E, u - w / 2 - 0.1, u + w / 2 + 0.1, y - 0.08, y + w * tallness(k) + 0.08, d - 0.16, d - 0.02, col); sign(E, k, u, y, w, d); };
    // a wall to hang things on that isn't on a building. a is the way it faces: 0 is north, a quarter turn is east
    const stand = (x, y, a) => ({ x, y, ux: Math.cos(a), uy: Math.sin(a), nx: Math.sin(a), ny: -Math.cos(a), a, res: [], l: 1 });
    const disc = (x, z, y, r, col, n = 28, up = UP) => { const b = bucket("kit"); for (let i = 0; i < n; i++) { const p = t => [x + Math.cos(t / n * TAU) * r, y, z + Math.sin(t / n * TAU) * r, ...plain]; b.tri(p(i), p(i + 1), [x, y, z, ...plain], up, col); } };

    // ---------------------------------------------------------------- the bar
    function hamish(b, S) {
      const h = b.h, tin = [0.86, 0.82, 0.76], Q = rects(b.p), M = side(S, 0, 1), E = side(S, 1, 0), N = side(S, 0, -1), W = side(S, -1, 0), l = M.l, D = 4.2, U = x => M.ux > 0 ? x : l - x;      // U counts from the west end
      walls(b.p, 0, h, "corrugated", tin, 3.2, 3, false); band(b.p, 0, 1.15, 0.09, wd, "siding", false); band(b.p, 1.15, 1.27, 0.14, dk); const o = roof(Q, Q.R[0], h, 0.42, 0, "metal", [0.8, 0.5, 0.38], "corrugated", tin, dk, 0.7, 0); b.ownSign = 1; b.signY = o.top + 0.6; b.flatY = 0;
      { const [u0, v0, u1, v1] = uv("name"), P = (i, z, u, v) => [b.cx + i * 6.8, o.top - z * 0.42 + 0.2, b.cy + z, u, v], z1 = 6.6, z0 = z1 - 13.6 * tallness("name"); bucket(MAT).quad(P(-1, z1, u0, v0), P(1, z1, u1, v0), P(1, z0, u1, v1), P(-1, z0, u0, v1), [0, 0.92, 0.39], [0.9, 0.9, 0.9]); }      // flat on the roof, for whoever's looking straight down
      // the porch, and the lights that never come down
      bump(M, 0, l, 0, 0.22, 0, D, [0.74, 0.56, 0.4], "siding"); lean(M, -0.4, l + 0.4, 0, h - 0.35, D + 0.35, 2.95, "metal", [0.84, 0.62, 0.5], dk); const n = 7; for (let i = 0; i <= n; i++) { const u = 0.2 + (l - 0.4) * i / n; post(M, u, D - 0.2, 0.22, 3, 0.2, dk); if (i < n && i !== 3) for (const y of [0.62, 1.05]) bump(M, u, u + (l - 0.4) / n, y, y + 0.1, D - 0.24, D - 0.16, dk); }
      const c = l / 2; kit(M, c - 1, c + 1, 0.24, 2.55, 0.12, K.shopdoor, [0.7, 0.52, 0.4], 16); bump(M, c - 1.2, c + 1.2, 2.55, 2.72, 0, 0.2, dk); for (const x of [3.2, 7.6, 18.4, 22.8]) windw(M, U(x), 2.5, 1.35, 1.2, K.wide, 17, { trim: dk, head: 1 });
      // beer signs. nobody makes any of these beers
      const neon = (E, u, y, col, pts) => { for (let i = 0; i + 1 < pts.length; i++) beam(pt(E, u + pts[i][0], 0.2, y + pts[i][1]), pt(E, u + pts[i + 1][0], 0.2, y + pts[i + 1][1]), 0.055, col); };
      const MUG = [[-0.3, 0], [-0.3, 0.7], [0.25, 0.7], [0.25, 0], [-0.3, 0]], EAR = [[0.25, 0.58], [0.48, 0.58], [0.48, 0.14], [0.25, 0.14]], STAR = [...Array(11)].map((_, i) => [Math.sin(i * TAU / 10) * (i % 2 ? 0.18 : 0.44), 0.4 + Math.cos(i * TAU / 10) * (i % 2 ? 0.18 : 0.44)]);
      neon(M, U(3.2), 1.6, NEON.amber, MUG); neon(M, U(3.2), 1.6, NEON.red, EAR); neon(M, U(7.6), 1.55, NEON.cyan, STAR); neon(M, U(18.4), 1.55, NEON.red, STAR); neon(M, U(22.8), 1.6, NEON.green, MUG); neon(M, U(22.8), 1.6, NEON.amber, EAR);
      board(M, "name", c, 3.2, 9.6, D + 0.55); board(M, "kilt", U(20.4), 3.25, 4.6, D + 0.5); board(M, "grill", U(5.6), 3.25, 4.6, D + 0.5);
      for (const G of [E, W]) { const u = G.l / 2; board(G, "name", u, h - 0.5, 11, 0.42); board(G, "grill", u, h - 1.55, 5.6, 0.3); for (const e of [-6, 6]) windw(G, u + e, 1.6, 1.45, 1.1, K.sash, 18, { trim: dk }); }
      windw(E, E.l / 2, 2.6, 1.4, 0.95, K.wide, 17, { trim: dk });
      board(N, "name", N.l / 2, 2.35, 9.4, 0.3); for (const [x, w] of [[0.13, 1], [0.87, 1]]) kit(N, N.l * x - w / 2, N.l * x + w / 2, 0.05, 2.15, 0.12, K.steel, [0.5, 0.42, 0.36]); for (const x of [0.25, 0.75]) bump(N, N.l * x - 0.6, N.l * x + 0.6, 2.1, 2.9, 0, 0.7, gy);
      // on the roof: the plate, and it's clean. a pole up the middle holds it, and from straight above it's how you find the place
      { const x = b.cx, z = b.cy - 2.6, y = o.top + 0.55, r = 4.6; for (const e of [-2.4, 0, 2.4]) box(x + e, h, z, 0.3, y - h, 0.3, 0, "kit", dk); tube(x, z, r * 0.82, y, y + 0.34, [1.02, 1, 0.94], "kit", r, 36, 0); disc(x, z, y, r * 0.82, [0.5, 0.48, 0.45], 28, [0, -1, 0]); disc(x, z, y + 0.36, r, [1.08, 1.06, 1]); disc(x, z, y + 0.38, r * 0.93, [0.1, 0.26, 0.17]); disc(x, z, y + 0.4, r * 0.87, [1.08, 1.06, 1]); disc(x, z, y + 0.42, r * 0.62, [0.94, 0.92, 0.87]);
        disc(x + 1, z - 0.7, y + 0.44, 0.32, [0.5, 0.24, 0.1], 9); disc(x + 1.5, z - 0.3, y + 0.44, 0.16, [0.5, 0.24, 0.1], 7); disc(x - 0.7, z + 1.1, y + 0.44, 0.13, [0.28, 0.42, 0.12], 7);      // that's all that's left
        const st = [0.95, 0.97, 1], fx = x - 6.3, kx = x + 6.3; for (const X of [fx, kx]) { box(X, h, z, 0.2, y - h + 0.1, 0.2, 0, "kit", dk); box(X, y + 0.1, z + 2.1, 0.42, 0.2, 4, 0, "kit", st); } box(fx, y + 0.1, z - 1.1, 0.3, 0.2, 2.6, 0, "kit", st); box(fx, y + 0.1, z - 2.4, 1.5, 0.2, 0.7, 0, "kit", st); for (const e of [-0.62, -0.21, 0.21, 0.62]) box(fx + e, y + 0.1, z - 3.6, 0.2, 0.2, 2, 0, "kit", st); box(kx, y + 0.1, z - 2.2, 0.8, 0.16, 4.8, 0, "kit", st); box(kx - 0.2, y + 0.1, z - 4.8, 0.4, 0.16, 0.6, 0, "kit", st); }
      // tables on the porch and out front, the smoker, and the pots
      const table = (x, z, a) => loose("picnic", x, z, a, 0.95, 0.8, 0.8, () => { const s = Math.sin(a), k = Math.cos(a), P = (u, v) => [x + k * u - s * v, z + s * u + k * v], bx = (u, y, v, w, t, d, col) => { const q = P(u, v); box(q[0], y, q[1], w, t, d, a, "kit", col); }; bx(0, 0.72, 0, 1.9, 0.07, 0.8, wd); for (const e of [-0.72, 0.72]) { bx(0, 0.42, e, 1.9, 0.06, 0.28, mul(wd, 0.9)); bx(e, 0, 0, 0.1, 0.72, 1.3, dk); } bx(0.2, 0.79, 0.1, 0.09, 0.2, 0.09, [0.7, 0.08, 0.05]); bx(-0.4, 0.79, -0.1, 0.5, 0.04, 0.34, [0.55, 0.1, 0.06]); }, { keep: 0.9, hard: 1, col: [0.5, 0.35, 0.22] });
      for (const [x, z, a] of [[-907.8, -980, 0.1], [-907.4, -974.6, -0.14], [-908, -969, 0.06], [-904, -977.2, 1.5]]) table(x, z, a);
      for (const x of [2.2, 6.4, 19.8, 24]) { const u = U(x), [X, Z] = at(M, u, 2.2); loose("barrel", X, Z, 0, 0.4, 0.4, 1.3, () => { tube(X, Z, 0.36, 0.22, 1.2, wd, "kit", 0.36, 10, 0); for (const y of [0.42, 0.95]) tube(X, Z, 0.385, y, y + 0.06, [0.2, 0.2, 0.2], "kit", 0.385, 10, false); tube(X, Z, 0.5, 1.2, 1.26, mul(wd, 1.1), "kit", 0.5, 12, 0); }, { keep: 0.93, hard: 0.8, col: [0.5, 0.35, 0.22] }); }
      { const x = -942, z = -970; loose("smoker", x, z, 0, 0.8, 1.9, 2.6, () => { const n = 12, b2 = bucket("kit"), bk = [0.09, 0.085, 0.085]; for (let i = 0; i < n; i++) { const p = t => [x + Math.cos(t / n * TAU) * 0.62, 1.15 + Math.sin(t / n * TAU) * 0.62], a = p(i), c2 = p(i + 1), m = (i + 0.5) / n * TAU; b2.quad([a[0], a[1], z - 1.5, ...plain], [c2[0], c2[1], z - 1.5, ...plain], [c2[0], c2[1], z + 1.5, ...plain], [a[0], a[1], z + 1.5, ...plain], [Math.cos(m), Math.sin(m), 0], bk); for (const e of [-1.5, 1.5]) b2.tri([a[0], a[1], z + e, ...plain], [c2[0], c2[1], z + e, ...plain], [x, 1.15, z + e, ...plain], [0, 0, Math.sign(e)], bk); } box(x, 0.4, z + 1.9, 0.8, 0.8, 0.8, 0, "kit", bk); tube(x, z - 1.2, 0.11, 1.7, 2.7, bk, "kit", 0.11, 8, 0); for (const s of [-0.6, 0.6]) box(x + s, 0, z + 0.4, 0.2, 0.7, 0.7, 0, "kit", [0.03, 0.03, 0.03]); box(x + 0.62, 1.1, z, 0.06, 0.06, 1.4, 0, "kit", gy); }, { keep: 0.6, hard: 3, col: [0.2, 0.2, 0.2] }); }
      for (const [x, z] of [[-941.6, -976.4], [-942.8, -978]]) loose("pot", x, z, 0, 0.42, 0.42, 1.25, () => { for (let i = 0; i < 3; i++) box(x + Math.cos(i * 2.1) * 0.3, 0, z + Math.sin(i * 2.1) * 0.3, 0.06, 0.55, 0.06, 0, "kit", dk); tube(x, z, 0.4, 0.55, 1.2, [0.82, 0.84, 0.86], "metal", 0.4, 14, 0); disc(x, z, 1.215, 0.34, [0.75, 0.12, 0.05], 12); }, { keep: 0.93, hard: 0.7, col: [0.8, 0.8, 0.82] });
      for (let i = 0; i < 3; i++) { const x = -941.2 - (i % 2) * 0.55, z = -981.6 - i * 0.5; loose("keg", x, z, 0, 0.25, 0.25, 0.65, () => { tube(x, z, 0.25, 0, 0.62, [0.8, 0.82, 0.84], "metal", 0.25, 10, 0); }, { keep: 0.95, hard: 0.5, col: [0.8, 0.8, 0.82] }); }
      pave(-934.5, -962, -917.5, -961.6); M.res.push([0, l]);
    }

    // ---------------------------------------------------------------- the apartments. two floors, doors off a walk that faces the pool
    // face is which way the doors look, num is the sign, bad is which door isn't the one it came with
    function wing(b, S, [fx, fy], num, bad) {
      const h = b.h, E = side(S, fx, fy), B = side(S, -fx, -fy), l = E.l, n = Math.round(l / 6.2), w = l / n, Q = rects(b.p), br = [0.92, 1.12, 1.02], sd = [0.74, 0.62, 0.47], teal = [0.12, 0.33, 0.33], rc = [0.5, 0.42, 0.36], fl = 3.05, D = 1.7, st = n >> 1, su = st * w;
      walls(b.p, 0, fl, "brick", br, 3.2, 3, false); walls(b.p, fl, h, "siding", sd, 3.2, 5, false); band(b.p, fl - 0.14, fl + 0.12, 0.08, dk); const o = roof(Q, Q.R[0], h, 0.36, 1, "shingle", rc, "siding", sd, dk, 1.85); b.flatY = 0; b.signY = o.top;
      bump(E, 0, l, 0, 0.1, 0, D + 0.1, [0.94, 0.91, 0.86], "concrete"); bump(E, 0, l, fl - 0.16, fl + 0.06, 0, D, [0.82, 0.79, 0.74]); rail(E, 0, su - 0.75, fl + 0.06, D, dk, 1); rail(E, su + 0.75, l, fl + 0.06, D, dk, 1); for (let i = 0; i <= n; i++) if (i !== st) post(E, clamp(i * w, 0.12, l - 0.12), D - 0.12, 0.1, h - 0.5, 0.17, dk);
      for (let i = 0; i < 11; i++) bump(E, su - 0.65, su + 0.65, 0.1, 0.1 + (11 - i) * (fl - 0.04) / 11, D + i * 0.29, D + (i + 1) * 0.29, [0.8, 0.78, 0.73], "concrete"); for (const e of [-0.7, 0.7]) { beam(pt(E, su + e, D, fl + 1), pt(E, su + e, D + 3.2, 1.05), 0.07, dk); post(E, su + e, D + 3.15, 0, 1.05, 0.08, dk); }      // the stairs
      const R = K2(num * 977 + 5);
      for (let f = 0; f < 2; f++) for (let i = 0; i < n; i++) {
        const u = i * w, y = f * fl + 0.08, id = f * n + i, m = i % 2 ? -1 : 1, du = u + w / 2 - m * (w / 2 - 1), wu = u + w / 2 + m * 0.75, odd = id === bad;
        kit(E, du - 0.47, du + 0.47, y, y + 2.08, 0.05, odd ? K.steel : K.door, odd ? [0.72, 0.7, 0.66] : teal); for (const e of [-0.54, 0.54]) bump(E, du + e - 0.06, du + e + 0.06, y, y + 2.16, 0, 0.09, wt); bump(E, du - 0.6, du + 0.6, y + 2.08, y + 2.2, 0, 0.1, wt); bump(E, du + 0.7, du + 0.8, y + 1.75, y + 1.95, 0, 0.12, [3.4, 2.7, 1.5]);
        const q = R(); q < 0.12 ? (windw(E, wu, 1.9, y + 0.85, 1.25, K.planks, 1, { trim: wt })) : windw(E, wu, 1.9, y + 0.85, 1.25, K.wide, (id * 5 + num) % 13, { trim: wt }); if (R() < 0.62) { bump(E, wu + 0.25, wu + 0.9, y + 0.62, y + 1.06, 0, 0.42, [0.84, 0.83, 0.78]); }
        // what's by the door
        const s = du + m * 1.0, k = R(); if (s > su - 1.4 && s < su + 1.4) continue; if (k < 0.2) { bump(E, s - 0.13, s + 0.13, y, y + 0.24, 0.3, 0.56, [0.55, 0.26, 0.15]); bump(E, s - 0.2, s + 0.2, y + 0.24, y + 0.6, 0.23, 0.63, [0.2, 0.36, 0.12]); } else if (k < 0.36) { bump(E, s - 0.25, s + 0.25, y + 0.36, y + 0.42, 0.2, 0.68, [0.85, 0.85, 0.82]); bump(E, s - 0.25, s + 0.25, y + 0.42, y + 0.86, 0.18, 0.24, [0.85, 0.85, 0.82]); } else if (k < 0.46 && f) bump(E, s - 0.5, s + 0.5, y + 0.5, y + 1.3, D - 0.02, D + 0.03, [[0.6, 0.12, 0.1], [0.12, 0.24, 0.5], [0.85, 0.6, 0.15]][id % 3]);      // a towel on the rail
      }
      // out back: little windows, the meters, a dish on every third one
      for (let f = 0; f < 2; f++) for (let i = 0; i < n * 2; i++) { const u = (i + 0.5) * w / 2, y = f * fl; windw(B, u, i % 2 ? 1.5 : 0.75, y + (i % 2 ? 0.95 : 1.4), i % 2 ? 1.25 : 0.7, K.sash, (i * 3 + f * 5 + num) % 13, { trim: wt }); if ((i + f * 3) % 4 === 1) bump(B, u - 0.3, u + 0.3, y + 0.75, y + 1.18, 0, 0.45, [0.84, 0.83, 0.78]); if (f && i % 5 === 2) { const c = pt(B, u + 1.3, 0.5, fl + 1.9); beam(pt(B, u + 1.3, 0, fl + 1.6), c, 0.05, gy); slab(B, [...Array(10)].map((_, j) => [u + 1.3 + Math.cos(j / 10 * TAU) * 0.36, fl + 1.95 + Math.sin(j / 10 * TAU) * 0.3]), 0.5, 0.56, [0.7, 0.7, 0.7]); } }
      for (let i = 0; i < 6; i++) bump(B, l * 0.5 - 1.5 + i * 0.5, l * 0.5 - 1.14 + i * 0.5, 1, 1.6, 0, 0.18, [0.6, 0.62, 0.64]);
      for (const G of S.Es) if (G !== E && G !== B) { board(G, "b" + num, G.l / 2, 3.7, 1.7, 0.2); for (const y of [0.95, fl + 0.95]) for (const u of [2.2, G.l - 2.2]) windw(G, u, 0.95, y, 1.2, K.sash, num + u | 0, { trim: wt }); }
      board(E, "b" + num, l - 0.95, fl + 1.35, 0.8, 0.14); return E;
    }
    const K2 = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

    // the pool. it's been that color a while
    function pool() {
      const [x0, y0, x1, y1] = POOL, P = (x, z, y) => [x, y, z, ...plain], k = bucket("kit"), g = [0.09, 0.19, 0.06]; const deck = Y.drive + 0.012, r = 2.6;
      flat([x0 - r, y0 - r, x1 + r, y0 - r, x1 + r, y1 + r, x0 - r, y1 + r], [[x0, y0, x1, y0, x1, y1, x0, y1]], deck, "concrete", [0.97, 0.95, 0.9]);
      k.quad(P(x0, y0, 0.05), P(x1, y0, 0.05), P(x1, y1, 0.05), P(x0, y1, 0.05), UP, g); for (const [x, z, w, l] of [[(x0 + x1) / 2, y0, x1 - x0 + 0.3, 0.32], [(x0 + x1) / 2, y1, x1 - x0 + 0.3, 0.32], [x0, (y0 + y1) / 2, 0.32, y1 - y0], [x1, (y0 + y1) / 2, 0.32, y1 - y0]]) box(x, 0.02, z, w, 0.1, l, 0, "kit", [0.42, 0.68, 0.74]);
      const R = K2(31); for (let i = 0; i < 26; i++) disc(lerp(x0 + 0.6, x1 - 0.6, R()), lerp(y0 + 0.5, y1 - 0.5, R()), 0.056 + i * 0.0004, 0.12 + R() * 0.5, i % 3 ? [0.17, 0.3, 0.08] : [0.34, 0.2, 0.08], 7);      // leaves, and whatever the green stuff is
      { const x = x0 + 3.4, z = y0 + 2.2; loose("cart", x, z, 0.5, 0.35, 0.5, 0.75, () => { for (const [i, j] of [[-0.3, -0.45], [0.3, -0.45], [0.3, 0.45], [-0.3, 0.45]]) beam([x + i * 0.8, 0.06, z + j * 0.8], [x + i, 0.72, z + j], 0.05, gy); for (const y of [0.3, 0.5, 0.72]) for (const [a, c] of [[[-0.3, -0.45], [0.3, -0.45]], [[0.3, -0.45], [0.3, 0.45]], [[0.3, 0.45], [-0.3, 0.45]], [[-0.3, 0.45], [-0.3, -0.45]]]) beam([x + a[0], y, z + a[1]], [x + c[0], y, z + c[1]], 0.035, gy); box(x, 0.74, z + 0.5, 0.62, 0.06, 0.06, 0, "kit", [0.75, 0.1, 0.06]); }, { keep: 0.95, hard: 0.4 }); }
      for (const e of [-0.28, 0.28]) { beam([x1 - 0.5, 0.05, y0 + 3 + e], [x1 - 0.1, 0.95, y0 + 3 + e], 0.05, gy); beam([x1 - 0.1, 0.95, y0 + 3 + e], [x1 + 0.45, 0.1, y0 + 3 + e], 0.05, gy); }
      for (const [x, z, a, up] of [[x0 + 2, y1 + 1.4, 0, 1], [x0 + 3.6, y1 + 1.5, 0.12, 1], [x0 + 8.4, y1 + 1.6, 1.2, 0], [x1 + 1.5, y1 - 2, 1.57, 1]]) loose("lounger", x, z, a, 0.36, 0.95, 0.5, () => { const s = Math.sin(a), c = Math.cos(a), at2 = v => [x - s * v, z + c * v], q = at2(0.2), t = at2(-0.85); box(q[0], 0.28, q[1], 0.62, 0.05, 1.3, a, "kit", [0.86, 0.88, 0.86]); for (const v of [-0.35, 0.75]) { const j = at2(v); box(j[0], 0, j[1], 0.6, 0.28, 0.05, a, "kit", gy); } if (up) beam([at2(-0.45)[0], 0.3, at2(-0.45)[1]], [t[0], 0.85, t[1]], 0.3, [0.86, 0.88, 0.86]); }, { keep: 0.95, hard: 0.4, col: [0.85, 0.85, 0.82] });
      // the fence around it, a piece at a time, and the gate that's gone
      const X0 = x0 - r, X1 = x1 + r, Z0 = y0 - r, Z1 = y1 + r, run = (ax, az, bx, bz, skip) => { const L = Math.hypot(bx - ax, bz - az), m = Math.round(L / 2.6), a = Math.atan2(bz - az, bx - ax); for (let i = 0; i < m; i++) { if (i === skip) continue; const p = [lerp(ax, bx, i / m), lerp(az, bz, i / m)], q = [lerp(ax, bx, (i + 1) / m), lerp(az, bz, (i + 1) / m)]; iron(p, q, a, 1.25, 7); } };
      run(X0, Z0, X1, Z0, -1); run(X1, Z0, X1, Z1, 2); run(X1, Z1, X0, Z1, -1); run(X0, Z1, X0, Z0, -1); const G = stand(X1 + 0.07, Z0 + 2, Math.PI / 2); sign(G, "pool", 0, 0.5, 2.5, 0); const G2 = stand(x0 + 5, Z1 + 0.07, Math.PI); sign(G2, "pool", 0, 0.5, 2.5, 0);
    }
    // iron fence between two spots
    function iron(p, q, a, ht, n) { loose("ironfence", (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, a, Math.hypot(q[0] - p[0], q[1] - p[1]) / 2, 0.05, ht, () => { const c = [0.07, 0.07, 0.075]; for (const y of [0.15, ht - 0.15]) beam([p[0], y, p[1]], [q[0], y, q[1]], 0.05, c); for (let i = 0; i <= n; i++) { const x = lerp(p[0], q[0], i / n), z = lerp(p[1], q[1], i / n); box(x, 0, z, i ? 0.03 : 0.07, i ? ht : ht + 0.12, i ? 0.03 : 0.07, a, "kit", c); } }, { keep: 0.92, hard: 1, col: [0.15, 0.15, 0.15] }); }

    return {
      [NAME]: hamish,
      "overpass a"(b, S) { wing(b, S, [0, 1], 1, 3); },
      "overpass b"(b, S) {
        wing(b, S, [1, 0], 2, 11);
        // the carport out back. most of it
        for (const [z0, z1] of [[-717, -708.6], [-708, -699.6]]) { const legs = [[-1014.8, z0 + 0.4], [-1014.8, z1 - 0.4], [-1019.4, z0 + 0.4], [-1019.4, z1 - 0.4]], cx = -1017.1, cz = (z0 + z1) / 2; loose("carport", cx, cz, 0, 2.6, (z1 - z0) / 2, 2.6, () => { box(cx, 2.4, cz, 5.4, 0.16, z1 - z0, 0, "metal", [0.7, 0.62, 0.52]); for (const [x, z] of legs) box(x, 0, z, 0.12, 2.4, 0.12, 0, "kit", dk); }, { keep: 0.75, hard: 3, legs: legs.map(([x, z]) => [x - cx, z - cz, 0.1, 0.1]) }); }
        // a couch by the dumpster. it's free, there's a note
        { const x = -1016.2, z = -756.2, c = [0.42, 0.34, 0.2]; loose("couch", x, z, 0.15, 1, 0.45, 0.85, () => { box(x, 0.12, z, 2, 0.34, 0.85, 0.15, "kit", c); box(x + 0.05, 0.4, z - 0.34, 2, 0.5, 0.22, 0.15, "kit", mul(c, 0.9)); for (const e of [-0.92, 0.92]) box(x + e * 0.99, 0.12, z + e * 0.15, 0.2, 0.55, 0.85, 0.15, "kit", mul(c, 0.85)); box(x + 0.3, 0.47, z + 0.1, 0.5, 0.03, 0.36, 0.3, "kit", [1.1, 1.1, 1]); }, { keep: 0.85, hard: 1, col: [0.5, 0.4, 0.25] }); }
      },
      "overpass c"(b, S) { wing(b, S, [0, -1], 4, 8); },
      // the office. they'll be right back
      "overpass office"(b, S) {
        const h = b.h, E = side(S, 1, 0), Q = rects(b.p), sd = [0.74, 0.62, 0.47]; walls(b.p, 0, h, "brick", [0.92, 1.12, 1.02], 3.2, 3, false); b.signY = roof(Q, Q.R[0], h, 0.5, 1, "shingle", [0.5, 0.42, 0.36], "siding", sd, dk, 0.9).top; b.flatY = 0;
        for (const q of [[-1014, -761, -966, -741], [-1014, -741, -966, -719.6], [-1014, -719.6, -994.6, -703.4], [-976.4, -719.6, -966, -703.4], [-1014, -703.4, -966, -663.6]]) flat([q[0], q[1], q[2], q[1], q[2], q[3], q[0], q[3]], [], Y.drive, "lawn", [1.02, 0.86, 0.46]);      // nobody waters it
        kit(E, 6, 7, 0.08, 2.2, 0.05, K.shopdoor, [0.8, 0.8, 0.8], 48); windw(E, 3, 2.8, 0.9, 1.3, K.wide, 50, { trim: wt, head: 1 }); board(E, "lease", 3, 2.32, 3.4, 0.16); for (const G of S.Es) if (G !== E) { windw(G, G.l / 2, 1.3, 1, 1.2, K.sash, 49, { trim: wt }); } const N = side(S, 0, -1), So = side(S, 0, 1); board(N, "free", N.l / 2, 2.3, 3.2, 0.16); board(So, "free", So.l / 2, 2.3, 3.2, 0.16);
        pool();
        // walks: in from the street, and all the way around
        pave(-1001.2, -712.6, POOL[0] - 2.6, -710.6); pave(POOL[2] + 2.6, -712.6, -965.4, -710.6); pave(-1001.2, -741.2, -999.8, -679.8); pave(-999.8, -740.8, -973, -739.4); pave(-999.8, -681.6, -973, -680.2); pave(-971, -693, -965.4, -691); pave(-986, -703.6, -984.6, -681.6); pave(-986, -739.4, -984.6, -719.4);
        // the fence along the street. somebody backed through it, so there's a piece gone
        for (const [z0, z1] of [[-752, -713.6], [-709.6, -694], [-690, -668.4]]) { const m = Math.round((z1 - z0) / 3); for (let i = 0; i < m; i++) if (!(z0 === -752 && (i === 4 || i === 5))) iron([-966.6, lerp(z0, z1, i / m)], [-966.6, lerp(z0, z1, (i + 1) / m)], Math.PI / 2, 1.7, 8); }
        // the big sign by the drive, brick on both ends, so you read it from either way
        { const x = -969.4, z = -665.8; loose("bigsign", x, z, 0, 2.7, 0.35, 2.4, () => { box(x, 0, z, 5.6, 0.7, 0.7, 0, "brick", [0.92, 1.12, 1.02], "concrete"); for (const e of [-2.6, 2.6]) { box(x + e, 0, z, 0.6, 2.3, 0.75, 0, "brick", [0.92, 1.12, 1.02], "concrete"); box(x + e, 2.3, z, 0.7, 0.12, 0.85, 0, "kit", wt); } box(x, 0.7, z, 4.7, 1.2, 0.3, 0, "kit", dk); for (const a of [0, Math.PI]) sign(stand(x, z, a), "home", 0, 0.76, 4.5, 0.17); }, { keep: 0.6, hard: 5, col: [0.5, 0.36, 0.28] }); }
        // the mailboxes, all in one place, half of them open
        { const x = -975.5, z = -701.2, a = 0; loose("mailboxes", x, z, a, 1, 0.3, 1.6, () => { for (const e of [-0.8, 0.8]) box(x + e, 0, z, 0.1, 0.7, 0.1, 0, "kit", dk); box(x, 0.7, z, 1.9, 0.9, 0.42, 0, "kit", [0.6, 0.61, 0.6]); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const o = (i * 5 + j * 3) % 7 === 0; box(x - 0.75 + i * 0.3, 0.75 + j * 0.28, z - 0.22 - (o ? 0.1 : 0), o ? 0.03 : 0.26, 0.24, o ? 0.22 : 0.02, 0, "kit", [0.42, 0.44, 0.45]); } }, { keep: 0.9, hard: 1.5 }); }
      },
    };
  }

  // ---------------------------------------------------------------- lights, trees and whatever's lying around, a block at a time
  const POOL = [-992, -717, -979, -706], LABELS = [[HOME, -985, -711]];
  const TREES = [["oak", -976, -736, 0.8], ["oak", -996.4, -724, 1.05], ["oak", -970.4, -705, 0.8], ["oak", -996, -696, 0.9], ["pine", -971, -746, 0.9], ["pine", -999, -757.6, 1], ["palm", -975.6, -721.6, 0.9], ["palm", -994.8, -703.4, 0.8], ["bush", -971.6, -669.6, 0.8], ["bush", -974, -685, 1], ["bush", -978, -685.2, 0.9], ["bush", -999, -733, 1], ["bush", -998.6, -688, 1.1], ["oak", -947, -992.6, 1], ["palm", -943.5, -987, 1], ["palm", -903.4, -966, 0.8]];
  const JUNK = [["dumpster", -1017.4, -759.2, 0, 0x1f5136], ["grill", -990, -736.6, 0.3, 0], ["grill", -981, -684.4, 2.8, 0], ["oldtire", -1012.8, -681, 0.4, 0xffffff], ["dumpster", -943.4, -989, 0.1, 0x4a4d50], ["trash", -910.4, -965.4, 0.3, 0x23452f], ["bin", -983.4, -703, 0, 0x2f4a3a]];
  function place(c, prop) {
    if (c.i < -5 || c.i > -4 || c.j < -4 || c.j > -3) return; const here = (x, y) => Math.floor(x / 250) === c.i && Math.floor(y / 250) === c.j, lamp = (x, y, z, wall, rgb) => { if (here(x, y)) c.lamps.push({ x, y, z, wall, lot: 1, rgb }); }, W = [1.9, 1.5, 1], L = c.strings = c.strings || []; let n = 0;
    c.trees = c.trees.filter(t => !(t.x > -1030 && t.x < -964 && t.y > -763 && t.y < -637 || t.x > -945 && t.x < -895 && t.y > -996 && t.y < -939)); for (const [k, x, y, s] of TREES) if (here(x, y)) c.trees.push({ k, x, y, a: x * 7 % TAU, s, col: k === "palm" ? [0.25, 0.35, 0.12] : k === "pine" ? [0.13, 0.23, 0.1] : [0.18, 0.29, 0.1] });
    for (const [k, x, y, a, col] of JUNK) if (here(x, y)) prop(k, x, y, 0, a, col);
    const bulb = (x, y, z, col, spill = 0) => { n++; if (here(x, y)) L.push({ x, y, z, size: 0.13, c: col, spill, i: n }); };
    // the porch at hamish's, and strung out over the tables
    const AM = [1, 0.68, 0.28]; for (let i = 0; i <= 24; i++) bulb(-938.8 + i * 25.6 / 24, -961.9, 2.72 - 0.16 * Math.abs(Math.sin(i * 0.785)), AM, i % 6 === 3 ? 7 : 0); for (let i = 0; i <= 12; i++) bulb(-912.6 + i * 0.86, -976 + i * 0.35, 3.6 - Math.sin(i / 12 * Math.PI) * 0.7, AM, i === 6 ? 8 : 0);
    // somebody on the second floor put these up in december. some december
    const XM = [[1, 0.12, 0.08], [0.1, 0.9, 0.2], [0.15, 0.35, 1], [1, 0.6, 0.1]]; for (let i = 0; i < 30; i++) bulb(-1008 + i * 0.42, -741.25, 4.08 - 0.12 * Math.abs(Math.sin(i * 0.6)), XM[i % 4], i === 15 ? 5 : 0); for (let i = 0; i < 26; i++) bulb(-1001.25, -699 + i * 0.42, 4.08 - 0.12 * Math.abs(Math.sin(i * 0.6)), XM[i % 4], i === 13 ? 5 : 0);
    lamp(-926, -963.5, 2.8, 12, W); lamp(-936, -963.5, 2.8, 9, W); lamp(-916, -963.5, 2.8, 9, W); for (const [x, y] of [[-1004, -740.5], [-991, -740.5], [-978, -740.5], [-1004, -680.6], [-991, -680.6], [-978, -680.6], [-1000.6, -727], [-1000.6, -694]]) lamp(x, y, 2.7, 9, [1.3, 0.95, 0.5]); lamp(-985.5, -711.5, 0.25, 9, [0.4, 1.3, 0.5]); lamp(-969, -691.5, 2.6, 8, W);
  }
  return { NAME, HOME, MAT, LABELS, small, sheet, spare, tall, build, place };
})();
