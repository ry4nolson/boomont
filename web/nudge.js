// pushes you at the jobs one at a time, and throws you a party when you've done them all.
// drive around long enough and somebody needs something: a line on the screen and a button that puts you right on the job. t, d-pad up, or tap it.
// miss it and there's a little "missed call" for a minute and a half that gets it back, and t or d-pad up gets it back any time after that. either one only rings again, it never starts the job.
// ignore it and it waits longer before it asks again. nothing's locked, and driving around forever is still fine.
// who's asking is `call` on each mission in missions.js. the order is the order they're in over there.
"use strict";
const NUDGE = (() => {
  const S = GAME.S, FIRST = 45, ROOKIE = 16, UP = 25, MISSED = 90, MOST = 600; let quiet = 0, due = 0, up = 0, no = 0, had = -1, ready = 0, show = null, miss = 0, rang = false; const flops = {};
  const left = () => MISSIONS.list.filter(d => !SAVE.done[d.id]), done = () => MISSIONS.list.length - left().length, all = () => MISSIONS.list.length > 0 && !left().length;
  // the first one you haven't done. blow the same one three times and somebody else calls first
  const next = () => { const l = left().filter(d => !MISSIONS.shut(d)); return l.find(d => !(flops[d.id] > 2)) || l[0] || null; };
  const clear = () => S.state === "play" && !DEMO.on && !STRESS.on && !TOWNS.start && !MISSIONS.cur && !MISSIONS.again() && !MAIN.busy() && !HOOPS.on && !RANGE.on && !BOOTH.on && !POOL.on && !BRAWL.near && !LUMBER.on && !CROWBAR.job && !GAME.shop && !window.FIREWORKS?.on;

  function offer(won) {
    const d = next(); if (!d) return; const one = S.rookie && !rang; rang = true; up = UP; miss = 0; SFX.tick(); COUNT.mark("call"); HUD.toast(`${won ? `${done()} down, ${left().length} to go. ` : ""}${d.call}${one ? ` first of ${left().length} jobs.` : ""}${SAVE.crime ? "" : " cops come with the job."}`, 7);
    // no line on the road. that's only for places you picked yourself, or it looks like the job already started
  }
  function rest(s) { up = quiet = 0; due = s; }
  // straight there and straight into it
  function go(d = next()) { const why = MAIN.busy(); if (!d) return false; if (why) { HUD.toast(why); return true; } const was = SAVE.crime; if (!was) MAIN.setCrime(true); if (!MISSIONS.take(d)) { if (!was) MAIN.setCrime(false); HUD.toast("hang on a second"); return true; } no = miss = 0; rest(60); HUD.hush(); return true; }      // halfway in a door or something. it stays up so you can hit it again

  hooks.step.push(dt => {
    if (show) return party(dt); if (!due) due = FIRST; if (had < 0) had = done(); if (!clear()) { if (MISSIONS.cur) up = miss = 0; ready = 0; return; }
    if (all()) { if (!(SAVE.won >= MISSIONS.list.length) && (ready += dt) > 1.5) win(); return; }
    if (done() > had) { had = done(); no = 0; rest(1e9); return offer(true); }      // just finished one. the next one's already calling
    miss -= dt; if (up > 0) { if ((up -= dt) <= 0) { rest(Math.min(MOST, 180 * ++no)); miss = MISSED; } } else if (!POPS.few() && (quiet += dt) > (S.rookie && !rang ? Math.min(due, ROOKIE) : due)) offer();      // fewer popups means nobody calls. the jobs are still on the map and in the menu
  });

  // ---------------------------------------------------------------- you win
  // back in the lot where you started, everybody you know behind you and fireworks over downtown
  const AT = { x: 78, y: 285 }, COLS = [[5, 1.2, 0.5], [5, 3.2, 0.7], [0.9, 4.4, 1.5], [1.1, 2.4, 5.5], [4.6, 1.2, 4.4], [4.5, 4.2, 3.6]];
  function win() {
    if (show || S.state !== "play") return; const n = MISSIONS.list.length, first = all() && !(SAVE.won >= n); if (S.mount) CREW.off(); if (car !== player) GAME.leave(true); GAME.clearHeli(); GAME.setStars(0); HUD.clearWay(); HUD.openMap(false);
    if (first) { SAVE.won = n; GAME.pay(409); save(); }
    const near = o => Math.hypot(o.x - AT.x, o.y - AT.y) < 26; for (let i = people.length - 1; i >= 0; i--) if (near(people[i]) && !people[i].away && !people[i].crew && people[i] !== player) people.splice(i, 1); for (let i = cars.length - 1; i >= 0; i--) if (near(cars[i]) && !cars[i].away) cars.splice(i, 1);
    // the crew's up front, townspeople fill in behind them
    const crew = CREW.folks.filter(f => f.n !== SAVE.me).map(f => ({ who: f.n, you: 1, tall: 1, wide: 1 })), crowd = Array.from({ length: 30 }, (_, i) => {
      const row = i / 10 | 0, x = AT.x + (i % 10 - 4.5) * 1.35 + (row % 2) * 0.6 + rand(-0.2, 0.2), y = AT.y - 2.2 - row * 1.5 + rand(-0.25, 0.25), mid = Math.abs(i - 4.5) < crew.length / 2 && row === 0 ? crew.pop() : 0;
      const p = makePerson(x, y, { z: groundAt(x, y).z, a: Math.PI + rand(-0.2, 0.2), crew: 1, ...(mid || {}) }); people.push(p); return { p, x, y, r: Math.random() * TAU };
    });
    const was = {}; for (const k of ["hour", "cloudy", "rain", "wet", "flood", "flash", "grey", "forced", "floodTo"]) was[k] = env[k]; show = { t: 0, was, crowd, first, sky: [], next: 0.6, roar: 0 };
    $("w-t").textContent = `all ${first ? n : SAVE.won} jobs. boomont's yours. nobody else wanted it.`; $("w-p").textContent = `the county sent $409. that was the whole budget.`; $("won").className = ""; $("won").hidden = false; $("hud").hidden = true; HUD.toast("", 0.01); HUD.fade(); SFX.clear(); SFX.win(); title();
  }
  function party(dt) {
    const w = show, was = w.t; w.t += dt; Object.assign(env, { hour: 21.7, cloudy: 0, rain: 0, wet: 0, flood: 0, flash: 0, grey: 0, hurt: 0, forced: null, floodTo: 0 });
    Object.assign(player, { ...AT, z: groundAt(AT.x, AT.y).z, a: Math.PI, vx: 0, vy: 0, amp: 0, down: 0, hidden: 0, hp: 100, pose: w.t > 0.8 ? 2 : 0 });
    for (const q of w.crowd) { const hop = Math.max(0, Math.sin(w.t * 6 + q.r)); Object.assign(q.p, { x: q.x, y: q.y, vx: 0, vy: 0, amp: 0, down: 0, hidden: 0, flee: 0, up: hop * 0.16, pose: Math.sin(w.t * 0.9 + q.r) > -0.5 ? 2 : 0 }); }
    if ((w.roar -= dt) < 0) { w.roar = 1.6 + Math.random() * 1.6; SFX.cheer(AT.x, AT.y, 0.8); }
    // from right in front of you, back and up till you can see downtown
    const k = clamp(w.t / 11, 0, 1), e = k * k * (3 - 2 * k), sway = Math.sin(w.t * 0.16) * 0.12, r = lerp(4.6, 10.4, e), z = player.z, wide = innerWidth / innerHeight, side = wide > 1.15 ? -r * 0.52 * wide * 0.4 : 0;      // held sideways the words are on the left, so you're on the right
    env.cine = { pos: [AT.x + side + Math.sin(sway) * r, z + lerp(1.5, 2.6, e), AT.y + Math.cos(sway) * r], look: [AT.x + side, z + lerp(side ? 1.7 : 1.9, side ? 4.6 : 3.4, e), AT.y], fov: 55 }; camX = AT.x; camY = AT.y;
    if ((w.next -= dt) < 0) { w.next = w.t < 14 ? rand(0.25, 0.6) : rand(0.8, 1.7); if (w.sky.length < 7) w.sky.push({ t: 0, x: AT.x + rand(-40, 62), y: AT.y - rand(85, 125), z: rand(42, 74), c: pick(COLS), n: 60, bits: null }); }
    for (const [at, c] of [[1, "a"], [3, "a b"], [5.5, "a b c"], [7, "a b c d"]]) if (was < at && w.t >= at) $("won").className = c;
  }
  hooks.frame.push(dt => {
    if (!show) return; const l = show.sky;
    for (let i = l.length - 1; i >= 0; i--) {
      const s = l[i]; s.t += dt; if (s.t < 0.9) { const k = s.t / 0.9; for (let j = 0; j < 4; j++) R3.glow(s.x, s.y, Math.max(0, s.z * Math.sin((k - j * 0.03) * Math.PI / 2)), 1.3 - j * 0.25, 4, 2.6, 1.2); continue; }
      if (!s.bits) { s.bits = Array.from({ length: s.n }, () => { const a = Math.random() * TAU, u = rand(-1, 1), v = rand(21, 27), q = Math.sqrt(1 - u * u); return [Math.cos(a) * q * v, Math.sin(a) * q * v, u * v]; }); SFX.boom(AT.x, AT.y - 38); }
      const t = s.t - 0.9, far = (1 - Math.exp(-1.7 * t)) / 1.7, f = clamp(1 - t / 2.1, 0, 1); if (!f) { l.splice(i, 1); continue; }
      for (const [x, y, z] of s.bits) { const g = f * (t > 1.1 ? 0.5 + Math.random() : 1); R3.glow(s.x + x * far, s.y + y * far, s.z + z * far - 2.6 * t * t, 2.9, s.c[0] * g, s.c[1] * g, s.c[2] * g); }
      if (t < 0.25) R3.glow(s.x, s.y, s.z, 30 * (1 - t * 3), s.c[0], s.c[1], s.c[2]); R3.light(AT.x, AT.y - 2, 24, s.c[0] * f * 0.12, s.c[1] * f * 0.12, s.c[2] * f * 0.12);
    }
    R3.light(AT.x, AT.y + 1.5, 15, 1.1, 0.85, 0.55);
  });
  // back to town, on foot in the lot, with your car at the curb. then everybody in hooks.won gets a turn: push a function on there and it runs when the win screen closes. first is true the first time you win
  function over() {
    if (!show || show.t < 3) return; const w = show; show = null; for (const q of w.crowd) { const i = people.indexOf(q.p); if (i >= 0) people.splice(i, 1); } Object.assign(env, w.was, { cine: null }); player.pose = 0; $("won").hidden = true; $("hud").hidden = false; GAME.bringCar(); GLIDE.go(); NPC.warm(); HUD.fade(); HUD.dirty(); no = 0; rest(60); HUD.toast("still your town. go drive around.", 4); for (const f of hooks.won) f(w.first);
  }
  function key(c) { if (/^(Escape|Enter|Space|KeyE|KeyP|PadA|PadB|PadY|PadMenu)$/.test(c)) over(); }
  $("w-go").onclick = e => { e.stopPropagation(); over(); };

  // the pause menu and the title
  const word = () => all() ? "you won. all of them." : `${done()} of ${MISSIONS.list.length} missions`;
  function menu() { const d = next(), b = $("b-job"); const busy = !!MISSIONS.cur || !!TOWNS.start; b.hidden = busy || !d; $("b-end").hidden = busy || !SAVE.won; if (d) b.textContent = `next job: ${d.name}`; }
  $("b-job").onclick = () => { MAIN.pause(false); go(); };
  // it's yours once you've won, even with a new job out there you haven't done
  $("b-end").onclick = () => { MAIN.pause(false); const why = MAIN.busy(); if (why) HUD.toast(why); else win(); };
  function title() { if (SAVE.won) $("t-say").textContent = "you won. it's still your town. go drive around."; }
  hooks.ready.push(title);
  return { next, go, win, over, key, menu, get word() { return word(); }, flop(d) { flops[d.id] = (flops[d.id] || 0) + 1; }, soon(s) { if (!up) rest(s); }, take() { return up > 0 ? go() : false; },
    // ring again. and don't hang up on somebody who said yes and is still slowing down
    back() { if (up > 0 || !clear() || !next()) return false; quiet = 0; offer(); return true; }, hold() { if (up > 0) up = UP; }, get missed() { return miss > 0 && !(up > 0) && clear() ? next() : null; }, get on() { return !!show; }, get line() { const d = up > 0 && clear() ? next() : null; return d ? "take the job: " + d.name : ""; } };
})();
