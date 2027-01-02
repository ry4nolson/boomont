// sara's disco ball purse. mirrors all over, a gold band with a clasp, and a chain strap. she carries it, it swings, it throws light around after
// dark, and it's what she hits people with. whoever's in OWN has one, played or standing around
"use strict";
const PURSE = (() => {
  const OWN = { sara: 1 }, R = 0.17, STRAP = 0.36, REACH = 0.95, GOLD = [0.62, 0.36, 0.06];
  const HIT = { name: "purse", dmg: 30, rate: 0.5, range: 2.6, ammo: Infinity };      // what a swing does, instead of fists
  const M = new THREE.Matrix4(), H = new THREE.Matrix4(), V = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), balls = [];
  let ball, strap;
  const on = (r, a, e) => [Math.cos(e) * Math.sin(a) * r, Math.sin(e) * r, Math.cos(e) * Math.cos(a) * r];
  // every mirror is its own flat square, tipped a hair off so they don't all catch the light at once
  function mirrors(m) {
    const rows = 13, out = [0, 0, 0]; let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647 - 0.5;
    for (let i = 0; i < rows; i++) {
      const e0 = (i / rows - 0.5) * Math.PI, e1 = ((i + 1) / rows - 0.5) * Math.PI, n = Math.max(5, Math.round(26 * Math.cos((e0 + e1) / 2)));
      for (let j = 0; j < n; j++) { const a0 = j / n * TAU, a1 = (j + 0.93) / n * TAU, e2 = lerp(e0, e1, 0.93), k = () => R * (1 + rnd() * 0.035); m.quad(on(k(), a0, e0), on(k(), a1, e0), on(k(), a1, e2), on(k(), a0, e2), PART.chrome, out); }
    }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 12; j++) { const e0 = (i / 8 - 0.5) * Math.PI, e1 = ((i + 1) / 8 - 0.5) * Math.PI, a0 = j / 12 * TAU, a1 = (j + 1) / 12 * TAU, r = R * 0.955; m.quad(on(r, a0, e0), on(r, a1, e0), on(r, a1, e1), on(r, a0, e1), PART.black, out); }      // the dark between them
    // the band it opens at, the clasp, and the two rings the chain's on
    for (let j = 0; j < 28; j++) { const a0 = j / 28 * TAU, a1 = (j + 1) / 28 * TAU, r = R * 1.045, h = 0.011, p = (a, y) => [Math.sin(a) * r, y, Math.cos(a) * r]; m.quad(p(a0, -h), p(a1, -h), p(a1, h), p(a0, h), PART.paint, out); }
    m.box(0, -0.03, R * 1.05, 0.05, 0.06, 0.022, PART.paint, 0.8); m.cyl(0, 0.001, R * 1.05 + 0.014, 0.012, 0.014, "z", PART.chrome, 8);
    for (const k of [-1, 1]) m.cyl(k * R * 1.05, 0.01, 0, 0.022, 0.014, "z", PART.paint, 10);
  }
  // from the rings up to her hand, one meter tall so it stretches to fit. every other link's turned sideways
  function links(m) { for (const k of [-1, 1]) for (let i = 0; i < 11; i++) { const y = i / 11, x = k * R * 1.05 * (1 - y), w = i & 1; m.box(x, y - 0.01, 0, w ? 0.009 : 0.024, 0.11, w ? 0.024 : 0.009, PART.paint, 1); } }
  function init(inst) {
    const mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.3 }), { veh: 1, inst: 1, held: 1 }), at = [["iCol", 3], ["iSt", 4]], b = new Mesh3(), l = new Mesh3(); mirrors(b); links(l); ball = inst(b.geometry(), mat, 6, at); strap = inst(l.geometry(), mat, 6, at);
  }
  const has = name => !!OWN[name], mine = () => has(SAVE.me) && car === player;
  const row = (m, i) => { m.setMatrixAt(i, M); m.A.iCol.setXYZ(i, ...GOLD); m.A.iSt.setXYZW(i, 0, 0, 0, 0); };
  // her model has real fingers. they close on whatever she's holding, and hang a little loose the rest of the time
  function grip(p, q) { for (const [b, k, on] of [[10, 1, p.gun], [15, -1, 1]]) { const h = -k * (on ? 1.25 : 0.35) / 2, s = Math.sin(h), c = Math.cos(h), i = b * 4, [x, y, z, w] = q.subarray(i, i + 4); q[i] = x * c + y * s; q[i + 1] = y * c - x * s; q[i + 2] = z * c + w * s; q[i + 3] = w * c - z * s; } }
  // body: where they stand. buf and o: their bones, and where their row starts. it hangs off the hand like a weight on a string, so it swings when she walks
  function put(p, P, body, buf, o) {
    if (!ball || ball.count >= ball.max) return; const h = p.gun || p.prop === "comb" ? 9 : 14, J = P.J, tip = h === 9 ? 10 : 15, q = o + h * 12; H.set(buf[q], buf[q + 1], buf[q + 2], buf[q + 3], buf[q + 4], buf[q + 5], buf[q + 6], buf[q + 7], buf[q + 8], buf[q + 9], buf[q + 10], buf[q + 11], 0, 0, 0, 1);
    X.set(lerp(J[h * 3], J[tip * 3], 0.75), lerp(J[h * 3 + 1], J[tip * 3 + 1], 0.75), lerp(J[h * 3 + 2], J[tip * 3 + 2], 0.75)).applyMatrix4(H).applyMatrix4(body);      // in her fingers
    const now = U.uT.value, floor = (p.z || 0) + R * 1.05 + 0.08, swing = !p.down && p.pose >= 3 ? p.pose - 3 : -1; let b = p.purse; if (!b || now - b.t > 0.5 || Math.hypot(b.x - X.x, b.y - X.z) > 4) b = p.purse = { x: X.x, y: X.z, z: X.y - STRAP, vx: 0, vy: 0, vz: 0, len: STRAP, spin: 0, t: now };
    const dt = clamp(now - b.t, 0, 0.05), n = Math.max(1, Math.ceil(dt / 0.012)), s = dt / n; b.t = now; b.spin += dt * (0.5 + (swing >= 0 ? 9 : 0)); const want = swing >= 0 ? lerp(STRAP, REACH, Math.sin(Math.min(1, swing * 1.15) * Math.PI)) : STRAP; b.len += (want - b.len) * Math.min(1, dt * 22);
    for (let i = 0; i < n && s > 0; i++) {
      if (swing >= 0) { const e = swing * swing * (3 - 2 * swing), a = p.a + lerp(1.9, -1.5, e), k = Math.min(1, s * 26), tx = X.x + Math.sin(a) * b.len, ty = X.z - Math.cos(a) * b.len, tz = X.y + Math.sin(e * Math.PI) * 0.25; b.vx = (tx - b.x) * k / s; b.vy = (ty - b.y) * k / s; b.vz = (tz - b.z) * k / s; }      // around she goes
      else { b.vz -= 9.8 * s; const f = 1 - 1.6 * s; b.vx *= f; b.vy *= f; b.vz *= f; }
      const ox = b.x, oy = b.y, oz = b.z; b.x += b.vx * s; b.y += b.vy * s; b.z += b.vz * s; const dx = b.x - X.x, dy = b.y - X.z, dz = b.z - X.y, d = Math.hypot(dx, dy, dz) || 1; if (d > b.len) { const k = b.len / d; b.x = X.x + dx * k; b.y = X.z + dy * k; b.z = X.y + dz * k; }
      if (b.z < floor) { b.z = floor; } const g = body.elements, lx = b.x - g[12], ly = b.y - g[14], l = Math.hypot(lx, ly), r = 0.36; if (!p.down && l < r && l > 0.01) { b.x = g[12] + lx / l * r; b.y = g[14] + ly / l * r; }      // not through her leg
      b.vx = (b.x - ox) / s; b.vy = (b.y - oy) / s; b.vz = (b.z - oz) / s; const v = Math.hypot(b.vx, b.vy, b.vz); if (v > 14) { b.vx *= 14 / v; b.vy *= 14 / v; b.vz *= 14 / v; }
    }
    Y.set(X.x - b.x, X.y - b.z, X.z - b.y); const L = Y.length() || 0.01; Y.divideScalar(L); V.set(Math.sin(b.spin), 0, Math.cos(b.spin)); X.crossVectors(Y, V); if (X.lengthSq() < 1e-4) X.set(1, 0, 0); X.normalize(); Z.crossVectors(X, Y); const i = ball.count++; strap.count++;
    M.makeBasis(X, Y, Z).setPosition(b.x, b.z, b.y); row(ball, i); M.scale(V.set(1, L, 1)); row(strap, i); balls.push({ x: b.x, y: b.y, z: b.z, g: p.z || 0, spin: b.spin });
  }
  // the spots it throws. little ones going around on the ground, and a few mirrors that flash as they turn past you
  const SPOTS_ = []; for (let i = 0; i < 26; i++) { const g = i * 2.39996; SPOTS_.push({ a: g, d: 1 + 5.5 * Math.sqrt((i + 0.5) / 26), c: [[1, 0.95, 0.85], [1, 0.45, 0.75], [0.5, 0.85, 1], [0.8, 0.6, 1]][i & 3] }); }
  hooks.frame.push((dt, night, inLM) => {
    for (const b of balls) {
      if (night > 0.02 && inLM(b.x, b.y, 7)) for (const s of SPOTS_) { const a = s.a + b.spin * 0.8 + U.uT.value * 0.25, k = night * 7 * (1 - s.d / 9); R3.light(b.x + Math.sin(a) * s.d, b.y - Math.cos(a) * s.d, 0.34 + s.d * 0.05, s.c[0] * k, s.c[1] * k, s.c[2] * k, 0, b.z); }
      for (let i = 0; i < 5; i++) { const w = Math.sin(U.uT.value * (2.1 + i * 0.7) + b.spin * 3 + i * 1.9), k = Math.max(0, w - 0.75) * 4 * (0.35 + night * 0.65); if (k < 0.05) continue; const q = on(R * 1.03, i * 1.3 + b.spin, 0.9 - i * 0.28); R3.glow(b.x + q[0], b.y + q[2], b.z + q[1], 0.16, 3 * k, 2.8 * k, 2.6 * k); }
    }
    balls.length = 0;
  });
  // ---------------------------------------------------------------- her lawn chair, in the parking lot at HELL, and the purses that didn't make the cut today
  const CHAIR = { x: -2442.5, y: -639.5, a: Math.PI / 2 }, out = (u, v) => { const s = Math.sin(CHAIR.a), c = Math.cos(CHAIR.a); return [CHAIR.x + u * c - v * s, CHAIR.y + u * s + v * c]; };      // out: u to the chair's side, v behind it. she used to be around back, in the grass, where nobody ever found her
  function raise(c, { loose, box }) {
    const { x, y } = CHAIR; if (c.i !== Math.floor(x / 250) || c.j !== Math.floor(y / 250)) return; const st = [0.6, 0.62, 0.64], gn = [0.2, 0.52, 0.36], wt = [0.92, 0.92, 0.88], gold = [0.75, 0.5, 0.12];
    const A = CHAIR.a, put = (u, z, v, w, h, l, col) => { const q = out(u, v); box(q[0], z, q[1], w, h, l, A, "kit", col); };
    loose("lawnchair", ...out(0, 0.08), A, 0.34, 0.36, 0.95, () => {
      for (const e of [-0.31, 0.31]) { for (const [v, h] of [[-0.24, 0.62], [0.3, 0.5]]) put(e, 0, v, 0.03, h, 0.03, st); put(e, 0.62, 0.02, 0.055, 0.03, 0.56, wt); put(e, 0.02, 0.03, 0.03, 0.03, 0.56, st); for (let i = 0; i < 7; i++) put(e, 0.38 + i * 0.09, 0.24 + i * 0.028, 0.03, 0.1, 0.035, st); }
      for (let i = 0; i < 6; i++) put(0, 0.375, -0.23 + i * 0.09, 0.6, 0.012, 0.075, i & 1 ? wt : gn); for (let i = 0; i < 6; i++) put(0, 0.47 + i * 0.088, 0.262 + i * 0.028, 0.6, 0.072, 0.012, i & 1 ? wt : gn);
    }, { keep: 0.7, hard: 0.8, col: gn });
    // a pink one, a gold one and one that used to be an alligator
    for (const [i, dx, dy, b, w, h, l, col] of [[0, -0.74, 0.12, 0.3, 0.36, 0.25, 0.14, [0.92, 0.2, 0.5]], [1, -1.08, -0.12, -0.4, 0.28, 0.2, 0.12, [0.85, 0.62, 0.2]], [2, -0.95, 0.42, 0.1, 0.42, 0.29, 0.17, [0.1, 0.3, 0.14]]]) {
      const [X, Y] = out(dx, dy), a = A + b, s = Math.sin(a), k = Math.cos(a), at = (u, v) => [X + u * k - v * s, Y + u * s + v * k]; loose("bag" + i, X, Y, a, w / 2, l / 2, h + 0.14, () => {
        box(X, 0, Y, w, h * 0.7, l, a, "kit", col); box(X, h * 0.7, Y, w * 0.94, h * 0.3, l * 0.8, a, "kit", col.map(q => q * 0.8)); const f = at(0, -l / 2 - 0.006); box(f[0], h * 0.52, f[1], 0.055, 0.045, 0.014, a, "kit", gold);
        for (const e of [-1, 1]) { const q = at(e * w * 0.3, 0); box(q[0], h, q[1], 0.016, 0.13, 0.016, a, "kit", gold); } box(X, h + 0.12, Y, w * 0.6, 0.016, 0.016, a, "kit", gold);
        if (i === 2) for (let n = -3; n < 4; n++) { const q = at(n * 0.055, 0); box(q[0], h, q[1], 0.03, 0.022, 0.05, a, "kit", [0.06, 0.2, 0.09]); }
      }, { keep: 0.9, hard: 0.3, col });
    }
  }
  // still there? if somebody ran it over she stands
  const chair = () => WORLD.near(CHAIR.x, CHAIR.y, 4).some(c => (c.things || []).some(t => t.k === "lawnchair" && !t.hit));
  // leaned back in it, one arm on the chair, the purse hanging off the other. she turns her head to look at you and that's all you get
  function lounge(p, a, setQ, aim, { P, h }) {
    const t = U.uT.value, br = Math.sin(t * 1.4) * 0.01, k0 = P.J[1] / FOLK.data.hips; p.gaze = (p.gaze || 0) + ((p.eye || Math.sin(t * 0.23) * Math.sin(t * 0.61) * 0.5) - (p.gaze || 0)) * 0.06; h[0] = 0; h[1] = (0.47 / 1.08 - P.J[1]) / k0; h[2] = -0.13 / k0;
    for (const [b, x] of [[0, -0.1], [1, -0.12], [2, -0.13 + br], [3, -0.12 + br], [4, -0.03], [5, 0.02]]) setQ(b, x, b === 5 ? Math.tan(-p.gaze / 2) : b === 4 ? Math.tan(-p.gaze / 5) : 0, 0, 1);
    for (const [s, l, k] of [[6, 16, 1], [11, 20, -1]]) {
      const r = k < 0; aim(s + 1, k, 1, r ? [1, -0.62, 0.05] : [0.42, -0.85, 0.12]); aim(s + 2, k, 1, r ? [0.7, -0.6, 0.45] : [0.02, -0.12, 1]); aim(s + 3, k, 1, r ? [0.1, -0.8, 0.5] : [0, -0.25, 1]); aim(s + 4, k, 1, r ? [0, -1, 0.2] : [0, -0.6, 0.9]);
      aim(l, k, 0, [r ? 0.12 : 0.16, 0.02, 1]); aim(l + 1, k, 0, [0.03, -1, r ? 0.5 : 0.2]); for (const e of [2, 3]) setQ(l + e, r ? -0.14 : 0, k * 0.1, 0, 1);
    }
  }
  return { OWN, HIT, CHAIR, raise, chair, lounge, grip, init, put, has, mine, clear() { if (ball) ball.count = strap.count = 0; }, done(f) { if (ball) { f(ball); f(strap); } } };
})();
