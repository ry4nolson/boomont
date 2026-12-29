// the badmonth tire plant, out on i-10 going to houston. ryan asked for it and the name's his. somebody who works out that way brought it up.
// the jokes are on the tires and the company. never on who works there, and nobody gets hurt on the job in here. keep it that way. no blimps either, and none of it's a copy of a real sign.
// the exit and the roads are tools/badmonth.py, and then tools/fraud.py scoots it all down the interstate. O and D have to match BO and BD in that. the pipes, towers and tanks come out of refinery.js's box of parts, the buildings and the flat one out front are in here.
// no pictures: every sign is letters made of shapes (LETTERING).
"use strict";
const BADMONTH = (() => {
  const NAME = "badmonth", LONG = "badmonth warehouse", MONTH = "badmonth calendar", BIG = NAME.toUpperCase();
  // the plant's own directions: u runs along i-10 toward town, v runs away from it. 0, 0 is where the street goes under
  const O = [-2818.1, 3277.6], D = [0.8075, -0.5899], V = [-D[1], D[0]], A = Math.atan2(D[1], D[0]), at = (u, v) => ({ x: O[0] + D[0] * u + V[0] * v, y: O[1] + D[1] * u + V[1] * v }), xy = (u, v) => { const p = at(u, v); return [p.x, p.y]; };
  const uv = (x, y) => [(x - O[0]) * D[0] + (y - O[1]) * D[1], (x - O[0]) * V[0] + (y - O[1]) * V[1]], rect = (a, b, c, d) => [...xy(a, c), ...xy(b, c), ...xy(b, d), ...xy(a, d)], r1 = v => Math.round(v * 10) / 10;
  const C = at(-210, 200), OFFICE = [-98, -36, 122, 142], LOT = [-150, -20, 88, 116], SHED = [[-184, -20, 156, 196], [-184, -20, 214, 254]], H = 13, FLAT = [-330, 44], SIGN = [-205, 44];
  const ck = (x, y) => Math.floor(x / 250) + "," + Math.floor(y / 250), here = (c, u, v) => ck(...xy(u, v)) === c.k, near = c => Math.hypot(c.i * 250 + 125 - C.x, c.j * 250 + 125 - C.y) < 480;
  const under = (x, y) => { const [u, v] = uv(x, y); return u > -426 && u < -5 && v > 82 && v < 330 || Math.hypot(u - FLAT[0], v - FLAT[1]) < 14 || Math.hypot(u - SIGN[0], v - SIGN[1]) < 13; };

  // ---------------------------------------------------------------- before the map gets indexed: the buildings, what's on the ground, and the driveways
  function build(map) {
    map.buildings.push({ p: rect(...OFFICE), h: 8, t: 2, lm: NAME }, { p: rect(...SHED[0]), h: H, t: 2, lm: LONG }, { p: rect(...SHED[1]), h: H, t: 2, lm: MONTH });
    const lay = (k, a, b, c, d) => { const n = Math.ceil((b - a) / 50), m = Math.ceil((d - c) / 50), U = (b - a) / n, W = (d - c) / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) map.areas.push({ k, own: 1, p: rect(a + i * U, a + (i + 1) * U, c + j * W, c + (j + 1) * W) }); };
    lay("plant", -420, -212, 88, 322); lay("pad", -194, LOT[0], 88, 150); lay("lot", ...LOT); lay("pad", LOT[0], -12, LOT[3], 150); lay("yard", -194, -12, 150, 322); lay("pad", FLAT[0] - 10, FLAT[0] + 10, FLAT[1] - 5, FLAT[1] + 5);
    // roads only connect where they share a corner, so the one it comes off of gets one there
    const drive = (u0, v0, u1, v1, w) => { const [x, y] = xy(u0, v0), q = [r1(x), r1(y)]; let hit = null; for (const r of map.roads) { if (r.x !== "place") continue; for (let j = 0; j + 3 < r.p.length; j += 2) { const [a, b, c, d] = r.p.slice(j, j + 4), L = (c - a) ** 2 + (d - b) ** 2, t = ((x - a) * (c - a) + (y - b) * (d - b)) / L, e = Math.hypot(a + (c - a) * t - x, b + (d - b) * t - y); if (t > 0.02 && t < 0.98 && e < 1.5 && (!hit || e < hit.e)) hit = { r, j, e }; } } if (hit) { hit.r.p.splice(hit.j + 2, 0, ...q); map.roads.push({ c: 7, w, k: 14408406, x: "place", p: [...q, ...xy(u1, v1).map(r1)] }); } };
    drive(-60, 76, -60, 90, 8); drive(-130, 76, -130, 90, 8); drive(0, 205, -30, 205, 9); drive(-204, 205, -176, 205, 9); drive(0, 266, -30, 266, 9);
  }
  // the west half, out of refinery.js's parts. it asks for this once, after it's done with its own, so nothing over there moves
  function plan({ frame, unit, cooling, boiler, flare, rack, ball, drum, heater, tube, put, box, pipe, platform, lamp, pool, prop, colors: { WHITE, CREAM, ZINC, FOIL, STEEL, RUST, CRETE, DARK } }) {
    const f = frame(...O, A), P = l => l.flatMap(q => f(...q)); unit(...f(-364, 122), A, 98, 58, 40); unit(...f(-262, 122), A, 94, 58, 34);
    rack(P([[-418, 162], [-188, 162]]), { lv: 3, w: 7 }); rack(P([[-418, 240], [-300, 240], [-216, 240]])); rack(P([[-306, 158], [-306, 236]]), { fans: 1 });
    for (let i = 0; i < 3; i++) ball(...f(-398 + i * 34, 200), 9.5); boiler(...f(-262, 288), A); cooling(...f(-362, 294), A, 5); flare(...f(-412, 258), 62, 3.8);
    { const g = frame(...f(-318, 270), A); heater(g, 0, 0, 7, 12, 10, 40); } for (const [u, v] of [[-404, 178], [-370, 178], [-336, 178]]) drum(f, u, v, 1.4, 1.5, 12, WHITE);
    // the tanks out back. the black ones are what makes a tire black, and they've made everything else out there black too
    for (let i = 0; i < 3; i++) { const q = f(-172 + i * 27, 296), r = 10.5, h = 11; tube(...q, 0, r, h, i % 2 ? CREAM : WHITE); put("dome", ...q, h, r, 1.6, r, WHITE); platform(...q, h + 1.2, 2, { n: 2 }); const a = f(-172 + i * 27, 285), b = f(-172 + i * 27, 276); pipe([...a, 0.9], [...b, 0.9], 0.3, FOIL); }
    for (let i = 0; i < 5; i++) { const q = f(-86 + i * 13.5, 296); tube(...q, 0, 4.6, 5, STEEL); tube(...q, 4.9, 5, 17, DARK); put("dome", ...q, 21.9, 5, 2.2, 5, DARK); platform(...q, 21.4, 5.9, { n: 3 }); } for (const e of [-3, 3]) box(...f(-59, 296 + e), 24.6, 62, 0.4, 0.5, A, ZINC); box(...f(-59, 296), 24.3, 62, 6, 0.3, A, ZINC); for (const u of [-88, -59, -30]) box(...f(u, 296), 21, 0.6, 5, 3.4, A, STEEL);
    pipe([...f(-59, 296), 26], [...f(-59, 250), 15], 1.1, ZINC); pipe([...f(-144, 280), 6], [...f(-144, 252), 6], 0.4, RUST);
    for (const u of [-172, -118, -64, -30]) for (const v of [204, 264]) pool(...f(u, v), 9, 24, 1); for (const [u, v] of [[-240, 176], [-240, 232], [-380, 262], [-120, 102], [-60, 102], [-172, 104]]) { tube(...f(u, v), 0, 0.16, 11, ZINC, { lit: 0 }); lamp(...f(u, v), 11.1, 1.5, false); pool(...f(u, v), 11, 26, 0); }
    [["barrel", 0x222222], ["pallet", 0xa58a62], ["spool", 0x9a7a50], ["dumpster", 0x3a3a3a], ["crate", 0x9a8a6a], ["barrel", 0xb8402a]].forEach(([k, col], i) => { for (let j = 0; j < 5; j++) prop(k, ...f(-178 + j * 33 + i * 4.5, i % 2 ? 258.5 : 200 + i * 0.4), i * 1.3 + j, col); });
  }
  // once a block: the lights, and no trees growing up through the pipes
  function place(c) {
    if (!near(c)) return; c.trees = c.trees.filter(t => !under(t.x, t.y)); const lamp = (u, v, z, wall, rgb) => { if (here(c, u, v)) c.lamps.push({ ...at(u, v), z, wall, lot: 1, rgb }); }, W = [1.5, 1.35, 1.1];
    for (const [a, b, m, d] of SHED) for (let i = 0; i < 6; i++) lamp(a + (b - a) * (i + 0.5) / 6, (m + d) / 2, H + 9, 30, [2.1, 1.9, 1.6]); for (const e of [-1, 1]) { lamp(FLAT[0] - 5, FLAT[1] + e * 7, 5, 18, W); lamp(FLAT[0] + 5, FLAT[1] + e * 7, 5, 18, W); lamp(SIGN[0] + e * 6, SIGN[1], 12, 18, W); } lamp(-67, 118, 5, 16, W); lamp(-262, 206, 9, 26, W);
  }

  // ---------------------------------------------------------------- what it looks like
  const UP = [0, 1, 0], RED = [0.62, 0.05, 0.035], INK = [0.05, 0.048, 0.05], WT = [0.92, 0.9, 0.84], RUB = [0.055, 0.055, 0.06], GR = [0.5, 0.51, 0.52], LIT = [3.3, 3.1, 2.7], NEON = [3.6, 0.22, 0.14], WALL = [1.12, 1.1, 1.04];
  const words = (b, t, u, v, h, wide, f, col, o = {}) => { const k = Math.min(wide / LETTERING.wide(t), (o.tall || 9) / 6), [x, y] = xy(u, v); LETTERING.write(b, t, (e, z) => [x + f[1] * e * k, h + z * k, y - f[0] * e * k], [f[0], 0, f[1]], col, o.w || 0.45); };
  const FRONT = [-V[0], -V[1]], TOWN = D, HOUSTON = [-D[0], -D[1]];
  const tools = b => { const S = CROWBAR.shaper(b, at, D, V), flat = (t, u, v, h, wide, col, w = 0.55, tall = 1) => { const k = wide / LETTERING.wide(t); LETTERING.write(b, t, (x, y) => S.P(u + x * k, h, v - y * k * tall).slice(0, 3), UP, col, w); }, slab = (a, e, c, d, h, col) => b.quad(S.P(a, h, c), S.P(e, h, c), S.P(e, h, d), S.P(a, h, d), UP, col); return { ...S, flat, slab }; };
  function shapes({ walls, deck, bump, backs, shopfront, kit, bucket, mul, CELL }) {
    const shed = (b, S, two) => { b.ownSign = 1; b.signY = H; S.wall = "metal"; S.wc = WALL; S.pm = "metal"; walls(b.p, 0, H, "metal", WALL, 3.2, 3, false); deck(b, b.p, H, 0.7, "metal", WALL, two ? GR : RED, S.R, { units: 0, roof: "metal", rc: [1.15, 1.13, 1.08] }); b.flatY = 0; for (const E of S.Es) { backs(b, S, E, 2 + E.i % 2, { col: two ? GR : RED }); bump(E, 0, E.l, H - 2.4, H - 0.9, 0, 0.08, two ? GR : RED); } };
    return {
      [NAME](b, S) {
        const h = b.h, F = S.Es.reduce((m, e) => e.nx * V[0] + e.ny * V[1] < m.nx * V[0] + m.ny * V[1] ? e : m), l = F.l; b.ownSign = 1; b.signY = h; S.wall = "stucco"; S.wc = WALL; S.pm = "stucco"; walls(b.p, 0, h, "stucco", WALL, 3.2, 3, false); deck(b, b.p, h, 0.9, "stucco", WALL, RED, S.R, { units: 5 });
        shopfront(b, F, l / 2 - 9, l / 2 + 9, 3.2, 7, { pier: mul(WALL, 0.8), pm: "stucco", doors: 2 }); for (const E of S.Es) { if (E !== F && E.l < 30) backs(b, S, E, 3); bump(E, 0, E.l, h - 0.5, h + 0.1, 0, 0.2, RED); if (E.l > 30) { const n = 14; for (let i = 0; i < n; i++) { const a = l * i / n + 0.35, z = l * (i + 1) / n - 0.35; kit(E, a, z, 4.5, 6.4, 0.05, CELL.strip, undefined, i * 3 % 9); if (E !== F || a < l / 2 - 10 || z > l / 2 + 10) kit(E, a, z, 1.1, 2.9, 0.05, CELL.strip, undefined, i * 5 % 9); } bump(E, 0, E.l, 3.6, 4, 0, 0.16, GR); } }
        bump(F, l / 2 - 10, l / 2 + 10, 3.35, 3.8, 0, 4.4, RED); for (const u of [-9.4, 9.4]) bump(F, l / 2 + u - 0.25, l / 2 + u + 0.25, 0, 3.35, 3.7, 4.2, WT);
        const k = bucket("kit"), m = (OFFICE[0] + OFFICE[1]) / 2, v = OFFICE[2]; words(k, BIG, m, v - 4.5, 4.85, 15, FRONT, NEON, { w: 0.6 }); for (const e of [-6, 0, 6]) { const q = tools(k); q.limb([m + e, 3.7, v - 4.2], [m + e, 5.6, v - 0.1], 0.06, 0.06, GR, 5); } words(k, "IT'S BEEN ONE OF THOSE MONTHS", m - 21, v - 0.12, 7.05, 16, FRONT, INK); words(k, "ASK ABOUT NEXT MONTH", m + 21, v - 0.12, 7.05, 12, FRONT, INK);
      },
      // the name, big enough to read from a plane. the plane's got tires too, so
      [LONG](b, S) { shed(b, S, 0); const k = bucket("kit"), q = tools(k), [a, e, c, d] = SHED[0], m = (a + e) / 2; q.flat(BIG, m, (c + d) / 2, H + 0.12, 146, RED, 0.62, 1.25); for (const [f, v] of [[FRONT, c - 0.14], [V, d + 0.14]]) { words(k, BIG, m, v, H - 1.62, 13, f, WT, { w: 0.55, tall: 1.05 }); words(k, "ROUND WHEN THEY LEAVE", m - 52, v, H - 1.62, 22, f, WT, { tall: 0.95 }); words(k, "WARRANTY ENDS AT THE GATE", m + 52, v, H - 1.62, 26, f, WT, { tall: 0.95 }); } },
      // the other roof. it's this month. they're all crossed off and there's still a week left
      [MONTH](b, S) {
        shed(b, S, 1); const k = bucket("kit"), q = tools(k), [a, e, c, d] = SHED[1], m = (a + e) / 2, h = H + 0.11, x0 = m - 42, y0 = c + 9.4, w = 12, t = 5.6; q.slab(x0 - 1, x0 + 85, c + 1.6, d - 1.6, h, WT); q.slab(x0 - 1, x0 + 85, c + 1.6, c + 8.4, h + 0.03, RED); q.flat("THIS MONTH", m, c + 5, h + 0.07, 40, WT, 0.6);
        for (let i = 0; i <= 7; i++) q.slab(x0 + i * w - 0.15, x0 + i * w + 0.15, y0, y0 + 5 * t, h + 0.04, INK); for (let j = 0; j <= 5; j++) q.slab(x0, x0 + 7 * w, y0 + j * t - 0.15, y0 + j * t + 0.15, h + 0.04, INK);
        for (let i = 0; i < 31; i++) { const u = x0 + (i % 7 + 0.5) * w, v = y0 + ((i / 7 | 0) + 0.5) * t; q.flat(String(i + 1), u - 3.6, v - 1, h + 0.05, i > 8 ? 2.6 : 1.1, INK, 0.5); q.flat("X", u + (i * 7 % 3 - 1) * 0.4, v, h + 0.09, 5.6, RED, 0.5, 0.72); } q.flat("WE'LL GET", x0 + 4.9 * w, y0 + 4.27 * t, h + 0.06, 18, INK, 0.5); q.flat("EM NEXT ONE", x0 + 4.9 * w, y0 + 4.73 * t, h + 0.06, 18, INK, 0.5);
        for (const [f, v] of [[FRONT, c - 0.14], [V, d + 0.14]]) { words(k, "RETURNS", m - 40, v, H - 1.62, 10, f, WT, { tall: 1.05 }); words(k, "MORE RETURNS", m + 40, v, H - 1.62, 17, f, WT, { tall: 1.05 }); }
      },
    };
  }
  // the biggest tire in texas, and it's flat. it's 11 meters across, or it was
  function flatOne(b) {
    const [u0, v0] = FLAT, q = tools(b), R = 5.5, cy = 3.95, N = 56, prof = [[2.7, 1.25], [3, 1.72], [3.9, 1.86], [4.8, 1.8], [5.3, 1.5], [R, 1.05], [R, 0]], PR = [...prof, ...prof.slice(0, -1).reverse().map(([r, w]) => [r, -w])];
    const spot = (t, r, w) => { const y = cy + r * Math.sin(t), low = clamp((1.9 - y) / 1.9, 0, 1.6); return [u0 + Math.cos(t) * r * (1 + low * 0.05), Math.max(0.32, y), v0 + w * (1 + low * 0.5)]; };
    const nrm = PR.map((_, i) => { const a = PR[Math.max(0, i - 1)], z = PR[Math.min(PR.length - 1, i + 1)], dr = z[0] - a[0], dw = z[1] - a[1], l = Math.hypot(dr, dw) || 1; return [-dw / l, dr / l]; });
    for (let i = 0; i < N; i++) for (let j = 0; j + 1 < PR.length; j++) { const t0 = i / N * TAU, t1 = (i + 1) / N * TAU, g = (t, m) => [q.P(...spot(t, ...PR[m])), q.V(Math.cos(t) * nrm[m][0], Math.sin(t) * nrm[m][0], nrm[m][1])], z = [g(t0, j), g(t1, j), g(t1, j + 1), g(t0, j + 1)]; q.quad(z.map(e => e[0]), z.map(e => e[1]), RUB); }
    for (let i = 0; i < N; i++) for (const e of [-1, 1]) { const t = (i + (e > 0 ? 0.5 : 0)) / N * TAU; if (Math.sin(t) < -0.6) continue; const a = spot(t, R + 0.12, e * 1.45), z = spot(t + 0.03, R + 0.12, e * 0.2); q.limb(a, z, 0.17, 0.17, RUB.map(v => v * 1.35), 4); }      // what's left of the tread
    for (const e of [-1, 1]) { const w = e * 1.05, ring = (r, z) => Array.from({ length: 28 }, (_, i) => [u0 + Math.cos(i / 28 * TAU) * r, cy + Math.sin(i / 28 * TAU) * r, v0 + z]), n = q.V(0, 0, e), A_ = ring(2.72, e * 1.3), B = ring(2.3, w), K = ring(0.75, w), T = ring(0.6, e * 1.35);
      for (let i = 0; i < 28; i++) { const j = (i + 1) % 28, s = i % 4 === 3; for (const [a, z, col] of [[A_, B, GR], [B, K, s ? INK : [0.42, 0.42, 0.43]], [K, T, GR]]) q.quad([q.P(...a[i]), q.P(...a[j]), q.P(...z[j]), q.P(...z[i])], [n, n, n, n], col); b.tri(q.P(u0, cy, v0 + e * 1.35), q.P(...T[i]), q.P(...T[j]), n, RED); } for (let i = 0; i < 5; i++) { const t = i / 5 * TAU + 0.3; if (i === 2) continue; q.blob(u0 + Math.cos(t) * 1.15, cy + Math.sin(t) * 1.15, v0 + w + e * 0.05, 0.14, 0.14, 0.14, WT, 6, 4); }      // one lug nut short
      LETTERING.write(b, BIG, (x, y) => { const k = 0.25, t = x * k / 4, r = 4 + y * k; return q.P(u0 + e * Math.sin(t) * r, cy + Math.cos(t) * r, v0 + e * 1.93).slice(0, 3); }, n, WT, 0.55); }
    // there's your problem
    { const t = 0.72, p = r => [u0 + Math.cos(t) * r, cy + Math.sin(t) * r, v0 + 0.25]; q.limb(p(4.8), p(7.9), 0.26, 0.26, [0.62, 0.63, 0.65], 10); q.limb(p(7.9), p(8.2), 0.85, 0.85, [0.62, 0.63, 0.65], 14); q.limb(p(8.2), p(8.22), 0.85, 0.02, [0.62, 0.63, 0.65], 14); }
  }
  // every time a block gets built: the flat one, the sign, and what falls over
  function raise(c, { loose, box, bucket, solid }) {
    if (!near(c)) return; const kit = bucket("kit"), q = tools(kit), B = (u, v, h, w, t, d, col) => { const p = at(u, v); box(p.x, h, p.y, w, t, d, A, "kit", col); }, put = (k, u, v, hw, hl, ht, draw, o) => { if (!here(c, u, v)) return; const p = at(u, v); loose(k, p.x, p.y, A, hw, hl, ht, draw, o); }, board = (u, v, w, h0, lines, f = FRONT, bg = WT) => put("sign", u, v, w / 2, 0.15, h0 + lines.length * 0.8 + 0.4, () => { const T = lines.length * 0.8 + 0.35; for (const e of [-1, 1]) B(u + e * (w / 2 - 0.3), v, 0, 0.14, h0 + 0.1, 0.14, GR); B(u, v, h0, w, T, 0.12, bg); lines.forEach((t, i) => words(kit, t, u, v - 0.09, h0 + T - 0.58 - i * 0.8, w - 0.7, f, i ? INK : RED, { tall: 0.52 })); }, { keep: 0.8, hard: 2, col: WT });
    if (here(c, ...FLAT)) { const [u, v] = FLAT, p = at(u, v); B(u, v, 0, 17, 0.34, 6.4, [0.7, 0.69, 0.66]); flatOne(kit); solid(p.x, p.y, 4.6, 1.9, A, 0, 10); }
    board(FLAT[0], FLAT[1] - 6, 7.4, 1, ["THE BIGGEST TIRE IN TEXAS", "IT HAD ONE JOB"]);
    // for anybody going by on i-10. one side for houston, one for town
    if (here(c, ...SIGN)) { const [u, v] = SIGN; for (const e of [-1, 1]) B(u, v + e * 5.4, 0, 0.7, 9.2, 0.7, GR); B(u, v, 9, 0.75, 8, 18, INK); for (const [f, e] of [[HOUSTON, -1], [TOWN, 1]]) {  B(u + e * 0.4, v, 13.55, 0.14, 3.2, 17.5, RED); words(kit, BIG, u + e * 0.5, v, 15.15, 14.5, f, LIT, { w: 0.62, tall: 2.2 }); words(kit, e < 0 ? "TIRES GOOD FOR" : "GOOD FOR 30 DAYS", u + e * 0.5, v, 12.3, 16, f, LIT, { w: 0.55, tall: 1.25 }); words(kit, e < 0 ? "ABOUT 30 DAYS" : "28 IN FEBRUARY", u + e * 0.5, v, 10.35, 16, f, LIT, { w: 0.55, tall: 1.25 }); } }
    board(-22, 84.6, 6.4, 0.9, ["DELIVERIES IN BACK", "EXCUSES UP FRONT"]); board(-160, 84.6, 6.4, 0.9, ["SYNTHETIC RUBBER", "REAL SMELL"]); board(-232, 84.6, 6.4, 0.9, ["NO SMOKING", "THAT'S OUR JOB"]); board(-262, 179, 7, 1, ["THE GOOD ONES"]); board(-262, 211, 7, 1, ["THE OTHER ONES"]);
    // tires. two rows of good ones, and everything else
    const stack = (u, v, n, s) => put("tires", u, v, 0.62, 0.62, n * 0.34, () => { for (let i = 0; i < n; i++) { const e = Math.sin(s * 7 + i * 2.3) * 0.07, h = i * 0.34, m = [u + e, 0, v + e * 0.6], p = y => [m[0], h + y, m[2]]; q.limb(p(0.03), p(0.09), 0.5, 0.6, RUB, 10); q.limb(p(0.09), p(0.26), 0.6, 0.6, RUB.map(k => k * 1.25), 10); q.limb(p(0.26), p(0.33), 0.6, 0.48, RUB, 10); if (i === n - 1) { q.limb(p(0.33), p(0.334), 0.48, 0.32, RUB, 10); q.limb(p(0.2), p(0.204), 0.34, 0.01, [0.02, 0.02, 0.02], 10); } } }, { keep: 0.93, hard: 0.7, col: RUB });
    for (let i = 0; i < 6; i++) stack(-270 + i * 3, 184, 5, i); for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) if ((i * 5 + j * 3) % 7) stack(-284 + i * 5.5 + Math.sin(i * 3 + j) * 0.5, 215.5 + j * 3.2, 2 + (i * 7 + j * 5) % 5, i * 9 + j);
  }

  // you can smell it from the road. once in a while somebody says so
  const SAY = ["what is that smell? oh. badmonth.", "smells like a burnout and nobody's even moving.", "badmonth. they make tires. sort of.", "roll the window up. it's the plant.", "smells like money. somebody else's."]; let t = 0, wait = 0, was = false, n = Math.random() * SAY.length | 0;
  hooks.step.push(dt => { wait -= dt; if ((t -= dt) > 0) return; t = 0.5; if (DEMO.on || STRESS.on || GAME.S.stars || GAME.S.dead || GAME.S.busted || MISSIONS.cur) return; const [u, v] = uv(car.x, car.y), on = u > -460 && u < 40 && v > -60 && v < 360; if (on && !was && wait <= 0) { wait = 240; HUD.chat(SAY[n++ % SAY.length], 4); } was = on; });
  return { NAME, C, O, D, at, uv, build, plan, place, shapes, raise, under };
})();
