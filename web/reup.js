// where "boudin & backroads" happens (ryan wrote the mission): a dead end that's ours up off concord with the trap house on it, a gas station with a warmer out on 90, and ray's gravel lot on the wrong side of the tracks.
// none of it's a real place or anybody's house. this is only what has to be on the map before the game starts. what it all looks like and the job itself are in boudin.js, which comes down after the title.
"use strict";
const REUP = (() => {
  const STREET = "Helbig Road", STORE = "link in bio", TRAP = "the trap house", SHED = "ray's", LMS = new Set([STORE, TRAP, SHED]), R1 = v => Math.round(v * 10) / 10;
  // one of these a place. c is the middle of the building, N is the way the front faces, U is left if you're looking at it, w and d are half of each, h is how tall
  const lot = (x, y, N, w, d, h) => { const U = [-N[1], N[0]], at = (u, n) => ({ x: x + U[0] * u + N[0] * n, y: y + U[1] * u + N[1] * n, z: 0 }); return { x, y, N, U, w, d, h, at, a: Math.atan2(U[1], U[0]), out: Math.atan2(N[0], -N[1]), uv: (X, Y) => [(X - x) * U[0] + (Y - y) * U[1], (X - x) * N[0] + (Y - y) * N[1]], rect: (a, b, c, e) => [[b, c], [a, c], [a, e], [b, e]].flatMap(([u, n]) => { const p = at(u, n); return [p.x, p.y]; }) }; };
  const T = lot(-17, -1010, [1, 0], 6.4, 4.5, 2.9), G = lot(-3480, 1230, [0, 1], 9, 5.5, 3.6), W = lot(-3870, 1062, [0, -1], 17, 7, 5.6);
  const CUT = -3800, BACK = -4012, NORTH = 1086, DRIVE = -3902;      // x of the shortcut and of the dirt road that goes around, y of the dirt road north of the tracks, x of ray's driveway
  const PADS = [[T, 7.6, 11.4, -3, 16.6, "pad"], [G, -19, 19, -7.5, 34, "pad"], [W, -36, 18, 7, 29, "ind"]], HOMES = [[-19, -955, 13, 9], [-20, -1062, 12, 9], [-22, -1106, 11, 10], [26, -947, 10, 11], [27, -990, 13, 9], [26, -1034, 11, 9], [27, -1078, 12, 10], [24, -1124, 13, 9]];
  let cut = null;
  function build(map) {
    if (map.id) return; const b = (lm, q, t) => map.buildings.push({ p: q.rect(-q.w, q.w, -q.d, q.d), h: q.h, t, lm }); b(TRAP, T, 1); b(STORE, G, 1); b(SHED, W, 1); map.buildings.push({ p: G.rect(-7.5, 7.5, 13.5, 20.5), h: 5.5, t: 6 }); const o = G.at(0, 17); map.pois.push({ k: "amenity:fuel", n: STORE, sign: STORE, x: o.x, y: o.y });
    for (const [x, y, w, l] of HOMES) map.buildings.push({ p: [x - l / 2, y - w / 2, x + l / 2, y - w / 2, x + l / 2, y + w / 2, x - l / 2, y + w / 2], h: 3 + w % 3 * 0.2, t: 0 });
    for (const [q, a, c, d, e, k] of PADS) map.areas.push({ k, own: 1, p: q.rect(a, c, d, e) }, { k: "clear", own: 1, p: q.rect(a - 1, c + 1, d - 1, e + 1) }); map.areas.push({ k: "clear", own: 1, p: T.rect(-9, 12, -7, 17) });
    // short pieces. a long straight one goes away when the end you're not at does. they only hook up to the real streets where they share a corner
    const road = (c, w, n, ...p) => { const q = []; p.forEach(([x, y], i) => { if (i) { const [X, Y] = p[i - 1], k = Math.ceil(Math.hypot(x - X, y - Y) / 100); for (let j = 1; j < k; j++) q.push(R1(lerp(X, x, j / k)), R1(lerp(Y, y, j / k))); } q.push(x, y); }); const out = []; for (let i = 0; i + 3 < q.length; i += 4) { const r = { c, w, k: 14408406, x: "place", p: q.slice(i, i + 6) }; if (n !== undefined) { r.n = n; r.s = 0; } map.roads.push(r); out.push(r); } return out; }, tie = (n, x, y) => PIPEYARD.tie(map, n, x, y);
    const n = map.names.push(STREET) - 1, top = [0, 6, -6, 12, -12].reduce((t, k) => t || tie("Concord Road", -372 + k, -1243 + k * 1.7), null); road(6, 8, n, [4, -922], [4, -1040], [1, -1130], [-11, -1172], [-40, -1212], [-90, -1234], [-160, -1241], ...top ? [top] : []);
    const a = tie("Highway 90", CUT, 1280), z = tie("Highway 90", BACK, 1285), i = tie("Highway 90", G.x + 14, 1271), e = tie("Highway 90", G.x - 14, 1271); if (!a || !z || !i || !e) return;
    cut = road(6, 7, undefined, a, [CUT, 1180], [CUT, NORTH]); for (const r of cut) r.cut = 1; const dirt = road(6, 6.5, undefined, z, [BACK, 1180], [BACK, 1102], [BACK + 5, 1091], [BACK + 16, NORTH], [DRIVE, NORTH], [CUT, NORTH]); dirt.push(...road(6, 6, undefined, [DRIVE, NORTH], [DRIVE, 1051], [DRIVE, 1040])); for (const r of dirt) { r.k = undefined; r.dirt = 1; r.s = 0; }
    for (const p of [i, e]) road(7, 7, undefined, p, [p[0], G.y + 23]);
  }
  const on = (q, a, b, c, d, x, y) => { const [u, n] = q.uv(x, y); return u > a && u < b && n > c && n < d; }, under = (x, y) => on(T, -9, 13, -6, 17, x, y) || on(G, -20, 20, -8, 34, x, y) || on(W, -37, 19, -8, 30, x, y), here = (c, p) => c.i === Math.floor(p.x / 250) && c.j === Math.floor(p.y / 250);
  function place(c) {
    if (![T, G, W].some(q => Math.abs(c.i - Math.floor(q.x / 250)) < 2 && Math.abs(c.j - Math.floor(q.y / 250)) < 2)) return; for (const k of ["autoSpots", "lotSpots", "lotLamps"]) if (c[k]) c[k] = c[k].filter(s => !(Array.isArray(s) ? under(s[0], s[1]) : under(s.x, s.y))); c.props = c.props.filter(q => !((q.k === "ac" || q.k === "dumpster") && under(q.x, q.y)));
    const lamp = (q, u, n, z, wall, rgb) => { const p = q.at(u, n); if (here(c, p)) c.lamps.push({ ...p, z, wall, lot: 1, rgb }); };
    lamp(T, 5.6, 7.5, 2.35, 12, [2, 1.3, 0.6]); for (const u of [-5, 5]) { lamp(G, u, 17, 4.4, 17, [2.1, 2.1, 1.9]); lamp(G, u, 8, 3, 12, [1.6, 1.7, 1.6]); } lamp(W, 3, 9.5, 4.2, 16, [2.2, 1.5, 0.7]); lamp(W, -20, 20, 5.5, 18, [1.7, 1.2, 0.6]);
  }
  // the pictures come later. if you're already standing there, it's a plain building till you leave and come back
  const shapes = K => Object.fromEntries([...LMS].map(n => [n, (b, S) => { b.ownSign = 1; if (window.BOUDIN) return BOUDIN.shape[n](K, b, S); K.walls(b.p, 0, b.h, "siding", [0.7, 0.68, 0.62], 3.2, 3, false); K.deck(b, b.p, b.h, 0.3, "siding", [0.7, 0.68, 0.62], [0.4, 0.4, 0.4], S.R); }])), raise = (c, K) => { if (window.BOUDIN) for (const q of [T, G, W]) if (here(c, q)) BOUDIN.raise(q, K); };
  return { STREET, STORE, TRAP, SHED, LMS, T, G, W, CUT, BACK, NORTH, DRIVE, build, place, raise, shapes, under, get cut() { return cut; } };
})();
