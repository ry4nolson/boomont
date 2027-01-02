// new year's eve. fireworks are illegal in town, so everybody's shooting them off, all day and all night. at 8 there's a big one downtown on the river,
// the same second for everybody no matter where they're playing, and effoff joins in at the end. nobody asked effoff.
// it goes by beaumont's clock, not yours and not the game's, and it's every december 31. the rest of the year this file does nothing.
// ?fireworks in the address plays the show right now, any day. there's a button in the pause menu to watch it as many times as you want, all day and till midnight on january 1.
// nothing needs this while the game's loading, so main.js gets it once the title's up. ask for window.FIREWORKS?. from anywhere else.
"use strict";
window.FIREWORKS = (() => {
  const S = GAME.S, HOUR = 3600, END = 60, SOON = -600, PREVIEW = /[?&]fireworks\b/.test(location.search), D = Math.hypot;
  // T is seconds since the show started. 8 pm on december 31 there is 2 am on january 1 in utc, there's no daylight saving in the way
  const start = now => Date.UTC(new Date(now - 5 * 864e5).getUTCFullYear() + 1, 0, 1, 2), real = () => (Date.now() - start(Date.now())) / 1000;
  let mine = null, shown = false, went = false; const T = () => mine === null ? real() : (performance.now() - mine) / 1000, live = t => t > SOON && t < END;
  const street = t => t > -20 * HOUR && t < 8 * HOUR || PREVIEW, off = () => STRESS.on || DEMO.on || S.state !== "play";
  let seed = 409; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + R() * (b - a), one = l => l[R() * l.length | 0];      // its own dice, so the rest of the game rolls the same as always

  // ---------------------------------------------------------------- one shell
  const RED = [5, 0.7, 0.45], GOLD = [5, 2.7, 0.7], GREEN = [0.8, 4.6, 1.3], BLUE = [0.9, 1.9, 6], PINK = [5, 1, 3.6], WHITE = [4.4, 4.2, 3.8], TEAL = [0.6, 4, 4.2], PURPLE = [2.9, 1, 5.6], COLS = [RED, GOLD, GREEN, BLUE, PINK, WHITE, TEAL, PURPLE];
  const FONT = { B: "11110100011111010001100011000111110", O: "01110100011000110001100011000101110", M: "10001110111010110101100011000110001", N: "10001110011010110011100011000110001", T: "11111001000010000100001000010000100", 0: "01110100011000110001100011000101110", 1: "00100011000010000100001000010001110", 2: "01110100010000100110010001000011111", 3: "11110000010000101110000010000111110", 4: "00010001100101010010111110001000010", 5: "11111100001111000001000011000101110", 6: "01110100001000011110100011000101110", 7: "11111000010001000100010000100001000", 8: "01110100011000101110100011000101110", 9: "01110100011000101111000010000101110" };
  // where the pieces go, as if it went off at 1. flat ones face the camera
  const SHAPE = {
    ball(n) { return Array.from({ length: n }, (_, i) => { const u = 1 - (i + 0.5) / n * 2, a = i * 2.39996, q = Math.sqrt(1 - u * u), k = rr(0.9, 1.06); return [Math.cos(a) * q * k, Math.sin(a) * q * k, u * k]; }); },
    ring(n) { const a = R() * TAU, t = rr(0.3, 1.2), c = Math.cos(a), s = Math.sin(a); return Array.from({ length: n }, (_, i) => { const q = i / n * TAU, x = Math.cos(q), y = Math.sin(q) * Math.cos(t); return [x * c - y * s, x * s + y * c, Math.sin(q) * Math.sin(t)]; }); },
    heart(n) { return Array.from({ length: n }, (_, i) => { const q = i / n * TAU; return [Math.sin(q) ** 3, 0, (13 * Math.cos(q) - 5 * Math.cos(2 * q) - 2 * Math.cos(3 * q) - Math.cos(4 * q)) / 16]; }); },
    word(n, w) { const l = [], W = w.length * 6 - 1; [...w].forEach((c, j) => [...FONT[c]].forEach((b, i) => { if (b === "1") l.push([(j * 6 + i % 5 - W / 2 + 0.5) / W * 2, 0, (3 - (i / 5 | 0)) / W * 2]); })); return l; },
  };
  // t when it leaves the ground, up how long it climbs, z how high it opens, big how wide it gets (half, meters)
  const shell = (t, x, y, z, big, c, o = {}) => ({ t, x, y, x0: o.x0 ?? x, y0: o.y0 ?? y, z0: o.z0 || 0, z, big, c, up: o.up ?? 1.7, k: o.k || "ball", n: o.n || 70, life: o.life || (o.gold ? 4.6 : 2.6), gold: o.gold, crackle: o.crackle, core: o.core, word: o.word, loud: o.loud ?? 1, bits: null, went: 0 });
  // how many sparks are left to draw this frame. the lamps in town come out of the same pile (PMAX in render3d.js)
  let room = 0, full = false; const small = () => MAIN.level > 0;
  function spark(x, y, z, s, c, k) { if (room-- > 0) R3.glow(x, y, z, s, c[0] * k, c[1] * k, c[2] * k); }
  function draw(q, t, inLM, day) {
    const a = t - q.t; if (a < 0) return true; const cam = R3.camera.position, far = D(cam.x - q.x, cam.z - q.y, cam.y - q.z), dot = Math.max(q.big > 25 ? 5 : 1.7, far * (small() ? 0.016 : 0.02));
    if (a < q.up) { const at = k => { const e = 1 - (1 - k) ** 2; return [lerp(q.x0, q.x, k), lerp(q.y0, q.y, k), lerp(q.z0, q.z, e)]; }; for (let j = 0; j < 4; j++) { const k = a / q.up - j * 0.022; if (k > 0) spark(...at(k), dot * (0.9 - j * 0.17), GOLD, 0.7 - j * 0.15); } if (!q.went) { q.went = 1; if (a < 0.4) q.big < 25 ? whistle(q) : bang(q.x0, q.y0, 0, 0.16 * q.loud, 0.6); } return true; }
    const b = a - q.up; if (b > q.life) { q.bits = null; return false; }
    if (!q.bits) { const n = Math.round(q.n * (small() ? 0.85 : 1.25)); q.bits = SHAPE[q.k](q.k === "word" ? 0 : n, q.word); const yaw = Math.atan2(cam.z - q.y, cam.x - q.x) - TAU / 4; q.turn = [Math.cos(yaw), Math.sin(yaw)]; if (cam.y > q.z * 1.5 && far < 300) q.lay = 1; }
    if (q.went < 2) { q.went = 2; if (b < 0.5) { if (q.big > 25 && far < 500 && !day) env.flash = Math.max(env.flash, 0.1); bang(q.x, q.y, q.z, 0.62 * q.loud, q.big > 25 ? rr(0.62, 0.85) : rr(1.1, 1.5)); if (day) smoke(q); } } if (q.crackle && q.went < 3 && b > 0.9) { q.went = 3; if (b < 1.6) crackle(q); }
    const flat = q.k === "word" || q.k === "heart", drag = q.gold ? 1.15 : 1.9, go = q.big * (1 - Math.exp(-drag * b)) * (flat ? Math.min(1, 0.7 + b) : 1), sag = (q.gold ? 2.3 : flat ? 0.35 : 1.6) * b * b * Math.min(1, q.big / 30), f = clamp((q.life - b) / (q.life * (flat ? 0.35 : 0.65)), 0, 1) * (day ? 1.4 : 1);
    q.bits.forEach(([x, y, z], i) => {
      if (flat) { const w = x; x = w * q.turn[0]; y = w * q.turn[1]; if (q.lay) { x = w; y = -z; z = 0; } } let k = f; if (q.crackle && b > 0.9) k *= (Math.sin(i * 91.7 + Math.floor(b * 22) * 7.3) > 0.35 ? 1.6 : 0.05); else if (b > q.life * 0.55 && !flat) k *= 0.45 + 0.55 * Math.abs(Math.sin(i * 12.9 + b * 31));
      const c = q.core && i % 3 === 0 ? q.core : q.crackle && b > 0.9 ? WHITE : q.c, m = q.core && i % 3 === 0 ? 0.5 : 1, X = q.x + x * go * m, Y = q.y + y * go * m, Z = q.z + z * go * m - sag; if (Z < 0.3) return; spark(X, Y, Z, dot, c, k);
      if (q.gold || !flat && b < 1.2 && !full) { const back = q.gold ? 0.9 : 0.93; for (let j = 1; j < (full ? 2 : q.gold ? small() ? 3 : 5 : small() ? 2 : 3); j++) { const e = back ** j; spark(q.x + (X - q.x) * e, q.y + (Y - q.y) * e, q.z + (z * go * m) * e - sag * e * e * 0.92, dot * (1 - j * 0.18), c, k * (0.5 - j * 0.12)); } }
    });
    if (b < 0.3) spark(q.x, q.y, q.z, q.big * 0.17 * (1 - b * 3), q.c, 1.2); const wide = q.big * 3.4 + 12; if (inLM(q.x, q.y, wide)) { const l = f * f * (q.big > 25 ? 0.24 : 0.3); R3.light(q.x, q.y, wide, q.c[0] * l, q.c[1] * l, q.c[2] * l); } return true;
  }
  // you can't see sparks at noon. what you see is the smoke
  function smoke(q) { const c = q.c.map(v => 0.35 + v * 0.1); for (let i = 0; i < 9; i++) { const a = R() * TAU, u = rr(-1, 1), v = q.big * 0.9; R3.puff({ x: q.x, y: q.y, z: q.z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: u * v, drag: 2.4, life: rr(2, 3.6), size: 1.1, grow: 1.1, r: c[0], g: c[1], b: c[2], a: 0.5 }); } }

  // ---------------------------------------------------------------- noise. it gets to you late, like it does
  let heard = 0; const ears = () => { const c = R3.camera.position; return env.cine ? [c.x, c.z] : [car.x, car.y]; };
  function bang(x, y, z, loud, rate = 1) {
    const q = SFX.kit; if (!q || performance.now() < heard) return; const [ex, ey] = ears(), d = D(ex - x, ey - y, z), v = loud / (1 + (d / 230) ** 1.5); if (v < 0.02) return; heard = performance.now() + 70; const t = q.now() + Math.min(5, d / 343), g = q.ac.createGain(), p = q.ac.createStereoPanner(), yaw = env.cine ? 0 : env.camMode >= 2 ? camYaw : 0;
    g.gain.value = v; p.pan.value = clamp(((x - ex) * Math.cos(yaw) + (y - ey) * Math.sin(yaw)) / (d + 40), -0.7, 0.7); g.connect(p).connect(q.fx); if (!q.hit(g, t, "boom", 1, rate)) { q.burst(g, t, 1.3, "lowpass", 1100 * rate, 60, 1.1); q.tone(g, t, 0.7, "sine", 80 * rate, 26, 1); }
  }
  function whistle(q) { const k = SFX.kit; if (k && R() < 0.5) k.play(q.x0, q.y0, 26, (o, t) => k.tone(o, t, q.up, "sine", rr(700, 1000), rr(2100, 2900), 0.07, 0.1)); }
  function crackle(q) { const k = SFX.kit; if (!k) return; const [ex, ey] = ears(), d = D(ex - q.x, ey - q.y, q.z), v = 0.5 / (1 + (d / 160) ** 1.5); if (v < 0.02) return; const g = k.ac.createGain(); g.gain.value = v; g.connect(k.fx); for (let i = 0; i < 16; i++) k.burst(g, k.now() + d / 343 + R() * 1.1, 0.03, "highpass", 2600, 1500, rr(0.4, 1)); }
  function pop(x, y, v = 1) { const k = SFX.kit; if (k) k.play(x, y, 24, (o, t) => k.burst(o, t, 0.06, "bandpass", rr(1500, 2600), 500, 0.8 * v)); }

  // ---------------------------------------------------------------- all over town
  // somebody's yard, a parking lot, the middle of the street. rockets, a whole box of them, roman candles, fountains, firecrackers and the ones that spin
  const air = [], ground = []; let next = 4; const busyHour = t => t > -3 * HOUR && t < 5 * HOUR;
  function spot() { for (let i = 0; i < 12; i++) { const a = env.camMode >= 2 && R() < 0.75 ? camYaw - TAU / 4 + rr(-0.75, 0.75) : R() * TAU, d = env.camMode >= 2 ? rr(28, 150) : rr(14, 62), x = camX + Math.cos(a) * d, y = camY + Math.sin(a) * d; if (!buildingAt(x, y) && !inWater(x, y) && D(x - car.x, y - car.y) > 11) return [x, y, groundAt(x, y).z]; } return null; }
  function light(t, kind, at) {
    const p = at || spot(); if (!p) return; const [x, y, z] = p, k = kind || one(["rocket", "rocket", "rocket", "box", "candle", "fountain", "crackers", "crackers", "spinner"]), hue = one(COLS), rocket = (at, c) => shell(at, x + rr(-7, 7), y + rr(-7, 7), z + rr(17, 32), rr(6, 11), c, { x0: x, y0: y, z0: z, up: rr(0.8, 1.2), n: 34, life: rr(1.5, 2.1), k: R() < 0.15 ? "ring" : "ball", crackle: R() < 0.25, loud: 0.5 });
    if (k === "rocket") air.push(rocket(t, hue)); else if (k === "box") { const n = 5 + R() * 5 | 0; for (let i = 0; i < n; i++) air.push(rocket(t + i * rr(0.45, 0.6), one(COLS))); }
    else ground.push({ k, x, y, z, t: 0, c: hue, life: { candle: 6, fountain: 7, crackers: 2.4, spinner: 4.5 }[k], n: 0, a: R() * TAU });
  }
  function burn(q, dt, clock, inLM) {
    q.t += dt; if (q.t > q.life) return false; const c = q.c, h = 1 / 28;
    if (q.k === "candle") { if (q.t > q.n * 0.75) { q.n++; const b = one(COLS), a = R() * TAU; air.push(shell(clock, q.x + Math.cos(a) * 2, q.y + Math.sin(a) * 2, q.z + rr(10, 14), 2.6, b, { x0: q.x, y0: q.y, z0: q.z + 1, up: 0.7, n: 9, life: 0.8, loud: 0.12 })); } return true; }
    if (q.k === "crackers") { q.n -= dt; if (q.n < 0) { q.n = rr(0.04, 0.12); const x = q.x + rr(-1.2, 1.2), y = q.y + rr(-1.2, 1.2); q.hot = [x, y]; pop(x, y); if (R() < 0.4) R3.puff({ x, y, z: q.z + 0.3, vx: rr(-0.5, 0.5), vy: rr(-0.5, 0.5), vz: 0.8, life: 2, size: 0.4, grow: 0.9, r: 0.5, g: 0.5, b: 0.5, a: 0.3 }); } if (q.hot && q.n > 0.03) { spark(...q.hot, q.z + 0.2, 1.6, WHITE, 1.6); R3.light(...q.hot, 9, 2.2, 1.9, 1.4); } return true; }
    // sparks out of the ground, or around and around. only as many as the frame has time for
    q.n += dt; q.a += dt * 13; const fade = Math.min(1, q.t * 2, (q.life - q.t) * 2); while (q.n > h) { q.n -= h; const s = q.k === "spinner", a = s ? q.a + R() * 0.2 : R() * TAU, v = s ? 7 : rr(0.4, 1.9); R3.puff({ x: q.x, y: q.y, z: q.z + (s ? 0.25 : 0.5), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: s ? 1.2 : rr(5.5, 8.5) * fade, grav: 9, life: s ? 0.6 : rr(0.8, 1.3), size: 0.17, grow: 0, r: c[0] * 1.3, g: c[1] * 1.3, b: c[2] * 1.3, a: 1, add: 1 }); }
    spark(q.x, q.y, q.z + 0.5, 2, c, fade); if (inLM(q.x, q.y, 13)) R3.light(q.x, q.y, 13, c[0] * 0.3 * fade, c[1] * 0.3 * fade, c[2] * 0.3 * fade); return true;
  }

  // ---------------------------------------------------------------- the big one
  // it comes off a barge in the river. same shells in the same order for everybody, so you and a friend see the same one
  const BARGE = { x: 740, y: 40 }, BANK = { x: 614, y: 104 }, FLARES = 41; let list = null;
  function script() {
    seed = 1901; const l = [], go = (t, z, big, c, o = {}) => { const w = o.w ?? 60; l.push(shell(t - 1.9, BARGE.x + (o.x ?? 0) * 0.5 + rr(-0.4, 0.4) * w * 0.5, BARGE.y + (o.y ?? rr(-1, 1) * w), z, big, c, { x0: BARGE.x + rr(-4, 4), y0: BARGE.y + rr(-14, 14), up: 1.9, n: 80, ...o })); };
    const fan = (t, c, n = 9) => { for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 1.7; l.push(shell(t + i * 0.07, BARGE.x, BARGE.y + Math.sin(a) * 75, 6 + Math.cos(a) * 62, 7, c, { x0: BARGE.x, y0: BARGE.y, up: 1.1, n: 12, life: 1.1, loud: 0.25 })); } };
    // one minute, so no waiting around. 409, the name of the town, the new year, then all of it at once
    for (let i = 0; i < 5; i++) go(0.1 + i * 0.12, 105 + (i % 2) * 22, 42, GOLD, { y: (i - 2) * 48, w: 8 }); let t = 2; while (t < 8) { go(t, rr(85, 135), rr(34, 50), one(COLS), { k: R() < 0.2 ? "ring" : "ball", core: R() < 0.35 ? WHITE : null, crackle: R() < 0.2 }); t += rr(0.5, 0.9); }
    fan(5, GOLD); go(9, 118, 52, RED, { k: "word", word: "409", y: 0, w: 0, life: 4 }); fan(11.5, BLUE); t = 13.2; while (t < 19.5) { go(t, rr(110, 160), rr(46, 62), GOLD, { gold: 1, n: 58 }); go(t + 0.7, rr(70, 95), rr(22, 30), one(COLS)); if (R() < 0.5) fan(t + 0.5, one(COLS), 7); t += rr(1.4, 2); }
    go(21, 120, 92, WHITE, { k: "word", word: "BOOMONT", y: 0, w: 0, life: 4.8 }); t = 25.6; while (t < 31.5) { const c = one(COLS); if (R() < 0.25) go(t, rr(100, 140), 36, PINK, { k: "heart", n: 54, life: 3.2 }); else for (let i = 0; i < 2; i++) go(t + i * 0.15, rr(80, 150), rr(32, 48), c, { k: R() < 0.4 ? "ring" : "ball", crackle: R() < 0.45, core: R() < 0.3 ? one(COLS) : null }); t += rr(0.7, 1.1); }
    go(33.9, 122, 66, GOLD, { k: "word", word: "" + (new Date(start(Date.now()) + 864e5).getUTCFullYear()), y: 0, w: 0, life: 4 });
    t = 35.4; while (t < 40) { go(t, rr(70, 180), rr(36, 62), one(COLS), { w: 95, n: 62, gold: R() < 0.22 ? 1 : 0, crackle: R() < 0.4 }); if (R() < 0.3) fan(t, one(COLS), 9); t += lerp(0.36, 0.17, (t - 35.4) / 4.6); }
    t = 52; while (t < 57.6) { go(t, rr(80, 175), rr(40, 62), one(COLS), { w: 95, gold: R() < 0.35 ? 1 : 0, n: 60, crackle: R() < 0.3 }); t += 0.28; } for (let i = 0; i < 6; i++) go(58 + i * 0.05, 130, 74, i % 2 ? WHITE : GOLD, { y: (i - 2.5) * 46, w: 6, gold: i % 2 ? 0 : 1, n: 70 });
    l.push(shell(HIT - 1.2, 706, 172 - (HIT - 25.4) * 180 / 8.1 - LONG / 2 - 13, 42, 17, RED, { x0: BARGE.x, y0: BARGE.y, up: 1.2, n: 70, life: 1.7, core: GOLD, crackle: 1 }));      // the one that gets the plane
    seed = Date.now() % 1e6 + 7; return l.sort((a, b) => a.t - b.t);
  }
  // effoff. every pipe out there with a top on it lights up, one end of the plant to the other, and then the three big flares go way past that. nothing breaks
  let roared = false; const roars = [0, 0, 0], BIG = [1.4, 2.5, 3.6];
  function effoff(t, inLM) {
    const on = t > FLARES - 1 && t < END + 6; if (!on && !roared) return; const down = clamp((END + 4 - t) / 7, 0, 1), k = BIG.map((w, i) => { const a = t - FLARES - w; if (!on || a < 0) return 0; const beat = Math.max(0, Math.sin((a - 0.4) * 1.15 + (t > 47 ? 0 : i))) ** 0.6; return clamp(a * 1.8, 0, 1) * down * (0.68 + 0.32 * beat); });
    REFINERY.roar(k, on ? (q, i) => { const a = t - FLARES - (q[0] - 760) / 960 * 1.4; return a < 0 ? 0 : Math.min(1, a * 3) * down * (0.72 + 0.28 * Math.sin(t * 2.3 + i * 1.9)) * (i % 5 ? 1 : 1.7); } : undefined); roared = on; if (!on) { roars.fill(0); return; }
    if (down > 0 && t > FLARES) for (const [x, y] of [[880, 2060], [1180, 2020], [1330, 2170], [1540, 2060]]) { const l = clamp((t - FLARES - (x - 760) / 680) * 2, 0, 1) * down; if (l > 0 && inLM(x, y, 200)) R3.light(x, y, 200, 2.6 * l, 1.05 * l, 0.24 * l, 0, 70); }
    REFINERY.stacks.forEach(([x, y, z], i) => { if (k[i] > 0.02) { if (inLM(x, y, 420)) R3.light(x, y, 420, 6 * k[i], 2.3 * k[i], 0.5 * k[i], 0, 150); spark(x + 26, y, z + 130 * k[i], 330 * k[i], [3, 1.1, 0.25], 0.6); }
      if (k[i] > 0.9 && t > roars[i]) { roars[i] = t + 3; bang(x, y, z, 1.6, 0.42); const d = D(x - car.x, y - car.y); if (d < 900 && !on_) shake = Math.max(shake, 9 * (1 - d / 900)); } });
  }

  // ---------------------------------------------------------------- the plane
  // it pulls an ad over the river, twice. the second time a rocket gets it and it goes in the water. everybody sees the same thing. [from, till, x, y, x, y, how high]
  const LEGS = [[0.5, 13, 706, 290, 706, -110, 40], [25.4, 33.5, 706, 172, 706, -8, 42]], LONG = 78, TALL = 8.1, HIT = 28.3, WET = 31; let rig = null, puffT = 0, plop = null;
  function fly() {
    const c = document.createElement("canvas"); c.width = 1536; c.height = 160; const g = c.getContext("2d"); g.fillStyle = "#fff6e4"; g.fillRect(0, 0, 1536, 160); g.fillStyle = "#c81d10"; g.fillRect(0, 0, 1536, 9); g.fillRect(0, 151, 1536, 9); g.font = "800 128px 'Barlow Condensed'"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("BUY BEARD OIL!  TEXASBEARD.COM", 768, 86, 1490);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; const N = 36, cloth = new THREE.PlaneGeometry(LONG, TALL, N, 1), paper = new THREE.MeshBasicMaterial({ map: tx }), all = new THREE.Group(), craft = new THREE.Group(), front = new THREE.Mesh(cloth, paper), bg = cloth.clone(); bg.setAttribute("position", cloth.attributes.position); const uv = bg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); bg.setIndex([...cloth.index.array].reverse()); const back_ = new THREE.Mesh(bg, paper);
    const skin = new THREE.MeshBasicMaterial({ color: 0xd9a23a }), dark_ = new THREE.MeshBasicMaterial({ color: 0x3a2a12 }), bit = (w, h, d, x, y, z, m = skin) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x - nose, y, z); craft.add(q); }, nose = LONG / 2 + 13;
    bit(6.4, 1.3, 1.2, nose, 0, 0); bit(1.7, 0.18, 10.5, nose + 1, 0.9, 0); bit(1.7, 0.18, 10.5, nose + 1, -0.7, 0); bit(1.1, 0.14, 3.6, nose - 3.4, 0.3, 0); bit(1.2, 1.7, 0.14, nose - 3.5, 1, 0); for (const z of [-3.4, 3.4]) bit(0.14, 1.6, 0.14, nose + 1, 0.1, z, dark_); bit(0.1, 2.5, 0.3, nose + 3.3, 0, 0, dark_); bit(9, 0.06, 0.06, nose - 8, 0, 0, dark_); const rope = craft.children[craft.children.length - 1];
    all.add(front, back_); for (const g of [all, craft]) { g.traverse(q => { q.frustumCulled = false; }); R3.scene.add(g); } return { all, craft, rope, nose, cloth, N };
  }
  function plane(t, dt, inLM) {
    const leg = LEGS.find(l => t >= l[0] && t < l[1]), see = !!leg || !!prep; if (!rig && !see && !(t > -40 && t < END)) return; rig ||= fly(); const { all, craft, cloth, N } = rig, P = cloth.attributes.position; all.visible = craft.visible = see; if (!leg) { all.position.set(706, 40, 700); craft.position.set(706, 40, 700); plop = null; return; }
    const k = (t - leg[0]) / (leg[1] - leg[0]), v = (leg[5] - leg[3]) / (leg[1] - leg[0]), hit = leg === LEGS[1] ? t - HIT : -1, y = leg[3] + v * (t - leg[0]), z = leg[6] + Math.sin(t * 0.7) * 0.8, now = performance.now() / 1000; rig.rope.visible = hit < 0;
    // the plane. once it's hit it noses over, rolls, and takes about three seconds to get to the river
    if (hit < 0) { craft.position.set(leg[2], z, y - rig.nose); craft.rotation.set(0, TAU / 4, 0); }
    else {
      const f = Math.min(1, hit / (WET - HIT)), g = HIT + f * (WET - HIT), y0 = leg[3] + v * (HIT - leg[0]) - rig.nose, py = y0 + v * 0.62 * (g - HIT), pz = lerp(leg[6], 0.6, f * f * 0.8 + f * 0.2), sunk = Math.max(0, t - WET); craft.position.set(leg[2] - f * 14, pz - sunk * 0.5, py); craft.rotation.set(Math.sin(f * 5) * 0.9 + f * 1.2, TAU / 4 + f * 0.6, -0.15 - f * 0.75, "YXZ");
      const X = craft.position.x; if ((puffT -= dt) < 0) { puffT = 0.05; if (sunk < 1.5) R3.puff({ x: X, y: py, z: craft.position.y + 1, vx: rr(-1, 1), vy: rr(-1, 1) + 3, vz: rr(1, 3), life: 2.6, size: 1.8, grow: 2.4, r: 0.16, g: 0.14, b: 0.14, a: 0.6 }); }
      if (!sunk) { spark(X, py, pz + 0.5, 9, [5, 1.9, 0.4], 0.8 + 0.3 * Math.sin(now * 31)); if (inLM(X, py, 45)) R3.light(X, py, 45, 2.4, 1, 0.25, 0, 20); }
      else if (plop === null) { plop = 1; SFX.splash(BANK.x + 20, BANK.y); for (let i = 0; i < 46; i++) { const a = R() * TAU, w = rr(1, 9); R3.puff({ x: X, y: py, z: 0.4, vx: Math.cos(a) * w, vy: Math.sin(a) * w, vz: rr(6, 19), grav: 11, life: rr(1.3, 2.4), size: rr(0.8, 2), grow: 1.4, r: 0.75, g: 0.8, b: 0.88, a: 0.55 }); } }
    }
    // the ad. with nobody pulling it, it slows down, sags and comes down in the river still open
    const h2 = Math.max(0, hit), e = 1 - Math.exp(-h2 * 1.1), fall = clamp(h2 / 3.6, 0, 1); all.position.set(leg[2], hit < 0 ? z : lerp(leg[6], TALL * 0.3, fall * fall * (1.6 - 0.6 * fall)), hit < 0 ? y : leg[3] + v * (HIT - leg[0]) + v * e / 1.1 * 0.8); all.rotation.set(0, TAU / 4, 0);
    for (let i = 0; i <= N; i++) { const u = 1 - i / N, m = hit < 0 ? u : 0.8 + e, w = Math.sin(now * 5 + u * 15) * 0.9 * m, h = Math.sin(now * 3.1 + u * 8) * 0.4 * m - (hit < 0 ? 0 : Math.sin(u * Math.PI) * -3 * e * (1 - fall) + (1 - u) * 4 * e * (1 - fall)); for (const j of [0, 1]) { P.setZ(j * (N + 1) + i, w); P.setY(j * (N + 1) + i, (j ? -1 : 1) * TALL / 2 + h); } } P.needsUpdate = true;
  }

  // ---------------------------------------------------------------- the other people watching
  // a saucer comes to see it, gets on the radio, and three more show up. they don't take anybody, they just hang there and look. [when, where it stops, where it comes from]
  const UFOS = [[13.4, [742, 32, 82], [560, 420, 190]], [19.5, [748, -8, 72], [330, -420, 260]], [20, [756, 66, 70], [260, 520, 300]], [20.5, [738, 94, 90], [120, 60, 330]]], CALL = [16.6, 17.3, 18], AWAY = END + 3;
  // while you're watching they turn up wherever the camera's looking
  const SPOTS = { 4: [[868, 1760, 128], [905, 1830, 146], [872, 1722, 158], [930, 1870, 118]], 5: [[668, 56, 74], [702, 100, 92], [640, 30, 98], [735, 150, 76]] };
  let from = null, waves = null, beeps = 0;
  function visitors(t, dt) {
    const s = ALIENS.ship, here = t > -3 && t < AWAY + 3; if (here && !S.up) { if (ALIENS.wait < 45) ALIENS.wait = 45; if (s && s.mode !== "sit" && s.mode !== "out" && t > UFOS[0][0]) { if (!s.tgt && !(s.held || []).length && !s.beam) { from = [s.x, s.y, s.z]; ALIENS.ship = null; } else { s.mode = "out"; s.t = 0; s.tgt = null; } } }      // if it's already around, that's the one that comes
    if (t < 0 || !here) { from = null; beeps = 0; if (waves) for (const w of waves) w.visible = false; return; }
    const spots = on_ && SPOTS[SHOTS.reduce((a, b, i) => b[0] <= t ? i : a, 0)], l = []; UFOS.forEach(([at, home, far], i) => {
      if (t < at) return; const h = spots ? spots[i] : home, a = spots ? 1 : Math.min(1, (t - at) / 1.9), e = 1 - (1 - a) ** 4, f = i ? far : from || far, go = Math.max(0, t - AWAY - i * 0.25), u = go * go * 150, w = t * 0.9 + i * 2;
      l.push({ x: lerp(f[0], h[0], e) + Math.sin(w * 0.7) * 1.6, y: lerp(f[1], h[1], e) + Math.cos(w * 0.6) * 2.2 + u * 0.4, z: lerp(f[2], h[2], e) + Math.sin(w) * 1.5 + u, k: 2, spin: t * 0.5 + i, tilt: clamp((h[1] - f[1]) * (1 - a) ** 3 * 0.004, -0.5, 0.5) + 0.1 * Math.sin(w * 0.8), roll: clamp((f[0] - h[0]) * (1 - a) ** 3 * 0.004, -0.5, 0.5) + 0.08 * Math.cos(w), loud: 0.5 });
    }); ALIENS.hang(l);
    // lights on, so you can see them against the dark. around the edge, and one underneath
    for (const q of l) { room = 40; spark(q.x, q.y, q.z - 1.6, 9, [0.7, 2.6, 2], 0.8); spark(q.x, q.y, q.z, 40, [0.3, 1.5, 1.1], 0.16); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * 0.9; spark(q.x + Math.cos(a) * 12.9, q.y + Math.sin(a) * 12.9, q.z + 0.4 + Math.sin(a) * 12.9 * q.tilt * -1 + Math.cos(a) * 12.9 * q.roll, 1.7, i % 2 ? [3.6, 2.6, 0.9] : [0.7, 3.6, 1.7], 0.9); } }
    // the call. three rings and some beeps, and then the others answer
    if (!waves) { if (t < CALL[0] - 3 || t > 24) return; const g = new THREE.RingGeometry(0.975, 1, 72); waves = CALL.map(() => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 2.6, 1.3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 13; m.visible = false; R3.scene.add(m); return m; }); }
    CALL.forEach((at, i) => { const k = (t - at) / 1.9, m = waves[i]; m.visible = k > 0 && k < 1 && !!l[0]; if (!m.visible) return; m.position.set(l[0].x, l[0].z + 4, l[0].y); m.quaternion.copy(R3.camera.quaternion); m.scale.setScalar(8 + 88 * k); m.material.opacity = (1 - k) * 0.9; });
    const NOTES = [[CALL[0], 88], [CALL[0] + 0.2, 95], [CALL[1], 88], [CALL[1] + 0.2, 95], [CALL[2], 88], [CALL[2] + 0.2, 95], [21.2, 100], [21.4, 93], [21.6, 97]]; while (beeps < NOTES.length && t > NOTES[beeps][0]) { if (t - NOTES[beeps][0] < 0.3) SFX.chime(car.x, car.y, NOTES[beeps][1]); beeps++; }
  }

  // ---------------------------------------------------------------- watching it
  // down on the bank with everybody. the camera cuts around by itself: [when, where it is, what it's looking at, how fast it drifts]
  const SHOTS = [[-1e9, [599, 108, 2.7], [740, 58, 52], [0, 2, 0]], [13, [1010, 110, 44], [560, -8, 118, 42], [0, -0.7, 0.1]], [25.5, [600, 118, 3.2], [742, 48, 62], [0, -0.4, 0]], [33.5, [1030, 150, 48], [540, 20, 122, 44], [-1, -1, 0.2]], [FLARES, [600, 1700, 62], [1560, 2010, 190], [5, 0, 1]], [52, [560, -170, 46], [1010, 900, 92], [0.8, 0, 0.5]]];
  let on_ = false, prep = null, tally = 0, rode = false, crowd = [], held = null, cheer = 0, said = "", back = null;
  const css = document.createElement("style"); css.textContent = "#fwk{position:fixed;inset:0;z-index:6;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:calc(3vh + var(--st)) calc(18px + var(--sr)) calc(18px + var(--sb)) calc(18px + var(--sl));text-align:center;text-shadow:0 2px 12px rgba(0,0,0,.9);touch-action:none}#fwk[hidden]{display:none}body:has(#fwk:not([hidden])) #b-full{display:none}#fwk p{margin:0;font-size:clamp(19px,2.6vw,30px);max-width:24em;line-height:1.2;text-wrap:balance}#fwk b{font-size:min(38vh,46vw);line-height:.8;font-weight:800;font-style:italic;color:var(--sodium)}#fwk i,#fwt{font-style:italic;font-weight:800;color:var(--sodium);font-variant-numeric:tabular-nums}#fwk i{display:block;font-size:44px;line-height:1;margin-bottom:10px}#fwt{position:fixed;z-index:4;left:50%;top:calc(58px + var(--st));transform:translateX(-50%);padding:3px 11px 5px;border-radius:6px;background:rgba(10,10,12,.7);font-size:20px;line-height:1.1;white-space:nowrap;pointer-events:none}body.touch #fwt{left:calc(14px + var(--sl));top:calc(196px + var(--st));transform:none}#fwt[hidden]{display:none}#fwk button{min-height:44px;padding:6px 20px 9px;border-radius:6px;background:rgba(10,10,12,.55);color:var(--ink);font-size:20px;font-weight:800}#fwb{position:fixed;z-index:5;left:50%;top:calc(12px + var(--st));transform:translateX(-50%);display:flex;align-items:center;gap:6px 18px;padding:9px 12px 11px 18px;border-radius:8px;background:rgba(10,10,12,.86);box-shadow:inset 0 0 0 2px var(--sodium);color:var(--ink);max-width:calc(100vw - 24px);box-sizing:border-box;animation:fwb .45s cubic-bezier(.2,1.5,.4,1)}#fwb{touch-action:none;user-select:none;-webkit-user-select:none}#fwb[hidden]{display:none}@keyframes fwb{from{transform:translate(-50%,-130%)}}#fwb b{display:block;font-size:27px;font-weight:800;font-style:italic;line-height:1;color:var(--sodium);font-variant-numeric:tabular-nums}#fwb span{display:block;font-size:18px;line-height:1.15;margin-top:3px}#fwb button{flex:none;min-height:50px;padding:6px 18px 9px;border-radius:6px;background:var(--sodium);color:#17120a;font-size:21px;font-weight:800;pointer-events:auto;touch-action:manipulation}#fwb button[hidden]{display:none}@media (orientation:landscape){#fwk div{display:flex;align-items:center;gap:16px}#fwk i{margin:0;font-size:38px}}@media (max-width:620px){#fwb{width:calc(100vw - 24px);justify-content:space-between;top:calc(8px + var(--st))}}"; document.head.append(css);
  const box = document.createElement("div"); box.id = "fwk"; box.hidden = true; box.innerHTML = "<p></p><b></b><div><i></i><button>keep driving</button></div>"; document.body.append(box); const [say, num] = box.children, [tick_, out] = box.children[2].children; out.onclick = e => { e.stopPropagation(); leave(); };
  // the banner. big, up top, with a button on it. t or d-pad up does the same thing. somebody on a job gets told, not moved
  const ban = document.createElement("div"); ban.id = "fwb"; ban.hidden = true; ban.innerHTML = "<div><b></b><span></span></div><button></button>"; document.body.append(ban); const [bText, bGo] = ban.children, [bBig, bSmall] = bText.children;
  bGo.onclick = e => { e.stopPropagation(); if (performance.now() - slid > 300 || !slid) go(); }; 
  // swipe it off, sideways or up, and it's gone till next year. the little clock still runs and the menu still has the button. a swipe that starts on the button doesn't push it
  let drag = null, slid = 0; const slide = (x, y, o = 1) => { ban.style.transform = x || y ? `translate(calc(-50% + ${x}px), ${y}px)` : ""; ban.style.opacity = o; };
  ban.addEventListener("pointerdown", e => { e.stopPropagation(); if (!drag) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: false }; ban.style.transition = "none"; ban.style.animation = "none"; } });
  ban.addEventListener("pointermove", e => { if (!drag || e.pointerId !== drag.id) return; const x = e.clientX - drag.x, y = Math.min(0, e.clientY - drag.y); if (!drag.far && Math.hypot(x, y) > 10) { drag.far = true; try { ban.setPointerCapture(drag.id); } catch (q) {} } if (drag.far) slide(x, y, 1 - Math.min(0.7, Math.max(Math.abs(x) / 300, -y / 120))); });
  for (const n of ["pointerup", "pointercancel"]) ban.addEventListener(n, e => { if (!drag || e.pointerId !== drag.id) return; const x = e.clientX - drag.x, y = e.clientY - drag.y, far = drag.far; drag = null; if (!far) return; slid = performance.now(); ban.style.transition = "transform .2s, opacity .2s"; if (n === "pointerup" && (Math.abs(x) > 60 || y < -30)) { SAVE.fwk = start(Date.now()); save(); hideBan(); } else slide(0, 0); });
  const put = (e, w) => { if (e.textContent !== w) e.textContent = w; }, eight = () => { const d = new Date(start(Date.now())), f = z => new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: z }).format(d).toLowerCase().replace(":00", ""), w = f(); return w === f("America/Chicago") ? "tonight at 8" : `tonight at 8 boomont time, ${w} where you are`; };
  // the last hour there's a small one up there the whole time, and then how much is left
  const pill = document.createElement("div"); pill.id = "fwt"; pill.hidden = true; document.body.append(pill);
  function timer(t) { const up = t > -HOUR && t < END && !on_ && !showing && !HUD.mapOpen && !GAME.shop && !MISSIONS.cur; if (pill.hidden === up) pill.hidden = !up; if (up) put(pill, t < 0 ? `fireworks in ${clock(t)}` : `fireworks, ${clock(t - END)} left`); }
  // when it's up: once when you start playing that day, then ten minutes out, two minutes out, and from 45 seconds before till it's nearly over, or till you go
  let intro = 6, showing = "";
  function banner(dt, t) {
    const job = !!MISSIONS.cur, late = t > END && t < 28 * HOUR, far = t > -20 * HOUR && t < SOON || late; if (far && intro > -14) intro -= dt; const k = on_ || shown || SAVE.fwk === start(Date.now()) || HUD.mapOpen || GAME.shop ? "" : far && intro < 0 && intro > -14 && !job ? "intro" : t > SOON && t < SOON + 45 || t > -130 && t < -85 ? rode ? "" : "soon" : t > -45 && t < END - 8 ? "now" : ""; if (job && k === "now" && t > 14) return hideBan();
    if (!k) return hideBan(); if (showing !== k) { showing = k; drag = null; slide(0, 0); ban.style.animation = ""; ban.hidden = false; SFX.chime(car.x, car.y, 81); }
    put(bBig, k === "intro" ? late ? "you missed the fireworks" : "fireworks downtown" : t < 0 ? `fireworks in ${clock(t)}` : "fireworks, right now"); put(bSmall, k === "intro" ? late ? "it's ok. we kept them" : eight() : job ? "finish the job. or don't, and look up" : "downtown, on the river"); bGo.hidden = job; put(bGo, (touch.on && !pad.on ? "" : pad.on ? "d-pad up  " : "t  ") + (k === "intro" ? late ? "watch them" : "watch it early" : "take me there"));
  }
  function hideBan() { if (showing) { showing = ""; ban.hidden = true; } }
  // early, it drops you on the river and you can wait around. close to 8 it sits you down
  function go() { const t = T(); if (t > -75 || !live(t)) return watch(); const why = MAIN.busy(); if (why) { HUD.toast(why); return true; } hideBan(); rode = true; MAIN.jump(565, 60, 6); HUD.toast(`good spot. ${clock(t)} to go. stay close and you'll get to sit down for it.`, 6); return true; }
  // the title screen counts down to it
  const tSay = $("t-say"), tWas = tSay.textContent; setInterval(() => { if (S.state !== "title") return; const t = real(), s = Math.ceil(-t); if (t < -20 * HOUR || t > 8 * HOUR) return; put(tSay, t < 0 ? `fireworks downtown, ${eight()}. ${s >= HOUR ? (s / HOUR | 0) + ":" + ("0" + (s % HOUR / 60 | 0)).slice(-2) : s / 60 | 0}:${("0" + s % 60).slice(-2)} to go.` : t < END ? "the fireworks are going off right now. get in there." : tWas); }, 500);
  const btn = document.createElement("button"); btn.id = "b-fwk"; btn.hidden = true; $("b-end").after(btn); btn.onclick = () => { MAIN.pause(false); if (live(T())) go(); else watch(); };
  const clock = t => { const s = Math.ceil(-t); return `${s / 60 | 0}:${("0" + s % 60).slice(-2)}`; };
  function watch() {
    const why = MAIN.busy(); if (on_) return true; if (S.state !== "play") return false; if (why) { HUD.toast(why); return true; } if (S.mount) CREW.off(); if (!live(T())) { mine = performance.now() + 5000; list = null; prep = { at: performance.now(), last: performance.now(), good: 0 }; } else if (mine === null && list) list = null;
    MAIN.jump(565, 60, 6); if (car !== player) GAME.leave(true); on_ = true; shown = went = true; hideBan(); HUD.hush(); HUD.openMap(false); $("hud").hidden = true; box.hidden = false; back = { camMode: env.camMode }; tally = 0;
    const crew = CREW.folks.filter(f => f.n !== SAVE.me).map(f => ({ who: f.n, you: 1, tall: 1, wide: 1 })), clear = o => D(o.x - BANK.x, o.y - BANK.y) < 22; for (let i = people.length - 1; i >= 0; i--) if (clear(people[i]) && people[i] !== player && !people[i].crew && !people[i].away) people.splice(i, 1);
    crowd = Array.from({ length: small() ? 20 : 30 }, (_, i) => { const row = i / 10 | 0, y = BANK.y + (i % 10 - 4.5) * 1.7 + (row % 2) * 0.8 + rr(-0.3, 0.3), x = BANK.x - 1.8 - row * 1.7 + rr(-0.3, 0.3), p = makePerson(x, y, { z: groundAt(x, y).z, a: TAU / 4 + rr(-0.3, 0.3), crew: 1, ...(row === 0 && crew.pop() || {}) }); people.push(p); return { p, x, y, r: R() * TAU }; }); return true;
  }
  function leave() {
    if (!on_) return; on_ = false; prep = null; if (tally) COUNT.game("fireworks", T() > END - 3 ? "won" : "quit"); for (const q of crowd) { const i = people.indexOf(q.p); if (i >= 0) people.splice(i, 1); } crowd = []; env.cine = null; player.pose = 0; box.hidden = true; $("hud").hidden = false; camX = player.x; camY = player.y; MAIN.face(TAU / 4); HUD.fade(); HUD.dirty(); NUDGE.soon(60); if (S.last && !S.last.dead) HUD.toast("your car's at the curb", 3);
  }
  // what's written up top while you watch
  const WORDS = [[-1e9, ""], [-0.2, "it's not midnight. boomont's got work tomorrow."], [5, "fireworks are illegal in city limits. $500 fine. the city's running these."], [8.8, ""], [14.6, "that one's not ours."], [16.8, "it's calling somebody."], [20.8, "it called everybody."], [24.4, ""], [HIT + 0.3, "well. that was going to happen."], [WET + 0.4, "pilot's fine. his beard floats."], [34, ""], [FLARES, "effoff wasn't invited."], [47, "effoff says that's normal."], [52, ""], [54, "happy new year, boomont. watch where you step."]];
  function show(dt, t) {
    if (!tally && !prep && t > 0) { tally = 1; COUNT.game("fireworks", "go"); }      // one more on the numbers page every time somebody sits down for it
    player.x = BANK.x; player.y = BANK.y; Object.assign(player, { z: groundAt(BANK.x, BANK.y).z, a: TAU / 4, vx: 0, vy: 0, amp: 0, down: 0, hidden: 0, hp: 100, pose: t > 0 ? 2 : 0 }); env.hurt = 0; if (env.fog > 0.12) env.fog = 0.12; if (env.cloudy > 0.3) env.cloudy -= Math.min(env.cloudy - 0.3, dt * 0.4); env.rain = Math.max(0, (env.rain || 0) - dt * 0.6);      // it clears up for this
   
    const loud = t > -1 && t < END; for (const q of crowd) Object.assign(q.p, { x: q.x, y: q.y, vx: 0, vy: 0, amp: 0, down: 0, hidden: 0, flee: 0, up: loud ? Math.max(0, Math.sin(t * 5 + q.r)) * 0.12 : 0, pose: loud && Math.sin(t * 0.7 + q.r) > 0.1 ? 2 : 0 }); if (loud && (cheer -= dt) < 0) { cheer = t > 34 ? 1.7 : rr(4, 8); SFX.cheer(BANK.x, BANK.y, 0.6); }
    let i = SHOTS.length - 1; while (SHOTS[i][0] > t) i--; const [at, p, l, v] = SHOTS[i], s = i ? t - at : Math.sin(t * 0.06), tall = innerWidth / innerHeight < 1; env.cine = { pos: [p[0] + v[0] * s, p[2] + v[2] * s, p[1] + v[1] * s], look: [l[0], l[2] * (tall ? 1.12 : 1), l[1]], fov: tall ? 74 : l[3] || 60 }; if (i === 2 && t > HIT && rig) { const q = Math.min(1, (t - HIT) / 1.3), k = q * q * (3 - 2 * q), c = rig.craft.position, L = env.cine.look, to = [c.x, Math.max(c.y, 1) + 9, c.z + 9]; env.cine.look = L.map((v, n) => lerp(v, to[n], k)); env.cine.fov = lerp(env.cine.fov, tall ? 56 : 34, k); }      // everybody turns to look
    if (i === 1 && t > 14 && t < 20.6) { const e = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); }, k = e((t - 14) / 1.8) * e((20.6 - t) / 1.6), u = UFOS[0][1]; env.cine.look = env.cine.look.map((v, n) => lerp(v, [u[0], u[2], u[1]][n], k)); env.cine.fov = lerp(env.cine.fov, tall ? 44 : 27, k); }      // in close while it's on the radio
    camX = i === 4 ? 1450 : BANK.x; camY = i === 4 ? 1950 : BANK.y;
    const n = !prep && t < 0 && t > -10 ? "" + Math.ceil(-t) : "", w = prep ? "hang on. everybody's finding a spot." : t < -10 ? `${clock(t)} till the fireworks` : WORDS.reduce((a, b) => b[0] <= t ? b : a)[1]; put(tick_, t < 0 ? "" : clock(t - END)); if (num.textContent !== n) { num.textContent = n; if (n) SFX.tick(); } if (said !== w) say.textContent = said = w; if (t > END) leave();
  }

  // ---------------------------------------------------------------- running it
  const TOLD = [[-HOUR, "fireworks downtown at 8. so is everybody else's."], [FLARES, "effoff's flares are going off. that's on purpose. probably."], [4 * HOUR, "happy new year. for real this time."]];
  let was = null, hold = null;
  // it has to be dark for this, whatever time it is in the game. it goes by a real clock, so a slow phone gets there just as fast. the time goes back to what it was after. a job keeps whatever time it wants
  function dark(t) {
    if (MISSIONS.cur) { hold = null; return; } if (!on_ && (env.frozen || SKY.staged)) return; const now = performance.now();
    if (t > (on_ ? -16 : -24) && t < END + 4) { hold ||= { from: env.hour, at: now, d: SKY.hour > 21.6 || SKY.hour < 4 ? 0 : (SKY.back(22) - env.hour + 24) % 24 }; const k = clamp((now - hold.at) / 4500, 0, 1); env.hour = (hold.from + hold.d * k * k * (3 - 2 * k)) % 24; }
    else if (hold) { const h = (hold.from - env.hour + 24) % 24; hold = null; if (h > 0.05 && h < 23.95) MAIN.later(h); }
  }
  hooks.step.push(dt => {
    if (off()) { if (on_) leave(); hideBan(); pill.hidden = true; was = null; return; } const r8 = real(); if (mine !== null && (r8 > -14 && r8 < END || T() > END + 5)) { if (on_ && T() > END) leave(); mine = null; list = prep = was = null; rode = false; if (!on_) shown = false; }      // a replay runs all the way through even if you walk off. it can't make you miss the real one
    if (PREVIEW && !went && !MAIN.busy() && !(mine === null && real() > SOON && real() < END)) { if ((preT -= dt) < 0) watch(); }
    const t = T(); if (was !== null && t > was && t - was < 3) for (const [at, w] of TOLD) if (was < at && t >= at && !on_ && !MISSIONS.cur) HUD.toast(w, 5); was = t; banner(dt, t); timer(t); if (rode && !on_ && !shown && t > -14 && t < 20 && D(car.x - BANK.x, car.y - BANK.y) < 170 && !MAIN.busy()) watch(); btn.hidden = !!MISSIONS.cur || !(live(t) || r8 > -20 * HOUR && r8 < 28 * HOUR || PREVIEW); btn.textContent = live(t) ? "take me to the fireworks" : r8 < 0 ? "watch the fireworks early" : "watch the fireworks again";
    dark(t);
    if (on_) show(dt, t);
  });
  let preT = 1;
  // getting there, going dark and loading downtown all happen at once, and a phone chokes on it. so the countdown doesn't start till it's dark and the frames are coming evenly, or ten seconds, whichever's first
  function settle() {
    const now = performance.now(), gap = now - prep.last; prep.last = now; prep.good = gap < 60 ? prep.good + 1 : 0; if (now - prep.at > 4700 && prep.good > 24 || now - prep.at > 10000) { prep = null; mine = now + 5000; } else mine = now + 5000;
  }
  hooks.frame.push((dt, night, inLM) => {
    if (prep) settle(); if (off()) { plane(-1e9, dt, inLM); return; } const t = T(), day = night < 0.35; room = small() ? 760 : 1250; if (live(t) || roared) { if (!list) list = script(); if (t > -3) { const up = []; for (const q of list) { if (q.t > t) break; if (t - q.t < q.up + q.life) up.push(q); else q.bits = null; } full = up.length > 9; for (let i = up.length - 1; i >= 0; i--) draw(up[i], t, inLM, false); full = false; } effoff(t, inLM); } plane(t, dt, inLM); visitors(t, dt);
    const loose = street(real()); if (on_ || !loose && !window.POSTED?.open()) { air.length = ground.length = 0; return; }      // posted.js has some going off till the end of the day
    const now = performance.now() / 1000; if (loose && (next -= dt) < 0) { const r = real(), k = Math.abs(r - 4 * HOUR) < 900 ? 0.4 : busyHour(r) || PREVIEW ? 1 : 1.8; next = (day ? rr(5, 13) : rr(1.4, 4.6)) * k; if (air.length < 14) light(now); }
    for (let i = ground.length - 1; i >= 0; i--) if (!burn(ground[i], dt, now, inLM)) ground.splice(i, 1); for (let i = air.length - 1; i >= 0; i--) if (!draw(air[i], now, inLM, day)) air.splice(i, 1);
  });

  // for monica (showtalk.js), or anybody else who wants to talk about it. left is seconds till it starts and goes under zero after
  window.SHOW = { get left() { return -T(); }, get on() { const t = T(); return t >= 0 && t < END; }, get finale() { const t = T(); return t >= FLARES && t < END; }, get strays() { return !off() && street(real()); } };
  // corky and the mayor have something to say about it
  if (typeof CORKY !== "undefined" && street(real())) { CORKY.POSTS.any.push("fireworks are a $500 fine in city limits. i counted 61 so far. somebody owes the city a library.", "whoever's shooting off fireworks at noon, i respect it. you can't even see them.", "please don't shoot anything at the water tower. again.", "my dog's in the bathtub. he's got a pillow. i'm in here too."); if (real() < 0) RON.POSTS.any?.push("8 o'clock, downtown, on the river! bring a chair! don't bring your own fireworks! i can already hear you!"); }
  return { watch, leave, light: (k, at) => light(performance.now() / 1000, k, at), key(c) { if (/^(Escape|Enter|Space|KeyE|KeyP|PadA|PadB|PadY|PadMenu)$/.test(c)) leave(); }, at(t) { mine = performance.now() - t * 1000; list = null; }, get t() { return T(); }, get real() { return real(); }, start, script, get on() { return on_; }, get air() { return air; }, get ground() { return ground; }, go, get line() { return !!showing && !bGo.hidden; },
    BARGE, BANK, SHOTS, END };
})();
