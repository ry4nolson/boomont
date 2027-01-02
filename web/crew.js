// the ones there's only one of. ryan's friends around town, and maloo and moon, who follow you on foot and let you ride.
// crew/list.json says who's in and where they stand. a name that isn't in there never gets loaded. models come from tools/crew/
"use strict";
const CREW = (() => {
  const S = GAME.S, folks = [], pets = env.pets = []; let near_ = null, t = 0, uiT = 0, all = false, list = [];
  const fwd = a => [Math.sin(a), -Math.cos(a)], dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // s: walking around size, big: riding size. the rest is in the model's own size. leg: hip to paw, reach: how far a step goes for that leg, toe: how far the toes are ahead of the ankle, front and back,
  // back: how high the back is where you sit, seat: how far forward that is, wide: how far out the ribs go, grip: where your hands go (one side, up, forward), tail: how far up it flies at a run
  const KIND = {
    maloo: { s: 0.6, big: 1.5, back: 0.975, seat: 0.1, leg: 0.68, reach: 1, toe: [0.1, 0.09], wide: 0.21, grip: [0.11, 0.42, 0.45], tail: 1, gas: 1, say: p => SFX.bark(p) },
    moon: { s: 0.44, big: 1.65, back: 0.81, seat: 0.2, leg: 0.48, reach: 1.2, toe: [0.06, 0.09], wide: 0.25, grip: [0.12, 0.3, 0.48], tail: 0.55, say: p => SFX.meow(p) },
  };
  // the models are 3 or 4 mb, so they load once the game's already up
  hooks.ready.push(async () => {
    let l; try { l = await (await FOLK.get("crew/list.json")).json(); } catch (e) { all = true; return PICK.ui(); } list = l.people || []; if (list.some(f => f.town && f.name === SAVE.me)) SAVE.me = "ryan";
    const person = async f => { if (!await FOLK.add(f.name)) return; const q = spot(f); folks.push(Object.assign({ n: f.name, say: f.say, at: f.at, town: f.town, near: 0, back: 0, p: null }, q)); ui(); PICK.ui(); }, me = (l.people || []).find(f => f.name === PICK.soon); if (me) await person(me);      // you first, so you're already standing there when it asks who you are
    while (S.state === "load") await new Promise(r => setTimeout(r, 50));      // on a slow one the rest used to start coming down while the loading screen was still up, and everybody waited on them
    for (const n of ["overall", "sunday"]) await FOLK.add(n);      // two of the crowd. they used to come with people.json, but everybody had to wait on them
    for (const n of l.pets || []) if (KIND[n] && await FOLK.add(n)) { const k = KIND[n]; pets.push({ n, k, x: 0, y: 0, z: 0, a: 0, v: 0, ph: Math.random() * 6, big: 0, hidden: 1, rot: new Float32Array(72), wag: 0, side: pets.length ? 1 : -1, seed: Math.random() * 9 }); }
    for (const f of l.people || []) if (f !== me) await person(f);
    for (const f of folks) if (f.n !== "ryan") FOLK.lend(f.n, "jeans", () => f.town && !DEMO.on && !env.cine ? f : S.state === "title" || PICK.on || DEMO.on || env.cine || SAVE.me === f.n || NET.is(f.n) ? 1 : f.at ? f : null);      // they're all here for the lineup. once you're driving, only the ones close by or somebody's playing as. ryan's got clothes that change, so he stays
    all = true; ui(); PICK.ui();
  });
  // on the sidewalk out front, looking at the street. no spot in list.json means they're only somebody you can be, they don't stand around town.
  // "town": 1 is the other way around. they're only ever in town, and nobody can be them, a friend on your link either
  function spot(f) { if (!f.at) return { x: 0, y: 0, z: 0, a: 0 }; if (f.at === "chair") return { ...PURSE.CHAIR, z: groundAt(PURSE.CHAIR.x, PURSE.CHAIR.y, 0).z, sit: 1 }; if (f.at === "shack") return { ...SHACK.POST }; const p = SPOTS.AT[f.at] ? { x: SPOTS.AT[f.at][0], y: SPOTS.AT[f.at][1] } : { x: f.at[0], y: f.at[1] }; for (const o of [1.6, 1.1, 2.4]) { const q = GAME.curb(p, o); if (!buildingAt(q.x, q.y)) { const r = snapToRoad(q.x, q.y, 60, 6); return { x: q.x, y: q.y, z: q.z || 0, a: Math.atan2(r.x - q.x, -(r.y - q.y)) }; } } return Object.assign({ z: 0, a: 0 }, p); }
  function stepFolks(dt) {
    for (const f of folks) {
      if (!f.at) continue; const d = dist(f, car), me = !f.town && (SAVE.me === f.n || NET.is(f.n)); let p = f.p; if (p && !people.includes(p)) p = f.p = null; if (me || d > 170) f.back = 0;      // you weren't here to see them leave, so they can already be there when you jump in close
      if (p && (me || d > 170 || p.down && p.downT > 25 && !NPC.inView(p.x, p.y, 4))) { people.splice(people.indexOf(p), 1); f.p = null; f.near = 0; continue; }
      if (!p) { if (!me && d < 150 && FOLK.has(f.n) && (d > 60 || !f.back || !NPC.inView(f.x, f.y, 3))) { f.back = 1; p = f.p = makePerson(f.x, f.y, { z: f.z, a: f.a, who: f.n, tall: 1, wide: 1, crew: 1, hp: 60 }); people.push(p); } continue; }
      if (p.down) { p.downT = (p.downT || 0) + dt; continue; } if (window.SWAT?.out(p)) continue; const close = d < (car === player ? 7 : 11) && Math.hypot(car.vx, car.vy) < 9, sit = f.sit && PURSE.chair(), look = close && !sit ? Math.atan2(car.x - p.x, -(car.y - p.y)) : f.a; p.a += angDiff(look, p.a) * Math.min(1, dt * 4); p.amp = 0; p.chat = close && !sit; p.bend = sit ? PURSE.lounge : null; if (sit) { p.x = f.x; p.y = f.y; p.eye = close ? clamp(angDiff(Math.atan2(car.x - p.x, -(car.y - p.y)), p.a), -1.1, 1.1) : 0; }
      if (close && !f.near && f.at !== "shack") HUD.chat("that's " + f.n, 2.2); f.near = close || (f.near && d < 25);      // the one at the shack says his own name, in front of everything he yells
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
  // the real maloo's known for it. his tail goes up, it comes out green, and anybody walking by finds somewhere else to be
  let told = 0;
  function fart(p) {
    const s = size(p), [fx, fy] = fwd(p.a), x = p.x - fx * 0.85 * s, y = p.y - fy * 0.85 * s, z = p.z + p.up + 0.75 * s; p.toot = 1; p.gas = rand(25, 75); SFX.fart(p);
    for (let i = 0; i < 9; i++) R3.puff({ x: x + rand(-0.1, 0.1) * s, y: y + rand(-0.1, 0.1) * s, z: z + rand(-0.05, 0.1) * s, vx: Math.sin(p.a) * p.v * 0.7 - fx * rand(0.4, 1.4) + rand(-0.3, 0.3), vy: -Math.cos(p.a) * p.v * 0.7 - fy * rand(0.4, 1.4) + rand(-0.3, 0.3), vz: rand(0.1, 0.5), life: rand(1, 2), size: rand(0.1, 0.2) * s, grow: 0.5 * s, r: 0.36, g: 0.5, b: 0.12, a: 0.34, drag: 1.6 });
    for (const q of NPC.near(x, y, 3 + 3 * s)) if (q.walk && !q.down && !(q.flee > 0)) { const dx = q.x - x, dy = q.y - y, d = Math.hypot(dx, dy) || 1; if (d < 2.5 + 3 * s) { q.flee = rand(1.2, 2.2); q.fx = dx / d; q.fy = dy / d; } }
    if (!told && !(MISSIONS.cur && MISSIONS.cur.steps[MISSIONS.cur.i]?.talk) && HUD.chat("that was maloo", 2.4)) told = 1;      // not over somebody talking
  }
  function stepPets(dt) {
    const foot = car === player && !player.hidden; if (S.mount && (!foot || S.dead || S.busted || S.enter)) off(true);
    for (const p of pets) {
      if (p.away) { gait(p, dt); continue; }      // a friend's on this one
      if (!foot) { p.hidden = 1; continue; } if (p.hidden) { p.hidden = 0; put(p); }      // they ride along when you drive
      const on = S.mount === p; p.big += ((on ? 1 : 0) - p.big) * Math.min(1, dt * 7);
      if (on) { p.x = player.x; p.y = player.y; p.z = player.z; p.a = player.a; p.v = Math.hypot(player.vx, player.vy); p.hop = player.hop || 0; } else { p.hop = 0; follow(p, dt); const g = groundAt(p.x, p.y, p.z); p.z += (g.z - p.z) * Math.min(1, dt * 12); }
      if ((p.upT = (p.upT || 0) - dt) < 0) { p.upT = 0.1; p.up = footing(p.x, p.y, p.z, 0.06); } if (p.k.gas && !DEMO.on && !STRESS.on) { p.toot = Math.max(0, (p.toot || 0) - dt * 0.9); if (on && p.hop > 0.05 && !p.was && Math.random() < 0.2 || (p.gas = (p.gas ?? rand(12, 40)) - dt) < 0) fart(p); p.was = p.hop > 0.05; } gait(p, dt); if (on) { player.perch = sit(p) * clamp(p.big * 1.05, 0, 1); player.seat = seat(p); }
    }
    if (!S.mount) player.perch = player.seat = 0;
    else if (player.vx || player.vy) { const v = Math.hypot(player.vx, player.vy); if (v > 5) for (const q of NPC.near(player.x, player.y, 6)) if (q.walk && !q.down && !(q.flee > 0)) { const dx = q.x - player.x, dy = q.y - player.y, d = Math.hypot(dx, dy); if (d < 5 && dx * player.vx + dy * player.vy > 0) { const k = Math.sign(dx * -player.vy + dy * player.vx) || 1; q.flee = 0.8; q.fx = -player.vy / v * k; q.fy = player.vx / v * k; } } }
  }
  // the pet a friend's riding. net.js moves it, and calls this with nothing when they get off
  function lend(n) { const k = KIND[n], i = pets.findIndex(p => p.n === n); return k && i >= 0 ? { n, k, away: 1, x: 0, y: 0, z: 0, a: 0, v: 0, ph: 0, big: 1, up: 0.105, rot: new Float32Array(72), seed: Math.random() * 9, bob: 0 } : null; }
  // spade doesn't get into the bars, the crowbar club or the tattoo shops. whoever's at the door says no and that's the end of it
  const no = () => SAVE.me === "spade";
  const size = p => lerp(p.k.s, p.k.big, p.big * p.big * (3 - 2 * p.big)), seat = p => (p.sad ? p.sad[1] : p.k.seat) * size(p), sit = p => (p.sad ? p.sad[0] : p.k.back) * size(p) - FOLK.hips(player) + 0.05;
  // legs, back and tail, all from how fast they're going. bones: 0 body, 1 chest, 2 neck, 3 head, 4 to 6 tail, 7 up are legs, three each, front left, front right, back left, back right.
  // a paw that's down stays put on the ground while the body goes over it, and the leg bends however it has to for that. c is how far through a step they are, 0 to 1,
  // and these say when each paw lands: one at a time walking, corners together at a trot, one, two together, one at a lope, back ones then front ones at a flat out run. the run is copied off a video of the real maloo:
  // the back paws land way up under the chest, the front ones fold up against it, the back rounds up like a cat's, then all of it stretches out
  const WALK = [0.25, 0.75, 0, 0.5], TROT = [0.5, 1, 0, 0.5], LOPE = [0.3, 0.62, 0, 0.28], RUN = [0.48, 0.6, 0, 0.12];
  const skel = p => p.P || (p.P = FOLK.data.people.find(q => q.name === p.n)), spin = (r, y, z) => { const c = Math.cos(r), s = Math.sin(r); return [c * y - s * z, s * y + c * z]; };
  // where a spot on the body, chest or neck ended up, seen from the side
  function spot_(p, b, y, z) { const { J, pet } = skel(p); for (; b >= 0; b = pet.par[b]) { const Y = J[b * 3 + 1], Z = J[b * 3 + 2], q = spin(p.rot[b * 3], y - Y, z - Z); y = Y + q[0]; z = Z + q[1]; } return [y, z]; }
  function gait(p, dt) {
    const s = size(p), R = p.rot, k = p.k, { J, pet } = skel(p), low = pet.low, now = U.uT.value + p.seed, u = p.v / s / k.leg, ramp = (a, b) => clamp((u - a) / (b - a), 0, 1), mid = (w, t, r, f) => lerp(lerp(w, t, trot), lerp(r, f, full), fast);
    const go = ramp(0, 1.5), trot = ramp(2, 3.5), fast = ramp(4.5, 7.5), full = ramp(6.5, 13), still = 1 - go, down = mid(0.62, 0.46, 0.33, 0.2), step = k.leg * k.reach * mid(0.32, 0.42, 0.6, 0.76) * go;
    if (go) p.ph = (p.ph + down * p.v / s / (2 * step) * dt * TAU) % (TAU * 64); const c = p.ph / TAU, wave = at => Math.cos((c - at) * TAU), set = (b, x, y = 0, z = 0) => { R[b * 3] = x; R[b * 3 + 1] = y; R[b * 3 + 2] = z; };
    // leaning into a turn, and off the ground in a jump
    if (dt > 0) { const w = clamp(angDiff(p.a, p.a0 ?? p.a) / dt, -5, 5); p.a0 = p.a; p.turn = (p.turn || 0) + (w - (p.turn || 0)) * Math.min(1, dt * 7); p.air = (p.air || 0) + ((p.hop > 0.05 ? 1 : 0) - (p.air || 0)) * Math.min(1, dt * 12); } const turn = p.turn || 0, air = p.air || 0; p.tilt = clamp(Math.atan(p.v * turn / 9.8) * 0.55, -0.35, 0.35);
    // the back folds up when the legs come together and stretches out when they reach
    const fold = (wave(0.94) + 0.15) * fast * (0.7 + full * 0.5) * (1 - air), nose = wave(lerp(0.68, 0.76, full)) * fast * 0.12 * (1 - air) - air * 0.12, b0 = nose - fold * 0.24, b1 = fold * 0.44 + Math.sin(now * 2) * 0.006 * still, tip = b0 + b1;
    const up = (-Math.cos((c - down / 2) * 2 * TAU) * 0.018 * go * (1 - fast) - (lerp(wave(0.38), Math.cos((c - 0.16) * 2 * TAU), 0.3 + full * 0.5) * 0.032 + 0.05 + full * 0.045) * fast) * (1 - air) + b0 * 0.35; p.bob = up * s;
    const look = Math.sin(now * 0.43) * Math.sin(now * 0.9) * 0.5 * still, bend = clamp(-turn * 0.09, -0.2, 0.2) * go, wag = p.n === "maloo" ? Math.sin(now * (still > 0.5 ? 11 : 7)) * (0.32 + still * 0.12) * (1 - fast * 0.6) : Math.sin(now * 1.4) * 0.22;
    set(0, b0, 0, wave(0.1) * 0.03 * go * (1 - fast)); set(1, b1, look * 0.1 + bend, -wave(0.1) * 0.03 * go * (1 - fast)); set(2, fast * 0.2 - tip * 0.55 + Math.cos((c - 0.1) * 2 * TAU) * 0.03 * go * (1 - fast), look * 0.4 + bend); set(3, -fast * 0.2 - tip * 0.4, look * 0.8 + bend, look * 0.15);
    set(4, k.tail * (0.2 * go + 0.85 * fast) + Math.min(1, (p.toot || 0) * 2) * (1.1 - fast * 0.8) - b0 + wave(0.35) * 0.12 * fast, wag * 0.7 - bend); set(5, k.tail * 0.32 * fast + wave(0.5) * 0.2 * fast + Math.sin(now * 1.1) * 0.05, wag * 0.6 - bend); set(6, k.tail * 0.25 * fast + wave(0.65) * 0.26 * fast, wag * 0.6);
    for (let l = 0; l < 4; l++) {
      const b = 7 + l * 3, front = l < 2, lands = mid(WALK[l], TROT[l], LOPE[l], RUN[l]), t = ((c - lands) % 1 + 1) % 1, far = 1 + (front ? -0.08 : 0.1) * fast, dn = down * far, st = step * far, on = t < dn, q = on ? t / dn : (t - dn) / (1 - dn), up_ = on ? 0 : Math.sin(Math.PI * Math.pow(q, 0.85)); let z, y = 0, flex;
      if (on) { z = st * (1 - 2 * q); flex = lerp(-0.08, front ? 0.6 : 0.75, q * q); } else { const e = q * q * (3 - 2 * q), pull = 2 * st * Math.min(1.1, (1 - dn) / dn); z = lerp(-st, st, e) - pull * (q * (1 - q) * (1 - q) - q * q * (1 - q)); y = up_ * k.leg * mid(0.1, 0.16, 0.3, 0.42) * (front ? 1 : 0.75); flex = lerp(front ? 0.6 : 0.75, -0.08, e) + up_ * (front ? 1.5 : 0.3) * (0.5 + fast * 0.5); }
      y = lerp(y, k.leg * (front ? 0.34 : 0.12), air) * Math.max(go, air); z = lerp(z + (front ? 0.02 : 0.14) * fast, front ? 0.16 : -0.3, air); flex = lerp(flex * go, front ? 1.3 : 0.9, air);
      // from the toe back up: ankle, then the two bones above it bend to meet it
      const Y = i => J[(b + i) * 3 + 1], Z = i => J[(b + i) * 3 + 2], tz = Z(2) + k.toe[front ? 0 : 1], f = spin(flex, low - Y(2), tz - Z(2)), S = spot_(p, front ? 1 : 0, Y(0), Z(0)), L1 = Math.hypot(Y(1) - Y(0), Z(1) - Z(0)), L2 = Math.hypot(Y(2) - Y(1), Z(2) - Z(1));
      let wy = low - up + y - f[0] - S[0], wz = tz + z - f[1] - S[1]; const L = Math.hypot(wy, wz) || 1, d = clamp(L, Math.abs(L1 - L2) + 0.01, L1 + L2 - 1e-4); wy /= L; wz /= L; const m = (d * d + L1 * L1 - L2 * L2) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - m * m)) * (front ? 1 : -1), my = wy * m - wz * h, mz = wz * m + wy * h;
      const r1 = angDiff(Math.atan2(mz, my), Math.atan2(Z(1) - Z(0), Y(1) - Y(0))), r2 = angDiff(Math.atan2(wz * d - mz, wy * d - my), Math.atan2(Z(2) - Z(1), Y(2) - Y(1))); set(b, angDiff(r1, front ? tip : b0)); set(b + 1, angDiff(r2, r1)); set(b + 2, angDiff(flex, r2));
    }
    // where you sit and what you hang on to, wherever those are right now. people.js puts whoever's riding there
    const A = spot_(p, 0, low + k.back, k.seat), B = spot_(p, 1, low + k.back, k.seat), G = spot_(p, 2, k.grip[1], k.grip[2]); p.sad = [(A[0] + B[0]) / 2 - low, (A[1] + B[1]) / 2, b0 + b1 / 2]; p.hold = [k.grip[0], G[0] - low, G[1]];
  }
  // the closest one, if they're right there
  function pick_() { let b = null, bd = 4; for (const p of pets) if (!p.hidden && !p.away) { const d = dist(p, player); if (d < bd) { bd = d; b = p; } } return b; }
  // nothing on screen says you can do this. it's an easter egg, so don't put a prompt back
  function on(p = pick_()) {
    if (!p || S.dead || S.busted || S.enter || S.carry || car !== player) return false; S.mount = p; p.big = 0; player.x = p.x; player.y = p.y; player.a = p.a; player.vx = player.vy = 0; player.pose = 0; S.aimT = 0; p.k.say(p); near_ = null;
    SAVE.rode = (SAVE.rode || 0) + 1; save(); const o = pets.find(q => q !== p && !q.away); if (SAVE.rode < 4 && o) HUD.toast(`${p.n}. ${touch.on ? "tap swap" : pad.on ? "d-pad left" : "r"} for ${o.n}`, 3); else HUD.toast(p.n, 1.4); ui(); return true;
  }
  function off(quiet) { const p = S.mount; if (!p) return; S.mount = null; player.perch = player.seat = 0; if (!quiet) { const [fx, fy] = fwd(player.a), side = [1, -1].find(k => !buildingAt(player.x - fy * k * 1.3, player.y + fx * k * 1.3)); if (side) { player.x -= fy * side * 1.3; player.y += fx * side * 1.3; } } player.vx = player.vy = 0; ui(); }
  function swap() { const p = S.mount, o = pets.find(q => q !== p && !q.away); if (!p || !o) return; const x = player.x, y = player.y, vx = player.vx, vy = player.vy; S.mount = null; Object.assign(o, { x, y, z: player.z, a: player.a }); on(o); player.vx = vx; player.vy = vy; put(p); }
  const say = () => S.mount && S.mount.k.say(S.mount);
  // words on the buttons that already exist
  function ui() {
    if (touch.on && car === player) { if (!RANGE.on) $("t-door").textContent = S.mount ? "hop off" : "get in"; } $("t-radio").textContent = touch.tray && car !== player ? "lights" : S.mount && pets.length > 1 ? "swap" : "radio";
    $("o-me").textContent = PICK.name(SAVE.me); $("o-make").textContent = PICK.own() ? "change your character" : "make a character";
  }
  hooks.step.push(dt => { stepPets(dt); if ((t -= dt) < 0) { t = 0.05; stepFolks(0.05); } if ((uiT -= dt) < 0) { uiT = 0.15; near_ = S.mount || car !== player ? null : pick_(); ui(); } });
  // only nags you about it the first few times
  return { on, off, ui, swap, say, fart, size, sit, seat, lend, no, get folks() { return folks; }, get done() { return all; }, get list() { return list.filter(f => !f.town); }, pets };
})();
