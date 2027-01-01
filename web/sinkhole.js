// sinkholes. a water main lets go, the street caves in, and whoever's on it goes in nose first. that really happens here.
// a few are already there, in lanes that are closed anyway. the rest open up while you're driving. nobody ever gets hurt, they climb out and they've got something to say.
// nothing needs this while the game's loading, so main.js gets it once the title's up.
//
// the streets are flat and nobody cuts a real hole in them. the ground around a hole draws first, then `punch` wipes how far away it is, only in the mouth,
// so what's down there can draw on top of it. `lid` goes over that at street level and you can't see it, it's there so paint and skid marks don't float over nothing.
// only works on flat ground with no bridge near it. `good` checks.
"use strict";
window.SINK = (() => {
  const S = GAME.S, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), speed = v => v.mode === "lane" ? v.v || 0 : Math.hypot(v.vx, v.vy);
  const WARN = 2.2, WAIT = [150, 330], MOST = 5, SEE = 150, CLEAR = 22, N = 30, TOP = 0.15;      // how long the ground shakes and cracks before one opens (ryan asked), seconds of driving between two, how many stay open, how far off you can see in one, how fast clears it (m/s, about 50 mph), corners, how high the street gets drawn
  const LINES = ["it was a road a second ago.", "i'm good! i'm good. the car's not good.", "i JUST got that aligned.", "do i call the city or a plumber?", "well. there's the water main.", "my gps said go straight.", "i had two payments left.", "somebody get a picture of this.", "i thought that was a shadow."];
  const list = []; let made = false, left = 90, mats = null, ground = null, talk = 0, told = 0, lx = 0, ly = 0, hop = 0; const early = new Set();

  // ---------------------------------------------------------------- what it looks like
  const LIN = { tar: [0.028, 0.028, 0.03], tar2: [0.05, 0.05, 0.05], slab: [0.36, 0.3, 0.22], dirt: [0.2, 0.125, 0.07], clay: [0.27, 0.15, 0.075], pipe: [0.42, 0.42, 0.39], dark: [0.008, 0.008, 0.009], steel: [0.2, 0.2, 0.21], white: [0.72, 0.72, 0.68], green: [0.03, 0.2, 0.09], gray: [0.3, 0.31, 0.32], glass: [0.02, 0.03, 0.035], orange: [0.85, 0.15, 0.02], amber: [1.6, 0.7, 0.05], red: [0.5, 0.02, 0.02] };
  function kit() {
    const p = [], n = [], c = []; let M = v => v; const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const K = {
      at(x, y, z, yaw = 0, pitch = 0, roll = 0) { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, roll, "YXZ")).setPosition(x, y, z), v = new THREE.Vector3(); M = q => v.set(...q).applyMatrix4(m).toArray(); return K; }, flat() { M = v => v; return K; },
      tri(a, b, d, k, out) { [a, b, d] = [M(a), M(b), M(d)]; const u = sub(b, a), v = sub(d, a); let q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...q); if (l < 1e-7) return K; if (out) { const o = M(out); if ((a[0] - o[0]) * q[0] + (a[1] - o[1]) * q[1] + (a[2] - o[2]) * q[2] < 0) { [b, d] = [d, b]; q = q.map(e => -e); } } q = q.map(e => e / l); const w = Array.isArray(k[0]) ? k : [k, k, k]; p.push(...a, ...b, ...d); n.push(...q, ...q, ...q); c.push(...w[0], ...w[1], ...w[2]); return K; },
      quad(a, b, d, e, k, out) { return K.tri(a, b, d, k, out).tri(a, d, e, k, out); },
      box(x, y, z, w, h, l, k, top = k, taper = 1) { const X = w / 2, Z = l / 2, o = [x, y + h / 2, z], b = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]].map(([i, j]) => [x + i, y, z + j]), t = b.map(q => [x + (q[0] - x) * taper, y + h, z + (q[2] - z) * taper]); K.quad(...t, top, o).quad(...b, k, o); for (let i = 0; i < 4; i++) K.quad(b[i], b[(i + 1) % 4], t[(i + 1) % 4], t[i], k, o); return K; },
      tube(a, b, r, k, cap = k, m = 10) { const d = sub(b, a), l = Math.hypot(...d), f = d.map(e => e / l), s = Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let u = [f[1] * s[2] - f[2] * s[1], f[2] * s[0] - f[0] * s[2], f[0] * s[1] - f[1] * s[0]]; const q = Math.hypot(...u); u = u.map(e => e / q); const v = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]], P = (o, i, g = r) => [0, 1, 2].map(e => o[e] + (u[e] * Math.cos(i / m * TAU) + v[e] * Math.sin(i / m * TAU)) * g), mid = a.map((e, i) => (e + b[i]) / 2);
        for (let i = 0; i < m; i++) { K.quad(P(a, i), P(a, i + 1), P(b, i + 1), P(b, i), k, mid); for (const o of [a, b]) { K.quad(P(o, i), P(o, i + 1), P(o, i + 1, r * 0.76), P(o, i, r * 0.76), k, mid); K.tri(o, P(o, i, r * 0.76), P(o, i + 1, r * 0.76), cap, mid); } } return K; },
      geo() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); return g; },
    }; return K;
  }
  function makeMats() {
    const solid = o => patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0, ...o }), {});
    const punch = new THREE.ShaderMaterial({ colorWrite: false, depthFunc: THREE.AlwaysDepth, side: THREE.DoubleSide, vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w * .99999; }", fragmentShader: "void main() { gl_FragColor = vec4(0.); }" });
    mats = { in: solid({ side: THREE.DoubleSide }), out: solid({ roughness: 0.6 }), wet: solid({ roughness: 0.08 }), punch, lid: new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }) };
  }
  const jag = (h, t) => { const f = ((t / TAU % 1) + 1) % 1 * N, i = Math.floor(f); return lerp(h.jag[i], h.jag[(i + 1) % N], f - i); };      // how far out the edge is that way, 1 is regular
  const edge = (h, dx, dy) => h.r * h.k * jag(h, Math.atan2(dy, dx));
  const inside = (h, x, y, grow = 0) => { const dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy); return d < h.r * 1.4 + grow && d < edge(h, dx, dy) + grow; };
  function raise(h) {
    if (!mats) makeMats(); let s = h.seed; const R = () => (s = s * 16807 % 2147483647) / 2147483647, E = LIN, r = h.r, B = -h.deep, dim = (c, y, k = 1) => { const f = k * lerp(1.5, 0.62, clamp(-y / h.deep, 0, 1) ** 0.8); return c.map(v => v * f); };
    const P = (i, q, y) => { const t = i / N * TAU, m = h.jag[(i + N) % N] * r * q; return [Math.cos(t) * m, y, Math.sin(t) * m]; }, w = Array.from({ length: N }, () => 0.94 + R() * 0.16), K = kit(), lip = Array.from({ length: N }, () => 1 + R() ** 3 * 0.13), bite = Array.from({ length: N }, () => 0.9 + R() * 0.09), mouth = [], lid = [];
    const wall = [[-0.42, 1.1], [-0.9, 1.16], [-h.deep * 0.55, 1.08], [-h.deep * 0.8, 1.0], [B, 0.86]], under = r > 1.8;
    for (let i = 0; i < N; i++) {
      const j = i + 1, J = j % N;
      K.quad(P(i, lip[i], TOP + 0.004), P(j, lip[J], TOP + 0.004), P(j, bite[J], TOP + 0.01), P(i, bite[i], TOP + 0.01), i % 3 ? E.tar : E.tar2, [0, -9, 0]);      // blacktop, chewed up
      K.quad(P(i, bite[i], TOP + 0.01), P(j, bite[J], TOP + 0.01), P(j, bite[J] * 1.02, TOP - 0.13), P(i, bite[i] * 1.02, TOP - 0.13), E.tar, [0, 99, 0]);
      const a = 0.95 + (i * 7 % 5) * 0.008, b = 0.95 + (J * 7 % 5) * 0.008; K.quad(P(i, bite[i] * 1.02, TOP - 0.13), P(j, bite[J] * 1.02, TOP - 0.13), P(j, b, TOP - 0.15), P(i, a, TOP - 0.15), dim(E.slab, 0, 1.15)); K.quad(P(i, a, TOP - 0.15), P(j, b, TOP - 0.15), P(j, b * 1.02, -0.36), P(i, a * 1.02, -0.36), dim(E.slab, 0, i % 4 ? 1 : 0.8));      // the old concrete street under it
      let q0 = [i, a * 1.02, -0.36], q1 = [j, b * 1.02, -0.36]; wall.forEach(([y, m], e) => { const y0 = y + (e < 4 ? (w[i] - 1) * 1.5 : 0), y1 = y + (e < 4 ? (w[J] - 1) * 1.5 : 0), m0 = under ? m * w[(i + e * 3) % N] : 1 - (1 - m) * 0.5, m1 = under ? m * w[(J + e * 3) % N] : 1 - (1 - m) * 0.5, n0 = [i, m0, y0], n1 = [j, m1, y1], C = (i + e) % 3 ? E.dirt : E.clay, k = e ? 1.25 : 0.7; K.quad(P(...q0), P(...q1), P(...n1), P(...n0), dim(C, y, k * (0.85 + 0.3 * R()))); q0 = n0; q1 = n1; });
      K.tri([0, B - 0.05, 0], P(...q0), P(...q1), dim(E.dirt, B, 1)); mouth.push([0, TOP, 0], P(i, 1, TOP), P(j, 1, TOP)); lid.push([0, TOP - 0.004, 0], P(i, 1.0, TOP - 0.004), P(j, 1.0, TOP - 0.004));
    }
    if (r > 1.8) for (let i = 0; i < 9; i++) { const t = (i + R() * 0.8) / 9 * TAU, l = 0.5 + R() * 1.5, z = (R() - 0.5) * 0.5, e = r * jag({ jag: h.jag }, t), at = (q, a) => [Math.cos(a) * q, TOP + 0.006, Math.sin(a) * q], m = t + z * 0.3, w = 0.06 / r; K.quad(at(e * 0.98, t - w), at(e * 0.98, t + w), at(e + l * 0.5, m + w * 0.5), at(e + l * 0.5, m - w * 0.5), E.tar); K.tri(at(e + l * 0.5, m - w * 0.5), at(e + l * 0.5, m + w * 0.5), at(e + l, t - z * 0.2), E.tar); }      // and it's not done
    // a pile that came down with it, pieces of the street, and the pipes
    { const t = h.a + 2.2, x = Math.cos(t) * r * 0.62, z = Math.sin(t) * r * 0.62, m = 9; for (let i = 0; i < m; i++) { const f = (k, q, y) => { const g = q * (0.8 + 0.4 * ((k % m) * 5 % m) / m); return [x + Math.cos(k / m * TAU) * g, B + y, z + Math.sin(k / m * TAU) * g]; }; K.quad(f(i, r * 0.6, -0.05), f(i + 1, r * 0.6, -0.05), f(i + 1, r * 0.26, h.deep * 0.3), f(i, r * 0.26, h.deep * 0.3), dim(i % 2 ? E.dirt : E.clay, B * 0.7, 1.3), [x, B - 2, z]); K.tri(f(i, r * 0.26, h.deep * 0.3), f(i + 1, r * 0.26, h.deep * 0.3), [x, B + h.deep * 0.38, z], dim(E.clay, B * 0.6, 1.3), [x, B - 2, z]); } }
    if (r > 1.8) for (let i = 0; i < 4; i++) { const t = h.a + [0.5, 2.6, 4, 5.3][i] + R() * 0.4, q = r * (0.5 + R() * 0.2), l = 0.8 + R() * 0.8; K.at(Math.cos(t) * q, B + 0.3 + R() * 0.3, Math.sin(t) * q, R() * 6, 0.35 + R() * 0.5, R() * 0.6 - 0.3); K.box(0, 0, 0, l, 0.2, l * 1.25, dim(E.slab, B * 0.5, 1.1)); K.box(0, 0.2, 0, l * 0.98, 0.09, l * 1.23, dim(E.tar, B * 0.3, 1.5)); K.flat(); }
    if (r > 1.8) for (const [t, y, l, pr] of [[h.a + 1.35, -h.deep * 0.42, 0.62, 0.3], [h.a + 1.35 + Math.PI, -h.deep * 0.5, 0.25, 0.3], [h.a - 0.9, -h.deep * 0.3, 0.35, 0.12]]) { const c = Math.cos(t), n = Math.sin(t); K.tube([c * r * 1.3, y, n * r * 1.3], [c * r * (1 - l), y - 0.05, n * r * (1 - l)], pr, dim(E.pipe, y, 1.2), E.dark, 12); }
    if (r > 1.8) { const c = Math.cos(h.a + 0.8), n = Math.sin(h.a + 0.8); K.tube([c * -1.2 - n * 0.7, B + 0.35, n * -1.2 + c * 0.7], [c * 0.9 - n * 0.7, B + 0.5, n * 0.9 + c * 0.7], 0.3, dim(E.pipe, B * 0.6, 1.2), E.dark, 12); }
    const G = h.group = new THREE.Group(), add = (g, m, o) => { const e = new THREE.Mesh(g, m); e.renderOrder = o; e.receiveShadow = m === mats.in || m === mats.wet; G.add(e); return e; }, flat = l => new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(l.flat(), 3));
    add(flat(mouth), mats.punch, -1).layers.enable(2); add(K.geo(), mats.in, -0.5); add(flat(lid), mats.lid, 0.5);
    { const W = kit(), y = h.wet = B + (r > 1.8 ? 0.42 : 0.18); for (let i = 0; i < N; i++) W.tri([0, y, 0], P(i, 1.05, y), P(i + 1, 1.05, y), [[0.075, 0.12, 0.055], [0.05, 0.075, 0.036], [0.05, 0.075, 0.036]], [0, -99, 0]); add(W.geo(), mats.wet, -0.5); }
    G.position.set(h.x, 0, h.y); R3.scene.add(G);
  }
  // where it's about to go. they start in the middle and run out past the edge
  function crack(h) {
    if (!mats) makeMats(); let s = h.seed + 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647, K = kit(), at = (q, t) => [Math.cos(t) * q, TOP + 0.012, Math.sin(t) * q], limb = (q, t, long, w) => { for (let i = 0, n = 5; i < n; i++) { const a = t, e = q + long / n, b = t + (R() - 0.5) * 0.55, w0 = w * (1 - i / n), w1 = w * (1 - (i + 1) / n), k0 = w0 / Math.max(0.35, q), k1 = w1 / e; K.quad(at(q, a - k0), at(q, a + k0), at(e, b + k1), at(e, b - k1), LIN.tar); if (i === 2 && w > 0.1) limb(e, b, long * 0.4, w * 0.6); q = e; t = b; } };
    for (let i = 0; i < 9; i++) limb(0.12, (i + R() * 0.7) / 9 * TAU, h.r * (0.8 + R() * 0.55), 0.15); const m = h.cracks = new THREE.Mesh(K.geo(), mats.in); m.receiveShadow = true; m.position.set(h.x, 0, h.y); R3.scene.add(m);
  }
  const heal = h => { if (!h.cracks) return; R3.scene.remove(h.cracks); h.cracks.geometry.dispose(); h.cracks = null; };
  const drop = h => { heal(h); if (!h.group) return; R3.scene.remove(h.group); for (const m of h.group.children) m.geometry.dispose(); h.group = null; };
  // the big truck that came to get somebody. it faces -z, the boom hangs off the back
  function wrecker() {
    const K = kit(), E = LIN, W = E.white, G = E.green; K.box(0, 0.62, 0, 1, 0.3, 8.2, E.dark);
    K.box(0, 0.75, -3.3, 2.1, 1.15, 1.9, W, W, 0.94).box(0, 1.0, -4.27, 1.5, 0.75, 0.08, E.steel).box(0, 0.45, -4.3, 2.45, 0.36, 0.3, E.steel).box(0, 0.8, -1.55, 2.35, 1.25, 1.7, W).box(0, 2.05, -1.5, 2.3, 0.95, 1.6, E.glass, W, 0.86).box(0, 3, -1.45, 1.9, 0.1, 1.4, W);      // hood, cab
    for (const k of [-1, 1]) { K.box(k * 0.8, 1.05, -4.28, 0.36, 0.26, 0.1, [1.2, 1.15, 0.9]).box(k * 1.19, 1.2, -1.55, 0.02, 0.32, 1.7, G).box(k * 1.0, 1.2, -3.3, 0.14, 0.3, 1.86, G).box(k * 1.32, 1.95, -2.25, 0.18, 0.5, 0.1, E.dark).tube([k * 1.0, 1.4, -0.55], [k * 1.0, 3.5, -0.5], 0.08, E.steel, E.dark, 8); }
    K.box(0, 3.1, -1.4, 1.5, 0.16, 0.3, E.amber); K.box(0, 0.95, 1.9, 2.45, 0.95, 4.9, W, E.steel); for (const k of [-1, 1]) { K.box(k * 1.235, 1.2, 1.9, 0.02, 0.3, 4.9, G); for (let i = 0; i < 3; i++) K.box(k * 1.24, 1.02, 0.4 + i * 1.5, 0.02, 0.78, 1.2, E.gray); K.box(k * 0.95, 1.1, 4.4, 0.25, 0.2, 0.06, E.red); }
    for (const [z, two] of [[-3.05, 0], [2.0, 1], [3.3, 1]]) for (const k of [-1, 1]) { K.tube([k * 1.22, 0.52, z], [k * (two ? 0.62 : 0.88), 0.52, z], 0.52, E.dark, E.steel, 14); }
    for (const k of [-1, 1]) { K.box(k * 1.18, 1.1, -1.55, 0.02, 0.9, 0.03, E.steel).box(k * 1.2, 1.62, -1.1, 0.05, 0.05, 0.22, E.dark).box(k * 1.2, 0.55, -1.55, 0.35, 0.08, 1.3, E.steel); } for (let i = 0; i < 5; i++) K.box(0, 1.08 + i * 0.13, -4.32, 1.4, 0.05, 0.04, E.dark);
    K.box(0, 1.9, 0.6, 1.5, 0.8, 1.3, W, G).box(0, 1.9, 1.6, 0.9, 0.5, 0.8, E.dark);
    for (const k of [-1, 1]) { K.tube([k * 0.42, 2.2, 0.6], [k * 0.12, 5.35, 5.5], 0.13, W, E.dark, 8); K.tube([k * 0.6, 1.9, 2.9], [k * 0.3, 3.8, 3.1], 0.09, E.steel, E.dark, 8); K.box(k * 1.15, 0.05, 4.35, 0.5, 0.08, 0.5, E.steel).tube([k * 1.15, 0.1, 4.35], [k * 1.05, 1.2, 4.3], 0.09, E.steel, E.dark, 8); } K.box(0, 5.2, 5.5, 0.5, 0.35, 0.35, G);
    return K.geo();
  }

  // ---------------------------------------------------------------- going in
  const front = (v, k = 0.32) => [v.x + Math.sin(v.a) * v.len * k, v.y - Math.cos(v.a) * v.len * k];
  // nose on the bottom, belly on the edge behind it. the longer it is the more of it sticks out
  function pose(h, v) {
    const fx = Math.sin(v.a), fy = -Math.cos(v.a), side = clamp((v.x - h.x) * -fy + (v.y - h.y) * fx, -h.r * 0.45, h.r * 0.45), cx = h.x - fy * side, cy = h.y + fx * side, down = h.deep - 0.25, back = edge(h, -fx, -fy) * 0.86, ahead = edge(h, fx, fy) * 0.9;
    let f = v.len * 0.62, s = Math.min(0.88, down / f), z; f = Math.min(f, (back + ahead) / Math.sqrt(1 - s * s)); s = Math.min(0.88, down / f); const c = Math.sqrt(1 - s * s), q = f - v.len / 2; z = -q * s; const off = f < down / 0.88 ? Math.min(0, -0.2) : -back + q * c; if (f * s < down - 0.3) z = -down + v.len / 2 * s;      // too short to reach. it's all the way in
    return { x: cx + fx * off, y: cy + fy * off, z, nose: -Math.asin(s), tip: (h.jag[3] - 1) * 0.6 };
  }
  const taken = h => cars.find(v => v.pit && v.pit.h === h);
  const could = v => !v.pit && !v.spec.tow && !v.away && !v.gone && !v.half && !v.float && !v.air && !v.sinking && !v.hidden && Math.abs(v.z || 0) < 0.6 && (v === car || !v.mission && !v.ex && !v.ron && !v.call && !v.tow && !v.spec.tracks);
  function swallow(h, v) {
    if (v !== car) { if (v.mode === "lane" || v.mode === "lot") { GAME.loosen(v, 0); if (v.mode === "lane" || v.mode === "lot") return; } v.mode = "free"; v.siren = 0; }
    v.vx = v.vy = v.av = v.speedF = 0; v.slick = v.jerk = v.idle = 0; v.pit = { h, t: 0, from: { x: v.x, y: v.y, z: v.z || 0, nose: v.nose || 0, tip: v.tip || 0 }, to: pose(h, v), out: 0 };
    SFX.crash(v.x, v.y, 7); if (v.driver && v !== car) SFX.horn(v, 0.7);
  }
  function landed(h, v) {
    const [x, y] = front(v, 0.3); SFX.crash(x, y, 14); SFX.splash(x, y); burst(h, 16); for (let i = 0; i < 16; i++) R3.puff({ x: x + rand(-1, 1), y: y + rand(-1, 1), z: 0.1, vx: rand(-2.5, 2.5), vy: rand(-2.5, 2.5), vz: rand(3, 7), life: 0.8, size: 0.22, grow: 0.5, r: 0.36, g: 0.42, b: 0.3, a: 0.6, grav: 12 });
    GAME.hurtCar(v, v.spec.hp * 0.12, null, x, y); const n = D(v, car); if (n < 60) shake = Math.max(shake, v === car ? 11 : 6 * (1 - n / 60));
    if (v === car) { if (typeof CORKY !== "undefined") CORKY.post("swallowed"); HUD.toast(told++ ? `in the hole again. ${how()}.` : `you're in a sinkhole. ${how()}, or get out and walk.`, 4); } else if (n < 90) { if (typeof CORKY !== "undefined") CORKY.post("sinkhole"); }
  }
  // there's no button that says reverse, so say the one there is
  const how = () => pad.on ? "hold lt to back out" : touch.on ? "hold brake to back out" : "hold s to back out";
  // game.js drive() hands it over for as long as it's down there
  function hold(v, gas, dt) {
    const p = v.pit, h = p.h, F = p.from, T = p.to; p.t += dt; v.vx = v.vy = v.av = v.speedF = v.air = v.vz = v.climb = 0; v.slide = v.drift = 0; v.stuck = 0; let k = Math.min(1, p.t / 0.55), e = k * k;
    if (p.up) { k = Math.min(1, p.t / 0.9); e = 1 - k * k * (3 - 2 * k); } else if (k >= 1 && !p.hit) { p.hit = 1; landed(h, v); }
    const mix = q => lerp(F[q], T[q], e); v.x = mix("x"); v.y = mix("y"); v.z = mix("z"); v.nose = lerp(F.nose, T.nose, p.up ? e : Math.min(1, e * 1.1)); v.tip = mix("tip");
    if (p.up) { v.z += Math.sin(k * Math.PI) * 0.5; if (k >= 1) { v.pit = null; v.nose = v.tip = 0; v.z = F.z; const [x, y] = [Math.sin(v.a), -Math.cos(v.a)]; v.vx = -x * 4; v.vy = -y * 4; v.saved = 2; } return; }
    if (p.hit) { v.nose += Math.sin(p.t * 19) * 0.02 * Math.exp(-(p.t - 0.55) * 4); if (v.driver && v !== car && p.t > 1.9) bail(v); }
    if (v !== car || !p.hit) return; v.rpm = gas ? 0.55 : 0.16;
    p.dig = gas > 0.3 ? (p.dig || 0) + dt : p.dig || 0; if (p.dig > 2.5) { p.dig = -3; HUD.toast(`that way's just more hole. ${how()}.`, 4); }      // flooring it with the words already gone
    if (gas < -0.3) { p.out += dt; v.nose += Math.sin(p.t * 31) * 0.012; v.tip += Math.sin(p.t * 23) * 0.012; v.rpm = 0.9; if (Math.random() < dt * 26) { const [x, y] = front(v, -0.3); GAME.smoke(x, y, 0.4, 0.4, 0.45, 0.5); } if (p.out > 1.8) back(v); } else p.out = Math.max(0, p.out - dt);
  }
  // silly physics. it's a game
  function back(v) {
    const p = v.pit, h = p.h, fx = Math.sin(v.a), fy = -Math.cos(v.a), d = edge(h, -fx, -fy) + v.len / 2 + 1; p.up = 1; p.t = 0; p.from = { x: h.x - fx * d, y: h.y - fy * d, z: 0, nose: 0, tip: 0 }; const g = groundAt(p.from.x, p.from.y, 0); p.from.z = g.z; SFX.crash(v.x, v.y, 5); burst(h, 10);
  }
  // onto solid ground, on whichever side there's room
  function rim(h, x, y, room = 0.6) { const t0 = Math.atan2(y - h.y, x - h.x); for (const o of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) { const t = t0 + o, d = h.r * h.k * jag(h, t) + room, X = h.x + Math.cos(t) * d, Y = h.y + Math.sin(t) * d; if (!buildingAt(X, Y) && !cars.some(c => !c.pit && Math.hypot(c.x - X, c.y - Y) < 1.6)) return [X, Y]; } return [h.x + Math.cos(t0) * (h.r + 1), h.y + Math.sin(t0) * (h.r + 1)]; }
  function bail(v) {
    const h = v.pit.h, p = GAME.eject(v, false); if (!p) return; [p.x, p.y] = rim(h, p.x, p.y, 0.8); p.z = groundAt(p.x, p.y, 0).z; if (p.cop) return;
    p.flee = 0; p.gawk = h; p.gawkT = rand(9, 16); if (talk <= 0 && D(p, car) < 45 && HUD.chat(`"${pick(LINES)}"`, 3)) talk = 20;
  }
  (GAME.on.exit = GAME.on.exit || []).push(v => { if (v && v.pit) { const h = v.pit.h; [player.x, player.y] = rim(h, player.x, player.y); player.z = groundAt(player.x, player.y, 0).z; } });

  function burst(h, n) { for (let i = 0; i < n; i++) { const t = rand(0, TAU), d = h.r * h.k * jag(h, t), c = Math.cos(t), s = Math.sin(t); R3.puff({ x: h.x + c * d, y: h.y + s * d, z: 0.2, vx: c * rand(0.5, 2.5), vy: s * rand(0.5, 2.5), vz: rand(0.8, 2.4), life: rand(0.8, 1.7), size: 0.5, grow: 1.6, r: 0.4, g: 0.35, b: 0.28, a: 0.42 }); } }
  // ---------------------------------------------------------------- where
  const mine = () => [...Object.values(HOMES.AT), [YARD.AT.x, YARD.AT.y], [DRAG.AT.x, DRAG.AT.y]];
  function good(x, y, r) {
    if (mine().some(q => Math.hypot(q[0] - x, q[1] - y) < 170) || list.some(h => Math.hypot(h.x - x, h.y - y) < 70) || TRAINS.over(x, y, r + 6)) return false;
    for (let i = 0; i < 9; i++) { const X = x + Math.cos(i * 0.785) * (i ? r + 1.5 : 0), Y = y + Math.sin(i * 0.785) * (i ? r + 1.5 : 0); if (Math.abs(groundAt(X, Y, 0).z) > 0.05 || buildingAt(X, Y) || sinksAt(X, Y, 0)) return false; }
    if (query(x - 60, y - 60, x + 60, y + 60, "segs").some(s => s.r.dip || s.r.nice && segDist2(x, y, s.ax, s.ay, s.bx, s.by) < 1600 || s.r.z && s.r.z.some((z, i) => z > 0.5 && Math.hypot(s.r.p[2 * i] - x, s.r.p[2 * i + 1] - y) < 90))) return false;
    return !WORLD.near(x, y, 12).some(c => [...c.props, ...c.fences].some(p => !p.hit && Math.hypot(p.x - x, p.y - y) < r * 1.2 + 0.4) || c.trees.some(p => Math.hypot(p.x - x, p.y - y) < r * 1.2 + 0.6));
  }
  function dig(x, y, a, r, o = {}) { const h = { x, y, a, r, k: 1, deep: r > 1.8 ? 2.75 : 0.85, seed: 1 + Math.abs(Math.round(x * 31 + y * 17)) % 99991, jag: [], ...o }; let s = h.seed; const R = () => (s = s * 16807 % 2147483647) / 2147483647, raw = Array.from({ length: N }, () => 0.82 + R() * 0.36); for (let i = 0; i < N; i++) h.jag.push(raw[i] * 0.6 + (raw[(i + 1) % N] + raw[(i + N - 1) % N]) * 0.2); list.push(h); return h; }
  // the one that opens up on you. lane is how far right of the middle
  function cave(x, y, a, r) { const h = dig(x, y, a, r, { k: 0, live: 1, t: 0 }); SFX.rumble(x, y, WARN); return h; }
  function ahead() {
    const fx = Math.sin(car.a), fy = -Math.cos(car.a), sp = speed(car), t = (x, y) => (x - car.x) * fx + (y - car.y) * fy, l = (x, y) => Math.abs((x - car.x) * -fy + (y - car.y) * fx);
    const spot = (X, Y, A) => { const n = nearestRoad(X, Y, 9, false, 6); if (!n) return null; const s = n.s, R = s.r; if (R.w < 7.5 || R.x === "place" || R.z || R._wk && R._wk.some(z => Math.hypot(z.x - X, z.y - Y) < 220)) return null; let ux = s.bx - s.ax, uy = s.by - s.ay; const L = Math.hypot(ux, uy); ux /= L; uy /= L; const same = ux * Math.sin(A) - uy * Math.cos(A); if (Math.abs(same) < 0.93) return null; if (same < 0) { ux = -ux; uy = -uy; }
      const k = clamp((X - s.ax) * (s.bx - s.ax) / L / L + (Y - s.ay) * (s.by - s.ay) / L / L, 0, 1), mx = lerp(s.ax, s.bx, k), my = lerp(s.ay, s.by, k), off = (X - mx) * -uy + (Y - my) * ux, lane = NPC.lanes(R).reduce((a, b) => Math.abs(b - off) < Math.abs(a - off) ? b : a), r = clamp(R.w * 0.29, 2.4, 3.1); if (R.w / 2 + Math.abs(lane) - r * 1.08 < 2.8) return null;
      /* that's so there's always room to squeeze by */ const x = mx - uy * lane, y = my + ux * lane; return good(x, y, r) && !cars.some(c => !c.driver && c !== car && Math.hypot(c.x - x, c.y - y) < 16) ? [x, y, Math.atan2(ux, -uy), r] : null; };
    if (Math.random() < 0.6) for (const v of cars) { if (v === car || v.mode !== "lane" || !could(v) || speed(v) < 5) continue; const d = t(v.x, v.y); if (d < 22 || d > 75 || l(v.x, v.y) > 12) continue; const w = Math.sin(v.a) * fx - Math.cos(v.a) * fy, k = speed(v) * (WARN + 0.3), q = w > 0.5 && d + k > sp * (WARN + 1.6) && d + k < 130 && spot(v.x + Math.sin(v.a) * k, v.y - Math.cos(v.a) * k, v.a); if (q) return q; }
    const d = clamp(sp * (WARN + 1.9), 45, 125);      // so it opens with about two seconds left to do something about it
    for (const e of [0, 9, 18, 27]) { if (d + e > 130) break; const q = spot(car.x + fx * (d + e), car.y + fy * (d + e), car.a); if (q) return q; } return null;
  }
  // the ones that are already there. each one takes over a stretch of a lane that's closed anyway
  function old() {
    made = true; let big = 0, small = 0; const base = new Set(MAP.roads), Z = WORKS.ZONES.filter(z => z.n === 1 && !z.fast && base.has(z.r) && z.sites[0] && z.c - z.b > 52 && z.wide > 2.8).sort((a, b) => a.luck - b.luck);
    for (const z of Z) {
      if (big >= 7) break; const u = z.b + 26, mid = (z.line + z.edge) / 2 + z.side * 0.3, q = WORKS.at(z, u, mid), r = Math.min(2.7, z.wide / 2 + 0.7); if (WORLD.near(q.x, q.y, 60, 1).some(c => c.built) || list.some(h => D(h, q) < 600) || !good(q.x, q.y, r)) continue;
      const tow = big % 3 === 0, h = dig(q.x, q.y, q.a, r, { zone: z, tow }), S = z.side, end = tow ? 22 : 8, put = (k, du, off, turn = 0, o = {}) => { const e = WORKS.at(z, u + du, off); z.items.push({ k, x: e.x, y: e.y, z: e.z, a: e.a + turn, col: 0xffffff, ...o }); }, seen = q => q && Math.hypot(q.x - h.x, q.y - h.y); big++;
      z.items = z.items.filter(i => { const e = Math.hypot(i.x - h.x, i.y - h.y), l = (i.x - h.x) * Math.sin(h.a) - (i.y - h.y) * Math.cos(h.a), s = Math.abs((i.x - h.x) * Math.cos(h.a) + (i.y - h.y) * Math.sin(h.a)); return e > r + 1 && !(l > -end && l < 10 && s < z.wide / 2 - 0.35); }); z.spots = z.spots.filter(s => Math.abs(s[1] - u) > end + 6);
      for (const du of [-1, 1]) for (const k of [-0.36, 0, 0.36]) if (du > 0 || !tow) put("cone", du * (r + 1.7), mid + k * z.wide, 0, { col: 0xff6a12 }); put("wgate", r + 3.4, mid, 0, { col: 0xff6a12 }); if (!tow) put("wgate", -r - 3.4, mid, Math.PI, { col: 0xff6a12 }); if (!tow) put("wpipes", r + 8, mid + S * 0.2);
      const crew = [[r + 0.8, 0.3], [r + 0.7, -0.9], ...(tow ? [[-r - 0.7, 1.35], [-r - 3, -1.5]] : [[-r - 0.8, -0.2]])].map(([du, v]) => { const e = WORKS.at(z, u + du, mid + v); return { ...e, dig: 0, look: Math.atan2(h.x - e.x, -(h.y - e.y)) }; });
      z.sites = z.sites.filter(s => Math.abs(s.h - u) > 24); z.sites.push({ x: q.x, y: q.y, h: u, crew });
    }
    // and the little one, with a guy in it who thinks it's great
    for (const z of WORKS.ZONES.filter(z => !z.n && base.has(z.r) && z.c - z.b > 16).sort((a, b) => a.luck - b.luck)) { if (small >= 4) break; const u = z.b + 5, off = z.edge - z.side * 1.3, q = WORKS.at(z, u, off); if (WORLD.near(q.x, q.y, 60, 1).some(c => c.built) || list.some(h => D(h, q) < 700) || !good(q.x, q.y, 1.25)) continue; small++; dig(q.x, q.y, q.a, 1.25, { zone: z, guy: 1 }); z.items = z.items.filter(i => Math.hypot(i.x - q.x, i.y - q.y) > (/^w/.test(i.k) ? 3.4 : 1.7)); const e = WORKS.at(z, u - 1.7, off - z.side * 0.6); z.items.push({ k: "cone", ...e, col: 0xff6a12 }); }
  }
  // two thumbs up
  function thumbs(p, a, set, aim, K) { const t = U.uT.value, w = Math.sin(t * 2.1) * 0.02; BALLIN.pose(p, a, K, p.off || p.down ? null : { q: 10, lean: -0.05, R: { p: [-0.27, 1.3 + w, 0.34], n: [1, 0, 0], f: [0, 0.12, 1], q: 20, curl: 1.25 }, L: { p: [0.27, 1.3 - w, 0.34], n: [-1, 0, 0], f: [0, 0.12, 1], q: 20, curl: 1.25 } }); }
  const HIM = ["\"it's a good one, isn't it?\"", "\"i dropped my keys. found a pipe!\"", "\"two thumbs up. would fall in again.\"", "\"it's got a breeze down here.\"", "\"get one of me pointing at it.\""];

  // ---------------------------------------------------------------- every step
  const quiet = () => S.state !== "play" || S.dead || S.busted || S.enter || S.up || S.out || S.swim || MISSIONS.cur || DEMO.on || STRESS.on || env.cine || env.flood > 0.1 || CREW.no();
  hooks.step.push(dt => {
    if (S.state !== "play") return; if (!made) old(); talk -= dt; const me = car; hop = Math.hypot(camX - lx, camY - ly) > 60 ? 1 : hop - dt; lx = camX; ly = camY;      // you jumped across town, so nobody sees anything show up
    for (const h of list) {
      const d = D(h, me); if (d > 340) { if (h.guest) { const i = cars.indexOf(h.guest); if (i >= 0 && h.guest !== car && D(h.guest, me) > 200) cars.splice(i, 1); h.guest = null; } h.ready = 0; }
      if (h.live && h.k < 1) { h.t += dt; if (h.t > WARN) { const was = h.k; h.k = Math.min(1, h.k + dt * 2.1); if (!was) { SFX.boom(h.x, h.y); burst(h, 14); shake = Math.max(shake, 9 * clamp(1 - d / 90, 0, 1)); } if (Math.random() < dt * 40) burst(h, 2); if (h.k >= 1) burst(h, 10); } else { const g = h.t / WARN; shake = Math.max(shake, (1.5 + 5 * g) * clamp(1.15 - d / 150, 0, 1)); if (Math.random() < dt * (15 + 45 * g)) R3.puff({ x: h.x + rand(-2, 2), y: h.y + rand(-2, 2), z: 0.2, vx: 0, vy: 0, vz: rand(1, 2 + 3 * g), life: 0.9, size: 0.45, grow: 1.7, r: 0.3, g: 0.24, b: 0.17, a: 0.35 + 0.3 * g });
        if (Math.random() < dt * 16 * g) R3.puff({ x: h.x + rand(-1.5, 1.5), y: h.y + rand(-1.5, 1.5), z: 0.2, vx: rand(-1.5, 1.5), vy: rand(-1.5, 1.5), vz: rand(3, 6), life: 0.9, size: 0.13, grow: 0, r: 0.05, g: 0.05, b: 0.05, a: 1, grav: 12 }); } }      // you can tell where from way back
      if (d > 260 || h.k < 0.35) continue;
      // whoever's on it
      const full = taken(h); if (!full) for (const v of cars) { if (Math.abs(v.x - h.x) > 9 || Math.abs(v.y - h.y) > 9 || !could(v)) continue; const [x, y] = front(v); if (!(inside(h, x, y, h.r < 1.8 ? -0.5 : -0.75) || inside(h, v.x, v.y, -0.4))) continue; const sp = speed(v); if (h.r < 1.8) { if (v.bumped === h) continue; v.bumped = h; if (sp > 3) { SFX.crash(v.x, v.y, 5); if (v === car) shake = Math.max(shake, 6); } continue; }      // the little one's just a real bad bump
        if ((v.saved = Math.max(0, (v.saved || 0))) > 0) continue; if (sp > CLEAR && v.mode !== "lane") { v.air = 0.001; v.vz = 2.9; v.z = (v.z || 0) + 0.03; if (v === car) HUD.toast("cleared it"); continue; } swallow(h, v); break; }
      for (const p of people) { if (p.rig || p.away || p.hidden || p === h.him || p.limp || (p.hop || 0) > 0.15 || Math.abs((p.z || 0)) > 1 || !inside(h, p.x, p.y, 0.25)) continue; const dx = p.x - h.x || 0.01, dy = p.y - h.y, l = Math.hypot(dx, dy) || 1, e = edge(h, dx, dy) + 0.25; p.x = h.x + dx / l * e; p.y = h.y + dy / l * e; }
      if (h.guy) {
        if (d < 170 && !h.him && env.rain < 0.4 && (d > 90 || hop > 0 || NPC.hiddenSpot(h.x, h.y, 3))) { h.him = makePerson(h.x, h.y, { safe: 1, job: "stand", look: h.a + Math.PI, a: h.a + Math.PI, bend: thumbs, shirt: "#3d4a3a", pants: "#2a3142" }); people.push(h.him); }
        if (h.him) { const p = h.him; if (!people.includes(p)) h.him = null; else { p.x = h.x; p.y = h.y; p.z = -0.68; p.a = p.look = Math.atan2(me.x - p.x, -(me.y - p.y)) * (d < 40 ? 1 : 0) + (d < 40 ? 0 : h.a + Math.PI); if (d < (me === player ? 7 : 11) && speed(me) < 7 && talk <= 0 && HUD.chat(pick(HIM), 3)) talk = 14; } }
      }
      if (h.tow && !h.guest && !h.ready && d < 300 && (d > 110 || hop > 0 || NPC.hiddenSpot(h.x, h.y, 4))) { h.ready = 1; const v = h.guest = makeVehicle("pickup", h.x, h.y, h.a, { keep: 1, color: 0x14161a, driver: 0 }); v.mode = "free"; const t = pose(h, v); v.pit = { h, t: 2, hit: 1, out: 0, from: { ...t }, to: t }; Object.assign(v, t); cars.push(v); }
    }
    for (const v of cars) { if (v.saved > 0) v.saved -= dt; if (v.bumped && !inside(v.bumped, ...front(v), 1.5) && !inside(v.bumped, v.x, v.y, 1)) v.bumped = null; if (v.pit && !list.includes(v.pit.h)) v.pit = null; }
    for (const p of people) if (p.gawk) { if ((p.gawkT -= dt) < 0 || p.flee > 0 || p.down) p.gawk = null; else { const h = p.gawk; [p.x, p.y] = rim(h, p.x, p.y, 0.8); p.amp = 0; p.a = Math.atan2(h.x - p.x, -(h.y - p.y)); } }
    if (quiet() || car === player || car.pit || speed(car) < 8) return; if ((left -= dt) > 0) return; left = 1.5; const q = ahead(); if (!q) return; cave(...q); left = rand(...WAIT);
    const L = list.filter(h => h.live); if (L.length > MOST) { const h = L.filter(h => D(h, car) > 260 && !taken(h)).sort((a, b) => D(b, car) - D(a, car))[0]; if (h) { drop(h); list.splice(list.indexOf(h), 1); } }
  });
  let truck = null, line = null;
  hooks.frame.push(() => {
    const flat = new Set(); let tow = null; const eye = { x: camX, y: camY };
    for (const h of list) {
      const d = D(h, eye); if (h.live && !h.k) { if (d < SEE) { if (!h.cracks) crack(h); const g = Math.min(1, h.t / WARN) ** 0.7; h.cracks.scale.set(g, 1, g); } continue; } if (h.k > 0.7) heal(h); const on = d < SEE + (h.group ? 15 : 0) && h.k > 0; if (!on) { if (h.group && d > 300) drop(h); if (h.group) h.group.visible = false; continue; } if (!h.group) raise(h); if (h.cut !== h.k) { h.cut = h.k; if (h.k === 1) WORLD.version++; } h.group.visible = true; h.group.scale.set(h.k, 1, h.k); if (h.tow) tow = h;
      for (const c of WORLD.near(h.x, h.y, 10, 1)) for (const m of c.meshes || []) if (/^(asphalt|concrete|dirt|lawn|lot)(@|$)/.test(m.name)) flat.add(m);
    }
    if (flat.size) { if (!ground) ground = R3.scene.children.filter(m => m.isMesh && (m.material === WORLD.mats.ground || m.material === WORLD.mats.bank)); for (const m of ground) flat.add(m); }
    for (const m of early) if (!flat.has(m)) { m.renderOrder = 0; early.delete(m); } for (const m of flat) if (m.renderOrder !== -2) { m.renderOrder = -2; early.add(m); }
    if (!tow) { if (truck) truck.visible = false; return; }
    if (!truck) { truck = new THREE.Mesh(wrecker(), mats.out); truck.castShadow = true; truck.layers.enable(1); const K = kit().tube([0, 0, 0], [0, 1, 0], 0.035, LIN.dark, LIN.dark, 6); line = new THREE.Mesh(K.geo(), mats.out); truck.add(line); R3.scene.add(truck); }
    const t = tow, fx = Math.sin(t.a), fy = -Math.cos(t.a), v = t.guest && t.guest.pit ? t.guest : null; if (truck.on !== t) { truck.on = t; const q = pose(t, { x: t.x, y: t.y, a: t.a, len: VEH.pickup.len }), l = VEH.pickup.len / 2, c = Math.cos(q.nose), n = -Math.sin(q.nose); truck.tail = [q.x - fx * l * c, q.y - fy * l * c, q.z + n * l]; const T = truck.tail; truck.position.set(T[0] - fx * 5.5, 0.12, T[1] - fy * 5.5); truck.rotation.y = -(t.a + Math.PI); if (t.solid) BUMP.take(t.solid); t.solid = BUMP.put({ x: T[0] - fx * 5.5, y: T[1] - fy * 5.5, c: Math.cos(t.a), s: Math.sin(t.a), hw: 1.25, hl: 4.3, z0: 0, z1: 3.2, solid: 1 }); }
    truck.visible = true; line.visible = !!v; line.position.set(0, truck.tail[2] + 0.35, 5.5); line.scale.y = 5.2 - truck.tail[2] - 0.35;
  });
  hooks.leave.push(() => { for (const h of list) drop(h); });
  return { list, cave, dig, hold, good, inside, swallow, old, ahead, soon(s = 0) { left = s; }, get left() { return left; } };
})();
