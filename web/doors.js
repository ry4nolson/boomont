// getting in and out of cars. the door swings open, they climb in, it shuts. out is the same thing backwards.
// a door is the piece wreck.js already cut out of the car: `ajar` on a car is how far each front one's open, and the car gets drawn with a hole there and the piece hung on its hinge.
// somebody halfway in has `climb` on them. it bends them from standing next to the car to exactly how seats.js draws the driver, so nothing jumps when one takes over for the other.
"use strict";
const DOORS = window.DOORS = (() => {
  const WIDE = 1.12, SWING = 5.5, ease = t => t * t * (3 - 2 * t), moving = new Set(), climbing = new Set();
  const zone = k => k < 0 ? WRECK.Z.left : WRECK.Z.right, mid = v => WRECK.MID[v.type], hung = (v, k) => !v.spec.bike && !v.spec.rig && WRECK.has(v, zone(k)) && v.type !== "bus";
  // side by sides and golf carts don't have doors, you still climb in. nobody climbs into a motorcycle, a bulldozer or a car that's on its way down the road
  const can = v => !v.spec.bike && !v.spec.rig && !v.dead && !v.pit && !v.sinking && !v.air && !!(SEATS.at[v.type] && SEATS.at[v.type].hub) && Math.abs(v.roll || 0) < 0.5;
  const at = (v, x, z) => [v.x + Math.cos(v.a) * x - Math.sin(v.a) * z, v.y + Math.sin(v.a) * x + Math.cos(v.a) * z];      // from the car's own left and right, front and back
  const reach = (v, k) => { const z = zone(k), M = mid(v), H = WRECK.HALF[v.type]; return M && M[z] ? [M[z][2] - H[z][2], M[z][2] + H[z][2]] : [-0.5, 0.35]; };      // the hinge, and the end with the handle
  // where you stand to open it: by the back edge, so it doesn't hit you
  const foot = (v, k) => [k * (v.wid / 2 + 0.42), Math.min(reach(v, k)[1] + 0.1, v.len / 2 - 0.4)], spot = (v, k) => at(v, ...foot(v, k));
  const solid = (v, x, y, r) => { if (buildingAt(x, y)) return true; const z = v.z || 0; for (const e of BUMP.near(x, y, r)) if (!e.soft && e.z1 > z + 0.3 && e.z0 < z + 1.3 && BUMP.round(x, y, r, e)) return true; return NPC.near(x, y, 6).some(o => o !== v && !o.isPed && !o.gone && Math.abs((o.z || 0) - z) < 1.6 && BUMP.round(x, y, r, BUMP.carBox(o))); };
  // no room to get out on that side. 0 is around the front
  const tight = (v, k) => k ? solid(v, ...at(v, k * (v.wid / 2 + 0.36), foot(v, k)[1]), 0.24) : solid(v, ...at(v, 0, -v.len / 2 - 0.7), 0.3);

  // ---------------------------------------------------------------- the door
  function swing(v, k, open) {
    if (!hung(v, k)) return; const z = zone(k); v.ajar = v.ajar || {}; const d = v.ajar[z] || (v.ajar[z] = { th: 0, to: 0 }); if (!open) { d.to = 0; return; } if (d.to) return; SFX.door(v.x, v.y); moving.add(v);
    // as far as whatever's next to it lets it
    const [h, e] = reach(v, k), l = e - h; let th = WIDE; for (; th > 0.4; th -= 0.12) { let hit = false; for (const f of [0.6, 1]) if (solid(v, ...at(v, k * (v.wid / 2 + Math.sin(th) * l * f), h + Math.cos(th) * l * f), 0.05)) hit = true; if (!hit) break; } d.to = th;
  }
  const bits = v => { let m = 0; if (v.ajar) for (const z in v.ajar) if (v.ajar[z].th > 0.02) m |= 1 << z - 1; return m; };

  // ---------------------------------------------------------------- the climb
  // k is which side, -1 is the driver's. secs is door and all. done gets called once they're in the seat, or standing next to it
  function start(p, v, k, secs, dir, done) { if (p.climb) finish(p); if (!SEATS.at[v.type]) { [p.x, p.y] = spot(v, k); if (done) done(); return; }      // too far off for anybody to see, and the inside hasn't been built yet
    p.climb = { v, k, dir, t: 0, T: secs, done, was: p.bend }; p.bend = bend; p.vx = p.vy = 0; p.amp = 0; p.pose = 0; climbing.add(p); swing(v, k, true); place(p); }
  const into = (p, v, k, secs, done) => start(p, v, k, secs, 1, done), out = (p, v, k, secs, done) => start(p, v, k, secs, -1, done);
  // how far in they are, 0 to 1. the door gets a head start
  const inside = c => { const u = clamp(c.t / c.T, 0, 1), q = c.dir > 0 ? (u - 0.3) / 0.7 : 1 - (u - 0.22) / 0.78; return clamp(q, 0, 1); };
  function place(p) {
    const { v, k, ...c } = p.climb, u = inside(p.climb), f = SEATS.at[v.type], side = Math.sign(f.E[0]) || -1, seat = [f.E[0], f.E[2] - 0.02], [x0, z0] = foot(v, k), sill = [k * (v.wid / 2 - 0.02), seat[1] + 0.12]; let x, z;
    const bez = (a, b, d, t) => (1 - t) * (1 - t) * a + 2 * t * (1 - t) * b + t * t * d; if (k === side) { const t = ease(u); x = bez(x0, sill[0], seat[0], t); z = bez(z0, sill[1], seat[1], t); }
    else { const t = ease(clamp(u / 0.65, 0, 1)), s = ease(clamp((u - 0.5) / 0.5, 0, 1)); x = lerp(bez(x0, sill[0], -seat[0], t), seat[0], s); z = lerp(bez(z0, sill[1], seat[1] + 0.05, t), seat[1], s); }      // in the other side, over the middle
    const [X, Y] = at(v, x, z); p.x = X; p.y = Y; p.z = v.z || 0; p.a = v.a - k * Math.PI / 2 * (1 - ease(clamp(u / 0.75, 0, 1))); p.amp = 0;
  }
  function finish(p) { const c = p.climb; climbing.delete(p); if (!c) return; p.climb = null; p.bend = c.was; p.fit = undefined; swing(c.v, c.k, false); }
  function step(dt) {
    for (const p of climbing) {
      const c = p.climb, v = c && c.v; if (!c) { climbing.delete(p); continue; } const here = p === player || people.includes(p);
      // shot, busted, or the car's gone. leave them standing next to it
      if (!here || p.down || v.dead || v.gone || v.float || !SEATS.at[v.type] || p === player && (GAME.S.dead || GAME.S.busted || (c.dir > 0 ? !GAME.S.enter : car !== player))) { finish(p); if (here && !(p === player && car !== player)) { [p.x, p.y] = spot(v, c.k); } continue; }
      c.t += dt; if (c.t >= c.T) { c.t = c.T; place(p); finish(p); if (c.done) c.done(); } else place(p);
    }
    for (const v of moving) {
      let busy = false; for (const z in v.ajar) { const d = v.ajar[z]; if (d.to && Math.hypot(v.vx, v.vy) > 6) d.to = 0; d.th += clamp(d.to - d.th, -SWING * dt, SWING * dt); if (d.to || d.th > 0) busy = true; else { delete v.ajar[z]; SFX.door(v.x, v.y); } if (v.dead || !WRECK.has(v, +z)) { delete v.ajar[z]; } }
      if (!busy || v.gone || !cars.includes(v)) { v.ajar = null; moving.delete(v); }
    }
  }
  // people.js asks for this when it's drawing them. T is how they'd be standing, and it comes back as somewhere between that and sitting in the seat
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  function bend(p, a, setQ, aim, { T, P, h }) {
    const c = p.climb; if (!c || !SEATS.at[c.v.type]) return; const v = c.v, u = inside(c), w = FOLK.sat(v.type, p, P), J = P.J, own = 1.08 * (p.tall || 1), k = ease(clamp(u * 1.15, 0, 1)), s = p.fit = lerp(own, w.s, k), k0 = J[1] / FOLK.data.hips, duck = Math.sin(Math.PI * clamp(u * 1.2, 0, 1)) * 0.55;
    // reaching for the handle
    if (u < 0.5) { const r = Math.sin(Math.PI * clamp(u * 2 + (c.dir > 0 ? clamp(c.t / c.T / 0.3, 0, 1) * 0.5 : 0), 0, 1)); if (r > 0.05) { const A = Array.from(T.subarray(28, 40)); aim(7, 1, 1, [0.25, -0.45, 0.85]); aim(8, 1, 1, [0.1, -0.05, 1]); aim(9, 1, 1, [0, 0, 1]); for (let i = 0; i < 12; i++) T[28 + i] = lerp(A[i], T[28 + i] * (dot4(A, T, 28, i) < 0 ? -1 : 1), r); norm(T, 7); norm(T, 8); norm(T, 9); } }
    for (let b = 0; b < w.q.length / 4; b++) { const i = b * 4; let d = 0; for (let e = 0; e < 4; e++) d += T[i + e] * w.q[i + e]; const g = d < 0 ? -1 : 1; for (let e = 0; e < 4; e++) T[i + e] = lerp(T[i + e], w.q[i + e] * g, k); norm(T, b); }
    // head down getting under the roof, and one leg goes in ahead of the other
    if (duck > 0.01) { for (let b = 2; b < 16; b++) { const x = duck * (b < 4 ? 0.6 : 1), q = mul([Math.sin(x / 2), 0, 0, Math.cos(x / 2)], T.subarray(b * 4, b * 4 + 4)); setQ(b, ...q); } const l = p.climb.k < 0 ? 20 : 16, q = mul([-Math.sin(duck * 0.7), 0, 0, Math.cos(duck * 0.7)], T.subarray(l * 4, l * 4 + 4)); setQ(l, ...q); }
    const up = lerp(J[1] * own, (v.lift || 0) + (v.bob || 0) + w.hip[1] - a.lift, ease(clamp(u * 1.1, 0, 1))); h[0] = -J[0] * k / k0; h[1] = (up / s - J[1]) / k0; h[2] = -J[2] * k / k0;
  }
  const dot4 = (A, T, o, i) => { const b = (i >> 2) * 4; return A[b] * T[o + b] + A[b + 1] * T[o + b + 1] + A[b + 2] * T[o + b + 2] + A[b + 3] * T[o + b + 3]; }, norm = (T, b) => { const i = b * 4, l = 1 / Math.hypot(T[i], T[i + 1], T[i + 2], T[i + 3]); for (let e = 0; e < 4; e++) T[i + e] *= l; };
  hooks.step.push(step);
  return { can, spot, tight, swing, into, out, bits, reach, finish, WIDE };
})();
