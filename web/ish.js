// tempted'ish, the last one of those in town. somebody online asked for it and the name's ryan's. you only ever see the outside, and that's the whole deal.
// kids play this. so the jokes are the building, the neon, the buffet and the guy at the door. never who works there, and nobody's drawn on it anywhere. keep it that way.
// the real one's on college past 23rd. that stretch isn't in the small city, so ours is the next open lot out that way. the shape's off a photo ryan sent: white metal, a low roof with the point facing the road, gray brick posts, yellow pipe rails. the sign isn't a copy.
// a map online has the real one labeled as a taco truck. that's where the taco jokes come from.
// no map tool to run and no picture either: every sign is letters made of shapes (LETTERING). the guy at the door is `bouncer` in fans.js.
"use strict";
const ISH = (() => {
  const NAME = "tempted'ish", BIG = NAME.toUpperCase(), W = 10, D = 12, H = 3.4, PITCH = 0.23, TOP = H + 10 * PITCH, C = { x: -2188, y: 1192 };
  // the front looks south, at the road. u is to your left when you're looking at it, n is out toward the road
  const N = [0, 1], U_ = [-1, 0], at = (u, n) => ({ x: C.x - u, y: C.y + n }), rect = (a, b, c, d) => [[a, d], [b, d], [b, c], [a, c]].flatMap(([u, n]) => { const p = at(u, n); return [p.x, p.y]; });
  const LOT = [-20, 14, D, 35], STALLS = [-15.5, -12.5, -9.5, 8.2, 11.2], POLE = [5.4, 23], DOOR = { ...at(-1.9, D + 4.1), a: Math.PI };
  const mine = c => c.i === Math.floor(C.x / 250) && c.j === Math.floor(C.y / 250), r1 = v => Math.round(v * 10) / 10;
  const in_ = (x, y, e) => { const u = C.x - x, n = y - C.y; return u > LOT[0] - e && u < LOT[1] + e && n > -D - e && n < LOT[3] + 2 + e; }, under = (x, y) => in_(x, y, 1.5);      // no trees in here

  // ---------------------------------------------------------------- before the map gets indexed: the building, the lot, and a way in off college
  function build(map) {
    map.buildings.push({ p: rect(-W, W, -D, D), h: H, t: 1, lm: NAME }); map.areas.push({ k: "pad", own: 1, p: rect(...LOT) }, { k: "clear", own: 1, p: rect(LOT[0] - 2, LOT[1] + 2, -D - 3, LOT[3] + 4) });
    // straight out till it hits the road. roads only connect where they share a corner, so the road gets one there
    const x = at(-3, 0).x, y0 = at(0, LOT[3] - 11).y; let hit = null; for (const r of map.roads) { if (r.c !== 2) continue; for (let j = 0; j + 3 < r.p.length; j += 2) { const [ax, ay, bx, by] = r.p.slice(j, j + 4); if ((ax - x) * (bx - x) >= 0) continue; const y = ay + (by - ay) * (x - ax) / (bx - ax); if (y > y0 && y < y0 + 60 && (!hit || y < hit.y)) hit = { r, j, y }; } }
    if (hit) { hit.r.p.splice(hit.j + 2, 0, x, r1(hit.y)); map.roads.push({ c: 7, w: 7, k: 14408406, x: "place", p: [x, r1(hit.y), x, y0] }); }
  }
  // once a block: the lights, who's parked, and the bulbs around the name. about a third of them work
  function place(c) {
    for (const k of ["autoSpots", "lotSpots", "lotLamps"]) if (c[k]) c[k] = c[k].filter(s => !(Array.isArray(s) ? in_(s[0], s[1], 2) : in_(s.x, s.y, 2))); if (!mine(c)) return;
    c.props = c.props.filter(q => !((q.k === "ac" || q.k === "dumpster") && in_(q.x, q.y, 0)));
    const lamp = (u, n, z, wall, rgb) => c.lamps.push({ ...at(u, n), z, wall, lot: 1, rgb }); lamp(0, D + 3.05, 2.6, 12, [2.3, 0.7, 1.5]); lamp(-6.5, D + 1.4, 2.7, 9, [0.5, 1.5, 1.7]); lamp(0, 2, TOP + 4, 14, [1.5, 0.7, 1.1]); lamp(6, D + 11, 6, 15, [1.5, 1.2, 0.7]);
    c.lotSpots = c.lotSpots || []; STALLS.forEach((u, j) => { if (j !== 1 && j !== 4) c.lotSpots.push({ ...at(u, D + 6.9), a: 0 }); });
    const L = c.strings = c.strings || []; for (let i = 0; i < 56; i++) { const e = i < 28, u = e ? -10 + i * 20 / 27 : -10 + (i - 28) * 20 / 27, z = e ? 2.66 : H + (10 - Math.abs(u)) * PITCH - 0.02, k = i * 37 % 11; if (k > 4) continue; L.push({ ...at(u, D + (e ? 3.12 : 0.62)), z, size: 0.09, c: [1, 0.74, 0.36], spill: 0, i, get p() { return k === 2 && (U.uT.value * 7 + i) % 9 < 2.5 ? { hit: 1 } : null; } }); }
  }

  // ---------------------------------------------------------------- what it looks like
  const UP = [0, 1, 0], PANEL = [1.25, 1.24, 1.2], TIN = [0.8, 0.8, 0.78], BRICK = [0.78, 0.84, 0.86], YEL = [0.82, 0.68, 0.22], BK = [0.05, 0.045, 0.055], PLY = [0.62, 0.46, 0.28], ST = [0.55, 0.56, 0.58], RUST = [0.4, 0.19, 0.09], WT = [0.9, 0.88, 0.8], INK = [0.07, 0.06, 0.07], PINK = [5.4, 0.7, 2.5], CYAN = [0.6, 4, 4.8], OUT = [0.3, 0.17, 0.23], SHR = [0.98, 0.45, 0.3], RIB = [1, 0.66, 0.5];
  // words anywhere. x, y is the middle on the map, h is the middle up and down, wide is how long it gets, f is which way it looks. dead is which letters burned out
  function words(b, t, x, y, h, wide, f, col, o = {}) {
    const k = Math.min(wide / LETTERING.wide(t), (o.tall || 9) / 6), x0 = -LETTERING.wide(t) / 2; [...t].forEach((ch, i) => { if (ch === " ") return; const m = x0 + i * 5.5 + 2, tip = o.tip === i ? 0.3 : 0, c = Math.cos(tip), s = Math.sin(tip); LETTERING.write(b, ch, (a, v) => { const e = (m + a * c + v * s) * k, z = (v * c - a * s - (tip ? 0.8 : 0)) * k; return [x + f[1] * e, h + z, y - f[0] * e]; }, [f[0], 0, f[1]], o.dead && o.dead.includes(i) ? OUT : col, o.w || 0.42); });
  }
  const kitOf = (bucket, box) => { const kit = bucket("kit"), S_ = CROWBAR.shaper(kit, at, U_, N), B = (u, n, h, w, t, d, col, a = 0) => { const q = at(u, n); box(q.x, h, q.y, w, t, d, a, "kit", col); }, say = (t, u, n, h, wide, col, o) => { const q = at(u, n); words(kit, t, q.x, q.y, h, wide, N, col, o); }; return { kit, B, say, ...S_ }; };
  // on the roof, so you can find it from straight above. it's the special. it's been the special
  function shrimp({ limb, blob }, u, n, y) {
    const R = 3.1, p = t => { const a = -0.5 + t * 4.3; return [u + Math.cos(a) * R, y + 1.1, n + Math.sin(a) * R]; }, r = t => 0.5 + 0.75 * Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI * 0.62), K = 9;
    for (let i = 0; i < K; i++) { const a = p(i / K), b = p((i + 1) / K); limb(a, b, r(i / K), r((i + 1) / K) * 1.08, SHR, 12); limb(b, p((i + 1.12) / K), r((i + 1) / K) * 1.12, r((i + 1) / K) * 1.04, RIB, 12); }
    const T = p(0), a = p(-0.12); for (const e of [-0.55, 0, 0.55]) limb(T, [a[0] + e * 1.3, a[1], a[2] - 0.9], 0.3, 0.5, RUST, 6);
    const h = p(1.05); blob(...h, 1.25, 1.1, 1.2, SHR, 14, 9); for (const e of [-1, 1]) blob(h[0] - 0.55 + e * 0.35, h[1] + 1.05, h[2] + e * 0.25, 0.27, 0.27, 0.27, INK, 8, 6); for (const e of [0, 1]) { const m = [h[0] - 2.2 - e * 0.5, h[1] + 0.9, h[2] - 1.6 - e]; limb(h, m, 0.06, 0.05, RUST, 4); limb(m, [m[0] + 0.6, m[1] - 0.4, m[2] - 2], 0.05, 0.03, RUST, 4); }
    for (let i = 2; i < 8; i++) { const q = p(i / K), v = [u, y + 0.2, n].map((w, j) => lerp(q[j], w, 0.55)); limb(q, v, 0.13, 0.05, RIB, 5); }
  }
  function shapes({ walls, roof, lean, bump, proud, backs, bucket, box }) {
    return { [NAME](b, S) {
      const K = kitOf(bucket, box), { B, say, limb, P, kit } = K, F = S.Es.find(e => e.ny > 0.9), m = F.l / 2, OUT_ = D + 3.1;
      b.ownSign = 1; b.signY = H; S.wall = "metal"; S.wc = PANEL; S.pm = "metal"; walls(b.p, 0, H, "metal", PANEL, 3.2, 3, false); roof({ a: 0, c: 1, s: 0 }, [C.x - W, C.y - D, C.x + W, C.y + D], H, PITCH, 0, "metal", TIN, "metal", PANEL, TIN, 0.6, 0); b.flatY = 0; F.res.push([0, F.l]); for (const E of S.Es) if (E !== F) backs(b, S, E, 4, { pier: TIN });
      // the porch across the front, and what's holding it up
      lean(F, -0.6, F.l + 0.6, 0, H + 0.02, 3.1, 2.8, "metal", TIN, TIN); for (const u of [-9.6, -5.7, -2.1, 2.1, 5.7, 9.6]) { bump(F, m + u - 0.35, m + u + 0.35, 0, 2.86, 2.2, 2.9, BRICK, "block"); proud(b, F, m + u - 0.35, m + u + 0.35, 2.9); }
      // rust coming down the panels, a patch that almost matched, and the window. it used to be
      for (const [u, h, w, t] of [[-9.1, 0, 1.2, 0.5], [3.6, 0, 1.9, 0.35], [9, 0, 1.5, 0.7], [-4, 0, 1, 0.3]]) B(u, D + 0.01, h, w, t, 0.03, [0.5, 0.33, 0.22]); B(7.7, D + 0.1, 1.2, 3, 1.25, 0.1, WT); say("HEALTH SCORE 42", 7.7, D + 0.17, 2.05, 2.7, [0.05, 0.3, 0.12]); say("WE'RE PROUD OF IT", 7.7, D + 0.17, 1.55, 2.6, INK);
      B(-7.7, D + 0.07, 0.95, 2.9, 1.3, 0.08, PLY); for (const h of [1.12, 1.98]) limb([-9.3, h + 0.08, D + 0.15], [-6.1, h - 0.08, D + 0.15], 0.07, 0.07, PLY.map(v => v * 0.75), 4); say("USED TO BE A WINDOW", -7.7, D + 0.2, 1.57, 2.7, INK);
      // two doors that don't match, and a mat
      B(0, D + 0.05, 0, 2.6, 2.6, 0.12, BK); B(0.6, D + 0.12, 0.06, 1.12, 2.4, 0.08, [0.5, 0.06, 0.09]); B(-0.6, D + 0.12, 0.06, 1.12, 2.4, 0.08, [0.36, 0.38, 0.4]); for (const e of [-1, 1]) { B(e * 0.14, D + 0.2, 0.95, 0.05, 0.5, 0.06, ST); B(e * 0.6, D + 0.165, 0.1, 1, 0.28, 0.02, ST); }
      say("PULL", 0.62, D + 0.18, 1.75, 0.62, WT); say("NO THE OTHER ONE", -0.62, D + 0.18, 1.75, 0.92, WT); B(0, D + 2, 0.06, 2, 0.025, 3.6, [0.42, 0.03, 0.05]);
      // the buffet, and the other thing they're proud of
      B(3.95, D + 0.1, 1.2, 3.05, 1.25, 0.1, [0.95, 0.72, 0.12]); say("LUNCH BUFFET $4.09", 3.95, D + 0.17, 2.05, 2.8, [0.6, 0.05, 0.03]); say("IT'S BEEN OUT A WHILE", 3.95, D + 0.17, 1.55, 2.7, INK); B(-3.9, D + 0.1, 1.2, 3.1, 1.25, 0.1, INK); say("LAST ONE IN TOWN", -3.9, D + 0.17, 2.05, 2.8, CYAN, { dead: [3, 9] }); say("THERE'S A REASON", -3.9, D + 0.17, 1.55, 2.5, WT);
      // the name up in the point of the roof. two letters quit, one's hanging on
      say(BIG, 0, D + 0.1, H + 0.86, 10.4, PINK, { dead: [2, 9], tip: 6, w: 0.5 });
      // and again painted on the big roof, for anybody looking straight down. it runs over the hump
      { const k = 17.5 / LETTERING.wide(BIG); [...BIG].forEach((ch, i) => LETTERING.write(kit, ch, (x, v) => { const u = -(i * 5.5 + 2 + x) * k + 8.75; return P(u, H + (10 - Math.max(0, Math.abs(u) - 0.95)) * PITCH + 0.09, 5.6 - v * k * 1.6).slice(0, 3); }, UP, i === 4 ? [0.62, 0.5, 0.52] : [0.62, 0.04, 0.2], 0.55)); }
      // up top: the special, and a tarp with tires on it
      shrimp(K, 0, -4.4, TOP - 0.75); for (const [u, n] of [[-2.4, -6.4], [2.4, -6.4], [2.4, -2.2], [-2.4, -2.2]]) limb([u, H + (10 - Math.abs(u)) * PITCH - 0.1, n], [u, TOP + 0.35, n], 0.07, 0.07, ST, 6);
      { const y = u => H + (10 - Math.abs(u)) * PITCH + 0.05, V = [[-9.6, -10.5], [-4.2, -9.8], [-4.5, -3.9], [-9.9, -4.6]]; kit.quad(...V.map(([u, n]) => P(u, y(u), n)), [0.2, 0.97, 0], [0.08, 0.24, 0.55]); for (const [u, n] of [[-9, -9.7], [-4.8, -9.3], [-5, -4.5], [-9.2, -5.2], [-7, -7.2]]) { limb([u, y(u) - 0.05, n], [u, y(u) + 0.22, n], 0.42, 0.42, INK, 12); limb([u, y(u) + 0.22, n], [u, y(u) + 0.23, n], 0.42, 0.2, INK, 12); } }
      for (const u of STALLS) for (const e of [-1.4, 1.4]) kit.quad(P(u + e - 0.05, 0.075, OUT_ + 1.6), P(u + e + 0.05, 0.075, OUT_ + 1.6), P(u + e + 0.05, 0.075, OUT_ + 6), P(u + e - 0.05, 0.075, OUT_ + 6), UP, [0.7, 0.66, 0.5]);
    } };
  }
  // every time the block gets built: what falls over
  function raise(c, { loose, box, bucket }) {
    if (!mine(c)) return; const { B, limb, blob, say, kit } = kitOf(bucket, box), put = (k, u, n, hw, hl, ht, draw, o) => { const q = at(u, n); loose(k, q.x, q.y, 0, hw, hl, ht, draw, o); };
    // a rope to keep the crowd back. there's never been a crowd
    const POST = [[1.5, D + 4.9], [1.5, D + 6.5], [-3.4, D + 5], [-3.4, D + 6.6]]; POST.forEach(([u, n], i) => put("post", u, n, 0.16, 0.16, 1, () => { limb([u, 0.06, n], [u, 0.1, n], 0.18, 0.16, [0.72, 0.52, 0.16], 12); limb([u, 0.1, n], [u, 0.95, n], 0.03, 0.03, [0.72, 0.52, 0.16], 7); blob(u, 0.98, n, 0.055, 0.055, 0.055, [0.8, 0.6, 0.2], 8, 6); if (i % 2 === 0) for (let k = 0; k < 6; k++) { const h = t => 0.88 - Math.sin(t / 6 * Math.PI) * 0.26, z = t => n + (POST[i + 1][1] - n) * t / 6; limb([u, h(k), z(k)], [u, h(k + 1), z(k + 1)], 0.03, 0.03, [0.45, 0.03, 0.07], 6); } }, { keep: 0.97, hard: 0.5, col: [0.7, 0.5, 0.15] }));
    // yellow pipe between the posts, like the real one. somebody's backed into the end one
    [[7.65, 3], [3.9, 2.7], [-3.9, 2.7], [-7.65, 3]].forEach(([u, w], i) => put("rail", u, D + 3.3, w / 2 + 0.05, 0.08, 0.75, () => { const n = D + 3.3, d = i ? 0 : 0.16, a = u - w / 2, z = u + w / 2; limb([a, 0.68, n], [u, 0.68 - d, n - d], 0.045, 0.045, YEL, 7); limb([u, 0.68 - d, n - d], [z, 0.68, n], 0.045, 0.045, YEL, 7); for (const e of [a, z]) limb([e, 0.05, n], [e, 0.7, n], 0.045, 0.045, i % 2 ? YEL : RUST, 7); }, { keep: 0.92, hard: 1, col: YEL }));
    // it leaks in there too
    [[-1.9, 1.9, WT], [2.6, 1.4, [0.95, 0.5, 0.08]]].forEach(([u, n, col]) => put("bucket", u, D + n, 0.22, 0.22, 0.5, () => { limb([u, 0.05, D + n], [u, 0.45, D + n], 0.16, 0.21, col, 10); limb([u, 0.4, D + n], [u, 0.41, D + n], 0.19, 0.01, [0.15, 0.25, 0.28], 10); }, { keep: 0.98, hard: 0.3, col }));
    // the shrimp cooler. it's in the sun
    put("cooler", 7, D + 4.3, 0.45, 0.28, 0.6, () => { const n = D + 4.3; B(7, n, 0.05, 0.9, 0.42, 0.5, [0.75, 0.1, 0.08]); B(7, n, 0.47, 0.93, 0.03, 0.53, WT); B(7, n - 0.3, 0.45, 0.93, 0.5, 0.06, WT); for (let k = 0; k < 7; k++) blob(6.68 + k * 0.11, 0.52, n + (k * 3 % 5 - 2) * 0.07, 0.08, 0.05, 0.05, k % 2 ? SHR : RIB, 7, 5); }, { keep: 0.95, hard: 0.8, col: WT });
    put("aframe", -5.7, D + 5.4, 0.75, 0.3, 1.2, () => { const n = D + 5.4; B(-5.7, n - 0.1, 0.06, 1.5, 1.15, 0.08, INK); say("THIS IS NOT", -5.7, n - 0.045, 0.98, 1.2, WT); say("A TACO TRUCK", -5.7, n - 0.045, 0.72, 1.3, [1, 0.8, 0.3]); say("QUIT ASKING", -5.7, n - 0.045, 0.36, 1.2, SHR); }, { keep: 0.95, hard: 0.5, col: INK });
    put("stool", -2.9, D + 1.4, 0.2, 0.2, 0.75, () => { for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.78; limb([-2.9 + Math.cos(a) * 0.2, 0.06, D + 1.4 + Math.sin(a) * 0.2], [-2.9 + Math.cos(a) * 0.13, 0.7, D + 1.4 + Math.sin(a) * 0.13], 0.02, 0.02, ST, 5); } limb([-2.9, 0.7, D + 1.4], [-2.9, 0.77, D + 1.4], 0.2, 0.2, INK, 12); limb([-2.9, 0.77, D + 1.4], [-2.9, 0.775, D + 1.4], 0.2, 0.01, INK, 12); }, { keep: 0.97, hard: 0.5, col: INK });
    // the tall one. one black pole, a white face, and the wind
    { const [u, n] = POLE, q = at(u, n), T = 5.6; put("bigsign", u, n, 0.25, 0.25, T + 3.6, () => {
      limb([u, 0, n], [u, T + 0.4, n], 0.17, 0.15, BK, 10); B(u, n, T, 0.45, 2, 7.4, BK); B(u, n, T + 0.12, 0.5, 1.76, 7.1, [0.93, 0.93, 0.9]); B(u, n, T - 1.95, 0.4, 1.85, 5.6, [0.93, 0.93, 0.9]); B(u, n, T - 0.12, 0.5, 0.12, 7.6, ST); B(u, n, T + 2, 0.5, 0.12, 7.6, ST);
      for (const e of [1, -1]) { const x = q.x + e * 0.27, f = [e, 0], w = (t, h, wide, col, o) => words(kit, t, x, q.y, h, wide, f, col, o); w(BIG, T + 1.15, 6.6, [5, 0.25, 1], { w: 0.6 }); w(e > 0 ? "NOT A TACO TRUCK" : "NO TACOS HERE", T - 0.5, 4.8, INK, { tall: 0.62 }); w(e > 0 ? "THE MAP LIED" : "NOBODY'S SORRY", T - 1.38, 4.6, [4.6, 0.3, 0.3], { tall: 0.62 }); }
      // the arrow. it used to chase
      const A = [[n - 2.8, T + 3.3], [n + 1, T + 3.3], [n + 2.6, T + 2.75]]; for (let i = 0; i < 2; i++) limb([u, A[i][1], A[i][0]], [u, A[i + 1][1], A[i + 1][0]], 0.13, 0.13, [0.75, 0.5, 0.08], 8); for (const z of [-2.4, 0.6]) limb([u, T + 2, n + z], [u, T + 3.3, n + z], 0.05, 0.05, ST, 5); for (let i = 0; i < 7; i++) blob(u, T + 3.3, n - 2.6 + i * 0.58, 0.19, 0.13, 0.13, i % 3 === 1 ? [4.6, 3, 0.9] : [0.35, 0.3, 0.24], 8, 6);
    }, { keep: 0.6, hard: 5, col: RUST }); }
    for (const u of STALLS) put("wheelstop", u, D + 4.3, 0.85, 0.09, 0.14, () => B(u, D + 4.3, 0.05, 1.7, 0.13, 0.18, [0.6, 0.58, 0.53]), { keep: 0.98, hard: 0.6 });
  }

  // hands folded in front of him, like he's waiting on you to leave. people.js calls this for anybody with `bend`
  function bend(p, a, set, aim, K) { const t = U.uT.value, y = 0.95 + Math.sin(t * 1.1) * 0.006; BALLIN.pose(p, a, K, p.off || p.down ? null : { q: 9, R: { p: [-0.05, y, 0.25], n: [0, 0, -1], f: [0.75, -0.65, 0], q: 14, curl: 0.5 }, L: { p: [0.05, y + 0.02, 0.29], n: [0, 0, -1], f: [-0.75, -0.65, 0], q: 14, curl: 0.5 } }); }
  return { NAME, C, DOOR, STALLS, POLE, at, build, place, raise, shapes, under, bend };
})();
