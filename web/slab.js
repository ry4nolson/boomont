// slabs. the car itself is `slab` in carkinds.js. this is the spokes: how they're made, and what happens when they touch something.
// they really do stick out half a meter on each side, so a slab needs more room than it looks like it does.
"use strict";
const SLAB = (() => {
  // ---------------------------------------------------------------- the shapes
  const unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const frame = n => { const u = unit(cross(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n)); return [u, cross(n, u)]; };
  // a spot on a circle around n
  const around = (c, n, r, a) => { const [u, w] = frame(n), x = Math.cos(a) * r, y = Math.sin(a) * r; return c.map((q, i) => q + u[i] * x + w[i] * y); };
  // a thin straight rod, three sides, open at the ends. nobody's going to count
  function rod(m, a, b, r, part, r2 = r) { const n = unit(b.map((q, i) => q - a[i])), N = m.hi ? 5 : 3; for (let i = 0; i < N; i++) { const p = i / N * TAU, q = (i + 1) / N * TAU; m.q4(around(a, n, r, p), around(a, n, r, q), around(b, n, r2, q), around(b, n, r2, p), part, a.map((v, e) => (v + b[e]) / 2)); } }
  // an outline [[how far along n, how far out, part]] spun around n
  function spin(m, c, n, prof, seg) { const at = (q, i) => around(c.map((v, e) => v + n[e] * q[0]), n, Math.max(q[1], 1e-4), i / seg * TAU); for (let j = 0; j + 1 < prof.length; j++) { const A = prof[j], B = prof[j + 1], along = B[0] - A[0], out = B[1] - A[1]; for (let i = 0; i < seg; i++) { const P = [at(A, i), at(A, i + 1), at(B, i + 1), at(B, i)], mid = P[0].map((v, e) => (v + P[2][e]) / 2), r = unit(mid.map((v, e) => v - c[e] - n[e] * mid.reduce((s, q, g) => s + (q - c[g]) * n[g], 0))); const face = r.map((v, e) => v * along - n[e] * out); if (B[1] < 1e-3) m.tri3(P[0], P[1], P[2], B[2], mid.map((v, e) => v - face[e])); else m.q4(...P, B[2], mid.map((v, e) => v - face[e])); } } }
  // the part everybody points at. spokes from the rim (r) out to a ring `far` away, a barrel up the middle, a three wing knockoff on the end
  function poke(m, c, n, r, far, barrel) {
    const on = d => c.map((q, i) => q + n[i] * d), N = m.hi ? 12 : 6, k = m.hi ? 0.0085 : 0.013, P = PART;
    for (let i = 0; i < N; i++) rod(m, around(on(-0.015), n, r, i / N * TAU), around(on(far * 0.94), n, 0.05, i / N * TAU), k, P.chrome, k * 0.8);
    spin(m, c, n, [...barrel.map(q => [q[0], q[1], P.chrome]), [far * 0.93, 0.064, P.chrome], [far * 0.97, 0.064, P.chrome], [far, 0.04, P.chrome], [far, 0, P.chrome]], m.hi ? 12 : 6);
    if (m.hi) for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, t = on(far * 0.985), q = (R, d, l) => around(t, n, R, a + d).map((v, e) => v + n[e] * l); m.q4(q(0.03, -0.6, 0.012), q(0.105, -0.13, 0.03), q(0.105, 0.13, 0.03), q(0.03, 0.6, 0.012), P.chrome, on(far * 0.8)); m.q4(q(0.03, -0.6, -0.012), q(0.105, -0.13, 0.012), q(0.105, 0.13, 0.012), q(0.03, 0.6, -0.012), P.chrome, on(far * 1.2)); }
  }
  // white and gold on the side of the tire
  function rings(m, c, n, R) { const g = m.hi ? 24 : 10; spin(m, c, n, [[0, R * 0.82, PART.white], [0, R * 0.73, PART.white]], g); if (m.hi) spin(m, c, n, [[0, R * 0.875, PART.yellow], [0, R * 0.845, PART.yellow]], g); }

  // one's always parked across from suds & duds, red, doors open to anybody. nobody parks next to it, there's no room
  const HOME = { x: -2248.5, y: -572.2, a: 1.56, t: "slab", as: { color: 0xa8060e, lock: 0 } };
  function park(c, CH) { const mine = Math.floor(HOME.x / CH) === c.i && Math.floor(HOME.y / CH) === c.j; if (!mine && !c.spots.some(s => Math.abs(s.x - HOME.x) < 4 && Math.abs(s.y - HOME.y) < 4)) return; c.spots = c.spots.filter(s => Math.hypot(s.x - HOME.x, s.y - HOME.y) > 3.6); if (mine) c.spots.push({ ...HOME }); }

  // ---------------------------------------------------------------- what they catch on
  // light stuff gets knocked down, a pole or a wall throws sparks and grabs at you, and the car next to you gets scratched. only when it's you in the
  // slab or you next to one. traffic gives each other room, and one scraping its way down college would back up the whole street
  const tick = (v, s) => { if ((v.pokeT || 0) > 0) return false; v.pokeT = s; return true; };
  function grab(v, b, x, y, sp) { if (sp < 3 || !tick(v, 0.16)) return; GAME.sparks(x, y, v.z + 0.4, 5); SFX.slap(x, y, sp); GAME.hurtCar(v, 0.5, null, null); v.av += b.k * Math.min(0.22, sp * 0.012); v.vx *= 0.985; v.vy *= 0.985; }
  function props(v, b, sp) {
    for (const e of BUMP.near(b.x, b.y, 0.6)) { if (e.z1 < v.z + 0.3 || e.z0 > v.z + 0.5) continue; const h = BUMP.over(b, e); if (!h) continue; if (!e.solid && (e.soft || e.hard < 2.5 && sp > 2 + e.hard)) { GAME.smash(e, v.vx, v.vy); if (!e.soft) { GAME.fire("broke", e.k); SFX.slap(e.x, e.y, sp); v.vx *= 0.99; v.vy *= 0.99; } } else grab(v, b, h[3], h[4], sp); }
    if (BUMP.house(b.x + b.c * b.hw * b.k, b.y + b.s * b.hw * b.k)) grab(v, b, b.x, b.y, sp);
  }
  function next(v, b, o, sp) {
    const h = BUMP.over(b, BUMP.carBox(o)); if (!h || sp < 3 || !tick(v, 0.22)) return; GAME.sparks(h[3], h[4], v.z + 0.45, 7); SFX.slap(h[3], h[4], sp); if (o.away || v.away) return;
    GAME.hurtCar(o, 1.5, null, h[3], h[4]); if (v === car) GAME.hurtCar(v, 0.4, null, null); if (o.mode !== "lane") o.av += b.k * 0.12; else if (o.driver && Math.random() < 0.3) SFX.horn(o, 0.5);
  }
  hooks.step.push(dt => {
    for (const v of cars) {
      if (!v.spec.poke || v.dead || v.hidden || v.gone) continue; if (v.pokeT > 0) v.pokeT -= dt; const mine = v === car; if (!mine && (car === player || Math.abs(v.x - car.x) > 9 || Math.abs(v.y - car.y) > 9)) continue; const sp = Math.hypot(v.vx, v.vy); if (sp < 1) continue;
      for (const b of BUMP.pokes(v)) { if (mine) props(v, b, sp); for (const o of mine ? NPC.near(v.x, v.y, 8) : [car]) if (o !== v && o.spec && !o.gone && Math.abs(o.z - v.z) < 1.2) next(v, b, o, sp); }
    }
  });
  return { HOME, park, around, rod, spin, poke, rings };
})();
