// the big boomont sign, out on i-10 west of town, in front of the visitors center. somebody on tiktok asked where it was and ryan spelled it: BoOmOnT.
// every letter's on its own little cart and goes over by itself. one of the o's is texas, like the real one. the building's ours and so's what it says on it.
// it's right across the street from fraud park, on the town side. u runs along i-10 toward town, v runs away from it. the letters are cut out by LETTERING.carve, no pictures.
"use strict";
const BIGSIGN = (() => {
  const NAME = "big boomont sign", O = [-2074.5, 3004.3], D = [0.9247, -0.3808], V = [-D[1], D[0]], at = (u, v) => ({ x: O[0] + D[0] * u + V[0] * v, y: O[1] + D[1] * u + V[1] * v }), A = Math.atan2(D[1], D[0]), xy = (u, v) => { const p = at(u, v); return [p.x, p.y]; }, rect = (a, b, c, d) => [...xy(a, c), ...xy(b, c), ...xy(b, d), ...xy(a, d)];
  // turned some toward whoever's coming in from houston. U is the way you read it, N is out the front
  const C = at(204, 47), T = 0.6, co = Math.cos(T), si = Math.sin(T), U = [-D[0] * co + V[0] * si, -D[1] * co + V[1] * si], N = [-V[0] * co - D[0] * si, -V[1] * co - D[1] * si], AU = Math.atan2(U[1], U[0]), spot = (u, n) => ({ x: C.x + U[0] * u + N[0] * n, y: C.y + U[1] * u + N[1] * n });
  const TALL = 6, DEEP = 1.1, SEAT = 0.62, GAP = 0.45, HOUSE = [184, 218, 80, 94], LOT = [112, 156, 64, 90];
  const ck = (x, y) => Math.floor(x / 250) + "," + Math.floor(y / 250), near = c => Math.hypot(c.i * 250 + 125 - C.x, c.j * 250 + 125 - C.y) < 400;

  // ---------------------------------------------------------------- the letters. 1 is as tall as a big one
  const arc = (x, y, rx, ry, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [x + Math.cos(t) * rx, y + Math.sin(t) * ry]; }).flat(), ring = (x, y, rx, ry) => arc(x, y, rx, ry, 0, 345, 23);
  const TX = [-103.04, 36.5, -100, 36.5, -100, 34.56, -99.2, 34.3, -98.6, 34.15, -98.1, 34.13, -97.2, 33.85, -96.6, 33.88, -95.5, 33.9, -94.9, 33.7, -94.04, 33.55, -94.04, 32, -93.55, 31.2, -93.7, 30.6, -93.7, 30.1, -93.85, 29.7, -94.7, 29.4, -95.3, 28.9, -96.4, 28.35, -97.2, 27.7, -97.4, 27.2, -97.15, 25.95, -98.2, 26.05, -99.1, 26.4, -99.5, 27.5, -100.3, 28.3, -100.7, 29.1, -101.4, 29.77, -102.3, 29.88, -102.7, 29.7, -103.15, 28.98, -104, 29.3, -104.5, 29.65, -104.9, 30.6, -106, 31.4, -106.62, 31.85, -106.62, 32, -103.06, 32], tx = (lon, lat) => [(lon + 106.62) * 0.857 / 10, (lat - 25.95) / 10];
  const LETTERS = [
    { w: 0.74, col: [0.62, 0.04, 0.15], rims: [[0, 0, ...arc(0.44, 0.275, 0.3, 0.275, -90, 60, 8), ...arc(0.42, 0.765, 0.27, 0.235, -60, 90, 8), 0, 1], [0.2, 0.17, ...arc(0.42, 0.275, 0.11, 0.105, -90, 90, 6), 0.2, 0.38], [0.2, 0.63, ...arc(0.4, 0.73, 0.09, 0.1, -90, 90, 6), 0.2, 0.83]] },
    { w: 0.66, col: [0.03, 0.12, 0.55], rims: [ring(0.33, 0.34, 0.33, 0.34), ring(0.33, 0.34, 0.14, 0.15)] },
    { w: 0.86, col: [0.06, 0.45, 0.09], rims: [ring(0.43, 0.5, 0.43, 0.5), ring(0.43, 0.5, 0.2, 0.27)] },
    { w: 0.98, col: [0.62, 0.02, 0.09], rims: [[0, 0, 0.18, 0, ...arc(0.29, 0.4, 0.11, 0.11, 180, 0, 6), 0.4, 0, 0.58, 0, ...arc(0.69, 0.4, 0.11, 0.11, 180, 0, 6), 0.8, 0, 0.98, 0, ...arc(0.76, 0.46, 0.22, 0.22, 0, 90, 6), 0.66, 0.67, 0.57, 0.62, 0.47, 0.67, 0.4, 0.68, 0, 0.68]] },
    { w: 1.12, col: [0.02, 0.13, 0.5], texas: 1, rims: [TX.flatMap((v, i) => i % 2 ? [] : tx(v, TX[i + 1]))] },
    { w: 0.6, col: [0.1, 0.52, 0.5], rims: [[0, 0, 0.18, 0, ...arc(0.3, 0.4, 0.12, 0.12, 180, 0, 6), 0.42, 0, 0.6, 0, ...arc(0.36, 0.44, 0.24, 0.24, 0, 90, 6), 0, 0.68]] },
    { w: 0.74, col: [0.32, 0.6, 0.03], rims: [[0.26, 0, 0.48, 0, 0.48, 0.79, 0.74, 0.79, 0.74, 1, 0, 1, 0, 0.79, 0.26, 0.79]] },
  ];
  { let u = -(LETTERS.reduce((s, l) => s + l.w * TALL, 0) + GAP * (LETTERS.length - 1)) / 2; for (const l of LETTERS) { l.u = u; l.mid = u + l.w * TALL / 2; u += l.w * TALL + GAP; } }
  const HALF = -LETTERS[0].u;

  // ---------------------------------------------------------------- before the map gets indexed: the building, what's on the ground, and the way in off convenience fee road
  function build(map) {
    const pad = (k, p) => map.areas.push({ k, own: 1, p }), sq = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]].flatMap(([u, n]) => { const p = spot(u, n); return [p.x, p.y]; });
    map.buildings.push({ p: rect(...HOUSE), h: 5.6, t: 2, lm: NAME }); pad("clear", rect(104, 236, 28, 104)); pad("lot", rect(...LOT)); pad("pad", rect(LOT[1], HOUSE[1], 70, HOUSE[2])); pad("pad", sq(-HALF - 1.5, HALF + 1.5, -2, 4));
    const [x, y] = xy(0, 76); let q = null, e = 2; for (const r of map.roads) if (r.x === "fraud") for (let i = 0; i < r.p.length; i += 2) { const d = Math.hypot(r.p[i] - x, r.p[i + 1] - y); if (d < e) { e = d; q = [r.p[i], r.p[i + 1]]; } }
    if (q) map.roads.push({ c: 7, w: 8, k: 14408406, x: "fraud", p: [...q, ...xy(58, 77), ...xy(LOT[0] + 3, 77)] });
  }
  function place(c) {
    if (!near(c)) return; c.trees = c.trees.filter(t => { const dx = t.x - C.x, dy = t.y - C.y, u = 204 + dx * D[0] + dy * D[1], v = 47 + dx * V[0] + dy * V[1]; return !(u > 100 && u < 238 && v > 12 && v < 104 || u > 0 && u < 110 && v > 69 && v < 85); });
    for (const [u, v, s] of [[176, 90, 1.3], [174, 101, 1.1], [226, 88, 1.25], [229, 100, 1], [199, 101, 1.2], [213, 102, 0.9]]) { const p = at(u, v); if (ck(p.x, p.y) === c.k) c.trees.push({ k: "oak", ...p, a: u, s, col: [0.16, 0.27, 0.09] }); }
    const lamp = (p, z, wall, rgb) => { if (ck(p.x, p.y) === c.k) c.lamps.push({ ...p, z, wall, lot: 1, rgb }); }; for (const u of [-14, -5, 5, 14]) lamp(spot(u, 5.5), 0.4, 18, [9, 8.2, 7]); lamp(at(201, 76), 4.6, 18, [2.4, 2.1, 1.7]);      // spotlights in the grass
  }

  // ---------------------------------------------------------------- the visitors center. tan walls, one big curved orange roof
  const TAN = [0.98, 0.84, 0.66], ROOF = [0.62, 0.24, 0.08], INK = [0.05, 0.045, 0.04], WT = [0.92, 0.9, 0.84], GR = [0.3, 0.31, 0.33];
  function shapes({ walls, bump, backs, shopfront, bucket, flat, mul }) {
    return { [NAME](b, S) {
      const h = b.h, [u0, u1, v0, v1] = HOUSE, m = (u0 + u1) / 2, F = S.Es.reduce((p, e) => e.nx * V[0] + e.ny * V[1] < p.nx * V[0] + p.ny * V[1] ? e : p); b.ownSign = 1; b.signY = h; S.wall = "stucco"; S.wc = TAN; S.pm = "stucco"; walls(b.p, 0, h, "stucco", TAN, 3.2, 3, false); flat(b.p, [], h, "kit", GR);
      shopfront(b, F, F.l / 2 - 5, F.l / 2 + 5, 3, 7, { pier: mul(TAN, 0.8), pm: "stucco", doors: 2 }); for (const E of S.Es) { if (E !== F) backs(b, S, E, 3); bump(E, 0, E.l, 0, 0.8, 0, 0.08, mul(TAN, 0.6)); }
      const k = bucket("kit"), P = (u, y, v) => { const [x, z] = xy(u, v); return [x, y, z, 0.125, 0.875]; }, K = 14, a = u0 - 2, z = u1 + 2, top = t => h + 0.1 + Math.sin(t * Math.PI) * 2.6, n = V.map(q => -q);
      for (let i = 0; i < K; i++) { const p = i / K, q = (i + 1) / K, U0 = a + (z - a) * p, U1 = a + (z - a) * q, h0 = top(p), h1 = top(q), s = (h1 - h0) / (U1 - U0), up = [-s * D[0], 1, -s * D[1]]; k.quad(P(U0, h0 + 0.35, v0 - 2.4), P(U1, h1 + 0.35, v0 - 2.4), P(U1, h1 + 0.35, v1 + 1), P(U0, h0 + 0.35, v1 + 1), up, i % 2 ? ROOF : mul(ROOF, 0.93)); k.quad(P(U0, h0, v0 - 2.4), P(U1, h1, v0 - 2.4), P(U1, h1, v1 + 1), P(U0, h0, v1 + 1), up.map(q => -q), mul(ROOF, 0.5));
        for (const [v, f] of [[v0 - 2.4, n], [v1 + 1, V]]) k.quad(P(U0, h0, v), P(U1, h1, v), P(U1, h1 + 0.35, v), P(U0, h0 + 0.35, v), [f[0], 0, f[1]], mul(ROOF, 0.75)); for (const [v, f] of [[v0, n], [v1, V]]) if (U1 > u0 && U0 < u1) { const c = q => Math.max(u0, Math.min(u1, q)), y = q => top((q - a) / (z - a)); k.quad(P(c(U0), h, v), P(c(U1), h, v), P(c(U1), y(c(U1)), v), P(c(U0), y(c(U0)), v), [f[0], 0, f[1]], mul(TAN, 0.62)); } }
      for (const [u, e] of [[u0, -1], [u1, 1]]) { const y = top((u - a) / (z - a)) + 0.02; k.quad(P(u, h, v0), P(u, h, v1), P(u, y, v1), P(u, y, v0), [D[0] * e, 0, D[1] * e], mul(TAN, 0.62)); }      // no daylight under the ends
      const w = 21 / LETTERING.wide("MISINFORMATION"); LETTERING.write(k, "MISINFORMATION", (x, y) => P(m - x * w, 4.35 + y * w, v0 - 0.14).slice(0, 3), [n[0], 0, n[1]], INK, 0.55);
    } };
  }

  // ---------------------------------------------------------------- what falls over
  function raise(c, { loose, box, bucket }) {
    if (!near(c)) return; const kit = bucket("kit"), S = CROWBAR.shaper(kit, spot, U, N), B = (u, n, h, w, t, d, col) => { const p = spot(u, n); box(p.x, h, p.y, w, t, d, AU, "kit", col); };
    for (const l of LETTERS) { const w = l.w * TALL, p = spot(l.mid, 0); if (ck(p.x, p.y) !== c.k) continue;
      loose("bigletter", p.x, p.y, AU, w / 2, DEEP / 2, SEAT + TALL * (l.rims[0].some((v, i) => i % 2 && v > 0.9) ? 1 : 0.68), () => {
        LETTERING.carve(kit, l.rims, (x, y, n) => S.P(l.u + x * TALL, SEAT + y * TALL, n), U, N, DEEP / 2, l.col, TALL, true);
        B(l.mid, 0, 0.36, w * 0.94, 0.24, 1.7, GR); for (const e of [-1, 1]) for (const n of [-0.6, 0.6]) { const u = l.mid + e * (w * 0.47 - 0.35); S.limb([u, 0.19, n - 0.1], [u, 0.19, n + 0.1], 0.19, 0.19, INK, 8); B(u, n, 0.19, 0.12, 0.2, 0.26, GR); }      // it's on wheels. nobody knows why
        if (l.texas) { for (const [x, y] of [[0.3, 0.36], [0.98, 0.3]]) S.limb([l.u + x * TALL, 0.6, 0], [l.u + x * TALL, SEAT + y * TALL + 0.3, 0], 0.11, 0.11, GR, 6);
          const [sx, sy] = tx(-94.75, 30.35); for (const e of [1, -1]) { const R = i => { const t = i / 10 * TAU, r = i % 2 ? 0.17 : 0.42; return S.P(l.u + sx * TALL + Math.sin(t) * r, SEAT + sy * TALL + Math.cos(t) * r, e * (DEEP / 2 + 0.03)); }, o = S.P(l.u + sx * TALL, SEAT + sy * TALL, e * (DEEP / 2 + 0.03)); for (let i = 0; i < 10; i++) kit.tri(o, R(i), R(i + 1), [N[0] * e, 0, N[1] * e], WT); } }      // you are here
      }, { keep: 0.55, hard: 5, col: l.col }); }
    { const p = at(170, 66), w = 5.2; if (ck(p.x, p.y) === c.k) loose("sign", p.x, p.y, A + Math.PI / 2, w / 2, 0.15, 2.8, () => { const put = (v, h, a, t, d, col) => { const q = at(170, 66 + v); box(q.x, h, q.y, a, t, d, A + Math.PI / 2, "kit", col); }; for (const e of [-1, 1]) put(e * 2.2, 0, 0.14, 1.1, 0.14, GR); put(0, 1, w, 1.8, 0.12, WT);
      [["TAKE YOUR PICTURE", 2.3, [0.62, 0.05, 0.035]], ["THERE'S NO GIFT SHOP", 1.45, INK]].forEach(([t, h, col]) => { const k = 4.6 / LETTERING.wide(t); LETTERING.write(kit, t, (x, y) => { const q = at(170 - 0.09, 66 + x * k); return [q.x, h + y * k, q.y]; }, [-D[0], 0, -D[1]], col, 0.5); }); }, { keep: 0.8, hard: 2, col: WT }); }
  }
  return { NAME, C, PIN: at(166, 76), at, spot, build, place, shapes, raise };
})();
