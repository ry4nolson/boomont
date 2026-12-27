// bumholds, the onion ring place. the name's ryan's. there's 17 of them, because there's always another one: 8 in boomont and 9 out in the towns, about where the real map has that kind of place.
// it's one building. `shapes` draws the same one everywhere and SITES is only where they go, so one more is one more line.
// everything about how it looks is ours: purple and cream, square letters, a cup of sauce on the roof with onion rings in it. keep it that way. no arches, no red and yellow together, no clown, no real item names.
// the ice cream machine works at one of them. any of the others will tell you which. nothing in here is about who works there.
// no map tool to run. `build` puts boomont's on the map when the game loads, and a town's when the town does (towns.js).
"use strict";
const BUMS = (() => {
  const NAME = "bumholds", BIG = NAME.toUpperCase(), W = 5.5, D = 13, H = 4.3;      // change the name here and it changes everywhere. BIG is what the big square letters say (LETTERING), and they shrink to fit
  // the middle of it, which way the front looks, and how you'd tell somebody where it is. old: there was already a building there with its own lot, so it only gets swapped. no town means boomont
  const SITES = [
    { x: -1880.4, y: 128.3, a: 1.115, old: 1, on: "on felon" }, { x: -1245.9, y: 439.7, a: Math.PI / 2, old: 1, on: "on i-10, by the plazas" }, { x: -1487, y: -1429, a: 0, old: 1, on: "on downleaux" }, { x: -922, y: -503.4, a: -Math.PI / 2, old: 1, on: "on i-10, by 11th hour" },
    { x: 98.3, y: 2370.7, a: 1.45, on: "on cardinger" }, { x: -3012.9, y: 705.8, a: 3.13, on: "on minor" }, { x: 190.7, y: 1417.1, a: 2.47, on: "on mlk" }, { x: -314, y: -1210.8, a: 2.65, on: "on conked out" },
    { town: "lumberton", x: -2652.3, y: -3038.6, a: 0, old: 1, on: "in slumbertown" }, { town: "hilsbilee", x: -2690.1, y: -4871.6, a: 0.46, old: 1, on: "in hilsbilee" }, { town: "avoider", x: 1832.9, y: -630.8, a: -0.19, on: "in avoider" },
    { town: "noperland", x: -648, y: 2494.2, a: -2.47, on: "in noperland" }, { town: "portanger", x: 856.9, y: 3568, a: -2.46, on: "in port anger" }, { town: "gropes", x: 528.1, y: 2818, a: -2.46, on: "in gropes" }, { town: "grudgecity", x: 2792.8, y: 1579.3, a: -2.41, on: "in grudge city" },
    { town: "ernge", x: 2378.2, y: -332.8, a: 1.56, on: "in ernge, on not green" }, { town: "ernge", x: 2587.1, y: -1029.3, a: 1.55, on: "in ernge, the other one" },
  ].map((s, i) => { const N = [Math.cos(s.a), Math.sin(s.a)], U = [-N[1], N[0]]; return { ...s, i, N, U, turn: Math.atan2(U[1], U[0]), at: (u, n) => ({ x: s.x + U[0] * u + N[0] * n, y: s.y + U[1] * u + N[1] * n }) }; });      // u goes across the front, n goes out toward the street
  const LANE = 9, FRONT = 21.3, BACK = -15.6, STALLS = [-5.6, -2.8, 2.8, 5.6], GLASS = -3.5;      // the lane goes all the way around, and the window's on the side
  const r1 = v => Math.round(v * 10) / 10, of = m => SITES.filter(s => (s.town || "") === (m.id || ""));

  // ---------------------------------------------------------------- before the map gets indexed: the building, the lot, the lane around it and a way in
  function build(map) {
    for (const s of of(map)) {
      const P = l => l.flatMap(([u, n]) => { const p = s.at(u, n); return [p.x, p.y]; }), box = (a, b, c, d) => P([[a, d], [b, d], [b, c], [a, c]]), p = box(-W, W, -D, D);
      if (s.old) { const b = map.buildings.find(o => inPoly(s.x, s.y, o.p)); if (b) { map.areas.push({ k: "pad", own: 1, p: b.p }); map.buildings.splice(map.buildings.indexOf(b), 1); } map.buildings.push({ p, h: H, t: 1, lm: NAME }); if (s.town) map.areas.push({ k: "pad", own: 1, p: box(-8.5, 8.5, -15, 17) }); continue; }      // nobody drew the lots out in the towns
      map.buildings.push({ p, h: H, t: 1, lm: NAME }); map.areas.push({ k: "pad", own: 1, p: box(-12, 12, -18.2, 24) }, { k: "clear", own: 1, p: box(-14, 14, -20, 26) });
      // straight out till it hits a street. roads only connect where they share a corner, so the street gets one there
      const q = (u, n) => { const p = s.at(u, n); return [r1(p.x), r1(p.y)]; }, o = s.at(LANE, D), e = q(LANE, FRONT); let hit = null;
      for (const r of map.roads) { if (r.c < 2 || r.c > 6 || r.c === 5 || r.up) continue; for (let j = 0; j + 3 < r.p.length; j += 2) { const [ax, ay, bx, by] = r.p.slice(j, j + 4), dx = bx - ax, dy = by - ay, k = s.N[0] * dy - s.N[1] * dx; if (Math.abs(k) < 1e-6) continue; const t = ((ax - o.x) * dy - (ay - o.y) * dx) / k, v = ((ax - o.x) * s.N[1] - (ay - o.y) * s.N[0]) / k; if (t > 0 && t < 45 && v > 0.02 && v < 0.98 && (!hit || t < hit.t)) hit = { r, j, t }; } }
      const road = (w, ...l) => map.roads.push({ c: 7, w, k: 14408406, x: "place", p: l.flat() });
      if (hit) { const c = q(LANE, D + hit.t); hit.r.p.splice(hit.j + 2, 0, ...c); road(6, c, e); } road(4.5, e, q(LANE, BACK), q(-LANE, BACK), q(-LANE, FRONT), e);
    }
  }
  // once a block: the lights, and who's parked
  function place(c) {
    for (const s of SITES) {
      if (c.i !== Math.floor(s.x / 250) || c.j !== Math.floor(s.y / 250) || !buildingAt(s.x, s.y)) continue;
      c.props = c.props.filter(q => !((q.k === "ac" || q.k === "dumpster") && Math.hypot(q.x - s.x, q.y - s.y) < 17));      // nothing on top of the name, or in the way of the door
      const lamp = (u, n, z, wall, rgb) => c.lamps.push({ ...s.at(u, n), z, wall, lot: 1, rgb }), WARM = [1.9, 1.6, 1.2]; lamp(0, D + 2.4, 3.1, 13, WARM); lamp(W + 1.6, GLASS, 2.8, 9, WARM); lamp(-W - 1.6, 3, 3, 11, [1.3, 0.9, 1.8]); lamp(0, -D - 1.5, 3, 8, WARM);
      if (s.old) continue; c.lotSpots = (c.lotSpots || []).filter(q => Math.hypot(q.x - s.x, q.y - s.y) > 27); STALLS.forEach((u, j) => { if ((j + s.i) % 4 !== 1) c.lotSpots.push({ ...s.at(u, D + 3.4), a: Math.atan2(-s.N[0], s.N[1]) }); });
    }
  }

  // ---------------------------------------------------------------- the little signs. one 512 by 384 picture for all 17 of them
  const LINES = ["it's onion rings", "there's another one up the road", "you passed two of these", "now open. again", "over 409 served", "ice cream machine's down", "family name. since 1974", "yes. another one"];
  const BURGER = "mackydeeznutz", MENU = [[BURGER, "9"], ["onion rings", "4"], ["more onion rings", "6"], ["ice cream", "no"]];      // the burger's name is ryan's too
  const sheet = () => TEX.canvas(512, 384, g => {
    g.textAlign = "center"; g.textBaseline = "middle"; const F = k => `800 ${k}px "Barlow Condensed", "Arial Narrow", sans-serif`;
    LINES.forEach((t, i) => { const x = i % 2 * 256, y = (i >> 1) * 64; g.fillStyle = "#2c1440"; g.fillRect(x, y, 256, 64); g.fillStyle = "#f3ecdc"; g.fillRect(x + 4, y + 4, 248, 56); const w = t.split(" "), l = t.length > 17 ? [w.slice(0, Math.ceil(w.length / 2)).join(" "), w.slice(Math.ceil(w.length / 2)).join(" ")] : [t]; l.forEach((q, k) => { let f = l.length > 1 ? 31 : 40; g.font = F(f); const m = g.measureText(q).width; if (m > 236) g.font = F(f * 236 / m); g.fillStyle = "#2c1440"; g.fillText(q, x + 128, y + 33 + (k - (l.length - 1) / 2) * 26); }); });
    const fit = (q, x, y, f, max, col) => { g.font = F(f); const m = g.measureText(q).width; if (m > max) g.font = F(f * max / m); g.fillStyle = col; g.fillText(q, x, y); };
    g.fillStyle = "#f3ecdc"; g.fillRect(0, 256, 256, 128); g.fillStyle = "#2c1440"; g.fillRect(4, 260, 248, 120); MENU.forEach(([a, b], k) => { g.textAlign = "left"; fit(a, 14, 278 + k * 28, 29, 190, k ? "#f3ecdc" : "#e59a3e"); g.textAlign = "right"; fit(b, 242, 278 + k * 28, 29, 40, "#f3ecdc"); }); g.textAlign = "center";
    g.fillStyle = "#2c1440"; g.fillRect(256, 256, 256, 128); g.fillStyle = "#f3ecdc"; g.fillRect(260, 260, 248, 120); fit("the big one", 384, 280, 28, 236, "#2c1440"); fit(BURGER, 384, 319, 56, 232, "#a8541a"); fit("go on. order it out loud", 384, 360, 25, 232, "#2c1440");
  });

  // ---------------------------------------------------------------- what it looks like. landmarks.js asks for this by the name on the building
  const PUR = [0.2, 0.07, 0.34], DARK = [0.075, 0.03, 0.12], CREAM = [0.93, 0.89, 0.8], LIT = [3.3, 3.1, 2.7], STEEL = [0.6, 0.62, 0.65], CRUST = [[0.72, 0.4, 0.13], [0.8, 0.47, 0.17], [0.64, 0.34, 0.1]], SAUCE = [0.2, 0.06, 0.025], UP = [0, 1, 0];
  function shapes(T_) {
    const { loose, deck, backs, shopfront, awning, band, bucket, box, walls, clear } = T_;
    // out by the closest real street, turned so you see it coming either way
    function corner(s) {
      let best = null; for (let r = 15; r <= 40; r += 2.5) for (let k = 0; k < 24; k++) { const x = s.x + Math.cos(k / 24 * TAU) * r, y = s.y + Math.sin(k / 24 * TAU) * r; if (!clear(x, y, 1.1)) continue; const q = nearestRoad(x, y, 40, false, 4); if (!q || q.s.r.c < 2 || q.s.az > 0.5) continue; const e = q.d - q.s.r.w / 2; if (e < 3.4) continue; const c = e + r * 0.25; if (!best || c < best.c) best = { c, x, y, a: Math.atan2(q.s.by - q.s.ay, q.s.bx - q.s.ax) }; } return best;
    }
    return { [NAME](b, S) {
      const s = SITES.find(q => Math.hypot(b.cx - q.x, b.cy - q.y) < 6); if (!s) return; const { at, U, N } = s, kit = bucket("kit"), { P, blob, limb } = CROWBAR.shaper(kit, at, U, N), side = (u, n) => S.Es.find(e => (e.nx * U[0] + e.ny * U[1]) * u + (e.nx * N[0] + e.ny * N[1]) * n > 0.9), F = side(0, 1), R = side(1, 0), L = side(-1, 0), K = side(0, -1);
      const B = (u, n, h, w, t, d, col, m = "kit") => { const q = at(u, n); box(q.x, h, q.y, w, t, d, s.turn, m, col); }, way = (u, n) => [U[0] * u + N[0] * n, 0, U[1] * u + N[1] * n];
      // the name on a wall. f is which way the wall looks
      const fit = w => w / LETTERING.wide(BIG), word = (f, off, mid, y, w, k = fit(w), col = LIT) => LETTERING.write(kit, BIG, (x, v) => { const e = mid + x * k; return P(f[0] * off - f[1] * e, y + v * k, f[1] * off + f[0] * e).slice(0, 3); }, way(...f), col, 0.42);
      // an onion ring. lean is how far it's tipped over, and it leans toward `way`
      const ring = (S_, u, h, n, r, fat, lean, way, col) => { const K = 14, X = [Math.cos(way) * Math.cos(lean), Math.sin(lean), Math.sin(way) * Math.cos(lean)], Z = [-Math.sin(way), 0, Math.cos(way)], p = k => { const t = k / K * TAU, c = Math.cos(t) * r, z = Math.sin(t) * r; return [u + X[0] * c + Z[0] * z, h + X[1] * c, n + X[2] * c + Z[2] * z]; }; for (let k = 0; k < K; k++) { const f = v => fat * (0.92 + 0.16 * (v % K * 5 % 3 / 2)); S_.limb(p(k - 0.12), p(k + 1.12), f(k), f(k + 1), col, 7); } };

      b.ownSign = 1; b.sells = 1; b.signY = H; S.wall = "stucco"; S.wc = CREAM; S.pm = "stucco"; walls(b.p, 0, H, "stucco", CREAM, 3.2, 3, false); deck(b, b.p, H, 0.5, "stucco", CREAM, PUR, S.R, { units: 0 }); b.flatY = 0;      // 0 keeps the air conditioners off the name
     
      shopfront(b, F, 0.4, F.l - 0.4, 2.75, 5, { pier: CREAM, pm: "stucco", bay: 3.3, doors: 1 }); for (const E of [R, L]) { const near = Math.hypot(E.x - at(0, D).x, E.y - at(0, D).y) < W + 2; shopfront(b, E, near ? 0.4 : E.l - 11, near ? 11 : E.l - 0.4, 2.75, 7, { pier: CREAM, pm: "stucco", bay: 3.5, doors: 1 }); } backs(b, S, K, 3, { pier: CREAM });
      // the purple band with the name on it, all the way around
      band(b.p, 2.95, 4.75, 0.22, PUR); band(b.p, 2.83, 2.95, 0.3, CREAM); band(b.p, 4.75, 4.87, 0.3, CREAM); word([0, 1], D + 0.26, 0, 3.85, 9.8); word([0, -1], D + 0.26, 0, 3.85, 7.5); for (const e of [1, -1]) word([e, 0], W + 0.26, e * 4.5, 3.85, 11);      // e: on the other side you read it the other way
      // the drive through window
      B(W + 0.1, GLASS, 0.95, 0.3, 1.55, 2.2, PUR); B(W + 0.24, GLASS, 1.1, 0.06, 1.25, 1.8, [2.4, 1.9, 1.1]); B(W + 0.27, GLASS, 1.1, 0.05, 1.25, 0.07, STEEL); B(W + 0.26, GLASS, 0.98, 0.3, 0.07, 2.1, STEEL);
      // the menu, back by the window, and a poster on the other side. e is which wall
      for (const [e, x] of [[1, 0], [-1, 256]]) { const w = 3.6, n = -8.4, h = 0.95, o = e * (W + 0.3), V = (i, y, u, v) => [...P(o, y, n + e * i * w / 2).slice(0, 3), u, v]; B(e * (W + 0.14), n, h - 0.1, 0.28, w / 2 + 0.2, w + 0.2, DARK); bucket("bumholds").quad(V(-1, h, (x + 1) / 512, 1 / 384), V(1, h, (x + 255) / 512, 1 / 384), V(1, h + w / 2, (x + 255) / 512, 127 / 384), V(-1, h + w / 2, (x + 1) / 512, 127 / 384), way(e, 0), [1.02, 1.02, 1.02]); }
      // on the roof, for anybody looking straight down: the name, and lunch
      B(0, 3.7, H + 0.02, 2 * W - 1.2, 0.05, 17, DARK); { const e = Math.abs(N[0]) > 0.02 ? Math.sign(N[0]) : -Math.sign(N[1]); LETTERING.write(kit, BIG, (x, v) => { const k = fit(16); return P(e * v * k * 1.9 * -1, H + 0.1, 3.7 + e * x * k).slice(0, 3); }, UP, LIT, 0.42); }
      { const n = -8.6, y = H + 0.1, r = 3, c = 26; limb([0, y, n], [0, y + 2, n], r * 0.82, r, PUR, c); limb([0, y + 1.7, n], [0, y + 2.05, n], r * 1.02, r * 1.08, CREAM, c); for (let k = 0; k < c; k++) { const p = t => P(Math.cos(t / c * TAU) * r * 1.06, y + 1.95, n + Math.sin(t / c * TAU) * r * 1.06); kit.tri(P(0, y + 1.95, n), p(k), p(k + 1), UP, SAUCE); }
        [[-0.7, 0.5, 1.7, 0.45, 0.25, 0.4], [0.9, -0.5, 1.5, 0.75, 0.7, 3.4], [0.2, 0.9, 1.4, 1.1, 1.15, 5.2]].forEach(([u, v, q, h, lean, w], k) => ring({ limb }, u, y + 2.1 + h, n + v, q, 0.42, lean, w, CRUST[k])); }
      if (!s.old) for (const u of STALLS) { for (const e of [-1.35, 1.35]) kit.quad(P(u + e - 0.05, 0.075, D + 1.2), P(u + e + 0.05, 0.075, D + 1.2), P(u + e + 0.05, 0.075, D + 5.6), P(u + e - 0.05, 0.075, D + 5.6), UP, [0.86, 0.84, 0.78]); const q = at(u, D + 1); loose("wheelstop", q.x, q.y, s.turn, 0.85, 0.09, 0.14, () => B(u, D + 1, 0.05, 1.7, 0.13, 0.18, [0.7, 0.69, 0.65]), { keep: 0.98, hard: 0.6 }); }

      // the tall one
      const q = corner(s); if (!q) return; const E = [Math.cos(q.a), Math.sin(q.a)], G = [-E[1], E[0]], to = (u, n) => ({ x: q.x + G[0] * u + E[0] * n, y: q.y + G[1] * u + E[1] * n }), tall = 8.2;      // E runs down the street, G is across it
      loose("bigsign", q.x, q.y, Math.atan2(G[1], G[0]), 0.22, 0.22, tall + 5, () => {
        const T = CROWBAR.shaper(kit, to, G, E), post = (h, w, t, d, col) => box(q.x, h, q.y, w, t, d, Math.atan2(G[1], G[0]), "kit", col); post(0, 0.4, tall, 0.4, STEEL); post(tall, 7, 1.9, 0.42, PUR); post(tall - 0.1, 7.2, 0.12, 0.5, CREAM); post(tall + 1.88, 7.2, 0.12, 0.5, CREAM); post(tall - 1.42, 4.6, 1.2, 0.5, DARK);
        for (const e of [1, -1]) {
          LETTERING.write(kit, BIG, (x, v) => T.P(-e * x * 6.4 / LETTERING.wide(BIG), tall + 0.95 + v * 0.22, e * 0.25).slice(0, 3), [E[0] * e, 0, E[1] * e], LIT, 0.5);
          const k = s.i % LINES.length, u0 = (k % 2 * 256 + 1) / 512, u1 = (k % 2 * 256 + 255) / 512, v1 = 1 - ((k >> 1) * 64 + 1) / 384, v0 = 1 - ((k >> 1) * 64 + 63) / 384, V = (i, h, a, c) => { const p = to(-e * i * 2.2, e * 0.27); return [p.x, h, p.y, a, c]; }; bucket("bumholds").quad(V(-1, tall - 1.37, u0, v0), V(1, tall - 1.37, u1, v0), V(1, tall - 0.27, u1, v1), V(-1, tall - 0.27, u0, v1), [E[0] * e, 0, E[1] * e], [1.02, 1.02, 1.02]);
        }
        ring(T, 0, tall + 3.35, 0, 1.15, 0.36, Math.PI / 2, 0, CRUST[1]);
      }, { keep: 0.6, hard: 6 });
    } };
  }

  // ---------------------------------------------------------------- eating. same deal as the tacos (perks.js), unless it's the one with the ice cream
  const ATE = ["it's onion rings. what'd you think it was. you feel fast.", "they asked what sauce. you said yes. you could run through a wall.", "you ordered it out loud, in front of people. nobody can hurt you. much.", "ten rings. you counted nine. you feel fast.", "you ate a whole mackydeeznutz. you could run through a wall.", "you ate in the car. there's one under the seat now."];
  let works = null; const move = () => { let s; do s = SITES[Math.floor(Math.random() * SITES.length)]; while (s === works); works = s; };
  function eat(p, now) {
    if (!works) move(); const cold = p.site === works; p.what = cold ? "the ice cream" : "the onion rings"; p.said = cold ? ["the ice cream machine works. it works! twice as long on that one."] : Math.random() < 0.5 ? [`ice cream machine's down. they said try the one ${works.on}.`] : ATE;
    const was = p.used, no = PERKS.eat(p, now); if (p.used !== was && cold) { GAME.S.fed = PERKS.FED * 2; move(); } return no;      // and then it broke
  }
  function open(m) {
    for (const s of of(m)) { const w = s.at(LANE, GLASS), q = s.old ? snapToRoad(w.x, w.y, 60, 7) : w; GAME.places.push({ kind: "food", n: NAME, x: q.x, y: q.y, z: q.z || 0, r: 5, go: eat, site: s, town: m.id }); WORLD.landmarks.push({ town: m.id, n: NAME, x: s.x, y: s.y, gx: q.x, gy: q.y, k: 7, look: LOOK, big: false, late: 2 }); }
  }
  const LOOK = ["#3a1a5c", "#f3ecdc", "#f3ecdc"]; hooks.ready.push(() => open(MAP)); hooks.arrive.push(open);      // game.js and world.js take a town's back off when it goes
  return { NAME, SITES, LINES, ATE, build, place, shapes, sheet, get works() { return works; }, set works(s) { works = s; } };
})();
