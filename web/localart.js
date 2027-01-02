// art by people from around here, on billboards, walls and the boxes that run the traffic lights. the pictures aren't in the repo. they're on the game's server (server/art.js), and ryan puts them up from his page, localart.html.
// the boxes are always there, one at every light. with no art up there's nothing else in here to draw: the billboards keep their ads, and the walls are just walls.
// a picture's loaded when you get close and thrown away when you leave. it's stuck on over whatever's there, and if that gets knocked down it goes down with it. where they can go is artspots.js.
"use strict";
const LOCALART = (() => {
  const S = () => typeof GAME === "undefined" ? "load" : GAME.S.state, small = matchMedia("(pointer: coarse)").matches, PX = small ? 512 : 1280, FAR = small ? 190 : 300, MOST = small ? 5 : 12, [BW, BT] = ARTSPOTS.SHAPE.box, W = 1.14, D = 0.72, H = 1.66, PAD = 0.14;

  // before the map gets indexed: no trees right in front of a wall somebody's going to paint
  function build(m) { for (const [, x, y, , a, b] of ARTSPOTS.mural) m.areas.push({ k: "clear", own: 1, p: [[-13, 0.5], [13, 0.5], [13, 24], [-13, 24]].flatMap(([u, n]) => [x - b * u + a * n, y + a * u + b * n]) }); }

  // ---------------------------------------------------------------- the boxes. there's one for every set of lights, on whatever corner's got room, with its back to nobody
  let boxes = null; function layout() {
    boxes = []; for (const c of MAP.ctrls) {
      // colder and pearl clutcher. the box sits beside the street signs on the northwest corner.
      if (Math.hypot(c.x - 58.6, c.y + 13.9) < 1) {
        boxes.push({ x: 46.8, y: -25.1, nx: Math.sin(0.022), ny: Math.cos(0.022) });
        continue;
      }
      let best = null; for (let r = 8; r < 30; r += 1.5) for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + 0.13, x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r, g = FLAGS.gap(x, y, 30); if (g < 2.9 || g > 7 || best && r + g > best[0]) continue; if (!FLAGS.free(x, y, 1.3, 2.9) || groundAt(x, y, 0).z > 0.3 || query(x - 30, y - 30, x + 30, y + 30, "segs").some(s => Math.max(s.az, s.bz) > 2 && Math.sqrt(segDist2(x, y, s.ax, s.ay, s.bx, s.by)) < s.r.w / 2 + 2) || WORLD.posts.some(p => Math.hypot(p.x - x, p.y - y) < 2.2) || WORLD.blades.some(p => Math.hypot(p.x - x, p.y - y) < 1.6) || boxes.some(p => Math.hypot(p.x - x, p.y - y) < 25) || query(x - 2, y - 2, x + 2, y + 2, "areas").some(q => q.k === "lot" && inPoly(x, y, q.p))) continue; best = [r + g, x, y]; }
      if (!best) continue; const [, x, y] = best, s = nearestRoad(x, y, 30, false, 6).s, t = segT(x, y, s.ax, s.ay, s.bx, s.by), dx = lerp(s.ax, s.bx, t) - x, dy = lerp(s.ay, s.by, t) - y, l = Math.hypot(dx, dy) || 1; boxes.push({ x, y, nx: dx / l, ny: dy / l });
    } return boxes;
  }
  const mine = (c, q) => Math.floor(q.x / 250) === c.i && Math.floor(q.y / 250) === c.j, all = () => boxes || layout();
  function place(c) { for (const q of all()) if (mine(c, q)) for (const k of ["trees", "props"]) if (c[k]) c[k] = c[k].filter(t => Math.hypot(t.x - q.x, t.y - q.y) > (k === "trees" ? 2.2 : 1.1)); }
  // keep the slab level across the curb. sample the center, edges and corners once per box.
  const padW = W + 0.34, padD = D + 0.34;
  function base(q) {
    if (q.base) return q.base;
    let low = Infinity, high = -Infinity;
    for (const u of [-padW / 2, 0, padW / 2]) for (const v of [-padD / 2, 0, padD / 2]) {
      const x = q.x - q.ny * u + q.nx * v, y = q.y + q.nx * u + q.ny * v;
      const ground = groundAt(x, y, 0).z, curb = kerbAt(x, y);
      low = Math.min(low, ground);
      high = Math.max(high, ground, curb ? lerp(0.075, 0.105 + CURB, curb) : 0);
    }
    return q.base = { z: high, depth: high - low + 0.05 };
  }
  function raise(c, { loose, box }) {
    const AL = [0.56, 0.58, 0.57], DK = [0.36, 0.38, 0.37], BK = [0.05, 0.05, 0.055];
    for (const q of all()) { if (!mine(c, q)) continue; const a = Math.atan2(q.nx, -q.ny), ux = Math.cos(a), uy = Math.sin(a), { z, depth } = base(q), B = (u, n, h, w, t, d, col, top = "kit", bottom = false) => box(q.x + ux * u + q.nx * n, z + h, q.y + uy * u + q.ny * n, w, t, d, a, "kit", col, top, bottom);
      B(0, 0, -depth, padW, PAD + depth, padD, [0.6, 0.58, 0.53]);      // the slab stays when the box goes
      // the lid covers the cabinet. spend its hidden top face on the underside of the overhang.
      loose("signalbox", q.x, q.y, a, W / 2, D / 2, PAD + H, () => { B(0, 0, PAD, W, H, D, AL, null); B(0, 0, PAD + H, W + 0.08, 0.06, D + 0.1, DK, "kit", true); B(0, 0, PAD, W + 0.03, 0.07, D + 0.03, DK); for (const e of [-1, 1]) { const n = e * (D / 2 + 0.008); B(0, n, PAD + H - 0.1, W - 0.1, 0.03, 0.016, DK); B(W / 2 - 0.1, n * 1.03, PAD + 0.78, 0.035, 0.17, 0.05, BK); } }, { keep: 0.86, hard: 2.2, col: AL }); }
  }

  // ---------------------------------------------------------------- what's up, and where
  let spots = [], asked = false, pace = 0, sent = 0; const told = new Set(), day = Math.floor((Date.now() - 216e5) / 864e5);
  async function look() {
    let l = []; try { const r = await fetch("/localart/live", { signal: AbortSignal.timeout(15000) }); if (r.ok) l = await r.json(); } catch (e) {} if (!Array.isArray(l)) return; put(l);
  }
  function put(l) {
    for (const s of spots) drop(s); spots = []; const by = new Map(); for (const q of l) if (q && /^[0-9a-f]{16}$/.test(q.id) && typeof q.title === "string" && typeof q.by === "string" && q.w > 0 && q.h > 0) { if (!by.has(q.spot)) by.set(q.spot, []); by.get(q.spot).push(q); }
    for (const k of ["board", "mural", "box"]) ARTSPOTS[k].forEach(([id, x, y], i) => { const a = by.get(id); if (!a) return; const q = a[day % a.length], s = { id, k, q, x, y, url: `/localart/pic/${q.id}` };      // more than one on a spot and they take turns, a day each
      if (k === "board") { const b = FLAGS.BOARDS[i >> 1], e = i % 2 ? -1 : 1; Object.assign(s, { on: "roadboard", x: b[0], y: b[1], nx: Math.cos(b[2]) * e, ny: Math.sin(b[2]) * e, tall: 11 }); }
      if (k === "box") { const b = all().map(b => [Math.hypot(b.x - x, b.y - y), b]).sort((a, b) => a[0] - b[0])[0]; if (!b || b[0] > 45) return; Object.assign(s, { on: "signalbox", base: base(b[1]), x: b[1].x, y: b[1].y, nx: b[1].nx, ny: b[1].ny, tall: 1 }); }
      if (k === "mural") { const w = side(x, y); if (!w) return console.warn("no wall for " + id); Object.assign(s, w, { tall: w.h / 2 }); } spots.push(s); });
  }
  // the jelly rooms has two. the shed out back is low. the front's only the black part under the brick, and the picture fills it edge to edge, door and all. whatever doesn't fit gets cut off even on both sides
  const JELLY = { front: { h: 4.45, out: 0.155, fill: 1, paint: 1 }, back: { h: 3.7 } };
  function side(x, y) { for (const b of query(x - 2, y - 2, x + 2, y + 2, "buildings")) { const p = b.p, n = p.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = p[2 * j] - p[2 * i], dy = p[2 * j + 1] - p[2 * i + 1], L = Math.hypot(dx, dy); if (Math.hypot(p[2 * i] + dx / 2 - x, p[2 * i + 1] + dy / 2 - y) < 0.7) return { nx: dy / L, ny: -dx / L, l: L, h: b.h, ...(b.lm === "boomont jelly rooms" && L < 20 ? JELLY[dx > 0 ? "back" : "front"] : 0) }; } } return null; }

  // ---------------------------------------------------------------- one picture, stuck to one thing
  function shape(s) {
    const P = [], N = [], T = [], z = s.on === "signalbox" ? s.base.z : 0, flat = (nx, ny, d, w, y0, h, u0 = 0, u1 = 1, v0 = 0, v1 = 1) => { const V = (e, v, u) => [nx * d + ny * e * w / 2, y0 + v * h, ny * d - nx * e * w / 2, u, v0 + (v1 - v0) * v]; for (const q of [V(-1, 0, u0), V(1, 0, u1), V(1, 1, u1), V(-1, 0, u0), V(1, 1, u1), V(-1, 1, u0)]) { P.push(q[0], q[1], q[2]); T.push(q[3], q[4]); N.push(nx, 0, ny); } };
    if (s.k === "board") flat(s.nx, s.ny, 0.335, 12, 8.5, 6);
    if (s.fill) { const w = s.l - 0.1, h = s.h - 0.1; flat(s.nx, s.ny, s.out, w, 0.05, h, 0, w / 4, 0, h / 3.2); }      // laid out like the brick is, 4 m across and 3.2 up, so the two share their bumps
    else if (s.k === "mural") { const r = Math.max(0.3, Math.min(4, s.q.w / s.q.h)), h = Math.min(s.h - 1.5, (s.l - 1.4) / r); flat(s.nx, s.ny, 0.045, h * r, 0.9 + (s.h - 1.5 - h) / 2, h); }
    if (s.k === "box") { const y = z + PAD + 0.085, m = D * 0.9 / BW / 2; for (const e of [1, -1]) { flat(s.nx * e, s.ny * e, D / 2 + 0.012, BW, y, BT - 0.035); flat(-s.ny * e, s.nx * e, W / 2 + 0.012, D * 0.94, y, BT - 0.035, 0.5 - m, 0.5 + m); } }      // all the way around. the skinny sides get the middle of it
    const g = new THREE.BufferGeometry(), put = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); put("position", P, 3); put("normal", N, 3); put("uv", T, 2); put("color", P.map(() => 1), 3); g.computeBoundingSphere(); return g;
  }
  // painted on brick, not hung over it. the picture's cut to the wall, then the bricks come up through it: every brick takes paint a little different, the joints go dark in white paint and light in black, and it's worn thin in spots
  let bricks = null; async function paint(s, img) {
    bricks ||= fetch("m/brick.webp").then(r => r.blob()).then(createImageBitmap).catch(() => bricks = null); const br = await bricks, w = s.l - 0.1, h = s.h - 0.1, X = small ? 1024 : 2048, Y = Math.round(X * h / w), k = Math.max(X / img.width, Y / img.height), c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }); c.width = X; c.height = Y;
    const read = () => g.getImageData(0, 0, X, Y), px = X / w; let b = null, n = null;
    if (br) { for (let x = 0; x < w; x += 2) for (let y = h; y > 0; y -= 1.6) g.drawImage(br, x * px, (y - 1.6) * px, 2 * px, 1.6 * px); b = read().data; const q = document.createElement("canvas"); let sd = 409; q.width = 48; q.height = 14; const o = q.getContext("2d"), d = o.createImageData(48, 14); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = (sd = sd * 16807 % 2147483647) % 256; d.data[i + 3] = 255; } o.putImageData(d, 0, 0); g.imageSmoothingQuality = "high"; g.drawImage(q, 0, 0, X, Y); n = read().data; }
    g.fillStyle = "#0c0c0e"; g.fillRect(0, 0, X, Y); g.imageSmoothingQuality = "high"; g.drawImage(img, (X - img.width * k) / 2, (Y - img.height * k) / 2, img.width * k, img.height * k); if (!br) return c;
    const all = read(), a = all.data; for (let i = 0; i < a.length; i += 4) { const L = (b[i] + b[i + 1] + b[i + 2]) / 300, gap = clamp(1.25 - (b[i] - b[i + 2]) / 42, 0, 1), thin = 0.05 + clamp((n[i] - 176) / 60, 0, 1) * clamp((L - 0.9) * 3, 0.15, 1) * 0.28, m = (0.58 + 0.28 * Math.min(L, 1.15)) * (1 - gap * 0.34), up = 9 * L + gap * 20; for (let e = 0; e < 3; e++) a[i + e] = (a[i + e] * m + up) * (1 - thin) + b[i + e] * thin; }
    g.putImageData(all, 0, 0); return c;
  }
  async function load(s) {
    if (s.busy) return; s.busy = 1; const img = new Image(); img.src = s.url; try { await img.decode(); } catch (e) { s.busy = 0; s.shut = (s.shut || 0) + 1; return; } const wall = s.paint ? await paint(s, img) : null; s.busy = 0; if (!s.want || s.mesh) return;
    const k = Math.min(1, (s.k === "box" ? PX * 0.6 : PX) / Math.max(img.width, img.height)), c = wall || TEX.canvas(Math.max(1, Math.round(img.width * k)), Math.max(1, Math.round(img.height * k)), g => { g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, g.canvas.width, g.canvas.height); }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(4, FIT.slant); t.onUpdate = () => { t.onUpdate = null; c.width = c.height = 0; };
    if (wall) { t.repeat.set(4 / (s.l - 0.1), 3.2 / (s.h - 0.1)); t.anisotropy = FIT.slant; }
    const m = wall ? patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.92, metalness: 0, normalMap: WORLD.mats.brick.normalMap, normalScale: new THREE.Vector2(0.8, 0.8) }), { fade: 1 }) : patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, alphaTest: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { sign: 0.5, fade: 1, flag: 1 });      // set up like the flags on purpose, and a painted one like the brick. same shaders, so there's nothing new to get ready
    s.mesh = new THREE.Mesh(shape(s), m); s.mesh.name = "localart"; s.mesh.matrixAutoUpdate = false; s.mesh.receiveShadow = true; s.mesh.visible = false; R3.scene.add(s.mesh); sent++;
  }
  function drop(s) { s.want = 0; const m = s.mesh; if (!m) return; s.mesh = s.thing = null; R3.scene.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); }
  function sort(x, y) {
    const l = spots.map(s => [Math.hypot(s.x - x, s.y - y), s]).sort((a, b) => a[0] - b[0]); l.forEach(([d, s], i) => { if (d > FAR + 60 || i >= MOST) return drop(s); if (d > FAR && !s.mesh) return; s.want = 1; if (!s.mesh && !(s.shut > 2)) load(s);
      const c = WORLD.near(s.x - (s.on ? 0 : s.nx), s.y - (s.on ? 0 : s.ny), 1)[0]; s.up = !!(c && c.built); s.thing = s.on && s.up ? c.things.find(t => t.k === s.on && Math.hypot(t.x0 - s.x, t.y0 - s.y) < 0.3) : null; });
  }
  hooks.frame.push(dt => {
    if (!asked) { if (S() !== "play" && S() !== "title") return; asked = true; look(); } if (!spots.length) return; if ((pace -= dt) < 0) { pace = 0.4; sort(camX, camY); }
    for (const s of spots) { const m = s.mesh; if (!m) continue; const t = s.thing; m.visible = s.up && (!s.on || !!t && !t.gone); if (!m.visible) continue; if (t && t.mesh && t.mesh[0]) m.matrix.copy(t.mesh[0].matrix); else m.matrix.makeTranslation(s.x, 0, s.y); m.matrixWorldNeedsUpdate = true; }
  });
  // who made it, once each, when you get close and nobody else is talking
  let t = 0; hooks.step.push(dt => {
    if (!spots.length || (t -= dt) > 0) return; t = 0.5; if (S() !== "play" || DEMO.on || STRESS.on || MISSIONS.cur || env.cine || GAME.shop || GAME.S.stars) return;
    for (const s of spots) { if (told.has(s.q.id) || !s.mesh || !s.mesh.visible) continue; const dx = car.x - s.x, dy = car.y - s.y, d = Math.hypot(dx, dy); if (d > (s.k === "box" ? 12 : 42) || s.k !== "box" && (dx * s.nx + dy * s.ny) / (d || 1) < 0.15) continue; if (HUD.chat(`"${s.q.title}" by ${s.q.by}`, 3.4)) told.add(s.q.id); return; }
  });
  return { build, place, raise, put, look, get boxes() { return all(); }, get spots() { return spots; }, get sent() { return sent; } };
})();
