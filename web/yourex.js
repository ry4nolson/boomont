// yourex, on washyursister. the other delivery company, from a tiktok comment that asked for the terminal and its little trucks. they threw your stuff in the yard too, that's the joke.
// the name's ours. same rules as danile: every joke's on the company, never on whoever works there, and nothing here copies the real one's name, colors or sign.
// where the real one sits isn't in the small city, so this is an empty stretch out by the west end. the trucks are `yourex` in models.js, what they get up to is drops.js.
// no map tool to run and no picture either, every sign is letters made of shapes (LETTERING).
"use strict";
const YOUREX = (() => {
  const NAME = "yourex", W = 21, D = 10, H = 7, ROAD = 1424, C = { x: -2526, y: 1475 };
  // the front looks north, at the road. u is to your left when you're looking at it, n is out toward the road
  const N = [0, -1], U_ = [1, 0], at = (u, n) => ({ x: C.x + u, y: C.y - n }), rect = (a, b, c, d) => [[a, d], [b, d], [b, c], [a, c]].flatMap(([u, n]) => { const p = at(u, n); return [p.x, p.y]; });
  const LOT = [-30, 30, -D - 2, 42], DOCKS = [-9, -4, 1, 6, 11, 16], IN = -25, OUT = 25, POLE = [-15, 40], DUMMY = [-26.5, 0], mine = c => c.i === Math.floor(C.x / 250) && c.j === Math.floor(C.y / 250), in_ = (x, y, e) => { const u = x - C.x, n = C.y - y; return u > LOT[0] - e && u < LOT[1] + e && n > LOT[2] - e && n < LOT[3] + 2 + e; }, under = (x, y) => in_(x, y, 1.5);

  // ---------------------------------------------------------------- before the map gets indexed: the building, the lot, and a way in and a way out
  function build(map) {
    map.buildings.push({ p: rect(-W, W, -D, D), h: H, t: 1, lm: NAME }); map.areas.push({ k: "pad", own: 1, p: rect(...LOT) }, { k: "clear", own: 1, p: rect(LOT[0] - 2, LOT[1] + 2, LOT[2] - 2, LOT[3] + 4) });
    const y = at(0, 24).y, ends = [IN, OUT].map(u => [at(u, 0).x, FLICKS.tap(map, at(u, 0).x, ROAD)]); if (ends.every(e => e[1] !== null)) map.roads.push({ c: 7, w: 7, k: 14408406, x: "place", p: [ends[0][0], ends[0][1], ends[0][0], y, ends[1][0], y, ends[1][0], ends[1][1]] });
  }
  // once a block: the lights, the trucks, and what fell off them
  function place(c, prop) {
    for (const k of ["autoSpots", "lotSpots", "lotLamps"]) if (c[k]) c[k] = c[k].filter(s => !(Array.isArray(s) ? in_(s[0], s[1], 2) : in_(s.x, s.y, 2))); if (!mine(c)) return; c.props = c.props.filter(q => !((q.k === "ac" || q.k === "dumpster") && in_(q.x, q.y, 0)));
    const lamp = (u, n, z, wall, rgb) => c.lamps.push({ ...at(u, n), z, wall, lot: 1, rgb }), put = (k, u, n, a, col, s = 1, z = 0) => { const q = at(u, n); prop(k, q.x, q.y, z, a, col); c.props[c.props.length - 1].s = s; };
    for (const u of [-29.4, 0, 29.4]) { put("lotlamp", u, 37, Math.PI / 2, 0x55585c); lamp(u, 35.5, 8.4, 22, [1.3, 1.15, 0.85]); } for (const u of [-6.5, 3.5, 13.5]) lamp(u, D + 2, 4.9, 12, [1.5, 1.35, 1]); lamp(-16.5, D + 2.4, 2.9, 10, [1.7, 1.2, 0.6]);
    c.lotSpots = c.lotSpots || []; DOCKS.forEach((u, i) => { if (i !== 2) c.lotSpots.unshift({ ...at(u, D + 3.7), a: 0, t: "yourex", used: false }); }); for (const u of [-19, -16, -13]) if (u !== -16) c.lotSpots.push({ ...at(u, D + 8), a: Math.PI });
    // the door nobody parked at, and what's been thrown at the practice house
    let s = 409; const R = () => (s = s * 16807 % 2147483647) / 2147483647, box = (u, n, k = 1, z = 0) => put("parcel", u, n, R() * 3, [0xeeece4, 0xf4f2ec, 0xc49a68][R() * 3 | 0], k, z); for (let i = 0; i < 9; i++) box(1 + (R() - 0.5) * 3, D + 1.2 + R() * 3.4, 0.9 + R() * 0.5); for (let i = 0; i < 8; i++) box(DUMMY[0] + (R() - 0.5) * 4.2, DUMMY[1] + 0.8 + R() * 3.2, 0.8 + R() * 0.5);
  }

  // ---------------------------------------------------------------- what it looks like
  const UP = [0, 1, 0], WALL = [1.22, 1.2, 1.12], RED = [0.42, 0.045, 0.075], GOLD = [0.95, 0.5, 0.04], HOT = [3.4, 1.7, 0.2], GLOW = [3.2, 0.4, 0.5], BK = [0.05, 0.05, 0.055], ST = [0.55, 0.56, 0.58], WT = [1.1, 1.08, 1.0], INK = [0.07, 0.06, 0.07], PLY = [0.62, 0.46, 0.28], YEL = [1, 0.68, 0.06];
  // words standing up. x, y is the middle on the map, h is the middle up and down, wide is how long it gets, f is which way it looks. col can be one color for every letter
  function words(b, t, x, y, h, wide, f, col, o = {}) { const k = Math.min(wide / LETTERING.wide(t), (o.tall || 9) / 6), x0 = -LETTERING.wide(t) / 2; [...t].forEach((ch, i) => { if (ch === " ") return; const m = x0 + i * 5.5 + 2; LETTERING.write(b, ch, (a, v) => { const e = (m + a) * k; return [x + f[1] * e, h + v * k, y - f[0] * e]; }, [f[0], 0, f[1]], typeof col === "function" ? col(i) : col, o.w || 0.42); }); }
  const two = (a, b) => i => i < 4 ? a : b;      // your, ex
  const kitOf = (bucket, box) => { const b = bucket("kit"), S_ = CROWBAR.shaper(b, at, U_, N), B = (u, n, h, w, t, d, col, a = 0, m = "kit") => { const q = at(u, n); box(q.x, h, q.y, w, t, d, a, m, col); }, say = (t, u, n, h, wide, col, o) => { const q = at(u, n); words(b, t, q.x, q.y, h, wide, N, col, o); }; return { b, B, say, ...S_ }; };
  function shapes({ walls, deck, band, bucket, box, kit, lean, CELL: K, K: { Y } }) {
    return { [NAME](b, S) {
      const { b: k, B, say, P } = kitOf(bucket, box), F = S.Es.find(e => e.ny < -0.9), V = u => F.ux > 0 ? u + W : W - u, flat = (u0, u1, n0, n1, col, h = Y.lot + 0.012) => k.quad(P(u0, h, n0), P(u1, h, n0), P(u1, h, n1), P(u0, h, n1), UP, col), door = (u, hw, h0, h1, d, c, col) => kit(F, V(u) - hw, V(u) + hw, h0, h1, d, c, col);
      walls(b.p, 0, H, "stucco", WALL, 6, 3, false); deck(b, b.p, H, 0.9, "stucco", WALL, [0.72, 0.72, 0.7], S.R, { units: 0, bare: 1, clean: 1 }); band(b.p, 0, 1, 0.05, ST, "kit", false); band(b.p, H - 1, H - 0.45, 0.07, RED); band(b.p, H - 1.25, H - 1.08, 0.07, GOLD); b.ownSign = 1; b.signY = H + 1.2; F.res.push([0, F.l]);
      // on the roof, for whoever's looking straight down
      { const t = "YOUREX", kk = 30 / LETTERING.wide(t), x0 = -LETTERING.wide(t) / 2; [...t].forEach((ch, i) => LETTERING.write(k, ch, (a, v) => P((x0 + i * 5.5 + 2 + a) * kk, H + 0.12, 1.5 + v * kk), UP, two(RED, GOLD)(i), 0.62)); const s = "SORRY ABOUT YOUR PORCH", q = 24 / LETTERING.wide(s); LETTERING.write(k, s, (a, v) => P(a * q, H + 0.12, -6 + v * q), UP, INK, 0.5); }
      for (const [u, n] of [[-17.5, -6.5], [17.5, -6.5], [17.5, 6]]) { B(u, n, H, 2.4, 1.3, 1.9, [0.7, 0.71, 0.7]); B(u, n, H + 1.3, 1.5, 0.08, 1.5, BK); }
      // the docks. a door, two bumpers, a number and a light each
      DOCKS.forEach((u, i) => { door(u, 1.55, 0.7, 4, 0.08, K.rollup, i === 2 ? [0.3, 0.3, 0.32] : [0.95, 0.96, 0.98]); for (const e of [-1, 1]) { B(u + e * 1.68, D + 0.12, 0.6, 0.24, 3.5, 0.24, YEL); B(u + e * 1.1, D + 0.2, 0.55, 0.3, 0.5, 0.36, BK); } B(u, D + 0.12, 4.05, 3.6, 0.22, 0.24, BK); say(String(i + 1), u, D + 0.1, 4.75, 0.6, RED, { tall: 0.75 }); for (const e of [-2.5, 2.5]) if (e < 0 || i === 5) flat(u + e - 0.06, u + e + 0.06, D + 0.3, D + 8, YEL); });
      B(1, D + 0.24, 1.6, 2.9, 0.95, 0.06, PLY); say("THIS ONE LEFT", 1, D + 0.3, 2.28, 2.5, INK); say("DIDN'T SAY WHY", 1, D + 0.3, 1.85, 2.5, RED);
      // the name, and where people go in
      B(-16.4, D + 0.75, 0, 8.4, 6.3, 1.5, RED); say("YOUREX", -16.4, D + 1.56, 5.3, 7, two([1.7, 1.6, 1.5], HOT), { w: 0.62 });
      door(-17.4, 0.95, 0.05, 2.6, 1.56, K.shopdoor, [0.9, 1, 1.05]); door(-15.4, 0.95, 0.05, 2.6, 1.56, K.shopdoor, [0.9, 1, 1.05]); lean(F, V(-16.4) - 4.4, V(-16.4) + 4.4, 1.5, 3.55, 3.3, 3.1, "metal", GOLD, GOLD, 0.2); say("WE SAID WE'D CALL", -16.4, D + 1.56, 4.18, 6.4, [1.7, 1.6, 1.5], { tall: 0.42 });
      for (const [u, a, c] of [[-19.4, "YOU DROP IT OFF", "THEN WE DROP IT"], [-13.4, "RETURNS", "NO TAKE BACKS"]]) { B(u, D + 1.55, 1.3, 1.6, 1, 0.08, WT); say(a, u, D + 1.6, 2.02, 1.4, INK); say(c, u, D + 1.6, 1.62, 1.4, RED); }
      for (const [w, u] of [[[1, 0], W], [[-1, 0], -W]]) { const q = at(u + w[0] * 0.09, 0); words(k, "YOUREX", q.x, q.y, 3.6, 13, w, two(RED, GOLD), { w: 0.6 }); }
      // paint on the lot, which way's in, and somewhere to back up to
      for (const u of [-20.5, -17.5, -14.5, -11.5]) flat(u - 0.05, u + 0.05, D + 5.4, D + 10.6, WT); for (const [u, d] of [[IN, -1], [OUT, 1]]) { const n = 34; flat(u - 0.14, u + 0.14, n - 1.6, n + 1.2, YEL); k.tri(P(u - 0.55, Y.lot + 0.014, n + d * 1.2), P(u + 0.55, Y.lot + 0.014, n + d * 1.2), P(u, Y.lot + 0.014, n + d * 2.5), UP, YEL); }
    } };
  }
  // every time the block gets built: what falls over
  function raise(c, { loose, box, bucket }) {
    if (!mine(c)) return; const { b, B, limb, say } = kitOf(bucket, box), put = (k, u, n, hw, hl, ht, draw, o) => { const q = at(u, n); loose(k, q.x, q.y, 0, hw, hl, ht, draw, o); };
    // the sign out front. it says one thing coming and another thing going
    { const [u, n] = POLE, q = at(u, n), T = 4.4; put("bigsign", u, n, 0.5, 2.7, 8, () => {
      for (const e of [-2.2, 2.2]) limb([u, 0, n + e], [u, T + 0.4, n + e], 0.17, 0.15, ST, 10); B(u, n, T, 0.44, 2.3, 7.6, RED); B(u, n, T + 2.3, 0.6, 0.16, 7.9, GOLD); B(u, n, T - 1.75, 0.38, 1.65, 6.2, WT);
      for (const e of [1, -1]) { const x = q.x + e * 0.24, f = [e, 0]; words(b, "YOUREX", x, q.y, T + 1.15, 6.7, f, two([1.8, 1.7, 1.6], HOT), { w: 0.62 }); words(b, e > 0 ? "IT'S NOT YOU" : "WE'VE CHANGED", x, q.y, T - 0.5, 5, f, INK, { tall: 0.6 }); words(b, e > 0 ? "IT'S YOUR ADDRESS" : "THE DELIVERY WINDOW", x, q.y, T - 1.28, 5.4, f, RED, { tall: 0.6 }); }
    }, { keep: 0.6, hard: 5, col: ST, legs: [[0, -2.2, 0.17, 0.17], [0, 2.2, 0.17, 0.17]] }); }
    // where they train. it's a plywood house with a welcome mat, and it's had a rough week
    { const [u, n] = DUMMY; put("billboard", u, n, 2.1, 0.3, 3.4, () => { const y = 0.1; B(u, n, y, 3.8, 2.3, 0.12, PLY); b.tri([...put3(u - 2.1, y + 2.3, n + 0.02)], [...put3(u + 2.1, y + 2.3, n + 0.02)], [...put3(u, y + 3.4, n + 0.02)], [0, 0, -1], [0.4, 0.1, 0.08]); b.tri([...put3(u - 2.1, y + 2.3, n - 0.05)], [...put3(u + 2.1, y + 2.3, n - 0.05)], [...put3(u, y + 3.4, n - 0.05)], [0, 0, 1], PLY); B(u, n + 0.08, y, 0.85, 1.75, 0.05, RED); for (const e of [-1.25, 1.25]) B(u + e, n + 0.08, y + 0.95, 0.75, 0.7, 0.05, [0.2, 0.32, 0.45]); for (const [e, h, r] of [[-0.8, 1.9, 0.16], [0.75, 0.5, 0.2], [1.5, 1.95, 0.13]]) limb([u + e, h, n + 0.07], [u + e, h, n + 0.09], r, r, INK, 9); say("PRACTICE", u, n + 0.09, y + 2.06, 2.2, INK, { tall: 0.3 }); for (const e of [-1.5, 1.5]) limb([u + e, 0, n - 1], [u + e, 2, n - 0.06], 0.05, 0.05, PLY, 4); B(u, n + 1.1, 0.06, 1.2, 0.04, 0.7, [0.3, 0.2, 0.12]); }, { keep: 0.9, hard: 1.2, col: PLY }); }
    for (const u of [-20.9, -11.9]) put("bollard", u, D + 2, 0.13, 0.13, 1.1, () => limb([u, 0, D + 2], [u, 1.05, D + 2], 0.12, 0.12, YEL, 8), { keep: 0.9, hard: 1.6, col: YEL });
  }
  const put3 = (u, h, n) => { const q = at(u, n); return [q.x, h, q.y, 0.125, 0.875]; };
  return { NAME, C, DOCKS, DUMMY, at, build, place, raise, shapes, under };
})();
