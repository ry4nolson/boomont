// you can't leave. ryan: "Beaumont is fuckin fromville". get past the fence and it's just woods, and somewhere in the woods you get slid over to the other side of town.
// same speed, same way you were pointed, same trees around you. houston comes back in from louisiana. nobody in town thinks it's weird, and nothing in the game ever explains it.
// there's no turning and no cut. everything near you moves over by the same amount, always a whole number of blocks, so nothing on the screen changes. what makes that work:
//   - out there the haze comes in, so there's nothing far off to give it away (`deep`)
//   - the block you're about to be in gets built first (WORLD.ahead), and the trees from around you get planted in it
//   - the dirt and the grass are painted from a spot that slides along with you (uRoam), and it's all one color of woods (uWild)
// border.js gets this file, nothing's in it that you'd need in town. ask for window.ROAM?. from anywhere else.
"use strict";
window.ROAM = (() => {
  const B = BORDER, S = GAME.S, CH = 250, EDGE = B.EDGE, [HOU, LOU] = B.GATES, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), ck = (x, y) => Math.floor(x / CH) + "," + Math.floor(y / CH);
  const GO = 345, LAND = 375, ROOM = 265;      // how far out you get before it happens, how far out you land, and how much of the woods comes with you
  // how far past the fence a spot is, and which way is farther. 0 is in town
  function past(x, y) {
    if (B.inside(x, y)) return { d: 0, x: 0, y: 0 }; let b = Infinity, px = 0, py = 0; for (let i = 0; i < EDGE.length; i++) { const [ax, ay] = EDGE[i], [bx, by] = EDGE[(i + 1) % EDGE.length], t = segT(x, y, ax, ay, bx, by), qx = lerp(ax, bx, t), qy = lerp(ay, by, t), d = (x - qx) ** 2 + (y - qy) ** 2; if (d < b) { b = d; px = qx; py = qy; } }
    const d = Math.sqrt(b) || 0.001; return { d, x: (x - px) / d, y: (y - py) / d };
  }

  // ---------------------------------------------------------------- the road. i-10 keeps going, and both ends of it are the same road. it's in the world twice, once outside of each gate
  const OVER = [7500, -5000], LINK = [], STEP = 8, mid = { x: 0, y: 0 };      // OVER is houston's end to louisiana's. picked so one easy curve hits both gates straight on
  { const a = HOU.at(0, -112), q = LOU.at(0, -112), b = { x: q.x - OVER[0], y: q.y - OVER[1] }, k = D(a, b) * 0.36, c1 = [a.x - HOU.n[0] * k, a.y - HOU.n[1] * k], c2 = [b.x - LOU.n[0] * k, b.y - LOU.n[1] * k], n = Math.round(D(a, b) / STEP); let d = 0;
    for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, f = (p, q, r, s) => u * u * u * p + 3 * u * u * t * q + 3 * u * t * t * r + t * t * t * s, g = (p, q, r, s) => u * u * (q - p) + 2 * u * t * (r - q) + t * t * (s - r), x = f(a.x, c1[0], c2[0], b.x), y = f(a.y, c1[1], c2[1], b.y), vx = g(a.x, c1[0], c2[0], b.x), vy = g(a.y, c1[1], c2[1], b.y), l = Math.hypot(vx, vy), was = LINK[i - 1]; if (was) d += Math.hypot(x - was.x, y - was.y); const e = Math.min(i, n - i) * STEP; LINK.push({ x, y, ux: vx / l, uy: vy / l, d, w: lerp(14, 7.5, clamp(e / 90, 0, 1)) }); } }
  const MID = LINK.length >> 1, SIDES = [[0, 0], OVER];
  // you can drive on it, but it isn't in MAP.roads, so nobody else does and the gps never sends you out here
  { const r = { c: 8, w: 15, p: LINK.flatMap(q => [q.x, q.y]), lost: 1 }; for (const [ox, oy] of SIDES) { const R = { ...r, p: r.p.map((v, i) => v + (i & 1 ? oy : ox)) }, pts = [B.GATES[ox ? 1 : 0].at(0, 20), ...LINK.map(q => ({ x: q.x + ox, y: q.y + oy }))]; if (ox) pts.push(pts.shift()); for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], s = { r: D(a, b) > 20 ? { ...R, w: 28 } : R, i, ax: a.x, ay: a.y, bx: b.x, by: b.y, az: 0, bz: 0 }; if (D(a, b) > 200) continue; insert(s, "segs", [Math.min(a.x, b.x) - 16, Math.min(a.y, b.y) - 16, Math.max(a.x, b.x) + 16, Math.max(a.y, b.y) + 16]); } } }
  // where you are on it: which copy, how far along, how far off to the side
  function onLink(x, y) { let b = null; SIDES.forEach(([ox, oy], side) => LINK.forEach((q, i) => { const d = Math.hypot(x - ox - q.x, y - oy - q.y); if (!b || d < b.d) b = { d, i, side }; })); return b; }

  const TAR = [0.72, 0.67, 0.58], GREEN = [0.03, 0.2, 0.1], WHITE = [0.92, 0.91, 0.86], TIN = [0.42, 0.44, 0.45], UP = [0, 1, 0], SIGN = 150;
  const signs = []; for (const [side, g] of [[0, HOU], [1, LOU]]) { const q = g.at(HALFOFF(side), -SIGN), f = { x: q.x, y: q.y, u: g.u, n: [-g.n[0], -g.n[1]] }; f.at = (a, b) => ({ x: f.x + f.u[0] * a + f.n[0] * b, y: f.y + f.u[1] * a + f.n[1] * b }); signs.push(f); }
  function HALFOFF(side) { const g = B.GATES[side], k = Math.sign(g.u[0] * -g.n[1] - g.u[1] * -g.n[0]); return k * 21; }      // on your right when you're coming in
  // ryan: "there should be a fallen tree boxing the road". it's right in the middle, where you get slid over, so it's in both copies. there's room to go around either end.
  // hit it hard enough and it rolls, and it's back next time you come out here
  const LOG = (() => { const q = LINK[MID], a = Math.atan2(q.ux, -q.uy) + 0.2, u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]]; return { x: q.x, y: q.y, u, n }; })(), BARK = [0.2, 0.15, 0.11], DIRT = [0.17, 0.1, 0.06], RAW = [0.52, 0.38, 0.22];
  // nothing grows here, so you can always get by
  const gap = (x, y) => SIDES.some(([ox, oy]) => { const q = LINK[MID], dx = x - ox - q.x, dy = y - oy - q.y; return Math.abs(dx * q.ux + dy * q.uy) < 22 && Math.abs(dx * -q.uy + dy * q.ux) < 23; }) || SIDES.some((_, side) => { const s = spot(ALSO.i, ALSO.u, side), a = (x - s.x) * s.n[0] + (y - s.y) * s.n[1], b = (x - s.x) * s.u[0] + (y - s.y) * s.u[1]; return a > -3 && a < 70 && Math.abs(b) < 10; });
  const logs = () => SIDES.map(([ox, oy]) => { const x = LOG.x + ox, y = LOG.y + oy; for (const c of WORLD.near(x, y, 5)) for (const t of c.things || []) if (t.k === "log" && Math.hypot(t.x0 - x, t.y0 - y) < 1) return t; return null; });
  function fell(f, bucket) {      // u is along it, roots at the low end. h is up
    const { limb, blob } = CROWBAR.shaper(bucket("kit"), f.at, f.u, f.n), R = (() => { let s = 409; return () => (s = s * 16807 % 2147483647) / 2147483647; })(), j = k => (R() - 0.5) * k, tone = (c, k = 0.3) => { const v = 1 + j(k); return c.map(q => q * v); };
    const S = [[-8.6, 0.85, 0, 0.95], [-7.4, 0.8, 0.05, 0.78], [-4.6, 0.76, 0.16, 0.7], [-1.6, 0.7, 0.05, 0.64], [1.4, 0.68, -0.14, 0.57], [4.2, 0.76, -0.05, 0.47], [6.8, 0.92, 0.22, 0.34], [9, 1.15, 0.1, 0.2], [10.8, 1.2, -0.3, 0.07]];
    for (let i = 0; i + 1 < S.length; i++) { const [a, h, n, r] = S[i], [b, g, m, s] = S[i + 1]; limb([a, h, n], [b, g, m], r, s, tone(BARK, 0.2), 12); if (i) blob(a, h, n, 0.3, r, r, BARK, 12, 7); for (let k = 0; k < 9; k++) { const w = k / 9 * TAU + j(0.4), c = Math.cos(w), d = Math.sin(w), e = 0.96; limb([a, h + d * r * e, n + c * r * e], [b, g + d * s * e, m + c * s * e], 0.07, 0.05, tone(BARK, 0.9), 4); } }      // bark's in ridges
    blob(-8.7, 0.85, 0, 0.42, 1.25, 1.35, DIRT, 11, 7); for (let i = 0; i < 20; i++) { const w = i / 20 * TAU + j(0.3), l = 1.5 + R() * 1.1, c = Math.cos(w), d = Math.sin(w), p = [-8.8 - R() * 0.3, 0.9 + d * 0.7, c * 0.75], q = [p[0] - 0.3 + j(0.5), Math.max(0.05, 0.9 + d * l * 0.75), c * l * 0.8], e = [q[0] - 0.2 + j(0.8), Math.max(0.03, q[1] + j(0.7)), q[2] + c * 0.45 + j(0.4)]; limb(p, q, 0.17, 0.08, tone(DIRT, 0.7), 6); limb(q, e, 0.08, 0.02, tone(DIRT, 0.7), 5); }      // it came up roots and all
    const twig = (p, d, l, r, n) => { const q = p.map((v, i) => v + d[i] * l); q[1] = Math.max(0.06, q[1]); limb(p, q, r, r * 0.55, tone(BARK, 0.5), n > 1 ? 7 : 5); if (!n) return; for (let i = 0; i < 3; i++) { const e = [d[0] + j(1.1), d[1] + j(1) - 0.05, d[2] + j(1.3)], m = Math.hypot(...e); twig(q, e.map(v => v / m), l * (0.5 + R() * 0.25), r * 0.55, n - 1); } };
    for (const [i, t, h, n, l, r] of [[3, 0.5, 0.9, 0.5, 1.5, 0.17], [4, 0.3, 0.5, -0.9, 1.9, 0.2], [4, 0.9, 1, 0.3, 2.1, 0.19], [5, 0.3, 0.3, 1, 1.9, 0.18], [5, 0.7, 0.9, -0.6, 1.8, 0.16], [6, 0.2, 0.8, 0.6, 1.6, 0.13], [6, 0.7, 0.2, -1, 1.5, 0.12], [7, 0.1, 0.9, -0.1, 1.3, 0.1]]) { const a = S[i], b = S[i + 1], m = Math.hypot(0.55, h, n); twig([0, 1, 2].map(k => lerp(a[k], b[k], t)), [0.55 / m, h / m, n / m], l, r, 2); }
    limb([-2.9, 1.1, 0.3], [-2.75, 1.85, 0.5], 0.15, 0.12, BARK, 8); limb([-2.75, 1.85, 0.5], [-2.72, 1.96, 0.53], 0.11, 0.02, RAW, 8);      // where one snapped off
  }
  function raise(c, { loose, box, bucket }) {
    const mine = (x, y) => ck(x, y) === c.i + "," + c.j; let b = null, k = null;
    for (const [ox, oy] of SIDES) for (let i = 0; i + 1 < LINK.length; i++) { const p = LINK[i], q = LINK[i + 1]; if (!mine((p.x + q.x) / 2 + ox, (p.y + q.y) / 2 + oy)) continue; b ||= bucket("concrete"); k ||= bucket("kit");
      const P = (p, e, h, s, t) => [p.x + ox - p.uy * e, h, p.y + oy + p.ux * e, s, t], col = TAR.map(v => v * (0.93 + (i * 5 % 7) * 0.014)); b.quad(P(p, -p.w, 0.05, -p.w / 11, p.d / 11), P(p, p.w, 0.05, p.w / 11, p.d / 11), P(q, q.w, 0.05, q.w / 11, q.d / 11), P(q, -q.w, 0.05, -q.w / 11, q.d / 11), UP, col);
      if (i % 2) { const y = [0.5, 0.36, 0.06], m = { ...q, x: lerp(p.x, q.x, 0.45), y: lerp(p.y, q.y, 0.45) }; for (const e of [-0.2, 0.2]) k.quad(P(p, e - 0.07, 0.07, 0.125, 0.875), P(p, e + 0.07, 0.07, 0.125, 0.875), P(m, e + 0.07, 0.07, 0.125, 0.875), P(m, e - 0.07, 0.07, 0.125, 0.875), UP, y); } }
    for (const [ox, oy] of SIDES) { const f = { x: LOG.x + ox, y: LOG.y + oy, u: LOG.u, n: LOG.n }; if (!mine(f.x, f.y)) continue; f.at = (a, b) => ({ x: f.x + f.u[0] * a + f.n[0] * b, y: f.y + f.u[1] * a + f.n[1] * b }); const way = (dx, dy) => { const k = dx * LOG.n[0] + dy * LOG.n[1] < 0 ? -1 : 1, v = Math.hypot(dx, dy); return [LOG.n[0] * k * v, LOG.n[1] * k * v]; };
      loose("log", f.x, f.y, Math.atan2(f.u[1], f.u[0]), 9.2, 0.68, 1.4, () => fell(f, bucket), { keep: 0.3, hard: 9, col: BARK, away: way }); }
    closed(c, { loose, box, bucket });
    for (const f of signs) if (mine(f.x, f.y)) loose("bigsign", f.x, f.y, Math.atan2(f.u[1], f.u[0]), 5, 0.15, 6.6, () => {
      const P = B.blocks(f, box), kit = bucket("kit"); for (const u of [-3.4, 3.4]) P(u, -0.25, 0, 0.25, 6.3, 0.25, TIN); P(0, 0, 2.4, 10, 4, 0.12, WHITE); P(0, 0.02, 2.52, 9.76, 3.76, 0.12, GREEN);
      B.word(kit, f, "WELCOME TO", 0, 5.55, 0.1, 6, 0.6, WHITE, 0.55); B.word(kit, f, "BOOMONT", 0, 4.45, 0.1, 8.8, 1.1, WHITE, 0.6); B.word(kit, f, "POP. NOT GOING ANYWHERE", 0, 3.15, 0.1, 8.8, 0.55, WHITE, 0.5);
    }, { keep: 0.65, hard: 4, col: GREEN, legs: [[-3.4, 0, 0.15, 0.15], [3.4, 0, 0.15, 0.15]] });
  }
  // ryan: everybody that left boomont only made it to houston or austin, and austin's really round rock. so those are closed too, and the people in them want out. this many steps past the tree, this far off the middle
  const spot = (i, u, side = 0) => { const q = LINK[MID + i], [ox, oy] = SIDES[side]; return { x: q.x - q.uy * u + ox, y: q.y + q.ux * u + oy, n: [-q.ux, -q.uy], u: [-q.uy, q.ux] }; };
  const CARD = [0.5, 0.36, 0.2], MARK = [0.03, 0.03, 0.035], STICK = [0.34, 0.24, 0.14], ALSO = { i: -15, u: 12.5 }, CARDS = [[3, -9, ["BOOMONT", "OR BUST"]], [4, 9, ["I LIVE", "IN AUSTIN", "ROUND ROCK"]], [6, -9.2, ["LET HOUSTON", "OUT"]]];
  function closed(c, { loose, box, bucket }) {
    const at = f => (a, b) => ({ x: f.x + f.u[0] * a + f.n[0] * b, y: f.y + f.u[1] * a + f.n[1] * b }), mine = f => ck(f.x, f.y) === c.i + "," + c.j, turn = f => Math.atan2(f.u[1], f.u[0]);
    for (const side of [0, 1]) {
      { const f = spot(ALSO.i, ALSO.u, side); f.at = at(f); if (mine(f)) loose("bigsign", f.x, f.y, turn(f), 4, 0.15, 6.4, () => { const P = B.blocks(f, box), kit = bucket("kit"); for (const u of [-2.7, 2.7]) P(u, -0.25, 0, 0.25, 6.1, 0.25, TIN); P(0, 0, 2.3, 8, 3.9, 0.12, WHITE); P(0, 0.02, 2.42, 7.76, 3.66, 0.12, GREEN);
        for (const [t, h, tall, w] of [["HOUSTON", 5.42, 0.6, 4.6], ["ALSO CLOSED", 4.6, 0.38, 4.6], ["AUSTIN", 3.72, 0.6, 4.6], ["CLOSED. IT'S ROUND ROCK", 2.9, 0.38, 7]]) B.word(kit, f, t, 0, h - tall / 2, 0.1, w, tall, WHITE, 0.55); }, { keep: 0.65, hard: 4, col: GREEN, legs: [[-2.7, 0, 0.15, 0.15], [2.7, 0, 0.15, 0.15]] }); }
      for (const [i, u, words] of CARDS) { const f = spot(i, u, side); f.at = at(f); if (!mine(f)) continue; loose("card", f.x, f.y, turn(f), 0.9, 0.06, 2.4, () => { const P = B.blocks(f, box), kit = bucket("kit"), back = { x: f.x, y: f.y, u: f.u, n: f.n.map(v => -v) }; back.at = at(back); P(0, 0, 0, 0.08, 1.3, 0.05, STICK); P(0, 0, 1, 2.1, 1.4, 0.04, CARD); const tall = 1.16 / words.length; words.forEach((t, k) => { for (const s of [f, back]) B.word(kit, s, t, 0, 2.3 - (k + 0.9) * tall, 0.03, 1.9, tall * 0.74, MARK, 0.9); }); }, { keep: 0.97, hard: 0.6, col: CARD }); }
    }
  }
  // a block with no town in it at all
  const wild = new Map(), woods = c => { const k = c.i + "," + c.j; let w = wild.get(k); if (w === undefined) { const x = c.i * CH, y = c.j * CH; w = ![[0, 0], [CH, 0], [0, CH], [CH, CH], [CH / 2, CH / 2]].some(([a, b]) => B.inside(x + a, y + b)) && past(x + CH / 2, y + CH / 2).d > CH * 0.75; wild.set(k, w); } return w; };

  // ---------------------------------------------------------------- where you come back in
  // back along the way you're headed, clear through town and out the other side. if that misses town or there's water in the way, slide over till it doesn't
  function landing(x, y, hx, hy) {
    const tries = []; for (let o = 0; o <= 9000; o += CH) tries.push(o, -o);
    for (const o of tries) { const qx = x - hy * o, qy = y + hx * o, hit = []; EDGE.forEach(([ax, ay], i) => { const [bx, by] = EDGE[(i + 1) % EDGE.length], ex = bx - ax, ey = by - ay, w = hx * ey - hy * ex; if (Math.abs(w) < 1e-6) return; const t = ((ax - qx) * ey - (ay - qy) * ex) / w, u = ((ax - qx) * hy - (ay - qy) * hx) / w; if (u >= 0 && u <= 1) hit.push(t); }); if (hit.length < 2) continue; hit.sort((a, b) => a - b);
      if (hit[hit.length - 1] - hit[0] < 900) continue; const ix = qx + hx * (hit[0] - LAND - 40), iy = qy + hy * (hit[0] - LAND - 40), i0 = Math.round((ix - x) / CH), j0 = Math.round((iy - y) / CH); let best = null;
      for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const dx = i * CH, dy = j * CH, X = x + dx, Y = y + dy, p = past(X, Y), w = Math.abs(p.d - LAND); if (Math.hypot(dx, dy) < 1500 || p.d < LAND - 45 || p.d > LAND + 230 || best && w >= best.w || onLink(X, Y).d < 300) continue;
        let ok = false; for (let t = -60; t < 1100 && ok !== null; t += 20) { const a = X + hx * t, b = Y + hy * t; if (inWater(a, b) && !paved(a, b, 0, 1)) ok = null; else if (B.inside(a, b)) { if (ok === false) ok = t; else if (t > ok + 100) break; } } if (ok) best = { dx, dy, w }; }
      if (best) return best; }
    return null;
  }

  // ---------------------------------------------------------------- getting slid over
  let deep = 0, plan = null, think = 0, last = null, moves = 0, since = 1e9;
  const moved = (o, dx, dy, ...k) => { for (let i = 0; i < k.length; i += 2) { if (typeof o[k[i]] === "number") o[k[i]] += dx; if (typeof o[k[i + 1]] === "number") o[k[i + 1]] += dy; } };
  // who's coming with you: you, whatever you're pulling, whoever's chasing you, and the pets. not the soldiers, and not your friends, their phones know where they are
  function crowd() { const near = o => !o.away && !o.guard && D(o, car) < ROOM; return new Set([car, player, ...cars.filter(near), ...people.filter(near), ...(env.pets || []).filter(p => !p.away && D(p, car) < ROOM), ...cars.filter(near).map(v => v.rig).filter(r => r && r.spec)]); }
  function slide(dx, dy) {
    const hit = crowd(), from = { x: car.x, y: car.y }, [a, b] = plan.link ? logs() : [], [p, q] = dx > 0 ? [a, b] : [b, a]; if (p && q && p.hit && !q.hit) { for (const k of ["hit", "z", "a", "fa", "th", "sq", "up", "hop", "vx", "vy", "vz", "w", "lie", "ht", "D", "t", "air", "gone"]) q[k] = p[k]; q.x = p.x + dx; q.y = p.y + dy; BUMP.pass(p, q); q.pose(q); }      // if you hit the tree, the other one's been hit too
    for (const o of hit) moved(o, dx, dy, "x", "y", "ax", "ay", "qx", "qy", "vx0", "vy0", "px", "py"); camX += dx; camY += dy; R3.slide(dx, dy); LIFE.slide(dx, dy); U.uRoam.value.x -= dx; U.uRoam.value.y -= dy;
    S.lastSafe = [car.x, car.y, 0]; HUD.dirty(); moves++; since = 0; last = { dx, dy, x: car.x, y: car.y };
    for (const l of [cars, people]) for (const o of l) if (o.away && o.net && D(o, from) < 400) { moved(o, dx, dy, "x", "y"); moved(o.net, dx, dy, "x", "y"); }      // a friend who's still back there. from here it looks like they're still right behind you, till their phone gets to the same spot
  }
  // the trees around you, planted over there. one block at a time. says true when there's nothing left to do
  function dress(all) {
    const { dx, dy, done } = plan, di = dx / CH, dj = dy / CH; let busy = false;
    for (const c of WORLD.around(car.x + dx, car.y + dy, ROOM)) { const k = c.i + "," + c.j; if (done.has(k)) continue; const from = WORLD.around((c.i - di) * CH + 1, (c.j - dj) * CH + 1, 0)[0]; if (!c.built || !c.grown || !from.grown) { busy = true; continue; } done.add(k);
      const out = (x, y) => !B.inside(x, y), own = c.trees.filter(t => !out(t.x, t.y) || !out(t.x - dx, t.y - dy)), here = from.trees.filter(t => !t.hit && out(t.x, t.y) && out(t.x + dx, t.y + dy) && !B.off(t.x + dx, t.y + dy) && !inWater(t.x + dx, t.y + dy) && WORLD.clear(t.x + dx, t.y + dy, 1.9)).map(t => ({ k: t.k, x: t.x + dx, y: t.y + dy, a: t.a, s: t.s, col: t.col })); WORLD.replant(c, own.concat(here)); if (!all) return false; }
    return !busy;
  }
  // is it all built over there, and is the town up if there's one close
  const ready = () => !!plan && dress(false) && TOWNS.there(car.x + plan.dx, car.y + plan.dy);
  function drop() { plan = null; WORLD.ahead = null; }
  function aim(o) {
    const v = Math.hypot(car.vx, car.vy), hx = v > 2 ? car.vx / v : Math.sin(car.a), hy = v > 2 ? car.vy / v : -Math.cos(car.a), l = onLink(car.x, car.y); let q = null, x = car.x, y = car.y;
    if (l.d < 210) { const s = l.side ? -1 : 1; q = { dx: OVER[0] * s, dy: OVER[1] * s, link: 1 }; }
    else { const up = hx * o.x + hy * o.y; if (up < 0.12) return; const left = Math.max(30, GO - o.d) / up; if (left > 900) return; x += hx * left; y += hy * left; if (plan && !plan.link && plan.hx * hx + plan.hy * hy > 0.9 && past(x + plan.dx, y + plan.dy).d > 300) q = plan; else q = landing(x, y, hx, hy); if (!q) return; }
    if (!(plan && plan.dx === q.dx && plan.dy === q.dy)) plan = { ...q, hx, hy, done: new Set() }; WORLD.ahead = [[x + q.dx, y + q.dy, ROOM], [car.x, car.y, ROOM]];
  }
  // is it time? on the road it's the middle of the road. anywhere else it's once you're far enough out and still going
  function time(o) {
    if (plan.link) { const l = onLink(car.x, car.y); if (l.d > 260 || l.side !== (plan.dx < 0 ? 1 : 0)) { drop(); return false; } const q = LINK[l.i], s = (car.x - q.x - SIDES[l.side][0]) * q.ux + (car.y - q.y - SIDES[l.side][1]) * q.uy + q.d - LINK[MID].d; return l.side ? s < -6 : s > 6; }
    return o.d > GO && car.vx * o.x + car.vy * o.y > 0.3 && (!last || D(car, last) > 90) && past(car.x + plan.dx, car.y + plan.dy).d > 290;
  }
  // back in town and nowhere near it: somebody put the tree back
  let tree = 0; GAME.on.broke.push(k => { if (k === "log") tree = 1; });
  function clean() { if (!tree) return; tree = 0; for (const [ox, oy] of SIDES) { const x = LOG.x + ox, y = LOG.y + oy, [c] = WORLD.around(x, y, 0); if (!c || !c.broke) continue; if (c.built) WORLD.mend(x, y); else c.broke.clear(); } }
  const off = () => DEMO.on || STRESS.on || env.cine || S.dead || S.busted || car.away;
  hooks.step.push(dt => {
    since += dt; if (off()) { if (plan) drop(); if (!env.cine) deep = 0; return; } const o = past(car.x, car.y), k = clamp((o.d - 45) / 190, 0, 1); deep = k * k * (3 - 2 * k); if (deep > 0) env.fog = Math.max(env.fog || 0, clamp((o.d - 30) / 260, 0, 1));
    if (!o.d && tree && D(car, B.GATES[0]) > 700 && D(car, B.GATES[1]) > 700) clean();
    stuck(dt); doors(dt, o); if (o.d < 40) { if (plan && since > 4) drop(); return; }
    if ((think -= dt) < 0) { think = 0.3; if (plan && plan.over) { if (since > 4) drop(); } else aim(o); }
    if (!plan || plan.over) return; const set = ready(); if (!set || !time(o)) return;      // it's not built yet. keep driving, it's all woods anyway
    const p = plan; slide(p.dx, p.dy); WORLD.ahead = [[car.x, car.y, ROOM]]; plan.over = 1;
  });
  hooks.frame.push(() => { U.uWild.value = env.cine ? 0 : deep; });

  // ---------------------------------------------------------------- a friend on the other side of it
  // theirs is the real spot. when one of you's gone over and the other hasn't yet, this puts them where they'd be if it was all one woods
  function seen(f, x, y) {
    if (f.at_ && f.at_[2] === undefined) { const dx = x - f.at_[0], dy = y - f.at_[1], i = Math.round(dx / CH), j = Math.round(dy / CH); if (Math.hypot(dx, dy) > 1400 && Math.hypot(dx - i * CH, dy - j * CH) < 40) f.over = [-i * CH, -j * CH]; } f.at_ = [x, y];
    if (!deep) return [x, y]; let b = [x, y], d = Math.hypot(x - car.x, y - car.y); for (const q of [f.over, last && [last.dx, last.dy], last && [-last.dx, -last.dy]]) if (q) { const e = Math.hypot(x + q[0] - car.x, y + q[1] - car.y); if (e < d && e < 500) { d = e; b = [x + q[0], y + q[1]]; } } return b;
  }

  // ---------------------------------------------------------------- the people from houston. they made it as far as the tree
  const STUCK = [[2.4, -6.6, "dad"], [3, 6.9, "jeans"], [3.7, -7, "skirt"], [5, 6.6, "polo"], [5.5, -6.8, "gym"]], THEM = ["\"i moved to houston to get out of boomont. now i can't get out of houston.\"", "\"is that boomont? oh thank god. oh no.\"", "\"i live in austin.\" it's round rock.", "\"everybody i went to high school with lives in houston. we're all trying to leave.\"", "\"austin's closed too. round rock's closed. it's the same place.\"", "\"we've driven past this tree four times.\"", "\"they told us houston was closed. we figured it was just traffic.\""];
  let folks = null, wait = 0;
  function stuck(dt) {
    const l = onLink(car.x, car.y), close = l.d < 60 && Math.abs(l.i - MID) * STEP < 200;
    if (!folks && close && !MISSIONS.cur && !S.stars) { folks = STUCK.map(([i, u, who]) => { const a = spot(Math.floor(i), u, l.side), b = spot(Math.floor(i) + 1, u, l.side), x = lerp(a.x, b.x, i % 1), y = lerp(a.y, b.y, i % 1), p = makePerson(x, y, { who, a: Math.atan2(a.n[0], -a.n[1]) }); people.push(p); return p; }); wait = 1; }
    if (!folks) return; const up = folks.filter(p => people.includes(p) && !p.down); let best = null; for (const p of up) { const d = D(p, car); if (d < 30) p.a += angDiff(Math.atan2(car.x - p.x, -(car.y - p.y)), p.a) * Math.min(1, dt * 3); if (!best || d < best) best = d; }
    if (best !== null && best < 26 && (wait -= dt) < 0) wait = B.tell(THEM) ? 9 : 1; if (!close && D(car, folks[0]) > 260) { for (const p of folks) { const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); } folks = null; }
  }

  // ---------------------------------------------------------------- they let you back in. that part they don't mind
  const HEY = ["\"welcome back.\"", "\"how was it?\"", "\"forget something?\"", "\"everybody comes back. don't feel bad.\"", "\"see? told you.\"", "\"that's the same guy.\""];
  const pieces = g => WORLD.near(g.x, g.y, 40).flatMap(c => (c.things || []).filter(t => (t.k === "qgate" || t.k === "qwall") && Math.hypot(t.x0 - g.x, t.y0 - g.y) < 40).map(t => [c, t]));
  function doors(dt, o) {
    for (const g of B.GATES) {
      const near = D(g, car), dx = car.x - g.x, dy = car.y - g.y, n = dx * g.n[0] + dy * g.n[1], u = dx * g.u[0] + dy * g.u[1]; if (near > 400) { g.ajar = 0; g.list = null; continue; }
      const want = Math.abs(u) < 60 && (o.d > 0 && n < 0 && n > -125 && car.vx * g.n[0] + car.vy * g.n[1] > 1 || g.ajar > 0 && n > -125 && n < 26), was = g.ajar || 0; if (want && !was && !g.list) { g.list = pieces(g).filter(([, t]) => !t.hit); for (const [c, t] of g.list) { t.hit = 2; t.fa = t.th = t.hop = t.up = 0; t.sq = 1; BUMP.index(c); } }
      if (!g.list || want && was === 1 || !want && !was) continue; g.ajar = clamp(was + (want ? dt / 2.2 : -dt / 3), 0, 1); const e = g.ajar * g.ajar * (3 - 2 * g.ajar);
      for (const [, t] of g.list) { const a = (t.x0 - g.x) * g.u[0] + (t.y0 - g.y) * g.u[1], s = (a > -1 ? 1 : -1) * e * (t.k === "qgate" ? 14.5 : 13); t.x = t.x0 + g.u[0] * s; t.y = t.y0 + g.u[1] * s; t.pose(t); }
      if (want && !was) { g.said = 0; } if (want && g.ajar > 0.4 && !g.said && n > -75) { g.said = 1; B.tell(HEY); }
      if (!g.ajar) { for (const [c, t] of g.list) { t.hit = 0; c.broke.delete(t.k + Math.round(t.x0 * 10) + "," + Math.round(t.y0 * 10)); BUMP.index(c); } g.list = null; }      // shut again, like nothing happened
    }
  }
  // the little map quits out there too. it's the one thing that'd tell you
  function blind(g, w, h, d) { if (deep < 0.02) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = Math.min(1, deep * 1.6); g.fillStyle = "#22251d"; g.fillRect(0, 0, w, h); g.fillStyle = "#b9b49f"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `800 ${15 * d}px "Barlow Condensed", sans-serif`; g.fillText("no signal", w / 2, h / 2); g.restore(); }
  for (const [ox, oy] of SIDES) for (const q of LINK) WORLD.mend(q.x + ox, q.y + oy);      // in case you're already standing out there
  return { raise, get folks() { return folks; }, gap, logs, LOG, woods, past, landing, seen, blind, ready, LINK, OVER, onLink, slide, signs, get deep() { return deep; }, get moves() { return moves; }, get plan() { return plan; }, get last() { return last; } };
})();
