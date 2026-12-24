// the cats. the skeleton yard gets 4, big mama gets 20, methica gets 6, and that's the count, nobody makes more of them.
// they're all one model, grown here out of a few round shapes, and the coats get painted in the shader. they sleep, loaf, wash, wander
// off and sit on things. stand still on foot and the friendly ones come over. cars scare them, and nothing can hurt them.
"use strict";
const CATS = (() => {
  // ---------------------------------------------------------------- who lives where
  // spots are [x, y, height, more], from the middle of the house. more: on = the thing they're sitting on (when it gets knocked over they
  // leave), up = how they get up there, a jump at a time, dry = out of the rain, a = which way it faces, flat = no lying down, there's no room, g = how high the
  // ground is there, a sidewalk's a little taller than a lawn
  const HOMES = [
    { n: "bones", x: -2590, y: 768, coats: ["orange", "tux", "brown", "smoke"], spots: [
      [-8, -11, 0], [-3.4, -11.8, 0], [6, -13, 0], [3, -7.5, 0], [4.6, 7.5, 0], [-11.6, 1.5, 0], [29.5, -4, 0, { g: -0.03 }], [31, 2.5, 0, { g: -0.03 }], [10.2, 2.7, 0.1, { dry: 1 }], [10.7, 6.2, 0.1, { dry: 1 }], [10.9, 0.9, 0.1, { dry: 1 }],
      [-5.9, -2.4, 0.83, { on: "trailer", up: [[-6.4, -5.2]] }], [-10, -3.3, 1.99, { on: "birdbox", up: [[-10, -5]], flat: 1, a: -1.6 }], [10.6, 2.6, 2.5, { up: [[7.8, 2.9]], a: -1.6 }]] },
    { n: "mama", x: -1783, y: -382, coats: ["calico", "orange", "black", "brown", "tux", "white", "grey", "siam", "tortie", "cow", "cream", "smoke", "orange2", "calico2", "black", "brown2", "greywhite", "tux2", "tortie", "orange"], spots: [
      ...[[20.7, -18.5], [20.9, -13.4], [20.6, -11], [20.9, -5.6], [20.7, -3.7], [20.8, 2.6], [20.5, 4.6], [20.9, 13], [20.6, 15.6]].map(([x, y]) => [x, y, 0, { g: 0.135 }]), [19.6, 8.9, 0], [17.4, 10.5, 0], [16.2, 8.7, 0], [15, 10, 0], [18.7, -2.7, 0], [12, -2.6, 0], [17.5, 18, 0], [11, 18.5, 0, { g: -0.03 }],
      [8.9, 9, 0, { dry: 1 }], [7.4, 10.5, 0, { dry: 1 }], [7.3, 8.6, 0, { dry: 1 }], [8.7, 10.7, 0, { dry: 1 }], [11, 9.7, 1.4, { on: "carcover", up: [[14.6, 9.9]] }], [12.2, 9.7, 1.41, { on: "carcover", up: [[14.6, 9.4]] }],
      ...[[7.6, -3.6], [8.7, -0.7], [7.7, 1.5], [8.8, 3.6], [9.2, -4.2], [7.2, -1.6], [9, 1.9], [7.2, 3.8]].map(([x, y]) => [x, y, 0.32, { dry: 1, up: [[10.6, -2.6]] }]), [7.6, -2.4, 3.49, { up: [[11, -2.6]] }], [7.4, 0.4, 3.52, { up: [[11, -2.6]] }], [8, 2.6, 3.43, { up: [[11, -2.6]] }],
      ...[[7.4, 9], [8.8, 10.3], [6.4, 10.6]].map(([x, y]) => [x, y, 2.62, { on: "carport", r: 3.5, up: [[11, 11.5]] }]), ...[[0, -7], [0, -4], [0, -0.5], [0, 3], [0, 6]].map(([x, y]) => [x, y, 6.36, { up: [[11, -2.6], [7.6, -1, 3.5]] }])] },
    { n: "methica", x: -1842, y: -676, busy: 1, coats: ["black", "grey", "siam", "orange2", "cow", "tortie"], spots: [
      [4, -20, 0], [6.2, -14.5, 0], [10.4, -12, 0], [3.4, -25, 0], ...[[-6, -9], [-2.5, -12], [12.4, 1]].map(([x, y]) => [x, y, 0, { g: -0.03 }]), [3.4, -9, 0, { dry: 1 }], [6, -9.8, 0, { dry: 1 }], [4.6, -7.8, 0, { dry: 1 }], [7.4, -10.2, 0, { dry: 1 }],
      [7.4, -8.4, 1.17, { on: "grill", up: [[6.2, -9.4]], flat: 1, dry: 1 }], [-10.4, 2.4, 1.32, { on: "propane", up: [[-10.6, 4.2]], flat: 1 }], [-11.6, -2, 1.1, { on: "unit", up: [[-13.2, -2.6]] }], [5.55, -10, 4.49, { up: [[10.6, -10.2]] }], ...[-3, 5].map(x => [x, 0, 5.07, { up: [[10.6, -10.2], [5.55, -7, 4.6]] }])] },
  ];
  // color, second color, kind (0 plain, 1 tabby, 2 patches, 3 dark face and feet), how much white, eyes
  const OR = [0.6, 0.255, 0.075], OR2 = [0.32, 0.105, 0.025], BK = [0.022, 0.02, 0.021], WH = [0.76, 0.73, 0.68], GOLD = 0, GREEN = 1, BLUE = 2;
  const COATS = {
    orange: [OR, OR2, 1, 0.1, GOLD], orange2: [OR, OR2, 1, 0.75, GREEN], cream: [[0.72, 0.5, 0.29], [0.55, 0.33, 0.16], 1, 0.4, GOLD], black: [BK, BK, 0, 0, GOLD], tux: [BK, BK, 0, 0.7, GREEN], tux2: [BK, BK, 0, 0.5, GOLD], white: [WH, WH, 0, 0, BLUE],
    grey: [[0.29, 0.27, 0.25], [0.06, 0.056, 0.053], 1, 0, GREEN], greywhite: [[0.29, 0.28, 0.27], [0.07, 0.066, 0.065], 1, 0.8, GOLD], brown: [[0.33, 0.235, 0.14], [0.055, 0.038, 0.025], 1, 0, GREEN], brown2: [[0.33, 0.235, 0.14], [0.055, 0.038, 0.025], 1, 0.65, GOLD], smoke: [[0.135, 0.145, 0.165], [0.1, 0.11, 0.13], 0, 0, GOLD],
    siam: [[0.68, 0.57, 0.42], [0.055, 0.036, 0.028], 3, 0, BLUE], calico: [OR, BK, 2, 0.85, GREEN], calico2: [OR, BK, 2, 0.6, GOLD], tortie: [OR2, BK, 2, 0, GOLD], cow: [WH, BK, 2, 0, GREEN],
  };

  // ---------------------------------------------------------------- the cat
  // standing up, facing -z, life size in meters. bones: 0 hips, 1 back, 2 chest, 3 neck, 4 head, 5 to 9 tail, then 3 for each leg, front ones first
  const TAIL = i => [0, 0.25 - i * 0.002, 0.165 + i * 0.066], J = [[0, 0.225, 0.12], [0, 0.225, 0.045], [0, 0.225, -0.04], [0, 0.25, -0.11], [0, 0.3, -0.175], ...[0, 1, 2, 3, 4].map(TAIL)], PAR = [-1, 0, 1, 2, 3, 0, 5, 6, 7, 8], B = 22, SHAPES = [];
  {
    const s = (bone, a, b, ra, rb, k = 0.02, fat = 1) => SHAPES.push({ bone, a, d: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ra, rb, k, fat });
    s(0, [0, 0.223, 0.125], [0, 0.222, 0.06], 0.064, 0.065, 0.02, 1.08); s(1, [0, 0.222, 0.06], [0, 0.22, -0.02], 0.065, 0.063, 0.02, 1.08); s(2, [0, 0.22, -0.02], [0, 0.222, -0.09], 0.063, 0.06, 0.02, 1.1); s(3, [0, 0.24, -0.1], [0, 0.292, -0.165], 0.052, 0.043, 0.024);
    s(4, [0, 0.32, -0.19], [0, 0.316, -0.2], 0.046, 0.045, 0.02, 0.96); for (const k of [-1, 1]) { s(4, [k * 0.017, 0.305, -0.21], [k * 0.013, 0.303, -0.22], 0.029, 0.025, 0.014); s(4, [k * 0.008, 0.2965, -0.232], [k * 0.007, 0.2965, -0.239], 0.0145, 0.0125, 0.007); } s(4, [0, 0.287, -0.222], [0, 0.287, -0.23], 0.013, 0.011, 0.008);
    for (let i = 0; i < 5; i++) s(5 + i, TAIL(i), TAIL(i + 1), 0.021 - i * 0.0014, 0.0196 - i * 0.0014, 0.012);
    for (const [q, k] of [[10, -1], [13, 1]]) { const x = k * 0.036; J.push([x, 0.2, -0.095], [x, 0.125, -0.083], [x, 0.042, -0.1]); PAR.push(2, q, q + 1); s(q, [x * 0.9, 0.2, -0.092], [x, 0.125, -0.083], 0.036, 0.0195, 0.018); s(q + 1, [x, 0.125, -0.083], [x, 0.045, -0.1], 0.0195, 0.0135, 0.008); s(q + 2, [x, 0.042, -0.1], [x, 0.0155, -0.114], 0.0135, 0.0165, 0.008); }
    for (const [q, k] of [[16, -1], [19, 1]]) { const x = k * 0.04; J.push([x, 0.205, 0.115], [x, 0.137, 0.098], [x, 0.058, 0.168]); PAR.push(0, q, q + 1); s(q, [x * 0.88, 0.205, 0.118], [x, 0.14, 0.1], 0.05, 0.031, 0.02); s(q + 1, [x, 0.137, 0.1], [x, 0.06, 0.166], 0.028, 0.0135, 0.01); s(q + 2, [x, 0.056, 0.166], [x, 0.0155, 0.128], 0.013, 0.0155, 0.008); s(q + 2, [x, 0.0155, 0.128], [x, 0.0155, 0.112], 0.0155, 0.016, 0.008); }
  }
  // how far from the skin, every shape blended into the next. fat makes the skinny parts survive the rough version
  const far = new Float32Array(SHAPES.length);
  function skin(x, y, z, plump) {
    let r = 9; for (let i = 0; i < SHAPES.length; i++) { const s = SHAPES[i], [ax, ay, az] = s.a, [bx, by, bz] = s.d, px = x - ax, py = y - ay, pz = z - az, t = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))), dx = (px - bx * t) * s.fat, dy = py - by * t, dz = pz - bz * t, d = Math.sqrt(dx * dx + dy * dy + dz * dz) - (s.ra + (s.rb - s.ra) * t) - plump; far[i] = d; const h = Math.max(0, s.k - Math.abs(r - d)) / s.k; r = Math.min(r, d) - h * h * s.k * 0.25; } return r;
  }
  // a net pulled tight around it: one point in every little cube the skin runs through
  function grow(h, plump) {
    const x0 = -0.09, y0 = -0.012, z0 = -0.27, nx = Math.ceil(0.18 / h) + 1, ny = Math.ceil(0.39 / h) + 1, nz = Math.ceil(0.8 / h) + 1, F = new Float32Array(nx * ny * nz).fill(1), at = (i, j, k) => i + nx * (j + ny * k), S = 4;
    for (let k = 0; k < nz; k += S) for (let j = 0; j < ny; j += S) for (let i = 0; i < nx; i += S) { const c = skin(x0 + (i + 1.5) * h, y0 + (j + 1.5) * h, z0 + (k + 1.5) * h, plump); if (Math.abs(c) > h * 4.5) { if (c < 0) for (let c_ = k; c_ < Math.min(nz, k + S); c_++) for (let b = j; b < Math.min(ny, j + S); b++) for (let a = i; a < Math.min(nx, i + S); a++) F[at(a, b, c_)] = -1; continue; } for (let c_ = k; c_ < Math.min(nz, k + S); c_++) for (let b = j; b < Math.min(ny, j + S); b++) for (let a = i; a < Math.min(nx, i + S); a++) F[at(a, b, c_)] = skin(x0 + a * h, y0 + b * h, z0 + c_ * h, plump); }
    const id = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], K = [], W = [], G = [], T = [];
    const add = (x, y, z, n, tag, bone = -1) => { P.push(x, y, z); N.push(...n); G.push(tag); if (bone >= 0) { K.push(bone, 0, 0, 0); W.push(255, 0, 0, 0); return; } skin(x, y, z, plump); const least = Math.min(...far), w = new Map(); SHAPES.forEach((s, i) => { const v = Math.exp(-(far[i] - least) / 0.0095); if (v > 0.03) w.set(s.bone, Math.max(w.get(s.bone) || 0, v)); }); const l = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = l.reduce((a, b) => a + b[1], 0); let left = 255; for (let i = 0; i < 4; i++) { const v = l[i] ? Math.round(l[i][1] / sum * 255) : 0, q = Math.min(left, v); K.push(l[i] ? l[i][0] : 0); W.push(q); left -= q; } W[W.length - 4] += left; };
    for (let k = 0; k + 1 < nz; k++) for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) {
      let n = 0, x = 0, y = 0, z = 0; for (let e = 0; e < 12; e++) { const ax = e >> 2, u = e & 1, v = e >> 1 & 1, a = ax === 0 ? [0, u, v] : ax === 1 ? [u, 0, v] : [u, v, 0], b = [...a]; b[ax] = 1; const p = F[at(i + a[0], j + a[1], k + a[2])], q = F[at(i + b[0], j + b[1], k + b[2])]; if (p < 0 === q < 0) continue; const t = p / (p - q); x += a[0] + (b[0] - a[0]) * t; y += a[1] + (b[1] - a[1]) * t; z += a[2] + (b[2] - a[2]) * t; n++; }
      if (!n) continue; const X = x0 + (i + x / n) * h, Y = y0 + (j + y / n) * h, Z = z0 + (k + z / n) * h, e = 0.002, g = [skin(X + e, Y, Z, plump) - skin(X - e, Y, Z, plump), skin(X, Y + e, Z, plump) - skin(X, Y - e, Z, plump), skin(X, Y, Z + e, plump) - skin(X, Y, Z - e, plump)], l = Math.hypot(...g) || 1; id[at(i, j, k)] = P.length / 3; add(X, Y, Z, g.map(v => v / l), 0);
    }
    const quad = (a, b, c, d, flip) => { if (Math.min(a, b, c, d) < 0) return; flip ? T.push(a, c, b, a, d, c) : T.push(a, b, c, a, c, d); };
    for (let k = 1; k + 1 < nz; k++) for (let j = 1; j + 1 < ny; j++) for (let i = 1; i + 1 < nx; i++) { const p = F[at(i, j, k)] < 0; if (p !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !p); if (p !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !p); if (p !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !p); }
    face(add, T, () => P.length / 3, plump > 0);
    const g = new THREE.BufferGeometry(), A = (n, a, s, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, s, norm)); A("position", new Float32Array(P), 3); A("normal", new Float32Array(N), 3); A("skI", new Uint8Array(K), 4); A("skW", new Uint8Array(W), 4, true); A("tag", new Uint8Array(G), 1); g.setIndex(T); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.2, 0.1), 0.6); return g;
  }
  // ears, eyes, nose and whiskers. 1 left eye, 2 right eye, 3 nose, 4 whiskers, 5 inside of an ear, 6 outside of one
  function face(add, T, n, rough) {
    const unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
    for (const k of [-1, 1]) {
      const base = [[0.011, 0.355, -0.196], [0.029, 0.356, -0.204], [0.046, 0.334, -0.187], [0.031, 0.347, -0.172]].map(([x, y, z]) => [k * x, y, z]), tip = [k * 0.041, 0.396, -0.181];
      for (let i = 0; i < 4; i++) { const a = base[i], b = base[(i + 1) % 4], tag = i === 0 || i === 1 ? 5 : 6, out = unit([(a[0] + b[0]) / 2 - k * 0.03, 0.012, (a[2] + b[2]) / 2 + 0.188]), s = n(); for (const p of [a, b, tip]) add(...p, out, tag, 4); T.push(s, s + 1, s + 2); }
      { let z = -0.27; while (skin(k * 0.0205, 0.3225, z, 0) > 0) z += 0.0005; const c = [k * 0.0205, 0.3225, z + 0.001], f = unit([k * 0.42, 0.1, -1]), r = unit([-f[2], 0, f[0]]), u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]].map(v => -v), m = rough ? 6 : 12, s = n(), at = (a, b, d) => [0, 1, 2].map(i => c[i] + r[i] * a + u[i] * b + f[i] * d); add(...at(0, 0, 0.006), f, k < 0 ? 1 : 2, 4); for (let i = 0; i < m; i++) { const q = i / m * Math.PI * 2, x = Math.cos(q), y = Math.sin(q); add(...at(x * 0.0128, y * 0.0112 + x * k * 0.0025, -0.003), unit(f.map((v, i) => v + r[i] * x * 0.6 + u[i] * y * 0.6)), k < 0 ? 1 : 2, 4); T.push(s, s + 1 + i, s + 1 + (i + 1) % m); } }
      if (!rough) for (let i = 0; i < 4; i++) { const s = n(), y = 0.299 - i * 0.003, a = 0.25 - i * 0.2; for (const p of [[k * 0.014, y, -0.245], [k * 0.014, y - 0.0008, -0.2445], [k * 0.064, y + 0.012 * a - 0.002, -0.232 + i * 0.006]]) add(...p, [0, 1, 0], 4, 4); T.push(s, s + 1, s + 2); }
    }
    const s = n(); for (const p of [[-0.0055, 0.3065, -0.2465], [0.0055, 0.3065, -0.2465], [0, 0.2995, -0.2535], [0, 0.309, -0.25]]) add(...p, [0, 0.3, -0.95], 3, 4); T.push(s, s + 1, s + 2, s, s + 3, s + 1);
  }

  // ---------------------------------------------------------------- drawing it
  const MAX = Math.max(...HOMES.map(h => h.coats.length)), W = B * 3, bones = new Float32Array(W * MAX * 4); let tex = null, near = null, rough = null;
  const VERT = `
attribute vec4 skI, skW, iC; attribute float tag, iR; attribute vec3 iA, iB; varying vec3 vP, vA, vB; varying vec4 vC; varying float vTag; uniform sampler2D uBones;
mat4 bone(float b) { int x = int(b + .5) * 3, y = int(iR + .5); vec4 r = texelFetch(uBones, ivec2(x, y), 0), s = texelFetch(uBones, ivec2(x + 1, y), 0), t = texelFetch(uBones, ivec2(x + 2, y), 0); return mat4(r.x, s.x, t.x, 0., r.y, s.y, t.y, 0., r.z, s.z, t.z, 0., r.w, s.w, t.w, 1.); }
mat4 skin() { return bone(skI.x) * skW.x + bone(skI.y) * skW.y + bone(skI.z) * skW.z + bone(skI.w) * skW.w; }`;
  const COAT = `
float h31(vec3 p) { p = fract(p * vec3(.1031, .103, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float fur(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.); return mix(mix(mix(h31(i), h31(i + e.yxx), f.x), mix(h31(i + e.xyx), h31(i + e.yyx), f.x), f.y), mix(mix(h31(i + e.xxy), h31(i + e.yxy), f.x), mix(h31(i + e.xyy), h31(i + e.yyy), f.x), f.y), f.z); }
vec3 coat() {
  vec3 p = vP, s = p + vC.z * 7.; float tail = smoothstep(.17, .2, p.z), head = smoothstep(-.15, -.18, p.z) * smoothstep(.27, .28, p.y), leg = smoothstep(.17, .13, p.y), n = fur(s * 26.), hair = fur(vec3(s.xy * 420., s.z * 110.));
  if (vTag > 2.5 && vTag < 3.5) return vA.r < .1 ? vec3(.03, .024, .024) : vec3(.42, .17, .15); if (vTag > 3.5 && vTag < 4.5) return vec3(.62);
  if (vTag > .5 && vTag < 2.5) {      // a slit when it's bright, big and round at night
    vec2 q = vec2((abs(p.x) - .0205) * 1.09, p.y - .3225); float w = mix(.0024, .0078, uNight), d = length(q / vec2(w, .0092)); vec3 c = vC.w < .5 ? vec3(.62, .36, .05) : vC.w < 1.5 ? vec3(.3, .46, .12) : vec3(.16, .36, .66); return mix(vec3(.008), c, smoothstep(.85, 1.1, d)) * smoothstep(.0132, .0112, length(q));
  }
  vec3 c = vA; if (vC.x > .5 && vC.x < 1.5) {
    float body = sin(p.z * 172. + abs(p.x) * 34. + (n - .5) * 7.5 + vC.z) - .55 * fur(s * 60.) + .1, band = sin(p.y * 210. + (n - .5) * 2.5), ring = sin(p.z * 105. + vC.z), top = sin(abs(p.x) * 330. + p.y * 40. + 1.) * smoothstep(.325, .335, p.y), k = mix(mix(mix(body, band, leg), ring, tail), top, head);
    c = mix(vA, vB, smoothstep(.05, .55, k) * (.3 + .38 * smoothstep(.17, .27, p.y) + .2 * tail)); c = mix(c, vB, smoothstep(.016, .006, abs(p.x)) * smoothstep(.255, .275, p.y) * (1. - head) * .7); c = mix(c, vB, smoothstep(.45, .48, p.z)); c = mix(c, vA * 1.35, smoothstep(.2, .165, p.y) * (1. - leg) * .5);
  } else if (vC.x > 1.5 && vC.x < 2.5) c = mix(vA, vB, smoothstep(.47, .53, fur(s * 11.) * .75 + fur(s * 27.) * .25));
  else if (vC.x > 2.5) { float k = max(max(smoothstep(.2, .3, p.z), smoothstep(.11, .04, p.y)), max(smoothstep(.052, .026, length(p - vec3(0., .302, -.236))), step(4.5, vTag))); c = mix(vA, vB, k * .95); }
  if (vC.y > .02) {      // white: feet first, then the bib and the chin, then up the sides
    float w = vC.y, e = (n - .5) * .05, paw = smoothstep(.008, -.008, p.y - .02 - w * .085 + e), bib = smoothstep(.012, -.012, p.y - .1 - w * .125 + e + abs(p.x) * .4) * smoothstep(.16, .1, p.z), front = smoothstep(.02, -.01, p.z + .165 - w * .02 + e) * smoothstep(.03 + w * .012, .018, abs(p.x)) * smoothstep(.312, .302, p.y), blaze = smoothstep(.011 * w, .002, abs(p.x) - max(0., .318 - p.y) * .5) * step(.6, w) * smoothstep(-.2, -.22, p.z) * smoothstep(.36, .34, p.y);
    c = mix(c, vec3(.76, .73, .68), clamp(max(max(paw, bib * step(.35, w)), max(front, blaze)), 0., 1.) * (1. - tail * step(p.z, .44)) * step(vTag, 4.5)); }
  if (vTag > 4.5 && vTag < 5.5) c = mix(c, vec3(.34, .19, .16), .55);
  return c * (.8 + .36 * hair) * (.9 + .2 * n);
}`;
  function dress(sh) { sh.uniforms.uBones = { value: tex }; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + VERT).replace("#include <beginnormal_vertex>", "vec3 objectNormal = mat3(skin()) * normal;").replace("#include <begin_vertex>", "vec3 transformed = (skin() * vec4(position, 1.)).xyz; vP = position; vA = iA; vB = iB; vC = iC; vTag = tag;"); }
  function init() {
    tex = new THREE.DataTexture(bones, W, MAX, THREE.RGBAFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
    const mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.88, side: THREE.DoubleSide }), { folk: 1, cat: 1 }), was = mat.onBeforeCompile, depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); depth.onBeforeCompile = dress;
    mat.onBeforeCompile = (sh, r) => { was(sh, r); dress(sh); sh.fragmentShader = sh.fragmentShader.replace("varying vec3 vTint;", "varying vec3 vP, vA, vB; varying vec4 vC; varying float vTag;\n" + COAT).replace("diffuseColor.rgb *= vTint;", "diffuseColor.rgb = coat();").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nif (vTag > .5 && vTag < 2.5) totalEmissiveRadiance += diffuseColor.rgb * uNight * 1.6;"); };
    const at = [["iR", 1], ["iC", 4], ["iA", 3], ["iB", 3]]; [near, rough] = [grow(0.0105, 0), grow(0.0205, 0.0025)].map(g => { const m = R3.inst(g, mat, MAX, at); m.customDepthMaterial = depth; return m; });
  }

  // ---------------------------------------------------------------- standing, sitting and everything else
  // hy, hz: hips up and back. pi: nose up. be, ya: back bends and turns. np, ny, hp, lk, tl: neck, head. tp, tc, ty, tw: tail up and down, then sideways, at the
  // root and at every joint. f: front feet, b: back feet, how far back from the shoulder or hip and how high. fp, bp: feet folded. ro: rolled over
  const KEYS = ["hy", "hz", "pi", "be", "ya", "np", "ny", "hp", "lk", "tl", "tp", "tc", "ty", "tw", "f1", "g1", "f2", "g2", "fp", "b1", "c1", "b2", "c2", "bp", "ro"], NK = KEYS.length, I = Object.fromEntries(KEYS.map((k, i) => [k, i]));
  const STAND = { hy: 0.225, tp: 0.75, tc: -0.24, f1: -0.005, g1: 0.042, f2: -0.005, g2: 0.042, b1: 0.053, c1: 0.058, b2: 0.053, c2: 0.058 }, pose = o => { const q = { ...STAND, ...o }; return Float32Array.from(KEYS, k => q[k] || 0); };
  const SIT = { hy: 0.086, hz: -0.02, pi: 0.8, be: -0.14, np: -0.2, hp: -0.3, tp: -0.42, tc: -0.08, ty: 0.45, tw: 0.52, b1: 0.03, c1: 0.02, b2: 0.03, c2: 0.02, bp: 0.67 };
  const LOW = { hy: 0.08, tp: 0.18, tc: -0.045, f1: 0.045, g1: 0.018, f2: 0.045, g2: 0.018, fp: 1.3, b1: 0.03, c1: 0.02, b2: 0.03, c2: 0.02, bp: 0.67 };
  const POSE = {
    stand: pose({}), happy: pose({ tp: -1.35, tc: 0.07 }), sit: pose(SIT), wash: pose({ ...SIT, np: -0.45, hp: -0.55, g1: 0.17, f1: -0.055, fp: 0.9 }), loaf: pose({ ...LOW, np: 0.12, ty: 0.55, tw: 0.62 }), sphinx: pose({ ...LOW, np: 0.2, f1: -0.075, f2: -0.075, fp: 1.35, ty: 0.3, tw: 0.3 }),
    curl: pose({ ...LOW, hy: 0.072, ya: 0.8, ny: 0.75, np: -0.42, hp: -0.25, tl: 0.35, ty: -0.75, tw: -0.5, tp: 0.12 }), flop: pose({ ro: 1.42, be: 0.06, np: -0.1, f1: -0.05, g1: 0.05, f2: -0.02, g2: 0.06, fp: -0.3, b1: 0.1, c1: 0.06, b2: 0.075, c2: 0.075, tp: 0.05, tc: 0.05, tw: 0.12, ya: 0.1 }),
    stretch: pose({ hy: 0.232, pi: -0.5, be: 0.03, np: 0.4, hp: 0.3, f1: -0.115, f2: -0.105, g1: 0.03, g2: 0.03, fp: 0.9, b1: 0.06, b2: 0.06, tp: -0.9, tc: 0.05 }), scared: pose({ hy: 0.236, be: -0.16, pi: 0.16, np: -0.1, tp: -1.25, tc: 0.03 }), jump: pose({ pi: 0.35, f1: -0.09, g1: 0.12, f2: -0.09, g2: 0.13, fp: 0.7, b1: 0.12, c1: 0.05, b2: 0.12, c2: 0.05, tp: 0.2, tc: 0 }),
  };
  const D = new Float32Array(NK), M = Array.from({ length: B }, () => new Float32Array(9)), Q = J.map(() => [0, 0, 0]), LEN = (a, b) => Math.hypot(J[b][1] - J[a][1], J[b][2] - J[a][2]), ANG = (a, b) => Math.atan2(J[b][2] - J[a][2], J[b][1] - J[a][1]), LEGS = [[10, "f1", "g1", -1], [13, "f2", "g2", -1], [16, "b1", "c1", 1], [19, "b2", "c2", 1]].map(([q, a, b, s]) => ({ q, a: I[a], b: I[b], s, l1: LEN(q, q + 1), l2: LEN(q + 1, q + 2), t1: ANG(q, q + 1), t2: ANG(q + 1, q + 2) }));
  // turned around y, then x, then z, on top of whatever it hangs from
  function turn(o, p, y, x, z = 0) { const cy = Math.cos(y), sy = Math.sin(y), cx = Math.cos(x), sx = Math.sin(x), cz = Math.cos(z), sz = Math.sin(z), l = [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx, cx * sz, cx * cz, -sx, -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx]; if (!p) return o.set(l); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = p[r * 3] * l[c] + p[r * 3 + 1] * l[3 + c] + p[r * 3 + 2] * l[6 + c]; }
  const joint = (i, p) => { const m = M[p], a = J[i], b = J[p], x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; for (let r = 0; r < 3; r++) Q[i][r] = Q[p][r] + m[r * 3] * x + m[r * 3 + 1] * y + m[r * 3 + 2] * z; };
  function bend(row, P, side) {
    const g = k => P[I[k]]; Q[0][0] = 0; Q[0][1] = g("hy"); Q[0][2] = J[0][2] + g("hz"); turn(M[0], null, 0, g("pi")); const ya = g("ya") * side;
    joint(1, 0); turn(M[1], M[0], ya, g("be")); joint(2, 1); turn(M[2], M[1], ya, g("be")); joint(3, 2); turn(M[3], M[2], g("ny") * side + g("lk") * 0.4, g("np")); joint(4, 3); turn(M[4], M[3], g("lk") * 0.6, g("hp"), g("tl") * side);
    for (let i = 5; i < 10; i++) { joint(i, PAR[i]); const first = i === 5, y = (first ? g("ty") : g("tw")) * side, x = first ? g("tp") : g("tc"); if (first) { turn(M[i], M[0], 0, x); turn(TM, M[i], y, 0); M[i].set(TM); } else turn(M[i], M[i - 1], y, x); }
    for (const L of LEGS) {      // the feet go where they're told and the knees work it out
      const p = PAR[L.q], q = L.q; joint(q, p); const s = Q[q], y = P[L.b] - s[1], z = P[L.a], d = clamp(Math.hypot(y, z), Math.abs(L.l1 - L.l2) + 0.002, L.l1 + L.l2 - 0.0005), to = Math.atan2(z, y), a1 = to + L.s * Math.acos(clamp((L.l1 * L.l1 + d * d - L.l2 * L.l2) / (2 * L.l1 * d), -1, 1)), kz = Math.sin(a1) * L.l1, ky = Math.cos(a1) * L.l1, a2 = Math.atan2(Math.sin(to) * d - kz, Math.cos(to) * d - ky), yaw = Math.atan2(M[p][2], M[p][8]);
      turn(M[q], null, yaw, a1 - L.t1); turn(M[q + 1], null, yaw, a2 - L.t2); turn(M[q + 2], null, yaw, q < 16 ? g("fp") : g("bp")); joint(q + 1, q); joint(q + 2, q + 1);
    }
    const o = row * W * 4; for (let b = 0; b < B; b++) { const m = M[b], j = J[b], k = o + b * 12; for (let r = 0; r < 3; r++) { bones[k + r * 4] = m[r * 3]; bones[k + r * 4 + 1] = m[r * 3 + 1]; bones[k + r * 4 + 2] = m[r * 3 + 2]; bones[k + r * 4 + 3] = Q[b][r] - m[r * 3] * j[0] - m[r * 3 + 1] * j[1] - m[r * 3 + 2] * j[2]; } }
  }
  const TM = new Float32Array(9), GAITS = { walk: [0, 0.5, 0.75, 0.25], run: [0, 0.12, 0.55, 0.67] };
  // where every part is headed right now. dt later it's most of the way there
  function shape(c, dt) {
    const now = U.uT.value + c.seed * 40, sway = Math.sin(now * 1.3), T = POSE[c.st === "hop" ? "jump" : c.v > 0.08 ? (c.come || c.v < 1.6 && c.nice > 0.6 ? "happy" : "stand") : c.pose]; D.set(T);
    if (c.st !== "hop" && c.v > 0.08) {
      const run = clamp((c.v - 2) / 2, 0, 1), st = lerp(0.055, 0.1, run) * Math.min(1, c.v * 2), s = c.size, G = run > 0.5 ? GAITS.run : GAITS.walk; c.ph = (c.ph + c.v / s * dt / (st * 2 / lerp(0.66, 0.4, run))) % 1;
      LEGS.forEach((L, i) => { const t = (c.ph + G[i]) % 1, on = lerp(0.66, 0.4, run), k = t < on ? t / on : (t - on) / (1 - on); D[L.a] += t < on ? lerp(-st, st, k) : lerp(st, -st, k * k * (3 - 2 * k)); if (t >= on) D[L.b] += Math.sin(k * Math.PI) * lerp(0.03, 0.055, run); }); const f = Math.sin(c.ph * TAU);
      D[I.hy] += run * f * 0.014 - 0.006; D[I.pi] += run * f * 0.13; D[I.be] -= run * f * 0.13; D[I.np] -= 0.1 + run * 0.1; D[I.hp] += 0.08; D[I.tw] += Math.sin(c.ph * TAU) * 0.05; if (run > 0.3) { D[I.tp] = 0.05; D[I.tc] = -0.06; }
    } else {
      const asleep = c.pose === "curl" || c.pose === "flop" && c.deep, breath = Math.sin(now * (asleep ? 1.2 : 1.9)); D[I.be] += breath * 0.012; if (!asleep) { D[I.lk] += c.pose === "wash" ? 0 : c.look; D[I.hp] += c.pose === "wash" ? Math.sin(now * 9) * 0.13 : Math.sin(now * 0.31) * 0.05 + (c.pose === "flop" ? 0 : c.lookUp); if (c.pose === "wash") D[I.g1] += Math.sin(now * 9 + 1) * 0.012; D[I.tw] += sway * (c.pose === "flop" ? 0.13 : 0.05); } if (c.rub) { D[I.tl] += Math.sin(now * 2.2) * 0.5; D[I.lk] += Math.sin(now * 1.1) * 0.3; }
    }
    const k = 1 - Math.exp(-dt * (c.st === "hop" ? 16 : c.v > 0.08 ? 22 : c.v0 > 0 ? 9 : 4.5)); for (let i = 0; i < NK; i++) c.P[i] += (D[i] - c.P[i]) * k;
  }

  // ---------------------------------------------------------------- what's on their mind
  let home = null, checkT = 0, meowT = 3, still = 0; const cats = [], pick1 = l => l[Math.random() * l.length | 0], fine = (x, y) => !buildingAt(x, y) && !inWater(x, y);
  const ground = (x, y, g = 0.06) => { const k = kerbAt(x, y); return k ? 0.105 + CURB * k : groundAt(x, y, 0).road ? 0.105 : g; };
  const wet = () => env.rain > 0.25, spotAt = (h, s) => ({ x: h.x + s[0], y: h.y + s[1], z: s[2], ...(s[3] || {}), s, r_: Math.random() + (s[3] && s[3].dry && !wet() ? 0.55 : 0) });
  const standing = s => !s.on || YARD.KINDS.includes(s.on) && !BUMP.DIM[s.on] || BUMP.near(s.x, s.y, s.r || 0.3).some(e => e.k === s.on), free = (c, s) => !cats.some(o => o !== c && o.spot && o.spot.s === s.s) && standing(s) && (!wet() || s.dry);
  const rest = (c, s) => pick1(s.flat ? ["sit", "sit", "loaf", "wash"] : env.hour < 6 || env.hour > 22 ? ["curl", "loaf", "sit", "sphinx"] : home.busy ? ["sit", "wash", "stretch", "sphinx", "sit"] : ["curl", "curl", "flop", "flop", "loaf", "sit", "sit", "wash", "sphinx"]);
  const settle = (c, s) => { c.st = "rest"; c.v = 0; c.spot = s; c.path = null; c.come = 0; c.pose = rest(c, s); c.deep = Math.random() < 0.6; c.t = home.busy ? rand(2, 9) : rand(9, 40); if (s.a !== undefined) c.ta = s.a + rand(-0.4, 0.4); else c.ta = c.a + rand(-0.8, 0.8); };
  function move(h) {
    cats.length = 0; home = h; if (!h) return; if (!near) init(); const l = h.spots.map(s => spotAt(h, s)).sort((a, b) => a.r_ - b.r_);
    h.coats.forEach((k, i) => { const c = { id: i, coat: COATS[k], seed: Math.random(), size: 1.5 * rand(0.9, 1.08), side: Math.random() < 0.5 ? 1 : -1, nice: Math.random(), x: h.x, y: h.y, z: 0, a: rand(0, TAU), v: 0, v0: 0, ph: Math.random(), look: 0, lookUp: 0, hi: rand(0.95, 1.5), P: new Float32Array(NK) }; const s = l.find(s => free(c, s)) || l[i % l.length]; c.x = s.x; c.y = s.y; cats.push(c); settle(c, s); c.a = c.ta; c.z = s.z || ground(c.x, c.y, s.g); c.t *= Math.random(); c.P.set(POSE[c.pose]); });
  }
  const clear = (x, y, X, Y) => { const n = Math.ceil(Math.hypot(X - x, Y - y) / 0.6) || 1; for (let i = 1; i <= n; i++) if (!fine(lerp(x, X, i / n), lerp(y, Y, i / n))) return false; return true; };
  // straight there if nothing's in the way. if there is, around it, over a grid of points 4 m apart that gets worked out once per house
  const G = 4, S = 17, HALF = 8; let grid = null;
  function way(x, y, X, Y) {
    if (clear(x, y, X, Y)) return [{ x: X, y: Y }];
    const at = i => ({ x: home.x + (i % S - HALF) * G, y: home.y + ((i / S | 0) - HALF) * G });
    if (!grid || grid.home !== home) { grid = { home, next: [] }; for (let i = 0; i < S * S; i++) { const a = at(i), l = grid.next[i] = []; if (fine(a.x, a.y)) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const c = i % S + u, r = (i / S | 0) + v; if (c < 0 || r < 0 || c >= S || r >= S) continue; const b = at(c + r * S); if (clear(a.x, a.y, b.x, b.y)) l.push(c + r * S); } } }
    const from = new Int16Array(S * S).fill(-1), q = [], near_ = (i, x, y, d) => { const p = at(i); return Math.hypot(p.x - x, p.y - y) < d && fine(p.x, p.y) && clear(x, y, p.x, p.y); }; for (let i = 0; i < S * S; i++) if (near_(i, x, y, 6)) { from[i] = i; q.push(i); }
    for (let k = 0; k < q.length; k++) { const i = q[k]; if (near_(i, X, Y, 6)) { const l = [{ x: X, y: Y }]; for (let j = i; ; j = from[j]) { l.unshift(at(j)); if (from[j] === j) break; } const out = []; let a = { x, y }; for (let n = 0; n < l.length;) { let m = l.length - 1; while (m > n && !clear(a.x, a.y, l[m].x, l[m].y)) m--; out.push(a = l[m]); n = m + 1; } return out; } for (const j of grid.next[i]) if (from[j] < 0) { from[j] = i; q.push(j); } }
    return null;
  }
  // the way there: jump down, walk, jump up. around the house if it has to
  function send(c, s, fast) {
    const path = [], here = c.spot, X = home.x, Y = home.y; let x = c.x, y = c.y; if (c.z > 0.25) { const l = here && here.up && c.st === "rest" ? [...here.up].reverse() : [[c.x + 0.8 - X, c.y - Y]]; for (const u of l) path.push({ hop: 1, x: x = X + u[0], y: y = Y + u[1], z: u[2] || 0 }); }
    const e = s.up ? [X + s.up[0][0], Y + s.up[0][1]] : [s.x, s.y]; const w = way(x, y, e[0], e[1]); if (!w) return false; path.push(...w); if (s.up) for (const u of [...s.up.slice(1).map(u => [X + u[0], Y + u[1], u[2]]), [s.x, s.y, s.z]]) path.push({ hop: 1, x: u[0], y: u[1], z: u[2] }); c.path = path; c.spot = s; c.fast = fast || 0; c.stuck = 0; c.come = 0; c.rub = 0; start(c); return true;
  }
  function start(c) { const p = c.path && c.path[0]; if (!p) return settle(c, c.spot); if (p.hop) { Object.assign(c, { st: "hop", x0: c.x, y0: c.y, z0: c.z, h: 0, hx: p.x, hy: p.y, hz: p.z || ground(p.x, p.y) }); c.ht = 0.28 + Math.abs(c.hz - c.z0) * 0.12 + Math.hypot(p.x - c.x, p.y - c.y) * 0.06; } else c.st = "walk"; }
  function wander(c) { const l = home.spots.map(s => spotAt(home, s)).filter(s => free(c, s) && s.s !== (c.spot && c.spot.s)); l.sort((a, b) => a.r_ - b.r_); for (let i = 0; i < 5 && l.length; i++) if (send(c, l.shift(), home.busy && Math.random() < 0.5 ? 1 : 0)) return true; return false; }
  // run for it. straight out of the way first, then off to somewhere quiet
  function bolt(c, dx, dy) { const l = Math.hypot(dx, dy) || 1; for (const k of [1, 0.6, -0.8]) { const x = c.x + dx / l * 5.5 * k, y = c.y + dy / l * 5.5 * k; if (!fine(x, y) || !fine((x + c.x) / 2, (y + c.y) / 2)) continue; c.spot = { x, y, z: 0, s: null }; c.path = [{ x, y }]; c.fast = 2; c.come = c.rub = 0; c.stuck = 0; c.boo = 1.5; start(c); return; } }
  function about(c, r) { const l = NPC.near(c.x, c.y, r); if (!l.includes(car) && Math.hypot(car.x - c.x, car.y - c.y) < r) l.push(car); return l; }      // yours always counts, however it got here
  function think(c, dt) {
    if ((c.boo -= dt) > 0 && c.st === "walk") return;
    if (c.z < 0.5 && c.st !== "hop") for (const o of about(c, 16)) { const v = Math.hypot(o.vx, o.vy); if (o.isPed ? v < 4.4 || o.hidden || Math.hypot(o.x - c.x, o.y - c.y) > 2.6 : v < 2) continue; const dx = c.x - o.x, dy = c.y - o.y, ux = o.vx / v, uy = o.vy / v, f = dx * ux + dy * uy, s = dx * -uy + dy * ux; if (f < -1 || f > 3 + v * 1.1 || Math.abs(s) > (o.wid || 0.6) / 2 + 1.3) continue; const k = s < 0 ? -1 : 1; return bolt(c, -uy * k, ux * k); }
    if (c.st === "rest" && c.spot && !standing(c.spot)) return bolt(c, Math.random() - 0.5, Math.random() - 0.5);
    // somebody's standing around in the yard. they might have something
    const foot = car === player && !player.hidden && !GAME.S.dead, d = Math.hypot(player.x - c.x, player.y - c.y), want = foot && still > 1 && c.nice > 0.3 && c.z < 0.5 && c.st !== "hop" && !wet() && d < 13 && Math.hypot(player.x - home.x, player.y - home.y) < 32;
    if (want) { const a = c.id * 2.4, r = c.nice > 0.82 ? 0.62 : 0.8 + (c.id % 4) * 0.34, x = player.x + Math.cos(a) * r, y = player.y + Math.sin(a) * r, off = Math.hypot(x - c.x, y - c.y); if (off > (c.come && c.st === "rest" ? 1.4 : 0.3) && fine(x, y) && clearLine(c.x, c.y, x, y)) { if (!c.come) c.wait = rand(0, 2.5); if ((c.wait -= dt) > 0) { c.come = 1; return; } c.come = 1; c.spot = { x, y, z: 0, s: null, flat: 1 }; c.path = [{ x, y }]; c.fast = d > 6 ? 0.6 : 0; c.st = "walk"; } }
    else if (c.come && c.st === "rest" && (!foot || d > 4)) { c.come = c.rub = 0; c.t = rand(0.5, 4); }
    if (c.st === "rest" && !c.come && ((c.t -= dt) < 0 || wet() && !c.spot.dry && Math.random() < dt)) { if ((c.pose === "curl" || c.pose === "flop") && Math.random() < 0.7) { c.pose = "stretch"; c.t = 2.2; } else if (Math.random() < 0.4 && c.spot.s && !wet()) settle(c, c.spot); else if (!wander(c)) c.t = 3; }
  }
  // the last word on it. a cat's never under a car and never in a wall, however it got there
  function save_(c) {
    if (c.z > 0.7) return; for (const o of about(c, 8)) if (!o.isPed && !o.gone && (o.z || 0) < 1) { const b = BUMP.carBox(o), h = BUMP.round(c.x, c.y, 0.14, b); if (!h) continue; const u = (c.x - b.x) * b.c + (c.y - b.y) * b.s, out = b.hw + 0.3; for (const k of u < 0 ? [-1, 1] : [1, -1]) { const x = c.x + b.c * (k * out - u), y = c.y + b.s * (k * out - u); if (!fine(x, y)) continue; c.x = x; c.y = y; if (c.st === "hop") { c.x0 = c.hx = x; c.y0 = c.hy = y; } else if (Math.hypot(o.vx, o.vy) > 1) bolt(c, b.c * k, b.s * k); break; } }
    if (c.z > 0.4 || c.st === "hop" || fine(c.x, c.y)) return; for (let l = 0.3; l < 14; l += 0.3) for (let i = 0; i < 12; i++) { const x = c.x + Math.cos(i * TAU / 12) * l, y = c.y + Math.sin(i * TAU / 12) * l; if (fine(x, y)) { c.x = x; c.y = y; c.spot = { x, y, z: 0, s: null }; c.path = null; c.st = "rest"; c.v = 0; c.t = 1; return; } }
  }
  function step(c, dt) {
    c.v0 = Math.max(0, c.v0 - dt); const foot = car === player, tx = car.x, ty = car.y, d = Math.hypot(tx - c.x, ty - c.y);
    if (c.st === "hop") { c.h += dt / c.ht; const k = Math.min(1, c.h), up = c.hz > c.z0, e = up ? 1 - (1 - k) ** 2 : k * k, l = Math.hypot(c.hx - c.x0, c.hy - c.y0); c.x = lerp(c.x0, c.hx, k); c.y = lerp(c.y0, c.hy, k); c.z = lerp(c.z0, c.hz, e) + Math.sin(k * Math.PI) * 0.16; if (l > 0.1) c.a += angDiff(Math.atan2(c.hx - c.x0, c.y0 - c.hy), c.a) * Math.min(1, dt * 14); if (k >= 1) { c.z = c.hz; c.path.shift(); start(c); } return; }
    if (c.st === "walk") {
      const p = c.path[0], dx = p.x - c.x, dy = p.y - c.y, l = Math.hypot(dx, dy); if (l < 0.12) { c.path.shift(); c.v0 = 0.5; if (c.come) { c.st = "rest"; c.v = 0; c.pose = c.nice > 0.82 ? "happy" : "sit"; c.rub = c.nice > 0.82 ? 1 : 0; c.path = null; c.ta = c.rub ? c.a : Math.atan2(player.x - c.x, c.y - player.y); return; } if (!c.path.length && !c.spot.s) { c.v = 0; c.st = "rest"; c.pose = c.fast > 1 ? "scared" : "sit"; c.t = rand(1.5, 4); c.ta = c.a; c.path = null; return; } return start(c); }
      const top = c.fast > 1 ? 7.5 : c.fast ? 3.6 : 0.95, w = Math.min(top, 0.35 + l * (c.fast > 1 ? 6 : 2.6)); c.v += clamp(w - c.v, -dt * 14, dt * (c.fast > 1 ? 30 : 5)); c.a += angDiff(Math.atan2(dx, -dy), c.a) * Math.min(1, dt * (c.fast ? 13 : 6)); const s = Math.min(l, c.v * dt), X = c.x + dx / l * s, Y = c.y + dy / l * s, ox = c.x, oy = c.y;
      if (fine(X, Y)) { c.x = X; c.y = Y; } else c.stuck += dt * 2; BUMP.around(c, p.x, p.y, c.v, dt, 0.14); if (!fine(c.x, c.y)) { c.x = ox; c.y = oy; } if (Math.hypot(c.x - ox, c.y - oy) < s * 0.4) c.stuck += dt; if (c.stuck > 1.5) { c.stuck = 0; c.path = null; if (c.come) { c.come = 0; c.nice *= 0.99; } c.spot = { x: c.x, y: c.y, z: 0, s: null }; c.st = "rest"; c.v = 0; c.pose = "sit"; c.ta = c.a; c.t = rand(0.5, 2); }
      const g = ground(c.x, c.y, c.spot.g); c.z += (g - c.z) * Math.min(1, dt * 12); for (const o of cats) if (o !== c && Math.abs(o.z - c.z) < 0.3) { const ex = c.x - o.x, ey = c.y - o.y, q = Math.hypot(ex, ey); if (q < 0.32 && q > 0.01) { c.x += ex / q * (0.32 - q) * 0.3; c.y += ey / q * (0.32 - q) * 0.3; } } return;
    }
    if (c.z < 0.5 && d < 5) { const x = c.x, y = c.y; BUMP.around(c, c.x, c.y, 0, 0, 0.14); if (!fine(c.x, c.y)) { c.x = x; c.y = y; } }      // parked on top of one? it scoots over
    c.a += angDiff(c.ta, c.a) * Math.min(1, dt * 2.5); const to = angDiff(Math.atan2(tx - c.x, c.y - ty), c.a), see = d < (foot ? 9 : 16) && Math.abs(to) < 1.9, k = Math.min(1, dt * 3.5); c.look += ((see ? -clamp(to, -1.1, 1.1) : Math.sin(U.uT.value * 0.37 + c.seed * 50) * Math.sin(U.uT.value * 0.83 + c.seed * 9) * 0.6) - c.look) * k; c.lookUp += ((see ? clamp(Math.atan2((car.z || 0) + (foot ? 1.5 : 0.8) - c.z - 0.35, d), -0.7, 0.6) : 0) - c.lookUp) * k;
  }
  function tick(dt) {
    const e = R3.eye; if ((checkT -= dt) < 0 || dt > 0 && home && Math.hypot(e.x - home.x, e.y - home.y) > 190) { checkT = 0.4; const h = HOMES.find(h => Math.hypot(e.x - h.x, e.y - h.y) < (h === home ? 180 : 140)) || null; if (h !== home) move(h); }
    if (!near) return; near.count = rough.count = 0; if (home) {
      dt = Math.min(dt, 0.05); still = car === player && Math.hypot(player.vx, player.vy) < 0.7 ? still + dt : Math.max(0, Math.min(still, 1.2) - dt * 2);
      if (dt > 0) { for (const c of cats) { think(c, dt); step(c, dt); save_(c); shape(c, dt); }
        if ((meowT -= dt) < 0) { const l = cats.filter(c => c.pose !== "curl" && Math.hypot(c.x - car.x, c.y - car.y) < 14); meowT = rand(2.5, 6) * (home.coats.length > 9 ? 0.6 : 1.3) * (car === player ? 1 : 2); if (l.length) SFX.meow(pick1(l)); } }
      const eye = R3.camera.position, set = quality => quality ? near : rough; cats.forEach((c, i) => {
        bend(i, c.P, c.side); const m = set(Math.hypot(c.x - eye.x, c.z - eye.y, c.y - eye.z) < (R3.quality.px < 1 ? 14 : 22)), n = m.count++, ro = c.P[I.ro], s = c.size, k = Math.sin(ro) * 0.19 * s * c.side, cs = Math.cos(c.a), sn = Math.sin(c.a);
        R3.place(m, n, c.x + cs * -k, c.y + sn * -k, c.z + Math.abs(Math.sin(ro)) * 0.052 * s, c.a, 0, -ro * c.side, s); m.A.iR.setX(n, i); m.A.iC.setXYZW(n, c.coat[2], c.coat[3], c.id * 1.7 + c.seed, c.coat[4]); m.A.iA.setXYZ(n, ...c.coat[0]); m.A.iB.setXYZ(n, ...c.coat[1]);
      }); tex.needsUpdate = true;
    }
    R3.done(near); R3.done(rough);
  }
  hooks.frame.push(tick);
  return { tick, HOMES, cats, POSE, KEYS, move, get home() { return home; }, get meshes() { return [near, rough]; } };
})();
