// you, playing pickleball and softball at the sports complex. league.js has everybody else and both of those games, this takes one over, puts you in it and hands it back when you're done.
// pickleball: you and whoever was already on that side against the other two. first to 7. you walk, and you swing when it gets to you. the stick says where it goes.
// softball: ten pitches. when you swing says where it goes and how hard. the guy who was batting runs the bases for you.
// it borrows the gun range's screen like golf does (body.range), and RANGE.on says yes while you're playing, so whatever stays quiet there stays quiet here. it only downloads once you're close.
"use strict";
window.PLAYBALL = (() => {
  const { at, FIELDS, deep, BASE } = SPORTS, L = LEAGUE, { toss, where_, hand, walk, back_to, uv, dist } = L.X, S = GAME.S, el = n => document.getElementById(n), coarse = () => touch.on && !pad.on, G = 9.8;
  const PICKLE = L.ALL[1], SOFT = L.ALL[2], TO = 7, PITCHES = 10, GOAL = 20, fp = FIELDS[0].put, [CU, CV] = PICKLE.c, SPOT = { pickle: [32, CV + 5], bat: fp(7.4, -2) };
  const ID = { pickle: "pickleball", bat: "softball" }; let g = null, still = 0, armed = "", wrote = "", mouse_ = false; const paid = {}, tapped = new Set();

  // ---------------------------------------------------------------- getting in and out
  const no = () => S.stars ? "not with the cops here." : S.mount ? "no pets on the field." : S.carry ? "put that down first." : "";
  const ready = q => q.crew.length === q.at.length && !q.crew.some(p => p.down || p.via && p.via.length);
  const go = (k, ask) => () => {
    if (g || armed === k || MISSIONS.cur || S.dead || S.busted || DEMO.on || STRESS.on || car !== player) return ""; const why = no(); if (why) return why; if (!ready(k === "bat" ? SOFT : PICKLE)) return "they're not here yet. give it a minute";
    if (Math.hypot(player.vx, player.vy) > 0.6) { still = 0; return ask; } if ((still += 1 / 60) > 0.7) { still = 0; start(k); } return ask;
  };
  function start(k) {
    const q = k === "bat" ? SOFT : PICKLE, i = k === "bat" ? 1 : 2; if (g || !ready(q) || S.dead || S.busted || S.enter || S.stars || MISSIONS.cur || DEMO.on || STRESS.on || car !== player) return false;
    g = { k, q, i, sub: q.crew[i], t: 0, held: true, press: 0, over: 0, cam: 0, home: { x: player.x, y: player.y } }; for (const b of q.balls) { b.on = 0; b.lie = b.held = null; } q.crew[i] = player; q.taken = stop; g.sub.bend = null; g.sub.sw = 0; player.role = i; player.sw = 0; player.th = player.catch_ = player.run = 0; player.via = null; player.bend = q.bend; player.gun = 0; player.pose = 0; tapped.clear(); mouse_ = false;
    document.body.classList.add("range"); document.body.classList.toggle("moves", k !== "bat"); el("sight").hidden = true; HOOPS.stop(true); label(); COUNT.game(ID[k], "go");
    if (k === "bat") { g.n = 0; g.pts = 0; g.st = "wait"; g.t = 1.4; HUD.toast(coarse() ? "tap or hit swing when it gets to you. late goes right, early goes left" : pad.on ? "rt to swing. late goes right, early goes left" : "click to swing. late goes right, early goes left", 5); }
    else { const h = q.at[i]; g.u = h[0]; g.v = h[1]; g.us = g.them = 0; g.serve = i; point(); HUD.toast(coarse() ? "walk to the circle, swing when it gets there" : pad.on ? "walk to the circle, rt when it gets there. the stick aims" : "walk to the circle, space or click when it gets there. the way you're walking is where it goes", 5.5); }
    return true;
  }
  function label() { el("score").hidden = false; if (touch.on && el("t-gas").textContent !== "swing") for (const [n, t] of [["t-gas", "swing"], ["t-door", "leave"]]) { el(n).hidden = false; el(n).textContent = t; } }
  // far is when you're already somewhere else, so you stay there
  function stop(far) {
    if (!g) return; const { q, i, sub, k } = g; if (!g.over) COUNT.game(ID[k], "quit"); g = null; armed = k; still = 0; q.taken = null; if (q.crew.length) { q.crew[i] = sub; sub.bend = q.bend; sub.run = 0; } for (const b of q.balls) { b.on = 0; b.lie = b.held = null; } if (q.fresh) q.fresh(); player.role = undefined; player.hold = null; player.bend = null; player.run = 0; player.vx = player.vy = 0;
    if (!S.dead && !S.busted && far !== true) Object.assign(player, at(...SPOT[k])); env.cine = null; HUD.meter("", null); GLIDE.go(); document.body.classList.remove("range", "moves"); el("score").hidden = true; touch.fire = false; touch.was = touch.armed = null; mouse_ = false; tapped.clear();
  }
  // the end of one. swing again for another, or leave
  function done(big, col, small, key, won) {
    g.over = 0.01; COUNT.game(ID[key], won ? "won" : "lost"); const cash = won && SAVE.crime && performance.now() - (paid[key] ?? -1e9) > 300e3; if (cash) { paid[key] = performance.now(); GAME.pay(49); SFX.cash(); } save(); if (won) SFX.win(); HUD.big(big, col, small + (cash ? " here's $49." : ""), 4.5);
  }

  // ---------------------------------------------------------------- pickleball
  const ours = k => k > 1, sayS = l => HUD.toast(pick(l), 1.8);      // you're 2, your partner's 3
  const OUT = ["out. by a lot.", "that was in lumberton.", "somebody's windshield caught that one."], NET = ["into the net.", "the net did its job.", "that's what the net's for."], MISSED = ["right by you.", "that one was yours.", "you had a nice look at it."], WIN = ["they'll be complaining about that one.", "that's a point. nobody's knee popped.", "good shot. act like you meant it."];
  const tap = () => { const q = at(CU, CV); SFX.tap ? SFX.tap(q.x, q.y) : SFX.bounce(q.x, q.y, 0.35); };
  function point() { g.st = "serve"; g.t = 0; g.rally = 0; g.next = -1; g.b = null; g.q.balls[0].on = 0; g.want = null; g.spoil = 0; }
  // k hits it to u, v. T is how long it takes to get there. bad is what happens instead: net or out
  function send(k, u, v, T, bad) {
    const p = g.q.crew[k], b = g.q.balls[0], s = ours(k) ? -1 : 1; p.sw = Math.max(p.sw || 0, 0.6); g.rally++; g.by = k; g.bad = bad; g.st = "live"; g.press = 0; g.whiff = 0; if (bad === "net") { u = CU + (u - CU) * 0.5; toss(b, hand(p, [-0.05, 1.05, 0.6]), [u, CV - s * 0.06, 0.55], 0.4); } else { if (bad === "out") v = CV + s * rand(7.6, 9); toss(b, hand(p, [-0.05, 1.05, 0.6]), [u, v, bad ? 0.1 : 0.95], T); } tap();
    // whose is it. down the middle it's whoever's closer, and you're a little closer than that
    const l = ours(k) ? [0, 1] : [2, 3], d = l.map(i => { const p = g.q.crew[i]; return dist(p, u, v) - (i === 2 ? 1.2 : 0); }); g.next = bad ? -1 : l[d[0] <= d[1] ? 0 : 1]; g.late = 0; if (g.next === 2) g.sent = [u, v];
  }
  function won(side, why) { if (side) g.us++; else g.them++; if (why) HUD.toast(why, 1.8); g.st = "point"; g.t = 0; const b = g.q.balls[0]; g.lie = [b.b[0], b.b[1]]; g.serve = side ? (g.serve === 2 ? 3 : 2) : (g.serve === 0 ? 1 : 0); g.next = -1; if (side && g.us >= TO || !side && g.them >= TO) { const w = side; if (w) SAVE.pickle = (+SAVE.pickle || 0) + 1; done(w ? "you two won" : "you two lost", w ? "#8fd672" : "#ff5a3c", w ? `${g.us} to ${g.them}. now you have to talk about it all day.` : `${g.them} to ${g.us}. it's your partner's fault.`, "pickle", w); } }
  // yours goes where you're pushing. good is how close you were to on time, 1 is perfect
  function mine(good) {
    const [ix, iy] = stick(), far = g.q.crew.slice(0, 2).map(p => uv(p)[0] - CU), open = Math.abs(far[0] - far[1]) > 2.4 ? 0 : (far[0] + far[1]) / 2 > 0 ? -1 : 1; let u = CU + (Math.abs(ix) > 0.25 ? ix * 2.6 : open * 1.6 + rand(-0.8, 0.8)), v = CV - (iy > 0.4 ? 2 : iy < -0.3 ? 5.6 : 4.2); const slop = (1 - good) * 1.1; u += rand(-slop, slop); v += rand(-slop, slop);
    const bad = good < 0.3 && Math.random() < 0.6 - good ? Math.random() < 0.5 ? "net" : "out" : Math.abs(u - CU) > 3.2 ? "out" : null; g.good = good; send(2, u, v, lerp(1.05, 0.62, good) + (iy > 0.4 ? 0.2 : 0), bad); if (good > 0.85) { SFX.pickup(); say("nice", player.x, player.y, 2.2, 1); }
  }
  function pickle(dt) {
    const C = g.q.crew, b = g.q.balls[0]; g.t += dt; for (const p of C) if (p !== player || !(g.arm > 0)) p.sw = Math.max(0, (p.sw || 0) - dt * 2.2); if (g.arm > 0) { g.arm -= dt; player.sw = 1; }
    // you. your half of the court and a little past it
    let [ix, iy] = g.over ? [0, 0] : stick(); { const w = g.st === "live" && g.next === 2 ? g.sent : null, s = 4.4; let x = ix * s, y = iy * s; if (w && !g.over) { const du = w[0] + 0.12 - g.u, dv = w[1] + 0.5 - g.v, l = Math.hypot(du, dv); if (l > 0.15) { const k = Math.min(0.9, l * 4); x += du / l * k; y += dv / l * k; } } g.vu = lerp(g.vu || 0, x, Math.min(1, dt * 12)); g.vv = lerp(g.vv || 0, y, Math.min(1, dt * 12)); g.u = clamp(g.u + g.vu * dt, CU - 3.9, CU + 3.9); g.v = clamp(g.v + g.vv * dt, CV + 0.7, CV + 8.2); const m = Math.hypot(g.vu, g.vv); Object.assign(player, at(g.u, g.v), { vx: 0, vy: 0, amp: Math.min(1, m / 3), hop: 0, pose: 0 }); player.phase += dt * m * 2.5; player.a += angDiff(0, player.a) * Math.min(1, dt * 12); player.look = 0; }
    // everybody else goes where it's headed, or back to where they stand
    [0, 1, 3].forEach(k => { const p = C[k], [hu, hv] = g.q.at[k], f = ours(k) ? 0 : Math.PI, s = ours(k) ? 1 : -1; if (g.st === "live" && g.next === k) { walk(p, b.b[0] + 0.12 * s, b.b[1] + s * 0.5, dt, ours(k) ? 4 : 3.5, f); if (b.T - b.t < 0.2 && p.sw < 0.5 && dist(p, b.b[0], b.b[1]) < 1.3) p.sw = 1; } else walk(p, g.st === "live" ? lerp(hu, b.b[0], 0.15) : hu, hv, dt, 2.2, f); });
    if (g.over) return; const hit = g.press; g.press = 0;
    if (g.st === "serve") {
      const k = g.serve, p = C[k], h = hand(p, [-0.05, 1.0, 0.5]); if (k === 2) { if (g.t > 0.5 && !g.said) { g.said = 1; HUD.toast("your serve. swing", 2); } if (g.t > 0.3 && (hit || g.t > 6)) { g.arm = 0; player.sw = 0.6; const [ix] = stick(); send(2, CU + ix * 2.3 + rand(-0.6, 0.6), CV - rand(4.4, 5.8), 0.95); } } else if (g.t > 1.1) { const s = ours(k) ? -1 : 1; send(k, CU + rand(-2.3, 2.3), CV + s * rand(3.6, 5.4), 1.1); } if (g.st === "serve") { b.on = 1; b.a = b.b = h; b.T = 9; b.t = 0; b.vz = G / 2 * 9; }
      return;
    }
    if (g.st === "point") { if (b.on && b.t < b.T) b.t += dt; else { b.on = 0; b.lie = g.lie; } if (g.t > 1.5) { b.lie = null; point(); } return; }
    b.t += dt; const left = b.T - b.t;
    if (g.next === 2) {
      // a hair early's right. too early and you're swinging at nothing, and it takes a second to get ready again
      if (g.whiff > 0) g.whiff -= dt; if (hit && !(g.whiff > 0) && g.when === undefined) { player.sw = 1; if (left > 0.42) { g.whiff = 0.35; SFX.swing(); } else { g.when = left; g.arm = Math.max(0.01, left - 0.1); } }
      if (left <= 0.02 && g.when !== undefined) { const e = Math.abs(g.when - 0.1), d = dist(player, b.b[0] + 0.12, b.b[1] + 0.5), w = g.when; g.when = undefined; if (d < 1.7) { player.sw = 0.6; return mine(clamp(1.12 - e * 3.2, 0, 1) * (d > 1.1 ? 0.7 : 1)); } SFX.swing(); }
      if (left < -0.16) { g.when = undefined; won(false, dist(player, b.b[0], b.b[1]) > 1.9 ? pick(MISSED) : "swing a little sooner."); toss(b, where_(b), [b.b[0], CV + 9, 0.06], 0.5); g.lie = [b.b[0], CV + 9]; } return;
    }
    if (left > 0) return; const k = g.next, side = ours(g.by); if (k < 0) return won(!side, g.by === 2 || !side ? pick(g.bad === "net" ? NET : OUT) : "your partner says that was in.");
    const p = C[k], d = dist(p, b.b[0], b.b[1]); if (d > 1.15) { won(side, g.by === 2 ? pick(WIN) : side ? "your partner got one." : "nobody got there."); toss(b, b.b, [b.b[0] + (b.b[0] - b.a[0]) * 0.4, CV + (side ? -9 : 9), 0.06], 0.45); g.lie = b.b.slice(0, 2); return; }
    // they miss more the longer it goes, and more when you hit a good one
    const hard = g.by === 2 ? g.good || 0 : 0.2, miss = (ours(k) ? 0.05 : 0.07 + hard * 0.12) + g.rally * 0.008, bad = Math.random() < miss ? Math.random() < 0.5 ? "net" : "out" : null, s = ours(k) ? -1 : 1, quick = clamp(1.25 - g.rally * 0.02 - (ours(k) ? 0.3 : g.them * 0.02), 0.85, 1.25); send(k, CU + rand(-2.5, 2.5), CV + s * rand(2.6, 5.6), quick, bad);
  }

  // ---------------------------------------------------------------- softball
  const HIT = 0.095, s_ = BASE / Math.SQRT2, BAGS = [[s_, s_], [0, 2 * s_], [-s_, s_], [0, 0.6]], CALL = ["", "single", "double", "triple", "that's on college"], K = ["swing and a miss.", "nothing but air.", "the bat's fine. it's you."], LOOK = ["that was a good one.", "you looked at it real hard.", "the ump says yes. there's no ump."], CAUGHT = ["right to somebody.", "caught it.", "that's an out. he's as surprised as you."], THROWN = ["thrown out.", "right at him. out."];
  function bat(dt) {
    const C = g.q.crew, b = g.q.balls[0], P = C[0], hit = g.press; g.press = 0; g.t -= dt; for (const p of C) { p.th = Math.max(0, (p.th || 0) - dt); p.catch_ = Math.max(0, (p.catch_ || 0) - dt); if (p.sw > 0) p.sw = p.sw > 1.3 ? 0 : p.sw + dt * 2.1; } if (b.on) b.t += dt;
    const h = g.q.at[1]; Object.assign(player, at(h[0], h[1]), { vx: 0, vy: 0, amp: 0, hop: 0, pose: 0, run: 0 }); player.a += angDiff(Math.PI / 2, player.a) * Math.min(1, dt * 12); player.look = player.a;
    const back = (...no) => C.forEach((p, k) => { if (p === player || no.includes(k)) return; p.run = dist(p, ...g.q.at[k].slice(0, 2)) > 1.2 ? 1 : 0; back_to(p, g.q.at[k], dt, 4.2); });
    // he runs, you hit
    { const r = g.sub, w = g.run ? BAGS[Math.min(g.leg || 0, 3)] : null; if (w) { if (walk(r, ...fp(...w), dt, 6.4) && g.leg < g.run - 1) g.leg++; } else walk(r, ...fp(2.6, -1.3), dt, 4.4, -Math.PI / 2); }
    if (g.over) return back(); const swung = player.sw > 0; if (hit && !swung) { player.sw = 0.15; SFX.swing(); if (g.st === "pitch" && g.e === undefined) g.e = b.T - b.t - HIT; }
    if (g.st === "wait") { back(); g.run = 0; if (g.n >= PITCHES) return end(); if (g.t < 0 && !swung && [0, 2].every(k => dist(C[k], ...g.q.at[k].slice(0, 2)) < 0.4)) { g.st = "wind"; g.t = 0.5; P.th = 0.7; g.e = undefined; } }
    else if (g.st === "wind") { back(); if (g.t < 0.15) { const r = Math.random(), i = g.n; g.ball = i > 1 && Math.random() < 0.16 ? (Math.random() < 0.5 ? -1 : 1) * rand(0.62, 0.85) : 0; const T = i < 2 ? 1.1 : r < 0.3 ? 0.78 : r < 0.55 ? 1.35 : 1.02; g.e = undefined; toss(b, hand(P, [-0.12, 1, 0.55]), [...fp(g.ball || rand(-0.12, 0.12), 0.2), g.ball ? 0.7 : rand(0.85, 1.05)], T); g.st = "pitch"; } }
    else if (g.st === "pitch") {
      back(); if (b.t < b.T) return; const e = g.e, ok = e !== undefined && Math.abs(e) < (g.ball ? 0.07 : 0.19);
      if (ok) return smack(e); toss(b, b.b, [...fp((g.ball || 0) * 1.1, -1.6), 0.8], 0.12); g.st = "caught"; C[2].catch_ = 0.5; if (e === undefined && g.ball) sayS(["ball. good eye, that one's free.", "outside. that one's free."]); else { g.n++; HUD.toast(e === undefined ? pick(LOOK) : e > 0.19 ? "way early." : e < -0.19 ? "way late." : pick(K), 1.7); }
    }
    else if (g.st === "caught") { back(); if (b.t >= b.T) { throw_(2, g.q.at[0], 0.9); g.st = "return"; } }
    else if (g.st === "live") {
      back(g.who); const p = C[g.who]; if (p && g.res < 4) { const d = dist(p, b.b[0], b.b[1]); p.run = d > 0.8 ? 1 : 0; if (!p.run) p.catch_ = 0.3; walk(p, b.b[0], b.b[1], dt, 5.6, L.X.face(p, ...g.q.at[1])); }
      if (b.t >= b.T) { b.on = 0; if (!g.told) { g.told = 1; call(); } b.lie = g.res < 4 ? b.b.slice(0, 2) : null; if (g.res === 4) { if (g.t < -0.4) { g.st = "wait"; g.t = 1.6; } } else if (!p || dist(p, b.b[0], b.b[1]) < 0.9 || g.t < -4) { b.lie = null; g.st = "field"; g.t = 0.4; } }
    }
    else if (g.st === "field") { back(g.who); if (g.t < 0) { throw_(g.who, g.q.at[0], clamp(dist(C[g.who], ...g.q.at[0].slice(0, 2)) / 22, 0.4, 1.5)); g.st = "return"; } }
    else if (g.st === "return") { back(); if (b.t >= b.T) { b.on = 0; g.st = "wait"; g.t = g.run > 1 ? 1.2 : 0.7; } }
  }
  function throw_(k, to, T) { const b = g.q.balls[0], C = g.q.crew; if (k === 0) { toss(b, hand(C[0], [0, 1.2, 0.4]), hand(C[0], [0.1, 1.2, 0.4]), 0.1); return; } C[k].th = 0.45; C[0].catch_ = T + 0.3; toss(b, hand(C[k], [-0.1, 1.4, 0.5]), [to[0], to[1], 1.2], T); }
  // e is how early you were, in seconds. early pulls it left, late pushes it right, and right on time is a long way
  function smack(e) {
    const C = g.q.crew, b = g.q.balls[0], m = Math.abs(e), [ix] = stick(), a = clamp(-e * 5.2 + ix * 0.22 + rand(-0.1, 0.1), -1, 1), wall = deep(a), [px, pz] = [0, 0.2], q = at(...g.q.at[1]); g.n++; g.told = 0; g.leg = 0; g.run = 0; SFX.clank(q.x, q.y); g.q.balls[0].lie = null; g.st = "live"; g.t = 0;
    if (Math.abs(a) > 0.77) { const d = rand(20, 40); g.res = -1; g.who = -1; toss(b, [...fp(px, pz), 1], [...fp(Math.sin(a) * d * 1.1, Math.cos(a) * d * 0.8), 0.1], 1.7); g.who = a > 0 ? 3 : 4; return; }
    let d, T, kind; if (m < 0.02) { d = wall + rand(3, 22); T = 2.6 + d * 0.012; kind = "gone"; shake = Math.max(shake, 4); } else if (m < 0.08) { d = rand(26, wall - 1.5); T = d > 34 ? 2.1 : 1.25; kind = "line"; } else if (Math.random() < 0.55) { d = rand(14, 26); T = rand(1, 1.35); kind = "ground"; } else { d = rand(18, 36); T = 2.9; kind = "fly"; }
    const x = Math.sin(a) * d, z = Math.cos(a) * d, to = fp(x, z); g.d = d; let best = -1, bd = 1e9; for (const k of [0, 3, 4, 5, 6]) { const l = dist(C[k], ...to); if (l < bd) { bd = l; best = k; } } g.who = best;
    const there = bd < 5.6 * T * 0.92 + 0.6; g.res = kind === "gone" ? 4 : kind === "ground" ? there && d < 24 && Math.random() < 0.75 ? 0 : 1 : there ? 0 : d > 37 ? 3 : d > 29 ? 2 : 1; g.kind = kind; g.run = Math.max(1, g.res); toss(b, [...fp(px, pz), 1], [...to, kind === "ground" ? 0.12 : kind === "gone" ? 0.1 : there ? 1.5 : 0.1], T); if (g.res === 4) HUD.toast("oh, that's gone.", 2.2);
  }
  function call() {
    const r = g.res, b = g.q.balls[0], q = at(b.b[0], b.b[1]); if (r < 0) { HUD.toast(g.e > 0 ? "foul. a little early" : "foul. a little late", 1.8); g.run = 0; return; } if (!r) { g.run = 0; HUD.toast(pick(g.kind === "ground" ? THROWN : CAUGHT), 1.8); return; }
    g.pts += r; SFX.pickup(); HUD.toast(`${CALL[r]}. ${Math.round(g.d * 3.28)} feet`, 2.2); say("+" + r, q.x, q.y, 2, r > 2);
  }
  function end() { const n = g.pts, best = +SAVE.bat || 0; if (n > best) SAVE.bat = n; done(`${n} ${n === 1 ? "base" : "bases"}`, n >= GOAL ? "#8fd672" : "#ffb03a", (n >= GOAL ? "put your name on the sign." : n >= 12 ? "you could play here on a tuesday." : n ? "it's slow pitch. it's supposed to be easy." : "ten pitches. that's hard to do.") + (best && n > best ? " that's your best." : ""), "bat", n >= GOAL); }

  // ---------------------------------------------------------------- every step
  function say(t, x, y, z, hot) { const [a, b, on] = R3.project(x, y, z); if (!on) return; const e = document.createElement("b"); e.textContent = t; e.className = hot ? "hot" : ""; e.style.left = a + "px"; e.style.top = b + "px"; el("pts").appendChild(e); setTimeout(() => e.remove(), 900); }
  function stick() { const x = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + (pad.on ? pad.x : 0) + (touch.x || 0), y = (keys.down ? 1 : 0) - (keys.up ? 1 : 0) + (pad.on ? pad.y : 0) + (touch.y || 0), l = Math.max(1, Math.hypot(x, y)); return [x / l, y / l]; }
  // right behind you and up a little for pickleball, over the catcher for softball. it follows the ball once you've hit one
  function camera(dt) {
    const o = innerWidth / innerHeight, tall = o < 1; if (g.k !== "bat") { const c = at(CU + (g.u - CU) * 0.35, CV + 12.6), k = at(CU + (g.u - CU) * 0.2, CV - 0.5); env.cine = { pos: [c.x, tall ? 7.6 : 4.7, c.y], look: [k.x, tall ? -0.4 : 0.4, k.y], fov: clamp(2 * Math.atan((tall ? 0.36 : 0.44) / Math.min(o, 1.6)) * 180 / Math.PI, 34, 74) }; return; }
    const b = g.q.balls[0], fly = g.st === "live" && b.on; g.cam += ((fly ? 1 : 0) - g.cam) * Math.min(1, dt * (fly ? 5 : 2.5)); const c = at(...fp(tall ? -0.05 : 0.7, -2.8)), k = at(...fp(tall ? -0.2 : 0, 12)); let l = [k.x, tall ? 0.1 : 0.9, k.y]; if (fly) { const w = where_(b), q = at(w[0], w[1]); g.see = [q.x, w[2], q.y]; } if (g.see && g.cam > 0.01) l = l.map((v, i) => lerp(v, g.see[i], g.cam)); env.cine = { pos: [c.x, 2.35 + g.cam * 1.5, c.y], look: l, fov: clamp(2 * Math.atan((tall ? 0.34 : 0.52) / Math.min(o, 1.7)) * 180 / Math.PI, 34, 72) - g.cam * 10 };
  }
  function step(dt) {
    if (S.dead || S.busted || S.stars || car !== player || MISSIONS.cur || S.enter || S.mount) return stop(); if (dist(player, ...(g.k === "bat" ? SOFT.at[1] : [g.u, g.v]).slice(0, 2)) > 4 && g.moved) return stop(true); g.moved = 1; if (g.sub.down || g.sub.flee > 0 || g.q.crew.some(p => p !== player && (p.down || p.flee > 0))) { const q = g.q; stop(); return L.quit(q, player.x, player.y); } S.hopV = 0; player.gun = 0; player.bend = g.q.bend;
    const btn = !!(keys.fire || keys.punch || keys.hb || touch.fire || mouse_ || pad.on && (pad.gas > 0.5 || pad.punch || pad.hb)), hit = btn && !g.held || tapped.size > 0; tapped.clear(); g.held = btn; g.press = hit ? 1 : 0;
    if (g.over) { g.over += dt; if (g.over > 1.4 && !g.told_) { g.told_ = 1; HUD.toast(coarse() ? "swing to go again, or leave" : pad.on ? "rt to go again, y to leave" : "click to go again, e to leave", 6); } if (g.over > 1.4 && hit) { const k = g.k; stop(); return void start(k); } if (g.over > 10) return stop(); }
    if (g.k === "bat") bat(dt); else { if (g.k !== "bat" && dist(g.sub, CU + 4.9, CV + 2.5) > 0.2) walk(g.sub, CU + 4.9, CV + 2.5, dt, 2.4, -Math.PI / 2); else g.sub.amp = 0; pickle(dt); } if (g) camera(dt);
  }
  const live = () => g && S.state === "play" && !HUD.mapOpen, eat = e => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); };
  addEventListener("pointerdown", e => { if (!live() || !e.target.closest || !e.target.closest("#gl")) return; eat(e); if (e.pointerType === "mouse") mouse_ = true; else tapped.add(e.pointerId); }, true); for (const k of ["pointerup", "pointercancel"]) addEventListener(k, e => { if (e.pointerType === "mouse") mouse_ = false; }, true); addEventListener("blur", () => { mouse_ = false; });
  hooks.step.push(dt => { if (S.state !== "play" || DEMO.on || STRESS.on) { if (g) stop(); return; } if (g) return step(dt); if (armed && dist(player, ...SPOT[armed]) > 2.2) armed = ""; });
  // the circle on the court where it's coming down. the big one closes in on the little one, and when they touch it's time
  let M = null; hooks.frame.push(() => {
    if (!g && !M) return; if (!M) M = R3.inst(LETTERING.mold(({ pile }) => { for (let i = 0; i < 28; i++) { const f = (j, r) => [Math.cos(j / 28 * TAU) * r, 0, Math.sin(j / 28 * TAU) * r]; pile.quad(f(i, 0.86), f(i + 1, 0.86), f(i + 1, 1), f(i, 1), [0, 1, 0], [1, 1, 0.75]); } }), patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), { fade: 1 }), 2, []); M.count = 0;
    if (g && g.k !== "bat" && g.st === "live" && g.next === 2 && !g.over) { const b = g.q.balls[0], q = at(...g.sent), left = b.T - b.t; for (const r of [0.55, 0.55 + clamp(left - 0.1, 0, 2) * 2.2]) R3.place(M, M.count++, q.x, q.y, 0.13, 0, 0, 0, r); } R3.done(M);
    if (g) { const t = g.k === "bat" ? `${g.pts}  ·  ${g.over ? "best " + (SAVE.bat || 0) : `${PITCHES - g.n} ${PITCHES - g.n === 1 ? "pitch" : "pitches"} left`}` : `you two ${g.us}  ·  them ${g.them}  ·  first to ${TO}`; if (t !== wrote || el("score").textContent !== t) el("score").textContent = wrote = t; if (el("score").hidden || touch.on && el("t-gas").textContent !== "swing") label(); }
  });
  for (const [k, n, ask] of [["pickle", "pickleball", "stand here to play pickleball"], ["bat", "home plate", "stand here to bat. ten pitches"]]) GAME.places.push({ kind: "range", n, ...at(...SPOT[k]), z: 0, r: 1.6, go: go(k, ask) });
  return { start, stop, SPOT, TO, PITCHES, GOAL, HIT, get on() { return !!g; }, get game() { return g; } };
})();
