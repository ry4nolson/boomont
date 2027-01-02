// everything past the blocks around you. up close the city gets built in 250 m squares and thrown away behind you (world.js), and past
// that there used to be nothing. so this keeps a cheap copy of the whole town: every building as a painted box, every tree as a flat
// cutout, a point for every light, and a treeline at the edge of the world. most of it is off screen and never gets drawn.
// the cheap copy of a building hides itself while the real one is standing. it's only on for the low cameras, from up top you can't see that far
"use strict";
const FAR = (() => {
  const CH = 250, BIG = 1000, WOOD = 1000, EDGE = 1000, KINDS = ["oak", "oak2", "pear", "pine", "palm"], LAMP = 200, STEP = 0.04;      // one draw per square, so they're big. the town is stored in 4 cm steps from the corner of its square, half the memory (1300 m is as far as that goes)
  const uF = { uBuilt: { value: null }, uGrid: { value: new THREE.Vector4() }, uSky: { value: new THREE.Color() }, uGnd: { value: new THREE.Color() }, uEye: { value: new THREE.Vector2() }, uTree: PLANTS.R, uLeaf: { value: null }, uPxH: { value: 500 }, uSeeL: { value: 1 } };
  let made = null, scene = null, grid = null, ver = -1, ring = null, townM = null, treesM = null, lampsM = null, size = null; const lamps = [];
  // the same haze as everything in patch(), but it never closes all the way, so a tower on the horizon stays a faint shape
  const HAZE = "vec3 haze(vec3 c, vec3 w) { float d = length(w.xz - uCam.xz), fg = min(1. - exp(-pow(d / uFogD, 2.2)), .93 + .07 * uWild); vec3 vd = normalize(w - uCam); return mix(c, uFog + uSunL * vec3(1., .86, .66) * pow(max(dot(vd, uSunD), 0.), 7.) * .1, fg); }";
  const LIT = "vec3 shade(vec3 a, vec3 n) { return a * .318 * (uSunL * max(0., dot(n, uSunD)) + mix(uGnd, uSky, n.y * .5 + .5)); }", HEAD = "precision highp float; uniform vec3 uCam, uFog, uSunL, uSunD, uSky, uGnd; uniform float uFogD, uNight, uT, uWild; uniform sampler2D uNoise;\n" + HAZE + LIT;
  const mat = (vs, fs, o = {}) => new THREE.ShaderMaterial(Object.assign({ vertexShader: vs, fragmentShader: fs, uniforms: { ...U, ...uF } }, o));
  const tile = (tiles, x, y) => { const k = Math.floor(x / BIG) + "," + Math.floor(y / BIG); let t = tiles.get(k); if (!t) tiles.set(k, t = { p: [], n: [], c: [], h: [], ix: [], x: Math.floor(x / BIG) * BIG, y: Math.floor(y / BIG) * BIG }); return t; };
  const rnd = s => { const v = Math.sin(s * 12.9898) * 43758.5453; return v - Math.floor(v); };

  // ---------------------------------------------------------------- buildings
  const WALLS = [[0.42, 0.36, 0.29], [0.4, 0.36, 0.3], [0.33, 0.29, 0.25], [0.36, 0.37, 0.36], [0.42, 0.36, 0.3], [0.36, 0.26, 0.2], [0.36, 0.32, 0.27]], BRICK = [0.24, 0.1, 0.065], col = new THREE.Color();
  function building(b, tiles) {
    if (b.gas || b.thin || b.p.length < 6) return; const T = tile(tiles, b.cx, b.cy), p = b.p, n = p.length / 2, h = b.h, st = b.t || 0, r = rnd(b.cx + b.cy * 1.7), k = 0.8 + r * 0.4; let ar = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; ar += p[2 * i] * p[2 * j + 1] - p[2 * j] * p[2 * i + 1]; } if (Math.abs(ar) < 60) return;
    const base = b.unit ? [0.4, 0.41, 0.4] : st < 2 && r < 0.42 ? BRICK : WALLS[st] || WALLS[0], w = base.map(v => v * k), roof = b.c ? col.set(b.c).toArray().map(v => v * 0.8 + 0.02) : [0.2, 0.19, 0.18], see = b.unit ? 0 : st === 2 || st === 5 ? 2 : st === 3 ? 0 : 1;
    const v = (x, y, z, nx, ny, nz, c, u, win) => { T.p.push((x - T.x) / STEP, y / STEP, (z - T.y) / STEP, u / STEP); T.n.push(nx * 127, ny * 127, nz * 127, 0); T.c.push(clamp(c[0], 0, 1) * 255, clamp(c[1], 0, 1) * 255, clamp(c[2], 0, 1) * 255, win * 100); T.h.push((b.cx - T.x) / STEP, (b.cy - T.y) / STEP); return T.p.length / 4 - 1; };
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = p[2 * i], az = p[2 * i + 1], bx = p[2 * j], bz = p[2 * j + 1], l = Math.hypot(bx - ax, bz - az); if (l < 1.2) continue; const s = ar > 0 ? 1 : -1, nx = (bz - az) / l * s, nz = -(bx - ax) / l * s, a = v(ax, 0, az, nx, 0, nz, w, 0, see), q = v(bx, 0, bz, nx, 0, nz, w, l, see), c = v(bx, h, bz, nx, 0, nz, w, l, see), d = v(ax, h, az, nx, 0, nz, w, 0, see); T.ix.push(a, q, c, a, c, d); }
    // houses get a point in the middle, everybody else gets a flat top
    const pitch = st === 0 && !b.unit || st === 4 || st === 6; if (pitch) { const y = h + Math.min(3.4, Math.sqrt(Math.abs(ar) / 2) * 0.24); for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = p[2 * i], az = p[2 * i + 1], bx = p[2 * j], bz = p[2 * j + 1], l = Math.hypot(bx - ax, bz - az) || 1, s = ar > 0 ? 1 : -1, nx = (bz - az) / l * s * 0.5, nz = -(bx - ax) / l * s * 0.5; T.ix.push(v(ax, h - 0.2, az, nx, 0.86, nz, roof, 0, 0), v(bx, h - 0.2, bz, nx, 0.86, nz, roof, 0, 0), v(b.cx, y, b.cy, nx, 0.86, nz, roof, 0, 0)); } }
    else { const o = []; for (let i = 0; i < n; i++) o.push(new THREE.Vector2(p[2 * i], p[2 * i + 1])); let f = []; try { f = THREE.ShapeUtils.triangulateShape(o, []); } catch (e) { return; } const v0 = o.map(q => v(q.x, h, q.y, 0, 1, 0, roof, 0, 0)); for (const [a, q, c] of f) T.ix.push(v0[a], v0[q], v0[c]); }
  }
  // water towers. tall.js has the real one, this is the same rings with fewer sides
  function spun([x, y, kind], tiles) {
    const T = tile(tiles, x, y), q = TALL.KIND[kind], n = 12, v = (px, h, py, nx, ny, nz, c) => { T.p.push((px - T.x) / STEP, h / STEP, (py - T.y) / STEP, 0); T.n.push(nx * 127, ny * 127, nz * 127, 0); T.c.push(...c.map(k => clamp(k * 0.75, 0, 1) * 255), 0); T.h.push((x - T.x) / STEP, (y - T.y) / STEP); return T.p.length / 4 - 1; };
    const ring = (cx, cy, l, c, n) => { const N = TALL.slopes(l), at = l.map(([r, h], j) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * TAU, s = Math.cos(a), t = Math.sin(a); return v(cx + s * r, h, cy + t * r, s * N[j][0], N[j][1], t * N[j][0], c); })); for (let j = 0; j + 1 < l.length; j++) for (let i = 0; i < n; i++) T.ix.push(at[j][i], at[j][i + 1], at[j + 1][i + 1], at[j][i], at[j + 1][i + 1], at[j + 1][i]); };
    ring(x, y, q.tank, q.col, n); if (q.stem) ring(x, y, q.stem.slice(1), q.col, 5); for (let i = 0; i < q.legs; i++) { const a = (i + 0.5) / q.legs * TAU, r = TALL.wide(q.tank, q.top), f = kind === "tin" ? 0.25 : 0.5, w = (d, h, s) => v(x + Math.cos(a) * d - Math.sin(a) * s, h, y + Math.sin(a) * d + Math.cos(a) * s, Math.cos(a), 0, Math.sin(a), q.leg), k = [w(q.foot, 0, -f), w(q.foot, 0, f), w(r, q.top, f), w(r, q.top, -f)]; T.ix.push(k[0], k[1], k[2], k[0], k[2], k[3]); }
  }
  // own is the list of what got put up, so a town can take its share back down
  function* town(map, own) {
    const tiles = new Map(); let n = 0; for (const b of map.buildings) { building(b, tiles); if (!(++n % 40)) yield; }
    for (const t of map.towers || []) { spun(t, tiles); yield; }
    const m = townM ||= mat(`attribute vec4 a4, c4; attribute vec2 h2; uniform sampler2D uBuilt; uniform vec4 uGrid; varying vec3 vC, vN, vW; varying vec4 vH; varying float vS;
void main() { vec3 p = a4.xyz * ${STEP}; vec2 at = modelMatrix[3].xz + h2 * ${STEP}; vN = normal; vC = c4.rgb; vS = c4.a * 2.55; vH = vec4(at, a4.w * ${STEP}, 0.); vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; if (texture2D(uBuilt, (floor(at / ${CH}.) - uGrid.xy + .5) / uGrid.zw).r > .5) gl_Position = vec4(2., 2., 2., 1.); }`, `${HEAD}
varying vec3 vC, vN, vW; varying vec4 vH; varying float vS;
void main() { vec3 n = normalize(vN), a = vC * (.75 + .5 * texture2D(uNoise, vW.xz * .03 + vW.y * .02).r); vec3 e = vec3(0.);
  if (vS > .5) { vec2 g = vec2(vH.z / (vS > 1.5 ? 2.6 : 4.2), vW.y / 3.3), q = fract(g), id = floor(g), aw = fwidth(g); float in_ = smoothstep(.18, .26, q.x) * smoothstep(.82, .74, q.x) * smoothstep(.22, .3, q.y) * smoothstep(.78, .7, q.y); in_ = mix(in_, .3, smoothstep(.35, .8, max(aw.x, aw.y))); float r = fract(sin(dot(id + floor(vH.xy), vec2(12.98, 78.23))) * 43758.5);
    a = mix(a, vec3(.035, .045, .055), in_ * .85); e = mix(vec3(1.5, .86, .38), vec3(.8, 1., 1.25), step(.78, fract(r * 7.))) * in_ * step(vS > 1.5 ? .55 : .72, r) * uNight * .8; }
  gl_FragColor = vec4(haze(shade(a, n) + e, vW), 1.); }`, { side: THREE.DoubleSide });
    for (const T of tiles.values()) { if (!T.ix.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute("a4", new THREE.BufferAttribute(new Int16Array(T.p), 4)); g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(T.n), 4, true)); g.setAttribute("c4", new THREE.BufferAttribute(new Uint8Array(T.c), 4, true)); g.setAttribute("h2", new THREE.BufferAttribute(new Int16Array(T.h), 2)); g.setIndex(T.ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(BIG / 2, 20, BIG / 2), BIG * 0.8); const q = new THREE.Mesh(g, m); q.position.set(T.x, 0, T.y); q.town = true; q.updateMatrix(); q.matrixAutoUpdate = false; scene.add(q); made.push(q); own.push(q); T.p = T.n = T.c = T.h = T.ix = null; yield; }
  }

  // ---------------------------------------------------------------- trees
  // take a picture of each of the real trees from the side, once. whatever the real ones look like, these match
  function picture() {
    const W = 128, H = 192, rt = new THREE.WebGLRenderTarget(W * KINDS.length, H, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), s = new THREE.Scene(), rd = R3.renderer, size = []; s.add(new THREE.HemisphereLight(0xffffff, 0x66665c, 2.4)); const d = new THREE.DirectionalLight(0xffffff, 1.5); d.position.set(0.4, 1, 0.5); s.add(d); d.target.position.set(0, 0, 0);
    const keep = { n: U.uNight.value, fog: U.uFogD.value, ph: U.uPhOn.value, lm: U.uLMc.value.clone(), cam: U.uCam.value.clone(), f: U.uFocus.value.clone(), ht: U.uHtB.value.w, cl: U.uCloud.value, s: U.uSunL.value.clone(), wet: U.uWet.value }; Object.assign(U.uNight, { value: 0 }); U.uFogD.value = 1e6; U.uPhOn.value = 0; U.uLMc.value.set(1e6, 1e6, 1); U.uCam.value.set(0, 6, 60); U.uFocus.value.set(0, 1e4, 0); U.uHtB.value.w = 0; U.uCloud.value = 0; U.uSunL.value.setRGB(0, 0, 0); U.uWet.value = 0;
    const was = rd.getRenderTarget(), auto = rd.autoClear, sh = rd.shadowMap.enabled, cc = rd.getClearColor(new THREE.Color()).clone(), ca = rd.getClearAlpha(); rd.autoClear = false; rd.setRenderTarget(rt); rd.setClearColor(0x2a3320, 0); rd.clear();
    KINDS.forEach((k, i) => {
      // how big it is. the leaves get pushed out from the middle of each bunch in the shader, so that counts too
      const src = R3.low && R3.low[k] ? R3.low[k].far : R3.trees[k]; if (!src) return size.push([1, 1]); const g = src.geometry, P = g.attributes.position, L = g.attributes.cnr; let w = 1, h = 1; for (let v = 0; v < P.count; v++) { const o = L ? Math.hypot(L.getX(v), L.getY(v)) : 0; w = Math.max(w, Math.hypot(P.getX(v), P.getZ(v)) + o); h = Math.max(h, P.getY(v) + o); } size.push([w * 2, h]);
      const q = new THREE.BufferGeometry(); for (const n in g.attributes) if (!g.attributes[n].isInstancedBufferAttribute) q.setAttribute(n, g.attributes[n]); q.setIndex(g.index); for (const n in g.attributes) if (g.attributes[n].isInstancedBufferAttribute) { const z = g.attributes[n].itemSize; q.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(z).fill(n === "iCol" ? 0.4 : 0), z)); }
      const m = src.material.clone(); m.onBeforeCompile = src.material.onBeforeCompile; m.customProgramCacheKey = src.material.customProgramCacheKey; m.side = THREE.DoubleSide; const me = new THREE.InstancedMesh(q, m, 1); me.setMatrixAt(0, new THREE.Matrix4()); me.frustumCulled = false; s.add(me);
      const c = new THREE.OrthographicCamera(-w, w, h, 0, 0.1, 200); c.position.set(0, 0, 60); c.updateMatrixWorld(); rt.viewport.set(i * W, 0, W, H); rt.scissor.set(i * W, 0, W, H); rt.scissorTest = true; rd.setRenderTarget(rt); rd.render(s, c); s.remove(me); m.dispose();
    });
    rd.setRenderTarget(was); rd.autoClear = auto; rd.setClearColor(cc, ca); U.uNight.value = keep.n; U.uFogD.value = keep.fog; U.uPhOn.value = keep.ph; U.uLMc.value.copy(keep.lm); U.uCam.value.copy(keep.cam); U.uFocus.value.copy(keep.f); U.uHtB.value.w = keep.ht; U.uCloud.value = keep.cl; U.uSunL.value.copy(keep.s); U.uWet.value = keep.wet;
    uF.uLeaf.value = rt.texture; return size;
  }
  // every square of woods around one map, planted or planted over. there are trees for a ways past the edge, so a town that shows up goes where some already were
  const wild = (m, i, j) => { const B = m.bounds; return i >= Math.floor((B[0] - EDGE) / CH) && i * CH < B[2] + EDGE && j >= Math.floor((B[1] - EDGE) / CH) && j * CH < B[3] + EDGE; }, woods = new Map();
  function* plant(map) {
    size ||= picture();
    yield; const B = map.bounds, n = WOOD / CH;
    treesM ||= mat(`attribute vec2 iQ; attribute vec4 iC; uniform vec2 uEye; uniform float uTree; uniform vec3 uCam; varying vec2 q; varying vec3 vC, vW; varying float see;
void main() { float k = floor(iC.a * 255. + .5), sz = mod(k, 51.); k = floor(k / 51.); vec3 iP = vec3(iQ * ${WOOD}. + modelMatrix[3].xz, .3 + sz * .1); vec2 z = k < .5 ? vec2(${size[0].map(v => v.toFixed(2))}) : k < 1.5 ? vec2(${size[1].map(v => v.toFixed(2))}) : k < 2.5 ? vec2(${size[2].map(v => v.toFixed(2))}) : k < 3.5 ? vec2(${size[3].map(v => v.toFixed(2))}) : vec2(${size[4].map(v => v.toFixed(2))}); see = smoothstep(uTree - 15., uTree + 15., length(iP.xy - uEye));
  vec2 d = normalize(iP.xy - uCam.xz); float f = fract(iP.x * 3.7) > .5 ? 1. : -1.; vec3 p = vec3(iP.x, 0., iP.y) + vec3(-d.y, 0., d.x) * position.x * z.x * iP.z; p.y = position.y * z.y * iP.z; q = vec2((k + .5 + position.x * f * .98) / ${KINDS.length}., position.y); vC = iC.rgb; vW = p; gl_Position = see > .001 ? projectionMatrix * viewMatrix * vec4(p, 1.) : vec4(2., 2., 2., 1.); }`, `${HEAD}
uniform sampler2D uLeaf; varying vec2 q; varying vec3 vC, vW; varying float see;
void main() { vec4 t = texture2D(uLeaf, q); float b = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (t.a < .35 || b > see) discard; vec3 a = t.rgb / max(t.a, .35) * vC * 2.7; gl_FragColor = vec4(haze(a * .318 * (uSunL * (.18 + .5 * q.y) + mix(uGnd, uSky, .35 + .5 * q.y)), vW), 1.); }`, { side: THREE.DoubleSide });
    for (let i = Math.floor((B[0] - EDGE) / WOOD); i * WOOD < B[2] + EDGE; i++) for (let j = Math.floor((B[1] - EDGE) / WOOD); j * WOOD < B[3] + EDGE; j++) {
      const k = i + "," + j, was = woods.get(k), l = []; for (let a = i * n; a < (i + 1) * n; a++) for (let b = j * n; b < (j + 1) * n; b++) if (maps.some(m => wild(m, a, b))) { l.push(...WORLD.treesAt(a, b)); yield; } if (was) { down(was); woods.delete(k); } if (!l.length) continue; for (let n = l.length - 1, s = 409; n > 0; n--) { s = s * 16807 % 2147483647; const q = s % (n + 1), t = l[n]; l[n] = l[q]; l[q] = t; }      // shuffled, so a square that's way off can skip the last ones and it's still even
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Uint16Array(l.length * 2), c = new Uint8Array(l.length * 4); l.forEach((t, n) => { a.set([(t.x / WOOD - i) * 65535, (t.y / WOOD - j) * 65535], n * 2); c.set([...t.col.map(v => Math.min(255, v * 255)), KINDS.indexOf(t.k === "oak" && t.a > Math.PI ? "oak2" : t.k) * 51 + clamp(Math.round((t.s - 0.3) * 10), 0, 50)], n * 4); }); g.setAttribute("iQ", new THREE.InstancedBufferAttribute(a, 2, true));      // eight bytes a tree, there's a hundred and some thousand of them. which kind it is and how big share one
      g.setAttribute("iC", new THREE.InstancedBufferAttribute(c, 4, true)); g.instanceCount = l.length;
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(WOOD / 2, 8, WOOD / 2), WOOD * 0.72); const m = new THREE.Mesh(g, treesM); m.position.set(i * WOOD, 0, j * WOOD); m.updateMatrix(); m.layers.set(5); m.matrixAutoUpdate = false; m.wood = l.length; scene.add(m); made.push(m); woods.set(k, m); }
  }

  // ---------------------------------------------------------------- the edge of the world
  // two rows of woods that stay as far off as you can see. from up high you can see the real trees behind the town haze over in front of them, so they have to haze over too or it's a dark line in the sky. they don't get any closer, which nobody has ever noticed on a freeway
  function woodsRing() {
    const p = [], ix = [], N = 72; for (const [r, h, k] of [[1, 1, 0], [0.86, 0.8, 1]]) { const o = p.length / 4; for (let i = 0; i <= N; i++) { const a = i / N * TAU; for (const y of [0, 1]) p.push(Math.cos(a) * r, y * h, Math.sin(a) * r, k); if (i < N) { const q = o + i * 2; ix.push(q, q + 2, q + 3, q, q + 3, q + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p.filter((_, i) => i % 4 < 3), 3)); g.setAttribute("row", new THREE.Float32BufferAttribute(p.filter((_, i) => i % 4 === 3), 1)); g.setIndex(ix);
    ring = new THREE.Mesh(g, mat("attribute float row; uniform vec3 uCam; varying vec2 q; varying float k; varying vec3 vW; void main() { k = row; q = vec2(atan(position.z, position.x), position.y); vec3 p = vec3(uCam.x + position.x * 2250., position.y * 44. - 1., uCam.z + position.z * 2250.); vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }", `${HEAD}
varying vec2 q; varying float k; varying vec3 vW;
void main() { vec2 a = normalize(vW.xz - uCam.xz) * (3.1 + k * 1.7); float big = texture2D(uNoise, a * .11 + k * .3).r, mid = texture2D(uNoise, a * .9 + k * .7).g, s = texture2D(uNoise, a * 4.7).r; float h = .2 + .5 * big + .26 * mid + .22 * (s - .5), y = q.y / (k > .5 ? .8 : 1.); if (y > h) discard;
  vec3 c = shade(vec3(.05, .075, .032) * (.7 + .6 * s), normalize(vec3(-a.x, 1.2, -a.y))); gl_FragColor = vec4(mix(c, uFog, mix(mix((k > .5 ? .5 : .68) + .16 * (1. - y / h), .97, smoothstep(14., 40., uCam.y)), 1., uWild)), 1.); }`, { side: THREE.DoubleSide })); ring.frustumCulled = false; ring.matrixAutoUpdate = false; scene.add(ring); made.push(ring);
  }

  // ---------------------------------------------------------------- lights
  // one dot per light, never smaller than a couple of pixels so they don't flicker. inside 200 m the street lights do their own
  function lights(map, own) {
    const p = [], c = [], s = [], add = (x, y, z, r, g, b, size, blink, min) => { p.push(x, z, y); c.push(r, g, b); s.push(size, blink, min); };
    for (const r of map.roads) { if (r.c > 6) continue; const step = r.c === 6 ? 60 : r.c <= 1 ? 46 : 34, w = r.c <= 1 || r.nice; let d = step / 2, k = 0; for (let i = 0; i + 3 < r.p.length; i += 2) { const dx = r.p[i + 2] - r.p[i], dy = r.p[i + 3] - r.p[i + 1], l = Math.hypot(dx, dy), za = r.z ? r.z[i / 2] : 0, zb = r.z ? r.z[i / 2 + 1] : 0; for (; d < l; d += step) { const o = (k++ & 1 ? 1 : -1) * r.w * 0.3; add(r.p[i] + dx * d / l - dy / l * o, r.p[i + 1] + dy * d / l + dx / l * o, lerp(za, zb, d / l) + 7.7, w ? 1 : 1.05, w ? 0.9 : 0.62, w ? 0.72 : 0.25, 0.3, 0, 1); } d -= l; } }
    if (!map.id) for (const l of REFINERY.lights) add(...l, 0);
    for (const b of map.buildings) if (b.h > 38 && !b.unit) add(b.cx, b.cy, b.h + 16, 1.5, 0.06, 0.03, 0.6, 1 + rnd(b.cx), 0);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("c", new THREE.Float32BufferAttribute(c, 3)); g.setAttribute("s", new THREE.Float32BufferAttribute(s, 3));
    lampsM ||= mat(`attribute vec3 c, s; uniform vec2 uEye; uniform vec3 uCam; uniform float uPxH, uT, uNight, uFogD, uWild; varying vec3 vC;
void main() { vec4 v = viewMatrix * vec4(position, 1.); float d = max(1., length(v.xyz)), px = s.x * 1.1 * uPxH / d, m = 2.4 * uPxH / 540.; gl_Position = projectionMatrix * v; gl_PointSize = clamp(px, m, 90.); float on = s.y > .5 ? smoothstep(.2, .7, sin(uT * 2.6 + s.y * 40.)) : 1.;
  vC = c * uNight * on * (1. - uWild) * (px < m ? max(.3, pow(px / m, .55)) : 1.) * mix(1., .25, 1. - exp(-pow(d / (uFogD * 2.2), 2.))) * (s.z > .5 ? smoothstep(${LAMP}., ${LAMP + 40}., length(position.xz - uEye)) : 1.); if (max(vC.r, vC.g) < .01) gl_Position = vec4(2., 2., 2., 1.); }`,
      "varying vec3 vC; void main() { float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; float a = 1. - d; gl_FragColor = vec4(vC * (2.3 * smoothstep(.45, .1, d) + .2 * a * a), 1.); }", { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); const q = new THREE.Points(g, lampsM); q.frustumCulled = false; q.layers.enable(4); q.renderOrder = 8; q.matrixAutoUpdate = false; q.visible = false; scene.add(q); lamps.push(q); own.push(q);
  }

  // ---------------------------------------------------------------- every frame
  const G = { x: 0, y: 0, w: 0, h: 0 };
  // about a second of work on a laptop, so it gets done a few milliseconds a frame while the title is up, and less than that once you're driving
  const maps = [], todo = [];      // whose far copy is up, and the ones still getting put up
  function* make() {
    scene = R3.scene; const B = MAP.bounds; G.x = Math.floor(B[0] / CH) - 6; G.y = Math.floor(B[1] / CH) - 6; G.w = Math.ceil(B[2] / CH) + 6 - G.x; G.h = Math.ceil(B[3] / CH) + 6 - G.y; grid = new THREE.DataTexture(new Uint8Array(G.w * G.h), G.w, G.h, THREE.RedFormat); grid.unpackAlignment = 1; grid.needsUpdate = true; uF.uBuilt.value = grid; uF.uGrid.value.set(G.x, G.y, G.w, G.h);
    woodsRing(); yield* put(MAP);
  }
  function* put(map) { map.far = []; lights(map, map.far); yield; yield* town(map, map.far); yield* plant(map); }
  function down(m) { scene.remove(m); m.geometry.dispose(); for (const l of [made, lamps]) if (l.includes(m)) l.splice(l.indexOf(m), 1); }
  hooks.ready.push(() => maps.push(MAP)); hooks.arrive.push(m => { maps.push(m); if (made) todo.push([m, put(m)]); });
  hooks.leave.push(m => { maps.splice(maps.indexOf(m), 1); if (!made) return; for (let i = todo.length - 1; i >= 0; i--) if (todo[i][0] === m) todo.splice(i, 1); (m.far || []).forEach(down); m.far = null; todo.push([m, plant(m)]); });      // the woods grow back
  // anything past 2600 m is past the end of the camera, so with a few towns loaded most of this doesn't even get looked at
  let lookK = "", lookX = 0, lookY = 0, last = 0;      // last is when the last bite was. on something really slow there's so few frames that 3 ms each would take minutes, and it won't feel 5 more
  hooks.frame.push((dt, night) => {
    const low = env.cine ? 1 : GLIDE.low, on = low > 0.003; if (!made) { if (!on) return; made = []; for (const m of maps) todo.push([m, m === MAP ? make() : put(m)]); todo[0][1].next(); } if (todo.length) { const t = performance.now(); do if (todo[0][1].next().done) { todo.shift(); if (!todo.length) break; } while (performance.now() - t < (env.cine || t - last > 90 ? 8 : 3)); last = t; }
    // there's hundreds of these and they're far off, so only look again when you've gone 20 m. the 20 on the end covers what you'd miss in between
    const e = R3.camera.position, now = made.length + "," + on + "," + ver; if (now !== lookK || Math.hypot(e.x - lookX, e.z - lookY) > 20) { lookK = now; lookX = e.x; lookY = e.z; for (const m of made) { const b = m.geometry.boundingSphere; m.visible = on && !m.gone && (!m.frustumCulled || !b || Math.hypot(b.center.x + m.position.x - e.x, b.center.z + m.position.z - e.z) < 2620 + b.radius); if (m.wood) m.geometry.instanceCount = Math.ceil(m.wood * clamp(1.25 - Math.max(0, Math.hypot(b.center.x + m.position.x - e.x, b.center.z + m.position.z - e.z) - 700) / 1300, 0.4, 1)); } } for (const l of lamps) l.visible = night > 0.02; if (!on && night <= 0.02) return;
    if (ver !== WORLD.version) { ver = WORLD.version; const d = grid.image.data, n = BIG / CH; d.fill(0); WORLD.standing((i, j) => { const x = i - G.x, y = j - G.y; if (x >= 0 && y >= 0 && x < G.w && y < G.h) d[y * G.w + x] = 255; }); grid.needsUpdate = true;
      for (const m of made) if (m.town) { const x = m.position.x / CH - G.x, y = m.position.z / CH - G.y; let up = 0; for (let k = 0; k < n * n; k++) up += d[(y + (k / n | 0)) * G.w + x + k % n] > 0; m.gone = up === n * n; } }      // nothing left to show if the real ones are all standing
    const d = R3.dayAt(SKY.hour), over = env.cloudy || 0, k = d[5] * (1.25 - 0.3 * (1 - night) * (1 - over) + over * 0.25) * (1 - night * 0.5); uF.uSky.value.setRGB(...d[3].map((v, i) => v * k + d[7][i] * 0.9)); uF.uGnd.value.setRGB(...d[4].map((v, i) => v * k + d[7][i] * 0.3));
    const c = R3.camera; uF.uEye.value.set(R3.eye.x, R3.eye.y); uF.uPxH.value = c.projectionMatrix.elements[5] * R3.renderer.domElement.height / 2;
  });
  return { get made() { return made; }, get busy() { return todo.length > 0; } };
})();
