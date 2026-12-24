// dudd's, the liquor store on felon. the building's the one that's really there: brick, arches, a shingle roof that comes down over the walk.
// the sign out by the road is off the older store, because that sign's too good to leave out. the map part is tools/dudds.py.
"use strict";
const DUDDS = (() => {
  const NAME = "dudd's liquor", F = f => `800 ${f}px "Barlow Condensed", "Arial Narrow", sans-serif`, TEAL = "#1f8f8c", ORANGE = "#d9541e", YEL = "#f2d21f", RED = "#b3221c", INK = "#17181c", CREAM = "#f7f1de";
  // every sign and poster in one picture: [left, top, wide, tall] on a sheet that's 1024 by 512
  const SHEET = [1024, 512], CELL = { dudds: [0, 0, 512, 216], liquor: [512, 0, 512, 160], checks: [512, 160, 224, 208], open: [736, 160, 96, 240], cold: [832, 160, 192, 120], party: [832, 280, 192, 120], wall: [0, 216, 512, 72], neon: [0, 288, 256, 112], hours: [256, 288, 256, 112], toast: [0, 400, 512, 56], ice: [0, 456, 256, 56], label: [256, 456, 256, 56], shelf: [512, 400, 512, 112] };
  const line = (g, t, x, y, f, max, col) => { g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, x, y); };
  // the name in script, one tube at a time. nobody's phone has the same cursive, so it's drawn
  const SCRIPT = new Path2D("M24-86C16-58 10-28 2-2M-12-72C12-98 82-96 78-46C74-6 28 8-14-3M92-38C86-14 86 1 98 1C110 1 120-18 125-38C120-14 119 1 129 0C137-1 144-10 150-18M186-32C170-46 151-30 151-14C151 5 174 4 185-22M200-90C193-60 185-30 185-10C185 3 197 0 207-14M242-32C226-46 207-30 207-14C207 5 230 4 241-22M256-90C249-60 241-30 241-10C241 3 251 1 258-6M276-92C276-84 273-77 268-71M298-33C288-43 272-35 278-24C285-14 296-9 287-1C280 4 268 1 266-6");
  function script(g, x, y, s, tubes) { g.save(); g.translate(x, y); g.scale(s, s); g.transform(1, 0, -0.1, 1, 0, 0); g.lineCap = g.lineJoin = "round"; for (const [w, c, dx = 0, dy = 0] of tubes) { g.save(); g.translate(dx, dy); g.lineWidth = w; g.strokeStyle = c; g.stroke(SCRIPT); g.restore(); } g.restore(); }
  const R0 = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  // sixty summers: faded, and rust coming down from the seams
  function age(g, w, h, r, k = 1) {
    for (let i = 0; i < 40 * k; i++) { const x = r() * w, y = r() * h; g.fillStyle = r() < 0.5 ? "rgba(255,250,230,.05)" : "rgba(20,14,8,.05)"; g.beginPath(); g.ellipse(x, y, 6 + r() * 40, 3 + r() * 14, 0, 0, 7); g.fill(); }
    for (let i = 0; i < 26 * k; i++) { const x = r() * w, y = r() < 0.6 ? 0 : r() * h * 0.6, l = 8 + r() * h * 0.4, d = g.createLinearGradient(0, y, 0, y + l); d.addColorStop(0, "rgba(96,44,14,.5)"); d.addColorStop(1, "rgba(96,44,14,0)"); g.fillStyle = d; g.fillRect(x, y, 0.6 + r() * 1.8, l); }
    g.strokeStyle = "rgba(30,20,12,.6)"; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3);
  }
  // what's in the window. none of it's the good stuff
  function shelf(g, w, h, r) {
    g.fillStyle = "#2b1c12"; g.fillRect(0, 0, w, h); const C = ["#7a3b0e", "#a8641a", "#1f5a2a", "#d8dfe0", "#5a1018", "#c98a2a", "#16324a", "#e9e2c8"];
    for (const y of [h * 0.48, h * 0.98]) { for (let x = 4; x < w - 10;) { const b = 7 + r() * 6, t = h * (0.3 + r() * 0.13), c = C[r() * 8 | 0]; g.fillStyle = c; g.fillRect(x, y - t * 0.66, b, t * 0.66); g.beginPath(); g.moveTo(x, y - t * 0.65); g.quadraticCurveTo(x + b * 0.36, y - t * 0.8, x + b * 0.36, y - t); g.lineTo(x + b * 0.64, y - t); g.quadraticCurveTo(x + b * 0.64, y - t * 0.8, x + b, y - t * 0.65); g.fill(); g.fillStyle = r() < 0.5 ? "#17181c" : RED; g.fillRect(x + b * 0.3, y - t - 2, b * 0.4, 4); g.fillStyle = r() < 0.7 ? CREAM : YEL; g.fillRect(x + 0.6, y - t * 0.48, b - 1.2, t * 0.26); g.fillStyle = "rgba(255,255,255,.4)"; g.fillRect(x + 1.2, y - t * 0.62, 1.1, t * 0.58); x += b + 0.8 + (r() < 0.12 ? 6 : 0); } g.fillStyle = "#8a6238"; g.fillRect(0, y, w, 3); for (let x = 8; x < w; x += 22) { g.fillStyle = r() < 0.5 ? YEL : "#ff7a3a"; g.fillRect(x, y - 1, 12, 5); } }
  }
  // sharp on a computer. a phone's nearly out of room for pictures, so it gets a small one
  function sheet(px = matchMedia("(pointer: coarse)").matches ? 640 : 2048) {
    return TEX.canvas(px, px / 2, g => {
      const cell = (k, bg, f) => { const [x, y, w, h] = CELL[k]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.fillStyle = bg; g.fillRect(0, 0, w, h); f(w, h, R0(k.length * 7919 + x + y + 1)); g.restore(); };
      g.scale(px / SHEET[0], px / SHEET[0]); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = INK; g.fillRect(0, 0, ...SHEET);
      cell("dudds", TEAL, (w, h, r) => { age(g, w, h, r); script(g, 62, 166, 1.36, [[17, "rgba(4,40,40,.55)", 4, 4], [13, "#e9f3ec"], [4.4, "#ffffff"], [1.6, "#ff9d8a"]]); });
      cell("liquor", ORANGE, (w, h, r) => { age(g, w, h, r); g.save(); g.translate(w / 2, h / 2 + 5); g.scale(1.22, 1); line(g, "LIQUOR", 3, 3, 142, 380, "rgba(70,16,0,.5)"); line(g, "LIQUOR", 0, 0, 142, 380, "#ffd98a"); g.lineWidth = 2.4; g.strokeStyle = "#fff6dc"; g.strokeText("LIQUOR", 0, 0); g.restore(); });
      cell("checks", YEL, (w, h, r) => { age(g, w, h, r, 0.5); line(g, "checks", w / 2, 60, 78, 196, INK); line(g, "considered", w / 2, 142, 78, 200, INK); });
      cell("open", RED, (w, h, r) => { g.fillStyle = CREAM; g.fillRect(0, 60, w, 60); g.fillRect(0, 180, w, 60); line(g, "we're", w / 2, 31, 40, 84, CREAM); line(g, "open", w / 2, 91, 46, 84, RED); g.fillStyle = CREAM; g.beginPath(); for (const [x, y] of [[10, 150], [42, 128], [42, 141], [86, 141], [86, 159], [42, 159], [42, 172]]) g.lineTo(x, y); g.fill(); line(g, "mostly", w / 2, 211, 40, 84, RED); age(g, w, h, r, 0.4); });
      cell("cold", "#1d4f9c", (w, h) => { line(g, "cold beer", w / 2, 40, 58, 176, "#fff"); line(g, "warm service", w / 2, 88, 42, 176, YEL); });
      cell("party", YEL, (w, h) => { line(g, "party discount", w / 2, 38, 40, 178, RED); line(g, "bring the party", w / 2, 84, 34, 178, INK); });
      cell("wall", "#e4dfd0", (w, h) => { line(g, "DUDD'S LIQUOR", w / 2 + 2, h / 2 + 5, 66, 480, "rgba(30,50,50,.4)"); line(g, "DUDD'S LIQUOR", w / 2, h / 2 + 3, 66, 480, "#4f9d9a"); });
      cell("neon", "#0b0b10", (w, h) => { g.lineJoin = "round"; for (const [t, y, f, c] of [["liquor", 40, 62, "#ff4a2e"], ["it's a store", 88, 32, "#58ffc8"]]) { g.font = F(f); for (const [lw, al] of [[8, 0.14], [4.5, 0.25], [1.8, 1]]) { g.globalAlpha = al; g.lineWidth = lw; g.strokeStyle = c; g.strokeText(t, w / 2, y); } g.globalAlpha = 1; } });
      cell("hours", CREAM, (w, h) => { line(g, "10 to 9. closed sunday.", w / 2, 30, 32, 236, INK); line(g, "that's the state,", w / 2, 62, 28, 236, RED); line(g, "not us.", w / 2, 90, 28, 236, RED); });
      cell("toast", RED, (w, h) => line(g, "a toast to the rest", w / 2, h / 2 + 2, 48, 480, CREAM));
      cell("ice", "#e8f2f6", (w, h) => line(g, "ICE. it's just ice.", w / 2, h / 2 + 2, 42, 236, "#1d5fa8"));
      cell("label", CREAM, (w, h) => { g.fillStyle = RED; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5); line(g, "dudd's own", w / 2, 22, 30, 236, RED); line(g, "aged since tuesday", w / 2, 42, 17, 236, INK); });
      cell("shelf", INK, (w, h, r) => shelf(g, w, h, r));
    });
  }
  const uv = k => { const [x, y, w, h] = CELL[k], e = 0.5; return [(x + e) / SHEET[0], 1 - (y + h - e) / SHEET[1], (x + w - e) / SHEET[0], 1 - (y + e) / SHEET[1]]; };

  // out by the road. boxes that don't line up, on one yellow pole. nobody's going to straighten it now
  function tall(q, { box, bucket }) {
    const a = Math.atan2(q.ux, -q.uy), YL = [0.95, 0.7, 0.05], TL = [0.12, 0.42, 0.4], DK = [0.08, 0.08, 0.09], on = (e, d = 0) => [q.x - q.uy * e + q.ux * d, q.y + q.ux * e + q.uy * d], bx = (e, y, d, w, h, l, c, m = "metal") => { const p = on(e, d); box(p[0], y, p[1], w, h, l, a, m, c); };
    const face = (k, e, y, w, T) => { const h = w * CELL[k][3] / CELL[k][2], [u0, v0, u1, v1] = uv(k); bx(e, y - 0.07, 0, w + 0.14, h + 0.14, T * 2, DK); for (const s of [1, -1]) { const nx = q.ux * s, nz = q.uy * s, [cx, cz] = on(e), P = (i, Y, u, v) => [cx + nz * i * w / 2 + nx * (T + 0.03), Y, cz - nx * i * w / 2 + nz * (T + 0.03), u, v]; bucket("dudds").quad(P(-1, y, u0, v0), P(1, y, u1, v0), P(1, y + h, u1, v1), P(-1, y + h, u0, v1), [nx, 0, nz], [0.95, 0.95, 0.95]); } return y + h; };
    bx(0.5, 0, 0, 0.36, 5.4, 0.36, YL); bx(0.5, 0, 0, 1.2, 0.16, 1.2, [0.8, 0.78, 0.74], "concrete");
    let y = face("checks", 0, 5.4, 3, 0.5); bx(-1.9, y - 0.9, 0, 0.7, 3.4, 0.5, [0.5, 0.1, 0.06]);      // the red fin on the short side
    y = face("liquor", -0.5, y + 0.14, 5.9, 0.62); for (let i = 0; i < 7; i++) bx(-0.9 + i * 0.4, y, 0, 0.3, 4.1, 0.66 + (i % 2) * 0.12, i % 2 ? TL : [0.16, 0.52, 0.49]);      // the ribbed piece it all hangs on
    face("dudds", 0.35, y + 0.7, 6.6, 0.55); face("open", 1.25, 0.35, 0.95, 0.07); bx(1.85, 0, 0, 0.12, 2.9, 0.12, YL);
  }

  function build(T) {
    const { loose, kit, bump, walls, bucket, flat, plain, deck, windw, backs, tube, at, pt, band, CELL: K, mul } = T, wt = [1.16, 1.14, 1.08], br = [1.4, 1.22, 1.12], gy = [0.62, 0.63, 0.66], D = 2.8, EAVE = 4.35, TOP = 6.5;
    function sign(E, k, u, y0, w, d, h = w * CELL[k][3] / CELL[k][2], part) { let [u0, v0, u1, v1] = uv(k); if (part) { const s = u1 - u0; u1 = u0 + s * part[1]; u0 += s * part[0]; } const P = (i, j, a, b) => { const q = at(E, u - i * w / 2, d); return [q[0], y0 + j * h, q[1], a, b]; }; bucket("dudds").quad(P(-1, 0, u0, v0), P(1, 0, u1, v0), P(1, 1, u1, v1), P(-1, 1, u0, v1), [E.nx, 0, E.ny], [0.86, 0.86, 0.86]); }
    // the covered walk. runs along a few walls in a row and turns the corners with them. ends says which wall and how far along
    function arcade(runs) {
      const pts = [at(runs[0][0], runs[0][1], 0), ...runs.map(([E, , u1]) => at(E, u1, 0))], N = runs.map(([E]) => [E.nx, E.ny]), ring = d => pts.map((p, i) => { const a = N[i - 1], b = N[i]; return a && b ? [p[0] + (a[0] + b[0]) * d, p[1] + (a[1] + b[1]) * d] : [p[0] + (a || b)[0] * d, p[1] + (a || b)[1] * d]; });
      const sweep = (d0, y0, d1, y1, mat, col, down) => { const A = ring(d0), B = ring(d1), b = bucket(mat), run = Math.hypot(d1 - d0, y1 - y0) || 1, k = mat === "kit", tile = mat === "shingle" ? 4 : 3; let L = 0; for (let i = 0; i < runs.length; i++) { const E = runs[i][0], along = p => ((p[0] - pts[i][0]) * E.ux + (p[1] - pts[i][1]) * E.uy + L) / tile, V = (p, y, v) => [p[0], y, p[1], k ? plain[0] : along(p), k ? plain[1] : v / tile], n = (y1 - y0) / run, up = (d0 - d1) / run; b.quad(V(A[i], y0, 0), V(A[i + 1], y0, 0), V(B[i + 1], y1, run), V(B[i], y1, run), down ? [0, -1, 0] : [E.nx * n, up, E.ny * n], col); L += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); } };
      sweep(D, 3.15, D, 3.95, "kit", wt); sweep(D, 3.95, D + 0.18, 3.95, "kit", mul(wt, 0.7), 1); sweep(D + 0.18, 3.95, D + 0.18, EAVE, "kit", wt); sweep(0, 3.15, D, 3.15, "kit", [0.8, 0.78, 0.74], 1); sweep(D + 0.18, 3.98, D + 0.18, 4.03, "kit2", [0.55, 0.55, 0.53]);
      sweep(D + 0.18, EAVE, 0.3, TOP, "shingle", gy); sweep(0.3, TOP - 0.02, 0.3, TOP + 0.5, "kit", wt); sweep(0.3, TOP + 0.3, 0.48, TOP + 0.3, "kit", mul(wt, 0.6), 1); sweep(0.48, TOP + 0.3, 0.48, TOP + 0.5, "kit", wt); sweep(0.48, TOP + 0.5, -0.4, TOP + 0.5, "kit", wt); sweep(-0.4, 5.4, -0.4, TOP + 0.5, "kit", mul(wt, 0.75));
      for (const e of [0, runs.length]) { const q = d => ring(d)[e], V = (d, y) => [q(d)[0], y, q(d)[1], ...plain], E = runs[Math.min(e, runs.length - 1)][0], s = e ? 1 : -1, n = [E.ux * s, 0, E.uy * s], b = bucket("kit"); b.quad(V(0, 3.15), V(D, 3.15), V(D, EAVE), V(0, EAVE), n, wt); b.tri(V(0.3, EAVE), V(D + 0.18, EAVE), V(0.3, TOP), n, wt); b.quad(V(-0.4, EAVE), V(0.3, EAVE), V(0.3, TOP + 0.5), V(-0.4, TOP + 0.5), n, wt); }
      runs.forEach(([E, u0, u1], i) => { const a = i && runs[i - 1][0], c = runs[i + 1], out = (P, s) => P ? (P.nx * E.ux + P.ny * E.uy) * s : 0, w0 = u0 + (out(a, 1) < 0 ? -D + 0.4 : out(a, 1) > 0 ? D : 0.4), w1 = u1 + (c ? out(c[0], 1) > 0 ? D - 0.4 : -D : -0.4), n = Math.max(1, Math.round((w1 - w0) / 4.7));      // brick posts, one on every outside corner
        for (let j = out(a, 1) < 0 ? 1 : 0; j <= n; j++) { const u = w0 + (w1 - w0) * j / n; bump(E, u - 0.34, u + 0.34, 0, 3.15, D - 0.74, D - 0.06, br, "brick"); bump(E, u - 0.4, u + 0.4, 2.95, 3.15, D - 0.8, D, wt); if (j < n) { const [x, z] = at(E, w0 + (w1 - w0) * (j + 0.5) / n, D / 2); tube(x, z, 0.14, 3.08, 3.14, [3.4, 2.9, 2], "kit", 0.14, 8, 0); } }
        const p0 = at(E, w0 - 0.4, 0), p1 = at(E, w1 + 0.4, 0), o = D + 0.3; flat([p0[0], p0[1], p1[0], p1[1], p1[0] + E.nx * o, p1[1] + E.ny * o, p0[0] + E.nx * o, p0[1] + E.ny * o], [], 0.063 + i * 0.004, "concrete", [0.96, 0.93, 0.88]); });
    }
    // arches with little panes, the same all the way down
    function fronts(E, u0, u1, n, door) { const w = (u1 - u0) / n; for (let i = 0; i < n; i++) { const u = u0 + (i + 0.5) * w; if (door.includes(i)) { kit(E, u - 1.05, u + 1.05, 0.04, 2.5, 0.06, K.shopdoor, [1, 1, 1], i); bump(E, u - 1.2, u + 1.2, 2.5, 2.66, 0, 0.14, wt); for (const s of [-1.13, 1.13]) bump(E, u + s - 0.07, u + s + 0.07, 0, 2.5, 0, 0.14, wt); } else windw(E, u, Math.min(2.5, w - 1), 0.5, 2.4, K.arch, i * 3 + 1, { trim: wt }); } E.res.push([u0, u1]); }
    const side = (S, x, y) => S.Es.filter(e => e.nx * x + e.ny * y > 0.9), base = (b, S) => { S.wall = "brick"; S.pm = "brick"; walls(b.p, 0, b.h, "brick", br, 3.2, 3, false); };
    return {
      [NAME](b, S) {
        const long = l => l.sort((x, y) => y.l - x.l)[0], M = long(side(S, 0, 1)), W = long(side(S, -1, 0)), Ea = long(side(S, 1, 0)), l = M.l; base(b, S); deck(b, b.p, b.h, 0.3, "brick", br, wt, S.R, { units: 2 });
        arcade([[Ea, Ea.l - 3.5, Ea.l], [M, 0, l], [W, 0, W.l]]); b.signMax = 0.01; b.signY = TOP + 0.9;
        const n = 6, w = (l - 1) / n, U = i => 0.5 + (i + 0.5) * w; fronts(M, 0.5, l - 0.5, n, [3]); fronts(W, 0.5, W.l - 1, 6, []);
        for (const i of [0, 1, 2, 4, 5]) sign(M, "shelf", U(i), 0.62, 2.3, 0.06, 1, [i * 0.18, i * 0.18 + 0.28]); sign(M, "neon", U(4), 1.85, 1.5, 0.08); sign(M, "cold", U(2), 1.72, 1.25, 0.08); sign(M, "party", U(1), 1.72, 1.25, 0.08); sign(M, "hours", U(3) + 1.95, 1.2, 1.2, 0.05); sign(M, "toast", l / 2, 2.72, 3.6, 0.05);
        const nm = u => { const H = 8.4 * 72 / 512; bump(M, u - 4.3, u + 4.3, 3.1, 3.2 + H, D - 0.1, D + 0.28, wt); sign(M, "wall", u, 3.15, 8.4, D + 0.3); }; nm(l * 0.62);
        // what's out front, and yours to run over
        { const u = 1.9, [x, z] = at(M, u, 0.62); loose("icebox", x, z, M.a, 1, 0.42, 1.9, () => { bump(M, u - 1, u + 1, 0.08, 1.9, 0.2, 1.04, [0.92, 0.96, 1]); for (const e of [-0.5, 0.5]) { bump(M, u + e - 0.44, u + e + 0.44, 0.25, 1.35, 1.04, 1.08, [0.75, 0.8, 0.85]); bump(M, u + e * 0.3 - 0.03, u + e * 0.3 + 0.03, 0.6, 1, 1.08, 1.14, [0.2, 0.2, 0.22]); } sign(M, "ice", u, 1.42, 1.9, 1.07); }, { keep: 0.8, hard: 2.5, col: [0.8, 0.9, 1] }); }
        for (const [u, t] of [[l - 3.2, 4], [l - 4.1, 2], [l - 2.3, 3]]) { const [x, z] = at(M, u, 0.55); loose("beer", x, z, M.a, 0.4, 0.28, t * 0.3, () => { for (let i = 0; i < t; i++) { const o = (i * 7 + t) % 3 * 0.03, c = [[0.75, 0.1, 0.07], [0.1, 0.25, 0.6], [0.9, 0.88, 0.8]][(i + t) % 3]; bump(M, u - 0.4 + o, u + 0.38 + o, 0.08 + i * 0.3, 0.36 + i * 0.3, 0.28, 0.82, c); bump(M, u - 0.4 + o, u + 0.38 + o, 0.19 + i * 0.3, 0.27 + i * 0.3, 0.81, 0.83, [0.95, 0.9, 0.7]); } }, { keep: 0.95, hard: 0.5, col: [0.7, 0.45, 0.2] }); }
        for (let i = 0; i < 6; i++) { const u = 2.4 + i * (l - 4.8) / 5, [x, z] = at(M, u, D + 0.75); loose("wheelstop", x, z, M.a, 0.95, 0.1, 0.17, () => bump(M, u - 0.95, u + 0.95, 0.02, 0.17, D + 0.65, D + 0.85, [0.95, 0.72, 0.06]), { keep: 0.98, hard: 0.6, col: [0.9, 0.75, 0.1] }); }
        for (const E of S.Es) if (E !== M && E !== W && E !== Ea) backs(b, S, E, 3, { pier: br });
        bottle(M, l * 0.5, -8.5);
      },
      // the rest of them. every one's been about to open since march
      "dudds strip"(b, S) {
        base(b, S); deck(b, b.p, b.h, 0.3, "brick", br, wt, S.R, { units: 4 }); const [B1, B2] = side(S, 0, 1).filter(e => e.l > 15).sort((p, q) => q.x - p.x), step = side(S, 1, 0).filter(e => e.l < 6 && Math.abs(e.x - B2.x) < 1)[0], Ea = side(S, 1, 0).sort((p, q) => q.l - p.l)[0];
        arcade([[Ea, Ea.l - 9, Ea.l], [B1, 0, B1.l], [step, 0, step.l], [B2, 0, B2.l]]); fronts(B1, 0.5, B1.l - 3, 4, [1]); fronts(B2, 0.5, B2.l - 0.5, 5, [0, 3]); for (const E of S.Es) if (E !== B1 && E !== B2 && E !== step) backs(b, S, E, 3, { pier: br, dock: 1 }); b.proud = [];
      },
    };
    // on the roof, on its side, empty. same green one that's been in their window forever
    function bottle(E, u0, d0) {
      const g = [0.05, 0.3, 0.1], PR = [[0, 0.5], [0.06, 1.15], [0.3, 1.3], [5.6, 1.3], [6.3, 1.18], [7, 0.82], [7.6, 0.5], [9.3, 0.42], [9.3, 0.52], [9.75, 0.52], [9.8, 0]], n = 20, y0 = 5.5 + 1.75, kt = bucket("kit"), P = (t, r, a) => [...pt(E, u0 - 4.9 + t, d0 + Math.cos(a) * r, y0 + Math.sin(a) * r), ...plain];
      for (let i = 0; i + 1 < PR.length; i++) { const [t0, r0] = PR[i], [t1, r1] = PR[i + 1], L = Math.hypot(t1 - t0, r1 - r0), c = i > 6 ? [0.75, 0.6, 0.12] : g; for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2, e = (j + 1) / n * Math.PI * 2, m = (a + e) / 2, nr = (t1 - t0) / L, na = (r0 - r1) / L; kt.quad(P(t0, r0, a), P(t0, r0, e), P(t1, r1, e), P(t1, r1, a), [E.ux * na + E.nx * Math.cos(m) * nr, Math.sin(m) * nr, E.uy * na + E.ny * Math.cos(m) * nr], c); } }
      const [a0, b0, a1, b1] = uv("label"), S = 8, lo = 0.72, hi = Math.PI - 0.72; for (let j = 0; j < S; j++) { const a = lo + (hi - lo) * j / S, e = lo + (hi - lo) * (j + 1) / S, m = (a + e) / 2, V = (t, x, s) => { const p = P(t, 1.33, x); return [p[0], p[1], p[2], a1 + (a0 - a1) * s, b0 + (b1 - b0) * (x - lo) / (hi - lo)]; }; bucket("dudds").quad(V(0.9, a, 0), V(0.9, e, 0), V(5.2, e, 1), V(5.2, a, 1), [E.nx * Math.cos(m), Math.sin(m), E.ny * Math.cos(m)], [0.9, 0.9, 0.9]); }
      for (const t of [1.2, 5]) bump(E, u0 - 4.9 + t - 0.15, u0 - 4.9 + t + 0.15, 5.5, 6.3, d0 - 1.1, d0 + 1.1, [0.32, 0.32, 0.34]);
    }
  }
  function place(c) { if (c.i !== -11 || c.j !== 1) return; for (const [x, y, z, wall] of [[-2510, 398.2, 2.9, 9], [-2497, 398.2, 2.9, 9]]) c.lamps.push({ x, y, z, wall, lot: 1, rgb: [1.9, 1.6, 1.1] }); }      // so you can find the door
  // the walk along the front has a roof over it, so nothing grows there
  const under = (x, y) => [[-2521.6, 361, -2483, 401], [-2489, 384, -2463.8, 393.2], [-2467, 375, -2444, 388]].some(([a, b, c, d]) => x > a && y > b && x < c && y < d);
  return { NAME, sheet, tall, build, place, under };
})();
