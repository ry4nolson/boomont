// 18 wheelers, and everything else in town that's got a trailer behind it. shows up after the title.
// a trailer's an entry in `cars` like anything else, so it gets drawn, hit and driven around the same as a car. t.rig is what's pulling it, and rig on whatever's pulling is the trailer.
// it isn't on a leash. the wheels roll the way they're pointed and the front goes wherever the hitch goes, which is all a trailer is. that one rule gets you the swing, cutting the corner, and jackknifing it backwards
"use strict";
const TOW = window.TOW = (() => {
  const P = PART, SEMI = ["tbox", "tbox", "ttank", "tpipe", "tscrap"], SMALL = ["tboat", "tboat", "tjet", "tjunk", "tjunk"], PULLS = { pickup: 0.16, lifted: 0.16, jacked: 0.14, f409: 0.34, suv: 0.08 }, KINDS = ["tbox", "ttank", "tpipe", "tscrap", "tboat", "tjet", "tjunk"];
  const FOLD = { big: 1.35, small: 1.15 };      // as far as it bends before it's up against the truck
  const hitch = v => v.spec.big ? 1.9 : v.len / 2 + 0.1, ball = v => { const h = hitch(v); return [v.x - Math.sin(v.a) * h, v.y + Math.cos(v.a) * h, (v.z || 0) - Math.tan(v.nose || 0) * h]; }, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const pole = t => t.spec.tow.pin + t.spec.tow.axle, limit = v => v.spec.big ? FOLD.big : FOLD.small, driven = v => v.mode === "lane" || v.mode === "lot";
  let ready = false;

  // ---------------------------------------------------------------- hooking up
  // straight out behind it, or wherever it's pointed if you say
  function line(t, v, a = v.a) { const [px, py] = ball(v), n = pole(t); t.a = a; t.ax = px - Math.sin(a) * n; t.ay = py + Math.cos(a) * n; t.slip = 0; t.az = v.z || 0; rest(t, v, 1); t.vx = v.vx; t.vy = v.vy; mark(t); }
  function make(v, kind) { const t = makeVehicle(kind, v.x, v.y, v.a, { mode: "towed", lock: 0 }); link(v, t); line(t, v); return t; }
  function link(v, t) { v.rig = t; t.rig = v; t.mode = "towed"; t.keep = v.keep; t.parked = null; t.vz = t.air = 0; t.away = v.away; }
  // it's on its own now. it rolls to a stop like any car with nobody in it, and somebody has to go around it
  let lost = 0;
  function loose(v, why) { const t = v.spec.tow ? v : v.rig, c = t && t.rig; if (!c) return; c.rig = t.rig = null; t.mode = "free"; t.keep = 0; t.offT = 4; t.idle = 0; t.hop = undefined; if (why && !t.away) { SFX.crash(t.x, t.y, 8); GAME.sparks(...ball(c), 14); if (c === car) HUD.toast(lost++ ? "there goes the trailer" : "there goes the trailer. back up to it and it hooks back on.", 3.6); } }
  function gone(t) { const i = cars.indexOf(t); if (i >= 0) cars.splice(i, 1); t.gone = 1; if (t.rig) { t.rig.rig = null; t.rig = null; } }
  const mark = t => { t.qx = t.x; t.qy = t.y; t.qvx = t.vx; t.qvy = t.vy; t.qa = t.av = 0; };

  // ---------------------------------------------------------------- the bend
  // the front goes to the hitch, and the wheels get dragged toward it the only way they roll. back is how far it just went backwards, most is where whoever's driving quits before it folds up
  function bend(t, v, back, most = 9) {
    const [px, py] = ball(v), n = pole(t); let a = Math.atan2(px - t.ax, -(py - t.ay)), k = angDiff(a, v.a);
    if (back > 0) k *= Math.exp(-back / n * (v === car ? 1.9 : 1.1));      // backing up a trailer is miserable, so it wants to straighten out some on its own
    most = Math.min(most, limit(v)); k = clamp(k, -most, most); a = v.a + k; t.a = angDiff(a, 0); t.ax = px - Math.sin(a) * n; t.ay = py + Math.cos(a) * n; t.x = px - Math.sin(a) * t.spec.tow.pin; t.y = py + Math.cos(a) * t.spec.tow.pin;
  }
  // how high it sits: the wheels on whatever's under them, the front on the hitch
  function rest(t, v, dt) {
    const g = groundAt(t.ax, t.ay, t.az).z, h = g < 0.5 ? kerbAt(t.ax, t.ay) * CURB : 0, to = g + h; t.hop ??= 0; if (t.az > to + 0.25) { t.fall = (t.fall || 0) - 9.81 * dt; t.az = Math.max(to, t.az + t.fall * dt); if (t.az === to) { if (t.fall < -4) SFX.crash(t.ax, t.ay, Math.min(7, -t.fall)); t.fall = 0; } } else { t.fall = 0; t.az += (to - t.az) * Math.min(1, dt * 14); }
    const [, , pz] = ball(v), n = pole(t), hop = v.hop || 0; t.z = lerp(t.az, pz + hop, t.spec.tow.axle / n); t.nose = Math.atan((pz + hop - t.az) / n); t.air = 0; t.sinking = v.sinking;
  }
  const same = (t, v) => { t.brake = v.brake; t.sig = v.sig; t.lamp = v.driver ? v.lamp ?? v.lit : undefined; t.boss = v.driver && !v.dead ? 1 : 0; };

  // somebody in traffic with one behind them. rust drives the truck. if the trailer would've ended up in somebody, the truck doesn't get to take the step
  const olds = new WeakMap();
  function lane(v, dt, run) {
    const t = v.rig; let was = olds.get(v); if (!was) olds.set(v, was = {}); for (const k in v) was[k] = v[k]; const T = [t.x, t.y, t.a, t.ax, t.ay], then = BUMP.carBox(t, t.x, t.y, t.a, -0.05); NPC.quick.keep(v); run();
    if (!t.rig || v.gone || v.mode !== "lane") return; const f = (v.x - was.x) * Math.sin(v.a) - (v.y - was.y) * Math.cos(v.a); push(t, v, dt); bend(t, v, -f, f < 0 ? Math.max(0.9, Math.abs(angDiff(T[2], was.a))) : 9); let by = null; const now = BUMP.carBox(t, t.x, t.y, t.a, -0.05);
    if (!(t.ghost > 0)) for (const o of NPC.near(t.x, t.y, 12)) { if (o === t || o === v || o.isPed || o.gone || Math.abs((o.z || 0) - t.z) > 2) continue; const b = BUMP.carBox(o, o.x, o.y, o.a, -0.05), h = BUMP.over(now, b); if (!h) continue; const h0 = BUMP.over(then, b); if (!h0 || h[2] > h0[2] + 0.0005) { by = o; break; } }
    if (by) {
      Object.assign(v, was, { brake: 1 }); NPC.quick.undo(v); [t.x, t.y, t.a, t.ax, t.ay] = T; v.v = v.vx = v.vy = 0; t.held = (t.held || 0) + dt;
      if (t.held > 3) { const by_ = by.spec.tow && by.rig || by, stuck = !driven(by_) && by_ !== car; if (stuck && t.held < 9) { v.stuck = Math.max(v.stuck || 0, 1); } else if (NPC.hiddenSpot(v.x, v.y, 6) && NPC.hiddenSpot(t.x, t.y, 8)) v.gone = 1; else if (by_ !== car && driven(by_)) { t.ghost = 2; BUMP.stats.ghost++; t.held = 0; } }
    } else t.held = Math.max(0, (t.held || 0) - dt * 0.5);
    if (t.ghost > 0) t.ghost -= dt; if (((t.posts = (t.posts || 0) + 1) & 7) === 0) for (const e of BUMP.near(t.x, t.y, t.len / 2)) if (!e.solid && !e.tree && e.z1 > t.z + 0.15 && e.z0 < t.z + t.ht && BUMP.over(BUMP.carBox(t), e)) BUMP.knock(e, v.vx, v.vy);
    roll(t, T[0], T[1], dt); rest(t, v, dt); same(t, v); mark(t); NPC.quick.moved(t); t.did = NPC.clock;
  }
  function roll(t, x, y, dt) { const m = 1 / Math.max(dt, 1e-4); t.vx = clamp((t.x - x) * m, -60, 60); t.vy = clamp((t.y - y) * m, -60, 60); }
  // whatever ran into it since last time (game.js moves it and changes its speed, like any car). sideways swings it around the hitch, longways goes through to the truck
  function push(t, v, dt) {
    const fx = Math.sin(t.a), fy = -Math.cos(t.a), dx = t.x - t.qx, dy = t.y - t.qy, ux = t.vx - t.qvx, uy = t.vy - t.qvy, al = dx * fx + dy * fy, la = -dx * fy + dy * fx, ua = ux * fx + uy * fy, ul = -ux * fy + uy * fx, k = t.mass_ || t.spec.mass / (t.spec.mass + v.spec.mass), n = pole(t);
    if (!driven(v) && (Math.abs(al) > 1e-4 || Math.abs(ua) > 0.01)) { v.x += fx * al; v.y += fy * al; v.vx += fx * ua * k; v.vy += fy * ua * k; }
    t.slip = clamp((t.slip || 0) + ul * 0.9 + (t.av || 0) * n * 0.25, -9, 9); const side = la * 1.3 + t.slip * dt; t.ax -= fy * side; t.ay += fx * side; t.slip *= Math.exp(-3.5 * dt); if (Math.abs(t.slip) < 0.02) t.slip = 0;
  }
  // yours, or anybody's that isn't on a line we drew. this one hits walls
  function drag(t, v, dt) {
    if (Math.hypot(v.x - (t.vx0 ?? v.x), v.y - (t.vy0 ?? v.y)) > 5) { line(t, v); t.vx0 = v.x; t.vy0 = v.y; return; }      // it got picked up and set down somewhere else
    push(t, v, dt); const ox = t.qx, oy = t.qy, f = (v.x - (t.vx0 ?? v.x)) * Math.sin(v.a) - (v.y - (t.vy0 ?? v.y)) * Math.cos(v.a), over = Math.abs(angDiff(t.a, v.a)) > limit(v) - 0.02; bend(t, v, -f);
    if (!v.away) for (let it = 0; it < 3; it++) {
      if (!it) roll(t, ox, oy, dt); const x = t.x, y = t.y, vx = t.vx, vy = t.vy, a = t.a; t.av = 0; GAME.hitWalls(t); if (!it) { GAME.hitProps(t); if (!t.rig) return; if (t.z > 0.5) GAME.hitRails(t, ox, oy, dt); } t.a = a;
      const dx = t.x - x, dy = t.y - y, ux = t.vx - vx, uy = t.vy - vy, fx = Math.sin(a), fy = -Math.cos(a), al = dx * fx + dy * fy, la = -dx * fy + dy * fx, ua = ux * fx + uy * fy, turn = Math.abs(t.av || 0) * 0.2; if (Math.abs(al) + Math.abs(la) + Math.abs(ua) < 1e-5) break;
      const fold = Math.abs(angDiff(a, v.a)) > limit(v) - 0.03 ? 0.8 : 0.22; v.x += fx * al - fy * la * fold; v.y += fy * al + fx * la * fold; const k = clamp(t.spec.mass / (t.spec.mass + v.spec.mass) + 0.15, 0, 0.95); v.vx += fx * ua * k; v.vy += fy * ua * k; if (Math.abs(la) > 0.001) { v.vx *= 1 - Math.min(0.03, turn + 0.004); v.vy *= 1 - Math.min(0.03, turn + 0.004); }
      const side = la * 1.35; t.ax -= fy * side; t.ay += fx * side; bend(t, v, 0);
    }
    // all the way folded and still backing up: it's a wall now
    if (over && f < 0) { v.vx *= Math.exp(-6 * dt); v.vy *= Math.exp(-6 * dt); }
    if (f < 0 && (v.speedF || 0) < -5.5) { const k = Math.exp(-2.5 * dt); v.vx *= k; v.vy *= k; }      // nobody backs one of these up fast
    roll(t, ox, oy, dt); t.vx0 = v.x; t.vy0 = v.y; rest(t, v, dt); same(t, v); mark(t); t.speedF = v.speedF;
  }

  // ---------------------------------------------------------------- getting hurt
  // a good enough hit breaks it off the truck. a tanker does what you'd think
  function hurt(t, n) { if (t.dead || t.away) return; t.hp -= n; const v = t.rig; if (t.type === "ttank" && t.hp <= 0) { if (!t.burn) { t.burn = 2.5; if (v === car) HUD.toast("that's a tanker. it's on fire. go."); } if (v) loose(t); return; } if (t.hp <= 0) t.hp = 1; if (v && (n > 16 || t.hp <= 1) && !v.away) loose(t, 1); }
  // back something up to one that's sitting there and it hooks right on
  function grab(v) {
    if (v.rig || v.dead || !(v.spec.big || PULLS[v.type]) || Math.hypot(v.vx, v.vy) > 4) return; const [x, y] = ball(v);
    for (const t of NPC.near(x, y, 12)) { if (!t.spec || !t.spec.tow || t.rig || t.dead || t.burn || t.offT > 0 || t.away || !!v.spec.big !== SEMI.includes(t.type) || Math.abs(angDiff(t.a, v.a)) > 0.9 || Math.abs((t.z || 0) - (v.z || 0)) > 1) continue; const p = t.spec.tow.pin; if (Math.hypot(t.x + Math.sin(t.a) * p - x, t.y - Math.cos(t.a) * p - y) > 1.1) continue; link(v, t); line(t, v, t.a); t.vx0 = v.x; t.vy0 = v.y; SFX.door(x, y); HUD.toast("hooked up"); return; }
  }
  hooks.step.push(dt => {
    if (car !== player) grab(car); for (const v of cars) if (v.rig && !v.spec.tow && !cars.includes(v.rig)) { v.rig.rig = null; v.rig = null; if (v !== car && !v.keep && !v.away) v.gone = 1; }      // something cleared the street and got half of it. the rest goes too
    for (let i = cars.length - 1; i >= 0; i--) {
      const t = cars[i]; if (!t || !t.spec.tow) { if (t && t.away && ready) theirs(t); continue; } if (t.offT > 0) t.offT -= dt; const v = t.rig; if (!v) continue;
      if (v.gone || !cars.includes(v)) { gone(t); continue; } t.keep = v === car || v.keep || v.away ? 1 : 0; if (v.half || v.pit || v.float || v.trip) { loose(t); continue; } if (v.mode === "lane" && t.did === NPC.clock) continue; drag(t, v, dt);
    }
  });
  // a friend's. their phone says what kind it is and ours pulls it around
  function theirs(v) { const k = KINDS[(v.pulls || 0) - 1], t = v.rig; if (t && t.type !== k) gone(t); if (k && !v.rig) cars.push(make(v, k)); }

  // ---------------------------------------------------------------- traffic
  // the big ones are on the interstate mostly, and around the refinery and the port. most of the rest of town only sees one now and then
  const WORK = [[1200, 920, 620], [1200, 1860, 780]], much = r => { const k = [0.13, 0.1, 0.05, 0.03][r.c] || 0; if (!k) return 0; if (env.tows) return env.tows; const x = r.p[0], y = r.p[1]; return k * (WORK.some(w => Math.hypot(x - w[0], y - w[1]) < w[2]) ? 2.2 : 1); };
  const pick_ = r => ready && !env.noTow && Math.random() < much(r) ? "hauler" : null;
  // about to go on the road. comes back with the trailer, null for no trailer, or false if there isn't room for it
  function fit(v) {
    if (!ready || env.noTow || v.wild) return null; const kind = v.spec.big ? pick(SEMI) : !v.nuts && Math.random() < (PULLS[v.type] || 0) ? pick(SMALL) : null; if (!kind) return null;
    const t = make(v, kind), b = BUMP.carBox(t, t.x, t.y, t.a, 1); if (cars.some(o => o !== v && D(o, t) < 16 && BUMP.over(b, BUMP.carBox(o)))) { v.rig = null; return false; } return t;
  }

  // ---------------------------------------------------------------- what they look like
  const tint = h => { const k = s => Math.round(Math.sqrt(Math.pow((h >> s & 255) / 255, 2.2)) * 31); return 100 + k(16) * 1024 + k(8) * 32 + k(0); };      // any color, packed into a part number. same as carkinds.js
  const dice = s => () => (s = (s * 16807) % 2147483647) / 2147483647;      // the same junk every time
  const RIM = { rim: 0.6, dish: P.alloy, holes: 10 }, IN = { rim: 0.6, dish: P.black, holes: 1 };
  function geometry(type, hi) {
    const m = new CARS.Car(hi), s = VEH[type], W = s.wid / 2, L = s.len; m.half = W; if (type === "hauler") return hauler(m, hi, W); m.hi = false; MAKE[type](m, W, L, hi); const g = m.done(); g.userData.cuts = []; return g;
  }
  // a turned box, for junk that didn't land flat
  function chunk(m, x, y, z, w, h, l, t, a = 0, b = 0) {
    const c = Math.cos(a), n = Math.sin(a), C = Math.cos(b), N = Math.sin(b), q = (i, j, k) => { const X = i * w / 2, Y = j * h / 2, Z = k * l / 2, y1 = Y * C - Z * N, z1 = Y * N + Z * C; return [x + X * c - z1 * n, y + y1, z + X * n + z1 * c]; };
    for (const [e, k] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const f = (u, v) => { const p = [0, 0, 0]; p[e] = k; p[(e + 1) % 3] = u; p[(e + 2) % 3] = v; return q(...p); }; m.q4(f(-1, -1), f(1, -1), f(1, 1), f(-1, 1), t, [x, y, z]); }
  }
  const DARK = tint(0x17181a), STEEL = tint(0x8b8f94), WOOD = tint(0x8a6a44), RUST = [0x7a3b1c, 0x5e2d17, 0x8f4a22, 0x4a3a30].map(tint), METAL = [0x9a9ea2, 0x6f7479, 0xb9bcbf, 0x55595e].map(tint), OLD = [0x9c1f1c, 0x2f5f8f, 0xd8d4c8, 0x3f6b3c, 0xc99a1e].map(tint);
  const two = f => { f(-1); f(1); }, rod = (m, a, b, r, t, n = 6) => m.tube([a, b], r, t, n);
  // what's under every big one: rails, landing gear, a bar in back so nobody drives under it, lights, flaps and eight tires
  function under(m, W, L, y, from = -L / 2 + 0.2) {
    const z1 = L / 2, R = 0.5, l = z1 - from;
    two(e => { m.box(e * 0.42, y - 0.28, from + l / 2, 0.1, 0.28, l, DARK); m.box(e * 0.72, 0.44, -2.3, 0.12, y - 0.5, 0.12, DARK); m.box(e * 0.72, 0.36, -2.3, 0.3, 0.05, 0.3, DARK); m.box(e * 0.86, 0.2, 5.14, 0.58, y - 0.42, 0.02, P.rubber); m.box(e * 0.62, 0.5, z1 - 0.07, 0.08, y - 0.5, 0.08, DARK); m.box(e * 0.9, y - 0.19, z1, 0.4, 0.13, 0.04, P.tail); for (const z of [-L / 2 + 0.5, 0.2, z1 - 0.3]) m.box(e * (W + 0.004), y + 0.03, z, 0.02, 0.06, 0.13, z > 3 ? P.tail : P.amber); });
    for (const z of [3.28, 4.5]) { m.wheel(z, R, 0.27, W - 0.03, RIM); m.wheel(z, R, 0.27, W - 0.35, IN); m.cyl(0, R, z, 0.07, W * 1.5, "x", DARK, 6); } m.box(0, 0.48, z1 - 0.06, W * 1.7, 0.12, 0.1, P.alloy); m.box(0, 0.5, z1 - 0.005, W * 1.6, 0.05, 0.012, P.tail);
  }
  // a little one: the frame comes to a point at the ball, one axle or two, fenders over the tires
  function small(m, W, L, y, ax, R = 0.31) {
    const z0 = -L / 2, z1 = L / 2, zt = z0 + 1.25; two(e => { rod(m, [0, y - 0.03, z0 + 0.12], [e * (W - 0.36), y - 0.03, zt], 0.045, P.paint, 5); m.box(e * (W - 0.36), y - 0.08, (zt + z1) / 2, 0.08, 0.1, z1 - zt, P.paint); m.box(e * (W - 0.4), y - 0.06, z1 + 0.01, 0.22, 0.11, 0.04, P.tail);
      const f = ax.length > 1 ? (ax[1] - ax[0]) / 2 : 0, zc = ax.reduce((a, b) => a + b) / ax.length, q = [[-R - f - 0.12, R * 1.1], [-R * 0.62 - f, R * 2.16], [R * 0.62 + f, R * 2.16], [R + f + 0.12, R * 1.1]]; for (let i = 0; i < 3; i++) { const [a, b] = q[i], [c, d] = q[i + 1], x0 = e * (W - 0.27), x1 = e * W; m.q4([x0, b, zc + a], [x1, b, zc + a], [x1, d, zc + c], [x0, d, zc + c], P.paint, [x0, 0, zc]); m.q4([x1, b, zc + a], [x1, d, zc + c], [x1, d - 0.1, zc + c * 0.98], [x1, b - 0.1, zc + a * 0.98], P.paint, [0, b, zc]); } m.box(e * (W + 0.002), R * 2, zc, 0.02, 0.05, 0.1, P.amber); });
    for (const z of [zt, 0.1, z1 - 0.05]) m.box(0, y - 0.08, z, W * 2 - 0.7, 0.08, 0.07, P.paint); m.box(0, y - 0.1, z0 + 0.1, 0.1, 0.12, 0.24, STEEL); m.cyl(0.13, 0.3, z0 + 0.5, 0.03, 0.55, "y", STEEL, 6); m.cyl(0.13, 0.09, z0 + 0.5, 0.09, 0.05, "x", P.rubber, 8);
    for (const z of ax) { m.wheel(z, R, 0.17, W - 0.03, { rim: 0.62, n: 5 }); m.cyl(0, R, z, 0.035, W * 1.7, "x", DARK, 5); }
  }
  // skins a hull or a tank out of rings
  const rings = (m, l, t) => { for (let i = 0; i + 1 < l.length; i++) { const n = l[i].length, o = [0, 1, 2].map(e => [...l[i], ...l[i + 1]].reduce((s, q) => s + q[e], 0) / (2 * n)); for (let j = 0; j < n; j++) { const k = (j + 1) % n; m.q4(l[i][j], l[i][k], l[i + 1][k], l[i + 1][j], typeof t === "function" ? t(j, i) : t, o); } } };
  const lid = (m, r, t, z) => { const o = [0, 1, 2].map(e => r.reduce((s, q) => s + q[e], 0) / r.length); for (let j = 0; j < r.length; j++) m.tri3(o, r[j], r[(j + 1) % r.length], t, [o[0], o[1], o[2] - z]); };
  // somebody's whole garage and a couple of cars. it's a mound with junk sticking out of it
  function junk(m, seed, w, l, zc, y, h, n) {
    const r = dice(seed), R = (a, b) => a + (b - a) * r(), any = l => l[r() * l.length | 0], top = (x, z) => h * (1 - (x / w) ** 2 * 0.55) * (1 - Math.abs((z - zc) / l) ** 3 * 0.6);
    const N = 7, M = 4, g = Array.from({ length: N + 1 }, (_, i) => Array.from({ length: M + 1 }, (_, j) => { const x = (j / M * 2 - 1) * w, z = zc + (i / N * 2 - 1) * l; return [x, y + (j && j < M && i && i < N ? top(x, z) * R(0.55, 0.85) : h * 0.22), z]; })); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) m.q4(g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j], any(RUST), [0, y - 9, zc]);
    for (let i = 0; i < n; i++) { const x = R(-0.86, 0.86) * w, z = zc + R(-0.9, 0.9) * l, t = r(), Y = y + top(x, z) * R(0.55, 0.92), c = any(r() < 0.5 ? RUST : r() < 0.6 ? METAL : OLD);
      if (t < 0.42) chunk(m, x * 0.85, Y, z, R(0.3, 0.9), R(0.05, 0.4), R(0.3, 1.1), c, R(0, 3), R(-0.6, 0.6)); else if (t < 0.7) { const a = R(0, 3), k = R(0.4, 1), u = R(-0.2, 0.45); rod(m, [x - Math.cos(a) * k * 0.6, Y - u * k, z - Math.sin(a) * k], [x + Math.cos(a) * k * 0.6, Y + u * k + 0.1, z + Math.sin(a) * k], R(0.025, 0.07), any(r() < 0.5 ? METAL : RUST), 5); } else if (t < 0.85) m.disc([x, Y, z], [R(-0.7, 0.7), 1, R(-0.7, 0.7)], R(0.22, 0.34), 0.2, r() < 0.5 ? P.rubber : any(METAL), any(METAL), 10); else chunk(m, x * 0.8, Y - 0.05, z, 0.62, 0.62, 0.85, any([METAL[2], OLD[2], METAL[0]]), R(0, 3), R(-0.9, 0.9)); }
  }
  const MAKE = {
    tbox(m, W, L, hi) {
      const y = 1.02, h = 2.46, l = L, SILVER = P.alloy; m.box(0, y, 0, W * 2 - 0.03, h, l - 0.03, P.paint); m.box(0, y + h, 0, W * 2 - 0.08, 0.02, l - 0.06, P.white);
      two(e => { m.box(e * (W - 0.02), y - 0.04, 0, 0.05, 0.16, l, SILVER); m.box(e * (W - 0.02), y + h - 0.06, 0, 0.05, 0.1, l, SILVER); for (const z of [-l / 2 + 0.04, l / 2 - 0.05]) m.box(e * (W - 0.05), y, z, 0.11, h, 0.11, SILVER); for (let i = 1; i < 14; i++) m.box(e * (W - 0.012), y + 0.12, -l / 2 + i * l / 14, 0.012, h - 0.18, 0.045, P.paint);
        HOMES.write(m, "late again freight", [e * (W + 0.006), y + 1.5, -0.2], [0, 0, -e], [0, 1, 0], 0.1, DARK); m.box(e * (W + 0.002), y + 1.02, -0.2, 0.01, 0.07, 6.6, tint(0xb01a1a)); });
      const z = l / 2; m.box(0, y + 0.03, z, W * 2 - 0.2, h - 0.12, 0.03, P.white); m.box(0, y + 0.03, z + 0.012, 0.03, h - 0.12, 0.02, P.gun); for (const x of [-0.62, -0.3, 0.3, 0.62]) m.cyl(x, y + h / 2, z + 0.04, 0.02, h - 0.2, "y", SILVER, 5); for (const x of [-0.46, 0.46]) m.box(x, y + 0.5, z + 0.05, 0.34, 0.05, 0.03, SILVER); for (const x of [-0.22, 0, 0.22]) m.box(x, y + h - 0.05, z + 0.02, 0.1, 0.04, 0.03, P.tail); if (hi) HOMES.write(m, "you can go around", [0, y + 1.75, z + 0.03], [1, 0, 0], [0, 1, 0], 0.026, DARK);
      m.box(0, y + 0.3, -z - 0.03, 1.3, 0.05, 0.06, DARK); two(e => m.box(e * 0.9, y + h - 0.14, -z - 0.01, 0.1, 0.05, 0.03, P.amber)); under(m, W, L, y);
    },
    ttank(m, W, L) {
      const y = 2.02, R = [1.12, 0.98], ring = (z, k) => Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU; return [Math.sin(a) * R[0] * k, y + Math.cos(a) * R[1] * k, z]; }), z0 = -L / 2, z1 = L / 2 - 0.12, st = [[z0, 0.6], [z0 + 0.05, 0.86], [z0 + 0.16, 0.97], [z0 + 0.3, 1], [z1 - 0.3, 1], [z1 - 0.16, 0.97], [z1 - 0.05, 0.86], [z1, 0.6]].map(q => ring(...q)); rings(m, st, P.chrome); lid(m, st[0], P.chrome, -1); lid(m, st[7], P.chrome, 1);
      for (const z of [-3.6, -1.8, 0, 1.8, 3.6]) rings(m, [ring(z - 0.05, 1.004), ring(z - 0.04, 1.02), ring(z + 0.04, 1.02), ring(z + 0.05, 1.004)], P.alloy); m.box(0, y + R[1] - 0.02, 0, 0.5, 0.05, L - 1.6, STEEL); for (const z of [-3, -1, 1, 3]) { m.cyl(0, y + R[1] + 0.08, z, 0.26, 0.14, "y", STEEL, 10); m.box(0, y + R[1] + 0.15, z, 0.4, 0.04, 0.06, DARK); }
      two(e => { HOMES.write(m, "immobile", [e * (R[0] + 0.012), y + 0.02, 0.9], [0, 0, -e], [0, 1, 0], 0.1, tint(0x1d3f9a)); m.box(e * (R[0] + 0.0), y - 0.38, 0.9, 0.05, 0.05, 3.2, tint(0xc01a1c)); m.cyl(e * 0.92, 1.02, 0.4, 0.09, 4.4, "z", STEEL, 8); m.box(e * 0.5, 0.92, 3.9, 0.12, 0.3, 2.4, DARK); });
      for (const x of [0.32, 0.62]) m.cyl(x, y, z1 + 0.05, 0.02, 1.9, "y", STEEL, 5); for (let i = 0; i < 6; i++) m.box(0.47, y - 0.85 + i * 0.32, z1 + 0.05, 0.3, 0.025, 0.03, STEEL); m.box(-0.45, y - 0.2, z1 + 0.0, 0.34, 0.34, 0.03, tint(0xc01a1c)); m.box(-0.45, y - 0.1, z1 + 0.012, 0.2, 0.14, 0.03, P.white); m.box(0, 0.98, 0.6, 1.5, 0.12, 0.9, DARK); under(m, W, L, 1.12, -L / 2 + 0.7);
    },
    tpipe(m, W, L) {
      const y = 1.14; m.box(0, y, 0, W * 2, 0.1, L, WOOD); two(e => { m.box(e * (W - 0.03), y - 0.08, 0, 0.07, 0.19, L, P.paint); }); for (let i = -9; i < 10; i++) m.box(0, y + 0.1, i * 0.55, W * 2 - 0.14, 0.006, 0.03, DARK); m.box(0, y, -L / 2 + 0.05, W * 2, 1.35, 0.07, P.alloy); under(m, W, L, y);
      const R = 0.36, c = (x, r) => { const Y = y + 0.24 + R + r * R * 1.74, z0 = -4.9, z1 = 5.1, t = r === 1 && !x ? tint(0x2d6a4a) : tint(0x6d4a36), n = 14, q = (z, k) => Array.from({ length: n }, (_, i) => [x + Math.sin(i / n * TAU) * k, Y + Math.cos(i / n * TAU) * k, z]), A = [q(z0, R), q(z1, R), q(z0, R - 0.03), q(z1, R - 0.03)]; rings(m, [A[0], A[1]], t); for (const [a, b, z] of [[A[0], A[2], -1], [A[1], A[3], 1]]) for (let i = 0; i < n; i++) { const j = (i + 1) % n; m.q4(a[i], a[j], b[j], b[i], STEEL, [a[i][0], a[i][1], a[i][2] - z]); } for (const [z, k] of [[z0 + 0.03, -1], [z1 - 0.03, 1]]) lid(m, q(z, R - 0.002), DARK, k); };
      for (const x of [-0.74, 0, 0.74]) c(x, 0); for (const x of [-0.37, 0.37]) c(x, 1); c(0, 2); for (const z of [-3.6, 0, 3.6]) { m.box(0, y + 0.1, z, W * 2 - 0.1, 0.14, 0.14, WOOD); const T = y + 0.24 + R * 2, s = [[-W, y + 0.05], [-1.12, T - 0.2], [-0.72, T + 0.62], [-0.2, T + 1.24], [0.2, T + 1.24], [0.72, T + 0.62], [1.12, T - 0.2], [W, y + 0.05]]; for (let i = 0; i < 7; i++) { const [a, b] = s[i], [p, q] = s[i + 1]; m.q4([a, b, z - 0.04 + 0.4], [p, q, z - 0.04 + 0.4], [p, q, z + 0.44], [a, b, z + 0.44], tint(0xd9a21c), [0, 0, z]); } }
      two(e => m.box(e * 0.5, y + 0.7, 5.12, 0.02, 0.02, 0.02, P.tail)); m.box(0.37, y + 1.5, 5.12, 0.3, 0.3, 0.02, tint(0xd2241a));
    },
    // the deck drops down between the hitch and the wheels
    tscrap(m, W, L) {
      const lo = 0.62, up = 1.16, z0 = -L / 2, a = -3.15, b = 2.55; m.box(0, up, (z0 + a) / 2, W * 1.7, 0.16, a - z0, P.paint); m.box(0, up, (b + L / 2) / 2, W * 2, 0.12, L / 2 - b, P.paint); m.box(0, lo, (a + b) / 2, W * 2, 0.14, b - a, P.paint); m.box(0, lo, a + 0.06, W * 1.7, up - lo + 0.16, 0.14, P.paint); m.box(0, lo, b - 0.02, W * 2, up - lo + 0.12, 0.12, P.paint);
      two(e => { m.box(e * (W - 0.04), lo - 0.1, (a + b) / 2, 0.08, 0.26, b - a, P.paint); m.box(e * (W + 0.003), lo - 0.03, (a + b) / 2, 0.01, 0.07, b - a - 0.4, tint(0xd9a21c)); for (let z = a + 0.35; z < b; z += 0.88) m.box(e * (W - 0.05), lo + 0.1, z, 0.07, 1.25, 0.09, DARK); for (const y of [0.42, 0.78, 1.14]) m.box(e * (W - 0.03), lo + y, (a + b) / 2, 0.03, 0.24, b - a - 0.2, WOOD); for (let z = b + 0.35; z < L / 2; z += 0.82) m.box(e * (W - 0.05), up + 0.1, z, 0.07, 0.7, 0.09, DARK); m.box(e * (W - 0.03), up + 0.42, (b + L / 2) / 2, 0.03, 0.24, L / 2 - b - 0.1, WOOD); });
      junk(m, 409, W - 0.16, (b - a) / 2 - 0.15, (a + b) / 2, lo + 0.14, 1.75, 64); junk(m, 77, W - 0.18, (L / 2 - b) / 2 - 0.12, (b + L / 2) / 2, up + 0.12, 1.05, 26);
      const car = (y, z, t, k) => { chunk(m, 0, y, z, 1.62, 0.34, 3.5, tint(t), 0.05 * k, 0.03 * k); chunk(m, 0.03 * k, y + 0.26, z + 0.2, 1.4, 0.24, 1.7, tint(t), 0.05 * k, 0.06 * k); chunk(m, 0, y + 0.24, z + 0.2, 1.46, 0.1, 1.3, P.black, 0.05 * k, 0.05 * k); }; car(2.3, -0.6, 0x6e2320, 1); car(2.68, -0.3, 0x3c5a72, -1);
      two(e => m.box(e * 0.8, up + 0.3, L / 2 + 0.0, 0.3, 0.2, 0.02, tint(0xe0650f))); m.box(0, up - 0.1, L / 2 + 0.01, 1.3, 0.2, 0.02, tint(0xe9c21c)); HOMES.write(m, "wide load", [0, up, L / 2 + 0.03], [1, 0, 0], [0, 1, 0], 0.021, P.black); under(m, W, L, up, b);
    },
    // a bass boat with too much motor
    tboat(m, W, L) {
      small(m, W, L, 0.48, [0.55, 1.25]); const w = W - 0.2, z0 = -2.55, z1 = 2.6, hull = (z, k, keel, t) => [[-w * k, 1.2 + t, z], [-w * k * 0.9, 0.86 + keel * 0.6, z], [-w * k * 0.42, 0.66 + keel, z], [0, 0.56 + keel, z], [w * k * 0.42, 0.66 + keel, z], [w * k * 0.9, 0.86 + keel * 0.6, z], [w * k, 1.2 + t, z]];
      const st = [[z0, 0.12, 0.52, 0.2], [z0 + 0.35, 0.42, 0.34, 0.17], [z0 + 0.9, 0.72, 0.16, 0.12], [z0 + 1.7, 0.93, 0.04, 0.06], [0, 1, 0, 0.02], [z1, 0.97, 0, 0]].map(q => hull(...q)); for (let i = 0; i + 1 < st.length; i++) for (let j = 0; j < 6; j++) m.q4(st[i][j], st[i][j + 1], st[i + 1][j + 1], st[i + 1][j], j === 0 || j === 5 ? P.paint : P.white, [0, 1.2, (st[i][0][2] + st[i + 1][0][2]) / 2]);
      const T = st[5]; for (let j = 0; j < 6; j++) m.tri3([0, 1.2, z1], T[j], T[j + 1], P.paint, [0, 1, 0]); const deck = (a, b, y, t) => { for (let i = a; i < b; i++) { const p = st[i], q = st[i + 1]; m.q4([p[0][0] + 0.03, p[0][1] + y, p[0][2]], [p[6][0] - 0.03, p[6][1] + y, p[6][2]], [q[6][0] - 0.03, q[6][1] + y, q[6][2]], [q[0][0] + 0.03, q[0][1] + y, q[0][2]], t, [0, 0, p[0][2]]); } }, CARPET = tint(0x4a4d52); deck(0, 5, -0.03, CARPET);
      two(e => { m.tube(st.map(q => q[e < 0 ? 0 : 6]), 0.035, P.chrome, 5); m.box(e * 0.42, 1.18, 0.9, 0.5, 0.2, 0.5, tint(0xd8d4c8)); m.box(e * 0.42, 1.34, 1.14, 0.5, 0.42, 0.14, tint(0xd8d4c8)); m.box(e * w * 0.7, 0.5, -0.4, 0.09, 0.16, 3.6, CARPET); }); m.box(0.42, 1.18, 0.25, 0.62, 0.4, 0.3, P.paint); m.q4([0.14, 1.58, 0.16], [0.7, 1.58, 0.16], [0.66, 1.84, 0.3], [0.18, 1.84, 0.3], P.black, [0.4, 1.7, 0.6]); m.disc([0.42, 1.5, 0.44], [0, 0.5, 1], 0.15, 0.02, P.black, P.gun, 10);
      m.box(0, 1.18, -1.75, 0.4, 0.16, 0.5, DARK); rod(m, [0.2, 1.3, -2.3], [0.25, 1.5, -1.2], 0.03, STEEL); m.box(0.2, 1.24, -2.4, 0.14, 0.16, 0.4, DARK); m.cyl(-0.3, 1.45, -1.0, 0.03, 0.5, "y", STEEL, 5); m.box(-0.3, 1.66, -1.0, 0.4, 0.1, 0.4, P.paint);
      chunk(m, 0, 1.72, z1 + 0.24, 0.5, 0.58, 0.62, DARK, 0, -0.35); chunk(m, 0, 1.84, z1 + 0.18, 0.52, 0.12, 0.6, P.paint, 0, -0.35); chunk(m, 0, 1.2, z1 + 0.34, 0.2, 0.7, 0.3, DARK, 0, -0.35); m.disc([0, 0.95, z1 + 0.62], [0, 0.3, 1], 0.17, 0.05, STEEL, STEEL, 8); m.box(0, 0.62, z0 + 0.0, 0.1, 0.7, 0.1, P.paint); m.box(0, 1.24, z0 - 0.02, 0.2, 0.12, 0.16, STEEL);
    },
    tjet(m, W, L) {
      small(m, W, L, 0.46, [0.55], 0.28); const one = (x, t, z) => {
        const f = (d, w, b, y) => [[x - w, y, z + d], [x - w * 0.95, b + 0.14, z + d], [x, b, z + d], [x + w * 0.95, b + 0.14, z + d], [x + w, y, z + d]], st = [f(-1.2, 0.05, 0.86, 0.98), f(-0.9, 0.26, 0.64, 0.98), f(-0.4, 0.4, 0.54, 0.94), f(0.8, 0.41, 0.54, 0.88), f(1.1, 0.36, 0.58, 0.88)]; for (let i = 0; i < 4; i++) { for (let j = 0; j < 4; j++) m.q4(st[i][j], st[i][j + 1], st[i + 1][j + 1], st[i + 1][j], P.white, [x, 0.95, z]); m.q4(st[i][0], st[i][4], st[i + 1][4], st[i + 1][0], DARK, [x, 0, z]); } for (let j = 0; j < 4; j++) m.tri3([x, 0.88, z + 1.1], st[4][j], st[4][j + 1], P.black, [x, 0.8, z]);
        const g = (d, w, y) => [[x - w, 0.9, z + d], [x - w * 0.75, y - 0.04, z + d], [x + w * 0.75, y - 0.04, z + d], [x + w, 0.9, z + d]], h = [g(-1.12, 0.06, 1.02), g(-0.75, 0.26, 1.2), g(-0.3, 0.3, 1.34), g(-0.05, 0.22, 1.3), g(0.05, 0.16, 1.16)]; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) m.q4(h[i][j], h[i][j + 1], h[i + 1][j + 1], h[i + 1][j], t, [x, 0.8, z + 0.3 - i * 0.1]);
        m.box(x, 0.9, z + 0.52, 0.32, 0.26, 1.05, DARK, 0.86); m.box(x, 1.14, z + 0.82, 0.3, 0.07, 0.42, t, 0.86); rod(m, [x - 0.3, 1.42, z - 0.05], [x + 0.3, 1.42, z - 0.05], 0.022, P.black); m.box(x, 1.32, z - 0.14, 0.14, 0.12, 0.16, DARK); two(e => { m.box(x + e * 0.36, 0.88, z + 0.4, 0.08, 0.05, 1.1, t); m.box(x + e * 0.2, 0.44, z, 0.08, 0.14, 1.9, tint(0x4a4d52)); }); };
      one(-0.47, P.paint, 0.42); one(0.47, tint(0x1d6fd0), 0.42); m.box(0, 0.5, -1.0, 0.08, 0.42, 0.08, P.paint);
    },
    // the guy who comes around the day before the trash truck
    tjunk(m, W, L) {
      const y = 0.6; small(m, W, L, y, [0.1, 0.86], 0.32); m.box(0, y, 0.55, W * 2 - 0.62, 0.05, 3.9, WOOD); const w = W - 0.3, a = -1.4, b = 2.46; two(e => { for (const h of [0.36, 0.62]) rod(m, [e * w, y + h, a], [e * w, y + h, b], 0.03, P.paint, 5); for (let i = 0; i < 5; i++) m.box(e * w, y, a + (b - a) * i / 4, 0.06, 0.64, 0.06, P.paint); }); rod(m, [-w, y + 0.62, a], [w, y + 0.62, a], 0.03, P.paint, 5);
      junk(m, 1906, w - 0.08, 1.75, 0.5, y + 0.05, 0.95, 30); const WHITE = tint(0xdedbd0); chunk(m, -0.32, y + 0.62, -0.72, 0.7, 0.95, 0.66, WHITE, 0.12, 0.1); m.disc([-0.32, y + 0.66, -1.06], [0.1, 0, -1], 0.22, 0.02, DARK, P.gun, 12); chunk(m, 0.38, y + 0.85, 0.3, 0.72, 0.7, 1.6, tint(0xb8a878), -0.1, 0.32); m.cyl(-0.38, y + 1.0, 1.2, 0.24, 1.25, "z", tint(0xcfd0cc), 12); chunk(m, 0.35, y + 0.75, 1.75, 0.66, 0.6, 0.6, WHITE, 0.5, -0.3);
      for (const [x, z] of [[-0.3, 0.35], [0.12, 0.55]]) { const c = [x, y + 1.42, z]; m.tube(Array.from({ length: 11 }, (_, i) => [c[0] + 0.05 * Math.sin(i), c[1] + Math.cos(i / 10 * TAU) * 0.3, c[2] + Math.sin(i / 10 * TAU) * 0.3]), 0.018, P.rubber, 4); } rod(m, [-0.3, y + 1.42, 0.35], [0.12, y + 1.55, 0.55], 0.02, OLD[0]); m.box(0.1, y + 0.3, b + 0.02, 0.4, 0.22, 0.02, tint(0xd2241a));
    },
  };

  // the truck. long hood, a bunk, two stacks and more chrome than it needs
  function hauler(m, hi, W) {
    const { body, cab, crv, lin, frontC, slats, mirror, handles } = CARS, f = -2.42, R = 0.5, arch = { z: f, r: R, R: R + 0.09 };
    const sh = body(m, { zf: -3.3, zr: 0.42, w: 1.1, Rf: 0.34, Rr: 0.05, nf: 4, nr: 9, bot: lin([[-3.3, 0.62], [-1.8, 0.6], [0.42, 0.6]]), top: crv([[-3.3, 1.5], [-2.9, 1.66], [-1.75, 1.8], [0.42, 1.82]]), plan: crv([[-3.3, 0.9], [-2.7, 0.99], [-1.8, 0.99], [0.42, 1]]),
      front: [[0, 0.06], [0.2, 0.02], [0.7, 0.03], [0.92, 0.1], [1, 0.26]], rear: [[0, 0], [1, 0]], side: [[0, 0.03], [0.1, 0.0], [0.42, 0.0], [0.5, 0.025], [0.9, 0.03], [1, 0.1]], arches: [arch], flare: 0.09, lip: P.paint, clad: 0.05, well: 0.45, doors: [-1.42, -0.5], cap: { hx: 0.6, hz: [[-3.2, -3.26, -1.8]], xs: [0.4], crown: 0.1 }, hole: (x, z) => z > -1.6 && z < 0.3 && x < 0.8 });
    cab(m, { zf: -1.78, zr: 0.42, w: 0.99, Rf: 0.18, Rr: 0.05, nr: 9, bot: sh.top, top: lin([[-1.4, 2.76], [0.42, 2.8]]), front: [[0, 0], [0.5, 0.12], [0.86, 0.22], [0.94, 0.28], [1, 0.42]], rear: [[0, 0], [1, 0.02]], side: [[0, 0], [0.5, 0.03], [0.86, 0.06], [0.94, 0.09], [1, 0.18]], wins: [[-1.44, -0.56, -1.26, -0.56, "G", "p"]], noR: 1, crown: 0.03, wipe: [[-0.66, -0.05], [0.05, 0.62]] });
    // the bunk's roof, slanted so the wind goes over the box
    const rf = (z, y, w) => [[-w, 2.72, z], [-w, y - 0.12, z], [-w + 0.14, y, z], [w - 0.14, y, z], [w, y - 0.12, z], [w, 2.72, z]], fr = [rf(-0.85, 2.86, 0.86), rf(-0.4, 3.12, 0.92), rf(0.05, 3.36, 0.95), rf(0.4, 3.4, 0.95)]; rings(m, fr, P.paint); lid(m, fr[3], P.paint, 1); lid(m, fr[0], P.paint, -1);
    // grille, bumper, lights
    frontC(m, sh, 0.56, 0.78, 1.5, 0.012, P.black); slats(m, sh, 0.54, 0.8, 1.48, hi ? 9 : 4, 0.018, P.chrome, 0.03); m.frame(sh, -sh.x(0.56), sh.x(0.56), 0.78, 1.5, 0.05, 0.035, P.chrome, { n: 6 }); m.box(0, 0.4, -3.36, 2.24, 0.36, 0.14, P.chrome, 0.97); two(e => { m.box(e * 0.84, 0.92, -3.24, 0.36, 0.26, 0.16, P.chrome); m.box(e * 0.84, 0.95, -3.33, 0.3, 0.2, 0.02, P.head); m.box(e * 1.02, 0.86, -3.2, 0.08, 0.3, 0.14, P.amber); m.box(e * 0.78, 0.5, -3.435, 0.22, 0.1, 0.02, P.lens); });
    HOMES.write(m, "409", [0, 1.62, -3.25], [-1, 0, 0], [0, 1, 0], 0.03, P.chrome); for (const x of [-0.72, -0.36, 0, 0.36, 0.72]) m.box(x, 2.82, -1.2, 0.12, 0.06, 0.1, P.amber, 0.8); m.box(0, 2.6, -1.62, 1.72, 0.05, 0.26, P.paint);
    two(e => {
      m.cyl(e * 1.0, 2.2, 0.56, 0.085, 2.9, "y", P.chrome, 10); m.cyl(e * 1.0, 1.75, 0.56, 0.12, 1.2, "y", P.alloy, 10); m.cyl(e * 1.0, 3.6, 0.6, 0.09, 0.2, "y", P.chrome, 10); m.cyl(e * 0.88, 0.66, -0.52, 0.29, 1.5, "z", P.chrome, hi ? 18 : 8); for (const z of [-1.05, 0.0]) m.cyl(e * 0.88, 0.66, z, 0.297, 0.07, "z", DARK, 10); m.box(e * 0.92, 0.36, -1.42, 0.42, 0.06, 0.3, P.alloy); m.box(e * 0.96, 1.0, -0.6, 0.34, 0.04, 1.5, P.alloy);
      m.cyl(e * 0.72, 2.92, -1.0, 0.045, 0.6, "z", P.chrome, 8); m.disc([e * 0.72, 2.92, -1.3], [0, 0, -1], 0.09, 0.03, P.chrome, P.black, 10); m.cyl(e * 1.02, 1.36, -1.86, 0.13, 0.5, "y", P.chrome, 10); m.box(e * 1.24, 1.98, -1.46, 0.18, 0.5, 0.08, P.chrome, 0.95); m.box(e * 1.24, 2.02, -1.415, 0.15, 0.42, 0.01, P.glass); m.tube([[e * 1.0, 2.5, -1.4], [e * 1.24, 2.52, -1.46], [e * 1.24, 1.94, -1.46], [e * 1.02, 1.9, -1.4]], 0.016, P.chrome, 5);
      m.box(e * 0.42, 0.72, 1.7, 0.11, 0.26, 3.3, DARK); const q = [[-0.62, 0.9], [-0.42, 1.12], [0.42, 1.12], [0.62, 0.9]]; for (const z of [1.28, 2.52]) for (let i = 0; i < 3; i++) m.q4([e * 0.62, q[i][1], z + q[i][0]], [e * 1.19, q[i][1], z + q[i][0]], [e * 1.19, q[i + 1][1], z + q[i + 1][0]], [e * 0.62, q[i + 1][1], z + q[i + 1][0]], P.chrome, [e, 0, z]); m.box(e * 0.9, 0.22, 3.24, 0.56, 0.62, 0.02, P.rubber); m.box(e * 0.92, 0.88, 3.36, 0.4, 0.13, 0.04, P.tail); m.box(e * 0.56, 0.88, 3.36, 0.22, 0.13, 0.04, P.lens); m.box(e * 0.32, 2.3, 0.45, 0.09, 0.09, 0.05, P.lens);
    });
    m.box(0, 0.8, 3.3, 2.2, 0.1, 0.1, DARK); m.box(0, 0.98, 1.9, 0.95, 0.06, 1.05, P.gun); m.box(0, 1.03, 2.2, 0.16, 0.012, 0.5, DARK); m.box(0, 0.86, 0.85, 0.9, 0.12, 0.7, P.alloy); m.tube([[-0.3, 1.7, 0.45], [-0.32, 1.2, 0.8], [-0.2, 1.3, 1.1]], 0.02, tint(0xc01a1c), 5); m.tube([[0.3, 1.7, 0.45], [0.32, 1.2, 0.8], [0.2, 1.3, 1.1]], 0.02, tint(0x1d4fb8), 5);
    handles(m, sh, [-0.62], 1.42, P.chrome, 0.16); m.wheel(f, R, 0.3, 1.16, RIM); for (const z of [1.28, 2.52]) { m.wheel(z, R, 0.27, 1.17, RIM); m.wheel(z, R, 0.27, 0.86, IN); m.cyl(0, R, z, 0.09, 1.7, "x", DARK, 6); } return m.done();
  }

  // ---------------------------------------------------------------- the rest of it showing up
  function arrive() { R3.lateCars(); ready = true; } setTimeout(arrive, 0);
  return { geometry, make, link, loose, line, lane, fit, pick: pick_, hurt, grab, hitch, ball, limit, KINDS, SEMI, SMALL, PULLS, get ready() { return ready; }, behind: v => v.rig && v.rig.spec && v.rig.spec.tow ? v.rig.spec.tow.pin + v.rig.len / 2 + (v.spec.big ? -1 : 0.5) : 0, kind: v => v.rig && !v.spec.tow ? KINDS.indexOf(v.rig.type) + 1 : 0 };
})();
