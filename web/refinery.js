// the refinery. builds.js still makes the tanks and sheds the map knows about, this fills in everything between them: pipe racks, process
// units, stacks, flares, ball tanks and cooling towers. none of it is on the map, so the plan at the bottom is where to move things. badmonth.js borrows the same parts for the tire plant on i-10.
// it's all copies of twelve little shapes, sorted into 250 m squares. squares never get rebuilt, the graphics chip just skips the ones you can't see.
"use strict";
const REFINERY = (() => {
  const CELL = 250, SHAPES = ["box", "pipe", "drum", "tube", "fat", "dome", "cone", "ball", "cap", "deck", "rail", "cage"];
  const STEEL = [0.085, 0.095, 0.105], ZINC = [0.2, 0.21, 0.215], FOIL = [0.38, 0.39, 0.4], WHITE = [0.52, 0.51, 0.47], CREAM = [0.4, 0.34, 0.24], RUST = [0.16, 0.06, 0.03], CRETE = [0.27, 0.25, 0.215], YELLOW = [0.5, 0.33, 0.06], RED = [0.3, 0.05, 0.035], CAN = [0.17, 0.05, 0.035], GREEN = [0.085, 0.135, 0.115], DARK = [0.05, 0.053, 0.058];
  const cells = new Map(), solids = new Map(), lamps = new Map(), props = new Map(), pads = [], lights = [], fx = [], tips = [], bad = []; let made = null, seed = 409;
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + R() * (b - a), one = l => l[R() * l.length | 0], ck = (x, y) => Math.floor(x / CELL) + "," + Math.floor(y / CELL), into = (m, x, y, v) => { const k = ck(x, y); if (!m.has(k)) m.set(k, []); m.get(k).push(v); };

  // ---------------------------------------------------------------- putting pieces down
  // every piece is a unit shape with a matrix, a color, and how much the work lights catch it. big pieces draw from anywhere, small ones up to 600 m, and fine ones up to 260
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, "YXZ"), X = new THREE.Vector3(1, 0, 0), D = new THREE.Vector3();
  function put(shape, x, y, z, sx, sy, sz, col, o = {}) {
    if (o.flip) { Q.setFromAxisAngle(X, Math.PI); z += sy; } else if (o.dir) Q.setFromUnitVectors(X, o.dir); else Q.setFromEuler(E.set(0, -(o.a || 0), 0)); const k = 0.93 + R() * 0.14;
    into(cells, x, y, { shape, fine: o.fine ? 2 : (shape === "pipe" ? Math.max(sy, sz) < 0.24 : shape === "box" ? (sx < 0.36) + (sy < 0.36) + (sz < 0.36) > 1 && Math.max(sx, sy, sz) < 9 : shape === "cap" ? sy < 0.8 : false) ? 1 : 0, lit: o.lit ?? 1, m: M.compose(P.set(x, z, y), Q, S.set(sx, sy, sz)).toArray(), c: [col[0] * k, col[1] * k, col[2] * k] });
  }
  function solid(x, y, hw, hl, a, z0, z1) { into(solids, x, y, [x, y, hw, hl, a, z0, z1]); }
  // x, y is the middle, z is the bottom. w runs along a
  function box(x, y, z, w, l, h, a, col, o = {}) { put("box", x, y, z, w, h, l, col, { ...o, a }); if (z < 0.7 && z + h > 0.7 && !o.soft) solid(x, y, w / 2, l / 2, a, z, z + h); }
  function tube(x, y, z, r, h, col, o = {}) { put(o.shape || (r > 1.6 ? "fat" : "tube"), x, y, z, r, h, r, col, o); if (z < 0.7 && z + h > 0.7 && !o.soft) solid(x, y, r * 0.88, r * 0.88, 0, z, z + h); }
  // from one point to another: a pipe is round, a bar is square
  function run(shape, a, b, r, col, o = {}) { D.set(b[0] - a[0], b[2] - a[2], b[1] - a[1]); const l = D.length(); if (l < 0.05) return; put(shape, a[0], a[1], a[2], l, r, r, col, { ...o, dir: D.normalize() }); }
  const pipe = (a, b, r, col, o) => run("pipe", a, b, r, col, o);
  const bar = (a, b, w, col, o) => { D.set(b[0] - a[0], b[2] - a[2], b[1] - a[1]); const l = D.length(); if (l < 0.05) return; put("cage", a[0], a[1], a[2], l, w, w, col, { ...o, dir: D.normalize() }); };
  const lamp = (x, y, z, k = 1, warm = R() < 0.62) => lights.push([x, y, z, (warm ? 1 : 0.9) * k, (warm ? 0.52 : 0.92) * k, (warm ? 0.17 : 0.9) * k, 0.34, 0]), beacon = (x, y, z) => lights.push([x, y, z, 1.5, 0.06, 0.03, 0.6, 1 + R()]);
  // light on the ground, for the light map. same list the store lights are in. no bulb, the little ones on the decks are the bulbs
  const pool = (x, y, z, r, warm) => into(lamps, x, y, { x, y, z, wall: r, rgb: warm ? [1.15, 0.78, 0.4] : [0.95, 0.95, 0.88] });
  const prop = (k, x, y, a, col, s = 1) => into(props, x, y, { k, x, y, a, col, s });
  // a frame to work in: u runs along a, v runs across it
  const frame = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a), f = (u, v) => [x + u * c - v * s, y + u * s + v * c]; f.a = a; return f; };

  // ---------------------------------------------------------------- the parts of a refinery
  function platform(x, y, z, r, o = {}) { put("deck", x, y, z, r, 1, r, STEEL, { lit: 1.2 }); put("rail", x, y, z, r, 1, r, YELLOW, { fine: 1 }); const a = o.a ?? R() * TAU, n = o.n ?? 2; for (let i = 0; i < n; i++) lamp(x + Math.cos(a + i * TAU / n) * r, y + Math.sin(a + i * TAU / n) * r, z + 2.1, 0.8); }
  // a tall column: skirt, shell, round top, platforms, a ladder and the big pipe that comes off the top and down the side
  function column(x, y, r, H, col, side = R() * TAU) {
    tips.push([x, y, H, r]);
    const c = Math.cos(side), s = Math.sin(side), sk = 2.6; tube(x, y, 0, r * 1.12, sk, CRETE); tube(x, y, sk, r, H - sk, col); put("dome", x, y, H, r, r * 0.55, r, col);
    if (H > 28 && R() < 0.6) { const h = H * rr(0.35, 0.5); put("cone", x, y, h, r * 1.35, 2.2, r * 1.35, col); put("fat", x, y, sk, r * 1.35, h - sk, r * 1.35, col); }
    for (let z = rr(6, 9); z < H - 2; z += rr(6, 9)) platform(x, y, z, r + (r < 1.2 ? 1 : 1.5), { a: side, n: 2 }); platform(x, y, H - 0.3, r + 1.1, { n: 3 });
    const pr = clamp(r * 0.22, 0.16, 0.5), o = r * 1.36 + pr + 0.25, px = x + c * o, py = y + s * o; pipe([x, y, H + r * 0.5], [x, y, H + r * 0.55 + 1.2], pr, FOIL); pipe([x, y, H + r * 0.55 + 1.1], [px, py, H + r * 0.55 + 0.8], pr, FOIL); pipe([px, py, H + r * 0.55 + 1], [px, py, 6.2], pr, FOIL);
    const q = side + 1.9; put("box", x + Math.cos(q) * (r + 0.4), y + Math.sin(q) * (r + 0.4), 0.3, 0.42, H, 0.1, ZINC, { fine: 1, a: q + TAU / 4 }); if (H > 45) beacon(x, y, H + r * 0.6 + 0.5);
  }
  // a tank on its side
  function drum(f, u, v, z, r, L, col, along = 0) { const e = along ? [0, L / 2] : [L / 2, 0], a = f(u - e[0], v - e[1]), b = f(u + e[0], v + e[1]); run(r > 0.8 ? "drum" : "pipe", [...a, z + r], [...b, z + r], r, col); for (const q of [a, b]) put("cap", q[0], q[1], z + r, r * (along ? 1 : 0.5), r, r * (along ? 0.5 : 1), col, { a: f.a }); for (const k of [-0.28, 0.28]) { const q = f(u + (along ? 0 : L * k), v + (along ? L * k : 0)); if (z > 0.5) box(...q, 0, along ? r * 1.5 : 0.5, along ? 0.5 : r * 1.5, z + r * 0.5, f.a, z > 2.4 ? STEEL : CRETE); } }
  function exchangers(f, u, v, n) { for (let i = 0; i < n; i++) { const U = u + (i - (n - 1) / 2) * 2.7, c = one([FOIL, CREAM, WHITE, GREEN]); drum(f, U, v, 1, 0.62, 6.6, c, 1); drum(f, U, v, 2.8, 0.62, 6.6, c, 1); const a = f(U, v - 2.4), b = f(U, v - 2.4); pipe([...a, 3.8], [...b, 6], 0.16, RUST); } const q = f(u, v + 4.2); lamp(...q, 4.4); }
  function pumps(f, u, v, n) { for (let i = 0; i < n; i++) { const q = f(u + (i - (n - 1) / 2) * 2.6, v), k = f(u + (i - (n - 1) / 2) * 2.6, v + 1.3); box(...q, 0, 1.3, 3, 0.35, f.a, CRETE, { soft: 1 }); box(...q, 0.35, 0.7, 1.2, 0.8, f.a, one([GREEN, RED, STEEL])); tube(...k, 0.35, 0.42, 0.75, CREAM, { soft: 1 }); pipe([...k, 1], [...k, 5.4], 0.11, one([RUST, FOIL])); } }
  // a square furnace with a stack on it
  function heater(f, u, v, w, l, H, S2) {
    const q = f(u, v); for (const i of [-1, 1]) for (const j of [-1, 0, 1]) { const p = f(u + i * w * 0.45, v + j * l * 0.45); box(...p, 0, 0.4, 0.4, 2.6, f.a, STEEL); } box(...q, 2.5, w, l, H, f.a, [0.3, 0.29, 0.27]); for (let k = 0; k < 4; k++) box(...q, 2.5 + H * (k + 0.5) / 4, w + 0.3, l + 0.3, 0.22, f.a, STEEL);
    for (let k = 0; k < 5; k++) for (const e of [-1, 1]) { const p = f(u + e * (w / 2 + 0.12), v + (k - 2) * l / 5); box(...p, 2.5, 0.2, 0.26, H, f.a, STEEL); } box(...q, 2.5 + H, w * 0.62, l * 0.62, 1.7, f.a, ZINC); tube(...q, 4 + H, 1.15, S2 - H - 4, ZINC, { lit: 0.7 }); tips.push([...q, S2, 1.15]); platform(...q, 2.5 + H + 5, 2.7); platform(...q, S2 - 4, 2.3); beacon(...q, S2 + 0.6); for (let k = 0; k < 4; k++) { const p = f(u, v + (k - 1.5) * l / 4); lights.push([...p, 2, 2.2, 0.75, 0.18, 0.5, 0]); }
  }
  // a steel frame with floors. fill puts something inside it
  function tower(f, u, v, w, l, fl, fh, o = {}) {
    const H = fl * fh, C = o.col || STEEL, nu = Math.max(1, Math.round(w / 7)), nv = Math.max(1, Math.round(l / 7)); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { if (i && j && i < nu && j < nv) continue; const q = f(u + (i / nu - 0.5) * w, v + (j / nv - 0.5) * l); box(...q, 0, 0.42, 0.42, H, f.a, C); }
    for (let k = 1; k <= fl; k++) { const z = k * fh; for (const e of [-1, 1]) { box(...f(u, v + e * l / 2), z - 0.45, w, 0.3, 0.45, f.a, C); box(...f(u + e * w / 2, v), z - 0.45, 0.3, l, 0.45, f.a, C); for (const y of [0.55, 1.1]) { box(...f(u, v + e * l / 2), z + y, w, 0.06, 0.07, f.a, YELLOW, { fine: 1 }); box(...f(u + e * w / 2, v), z + y, 0.06, l, 0.07, f.a, YELLOW, { fine: 1 }); } } box(...f(u, v), z - 0.1, w, l, 0.1, f.a, ZINC, { lit: 1.2 }); for (const i of [-1, 1]) for (const j of [-1, 1]) if (R() < 0.75) lamp(...f(u + i * w * 0.5, v + j * l * 0.5), z - 0.8, 0.9); }
    for (let k = 0; k < fl; k++) for (const e of [-1, 1]) { const z = k * fh; if ((k + (e > 0)) % 2) bar([...f(u - w / 2, v + e * l / 2), z], [...f(u - w / 2 + w / nu, v + e * l / 2), z + fh], 0.2, C); else bar([...f(u + e * w / 2, v - l / 2), z], [...f(u + e * w / 2, v - l / 2 + l / nv), z + fh], 0.2, C); }
    for (let k = 0; k < fl; k++) { const z = k * fh, g = k % 2 ? 1 : -1, q = f(u + w / 2 + 1, v - g * 2.4), p = f(u + w / 2 + 1, v + g * 2.4); bar([...q, z], [...p, z + fh], 0.9, ZINC); }      // stairs up the end
  }
  // pipes on steel legs. path is [x, y, x, y, ...], goes over roads, and skips a leg wherever something's already standing
  const ways = [], GROUNDS = [[785, 1840, 1366, 2396], [1394, 1836, 1706, 2140], [1398, 2206, 1706, 2385]];
  function rack(path, o = {}) {
    if (!o.fans) for (let i = 0; i + 3 < path.length; i += 2) ways.push(path.slice(i, i + 4));
    const w = o.w || 6, z0 = o.z || 5.4, lv = o.lv || 2, dz = 2.1, n = path.length / 2, off = i => { let nx = 0, ny = 0; for (const k of [i - 1, i]) { if (k < 0 || k + 1 >= n) continue; const dx = path[2 * k + 2] - path[2 * k], dy = path[2 * k + 3] - path[2 * k + 1], l = Math.hypot(dx, dy); nx -= dy / l; ny += dx / l; } const l = Math.hypot(nx, ny) || 1, k = i && i < n - 1 ? 2 / l : 1; return [nx / l * k, ny / l * k]; }, N = Array.from({ length: n }, (_, i) => off(i)), at = (i, d) => [path[2 * i] + N[i][0] * d, path[2 * i + 1] + N[i][1] * d];
    for (let L = 0; L < lv; L++) { let d = -w / 2 + 0.35; while (d < w / 2 - 0.3) { const r = one([0.1, 0.14, 0.18, 0.18, 0.26, 0.36]), c = one([FOIL, FOIL, WHITE, RUST, CREAM, ZINC, FOIL, GREEN]); d += r; for (let i = 0; i + 1 < n; i++) pipe([...at(i, d), z0 + L * dz + r], [...at(i + 1, d), z0 + L * dz + r], r, c, { fine: r < 0.13, lit: 0.8 }); d += r + rr(0.12, 0.5); } }
    let t = 3; for (let i = 0; i + 1 < n; i++) { const ax = path[2 * i], ay = path[2 * i + 1], dx = path[2 * i + 2] - ax, dy = path[2 * i + 3] - ay, l = Math.hypot(dx, dy), a = Math.atan2(dy, dx), f = frame(ax, ay, a); for (; t < l; t += 7) {
      const legs = [-1, 1].map(e => f(t, e * w / 2)); if (!legs.every(q => open(...q, 0.5))) continue; for (const q of legs) box(...q, 0, 0.34, 0.34, z0 + (lv - 1) * dz, a, STEEL); for (let L = 0; L < lv; L++) box(...f(t, 0), z0 + L * dz - 0.36, 0.3, w + 0.5, 0.36, a, STEEL); if (R() < 0.45) { const q = legs[R() * 2 | 0]; lamp(...q, z0 - 0.5, 0.8); if (R() < 0.6) pool(...q, z0, 14, R() < 0.6); } } t -= l; }
    if (o.fans) for (let i = 0; i + 1 < n; i++) { const dx = path[2 * i + 2] - path[2 * i], dy = path[2 * i + 3] - path[2 * i + 1], l = Math.hypot(dx, dy), f = frame(path[2 * i], path[2 * i + 1], Math.atan2(dy, dx)), z = z0 + lv * dz + 0.6; for (let u = 4; u < l - 3; u += 6.4) fans(f(u, 0), z, f.a, w); }
  }
  // the big box fans on top of a rack
  function fans(q, z, a, w) { const f = frame(...q, a); box(...q, z, 6, w + 1.4, 1.1, a, ZINC); box(...q, z - 0.6, 5.6, 0.4, 0.6, a, STEEL); for (const e of [-1, 1]) { const p = f(0, e * (w + 1.4) / 4); tube(...p, z + 1.1, Math.min(1.55, w / 4), 0.55, FOIL, { shape: "tube" }); put("tube", ...p, z + 1.12, Math.min(1.4, w / 4 - 0.12), 0.56, Math.min(1.4, w / 4 - 0.12), DARK, { lit: 0 }); } }
  function stack(x, y, r, H, col, bands, o = {}) { tips.push([x, y, H, r]); put("cone", x, y, 0, r * 1.5, H * 0.5, r * 1.5, col, { lit: 0.6 }); solid(x, y, r * 1.35, r * 1.35, 0, 0, H * 0.5); tube(x, y, H * 0.499, r * 1.02, H * 0.501, col, { lit: 0.35 }); if (bands) for (const k of [0.8, 0.9]) tube(x, y, H * k, r * 1.05, H * 0.05, RED, { lit: 0.35 }); platform(x, y, H * 0.62, r + 1.6); platform(x, y, H - 2.5, r + 1.5); put("tube", x, y, H - 0.4, r * 0.86, 0.5, r * 0.86, DARK, { lit: 0 }); for (const a of [0, 2.1, 4.2]) for (const k of [0.5, 1]) beacon(x + Math.cos(a) * (r + 0.3), y + Math.sin(a) * (r + 0.3), H * k); if (o.steam) fx.push([x, y, H, o.steam, o.steam * 2.6, 0]); }
  function flare(x, y, H, big) { tube(x, y, 0, 0.55, H, ZINC, { lit: 0.4 }); box(x, y, 0, 3, 3, 0.8, 0, CRETE); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.4; for (const k of [0.45, 0.92]) bar([x + Math.cos(a) * H * 0.4, y + Math.sin(a) * H * 0.4, 0], [x, y, H * k], 0.07, STEEL, { lit: 0 }); } for (const k of [0.3, 0.6]) beacon(x, y, H * k); platform(x, y, H - 5, 1.8); fx.push([x, y, H, big, big * 2.3, 1]); }
  function ball(x, y, r) { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; tube(x + Math.cos(a) * r * 0.94, y + Math.sin(a) * r * 0.94, 0, 0.3, r + 1.8, WHITE); const b = a + TAU / 9; bar([x + Math.cos(a) * r * 0.94, y + Math.sin(a) * r * 0.94, 0.6], [x + Math.cos(b) * r * 0.94, y + Math.sin(b) * r * 0.94, r + 0.8], 0.09, STEEL, { fine: 1 }); } put("ball", x, y, r + 1.8, r, r, r, WHITE); platform(x, y, r * 2 + 1.7, 2.2, { n: 3 }); const a = R() * TAU; for (let i = 0; i < 9; i++) { const t0 = i / 9 * 1.5, t1 = (i + 1) / 9 * 1.5, p = t => [x + Math.cos(a + t * 0.9) * (r + 0.5) * Math.cos(t), y + Math.sin(a + t * 0.9) * (r + 0.5) * Math.cos(t), r + 1.8 + Math.sin(t) * (r + 0.5)]; bar(p(t0), p(t1), 0.8, YELLOW); } bar([x + Math.cos(a) * (r + 6), y + Math.sin(a) * (r + 6), 0], [x + Math.cos(a) * (r + 0.5), y + Math.sin(a) * (r + 0.5), r + 1.8], 0.8, YELLOW); pool(x + r + 3, y, 7, 20, 0); }
  function cooling(x, y, a, n) { const f = frame(x, y, a), W = 13; for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * W, q = f(u, 0); box(...q, 0, W - 0.3, 15, 10, a, [0.33, 0.27, 0.19]); for (let k = 0; k < 6; k++) for (const e of [-1, 1]) box(...f(u, e * 7.7), 0.8 + k * 1.05, W - 0.6, 0.5, 0.14, a, [0.2, 0.16, 0.11]); box(...q, 10, W - 0.2, 15.6, 0.3, a, CREAM); put("cone", ...q, 10.2, 5.2, 4.6, 5.2, CREAM); tube(...q, 14.6, 4, 0.5, CREAM); put("fat", ...q, 14.7, 3.7, 0.45, 3.7, DARK, { lit: 0 }); fx.push([...q, 14.5, 9 + R() * 3, 28 + R() * 12, 0]); lamp(...f(u + W / 2, 7.8), 11); lamp(...f(u + W / 2, -7.8), 11); } pool(...f(0, 14), 8, 22, 0); pool(...f(0, -14), 8, 22, 0); }

  // ---------------------------------------------------------------- whole units
  function pad(f, w, l) { const p = [[-w / 2, -l / 2], [w / 2, -l / 2], [w / 2, l / 2], [-w / 2, l / 2]].flatMap(q => f(...q)); pads.push(p); }
  // a process unit: a rack down the middle with the fans on it, and a row of tall and short stuff down each side
  function unit(x, y, a, w, l, tall) {
    const f = frame(x, y, a); pad(f, w, l); rack([...f(-w / 2 + 2, 0), ...f(w / 2 - 2, 0)], { lv: 3, w: 7, fans: 1 });
    for (const e of [-1, 1]) { let u = -w / 2 + 6; const v = e * (l / 4 + 2.5); let k = R() * 5 | 0; while (u < w / 2 - 5) {
      const t = k++ % 5; if (t === 0) { const r = rr(1.3, 2.3), H = tall * rr(0.75, 1.1); column(...f(u + 2, v), r, H, one([FOIL, FOIL, WHITE, CREAM]), a - e * TAU / 4); column(...f(u + 8.5, v + e * 2), r * 0.6, H * rr(0.55, 0.8), one([FOIL, ZINC, WHITE]), a - e * TAU / 4); u += 14; }
      else if (t === 1) { if (u > w / 2 - 9) break; exchangers(f, u + 4, v, 4); pumps(f, u + 4, e * (l / 2 - 3), 4); u += 12.5; }
      else if (t === 2) { if (u > w / 2 - 11) break; tower(f, u + 5, v, 9, 9, 3 + (R() * 3 | 0), 5); const c = one([FOIL, WHITE, CREAM]); tube(...f(u + 5, v), 5, 2.1, tall * 0.5, c); put("dome", ...f(u + 5, v), 5 + tall * 0.5, 2.1, 1.4, 2.1, c); put("cone", ...f(u + 5, v), 3.2, 1.2, 1.9, 1.2, c); u += 13; }
      else if (t === 3) { if (u > w / 2 - 9) break; for (const j of [0, 1]) drum(f, u + 4, v + (j - 0.5) * 5, 4.2, 1.25, 8, one([WHITE, FOIL])); pumps(f, u + 4, v, 3); u += 11; }
      else { const H = tall * rr(0.5, 0.75); for (let i = 0; i < 3; i++) column(...f(u + 1.5 + i * 4.6, v + (i % 2) * 2), 0.95, H * rr(0.8, 1.1), one([FOIL, WHITE]), a - e * TAU / 4); u += 15; } }
      for (let i = 0; i < 3; i++) pool(...f((i - 1) * w * 0.33, e * (l / 2 - 1)), 7, 20, R() < 0.6); }
  }
  // the cat cracker: two fat vessels up in a frame, big slanted ducts between them, and its own stack
  function cracker(x, y, a) {
    const f = frame(x, y, a); pad(f, 84, 50); tower(f, -14, 0, 18, 18, 3, 6); tube(...f(-14, 0), 18, 6.4, 17, [0.4, 0.39, 0.37]); put("dome", ...f(-14, 0), 35, 6.4, 4, 6.4, [0.4, 0.39, 0.37]); put("cone", ...f(-14, 0), 12, 6.4, 6, 6.4, ZINC, { flip: 1 }); platform(...f(-14, 0), 35, 7.6, { n: 6 }); platform(...f(-14, 0), 26, 8, { n: 6 });
    tower(f, 6, 0, 12, 12, 8, 6); tube(...f(6, 0), 24, 3.3, 34, FOIL); put("dome", ...f(6, 0), 58, 3.3, 2.4, 3.3, FOIL); platform(...f(6, 0), 57.5, 4.6, { n: 4 }); beacon(...f(6, 0), 61); pipe([...f(-9, 0), 22], [...f(6, 0), 12], 1, ZINC); pipe([...f(-12, 3), 12], [...f(6, 3), 27], 0.9, ZINC); pipe([...f(-14, 0), 39], [...f(-14, 0), 42], 1.3, ZINC); pipe([...f(-14, 0), 41.5], [...f(-34, 0), 30], 1.3, ZINC); pipe([...f(-34, 0), 30.6], [...f(-34, 0), 3], 1.5, ZINC); box(...f(-34, 0), 0, 10, 12, 11, a, CREAM);
    stack(...f(-34, 15), 1.9, 64, CRETE, 1, { steam: 7 }); column(...f(22, 8), 2.9, 48, FOIL, a); column(...f(30, -8), 1.6, 40, WHITE, a); column(...f(36, 9), 1.3, 34, FOIL, a); exchangers(f, 24, -16, 5); drum(f, 34, 19, 3.5, 1.7, 11, WHITE); pool(...f(0, 14), 8, 24, 1); pool(...f(-22, -14), 8, 24, 1); pool(...f(28, 0), 8, 24, 0);
  }
  // the coker: a row of drums on a concrete table with drill rigs on top. you can tell this one from miles off
  function coker(x, y, a) {
    const f = frame(x, y, a); pad(f, 92, 44); for (let i = 0; i < 6; i++) { const u = -30 + i * 9.4; for (const e of [-1, 1]) box(...f(u - 4.7, e * 5), 0, 1.3, 1.3, 15, a, CRETE); if (i === 5) for (const e of [-1, 1]) box(...f(u + 4.7, e * 5), 0, 1.3, 1.3, 15, a, CRETE);
      tube(...f(u, 0), 17, 3.7, 23, i % 2 ? [0.3, 0.27, 0.24] : [0.36, 0.33, 0.3]); put("cone", ...f(u, 0), 12, 3.7, 5, 3.7, ZINC, { flip: 1 }); put("dome", ...f(u, 0), 40, 3.7, 2, 3.7, ZINC);
      for (const p of [-1, 1]) for (const q of [-1, 1]) bar([...f(u + p * 2.6, q * 2.6), 44], [...f(u + p * 0.7, q * 0.7), 76], 0.32, STEEL); for (let k = 0; k < 5; k++) { const z = 47 + k * 6, s = lerp(2.5, 0.8, (z - 44) / 32); for (const e of [-1, 1]) { bar([...f(u - s, e * s), z], [...f(u + s, e * s), z], 0.16, STEEL); bar([...f(u + e * s, -s), z], [...f(u + e * s, s), z], 0.16, STEEL); bar([...f(u - s, e * s), z], [...f(u + s * 0.8, e * s * 0.8), z + 6], 0.12, STEEL); } } lamp(...f(u, 1), 60, 1); lamp(...f(u, -1), 50, 1); beacon(...f(u, 0), 77); }
    box(...f(-6.5, 0), 15, 60, 13, 1.2, a, CRETE); for (const z of [22, 29, 36, 43]) { for (const e of [-1, 1]) { box(...f(-6.5, e * 6), z, 60, 2, 0.2, a, ZINC, { lit: 1.2 }); for (const y1 of [0.55, 1.1]) box(...f(-6.5, e * 7), z + y1, 60, 0.07, 0.08, a, YELLOW, { fine: 1 }); for (let i = 0; i < 7; i++) lamp(...f(-34 + i * 9.4, e * 6.9), z - 0.5, 1); } } box(...f(-6.5, 0), 42.6, 60, 12, 0.3, a, ZINC, { lit: 1.2 }); for (let i = 0; i < 7; i++) for (const e of [-1, 1]) box(...f(-34.7 + i * 9.4, e * 6), 16, 0.35, 0.35, 27, a, STEEL);
    heater(f, 34, -10, 8, 16, 12, 46); heater(f, 34, 11, 8, 14, 12, 46); bar([...f(-37, 0), 0], [...f(-37, 0), 44], 2.4, ZINC, {}); box(...f(-6, 17), 0, 58, 9, 4.2, a, [0.035, 0.034, 0.035], { lit: 0.3 }); for (let i = 0; i < 4; i++) pool(...f(-30 + i * 18, 13), 9, 26, i % 2);
  }
  function boiler(x, y, a) { const f = frame(x, y, a); pad(f, 80, 56); box(...f(-8, 0), 0, 46, 22, 24, a, [0.32, 0.34, 0.34]); for (let i = 0; i < 7; i++) for (const e of [-1, 1]) box(...f(-28 + i * 6.7, e * 11.1), 0, 0.5, 0.4, 24, a, STEEL); for (const z of [8, 16]) for (const e of [-1, 1]) { box(...f(-8, e * 12), z, 46, 1.8, 0.2, a, ZINC, { lit: 1.2 }); for (let i = 0; i < 5; i++) lamp(...f(-26 + i * 9, e * 12.6), z - 0.6); } box(...f(-8, 0), 24, 20, 10, 5, a, ZINC); for (let i = 0; i < 3; i++) { stack(...f(24, -16 + i * 16), 2.5, 82, CRETE, 1, { steam: 10 }); pipe([...f(14, -16 + i * 16 * 0.6), 17], [...f(24, -16 + i * 16), 17], 1.4, ZINC); } tower(f, 4, 19, 10, 8, 4, 5); }

  // ---------------------------------------------------------------- where everything goes. x, y, and which way it faces
  const open = (x, y, r) => !buildingAt(x, y) && !query(x - r, y - r, x + r, y + r, "segs").some(s => segDist2(x, y, s.ax, s.ay, s.bx, s.by) < (s.r.w / 2 + r + 0.3) ** 2) && !query(x - 3, y - 3, x + 3, y + 3, "rails").some(q => { for (let i = 0; i + 3 < q.p.length; i += 2) if (segDist2(x, y, q.p[i], q.p[i + 1], q.p[i + 2], q.p[i + 3]) < 6) return true; return false; });
  function plan() {
    // racks. these follow the streets, one side
    rack([770, 1700, 770, 1940, 819, 2050, 819, 2200, 819, 2392]); rack([765, 1669, 960, 1669, 1150, 1671, 1338, 1674]); rack([1342, 1295, 1353, 1490, 1359, 1600, 1364, 1690, 1369, 1830, 1376, 2000]); rack([1377, 2075, 1382, 2240, 1386, 2400]);
    rack([822, 2285, 1000, 2285, 1190, 2285, 1380, 2285], { lv: 3, w: 7 }); rack([795, 1985, 1000, 1985, 1190, 1985, 1370, 1985, 1540, 1985, 1705, 1985], { lv: 3, w: 7 }); rack([1106, 1676, 1106, 1780, 1100, 1830, 1100, 1985]);
    unit(864, 2062, TAU / 4, 112, 58, 40); cracker(1016, 2024, 0); coker(1186, 2022, 0); unit(1333, 2168, TAU / 4, 100, 60, 46); unit(1222, 2340, TAU / 4, 82, 44, 36); { const f = frame(1222, 2340, TAU / 4); heater(f, 46, 0, 7, 12, 10, 38); }
    unit(1452, 2066, TAU / 4, 118, 56, 44); unit(1540, 2066, TAU / 4, 118, 60, 38); unit(1634, 2062, TAU / 4, 110, 60, 50); { const f = frame(1588, 2120, 0); heater(f, 0, 0, 8, 14, 12, 44); }
    boiler(1470, 1926, 0); cooling(1616, 1940, 0, 6); cooling(1500, 2338, 0, 5); for (let i = 0; i < 6; i++) ball(1476 + i * 40, 1864, 9.5); { const f = frame(1576, 1864, 0); pad(f, 236, 40); }
    flare(1664, 2330, 88, 5.5); flare(1636, 2236, 66, 3.6); flare(1486, 1736, 78, 4.4);
    for (const [x, y, a] of [[1240, 2262, 0], [900, 1965, 0], [1300, 2250, 0]]) { const f = frame(x, y, a); for (let i = 0; i < 3; i++) if (open(...f(i * 5, 0), 3)) drum(f, i * 5, 0, 1.2, 1.6, 12, WHITE, 1); }
    // whatever fits in what's left
    const taken = (x, y, r) => pads.some(p => x > Math.min(p[0], p[4]) - r && x < Math.max(p[0], p[4]) + r && y > Math.min(p[1], p[5]) - r && y < Math.max(p[1], p[5]) + r) || ways.some(q => segDist2(x, y, ...q) < (r + 4.5) ** 2);
    for (const [x0, y0, x1, y1] of GROUNDS) for (let x = x0 + 10; x < x1 - 8; x += 21) for (let y = y0 + 10; y < y1 - 8; y += 21) {
      const X = x + rr(-2, 2), Y = y + rr(-2, 2); if (taken(X, Y, 9) || ![-8.5, 0, 8.5].every(i => [-8.5, 0, 8.5].every(j => open(X + i, Y + j, 0.8)))) continue; const f = frame(X, Y, R() < 0.5 ? 0 : TAU / 4), t = R(); pads.push([-7, -7, 7, -7, 7, 7, -7, 7].map((v, i) => v + (i % 2 ? Y : X)));
      if (t < 0.2) { for (let i = 0; i < 3; i++) { const q = f((i - 1) * 5, 0), h = rr(7, 11), c = one([WHITE, CREAM, FOIL, GREEN]); tube(...q, 0, 2.1, h, c); put("dome", ...q, h, 2.1, 0.7, 2.1, c); } put("box", ...f(0, 0), 8, 14, 0.2, 1, ZINC, { a: f.a }); lamp(...f(0, 2.4), 9); }
      else if (t < 0.36) { exchangers(f, -1, 0, 4); pumps(f, 0, 6.4, 4); }
      else if (t < 0.52) { column(...f(-3, 0), rr(0.8, 1.3), rr(18, 34), one([FOIL, WHITE]), f.a); column(...f(3.4, 1), rr(0.6, 0.9), rr(12, 22), one([FOIL, CREAM]), f.a); drum(f, 0, -5.5, 2.6, 0.9, 7, WHITE); }
      else if (t < 0.66) { tower(f, 0, 0, 8, 8, 2 + (R() * 3 | 0), 4.6); tube(...f(0, 0), 4.6, 1.7, rr(8, 14), one([FOIL, WHITE, CREAM])); }
      else if (t < 0.8) { for (const k of [-1, 1]) drum(f, 0, k * 3.2, 1.3, 1.5, 11, one([WHITE, FOIL, CREAM])); pumps(f, 0, 7, 3); }
      else if (t < 0.83) { const c = one([CAN, RUST, GREEN, [0.07, 0.11, 0.17]]); box(...f(0, -3), 0, 12, 2.45, 2.6, f.a, c); box(...f(1, 2), 0, 12, 2.45, 2.6, f.a, one([CAN, RUST, CREAM])); if (R() < 0.5) box(...f(0, -3), 2.6, 12, 2.45, 2.6, f.a, RUST); }
      else for (let k = 0; k < 3; k++) for (let i = 0; i < 7 - k; i++) pipe([...f(-6, (i - 3) * 0.75 + k * 0.38), 0.36 + k * 0.64], [...f(6, (i - 3) * 0.75 + k * 0.38), 0.36 + k * 0.64], 0.36, i % 3 ? RUST : ZINC);
      if (R() < 0.7) pool(...f(6, 6), 7, 19, R() < 0.6);
    }
    // the tank farm. a low wall around each tank with a gap to get in, and pipe on the ground between them
    for (const b of MAP.buildings) if (b.unit === "tank" && b.cy < 1830) {
      const r = (b.bb[2] - b.bb[0]) / 2, w = r + 8, g = R() * 4 | 0; for (let e = 0; e < 4; e++) { const f = frame(b.cx, b.cy, e * TAU / 4); for (let i = -3; i <= 3; i++) { const q = f(i * w * 2 / 7, w); if (e === g && Math.abs(i) < 2) continue; if (open(...q, 1.6) && open(...f((i - 0.5) * w * 2 / 7, w), 0.8) && open(...f((i + 0.5) * w * 2 / 7, w), 0.8)) box(...q, 0, w * 2 / 7 + 0.02, 0.35, 1.1, f.a, CRETE, { lit: 0.5 }); } }
      const f = frame(b.cx, b.cy, g * TAU / 4), v = [f(r - 0.2, -2), f(r + 5, -2)]; if (open(...v[1], 1)) { pipe([...v[0], 0.8], [...v[1], 0.8], 0.3, FOIL); box(...f(r + 2.5, -2), 0.3, 0.5, 0.9, 1.2, f.a, RED); } const l = f(-w + 1.4, -w + 1.4); if (open(...l, 1)) { tube(...l, 0, 0.16, 11, ZINC, { lit: 0 }); lamp(...l, 11.1, 1.6, false); pool(...l, 11, 26, 0); }
    }
    for (const [ax, ay, bx, by] of [[1030, 1300, 1030, 1664], [1105, 1310, 1105, 1664], [1186, 1310, 1186, 1664], [935, 1380, 935, 1600], [1268, 1310, 1268, 1664], [1060, 1750, 1300, 1750]]) { const l = Math.hypot(bx - ax, by - ay), n = Math.ceil(l / 12), f = frame(ax, ay, Math.atan2(by - ay, bx - ax)), cs = [FOIL, RUST, WHITE, FOIL], ok = i => open(...f(i * l / n, 0), 1.6) && open(...f((i + 0.5) * l / n, 0), 1.6) && open(...f((i + 1) * l / n, 0), 1.6); for (let i = 0; i < n; i++) if (ok(i) && i % 5 !== 2) { for (let k = 0; k < 4; k++) pipe([...f(i * l / n, k * 0.6 - 0.9), 0.62], [...f((i + 1) * l / n, k * 0.6 - 0.9), 0.62], 0.12 + k % 2 * 0.09, cs[k]); box(...f((i + 0.5) * l / n, 0), 0, 0.4, 2.6, 0.42, f.a, CRETE, { soft: 1 }); } }
    // what gets left lying around. you can hit these
    const JUNK = [["barrel", 0x2a4a8a], ["barrel", 0xb8402a], ["pallet", 0xa58a62], ["spool", 0x9a7a50], ["cone", 0xe0601a], ["tires", 0x222222], ["crate", 0x9a8a6a], ["propane", 0xd8d8d0], ["dumpster", 0x3a5a4a]]; for (const p of pads) for (let i = 0; i < 9; i++) { const e = R() * 4 | 0, t = R(), x = lerp(p[e * 2], p[(e * 2 + 2) % 8], t), y = lerp(p[e * 2 + 1], p[(e * 2 + 3) % 8], t), j = one(JUNK), n = j[0] === "barrel" ? 4 : 1; for (let k = 0; k < n; k++) { const X = x + k % 2 * 0.75, Y = y + (k >> 1) * 0.75; if (open(X, Y, 1)) prop(j[0], X, Y, R() * TAU, j[1]); } }
    for (const p of pads) for (let e = 0; e < 4; e++) { const x = (p[e * 2] + p[(e * 2 + 2) % 8]) / 2, y = (p[e * 2 + 1] + p[(e * 2 + 3) % 8]) / 2, a = Math.atan2(p[(e * 2 + 3) % 8] - p[e * 2 + 1], p[(e * 2 + 2) % 8] - p[e * 2]), f = frame(x, y, a), q = f(rr(-12, 12), -4.5); if (R() < 0.25 && [-6, 0, 6].every(u => { const c = Math.cos(a) * u, s = Math.sin(a) * u; return open(q[0] + c, q[1] + s, 1.8); })) { const c = one([CAN, [0.07, 0.11, 0.17], RUST, CREAM, GREEN]); box(...q, 0, 12, 2.45, 2.6, a, c); } }
  }

  // ---------------------------------------------------------------- shapes and paint
  function geo(k) {
    const g = k === "box" ? new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0) : k === "cage" ? new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0, 0) : k === "pipe" ? new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).rotateZ(-Math.PI / 2).translate(0.5, 0, 0) : k === "drum" ? new THREE.CylinderGeometry(1, 1, 1, 16, 1, true).rotateZ(-Math.PI / 2).translate(0.5, 0, 0) : k === "tube" ? new THREE.CylinderGeometry(1, 1, 1, 10, 1).translate(0, 0.5, 0) : k === "fat" ? new THREE.CylinderGeometry(1, 1, 1, 20, 1).translate(0, 0.5, 0) : k === "dome" ? new THREE.SphereGeometry(1, 16, 4, 0, TAU, 0, TAU / 4) : k === "cone" ? new THREE.CylinderGeometry(0.68, 1, 1, 16, 1, true).translate(0, 0.5, 0) : k === "ball" ? new THREE.SphereGeometry(1, 18, 12) : k === "cap" ? new THREE.SphereGeometry(1, 16, 4) : k === "deck" ? new THREE.CylinderGeometry(1, 1, 0.16, 12, 1) : null;
    if (g) return g; const p = [], n = [], bit = (a0, a1, y0, y1) => { const c = Math.cos((a0 + a1) / 2), d = Math.sin((a0 + a1) / 2), v = (a, y) => [Math.cos(a), y, Math.sin(a)]; p.push(...v(a0, y0), ...v(a1, y0), ...v(a1, y1), ...v(a0, y0), ...v(a1, y1), ...v(a0, y1)); for (let i = 0; i < 6; i++) n.push(c, 0, d); };      // the handrail
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, b = (i + 1) / 10 * TAU; for (const y of [0.52, 1.02]) bit(a, b, y, y + 0.08); bit(a - 0.02, a + 0.02, 0, 1.1); }
    const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); q.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); return q;
  }
  // the same shapes with the corners cut, for when it's more than a couple of blocks off. about a third of the triangles
  const bare = (g, n, from = g.index.count / 3 - n) => { const l = [...g.index.array]; l.splice(from * 3, n * 3); g.setIndex(l); return g; };      // takes the bottom off, nobody sees it from out there
  const rough = k => k === "box" ? bare(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), 2, 6) : k === "pipe" || k === "cage" ? new THREE.CylinderGeometry(k === "pipe" ? 1 : 0.6, k === "pipe" ? 1 : 0.6, 1, 4, 1, true).rotateZ(-Math.PI / 2).translate(0.5, 0, 0) : k === "drum" ? new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).rotateZ(-Math.PI / 2).translate(0.5, 0, 0) : k === "tube" ? new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, 0.5, 0) : k === "fat" ? bare(new THREE.CylinderGeometry(1, 1, 1, 8, 1).translate(0, 0.5, 0), 8) : k === "dome" ? new THREE.SphereGeometry(1, 8, 2, 0, TAU, 0, TAU / 4) : k === "cone" ? new THREE.CylinderGeometry(0.68, 1, 1, 8, 1, true).translate(0, 0.5, 0) : k === "ball" ? new THREE.SphereGeometry(1, 12, 8) : k === "cap" ? new THREE.SphereGeometry(1, 6, 4) : k === "deck" ? bare(new THREE.CylinderGeometry(1, 1, 0.16, 6, 1), 6) : null;
  const uP = { uLow: { value: 0 }, uFine: { value: 260 } };
  function paint(fine) {
    const m = patch(new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0.05, side: fine ? THREE.DoubleSide : THREE.FrontSide }), { fade: 1, plant: fine ? 2 : 1 }), was = m.onBeforeCompile;
    m.onBeforeCompile = sh => {
      was(sh); Object.assign(sh.uniforms, uP); sh.vertexShader = "attribute float lit; varying vec2 vLit;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvLit = vec2(lit, fract(sin(floor(instanceMatrix[3].x / 7.) * 12.98 + floor(instanceMatrix[3].z / 7.) * 78.23) * 437.58));");
      let f = "uniform float uLow, uFine; varying vec2 vLit;\n" + sh.fragmentShader;
      // tall stuff would go right through the camera up top, so it stops short of it. fine stuff thins out instead of popping
      f = f.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
{ float b = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (uLow < .5 && b > (uCam.y - vWP.y - 6.) / 12.) discard;${fine ? " if (b > (uFine - length(vWP - uCam)) / 50.) discard;" : ""} }`);
      // rain streaks, a seam every couple of meters, and grime down low
      f = f.replace("#include <color_fragment>", `#include <color_fragment>
{ float st = texture2D(uNoise, vec2((vWP.x + vWP.z) * .11, vWP.y * .012)).r * .6 + texture2D(uNoise, vec2((vWP.x - vWP.z) * .37, vWP.y * .03)).g * .4, bl = texture2D(uNoise, vWP.xz * .021 + vWP.y * .017).b; vec3 c = diffuseColor.rgb;
  c *= .72 + .56 * bl; c = mix(c, c * vec3(.62, .44, .32), smoothstep(.52, .68, st) * .62 * smoothstep(.75, .3, abs(inverseTransformDirection(normalize(vNormal), viewMatrix).y))); float aa = fwidth(vWP.y), s = abs(fract(vWP.y / 2.44) - .5) * 2.44; c *= 1. - .3 * smoothstep(1.17 - aa, 1.2, s) * step(abs(inverseTransformDirection(normalize(vNormal), viewMatrix).y), .4) * smoothstep(.5, .1, aa); c *= .6 + .4 * smoothstep(0., 3.5, vWP.y); diffuseColor.rgb = c; }`);
      // the work lights hang under every deck, so each stretch is brightest right below one. some corners got white bulbs, some got orange
      f = f.replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
if (uNight > .01 && vLit.x > .01) { float b = vWP.y / 6.6 + vLit.y, h = fract(b), n = texture2D(uNoise, vWP.xz / 71.).g, k = (.1 + .9 * h * h * smoothstep(1., .96, h)) * step(.3, fract(sin(floor(b) * 41.3 + vLit.y * 91.7) * 437.5)) + .06; vec3 bulb = mix(vec3(1.5, .84, .36), vec3(1.05, 1.12, 1.1), smoothstep(.47, .53, n)); totalEmissiveRadiance += diffuseColor.rgb * bulb * k * vLit.x * uNight * .95; }`);
      sh.fragmentShader = f;
    }; return m;
  }
  // flames and steam: flat cards that turn to face you
  let fxM = null;
  function makeFx() {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const n = fx.length + pipes().length, a = new Float32Array(n * 4), b = new Float32Array(n * 2); pipes().forEach((q, i) => a.set([q[0], q[2], q[1], 1], (fx.length + i) * 4)); fx.forEach((q, i) => { a.set([q[0], q[2], q[1], q[5]], i * 4); b.set([q[3] * (q[5] ? 1 : 2.4), q[4]], i * 2); }); g.setAttribute("iP", new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute("iS", new THREE.InstancedBufferAttribute(b, 2)); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uNoise: U.uNoise, uT: U.uT, uNight: U.uNight, uFog: U.uFog, uFogD: U.uFogD, uSunL: U.uSunL, uCam: U.uCam, uLow: uP.uLow },
      vertexShader: "attribute vec4 iP; attribute vec2 iS; uniform vec3 uCam; uniform float uLow; varying vec2 q; varying float k, sd, d; void main() { q = position.xy; k = iP.w; sd = fract(iP.x * .137 + iP.z * .071); vec3 v = iP.xyz - uCam; d = length(v.xz); vec2 r = normalize(vec2(-v.z, v.x) + 1e-4); vec3 p = iP.xyz; float up = q.y * iS.y; p.xz += r * q.x * iS.x; p.y += up * (k > .5 ? .9 : .75); p.x += pow(q.y, 1.4) * iS.y * (k > .5 ? .3 : .7); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); if (uLow < .5 && uCam.y < iP.y + 8.) gl_Position = vec4(2., 2., 2., 1.); }",
      fragmentShader: `uniform sampler2D uNoise; uniform float uT, uNight, uFogD; uniform vec3 uFog, uSunL; varying vec2 q; varying float k, sd, d;
void main() { float fg = 1. - exp(-pow(d / uFogD, 2.2)), x = q.x * 2., t = uT;
  if (k > .5) { float n = texture2D(uNoise, vec2(q.x * .35 + sd, q.y * .3 - t * .55)).r, n2 = texture2D(uNoise, vec2(q.x * .9 - sd, q.y * .7 - t * 1.1)).g; x += (n - .5) * 1.5 * q.y; float w = (.2 + .62 * sin(min(1., q.y * 1.25 + .06) * 3.0)) * (1.05 - q.y * .6), a = smoothstep(w, w * .25, abs(x)) * smoothstep(1., .35, q.y + (n2 - .4) * .75) * smoothstep(0., .03, q.y);
    vec3 c = mix(vec3(2.6, .5, .06), vec3(4.6, 2.2, .55), smoothstep(.25, .9, a)) * (.62 + .5 * uNight); gl_FragColor = vec4(mix(c, uFog, fg * .4) * a, a * .75); return; }
  float n = texture2D(uNoise, vec2(q.x * .3 + sd, q.y * .42 - t * .035)).r * .6 + texture2D(uNoise, vec2(q.x * .8 - sd, q.y * 1.1 - t * .08)).g * .4, w = .3 + .62 * sqrt(q.y), a = smoothstep(w, w * .15, abs(x) + (n - .5) * .5) * smoothstep(.34, .62, n + .16 - q.y * .1) * smoothstep(1., .25, q.y) * smoothstep(0., .04, q.y) * .75;
  vec3 c = uFog * .55 + uSunL * .16 + vec3(.075, .052, .03) * uNight * (1. - q.y * .7); gl_FragColor = vec4(mix(c, uFog, fg) * a, a); }` });
    fxM = new THREE.Mesh(g, m); fxM.frustumCulled = false; fxM.layers.enable(4); fxM.renderOrder = 9; R3.scene.add(fxM);
  }
  // new year's. the three flares go to 600 meters, and everything else with a top on it gets a fire too. 0 is how it always is. fireworks.js does this
  const inside = q => q[0] > 760 && q[0] < 1720 && q[1] > 1700 && q[1] < 2400; let three = null, many = null; const stacks = () => three ||= fx.filter(q => q[5] && q[0] > 1400 && inside(q)), pipes = () => many ||= tips.filter(q => q[2] > 15 && inside(q));
  function roar(l, k2 = () => 0) {
    if (!fxM) return; const b = fxM.geometry.attributes.iS; stacks().forEach((q, i) => { const k = l[i] || 0; b.setXY(fx.indexOf(q), q[3] * (1 + k * 27), q[4] + k * (600 - q[4])); });
    pipes().forEach((q, i) => { const k = k2(q, i); b.setXY(fx.length + i, k * (7 + q[3] * 5), k * (26 + q[2] * 1.1)); }); b.needsUpdate = true;
  }
  function make() {
    made = []; const geos = {}, cut = {}, mats = [paint(0), paint(0), paint(1)]; for (const k of SHAPES) { geos[k] = geo(k); cut[k] = rough(k) || geos[k]; }
    const size = p => { const l = [0, 4, 8].map(i => Math.hypot(p.m[i], p.m[i + 1], p.m[i + 2])).sort((a, b) => b - a); return l[1]; };
    for (const l of cells.values()) for (const fine of [0, 1, 2]) for (const k of SHAPES) {
      const q = l.filter(p => p.shape === k && p.fine === fine); if (!q.length) continue; q.sort((a, b) => size(b) - size(a)); const lit = new THREE.InstancedBufferAttribute(new Float32Array(q.map(p => p.lit)), 1), shape = s => { const g = new THREE.BufferGeometry(); for (const n of ["position", "normal"]) g.setAttribute(n, s.attributes[n]); g.setIndex(s.index); g.setAttribute("lit", lit); return g; }, g = shape(geos[k]);
      const m = new THREE.InstancedMesh(g, mats[fine], q.length), c = new THREE.Color(), tint = []; q.forEach((p, i) => { m.instanceMatrix.array.set(p.m, i * 16); c.setRGB(...p.c).toArray(tint, i * 3); }); m.instanceColor = new THREE.InstancedBufferAttribute(Uint8Array.from(tint, v => clamp(v, 0, 1) * 255), 3, true); m.computeBoundingSphere(); m.castShadow = !fine; m.receiveShadow = fine < 2; if (!fine) m.layers.enable(1); m.fine = fine; m.deck = k === "deck"; m.near = g; m.off = fine ? g : shape(cut[k]); m.all = q.length; m.big = q.filter(p => size(p) > 0.8).length; m.huge = q.filter(p => size(p) > 1.7).length; m.matrixAutoUpdate = false; m.whole = true; R3.scene.add(m); made.push(m);
    }
    cells.clear(); makeFx();
  }
  hooks.frame.push((dt, night, inLM) => {
    if (!made) make(); const cam = R3.camera.position, low = uP.uLow.value = env.cine ? 1 : GLIDE.low;
    for (const m of made) { const b = m.boundingSphere, d = Math.hypot(b.center.x - cam.x, b.center.z - cam.z) - b.radius; m.visible = d < (m.fine > 1 ? uP.uFine.value : m.fine ? 600 : 2400); m.castShadow = !m.fine && d < 160; m.layers.enable(5); if (d < 250) m.layers.enable(0); else m.layers.disable(0);      // the car mirrors only see the close ones
      if (m.visible) { m.geometry = d > 280 ? m.off : m.near; m.count = d > 600 && !m.fine ? m.huge : d > 400 && !m.fine ? m.big : m.all; if (!m.count || d > 700 && m.deck) m.visible = false; } }
    fxM.visible = Math.hypot(1300 - cam.x, 1950 - cam.z) < 3200 || Math.hypot(BADMONTH.C.x - cam.x, BADMONTH.C.y - cam.z) < 2600;
    for (const q of fx) if (q[5] && inLM(q[0], q[1], 120)) { const k = (0.35 + night) * (0.8 + 0.2 * Math.sin(U.uT.value * 9 + q[0]) * Math.sin(U.uT.value * 5.3)); R3.light(q[0], q[1], 110, 1.5 * k * (night + 0.02), 0.62 * k * (night + 0.02), 0.16 * k * (night + 0.02), 0, 40); }
  });

  // before the map gets cut into blocks: concrete under the units, so nobody parks there
  function build(map) {
    for (const [x0, y0, x1, y1] of GROUNDS) for (let x = x0; x < x1; x += 50) for (let y = y0; y < y1; y += 50) { const X = Math.min(x1, x + 50), Y = Math.min(y1, y + 50); map.areas.push({ k: "yard", own: 1, p: [x, y, X, y, X, Y, x, Y] }); }
    for (const [x, y, w, l] of [[864, 2062, 58, 112], [1016, 2024, 84, 50], [1186, 2022, 92, 44], [1333, 2168, 60, 100], [1222, 2340, 44, 82], [1452, 2066, 56, 118], [1540, 2066, 60, 118], [1634, 2062, 60, 110], [1470, 1926, 80, 56], [1576, 1864, 236, 40], [1616, 1940, 90, 26], [1500, 2338, 78, 26]]) { const p = [x - w / 2, y - l / 2, x + w / 2, y - l / 2, x + w / 2, y + l / 2, x - w / 2, y + l / 2]; map.areas.push({ k: "plant", own: 1, p }); }
  }
  const onPad = (x, y) => x > 760 && x < 1720 && y > 1290 && y < 2430 && pads.some(p => x > Math.min(p[0], p[4]) - 2 && x < Math.max(p[0], p[4]) + 2 && y > Math.min(p[1], p[5]) - 2 && y < Math.max(p[1], p[5]) + 2);
  let planned = false; const ready = () => { if (!planned) { planned = true; plan(); BADMONTH.plan({ frame, unit, cooling, boiler, flare, rack, ball, drum, heater, tube, put, box, pipe, platform, lamp, pool, prop, colors: { WHITE, CREAM, ZINC, FOIL, STEEL, RUST, CRETE, DARK } }); } };
  // world.js asks for these one block at a time
  function walls(c, solid) { ready(); for (const s of solids.get(c.k) || []) solid(...s); }
  function place(c, prop) { ready(); c.trees = c.trees.filter(t => !onPad(t.x, t.y)); for (const p of props.get(c.k) || []) prop(p.k, p.x, p.y, 0, p.a, p.col); c.lamps.push(...lamps.get(c.k) || []); }
  return { build, walls, place, get stacks() { return stacks(); }, get pipes() { return pipes(); }, roar, get lights() { ready(); return lights; }, get made() { return made; }, fx };
})();
