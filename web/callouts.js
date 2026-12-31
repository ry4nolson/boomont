// monica on what's going on around you: sinkholes, road rage, riding on roofs, the three grandmas and the saucer. it only watches those, none of them know about it.
// the recordings are web/voices/last, made by hand on december 31, 2026, the last day that voice was around. so don't change the words. tools/voices.js doesn't know about them and leaves them alone.
"use strict";
window.CALLOUTS = (() => {
  // which recording it is and what she says. captions are the same words
  const T = {
    fell: [1, "all units, the road just fell in. go around."], another: [2, "we've got another sinkhole, y'all. watch where you're going."], hole: [3, "there's a car in a hole. no, sir, the hole wasn't there yesterday."],
    truck: [4, "somebody's standing on top of a moving truck. he says he's fine."], down: [5, "get down off of there, hon. i'm not mad. just get down."],
    race: [6, "i've got two cars trying to run each other off the road. it's not worth it, y'all."], wave: [7, "whoever cut that man off, just wave, hon. a nice wave."], twenty: [8, "he's doing twenty with the blinker on. that's not a crime. i checked."],
    ladies: [9, "i've got three ladies in the wrong house. they're very sorry, and they're leaving now."], back: [10, "three grandmas just walked in on somebody. he wants them to come back."], maam: [11, "ma'am, that's not your house. it's all right. it happens."],
    lights: [12, "i've got nine calls about lights in the sky."], hover: [13, "if it's hovering, leave it alone."], again: [14, "he says they gave him back. he wants to know if he can go again."],
  };
  const M = LINES.M, clips = {}, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), fast = v => Math.hypot(v.vx || 0, v.vy || 0); for (const [n, t] of Object.values(T)) clips[`${M}: ${t}`] = `last/${n}.mp3`;
  const REST = 300, GAP = 40, LATE = 40;      // seconds before the same kind of thing comes up again, between any two of these, and how old news gets before she lets it go

  // one thing waiting at a time, the newest. she says it when the radio's free. `still` is whether it's true yet
  let due = null, gap = 0, look = 0, now = 0; const rest = {}, last = {};
  function call(kind, keys, still = () => true, wait = 0) { if (now < (rest[kind] || 0) || !keys.length) return; const k = keys.slice().sort((a, b) => (last[a] || 0) - (last[b] || 0))[0]; due = { kind, k, still, from: now + wait, to: now + wait + LATE }; }
  const clear = () => { const S = GAME.S; return SFX.scanner && S.state === "play" && !DEMO.on && !STRESS.on && !MISSIONS.cur && !MAIN.busy() && !S.stars && !S.dead && !S.busted && !NUDGE.line && !env.cine && !window.SHOW?.on; };      // the fireworks get the radio to themselves

  // ---------------------------------------------------------------- what she's watching. each one's only news the moment it happens
  const holes = new WeakSet(), pits = new WeakSet(), mad = new Set(); let fell = 0, up = 0, slow = 0, turn = "", gran = null, ship = null, had = false;
  function sink() {
    if (!window.SINK) return; for (const h of SINK.list) if (h.live && h.k > 0 && !holes.has(h)) { holes.add(h); if (D(h, car) < 250) call("sink", [fell++ ? "another" : "fell"]); }
    for (const v of cars) if (v.pit && !pits.has(v.pit)) { pits.add(v.pit); if (v.pit.h.live && D(v, car) < 90) call("pit", ["hole"], () => !!v.pit, 5); }
  }
  // she won't call you "he" if you're not one
  function roof(dt) {
    const o = typeof HOP !== "undefined" && HOP.on && HOP.on.o; if (!o || !o.spec || fast(o) < 4) { up = 0; return; } const was = up; up += dt; if (was < 3 && up >= 3) call("roof", /pickup|truck/.test(o.type) && !player.her ? ["truck", "down"] : ["down"], () => up > 0);
  }
  function rage(dt) {
    const l = window.RAGE ? RAGE.mad : []; for (const v of mad) if (!l.includes(v)) mad.delete(v);
    for (const v of l) if (!mad.has(v)) { mad.add(v); if (car !== player) call("rage", v.heat > 0 ? ["race"] : ["wave", "race"], () => v.rage, 3); }      // no heat yet means you cut them off. hit them and it's there from the start
    const stuck = car !== player && fast(car) > 2 && fast(car) < 12 && NPC.near(car.x, car.y, 30).some(v => v.nuts === "lost" && !v.isPed && fast(v) < 12); slow = stuck ? slow + dt : 0; if (slow > 6 && slow - dt <= 6) call("slow", ["twenty"], () => slow > 0);
  }
  function grans() {
    const g = window.GRANS && GRANS.g; if (!g) { gran = null; return; } const was = gran; gran = g.st; if (!was) turn = ["maam", "ladies", "back"].sort((a, b) => (last[a] || 0) - (last[b] || 0))[0]; if (gran === was || D(g.o, car) > 190) return;
    // a different one each visit. if she couldn't get a word in, there's always the one for after
    if (gran === "lost" && turn === "maam") call("grans", ["maam"], () => /lost|out|sorry/.test(gran)); if (gran === "sorry" && turn === "ladies") call("grans", ["ladies"], () => /sorry|leave/.test(gran)); if (gran === "after" && was === "leave") call("grans", ["back"]);
  }
  function saucer() {
    const s = ALIENS.ship, S = GAME.S; if (s && s !== ship && s.mode !== "out") call("ship", env.hour > 19.5 || env.hour < 6 ? ["lights", "hover"] : ["hover"], () => ALIENS.ship === s && s.mode !== "out", 3); ship = s;
    if (had && !S.up && !S.dead && !player.her) call("back", ["again"], undefined, 6); had = !!S.up;
  }
  function tick(dt) {
    now += dt; gap -= dt; sink(); roof(dt); rage(dt); grans(); saucer(); if (!due || now < due.from) return; if (now > due.to || !due.still()) { due = null; return; }
    if (gap > 0 || MONICA.busy || !clear()) return; const { kind, k } = due; due = null; gap = GAP; rest[kind] = now + REST; last[k] = now; MONICA.say([[M, T[k][1]]]);
  }
  hooks.step.push(dt => { if ((look += dt) >= 0.5) { tick(look); look = 0; } }); MONICA.learn(clips, () => null);
  return { T, clips, get due() { return due && due.k; }, fresh() { due = null; gap = 0; for (const k in rest) delete rest[k]; } };      // fresh() is for the check
})();
