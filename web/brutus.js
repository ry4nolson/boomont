// big brutus, the pizza place in the corner of dudd's strip. somebody drove through the front of it, so now it's got a drive thru.
// that part was on the news and people went to the hospital. the jokes are on the store and the hole. none on whoever was driving, and nobody's hurt in here.
// the map part is tools/brutus.py. to change the name, change NAME and the name sign in ART.
"use strict";
const BRUTUS = (() => {
  const NAME = "big brutus", F = f => `800 ${f}px "Barlow Condensed", "Arial Narrow", sans-serif`, ORANGE = "#ef6a1a", CREAM = "#fff3da", INK = "#1b1613", RED = "#b3221c", YEL = "#f6c52a";
  const HOLE = [11.2, 15, 5], MID = (HOLE[0] + HOLE[1]) / 2;      // along the front from the east end, and how deep. the map has the same hole in it
  // every sign, on one 512 by 256 picture: [left, top, wide, tall]
  const CELL = { name: [0, 0, 512, 88], drive: [0, 88, 300, 56], open: [300, 88, 212, 56], guy: [0, 144, 104, 112], menu: [104, 144, 204, 112], deal: [308, 144, 204, 56], valet: [308, 200, 204, 56] };
  // on a phone it goes in this place's own spot in the big picture of tall signs (world.js), which it'd have anyway. a computer gets a sharper one
  const small = matchMedia("(pointer: coarse)").matches, MAT = small ? "sign2" : "brutus"; let home = [0, 0, 1 / 512, 1 / 256];
  const line = (g, t, x, y, f, max, col) => { g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, x, y); };
  const shape = (g, col, l) => { g.fillStyle = col; g.beginPath(); for (const [x, y] of l) g.lineTo(x, y); g.closePath(); g.fill(); }, dot = (g, col, x, y, r, s = r) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r, s, 0, 0, 7); g.fill(); };
  const ART = {
    name: [ORANGE, (g, w, h) => { g.fillStyle = CREAM; g.fillRect(0, h - 7, w, 7); g.fillRect(0, 0, w, 7); line(g, "BIG BRUTUS", w / 2 + 3, h / 2 + 6, 80, w - 34, "rgba(70,20,0,.55)"); line(g, "BIG BRUTUS", w / 2, h / 2 + 3, 80, w - 34, CREAM); }],
    drive: [YEL, (g, w, h) => { line(g, "now with a drive thru", w / 2 - 22, h / 2 + 2, 42, w - 74, INK); shape(g, RED, [[w - 52, 21], [w - 30, 21], [w - 30, 10], [w - 8, 28], [w - 30, 46], [w - 30, 35], [w - 52, 35]]); }],
    open: [RED, (g, w, h) => { line(g, "yes, we're open", w / 2, 18, 29, w - 16, "#fff"); line(g, "wide open", w / 2, 41, 31, w - 16, YEL); }],
    deal: [INK, (g, w, h) => { line(g, "hot and sorta ready", w / 2, 18, 29, w - 16, CREAM); line(g, "five bucks. ish.", w / 2, 41, 27, w - 16, ORANGE); }],
    valet: [CREAM, (g, w, h) => { g.fillStyle = ORANGE; for (let x = -40; x < w + 40; x += 40) shape(g, ORANGE, [[x, h], [x + 20, h], [x + 46, 0], [x + 26, 0]]); g.fillStyle = CREAM; g.fillRect(12, 9, w - 24, h - 18); line(g, "valet parking", w / 2, h / 2 + 2, 34, w - 36, INK); }],
    menu: [INK, (g, w, h) => { g.strokeStyle = ORANGE; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4); line(g, "et tu, pizza?", w / 2, 19, 27, w - 20, ORANGE); [["round one", "5"], ["square one", "6"], ["slept on bread", "3"], ["the dip", "ask"]].forEach(([a, b], i) => { const y = 42 + i * 18; g.textAlign = "left"; line(g, a, 14, y, 20, 130, CREAM); g.textAlign = "right"; line(g, b, w - 14, y, 20, 40, YEL); g.textAlign = "center"; }); }],
    // him. toga, shades, and the other hand's behind his back for a reason
    guy: [CREAM, (g, w, h) => {
      dot(g, YEL, 52, 52, 46); shape(g, "#c9ced3", [[17, 42], [23, 42], [29, 76], [21, 79]]); g.fillStyle = "#7a4a1a"; g.fillRect(17, 74, 17, 5); g.fillRect(24, 78, 6, 13);
      shape(g, "#f8f6ef", [[35, 62], [69, 62], [80, 112], [24, 112]]); shape(g, ORANGE, [[35, 62], [46, 62], [80, 105], [80, 112], [70, 112]]); g.strokeStyle = "#e0a57c"; g.lineWidth = 8; g.lineCap = "round"; g.beginPath(); g.moveTo(68, 68); g.lineTo(84, 78); g.lineTo(88, 62); g.stroke(); g.beginPath(); g.moveTo(37, 68); g.lineTo(26, 82); g.stroke();
      shape(g, "#e9b23c", [[76, 38], [101, 34], [91, 62]]); shape(g, "#a55a1c", [[75, 38], [101, 33], [102, 28], [74, 32]]); dot(g, RED, 86, 42, 3.4); dot(g, RED, 94, 42, 3); dot(g, RED, 90, 51, 3);
      dot(g, "#e8b088", 52, 42, 16, 19); dot(g, "#e8b088", 35, 43, 4, 5); dot(g, "#e8b088", 69, 43, 4, 5); shape(g, "#2a1a12", [[36, 38], [38, 24], [52, 19], [66, 24], [68, 38], [62, 29], [42, 29]]); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) dot(g, "#3f8a34", 52 + s * (5 + i * 3.4), 23 + i * i * 0.9, 3.6, 2.2);
      g.fillStyle = INK; g.fillRect(36, 36, 32, 3); g.fillRect(38, 36, 12, 9); g.fillRect(54, 36, 12, 9); g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); g.moveTo(44, 53); g.quadraticCurveTo(54, 58, 61, 50); g.stroke(); g.fillStyle = "#2a1a12"; g.fillRect(44, 48, 16, 2.4);
    }],
  };
  function panel(g, x, y, k) { g.save(); g.translate(x, y); g.scale(k, k); g.textAlign = "center"; g.textBaseline = "middle"; for (const c in CELL) { const [X, Y, w, h] = CELL[c]; g.save(); g.beginPath(); g.rect(X, Y, w, h); g.clip(); g.translate(X, Y); g.fillStyle = ART[c][0]; g.fillRect(0, 0, w, h); ART[c][1](g, w, h); g.restore(); } g.restore(); }
  const sheet = () => TEX.canvas(1536, 768, g => panel(g, 0, 0, 3));
  // world.js calls this for every spot in the picture of tall signs. says yes if it used it
  function spare(g, nm, x, y, w, W) { if (!small || nm !== NAME) return false; panel(g, x, y, w / 512); home = [x / W, y / W, w / 512 / W, w / 512 / W]; return true; }
  const uv = c => { const [x, y, w, h] = CELL[c], [X, Y, a, b] = home, e = 0.6; return [X + (x + e) * a, 1 - Y - (y + h - e) * b, X + (x + w - e) * a, 1 - Y - (y + e) * b]; }, tallness = c => CELL[c][3] / CELL[c][2];

  // out by the road
  function tall(q, { box, bucket }) {
    const a = Math.atan2(q.ux, -q.uy), DK = [0.16, 0.1, 0.07], bx = (e, y, w, h, l, c, m = "metal") => box(q.x - q.uy * e, y, q.y + q.ux * e, w, h, l, a, m, c);
    const face = (k, e, y, w, T) => { const h = w * tallness(k), [u0, v0, u1, v1] = uv(k); bx(e, y - 0.07, w + 0.14, h + 0.14, T * 2, DK); for (const s of [1, -1]) { const nx = q.ux * s, nz = q.uy * s, cx = q.x - q.uy * e, cz = q.y + q.ux * e, P = (i, Y, u, v) => [cx + nz * i * w / 2 + nx * (T + 0.03), Y, cz - nx * i * w / 2 + nz * (T + 0.03), u, v]; bucket(MAT).quad(P(-1, y, u0, v0), P(1, y, u1, v0), P(1, y + h, u1, v1), P(-1, y + h, u0, v1), [nx, 0, nz], [0.95, 0.95, 0.95]); } return y + h; };
    for (const e of [-1.5, 1.5]) bx(e, 0, 0.26, 9.6, 0.26, [0.9, 0.4, 0.1]); bx(0, 0, 4.2, 0.3, 1.1, [0.8, 0.78, 0.74], "concrete");
    let y = face("deal", 0, 5.6, 4.4, 0.25); y = face("name", 0, y + 0.22, 7.6, 0.42); face("guy", 0, y + 0.2, 3, 0.3);
  }

  // arcade, fronts, base and side come from dudds.js. it's the same strip, so it's the same walk and the same brick
  function build(T) {
    const { loose, bump, bucket, plain, deck, backs, box, beam, at, pt, tube, arcade, fronts, base, side, dk, flat, mul } = T, wt = [1.16, 1.14, 1.08], br = [1.4, 1.22, 1.12], wood = [0.72, 0.5, 0.28], cream = [1.05, 0.98, 0.84], D = 2.8, TOP = 7, [H0, H1, DEEP] = HOLE;
    const R0 = s => () => (s = (s * 16807) % 2147483647) / 2147483647, UP = [0, 1, 0], K = p => [...p, ...plain];
    function sign(E, k, u, y0, w, d) { const h = w * tallness(k), [u0, v0, u1, v1] = uv(k), P = (i, j, a, b) => { const q = at(E, u - i * w / 2, d); return [q[0], y0 + j * h, q[1], a, b]; }; bucket(MAT).quad(P(-1, 0, u0, v0), P(1, 0, u1, v0), P(1, 1, u1, v1), P(-1, 1, u0, v1), [E.nx, 0, E.ny], [0.86, 0.86, 0.86]); }
    const board = (E, k, u, y, w, d) => { bump(E, u - w / 2 - 0.1, u + w / 2 + 0.1, y - 0.06, y + w * tallness(k) + 0.06, d - 0.4, d - 0.02, wt); sign(E, k, u, y, w, d); };
    // bricks where they landed. sticks and not boxes, so they don't stop a car
    function bricks(E, u, d, r, n, seed) { const R = R0(seed); for (let i = 0; i < n; i++) { const a = R() * 6.28, q = Math.sqrt(R()) * r, x = u + Math.cos(a) * q, z = d + Math.sin(a) * q, t = R() * 6.28, l = 0.1 + R() * 0.07, y = 0.12 + (1 - q / r) * 0.32 * R(); beam(pt(E, x - Math.cos(t) * l, z - Math.sin(t) * l, y), pt(E, x + Math.cos(t) * l, z + Math.sin(t) * l, y + (R() - 0.5) * 0.12), 0.1 + R() * 0.05, R() < 0.2 ? [0.8, 0.77, 0.72] : [0.5 + R() * 0.14, 0.17, 0.11]); } }
    // the pizza. it's how you find the place from straight above. something drove over that too
    function pizza(E, u, d, y) {
      const n = 24, k = bucket("kit"), crust = [0.85, 0.5, 0.2], cheese = [1.1, 0.72, 0.2], top = [0.95, 0.6, 0.27];
      for (let i = 0; i < n; i++) {
        const cut = i < 3, m = 3 / n * Math.PI, o = cut ? 1.1 : 0, ou = Math.cos(m) * o, od = Math.sin(m) * o, a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, P = (r, t, h) => K(pt(E, u + ou + Math.cos(t) * r, d + od + Math.sin(t) * r, y + h)), N = t => [E.ux * Math.cos(t) + E.nx * Math.sin(t), 0, E.uy * Math.cos(t) + E.ny * Math.sin(t)], c = (a + b) / 2;
        k.quad(P(3.4, a, 0), P(3.4, b, 0), P(3.4, b, 0.42), P(3.4, a, 0.42), N(c), crust); k.quad(P(3.4, a, 0.42), P(3.4, b, 0.42), P(2.95, b, 0.42), P(2.95, a, 0.42), UP, top); k.tri(P(2.95, a, 0.36), P(2.95, b, 0.36), P(0, a, 0.36), UP, cheese);
        for (const t of i === 0 || i === 3 ? [a] : i === 2 || i === n - 1 ? [b] : []) { const s = i === 0 || i === 3 ? -1 : 1, w = N(t + s * Math.PI / 2); k.quad(P(0, t, 0), P(3.4, t, 0), P(3.4, t, 0.36), P(0, t, 0.36), w, mul(cheese, 0.8)); }
      }
      for (const [a, r] of [[0.4, 2.1], [1.15, 2.3], [1.4, 1.1], [2, 2.2], [2.6, 1.3], [2.9, 2.4], [3.6, 2.1], [4, 0.9], [4.35, 2.3], [5, 1.7], [5.4, 2.5], [5.9, 1.5]]) { const o = a < 0.7 ? 1.1 : 0, [x, z] = at(E, u + Math.cos(a) * r + Math.cos(0.39) * o, d + Math.sin(a) * r + Math.sin(0.39) * o); tube(x, z, 0.36, y + 0.36, y + 0.41, [0.62, 0.1, 0.05], "kit", 0.33, 9, 0); }
      for (const s of [-0.55, 0.55]) for (let i = 0; i < 11; i++) { const q = -2.7 + i * 0.5; if (Math.hypot(q, s + q * 0.2) > 2.85) continue; const P = (i2, j) => K(pt(E, u + s + q * 0.2 + i2 * 0.17, d + q + j * 0.16, y + 0.425)); k.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), UP, [0.13, 0.08, 0.06]); }
      { const [x, z] = at(E, u - 1.3, d - 1), a = E.a + 0.5; box(x, y + 0.3, z, 0.62, 2.1, 0.12, a, "kit", [0.86, 0.9, 0.95]); box(x, y + 2.4, z, 1.7, 0.22, 0.34, a, "kit", [1, 0.68, 0.14]); box(x, y + 2.62, z, 0.3, 1, 0.3, a, "kit", [0.4, 0.2, 0.08]); box(x, y + 3.62, z, 0.5, 0.3, 0.5, a, "kit", [1, 0.68, 0.14]); }      // et tu
    }
    return {
      [NAME](b, S) {
        const F = side(S, 0, 1).sort((p, q) => q.x - p.x), A = F[0], Z = F[F.length - 1], inn = E => (E.x + E.ux * E.l / 2 - A.x) * A.nx + (E.y + E.uy * E.l / 2 - A.y) * A.ny, M = { ...A, l: (Z.x - A.x) * A.ux + (Z.y - A.y) * A.uy + Z.l }, l = M.l, step = side(S, 1, 0).filter(e => e.l < 6 && Math.abs((e.x - A.x) * A.ux + (e.y - A.y) * A.uy) < 1)[0], back = side(S, 0, 1).find(e => inn(e) < -4 && inn(e) > -6);
        base(b, S); deck(b, b.p, b.h, 0.3, "brick", br, dk, S.R, { units: 2 }); b.signMax = 0.01; b.signY = TOP + 0.4; b.proud = [];
        arcade([[step, 0, step.l], [M, 0, H0 - 0.5]]); arcade([[M, H1 + 0.5, l]]);      // the roof over the walk quits where the car went through it
        fronts(M, 0.4, H0 - 0.6, 3, [1]); fronts(M, H1 + 0.6, l - 0.3, 2, []); for (const E of S.Es) if (inn(E) < -8) backs(b, S, E, 3, { pier: br, dock: 1 });
        board(M, "name", 5.3, 3.02, 8.4, D + 0.3); board(M, "drive", (H1 + l) / 2 + 0.2, 3.12, 5.8, D + 0.3); sign(M, "open", 5.65, 1.5, 1.6, 0.1); sign(M, "deal", 2.1, 1.3, 1.7, 0.1); sign(M, "deal", 9.05, 1.3, 1.7, 0.1); sign(M, "guy", H1 + 2.2, 1.1, 1.15, 0.1);
        // inside the hole: tile, bare walls, the menu, and what's left of the counter
        { const n = 6, m = 8, w = (H1 - H0) / n, h = DEEP / m, k = bucket("kit"); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const P = (a, c) => K(pt(M, H0 + (i + a) * w, -(j + c) * h, 0.08)); k.quad(P(0, 0), P(1, 0), P(1, 1), P(0, 1), UP, (i + j) % 2 ? [0.7, 0.12, 0.07] : [0.85, 0.8, 0.7]); } }
        for (const E of S.Es) if (inn(E) > -5.6 && E !== A && E !== Z && E !== step) bump(E, 0.02, E.l - 0.02, 0.08, 3.1, 0, 0.03, cream);
        if (back) { sign(back, "menu", back.l / 2, 1.55, 2.7, 0.07); bump(back, 0.1, 1.2, 0.08, 1.05, 0.04, 0.44, [0.9, 0.42, 0.12]); bump(back, back.l - 1, back.l - 0.1, 0.08, 1.05, 0.04, 0.44, [0.9, 0.42, 0.12]); beam(pt(back, 1.1, 0.3, 1), pt(back, 2.2, 0.5, 0.2), 0.14, wood); }
        // the edges of it. bricks don't break in a straight line
        { const R = R0(77); for (let y = 0; y < b.h + 0.3; y += 0.3) for (const s of [0, 1]) { const w = 0.06 + R() * 0.34, u = s ? H1 - w : H0; bump(M, u, u + w, y, y + 0.3, -0.35, 0.02, br, "brick"); } }
        // what's left of the roof over the walk, hanging there
        { const sh = bucket("shingle"), g = [0.66, 0.58, 0.56], V = (u, d, y) => [...pt(M, u, d, y), u / 4, d / 4]; for (const [u, s, k] of [[H0 - 0.5, 1, 1], [H1 + 0.5, -1, 0.7]]) { const q = [V(u, 0.3, TOP - 0.55), V(u, D + 0.18, 4.3), V(u + s * 1.25 * k, D - 0.3, 3.3), V(u + s * 1.05 * k, 0.6, 4.9)]; sh.quad(...q, [M.ux * s * 0.6, 0.7, M.uy * s * 0.6], g); sh.quad(q[3], q[2], q[1], q[0], [-M.ux * s * 0.6, -0.7, -M.uy * s * 0.6], mul(g, 0.5)); }
          for (const [a, c] of [[[H0 - 0.4, 1.2, 4.1], [H0 + 1.5, 1.7, 2.9]], [[H0 - 0.4, 2.4, 3.9], [H0 + 0.9, 2.5, 3.3]], [[H1 + 0.4, 0.9, 4.2], [H1 - 1, 1.2, 3.2]], [[H1 + 0.4, 2.2, 3.9], [H1 - 0.6, 2.7, 3.5]], [[H0, -1.6, b.h - 0.2], [H0 + 2.1, -1.2, b.h - 0.9]], [[H1, -2.9, b.h - 0.2], [H1 - 1.5, -3.2, b.h - 1.2]]]) beam(pt(M, ...a), pt(M, ...c), 0.16, wood); }
        // the walk in front of it, and how it got there
        { const p = (u, d) => at(M, u, d), q = [p(H0 - 0.6, 0), p(H1 + 0.6, 0), p(H1 + 0.6, D + 0.3), p(H0 - 0.6, D + 0.3)]; flat(q.flat(), [], 0.063, "concrete", [0.96, 0.93, 0.88]); }
        { const st = bucket("stain"), n = 9, c = t => MID - 1.5 * t * t, d = t => -0.6 + t * 11; for (const s of [-0.74, 0.74]) for (let i = 0; i < n; i++) { const P = (t, w, u) => [...pt(M, c(t) + s + w, d(t), 0.1), u, 0.5]; st.quad(P(i / n, -0.16, 0), P(i / n, 0.16, 1), P((i + 1) / n, 0.16, 1), P((i + 1) / n, -0.16, 0), UP, [0.95 - i * 0.07, 0, 0]); } }
        for (const [u, d, r, n, s] of [[H0 + 0.1, 1.5, 0.8, 26, 5], [H1 - 0.1, 1.1, 0.75, 22, 9]]) { const [x, z] = at(M, u, d); loose("rubble", x, z, M.a, 0.45, 0.45, 0.4, () => bricks(M, u, d, r, n, s), { keep: 0.98, hard: 0.4, col: [0.55, 0.2, 0.13] }); }
        pizza(M, 5.6, -8.5, b.h); M.res.push([0, l]);
        // out front, and yours to run over
        { const u = H1 + 1.7, d = D + 1.6, [x, z] = at(M, u, d); loose("barricade", x, z, M.a, 1.2, 0.3, 1.15, () => { for (const s of [-1, 1]) for (const e of [-0.28, 0.28]) beam(pt(M, u + s, d + e, 0.02), pt(M, u + s, d, 1.1), 0.08, wt); bump(M, u - 1.2, u + 1.2, 0.48, 1.12, d + 0.02, d + 0.07, wt); sign(M, "valet", u, 0.5, 2.2, d + 0.09); }, { keep: 0.95, hard: 0.6, col: [0.95, 0.5, 0.15] }); }
        for (const [u, d, t] of [[1.1, 0.6, 9], [1.75, 0.55, 5], [H0 - 1.1, 2.1, 4]]) { const [x, z] = at(M, u, d); loose("pizzas", x, z, M.a, 0.28, 0.28, t * 0.07, () => { for (let i = 0; i < t; i++) { const o = ((i * 7 + t) % 5 - 2) * 0.02; bump(M, u - 0.26 + o, u + 0.26 + o, 0.08 + i * 0.07, 0.142 + i * 0.07, d - 0.26, d + 0.26, i % 2 ? [0.95, 0.9, 0.8] : [0.8, 0.62, 0.42]); } }, { keep: 0.98, hard: 0.3, col: [0.85, 0.7, 0.5] }); }
      },
    };
  }
  // the car's still in there. it's the store's own delivery car, it runs, and you can have it. nobody parks in the way of the hole
  const CAR = { x: -2480.05, y: 388.9, a: 0.09, t: "compact", as: { color: 0xe0561a, hp: 52, bent: [0.9, 0, 0.15, 0.3], gone_: 5, lock: 0 } };
  function place(c) {
    if (c.i !== -10 || c.j !== 1) return; const w = [1.9, 1.6, 1.1]; for (const [x, y, z, rgb] of [[-2472, 391.9, 2.9, w], [-2485.6, 392, 2.9, w], [-2480, 387.3, 3, [2.2, 1.1, 0.45]]]) c.lamps.push({ x, y, z, wall: 9, lot: 1, rgb });
    c.lotSpots = (c.lotSpots || []).filter(s => s.own || !(Math.abs(s.x - CAR.x) < 2.9 && s.y > 385 && s.y < 406)); if (!c.lotSpots.some(s => s.own)) c.lotSpots.push({ ...CAR, own: 1 });
  }
  return { NAME, MAT, small, sheet, spare, tall, build, place, HOLE, CAR };
})();
