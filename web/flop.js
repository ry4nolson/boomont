// coming off a motorcycle, getting hit by a car, shot or blown up. there's no clip for any of it. a person turns into 13 dots tied together (hips, shoulders, head, elbows, hands, knees, feet) and the dots just fall:
// off the ground, off cars, off walls, dragging till they stop. then people.js asks where every bone ought to point. no two are the same, and nobody planned any of them.
// `flop` on somebody is all of that. `limp` keeps npc.js from walking them around in the middle of it. riders.js says who comes off and how hard, `ram` and `hurt` at the bottom say who falls for everything else.
// dots are [east, up, south] in meters, which is how three.js counts too.
"use strict";
const FLOP = (() => {
  const G = 15, REST = 0.55, GRIP = 8.5, all = [], F = FISTS;
  // the dots. L is their left, the same side people.json calls plus
  const HL = 0, HR = 1, SL = 2, SR = 3, HD = 4, EL = 5, ER = 6, WL = 7, WR = 8, KL = 9, KR = 10, FL = 11, FR = 12, N = 13, FAT = [0.11, 0.11, 0.1, 0.1, 0.115, 0.05, 0.05, 0.045, 0.045, 0.065, 0.065, 0.06, 0.06];
  // sitting on a bike: left, up from the seat, ahead
  const SEATED = [[0.11, 0, 0], [-0.11, 0, 0], [0.18, 0.46, 0.13], [-0.18, 0.46, 0.13], [0, 0.72, 0.22], [0.33, 0.27, 0.3], [-0.33, 0.27, 0.3], [0.31, 0.2, 0.54], [-0.31, 0.2, 0.54], [0.2, -0.1, 0.41], [-0.2, -0.1, 0.41], [0.2, -0.48, 0.2], [-0.2, -0.48, 0.2]];
  // on their feet: left, up from the ground, ahead
  const STANDING = [[0.11, 0.92, 0], [-0.11, 0.92, 0], [0.18, 1.39, 0], [-0.18, 1.39, 0], [0, 1.67, 0.03], [0.25, 1.14, -0.03], [-0.25, 1.14, -0.03], [0.27, 0.9, 0.07], [-0.27, 0.9, 0.07], [0.11, 0.49, 0.06], [-0.11, 0.49, 0.06], [0.11, 0.07, 0], [-0.11, 0.07, 0]];
  // what's tied to what: two dots, how far apart, how stiff
  const BONE = [[HL, HR, 0.22, 1], [SL, SR, 0.36, 1], [HL, SL, 0.475, 1], [HR, SR, 0.475, 1], [HL, SR, 0.552, 0.6], [HR, SL, 0.552, 0.6], [SL, HD, 0.33, 1], [SR, HD, 0.33, 1], [SL, EL, 0.26, 1], [SR, ER, 0.26, 1], [EL, WL, 0.25, 1], [ER, WR, 0.25, 1], [HL, KL, 0.44, 1], [HR, KR, 0.44, 1], [KL, FL, 0.44, 1], [KR, FR, 0.44, 1]];
  // no closer than this. it's what keeps somebody from folding up like a lawn chair
  const APART = [[HD, HL, 0.62], [HD, HR, 0.62], [HL, FL, 0.3], [HR, FR, 0.3], [SL, WL, 0.18], [SR, WR, 0.18], [SL, KL, 0.34], [SR, KR, 0.34], [KL, KR, 0.15], [FL, FR, 0.13], [WL, HL, 0.17], [WR, HR, 0.17], [WL, HR, 0.24], [WR, HL, 0.24], [EL, SR, 0.38], [ER, SL, 0.38], [WL, HD, 0.18], [WR, HD, 0.18]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  // off they go. o: x, y, z (the road), up (how high the seat is), a (which way the bike points), v (how they're moving), dv (what the crash did to the bike), hv (up), n (how hard), off (their bike, they get a head start on it), done
  function start(p, o) {
    const s = FOLK.hips(p) / 0.923, sin = Math.sin(o.a), cos = Math.cos(o.a), dl = Math.hypot(...o.dv), d = dl > 1 ? [o.dv[0] / dl, o.dv[1] / dl] : [-sin, cos], w = clamp(dl * 0.42, 2.5, 6.5) * rand(0.75, 1.25), tw = rand(-2.5, 2.5), q = [], v = [];
    for (const [l, h, f] of SEATED) {
      const x = (-cos * l + sin * f) * s, y = (-sin * l - cos * f) * s, H = h * s, k = x * d[0] + y * d[1]; q.push([o.x + x, o.z + o.up + H, o.y + y]);
      v.push([o.v[0] - d[0] * w * H - tw * y + rand(-0.7, 0.7), o.hv + w * k + rand(-0.7, 0.7), o.v[1] - d[1] * w * H + tw * x + rand(-0.7, 0.7)]);      // the bike stops and the top half doesn't, so they go over the bars. hit from behind it's the other way around
    }
    return loose(p, q, v, s, o);
  }
  function loose(p, q, v, s, o) {
    if (p.flop) end(p); const f = p.flop = { q, v, s, t: 0, calm: 0, n: o.n, off: o.off, g: o.z, bend: p.bend, done: o.done, flail: rand(5, 9), seed: Math.random() * 9, hit: 0, thud: 0, on: 0 };
    Object.assign(p, { down: 1, downT: 0, limp: 1, daze: 0, hop: 0, pose: 0, amp: 0, ko: undefined, bend: null, z: o.z, a: o.a }); if (!all.includes(p)) all.push(p); put(p, f); return f;
  }
  // where every dot is on somebody standing up, one leg ahead of the other
  function stood(s, sin, cos, step, each) { STANDING.forEach(([l, h, f], i) => { if (i >= FL) f += i === FL ? step : -step; else if (i >= KL) f += (i === KL ? step : -step) / 2; each(i, (-cos * l + sin * f) * s, (-sin * l - cos * f) * s, h * s); }); }
  // hit by something. v is what hit them: a car, a train, or only how fast (vx, vy) if it's the arm on an excavator.
  // whatever's lower than the hood goes with the car and the rest of them doesn't, so a car takes their legs out and they go up the hood. something tall and flat hits all of them at once and they fly.
  // that's only the first instant. the car's still coming, and bouncing off it is the same as bouncing off any other one
  function struck(p, v) {
    const s = FOLK.hips(p) / 0.923, sin = Math.sin(p.a), cos = Math.cos(p.a), V = Math.hypot(v.vx, v.vy) || 0.1, S = Math.min(V, 21) * 0.78, d = [v.vx / V, v.vy / V], z = p.z || 0, step = rand(-0.2, 0.2), q = [], vel = []; let x = p.x, y = p.y, H = 9, n = null, off = 0;
    if (v.len) {
      const b = BUMP.carBox(v), dx = x - b.x, dy = y - b.y, u = dx * b.c + dy * b.s, w = -dx * b.s + dy * b.c, go = -v.vx * b.s + v.vy * b.c, k = Math.sign(go), deep = b.hl - w * k;      // k is which end's leading, -1 the front, 1 backing up
      if (Math.abs(go) > 1 && deep < Math.abs(go) * 0.06 + 0.5) { const m = Math.max(0, Math.min(0.9, deep + 0.14)); x -= b.s * k * m; y += b.c * k * m; H = Math.max(0.6, roof(v, b.hl * 0.8 * k)); off = u / b.hw; n = [b.c * off * S * 0.2, b.s * off * S * 0.2]; }
      else { const e = Math.sign(u) || 1, out = Math.max(1.8, (v.vx * b.c + v.vy * b.s) * e); n = [b.c * e * out, b.s * e * out]; H = 0; }      // the side of it. that spins you around more than it throws you
    }
    const up = H === 0 ? 0.6 + S * 0.05 : H > 1.6 ? 0.8 + S * 0.11 : 0.6 + S * 0.2, tw = off * S * 0.25 + rand(-2, 2);
    stood(s, sin, cos, step, (i, X, Y, h) => {
      const k = (H === 0 ? 0.4 : h < H ? 1 : Math.max(0.25, 1 - (h - H) * 1.3)) * (i >= FL ? 0.75 : 1); q.push([x + X, z + (p.hop || 0) + h, y + Y]);
      vel.push([d[0] * S * k - tw * Y + (n ? n[0] : 0) + rand(-0.6, 0.6), up + rand(-0.5, 0.5), d[1] * S * k + tw * X + (n ? n[1] : 0) + rand(-0.6, 0.6)]);
    });
    return loose(p, q, vel, s, { z, a: p.a, n: V });
  }
  // shot: it hits them up high and their knees quit. (vx, vy) is the push.
  // blown up (`up` is how fast they leave the ground): everything goes at once and they go end over end
  function dropped(p, { vx, vy, up = 0 }) {
    const s = FOLK.hips(p) / 0.923, sin = Math.sin(p.a), cos = Math.cos(p.a), z = p.z || 0, S = Math.hypot(vx, vy) || 0.1, dx = vx / S, dy = vy / S, w = up ? rand(2, 4.5) * (Math.random() < 0.7 ? 1 : -1) : 0, tw = up ? rand(-3, 3) : rand(-1.6, 1.6), q = [], vel = [], hip = 0.92 * s;
    stood(s, sin, cos, rand(-0.2, 0.2), (i, X, Y, h) => {
      const k = up ? 1 : clamp(h / s - 0.35, 0.1, 1), bend = !up && i >= KL && i < FL ? 2.2 : 0, over = w * (h - hip), rise = -w * (X * dx + Y * dy), j = up ? 1 : 0.35; q.push([p.x + X, z + (p.hop || 0) + h, p.y + Y]);
      vel.push([vx * k + dx * over - tw * Y + sin * bend + rand(-j, j), up + rise + (up ? 0 : -0.8) + rand(-j, j), vy * k + dy * over + tw * X - cos * bend + rand(-j, j)]);
    });
    const f = loose(p, q, vel, s, { z, a: p.a, n: S }); if (!up) f.flail = 0.6; return f;      // nobody swings their arms around after that
  }
  // the game goes by where their hips are
  function put(p, f) { const h = mid(f.q[HL], f.q[HR]); f.x = p.x = h[0]; f.y = p.y = h[2]; p.z = f.g; p.hop = Math.max(0, h[1] - f.g - 0.3); if (p === player) { p.vx = (f.v[HL][0] + f.v[HR][0]) / 2; p.vy = (f.v[HL][2] + f.v[HR][2]) / 2; } }
  function end(p) { const i = all.indexOf(p); if (i >= 0) all.splice(i, 1); p.flop = null; p.limp = 0; p.daze = 0; p.hop = 0; if (p === player) { GAME.S.out = 0; GAME.S.hopV = 0; } }

  // ---------------------------------------------------------------- falling
  function tie(a, b, L, k) { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l = Math.hypot(x, y, z) || 1e-6, e = (l - L) / l * 0.5 * k; a[0] += x * e; a[1] += y * e; a[2] += z * e; b[0] -= x * e; b[1] -= y * e; b[2] -= z * e; }
  // knees go one way, and legs don't go all the way back or out to the side
  function joints(q, s, was) {      // it only moves them, it doesn't speed them up (`was` goes along). otherwise their own legs drive them down the road
    const nudge = (i, d, k) => { for (let e = 0; e < 3; e++) { q[i][e] += d[e] * k; was[i][e] += d[e] * k; } };
    const up = unit(sub(mid(q[SL], q[SR]), mid(q[HL], q[HR]))), left = unit(sub(q[HL], q[HR])), fwd = unit(cross(left, up));
    for (const [h, k, f, e] of [[HL, KL, FL, 1], [HR, KR, FR, -1]]) {
      const c = unit(cross(sub(q[f], q[h]), left)), m = mid(q[h], q[f]), o = dot(sub(q[k], m), c) - 0.03 * s; if (o < 0) { nudge(k, c, -o * 0.5); nudge(h, c, o * 0.25); nudge(f, c, o * 0.25); }
      const t = sub(q[k], q[h]), b = dot(t, fwd) + 0.14 * s, w = dot(t, left) * e; if (b < 0) { nudge(k, fwd, -b * 0.4); nudge(h, fwd, b * 0.4); } const over = w < -0.06 * s ? w + 0.06 * s : w > 0.3 * s ? w - 0.3 * s : 0; if (over) { nudge(k, left, -over * e * 0.4); nudge(h, left, over * e * 0.4); }
    }
  }
  // how high a car is right there. v is how far back from the middle
  function roof(c, v) { if (c.fell) return 0.42; if (c.ht > 2.15) return c.ht; const k = v / c.len; return c.ht * (k < -0.2 ? 0.62 : c.type === "pickup" && k > 0.08 ? 0.62 : k > 0.36 ? 0.7 : 1); }
  function step1(p, f, dt, boxes) {
    const { q, v, s } = f, was = q.map(e => e.slice()), rose = v.reduce((n, V) => n + V[1], 0) / N, arms = f.t < 1.1 && f.on < 0.12 ? 1 : 0;
    for (let i = 0; i < N; i++) { v[i][1] -= G * dt; if (arms && i > 4) { const k = f.flail * (i > 8 ? 2.4 : 3.6), w = f.t * f.flail * 1.7 + i * 2.1 + f.seed; v[i][0] += Math.sin(w) * k * dt; v[i][1] += Math.cos(w * 1.1) * k * dt; v[i][2] += Math.sin(w * 0.9 + 2) * k * dt; } for (let e = 0; e < 3; e++) q[i][e] += v[i][e] * dt; }
    for (let it = 0; it < 7; it++) {
      for (const [a, b, L, k] of BONE) tie(q[a], q[b], L * s, k); for (const [a, b, L] of APART) { const A = q[a], B = q[b]; if (Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) < L * s) tie(A, B, L * s, 0.7); } joints(q, s, was);
      for (let i = 0; i < N; i++) if (q[i][1] < f.g + FAT[i] * s) q[i][1] = f.g + FAT[i] * s;
    }
    let lift = 0;      // cars are a box with a lower one on the front. come in high and they end up on the hood, otherwise it's the door
    for (const b of boxes) for (let i = 0; i < N; i++) {
      const c = b.car, r = FAT[i] * s, P = q[i], x = P[0] - b.x, y = P[2] - b.y, u = x * b.c + y * b.s, w = -x * b.s + y * b.c, U = b.hw + r - Math.abs(u), W = b.hl + r - Math.abs(w); if (U <= 0 || W <= 0) continue; const T = (c.z || 0) + roof(c, w) + r - P[1]; if (T <= 0 || b.fast && P[1] < (c.z || 0) + 0.42) continue;      // flat on the road with a car coming, it goes over them
      const most = Math.max(0.05, (Math.hypot(...v[i]) + b.v) * dt * 1.3), m = Math.min(T, U, W); if (m === T) { P[1] += Math.min(T, most); lift = Math.max(lift, 1.5 + b.v * 0.25); const e = 2.5 * dt * dt * (U < W ? Math.sign(u) : 0), o = 2.5 * dt * dt * (U < W ? 0 : Math.sign(w)); P[0] += (e * b.c - o * b.s) * 6; P[2] += (e * b.s + o * b.c) * 6; f.on = Math.max(f.on, 0.1); continue; } const e = Math.min(m, most), [n, o] = m === U ? [Math.sign(u) * b.c, Math.sign(u) * b.s] : [-Math.sign(w) * b.s, Math.sign(w) * b.c]; P[0] += n * e; P[2] += o * e; if (m > 0.02 && i < 5) knock(p, f, b.v + Math.hypot(...v[i]));      // nobody stays up there, they slide off
    }
    let touch = 0; for (let i = 0; i < N; i++) {
      const V = v[i], fall = V[1]; for (let e = 0; e < 3; e++) V[e] = clamp((q[i][e] - was[i][e]) / dt, -24, 24); if (q[i][1] > f.g + FAT[i] * s + 0.012) continue; touch++;
      if (i < 5 && fall < -2.6) { knock(p, f, -fall); if (!f.hit) f.hit = 1; } if (fall < -2.2) V[1] = -fall * (i < 5 ? 0.3 : 0.2); const h = Math.hypot(V[0], V[2]), k = Math.max(0, 1 - GRIP * dt / (h || 1)); V[0] *= k; V[2] *= k;      // pavement
    }
    // the longer they've been down the less they've got left in them
    const a = [0, 0, 0]; for (const V of v) for (let e = 0; e < 3; e++) a[e] += V[e] / N; if (lift && a[1] > Math.max(lift, rose)) { const d = a[1] - Math.max(lift, rose); a[1] -= d; for (const V of v) V[1] -= d; }      // a car going under them lifts them. it isn't a trampoline
    const stiff = Math.exp(-dt * (touch ? 1.5 + Math.min(14, f.on * 7) : 0.35)); for (const V of v) for (let e = 0; e < 3; e++) V[e] = a[e] + (V[e] - a[e]) * stiff; f.on = touch ? f.on + dt : Math.max(0, f.on - dt * 2);
  }
  function knock(p, f, n) { if (n < 2.4 || f.t - f.thud < 0.16) return; f.thud = f.t; SFX.thud(p.x, p.y); if (n > 4) for (let i = 0; i < 4; i++) R3.puff({ x: p.x + rand(-0.4, 0.4), y: p.y + rand(-0.4, 0.4), z: p.z + 0.15, vx: rand(-1, 1), vy: rand(-1, 1), vz: rand(0.2, 0.8), life: 0.7, size: 0.25, grow: 1.1, r: 0.55, g: 0.5, b: 0.42, a: 0.32, drag: 1.5 }); }
  const shift = (f, x, y) => { for (const P of f.q) { P[0] += x; P[2] += y; } }, turn = (f, x, y) => { for (const V of f.v) { const n = V[0] * x + V[2] * y; if (n < 0) { V[0] -= n * x * 1.3; V[2] -= n * y * 1.3; } } };
  function fall(p, f, dt) {
    f.t += dt; const h = mid(f.q[HL], f.q[HR]), c = mid(f.q[SL], f.q[SR]);
    const g = groundAt(h[0], h[2], Math.max(f.g, h[1] - 0.5)); if (g.z < f.g - 0.02 || g.z < f.g + 0.7) f.g = g.z < f.g ? Math.max(g.z, Math.min(f.g, h[1] - 0.3)) : g.z;
    // walls, and whatever's sticking up that isn't going anywhere
    for (const P of [h, c, f.q[HD]]) { const b = P[1] < f.g + 5 && buildingAt(P[0], P[2]); if (b) { const [x, y, pen] = GAME.pushOut(P[0], P[2], b.p); if (pen < 3) { knock(p, f, Math.hypot(f.v[HL][0], f.v[HL][2])); shift(f, x * (pen + 0.05), y * (pen + 0.05)); turn(f, x, y); } break; } }
    for (const e of BUMP.near(c[0], c[2], 0.6)) if (!e.soft && e.z1 > c[1] && e.z0 < c[1]) { const r = BUMP.round(c[0], c[2], 0.2, e); if (r && r[2] < 0.6) { knock(p, f, Math.hypot(f.v[SL][0], f.v[SL][2])); shift(f, r[0] * r[2], r[1] * r[2]); turn(f, r[0], r[1]); } }
    const boxes = []; for (const o of NPC.near(h[0], h[2], 9)) if (!o.isPed && !o.gone && (o !== f.off || f.t > 0.45) && Math.abs((o.z || 0) - f.g) < 2.5) { const V = Math.hypot(o.vx, o.vy); boxes.push({ ...BUMP.carBox(o), car: o, v: V, fast: V > 1.5 }); }
    const n = Math.max(1, Math.ceil(dt * 100)); for (let i = 0; i < n; i++) step1(p, f, dt / n, boxes);
    const m = [0, 0, 0]; for (const V of f.v) for (let e = 0; e < 3; e++) m[e] += V[e] / N; const go = Math.hypot(...m); f.calm = go < REST && f.on > 0.2 ? f.calm + dt : 0; put(p, f); const sp = Math.hypot(f.v[HL][0], f.v[HL][2]);
    if (f.on > 0.03 && sp > 3 && Math.random() < dt * 22) R3.puff({ x: p.x, y: p.y, z: p.z + 0.12, vx: f.v[HL][0] * 0.2, vy: f.v[HL][2] * 0.2, vz: 0.3, life: 0.8, size: 0.22, grow: 0.9, r: 0.55, g: 0.5, b: 0.42, a: 0.25, drag: 1.5 });
    if (f.hit === 1) { f.hit = 2; if (f.done) { p.down = 0; f.done(p, f); p.down = 1; } }
    const low = h[1] < f.g + 0.5; if (low && f.calm > 0.12 || h[1] < f.g + 0.8 && f.calm > 0.5 || low && (f.t > 5 || p === player && p.hp > 0 && f.on > 0.3 && go < 1.4) || f.t > 9) { f.still = 1; p.hop = 0; if (p.hp <= 0) { p.limp = 0; return; } f.lie = p === player ? 0.2 : rand(0.4, 1.8); }      // you get up quicker than they do
  }
  // face up they sit up and stand. face down they get their hands under them. either way it starts from however they ended up (`floor` in fists.js)
  function rise(p, f) {
    const { q } = f, h = mid(q[HL], q[HR]), c = mid(q[SL], q[SR]), up = sub(c, h), fwd = cross(sub(q[HL], q[HR]), up), k = fwd[1] < 0 ? 1 : -1; f.yaw = Math.atan2(up[0] * k, -up[2] * k); f.prone = k > 0; f.up = 1; p.a = f.yaw;
  }
  function step(dt) {
    for (const p of [...all]) {
      const f = p.flop, me = p === player; if (!f) { if ((p.daze -= dt) <= 0) end(p); else if (me) { GAME.S.out = GAME.S.dead ? 0 : 1; p.vx = p.vy = 0; } continue; }
      // they got moved, put in a car, woke up at the hospital, or landed in the river
      if (me ? !p.down || p.hidden || car !== p || GAME.S.up || GAME.S.busted : !people.includes(p)) { end(p); continue; } const wet = f.t > 0.1 && p.hop < 0.3 && sinksAt(p.x, p.y, p.z || 0); if (wet && p.hp > 0) { SFX.splash(p.x, p.y); p.down = 0; end(p); continue; }
      if (me) { GAME.S.out = 1; GAME.S.hopV = 0; if (Math.hypot(p.x - (f.q[HL][0] + f.q[HR][0]) / 2, p.y - (f.q[HL][2] + f.q[HR][2]) / 2) > 3) { p.down = 0; end(p); continue; } }
      if (!f.still) { fall(p, f, dt); continue; } if (p.hp <= 0 || me && GAME.S.dead) { if (!me) all.splice(all.indexOf(p), 1); continue; }
      if ((f.lie -= dt) > 0) continue; if (!f.up) { rise(p, f); f.lie = 0.07; continue; }      // a couple of frames facing the new way before they move
      p.down = 0; p.flop = null; p.bend = f.bend; p.daze = me ? 0.95 : F.UP; if (me) { p.vx = p.vy = 0; GAME.S.ouch = performance.now() + 1600; }      // nobody gets run over again while they're still getting up
    }
  }
  hooks.step.push(step);

  // ---------------------------------------------------------------- where the bones go
  // same as everything else in people.js: every bone's own turn, from standing with their arms out
  const LEFT = [1, 0, 0], UP = [0, 1, 0], DOWN = [0, -1, 0], POINT = F.turn(0.55, 0, 0);
  function pose(p, a, setQ, { T, P, h }) {
    const f = p.flop, s = Math.sin(p.a), c = Math.cos(p.a), q = f.q.map(e => { const x = e[0] - f.x, y = e[2] - f.y; return [-c * x - s * y, e[1] - f.g - (p.hop || 0), s * x - c * y]; }), J = P.J, K = F.SIZE * (p.tall || 1), k0 = J[1] / FOLK.data.hips, put_ = (b, r) => setQ(b, ...r);
    const hip = mid(q[HL], q[HR]), up = unit(sub(mid(q[SL], q[SR]), hip)), hl = sub(q[HL], q[HR]), sl = sub(q[SL], q[SR]), at = k => F.onto(UP, LEFT, up, hl.map((v, e) => v / 0.22 * (1 - k) + sl[e] / 0.36 * k)), R = at(0), C = at(1); put_(0, R); put_(1, at(0.33)); put_(2, at(0.67)); put_(3, C); put_(6, C); put_(11, C);
    const nk = F.onto(UP, LEFT, unit(sub(q[HD], mid(q[SL], q[SR]))), sl); put_(4, nk); put_(5, nk);
    for (const [b, S, E, W, k] of [[6, SL, EL, WL, 1], [11, SR, ER, WR, -1]]) { const u = unit(sub(q[E], q[S])), w = unit(sub(q[W], q[E])), x = cross(u, w), y = F.spun(C, 0, 1, 0), g = x.map((v, e) => -v * k + y[e] * 0.12), r = [k, 0, 0], lo = F.onto(r, UP, w, g); put_(b + 1, F.onto(r, UP, u, g)); put_(b + 2, lo); put_(b + 3, lo); put_(b + 4, F.mul(lo, [0, 0, Math.sin(-k * 0.3), Math.cos(0.3)])); }
    const side = F.spun(R, 1, 0, 0); for (const [b, H, k, e] of [[16, HL, KL, FL], [20, HR, KR, FR]]) { const u = unit(sub(q[k], q[H])), w = unit(sub(q[e], q[k])), x = cross(u, w), g = x.map((v, i) => v + side[i] * 0.25), lo = F.onto(DOWN, LEFT, w, g), foot = F.mul(lo, POINT); put_(b, F.onto(DOWN, LEFT, u, g)); put_(b + 1, lo); put_(b + 2, foot); put_(b + 3, foot); }
    // their hips go where the dots' hips are, and nothing goes through the road
    const o = F.spun(R, (J[48] + J[60]) / 2 - J[0], (J[49] + J[61]) / 2 - J[1], (J[50] + J[62]) / 2 - J[2]); for (let e = 0; e < 3; e++) h[e] = (hip[e] / K - o[e] - J[e]) / k0; const low = F.lowest(T, P, h, k0) + (p.hop || 0) / K; if (low < 0) h[1] -= low / k0;
    a.clip = "die"; a.t = 9; a.mix = 1; a.up_ = 0; a.spun = 0; a.v = 0; a.flat = 0; a.prone = !!f.prone; a.q.set(T); a.h = [...h];
  }
  // ---------------------------------------------------------------- who falls
  // game.js sends everybody who gets hurt through here. `harm` is its half: the damage, the blood, the stars.
  // anybody can get knocked over and get back up except the ones with a job to do: bands, missions, the crew. those hold their spot till it's bad enough to put them down for good. spade never goes flying, he gets the plain fall
  const held = p => p.perch || p.wade || p.float || p === player && (GAME.S.mount || GAME.S.swim), busy = p => p.mission || p.gig || p.rig || p.crew || p.alien || !(p.walk || p.cop || p.job === "shop" || p.job === "mow");
  const slow = me => { if (me && GAME.S.dead) GAME.S.slow = 0.7; return me && CREW.no(); };      // slow enough to enjoy it, not so slow you never land
  // whatever kills them drops them. `up` is an explosion, that one throws people it didn't kill too
  function hurt(harm, p, n, dx, dy, by, up) {
    const { hp, x, y, a, down } = p, me = p === player, c = me && car !== player ? car : null, cx = c ? c.vx * 0.6 : 0, cy = c ? c.vy * 0.6 : 0; harm(p, n, dx, dy, by); if (down || p.flop || p.hp >= hp || held(p) || me && car !== player) return;
    if (p.hp > 0 && (up < 3 || !me && busy(p)) || slow(me)) return; if (!me) { p.x = x; p.y = y; } p.a = a; const k = up ? 1 : 0.38; dropped(p, { vx: dx * k + cx, vy: dy * k + cy, up });
  }
  // something with wheels. true if it took them off their feet
  function ram(harm, p, v, n, by) {
    const { hp, x, y } = p, me = p === player, sp = Math.hypot(v.vx, v.vy); harm(p, n, v.vx, v.vy, by); SFX.thud(p.x, p.y); if (p.hp >= hp || held(p)) return false;
    if (p.hp > 0 && (me ? sp < 5 : sp < 4 || busy(p)) || slow(me)) return false; p.x = x; p.y = y; struck(p, v); return true;
  }
  return { start, struck, dropped, hurt, ram, end, pose, all };
})();
