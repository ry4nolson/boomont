// the stupid light, 11th at washyursister. the gates come down whenever they want and cut cars in half.
// there's a red light before the tracks and one after it, and when one's green the other one's red, so half of everybody ends up parked on the rails.
// the tracks, the gates and when they come down are in trains.js (anything with `dumb` on it). this is what happens to whoever's under one.
// half a car is a real car with `half` on it, 1 for the front and -1 for the back. it's dead and it's half as long, so trains, walls and traffic already know what to do with it.
"use strict";
const STUPID = (() => {
  const MOST = 6, PILE = 10, SAY = ["the gate came down. nobody knows why.", "it's a convertible now. kind of.", "half off.", "stupidest light in boomont."];      // MOST is how many halves can be lying in the road, PILE is how many before the oldest one's gone
  const halves = []; let n = 0;
  const can = v => !v.half && !v.rig && !v.spec.tow && !v.dead && !v.away && !v.gone && !v.spec.bike && !v.spec.rig && !v.sinking && !v.air && (v.z || 0) < 1 && !(typeof MISSIONS !== "undefined" && MISSIONS.cur && (v === car || v.mission || v.keep));
  function chop(v) {
    const fx = Math.sin(v.a), fy = -Math.cos(v.a), mine = v === car, f = v.vx * fx + v.vy * fy, L = v.len / 2;
    if (mine) { GAME.leave(true); HUD.toast(SAY[n++ % SAY.length], 3.5); } else { const p = GAME.eject(v, true); if (p) SFX.scream(p); }
    v.gone = 1; const i = cars.indexOf(v); if (i >= 0) cars.splice(i, 1);
    for (const e of [1, -1]) {      // the front half keeps rolling. the back half didn't get the message
      const s = e * (L / 2 + 0.35), h = makeVehicle(v.type, v.x + fx * s, v.y + fy * s, v.a, { half: e, color: v.color, z: v.z, len: L, spec: { ...v.spec, poke: 0 }, dead: 1, hp: 0, smolder: 0, driver: 0, lock: 0, up: v.up, lift: v.lift, top: v.top, av: rand(-0.5, 0.5) }), go = e > 0 ? Math.max(f * 0.7, 1.6) : Math.min(f * 0.15, 0) - 1.1; h.vx = fx * go; h.vy = fy * go; h.t = 0; cars.push(h); halves.push(h);
    }
    GAME.sparks(v.x, v.y, (v.z || 0) + 0.8, 26); SFX.crash(v.x, v.y, 16);
  }
  // one just landed. whoever it caught in the middle gets cut in half. catch the hood or the bumper and it only dents
  TRAINS.slams.push(c => {
    for (const q of c.sides) { if (!q.post || q.broke > TRAINS.now() || q.p && q.p.hit) continue; const B = TRAINS.arm(q); let hit = false;
      for (const v of [...NPC.near(B.x, B.y, B.hw + 5)]) {
        if (v.isPed || !cars.includes(v) || !can(v) || !BUMP.over(BUMP.carBox(v), B)) continue; const fx = Math.sin(v.a), fy = -Math.cos(v.a), dx = v.x - q.x, dy = v.y - q.y, nx = -q.ay, ny = q.ax, k = nx * fx + ny * fy, off = Math.abs(k) < 0.3 ? 9 : Math.abs((dx * nx + dy * ny) / k); hit = true;
        if (off < v.len * 0.42 && lying() + 2 <= MOST) chop(v); else { SFX.thud(v.x, v.y); GAME.hurtCar(v, v.spec.hp * 0.12, null, v.x - (dx * nx + dy * ny) * nx, v.y - (dx * nx + dy * ny) * ny); }
      }
      if (hit) { SFX.slap(B.x, B.y, 14); c.snap = Math.max(c.snap || 0, TRAINS.now() + 3); }      // stay down a second and look at what you did
    }
  });
  // coming down at random hardly ever catches anybody, there's too much road between cars. so every so often a gate gets an itch, and the next car under it is the one. not right before a train, though. that's the train's turn.
  // your odds are better than theirs. this one's only on your screen, same as the traffic
  hooks.step.push(dt => {
    const t = TRAINS.now(); for (const c of TRAINS.crossings()) {
      if (!c.dumb || Math.hypot(c.x - camX, c.y - camY) > 200) continue; if (c.itch === undefined || c.itch > t + 60) c.itch = t + rand(3, 9); if (c.itch > t || TRAINS.soon || c.down > 0.05 || lying() + 2 > MOST) continue;
      for (const q of c.sides) { if (!q.post || q.broke > t || q.p && q.p.hit) continue; const B = TRAINS.arm(q), nx = -q.ay, ny = q.ax, was = q.under; q.under = null; for (const v of NPC.near(B.x, B.y, B.hw + 6)) {
        if (v.isPed || !can(v)) continue; const x = v.x + v.vx * 0.32, y = v.y + v.vy * 0.32, d = (x - q.x) * nx + (y - q.y) * ny, a = (x - q.x) * q.ax + (y - q.y) * q.ay; if (Math.abs(d) > v.len * 0.22 || a < 0.4 || a > q.reach + 0.4) continue;
        if (v === car) { q.under = v; if (was === v || Math.random() > 0.35) continue; } c.snap = t + rand(3, 5.5); c.itch = c.snap + rand(12, 26); break;
      } if (c.snap > t) break; }
    }
  });
  // which way the street goes at one of them, from the rails to its little light
  const road = c => { if (c.go) return c.go; const q = MAP.ctrls.filter(q => q.vs !== undefined).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0], L = Math.hypot(q.x - c.x, q.y - c.y); return c.go = [(q.x - c.x) / L, (q.y - c.y) / L]; };
  // they can't stay in the road, traffic won't go around and then there's nobody left to cut in half. so after a bit they get dragged off to the grass, and they're gone once you're not looking
  const lying = () => halves.reduce((s, h) => s + (h.off ? 0 : 1), 0);
  hooks.step.push(dt => {
    for (let i = halves.length - 1; i >= 0; i--) {
      const h = halves[i], c = h.at || (h.at = TRAINS.crossings().filter(c => c.dumb).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0]); h.t += dt; const out = !cars.includes(h); if (out || h.t > 12 && NPC.hiddenSpot(h.x, h.y, 6)) { if (!out) cars.splice(cars.indexOf(h), 1); halves.splice(i, 1); continue; }
      if (h.t < 8 || h.off || !c) continue; const [ux, uy] = road(c), w = (h.y - c.y) * ux - (h.x - c.x) * uy, s = w < 0 ? -2.2 : 2.2; if (Math.abs(w) > c.w / 2 + 2.4 || h.t > 26) { h.off = 1; h.vx = h.vy = 0; continue; } h.vx = -uy * s; h.vy = ux * s;
    }
    if (halves.length > PILE) { const h = halves.find(h => h.off); if (h) { cars.splice(cars.indexOf(h), 1); halves.splice(halves.indexOf(h), 1); } }
  });

  // it's not a stupid light if nobody's stuck at it. when you're around, a few more cars head that way than would've, out of the same number as always
  const PACKED = 16, LINE = 5; let next = 0, ways = null, cx = 0, cy = 0;
  hooks.step.push(dt => {
    if ((next -= dt) > 0) return; next = 1.2; const l = TRAINS.crossings().filter(c => c.dumb); if (!l.length) return; if (!ways) { cx = l.reduce((s, c) => s + c.x, 0) / l.length; cy = l.reduce((s, c) => s + c.y, 0) / l.length; ways = []; for (const c of l) for (const r of query(c.x - 240, c.y - 240, c.x + 240, c.y + 240, "roads")) if (r.n === c.r.n && r.c < 7) for (let i = 0; i + 3 < r.p.length; i += 2) { const X = (r.p[i] + r.p[i + 2]) / 2, Y = (r.p[i + 1] + r.p[i + 3]) / 2, d = Math.hypot(X - c.x, Y - c.y); if (d > 45 && d < 240) ways.push({ r, i: i / 2, X, Y, c, L: Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1]) }); } }
    if (Math.hypot(camX - cx, camY - cy) > 220 || env.frozen || env.trafficMul === 0 || typeof MISSIONS !== "undefined" && MISSIONS.cur || !ways.length) return; let n = 0; for (const c of cars) if (c.mode === "lane" && Math.hypot(c.x - cx, c.y - cy) < 150) n++; const slow = env.hour < 5 || env.hour > 23 ? 0.4 : 1;
    // the ones that end up on the rails come from the side the little light's on. if that side's empty the train's got nobody to hit, so it goes first
    const short = l.map(c => { const [ux, uy] = road(c), on = (x, y) => { const u = (x - c.x) * ux + (y - c.y) * uy; return u > 0 && u < 240 && Math.abs((y - c.y) * ux - (x - c.x) * uy) < 24; }; let m = 0; for (const a of cars) if (a.mode === "lane" && on(a.x, a.y) && Math.sin(a.a) * ux - Math.cos(a.a) * uy < 0) m++; return { c, m, on }; }).filter(o => o.m < LINE * slow).sort((a, b) => a.m - b.m)[0];
    if (!short && n >= PACKED * slow) return; const from = short ? ways.filter(w => short.on(w.X, w.Y)) : ways; if (!from.length) return;
    for (let k = 0; k < 8; k++) {
      const w = pick(from), { r, i } = w, d = (r.p[2 * i + 2] - r.p[2 * i]) * (w.c.x - w.X) + (r.p[2 * i + 3] - r.p[2 * i + 1]) * (w.c.y - w.Y) > 0 ? 1 : -1; if (r.o && d < 0 || Math.hypot(w.X - camX, w.Y - camY) > 230 || !NPC.farSpot(w.X, w.Y, 10)) continue;
      const v = makeVehicle(NPC.pickType(), 0, 0, 0, { mode: "lane", driver: 1, temper: Math.random() }); NPC.send(v, r, d > 0 ? i : i + 1, d, Math.random() * w.L); if (!NPC.farSpot(v.x, v.y, 8) || cars.some(o => Math.hypot(o.x - v.x, o.y - v.y) < 12)) { NEAR.never(v); continue; } cars.push(v); return;
    }
  });

  // ---------------------------------------------------------------- what half a car looks like
  // take the up close car, slice every triangle that crosses the middle, and put a floor to seat wall of guts on the open end. done the first time that kind gets cut
  const made = new Map();
  function cut(g, e) {
    const names = Object.keys(g.attributes).filter(k => !/^i[A-Z]/.test(k)), size = names.map(k => g.attributes[k].itemSize), hard = names.map(k => /^(part|whl|zone)$/.test(k)), A = names.map(k => g.attributes[k]), P = names.indexOf("position"), H = names.indexOf("whl"), ix = g.index ? g.index.array : null, cnt = ix ? ix.length : A[P].count, out = names.map(() => []), rim = [];
    const get = i => A.map((a, q) => { const v = []; for (let k = 0; k < size[q]; k++) v.push(k === 0 ? a.getX(i) : k === 1 ? a.getY(i) : k === 2 ? a.getZ(i) : a.getW(i)); return v; }), put = v => { for (let q = 0; q < names.length; q++) out[q].push(...v[q]); }, side = v => -v[P][2] * e;
    const mid = (a, b) => { const u = side(a), w = side(b), t = u / (u - w), v = a.map((p, q) => hard[q] ? p : p.map((x, k) => x + (b[q][k] - x) * t)); rim.push([v[P][0], v[P][1]]); return v; };
    for (let t = 0; t < cnt; t += 3) {
      const T = [0, 1, 2].map(k => get(ix ? ix[t + k] : t + k)); if (H >= 0 && T[0][H][1] > 0.01) { if (-T[0][H][2] * e > 0) T.forEach(put); continue; }      // a wheel goes with whichever half it's under, in one piece
      const s = T.map(side); if (s.every(v => v >= 0)) { T.forEach(put); continue; } if (s.every(v => v < 0)) continue; const poly = []; for (let k = 0; k < 3; k++) { const a = T[k], b = T[(k + 1) % 3]; if (s[k] >= 0) poly.push(a); if (s[k] >= 0 !== s[(k + 1) % 3] >= 0) poly.push(mid(a, b)); } for (let k = 1; k + 1 < poly.length; k++) [poly[0], poly[k], poly[k + 1]].forEach(put);
    }
    return { names, size, out, rim };
  }
  function make(type, e) {
    const g = R3.carGeo(type), { names, size, out, rim } = cut(g, e), L = VEH[type].len, top = Math.max(...rim.map(p => p[1])), low = Math.min(...rim.map(p => p[1])), belt = low + (top - low) * 0.52, m = new Mesh3(), C = (r, g, b) => 100 + Math.round(r * 31) * 1024 + Math.round(g * 31) * 32 + Math.round(b * 31), z = 0.02 * e;
    // the outline of the cut, up to the doors. above that you can see right through
    const p = rim.filter(q => q[1] <= belt).sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), hull = []; for (const l of [p, [...p].reverse()]) { const h = []; for (const q of l) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); hull.push(...h); }
    const W = hull.length ? Math.max(...hull.map(q => q[0])) : VEH[type].wid / 2, floor = low + (belt - low) * 0.32, face = e > 0 ? 1 : -1; for (let k = 1; k + 1 < hull.length; k++) m.quad([hull[0][0], hull[0][1], -z], [hull[k][0], hull[k][1], -z], [hull[k + 1][0], hull[k + 1][1], -z], [hull[k + 1][0], hull[k + 1][1], -z], C(0.1, 0.095, 0.09), [0, (low + belt) / 2, -e]);
    m.box(0, floor, face * 0.03, W * 1.86, 0.05, 0.1, C(0.5, 0.49, 0.47)); m.box(0, low + 0.02, face * 0.03, W * 1.7, 0.05, 0.1, C(0.4, 0.38, 0.36)); for (const x of [-1, 1]) { m.box(x * W * 0.93, low + 0.03, face * 0.03, 0.09, belt - low - 0.05, 0.1, C(0.55, 0.54, 0.52)); m.box(x * W * 0.44, floor + 0.05, face * 0.05, W * 0.62, 0.17, 0.16, C(0.82, 0.68, 0.36)); m.box(x * W * 0.44, floor + 0.22, face * 0.05, W * 0.66, 0.04, 0.17, C(0.16, 0.15, 0.15)); }      // floor, frame, doors, and seats with the foam showing
    m.cyl(W * 0.2, low + 0.06, face * 0.12, 0.05, 0.36, "z", C(0.45, 0.36, 0.28), 8); m.cyl(0, floor - 0.06, face * 0.16, 0.045, 0.42, "z", C(0.3, 0.3, 0.31), 8); for (const [x, r, g, b] of [[-0.3, 0.7, 0.1, 0.08], [-0.24, 0.1, 0.2, 0.6], [-0.35, 0.75, 0.6, 0.1]]) m.cyl(x * W, floor - 0.09, face * 0.14, 0.014, 0.4, "z", C(r, g, b), 5);      // the pipe, the drive shaft, and wires nobody's hooking back up
    const add = m.geometry(-1, "part"), nA = add.attributes.position.count, get = { position: i => [add.attributes.position.getX(i), add.attributes.position.getY(i), add.attributes.position.getZ(i)], normal: i => [add.attributes.normal.getX(i), add.attributes.normal.getY(i), add.attributes.normal.getZ(i)], part: i => [add.attributes.part.getX(i)] }, order = add.index ? [...add.index.array] : [...Array(nA).keys()]; for (const i of order) names.forEach((k, q) => out[q].push(...(get[k] ? get[k](i) : Array(size[q]).fill(0))));
    const P = out[names.indexOf("position")], H = out[names.indexOf("whl")], c = -e * L / 4; let wz = 0, wn = 0; if (H) for (let i = 0; i < H.length; i += 4) if (H[i + 1] > 0.01) { wz += H[i + 2] - c; wn++; H[i + 2] -= c; } for (let i = 2; i < P.length; i += 3) P[i] -= c;      // so it turns around its own middle
    const r = new THREE.BufferGeometry(); names.forEach((k, q) => r.setAttribute(k, new THREE.Float32BufferAttribute(out[q], size[q]))); wz = wn ? wz / wn : c * 0.5; const far = Math.abs(c + wz) || 1, tip = clamp(Math.atan2(low - 0.03, far + 0.2), 0, 0.3) * e;      // it sits on its wheels and the cut end's on the ground
    return { m: R3.halfCar(type, r), tip, drop: wz * Math.sin(tip) };
  }
  const look = h => { const k = h.type + h.half; if (!made.has(k)) made.set(k, make(h.type, h.half)); return made.get(k); };
  function draw(inLM) {
    for (const q of made.values()) q.m.count = 0;
    for (const h of halves) { if (!inLM(h.x, h.y, 8)) continue; const { m, tip, drop } = look(h), i = m.count; if (i >= m.max) continue; const k = Math.min(1, h.t * 4), up = h.lift || 0.12; R3.place(m, i, h.x, h.y, (h.z || 0) + up + drop * k, h.a, (h.pitch || 0) + tip * k, h.roll || 0); m.A.iCol.setXYZ(i, ...R3.hex(h.color)); m.A.iSt.setXYZW(i, 0, 0, h.top ? -h.top : 0, 0.3); m.A.iMo.setXYZW(i, 0, 0, 0, 0); m.A.iRide.setXYZW(i, 0, 0, 0, 0); m.count++; R3.halfShade(h.x, h.y, h.z || 0, h.a, h.wid, h.len); }
    for (const q of made.values()) if (q.m.count || q.m.visible) R3.done(q.m);
  }
  return { chop, can, draw, halves };
})();
