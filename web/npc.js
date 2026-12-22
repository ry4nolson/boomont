// traffic and pedestrians on the real road graph. cars keep right, stop at real signal and stop sign
// locations from osm, yield to bigger roads, and queue behind each other. people walk the sidewalks and
// cross at corners and crosswalks when it's clear. nobody pops in or out while you can see them.
"use strict";
{
  const TRAFFIC_MAX = 55, PED_MAX = 80;
  const CAR_SPEED = [29, 24, 16, 15, 13, 12, 10, 6.5];           // m/s by road class
  const CAR_COLORS = ["#e8e4da", "#2b2d30", "#7d8288", "#2f4f86", "#8c1d1d", "#d8b23a", "#3f6b45", "#b6b9bd", "#5b3a29", "#1c5f72", "#e0e0e0", "#4a4a4a"];
  const SHIRTS = ["#d24b3a", "#3c6fb0", "#e6c23a", "#2f8a5a", "#eeeeee", "#262626", "#9b59b6", "#e07b39", "#5fa8d3", "#c0c0c0"];
  const SKINS = ["#f1c9a5", "#c68c5d", "#8d5524", "#e0ac69", "#5c3a21"];
  const GREEN = 14, YELLOW = 3, ALLRED = 1.5, CYCLE = 2 * (GREEN + YELLOW + ALLRED);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  // ---------------------------------------------------------------- road graph and controls
  const junction = new Map();          // "x,y" -> [{r, i}]
  const control = new Map();           // "x,y" -> {sig} | {stop} | {cross}
  const minClass = new Map();          // "x,y" -> smallest road class meeting there
  const key = (x, y) => x + "," + y;
  const vx = (r, i) => r.p[2 * i], vy = (r, i) => r.p[2 * i + 1];
  const lastIdx = r => r.p.length / 2 - 1;
  const carOK = r => r.c <= 6, pedOK = r => r.c >= 2 && r.c <= 9 && r.c !== 5;
  let clock = 0, ctrls = [];

  hooks.ready.push(() => {
    for (const r of MAP.roads) {
      if (r.c > 9) continue;
      for (let i = 0; i < r.p.length; i += 2) {
        const k = key(r.p[i], r.p[i + 1]);
        let a = junction.get(k); if (!a) junction.set(k, a = []);
        a.push({ r, i: i / 2 });
        if (r.c <= 6) minClass.set(k, Math.min(minClass.get(k) ?? 9, r.c));
      }
    }
    ctrls = MAP.ctrls || [];
    for (const c of ctrls) c.off = Math.random() * CYCLE;
    for (const [x, y, c] of MAP.signals || []) control.set(key(x, y), { sig: c });
    for (const [x, y] of MAP.stops || []) if (!control.has(key(x, y))) control.set(key(x, y), { stop: 1 });
    for (const [x, y] of MAP.crossings || []) if (!control.has(key(x, y))) control.set(key(x, y), { cross: 1 });
  });

  function axisOf(c, dx, dy) {
    const d = Math.abs(((Math.atan2(dy, dx) - ctrls[c].a) % Math.PI + Math.PI) % Math.PI);
    return d < Math.PI / 4 || d > Math.PI * 3 / 4 ? 0 : 1;
  }
  window.signalState = (c, axis) => {
    let t = (clock + ctrls[c].off) % CYCLE;
    if (axis) t = (t + CYCLE / 2) % CYCLE;
    return t < GREEN ? "g" : t < GREEN + YELLOW ? "y" : "r";
  };

  function segDir(r, i, dir) {
    const dx = vx(r, i + dir) - vx(r, i), dy = vy(r, i + dir) - vy(r, i), L = Math.hypot(dx, dy) || 1;
    return [dx / L, dy / L, L];
  }
  // where to go from vertex i of road r, arriving with heading (hx, hy)
  function nextStep(r, i, hx, hy, ok, car) {
    const opts = [];
    const here = junction.get(key(vx(r, i), vy(r, i))) || [{ r, i }];
    for (const { r: r2, i: i2 } of here) {
      if (!ok(r2)) continue;
      for (const d of [1, -1]) {
        if (d === 1 && i2 >= lastIdx(r2)) continue;
        if (d === -1 && (i2 <= 0 || (r2.o && car))) continue;
        const [dx, dy] = segDir(r2, i2, d);
        const dot = dx * hx + dy * hy;
        if (dot < -0.9) continue;                                  // no u-turns
        let w = car ? Math.pow(dot + 1.15, 3) : (dot > 0.5 ? 2 : 1);
        if (car && r2.c > r.c + 1) w *= 0.3;                       // stay on the bigger road
        opts.push({ r: r2, i: i2, d, w, dot });
      }
    }
    if (!opts.length) return null;
    let t = Math.random() * opts.reduce((a, o) => a + o.w, 0);
    for (const o of opts) if ((t -= o.w) <= 0) return o;
    return opts[opts.length - 1];
  }

  // ---------------------------------------------------------------- view + spatial hash
  const viewHalf = () => [W / 2 / scale, H / 2 / scale];
  function inView(x, y, m) { const [hw, hh] = viewHalf(); return Math.abs(x - camX) < hw + m && Math.abs(y - camY) < hh + m; }
  const cars = [], peds = [];
  let carIds = 0;
  const ahash = new Map(), ACELL = 16;
  function rehash() {
    ahash.clear();
    for (const list of [cars, peds]) for (const a of list) {
      const k = Math.floor(a.x / ACELL) * 7919 + Math.floor(a.y / ACELL);
      let c = ahash.get(k); if (!c) ahash.set(k, c = []); c.push(a);
    }
  }
  function near(x, y, rad) {
    const out = [];
    for (let i = Math.floor((x - rad) / ACELL); i <= Math.floor((x + rad) / ACELL); i++)
      for (let j = Math.floor((y - rad) / ACELL); j <= Math.floor((y + rad) / ACELL); j++) {
        const c = ahash.get(i * 7919 + j); if (c) out.push(...c);
      }
    return out;
  }

  // lane position for a car, sidewalk position for a person
  function trackPoint(a) {
    const [fx, fy, L] = segDir(a.r, a.i, a.d);
    const t = Math.min(a.s, L);
    const off = a.ped ? a.side * (a.r.w / 2 + (a.r.c >= 9 ? 0 : 1.3)) : (a.r.o ? 0 : a.r.w * 0.24) - (a.dodge > 0 ? 3 : 0);
    const bx = vx(a.r, a.i) + fx * t, by = vy(a.r, a.i) + fy * t;
    return [bx - fy * off, by + fx * off, fx, fy, L];
  }
  function turnToward(a, fx, fy, k) {
    let da = Math.atan2(fx, -fy) - a.a; da = Math.atan2(Math.sin(da), Math.cos(da));
    a.a += da * k;
  }

  // ---------------------------------------------------------------- spawning
  function spawnPoint(warm, ring) {
    const [hw, hh] = viewHalf(), diag = Math.hypot(hw, hh), sp = Math.hypot(car.vx, car.vy);
    let ang = Math.random() * Math.PI * 2;
    if (!warm && sp > 5 && Math.random() < 0.6) ang = Math.atan2(car.vy, car.vx) + (Math.random() - 0.5) * 2;   // more ahead of you
    const dist = warm ? Math.random() * (diag + ring) : diag + 15 + Math.random() * ring;
    return [camX + Math.cos(ang) * dist, camY + Math.sin(ang) * dist];
  }
  const CLASS_W = [6, 5, 4, 3.2, 2.6, 1.5, 1];
  function spawnCar(warm) {
    for (let tries = 0; tries < 8; tries++) {
      const [px, py] = spawnPoint(warm, 130);
      if (!warm && inView(px, py, 15)) continue;
      const cand = query(px - 40, py - 40, px + 40, py + 40, "roads").filter(carOK);
      if (!cand.length) continue;
      let t = Math.random() * cand.reduce((s, r) => s + CLASS_W[r.c], 0), r = cand[0];
      for (const c of cand) if ((t -= CLASS_W[c.c]) <= 0) { r = c; break; }
      const n = lastIdx(r); if (n < 1) continue;
      const i = Math.floor(Math.random() * n), d = r.o || Math.random() < 0.5 ? 1 : -1;
      const a = { r, i: d === 1 ? i : i + 1, d, s: 0, a: 0, v: 0, color: pick(CAR_COLORS), len: 4.3 + Math.random() * 1.2, wid: 1.85 + Math.random() * 0.25 };
      a.id = ++carIds;
      if (Math.random() < 0.1) { a.len = 7.5; a.wid = 2.4; a.color = "#d9d6cc"; a.truck = 1; }
      a.s = Math.random() * segDir(r, a.i, a.d)[2];
      const [x, y, fx, fy] = trackPoint(a);
      if (!warm && inView(x, y, 8)) continue;
      if (near(x, y, 12).some(o => !o.ped)) continue;
      a.x = x; a.y = y; a.a = Math.atan2(fx, -fy); a.v = CAR_SPEED[r.c] * 0.7;
      a.next = nextStep(r, a.i + a.d, fx, fy, carOK, true);
      cars.push(a); return;
    }
  }
  function spawnPed(warm) {
    for (let tries = 0; tries < 8; tries++) {
      const [px, py] = spawnPoint(warm, 70);
      if (!warm && inView(px, py, 10)) continue;
      const cand = query(px - 30, py - 30, px + 30, py + 30, "roads").filter(r => pedOK(r) && r.c !== 7);
      if (!cand.length) continue;
      const r = pick(cand), n = lastIdx(r); if (n < 1) continue;
      const i = Math.floor(Math.random() * n), d = Math.random() < 0.5 ? 1 : -1;
      const a = { ped: 1, r, i: d === 1 ? i : i + 1, d, s: 0, a: 0, side: Math.random() < 0.5 ? 1 : -1,
                  speed: 1.1 + Math.random() * 0.6, shirt: pick(SHIRTS), skin: pick(SKINS), phase: Math.random() * 6, wait: 0 };
      a.s = Math.random() * segDir(r, a.i, a.d)[2];
      const [x, y, fx, fy] = trackPoint(a);
      if (!warm && inView(x, y, 6)) continue;
      a.x = x; a.y = y; a.a = Math.atan2(fx, -fy);
      peds.push(a); return;
    }
  }

  // ---------------------------------------------------------------- car rules
  // cars coming across our path near a point
  function crossTraffic(px, py, me, hx, hy) {
    for (const o of near(px, py, 22)) {
      if (o === me || o.ped || o.loose || o.v < 1.5) continue;
      const ox = Math.sin(o.a), oy = -Math.cos(o.a);
      if (Math.abs(ox * hx + oy * hy) > 0.75) continue;
      const tx = px - o.x, ty = py - o.y, d = Math.hypot(tx, ty);
      if (d < 22 && tx * ox + ty * oy > -2) return true;
    }
    const ps = Math.hypot(car.vx, car.vy);
    if (ps > 2) { const tx = px - car.x, ty = py - car.y; if (Math.hypot(tx, ty) < 24 && tx * car.vx + ty * car.vy > 0) return true; }
    return false;
  }
  const stopProfile = (d, decel = 5) => Math.sqrt(Math.max(0, 2 * decel * d));

  // speed cap from whatever control sits at vertex k, dist meters ahead
  function controlLimit(a, k, px, py, dist, hx, hy, dt, next) {
    const c = control.get(k);
    if (c && c.sig !== undefined) {
      if (a.passCtrl === c.sig) return Infinity;
      const st = signalState(c.sig, axisOf(c.sig, hx, hy));
      if (st === "g") return Infinity;
      const stopAt = dist - 7;
      if (st === "y" && stopAt < a.v * a.v / 10 + 1) return Infinity;    // too close to stop, go
      if (stopAt < -2) return Infinity;
      return stopAt < 0.4 ? 0 : stopProfile(stopAt);
    }
    if (c && c.stop) {
      if (a.stopDone === k) return crossTraffic(px, py, a, hx, hy) && dist > 2 ? 0 : Infinity;
      const stopAt = dist - 4.5;
      if (stopAt < 1.5 && a.v < 0.6) {
        a.stopWait = (a.stopWait || 0) + dt;
        if (a.stopWait > 1.2 && !crossTraffic(px, py, a, hx, hy)) { a.stopDone = k; a.stopWait = 0; }
      }
      return stopAt < 0.4 ? 0 : stopProfile(stopAt, 4);
    }
    // no sign, but we're coming off a side street onto a much bigger road: yield
    const mc = minClass.get(k);
    if (mc !== undefined && a.r.c - mc >= 2 && next && next.r.c < a.r.c) {
      if (crossTraffic(px, py, a, hx, hy)) return dist - 5 < 0.4 ? 0 : stopProfile(dist - 5, 4);
      return 7 + dist * 0.6;
    }
    return Infinity;
  }

  // ---------------------------------------------------------------- step
  window.npcStats = { bumped: 0, flattened: 0 };
  window.npcEvents = window.npcEvents || [];
  let warmT = 0, lastCarX = 0, lastCarY = 0;
  hooks.ready.push(() => { warmT = 1; });

  hooks.step.push(dt => {
    if (!MAP) return;
    clock += dt;
    if (Math.hypot(car.x - lastCarX, car.y - lastCarY) > 80) warmT = 1;     // warped on the big map
    lastCarX = car.x; lastCarY = car.y;
    const warm = warmT > 0; warmT -= dt;
    for (let k = 0; k < (warm ? 6 : 1); k++) {
      if (cars.length < TRAFFIC_MAX) spawnCar(warm);
      if (peds.length < PED_MAX) spawnPed(warm);
    }
    rehash();
    const [hw, hh] = viewHalf(), diag = Math.hypot(hw, hh);
    const gone = a => !inView(a.x, a.y, 40) && Math.hypot(a.x - camX, a.y - camY) > diag + (a.ped ? 110 : 170);
    const pSpeed = Math.hypot(car.vx, car.vy);

    // ---- traffic
    for (let n = cars.length - 1; n >= 0; n--) {
      const a = cars[n];
      if (gone(a)) { cars.splice(n, 1); continue; }
      if (a.loose) {                                     // knocked out of its lane: slide to a stop and sit there
        a.x += a.lvx * dt; a.y += a.lvy * dt; a.a += a.spin * dt;
        const f = Math.exp(-2.2 * dt); a.lvx *= f; a.lvy *= f; a.spin *= f;
        continue;
      }
      if (a.passT > 0 && (a.passT -= dt) <= 0) a.passCtrl = undefined;
      const [, , fx, fy, L] = trackPoint(a);
      let target = CAR_SPEED[a.r.c];
      const rem = L - a.s;
      // controls at the end of this segment and the one after
      const ek = key(vx(a.r, a.i + a.d), vy(a.r, a.i + a.d));
      const why = (t, w) => { if (t < target) { target = t; a.why = w; } };
      a.why = '';
      why(controlLimit(a, ek, vx(a.r, a.i + a.d), vy(a.r, a.i + a.d), rem, fx, fy, dt, a.next), 'ctl:' + (control.get(ek) ? Object.keys(control.get(ek))[0] : 'yield'));
      if (a.next) {
        const [nfx, nfy, nL] = segDir(a.next.r, a.next.i, a.next.d);
        const turn = nfx * fx + nfy * fy;                // slow down for real turns
        if (turn < 0.8) why(Math.sqrt((4 + 9 * Math.max(0, turn)) ** 2 + 8 * Math.max(0, rem - 3)), 'turn');
        if (rem + nL < 50) {
          const ni = a.next.i + a.next.d, nk = key(vx(a.next.r, ni), vy(a.next.r, ni));
          why(controlLimit(a, nk, vx(a.next.r, ni), vy(a.next.r, ni), rem + nL, nfx, nfy, dt, null), 'ctl2:' + (control.get(nk) ? Object.keys(control.get(nk))[0] : 'yield'));
        }
      }
      // keep a gap to whatever is ahead in our lane
      let gap = Infinity;
      for (const o of near(a.x, a.y, 16)) {
        if (o === a) continue;
        if (a.dodge > 0 && (o.loose || o.v < 0.3)) continue;          // going around it
        const dx = o.x - a.x, dy = o.y - a.y, ahead = dx * fx + dy * fy, lat = Math.abs(dx * -fy + dy * fx);
        if (!o.ped && !o.loose) {
          const ox = Math.sin(o.a), oy = -Math.cos(o.a);
          if (ox * fx + oy * fy < 0.5) {                               // crossing or oncoming, not a car we follow
            if (ahead > 8) continue;
            const aheadO = -dx * ox - dy * oy, latO = Math.abs(-dx * -oy - dy * ox);
            if (aheadO > 0 && latO < 2.0 && a.id < o.id) continue;     // we both see each other: older car goes first
          }
        }
        if (ahead > 0 && ahead < 16 && lat < (o.ped ? 1.8 : 2.0)) { const g = ahead - (o.ped ? 1.2 : (o.len || 4) / 2 + a.len / 2); if (g < gap) { gap = g; a.blocker = o; } }
      }
      { const dx = car.x - a.x, dy = car.y - a.y, ahead = dx * fx + dy * fy, lat = Math.abs(dx * -fy + dy * fx);
        if (!(a.dodge > 0) && ahead > 0 && ahead < 18 && lat < 2.4 && ahead - 4.6 < gap) { gap = ahead - 4.6; a.blocker = 'player'; } }
      if (gap < 14) why(Math.max(0, (gap - 1.5) * 1.3), 'gap');
      // stuck behind a wreck or a parked player for a few seconds: pull out and go around
      if (a.why === 'gap' && a.v < 0.5 && (a.blocker === 'player' || (a.blocker && (a.blocker.loose || (a.blocker._wait || 0) > 6)))) a._wait = (a._wait || 0) + dt;
      else if (a.v > 2) a._wait = 0;
      if (a._wait > 3 && !(a.dodge > 0)) { a.dodge = 4; a._wait = 0; }
      if (a.dodge > 0) a.dodge -= dt;
      a.v += Math.max(-10 * dt, Math.min(3.5 * dt, target - a.v));
      if (a.v < 0) a.v = 0;
      a.brake = target < a.v - 0.3 || a.v < 0.2;
      a.s += a.v * dt;
      if (a.s >= L) {
        const c = control.get(ek);
        if (c && c.sig !== undefined) { a.passCtrl = c.sig; a.passT = 8; }
        let nxt = a.next;
        if (!nxt) {
          if (inView(a.x, a.y, 30)) { a.i = a.i + a.d; a.d = -a.d; a.s = 0; a.v = 2; }   // dead end in view: turn around
          else { cars.splice(n, 1); continue; }
        } else { a.s -= L; a.r = nxt.r; a.i = nxt.i; a.d = nxt.d; if (a.s > segDir(a.r, a.i, a.d)[2]) a.s = 0; }
        const [nfx, nfy] = segDir(a.r, a.i, a.d);
        a.next = nextStep(a.r, a.i + a.d, nfx, nfy, carOK, true);
      }
      const [tx, ty, hx, hy] = trackPoint(a);
      a.x += (tx - a.x) * Math.min(1, dt * 12); a.y += (ty - a.y) * Math.min(1, dt * 12);
      turnToward(a, hx, hy, Math.min(1, dt * 8));
    }

    // ---- player vs traffic, circles are fine from up here
    for (const a of cars) {
      const dx = a.x - car.x, dy = a.y - car.y, d = Math.hypot(dx, dy), minD = 1.6 + (a.len || 4.5) * 0.36;
      if (d >= minD || d < 0.01) continue;
      const nx = dx / d, ny = dy / d, pen = minD - d;
      car.x -= nx * pen * 0.6; car.y -= ny * pen * 0.6;
      const av = a.loose ? [a.lvx, a.lvy] : [Math.sin(a.a) * a.v, -Math.cos(a.a) * a.v];
      const rel = (car.vx - av[0]) * nx + (car.vy - av[1]) * ny;
      if (rel > 0) {
        const m = a.truck ? 0.4 : 0.6;
        car.vx -= rel * nx * (1 - m) * 1.2; car.vy -= rel * ny * (1 - m) * 1.2;
        if (!a.loose) { a.loose = 1; a.lvx = av[0]; a.lvy = av[1]; a.spin = 0; npcStats.bumped++; }
        a.lvx += rel * nx * m; a.lvy += rel * ny * m; a.spin += (Math.random() - 0.5) * rel * 0.4;
        if (rel > 7) shake = Math.min(14, rel * 0.7);
        for (const f of npcEvents) f("crash", rel);
      }
      a.x += nx * pen * 0.4; a.y += ny * pen * 0.4;
    }

    // ---- pedestrians
    for (let n = peds.length - 1; n >= 0; n--) {
      const a = peds[n];
      if (gone(a)) { peds.splice(n, 1); continue; }
      if (a.down) continue;                              // stays put until you're gone
      const dpx = a.x - car.x, dpy = a.y - car.y, dp = Math.hypot(dpx, dpy);
      if (dp < 1.5 && pSpeed > 4) {
        a.down = 1; a.x += car.vx * 0.06; a.y += car.vy * 0.06;
        npcStats.flattened++;
        for (const f of npcEvents) f("ped", pSpeed);
        continue;
      }
      if (a.flee > 0) {
        a.flee -= dt; a.x += a.fx * 4.2 * dt; a.y += a.fy * 4.2 * dt; a.phase += dt * 14;
        turnToward(a, a.fx, a.fy, 0.4);
        continue;                                        // after this they walk back to the sidewalk
      }
      if (dp < 14 && pSpeed > 9 && (car.vx * dpx + car.vy * dpy) / (dp * pSpeed) > 0.7) {   // dive out of the way
        const sx = -car.vy / pSpeed, sy = car.vx / pSpeed, side = sx * dpx + sy * dpy > 0 ? 1 : -1;
        a.flee = 1.4 + Math.random(); a.fx = sx * side; a.fy = sy * side;
        continue;
      }
      let [tx, ty, fx, fy, L] = trackPoint(a);
      let ddx = tx - a.x, ddy = ty - a.y, dd = Math.hypot(ddx, ddy);
      if (dd > 3.5) {
        // off the sidewalk line, so this is a street crossing. wait for the walk light and a gap
        if (!a.crossing && !canCross(a, ddx, ddy)) {
          a.wait += dt; a.phase = 0;
          if (a.wait > 30) { a.side = -a.side; a.wait = 0; }   // gave up, stay on this side
          turnToward(a, ddx / dd, ddy / dd, 0.1);
          continue;
        }
        a.crossing = 1;
      } else a.crossing = 0;
      a.wait = 0;
      const sp = a.crossing ? a.speed * 1.35 : a.speed;
      if (dd > 0.6) {                                    // walk to the track point
        const k = Math.min(dd, sp * dt * (dd > 1.5 ? 1 : 1.3)) / dd;
        a.x += ddx * k; a.y += ddy * k;
        turnToward(a, ddx / dd, ddy / dd, 0.25);
      } else {
        a.x = tx; a.y = ty; turnToward(a, fx, fy, 0.25);
      }
      if (dd < 1.5) a.s += sp * dt;
      a.phase += dt * sp * 5;
      if (a.s >= L) {
        const vk = key(vx(a.r, a.i + a.d), vy(a.r, a.i + a.d));
        const c = control.get(vk);
        const nxt = nextStep(a.r, a.i + a.d, fx, fy, pedOK, false);
        if (!nxt) { a.i = a.i + a.d; a.d = -a.d; a.s = 0; }
        else { a.s = 0; a.r = nxt.r; a.i = nxt.i; a.d = nxt.d; }
        // crosswalks, and corners with signals: sometimes cross the street we're on
        if (c && (c.cross || c.sig !== undefined) && Math.random() < 0.4) a.side = -a.side;
      }
    }
  });

  function canCross(a, dx, dy) {
    // signal nearby: only walk with the parallel green
    for (let c = 0; c < ctrls.length; c++) {
      const C = ctrls[c];
      if (Math.abs(C.x - a.x) > 35 || Math.abs(C.y - a.y) > 35) continue;
      if (signalState(c, axisOf(c, dx, dy)) !== "g") return false;
      break;
    }
    // and nothing coming
    const mx = a.x + dx / 2, my = a.y + dy / 2;
    for (const o of near(mx, my, 16)) {
      if (o.ped || o.loose || o.v < 1) continue;
      const ox = Math.sin(o.a), oy = -Math.cos(o.a), tx = mx - o.x, ty = my - o.y;
      if (Math.hypot(tx, ty) < 16 && tx * ox + ty * oy > -3) return false;
    }
    const ps = Math.hypot(car.vx, car.vy);
    if (ps > 2 && Math.hypot(mx - car.x, my - car.y) < 25 && (mx - car.x) * car.vx + (my - car.y) * car.vy > 0) return false;
    return true;
  }

  window.__npc = { cars, peds };
}
