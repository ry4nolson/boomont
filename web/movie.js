// films the game while it's running. the car takes itself around town while the camera cuts between movie shots and the views you play in.
// two things use it: the stress test, and the demo that plays when nobody touches the title screen (demo.js, which has its own scenes).
// SCENES at the bottom is the stress test's movie: where, when, and which shots. places are spots on the map, not road numbers, so the streets
// can get redrawn and it still finds its way. it sits there doing nothing till one of them starts a scene.
"use strict";
const MOVIE = (() => {
  const S = GAME.S, avg = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), STEP = 2, OPEN = [27, 22, 17, 16, 14, 12, 8];
  let cur = null, now = null;                            // the scene, the shot

  // ---------------------------------------------------------------- finding the way
  // shortest legal drive through a list of spots. it can start on any road close to the first one, so it picks the side that goes the right way
  function route(spots) {
    const legs = []; let from = null, came = null;
    for (let n = 1; n < spots.length; n++) {
      const [bx, by] = spots[n], best = new Map(), heap = [], put = (k, c, q) => { if (c >= (best.get(k)?.c ?? 1e9)) return; best.set(k, { c, ...q }); heap.push([c, k]); };
      if (from) put(from, 0, {}); else for (const [k, l] of NPC.junction) { const [x, y] = k.split(",").map(Number), d = Math.hypot(x - spots[0][0], y - spots[0][1]); if (d < 90 && l.some(q => q.r.c <= 6)) put(k, d / 4, {}); }
      let end = null, most = 0; while (heap.length && most++ < 40000) {
        let m = 0; for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[m][0]) m = i; const [c, k] = heap[m]; heap[m] = heap[heap.length - 1]; heap.pop(); if (c > best.get(k).c) continue;
        const [x, y] = k.split(",").map(Number); if (Math.hypot(x - bx, y - by) < 60) { end = k; break; }
        const last = best.get(k).leg || came;
        for (const { r, i } of NPC.junction.get(k) || []) if (r.c <= 6) for (const d of r.o ? [1] : [1, -1]) {
          const j = i + d; if (j < 0 || j >= r.p.length / 2) continue; const [fx, fy, L] = NPC.segDir(r, i, d); let turn = 0; if (last) { const dot = last.fx * fx + last.fy * fy; if (dot < -0.7) continue; turn = (1 - dot) * 1.5; }
          put(NPC.key(r.p[2 * j], r.p[2 * j + 1]), c + L / OPEN[r.c] + turn, { from: k, leg: { r, i, d, fx, fy, L } });
        }
      }
      if (!end) return null; const back = []; for (let k = end; best.get(k).leg; k = best.get(k).from) back.push(best.get(k).leg); legs.push(...back.reverse()); from = end; came = legs[legs.length - 1];
    }
    return legs;
  }
  // that, as one smooth line down a real lane, with how fast you can take every bit of it
  function line(spots, fast) {
    const legs = route(spots); if (!legs || !legs.length) return null; const raw = [];
    for (const l of legs) { const N = NPC.lanes(l.r), off = N[N.length > 1 ? 1 : 0], a = l.i, b = l.i + l.d, p = l.r.p, z = l.r.z, n = Math.max(1, Math.round(l.L / STEP)); for (let k = 0; k < n; k++) { const t = k / n, x = avg(p[2 * a], p[2 * b], t), y = avg(p[2 * a + 1], p[2 * b + 1], t), o = WORKS.open(l.r, l.d, x, y, off, 45); raw.push([x - l.fy * o, y + l.fx * o, z ? avg(z[a], z[b], t) : 0]); } }
    return smooth(raw, fast);
  }
  // same thing, but straight across whatever's there. no roads needed
  function across(spots, fast) {
    const raw = []; for (let i = 1; i < spots.length; i++) { const [ax, ay] = spots[i - 1], [bx, by] = spots[i], n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / STEP)); for (let k = 0; k < n; k++) { const x = avg(ax, bx, k / n), y = avg(ay, by, k / n); raw.push([x, y, groundAt(x, y, 0).z]); } }
    return smooth(raw, fast);
  }
  function smooth(raw, fast) {
    for (let pass = 0; pass < 3; pass++) raw = raw.map((_, i) => { const o = [0, 0, 0]; let w = 0; for (let k = -3; k <= 3; k++) { const q = raw[clamp(i + k, 0, raw.length - 1)], u = 4 - Math.abs(k); w += u; for (let j = 0; j < 3; j++) o[j] += q[j] * u; } return o.map(v => v / w); });
    // even steps again, since the corners got shorter
    const P = [raw[0]]; let left = STEP; for (let i = 1; i < raw.length; i++) { let a = raw[i - 1]; const b = raw[i]; for (;;) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < left) { left -= L; break; } const t = left / L; a = a.map((v, j) => avg(v, b[j], t)); P.push(a); left = STEP; } }
    const V = P.map((_, i) => { const a = P[Math.max(0, i - 3)], b = P[i], c = P[Math.min(P.length - 1, i + 3)], t = Math.abs(angDiff(Math.atan2(c[1] - b[1], c[0] - b[0]), Math.atan2(b[1] - a[1], b[0] - a[0]))) / (3 * STEP); return i < 3 || i > P.length - 4 ? fast : Math.min(fast, Math.sqrt(6.5 / Math.max(1e-4, t))); });
    for (let i = V.length - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * 5 * STEP)); for (let i = 1; i < V.length; i++) V[i] = Math.min(V[i], Math.sqrt(V[i - 1] ** 2 + 2 * 4 * STEP));
    return { P, V, len: (P.length - 1) * STEP };
  }
  const spot = (l, s) => { const i = clamp(s / STEP, 0, l.P.length - 1.001), k = i | 0, a = l.P[k], b = l.P[k + 1], t = i - k; return [avg(a[0], b[0], t), avg(a[1], b[1], t), avg(a[2], b[2], t)]; };
  const aim = (l, s, back, on) => { const a = spot(l, Math.max(0, s - back)), b = spot(l, Math.min(l.len - 0.1, s + on)); return Math.atan2(b[0] - a[0], -(b[1] - a[1])); };

  // ---------------------------------------------------------------- driving
  // the light's always green for the star of the show, and red for everybody who'd have hit it
  const light = window.signalState; window.signalState = (c, axis) => { const m = cur && cur.lights && cur.lights.get(c); return m && m.s > cur.s - 8 && m.s < cur.s + 110 ? axis === m.axis ? "g" : "r" : light(c, axis); };
  function lightsOn(l) { const m = new Map(); (MAP.ctrls || []).forEach((c, i) => { for (let k = 0; k < l.P.length; k += 2) { const p = l.P[k]; if (Math.hypot(p[0] - c.x, p[1] - c.y) > 14) continue; const h = aim(l, k * STEP, 6, 6), d = Math.abs(((h - Math.PI / 2 - c.a) % Math.PI + Math.PI) % Math.PI); m.set(i, { s: k * STEP, axis: d < Math.PI / 4 || d > Math.PI * 3 / 4 ? 0 : 1 }); break; } }); return m; }
  // how fast you can go without hitting whoever's in the way. they get hurried along, and if that's not enough they're gone the first time the camera isn't on them
  const lose = (o, now) => { const l = o.isPed ? people : cars, i = l.indexOf(o); if (i < 0 || o.away || !now && !NPC.hiddenSpot(o.x, o.y, 6)) return false; l.splice(i, 1); return true; };
  function room(c, dt) {
    let v = 99, who = null; if (c.scene.wild) return v; const l = c.line, near = NPC.near(car.x + Math.sin(car.a) * 45, car.y - Math.cos(car.a) * 45, 70);
    for (const o of near) {
      if (o === car || o === player || o.dead || o.cop || o.prop) continue; const dx = o.x - car.x, dy = o.y - car.y, d = dx * Math.sin(car.a) - dy * Math.cos(car.a); if (d < 1 || d > 115) continue;
      let at = -1, side = 9; for (let s = Math.max(2, d * 0.7); s < d * 1.5 + 6; s += 4) { const p = spot(l, c.s + s), q = Math.hypot(p[0] - o.x, p[1] - o.y); if (q < side) { side = q; at = s; } }
      if (side > (o.isPed ? 1.8 : 2.6) || Math.abs((o.z || 0) - spot(l, c.s + at)[2]) > 2.5) continue; if (at > 75 && !o.isPed) { if (!lose(o)) o.out = 1; continue; } if (o.mode === "lane") o.panic = Math.max(o.panic || 0, 0.3);
      const gap = at - (o.isPed ? 5 : car.len / 2 + o.len / 2 + 3), theirs = Math.max(0, (o.vx || 0) * Math.sin(car.a) - (o.vy || 0) * Math.cos(car.a)), q = gap < 0 ? 0 : Math.sqrt(theirs * theirs + 2 * 5 * gap); if (q < v) { v = q; who = o; }
    }
    if (who && c.v < 1.5) { if ((c.stuck = (c.stuck || 0) + dt) > 1.6) { c.stuck = 0; if (!lose(who)) who.out = 1; } } else c.stuck = 0;
    return v;
  }
  // a scene marked real gets driven with the real tires instead: this only works the wheel and the pedals, so it can jump, slide and hit things
  function steer(c) {
    const l = c.line, q = c.scene; let best = c.s, bd = 1e9; for (let s = c.s; s < c.s + 14; s++) { const p = spot(l, s), d = Math.hypot(p[0] - car.x, p[1] - car.y); if (d < bd) { bd = d; best = s; } } c.s = Math.min(l.len - 1, best); c.v = Math.max(0, car.speedF || 0);
    const p = spot(l, c.s + clamp(c.v * 0.5, 6, 22)), da = angDiff(Math.atan2(p[0] - car.x, -(p[1] - car.y)), car.a), want = c.s > l.len - 8 ? 0 : l.V[Math.min(l.V.length - 1, c.s / STEP + 1 | 0)];
    touch.x = clamp(da * 2.6, -1, 1); touch.gas = c.v < want ? 1 : c.v > want + 2 ? -0.5 : 0.2; touch.hb = !!(q.slide && q.slide(c)); car.hp = car.spec.hp;
  }
  // on foot, or on a pet
  function trot(c, dt) {
    const want = c.line.V[Math.min(c.line.V.length - 1, c.s / STEP + 1 | 0)]; c.v = clamp(want, c.v - 9 * dt, c.v + 6 * dt); c.s = Math.min(c.line.len - 4, c.s + c.v * dt); const [x, y, z] = spot(c.line, c.s), a = aim(c.line, c.s, 1.6, 1.6);
    Object.assign(player, { x, y, z, a, vx: Math.sin(a) * c.v, vy: -Math.cos(a) * c.v, hp: 100 }); if (S.mount) Object.assign(S.mount, { x, y, z, a, v: c.v });
  }
  function roll(c, dt) {
    if (car === player) return trot(c, dt); if (c.scene.real && dt) return steer(c);
    const want = Math.min(c.line.V[Math.min(c.line.V.length - 1, c.s / STEP + 1 | 0)], room(c, dt)), was = c.v; c.v = clamp(want, c.v - 9 * dt, c.v + 5 * dt); c.s = Math.min(c.line.len - 4, c.s + c.v * dt); if (c.s >= c.line.len - 4.01) c.v = 0;
    const [x, y, z] = spot(c.line, c.s), a = aim(c.line, c.s, 1.6, 1.6), bend = angDiff(aim(c.line, c.s, -3, 6), a) / 4.5;
    Object.assign(car, { x, y, a, vx: Math.sin(a) * c.v, vy: -Math.cos(a) * c.v, av: 0, knock: 0, air: 0, vz: 0, drift: 0, hp: car.spec.hp, wheel: clamp(Math.atan(bend * 2.7), -0.5, 0.5), speedF: c.v }); if (Math.abs(car.z - z) > 0.4) car.z = z; car.brake = c.v < was - 1.5 * dt;
  }

  // ---------------------------------------------------------------- the camera
  // every shot says where the camera is (x, y, height) and what it's looking at. k goes from 0 to 1 over the shot, h is which way the road's headed
  const from = (h, fwd, right, up) => [car.x + Math.sin(h) * fwd + Math.cos(h) * right, car.y - Math.cos(h) * fwd + Math.sin(h) * right, car.z + up];
  const SHOTS = {
    crane: (k, h) => { const e = ease(k); return { at: from(h + avg(0.7, 0.15, e), -avg(75, 13, e), 0, avg(48, 4, e)), on: from(h, avg(25, 5, e), 0, 1.2), fov: avg(42, 52, e) }; },
    rise: (k, h) => { const e = ease(k); return { at: from(h - avg(0.1, 0.9, e), -avg(11, 60, e), 0, avg(3, 44, e)), on: from(h, avg(4, 18, e), 0, 1), fov: 50 }; },
    drone: (k, h) => ({ at: from(h + avg(-0.5, 0.35, k), -42, 0, 27), on: from(h, 16, 0, 0), fov: 46 }),
    // behind and off to the left, coming down, looking past the car at whatever's up ahead on the right
    skyline: (k, h) => { const e = ease(k); return { at: from(h, -avg(34, 15, e), -avg(20, 9, e), avg(22, 4, e)), on: from(h, avg(30, 14, e), avg(16, 9, e), avg(3, 2.5, e)), fov: 54 }; },
    side: (k, h, o) => ({ at: from(h, avg(-3.5, 4, ease(k)), 8.5 * o.side, 1.7), on: from(h, avg(1.5, -0.3, k), 0, 0.8), fov: 48 }),
    front: (k, h, o) => ({ at: from(h, avg(13, 8.5, k), avg(3.4, -1.5, ease(k)) * o.side, avg(1.1, 1.9, k)), on: from(h, 0, 0, 0.9), fov: 44 }),
    orbit: (k, h, o) => ({ at: from(h + o.side * avg(2.6, 0.3, ease(k)), -9, 0, avg(1.6, 4.4, k)), on: from(h, 0, 0, 0.8), fov: 50 }),
    wheel: (k, h, o) => ({ at: from(h, avg(-3.6, -2.8, k), 2.7 * o.side, 0.75), on: from(h, 9, 0.6 * o.side, 0.9), fov: 60 }),
    // standing still while the car goes by
    pass: (k, h, o) => ({ at: [o.x, o.y, o.z + avg(1.2, 1.7, k)], on: from(h, 0, 0, 0.9), fov: clamp(Math.atan2(7.5, Math.hypot(o.x - car.x, o.y - car.y)) * 115, 14, 56), still: 1 }),
    far: (k, h, o) => ({ at: [o.x, o.y, o.z + avg(16, 21, k)], on: from(h, 0, 0, 2), fov: clamp(Math.atan2(17, Math.hypot(o.x - car.x, o.y - car.y)) * 115, 10, 40), still: 1 }),
  };
  const shut = (x, y, z) => { const b = buildingAt(x, y); return b && (b.h || 5) + 1 > z; };
  const seen = (x, y, z, p) => { const d = Math.hypot(p[0] - x, p[1] - y), n = Math.ceil(d / 3); for (let i = 0; i < n; i++) { const t = i / n; if (shut(avg(x, p[0], t), avg(y, p[1], t), avg(z, p[2] + 1, t))) return 0; } let bad = 0; for (const c of WORLD.near((x + p[0]) / 2, (y + p[1]) / 2, d / 2 + 10)) for (const t of c.trees) { const u = segT(t.x, t.y, x, y, p[0], p[1]); if (u > 0.01 && u < 0.97 && Math.hypot(avg(x, p[0], u) - t.x, avg(y, p[1], u) - t.y) < (z > 8 ? 5 : t.k === "bush" ? 1.6 : 2.4)) bad++; } return bad ? 0.35 / bad : 1; };
  // tries a bunch of places to stand and keeps the one that sees the car the longest
  function stand(c, secs, far) {
    let best = null, top = -1; const go = c.v || c.line.V[0]; for (const part of [0.45, 0.55, 0.65, 0.35]) for (const side of [1, -1]) for (const out of far ? [45, 70, 28] : [1.5, 4, 8]) {
      const s = c.s + go * secs * part, p = spot(c.line, Math.min(c.line.len, s)), h = aim(c.line, s, 6, 6), q = nearestRoad(p[0], p[1], 20), d = (q ? q.s.r.w / 2 : 5) + out + (side < 0 && q && !q.s.r.o ? q.s.r.w * 0.25 : 0), x = p[0] + Math.cos(h) * d * side, y = p[1] + Math.sin(h) * d * side, g = far ? 0 : groundAt(x, y, p[2]).z, z = !far && p[2] > 2 && g < p[2] - 1 ? p[2] : g;
      if (shut(x, y, z + (far ? 18 : 1.5)) || !far && z === 0 && inWater(x, y)) continue; let sum = 0; for (let k = 0; k <= 8; k++) sum += seen(x, y, z + (far ? 18 : 1.4), spot(c.line, c.s + go * secs * k / 8)); if (sum - out * 0.01 > top) { top = sum - out * 0.01; best = { x, y, z }; }
    }
    return best;
  }
  function film(c, sh) {
    const k = clamp(sh.t / sh.secs, 0, 1), h = aim(c.line, c.s, 14, 16), q = (sh.film || SHOTS[sh.name])(k, h, sh.o, c); let [x, y, z] = q.at;
    if (!q.still && !q.free) { let r = 1; for (let t = 0.3; t <= 1.02; t += 0.1) if (shut(avg(car.x, x, t), avg(car.y, y, t), avg(car.z + 1, z, t))) { r = Math.max(0.35, t - 0.15); break; } sh.r = sh.r === undefined ? r : Math.min(sh.r + 0.012, sh.r + (r - sh.r) * 0.12); x = avg(car.x, x, sh.r); y = avg(car.y, y, sh.r); z = Math.max(avg(car.z + 1, z, sh.r), groundAt(x, y, z).z + 0.6); }
    env.cine = { pos: [x, z, y], look: [q.on[0], q.on[2], q.on[1]], fov: q.fov };
  }
  const PLAY = { down: 0, tilted: 1, behind: 2, seat: 4 };
  function cut(c, i) {
    for (const o of [...cars, ...people]) if (o.out) lose(o, true);      // the picture's changing anyway
    const [what, secs, side] = c.scene.shots[i], film = typeof what === "function" ? what : null, name = film ? "own" : what; if (c.scene.glide && i) GLIDE.go(); now = { name, film, secs, i, t: 0, o: { side: i & 1 ? -1 : 1 } }; look.yaw = look.p = look.px = look.py = 0; camYaw = camBase = car.a; camX = car.x; camY = car.y; env.cine = null; env.camMode = PLAY[name] ?? 2;
    if (side) now.o.side = side; else if (name === "side" || name === "wheel" || name === "front") { let best = 0; for (const s of [1, -1]) { let n = 0; for (let k = 0; k < 6; k++) { const p = spot(c.line, c.s + c.v * secs * k / 5), h = aim(c.line, c.s + c.v * secs * k / 5, 6, 6); n += seen(p[0] + Math.cos(h) * 8.5 * s, p[1] + Math.sin(h) * 8.5 * s, p[2] + 1.7, p); } if (n + (s > 0 ? 0.1 : 0) > best) { best = n + (s > 0 ? 0.1 : 0); now.o.side = s; } } }
    if (name === "pass" || name === "far") { const o = stand(c, secs, name === "far"); if (o) now.o = o; else now.name = "orbit"; }
    c.on(now);
  }

  // ---------------------------------------------------------------- running a scene
  hooks.step.push(dt => {
    const c = cur; if (!c || S.state !== "play") return; if (c.rolling) roll(c, dt); if (!now) return;
    if (c.rolling && (now.t += dt) > now.secs) { if (now.i + 1 < c.scene.shots.length) cut(c, now.i + 1); else { c.rolling = false; c.done(); return; } }
    const T = c.scene.hour, all = c.all; c.t += c.rolling ? dt : 0; env.hour = avg(T[0], T[1], clamp(c.t / all, 0, 1)); env.camMode = PLAY[now.name] ?? 2; look.yaw = look.p = 0; if (!(now.name in PLAY)) film(c, now);
  });
  return {
    // puts the car at the start of a scene. call roll when the block's loaded
    set(scene, on) {
      const l = scene.over ? across(scene.over, scene.fast) : line(scene.go, scene.fast); if (!l) throw new Error(`couldn't find the way through ${scene.name}. did the streets move?`);
      const all = scene.shots.reduce((a, q) => a + q[1], 0), c = { scene, line: l, lights: lightsOn(l), s: scene.from || 4, v: l.V[2] * 0.8, t: 0, all, on, rolling: false }; const [x, y] = spot(l, c.s); cur = null; now = null; MAIN.warp(x, y); car.z = spot(l, c.s)[2]; cur = c; const v = c.v; c.v = 0; roll(c, 0); c.v = v;
      for (let i = cars.length - 1; i >= 0; i--) if (cars[i] !== car && !cars[i].keep && Math.hypot(cars[i].x - x, cars[i].y - y) < 14) cars.splice(i, 1);
      Object.assign(env, { frozen: true, hour: scene.hour[0], forced: scene.rain ? "storm" : "clear", cloudy: scene.rain ? 1 : 0, rain: scene.rain ? 0.9 : 0, wet: scene.rain ? 1 : 0, trafficMul: 1 }); cut(c, 0); return c;
    },
    roll: () => new Promise(done => { cur.done = done; cur.rolling = true; if (cur.scene.real) { car.vx = Math.sin(car.a) * cur.v; car.vy = -Math.cos(car.a) * cur.v; } }),
    stop() { cur = now = null; env.cine = null; }, line, SHOTS, get shot() { return now; }, get cur() { return cur; },
    // a slow circle around a car that isn't going anywhere, for the traffic jam
    circle(t, r = 15, up = 7) { const a = t * 0.16, x = car.x + Math.cos(a) * r, y = car.y + Math.sin(a) * r; env.cine = { pos: [x, car.z + up, y], look: [car.x, car.z + 1, car.y], fov: 55 }; },
    // where it goes. every spot is meters on the map, x east and y south. shots are the kind, how many seconds, and which side to film from if it matters (-1 is the driver's side, 1 is the other one). behind, down and seat are the views you play in
    SCENES: [
      { name: "sunrise", say: "coming in over the river", go: [[1500, -430], [360, -410], [-300, -580]], fast: 27, hour: [6.7, 7.3], shots: [["crane", 8], ["side", 5], ["behind", 6], ["pass", 4]] },
      { name: "downtown", say: "before anybody's awake", go: [[60, -200], [90, 30], [330, 290], [520, 480]], fast: 14, hour: [9.5, 10.2], shots: [["pass", 5], ["down", 6], ["front", 5], ["seat", 6], ["drone", 5]] },
      { name: "mlk", say: "the nice road", go: [[-860, 60], [-820, 360], [-350, 860], [150, 1360]], fast: 20, hour: [16.4, 17.4], shots: [["drone", 5], ["behind", 6], ["wheel", 4], ["seat", 6], ["orbit", 6]] },
      { name: "i-10", say: "nobody uses a blinker", go: [[-1300, 1250], [-1330, 400], [-1330, -260], [-900, -520], [-300, -590]], fast: 30, hour: [18.7, 19.3], shots: [["drone", 6], ["front", 5], ["behind", 6], ["pass", 4], ["seat", 6]] },
      { name: "the refinery", say: "smells like money", go: [[1470, 2602], [1276, 2538], [763, 2390]], fast: 24, hour: [20.6, 21.2], shots: [["skyline", 7], ["behind", 6], ["side", 5, -1], ["seat", 5]] },
      { name: "by the mall", say: "open late", go: [[-2380, -1000], [-2200, -1240], [-1700, -1290], [-1420, -1500]], fast: 16, hour: [21.3, 21.8], shots: [["orbit", 6], ["seat", 6], ["pass", 5], ["down", 5], ["rise", 6]] },
      { name: "downtown again", say: "and of course it's raining", go: [[420, 900], [250, 680], [20, 390], [-25, -40]], fast: 13, hour: [22.4, 22.9], rain: 1, shots: [["pass", 5], ["behind", 6], ["front", 5], ["seat", 6], ["side", 4]] },
    ],
  };
})();
