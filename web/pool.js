// 13 break, the pool hall on college. it used to be ditches, and the letters are still on the wall if you look. both names are ryan's.
// this is the outside, the front door, and getting the game downloaded. the table and everybody you play is rack.js, and that only comes down once you're playing.
// between avalanche and glenfail on the south side, like the real one. we couldn't find a picture of it, so how it looks is a guess.
// no map tool to run and no picture either: every sign is letters made of shapes (LETTERING).
"use strict";
const POOL = (() => {
  const NAME = "13 break", W = 12, D = 9, H = 4.6, C = { x: -2722, y: 1298 };
  // the front looks north, at the road. u is to your left when you're looking at it, n is out toward the road
  const N = [0, -1], U_ = [1, 0], at = (u, n) => ({ x: C.x + u, y: C.y - n }), rect = (a, b, c, d) => [[a, d], [b, d], [b, c], [a, c]].flatMap(([u, n]) => { const p = at(u, n); return [p.x, p.y]; });
  const LOT = [-17, 17, D, 25], STALLS = [-14.5, -11.5, -8.5, 8.5, 11.5, 14.5], POLE = [9.5, 23.2], DOOR = at(0, D + 1.1);
  const mine = c => c.i === Math.floor(C.x / 250) && c.j === Math.floor(C.y / 250), r1 = v => Math.round(v * 10) / 10;
  const in_ = (x, y, e) => { const u = x - C.x, n = C.y - y; return u > LOT[0] - e && u < LOT[1] + e && n > -D - e && n < LOT[3] + 2 + e; }, under = (x, y) => in_(x, y, 1.5);      // no trees in here

  // ---------------------------------------------------------------- before the map gets indexed: the building, the lot, and a way in off college
  function build(map) {
    map.buildings.push({ p: rect(-W, W, -D, D), h: H, t: 1, lm: NAME }); map.areas.push({ k: "pad", own: 1, p: rect(...LOT) }, { k: "clear", own: 1, p: rect(LOT[0] - 2, LOT[1] + 2, -D - 3, LOT[3] + 3) });
    // straight out till it hits college. roads only connect where they share a corner, so college gets one there
    const x = at(-2, 0).x, y0 = at(0, LOT[3] - 9).y; let hit = null; for (const r of map.roads) { if (r.c !== 2) continue; for (let j = 0; j + 3 < r.p.length; j += 2) { const [ax, ay, bx, by] = r.p.slice(j, j + 4); if ((ax - x) * (bx - x) >= 0) continue; const y = ay + (by - ay) * (x - ax) / (bx - ax); if (y < y0 && y > y0 - 50 && (!hit || y > hit.y)) hit = { r, j, y }; } }
    if (hit) { hit.r.p.splice(hit.j + 2, 0, x, r1(hit.y)); map.roads.push({ c: 7, w: 7, k: 14408406, x: "place", p: [x, r1(hit.y), x, y0] }); }
  }
  function place(c) {
    for (const k of ["autoSpots", "lotSpots", "lotLamps"]) if (c[k]) c[k] = c[k].filter(s => !(Array.isArray(s) ? in_(s[0], s[1], 2) : in_(s.x, s.y, 2))); if (!mine(c)) return;
    c.props = c.props.filter(q => !((q.k === "ac" || q.k === "dumpster") && in_(q.x, q.y, 0)));
    const lamp = (u, n, z, wall, rgb) => c.lamps.push({ ...at(u, n), z, wall, lot: 1, rgb }); lamp(0, D + 2.2, 3, 12, [2.4, 1.2, 0.4]); lamp(-8, D + 1.5, 2.6, 9, [0.4, 1.4, 1.7]); lamp(8, D + 1.5, 2.6, 9, [0.6, 1.7, 0.7]); lamp(0, 0.5, H + 8.5, 15, [1.5, 1.3, 1]);
    c.lotSpots = c.lotSpots || []; STALLS.forEach((u, j) => { if (j % 3) c.lotSpots.push({ ...at(u, D + 6.4), a: 0 }); });
  }

  // ---------------------------------------------------------------- what it looks like
  const UP = [0, 1, 0], WALL = [0.2, 0.25, 0.3], OLD = [0.32, 0.38, 0.43], BLK = [0.05, 0.05, 0.06], WT = [0.92, 0.89, 0.8], ORG = [0.9, 0.36, 0.05], WOOD = [0.72, 0.5, 0.27], BROWN = [0.27, 0.12, 0.06], ST = [0.55, 0.56, 0.58], FELT = [0.05, 0.38, 0.33], GOLD = [0.8, 0.6, 0.2], HOT = [5.2, 2.1, 0.3], CYAN = [0.6, 4, 4.8], GRN = [1.2, 4.4, 1.2], PINK = [5, 0.7, 1.6], OUT = [0.26, 0.2, 0.17];
  const HUE = [WT, [0.88, 0.62, 0.08], [0.07, 0.17, 0.6], [0.72, 0.09, 0.06], [0.26, 0.1, 0.44], ORG, [0.05, 0.4, 0.2], [0.4, 0.06, 0.08], BLK];
  const kitOf = (bucket, box) => {
    const kit = bucket("kit"), S_ = CROWBAR.shaper(kit, at, U_, N), { P } = S_, B = (u, n, h, w, t, d, col, a = 0) => { const q = at(u, n); box(q.x, h, q.y, w, t, d, a, "kit", col); };
    // words on anything. they face the road unless side says left (1) or right (-1). h is the middle up and down, wide is how long it gets. dead is which letters burned out, tip is the one hanging on by a wire
    const say = (t, u, n, h, wide, col, o = {}) => { const k = Math.min(wide / LETTERING.wide(t), (o.tall || 9) / 6), x0 = -LETTERING.wide(t) / 2; [...t].forEach((ch, i) => { if (ch === " ") return; const m = x0 + i * 5.5 + 2, r = o.tip === i ? 0.32 : 0, c = Math.cos(r), s = Math.sin(r), f = o.side; LETTERING.write(kit, ch, (a, v) => { const e = (m + a * c + v * s) * k, q = f ? at(u, n + f * e) : at(u - e, n); return [q.x, h + (v * c - a * s - (r ? 0.9 : 0)) * k, q.y]; }, f ? [f, 0, 0] : [0, 0, -1], o.dead && o.dead.includes(i) ? OUT : col, o.w || 0.42); }); };
    // a pool ball. stripes run over the top and down the front, and the number's on both. side turns it to face down the road, and then it's on both ends
    const ball = (k, u, y, n, R, m = 22, side = 0) => {
      const T = (x, h, z, s = side) => s ? [s * z, h, -s * x] : [x, h, z], PT = (...v) => { const [a, h, b] = T(...v); return P(u + a, y + h, n + b); }, VT = (...v) => { const [a, h, b] = T(...v); return [a, h, -b]; };
      const c = HUE[k > 8 ? k - 8 : k], a = 14, p = (i, j) => { const th = i / a * Math.PI, ph = j / m * Math.PI * 2; return [Math.cos(th), Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph)]; }, w = v => PT(v[0] * R, v[1] * R, v[2] * R);
      for (let i = 0; i < a; i++) for (let j = 0; j < m; j++) { const q = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)], e = [0, 1, 2].map(z => (q[0][z] + q[1][z] + q[2][z] + q[3][z]) / 4), l = Math.hypot(...e); kit.quad(...q.map(w), VT(e[0] / l, e[1] / l, e[2] / l), k > 8 && (i < 4 || i > 9) ? WT : c); }
      if (!k) return; const s = String(k), g = R * 0.46, f = R * 0.62 / LETTERING.wide(s), on = (x, v, top, lift = 1.012) => { const z = Math.sqrt(Math.max(0, R * R - x * x - v * v)) * lift; return top === 2 ? PT(x, z, v) : PT(-x, v, z, top); };
      for (const top of side ? [2, 1, -1] : [2, 0]) { const nn = top === 2 ? UP : top ? [top, 0, 0] : [0, 0, -1]; for (let i = 0; i < 18; i++) { const q = t => [Math.cos(t * Math.PI / 9) * g, Math.sin(t * Math.PI / 9) * g], [x0, v0] = q(i), [x1, v1] = q(i + 1); kit.quad(on(0, 0, top), on(x0, v0, top), on((x0 + x1) / 2, (v0 + v1) / 2, top), on(x1, v1, top), nn, WT); } [...s].forEach((ch, i) => LETTERING.write(kit, ch, (x, v) => on((i * 5.5 + 2 + x - LETTERING.wide(s) / 2) * f, v * f, top, 1.03), nn, BLK, 0.7)); }
    };
    // a cue, laid out from one spot to another
    const cue = (a, b, r = 1) => { const at_ = t => a.map((v, i) => v + (b[i] - v) * t); for (const [t0, t1, r0, r1, col] of [[0, 0.02, 0.05, 0.052, [0.2, 0.5, 0.75]], [0.02, 0.05, 0.053, 0.055, WT], [0.05, 0.6, 0.055, 0.09, WOOD], [0.6, 0.62, 0.095, 0.095, GOLD], [0.62, 0.72, 0.092, 0.1, BROWN], [0.72, 0.9, 0.105, 0.11, BLK], [0.9, 1, 0.11, 0.115, BROWN]]) S_.limb(at_(t0), at_(t1), r0 * r, r1 * r, col, 8); };
    return { kit, B, say, ball, cue, ...S_ };
  };
  function shapes({ walls, deck, bump, backs, bucket, box }) {
    return { [NAME](b, S) {
      const K = kitOf(bucket, box), { B, say, limb, P, kit, ball, cue } = K, F = S.Es.find(e => e.ny < -0.9), m = F.l / 2;
      b.ownSign = 1; b.signY = H; S.wall = "block"; S.wc = WALL; S.pm = "block"; walls(b.p, 0, H, "block", WALL, 3.2, 3, false); deck(b, b.p, H, 0.7, "block", WALL, ORG, S.R, { units: 0, bare: 1, clean: 1 }); F.res.push([0, F.l]); for (const E of S.Es) if (E !== F) backs(b, S, E, 3, { pier: WALL });
      const f = D + 0.02; B(0, f, 0, W * 2 + 0.06, 0.55, 0.1, BLK); B(0, f, 3.05, W * 2 + 0.06, 0.12, 0.12, ORG);
      // the name, and the one before it. nobody painted over it very hard
      say("DITCHES", 5.6, f + 0.02, 3.93, 8.2, OLD, { w: 0.8, tall: 1.25 }); say("13 BREAK", -4.6, f + 0.16, 3.98, 10.2, HOT, { w: 0.55, tall: 1.55, tip: 6 }); say("USED TO BE", 9.7, f + 0.04, 3.32, 2.9, WT, { tall: 0.3 });
      // the door, and what you're supposed to know before you go in
      B(0, f, 0, 2.7, 2.75, 0.2, BLK); for (const e of [-1, 1]) { B(e * 0.62, f + 0.1, 0.06, 1.16, 2.5, 0.08, [0.36, 0.15, 0.07]); B(e * 0.62, f + 0.14, 1.35, 0.62, 0.75, 0.04, [0.9, 0.62, 0.25]); B(e * 0.13, f + 0.2, 0.9, 0.05, 0.55, 0.06, GOLD); } say("OPEN", 0.62, f + 0.19, 1.98, 0.5, GRN); say("PROBABLY", -0.62, f + 0.19, 1.98, 0.56, GRN);
      B(0, D + 0.95, 2.82, 3.4, 0.12, 1.9, ORG); for (const e of [-1, 1]) limb([e * 1.55, 2.86, D + 1.8], [e * 1.55, 3.6, D + 0.1], 0.03, 0.03, ST, 5); B(0, D + 1.2, 0.05, 2.1, 0.025, 1.3, FELT);
      // the windows are up high and blacked out, so it's always eleven at night in there
      for (const [u, t, col, dead] of [[-3.6, "POOL", CYAN, [1]], [-7.2, "NACHOS", GRN, []], [-10.2, "$4.09", PINK, []], [3.6, "8 TABLES", CYAN, []], [7, "7 ARE LEVEL", GRN, [4]], [10.2, "ISH", PINK, []]]) { B(u, f, 1.5, 2.5, 1.2, 0.08, [0.55, 0.53, 0.48]); B(u, f + 0.04, 1.6, 2.3, 1, 0.06, BLK); say(t, u, f + 0.09, 2.1, 2, col, { tall: 0.6, dead }); }
      say("NO CUES OUTSIDE. WE'VE TALKED ABOUT THIS.", 6.9, f + 0.04, 0.98, 6.2, WT, { tall: 0.3 }); say("PARK LIKE YOU SHOOT. STRAIGHT.", -6.9, f + 0.04, 0.98, 6, WT, { tall: 0.3 });
      // the roof is a pool table. it leaks, but it's a pool table
      const y = H + 0.12, flat = (u0, u1, n0, n1, h, col) => kit.quad(P(u0, h, n0), P(u0, h, n1), P(u1, h, n1), P(u1, h, n0), UP, col); flat(-10.8, 10.8, -7.8, 7.8, y, BROWN); flat(-10, 10, -7, 7, y + 0.03, FELT); for (const u of [-10, 0, 10]) for (const n of [-7, 7]) { limb([u, y, n], [u, y + 0.07, n], 0.78, 0.78, GOLD, 18); limb([u, y + 0.07, n], [u, y + 0.075, n], 0.72, 0.01, BLK, 18); } for (const n of [-7.4, 7.4]) for (const u of [-7.5, -5, -2.5, 2.5, 5, 7.5]) flat(u - 0.13, u + 0.13, n - 0.13, n + 0.13, y + 0.05, WT);
      ball(13, 3.6, y + 3.1, 0.6, 3.1, 28); ball(8, -3, y + 1.35, -3.6, 1.3, 18); ball(0, -7.2, y + 1.2, 1.2, 1.15, 18); cue([-8.6, y + 1.5, 2.1], [-15.6, y + 3, 6.3], 2.4);
      { const t = "13 BREAK", k = 7.4 / LETTERING.wide(t); [...t].forEach((ch, i) => { if (ch !== " ") LETTERING.write(kit, ch, (x, v) => P(-5.4 + (i * 5.5 + 2 + x - LETTERING.wide(t) / 2) * k, y + 0.08, 4.9 + v * k * 1.3), UP, WT, 0.6); }); }
      for (const u of STALLS) for (const e of [-1.4, 1.4]) kit.quad(P(u + e - 0.05, 0.075, D + 3.6), P(u + e - 0.05, 0.075, D + 8.6), P(u + e + 0.05, 0.075, D + 8.6), P(u + e + 0.05, 0.075, D + 3.6), UP, [0.75, 0.72, 0.6]);
    } };
  }
  // every time the block gets built: what falls over
  function raise(c, { loose, box, bucket }) {
    if (!mine(c)) return; const { B, limb, blob, say, ball, cue } = kitOf(bucket, box), put = (k, u, n, hw, hl, ht, draw, o) => { const q = at(u, n); loose(k, q.x, q.y, 0, hw, hl, ht, draw, o); };
    // these were supposed to stop cars
    [[-6, 1], [-4.4, 11], [-2.8, 3], [2.8, 6], [4.4, 9], [6, 2]].forEach(([u, k]) => put("ball", u, D + 2.6, 0.42, 0.42, 0.9, () => { limb([u, 0.04, D + 2.6], [u, 0.12, D + 2.6], 0.3, 0.26, [0.5, 0.49, 0.46], 12); ball(k, u, 0.5, D + 2.6, 0.42, 14); }, { keep: 0.9, hard: 1.2, col: HUE[k > 8 ? k - 8 : k] }));
    // the old sign. it's been leaving since it got replaced
    put("oldsign", 14.6, D - 2, 2, 0.35, 1.3, () => { const n = D - 2; B(14.6, n, 0.12, 4, 1.15, 0.12, [0.5, 0.16, 0.1]); B(14.6, n + 0.05, 0.2, 3.8, 1, 0.08, [0.82, 0.76, 0.6]); say("DITCHES", 14.6, n + 0.11, 0.78, 3.3, [0.5, 0.1, 0.07], { w: 0.6, dead: [2] }); say("BRB", 14.6, n + 0.11, 0.33, 0.6, BLK); for (const e of [-1.7, 1.7]) limb([14.6 + e, 0, n - 0.5], [14.6 + e, 1.1, n - 0.05], 0.05, 0.05, WOOD, 4); }, { keep: 0.9, hard: 1.2, col: [0.5, 0.16, 0.1] });
    put("aframe", 2.3, D + 4.6, 0.75, 0.3, 1.2, () => { const n = D + 4.6; B(2.3, n - 0.1, 0.06, 1.5, 1.15, 0.08, BLK); say("TONIGHT", 2.3, n - 0.045, 1, 0.9, HUE[1]); say("SAME AS", 2.3, n - 0.045, 0.7, 1.1, WT); say("LAST NIGHT", 2.3, n - 0.045, 0.4, 1.25, WT); }, { keep: 0.95, hard: 0.5, col: BLK });
    // a bench made of what's left of a table
    put("bench", -9.8, D + 1.1, 1.1, 0.32, 0.55, () => { const n = D + 1.1; B(-9.8, n, 0.34, 2.2, 0.14, 0.6, BROWN); B(-9.8, n, 0.48, 2, 0.02, 0.45, FELT); for (const e of [-0.9, 0.9]) B(-9.8 + e, n, 0.04, 0.16, 0.3, 0.4, BROWN); }, { keep: 0.95, hard: 1, col: BROWN });
    put("bucket", 9.4, D + 0.9, 0.3, 0.3, 1.5, () => { const n = D + 0.9; limb([9.4, 0.04, n], [9.4, 0.5, n], 0.2, 0.26, ST, 12); for (const [a, b, k] of [[0.1, 0.12, 1], [-0.12, 0.05, 0.7], [0.02, -0.12, 0.85]]) limb([9.4 + a * 0.4, 0.1, n + b * 0.4], [9.4 + a * 2, 0.6 + k * 0.9, n + b * 1.4], 0.018, 0.012, WOOD, 5); }, { keep: 0.96, hard: 0.4, col: ST });
    // the tall one, by the road
    { const [u, n] = POLE, T = 5; put("bigsign", u, n, 0.25, 0.25, T + 4, () => {
      limb([u, 0, n], [u, T + 0.2, n], 0.18, 0.16, BLK, 8); B(u, n, T, 0.44, 2.5, 5, BLK); B(u, n, T + 0.14, 0.5, 2.2, 4.7, FELT); B(u, n, T - 0.95, 0.36, 0.8, 4.4, [0.93, 0.9, 0.8]); ball(13, u, T + 3.45, n, 0.95, 18, 1);
      for (const side of [1, -1]) { const back = side < 0, o = { side }, x = u + side * 0.27; say("13 BREAK", x, n, T + 1.55, 4.2, HOT, { ...o, w: 0.55 }); say(back ? "SCRATCH THAT" : "FORMERLY DITCHES", x, n, T + 0.58, 3.7, WT, { ...o, tall: 0.42 }); say(back ? "YOU MISSED IT" : "RACK EM. NICELY.", u + side * 0.2, n, T - 0.55, 3.9, BLK, { ...o, tall: 0.45 }); }
    }, { keep: 0.6, hard: 5, col: BLK }); }
    for (const u of STALLS) put("wheelstop", u, D + 3.9, 0.85, 0.09, 0.14, () => B(u, D + 3.9, 0.05, 1.7, 0.13, 0.18, [0.6, 0.58, 0.53]), { keep: 0.98, hard: 0.6 });
  }

  // ---------------------------------------------------------------- going in. rack.js has the rest, and it comes down by itself a little after you start playing
  let armed = true, got = 0; const R = () => window.RACK, live = () => !!R() && R().on;
  function go(p) {
    const S = GAME.S, d = Math.hypot(p.x - car.x, p.y - car.y); if (live() || S.dead || S.busted || S.enter || DEMO.on || STRESS.on) return ""; if (CREW.no()) return d < 3 ? "they don't have a cue your size." : ""; if (car !== player) return Math.hypot(car.vx, car.vy) < 3 ? "the table won't fit in the car. get out." : "";
    if (S.mount) return "no pets on the felt. hop off."; if (d > 1.9 || !armed) return ""; if (S.stars) return "not with the cops outside. lose them first."; if (MISSIONS.cur) return "you're on the clock. finish the job first."; if (S.carry || Math.hypot(player.vx, player.vy) > 6) return ""; if (!R()) return "they're racking. give it a second."; armed = false; R().open(); return "";
  }
  hooks.step.push(() => {
    if (!armed && !live() && Math.hypot(DOOR.x - player.x, DOOR.y - player.y) > 2.6) armed = true;      // step away from the door before it asks again
    if (got || GAME.S.state !== "play" || DEMO.on || STRESS.on) return; got = 1; const s = document.createElement("script"); s.src = "rack.js"; s.onerror = () => { s.remove(); setTimeout(() => { got = 0; }, 20000); }; document.head.append(s);
  });
  hooks.ready.push(() => { GAME.places.push({ kind: "pool", n: NAME, ...DOOR, z: groundAt(DOOR.x, DOOR.y, 0).z, r: 7, go }); });
  // friends in here with you (net.js). if the table never got downloaded, nobody's home
  const heard = (f, q) => { if (R()) R().heard(f, q); else if (q.k === "ask") NET.tell(f.id, { t: "pool", k: "no", busy: 1, s: q.s }); }, seen = f => { if (live()) R().seen(f); };
  return { heard, seen, NAME, C, DOOR, at, build, place, raise, shapes, under, frame: dt => R().frame(dt), key: (c, e) => R().key(c, e), get on() { return live(); } };
})();
