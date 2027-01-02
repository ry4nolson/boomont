// the two rival lumber yards on college dropout, right across the street from each other (ryan's idea and ryan's names). EMPTY DEEZ on the north side, SUFFERLAKES on the south.
// this is only what has to be on the map before the game starts. what they look like and the fight are in lumberwar.js, which comes down after the title.
"use strict";
const LUMBER = (() => {
  const EMPTY = "EMPTY DEEZ", SUFFER = "SUFFERLAKES", LMS = new Set([EMPTY, SUFFER]);
  // same idea as reup.js: N is the way the front faces, U is left if you're looking at it, w and d are half of each
  const lot = (x, y, N, w, d, h) => { const U = [-N[1], N[0]], at = (u, n) => ({ x: x + U[0] * u + N[0] * n, y: y + U[1] * u + N[1] * n, z: 0 }); return { x, y, N, U, w, d, h, at, a: Math.atan2(U[1], U[0]) }; };
  const E = lot(-1909, 1163, [0, 1], 33, 30.5, 5.1), S = lot(-1906, 1302, [0, -1], 24, 14, 6), BOX = [[-1942, 1194.5, -1858.5, 1226.4], [-1935, 1251.8, -1876.5, 1318]];
  const under = (x, y, m = 1) => BOX.some(([a, b, c, d]) => x > a - m && x < c + m && y > b - m && y < d + m);
  function build(map) {
    if (map.id) return; const b = map.buildings.find(q => q.p[0] === -1942.8 && q.p[1] === 1135.8); if (!b) return; b.lm = EMPTY;
    map.pois = map.pois.filter(p => Math.hypot(p.x + 1902.6, p.y - 1155.8) > 1); for (const [q, n] of [[E, EMPTY], [S, SUFFER]]) map.pois.push({ k: "shop:hardware", n, x: q.x, y: q.y });
    map.buildings.push({ p: [S.x - S.w, S.y - S.d, S.x + S.w, S.y - S.d, S.x + S.w, S.y + S.d, S.x - S.w, S.y + S.d], h: S.h, t: 1, lm: SUFFER });
    map.roads = map.roads.filter(r => { if (r.c !== 7) return true; for (let i = 0; i < r.p.length; i += 2) if (r.p[i] < -1931 || r.p[i] > -1892 || r.p[i + 1] < 1238 || r.p[i + 1] > 1325) return true; return false; });      // somebody else's parking lot used to be there
    for (const [a, c, d, e] of BOX) { const p = [a, c, d, c, d, e, a, e]; map.areas.push({ k: "pad", own: 1, p }, { k: "clear", own: 1, p }); }
  }
  const here = (c, x, y) => c.i === Math.floor(x / 250) && c.j === Math.floor(y / 250);
  function place(c) {
    if (c.i !== -8 || c.j !== 4 && c.j !== 5) return; for (const k of ["autoSpots", "lotSpots", "lotLamps"]) if (c[k]) c[k] = c[k].filter(s => !(Array.isArray(s) ? under(s[0], s[1]) : under(s.x, s.y))); c.props = c.props.filter(q => !under(q.x, q.y, 0) || q.k === "powerpole");
    for (const [x, y, z, rgb] of [[-1930, 1197, 4.6, [2.3, 1.6, 0.9]], [-1909, 1197, 4.6, [2.3, 1.6, 0.9]], [-1888, 1197, 4.6, [2.3, 1.6, 0.9]], [-1908, 1219, 6, [2, 1.7, 1.3]], [-1922, 1285, 4.6, [1, 1.9, 2.2]], [-1890, 1285, 4.6, [1, 1.9, 2.2]], [-1908, 1261, 6, [1.5, 1.8, 2]]]) if (here(c, x, y)) c.lamps.push({ x, y, z, wall: 15, lot: 1, rgb });
  }
  // the pictures come later. if you're already standing there, it's a plain building till you leave and come back
  const shapes = K => Object.fromEntries([...LMS].map(n => [n, (b, Z) => { b.ownSign = 1; if (window.LUMBERWAR) return LUMBERWAR.shape[n](K, b, Z); K.walls(b.p, 0, b.h, "metal", [0.7, 0.68, 0.62], 3.2, 3, false); K.deck(b, b.p, b.h, 0.3, "metal", [0.7, 0.68, 0.62], [0.4, 0.4, 0.4], Z.R); }])), raise = (c, K) => { if (window.LUMBERWAR && c.i === -8 && (c.j === 4 || c.j === 5)) LUMBERWAR.raise(c.j === 4 ? 0 : 1, K); };
  return { EMPTY, SUFFER, LMS, E, S, build, place, raise, shapes, under, get on() { return !!window.LUMBERWAR?.on; } };
})();
