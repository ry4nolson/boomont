// turns the map into geometry. water, parks and rails are built once at load. roads, buildings, trees and street
// furniture are built in 250 m blocks as you get near them and thrown away behind you.
"use strict";
const WORLD = (() => {
  const CH = 250, BIG = 2500;
  const mats = {}, tw = {};                       // materials, and [meters wide, meters tall] per texture tile
  let scene, renderer;
  const chunks = new Map();                       // "i,j" -> {items, built, meshes, trees, props, lamps, spots}
  const ck = (x, y) => Math.floor(x / CH) + "," + Math.floor(y / CH);
  const blank = (k, i, j) => ({ k, i, j, segs: [], blds: [], ends: [], signs: [], posts: [], built: false }), ON_MAP = ["segs", "blds", "ends", "signs", "posts", "blades", "arms"];      // what a block knows from the map. everything else gets made up when it's built
  let track = null;                              // while a town's going in: every block it touched, and how much was in there before it
  function chunkAt(x, y) { const k = ck(x, y); let c = chunks.get(k); if (!c) chunks.set(k, c = blank(k, Math.floor(x / CH), Math.floor(y / CH))); if (track && !track.has(k)) track.set(k, ON_MAP.map(l => c[l] ? c[l].length : 0)); return c; }
  const UP = [0, 1, 0], WHITE = [1, 1, 1];
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // ---------------------------------------------------------------- materials
  // once the graphics chip has a picture, the canvas it was painted on is a second copy just sitting there, so it gets let go. they add up to about 100 mb.
  // keep is for anything that gets painted again later. two textures can share a canvas, so it waits for the last one
  const users = new Map();
  function tex(canvas, srgb = true, keep = false) {
    const t = new THREE.CanvasTexture(canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(FIT.slant, renderer.capabilities.getMaxAnisotropy()); users.set(canvas, (users.get(canvas) || 0) + 1 + (keep ? 1e6 : 0));
    t.onUpdate = () => { t.onUpdate = null; const n = users.get(canvas) - 1; users.set(canvas, n); if (n) return; for (const k in TEX) if (TEX[k] && TEX[k].c === canvas) average(k); canvas.width = canvas.height = 0; }; return t;      // toned() still wants to know what color it was
  }
  // which way a bumpy surface leans. only red and green get kept, shaders.js works out the blue, so it takes half the room
  const bumps = canvas => { const t = tex(canvas, false); t.format = THREE.RGFormat; return t; };
  function makeMaterials() {
    const def = (name, src, w, h, opt, extra = {}) => {
      const T = TEX[src]; tw[name] = [w, h];
      const m = new THREE.MeshStandardMaterial(Object.assign({ map: tex(T.c), vertexColors: true, roughness: 0.92, metalness: 0 }, extra));
      if (T.n) { m.normalMap = bumps(T.n); m.normalScale.set(0.8, 0.8); }
      if (T.m) opt.mask = tex(T.m, false);
      mats[name] = patch(m, opt);
    };
    U.uNoise.value = tex(TEX.noise.c, false); U.uNoise.value.anisotropy = FIT.plain; { const t = U.uWear.value = tex(TEX.wear.c, false); t.type = THREE.UnsignedShort5551Type; t.anisotropy = FIT.plain; }      // stains and cracks. 32 shades of each is plenty, and it takes half the room
    U.uTar.value = tex(TEX.tar.c, false);
    def("asphalt", "asphalt", 10, 10, { road: 1, lane: 1 }); U.uAsph.value = mats.asphalt.map; def("concrete", "concrete", 3, 3, { road: 1, slab: 1 }); def("dirt", "dirt", 8, 8, { road: 1 });
    def("lot", "lot", 6, 16, { road: 1 }); def("lawn", "grass", 14, 14, { road: 1 });
    def("shingle", "shingle", TEX.shingle.c.width > 512 ? 7 : 5, TEX.shingle.c.width > 512 ? 7 : 5, { fade: 1, roof: 1 }); def("gravel", "gravel", 10, 10, { fade: 1, roof: 1, flat: 1 }); def("metal", "metal", 4, 4, { fade: 1, roof: 1, flat: 1 }, { roughness: 0.5, metalness: 0.35 });
    for (const k of ["siding", "clad", "brick", "office", "corrugated", "stone", "apartment"]) def(k, k, 4, 3.2, { fade: 1 }, k === "office" ? { roughness: 0.45, metalness: 0.25 } : {});
    for (const k of ["stucco", "awning", "block"]) def(k, TEX[k] ? k : "stucco", 4, 3.2, { fade: 1 });
    def("kit", "kit", 4, 4, { fade: 1, kit: 1 }, { roughness: 0.7 }); mats.kit2 = mats.kit3 = mats.kit; tw.kit2 = tw.kit3 = tw.kit;
    tw.tarp = [8, 8]; mats.tarp = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide, normalMap: bumps(TEX.water.n), normalScale: new THREE.Vector2(0.25, 0.25) }), { fade: 1 });
    mats.water = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.07, metalness: 0.02, normalMap: mats.tarp.normalMap }), { water: 1 });
    mats.paint = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, transparent: true, opacity: 0.88, depthWrite: false }), { road: 1, p: 1 });
    for (const [m, o] of [["asphalt", { road: 1, lane: 1 }], ["concrete", { road: 1, slab: 1 }], ["paint", { road: 1, p: 1 }]]) { mats[m + "Up"] = patch(mats[m].clone(), { ...o, up: 1 }); tw[m + "Up"] = tw[m]; }
    mats.ao = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: "attribute float k; varying float vK; void main() { vK = k; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying float vK; void main() { gl_FragColor = vec4(0., 0., 0., vK * vK * .55); }" });
    tw.water = tw.paint = [8, 8]; tw.stain = [1, 1];
    // oil under the parking spots and at the lights
    mats.stain = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uNoise: U.uNoise }, vertexShader: "attribute vec3 color; varying vec2 u, w; varying float a; void main() { u = uv * 2. - 1.; a = color.r; w = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "uniform sampler2D uNoise; varying vec2 u, w; varying float a; void main() { float n = texture2D(uNoise, w / 6.).b * .6 + texture2D(uNoise, w / 17.).g * .4; float k = smoothstep(1., .1, length(u) + (n - .5) * 1.3); gl_FragColor = vec4(vec3(.008), k * a); }" });
    { const t = tex(TEX.litter.c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.decal = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { road: 1, flatjunk: 1 }); tw.decal = [1, 1]; }
    mats.wire = new THREE.LineBasicMaterial({ color: 0x0c0d0f, transparent: true, opacity: 0.7 });
    // a line is always a whole pixel wide, so a wire half a mile off came out as a solid black dash that shimmers. far ones thin out instead. uLow is 0 looking straight down, where they're all about as far away
    mats.wire.uLow = { value: 0 }; mats.wire.onBeforeCompile = s => { s.uniforms.uLow = mats.wire.uLow; s.vertexShader = s.vertexShader.replace("void main() {", "varying float vFar; void main() {").replace("#include <project_vertex>", "#include <project_vertex>\n vFar = length(mvPosition.xyz);"); s.fragmentShader = s.fragmentShader.replace("void main() {", "uniform float uLow; varying float vFar; void main() {").replace("#include <alphatest_fragment>", "diffuseColor.a *= mix(1., min(1., 45. / vFar) * exp(-vFar * vFar / 90000.), uLow);\n#include <alphatest_fragment>"); };
    mats.ground = patch(new THREE.MeshStandardMaterial({ map: mats.lawn.map, normalMap: mats.lawn.normalMap, roughness: 0.95 }), { ground: 1 }); mats.bank = patch(new THREE.MeshStandardMaterial({ map: mats.lawn.map, normalMap: mats.lawn.normalMap, roughness: 0.95 }), { ground: 1, bank: 1 }); tw.bank = [14, 14];
  }

  // ---------------------------------------------------------------- geometry collector
  // which way a corner faces, in 8 bytes and not 12. the shaders make it one long again, so all that has to survive is the direction.
  // 4 bytes is too few. the rooms behind the windows go by the direction of the wall, and different ones light up
  function small(l) { const n = l.length / 3, a = new Int16Array(n * 4); for (let i = 0; i < n; i++) { const x = l[i * 3], y = l[i * 3 + 1], z = l[i * 3 + 2], k = 32767 / (Math.hypot(x, y, z) || 1); a[i * 4] = Math.round(x * k); a[i * 4 + 1] = Math.round(y * k); a[i * 4 + 2] = Math.round(z * k); } return new THREE.BufferAttribute(a, 4, true); }
  class Bucket {
    constructor(rd) { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.rd = rd ? [] : null; }
    tri(a, b, c, n, col, N) {                       // corners are [x, y, z, u, v], and roads add [across, along, half width, kind and lanes and age]; winding is flipped to face along n
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      if ((uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0) { const t = b; b = c; c = t; if (N) N = [N[0], N[2], N[1]]; }
      let i = 0; for (const v of [a, b, c]) { const m = N ? N[i++] : n; this.pos.push(v[0], v[1], v[2]); this.nor.push(m[0], m[1], m[2]); this.uv.push(v[3], v[4]); this.col.push(col[0], col[1], col[2]); if (this.rd) this.rd.push(v[5] || 0, v[6] || 0, v[7] || 0, v[8] || 0); }
    }
    quad(a, b, c, d, n, col, N) { this.tri(a, b, c, n, col, N && [N[0], N[1], N[2]]); this.tri(a, c, d, n, col, N && [N[0], N[2], N[3]]); }      // N is a direction for every corner, for things that are round
    // almost everything's made of quads, and two corners of every quad come up twice. those get used twice instead of kept twice, and colors take half the room. a third less of everything.
    // the list of corners stays in the order things went in, one for one, because loose() goes by it
    geometry() {
      const { pos: P, nor: N, uv: T, col: C, rd: D } = this, n = P.length / 3, ix = new Uint32Array(n), keep = []; let m = 0;
      const same = (i, j) => { for (let k = 0; k < 3; k++) if (P[i * 3 + k] !== P[j * 3 + k] || N[i * 3 + k] !== N[j * 3 + k] || C[i * 3 + k] !== C[j * 3 + k]) return false; if (T[i * 2] !== T[j * 2] || T[i * 2 + 1] !== T[j * 2 + 1]) return false; if (D) for (let k = 0; k < 4; k++) if (D[i * 4 + k] !== D[j * 4 + k]) return false; return true; };
      for (let i = 0; i < n; i++) { let j = -1; if (i % 6 > 2) for (let q = i - i % 6; q < i - i % 6 + 3; q++) if (same(i, q)) { j = ix[q]; break; } if (j < 0) { j = m++; keep.push(i); } ix[i] = j; }
      const take = (l, k) => { const a = new Float32Array(m * k); for (let i = 0, o = 0; i < m; i++) for (let q = 0, s = keep[i] * k; q < k; q++) a[o++] = l[s + q]; return a; }, half = new Uint16Array(m * 4); for (let i = 0; i < m; i++) for (let k = 0; k < 3; k++) half[i * 4 + k] = THREE.DataUtils.toHalfFloat(C[keep[i] * 3 + k]);
      const g = new THREE.BufferGeometry(), paint = new THREE.InterleavedBuffer(half, 4); paint.isFloat16BufferAttribute = true;
      g.setAttribute("position", new THREE.BufferAttribute(take(P, 3), 3)); g.setAttribute("normal", small(take(N, 3)));
      g.setAttribute("uv", new THREE.BufferAttribute(take(T, 2), 2)); g.setAttribute("color", new THREE.InterleavedBufferAttribute(paint, 3, 0));      // three and a spare. apple's chips want every corner to start on an even four bytes
      if (D) g.setAttribute("rd", new THREE.BufferAttribute(take(D, 4), 4));
      g.setIndex(new THREE.BufferAttribute(m > 65535 ? ix : Uint16Array.from(ix), 1)); g.computeBoundingSphere(); return g;
    }
  }
  let out = {};                                  // material name -> Bucket, for whatever is being built right now
  let high = false;                              // building a piece of bridge. those get their own copy of the material, the kind you can see through when you're under it
  const bucket = m => { if (KK.still && m === "siding") m = "clad"; if (high && mats[m + "Up"]) m += "Up"; return out[m] || (out[m] = new Bucket(m.startsWith("asphalt"))); };
  let aoP = [], aoK = [];
  // ---------------------------------------------------------------- what you can hit
  // the block being built keeps a list of what's in it. solids stay put: porch posts, bridge legs, whatever's holding up a roof.
  // things come down when you hit them: signs, gas pumps, the trailers at NotOK. bump.js does the hitting
  let cur = null, held = 0;
  function solid(x, y, hw, hl, a, z0, z1) {
    if (!cur || held || z0 > 0.8 || z1 < 0.7 || hw < 0.02 || hl < 0.02) return; const b = buildingAt(x, y); if (b && !b.gas) return;
    if (query(x, y, x, y, "segs").some(s => s.r.c <= 7 && Math.min(s.az, s.bz) < 2 && segDist2(x, y, s.ax, s.ay, s.bx, s.by) < (s.r.w / 2 + 0.2) ** 2)) return;
    cur.solids.push({ x, y, c: Math.cos(a), s: Math.sin(a), hw, hl, z0, z1 });
  }
  // the ones you stand on. p is its corners, y0 to y1 is how tall it is. anything skinny is a sill or a rail, and anything taller is furniture. nothing loose, that stuff moves
  function floor(p, y0, y1) {
    if (!cur || held || y1 < 0.08 || y1 > 0.5 || y0 > 0.2 || Math.abs(polyArea(p)) < 0.3) return; const n = p.length; let thin = Infinity; if (n === 8) for (let i = 0; i < 4; i += 2) thin = Math.min(thin, Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1])); if (thin < 0.35) return;
    cur.floors.push(addFloor(p, y1));
  }
  // draw is whatever puts it in the block's mesh. this remembers which triangles those were, so they can get up and leave.
  // o.legs is for anything you can drive under: [x, y, half wide, half long] for each one, from the middle
  function loose(k, x, y, a, hw, hl, ht, draw, o = {}) {
    if (!cur || held) return draw(); const c = cur, was = {}, id = k + Math.round(x * 10) + "," + Math.round(y * 10); for (const m in out) was[m] = out[m].pos.length / 3;
    held++; draw(); held--; const parts = []; for (const m in out) { const n0 = was[m] || 0, B = out[m]; if (B.pos.length / 3 <= n0) continue; if (c.broke.has(id)) { B.pos.length = B.nor.length = B.col.length = n0 * 3; B.uv.length = n0 * 2; if (B.rd) B.rd.length = n0 * 4; if (!n0) delete out[m]; } else parts.push([m, n0, B.pos.length / 3]); }
    if (parts.length) c.things.push({ k, x, y, x0: x, y0: y, z: 0, a: 0, turn: a, hw, hl, ht, keep: 0.8, hard: 2, col: [0.5, 0.5, 0.5], ...o, parts, pose: p => topple(c, id, p) });
  }
  const _m = new THREE.Matrix4();
  function topple(c, id, p) {
    if (!p.mesh) { c.broke.add(id); p.mesh = []; if (!c.meshes) return;
      for (const [m, n0, n1] of p.parts) { const from = c.meshes.find(q => q.name === m); if (!from) continue; const g = new THREE.BufferGeometry(), A = from.geometry.attributes, ix = from.geometry.index, l = ix.array;
        for (const k in A) { const S = A[k].isInterleavedBufferAttribute ? A[k].data : A[k], s = S.stride || S.itemSize, a = new S.array.constructor((n1 - n0) * s); for (let i = n0; i < n1; i++) for (let j = 0; j < s; j++) a[(i - n0) * s + j] = S.array[l[i] * s + j]; if (S === A[k]) g.setAttribute(k, new THREE.BufferAttribute(a, s, S.normalized)); else { const d = new THREE.InterleavedBuffer(a, s); d.isFloat16BufferAttribute = true; g.setAttribute(k, new THREE.InterleavedBufferAttribute(d, A[k].itemSize, 0)); } }
        const q = g.attributes.position.array; for (let i = 0; i < q.length; i += 3) { q[i] -= p.x0; q[i + 2] -= p.y0; } g.computeBoundingSphere(); l.fill(l[n0], n0, n1); ix.needsUpdate = true;      // what's left behind is a pile of triangles with no size
        const me = new THREE.Mesh(g, mats[m]); me.name = "down"; me.matrixAutoUpdate = false; me.castShadow = from.castShadow; me.receiveShadow = true; me.renderOrder = from.renderOrder; me.layers.mask = from.layers.mask; scene.add(me); c.meshes.push(me); p.mesh.push(me); } }
    BUMP.pose(p, _m); for (const m of p.mesh) { m.matrix.copy(_m); m.matrixWorldNeedsUpdate = true; m.visible = !p.gone; }
  }

  // a sign hung on something else's pole. it does whatever the pole does. p is the pole, once it's been hit
  function hang(p) { const x = p.x0 ?? (p.x0 = p.x), y = p.y0 ?? (p.y0 = p.y); for (const c of near(x, y, 4)) for (const t of c.things || []) if (t.hung && Math.hypot(t.x0 - x, t.y0 - y) < 0.2) { t.hit = 1; for (const k of ["x", "y", "z", "fa", "th", "sq", "hop", "up", "gone"]) t[k] = p[k]; t.pose(t); } }

  const tri2 = (outer, holes) => {
    const V = r => { const a = []; for (let i = 0; i < r.length; i += 2) a.push(new THREE.Vector2(r[i], r[i + 1])); if (a.length > 3 && a[0].equals(a[a.length - 1])) a.pop(); return a; };
    const c = V(outer), hs = (holes || []).map(V).filter(h => h.length > 2); if (c.length < 3) return [[], []];
    try { return [THREE.ShapeUtils.triangulateShape(c, hs), c.concat(...hs)]; } catch (e) { return [[], []]; }
  };
  function flat(outer, holes, y, mat, col = WHITE) {
    const [w, h] = tw[mat], [tris, all] = tri2(outer, holes), b = bucket(mat); floor(outer, 0, y);
    for (const t of tris) { const v = t.map(i => [all[i].x, y, all[i].y, all[i].x / w, -all[i].y / h]); b.tri(v[0], v[1], v[2], UP, col); }
  }
  function strip(p, half, y, mat, col = WHITE) {
    const o = offsets(p), [w, h] = tw[mat], b = bucket(mat);
    for (let i = 0; i + 3 < p.length; i += 2) {
      const k = i / 2, v = (n, s) => { const x = p[2 * n] + o[2 * n] * half * s, z = p[2 * n + 1] + o[2 * n + 1] * half * s; return [x, y, z, x / w, -z / h]; };
      b.quad(v(k, 1), v(k, -1), v(k + 1, -1), v(k + 1, 1), UP, col);
    }
  }
  // ---------------------------------------------------------------- roads
  const Y = { area: 0.02, wet: 0.03, water: 0.045, drive: 0.055, lot: 0.06, walk: 0.075, curb: 0.09, road: 0.105, paint: 0.135 };
  const nodes = new Map();                       // "x,y" -> {n: arms, w: widest road}
  const NK = (x, y) => x + "," + y;
  // a measured color (0xrrggbb) as a tint for a texture, so the average comes out to what the photo says
  const avgs = {}, lin = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  function average(src) {
    let a = avgs[src]; if (a) return a; const g = TEX.canvas(16, 16, x => { x.imageSmoothingQuality = "high"; let q = TEX[src].c; while (q.width > 32) { const p = q; q = TEX.canvas(p.width / 2, p.height / 2, z => z.drawImage(p, 0, 0, p.width / 2, p.height / 2)); } x.drawImage(q, 0, 0, 16, 16); }).getContext("2d").getImageData(0, 0, 16, 16).data; a = [0, 0, 0]; for (let i = 0; i < g.length; i++) if (i % 4 < 3) a[i % 4] += lin(g[i] / 255) / 256; return avgs[src] = a;
  }
  function toned(c, src, k = 1) {
    const a = average(src);
    let q = [16, 8, 0].map(s => lin((c >> s & 255) / 255)); const l = q[0] * 0.3 + q[1] * 0.55 + q[2] * 0.15; q[2] = Math.min(q[2], (q[0] + q[1]) * 0.47); q = q.map(v => Math.max(0.02, v * 0.60 / (l + 0.55)));   // same curve the ground gets
    return q.map((v, i) => Math.min(3, v / a[i] * k));
  }
  function prepRoad(r) {
    if (r._o) return; r._o = offsets(r.p);
    // where a big road changes names and bends at the same spot, both sides get cut to the same line. otherwise there's a wedge missing out of the walk
    if (curbed(r)) for (const at of [0, 1]) { const m = r.p.length - 2, k = at ? m : 0, q = (ends.get(r.p[k] + "," + r.p[k + 1]) || []).filter(q => q !== r && curbed(q) && Math.abs(q.w - r.w) < 0.3).map(q => onward(r, at, q)).find(Boolean); if (!q) continue; const j = at ? m - 2 : 2, near = [r.p[j], r.p[j + 1]], me = [r.p[k], r.p[k + 1]], o = offsets(at ? [...near, ...me, ...q] : [...q, ...me, ...near]); r._o[k] = o[2]; r._o[k + 1] = o[3]; }
    const n = r.p.length / 2, d = r._d = new Float32Array(n); for (let i = 1; i < n; i++) d[i] = d[i - 1] + Math.hypot(r.p[2 * i] - r.p[2 * i - 2], r.p[2 * i + 1] - r.p[2 * i - 1]);
    r._x = [];                                   // stretches with no paint: anywhere another street meets this one
    for (let i = 0; i < n; i++) { const q = nodes.get(NK(r.p[2 * i], r.p[2 * i + 1])); if (q && q.n >= 3) { const k = q.w / 2 + 2.6; r._x.push([d[i] - k, d[i] + k, i]); } }
  }
  // what a road is made of and how old it is. shaders.js says what the numbers mean. a street is the same stuff its whole length, so it goes by name
  let malls = null; const LUM = k => (k >> 16 & 255) * 0.3 + (k >> 8 & 255) * 0.55 + (k & 255) * 0.15;
  // the road that goes around the mall. it's the only dark one out there
  const ring = r => { let l = 0; for (let i = 0; i + 3 < r.p.length; i += 2) l += Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1]); return l > 420 && malls.some(m => Math.hypot(m.x - r.p[0], m.y - r.p[1]) < 520); };
  function made(r) {
    if (r._m) return r._m; const x = r.p[0], y = r.p[1], h = r.n !== undefined ? k3(r.n * 7.3 + 1, r.n * 3.1) : k3(x, y), half = r.w / 2, lanes = Math.max(1, Math.round((r.o ? r.w : half) / 3.5)); if (!malls) malls = MAP.pois.filter(p => p.k === "shop:mall" && p.n === "Parkdale Mall");
    const kind = r.nice ? 5 : r.tar ? 6 + r.tar : r.back || r.dirt ? 9 : r.c <= 1 ? 4 : r.c === 7 && ring(r) ? 6 : r.c >= 6 && (r.k && LUM(r.k) < 185 || h % 14 === 0) ? 3 : r.c >= 6 ? 1 : 2;
    const lane = r.five ? r.w / 5 : kind === 6 && r.w > 8 ? half : r.c >= 7 ? r.w : r.o ? r.w / lanes : half / lanes; return r._m = kind * 1000 + Math.floor(lane * 10) + (1 + h % 97) / 100;
  }
  // curbs that stick up, poured in pieces. some got hit, some sank, some are just gone. they drop for driveways and stop where another street comes in
  const TAN = [1.12, 1.02, 0.86], walkY = f => lerp(Y.walk, Y.road + CURB, f);      // how high the top of the walk gets drawn. f is what kerbAt says
  function kerb(s, y0) {
    if (curbed(s.r)) return lip(s, y0); if (s.r.back) return; const r = s.r, hw = r.w / 2, ww = walkW(r), L = Math.hypot(s.bx - s.ax, s.by - s.ay), o = r._o, i = s.i, p = r.p, b = bucket("concrete"), R = rng(Math.round(s.ax * 11 + s.ay * 17)); if (L < 0.5) return;
    const by = query(Math.min(s.ax, s.bx) - hw - 2, Math.min(s.ay, s.by) - hw - 2, Math.max(s.ax, s.bx) + hw + 2, Math.max(s.ay, s.by) + hw + 2, "segs").filter(q => q.r !== r && q.r.c <= 8 && Math.min(q.az, q.bz) < 1), bad = r.c === 6 ? 1 : 0.45;
    for (const k of [1, -1]) {
      const at = (t, off) => [lerp(p[2 * i] + o[2 * i] * off * k, p[2 * i + 2] + o[2 * i + 2] * off * k, t), lerp(p[2 * i + 1] + o[2 * i + 1] * off * k, p[2 * i + 3] + o[2 * i + 3] * off * k, t)];
      const runs = []; for (let d = 0; d < L;) { const e = Math.min(L, d + 1.1 + R() * 1.5), t = (d + e) / 2 / L, [x, y] = at(t, hw + 0.13), z = R(); let st = "ok";
        if (by.some(q => segDist2(x, y, q.ax, q.ay, q.bx, q.by) < (q.r.w / 2 + 0.05) ** 2)) st = ""; else if (PHOTO.on && PHOTO.paved(...at(t, hw + ww + 1.4)) > 0.5 && urbanAt(...at(t, hw + ww + 5)) > 0.5) st = "low"; else if (z < 0.05 * bad) st = ""; else if (z < 0.17 * bad) st = "hit";
        const l = runs[runs.length - 1]; if (l && l.st === st && st !== "hit") l.e = e; else runs.push({ st, d, e }); d = e; }
      for (const q of runs) { if (!q.st) continue; const hit = q.st === "hit", h = q.st === "low" ? 0.025 : hit ? 0.03 + R() * 0.05 : 0.1, h2 = hit ? 0.02 + R() * 0.08 : h, lean = hit ? (R() - 0.3) * 0.14 : 0, g = hit ? 0.72 + R() * 0.2 : 0.94 + R() * 0.12, C = TAN.map(v => v * g), D = C.map(v => v * 0.62), A = at(q.d / L, 0), B = at(q.e / L, 0), nl = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, n = [(B[1] - A[1]) / nl * k, 0, -(B[0] - A[0]) / nl * k];
        const V = (e, off, y, v) => { const c = at((e ? q.e - 0.012 : q.d) / L, off + lean); return [c[0], y, c[1], (e ? q.e : q.d) / 3, v]; }, f0 = [V(0, hw, y0 - 0.02, 0.1), V(1, hw, y0 - 0.02, 0.1)], t0 = [V(0, hw + 0.05, y0 + h, 0.14), V(1, hw + 0.05, y0 + h2, 0.14)], t1 = [V(0, hw + 0.25, y0 + h, 0.2), V(1, hw + 0.25, y0 + h2, 0.2)], b1 = [V(0, hw + 0.25, 0.02, 0.26), V(1, hw + 0.25, 0.02, 0.26)];
        b.quad(f0[0], f0[1], t0[1], t0[0], [n[0], 0.3, n[2]], D); b.quad(t0[0], t0[1], t1[1], t1[0], UP, C); b.quad(t1[0], t1[1], b1[1], b1[0], [-n[0], 0, -n[2]], D);
        for (const e of [0, 1]) { const m = e ? 1 : -1; b.quad(f0[e], t0[e], t1[e], b1[e], [(B[0] - A[0]) / nl * m, 0, (B[1] - A[1]) / nl * m], D); } }
    }
  }
  // ---- the real curbs, on the big roads. you can hit these, so every height comes from kerbAt in core.js
  // a spot beside the road, t of the way along this piece and off meters out
  const beside = (r, i, k) => (t, off) => { const o = r._o, p = r.p, f = off * k; return [lerp(p[2 * i] + o[2 * i] * f, p[2 * i + 2] + o[2 * i + 2] * f, t), lerp(p[2 * i + 1] + o[2 * i + 1] * f, p[2 * i + 3] + o[2 * i + 3] * f, t)]; };
  // the lip itself, still poured in pieces and still beat up. mlk's is perfect
  function lip(s, y0) {
    const r = s.r, hw = r.w / 2, L = Math.hypot(s.bx - s.ax, s.by - s.ay), b = bucket("concrete"), R = rng(Math.round(s.ax * 11 + s.ay * 17)); if (L < 0.05) return;
    const by = query(Math.min(s.ax, s.bx) - hw - 2, Math.min(s.ay, s.by) - hw - 2, Math.max(s.ax, s.bx) + hw + 2, Math.max(s.ay, s.by) + hw + 2, "segs").filter(q => q.r !== r && q.r.c <= 8 && Math.min(q.az, q.bz) < 1);
    for (const k of [1, -1]) {
      const at = beside(r, s.i, k), runs = [], up = d => kerbAt(...at(d / L, hw + 0.3), true); let f0 = up(0);
      for (let d = 0; d < L;) { const e = Math.min(L, d + 1.1 + R() * 1.5), z = R(), f1 = up(e), [x, y] = at((d + e) / 2 / L, hw + 0.13), flat = f0 === f1 && (f0 === 0 || f0 === 1); let st = "ok";
        if (by.some(q => segDist2(x, y, q.ax, q.ay, q.bx, q.by) < (q.r.w / 2 + 0.05) ** 2)) st = ""; else if (!r.nice && f0 && z < 0.02) st = "gone"; else if (!r.nice && z < 0.085) st = "hit"; else if (!flat) st = "ramp";
        const l = runs[runs.length - 1]; if (l && l.st === st && st === "ok" && l.f1 === f0) { l.e = e; l.f1 = f1; } else runs.push({ st, d, e, f0, f1 }); d = e; f0 = f1; }
      for (const q of runs) { if (!q.st) continue; const hit = q.st === "hit", g = r.nice ? 1.2 : hit ? 0.72 + R() * 0.2 : 0.94 + R() * 0.12, C = r.nice ? [1.3, 1.28, 1.2] : TAN.map(v => v * g), D = C.map(v => v * 0.6), low = y0 + 0.025, h0 = Math.max(low, walkY(q.f0) + 0.006 - (hit ? R() * 0.08 : 0)), h1 = Math.max(low, walkY(q.f1) + 0.006 - (hit ? R() * 0.08 : 0)), lean = hit ? (R() - 0.7) * 0.12 : 0;
        const A = at(q.d / L, 0), B = at(q.e / L, 0), nl = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, n = [(B[1] - A[1]) / nl * k, 0.3, -(B[0] - A[0]) / nl * k], gap = r.nice ? 0 : 0.012, V = (e, off, y, v) => { const c = at((e ? q.e - gap : q.d) / L, off); return [c[0], y, c[1], (e ? q.e : q.d) / 3, v]; };
        if (hit || q.st === "gone") b.quad(V(0, hw + 0.25, y0 - 0.02, 0.1), V(1, hw + 0.25, y0 - 0.02, 0.1), V(1, hw + 0.25, h1 + 0.08, 0.2), V(0, hw + 0.25, h0 + 0.08, 0.2), n, [0.42, 0.36, 0.28]);      // the dirty edge of the walk, where the curb's gone
        if (q.st === "gone") continue;
        b.quad(V(0, hw + lean, y0 - 0.02, 0.1), V(1, hw + lean, y0 - 0.02, 0.1), V(1, hw + 0.05 + lean, h1, 0.16), V(0, hw + 0.05 + lean, h0, 0.16), n, D); b.quad(V(0, hw + 0.05 + lean, h0, 0.16), V(1, hw + 0.05 + lean, h1, 0.16), V(1, hw + 0.25, h1, 0.22), V(0, hw + 0.25, h0, 0.22), UP, C);
        if (q.f0 > 0.5 && q.f1 > 0.5) { const G = (e, off) => { const c = at((e ? q.e : q.d) / L, off); return [c[0], Y.road + 0.022, c[1]]; }, g0 = G(0, hw), g1 = G(1, hw), g2 = G(1, hw - 0.5), g3 = G(0, hw - 0.5); aoP.push(...g0, ...g2, ...g1, ...g0, ...g3, ...g2); aoK.push(0.8, 0, 0.8, 0.8, 0, 0); }      // the dark line where dirt sits in the gutter
      }
    }
  }
  // everything out to the back edge of the walk, as a shape to cut with
  function band(r, i) {
    const l = r._w || (r._w = []); if (l[i] !== undefined) return l[i]; prepRoad(r); const h = r.w / 2 + walkW(r), a = beside(r, i, 1); return l[i] = blade([a(0, h), a(0, -h), a(1, -h), a(1, h)], () => 0);
  }
  // the walk, and the grass running back down behind it. big flat stretches are one piece, ramps get cut up small. whatever's under another street or another walk gets cut out, so nothing flickers
  function walkway(s) {
    const r = s.r, i = s.i, hw = r.w / 2, ww = walkW(r), L = Math.hypot(s.bx - s.ax, s.by - s.ay), pad = hw + ww + SKIRT; if (L < 0.05) return;
    const road = [], tops = [], walks = [], hit = c => c.bb[0] < Math.max(s.ax, s.bx) + pad && c.bb[2] > Math.min(s.ax, s.bx) - pad && c.bb[1] < Math.max(s.ay, s.by) + pad && c.bb[3] > Math.min(s.ay, s.by) - pad;
    for (const q of query(Math.min(s.ax, s.bx) - pad, Math.min(s.ay, s.by) - pad, Math.max(s.ax, s.bx) + pad, Math.max(s.ay, s.by) + pad, "segs")) { if (!curbed(q.r) || !flatSeg(q) || q.r === r && Math.abs(q.i - i) < 2) continue; const l = outline(q.r, q.i); if (l) road.push(...l.cuts.filter(hit)); if (q.r !== r) for (const e of [0, q.r.p.length / 2 - 1]) if (q.i === (e ? e - 1 : 0)) { const c = roundEnd(q.r, e).cut; if (c && hit(c)) road.push(c); } const w = band(q.r, q.i); if (w && hit(w)) { walks.push(w); if (beats(q.r, q.i, r, i)) tops.push(w); } }
    const carve = (f, by) => { let left = [f]; for (const c of by) { const next = []; for (const g of left) { const out = []; let a = g, o; for (const [nx, ny, d] of c.e) { [a, o] = split(a, nx, ny, d); if (o) out.push(o); if (!a) break; } if (a) next.push(...out); else next.push(g); } if (!(left = next).length) break; } return left; };
    const put = (f, by, mat, n, col) => { const b = bucket(mat); for (const g of carve(f, by)) for (let j = 1; j + 1 < g.length; j++) b.tri(g[0], g[j], g[j + 1], n, col); }, cutTop = [...road, ...tops], cutGrass = [...road, ...walks];
    const W = r.nice ? [1.16, 1.14, 1.08] : WHITE, bands = r.nice ? [[0.25, 0.75, "concrete", W], [0.75, 1.95, "brick", [1.15, 1.02, 0.95]], [1.95, ww, "concrete", W]] : [[0.25, ww, "concrete", W]], d0 = r._d[i];
    for (const k of [1, -1]) {
      const at = beside(r, i, k), n = Math.max(1, Math.ceil(L / 1.2)), F = Array.from({ length: n + 1 }, (_, j) => [0.3, ww - 0.02, ww + SKIRT * 0.35, ww + SKIRT].map(o => kerbAt(...at(j / n, hw + o), true))), same = (a, b) => (a[0] === 1 && a[1] === 1 || a[0] === 0 && a[1] === 0) && a[0] === b[0] && b[1] === a[1] && a[3] === 0 && b[3] === 0;
      for (let j = 0; j < n;) { let e = j + 1; while (e < n && same(F[j], F[e]) && same(F[e], F[e + 1])) e++; if (e > j + 1 && !same(F[j], F[j + 1])) e = j + 1;
        const a = F[j], b = F[e], t0 = j / n, t1 = e / n, y = (f, o) => walkY(lerp(f[0], f[1], clamp((o - 0.3) / (ww - 0.32), 0, 1)));
        for (const [o0, o1, mat, col] of bands) { const [w, h] = tw[mat], V = (t, f, o) => { const [x, z] = at(t, hw + o); return mat === "brick" ? [x, y(f, o), z, (d0 + t * L) / w, o / h] : [x, y(f, o), z, x / w, -z / h]; }; put([V(t0, a, o0), V(t1, b, o0), V(t1, b, o1), V(t0, a, o1)], cutTop, mat, UP, col); }
        if (a[1] + b[1] > 0.04) { const O = [0, 0.35, 1], G = (t, f, m) => { const [x, z] = at(t, hw + ww + O[m] * SKIRT); return [x, lerp(-0.04, Y.road + CURB, f[1 + m]), z, x / 14, -z / 14]; }, [x0, z0] = at(0.5, 0), [x1, z1] = at(0.5, 1); for (let m = 0; m < 2; m++) { const q = m ? 0.12 : 0.07; put([G(t0, a, m), G(t1, b, m), G(t1, b, m + 1), G(t0, a, m + 1)], cutGrass, "bank", [(x1 - x0) * q, 0.99, (z1 - z0) * q], WHITE); } }
        j = e; }
    }
  }
  // a street that ends at another one stops at its edge, instead of laying a square corner across it. r.stop is who it runs into, at the start and at the end
  // more is the roads a town hooks on to. they're only looked at where the town touches them
  function stops(roads, more) {
    const at = new Map(), dir = (r, k, j) => { const x = r.p[2 * j] - r.p[2 * k], y = r.p[2 * j + 1] - r.p[2 * k + 1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
    for (const l of [roads, more || []]) for (const r of l) if (r.c <= 7) for (let k = 0, n = r.p.length / 2; k < n; k++) { const id = NK(r.p[2 * k], r.p[2 * k + 1]); if (l === more && !at.has(id)) continue; const m = at.get(id) || at.set(id, []).get(id); if (k) m.push({ r, k, d: dir(r, k, k - 1) }); if (k < n - 1) m.push({ r, k, d: dir(r, k, k + 1) }); }
    const dot = (a, b) => a.d[0] * b.d[0] + a.d[1] * b.d[1];
    for (const l of at.values()) { if (l.length < 3) continue;
      let best = -0.4, A = null, B = null; for (const a of l) for (const b of l) if (a !== b && a.r.c > 1 && b.r.c > 1) { const d = dot(a, b) - (16 - a.r.c - b.r.c) * 0.01; if (d < best) { best = d; A = a; B = b; } } if (!A) continue;      // the two that make the straightest street are the one that keeps going
      for (const a of l) { const r = a.r, last = r.p.length / 2 - 1; if (a === A || a === B || A.r === r || B.r === r || r.c < 2 || r.c === 5 || (A.r.c === 5 || B.r.c === 5) && r.c < 6 || (r.z ? r.z[a.k] : 0) > 0.05 || a.k && a.k !== last || l.some(b => b !== a && dot(a, b) < -0.82)) continue;
        (r.stop = r.stop || [null, null])[a.k ? 1 : 0] = [...new Set([A.r, B.r])]; } }
  }
  // how much of each edge of this piece is left, 0 to 1 along it. null if none of it is
  function trim(r, i, half) {
    if (!r.stop) return undefined; const p = r.p, o = r._o, L = r._d[i + 1] - r._d[i], out = [[0, 1], [0, 1]]; let cut = false;
    for (const e of [0, 1]) { const by = r.stop[e]; if (!by || (e ? r._d[r._d.length - 1] - r._d[i + 1] : r._d[i]) > 30) continue;
      const inside = (x, y) => by.some(q => { const h = (q.w / 2 - 0.04) ** 2; for (let j = 0; j + 3 < q.p.length; j += 2) if (segDist2(x, y, q.p[j], q.p[j + 1], q.p[j + 2], q.p[j + 3]) < h) return true; return false; });
      for (const s of [0, 1]) { const f = (s ? -1 : 1) * half, pt = t => [lerp(p[2 * i] + o[2 * i] * f, p[2 * i + 2] + o[2 * i + 2] * f, t), lerp(p[2 * i + 1] + o[2 * i + 1] * f, p[2 * i + 3] + o[2 * i + 3] * f, t)]; if (!inside(...pt(e))) continue; cut = true;
        const n = Math.max(1, Math.ceil(L / 0.5)); let k = 1; while (k <= n && inside(...pt(e ? 1 - k / n : k / n))) k++; let a = (k - 1) / n, b = Math.min(1, k / n); if (k <= n) for (let j = 0; j < 6; j++) { const m = (a + b) / 2; if (inside(...pt(e ? 1 - m : m))) a = m; else b = m; } out[s][e] = e ? 1 - b : b; } }
    if (!cut) return undefined; for (const q of out) if (q[0] > q[1]) q[0] = q[1] = (q[0] + q[1]) / 2; return out[0][1] - out[0][0] < 1e-3 && out[1][1] - out[1][0] < 1e-3 ? null : out;
  }
  // ---- who's on top. two streets that cross are at the same height, so if both get drawn the graphics chip flips a coin for every pixel, every frame,
  // and the corner flickers. so only one gets drawn. the bigger street keeps its pavement and the other one gets cut out around it
  let niceEnds = null; const LIFT = r => (8 - Math.min(8, r.c)) * 0.0016, TUCK = 0.02;      // the one that got cut still slides this far under, so there's no gap
  const nice = r => r.nice ? 1 : 0;      // mlk beats everybody
  const beats = (a, i, b, j) => (a === b ? i - j : nice(b) - nice(a) || a.c - b.c || b.wide - a.wide || (a.n ?? 1e9) - (b.n ?? 1e9) || a.id - b.id) < 0;
  // the outline of one piece of street, the same corners it gets drawn with
  function outline(r, i) {
    const l = r._q || (r._q = []); if (l[i] !== undefined) return l[i]; prepRoad(r); const h = r.w / 2, T = trim(r, i, h), p = r.p, o = r._o; if (T === null) return l[i] = null;
    const q = [[0, h], [0, -h], [1, -h], [1, h]].map(([e, a]) => { const u = T ? T[a > 0 ? 0 : 1][e] : e; return [lerp(p[2 * i] + o[2 * i] * a, p[2 * i + 2] + o[2 * i + 2] * a, u), lerp(p[2 * i + 1] + o[2 * i + 1] * a, p[2 * i + 3] + o[2 * i + 3] * a, u)]; });
    const za = r.z ? r.z[i] : 0, zb = r.z ? r.z[i + 1] : 0, z = (x, y) => za === zb ? za : lerp(za, zb, segT(x, y, p[2 * i], p[2 * i + 1], p[2 * i + 2], p[2 * i + 3]));
    const cut = blade(q, z), two = cut ? [cut] : [blade([q[0], q[1], q[2]], z), blade([q[0], q[2], q[3]], z)].filter(Boolean);      // a really tight bend folds over itself. that one goes in halves
    // where this piece runs into the next one, cut a hair past the line instead of short of it. otherwise a sliver of the other street shows between them
    if (cut) for (const [k, end] of [[i, 0], [i + 1, 1]]) { const x = p[2 * k], y = p[2 * k + 1], nd = nodes.get(NK(x, y)), last = k === 0 || k === p.length / 2 - 1; if (last && !(r.nice && nd && nd.n > 1)) continue; const ux = p[2 * i + 2] - p[2 * i], uy = p[2 * i + 3] - p[2 * i + 1], L = Math.hypot(ux, uy) || 1, s = end ? -1 : 1;
      let best = null, bd = 0.9; for (const e of cut.e) { const d = (e[0] * ux + e[1] * uy) / L * s; if (d > bd && Math.abs(e[0] * x + e[1] * y - e[2]) < 0.3) { bd = d; best = e; } } if (best) best[3] = -TUCK; }
    if (cut) cut.r = r; return l[i] = { T, cuts: two };
  }
  // a shape to cut with: every side as a line, and what's inside is on the plus side of all of them. null if it's dented
  function blade(q, z) {
    let A = 0; const n = q.length, e = [], bb = [1e9, 1e9, -1e9, -1e9]; for (let k = 0; k < n; k++) { const a = q[k], b = q[(k + 1) % n]; A += a[0] * b[1] - a[1] * b[0]; bb[0] = Math.min(bb[0], a[0]); bb[1] = Math.min(bb[1], a[1]); bb[2] = Math.max(bb[2], a[0]); bb[3] = Math.max(bb[3], a[1]); } if (Math.abs(A) < 0.02) return null; const s = Math.sign(A);
    for (let k = 0; k < n; k++) { const a = q[k], b = q[(k + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 1e-3) continue; const nx = -dy / l * s, ny = dx / l * s; e.push([nx, ny, nx * a[0] + ny * a[1]]); }
    for (const [nx, ny, d] of e) for (const a of q) if (a[0] * nx + a[1] * ny < d - 1e-3) return null;
    return { e, z, bb };
  }
  // the round end of a street, or null if it doesn't get one
  function roundEnd(r, k) {
    const m = r._r || (r._r = {}); if (m[k] !== undefined) return m[k];
    const x = r.p[2 * k], z = r.p[2 * k + 1], h = r.z ? r.z[k] : 0, ww = walkW(r), q = nodes.get(NK(x, z));
    const wide = r.c === 6 && q && q.n === 1 && h < 0.5 ? [8.6, 7.2, 6].find(R => ![0, 1, 2, 3, 4, 5, 6, 7].some(i => { const X = x + Math.cos(i * 0.785) * (R + ww + 0.6), Z = z + Math.sin(i * 0.785) * (R + ww + 0.6); return buildingAt(X, Z) || inWater(X, Z); })) || 0 : 0, rad = Math.max(wide, r.w / 2);      // a street that ends gets a round to turn around in
    let gx = 0, gz = 0; if (r.z) { const j = k ? k - 1 : 1, dx = r.p[2 * j] - x, dz = r.p[2 * j + 1] - z, g = (r.z[j] - h) / (dx * dx + dz * dz || 1); gx = dx * g; gz = dz * g; }      // on a ramp it leans with the street
    const drawn = wide || !(r.stop && r.stop[k ? 1 : 0]), cut = drawn && blade(Array.from({ length: 20 }, (_, i) => [x + Math.cos(i / 20 * TAU) * rad, z + Math.sin(i / 20 * TAU) * rad]), (X, Z) => h + (X - x) * gx + (Z - z) * gz);
    if (cut) cut.round = 1;
    return m[k] = { x, z, h, ww, q, wide, rad, gx, gz, drawn, cut };
  }
  // lay down pavement: flat shapes with bent out corners, minus whatever's under somebody else. i is which piece of the street, or null for the round end at point k
  function lay(r, i, k, shapes, mat, col) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const f of shapes) for (const v of f) { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); y0 = Math.min(y0, v[2]); y1 = Math.max(y1, v[2]); }
    const by = [], seen = new Set(), base = Y.road + LIFT(r), add = c => { if (c && c.bb[0] < x1 && c.bb[2] > x0 && c.bb[1] < y1 && c.bb[3] > y0) by.push(c); };
    for (const s of query(x0, y0, x1, y1, "segs")) { const q = s.r; if (q.c > 8) continue; if (i === null ? nice(q) >= nice(r) : beats(q, s.i, r, i)) { const l = outline(q, s.i); if (l) l.cuts.forEach(add); }
      if (i === null && !seen.has(q)) { seen.add(q); for (const e of [0, q.p.length / 2 - 1]) if (q === r ? e < k : beats(q, 0, r, 0)) add(roundEnd(q, e).cut); } }
    if (i !== null && !r.nice) { if (!niceEnds) niceEnds = maps.flatMap(m => m.roads).filter(q => q.nice).flatMap(q => [roundEnd(q, 0).cut, roundEnd(q, q.p.length / 2 - 1).cut]); niceEnds.forEach(add); }      // and so do its round ends, or a tan street runs through the middle of them
    const b = bucket(mat), tuck = new Set(), hid = (x, y) => { for (const c of tuck) if (c.e.every(([nx, ny, d]) => x * nx + y * ny > d - 0.004)) return true; return false; };
    for (const f of shapes) { let left = [f];
      for (const c of by) { const next = []; for (const g of left) { const out = []; let g_ = g; for (const [nx, ny, d, t = TUCK] of c.e) { const [a, o] = split(g_, nx, ny, d + (c.r === r || r.nice ? TUCK : t));      // a street never does that to itself
            if (o) out.push(o); g_ = a; if (!a) break; }
          if (!g_) { next.push(g); continue; } let dz = 0, top = -1; for (const v of g_) { const h = v[1] - base - c.z(v[0], v[2]); dz += h / g_.length; top = Math.max(top, h); } if (Math.abs(dz) > 0.06 || c.round && top > 0.02) { next.push(g); continue; } tuck.add(c); next.push(...out); } if (!(left = next).length) break; }      // one's over the other, like a bridge, or it's a round end that tips down into the ground. leave it alone
      const under = (v, c, d0) => c.e.every(([nx, ny, d]) => v[0] * nx + v[2] * ny > d + d0);
      for (const g of left) { if (i !== null && tuck.size && g.every((v, j) => { const w = g[(j + 1) % g.length]; return hid(v[0], v[2]) && hid((v[0] + w[0]) / 2, (v[2] + w[2]) / 2); }) && hid(g.reduce((t, v) => t + v[0], 0) / g.length, g.reduce((t, v) => t + v[2], 0) / g.length)) continue;      // a crumb, all of it tucked under. sometimes under two, along the line where they meet. round ends keep theirs, it fills the crack where two pieces of a street meet
        const l = g.map(v => { for (const c of tuck) if (under(v, c, 0.001)) { v = v.slice(); v[1] -= 0.003; break; } return v; }); for (let j = 1; j + 1 < l.length; j++) b.tri(l[0], l[j], l[j + 1], UP, col); } }
  }
  // cut a shape along a line. [the plus side, the other side], null for nothing
  function split(f, nx, ny, d) {
    const n = f.length, s = f.map(v => v[0] * nx + v[2] * ny - d); if (s.every(v => v <= 1e-4)) return [null, f]; if (s.every(v => v >= -1e-4)) return [f, null]; const a = [], b = [];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, u = s[i], w = s[j]; if (u >= 0) a.push(f[i]); if (u <= 0) b.push(f[i]); if (u > 0 && w < 0 || u < 0 && w > 0) { const t = u / (u - w), m = f[i].map((v, k) => lerp(v, f[j][k], t)); a.push(m); b.push(m); } }
    return [a.length > 2 ? a : null, b.length > 2 ? b : null];
  }
  function segGeom(s) { high = Math.max(s.az, s.bz) > 3; streetGeom(s); high = false; }
  function streetGeom(s) {
    const r = s.r, i = s.i, p = r.p; prepRoad(r);
    const half = r.w / 2, o = r._o, up = r.z && (r.z[i] > 0.05 || r.z[i + 1] > 0.05), za = r.z ? r.z[i] : 0, zb = r.z ? r.z[i + 1] : 0, lift = LIFT(r);
    const P = (e, off, y, w, h) => { const k = i + e, x = p[2 * k] + o[2 * k] * off, z = p[2 * k + 1] + o[2 * k + 1] * off; return [x, y + (e ? zb : za), z, x / w, -z / h]; };
    const rib = (a, b, y, mat, col) => { const [w, h] = tw[mat]; bucket(mat).quad(P(0, a, y, w, h), P(0, b, y, w, h), P(1, b, y, w, h), P(1, a, y, w, h), UP, col); };
    if (r.c >= 9) return rib(1, -1, Y.walk - 0.004, "concrete", WHITE);
    const ww = walkW(r), dirt = r.c === 8 || r.dirt;
    const real = ww && curbed(r) && flatSeg(s); if (real) walkway(s); else if (ww) rib(half + ww, -half - ww, Y.walk, "concrete", r.nice ? [1.16, 1.14, 1.08] : WHITE); if (r.nice && ww && !up) { if (!real) streets.walks(s, P, half); if (r.med) streets.median(s); }
    if (r.back || r.dirt) rib(half + 0.3, -half - 0.3, Y.curb, "dirt", [0.62, 0.62, 0.5]); else if (r.c <= 7) { const lip = half + (!ww && Math.max(za, zb) > BANK ? 0 : 0.26); rib(lip, -lip, Y.curb, "concrete", ww ? [1.25, 1.24, 1.2] : [0.72, 0.7, 0.66]); }      // up high it stops at the wall, or it sticks out the other side
    const lanes = Math.max(1, Math.round((r.o ? r.w : r.w / 2) / 3.5)), lane = r.five ? r.w / 5 : r.o ? r.w / lanes : half / lanes, info = [half, made(r)]; if (r.c >= 2 && r.c <= 6 && r.c !== 5 && (real || !r.nice && !up)) kerb(s, Y.road + lift);
    const line_ = outline(r, i); if (!line_) return; const T = line_.T, mat = dirt ? "dirt" : "asphalt";
    { const [w, h] = tw[mat], q = (e, a) => { const g = k => [...P(k, a, Y.road + lift, w, h), a, r._d[i + k], ...info], u = T ? T[a > 0 ? 0 : 1][e] : e; if (u === e) return g(e); const A = g(0), B = g(1); return A.map((v, n) => lerp(v, B[n], u)); }, v = [q(0, half), q(0, -half), q(1, -half), q(1, half)];
      lay(r, i, 0, [[v[0], v[1], v[2]], [v[0], v[2], v[3]]], mat, r.k ? toned(r.k, mat, dirt ? 1 : 0.8) : dirt ? [1.1, 1, 0.85] : r.c <= 1 ? [1.28, 1.26, 1.22] : r.c === 7 ? [1.1, 1.08, 1.04] : WHITE); }
    if (up) { if (Math.max(za, zb) <= BANK) bank(r, i); else { deck(s, half + ww, za, zb, P); if (r.bank.on[i]) bank(r, i); } }
    const mall = made(r) >= 6000 && r.w > 8; if (r.c > 5 && !mall) return;
    // paint, skipping junctions
    const d0 = r._d[i], d1 = r._d[i + 1], L = d1 - d0; if (L < 0.2) return;
    const y = Y.paint + lift;
    const at = (d, off) => { const t = (d - d0) / L, a = P(0, off, y, 8, 8), b = P(1, off, y, 8, 8); return a.map((v, k) => lerp(v, b[k], t)); };
    const line = (a, b, off, hw, col) => {
      a = Math.max(a, d0); b = Math.min(b, d1); if (b - a < 0.05) return;
      let runs = [[a, b]];
      if (r.c > 1) for (const [x0, x1] of r._x) runs = runs.flatMap(([u, v]) => x1 <= u || x0 >= v ? [[u, v]] : [[u, x0], [x1, v]].filter(q => q[1] - q[0] > 0.05));
      if (hw < 0.1) runs = runs.flatMap(([u, v]) => { const out = []; let s0 = u; const n = Math.max(1, Math.ceil((v - u) / 2)); let from = null; for (let k = 0; k < n; k++) { const a0 = u + (v - u) * k / n, a1 = u + (v - u) * (k + 1) / n, m = at((a0 + a1) / 2, off); if (covered(m[0], m[2], m[1], r)) { if (from !== null) out.push([from, a0]); from = null; } else if (from === null) from = a0; } if (from !== null) out.push([from, v]); return out; });
      for (const [u, v] of runs) bucket("paint").quad(at(u, off + hw), at(u, off - hw), at(v, off - hw), at(v, off + hw), UP, col);
    };
    const YEL = r.nice ? [0.86, 0.53, 0.06] : [0.72, 0.45, 0.05], WHT = r.nice ? [0.9, 0.9, 0.86] : [0.72, 0.72, 0.68];
    if (r.five) for (const e of [1, -1]) { line(d0, d1, e * (r.w / 10 + 0.1), 0.06, YEL); for (let k = Math.floor(d0 / 12); k * 12 < d1; k++) line(k * 12, k * 12 + 3.2, e * (r.w / 10 - 0.16), 0.06, YEL); }
    else if (!r.o && (r.c <= 4 || mall)) { const e = r.med ? streets.MED + 0.2 : 0.17; line(d0, d1, e, 0.07, YEL); line(d0, d1, -e, 0.07, YEL); }
    if (r.c <= 1 || r.c === 5) {
      // where an exit's got a lane of its own beside the loop (aux in map.json) the line between them is short and fat, so you can tell you're allowed over it. every 9 m, 3 of them painted
      if (r.o && (r.up || r.hooked)) for (let k = Math.floor(d0 / 9), a, b; a = Math.max(d0, k * 9), k * 9 < d1; k++) { b = Math.min(d1, k * 9 + 9); if (b - a < 0.05) continue; if (exitLane(...at((a + b) / 2, half - 0.35))) line(k * 9, k * 9 + 3, half - 0.35, 0.17, WHT); else line(a, b, half - 0.35, 0.08, WHT); } else line(d0, d1, half - 0.35, 0.08, WHT);
      const cut = r.aux ? r.aux[0] < 60 ? [r.aux[1], 1e9] : [-1, r.aux[0]] : [-1, 1e9]; line(Math.max(d0, cut[0]), Math.min(d1, cut[1]), -half + 0.35, 0.08, r.o ? YEL : WHT);
    }
    const dash = off => { for (let k = Math.floor(d0 / 12); k * 12 < d1; k++) line(k * 12, k * 12 + 3.2, off, 0.075, WHT); };
    if (r.five) { dash(r.w * 0.3); dash(-r.w * 0.3); } else for (let k = 1; k < lanes; k++) { const off = r.o ? -half + k * (r.w / lanes) : k * (half / lanes); dash(off); if (!r.o) dash(-off); }
    // turn arrows would be nice. for now: stop bars and crosswalks where the lights are
    for (const [x0, x1, vi] of r._x) {
      const q = nodes.get(NK(p[2 * vi], p[2 * vi + 1])); if (!q.sig || r.c > 4) continue;
      for (const [dd, dir] of [[x0, -1], [x1, 1]]) {
        if (dd < d0 || dd >= d1 || d1 - d0 < 3) continue;
        for (let off = -half + 0.6; off < half - 0.3; off += 1.15) line(Math.min(dd, dd + dir * 2.4), Math.max(dd, dd + dir * 2.4), off, 0.28, WHT);
        const b = dd + dir * 3.6, s0 = r.o ? -half + 0.3 : dir < 0 ? 0.35 : -half + 0.3, s1 = r.o ? half - 0.3 : dir < 0 ? half - 0.3 : -0.35;
        if (!(r.o && dir > 0)) line(b - 0.25, b + 0.25, (s0 + s1) / 2, (s1 - s0) / 2, WHT);
        if (!(r.o && dir > 0)) for (let k = 0; k * lane < s1 - s0 - 1; k++) { const o = s0 + (k + 0.5) * lane, e = Math.max(d0, Math.min(d1, b + dir * 13)), f = Math.max(d0, Math.min(d1, b)); if (Math.abs(e - f) < 1) continue; const q = [[f, o - 0.55, 0, 0], [f, o + 0.55, 1, 0], [e, o + 0.55, 1, 1], [e, o - 0.55, 0, 1]].map(([d, w, u, v]) => { const a = at(d, w); a[1] = Y.paint + lift - 0.012; a[3] = u; a[4] = v; return a; }); bucket("stain").quad(...q, UP, [0.55, 0, 0]); }
      }
    }
  }
  // is there an exit's own lane right on the other side of this line?
  function exitLane(x, y, z) { return query(x - 5, z - 5, x + 5, z + 5, "segs").some(({ r, i, ax, ay, bx, by }) => { if (!r.aux || segDist2(x, z, ax, ay, bx, by) > 16) return false; prepRoad(r); const d = lerp(r._d[i], r._d[i + 1], segT(x, z, ax, ay, bx, by)); return d > r.aux[0] && d < r.aux[1]; }); }
  // is this bit of road under somebody else's lanes? then their paint wins
  function covered(x, z, y, r) { for (const s of query(x, z, x, z, "segs")) { const q = s.r; if (q === r || q.c > 5 || (q.n && q.n === r.n && q.o === r.o) || q.c > r.c || (q.c === r.c && q.w <= r.w)) continue; if (Math.abs(lerp(s.az, s.bz, 0.5) - (y - Y.paint)) > 1.5) continue; if (segDist2(x, z, s.ax, s.ay, s.bx, s.by) < (q.w / 2 - 0.5) ** 2) return true; } return false; }
  // grass slopes down from anything raised only a little, and up against the bottom of the walls. same shape as hill() in core.js, cut in strips and shaded round
  const STRIPS = [0, 0.22, 0.5, 0.78, 1];
  function bank(r, i) {
    const B = r.bank, o = r._o, p = r.p, b = bucket("bank");
    for (const k of [1, -1]) {
      const R = k > 0 ? B.l : B.r, V = [], N = []; for (const n of [i, i + 1]) { const m = Math.hypot(o[2 * n], o[2 * n + 1]) || 1, vs = [], ns = [], T = B.t[n];
        for (const u of STRIPS) { const d = (B.half + R[n] * u / m) * k, x = p[2 * n] + o[2 * n] * d, y = p[2 * n + 1] + o[2 * n + 1] * d, s = T * hillD(u) / Math.max(0.5, R[n]), l = Math.hypot(1, s); vs.push([x, T * hill(u) + lerp(0.085, -0.04, u), y, x / 14, -y / 14]); ns.push([o[2 * n] / m * k * s / l, 1 / l, o[2 * n + 1] / m * k * s / l]); } V.push(vs); N.push(ns); }
      for (let j = 0; j + 1 < STRIPS.length; j++) b.quad(V[0][j], V[0][j + 1], V[1][j + 1], V[1][j], N[0][j], WHITE, [N[0][j], N[0][j + 1], N[1][j + 1], N[1][j]]);
    }
  }
  // the sides, rails and legs of anything off the ground
  function deck(s, hw, za, zb, P) {
    const b = bucket("concrete"), dx = s.bx - s.ax, dz = s.by - s.ay, L = Math.hypot(dx, dz) || 1, C = [0.86, 0.85, 0.82], hi = Math.min(za, zb) > 4.6;
    for (const k of [1, -1]) {
      const n = [-dz / L * k, 0, dx / L * k], q = (e, off, y) => { const v = P(e, off * k, y, 3, 3); return [v[0], v[1], v[2], (e ? L : 0) / 3, v[1] / 3]; };
      for (const [t0, t1] of railsOf(s.r, s.i, k)) {
        const w = (t, off, y) => { const a = q(0, off, y), c = q(1, off, y); return a.map((v, m) => lerp(v, c[m], t)); }, lo = t => hi ? -1.1 : -lerp(za, zb, t), up = t => railTop(lerp(za, zb, t));      // the wall comes up out of the road, it doesn't start at full height
        b.quad(w(t0, hw, up(t0)), w(t1, hw, up(t1)), w(t1, hw, lo(t1)), w(t0, hw, lo(t0)), n, C);
        b.quad(w(t0, hw, up(t0)), w(t1, hw, up(t1)), w(t1, hw - RAIL, up(t1)), w(t0, hw - RAIL, up(t0)), UP, [1.1, 1.1, 1.06]);
        b.quad(w(t0, hw - RAIL, up(t0)), w(t1, hw - RAIL, up(t1)), w(t1, hw - RAIL, 0.1), w(t0, hw - RAIL, 0.1), n.map(v => -v), C);
      }
    }
    plug(s, hw, za, zb, P, b, C, hi);
    if (hi) {
      const q = (e, off) => { const v = P(e, off, -1.1, 3, 3); return v; };
      b.quad(q(0, hw), q(0, -hw), q(1, -hw), q(1, hw), [0, -1, 0], [0.5, 0.5, 0.5]);
      if (Math.floor(s.r._d[s.i] / 12) !== Math.floor(s.r._d[s.i + 1] / 12)) {      // a pair of legs every 12 meters or so
        const mx = (s.ax + s.bx) / 2, mz = (s.ay + s.by) / 2, top = (za + zb) / 2 - 1.1;
        for (const k of hw > 5 ? [-0.6, 0.6] : [0]) { const px = mx - dz / L * hw * k, pz = mz + dx / L * hw * k; if (!inRoad(px, pz, top) && !TRAINS.onLine(px, pz, 1)) box(px, 0, pz, 1.1, top, 1.1, Math.atan2(dx, -dz), "concrete", [0.8, 0.79, 0.76]); }
      }
    }
  }
  // the low part of a ramp is walls all the way down with nothing inside, and a bridge is a lid, a bottom and two sides. so wherever one of those stops, or there's no rail because somebody else's lanes are supposed to be there,
  // it needs something across the hole or you can see right in from underneath. most of it ends up buried, and that's fine. tools/bellycheck.js looks for the ones this misses
  function plug(s, hw, za, zb, P, b, C, hi) {
    const { r, i } = s, dx = s.bx - s.ax, dz = s.by - s.ay, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, low = y => hi ? y - 1.1 : -0.05;
    // is it a ramp that's solid all the way down right there, at that height?
    const ramp = (x, y, z) => query(x, y, x, y, "segs").some(q => !(q.r === r && q.i === i) && q.r.c <= 7 && Math.min(q.az, q.bz) <= 4.6 && segDist2(x, y, q.ax, q.ay, q.bx, q.by) < (q.r.w / 2 + walkW(q.r)) ** 2 && Math.abs(lerp(q.az, q.bz, segT(x, y, q.ax, q.ay, q.bx, q.by)) - z) < 1.5);
    const wall = (p, q, n) => { const v = (a, y, u) => [a[0], y, a[2], u / 3, y / 3], l = Math.hypot(q[0] - p[0], q[2] - p[2]); b.quad(v(p, p[1], 0), v(q, q[1], l), v(q, low(q[1]), l), v(p, low(p[1]), 0), n, C); };
    for (const e of [0, 1]) {
      const z = e ? zb : za, d = e ? 1 : -1, last = e ? i === r.z.length - 2 : i === 0; if (z <= BANK) continue;      // two roads that meet at an angle leave a crack, so the end of a road always gets one
      if (last || !hi && [-0.9, -0.45, 0, 0.45, 0.9].some(k => { const p = P(e, hw * k, 0, 1, 1); return !ramp(p[0] + ux * d * 0.6, p[2] + uz * d * 0.6, z); })) wall(P(e, hw, 0, 1, 1), P(e, -hw, 0, 1, 1), [ux * d, 0, uz * d]);
    }
    for (const k of [1, -1]) {
      const A = P(0, hw * k, 0, 1, 1), B = P(1, hw * k, 0, 1, 1), at = t => A.map((v, m) => lerp(v, B[m], t)), n = [-uz * k, 0, ux * k]; let from = 0;
      for (const [t0, t1] of [...railsOf(r, i, k), [1, 1]]) { if (t0 - from > 0.001) wall(at(from), at(t0), n); from = t1; }
    }
  }
  // and a round end up in the air needs a bottom and an edge wherever it sticks out past the bridge it's on
  function belly(x, z, rad, h, gx, gz) {
    const segs = query(x - rad, z - rad, x + rad, z + rad, "segs").filter(s => s.r.c <= 7 && Math.abs(lerp(s.az, s.bz, segT(x, z, s.ax, s.ay, s.bx, s.by)) - h) < 1.5), N = 20, C = [0.86, 0.85, 0.82];
    const on = (px, py) => segs.some(s => { const dx = s.bx - s.ax, dy = s.by - s.ay, L = Math.hypot(dx, dy) || 1, u = ((px - s.ax) * dx + (py - s.ay) * dy) / L; return u > -0.1 && u < L + 0.1 && Math.abs((px - s.ax) * dy - (py - s.ay) * dx) / L < s.r.w / 2 + walkW(s.r); });
    high = h > 3; const b = bucket("concrete"), V = (t, q, y) => { const a = Math.cos(t) * q, c = Math.sin(t) * q; return [x + a, (y === null ? -0.05 : h + a * gx + c * gz + y), z + c, (x + a) / 3, -(z + c) / 3]; }, open = h > 4.6;
    for (let i = 0; i < N; i++) { const a = i / N * TAU, c = (i + 1) / N * TAU, m = (a + c) / 2; if ([a, m, c].every(t => on(x + Math.cos(t) * rad, z + Math.sin(t) * rad))) continue;
      const e = [V(a, rad, 0), V(c, rad, 0), V(c, rad, open ? -1.1 : null), V(a, rad, open ? -1.1 : null)].map((v, k) => [v[0], v[1], v[2], (k === 1 || k === 2 ? c : a) * rad / 3, v[1] / 3]); b.quad(...e, [Math.cos(m), 0, Math.sin(m)], C); if (open) b.tri(V(0, 0, -1.1), V(a, rad, -1.1), V(c, rad, -1.1), [0, -1, 0], [0.5, 0.5, 0.5]); }
    high = false;
  }
  // is there a road down there? don't stand a bridge leg in it
  function inRoad(x, y, top) { for (const s of query(x, y, x, y, "segs")) if (s.r.c <= 7 && Math.min(s.az, s.bz) < top - 1 && segDist2(x, y, s.ax, s.ay, s.bx, s.by) < (s.r.w / 2 + 1.4) ** 2) return true; return false; }
  function box(x, y, z, w, h, l, a, mat, col = WHITE, top = mat, bottom = false) {
    const c = Math.cos(a), s = Math.sin(a), [tx, ty] = tw[mat], pt = (u, v) => [x + u * c - v * s, z + u * s + v * c], kit = mat === "kit", U = kit ? () => 0.125 : v => v, V = kit ? () => 0.875 : v => v;      // the kit's first square is plain paint
    const q = [pt(-w / 2, -l / 2), pt(w / 2, -l / 2), pt(w / 2, l / 2), pt(-w / 2, l / 2)], b = bucket(mat);
    for (let i = 0; i < 4; i++) { const A = q[i], B = q[(i + 1) % 4], n = [(A[0] + B[0]) / 2 - x, 0, (A[1] + B[1]) / 2 - z], len = Math.hypot(B[0] - A[0], B[1] - A[1]) / tx, d = Math.hypot(n[0], n[2]) || 1; n[0] /= d; n[2] /= d; b.quad([A[0], y, A[1], U(0), V(0)], [B[0], y, B[1], U(len), V(0)], [B[0], y + h, B[1], U(len), V(h / ty)], [A[0], y + h, A[1], U(0), V(h / ty)], n, col); }
    if (bottom) b.quad(...q.map(([x, z]) => [x, y, z, U(x / tx), V(-z / ty)]), [0, -1, 0], col);
    solid(x, z, w / 2, l / 2, a, y, y + h); floor(q.flat(), y, y + h);
    if (top === null) return;
    const [ux, uy] = tw[top], T = q.map(v => [v[0], y + h, v[1], U(v[0] / ux), V(-v[1] / uy)]); bucket(top).quad(T[0], T[1], T[2], T[3], UP, col);
  }
  function disc(x, z, r, y, h, mat, col = WHITE, gx = 0, gz = 0) {
    const [w, t] = tw[mat], b = bucket(mat), N = 20;
    for (let i = 0; i < N; i++) { const v = [[x, z], [x + Math.cos(i / N * TAU) * r, z + Math.sin(i / N * TAU) * r], [x + Math.cos((i + 1) / N * TAU) * r, z + Math.sin((i + 1) / N * TAU) * r]].map(([a, c]) => [a, y + h + (a - x) * gx + (c - z) * gz, c, a / w, -c / t]); b.tri(v[0], v[1], v[2], UP, col); }
  }

  // ---------------------------------------------------------------- buildings
  const WALL = ["siding", "stucco", "office", "corrugated", "stone", "apartment", "corrugated"];
  const SIDING = [[1, 1, 1], [0.72, 0.83, 0.92], [0.98, 0.88, 0.66], [0.72, 0.84, 0.7], [0.92, 0.72, 0.64], [0.62, 0.64, 0.68], [0.95, 0.94, 0.86], [0.55, 0.42, 0.34]];
  const SHING = [[0.8, 0.78, 0.76], [0.52, 0.54, 0.6], [0.92, 0.66, 0.5], [0.5, 0.42, 0.36], [0.7, 0.7, 0.7], [0.46, 0.52, 0.46]];
  const hash = b => { let h = 0; for (let i = 0; i < 6 && i < b.p.length; i++) h = (h * 31 + Math.round(b.p[i] * 10)) | 0; return Math.abs(h); };
  // move every wall in by d. returns null if the shape folds over itself
  function inset(p, d) {
    const n = p.length / 2, q = [];
    for (let i = 0; i < n; i++) {
      const a = (i + n - 1) % n, c = (i + 1) % n;
      let e1x = p[2 * i] - p[2 * a], e1z = p[2 * i + 1] - p[2 * a + 1], e2x = p[2 * c] - p[2 * i], e2z = p[2 * c + 1] - p[2 * i + 1];
      const l1 = Math.hypot(e1x, e1z) || 1, l2 = Math.hypot(e2x, e2z) || 1; e1x /= l1; e1z /= l1; e2x /= l2; e2z /= l2;
      const nx = -e1z - e2z, nz = e1x + e2x, k = 1 + e1x * e2x + e1z * e2z;     // inward for a clockwise ring
      if (k < 0.25) return null;
      q.push(p[2 * i] + nx * d / k, p[2 * i + 1] + nz * d / k);
    }
    for (let i = 0; i < n; i++) { const c = (i + 1) % n; if ((q[2 * c] - q[2 * i]) * (p[2 * c] - p[2 * i]) + (q[2 * c + 1] - q[2 * i + 1]) * (p[2 * c + 1] - p[2 * i + 1]) <= 0) return null; }
    return q;
  }
  function slope(p, q, y0, y1, mat, col) {       // roof planes between an outer and an inner ring
    const n = p.length / 2, [w, h] = tw[mat], b = bucket(mat);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, A = [p[2 * i], y0, p[2 * i + 1]], B = [p[2 * j], y0, p[2 * j + 1]], C = [q[2 * j], y1, q[2 * j + 1]], D = [q[2 * i], y1, q[2 * i + 1]];
      const ex = B[0] - A[0], ez = B[2] - A[2], l = Math.hypot(ex, ez) || 1, run = Math.max(0.05, Math.hypot((C[0] + D[0] - A[0] - B[0]) / 2, (C[2] + D[2] - A[2] - B[2]) / 2)), rise = y1 - y0, s = Math.hypot(run, rise);
      const nn = [ez / l * rise / s, run / s, -ex / l * rise / s], uv = (v, up) => [v[0], v[1], v[2], ((v[0] - A[0]) * ex + (v[2] - A[2]) * ez) / l / w, up ? s / h : 0];
      b.quad(uv(A, 0), uv(B, 0), uv(C, 1), uv(D, 1), nn, col);
    }
  }
  function walls(p, y0, y1, mat, col, floorH, seed, flip) {
    const n = p.length / 2, b = bucket(mat); let u = seed;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = p[2 * i], az = p[2 * i + 1], bx = p[2 * j], bz = p[2 * j + 1], ex = bx - ax, ez = bz - az, len = Math.hypot(ex, ez); if (len < 0.05) continue;
      const s = flip ? -1 : 1, nn = [ez / len * s, 0, -ex / len * s], tiles = Math.max(1, Math.round(len / 4)), u1 = u + (len < 2.2 ? 0.2 : tiles), v0 = (y0 - (flip ? 0 : 0)) / floorH, v1 = y1 / floorH;
      b.quad([ax, y0, az, u, v0], [bx, y0, bz, u1, v0], [bx, y1, bz, u1, v1], [ax, y1, az, u, v1], nn, col); u += tiles + 1;
    }
  }
  function building(b) {
    if (b.gas) return shapes.canopy(b, new THREE.Color((SPOTS.PAINT[b.gas] || [])[3] || signCol(b.gas)).toArray());
    const p = b.p, st = b.t || 0, hs = hash(b), R = rng(hs), h = b.h, n = p.length / 2, area = Math.abs(polyArea(p));
    let wall = WALL[st]; if (st === 0 && hs % 10 < 5) wall = ["brick", "awning", "brick", "apartment", "awning"][hs % 10];      // red, dark red and old whitewashed
    if (st === 5 && hs % 3 === 0) wall = "brick"; if (st === 1) wall = ["stucco", "brick", "awning", "stucco", "block", "stucco", "block"][hs % 7]; if (st === 6 && area > 30) wall = "siding"; if (b.m) wall = b.m;
    const wc = b.mc ? b.mc : st === 0 ? (wall !== "siding" ? [[0.8, 0.98, 1.06], [1.02, 1.2, 1.2], [0.62, 0.76, 0.84], [0.95, 1.05, 0.98], [0.74, 0.86, 0.84]][(hs >> 3) % 5] : SIDING[hs % SIDING.length]) : st === 1 ? [[1, 1, 1], [0.92, 0.82, 0.72], [0.84, 0.9, 0.94], [1.02, 0.96, 0.9], ...(wall === "stucco" || wall === "block" ? [[0.98, 0.72, 0.56], [0.7, 0.78, 0.68], [0.7, 0.68, 0.68], [1.1, 0.98, 0.7]] : [[0.78, 0.76, 0.78], [1.12, 1.02, 0.94], [0.9, 0.78, 0.66], [1, 0.9, 0.8]])][b.lm ? hs % 4 : (hs >> 3) % 8] : st === 2 ? [[1, 1, 1], [0.86, 0.8, 0.72], [0.74, 0.8, 0.88]][hs % 3] : WHITE;
    // soft dark edge where the wall meets the ground
    const ring = inset(p, -1.5);
    if (ring) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = [p[2 * i], 0.145, p[2 * i + 1]], c = [p[2 * j], 0.145, p[2 * j + 1]], d = [ring[2 * j], 0.145, ring[2 * j + 1]], e = [ring[2 * i], 0.145, ring[2 * i + 1]]; aoP.push(...a, ...d, ...c, ...a, ...e, ...d); aoK.push(1, 0, 1, 1, 0, 0); }
    shapes.build(b, { p, h, hs, R, wall, wc, area, big: b.lm, signs: b.signs });
    // driveways: most houses here have one
    if (PHOTO.has(b.cx, b.cy)) b.drive = b.d ? { x: b.d[0], y: b.d[1], a: b.d[2] } : null;
    else if (st === 0 && area > 70 && hs % 5) {
      const nr = nearestRoad(b.cx, b.cy, 48, false, 6);
      if (nr && nr.s.r.c >= 3 && !(nr.s.az > 0.3)) {
        const s = nr.s, t = segT(b.cx, b.cy, s.ax, s.ay, s.bx, s.by), rx = lerp(s.ax, s.bx, t), ry = lerp(s.ay, s.by, t), dx = b.cx - rx, dy = b.cy - ry, d = Math.hypot(dx, dy) || 1, sx = -dy / d, sy = dx / d, side = (hs >> 4) % 2 ? 1 : -1, off = Math.min(7, Math.sqrt(area) * 0.32) * side;
        const px = rx + sx * off, py = ry + sy * off, ux = dx / d, uy = dy / d; let L = 0; while (L < 48 && [-1.1, 0, 1.1].every(o => !buildingAt(px + ux * L + sx * o, py + uy * L + sy * o))) L += 0.4;
        const at = [-1.1, 0, 1.1].map(o => buildingAt(px + ux * L + sx * o, py + uy * L + sy * o)).find(q => q); L = at === b ? L - 0.3 : 0;
        if (L > 9 && L < 45) { strip([px, py, px + dx / d * L, py + dy / d * L], 1.5, Y.drive, "concrete", [0.98, 0.96, 0.92]); b.drive = { x: px + ux * (L - 3.3), y: py + uy * (L - 3.3), a: Math.atan2(-dx, dy) }; }
      }
    }
  }
  function spire(x, y, z, r, h) { const b = bucket("shingle"), c = [0.4, 0.44, 0.5]; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + TAU / 8, e = a + TAU / 4, m = a + TAU / 8; b.tri([x + Math.cos(a) * r * 1.41, y, z + Math.sin(a) * r * 1.41, 0, 0], [x + Math.cos(e) * r * 1.41, y, z + Math.sin(e) * r * 1.41, 0.5, 0], [x, y + h, z, 0.25, 1.5], [Math.cos(m) * 0.96, 0.28, Math.sin(m) * 0.96], c); } }
  const KK = { loose, solid, floor, chunkAt, bucket, tw, box, flat, inset, slope, walls, strip, spire, rng, toned, SHING, Y, polyArea: p => polyArea(p), notes: b => cur ? cur.notes[quarter(b)] : null, clearOfRoads: (...a) => clearOfRoads(...a), named: nm => named(nm) }, shapes = BUILDS(KK);
  const streets = STREETS({ loose, bucket, tw, box, tex, patch, mats, rng, Y, clearOfRoads: (...a) => clearOfRoads(...a) });
  function polyArea(p) { let a = 0; for (let i = 0, n = p.length / 2; i < n; i++) { const j = (i + 1) % n; a += p[2 * i] * p[2 * j + 1] - p[2 * j] * p[2 * i + 1]; } return a / 2; }

  // ---------------------------------------------------------------- signs
  // boomont's names are on one sheet, 4 across and 24 down, and it's full. every town gets a sheet of its own, only as tall as it needs, and a name boomont already has comes off boomont's. on is whichever sheet a sign's painted on
  const ours = {};      // boomont's two sheets, for the towns to borrow from
  const tall = (n, h) => Math.min(2048, Math.ceil(Math.max(1, n) * h / 32) * 32), signUV = s => ({ u: (s.row % s.on.n) / s.on.n, v: 1 - (Math.floor(s.row / s.on.n) + 1) * 85 / s.on.h, dv: 85 / s.on.h, du: 1 / s.on.n });
  // how many across leaves the least empty room
  const across = (n, most, h) => { let a = most; for (let k = most - 1; k; k--) if (Math.ceil(n / k) * h <= 2048 && k * tall(Math.ceil(n / k), h) < a * tall(Math.ceil(n / a), h)) a = k; return a; };
  const SIGN_COL = ["#c8281e", "#1d4f9e", "#e08a12", "#19683c", "#6d2a84", "#0f7f88", "#d9b21c", "#222428"];
  const signCol = nm => (SPOTS.LOOK[nm] || [SIGN_COL[hashS(nm) % SIGN_COL.length]])[0];
  // what you'd see through the glass: 0 shelves, 1 somewhere to eat, 2 clothes, 3 an office, 5 washers
  const SELLS = k => /restaurant|fast_food|cafe|:bar|:pub|ice_cream/.test(k) ? 1 : /clothes|shoes|boutique|jewel|fashion|tailor/.test(k) ? 2 : /laundry|dry_clean/.test(k) ? 5 : /shop:(car|car_repair|tyres|hairdresser|beauty|massage|tattoo)|amenity:(?!pharmacy|fuel|marketplace)|office|clinic|healthcare/.test(k) ? 3 : 0;
  function makeSigns(m) {
    const cells = new Map(), all = [], signRow = new Map(), on = { m: "sign" + (m.id ? "@" + m.id : ""), h: 2048, n: 4 };      // n is how many across
    if (!m.id) ours.walls = { on, rows: signRow };
    const add = (nm, x, y, b, max, pole) => { const lent = m.id && ours.walls.rows.has(nm); if (!lent && !signRow.has(nm)) { if (signRow.size >= 96) return console.warn("out of room for signs, starting at " + nm); signRow.set(nm, signRow.size); } chunkAt(x, y).signs.push({ on: lent ? ours.walls.on : on, x: b ? b.cx : x, y: b ? b.cy : y, h: b ? b.h + 1.0 : 5, w: b ? clamp((b.bb[2] - b.bb[0]) * 0.62, 5, max) : max > 15 || pole ? max : 5, pole: !b, nm, row: (lent ? ours.walls.rows : signRow).get(nm) }); const c = chunkAt(x, y), q = c.signs[c.signs.length - 1]; q.big = nm in SPOTS.LOOK; q.px = x; q.py = y; q.b = buildingAt(x, y); all.push(q); };
    for (const [nm, x, y, max, pole] of m.id ? m.signs : SPOTS.SIGNS) { const b = pole ? null : buildingAt(x, y); if (b) { b.signed = 1; if (b.lm !== PIPEYARD.LM) b.lm = nm; b.lmAt = [x, y]; } add(nm, x, y, b, max, pole); }      // there's two plumber's crack supplies, and only one of them's built by hand
    for (const p of [...m.pois].sort((a, b) => (parody(b) in SPOTS.LOOK) - (parody(a) in SPOTS.LOOK))) {      // the ones that matter get first pick of the spots
      const nm = parody(p); if (!nm || (/^memorial|:memorial|:parking/.test(p.k))) continue;
      const k = Math.round(p.x / 16) + "," + Math.round(p.y / 16); if (cells.has(k)) continue; cells.set(k, 1);
      let b = buildingAt(p.x, p.y);
      if (!b) { let bd = 28; for (const o of query(p.x - 28, p.y - 28, p.x + 28, p.y + 28, "buildings")) { const d = Math.hypot(o.cx - p.x, o.cy - p.y); if (d < bd) { bd = d; b = o; } } }
      const strip = b && b.bb[2] - b.bb[0] > 34 && !((SPOTS.LOOK[nm] || [])[3] > 20) && inPoly(p.x, p.y, b.p);      // strip malls: a sign over every door
      if (b && nm in SPOTS.LOOK && !b.lm) { b.lm = nm; b.lmAt = [p.x, p.y]; } if (strip) { b.signs = (b.signs || 0) + 1; b.sells = b.signs > 1 ? undefined : SELLS(p.k); } if (b && b.signed && !strip) continue; if (b && !strip) { b.signed = 1; b.sells = SELLS(p.k); }
      p.sign = nm; if (strip) add(nm, p.x, p.y, { cx: p.x, cy: p.y, h: b.h, bb: [0, 0, nm in SPOTS.LOOK ? 22 : 15] }, 15); else add(nm, p.x, p.y, b, nm in SPOTS.LOOK ? SPOTS.LOOK[nm][3] : 15);
    }
    if (!m.id) { for (const k in BRAWL.ROWS) if (signRow.size < 96) signRow.set(k, signRow.size); BRAWL.rows = signRow; for (const k of INK.PACK) if (signRow.size < 96) signRow.set(k, signRow.size); INK.rows = signRow; INK.doors(); } else if (signRow.size) { on.n = across(signRow.size, 4, 85); on.h = tall(Math.ceil(signRow.size / on.n), 85); }
    const c = m.id && !signRow.size ? null : TEX.canvas(on.n * 512, on.h, (g, W) => {
      g.textAlign = "center"; g.textBaseline = "middle";
      for (const [nm, i] of signRow) {
        if (BRAWL.paint(g, nm, (i % 4) * 512, Math.floor(i / 4) * 85) || INK.spare(g, nm, (i % 4) * 512, Math.floor(i / 4) * 85)) continue; const x = (i % on.n) * 512, y = Math.floor(i / on.n) * 85, L = SPOTS.LOOK[nm] || SPOTS.PAINT[nm], col = L ? L[0] : SIGN_COL[hashS(nm) % SIGN_COL.length], light = col === "#d9b21c";
        g.fillStyle = L ? L[2] : "#e9e4d6"; g.fillRect(x + 2, y + 2, 508, 81); g.fillStyle = col; g.fillRect(x + 8, y + 7, 496, 71);
        let fs = 68; g.font = `800 ${fs}px "Barlow Condensed", "Arial Narrow", sans-serif`; while (TEX.nameWide(g, nm, fs) > 470) g.font = `800 ${--fs}px "Barlow Condensed", "Arial Narrow", sans-serif`;
        if (nm === "HELL") {                     // flames up from the bottom
          for (let k = 0; k < 26; k++) { const fx = x + 18 + k * 18.4, fh = 22 + (hashS("f" + k) % 30); const gr = g.createLinearGradient(0, y + 78, 0, y + 78 - fh); gr.addColorStop(0, "#d81e08"); gr.addColorStop(1, "rgba(255,150,20,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(fx - 13, y + 78); g.quadraticCurveTo(fx - 8, y + 70 - fh * 0.4, fx + 3, y + 78 - fh); g.quadraticCurveTo(fx + 6, y + 66 - fh * 0.2, fx + 13, y + 78); g.fill(); }
          TEX.hell(g, x + 256, y + 42.5, 58, 92, 24, "#ffe9b0"); continue;
        }
        g.fillStyle = L ? L[1] : light ? "#1c1a14" : "#fff8e6"; TEX.name(g, nm, x + 256, y + 44, fs);
      }
    });
    if (c) { const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats[on.m] = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { sign: 1 }); tw[on.m] = [1, 1]; }
    if (m.id) { poleSigns(m, all); return markLand(m, all); }
    { const t = tex(DANCE.sheet()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.dance = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { sign: 1 }); tw.dance = [1, 1]; }
    { const t = tex(BOOKEM.sheet()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.bookem = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { sign: 0.85 }); mats.bookemd = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.85 }), { fade: 1 }); tw.bookem = tw.bookemd = [1, 1]; }      // the same picture twice: signs that light up, and wood that doesn't
    { const t = tex(DUDDS.sheet()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.dudds = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { sign: 0.8 }); tw.dudds = [1, 1]; }
    { const t = tex(BEARD.sheet(), true, true); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; BEARD.own(t); mats.beard = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6, emissive: 0x8a8a8a, emissiveMap: t }), { sign: 0.8 }); tw.beard = [1, 1]; }
    { const t = tex(FLAGS.sheet()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.flags = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, alphaTest: 0.4 }), { sign: 0.5, fade: 1, flag: 1 }); tw.flags = [1, 1]; }
    if (!LOCKEDUP.small) { const t = tex(LOCKEDUP.sheet()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.lockedup = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { sign: 0.8 }); tw.lockedup = [1, 1]; }
    if (!BRUTUS.small) { const t = tex(BRUTUS.sheet()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.brutus = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { sign: 0.8 }); tw.brutus = [1, 1]; }
    { const t = tex(AWFUL.sheet()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.awful = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { sign: 0.8 }); tw.awful = [1, 1]; }
    { const t = tex(BUMS.sheet()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.bumholds = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { sign: 0.8 }); tw.bumholds = [1, 1]; }
    { const t = tex(SHACK.sheet()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.shack = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.85, alphaTest: 0.4 }), { sign: 0.5, fade: 1 }); tw.shack = [1, 1]; }
    { const t = tex(TORNADO.sheet()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.tornado = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { sign: 0.8 }); tw.tornado = [1, 1]; }
    { const t = tex(CROCKPOT.sheet()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.crockpot = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { sign: 0.8 }); tw.crockpot = [1, 1]; }
    mats.chain = patch(new THREE.MeshStandardMaterial({ map: TEX.wire(32, 32, (x, y) => { const near = v => Math.abs((v % 32 + 32) % 32 - 16); return 2.6 - Math.min(near(x + y), near(x - y + 32)); }), vertexColors: true, roughness: 0.55, metalness: 0.2, transparent: true, depthWrite: false, side: THREE.DoubleSide }), {});      // chain link. border.js uses it too
  { const t = tex(LETTERING.sheet()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.lettering = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { sign: 0.8 }); tw.lettering = [1, 1]; }
  { const t = tex(RANGE.sheet()); t.wrapS = THREE.ClampToEdgeWrapping; mats.range = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { fade: 1 }); tw.range = [1, 1]; }
  { const t = tex(HYDRANT.sheet()); t.wrapS = THREE.ClampToEdgeWrapping; mats.hydrant = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.38 }), { fade: 1 }); tw.hydrant = [1, 1]; }
  { const t = tex(DIP.sheet()); t.wrapS = THREE.ClampToEdgeWrapping; mats.dip = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { fade: 1 }); tw.dip = [1, 1]; }
  { const t = tex(FLICKS.sheet()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.flicks = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { sign: 0.8 }); tw.flicks = [1, 1]; }
  { const t = tex(INK.signs()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.inked = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { sign: 0.8 }); tw.inked = [1, 1]; }
  { const t = tex(BADISONS.sheet()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.badisons = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { sign: 0.8 }); tw.badisons = [1, 1]; }
  { const t = tex(TRUCKS.sheet()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.trucks = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { sign: 0.8 }); tw.trucks = [1, 1]; }
  { const t = tex(BUTTSKIN.sheet()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.buttskin = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { sign: 0.8 }); tw.buttskin = [1, 1]; }
    if (!ELEVENTH.small) { const t = tex(ELEVENTH.sheet()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.eleventh = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { sign: 0.8 }); tw.eleventh = [1, 1]; }
    if (!DANILE.small) { const t = tex(DANILE.sheet()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.danile = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { sign: 0.8 }); tw.danile = [1, 1]; }
    poleSigns(m, all); markLand(m, all);
  }
  // the tall ones out by the road, for whoever's driving. same name stacked on two or three lines so the letters can be big
  const landmarks = [];
  function poleSigns(m, all) {
    const cell2 = new Map(), on = { m: "sign2" + (m.id ? "@" + m.id : ""), cells: cell2, w: 2048, h: 2048 };
    const names = [...new Set(all.map(s => s.nm))].filter(n => !BRAWL.own(n) && !INK.shop(n) && !(m.id && ours.poles.cells.has(n))).sort((a, b) => SPOTS.roomy(b) - SPOTS.roomy(a)); let x = 0, y = 0, was = 0; if (m.id && !names.some(SPOTS.roomy)) on.w = 256 * across(names.length, 8, 128);
    for (const nm of names) { const w = SPOTS.roomy(nm) ? 512 : 256; if (was && w !== was && x) { x = 0; y += was / 2; } was = w; if (y + w / 2 > 2048) break; cell2.set(nm, [x, y, w]); x += w; if (x >= on.w) { x = 0; y += w / 2; } }
    if (!m.id) ours.poles = on; else if (cell2.size) on.h = tall(Math.max(...[...cell2.values()].map(q => q[1] + q[2] / 2)), 1);
    const c = cell2.size && TEX.canvas(on.w, on.h, g => {
      g.textAlign = "center"; g.textBaseline = "middle";
      for (const [nm, [x, y, w]] of cell2) {
        if (LOCKEDUP.spare(g, nm, x, y, w, 2048) || BRUTUS.spare(g, nm, x, y, w, 2048) || ELEVENTH.spare(g, nm, x, y, w, 2048) || BOOTH.spare(g, nm, x, y, w, 2048) || HOOPS.spare(g, nm, x, y, w, 2048) || COLON.spare(g, nm, x, y, w) || CROWBAR.spare(g, nm, x, y, w, 2048) || CRAWDAD.spare(g, nm, x, y, w, 2048) || PLAZA.spare(g, nm, x, y, w, 2048) || DANILE.spare(g, nm, x, y, w, 2048)) continue;
        const h = w / 2, k = w / 512, L = SPOTS.LOOK[nm] || SPOTS.PAINT[nm], col = L ? L[0] : SIGN_COL[hashS(nm) % SIGN_COL.length], ink = L ? L[1] : col === "#d9b21c" ? "#1c1a14" : "#fff8e6", F = f => `800 ${f}px "Barlow Condensed", "Arial Narrow", sans-serif`;
        g.fillStyle = L ? L[2] : "#e9e4d6"; g.fillRect(x + 1, y + 1, w - 2, h - 2); g.fillStyle = col; g.fillRect(x + 9 * k, y + 9 * k, w - 18 * k, h - 18 * k);
        if (nm === "HELL") for (let i = 0; i < 22; i++) { const fx = x + 20 + i * 22.4, fh = 60 + hashS("f" + i) % 90, gr = g.createLinearGradient(0, y + h - 9, 0, y + h - 9 - fh); gr.addColorStop(0, "#d81e08"); gr.addColorStop(1, "rgba(255,150,20,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(fx - 15, y + h - 9); g.quadraticCurveTo(fx - 9, y + h - 20 - fh * 0.4, fx + 3, y + h - 9 - fh); g.quadraticCurveTo(fx + 7, y + h - 22 - fh * 0.2, fx + 15, y + h - 9); g.fill(); }
        if (nm === "HELL") { TEX.hell(g, x + w / 2, y + h / 2, h * 0.74, w * 0.255, w * 0.055, "#ffe9b0"); continue; }
        // whichever way of breaking the name up gives the biggest letters
        const W = nm.split(" "), n = W.length; let best = [0, [nm]]; for (let m = 0; m < 1 << Math.min(5, n - 1); m++) { const l = [W[0]]; for (let i = 1; i < n; i++) if (m >> (i - 1) & 1) l.push(W[i]); else l[l.length - 1] += " " + W[i]; if (l.length > 3) continue; g.font = F(100); const f = Math.min(...l.map(t => (w - 44 * k) / TEX.nameWide(g, t, 100) * 100), (h - 26 * k) / l.length / 0.86); if (f > best[0]) best = [f, l]; }
        const [f, l] = best, sp = Math.min(f * 0.92, (h - 20 * k) / l.length); g.font = F(f); g.fillStyle = ink; l.forEach((t, i) => TEX.name(g, t, x + w / 2, y + h / 2 + (i - (l.length - 1) / 2) * sp + f * 0.05, f));
      }
    });
    if (c) { const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats[on.m] = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.55 }), { sign: 1 }); tw[on.m] = [1, 1]; }
    const its = nm => cell2.has(nm) ? on : ours.poles;      // whichever sheet has it
    const used = [];
    for (const s of all.sort((a, b) => b.big - a.big || (b.nm === "HELL") - (a.nm === "HELL") || (b.b ? Math.abs(polyArea(b.b.p)) : 0) - (a.b ? Math.abs(polyArea(a.b.p)) : 0))) {
      const hello = /^welcome to /.test(s.nm);
      if (!its(s.nm).cells.has(s.nm) && !BRAWL.own(s.nm) || s.pole && hello || s.nm === CROWBAR.NAME || s.nm === CRAWDAD.NAME || s.nm === PLAZA.NAME) continue;
      const nr = [[150, SPOTS.BACK.has(s.nm) ? 6 : 4], [110, 6], ...s.big ? [[240, 4], [220, 7]] : []].map(([d, k]) => nearestRoad(s.px, s.py, d, false, k)).find(q => q && q.s.r.c > 1 && q.s.r.c !== 5 && !(q.s.az > 0.3)); if (!nr) continue;
      const r = nr.s, L = Math.hypot(r.bx - r.ax, r.by - r.ay) || 1, ux = (r.bx - r.ax) / L, uy = (r.by - r.ay) / L, t0 = segT(s.px, s.py, r.ax, r.ay, r.bx, r.by) * L, side = (s.px - r.ax) * -uy + (s.py - r.ay) * ux > 0 ? 1 : -1, w = s.nm === "HELL" ? 15 : s.big ? 11 : 6.4, top = s.nm === "HELL" ? 21 : s.big ? 15 : 8.6;
      const edge = r.r.w / 2 + walkW(r.r); let at = null;
      for (const off of [w / 2 + 0.8, w / 4 + 1, 1.3]) { for (const d of [0, 9, -9, 18, -18, 28, -28, 40, -40, 55, -55, ...s.big ? [75, -75, 100, -100, 125, -125] : []]) { const o = (edge + off) * side, x = r.ax + ux * (t0 + d) - uy * o, y = r.ay + uy * (t0 + d) + ux * o; if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => buildingAt(x + a * 1.4, y + b * 1.4)) || INK.door(x, y) || !clearOfRoads(x, y, 0.5) || inWater(x, y) || [-0.5, 0.5].some(e => { const b = buildingAt(x - uy * w * e, y + ux * w * e); return b && b.h > top - w / 2 - 1; }) || used.some(q => Math.hypot(q[0] - x, q[1] - y) < (s.big && q[2] ? 14 : 22))) continue; at = [x, y]; break; } if (at) break; }
      if (!at) continue; used.push([...at, s.big]); s.at = { x: at[0], y: at[1], r: r.r, ux, uy, d: Math.hypot(at[0] - s.px, at[1] - s.py) }; chunkAt(...at).posts.push({ on: its(s.nm), x: at[0], y: at[1], s: 1.5, ux, uy, w, top, nm: s.nm });
    }
  }
  // what the map labels. the way in is the street its tall sign is on, a little short of it so you see it when you land
  function markLand(m, all) {
    if (!m.id) for (const [nm, x, y] of [...HOMES.LABELS, ...ELEVENTH.LABELS, [CRAWDAD.NAME, CRAWDAD.C.x, CRAWDAD.C.y], [PLAZA.NAME, PLAZA.C.x, PLAZA.C.y], [HYDRANT.NAME, HYDRANT.C.x, HYDRANT.C.y], [SHACK.NAME, SHACK.C.x, SHACK.C.y], [AWFUL.NAME, AWFUL.SITES[0].x, AWFUL.SITES[0].y], [TORNADO.NAME, TORNADO.SPOT.x, TORNADO.SPOT.y], [CROCKPOT.NAME, CROCKPOT.MID.x, CROCKPOT.MID.y], [DRAG.NAME, DRAG.C.x, DRAG.C.y], FRAUD.LABEL, BUTCH.LABEL, ...FLICKS.LABELS, [BADISONS.NAME, BADISONS.C.x, BADISONS.C.y], [BUTTSKIN.NAME, BUTTSKIN.C.x, BUTTSKIN.C.y], [ISH.NAME, ISH.C.x, ISH.C.y], [YOUREX.NAME, YOUREX.C.x, YOUREX.C.y], [POOL.NAME, POOL.C.x, POOL.C.y], [BADMONTH.NAME, BADMONTH.C.x, BADMONTH.C.y], [BIGSIGN.NAME, BIGSIGN.PIN.x, BIGSIGN.PIN.y], [UNHINGED.NAME, UNHINGED.C.x, UNHINGED.C.y], ...RANGE.LABELS, ...SPORTS.LABELS, [HOSPITAL.NAME, HOSPITAL.C.x, HOSPITAL.C.y], [QUEEN.NAME, QUEEN.C.x, QUEEN.C.y], [REUP.STORE, REUP.G.x, REUP.G.y], [LUMBER.EMPTY, LUMBER.E.x, LUMBER.E.y + 20], [LUMBER.SUFFER, LUMBER.S.x, LUMBER.S.y], ["boomont jelly rooms", 748, 1070]]) { const q = snapToRoad(x, y, 220, 8); landmarks.push({ n: nm, x, y, gx: q.x, gy: q.y, k: 8, on: nm === PLAZA.NAME ? PLAZA.ON : undefined, look: SPOTS.LOOK[nm] || SPOTS.PAINT[nm], big: SPOTS.big(nm), late: nm === TORNADO.NAME || nm === CROCKPOT.NAME || nm === DRAG.NAME || nm === BADISONS.NAME || nm === BUTTSKIN.NAME || nm === ISH.NAME || nm === YOUREX.NAME || nm === POOL.NAME || nm === SPORTS.GOLF || nm === RANGE.NAME || nm === BIGSIGN.NAME || nm === UNHINGED.NAME || nm === QUEEN.NAME || nm === "boomont jelly rooms" ? 2 : nm === ELEVENTH.LABELS[0][0] || nm === AWFUL.NAME || nm === PLAZA.NAME || nm === HYDRANT.NAME || nm === SHACK.NAME || nm === FLICKS.BOLLY || nm === FLICKS.TWINKLE ? 1 : 0 }); }      // on the map, but nobody hangs a sign on their own house
    const extra = s => +[FLAGS.PIPE, FLAGS.NET, FLAGS.HOMES].includes(s.nm), l = all.filter(s => s.big && !/^welcome to /.test(s.nm)).sort((a, b) => extra(a) - extra(b) || (a.at ? a.at.d : 1e4) - (b.at ? b.at.d : 1e4));      // the made up chains go last, so they never push somebody's name off
    for (const s of l) { if (landmarks.some(q => q.n === s.nm && Math.hypot(q.x - s.px, q.y - s.py) < 400)) continue;
      const a = s.at; let k = a ? Math.max(6, a.r.c) : 6, q = a ? snapToRoad(a.x - a.ux * 38, a.y - a.uy * 38, 60, k) : snapToRoad(s.px, s.py, 200, k); if (a && q.r !== a.r) q = snapToRoad(a.x, a.y, 60, k); if (!a && Math.hypot(q.x - s.px, q.y - s.py) > 120) q = snapToRoad(s.px, s.py, 200, k = 7);
      landmarks.push({ town: m.id, n: s.nm, x: s.px, y: s.py, gx: q.x, gy: q.y, k, look: SPOTS.LOOK[s.nm], big: SPOTS.big(s.nm), late: extra(s) || [COLON.NAME, COLON.CLUB, DANILE.NAME].includes(s.nm) ? 2 : [LOCKEDUP.NAME, BRUTUS.NAME].includes(s.nm) ? 1 : 0 }); }
  }
  function poleSign(q) {
    const a = Math.atan2(q.ux, -q.uy), big = q.w > 9 && q.nm !== DUDDS.NAME && q.nm !== LOCKEDUP.NAME && q.nm !== BRUTUS.NAME && q.nm !== ELEVENTH.NAME && q.nm !== DANILE.NAME, r = big ? 0.25 : 0.17; loose("bigsign", q.x, q.y, a, r, r, q.top, () => poleSign2(q), { keep: big ? 0.55 : 0.68, hard: big ? 7 : 4.5, legs: big ? [-1, 1].map(e => [e * (q.nm === BOOKEM.NAME ? q.w / 2 + 0.42 : 0.3 * q.w), 0, r, r]) : q.nm === LOCKEDUP.NAME || q.nm === BRUTUS.NAME ? [-1.5, 1.5].map(e => [e, 0, r, r]) : q.nm === ELEVENTH.NAME ? [-2.1, 2.1].map(e => [e, 0, r, r]) : q.nm === DANILE.NAME ? [-2.4, 2.4].map(e => [e, 0, r, r]) : null });
  }
  function poleSign2(q) {
    if (BRAWL.own(q.nm)) return BRAWL.tall(q, { box, bucket });
    if (q.nm === DUDDS.NAME) return DUDDS.tall(q, { box, bucket });      // one pole
    if (q.nm === LOCKEDUP.NAME) return LOCKEDUP.tall(q, { box, bucket });
    if (q.nm === BRUTUS.NAME) return BRUTUS.tall(q, { box, bucket });
    if (q.nm === ELEVENTH.NAME) return ELEVENTH.tall(q, { box, bucket });
    if (q.nm === DANILE.NAME) return DANILE.tall(q, { box, bucket });
    if (q.nm === BOOKEM.NAME) return BOOKEM.tall(q, { box, bucket });      // it hangs between two poles, and they aren't the same height
    const [cx, cy, cw] = q.on.cells.get(q.nm), H = q.on.h, h = q.w / 2, y1 = q.top, y0 = y1 - h, u0 = cx / q.on.w, u1 = (cx + cw) / q.on.w, v1 = 1 - cy / H, v0 = 1 - (cy + cw / 2) / H, a = Math.atan2(q.ux, -q.uy), b = bucket(q.on.m), T = 0.32;
    for (const k of [1, -1]) { const nx = q.ux * k, nz = q.uy * k, X = nz, Z = -nx, P = (e, y, u, v) => [q.x + X * e * q.w / 2 + nx * T, y, q.y + Z * e * q.w / 2 + nz * T, u, v]; b.quad(P(-1, y0, u0, v0), P(1, y0, u1, v0), P(1, y1, u1, v1), P(-1, y1, u0, v1), [nx, 0, nz], WHITE); }
    box(q.x, y0 - 0.12, q.y, q.w + 0.2, h + 0.24, T * 1.9, a, "metal", [0.34, 0.34, 0.36]);
    for (const e of q.w > 9 ? [-0.3, 0.3] : [0]) box(q.x - q.uy * e * q.w, 0, q.y + q.ux * e * q.w, q.w > 9 ? 0.5 : 0.34, y0, q.w > 9 ? 0.5 : 0.34, a, "metal", [0.55, 0.55, 0.57]);
  }
  const hashS = s => { let h = 7; for (const c of s) h = (h * 33 + c.charCodeAt(0)) | 0; return Math.abs(h); };
  // a gas station's name goes flat on top of the canopy and on both long sides of it
  function gasSign(s, g) {
    const { x, y, ux, uy, L, D, top } = g.top, { u, v, dv, du } = signUV(s), b = bucket(s.on.m), k = ux < -0.05 ? -1 : 1, rx = ux * k, ry = uy * k, W = Math.min(L * 0.8, 15, (D - 1) / 0.166), h = W * 0.166, q = (e, t) => [x + rx * e * W / 2 + ry * t * h / 2, top + 0.06, y + ry * e * W / 2 - rx * t * h / 2, u + (e > 0 ? du : 0), v + (t > 0 ? dv : 0)];
    b.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), [0, 1, 0], WHITE);
    for (const e of [-1, 1]) { const nx = -uy * e, ny = ux * e, w = Math.min(L * 0.5, 8), H = w * 0.166, P = (i, z, a, c) => [x + nx * (D / 2 + 0.14) + ny * i * w / 2, z, y + ny * (D / 2 + 0.14) - nx * i * w / 2, a, c]; b.quad(P(-1, top + 0.25 - H, u, v), P(1, top + 0.25 - H, u + du, v), P(1, top + 0.25, u + du, v + dv), P(-1, top + 0.25, u, v + dv), [nx, 0, ny], WHITE); box(x + nx * (D / 2 + 0.03), top + 0.19 - H, y + ny * (D / 2 + 0.03), w + 0.12, H + 0.12, 0.16, Math.atan2(uy, ux), "metal", [0.3, 0.3, 0.32]); }
  }
  const named = nm => { const { on, rows } = ours.walls; return rows.has(nm) ? { m: on.m, ...signUV({ on, row: rows.get(nm) }) } : null; };      // where a name is in the picture of all the signs
  function sign(s) {
    if (s.nm === CROWBAR.NAME || s.nm === CRAWDAD.NAME || s.nm === PLAZA.NAME) return;      // it's on the tent, or out front
    if (s.pole && s.at && !s.big) return;      // the tall one out front is plenty
    if (s.pole) loose("bigsign", s.x, s.y, 0, 0.12, 0.12, s.h + s.w * 0.1, () => sign2(s), { keep: 0.75, hard: 3, legs: [-0.4, 0.4].map(e => [e * s.w, -s.w * 0.166 * 0.31, 0.12, 0.12]) }); else sign2(s);
  }
  function sign2(s) {
    const gas = s.pole ? null : query(s.x - 1, s.y - 1, s.x + 1, s.y + 1, "buildings").find(b => b.top && inPoly(s.x, s.y, b.p)); if (gas) return gasSign(s, gas); if (s.b && s.b.ownSign && !s.pole) return;      // it did its own
    const w = s.w, t = w * 0.166, { u, v, dv, du } = signUV(s), own = s.b && !s.pole && s.x === s.b.cx, y0 = Math.max(s.h, own && s.b.signY || 0), up = t * 0.62, bk = t * 0.78, z = s.y + bk / 2, b = bucket(s.on.m);
    if (!own || !s.b.painted) {      // some have it painted right on the roof
    b.quad([s.x - w / 2, y0, z, u, v], [s.x + w / 2, y0, z, u + du, v], [s.x + w / 2, y0 + up, z - bk, u + du, v + dv], [s.x - w / 2, y0 + up, z - bk, u, v + dv], [0, 0.78, 0.62], WHITE);
    { const q = (e, y, d) => [s.x + e * w / 2, y, z - d - 0.06, u + 0.02, v + 0.02]; b.quad(q(-1, y0, 0), q(1, y0, 0), q(1, y0 + up, bk), q(-1, y0 + up, bk), [0, -0.78, -0.62], [0.12, 0.12, 0.12]); }
    }
    // and flat on the walls, over the doors, where a driver looks
    if (s.b && !s.pole) {
      const p = s.b.p, n = p.length / 2, H = s.b.h, E = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = p[2 * i], ay = p[2 * i + 1], dx = p[2 * j] - ax, dy = p[2 * j + 1] - ay, l = Math.hypot(dx, dy); if (l < 6 || own && s.b.fronts && s.b.fronts.size && !s.b.fronts.has(i)) continue; const tt = clamp(((s.px - ax) * dx + (s.py - ay) * dy) / l / l, 0, 1), W = Math.min(l * 0.82, s.b.signMax || (s.big ? 24 : 13), (H + 0.8) * 3.4); let nx = dy / l, ny = -dx / l; const mx = ax + dx / 2, my = ay + dy / 2; if (buildingAt(mx + nx * 0.4, my + ny * 0.4) === s.b) { nx = -nx; ny = -ny; } const strip = s.x !== s.b.cx, t = strip ? clamp(tt, W / 2 / l, 1 - W / 2 / l) : 0.5, x = ax + dx * t, y = ay + dy * t; if (buildingAt(x + nx * 4, y + ny * 4)) continue; E.push({ i, u: t * l, x, y, nx, ny, W, d: strip ? Math.hypot(ax + dx * tt - s.px, ay + dy * tt - s.py) : -l }); }
      E.sort((a, b) => a.d - b.d); const done = []; for (const e of E) { if (done.length >= (s.x !== s.b.cx ? 1 : 4)) break; if (done.some(q => q.nx * e.nx + q.ny * e.ny > 0.5)) continue; done.push(e); const h = e.W * 0.166, y0 = Math.max(2.6, H - h * 0.45), X = e.ny, Z = -e.nx; for (const q of s.b.proud || []) if (q[0] === e.i && q[1] < e.u + e.W / 2 && q[2] > e.u - e.W / 2) e.o = Math.max(e.o || 0, q[3]); e.x += e.nx * (e.o || 0); e.y += e.ny * (e.o || 0); const P = (k, y, uu, vv, o) => [e.x + X * k * e.W / 2 + e.nx * o, y, e.y + Z * k * e.W / 2 + e.ny * o, uu, vv];
        b.quad(P(-1, y0, u, v, 0.42), P(1, y0, u + du, v, 0.42), P(1, y0 + h, u + du, v + dv, 0.42), P(-1, y0 + h, u, v + dv, 0.42), [e.nx, 0, e.ny], WHITE); box(e.x + e.nx * 0.2, y0 - 0.06, e.y + e.ny * 0.2, e.W + 0.12, h + 0.12, 0.38, Math.atan2(Z, X), "metal", [0.3, 0.3, 0.32]); }
    }
    if (!own || !s.b.painted) for (const k of [-0.4, 0.4]) box(s.x + w * k, s.pole ? 0 : y0 - 1, z - bk * 0.7, 0.16, (s.pole ? y0 : 1) + up * 0.6, 0.16, 0, "metal", [0.4, 0.4, 0.4]);
  }

  // ---------------------------------------------------------------- trees, lamps, street furniture
  const GREENS = { oak: [[0.2, 0.3, 0.1], [0.16, 0.26, 0.09], [0.26, 0.32, 0.11], [0.3, 0.3, 0.1]], pine: [[0.12, 0.22, 0.1], [0.15, 0.24, 0.1], [0.1, 0.19, 0.09]], palm: [[0.25, 0.35, 0.12]], bush: [[0.17, 0.27, 0.09], [0.24, 0.3, 0.12], [0.5, 0.16, 0.26]] };
  function clearOfRoads(x, y, pad) { for (const s of query(x - pad, y - pad, x + pad, y + pad, "segs")) { const w = s.r.w / 2 + pad + (walkW(s.r) ? 1.4 : 0); if (segDist2(x, y, s.ax, s.ay, s.bx, s.by) < w * w) return false; } return !TRAINS.onLine(x, y, pad); }      // the tracks count too
  let urban = null;                              // coarse "is this pavement" grid, also a texture
  function urbanAt(x, y) { if (PHOTO.has(x, y)) return PHOTO.paved(x, y); const u = (x - urban.x) / urban.w * urban.n | 0, v = (y - urban.y) / urban.h * urban.n | 0; return u < 0 || v < 0 || u >= urban.n || v >= urban.n ? 0 : urban.d[v * urban.n + u] / 255; }
  function makeUrban() {
    const B = MAP.bounds, n = 1216, w = B[2] - B[0], h = B[3] - B[1]; urban = { x: B[0], y: B[1], w, h, n, d: new Uint8Array(n * n) }; paintUrban(MAP, 0, 0, n, n);
    const t = urban.t = new THREE.DataTexture(urban.d, n, n, THREE.RedFormat); t.unpackAlignment = 1; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; U.uUrban.value = t; U.uUrbanB.value.set(B[0], B[1], w, h);
  }
  // one map's share of it. a town paints over its own corner, wide by high spots starting at u0, v0
  function paintUrban(m, u0, v0, wide, high) {
    const { x, y, w, h, n, d } = urban, X = q => (q - x) / w * n - u0, Z = q => (q - y) / h * n - v0;
    const c = TEX.canvas(wide, high, g => {
      g.fillStyle = "#000"; g.fillRect(0, 0, wide, high);
      const poly = p => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(X(p[i]), Z(p[i + 1])); g.fill(); };
      g.fillStyle = "#999"; for (const a of m.areas) if (a.k === "com") poly(a.p); g.fillStyle = "#555"; for (const a of m.areas) if (a.k === "ind") poly(a.p);
      g.fillStyle = "rgba(255,255,255,.5)"; for (const b of m.buildings) if (b.t === 1 || b.t === 2 || b.t === 3) { const r = Math.min(4, 1 + Math.sqrt(Math.abs(polyArea(b.p))) / 26); g.beginPath(); g.arc(X(b.cx), Z(b.cy), r, 0, 7); g.fill(); }
      if (!m.id) { const cx = X(60), cz = Z(120), gr = g.createRadialGradient(cx, cz, 10, cx, cz, 46); gr.addColorStop(0, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(cx - 50, cz - 50, 100, 100); }
      g.fillStyle = "#000"; for (const a of m.areas) if (a.k === "park" || a.k === "pitch" || a.k === "cem") poly(a.p);
      g.filter = "blur(1.2px)"; g.drawImage(g.canvas, 0, 0); g.filter = "none";
    });
    const q = c.getContext("2d").getImageData(0, 0, wide, high).data; for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) { const k = (j + v0) * n + i + u0; d[k] = Math.max(d[k], q[(j * wide + i) * 4]); }      // it's gray, so one number a spot
  }
  const taken = (x, y) => DUDDS.under(x, y) || RANGE.under(x, y) || ISH.under(x, y) || YOUREX.under(x, y) || PIPEYARD.under(x, y) || GROOVE.under(x, y) || POOL.under(x, y) || SPORTS.under(x, y) || HOSPITAL.under(x, y) || QUEEN.under(x, y) || REUP.under(x, y) || LUMBER.under(x, y);
  // beaumont's completely full of trees, and the laser scan only saw some of them. it counted one for a whole clump and skipped most of the woods. so: one in every
  // square that's leaves from the air (PHOTO.leafy), a couple in everybody's yard, and some that came up by themselves along the road. they've got their own dice, so
  // turning any of this up or down doesn't move anything else in the block. LEAVES is the knob: how many yards get one, how much of the leftover grass does, how much of a street's shaded
  const LEAVES = { yard: 0.85, grass: 0.5, field: 0.1, brush: 0.75, street: 0.65 };
  function fill(c, out, kindAt, wild, byPost, brush) {
    if (!c.segs.length && !c.blds.length && !PHOTO.has((c.i + 0.5) * CH, (c.j + 0.5) * CH)) return;      // out past the last road it's all woods already
    const R = rng(c.i * 4409 + c.j * 613 + 9), x0 = c.i * CH, y0 = c.j * CH, grid = new Map(), photo = PHOTO.has(x0 + CH / 2, y0 + CH / 2), put = t => { const k = Math.floor((t.x - x0) / 10) * 99 + Math.floor((t.y - y0) / 10); grid.has(k) ? grid.get(k).push(t) : grid.set(k, [t]); };
    for (const t of out) put(t);
    const spots = landmarks.filter(q => q.x > x0 - 30 && q.x < x0 + CH + 30 && q.y > y0 - 30 && q.y < y0 + CH + 30), Y = YARD.AT, homes = [Y.x > x0 - 40 && Y.x < x0 + CH + 40 && Y.y > y0 - 40 && Y.y < y0 + CH + 40 && [Y.x + 8, Y.y - 18]].filter(Boolean);
    const near = (x, y, d) => { const i = Math.floor((x - x0) / 10), j = Math.floor((y - y0) / 10), n = Math.ceil(d / 10); for (let a = i - n; a <= i + n; a++) for (let b = j - n; b <= j + n; b++) for (const t of grid.get(a * 99 + b) || []) if ((t.x - x) ** 2 + (t.y - y) ** 2 < d * d) return true; return false; };
    // most blocks are missing at least one of these, and not asking is most of the time this takes
    const some = t => query(x0 - 9, y0 - 9, x0 + CH + 9, y0 + CH + 9, t).length > 0, roads = some("segs") || some("rails"), wet = some("water") || some("rivers"), walls = some("buildings");
    const walled = (x, y, w) => { if (walls) for (const b of query(x - w, y - w, x + w, y + w, "buildings")) if (!b.thin && x + w > b.bb[0] && x - w < b.bb[2] && y + w > b.bb[1] && y - w < b.bb[3] && (inPoly(x, y, b.p) || inPoly(x + w, y, b.p) || inPoly(x - w, y, b.p) || inPoly(x, y + w, b.p) || inPoly(x, y - w, b.p))) return true; return false; };
    // gap is how far from the next trunk, wall is how far from a house
    const ok = (x, y, gap, wall, hard) => { if (x < x0 || y < y0 || x >= x0 + CH || y >= y0 + CH || near(x, y, gap) || !hard && photo && urbanAt(x, y) > 0.5) return false; const k = kindAt(x, y); return k !== "lot" && k !== "pitch" && k !== "farm" && k !== "pines" && k !== "ind" && !walled(x, y, wall) && (!roads || clearOfRoads(x, y, 2.4)) && !(wet && inWater(x, y)) && !byPost(x, y) && !taken(x, y) && !spots.some(q => Math.hypot(q.x - x, q.y - y) < 24) && !homes.some(q => Math.hypot(q[0] - x, q[1] - y) < 40); };
    const grow = (x, y, pine, lo, hi) => { const k = R() < pine ? "pine" : "oak", t = { k, x, y, a: R() * TAU, s: lo + R() * (hi - lo), col: GREENS[k][R() * GREENS[k].length | 0], fill: 1 }; out.push(t); put(t); };
    for (const [x, y, n] of PHOTO.leafy(c.i, c.j, CH)) for (let k = 0; k < 4; k++) { const X = x + (R() - 0.5) * 11, Y = y + (R() - 0.5) * 11; if (!ok(X, Y, 6, 2)) continue; if (n > 6) { grow(X, Y, 0.45, 1.15, 1.9); if (brush) { const a = R() * TAU, u = X + Math.cos(a) * 3.5, v = Y + Math.sin(a) * 3.5; if (R() < LEAVES.brush && u > x0 && v > y0 && u < x0 + CH && v < y0 + CH && clearOfRoads(u, v, 1.5) && !buildingAt(u, v) && !inWater(u, v)) out.push({ k: "bush", x: u, y: v, a, s: 1.3 + R() * 1.5, col: GREENS.bush[R() * 2 | 0], fill: 1 }); } } else grow(X, Y, 0.22, 0.95, 1.65); break; }
    // everybody's got two or three if there's room. not in the driveway
    for (const b of c.blds) if (b.t === 0) for (let k = 0, n = 0; k < 14 && n < 3; k++) { const e = R() * (b.p.length / 2) | 0, a = R() * TAU, d = 4 + R() * 7, x = b.p[2 * e] + Math.cos(a) * d, y = b.p[2 * e + 1] + Math.sin(a) * d; if (R() > LEAVES.yard || b.drive && Math.hypot(b.drive.x - x, b.drive.y - y) < 6 || !ok(x, y, 7.5, 2.8, R() < 0.5)) continue; grow(x, y, 0.2, 0.75, 1.35); n++; }
    // and the ones along the street, just past the walk. around here they come up through a parking lot and nobody says anything
    for (const s of c.segs) { const r = s.r; if (r.c < 2 || r.c > 6 || r.c === 5 || r.nice || r.dirt || r.z) continue; const L = Math.hypot(s.bx - s.ax, s.by - s.ay) || 1, ux = (s.bx - s.ax) / L, uy = (s.by - s.ay) / L; for (let d = R() * 17; d < L; d += 13 + R() * 9) for (const e of [-1, 1]) { const o = e * (r.w / 2 + (walkW(r) ? 1.4 : 0) + 2.7 + R() * 2), x = s.ax + ux * d - uy * o, y = s.ay + uy * d + ux * o; if (R() < LEAVES.street && ok(x, y, 8.5, 3, true)) grow(x, y, 0.15, 0.8, 1.45); } }
    // and whatever came up on its own. thick where there's woods on the map, here and there in an open field
    const G = photo || wild ? 17 : 14; for (let i = 0; i < CH / G; i++) for (let j = 0; j < CH / G; j++) { const x = x0 + (i + R()) * G, y = y0 + (j + R()) * G, t = R(), k = kindAt(x, y), p = k === "wood" ? 0.95 : photo ? (wild ? LEAVES.field : LEAVES.grass) : wild ? 0.6 : LEAVES.grass; if (t < p && ok(x, y, wild ? 6 : 8, 2.5)) grow(x, y, wild || k === "wood" ? 0.5 : 0.25, 0.8, 1.6); }
  }
  // which trees grow in a block. far.js asks for the whole town's at once, so this can't need the block to be built
  function treesIn(c, R, byPost, brush) {
    const x0 = c.i * CH, y0 = c.j * CH, out = [];
    const areas = query(x0, y0, x0 + CH, y0 + CH, "areas").filter(a => a.k === "wood" || a.k === "park" || a.k === "pitch" || a.k === "lot" || a.k === "farm" || a.k === "ind" || a.k === "pines");
    const kindAt = (x, y) => { let k = ""; for (const a of areas) if (x > a.bb[0] && x < a.bb[2] && y > a.bb[1] && y < a.bb[3] && inPoly(x, y, a.p)) { k = a.k; if (k === "lot" || k === "pitch") return k; } return k; };
    const wild = c.blds.length < 3;
    // the real ones, each where the laser scan saw it and as tall as it was
    if (PHOTO.has(x0 + CH / 2, y0 + CH / 2)) for (const [kind, x, y, h] of PHOTO.trees(c.i, c.j, CH)) { if (buildingAt(x, y) || !clearOfRoads(x, y, 0.1) || byPost(x, y) || taken(x, y)) continue; out.push({ k: kind, x, y, a: R() * TAU, s: h / (kind === "pine" ? 12.2 : 7.4), col: GREENS[kind][R() * GREENS[kind].length | 0] }); }
    else for (let i = 0, n = wild ? 230 : 150; i < n; i++) {
      const x = x0 + R() * CH, y = y0 + R() * CH, t = R(), k = kindAt(x, y), ur = urbanAt(x, y);
      if (k === "lot" || k === "pitch" || k === "farm" || k === "pines" || (c.auto && c.auto.some(q => Math.abs(q[0] - x) < 13 && Math.abs(q[1] - y) < 13))) continue;
      const p = k === "wood" ? 1 : k === "ind" ? 0.06 : wild && !k ? 0.75 : ur > 0.42 ? 0.22 : k === "park" ? 0.34 : 0.5; if (R() > p) continue;
      if (!clearOfRoads(x, y, 1.9) || buildingAt(x, y) || buildingAt(x + 2.5, y) || buildingAt(x - 2.5, y) || buildingAt(x, y + 2.5) || buildingAt(x, y - 2.5) || inWater(x, y)) continue;
      const kind = ur > 0.42 ? (t < 0.6 ? "palm" : "oak") : wild || k === "wood" ? (t < 0.62 ? "pine" : "oak") : t < 0.24 ? "pine" : t < 0.31 ? "palm" : "oak";
      out.push({ k: kind, x, y, a: R() * TAU, s: 0.72 + R() * (kind === "pine" ? 0.75 : 0.62), col: GREENS[kind][R() * GREENS[kind].length | 0] });
    }
    // a stand of pines: nothing but, one every 9 m or so
    for (const a of areas) if (a.k === "pines") for (let i = Math.max(0, Math.floor((a.bb[0] - x0) / 9)); i < CH / 9 && x0 + i * 9 < a.bb[2]; i++) for (let j = Math.max(0, Math.floor((a.bb[1] - y0) / 9)); j < CH / 9 && y0 + j * 9 < a.bb[3]; j++) {
      const x = x0 + (i + R() * 0.9) * 9, y = y0 + (j + R() * 0.9) * 9; if (x >= x0 + CH || y >= y0 + CH || !inPoly(x, y, a.p) || !clearOfRoads(x, y, 3.5) || buildingAt(x, y) || buildingAt(x + 2.5, y) || buildingAt(x - 2.5, y) || inWater(x, y)) continue;
      out.push({ k: "pine", x, y, a: R() * TAU, s: 1 + R() * 0.6, col: GREENS.pine[R() * 3 | 0] });
    }
    fill(c, out, kindAt, wild, byPost, brush);
    const add = CALDER.trees(c); if (add.length) out.push(...add.filter(t => !byPost(t.x, t.y)));
    return out;
  }
  const treesAt = (i, j) => { const c = chunks.get(i + "," + j) || { i, j, blds: [], segs: [] }; return treesIn(c, rng(i * 7349 + j * 1931 + 5), () => false); };
  function* scatter(c) {
    const R = rng(c.i * 7349 + c.j * 1931 + 5), x0 = c.i * CH, y0 = c.j * CH; c.trees = []; c.props = []; c.lamps = []; c.fences = [];
    const byPost = (x, y) => near(x, y, 50, 1).some(q => q.posts.some(p => Math.abs((p.x - x) * p.ux + (p.y - y) * p.uy) < (p.w > 9 ? 48 : 9) && Math.abs((p.x - x) * p.uy - (p.y - y) * p.ux) < p.w * 0.6 + 2));      // nobody plants a tree in front of their own sign
    c.trees = treesIn(c, R, byPost, true); yield;
    for (const b of c.blds) if (b.t === 0) for (let i = 0; i < 4; i++) { const n = b.p.length / 2, e = R() * n | 0, f = (e + 1) % n, t = R(), dx = b.p[2 * f] - b.p[2 * e], dy = b.p[2 * f + 1] - b.p[2 * e + 1], l = Math.hypot(dx, dy) || 1, x = lerp(b.p[2 * e], b.p[2 * f], t) + dy / l * 1.1, y = lerp(b.p[2 * e + 1], b.p[2 * f + 1], t) - dx / l * 1.1; if (clearOfRoads(x, y, 0.8) && !buildingAt(x, y)) c.trees.push({ k: "bush", x, y, a: R() * TAU, s: 0.7 + R() * 0.6, col: GREENS.bush[R() * 10 < 8 ? R() * 2 | 0 : 2] }); }
    yield;
    const prop = (k, x, y, z, a, col) => { const f = z ? 0 : kerbAt(x, y); c.props.push({ k, x, y, z: f ? f * (Y.road + CURB) - 0.01 : z, a, col, hit: 0 }); };      // whatever's on the walk stands on top of it
    for (const s of c.segs) {
      const r = s.r; if (r.c > 6 || r.c === 5) continue; prepRoad(r); if (r.nice) { streets.plant(c, s, prop); continue; }
      const L = Math.hypot(s.bx - s.ax, s.by - s.ay), ux = (s.bx - s.ax) / L, uy = (s.by - s.ay) / L, d0 = r._d[s.i], gap = r.back || r.dirt ? 130 : r.c === 6 ? 60 : r.c <= 1 ? 46 : 34;
      const place = (step, phase, off, f) => { for (let k = Math.ceil((d0 - phase) / step); k * step + phase < d0 + L; k++) { const t = k * step + phase - d0; if (t < 0) continue; const side = (k & 1 ? 1 : -1), o = side * (r.w / 2 + off), x = s.ax + ux * t - uy * o, y = s.ay + uy * t + ux * o, z = lerp(s.az, s.bz, t / L); if (nearSegOther(x, y, r) || paved(x, y, z, 0.2)) continue; f(x, y, z, side, k); } };
      place(gap, 9, 0.7, (x, y, z, side) => { const a = Math.atan2(uy * side, ux * side); prop("lamp", x, y, z, a, 0x55585c); c.lamps.push({ x: x + Math.sin(a) * 2.2, y: y - Math.cos(a) * 2.2, z: z + 7.7, col: r.c <= 1 ? 1 : 0 }); });
      if (r.z && (s.az > 0.3 || s.bz > 0.3)) continue;
      if (walkW(r)) {
        place(95, 22, 1.0, (x, y) => prop("hydrant", x, y, 0, 0, k3(x, y) % 3 ? 0xc22a1c : 0xd8b21e));
        if (r.c !== 6) { place(70, 48, 1.8, (x, y, z, side) => { if (urbanAt(x, y) > 0.35) prop("bench", x, y, 0, Math.atan2(uy * side, ux * side), 0xffffff); }); place(58, 35, 1.7, (x, y) => { if (urbanAt(x, y) > 0.35) prop("bin", x, y, 0, 0, 0x2f4a3a); }); }
      }
    }
    for (const b of c.blds) {
      if (b.drive && k3(b.cx, b.cy) % 2) { const nr = nearestRoad(b.drive.x, b.drive.y, 30, false, 6); if (nr) { const t = segT(b.drive.x, b.drive.y, nr.s.ax, nr.s.ay, nr.s.bx, nr.s.by), x = lerp(nr.s.ax, nr.s.bx, t), y = lerp(nr.s.ay, nr.s.by, t), d = Math.hypot(b.drive.x - x, b.drive.y - y) || 1, q = nr.s.r.w / 2 + 1.1; prop("mailbox", x + (b.drive.x - x) / d * q - (b.drive.y - y) / d * 2.4, y + (b.drive.y - y) / d * q + (b.drive.x - x) / d * 2.4, 0, b.drive.a, [0x26292c, 0xd8d6cf, 0x7c1417][k3(b.cx, b.cy) % 3]); } }
      if (b.t === 1 && R() < 0.5) { const x = b.bb[0] - 1.6, y = lerp(b.bb[1], b.bb[3], R()); if (clearOfRoads(x, y, 1) && !buildingAt(x, y) && !inWater(x, y)) prop("dumpster", x, y, 0, Math.PI / 2, [0x1f5136, 0x27466e, 0x4a4d50][R() * 3 | 0]); }
    }
    yield;
    // light off the buildings: shop fronts, a porch light on most houses, one over the back door everywhere else, and whatever color the sign is
    for (const b of c.blds) { const p = b.p, n = p.length / 2, st = b.t || 0; let left = st === 0 ? 1 : 7; for (let e = R() * n | 0, i = 0; i < n && left; i++, e = (e + 1) % n) { const f = (e + 1) % n, dx = p[2 * f] - p[2 * e], dy = p[2 * f + 1] - p[2 * e + 1], l = Math.hypot(dx, dy); if (l < (st === 0 ? 2.5 : 5) || R() < 0.25) continue; const m = Math.min(left, st === 0 ? 1 : Math.max(1, Math.round(l / (st === 1 ? 8 : 20))));
      for (let k = 0; k < m; k++) { const t = (k + 0.5) / m, x = p[2 * e] + dx * t + dy / l * 1.1, y = p[2 * e + 1] + dy * t - dx / l * 1.1; if (buildingAt(x, y) || ARTSPOTS.wall(p[2 * e] + dx / 2, p[2 * e + 1] + dy / 2)) continue; left--; const cool = R() < 0.35; prop("wallpack", x - dy / l * 1.02, y + dx / l * 1.02, 2.7, Math.atan2(dy, dx), 0x3a3c3e); c.lamps.push({ x, y, z: 2.7, n: [dy / l, -dx / l], wall: st === 1 ? 15 : 9, rgb: st === 1 ? (cool ? [1.0, 1.15, 1.25] : [1.5, 1.05, 0.55]) : cool ? [0.75, 0.85, 0.95] : [1.0, 0.68, 0.32] }); } } }
    for (const s of c.signs) { const q = new THREE.Color(signCol(s.nm)); const m = Math.max(q.r, q.g, q.b, 0.1); c.lamps.push({ x: s.x, y: s.y + 1.5, z: s.h, wall: 15, sign: 1, rgb: [q.r / m * 1.7 + 0.25, q.g / m * 1.7 + 0.25, q.b / m * 1.7 + 0.25] }); }
    for (const q of c.poles || []) { prop("powerpole", q.x, q.y, 0, q.a, 0xffffff); if (q.pr) c.props[c.props.length - 1].pr = q.pr; }
    for (const [x, y, a] of c.lotLamps || []) { if (CROWBAR.bare({ x, y }) || paved(x, y, 0, 0.3)) continue; prop("lotlamp", x, y, 0, a, 0x55585c); for (const k of [-1, 1]) c.lamps.push({ x: x - Math.sin(a) * 1.2 * k, y: y + Math.cos(a) * 1.2 * k, z: 8.6, wall: 24, lot: 1, rgb: [0.95, 0.86, 0.68] }); }
    for (const [x, y, a] of c.carts || []) prop("cart", x, y, 0, a, 0xc02a1e);
    yield;
    { const Q = rng(c.i * 131 + c.j * 9176 + 2); for (const b of c.blds) yard(c, b, prop, Q); }
    yield;
    if (ck(YARD.AT.x, YARD.AT.y) === c.k) YARD.place(c, prop); SPOTS.place(c, prop); HOMES.place(c, prop); DANCE.place(c, prop); BOOKEM.place(c); DUDDS.place(c); LOCKEDUP.place(c); BRUTUS.place(c); ELEVENTH.place(c, prop); BOOTH.place(c); COLON.place(c); HOOPS.place(c, prop); BRAWL.place(c); HYDRANT.place(c); window.RESCUE?.place(c); DIP.place(c); RANGE.place(c); CROWBAR.place(c); INK.place(c); CRAWDAD.place(c); PLAZA.place(c, prop); SHACK.place(c); AWFUL.place(c); BUMS.place(c); TORNADO.place(c); CROCKPOT.place(c, prop); DRAG.place(c, prop); FRAUD.place(c, prop); BUTCH.place(c, prop); FLICKS.place(c); BADISONS.place(c); BUTTSKIN.place(c); ISH.place(c); YOUREX.place(c, prop); POOL.place(c); BADMONTH.place(c); BIGSIGN.place(c); LOCALART.place(c); UNHINGED.place(c); PIPEYARD.place(c, prop); SHOWROOM.place(c, prop); SPORTS.place(c, prop); HOSPITAL.place(c, prop); QUEEN.place(c); REUP.place(c); LUMBER.place(c); window.BORDER?.place(c); window.LOITER?.place(c); window.PLUG?.place(c); TRUCKS.place(c, prop); CALDER.place(c); DANILE.place(c, prop); GROOVE.place(c, prop); BEARD.place(c); REFINERY.place(c, prop); clutter(c, prop); sticks(c);
    TALL.place(c, prop); WORKS.place(c, CH, r => Y.road + LIFT(r)); TRAINS.clean(c); TRAINS.place(c, prop);
    for (const s of MAP._stops.get(c.k) || []) {
      const nr = nearestRoad(s[0], s[1], 6, false, 6); if (!nr || nr.s.az > 0.3) continue;
      const u = Math.atan2(nr.s.by - nr.s.ay, nr.s.bx - nr.s.ax), o = nr.s.r.w / 2 + 0.7, at = [s[0] - Math.sin(u) * o, s[1] + Math.cos(u) * o, u], [x, y, a] = paved(at[0], at[1], 0, 0.2) || buildingAt(at[0], at[1]) ? backUp(s) || [] : at; if (x !== undefined) prop("stop", x, y, 0, a + Math.PI / 2, 0xb3140f);
    }
    // parking: a car in some of the driveways and some of the stalls
    c.spots = (c.autoSpots || []).filter(s => !TRAINS.over(s.x, s.y, 4.5));
    for (const b of c.blds) if (b.drive && R() < 0.62) c.spots.push(b.drive);
    c.spots.push(...c.lotSpots || []); SLAB.park(c, CH);
    for (const s of c.spots) s.used = false;
    yield;
    { const busy = new Set(), cell = (x, y) => Math.floor(x / 2) * 8192 + Math.floor(y / 2), mark = (x, y, r) => { for (let i = -r; i <= r; i += 2) for (let j = -r; j <= r; j += 2) busy.add(cell(x + i, y + j)); };      // the filled in ones get out of the way of everything that got put down since
      for (const p of c.props) if ((p.z || 0) < 2) mark(p.x, p.y, /^(shed|tramp|pool|boat|trailer|xtree)$/.test(p.k) ? 4 : 1); for (const p of c.fences) mark(p.x, p.y, 1); for (const p of c.spots) mark(p.x, p.y, 3); c.trees = c.trees.filter(t => !t.fill || !busy.has(cell(t.x, t.y))); }
  }
  // the map puts a lot of stop signs right on the corner, and beside that spot is the middle of the other street. so back up the smaller street till there's grass next to you
  function backUp([X, Y]) {
    const ways = []; for (const s of query(X - 4, Y - 4, X + 4, Y + 4, "segs")) { if (s.r.c > 6 || Math.max(s.az, s.bz) > 0.3 || segDist2(X, Y, s.ax, s.ay, s.bx, s.by) > 16) continue; const t = segT(X, Y, s.ax, s.ay, s.bx, s.by); for (const [x, y, k] of [[s.ax, s.ay, t], [s.bx, s.by, 1 - t]]) { const px = lerp(s.ax, s.bx, t), py = lerp(s.ay, s.by, t), l = Math.hypot(x - px, y - py); if (l > 3) ways.push({ r: s.r, px, py, l, ux: (px - x) / l, uy: (py - y) / l }); } }
    ways.sort((a, b) => b.r.c - a.r.c || a.r.w - b.r.w);      // u is the way you're going when you get to it
    for (const w of ways) for (let d = 1; d <= Math.min(w.l, 20); d += 0.5) { const o = w.r.w / 2 + 0.7, x = w.px - w.ux * d - w.uy * o, y = w.py - w.uy * d + w.ux * o; if (!paved(x, y, 0, 0.2) && !buildingAt(x, y) && !inWater(x, y)) return [x, y, Math.atan2(w.uy, w.ux)]; }
    return null;
  }
  const k3 = (x, y) => Math.abs(Math.round(x * 3.7 + y * 9.1));
  function nearSegOther(x, y, r) { for (const s of query(x, y, x, y, "segs")) if (s.r !== r && s.r.c <= 7 && segDist2(x, y, s.ax, s.ay, s.bx, s.by) < (s.r.w / 2 + 1.2) ** 2) return true; return false; }

  // rows of stalls in the lots the map does know about. tries a few layouts and keeps whichever fits the most cars
  function* layout(a) {
    const p = a.p, n = p.length / 2; let best = [], bl = 0, ang = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Math.hypot(p[2 * j] - p[2 * i], p[2 * j + 1] - p[2 * i + 1]); if (l > bl) { bl = l; ang = Math.atan2(p[2 * j + 1] - p[2 * i + 1], p[2 * j] - p[2 * i]); } }
    const cx = (a.bb[0] + a.bb[2]) / 2, cy = (a.bb[1] + a.bb[3]) / 2, H = Math.hypot(a.bb[2] - a.bb[0], a.bb[3] - a.bb[1]) / 2, big = H > 160, wet = ["water", "rivers"].some(k => query(a.bb[0] - 5, a.bb[1] - 5, a.bb[2] + 5, a.bb[3] + 5, k).length);      // most lots aren't near any water, so don't ask about every stall
    for (const an of [ang, ang + Math.PI / 2]) { const c = Math.cos(an), s = Math.sin(an); for (let o = 0; o < 18; o += big ? 4.25 : 2.1) { const l = []; for (let g = Math.floor(-H / 18); g * 18 < H; g++) { yield; for (const [dv, f] of [[2.5, 0], [14.5, Math.PI]]) { const v = g * 18 + o + dv; for (let k = Math.floor(-H / 2.75); k * 2.75 < H; k++) { const u = k * 2.75, x = cx + u * c - v * s, y = cy + u * s + v * c, fx = -s * 2, fy = c * 2; if (!inPoly(x + fx, y + fy, p) || !inPoly(x - fx, y - fy, p) || buildingAt(x, y) || !clearOfRoads(x, y, 1.9) || wet && [-3, 0, 3].some(d => inWater(x - s * d, y + c * d))) continue; l.push({ x, y, a: an + f, g: g + "," + f, k, row: dv }); } } } if (l.length > best.length * 1.04) best = l; } }
    yield; return best.filter(q => !buildingAt(q.x + 1.6, q.y) && !buildingAt(q.x - 1.6, q.y) && !buildingAt(q.x, q.y + 1.6) && !buildingAt(q.x, q.y - 1.6) && clearOfRoads(q.x - Math.sin(q.a) * 2.2, q.y + Math.cos(q.a) * 2.2, 0.2) && clearOfRoads(q.x + Math.sin(q.a) * 2.2, q.y - Math.cos(q.a) * 2.2, 0.2));
  }
  const line2 = (x, y, a, w, l, col, mat = "paint", h = Y.paint - 0.06) => { const c = Math.cos(a), s = Math.sin(a), P = (u, v, tu, tv) => [x + u * c - v * s, h, y + u * s + v * c, tu, tv]; bucket(mat).quad(P(-w / 2, -l / 2, 0, 0), P(w / 2, -l / 2, 1, 0), P(w / 2, l / 2, 1, 1), P(-w / 2, l / 2, 0, 1), UP, col); };
  function* lots(c) {
    const X0 = c.i * CH, Y0 = c.j * CH, first = !c.lotSpots, R = rng(c.i * 517 + c.j * 77 + 1); if (first) { c.lotSpots = []; c.lotLamps = c.lotLamps0 || []; }
    for (const a of query(X0, Y0, X0 + CH, Y0 + CH, "areas")) { if (a.k !== "lot") continue; if (!a.st) { a.st = yield* layout(a); a.has = new Set(a.st.map(q => q.g + "," + q.k)); }
      for (const q of a.st) { if (q.x < X0 || q.x >= X0 + CH || q.y < Y0 || q.y >= Y0 + CH || BRAWL.bare(q) || CROWBAR.bare(q) || AWFUL.bare(q)) continue; const ca = Math.cos(q.a), sa = Math.sin(q.a), t = R(), W = [0.6, 0.6, 0.56];
        line2(q.x - ca * 1.375, q.y - sa * 1.375, q.a, 0.1, 4.9, W); if (!a.has.has(q.g + "," + (q.k + (q.row < 9 ? 1 : -1)))) line2(q.x + ca * 1.375, q.y + sa * 1.375, q.a, 0.1, 4.9, W);
        if (t < 0.75) line2(q.x + (R() - 0.5) * 0.7 + sa * 0.8, q.y - ca * 0.8 + (R() - 0.5) * 0.7, q.a, 1 + R(), 1.6 + R() * 1.4, [0.25 + R() * 0.45, 0, 0], "stain", Y.paint - 0.07);
        if (!first) continue; if (R() < 0.42) c.lotSpots.push({ x: q.x, y: q.y, a: q.a }); if (!a.bare && q.row < 9 && q.k % 11 === 0) c.lotLamps.push([q.x + sa * 2.5 - ca * 1.375, q.y - ca * 2.5 - sa * 1.375, q.a]);
        if (R() < 0.02) c.carts = [...(c.carts || []), [q.x + ca, q.y + sa, R() * 7]]; } }
  }

  // ---------------------------------------------------------------- power lines
  // poles go down one side of the street, and the wires find the next pole even when the street changes names
  let poles = null; const pg = new Map(), PC = 40;
  const polesNear = (x, y, r) => { const l = []; for (let i = Math.floor((x - r) / PC); i <= Math.floor((x + r) / PC); i++) for (let j = Math.floor((y - r) / PC); j <= Math.floor((y + r) / PC); j++) { const c = pg.get(i + "," + j); if (c) l.push(...c); } return l; };
  function planPoles() { poles = []; for (const m of maps) polesOn(m); }
  function polesOn(m) {
    const mine = [];
    for (const r of m.roads) { if (!(r.c === 6 || r.c === 4 || r.c === 3 || r.c === 2) || r.nice || r.x === "place") continue; prepRoad(r); const T = r._d[r._d.length - 1]; if (T < 24) continue; const n = Math.max(1, Math.round(T / 44)); let last = null;
      for (let k = 0; k < n; k++) { const d = TRAINS.beside(r, (k + 0.5) * T / n); let i = 0; while (r._d[i + 1] < d) i++; const t = (d - r._d[i]) / (r._d[i + 1] - r._d[i]), ax = r.p[2 * i], ay = r.p[2 * i + 1], ux = r.p[2 * i + 2] - ax, uy = r.p[2 * i + 3] - ay, L = Math.hypot(ux, uy) || 1; let nx = -uy / L, ny = ux / L; if (nx + ny * 1.3 < 0) { nx = -nx; ny = -ny; }
        const o = r.w / 2 + walkW(r) + 0.9, x = ax + ux * t + nx * o, y = ay + uy * t + ny * o; if ((r.z && (r.z[i] > 0.2 || r.z[i + 1] > 0.2)) || (x > 60 && x < 1350 && y > 20 && y < 1100) || buildingAt(x, y) || nearSegOther(x, y, r) || paved(x, y, 0, 0.3) || inWater(x, y) || TRAINS.over(x, y, 2.6)) { last = null; continue; }
        const g = Math.floor(x / PC) + "," + Math.floor(y / PC); if (polesNear(x, y, 14).some(q => Math.hypot(q.x - x, q.y - y) < 14)) { last = null; continue; }
        const q = { x, y, a: Math.atan2(uy, ux) + Math.PI / 2, ux: ux / L, uy: uy / L, to: [], n: 0, town: m.id, pr: r.back ? CALDER.lean(x, y) : 0 }; mine.push(q); if (!pg.has(g)) pg.set(g, []); pg.get(g).push(q); if (last && Math.hypot(last.x - x, last.y - y) < 62) { last.to.push(q); last.n++; q.n++; } last = q; } }
    poles.push(...mine); for (const q of mine) if (q.n < 2) { let b = null, bd = 68; for (const o of polesNear(q.x, q.y, 68)) { if (o === q || o.n > 2 || q.to.includes(o) || o.to.includes(q)) continue; const d = Math.hypot(o.x - q.x, o.y - q.y), al = Math.abs((o.x - q.x) * q.ux + (o.y - q.y) * q.uy) / d; if (al > 0.97 && Math.abs(Math.sin(o.a - q.a)) < 0.5 && d < bd) { bd = d; b = o; } } if (b) { q.to.push(b); q.n++; b.n++; } }
  }
  // would these wires hang across a bridge? then there aren't any. they came out about windshield high
  function overBridge(a, b) { for (let i = 1; i < 12; i++) { const x = lerp(a.x, b.x, i / 12), y = lerp(a.y, b.y, i / 12); if (query(x, y, x, y, "segs").some(s => s.r.c <= 7 && Math.max(s.az, s.bz) > 1.2 && segDist2(x, y, s.ax, s.ay, s.bx, s.by) < (s.r.w / 2 + 0.5) ** 2)) return true; } return false; }
  const under = q => paved(q.x, q.y, 0, 0.1);      // a town showed up later and put a street where this pole was
  function wires(c) {
    if (!poles) planPoles(); const X0 = c.i * CH, Y0 = c.j * CH, P = []; const run = (a, b, sag, n = 7) => { let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)]; P.push(...p, ...q); p = q; } };
    const mine = polesNear(X0 + CH / 2, Y0 + CH / 2, CH / 2).filter(q => q.x >= X0 && q.x < X0 + CH && q.y >= Y0 && q.y < Y0 + CH && !under(q)); c.poles = mine;
    for (const q of mine) for (const o of q.to) { if (q.down || o.down || under(o) || overBridge(q, o)) continue; const f = Math.cos(q.a - o.a) < 0 ? -1 : 1; const on = (p, k, h) => { const e = k - h * p.pr; return [p.x + Math.cos(p.a) * e, h + k * p.pr, p.y + Math.sin(p.a) * e]; }; for (const k of [-1.15, 0.5, 1.15]) run(on(q, k, 9.43), on(o, k * f, 9.43), 0.9); for (const h of q.pr && o.pr ? [5.7, 5.9, 6.4, 6.6] : [6.4, 6.6]) run(on(q, 0, h), on(o, 0, h), 1.1); }
    for (const b of c.blds) { if (b.t > 1 || b.p.length < 6) continue; let w = null, bd = 42; for (const q of polesNear(b.cx, b.cy, 42)) { const d = Math.hypot(q.x - b.cx, q.y - b.cy); if (d < bd && !under(q)) { bd = d; w = q; } } if (!w || w.down) continue; let e = null, ed = 1e9; for (let i = 0; i < b.p.length; i += 2) { const d = Math.hypot(b.p[i] - w.x, b.p[i + 1] - w.y); if (d < ed) { ed = d; e = [b.p[i], b.h + 0.3, b.p[i + 1]]; } } run([w.x, 8, w.y], e, 0.5, 5); }
    if (P.length) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.LineSegments(g, mats.wire); m.matrixAutoUpdate = false; m.castShadow = true; m.renderOrder = 4; scene.add(m); c.meshes.push(m); c.wire = m; }
  }
  // a pole came down, and it took its wires with it. back: somebody stood it up again (linemen.js)
  function snip(x, y, back) {
    for (const q of polesNear(x, y, 1)) if (Math.hypot(q.x - x, q.y - y) < 1) q.down = back ? 0 : 1;
    for (const c of near(x, y, 70)) if (c.built && (c.wire || back)) { if (c.wire) { scene.remove(c.wire); c.wire.geometry.dispose(); c.meshes.splice(c.meshes.indexOf(c.wire), 1); c.wire = null; } wires(c); }
  }

  // ---------------------------------------------------------------- back yards
  function yard(c, b, prop, R) {
    if (b.t !== 0 || b.lm || Math.hypot(b.cx - YARD.AT.x, b.cy - YARD.AT.y) < 48) return; const area = Math.abs(polyArea(b.p)); if (area < 65 || area > 420) return;
    const nr = nearestRoad(b.cx, b.cy, 60, false, 6); if (!nr || nr.s.az > 0.3) return; const s = nr.s, l = Math.hypot(s.bx - s.ax, s.by - s.ay) || 1, ux = (s.bx - s.ax) / l, uy = (s.by - s.ay) / l; let vx = -uy, vy = ux; if ((b.cx - s.ax) * vx + (b.cy - s.ay) * vy < 0) { vx = -vx; vy = -vy; }      // u runs along the street, v runs away from it
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let i = 0; i < b.p.length; i += 2) { const dx = b.p[i] - b.cx, dy = b.p[i + 1] - b.cy, u = dx * ux + dy * uy, v = dx * vx + dy * vy; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const at = (u, v) => [b.cx + u * ux + v * vx, b.cy + u * uy + v * vy], open = (x, y) => !buildingAt(x, y) && clearOfRoads(x, y, 0.6) && !inWater(x, y), ang = Math.atan2(uy, ux);
    const reach = (u, v, du, dv, max) => { let d = 0; while (d < max) { const [x, y] = at(u + du * (d + 0.6), v + dv * (d + 0.6)); if (!clearOfRoads(x, y, 0.8) || inWater(x, y)) return d; const o = buildingAt(x, y); if (o && o !== b) return Math.max(0, d / 2 - 0.1); d += 0.6; } return max; };
    const mid = (v0 + v1) / 2, L = u0 - Math.min(reach(u0, mid, -1, 0, 9), 5.5), RR = u1 + Math.min(reach(u1, mid, 1, 0, 9), 5.5), D = v1 + Math.min(reach((u0 + u1) / 2, v1, 0, 1, 26), 13), vf = mid + 0.8; if (D - v1 < 3.5) return; if (D - v1 > 6 && RR - L > 9) (c.yards = c.yards || []).push({ at, L: L + 1.2, R: RR - 1.2, v0: v1 + 1.2, v1: D - 1.2, ang });
    const paved = PHOTO.on ? [at(L + 1, D - 1), at(RR - 1, D - 1), at((L + RR) / 2, D - 2)].filter(q => PHOTO.paved(...q)).length : 0; if (paved > 1) return;
    const col = [0x6f5a45, 0x7d7468, 0x8a6a48, 0x5d5148, 0x94897a][R() * 5 | 0], clear = (x, y) => !c.trees.some(t => t.k !== "bush" && !t.fill && Math.abs(t.x - x) < 0.5 && Math.abs(t.y - y) < 0.5);
    if (R() < 0.68) { const wall = (a, d) => { const len = Math.hypot(d[0] - a[0], d[1] - a[1]), n = Math.round(len / 2.4); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = lerp(a[0], d[0], t), y = lerp(a[1], d[1], t); if (R() < 0.03 || !open(x, y) || !clear(x, y) || (c.fences.length && c.fences.some(f => Math.abs(f.x - x) < 1.1 && Math.abs(f.y - y) < 1.1))) continue; c.fences.push({ k: "fence", x, y, z: 0, a: Math.atan2(d[1] - a[1], d[0] - a[0]), col, hit: 0, pr: (R() - 0.5) * 0.05, s: 1 }); } };
      wall(at(L, vf), at(L, D)); wall(at(L, D), at(RR, D)); wall(at(RR, D), at(RR, vf)); wall(at(L, vf), at(u0, vf)); wall(at(u1, vf), at(RR, vf)); }
    const put = (k, u, v, a, col, r) => { const [x, y] = at(u, v); if (u - r < L + 0.3 || u + r > RR - 0.3 || v + r > D - 0.3 || v - r < v1 + 0.5) return false; for (const [i, j] of [[r, 0], [-r, 0], [0, r], [0, -r]]) if (!open(x + i, y + j)) return false; if (c.trees.some(t => t.k !== "bush" && !t.fill && Math.hypot(t.x - x, t.y - y) < r + 0.4) || c.props.some(q => Math.hypot(q.x - x, q.y - y) < r + 1.6)) return false; prop(k, x, y, 0, a, col); return true; };
    const rv = r => v1 + 0.6 + r + R() * Math.max(0, D - v1 - 1 - 2 * r), ru = r => L + 0.4 + r + R() * Math.max(0, RR - L - 0.8 - 2 * r);
    if (R() < 0.42) { const k = R() < 0.5 ? L + 2.4 : RR - 2.4; put("shed", k, D - 2.6, ang, [0x8c8576, 0x6d3b30, 0x4f5f58, 0xa49a86][R() * 4 | 0], 2); }
    if (R() < 0.24) put("tramp", ru(2.3), rv(2.3), 0, 0x1d4f9e, 2.3); else if (R() < 0.18) put("pool", ru(2.8), rv(2.8), 0, 0x2f9fb8, 2.8);
    if (R() < 0.8) { const k = R() < 0.5 ? u0 - 0.9 : u1 + 0.9, [x, y] = at(k, lerp(mid, v1, 0.6)); if (open(x, y)) prop("ac", x, y, 0, ang, 0x8e9087); }
    if (R() < 0.12) { const [x, y] = at(R() < 0.5 ? L + 1.6 : RR - 1.6, v0 + 1); if (open(x, y) && open(x + ux * 1.3, y + uy * 1.3) && open(x - ux * 1.3, y - uy * 1.3) && open(x + vx * 2.8, y + vy * 2.8) && open(x - vx * 2.8, y - vy * 2.8)) prop("boat", x, y, 0, Math.atan2(-vx, vy), [0xb8bcc0, 0x2f5f86, 0x5b6a4a][R() * 3 | 0]); }
    // trash day is every day. some cans are in the street, one's always on its side
    if (b.drive && R() < 0.72) for (let i = 0, n = R() < 0.3 ? 2 : 1, st = R() < 0.4 && !nr.s.r.nice; i < n; i++) { const t = st ? nr.s.r.w / 2 - 0.5 : nr.s.r.w / 2 + walkW(nr.s.r) + 0.9, q = (b.drive.x - s.ax) * ux + (b.drive.y - s.ay) * uy + 2.2 + i * 0.95, x = s.ax + ux * q + vx * t, y = s.ay + uy * q + vy * t; if (buildingAt(x, y) || (st ? nearSegOther(x, y, nr.s.r) : !clearOfRoads(x, y, 0.1))) continue; prop("trash", x, y, st ? 0.1 : 0, ang + (R() - 0.5) * 0.9, R() < 0.6 ? 0x23452f : 0x27364f); if (R() < 0.1) Object.assign(c.props[c.props.length - 1], { px: 1.5, z: (st ? 0.1 : 0) + 0.38 }); }
    if (R() < 0.13 && !nr.s.r.nice) { const t = nr.s.r.w / 2 + walkW(nr.s.r) + 1 + R() * 3, q = (b.cx - s.ax) * ux + (b.cy - s.ay) * uy + (R() - 0.5) * 12, x = s.ax + ux * q + vx * t, y = s.ay + uy * q + vy * t; if (!buildingAt(x, y) && clearOfRoads(x, y, 0.2)) prop("oldtire", x, y, 0, R() * 7, 0xffffff); }
  }

  // osm leaves a lot of downtown blank. in real life it's parking, so any open patch of pavement gets stalls
  function pave(c) {
    const real = PHOTO.has((c.i + 0.5) * CH, (c.j + 0.5) * CH);
    const R = rng(c.i * 991 + c.j * 4817 + 3), first = !c.auto; if (first) c.auto = [];
    const taken = [];
    for (let gx = 0; gx < 25; gx++) for (let gy = 0; gy < 25; gy++) {
      const x = (c.i + (gx + 0.5) / 25) * CH, y = (c.j + (gy + 0.5) / 25) * CH; if (urbanAt(x, y) < 0.5 ) continue;
      const nr = nearestRoad(x, y, 60, false, 6); if (!nr || nr.s.az > 0.2) continue;
      const a = Math.atan2(nr.s.by - nr.s.ay, nr.s.bx - nr.s.ax), ca = Math.cos(a), sa = Math.sin(a), P = (u, v) => [x + u * ca - v * sa, y + u * sa + v * ca], hw = 9, hl = 8; let ok = !taken.some(t => Math.hypot(t[0] - x, t[1] - y) < 19);
      for (let u = -1; u <= 1 && ok; u += 0.5) for (let v = -1; v <= 1 && ok; v++) { const [qx, qy] = P(u * (hw + 0.5), v * (hl + 0.5)); if (buildingAt(qx, qy) || !clearOfRoads(qx, qy, 0.4) || urbanAt(qx, qy) < 0.4) ok = false; }
      for (let u = -1; u <= 1 && ok; u += 0.25) for (let v = -1; v <= 1 && ok; v += 0.25) if (inWater(...P(u * (hw + 2), v * (hl + 2)))) ok = false;      // all of it on dry land, not just the middle. that's how cars ended up parked in the river
      if (!ok || query(x, y, x, y, "areas").some(q => (q.own || q.k === "clear" || q.k === "park" || q.k === "lot" || q.k === "pitch" || q.k === "cem") && inPoly(x, y, q.p))) continue;
      taken.push([x, y]); const V = (u, v) => { const [qx, qy] = P(u, v); return [qx, Y.lot, qy, (u + hw) / 6, -(v + hl) / 16]; }, t = 0.86 + R() * 0.3;
      if (real) { if (R() > 0.92) continue; for (let k = 0; k <= 6; k++) for (const v of [2.4, 8.4]) bucket("paint").quad(...[[-0.05, -2.4], [0.05, -2.4], [0.05, 2.4], [-0.05, 2.4]].map(q => { const p = V(-hw + k * 3 + q[0], -hl + v + q[1]); p[1] = Y.paint - 0.06; return p; }), UP, [0.55, 0.55, 0.52]); for (let k = 0; k < 6; k++) for (const v of [2.4, 8.4]) if (R() < 0.7) { const [qx, qy] = P(-hw + 1.5 + k * 3 + (R() - 0.5) * 0.7, -hl + v + (R() - 0.5)); line2(qx, qy, a, 1 + R(), 1.4 + R() * 1.4, [0.25 + R() * 0.45, 0, 0], "stain", Y.paint - 0.07); } }
      else bucket("lot").quad(V(-hw, -hl), V(hw, -hl), V(hw, hl), V(-hw, hl), UP, [t, t, t * 0.98]);
      if (first) { c.auto.push([x, y]); if (real && R() < 0.4) (c.lotLamps0 = c.lotLamps0 || []).push([...P(-hw - 0.4, -hl + 5.4), a]); (c.autoSpots = c.autoSpots || []); for (let k = 0; k < 6; k++) for (const [o, an] of [[2.4, 0], [8.4, Math.PI]]) if (R() < 0.42) { const [qx, qy] = P(-hw + 1.5 + k * 3, -hl + o); c.autoSpots.push({ x: qx, y: qy, a: a + an }); } }
    }
  }


  // ---------------------------------------------------------------- the small stuff
  // flat pictures on the ground: manholes, leaves, weeds along the curb, somebody's cup. a few hundred a block, one draw
  const K = { hole: 0, grate: 1, leaves: 2, trash: 3, box: 4, weeds: 5, weedline: 6, patch: 7, tires: 8, spill: 9, arrow: 10, turn: 11, roofpatch: 12, drain: 13, wash: 14, marks: 15 };
  const flatDec = dec; function dec(x, y, a, w, l, k, col = WHITE, h = Y.paint + 0.006) { const c = Math.cos(a), s = Math.sin(a), u0 = k % 4 / 4 + 0.004, v0 = 1 - ((k >> 2) + 1) / 4 + 0.004, e = 0.242, P = (u, v, tu, tv) => [x + u * c - v * s, h, y + u * s + v * c, u0 + tu * e, v0 + tv * e]; bucket("decal").quad(P(-w / 2, -l / 2, 0, 1), P(w / 2, -l / 2, 1, 1), P(w / 2, l / 2, 1, 0), P(-w / 2, l / 2, 0, 0), UP, col); }
  function litter(c) {
    const R = rng(c.i * 3571 + c.j * 677 + 9), LEAF = [[1, 1, 1], [1.15, 1, 0.8], [0.8, 0.72, 0.66]], lf = () => LEAF[R() * 3 | 0], free = (x, y) => !buildingAt(x, y);
    for (const s of c.segs) { const r = s.r; if (r.c > 6 || (r.z && (s.az > 0.3 || s.bz > 0.3)) || s.r.c <= 1 || r.nice) continue; prepRoad(r); const L = Math.hypot(s.bx - s.ax, s.by - s.ay), ux = (s.bx - s.ax) / L, uy = (s.by - s.ay) / L, a = Math.atan2(uy, ux), d0 = r._d[s.i], hw = r.w / 2, ww = walkW(r), H = Y.paint + 0.004, tall = curbed(r) && flatSeg(s);
      const dec = (x, y, a, w, l, k, col, h) => { const f = tall ? kerbAt(x, y) : 0; if (!f || f === 1) flatDec(x, y, a, w, l, k, col, f ? walkY(1) + 0.006 : h); };      // up on the walk or down in the street, never halfway
      const each = (step, ph, f) => { for (let k = Math.ceil((d0 - ph) / step); k * step + ph < d0 + L; k++) { const t = k * step + ph - d0; if (t < 0) continue; const o = off => [s.ax + ux * t - uy * off, s.ay + uy * t + ux * off]; f(o, k); } }, ok = q => !nearSegOther(q[0], q[1], r);
      each(47, 13, (o, k) => { const q = o(hw * 0.5 * (k & 1 ? 1 : -1)); if (R() < 0.75 && ok(q)) dec(...q, R() * 7, 0.95, 0.95, K.hole, WHITE, H); });
      if (!r.back) each(58, 31, (o, k) => { for (const e of [-1, 1]) { const q = o(e * (hw - 0.38)); if (ok(q)) dec(...q, a, 1.25, 0.72, K.grate, WHITE, H); } });
      each(4.6, 1, o => { for (const e of [-1, 1]) { if (R() < 0.3) { const q = o(e * (hw + (R() < 0.45 ? (tall ? -0.6 : -0.12) : tall ? 1 : 0.42))); if (ok(q)) dec(...q, a + (R() - 0.5) * 0.04, 3 + R() * 3, 0.7 + R() * 0.7, R() < 0.55 ? K.weedline : K.wash, R() < 0.5 ? WHITE : [0.9, 0.82, 0.6], H); } if (ww && R() < 0.26) { const q = o(e * (hw + ww + (tall ? -0.75 : 0.05))); if (ok(q) && free(...q)) dec(...q, a, 4 + R() * 2, 0.8 + R() * 0.9, K.weedline, WHITE, H); }
        if (R() < 0.16) { const q = o(e * (hw - 0.3 - R() * 0.5)); if (ok(q)) dec(...q, R() * 7, 1.2 + R() * 1.8, 0.9 + R(), K.leaves, lf(), H); } if (R() < 0.05) { const off = R() * (ww + 1) - 0.4, q = o(e * (hw + off)); if (!tall || off > 0.9 && off < ww - 0.7) dec(...q, R() * 7, 1.6, 1.6, K.trash, WHITE, H); } } });
      each(71, 40, (o, k) => { if (R() < 0.12) { const q = o((R() - 0.5) * hw); if (ok(q)) dec(...q, a + (R() < 0.5 ? 0 : Math.PI) - Math.PI / 2, 4 + R() * 4, 7 + R() * 5, K.tires, WHITE, H); } if (R() < 0.18 && ww && !tall) { const q = o(hw + 1); dec(...q, a, 2.6, 2.6, K.marks, WHITE, H); } if (R() < 0.2) { const q = o((R() - 0.5) * hw); if (ok(q)) dec(...q, a, 1.6 + R() * 3, 1.2 + R() * 1.6, K.patch, WHITE, H - 0.002); } });
    }
    // leaves under the trees they fell off of
    if (PHOTO.on && !window.ROAM?.woods(c)) for (const [kind, x, y, h] of PHOTO.trees(c.i, c.j, CH)) { if (!clearOfRoads(x, y, 0.1) || !free(x, y)) continue; const q = kind === "pine" ? 1.6 : h * 0.5, n = kind === "pine" ? 1 : 3; for (let i = 0; i < n; i++) { const a = R() * 7, d = R() * q * 0.6; dec(x + Math.cos(a) * d, y + Math.sin(a) * d, R() * 7, q * (0.9 + R() * 0.5), q * (0.8 + R() * 0.5), K.leaves, kind === "pine" ? [1.1, 0.72, 0.5] : lf(), Y.lot - 0.02 + i * 0.002); } }
    // weeds and dirt against the walls, trash behind the stores, tar and drains on the flat roofs
    for (const b of c.blds) { const p = b.p, n = p.length / 2, st = b.t || 0;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = p[2 * j] - p[2 * i], dy = p[2 * j + 1] - p[2 * i + 1], l = Math.hypot(dx, dy), a = Math.atan2(dy, dx); for (let t = 1.5; t < l - 1; t += 2.6 + R() * 3) { const x = p[2 * i] + dx / l * t + dy / l * 0.35, y = p[2 * i + 1] + dy / l * t - dx / l * 0.35; if (R() < (st === 2 ? 0.15 : 0.5) && free(x, y)) dec(x, y, a, 2.4 + R() * 2.4, 1 + R() * 0.9, R() < 0.7 ? K.weedline : K.wash, WHITE, 0.147); if (st && R() < 0.07) { const e = 1.2 + R() * 2, X = p[2 * i] + dx / l * t + dy / l * e, Z = p[2 * i + 1] + dy / l * t - dx / l * e; if (free(X, Z) && clearOfRoads(X, Z, 0.5)) dec(X, Z, R() * 7, 1.7, 1.7, R() < 0.6 ? K.trash : R() < 0.5 ? K.box : K.spill, WHITE, 0.148); } } }
      if (b.flatY) FOUR.roof(b, bucket);
      if (b.flatY) { const A = Math.abs(polyArea(p)), ang = Math.atan2(p[3] - p[1], p[2] - p[0]); for (let k = 0, m = Math.min(26, A / 55); k < m; k++) { const x = lerp(b.bb[0], b.bb[2], R()), y = lerp(b.bb[1], b.bb[3], R()), z = R(), w = 1.5 + R() * 5, l = 1 + R() * 3.5; if (![[-w, -l], [w, -l], [w, l], [-w, l]].every(q => inPoly(x + q[0] * 0.7, y + q[1] * 0.7, p))) continue; dec(x, y, ang, z < 0.4 ? w : 3.6, z < 0.4 ? l : 3.6, z < 0.4 ? K.roofpatch : z < 0.75 ? K.drain : K.spill, WHITE, b.flatY + 0.03); } } }
    for (const [x, y] of c.auto || []) for (let k = 0; k < 5; k++) { const X = x + (R() - 0.5) * 24, Z = y + (R() - 0.5) * 24, t = R(); if (!free(X, Z) || !clearOfRoads(X, Z, 0.5)) continue; const g = 1 + R() * 2; const tw_ = t >= 0.8; dec(X, Z, R() * 7, tw_ ? 2.4 + R() * 2.6 : g, tw_ ? 2 + R() * 2.4 : g, t < 0.3 ? K.leaves : t < 0.5 ? K.trash : t < 0.7 ? K.weeds : t < 0.8 || R() < 0.45 ? K.patch : K.tires, WHITE, 0.136); }
  }
  // the yellow plastic posts that are supposed to keep people from cutting across. they run back from the corners down the middle of the wide roads.
  // with a turn lane they go between it and the cars coming at you. somebody already got to a few of them
  const STICK = { most: 18, gap: 2.6, back: 5 };      // how many in a row, how far apart, how far from the corner
  // where they go on one road: [how far along, which way the corner is]
  function stickRow(r) {
    if (r._st) return r._st; prepRoad(r); const out = r._st = [], end = r._d[r._d.length - 1], { most, gap, back } = STICK, cuts = r._x.map(q => [q[0], q[1]]).sort((p, q) => p[0] - q[0]); let u = 0, open = false;      // open: there's a corner behind this stretch, not just the end of the line
    for (const [x0, x1] of [...cuts, [end, end]]) {
      const n = Math.floor((x0 - u - back * 2) / gap) + 1, last = x0 >= end - 0.01;
      if (n >= 4) { const a = last ? 0 : Math.min(most, n), b = open ? Math.min(most, n - a - 2) : 0; for (let i = 0; i < a; i++) out.push([x0 - back - i * gap, -1]); for (let i = 0; i < b; i++) out.push([u + back + i * gap, 1]); }
      u = Math.max(u, x1); open = true;
    }
    return out;
  }
  function sticks(c) {
    for (const s of c.segs) {
      const r = s.r; if (r.o || r.nice || r.c < 2 || r.c > 4 || r.w < 13 || !flatSeg(s)) continue; const row = stickRow(r), i = s.i, p = r.p, o = r._o, d0 = r._d[i], d1 = r._d[i + 1], a = Math.atan2(s.by - s.ay, s.bx - s.ax);
      for (const [d, dir] of row) {
        if (d < d0 || d >= d1) continue; const t = (d - d0) / (d1 - d0), off = r.five ? dir * r.w / 10 : 0, side = (e, j) => p[2 * (i + e) + j] + o[2 * (i + e) + j] * off, x = lerp(side(0, 0), side(1, 0), t), y = lerp(side(0, 1), side(1, 1), t), k = k3(x * 3.7, y * 5.3) % 100; if (k < 9 || nearSegOther(x, y, r) || DRAG.bare(x, y)) continue;
        const z = Y.road + LIFT(r), q = { k: "stick", x, y, z, low: z, a, col: [0xffd400, 0xf7c80a, 0xd9a816][k % 3], hit: 0 }; c.props.push(q);
        if (k < 22) Object.assign(q, { hit: 1, fa: a + Math.PI / 2 * (k & 1 ? 1 : -1) + (k - 15) * 0.09, th: 1.5, sq: 1, up: 0.05, hop: 0 }); else if (k < 40) q.pr = (k - 31) * 0.02;      // flat, or leaning
      }
    }
  }
  // the junk that stands up
  function clutter(c, prop) {
    const R = rng(c.i * 911 + c.j * 3307 + 4), open = (x, y, r = 0.6) => !COLON.busy(x, y) && !CROCKPOT.bare({ x, y }) && !buildingAt(x, y) && !buildingAt(x + r, y) && !buildingAt(x - r, y) && !buildingAt(x, y + r) && !buildingAt(x, y - r) && clearOfRoads(x, y, 0.4) && !inWater(x, y) && !c.props.some(q => Math.abs(q.x - x) < 1.6 && Math.abs(q.y - y) < 1.6) && !(c.lotSpots || []).some(q => Math.abs(q.x - x) < 2.8 && Math.abs(q.y - y) < 2.8) && !(c.autoSpots || []).some(q => Math.abs(q.x - x) < 2.8 && Math.abs(q.y - y) < 2.8);
    for (const b of c.blds) { const p = b.p, n = p.length / 2, st = b.t || 0, A = Math.abs(polyArea(p)), ang = Math.atan2(p[3] - p[1], p[2] - p[0]); if (Math.hypot(b.cx - YARD.AT.x, b.cy - YARD.AT.y) < 48 || INK.shop(b.lm) || b.lm === "parked freight" || b.lm === ISH.NAME || b.lm === YOUREX.NAME || b.lm === PIPEYARD.LM || b.lm === POOL.NAME || SPORTS.LMS.has(b.lm) || HOSPITAL.LMS.has(b.lm) || QUEEN.LMS.has(b.lm) || REUP.LMS.has(b.lm) || LUMBER.LMS.has(b.lm) || b.lm === "boomont jelly rooms") continue;
      if (b.flatY) { const ins = (x, y, r) => inPoly(x - r, y - r, p) && inPoly(x + r, y - r, p) && inPoly(x + r, y + r, p) && inPoly(x - r, y + r, p), used = []; for (let k = 0, m = Math.min(16, 1 + A / 95); k < m; k++) { const x = lerp(b.bb[0], b.bb[2], R()), y = lerp(b.bb[1], b.bb[3], R()), t = R(); if (!ins(x, y, 2) || used.some(q => Math.hypot(q[0] - x, q[1] - y) < 4)) continue; used.push([x, y]); prop(t < 0.42 ? "roofac" : t < 0.78 ? "roofvent" : t < 0.9 ? "roofhatch" : "satdish", x, y, b.flatY, ang + (R() < 0.5 ? 0 : Math.PI / 2), [0xc9c8c0, 0xb4b3aa, 0xa7a08e][R() * 3 | 0]); } }
      const wall = (e, t, off) => { const j = (e + 1) % n, dx = p[2 * j] - p[2 * e], dy = p[2 * j + 1] - p[2 * e + 1], l = Math.hypot(dx, dy) || 1; return [p[2 * e] + dx * t + dy / l * off, p[2 * e + 1] + dy * t - dx / l * off, Math.atan2(dy, dx), l]; };
      const put = (k, off, col, r = 0.6) => { for (let i = 0; i < 4; i++) { const [x, y, a, l] = wall(R() * n | 0, 0.15 + R() * 0.7, off); if (l < 3 || !open(x, y, r * 0.7)) continue; prop(k, x, y, 0, a, col); return; } };
      if (st === 1 || st === 6 || st === 3) { if (R() < 0.45) put("pallet", 1.3, 0xffffff, 0.8); if (R() < 0.25) put("tires", 1.2, 0xffffff, 0.8); if (R() < 0.4) put("xfmr", 2, 0x3f5a45, 1); if (R() < 0.3) put("propane", 1.6, 0xffffff, 1); if (st === 1 && R() < 0.35) for (let i = 0; i < 3; i++) put("umbrella", 2.6, [0x9c2b22, 0x23507a, 0x2f6a45][hash(b) % 3], 1.4); if (st === 1 && R() < 0.5) for (let i = 0; i < 2; i++) put("planter", 0.9, [0x4f6b34, 0x8a4a55][R() * 2 | 0]); }
      if (st === 2 || st === 4 || st === 5) { for (let i = 0; i < 4; i++) put("planter", 1, 0x4f6b34); if (R() < 0.7) put("xfmr", 2.4, 0x3f5a45, 1); if (R() < 0.6) put("table", 4, 0xffffff, 1.2); }
      if (st === 0 && A > 60 && b.lm !== "methica") { if (R() < 0.3) put("logs", 1.1, 0xffffff, 0.8); if (R() < 0.22) put("toys", 3, [0x3f8fc0, 0xc0588a, 0x58a060][R() * 3 | 0], 1.2); if (R() < 0.16) put("swing", 4.4, [0x2f5f9a, 0x8a2f28][R() * 2 | 0], 1.8); if (R() < 0.25) put("table", 3.4, 0xffffff, 1.2); if (R() < 0.12) put("tires", 1.2, 0xffffff, 0.8); if (R() < 0.2) put("planter", 0.9, 0x5a7a3a); if (R() < 0.35 && !b.flatY) { const x = lerp(b.cx, p[0], 0.45), y = lerp(b.cy, p[1], 0.45); prop("satdish", x, y, b.h + 0.9, R() * 7, 0xffffff); } }
    }
    for (const s of c.segs) { const r = s.r; if (r.c > 6 || r.c <= 1 || r.nice || (r.z && (s.az > 0.3 || s.bz > 0.3))) continue; const L = Math.hypot(s.bx - s.ax, s.by - s.ay); if (L < 14) continue; const ux = (s.bx - s.ax) / L, uy = (s.by - s.ay) / L, a = Math.atan2(uy, ux), k = k3(s.ax, s.by), o = r.w / 2 + 0.8, at = (t, off) => [s.ax + ux * L * t - uy * off, s.ay + uy * L * t + ux * off];
      if (k % 5 === 0) { const [x, y] = at(0.3, o); if (!nearSegOther(x, y, r) && !buildingAt(x, y) && !HYDRANT.by(x, y)) prop("roadsign", x, y, 0, a - Math.PI / 2, 0xffffff); }
      if (k % 67 === 0 && L > 30) for (let i = 0; i < 9; i++) { const [x, y] = at(0.25 + i * 0.055, r.w / 2 - 0.35 - Math.min(1, i / 3) * 0.6); if (!nearSegOther(x, y, r)) prop(i % 4 === 0 ? "barrel" : "cone", x, y, 0, R(), 0xd9541a); }      // somebody's always digging something up
    }
  }

  // ---------------------------------------------------------------- building and dropping blocks
  const WETS = new Set(["siding", "clad", "brick", "stucco", "awning", "block", "office", "corrugated", "stone", "apartment", "sign", "sign2", "bookem", "dudds", "lockedup", "brutus", "eleventh", "awful", "bumholds", "tornado", "lettering", "flicks", "badisons", "buttskin", "trucks", "inked", "beard", "flags", "range", "kit", "kit2", "kit3", "blade"]);      // what shows up in a wet street
  const SHADOW = new Set(["shingle", "gravel", "metal", "siding", "clad", "brick", "stucco", "awning", "block", "office", "corrugated", "stone", "apartment", "sign", "concrete", "tarp", "kit", "blade", "concreteUp", "bookemd"]);
  function* flush(list) {
    for (const k in out) {
      yield; const m = k.split("@")[0];      // sign@lumberton is a sign
      const mesh = new THREE.Mesh(out[k].geometry(), mats[k]); mesh.name = k; mesh.matrixAutoUpdate = false; mesh.castShadow = SHADOW.has(m); mesh.receiveShadow = true;
      mesh.renderOrder = m.startsWith("paint") ? 2 : m === "decal" ? 3 : m === "stain" ? 1 : m === "bladeTop" ? 6 : 0; if (SHADOW.has(m)) mesh.layers.enable(1); if (WETS.has(m)) mesh.layers.enable(4); if (GRASS.HARD(m.replace("Up", ""))) mesh.layers.enable(2); else if (GRASS.SOFT(m)) mesh.layers.enable(3); if (FLOOD.SEEN(m)) mesh.layers.enable(5); scene.add(mesh); if (list) list.push(mesh);
    }
    if (aoK.length) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(aoP, 3)); g.setAttribute("k", new THREE.Float32BufferAttribute(aoK, 1)); const mesh = new THREE.Mesh(g, mats.ao); mesh.matrixAutoUpdate = false; mesh.renderOrder = 1; scene.add(mesh); if (list) list.push(mesh); }
    out = {}; aoP = []; aoK = [];
  }
  // done in small bites so a new block doesn't hitch the game. it stops at every yield if the frame's time is up
  function* buildChunk(c) {
    cur = c; (c.floors || []).forEach(dropFloor); c.floors = []; c.solids = []; c.things = []; c.notes = [[], [], [], []]; c.broke = c.broke || new Set(); let k0 = 0; for (const s of c.segs) { segGeom(s); if (++k0 % 12 === 0) yield; }
    yield;
    for (const [r, k] of c.ends) {
      const { x, z, h, ww, q, wide, rad, gx, gz, drawn } = roundEnd(r, k), lift = LIFT(r);
      const e_ = k ? k - 1 : 1, ex = r.p[2 * e_] - x, ez = r.p[2 * e_ + 1] - z, el = Math.hypot(ex, ez) || 1;
      if (h < 0.05 || !q || q.n < 2) { if (ww) disc(x, z, rad + ww, h, Y.walk, "concrete", WHITE, gx, gz); disc(x, z, rad + 0.26, h, Y.curb, "concrete", ww ? [1.25, 1.24, 1.2] : [0.72, 0.7, 0.66], gx, gz); }
      if (h > BANK && r.c <= 7) belly(x, z, rad, h, gx, gz);
      if (!drawn) continue;
      { const mat = r.c === 8 || r.dirt ? "dirt" : "asphalt", [w, t] = tw[mat], ux = ex / el, uz = ez / el, rim = Array.from({ length: 20 }, (_, i) => { const a = Math.cos(i / 20 * TAU) * rad, c = Math.sin(i / 20 * TAU) * rad; return [x + a, Y.road + lift - 0.0012 + h + a * gx + c * gz, z + c, (x + a) / w, -(z + c) / t, c * ux - a * uz, a * ux + c * uz, 1000 + rad, made(r)]; });
        lay(r, null, k, [rim], mat, r.k ? toned(r.k, mat, r.c === 8 ? 1 : 0.8) : r.c <= 1 ? [1.28, 1.26, 1.22] : r.c === 7 ? [1.1, 1.08, 1.04] : WHITE); }
      if (wide && !r.nice) for (let i = 0; i < 22; i++) { const a0 = i / 22 * TAU, a1 = (i + 0.98) / 22 * TAU, m = (a0 + a1) / 2, k = k3(x + i, z), hy = k % 11 === 0 ? 0.03 : 0.1; if (Math.cos(m) * ex / el + Math.sin(m) * ez / el > Math.cos(Math.asin(Math.min(1, (r.w / 2 + 0.3) / rad)) + 0.14) || k % 23 === 0) continue; const V = (t, q, y) => [x + Math.cos(t) * q, y, z + Math.sin(t) * q, t * rad / 3, 0.1 + (q - rad) * 0.3], y0 = Y.road + lift, n = [-Math.cos(m), 0.3, -Math.sin(m)], b = bucket("concrete"), D = TAN.map(v => v * 0.62); b.quad(V(a0, rad, y0 - 0.02), V(a1, rad, y0 - 0.02), V(a1, rad + 0.05, y0 + hy), V(a0, rad + 0.05, y0 + hy), n, D); b.quad(V(a0, rad + 0.05, y0 + hy), V(a1, rad + 0.05, y0 + hy), V(a1, rad + 0.25, y0 + hy), V(a0, rad + 0.25, y0 + hy), UP, TAN); b.quad(V(a0, rad + 0.25, y0 + hy), V(a1, rad + 0.25, y0 + hy), V(a1, rad + 0.25, 0.02), V(a0, rad + 0.25, 0.02), [-n[0], 0, -n[2]], D); }
    }
    for (const b of c.blds) { yield; building(b); }
    yield; streets.blades(c); for (const s of c.signs) sign(s); for (const q of c.posts) poleSign(q);
    BOOTH.raise(c, { loose, box, bucket }); PURSE.raise(c, { loose, box }); COLON.raise(c, { loose, box, bucket });      // anything loose() has to go up in here, every time the block does. in scatter it'd be too late, and it'd turn up in some other block
    HOOPS.raise(c, { loose, box, bucket }); CROWBAR.raise(c, { loose, box, bucket }); CRAWDAD.raise(c, { loose, box, bucket }); PLAZA.raise(c, { loose, box, bucket }); HYDRANT.raise(c, { loose, bucket }); DIP.raise(c, { bucket, box, solid, tw }); RANGE.raise(c, { loose, box, bucket }); SHACK.raise(c, { loose, box, bucket, solid }); TORNADO.raise(c, { loose, box, bucket, solid }); CROCKPOT.raise(c, { loose, box, bucket, solid }); DRAG.raise(c, { loose, box, bucket }); FRAUD.raise(c, { loose, box, bucket, solid }); BUTCH.raise(c, { loose, box, bucket, solid }); FLICKS.raise(c, { loose, box, bucket }); BADISONS.raise(c, { loose, box, bucket, solid }); BUTTSKIN.raise(c, { loose, box, bucket }); ISH.raise(c, { loose, box, bucket }); YOUREX.raise(c, { loose, box, bucket }); POOL.raise(c, { loose, box, bucket }); BADMONTH.raise(c, { loose, box, bucket, solid }); BIGSIGN.raise(c, { loose, box, bucket }); UNHINGED.raise(c, { loose, box, bucket }); PIPEYARD.raise(c, { loose, box, bucket }); SHOWROOM.raise(c, { loose, box, bucket }); SPORTS.raise(c, { loose, box, bucket, solid }); HOSPITAL.raise(c, { loose, box, bucket }); QUEEN.raise(c, { loose, box, bucket }); REUP.raise(c, { loose, box, bucket, solid }); LUMBER.raise(c, { loose, box, bucket }); TRUCKS.raise(c, { loose, box, bucket }); CALDER.raise(c, { loose, box, bucket }); BEARD.raise(c, { loose, box, bucket }); FLAGS.raise(c, { loose, box, bucket, named }); LOCALART.raise(c, { loose, box }); TALL.raise(c, { loose, box, bucket, solid }); TRAINS.raise(c, { bucket, solid, tw }); window.BORDER?.raise(c, { loose, box, bucket }); window.LOITER?.raise(c, { loose, box, bucket }); window.PLUG?.raise(c, { loose, box, bucket });
    BRAWL.raise(c, { loose, box, bucket }); REFINERY.walls(c, solid); cur = null; yield; pave(c); yield; yield* lots(c); yield; litter(c); WORKS.pave(c, CH, r => Y.road + LIFT(r), (q, col) => { const [w, h] = tw.dirt; bucket("dirt").quad(...q.map(([x, y, z]) => [x, y, z, x / w, -z / h]), UP, col); }); yield;
    c.meshes = []; yield* flush(c.meshes); c.fine = c.meshes.find(m => m.name === "kit2"); c.notes = c.notes.map(l => Float32Array.from(l)); c.close = []; lastSweep = 0; wires(c);
    if (!c.grown) { yield; yield* scatter(c); if (c.blades) c.trees = c.trees.filter(t => t.k === "bush" || !c.blades.some(q => Math.hypot(q.x - t.x, q.y - t.y) < 5)); c.grown = true; }
    c.built = true; up.add(c); BUMP.index(c);
  }
  function dropChunk(c) { BUMP.clear(c); c.floors.forEach(dropFloor); c.floors = []; c.wire = null; for (const m of c.meshes) { scene.remove(m); m.geometry.dispose(); } for (const m of c.close) if (m) { scene.remove(m); m.geometry.dispose(); } if (fancy && fancy.c === c) fancy = null; c.meshes = c.fine = c.close = c.notes = null; c.built = c.sent = false; up.delete(c); }

  let version = 0, lastSweep = 0, job = null;        // job is the block that's half built
  const up = new Set();                          // the blocks that are standing. going through all of them would get slower with every town
  // how far off a block gets before it's thrown away. far enough past what you can see that turning around doesn't build it all over again.
  // never under 800, so going from straight down to behind the car has most of it ready
  const keep = radius => radius < 0 ? radius + 700 : Math.max(radius + FIT.keep, 450 + FIT.keep);
  // the close up stuff (the notes in builds.js), a quarter of a block at a time: [how far it's drawn, how far its shadows go] for every graphics level. how high up you
  // are counts too, so it's gone from way up top. it goes up a little per frame, closest first, and comes down when you leave
  const NEAR = [[140, 45], [100, 30], [70, 0], [45, 0], [0, 0]]; let level = 1, fancy = null, todo = [];
  const quarter = b => (b.cx % CH + CH) % CH > CH / 2 ? ((b.cy % CH + CH) % CH > CH / 2 ? 3 : 1) : (b.cy % CH + CH) % CH > CH / 2 ? 2 : 0;
  function near3(x, y) {
    const [far, sh] = NEAR[level], high_ = Math.max(0, U.uCam.value.y - 12), H = CH / 2; todo = [];
    for (const c of up) { let least = 1e9; for (let q = 0; q < 4; q++) { const x0 = c.i * CH + q % 2 * H, y0 = c.j * CH + (q >> 1) * H, d = Math.hypot(Math.max(x0 - x, x - x0 - H, 0), Math.max(y0 - y, y - y0 - H, 0), high_), m = c.close[q]; least = Math.min(least, d);
      if (!m) { if (c.notes[q].length && d < far + 25) todo.push([d, c, q]); } else if (d > far + 60) { scene.remove(m); m.geometry.dispose(); c.close[q] = null; } else { m.visible = d < far; m.castShadow = d < sh; } } if (c.fine) c.fine.castShadow = least < Math.max(sh, 40); for (const m of c.meshes) if (m.name === "kit" || m.name === "concrete") m.castShadow = level < 4 || m.name === "concrete" && c.meshes.some(q => q.name === "concreteUp"); }      // on the lowest level a dot of shadow is 37 cm, so trim and curbs don't leave one you'd see, and they're over a third of the shapes in there. a block with a bridge keeps its concrete
    todo.sort((a, b) => a[0] - b[0]);
  }
  function dress(late) {
    while (fancy || todo.length) { if (!fancy) { const [d, c, q] = todo.shift(); if (!c.built || c.close[q]) continue; const b = new Bucket(); fancy = { d, c, q, b, go: shapes.grow(c.notes[q], b) }; }
      while (!fancy.go.next().done) if (late()) return; const { d, c, q, b } = fancy, m = new THREE.Mesh(b.geometry(), mats.kit3); m.name = "kit3"; m.matrixAutoUpdate = false; m.receiveShadow = true; m.renderOrder = 0; m.layers.enable(1); m.layers.enable(4); m.visible = d < NEAR[level][0]; m.castShadow = d < NEAR[level][1]; scene.add(m); c.close[q] = m; fancy = null; if (late()) return; }
  }
  // someplace you're about to be, a list of [x, y, how far around]. it gets built whenever there's nothing closer to do, and it doesn't get thrown away. roam.js sets it
  let ahead = null;
  const around = (x, y, r) => { const l = []; for (let i = Math.floor((x - r) / CH); i <= Math.floor((x + r) / CH); i++) for (let j = Math.floor((y - r) / CH); j <= Math.floor((y + r) / CH); j++) l.push(chunks.get(i + "," + j) || chunkAt(i * CH + 1, j * CH + 1)); return l; };
  // swap out what's growing in a block that's already up
  function replant(c, trees) { c.trees = trees; if (c.built) BUMP.index(c); version++; }
  // build what's near (closest first). returns true if anything changed
  function stream(x, y, radius, budget) {
    const i0 = Math.floor((x - radius) / CH), i1 = Math.floor((x + radius) / CH), j0 = Math.floor((y - radius) / CH), j1 = Math.floor((y + radius) / CH), want = [];
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const c = chunks.get(i + "," + j) || chunkAt(i * CH + 1, j * CH + 1); if (c.built) continue;
      const d = Math.hypot((i + 0.5) * CH - x, (j + 0.5) * CH - y); if (d < radius + CH * 0.6) want.push([d, c]);
    }
    if (ahead) for (const a of ahead) for (const c of around(...a)) if (!c.built) want.push([1e4, c]);
    want.sort((a, b) => a[0] - b[0]); if (lastSweep % 10 === 0) for (const c of up) if (c.fine) { const d = Math.hypot((c.i + 0.5) * CH - x, (c.j + 0.5) * CH - y); c.fine.visible = d < 230; if (d > 330 && c.sent) { c.fine.geometry.dispose(); c.sent = false; } else if (d < 230) c.sent = true; } if (lastSweep % 10 === 0) near3(x, y);      // the sills and rails are hidden from far off, so the graphics chip gets that memory back too. three.js sends them again when you come back
    const t0 = performance.now(); let n = 0;
    const late = () => performance.now() - t0 > budget;
    for (let i = -1; i < want.length; i++) { if (i >= 0) { if (want[i][1].built) continue; if (waitUp || late()) break; job = buildChunk(want[i][1]); } else if (!job) continue; while (job) { if (job.next().done) { job = null; n++; version++; } else if (late()) break; } if (job) break; }
    if (!job) { if (n) near3(x, y); dress(late); }
    if (++lastSweep > 120) { lastSweep = 0; for (const c of up) if (Math.hypot((c.i + 0.5) * CH - x, (c.j + 0.5) * CH - y) > keep(radius) && !(ahead && ahead.some(a => around(...a).includes(c)))) { dropChunk(c); version++; } }
    return want.length - n;
  }
  function near(x, y, radius, any) {
    const l = []; for (let i = Math.floor((x - radius) / CH); i <= Math.floor((x + radius) / CH); i++) for (let j = Math.floor((y - radius) / CH); j <= Math.floor((y + radius) / CH); j++) { const c = chunks.get(i + "," + j); if (c && (any || c.grown)) l.push(c); }
    return l;
  }

  const AREA = { park: ["lawn", [0.92, 1.12, 0.82]], pitch: ["lawn", [0.95, 1.3, 0.8]], cem: ["lawn", [0.98, 1.02, 0.86]], wood: ["lawn", [0.52, 0.6, 0.44]], farm: ["dirt", [1.05, 1, 0.8]], ind: ["dirt", [0.8, 0.79, 0.76]], lot: ["lot", WHITE], gravel: ["dirt", [0.98, 1.12, 1.24]], turf: ["lawn", [0.72, 0.92, 0.5]], plant: ["concrete", [0.6, 0.57, 0.52]], pad: ["concrete", [0.74, 0.72, 0.7]], yard: ["dirt", [0.62, 0.68, 0.74]] };
  function init(sc, rd) {
    scene = sc; renderer = rd; makeMaterials(); makeUrban();
    const B = MAP.bounds, g = new THREE.PlaneGeometry(B[2] - B[0] + 5000, B[3] - B[1] + 5000, 110, 110).rotateX(-Math.PI / 2), uv = g.attributes.uv, gp = g.attributes.position;
    const X = gp.getX(gp.count - 1), Z = gp.getZ(gp.count - 1), OUT = 40000; for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i); if (Math.abs(x) > X - 1) gp.setX(i, x + Math.sign(x) * OUT); if (Math.abs(z) > Z - 1) gp.setZ(i, z + Math.sign(z) * OUT); }      // the last row goes way out past everything, where there's no roads to stay under. it used to stop 2500 m out, and past that it was grass with nothing under it. somebody thought it snowed
    const cx = (B[0] + B[2]) / 2, cz = (B[1] + B[3]) / 2; for (let i = 0; i < uv.count; i++) uv.setXY(i, (gp.getX(i) + cx) / 14, -(gp.getZ(i) + cz) / 14);
    DIP.hole(g, cx, cz); const ground = new THREE.Mesh(g, mats.ground); ground.position.set(cx, -0.05, cz);      // cut into squares because two 25 km triangles don't have the depth precision to stay under the roads
     ground.receiveShadow = true; scene.add(ground);
    maps.push(MAP); for (const _ of settle(MAP)); streets.init(MAP, nodes, NK, chunkAt); makeSigns(MAP); shapes.sortOut(MAP);
  }
  // ---------------------------------------------------------------- one map at a time
  // boomont when the game starts, and a town when you get close to it. sorts everything on it into blocks. nothing gets built till somebody's near it
  const maps = [];                               // boomont, and every town that's standing
  function* settle(m) {
    // the big flat stuff, in large tiles so the camera can skip most of it
    const big = new Map(), put = (x, y, f) => { const k = Math.floor(x / BIG) + "," + Math.floor(y / BIG); if (!big.has(k)) big.set(k, []); big.get(k).push(f); };
    for (const a of m.areas) { const s = AREA[a.k]; if (s && (a.own || !PHOTO.has(a.p[0], a.p[1]))) put(a.p[0], a.p[1], () => flat(a.p, [], a.k === "lot" || a.k === "pad" ? Y.lot : a.k === "turf" || a.k === "gravel" || a.k === "plant" ? Y.drive : Y.area, s[0], s[1])); }
    for (const w of m.water) for (const o of w.o) put(o[0], o[1], () => w.k === "wet" ? PHOTO.has(o[0], o[1]) || flat(o, [], Y.wet, "lawn", [0.5, 0.6, 0.5]) : flat(o, w.i, Y.water, "water"));
    for (const r of m.rivers) put(r.p[0], r.p[1], () => { strip(r.p, r.w / 2 + 1.6, Y.water - 0.008, "dirt", [0.55, 0.52, 0.4]); strip(r.p, r.w / 2, Y.water, "water"); });
    for (const p of m.rails) put(p[0], p[1], () => { strip(p, p.main ? 2.3 : 1.7, Y.lot + 0.004, "gravel", [0.62, 0.58, 0.54]); if (!p.main) rails(p); });      // the main line gets its own rails and ties, in trains.js
    m.flats = m.id ? [] : null; for (const l of big.values()) { if (m.id) yield* calm(); for (const f of l) f(); for (const _ of flush(m.flats)); }

    if (m.id) { yield* calm(); track = m.touched = new Map(); }
    for (const r of m.roads) if (r.c <= 6) arms(r);
    for (const [x, y] of m.signals) { const q = nodes.get(NK(x, y)); if (q) q.sig = 1; }
    if (m.id) { m.wasStop = m.next.map(r => [r, r.stop && r.stop.slice()]); forget(m.next); track = null; yield; track = m.touched; } stops(m.roads, m.next);
    const wide = new Map(), wk = r => r.c + "," + r.n; for (const r of m.roads) wide.set(wk(r), Math.max(wide.get(wk(r)) || 0, r.w)); for (const r of m.roads) r.wide = r.n === undefined ? r.w : wide.get(wk(r));      // the same street wins its whole length, even where it's skinny
    for (const [id, r] of m.roads.entries()) { if (m.id && id % 200 === 199) { track = null; yield; track = m.touched; }
      const n = r.p.length / 2; r.id = (m.first || 0) + id;
      for (let i = 0; i + 1 < n; i++) chunkAt((r.p[2 * i] + r.p[2 * i + 2]) / 2, (r.p[2 * i + 1] + r.p[2 * i + 3]) / 2).segs.push({ r, i, ax: r.p[2 * i], ay: r.p[2 * i + 1], bx: r.p[2 * i + 2], by: r.p[2 * i + 3], az: r.z ? r.z[i] : 0, bz: r.z ? r.z[i + 1] : 0 });
      if (r.c <= 8) for (const k of [0, n - 1]) chunkAt(r.p[2 * k], r.p[2 * k + 1]).ends.push([r, k]);
    }
    for (const b of m.buildings) { if (b.lm === "wall" || b.lm === "gate" || b.lm === "billboard") b.thin = 1; chunkAt(b.cx, b.cy).blds.push(b); }
    if (m.id) { track = null; yield; } const S = MAP._stops || (MAP._stops = new Map()); for (const s of m.stops) { const k = ck(s[0], s[1]); if (!S.has(k)) S.set(k, []); S.get(k).push(s); }
    track = null;
  }
  // how many ways out of each corner there are
  function arms(r, only) { for (let i = 0; i < r.p.length; i += 2) { const k = NK(r.p[i], r.p[i + 1]); if (only && only !== k) continue; let q = nodes.get(k); if (!q) nodes.set(k, q = { n: 0, w: 0 }); q.n += i === 0 || i === r.p.length - 2 ? 1 : 2; q.w = Math.max(q.w, r.w); } }
  // a block that's half built has everybody's paint. a town waits for it, and if it's taking too long it finishes it
  // nobody starts another block while it waits. they used to, so it always took too long, and finishing one all at once is a hitch you can feel
  let waitUp = false; function* calm() { waitUp = true; for (let n = 0; job && n < 90; n++) yield "wait"; waitUp = false; done(); }
  function done() { if (!job) return; for (const _ of job); job = null; version++; }
  // start a block over with only what's on the map in it, less whatever's in gone
  function renew(k, gone) {
    const c = chunks.get(k); if (!c) return; done(); if (c.built) dropChunk(c); version++; const n = blank(k, c.i, c.j); let any = false;
    for (const l of ON_MAP) if (c[l]) { const left = gone ? c[l].filter(q => !gone.has(q)) : c[l]; if (left.length) { n[l] = left; any = true; } } if (any) chunks.set(k, n); else chunks.delete(k);
  }
  // where a town hooks on, boomont's side gets built again too. the pavement goes through now instead of stopping
  function seams(m) { const l = new Set(); for (const k of m.seam.keys()) { const [x, y] = k.split(",").map(Number); for (const a of [-40, 40]) for (const b of [-40, 40]) l.add(ck(x + a, y + b)); } return l; }
  hooks.arrive.push(function* (m) {
    maps.push(m); niceEnds = null; yield* settle(m);
    { const { x, y, w, h, n } = urban, B = m.bounds, u0 = clamp(Math.floor((B[0] - x) / w * n) - 3, 0, n - 1), v0 = clamp(Math.floor((B[1] - y) / h * n) - 3, 0, n - 1), u1 = clamp(Math.ceil((B[2] - x) / w * n) + 3, u0 + 1, n), v1 = clamp(Math.ceil((B[3] - y) / h * n) + 3, v0 + 1, n); paintUrban(m, u0, v0, u1 - u0, v1 - v0); urban.t.needsUpdate = true; } yield;
    for (const f of [() => streets.init(m, nodes, NK, chunkAt), () => makeSigns(m), () => shapes.sortOut(m)]) { track = m.touched; f(); track = null; yield; }
    if (poles) { polesOn(m); yield; }
    m.mine = new Map(); for (const [k, was] of m.touched) { const c = chunks.get(k), l = ON_MAP.flatMap((q, i) => c[q] ? c[q].slice(was[i]) : []); if (l.length) m.mine.set(k, l); } m.touched = null;
    for (const k of new Set([...m.mine.keys(), ...seams(m)])) renew(k);
  });
  hooks.leave.push(m => {
    done(); maps.splice(maps.indexOf(m), 1); niceEnds = null;
    for (const r of m.roads) for (let i = 0; i < r.p.length; i += 2) { const k = NK(r.p[i], r.p[i + 1]); if (!m.seam.has(k)) nodes.delete(k); }
    for (const k of m.seam.keys()) { const q = nodes.get(k); if (!q) continue; q.n = q.w = 0; for (const r of ends.get(k) || []) if (r.c <= 6) arms(r, k); if (!q.n) nodes.delete(k); }
    for (const [r, s] of m.wasStop) if (s) r.stop = s; else delete r.stop; forget(m.next);
    const gone = new Set(m.stops); for (const [k, l] of MAP._stops) if (l.some(s => gone.has(s))) { const left = l.filter(s => !gone.has(s)); if (left.length) MAP._stops.set(k, left); else MAP._stops.delete(k); }
    if (poles) { poles = poles.filter(q => { if (q.town !== m.id) return true; for (const o of q.to) o.n--; return false; }); for (const [k, l] of pg) { const left = l.filter(q => q.town !== m.id); if (left.length) pg.set(k, left); else pg.delete(k); } }
    for (let i = landmarks.length - 1; i >= 0; i--) if (landmarks[i].town === m.id) landmarks.splice(i, 1);
    for (const k of new Set([...m.mine.keys(), ...seams(m)])) renew(k, new Set(m.mine.get(k)));
    for (const q of m.flats) { scene.remove(q); q.geometry.dispose(); }
    streets.away(m.id); const mapped = new Set(); for (const k in mats) if (k.endsWith("@" + m.id)) { mapped.add(mats[k].map); mats[k].dispose(); delete mats[k]; delete tw[k]; } for (const t of mapped) t.dispose();      // and its signs
  });
  function rails(p) {
    const o = offsets(p), b = bucket("metal");
    for (const s of [-0.72, 0.72]) for (let i = 0; i + 3 < p.length; i += 2) { const v = (k, d) => { const x = p[2 * k] + o[2 * k] * (s + d), z = p[2 * k + 1] + o[2 * k + 1] * (s + d); return [x, 0.12, z, 0.02, 0]; }, k = i / 2; b.quad(v(k, 0.06), v(k, -0.06), v(k + 1, -0.06), v(k + 1, 0.06), UP, [0.7, 0.6, 0.52]); }
  }
  // put a block back the way it was before somebody drove through it
  function mend(x, y) { const c = chunks.get(ck(x, y)); if (c && c.built) { c.broke.clear(); dropChunk(c); version++; } }
  return { set level(v) { level = v; lastSweep = 0; }, init, stream, near, mend, around, replant, get ahead() { return ahead; }, set ahead(v) { ahead = v; }, clear: clearOfRoads, signs: streets.see, poles: m => streets.poles(m, nodes, NK), hang, treesAt, standing(f) { for (const c of up) f(c.i, c.j); }, keep, snip, landmarks, get blades() { return [...chunks.values()].flatMap(c => c.blades || []); }, get posts() { return [...chunks.values()].flatMap(c => c.posts); }, urbanAt, nodes, mats, get version() { return version; }, set version(v) { version = v; }, clearOfRoads };
})();
