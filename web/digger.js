// the excavators at the road work, the big one and the little one. they sit there as props (works.js puts them out) till you get in, then that same one's a car.
// it's on tracks: slow, turns in place, doesn't slide. the handbrake button swings the arm, and whatever the bucket finds goes for a ride.
// the body's a vehicle like any other (VEH in models.js). the arm is three pieces that bend, drawn on top of it every frame. x is right, y is up, z is minus at the front.
// no real makes, no badges. nobody ever put the windows back in the big one.
"use strict";
const DIGGER = (() => {
  const S = () => GAME.S, P = PART, { C, STEEL, CAT, beam, track, hood } = WORKS.TOOLS, TYPE = { wdigger: "digger", wmini: "minidigger" }, KINDS = [...Object.keys(TYPE), "digboom", "digstick", "digbuck"], PAINT = 0xeaa414, BURNT = 0x1d1a17;
  // at: where the arm's bolted on. s: how big the arm is. eye, seat and floor are where you sit
  const KIND = {
    digger: { at: [0.12, 1.2, -1.3], s: 1, eye: [-0.72, 2.42, -0.12], sit: 1.62, floor: 1.24, fast: 2.5 },
    minidigger: { at: [0, 0.62, -1], s: 0.56, eye: [0, 1.9, 0.3], sit: 1.1, floor: 0.64, fast: 3.1 },
  };
  const ELBOW = [1.95, -3.3], WRIST = [-2.1, -0.35], WIDE = 1.2;      // where one piece ends and the next one starts, [y, z]. WIDE is how far around it swings

  // ---------------------------------------------------------------- the shapes
  const ARM = {
    digboom(m) { m.box(0, -0.35, 0.05, 0.5, 0.6, 0.36, P.black); beam(m, [0, -0.05, 0.05], [0, 2.4, -1.4], 0.36, 0.46, P.paint, 0.34, 0.6); beam(m, [0, 2.4, -1.4], [0, ...ELBOW], 0.34, 0.6, P.paint, 0.3, 0.34); beam(m, [0, 0.1, -0.35], [0, 1.65, -1.45], 0.13, 0.13, P.chrome); beam(m, [0, 2.78, -1.55], [0, 2.32, -3.05], 0.12, 0.12, P.chrome); },
    digstick(m) { beam(m, [0, 0.38, 0.22], [0, ...WRIST], 0.26, 0.42, P.paint, 0.22, 0.24); beam(m, [0, 0.05, -0.2], [0, -1.35, -0.5], 0.1, 0.1, P.chrome); },
    digbuck(m) { m.loft([[-0.6, -0.4, -0.33], [-0.4, -0.75, 0], [0.15, -0.83, 0.1], [0.55, -0.5, -0.05]].map(([z, a, b]) => [[-0.47, a, z], [0.47, a, z], [0.47, b, z], [-0.47, b, z]]), STEEL); for (let i = 0; i < 4; i++) m.box(-0.36 + i * 0.24, -0.43, -0.68, 0.08, 0.08, 0.25, P.chrome); },
  };
  const chair = (m, x, y, z) => { m.box(x, y, z, 0.5, 0.36, 0.48, P.black); m.box(x, y + 0.36, z + 0.24, 0.48, 0.56, 0.1, P.black, 0.9); for (const k of [-0.27, 0.27]) { m.box(x + k, y, z - 0.34, 0.09, 0.52, 0.1, P.black); m.cyl(x + k, y + 0.62, z - 0.36, 0.022, 0.24, "y", STEEL, 6); } };
  const BODY = {
    digger(m) {
      for (const k of [-0.95, 0.95]) track(m, k, 3.6, 0.85, 0.52); m.box(0, 0.5, 0, 1.5, 0.35, 1.8, P.black); m.box(0, 0.95, 0.3, 2.5, 0.22, 3, P.black); hood(m, 0.55, 1.17, 0.4, 1.36, 0.95, 1.95, P.paint, 0.18); hood(m, 0.55, 2.1, 0.75, 0.9, 0.1, 1, P.black, 0.05); for (let i = 0; i < 4; i++) m.box(1.235, 1.45 + i * 0.12, 0.75, 0.02, 0.05, 0.8, P.black);
      // the big weight on the back, round so it clears what's behind it
      { const back = y => [...Array.from({ length: 7 }, (_, i) => { const u = i / 3 - 1; return [u * 1.23, y, 1.93 - u * u * 0.3]; }), [1.23, y, 1.38], [-1.23, y, 1.38]]; m.loft([back(1.12), back(1.2), back(1.9), back(2).map(([x, y, z]) => [x * 0.95, y, z - 0.06])], P.paint); } m.box(0, 1.35, 1.93, 0.9, 0.34, 0.03, P.black);
      for (const z of [-0.45, 0.4, 1.2]) m.box(1.13, 2.05, z, 0.03, 0.32, 0.03, P.black); m.box(1.13, 2.36, 0.375, 0.035, 0.035, 1.7, P.black); m.cyl(0.8, 2.3, 0.9, 0.05, 0.5, "y", P.black, 6);
      m.box(0.12, 0.75, -1.25, 0.6, 0.4, 0.3, P.black);
      // the cab. a floor, half walls, four posts and a roof
      const x = -0.72, z = -0.25, f = 1.17; m.box(x, f, z, 0.95, 0.07, 1.5, P.black); m.box(x, f, z - 0.73, 0.95, 0.34, 0.05, P.paint); m.box(x, f, z + 0.73, 0.95, 0.8, 0.05, P.paint); for (const k of [-1, 1]) { m.box(x + k * 0.455, f, z, 0.04, 0.3, 1.46, P.paint); for (const q of [-0.72, 0.71]) m.box(x + k * 0.455, f, z + q, 0.045, 1.6, 0.05, P.paint); }
      hood(m, x, 2.75, z, 1.04, 0.13, 1.6, P.paint, 0.08); for (const k of [-0.3, 0.3]) m.box(x + k, 2.88, z - 0.7, 0.2, 0.13, 0.07, P.head); chair(m, x, f + 0.06, z + 0.3);
      for (const k of [-0.9, 0.9]) m.box(k, 1.45, 1.76, 0.2, 0.12, 0.04, P.tail);
    },
    minidigger(m) {
      for (const k of [-0.56, 0.56]) track(m, k, 2, 0.46, 0.3); m.box(0, 0.24, 0, 0.9, 0.24, 1, P.black); for (const q of [[[0.03, -1.12], [0.2, -1.04], [0.2, -0.98], [0.03, -1.06]], [[0.2, -1.04], [0.4, -1.12], [0.4, -1.06], [0.2, -0.98]]]) m.loft([-0.7, 0.7].map(x => q.map(([y, z]) => [x, y, z])), P.paint); for (const k of [-0.32, 0.32]) m.box(k, 0.18, -0.76, 0.08, 0.1, 0.46, P.paint);      // the little blade up front
      m.box(0, 0.48, 0.05, 1.28, 0.14, 1.85, P.black); hood(m, 0, 0.62, 0.78, 1.28, 0.56, 0.44, P.paint, 0.13); m.box(0, 0.7, 1, 0.8, 0.3, 0.02, P.black); m.box(0, 0.42, -0.92, 0.36, 0.3, 0.24, P.black);
      for (const k of [-0.56, 0.56]) { m.box(k, 0.6, -0.42, 0.055, 1.72, 0.055, P.black); m.box(k, 1.1, 0.86, 0.055, 1.22, 0.055, P.black); m.box(k, 0.8, 1, 0.14, 0.1, 0.03, P.tail); } hood(m, 0, 2.27, 0.22, 1.28, 0.12, 1.5, P.paint, 0.08); for (const k of [-0.4, 0.4]) m.box(k, 2.16, -0.52, 0.16, 0.11, 0.06, P.head);
      chair(m, 0, 0.62, 0.42);
    },
  };
  // the parked one, all one piece, with the arm wherever it'd be if nobody was in it
  const stamp = (m, f, y, z, x, s) => { const i0 = m.p.length; f(m); for (let i = i0; i < m.p.length; i += 3) { m.p[i] = m.p[i] * s + x; m.p[i + 1] = m.p[i + 1] * s + y; m.p[i + 2] = m.p[i + 2] * s + z; } };
  const whole = t => m => { const { at: [x, y, z], s } = KIND[t]; BODY[t](m); stamp(m, ARM.digboom, y, z, x, s); stamp(m, ARM.digstick, y + ELBOW[0] * s, z + ELBOW[1] * s, x, s); stamp(m, ARM.digbuck, y + (ELBOW[0] + WRIST[0]) * s, z + (ELBOW[1] + WRIST[1]) * s, x, s); m.a = m.a.map(t => t === P.paint ? CAT : t); };      // nobody paints a prop, so the yellow's built in
  Object.assign(window.YARD_BUILD || {}, ARM, { wdigger: whole("digger"), wmini: whole("minidigger") });
  function geometry(type, hi) { const m = new CARS.Car(hi); m.half = VEH[type].wid / 2; m.piece("stay", () => BODY[type](m)); m.cuts = []; return m.done(); }

  // ---------------------------------------------------------------- getting in. the one that's sitting there turns into one you can drive
  const machine = e => TYPE[e.k] && e.o && !e.o.hit && (e.o.s || 1) === 1;
  function near(p) {
    let b = null, bd = 3; for (const e of BUMP.near(p.x, p.y, 3)) { if (!machine(e) || Math.abs((e.o.z || 0) - p.z) > 2) continue; const h = BUMP.round(p.x, p.y, 3, e); if (h && 3 - h[2] < bd) { bd = 3 - h[2]; b = e; } }
    if (!b) return null; const o = b.o; if (!o.ride) { o.ride = makeVehicle(TYPE[o.k], o.x, o.y, o.a, { lock: 0, z: groundAt(o.x, o.y, o.z || 0).z }); o.ride.prop = b; } return o.ride;
  }
  // it was a prop, now it's a car. works.js won't put that one back while it's still out
  function wake(v) { const e = v.prop, p = e.o; v.prop = null; if (p.it) p.it.out = v; BUMP.take(e); p.gone = 1; for (const c of WORLD.near(p.x, p.y, 5)) { const i = c.props.indexOf(p); if (i >= 0) c.props.splice(i, 1); if (c.bumps && c.bumps.includes(e)) c.bumps.splice(c.bumps.indexOf(e), 1); } cars.push(v); }
  const out = it => !!it.out && cars.includes(it.out);

  // ---------------------------------------------------------------- the arm
  const turn = ([y, z], a) => { const c = Math.cos(a), s = Math.sin(a); return [y * c - z * s, y * s + z * c]; };
  const arm = v => v.arm || (v.arm = { a: 0, w: 0, up: 0, in: 0, curl: 0, legs: 0, side: 1, was: false });
  // where the bucket is: how far out, and how high the elbow and the wrist are
  function reach(v) { const K = KIND[v.type], q = arm(v), e = turn(ELBOW, q.up), w = turn(WRIST, q.up + q.in); return { far: -(e[1] + w[1]) * K.s, elbow: K.at[1] + e[0] * K.s, wrist: K.at[1] + (e[0] + w[0]) * K.s }; }
  const root = v => { const [x, , z] = KIND[v.type].at, c = Math.cos(v.a), s = Math.sin(v.a); return [v.x + x * c - z * s, v.y + x * s + z * c]; };
  // the two boxes that hit things: the bucket down low, and the long part up high for poles and buses
  function boxes(v) {
    const K = KIND[v.type], r = reach(v), [px, py] = root(v), a = v.a + arm(v).a, fx = Math.sin(a), fy = -Math.cos(a), c = Math.cos(a), s = Math.sin(a), z = v.z || 0, box = (d, hw, hl, z0, z1) => ({ x: px + fx * d, y: py + fy * d, c, s, hw, hl, z0: z + z0, z1: z + z1 });
    return [box(r.far + 0.05 * K.s, 0.5 * K.s, 0.66 * K.s, Math.max(0.05, r.wrist - 0.85 * K.s), r.wrist + 0.9 * K.s), box(r.far / 2 + 0.3, 0.2 * K.s, r.far / 2 - 0.3, r.wrist + 0.9 * K.s, r.elbow + 0.7 * K.s)];
  }
  // how fast the arm's moving at some spot, with the tracks and the swing added up
  function speed(v, x, y) { const [px, py] = root(v), w = arm(v).w; return [v.vx - v.av * (y - v.y) - w * (y - py), v.vy + v.av * (x - v.x) + w * (x - px)]; }
  const stuck = l => l.some(b => BUMP.corners(b).some(([x, y]) => b.z0 < 3.5 && BUMP.house(x, y)) || BUMP.near(b.x, b.y, b.hl + 0.5).some(e => e.solid && e.z1 > b.z0 && e.z0 < b.z1 && BUMP.over(b, e)));

  function swat(v, dt) {
    const now = performance.now(), l = boxes(v); for (const b of l) {
      const R = Math.hypot(b.hw, b.hl);
      for (const e of BUMP.near(b.x, b.y, R)) {
        if (e.solid || e.z1 < b.z0 + 0.05 || e.z0 > b.z1) continue; const h = BUMP.over(b, e); if (!h) continue; const [vx, vy] = speed(v, h[3], h[4]), sp = Math.hypot(vx, vy); if (sp < (e.soft ? 0.6 : Math.min(2.2, e.hard * 0.4))) continue;
        GAME.smash(e, vx * 1.15, vy * 1.15); if (e.soft) continue; GAME.fire("broke", e.k); if (e.keep > 0.94) SFX.slap(h[3], h[4], sp); else { SFX.crash(h[3], h[4], 3 + sp * 0.5); shake = Math.max(shake, Math.min(8, sp * 0.6)); arm(v).w *= Math.max(0.6, e.keep); }
      }
      for (const o of NPC.near(b.x, b.y, R + 6)) {
        if (o === v || o === GAME.player || o.hidden || o.gone || (o.z || 0) > b.z1 || (o.z || 0) + (o.isPed ? 1.7 : o.ht) < b.z0) continue;
        if (o.isPed) { if (o.down || !(o.whack < now || !o.whack) || !BUMP.round(o.x, o.y, 0.3, b)) continue; const [vx, vy] = speed(v, o.x, o.y), sp = Math.hypot(vx, vy); if (sp < 2.2) continue; o.whack = now + 400; GAME.hurt(o, sp * 5.2, vx, vy, GAME.player); SFX.thud(o.x, o.y); if (!o.down) { o.x += vx * 0.09; o.y += vy * 0.09; } continue; }
        const h = BUMP.over(b, BUMP.carBox(o)); if (!h) continue; const [nx, ny, pen, cx, cy] = h, [vx, vy] = speed(v, cx, cy), rel = (vx - o.vx) * nx + (vy - o.vy) * ny, K = KIND[v.type].s; if (rel < 0.3 && pen < 0.05) continue;
        if (o.away) { if (rel > 1 && NET.fresh(o, rel)) NET.hit(o, nx * rel * 0.8, ny * rel * 0.8, clamp(((cx - o.x) * ny - (cy - o.y) * nx) * rel * 0.09, -2.4, 2.4), rel, cx - o.x, cy - o.y); continue; }
        // the machine doesn't budge. whatever it is, it goes. a heavy one goes less
        const k = clamp(1.7 * (0.5 + K) / Math.max(0.8, o.spec.mass), 0.25, 1.35); GAME.loosen(o); if (o.parked) o.parked = null; o.x += nx * Math.min(pen, 9 * dt); o.y += ny * Math.min(pen, 9 * dt); if (rel <= 0.3) continue;
        o.vx += nx * rel * k; o.vy += ny * rel * k; o.av += clamp(((cx - o.x) * ny - (cy - o.y) * nx) * rel * 0.12 * k, -3, 3); o.slick = Math.max(o.slick || 0, 0.8); o.idle = 0; if (rel > 4) o.knock = 0.4;
        if (rel > 2.5) { GAME.sparks(cx, cy, b.z0 + 0.6, Math.min(16, rel * 1.5)); SFX.crash(cx, cy, rel); GAME.hurtCar(o, rel * 1.8, GAME.player, cx, cy); shake = Math.max(shake, Math.min(10, rel * 0.7)); GAME.fire("crash", rel); if (o.driver) GAME.crime(o.cop ? 0.3 : 0.12); arm(v).w *= 0.8; }
      }
    }
  }

  const to = (x, y, d) => x + clamp(y - x, -d, d);
  function step(dt) {
    for (const v of cars) {
      const K = KIND[v.type]; if (!K || v.dead) continue; const mine = v === car, q = arm(v), hit = mine && !S().dead && !S().busted && (keys.hb || pad.hb || touch.hb);
      // a tap is one big swipe, there and back. holding it keeps going. it starts toward whichever way you're steering
      if (hit && !q.was) { q.legs = 2; q.side = Math.abs(S().st || 0) > 0.2 ? -Math.sign(S().st) : -q.side; SFX.whine(v.x, v.y); } else if (hit && q.legs < 1) { q.legs = 1; SFX.whine(v.x, v.y); } q.was = hit;
      const busy = q.legs > 0, goal = busy ? q.side * WIDE : 0; q.w = to(q.w, clamp((goal - q.a) * (busy ? 9 : 4), -K.fast, K.fast) * (busy ? 1 : 0.5), dt * 16); q.a += q.w * dt; if (busy && Math.abs(q.a - goal) < 0.12) { q.legs--; q.side = -q.side; }
      // carried up and tucked in to drive, down and out to work, on the ground when it's parked
      const up = busy ? 0.02 : mine ? 0.1 : 0, tuck = busy ? 0.1 : mine ? -0.42 : 0, curl = busy ? -0.25 : mine ? -0.5 : 0; q.up = to(q.up, up, dt * 0.9); q.in = to(q.in, tuck, dt * 2); q.curl = to(q.curl, curl, dt * 2.2); if (!mine) { q.last = null; continue; }
      // walls and bridge legs are the only thing that stops it. try it without moving the arm, then without moving the tracks, then neither
      const P0 = q.last, now = [[v.x, v.y, v.a], [q.a, q.up, q.in, q.curl]], set = (p, r) => { [v.x, v.y, v.a] = p; [q.a, q.up, q.in, q.curl] = r; }, bad = () => stuck(boxes(v)); let ok = !bad();
      if (!ok && P0) { set(now[0], P0[1]); const armed = !bad(); if (!armed) { set(P0[0], now[1]); if (bad()) set(...P0); v.vx = v.vy = v.av = 0; } if (q.a === P0[1][0]) { if (Math.abs(q.w) > 0.8) SFX.crash(v.x, v.y, 3); q.w *= -0.35; if (q.legs > 0) { q.legs--; q.side = -q.side; } } ok = true; } if (ok) q.last = [[v.x, v.y, v.a], [q.a, q.up, q.in, q.curl]]; swat(v, dt);
      if ((v.speedF || 0) < -0.6 && (q.beep = (q.beep || 0) - dt) < 0) { q.beep = 0.9; SFX.beep(v.x, v.y); }
    }
  }
  hooks.step.push(step);
  let told = false; hooks.ready.push(() => GAME.on.enter.push(v => { if (!KIND[v.type] || told) return; told = true; HUD.toast(pad.on ? "hold a to swing the arm" : touch.on ? "hold swing to swing the arm" : "hold space to swing the arm", 5); }));

  // ---------------------------------------------------------------- drawing it, and your own eyes
  const E = new THREE.Euler(0, 0, 0, "YXZ"), Q = new THREE.Quaternion(), A = new THREE.Vector3(), B = new THREE.Vector3(1, 1, 1), M = new THREE.Matrix4(), N = new THREE.Matrix4(), list = [];
  const body = v => { E.set((v.pitch || 0) + (v.nose || 0), -v.a, (v.roll || 0) + (v.tip || 0)); Q.setFromEuler(E); return M.compose(A.set(v.x, (v.z || 0) + (v.bob || 0) + (v.lift ?? 0.118) - (v.sinking || 0) * 1.1 - (v.squash || 0), v.y), Q, B.set(1, 1, 1)); };
  const joint = (x, y, z, pitch, yaw = 0, s = 1) => { E.set(pitch, yaw, 0); return N.compose(A.set(x, y, z), Q.setFromEuler(E), B.set(s, s, s)); };
  function show(x, y, R) {
    list.length = 0; for (const v of cars) {
      const K = KIND[v.type]; if (!K || Math.abs(v.x - x) > R || Math.abs(v.y - y) > R) continue; const q = arm(v), l = v.bits || (v.bits = ["digboom", "digstick", "digbuck"].map(k => ({ k, col: PAINT, M: new THREE.Matrix4() }))), col = v.dead ? BURNT : PAINT;
      body(v).multiply(joint(...K.at, q.up, -q.a, K.s)); l[0].M.copy(M); M.multiply(joint(0, ...ELBOW, q.in)); l[1].M.copy(M); M.multiply(joint(0, ...WRIST, q.curl)); l[2].M.copy(M); for (const p of l) { p.col = col; list.push(p); }
    } return list;
  }
  const rides = v => env.camMode === 4 && !!v && !v.isPed && !!KIND[v.type] && !v.dead && !env.cine;
  function eye(v, o, dir) { const e = KIND[v.type].eye; body(v); o.set(e[0] + look.mx * 0.3, e[1] + look.my * 0.1, e[2] - 0.08).applyMatrix4(M); E.set((v.pitch || 0) + (v.nose || 0), -v.a, (v.roll || 0) + (v.tip || 0)); Q.setFromEuler(E); const y = angDiff(camYaw, v.a), p = clamp(-0.16 - look.p * 0.9, -1.2, 0.6), c = Math.cos(p); return dir.set(Math.sin(y) * c, Math.sin(p), -Math.cos(y) * c).applyQuaternion(Q); }
  const eP = new THREE.Vector3(), eD = new THREE.Vector3();
  function seat(camera, v, sx, sy) { eye(v, eP, eD); camera.position.copy(eP); camera.position.y += sy * 0.02; camera.near = 0.14; camera.far = 2600; camera.up.set(0, 1, 0); camera.lookAt(eD.add(camera.position)); }
  // where whoever's driving goes, in the shape seats.js wants it. hands on the levers
  function fit(type) { const K = KIND[type], [x, y, z] = K.eye; return { E: [x, y, z], sit: K.sit, hub: [x, K.sit + 0.24, z - 0.36], wr: 0.28, up: [0, 1, 0], ax: [0, 0, 1], pan: K.floor, fl: K.floor, toe: -99, zL: z - 0.62, HW: 1.3, over: () => K.eye[1] + 0.3, box: { value: new THREE.Vector4() }, under: { value: new THREE.Vector2() } }; }
  return { KINDS, KIND, geometry, near, wake, out, show, rides, eye, seat, fit, boxes, arm, get on() { return !!KIND[car.type]; } };
})();
