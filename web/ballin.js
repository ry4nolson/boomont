// how somebody moves with a basketball. hoops.js says what they're doing (`w`), this works out every bone so the hands end up on the ball and
// the feet stay where they got put down. spots are in meters on somebody regular sized, from between their feet: left, up, ahead. it scales from there.
"use strict";
const BALLIN = (() => {
  const Q = [0, 0, 0, 1], len = v => Math.hypot(v[0], v[1], v[2]) || 1e-6, unit = v => { const l = len(v); return [v[0] / l, v[1] / l, v[2] / l]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, near = (dt, r) => 1 - Math.exp(-dt * r);
  // the shortest way to turn one direction into another
  function aim(f, d) { const c = cross(f, d), w = 1 + dot(f, d); if (w < 1e-4) return [0, 0, 1, 0]; const l = Math.hypot(c[0], c[1], c[2], w); return [c[0] / l, c[1] / l, c[2] / l, w / l]; }
  // a hand or a forearm. it points along d and the palm looks along n. k is 1 for the left one
  function palm(k, d, n) {
    d = unit(d); n = unit(add(n, d, -dot(n, d))); const c = cross(d, n), z = [0, 0, -k];      // people.json has everybody standing in a t, palms down
    const m = (r, s) => d[r] * (s === 0 ? k : 0) + n[r] * (s === 1 ? -1 : 0) + c[r] * z[s], t = m(0, 0) + m(1, 1) + m(2, 2); let q;
    if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m(2, 1) - m(1, 2)) / s, (m(0, 2) - m(2, 0)) / s, (m(1, 0) - m(0, 1)) / s, s / 4]; } else if (m(0, 0) > m(1, 1) && m(0, 0) > m(2, 2)) { const s = Math.sqrt(1 + m(0, 0) - m(1, 1) - m(2, 2)) * 2; q = [s / 4, (m(0, 1) + m(1, 0)) / s, (m(0, 2) + m(2, 0)) / s, (m(2, 1) - m(1, 2)) / s]; } else if (m(1, 1) > m(2, 2)) { const s = Math.sqrt(1 + m(1, 1) - m(0, 0) - m(2, 2)) * 2; q = [(m(0, 1) + m(1, 0)) / s, s / 4, (m(1, 2) + m(2, 1)) / s, (m(0, 2) - m(2, 0)) / s]; } else { const s = Math.sqrt(1 + m(2, 2) - m(0, 0) - m(1, 1)) * 2; q = [(m(0, 2) + m(2, 0)) / s, (m(1, 2) + m(2, 1)) / s, s / 4, (m(1, 0) - m(0, 1)) / s]; }
    return q;
  }
  // lean ahead, turn left, tip over
  function tip(x, y, z) { const a = Math.sin(x / 2), b = Math.cos(x / 2), c = Math.sin(y / 2), d = Math.cos(y / 2), e = Math.sin(z / 2), f = Math.cos(z / 2); return [d * a * f + c * b * e, c * b * f - d * a * e, d * b * e - c * a * f, d * b * f + c * a * e]; }
  // two bones to a spot. which way the knee or the elbow goes is up to pole
  function reach(from, to, a, b, pole) { const v = add(to, from, -1), L = len(v), n = unit(v), D = clamp(L, Math.abs(a - b) + 0.01, (a + b) * 0.998), c = clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1), u = unit(add(pole, n, -dot(pole, n))), up = add(n.map(q => q * c), u, Math.sqrt(1 - c * c)), mid = add(from, up, a); return [unit(up), unit(add(add(from, n, D), mid, -1))]; }

  // where somebody's spot is in the world, and the other way around
  const size = p => { const s = 1.08 * (p.tall || 1), u = FOLK.hips(p) / s / 0.983; return [s * u, s * u * (1 + ((p.wide || 1) - 1) * 0.35), (p.z || 0) + (p.hop || 0) + (p.body ? p.body.lift : 0.07) - 0.05]; };
  function out(p, v) { const [s, w, z] = size(p), c = Math.cos(p.a), n = Math.sin(p.a), X = v[0] * w, Z = v[2] * w; return { x: p.x + n * Z - c * X, y: p.y - c * Z - n * X, z: z + v[1] * s }; }
  function into(p, q) { const [s, w, z] = size(p), c = Math.cos(p.a), n = Math.sin(p.a), dx = q.x - p.x, dy = q.y - p.y; return [-(dx * c + dy * n) / w, (q.z - z) / s, (dx * n - dy * c) / w]; }

  // w: drop (knees), lean, turn, roll, wide and stag (feet), toe (up on them), air (feet off the floor), clip 1 lets them run normal, torso how much of the back is ours,
  // L and R hands { p: wrist, n: where the palm looks, f: where the fingers point, e: elbow, curl: how far they're closed around something, 0 is a flat hand }, q how quick, hq how quick the hands are
  const NUM = { drop: 0, lean: 0, turn: 0, roll: 0, wide: 0.3, stag: 0, toe: 0, torso: 1, look: 0 };
  function pose(p, a, K, w) {
    const { T, P, h } = K, dt = K.dt, J = P.J, A = P.A, u = J[1] / 0.983, j = b => [J[b * 3], J[b * 3 + 1], J[b * 3 + 2]], s = p.mv || (p.mv = { ...NUM, all: 0, clip: 1, air: 0, x: p.x, y: p.y, lx: 0, lz: 0, ph: 0, feet: [[0, 0, 0], [0, 0, 0]], hands: [null, null] });
    s.all += ((w ? 1 : 0) - s.all) * near(dt, w ? 14 : 8); { const S = 1.08 * (p.tall || 1) * u, dx = p.x - s.x, dy = p.y - s.y; s.x = p.x; s.y = p.y; if (dt > 0.001 && Math.hypot(dx, dy) < 1) { const c = Math.cos(p.a), n = Math.sin(p.a), k = near(dt, 14); s.lz += ((dx * n - dy * c) / dt / S - s.lz) * k; s.lx += (-(dx * c + dy * n) / dt / S - s.lx) * k; } }
    if (!w) { if (s.all < 0.02) { s.hands = [null, null]; s.all = 0; return; } w = s.was || {}; } s.was = w; const all = s.all, f = near(dt, w.q || 13); for (const k in NUM) s[k] += ((w[k] ?? NUM[k]) - s[k]) * f;
    const put = (b, q, k) => { const i = b * 4; let d = T[i] * q[0] + T[i + 1] * q[1] + T[i + 2] * q[2] + T[i + 3] * q[3], g = d < 0 ? -k : k, l = 0; for (let e = 0; e < 4; e++) { Q[e] = T[i + e] * (1 - k) + q[e] * g; l += Q[e] * Q[e]; } l = 1 / Math.sqrt(l || 1); for (let e = 0; e < 4; e++) T[i + e] = Q[e] * l; };
    const turn = (b, v) => { const i = b * 4, x = T[i], y = T[i + 1], z = T[i + 2], g = T[i + 3], X = A[i], Y = A[i + 1], Z = A[i + 2], V = A[i + 3], q = [g * X + x * V + y * Z - z * Y, g * Y - x * Z + y * V + z * X, g * Z + x * Y - y * X + z * V], r = g * V - x * X - y * Y - z * Z, t = cross(q, v).map(e => e * 2), c = cross(q, t); return [v[0] + r * t[0] + c[0], v[1] + r * t[1] + c[1], v[2] + r * t[2] + c[2]]; };
    const bone = (b, c, at) => add(at, turn(b, add(j(c), j(b), -1)));      // where the next joint is

    // how fast, and which way they're going next to which way they're looking. ahead and quick is a normal run. anything else is little steps
    const v = Math.hypot(s.lx, s.lz), hop = p.hop > 0.04 ? 1 : 0; s.clip += ((w.clip !== 0 && !hop && s.lz > 1.7 && Math.abs(s.lx) < s.lz * 0.75 ? 1 : 0) - s.clip) * near(dt, 11); s.air += (hop - s.air) * near(dt, hop ? 22 : 16); const own = (1 - s.clip) * all, tor = Math.min(1, s.torso) * lerp(1, 0.45, s.clip) * all;
    const st = 0.55 + 0.17 * v; s.ph = (s.ph + dt * v / st) % 1; const go = clamp(v / 0.9, 0, 1), far = st * 0.3 * go, dx = v > 0.05 ? s.lx / v : 0, dz = v > 0.05 ? s.lz / v : 0, bob = Math.sin(s.ph * TAU * 2) * 0.018 * go;
    { const m = [0, -(s.drop * (1 - s.air) + 0.012) + bob + s.toe * 0.07, -s.lean * 0.13], g = 0.9167 / 0.983; for (let e = 0; e < 3; e++) h[e] = lerp(h[e], m[e] * g, own); if (s.clip > 0.01) h[1] -= s.drop * 0.3 * s.clip * all; }
    const L = s.lean, Y = s.turn, R = s.roll; for (const [b, l, y] of [[0, 0.35, 0.25], [1, 0.6, 0.5], [2, 0.85, 0.75], [3, 1, 1], [4, 0.6, 0.6], [5, 0.15, 0.1]]) put(b, tip(L * l + (b > 3 ? s.look : 0), Y * y, R * l), b > 3 ? all * 0.8 : tor);
    const hip = add(j(0), h, J[1] / 0.9167), chest = bone(2, 3, bone(1, 2, bone(0, 1, hip)));

    for (const [i, l, k] of [[0, 16, 1], [1, 20, -1]]) {
      const F = s.feet[i], c = (s.ph + i * 0.5) % 1, up = c > 0.6 ? Math.sin((c - 0.6) / 0.4 * Math.PI) : 0, d = c < 0.6 ? lerp(far, -far, c / 0.6) : lerp(-far, far, ease((c - 0.6) / 0.4)), ank = J[l * 3 + 7] / u, sx = clamp(dx * d, -s.wide * 0.42, s.wide * 0.42);
      const floor = [k * s.wide / 2 + sx, ank + up * 0.09 * go + s.toe * 0.08, dz * d + k * s.stag / 2 + 0.01], o = (w.air || AIR)[i], sky = [o[0], ank + o[1], o[2]], to = mix(floor, sky, s.air); for (let e = 0; e < 3; e++) F[e] = lerp(F[e], to[e], near(dt, 30));
      const H_ = bone(0, l, hip), T_ = F.map(q => q * u); if (s.air > 0.3) T_[1] += (hip[1] - J[1]) * 0.6; const [t, sh] = reach(H_, T_, len(add(j(l + 1), j(l), -1)), len(add(j(l + 2), j(l + 1), -1)), [k * (0.1 + s.wide * 0.5), 0.1, 1]);
      put(l, aim([0, -1, 0], t), own); put(l + 1, aim([0, -1, 0], sh), own); const pt = Math.max(s.toe * 0.55, up * go * 0.35, s.air * 0.75), ft = tip(pt, k * (0.1 + s.wide * 0.35), 0); put(l + 2, ft, own); put(l + 3, tip(pt * (s.air > 0.3 ? 1 : 0.1), k * (0.1 + s.wide * 0.35), 0), own);
    }

    for (const [i, c, k, W] of [[0, 6, 1, w.L], [1, 11, -1, w.R]]) {
      let H = s.hands[i]; if (W) { if (!H) H = s.hands[i] = { p: [...W.p], n: unit(W.n), f: unit(W.f), e: W.e || [k * 0.6, -0.8, -0.35], w: 0, c: W.curl || 0 }; const r = near(dt, W.q || w.hq || 17), t = near(dt, 20); H.p = mix(H.p, W.p, r); H.n = unit(mix(H.n, unit(W.n), t)); H.f = unit(mix(H.f, unit(W.f), t)); H.e = mix(H.e, W.e || [k * 0.6, -0.8, -0.35], t); H.w += (1 - H.w) * near(dt, 18); H.c += ((W.curl || 0) - H.c) * t; } else if (H) { H.w *= Math.exp(-dt * 9); if (H.w < 0.02) { s.hands[i] = null; continue; } } else continue;
      const g = H.w * all, hi = clamp((H.p[1] - 1.35) / 0.55, 0, 1); put(c, tip(L, Y, k * hi * 0.5 + R), g); const S = bone(c, c + 1, bone(3, c, chest)), [x, y] = reach(S, H.p.map(q => q * u), len(add(j(c + 2), j(c + 1), -1)), len(add(j(c + 3), j(c + 2), -1)), H.e);
      put(c + 1, aim([k, 0, 0], x), g); put(c + 2, palm(k, y, mix(H.n, H.f, 0.15)), g); const q = palm(k, H.f, H.n); put(c + 3, q, g); { const s = -k * Math.sin(H.c / 2), o = Math.cos(H.c / 2), [x, y, z, r] = q; put(c + 4, H.c > 0.01 ? [x * o + y * s, y * o - x * s, z * o + r * s, r * o - z * s] : q, g); }
    }
  }
  const AIR = [[0.1, 0.1, -0.16], [-0.1, 0.05, -0.04]];

  // ---------------------------------------------------------------- the moves. each one says where the ball is, or what the body's doing about it
  const key = (t, l) => { let i = 0; while (i < l.length - 2 && t > l[i + 1][0]) i++; return mix(l[i][1], l[i + 1][1], ease((t - l[i][0]) / (l[i + 1][0] - l[i][0]))); }, num = (t, l) => key(t, l.map(([a, b]) => [a, [b, 0, 0]]))[0];
  const HOLD = [[0, [-0.05, 1.0, 0.36]], [0.28, [-0.04, 1.08, 0.36]], [0.66, [-0.1, 1.76, 0.32]], [1, [-0.1, 1.83, 0.3]]], UPTO = [-0.11, 2.21, 0.4];
  // how far into it, then how far through letting go
  const shot = (h, r) => mix(key(h, HOLD), UPTO, r), DUNK = { one: [[0, [-0.3, 0.8, 0.4]], [0.24, [-0.12, 1.1, 0.34]], [0.62, [-0.3, 1.98, -0.1]], [0.86, [-0.16, 2.14, 0.3]], [1, [0, 1.98, 0.5]]], two: [[0, [-0.25, 0.8, 0.4]], [0.24, [0, 1.1, 0.34]], [0.62, [0, 1.98, -0.02]], [0.86, [0, 2.14, 0.3]], [1, [0, 1.96, 0.5]]] }, dunk = (t, k) => key(t, DUNK[k]);
  const R = 0.17, on = (B, n, f, o) => { n = unit(n); f = unit(add(f, n, -dot(f, n))); return { p: add(add(B, n, -R), f, -0.07), n, f, ...o }; };      // a hand on the ball
  const ARM = { grip: (B, q = 45) => ({ L: on(B, [-1, 0, 0.15], [0, 0.45, 0.9], { q }), R: on(B, [1, 0, 0.15], [0, 0.45, 0.9], { q }) }) };
  const move = {
    dribble(B, k, v, off) { const y = Math.max(B[1] + R - 0.01, 0.76), d = { drop: v > 1.7 ? 0.1 : 0.15, lean: v > 1.7 ? 0.3 : 0.34, look: -0.15, wide: 0.36, stag: -k * 0.16, turn: -k * 0.12, q: 11 }, h = { p: [B[0] - k * 0.01, y, B[2] - 0.07], n: [0, -1, 0.05], f: [-k * 0.15, -0.2 - clamp(y - B[1] - R, 0, 0.3), 1], q: 45, e: [k * 0.75, -0.35, -0.7] }, o = off ? { p: [-k * 0.4, 1.08, 0.3], n: [0, -0.3, 1], f: [k * 0.5, 0.45, 0.6] } : v > 1.7 ? null : { p: [-k * 0.36, 0.98, 0.22], n: [0, -0.8, 0.3], f: [k * 0.35, 0.1, 1] }; d[k > 0 ? "L" : "R"] = h; if (o) d[k > 0 ? "R" : "L"] = o; return d; },
    shoot(B, h, r) { const c = ease((h - 0.2) / 0.45), n = mix(mix([0.7, 0.1, 0.5], [0, 0.72, 0.68], c), [0, 0.35, 1], r), f = mix(mix([0, 0.4, 0.9], [0, 0.7, -0.7], c), [0, 1, 0.1], r); return { clip: 0, drop: num(h, [[0, 0.1], [0.3, 0.21], [0.8, 0.05], [1, 0.02]]) * (1 - r), toe: r, lean: num(h, [[0, 0.3], [0.3, 0.26], [0.75, 0.02], [1, -0.03]]), look: -0.16 * c, wide: 0.32, stag: -0.12, turn: 0.1 * c, q: 22, R: on(B, n, f, { q: 60, e: mix([-0.7, -0.6, -0.2], [-0.12, -1, 0.35], c) }), L: on(B, [-1, 0.05, 0.1], mix([0, 0.45, 0.9], [0, 0.95, 0.15], c), { q: 60 }), air: [[0.1, 0.02, -0.02], [-0.1, 0, 0.03]] }; },
    follow(t) { return { clip: 0, drop: t > 0.6 ? 0.1 : 0, lean: 0.02, look: -0.2, wide: 0.32, stag: -0.12, R: { p: [-0.15, 2.05, 0.27], n: [0.1, -0.95, -0.25], f: [0.05, -0.45, 0.9], e: [-0.2, -1, 0.3], q: 30 }, L: { p: [0.2, 1.8, 0.26], n: [-1, 0, 0.2], f: [0, 1, 0.25] }, air: [[0.1, 0.03, -0.08], [-0.1, 0.01, 0]] }; },
    dunk(B, t, k) { const s = ease((t - 0.8) / 0.2), c = ease((t - 0.24) / 0.3), g = c < 0.05 ? {} : { clip: 0 }, w = { ...g, drop: t < 0.24 ? 0.2 : 0, lean: lerp(lerp(0.45, -0.2, c), 0.42, s), look: lerp(-0.25 * c, 0.1, s), turn: k === "one" ? lerp(-0.45 * c, 0.2, s) : 0, q: 18, air: s > 0.4 ? [[0.13, 0.32, -0.3], [-0.13, 0.36, -0.26]] : [[0.1, 0.16, -0.34], [-0.12, 0.5, 0.2]] }; if (k === "one") { w.R = on(B, mix(mix([0.6, 0, 0.6], [0.1, 0.25, 1], c), [0, -0.75, 0.6], s), mix(mix([0, 0.4, 0.9], [0, 1, -0.3], c), [0, 0.6, 0.75], s), { q: 60, e: [-1, -0.1, 0.1] }); w.L = t < 0.3 ? on(B, [-1, 0, 0.1], [0, 0.4, 0.9], { q: 45 }) : { p: [0.52, 1.28, 0.12], n: [0, -1, 0.2], f: [0.9, 0.05, 0.4] }; return w; } const f = mix(mix([0, 0.45, 0.9], [0, 1, -0.25], c), [0, 0.55, 0.8], s); w.L = on(B, mix([-1, 0, 0.2], [-0.8, -0.35, 0.5], s), f, { q: 60 }); w.R = on(B, mix([1, 0, 0.2], [0.8, -0.35, 0.5], s), f, { q: 60 }); return w; },
    hang(A, t, k) { const n = [0, -0.5, 0.85], f = [0, 0.8, 0.5], sw = Math.sin(t * 9) * 0.22 * (1 - t), w = { clip: 0, lean: 0.12 - sw, look: 0.1, q: 14, air: [[0.12, 0.2, 0.18 + sw], [-0.12, 0.3, 0.1 + sw]] }; w.R = { p: [A[0] - 0.1, A[1] - 0.05, A[2] - 0.05], n, f, q: 50 }; w.L = k === "one" ? { p: [0.42, 1.2, 0.2], n: [0, -1, 0.2], f: [0.6, 0, 0.7] } : { p: [A[0] + 0.1, A[1] - 0.05, A[2] - 0.05], n, f, q: 50 }; return w; },
    guard(near_, t) { const s = Math.sin(t * 5) * 0.04; return { drop: 0.2, lean: 0.34, look: -0.22, wide: 0.52, q: 10, L: { p: [0.5, 1.0 + s, 0.36], n: [0.1, 0.35, 0.9], f: [0.75, 0.5, 0.35] }, R: { p: [-0.42, (near_ ? 1.32 : 1.06) - s, 0.42], n: [0, 0.1, 1], f: [-0.45, 0.85, 0.2] } }; },
    contest() { return { drop: 0.06, lean: 0.08, look: -0.25, wide: 0.4, R: { p: [-0.16, 1.93, 0.26], n: [0, 0.05, 1], f: [0, 1, 0.1] }, L: { p: [0.48, 1.22, 0.24], n: [0, 0, 1], f: [0.8, 0.5, 0.2] } }; },
    swipe(B, t, k) { const r = Math.sin(clamp(t, 0, 1) * Math.PI), to = [clamp(B[0], -0.5, 0.5), clamp(B[1], 0.6, 1.4), clamp(B[2], 0.3, 0.75)], w = { drop: 0.22, lean: 0.34 + r * 0.22, look: -0.2, wide: 0.5, stag: k * 0.25, turn: -k * 0.4 * r, q: 22, hq: 26 }; w[k > 0 ? "L" : "R"] = { p: mix([k * 0.4, 1.05, 0.3], to, r), n: [-k * 0.6, 0.6, 0.4], f: [-k * 0.3, -0.1, 1] }; w[k > 0 ? "R" : "L"] = { p: [-k * 0.5, 1.1, 0.05], n: [0, -1, 0.3], f: [-k * 0.8, 0.2, 0.4] }; return w; },
    jump(both) { return { lean: 0.02, look: -0.35, clip: 0, q: 20, hq: 24, R: { p: [-0.14, 1.97, 0.18], n: [0, 0, 1], f: [0.02, 1, 0.1] }, L: both ? { p: [0.14, 1.97, 0.18], n: [0, 0, 1], f: [-0.02, 1, 0.1] } : { p: [0.46, 1.3, 0.16], n: [0, -0.6, 0.6], f: [0.8, 0.4, 0.2] }, air: [[0.12, 0.2, -0.26], [-0.1, 0.06, -0.1]] }; },
    carry(B, push) { return { drop: 0.05, lean: 0.12 + push * 0.12, wide: 0.3, stag: push * 0.25, ...ARM.grip(B) }; },
    ready() { const h = k => ({ p: [k * 0.16, 1.14, 0.38], n: [-k * 0.3, 0, 1], f: [-k * 0.1, 0.9, 0.35] }); return { drop: 0.14, lean: 0.22, look: -0.1, wide: 0.4, L: h(1), R: h(-1) }; },
    got() { return { lean: -0.06, look: -0.08, wide: 0.34, turn: 0.15, R: { p: [-0.34, 1.6, 0.22], n: [0.6, 0.1, 0.6], f: [0.1, 1, -0.1], e: [-0.5, -1, 0.1] }, L: { p: [0.36, 1.06, 0.2], n: [-0.6, -0.5, 0], f: [-0.1, 0.4, 0.9] } }; },
    lost() { const h = k => ({ p: [k * 0.2, 1.74, 0.0], n: [-k * 0.35, -1, 0.1], f: [-k, 0.12, -0.05], e: [k, 0.1, 0.25] }); return { lean: 0.12, look: 0.2, wide: 0.28, L: h(1), R: h(-1) }; },
  };
  return { pose, palm, out, into, shot, dunk, move, size };
})();
