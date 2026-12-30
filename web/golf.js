// hitting balls at 409 over golf center. twelve balls, five rings, and a cart that picks them up. sports.js is the building and the turf, this only downloads once you're close.
// hold to fill it up, let go to swing. how full it is, is how far it goes. it borrows the gun range's screen (body.range), and RANGE.on says yes while you're playing, so everything that stays quiet there stays quiet here.
"use strict";
window.GOLF = (() => {
  const { at, TEE, MIDV, TURF, RINGS, ringR, BAY } = SPORTS, S = GAME.S, BALLS = 12, GOAL = 409, G = 9.8, LOFT = 0.72, NEAR = 14, FAR = 98, CART = 49, el = n => document.getElementById(n), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), coarse = () => touch.on && !pad.on;
  let g = null, still = 0, armed = true, paid = -1e9, balls = [], wrote = ""; const cart = { t: 0, u: 300, v: MIDV, a: 0, hurt: 0 }, uv = q => [q.x - SPORTS.O[0], q.y - SPORTS.O[1]];
  const range = p => NEAR + (FAR - NEAR) * p, land = () => { const d = range(g.p), a = g.aim; return [TEE + Math.cos(a) * d, g.v + Math.sin(a) * d]; };

  // ---------------------------------------------------------------- a bucket of balls
  const no = () => S.stars ? "not with the cops here. they'll want a mulligan." : S.mount ? "no pets on the mats." : S.carry ? "put that down first." : "";
  function go() {
    const [u, v] = uv(car); if (g || !armed || MISSIONS.cur || S.dead || S.busted || DEMO.on || STRESS.on) return ""; if (car !== player) return ""; let i = 0; for (let k = 0; k < 10; k++) if (Math.abs(BAY(k) - v) < Math.abs(BAY(i) - v)) i = k; if (Math.abs(u - TEE) > 2 || Math.abs(BAY(i) - v) > 1.9 || taken(i)) { still = 0; return Math.abs(u - TEE) < 6 ? "stand on a mat to hit some. it's free" : ""; }
    const why = no(); if (why) return why; if (Math.hypot(player.vx, player.vy) > 0.6) { still = 0; return "stand still to tee one up"; } if ((still += 1 / 60) > 0.7) { still = 0; start(i); } return "stand still to tee one up";
  }
  const taken = i => !!(window.LEAGUE && LEAGUE.bays.includes(i));
  function start(i) {
    if (g || S.dead || S.busted || S.enter || MISSIONS.cur || DEMO.on || STRESS.on) return false; g = { i, v: BAY(i), left: BALLS, pts: 0, aim: 0, p: 0, up: 1, hold: false, swing: 0, wait: 0.8, held: true, over: 0, row: 0, best: 0, cam: 0 }; balls = []; fingers.clear(); mouse_ = false; COUNT.game("golf", "go");
    document.body.classList.add("range"); el("sight").hidden = true; el("score").hidden = false; label(); HUD.toast(coarse() ? "drag to aim. hold swing, let go to hit" : pad.on ? "aim with the stick. hold rt, let go to hit" : "aim with the mouse. hold the button, let go to hit", 4.5); return true;
  }
  function label() { if (touch.on) for (const [n, t] of [["t-gas", "swing"], ["t-door", "leave"]]) { el(n).hidden = false; el(n).textContent = t; } }
  function stop() { if (!g) return; if (!g.over) COUNT.game("golf", "quit"); g = null; armed = false; still = 0; fingers.clear(); mouse_ = false; env.cine = null; HUD.meter("", null); GLIDE.go(); player.bend = null; document.body.classList.remove("range"); el("score").hidden = true; touch.fire = false; touch.was = touch.armed = null; }
  function hit() {
    const p = g.p, d = range(p), a = g.aim, v = Math.sqrt(d * G / Math.sin(2 * LOFT)); g.left--; balls.push({ x: TEE, y: g.v, z: 0.12, vx: Math.cos(a) * v * Math.cos(LOFT), vy: Math.sin(a) * v * Math.cos(LOFT), vz: v * Math.sin(LOFT), t: 0, mine: 1, hot: 1, tr: 0 }); SFX.swing(); SFX.clank(...Object.values(at(TEE, g.v)));
  }
  function say(n, u, v, hot) { const q = at(u, v), [x, y, on] = R3.project(q.x, q.y, 2.4); if (!on) return; const e = document.createElement("b"); e.textContent = "+" + n; e.className = hot ? "hot" : ""; e.style.left = x + "px"; e.style.top = y + "px"; el("pts").appendChild(e); setTimeout(() => e.remove(), 900); }
  const score = (n, u, v) => { if (!g || g.over) return; g.pts += n; g.row++; say(n, u, v, n >= 20); SFX.pickup(); if (n === CART) HUD.toast("you hit the cart. he's not even mad.", 2); };
  const MISS = ["that's somebody's windshield.", "grass counts for nothing.", "they'll find that one in the spring.", "the net's there for a reason.", "keep your head down. or don't."];
  function finish() {
    const n = g.pts, best = SAVE.golf || 0; g.over = 0.01; COUNT.game("golf", n >= GOAL ? "won" : "lost"); if (n > best) SAVE.golf = n; const cash = n >= GOAL && SAVE.crime && performance.now() - paid > 300e3; if (cash) { paid = performance.now(); GAME.pay(49); SFX.cash(); } save(); if (n >= GOAL) SFX.win(); HUD.meter("", null);
    HUD.big(n + (n === GOAL ? ". on the nose" : ""), n >= GOAL ? "#8fd672" : "#ffb03a", (n >= GOAL ? "409 or over. it's right there on the sign." : n >= 250 ? "you've done this before." : n >= 120 ? "not bad. the cart's still scared." : n ? "the turf took most of it." : "you paid nothing and got it.") + (cash ? " here's $49." : best && n > best ? " that's your best." : ""), 4.5);
  }
  const again = () => { if (!g || g.over < 1.2) return false; const i = g.i; stop(); return start(i); };
  function round(dt) {
    if (S.dead || S.busted || S.stars || car !== player || MISSIONS.cur || S.enter || S.mount) return stop(); const o = innerWidth / innerHeight, me = at(TEE + 0.05, g.v - 0.78);
    Object.assign(player, { ...me, vx: 0, vy: 0, amp: 0, hop: 0, pose: 0, bend: pose }); S.hopV = 0; player.a += angDiff(Math.PI + g.aim, player.a) * Math.min(1, dt * 14);
    // the camera's behind you and a little up. once it's in the air it leans after the ball
    { const b = balls.findLast(q => q.mine && q.hot), want = b && b.t > 0.15 ? 1 : 0; g.cam += (want - g.cam) * Math.min(1, dt * 3); const a = g.aim * 0.75, c = at(TEE - 4.3 * Math.cos(a), g.v - 4.3 * Math.sin(a) + 0.4), k = at(TEE + 34 * Math.cos(a), g.v + 34 * Math.sin(a)), tall = o < 1 ? 1 : 0; let L = [k.x, -2.6 - tall * 2.5, k.y]; if (b && g.cam > 0.01) { const q = at(b.x, b.y), f = g.cam * 0.45; L = [lerp(L[0], q.x, f), lerp(L[1], b.z, f), lerp(L[2], q.y, f)]; } env.cine = { pos: [c.x, 2.9, c.y], look: L, fov: clamp(2 * Math.atan(0.4 / o) * 180 / Math.PI, 36, 74) }; }
    const c = v => v * (0.3 + 0.7 * Math.abs(v)), sx = c(pad.on ? clamp((pad.rx || 0) + (pad.x || 0), -1, 1) : 0) + (keys.right ? 0.8 : 0) - (keys.left ? 0.8 : 0); turn(sx * dt * 0.42);
    const btn = !!(keys.fire || keys.punch || keys.hb || touch.fire || mouse_ || pad.on && (pad.gas > 0.5 || pad.punch)); g.wait -= dt;
    if (g.over) { g.over += dt; if (g.over > 1.2 && !g.told) { g.told = 1; HUD.toast(coarse() ? "swing for another bucket, or leave" : pad.on ? "rt for another bucket, y to leave" : "click for another bucket, e to leave", 6); } if (btn && !g.held && again()) return; g.held = btn; if (g.over > 9) stop(); return; }
    if (g.swing > 0) { g.swing += dt; if (g.swing > 0.2 && !g.hit) { g.hit = 1; hit(); } if (g.swing > 1) { g.swing = 0; g.hit = 0; g.p = 0; g.wait = 0.05; } }
    else if (g.hold) { const s = dt / lerp(1.9, 1.25, 1 - g.left / BALLS); g.p += s * g.up; if (g.p >= 1) { g.p = 1; g.up = -1; } if (g.p <= 0 && g.up < 0) { g.p = 0; g.up = 1; } if (!btn) { g.hold = false; g.swing = 0.001; } }
    else if (btn && !g.held && g.wait <= 0 && g.left > 0) { g.hold = true; g.p = 0; g.up = 1; }
    if (g) { g.held = btn; HUD.meter(Math.round(range(g.p) * 1.094) + " yards", g.p * 100, 0); if (!g.left && !g.swing && !balls.some(b => b.mine && b.hot)) finish(); }
  }
  const turn = d => { if (g && !g.swing) g.aim = clamp(g.aim + d, -0.42, 0.42); };

  // ---------------------------------------------------------------- your hands. a finger or the mouse on the picture turns you
  const fingers = new Map(), live = () => g && S.state === "play" && !HUD.mapOpen, eat = e => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); }; let mouse_ = false, mx = null;
  addEventListener("pointerdown", e => { if (!live() || !e.target.closest || !e.target.closest("#gl")) return; eat(e); if (e.pointerType === "mouse") { mouse_ = true; return; } fingers.set(e.pointerId, { x: e.clientX, far: 0, t: performance.now() }); }, true);
  addEventListener("pointermove", e => { if (!live()) { mx = null; return; } if (e.pointerType === "mouse") { if (mx !== null) turn((e.clientX - mx) / innerWidth * 0.95); mx = e.clientX; e.stopPropagation(); return; } const f = fingers.get(e.pointerId); if (!f) return; eat(e); const d = e.clientX - f.x; f.x = e.clientX; f.far += Math.abs(d); turn(d / Math.min(innerWidth, 700) * 0.6); }, true);
  for (const k of ["pointerup", "pointercancel"]) addEventListener(k, e => { if (e.pointerType === "mouse") { mouse_ = false; return; } const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (live() && g.over && f.far < 9) again(); }, true);
  addEventListener("blur", () => { mouse_ = false; });

  // ---------------------------------------------------------------- the swing. how far back is t: 0 is down at the ball, 1 is all the way up, and under zero is the follow through
  const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), HANDS = [[-1, [0.36, 1.5, 0.12]], [-0.45, [0.42, 1.15, 0.42]], [0, [0.03, 0.8, 0.4]], [0.5, [-0.5, 1.12, 0.36]], [1, [-0.42, 1.62, 0.04]]], HEAD = [[-1, [-0.35, 1.75, -0.45]], [-0.45, [1.3, 1.35, 0.55]], [0, [0.05, 0.05, 0.8]], [0.5, [-1.2, 1.6, 0.5]], [1, [0.35, 1.95, -0.42]]], on = (l, t) => { let i = 0; while (i < l.length - 2 && t > l[i + 1][0]) i++; return mix(l[i][1], l[i + 1][1], clamp((t - l[i][0]) / (l[i + 1][0] - l[i][0]), 0, 1)); };
  const swingAt = s => s <= 0 ? 0 : s < 0.2 ? lerp(1, 0, (s / 0.2) ** 1.6) : s < 0.45 ? -Math.sin((s - 0.2) / 0.25 * Math.PI / 2) : s < 0.75 ? -1 : lerp(-1, 0, (s - 0.75) / 0.25);
  function body(p, a, K, t) { const h = on(HANDS, t), f = h[0] * 0.4; p.club = t; BALLIN.pose(p, a, K, { clip: 0, q: 26, hq: 60, drop: 0.09, lean: lerp(0.36, 0.12, Math.min(1, Math.abs(t))), turn: -t * 0.75, wide: 0.5, stag: 0, look: 0.15, L: { p: [h[0] + 0.03, h[1] + 0.06, h[2]], n: [-0.9, -0.1, -0.3], f: [-0.25 + f, -0.6 + h[1] * 0.4, 0.7], curl: 1.9, q: 60 }, R: { p: [h[0] - 0.05, h[1] - 0.04, h[2]], n: [0.9, 0.1, -0.2], f: [0.25 + f, -0.6 + h[1] * 0.4, 0.7], curl: 1.9, q: 60 } }); }
  function pose(p, a, set, aim_, K) { if (!g) return BALLIN.pose(p, a, K, null); body(p, a, K, g.hold ? 0.25 + g.p * 0.75 : g.swing ? swingAt(g.swing) : 0); }

  // ---------------------------------------------------------------- the balls and the cart
  function fly(dt) {
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i]; b.t += dt; if (b.rest) { if ((b.rest += dt) > 25) balls.splice(i, 1); continue; } b.vz -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.hot && Math.abs(b.x - cart.u) < 1.5 && Math.abs(b.y - cart.v) < 1.5 && b.z < 2.3) { b.hot = 0; b.vx *= -0.3; b.vy *= -0.3; b.vz = 4; cart.hurt = 1; SFX.clank(...Object.values(at(b.x, b.y))); if (b.mine) score(CART, cart.u, cart.v); }
      // the net. it gives, and the ball drops
      for (const [k, lim, s] of [["x", TURF[1] - 0.3, 1], ["y", TURF[3] - 0.3, 1], ["y", TURF[2] + 0.3, -1]]) if (b.z < 15 && b[k] * s > lim * s && b[k] * s < lim * s + 3) { b[k] = lim; b["v" + k] *= -0.08; b.vx *= 0.3; b.vy *= 0.3; }
      if (b.z < 0.09) { b.z = 0.09; if (b.hot) { b.hot = 0; const r = RINGS.findIndex(([d, s], j) => Math.hypot(b.x - TEE - d, b.y - MIDV - s) < ringR(j)); if (b.mine) { if (r >= 0) { score(RINGS[r][2], b.x, b.y); const q = at(b.x, b.y), c = SPORTS.COLORS[r][1]; for (let k = 0; k < 14; k++) R3.puff({ x: q.x, y: q.y, z: 0.3, vx: rand(-3, 3), vy: rand(-3, 3), vz: rand(2, 6), life: 0.7, size: 0.22, grow: 0.4, r: c[0] * 2, g: c[1] * 2, b: c[2] * 2, a: 0.9 }); } else if (g && !g.over) { g.row = 0; if (Math.random() < 0.3) HUD.toast(pick(MISS), 1.8); } } }
        b.vz = Math.abs(b.vz) > 2 ? -b.vz * 0.32 : 0; const k = b.vz ? 0.55 : Math.exp(-dt * 2.4); b.vx *= k; b.vy *= k; if (!b.vz && Math.hypot(b.vx, b.vy) < 0.3) b.rest = 0.01; }
      if (b.mine && b.hot && (b.tr -= dt) < 0) { b.tr = 0.03; const q = at(b.x, b.y), k = 0.09 + Math.hypot(b.x - TEE, 4) * 0.004; R3.puff({ x: q.x, y: q.y, z: b.z, vx: 0, vy: 0, vz: 0, life: 0.7, size: k, grow: 0, r: 4, g: 1.5, b: 0.2, a: 0.8, add: 1 }); } if (balls.length > 40) balls.shift();
    }
  }
  const lane = t => [303 + 30 * Math.sin(t * 0.17), MIDV + 15 * Math.sin(t * 0.34 + 0.6)];
  function drive_(dt) { cart.hurt = Math.max(0, cart.hurt - dt * 1.2); cart.t += dt * (cart.hurt ? 0.3 : 1); const [u, v] = lane(cart.t), [x, y] = lane(cart.t + 0.05); cart.u = u; cart.v = v; cart.a = Math.atan2(x - u, -(y - v)); for (let i = balls.length - 1; i >= 0; i--) if (balls[i].rest > 2 && Math.hypot(balls[i].x - u, balls[i].y - v) < 1.6) balls.splice(i, 1); }

  hooks.step.push(dt => { if (S.state !== "play" || DEMO.on || STRESS.on) { if (g) stop(); return; } const [u, v] = uv(player); if (!g && Math.hypot(u - TEE, v - MIDV) > 170) { balls = []; return; } if (Math.abs(u - TEE) > 3 || Math.abs(v - MIDV) > 24) armed = true; drive_(dt); if (g) round(dt); fly(dt); });
  // ---------------------------------------------------------------- drawing it
  let M = null; const T = new THREE.Color();
  const make = () => { const mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }), { fade: 1 }), k = (f, n) => R3.inst(LETTERING.mold(f), mat, n, []), TL = [0.02, 0.33, 0.35], OR = [0.95, 0.3, 0.04], ST = [0.4, 0.42, 0.44], BK = [0.03, 0.03, 0.035];
    return { ball: k(({ blob }) => blob(0, 0, 0, 0.05, 0.05, 0.05, [1, 1, 0.96], 7, 5), 50), club: k(({ limb, blob }) => { limb([0, 0, 0.12], [0, 0, -0.2], 0.016, 0.013, BK, 5); limb([0, 0, -0.2], [0, 0, -1], 0.007, 0.006, [0.7, 0.72, 0.75], 5); blob(0.04, 0, -1, 0.065, 0.035, 0.05, BK, 8, 5); }, 6),
      spot: k(({ pile }) => { for (let i = 0; i < 24; i++) { const f = (j, r) => [Math.cos(j / 24 * TAU) * r, 0, Math.sin(j / 24 * TAU) * r]; pile.quad(f(i, 0.8), f(i + 1, 0.8), f(i + 1, 1), f(i, 1), [0, 1, 0], [3, 2.4, 0.3]); } }, 1), dash: k(({ box }) => box(0, 0, 0, 0.12, 0.01, 0.9, [1.6, 1.6, 1.5]), 14),
      cart: k(({ box, limb }) => { box(0, 0.35, 0, 1.3, 0.5, 2.2, TL); box(0, 0.6, 0.35, 1.2, 0.5, 0.5, BK); box(0, 0.25, -1.9, 2.4, 0.3, 0.8, OR); for (const x of [-0.62, 0.62]) for (const z of [-1, 1]) { limb([x - 0.1, 0.25, z * 0.75], [x + 0.1, 0.25, z * 0.75], 0.25, 0.25, BK, 10); limb([x, 0.8, z], [x, 2.05, z], 0.03, 0.03, ST, 5); } box(0, 2.05, 0, 1.4, 0.07, 2.3, OR); for (const x of [-0.65, 0.65]) for (let i = 0; i < 9; i++) limb([x, 0.8, -1 + i * 0.25], [x, 2.05, -1 + i * 0.25], 0.009, 0.009, ST, 3); for (let i = 1; i < 6; i++) { for (const x of [-0.65, 0.65]) limb([x, 0.8 + i * 0.21, -1], [x, 0.8 + i * 0.21, 1], 0.009, 0.009, ST, 3); for (const z of [-1, 1]) limb([-0.65, 0.8 + i * 0.21, z], [0.65, 0.8 + i * 0.21, z], 0.009, 0.009, ST, 3); } limb([0, 1, 0.1], [0, 1.45, 0.1], 0.2, 0.16, [0.8, 0.75, 0.2], 8); limb([0, 1.5, 0.1], [0, 1.72, 0.1], 0.11, 0.1, [0.6, 0.42, 0.3], 8); limb([0, 1.7, 0.1], [0, 1.78, 0.08], 0.13, 0.12, OR, 8); }, 1) }; };
  // the club goes from your hands to wherever the head ought to be. league.js uses it for everybody else on the mats
  const stick = (m, i, p, h, e) => { const a = BALLIN.out(p, h), b = BALLIN.out(p, e), dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = Math.hypot(dx, dy, dz) || 1; R3.place(m, i, a.x, a.y, a.z, Math.atan2(dx, -dy), Math.asin(clamp(dz / l, -1, 1)), 0, 1); };
  hooks.frame.push(() => {
    const [u, v] = uv(player), near = Math.hypot(u - TEE, v - MIDV) < 170; if (!near && !M) return; if (!M) M = make(); for (const k in M) M[k].count = 0;
    if (near) {
      const q = at(cart.u, cart.v); R3.place(M.cart, 0, q.x, q.y, 0.06, cart.a + (cart.hurt ? Math.sin(cart.hurt * 30) * 0.06 : 0)); M.cart.count = 1; const cam = env.cine ? env.cine.pos : [player.x, 0, player.y], put = (x, y, z) => { if (M.ball.count < 50) { const q = at(x, y), d = Math.hypot(q.x - cam[0], q.y - cam[2]); R3.place(M.ball, M.ball.count++, q.x, q.y, z, 0, 0, 0, clamp(d * 0.05, 1, 5)); } }; for (const b of balls) put(b.x, b.y, b.z);
      for (const p of [g && player, ...(window.LEAGUE ? LEAGUE.golfers : [])]) if (p && !p.off && !p.down && M.club.count < 6) { const t = p.club || 0; stick(M.club, M.club.count++, p, on(HANDS, t), on(HEAD, t)); }
      if (g && !g.over) { if (!g.swing || !g.hit) put(TEE, g.v, 0.13); const [x, y] = land(), a = g.aim; if (g.hold || g.swing) { const q = at(x, y); R3.place(M.spot, 0, q.x, q.y, 0.17, 0, 0, 0, 1.5 + range(g.p) * 0.012); M.spot.count = 1; } if (!g.swing) for (let i = 0; i < 14; i++) { const d = 5 + i * 6.5, q = at(TEE + Math.cos(a) * d, g.v + Math.sin(a) * d); if (TEE + Math.cos(a) * d < TURF[1]) R3.place(M.dash, M.dash.count++, q.x, q.y, 0.15, Math.PI / 2 + a, 0, 0, 1 + d * 0.012); } }
    }
    for (const k in M) R3.done(M[k]); if (g) { const t = g.over ? `${g.pts}  ·  best ${SAVE.golf || 0}` : `${g.pts}  ·  ${g.left} ${g.left === 1 ? "ball" : "balls"} left`; if (t !== wrote || el("score").textContent !== t) el("score").textContent = wrote = t; }
  });
  return { go, start, stop, body, swingAt, hit: (o) => balls.push({ z: 0.12, t: 0, tr: 0, hot: 1, ...o }), balls: () => balls, cart, BALLS, GOAL, range, get on() { return !!g; }, get game() { return g; } };
})();
