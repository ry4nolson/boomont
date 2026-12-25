// the ones there's only one of. ryan's friends around town, and maloo and moon, who follow you on foot and let you ride.
// crew/list.json says who's in and where they stand. a name that isn't in there never gets loaded. models come from tools/crew/
"use strict";
const CREW = (() => {
  const S = GAME.S, folks = [], pets = env.pets = []; let near_ = null, t = 0, uiT = 0, all = false, list = [];
  const fwd = a => [Math.sin(a), -Math.cos(a)], dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // back: how high the back is, seat: how far forward you sit, both in the model's own size. s: walking around size, big: riding size. leg: hip to paw
  const KIND = {
    maloo: { s: 0.6, big: 1.5, back: 0.95, seat: 0.12, leg: 0.68, wide: 0.17, swing: 0.42, say: p => SFX.bark(p) },
    moon: { s: 0.44, big: 1.65, back: 0.8, seat: 0.2, leg: 0.48, wide: 0.19, swing: 0.36, say: p => SFX.meow(p) },
  };
  // the models are 3 or 4 mb, so they load once the game's already up
  hooks.ready.push(async () => {
    let l; try { l = await (await FOLK.get("crew/list.json")).json(); } catch (e) { all = true; return PICK.ui(); } list = l.people || [];
    const person = async f => { if (!await FOLK.add(f.name)) return; const q = spot(f); folks.push(Object.assign({ n: f.name, say: f.say, near: 0, back: 0, p: null }, q)); ui(); PICK.ui(); }, me = (l.people || []).find(f => f.name === PICK.soon); if (me) await person(me);      // you first, so you're already standing there when it asks who you are
    for (const n of l.pets || []) if (KIND[n] && await FOLK.add(n)) { const k = KIND[n]; pets.push({ n, k, x: 0, y: 0, z: 0, a: 0, v: 0, ph: Math.random() * 6, big: 0, hidden: 1, rot: new Float32Array(72), wag: 0, side: pets.length ? 1 : -1, seed: Math.random() * 9 }); }
    for (const f of l.people || []) if (f !== me) await person(f);
    all = true; ui(); PICK.ui();
  });
  // on the sidewalk out front, looking at the street
  function spot(f) { if (f.at === "chair") return { ...PURSE.CHAIR, z: groundAt(PURSE.CHAIR.x, PURSE.CHAIR.y, 0).z, sit: 1 }; const p = SPOTS.AT[f.at] ? { x: SPOTS.AT[f.at][0], y: SPOTS.AT[f.at][1] } : { x: f.at[0], y: f.at[1] }; for (const o of [1.6, 1.1, 2.4]) { const q = GAME.curb(p, o); if (!buildingAt(q.x, q.y)) { const r = snapToRoad(q.x, q.y, 60, 6); return { x: q.x, y: q.y, z: q.z || 0, a: Math.atan2(r.x - q.x, -(r.y - q.y)) }; } } return Object.assign({ z: 0, a: 0 }, p); }
  function stepFolks(dt) {
    for (const f of folks) {
      const d = dist(f, car), me = SAVE.me === f.n || NET.is(f.n); let p = f.p; if (p && !people.includes(p)) p = f.p = null;
      if (p && (me || d > 170 || p.down && p.downT > 25 && !NPC.inView(p.x, p.y, 4))) { people.splice(people.indexOf(p), 1); f.p = null; f.near = 0; continue; }
      if (!p) { if (!me && d < 150 && (d > 60 || !f.back || !NPC.inView(f.x, f.y, 3))) { f.back = 1; p = f.p = makePerson(f.x, f.y, { z: f.z, a: f.a, who: f.n, tall: 1, wide: 1, crew: 1, hp: 60 }); people.push(p); } continue; }
      if (p.down) { p.downT = (p.downT || 0) + dt; continue; } const close = d < (car === player ? 7 : 11) && Math.hypot(car.vx, car.vy) < 9, sit = f.sit && PURSE.chair(), look = close && !sit ? Math.atan2(car.x - p.x, -(car.y - p.y)) : f.a; p.a += angDiff(look, p.a) * Math.min(1, dt * 4); p.amp = 0; p.chat = close && !sit; p.bend = sit ? PURSE.lounge : null; if (sit) { p.x = f.x; p.y = f.y; p.eye = close ? clamp(angDiff(Math.atan2(car.x - p.x, -(car.y - p.y)), p.a), -1.1, 1.1) : 0; }
      if (close && !f.near) HUD.toast("that's " + f.n, 2.2); f.near = close || (f.near && d < 25);
    }
  }

  // ---------------------------------------------------------------- maloo and moon
  const beside = (p, o = player) => { const [x, y] = fwd(o.a); return [o.x - x * 1.1 - y * p.side * 1.2, o.y - y * 1.1 + x * p.side * 1.2]; };
  function put(p) { const [x, y] = beside(p), ok = !buildingAt(x, y); p.x = ok ? x : player.x; p.y = ok ? y : player.y; p.z = player.z; p.a = player.a; p.v = 0; p.stuck = 0; }
  function follow(p, dt) {
    const [tx, ty] = beside(p), dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), pv = Math.hypot(player.vx, player.vy); if (d > 28 || p.stuck > 2.5) return put(p);
    p.go = p.go ? d > 0.35 : d > (pv > 0.5 ? 0.6 : 1.6); let want = p.go ? Math.min(S.mount ? 24 : 9, d * 2.2 + pv * 0.7) : 0; p.v += clamp(want - p.v, -dt * 26, dt * 22); if (p.v < 0.05) { p.v = 0; if (!p.go && pv < 0.5) p.a += angDiff(player.a + p.side * 0.4, p.a) * Math.min(1, dt * 1.2); return; }
    p.a += angDiff(Math.atan2(dx, -dy), p.a) * Math.min(1, dt * 9); const s = Math.min(p.v * dt, d), ux = dx / (d || 1) * s, uy = dy / (d || 1) * s; let moved = 1;
    if (!buildingAt(p.x + ux, p.y + uy)) { p.x += ux; p.y += uy; } else if (!buildingAt(p.x + ux, p.y)) p.x += ux; else if (!buildingAt(p.x, p.y + uy)) p.y += uy; else moved = 0; BUMP.around(p, tx, ty, p.v, dt); p.stuck = moved && d < 12 ? 0 : (p.stuck || 0) + dt;
  }
  function stepPets(dt) {
    const foot = car === player && !player.hidden; if (S.mount && (!foot || S.dead || S.busted || S.enter)) off(true);
    for (const p of pets) {
      if (p.away) { gait(p, dt); continue; }      // a friend's on this one
      if (!foot) { p.hidden = 1; continue; } if (p.hidden) { p.hidden = 0; put(p); }      // they ride along when you drive
      const on = S.mount === p; p.big += ((on ? 1 : 0) - p.big) * Math.min(1, dt * 7);
      if (on) { p.x = player.x; p.y = player.y; p.z = player.z; p.a = player.a; p.v = Math.hypot(player.vx, player.vy); player.perch = lerp(0, sit(p), clamp(p.big * 1.05, 0, 1)); player.seat = p.k.seat * size(p); } else { follow(p, dt); const g = groundAt(p.x, p.y, p.z); p.z += (g.z - p.z) * Math.min(1, dt * 12); }
      if ((p.upT = (p.upT || 0) - dt) < 0) { p.upT = 0.1; p.up = footing(p.x, p.y, p.z, 0.06); } gait(p, dt);
    }
    if (!S.mount) player.perch = player.seat = 0;
    else if (player.vx || player.vy) { const v = Math.hypot(player.vx, player.vy); if (v > 5) for (const q of NPC.near(player.x, player.y, 6)) if (q.walk && !q.down && !(q.flee > 0)) { const dx = q.x - player.x, dy = q.y - player.y, d = Math.hypot(dx, dy); if (d < 5 && dx * player.vx + dy * player.vy > 0) { const k = Math.sign(dx * -player.vy + dy * player.vx) || 1; q.flee = 0.8; q.fx = -player.vy / v * k; q.fy = player.vx / v * k; } } }
  }
  // the pet a friend's riding. net.js moves it, and calls this with nothing when they get off
  function lend(n) { const k = KIND[n], i = pets.findIndex(p => p.n === n); return k && i >= 0 ? { n, k, away: 1, x: 0, y: 0, z: 0, a: 0, v: 0, ph: 0, big: 1, up: 0.105, rot: new Float32Array(72), seed: Math.random() * 9, bob: 0 } : null; }
  const size = p => lerp(p.k.s, p.k.big, p.big * p.big * (3 - 2 * p.big)), sit = p => p.k.back * size(p) - FOLK.hips(player) + 0.05;
  // legs, back and tail, all from how fast they're going. bones: 0 body, 1 chest, 2 neck, 3 head, 4 to 6 tail, 7 up are legs, three each, front left, front right, back left, back right
  const TROT = [0, Math.PI, Math.PI, 0], RUN = [0, 0.7, 2.9, 3.6];
  function gait(p, dt) {
    const s = size(p), R = p.rot, now = U.uT.value + p.seed, fast = clamp((p.v / s - 6) / 5, 0, 1), go = clamp(p.v / s / 1.6, 0, 1), sw = p.k.swing * go * (0.75 + fast * 0.75), stride = 4 * p.k.leg * s * Math.sin(Math.max(0.2, sw)) * (1 + fast * 0.9); p.ph = (p.ph + p.v * dt / stride * TAU) % (TAU * 64);
    const set = (b, x, y = 0, z = 0) => { R[b * 3] = x; R[b * 3 + 1] = y; R[b * 3 + 2] = z; }, still = 1 - go, look = Math.sin(now * 0.43) * Math.sin(now * 0.9) * 0.5 * still, w = p.n === "maloo" ? Math.sin(now * (still > 0.5 ? 11 : 7)) * (0.32 + still * 0.12) : Math.sin(now * 1.4) * 0.22;
    p.bob = (Math.abs(Math.sin(p.ph)) * 0.035 * go + Math.max(0, Math.sin(p.ph - 0.6)) * 0.1 * fast) * s; const rock = Math.sin(p.ph) * 0.09 * fast;
    set(0, rock, 0, Math.sin(p.ph) * 0.02 * go); set(1, -rock * 1.5 + Math.sin(now * 2) * 0.006, look * 0.1); set(2, Math.sin(p.ph * 2) * 0.04 * go + fast * 0.22, look * 0.4); set(3, -fast * 0.2 - rock * 0.5, look * 0.8, look * 0.15);
    set(4, -0.25 * fast - 0.1 * go, w * 0.7); set(5, -0.2 * fast + Math.sin(now * 1.1) * 0.05, w * 0.6); set(6, 0, w * 0.6);
    for (let l = 0; l < 4; l++) { const a = p.ph + lerp(TROT[l], RUN[l], fast), up = Math.max(0, Math.cos(a)), b = 7 + l * 3, x = Math.sin(a) * -sw, front = l < 2; set(b, x - rock); set(b + 1, (front ? -0.35 : 0.75) * up * go * (0.8 + fast * 0.5)); set(b + 2, (front ? 1.35 : -0.85) * up * go * (0.8 + fast * 0.4)); }
  }
  // the closest one, if they're right there
  function pick_() { let b = null, bd = 4; for (const p of pets) if (!p.hidden && !p.away) { const d = dist(p, player); if (d < bd) { bd = d; b = p; } } return b; }
  function on(p = pick_()) {
    if (!p || S.dead || S.busted || S.enter || S.carry || car !== player) return false; S.mount = p; p.big = 0; player.x = p.x; player.y = p.y; player.a = p.a; player.vx = player.vy = 0; player.pose = 0; S.aimT = 0; p.k.say(p); near_ = null;
    SAVE.rode = (SAVE.rode || 0) + 1; save(); const o = pets.find(q => q !== p && !q.away); if (SAVE.rode < 4 && o) HUD.toast(`${p.n}. ${touch.on ? "tap swap" : pad.on ? "d-pad left" : "r"} for ${o.n}`, 3); else HUD.toast(p.n, 1.4); ui(); return true;
  }
  function off(quiet) { const p = S.mount; if (!p) return; S.mount = null; player.perch = player.seat = 0; if (!quiet) { const [fx, fy] = fwd(player.a), side = [1, -1].find(k => !buildingAt(player.x - fy * k * 1.3, player.y + fx * k * 1.3)); if (side) { player.x -= fy * side * 1.3; player.y += fx * side * 1.3; } } player.vx = player.vy = 0; ui(); }
  function swap() { const p = S.mount, o = pets.find(q => q !== p && !q.away); if (!p || !o) return; const x = player.x, y = player.y, vx = player.vx, vy = player.vy; S.mount = null; Object.assign(o, { x, y, z: player.z, a: player.a }); on(o); player.vx = vx; player.vy = vy; put(p); }
  const say = () => S.mount && S.mount.k.say(S.mount);
  // words on the buttons that already exist
  function ui() {
    if (touch.on && car === player) { $("t-door").textContent = S.mount ? "hop off" : near_ && !GAME.nearestCar() ? "ride" : "get in"; } $("t-radio").textContent = touch.tray && car !== player ? "lights" : S.mount && pets.length > 1 ? "swap" : "radio";
    $("o-me").textContent = PICK.name(SAVE.me);
  }
  hooks.step.push(dt => { stepPets(dt); if ((t -= dt) < 0) { t = 0.05; stepFolks(0.05); } if ((uiT -= dt) < 0) { uiT = 0.15; near_ = S.mount || car !== player ? null : pick_(); ui(); } });
  // only nags you about it the first few times
  return { on, off, ui, swap, say, size, sit, lend, get hint() { return near_ && !HOOPS.on && !S.carry && !BRAWL.foe && !BRAWL.out && (SAVE.rode || 0) < 3 && Math.hypot(player.vx, player.vy) < 1 ? `${touch.on ? "" : pad.on ? "y  " : "e  "}ride ${near_.n}` : ""; }, get folks() { return folks; }, get done() { return all; }, get list() { return list; }, pets };
})();
