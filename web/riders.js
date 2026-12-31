// somebody's always out riding. dirt bikes and quads two to five at a time, mostly at night, up and down the streets and across whatever's between them.
// the big motorcycles go around in a club, two wide, and the fast ones in twos and threes. those stay on the road (`KIN`).
// the one in front drives like traffic does (traffic.js) with worse manners, till they see something to cut across. then it's their own line, and drive() in game.js with
// the same physics you get. everybody else rides that same line a few lengths back. how they look, lean and wheelie is in bikes.js.
"use strict";
const RIDERS = (() => {
  // who rides together. most: how many of that kind can be out at once. gap: seconds till the next bunch. wide: how far off the middle they sit. gait: how fast next to what the road says. road: they stay on it. pop: front wheel up
  const KIN = {
    dirt: { of: ["dirtbike", "dirtbike", "dirtbike", "quad", "quad", "minibike"], n: () => 1 + Math.min(4, Math.floor(rand(1, late() ? 4.4 : 3))), most: 4, gap: () => late() ? rand(12, 35) : rand(35, 90), wide: 1, gait: 1.15, pop: 1, wait: 9 },
    club: { of: ["possum"], n: () => 3 + Math.floor(Math.random() * 4), most: 3, gap: () => rand(20, 50), wide: 1, gait: 0.95, road: 1, wait: 3 },
    fast: { of: ["badidea"], n: () => 2 + Math.floor(Math.random() * 2), most: 2, gap: () => rand(20, 50), wide: 0.8, gait: 1.7, road: 1, pop: 1, wait: 14 },
  }, packs = []; let on = true;
  const fwd = a => [Math.sin(a), -Math.cos(a)], late = () => SKY.hour > 20.8 || SKY.hour < 4, home = GAME.KEPT[0][2];
  const YARD = 42;      // ryan spent all fall on that yard. they go around

  // ---------------------------------------------------------------- can you ride there
  // no buildings, no water, no drop, nothing standing there bigger than a weed. d is how much room on each side
  function clear(x, y, z, d = 1.3) {
    if (Math.hypot(x - home.x, y - home.y) < YARD) return null; for (const [i, j] of [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d]]) if (buildingAt(x + i, y + j) || sinksAt(x + i, y + j, z)) return null;
    const g = groundAt(x, y, z); if (g.wall || g.bank || Math.abs(g.z - z) > 0.5) return null; for (const e of BUMP.near(x, y, 1)) if (!e.soft && e.z1 > z + 0.2 && e.z0 < z + 1.4 && BUMP.round(x, y, d * 0.8, e)) return null; return g;
  }
  // points every meter along a bend from one spot and heading to another
  function curve(x0, y0, a0, x1, y1, a1, out) { const D = Math.hypot(x1 - x0, y1 - y0), h = D * 0.42, [fx, fy] = fwd(a0), [gx, gy] = fwd(a1), n = Math.max(3, Math.ceil(D)); for (let i = out.length ? 1 : 0; i <= n; i++) { const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; out.push([a * x0 + b * (x0 + fx * h) + c * (x1 - gx * h) + d * x1, a * y0 + b * (y0 + fy * h) + c * (y1 - gy * h) + d * y1]); } }
  // is the whole thing good, and how much of it is off the pavement. the ends are on a road, with parked cars and signs to stay off of
  function check(P, z, v) { let dirt = 0; for (let i = 3; i < P.length; i += 2) { const [x, y] = P[i], end = i < 8 || i > P.length - 8, g = clear(x, y, z, end ? 0.8 : 1.3); if (!g) return 0; if (!g.road) dirt++; if (!end && i % 6 === 1) for (const o of NPC.near(x, y, 5)) if (o !== v && !o.isPed && !o.wild && Math.hypot(o.vx, o.vy) < 1) return 0; } return dirt / P.length * 2; }
  // how fast you can go at each spot and still make the next one
  function pace(P, most, room) { const n = P.length, V = P.map((_, i) => { const a = P[Math.max(0, i - 3)], b = P[i], c = P[Math.min(n - 1, i + 3)], w = Math.abs(angDiff(Math.atan2(c[0] - b[0], b[1] - c[1]), Math.atan2(b[0] - a[0], a[1] - b[1]))), s = Math.hypot(c[0] - a[0], c[1] - a[1]) / 2 || 1; return Math.min(most, Math.sqrt(6.5 / Math.max(w / s, 1e-3))); }); V[n - 1] = Math.min(V[n - 1], room); for (let i = n - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 8)); return V; }
  // somewhere on another street, going your way
  function street(x, y, a, lo, hi) {
    const [fx, fy] = fwd(a), l = query(x - hi, y - hi, x + hi, y + hi, "roads").filter(r => NPC.carOK(r) && r.c > 1 && r.c < 7); for (let k = 0; k < 6 && l.length; k++) {
      const r = pick(l), n = r.p.length / 2 - 1, i = Math.floor(Math.random() * n), d = r.o || Math.random() < 0.5 ? 1 : -1, q = d > 0 ? i : i + 1, [ux, uy, L] = NPC.segDir(r, q, d); if (L < 9) continue; const t = L * rand(0.3, 0.7), ln = NPC.lanes(r), o = ln[ln.length - 1], X = r.p[2 * q] + ux * t - uy * o, Y = r.p[2 * q + 1] + uy * t + ux * o, dx = X - x, dy = Y - y, D = Math.hypot(dx, dy);
      if (D < lo || D > hi || (dx * fx + dy * fy) / D < 0.25 || (dx * ux + dy * uy) / D < -0.2 || r.z && r.z[q] > 0.3) continue; { const ex = car.x - x, ey = car.y - y, e = Math.hypot(ex, ey); if (e > 90 && (dx * ex + dy * ey) / (D * e) < 0.15 && Math.random() < 0.8) continue; }      // they like an audience
      return { x: X, y: Y, a: Math.atan2(ux, -uy) };
    }
  }
  // cut across to some other street, or find a patch of grass and tear it up first
  function plan(v) {
    const z = v.z || 0; if (z > 0.3) return null; if (Math.random() < 0.45) {
      for (let k = 0; k < 5; k++) {
        const b = v.a + rand(-1.1, 1.1), D = rand(26, 70), [ux, uy] = fwd(b), cx = v.x + ux * D, cy = v.y + uy * D, R = rand(8, 13); if (WORLD.urbanAt(cx, cy) > 0.7 && Math.random() < 0.7) continue; let good = true; for (let i = 0; i < 10 && good; i++) { const g = clear(cx + Math.cos(i / 10 * TAU) * R, cy + Math.sin(i / 10 * TAU) * R, z); good = !!g && !g.road; } if (!good) continue;
        const w = Math.random() < 0.5 ? 1 : -1, laps = rand(1.6, 3.4), turn = Math.atan2(cy - v.y, cx - v.x) + Math.PI - w * 0.9, P = [], at = (q, r) => [cx + Math.cos(q) * r, cy + Math.sin(q) * r], n = Math.ceil(laps * TAU * R), sq = rand(0.62, 1), th = Math.random() * 3, loop = i => { const q = turn + w * i / R, c = Math.cos(q - th), s = Math.sin(q - th) * sq, r = R * (1 + 0.1 * Math.sin(i * 0.05 + th)); return [cx + (c * Math.cos(th) - s * Math.sin(th)) * r, cy + (c * Math.sin(th) + s * Math.cos(th)) * r]; }, p0 = loop(0), p1 = loop(1);
        curve(v.x, v.y, v.a, ...p0, Math.atan2(p1[0] - p0[0], p0[1] - p1[1]), P); const from = P.length; for (let i = 1; i < n; i++) P.push(loop(i)); const e = loop(n - 1), f = loop(n), ea = Math.atan2(f[0] - e[0], e[1] - f[1]); let to = null; for (let j = 0; j < 3 && !to; j++) to = street(...e, ea, 18, 110); if (!to) continue; curve(...e, ea, to.x, to.y, to.a, P); if (check(P, z, v) < 0.3) continue;
        return { P, V: pace(P, 15, 11), i: 0, rest: Math.random() < 0.4 ? [Math.floor(from + n * rand(0.6, 0.95)), rand(7, 16)] : null, to };
      }
    }
    for (let k = 0; k < 3; k++) { const to = street(v.x, v.y, v.a, 35, 150); if (!to) return null; const P = []; curve(v.x, v.y, v.a, to.x, to.y, to.a, P); if (check(P, z, v) > 0.35) return { P, V: pace(P, 19, 12), i: 0, rest: null, to }; } return null;
  }

  // ---------------------------------------------------------------- hands and feet
  // point it at a spot and hold a speed. same pedals and bars you have
  function steer(v, tx, ty, want, dt) {
    const [fx, fy] = fwd(v.a), sp = v.speedF || 0, s = Math.abs(sp); let dx = tx - v.x, dy = ty - v.y, side = 0;
    // whoever's in the way: get around them if there's room, slow down if there isn't
    for (const o of NPC.near(v.x + fx * 7, v.y + fy * 7, 11)) { if (o === v || o.hidden || o.down || Math.abs((o.z || 0) - v.z) > 2) continue; const ex = o.x - v.x, ey = o.y - v.y, al = ex * fx + ey * fy, la = -ex * fy + ey * fx, hl = o.isPed ? 0.4 : Math.abs(Math.cos(o.a - v.a)) * o.len / 2 + Math.abs(Math.sin(o.a - v.a)) * o.wid / 2, hw = o.isPed ? 0.5 : Math.abs(Math.sin(o.a - v.a)) * o.len / 2 + Math.abs(Math.cos(o.a - v.a)) * o.wid / 2, gap = al - hl - v.len / 2; if (al < 0 || gap > 3 + s * 0.8 || Math.abs(la) > hw + v.wid / 2 + 0.6) continue; const ov = (o.vx || 0) * fx + (o.vy || 0) * fy; side += (la > 0 ? -1 : 1) * (hw + v.wid / 2 + 0.9 - Math.abs(la)); want = Math.min(want, Math.max(0, ov) + Math.max(o.wild ? 0 : 1.2, gap * (o.wild ? 0.8 : 1.1))); }
    dx += -fy * clamp(side, -3, 3); dy += fx * clamp(side, -3, 3); const D = Math.max(1.5, Math.hypot(dx, dy)), al = angDiff(Math.atan2(dx, -dy), v.a), base = v.spec.len * 0.58, lat = (0.35 + 0.65 * v.spec.mu) * 37, lock = Math.min(0.6, Math.atan(base * lat / Math.max(4, sp * sp))), st = clamp(Math.atan(2 * base * Math.sin(clamp(al, -1.5, 1.5)) / D) / lock, -1, 1);
    v.bar = (v.bar || 0) + clamp(st - (v.bar || 0), -dt * 7, dt * 7); const e = want - sp; GAME.drive(v, want < 0.3 && s < 1 ? 0 : clamp(e > 0 ? 0.2 + e * 0.35 : e * 0.22, -0.8, 0.95), v.bar, false, dt);
  }
  // game.js asks this every step for anything with a trip on it. false means it's not ours any more
  function go(v, dt) {
    const p = v.pack; if (!p || v.dead || !v.driver || v.burn || v.sinking) { v.trip = null; return false; } if (v.slick > 0 && Math.hypot(v.vx, v.vy) > 3) return false; const s = v.speedF || 0; v.still = s < 0.7 && !(v.halt > 0) ? (v.still || 0) + dt : 0;
    if (v.trip === "tail") return tail(v, p, dt); const T = v.trip, P = T.P; let i = T.i; while (i + 1 < P.length && Math.hypot(P[i + 1][0] - v.x, P[i + 1][1] - v.y) < Math.hypot(P[i][0] - v.x, P[i][1] - v.y) + 0.01) i++; T.i = i;
    if (v.still > 2.5 || Math.hypot(P[i][0] - v.x, P[i][1] - v.y) > 9) return done(v);
    if (T.rest && i >= T.rest[0]) { v.halt = T.rest[1]; T.rest = null; } if (v.halt > 0) { v.halt -= dt; v.rev = (v.rev || 0) > 0 ? v.rev - dt : Math.random() < dt * 0.6 ? 0.5 : 0; const q = P[Math.min(P.length - 1, i + 4)]; steer(v, q[0], q[1], 0, dt); return true; }
    const k = Math.min(P.length - 1, i + 3 + Math.round(s * 0.33)); steer(v, P[k][0], P[k][1], T.V[i], dt); if (i > P.length - 7 && NPC.rejoin(v, true)) { v.trip = null; p.trip = p.rest(); return true; } if (i >= P.length - 2) return done(v); return true;
  }
  function done(v) { v.trip = null; v.still = 0; if (v.pack) v.pack.trip = v.pack.rest(); if (!NPC.rejoin(v, true)) NPC.rejoin(v); return true; }
  // where the one in front has been, a point a meter. you ride that, back a ways and off to your side of it
  function tail(v, p, dt) {
    const L = p.lead, C = p.crumbs, n = C.length; if (!L || n < 2) return true; let b = -1, bd = 1e9; for (let i = Math.max(0, (v.ci ?? 0) - p.cut - 4); i < n; i++) { const d = (C[i][0] - v.x) ** 2 + (C[i][1] - v.y) ** 2; if (d < bd - 0.01) { bd = d; b = i; } else if (d > bd + 900) break; } v.ci = b + p.cut; const back = n - 1 - b, slot = v.slot, gap = back - slot * 5.5; if (v.still > 3 && gap > 8 || gap > 110 || bd > 900) return stray(v);
    const s = v.speedF || 0, k = clamp(b + 3 + Math.round(s * 0.36), 0, n - 1), q = C[k], r = C[Math.max(0, k - 1)], l = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1, o = (slot & 1 ? 1 : -1) * 0.9 * p.wide, lv = Math.hypot(L.vx, L.vy); let want = gap < 0 ? Math.max(0, lv + gap * 0.9) : Math.min(lv + gap * 0.55, v.spec.top * 0.85, q[3] + 3 + gap * 0.12); if (lv < 0.5 && gap < 1.5) want = 0; if (!want && s < 0.5) v.still = 0; v.rev = lv < 0.5 && Math.random() < dt * 0.35 ? 0.5 : Math.max(0, (v.rev || 0) - dt);
    steer(v, q[0] - (q[1] - r[1]) / l * o, q[1] + (q[0] - r[0]) / l * o, want, dt); return true;
  }
  // lost them. go home, or start your own
  function stray(v) { const p = v.pack; if (p) { p.l = p.l.filter(q => q !== v); v.pack = null; } v.trip = null; v.still = 0; if (!NPC.rejoin(v, true)) NPC.rejoin(v); if (v.mode === "lane") { const n = pack([v], p ? p.kin : KIN.dirt); if (!n.kin.road) n.trip = 20; } return true; }

  // ---------------------------------------------------------------- packs
  function pack(l, kin) { const p = { l, lead: l[0], crumbs: [], cut: 0, wide: 1, kin, trip: kin.road ? Infinity : rand(5, 13), rest: () => kin.road ? Infinity : rand(9, 26), pop: rand(3, 8) }; l.forEach((v, i) => { v.pack = p; v.slot = i; v.wild = 1; v.gait = kin.gait; }); packs.push(p); return p; }
  function rider(type, gait) { const v = makeVehicle(type, 0, 0, 0, { mode: "lane", driver: 1, temper: rand(0.86, 1), lock: 0, wild: 1, gait }); return v; }
  function spawn(kin = KIN.dirt) {
    const lo = env.camMode >= 2 ? 130 : 110; for (let k = 0; k < 6; k++) {
      const q = Math.random() * TAU, D = rand(lo, 300), x = car.x + Math.cos(q) * D, y = car.y + Math.sin(q) * D, l = query(x - 45, y - 45, x + 45, y + 45, "roads").filter(r => NPC.carOK(r) && r.c > 1 && r.c < 7), o = []; for (const r of l) for (let i = 0; i + 1 < r.p.length / 2; i++) if (Math.hypot(r.p[2 * i + 2] - r.p[2 * i], r.p[2 * i + 3] - r.p[2 * i + 1]) >= 26 && Math.hypot(r.p[2 * i] - x, r.p[2 * i + 1] - y) < 160) o.push([r, i]);      // somewhere straight enough to line up in. most pieces of a road are short, there's a lot of bends
      if (!o.length) continue; const [r, i] = pick(o), d = r.o || Math.random() < 0.5 ? 1 : -1, at = d > 0 ? i : i + 1, [ux, uy, L] = NPC.segDir(r, at, d); if (L < 26 || r.z && Math.max(r.z[i], r.z[i + 1]) > 0.3) continue;
      const n = kin.n(), g = [], t0 = rand(kin.road ? Math.max(22, L * 0.7) : 22, L - 2); const px = r.p[2 * at] + ux * t0, py = r.p[2 * at + 1] + uy * t0; if (((car.x - px) * ux + (car.y - py) * uy) / (Math.hypot(car.x - px, car.y - py) || 1) < 0.2) continue;      // headed your way
      for (let j = 0; j < n && t0 - j * 5.5 > 1; j++) { const v = rider(pick(kin.of), kin.gait); NPC.send(v, r, at, d, t0 - j * 5.5); if (!NPC.hiddenSpot(v.x, v.y, 6) || NPC.near(v.x, v.y, 9).some(o => !o.isPed)) { g.length = 0; break; } v.vx = ux * v.v; v.vy = uy * v.v; v.speedF = v.v; g.push(v); } if (g.length < 2) continue;
      cars.push(...g); g.slice(1).forEach(v => { v.mode = "free"; v.trip = "tail"; }); const p = pack(g, kin); for (let j = (g.length - 1) * 5 + 3; j >= 0; j--) p.crumbs.push([g[0].x - ux * j, g[0].y - uy * j, 0, g[0].v]); return p;
    }
  }
  let solo = 4;      // the fast ones in regular traffic show off too
  const gone = v => v.gone || v.dead || !v.driver || v === car || !cars.includes(v);
  function step(dt) {
    for (const v of cars) if (v.spec.bike) { v.ux = v.vx; v.uy = v.vy; if (v.fell && !v.driver && Math.hypot(v.vx, v.vy) > 2.5 && Math.random() < dt * 25) GAME.sparks(v.x + rand(-0.4, 0.4), v.y + rand(-0.4, 0.4), (v.z || 0) + 0.1, 2); }      // down on its side and still going
    if ((solo -= dt) < 0) { solo = rand(2, 6); const l = cars.filter(v => v.type === "badidea" && v.mode === "lane" && !v.pack && v !== car && v.nuts === "late" && v.v > 7 && v.v < 24 && Math.abs(v.wheel || 0) < 0.03 && !v.brake); if (l.length) pick(l).pop = rand(1, 3); }
    if (on && (env.trafficMul ?? 1) > 0 && !(env.rain > 0.5)) for (const k in KIN) { const q = KIN[k]; if ((q.wait -= dt) > 0) continue; q.wait = 1.2; if (packs.reduce((s, p) => s + (p.kin === q ? p.l.length : 0), 0) < q.most && spawn(q)) q.wait = q.gap(); }
    for (let n = packs.length - 1; n >= 0; n--) {
      const p = packs[n]; p.l = p.l.filter(v => { if (!gone(v)) return true; v.pack = null; v.trip = null; v.wild = 0; return false; }); if (!p.l.length) { packs.splice(n, 1); continue; }
      const far = p.l.every(v => Math.hypot(v.x - car.x, v.y - car.y) > 430); if (far && p.l.every(v => NPC.hiddenSpot(v.x, v.y, 6))) { for (const v of p.l) { const i = cars.indexOf(v); if (i >= 0) cars.splice(i, 1); } packs.splice(n, 1); continue; }
      if (p.l[0] !== p.lead) { p.lead = p.l[0]; p.l.forEach((v, i) => { v.slot = i; }); const L = p.lead; if (L.trip === "tail") { L.trip = null; if (!NPC.rejoin(L, true)) NPC.rejoin(L); } }
      const L = p.lead, C = p.crumbs, e = C[C.length - 1], sp = Math.hypot(L.vx, L.vy); if (!e || Math.hypot(L.x - e[0], L.y - e[1]) > 1) { C.push([L.x, L.y, L.z, sp]); if (C.length > 170) { C.splice(0, 20); p.cut += 20; } } p.wide += ((L.trip ? 1.7 : p.kin.wide) - p.wide) * Math.min(1, dt * 0.6);
      if (L.mode === "lane" && (p.trip -= dt) < 0) { p.trip = 0.7; if (sp > 4 && !L.inside && !L.around && !L.flip && Math.hypot(L.x - car.x, L.y - car.y) < 320) { const T = plan(L); if (T) { L.mode = "free"; L.trip = T; L.idle = 0; L.speedF = sp; L.still = 0; } } }
      // showing off
      if (p.kin.pop && (p.pop -= dt) < 0) { p.pop = rand(3, 9); const v = pick(p.l), s = Math.hypot(v.vx, v.vy); if (s > 6 && s < 21 && Math.abs(v.av || 0) < 0.12 && !(v.trip && v.trip.P && v.trip.V[v.trip.i] < 12)) v.pop = rand(1.6, 5); }
    }
  }

  // ---------------------------------------------------------------- coming off
  // n is how hard it hit, m/s. no seat belts on one of these. the fall itself is flop.js, which shows up right after the title does. till then they hang on. one that's burning up throws them no matter what
  function spill(v, n, any) {
    if (typeof FLOP === "undefined" || !v.spec.bike || !v.driver || v.away || !any && n < (v === car ? (v.spec.two ? 9.5 : 13) : v.spec.two ? 5.5 : 9) || GAME.S.dead) return; const mine = v === car, wx = v.ux ?? v.vx, wy = v.uy ?? v.vy, a = rand(-0.25, 0.25), c = Math.cos(a), s = Math.sin(a), k = Math.min(1, 15 / (Math.hypot(wx, wy) || 1)) * 0.8, x = wx * k + v.vx * 0.2, y = wy * k + v.vy * 0.2;      // mostly they keep going how they were going
    const o = { x: v.x, y: v.y, z: v.z || 0, up: BIKES.KIND[v.type].sit[1] + (v.bob || 0), a: v.a, v: [x * c - y * s, x * s + y * c], dv: [v.vx - wx, v.vy - wy], hv: clamp(2.2 + n * 0.2, 3.5, 6.5), n, off: v }; if (v.spec.two) v.fell = Math.random() < 0.5 ? 1 : -1; v.av += rand(-4, 4);
    if (mine) { GAME.leave(true); FLOP.start(player, o); player.down = 0; GAME.hurt(player, Math.min(28, (n - 8) * 2.2)); player.down = 1; SFX.thud(v.x, v.y); return; }
    const p = GAME.eject(v, true); if (!p) return; p.helm = p.lid ? v.type : 0; SFX.scream(p); FLOP.start(p, { ...o, done: land });
  }
  // first time they touch down. they run off once they're back on their feet, if they get back on their feet
  function land(p, f) { const [x, , y] = f.v[0], l = Math.hypot(x, y) || 1; if (f.n > 17) GAME.hurt(p, 40, x * 0.3, y * 0.3); p.flee = 5; p.fx = x / l; p.fy = y / l; }
  hooks.step.push(step);
  return { go, spill, spawn, plan, packs, get on() { return on; }, set on(v) { on = v; } };
})();
