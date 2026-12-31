// jumping onto things, off of them and over them. on foot or on a pet.
// everything already has a box in bump.js that says where it is. this is how tall it is at each spot: `rise` looks straight down at the model once and writes down the top, so a hood's lower than the roof.
// `leap` in GAME.S is you in the air because of this. `on` is whatever you're standing on. player.z is the top of it while you're up there, and on.gz is the ground under it, for anything that asks about roads.
"use strict";
const HOP = (() => {
  const G = 15, UP = 6.1, PET = 7.2, STEP = 0.36, GRAB = 0.55, shapes = new WeakMap(); let on = null, dx = 0, dy = 0, last = 0, pulls = 0, from = 0;      // UP gets you 1.2 m up. STEP is a step up without thinking about it, GRAB is how short you can be and still pull yourself up

  // ---------------------------------------------------------------- how tall is it right there
  function rise(geo) {
    const A = geo.attributes.position; let s = shapes.get(A); if (s) return s; const ix = geo.index, n = ix ? ix.count : A.count, at = i => ix ? ix.getX(i) : i; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < A.count; i++) { const x = A.getX(i), z = A.getZ(i); if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const c = Math.max(0.1, (x1 - x0) / 70, (z1 - z0) / 70), W = Math.max(1, Math.ceil((x1 - x0) / c)), H = Math.max(1, Math.ceil((z1 - z0) / c)), top = new Float32Array(W * H);
    for (let t = 0; t < n; t += 3) {
      const [i, j, k] = [at(t), at(t + 1), at(t + 2)], ax = A.getX(i), az = A.getZ(i), bx = A.getX(j), bz = A.getZ(j), cx = A.getX(k), cz = A.getZ(k), d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-9) continue; const ay = A.getY(i), by = A.getY(j), cy = A.getY(k);
      for (let q = Math.max(0, Math.floor((Math.min(az, bz, cz) - z0) / c - 0.5)); q < H; q++) { const z = z0 + (q + 0.5) * c; if (z > Math.max(az, bz, cz)) break; for (let p = Math.max(0, Math.floor((Math.min(ax, bx, cx) - x0) / c - 0.5)); p < W; p++) { const x = x0 + (p + 0.5) * c; if (x > Math.max(ax, bx, cx)) break; const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; const y = u * ay + v * by + (1 - u - v) * cy, o = q * W + p; if (y > top[o]) top[o] = y; } }
    }
    shapes.set(A, s = { x0, z0, c, W, H, top }); return s;
  }
  const read = (s, x, z) => { const p = Math.floor((x - s.x0) / s.c), q = Math.floor((z - s.z0) / s.c); return p < 0 || q < 0 || p >= s.W || q >= s.H ? 0 : s.top[q * s.W + p]; };
  // the top of one thing at a spot, or -1 if it isn't there. skinny things (fences, posts) are their whole height, and a bit wider than they really are
  function top(o, x, y) {
    if (o.spec) { const c = Math.cos(o.a), s = Math.sin(o.a), ex = x - o.x, ey = y - o.y, u = ex * c + ey * s, v = -ex * s + ey * c; if (Math.abs(u) > o.wid / 2 + 0.05 || Math.abs(v) > o.len / 2 + 0.05) return -1; const g = R3.carShape(o.type), h = g ? read(rise(g), u, v) : o.ht; return h > 0.3 ? (o.z || 0) + h + (o.hop || 0) : -1; }
    const ex = x - o.x, ey = y - o.y, u = ex * o.c + ey * o.s, v = -ex * o.s + ey * o.c, thin = Math.min(o.hw, o.hl) < 0.15 ? 0.08 : 0; if (Math.abs(u) > o.hw + thin || Math.abs(v) > o.hl + thin) return -1; if (thin || o.solid || o.thing || o.tree || !o.o) return o.z1;
    const d = BUMP.DIM[o.k], k = o.o.s || 1; if (!d || !d.geo) return o.z1; const h = read(rise(d.geo), u / k + d.x, v / k + d.z) * k; return h > 0.12 ? o.z0 + h : -1;
  }
  const around = (x, y, foot) => [...BUMP.near(x, y, 1.4).filter(e => !e.soft && e.z0 < foot + 1.5), ...NPC.near(x, y, 9).filter(o => !o.isPed && !o.gone && !o.sinking && !o.away && !(o.spec.bike) && (o.z || 0) < foot + 1.5)];
  const RING = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
  const high = (l, x, y, r) => { let h = -1; for (const o of l) for (const [i, j] of RING) h = Math.max(h, top(o, x + i * r, y + j * r)); return h; };
  // the best thing to put your feet on, no higher than lim
  function under(l, x, y, lim, r = 0.12) { let b = null; for (const o of l) for (const [i, j] of RING) { const h = top(o, x + i * r, y + j * r); if (h >= 0 && h <= lim && (!b || h > b.h)) b = { h, o }; } return b; }

  // ---------------------------------------------------------------- up there
  const S = () => GAME.S, foot = () => player.z + (player.hop || 0), gone = o => o.spec ? o.gone || o.sinking || !cars.includes(o) : !!(o.o && o.o.hit);
  function hold(o, z, gz) { const c = Math.cos(o.a || 0), s = Math.sin(o.a || 0), ex = player.x - o.x, ey = player.y - o.y; on = { o, z, gz, x: player.x, y: player.y, u: ex * c + ey * s, v: -ex * s + ey * c, a: o.a || 0, oz: o.z || 0 }; player.z = z; player.stood = o.spec ? 0.12 : 0.02; }
  // nothing under you anymore. same height as you were, and falling
  function off(v = 0) { if (!on) return; const f = foot(); if (on.o.spec) { dx = on.o.vx || 0; dy = on.o.vy || 0; } player.z = on.gz; player.hop = Math.max(0.001, f - on.gz); on = null; player.stood = undefined; S().leap = 1; S().hopV = v; }
  // whatever you're on might be moving. go with it. something else might've picked you up and put you across town too, and then you're not on it
  function carry() {
    if (!on) return; const o = on.o; if (car !== player || player.flop || Math.abs(player.z - on.z) > 0.02) { on = null; player.stood = undefined; return; } if (gone(o) || Math.hypot(player.x - on.x, player.y - on.y) > 0.6) return off();
    if (!o.spec) return; const c = Math.cos(o.a), s = Math.sin(o.a), x = o.x + on.u * c - on.v * s, y = o.y + on.u * s + on.v * c; if (Math.hypot(x - on.x, y - on.y) > 3) return off(); player.x += x - on.x; player.y += y - on.y; player.a += angDiff(o.a, on.a); hold(o, on.z + (o.z || 0) - on.oz, on.gz);
  }
  function leap(sx, sy, m, sp) {
    const s = S(), M = s.mount; dx = dy = 0; pulls = 0; from = foot(); if (on) off(); s.leap = 1; s.hopV = M ? PET : UP; const v = Math.hypot(player.vx, player.vy);
    if (m > 0.1) { s.leap = 2; const l = Math.hypot(sx, sy) || 1, k = Math.max(v, Math.min(sp, M ? 9 : 4.6)); player.vx = sx / l * k; player.vy = sy / l * k; } else if (v < 1.5) { const k = M ? 4 : 2.6; player.vx = Math.sin(player.a) * k; player.vy = -Math.cos(player.a) * k; }      // standing still, it's a hop the way you're facing. leap 2 means you had the stick pushed, and letting go of it in the air slows you down so you can stick a landing
  }
  // where you can go from here, in the air or up on something
  function slide(x, y, r) {
    const s = S(), f = foot(), R = r * 0.8; if (s.leap) { x += dx * DT; y += dy * DT; } const l = around(x, y, f), ok = (a, b) => high(l, a, b, R) <= f + STEP; if (!l.length || ok(x, y)) return [x, y];
    if (!ok(player.x, player.y)) {      // it came to you. out the side of it
      for (const o of l) { const b = o.spec ? BUMP.carBox(o) : o; if (high([o], x, y, R) <= f + STEP) continue; const h = BUMP.round(x, y, r, b); if (h) { x += h[0] * (h[2] + 0.005); y += h[1] * (h[2] + 0.005); } } return [x, y]; }
    const up = high(l, x, y, R) - f; if (s.leap && pulls < 3 && up < GRAB + STEP && f + up < from + 2.1 && s.hopV < 2.5 && s.hopV > -5) { const k = Math.sqrt(2 * G * Math.max(0.05, up - STEP + 0.15)); if (k > s.hopV + 0.4) { pulls++; s.hopV = k; } }      // almost. pull yourself up. not forever, or you'd climb a radio tower
    return ok(x, player.y) ? [x, player.y] : ok(player.x, y) ? [player.x, y] : [player.x, player.y];
  }
  // up, down and landing. g is the ground there
  function settle(x, y, g, dt, wet) {
    const s = S(), f = foot(), gz = on ? on.gz : player.z; if (g > f + STEP && g > gz + 0.5 || g < gz - 1.3 && !(s.leap && player.hop > 0.6)) { x = player.x; y = player.y; g = groundAt(x, y, gz).z; }      // a wall of dirt, or the edge of an overpass. you can jump the rail, you can't walk off
    player.x = x; player.y = y; const b = under(around(x, y, f), x, y, f + STEP);
    if (!s.leap) {
      if (b && b.h > g + 0.1 && f - b.h < 0.4) hold(b.o, f + (b.h - f) * Math.min(1, dt * 16), g); else { on.gz = g; off(); } return;
    }
    s.hopV -= G * dt; const n = f + s.hopV * dt; dx *= 1 - dt * 0.5; dy *= 1 - dt * 0.5;
    if (s.hopV <= 0 && b && b.h > g + 0.1 && n <= b.h) { if (player.body && player.body.lift !== undefined) player.body.lift -= b.h - n; land(); hold(b.o, b.h, g); SFX.step(false); if (b.o.spec) SFX.thud(x, y); }
    else if (n <= g) { player.z = g; land(); SFX.step(wet(g)); } else { player.z = g; player.hop = n - g; }
  }
  function land() { const s = S(); pulls = 0; s.leap = 0; s.hopV = 0; player.hop = 0; dx = dy = 0; player.vx *= 0.8; player.vy *= 0.8; }

  // the camera doesn't bounce with every hop, but it comes up with you when you land on something and down with you when you fall
  let DT = 1 / 120; hooks.step.push(dt => {
    DT = dt; carry(); if (car !== player || player.flop) { on = null; player.stood = undefined; if (S().leap) { S().leap = 0; S().hopV = 0; } player.eye = undefined; return; }
    const f = foot(), to = S().leap ? Math.min(f, last) : last = player.z; if (player.eye === undefined || Math.abs(to - player.eye) > (S().leap ? 9 : 3)) player.eye = to; player.eye += (to - player.eye) * Math.min(1, dt * 10);
  });
  return { rise, top, leap, off, carry, slide, settle, get on() { return on; }, get ground() { return on ? on.gz : player.z; } };
})();
