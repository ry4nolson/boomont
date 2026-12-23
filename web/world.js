// turns the map into geometry. water, parks and rails are built once at load. roads, buildings, trees and street
// furniture are built in 250 m blocks as you get near them and thrown away behind you.
"use strict";
const WORLD = (() => {
  const CH = 250, BIG = 2500;
  const mats = {}, tw = {};                       // materials, and [meters wide, meters tall] per texture tile
  let scene, renderer;
  const chunks = new Map();                       // "i,j" -> {items, built, meshes, trees, props, lamps, spots}
  const ck = (x, y) => Math.floor(x / CH) + "," + Math.floor(y / CH);
  function chunkAt(x, y) { const k = ck(x, y); let c = chunks.get(k); if (!c) chunks.set(k, c = { k, i: Math.floor(x / CH), j: Math.floor(y / CH), segs: [], blds: [], ends: [], signs: [], posts: [], built: false }); return c; }
  const UP = [0, 1, 0], WHITE = [1, 1, 1];
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // ---------------------------------------------------------------- materials
  function tex(canvas, srgb = true) {
    const t = new THREE.CanvasTexture(canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t;
  }
  function makeMaterials() {
    const def = (name, src, w, h, opt, extra = {}) => {
      const T = TEX[src]; tw[name] = [w, h];
      const m = new THREE.MeshStandardMaterial(Object.assign({ map: tex(T.c), vertexColors: true, roughness: 0.92, metalness: 0 }, extra));
      if (T.n) { m.normalMap = tex(T.n, false); m.normalScale.set(0.8, 0.8); }
      if (T.m) opt.mask = tex(T.m, false);
      mats[name] = patch(m, opt);
    };
    U.uNoise.value = tex(TEX.noise.c, false); U.uAsph.value = tex(TEX.asphalt.c); U.uWear.value = tex(TEX.wear.c, false);
    def("asphalt", "asphalt", 10, 10, { road: 1, lane: 1 }); def("concrete", "concrete", 3, 3, { road: 1, slab: 1 }); def("dirt", "dirt", 8, 8, { road: 1 });
    def("lot", "lot", 6, 16, { road: 1 }); def("lawn", "grass", 14, 14, { road: 1 });
    def("shingle", "shingle", TEX.shingle.c.width > 512 ? 7 : 5, TEX.shingle.c.width > 512 ? 7 : 5, { fade: 1, roof: 1 }); def("gravel", "gravel", 10, 10, { fade: 1, roof: 1, flat: 1 }); def("metal", "metal", 4, 4, { fade: 1, roof: 1, flat: 1 }, { roughness: 0.5, metalness: 0.35 });
    for (const k of ["siding", "brick", "office", "corrugated", "stone", "apartment"]) def(k, k, 4, 3.2, { fade: 1 }, k === "office" ? { roughness: 0.45, metalness: 0.25 } : {});
    for (const k of ["stucco", "awning", "block"]) def(k, TEX[k] ? k : "stucco", 4, 3.2, { fade: 1, shop: 1 });
    tw.tarp = [8, 8]; mats.tarp = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide, normalMap: tex(TEX.water.n, false), normalScale: new THREE.Vector2(0.25, 0.25) }), { fade: 1 });
    mats.water = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.07, metalness: 0.02, normalMap: tex(TEX.water.n, false) }), { water: 1 });
    mats.paint = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, transparent: true, opacity: 0.88, depthWrite: false }), { road: 1, p: 1 });
    mats.ao = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: "attribute float k; varying float vK; void main() { vK = k; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying float vK; void main() { gl_FragColor = vec4(0., 0., 0., vK * vK * .55); }" });
    tw.water = tw.paint = [8, 8]; tw.stain = [1, 1];
    // oil under the parking spots and at the lights
    mats.stain = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uNoise: U.uNoise }, vertexShader: "attribute vec3 color; varying vec2 u, w; varying float a; void main() { u = uv * 2. - 1.; a = color.r; w = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "uniform sampler2D uNoise; varying vec2 u, w; varying float a; void main() { float n = texture2D(uNoise, w / 6.).b * .6 + texture2D(uNoise, w / 17.).g * .4; float k = smoothstep(1., .1, length(u) + (n - .5) * 1.3); gl_FragColor = vec4(vec3(.008), k * a); }" });
    { const t = tex(TEX.litter.c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.decal = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { road: 1, flatjunk: 1 }); tw.decal = [1, 1]; }
    mats.wire = new THREE.LineBasicMaterial({ color: 0x0c0d0f, transparent: true, opacity: 0.7 });
    mats.ground = patch(new THREE.MeshStandardMaterial({ map: mats.lawn.map, normalMap: mats.lawn.normalMap, roughness: 0.95 }), { ground: 1 }); mats.bank = patch(new THREE.MeshStandardMaterial({ map: mats.lawn.map, normalMap: mats.lawn.normalMap, roughness: 0.95 }), { ground: 1, bank: 1 }); tw.bank = [14, 14];
  }

  // ---------------------------------------------------------------- geometry collector
  class Bucket {
    constructor(rd) { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.rd = rd ? [] : null; }
    tri(a, b, c, n, col) {                       // corners are [x, y, z, u, v], and roads add [across, along, half width, lanes and age]; winding is flipped to face along n
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      if ((uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0) { const t = b; b = c; c = t; }
      for (const v of [a, b, c]) { this.pos.push(v[0], v[1], v[2]); this.nor.push(n[0], n[1], n[2]); this.uv.push(v[3], v[4]); this.col.push(col[0], col[1], col[2]); if (this.rd) this.rd.push(v[5] || 0, v[6] || 0, v[7] || 0, v[8] || 0); }
    }
    quad(a, b, c, d, n, col) { this.tri(a, b, c, n, col); this.tri(a, c, d, n, col); }
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
      if (this.rd) g.setAttribute("rd", new THREE.Float32BufferAttribute(this.rd, 4));
      g.computeBoundingSphere(); return g;
    }
  }
  let out = {};                                  // material name -> Bucket, for whatever is being built right now
  const bucket = m => out[m] || (out[m] = new Bucket(m === "asphalt"));
  let aoP = [], aoK = [];

  const tri2 = (outer, holes) => {
    const V = r => { const a = []; for (let i = 0; i < r.length; i += 2) a.push(new THREE.Vector2(r[i], r[i + 1])); if (a.length > 3 && a[0].equals(a[a.length - 1])) a.pop(); return a; };
    const c = V(outer), hs = (holes || []).map(V).filter(h => h.length > 2); if (c.length < 3) return [[], []];
    try { return [THREE.ShapeUtils.triangulateShape(c, hs), c.concat(...hs)]; } catch (e) { return [[], []]; }
  };
  function flat(outer, holes, y, mat, col = WHITE) {
    const [w, h] = tw[mat], [tris, all] = tri2(outer, holes), b = bucket(mat);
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
  function toned(c, src, k = 1) {
    let a = avgs[src]; if (!a) { const g = TEX.canvas(16, 16, x => { x.imageSmoothingQuality = "high"; let q = TEX[src].c; while (q.width > 32) { const p = q; q = TEX.canvas(p.width / 2, p.height / 2, z => z.drawImage(p, 0, 0, p.width / 2, p.height / 2)); } x.drawImage(q, 0, 0, 16, 16); }).getContext("2d").getImageData(0, 0, 16, 16).data; a = [0, 0, 0]; for (let i = 0; i < g.length; i++) if (i % 4 < 3) a[i % 4] += lin(g[i] / 255) / 256; avgs[src] = a; }
    let q = [16, 8, 0].map(s => lin((c >> s & 255) / 255)); const l = q[0] * 0.3 + q[1] * 0.55 + q[2] * 0.15; q[2] = Math.min(q[2], (q[0] + q[1]) * 0.47); q = q.map(v => Math.max(0.02, v * 0.60 / (l + 0.55)));   // same curve the ground gets
    return q.map((v, i) => Math.min(3, v / a[i] * k));
  }
  function prepRoad(r) {
    if (r._o) return; r._o = offsets(r.p);
    const n = r.p.length / 2, d = r._d = new Float32Array(n); for (let i = 1; i < n; i++) d[i] = d[i - 1] + Math.hypot(r.p[2 * i] - r.p[2 * i - 2], r.p[2 * i + 1] - r.p[2 * i - 1]);
    r._x = [];                                   // stretches with no paint: anywhere another street meets this one
    for (let i = 0; i < n; i++) { const q = nodes.get(NK(r.p[2 * i], r.p[2 * i + 1])); if (q && q.n >= 3) { const k = q.w / 2 + 2.6; r._x.push([d[i] - k, d[i] + k, i]); } }
  }
  function segGeom(s) {
    const r = s.r, i = s.i, p = r.p; prepRoad(r);
    const half = r.w / 2, o = r._o, up = r.z && (r.z[i] > 0.05 || r.z[i + 1] > 0.05), za = r.z ? r.z[i] : 0, zb = r.z ? r.z[i + 1] : 0, lift = (8 - Math.min(8, r.c)) * 0.0016;
    const P = (e, off, y, w, h) => { const k = i + e, x = p[2 * k] + o[2 * k] * off, z = p[2 * k + 1] + o[2 * k + 1] * off; return [x, y + (e ? zb : za), z, x / w, -z / h]; };
    const rib = (a, b, y, mat, col) => { const [w, h] = tw[mat]; bucket(mat).quad(P(0, a, y, w, h), P(0, b, y, w, h), P(1, b, y, w, h), P(1, a, y, w, h), UP, col); };
    if (r.c >= 9) return rib(1, -1, Y.walk - 0.004, "concrete", WHITE);
    const ww = walkW(r), dirt = r.c === 8;
    if (ww) rib(half + ww, -half - ww, Y.walk, "concrete", WHITE);
    if (r.c <= 7) rib(half + 0.26, -half - 0.26, Y.curb, "concrete", ww ? [1.25, 1.24, 1.2] : [0.72, 0.7, 0.66]);
    const lanes = Math.max(1, Math.round((r.o ? r.w : r.w / 2) / 3.5)), lane = r.c >= 7 ? r.w : r.o ? r.w / lanes : half / lanes, info = [r.c <= 1 ? -half : half, Math.floor(lane * 10) + 0.02 + 0.96 * (k3(r.p[0], r.p[1]) % 97 / 97)];
    const road = (y, col) => { const [w, h] = tw.asphalt, q = (e, a) => [...P(e, a, y, w, h), a, r._d[i + e], ...info]; bucket("asphalt").quad(q(0, half), q(0, -half), q(1, -half), q(1, half), UP, col); };
    (dirt ? (y, col) => rib(half, -half, y, "dirt", col) : road)(Y.road + lift, r.k ? toned(r.k, dirt ? "dirt" : "asphalt", dirt ? 1 : 0.8) : dirt ? [1.1, 1, 0.85] : r.c <= 1 ? [1.28, 1.26, 1.22] : r.c === 7 ? [1.1, 1.08, 1.04] : WHITE);
    if (up) { if (Math.max(za, zb) <= BANK) bank(r, i, za, zb); else deck(s, half + ww, za, zb, P); }
    if (r.c > 5) return;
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
    const YEL = [0.72, 0.45, 0.05], WHT = [0.72, 0.72, 0.68];
    if (!r.o && r.c <= 4) { line(d0, d1, 0.17, 0.07, YEL); line(d0, d1, -0.17, 0.07, YEL); }
    if (r.c <= 1 || r.c === 5) { line(d0, d1, half - 0.35, 0.08, r.o ? WHT : WHT); line(d0, d1, -half + 0.35, 0.08, r.o ? YEL : WHT); }
    const dash = off => { for (let k = Math.floor(d0 / 12); k * 12 < d1; k++) line(k * 12, k * 12 + 3.2, off, 0.075, WHT); };
    for (let k = 1; k < lanes; k++) { const off = r.o ? -half + k * (r.w / lanes) : k * (half / lanes); dash(off); if (!r.o) dash(-off); }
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
  // is this bit of road under somebody else's lanes? then their paint wins
  function covered(x, z, y, r) { for (const s of query(x, z, x, z, "segs")) { const q = s.r; if (q === r || q.c > 5 || (q.n && q.n === r.n && q.o === r.o) || q.c > r.c || (q.c === r.c && q.w <= r.w)) continue; if (Math.abs(lerp(s.az, s.bz, 0.5) - (y - Y.paint)) > 1.5) continue; if (segDist2(x, z, s.ax, s.ay, s.bx, s.by) < (q.w / 2 - 0.5) ** 2) return true; } return false; }
  // grass slopes down from anything raised only a little
  function bank(r, i, za, zb) {
    const B = r.bank, o = r._o, p = r.p, b = bucket("bank");
    for (const k of [1, -1]) {
      const R = k > 0 ? B.l : B.r, v = (n, t) => { const z = n === i ? za : zb, m = Math.hypot(o[2 * n], o[2 * n + 1]) || 1, d = (B.half * m + R[n] * t) * k / m, x = p[2 * n] + o[2 * n] * d, y = p[2 * n + 1] + o[2 * n + 1] * d; return [x, t ? -0.04 : z + 0.085, y, x / 14, -y / 14]; };
      const s = Math.max(za, zb) / Math.max(0.5, (R[i] + R[i + 1]) / 2), l = Math.hypot(1, s), n = [o[2 * i] * k * s / l, 1 / l, o[2 * i + 1] * k * s / l], q = [v(i, 0), v(i, 1), v(i + 1, 1), v(i + 1, 0)];
      if (k > 0) b.quad(q[1], q[0], q[3], q[2], n, WHITE); else b.quad(q[0], q[1], q[2], q[3], n, WHITE);
    }
  }
  // the sides, rails and legs of anything off the ground
  function deck(s, hw, za, zb, P) {
    const b = bucket("concrete"), dx = s.bx - s.ax, dz = s.by - s.ay, L = Math.hypot(dx, dz) || 1, C = [0.86, 0.85, 0.82], hi = Math.min(za, zb) > 4.6;
    for (const k of [1, -1]) {
      const n = [-dz / L * k, 0, dx / L * k], q = (e, off, y) => { const v = P(e, off * k, y, 3, 3); return [v[0], v[1], v[2], (e ? L : 0) / 3, v[1] / 3]; };
      const lo = e => hi ? -1.1 : -(e ? zb : za);
      b.quad(q(0, hw, 0.95), q(1, hw, 0.95), q(1, hw, lo(1)), q(0, hw, lo(0)), n, C);
      b.quad(q(0, hw, 0.95), q(1, hw, 0.95), q(1, hw - 0.28, 0.95), q(0, hw - 0.28, 0.95), UP, [1.1, 1.1, 1.06]);
      b.quad(q(0, hw - 0.28, 0.95), q(1, hw - 0.28, 0.95), q(1, hw - 0.28, 0.1), q(0, hw - 0.28, 0.1), n.map(v => -v), C);
    }
    if (hi) {
      const q = (e, off) => { const v = P(e, off, -1.1, 3, 3); return v; };
      b.quad(q(0, hw), q(0, -hw), q(1, -hw), q(1, hw), [0, -1, 0], [0.5, 0.5, 0.5]);
      if (L > 8 || s.i % 3 === 0) {
        const mx = (s.ax + s.bx) / 2, mz = (s.ay + s.by) / 2, top = (za + zb) / 2 - 1.1;
        for (const k of hw > 5 ? [-0.6, 0.6] : [0]) { const px = mx - dz / L * hw * k, pz = mz + dx / L * hw * k; if (!nearestGround(px, pz)) box(px, 0, pz, 1.1, top, 1.1, Math.atan2(dx, -dz), "concrete", [0.8, 0.79, 0.76]); }
      }
    }
  }
  // is there a street at ground level here? don't stand a bridge leg in it
  function nearestGround(x, y) { for (const s of query(x, y, x, y, "segs")) if (s.r.c <= 7 && s.az < 1 && s.bz < 1 && segDist2(x, y, s.ax, s.ay, s.bx, s.by) < (s.r.w / 2 + 1) ** 2) return true; return false; }
  function box(x, y, z, w, h, l, a, mat, col = WHITE, top = mat) {
    const c = Math.cos(a), s = Math.sin(a), [tx, ty] = tw[mat], pt = (u, v) => [x + u * c - v * s, z + u * s + v * c];
    const q = [pt(-w / 2, -l / 2), pt(w / 2, -l / 2), pt(w / 2, l / 2), pt(-w / 2, l / 2)], b = bucket(mat);
    for (let i = 0; i < 4; i++) { const A = q[i], B = q[(i + 1) % 4], n = [(A[0] + B[0]) / 2 - x, 0, (A[1] + B[1]) / 2 - z], len = Math.hypot(B[0] - A[0], B[1] - A[1]) / tx, d = Math.hypot(n[0], n[2]) || 1; n[0] /= d; n[2] /= d; b.quad([A[0], y, A[1], 0, 0], [B[0], y, B[1], len, 0], [B[0], y + h, B[1], len, h / ty], [A[0], y + h, A[1], 0, h / ty], n, col); }
    const [ux, uy] = tw[top], T = q.map(v => [v[0], y + h, v[1], v[0] / ux, -v[1] / uy]); bucket(top).quad(T[0], T[1], T[2], T[3], UP, col);
  }
  function disc(x, z, r, y, h, mat, col = WHITE) {
    const [w, t] = tw[mat], b = bucket(mat), N = 20;
    for (let i = 0; i < N; i++) { const v = [[x, z], [x + Math.cos(i / N * TAU) * r, z + Math.sin(i / N * TAU) * r], [x + Math.cos((i + 1) / N * TAU) * r, z + Math.sin((i + 1) / N * TAU) * r]].map(([a, c]) => [a, y + h, c, a / w, -c / t]); b.tri(v[0], v[1], v[2], UP, col); }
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
    const p = b.p, st = b.t || 0, hs = hash(b), R = rng(hs), h = b.h, n = p.length / 2, area = Math.abs(polyArea(p));
    let wall = WALL[st]; if (st === 0 && hs % 10 < 4) wall = "brick"; if (st === 5 && hs % 3 === 0) wall = "brick"; if (st === 1) wall = ["stucco", "brick", "awning", "stucco", "block", "stucco", "block"][hs % 7]; if (st === 6 && area > 30) wall = "siding"; if (b.m) wall = b.m;
    const wc = b.mc ? b.mc : st === 0 ? (wall === "brick" ? [[0.92, 0.98, 1.02], [1.12, 1.12, 1.08], [0.68, 0.74, 0.8]][hs % 3] : SIDING[hs % SIDING.length]) : st === 1 ? [[1, 1, 1], [0.92, 0.82, 0.72], [0.84, 0.9, 0.94], [1.02, 0.96, 0.9]][hs % 4] : st === 2 ? [[1, 1, 1], [0.86, 0.8, 0.72], [0.74, 0.8, 0.88]][hs % 3] : WHITE;
    if (st === 1 || (st === 5 && hs % 2)) canopies(b, p, h, hs);
    const floorH = st === 2 || st === 5 ? 3.2 : Math.max(3, h / Math.max(1, Math.round(h / 4.2)));
    walls(p, 0, h, wall, wc, floorH, hs % 57, false);
    // soft dark edge where the wall meets the ground
    const ring = inset(p, -1.5);
    if (ring) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = [p[2 * i], 0.145, p[2 * i + 1]], c = [p[2 * j], 0.145, p[2 * j + 1]], d = [ring[2 * j], 0.145, ring[2 * j + 1]], e = [ring[2 * i], 0.145, ring[2 * i + 1]]; aoP.push(...a, ...d, ...c, ...a, ...e, ...d); aoK.push(1, 0, 1, 1, 0, 0); }
    const pitched = (st === 0 || st === 4 || (st === 5 && h < 12) || (st === 6 && hs % 2)) && area < 2600;
    if (pitched) {
      const rc = b.c ? toned(b.c, "shingle") : SHING[hs % SHING.length], eave = inset(p, -0.45) || p, pitch = st === 4 ? 0.95 : 0.52; extras(b, p, eave, h, hs, rc, wc, wall, area);
      if (n === 4) {                             // plain rectangles get a proper ridge
        const E = k => [eave[2 * (k % 4)], eave[2 * (k % 4) + 1]], L0 = Math.hypot(E(1)[0] - E(0)[0], E(1)[1] - E(0)[1]), L1 = Math.hypot(E(2)[0] - E(1)[0], E(2)[1] - E(1)[1]), s = L0 >= L1 ? 0 : 1;
        const A = E(s), B = E(s + 1), C = E(s + 2), D = E(s + 3), hw = Math.min(L0, L1) / 2, top = h + hw * pitch, hip = hs % 3 && st !== 4 ? Math.min(0.42, hw / Math.max(L0, L1)) : 0.0;
        const m1 = [(A[0] + D[0]) / 2, (A[1] + D[1]) / 2], m2 = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2], r1 = [lerp(m1[0], m2[0], hip), lerp(m1[1], m2[1], hip)], r2 = [lerp(m2[0], m1[0], hip), lerp(m2[1], m1[1], hip)];
        const face = (pts, mat, col) => { const v = pts.map(q => [q[0], q[1], q[2]]), ux = v[1][0] - v[0][0], uy = v[1][1] - v[0][1], uz = v[1][2] - v[0][2], k = v.length - 1, wx = v[k][0] - v[0][0], wy = v[k][1] - v[0][1], wz = v[k][2] - v[0][2];
          let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const cx = v[0][0] + ux / 2 - b.cx, cz = v[0][2] + uz / 2 - b.cy; if (ny < -1e-4 || (Math.abs(ny) <= 1e-4 && nx * cx + nz * cz < 0)) { nx = -nx; ny = -ny; nz = -nz; }
          const l = Math.hypot(nx, ny, nz) || 1, N = [nx / l, ny / l, nz / l], ul = Math.hypot(ux, uz) || 1, [tx, ty] = tw[mat], uv = q => [q[0], q[1], q[2], ((q[0] - v[0][0]) * ux + (q[2] - v[0][2]) * uz) / ul / tx, Math.hypot(q[1] - v[0][1], ((q[0] - v[0][0]) * -uz + (q[2] - v[0][2]) * ux) / ul) / ty];
          const B2 = bucket(mat); if (v.length === 3) B2.tri(uv(v[0]), uv(v[1]), uv(v[2]), N, col); else B2.quad(uv(v[0]), uv(v[1]), uv(v[2]), uv(v[3]), N, col); };
        const g = h - 0.12, a3 = q => [q[0], g, q[1]], t3 = q => [q[0], top, q[1]];
        face([a3(A), a3(B), t3(r2), t3(r1)], "shingle", rc); face([a3(C), a3(D), t3(r1), t3(r2)], "shingle", rc.map(v => v * 0.94));
        face([a3(B), a3(C), t3(r2)], hip ? "shingle" : wall === "stone" ? "stone" : "siding", hip ? rc : wc); face([a3(D), a3(A), t3(r1)], hip ? "shingle" : wall === "stone" ? "stone" : "siding", hip ? rc : wc);
        if (st !== 4) { const L = Math.hypot(r2[0] - r1[0], r2[1] - r1[1]), a = Math.atan2(r2[1] - r1[1], r2[0] - r1[0]), cx = (r1[0] + r2[0]) / 2, cy = (r1[1] + r2[1]) / 2; if (L > 1) box(cx, top - 0.1, cy, L, 0.16, 0.34, a, "shingle", rc.map(v => v * 1.22)); for (let k = 0; k < 3; k++) { const t = R(), o = (R() < 0.5 ? -1 : 1) * hw * (0.25 + R() * 0.45), x = lerp(r1[0], r2[0], t) - Math.sin(a) * o, y = lerp(r1[1], r2[1], t) + Math.cos(a) * o; box(x, top - Math.abs(o) * pitch - 0.1, y, k ? 0.14 : 0.42, k ? 0.42 : 0.4, k ? 0.14 : 0.42, a, "metal", k ? [0.5, 0.5, 0.5] : [1.2, 1.2, 1.2]); } }
        if (st === 4) { const sx = lerp(m1[0], m2[0], 0.12), sz = lerp(m1[1], m2[1], 0.12), sw = Math.min(4, hw); box(sx, 0, sz, sw, top + 3, sw, Math.atan2(m2[1] - m1[1], m2[0] - m1[0]), wall, wc, "shingle"); spire(sx, top + 3, sz, sw * 0.62, 7); }
        if (st === 0 && R() < 0.4) box(lerp(b.cx, A[0], 0.4), h, lerp(b.cy, A[1], 0.4), 0.8, hw * pitch + 0.7, 0.8, 0, "brick", WHITE, "gravel");
      } else {
        let q = null, d = Math.min(Math.sqrt(area) * 0.32, 5.5); for (; d > 0.5 && !(q = inset(eave, d)); d *= 0.7);
        if (q) { slope(eave, q, h - 0.12, h + d * pitch, "shingle", rc); flat(q, [], h + d * pitch, "shingle", rc); } else flat(eave, [], h, "shingle", rc);
      }
    } else {
      const roof = st === 3 || st === 6 ? "metal" : "gravel", rc = roof === "gravel" ? [[1.3, 1.3, 1.27], [0.5, 0.5, 0.52], [0.95, 0.92, 0.86], [1.12, 1.08, 1]][hs % 4] : [[1, 1, 1], [0.82, 0.9, 0.96], [0.94, 0.8, 0.7], [0.7, 0.76, 0.72]][hs % 4];
      const q = area > 60 && h > 3.4 ? inset(p, 0.4) : null, ph = st === 2 ? 1.2 : 0.75;
      if (q) { flat(q, [], h, roof, rc); walls(p, h, h + ph, wall === "stucco" || wall === "awning" || wall === "block" || wall === "office" ? "corrugated" : wall, wc.map(v => v * 0.8), 40, 0, false); walls(q, h, h + ph, "gravel", [0.7, 0.68, 0.66], 10, 0, true);
        const cb = bucket("concrete"); for (let i = 0; i < n; i++) { const j = (i + 1) % n, v = (r, k) => [r[2 * k], h + ph, r[2 * k + 1], r[2 * k] / 3, r[2 * k + 1] / 3]; cb.quad(v(p, i), v(p, j), v(q, j), v(q, i), UP, [1.15, 1.12, 1.06]); }
      } else flat(p, [], h, roof, rc);
      // rooftop junk: air handlers, vents, ducts, the stair hut on towers
      b.flatY = h; const units = Math.min(5, Math.floor(area / 420)), ang = Math.atan2(p[3] - p[1], p[2] - p[0]);
      const inside = (x, y, r) => inPoly(x - r, y - r, p) && inPoly(x + r, y - r, p) && inPoly(x + r, y + r, p) && inPoly(x - r, y + r, p);
      for (let k = 0; k < units; k++) {
        const x = lerp(b.bb[0], b.bb[2], R()), y = lerp(b.bb[1], b.bb[3], R()), t = R(); if (!inside(x, y, 2.4)) continue;
        if (t < 0.5) { box(x, h, y, 2.2, 1.2, 1.7, ang, "metal", [1.05, 1.05, 1.05]); box(x, h + 1.2, y, 1.1, 0.12, 1.1, ang, "gravel", [0.22, 0.22, 0.24]); }
        else if (t < 0.7) { box(x, h, y, 0.6, 0.7, 5, ang, "metal", [0.95, 0.96, 1]); box(x, h, y, 1.3, 0.9, 1.3, ang, "metal", [0.8, 0.8, 0.82]); }
        else if (t < 0.85) box(x, h, y, 1.6, 0.35, 2.4, ang, "office", [1.2, 1.3, 1.4]);
        else box(x, h, y, 0.5, 0.9, 0.5, ang, "metal", [0.6, 0.6, 0.6]);
      }
      if (st === 2 && h > 18 && inside(b.cx, b.cy, 5)) { box(b.cx, h, b.cy, 8, 3.6, 6, ang, "stucco", [0.8, 0.78, 0.74], "gravel"); box(b.cx + 2, h + 3.6, b.cy, 0.2, 9, 0.2, 0, "metal"); }
    }
    // driveways: most houses here have one
    if (PHOTO.on) b.drive = b.d ? { x: b.d[0], y: b.d[1], a: b.d[2] } : null;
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
  // what makes one house not the next house
  function extras(b, p, eave, h, hs, rc, wc, wall, area) {
    const n = eave.length / 2, out2 = inset(eave, -0.13); if (out2) for (let i = 0; i < n; i++) { const j = (i + 1) % n, y = h - 0.1, v = (r, k) => [r[2 * k], y, r[2 * k + 1], 0.3, 0.3]; bucket("concrete").quad(v(out2, i), v(out2, j), v(eave, j), v(eave, i), UP, [[1.3, 1.3, 1.26], [1.25, 1.2, 1.1], [0.5, 0.42, 0.36], [1.3, 1.3, 1.26]][hs % 4]); }
    if (b.t || area < 60 || area > 700) return; const nr = nearestRoad(b.cx, b.cy, 60, false, 6); if (!nr) return; let e = -1, bd = 1e9;
    for (let i = 0; i < p.length / 2; i++) { const j = (i + 1) % (p.length / 2), mx = (p[2 * i] + p[2 * j]) / 2, my = (p[2 * i + 1] + p[2 * j + 1]) / 2, l = Math.hypot(p[2 * j] - p[2 * i], p[2 * j + 1] - p[2 * i + 1]); if (l < 5) continue; const d = segDist2(mx, my, nr.s.ax, nr.s.ay, nr.s.bx, nr.s.by); if (d < bd) { bd = d; e = i; } }
    if (e < 0) return; const j = (e + 1) % (p.length / 2), ax = p[2 * e], ay = p[2 * e + 1], dx = p[2 * j] - ax, dy = p[2 * j + 1] - ay, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, nx = uy, ny = -ux, at = (u, v) => [ax + ux * u + nx * v, ay + uy * u + ny * v], ang = Math.atan2(dy, dx), kind = hs % 9;
    const w = Math.min(l * (kind % 2 ? 0.5 : 0.86), 9), u0 = kind % 3 === 0 ? 0.3 : kind % 3 === 1 ? l - w - 0.3 : (l - w) / 2, D = 2 + hs % 3 * 0.5, [tx, ty] = tw.shingle; const clear = [0, 0.5, 1].every(t => { const [x, y] = at(u0 + w * t, D + 0.3); return !buildingAt(x, y) && clearOfRoads(x, y, 0.2); });
    if (kind < 7 && clear) {                     // a porch, with its own little roof
      const q = (u, v, y) => { const [x, z] = at(u, v); return [x, y, z, u / tx, v / ty]; }, hi = h + 0.28, lo = h - 0.5, k = [nx * 0.3, 0.95, ny * 0.3], mat = kind === 2 ? "metal" : "shingle", col = kind === 2 ? [1, 1, 1] : rc.map(v => v * (kind === 4 ? 0.8 : 0.96));
      bucket(mat).quad(q(u0 - 0.2, -0.5, hi), q(u0 + w + 0.2, -0.5, hi), q(u0 + w + 0.2, D + 0.2, lo), q(u0 - 0.2, D + 0.2, lo), k, col); bucket("concrete").quad(q(u0 - 0.2, D + 0.2, lo), q(u0 + w + 0.2, D + 0.2, lo), q(u0 + w + 0.2, D + 0.34, lo - 0.02), q(u0 - 0.2, D + 0.34, lo - 0.02), UP, [1.3, 1.3, 1.26]);
      for (let i = 0, m = Math.max(2, Math.round(w / 2.6)); i <= m; i++) { const [x, z] = at(u0 + w * i / m, D); box(x, 0, z, 0.14, lo, 0.14, ang, "concrete", [1.3, 1.3, 1.26]); }
      const s = at(u0 + w / 2, D / 2); box(s[0], 0, s[1], w, 0.32, D, ang, "concrete", kind % 2 ? [0.9, 0.88, 0.84] : [0.62, 0.5, 0.42]);
      if (clear) { const a = at(u0 + w / 2, D), r = nr.s, t = segT(a[0], a[1], r.ax, r.ay, r.bx, r.by), gx = lerp(r.ax, r.bx, t), gy = lerp(r.ay, r.by, t), d = Math.hypot(gx - a[0], gy - a[1]) || 1, L = d - r.r.w / 2 - 0.4; if (L > 1 && L < 26) { const ex = a[0] + (gx - a[0]) / d * L, ey = a[1] + (gy - a[1]) / d * L; if (!buildingAt((a[0] + ex) / 2, (a[1] + ey) / 2) && !buildingAt(ex, ey)) strip([a[0], a[1], ex, ey], 0.6, Y.drive + 0.004, "concrete", [1, 0.98, 0.94]); } } }
    if (hs % 5 === 1) { const [x, z] = at(l * 0.8, -1.6); if (inPoly(x, z, p)) box(x, h - 0.5, z, 0.9, 3, 0.7, ang, "brick", WHITE, "gravel"); }
    if (hs % 31 === 7) { const [x, z] = at(l * 0.35, -Math.min(3, Math.sqrt(area) * 0.24)), y = h + 1.55, c = Math.cos(ang), s = Math.sin(ang), k = 0.52 * (Math.sqrt(area) * 0.24 > 3 ? 1 : 0.9), P = (u, v) => [x + u * c + v * s, y - v * k, z + u * s - v * c, u / 8, v / 8]; bucket("tarp").quad(P(-2.4, -1.3), P(2.2, -1.5), P(2.5, 1.5), P(-2.2, 1.3), UP, [0.05, 0.16, 0.42]); }      // blue tarp. the storm was a while ago
  }
  // stores get a cover over the walk on the side people come in
  function canopies(b, p, h, hs) {
    const nr = nearestRoad(b.cx, b.cy, 90, false, 6); if (!nr) return; const n = p.length / 2; let best = [-1, 1e9]; for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Math.hypot(p[2 * j] - p[2 * i], p[2 * j + 1] - p[2 * i + 1]); if (l < 5) continue; const d = segDist2((p[2 * i] + p[2 * j]) / 2, (p[2 * i + 1] + p[2 * j + 1]) / 2, nr.s.ax, nr.s.ay, nr.s.bx, nr.s.by) - l * 2; if (d < best[1]) best = [i, d]; }
    const i = best[0]; if (i < 0) return; const j = (i + 1) % n, dx = p[2 * j] - p[2 * i], dy = p[2 * j + 1] - p[2 * i + 1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, a = Math.atan2(dy, dx), y = Math.min(3.1, h - 0.4), kind = hs % 4, D = kind === 3 ? 1.3 : 1.7 + hs % 3 * 0.4; if (y < 2.3) return;
    const at = (u, v) => [p[2 * i] + ux * u + uy * v, p[2 * i + 1] + uy * u - ux * v], COL = [[0.42, 0.05, 0.04], [0.04, 0.12, 0.28], [0.05, 0.2, 0.1], [0.5, 0.46, 0.38], [0.12, 0.12, 0.13]][(hs >> 3) % 5];
    if (![0.1, 0.5, 0.9].every(t => { const q = at(l * t, D); return !buildingAt(...q); })) return;
    if (kind === 0) { const q = at(l / 2, D / 2); box(q[0], y, q[1], l - 0.6, 0.28, D, a, "concrete", [1.15, 1.13, 1.08], "gravel"); for (let k = 0, m = Math.max(1, Math.round(l / 5)); k <= m; k++) { const c = at(0.6 + (l - 1.2) * k / m, D - 0.2); box(c[0], 0, c[1], 0.18, y, 0.18, a, "metal", [0.7, 0.7, 0.7]); } }
    else { const m = Math.max(1, Math.floor(l / 4.6)), w = kind === 3 ? (l - 0.5) / m : Math.min(3.6, l / m - 0.6); for (let k = 0; k < m; k++) { const u = (k + 0.5) * l / m, S = kind === 2 ? 6 : 1; for (let z = 0; z < S; z++) { const f = (v, d, yy) => { const c = at(u - w / 2 + w * v, d); return [c[0], yy, c[1], v, d / 8]; }, c = z % 2 ? [0.62, 0.6, 0.55] : COL; bucket("tarp").quad(f(z / S, 0, y + 0.55), f((z + 1) / S, 0, y + 0.55), f((z + 1) / S, D, y - 0.12), f(z / S, D, y - 0.12), [uy * 0.4, 0.9, -ux * 0.4], c); bucket("tarp").quad(f(z / S, D, y - 0.12), f((z + 1) / S, D, y - 0.12), f((z + 1) / S, D, y - 0.38), f(z / S, D, y - 0.38), [uy, 0, -ux], c); } } }
  }
  function spire(x, y, z, r, h) { const b = bucket("shingle"), c = [0.4, 0.44, 0.5]; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + TAU / 8, e = a + TAU / 4, m = a + TAU / 8; b.tri([x + Math.cos(a) * r * 1.41, y, z + Math.sin(a) * r * 1.41, 0, 0], [x + Math.cos(e) * r * 1.41, y, z + Math.sin(e) * r * 1.41, 0.5, 0], [x, y + h, z, 0.25, 1.5], [Math.cos(m) * 0.96, 0.28, Math.sin(m) * 0.96], c); } }
  function polyArea(p) { let a = 0; for (let i = 0, n = p.length / 2; i < n; i++) { const j = (i + 1) % n; a += p[2 * i] * p[2 * j + 1] - p[2 * j] * p[2 * i + 1]; } return a / 2; }

  // ---------------------------------------------------------------- signs
  let signTex; const signRow = new Map();
  const SIGN_COL = ["#c8281e", "#1d4f9e", "#e08a12", "#19683c", "#6d2a84", "#0f7f88", "#d9b21c", "#222428"];
  const signCol = nm => (SPOTS.LOOK[nm] || [SIGN_COL[hashS(nm) % SIGN_COL.length]])[0];
  function makeSigns() {
    const cells = new Map(), all = [];
    const add = (nm, x, y, b, max, pole) => { if (!signRow.has(nm)) { if (signRow.size >= 96) return; signRow.set(nm, signRow.size); } chunkAt(x, y).signs.push({ x: b ? b.cx : x, y: b ? b.cy : y, h: b ? b.h + 1.0 : 5, w: b ? clamp((b.bb[2] - b.bb[0]) * 0.62, 5, max) : max > 15 || pole ? max : 5, pole: !b, nm, row: signRow.get(nm) }); const c = chunkAt(x, y), q = c.signs[c.signs.length - 1]; q.big = nm in SPOTS.LOOK; q.px = x; q.py = y; q.b = buildingAt(x, y); all.push(q); };
    for (const [nm, x, y, max, pole] of SPOTS.SIGNS) { const b = pole ? null : buildingAt(x, y); if (b) b.signed = 1; add(nm, x, y, b, max, pole); }
    for (const p of [...MAP.pois].sort((a, b) => (parody(b) in SPOTS.LOOK) - (parody(a) in SPOTS.LOOK))) {      // the ones that matter get first pick of the spots
      const nm = parody(p); if (!nm || (/^memorial|:memorial|:parking/.test(p.k))) continue;
      const k = Math.round(p.x / 16) + "," + Math.round(p.y / 16); if (cells.has(k)) continue; cells.set(k, 1);
      let b = buildingAt(p.x, p.y);
      if (!b) { let bd = 28; for (const o of query(p.x - 28, p.y - 28, p.x + 28, p.y + 28, "buildings")) { const d = Math.hypot(o.cx - p.x, o.cy - p.y); if (d < bd) { bd = d; b = o; } } }
      const strip = b && b.bb[2] - b.bb[0] > 34 && !((SPOTS.LOOK[nm] || [])[3] > 20) && inPoly(p.x, p.y, b.p);      // strip malls: a sign over every door
      if (b && b.signed && !strip) continue; if (b && !strip) b.signed = 1;
      p.sign = nm; if (strip) add(nm, p.x, p.y, { cx: p.x, cy: p.y, h: b.h, bb: [0, 0, nm in SPOTS.LOOK ? 22 : 15] }, 15); else add(nm, p.x, p.y, b, nm in SPOTS.LOOK ? SPOTS.LOOK[nm][3] : 15);
    }
    const c = TEX.canvas(2048, 2048, (g, W) => {
      g.textAlign = "center"; g.textBaseline = "middle";
      for (const [nm, i] of signRow) {
        const x = (i % 4) * 512, y = Math.floor(i / 4) * 85, L = SPOTS.LOOK[nm], col = L ? L[0] : SIGN_COL[hashS(nm) % SIGN_COL.length], light = col === "#d9b21c";
        g.fillStyle = L ? L[2] : "#e9e4d6"; g.fillRect(x + 2, y + 2, 508, 81); g.fillStyle = col; g.fillRect(x + 8, y + 7, 496, 71);
        let fs = 68; g.font = `800 ${fs}px "Barlow Condensed", "Arial Narrow", sans-serif`; while (g.measureText(nm).width > 470) g.font = `800 ${--fs}px "Barlow Condensed", "Arial Narrow", sans-serif`;
        if (nm === "HELL") {                     // flames up from the bottom, wide letters
          for (let k = 0; k < 26; k++) { const fx = x + 18 + k * 18.4, fh = 22 + (hashS("f" + k) % 30); const gr = g.createLinearGradient(0, y + 78, 0, y + 78 - fh); gr.addColorStop(0, "#d81e08"); gr.addColorStop(1, "rgba(255,150,20,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(fx - 13, y + 78); g.quadraticCurveTo(fx - 8, y + 70 - fh * 0.4, fx + 3, y + 78 - fh); g.quadraticCurveTo(fx + 6, y + 66 - fh * 0.2, fx + 13, y + 78); g.fill(); }
          g.font = '900 74px "Barlow Condensed", Impact, sans-serif'; g.fillStyle = "#ffe9b0"; "HELL".split("").forEach((ch, k) => { g.fillText(ch, x + 106 + k * 100, y + 47); }); continue;
        }
        g.fillStyle = L ? L[1] : light ? "#1c1a14" : "#fff8e6"; g.fillText(nm, x + 256, y + 44);
      }
    });
    signTex = tex(c); signTex.wrapS = signTex.wrapT = THREE.ClampToEdgeWrapping;
    mats.sign = patch(new THREE.MeshStandardMaterial({ map: signTex, vertexColors: true, roughness: 0.6 }), { sign: 1 }); tw.sign = [1, 1];
    poleSigns(all); markLand(all);
  }
  // the tall ones out by the road, for whoever's driving. same name stacked on two or three lines so the letters can be big
  const landmarks = [], cell2 = new Map();
  function poleSigns(all) {
    const names = [...new Set(all.map(s => s.nm))].sort((a, b) => (b in SPOTS.LOOK) - (a in SPOTS.LOOK)); let x = 0, y = 0, was = 0;
    for (const nm of names) { const w = nm in SPOTS.LOOK ? 512 : 256; if (was && w !== was && x) { x = 0; y += was / 2; } was = w; if (y + w / 2 > 2048) break; cell2.set(nm, [x, y, w]); x += w; if (x >= 2048) { x = 0; y += w / 2; } }
    const c = TEX.canvas(2048, 2048, g => {
      g.textAlign = "center"; g.textBaseline = "middle";
      for (const [nm, [x, y, w]] of cell2) {
        const h = w / 2, k = w / 512, L = SPOTS.LOOK[nm], col = L ? L[0] : SIGN_COL[hashS(nm) % SIGN_COL.length], ink = L ? L[1] : col === "#d9b21c" ? "#1c1a14" : "#fff8e6", F = f => `${nm === "HELL" ? 900 : 800} ${f}px "Barlow Condensed", "Arial Narrow", sans-serif`;
        g.fillStyle = L ? L[2] : "#e9e4d6"; g.fillRect(x + 1, y + 1, w - 2, h - 2); g.fillStyle = col; g.fillRect(x + 9 * k, y + 9 * k, w - 18 * k, h - 18 * k);
        if (nm === "HELL") for (let i = 0; i < 22; i++) { const fx = x + 20 + i * 22.4, fh = 60 + hashS("f" + i) % 90, gr = g.createLinearGradient(0, y + h - 9, 0, y + h - 9 - fh); gr.addColorStop(0, "#d81e08"); gr.addColorStop(1, "rgba(255,150,20,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(fx - 15, y + h - 9); g.quadraticCurveTo(fx - 9, y + h - 20 - fh * 0.4, fx + 3, y + h - 9 - fh); g.quadraticCurveTo(fx + 7, y + h - 22 - fh * 0.2, fx + 15, y + h - 9); g.fill(); }
        // whichever way of breaking the name up gives the biggest letters
        const W = nm.split(" "), n = W.length; let best = [0, [nm]]; for (let m = 0; m < 1 << Math.min(5, n - 1); m++) { const l = [W[0]]; for (let i = 1; i < n; i++) if (m >> (i - 1) & 1) l.push(W[i]); else l[l.length - 1] += " " + W[i]; if (l.length > 3) continue; g.font = F(100); const f = Math.min(...l.map(t => (w - 44 * k) / g.measureText(t).width * 100), (h - 26 * k) / l.length / 0.86); if (f > best[0]) best = [f, l]; }
        const [f, l] = best, sp = Math.min(f * 0.92, (h - 20 * k) / l.length); g.font = F(f); g.fillStyle = nm === "HELL" ? "#ffe9b0" : ink; l.forEach((t, i) => g.fillText(t, x + w / 2, y + h / 2 + (i - (l.length - 1) / 2) * sp + f * 0.05));
      }
    });
    const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.sign2 = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.55 }), { sign: 1 }); tw.sign2 = [1, 1];
    const used = [];
    for (const s of all.sort((a, b) => b.big - a.big || (b.nm === "HELL") - (a.nm === "HELL") || (b.b ? Math.abs(polyArea(b.b.p)) : 0) - (a.b ? Math.abs(polyArea(a.b.p)) : 0))) {
      const hello = /^welcome to /.test(s.nm);
      if (!cell2.has(s.nm) || s.pole && hello) continue;
      const nr = [[150, 4], [110, 6], ...s.big ? [[240, 4], [220, 7]] : []].map(([d, k]) => nearestRoad(s.px, s.py, d, false, k)).find(q => q && q.s.r.c > 1 && q.s.r.c !== 5 && !(q.s.az > 0.3)); if (!nr) continue;
      const r = nr.s, L = Math.hypot(r.bx - r.ax, r.by - r.ay) || 1, ux = (r.bx - r.ax) / L, uy = (r.by - r.ay) / L, t0 = segT(s.px, s.py, r.ax, r.ay, r.bx, r.by) * L, side = (s.px - r.ax) * -uy + (s.py - r.ay) * ux > 0 ? 1 : -1, w = s.nm === "HELL" ? 15 : s.big ? 11 : 6.4, top = s.nm === "HELL" ? 21 : s.big ? 15 : 8.6;
      const edge = r.r.w / 2 + walkW(r.r); let at = null;
      for (const off of [w / 2 + 0.8, w / 4 + 1, 1.3]) { for (const d of [0, 9, -9, 18, -18, 28, -28, 40, -40, 55, -55, ...s.big ? [75, -75, 100, -100, 125, -125] : []]) { const o = (edge + off) * side, x = r.ax + ux * (t0 + d) - uy * o, y = r.ay + uy * (t0 + d) + ux * o; if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => buildingAt(x + a * 1.4, y + b * 1.4)) || !clearOfRoads(x, y, 0.5) || inWater(x, y) || [-0.5, 0.5].some(e => { const b = buildingAt(x - uy * w * e, y + ux * w * e); return b && b.h > top - w / 2 - 1; }) || used.some(q => Math.hypot(q[0] - x, q[1] - y) < (s.big && q[2] ? 14 : 22))) continue; at = [x, y]; break; } if (at) break; }
      if (!at) continue; used.push([...at, s.big]); s.at = { x: at[0], y: at[1], r: r.r, ux, uy, d: Math.hypot(at[0] - s.px, at[1] - s.py) }; chunkAt(...at).posts.push({ x: at[0], y: at[1], s: 1.5, ux, uy, w, top, nm: s.nm });
    }
  }
  // what the map labels. the way in is the street its tall sign is on, a little short of it so you see it when you land
  function markLand(all) {
    const l = all.filter(s => s.big && !/^welcome to /.test(s.nm)).sort((a, b) => (a.at ? a.at.d : 1e4) - (b.at ? b.at.d : 1e4));
    for (const s of l) { if (landmarks.some(q => q.n === s.nm && Math.hypot(q.x - s.px, q.y - s.py) < 400)) continue;
      const a = s.at; let k = a ? Math.max(6, a.r.c) : 6, q = a ? snapToRoad(a.x - a.ux * 38, a.y - a.uy * 38, 60, k) : snapToRoad(s.px, s.py, 200, k); if (a && q.r !== a.r) q = snapToRoad(a.x, a.y, 60, k); if (!a && Math.hypot(q.x - s.px, q.y - s.py) > 120) q = snapToRoad(s.px, s.py, 200, k = 7);
      landmarks.push({ n: s.nm, x: s.px, y: s.py, gx: q.x, gy: q.y, k, look: SPOTS.LOOK[s.nm] }); }
  }
  function poleSign(q) {
    const [cx, cy, cw] = cell2.get(q.nm), h = q.w / 2, y1 = q.top, y0 = y1 - h, u0 = cx / 2048, u1 = (cx + cw) / 2048, v1 = 1 - cy / 2048, v0 = 1 - (cy + cw / 2) / 2048, a = Math.atan2(q.ux, -q.uy), b = bucket("sign2"), T = 0.32;
    for (const k of [1, -1]) { const nx = q.ux * k, nz = q.uy * k, X = nz, Z = -nx, P = (e, y, u, v) => [q.x + X * e * q.w / 2 + nx * T, y, q.y + Z * e * q.w / 2 + nz * T, u, v]; b.quad(P(-1, y0, u0, v0), P(1, y0, u1, v0), P(1, y1, u1, v1), P(-1, y1, u0, v1), [nx, 0, nz], WHITE); }
    box(q.x, y0 - 0.12, q.y, q.w + 0.2, h + 0.24, T * 1.9, a, "metal", [0.34, 0.34, 0.36]);
    for (const e of q.w > 9 ? [-0.3, 0.3] : [0]) box(q.x - q.uy * e * q.w, 0, q.y + q.ux * e * q.w, q.w > 9 ? 0.5 : 0.34, y0, q.w > 9 ? 0.5 : 0.34, a, "metal", [0.55, 0.55, 0.57]);
  }
  const hashS = s => { let h = 7; for (const c of s) h = (h * 33 + c.charCodeAt(0)) | 0; return Math.abs(h); };
  function sign(s) {
    const w = s.w, t = w * 0.166, u = (s.row % 4) * 0.25, v = 1 - (Math.floor(s.row / 4) + 1) * 85 / 2048, dv = 85 / 2048, y0 = s.h, up = t * 0.62, bk = t * 0.78, z = s.y + bk / 2, b = bucket("sign");
    b.quad([s.x - w / 2, y0, z, u, v], [s.x + w / 2, y0, z, u + 0.25, v], [s.x + w / 2, y0 + up, z - bk, u + 0.25, v + dv], [s.x - w / 2, y0 + up, z - bk, u, v + dv], [0, 0.78, 0.62], WHITE);
    { const q = (e, y, d) => [s.x + e * w / 2, y, z - d - 0.06, u + 0.02, v + 0.02]; b.quad(q(-1, y0, 0), q(1, y0, 0), q(1, y0 + up, bk), q(-1, y0 + up, bk), [0, -0.78, -0.62], [0.12, 0.12, 0.12]); }
    // and flat on the walls, over the doors, where a driver looks
    if (s.b && !s.pole) {
      const p = s.b.p, n = p.length / 2, H = s.b.h, E = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = p[2 * i], ay = p[2 * i + 1], dx = p[2 * j] - ax, dy = p[2 * j + 1] - ay, l = Math.hypot(dx, dy); if (l < 6) continue; const tt = clamp(((s.px - ax) * dx + (s.py - ay) * dy) / l / l, 0, 1), W = Math.min(l * 0.82, s.big ? 24 : 13, (H + 0.8) * 3.4); let nx = dy / l, ny = -dx / l; const mx = ax + dx / 2, my = ay + dy / 2; if (buildingAt(mx + nx * 0.4, my + ny * 0.4) === s.b) { nx = -nx; ny = -ny; } const strip = s.x !== s.b.cx, t = strip ? clamp(tt, W / 2 / l, 1 - W / 2 / l) : 0.5, x = ax + dx * t, y = ay + dy * t; if (buildingAt(x + nx * 4, y + ny * 4)) continue; E.push({ x, y, nx, ny, W, d: strip ? Math.hypot(ax + dx * tt - s.px, ay + dy * tt - s.py) : -l }); }
      E.sort((a, b) => a.d - b.d); const done = []; for (const e of E) { if (done.length >= (s.x !== s.b.cx ? 1 : 4)) break; if (done.some(q => q.nx * e.nx + q.ny * e.ny > 0.5)) continue; done.push(e); const h = e.W * 0.166, y0 = Math.max(2.6, H - h * 0.45), X = e.ny, Z = -e.nx, P = (k, y, uu, vv, o) => [e.x + X * k * e.W / 2 + e.nx * o, y, e.y + Z * k * e.W / 2 + e.ny * o, uu, vv];
        b.quad(P(-1, y0, u, v, 0.42), P(1, y0, u + 0.25, v, 0.42), P(1, y0 + h, u + 0.25, v + dv, 0.42), P(-1, y0 + h, u, v + dv, 0.42), [e.nx, 0, e.ny], WHITE); box(e.x + e.nx * 0.2, y0 - 0.06, e.y + e.ny * 0.2, e.W + 0.12, h + 0.12, 0.38, Math.atan2(Z, X), "metal", [0.3, 0.3, 0.32]); }
    }
    for (const k of [-0.4, 0.4]) box(s.x + w * k, s.pole ? 0 : y0 - 1, z - bk * 0.7, 0.16, (s.pole ? y0 : 1) + up * 0.6, 0.16, 0, "metal", [0.4, 0.4, 0.4]);
  }

  // ---------------------------------------------------------------- trees, lamps, street furniture
  const GREENS = { oak: [[0.2, 0.3, 0.1], [0.16, 0.26, 0.09], [0.26, 0.32, 0.11], [0.3, 0.3, 0.1]], pine: [[0.12, 0.22, 0.1], [0.15, 0.24, 0.1], [0.1, 0.19, 0.09]], palm: [[0.25, 0.35, 0.12]], bush: [[0.17, 0.27, 0.09], [0.24, 0.3, 0.12], [0.5, 0.16, 0.26]] };
  function clearOfRoads(x, y, pad) { for (const s of query(x - pad, y - pad, x + pad, y + pad, "segs")) { const w = s.r.w / 2 + pad + (walkW(s.r) ? 1.4 : 0); if (segDist2(x, y, s.ax, s.ay, s.bx, s.by) < w * w) return false; } return true; }
  let urban = null;                              // coarse "is this pavement" grid, also a texture
  function urbanAt(x, y) { if (PHOTO.on) return PHOTO.paved(x, y); const u = (x - urban.x) / urban.w * urban.n | 0, v = (y - urban.y) / urban.h * urban.n | 0; return u < 0 || v < 0 || u >= urban.n || v >= urban.n ? 0 : urban.d[(v * urban.n + u) * 4] / 255; }
  function makeUrban() {
    const B = MAP.bounds, n = 1024, w = B[2] - B[0], h = B[3] - B[1], X = x => (x - B[0]) / w * n, Z = y => (y - B[1]) / h * n;
    const c = TEX.canvas(n, n, g => {
      g.fillStyle = "#000"; g.fillRect(0, 0, n, n);
      const poly = p => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(X(p[i]), Z(p[i + 1])); g.fill(); };
      g.fillStyle = "#999"; for (const a of MAP.areas) if (a.k === "com") poly(a.p); g.fillStyle = "#555"; for (const a of MAP.areas) if (a.k === "ind") poly(a.p);
      g.fillStyle = "rgba(255,255,255,.5)"; for (const b of MAP.buildings) if (b.t === 1 || b.t === 2 || b.t === 3) { const r = Math.min(4, 1 + Math.sqrt(Math.abs(polyArea(b.p))) / 26); g.beginPath(); g.arc(X(b.cx), Z(b.cy), r, 0, 7); g.fill(); }
      const cx = X(60), cz = Z(120), gr = g.createRadialGradient(cx, cz, 10, cx, cz, 46); gr.addColorStop(0, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(cx - 50, cz - 50, 100, 100);
      g.fillStyle = "#000"; for (const a of MAP.areas) if (a.k === "park" || a.k === "pitch" || a.k === "cem") poly(a.p);
      g.filter = "blur(1.2px)"; g.drawImage(g.canvas, 0, 0); g.filter = "none";
    });
    urban = { x: B[0], y: B[1], w, h, n, d: c.getContext("2d").getImageData(0, 0, n, n).data };
    const t = new THREE.CanvasTexture(c); t.flipY = false; U.uUrban.value = t; U.uUrbanB.value.set(B[0], B[1], w, h);
  }
  function scatter(c) {
    const R = rng(c.i * 7349 + c.j * 1931 + 5), x0 = c.i * CH, y0 = c.j * CH; c.trees = []; c.props = []; c.lamps = []; c.fences = [];
    const byPost = (x, y) => near(x, y, 50, 1).some(q => q.posts.some(p => Math.abs((p.x - x) * p.ux + (p.y - y) * p.uy) < (p.w > 9 ? 48 : 9) && Math.abs((p.x - x) * p.uy - (p.y - y) * p.ux) < p.w * 0.6 + 2));      // nobody plants a tree in front of their own sign
    const areas = query(x0, y0, x0 + CH, y0 + CH, "areas").filter(a => a.k === "wood" || a.k === "park" || a.k === "pitch" || a.k === "lot" || a.k === "farm" || a.k === "ind");
    const kindAt = (x, y) => { let k = ""; for (const a of areas) if (x > a.bb[0] && x < a.bb[2] && y > a.bb[1] && y < a.bb[3] && inPoly(x, y, a.p)) { k = a.k; if (k === "lot" || k === "pitch") return k; } return k; };
    const wild = c.blds.length < 3;
    // the real ones, each where the laser scan saw it and as tall as it was
    if (PHOTO.on) for (const [kind, x, y, h] of PHOTO.trees(c.i, c.j, CH)) { if (buildingAt(x, y) || !clearOfRoads(x, y, 0.1) || byPost(x, y)) continue; c.trees.push({ k: kind, x, y, a: R() * TAU, s: h / (kind === "pine" ? 12.2 : 7.4), col: GREENS[kind][R() * GREENS[kind].length | 0] }); }
    else for (let i = 0, n = wild ? 230 : 150; i < n; i++) {
      const x = x0 + R() * CH, y = y0 + R() * CH, t = R(), k = kindAt(x, y), ur = urbanAt(x, y);
      if (k === "lot" || k === "pitch" || k === "farm" || (c.auto && c.auto.some(q => Math.abs(q[0] - x) < 13 && Math.abs(q[1] - y) < 13))) continue;
      const p = k === "wood" ? 1 : k === "ind" ? 0.06 : wild && !k ? 0.75 : ur > 0.42 ? 0.22 : k === "park" ? 0.34 : 0.5; if (R() > p) continue;
      if (!clearOfRoads(x, y, 1.9) || buildingAt(x, y) || buildingAt(x + 2.5, y) || buildingAt(x - 2.5, y) || buildingAt(x, y + 2.5) || buildingAt(x, y - 2.5) || inWater(x, y)) continue;
      const kind = ur > 0.42 ? (t < 0.6 ? "palm" : "oak") : wild || k === "wood" ? (t < 0.62 ? "pine" : "oak") : t < 0.24 ? "pine" : t < 0.31 ? "palm" : "oak";
      c.trees.push({ k: kind, x, y, a: R() * TAU, s: 0.72 + R() * (kind === "pine" ? 0.75 : 0.62), col: GREENS[kind][R() * GREENS[kind].length | 0] });
    }
    for (const b of c.blds) if (b.t === 0) for (let i = 0; i < 4; i++) { const n = b.p.length / 2, e = R() * n | 0, f = (e + 1) % n, t = R(), dx = b.p[2 * f] - b.p[2 * e], dy = b.p[2 * f + 1] - b.p[2 * e + 1], l = Math.hypot(dx, dy) || 1, x = lerp(b.p[2 * e], b.p[2 * f], t) + dy / l * 1.1, y = lerp(b.p[2 * e + 1], b.p[2 * f + 1], t) - dx / l * 1.1; if (clearOfRoads(x, y, 0.8) && !buildingAt(x, y)) c.trees.push({ k: "bush", x, y, a: R() * TAU, s: 0.7 + R() * 0.6, col: GREENS.bush[R() * 10 < 8 ? R() * 2 | 0 : 2] }); }
    const prop = (k, x, y, z, a, col) => c.props.push({ k, x, y, z, a, col, hit: 0 });
    for (const s of c.segs) {
      const r = s.r; if (r.c > 6 || r.c === 5) continue; prepRoad(r);
      const L = Math.hypot(s.bx - s.ax, s.by - s.ay), ux = (s.bx - s.ax) / L, uy = (s.by - s.ay) / L, d0 = r._d[s.i], gap = r.c === 6 ? 60 : r.c <= 1 ? 46 : 34;
      const place = (step, phase, off, f) => { for (let k = Math.ceil((d0 - phase) / step); k * step + phase < d0 + L; k++) { const t = k * step + phase - d0; if (t < 0) continue; const side = (k & 1 ? 1 : -1), o = side * (r.w / 2 + off), x = s.ax + ux * t - uy * o, y = s.ay + uy * t + ux * o, z = lerp(s.az, s.bz, t / L); if (nearSegOther(x, y, r)) continue; f(x, y, z, side, k); } };
      place(gap, 9, 0.7, (x, y, z, side) => { const a = Math.atan2(uy * side, ux * side); prop("lamp", x, y, z, a, 0x55585c); c.lamps.push({ x: x + Math.sin(a) * 2.2, y: y - Math.cos(a) * 2.2, z: z + 7.7, col: r.c <= 1 ? 1 : 0 }); });
      if (r.z && (s.az > 0.3 || s.bz > 0.3)) continue;
      if (walkW(r)) {
        place(95, 22, 1.0, (x, y) => prop("hydrant", x, y, 0, 0, k3(x, y) % 3 ? 0xc22a1c : 0xd8b21e));
        if (r.c !== 6) { place(70, 48, 1.8, (x, y, z, side) => { if (urbanAt(x, y) > 0.35) prop("bench", x, y, 0, Math.atan2(uy * side, ux * side), 0xffffff); }); place(58, 35, 1.7, (x, y) => { if (urbanAt(x, y) > 0.35) prop("bin", x, y, 0, 0, 0x2f4a3a); }); }
      }
    }
    for (const b of c.blds) {
      if (b.drive && k3(b.cx, b.cy) % 2) { const nr = nearestRoad(b.drive.x, b.drive.y, 30, false, 6); if (nr) { const t = segT(b.drive.x, b.drive.y, nr.s.ax, nr.s.ay, nr.s.bx, nr.s.by), x = lerp(nr.s.ax, nr.s.bx, t), y = lerp(nr.s.ay, nr.s.by, t), d = Math.hypot(b.drive.x - x, b.drive.y - y) || 1, q = nr.s.r.w / 2 + 1.1; prop("mailbox", x + (b.drive.x - x) / d * q - (b.drive.y - y) / d * 2.4, y + (b.drive.y - y) / d * q + (b.drive.x - x) / d * 2.4, 0, b.drive.a, [0x26292c, 0xd8d6cf, 0x7c1417][k3(b.cx, b.cy) % 3]); } }
      if (b.t === 1 && R() < 0.5) { const x = b.bb[0] - 1.6, y = lerp(b.bb[1], b.bb[3], R()); if (clearOfRoads(x, y, 1) && !buildingAt(x, y)) prop("dumpster", x, y, 0, Math.PI / 2, [0x1f5136, 0x27466e, 0x4a4d50][R() * 3 | 0]); }
    }
    // light off the buildings: shop fronts, a porch light on most houses, one over the back door everywhere else, and whatever color the sign is
    for (const b of c.blds) { const p = b.p, n = p.length / 2, st = b.t || 0; let left = st === 0 ? 1 : 7; for (let e = R() * n | 0, i = 0; i < n && left; i++, e = (e + 1) % n) { const f = (e + 1) % n, dx = p[2 * f] - p[2 * e], dy = p[2 * f + 1] - p[2 * e + 1], l = Math.hypot(dx, dy); if (l < (st === 0 ? 2.5 : 5) || R() < 0.25) continue; const m = Math.min(left, st === 0 ? 1 : Math.max(1, Math.round(l / (st === 1 ? 8 : 20))));
      for (let k = 0; k < m; k++) { const t = (k + 0.5) / m, x = p[2 * e] + dx * t + dy / l * 1.1, y = p[2 * e + 1] + dy * t - dx / l * 1.1; if (buildingAt(x, y)) continue; left--; const cool = R() < 0.35; c.lamps.push({ x, y, z: 2.7, wall: st === 1 ? 15 : 9, rgb: st === 1 ? (cool ? [1.0, 1.15, 1.25] : [1.5, 1.05, 0.55]) : cool ? [0.75, 0.85, 0.95] : [1.0, 0.68, 0.32] }); } } }
    for (const s of c.signs) { const q = new THREE.Color(signCol(s.nm)); const m = Math.max(q.r, q.g, q.b, 0.1); c.lamps.push({ x: s.x, y: s.y + 1.5, z: s.h, wall: 15, sign: 1, rgb: [q.r / m * 1.7 + 0.25, q.g / m * 1.7 + 0.25, q.b / m * 1.7 + 0.25] }); }
    for (const q of c.poles || []) prop("powerpole", q.x, q.y, 0, q.a, 0xffffff);
    for (const [x, y, a] of c.lotLamps || []) { prop("lotlamp", x, y, 0, a, 0x55585c); for (const k of [-1, 1]) c.lamps.push({ x: x - Math.sin(a) * 1.2 * k, y: y + Math.cos(a) * 1.2 * k, z: 8.6, wall: 24, lot: 1, rgb: [0.95, 0.86, 0.68] }); }
    for (const [x, y, a] of c.carts || []) prop("cart", x, y, 0, a, 0xc02a1e);
    { const Q = rng(c.i * 131 + c.j * 9176 + 2); for (const b of c.blds) yard(c, b, prop, Q); }
    if (ck(YARD.AT.x, YARD.AT.y) === c.k) YARD.place(c, prop); SPOTS.place(c, prop); clutter(c, prop);
    for (const s of MAP._stops.get(c.k) || []) {
      const nr = nearestRoad(s[0], s[1], 6, false, 6); if (!nr || nr.s.az > 0.3) continue;
      const u = Math.atan2(nr.s.by - nr.s.ay, nr.s.bx - nr.s.ax), o = nr.s.r.w / 2 + 0.7; prop("stop", s[0] - Math.sin(u) * o, s[1] + Math.cos(u) * o, 0, u + Math.PI / 2, 0xb3140f);
    }
    // parking: a car in some of the driveways and some of the stalls
    c.spots = c.autoSpots || [];
    for (const b of c.blds) if (b.drive && R() < 0.62) c.spots.push(b.drive);
    c.spots.push(...c.lotSpots || []);
    for (const s of c.spots) s.used = false;
  }
  const k3 = (x, y) => Math.abs(Math.round(x * 3.7 + y * 9.1));
  function nearSegOther(x, y, r) { for (const s of query(x, y, x, y, "segs")) if (s.r !== r && s.r.c <= 7 && segDist2(x, y, s.ax, s.ay, s.bx, s.by) < (s.r.w / 2 + 1.2) ** 2) return true; return false; }

  // rows of stalls in the lots the map does know about. tries a few layouts and keeps whichever fits the most cars
  function layout(a) {
    const p = a.p, n = p.length / 2; let best = [], bl = 0, ang = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Math.hypot(p[2 * j] - p[2 * i], p[2 * j + 1] - p[2 * i + 1]); if (l > bl) { bl = l; ang = Math.atan2(p[2 * j + 1] - p[2 * i + 1], p[2 * j] - p[2 * i]); } }
    const cx = (a.bb[0] + a.bb[2]) / 2, cy = (a.bb[1] + a.bb[3]) / 2, H = Math.hypot(a.bb[2] - a.bb[0], a.bb[3] - a.bb[1]) / 2, big = H > 160;
    for (const an of [ang, ang + Math.PI / 2]) { const c = Math.cos(an), s = Math.sin(an); for (let o = 0; o < 18; o += big ? 4.25 : 2.1) { const l = []; for (let g = Math.floor(-H / 18); g * 18 < H; g++) for (const [dv, f] of [[2.5, 0], [14.5, Math.PI]]) { const v = g * 18 + o + dv; for (let k = Math.floor(-H / 2.75); k * 2.75 < H; k++) { const u = k * 2.75, x = cx + u * c - v * s, y = cy + u * s + v * c, fx = -s * 2, fy = c * 2; if (!inPoly(x + fx, y + fy, p) || !inPoly(x - fx, y - fy, p) || buildingAt(x, y) || !clearOfRoads(x, y, 1.9) || inWater(x, y)) continue; l.push({ x, y, a: an + f, g: g + "," + f, k, row: dv }); } } if (l.length > best.length * 1.04) best = l; } }
    return best.filter(q => !buildingAt(q.x + 1.6, q.y) && !buildingAt(q.x - 1.6, q.y) && !buildingAt(q.x, q.y + 1.6) && !buildingAt(q.x, q.y - 1.6) && clearOfRoads(q.x - Math.sin(q.a) * 2.2, q.y + Math.cos(q.a) * 2.2, 0.2) && clearOfRoads(q.x + Math.sin(q.a) * 2.2, q.y - Math.cos(q.a) * 2.2, 0.2));
  }
  const line2 = (x, y, a, w, l, col, mat = "paint", h = Y.paint - 0.06) => { const c = Math.cos(a), s = Math.sin(a), P = (u, v, tu, tv) => [x + u * c - v * s, h, y + u * s + v * c, tu, tv]; bucket(mat).quad(P(-w / 2, -l / 2, 0, 0), P(w / 2, -l / 2, 1, 0), P(w / 2, l / 2, 1, 1), P(-w / 2, l / 2, 0, 1), UP, col); };
  function lots(c) {
    const X0 = c.i * CH, Y0 = c.j * CH, first = !c.lotSpots, R = rng(c.i * 517 + c.j * 77 + 1); if (first) { c.lotSpots = []; c.lotLamps = c.lotLamps0 || []; }
    for (const a of query(X0, Y0, X0 + CH, Y0 + CH, "areas")) { if (a.k !== "lot") continue; if (!a.st) { a.st = layout(a); a.has = new Set(a.st.map(q => q.g + "," + q.k)); }
      for (const q of a.st) { if (q.x < X0 || q.x >= X0 + CH || q.y < Y0 || q.y >= Y0 + CH) continue; const ca = Math.cos(q.a), sa = Math.sin(q.a), t = R(), W = [0.6, 0.6, 0.56];
        line2(q.x - ca * 1.375, q.y - sa * 1.375, q.a, 0.1, 4.9, W); if (!a.has.has(q.g + "," + (q.k + (q.row < 9 ? 1 : -1)))) line2(q.x + ca * 1.375, q.y + sa * 1.375, q.a, 0.1, 4.9, W);
        if (t < 0.75) line2(q.x + (R() - 0.5) * 0.7 + sa * 0.8, q.y - ca * 0.8 + (R() - 0.5) * 0.7, q.a, 1 + R(), 1.6 + R() * 1.4, [0.25 + R() * 0.45, 0, 0], "stain", Y.paint - 0.07);
        if (!first) continue; if (R() < 0.42) c.lotSpots.push({ x: q.x, y: q.y, a: q.a }); if (q.row < 9 && q.k % 11 === 0) c.lotLamps.push([q.x + sa * 2.5 - ca * 1.375, q.y - ca * 2.5 - sa * 1.375, q.a]);
        if (R() < 0.02) c.carts = [...(c.carts || []), [q.x + ca, q.y + sa, R() * 7]]; } }
  }

  // ---------------------------------------------------------------- power lines
  // poles go down one side of the street, and the wires find the next pole even when the street changes names
  let poles = null; const pg = new Map(), PC = 40;
  const polesNear = (x, y, r) => { const l = []; for (let i = Math.floor((x - r) / PC); i <= Math.floor((x + r) / PC); i++) for (let j = Math.floor((y - r) / PC); j <= Math.floor((y + r) / PC); j++) { const c = pg.get(i + "," + j); if (c) l.push(...c); } return l; };
  function planPoles() {
    poles = [];
    for (const r of MAP.roads) { if (!(r.c === 6 || r.c === 4 || r.c === 3 || r.c === 2)) continue; prepRoad(r); const T = r._d[r._d.length - 1]; if (T < 24) continue; const n = Math.max(1, Math.round(T / 44)); let last = null;
      for (let k = 0; k < n; k++) { const d = (k + 0.5) * T / n; let i = 0; while (r._d[i + 1] < d) i++; const t = (d - r._d[i]) / (r._d[i + 1] - r._d[i]), ax = r.p[2 * i], ay = r.p[2 * i + 1], ux = r.p[2 * i + 2] - ax, uy = r.p[2 * i + 3] - ay, L = Math.hypot(ux, uy) || 1; let nx = -uy / L, ny = ux / L; if (nx + ny * 1.3 < 0) { nx = -nx; ny = -ny; }
        const o = r.w / 2 + walkW(r) + 0.9, x = ax + ux * t + nx * o, y = ay + uy * t + ny * o; if ((r.z && (r.z[i] > 0.2 || r.z[i + 1] > 0.2)) || (x > 60 && x < 1350 && y > 20 && y < 1100) || buildingAt(x, y) || nearSegOther(x, y, r) || inWater(x, y)) { last = null; continue; }
        const g = Math.floor(x / PC) + "," + Math.floor(y / PC); if (polesNear(x, y, 14).some(q => Math.hypot(q.x - x, q.y - y) < 14)) { last = null; continue; }
        const q = { x, y, a: Math.atan2(uy, ux) + Math.PI / 2, ux: ux / L, uy: uy / L, to: [], n: 0 }; poles.push(q); if (!pg.has(g)) pg.set(g, []); pg.get(g).push(q); if (last && Math.hypot(last.x - x, last.y - y) < 62) { last.to.push(q); last.n++; q.n++; } last = q; } }
    for (const q of poles) if (q.n < 2) { let b = null, bd = 68; for (const o of polesNear(q.x, q.y, 68)) { if (o === q || o.n > 2 || q.to.includes(o) || o.to.includes(q)) continue; const d = Math.hypot(o.x - q.x, o.y - q.y), al = Math.abs((o.x - q.x) * q.ux + (o.y - q.y) * q.uy) / d; if (al > 0.97 && Math.abs(Math.sin(o.a - q.a)) < 0.5 && d < bd) { bd = d; b = o; } } if (b) { q.to.push(b); q.n++; b.n++; } }
  }
  function wires(c) {
    if (!poles) planPoles(); const X0 = c.i * CH, Y0 = c.j * CH, P = []; const run = (a, b, sag, n = 7) => { let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)]; P.push(...p, ...q); p = q; } };
    const mine = polesNear(X0 + CH / 2, Y0 + CH / 2, CH / 2).filter(q => q.x >= X0 && q.x < X0 + CH && q.y >= Y0 && q.y < Y0 + CH); c.poles = mine;
    for (const q of mine) for (const o of q.to) { const f = Math.cos(q.a - o.a) < 0 ? -1 : 1; for (const k of [-1.15, 0.5, 1.15]) run([q.x + Math.cos(q.a) * k, 9.43, q.y + Math.sin(q.a) * k], [o.x + Math.cos(o.a) * k * f, 9.43, o.y + Math.sin(o.a) * k * f], 0.9); for (const h of [6.4, 6.6]) run([q.x, h, q.y], [o.x, h, o.y], 1.1); }
    for (const b of c.blds) { if (b.t > 1 || b.p.length < 6) continue; let w = null, bd = 42; for (const q of polesNear(b.cx, b.cy, 42)) { const d = Math.hypot(q.x - b.cx, q.y - b.cy); if (d < bd) { bd = d; w = q; } } if (!w) continue; let e = null, ed = 1e9; for (let i = 0; i < b.p.length; i += 2) { const d = Math.hypot(b.p[i] - w.x, b.p[i + 1] - w.y); if (d < ed) { ed = d; e = [b.p[i], b.h + 0.3, b.p[i + 1]]; } } run([w.x, 8, w.y], e, 0.5, 5); }
    if (P.length) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.LineSegments(g, mats.wire); m.matrixAutoUpdate = false; m.castShadow = true; m.renderOrder = 4; scene.add(m); c.meshes.push(m); }
  }

  // ---------------------------------------------------------------- back yards
  function yard(c, b, prop, R) {
    if (b.t !== 0 || Math.hypot(b.cx - YARD.AT.x, b.cy - YARD.AT.y) < 48) return; const area = Math.abs(polyArea(b.p)); if (area < 65 || area > 420) return;
    const nr = nearestRoad(b.cx, b.cy, 60, false, 6); if (!nr || nr.s.az > 0.3) return; const s = nr.s, l = Math.hypot(s.bx - s.ax, s.by - s.ay) || 1, ux = (s.bx - s.ax) / l, uy = (s.by - s.ay) / l; let vx = -uy, vy = ux; if ((b.cx - s.ax) * vx + (b.cy - s.ay) * vy < 0) { vx = -vx; vy = -vy; }      // u runs along the street, v runs away from it
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let i = 0; i < b.p.length; i += 2) { const dx = b.p[i] - b.cx, dy = b.p[i + 1] - b.cy, u = dx * ux + dy * uy, v = dx * vx + dy * vy; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const at = (u, v) => [b.cx + u * ux + v * vx, b.cy + u * uy + v * vy], open = (x, y) => !buildingAt(x, y) && clearOfRoads(x, y, 0.6) && !inWater(x, y), ang = Math.atan2(uy, ux);
    const reach = (u, v, du, dv, max) => { let d = 0; while (d < max) { const [x, y] = at(u + du * (d + 0.6), v + dv * (d + 0.6)); if (!clearOfRoads(x, y, 0.8) || inWater(x, y)) return d; const o = buildingAt(x, y); if (o && o !== b) return Math.max(0, d / 2 - 0.1); d += 0.6; } return max; };
    const mid = (v0 + v1) / 2, L = u0 - Math.min(reach(u0, mid, -1, 0, 9), 5.5), RR = u1 + Math.min(reach(u1, mid, 1, 0, 9), 5.5), D = v1 + Math.min(reach((u0 + u1) / 2, v1, 0, 1, 26), 13), vf = mid + 0.8; if (D - v1 < 3.5) return; if (D - v1 > 6 && RR - L > 9) (c.yards = c.yards || []).push({ at, L: L + 1.2, R: RR - 1.2, v0: v1 + 1.2, v1: D - 1.2, ang });
    const paved = PHOTO.on ? [at(L + 1, D - 1), at(RR - 1, D - 1), at((L + RR) / 2, D - 2)].filter(q => PHOTO.paved(...q)).length : 0; if (paved > 1) return;
    const col = [0x6f5a45, 0x7d7468, 0x8a6a48, 0x5d5148, 0x94897a][R() * 5 | 0], clear = (x, y) => !c.trees.some(t => t.k !== "bush" && Math.abs(t.x - x) < 0.5 && Math.abs(t.y - y) < 0.5);
    if (R() < 0.68) { const wall = (a, d) => { const len = Math.hypot(d[0] - a[0], d[1] - a[1]), n = Math.round(len / 2.4); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = lerp(a[0], d[0], t), y = lerp(a[1], d[1], t); if (R() < 0.03 || !open(x, y) || !clear(x, y) || (c.fences.length && c.fences.some(f => Math.abs(f.x - x) < 1.1 && Math.abs(f.y - y) < 1.1))) continue; c.fences.push({ k: "fence", x, y, z: 0, a: Math.atan2(d[1] - a[1], d[0] - a[0]), col, hit: 0, pr: (R() - 0.5) * 0.05, s: 1 }); } };
      wall(at(L, vf), at(L, D)); wall(at(L, D), at(RR, D)); wall(at(RR, D), at(RR, vf)); wall(at(L, vf), at(u0, vf)); wall(at(u1, vf), at(RR, vf)); }
    const put = (k, u, v, a, col, r) => { const [x, y] = at(u, v); if (u - r < L + 0.3 || u + r > RR - 0.3 || v + r > D - 0.3 || v - r < v1 + 0.5) return false; for (const [i, j] of [[r, 0], [-r, 0], [0, r], [0, -r]]) if (!open(x + i, y + j)) return false; if (c.trees.some(t => t.k !== "bush" && Math.hypot(t.x - x, t.y - y) < r + 0.4) || c.props.some(q => Math.hypot(q.x - x, q.y - y) < r + 1.6)) return false; prop(k, x, y, 0, a, col); return true; };
    const rv = r => v1 + 0.6 + r + R() * Math.max(0, D - v1 - 1 - 2 * r), ru = r => L + 0.4 + r + R() * Math.max(0, RR - L - 0.8 - 2 * r);
    if (R() < 0.42) { const k = R() < 0.5 ? L + 2.4 : RR - 2.4; put("shed", k, D - 2.6, ang, [0x8c8576, 0x6d3b30, 0x4f5f58, 0xa49a86][R() * 4 | 0], 2); }
    if (R() < 0.24) put("tramp", ru(2.3), rv(2.3), 0, 0x1d4f9e, 2.3); else if (R() < 0.18) put("pool", ru(2.8), rv(2.8), 0, 0x2f9fb8, 2.8);
    if (R() < 0.8) { const k = R() < 0.5 ? u0 - 0.9 : u1 + 0.9, [x, y] = at(k, lerp(mid, v1, 0.6)); if (open(x, y)) prop("ac", x, y, 0, ang, 0x8e9087); }
    if (R() < 0.12) { const [x, y] = at(R() < 0.5 ? L + 1.6 : RR - 1.6, v0 + 1); if (open(x, y) && open(x + ux * 1.3, y + uy * 1.3) && open(x - ux * 1.3, y - uy * 1.3) && open(x + vx * 2.8, y + vy * 2.8) && open(x - vx * 2.8, y - vy * 2.8)) prop("boat", x, y, 0, Math.atan2(-vx, vy), [0xb8bcc0, 0x2f5f86, 0x5b6a4a][R() * 3 | 0]); }
    if (b.drive && R() < 0.6) { const t = nr.s.r.w / 2 + walkW(nr.s.r) + 0.9, q = (b.drive.x - s.ax) * ux + (b.drive.y - s.ay) * uy, x = s.ax + ux * (q + 2.2) + vx * t, y = s.ay + uy * (q + 2.2) + vy * t; if (!buildingAt(x, y) && clearOfRoads(x, y, 0.1)) prop("trash", x, y, 0, ang + (R() - 0.5) * 0.7, R() < 0.5 ? 0x23452f : 0x27364f); }
  }

  // osm leaves a lot of downtown blank. in real life it's parking, so any open patch of pavement gets stalls
  function pave(c) {
    const real = PHOTO.on;
    const R = rng(c.i * 991 + c.j * 4817 + 3), first = !c.auto; if (first) c.auto = [];
    const taken = [];
    for (let gx = 0; gx < 25; gx++) for (let gy = 0; gy < 25; gy++) {
      const x = (c.i + (gx + 0.5) / 25) * CH, y = (c.j + (gy + 0.5) / 25) * CH; if (urbanAt(x, y) < 0.5 ) continue;
      const nr = nearestRoad(x, y, 60, false, 6); if (!nr || nr.s.az > 0.2) continue;
      const a = Math.atan2(nr.s.by - nr.s.ay, nr.s.bx - nr.s.ax), ca = Math.cos(a), sa = Math.sin(a), P = (u, v) => [x + u * ca - v * sa, y + u * sa + v * ca], hw = 9, hl = 8; let ok = !taken.some(t => Math.hypot(t[0] - x, t[1] - y) < 19);
      for (let u = -1; u <= 1 && ok; u += 0.5) for (let v = -1; v <= 1 && ok; v++) { const [qx, qy] = P(u * (hw + 0.5), v * (hl + 0.5)); if (buildingAt(qx, qy) || !clearOfRoads(qx, qy, 0.4) || urbanAt(qx, qy) < 0.4) ok = false; }
      if (!ok || inWater(x, y) || query(x, y, x, y, "areas").some(q => (q.k === "park" || q.k === "lot" || q.k === "pitch" || q.k === "cem") && inPoly(x, y, q.p))) continue;
      taken.push([x, y]); const V = (u, v) => { const [qx, qy] = P(u, v); return [qx, Y.lot, qy, (u + hw) / 6, -(v + hl) / 16]; }, t = 0.86 + R() * 0.3;
      if (real) { if (R() > 0.92) continue; for (let k = 0; k <= 6; k++) for (const v of [2.4, 8.4]) bucket("paint").quad(...[[-0.05, -2.4], [0.05, -2.4], [0.05, 2.4], [-0.05, 2.4]].map(q => { const p = V(-hw + k * 3 + q[0], -hl + v + q[1]); p[1] = Y.paint - 0.06; return p; }), UP, [0.55, 0.55, 0.52]); for (let k = 0; k < 6; k++) for (const v of [2.4, 8.4]) if (R() < 0.7) { const [qx, qy] = P(-hw + 1.5 + k * 3 + (R() - 0.5) * 0.7, -hl + v + (R() - 0.5)); line2(qx, qy, a, 1 + R(), 1.4 + R() * 1.4, [0.25 + R() * 0.45, 0, 0], "stain", Y.paint - 0.07); } }
      else bucket("lot").quad(V(-hw, -hl), V(hw, -hl), V(hw, hl), V(-hw, hl), UP, [t, t, t * 0.98]);
      if (first) { c.auto.push([x, y]); if (real && R() < 0.4) (c.lotLamps0 = c.lotLamps0 || []).push([...P(-hw - 0.4, -hl + 5.4), a]); (c.autoSpots = c.autoSpots || []); for (let k = 0; k < 6; k++) for (const [o, an] of [[2.4, 0], [8.4, Math.PI]]) if (R() < 0.42) { const [qx, qy] = P(-hw + 1.5 + k * 3, -hl + o); c.autoSpots.push({ x: qx, y: qy, a: a + an }); } }
    }
  }


  // ---------------------------------------------------------------- the small stuff
  // flat pictures on the ground: manholes, leaves, weeds along the curb, somebody's cup. a few hundred a block, one draw
  const K = { hole: 0, grate: 1, leaves: 2, trash: 3, box: 4, weeds: 5, weedline: 6, patch: 7, tires: 8, spill: 9, arrow: 10, turn: 11, roofpatch: 12, drain: 13, wash: 14, marks: 15 };
  function dec(x, y, a, w, l, k, col = WHITE, h = Y.paint + 0.006) { const c = Math.cos(a), s = Math.sin(a), u0 = k % 4 / 4 + 0.004, v0 = 1 - ((k >> 2) + 1) / 4 + 0.004, e = 0.242, P = (u, v, tu, tv) => [x + u * c - v * s, h, y + u * s + v * c, u0 + tu * e, v0 + tv * e]; bucket("decal").quad(P(-w / 2, -l / 2, 0, 1), P(w / 2, -l / 2, 1, 1), P(w / 2, l / 2, 1, 0), P(-w / 2, l / 2, 0, 0), UP, col); }
  function litter(c) {
    const R = rng(c.i * 3571 + c.j * 677 + 9), LEAF = [[1, 1, 1], [1.15, 1, 0.8], [0.8, 0.72, 0.66]], lf = () => LEAF[R() * 3 | 0], free = (x, y) => !buildingAt(x, y);
    for (const s of c.segs) { const r = s.r; if (r.c > 6 || (r.z && (s.az > 0.3 || s.bz > 0.3)) || s.r.c <= 1) continue; prepRoad(r); const L = Math.hypot(s.bx - s.ax, s.by - s.ay), ux = (s.bx - s.ax) / L, uy = (s.by - s.ay) / L, a = Math.atan2(uy, ux), d0 = r._d[s.i], hw = r.w / 2, ww = walkW(r), H = Y.paint + 0.004;
      const each = (step, ph, f) => { for (let k = Math.ceil((d0 - ph) / step); k * step + ph < d0 + L; k++) { const t = k * step + ph - d0; if (t < 0) continue; const o = off => [s.ax + ux * t - uy * off, s.ay + uy * t + ux * off]; f(o, k); } }, ok = q => !nearSegOther(q[0], q[1], r);
      each(47, 13, (o, k) => { const q = o(hw * 0.5 * (k & 1 ? 1 : -1)); if (R() < 0.75 && ok(q)) dec(...q, R() * 7, 0.95, 0.95, K.hole, WHITE, H); });
      each(58, 31, (o, k) => { for (const e of [-1, 1]) { const q = o(e * (hw - 0.12)); if (ok(q)) dec(...q, a, 1.25, 0.72, K.grate, WHITE, H); } });
      each(4.6, 1, o => { for (const e of [-1, 1]) { if (R() < 0.3) { const q = o(e * (hw + 0.16)); if (ok(q)) dec(...q, a + (R() - 0.5) * 0.04, 3 + R() * 3, 0.7 + R() * 0.7, R() < 0.55 ? K.weedline : K.wash, R() < 0.5 ? WHITE : [0.9, 0.82, 0.6], H); } if (ww && R() < 0.26) { const q = o(e * (hw + ww + 0.05)); if (ok(q) && free(...q)) dec(...q, a, 4 + R() * 2, 0.8 + R() * 0.9, K.weedline, WHITE, H); }
        if (R() < 0.16) { const q = o(e * (hw - 0.3 - R() * 0.5)); if (ok(q)) dec(...q, R() * 7, 1.2 + R() * 1.8, 0.9 + R(), K.leaves, lf(), H); } if (R() < 0.05) { const q = o(e * (hw - 0.4 + R() * (ww + 1))); dec(...q, R() * 7, 1.6, 1.6, K.trash, WHITE, H); } } });
      each(71, 40, (o, k) => { if (R() < 0.12) { const q = o((R() - 0.5) * hw); if (ok(q)) dec(...q, a + (R() < 0.5 ? 0 : Math.PI) - Math.PI / 2, 4 + R() * 4, 7 + R() * 5, K.tires, WHITE, H); } if (R() < 0.18 && ww) { const q = o(hw + 1); dec(...q, a, 2.6, 2.6, K.marks, WHITE, H); } if (R() < 0.2) { const q = o((R() - 0.5) * hw); if (ok(q)) dec(...q, a, 1.6 + R() * 3, 1.2 + R() * 1.6, K.patch, WHITE, H - 0.002); } });
    }
    // leaves under the trees they fell off of
    if (PHOTO.on) for (const [kind, x, y, h] of PHOTO.trees(c.i, c.j, CH)) { if (!clearOfRoads(x, y, 0.1) || !free(x, y)) continue; const q = kind === "pine" ? 1.6 : h * 0.5, n = kind === "pine" ? 1 : 3; for (let i = 0; i < n; i++) { const a = R() * 7, d = R() * q * 0.6; dec(x + Math.cos(a) * d, y + Math.sin(a) * d, R() * 7, q * (0.9 + R() * 0.5), q * (0.8 + R() * 0.5), K.leaves, kind === "pine" ? [1.1, 0.72, 0.5] : lf(), Y.lot - 0.02 + i * 0.002); } }
    // weeds and dirt against the walls, trash behind the stores, tar and drains on the flat roofs
    for (const b of c.blds) { const p = b.p, n = p.length / 2, st = b.t || 0;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = p[2 * j] - p[2 * i], dy = p[2 * j + 1] - p[2 * i + 1], l = Math.hypot(dx, dy), a = Math.atan2(dy, dx); for (let t = 1.5; t < l - 1; t += 2.6 + R() * 3) { const x = p[2 * i] + dx / l * t + dy / l * 0.35, y = p[2 * i + 1] + dy / l * t - dx / l * 0.35; if (R() < (st === 2 ? 0.15 : 0.5) && free(x, y)) dec(x, y, a, 2.4 + R() * 2.4, 1 + R() * 0.9, R() < 0.7 ? K.weedline : K.wash, WHITE, 0.147); if (st && R() < 0.07) { const e = 1.2 + R() * 2, X = p[2 * i] + dx / l * t + dy / l * e, Z = p[2 * i + 1] + dy / l * t - dx / l * e; if (free(X, Z) && clearOfRoads(X, Z, 0.5)) dec(X, Z, R() * 7, 1.7, 1.7, R() < 0.6 ? K.trash : R() < 0.5 ? K.box : K.spill, WHITE, 0.148); } } }
      if (b.flatY) { const A = Math.abs(polyArea(p)), ang = Math.atan2(p[3] - p[1], p[2] - p[0]); for (let k = 0, m = Math.min(26, A / 55); k < m; k++) { const x = lerp(b.bb[0], b.bb[2], R()), y = lerp(b.bb[1], b.bb[3], R()), z = R(), w = 1.5 + R() * 5, l = 1 + R() * 3.5; if (![[-w, -l], [w, -l], [w, l], [-w, l]].every(q => inPoly(x + q[0] * 0.7, y + q[1] * 0.7, p))) continue; dec(x, y, ang, z < 0.4 ? w : 3.6, z < 0.4 ? l : 3.6, z < 0.4 ? K.roofpatch : z < 0.75 ? K.drain : K.spill, WHITE, b.flatY + 0.03); } } }
    for (const [x, y] of c.auto || []) for (let k = 0; k < 5; k++) { const X = x + (R() - 0.5) * 24, Z = y + (R() - 0.5) * 24, t = R(); if (!free(X, Z) || !clearOfRoads(X, Z, 0.5)) continue; const g = 1 + R() * 2; const tw_ = t >= 0.8; dec(X, Z, R() * 7, tw_ ? 2.4 + R() * 2.6 : g, tw_ ? 2 + R() * 2.4 : g, t < 0.3 ? K.leaves : t < 0.5 ? K.trash : t < 0.7 ? K.weeds : t < 0.8 || R() < 0.45 ? K.patch : K.tires, WHITE, 0.136); }
  }
  // the junk that stands up
  function clutter(c, prop) {
    const R = rng(c.i * 911 + c.j * 3307 + 4), open = (x, y, r = 0.6) => !buildingAt(x, y) && !buildingAt(x + r, y) && !buildingAt(x - r, y) && !buildingAt(x, y + r) && !buildingAt(x, y - r) && clearOfRoads(x, y, 0.4) && !inWater(x, y) && !c.props.some(q => Math.abs(q.x - x) < 1.6 && Math.abs(q.y - y) < 1.6) && !(c.lotSpots || []).some(q => Math.abs(q.x - x) < 2.8 && Math.abs(q.y - y) < 2.8) && !(c.autoSpots || []).some(q => Math.abs(q.x - x) < 2.8 && Math.abs(q.y - y) < 2.8);
    for (const b of c.blds) { const p = b.p, n = p.length / 2, st = b.t || 0, A = Math.abs(polyArea(p)), ang = Math.atan2(p[3] - p[1], p[2] - p[0]); if (Math.hypot(b.cx - YARD.AT.x, b.cy - YARD.AT.y) < 48) continue;
      if (b.flatY) { const ins = (x, y, r) => inPoly(x - r, y - r, p) && inPoly(x + r, y - r, p) && inPoly(x + r, y + r, p) && inPoly(x - r, y + r, p), used = []; for (let k = 0, m = Math.min(16, 1 + A / 95); k < m; k++) { const x = lerp(b.bb[0], b.bb[2], R()), y = lerp(b.bb[1], b.bb[3], R()), t = R(); if (!ins(x, y, 2) || used.some(q => Math.hypot(q[0] - x, q[1] - y) < 4)) continue; used.push([x, y]); prop(t < 0.42 ? "roofac" : t < 0.78 ? "roofvent" : t < 0.9 ? "roofhatch" : "satdish", x, y, b.flatY, ang + (R() < 0.5 ? 0 : Math.PI / 2), [0xc9c8c0, 0xb4b3aa, 0xa7a08e][R() * 3 | 0]); } }
      const wall = (e, t, off) => { const j = (e + 1) % n, dx = p[2 * j] - p[2 * e], dy = p[2 * j + 1] - p[2 * e + 1], l = Math.hypot(dx, dy) || 1; return [p[2 * e] + dx * t + dy / l * off, p[2 * e + 1] + dy * t - dx / l * off, Math.atan2(dy, dx), l]; };
      const put = (k, off, col, r = 0.6) => { for (let i = 0; i < 4; i++) { const [x, y, a, l] = wall(R() * n | 0, 0.15 + R() * 0.7, off); if (l < 3 || !open(x, y, r * 0.7)) continue; prop(k, x, y, 0, a, col); return; } };
      if (st === 1 || st === 6 || st === 3) { if (R() < 0.45) put("pallet", 1.3, 0xffffff, 0.8); if (R() < 0.25) put("tires", 1.2, 0xffffff, 0.8); if (R() < 0.4) put("xfmr", 2, 0x3f5a45, 1); if (R() < 0.3) put("propane", 1.6, 0xffffff, 1); if (st === 1 && R() < 0.35) for (let i = 0; i < 3; i++) put("umbrella", 2.6, [0x9c2b22, 0x23507a, 0x2f6a45][hash(b) % 3], 1.4); if (st === 1 && R() < 0.5) for (let i = 0; i < 2; i++) put("planter", 0.9, [0x4f6b34, 0x8a4a55][R() * 2 | 0]); }
      if (st === 2 || st === 4 || st === 5) { for (let i = 0; i < 4; i++) put("planter", 1, 0x4f6b34); if (R() < 0.7) put("xfmr", 2.4, 0x3f5a45, 1); if (R() < 0.6) put("table", 4, 0xffffff, 1.2); }
      if (st === 0 && A > 60) { if (R() < 0.3) put("logs", 1.1, 0xffffff, 0.8); if (R() < 0.22) put("toys", 3, [0x3f8fc0, 0xc0588a, 0x58a060][R() * 3 | 0], 1.2); if (R() < 0.16) put("swing", 4.4, [0x2f5f9a, 0x8a2f28][R() * 2 | 0], 1.8); if (R() < 0.25) put("table", 3.4, 0xffffff, 1.2); if (R() < 0.12) put("tires", 1.2, 0xffffff, 0.8); if (R() < 0.2) put("planter", 0.9, 0x5a7a3a); if (R() < 0.35 && !b.flatY) { const x = lerp(b.cx, p[0], 0.45), y = lerp(b.cy, p[1], 0.45); prop("satdish", x, y, b.h + 0.9, R() * 7, 0xffffff); } }
    }
    for (const s of c.segs) { const r = s.r; if (r.c > 6 || r.c <= 1 || (r.z && (s.az > 0.3 || s.bz > 0.3))) continue; const L = Math.hypot(s.bx - s.ax, s.by - s.ay); if (L < 14) continue; const ux = (s.bx - s.ax) / L, uy = (s.by - s.ay) / L, a = Math.atan2(uy, ux), k = k3(s.ax, s.by), o = r.w / 2 + 0.8, at = (t, off) => [s.ax + ux * L * t - uy * off, s.ay + uy * L * t + ux * off];
      if (k % 5 === 0) { const [x, y] = at(0.3, o); if (!nearSegOther(x, y, r) && !buildingAt(x, y)) prop("roadsign", x, y, 0, a - Math.PI / 2, 0xffffff); }
      if (k % 67 === 0 && L > 30) for (let i = 0; i < 9; i++) { const [x, y] = at(0.25 + i * 0.055, r.w / 2 - 0.35 - Math.min(1, i / 3) * 0.6); if (!nearSegOther(x, y, r)) prop(i % 4 === 0 ? "barrel" : "cone", x, y, 0, R(), 0xd9541a); }      // somebody's always digging something up
    }
  }

  // ---------------------------------------------------------------- building and dropping blocks
  const SHADOW = new Set(["shingle", "gravel", "metal", "siding", "brick", "stucco", "awning", "block", "office", "corrugated", "stone", "apartment", "sign", "concrete", "tarp"]);
  function flush(list) {
    for (const m in out) {
      const mesh = new THREE.Mesh(out[m].geometry(), mats[m]); mesh.matrixAutoUpdate = false; mesh.castShadow = SHADOW.has(m); mesh.receiveShadow = true;
      mesh.renderOrder = m === "paint" ? 2 : m === "decal" ? 3 : m === "stain" ? 1 : 0; if (SHADOW.has(m)) mesh.layers.enable(1); scene.add(mesh); if (list) list.push(mesh);
    }
    if (aoK.length) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(aoP, 3)); g.setAttribute("k", new THREE.Float32BufferAttribute(aoK, 1)); const mesh = new THREE.Mesh(g, mats.ao); mesh.matrixAutoUpdate = false; mesh.renderOrder = 1; scene.add(mesh); if (list) list.push(mesh); }
    out = {}; aoP = []; aoK = [];
  }
  function buildChunk(c) {
    for (const s of c.segs) segGeom(s);
    for (const [r, k] of c.ends) {
      const x = r.p[2 * k], z = r.p[2 * k + 1], h = r.z ? r.z[k] : 0, ww = walkW(r), lift = (8 - Math.min(8, r.c)) * 0.0016;
      const q = nodes.get(NK(x, z)), wide = r.c === 6 && q && q.n === 1 && h < 0.5 ? [8.6, 7.2, 6].find(R => ![0, 1, 2, 3, 4, 5, 6, 7].some(i => { const X = x + Math.cos(i * 0.785) * (R + ww + 0.6), Z = z + Math.sin(i * 0.785) * (R + ww + 0.6); return buildingAt(X, Z) || inWater(X, Z); })) || 0 : 0, rad = Math.max(wide, r.w / 2);      // a street that ends gets a round to turn around in
      if (ww) disc(x, z, rad + ww, h, Y.walk, "concrete"); disc(x, z, rad + 0.26, h, Y.curb, "concrete", ww ? [1.25, 1.24, 1.2] : [0.72, 0.7, 0.66]);
      disc(x, z, rad, h, Y.road + lift - 0.0012, r.c === 8 ? "dirt" : "asphalt", r.k ? toned(r.k, r.c === 8 ? "dirt" : "asphalt", r.c === 8 ? 1 : 0.8) : r.c <= 1 ? [1.28, 1.26, 1.22] : r.c === 7 ? [1.1, 1.08, 1.04] : WHITE);
    }
    for (const b of c.blds) building(b);
    for (const s of c.signs) sign(s); for (const q of c.posts) poleSign(q);
    pave(c); lots(c); litter(c);
    c.meshes = []; flush(c.meshes); wires(c);
    if (!c.trees) scatter(c);
    c.built = true;
  }
  function dropChunk(c) { for (const m of c.meshes) { scene.remove(m); m.geometry.dispose(); } c.meshes = null; c.built = false; }

  let version = 0, lastSweep = 0;
  // build what's near (closest first). returns true if anything changed
  function stream(x, y, radius, budget) {
    const i0 = Math.floor((x - radius) / CH), i1 = Math.floor((x + radius) / CH), j0 = Math.floor((y - radius) / CH), j1 = Math.floor((y + radius) / CH), want = [];
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const c = chunks.get(i + "," + j) || chunkAt(i * CH + 1, j * CH + 1); if (c.built) continue;
      const d = Math.hypot((i + 0.5) * CH - x, (j + 0.5) * CH - y); if (d < radius + CH * 0.6) want.push([d, c]);
    }
    want.sort((a, b) => a[0] - b[0]);
    const t0 = performance.now(); let n = 0;
    for (const [, c] of want) { if (n && performance.now() - t0 > budget) break; buildChunk(c); n++; version++; }
    if (++lastSweep > 120) { lastSweep = 0; for (const c of chunks.values()) if (c.built && Math.hypot((c.i + 0.5) * CH - x, (c.j + 0.5) * CH - y) > radius + 700) { dropChunk(c); version++; } }
    return want.length - n;
  }
  function near(x, y, radius, any) {
    const l = []; for (let i = Math.floor((x - radius) / CH); i <= Math.floor((x + radius) / CH); i++) for (let j = Math.floor((y - radius) / CH); j <= Math.floor((y + radius) / CH); j++) { const c = chunks.get(i + "," + j); if (c && (any || c.trees)) l.push(c); }
    return l;
  }

  const AREA = { park: ["lawn", [0.92, 1.12, 0.82]], pitch: ["lawn", [0.95, 1.3, 0.8]], cem: ["lawn", [0.98, 1.02, 0.86]], wood: ["lawn", [0.52, 0.6, 0.44]], farm: ["dirt", [1.05, 1, 0.8]], ind: ["dirt", [0.8, 0.79, 0.76]], lot: ["lot", WHITE] };
  function init(sc, rd) {
    scene = sc; renderer = rd; makeMaterials(); makeUrban();
    const B = MAP.bounds, g = new THREE.PlaneGeometry(B[2] - B[0] + 5000, B[3] - B[1] + 5000, 110, 110).rotateX(-Math.PI / 2), uv = g.attributes.uv, gp = g.attributes.position;
    const cx = (B[0] + B[2]) / 2, cz = (B[1] + B[3]) / 2; for (let i = 0; i < uv.count; i++) uv.setXY(i, (gp.getX(i) + cx) / 14, -(gp.getZ(i) + cz) / 14);
    const ground = new THREE.Mesh(g, mats.ground); ground.position.set(cx, -0.05, cz);      // cut into squares because two 25 km triangles don't have the depth precision to stay under the roads
     ground.receiveShadow = true; scene.add(ground);
    // the big flat stuff, in large tiles so the camera can skip most of it
    const big = new Map(), put = (x, y, f) => { const k = Math.floor(x / BIG) + "," + Math.floor(y / BIG); if (!big.has(k)) big.set(k, []); big.get(k).push(f); };
    for (const a of MAP.areas) { const s = AREA[a.k]; if (s && !PHOTO.on) put(a.p[0], a.p[1], () => flat(a.p, [], a.k === "lot" ? Y.lot : Y.area, s[0], s[1])); }
    for (const w of MAP.water) for (const o of w.o) put(o[0], o[1], () => w.k === "wet" ? PHOTO.on || flat(o, [], Y.wet, "lawn", [0.5, 0.6, 0.5]) : flat(o, w.i, Y.water, "water"));
    for (const r of MAP.rivers) put(r.p[0], r.p[1], () => { strip(r.p, r.w / 2 + 1.6, Y.water - 0.008, "dirt", [0.55, 0.52, 0.4]); strip(r.p, r.w / 2, Y.water, "water"); });
    for (const p of MAP.rails) put(p[0], p[1], () => { strip(p, 1.7, Y.lot + 0.004, "gravel", [0.62, 0.58, 0.54]); rails(p); });
    for (const l of big.values()) { for (const f of l) f(); flush(null); }

    for (const r of MAP.roads) if (r.c <= 6) for (let i = 0; i < r.p.length; i += 2) { const k = NK(r.p[i], r.p[i + 1]); let q = nodes.get(k); if (!q) nodes.set(k, q = { n: 0, w: 0 }); q.n += i === 0 || i === r.p.length - 2 ? 1 : 2; q.w = Math.max(q.w, r.w); }
    for (const [x, y] of MAP.signals) { const q = nodes.get(NK(x, y)); if (q) q.sig = 1; }
    for (const r of MAP.roads) {
      const n = r.p.length / 2;
      for (let i = 0; i + 1 < n; i++) chunkAt((r.p[2 * i] + r.p[2 * i + 2]) / 2, (r.p[2 * i + 1] + r.p[2 * i + 3]) / 2).segs.push({ r, i, ax: r.p[2 * i], ay: r.p[2 * i + 1], bx: r.p[2 * i + 2], by: r.p[2 * i + 3], az: r.z ? r.z[i] : 0, bz: r.z ? r.z[i + 1] : 0 });
      if (r.c <= 8) for (const k of [0, n - 1]) chunkAt(r.p[2 * k], r.p[2 * k + 1]).ends.push([r, k]);
    }
    for (const b of MAP.buildings) chunkAt(b.cx, b.cy).blds.push(b);
    MAP._stops = new Map(); for (const s of MAP.stops) { const k = ck(s[0], s[1]); if (!MAP._stops.has(k)) MAP._stops.set(k, []); MAP._stops.get(k).push(s); }
    makeSigns();
  }
  function rails(p) {
    const o = offsets(p), b = bucket("metal");
    for (const s of [-0.72, 0.72]) for (let i = 0; i + 3 < p.length; i += 2) { const v = (k, d) => { const x = p[2 * k] + o[2 * k] * (s + d), z = p[2 * k + 1] + o[2 * k + 1] * (s + d); return [x, 0.12, z, 0.02, 0]; }, k = i / 2; b.quad(v(k, 0.06), v(k, -0.06), v(k + 1, -0.06), v(k + 1, 0.06), UP, [0.7, 0.6, 0.52]); }
  }
  return { init, stream, near, landmarks, get posts() { return [...chunks.values()].flatMap(c => c.posts); }, urbanAt, nodes, mats, get version() { return version; }, set version(v) { version = v; }, clearOfRoads };
})();
