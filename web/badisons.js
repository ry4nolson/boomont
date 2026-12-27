// Badisons, the bar and grill on downleaux. the name came out of a facebook comment. the real one's in the strip by the hardware store a little north of here, but that part of
// the street didn't make it into the small city, so ours is by itself on the empty corner at foul. what it looks like is a guess. the big covered patio with two floors, the swings and somebody
// playing out there at night are what the real one's known for. the jokes are on the name, the clock and the guy with the guitar, not on the food.
// eating works like the tacos do (perks.js). no map tool to run, `build` puts it on the map when the game loads.
"use strict";
const BADISONS = (() => {
  const NAME = "Badisons", C = { x: -2202, y: -945 }, U_ = [0, -1], N = [-1, 0], W = 13, D = 18, H = 5, OPEN = 18, CLOSE = 2, FACE = Math.atan2(N[0], -N[1]);      // u is to your left when you're looking at the front, n is out toward downleaux
  const at = (u, n) => ({ x: C.x + U_[0] * u + N[0] * n, y: C.y + U_[1] * u + N[1] * n }), ALONG = Math.atan2(U_[1], U_[0]), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const PATIO = [-30, -W, -D, -1], DECK = { n0: -D, n1: -10.5, z: 3 }, STAGE = at(-27.4, -4), CURB = at(0, 9), STALLS = [-24, -21, -18, -15, -12, 8, 11, 14];      // the patio's on the south side. the upstairs is over the back half of it

  // ---------------------------------------------------------------- the signs. 512 by 256
  const CELL = { name: [0, 0, 512, 128], hours: [0, 128, 256, 64], brunch: [256, 128, 256, 64], four: [0, 192, 256, 64], up: [256, 192, 256, 64] };
  const sheet = () => TEX.canvas(512, 256, g => {
    g.textAlign = "center"; g.textBaseline = "middle"; const F = k => `800 ${k}px "Barlow Condensed", "Arial Narrow", sans-serif`, BK = "#14100e", CR = "#f6ecd2", GD = "#f0b13c", RD = "#a3231a";
    const line = (t, x, y, f, max, col) => { g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, x, y); }, card = (k, bg) => { const [x, y, w, h] = CELL[k]; g.fillStyle = bg; g.fillRect(x, y, w, h); return [x + w / 2, y + h / 2]; };
    card("name", BK); line(NAME, 256, 50, 104, 480, GD); line("we've had worse names", 256, 110, 26, 400, CR); g.strokeStyle = GD; g.lineWidth = 3; g.strokeRect(4, 4, 504, 120);
    { const [x, y] = card("hours", RD); line("happy hour 3 to 7", x, y - 13, 32, 240, CR); line("mad hour after that", x, y + 16, 28, 240, GD); } { const [x, y] = card("brunch", CR); line("BRUNCH", x, y - 12, 38, 240, RD); line("it's lunch that slept in", x, y + 18, 25, 240, BK); }
    { const [x, y] = card("four", BK); line("LIVE MUSIC", x, y - 12, 36, 240, GD); line("he knows four songs", x, y + 18, 26, 240, CR); } { const [x, y] = card("up", CR); line("dogs welcome", x, y - 12, 34, 240, BK); line("people, we'll see", x, y + 17, 27, 240, RD); }
  });

  // ---------------------------------------------------------------- before the map gets indexed: the building, the lot, a driveway off downleaux's side street and one off foul
  const R = (a, z, c, d) => [[a, c], [z, c], [z, d], [a, d]].flatMap(([u, n]) => { const p = at(u, n); return [p.x, p.y]; });
  function build(map) {
    map.buildings.push({ p: R(W, -W, -D, 0), h: H, t: 1, lm: NAME }); map.areas.push({ k: "pad", own: 1, p: R(-32, 19, 0, 40) }, { k: "pad", own: 1, p: R(-32, -W, -D - 2, 0) }, { k: "clear", own: 1, p: R(-34, 21, -D - 5, 42) });
    const road = (...l) => map.roads.push({ c: 7, w: 6, k: 14408406, x: "place", p: l }), X = C.x - 24, west = FLICKS.tap(map, C.y, -2315, 1), south = FLICKS.tap(map, X, -890); if (west !== null) road(west, C.y, -2270, C.y, X, C.y); if (south !== null) road(X, south, X, -915, X, C.y);
  }
  const mine = c => c.i === Math.floor(C.x / 250) && c.j === Math.floor(C.y / 250), bare = s => { const u = C.y - s.y, n = C.x - s.x; return u > -33 && u < 20 && n > -D - 4 && n < 41; };
  function place(c) {
    for (const k of ["autoSpots", "lotSpots"]) if (c[k]) c[k] = c[k].filter(s => !bare(s)); if (!mine(c)) return; c.lotSpots = c.lotSpots || []; STALLS.forEach((u, i) => { if (i % 3 !== 1) c.lotSpots.push({ ...at(u, 35), a: FACE }); });
    const L = c.strings = c.strings || []; let i = L.length; for (let r = 0; r < 4; r++) for (let k = 0; k < 12; k++) { const t = (k + 0.5) / 12; L.push({ ...at(lerp(-29.6, -13.3, t), -9.6 + r * 2.8), z: 3.75 - Math.sin(t * Math.PI) * 0.5, size: 0.1, c: [1, 0.72, 0.34], spill: k % 5 === 2 ? 5 : 0, i: i++ }); } for (let k = 0; k < 16; k++) L.push({ ...at(-29.6 + k * 1.09, DECK.n1 + 0.05), z: DECK.z + 1.12, size: 0.08, c: [1, 0.55, 0.2], spill: 0, i: i++ });
    for (const [u, n, z, l, rgb] of [[-8, 2, 3.2, 10, [2.1, 1.5, 0.7]], [0, 2, 3.2, 10, [2.1, 1.5, 0.7]], [8, 2, 3.2, 10, [2.1, 1.5, 0.7]], [-21, -6, 3.6, 13, [1.6, 1.1, 0.5]], [-21.5, -14.5, 5.6, 9, [1.4, 0.9, 0.5]], [-6, 24, 6, 17, [1.4, 1.2, 0.8]]]) c.lamps.push({ ...at(u, n), z, wall: l, lot: 1, rgb });
  }

  // ---------------------------------------------------------------- what it looks like
  const UP = [0, 1, 0], BK = [0.05, 0.05, 0.055], WD = [0.42, 0.27, 0.16], DW = WD.map(v => v * 0.72), ST = [0.55, 0.57, 0.6], GD = [3.6, 2.2, 0.6], RD = [0.6, 0.09, 0.06], WHT = [0.94, 0.92, 0.86];
  function tools(bucket, box) {
    const kit = bucket("kit"), { P, blob, limb } = CROWBAR.shaper(kit, at, U_, N), B = (u, n, h, w, t, d, col, a = 0, mat = "kit") => { const q = at(u, n); box(q.x, h, q.y, w, t, d, ALONG + a, mat, col); };
    const sign = (k, u, n, h0, w, side = 1, turn = 0, back = bucket) => { const [x, y, cw, ch] = CELL[k], e = 0.8, u0 = (x + e) / 512, u1 = (x + cw - e) / 512, v0 = 1 - (y + ch - e) / 256, v1 = 1 - (y + e) / 256, h = w * ch / cw, V = (i, z, a, b) => { const q = turn ? at(u, n + i * turn * w / 2) : at(u - i * side * w / 2, n); return [q.x, z, q.y, a, b]; }; back("badisons").quad(V(-1, h0, u0, v0), V(1, h0, u1, v0), V(1, h0 + h, u1, v1), V(-1, h0 + h, u0, v1), turn ? [U_[0] * turn, 0, U_[1] * turn] : [N[0] * side, 0, N[1] * side], [1.02, 1.02, 1.02]); };
    return { kit, P, blob, limb, B, sign };
  }
  function shapes({ walls, deck, bump, backs, shopfront, awning, band, bucket, box }) {
    return { [NAME](b, S) {
      const { kit, P, blob, limb, B, sign } = tools(bucket, box), wc = [0.84, 0.6, 0.52], F = S.Es.find(e => e.nx * N[0] + e.ny * N[1] > 0.9), G = S.Es.find(e => e.nx * U_[0] + e.ny * U_[1] < -0.9), l = F.l;
      b.ownSign = 1; b.sells = 1; b.signY = H; S.wall = "brick"; S.wc = wc; S.pm = "brick"; walls(b.p, 0, H, "brick", wc, 3.2, 3, false); deck(b, b.p, H, 0.7, "brick", wc, BK, S.R, { units: 0 }); band(b.p, H - 0.5, H - 0.3, 0.12, BK); for (const E of S.Es) if (E !== F && E !== G) backs(b, S, E, 3, { pier: wc });
      shopfront(b, F, 0.6, l - 0.6, 3, 5, { pier: wc, pm: "brick", bay: 3.2, doors: 1 }); shopfront(b, G, 8, G.l - 0.6, 2.8, 5, { pier: wc, pm: "brick", bay: 3.2, doors: 1 }); awning(F, 0.5, l - 0.5, 3, 1.7, BK, 0);
      // the piece in the middle with the name on it
      B(0, -0.8, H - 0.2, 12, 2.9, 2, BK); B(0, 0.2, H + 2.7, 12.4, 0.14, 0.3, GD); B(0, 0.2, H - 0.3, 12.4, 0.12, 0.3, GD); sign("name", 0, 0.24, H - 0.12, 11);
      sign("hours", 8.6, 1.74, 2.35, 2.6); sign("brunch", -8.6, 1.74, 2.35, 2.6);
      // the clock on the roof. every number's a 5
      { const u = -1, n = -10.3, y = H + 0.75, r = 5.8, K = 40, on = (a, q, h = y + 0.04) => [u + Math.cos(a) * q, h, n - Math.sin(a) * q], disc = (q, h, col) => { for (let k = 0; k < K; k++) kit.tri(P(u, h, n), P(...on(k / K * TAU, q, h)), P(...on((k + 1) / K * TAU, q, h)), UP, col); }; limb([u, H, n], [u, y - 0.01, n], r + 0.45, r + 0.45, BK, K); disc(r + 0.45, y, GD.map(v => v * 0.28)); disc(r, y + 0.02, WHT);
        // up on the clock is north, and that's u. right is east, and that's back from the street
        const bar = (cx, cy, x0, y0, x1, y1, w, col, h = 0.05) => B(u + cy + (y0 + y1) / 2, n - cx - (x0 + x1) / 2, y, Math.abs(y1 - y0) + w, h, Math.abs(x1 - x0) + w, col);
        for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, cx = Math.sin(a) * 4.7, cy = Math.cos(a) * 4.7, s = 0.42; for (const [x0, y0, x1, y1] of [[-s, 1.7 * s, s, 1.7 * s], [-s, 0, -s, 1.7 * s], [-s, 0, s, 0], [s, -1.7 * s, s, 0], [-s, -1.7 * s, s, -1.7 * s]]) bar(cx, cy, x0, y0, x1, y1, 0.2, k % 3 ? BK : RD); }
        for (const [a, q, w] of [[5 / 12 * TAU, 2.5, 0.42], [0, 3.6, 0.28]]) { const c = Math.cos(a), s = Math.sin(a), e = [u + c * q, n - s * q], f = [-s * w / 2, -c * w / 2]; kit.quad(P(u - f[0], y + 0.1, n - f[1]), P(e[0] - f[0], y + 0.1, e[1] - f[1]), P(e[0] + f[0], y + 0.1, e[1] + f[1]), P(u + f[0], y + 0.1, n + f[1]), UP, RD); } limb([u, y, n], [u, y + 0.2, n], 0.4, 0.4, BK, 14); }
    } };
  }
  // every time the block gets built: the patio, and whatever falls over
  function raise(c, { loose, box, bucket, solid }) {
    if (!mine(c)) return; const { kit, P, blob, limb, B, sign } = tools(bucket, box), [a, z, f, g] = PATIO, mid = (a + z) / 2, wide = z - a, { n0, n1, z: h } = DECK, md = (n0 + n1) / 2, deep = n1 - n0;
    // boards down here, boards up there
    for (let i = 0; i < 17; i++) { const n = f + (i + 0.5); B(mid, n, 0, wide, 0.12, 0.95, i % 2 ? WD : WD.map(v => v * 0.88)); }
    B(mid, md, h - 0.25, wide, 0.25, deep, DW); for (let i = 0; i < 8; i++) B(mid, n0 + (i + 0.5) * deep / 8, h, wide, 0.05, deep / 8 - 0.05, i % 2 ? WD : WD.map(v => v * 0.88));
    for (const u of [a + 0.2, mid, z - 0.4]) for (const n of [n0 + 0.2, n1 - 0.2]) { B(u, n, 0, 0.26, h, 0.26, DW); B(u, n, h, 0.18, 2.7, 0.18, DW); } for (const [u0, u1, n] of [[a, z, n1 - 0.06], [a, z, n0 + 0.06]]) for (const y of [0.5, 1]) B((u0 + u1) / 2, n, h + y, u1 - u0, 0.08, 0.08, DW); for (const y of [0.5, 1]) B(a + 0.06, md, h + y, 0.08, 0.08, deep, DW); for (let i = 0; i <= 16; i++) B(a + 0.1 + i * (wide - 0.2) / 16, n1 - 0.06, h, 0.06, 1, 0.06, DW);
    // half a roof upstairs. the front half's open so you can see everybody from above
    B(mid, n0 + 1.7, h + 2.7, wide + 0.6, 0.12, 3.8, [0.16, 0.17, 0.18]); for (let i = 0; i < 9; i++) B(a + i * wide / 8, md + 1.4, h + 2.7, 0.12, 0.16, deep - 2.6, DW);
    // a frame over the front half for the lights and the swings
    for (const u of [a + 0.2, mid, z - 0.4]) B(u, g - 0.2, 0, 0.22, 4, 0.22, DW); for (const n of [g - 0.2, n1 + 0.4]) B(mid, n, 3.95, wide, 0.2, 0.18, DW); for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) { const q = t => [lerp(-29.6, -13.3, t), 3.85 - Math.sin(t * Math.PI) * 0.5, -9.6 + r * 2.8]; limb(q(k / 6), q((k + 1) / 6), 0.016, 0.016, BK, 3); }
    // the bar's under the upstairs. bottles, a counter and stools
    B(mid + 1, n0 + 0.4, 0.12, 11, 2.6, 0.3, [0.2, 0.1, 0.07]); for (const y of [1.2, 1.8]) { B(mid + 1, n0 + 0.7, y, 10, 0.05, 0.35, WD); for (let i = 0; i < 26; i++) limb([mid - 3.8 + i * 0.38, y + 0.05, n0 + 0.7], [mid - 3.8 + i * 0.38, y + 0.36 + i % 3 * 0.04, n0 + 0.7], 0.055, 0.03, [[0.5, 0.26, 0.05], [0.1, 0.34, 0.14], [0.75, 0.75, 0.7], [0.5, 0.06, 0.05]][i % 4], 6); }
    B(mid + 1, -13.2, 0.12, 10, 1, 0.6, [0.3, 0.16, 0.09]); B(mid + 1, -13.1, 1.12, 10.4, 0.08, 0.9, [0.66, 0.44, 0.24]); B(mid + 1, -12.86, 0.95, 10, 0.05, 0.05, GD); for (let i = 0; i < 7; i++) { const u = mid - 3.2 + i * 1.4; limb([u, 0.12, -11.9], [u, 0.85, -11.9], 0.05, 0.05, ST, 6); limb([u, 0.85, -11.9], [u, 0.95, -11.9], 0.22, 0.22, RD, 10); }
    // the stairs up, on the end by the building
    for (let i = 0; i < 10; i++) B(z - 1.5, n1 + 3 - i * 0.3, i * 0.3, 1.5, 0.3, 0.32, WD); for (const e of [-0.75, 0.75]) limb([z - 1.5 + e, 1, n1 + 3], [z - 1.5 + e, h + 1, n1 + 0.1], 0.04, 0.04, DW, 5);
    // tables, both floors
    const table = (u, n, y, col) => { limb([u, y, n], [u, y + 0.74, n], 0.05, 0.05, BK, 6); limb([u, y + 0.74, n], [u, y + 0.8, n], 0.62, 0.62, col, 16); limb([u, y + 0.8, n], [u, y + 0.805, n], 0.62, 0.01, col, 16); for (const [e, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { B(u + e * 0.95, n + d * 0.95, y + 0.42, 0.42, 0.05, 0.42, BK); B(u + e * 1.14, n + d * 1.14, y + 0.47, d ? 0.42 : 0.05, 0.42, d ? 0.05 : 0.42, BK); } for (const [i, j] of [[0.25, 0.1], [-0.2, -0.24]]) limb([u + i, y + 0.8, n + j], [u + i, y + 0.95, n + j], 0.045, 0.05, [0.85, 0.6, 0.2], 7); };
    for (const [u, n, col] of [[-17.2, -3.2, WD], [-21, -3, [0.6, 0.4, 0.22]], [-23.4, -7.6, WD]]) { const q = at(u, n); loose("cafetable", q.x, q.y, ALONG, 0.65, 0.65, 0.95, () => table(u, n, 0.12, col), { keep: 0.9, hard: 0.9, col: WD }); } for (const u of [-27, -22.6, -18.4]) table(u, -12.8, h + 0.05, WD);
    // two swings
    for (const u of [-18.4, -24.4]) { const n = g - 1; for (const e of [-0.85, 0.85]) limb([u + e, 0.6, n], [u + e * 0.9, 3.95, g - 0.3], 0.02, 0.02, BK, 4); B(u, n, 0.52, 1.9, 0.08, 0.6, [0.62, 0.42, 0.24]); B(u, n + 0.32, 0.6, 1.9, 0.5, 0.06, [0.62, 0.42, 0.24]); B(u, n, 0.6, 1.7, 0.1, 0.5, RD); }
    // where the guy plays, a rug and an amp
    B(-27.4, -4, 0.12, 3.6, 0.2, 3.4, BK); B(-27.4, -4, 0.32, 2.6, 0.02, 2.2, RD); B(-28.9, -5.2, 0.32, 0.6, 0.6, 0.45, [0.1, 0.09, 0.09]); limb([-26.95, 0.32, -4], [-26.95, 1.9, -4], 0.014, 0.014, ST, 5); blob(-26.95, 1.94, -4, 0.05, 0.05, 0.07, BK, 8, 6); sign("four", -29.7, g + 0.02, 0.3, 2.6); limb([-29.7 - 1.2, 0, g], [-29.7 - 1.2, 1, g], 0.03, 0.03, BK, 5); limb([-28.5, 0, g], [-28.5, 1, g], 0.03, 0.03, BK, 5);
    // the road sign, so you see it from downleaux
    { const u = 14.5, n = 38, q = at(u, n); loose("bigsign", q.x, q.y, ALONG, 0.4, 2, 7, () => { for (const e of [-1.7, 1.7]) B(u, n + e, 0, 0.24, 5, 0.24, BK); B(u, n, 4.6, 0.5, 2.2, 8, BK); for (const e of [-1, 1]) { sign("name", u + e * 0.27, n, 4.7, 7.8, 1, e); sign("hours", u + e * 0.14, n, 3.55, 3.4, 1, e); } B(u, n, 3.5, 0.24, 1, 3.6, BK); B(u, n, 6.8, 0.56, 0.1, 8.1, GD); }, { keep: 0.6, hard: 5, col: ST, legs: [[0, -1.7, 0.15, 0.15], [0, 1.7, 0.15, 0.15]] }); }
    { const u = -4.6, n = 3, q = at(u, n); loose("aframe", q.x, q.y, ALONG, 0.75, 0.25, 0.6, () => { B(u, n - 0.07, 0.1, 1.6, 0.5, 0.1, BK); sign("up", u, n, 0.14, 1.5); }, { keep: 0.95, hard: 0.5, col: WD }); }
    for (const u of STALLS) { const q = at(u, 37.6); loose("wheelstop", q.x, q.y, ALONG, 0.85, 0.09, 0.14, () => B(u, 37.6, 0.05, 1.7, 0.13, 0.18, [0.7, 0.69, 0.65]), { keep: 0.98, hard: 0.6 }); for (const e of [-1.5, 1.5]) kit.quad(P(u + e + 0.05, 0.075, 32.4), P(u + e - 0.05, 0.075, 32.4), P(u + e - 0.05, 0.075, 37.4), P(u + e + 0.05, 0.075, 37.4), UP, [0.86, 0.84, 0.78]); }
    for (const [u, n] of [[-3, 1], [3, 1], [-12.4, 1], [12.4, 1]]) { const q = at(u, n); loose("planter", q.x, q.y, 0, 0.45, 0.45, 1, () => { limb([u, 0, n], [u, 0.55, n], 0.34, 0.44, BK, 12); for (let i = 0; i < 6; i++) blob(u + Math.cos(i * 2.1) * 0.2, 0.75 + i % 3 * 0.12, n + Math.sin(i * 2.1) * 0.2, 0.26, 0.24, 0.26, [0.12, 0.3 + i % 2 * 0.08, 0.08], 7, 5); }, { keep: 0.9, hard: 0.8, col: BK }); }
  }

  // ---------------------------------------------------------------- him. four songs, four chords each, and then he starts over
  const SONGS = [{ n: "the slow one", bpm: 84, go: [0, 5, 7, 5] }, { n: "the other slow one", bpm: 76, go: [0, -3, 5, 7] }, { n: "the one you know", bpm: 116, go: [0, 7, -3, 5] }, { n: "the slow one, faster", bpm: 108, go: [0, 5, 7, 5] }];
  let S = null, guy = null, crowd = [], shut = 0, nth = 0, left = 0, playing = false, step = 0, nextT = 0, bus = null, wasX = null, wasY = 0; const song = () => SONGS[nth % 4], hz = n => 440 * 2 ** ((n - 69) / 12);
  function mix(T, on) { if (!bus) { const g = T.ac.createGain(), f = T.ac.createBiquadFilter(), p = T.ac.createStereoPanner(); f.type = "lowpass"; g.gain.value = 0; g.connect(f).connect(p).connect(T.fx); bus = { g, f, p }; } const q = T.at(STAGE.x, STAGE.y, 22), t = T.now(), d = dist(car, STAGE); bus.g.gain.setTargetAtTime(on ? q.v * 0.4 * clamp((110 - d) / 50, 0, 1) : 0, t, 0.12); bus.f.frequency.setTargetAtTime(500 + 9000 / (1 + (d / 26) ** 2), t, 0.1); bus.p.pan.setTargetAtTime(q.p * 0.8, t, 0.1); }
  function note(T, s, t, q) {
    const k = s % 8, bar = s >> 3, root = 43 + song().go[bar % 4], minor = song().go[bar % 4] === -3, g = bus.g; if (k === 0 || k === 4) T.tone(g, t, q * 3.4, "triangle", hz(root + (k ? 7 : 0)), hz(root + (k ? 7 : 0)), 0.32, 0.006);
    if (k !== 1 && k !== 4) [12, minor ? 15 : 16, 19, 24].forEach((n, i) => T.tone(g, t + i * (k % 2 ? -0.006 : 0.008) + 0.02, q * 2.2, "triangle", hz(root + n), hz(root + n) * 0.999, k === 2 || k === 6 ? 0.13 : 0.08, 0.004)); if (k === 2 || k === 6) T.burst(g, t, 0.04, "highpass", 3000, 3000, 0.08);
  }
  const FANS = ["dress", "polo", "jeans", "tank", "skirt", "dad", "stripes", "long", "shorts"], SPOTS = [[-19.2, -5.2, 0], [-22.6, -5.2, 0], [-24.6, -5.4, 0], [mid(-3.2), -11.2, 0], [mid(1), -11.2, 0], [-20.4, -11.2, DECK.z + 0.05], [-24.8, -11.2, DECK.z + 0.05], [-29, -11.3, DECK.z + 0.05]];
  function mid(v) { return (PATIO[0] + PATIO[1]) / 2 + v; }
  const late = () => env.hour >= OPEN || env.hour < CLOSE, quiet = () => DEMO.on || STRESS.on || S.state !== "play", take = p => { const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); }, lose = p => { p.gig = p.bend = null; p.party = p.pose = 0; };
  const arms = (p, a, setQ, aim, K) => { if (p.gig) TORNADO.strum(p, a, K, playing, song().bpm / 2); };
  function gather() {
    clear(); const off = Math.floor(Math.random() * FANS.length), q = STAGE; guy = makePerson(q.x, q.y, { who: "long", hp: 40, tall: 1, wide: 1 }); guy.gig = { part: "axe", u: 0 }; guy.bend = arms; people.push(guy); left = 1;
    SPOTS.forEach(([u, n, z], i) => { const w = at(u, n), p = makePerson(w.x, w.y, { who: FANS[(off + i) % FANS.length], hp: 40 }); p.gig = { home: [w.x, w.y], z, fun: rand(0, 4), a: i === 3 || i === 4 ? FACE + Math.PI : null }; p.z = z; people.push(p); crowd.push(p); });
  }
  function clear() { for (const p of [guy, ...crowd]) if (p) { take(p); lose(p); } guy = null; crowd = []; playing = false; }
  function scatter(why) {
    if (!guy) return; const l = [guy, ...crowd]; guy = null; crowd = []; playing = false; shut = 70; for (const p of l) { const high = p.gig && p.gig.z; lose(p); if (p.down) continue; if (high) { take(p); continue; } p.z = 0; NPC.joinWalk(p); if (!p.walk) { take(p); continue; } const a = Math.atan2(1, rand(-0.8, 0.8)); Object.assign(p, { flee: rand(4, 8), fx: Math.cos(a), fy: Math.sin(a) }); if (Math.random() < 0.3) SFX.scream(p); }
    if (why && dist(C, car) < 80) HUD.toast(why, 3.2);
  }
  function scare(x, y, rad) { const q = at(-21, -8); if (guy && Math.hypot(q.x - x, q.y - y) < rad + 9) scatter("he quit halfway through the slow one. everybody else quit too."); }
  const ATE = ["chicken with gravy on it. there were potatoes. you're not walking right.", "you had the wings and somebody else's wings. you feel fast.", "brunch. it's not even morning. nobody can hurt you. much.", "that's a good burger. the name's still the name."];
  hooks.ready.push(() => { S = GAME.S; GAME.places.push({ kind: "food", n: NAME, x: CURB.x, y: CURB.y, z: 0, r: 6, go: (p, t) => S.stars ? "they saw the lights. lose 'em first." : PERKS.eat(p, t), what: "the gravy", said: ATE }); });
  hooks.step.push(dt => {
    if (!S) return; if (shut > 0) shut -= dt; if (quiet()) { if (guy) clear(); return; } const d = dist(C, car), jump = wasX === null || Math.hypot(car.x - wasX, car.y - wasY) > 60, on = late() && (env.rain || 0) < 0.7; wasX = car.x; wasY = car.y;
    if (guy ? d > 220 || !on && d > 90 : false) clear(); else if (!guy && d < 200 && shut <= 0 && on && (jump || d > 80)) gather(); if (!guy) return; if (guy.down) return scatter("you hit the guitar guy. he only knew four songs.");
    Object.assign(guy, { x: STAGE.x, y: STAGE.y, z: 0, a: Math.PI * 0.12, vx: 0, vy: 0, amp: 0 });
    for (const p of crowd) { if (p.down) return scatter("the patio's closed."); const g = p.gig, [x, y] = g.home; Object.assign(p, { x, y, z: g.z, vx: 0, vy: 0, amp: 0 }); p.a = g.a ?? Math.atan2(STAGE.x - x, y - STAGE.y); if ((g.fun -= dt) < 0) { g.fun = rand(3, 8); g.how = Math.random(); } p.party = playing && g.how < 0.3 ? 1 : 0; }
    if ((left -= dt) < 0) { playing = !playing; if (playing) { step = 0; nextT = 0; left = 34; if (d < 45 && !S.stars && !MISSIONS.cur) HUD.toast(`he's playing ${song().n}.`, 3); } else { left = 6; nth++; if (d < 60) SFX.cheer(STAGE.x, STAGE.y, 0.4); } }
    if (car !== player && Math.hypot(car.vx, car.vy) > 5) { const u = C.y - car.y, n = C.x - car.x; if (u > -32 && u < -W && n > -D - 3 && n < 1) scatter("you drove through the patio. they'd just put in the swings."); }
  });
  let axe = null;
  hooks.frame.push(() => {
    if (!S) return; const T = SFX.kit, live = guy && playing && !quiet(); if (T && (live || bus)) mix(T, live); if (T && live) { const q = 60 / song().bpm / 2, n = T.now(); if (nextT < n - 0.3) nextT = n + 0.05; while (nextT < n + 0.18) { if (dist(STAGE, car) < 115) note(T, step, nextT, q); step++; nextT += q; } }
    if (!guy) { if (axe && axe.count) { axe.count = 0; R3.done(axe); } return; } if (!axe) axe = R3.inst(TORNADO.axe.geometry, TORNADO.axe.material, 1, []); axe.count = guy.down ? 0 : 1; if (axe.count) R3.place(axe, 0, guy.x, guy.y, footing(guy.x, guy.y, 0, 0), guy.a, 0, 0, FOLK.hips(guy) * 1.058); R3.done(axe);
  });
  return { NAME, C, CURB, STAGE, SONGS, DECK, at, bare, build, place, raise, shapes, sheet, scare, scatter, get guy() { return guy; }, get crowd() { return crowd; }, get playing() { return playing; }, get now() { return song().n; } };
})();
