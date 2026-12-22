// boot, the clock, the camera, weather, menus, and the loop that runs it all.
"use strict";
const MAIN = (() => {
  const S = GAME.S; let last = 0, titleT = 0, weatherT = 150, storm = 0, slowFrames = [], qLevel = 0, helpT = 0;
  const show = (id, on) => { $(id).hidden = !on; };

  // ---------------------------------------------------------------- camera
  function moveCamera(dt) {
    const sp = Math.hypot(car.vx, car.vy), foot = car === player, short = Math.min(innerWidth, innerHeight * 1.25), span = foot ? 44 : 74 + Math.min(58, sp * 1.75), target = short / span * zoomMul * (env.camMode === 1 ? 1.12 : 1);
    scale += (target - scale) * Math.min(1, dt * (foot ? 2.2 : 1.5)); let ax = 0, ay = 0; if (foot && mouse.down && env.camMode !== 2) { const [mx, my] = R3.ground(mouse.x, mouse.y, player.z); ax = clamp((mx - player.x) * 0.2, -6, 6); ay = clamp((my - player.y) * 0.2, -6, 6); }
    const lead = foot ? 0.3 : 0.62, k = Math.min(1, dt * 4.5); camX += (car.x + car.vx * lead + ax - camX) * k + car.vx * dt * (1 - k) * 0.9; camY += (car.y + car.vy * lead + ay - camY) * k + car.vy * dt * (1 - k) * 0.9;
    if (Math.hypot(camX - car.x, camY - car.y) > 90) { camX = car.x; camY = car.y; }
    if (env.camMode === 2) { if (foot) { const m = (mouse.x / innerWidth - 0.5) * 2; if (mouse.moved > 0 && Math.abs(m) > 0.22) camYaw += Math.sign(m) * (Math.abs(m) - 0.22) * 3.4 * dt; if (keys.left && !keys.right) camYaw -= 0.9 * dt; if (keys.right && !keys.left) camYaw += 0.9 * dt; camYaw += (pad.x + touch.x) * 1.4 * dt; } else { const back = car.speedF < -1.5 ? 0 : 1, want = car.a + clamp(car.av * 0.1, -0.2, 0.2); if (back) camYaw += angDiff(want, camYaw) * Math.min(1, dt * 4.2); } } else camYaw = car.a;
    shake *= Math.exp(-7 * dt); if (shake < 0.2) shake = 0;
  }
  function setCam(m) { env.camMode = m; SAVE.cam = m; camYaw = car.a; save(); HUD.toast(["straight down", "tilted", "behind you"][m], 1.4); $("o-cam").textContent = ["top down", "tilted", "chase"][m]; }

  // ---------------------------------------------------------------- weather and time
  function weather(dt) {
    if (!env.frozen) env.hour = (env.hour + dt * env.speed) % 24; if ((weatherT -= dt) < 0) { storm = !storm && Math.random() < 0.45 ? 1 : 0; weatherT = storm ? 90 + Math.random() * 90 : 150 + Math.random() * 200; }
    const w = env.forced === "storm" || storm ? 1 : 0, go = (k, to, r) => { env[k] = (env[k] || 0) + clamp(to - (env[k] || 0), -dt * r, dt * r); }; go("cloudy", w, 0.09); go("rain", env.cloudy > 0.7 && w ? 0.9 : 0, 0.12); go("wet", env.rain > 0.1 ? 1 : 0, env.rain > 0.1 ? 0.07 : 0.016); go("flood", env.floodTo || 0, 0.06); env.flash = Math.max(0, env.flash - dt * 4);
  }

  // drop resolution first, then shadows, if the frame rate can't hold. climbs back once if there's room
  const Q = [{ px: 1, shadow: 2048, bloom: true }, { px: 0.8, shadow: 2048, bloom: true }, { px: 0.65, shadow: 1024, bloom: true }, { px: 0.5, shadow: 1024, bloom: true }, { px: 0.5, shadow: 512, bloom: false }];
  function setLevel(n) { qLevel = n; R3.setQuality(Q[n]); NPC.density = n > 3 ? 0.6 : 1; }
  function autoQuality(ms) { if (SAVE.quality !== "auto" || S.state !== "play" || document.hidden) return; slowFrames.push(ms); if (slowFrames.length < 110) return; const a = slowFrames.sort((x, y) => x - y)[70]; slowFrames = []; if (a > 21 && qLevel < Q.length - 1) setLevel(qLevel + 1); }
  function setQual(v) { SAVE.quality = v; save(); $("o-qual").textContent = v; setLevel({ auto: 0, high: 0, medium: 2, low: 4 }[v]); }

  // ---------------------------------------------------------------- the loop
  function frame(t) {
    requestAnimationFrame(frame); const raw = (t - last) / 1000 || 0.016; last = t; const dt = Math.min(0.05, raw); if (raw < 0.25) autoQuality(raw * 1000); pollPad(); mouse.moved = Math.max(0, mouse.moved - dt);
    if (S.state === "title") { titleT += dt; const a = titleT * 0.045 + 2.3, r = 235; env.cine = { pos: [60 + Math.cos(a) * r, 46 + Math.sin(titleT * 0.13) * 9, 190 + Math.sin(a) * r], look: [40, 24, 170] }; camX = 60; camY = 190; scale = 4; NPC.step(dt); R3.frame(dt, { x: 60, y: 190, z: 0, vx: 0, vy: 0, len: 4 }); return; }
    if (S.state === "pause" || HUD.mapOpen) { if (S.state === "pause") return; SFX.update(dt); return; }
    const g = dt * S.slow; for (let i = 0; i < 2; i++) GAME.tick(g / 2); weather(g); moveCamera(dt); if (helpT > 0 && (helpT -= dt) <= 0) $("help").classList.add("gone");
    R3.frame(g, car); HUD.update(dt); SFX.update(dt);
  }

  // ---------------------------------------------------------------- menus
  function play() { if (S.state !== "title") return; SFX.start(); S.state = "play"; env.cine = null; HUD.fade(); show("title", false); show("hud", true); document.body.classList.add("playing"); camX = player.x; camY = player.y; scale = Math.min(innerWidth, innerHeight) / 60; NPC.warm(); helpT = 26; setTimeout(() => HUD.toast(SAVE.cash || Object.keys(SAVE.done).length ? "back at it" : "nice car. whose is it?", 3.5), 900); $("gl").focus && document.activeElement && document.activeElement.blur(); }
  function pause(p) { if (S.state !== "play" && S.state !== "pause") return; S.state = p ? "pause" : "play"; show("pause", p); SFX.pause(p); if (p) $("done").textContent = `${Object.keys(SAVE.done).length} of ${MISSIONS.list.length} missions`; }
  function warp(x, y) { const q = snapToRoad(x, y); Object.assign(car, { x: q.x, y: q.y, z: q.z, a: q.a, vx: 0, vy: 0, av: 0 }); player.x = q.x; player.y = q.y; player.z = q.z; camX = q.x; camY = q.y; HUD.fade(); NPC.warm(); HUD.dirty(); }
  press.push((c, e) => {
    if (S.state === "title") { if (!/^(Meta|Alt|Tab)/.test(c)) play(); return; } if (S.state === "pause") { if (c === "Escape" || c === "KeyP") pause(false); return; } if (S.state !== "play") return;
    if (c === "KeyM" || (c === "Escape" && HUD.mapOpen)) return HUD.openMap(!HUD.mapOpen); if (HUD.mapOpen) return; if (c === "Escape" || c === "KeyP") return pause(true); if (c === "KeyE" || c === "KeyF" || c === "Enter") return GAME.useDoor(); if (c === "KeyV") return setCam((env.camMode + 1) % 3); if (c === "KeyR" && car !== player) return SFX.nextStation(); if (c === "KeyQ") return GAME.cycleGun(); if (c === "KeyH" && car !== player) { if (car.spec === VEH.cop || car.spec === VEH.swat) car.siren = car.siren ? 0 : 1; else { SFX.horn(car, 0.5); for (const p of NPC.near(car.x, car.y, 14)) if (p.walk && !p.down && Math.random() < 0.6) { p.flee = 1; p.fx = Math.sign(p.x - car.x) || 1; p.fy = Math.sign(p.y - car.y); } } return; }
    const n = /^Digit([1-4])$/.exec(c); if (n && !GAME.buy(n[1] - 1)) { const g = Object.keys(GUNS)[n[1] - 1]; if (S.guns[g]) { S.gun = g; SFX.tick(); } }
  });
  function wire() {
    const gl = $("gl"); gl.addEventListener("pointerdown", e => { if (e.pointerType === "mouse" && e.button === 0) { mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY; } }); addEventListener("pointerup", e => { if (e.pointerType === "mouse") mouse.down = false; }); addEventListener("pointermove", e => { if (e.pointerType === "mouse") { mouse.x = e.clientX; mouse.y = e.clientY; mouse.moved = 2.5; } });
    gl.addEventListener("wheel", e => { zoomMul = clamp(zoomMul * (e.deltaY > 0 ? 0.92 : 1.09), 0.45, 2.2); }, { passive: true }); $("title").addEventListener("pointerdown", play);
    $("b-resume").onclick = () => pause(false); $("b-unstuck").onclick = () => { pause(false); if (!S.stars) warp(car.x, car.y); else HUD.toast("lose the cops first"); }; $("b-quit").onclick = () => { pause(false); if (MISSIONS.cur) MISSIONS.fail("you walked away"); }; $("b-map").onclick = () => { pause(false); HUD.openMap(true); };
    $("o-cam").onclick = () => setCam((env.camMode + 1) % 3); $("o-qual").onclick = () => setQual({ auto: "high", high: "medium", medium: "low", low: "auto" }[SAVE.quality]); $("o-vol").value = SAVE.vol * 100; $("o-vol").oninput = e => SFX.setVol(e.target.value / 100); $("b-closemap").onclick = () => HUD.openMap(false);
    document.addEventListener("visibilitychange", () => { if (document.hidden && S.state === "play") pause(true); });
    if (matchMedia("(pointer: coarse)").matches) touchPad();
  }
  function touchPad() {
    document.body.classList.add("touch"); touch.on = true; const st = $("stick"), nub = $("nub"); let id = null, cx = 0, cy = 0;
    const move = e => { let x = (e.clientX - cx) / 46, y = (e.clientY - cy) / 46; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } touch.x = Math.abs(x) < 0.15 ? 0 : x; touch.y = Math.abs(y) < 0.15 ? 0 : y; nub.style.transform = `translate(${x * 40}px, ${y * 40}px)`; }, end = e => { if (e.pointerId === id) { id = null; touch.x = touch.y = 0; nub.style.transform = ""; } };
    st.addEventListener("pointerdown", e => { id = e.pointerId; st.setPointerCapture(id); const r = st.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; move(e); }); st.addEventListener("pointermove", e => { if (e.pointerId === id) move(e); }); st.addEventListener("pointerup", end); st.addEventListener("pointercancel", end);
    const hold = (n, on, off) => { const b = $(n); b.addEventListener("pointerdown", e => { e.preventDefault(); b.setPointerCapture(e.pointerId); on(); }); for (const k of ["pointerup", "pointercancel"]) b.addEventListener(k, () => off && off()); };
    hold("t-gas", () => { if (car === player) touch.fire = true; else touch.gas = 1; }, () => { touch.gas = 0; touch.fire = false; }); hold("t-brake", () => { touch.gas = -1; }, () => { touch.gas = 0; }); hold("t-hb", () => { touch.hb = true; }, () => { touch.hb = false; }); hold("t-door", () => GAME.useDoor()); hold("t-map", () => HUD.openMap(true)); hold("t-pause", () => pause(true));
    hooks.step.push(() => { const f = car === player; if (f !== touch.was) { touch.was = f; touch.gas = 0; touch.fire = touch.hb = false; $("t-gas").textContent = f ? "hit" : "gas"; $("t-brake").hidden = $("t-hb").hidden = f; $("t-door").textContent = f ? "get in" : "get out"; } });
  }

  async function boot() {
    const bar = $("bar"), say = (t, k) => { $("loadt").textContent = t; bar.style.width = k * 100 + "%"; }, breathe = () => new Promise(r => setTimeout(r, 16));
    try {
      if (typeof THREE === "undefined") throw new Error("the 3d library didn't load. check the connection and reload.");
      const fonts = document.fonts ? Promise.race([Promise.all([document.fonts.load('800 40px "Barlow Condensed"'), document.fonts.load('600 20px "Barlow Condensed"')]), new Promise(r => setTimeout(r, 2500))]).catch(() => {}) : 0;
      const res = await fetch("map.json"); if (!res.ok) throw new Error("map.json " + res.status); let got = 0; const parts = [], rd = res.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; say("pulling 15,000 buildings off the truck", Math.min(0.6, got / 4.4e6 * 0.6)); }
      const map = JSON.parse(await new Blob(parts).text()); await fonts; say("pouring concrete", 0.66); await breathe(); prepare(map); say("planting pines", 0.78); await breathe(); R3.init(); say("starting the refinery", 0.9); await breathe(); for (const f of hooks.ready) f(); HUD.init();
      const st = snapToRoad(77, 244), spot = GAME.curb({ x: 77, y: 262 }, -1.1); Object.assign(player, { x: spot.x + Math.cos(st.a) * 2.6, y: spot.y + Math.sin(st.a) * 2.6, a: st.a }); if (buildingAt(player.x, player.y)) { player.x = st.x; player.y = st.y; } S.lastSafe = [st.x, st.y, 0]; cars.push(makeVehicle("sports", spot.x, spot.y, spot.a, { color: 0xb3261e, lock: 0, keep: 1 }));
      camX = player.x; camY = player.y; env.camMode = SAVE.cam; wire(); setQual(SAVE.quality); $("o-cam").textContent = ["top down", "tilted", "chase"][env.camMode]; WORLD.stream(60, 190, 420, 4000); NPC.warm(); say("", 1); S.state = "title"; show("load", false); show("title", true); requestAnimationFrame(t => { last = t; frame(t); });
    } catch (e) { console.error(e); $("loadt").textContent = "couldn't start: " + e.message; }
  }
  addEventListener("DOMContentLoaded", boot);
  return { warp, setCam, setLevel, pause, play, get level() { return qLevel; } };
})();
