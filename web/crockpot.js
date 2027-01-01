// the block of crockpot street between pearl clutcher and mainge, the way it was when it was all bars: brick street, a lit up arch on both ends, five old buildings and a band outside.
// no cars. you can drive through it anyway, everybody just leaves. 7 at night till 2 it's going, and a wristband gets you in all eight doors.
// the street and the buildings are where the real ones are. the names, the bands and everybody in it are made up. it was a rough part of town a long time before the bars, and that's not a joke we make.
"use strict";
const CROCKPOT = (() => {
  // u runs down the middle of the street from pearl clutcher to mainge, n is out toward the buildings
  const NAME = "crockpot street", A = { x: 265.5, y: 221.6 }, U_ = [0.7474, -0.6643], N = [-0.6643, -0.7474], ENDS = [9.6, 101.6], EDGE = 11, OPEN = 19, CLOSE = 2;
  const at = (u, n) => ({ x: A.x + U_[0] * u + N[0] * n, y: A.y + U_[1] * u + N[1] * n }), rel = p => { const x = p.x - A.x, y = p.y - A.y; return [x * U_[0] + y * U_[1], x * N[0] + y * N[1]]; };
  const IN = Math.atan2(-N[0], N[1]), OUT = Math.atan2(N[0], -N[1]), ALONG = Math.atan2(U_[1], U_[0]), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), MID = at(56, 0);
  const STAGE = { u: 59, n: -8.6, w: 9, d: 4.6, h: 0.9 }, SHOW = at(STAGE.u, STAGE.n), PORCH = 3.7;

  // the five buildings, from pearl clutcher on up. the numbers are how far along the street each one starts and stops, how tall, and the brick
  const ROW = [
    { a: 14.9, b: 30.7, h: 9.8, wc: [1.2, 0.92, 0.8], trim: [1.1, 1.04, 0.92] }, { a: 30.7, b: 40.9, h: 8.6, wc: [0.98, 0.76, 0.7], trim: [0.2, 0.32, 0.27] }, { a: 40.9, b: 50.4, h: 7.6, wc: [1.22, 1.1, 0.9], trim: [0.5, 0.14, 0.1] },
    { a: 50.4, b: 69.1, h: 10.8, wc: [0.86, 0.68, 0.62], trim: [0.92, 0.86, 0.72] }, { a: 69.1, b: 88.1, h: 14, wc: [1.3, 1.08, 0.94], trim: [0.95, 0.93, 0.88] },
  ];
  // eight doors. say is what you get, one a night each
  const DOORS = [
    { n: "well, done", u: 19.6, i: 0, bg: "#1b1512", ink: "#f0b13c", sub: "steaks. no refunds", neon: [6, 3.6, 0.9], say: "you asked for medium. read the sign." },
    { n: "one star review", u: 27, i: 0, bg: "#12243f", ink: "#ffffff", sub: "upstairs. it's sticky", neon: [0.6, 2.2, 6], say: "\"floor kept my shoe.\" that's framed by the door." },
    { n: "busted flat", u: 35.8, i: 1, bg: "#14402c", ink: "#f4e8c8", sub: "a pub, and a tire", neon: [0.8, 6, 2.6], say: "they patched your tire and your feelings." },
    { n: "loco motives", u: 45.6, i: 2, bg: "#7d1d14", ink: "#fff0cf", sub: "deli. the train's late", neon: [6, 0.5, 0.3], kid: 1, say: "the train brought you half a sandwich. it's always half." },
    { n: "anyone's", u: 55.2, i: 3, bg: "#221433", ink: "#ff8fd0", sub: "live music, any of it", neon: [6, 0.7, 2.6], say: "the opener's on. so's the opener's opener." },
    { n: "the hairball", u: 64.6, i: 3, bg: "#0d0d10", ink: "#ff9a2e", sub: "lounge. bring a towel", neon: [7, 2.2, 0.3], say: "a cat runs the place. he looked at you and left." },
    { n: "two left boots", u: 74, i: 4, bg: "#3a2010", ink: "#ffd98a", sub: "dance hall. sorry in advance", neon: [6, 3.6, 0.9], say: "you two stepped. it was more like four." },
    { n: "the big queso", u: 83.6, i: 4, bg: "#e8a81c", ink: "#5a140c", sub: "it's mostly chips", neon: [6, 0.4, 0.2], kid: 1, say: "the queso was free. the chips were $9. you won." },
  ], FRONT = 11.1, HIT = 1.7;

  // ---------------------------------------------------------------- everything with words on it. one picture, 1024 by 512
  const CELL = { arch: [0, 0, 1024, 96], band: [0, 416, 256, 96], nocars: [256, 416, 256, 96], late: [512, 416, 256, 96], lost: [768, 416, 256, 96] }; DOORS.forEach((d, i) => { CELL[i] = [i % 2 * 512, 96 + (i >> 1) * 80, 512, 80]; });
  const sheet = () => TEX.canvas(1024, 512, g => {
    g.textAlign = "center"; g.textBaseline = "middle"; const F = k => `800 ${k}px "Barlow Condensed", "Arial Narrow", sans-serif`, line = (t, x, y, f, max, col) => { g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, x, y); }, card = (k, bg) => { const [x, y, w, h] = CELL[k]; g.fillStyle = bg; g.fillRect(x, y, w, h); return [x + w / 2, y + h / 2]; };
    card("arch", "#16261f"); line("CROCKPOT STREET", 512, 42, 92, 880, "#ffe2a0"); line("low and slow", 512, 83, 24, 400, "#f4f0e2");
    DOORS.forEach((d, i) => { const [x, y] = card(i, d.bg); g.strokeStyle = d.ink; g.lineWidth = 3; g.strokeRect(x - 250, y - 34, 500, 68); line(d.n, x, y - 9, 58, 470, d.ink); line(d.sub, x, y + 24, 20, 470, d.ink); });
    { const [x, y] = card("band", "#14100e"); line("ALL REQUESTS", x, y - 18, 44, 236, "#ffd98a"); line("get the same song", x, y + 22, 32, 236, "#f4f0e2"); } { const [x, y] = card("nocars", "#f4f0e2"); line("NO CARS", x, y - 18, 52, 236, "#b3261e"); line("yours too", x, y + 24, 34, 236, "#16181a"); }
    { const [x, y] = card("late", "#1d2a24"); line("happy hour", x, y - 20, 44, 236, "#ffd98a"); line("it's 20 minutes", x, y + 22, 34, 236, "#f4f0e2"); } { const [x, y] = card("lost", "#1d2a24"); line("lost: one boot", x, y - 20, 42, 236, "#ffd98a"); line("left", x, y + 22, 34, 236, "#f4f0e2"); }
  });

  // ---------------------------------------------------------------- before the map gets indexed
  function build(map) {
    // the block quits being a street cars use. class 7 is a parking lot lane: people walk on it, traffic doesn't turn down it, and the gps only uses it to get you somewhere on it
    for (const r of map.roads) { if (map.names[r.n] !== "East Crockett Street") continue; const p = r.p, a = rel({ x: p[0], y: p[1] })[0], b = rel({ x: p[p.length - 2], y: p[p.length - 1] })[0]; if (Math.min(a, b) > -1 && Math.max(a, b) < 111) { r.c = 7; r.w = 8; r.x = "crockpot"; } }
    for (const b of map.buildings) { let x = 0, y = 0; const n = b.p.length / 2; for (let i = 0; i < n; i++) { x += b.p[2 * i] / n; y += b.p[2 * i + 1] / n; } const [, d] = rel({ x, y }); if (d < 10 || d > 48) continue; let lo = 1e9, hi = -1e9, near = 1e9; for (let i = 0; i < n; i++) { const [u, v] = rel({ x: b.p[2 * i], y: b.p[2 * i + 1] }); near = Math.min(near, v); if (v < EDGE + 1.5) { lo = Math.min(lo, u); hi = Math.max(hi, u); } } const i = ROW.findIndex(r => Math.abs(r.a - lo) < 1 && Math.abs(r.b - hi) < 1); if (i >= 0 && near < EDGE + 1) Object.assign(b, { lm: "crockpot row", row: i, h: ROW[i].h, t: 1, f: 0 }); }
    const R = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]].flatMap(([u, n]) => { const p = at(u, n); return [p.x, p.y]; }); map.areas.push({ k: "pad", own: 1, p: R(8, 103, -EDGE, EDGE) }, { k: "clear", own: 1, p: R(7, 104, -EDGE - 1.5, EDGE) });
  }
  const mine = c => c.i === Math.floor(MID.x / 250) && c.j === Math.floor(MID.y / 250), bare = s => { const [u, n] = rel(s); return u > 5 && u < 105 && n > -14 && n < EDGE + 0.5; };
  // where the bulbs hang: from a post on one side to a roof on the other, back and forth
  const POSTS = [15, 30, 45, 73, 88, 99], HANG = [[15, 21], [30, 21], [30, 36], [45, 36], [45, 50], [73, 66], [73, 80], [88, 80], [88, 87.6]], drop = t => 5.7 - Math.sin(t * Math.PI) * 0.8;
  let rig = [];
  function place(c, prop) {
    for (const k of ["autoSpots", "lotSpots"]) if (c[k]) c[k] = c[k].filter(s => !bare(s)); if (!mine(c)) return; c.props = c.props.filter(p => !bare(p) || p.k === "wallpack");
    const L = c.strings = c.strings || []; let i = 0; for (const [p, q] of HANG) for (let k = 0; k < 11; k++) { const t = (k + 0.5) / 11, w = at(lerp(p, q, t), lerp(-7.4, 10.9, t)); L.push({ ...w, z: drop(t) - 0.1, size: 0.1, c: [1, 0.72, 0.34], spill: k % 5 === 2 ? 5 : 0, i: i++ }); }
    for (const u of ENDS) for (let k = 0; k < 17; k++) { const a = k / 16 * Math.PI, w = at(u, Math.cos(a) * 6.6); L.push({ ...w, z: 5.1 + Math.sin(a) * 2.1, size: 0.13, c: k % 2 ? [1, 0.75, 0.32] : [1, 0.35, 0.16], spill: k % 8 === 4 ? 5 : 0, i: i++ }); }
    rig = []; for (let k = 0; k < 6; k++) { const s = { ...at(STAGE.u + (k % 3 - 1) * 3.4, STAGE.n + (k < 3 ? 1 : -1) * STAGE.d * 0.47), z: 4.7, size: 0.16, c: [0, 0, 0], spill: k < 3 ? 7 : 4, i: k, k }; rig.push(s); L.push(s); }
    for (const u of [22.5, 38, 51.5, 67, 81, 95]) for (const e of [-1, 1]) { if (e < 0 && Math.abs(u - STAGE.u) < 9) continue; const w = at(u, e * 5.5); prop("finelamp", w.x, w.y, 0, ALONG, 0x16201c); c.lamps.push({ ...w, z: 4.5, wall: 13, rgb: [2.1, 1.5, 0.8] }); } for (const u of [14.6, 48, 70.5, 91.5]) { const w = at(u, 5.6); prop("planter", w.x, w.y, 0, 0, 0xb04a72); }
    for (const u of [97, 99.6]) { const w = at(u, 8.8); prop("bench", w.x, w.y, 0, ALONG + Math.PI, 0xffffff); }
    for (const d of DOORS) c.lamps.push({ ...at(d.u, FRONT + -1.4), z: 3, wall: 8, lot: 1, rgb: d.neon.map(v => 0.35 + v * 0.22) }); c.lamps.push({ ...at(STAGE.u, STAGE.n + 2), z: 4.6, wall: 8, lot: 1, rgb: [1.7, 1.35, 1.4] });
  }

  // ---------------------------------------------------------------- what it looks like
  const BK = [0.05, 0.055, 0.06], ST = [0.52, 0.54, 0.57], WD = [0.42, 0.29, 0.18], IRON = [0.07, 0.11, 0.095], UP = [0, 1, 0];
  function tools(bucket, box) {
    const kit = bucket("kit"), { P, blob, limb } = CROWBAR.shaper(kit, at, U_, N), B = (u, n, h, w, t, d, col, mat = "kit") => { const q = at(u, n); box(q.x, h, q.y, w, t, d, ALONG, mat, col); };
    // side 1 faces the buildings, -1 faces the street from the buildings. turn 1 faces mainge, -1 faces pearl clutcher
    const sign = (k, u, n, h0, w, side = 1, turn = 0) => { const [x, y, cw, ch] = CELL[k], e = 0.8, u0 = (x + e) / 1024, u1 = (x + cw - e) / 1024, v0 = 1 - (y + ch - e) / 512, v1 = 1 - (y + e) / 512, h = w * ch / cw, V = (i, z, a, b) => { const q = turn ? at(u, n + i * turn * w / 2) : at(u - i * side * w / 2, n); return [q.x, z, q.y, a, b]; }; bucket("crockpot").quad(V(-1, h0, u0, v0), V(1, h0, u1, v0), V(1, h0 + h, u1, v1), V(-1, h0 + h, u0, v1), turn ? [U_[0] * turn, 0, U_[1] * turn] : [N[0] * side, 0, N[1] * side], [1.02, 1.02, 1.02]); };
    return { kit, P, blob, limb, B, sign };
  }
  // the buildings. stores on the bottom, tall windows with brick eyebrows on top, and a big cornice
  function shapes({ walls, deck, bump, backs, band, shopfront, windw, kit: decal, pt, awning, rail, bucket, box, CELL: K, mul }) {
    return { "crockpot row"(b, S) {
      const r = ROW[b.row], { P, blob, limb, B, sign } = tools(bucket, box), h = b.h, T = r.trim, F = S.Es.filter(e => e.nx * N[0] + e.ny * N[1] < -0.9).sort((x, y) => rel(x)[1] - rel(y)[1])[0]; b.ownSign = 1; b.signY = h; S.wall = "brick"; S.wc = r.wc; S.pm = "brick"; b.sells = 1; walls(b.p, 0, h, "brick", r.wc, 3.2, 3, false); deck(b, b.p, h, 0.8, "brick", r.wc, T, S.R, { units: b.row === 2 ? 0 : 2 }); if (!F) return;
      const l = F.l, flip = F.ux * U_[0] + F.uy * U_[1] < 0, L = u => flip ? r.b - u : u - r.a, span = (u, w) => { const m = L(u); return [m - w / 2, m + w / 2]; }, fy = 3.1, fl = h > 12 ? 2 : 1, up = (h - fy - 1.2) / fl, doors = DOORS.filter(d => d.i === b.row), PEARL = b.row === 0 && S.Es.filter(e => e.nx * U_[0] + e.ny * U_[1] < -0.9).sort((x, y) => y.l - x.l)[0];
      for (const E of S.Es) if (E !== F && E !== PEARL) backs(b, S, E, 3, { pier: mul(r.wc, 0.9) });
      for (const E of PEARL ? [F, PEARL] : [F]) {
        shopfront(b, E, 0.3, E.l - 0.3, fy - 0.3, 5 + b.row, { pier: mul(r.wc, 0.85), pm: "brick", bay: 2.7, doors: E === F ? doors.length : 1 }); bump(E, 0, E.l, fy + 0.02, fy + 0.34, 0, 0.26, T);
        const n = Math.max(2, Math.round(E.l / 2.3)); for (let f = 0; f < fl; f++) for (let i = 0; i < n; i++) { const u = (i + 0.5) * E.l / n, y = fy + 0.95 + f * up, H = Math.min(2.3, up - 0.9); windw(E, u, 1.1, y, H, K.sash, (i * 3 + f * 5 + b.row) % 13, { trim: T, head: 1 }); for (const [o, a, z] of [[0, 0.62, 0.3], [-0.42, 0.24, 0.16], [0.42, 0.24, 0.16]]) bump(E, u + o - a / 2, u + o + a / 2, y + H + 0.13, y + H + 0.13 + z, 0, 0.13, T); }
        bump(E, 0, E.l, h - 0.35, h - 0.1, 0, 0.26, T); bump(E, 0, E.l, h + 0.62, h + 0.95, -0.35, 0.55, T); for (let i = 0, m = Math.round(E.l / 0.8); i < m; i++) bump(E, (i + 0.5) * E.l / m - 0.1, (i + 0.5) * E.l / m + 0.1, h + 0.2, h + 0.62, 0, 0.4, T); for (const u of [0.35, E.l - 0.35]) bump(E, u - 0.35, u + 0.35, 0.1, h + 1.3, 0, 0.3, mul(r.wc, 0.9), "brick");
      }
      if (b.row !== 2) { const c = l / 2, w = Math.min(5.4, l * 0.4); bump(F, c - w / 2, c + w / 2, h + 0.9, h + 1.75, -0.3, 0.3, r.wc, "brick"); bump(F, c - w / 2 - 0.15, c + w / 2 + 0.15, h + 1.75, h + 2, -0.4, 0.45, T); }
      // balconies on the first two, and the corner one goes around the corner
      const porch = (E, a, z) => { bump(E, a, z, PORCH - 0.2, PORCH, 0, 2.1, WD); rail(E, a, z, PORCH, 2.05, IRON, 1); const m = Math.max(1, Math.round((z - a) / 4)); for (let i = 0; i <= m; i++) { const u = clamp(a + (z - a) * i / m, a + 0.12, z - 0.12); bump(E, u - 0.07, u + 0.07, 0, PORCH - 0.2, 1.9, 2.04, IRON); bump(E, u - 0.05, u + 0.05, PORCH, PORCH + 2.6, 1.92, 2.02, IRON); } bump(E, a - 0.1, z + 0.1, PORCH + 2.6, PORCH + 2.74, 0, 2.3, [0.3, 0.33, 0.32]); };
      if (b.row === 0) { porch(F, flip ? 0.2 : -2.05, flip ? l + 2.05 : l - 0.2); if (PEARL) porch(PEARL, PEARL.ux * N[0] + PEARL.uy * N[1] > 0 ? -2.05 : 14, PEARL.ux * N[0] + PEARL.uy * N[1] > 0 ? PEARL.l - 14 : PEARL.l + 2.05); } else if (b.row === 1) porch(F, 0.2, l - 0.2);
      // the eight doors. the walls aren't quite square with the street, so what's on one goes by the wall
      const wall = (k, u, d, y, w) => { const [x, z, cw, ch] = CELL[k], e = 0.8, V = (i, j) => [...pt(F, u + i * w / 2, d, y + j * w * ch / cw), (i > 0 ? x + e : x + cw - e) / 1024, 1 - (j ? z + e : z + ch - e) / 512]; bucket("crockpot").quad(V(-1, 0), V(1, 0), V(1, 1), V(-1, 1), [F.nx, 0, F.ny], [1.02, 1.02, 1.02]); };
      const D0 = b.row < 2 ? 2.15 : 0.3; for (const d of doors) { const w = Math.min(6.6, (r.b - r.a) / doors.length - 0.8), H = w * 80 / 512, y = b.row < 2 ? 2.42 : 3.5, [a, z] = span(d.u, w + 0.24), [p, q] = span(d.u, 1.9); decal(F, p, q, 0.05, 2.4, 0.06, K.shopdoor, [1, 1, 1], 4); for (const [e, f, g, i] of [[p - 0.1, p + 0.04, 0.05, 2.5], [q - 0.04, q + 0.1, 0.05, 2.5], [p - 0.1, q + 0.1, 2.42, 2.56]]) bump(F, e, f, g, i, 0.04, 0.16, d.neon);
        bump(F, a, z, y - 0.1, y + H + 0.1, D0, D0 + 0.12, BK); wall(DOORS.indexOf(d), L(d.u), D0 + 0.14, y, w); for (const g of [y - 0.16, y + H + 0.1]) bump(F, a, z, g, g + 0.06, D0, D0 + 0.16, d.neon); }
      if (b.row === 2) awning(F, 0.4, l - 0.4, 2.7, 1.5, [0.5, 0.1, 0.07], 1); if (b.row === 3) for (const d of doors) awning(F, ...span(d.u, 6), 2.75, 1.3, d.u < 60 ? [0.3, 0.1, 0.36] : [0.09, 0.09, 0.1], 0);
      // on the roofs, for whoever's looking down: a tire, a cat, and two boots that are both left ones
      const y = h + 0.9; if (b.row === 1) { const R = 1.7; for (let i = 0; i < 20; i++) { const f = j => [35.8 + Math.cos(j / 20 * TAU) * R, y - 0.2, 15 + Math.sin(j / 20 * TAU) * R]; limb(f(i), f(i + 1), 0.5, 0.5, [0.045, 0.045, 0.05], 8); } limb([35.8, y - 0.4, 15], [35.8, y, 15], 1.15, 1.1, ST, 18); limb([35.8, y, 15], [35.8, y + 0.02, 15], 1.1, 0.01, [0.68, 0.7, 0.72], 18); }
      if (b.row === 3) { const O = [1, 0.36, 0.06], u = 64.6, n = 16.4; blob(u, y + 0.9, n, 1.7, 1.1, 1.15, O, 16, 10); blob(u - 1.9, y + 1.9, n, 0.85, 0.8, 0.8, O, 14, 10); for (const e of [-1, 1]) { limb([u - 1.9, y + 2.4, n + e * 0.45], [u - 1.95, y + 3.1, n + e * 0.62], 0.32, 0.02, O, 6); blob(u - 2.6, y + 2.05, n + e * 0.3, 0.1, 0.16, 0.12, [0.7, 4, 0.8], 8, 6); } limb([u + 1.5, y + 0.7, n], [u + 2.6, y + 1, n + 0.8], 0.24, 0.2, O, 8); limb([u + 2.6, y + 1, n + 0.8], [u + 2.9, y + 2.4, n + 1.2], 0.2, 0.13, O, 8); blob(u - 3.6, y + 0.1, n, 0.5, 0.42, 0.45, [0.4, 0.33, 0.24], 10, 7); }
      if (b.row === 4) for (const [u, c] of [[72.4, [0.5, 0.2, 0.08]], [75.6, [0.62, 0.27, 0.1]]]) { const n = 14.6; limb([u, y, n], [u, y + 3.4, n], 0.62, 0.86, c, 14); limb([u, y + 3.4, n], [u, y + 3.44, n], 0.8, 0.5, [0.12, 0.06, 0.03], 14); blob(u + 0.1, y + 0.35, n - 1, 0.62, 0.5, 1.35, c, 14, 9); blob(u + 0.42, y + 0.3, n - 1.9, 0.34, 0.34, 0.6, c, 10, 7); B(u, n + 0.35, y - 0.25, 0.9, 0.45, 0.6, BK); limb([u - 0.6, y + 2.2, n - 0.66], [u + 0.6, y + 2.6, n - 0.66], 0.06, 0.06, [6, 3.6, 0.9], 6); }
    } };
  }
  // letters set in the brick, for looking straight down. each one is a few lines on a 4 by 6 grid
  const LETTER = { c: [[4, 6, 0, 6], [0, 6, 0, 0], [0, 0, 4, 0]], r: [[0, 0, 0, 6], [0, 6, 4, 6], [4, 6, 4, 3], [4, 3, 0, 3], [1.4, 3, 4, 0]], o: [[0, 0, 4, 0], [4, 0, 4, 6], [4, 6, 0, 6], [0, 6, 0, 0]], k: [[0, 0, 0, 6], [0, 2.4, 4, 6], [1.4, 3.6, 4, 0]], p: [[0, 0, 0, 6], [0, 6, 4, 6], [4, 6, 4, 3], [4, 3, 0, 3]], t: [[2, 0, 2, 6], [0, 6, 4, 6]] };
  function raise(c, { loose, box, bucket, solid }) {
    if (!mine(c)) return; const { kit, P, blob, limb, B, sign } = tools(bucket, box), y = 0.142, { u, n, w, d, h } = STAGE;
    // the brick
    const flat = (b, a, z, f, g, h, col, s = 1) => b.quad([...P(a, h, f).slice(0, 3), a / s, f / s], [...P(z, h, f).slice(0, 3), z / s, f / s], [...P(z, h, g).slice(0, 3), z / s, g / s], [...P(a, h, g).slice(0, 3), a / s, g / s], UP, col), br = bucket("brick");
    for (let i = 0; i < 19; i++) for (const [f, g, k] of [[-EDGE, -4.2, 0.96], [-3.9, 3.9, 0.8], [4.2, EDGE + 0.1, 0.96]]) flat(br, 8 + i * 5, 13 + i * 5, f, g, y, [0.98 * k, 0.94 * k, 0.88 * k], 3.2); const line = (a, z, f, g, h) => kit.quad(P(a, h, f), P(z, h, f), P(z, h, g), P(a, h, g), UP, [0.62, 0.59, 0.53]); for (const e of [-1, 1]) line(8, 103, e * 4.05 - 0.15, e * 4.05 + 0.15, y + 0.002); for (const e of ENDS) line(e - 0.3, e + 0.3, -EDGE, EDGE, y + 0.003);
    "crockpot".split("").forEach((q, i) => { const u0 = 17 + i * 9.6, S = 0.82; for (const [x0, y0, x1, y1] of LETTER[q]) { const X = [u0 + x0 * 1.2, y0 * S - 3 * S], Z = [u0 + x1 * 1.2, y1 * S - 3 * S], l = Math.hypot(Z[0] - X[0], Z[1] - X[1]), a = (Z[0] - X[0]) / l * 0.32, b = (Z[1] - X[1]) / l * 0.32, V = (p, s, k) => P(p[0] + a * s - b * k, y + 0.004, p[1] + b * s + a * k); kit.quad(V(X, -1, -1), V(Z, 1, -1), V(Z, 1, 1), V(X, -1, 1), UP, [0.86, 0.8, 0.66]); } });
    // an arch on each end
    for (const [k, e] of ENDS.entries()) { const q = at(e, 0); loose("crockarch", q.x, q.y, ALONG + Math.PI / 2, 7, 0.35, 7.4, () => {
      for (const s of [-1, 1]) { B(e, s * 6.7, 0, 0.9, 1.1, 0.9, [0.9, 0.62, 0.52], "brick"); B(e, s * 6.7, 1.1, 1.02, 0.14, 1.02, [0.8, 0.77, 0.7]); limb([e, 1.2, s * 6.7], [e, 5.1, s * 6.7], 0.15, 0.12, IRON, 8); blob(e, 5.35, s * 6.7, 0.24, 0.24, 0.24, [2.6, 2, 1.1], 10, 7); }
      for (const r of [6.7, 6.1]) for (let i = 0; i < 18; i++) { const f = j => { const a = j / 18 * Math.PI; return [e, 5.1 + Math.sin(a) * (r === 6.7 ? 2.2 : 1.7), Math.cos(a) * r]; }; limb(f(i), f(i + 1), 0.07, 0.07, IRON, 6); } limb([e, 5, -6.7], [e, 5, 6.7], 0.07, 0.07, IRON, 6);
      B(e, 0, 5.02, 0.16, 1.06, 10.9, IRON); for (const s of [-1, 1]) sign("arch", e + s * 0.1, 0, 5.05, 10.6, 1, s);
    }, { keep: 0.6, hard: 5, col: IRON, legs: [[-6.7, 0, 0.45, 0.45], [6.7, 0, 0.45, 0.45]] });
      for (const s of [-2.5, 0, 2.5]) { const u1 = e + (k ? 1.4 : -1.4), v = at(u1, s); loose("sawhorse", v.x, v.y, ALONG + Math.PI / 2, 1, 0.25, 1, () => { for (const j of [-0.85, 0.85]) for (const i of [-0.22, 0.22]) limb([u1 + i, 0, s + j], [u1, 0.95, s + j], 0.035, 0.035, WD, 5); B(u1, s, 0.72, 0.07, 0.24, 2.1, [0.95, 0.93, 0.88]); for (let j = 0; j < 4; j++) B(u1, s - 0.78 + j * 0.52, 0.725, 0.08, 0.23, 0.24, [0.85, 0.28, 0.05]); if (!s) for (const i of [-1, 1]) sign("nocars", u1 + i * 0.06, s, 0.98, 1.3, 1, i); if (!s) B(u1, s, 0.96, 0.08, 0.52, 1.34, WD); }, { keep: 0.95, hard: 0.5, col: [0.9, 0.5, 0.2] }); } }
    // posts and wires for the bulbs
    for (const p of POSTS) { const q = at(p, -7.4); loose("bulbpost", q.x, q.y, ALONG, 0.12, 0.12, 5.9, () => { limb([p, 0, -7.4], [p, 5.9, -7.4], 0.08, 0.06, IRON, 7); limb([p, 0, -7.4], [p, 0.4, -7.4], 0.2, 0.14, IRON, 7); }, { keep: 0.85, hard: 1.5, col: IRON }); }
    for (const [p, q] of HANG) for (let i = 0; i < 6; i++) { const f = t => [lerp(p, q, t), drop(t), lerp(-7.4, 10.9, t)]; limb(f(i / 6), f((i + 1) / 6), 0.018, 0.018, BK, 3); }
    // the stage, backed up to the parking lot
    solid(SHOW.x, SHOW.y, w / 2, d / 2, ALONG, 0, h); B(u, n, 0, w, h - 0.05, d, BK); for (let i = 0; i < 9; i++) B(u, n - d / 2 + (i + 0.5) * d / 9, h - 0.05, w, 0.05, d / 9 - 0.03, i % 2 ? WD : WD.map(v => v * 0.86)); for (const e of [-3, 3]) sign("band", u + e, n + d / 2 + 0.02, 0.08, 1.9);
    for (const a of [-1, 1]) for (const b of [-1, 1]) limb([u + a * w / 2, 0, n + b * d / 2], [u + a * w / 2, 4.9, n + b * d / 2], 0.1, 0.1, ST, 6); for (const b of [-1, 1]) limb([u - w / 2, 4.8, n + b * d / 2], [u + w / 2, 4.8, n + b * d / 2], 0.08, 0.08, ST, 6); for (const a of [-1, 1]) limb([u + a * w / 2, 4.8, n - d / 2], [u + a * w / 2, 4.8, n + d / 2], 0.08, 0.08, ST, 6);
    B(u, n - d / 2, h, w - 0.4, 3.2, 0.05, [0.3, 0.05, 0.05]); sign("arch", u, n - d / 2 + 0.05, h + 1.9, w - 1); for (const e of [-1, 1]) { const q = at(u + e * (w / 2 + 0.8), n + 1.6); loose("speakers", q.x, q.y, ALONG, 0.55, 0.45, 2.6, () => { for (const [z, t] of [[0, 1.3], [1.32, 1.25]]) { B(u + e * (w / 2 + 0.8), n + 1.6, z, 1.05, t, 0.85, BK); for (const o of [0.36, 0.9]) limb([u + e * (w / 2 + 0.8), z + o, n + 2.03], [u + e * (w / 2 + 0.8), z + o, n + 2.06], 0.23, 0.21, [0.17, 0.17, 0.18], 12); } }, { keep: 0.6, hard: 4, col: BK }); }
    limb([u, h + 0.3, n - 1.4], [u, h + 0.3, n - 0.95], 0.3, 0.3, [0.62, 0.1, 0.08], 16); limb([u, h + 0.3, n - 0.95], [u, h + 0.3, n - 0.93], 0.3, 0.01, [0.92, 0.92, 0.88], 16); for (const [a, z, b, r] of [[-0.42, 0.62, -1.5, 0.18], [0.45, 0.4, -1.55, 0.22]]) { limb([u + a, h + z, n + b], [u + a, h + z + 0.2, n + b], r, r, [0.62, 0.1, 0.08], 12); limb([u + a, h + z + 0.2, n + b], [u + a, h + z + 0.21, n + b], r, 0.01, [0.92, 0.92, 0.88], 12); } for (const a of [-0.72, 0.72]) { limb([u + a, h, n - 1.2], [u + a, h + 1.15, n - 1.2], 0.014, 0.014, ST, 4); limb([u + a, h + 1.15, n - 1.2], [u + a, h + 1.18, n - 1.2], 0.26, 0.03, [0.85, 0.62, 0.2], 12); } limb([u, h, n + 1.75], [u, h + 1.6, n + 1.75], 0.013, 0.013, ST, 5); limb([u, h + 1.6, n + 1.75], [u, h + 1.68, n + 1.62], 0.02, 0.035, BK, 7);
    // tables out front, and two boards nobody reads
    for (const [a, b, col] of [[38.9, 8.2, [0.14, 0.4, 0.28]], [42.4, 7.6, [0.6, 0.14, 0.1]], [78.6, 7.8, [0.9, 0.6, 0.1]], [87.6, 7.6, [0.9, 0.6, 0.1]], [92.4, 8.8, [0.14, 0.4, 0.28]], [92, -8.4, [0.6, 0.14, 0.1]], [24, -8.6, [0.14, 0.4, 0.28]]]) { const q = at(a, b); loose("cafetable", q.x, q.y, 0, 0.55, 0.55, 1, () => { limb([a, 0, b], [a, 0.04, b], 0.28, 0.26, IRON, 10); limb([a, 0, b], [a, 0.74, b], 0.04, 0.04, IRON, 6); limb([a, 0.74, b], [a, 0.78, b], 0.52, 0.52, col, 14); limb([a, 0.78, b], [a, 0.785, b], 0.52, 0.01, col, 14); for (const e of [-1, 1]) { B(a + e * 0.85, b, 0.42, 0.42, 0.05, 0.42, IRON); B(a + e * 1.05, b, 0.47, 0.05, 0.45, 0.42, IRON); for (const i of [-0.17, 0.17]) for (const j of [-0.17, 0.17]) limb([a + e * 0.85 + i, 0, b + j], [a + e * 0.85 + i, 0.42, b + j], 0.018, 0.018, IRON, 4); } }, { keep: 0.95, hard: 0.6, col }); }
    for (const [k, a] of [["late", 31.8], ["lost", 77.4]]) { const q = at(a, 7.6); loose("aframe", q.x, q.y, ALONG, 0.55, 0.25, 0.9, () => { B(a, 7.6, 0, 1.1, 0.5, 0.36, WD); B(a, 7.6, 0.5, 1.1, 0.4, 0.2, WD); for (const s of [-1, 1]) sign(k, a, 7.6 + s * 0.19, 0.1, 1.04, s); }, { keep: 0.95, hard: 0.5, col: WD }); }
  }

  // ---------------------------------------------------------------- the ones that move: the train on the deli's roof, and the guitars
  let cab = null, box_ = null, axe = null, stix = null;
  function make() {
    const G = parts => { const V = [], M = [], K = []; for (let [g, col] of parts) { g = g.index ? g.toNonIndexed() : g; V.push(...g.attributes.position.array); M.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) K.push(...col); g.dispose(); } const g = new THREE.BufferGeometry(); for (const [k, a] of [["position", V], ["normal", M], ["color", K]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g; }, bx = (w, h, l, x, y, z) => new THREE.BoxGeometry(w, h, l).translate(x, y, z), cy = (r, l, x, y, z, up) => { const g = new THREE.CylinderGeometry(r, r, l, 12); if (!up) g.rotateX(Math.PI / 2); return g.translate(x, y, z); }, mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }), { fade: 1 }), RD = [0.6, 0.06, 0.04], BR = [0.85, 0.62, 0.2], wheels = z => z.flatMap(v => [-0.3, 0.3].map(x => [new THREE.CylinderGeometry(0.17, 0.17, 0.08, 10).rotateZ(Math.PI / 2).translate(x, 0.17, v), BK]));
    cab = R3.inst(G([[bx(0.6, 0.12, 1.7, 0, 0.3, 0), BK], [cy(0.27, 1, 0, 0.62, -0.3), [0.07, 0.16, 0.12]], [cy(0.09, 0.4, 0, 1, -0.6, 1), BK], [cy(0.13, 0.08, 0, 1.2, -0.6, 1), BR], [cy(0.1, 0.16, 0, 0.94, -0.15, 1), BR], [bx(0.62, 0.75, 0.55, 0, 0.72, 0.5), RD], [bx(0.76, 0.07, 0.7, 0, 1.12, 0.5), BK], [cy(0.1, 0.08, 0, 0.68, -0.83), [0.95, 0.9, 0.7]], ...wheels([-0.55, 0, 0.55])]), mat, 1, []);
    box_ = R3.inst(G([[bx(0.6, 0.1, 1.3, 0, 0.3, 0), BK], [bx(0.62, 0.55, 1.25, 0, 0.62, 0), RD], [bx(0.56, 0.1, 1.15, 0, 0.92, 0), [0.95, 0.75, 0.35]], ...wheels([-0.4, 0.4])]), mat, 3, []);
    axe = R3.inst(TORNADO.axe.geometry, TORNADO.axe.material, 2, []); stix = R3.inst(TORNADO.stix.geometry, TORNADO.stix.material, 2, []);
  }
  const TRACK = { u: 45.65, n: 16, a: 3.5, b: 3.2 }, onTrack = s => { const w = s / 3.35; return { ...at(TRACK.u + Math.cos(w) * TRACK.a, TRACK.n + Math.sin(w) * TRACK.b), yaw: Math.atan2(-Math.sin(w) * TRACK.a * U_[0] + Math.cos(w) * TRACK.b * N[0], -(-Math.sin(w) * TRACK.a * U_[1] + Math.cos(w) * TRACK.b * N[1])) }; };

  // ---------------------------------------------------------------- the band. accordion, a two step, and somebody on a washboard
  const BANDS = [{ n: "the lid won't stay on", bpm: 126, root: 43, go: [0, 0, 5, 0, 7, 5, 0, 7] }, { n: "zydon't", bpm: 140, root: 41, go: [0, 0, 0, 7, 7, 7, 7, 0] }, { n: "your aunt's boyfriend", bpm: 112, root: 40, go: [0, 5, 0, 7, 0, 5, 7, 0] }];
  let night = Math.floor(Math.random() * 3), band = BANDS[0], bus = null, playing = false, left = 0, nth = 0, step = 0, nextT = 0;
  const hz = n => 440 * 2 ** ((n - 69) / 12), chance = n => { const x = Math.sin(n * 77.3 + night * 31.7 + nth * 13.1) * 43758.5453; return x - Math.floor(x); };
  function mix(T, on) { if (!bus) { const g = T.ac.createGain(), f = T.ac.createBiquadFilter(), p = T.ac.createStereoPanner(); f.type = "lowpass"; g.gain.value = 0; g.connect(f).connect(p).connect(T.fx); bus = { g, f, p }; } const q = T.at(SHOW.x, SHOW.y, 30), t = T.now(), d = dist(car, SHOW); bus.g.gain.setTargetAtTime(on ? q.v * 0.4 * clamp((170 - d) / 60, 0, 1) : 0, t, 0.12); bus.f.frequency.setTargetAtTime(350 + 11000 / (1 + (d / 34) ** 2.2), t, 0.1); bus.p.pan.setTargetAtTime(q.p * 0.8, t, 0.1); }
  // same as the tornado: a real song off the carport if there's one (gigs.js), one of these three if not
  const real = () => GIGS.on(NAME), quit = () => { playing = false; GIGS.stop(NAME); }, now = () => real() ? GIGS.name(real()) : band.n;
  function song() { playing = true; nth++; step = 0; nextT = 0; const K = SFX.kit; if (K && !bus) mix(K, false); left = K && GIGS.play(NAME, SHOW, bus.g, ok => { nextT = 0; left = ok ? -9 : 44; }) ? 900 : 44; }
  function note(T, s, t, q) {
    const { tone, burst } = T, g = bus.g, k = s % 16, bar = s >> 4, root = band.root + band.go[bar % 8], sc = [0, 2, 4, 7, 9, 12, 14, 16];
    if (k % 8 === 0) { tone(g, t, 0.2, "sine", 130, 44, 0.8); } if (k % 8 === 4) { burst(g, t, 0.13, "bandpass", 2100, 1300, 0.5, 0.7); tone(g, t, 0.07, "triangle", 220, 150, 0.25); } burst(g, t, 0.03, "highpass", 5200, 5200, k % 4 === 2 ? 0.17 : 0.08);      // that's the washboard
    if (k % 4 === 0) { const n = root - 12 + [0, 7, 0, 7][k >> 2]; tone(g, t, q * 3, "triangle", hz(n + 12), hz(n + 12), 0.5, 0.008); } if (k % 4 === 2) for (const n of [12, 16, 19, 24]) { tone(g, t, q * 1.5, "sawtooth", hz(root + n) * 1.004, hz(root + n), 0.05, 0.02); tone(g, t, q * 1.5, "square", hz(root + n) * 0.996, hz(root + n), 0.025, 0.02); }
    if (bar % 8 > 1 && k % 2 === 0 && chance(s % 64) < 0.62) { const n = root + 24 + sc[chance(s % 64 + 80) * 8 | 0]; for (const e of [0.996, 1.004]) tone(g, t, q * 2.2, "sawtooth", hz(n) * e, hz(n) * e, 0.075, 0.015); }
  }

  // ---------------------------------------------------------------- who's out
  const PLAY = [{ who: "long", u: 0, n: 1.2, part: "sing" }, { who: "stripes", u: -2.6, n: 0.8, part: "axe" }, { who: "plant", u: 2.6, n: 0.8, part: "axe" }, { who: "gym", u: 0, n: -1.95, part: "drums" }], FANS = ["jeans", "dress", "tee", "polo", "tank", "skirt", "shorts", "stripes", "dad", "long", "suit", "gym"], RAIL = [[17.5, 9.45], [22.6, 9.4], [28.4, 9.4], [33.6, 9.4], [38, 9.45]];
  let crew = [], fans = [], S = null, shut = 0, fresh = true, bandOn = false, seen = new Set(), wasX = null, wasY = 0, hushed = false, beads = 0;
  const late = () => (env.hour >= OPEN || env.hour < CLOSE), wet = () => (env.rain || 0) > 0.7, quiet = () => DEMO.on || STRESS.on || S.state !== "play", all = () => [...crew, ...fans], take = p => { const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); }, lose = p => { p.gig = null; p.bend = null; p.party = p.pose = 0; };
  const arms = (p, a, setQ, aim, K) => { if (p.gig) TORNADO.strum(p, a, K, playing, band.bpm); };
  function gather() {
    clear(); const off = Math.floor(Math.random() * FANS.length); for (const g of PLAY) { const p = makePerson(0, 0, { who: g.who, hp: 40, tall: 1, wide: 1, a: OUT }); p.gig = g; p.bend = arms; Object.assign(p, at(STAGE.u + g.u, STAGE.n + g.n), { z: STAGE.h }); people.push(p); crew.push(p); }
    const put = (q, o, i) => { const p = makePerson(q.x, q.y, { who: FANS[(off + i) % FANS.length], hp: 40, a: IN, ...o }); p.gig = { home: [q.x, q.y], z: 0, fun: rand(0, 3), ...o }; p.z = p.gig.z; people.push(p); fans.push(p); };
    for (let i = 0; i < 12; i++) { const row = i >> 2; put(at(STAGE.u + (i % 4 - 1.5) * 1.9 + (row % 2 ? 0.8 : 0) + rand(-0.25, 0.25), STAGE.n + STAGE.d / 2 + 1.7 + row * 1.6 + rand(-0.2, 0.2)), {}, i); } RAIL.forEach(([u, n], i) => put(at(u, n), { z: PORCH, up: 1 }, i + 12));
  }
  function clear() { for (const p of all()) { take(p); lose(p); } crew = []; fans = []; quit(); }
  function scatter(why) {
    if (!crew.length) return; const l = all(); crew = []; fans = []; shut = 70; quit(); for (const p of l) { const high = p.gig && p.gig.up; lose(p); if (p.down) continue; if (high) { take(p); continue; } p.z = 0; NPC.joinWalk(p); if (!p.walk) { take(p); continue; } const [u, n] = rel(p), off = n < (car === player ? 0 : rel(car)[1]), near = off && n > STAGE.n + STAGE.d / 2 && Math.abs(u - STAGE.u) < 7, e = off ? -1 : 1, k = near ? Math.sign(u - STAGE.u) || 1 : 0, a = Math.atan2(N[1] * e * (near ? 0.35 : 1) + U_[1] * k, N[0] * e * (near ? 0.35 : 1) + U_[0] * k) + rand(-0.25, 0.25); Object.assign(p, { flee: rand(4, 8), fx: Math.cos(a), fy: Math.sin(a) }); if (Math.random() < 0.3) SFX.scream(p); }
    if (why && dist(MID, car) < 90) HUD.toast(why, 3.2);
  }
  function scare(x, y, rad) { const [u, n] = rel({ x, y }); if (crew.length && u > 5 - rad && u < 105 + rad && Math.abs(n) < 12 + rad) scatter("last call. everybody left out the back."); }
  function crowd(dt) {
    for (const p of crew) { if (p.down) return scatter("you hit the band. show's off."); Object.assign(p, at(STAGE.u + p.gig.u, STAGE.n + p.gig.n), { z: STAGE.h, a: OUT, vx: 0, vy: 0, amp: 0 }); }
    for (const p of fans) {
      if (p.down) return scatter("show's over."); const g = p.gig; let [x, y] = g.home; if (car === player && !g.up) { const dx = x - player.x, dy = y - player.y, d = Math.hypot(dx, dy) || 1; if (d < 1.1) { x = player.x + dx / d * 1.1; y = player.y + dy / d * 1.1; } }
      const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d > 0.08) { const v = Math.min(1.6 * dt, d); p.x += dx / d * v; p.y += dy / d * v; } p.z = g.z; p.vx = p.vy = p.amp = 0; p.a += angDiff(Math.atan2(SHOW.x - p.x, p.y - SHOW.y), p.a) * Math.min(1, dt * 5);
      if ((g.fun -= dt) < 0) { g.fun = rand(2, 6); g.how = Math.random(); } p.party = playing && g.how < 0.65 ? 1 : 0; p.pose = playing && g.how > 0.82 ? 2 : 0;
    }
  }

  // ---------------------------------------------------------------- the wristband
  function go(d, p, clock) {
    if (S.dead || S.busted || S.enter || MISSIONS.cur || p.used > clock) return ""; if (car !== player) return Math.hypot(car.vx, car.vy) < 2.5 ? `${d.n}. it's a door. get out and walk.` : ""; if (S.stars) return "they saw the lights. door's locked."; if (!late()) return `${d.n}. opens at 7.`; if (CREW.no() && !d.kid) return "the guy at the door says come back when you're 21."; if (shut > 0) return "everybody ran off. give 'em a minute.";
    if (seen.has(d.n)) return seen.size < DOORS.length ? `${d.n}. you did this one. ${DOORS.length - seen.size} to go.` : ""; const cost = SAVE.crime && !bandOn ? 10 : 0; if (cost > SAVE.cash) return "it's $10 for a wristband. you don't have $10."; const first = !bandOn; p.used = clock + 2; if (cost) GAME.pay(-cost); bandOn = true; seen.add(d.n); player.hp = Math.min(100, player.hp + 12); SFX.pickup();
    if (seen.size === DOORS.length) { player.hp = 100; if (SAVE.crime) GAME.pay(80); beads = 5; SFX.cheer(p.x, p.y, 1); if (playing) left = Math.max(left, 20); HUD.toast(`that's all eight. ${SAVE.crime ? "somebody passed a boot around and you got $80. " : ""}don't drive home, it's a video game but still.`, 5); }
    else HUD.toast(`${d.say} ${first ? "the wristband's good at all eight doors." : `${seen.size} of ${DOORS.length}.`}`, 4.2); return "";
  }
  // the circle in front of a door only shows up when it's open, you're on foot and you haven't done that one
  const ring = p => car === player && late() && shut <= 0 && !seen.has(p.n) && dist(p, car) < 45;
  hooks.ready.push(() => { S = GAME.S; for (const d of DOORS) { const q = at(d.u, FRONT - HIT); GAME.places.push({ kind: "crawl", n: d.n, x: q.x, y: q.y, z: 0, r: 1.9, go: (p, c) => go(d, p, c) }); } });
  hooks.step.push(dt => {
    if (!S) return; if (!late()) { fresh = true; bandOn = false; seen.clear(); } if (shut > 0) shut -= dt; if (quiet()) { if (crew.length) clear(); return; }
    const d = dist(MID, car), jump = wasX === null || Math.hypot(car.x - wasX, car.y - wasY) > 60, on = late() && !wet(); wasX = car.x; wasY = car.y;
    if (crew.length ? d > 235 || !on && d > 90 : false) clear(); else if (!crew.length && d < 215 && shut <= 0 && on && (jump || d > 75 || NPC.hiddenSpot(SHOW.x, SHOW.y, 5))) { gather(); if (fresh) { fresh = false; night++; band = BANDS[night % BANDS.length]; nth = 0; } left = 1.5; }
    if (beads > 0) { beads -= dt; for (let i = 0; i < 2; i++) { const q = at(rand(16, 88), rand(6, 9)), c = pick([[1, 0.75, 0.1], [0.5, 0.15, 0.9], [0.1, 0.75, 0.3]]); R3.puff({ x: q.x, y: q.y, z: 6, vx: -N[0] * rand(1, 4), vy: -N[1] * rand(1, 4), vz: rand(0, 2), grav: 7, life: 1.3, size: 0.12, grow: 0, r: c[0], g: c[1], b: c[2], a: 1 }); } }
    if (!crew.length) return; crowd(dt); if (!crew.length) return;
    if ((left -= dt) < 0) { if (!playing) { song(); if (d < 60 && (nth === 1 || real()) && !S.stars && !MISSIONS.cur) HUD.toast(`tonight on ${NAME}: ${now()}`, 3.4); } else { quit(); left = 6; SFX.cheer(SHOW.x, SHOW.y, 0.9); } }
    // it's closed to cars. anything quick gets the whole street to itself
    if (car !== player) { const [u, n] = rel(car), sp = Math.hypot(car.vx, car.vy); const w = car.vx * U_[0] + car.vy * U_[1]; if (sp > 5 && Math.abs(n) < EDGE && u > (w > 0 ? -12 : 6) && u < (w < 0 ? 122 : 104)) scatter("it says no cars. they read it, and they left."); }
  });
  hooks.frame.push(dt => {
    if (!S) return; const T = U.uT.value, K = SFX.kit, d = dist(SHOW, car), near = Math.hypot(R3.camera.position.x - MID.x, R3.camera.position.z - MID.y) < 380, live = crew.length && playing && !quiet();
    if (K && (live || bus)) mix(K, live); if (K && live && left > 0 && !real()) { const q = 60 / band.bpm / 4, n = K.now(); if (nextT < n - 0.3) nextT = n + 0.05; while (nextT < n + 0.18) { if (d < 170) note(K, step, nextT + (step % 2 ? q * 0.2 : 0), q); step++; nextT += q; } }
    const hush = !!(live && d < 40 && car !== player); if (K && hush !== hushed) { hushed = hush; if (hush) SFX.radio(-1); else if (car !== player && !car.spec.bike && SFX.station < SFX.names.length) SFX.radio(SFX.station); }
    if (rig.length && near) { const b = T * band.bpm / 60, hot = Math.exp(-(b % 1) * 3), k = Math.floor(b), COL = [[1, 0.5, 0.1], [1, 0.15, 0.2], [1, 0.8, 0.35]]; for (const s of rig) { const c = COL[(s.k + (k >> 2)) % 3], v = live ? (s.k + k) % 2 ? 0.6 + hot * 1.3 : 0.6 : crew.length ? 0.45 : 0.05; for (let i = 0; i < 3; i++) s.c[i] = c[i] * v; } }
    if (!near) { for (const m of [cab, box_, axe, stix]) if (m && m.count) { m.count = 0; R3.done(m); } return; } if (!cab) make();
    { const z = ROW[2].h + 0.1, s = T * 1.6, q = onTrack(s); cab.count = 1; R3.place(cab, 0, q.x, q.y, z, q.yaw, 0, 0, 1); R3.done(cab); box_.count = 3; for (let i = 0; i < 3; i++) { const o = onTrack(s - 1.75 - i * 1.5); R3.place(box_, i, o.x, o.y, z, o.yaw, 0, 0, 1); } R3.done(box_); }
    let n = 0; for (const p of crew) if (p.gig.part === "axe" && !p.down) R3.place(axe, n++, p.x, p.y, p.z, p.a, 0, 0, FOLK.hips(p) * 1.058); axe.count = n; R3.done(axe); TORNADO.sticks(stix, crew);
  });
  return { NAME, A, MID, SHOW, STAGE, DOORS, ROW, ENDS, FRONT, HIT, build, place, raise, shapes, sheet, scare, scatter, ring, at, rel, bare, OUT, seen, get crew() { return crew; }, get fans() { return fans; }, get playing() { return playing; }, get now() { return now(); }, end() { left = 0; }, get band() { return bandOn; } };
})();
