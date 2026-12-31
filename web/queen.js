// queen mary's, the pub at the top of 11th hour. ryan asked for it and the name's his. looked at the real one from the street and from the air: long low brown brick, shingles, a pointed front door
// with boards on it off to one side, a shed on the other end, a big white lot full of holes, a sign on a pole, and a red barn next door. the crown, the cue in the rock, the moat's name and every word on it are ours.
// real 11th bends off northwest up there and ours goes straight, so it's as close as it gets. no map tool to run and no picture: signs are letters made of shapes (LETTERING).
"use strict";
const QUEEN = (() => {
  const NAME = "queen mary's", BARN = "the red barn", LMS = new Set([NAME, BARN]), C = { x: -955.5, y: -1301 }, U_ = [0, -1], N = [-1, 0], ALONG = Math.atan2(U_[1], U_[0]), W = 8, D = 4.5, H = 2.9, RISE = 0.42;      // u is up the street, which is left if you're looking at it. n is out toward 11th
  const at = (u, n) => ({ x: C.x + U_[0] * u + N[0] * n, y: C.y + U_[1] * u + N[1] * n }), rect = (a, b, c, d) => [[b, c], [a, c], [a, d], [b, d]].flatMap(([u, n]) => { const p = at(u, n); return [p.x, p.y]; });
  const LOT = [-13, 20, D, 27], WAY = -4, DOOR = 4.4, SIGN = [11.5, 26.2], ROCK = [-3.2, 7.4], STALLS = [-6.6, -0.6, 7.6, 10.7, 13.7], RED = { u: [25, 34], n: [6, 19], h: 3.3 }, EAT = at(1.6, 17.2);
  // the moat. where the holes are, how long and how wide
  const MOAT = [[-7.5, 18, 2.6, 1.3], [-10, 23.5, 1.7, 0.8], [3, 23.2, 3.4, 1.1], [8.6, 19, 1.6, 1], [15.4, 21.6, 2.8, 1.4], [16.6, 14.2, 1.2, 0.9], [9.2, 24.4, 1, 0.6]];
  const mine = c => c.i === Math.floor(C.x / 250) && c.j === Math.floor(C.y / 250), uv = (x, y) => [C.y - y, C.x - x], in_ = (x, y, e) => { const [u, n] = uv(x, y); return u > LOT[0] - e && u < LOT[1] + e && n > -D - e && n < LOT[3] + e || u > RED.u[0] - e && u < RED.u[1] + e && n > RED.n[0] - e && n < RED.n[1] + e; }, under = (x, y) => in_(x, y, 1);

  // ---------------------------------------------------------------- before the map gets indexed: two buildings, the lot, and a way in
  function build(map) {
    map.buildings.push({ p: rect(-W, W, -D, D), h: H, t: 1, lm: NAME }, { p: rect(...RED.u, ...RED.n), h: RED.h, t: 1, lm: BARN });
    map.areas.push({ k: "pad", own: 1, p: rect(LOT[0], LOT[1], LOT[2], LOT[3]) }, { k: "clear", own: 1, p: rect(LOT[0] - 1, LOT[1] + 1, -D - 2, LOT[3] + 2) });
    // straight out till it hits 11th. roads only connect where they share a corner, so 11th gets one there
    const o = at(WAY, 0); let hit = null; for (const r of map.roads) { if (r.c > 4) continue; for (let j = 0; j + 3 < r.p.length; j += 2) { const [ax, ay, bx, by] = r.p.slice(j, j + 4); if ((ay - o.y) * (by - o.y) >= 0) continue; const x = ax + (bx - ax) * (o.y - ay) / (by - ay); if (x < o.x && o.x - x < 60 && (!hit || x > hit.x)) hit = { r, j, x }; } }
    if (hit) { const x = Math.round(hit.x * 10) / 10; hit.r.p.splice(hit.j + 2, 0, x, o.y); map.roads.push({ c: 7, w: 7, k: 14408406, x: "place", p: [x, o.y, at(WAY, 22).x, o.y] }); }
  }
  function place(c) {
    for (const k of ["autoSpots", "lotSpots", "lotLamps"]) if (c[k]) c[k] = c[k].filter(s => !(Array.isArray(s) ? in_(s[0], s[1], 2) : in_(s.x, s.y, 2))); if (!mine(c)) return;
    c.props = c.props.filter(q => !((q.k === "ac" || q.k === "dumpster") && in_(q.x, q.y, 5)));
    const lamp = (u, n, z, wall, rgb) => c.lamps.push({ ...at(u, n), z, wall, lot: 1, rgb }); lamp(DOOR, D + 2.4, 3, 11, [1.9, 1.2, 0.6]); lamp(-4, D + 1.6, 2.5, 10, [1.7, 0.7, 0.6]); lamp(SIGN[0], SIGN[1] - 2, 6, 14, [1.3, 1.3, 1.5]);
    c.lotSpots = c.lotSpots || []; for (const u of STALLS) c.lotSpots.push({ ...at(u, D + 6), a: Math.PI / 2 });      // nose in, all day, like the real one
  }

  // ---------------------------------------------------------------- what it looks like
  const UP = [0, 1, 0], BRICK = [1.02, 1.5, 1.36], BROWN = [0.3, 0.18, 0.11], DARK = [0.13, 0.09, 0.07], ROOF = [0.62, 0.5, 0.4], WT = [0.93, 0.92, 0.87], BLUE = [0.05, 0.13, 0.42], GOLD = [0.95, 0.64, 0.1], RUBY = [0.72, 0.03, 0.07], ST = [0.5, 0.51, 0.53], ROCKY = [0.44, 0.43, 0.4], WOOD = [0.72, 0.5, 0.27], HOT = [5, 0.7, 0.7], GRN = [1, 4.2, 1.2];
  // one letter at a time, so the apostrophe and the periods don't leave a hole
  const SLIM = { "'": 0.4, ".": 0.6, " ": 2.6, I: 2.6 }, long = t => [...t].reduce((n, k) => n + (SLIM[k] ?? 4) + 1.5, -1.5), line = (b, t, put, n, col, w) => { let x = -long(t) / 2; for (const k of t) { const m = SLIM[k] ?? 4; if (k !== " ") LETTERING.write(b, k, (a, y) => put(x + m / 2 + a, y), n, col, w); x += m + 1.5; } };
  const kitOf = (bucket, box) => {
    const kit = bucket("kit"), S_ = CROWBAR.shaper(kit, at, U_, N), { P, limb, blob } = S_, B = (u, n, h, w, t, d, col, a = 0) => { const q = at(u, n); box(q.x, h, q.y, w, t, d, ALONG + a, "kit", col); };
    // words facing 11th, or up the street (side 1) and back down it (-1). h is the middle, wide is how long it gets, tip leans the whole thing
    const say = (t, u, n, h, wide, col, o = {}) => { const k = Math.min(wide / long(t), (o.tall || 9) / 6), f = o.side; line(kit, t, (a, v) => { const q = f ? at(u, n + f * a * k) : at(u - a * k, n); return [q.x, h + v * k, q.y]; }, f ? [0, 0, -f] : [-1, 0, 0], col, o.w || 0.5); };
    // the crown: a gold band, five points with a ball on each, and red velvet showing in the middle. tip is how far it's slid over
    const crown = (u, h, n, r, tip = 0) => { const c = Math.cos(tip), s = Math.sin(tip), T = (x, y, z) => [u + x * c + y * s, h + y * c - x * s, n + z], K = 20, ring = (i, y, k = 1) => T(Math.cos(i / K * TAU) * r * k, y, Math.sin(i / K * TAU) * r * k), out = i => S_.V(Math.cos(i / K * TAU), 0, Math.sin(i / K * TAU)), y = i => r * (i % 4 === 2 ? 1.35 : i % 4 === 0 ? 0.62 : 0.95);
      for (let i = 0; i < K; i++) { const q = [ring(i, 0), ring(i + 1, 0), ring(i + 1, y((i + 1) % K), 1.12), ring(i, y(i), 1.12)].map(v => P(...v)); for (const e of [1, -1]) kit.quad(...q, out(i + 0.5).map(v => v * e), e > 0 ? GOLD : GOLD.map(v => v * 0.6)); limb(ring(i, 0.08 * r), ring(i + 1, 0.08 * r), r * 0.1, r * 0.1, GOLD.map(v => v * 0.8), 6); if (i % 4 === 2) { blob(...ring(i, y(i) + r * 0.08, 1.12), r * 0.13, r * 0.13, r * 0.13, GOLD, 8, 6); blob(...ring(i, r * 0.42, 1.06), r * 0.1, r * 0.13, r * 0.1, i % 8 === 2 ? RUBY : BLUE, 8, 5); } }
      blob(...T(0, r * 0.3, 0), r * 0.92, r * 0.62, r * 0.92, RUBY, 14, 8); };
    return { kit, B, say, crown, ...S_ };
  };
  function shapes({ walls, roof, rects, gablet, bump, windw, backs, bucket, box, CELL: K, kit: decal, sconce }) {
    const side = (S, x, y) => S.Es.find(e => e.nx * x + e.ny * y > 0.9), run = (F, u) => { const p = at(u, D); return (p.x - F.x) * F.ux + (p.y - F.y) * F.uy; };
    return { [NAME](b, S) {
      const { kit, P, B, say, limb, crown } = kitOf(bucket, box), F = side(S, ...N), Q = rects(b.p), f = D + 0.02, r0 = run(F, DOOR), win = (u, w) => { F.res.push([run(F, u) - w / 2, run(F, u) + w / 2]); windw(F, run(F, u), w, 1.05, 1.15, K.wide, 1, { trim: BROWN, head: 1 }); };
      b.ownSign = 1; b.flatY = 0; S.wall = "brick"; S.wc = BRICK; S.pm = "brick"; walls(b.p, 0, H, "brick", BRICK, 3.2, 3, false); const top = roof(Q, Q.R[0], H, RISE, 0, "shingle", ROOF, "siding", BROWN, BROWN, 0.6).top; b.signY = top; for (const E of S.Es) if (E !== F) backs(b, S, E, 3, { pier: BRICK });
      // the door: a pointed front that sticks out, boards up and down it, and a pair of doors nobody's ever seen both open
      bump(F, r0 - 2.1, r0 + 2.1, 0, H - 0.1, 0, 1, BROWN, "siding"); gablet(F, r0, 4.4, -3.9, 1.05, H - 0.1, 1.75, "shingle", ROOF, "siding", BROWN, DARK); const g = f + 1; for (let i = -5; i <= 5; i++) if (Math.abs(i) > 2) B(DOOR + i * 0.38, g, 0, 0.05, H - 0.15, 0.05, DARK);
      B(DOOR, g + 0.02, H - 0.25, 4.3, 0.18, 0.1, DARK); for (const e of [-1, 1]) limb([DOOR + e * 1.9, H - 0.1, g + 0.05], [DOOR, H + 1.45, g + 0.05], 0.07, 0.07, DARK, 5); limb([DOOR, H - 0.1, g + 0.05], [DOOR, H + 1.5, g + 0.05], 0.07, 0.07, DARK, 5);
      B(DOOR, g, 0, 2, 2.35, 0.08, DARK); for (const e of [-1, 1]) { B(DOOR + e * 0.47, g + 0.05, 0.05, 0.88, 2.2, 0.06, [0.38, 0.2, 0.1]); for (const h of [0.35, 1.75]) B(DOOR + e * 0.47, g + 0.09, h, 0.8, 0.08, 0.03, DARK); B(DOOR + e * 0.12, g + 0.11, 1, 0.05, 0.4, 0.05, GOLD); } say("BOW", DOOR + 0.47, g + 0.1, 1.45, 0.52, WT); say("OR TIP", DOOR - 0.47, g + 0.1, 1.45, 0.62, WT); B(DOOR, g + 0.8, 0.02, 2.2, 0.03, 1.4, RUBY);
      crown(DOOR, H + 1.72, D + 0.75, 0.72, 0.22);
      // the rest of the front: two windows with beer lights in them, and the rules
      for (const [u, t, col] of [[-1.7, "OPEN", GRN], [-5.6, "COLD", HOT]]) { win(u, 1.9); say(t, u, f + 0.14, 1.62, 1.35, col, { tall: 0.5 }); } B(-3.65, f, 1.05, 1.5, 1.25, 0.06, WT); ["THE TABLE", "IS SQUARE.", "WE KNOW."].forEach((t, i) => say(t, -3.65, f + 0.05, 2.02 - i * 0.36, 1.25, i > 1 ? RUBY : BLUE, { tall: 0.25 })); B(0.9, f, 1.05, 1.5, 1.25, 0.06, WT); ["KNIGHTS", "HALF OFF", "MUST HAVE HORSE"].forEach((t, i) => say(t, 0.9, f + 0.05, 2.02 - i * 0.36, 1.32, i > 1 ? RUBY : BLUE, { tall: 0.25 }));
      for (const u of [DOOR + 2.6, DOOR - 2.55, -7.5]) sconce(F, run(F, u), 1.95); B(-2.4, D + 0.9, 0, W * 2 - 5, 0.1, 1.7, [0.66, 0.64, 0.6]);
      // the name on the roof, for whoever's straight above
      const s = Math.hypot(1, RISE), up = (t, u, n0, k) => line(kit, t, (a, v) => { const n = n0 - v * k / s; return P(u - a * k, H + (D - n) * RISE + 0.09, n).slice(0, 3); }, [N[0] * RISE / s, 1 / s, 0], WT, 0.55); up("QUEEN", -3, 1.05, 0.29); up("MARY'S", -3, 3.2, 0.31);
      // the shed on the end, and the patio out back that nobody admits is there
      B(-W - 1.9, -0.6, 0, 3.6, 2.15, 5.4, BROWN); B(-W - 1.9, -0.6, 2.15, 4, 0.12, 5.9, ST); B(-W - 1.9, 2.13, 0.05, 1.5, 1.9, 0.06, DARK); say("ROYAL ICE", -W - 1.9, 2.18, 1.35, 1.3, WT);
    }, [BARN](b, S) {
      // next door. it's got nothing to do with anything, it's just always been there
      const { kit, P, B, limb } = kitOf(bucket, box), red = [0.56, 0.09, 0.06], tin = [0.6, 0.62, 0.64], [u0, u1] = RED.u, [n0, n1] = RED.n, h = RED.h, m = (u0 + u1) / 2, w = (u1 - u0) / 2 + 0.3, L = [[-w, h - 0.1], [-w * 0.66, h + 2.3], [0, h + 3.4], [w * 0.66, h + 2.3], [w, h - 0.1]];
      b.ownSign = 1; b.flatY = 0; S.wall = "siding"; S.wc = red; walls(b.p, 0, h, "siding", red, 3.2, 3, false);
      for (let i = 0; i < 4; i++) { const [a, y] = L[i], [c, z] = L[i + 1], l = Math.hypot(c - a, z - y), v = S_V((y - z) / l, (c - a) / l); kit.quad(P(m + a, y, n0 - 0.4), P(m + c, z, n0 - 0.4), P(m + c, z, n1 + 0.4), P(m + a, y, n1 + 0.4), v, tin); for (let j = 1; j < 9; j++) { const n = lerp(n0, n1, j / 9); limb([m + a, y + 0.03, n], [m + c, z + 0.03, n], 0.035, 0.035, tin.map(k => k * 0.8), 4); } for (const [n, e] of [[n1 + 0.41, 1], [n0 - 0.41, -1]]) limb([m + a, y, n], [m + c, z, n], 0.09, 0.09, WT, 5); }
      for (const [n, e] of [[n1, 1], [n0, -1]]) for (const [a, y, c, z] of [[L[0][0] + 0.3, h, L[1][0], L[1][1]], [L[1][0], L[1][1], 0, L[2][1]], [0, L[2][1], L[3][0], L[3][1]], [L[3][0], L[3][1], L[4][0] - 0.3, h]]) kit.quad(P(m + a, h - 0.05, n), P(m + c, h - 0.05, n), P(m + c, z, n), P(m + a, y, n), [N[0] * e, 0, 0], red);
      const f = n1 + 0.03; B(m, f, 0, 3.4, 2.9, 0.08, red.map(v => v * 0.8)); for (const e of [-1, 1]) { B(m + e * 1.7, f + 0.03, 0, 0.16, 3, 0.08, WT); limb([m + e * 1.6, 0.1, f + 0.08], [m, 2.8, f + 0.08], 0.06, 0.06, WT, 4); } B(m, f + 0.03, 2.9, 3.6, 0.16, 0.08, WT); B(m, f, h + 0.9, 1.2, 1.3, 0.08, WT); B(m, f + 0.04, h + 1, 1, 1.1, 0.06, [0.2, 0.24, 0.27]); B(m, f + 0.08, h + 1.5, 1, 0.07, 0.04, WT);
    } };
  }
  const S_V = (u, h) => [U_[0] * u, h, U_[1] * u];
  // every time the block gets built: the moat, and what falls over
  function raise(c, { loose, box, bucket }) {
    if (!mine(c)) return; const { kit, P, B, limb, blob, say, crown } = kitOf(bucket, box), put = (k, u, n, hw, hl, ht, draw, o) => { const q = at(u, n); loose(k, q.x, q.y, ALONG, hw, hl, ht, draw, o); };
    MOAT.forEach(([u, n, a, b], i) => { const K = 26, r = (j, s) => { const t = j / K * TAU, k = s * (1 + 0.13 * Math.sin(t * 2 + i * 1.7) + 0.08 * Math.sin(t * 3 + i)); return [u + Math.cos(t) * a * k, n + Math.sin(t) * b * k]; }; for (const [s, y, col] of [[1.16, 0.09, [0.34, 0.29, 0.22]], [1, 0.098, [0.15, 0.125, 0.085]], [0.84, 0.105, [0.2, 0.2, 0.17]], [0.5, 0.112, [0.25, 0.28, 0.29]]]) for (let j = 0; j < K; j++) { const p = r(j, s), q = r(j + 1, s); kit.quad(P(u, y, n), P(p[0], y, p[1]), P((p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2), P(q[0], y, q[1]), UP, col); } });
    // the sign by the road. it got hit once and they straightened it out most of the way
    { const [u, n] = SIGN, T = 4.1; put("bigsign", u, n, 0.3, 0.3, T + 3, () => { limb([u, 0, n], [u, T + 0.1, n], 0.17, 0.14, [0.36, 0.25, 0.17], 8); B(u, n, T, 0.42, 2, 4.4, ST); for (const e of [1, -1]) { B(u + e * 0.215, n, T + 0.08, 0.03, 1.84, 4.24, WT); const x = u + e * 0.24; say("QUEEN MARY'S", x, n, T + 1.36, 3.9, BLUE, { side: e, tall: 0.75, w: 0.7 }); say(e > 0 ? "PUB. MIND THE MOAT" : "SHE'S IN. PROBABLY", x, n, T + 0.52, 3.5, RUBY, { side: e, tall: 0.36, w: 0.6 }); } crown(u, T + 2, n, 0.42, -0.2); }, { keep: 0.6, hard: 5, col: BLUE }); }
    { const n = 24.6, u = 5.8; put("moatsign", u, n, 0.8, 0.1, 1.5, () => { for (const e of [-0.6, 0.6]) limb([u + e, 0, n], [u + e, 1.5, n], 0.05, 0.05, WOOD, 5); B(u, n + 0.07, 0.65, 1.7, 0.85, 0.06, WT); say("THE MOAT", u, n + 0.11, 1.26, 1.4, BLUE, { tall: 0.26 }); say("NO LIFEGUARD", u, n + 0.11, 0.9, 1.4, RUBY, { tall: 0.2 }); }, { keep: 0.94, hard: 0.6, col: WT }); }
    // the cue in the rock
    { const [u, n] = ROCK; put("cuerock", u, n, 0.6, 0.6, 1.9, () => { blob(u, 0.24, n, 0.72, 0.52, 0.62, ROCKY, 9, 6); blob(u + 0.3, 0.12, n + 0.32, 0.4, 0.3, 0.34, ROCKY.map(v => v * 0.85), 8, 5); const p = (t, r = 0) => [u + 0.02 + t * 0.12, 0.7 + t * 1.25, n + r]; limb(p(0), p(0.55), 0.024, 0.034, WOOD, 7); limb(p(0.55), p(0.58), 0.037, 0.037, GOLD, 7); limb(p(0.58), p(1), 0.036, 0.042, DARK, 7); blob(...p(1.01), 0.045, 0.035, 0.045, WT, 7, 5); B(u - 1.1, n + 0.1, 0, 0.06, 0.75, 0.06, WOOD); B(u - 1.1, n + 0.15, 0.7, 0.95, 0.55, 0.05, WT); say("PULL IT AND", u - 1.1, n + 0.19, 1.1, 0.8, BLUE, { tall: 0.15 }); say("YOU'RE KING", u - 1.1, n + 0.19, 0.85, 0.8, RUBY, { tall: 0.15 }); }, { keep: 0.92, hard: 3, col: ROCKY }); }
    // a picket fence along the barn's side of the lot, more or less
    for (let i = 0; i < 6; i++) { const n = 5.6 + i * 2.5; put("picket", 22.2, n, 0.06, 1.2, 1.5, () => { for (let k = 0; k < 9; k++) { const h = 1.35 + Math.sin(i * 7 + k * 2.3) * 0.09; if ((i * 9 + k) % 13 !== 5) B(22.2, n - 1.12 + k * 0.28, 0.04, 0.03, h, 0.24, [0.5, 0.44, 0.36].map(v => v * (0.9 + (i * 3 + k * 5) % 7 * 0.03))); } for (const h of [0.35, 1.05]) B(22.23, n, h, 0.05, 0.09, 2.45, [0.4, 0.34, 0.27]); }, { keep: 0.9, hard: 0.8, col: [0.5, 0.44, 0.36] }); }
    for (const u of STALLS) put("wheelstop", u, D + 2.9, 0.85, 0.09, 0.14, () => B(u, D + 2.9, 0.05, 1.7, 0.13, 0.18, [0.6, 0.58, 0.53]), { keep: 0.98, hard: 0.6 });
    put("bucket", DOOR - 2.7, D + 1.3, 0.2, 0.2, 0.5, () => limb([DOOR - 2.7, 0.1, D + 1.3], [DOOR - 2.7, 0.45, D + 1.3], 0.15, 0.19, RUBY, 10), { keep: 0.96, hard: 0.3, col: RUBY });
  }

  // ---------------------------------------------------------------- lunch, and the rock. the food works like the tacos do (perks.js)
  const open = () => env.hour >= 10 || env.hour < 2, ATE = ["the bloody mary comes with a pickle, a slider and a whole crawfish. that's lunch.", "you bowed. they gave you extra olives.", "it's got a chicken wing on a stick in it. you could fight a dragon. a small one."], KID = ["virgin mary and a grilled cheese. you're a knight now. no, there's no paperwork.", "chicken fingers. the queen cut them up for you."];
  const STUCK = ["it didn't move.", "it didn't move. somebody at the window's laughing.", "you pulled a muscle instead.", "it wiggled. no it didn't.", "the last guy used a truck. still here.", "that's a good grip. wrong rock."];
  let won = false; const PULL = { kind: "crawl", n: "the cue in the rock", ...at(ROCK[0], ROCK[1]), r: 1.7, go(p, now) {
    const S = GAME.S; if (car !== player || S.dead || S.busted || S.enter || S.mount || S.carry || MISSIONS.cur || S.stars || Math.hypot(player.vx, player.vy) > 0.6 || p.used > now) return ""; p.used = now + 3.5; if (won) { HUD.toast("you already did it. let somebody else be king.", 2.6); return ""; }
    SFX.punch?.(player.x, player.y); if (Math.random() > 1 / 9) { HUD.toast(pick(STUCK), 2.6); return ""; } won = true; if (SAVE.crime) GAME.pay(49); SFX.pickup(); HUD.toast("it came out. everybody bowed. then they made you put it back." + (SAVE.crime ? " $49." : ""), 5); return "";
  } };
  hooks.ready.push(() => {
    GAME.places.push({ kind: "food", n: NAME, ...EAT, z: groundAt(EAT.x, EAT.y, 0).z, r: 4.2, what: "the bloody mary", go(p, t) { if (GAME.S.stars) return "the queen doesn't see anybody with cops on 'em. lose 'em first."; if (!open()) return `${NAME}. opens at 10.`; p.said = CREW.no() ? KID : ATE; return PERKS.eat(p, t); } }, PULL);
  });
  return { NAME, BARN, LMS, C, LOT, SIGN, ROCK, STALLS, WAY, EAT, PULL, at, build, place, raise, shapes, under, get won() { return won; } };
})();
