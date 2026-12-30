// parking lot fights. two bars, lil' woozy's and poor decisions, and after about 9 every night there's a circle in the lot with two people in it.
// stand there and watch, or walk into the middle and you're next. five in a row and it's your lot. lose and you wake up on the pavement a little lighter.
// no cops for it and nobody dies. bring a gun, a car or the law and everybody runs. works with cops and missions off.
// it's four parts: the buildings, who's standing around (gather, crowd), how they fight (spar), and your side of it (start, next, punch, ko).
"use strict";
const BRAWL = (() => {
  const WOOZY = "lil' woozy's", POOR = "poor decisions", R = 4.3, OPEN = 20.75, CLOSE = 3, HEADS = 13, F = f => `800 ${f}px "Barlow Condensed", "Arial Narrow", sans-serif`;
  // where poor decisions sits, on the east side of mullet creek. it's turned to face the street, so u is along the front and v is toward the back
  const AT = { x: -2716, y: -1329.5, c: -0.793, s: -0.609, w: 13, d: 7.5 }, L = (u, v) => [AT.x + AT.c * u - AT.s * v, AT.y + AT.s * u + AT.c * v], TURN = Math.atan2(AT.s, AT.c);
  const bar = (n, ring, door, open = OPEN, close = CLOSE, when = "after 9") => ({ n, open, close, when, x: ring[0], y: ring[1], door, all: [], f: [], phase: "", t: 0, hype: 0, shut: 0, wave: 0 });
  const BARS = [bar(WOOZY, [-1767.4, 70.5], [-1759.3, 60.5]), bar(POOR, L(0, -16.5), L(-3, -8.4)), bar(AWFUL.NAME, [AWFUL.RING.x, AWFUL.RING.y], [AWFUL.DOOR.x, AWFUL.DOOR.y], 23, 5, "after 11")];

  // ---------------------------------------------------------------- the signs. they use empty rows in the picture with everybody's wall signs in it (world.js), so they cost no picture memory
  const ROWS = { "woozy board": ["#f3efe0", "#1c1a18", "turtle wrestling thursday"], "woozy rule": ["#f3efe0", "#a3221a", "no fighting till 9"], "poor board": ["#15161c", "#ffd257", "now with a second floor"], "poor rule": ["#15161c", "#ff6fae", "you can see the fights from it"] }; let rows = null;
  const own = nm => nm === WOOZY || nm === POOR;
  function paint(g, nm, x, y) { const r = ROWS[nm]; if (!r) return false; g.fillStyle = r[0]; g.fillRect(x, y, 512, 85); g.fillStyle = "rgba(60,60,60,.35)"; for (const k of [2, 81]) g.fillRect(x, y + k, 512, 2); let f = 66; g.font = F(f); while (g.measureText(r[2]).width > 484) g.font = F(--f); g.fillStyle = r[1]; g.fillText(r[2], x + 256, y + 45); return true; }
  // one sign, both sides if it's got two. (nx, ny) is the way it faces
  function face(bucket, nm, x, y, z0, w, nx, ny) {
    const i = rows && rows.get(nm); if (i === undefined || i === null) return; const e = 1.5, X = (i % 4) * 512, Y = Math.floor(i / 4) * 85, u0 = (X + e) / 2048, u1 = (X + 512 - e) / 2048, v1 = 1 - (Y + e) / 2048, v0 = 1 - (Y + 85 - e) / 2048, h = w * 85 / 512, P = (k, z, u, v) => [x + ny * k * w / 2, z, y - nx * k * w / 2, u, v];
    bucket("sign").quad(P(-1, z0, u0, v0), P(1, z0, u1, v0), P(1, z0 + h, u1, v1), P(-1, z0 + h, u0, v1), [nx, 0, ny], [0.95, 0.95, 0.95]);
  }
  // out by the road: the name, and the board under it
  function tall(q, { box, bucket }) {
    const a = Math.atan2(q.ux, -q.uy), w = q.nm === WOOZY, dk = w ? [0.36, 0.2, 0.1] : [0.07, 0.07, 0.09], on = e => [q.x - q.uy * e, q.y + q.ux * e], T = 0.26, top = 11.4;
    for (const e of [-3.3, 3.3]) { const p = on(e); box(p[0], 0, p[1], 0.42, top, 0.42, a, "kit", dk); }
    for (const [nm, W, y] of [[q.nm, 9.4, 9.6], [w ? "woozy board" : "poor board", 6.2, 8.2], [w ? "woozy rule" : "poor rule", 6.2, 7.1]]) { const h = W * 85 / 512; box(q.x, y - 0.1, q.y, W + 0.24, h + 0.2, T * 1.9, a, "kit", dk); for (const s of [1, -1]) face(bucket, nm, q.x + q.ux * s * T, q.y + q.uy * s * T, y, W, q.ux * s, q.uy * s); }
  }

  // ---------------------------------------------------------------- the buildings
  // before the map gets indexed. woozy's was already there, on the end of a strip, so it gets cut loose. poor decisions is a new building, with its own lot and a way in off mullet creek
  function build(map) {
    const b = map.buildings, i = b.findIndex(q => q.p.length === 34 && q.p[0] === -1804.4 && q.p[1] === -69); if (i >= 0) { const p = b[i].p, cut = p.indexOf(-1741); b.push({ ...b[i], p: [-1741.3, 56.9, ...p.slice(cut, cut + 6)], h: 5.2 }); b[i].p = [...p.slice(0, cut), -1741.3, 56.9, ...p.slice(cut + 6)]; }
    const { w, d } = AT; b.push({ p: [...L(-w, -d), ...L(w, -d), ...L(w, d), ...L(-w, d)], h: 4.3, t: 1, c: 0x2c2a30, m: "brick", mc: [0.4, 0.36, 0.38] });
    const box = (x, y, r) => map.areas.push({ k: "clear", own: 1, p: [x - r, y - r, x + r, y - r, x + r, y + r, x - r, y + r] }); for (const q of BARS) box(q.x, q.y, 16); box(AT.x, AT.y, 17);
    for (const p of [[-1773, 57.2, -1758.7, 57.2, -1758.7, 82, -1773, 82], [...L(-17, -28), ...L(17, -28), ...L(17, -7.6), ...L(-17, -7.6)]]) map.areas.push({ k: "pad", own: 1, p });      // there's a tree in the way in real life at woozy's
    // roads only connect where they share a corner, so mullet creek gets one where the driveway meets it
    const o = L(12, 0), n = [AT.s, -AT.c]; let hit = null; for (const r of map.roads) { if (r.c !== 6) continue; for (let j = 0; j + 3 < r.p.length; j += 2) { const [ax, ay, bx, by] = r.p.slice(j, j + 4), dx = bx - ax, dy = by - ay, k = n[0] * dy - n[1] * dx; if (Math.abs(k) < 1e-6) continue; const t = ((ax - o[0]) * dy - (ay - o[1]) * dx) / k, e = ((ax - o[0]) * n[1] - (ay - o[1]) * n[0]) / k; if (t > 28 && t < 60 && e > 0.02 && e < 0.98 && (!hit || t < hit.t)) hit = { r, j, t }; } }
    if (hit) { const r1 = v => Math.round(v * 10) / 10, q = L(12, -hit.t).map(r1); hit.r.p.splice(hit.j + 2, 0, ...q); map.roads.push({ c: 7, w: 6.5, k: 14408406, x: "place", p: [...q, ...L(12, -14).map(r1)] }); }
  }
  const NEON = { pink: [6, 0.7, 2.6], cyan: [0.6, 4.6, 6], amber: [6, 3.6, 0.9] };
  // what they look like. landmarks.js asks for these by the name on the sign
  function shapes(T) {
    const { bump, walls, deck, shopfront, backs, band, windw, awning, post, kit, at, pt, box, CELL, clearOut } = T, long = l => l.sort((a, b) => b.l - a.l)[0], side = (S, x, y) => long(S.Es.filter(e => e.nx * x + e.ny * y > 0.9));
    return {
      // cedar boards and a tin roof over the door
      [WOOZY](b, S) {
        const wd = [0.62, 0.4, 0.24], dk = [0.24, 0.14, 0.08], W = side(S, -1, 0), M = side(S, 0, 1), E = side(S, 1, 0); S.wall = "siding"; S.wc = wd; S.pm = "kit"; walls(b.p, 0, b.h, "siding", wd, 3.2, 3, false); deck(b, b.p, b.h, 0.6, "siding", wd, dk, S.R, { units: 2 });
        band(b.p, 0, 0.8, 0.1, [0.5, 0.42, 0.36], "brick", false);
        for (const [Q, door] of [[W, 0.24], [M, 0.5]]) { if (!Q) continue; const u = Q.l * door, n = Math.floor(Q.l / 3.6); kit(Q, u - 0.95, u + 0.95, 0.05, 2.35, 0.14, CELL.shopdoor, [1, 1, 1], 16); for (const s of [-1.08, 1.08]) bump(Q, u + s - 0.1, u + s + 0.1, 0, 2.55, 0, 0.2, dk); bump(Q, u - 1.2, u + 1.2, 2.4, 2.58, 0, 0.22, NEON.amber); Q.res.push([u - 1.5, u + 1.5]);
          for (let i = 0; i < n; i++) { const v = (i + 0.5) * Q.l / n; if (Math.abs(v - u) > 2.5) windw(Q, v, 2.1, 1.05, 1.35, CELL.wide, i * 3 + 1, { trim: dk, head: 1 }); } awning(Q, 0.3, Q.l - 0.3, 3, 1.5, [0.34, 0.16, 0.1], 0); }
        if (E) backs(b, S, E, 3, { pier: dk });
      },
      // black brick, too much neon, and a roof somebody thought should be a bar
      [POOR](b, S) {
        const bk = [0.42, 0.38, 0.4], dk = [0.07, 0.07, 0.08], wd = [0.66, 0.44, 0.26], h = b.h, f = S.Es[0], l = f.l; S.wall = "brick"; S.wc = bk; S.pm = "brick"; walls(b.p, 0, h, "brick", bk, 3.2, 3, false); deck(b, b.p, h, 0.35, "brick", bk, dk, S.R, { units: 0 });
        shopfront(b, f, 0.5, l - 0.5, 3, 8, { pier: dk, bay: 3.4, doors: 1 }); band(b.p, 3.35, 3.5, 0.14, NEON.pink); band(b.p, h + 0.35, h + 0.45, 0.12, NEON.cyan); for (const E of S.Es) if (E !== f) backs(b, S, E, 3, { pier: dk });
        // up top: boards, a rail, a bar with a roof over it, and tables
        const y = h + 0.12; for (let i = 0; i < 13; i++) bump(f, 0.4 + i * (l - 0.8) / 13, 0.4 + (i + 0.94) * (l - 0.8) / 13, y - 0.06, y, -14.5, -0.5, i % 2 ? wd : [0.58, 0.38, 0.22]);
        for (const E of S.Es) { const n = Math.round(E.l / 2.2); for (let i = 0; i <= n; i++) post(E, 0.15 + i * (E.l - 0.3) / n, -0.16, h + 0.3, h + 1.35, 0.08, dk); for (const r of [0.68, 1, 1.35]) bump(E, 0.1, E.l - 0.1, h + r - 0.05, h + r, -0.2, -0.12, r > 1.2 ? wd : dk); }
        bump(f, l - 9, l - 2, y, y + 1.1, -12.4, -11.7, wd); bump(f, l - 9.1, l - 1.9, y + 1.1, y + 1.18, -12.6, -11.4, dk); for (const u of [l - 9, l - 2]) for (const d of [-13.8, -11.4]) post(f, u, d, y, y + 2.7, 0.14, dk); bump(f, l - 9.5, l - 1.5, y + 2.7, y + 2.85, -14.2, -10.9, [0.5, 0.1, 0.25]); bump(f, l - 9.5, l - 1.5, y + 2.56, y + 2.68, -10.95, -10.85, NEON.amber);
        for (const [u, d] of [[3.5, -3.5], [8.5, -4], [14, -3.4], [20, -3.8], [4.5, -9], [10.5, -9.4]]) { post(f, u, d, y, y + 1, 0.12, dk); bump(f, u - 0.5, u + 0.5, y + 1, y + 1.07, d - 0.5, d + 0.5, wd); for (const [a, c] of [[-0.95, 0], [0.95, 0], [0, 0.95]]) { post(f, u + a, d + c, y, y + 0.66, 0.08, dk); bump(f, u + a - 0.19, u + a + 0.19, y + 0.66, y + 0.73, d + c - 0.19, d + c + 0.19, [0.5, 0.1, 0.25]); } }
        const c = l * 0.5; for (const u of [c - 5.6, c + 5.6]) post(f, u, -0.35, h, h + 3.6, 0.16, dk); b.signY = 1.2;
        // outside stairs, so you can leave without going through the inside
        const E = S.Es[1]; if (E && clearOut(E, 1.6)) { const n = 14; for (let i = 0; i < n; i++) bump(E, 1.2 + i * 0.62, 1.2 + (i + 1) * 0.62, 0.02 + i * h / n, 0.1 + (i + 1) * h / n, 0.12, 1.35, i % 2 ? [0.3, 0.3, 0.33] : [0.24, 0.24, 0.27]); }
      },
    };
  }
  const mine = (c, x, y) => c.i === Math.floor(x / 250) && c.j === Math.floor(y / 250), PORCH = [-1758, 74.4, -1741.4, 83], POSTS = [[-1758, 83], [-1749.7, 83], [-1741.4, 83], [-1758, 75], [-1741.4, 75]], ROOF = [[-12.4, -7], [0, -7], [12.4, -7], [-12.4, 7], [0, 7], [12.4, 7]].map(([u, v]) => L(u, v));
  // nobody parks here: the circles, the porch and anything touching poor decisions
  const bare = s => BARS.some(b => Math.hypot(s.x - b.x, s.y - b.y) < 9.5) || (s.x > -1760 && s.x < -1739 && s.y > 72 && s.y < 86) || Math.max(Math.abs((s.x - AT.x) * AT.c + (s.y - AT.y) * AT.s) - AT.w, Math.abs((s.y - AT.y) * AT.c - (s.x - AT.x) * AT.s) - AT.d) < 3.2;
  // once a block: who can park, and the lights
  function place(c) {
    for (const k of ["autoSpots", "lotSpots"]) if (c[k]) c[k] = c[k].filter(s => !bare(s));
    const all = c.strings = c.strings || [], line = (a, b, z, n, cols) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; all.push({ x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t), z: z - Math.sin(t * Math.PI) * 0.45, size: 0.1, c: cols[i % cols.length], spill: i % 5 === 2 ? 4 : 0, i }); } }, lamp = (x, y, z, wall, rgb) => c.lamps.push({ x, y, z, wall, lot: 1, rgb });
    for (const b of BARS) if (mine(c, b.x, b.y)) lamp(b.x, b.y, 7.5, 17, [2.1, 1.7, 1.1]);
    if (mine(c, -1752, 78)) { for (const [a, b] of [[0, 1], [1, 2], [3, 1], [4, 1], [3, 0], [4, 2]]) line(POSTS[a], POSTS[b], 3.2, 9, [[1, 0.7, 0.3]]); lamp(-1750, 78.5, 3.4, 12, [1.7, 1.2, 0.6]); }
    if (mine(c, AT.x, AT.y)) { for (const [a, b] of [[0, 1], [1, 2], [3, 1], [1, 5], [0, 4], [4, 2], [3, 4], [4, 5]]) line(ROOF[a], ROOF[b], 7.5, 10, [[1, 0.7, 0.3], [1, 0.35, 0.6], [0.3, 0.8, 1]]); for (const [u, v] of [[0, 0], [-7, -7.75], [7, -7.75]]) lamp(...L(u, v), v ? 3 : 7.4, 14, v ? [2, 0.7, 1.3] : [1.7, 1.2, 0.8]); }
  }
  // every time the block gets built: the shapes, and what you can knock over
  function raise(c, { loose, box, bucket }) {
    const wd = [0.5, 0.32, 0.18], dk = [0.12, 0.1, 0.09];
    // the circle, painted on. somebody did it with a roller and lost interest
    for (const b of BARS) if (mine(c, b.x, b.y)) { const k = bucket("kit"); for (let i = 0; i < 44; i++) { if ((i * 7 + 3) % 11 < 2) continue; const V = (r, j) => { const a = (i + j) / 44 * TAU; return [b.x + Math.cos(a) * r, 0.075, b.y + Math.sin(a) * r, 0.125, 0.875]; }, f = 0.55 + (i * 5 % 7) * 0.05; k.quad(V(R + 0.1, 0), V(R + 0.26, 0), V(R + 0.26, 1), V(R + 0.1, 1), [0, 1, 0], [f, f * 0.94, f * 0.8]); } }
    const table = (x, y, a) => loose("picnic", x, y, a, 0.9, 0.75, 0.8, () => {
      const n = Math.sin(a), k = Math.cos(a), bx = (u, v, z, w, h, l, col) => box(x + k * u - n * v, z, y + n * u + k * v, w, h, l, a, "kit", col);
      bx(0, 0, 0.7, 1.8, 0.06, 0.75, wd); for (const s of [-1, 1]) { bx(0, s * 0.62, 0.42, 1.8, 0.05, 0.26, wd); bx(s * 0.6, 0, 0.02, 0.08, 0.68, 0.5, dk); bx(s * 0.6, 0, 0.36, 0.08, 0.06, 1.3, dk); } for (const [u, v] of [[-0.4, 0.1], [0.3, -0.2], [0.5, 0.16]]) bx(u, v, 0.76, 0.07, 0.2, 0.07, [0.4, 0.2, 0.06]);
    }, { keep: 0.93, hard: 1, col: [0.6, 0.4, 0.22] });
    if (mine(c, -1752, 78)) {      // woozy's back porch
      const [X0, Y0, X1, Y1] = PORCH; box((X0 + X1) / 2, 0, (Y0 + Y1) / 2, X1 - X0, 0.09, Y1 - Y0, 0, "concrete", [0.92, 0.88, 0.8]); for (const [x, y, a] of [[-1755, 77, 0.1], [-1750, 79.6, 1.5], [-1745, 77.2, -0.15], [-1754.6, 81, 0.05]]) table(x, y, a);
      for (const [x, y] of POSTS) loose("post", x, y, 0, 0.09, 0.09, 3.3, () => box(x, 0, y, 0.16, 3.3, 0.16, 0, "kit", dk), { keep: 0.94, hard: 1.2, col: dk });
      for (let i = 0; i < 4; i++) { const x = X0 + 2 + i * 4.2; loose("rail", x, Y1, 0, 1.9, 0.08, 1, () => { for (const z of [0.45, 0.9]) box(x, z, Y1, 3.8, 0.09, 0.08, 0, "kit", wd); for (const e of [-1.8, 0, 1.8]) box(x + e, 0, Y1, 0.1, 1, 0.1, 0, "kit", dk); }, { keep: 0.93, hard: 1.2, col: wd }); }
    }
    if (mine(c, AT.x, AT.y)) { for (const [x, y] of ROOF) box(x, 4.4, y, 0.09, 3.2, 0.09, TURN, "kit", dk); for (const [u, v] of [[9.5, -10], [-9.5, -10.4]]) table(...L(u, v), TURN); }      // poles for the lights, and a couple tables out front for whoever got cut off
  }

  // ---------------------------------------------------------------- the lineup, easy to not easy. health, how hard they hit, how long between swings, tall, wide, and what the crowd pays you
  const FOES = [
    ["a guy holding a beer", 56, 5, 1.55, 0.97, 1.05, 25, "hold it, i'm gonna fight this one-handed."], ["somebody's uncle", 76, 8, 1.35, 1, 1.35, 50, "i wrestled in high school."], ["the turtle guy", 96, 11, 1.2, 0.95, 1.15, 75, "you said something about my turtle."],
    ["a man named after a truck", 122, 14, 1.1, 1.09, 1.3, 125, "that's my parking spot you're bleeding on."], ["the bouncer", 150, 15, 0.95, 1.16, 1.4, 250, "i'm supposed to stop these."],
  ];
  // who looks like they'd do this, and who came to watch. people.js has all of them
  const ROUGH = ["tee", "gym", "overall", "dad", "polo", "long", "suit", "stripes", "plant"], WATCH = ["jeans", "shorts", "track", "skirt", "dress", "tank", "sunday"];
  const YELL = ["hit him with the other one!", "my money's on the pavement!", "somebody hold my nachos!", "watch the truck! watch the truck!", "he's got a job interview tomorrow!", "that's my ride home!", "work the body! whatever that means!"];
  const S = () => GAME.S, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), face_ = (p, t, k) => { p.a += angDiff(Math.atan2(t.x - p.x, -(t.y - p.y)), p.a) * Math.min(1, k); };
  const late = b => env.hour >= b.open || env.hour < b.close, quiet = () => DEMO.on || STRESS.on || S().state !== "play";
  let cur = null, foe = null, round = 0, out = 0, grace = 0, streak = 0, meter = false, wasX = null, wasY = 0;      // cur is the bar you're near, foe is who you're fighting

  // ---------------------------------------------------------------- who's standing around
  const spot = (b, q) => { const a = q.slot; return [b.x + Math.cos(a) * q.r, b.y + Math.sin(a) * q.r]; };
  let mix = 0;
  function add(b, i, x, y) { const p = makePerson(x, y, { hp: 40, a: Math.random() * TAU, who: i % 2 ? WATCH[(mix + i >> 1) % 7] : ROUGH[(mix + i >> 1) % 9] }); p.brawl = { b, slot: i / HEADS * TAU + rand(-0.12, 0.12), r: R + 1.1 + (i % 3) * 0.62 + rand(0, 0.3), hp: 60, max: 60, dmg: 6, rate: 1.4, cd: rand(0.4, 1.4), swing: 0, jolt: 0, kx: 0, ky: 0, side: Math.random() < 0.5 ? 1 : -1, fun: rand(0, 3), party: 0, hits: 0, guard: 0, rest: 0 }; people.push(p); b.all.push(p); return p; }
  // they're already there if you couldn't have seen them show up. if you're looking right at it, they come out the door
  function gather(b, now) { mix = Math.floor(Math.random() * 100) * 2; b.phase = "talk"; b.t = 4; b.hype = 0; b.f = []; b.wave = 0; for (let i = 0; i < HEADS; i++) { const a = i / HEADS * TAU, x = b.x + Math.cos(a) * (R + 1.5), y = b.y + Math.sin(a) * (R + 1.5), here = now || NPC.hiddenSpot(x, y, 2) || Math.hypot(x - camX, y - camY) > 90, p = add(b, i, here ? x : b.door[0] + rand(-0.4, 0.4), here ? y : b.door[1] + rand(-0.4, 0.4)); if (!here) { p.brawl.wait = 0.1 + i * 0.55; p.hidden = 1; } } }
  const drop = p => { p.brawl = null; p.stance = p.party = p.won = p.cover = 0; p.ko = undefined; p.mark = null; p.jolt = undefined; p.pose = 0; };
  function clear(b) { for (const p of b.all) { const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); drop(p); } b.all = []; b.f = []; b.phase = ""; if (cur === b) cur = null; if (foe) quit(); }
  // everybody goes home, or runs for it. from here on they're regular people on the sidewalk
  function scatter(b, why, run = true) {
    if (!b.phase) return; for (const p of b.all) { drop(p); if (p.hidden) { const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); continue; } p.down = 0; NPC.joinWalk(p); if (!p.walk) { const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); continue; } p.flee = run ? rand(4, 8) : 0; const a = Math.atan2(p.y - b.y, p.x - b.x) + rand(-0.5, 0.5); p.fx = Math.cos(a); p.fy = Math.sin(a); if (run && Math.random() < 0.3) SFX.scream(p); }
    b.all = []; b.f = []; b.phase = ""; b.shut = run ? 75 : 5; if (foe) quit(); if (why && D(b, car) < 60) HUD.toast(why, 3);
  }
  // gunshots and explosions, from NPC.scare
  function scare(x, y, rad) { for (const b of BARS) if (b.phase && Math.hypot(b.x - x, b.y - y) < rad + R) scatter(b, "and that's everybody leaving"); }
  const crowd = b => b.all.filter(p => !p.down && !p.hidden && !b.f.includes(p) && !p.brawl.rest);
  function loud(b, k) { b.hype = Math.min(1, b.hype + k); SFX.cheer(b.x, b.y, k); if (k > 0.5) for (const p of crowd(b)) if (Math.random() < 0.55) p.brawl.party = rand(1, 2.8); }

  const walk = (p, x, y, sp, dt) => { const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d < 0.12) { p.amp = 0; return true; } const s = Math.min(d, sp * dt); p.x += dx / d * s; p.y += dy / d * s; p.phase += dt * sp * 4.6; p.amp = 0.5; return false; };
  function stand(b, p, dt) {
    const q = p.brawl; if (q.wait > 0) { if ((q.wait -= dt) <= 0) p.hidden = 0; return; } if (p.down) { if ((q.rest -= dt) <= 0) { p.down = 0; q.rest = 0; q.hp = q.max; p.woozy = FISTS.UP; } return; } if (p.woozy > 0) { p.woozy -= dt; p.amp = 0; return; }
    let [x, y] = spot(b, q); for (const o of [player]) if (car === player) { const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy); if (d < 1.2) { const a = Math.atan2(y - b.y, x - b.x), k = Math.sign(Math.sin(a - Math.atan2(o.y - b.y, o.x - b.x))) || 1; x += -Math.sin(a) * k * (1.2 - d); y += Math.cos(a) * k * (1.2 - d); } }      // they let you through
    const far = Math.hypot(x - p.x, y - p.y), there = far < 0.35 || walk(p, x, y, far > 3 ? 2.2 : 1.3, dt); if (!there) { p.party = 0; if (far > 1.2) { p.a += angDiff(Math.atan2(x - p.x, -(y - p.y)), p.a) * Math.min(1, dt * 7); BUMP.around(p, x, y, 1.6, dt); return; } } else p.amp = 0;
    const t = foe || b.f[0]; face_(p, t && !t.down ? t : b, dt * 5); q.party -= dt; if ((q.fun -= dt) < 0) { q.fun = rand(1.6, 5) / (0.6 + b.hype); if (Math.random() < 0.18 + b.hype * 0.7) q.party = rand(0.8, 2.2); q.how = Math.random() < 0.45 ? 1 : 2; } p.party = q.party > 0 && q.how === 1 ? 1 : 0; p.pose = q.party > 0 && q.how === 2 ? 2 : 0;
  }

  // ---------------------------------------------------------------- the fighting
  // one swing is 0.8 seconds. the first half is the windup, which is your chance to back up. it lands at LAND if they can still reach
  const SWING = 0.8, LAND = 0.42, REACH = 1.6, FIT = 1.12;      // FIT is how close they stand to somebody they're hitting, so it gets there
  function hit(b, p, dmg, dx, dy, how = 1) {      // somebody in the circle got hit
    const q = p.brawl; q.hp -= dmg; q.jolt = 0.34; q.kx = dx * 1.7; q.ky = dy * 1.7; p.took = how; SFX.thud(p.x, p.y); R3.puff({ x: p.x, y: p.y, z: 1.55, vx: dx * 2, vy: dy * 2, vz: 1, life: 0.4, size: 0.09, grow: 0.5, r: 0.85, g: 0.9, b: 0.95, a: 0.6, grav: 8 }); loud(b, 0.12);
    if (q.hp <= 0) { p.down = 1; p.ko = how; p.downT = 0; q.swing = q.jolt = 0; q.rest = 6; p.jolt = undefined; p.pose = p.stance = 0; p.a = Math.atan2(-dx, dy); loud(b, 0.9); return true; } return false;
  }
  function spar(b, p, t, dt) {
    const q = p.brawl, dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, me = t === player; p.stance = 1; p.mark = t; p.party = 0; if (q.guard > 0) q.guard -= dt; p.cover = q.guard > 0; if (q.hitT > 0 && (q.hitT -= dt) <= 0) q.hits = 0;
    if (q.jolt > 0) { q.jolt -= dt; p.jolt = clamp(1 - q.jolt / 0.34, 0, 1); p.x += q.kx * dt; p.y += q.ky * dt; p.pose = 0; if (q.swing > LAND) q.swing = 0; if (q.jolt <= 0) p.jolt = undefined; return keep(b, p); }
    face_(p, t, dt * (q.swing ? 4 : 9));
    if (q.swing > 0) {
      const was = q.swing; q.swing -= dt; p.pose = q.swing > 0 ? 3 + clamp(1 - q.swing / SWING, 0, 0.99) : 0; p.blow = q.blow; const at = SWING - LAND, close = d - FIT; if (q.swing > at && close > 0) { const k = Math.min(close, 0.7 * dt); p.x += ux * k; p.y += uy * k; } if (was > at && q.swing <= at) { SFX.swing(p.x, p.y);
        if (d < REACH && Math.abs(angDiff(Math.atan2(dx, -dy), p.a)) < 0.8) { if (me) { ouch(b, p, q.dmg * rand(0.85, 1.2) * (q.mad ? 1.6 : 1), ux, uy, q.blow); q.mad = 0; } else if (Math.random() < 0.68) hit(b, t, q.dmg * rand(0.8, 1.6), ux, uy, q.blow); } }
      p.amp = 0; return keep(b, p);
    }
    p.pose = 0; if (Math.random() < dt * 0.4) q.side = -q.side; const near = FIT + 0.12, go = clamp((d - near) * 2.2, -1.4, 2.4), sway = q.side * (d < 2.6 ? 0.55 : 0.2); p.x += (ux * go - uy * sway) * dt; p.y += (uy * go + ux * sway) * dt; if (!me) { p.x += (b.x - p.x) * dt * 0.35; p.y += (b.y - p.y) * dt * 0.35; } const v = Math.hypot(go, sway); p.phase += dt * v * 4.6; p.amp = v > 0.3 ? 0.4 : 0;
    if ((q.cd -= dt) < 0 && d < REACH - 0.15) { q.swing = SWING; q.blow = Math.random() < 0.35 ? 0 : 1 + Math.floor(Math.random() * 3); q.cd = q.rate * rand(0.75, 1.3) + 0.5; } keep(b, p);
  }
  function keep(b, p) { const d = D(p, b); if (d > R - 0.2) { p.x = b.x + (p.x - b.x) / d * (R - 0.2); p.y = b.y + (p.y - b.y) / d * (R - 0.2); } }
  const pickOne = b => { const l = crowd(b).filter(p => D(p, b) < R + 4 && ROUGH.includes(p.who)); return l.length ? pick(l) : null; };
  function ready(p, o = {}) { p.won = p.cover = 0; Object.assign(p.brawl, { hp: 60, max: 60, dmg: 7, rate: 1.1, cd: rand(0.5, 1.2), swing: 0, jolt: 0, hits: 0, guard: 0, party: 0 }, o); p.party = 0; p.pose = 0; }
  // two of them at it, till one's on the ground. the winner stays in
  function show(b, dt) {
    b.t -= dt; const [x, y] = b.f;
    if (b.phase === "talk") { if (b.t > 0) return; while (b.f.length < 2) { const p = pickOne(b); if (!p) return void (b.t = 1); ready(p); b.f.push(p); } b.f.forEach(p => { p.brawl.hp = Math.max(p.brawl.hp, 45); p.brawl.cd = rand(0.6, 1.3); }); b.phase = "spar"; loud(b, 0.6); }
    else if (b.phase === "spar") { if (!x || !y) { b.phase = "talk"; b.t = 1; return; } spar(b, x, y, dt); if (!y.down) spar(b, y, x, dt); const lost = x.down ? x : y.down ? y : null; if (lost) { b.f = b.f.filter(p => p !== lost); b.phase = "won"; b.t = 5; } }
    else if (b.phase === "won") { const p = b.f[0]; if (p) { p.stance = 0; p.pose = 0; p.cover = 0; p.won = b.t > 1.5 ? 1 : 0; p.jolt = undefined; p.amp = 0; } if (b.t <= 0) { b.phase = "talk"; b.t = 0.5; if (p && ++p.brawl.won > 2) b.f = []; } }
    if (b.phase === "spar" && Math.random() < dt * 0.07 && D(b, car) < 22) HUD.chat(pick(YELL), 2.4);
  }

  // ---------------------------------------------------------------- your side of it
  const can = b => car === player && !CREW.no() && !out && !S().dead && !S().busted && !S().enter && !S().up && !S().mount && !S().carry && !S().stars && !MISSIONS.cur && (player.z || 0) < 1 && b.phase;
  function start(b, p) {
    if (foe || out || !can(b)) return; if (!p) p = b.f.find(q => !q.down) || pickOne(b); if (!p) return; for (const o of b.f) if (o !== p && !o.down) { o.pose = o.stance = 0; o.jolt = undefined; o.brawl.swing = 0; } b.f = [p]; round = 0; if (S().gun !== "fist") { S().drawn = S().gun; S().gun = "fist"; } next(b, p, 1.3);
  }
  function next(b, p, wait) {
    const [n, hp, dmg, rate, tall_, wide, , says] = FOES[round]; ready(p, { hp, max: hp, dmg, rate, cd: wait + 0.5 }); if (round) { p.tall = tall_; p.wide = wide; } b.f = [p]; b.phase = "you"; foe = p; grace = wait; COUNT.game("fights", "go"); HUD.toast(`${n}: "${says}"`, 3.2); show_(); loud(b, 0.7);
  }
  function show_() { meter = true; HUD.meter(FOES[round][0], Math.max(0, foe.brawl.hp / foe.brawl.max * 100)); }
  function quit(why, how = "quit") { if (foe) COUNT.game("fights", how); if (foe && foe.brawl) { foe.stance = foe.pose = 0; foe.jolt = undefined; } foe = null; if (meter) { meter = false; HUD.meter("", null); } late_ = null; player.stance = 0; player.jolt = undefined; if (why) HUD.toast(why, 3); }
  // you swung and it reached somebody. game.js asks this instead of hurt(), so there's no blood on it and no stars
  let late_ = null;      // it lands when your fist gets there, not when you hit the button
  function punch(p, a) { if (!foe || p !== foe) return land(p, a); late_ = { p, a, t: FISTS.LAND / 2.7 }; }
  function land(p, a) {
    const q = p.brawl, b = q.b, dx = Math.sin(a), dy = -Math.cos(a); if (p.down) return; if (!foe) { if (!can(b)) return; start(b, p); hit(b, p, 8, dx, dy, player.blow); if (p !== b.f[0]) return; return show_(); } if (p !== foe) { q.jolt = 0; SFX.thud(p.x, p.y); p.x += dx * 0.25; p.y += dy * 0.25; if (Math.random() < 0.4) HUD.toast("wrong one. that's an innocent idiot.", 2); return; }
    if (q.guard > 0) { SFX.slap(p.x, p.y, 8); q.cd = Math.min(q.cd, 0.1); q.mad = 1; return; }      // a few quick ones and they cover up. hitting that does nothing but make them mad, and the next one hurts more. back up and wait
    q.hits++; q.hitT = 1.3; const won = hit(b, p, 16 * rand(0.85, 1.2), dx, dy, player.blow); shake = Math.max(shake, 2); if (won) return win(b); if (q.hits >= (round < 2 ? 3 : 2)) { q.hits = 0; q.guard = 1.3; q.cd = 0.45; } show_();
  }
  function win(b) {
    const cash = FOES[round][6]; quit("", "won"); player.won = 2.6; b.f = []; streak++; GAME.pay(cash); SFX.cash(); player.hp = Math.min(100, player.hp + 25); round++;
    if (round >= FOES.length) { round = 0; b.phase = "champ"; b.t = 9; b.left = 0; loud(b, 1); SFX.win(); HUD.big("champ of the lot", "#ffd257", `${b.n}. $${cash}, and nobody will ever care`); return; }
    b.phase = "next"; b.t = 4.2; HUD.toast(`$${cash}, and somebody hands you a beer. step out if you're done. the next one's coming.`, 4);
  }
  // you got hit. their punches never kill you, the last one just turns the lights off
  function ouch(b, p, n, dx, dy, how = 1) {
    if (S().god) return; if (S().fed > 0) n *= 0.6; SFX.thud(player.x, player.y); { const d = D(player, b), in_ = d > R - 1.4; player.vx += in_ ? (b.x - player.x) / d * 4 : dx * 3; player.vy += in_ ? (b.y - player.y) / d * 4 : dy * 3; }      // near the edge the crowd shoves you back in
    player.jolt = 0; player.took = how; env.hurt = Math.min(0.6, env.hurt + n * 0.02); shake = Math.max(shake, 5); loud(b, 0.2); if (player.hp - n > 6) { player.hp -= n; return; }
    player.hp = 6; out = 3.6; S().out = 1; quit("", "lost"); player.down = 1; player.ko = how; player.downT = 0; player.pose = 0; player.vx = player.vy = 0; player.a = Math.atan2(-dx, dy); b.phase = "won"; b.t = 5; b.f = [p]; loud(b, 1); HUD.big("knocked out", "#ffb03a", pick(["somebody's already looking through your pockets", "you had him. everybody saw it. he had you more.", "the pavement's warm at least"]), 3);
  }
  function wake() { const b = BARS.reduce((a, q) => D(q, player) < D(a, player) ? q : a), n = Math.min(SAVE.cash, 20); out = 0; S().out = 0; player.down = 0; if (S().dead || S().busted) return; player.hp = 55; const a = Math.atan2(b.door[1] - b.y, b.door[0] - b.x) + Math.PI; player.x = b.x + Math.cos(a) * (R + 3.4); player.y = b.y + Math.sin(a) * (R + 3.4); player.vx = player.vy = 0; HUD.fade(); if (n) GAME.pay(-n); HUD.toast(n ? `you came to by the curb. somebody took $${n} for gas.` : "you came to by the curb. they checked, you've got no money.", 4.5); left = true; }
  let left = true;      // you have to step out before the circle takes you again

  hooks.ready.push(() => { for (const b of BARS) GAME.places.push({ kind: "fight", n: b.n, x: b.x, y: b.y, z: 0, r: R + 5, go }); });
  function go(p) { const b = BARS.find(q => q.n === p.n); if (foe || out || MISSIONS.cur) return ""; if (CREW.no()) return D(p, car) < R + 2 ? "nobody here's going to fight you. go on home." : ""; if (!b.phase) return late(b) ? S().stars ? "nobody fights with the cops here" : b.shut > 0 ? "everybody left. give it a minute." : "" : `they fight out here ${b.when}. nobody's proud of it.`; if (b.phase === "next") return "next one's coming. step out if you're done."; return car === player ? D(b, player) > R - 0.5 ? "watch, or step in the circle" : "" : "get out if you want some of this"; }
  hooks.step.push(dt => {
    const s = S(); if (quiet()) { for (const b of BARS) if (b.phase) clear(b); return; }
    const jump = wasX !== null && Math.hypot(car.x - wasX, car.y - wasY) > 60; wasX = car.x; wasY = car.y;
    if (out > 0) { player.vx = player.vy = 0; if ((out -= dt / (s.slow || 1)) <= 0) wake(); }
    if (player.jolt !== undefined) { player.jolt += dt / 0.3; if (player.jolt >= 1) player.jolt = undefined; } if (player.won > 0) player.won -= dt;
    if (late_) { const { p, a } = late_, d = D(p, player); if (d > FIT && d < 2.2) { const k = Math.min(d - FIT, 3 * dt) / d; player.x += (p.x - player.x) * k; player.y += (p.y - player.y) * k; } if ((late_.t -= dt) <= 0) { late_ = null; if (p === foe && !p.down && d < 2.2) land(p, a); } }
    cur = null;
    for (const b of BARS) {
      const d = D(b, car); if (b.shut > 0) b.shut -= dt; if (d > 190) { if (b.phase) clear(b); continue; }
      if (!b.phase) { if (d < 165 && late(b) && b.shut <= 0 && !s.stars) gather(b, jump || wasX === null); if (!b.phase) continue; }
      if (!late(b)) { if (foe) continue_(b, dt); else scatter(b, "", false); continue; }
      continue_(b, dt); if (d < 26) cur = b;
    }
  });
  function continue_(b, dt) {
    const s = S(), sp = Math.hypot(car.vx, car.vy), d = D(b, car); if (s.stars && d < 70) return scatter(b, "somebody yelled cops"); if (car !== player && (d < R + 4 + sp * 0.35 && sp > 2.3 || d < R + 1)) return scatter(b, "you parked in the middle of a fight. fight's over.");
    b.hype = Math.max(0, b.hype - dt * 0.12); b.all = b.all.filter(p => p.brawl && people.includes(p)); if (b.all.length < 6) return scatter(b, "");
    if ((b.wave -= dt) < 0) { b.wave = rand(1.1, 2.2); SFX.crowd(b.x, b.y, 0.35 + b.hype * 0.5); }
    for (const p of b.all) if (!b.f.includes(p)) { p.stance = 0; if (!p.brawl.jolt) p.jolt = undefined; stand(b, p, dt); if (!p.down && !p.hidden) for (const o of b.f) { const d = D(o, p); if (!o.down && d < 0.55 && d > 0.01) { p.x += (p.x - o.x) / d * (0.55 - d); p.y += (p.y - o.y) / d * (0.55 - d); } } }      // on the way back to their spot they step around whoever's going in
    const inside = car === player && D(b, player) < R - 0.7; if (!inside && D(b, player) > R + 0.6) left = false;
    if (foe && foe.brawl && foe.brawl.b === b) {
      if (!can(b)) { quit(); b.phase = "won"; b.t = 3; return; } if (D(b, player) > R + 3) { quit("you left. they're going to talk about that."); b.phase = "won"; b.t = 4; round = 0; return; }
      grace -= dt; player.stance = 1; player.mark = foe; const q = foe.brawl; if (Math.hypot(player.vx, player.vy) < 7) { s.aimT = Math.max(s.aimT || 0, 0.12); face_(player, foe, dt * 10); } if (grace > 0) { face_(foe, player, dt * 6); foe.stance = 1; if (D(foe, b) > R - 0.4) walk(foe, b.x, b.y, 1.8, dt); else foe.amp = 0; } else { if (q.guard > 0) q.swing = q.swing > 0 ? q.swing : 0; spar(b, foe, player, dt); }
      if (Math.random() < dt * 0.09) HUD.chat(pick(YELL), 2.2); return;
    }
    if (b.phase === "next") { b.t -= dt; if (!inside && D(b, player) > R + 0.4) { b.phase = "won"; b.t = 1.5; HUD.toast(`you're done. ${round} in a row.`, 3); round = 0; left = true; return; } if (b.t <= 0) { const p = pickOne(b); if (p && can(b)) next(b, p, 1.4); else b.t = 0.6; } return; }
    if (b.phase === "champ") { b.hype = 1; if ((b.t -= dt) <= 0) { b.phase = "talk"; b.t = 5; left = true; } return; }
    show(b, dt); if (inside && !left && can(b) && b.phase !== "you") { left = true; start(b); }
  }
  return { AT, WOOZY, POOR, BARS, ROWS, build, shapes, place, raise, bare, paint, own, tall, scare, punch, scatter, on: n => BARS.some(b => b.n === n && b.phase), get foe() { return foe; }, get cur() { return cur; }, get round() { return round; }, get out() { return out; },
    // close enough on foot that your fists should work, even with cops and missions off
    get near() { return !!cur && car === player && !out && D(cur, player) < R + 5; }, set rows(m) { rows = m; } };
})();
