// three.js renderer. the game logic stays in 2d map meters (x east, y south); here x -> X, y -> Z, up is Y.
// the camera hangs straight above the car looking down, north up, like gta2. buildings are real boxes,
// so they lean out from the middle of the screen on their own.
"use strict";
const R3 = (() => {
  const FOV = 45, CHUNK = 500;
  let renderer, scene, camera, sun, hemi;
  const mats = {};
  let carMesh, carIM, truckIM, pedBody, pedHead, sigIM, ring, beam, gator;
  let sigNodes = [];
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpC = new THREE.Color();

  // ---------------------------------------------------------------- materials
  function tex(canvas, repeatW, repeatH) {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    t.userData = { w: repeatW, h: repeatH || repeatW };    // meters per tile, used by the uv builder
    return t;
  }
  function lambert(t, opts = {}) { return new THREE.MeshLambertMaterial(Object.assign({ map: t, vertexColors: true }, opts)); }

  function makeMaterials() {
    const T = {};
    T.grass = tex(TEX.grass, 16); T.asphalt = tex(TEX.asphalt, 8); T.concrete = tex(TEX.concrete, 3);
    T.water = tex(TEX.water, 24); T.dirt = tex(TEX.dirt, 8); T.lot = tex(TEX.lot, 6);
    T.shingle = tex(TEX.shingle, 6); T.gravel = tex(TEX.gravel, 10); T.metal = tex(TEX.metal, 6);
    for (const k of ["siding", "brick", "stucco", "office", "corrugated", "stone", "apartment"]) T[k] = tex(TEX[k], 4, 3.2);
    T.carTop = tex(TEX.carTop, 1); T.truckTop = tex(TEX.truckTop, 1); T.carSide = tex(TEX.carSide, 1);
    for (const t of [T.carTop, T.truckTop, T.carSide]) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; }
    mats.T = T;
    for (const k of ["grass", "asphalt", "concrete", "water", "dirt", "lot", "shingle", "gravel", "metal",
                     "siding", "brick", "stucco", "office", "corrugated", "stone", "apartment"]) mats[k] = lambert(T[k]);
    mats.paint = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  }

  // ---------------------------------------------------------------- geometry builder
  // collects triangles per material, then turns each bucket into one BufferGeometry
  class Bucket {
    constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; }
    tri(a, b, c, n, col) {   // a,b,c = [x, y, z, u, v]; flips winding so the face points along n
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
      if (cx * n[0] + cy * n[1] + cz * n[2] < 0) { const t = b; b = c; c = t; }
      for (const v of [a, b, c]) {
        this.pos.push(v[0], v[1], v[2]); this.nor.push(n[0], n[1], n[2]); this.uv.push(v[3], v[4]);
        this.col.push(col[0], col[1], col[2]);
      }
    }
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
      g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
      g.computeBoundingSphere();
      return g;
    }
  }
  const chunks = new Map();   // "i,j" -> {matName: Bucket}
  function bucket(x, y, mat) {
    const k = Math.floor(x / CHUNK) + "," + Math.floor(y / CHUNK);
    let c = chunks.get(k); if (!c) chunks.set(k, c = {});
    return c[mat] || (c[mat] = new Bucket());
  }
  const UP = [0, 1, 0], WHITE = [1, 1, 1];

  // flat polygon (rings in map coords) at height y, world space uvs
  function flatPoly(outer, holes, y, mat, col = WHITE) {
    const t = mats.T[mat] ? mats.T[mat].userData.w : 8;
    const toV = r => { const a = []; for (let i = 0; i < r.length; i += 2) a.push(new THREE.Vector2(r[i], r[i + 1])); return a; };
    const contour = toV(outer), hs = holes.map(toV);
    if (contour.length < 3) return;
    let tris;
    try { tris = THREE.ShapeUtils.triangulateShape(contour, hs); } catch (e) { return; }
    const all = contour.concat(...hs);
    const b = bucket(outer[0], outer[1], mat);
    for (const [i, j, k] of tris) {
      const v = [all[i], all[j], all[k]].map(p => [p.x, y, p.y, p.x / t, -p.y / t]);
      b.tri(v[0], v[1], v[2], UP, col);
    }
  }
  // ribbon along a polyline. off = lateral offset of the ribbon's center. alongUV = uv u follows the line
  function ribbon(p, half, y, mat, col = WHITE, off = 0, alongUV = 0) {
    const n = p.length / 2;
    if (n < 2) return;
    const t = mats.T[mat] ? mats.T[mat].userData.w : 8;
    const L = [], R = [];
    let dist = 0;
    for (let i = 0; i < n; i++) {
      const x = p[2 * i], z = p[2 * i + 1];
      let nx = 0, nz = 0;
      if (i > 0) { const dx = x - p[2 * i - 2], dz = z - p[2 * i - 1], l = Math.hypot(dx, dz) || 1; nx += -dz / l; nz += dx / l; }
      if (i < n - 1) { const dx = p[2 * i + 2] - x, dz = p[2 * i + 3] - z, l = Math.hypot(dx, dz) || 1; nx += -dz / l; nz += dx / l; }
      let l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      // miter: stretch at corners, but cap it so hairpins don't spike
      let m = 1;
      if (i > 0 && i < n - 1) {
        const dx = x - p[2 * i - 2], dz = z - p[2 * i - 1], l2 = Math.hypot(dx, dz) || 1;
        const dot = (-dz / l2) * nx + (dx / l2) * nz;
        m = Math.min(2.5, 1 / Math.max(0.4, dot));
      }
      if (i > 0) dist += Math.hypot(x - p[2 * i - 2], z - p[2 * i - 1]);
      const hl = (off + half) * m, hr = (off - half) * m;
      const ua = alongUV ? dist / alongUV : 0;
      L.push([x + nx * hl, y, z + nz * hl, alongUV ? ua : (x + nx * hl) / t, alongUV ? 1 : -(z + nz * hl) / t]);
      R.push([x + nx * hr, y, z + nz * hr, alongUV ? ua : (x + nx * hr) / t, alongUV ? 0 : -(z + nz * hr) / t]);
    }
    const b = bucket(p[0], p[1], mat);
    for (let i = 0; i < n - 1; i++) { b.tri(L[i], R[i], R[i + 1], UP, col); b.tri(L[i], R[i + 1], L[i + 1], UP, col); }
  }
  function disc(x, z, r, y, mat, col = WHITE) {
    const t = mats.T[mat] ? mats.T[mat].userData.w : 8, b = bucket(x, z, mat), N = 12;
    for (let i = 0; i < N; i++) {
      const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2;
      const v = [[x, z], [x + Math.cos(a0) * r, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, z + Math.sin(a1) * r]].map(([px, pz]) => [px, y, pz, px / t, -pz / t]);
      b.tri(v[0], v[1], v[2], UP, col);
    }
  }

  // ---------------------------------------------------------------- buildings
  const WALL = ["siding", "stucco", "office", "corrugated", "stone", "apartment", "corrugated"];
  const ROOF = ["shingle", "gravel", "gravel", "metal", "shingle", "shingle", "metal"];
  const SIDING = [[1, 1, 1], [0.86, 0.93, 0.98], [0.98, 0.93, 0.82], [0.88, 0.95, 0.86], [0.96, 0.88, 0.86], [0.8, 0.8, 0.82]];
  function hash(b) { let h = 0; for (let i = 0; i < 6 && i < b.p.length; i++) h = (h * 31 + Math.round(b.p[i] * 10)) | 0; return Math.abs(h); }

  function building(b) {
    const p = b.p, n = p.length / 2, h = b.h, st = b.t || 0, hs = hash(b);
    let wall = WALL[st];
    if (st === 0 && hs % 10 < 3) wall = "brick";
    if (st === 5 && hs % 3 === 0) wall = "brick";
    const floorH = st === 0 || st === 1 || st === 3 || st === 4 || st === 6 ? Math.max(h, 3) : 3.2;
    const wc = st === 0 ? SIDING[hs % SIDING.length] : st === 1 ? [[1, 1, 1], [0.95, 0.9, 0.85], [0.9, 0.95, 1]][hs % 3] : WHITE;
    const v = 0.88 + (hs % 13) / 100;
    let rc = [v, v * (0.97 + (hs % 5) / 100), v * 0.95];
    if (ROOF[st] === "gravel") rc = [[1.18, 1.18, 1.16], [0.62, 0.62, 0.64], [0.95, 0.93, 0.9], [1.05, 1.02, 0.96]][hs % 4];   // white membrane, tar, gravel
    if (ROOF[st] === "shingle") rc = [[1, 1, 1], [0.75, 0.78, 0.82], [1.1, 0.95, 0.85], [0.7, 0.62, 0.55], [0.9, 0.9, 0.9]][hs % 5];
    const wb = bucket(b.cx, b.cy, wall), rb = bucket(b.cx, b.cy, ROOF[st]);
    let u = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const ax = p[2 * i], az = p[2 * i + 1], bx = p[2 * j], bz = p[2 * j + 1];
      const ex = bx - ax, ez = bz - az, len = Math.hypot(ex, ez) || 1;
      const nrm = [ez / len, 0, -ex / len];    // footprints are clockwise on screen, so this points out
      const u0 = u / 4, u1 = (u + len) / 4, vt = h / floorH;
      const A0 = [ax, 0, az, u0, 0], B0 = [bx, 0, bz, u1, 0], B1 = [bx, h, bz, u1, vt], A1 = [ax, h, az, u0, vt];
      wb.tri(A0, B0, B1, nrm, wc); wb.tri(A0, B1, A1, nrm, wc);
      u += len;
    }
    const tw = mats.T[ROOF[st]].userData.w;
    const contour = []; for (let i = 0; i < p.length; i += 2) contour.push(new THREE.Vector2(p[i], p[i + 1]));
    let tris; try { tris = THREE.ShapeUtils.triangulateShape(contour, []); } catch (e) { tris = []; }
    for (const [i, j, k] of tris) {
      const vv = [contour[i], contour[j], contour[k]].map(q => [q.x, h, q.y, q.x / tw, -q.y / tw]);
      rb.tri(vv[0], vv[1], vv[2], UP, rc);
    }
  }

  // ---------------------------------------------------------------- world build
  const AREA = { park: ["grass", [0.85, 1.05, 0.8]], pitch: ["grass", [0.9, 1.15, 0.85]], cem: ["grass", [0.9, 0.95, 0.85]],
                 wood: ["grass", [0.6, 0.75, 0.55]], farm: ["dirt", [1.05, 1, 0.85]], ind: ["dirt", [0.75, 0.74, 0.72]],
                 lot: ["lot", WHITE] };
  function buildWorld() {
    const Y = { area: 0.03, wet: 0.04, water: 0.05, walk: 0.07, road: 0.09, bridge: 0.11, paint: 0.13 };
    for (const a of MAP.areas) { const s = AREA[a.k]; if (s) flatPoly(a.p, [], a.k === "lot" ? Y.walk - 0.01 : Y.area, s[0], s[1]); }
    for (const w of MAP.water) {
      if (w.k === "wet") { for (const o of w.o) flatPoly(o, [], Y.wet, "grass", [0.55, 0.7, 0.65]); continue; }
      for (const o of w.o) flatPoly(o, w.i, Y.water, "water");
    }
    for (const r of MAP.rivers) ribbon(r.p, r.w / 2, Y.water, "water");
    for (const p of MAP.rails) ribbon(p, 1.2, Y.area + 0.005, "dirt", [0.55, 0.5, 0.45]);

    for (const r of MAP.roads) {
      const half = r.w / 2, yb = r.b ? Y.bridge : Y.road;
      if (r.c >= 9) { ribbon(r.p, 1, Y.walk, "concrete", [0.95, 0.95, 0.95]); continue; }
      // sidewalks on city streets, a thin concrete curb everywhere else
      const walk = r.c >= 2 && r.c <= 6 && r.c !== 5 ? 2.2 : r.c <= 7 ? 0.6 : 0;
      if (walk) {
        ribbon(r.p, half + walk, Y.walk, "concrete");
        disc(r.p[0], r.p[1], half + walk, Y.walk, "concrete");
        disc(r.p[r.p.length - 2], r.p[r.p.length - 1], half + walk, Y.walk, "concrete");
      }
      const tint = r.c === 8 ? [1.2, 1.05, 0.85] : r.c <= 1 ? [0.92, 0.92, 0.95] : WHITE;
      ribbon(r.p, half, yb, r.c === 8 ? "dirt" : "asphalt", tint);
      disc(r.p[0], r.p[1], half, yb, r.c === 8 ? "dirt" : "asphalt", tint);
      disc(r.p[r.p.length - 2], r.p[r.p.length - 1], half, yb, r.c === 8 ? "dirt" : "asphalt", tint);
      // paint: double yellow down the middle of two way main roads, white lane lines on wide ones
      if (r.c <= 4 && !r.o) { ribbon(r.p, 0.09, Y.paint, "paint", [0.85, 0.68, 0.15], 0.17); ribbon(r.p, 0.09, Y.paint, "paint", [0.85, 0.68, 0.15], -0.17); }
      const lanes = Math.round((r.o ? r.w : r.w / 2) / 3.6);
      if (r.c <= 5 && lanes >= 2) {
        for (let k = 1; k < lanes; k++) {
          const off = r.o ? -half + k * (r.w / lanes) : k * (half / lanes);
          dashed(r.p, off, Y.paint);
          if (!r.o) dashed(r.p, -off, Y.paint);
        }
      }
    }
    for (const b of MAP.buildings) building(b);

    for (const [, c] of chunks) for (const m in c) {
      const mesh = new THREE.Mesh(c[m].geometry(), mats[m]);
      mesh.matrixAutoUpdate = false;
      const isB = WALL.includes(m) || ROOF.includes(m) || m === "brick";
      mesh.castShadow = isB; mesh.receiveShadow = !isB || ROOF.includes(m);
      scene.add(mesh);
    }
    chunks.clear();
  }
  // dashed lane line: short ribbons every 9 m
  function dashed(p, off, y) {
    let carry = 0;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3], L = Math.hypot(bx - ax, bz - az);
      if (L < 0.1) continue;
      const dx = (bx - ax) / L, dz = (bz - az) / L;
      for (let s = carry; s < L; s += 12) {
        const e = Math.min(L, s + 3);
        ribbon([ax + dx * s, az + dz * s, ax + dx * e, az + dz * e], 0.08, y, "paint", [0.82, 0.82, 0.78], off);
      }
      carry = ((carry - L) % 12 + 12) % 12;
    }
  }

  // ---------------------------------------------------------------- moving stuff
  function carGeometry() { return new THREE.BoxGeometry(1, 1, 1); }
  function carMaterials(top) {
    const T = mats.T;
    const side = new THREE.MeshLambertMaterial({ map: T.carSide }), plain = new THREE.MeshLambertMaterial({ color: 0xffffff });
    // box faces: +x, -x, +y (roof), -y, +z (back), -z (front)
    return [side, side, new THREE.MeshLambertMaterial({ map: top }), plain, plain, plain];
  }

  function init() {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById("gl").appendChild(renderer.domElement);
    addEventListener("resize", () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x6f8a4a);
    camera = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, 4, 3000);
    camera.up.set(0, 0, -1);
    hemi = new THREE.HemisphereLight(0xe8eef5, 0x5d6650, 1.5);
    scene.add(hemi);
    sun = new THREE.DirectionalLight(0xfff0d8, 2.2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.4;
    scene.add(sun, sun.target);
    makeMaterials();

    // ground
    const b = MAP.bounds, gw = b[2] - b[0] + 4000, gh = b[3] - b[1] + 4000;
    const gg = new THREE.PlaneGeometry(gw, gh);
    gg.rotateX(-Math.PI / 2);
    const uv = gg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * gw / 16, uv.getY(i) * gh / 16);
    const gm = new THREE.MeshLambertMaterial({ map: mats.T.grass });
    const ground = new THREE.Mesh(gg, gm);
    ground.position.set((b[0] + b[2]) / 2, 0, (b[1] + b[3]) / 2);
    ground.receiveShadow = true;
    scene.add(ground);

    buildWorld();

    // player car
    carMesh = new THREE.Mesh(carGeometry(), carMaterials(mats.T.carTop));
    carMesh.material.forEach(m => m.color.set(0xc8261e));
    carMesh.castShadow = true;
    scene.add(carMesh);
    gator = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.9), new THREE.MeshLambertMaterial({ color: 0x4f6b2c }));
    gator.position.set(0.62, 0.35, -0.12);   // in car-local units, poking out the passenger window
    gator.visible = false;
    carMesh.add(gator);

    // traffic, two instanced meshes so trucks get their own roof
    carIM = new THREE.InstancedMesh(carGeometry(), carMaterials(mats.T.carTop), 80);
    truckIM = new THREE.InstancedMesh(carGeometry(), carMaterials(mats.T.truckTop), 20);
    for (const im of [carIM, truckIM]) { im.castShadow = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; scene.add(im); }

    // pedestrians: a shirt box and a head
    pedBody = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 1.3, 0.45), new THREE.MeshLambertMaterial({ color: 0xffffff }), 120);
    pedHead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshLambertMaterial({ color: 0xffffff }), 120);
    for (const im of [pedBody, pedHead]) { im.castShadow = true; im.frustumCulled = false; scene.add(im); }

    // traffic lights: span wire heads over each signal node
    sigNodes = (MAP.signals || []).map(([x, y, c]) => ({ x, y, c, axis: nodeAxis(x, y, MAP.ctrls[c]) }));
    sigIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.5, 0.8), new THREE.MeshBasicMaterial({ color: 0xffffff }), Math.max(1, sigNodes.length * 2));
    sigIM.frustumCulled = false;
    sigNodes.forEach((s, i) => {
      for (const k of [0, 1]) {
        // two heads per node, one facing each street, set a little off center
        const off = k ? [2.2, 0] : [0, 2.2];
        tmpM.makeTranslation(s.x + off[0], 6, s.y + off[1]);
        sigIM.setMatrixAt(i * 2 + k, tmpM);
        sigIM.setColorAt(i * 2 + k, tmpC.set(0x222222));
      }
    });
    scene.add(sigIM);

    // mission marker
    ring = new THREE.Mesh(new THREE.RingGeometry(4.2, 5, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffcf3f, transparent: true, opacity: 0.85, depthWrite: false }));
    beam = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 30, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffcf3f, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
    ring.visible = beam.visible = false;
    scene.add(ring, beam);
  }
  function nodeAxis(x, y, c) {
    const n = nearestRoad(x, y, 10);
    if (!n || !c) return 0;
    const ang = Math.atan2(n.s.by - n.s.ay, n.s.bx - n.s.ax);
    let d = Math.abs(((ang - c.a) % Math.PI + Math.PI) % Math.PI);
    return d < Math.PI / 4 || d > Math.PI * 3 / 4 ? 0 : 1;
  }

  function setCar(im, i, x, y, a, len, wid, ht, color, lift = 0) {
    tmpQ.setFromEuler(tmpE.set(0, Math.PI - a, 0));
    tmpM.compose(tmpV.set(x, ht / 2 + lift, y), tmpQ, tmpS.set(wid, ht, len));
    im.setMatrixAt(i, tmpM);
    im.setColorAt(i, tmpC.set(color));
  }

  // ---------------------------------------------------------------- per frame
  const SIGCOL = { g: 0x3cff5a, y: 0xffc020, r: 0xff3020 };
  function frame() {
    // camera height so one meter on the ground is `scale` pixels, same zoom math as before
    const h = (innerHeight / 2) / (Math.tan(FOV * Math.PI / 360) * scale);
    let sx = 0, sy = 0;
    if (shake > 0) { sx = (Math.random() - 0.5) * shake / scale; sy = (Math.random() - 0.5) * shake / scale; }
    camera.position.set(camX + sx, h, camY + sy);
    camera.lookAt(camX + sx, 0, camY + sy);
    camera.far = h + 200; camera.near = Math.max(2, h * 0.05); camera.updateProjectionMatrix();

    // the sun follows the view so its shadow map only covers what you see
    const span = Math.max(innerWidth, innerHeight) / scale * 0.75 + 30;
    sun.position.set(camX - 120, 260, camY + 160);
    sun.target.position.set(camX, 0, camY);
    const sc = sun.shadow.camera;
    sc.left = sc.bottom = -span; sc.right = sc.top = span; sc.near = 10; sc.far = 700; sc.updateProjectionMatrix();

    // player
    const sink = car.sinking > 0 ? Math.min(1.6, car.sinking) : 0;
    tmpQ.setFromEuler(tmpE.set(0, Math.PI - car.a, 0));
    carMesh.quaternion.copy(tmpQ);
    carMesh.position.set(car.x, 0.72 - sink, car.y);
    carMesh.scale.set(car.wid, 1.45, car.len);
    gator.visible = !!(window.__mission && __mission.stage >= 2 && __mission.target);
    if (gator.visible) gator.position.x = 0.62 + Math.sin(performance.now() / (__mission.calm > 60 ? 50 : 220)) * 0.04;

    // traffic
    const npc = window.__npc;
    if (npc) {
      let ci = 0, ti = 0;
      for (const a of npc.cars) {
        const col = a.loose ? shade(a.color) : a.color;
        if (a.truck) { if (ti < 20) setCar(truckIM, ti++, a.x, a.y, a.a, a.len, a.wid, 3.1, col); }
        else if (ci < 80) setCar(carIM, ci++, a.x, a.y, a.a, a.len, a.wid, 1.45, col);
      }
      carIM.count = ci; truckIM.count = ti;
      for (const im of [carIM, truckIM]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
      let pi = 0;
      for (const p of npc.peds) {
        if (pi >= 120) break;
        const bob = p.down ? 0 : Math.abs(Math.sin(p.phase)) * 0.06;
        if (p.down) {
          tmpQ.setFromEuler(tmpE.set(Math.PI / 2, Math.PI - p.a, 0, "YXZ"));
          tmpM.compose(tmpV.set(p.x, 0.25, p.y), tmpQ, tmpS.set(1, 1, 1)); pedBody.setMatrixAt(pi, tmpM);
          tmpM.compose(tmpV.set(p.x - Math.sin(p.a) * 0.8, 0.25, p.y + Math.cos(p.a) * 0.8), tmpQ, tmpS.set(1, 1, 1)); pedHead.setMatrixAt(pi, tmpM);
        } else {
          tmpQ.setFromEuler(tmpE.set(0, Math.PI - p.a, 0));
          tmpM.compose(tmpV.set(p.x, 0.65 + bob, p.y), tmpQ, tmpS.set(1.5, 1, 1.5)); pedBody.setMatrixAt(pi, tmpM);
          tmpM.compose(tmpV.set(p.x, 1.48 + bob, p.y), tmpQ, tmpS.set(1.5, 1.5, 1.5)); pedHead.setMatrixAt(pi, tmpM);
        }
        pedBody.setColorAt(pi, tmpC.set(p.shirt)); pedHead.setColorAt(pi, tmpC.set(p.skin));
        pi++;
      }
      pedBody.count = pedHead.count = pi;
      for (const im of [pedBody, pedHead]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
    }

    // signals
    if (window.signalState && sigNodes.length) {
      sigNodes.forEach((s, i) => {
        sigIM.setColorAt(i * 2, tmpC.set(SIGCOL[signalState(s.c, s.axis)]));
        sigIM.setColorAt(i * 2 + 1, tmpC.set(SIGCOL[signalState(s.c, 1 - s.axis)]));
      });
      sigIM.instanceColor.needsUpdate = true;
    }

    // mission marker
    const M = window.__mission;
    if (M && M.target) {
      const col = ["#ffcf3f", "#9be37a", "#5fc7ff", "#5fc7ff"][M.stage];
      ring.material.color.set(col); beam.material.color.set(col);
      const pulse = 1 + Math.sin(performance.now() / 220) * 0.08;
      ring.position.set(M.target[0], 0.16, M.target[1]); ring.scale.set(pulse, 1, pulse);
      beam.position.set(M.target[0], 15, M.target[1]);
      ring.visible = beam.visible = true;
    } else ring.visible = beam.visible = false;

    renderer.render(scene, camera);
  }
  function shade(c) { return tmpC.set(c).multiplyScalar(0.45).getHex(); }

  // map point (and height) to css pixels, for labels and the hud
  function project(x, y, h = 0) {
    tmpV.set(x, h, y).project(camera);
    return [(tmpV.x + 1) / 2 * innerWidth, (1 - tmpV.y) / 2 * innerHeight];
  }

  hooks.ready.push(() => { init(); });
  return { frame, project, get renderer() { return renderer; } };
})();
