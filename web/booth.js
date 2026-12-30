// all your bad sides, the 360 photo booth on laurel by the interstate. park on the round thing, time slows down, the camera goes around you and the arm shoots money.
// shoot() is the camera move by itself and works anywhere. the mission "action shots" uses it in the air, sideways and next to a cop.
// the name, the owner and the jokes are all made up. to change the name, change NAME and the two big lines in panel().
"use strict";
const BOOTH = (() => {
  const NAME = "all your bad sides", AT = { x: -1411, y: 397 }, R = 4.9, RAIL = 6.1, WALL = 10.6, LOT = [-1424, 383, -1397, 411];      // the platform, the track the arm rides on, how far back the curtain is, and the ground nobody parks on
  const PINK = "#ff3f8e", YEL = "#ffd23f", INK = "#15101c", F = f => `800 ${f}px "Barlow Condensed", "Arial Narrow", sans-serif`;

  // ---------------------------------------------------------------- the signs. one 512 by 256 picture, in this place's own spot in the big picture of tall signs (world.js), so it costs no picture memory
  const CELL = { name: [0, 0, 512, 150], what: [0, 150, 512, 40], still: [0, 190, 171, 66], wind: [171, 190, 170, 66], money: [341, 190, 171, 66] }; let home = null;
  function line(g, t, x, y, f, max, col) { g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, x, y); }
  function panel(g) {
    g.fillStyle = INK; g.fillRect(0, 0, 512, 256); g.save(); g.beginPath(); g.rect(0, 0, 512, 150); g.clip(); g.translate(256, 75);
    for (let i = 0; i < 28; i++) { g.fillStyle = i % 2 ? "#3a1238" : "#24102c"; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 300, i / 28 * TAU, (i + 1) / 28 * TAU); g.fill(); } g.restore();
    for (const [t, y, col] of [["ALL YOUR", 42, YEL], ["BAD SIDES", 108, "#ffffff"]]) { line(g, t, 260, y + 5, 80, 470, PINK); line(g, t, 256, y, 80, 470, col); }
    g.fillStyle = PINK; g.fillRect(0, 150, 512, 40); line(g, "360 photo booth. to complain, 409-555-0109", 256, 172, 30, 490, "#ffffff");
    for (const [k, bg, ink, a, b] of [["still", YEL, INK, "hold still", "or don't"], ["wind", "#38d6e8", INK, "hair by", "two box fans"], ["money", "#8fd672", INK, "money gun", "money's fake"]]) { const [x, y, w, h] = CELL[k]; g.fillStyle = bg; g.fillRect(x, y, w, h); line(g, a, x + w / 2, y + 21, 32, w - 16, ink); line(g, b, x + w / 2, y + 49, 26, w - 16, ink); }
  }
  function spare(g, nm, x, y, w, W) { if (nm !== NAME) return false; g.save(); g.translate(x, y); g.scale(w / 512, w / 512); g.textAlign = "center"; g.textBaseline = "middle"; panel(g); g.restore(); home = [x / W, y / W, w / 512 / W]; return true; }

  // ---------------------------------------------------------------- what's standing there
  // before the map gets indexed: no parking on this end of the lot
  function build(map) { const [a, b, c, d] = LOT; map.areas.push({ k: "clear", p: [a, b, c, b, c, d, a, d], own: 1 }); }
  const mine = c => c.i === Math.floor(AT.x / 250) && c.j === Math.floor(AT.y / 250), bulb = i => { const a = i / 20 * TAU; return [AT.x + Math.cos(a) * (R - 0.17), AT.y + Math.sin(a) * (R - 0.17)]; };
  // once a block: who can't park here, and the lights. raise is what's built, and that happens again every time you come back
  function place(c) {
    if (!mine(c)) return; const { x, y } = AT, [x0, y0, x1, y1] = LOT, near = s => s.x > x0 - 2.5 && s.x < x1 + 2.5 && s.y > y0 && s.y < y1 + 2.5; for (const k of ["autoSpots", "lotSpots"]) if (c[k]) c[k] = c[k].filter(s => !near(s));
    const L = c.strings = c.strings || []; for (let i = 0; i < 20; i++) { const q = bulb(i); L.push({ x: q[0], y: q[1], z: 0.14, size: 0.11, c: i % 2 ? [1, 0.75, 0.3] : [1, 0.3, 0.6], spill: i % 5 ? 0 : 5, i }); }
    for (const e of [-1, 1]) c.lamps.push({ x: x + e * 4, y: y + WALL - 1.6, z: 4.4, wall: 13, lot: 1, rgb: e < 0 ? [2.2, 0.6, 1.4] : [1.4, 0.9, 2.2] });
  }
  function raise(c, { loose, box, bucket }) {
    if (!mine(c)) return; const { x, y } = AT, UP = [0, 1, 0], kit = bucket("kit"), pk = [0.95, 0.16, 0.42], yl = [1, 0.66, 0.1], wt = [0.95, 0.93, 0.9], bk = [0.05, 0.045, 0.06], st = [0.55, 0.57, 0.6];
    const ring = (r0, r1, h, n, col) => { for (let i = 0; i < n; i++) { const P = (r, k) => { const a = (i + k) / n * TAU; return [x + Math.cos(a) * r, h, y + Math.sin(a) * r, 0.125, 0.875]; }; kit.quad(P(r0, 0), P(r1, 0), P(r1, 1), P(r0, 1), UP, col(i)); } };
    ring(0, R - 0.35, 0.075, 48, i => (i >> 1) % 3 === 0 ? pk : (i >> 1) % 3 === 1 ? wt : yl); ring(0, 1.1, 0.085, 24, () => bk); ring(R - 0.35, R, 0.08, 48, () => bk); ring(RAIL - 0.24, RAIL + 0.24, 0.06, 64, i => i % 8 ? st : bk);
    for (let i = 0; i < 48; i++) { const a = (i + 0.5) / 48 * TAU, n = [Math.cos(a), 0, Math.sin(a)], P = (k, h) => { const b = (i + k) / 48 * TAU; return [x + Math.cos(b) * R, h, y + Math.sin(b) * R, 0.125, 0.875]; }; kit.quad(P(0, 0), P(1, 0), P(1, 0.08), P(0, 0.08), n, pk); }
    for (let i = 0; i < 20; i++) { const q = bulb(i); kit.quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [q[0] + u * 0.1, 0.09, q[1] + v * 0.1, 0.125, 0.875]), UP, [3.4, 2.6, 1.2]); }
    // a sign facing the platform. k is which one, u is how far right of the middle you are looking at it
    const sign = (k, cx, cy, a, w, h0) => { if (!home) return; const [X, Y, W, H] = CELL[k], e = 0.8, [hx, hy, s] = home, u0 = hx + (X + e) * s, u1 = hx + (X + W - e) * s, v1 = 1 - hy - (Y + e) * s, v0 = 1 - hy - (Y + H - e) * s, nx = Math.sin(a), ny = -Math.cos(a), rx = -Math.cos(a), ry = -Math.sin(a), h = w * H / W, P = (i, z, u, v) => [cx + rx * i * w / 2 + nx * 0.03, z, cy + ry * i * w / 2 + ny * 0.03, u, v]; bucket("sign2").quad(P(-1, h0, u0, v0), P(1, h0, u1, v0), P(1, h0 + h, u1, v1), P(-1, h0 + h, u0, v1), [nx, 0, ny], [0.95, 0.95, 0.95]); };
    // the curtain. shiny on purpose
    const by = y + WALL; loose("backdrop", x, by, 0, 5.1, 0.3, 4.9, () => {
      for (const e of [-5, 5]) { box(x + e, 0, by, 0.22, 4.9, 0.22, 0, "kit", st); box(x + e, 0, by + 0.3, 0.9, 0.12, 1.5, 0, "kit", bk); } box(x, 4.7, by, 10.2, 0.2, 0.22, 0, "kit", st);
      for (let i = 0; i < 30; i++) { const k = 0.7 + (i * 7 % 5) * 0.11; box(x - 4.7 + i * 0.324, 0.08, by + (i % 2 ? 0.05 : -0.05), 0.33, 4.6, 0.1, 0, "kit", i % 6 < 3 ? [pk[0] * k, pk[1] * k, pk[2] * k] : [0.42 * k, 0.12 * k, 0.6 * k]); } box(x, 1.75, by - 0.16, 8.8, 2.62, 0.08, 0, "kit", bk); sign("name", x, by - 0.21, 0, 8.6, 1.8);
    }, { keep: 0.8, hard: 3.5, col: [0.8, 0.2, 0.45], legs: [[-5, 0, 0.3, 0.7], [5, 0, 0.3, 0.7]] });
    // the fans, the table with the props on it, and the small print
    for (const e of [-1, 1]) { const fx = x + e * 7.6, fy = y + 6.4, a = -e * 0.87; loose("fan", fx, fy, a, 0.75, 0.3, 2.3, () => { const s = Math.sin(a), k = Math.cos(a); box(fx, 0, fy, 1, 0.1, 0.7, a, "kit", bk); box(fx, 0.1, fy, 0.1, 0.7, 0.1, a, "kit", st); box(fx, 0.75, fy, 1.5, 1.5, 0.34, a, "kit", wt); for (const o of [0.19, -0.19]) { box(fx + s * o, 0.85, fy - k * o, 1.3, 1.3, 0.03, a, "kit", bk); for (let i = 0; i < 6; i++) box(fx + s * o * 1.1, 0.95 + i * 0.2, fy - k * o * 1.1, 1.3, 0.05, 0.04, a, "kit", st); } }, { keep: 0.95, hard: 1, col: [0.9, 0.9, 0.86] }); }
    { const tx = x - 9.4, ty = y - 1.5; loose("propstable", tx, ty, 0, 0.5, 1.4, 1.3, () => { box(tx, 0.72, ty, 0.9, 0.07, 2.7, 0, "kit", wt); for (const i of [-1, 1]) for (const j of [-1, 1]) box(tx + i * 0.38, 0, ty + j * 1.2, 0.06, 0.72, 0.06, 0, "kit", st); for (const j of [-0.17, 0.17]) box(tx, 0.79, ty - 0.9 + j, 0.05, 0.24, 0.28, 0, "kit", pk); box(tx, 0.92, ty - 0.9, 0.06, 0.05, 0.7, 0, "kit", pk); box(tx, 0.79, ty, 0.5, 0.06, 0.5, 0, "kit", yl); box(tx, 0.85, ty, 0.28, 0.26, 0.28, 0, "kit", yl); box(tx, 0.79, ty + 0.8, 0.2, 0.45, 0.32, 0, "kit", [0.1, 0.5, 0.2]); box(tx, 1.24, ty + 0.72, 0.16, 0.3, 0.09, 0, "kit", [0.1, 0.5, 0.2]); }, { keep: 0.96, hard: 0.8, col: [0.9, 0.4, 0.6] }); }
    for (const [k, sx, sy, a] of [["still", x - 7.4, y - 7.2, -0.5], ["wind", x + 9.6, y + 3, -1.5], ["money", x + 7.6, y - 7.2, 0.5]]) loose("sign", sx, sy, a, 0.95, 0.1, 1.5, () => { const n = Math.sin(a), k2 = Math.cos(a); box(sx, 0.55, sy, 1.98, 0.82, 0.07, a, "kit", bk); for (const e of [-0.8, 0.8]) box(sx + k2 * e, 0, sy + n * e, 0.07, 0.6, 0.4, a, "kit", bk); sign(k, sx + n * 0.04, sy - k2 * 0.04, a, 1.9, 0.6); sign(k, sx - n * 0.04, sy + k2 * 0.04, a + Math.PI, 1.9, 0.6); }, { keep: 0.96, hard: 0.8, col: [0.9, 0.7, 0.3] });
  }

  // ---------------------------------------------------------------- the arm and the money. both move, so they aren't in the block's mesh
  const MOST = 240, bills = []; let arm = null, cash = null, turn = Math.PI / 2, gunT = 0, left = 0, real = 0;
  function make() {
    const P = [], N = [], C = [], put = (g, col) => { g = g.index ? g.toNonIndexed() : g; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) C.push(...col); g.dispose(); }, bx = (w, h, d, x, y, z, col) => put(new THREE.BoxGeometry(w, h, d).translate(x, y, z), col);
    const geo = () => { const g = new THREE.BufferGeometry(); for (const [k, a] of [["position", P], ["normal", N], ["color", C]]) { g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); } P.length = N.length = C.length = 0; return g; }, mat = o => patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, ...o }), { fade: 1 });
    // it stands at the origin and looks down -z at whoever's on the platform
    bx(0.9, 0.22, 0.62, 0, 0.2, 0, [0.06, 0.06, 0.08]); for (const e of [-0.32, 0.32]) put(new THREE.CylinderGeometry(0.12, 0.12, 0.56, 10).rotateX(Math.PI / 2).translate(e, 0.13, 0), [0.02, 0.02, 0.02]); bx(0.12, 2.3, 0.12, 0, 1.4, 0, [0.5, 0.52, 0.55]); bx(0.1, 0.1, 0.8, 0, 2.5, -0.36, [0.5, 0.52, 0.55]);
    put(new THREE.TorusGeometry(0.34, 0.05, 6, 20).translate(0, 2.2, -0.72), [2.6, 2.5, 2.3]); bx(0.2, 0.36, 0.05, 0, 2.2, -0.72, [0.03, 0.03, 0.04]);      // the ring light, and the phone in it. it's just a phone
    bx(0.2, 0.26, 0.6, 0.36, 1.62, -0.24, [1, 0.62, 0.08]); bx(0.22, 0.09, 0.3, 0.36, 1.62, -0.6, [0.95, 0.16, 0.42]); bx(0.09, 0.3, 0.12, 0.36, 1.36, -0.05, [0.95, 0.16, 0.42]); bx(0.34, 0.07, 0.07, 0.18, 1.5, 0, [0.5, 0.52, 0.55]);      // the money gun
    arm = R3.inst(geo(), mat({}), 1, []);
    { const q = (w, h, z, col) => { for (const s of [1, -1]) put(new THREE.PlaneGeometry(w, h).rotateX(-s * Math.PI / 2).translate(0, s * z, 0), col); }; q(0.4, 0.18, 0.002, [0.3, 0.48, 0.27]); q(0.32, 0.11, 0.005, [0.62, 0.72, 0.5]); q(0.09, 0.09, 0.008, [0.22, 0.38, 0.2]); } cash = R3.inst(geo(), mat({ roughness: 0.9 }), MOST, [], false);
  }
  function spit() {      // one bill out of the gun, over the car and all over the lot
    const c = Math.cos(turn), s = Math.sin(turn), v = rand(5, 27), w = rand(-9, 9); if (bills.length >= MOST) bills.shift();
    bills.push({ x: AT.x + c * (RAIL - 0.7) + s * 0.36, y: AT.y + s * (RAIL - 0.7) - c * 0.36, z: 1.75, vx: -c * v - s * w, vy: -s * v + c * w, vz: rand(3.5, 8), a: rand(0, 7), p: 0, r: 0, s: rand(0, 7), t: 0, real });
  }
  let kept = 0;
  function flutter(dt) {
    const sp = Math.hypot(car.vx, car.vy);
    for (let i = bills.length - 1; i >= 0; i--) {
      const b = bills[i], dx = b.x - car.x, dy = b.y - car.y, d = Math.hypot(dx, dy); b.t += dt; if (b.t > 26) { bills.splice(i, 1); continue; }
      if (b.real && !cam && b.t > 1.2 && b.z < 2.2 && d < (car === player ? 1.5 : 2.6)) { bills.splice(i, 1); kept++; if (kept % 4 === 1) SFX.cash(); continue; }
      if (b.z <= 0.1 && b.vz <= 0) { b.z = 0.1; b.vx = b.vy = 0; b.p = b.r = 0; if (d < 3 && sp > 4) { b.vz = rand(1.5, 4); b.vx = car.vx * 0.35 + rand(-2, 2); b.vy = car.vy * 0.35 + rand(-2, 2); b.z = 0.12; } continue; }      // drive through it and it goes back up
      const k = Math.exp(-1.5 * dt), f = b.vz < 0 ? 1 : 0; b.vx *= k; b.vy *= k; b.vz = Math.max(-1.7, b.vz - 9 * dt); const w = Math.sin(b.t * 4.2 + b.s) * f; b.x += (b.vx + w * 1.1) * dt; b.y += (b.vy + Math.cos(b.t * 3.1 + b.s) * f * 0.8) * dt; b.z += b.vz * dt; b.a += dt * 2.5; b.p = b.t * (5 + b.s % 3); b.r = w * 0.7;
      if (buildingAt(b.x, b.y)) { b.vx = -b.vx; b.vy = -b.vy; }
    }
  }

  // ---------------------------------------------------------------- the camera move
  let cam = null; const ease = k => k * k * (3 - 2 * k);
  // secs is how long you watch it, slow is how fast the world goes meanwhile, turns is how many times around. r and up are where the camera is, from the car. done runs at the end
  function shoot(o = {}) {
    const S = GAME.S; if (cam || S.dead || S.busted || DEMO.on || STRESS.on) return false; const p = R3.camera.position, dx = p.x - car.x, dy = p.z - car.y, d = Math.hypot(dx, dy), foot = car === player;
    cam = { t: 0, secs: 2.6, turns: 1, slow: 0.12, r: foot ? 4 : 7.4, up: foot ? 1.7 : 2.3, clicks: 0, k: 1, on: car, ...o, a0: d > 1.5 ? Math.atan2(dy, dx) : Math.PI / 2, d0: Math.max(3, Math.min(d, 16)), z0: clamp(p.y - (car.z || 0), 1.5, 24) }; document.body.classList.add("lap"); aimCam(0); return true;
  }
  function aimCam(dt) {
    const c = cam, v = car, k = Math.min(1, c.t / c.secs), i = ease(clamp(k / 0.22, 0, 1)), a = c.a0 + ease(k) * c.turns * TAU, z = v.z || 0, up = lerp(c.z0, c.up + Math.sin(k * Math.PI) * 0.7, i), r = lerp(c.d0, c.r, i), ca = Math.cos(a), sa = Math.sin(a);
    let f = 1; if (up < 7) for (let q = 0.3; q <= 1.05; q += 0.075) if (buildingAt(v.x + ca * r * q, v.y + sa * r * q)) { f = Math.max(0.35, q - 0.12); break; } c.k = f < c.k ? f : c.k + (f - c.k) * Math.min(1, dt * 5);      // walls push it in
    const x = v.x + ca * r * c.k, y = v.y + sa * r * c.k; env.cine = { pos: [x, Math.max(z + up, groundAt(x, y, z).z + 0.6), y], look: [v.x, z + (v === player ? 1 : 0.75), v.y], fov: 58 }; c.a = a;
  }
  function stop(ok) { const c = cam; cam = null; env.cine = null; env.flash = 0; document.body.classList.remove("lap"); if (!GAME.S.dead && !GAME.S.busted) GAME.S.slow = 1; GLIDE.go(); if (ok && c.done) c.done(); }
  function roll(dt) {
    const S = GAME.S, c = cam; if (S.dead || S.busted || car !== c.on) return stop(false); const was = c.t; c.t += dt; aimCam(dt); S.slow = c.t > c.secs - 0.12 ? 0.6 : Math.max(c.slow, 1 - c.t * 7);
    env.flash = Math.max(0, 0.75 - (c.t % (c.secs / 2)) * 6); if (Math.floor(c.t / 0.33) > Math.floor(was / 0.33)) SFX.tick(); if (c.t >= c.secs) stop(true);
  }

  // ---------------------------------------------------------------- the booth itself. stop on it, missions or not
  const SAID = ["got it. that's your bad side.", "you blinked.", "that one's going on the wall.", "perfect. nobody can tell it's you.", "one more. no, never mind.", "the car looks great."]; let armed = true;
  function go() {
    const S = GAME.S; if (cam || S.enter || MISSIONS.cur || !armed || Math.hypot(AT.x - car.x, AT.y - car.y) > 4.6) return ""; if (S.stars) return "not with the cops here. they blink."; if (Math.hypot(car.vx, car.vy) > 1.2) return "";
    if (pose(0, () => HUD.toast(pick(SAID), 3))) COUNT.game("booth"); return "";
  }
  // the whole show: twice around, and the arm empties the money gun on you. good is 1 if somebody loaded it with the real stuff
  function pose(good, done) { if (!shoot({ secs: 5.4, turns: 2, slow: 0.3, home: 1, r: car === player ? 3.6 : 7.6, up: car === player ? 1.6 : 2.5, done })) return false; armed = false; if (good) { bills.length = 0; kept = 0; } left = 130; real = good; gunT = 0.5; HUD.toast("hold still", 1.6); return true; }
  hooks.ready.push(() => GAME.places.push({ kind: "booth", n: NAME, x: AT.x, y: AT.y, z: 0, r: R, go }));
  hooks.step.push(dt => {
    const S = GAME.S, now = dt / (S.slow || 1), dx = car.x - AT.x, dy = car.y - AT.y, d = Math.hypot(dx, dy); if (cam) roll(now); if (cam && cam.home && d < R + 1) { const k = Math.min(1, now * 2.2); car.x -= dx * k; car.y -= dy * k; } if (d > R + 2) armed = true; flutter(dt); if (d > 160) return;
    // the arm stays on the far side from you, so nobody runs into it. for the picture it goes around with the camera, across from it
    const to = cam && cam.a !== undefined && d < R + 1 ? cam.a + Math.PI : d > 0.5 ? Math.atan2(dy, dx) + Math.PI : turn, e = angDiff(to, turn); turn += cam && d < R + 1 ? e * Math.min(1, now * 9) : clamp(e, -dt * 2.6, dt * 2.6);
    if (left > 0) { if (d > 14) left = 0; else if ((gunT -= now) < 0) { if (gunT < -0.3) gunT = -0.3; while (gunT < 0 && left > 0) { gunT += 0.032; left--; spit(); if (left % 5 === 0) SFX.swing(); } } }
  });
  hooks.frame.push((dt, night) => {
    const d = Math.hypot(R3.camera.position.x - AT.x, R3.camera.position.z - AT.y); if (d > 400) { if (arm) { arm.count = cash.count = 0; R3.done(arm); R3.done(cash); } return; } if (!arm) make();
    const c = Math.cos(turn), s = Math.sin(turn), x = AT.x + c * RAIL, y = AT.y + s * RAIL; arm.count = 1; R3.place(arm, 0, x, y, 0.02, turn - Math.PI / 2, 0, 0, 1); R3.done(arm); bills.forEach((b, i) => R3.place(cash, i, b.x, b.y, b.z, b.a, b.p, b.r, 1)); cash.count = bills.length; R3.done(cash);
    if (night > 0.05) { const lx = x - c * 0.72, ly = y - s * 0.72; R3.light(x - c * 2.4, y - s * 2.4, 7, 1.5 * night, 1.4 * night, 1.25 * night); R3.glow(lx, ly, 2.2, 0.3, 1.6 * night, 1.5 * night, 1.4 * night); }
  });
  return { NAME, AT, build, place, raise, spare, shoot, pose, get on() { return !!cam; }, get kept() { return kept; }, get loose() { return bills.reduce((n, b) => n + (b.real ? 1 : 0), 0); }, get bills() { return bills.length; } };
})();
