// dr. lockedup, on the other end of the strip dudd's is in. it was a walk in clinic. now it's closed, and the doctor's the one who can't walk out.
// every joke's on him, none of them are on a patient. keep it that way. the map part is tools/lockedup.py.
"use strict";
const LOCKEDUP = (() => {
  const NAME = "dr. lockedup", F = f => `800 ${f}px "Barlow Condensed", "Arial Narrow", sans-serif`, ORANGE = "#e8661a", NAVY = "#1c2f4a", WHITE = "#f4f3ec", INK = "#17181c", YEL = "#f2c51f", RED = "#b3221c";
  // every sign, three squares of 512 by 256 side by side: [which one, left, top, wide, tall]
  const CELL = { name: [0, 0, 0, 512, 104], docin: [0, 0, 104, 300, 152], closed: [0, 300, 104, 212, 152], wall: [1, 0, 0, 512, 72], notice: [1, 0, 72, 160, 184], license: [1, 160, 72, 176, 120], number: [1, 336, 72, 176, 92], hours: [1, 336, 164, 176, 92], visit: [1, 160, 192, 176, 64], wing: [2, 0, 0, 512, 56], cell: [2, 0, 56, 200, 200], gate: [2, 200, 56, 312, 64], second: [2, 200, 120, 312, 136] };
  // a phone has no room left for another picture. these three have a spot in the big picture of tall signs (world.js) that nothing was using, because their tall signs are their own. so on a phone it goes there
  const SPARE = [NAME, "dudd's liquor", "book 'em stan"], small = matchMedia("(pointer: coarse)").matches, MAT = small ? "sign2" : "lockedup", home = [null, null, null];
  const line = (g, t, x, y, f, max, col) => { g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, x, y); };
  // jail bars, round ones, with a shadow behind them
  function bars(g, x, y, w, h, n, r) { for (let i = 0; i < n; i++) { const X = x + (i + 0.5) * w / n; g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(X + r * 0.4, y, r * 1.6, h); const d = g.createLinearGradient(X - r, 0, X + r, 0); d.addColorStop(0, "#3c4046"); d.addColorStop(0.35, "#b9bfc6"); d.addColorStop(1, "#33363b"); g.fillStyle = d; g.fillRect(X - r, y, r * 2, h); } }
  const ART = {
    name: [WHITE, (g, w, h) => { g.fillStyle = ORANGE; g.fillRect(0, h - 12, w, 12); line(g, "DR. LOCKEDUP", w / 2, h / 2 - 1, 96, w - 30, NAVY); }],
    docin: [NAVY, (g, w, h) => { line(g, "the doctor", w / 2, 46, 58, w - 64, WHITE); line(g, "is in", w / 2, 108, 74, w - 40, YEL); bars(g, 0, 0, w, h, 6, 3.5); }],
    closed: [YEL, (g, w, h) => { line(g, "closed.", w / 2, 50, 70, w - 24, INK); line(g, "he knows why.", w / 2, 110, 50, w - 24, INK); }],
    wall: [WHITE, (g, w, h) => { line(g, "DR. LOCKEDUP", w / 2 + 2, h / 2 + 5, 68, w - 30, "rgba(20,30,50,.35)"); line(g, "DR. LOCKEDUP", w / 2, h / 2 + 3, 68, w - 30, ORANGE); }],
    notice: ["#fbfaf4", (g, w, h) => { g.fillStyle = RED; g.fillRect(0, 0, w, 46); line(g, "NOTICE", w / 2, 25, 42, w - 20, "#fff"); for (const [t, y] of [["see a doctor.", 78], ["any other", 118], ["doctor.", 152]]) line(g, t, w / 2, y, 36, w - 18, INK); }],
    license: ["#6a4526", (g, w, h) => { g.fillStyle = "#f3ead0"; g.fillRect(8, 8, w - 16, h - 16); line(g, "medical license", w / 2, 27, 23, w - 34, INK); g.fillStyle = "#8d8468"; for (const y of [44, 54, 64, 74, 84]) g.fillRect(28, y, w - 56 - (y % 4) * 9, 2.5); g.save(); g.translate(w / 2, h / 2 + 8); g.rotate(-0.2); g.strokeStyle = RED; g.lineWidth = 4; g.strokeRect(-68, -20, 136, 40); line(g, "REVOKED", 0, 2, 40, 122, RED); g.restore(); }],
    number: [INK, (g, w, h) => { line(g, "now serving", w / 2, 24, 32, w - 24, WHITE); line(g, "TIME", w / 2, 64, 58, w - 24, "#ff4a2e"); }],
    hours: [NAVY, (g, w, h) => { line(g, "doctor's hours:", w / 2, 27, 32, w - 20, WHITE); line(g, "all of them", w / 2, 64, 42, w - 20, YEL); }],
    visit: [RED, (g, w, h) => line(g, "bail: denied", w / 2, h / 2 + 2, 42, w - 20, "#fff")],
    wing: ["#8f9288", (g, w, h) => line(g, "DOCTOR'S WING. POPULATION: 1", w / 2, h / 2 + 2, 44, w - 24, "#23262a")],
    // the bunk, the jumpsuit on a hook, and his old stethoscope hung up next to it
    cell: ["#15171a", (g, w, h) => {
      const d = g.createRadialGradient(w * 0.5, 20, 8, w * 0.5, 40, 170); d.addColorStop(0, "#8b8468"); d.addColorStop(1, "#191b1e"); g.fillStyle = d; g.fillRect(8, 8, w - 16, h - 16); g.fillStyle = "#3a3f45"; g.fillRect(8, 150, w - 16, 8); g.fillStyle = "#c9c5b4"; g.fillRect(8, 134, w - 16, 16); g.fillStyle = "#e6e3d6"; g.fillRect(14, 122, 40, 14);
      g.fillStyle = ORANGE; g.beginPath(); for (const [x, y] of [[84, 44], [94, 40], [106, 40], [116, 44], [134, 84], [122, 90], [114, 72], [114, 128], [102, 128], [100, 104], [98, 128], [86, 128], [86, 72], [78, 90], [66, 84]]) g.lineTo(x, y); g.fill(); g.strokeStyle = "#dfe3e6"; g.lineWidth = 4; g.beginPath(); g.moveTo(148, 40); g.quadraticCurveTo(146, 84, 158, 86); g.quadraticCurveTo(172, 84, 168, 40); g.moveTo(158, 86); g.lineTo(158, 112); g.stroke(); g.beginPath(); g.arc(158, 116, 7, 0, 7); g.fillStyle = "#dfe3e6"; g.fill();
      g.strokeStyle = "#4b4f55"; g.lineWidth = 16; g.strokeRect(4, 4, w - 8, h - 8);
    }],
    gate: [WHITE, (g, w, h) => { g.fillStyle = ORANGE; for (let x = -40; x < w + 40; x += 52) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 26, h); g.lineTo(x + 58, 0); g.lineTo(x + 32, 0); g.fill(); } g.fillStyle = WHITE; g.fillRect(20, 12, w - 40, h - 24); line(g, "office closed", w / 2, h / 2 + 2, 40, w - 56, INK); }],
    second: [YEL, (g, w, h) => { line(g, "second opinion:", w / 2, 40, 54, w - 24, INK); line(g, "guilty", w / 2, 96, 78, w - 24, RED); }],
  };
  // one of the three squares, drawn at x, y. k is how many pixels to a unit
  function panel(g, n, x, y, k) { g.save(); g.translate(x, y); g.scale(k, k); g.beginPath(); g.rect(0, 0, 512, 256); g.clip(); g.fillStyle = INK; g.fillRect(0, 0, 512, 256); g.textAlign = "center"; g.textBaseline = "middle"; for (const c in CELL) { const [p, X, Y, w, h] = CELL[c]; if (p !== n) continue; g.save(); g.beginPath(); g.rect(X, Y, w, h); g.clip(); g.translate(X, Y); g.fillStyle = ART[c][0]; g.fillRect(0, 0, w, h); ART[c][1](g, w, h); g.restore(); } g.restore(); }
  const sheet = () => TEX.canvas(3072, 512, g => { for (let n = 0; n < 3; n++) { panel(g, n, n * 1024, 0, 2); home[n] = [n / 3, 0, 1 / 1536, 1 / 256]; } });      // a computer gets its own, twice as sharp
  // world.js calls this for every spot in the picture of tall signs. says yes if it used it
  function spare(g, nm, x, y, w, W) { const n = small ? SPARE.indexOf(nm) : -1; if (n < 0) return false; panel(g, n, x, y, w / 512); home[n] = [x / W, y / W, w / 512 / W, w / 512 / W]; return true; }
  const uv = c => { const [n, x, y, w, h] = CELL[c], [X, Y, a, b] = home[n], e = 0.6; return [X + (x + e) * a, 1 - Y - (y + h - e) * b, X + (x + w - e) * a, 1 - Y - (y + e) * b]; }, tallness = c => CELL[c][4] / CELL[c][3];

  // out by the road: the name, then two that got bolted on after
  function tall(q, { box, bucket }) {
    const a = Math.atan2(q.ux, -q.uy), DK = [0.2, 0.21, 0.23], bx = (e, y, w, h, l, c, m = "metal") => box(q.x - q.uy * e, y, q.y + q.ux * e, w, h, l, a, m, c);
    const face = (k, e, y, w, T) => { const h = w * tallness(k), [u0, v0, u1, v1] = uv(k); bx(e, y - 0.07, w + 0.14, h + 0.14, T * 2, DK); for (const s of [1, -1]) { const nx = q.ux * s, nz = q.uy * s, cx = q.x - q.uy * e, cz = q.y + q.ux * e, P = (i, Y, u, v) => [cx + nz * i * w / 2 + nx * (T + 0.03), Y, cz - nx * i * w / 2 + nz * (T + 0.03), u, v]; bucket(MAT).quad(P(-1, y, u0, v0), P(1, y, u1, v0), P(1, y + h, u1, v1), P(-1, y + h, u0, v1), [nx, 0, nz], [0.95, 0.95, 0.95]); } return y + h; };
    for (const e of [-1.5, 1.5]) bx(e, 0, 0.26, 10.6, 0.26, [0.62, 0.64, 0.66]); bx(0, 0, 4.2, 0.3, 1.1, [0.8, 0.78, 0.74], "concrete");
    let y = face("closed", 0, 3.7, 3.3, 0.2); y = face("docin", 0, y + 0.2, 5, 0.3); face("name", 0, y + 0.22, 7.4, 0.42);
  }

  // out front: grass islands with a curb, [x0, y0, x1, y1], and the old timey lamp posts. the lot has holes cut in it for these (tools/lockedup.py)
  const ISLANDS = [[-2488, 398, -2483, 404.6], [-2472, 398, -2466, 404.6], [-2455, 397, -2446, 404.6]], LANTERNS = [[-2485.5, 399.4], [-2469, 399.4], [-2453.6, 403.4], [-2445, 388.6]], TREES = [[-2485.5, 402.4, 0.56], [-2469.2, 402.4, 0.62], [-2442.4, 393, 0.55]];
  // arcade, base and side come from dudds.js. it's the same strip, so it's the same walk and the same brick
  function build(T) {
    const { loose, bump, bucket, kit, plain, deck, backs, box, beam, at, pt, tube, arcade, base, side, dk, flat, CELL: K } = T, wt = [1.16, 1.14, 1.08], br = [1.4, 1.22, 1.12], steel = [0.5, 0.53, 0.57], dark = [0.16, 0.17, 0.19], gray = [0.78, 0.8, 0.8], D = 2.8, TOP = 7;
    function sign(E, k, u, y0, w, d) { const h = w * tallness(k), [u0, v0, u1, v1] = uv(k), P = (i, j, a, b) => { const q = at(E, u - i * w / 2, d); return [q[0], y0 + j * h, q[1], a, b]; }; bucket(MAT).quad(P(-1, 0, u0, v0), P(1, 0, u1, v0), P(1, 1, u1, v1), P(-1, 1, u0, v1), [E.nx, 0, E.ny], [0.86, 0.86, 0.86]); }
    function cage(E, u0, u1, y0, y1, d, gap = 0.2) { const n = Math.round((u1 - u0) / gap); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; bump(E, u - 0.025, u + 0.025, y0, y1, d, d + 0.05, steel); } for (const y of [y0, (y0 + y1) / 2, y1 - 0.07]) bump(E, u0 - 0.05, u1 + 0.05, y, y + 0.07, d - 0.01, d + 0.07, dark); }
    // razor wire. a loop every half a meter (every meter on a phone), leaning one way and then the other. ribbon, so it shows from the street and from straight above
    function wire(E, u0, u1, d, y) { const R = 0.36, n = Math.round((u1 - u0) / (small ? 1 : 0.5)), S = small ? 6 : 7, b = bucket("kit2"); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n, s = i % 2 ? 0.3 : -0.3, P = (j, w) => { const a = j / S * Math.PI * 2; return [...pt(E, u + Math.cos(a) * s + w, d + Math.cos(a) * R, y + R + Math.sin(a) * R), ...plain]; }; for (let j = 0; j < S; j++) { const q = [P(j, -0.03), P(j, 0.03), P(j + 1, 0.03), P(j + 1, -0.03)], m = (j + 0.5) / S * Math.PI * 2, N = [E.nx * Math.cos(m), Math.sin(m), E.ny * Math.cos(m)]; b.quad(...q, N, [1, 1.04, 1.1]); b.quad(q[3], q[2], q[1], q[0], N.map(v => -v), [0.7, 0.73, 0.78]); } } for (let u = u0; u <= u1; u += 4) bump(E, u - 0.04, u + 0.04, y - 0.1, y + 0.8, d - 0.04, d + 0.04, dark); }
    // the tower. nobody's in it. he isn't going anywhere
    function tower(E, u, d, y) {
      const w = 1.5, p = (i, j, h) => pt(E, u + i * w, d + j * w, h), C = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let k = 0; k < 4; k++) { const [i, j] = C[k], [m, n] = C[(k + 1) % 4]; beam(p(i, j, y), p(i * 0.8, j * 0.8, y + 5), 0.2, steel); beam(p(i * 0.97, j * 0.97, y + 0.4), p(m * 0.84, n * 0.84, y + 4), 0.1, steel); }
      const blk = (r, y0, y1, c, m = "kit") => { const [x, z] = at(E, u, d); box(x, y0, z, r * 2, y1 - y0, r * 2, E.a, m, c); }; blk(1.9, y + 5, y + 5.2, dark); blk(1.45, y + 5.2, y + 6.1, gray); blk(1.36, y + 6.1, y + 7, [0.05, 0.08, 0.1]); for (const [i, j] of C) { const [x, z] = at(E, u + i * 1.38, d + j * 1.38); box(x, y + 6.1, z, 0.16, 0.9, 0.16, E.a, "kit", gray); } blk(1.9, y + 7, y + 7.15, [0.9, 0.4, 0.1]);
      const top = pt(E, u, d, y + 8.1), b = bucket("kit"), q = v => [...v, ...plain]; for (let k = 0; k < 4; k++) { const [i, j] = C[k], [m, n] = C[(k + 1) % 4], e = (a, c) => pt(E, u + a * 1.9, d + c * 1.9, y + 7.15), N = [E.ux * (i + m) * 0.23 + E.nx * (j + n) * 0.23, 0.88, E.uy * (i + m) * 0.23 + E.ny * (j + n) * 0.23]; b.tri(q(e(i, j)), q(e(m, n)), q(top), N, [0.85, 0.36, 0.08]); b.tri(q(e(m, n)), q(e(i, j)), q(top), N, [0.85, 0.36, 0.08]); }
      for (const y1 of [5.7, 6.2]) for (const s of [-1, 1]) { beam(p(-1.25, s * 1.25, y + y1), p(1.25, s * 1.25, y + y1), 0.06, steel); beam(p(s * 1.25, -1.25, y + y1), p(s * 1.25, 1.25, y + y1), 0.06, steel); }
      bump(E, u - 0.32, u + 0.32, y + 6.25, y + 6.85, d + 1.9, d + 2.3, dark); bump(E, u - 0.26, u + 0.26, y + 6.31, y + 6.79, d + 2.3, d + 2.34, [6, 5.6, 4.4]);      // the light
    }
    // a padlock the size of a truck, flat on the roof, and the chain that goes with it. it's how you find the place from straight above
    function padlock(E, u, d, y) {
      const Y = y + 0.05, brass = [1, 0.68, 0.14]; { const [x, z] = at(E, u, d); box(x, Y, z, 5.4, 1.2, 4.4, E.a, "kit", brass); box(x, Y + 1.2, z, 4.7, 0.1, 3.7, E.a, "kit", [1.15, 0.82, 0.22]); } { const [x, z] = at(E, u, d - 0.3); tube(x, z, 0.62, Y + 1.3, Y + 1.36, dark, "kit", 0.62, 14, 0); const [m, n] = at(E, u, d + 0.6); box(m, Y + 1.3, n, 0.5, 0.06, 1.5, E.a, "kit", dark); }
      const S = [[-1.7, -2.1], [-1.7, -3.6]]; for (let i = 1; i <= 10; i++) { const a = Math.PI - i / 10 * Math.PI; S.push([Math.cos(a) * 1.7, -3.6 - Math.sin(a) * 1.7]); } S.push([1.7, -2.1]); for (let i = 0; i + 1 < S.length; i++) beam(pt(E, u + S[i][0], d + S[i][1], Y + 0.6), pt(E, u + S[i + 1][0], d + S[i + 1][1], Y + 0.6), 0.62, [0.86, 0.9, 0.95]);
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const c = 2.1 + i * 0.95, f = i % 2, R = []; for (let j = 0; j < 8; j++) { const a = j / 8 * Math.PI * 2; R.push(pt(E, u + s * (c + Math.cos(a) * 0.66), d - 4.4 + (f ? 0 : Math.sin(a) * 0.36), Y + 0.45 + (f ? Math.sin(a) * 0.36 : 0))); } for (let j = 0; j < 8; j++) beam(R[j], R[(j + 1) % 8], 0.19, [0.7, 0.73, 0.78]); }
    }
    return {
      [NAME](b, S) {
        const long = l => l.sort((x, y) => y.l - x.l)[0], M = long(side(S, 0, 1)), Ea = long(side(S, 1, 0)), l = M.l, L = Ea.l; base(b, S); deck(b, b.p, b.h, 0.3, "brick", br, dk, S.R, { units: 2 }); arcade([[Ea, L - 9, L], [M, 0, l]]); b.signMax = 0.01; b.signY = TOP + 0.4; b.proud = [];
        for (const [x0, y0, x1, y1] of ISLANDS) { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = x1 - x0, h = y1 - y0; for (const [x, y, a, c] of [[cx, y0 + 0.1, w, 0.2], [cx, y1 - 0.1, w, 0.2], [x0 + 0.1, cy, 0.2, h - 0.4], [x1 - 0.1, cy, 0.2, h - 0.4]]) box(x, 0, y, a, 0.15, c, 0, "concrete", [0.95, 0.92, 0.86]); flat([x0 + 0.2, y0 + 0.2, x1 - 0.2, y0 + 0.2, x1 - 0.2, y1 - 0.2, x0 + 0.2, y1 - 0.2], [], 0.12, "lawn", [0.8, 1, 0.62]); }
        for (const [x, z] of LANTERNS) loose("lantern", x, z, 0, 0.3, 0.3, 5.4, () => {
          const P = [0.11, 0.14, 0.15], g = [0.24, 0.28, 0.3]; box(x, 0, z, 0.56, 0.95, 0.56, 0, "kit", g); box(x, 0.95, z, 0.42, 0.1, 0.42, 0, "kit", g); box(x, 1.05, z, 0.13, 3.3, 0.13, 0, "kit", P); box(x, 4.25, z, 1.15, 0.08, 0.08, 0, "kit", P);
          for (const s of [-1, 1]) { const X = x + s * 0.55; box(X, 4.05, z, 0.1, 0.5, 0.1, 0, "kit", P); tube(X, z, 0.13, 4.55, 4.98, [2.6, 2.3, 1.7], "kit", 0.25, 4, 0); tube(X, z, 0.33, 4.98, 5.25, P, "kit", 0.05, 4, 0); box(X, 5.25, z, 0.05, 0.14, 0.05, 0, "kit", P); }
        }, { keep: 0.72, hard: 2.5, col: [0.15, 0.18, 0.19] });
        // the front. three windows and a door, one between every two posts, and nobody's getting in any of them
        const U = i => (l + 2) / 5 * (i + 1.5) - 2.4, DOOR = 1; for (const i of [0, 2, 3]) { sign(M, "cell", U(i), 0.55, 2.2, 0.05); bump(M, U(i) - 1.2, U(i) + 1.2, 0.42, 0.55, 0, 0.16, wt); cage(M, U(i) - 1.08, U(i) + 1.08, 0.55, 2.75, 0.12); }
        kit(M, U(DOOR) - 1.05, U(DOOR) + 1.05, 0.04, 2.5, 0.06, K.shopdoor, [0.55, 0.56, 0.6]); cage(M, U(DOOR) - 1.05, U(DOOR) + 1.05, 0.06, 2.55, 0.14, 0.26); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const t = i / 6 * 2 - 1, t2 = (i + 1) / 6 * 2 - 1; beam(pt(M, U(DOOR) + t * 0.95, 0.27, 1.25 + t * s * 0.4), pt(M, U(DOOR) + t2 * 0.95, 0.27, 1.25 + t2 * s * 0.4), i % 2 ? 0.09 : 0.055, [0.75, 0.78, 0.82]); } bump(M, U(DOOR) - 0.17, U(DOOR) + 0.17, 0.98, 1.3, 0.25, 0.4, [1, 0.68, 0.14]);
        sign(M, "notice", U(DOOR) + 1.62, 0.95, 0.9, 0.05); sign(M, "license", U(DOOR) - 1.66, 1.3, 1.05, 0.05); sign(M, "number", U(2), 2.02, 1.2, 0.22); sign(M, "hours", U(0), 2.02, 1.2, 0.22); sign(M, "visit", U(DOOR), 2.62, 1.3, 0.07); M.res.push([0, l]);
        { const u = U(DOOR), W = 8.4, H = W * tallness("wall"); bump(M, u - W / 2 - 0.1, u + W / 2 + 0.1, 3.1, 3.2 + H, D - 0.1, D + 0.28, wt); sign(M, "wall", u, 3.15, W, D + 0.3); }
        // the wing. a cell window every few meters, all the way back
        const m = Math.floor((L - 11) / 4.4); for (let i = 0; i < m; i++) { const u = 2.2 + (i + 0.5) * (L - 11.5) / m; bump(Ea, u - 0.85, u + 0.85, 2.2, 3.7, 0, 0.14, gray); sign(Ea, "cell", u, 2.32, 1.26, 0.16); cage(Ea, u - 0.63, u + 0.63, 2.32, 3.58, 0.2, 0.16); } bump(Ea, 0.2, L - 9.2, 0, 1.1, 0, 0.06, [0.56, 0.58, 0.55]); Ea.res.push([0, L]);
        { const W = 11, u = L - 17, H = W * tallness("wing"); bump(Ea, u - W / 2 - 0.1, u + W / 2 + 0.1, 4, 4.2 + H, 0, 0.16, gray); sign(Ea, "wing", u, 4.1, W, 0.18); }
        for (const E of S.Es) if (E !== M && E !== Ea && !E.blind) backs(b, S, E, 3, { pier: br });
        wire(Ea, 0.3, L - 9.4, -0.15, b.h + 0.35); wire(Ea, L - 8.6, L - 0.2, 0.05, TOP); wire(M, 0.2, l - 0.4, 0.05, TOP); tower(M, 3, -4.6, b.h); padlock(M, l * 0.6, -9, b.h);
        // out front, and yours to run over
        for (const [u, a] of [[U(DOOR) - 1.6, 0], [U(3), 1]]) { const d = D + 1.7 + a * 0.3, [x, z] = at(M, u, d); loose("barricade", x, z, M.a, 1.2, 0.3, 1.15, () => { for (const s of [-1, 1]) { beam(pt(M, u + s, d - 0.28, 0.02), pt(M, u + s, d, 1.1), 0.08, wt); beam(pt(M, u + s, d + 0.28, 0.02), pt(M, u + s, d, 1.1), 0.08, wt); } bump(M, u - 1.2, u + 1.2, 0.58, 1.1, d + 0.02, d + 0.07, wt); sign(M, "gate", u, 0.6, 2.36, d + 0.09); }, { keep: 0.95, hard: 0.6, col: [0.95, 0.5, 0.15] }); }
        { const u = l - 3.4, d = 1.2, [x, z] = at(M, u, d); loose("ballchain", x, z, M.a, 0.42, 0.42, 0.85, () => { const r = 0.42, P = (i, j) => { const a = i / 8 * Math.PI, c = j / 12 * Math.PI * 2; return [Math.sin(a) * Math.cos(c), Math.cos(a), Math.sin(a) * Math.sin(c)]; }, V = p => [x + p[0] * r, 0.08 + r + p[1] * r, z + p[2] * r, ...plain], k = bucket("kit"); for (let i = 0; i < 8; i++) for (let j = 0; j < 12; j++) k.quad(V(P(i, j)), V(P(i, j + 1)), V(P(i + 1, j + 1)), V(P(i + 1, j)), P(i + 0.5, j + 0.5), dark); for (let i = 0; i < 7; i++) beam(pt(M, u - 0.4 - i * 0.16, d + Math.sin(i) * 0.08, 0.13), pt(M, u - 0.55 - i * 0.16, d + Math.sin(i + 1) * 0.08, 0.13), i % 2 ? 0.09 : 0.05, steel); }, { keep: 0.7, hard: 3, col: [0.2, 0.2, 0.22] }); }
        { const u = 2.2, d = D + 1.3, [x, z] = at(M, u, d); loose("aframe", x, z, M.a, 0.75, 0.3, 0.75, () => { for (const s of [-1, 1]) bump(M, u + s * 0.72 - 0.04, u + s * 0.72 + 0.04, 0, 0.75, d - 0.25, d + 0.1, dark); bump(M, u - 0.72, u + 0.72, 0.08, 0.76, d + 0.02, d + 0.07, dark); sign(M, "second", u, 0.1, 1.42, d + 0.09); }, { keep: 0.95, hard: 0.5, col: [0.95, 0.8, 0.15] }); }
      },
    };
  }
  function place(c) {
    const mine = x => Math.floor(x / 250) === c.i && c.j === 1; for (const [x, y] of LANTERNS) if (mine(x)) for (const s of [-1, 1]) c.lamps.push({ x: x + s * 0.55, y, z: 4.7, wall: 13, lot: 1, rgb: [1.5, 1.25, 0.8] });
    for (const [x, y, s] of TREES) if (mine(x)) c.trees.push({ k: "pear", x, y, a: x, s, col: [0.2, 0.3, 0.1] });
    if (c.i === -10 && c.j === 1) for (const [x, y] of [[-2462, 386.2], [-2452, 386.2]]) c.lamps.push({ x, y, z: 2.9, wall: 9, lot: 1, rgb: [1.7, 1.7, 1.6] });
  }
  return { NAME, MAT, small, sheet, spare, tall, build, place };
})();
