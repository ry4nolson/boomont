// the first plumber's crack supply, the one out on the feeder. ryan says it's the showroom, so the front lot's full of what they sell: toilets on both sides of the walk to the door,
// two whole bathrooms with no house around them, a row of appliances, and one huge toilet.
// the building and its signs were already there and don't get touched. what's out front, where it sits and the little signs are our guess.
// no pictures, it's all shapes. everything falls over, and the huge one's plumbed (`smash` in game.js)
"use strict";
const SHOWROOM = (() => {
  // u runs north along the front of the store, v runs out toward the feeder. 0, 0 is the corner by the crawfish place, the door's at DOOR
  const O = [-1415.5, -397.3], U_ = [-0.0213, -0.99977], V_ = [0.99977, -0.0213], A = Math.atan2(U_[1], U_[0]), DOOR = 6.5, L = 56.3, EDGE = 11.2, LANE = 8.4;
  const at = (u, v) => ({ x: O[0] + U_[0] * u + V_[0] * v, y: O[1] + U_[1] * u + V_[1] * v }), uv = (x, y) => [(x - O[0]) * U_[0] + (y - O[1]) * U_[1], (x - O[0]) * V_[0] + (y - O[1]) * V_[1]], rect = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]].flatMap(([u, v]) => { const p = at(u, v); return [p.x, p.y]; });
  const C = at(DOOR, 6), BIG = [19.4, 6], HUGE = 9.5, here = c => Math.floor(C.x / 250) === c.i && Math.floor(C.y / 250) === c.j, yard = (x, y, e = 0) => { const [u, v] = uv(x, y); return u > -5.8 - e && u < L + e && v > -e && v < EDGE + e; };
  const PARK = [32.5, 35.5, 38.5, 41.5, 44.5, 47.5, 50.5, 53.5].map(u => [u, 3.2]);

  // before the map gets indexed: concrete out front, and a lane from the feeder to the side street so you can pull in
  function build(map) {
    map.areas.push({ k: "pad", own: 1, p: rect(-5.8, 27, 0, EDGE) }, { k: "pad", own: 1, p: rect(27, L, 0, EDGE) }, { k: "clear", own: 1, p: rect(-6, L + 1, -0.5, EDGE) });
    const P = (u, v) => { const p = at(u, v); return [p.x, p.y].map(k => Math.round(k * 10) / 10); }, a = PIPEYARD.tie(map, "Eastex Freeway Frontage Road", ...P(36, 19)), z = PIPEYARD.tie(map, undefined, ...P(L + 8, LANE));
    if (a && z) map.roads.push({ c: 7, w: 5, k: 14408406, x: "place", p: [...a, ...P(36, 12), ...P(36.6, 9.8), ...P(38.6, LANE), ...P(L, LANE), ...z] });
  }
  function place(c, prop) {
    if (Math.hypot(c.i * 250 + 125 - C.x, c.j * 250 + 125 - C.y) > 330) return; c.trees = c.trees.filter(t => !yard(t.x, t.y, 1)); for (const k of ["autoSpots", "lotSpots", "lotLamps"]) if (c[k]) c[k] = c[k].filter(s => !(Array.isArray(s) ? yard(s[0], s[1], 1.5) : yard(s.x, s.y, 1.5))); if (!here(c)) return;
    c.lotSpots = c.lotSpots || []; PARK.forEach(([u, v], i) => { if (i * 7 % 10 < 6) c.lotSpots.push({ ...at(u, v), a: A }); });
    const lamp = (u, v, z, wall, rgb, lot) => c.lamps.push({ ...at(u, v), z, wall, lot, rgb });      // lot draws the bulb. the rest is just light, there's nothing up there to hang a bulb on
    { const q = at(29.5, 10.4); prop("lotlamp", q.x, q.y, 0, A - Math.PI / 2, 0x55585c); for (const e of [-1.2, 1.2]) lamp(29.5 + e, 10.4, 8.6, 24, [0.95, 0.86, 0.68], 1); }
    lamp(DOOR, 5, 3.2, 14, [1.6, 1.4, 1.05]); lamp(BIG[0], 10.6, 1.2, 14, [1.5, 1.7, 2]); lamp(-1.8, 5.5, 3, 12, [1.4, 1.3, 1.1]); lamp(12.7, 5.6, 3, 11, [1.4, 1.3, 1.1]);
  }

  // ---------------------------------------------------------------- what's for sale
  const WT = [0.93, 0.93, 0.9], BONE = [0.86, 0.78, 0.6], PINK = [0.9, 0.42, 0.46], AVO = [0.3, 0.38, 0.12], HARV = [0.78, 0.46, 0.08], MINT = [0.38, 0.72, 0.58], BABY = [0.36, 0.6, 0.82], BK = [0.05, 0.05, 0.06], ST = [0.5, 0.52, 0.54], CH = [0.75, 0.77, 0.8], GOLD = [1.15, 0.68, 0.1], COPPER = [0.85, 0.34, 0.14], BLUE = [0.035, 0.12, 0.42], WATER = [0.05, 0.42, 0.62], WOOD = [0.42, 0.24, 0.11], GLASS = [0.07, 0.1, 0.13];
  function raise(c, { loose, box, bucket }) {
    if (!here(c)) return; const { b, B, stand, limb: pipe } = PIPEYARD.tools(bucket, box, { at, U_, V_, A });
    // a spot to build one thing in. t turns it, 0 looks at the feeder. a goes across, h goes up, n comes out the front, and s blows the whole thing up
    const spot = (u, v, t = 0, s = 1) => {
      const k = Math.cos(t), j = Math.sin(t), X = U_.map((q, i) => q * k - V_[i] * j), Z = V_.map((q, i) => q * k + U_[i] * j), o = at(u, v), to = (a, n) => ({ x: o.x + X[0] * a + Z[0] * n, y: o.y + X[1] * a + Z[1] * n }), q = CROWBAR.shaper(b, to, X, Z), S = p => p.map(e => e * s);
      return {
        t: A - t, box: (a, h, n, w, tall, d, col) => { const p = to(a * s, n * s); box(p.x, h * s, p.y, w * s, tall * s, d * s, A - t, "kit", col); }, limb: (p, e, r0, r1, col, K = 8) => q.limb(S(p), S(e), r0 * s, r1 * s, col, K), blob: (a, h, n, x, y, z, col, K = 10, J = 6) => q.blob(a * s, h * s, n * s, x * s, y * s, z * s, col, K, J),
        dot: (a, h, n, r, col, K = 12) => q.limb(S([a, h, n]), S([a, h, n + 0.006]), r * s, 0.0005 * s, col, K),
        // anything that's round from above but longer one way. every ring is [how high, half across, half front to back, how far forward]. go up the outside and down the inside
        oval: (l, col, K = 14) => { for (let i = 0; i + 1 < l.length; i++) { const f = (r, w) => { const e = w / K * TAU, x = Math.cos(e), z = Math.sin(e); return q.P((r[4] || 0) * s + x * r[1] * s, r[0] * s, (r[3] + z * r[2]) * s); }, dh = l[i + 1][0] - l[i][0], dr = (l[i + 1][1] + l[i + 1][2] - l[i][1] - l[i][2]) / 2, m = Math.max(l[i][1], l[i][2]) || 1, N = w => { const e = w / K * TAU; return q.V(Math.cos(e) * dh * l[i][2] / m, -dr, Math.sin(e) * dh * l[i][1] / m); }; for (let w = 0; w < K; w++) q.quad([f(l[i], w), f(l[i], w + 1), f(l[i + 1], w + 1), f(l[i + 1], w)], [N(w), N(w + 1), N(w + 1), N(w)], col); } },
      };
    };
    const put = (k, g, u, v, hw, hl, ht, draw, o) => { const p = at(u, v); loose(k, p.x, p.y, g.t, hw, hl, ht, () => draw(g), { low: 0.06, ...o }); };
    const john = (g, col, seat = col, K = 12) => {
      g.oval([[0, 0.13, 0.2, 0.02], [0.05, 0.125, 0.19, 0.02], [0.16, 0.1, 0.15, 0], [0.26, 0.14, 0.2, 0.06], [0.36, 0.19, 0.26, 0.11], [0.4, 0.195, 0.27, 0.12]], col, K); g.oval([[0.4, 0.2, 0.278, 0.12], [0.425, 0.2, 0.278, 0.12], [0.435, 0.185, 0.258, 0.12], [0.435, 0.14, 0.2, 0.12], [0.4, 0.13, 0.188, 0.12]], seat, K);
      g.oval([[0.4, 0.13, 0.188, 0.12], [0.31, 0.105, 0.15, 0.11]], col.map(k => k * 0.9), K); g.oval([[0.31, 0.105, 0.15, 0.11], [0.31, 0, 0, 0.11]], WATER, K);
      g.box(0, 0.28, -0.2, 0.34, 0.11, 0.2, col); g.box(0, 0.39, -0.25, 0.44, 0.35, 0.18, col); g.box(0, 0.74, -0.25, 0.47, 0.035, 0.21, col.map(k => k * 0.96)); g.blob(0, 0.665, -0.125, 0.19, 0.235, 0.016, seat, K + 2, K / 2); for (const e of [-0.08, 0.08]) g.box(e, 0.42, -0.13, 0.04, 0.04, 0.05, CH); g.limb([-0.16, 0.68, -0.15], [-0.16, 0.68, -0.135], 0.022, 0.022, CH, 8); g.limb([-0.16, 0.68, -0.133], [-0.07, 0.665, -0.133], 0.011, 0.014, CH, 6);
    };

    // toilets, both sides of the walk, looking at whoever's coming in
    [WT, PINK, BONE, AVO, BABY].forEach((col, i) => { const v = 3 + i * 1.45; for (const s of [-1, 1]) { const u = DOOR + s * 2.75, k = s < 0 ? col : [HARV, WT, MINT, BK, WT][i]; put("toilet", spot(u, v, -s * Math.PI / 2), u, v, 0.24, 0.36, 0.9, g => john(g, k, i === 1 && s > 0 ? WOOD : k), { keep: 0.96, hard: 0.8, col: k }); } });
    // the gold one gets a stage
    put("toilet", spot(12.7, 8), 12.7, 8, 0.8, 0.8, 1.3, g => { g.oval([[0, 0.85, 0.85, 0], [0.2, 0.85, 0.85, 0], [0.2, 0.62, 0.62, 0], [0.42, 0.62, 0.62, 0], [0.42, 0, 0, 0]], BLUE, 20); const up = spot(12.7, 7.95); const lift = { ...up, box: (a, h, ...r) => up.box(a, h + 0.42, ...r), limb: (p, q, ...r) => up.limb([p[0], p[1] + 0.42, p[2]], [q[0], q[1] + 0.42, q[2]], ...r), blob: (a, h, ...r) => up.blob(a, h + 0.42, ...r), oval: (l, ...r) => up.oval(l.map(([h, ...q]) => [h + 0.42, ...q]), ...r) }; john(lift, GOLD, GOLD, 16); }, { keep: 0.88, hard: 2, col: GOLD });
    // the huge one. there's water in it
    put("bigtoilet", spot(...BIG, 0, HUGE), BIG[0], BIG[1] - 0.2, 0.235 * HUGE, 0.36 * HUGE, 0.9 * HUGE, g => john(g, WT, WT, 32), { keep: 0.5, hard: 7, col: WT });

    // appliances, two rows, some of them brand new since 1974
    const KIND = {
      washer: (g, col) => { g.box(0, 0.02, 0, 0.68, 0.9, 0.66, col); g.box(0, 0.92, -0.27, 0.68, 0.15, 0.12, col); g.dot(0, 0.47, 0.331, 0.23, CH, 16); g.dot(0, 0.47, 0.338, 0.18, GLASS, 16); for (const e of [-0.2, 0, 0.2]) g.dot(e, 1, -0.209, 0.035, BK, 8); },
      dryer: (g, col) => { g.box(0, 0.02, 0, 0.68, 0.9, 0.66, col); g.box(0, 0.92, -0.27, 0.68, 0.15, 0.12, col); g.box(0, 0.3, 0.33, 0.46, 0.46, 0.03, col.map(k => k * 0.85)); g.box(0.17, 0.48, 0.355, 0.03, 0.12, 0.03, CH); g.dot(0.2, 1, -0.209, 0.045, BK, 8); },
      stove: (g, col) => { g.box(0, 0.02, 0, 0.76, 0.88, 0.64, col); g.box(0, 0.9, -0.28, 0.76, 0.2, 0.08, col); g.box(0, 0.36, 0.32, 0.5, 0.26, 0.02, GLASS); g.limb([-0.3, 0.72, 0.36], [0.3, 0.72, 0.36], 0.015, 0.015, CH, 6); for (const a of [-0.18, 0.18]) for (const n of [-0.12, 0.15]) g.oval([[0.9, 0.095, 0.095, n, a], [0.915, 0.095, 0.095, n, a], [0.915, 0, 0, n, a]], BK, 10); for (const e of [-0.28, -0.14, 0.14, 0.28]) g.dot(e, 0.82, 0.321, 0.028, BK, 8); },
      fridge: (g, col) => { g.box(0, 0.04, 0, 0.84, 1.72, 0.62, col); g.box(0, 0.06, 0.34, 0.83, 1.1, 0.07, col); g.box(0, 1.18, 0.34, 0.83, 0.57, 0.07, col); g.box(0, 1.155, 0.32, 0.83, 0.03, 0.05, BK); g.box(-0.34, 0.75, 0.395, 0.03, 0.36, 0.04, CH); g.box(-0.34, 1.22, 0.395, 0.03, 0.26, 0.04, CH); },
      heater: (g, col) => { g.oval([[0, 0.27, 0.27, 0], [1.45, 0.27, 0.27, 0], [1.5, 0.22, 0.22, 0], [1.5, 0, 0, 0]], col, 16); g.box(0, 0.75, 0.262, 0.2, 0.32, 0.02, GOLD); g.box(0, 0.2, 0.25, 0.16, 0.16, 0.05, BK); for (const e of [-0.11, 0.11]) g.limb([e, 1.48, 0], [e, 1.78, 0], 0.018, 0.018, COPPER, 6); },
    };
    [[["fridge", HARV], ["stove", HARV], ["fridge", AVO], ["stove", AVO], ["heater", WT], ["heater", ST]], [["washer", WT], ["dryer", WT], ["washer", ST], ["dryer", ST], ["stove", ST], ["fridge", ST]]].forEach((r, j) => r.forEach(([k, col], i) => { const u = 10.7 + i * 0.98, v = j ? 4.2 : 1.25; put("appliance", spot(u, v), u, v, 0.38, 0.35, k === "fridge" ? 1.76 : k === "heater" ? 1.6 : 1.05, g => KIND[k](g, col), { keep: 0.9, hard: 1.6, col }); }));

    // a bathroom, minus the house
    const bath = (u, v, col, wall, shower) => put("bathroom", spot(u, v), u, v, 1.7, 1.4, 2.2, g => {
      g.box(0, 0, 0, 3.4, 0.1, 2.8, WT); for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) g.box(-1.488 + i * 0.425, 0.1, -1.167 + j * 0.467, 0.425, 0.006, 0.467, col.map(k => k * 0.55));
      g.box(0, 0.1, -1.34, 3.4, 2.1, 0.12, wall); g.box(0, 0.1, -1.27, 3.4, 1, 0.03, col); g.box(0, 1.1, -1.26, 3.4, 0.05, 0.05, WT); g.box(-1.64, 0.1, -0.35, 0.12, 2.1, 1.9, wall); g.box(-1.57, 0.1, -0.35, 0.03, 1, 1.9, col);
      if (shower) { g.box(-1, 0.1, -0.7, 1.1, 0.12, 1.1, WT); g.limb([-1.55, 2.02, -0.18], [-0.46, 2.02, -0.18], 0.016, 0.016, CH, 6); g.limb([-0.46, 2.02, -0.18], [-0.46, 2.02, -1.26], 0.016, 0.016, CH, 6); for (let i = 0; i < 8; i++) g.box(-0.46 + (i % 2) * 0.03, 0.24, -1.2 + i * 0.13, 0.03, 1.77, 0.13, i % 2 ? WT : col); for (let i = 0; i < 3; i++) g.box(-0.55 - i * 0.13, 0.24, -0.18 + (i % 2) * 0.03, 0.13, 1.77, 0.03, i % 2 ? WT : col); g.limb([-1.1, 1.95, -1.25], [-1.1, 1.88, -1], 0.014, 0.014, CH, 6); g.limb([-1.1, 1.88, -1], [-1.1, 1.83, -0.97], 0.02, 0.08, CH, 10); }
      else { for (const a of [-1.3, -0.72]) for (const n of [-0.9, 0.2]) g.blob(a + (a < -1 ? 0.06 : -0.02), 0.17, n, 0.05, 0.08, 0.05, GOLD, 8, 5); g.oval([[0.18, 0.2, 0.52, -0.35, -1], [0.3, 0.31, 0.7, -0.35, -1], [0.62, 0.36, 0.8, -0.35, -1], [0.66, 0.4, 0.85, -0.35, -1], [0.68, 0.39, 0.83, -0.35, -1], [0.66, 0.34, 0.76, -0.35, -1], [0.54, 0.32, 0.72, -0.35, -1]], col, 20); g.oval([[0.54, 0.32, 0.72, -0.35, -1], [0.54, 0, 0, -0.35, -1]], WATER, 20); g.limb([-1, 0.5, -1.16], [-1, 0.86, -1.16], 0.02, 0.02, CH, 6); g.limb([-1, 0.86, -1.16], [-1, 0.8, -0.98], 0.02, 0.02, CH, 6);
        g.blob(-0.96, 0.59, -0.1, 0.07, 0.055, 0.1, [1, 0.72, 0.03], 8, 6); g.blob(-0.96, 0.67, -0.04, 0.045, 0.045, 0.045, [1, 0.72, 0.03], 8, 6); g.blob(-0.96, 0.665, 0.01, 0.025, 0.012, 0.03, [1, 0.3, 0.02], 6, 4); }      // the duck's not for sale
      g.box(1.05, 0.1, -1, 0.9, 0.78, 0.5, WOOD); g.box(1.05, 0.88, -1, 0.96, 0.05, 0.56, WT); g.oval([[0.93, 0.24, 0.17, -0.97, 1.05], [0.95, 0.22, 0.155, -0.97, 1.05], [0.935, 0.18, 0.12, -0.97, 1.05], [0.935, 0, 0, -0.97, 1.05]], col, 12); g.limb([1.05, 0.92, -1.2], [1.05, 1.1, -1.2], 0.015, 0.015, CH, 6); g.limb([1.05, 1.1, -1.2], [1.05, 1.07, -1.05], 0.015, 0.015, CH, 6); for (const e of [-0.22, 0.22]) g.box(1.05 + e, 0.5, -0.74, 0.03, 0.12, 0.03, CH); g.box(1.05, 1.22, -1.26, 0.76, 0.86, 0.04, GOLD); g.box(1.05, 1.27, -1.235, 0.66, 0.76, 0.02, [0.55, 0.7, 0.8]);
      const t = spot(u + 0.12, v - 0.78), up = { ...t, box: (a, h, ...r) => t.box(a, h + 0.1, ...r), limb: (p, q, ...r) => t.limb([p[0], p[1] + 0.1, p[2]], [q[0], q[1] + 0.1, q[2]], ...r), blob: (a, h, ...r) => t.blob(a, h + 0.1, ...r), oval: (l, ...r) => t.oval(l.map(([h, ...q]) => [h + 0.1, ...q]), ...r) }; john(up, col); g.oval([[0.11, 0.42, 0.28, 0.25, 0.3], [0.125, 0.4, 0.26, 0.25, 0.3], [0.125, 0, 0, 0.25, 0.3]], wall, 14);
    }, { keep: 0.8, hard: 3, col });
    bath(0.6, 3.6, PINK, [0.95, 0.86, 0.72], 0); bath(-3.7, 3.6, MINT, [0.86, 0.9, 0.84], 1);

    // over the walk, held up by what else
    { const v = 10.6, w = 2.6; put("showsign", spot(DOOR, v), DOOR, v, w, 0.14, 4.1, () => { for (const e of [-w, w]) { pipe([DOOR + e, 0, v], [DOOR + e, 4.1, v], 0.1, 0.1, COPPER, 10); pipe([DOOR + e, 0, v], [DOOR + e, 0.14, v], 0.17, 0.17, COPPER, 10); pipe([DOOR + e, 2.8, v], [DOOR + e, 3, v], 0.13, 0.13, COPPER, 10); } pipe([DOOR - w - 0.1, 4.08, v], [DOOR + w + 0.1, 4.08, v], 0.1, 0.1, COPPER, 10); B(DOOR, v, 2.95, w * 2 - 0.3, 0.98, 0.1, BLUE); stand("SHOWROOM", DOOR, v + 0.06, 3.44, 4.4, 1, [1.5, 1.45, 1.3], 0.55); stand("THANKS FOR GOING", DOOR, v - 0.06, 3.44, 4.5, -1, [1.5, 1.45, 1.3], 0.55); }, { keep: 0.9, hard: 2, col: BLUE, legs: [-w, w].map(e => [e, 0, 0.13, 0.13]) }); }
    { const u = 10.4, v = 9.9; put("sign", spot(u, v), u, v, 0.8, 0.06, 1.7, () => { for (const e of [-0.65, 0.65]) B(u + e, v, 0, 0.07, 1.7, 0.07, WOOD); B(u, v, 0.62, 1.6, 1.08, 0.05, WT); ["PLEASE DON'T", "TEST THE", "TOILETS"].forEach((t, i) => stand(t, u, v + 0.035, 1.48 - i * 0.32, [1.4, 0.95, 0.9][i], 1, i < 2 ? BLUE : [0.7, 0.04, 0.03], 0.6)); }, { keep: 0.96, hard: 0.8, col: WT }); }
    // the lines for the cars. h is just over the concrete
    for (let i = 0; i < 9; i++) B(31 + i * 3, 3, 0.062, 0.1, 0.006, 4.6, [0.85, 0.84, 0.78]);
  }
  return { C, DOOR, BIG, EDGE, LANE, PARK, at, uv, yard, build, place, raise };
})();
