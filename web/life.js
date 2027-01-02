// the little things that move on their own: birds, falling leaves, sprinklers, bugs in the street lights, steam off the
// roofs. none of it matters to the game, so all of it can be thrown away and made up again wherever you go
"use strict";
const LIFE = (() => {
  const MAX = 150, birds = []; let mesh = null, iF = null, iC = null, clock = 0, flockT = 0, highT = 6, lastX = 1e9, lastY = 1e9;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, "YXZ"), V = new THREE.Vector3(), S = new THREE.Vector3(), rnd = (a, b) => a + Math.random() * (b - a);

  // ---------------------------------------------------------------- birds
  function make() {
    // facing -z. [z, how high, how wide, how tall], beak to rump. bit says what it is: 0 feathers, 1 beak, 2 eye, 3 leg, and up to 1 more for how dark that feather is
    const p = [], w = [], n = [], bits = [], tri = (a, b, c, k, bit, N) => [a, b, c].forEach((q, i) => { p.push(...q); w.push(k); n.push(...N[i]); bits.push(bit[i] ?? bit); }), quad = (a, b, c, d, k, bit, N = [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]], B = [bit, bit, bit, bit]) => { tri(a, b, c, k, [B[0], B[1], B[2]], [N[0], N[1], N[2]]); tri(a, c, d, k, [B[0], B[2], B[3]], [N[0], N[2], N[3]]); };
    const body = [[-0.29, 0.082, 0.001, 0.001, 1], [-0.23, 0.093, 0.012, 0.014, 1], [-0.226, 0.095, 0.02, 0.022], [-0.188, 0.099, 0.033, 0.035], [-0.135, 0.07, 0.036, 0.042], [-0.08, 0.045, 0.052, 0.052], [0.02, 0.037, 0.052, 0.048], [0.15, 0.05, 0.016, 0.014]], m_ = 6, at = ([z, y, a, b], i) => { const q = (i + 0.5) / m_ * Math.PI * 2; return [[Math.cos(q) * a, y + Math.sin(q) * b, z], [Math.cos(q), Math.sin(q), 0]]; };
    for (let i = 0; i + 1 < body.length; i++) for (let k = 0; k < m_; k++) { const [a, A] = at(body[i], k), [b, B] = at(body[i], k + 1), [c, C] = at(body[i + 1], k + 1), [d, D] = at(body[i + 1], k); quad(a, b, c, d, 0, body[i + 1][4] || 0, [A, B, C, D]); }
    for (const k of [-1, 1]) {
      quad([0, 0.056, 0.09], [k * 0.022, 0.05, 0.1], [k * 0.052, 0.05, 0.33], [0, 0.062, 0.345], 0, 0, undefined, [0, 0.1, 0.5, 0.4]);      // tail
      { const e = [k * 0.0305, 0.106, -0.208]; for (let i = 0; i < 4; i++) { const q = j => [e[0], e[1] + Math.cos(j / 4 * 6.283) * 0.0064, e[2] + Math.sin(j / 4 * 6.283) * 0.0064]; tri([e[0] + k * 0.003, e[1], e[2]], q(i), q(i + 1), 0, 2, [[k, 0.3, 0], [k, 0.3, 0], [k, 0.3, 0]]); } }
      // a wing in three pieces, longer feathers toward the end
      const W = [[0.03, -0.075, 0.075, 0], [0.14, -0.105, 0.075, 0.1], [0.27, -0.085, 0.07, 0.35], [0.36, -0.03, 0.075, 0.65], [0.42, 0.045, 0.06, 0.85]]; for (let i = 0; i + 1 < W.length; i++) { const [x0, a0, b0, d0] = W[i], [x1, a1, b1, d1] = W[i + 1]; quad([k * x0, 0.03, a0], [k * x1, 0.03, a1], [k * x1, 0.03, b1], [k * x0, 0.03, b0], k, 0, undefined, [d0 * 0.4, d1 * 0.4, d1, Math.max(d0, 0.3)]); }
      for (const [a, b, r] of [[[k * 0.02, 0.01, -0.005], [k * 0.022, -0.112, -0.012], 0.0042], [[k * 0.022, -0.112, 0.012], [k * 0.022, -0.115, -0.05], 0.0045], [[k * 0.022, -0.112, -0.012], [k * 0.038, -0.115, -0.044], 0.0035], [[k * 0.022, -0.112, -0.012], [k * 0.008, -0.115, -0.044], 0.0035]]) { quad([a[0] - r, a[1], a[2]], [a[0] + r, a[1], a[2]], [b[0] + r, b[1], b[2]], [b[0] - r, b[1], b[2]], 2, 3); if (b[1] - a[1] < -0.05) quad([a[0], a[1], a[2] - r], [a[0], a[1], a[2] + r], [b[0], b[1], b[2] + r], [b[0], b[1], b[2] - r], 2, 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); g.setAttribute("wing", new THREE.Float32BufferAttribute(w, 1)); g.setAttribute("bit", new THREE.Float32BufferAttribute(bits, 1));
    iF = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2); iC = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); iF.setUsage(THREE.DynamicDrawUsage); g.setAttribute("iF", iF); g.setAttribute("iC", iC);
    // iF is how far the wing is up, and how far it's open. folded wings lay down the sides, and the legs tuck up when it flies
    const FLAP = "attribute float wing, bit; attribute vec2 iF; attribute vec3 iC; varying vec3 vC; varying float vBit;\n", POSE = "vC = iC; vBit = bit; if (iC.r > .5 && abs(wing) < .5) { float u = smoothstep(-.04, -.17, position.z) * (1. - .6 * iF.y); transformed = vec3(transformed.x * (1. - .42 * u), mix(transformed.y, .085 + (transformed.y - .085) * .6, u) + u * .13, transformed.z + u * .055); } if (abs(wing) > 1.5) transformed = mix(transformed, vec3(transformed.x, .02, .06), iF.y); else if (abs(wing) > .5) { float o = iF.y, x = abs(position.x), t = x / .42, c = clamp((position.z + .105) / .18, 0., 1.); vec3 shut = vec3(sign(wing) * (.036 + .024 * sin(min(1., c * 1.3 + .25) * 1.57) - t * t * .034), .092 - c * .056 - t * .02 + t * c * .03, -.1 + x * .72 + c * .03); transformed = mix(shut, vec3(sign(wing) * x * cos(iF.x), .03 + x * sin(iF.x), position.z), o); }", TURN = "if (abs(wing) > .5 && abs(wing) < 1.5) objectNormal = normalize(mix(vec3(sign(wing) * .9, .45, 0.), vec3(-sign(wing) * sin(iF.x), cos(iF.x), 0.), iF.y));";
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = sh => { sh.vertexShader = FLAP + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n" + POSE).replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n" + TURN); sh.fragmentShader = "varying vec3 vC; varying float vBit;\n" + sh.fragmentShader.replace("#include <color_fragment>", "float egret = step(.5, vC.r); diffuseColor.rgb = vBit > 2.5 ? mix(vec3(.1, .07, .06), vec3(.03), egret) : vBit > 1.5 ? vec3(.75, .55, .08) : vBit > .99 ? mix(vec3(.05), vec3(.8, .45, .04), egret) : vC * (1. - .45 * vBit * (1. - .7 * egret)) + (1. - egret) * vec3(.0, .006, .028) * (1. - vBit);").replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0", "1.0")); };
    const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.onBeforeCompile = sh => { sh.vertexShader = FLAP + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n" + POSE); };
    mesh = new THREE.InstancedMesh(g, m, MAX); mesh.customDepthMaterial = d; mesh.castShadow = true; mesh.frustumCulled = false; mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); R3.scene.add(mesh);
  }
  const KIND = [{ c: [0.045, 0.045, 0.06], s: 0.95, n: [5, 12] }, { c: [0.2, 0.21, 0.24], s: 1.3, n: [5, 14] }, { c: [0.85, 0.85, 0.82], s: 1.75, n: [2, 4] }]; for (const k of KIND) k.up = k.s * 0.115 + 0.02;      // grackles, pigeons, cattle egrets
  const clearSpot = (x, y) => !buildingAt(x, y) && !inWater(x, y);
  function flock(first) {
    const a = Math.random() * 7, r = first ? rnd(14, 60) : rnd(50, 85), x = camX + Math.cos(a) * r, y = camY + Math.sin(a) * r; if (!clearSpot(x, y) || !WORLD.clearOfRoads(x, y, 1.5)) return;
    const paved = WORLD.urbanAt(x, y) > 0.5, k = KIND[paved ? (Math.random() < 0.5 ? 0 : 1) : Math.random() < 0.7 ? 0 : 2], n = Math.round(rnd(...k.n)), id = Math.random();
    for (let i = 0; i < n && birds.length < MAX; i++) { const q = Math.random() * 7, d = Math.sqrt(Math.random()) * (2 + n * 0.28), X = x + Math.cos(q) * d, Y = y + Math.sin(q) * d; if (clearSpot(X, Y)) birds.push({ k, id, x: X, y: Y, z: k.up, a: Math.random() * 7, st: 0, t: rnd(0, 3), ph: Math.random() * 7, open: 0, delay: Math.random() * 0.5 }); }
  }
  // a line of them way up, going somewhere. mostly you see the shadows
  function high() { const a = rnd(0, 7), n = Math.round(rnd(5, 13)), x = camX - Math.cos(a) * 110 + rnd(-30, 30), y = camY - Math.sin(a) * 110 + rnd(-30, 30); for (let i = 0; i < n && birds.length < MAX; i++) { const s = (i & 1 ? 1 : -1) * Math.ceil(i / 2); birds.push({ k: KIND[2], x: x - Math.cos(a) * Math.abs(s) * 2.2 - Math.sin(a) * s * 2, y: y - Math.sin(a) * Math.abs(s) * 2.2 + Math.cos(a) * s * 2, z: 23 + Math.random(), a: a + Math.PI / 2, st: 3, t: 0, ph: i * 0.5, open: 1, v: 11 }); } }
  function stepBirds(dt, night) {
    const sp = Math.hypot(car.vx, car.vy);
    for (let i = birds.length - 1; i >= 0; i--) { const b = birds[i], dx = b.x - car.x, dy = b.y - car.y, d = Math.hypot(dx, dy); b.t -= dt;
      if (Math.hypot(b.x - camX, b.y - camY) > (b.st === 3 ? 170 : 125)) { birds.splice(i, 1); continue; }
      if (b.st === 0) {                          // walking around, pecking at a fry
        if ((d < 7 + sp * 0.75 && sp > 1.5) || d < 3) { for (const o of birds) if (o.id === b.id && o.st === 0) { o.st = 1; o.t = o.delay * (0.4 + d * 0.02); o.fa = Math.atan2(dy, dx) + rnd(-0.5, 0.5); } if (d < 30) SFX.flap && SFX.flap(b); continue; }
        if (b.t < 0) { b.t = rnd(0.3, 2.6); b.go = Math.random() < 0.55; b.ta = b.a + rnd(-1.4, 1.4); } if (b.go) { b.a += (b.ta - b.a) * Math.min(1, dt * 8); const X = b.x + Math.sin(b.a) * dt * 0.7, Y = b.y - Math.cos(b.a) * dt * 0.7; if (clearSpot(X, Y)) { b.x = X; b.y = Y; } b.z = b.k.up + Math.abs(Math.sin(clock * 14 + b.ph)) * 0.03; }
        continue; }
      if (b.st === 1 && b.t > 0) continue; if (b.st === 1) { b.st = 2; b.v = 3; b.vz = 5; b.t = rnd(5, 9); }
      b.open = Math.min(1, b.open + dt * 7);
      if (b.st === 2) { b.v += (12 - b.v) * dt * 1.4; b.vz += ((b.z < 13 ? 3.5 : 0) - b.vz) * dt * 1.5; b.z += b.vz * dt; b.fa += Math.sin(clock * 0.8 + b.id * 20) * dt * 0.9; b.a += angDiff(b.fa + Math.PI / 2, b.a) * Math.min(1, dt * 6); }
      b.x += Math.sin(b.a) * b.v * dt; b.y -= Math.cos(b.a) * b.v * dt; }
    if (night < 0.5 && env.rain < 0.3) { if ((flockT -= dt) < 0) { flockT = 1.2; if (birds.length < 70) flock(false); } if ((highT -= dt) < 0) { highT = rnd(25, 60); high(); } }
    let n = 0; for (const b of birds) { const f = b.st > 1 ? Math.sin(clock * (b.st === 3 ? 7 : b.vz > 1 ? 30 : 17) + b.ph) * (b.st === 3 ? 0.45 : 0.85) + 0.15 : 0, peck = b.st === 0 && !b.go && Math.sin(clock * 5 + b.ph * 3) > 0.6 ? 0.5 : 0; E.set(b.st > 1 ? -0.12 : peck, -b.a, 0); Q.setFromEuler(E); M.compose(V.set(b.x, b.z, b.y), Q, S.setScalar(b.k.s)); mesh.setMatrixAt(n, M); iF.setXY(n, f, b.open); iC.setXYZ(n, ...b.k.c); if (++n >= MAX) break; }
    mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = iF.needsUpdate = iC.needsUpdate = true;
  }

  // ---------------------------------------------------------------- everything else
  let leafT = 0, sprT = 0, spr = [], steamT = 0;
  const BR = [[0.42, 0.26, 0.1], [0.5, 0.36, 0.14], [0.3, 0.2, 0.09], [0.45, 0.42, 0.14]];
  function step(dt, night, inLM) {
    if (!mesh) make(); clock += dt; if (dt <= 0) return;
    if (Math.hypot(camX - lastX, camY - lastY) > 90) { birds.length = 0; spr = []; sprT = 0; if (night < 0.5 && env.rain < 0.3) for (let i = 0; i < 14; i++) flock(true); } lastX = camX; lastY = camY;
    stepBirds(dt, night); const chunks = WORLD.near(camX, camY, 70), near = (x, y, r) => Math.abs(x - camX) < r && Math.abs(y - camY) < r * 0.7;
    // leaves come down a few at a time, more when it gusts
    if ((leafT -= dt) < 0 && chunks.length) { leafT = 0.16; const c = chunks[Math.random() * chunks.length | 0]; if (c.trees.length) for (let k = 0; k < 5; k++) { const t = c.trees[Math.random() * c.trees.length | 0]; if (t.k !== "oak" || !near(t.x, t.y, 75)) continue; const q = BR[Math.random() * 4 | 0], a = Math.random() * 7, r = Math.random() * 3 * t.s; R3.puff({ x: t.x + Math.cos(a) * r, y: t.y + Math.sin(a) * r, z: 5 * t.s, vx: rnd(0.3, 2), vy: rnd(-0.6, 0.8), vz: -rnd(0.7, 1.4), life: rnd(4, 6), size: 0.13, grow: 0, r: q[0], g: q[1], b: q[2], a: 1.6, leaf: 1 }); break; } }
    // somebody's watering in the morning, and again when the sun gets low
    if ((sprT -= dt) < 0) { sprT = 4; const h = env.hour, on = env.rain < 0.1 && ((h > 6 && h < 11) || (h > 16 && h < 20.5)); spr = on ? chunks.flatMap(c => c.yards || []).map(y => { if (y.spr === undefined) y.spr = Math.random() < 0.3 ? y.at((y.L + y.R) / 2, y.v1 - 2) : null; return y.spr; }).filter(q => q && near(q[0], q[1], 75)).slice(0, 4) : []; }
    for (const s of spr) for (let k = 0; k < 3; k++) if (Math.random() < dt * 30) { const a = (clock * 0.9 + k * TAU / 3) % TAU, v = rnd(3.4, 4.4); R3.puff({ x: s[0], y: s[1], z: 0.35, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(4, 5), life: 0.95, size: 0.07, grow: 0.3, r: 0.85, g: 0.92, b: 1, a: 0.42, grav: 9.5 }); }
    // warm air out of the roof vents
    if ((steamT -= dt) < 0) { steamT = 0.12; const cold = env.hour < 9 || env.hour > 18 || env.wet > 0.4; for (const c of chunks) if (c.props.length) { const p = c.props[Math.random() * c.props.length | 0]; if (p.k === "roofvent" && near(p.x, p.y, 75)) R3.puff({ x: p.x, y: p.y, z: p.z + 1, vx: 0.7, vy: 0.2, vz: 0.8, life: 3, size: 0.25, grow: 0.7, r: 0.8, g: 0.8, b: 0.82, a: cold ? 0.22 : 0.08 }); } for (const a of cars) if (a.driver && !a.dead && cold && Math.hypot(a.vx, a.vy) < 2 && near(a.x, a.y, 70) && Math.random() < 0.5) R3.puff({ x: a.x - Math.sin(a.a) * a.len * 0.52 + Math.cos(a.a) * 0.5, y: a.y + Math.cos(a.a) * a.len * 0.52 + Math.sin(a.a) * 0.5, z: 0.3, vx: -Math.sin(a.a) * 0.7, vy: Math.cos(a.a) * 0.7, vz: 0.35, life: 1.5, size: 0.14, grow: 0.7, r: 0.75, g: 0.75, b: 0.78, a: 0.2 }); }
    // june bugs don't know it's december
    if (night > 0.3 && env.rain < 0.2) { let n = 0; for (const c of chunks) for (const l of c.lamps) { if (l.off || l.sign || l.z < 6 || !near(l.x, l.y, 48) || n++ > 14) continue; for (let i = 0; i < 5; i++) { const s = i * 2.1 + l.x, a = clock * (2.2 + i % 3) + s, r = 0.35 + 0.75 * Math.abs(Math.sin(clock * 1.3 + s * 3)); R3.glow(l.x + Math.cos(a) * r, l.y + Math.sin(a * 1.13) * r, l.z - 0.3 + Math.sin(a * 0.7) * 0.7, 0.1, 1.6 * night, 1.35 * night, 0.8 * night); } } }
  }
  hooks.frame.push(step);
  const slide = (dx, dy) => { lastX += dx; lastY += dy; for (const b of birds) { b.x += dx; b.y += dy; } };      // roam.js
  return { slide, birds, KIND, get sprinklers() { return spr; } };
})();
