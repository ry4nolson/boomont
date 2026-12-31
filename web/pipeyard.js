// the second plumber's crack supply, on the corner of boobie and mlk. ryan asked for it: the big fenced lot, racks of pipe, and a sign that says we LOVE layin' pipe.
// the building was already on the map, a long metal one along crockpot street. this puts the yard back around it, laid out like it looks from the air: a big concrete lot on the mlk side,
// dirt and more pipe out back. where the gates are and what's on which rack is our guess. mlk itself doesn't get touched, everything's behind the fence.
// no pictures: the signs are letters made of shapes (LETTERING), except LOVE, that one's plumbed.
"use strict";
const PIPEYARD = (() => {
  const NAME = FLAGS.PIPE, LM = "pipe yard";
  // u runs along crockpot street away from mlk, v runs along mlk toward boobie. 0, 0 is the corner of the building closest to crockpot and mlk, and it's 75.8 by 34.1
  const O = [-380.9, 806.7], U_ = [0.7399, -0.6727], V_ = [0.6727, 0.7399], A = Math.atan2(U_[1], U_[0]), L = 75.8, D = 34.1, H = 7.7;
  const at = (u, v) => ({ x: O[0] + U_[0] * u + V_[0] * v, y: O[1] + U_[1] * u + V_[1] * v }), uv = (x, y) => [(x - O[0]) * U_[0] + (y - O[1]) * U_[1], (x - O[0]) * V_[0] + (y - O[1]) * V_[1]], rect = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]].flatMap(([u, v]) => { const p = at(u, v); return [p.x, p.y]; });
  const C = at(L / 2, D / 2), W = -8, E = 92, S = 90, LANE = 66, GATE = [25, 37], BACK = [60, 72], SIGN = [-12.6, 92];      // the fence, the lane through the middle, and where the gates are: one on boobie, one on jailed doctor
  const here = (c, u, v) => { const p = at(u, v); return Math.floor(p.x / 250) === c.i && Math.floor(p.y / 250) === c.j; }, near = c => Math.hypot(c.i * 250 + 125 - C.x, c.j * 250 + 125 - C.y) < 330;
  const yard = (x, y, e = 0) => { const [u, v] = uv(x, y); return u > W - e && u < E + e && v > (u > L ? 0 : D) - e && v < S + e; }, under = (x, y) => yard(x, y, 2);

  // ---------------------------------------------------------------- before the map gets indexed: the building gets its name, the ground, and a way through
  function build(map) {
    const b = map.buildings.find(q => inPoly(C.x, C.y, q.p)); if (!b) return; Object.assign(b, { lm: LM, h: H }); delete b.c;
    const lay = (k, u0, u1, v0, v1) => map.areas.push({ k, own: 1, p: rect(u0, u1, v0, v1) }); lay("pad", W, 20, D, S); lay("pad", 20, 42, D, S); lay("gravel", 42, L, D, S); lay("gravel", L, E, 0, 45); lay("gravel", L, E, 45, S); lay("clear", W - 2, E + 2, -2, S + 2);
    const m = (GATE[0] + GATE[1]) / 2, P = (u, v) => { const p = at(u, v); return [p.x, p.y].map(k => Math.round(k * 10) / 10); }, a = tie(map, "Bowie Street", ...Object.values(at(m, S + 9))), z = tie(map, "Holmes Avenue", ...Object.values(at(E + 8, LANE)));
    if (a && z) map.roads.push({ c: 7, w: 7, k: 14408406, x: "place", p: [...a, ...P(m, S), ...P(m, LANE + 6), ...P(m + 1.8, LANE + 1.8), ...P(m + 6, LANE), ...P(E, LANE), ...z] });
  }
  // roads only connect where they share a corner, so this puts one in the closest road with that name. the showroom uses it too
  const tie = (map, n, x, y) => { let hit = null; for (const r of map.roads) { if (map.names[r.n] !== n) continue; for (let j = 0; j + 3 < r.p.length; j += 2) { const [a, b, c, d] = r.p.slice(j, j + 4), t = ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2), q = [a + (c - a) * t, b + (d - b) * t], e = Math.hypot(q[0] - x, q[1] - y); if (t > 0.02 && t < 0.98 && e < 14 && (!hit || e < hit.e)) hit = { r, j, e, q: q.map(k => Math.round(k * 10) / 10) }; } } if (hit) hit.r.p.splice(hit.j + 2, 0, ...hit.q); return hit && hit.q; };
  // where cars park. nose in to the building, then two rows back to back
  const PARK = [...[1.5, 4.5, 7.5, 21, 24, 27].map(u => [u, 40.6, 0]), ...[0, 3, 6, 9, 12, 15, 18].flatMap(u => [[u, 55.4, Math.PI], [u, 60.8, 0]])], TRUCKS = [46, 53, 67];
  // once a block: no trees in the lot, the lights, the cars and what's lying around
  function place(c, prop) {
    if (!near(c)) return; c.trees = c.trees.filter(t => !under(t.x, t.y)); for (const k of ["autoSpots", "lotSpots", "lotLamps"]) if (c[k]) c[k] = c[k].filter(s => !(Array.isArray(s) ? yard(s[0], s[1], 1) : yard(s.x, s.y, 1)));
    const lamp = (u, v, z, wall, rgb) => { if (here(c, u, v)) c.lamps.push({ ...at(u, v), z, wall, lot: 1, rgb }); }, put = (k, u, v, a, col, s = 1) => { if (!here(c, u, v)) return; const q = at(u, v); prop(k, q.x, q.y, 0, A + a, col); c.props[c.props.length - 1].s = s; }, WARM = [1.3, 1.15, 0.85];
    for (const [u, v] of [[-5.5, 58], [22, 58], [44, 76], [66, 57], [88, 76], [86, 22]]) { put("lotlamp", u, v, u < 0 ? 0 : Math.PI, 0x55585c); lamp(u + (u < 0 ? 1.5 : -1.5), v, 8.4, 24, WARM); } for (const u of [14, 46, 60, 70]) lamp(u, D + 2, 5, 13, [1.5, 1.35, 1]); for (const e of [-2, 2]) lamp(SIGN[0], SIGN[1] + e * 0.6, 12.3, 19, [1.2, 1.1, 1]);
    c.lotSpots = c.lotSpots || []; PARK.forEach(([u, v, a], i) => { if (i * 7 % 10 < 7 && here(c, u, v)) c.lotSpots.push({ ...at(u, v), a: A + a }); }); for (const u of TRUCKS) if (here(c, u, D + 5.4)) c.lotSpots.push({ ...at(u, D + 5.4), a: A, t: "truck", used: false });
    [["pallet", 36, 36.5], ["pallet", 38, 36.4], ["spool", 41, 37], ["spool", 60, 37], ["pallet", 73, 36.6], ["dumpster", 80, 2.8], ["pallet", 84, 2.6], ["pallet", 86.2, 2.8], ["spool", 89.4, 6], ["spool", 89.4, 9], ["spool", 89.2, 12]].forEach(([k, u, v], i) => put(k, u, v, i * 0.13 % 0.3, { pallet: 0xffffff, spool: 0x9a7a50, dumpster: 0x1f4a6b }[k]));
  }

  // ---------------------------------------------------------------- what it looks like
  const UP = [0, 1, 0], BLUE = [0.035, 0.12, 0.42], GOLD = [0.95, 0.5, 0.03], WT = [0.95, 0.94, 0.9], LIT = [3, 2.9, 2.6], ST = [0.5, 0.52, 0.54], INK = [0.06, 0.06, 0.065], YEL = [1, 0.68, 0.06], WALL = [1.06, 1.08, 1.1], COPPER = [2.4, 0.78, 0.26], HOLE = [0.02, 0.02, 0.022];
  const HERE = { at, U_, V_, A };      // the showroom's got its own
  // what's on the racks. the teal's sewer, the white's everything else
  const KIND = { teal: [0.03, 0.42, 0.36], white: [0.9, 0.9, 0.86], blue: [0.05, 0.22, 0.6], gray: [0.42, 0.44, 0.46], black: [0.06, 0.06, 0.07], copper: [0.72, 0.3, 0.13] };
  const tools = (bucket, box, { at, U_, V_, A } = HERE) => { const b = bucket("kit"), q = CROWBAR.shaper(b, at, U_, V_), B = (u, v, h, w, t, d, col) => { const p = at(u, v); box(p.x, h, p.y, w, t, d, A, "kit", col); };
    // words, one letter at a time, so a skinny letter doesn't leave a hole. s is meters to a square, f is 1 to be read from the boobie side and -1 from the crockpot side
    const SLIM = { i: 1.6, l: 1.6, " ": 2.4, "'": 1.6, I: 2.6 }, wide = t => [...t].reduce((n, k) => n + (SLIM[k] ?? 4) + 1.5, -1.5), line = (t, put, n, col, w = 0.5) => { let x = -wide(t) / 2; for (const k of t) { const m = SLIM[k] ?? 4; if (k !== " ") LETTERING.write(b, k, (a, y) => put(x + m / 2 + a, y), n, col, w); x += m + 1.5; } }, stand = (t, u, v, h, W, f, col, w) => { const s = W / wide(t); line(t, (a, y) => q.P(u + a * s * f, h + y * s, v).slice(0, 3), [V_[0] * f, 0, V_[1] * f], col, w); }, flat = (t, u, v, h, W, col, w) => { const s = W / wide(t); line(t, (a, y) => q.P(u + a * s, h, v - y * s).slice(0, 3), UP, col, w); };
    // a piece of pipe you can see down the end of
    const pipe = (u0, u1, v, h, r, col, K = 6) => { q.limb([u0, h, v], [u1, h, v], r, r, col, K); for (const [e, s] of [[u0, -1], [u1, 1]]) { q.limb([e, h, v], [e + s * 0.004, h, v], r, r * 0.76, col.map(k => k * 0.8), K); q.limb([e + s * 0.004, h, v], [e + s * 0.005, h, v], r * 0.76, 0.004, HOLE, K); } };
    return { b, B, stand, flat, pipe, ...q }; };
  function shapes({ walls, deck, band, backs, shopfront, bucket, box, kit, bump, lean, CELL: K }) {
    return { [LM](b, S) {
      const { B, b: k, flat, P } = tools(bucket, box), dir = E => [E.nx * U_[0] + E.ny * U_[1], E.nx * V_[0] + E.ny * V_[1]], F = S.Es.find(e => dir(e)[1] > 0.9), M = S.Es.find(e => dir(e)[0] < -0.9), run = u => F.ux * U_[0] + F.uy * U_[1] > 0 ? u : F.l - u, door = (u, hw, h0, h1, cell, col) => kit(F, run(u) - hw, run(u) + hw, h0, h1, 0.06, cell, col);
      S.wall = "metal"; S.wc = WALL; S.pm = "metal"; walls(b.p, 0, H, "metal", WALL, 3.2, 3, false); deck(b, b.p, H, 0.35, "metal", WALL, BLUE, S.R, { units: 0, bare: 1, clean: 1, roof: "metal", rc: [0.98, 1, 1.03] }); b.flatY = 0; b.painted = 1; b.signMax = 18; band(b.p, 0, 1.1, 0.06, BLUE, "kit", false); band(b.p, H - 0.5, H - 0.1, 0.07, GOLD);
      for (const e of S.Es) if (e !== F && e !== M) backs(b, S, e, 3 + e.i, { col: BLUE });
      // the counter's at the mlk end. the rest of the wall is roll up doors
      { const a = run(9.5), z = run(19.5), u0 = Math.min(a, z), u1 = Math.max(a, z); shopfront(b, F, u0, u1, 2.9, 7, { pier: WALL, pm: "metal", doors: 1 }); lean(F, u0 - 0.6, u1 + 0.6, 0, 3.7, 2.6, 3.2, "metal", BLUE, GOLD, 0.2); F.res.push([u0, u1]); }
      for (const u of [32, 39, 46, 53, 60, 67]) { door(u, 1.9, 0.05, 4.2, K.rollup, [0.92, 0.94, 0.97]); for (const e of [-2.1, 2.1]) B(u + e, D + 0.4, 0, 0.22, 1.1, 0.22, YEL); B(u, D + 0.14, 4.25, 4.1, 0.22, 0.26, BLUE); }
      // the roof: the ridge, the clear panels that let the light in, and both names for whoever's looking straight down
      B(L / 2, D / 2, H + 0.02, L - 1.4, 0.16, 0.7, ST); for (let u = 5; u < L - 3; u += 9.4) for (const v of [4.6, D - 4.6]) k.quad(P(u - 0.5, H + 0.05, v - 3.2), P(u + 0.5, H + 0.05, v - 3.2), P(u + 0.5, H + 0.05, v + 3.2), P(u - 0.5, H + 0.05, v + 3.2), UP, [0.86, 0.92, 0.95]);
      flat("PLUMBER'S CRACK SUPPLY", L / 2, 12, H + 0.09, 62, BLUE, 0.62); flat("we LOVE layin' pipe", L / 2, 23.6, H + 0.09, 56, [0.62, 0.2, 0.05], 0.62);
    } };
  }
  // LOVE, in copper. every line's a pipe and every corner's a fitting. x and y are on the same 4 by 6 grid the other letters use
  const LOVE = [[[0, 6], [0, 0], [4, 0]], [[0, 1.2], [0, 4.8], [1.2, 6], [2.8, 6], [4, 4.8], [4, 1.2], [2.8, 0], [1.2, 0], [0, 1.2]], [[0, 6], [2, 0], [4, 6]], [[4, 6], [0, 6], [0, 0], [4, 0]], [[0, 3], [3.4, 3]]], SLOT = [0, 1, 2, 3, 3];
  // every time a block gets built: the fence, the racks and the sign. all of it comes down if you hit it
  function raise(c, { loose, box, bucket }) {
    if (!near(c)) return; const { b, B, stand, pipe, limb, blob, P } = tools(bucket, box), put = (k, u, v, a, hw, hl, ht, draw, o) => { if (!here(c, u, v)) return; const p = at(u, v); loose(k, p.x, p.y, A + a, hw, hl, ht, draw, o); };
    // chain link, eight feet, with the three wires on top leaning out
    const T = 2.45, WIRE = [0.62, 0.64, 0.66], side = (u0, v0, u1, v1, out) => { const n = Math.max(1, Math.round(Math.hypot(u1 - u0, v1 - v0) / 4)), w = Math.hypot(u1 - u0, v1 - v0) / n, du = (u1 - u0) / n, dv = (v1 - v0) / n; for (let i = 0; i < n; i++) { const a = [u0 + du * i, v0 + dv * i], z = [a[0] + du, a[1] + dv]; put("yardfence", (a[0] + z[0]) / 2, (a[1] + z[1]) / 2, Math.atan2(dv, du), w / 2, 0.08, T + 0.3, () => {
      for (const p of i === n - 1 ? [a, z] : [a]) { limb([p[0], 0, p[1]], [p[0], T, p[1]], 0.05, 0.05, WIRE, 6); limb([p[0], T, p[1]], [p[0] + out[0] * 0.3, T + 0.32, p[1] + out[1] * 0.3], 0.022, 0.022, WIRE, 4); } limb([a[0], T, a[1]], [z[0], T, z[1]], 0.028, 0.028, WIRE, 4); for (const e of [0.1, 0.2, 0.3]) limb([a[0] + out[0] * e, T + e * 1.06, a[1] + out[1] * e], [z[0] + out[0] * e, T + e * 1.06, z[1] + out[1] * e], 0.011, 0.011, WIRE, 3);
      const g = 0.2, Q = (p, h, s) => [...P(p[0], h, p[1]).slice(0, 3), s, h / g], N = [U_[0] * out[0] + V_[0] * out[1], 0, U_[1] * out[0] + V_[1] * out[1]]; bucket("chain").quad(Q(a, 0.06, 0), Q(z, 0.06, w / g), Q(z, T, w / g), Q(a, T, 0), N, WIRE);
    }, { keep: 0.88, hard: 3, col: WIRE }); } };
    side(0, D, W, D, [0, -1]); side(W, D, W, S, [-1, 0]); side(W, S, GATE[0], S, [0, 1]); side(GATE[1], S, E, S, [0, 1]); side(E, S, E, BACK[1], [1, 0]); side(E, BACK[0], E, 0, [1, 0]); side(E, 0, L, 0, [0, -1]);
    // the gates are always open. they slide, so they're parked along the fence
    side(GATE[1] + 0.4, S - 0.5, GATE[1] + 10.4, S - 0.5, [0, -1]); side(E - 0.5, BACK[0] - 0.4, E - 0.5, BACK[0] - 10.4, [-1, 0]);
    // a rack: three posts, arms out both sides, and a pile of pipe on every one. the big stuff's on the bottom
    const rack = (u, v, l) => put("piperack", u, v, 0, 3.05, 1.15, 3.6, () => {
      for (const e of [-2.3, 0, 2.3]) { B(u + e, v, 0, 0.16, 3.6, 0.2, BLUE); for (const h of [0.22, 1.42, 2.6]) B(u + e, v, h, 0.1, 0.1, 2.2, GOLD); }
      l.forEach((k, j) => { const r = [0.2, 0.13, 0.09][j], n = [2, 3, 4][j], h0 = [0.32, 1.52, 2.7][j]; for (const s of [-1, 1]) for (let row = 0; row < 2; row++) for (let i = 0; i < n - row; i++) { const e = Math.sin(u * 3 + i * 5 + j * 7 + row) * 0.1; pipe(u - 3 + e, u + 3 + e, v + s * (0.17 + r + i * r * 2.04 + row * r), h0 + r + row * r * 1.74, r, KIND[k]); } });
    }, { keep: 0.72, hard: 4, col: BLUE });
    const MIX = [["teal", "white", "white"], ["teal", "teal", "blue"], ["black", "gray", "copper"], ["teal", "white", "gray"], ["gray", "blue", "white"], ["teal", "teal", "white"]]; let n = 0;
    for (const u of [5.5, 12.3, 19.1]) rack(u, 85.8, MIX[n++ % 6]); for (const u of [51.5, 58.3, 65.1, 71.9, 78.7, 85.5]) rack(u, 85.8, MIX[n++ % 6]); for (const u of [45.5, 52.3, 59.1, 72.5, 79.3]) rack(u, 77.4, MIX[n++ % 6]); for (const u of [51, 57.8, 73, 79.8]) rack(u, 52.6, MIX[n++ % 6]);
    // a pile on the ground, chocked, and the ones that are too big for a rack
    for (const [u, v, k] of [[84, 44, "teal"], [84, 36, "white"], [84, 28, "teal"]]) put("pipepile", u, v, 0, 3.05, 1.35, 1.7, () => { const r = 0.3; for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) pipe(u - 3, u + 3, v + (i - (3 - j) / 2) * r * 2.02, r + 0.1 + j * r * 1.75, r, KIND[k], 10); for (const e of [-2.2, 2.2]) { B(u + e, v, 0, 0.14, 0.1, 2.7, [0.5, 0.36, 0.2]); for (const s of [-1, 1]) B(u + e, v + s * 1.3, 0, 0.14, 0.42, 0.12, [0.5, 0.36, 0.2]); } }, { keep: 0.7, hard: 4, col: KIND[k] });
    for (let i = 0; i < 4; i++) { const v = 10 + i * 2.6, u = 82, r = 0.95, CR = [0.6, 0.58, 0.54]; put("culvert", u, v, 0, 1.3, r, r * 2, () => { const K = 18; limb([u - 1.25, r, v], [u + 1.25, r, v], r, r, CR, K); for (const s of [-1, 1]) { limb([u + s * 1.25, r, v], [u + s * 1.255, r, v], r, r * 0.8, CR.map(k => k * 0.85), K); limb([u + s * 1.255, r, v], [u + s * 1.258, r, v], r * 0.8, 0.01, HOLE, K); } }, { keep: 0.6, hard: 5, col: CR }); }
    // at the gate
    put("sign", GATE[0] - 1.9, S + 1, 0, 1.35, 0.1, 2.1, () => { const u = GATE[0] - 1.9, v = S + 1; for (const e of [-1.1, 1.1]) B(u + e, v, 0, 0.09, 2.1, 0.09, ST); B(u, v, 1, 2.7, 1.1, 0.08, WT); stand("DELIVERIES", u, v + 0.06, 1.8, 2.3, 1, BLUE, 0.6); stand("IN THE REAR", u, v + 0.06, 1.3, 2.3, 1, BLUE, 0.6); }, { keep: 0.94, hard: 1, col: WT });
    // the sign. it's on the corner where both streets see it, one side for each way on mlk
    { const [u, v] = SIGN, w = 9.6, h0 = 12.4, h = 6.6; put("bigsign", u, v, 0, w / 2, 0.4, h0 + h, () => {
      for (const e of [-2.4, 2.4]) { limb([u + e, 0, v], [u + e, h0 + 0.3, v], 0.28, 0.24, ST, 12); limb([u + e, 0, v], [u + e, 0.3, v], 0.45, 0.45, ST, 12); } B(u, v, h0, w, h, 0.5, [0.05, 0.17, 0.58]); B(u, v, h0 - 0.2, w + 0.3, 0.22, 0.7, GOLD); B(u, v, h0 + h, w + 0.3, 0.22, 0.7, GOLD);
      for (const f of [1, -1]) { stand("we", u, v + f * 0.27, h0 + 5.9, 1.9, f, LIT, 0.55); stand("layin' pipe", u, v + f * 0.27, h0 + 1.15, 7.6, f, LIT, 0.55);
        const s = 0.42, X = (j, x, y) => [u + f * ((SLOT[j] - 1.5) * 5.4 + x - 2) * s, h0 + 2.05 + y * s, v + f * 0.5]; LOVE.forEach((l, j) => l.forEach((p, i) => { const a = X(j, ...p); blob(...a, 0.27, 0.27, 0.27, COPPER.map(k => k * 0.8), 10, 6); if (l[i + 1]) limb(a, X(j, ...l[i + 1]), 0.2, 0.2, COPPER, 10); })); }
    }, { keep: 0.55, hard: 7, col: BLUE, legs: [-2.4, 2.4].map(e => [e, 0, 0.24, 0.24]) }); }
  }
  return { NAME, LM, C, SIGN, GATE, LANE, PARK, at, uv, yard, under, build, place, shapes, raise, tie, tools };
})();
