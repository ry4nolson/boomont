// boot, the clock, the camera, weather, menus, and the loop that runs it all.
"use strict";
const MAIN = (() => {
  const S = GAME.S; let last = 0, titleT = 0, weatherT = 150, storm = 0, qLevel = 0, helpT = 0;
  const show = (id, on) => { $(id).hidden = !on; };

  // ---------------------------------------------------------------- camera
  function moveCamera(dt) {
    const sp = Math.hypot(car.vx, car.vy), foot = car === player, short = Math.min(innerWidth, innerHeight * 1.25), span = foot ? (S.mount ? 52 + Math.min(26, sp * 1.3) : HOOPS.game ? 30 : 44) : 74 + Math.min(58, sp * 1.75) + (window.TOW ? TOW.behind(car) * 1.4 : 0), target = short / span * zoomMul * (env.camMode === 1 ? 1.12 : 1);
    scale += (target - scale) * Math.min(1, dt * (foot ? 2.2 : 1.5)); let ax = 0, ay = 0; if (foot && mouse.down && env.camMode < 2) { const [mx, my] = R3.ground(mouse.x, mouse.y, player.z); ax = clamp((mx - player.x) * 0.2, -6, 6); ay = clamp((my - player.y) * 0.2, -6, 6); }
    const lead = foot && !S.mount ? 0.3 : 0.62 * Math.min(1, 70 / Math.max(1, sp)), k = Math.min(1, dt * 4.5); camX -= look.px; camY -= look.py; camX += (car.x + car.vx * lead + ax - camX) * k + car.vx * dt * (1 - k) * 0.9; camY += (car.y + car.vy * lead + ay - camY) * k + car.vy * dt * (1 - k) * 0.9;
    if (Math.hypot(camX - car.x, camY - car.y) > 90) { camX = car.x; camY = car.y; }
    if (env.camMode >= 2) lookAround(dt, foot, sp); else { camYaw = camBase = car.a; slideAround(dt, sp); } camX += look.px; camY += look.py;
    shake *= Math.exp(-7 * dt); if (shake < 0.2) shake = 0;
  }
  // from up top, the right stick or a drag slides the view off the car, up to 150 meters. get moving and it slides back. so does c, or clicking the right stick in
  function slideAround(dt, sp) {
    const far = innerHeight / scale * 1.1 * dt, on = pad.down ? 0 : 1, dx = pad.rx * far * on - (look.dx + look.gx) / scale, dy = pad.ry * far * on - (look.dy + look.gy) / scale; look.dx = look.dy = look.gx = look.gy = 0;
    if (dx || dy || look.held) { look.t = 0; look.wait = pad.rx || pad.ry ? 0.9 : 1.6; } else look.t += dt;
    look.px += dx; look.py += dy; const d = Math.hypot(look.px, look.py); if (d > 150) { look.px *= 150 / d; look.py *= 150 / d; }
    if (d && (look.t > look.wait && sp > 2 || behind())) { const k = d < 0.05 ? 1 : Math.min(1, dt * 3.2); look.px -= look.px * k; look.py -= look.py * k; }
  }
  // the right stick, the mouse or a thumb swings the camera around you. let go in a moving car and it drifts back behind
  function lookAround(dt, foot, sp) {
    const curve = v => v * (0.4 + 0.6 * Math.abs(v)), stick = !pad.down && !pad.right, slow = env.camMode === 4 ? 1 / look.z : 1, dx = ((stick ? curve(pad.rx) * 3.4 * dt : 0) + look.dx * 0.0045) * slow, dy = ((stick ? curve(pad.ry) * 1.9 * dt : 0) + look.dy * 0.0032) * slow, slide = pad.right ? 1.6 * dt : 0;
    if (slide && (pad.rx || pad.ry)) armed = ""; look.mx = clamp(look.mx + look.gx * 0.004 + pad.rx * slide, -1, 1); look.my = clamp(look.my - look.gy * 0.004 - pad.ry * slide, -1, 1); if (look.gx || look.gy) look.t = 0; look.dx = look.dy = look.gx = look.gy = 0;
    if (dx || dy || look.held) { look.t = 0; if (pad.rx || pad.ry) look.wait = 0.9; else look.wait = 1.6; } else look.t += dt; look.p = clamp(look.p + dy, -0.7, 0.95);
    if (foot) {
      camBase += look.yaw + dx; look.yaw = 0; if (look.t > 0.6) { camBase += ((keys.right ? 0.9 : 0) - (keys.left ? 0.9 : 0) + pad.x * 0.9 + touch.x * 1.1) * dt; if (S.mount && sp > 3) { const d = angDiff(player.a, camBase); if (Math.abs(d) < 2.2) camBase += d * dt * 1.3; } }
    } else {
      if (env.camMode === 4) { camBase = car.a; look.yaw = clamp(look.yaw, -2.75, 2.75); } else if (car.speedF >= -1.5) camBase += angDiff(car.a + clamp(car.av * 0.1, -0.2, 0.2), camBase) * Math.min(1, dt * 8.5); look.yaw = env.camMode === 4 ? clamp(look.yaw + dx, -2.75, 2.75) : angDiff(look.yaw + dx, 0);
      if (look.t > look.wait && sp > 2) { const k = Math.min(1, dt * 2.8); look.yaw -= look.yaw * k; look.p -= look.p * k; look.mx -= look.mx * k; look.my -= look.my * k; }
    }
    camYaw = camBase + look.yaw + (behind() ? Math.PI : 0);
  }
  look.dx = look.dy = look.gx = look.gy = 0; const faceCam = a => { camYaw = camBase = a; look.yaw = look.p = look.px = look.py = look.mx = look.my = 0; look.z = 1; look.t = 9; };
  // near, middle and far, like holding down on the d-pad and hitting x. behind the car there's one more stop: the driver's seat
  const DIST = [[1.35, "close"], [1, "middle"], [0.6, "far"]]; function nextDist() { if (env.camMode >= 2) GLIDE.go(); const inside = env.camMode === 4 && car !== player; if (inside || env.camMode === 2 && car !== player && Math.abs(zoomMul - 0.6) < 0.02) { setCam(inside ? 2 : 4); if (inside) zoomBy(DIST[0][0] / zoomMul); HUD.toast(inside ? "close" : CAMN[4], 1); return; } const i = DIST.findIndex(([z]) => Math.abs(z - zoomMul) < 0.02), [z, n] = DIST[(i + 1 || 1) % 3]; zoomBy(z / zoomMul); HUD.toast(n, 1); }
  // your zoom sets the height. speed pulls up from there
  function zoomBy(k) { if (env.camMode === 4 && car !== player) { look.z = clamp(look.z * k, 0.85, 3.5); return; } zoomMul = clamp(zoomMul * k, 0.35, 2.6); SAVE.zoom = zoomMul; clearTimeout(zoomBy.t); zoomBy.t = setTimeout(save, 600); }
  // straight down is the game. the view button goes through VIEWS in this order, and skips the driver's seat when you're on foot. 3 (hood) only works from the console
  const CAMN = { 0: "straight down", 1: "tilted", 2: "behind the car", 4: "in the car" }, VIEWS = [0, 1, 2, 4];
  function setCam(m) { env.camMode = m; SAVE.view = m; faceCam(car.a); document.body.classList.toggle("chase", m >= 2); $("o-cam").textContent = CAMN[m] || m; save(); }
  const nextCam = () => { const l = VIEWS.filter(m => m !== 4 || car !== player); GLIDE.go(); setCam(l[(l.indexOf(env.camMode) + 1) % l.length]); COUNT.mark("cam"); HUD.toast(CAMN[env.camMode], 1.4); };
  function setCrime(on) { SAVE.crime = on; save(); $("o-crime").textContent = on ? "on" : "off"; document.body.classList.toggle("calm", !on); if (!on) { GAME.setStars(0); GAME.clearHeli(); if (MISSIONS.cur) MISSIONS.fail(""); if (HUD.waypoint && HUD.waypoint.job) HUD.clearWay(); } touch.was = null; HUD.dirty(); }

  // ---------------------------------------------------------------- weather and time
  // the date in beaumont says when it gets dark, and the weather's whatever it's really doing there (sky.js). a job, the menu's wet night and friends all beat it
  let held = 0, theirs = null; const real = () => theirs && performance.now() < theirs.till ? theirs.sky : held ? null : SKY.real;
  // clouds, rain, fog, wind and thunder it's headed for. storms the game makes up are the last two lines
  function headed() {
    if (env.forced === "storm") return [1, 0.9, 0, 1, 1]; if (env.forced === "clear") return [0, 0, 0, 1, 0];
    return real() || (storm ? [1, 0.9, 0, 1, 1] : [0, 0, 0, 1, 0]);
  }
  // skipping ahead. the clock runs there in a few seconds, so you see the sun go over. anything else that sets the clock wins
  let leap = null; const until = h => ((h - env.hour) % 24 + 24) % 24;
  function leapTo(h) { let d = until(h); if (d > 21) d -= 24; leap = { from: env.hour, to: h, d, t: 0, n: clamp(1.4 + Math.abs(d) * 0.3, 1.6, 5), at: env.hour }; }
  const TIMES = { get sunrise() { return SKY.back(5.6); }, noon: 12, get sunset() { return SKY.back(19.4); }, get night() { return SKY.back(21.8); } };
  function skip(n) {
    const h = TIMES[n]; if (MISSIONS.cur) return HUD.toast("finish the job first"); if (Math.min(until(h), 24 - until(h)) < 0.15) return HUD.toast(n === "noon" || n === "night" ? `it's already ${n}` : "that's right now. look up");
    leapTo(h); NET.skip();
  }
  // the same thing by the hour. sitting through a movie uses it
  function later(h) { if (env.frozen) return; leapTo((env.hour + h) % 24); NET.skip(); }
  const soak = r => r > 0.1 ? Math.min(1, 0.5 + r * 0.6) : 0;      // a drizzle doesn't soak the road like a storm does
  // at the title nobody's driving in it yet, so there's no easing in. whatever it's doing out there, it's been doing it
  let met = null; function settle() { SKY.tick(); const w = SKY.staged ? null : SKY.real; if (!w || w === met) return; met = w; const [cloudy, rain, fog, wind] = w; Object.assign(env, { cloudy, rain, wet: soak(rain), fog, wind }); }
  function weather(dt) {
    SKY.tick(); if (leap && (env.frozen || env.hour !== leap.at)) leap = null;
    if (leap) { const k = Math.min(1, (leap.t += dt) / leap.n); env.hour = leap.at = k < 1 ? (leap.from + leap.d * k * k * (3 - 2 * k) + 24) % 24 : leap.to; if (k === 1) leap = null; }
    else if (!env.frozen) { const h = SKY.hour; env.hour = SKY.back((h + dt / R3.secs(h)) % 24) % 24; }      // you get the same minutes of daylight in december as in june, the clock just goes by slower
    if ((weatherT -= dt) < 0) { held = 0; storm = !storm && !real() && Math.random() < 0.45 ? 1 : 0; weatherT = storm ? 90 + Math.random() * 90 : 150 + Math.random() * 200; }
    const [cloud, rain, fog, wind, thunder] = headed(), go = (k, to, r) => { env[k] = (env[k] || 0) + clamp(to - (env[k] || 0), -dt * r, dt * r); };
    go("cloudy", cloud, 0.09); go("rain", env.cloudy > 0.7 ? rain : 0, 0.12); go("wet", env.rain > 0.1 ? soak(env.rain) : 0, env.rain > 0.1 ? 0.07 : 0.016); go("fog", fog, 0.05); env.wind ??= 1; go("wind", wind, 0.1); env.thunder = thunder > 0.5 && env.cloudy > 0.7; go("flood", env.floodTo || 0, 0.06); env.flash = Math.max(0, env.flash - dt * 4);
  }

  // graphics levels. it only goes down one when it can't hold a steady 30, never to go faster than that
  const Q = [{ keen: 200, px: 1, occ: true, top: true, mir: 2, wet: 2, shadow: 4096, nigh: 2048, bloom: true, trace: true, sky: true, half: false }, { keen: 90, px: 0.8, occ: false, top: false, mir: 2, wet: 4, shadow: 2048, nigh: 1024, bloom: true, trace: true, sky: true, half: false }, { keen: 65, px: 0.72, occ: false, top: false, mir: 3, wet: 4, shadow: 1024, nigh: 0, bloom: true, trace: false, sky: true, half: true }, { keen: 45, view: 480, lean: true, px: 0.55, occ: false, top: false, mir: 6, wet: 0, shadow: 1024, nigh: 0, bloom: true, trace: false, sky: true, half: true }, { keen: 30, view: 380, lean: true, px: 0.5, occ: false, top: false, mir: 0, wet: 0, shadow: 512, nigh: 0, bloom: false, trace: false, sky: false, half: true }];
  // a handheld gets five of its own (?tiny, tinyPaint in shaders.js). it starts on the middle one and goes up or down from there like anything else
  if (FIT.tiny) { const t = { keen: 1, lean: true, occ: false, top: false, mir: 0, wet: 0, nigh: 0, bloom: false, trace: false, sky: false, half: true }; Q.splice(0, 5, { ...t, view: 340, px: 0.75, shadow: 1024 }, { ...t, view: 300, px: 0.6, shadow: 1024 }, { ...t, view: 260, px: 0.5, shadow: 1024 }, { ...t, view: 220, px: 0.44, shadow: 512 }, { ...t, view: 180, px: 0.36, shadow: 512 }); }
  // soft is how many tenths of the pixels are gone each way, or under zero, how many extra a phone's getting because it's got room. few is how much of the traffic. FIT remembers the level
  let soft = 0, few = 0; const crowd = () => { NPC.density = (FIT.tiny ? 0.4 : qLevel > 3 ? 0.6 : 1) * [1, 0.7, 0.45][few]; NPC.lot = FIT.tiny ? 10 : [qLevel ? 32 : 110, 20, 12][few]; };
  function setLevel(n, s = 0) { qLevel = n; soft = s; WORLD.level = n; R3.setQuality({ view: 620, lean: false, ...Q[n], px: Q[n].px * (1 - s / 10), most: FIT.most(n) * (1 - s / 10) ** 2 }); crowd(); }
  function soften(n) { if (soft !== n) setLevel(qLevel, n); }
  // an even 30 looks smoother than something that wanders between 30 and 50. so each camera gets a try at 60, and if too many frames
  // show up late it locks to 30. it gets another try later on, and waits twice as long every time that doesn't work out.
  // a phone that can go over 60 gets held to 60 for the same reason. a computer that isn't struggling runs as fast as its screen
  // when a view can't keep up with 30 either, it goes a tenth softer, then two, before anything bigger gets turned down. a phone that's way behind skips ahead
  // instead of making you sit through every step. everything it turned down it tries again later, one thing at a time, and waits twice as long after every try
  // that doesn't work, so you don't see it go back and forth. if it's our code that's slow and not the picture, fewer pixels won't help. fewer cars will
  const fresh = () => ({ n: 0, late: 0, ms: 0, code: 0, slow: 0, crawl: 0, cam: env.camMode }), PACE = {}; let win = fresh(), badRun = 0, code = 0, gap = 0, calm = 0, low = 0, began = -1e9, better = { at: 0, wait: 120 }, more = { at: 0, wait: 120 };
  const pace = () => PACE[env.camMode] || (PACE[env.camMode] = { fps: 60, again: 0, wait: 90, soft: 0, back: 0, softWait: 30 }), auto = () => SAVE.quality === "auto" || touch.on || STRESS.on, sharper = p => touch.on && qLevel === 1 && p.soft > -2;
  function down(p, by, now) {
    const each = win.ms / win.n, js = win.code / win.n; calm = 0; if (p.soft < 0) { p.soft = by > 1 ? 0 : p.soft + 1; p.back = now + (p.softWait = Math.min(480, p.softWait * 2)) * 1000; soften(p.soft); if (by < 2) return; }      // the extra goes first
    if (js > 20 && few < 2) { few++; more.at = now + (more.wait *= 2) * 1000; crowd(); if (by < 3 && js > each * 0.5) return; }      // when it's crawling it's everybody's fault
    if (p.soft < 2 && by < 3) { p.soft = Math.min(2, p.soft + by); p.back = now + (p.softWait *= 2) * 1000; soften(p.soft); return; }
    if (qLevel >= Q.length - 1 || SAVE.quality !== "auto") { if (p.soft < 2) soften(p.soft = 2); return; } for (const k in PACE) PACE[k].soft = clamp(PACE[k].soft, 0, 1); setLevel(Math.min(Q.length - 1, qLevel + (each > 160 ? 4 : each > 100 ? 2 : 1)), p.soft); calm = 0; better.at = now + (better.wait *= 2) * 1000; if (!STRESS.on) FIT.settled(qLevel);
  }
  // up a level. extra sharpness doesn't come along, it has to earn that again
  function up(p) { calm = 0; setLevel(qLevel - 1, Math.max(0, p.soft)); if (SAVE.quality === "auto" && !STRESS.on) FIT.settled(qLevel); }
  const early = ms => { if (STRESS.waiting) return STRESS.ready || ms < 250; const p = pace(); if (STRESS.on && !STRESS.paced || S.state !== "play") return false; return p.fps === 30 ? ms < 26 : touch.on && ms < 12.5; };      // a little slack, because screens don't tick at exactly 60
  // making yourself is one person standing still, so that gets a good picture no matter what the game's turned down to. if the phone really can't, it goes back
  let studio = null; function pose(y) { if (y && qLevel > 1) { studio = { n: 0, ms: 0 }; R3.setQuality({ ...Q[1], view: Q[qLevel].view || 620, lean: Q[qLevel].lean || false, most: FIT.most(1) }); } else if (!y && studio) { studio = null; setLevel(qLevel, soft); } }
  function watchPace(ms, now, js = code) {
    if (POOL.on) { win = fresh(); return; }      // the pool table says nothing about how the city runs
    if (MAKE.on || DOOR.on || window.SNAP) { win = fresh(); if (studio && ms < 1500) { studio.n++; studio.ms += ms; if (studio.n > 20) { if (studio.ms / studio.n > 140) pose(false); else studio.n = studio.ms = 0; } } return; }
    if (now - began < 3000 && !STRESS.on) { win = fresh(); return; }      // the first few seconds are your street getting built and shaders getting ready. that says nothing about the phone, and it used to get the picture turned down for minutes
    // one long gap is a block loading or a notification. a few of them in a row is just how slow it is
    gap = ms > 250 ? gap + 1 : ms > 120 ? gap : 0; if (S.state !== "play" && S.state !== "title" || document.hidden || ms > 2000 || ms > 250 && gap < 3 || STRESS.on && !STRESS.paced) { if (!gap) win = fresh(); return; }
    const p = pace(), locked = p.fps === 30; if (win.cam !== env.camMode) { win = fresh(); badRun = calm = 0; soften(p.soft); }
    win.n++; win.ms += ms; win.code += js; if (ms > (locked ? 38 : 21)) win.late++; if (ms > 45) win.slow++; if (ms > 70) win.crawl++; if (S.state === "title") { if (win.n < 8 || win.ms < 2500) return; if (win.crawl > win.n / 2 && auto()) down(p, 3, now); win = fresh(); return; } if (win.n < 90 && (win.ms < 2500 || win.n < 8)) return;
    const late = win.late / win.n, by = win.crawl > win.n / 2 ? 3 : win.slow > win.n / 2 ? 2 : 1;
    if (!locked) {
      badRun = late > 0.12 ? badRun + 1 : 0; calm = late < 0.03 ? calm + 1 : 0; if (badRun && by < 2 && p.soft < 0) { badRun = 0; down(p, by, now); }
      else if (badRun > 1 || by > 1) { p.fps = 30; p.again = now + p.wait * 1000; p.wait *= 2; badRun = 0; if (by > 1 && auto()) down(p, by, now); }      // two in a row, so one hiccup doesn't decide it
      else if (calm > 40 && SAVE.quality === "auto" && qLevel > low && now > better.at) up(p);      // a whole minute of 60. it can take more than this
      else if (calm > 20 && sharper(p) && now > p.back) { calm = 0; soften(--p.soft); }
    } else if (auto() && late > 0.12) { calm = 0; badRun++; if (by > 1 || p.soft < 1 || badRun > 1) { badRun = 0; down(p, by, now); } }
    else if (late < 0.03) { badRun = 0; calm++; if (few && now > more.at) { few--; more.at = now + 60e3; crowd(); } else if (p.soft > 0 && now > p.back) soften(--p.soft);
      // holding 30 with nothing late means there might be room for a better picture. nothing says how much, so it tries, and comes back down if that's too much. it used to only
      // try after a minute of 60, and a phone that can't do 60 sat on the lowest one forever. looks come before 60, so a phone that got sharper quits asking for it
      else if (calm > 12 && SAVE.quality === "auto" && qLevel > low && p.soft < 1 && now > better.at) up(p);
      else if (calm > 3 && sharper(p) && now > p.back) { calm = 0; soften(--p.soft); }
      else if (!p.soft && now > p.again) p.fps = 60; }
    if (calm === 40 && SAVE.quality === "auto" && !STRESS.on) FIT.settled(qLevel);      // it's been good for a while, so this is the one to start on next time
    win = fresh();
  }
  // frames actually shown, counted over half a second. a long gap is a pause or a hidden tab, so the count starts over
  let fpsN = 0, fpsT = 0;
  function countFps(raw) { if (!SAVE.fps) return; if (raw >= 1) { fpsN = fpsT = 0; return; } fpsN++; if ((fpsT += raw) < 0.5) return; $("fps").textContent = Math.round(fpsN / fpsT) + " fps"; fpsN = fpsT = 0; }
  function setFps(on) { SAVE.fps = on; save(); $("o-fps").textContent = on ? "on" : "off"; $("fps").textContent = ""; show("fps", on); fpsN = fpsT = 0; }
  // high on a phone is the most a phone gets, and it still goes softer before it goes choppy. level 0 is for computers, it runs a good phone at 18
  function setQual(v) { SAVE.quality = v; save(); $("o-qual").textContent = v; few = 0; better = { at: 0, wait: 120 }; more = { at: 0, wait: 120 }; low = touch.on ? 1 : 0; for (const k in PACE) delete PACE[k]; setLevel({ auto: FIT.level(low), high: low, medium: 2, low: 4 }[v] ?? FIT.level(low)); }

  // ---------------------------------------------------------------- the loop
  let dotWas = false, home = [60, 190]; const playing = () => S.state === "play" && !HUD.mapOpen, looking = () => env.camMode >= 2 && playing();
  function tock(t) { const a = performance.now(); frame(t); if (last === t) code = performance.now() - a; }
  function frame(t) {
    if (LOAD.over) return; requestAnimationFrame(tock); if (early(t - last) || R3.behind()) return; const raw = (t - last) / 1000 || 0.016; last = t; const dt = Math.min(FIT.tiny ? 0.1 : 0.05, raw); watchPace(raw * 1000, t); countFps(raw); COUNT.frame(raw); NET.frame(raw); pollPad(); padUI(); if (touch.on && !DEMO.on) touchDrive(dt); { const z = (keys.Equal || keys.NumpadAdd ? 1 : 0) - (keys.Minus || keys.NumpadSubtract ? 1 : 0) + (pad.down && Math.abs(pad.ry) > 0.3 ? -pad.ry : 0) + (touch.z || 0); if (z && playing() && !DEMO.on) zoomBy(Math.exp(z * 1.3 * dt)); } mouse.moved = Math.max(0, mouse.moved - dt);
    if (!playing()) look.held = false; const dot = SAVE.crime && looking() && ((mouse.on || touch.on && car === player && S.gun !== "fist") && look.held || pad.on && car === player && pad.brake > 0.3); if (dot !== dotWas) show("dot", dotWas = dot);
    if (window.SNAP) return SNAP.frame(dt); if (BEARD.on) return BEARD.frame(dt); if (PICK.on) return PICK.frame(dt); if (MAKE.on) return MAKE.frame(dt); if (DOOR.on) return DOOR.frame(dt); if (INK.on) return INK.frame(dt); if (POOL.on) return POOL.frame(dt); if (DEMO.on) DEMO.frame(raw); if (S.state === "title") { if (!UPDATE.open && !INSTALL.open && !MOVE.open) DEMO.idle(raw); settle(); titleT += dt; const a = titleT * 0.045 + 2.3, r = 235, [hx, hy] = home; env.cine = { pos: [hx + Math.cos(a) * r, 46 + Math.sin(titleT * 0.13) * 9, hy + Math.sin(a) * r], look: [hx - 20, 24, hy - 20] }; camX = hx; camY = hy; scale = 4; NPC.step(dt); R3.frame(dt, { x: hx, y: hy, z: 0, vx: 0, vy: 0, len: 4 }); return; }
    if (S.state === "pause" || HUD.mapOpen) { TOWNS.wait(); if (S.state === "pause") { if (pad.ry) $("pause").scrollTop += pad.ry * dt * 900; menuStick(dt); return; } HUD.mapPad(dt); return; }
    FIT.tick(dt); const g = dt * S.slow; for (let n = g > 0.06 ? 3 : 2, i = 0; i < n; i++) GAME.tick(g / n); weather(g); moveCamera(DEMO.on ? g : dt); if (helpT > 0 && (helpT -= dt) <= 0) $("help").classList.add("gone");
    R3.frame(g, car); NET.tags(); GUIDE.sign(dt); HUD.update(dt); SFX.update(dt);
  }

  // ---------------------------------------------------------------- menus
  let padWas = "";
  function padUI() {                                     // tell people what we can see, since phones are weird about controllers
    const k = pad.state + (performance.now() - padSeen < 9e9); if (k === padWas) return; const first = pad.state === "on"; padWas = k; document.body.classList.toggle("pad", pad.on); $("o-pad").textContent = { on: "connected", idle: "found it. press a button", none: "none yet. press a button on it", blocked: "this app won't let the game see it. try chrome" }[pad.state]; if (first && S.state === "play") HUD.toast("controller's working", 2);
  }
  // ?at=x,y in the address starts you there, for showing somebody one spot. map meters
  const START = (/[?&]at=(-?\d+),(-?\d+)/.exec(location.search) || []).slice(1).map(Number), hasStart = START.length === 2;
  // what a tap on the title does. the first time, you say who you are
  function start() { if (DEMO.on) DEMO.stop(true); if (S.state === "title") COUNT.start(); if (S.state === "title" && PICK.first()) PICK.open(); else play(); }
  function play() { if (DEMO.on) DEMO.stop(true); if (S.state !== "title") return; SFX.start(); S.state = "play"; began = performance.now(); AWAKE.check(); env.cine = null; HUD.fade(); show("title", false); show("hud", true); document.body.classList.add("playing"); camX = player.x; camY = player.y; scale = Math.min(innerWidth, innerHeight) / 60; NPC.warm(); if (!SAVE.crime) { const v = cars.find(c => c.keep && c.type === "ratrod" && !c.away); if (v) { GAME.enterNow(v); camX = v.x; camY = v.y; faceCam(v.a); } } UPDATE.seen(); const back = UPDATE.resume(); if (back) { NET.stay(); camX = car.x; camY = car.y; faceCam(car.a); NPC.warm(); HUD.dirty(); } else if (hasStart) warp(...START); if (matchMedia("(pointer: coarse)").matches) fullScreen(true); helpT = 26; setTimeout(() => HUD.toast(back ? "right where you left off" : TOWNS.note || (SAVE.crime ? "nice car. whose is it?" : "take it easy out there"), TOWNS.note ? 6 : 3.5), 900); $("gl").focus && document.activeElement && document.activeElement.blur(); }
  // t, d-pad up or the orange button: try again, take the job somebody called with, or start the one you're parked on. only when you're stopped, so nobody gets sent across town by a stray thumb
  function takeJob() { if (window.EX && EX.on) return EX.take(); if (window.FIREWORKS?.line) return FIREWORKS.go(); if (window.GRANS?.line) return GRANS.visit(); if (!MISSIONS.again() && !NUDGE.line && !MISSIONS.here) return NUDGE.back(); if (MISSIONS.rolling()) { NUDGE.hold(); HUD.toast("stop first, then take it", 2.5); return false; } return MISSIONS.retry() || NUDGE.take() || MISSIONS.pull(); }
  function pause(p) { if (S.state !== "play" && S.state !== "pause") return; S.state = p ? "pause" : "play"; AWAKE.check(); show("pause", p); SFX.pause(p || HUD.mapOpen); if (p) UPDATE.maybe(30); if (p && pad.on) $("b-resume").focus(); if (p) { show("r-row", !!SKY.say); $("r-say").textContent = SKY.say; $("done").textContent = MISSIONS.cur ? "right now: " + $("obj").textContent : NUDGE.word; NUDGE.menu(); show("b-again", !!MISSIONS.last); show("b-quit", !!MISSIONS.cur); if (MISSIONS.last) $("b-again").textContent = MISSIONS.cur ? "start over: " + MISSIONS.last.name : MISSIONS.redo(false); } }
  // picked on the map. you land with your car, even if you'd left it somewhere
  const busy = () => MISSIONS.cur ? "finish the job first" : S.stars ? "lose the cops first" : S.dead || S.busted || S.enter || S.up || S.out ? "hang on a second" : "";      // why you can't go anywhere right now, or nothing
  function jump(x, y, k = 6) {
    const no = busy(); if (no) { HUD.toast(no); return false; }
    const far = TOWNS.bring(x, y); if (far) { HUD.toast("hang on. it's a drive"); far.then(() => jump(x, y, k)); return true; }
    const v = car === player ? S.last : null; warp(x, y, k); HUD.openMap(false);
    if (v && cars.includes(v) && !v.dead && !v.sinking && !v.driver) { const c = Math.cos(player.a = snapToRoad(x, y, 300, k).a), s = Math.sin(player.a); Object.assign(v, { x: car.x, y: car.y, z: car.z, a: player.a, vx: 0, vy: 0, av: 0, parked: null }); player.x += c * 2.4; player.y += s * 2.4; }
    HUD.toast("and you're there"); return true;
  }
  function warp(x, y, k = 6) { const q = snapToRoad(x, y, 300, k); Object.assign(car, { x: q.x, y: q.y, z: q.z, a: q.a, vx: 0, vy: 0, av: 0 }); player.x = q.x; player.y = q.y; player.z = q.z; camX = q.x; camY = q.y; faceCam(q.a); HUD.fade(); NPC.warm(); HUD.dirty(); }
  // gta 6's buttons, turned into the keys that already do each thing. it has no straight down view, so that's on the d-pad next to its camera stuff
  let armed = "", bee = false;      // bee: b went down in the rat rod, so wait and see if it's a tap (lights) or a hold (the top)
  function padPress(c) {
    const foot = car === player;
    if (c === "PadA") { if (foot) GAME.jump(); return ""; } if (c === "PadB") { bee = RATROD.on(); if (!bee) GAME.lights(); return ""; } if (c === "PadBTap" || c === "PadBHold") { if (bee) c === "PadBTap" ? GAME.lights() : GAME.roof(); bee = false; return ""; } if (c === "PadX") { if (pad.down) { armed = ""; nextDist(); } return ""; }
    if (c === "PadL3") { if (!foot) return "KeyH"; S.run = Math.min(2, S.run + 1); S.runT = 0; return ""; } if (c === "PadL3Hold") { if (foot) S.run = 2; return ""; }      // click to run, again (or keep it held) to sprint. it lasts till you let go of the stick
    if (c === "PadLBTap" || c === "PadLBHold") { if (LUMBER.on) GAME.cycleGun(); else if (SAVE.crime) c === "PadLBTap" ? GAME.holster() : GAME.cycleGun(); return ""; } if (c === "PadY" && foot && !S.mount && SAVE.crime && pad.brake > 0.3) { GAME.cycleGun(); return ""; } if (c === "PadDownTap") return "KeyV"; if (c === "PadLeftHold") return foot ? "" : "KeyR";
    if (c === "PadLeftTap") { if (S.mount) return "KeyR"; GAME.blink(-1); return ""; } if (c === "PadRightTap") { if (S.mount) return "KeyH"; GAME.blink(1); return ""; }
    return { PadY: "KeyE", PadView: "KeyM", PadMenu: "KeyP", PadUp: "KeyT" }[c] || "";
  }
  press.push((c, e) => {
    if (BEARD.on) return BEARD.key(c, e); if (NUDGE.on && S.state === "play") return NUDGE.key(c); if (window.FIREWORKS?.on && S.state === "play") return FIREWORKS.key(c); if (INSTALL.open) return INSTALL.key(c); if (MOVE.open) return MOVE.key(c); if (UPDATE.open) return UPDATE.key(c); if (PICK.on) return PICK.key(c, e); if (MAKE.on) return MAKE.key(c, e); if (DOOR.on) return DOOR.key(c, e); if (INK.on) return INK.key(c, e); if (POOL.on) return POOL.key(c, e);
    if (S.state === "play" && !HUD.mapOpen && !DEMO.on && HUD.shopPad(c)) { armed = ""; return; }
    const dp = /^Pad(Down|Left|Right)(Tap|Hold)?$/.exec(c); if (dp && !dp[2]) armed = S.state === "play" && !HUD.mapOpen ? dp[1] : ""; else if (dp) { const ok = armed === dp[1]; if (ok) armed = ""; if (!ok || S.state !== "play" || HUD.mapOpen) return; }
    if (DEMO.on && c === "Escape") return DEMO.stop(); if (S.state === "title" || DEMO.on) { if (!/^(Meta|Alt|Tab)/.test(c)) start(); return; } if (S.state === "pause") { if (c === "Escape" || c === "KeyP" || c === "PadMenu" || c === "PadB") pause(false); else if (!e.code) menuPad(c); else if (MENUKEY[c] && !(c === "Enter" && menuList().includes(document.activeElement))) menuPad(MENUKEY[c]); return; } if (S.state !== "play") return;
    if (!e.code && !HUD.mapOpen && !(c = padPress(c))) return;
    if (c === "KeyM" || (c === "Escape" && HUD.mapOpen)) return HUD.openMap(!HUD.mapOpen); if (HUD.mapOpen) { if (c === "PadA" || c === "Enter") HUD.mapGo(); else if (c === "PadX" || c === "KeyX") { if (!$("mapgo").hidden) $("b-save").click(); } else if (/^Pad(B|Y|View|Menu)$/.test(c)) HUD.openMap(false); return; } if (c === "Escape" || c === "KeyP") return pause(true); if (c === "KeyE" || c === "KeyF" || c === "Enter") return GAME.useDoor(); if (c === "KeyV") return nextCam(); if (c === "Space") return GAME.jump(); if (c === "KeyL") return GAME.lights(); if (c === "KeyK") return GAME.roof(); if (c === "KeyT") return takeJob(); if (c === "Comma" || c === "Period") return GAME.blink(c === "Comma" ? -1 : 1); if (c === "KeyR" && S.mount) return CREW.swap(); if (c === "KeyH" && S.mount) { NET.honk(); return CREW.say(); } if (c === "KeyR" && car !== player) return SFX.nextStation(); if (c === "KeyQ") return GAME.cycleGun(); if (c === "KeyG") return SAVE.crime ? GAME.holster() : 0; if (c === "KeyB") return nextDist(); if (c === "KeyH" && car !== player) { if (car.spec.loud911) car.siren = car.siren ? 0 : 1; else { SFX.horn(car, 0.5); NET.honk(); CROWBAR.honk(); TORNADO.honk(); GROOVE.honk(); window.PICKER?.honk(); for (const p of NPC.near(car.x, car.y, 14)) if (p.walk && !p.down && Math.random() < 0.6) { p.flee = 1; p.fx = Math.sign(p.x - car.x) || 1; p.fy = Math.sign(p.y - car.y); } } return; }
    const n = /^Digit([1-4])$/.exec(c); if (n && !GAME.buy(n[1] - 1)) { const g = Object.keys(GUNS)[n[1] - 1]; if (S.guns[g]) { S.gun = g; SFX.tick(); } }
  });
  // menus from a controller: d-pad picks, a presses
  // up and down go through a column and on into the next one, left and right cross over, or turn the volume. the left stick works too
  const menuList = () => [...document.querySelectorAll("#pause :is(button, input):not(:disabled)")].filter(e => e.offsetParent);
  function menuPad(c) {
    if (INSTALL.open) return INSTALL.key(c); if (MOVE.open) return MOVE.key(c); if (UPDATE.open) return UPDATE.key(c);
    const l = menuList(), e = document.activeElement, i = l.indexOf(e), n = l.length, side = c === "PadLeft" ? -1 : c === "PadRight" ? 1 : 0, go = q => { q.focus({ preventScroll: true }); q.scrollIntoView({ block: "center" }); };
    if (c === "PadA") { if (i < 0) go(l[0]); else if (e.id === "b-full2" && !(navigator.userActivation && navigator.userActivation.isActive)) { e.textContent = "tap this one with a finger"; setTimeout(fullUI, 3000); } else { e.click(); if (!e.offsetParent && S.state === "pause") go(l.slice(0, i).reverse().find(q => q.offsetParent) || menuList()[0]); } }
    else if (c === "PadUp" || c === "PadDown") go(l[i < 0 ? 0 : (i + (c === "PadDown" ? 1 : -1) + n) % n]);
    else if (side && i >= 0) {
      if (e.type === "range") { e.value = +e.value + side * 10; e.dispatchEvent(new Event("input", { bubbles: true })); return; }
      const col = q => [...document.querySelectorAll("#pause section > div")].findIndex(d => d.contains(q)), y = q => { const b = q.getBoundingClientRect(); return b.top + b.height / 2; }, o = l.filter(q => col(q) === col(e) + side); if (o.length) go(o.reduce((a, b) => Math.abs(y(b) - y(e)) < Math.abs(y(a) - y(e)) ? b : a));
    }
  }
  const MENUKEY = { ArrowUp: "PadUp", KeyW: "PadUp", ArrowDown: "PadDown", KeyS: "PadDown", ArrowLeft: "PadLeft", KeyA: "PadLeft", ArrowRight: "PadRight", KeyD: "PadRight", Enter: "PadA", Space: "PadA" };      // enter on something that's picked already presses it, the browser does that
  let stickT = 0, stickC = ""; function menuStick(dt) { const c = Math.max(Math.abs(pad.x), Math.abs(pad.y)) < 0.5 ? "" : Math.abs(pad.y) >= Math.abs(pad.x) ? (pad.y > 0 ? "PadDown" : "PadUp") : pad.x > 0 ? "PadRight" : "PadLeft"; if (c !== stickC) { stickC = c; stickT = 0.4; if (c) menuPad(c); } else if (c && (stickT -= dt) <= 0) { stickT = 0.13; menuPad(c); } }
  const TOUCHN = { point: "point where to go", pedals: "wheel and pedals" };
  // full screen. browsers only allow it from a real tap or key, never from a controller button, so there's a button to tap
  const canFull = () => !INSTALL.full && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled), isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement); let fullNo = false;
  function fullUI() { const h = !canFull() || isFull() || fullNo; $("b-full").hidden = h; const no = !canFull() || fullNo; $("b-full2").hidden = INSTALL.full || INSTALL.on && !canFull(); $("b-full2").disabled = no; $("b-full2").textContent = no ? INSTALL.can() ? "no full screen here. put it on your home screen and there is." : "no full screen here. this app blocks it. chrome might not." : isFull() ? "leave full screen" : "full screen"; }
  async function fullScreen(quiet) {
    const d = document, e = d.documentElement; try { if (isFull()) { await (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; } if (!canFull()) return; await (e.requestFullscreen || e.webkitRequestFullscreen).call(e, { navigationUI: "hide" }); }
    catch (x) { if (!quiet) { fullNo = true; if (S.state === "play") HUD.toast("this app won't let the game go full screen. try chrome", 4); else $("go-say").textContent = "this app won't do full screen. try chrome"; } } fullUI();
  }
  // the cursor is always yours, the game never locks it. hold a button and drag. from up top that slides the view, behind the car or in it, it looks around.
  // the right button (or shift) moves the camera over instead of turning it. with cops and missions on, left shoots at the cursor and right looks and aims, both at once if you want.
  // two fingers move and pinch. look.dx is turning, look.gx is moving, both in pixels
  const fingers = new Map(), mid = () => { let x = 0, y = 0; for (const f of fingers.values()) { x += f.x; y += f.y; } const n = fingers.size || 1; x /= n; y /= n; let d = 0; for (const f of fingers.values()) d += Math.hypot(f.x - x, f.y - y) / n; return [x, y, d]; };
  let slideB = false;
  function mouseButtons(e) { const l = !!(e.buttons & 1), r = !!(e.buttons & 2); if (!l && !r) mouse.on = false; const go = mouse.on && playing(); const hits = SAVE.crime || BRAWL.near || LUMBER.on; mouse.down = go && l && hits; look.held = go && (r || l && !hits); slideB = e.shiftKey || r && !hits; document.body.classList.toggle("drag", look.held); }
  function wire() {
    for (const n of ["b-full", "b-full2"]) $(n).onclick = e => { e.stopPropagation(); fullScreen(false); }; for (const n of ["fullscreenchange", "webkitfullscreenchange"]) document.addEventListener(n, fullUI); fullUI();
    const gl = $("gl"); gl.addEventListener("pointerdown", e => {
      if (e.pointerType !== "mouse") { if (playing() && fingers.size < 2) { fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); look.held = true; } return; }
      mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; try { gl.setPointerCapture(e.pointerId); } catch (x) {} mouseButtons(e);      // keeps the drag going past the edge of the window
    });
    for (const k of ["pointerup", "pointercancel"]) addEventListener(k, e => { if (e.pointerType === "mouse") mouseButtons(e); else if (fingers.delete(e.pointerId)) look.held = fingers.size > 0; });
    addEventListener("pointermove", e => {
      if (e.pointerType === "mouse") { const mx = e.clientX - mouse.x, my = e.clientY - mouse.y; mouse.x = e.clientX; mouse.y = e.clientY; mouse.moved = 2.5; if (mouse.on) { mouseButtons(e); if (look.held) { look[slideB ? "gx" : "dx"] += mx; look[slideB ? "gy" : "dy"] += my; } } }
      else if (fingers.has(e.pointerId)) { const [x, y, d] = mid(); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (!playing()) return; const [u, v, w] = mid(), two = fingers.size > 1, k = two || env.camMode < 2 ? 1 : 1.44; look[two ? "gx" : "dx"] += (u - x) * k; look[two ? "gy" : "dy"] += (v - y) * k; if (two && d > 12 && w > 12) zoomBy(w / d); }
    });
    gl.addEventListener("contextmenu", e => e.preventDefault());
    gl.addEventListener("wheel", e => { e.preventDefault(); if (playing()) zoomBy(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 33 : 1) * (e.ctrlKey ? 6 : 1), -100, 100) * 0.00085)); }, { passive: false });      // a pinch on a trackpad comes in as a scroll with ctrl held
    $("title").addEventListener("click", start);
    // the test blocks: a corner of old town where the look gets pushed first
    const tryOut = wet => { pause(false); if (S.stars) return HUD.toast("lose the cops first"); warp(-650, 60); env.hour = wet ? 21.5 : 15; storm = wet; held = 1; theirs = null; weatherT = wet ? 240 : 200; Object.assign(env, wet ? { cloudy: 1, rain: 0.9, wet: 1 } : { cloudy: 0, rain: 0, wet: 0 }); };
    for (const n in TIMES) $("o-" + n).onclick = () => { pause(false); skip(n); };
    $("b-day").onclick = () => tryOut(0); $("b-wet").onclick = () => tryOut(1);
    $("b-resume").onclick = () => pause(false); $("b-keys").onclick = () => document.querySelector(pad.on ? "#pause .padkeys" : touch.on ? "#pause .touchkeys" : "#pause dl").scrollIntoView(); $("b-unstuck").onclick = () => { pause(false); if (!S.stars) warp(car.x, car.y); else HUD.toast("lose the cops first"); }; $("b-quit").onclick = () => { pause(false); if (MISSIONS.cur) MISSIONS.fail("you walked away"); }; $("b-again").onclick = () => { pause(false); if (!MISSIONS.retry(true, !!MISSIONS.cur)) HUD.toast("hang on a second"); }; $("again").onclick = () => { if (HUD.jobUp > 0.4) takeJob(); }; $("b-map").onclick = () => { pause(false); HUD.openMap(true); };
    for (const [b, type] of [["o-rod", "ratrod"], ["o-getter", "getter"], ["o-dream", "dreamsicle"], ["o-whale", "whale"], ["o-heeler", "heeler"]]) $(b).onclick = () => { const no = GAME.bringCar(type); pause(false); HUD.toast(no || "your car's right here"); }; $("o-aliens").onclick = () => { const no = ALIENS.call(); pause(false); HUD.toast(no || "they heard you"); }; $("o-cam").onclick = nextCam; $("o-fps").onclick = () => setFps(!SAVE.fps); $("o-crime").onclick = () => { setCrime(!SAVE.crime); if (SAVE.crime) HUD.toast("the orange letters on the map are jobs. stop at one and it asks if you want it", 6); NUDGE.soon(8); }; $("o-touch").onclick = () => { SAVE.touch = SAVE.touch === "point" ? "pedals" : "point"; save(); $("o-touch").textContent = TOUCHN[SAVE.touch]; }; $("o-touch").textContent = TOUCHN[SAVE.touch]; $("o-qual").onclick = () => setQual({ auto: "high", high: "medium", medium: "low", low: "auto" }[SAVE.quality]); $("o-vol").value = SAVE.vol * 100; $("o-vol").oninput = e => SFX.setVol(e.target.value / 100); $("b-closemap").onclick = () => HUD.openMap(false);
    document.addEventListener("visibilitychange", () => { if (document.hidden && S.state === "play" && !DEMO.on) pause(true); });
    if (matchMedia("(pointer: coarse)").matches) touchPad();
  }
  // the stick shows up wherever your left thumb lands. "point" means push the way you want to go and the car sorts it out
  function touchPad() {
    document.body.classList.add("touch"); touch.on = true; const zone = $("tzone"), st = $("stick"), nub = $("nub"), R = 62; let id = null, cx = 0, cy = 0; const home = () => { st.style.left = st.style.top = ""; nub.style.transform = ""; st.classList.remove("on"); touch.sx = touch.sy = 0; }; touch.stuck = touch.out = 0;
    const move = e => { let x = e.clientX - cx, y = e.clientY - cy; const m = Math.hypot(x, y); if (m > R * 1.35) { cx += x / m * (m - R * 1.35); cy += y / m * (m - R * 1.35); st.style.left = cx + "px"; st.style.top = cy + "px"; x = e.clientX - cx; y = e.clientY - cy; } const k = Math.min(1, Math.hypot(x, y) / R), a = Math.atan2(y, x), v = k < 0.14 ? 0 : (k - 0.14) / 0.86; touch.sx = Math.cos(a) * v; touch.sy = Math.sin(a) * v; nub.style.transform = `translate(${Math.cos(a) * k * R * 0.72}px, ${Math.sin(a) * k * R * 0.72}px)`; };
    zone.addEventListener("pointerdown", e => { if (id !== null) return; e.preventDefault(); id = e.pointerId; zone.setPointerCapture(id); cx = e.clientX; cy = e.clientY; st.style.left = cx + "px"; st.style.top = cy + "px"; st.classList.add("on"); move(e); }); zone.addEventListener("pointermove", e => { if (e.pointerId === id) move(e); }); for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) zone.addEventListener(k, e => { if (e.pointerId === id) { id = null; home(); } }); home();
    const hold = (n, on, off) => { const b = $(n); b.addEventListener("pointerdown", e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add("on"); on(); }); for (const k of ["pointerup", "pointercancel"]) b.addEventListener(k, () => { b.classList.remove("on"); off && off(); }); };
    hold("t-gas", () => { if (car === player) touch.fire = true; else touch.g = 1; }, () => { touch.g = 0; touch.fire = false; }); hold("t-brake", () => { touch.b = 1; }, () => { touch.b = 0; }); hold("t-hb", () => { if (car === player) { touch.jp = true; GAME.jump(); } else { touch.hb = true; touch.cook = Math.abs(car.speedF || 0) < 3; } }, () => { touch.hb = touch.jp = touch.cook = false; }); hold("t-door", () => GAME.useDoor()); hold("t-in", () => { if (tray()) GAME.blink(1); else touch.z = 1; }, () => { touch.z = 0; }); hold("t-out", () => { if (tray()) GAME.blink(-1); else touch.z = -1; }, () => { touch.z = 0; }); hold("t-map", () => HUD.openMap(true)); hold("t-pause", () => pause(true));
    hold("t-fire", () => { if (car === player) touch.punch = true; else touch.fire = true; }, () => { touch.punch = touch.fire = false; });
    // "more" turns the little buttons into the ones you don't need much, so they don't take up any room. on a pet it's how you talk to it
    hold("t-more", () => { if (car === player) return key("KeyH"); touch.tray = !touch.tray; labels(); });
    // tapping and holding do different things: view looks behind you while it's held, the ammo puts your gun away
    const both = (n, tap, on, off) => { const b = $(n); let t = 0, held = false; b.addEventListener("pointerdown", e => { e.preventDefault(); if (!playing()) return; try { b.setPointerCapture(e.pointerId); } catch (x) {} b.classList.add("on"); held = false; clearTimeout(t); t = setTimeout(() => { t = 0; held = true; if (playing()) on(); }, 300); }); for (const k of ["pointerup", "pointercancel"]) b.addEventListener(k, () => { b.classList.remove("on"); if (t && k === "pointerup" && playing()) tap(); clearTimeout(t); t = 0; if (held) { held = false; off && off(); } }); };
    both("t-cam", () => { if (tray()) key("KeyH"); else nextCam(); }, () => { if (tray()) key("KeyH"); else touch.behind = true; }, () => { touch.behind = false; }); both("t-radio", () => { if (tray()) GAME.lights(); else if (car !== player) SFX.nextStation(); else CREW.swap(); }, () => { if (tray()) GAME.roof(); else if (car !== player) SFX.nextStation(); else CREW.swap(); }); both("gun", () => GAME.cycleGun(), () => GAME.holster()); addEventListener("contextmenu", e => e.preventDefault());
  }
  const key = c => { for (const f of press) f(c, { code: c }); }, tray = () => touch.tray && car !== player;
  function labels() { const on = tray(); $("t-in").textContent = on ? "\u25b8" : "+"; $("t-out").textContent = on ? "\u25c2" : "\u2212"; $("t-in").setAttribute("aria-label", on ? "right blinker" : "zoom in"); $("t-out").setAttribute("aria-label", on ? "left blinker" : "zoom out"); $("t-cam").textContent = on ? "horn" : "view"; $("t-radio").textContent = on ? "lights" : "radio"; $("t-more").textContent = car === player ? "talk" : on ? "back" : "more"; }
  // thumbs are sloppy, so touch steering gets its own softer feel. the pad and the keys never come through here
  const ease = (x, DT, r = 5) => touch.wx = (touch.wx || 0) + clamp(x - (touch.wx || 0), -DT * r, DT * r), rough = () => touch.hb || touch.b || touch.out > 0 || car.drift > 0 || car.rub > 0;      // sliding, stopping or shoving somebody: no softening
  // staying on the road used to mean staying on the loop, right past your exit. now, when you're beside an exit's lane, a little push to the right is enough: it takes you over, down the middle of whatever's
  // open, and off. push left and it lets go. it wants a real push if the directions say stay on. right is how hard you're pushing that way
  function takeExit(right, v) {
    const q = HUD.exit, r = touch.taking; if (r && (right < -0.2 || v < 7 || touch.hb || rampAt(r).u > r.aux[1] + 90 || rampAt(r).d > 19)) touch.taking = null; if (!touch.taking && q && q.e.r.aux && q.d < -15 && q.left > 10 && right > (q.pass ? 0.45 : 0.1) && v > 9) touch.taking = q.e.r;
  }
  // how far down a ramp you are, and how far off the middle of it
  function rampAt(r) { let b = { d: 1e9, u: 0 }, s = 0; for (let i = 0; i + 3 < r.p.length; i += 2) { const [x, y, X, Y] = r.p.slice(i, i + 4), l = Math.hypot(X - x, Y - y), d = Math.sqrt(segDist2(car.x, car.y, x, y, X, Y)); if (d < b.d) b = { d, u: s + l * segT(car.x, car.y, x, y, X, Y) }; s += l; } return b; }
  function exitAim(v) {
    const r = touch.taking; if (!r) return null; let d = rampAt(r).u + Math.max(20, v * 0.8); for (let i = 0; i + 3 < r.p.length; i += 2) { const [x, y, X, Y] = r.p.slice(i, i + 4), l = Math.hypot(X - x, Y - y) || 1; if (d > l && i + 5 < r.p.length) { d -= l; continue; } const a = lerp(x, X, d / l), b = lerp(y, Y, d / l), o = WORKS.open(r, 1, a, b, -1.2), A = a - (Y - y) / l * o, B = b + (X - x) / l * o; return car.a + angDiff(Math.atan2(A - car.x, car.y - B), car.a); } return null;
  }
  // nearly pointed down the road means "stay on the road". the aim bends that way, looking ahead so curves work, and back in when you're about to run off the edge. point well off it and you're turning, no help
  function roadAim(a, v, all = 0.62) {
    const out = exitAim(v); if (out !== null) return out;
    if (v < 7 || !car.road) return a; const h = groundAt(car.x, car.y, car.z).seg, t = Math.min(40, v * 0.7), g = groundAt(car.x + Math.sin(car.a) * t, car.y - Math.cos(car.a) * t, car.z).seg || h; if (!h || !g) return a;
    const line = s => { const r = Math.atan2(s.bx - s.ax, s.ay - s.by); return Math.abs(angDiff(car.a, r)) > Math.PI / 2 ? r + Math.PI : r; }, at = line(g), d = angDiff(a, at), here = line(h);
    const off = (car.x - h.ax) * Math.cos(here) + (car.y - h.ay) * Math.sin(here), edge = Math.max(1, h.r.w / 2 - 2.2), over = clamp(Math.abs(off) - edge, 0, 4) * Math.sign(off);      // how far right of the middle you are, and how far past the edge line
    // freeway road work up ahead: the lanes that are still open count as the road. it eases you over in time
    const o = h.r.o && Math.abs(angDiff(here, Math.atan2(h.bx - h.ax, h.ay - h.by))) < 1 ? off - WORKS.open(h.r, 1, car.x, car.y, off, v * 2.5 + 25) : 0, shut = clamp(o, -4, 4) * Math.min(0.06, 2.5 / v);
    return a - (d * all + over * 0.12 + shut) * clamp((v - 7) / 9, 0, 1) * clamp((lerp(0.75, 1, clamp((v - 16) / 14, 0, 1)) - Math.abs(d)) / 0.3, 0, 1);
  }
  // the stick as a steering wheel. that's how it works behind the car and in it, where the camera turns with the car: a thumb held off center there is a turn that never ends, so it can't aim the car like it does from up top
  // the middle of the stick does very little, all the way over is a normal corner and not a spin, and it takes half a second to get there. near the middle the car keeps itself on the road
  function wheel(x, v, fast, DT) {
    if (touch.hb || car.drift > 0) { touch.wx = clamp(x * 1.3, -1, 1); return touch.wx; }
    takeExit(x, v); if (touch.taking) { const w = clamp(angDiff(exitAim(v), car.a) * 5, -0.8, 0.8); return ease(Math.sign(w) * Math.abs(w) ** 0.57, DT, 6); }      // tick() in game.js squashes small turns, this undoes it
    const n = Math.abs(x), want = v < 7 ? 0 : clamp(angDiff(roadAim(car.a, v, 1), car.a) * lerp(1.2, 4, fast), -lerp(0.5, 1, fast), lerp(0.5, 1, fast)), help = want * (want * x > 0 ? lerp(clamp(1 - n / 0.5, 0, 1), 1, fast) : clamp(1 - n / 0.5, 0, 1));      // steering with the curve at speed keeps the help, steering against it lets go
    const crawl = clamp((7 - Math.abs(v)) / 5, 0, 1);      // barely rolling you get the whole wheel, or you can't make a tight turn or back out of anything. jammed all the way over gets a little extra at city speed, for corners sharper than square
    return ease(clamp(Math.sign(x) * n ** lerp(1.6, 1.3, fast) * lerp(lerp(0.42 + 0.2 * clamp((n - 0.8) / 0.18, 0, 1), 1, crawl), 1, fast) + help, -1, 1), DT, n < 0.15 ? 5 : lerp(lerp(1.6, 3, crawl), 4, fast));
  }
  function touchDrive(DT) {                                // turns the thumb into wheel and pedals, every frame
    const foot = car === player, pt = SAVE.touch === "point", x = touch.sx || 0, y = touch.sy || 0; touch.x = x; touch.y = foot ? y : 0; touch.gas = 0;
    const hits = SAVE.crime || BRAWL.near || LUMBER.on, now = foot + SAVE.touch + hits + DIGGER.on; if (touch.was !== now) { touch.was = now; touch.g = touch.b = 0; touch.fire = touch.punch = touch.behind = touch.hb = false; touch.z = 0; labels(); $("t-gas").textContent = foot ? "hit" : "gas"; $("t-gas").hidden = foot ? !hits : pt; $("t-brake").hidden = foot; $("t-hb").textContent = foot ? "jump" : DIGGER.on ? "swing" : "slide"; $("t-door").textContent = foot ? "get in" : "get out"; }
    { const f = SAVE.crime && !S.mount && !S.carry && S.gun !== "fist", b = $("t-fire"), m = foot && !S.mount; if (b.hidden === f) { b.hidden = !f; touch.punch = false; if (!foot) touch.fire = false; } if (f) b.textContent = foot ? "hit" : "shoot"; if ($("t-more").hidden !== m) $("t-more").hidden = m; }      // shooting from the car, or punching with a gun out
    { const g = foot && (LUMBER.on || S.gun !== "fist" && !S.carry); if (foot && touch.armed !== g) $("t-gas").textContent = (touch.armed = g) ? "shoot" : "hit"; if (!foot) touch.armed = null; } if (foot) { touch.taking = null; return; } const v = car.speedF || 0, fast = clamp((v - 12) / 18, 0, 1); if (!pt) { touch.gas = touch.b ? -1 : touch.hb && touch.cook ? 1 : touch.g || 0; touch.x = wheel(x, v, fast, DT); return; } const m = Math.hypot(x, y), chase = env.camMode >= 2, soft = !rough(); touch.x = 0; if (!chase && !m || touch.b) touch.taking = touch.b ? touch.taking : null; else if (!chase && car.road) { const g = groundAt(car.x, car.y, car.z).seg; takeExit(g && g.r.c <= 5 ? angDiff(Math.atan2(x, -y), Math.atan2(g.bx - g.ax, g.ay - g.by)) : -1, v); }
    if (chase) {                                           // up is gas, down is brake and then reverse, sideways steers. a corner slows you some, it doesn't slam the brakes
      touch.back = y > 0.3 && y > Math.abs(x) * 0.8; const want = 7 + 60 * m * m * clamp(-y / (m || 1) * 1.3, 0, 1);
      touch.gas = !m ? 0 : touch.back ? -m : v > want + 1.5 ? -clamp((v - want - 1.5) * 0.03, 0, 0.3) : clamp((want - v) * 0.3, 0, 1) * Math.min(1, m * 1.15); touch.x = wheel(x, v, fast, DT);
    } else if (m > 0) { const to = Math.atan2(x, -y), da = angDiff(soft ? roadAim(to, v) : to, car.a), ad = Math.abs(da); touch.back = touch.back ? ad > 1.7 : ad > 2.35 && v < 4;
      if (touch.back) { touch.gas = -m; touch.x = clamp(-angDiff(to + Math.PI, car.a) * 2, -1, 1); } else { touch.x = soft ? clamp(da * lerp(1.5, 3.4, fast), -lerp(0.7, 1, fast), lerp(0.7, 1, fast)) : clamp(da * 2.4, -1, 1); const want = ad > 2.35 ? 0 : 7 + 60 * m * m * Math.max(0, 1 - ad * 1.1); touch.gas = v > want + 1.5 ? -clamp((v - want - 1.5) * 0.12, 0, 1) : (m > 0.92 ? 1 : clamp((want - v) * 0.3, 0, 1)) * Math.min(1, m * 1.15); } } else touch.back = false;
    if (chase) { } else if (soft) touch.x = ease(touch.x, DT); else touch.wx = touch.x;
    // nosed into a wall: back out on its own, wheel turned the other way, then carry on
    if (touch.out > 0) { touch.out -= DT; touch.gas = -0.8; touch.x = -Math.sign(touch.x || 1); } else if (m > 0.4 && !touch.back && touch.gas > 0.3 && Math.abs(v) < 0.7) { if ((touch.stuck += DT) > 0.9) { touch.stuck = 0; touch.out = 1.1; } } else touch.stuck = 0; if (!m) touch.out = 0; if (touch.hb) touch.stuck = 0;      // holding slide on the gas is a burnout, not a wall
    if (touch.taking && v > 45) touch.gas = Math.min(touch.gas, 0);      // coast down to 100 or so for the ramp
    if (touch.hb && m > 0.3 && !touch.back) touch.gas = m;                       // sliding: the car's sideways, so don't let it lift off the gas to straighten up
    if (touch.hb && touch.cook && !touch.b) { touch.gas = 1; touch.out = 0; touch.back = false; touch.x = x; }      // slide from a dead stop is a burnout, and you've only got so many thumbs
    if (touch.b) { touch.gas = -1; touch.out = 0; }
  }

  function broke(e) {
    console.error(e); const m = e && e.message || String(e);
    LOAD.fail(/WebGL/i.test(m) ? "the browser won't let the game use the graphics card. it does that after the card crashes. close every browser window and open it again. if that doesn't fix it, restart the computer." : /didn't get here/.test(m) ? m : "couldn't start: " + m);
  }
  // the card can quit in the middle of a drive (a driver crash, a laptop going to sleep). a reload brings it back, and you're put where you were
  function quit() { FIT.lost(); if (LOAD.over || STRESS.on) return; if (S.state === "play") pause(true); UPDATE.keep(); LOAD.fail("the graphics card quit on us. your money's saved and so is your spot. if this keeps coming back, close every browser window and open it again.", "keep going"); }
  async function boot() {
    const bar = $("bar"), say = (t, k) => { LOAD.say(t); bar.style.width = k * 100 + "%"; }, breathe = () => new Promise(r => setTimeout(r, 16));
    try {
      if (LOAD.over) return;
      const fonts = document.fonts ? Promise.race([Promise.all([document.fonts.load('800 40px "Barlow Condensed"'), document.fonts.load('600 20px "Barlow Condensed"')]), new Promise(r => setTimeout(r, 2500))]).catch(() => {}) : 0;
      const truck = n => say("pulling 2,500 buildings off the truck", Math.min(0.2, n / 0.86e6 * 0.2)), map = await (await LOAD.get("map.json", truck)).json();
      const mb = setInterval(() => { if (LOAD.got !== was) say(`pulling everybody else off the truck. ${(LOAD.got / 1e6).toFixed(1)} mb so far`, 0.2 + 0.45 * (1 - Math.exp(-(was = LOAD.got) / 6e6))); }, 250); let was = LOAD.got;
      SHOP.start(Object.keys(VEH).filter(t => !VEH[t].late && !VEH[t].tow).sort((a, b) => (b === "ratrod") - (a === "ratrod")), [...YARD.KINDS, ...COLOSSUS.FAR]);      // the rat rod's what you wake up next to
      await fonts; await Promise.all([NEAR.load(), PHOTO.load(), TEX.scans(), PLANTS.load(), FOLK.load(), COCKPIT.load()]).finally(() => clearInterval(mb)); say("pouring concrete", 0.66); await breathe(); await TOWNS.load(map); SPOTS.build(map); TRAINS.build(map); prepare(map); say("planting pines", 0.78); await breathe(); R3.init(); R3.renderer.domElement.addEventListener("webglcontextlost", quit); if (PICK.soon) await FOLK.add(PICK.soon); say("starting the refinery", 0.9); await breathe(); for (const f of hooks.ready) f(); HUD.init(); await TOWNS.first([...(hasStart ? [START] : []), ...(UPDATE.spot ? [UPDATE.spot] : [])]);
      const st = snapToRoad(77, 244), spot = GAME.curb({ x: 77, y: 262 }, -1.1); Object.assign(player, { x: spot.x + Math.cos(st.a) * 2.6, y: spot.y + Math.sin(st.a) * 2.6, a: st.a }); if (buildingAt(player.x, player.y)) { player.x = st.x; player.y = st.y; } if (TOWNS.start) { const q = TOWNS.start, c = Math.cos(q.a), s = Math.sin(q.a); home = [q.x, q.y]; Object.assign(spot, q); Object.assign(st, q); Object.assign(player, { x: q.x + c * 2.6, y: q.y + s * 2.6, a: q.a }); }
      if (TOWNS.note) { $("preview").textContent = $("tnote").textContent = TOWNS.note; show("preview", true); show("tnote", true); }
      S.lastSafe = [st.x, st.y, 0]; cars.push(makeVehicle("ratrod", spot.x, spot.y, spot.a, { lock: 0, keep: 1 }));
      camX = player.x; camY = player.y; env.camMode = 0; zoomMul = SAVE.zoom || 1; wire(); setQual(SAVE.quality); setFps(SAVE.fps); setCrime(SAVE.crime); setCam(PICK.fresh() && !SAVE.view && !FIT.tiny ? 2 : VIEWS.includes(SAVE.view) ? SAVE.view : 0); WORLD.stream(...home, 420, 4000); NPC.warm();
      // the first picture is where the graphics card puts all its programs together. windows can take a while at it and the page is frozen till it's done, so say so first
      say("warming up the graphics card. the first time can take a minute", 1); await new Promise(r => setTimeout(r, 60)); await R3.warmUp(20000); LOAD.done(); S.state = "title"; show("load", false); show("title", true); setTimeout(() => { UPDATE.look(); for (const f of ["salon.js", "cats.js", "hop.js", "cows.js", "bees.js", "oils.js", "goth.js", "rescue.js", "parking.js", "border.js", "loiter.js", "drops.js", "picker.js", "namer.js", "holidays.js", "showtalk.js", "ex.js", "rage.js", "linemen.js", "flop.js", "sinkhole.js", "fireworks.js", "posted.js", "grandmas.js", "callouts.js", "trailers.js", "boudin.js", "pizza.js", "spoken.js", "plug.js", "lumberwar.js", "gripes.js", "swat.js", "burst.js"]) { const e = document.createElement("script"); e.src = f; document.head.append(e); } }, 0); requestAnimationFrame(t => { last = t; try { frame(t); } catch (e) { broke(e); } });
    } catch (e) { broke(e); }
  }
  addEventListener("DOMContentLoaded", boot);
  // what the sky's doing, so friends in the same room get the same day
  function sky(q, slow) { if (!q) return { hour: leap ? leap.to : env.hour, storm: (real() ? real()[1] > 0.3 : storm) ? 1 : 0, left: weatherT, real: real() }; const off = Math.abs(angDiff(q.hour / 24 * TAU, (leap ? leap.to : env.hour) / 24 * TAU)); if (off > 0.08 && slow) leapTo(q.hour); else if (off > 0.02 && !(slow && leap)) env.hour = q.hour; if (NET.room) theirs = { sky: q.real || null, till: performance.now() + 45000 }; if (q.real) return; storm = q.storm; weatherT = q.left; }
  return { sky, later, warp, face: faceCam, jump, busy, setCrime, setCam, setLevel, pose, get pace() { return pace().fps; }, get soft() { return soft; }, get few() { return few; }, watch: watchPace, setQual, pause, play, get level() { return qLevel; } };
})();
