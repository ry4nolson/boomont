// sara, when nobody's playing as her. she's in her chair at HELL till somebody walks by, then she gets up, hits them with the purse, and sits back down like nothing happened.
// stand too close for too long and you're next. nobody dies, nobody bleeds and it's never a crime. they get knocked down, they get back up and they leave. she said yes to this one.
// crew.js runs her in the chair and asks `out` if she's up. nothing needs this while the game's loading, so main.js gets it once the title's up. ask for window.SWAT?. from anywhere else.
"use strict";
window.SWAT = (() => {
  const S = GAME.S, C = PURSE.CHAIR, UP = [C.x + Math.sin(C.a), C.y - Math.cos(C.a)], D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const SEE = 34, LEASH = 42, NEAR_YOU = 70, CLOSE = 4, PATIENCE = 5, REACH = 1.7, SWING = 0.55, MOST = 3;      // how far off she'll notice somebody, how far she'll go for it, and how many she gets in one trip
  const SAY = ["excuse me.", "that's for cutting in line.", "you looked at my chair.", "nothing personal. i'm just bored.", "ten items or less.", "oops. no i didn't.", "it's heavier than it looks, huh.", "you walk too loud.", "put the buggy back next time.", "i've got more purses. keep walking."];
  const YOU = ["you're in my sun.", "personal space.", "i was sitting here first.", "you can take a picture from over there."];
  let st = "", tgt = null, t = 0, rest = 6, hits = 0, linger = 0, landed = 0, last = -1, trip = 0, her = null;
  const f_ = () => CREW.folks.find(f => f.n === "sara"), on = () => S.state === "play" && !DEMO.on && !STRESS.on && !env.cine && !MISSIONS.cur;
  const you = () => car === player && !player.hidden && !player.down && !player.flop && !(player.daze > 0) && !S.dead && !S.busted && !S.mount && !S.swim && !S.enter && !S.god && !CREW.no();      // never spade
  const fair = p => p === player ? you() : people.includes(p) && (p.walk || p.stroll || p.job === "shop") && !p.down && !p.flop && !(p.daze > 0) && !(p.flee > 0) && !p.hidden && !p.away && !p.safe && !p.mission && !p.gig && !p.alien && !p.picket && !p.cop && !p.thru && !(p.in > 0) && !p.climb && !p.aboard && Math.abs((p.z || 0) - (her.z || 0)) < 1;
  const reach = p => fair(p) && D(p, C) < LEASH && !buildingAt(p.x, p.y) && clearLine(her.x, her.y, p.x, p.y);
  const next = r => { let b = null, bd = r; for (const p of NPC.near(her.x, her.y, r)) if (p.isPed && p !== her && p !== player) { const d = D(p, her); if (d < bd && reach(p)) { bd = d; b = p; } } return b; };
  // it's a slow parking lot. nobody around for a while, and somebody comes around the corner of the building and walks right by her. `mark` is them
  const WAY = [[-2445, -698], [-2436.6, -692], [-2436.6, -655], [-2437, -638], [-2433.4, -627], [-2433, -600], [-2437, -575], [-2441, -553]]; let mark = null, slow = 0;
  function lure() {
    const l = [WAY, [...WAY].reverse()].filter(w => NPC.hiddenSpot(...w[0], 2) && !buildingAt(...w[0]) && !inWater(...w[0])); if (!l.length) return; const w = pick(l); mark = makePerson(...w[0], { stroll: 1 }); mark.way = w.slice(1); mark.z = groundAt(...w[0], 0).z; people.push(mark);
  }
  function stroll(dt) {
    const q = mark; if (!people.includes(q)) { mark = null; return; } if (D(q, car) > 160) { people.splice(people.indexOf(q), 1); mark = null; return; } if (q.down || q.flop || q.daze > 0) { mark = null; free(q); return; }
    const [x, y] = q.way[0], dx = x - q.x, dy = y - q.y, d = Math.hypot(dx, dy) || 1, s = Math.min(d, 1.6 * dt); if (d < 1.2) { q.way.shift(); if (!q.way.length) { mark = null; free(q); } return; }
    q.x += dx / d * s; q.y += dy / d * s; q.a += angDiff(Math.atan2(dx, -dy), q.a) * Math.min(1, dt * 7); BUMP.around(q, x, y, 1.6, dt); q.z += (groundAt(q.x, q.y, q.z).z - q.z) * Math.min(1, dt * 12); q.phase += dt * 1.6 * 4.6; q.amp = 0.55;
  }
  const free = q => { const f = q.flee; q.stroll = 0; NPC.joinWalk(q); if (f > 0) q.flee = f; };      // from here on they're regular people
  const turn = (x, y, k) => { her.a += angDiff(Math.atan2(x - her.x, her.y - y), her.a) * Math.min(1, k); };
  const say = l => { let i; do i = Math.random() * l.length | 0; while (l.length > 1 && i === last); last = i; HUD.chat(`sara: "${l[i]}"`, 2.6); };
  function walk(x, y, sp, dt) {
    const dx = x - her.x, dy = y - her.y, d = Math.hypot(dx, dy) || 1, s = Math.min(d, sp * dt), nx = her.x + dx / d * s, ny = her.y + dy / d * s; if (!buildingAt(nx, ny)) { her.x = nx; her.y = ny; } turn(x, y, dt * 9); BUMP.around(her, x, y, sp, dt); her.z += (groundAt(her.x, her.y, her.z).z - her.z) * Math.min(1, dt * 12); her.phase += dt * sp * 4.6; her.amp = sp > 2.5 ? 0.8 : 0.5; return Math.hypot(x - her.x, y - her.y);
  }
  // everybody in front of her, same as when you swing it
  function land() {
    SFX.swing(); let got = 0; const all = NPC.near(her.x, her.y, PURSE.HIT.range).filter(p => p.isPed && p !== her && p !== player); if (car === player) all.push(player);
    for (const p of all) {
      const d = D(p, her); if (d > (p === tgt ? REACH + 0.7 : REACH + 0.2) || !fair(p) || Math.abs(angDiff(Math.atan2(p.x - her.x, her.y - p.y), her.a)) > 1) continue; const dx = (p.x - her.x) / (d || 1), dy = (p.y - her.y) / (d || 1); got++; SFX.thud(p.x, p.y);
      if (p === player) { const c = Math.min(4, p.hp - 20); if (c > 0) p.hp -= c; env.hurt = Math.min(0.4, (env.hurt || 0) + 0.15); shake = Math.max(shake, 5); } else { p.flee = 5; p.fx = dx; p.fy = dy; p.a = Math.atan2(-dx, dy); if (Math.random() < 0.5) SFX.scream(p); }
      FLOP.dropped(p, { vx: dx * 4, vy: dy * 4, up: 2.4 });
    }
    if (got) { hits += got; say(tgt === player ? YOU : SAY); }
  }
  const go = (s, n = 0) => { st = s; t = n; }, quit = () => { if (her) { her.pose = 0; her.amp = 0; } st = ""; tgt = null; linger = 0; };
  function after() { her.pose = 0; tgt = hits < MOST && on() ? next(9) : null; go(tgt ? "chase" : "home"); trip = 0; }
  hooks.step.push(dt => {
    if (mark) stroll(dt); const f = f_(), p = f && f.p; if (!p || p !== her) { if (st) quit(); her = p || null; if (!p) return; } if (!people.includes(p) || p.down || p.flop || p.daze > 0) { if (st) quit(); rest = 8; return; }
    if (!st) {
      if (typeof FLOP === "undefined" || !on() || D(car, C) > NEAR_YOU) return; rest -= dt; linger = you() && D(player, p) < CLOSE ? linger + dt : 0; if (rest > 0) return;
      if (linger > PATIENCE) tgt = player; else { tgt = next(SEE); if (!tgt) { rest = 0.5; if (!mark && (slow += 0.5) > 5) lure(); return; } } slow = 0; hits = 0; trip = 0; p.bend = null; p.eye = 0; return go(PURSE.chair() ? "stand" : "chase");
    }
    t += dt; p.chat = false; p.bend = null;
    if (st === "stand") { const k = Math.min(1, t / 0.6); p.x = lerp(C.x, UP[0], k); p.y = lerp(C.y, UP[1], k); p.amp = 0.3; p.phase += dt * 5; if (k >= 1) go("chase"); return; }
    if (st === "chase") { trip += dt; if (!on() || trip > 16 || !tgt || !fair(tgt) || D(tgt, C) > LEASH) return after(); const d = D(tgt, p); if (d < REACH - 0.3) { p.amp = 0; landed = 0; return go("swing"); } walk(tgt.x, tgt.y, d > 5 ? 3.6 : 2.8, dt); return; }
    if (st === "swing") { const k = t / SWING; if (!landed) turn(tgt.x, tgt.y, dt * 14); p.amp = 0; p.pose = k < 1 ? 3 + k * 0.99 : 0; if (k > 0.5 && !landed) { landed = 1; land(); } if (t > SWING + 0.9) after(); return; }      // a second to enjoy it
    // back to the chair. if something's in the way for too long, she goes through it
    if (st === "home") { if (!PURSE.chair()) { if (walk(f.x, f.y, 1.7, dt) < 0.4) { quit(); rest = rand(8, 20); } return; } if (t > 30) { const dx = UP[0] - p.x, dy = UP[1] - p.y, d = Math.hypot(dx, dy) || 1; p.x += dx / d * Math.min(d, 1.7 * dt); p.y += dy / d * Math.min(d, 1.7 * dt); p.phase += dt * 8; p.amp = 0.5; turn(...UP, dt * 9); if (d < 0.35) go("sit"); } else if (walk(...UP, 1.7, dt) < 0.35) go("sit"); return; }
    if (st === "sit") { p.a += angDiff(f.a, p.a) * Math.min(1, dt * 7); const k = clamp((t - 0.5) / 0.6, 0, 1); p.amp = 0; if (k > 0) { p.x = lerp(UP[0], C.x, k); p.y = lerp(UP[1], C.y, k); } if (k >= 1) { p.a = f.a; quit(); rest = rand(9, 22); } }
  });
  return { SAY, YOU, UP, out: p => !!st && p === her, get st() { return st; }, get hits() { return hits; }, soon() { rest = 0; } };      // soon() is for the check
})();
