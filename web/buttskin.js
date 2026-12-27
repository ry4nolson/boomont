// buttskin brewing, in the corner of the strip with hyena's and lil' woozy's in it. the real one's in that same corner, so the spot's right.
// what it looks like is a guess. pizza and their own beer are what the real one does. the jokes are on the name and the deer, not on the beer.
// it was already part of the strip, so `build` cuts it loose from the rest when the game loads. no map tool to run. eating works like the tacos do (perks.js).
"use strict";
const BUTTSKIN = (() => {
  const NAME = "buttskin brewing", H = 5.7, TAU_ = Math.PI * 2;
  // the front is the short wall across the corner. u is to your left when you're looking at it, n is out toward the lot
  const A = [-1774.2, -31.3], B_ = [-1770.4, -27.4], LEN = Math.hypot(B_[0] - A[0], B_[1] - A[1]), C = { x: (A[0] + B_[0]) / 2, y: (A[1] + B_[1]) / 2 }, U_ = [(A[0] - B_[0]) / LEN, (A[1] - B_[1]) / LEN], N = [U_[1], -U_[0]], ALONG = Math.atan2(U_[1], U_[0]);
  const at = (u, n) => ({ x: C.x + U_[0] * u + N[0] * n, y: C.y + U_[1] * u + N[1] * n }), WEST = -1783, SOUTH = -23, PATIO = [WEST + 0.2, -31.2, -1770.4, -21.6], CURB = { x: -1784.4, y: -16.1 };
  const BARRELS = [[-1779.6, -27.6], [-1775.4, -24.2], [-1780.2, -23.6]], SILO = [-1781.4, -29.6], POLES = [[-1782.4, -22], [-1774.4, -22]];

  // ---------------------------------------------------------------- the signs. 512 by 256
  const CELL = { name: [0, 0, 512, 128], taps: [0, 128, 192, 128], pie: [192, 128, 160, 64], out: [192, 192, 160, 64], silo: [352, 128, 160, 128] };
  // the deer, leaving. x and y are the middle of it, s is how big
  function deer(g, x, y, s, fur, white, ink) {
    const o = (cx, cy, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x + cx * s, y + cy * s, rx * s, ry * s, 0, 0, 7); g.fill(); }, leg = (x0, x1) => { g.strokeStyle = fur; g.lineWidth = 9 * s; g.lineCap = "round"; g.beginPath(); g.moveTo(x + x0 * s, y + 18 * s); g.lineTo(x + x1 * s, y + 46 * s); g.stroke(); g.strokeStyle = ink; g.beginPath(); g.moveTo(x + x1 * s, y + 46 * s); g.lineTo(x + x1 * s, y + 49 * s); g.stroke(); };
    g.strokeStyle = ink; g.lineCap = "round"; g.lineWidth = 3.4 * s; for (const k of [-1, 1]) { g.beginPath(); for (const [a, b, c, d] of [[7, -30, 20, -40], [20, -40, 22, -56], [14, -36, 15, -52], [20, -42, 31, -50]]) { g.moveTo(x + k * a * s, y + b * s); g.lineTo(x + k * c * s, y + d * s); } g.stroke(); }
    o(0, -27, 9, 9, fur); for (const k of [-1, 1]) o(k * 13, -29, 7, 3.4, fur); leg(-13, -15); leg(13, 15); for (const k of [-1, 1]) o(k * 11, 4, 16, 21, fur); for (const k of [-1, 1]) o(k * 6, 6, 8.5, 14, white); g.strokeStyle = ink; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 18 * s); g.stroke(); o(0, -8, 5, 11, white);
  }
  const sheet = () => TEX.canvas(512, 256, g => {
    const F = k => `800 ${k}px "Barlow Condensed", "Arial Narrow", sans-serif`, BK = "#17120e", CR = "#f6ecd2", GD = "#eda72c", BR = "#a8662c"; g.textBaseline = "middle"; g.textAlign = "center";
    const line = (t, x, y, f, max, col) => { g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, x, y); }, card = (k, bg, edge) => { const [x, y, w, h] = CELL[k]; g.fillStyle = bg; g.fillRect(x, y, w, h); g.strokeStyle = edge; g.lineWidth = 3; g.strokeRect(x + 4, y + 4, w - 8, h - 8); return [x + w / 2, y + h / 2]; };
    card("name", BK, GD); deer(g, 66, 70, 1.0, BR, CR, "#e9d9b4"); line("BUTTSKIN", 312, 53, 96, 370, GD); line("BREWING. beer from behind", 312, 104, 31, 370, CR);
    { const [x, y] = card("taps", "#22302a", "#8a5a2c"); line("ON TAP", x, y - 45, 25, 170, GD); ["cheeky blonde", "full moon wheat", "double wide ipa", "crack of dawn stout"].forEach((t, i) => line(t, x, y - 21 + i * 21, 21, 172, CR)); }
    { const [x, y] = card("pie", "#a3231a", CR); line("PIZZA", x, y - 11, 34, 140, CR); line("nice thick bottom", x, y + 16, 21, 144, "#ffd98a"); }
    { const [x, y] = card("out", CR, BK); line("pants required", x, y - 11, 27, 144, BK); line("we had to put up a sign", x, y + 14, 18, 144, "#a3231a"); }
    { const [x, y] = card("silo", "#c9ccd0", "#8d9298"); deer(g, x, y - 1, 0.84, BR, "#fffaf0", BK); line("GRAIN IN, REGRET OUT", x, y + 52, 17, 144, BK); }
  });

  // ---------------------------------------------------------------- before the map gets indexed. the strip's one long building that turns a corner, so it ends up as three
  function build(map) {
    const l = map.buildings, i = l.findIndex(q => q.p[0] === -1804.4 && q.p[1] === -69), j = i < 0 ? -1 : l[i].p.indexOf(A[0]); if (j < 0) return; const s = l[i], p = s.p, k = p.indexOf(-1737.6), top = -65.25, mid = -31.15, x0 = -1770.32, x1 = -1736.96;
    l.push({ ...s, p: [x1, SOUTH, ...p.slice(k + 2, j - 2), x0, SOUTH], face: [-1, 0] }, { p: [WEST, top, p[k], p[k + 1], x1, SOUTH, x0, SOUTH, ...B_, ...A, WEST, mid], h: H, t: 1, c: 0x3a2c22, lm: NAME });      // the far end with the grocery store, then ours
    s.face = [0, 1]; s.p = [...p.slice(0, k), WEST, top, WEST, mid, ...p.slice(j + 2)];
    const [a, b, c, d] = PATIO, R = e => [a - e, b, c, b, c, d + e, a - e, d + e]; map.areas.push({ k: "clear", own: 1, p: R(1.5) }, { k: "pad", own: 1, p: R(0) });
  }
  const mine = c => c.i === Math.floor(C.x / 250) && c.j === Math.floor(C.y / 250), out = (x, y, e = 0) => x > PATIO[0] - e && x < PATIO[2] + e && y > PATIO[1] - e && y < PATIO[3] + e, bare = s => out(s.x, s.y, 3.4) || Math.hypot(s.x - CURB.x, s.y - CURB.y) < 5;
  function place(c) {
    for (const k of ["autoSpots", "lotSpots"]) if (c[k]) c[k] = c[k].filter(s => !bare(s)); if (!mine(c)) return;
    const L = c.strings = c.strings || [], l = at(4.4, 2.5), r = at(-4.4, 2.5); let i = L.length; for (const [a, b] of [[l, POLES[0]], [r, POLES[1]], [l, POLES[1]], [r, POLES[0]], [POLES[0], POLES[1]]].map(e => e.map(q => q.x === undefined ? { x: q[0], y: q[1] } : q))) for (let k = 0; k < 10; k++) { const t = (k + 0.5) / 10; L.push({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: 3.7 - Math.sin(t * Math.PI) * 0.45, size: 0.1, c: [1, 0.72, 0.34], spill: k % 5 === 2 ? 5 : 0, i: i++ }); }
    for (const [q, z, w, rgb] of [[at(0, 3.4), 4, 12, [2.1, 1.5, 0.7]], [{ x: -1778.6, y: -25 }, 3.5, 13, [1.7, 1.2, 0.6]], [at(0, 1.4), H + 1, 11, [1.2, 1, 0.7]]]) c.lamps.push({ ...q, z, wall: w, lot: 1, rgb });
  }

  // ---------------------------------------------------------------- what it looks like
  const UP = [0, 1, 0], BK = [0.05, 0.05, 0.055], WD = [0.5, 0.31, 0.17], DW = WD.map(v => v * 0.6), ST = [0.62, 0.64, 0.67], CU = [0.72, 0.36, 0.16], FUR = [0.5, 0.28, 0.13], WHT = [0.96, 0.93, 0.86], GD = [3.6, 2.2, 0.6];
  function tools(bucket, box) {
    const kit = bucket("kit"), { P, blob, limb } = CROWBAR.shaper(kit, at, U_, N), B = (u, n, h, w, t, d, col, a = 0, mat = "kit") => { const q = at(u, n); box(q.x, h, q.y, w, t, d, ALONG + a, mat, col); };
    // a sign on (x, y), facing (nx, ny)
    const sign = (k, x, y, h0, w, nx, ny) => { const [X, Y, cw, ch] = CELL[k], e = 0.8, u0 = (X + e) / 512, u1 = (X + cw - e) / 512, v0 = 1 - (Y + ch - e) / 256, v1 = 1 - (Y + e) / 256, h = w * ch / cw, V = (i, z, a, b) => [x + ny * i * w / 2, z, y - nx * i * w / 2, a, b]; bucket("buttskin").quad(V(-1, h0, u0, v0), V(1, h0, u1, v0), V(1, h0 + h, u1, v1), V(-1, h0 + h, u0, v1), [nx, 0, ny], [1.02, 1.02, 1.02]); };
    return { kit, P, blob, limb, B, sign };
  }
  // it went in head first and nobody's called anybody. y is the roof
  function stuck({ blob, limb, B }, y) {
    const n = -4.2, o = 1, hoof = [0.07, 0.05, 0.04];
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU_ + (i % 3) * 0.13, r = 2.6 + i % 2 * 0.45; B(o + Math.cos(a) * r, n - 1.5 + Math.sin(a) * r, y, 1.9, 0.2 + i % 3 * 0.22, 0.6, i % 2 ? [0.3, 0.27, 0.24] : WD, -a + i); }      // what's left of the roof around it
    limb([o, y - 0.5, n - 1.8], [o, y + 2, n - 0.6], 1.45, 1.6, FUR, 18); for (const s of [-1, 1]) {
      blob(o + s * 0.78, y + 2.5, n + 0.1, 1.2, 1.35, 1.3, FUR, 18, 12); blob(o + s * 0.5, y + 2.85, n + 0.72, 0.74, 0.98, 0.84, WHT, 16, 10);
      const J = [[o + s * 1.25, y + 2.3, n + 0.3], [o + s * 2.5, y + 3.3, n + 1.5], [o + s * 2.7, y + 5, n + 0.7], [o + s * 3.3, y + 6.3, n + 1.5], [o + s * 3.42, y + 6.62, n + 1.7]]; limb(J[0], J[1], 0.75, 0.42, FUR, 12); blob(...J[1], 0.43, 0.43, 0.43, FUR, 10, 7); limb(J[1], J[2], 0.4, 0.24, FUR, 10); blob(...J[2], 0.25, 0.25, 0.25, FUR, 9, 6); limb(J[2], J[3], 0.23, 0.19, FUR, 9); limb(J[3], J[4], 0.22, 0.27, hoof, 9);
    }
    limb([o, y + 3.5, n], [o, y + 4.7, n + 0.1], 0.32, 0.42, FUR, 10); blob(o, y + 4.6, n + 0.22, 0.42, 0.95, 0.3, WHT, 12, 8);
  }
  function shapes({ walls, deck, backs, shopfront, awning, band, bucket, box }) {
    return { [NAME](b, S) {
      const t = tools(bucket, box), { kit, P, B, sign } = t, br = [0.62, 0.42, 0.34], face = (x, y) => S.Es.filter(e => !e.blind && e.nx * x + e.ny * y > 0.95).sort((p, q) => Math.hypot(p.x - C.x, p.y - C.y) - Math.hypot(q.x - C.x, q.y - C.y))[0], F = face(...N), G = face(0, 1), K = face(-1, 0);
      b.ownSign = 1; b.sells = 1; b.signY = H; S.wall = "brick"; S.wc = br; S.pm = "brick"; walls(b.p, 0, H, "brick", br, 3.2, 3, false); deck(b, b.p, H, 0.6, "brick", br, BK, S.R, { units: 0 }); for (const E of S.Es) if (E !== F && E !== G && E !== K) backs(b, S, E, 3, { pier: br });
      if (F) shopfront(b, F, 0.1, F.l - 0.1, 3, 5, { pier: DW, bay: 1.8, doors: 1 }); for (const E of [G, K]) if (E) { shopfront(b, E, 0.3, E.l - 0.3, 2.9, 5, { pier: DW, bay: 2.8, doors: 0.1 }); }
      if (G) { awning(G, 0.2, G.l - 1.6, 3.05, 1.3, CU, 0); box(-1778.9, 3.2, G.y + 1.36, 2.3, 1, 0.08, 0, "kit", BK); sign("pie", -1778.9, G.y + 1.42, 3.26, 2.2, 0, 1); } if (K) sign("out", K.x - 0.24, -24.5, 1.35, 1.9, -1, 0);
      // a lid over the door, and the name across the corner on top of it
      const e = 2.3, w0 = LEN / 2, w1 = w0 + e * 0.97; for (const [y, n, col] of [[3.95, 1, BK], [3.7, -1, WD]]) kit.quad(P(-w0, y, 0), P(w0, y, 0), P(w1, y, e), P(-w1, y, e), [0, n, 0], col); B(0, e, 3.7, w1 * 2, 0.45, 0.2, DW); B(0, e + 0.12, 3.86, w1 * 2 - 0.3, 0.1, 0.06, GD);
      B(0, e, 4.15, 10, 2.62, 0.34, BK); for (const y of [4.1, 6.72]) B(0, e, y, 10.2, 0.12, 0.44, CU); for (const u of [-3.4, 0, 3.4]) B(u, e - 1.1, 5.6, 0.12, 0.12, 2, BK); { const q = at(0, e + 0.19); sign("name", q.x, q.y, 4.24, 9.8, ...N); }
      stuck(t, H);
    } };
  }
  // every time the block gets built: the patio, and whatever falls over
  function raise(c, { loose, box, bucket }) {
    if (!mine(c)) return; const { limb, blob, sign } = tools(bucket, box), [a, b, d, e] = PATIO, L = (x, y) => { const X = x - C.x, Y = y - C.y; return [X * U_[0] + Y * U_[1], X * N[0] + Y * N[1]]; }, rod = (x, y, z0, z1, r0, r1, col, K = 12) => { const [u, n] = L(x, y); limb([u, z0, n], [u, z1, n], r0, r1, col, K); }, lid = (x, y, z, r, col, K = 12) => rod(x, y, z, z + 0.012, r, 0.01, col, K);
    for (let i = 0; i < 12; i++) { const w = (d - a) / 12; box(a + (i + 0.5) * w, 0, (b + e) / 2, w - 0.04, 0.1, e - b, 0, "kit", i % 2 ? [0.42, 0.28, 0.18] : [0.37, 0.25, 0.16]); }
    // barrels to stand around, with somebody's beer on them
    const barrel = (x, y) => { rod(x, y, 0.1, 0.55, 0.3, 0.38, WD, 14); rod(x, y, 0.55, 1, 0.38, 0.3, WD, 14); for (const z of [0.22, 0.52, 0.84]) rod(x, y, z, z + 0.06, z === 0.52 ? 0.4 : 0.36, z === 0.52 ? 0.4 : 0.36, BK, 14); rod(x, y, 1, 1.06, 0.55, 0.55, [0.66, 0.44, 0.24], 16); lid(x, y, 1.06, 0.55, [0.66, 0.44, 0.24], 16); for (const [i, j, col] of [[0.25, 0.1, [0.9, 0.55, 0.1]], [-0.2, -0.26, [0.16, 0.07, 0.03]], [-0.1, 0.3, [0.95, 0.72, 0.25]]]) { rod(x + i, y + j, 1.06, 1.2, 0.045, 0.055, col, 8); rod(x + i, y + j, 1.2, 1.235, 0.056, 0.05, WHT, 8); lid(x + i, y + j, 1.235, 0.05, WHT, 8); } };
    for (const [x, y] of BARRELS) loose("barrel", x, y, 0, 0.5, 0.5, 1.1, () => barrel(x, y), { keep: 0.9, hard: 0.9, col: WD });
    // kegs. they roll
    for (const [x, y, z] of [[-1771.6, -24.6, 0], [-1771.6, -23.9, 0], [-1772.3, -24.3, 0]]) loose("keg", x, y, 0, 0.3, 0.3, 0.8, () => { rod(x, y, 0.1, 0.8, 0.29, 0.29, ST, 14); for (const h of [0.1, 0.42, 0.74]) rod(x, y, h, h + 0.05, 0.31, 0.31, ST.map(v => v * 0.75), 14); lid(x, y, 0.8, 0.28, ST.map(v => v * 0.85), 14); rod(x, y, 0.8, 0.88, 0.06, 0.05, BK, 8); }, { keep: 0.92, hard: 0.8, col: ST });
    // the grain silo
    { const [x, y] = SILO; loose("silo", x, y, 0, 1, 1, 7, () => { for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(x + i * 0.7, 0, y + j * 0.7, 0.12, 2, 0.12, 0, "kit", BK); rod(x, y, 1, 2.1, 0.16, 1.1, ST, 20); rod(x, y, 2.1, 6.2, 1.1, 1.1, ST, 20); for (let i = 0; i < 6; i++) rod(x, y, 2.1 + i * 0.8, 2.16 + i * 0.8, 1.13, 1.13, ST.map(v => v * 0.8), 20); rod(x, y, 6.2, 6.9, 1.15, 0.25, ST.map(v => v * 0.9), 20); lid(x, y, 6.9, 0.25, BK, 10); box(x, 2.94, y + 1.1, 2, 1.54, 0.12, 0, "kit", BK); sign("silo", x, y + 1.18, 2.98, 1.84, 0, 1); }, { keep: 0.75, hard: 4, col: ST }); }
    for (const [x, y] of POLES) loose("post", x, y, 0, 0.09, 0.09, 3.8, () => rod(x, y, 0, 3.8, 0.08, 0.07, DW, 8), { keep: 0.94, hard: 1.2, col: DW });
    // what's on tap, standing out front where you can read it
    { const x = -1778.4, y = -21.2; loose("aframe", x, y, 0, 0.9, 0.25, 1.4, () => { box(x, 0.05, y - 0.07, 1.9, 1.36, 0.1, 0, "kit", DW); sign("taps", x, y, 0.12, 1.8, 0, 1); }, { keep: 0.95, hard: 0.5, col: WD }); }
  }

  // ---------------------------------------------------------------- whoever's out there, 11 in the morning till midnight
  const FANS = ["polo", "jeans", "tank", "dad", "dress", "stripes", "shorts", "overall", "skirt"], SPOTS = [[0, 0.95, 0.2], [0, -0.85, 0.5], [1, 0.9, 0.7], [1, -0.4, -0.95], [2, 0.2, -0.95]]; let S = null, crowd = [], shut = 0, wasX = null, wasY = 0;
  const open = () => env.hour >= 11, quiet = () => DEMO.on || STRESS.on || S.state !== "play", take = p => { const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); }, far = q => Math.hypot(C.x - q.x, C.y - q.y);
  function gather() { clear(); const o = Math.floor(Math.random() * FANS.length); SPOTS.forEach(([i, dx, dy], k) => { const [bx, by] = BARRELS[i], p = makePerson(bx + dx, by + dy, { who: FANS[(o + k) % FANS.length], hp: 40 }); p.pint = { x: bx + dx, y: by + dy, a: Math.atan2(-dx, dy), fun: rand(0, 5) }; p.z = 0.1; people.push(p); crowd.push(p); }); }
  function clear() { for (const p of crowd) { take(p); p.pint = null; p.party = 0; } crowd = []; }
  function scatter(why) {
    if (!crowd.length) return; const l = crowd; crowd = []; shut = 70; for (const p of l) { p.pint = null; p.party = 0; if (p.down) continue; p.z = 0; NPC.joinWalk(p); if (!p.walk) { take(p); continue; } const a = Math.atan2(rand(-0.8, 0.4), 1); Object.assign(p, { flee: rand(4, 8), fx: Math.cos(a) * -1, fy: Math.abs(Math.sin(a)) }); if (Math.random() < 0.3) SFX.scream(p); }
    if (why && far(car) < 80) HUD.toast(why, 3.2);
  }
  function scare(x, y, rad) { if (crowd.length && Math.hypot(-1777 - x, -26 - y) < rad + 6) scatter("everybody left their tab open."); }
  const ATE = ["a whole pizza and a cheeky blonde. it's a beer. you feel fast.", "the flight comes on a little board. you ate the pizza and some of the board.", "you had the double wide. you're walking like you own the place.", "pizza and a full moon. nobody can hurt you. much."], KID = ["root beer and a whole pizza. nobody can catch you.", "you asked about the deer. they said don't ask about the deer. good pizza.", "you laughed at the sign for ten minutes. then pizza."];
  hooks.ready.push(() => { S = GAME.S; GAME.places.push({ kind: "food", n: NAME, x: CURB.x, y: CURB.y, z: 0, r: 5, go(p, t) { if (S.stars) return "they saw the lights. lose 'em first."; if (!open()) return `${NAME}. opens at 11.`; p.said = CREW.no() ? KID : ATE; return PERKS.eat(p, t); }, what: "the pizza", said: ATE }); });
  hooks.step.push(dt => {
    if (!S) return; if (shut > 0) shut -= dt; if (quiet()) { if (crowd.length) clear(); return; } const d = far(car), jump = wasX === null || Math.hypot(car.x - wasX, car.y - wasY) > 60, on = open() && (env.rain || 0) < 0.7; wasX = car.x; wasY = car.y;
    if (crowd.length ? d > 220 || !on && d > 90 : false) clear(); else if (!crowd.length && d < 200 && shut <= 0 && on && (jump || d > 80)) gather(); if (!crowd.length) return;
    for (const p of crowd) { if (p.down) return scatter("the patio's closed."); const g = p.pint; Object.assign(p, { x: g.x, y: g.y, z: 0.1, a: g.a, vx: 0, vy: 0, amp: 0 }); if ((g.fun -= dt) < 0) { g.fun = rand(3, 8); p.party = Math.random() < 0.25 ? 1 : 0; } }
    if (car !== player && Math.hypot(car.vx, car.vy) > 5 && out(car.x, car.y, 1)) scatter("you drove through the patio. somebody saved their beer.");
  });
  return { NAME, C, CURB, PATIO, BARRELS, SILO, at, bare, build, place, raise, shapes, sheet, scare, scatter, get crowd() { return crowd; } };
})();
