// everybody at the sports complex: pickleball, a softball game that never ends, a couple guys shooting around and two on the mats. it only downloads once you're close.
// each bunch shows up when you're near it and goes home when you leave. hit one, shoot, or drive at them and the whole bunch quits and runs, and somebody else has the court a minute later. u and v are the same as in sports.js.
"use strict";
window.LEAGUE = (() => {
  const { at, F: HUB, FIELDS, deep, PB, HOOP, HY, TEE, BAY, MIDV, O } = SPORTS, S = GAME.S, G = 9.8, UP = [0, 1, 0], uv = q => [q.x - O[0], q.y - O[1]], away = p => p.off || p.down, face = (p, u, v) => { const [a, b] = uv(p); return Math.atan2(u - a, b - v); }, dist = (p, u, v) => { const [a, b] = uv(p); return Math.hypot(a - u, b - v); };
  const turn = (p, a, dt, k = 10) => { p.a += angDiff(a, p.a) * Math.min(1, dt * k); p.look = p.a; }, unit = s => clamp(s, 0, 1);
  // walk or run to a spot. says yes once they're there
  function walk(p, u, v, dt, speed, look) { if (p.via && p.via.length) { const [a, b] = p.via[0]; if (dist(p, a, b) < 0.3) { p.via.shift(); return false; } u = a; v = b; look = undefined; } const d = dist(p, u, v); if (d < 0.08) { p.amp = 0; if (look !== undefined) turn(p, look, dt); return true; } const s = Math.min(d, speed * dt), [a, b] = uv(p), q = at(a + (u - a) / d * s, b + (v - b) / d * s); p.x = q.x; p.y = q.y; p.amp = 1; turn(p, look !== undefined && d < 2.5 ? look : face(p, u, v), dt); return false; }
  const back_to = (p, [u, v, a], dt, speed) => walk(p, u, v, dt, speed, a);
  // a ball that's on its way: from a, to b, t seconds, and it gets there on time
  const toss = (o, a, b, T) => Object.assign(o, { on: 1, a, b, T, t: 0, vz: (b[2] - a[2]) / T + G * T / 2 }), where_ = o => { const k = o.t / o.T; return [lerp(o.a[0], o.b[0], k), lerp(o.a[1], o.b[1], k), Math.max(0.06, o.a[2] + o.vz * o.t - G * o.t * o.t / 2)]; };
  const hand = (p, h) => { const q = BALLIN.out(p, h); return [...uv(q), q.z]; };
  const arms = (p, a, K, w) => BALLIN.pose(p, a, K, away(p) ? null : w);

  // ---------------------------------------------------------------- pickleball. 4 people, one ball, and a lot of opinions
  const PADDLE = { ready: [-0.2, 1.05, 0.42], back: [-0.55, 1.0, 0.0], fwd: [0.1, 1.25, 0.6] };
  function dink(p, a, set, aim_, K) { const s = p.sw || 0, h = s > 0 ? s > 0.6 ? PADDLE.back.map((v, i) => lerp(PADDLE.fwd[i], v, (s - 0.6) / 0.4)) : PADDLE.fwd.map((v, i) => lerp(PADDLE.ready[i], v, s / 0.6)) : PADDLE.ready; p.hold = h; arms(p, a, K, { drop: 0.13, lean: 0.24, wide: 0.45, q: 12, hq: 40, turn: s > 0.6 ? -0.4 : 0, R: { p: h, n: [0.9, 0.1, 0.3], f: [0.1, 0.35, 0.9], curl: 1.8 }, L: { p: [0.26, 1.08, 0.34], n: [-0.6, 0, 0.6], f: [-0.2, 0.5, 0.7] } }); }
  function pickle(i, j) {
    const cu = PB.u + i * PB.du, cv = PB.v + j * PB.dv, HOMES = [[-1.5, -4.6], [1.5, -4.2], [-1.5, 4.2], [1.5, 4.6]], b = { on: 0 }; let next = 0, rest = 1, hits = 0, end = 6;
    const serve = () => { const k = Math.floor(Math.random() * 4); hits = 0; end = 4 + Math.floor(Math.random() * 9); go(k); };
    const go = k => { const p = g.crew[k], far = k < 2 ? 1 : -1, o = far > 0 ? 2 : 0, n = o + (Math.random() < 0.5 ? 0 : 1), last = ++hits >= end, soft = Math.random() < 0.4, [hu] = HOMES[n], to = last && Math.random() < 0.5 ? [cu + rand(-1, 1), cv + far * 0.05, 0.5] : [cu + hu + rand(-0.9, 0.9), cv + far * (soft ? 2.5 : rand(3.6, 5.2)), last ? 0.08 : 0.95]; p.sw = 0.6; toss(b, hand(p, [-0.05, 1.05, 0.6]), to, soft ? 0.95 : 0.75); next = last ? -1 : n; const q = at(cu, cv); SFX.tap ? SFX.tap(q.x, q.y) : SFX.bounce(q.x, q.y, 0.35); };
    const g = { court: 1, c: [cu, cv], far: 75, who: ["track", "skirt", "polo", "tank"], at: HOMES.map(([x, y]) => [cu + x, cv + y, y < 0 ? Math.PI : 0]), bend: dink, crew: [], balls: [b], said: [["stay out of the kitchen!", "i LIVE in the kitchen."], ["is it zero zero two?", "nobody knows. just serve it."], ["my knee's fine.", "it's the other knee."], ["we've been on this court since march.", "there's a paper sign up."], ["it's not tennis.", "it's better than tennis."], ["that was in!", "that was in lumberton."]],
      step(dt) {
        for (const p of g.crew) p.sw = Math.max(0, (p.sw || 0) - dt * 2.2); if (g.crew.some(away)) { b.on = 0; rest = 3; return; }
        if (!b.on) { g.crew.forEach((p, k) => back_to(p, g.at[k], dt, 2)); if ((rest -= dt) < 0) serve(); return; }
        b.t += dt; g.crew.forEach((p, k) => { const [hu, hv] = g.at[k], mine = k === next, s = k < 2 ? -1 : 1; if (mine) { walk(p, b.b[0] + 0.12 * s, b.b[1] + s * 0.55, dt, 3.6, s < 0 ? Math.PI : 0); if (b.T - b.t < 0.22 && p.sw < 0.5) p.sw = 1; } else walk(p, lerp(hu, b.b[0], 0.15), hv, dt, 1.6, s < 0 ? Math.PI : 0); });
        if (b.t >= b.T) { if (next < 0) { b.on = 0; b.lie = b.b.slice(0, 2); rest = rand(2, 4); } else { b.lie = null; go(next); } }
      } };
    return g;
  }

  // ---------------------------------------------------------------- softball. seven people, one batter, no score
  const F = FIELDS[0], fp = (x, z) => F.put(x, z), s_ = SPORTS.BASE / Math.SQRT2, SPOTS_ = [[0, SPORTS.MOUND], [-0.75, 0.05], [0, -2.1], [11, 15], [-6, 22], [-15, 33], [11, 34]];
  const BAT = { rest: [[-0.18, 1.3, 0.16], [0.02, 0.72, -0.35]], hit: [[0.05, 1.05, 0.5], [0.85, 0.05, 0.3]], thru: [[0.38, 1.35, 0.16], [0.3, 0.35, -0.8]] };
  const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), batAt = p => { const s = p.sw || 0; return s <= 0 ? BAT.rest : s < 0.35 ? [mix(BAT.rest[0], BAT.hit[0], s / 0.35), mix(BAT.rest[1], BAT.hit[1], s / 0.35)] : s < 0.6 ? [mix(BAT.hit[0], BAT.thru[0], (s - 0.35) / 0.25), mix(BAT.hit[1], BAT.thru[1], (s - 0.35) / 0.25)] : BAT.thru; };
  function field(p, a, set, aim_, K) {
    const r = p.role, t = p.th || 0; if (p.run) return arms(p, a, K, null);
    if (r === 1) { const [h] = batAt(p); return arms(p, a, K, { clip: 0, drop: 0.12, lean: 0.16, wide: 0.55, turn: (p.sw || 0) > 0 ? lerp(-0.45, 0.7, unit(p.sw / 0.5)) : -0.45, q: 24, hq: 50, L: { p: h, n: [-0.8, -0.1, -0.4], f: [-0.4, 0.2, 0.8], curl: 1.9 }, R: { p: [h[0] - 0.05, h[1] + 0.08, h[2] - 0.02], n: [0.8, 0.1, -0.4], f: [0.4, 0.2, 0.8], curl: 1.9 } }); }
    if (r === 2) return arms(p, a, K, { clip: 0, drop: 0.5, lean: 0.3, wide: 0.6, L: { p: [0.12, 0.85, 0.5], n: [0, 0.1, 1], f: [0.1, 1, 0.1] }, R: { p: [-0.28, 0.7, 0.2], n: [0, -1, 0], f: [0.2, 0, 1] } });
    // underhand if it's the pitcher, over the top for everybody else
    if (t > 0) { const w = r === 0 ? mix([-0.3, 0.75, -0.55], [-0.12, 1.1, 0.6], unit((0.7 - t) / 0.35)) : mix([-0.45, 1.75, -0.3], [0, 1.3, 0.6], unit((0.7 - t) / 0.35)); return arms(p, a, K, { clip: 0, stag: 0.4, wide: 0.4, lean: 0.12, q: 20, hq: 40, R: { p: w, n: [0, 0, 1], f: [0, r ? 1 : -0.6, 0.4], curl: 1 }, L: { p: [0.34, 1.1, 0.35], n: [-0.5, -0.3, 0.4], f: [0, 0.4, 0.9] } }); }
    const c = p.catch_ > 0; arms(p, a, K, { drop: r ? 0.16 : 0.03, lean: r ? 0.32 : 0.05, wide: 0.5, L: { p: c ? [0.12, 1.55, 0.45] : [0.2, r ? 0.85 : 1.1, 0.38], n: [0, 0.2, 1], f: [0, c ? 1 : 0.4, 0.5], curl: 0.6 }, R: { p: c ? [-0.1, 1.45, 0.42] : [-0.2, r ? 0.85 : 1.05, 0.34], n: [0, -0.4, 0.8], f: [0, 0.4, 0.9] } });
  }
  function softball() {
    const b = { on: 0 }, home = SPOTS_.map(([x, z]) => fp(x, z)); let st = "wait", t = 1, who = 0, kind = "";
    const send = (k, to, T, h) => { g.crew[k].th = 0.45; toss(b, hand(g.crew[k], h || [-0.1, 1.4, 0.5]), to, T); };
    const g = { fresh() { st = "wait"; t = 1; }, c: fp(0, 14), far: 95, who: ["shorts", "gym", "dad", "tank", "polo", "jeans", "stripes"], at: home.map((q, k) => [...q, k === 1 ? Math.PI / 2 : k === 0 ? Math.PI : k === 2 ? 0 : Math.atan2(home[1][0] - q[0], q[1] - home[1][1])]), bend: field, crew: [], balls: [b], said: [["what inning is it?", "it's always the third."], ["who's keeping score?", "404, page not found. put 409."], ["he's been up since 2019.", "we can't get him out."], ["good eye!", "it hit the backstop."], ["it's a beer league.", "where's the beer?", "it's in the league."], ["slide!", "in these shorts?"]],
      step(dt) {
        const C = g.crew; for (const p of C) { p.th = Math.max(0, (p.th || 0) - dt); p.catch_ = Math.max(0, (p.catch_ || 0) - dt); if (p.sw > 0) p.sw = p.sw > 1.3 ? 0 : p.sw + dt * 2.1; } if (C.some(away)) { b.on = 0; st = "wait"; t = 3; for (const p of C) p.run = 0; return; } if (b.on) b.t += dt; t -= dt;
        const back = (...no) => C.forEach((p, k) => { if (!no.includes(k)) { p.run = dist(p, ...home[k]) > 1.2 ? 1 : 0; back_to(p, g.at[k], dt, k === 1 ? 3.4 : 2.4); } });
        if (st === "wait") { back(); if (t < 0 && C.every((p, k) => dist(p, ...home[k]) < 0.4)) { st = "wind"; t = 0.5; C[0].th = 0.7; } }
        else if (st === "wind") { back(); if (t < 0.15) { toss(b, hand(C[0], [-0.12, 1, 0.55]), [...fp(0, 0.2), 0.95], 0.95); st = "pitch"; kind = Math.random() < 0.22 ? "miss" : Math.random() < 0.5 ? "ground" : Math.random() < 0.82 ? "fly" : "gone"; } }
        else if (st === "pitch") { back(); if (b.T - b.t < 0.17 && !(C[1].sw > 0)) C[1].sw = 0.01; if (b.t >= b.T) { const q = at(...home[1]); if (kind === "miss") { toss(b, [...fp(0, 0.2), 0.95], [...fp(0.1, -1.6), 0.8], 0.12); st = "caught"; who = 2; } else { SFX.clank(q.x, q.y); const a = rand(-0.6, 0.6); if (kind === "gone") { const d = deep(a) + 14; toss(b, [...fp(0, 0.2), 1], [...fp(Math.sin(a) * d, Math.cos(a) * d), 0.1], 3.1); who = -1; } else { who = kind === "ground" ? Math.random() < 0.6 ? 4 : 0 : Math.random() < 0.5 ? 5 : 6; const [x, z] = SPOTS_[who], e = kind === "ground" ? 1.5 : 5; toss(b, [...fp(0, 0.2), 1], [...fp(x + rand(-e, e), z + rand(-e, e * 0.6)), kind === "ground" ? 0.15 : 1.5], kind === "ground" ? 0.85 : 2.5); } st = "live"; C[1].run = 1; } } }
        else if (st === "caught") { back(); if (b.t >= b.T) { send(2, [...home[0], 1.2], 0.9, [-0.2, 1.3, 0.4]); C[0].catch_ = 0.9; st = "return"; } }
        else if (st === "live") { back(1, who); if (C[1].sw <= 0 || C[1].sw > 0.8) { C[1].sw = 0; walk(C[1], ...fp(s_, s_), dt, 5.2); } if (who >= 0) { const p = C[who]; p.run = dist(p, b.b[0], b.b[1]) > 0.8 ? 1 : 0; if (!p.run) p.catch_ = 0.3; walk(p, b.b[0], b.b[1], dt, 5.5, face(p, ...home[1])); } if (b.t >= b.T) { b.on = 0; t = 0.45; st = who < 0 ? "jog" : "field"; if (who < 0) { t = 2.5; S.state === "play" && dist(player, ...g.c) < 40 && HUD.toast("that one's on college.", 2); } } }
        else if (st === "field") { back(1, who); walk(C[1], ...fp(s_, s_), dt, 5.2); const q = fp(12, 14); turn(C[who], face(C[who], ...q), dt); if (t < 0) { send(who, [...home[3], 1.4], 0.5 + dist(C[who], ...home[3]) / 26); C[3].catch_ = b.T + 0.2; st = "throw"; } }
        else if (st === "throw") { back(1); walk(C[1], ...fp(s_, s_), dt, 5.2); if (b.t >= b.T) { send(3, [...home[0], 1.2], 0.8); C[0].catch_ = 0.9; st = "return"; } }
        else if (st === "jog") { back(1); walk(C[1], ...fp(s_, s_), dt, 3.4); if (t < 0) { st = "wait"; t = 1; } }
        else if (st === "return") { back(); if (b.t >= b.T) { b.on = 0; st = "wait"; t = rand(1.5, 3); } }
      } };
    return g;
  }

  // ---------------------------------------------------------------- two guys shooting around
  function shoot() {
    const u = HOOP[2], rim = [u, HY + 12.45, 3.05], b = { on: 0, big: 1 }; let k = 0, st = "hold", t = 1, h = 0;
    const g = { fresh() { st = "hold"; t = 1; h = 0; }, c: [u, HY + 8], k: () => k, far: 75, who: ["tank", "tee"], at: [[u - 2.6, HY + 6.6, 0], [u + 1.4, HY + 10, 0]], crew: [], balls: [b], said: [["one more.", "you said that at noon."], ["that's good.", "that was the side of it."], ["i could've gone d one.", "you went to the d. m. v."], ["raunchy park's got better rims.", "raunchy park's got an hoa."]],
      bend(p, a, set, aim_, K) { const o = p === g.crew[k]; arms(p, a, K, o && st === "hold" ? BALLIN.move.shoot(BALLIN.shot(h, 0), h, 0) : o && st === "air" && t > 0 ? BALLIN.move.follow(0.3) : BALLIN.move.ready()); },
      step(dt) {
        const p = g.crew[k], o = g.crew[1 - k]; if (g.crew.some(away)) { b.on = 0; st = "hold"; h = 0; return; } t -= dt; if (b.on) b.t += dt; const spot = i => g.at[i].slice(0, 2);
        walk(p, ...spot(k), dt, 1.8, face(p, rim[0], rim[1])); walk(o, ...spot(1 - k), dt, 1.8, st === "air" ? face(o, rim[0], rim[1]) : face(o, ...uv(p)));
        if (st === "hold") { b.on = 0; b.held = BALLIN.shot(h, 0); if (dist(p, ...spot(k)) < 0.2 && t < 0) { h = Math.min(1, h + dt / 0.7); if (h >= 1) { b.held = null; const [x, y, z] = hand(p, BALLIN.shot(1, 1)); b.good = Math.random() < 0.55; toss(b, [x, y, z], b.good ? rim : [rim[0] + rand(-0.3, 0.3), rim[1] - 0.28, 3.1], 1.05); st = "air"; t = 0.6; } } }
        else if (st === "air") { if (b.t >= b.T) { const q = at(rim[0], rim[1]); b.good ? SFX.swish(q.x, q.y) : SFX.clank(q.x, q.y); toss(b, b.b, [...spot(1 - k), 0.9], b.good ? 0.75 : 1); st = "back"; } }
        else if (b.t >= b.T) { k = 1 - k; h = 0; t = 1.2; st = "hold"; }
      } };
    return g;
  }

  // ---------------------------------------------------------------- the mats
  const bays = [2, 7];
  const range = { c: [TEE, MIDV], far: 85, who: ["polo", "dad"], at: bays.map(i => [TEE + 0.05, BAY(i) - 0.78, Math.PI]), crew: [], balls: [], said: [["it's not the clubs.", "it's not the clubs."], ["what's your handicap?", "mostly the golf."], ["aim for the cart.", "everybody aims for the cart."], ["i'm working on my slice.", "it's working fine."]],
    bend(p, a, set, aim_, K) { if (window.GOLF && !away(p)) GOLF.body(p, a, K, p.g > 1.3 ? 0 : p.g > 0.3 ? (1.3 - p.g) : GOLF.swingAt(0.3 - p.g)); else arms(p, a, K, null); },
    step(dt) { if (!window.GOLF) return; range.crew.forEach((p, i) => { if (away(p)) return; back_to(p, range.at[i], dt, 1.5); if (p.g === undefined) p.g = 2 + i * 2.7; const was = p.g; p.g -= dt; if (was > 0.1 && p.g <= 0.1) { const d = rand(18, 92), a = rand(-0.2, 0.2), v = Math.sqrt(d * G / Math.sin(1.44)); GOLF.hit({ x: TEE, y: BAY(bays[i]), vx: Math.cos(a) * v * Math.cos(0.72), vy: Math.sin(a) * v * Math.cos(0.72), vz: v * Math.sin(0.72) }); const q = at(TEE, BAY(bays[i])); if (Math.hypot(q.x - car.x, q.y - car.y) < 30) SFX.clank(q.x, q.y); } if (p.g < -0.7) p.g = rand(4, 8); }); } };

  // ---------------------------------------------------------------- who's here
  const ALL = [pickle(4, 0), pickle(1, 1), softball(), shoot(), range]; let rest = 4, play = null, M = null;
  // that's it for this bunch. they drop what they're doing and they're regular people on the sidewalk from here on
  const QUIT = ["that's game.", "game's over. nobody won.", "called on account of you."];
  function quit(g, x, y) {
    if (g.taken) g.taken(); if (!g.crew.length) return; const l = g.crew; g.crew = []; g.shut = 45; g.ran = 1; if (play && play.g === g) play = null; for (const b of g.balls) { if (b.on || b.held) { const q = b.on ? where_(b) : hand(l[g.k()], b.held); b.lie = [q[0], q[1]]; } b.on = 0; b.held = null; }
    for (const p of l) { Object.assign(p, { league: null, job: null, bend: null, run: 0, amp: 0, left: 0, hold: null, role: undefined }); if (p.down) continue; NPC.joinWalk(p); const a = Math.atan2(p.y - y, p.x - x) + rand(-0.4, 0.4); p.flee = rand(4, 8); p.fx = Math.cos(a); p.fy = Math.sin(a); if (Math.random() < 0.3) SFX.scream(p); }
    if (S.state === "play" && !MISSIONS.cur && Math.hypot(l[0].x - car.x, l[0].y - car.y) < 60) HUD.toast(pick(QUIT), 2.4);
  }
  const scare = (x, y, rad) => { for (const g of ALL) if (g.crew.some(p => Math.hypot(p.x - x, p.y - y) < rad + 4)) quit(g, x, y); };
  const leave = g => { if (g.taken) g.taken(); for (const p of g.crew) { const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); } g.crew = []; for (const b of g.balls) { b.on = 0; b.held = b.lie = null; } if (play && play.g === g) play = null; };
  // the next bunch, after you ran the last one off. they come around from wherever you can't see and walk the whole way, through the gates. nothing if you can see all of it
  const SNACKS = [[[74, 37]], [[85, 28.6], [73, 28.6]], [[85, 46], [73, 46]], [[96.5, 37], [96.5, 28.6], [73, 28.6]]], GATE = [[73, 58.5], [42, 58.5]];
  function ways(g) {
    const from = g === range ? [[[244.6, 60], [244.6, 55.4], [259, 55.4]], [[244.6, 100], [244.6, 104.8], [259, 104.8]]] : g === ALL[2] ? [[[HUB[0] + 6, HUB[1] + 1], fp(7.2, -3), fp(5.2, 0.5)], [[HUB[0] - 6, HUB[1] + 1], fp(-7.2, -3), fp(-5.2, 0.5)], [[HUB[0], HUB[1] + 5.5], [HUB[0] + 6, HUB[1] + 5.5], fp(7.2, -3), fp(5.2, 0.5)]] : SNACKS, l = from.find(([[u, v]]) => { const q = at(u, v); return !NPC.seen(q.x, q.y, 1) && Math.hypot(q.x - camX, q.y - camY) > 8; }); if (!l) return null;
    return g.at.map(([u, v], i) => { const c = g.c, lane = c[1] < 80 ? 64.6 : 84; return [...l, ...(g === range ? [[259, v]] : g.court ? [...GATE, [42, lane], [c[0] + 5, lane], [c[0] + 5, v]] : [])].map(([a, b], j) => j ? [a, b] : [a, b + (i - 2) * 0.6]); });
  }
  function come(g, way) { g.shut = 0; for (const b of g.balls) b.lie = null; if (g.fresh) g.fresh(); g.crew = g.at.map(([u, v, a], i) => { const p = makePerson(...Object.values(at(u, v)), { who: g.who[i], league: g, job: "stand", look: a, a, hp: 40 }); p.role = i; if (way && way.length) { p.via = way[i]; const [x, y] = p.via.shift(); Object.assign(p, at(x, y)); } p.bend = g.bend; people.push(p); return p; }); }
  function talk(dt) {
    rest -= dt; const busy = S.stars || S.dead || S.busted || MISSIONS.cur || GAME.shop; if (!play) { if (rest > 0 || busy || POPS.few() || Math.hypot(car.vx, car.vy) > 7) return; const g = ALL.find(g => g.crew.length && dist(car, ...g.c) < (g === ALL[2] ? 30 : 13)); if (!g) return; play = { g, l: g.said[g.n = ((g.n ?? Math.floor(Math.random() * 6)) + 1) % g.said.length], i: 0, t: 0 }; }
    if (busy) { play = null; rest = 5; return; } if ((play.t -= dt) > 0) return; if (play.i >= play.l.length) { play = null; rest = RANGE.on ? 9 : 14; return; } const q = play.l[play.i], long = 1.7 + q.length * 0.045; if (HUD.chat(`"${q}"`, long + 0.3)) { play.i++; play.t = long; }
  }
  hooks.step.push(dt => { const off = S.state !== "play" || DEMO.on || STRESS.on; for (const g of ALL) { if (g.taken && !off) continue; const d = dist(car, ...g.c); if (g.shut > 0) g.shut = d > g.far + 60 ? 0 : g.shut - dt; if (g.crew.length && (off || d > g.far + 25 || g.crew.some(p => !people.includes(p)))) leave(g); else if (!off && !g.crew.length && d < g.far && !(g.shut > 0)) { const w = g.ran && d < g.far - 5 ? ways(g) : []; if (w) { come(g, w); g.ran = 0; } }
    // somebody's down, or jumping out of the way of a car
    { const p = g.crew.find(p => p.down || p.flee > 0); if (p) quit(g, ...(p.down ? [p.x, p.y] : [car.x, car.y])); } if (g.crew.some(p => p.via && p.via.length)) g.crew.forEach((p, i) => { p.run = p.via.length ? 1 : 0; back_to(p, g.at[i], dt, 2.6); }); else if (g.crew.length) g.step(dt); } if (!off) talk(dt); });
  const make = () => { const mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), { fade: 1 }), k = (f, n) => R3.inst(LETTERING.mold(f), mat, n, []); return { small: k(({ blob }) => blob(0, 0, 0, 0.055, 0.055, 0.055, [0.8, 1, 0.05], 8, 6), 4), big: k(({ blob }) => blob(0, 0, 0, 0.12, 0.12, 0.12, [0.75, 0.25, 0.06], 12, 8), 1), paddle: k(({ box, limb }) => { limb([0, 0, 0.05], [0, 0, -0.12], 0.017, 0.017, [0.03, 0.03, 0.03], 5); box(0, -0.1, -0.24, 0.016, 0.2, 0.25, [0.9, 0.2, 0.05]); }, 8), bat: k(({ limb }) => { limb([0, 0, 0.08], [0, 0, -0.3], 0.016, 0.016, [0.03, 0.03, 0.03], 6); limb([0, 0, -0.3], [0, 0, -0.8], 0.018, 0.033, [0.02, 0.33, 0.35], 7); limb([0, 0, -0.8], [0, 0, -0.81], 0.033, 0.002, [0.02, 0.33, 0.35], 7); }, 1) }; };
  const point = (m, p, h, d) => { const a = BALLIN.out(p, h), b = BALLIN.out(p, [h[0] + d[0], h[1] + d[1], h[2] + d[2]]), x = b.x - a.x, y = b.y - a.y, z = b.z - a.z; R3.place(m, m.count++, a.x, a.y, a.z, Math.atan2(x, -y), Math.atan2(z, Math.hypot(x, y)), 0, 1); };
  hooks.frame.push(() => {
    if (!M && !ALL.some(g => g.crew.length)) return; if (!M) M = make(); for (const k in M) M[k].count = 0;
    for (const g of ALL) if (g.crew.length || g.shut > 0) { for (const b of g.balls) { const q = b.on ? where_(b) : b.held ? hand(g.crew[g.k()], b.held) : b.lie ? [...b.lie, 0.14] : null, m = b.big ? M.big : M.small; if (q && m.count < m.max) { const w = at(q[0], q[1]); R3.place(m, m.count++, w.x, w.y, q[2], 0, b.t * 9 || 0, 0, (g === ALL[2] ? 1.3 : 1) * (g.taken ? 1.5 : 1)); } } if (g.bend === dink) for (const p of g.crew) if (!away(p) && p.hold) point(M.paddle, p, p.hold, [0.05, 0.45, 0.8]); }
    { const p = ALL[2].crew[1]; if (p && !away(p) && !p.run) point(M.bat, p, ...batAt(p)); } for (const k in M) R3.done(M[k]);
  });
  return { ALL, bays, quit, scare, X: { toss, where_, hand, walk, back_to, uv, dist, face }, get golfers() { return range.crew.map(p => { p.club = p.g > 1.3 ? 0 : p.g > 0.3 ? 1.3 - p.g : window.GOLF ? GOLF.swingAt(0.3 - p.g) : 0; return p; }); } };
})();
