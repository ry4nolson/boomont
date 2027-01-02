// the job "30 minutes or less": big brutus's delivery car, fourteen pizzas stacked on the roof and nothing holding them down. beat it and you can keep delivering for cash.
// missions.js starts it, this is all of it. it comes down after the title, so nothing in here holds anybody up.
// the boxes lean with the car. lean them too far, hit something or hit a pothole and the top one's gone. the potholes with orange circles are real ones you can feel, and they're only there while you're on the clock.
// what everybody says is ORDERS. how touchy the stack is is TIP and JOLT. how many potholes is GAP.
"use strict";
window.PIZZA = (() => {
  const S = GAME.S, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), speed = v => Math.hypot(v.vx, v.vy), MAX = 14, HIGH = 0.085, WIDE = 0.56;
  const DOCK = { x: BRUTUS.CAR.x, y: BRUTUS.CAR.y, a: BRUTUS.CAR.a + Math.PI, z: 0 }, LOT = { x: -2480.6, y: 402.5, z: 0 };      // parked in the hole, pointed out of it this time
  const TIP = [31, 46], JOLT = 10, GAP = [75, 150];      // meters a second squared it takes to tip a full stack: in a turn, and on the gas or the brakes. how fast is too fast for a pothole. meters between them
  const ORDERS = [
    { at: [-2709, 355], n: 2, who: "dad", ask: st => `two for a guy on ${st}. easy on the turns, nothing's tied down.`, ty: "guy: twenty nine minutes. dang it.", less: "guy: i ordered two. one of us isn't eating, and it's my house." },
    { at: [-2608, 266], n: 3, who: "polo", ask: st => `three for a bachelor party on ${st}`, ty: "groom: it's just me. she called it off. gimme all three.", less: "groom: first the wedding, now this." },
    { at: [-2483, 903], n: 1, who: "dress", ask: st => `one for book club on ${st}`, ty: "her: nobody read the book. set it down by the wine.", less: "her: that's it?" },
    { at: [-2290, 1142], n: 2, ask: () => "two for the fortress. don't touch the fence.", ty: "speaker: set it down. back away. we already counted both.", less: "speaker: we had eyes on you the whole way. we saw where the other one went." },
  ];
  const TALK = [[0.6, "brutus: my last driver quit. car's loaded. it knows the way out."], [5, "brutus: thirty minutes or it's free. my watch runs fast."], [9.4, "brutus: i sprayed circles around the potholes. city wasn't gonna."]];
  const LOST = ["there goes one. somebody's dog is having a great day.", "that one's part of the road now", "pepperoni in the gutter. leave it.", "brutus felt that", "another one down. the ants send their love."];

  // ---------------------------------------------------------------- the stack
  let P = null, air = [], lying = [], lastSaid = 0;
  const load = (v, n) => { P = { v, n, lx: 0, lz: 0, ux: 0, uz: 0, al: 0, af: 0, vx: v.vx, vy: v.vy, cool: 0, in: null, hop: 0, up: 0, hit: 0, lost: 0 }; };
  const roof = (v, i, lx, lz) => { const k = (i / MAX) ** 1.4 * 0.75, c = Math.cos(v.a), s = Math.sin(v.a), f = -0.3 + lz * k, r = lx * k; return { x: v.x + s * f + c * r, y: v.y - c * f + s * r, z: (v.z || 0) + v.spec.ht + 0.03 + i * HIGH }; };
  function drop(dx, dz, quiet) {
    if (!P || P.n < 1) return; const v = P.v, q = roof(v, --P.n, P.lx, P.lz), c = Math.cos(v.a), s = Math.sin(v.a), l = Math.hypot(dx, dz) || 1, r = dx / l * 3.2, f = dz / l * 2.4; P.cool = 0.5; P.lost++; P.lx *= 0.4; P.lz *= 0.4; P.ux *= 0.3; P.uz *= 0.3;
    air.push({ ...q, a: v.a, vx: v.vx * 0.72 + c * r + s * f, vy: v.vy * 0.72 + s * r - c * f, vz: 1.6, p: 0, r: 0, sp: rand(-6, 6), sr: rand(-5, 5) }); SFX.thud(q.x, q.y); const now = performance.now(); if (!quiet && now - lastSaid > 5000) { lastSaid = now; HUD.toast(LOST[(P.lost - 1) % LOST.length], 2.4); }
  }
  function sway(dt) {
    const v = P.v, c = Math.cos(v.a), s = Math.sin(v.a), ax = (v.vx - P.vx) / dt, ay = (v.vy - P.vy) / dt, far = Math.hypot(ax, ay) > 400, k = Math.min(1, dt * 7); P.vx = v.vx; P.vy = v.vy; P.cool -= dt; P.hit -= dt; if (far) return;      // somebody moved the car
    P.al += (ax * c + ay * s - P.al) * k; P.af += (ax * s - ay * c - P.af) * k; const easy = 1 + (1 - P.n / MAX) * 0.5;      // a short stack's a steady one
    const tx = -P.al / TIP[0] / easy, tz = -P.af / TIP[1] / easy; P.ux += ((tx - P.lx) * 90 - P.ux * 11) * dt; P.uz += ((tz - P.lz) * 90 - P.uz * 11) * dt; P.lx = clamp(P.lx + P.ux * dt, -1.3, 1.3); P.lz = clamp(P.lz + P.uz * dt, -1.3, 1.3);
    if (Math.hypot(P.lx, P.lz) > 1 && P.cool <= 0) drop(P.lx, P.lz);
    if (v.air) P.up += v.air ? dt : 0; else { if (P.up > 0.35) { drop(rand(-1, 1), -1); drop(rand(-1, 1), -1, 1); } P.up = 0; }
    const w = v.kw ? Math.max(...v.kw) : 0; if (Math.abs(w - P.hop) > 0.03) { P.ux += rand(-2.5, 2.5); P.hop = w; }      // up a curb
    const sp = speed(v); if (P.in && D(P.in, v) > 4) P.in = null; if (!P.in && sp > 2.5 && !v.air) for (const h of near(v.x, v.y)) { if (!under(v, h)) continue; P.in = h; v.squash = 0.05 + Math.min(0.1, sp * 0.008); shake = Math.max(shake, Math.min(5, sp * 0.35)); SFX.bump(v.x, v.y, 1 + sp * 0.1); SFX.thud(v.x, v.y); if (sp > JOLT) drop(rand(-1, 1), -0.6); else P.ux += rand(-4, 4); break; }
  }
  function crash(n) { if (!P || n < 3 || P.hit > 0) return; P.hit = 1.5; if (n < 9) { P.ux += rand(-4, 4); return; } for (let i = 0; i < (n < 24 ? 1 : 2); i++) drop(rand(-1, 1), 1, i); }      // a tap rocks them, a real one costs you
  // off the roof, one at a time, to wherever they go
  function hand(n, to, done) { const v = P.v; n = Math.min(n, P.n); for (let i = 0; i < n; i++) { const q = roof(v, --P.n, P.lx, P.lz); air.push({ ...q, a: v.a, t: -i * 0.16, fx: q.x, fy: q.y, fz: q.z, to: { x: to.x, y: to.y, z: (to.z || 0) + 0.04 + i * HIGH }, p: 0, r: 0 }); } return n; }
  function flying(dt) {
    for (let i = air.length - 1; i >= 0; i--) {
      const o = air[i]; if (o.to) { o.t += dt; const t = clamp(o.t / 0.6, 0, 1); o.x = lerp(o.fx, o.to.x, t); o.y = lerp(o.fy, o.to.y, t); o.z = lerp(o.fz, o.to.z, t) + Math.sin(t * Math.PI) * 1.5; if (t > 0) o.a += dt * 7; if (t >= 1) { SFX.thud(o.x, o.y); lying.push(o); air.splice(i, 1); } continue; }
      o.vz -= 11 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.p += o.sp * dt; o.r += o.sr * dt; const g = groundAt(o.x, o.y, o.z).z + 0.13; if (o.z < g) { o.z = g; if (o.vz < -2.5) { o.vz *= -0.3; o.vx *= 0.5; o.vy *= 0.5; o.sp *= 0.4; o.sr *= 0.4; } else { o.p = o.r = 0; lying.push(o); air.splice(i, 1); } }
    }
    while (lying.length > 34) lying.shift();
  }

  // ---------------------------------------------------------------- the potholes brutus found
  let holes = null; const CELL = 40, K2 = (x, y) => Math.floor(x / CELL) * 4096 + Math.floor(y / CELL), luck = (a, b) => { const q = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return q - Math.floor(q); };
  function survey() {
    holes = new Map(); for (const r of MAP.roads) { if (r.c < 3 || r.c > 6 || r.nice || r.dirt) continue; const p = r.p; let d = 30 + luck(p[0], p[1]) * 90;
      for (let i = 0; i + 3 < p.length; i += 2) { const x0 = p[i], y0 = p[i + 1], dx = p[i + 2] - x0, dy = p[i + 3] - y0, l = Math.hypot(dx, dy) || 1; while (d < l) { const t = d / l, x1 = x0 + dx * t, y1 = y0 + dy * t, a = luck(x1, y1), b = luck(y1, x1); d += lerp(...GAP, a); if (x1 < -3300 || x1 > -1500 || y1 < -500 || y1 > 1500) continue; const o = (b < 0.5 ? -1 : 1) * r.w * (0.17 + a * 0.12), h = { x: x1 - dy / l * o, y: y1 + dx / l * o, r: 0.5 + b * 0.25, a: b * TAU }; if (groundAt(h.x, h.y, 0).z > 0.05) continue; const k = K2(h.x, h.y); holes.has(k) ? holes.get(k).push(h) : holes.set(k, [h]); } d -= l; } }
  }
  function near(x, y, R = CELL) { const l = []; if (!holes) return l; for (let i = -R; i <= R; i += CELL) for (let j = -R; j <= R; j += CELL) { const q = holes.get(K2(x + i, y + j)); if (q) l.push(...q); } return l; }
  const under = (v, h) => { const c = Math.cos(v.a), s = Math.sin(v.a), X = h.x - v.x, Y = h.y - v.y, r = X * c + Y * s, f = X * s - Y * c; return Math.hypot(Math.abs(r) - v.wid * 0.42, Math.abs(f) - v.len * 0.32) < h.r; };      // you can straddle one

  // ---------------------------------------------------------------- what it looks like
  let mesh = null;
  function make() {
    const t = new THREE.CanvasTexture(TEX.canvas(256, 128, g => {
      g.fillStyle = "#c99a62"; g.fillRect(0, 0, 256, 128); g.fillStyle = "#f4ead2"; g.fillRect(0, 0, 128, 112); g.strokeStyle = "#e0561a"; g.lineWidth = 5; g.strokeRect(6, 6, 116, 100); g.fillStyle = "#e0561a"; g.beginPath(); g.arc(64, 44, 25, 0, 7); g.fill(); g.fillStyle = "#f6c52a"; g.beginPath(); g.arc(64, 44, 19, 0, 7); g.fill(); g.fillStyle = "#b3221c"; for (const [x, y] of [[56, 37], [72, 40], [60, 53], [73, 53]]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
      const w = (s, x, y, f, col) => { g.font = `800 ${f}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = col; g.fillText(s, x, y); }; w("BIG BRUTUS", 64, 86, 23, "#1b1613"); g.fillStyle = "#e0561a"; g.fillRect(128, 0, 128, 64); g.fillStyle = "#fff3da"; g.fillRect(128, 0, 128, 4); g.fillRect(128, 60, 128, 4); w("BIG BRUTUS", 192, 24, 27, "#fff3da"); w("sorta fast", 192, 47, 18, "#f6c52a");
    })); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2;
    // a box with the lid at the top left of the picture and bare cardboard for the sides. the sign's two faces leaning on each other
    const geo = f => { const pos = [], nor = [], uv = [], q = (a, b, c, d, n, [u0, v0, u1, v1]) => { for (const [p, u, v] of [[a, u0, v0], [b, u1, v0], [c, u1, v1], [a, u0, v0], [c, u1, v1], [d, u0, v1]]) { pos.push(...p); nor.push(...n); uv.push(u, v); } }; f(q); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); return g; }, CARD = [0.6, 0.1, 0.9, 0.4];
    const sides = (q, x, z, h) => { q([-x, 0, z], [x, 0, z], [x, h, z], [-x, h, z], [0, 0, 1], CARD); q([x, 0, -z], [-x, 0, -z], [-x, h, -z], [x, h, -z], [0, 0, -1], CARD); q([x, 0, z], [x, 0, -z], [x, h, -z], [x, h, z], [1, 0, 0], CARD); q([-x, 0, -z], [-x, 0, z], [-x, h, z], [-x, h, -z], [-1, 0, 0], CARD); };
    const e = WIDE / 2, box = geo(q => { sides(q, e, e, HIGH - 0.008); q([-e, HIGH - 0.008, e], [e, HIGH - 0.008, e], [e, HIGH - 0.008, -e], [-e, HIGH - 0.008, -e], [0, 1, 0], [0.01, 0.13, 0.49, 0.99]); q([-e, 0, -e], [e, 0, -e], [e, 0, e], [-e, 0, e], [0, -1, 0], CARD); });
    const sign = geo(q => { const x = 0.42, h = 0.36, F = [0.502, 0.502, 0.998, 0.998]; q([-x, 0, 0.16], [x, 0, 0.16], [x, h, 0.03], [-x, h, 0.03], [0, 0.34, 0.94], F); q([x, 0, -0.16], [-x, 0, -0.16], [-x, h, -0.03], [x, h, -0.03], [0, 0.34, -0.94], F); q([-x, h, 0.03], [x, h, 0.03], [x, h, -0.03], [-x, h, -0.03], [0, 1, 0], CARD); for (const s of [1, -1]) q([s * x, 0, s * 0.16], [s * x, 0, -s * 0.16], [s * x, h, -s * 0.03], [s * x, h, s * 0.03], [s, 0, 0], CARD); });
    // a hole with a ragged edge, and a ring of spray paint by somebody in a hurry
    const pit = (() => { const pos = [], nor = [], col = [], n = 18, R = i => 1 + Math.sin(i * 5.1) * 0.13 + Math.sin(i * 2.3) * 0.09, at = (i, k, y) => { const a = i / n * TAU; return [Math.cos(a) * k, y, Math.sin(a) * k]; }, tri = (a, b, c, A, B, C) => { pos.push(...a, ...b, ...c); col.push(...A, ...B, ...C); for (let i = 0; i < 3; i++) nor.push(0, 1, 0); }, band = (i, a0, a1, b0, b1, y, A, B) => { tri(at(i, a0, y), at(i + 1, b1, y), at(i, b0, y), A, B, B); tri(at(i, a0, y), at(i + 1, a1, y), at(i + 1, b1, y), A, A, B); }, DEEP = [0.012, 0.01, 0.008], MUD = [0.07, 0.052, 0.036], ROCK = [0.3, 0.26, 0.2], PAINT = [1.3, 0.3, 0.03];
      for (let i = 0; i < n; i++) { const a = R(i), b = R((i + 1) % n); tri([0, 0, 0], at(i + 1, b * 0.7, 0), at(i, a * 0.7, 0), DEEP, DEEP, DEEP); band(i, a * 0.7, b * 0.7, a, b, 0, DEEP, MUD); band(i, a, b, a * 1.14, b * 1.14, 0, ROCK, ROCK); if (i !== 4) band(i, 1.62 + Math.sin(i) * 0.06, 1.62 + Math.sin(i + 1) * 0.06, 1.84 + Math.sin(i * 1.7) * 0.07, 1.84 + Math.sin((i + 1) * 1.7) * 0.07, 0.004, PAINT, PAINT); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); return g; })();
    const m = patch(new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), { fade: 1 }), dirt = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), { fade: 1 });
    mesh = { box: R3.inst(box, m, 70, []), sign: R3.inst(sign, m, 1, []), pit: R3.inst(pit, dirt, 60, [], false) };
  }
  function draw(night = 0) {
    if (!P && !air.length && !lying.length) { if (mesh) for (const k in mesh) if (mesh[k].count) { mesh[k].count = 0; R3.done(mesh[k]); } return; } if (!mesh) make(); const { box, sign, pit } = mesh; let n = 0;
    const put = (q, a, p = 0, r = 0) => { if (n < 70) R3.place(box, n++, q.x, q.y, q.z, a, p, r, 1); };
    if (P) { const v = P.v, c = Math.cos(v.a), s = Math.sin(v.a), p = v.nose || 0, t = v.tip || 0; for (let i = 0; i < P.n; i++) put(roof(v, i, P.lx, P.lz), v.a + Math.sin(i * 7.3) * 0.13, p - P.lz * 0.1 * i / MAX, t + P.lx * 0.1 * i / MAX); R3.place(sign, 0, v.x + s * 0.28, v.y - c * 0.28, (v.z || 0) + v.spec.ht, v.a, p, t, 1); sign.count = 1; if (night > 0.3) R3.light(v.x + s * 0.3, v.y - c * 0.3, 4.5, 1.1 * night, 0.5 * night, 0.14 * night); } else sign.count = 0;
    for (const o of air) put(o, o.a, o.p, o.r); for (const o of lying) if (Math.hypot(o.x - camX, o.y - camY) < 150) put(o, o.a, 0, 0);
    let h = 0; if (P) for (const o of near(car.x, car.y, CELL * 3)) if (h < 60 && Math.hypot(o.x - car.x, o.y - car.y) < 125) R3.place(pit, h++, o.x, o.y, 0.15, o.a, 0, 0, o.r); pit.count = h; box.count = n; for (const k in mesh) R3.done(mesh[k]);
  }
  hooks.step.push(dt => { if (P) sway(dt); if (air.length) flying(dt); if (!P && lying.length && !lying.some(o => D(o, car) < 160)) lying = []; });
  hooks.frame.push((dt, night) => draw(night));
  const clean = () => { P = null; };

  // ---------------------------------------------------------------- the job
  const rig = (m, K) => { if (!holes) survey(); const v = K.spawnCar("compact", DOCK, { color: 0xe0561a }); Object.assign(v, { x: DOCK.x, y: DOCK.y, a: DOCK.a }); m.vital = v; v.armorK = 0.4; m.crash = n => { if (car === v) crash(n); }; return v; };      // it already went through a building. it can take it
  const street = p => { const q = snapToRoad(p.x, p.y, 200, 6); return q.r && q.r.n !== undefined ? streetName(MAP.names[q.r.n]) : "the corner"; };
  // where you stop, and where they're standing
  const door = (K, [x, y]) => { const c = K.curbSpot({ x, y }, 0), l = Math.hypot(x - c.x, y - c.y) || 1, q = K.reach({ x: c.x + (x - c.x) / l * 4.2, y: c.y + (y - c.y) / l * 4.2, z: 0 }); return { x: c.x, y: c.y, z: c.z || 0, r: 6, q }; };
  const greet = (m, o, who) => { const p = makePerson(o.q.x, o.q.y, { who, crew: 1, safe: 1, a: Math.atan2(o.x - o.q.x, o.q.y - o.y) }); p.home = { x: p.x, y: p.y }; people.push(p); m.folks.push(p); return o.p = p; };
  const wait = m => { for (const p of m.folks) if (!p.down) { Object.assign(p, { ...p.home, vx: 0, vy: 0, amp: 0 }); if (D(p, car) < 45) p.a = Math.atan2(car.x - p.x, p.y - car.y); p.pose = p.happy > 0 || D(p, car) < 28 && !p.fed ? 2 : 0; } };
  const feet = o => ({ x: lerp(o.q.x, o.x, 0.28), y: lerp(o.q.y, o.y, 0.28), z: groundAt(o.q.x, o.q.y, 0).z });
  function start(m, K) {
    const v = rig(m, K), stops = ORDERS.map(o => ({ ...o, ...door(K, o.at) })), home = K.curbSpot({ x: YARD.AT.x + 11.8, y: YARD.AT.y - 2 }, 0), yard = { x: YARD.AT.x - 6, y: YARD.AT.y + 1, z: 0 }; stops.forEach(o => { if (o.who) greet(m, o, o.who); });
    load(v, MAX); m.n = MAX; m.sold = m.c = m.up = m.fed = 0; m.t = 34 + K.drivetime(v, stops[0], 12); S.cap = 1; env.trafficMul = 0.55;
    const tick = dt => {
      wait(m); const was = m.c; m.c += dt; for (const [t, s] of TALK) if (was < t && m.c >= t && !m.sold) HUD.toast(s, 3.8);
      if (P) m.n = P.n; HUD.meter(`pizzas  ${m.n}`, m.n / MAX * 100); K.tock(m, dt, v); if (m.t <= 0) return K.fail("thirty minutes. it's free. it's coming out of your pay, and there isn't any."); if (m.n < 1 && m.fed < stops.length) K.fail("that's all of them. you're just a guy in a car that smells good.");
    };
    const leg = i => K.drivetime(stops[i], stops[i + 1] || home, 12) + 9, easy = i => m => { const need = stops.slice(i).reduce((s, o) => s + o.n, 2); m.n = Math.max(m.n, need); m.t = Math.max(m.t, 25 + K.drivetime(v, stops[i] || home, 11)); load(v, m.n); };
    const steps = [K.getIn(v, "take brutus's car. it's in the hole."), ...stops.map((o, i) => { const st = K.goTo(o, o.ask(street(o)), { need: v, r: 8, tick, after: () => { const n = hand(o.n, feet(o)); m.sold += n; m.fed = i + 1; m.n = P.n; m.t += leg(i); if (o.p) { o.p.fed = 1; o.p.happy = 1; } SFX.cash(); HUD.toast(n < o.n ? o.less : o.ty, 3.6); } }); return i === 1 || i === 3 ? K.save(st, easy(i), [i === 1 ? "the bachelor party" : "the fortress", "the rest of them are still on the roof"]) : st; }),
      K.save(K.goTo(home, "last stop's no HOA, the house with the giant skeleton. he gets whatever's left.", { need: v, r: 8, tick, after: () => { m.bonus = Math.round(Math.max(0, m.t) * 4); HUD.timer(null); HUD.meter("", null); } }), easy(4), ["no HOA", "the skeleton's still hungry"]),
      { text: "", target: () => null, enter: () => { const n = hand(P.n, yard); m.sold += n; m.n = 0; HUD.toast(n ? "nobody came to the door. the skeleton looked at you, so you left it with him." : "nothing left. you showed the skeleton the empty roof. he's heard it before.", 4.2); }, tick: dt => { m.up += dt; v.vx = v.vy = 0; const k = clamp(m.up / 4.6, 0, 1), e = k * k * (3 - 2 * k), W = YARD.AT; env.cine = { pos: [lerp(W.x - 18, W.x - 25, e), lerp(1.8, 3.2, e), W.y + lerp(-3, -10, e)], look: [lerp(W.x - 6, W.x, e), lerp(0.9, 5.5, e), W.y + lerp(1, 0, e)], fov: 54 }; }, done: () => m.up > 4.8, after: () => { env.cine = null; GLIDE.go(); m.bonus += m.sold * 110; } }];
    return steps;
  }

  // ---------------------------------------------------------------- delivering for cash. it goes till the clock runs out, and every stop buys you more of it
  const THANKS = ["keep the change. it's a nickel.", "is it supposed to be folded?", "you drive like you're being chased.", "finally. we were about to cook.", "tell brutus he still owes me a window.", "i'm not wearing pants. just throw it.", "that's hot. sorta.", "you're the best part of my week. that's sad, huh."], SHORT = ["that's not all of it.", "where's the rest?", "i can see cheese on your bumper."], WHO = ["dad", "polo", "dress", "gym", "skirt", "jeans", "plant", "sunday"], FULL = 8;
  let pads = null; const houses = () => pads || (pads = query(LOT.x - 950, LOT.y - 950, LOT.x + 950, LOT.y + 950, "buildings").filter(b => b.t === 0 && b.h < 7 && (d => d > 150 && d < 900)(Math.hypot(b.cx - LOT.x, b.cy - LOT.y)) && Math.hypot(b.cx - YARD.AT.x, b.cy - YARD.AT.y) > 90 && (q => q && q.s.r.c > 3)(nearestRoad(b.cx, b.cy, 40, false, 6))));
  function shift(m, K) {
    const v = rig(m, K), steps = [K.getIn(v, "brutus's car is in the hole. it's loaded.")]; load(v, FULL); m.made = m.sold = m.trip = m.run = 0; m.t = 24; S.cap = 1; env.trafficMul = 0.55;
    const tick = dt => { wait(m); HUD.meter(`pizzas  ${P.n}`, P.n / FULL * 100); K.tock(m, dt, v); if (m.t <= 0) K.fail("kitchen's closed"); };
    const buy = (a, b) => { m.t += K.drivetime(a, b, Math.min(16, 12 + m.trip * 0.5)) + 5; };
    const pick_ = from => { const l = houses(), near_ = l.filter(b => { const d = Math.hypot(b.cx - from.x, b.cy - from.y); return d > 130 && d < 480; }); let best = null, far = 1e9; for (let i = 0; i < 14; i++) { const b = pick(near_.length ? near_ : l), d = K.drivetime(from, { x: b.cx, y: b.cy }, 1); if (d < far) { far = d; best = b; } if (d < 750) break; } return best; };      // some of these are next door and a mile by road
    const store = () => { buy(v, LOT); steps.push(K.goTo({ ...LOT, r: 6 }, P.n ? "that's the run. back to brutus for more." : "you're out. back to brutus for more.", { need: v, r: 8, tick, after: () => { m.trip++; m.run = 0; load(v, FULL); SFX.pickup(); HUD.toast(pick(["brutus: you again. good.", "brutus: these ones are hot. go.", "brutus: who's driving like that? oh. it's you.", "brutus: eight more. try to keep a few."]), 3); order(); } })); };
    const order = () => {
      const b = pick_(v), o = door(K, [b.cx, b.cy]), n = Math.min(3, P.n, 1 + Math.floor(Math.random() * 3)), p = greet(m, o, pick(WHO)); buy(v, o); m.run++;
      steps.push(K.goTo(o, `${["one", "two", "three"][n - 1]} for ${street(o)}`, { need: v, r: 8, tick, after: () => {
        const k = hand(n, feet(o)), pay = k * 25 + (k === n ? 10 + m.trip * 5 : 0); p.fed = p.happy = 1; m.sold += k; m.made += pay; if (pay) { GAME.pay(pay); SFX.cash(); } HUD.toast(`$${pay}. "${pick(k < n ? SHORT : THANKS)}"`, 3); while (m.folks.length > 3) { const q = m.folks.shift(), i = people.indexOf(q); if (i >= 0) people.splice(i, 1); } if (m.run > 2 || !P.n) store(); else order();
      } }));
    };
    order(); return steps;
  }
  MISSIONS.side({ id: "shift", game: "pizza", at: LOT, name: "deliver for brutus", tale: "$25 a pizza, if it gets there. every stop buys you more time.", open: () => !!SAVE.done.pizza, run: shift });
  const top = v => P && P.v === v && P.n ? v.spec.ht + 0.05 + P.n * HIGH : 0;      // how high the last one is, so the popups stay off them
  return { start, shift, clean, top, crash, drop, load, near, ORDERS, LOT, DOCK, houses, get stack() { return P; }, get air() { return air; }, get lying() { return lying; } };
})();
