// the cows. five of them, in the round pen out front of NotOK. nobody knows whose they are.
// one model, grown here out of a few round shapes the first time you get close, and the hides get painted in the shader. they eat, drink, lie
// down, walk around and look at you. knock a panel off the pen and they'll find the hole. hit one and it falls over, gets back up and holds it
// against you. nothing can hurt them. every player's game runs its own.
"use strict";
const COWS = (() => {
  // ---------------------------------------------------------------- who's in there
  // the pen, the hay and the water are in homes.js
  const { PEN, HAY, TANK } = HOMES;
  // kind of hide (0 plain, 1 white face, 2 big patches, 3 dark up front, 4 speckled), two colors, horns, hump, size
  const RED = [0.23, 0.065, 0.022], BLACK = [0.017, 0.015, 0.015], WHITE = [0.7, 0.66, 0.58];
  const HERD = [
    { n: "longhorn", hide: 4, a_: WHITE, b: [0.29, 0.09, 0.03], horns: 1, hump: 0, size: 1.1 },
    { n: "brahman", hide: 3, a_: [0.5, 0.48, 0.45], b: [0.13, 0.125, 0.125], horns: 0.2, hump: 1, size: 1.12 },
    { n: "hereford", hide: 1, a_: RED, b: WHITE, horns: 0, hump: 0, size: 1.05 },
    { n: "holstein", hide: 2, a_: WHITE, b: BLACK, horns: 0, hump: 0, size: 1.08 },
    { n: "calf", hide: 1, a_: BLACK, b: WHITE, horns: 0, hump: 0, size: 0.66 },
  ];

  // ---------------------------------------------------------------- the cow
  // standing up, facing -z, life size in meters. where each bone hangs from, and which one it hangs off
  const BODY = 0, NECK = 1, HEAD = 2, TAIL = 3, TAIL2 = 4, LEG = 5, EAR = 13, B = 15, PAR = [-1, 0, 1, 0, 3, 0, 5, 0, 7, 0, 9, 0, 11, 2, 2];      // legs are front left, front right, back left, back right, two bones each
  const J = [[0, 0, 0], [0, 1.1, -0.6], [0, 1.44, -1.2], [0, 1.27, 0.86], [0, 0.86, 0.97]], SHAPES = [];
  for (const [y, z, y2, z2] of [[0.86, -0.5, 0.5, -0.48], [0.95, 0.62, 0.56, 0.79]]) for (const k of [-1, 1]) J.push([k * 0.17, y, z], [k * 0.17, y2, z2]);
  for (const k of [-1, 1]) J.push([k * 0.12, 1.5, -1.19]);
  {
    const s = (bone, a, b, ra, rb, k = 0.08, fat = 1) => SHAPES.push({ bone, a, d: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ra, rb, k, fat });
    s(BODY, [0, 0.96, 0.42], [0, 0.98, -0.3], 0.375, 0.36, 0.1, 1.12); s(BODY, [0, 1.08, 0.6], [0, 1.08, 0.76], 0.27, 0.2, 0.12); s(BODY, [0, 1.06, -0.42], [0, 1.08, -0.62], 0.325, 0.25, 0.12, 1.1); s(BODY, [0, 0.8, -0.52], [0, 0.84, -0.74], 0.19, 0.13, 0.1); s(BODY, [0, 1.29, 0.72], [0, 1.29, -0.52], 0.062, 0.07, 0.12);
    for (const k of [-1, 1]) s(BODY, [k * 0.19, 1.24, 0.5], [k * 0.09, 1.2, 0.82], 0.085, 0.075, 0.09); s(BODY, [0, 0.67, 0.46], [0, 0.66, 0.34], 0.15, 0.1, 0.05);
    s(NECK, [0, 1.08, -0.6], [0, 1.4, -1.1], 0.29, 0.185, 0.13, 1.35); s(NECK, [0, 0.95, -0.72], [0, 1.24, -1.12], 0.13, 0.1, 0.1, 1.2);
    s(HEAD, [0, 1.46, -1.22], [0, 1.27, -1.5], 0.148, 0.098, 0.06); s(HEAD, [0, 1.36, -1.24], [0, 1.225, -1.45], 0.122, 0.08, 0.05); s(HEAD, [-0.035, 1.225, -1.55], [0.035, 1.225, -1.55], 0.092, 0.092, 0.04); for (const k of [-1, 1]) s(HEAD, [k * 0.1, 1.48, -1.27], [k * 0.085, 1.45, -1.33], 0.05, 0.045, 0.05);
    s(TAIL, [0, 1.27, 0.84], [0, 0.86, 0.97], 0.045, 0.03, 0.05); s(TAIL2, [0, 0.86, 0.97], [0, 0.52, 0.985], 0.029, 0.028, 0.03); s(TAIL2, [0, 0.5, 0.985], [0, 0.34, 0.985], 0.056, 0.032, 0.04);
    for (let i = 0; i < 4; i++) {
      const q = LEG + i * 2, x = i & 1 ? 0.17 : -0.17, front = i < 2; if (front) { s(q, [x, 0.9, -0.5], [x, 0.5, -0.48], 0.135, 0.07, 0.07); s(q + 1, [x, 0.5, -0.485], [x, 0.47, -0.485], 0.068, 0.062, 0.03); s(q + 1, [x, 0.47, -0.48], [x, 0.16, -0.49], 0.052, 0.046, 0.03); }
      else { s(q, [x * 0.95, 0.98, 0.62], [x, 0.56, 0.77], 0.2, 0.072, 0.08); s(q + 1, [x, 0.56, 0.78], [x, 0.16, 0.7], 0.06, 0.046, 0.03); }
      const z = front ? -0.49 : 0.7; s(q + 1, [x, 0.14, z], [x, 0.12, z], 0.056, 0.056, 0.03); s(q + 1, [x, 0.07, z - 0.012], [x, 0.04, z - 0.025], 0.06, 0.07, 0.02);
    }
  }
  // how far from the skin, every shape blended into the next
  const far = new Float32Array(SHAPES.length);
  function skin(x, y, z, plump) {
    let r = 9; for (let i = 0; i < SHAPES.length; i++) { const s = SHAPES[i], [ax, ay, az] = s.a, [bx, by, bz] = s.d, px = x - ax, py = y - ay, pz = z - az, t = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))), dx = (px - bx * t) * s.fat, dy = py - by * t, dz = pz - bz * t, d = Math.sqrt(dx * dx + dy * dy + dz * dz) - (s.ra + (s.rb - s.ra) * t) - plump; far[i] = d; const h = Math.max(0, s.k - Math.abs(r - d)) / s.k; r = Math.min(r, d) - h * h * s.k * 0.25; } return Math.max(r, 0.004 - y);      // flat on the bottom, those are hooves
  }
  const unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
  // a net pulled tight around it: one point in every little cube the skin runs through. big empty cubes get skipped
  function grow(h, plump) {
    const x0 = -0.5, y0 = -0.06, z0 = -1.72, nx = Math.ceil(1 / h) + 1, ny = Math.ceil(1.72 / h) + 1, nz = Math.ceil(2.86 / h) + 1, F = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k), S = 4;
    for (let k = 0; k < nz; k += S) for (let j = 0; j < ny; j += S) for (let i = 0; i < nx; i += S) { const m = skin(x0 + (i + 1.5) * h, y0 + (j + 1.5) * h, z0 + (k + 1.5) * h, plump), skip = Math.abs(m) > h * 5; for (let c = k; c < Math.min(nz, k + S); c++) for (let b = j; b < Math.min(ny, j + S); b++) for (let a = i; a < Math.min(nx, i + S); a++) F[at(a, b, c)] = skip ? Math.sign(m) : skin(x0 + a * h, y0 + b * h, z0 + c * h, plump); }
    const id = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], K = [], W = [], G = [], T = [];
    // tag: 0 hide, 1 eye, 2 horn, 3 inside of an ear, 4 outside of one, 5 the tag in it
    const add = (p, n, tag = 0, bone = -1) => { P.push(...p); N.push(...n); G.push(tag); if (bone >= 0) { K.push(bone, 0, 0, 0); W.push(255, 0, 0, 0); return P.length / 3 - 1; } skin(...p, plump); const least = Math.min(...far), w = new Map(); SHAPES.forEach((s, i) => { const v = Math.exp(-(far[i] - least) / 0.04); if (v > 0.03) w.set(s.bone, Math.max(w.get(s.bone) || 0, v)); }); const l = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = l.reduce((a, b) => a + b[1], 0); let left = 255; for (let i = 0; i < 4; i++) { const v = l[i] ? Math.min(left, Math.round(l[i][1] / sum * 255)) : 0; K.push(l[i] ? l[i][0] : 0); W.push(v); left -= v; } W[W.length - 4] += left; return P.length / 3 - 1; };
    for (let k = 0; k + 1 < nz; k++) for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) {
      let n = 0, x = 0, y = 0, z = 0; for (let e = 0; e < 12; e++) { const ax = e >> 2, u = e & 1, v = e >> 1 & 1, a = ax === 0 ? [0, u, v] : ax === 1 ? [u, 0, v] : [u, v, 0], b = [...a]; b[ax] = 1; const p = F[at(i + a[0], j + a[1], k + a[2])], q = F[at(i + b[0], j + b[1], k + b[2])]; if (p < 0 === q < 0) continue; const t = p / (p - q); x += a[0] + (b[0] - a[0]) * t; y += a[1] + (b[1] - a[1]) * t; z += a[2] + (b[2] - a[2]) * t; n++; }
      if (!n) continue; const X = x0 + (i + x / n) * h, Y = y0 + (j + y / n) * h, Z = z0 + (k + z / n) * h, e = 0.006; id[at(i, j, k)] = add([X, Y, Z], unit([skin(X + e, Y, Z, plump) - skin(X - e, Y, Z, plump), skin(X, Y + e, Z, plump) - skin(X, Y - e, Z, plump), skin(X, Y, Z + e, plump) - skin(X, Y, Z - e, plump)]));
    }
    const quad = (a, b, c, d, flip) => { if (Math.min(a, b, c, d) < 0) return; flip ? T.push(a, c, b, a, d, c) : T.push(a, b, c, a, c, d); };
    for (let k = 1; k + 1 < nz; k++) for (let j = 1; j + 1 < ny; j++) for (let i = 1; i + 1 < nx; i++) { const p = F[at(i, j, k)] < 0; if (p !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !p); if (p !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !p); if (p !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !p); }
    extras(add, T, plump > 0);
    const g = new THREE.BufferGeometry(), A = (n, a, s, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, s, norm)); A("position", new Float32Array(P), 3); A("normal", new Float32Array(N), 3); A("skI", new Uint8Array(K), 4); A("skW", new Uint8Array(W), 4, true); A("tag", new Uint8Array(G), 1); g.setIndex(T); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, -0.3), 1.7); return g;
  }
  // eyes, ears, horns, and the yellow tag
  const HORN = [0.09, 1.575, -1.17];
  function extras(add, T, rough) {
    const put = (g, k, tag, bone) => { const p = g.attributes.position, n = g.attributes.normal, s = []; for (let i = 0; i < p.count; i++) s.push(add([p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)], typeof tag === "function" ? tag(i) : tag, bone)); for (let i = 0; i < g.index.count; i++) T.push(s[g.index.getX(i)]); };
    for (const k of [-1, 1]) {
      { let x = 0.25; while (skin(k * x, 1.455, -1.315, 0) > 0) x -= 0.001; put(new THREE.SphereGeometry(0.027, rough ? 6 : 12, rough ? 4 : 8).translate(k * (x - 0.008), 1.455, -1.315), k, 1, HEAD); }
      { const n = rough ? 5 : 9, g = new THREE.SphereGeometry(1, n, rough ? 4 : 7).scale(0.135, 0.066, 0.022), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 0.135; p.setXYZ(i, p.getX(i), p.getY(i) * (1 - 0.45 * u), p.getZ(i) + u * u * 0.02); } if (k < 0) g.rotateY(Math.PI).scale(1, 1, -1); if (k < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; } g.computeVertexNormals(); g.translate(k * 0.225, 1.49, -1.19); const f = g.attributes.normal; put(g, k, i => f.getZ(i) < -0.4 ? 3 : 4, EAR + (k > 0 ? 1 : 0)); }
      const n = rough ? 5 : 14, m = rough ? 4 : 8, c = i => { const t = i / n; return [k * (HORN[0] + 0.86 * t), HORN[1] + 0.03 * t - 0.05 * Math.sin(t * Math.PI) + 0.33 * t ** 2.6, HORN[2] - 0.16 * Math.sin(t * Math.PI * 0.9)]; }, rings = [];
      for (let i = 0; i <= n; i++) { const p = c(i), a = c(Math.max(0, i - 1)), b = c(Math.min(n, i + 1)), t = unit(b.map((v, q) => v - a[q])), u = unit([-t[1], t[0], 0]), w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], r = 0.042 * (1 - i / n) ** 0.6 + 0.004; rings.push(Array.from({ length: m }, (_, j) => { const q = j / m * Math.PI * 2, o = [0, 1, 2].map(e => u[e] * Math.cos(q) + w[e] * Math.sin(q)); return add(p.map((v, e) => v + o[e] * r), o, 2, HEAD); })); }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = rings[i][j], b = rings[i][(j + 1) % m], d = rings[i + 1][j], e = rings[i + 1][(j + 1) % m]; T.push(a, b, e, a, e, d); }
    }
    if (!rough) { const z = -1.222, q = [[-0.31, 1.375], [-0.23, 1.375], [-0.23, 1.465], [-0.31, 1.465]].map(([x, y]) => add([x, y, z], [0, 0, -1], 5, EAR)); T.push(q[0], q[2], q[1], q[0], q[3], q[2]); }
  }

  // ---------------------------------------------------------------- drawing it
  const W = B * 3, bones = new Float32Array(W * HERD.length * 4); let tex = null, near = null, rough = null;
  const VERT = `
attribute vec4 skI, skW, iC; attribute float tag, iR; attribute vec3 iA, iB; varying vec3 vP, vA, vB; varying vec4 vC; varying float vTag; uniform sampler2D uBones;
mat4 bone(float b) { int x = int(b + .5) * 3, y = int(iR + .5); vec4 r = texelFetch(uBones, ivec2(x, y), 0), s = texelFetch(uBones, ivec2(x + 1, y), 0), t = texelFetch(uBones, ivec2(x + 2, y), 0); return mat4(r.x, s.x, t.x, 0., r.y, s.y, t.y, 0., r.z, s.z, t.z, 0., r.w, s.w, t.w, 1.); }
mat4 skin() { return bone(skI.x) * skW.x + bone(skI.y) * skW.y + bone(skI.z) * skW.z + bone(skI.w) * skW.w; }
vec3 build(vec3 p) {      // horns as long as this one's, and a hump and a loose neck if it's that kind
  if (tag > 1.5 && tag < 2.5) { vec3 h = vec3(sign(p.x) * ${HORN[0]}, ${HORN[1]}, ${HORN[2]}); return h + (p - h) * iC.y; } if (tag > .5) return p;
  p.y += iC.z * .23 * exp(-(p.z + .5) * (p.z + .5) / .0289 - p.x * p.x / .0169) * smoothstep(1.1, 1.32, p.y); p.y -= iC.z * .17 * smoothstep(.09, .0, abs(p.x)) * smoothstep(-1.32, -1.05, p.z) * smoothstep(-.42, -.62, p.z) * smoothstep(.12, -.1, p.y - (.98 - (p.z + .7) * .5)); return p;
}`;
  const HIDE = `
float h31(vec3 p) { p = fract(p * vec3(.1031, .103, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float fur(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.); return mix(mix(mix(h31(i), h31(i + e.yxx), f.x), mix(h31(i + e.xyx), h31(i + e.yyx), f.x), f.y), mix(mix(h31(i + e.xxy), h31(i + e.yxy), f.x), mix(h31(i + e.xyy), h31(i + e.yyy), f.x), f.y), f.z); }
float bar(vec2 q, vec2 a, vec2 b) { vec2 d = b - a; return step(length(q - a - d * clamp(dot(q - a, d) / dot(d, d), 0., 1.)), .11); }
float four09(vec2 q) {      // 409. what else would it say
  float r = max(bar(q, vec2(-1.3, .5), vec2(-1.3, 0.)), max(bar(q, vec2(-1.3, 0.), vec2(-.7, 0.)), bar(q, vec2(-.7, .5), vec2(-.7, -.5))));
  r = max(r, max(max(bar(q, vec2(-.3, .5), vec2(.3, .5)), bar(q, vec2(-.3, -.5), vec2(.3, -.5))), max(bar(q, vec2(-.3, .5), vec2(-.3, -.5)), bar(q, vec2(.3, .5), vec2(.3, -.5)))));
  return max(r, max(max(bar(q, vec2(.7, .5), vec2(1.3, .5)), bar(q, vec2(.7, 0.), vec2(1.3, 0.))), max(bar(q, vec2(.7, .5), vec2(.7, 0.)), bar(q, vec2(1.3, .5), vec2(1.3, -.5)))));
}
vec3 hide() {
  vec3 p = vP, s = p + vC.w * 9.; float n = fur(s * 9.), hair = fur(vec3(s.xy * 150., s.z * 45.)), low = smoothstep(.55, .3, p.y), wob = (n - .5) * .16;
  if (vTag > .5 && vTag < 1.5) return vec3(.012, .009, .008);
  if (vTag > 1.5 && vTag < 2.5) { float t = (abs(p.x) - ${HORN[0]}) / .86; return mix(vec3(.5, .42, .3), vec3(.05, .042, .036), smoothstep(.72, 1., t)) * (.85 + .3 * fur(vec3(p.x * 90., p.yz * 20.))); }
  if (vTag > 4.5) return mix(vec3(.85, .55, .02), vec3(.02), four09(vec2(-(p.x + .27) / .0225, (p.y - 1.415) / .03)));
  float head = smoothstep(-1.02, -1.14, p.z + wob * .5), k = vC.x; vec3 c = vA;
  if (k > .5 && k < 1.5) c = mix(vA, vB, max(max(head, low), max(smoothstep(.72, .62, p.y + wob) * step(-.9, p.z), smoothstep(1.28, 1.34, p.y + wob * .4) * smoothstep(-.35, -.55, p.z))) * (1. - smoothstep(.84, .9, p.z) * step(.52, p.y)));
  else if (k > 1.5 && k < 2.5) { float b = fur(s * 2.1) * .75 + fur(s * 5.) * .25; c = mix(vA, vB, smoothstep(.49, .515, mix(b, .62 - .5 * smoothstep(.06, .03, abs(p.x)), head)) * (1. - low)); }
  else if (k > 2.5 && k < 3.5) c = mix(vA, vB, clamp(smoothstep(-.25, -.75, p.z + wob) * .75 + low * .5 + smoothstep(1.4, 1.5, p.y) * .3, 0., .9));
  else if (k > 3.5) { float b = fur(s * 2.6) * .62 + fur(s * 7.) * .38, d = fur(s * 23.); c = mix(vA, vB, max(smoothstep(.5, .54, b), smoothstep(.62, .68, d) * smoothstep(.36, .46, b))); c = mix(c, vB, head * .85); }
  if (vTag > 2.5 && vTag < 3.5) return mix(c, vec3(.42, .22, .17), .6); if (vTag > 3.5) return c * (.8 + .3 * hair);
  float nose = smoothstep(-1.545, -1.585, p.z); c = mix(c, k > 2.5 && k < 3.5 ? vec3(.03) : vec3(.36, .2, .16), nose); c *= 1. - .93 * smoothstep(.022, .013, length((vec3(abs(p.x), p.yz) - vec3(.055, 1.265, -1.628)) * vec3(1., 1.2, .35))) ; c *= 1. - .8 * smoothstep(.008, .003, abs(p.y - 1.192 - abs(p.x) * .1)) * smoothstep(-1.47, -1.53, p.z);      // nostrils, and a mouth
  float bag = smoothstep(.17, .13, length((p - vec3(0., .6, .4)) * vec3(1., 1.2, .8))); c = mix(c, vec3(.5, .29, .24), bag); c = mix(c, vec3(.035, .03, .027), smoothstep(.105, .095, p.y)); c = mix(c, vec3(.2, .15, .1), smoothstep(.45, .1, p.y) * n * .5);      // hooves, and what they've been standing in
  return c * (.78 + .34 * hair) * (.86 + .28 * n);
}`;
  function dress(sh) { sh.uniforms.uBones = { value: tex }; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + VERT).replace("#include <beginnormal_vertex>", "vec3 objectNormal = mat3(skin()) * normal;").replace("#include <begin_vertex>", "vec3 transformed = (skin() * vec4(build(position), 1.)).xyz; vP = position; vA = iA; vB = iB; vC = iC; vTag = tag;"); }
  function init() {
    tex = new THREE.DataTexture(bones, W, HERD.length, THREE.RGBAFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
    const mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.82, side: THREE.DoubleSide }), { folk: 1, cow: 1 }), was = mat.onBeforeCompile, depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); depth.onBeforeCompile = dress;
    mat.onBeforeCompile = (sh, r) => { was(sh, r); dress(sh); sh.fragmentShader = sh.fragmentShader.replace("varying vec3 vTint;", "varying vec3 vP, vA, vB; varying vec4 vC; varying float vTag;\n" + HIDE).replace("diffuseColor.rgb *= vTint;", "diffuseColor.rgb = hide();").replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nif (vTag > .5 && vTag < 1.5) roughnessFactor = .12; else if (vP.z < -1.56) roughnessFactor = .4;"); };
    [near, rough] = [grow(0.036, 0), grow(0.072, 0.012)].map(g => { const m = R3.inst(g, mat, HERD.length, [["iR", 1], ["iC", 4], ["iA", 3], ["iB", 3]]); m.customDepthMaterial = depth; return m; });
  }

  // ---------------------------------------------------------------- how it's standing
  // dy: body up and down. np, ny: neck up and sideways. hp, ny2: head on top of that. tp: tail out. every leg is [the top half, the bottom half], forward is more
  const KEYS = ["dy", "ro", "np", "ny", "hp", "hy", "tp", "tr", "er", "f1", "g1", "f2", "g2", "b1", "h1", "b2", "h2"], NK = KEYS.length, I = Object.fromEntries(KEYS.map((k, i) => [k, i])), pose = o => Float32Array.from(KEYS, k => o[k] || 0);
  const POSE = {
    stand: pose({}), graze: pose({ np: -1.3, hp: 0.35, f1: 0.14, f2: -0.1 }), eat: pose({ np: -0.62, hp: 0.1 }), drink: pose({ np: -0.98, hp: 0.12 }), moo: pose({ np: 0.24, hp: 0.5, er: 0.25 }),
    lie: pose({ dy: -0.58, ro: 0.1, np: 0.08, f1: 1.25, g1: -2.75, f2: 1.1, g2: -2.7, b1: 1.15, h1: 0.45, b2: 1.3, h2: 0.3, tp: 0.35 }), down: pose({ np: 0.2, hp: 0.2, f1: 0.35, g1: -0.2, f2: 0.1, b1: -0.25, b2: 0.15, h2: 0.2, tp: 0.5, er: 0.4 }),
  };
  const D = new Float32Array(NK), M = Array.from({ length: B }, () => new THREE.Matrix4()), L_ = new THREE.Matrix4(), E = new THREE.Euler();
  function bend(row, P) {
    const g = k => P[I[k]], R = (b, x, y = 0, z = 0, dy = 0) => { const j = J[b], m = L_.makeRotationFromEuler(E.set(x, y, z, "YXZ")), e = m.elements, t = [j[0] - e[0] * j[0] - e[4] * j[1] - e[8] * j[2], j[1] - e[1] * j[0] - e[5] * j[1] - e[9] * j[2] + dy, j[2] - e[2] * j[0] - e[6] * j[1] - e[10] * j[2]]; m.setPosition(...t); if (PAR[b] < 0) M[b].copy(m); else M[b].multiplyMatrices(M[PAR[b]], m); };
    R(BODY, 0, 0, g("ro"), g("dy")); R(NECK, g("np"), g("ny")); R(HEAD, g("hp"), g("hy")); R(TAIL, -g("tp"), 0, g("tr")); R(TAIL2, g("tp") * 0.4, 0, g("tr") * 1.3); R(EAR, 0, 0, g("er")); R(EAR + 1, 0, 0, -g("er"));
    [["f1", "g1"], ["f2", "g2"], ["b1", "h1"], ["b2", "h2"]].forEach(([a, b], i) => { R(LEG + i * 2, g(a)); R(LEG + i * 2 + 1, g(b)); });
    const o = row * W * 4; for (let b = 0; b < B; b++) { const e = M[b].elements, k = o + b * 12; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) bones[k + r * 4 + c] = e[c * 4 + r]; }
  }
  // where every part is headed right now. dt later it's most of the way there
  const GAIT = [0, 0.5, 0.75, 0.25];
  function shape(c, dt) {
    const now = U.uT.value + c.seed * 40, act = c.fell > 0 ? "down" : c.mooT > 0 && c.act !== "lie" ? "moo" : c.v > 0.05 ? "stand" : c.act; D.set(POSE[act]);
    if (c.v > 0.05) { const run = clamp((c.v - 1) / 2, 0, 1), A = lerp(0.3, 0.5, run) * Math.min(1, c.v * 3), on = lerp(0.64, 0.5, run); c.ph = (c.ph + c.v / c.size * dt / (A * 1.75 / on)) % 1; GAIT.forEach((o, i) => { const t = (c.ph + (run > 0.5 ? (i === 1 || i === 2 ? 0.5 : 0) : o)) % 1, a = I.f1 + i * 2; if (t < on) D[a] += lerp(A, -A, t / on); else { const k = (t - on) / (1 - on); D[a] += lerp(-A, A, k * k * (3 - 2 * k)); D[a + 1] += Math.sin(k * Math.PI) * (i < 2 ? -0.9 : -0.6); D[a] += Math.sin(k * Math.PI) * 0.25; } }); D[I.np] += -0.12 + Math.sin(c.ph * TAU * 2) * 0.05; D[I.dy] += Math.sin(c.ph * TAU * 2) * 0.012; }
    else if (act !== "down") { if (act === "graze" || act === "eat") { D[I.hp] += Math.sin(now * 2.1) * 0.07 * Math.max(0, Math.sin(now * 0.4)); D[I.ny] += Math.sin(now * 0.7) * 0.13; } else D[I.hy] += Math.sin(now * 3.4) * 0.025; D[I.ny] += c.look * 0.62; D[I.hy] += c.look * 0.38; }
    if (act === "down") for (const k of ["f1", "f2", "b1", "b2"]) D[I[k]] += Math.sin(now * 9 + I[k]) * 0.22;      // running, but sideways
    D[I.er] += (c.hump ? 0.75 : 0.1) + Math.max(0, Math.sin(now * 1.7) - 0.93) * 6 * Math.sin(now * 30); D[I.tr] += Math.sin(now * 1.9) * 0.3 * (Math.sin(now * 0.43) > -0.2 ? 1 : 0.15); if (c.v > 1.4) D[I.tp] += 0.8;
    const k = 1 - Math.exp(-dt * (c.v > 0.05 ? 16 : act === "down" ? 12 : 2.6)); for (let i = 0; i < NK; i++) c.P[i] += (D[i] - c.P[i]) * k;
  }

  // ---------------------------------------------------------------- what's on their mind, which isn't much
  const cows = [], fine = (x, y) => !buildingAt(x, y) && !inWater(x, y), LINE = [0.6, 0, -0.6]; let on = false, checkT = 0, mooT = 4, tipped = 0;
  const from = (x, y) => Math.hypot(x - PEN.x, y - PEN.y), fx = c => Math.sin(c.a), fy = c => -Math.cos(c.a);
  const inPen = c => from(c.x, c.y) < PEN.r, panel = i => { const a = (i + 0.5) / PEN.n * TAU, r = PEN.r * Math.cos(Math.PI / PEN.n); return [PEN.x + Math.cos(a) * r, PEN.y + Math.sin(a) * r, a]; };
  const hole = () => { for (let i = 0; i < PEN.n; i++) { const [x, y, a] = panel(i); if (!BUMP.near(x, y, 0.2).some(e => e.k === "pen" && Math.hypot(e.x - x, e.y - y) < 0.3)) return [x, y, a]; } return null; };
  const room = (c, x, y, r = 1.7) => cows.every(o => o === c || Math.hypot((o.tx ?? o.x) - x, (o.ty ?? o.y) - y) > r && (o.v > 0.05 || Math.hypot(o.x - x, o.y - y) > r));
  function plan(c) {
    c.t = rand(8, 26); c.path = []; const s = c.size, gap = hole();
    if (gap && (!inPen(c) || Math.random() < 0.6)) {      // out it goes, and then wherever
      for (let i = 0; i < 12; i++) { const a = rand(0, TAU), r = rand(9, 24), x = PEN.x + Math.cos(a) * r, y = PEN.y + Math.sin(a) * r, [gx, gy, ga] = gap; if (!fine(x, y) || !room(c, x, y, 2.5) || groundAt(x, y, 0).road) continue; const o = [gx + Math.cos(ga) * 2.4, gy + Math.sin(ga) * 2.4]; if (inPen(c)) c.path.push([gx - Math.cos(ga) * 1.6, gy - Math.sin(ga) * 1.6], o); if (segDist2(PEN.x, PEN.y, ...(inPen(c) ? o : [c.x, c.y]), x, y) < (PEN.r + 1.2) ** 2 || !clearLine(...(inPen(c) ? o : [c.x, c.y]), x, y)) { c.path = []; continue; } c.path.push([x, y]); c.act = pick(["graze", "graze", "graze", "stand"]); c.ta = null; go(c); return; }
      c.act = "graze"; c.ta = null; return;
    }
    if (!inPen(c)) { c.act = "graze"; c.ta = null; return; }
    for (let i = 0; i < 14; i++) {
      const w = Math.random(); let x, y, a = null, act;
      if (w < 0.45) { const q = rand(0, TAU), d = 0.72 + 1.62 * s; x = HAY.x + Math.cos(q) * d; y = HAY.y + Math.sin(q) * d; a = Math.atan2(HAY.x - x, y - HAY.y); act = "eat"; }
      else if (w < 0.6) { const q = Math.atan2(PEN.y - TANK.y, PEN.x - TANK.x) + rand(-0.75, 0.75), d = 0.75 + 1.45 * s; x = TANK.x + Math.cos(q) * d; y = TANK.y + Math.sin(q) * d; a = Math.atan2(TANK.x - x, y - TANK.y); act = "drink"; }
      else { const q = rand(0, TAU), d = rand(2.4, PEN.r - 2); x = PEN.x + Math.cos(q) * d; y = PEN.y + Math.sin(q) * d; a = q + (Math.random() < 0.5 ? 0 : Math.PI) + rand(-0.4, 0.4); act = w < 0.75 ? "graze" : w < 0.9 ? "lie" : "stand"; }      // a is around the pen, not at the fence
      if (from(x, y) > PEN.r - 0.75 * s || !room(c, x, y, act === "eat" ? 2.3 : 1.9) || Math.hypot(x - HAY.x, y - HAY.y) < 1.5 || Math.hypot(x - TANK.x, y - TANK.y) < 1.4) continue;
      c.path = [[x, y]]; const h = segDist2(HAY.x, HAY.y, c.x, c.y, x, y); if (h < 1.7) { const m = Math.atan2((c.y + y) / 2 - HAY.y, (c.x + x) / 2 - HAY.x); c.path.unshift([HAY.x + Math.cos(m) * 2.5, HAY.y + Math.sin(m) * 2.5]); } c.act = act; c.ta = a; if (act === "lie") c.t = rand(30, 70); go(c); return;
    }
    c.act = "stand";
  }
  const pick = l => l[Math.random() * l.length | 0];
  function go(c) { const p = c.path[c.path.length - 1]; c.tx = p[0]; c.ty = p[1]; c.late = 0; }
  function stop(c) { c.path = []; c.v = 0; c.tx = c.ty = undefined; }
  function moo(c) { if (c.fell > 0) return; c.mooT = 1.6; SFX.moo({ x: c.x, y: c.y, big: c.size }); }
  function move(yes) {
    on = yes; cows.length = 0; if (!on) return; if (!near) init();
    HERD.forEach((h, i) => { const c = { ...h, id: i, seed: Math.random(), x: PEN.x, y: PEN.y, z: 0.03, a: rand(0, TAU), v: 0, vx: 0, vy: 0, ph: Math.random(), act: "stand", t: 0, mooT: 0, fell: 0, tip: 0, side: 1, look: 0, path: [], P: new Float32Array(NK) }; cows.push(c); for (let k = 0; k < 9 && !c.path.length; k++) plan(c); if (c.path.length) [c.x, c.y] = c.path[c.path.length - 1]; else { const q = i * 1.26; c.x = PEN.x + Math.cos(q) * 3.8; c.y = PEN.y + Math.sin(q) * 3.8; } if (c.ta !== null) c.a = c.ta; stop(c); c.t *= Math.random(); c.P.set(POSE[c.act]); });
  }
  // it goes over away from whatever hit it, slides a little and gets back up
  function tip(c, vx, vy) { const v = Math.hypot(vx, vy); c.fell = 2.4 + rand(0, 1.2); c.side = vx * Math.cos(c.a) + vy * Math.sin(c.a) > 0 ? 1 : -1; c.vx = vx * Math.min(1, 9 / v) * 0.7; c.vy = vy * Math.min(1, 9 / v) * 0.7; stop(c); c.mooT = 0; SFX.moo({ x: c.x, y: c.y, big: c.size, mad: 1 }); }
  function think(c, dt) {
    c.mooT = Math.max(0, c.mooT - dt); if (c.fell > 0) { c.fell -= dt; if (c.fell <= 0) { c.act = "stand"; c.t = rand(2, 4); c.mooT = 0; } return; } if (c.tip > 0.02) return;
    // something's coming right at it
    if ((c.boo = (c.boo || 0) - dt) < 0) for (const o of about(c, 13)) { const v = Math.hypot(o.vx, o.vy); if (o.isPed || v < 4 || (o.z || 0) > 1.5) continue; const dx = c.x - o.x, dy = c.y - o.y, f = (dx * o.vx + dy * o.vy) / v, s = (dx * -o.vy + dy * o.vx) / v; if (f < 0 || Math.abs(s) > 3) continue; const k = s < 0 ? -1 : 1, x = c.x - o.vy / v * k * 4, y = c.y + o.vx / v * k * 4; c.boo = 2; if (fine(x, y) && (!inPen(c) || from(x, y) < PEN.r - 1)) { c.path = [[x, y]]; c.hurry = 1; c.act = "stand"; c.ta = null; c.t = rand(2, 5); go(c); } break; }
    if (!c.path.length && (c.t -= dt) < 0) { if (c.act === "lie") { c.act = "stand"; c.t = 2.5; } else plan(c); }
  }
  function about(c, r) { const l = NPC.near(c.x, c.y, r); for (const o of [car, player]) if (!l.includes(o) && Math.hypot(o.x - c.x, o.y - c.y) < r) l.push(o); return l; }      // yours always counts, however it got here
  function step(c, dt) {
    const s = c.size, ox = c.x, oy = c.y; c.tip += clamp((c.fell > 0 ? 1.42 : 0) - c.tip, -dt * 1.5, dt * 6); if (c.vx || c.vy) { c.x += c.vx * dt; c.y += c.vy * dt; const k = Math.exp(-dt * 3.4); c.vx *= k; c.vy *= k; if (Math.hypot(c.vx, c.vy) < 0.1) c.vx = c.vy = 0; }
    if (c.path.length) {
      const [x, y] = c.path[0], dx = x - c.x, dy = y - c.y, l = Math.hypot(dx, dy), off = angDiff(Math.atan2(dx, -dy), c.a), top = c.hurry ? 3 : 0.7; if (l < (c.path.length > 1 ? 0.6 : 0.2)) { c.path.shift(); if (!c.path.length) { stop(c); c.hurry = 0; } }
      else { c.a += clamp(off, -dt * (c.hurry ? 3 : 1.1), dt * (c.hurry ? 3 : 1.1)); const want = top * clamp(1.25 - Math.abs(off), 0.12, 1) * Math.min(1, 0.35 + l); c.v += clamp(want - c.v, -dt * 4, dt * (c.hurry ? 6 : 1.2)); c.x += fx(c) * c.v * dt; c.y += fy(c) * c.v * dt; if ((c.late += dt) > 6 + l * 3) { stop(c); c.hurry = 0; c.act = "stand"; c.ta = null; c.t = rand(1, 4); } }
    } else if (c.ta !== null && c.ta !== undefined && !c.fell && c.act !== "lie") c.a += clamp(angDiff(c.ta, c.a), -dt * 0.8, dt * 0.8);
    // it's three circles in a row, and nothing else gets to be where those are
    const r = 0.36 * s; for (const u of LINE) {
      let x = c.x + fx(c) * -u * s, y = c.y + fy(c) * -u * s; const push = (nx, ny, d) => { c.x += nx * d; c.y += ny * d; x += nx * d; y += ny * d; };
      for (const e of BUMP.near(x, y, r + 0.3)) { if (e.soft || e.z1 < 0.25 || e.z0 > 1.2) continue; const h = BUMP.round(x, y, r, e); if (h) push(h[0], h[1], h[2]); }
      for (const o of cows) if (o !== c) for (const w of LINE) { const dx = x - o.x - fx(o) * -w * o.size, dy = y - o.y - fy(o) * -w * o.size, d = Math.hypot(dx, dy), R = r + 0.36 * o.size; if (d < R && d > 0.01) { const k = (R - d) * (c.act === "lie" && !c.path.length ? 0.1 : 0.4); push(dx / d, dy / d, k); } }
    }
    if (!fine(c.x, c.y)) { c.x = ox; c.y = oy; c.vx = c.vy = 0; }
    // you. on foot you go around it, in a car it goes over
    for (const o of about(c, 7)) {
      if (o.gone || o.hidden || (o.z || 0) + (o.hop || 0) > 1.3 * s) continue; if (o.isPed) { if (o.away || o.down) continue; for (const u of LINE) { const dx = o.x - c.x - fx(c) * -u * s, dy = o.y - c.y - fy(c) * -u * s, d = Math.hypot(dx, dy), R = r + 0.28; if (d < R && d > 0.01) { const x = o.x + dx / d * (R - d), y = o.y + dy / d * (R - d); if (fine(x, y)) { o.x = x; o.y = y; } } } continue; }
      const b = BUMP.carBox(o); let hit = null; for (const u of LINE) { const h = BUMP.round(c.x + fx(c) * -u * s, c.y + fy(c) * -u * s, r, b); if (h && (!hit || h[2] > hit[2])) hit = h; } if (!hit) continue;
      const [nx, ny, d] = hit, v = (o.vx - c.vx) * nx + (o.vy - c.vy) * ny, x = c.x + nx * d, y = c.y + ny * d;
      if (v > 3.5) { const again = c.fell > 0; if (!again) { tip(c, o.vx, o.vy); if (o === car && !tipped) { tipped = 1; HUD.toast("cow tipping. it's fine. it's not happy", 3); } } if (!o.away) { const k = again ? 0.996 : clamp(1 - 0.2 * s / Math.sqrt(o.spec.mass || 1), 0.4, 0.95); o.vx *= k; o.vy *= k; } if (!again) SFX.crash(c.x, c.y, 3); }
      if (fine(x, y)) { c.x = x; c.y = y; } else if (!o.away) { o.x -= nx * d; o.y -= ny * d; if (v > 0) { o.vx -= nx * v; o.vy -= ny * v; } }
      if (c.fell <= 0 && c.act === "lie") { c.act = "stand"; c.t = 1; }
    }
    c.z += (footing(c.x, c.y, 0, 0.03) - c.z) * Math.min(1, dt * 8);
    // it's looking at you. it isn't thinking anything
    const q = car, d = Math.hypot(q.x - c.x, q.y - c.y), to = angDiff(Math.atan2(q.x - c.x, c.y - q.y), c.a), see = d < 12 && Math.abs(to) < 2.2 && (c.act === "stand" || c.act === "lie"); c.look += ((see ? -clamp(to, -1.2, 1.2) : 0) - c.look) * Math.min(1, dt * 2);
  }
  function tick(dt) {
    const e = R3.eye; if ((checkT -= dt) < 0) { checkT = 0.4; const yes = from(e.x, e.y) < (on ? 190 : 160) && fenced(); if (yes !== on) move(yes); }
    if (!near) return; near.count = rough.count = 0; if (on) {
      dt = Math.min(dt, 0.05); if (dt > 0) { for (const c of cows) { think(c, dt); step(c, dt); shape(c, dt); } if ((mooT -= dt) < 0) { mooT = rand(5, 13); const c = pick(cows); if (Math.hypot(c.x - car.x, c.y - car.y) < 60) moo(c); } }
      const eye = R3.camera.position; cows.forEach((c, i) => {
        bend(i, c.P); const m = Math.hypot(c.x - eye.x, c.z - eye.y, c.y - eye.z) < (R3.quality.px < 1 ? 22 : 38) ? near : rough, n = m.count++, s = c.size, k = Math.sin(c.tip) * 0.75 * s * c.side;
        R3.place(m, n, c.x - Math.cos(c.a) * k, c.y - Math.sin(c.a) * k, c.z + Math.sin(c.tip) * 0.33 * s, c.a, 0, -c.tip * c.side, s); m.A.iR.setX(n, i); m.A.iC.setXYZW(n, c.hide, c.horns, c.hump, c.id * 0.37 + 0.1); m.A.iA.setXYZ(n, ...c.a_); m.A.iB.setXYZ(n, ...c.b);
      }); tex.needsUpdate = true;
    }
    R3.done(near); R3.done(rough);
  }
  // the block's got to be built first, or there's no fence yet and they'd all walk off
  const fenced = () => on || WORLD.near(PEN.x, PEN.y, 60).some(c => (c.things || []).some(t => t.k === "pen") || [...c.broke || []].some(id => /^pen/.test(id)));
  hooks.frame.push(tick);
  return { tick, PEN, HAY, TANK, HERD, cows, hole, tip, moo, POSE, get on() { return on; }, get meshes() { return [near, rough]; } };
})();
