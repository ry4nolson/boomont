// how somebody fights. the clips only ever moved the arms, so everybody stood there flat footed slapping the air. this does the whole body:
// one foot forward, chin down, hands up, feet that stay where they're put till it's time for a step, and four punches that turn the hips and reach the other guy.
// people.js asks for it when somebody's got `stance` (squared up), is swinging (`pose` from 3 to 4) or just got hit (`jolt`).
// on a person: `mark` is who they're fighting, `eye` is how high their face is, so a short guy doesn't get swung over, `blow` is which punch (0 jab, 1 cross, 2 hook, 3 uppercut), `cover` is hiding behind their hands, `took` is which punch hit them, `won` is seconds left of being proud of it.
"use strict";
const FISTS = (() => {
  // LAND is how far through a swing it gets there. you're quick, everybody else winds up so you can see it coming (brawl.js has the same number in seconds)
  const LAND = 0.3, SLOW = 0.525, SIZE = 1.08, ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const turn = (x, y, z) => { const s = Math.sin(x / 2), c = Math.cos(x / 2), t = Math.sin(y / 2), d = Math.cos(y / 2), r = Math.sin(z / 2), e = Math.cos(z / 2); return mul(mul([0, t, 0, d], [s, 0, 0, c]), [0, 0, r, e]); };      // tip forward, then face that way
  const spun = (q, x, y, z) => { const [a, b, c, w] = q, u = 2 * (b * z - c * y), v = 2 * (c * x - a * z), n = 2 * (a * y - b * x); return [x + w * u + b * n - c * v, y + w * v + c * u - a * n, z + w * n + a * v - b * u]; };

  // the turn that takes one direction to another and keeps a second one lined up too. arms need both, or the elbow gets wrung out like a rag and the fist ends up sideways
  const unit = v => { const l = Math.hypot(...v) || 1; return v.map(e => e / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], three = (a, b) => { const x = unit(a), z = unit(cross(x, b)); return [x, cross(z, x), z]; };
  const onto = (a, b, c, d) => { const F = three(a, b), G = three(c, d), m = (i, j) => G[0][i] * F[0][j] + G[1][i] * F[1][j] + G[2][i] * F[2][j], t = m(0, 0) + m(1, 1) + m(2, 2); if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(m(2, 1) - m(1, 2)) / s, (m(0, 2) - m(2, 0)) / s, (m(1, 0) - m(0, 1)) / s, s / 4]; } const i = m(0, 0) > m(1, 1) && m(0, 0) > m(2, 2) ? 0 : m(1, 1) > m(2, 2) ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, s = Math.sqrt(1 + m(i, i) - m(j, j) - m(k, k)) * 2, q = [0, 0, 0, 0]; q[i] = s / 4; q[j] = (m(j, i) + m(i, j)) / s; q[k] = (m(k, i) + m(i, k)) / s; q[3] = (m(k, j) - m(j, k)) / s; return q; };

  // the feet: left, ahead, which way it points. left foot's the front one
  const FEET = [[0.13, 0.2, -0.05], [-0.15, -0.24, -0.75]];
  // what each punch does to the rest of them once it's all the way out. hips and chest turn (plus is right shoulder forward), lean, sink, step in. pull is the same numbers for the windup
  const BLOWS = [
    { arm: 1, hip: -0.62, chest: -0.95, lean: 0.16, sink: 0.08, go: 0.17, pull: { hip: -0.4, chest: -0.3, lean: 0.1, sink: 0.1, go: -0.02 } },
    { arm: -1, hip: 0.3, chest: 0.72, lean: 0.24, sink: 0.1, go: 0.24, heel: 0.75, pull: { hip: -0.7, chest: -0.85, lean: 0.06, sink: 0.12, go: -0.07 } },
    { arm: 1, hip: 0.35, chest: 0.6, lean: 0.12, sink: 0.09, go: 0.17, pull: { hip: -0.75, chest: -1.05, lean: 0.18, sink: 0.14, go: 0 } },
    { arm: -1, hip: 0.25, chest: 0.55, lean: -0.04, sink: 0.02, go: 0.25, heel: 0.6, pull: { hip: -0.6, chest: -0.7, lean: 0.34, sink: 0.2, go: 0.02 } },
  ];
  const on = p => !p.down && !p.bend && !p.gun && !!(p.stance || p.jolt !== undefined || (p.pose || 0) >= 3 || p.won > 0 && !(p.amp > 0.05));
  const N = 24 * 4, WAS = new Float32Array(N);

  function pose(p, a, setQ, aim, { T, P, h, dt, two }) {
    const go = on(p); let f = a.fist; if (!f) { if (!go) return; f = a.fist = { k: 0, legs: 1, t: a.seed * 9, y: 0, vy: 0, b: 0, vb: 0, was: 2, c: 0, w: 0, foot: null, hand: null }; } dt = Math.min(dt, 0.05);
    f.k = clamp(f.k + (go ? dt * 9 : -dt * 5), 0, 1); if (p.down) f.k = 0; if (f.k <= 0) { f.foot = f.hand = null; f.y = f.b = f.vy = f.vb = 0; return; }
    f.t += dt; WAS.set(T); const h0 = [h[0], h[1], h[2]], J = P.J, u = J[1] / 0.923, k0 = J[1] / FOLK.data.hips, K = SIZE * (p.tall || 1), t = f.t, q = (b, r) => { setQ(b, ...r); return r; };

    // getting hit. it goes through them like a spring: the head snaps around, the shoulders follow, and they're a half second getting it back
    const J0 = p.jolt; if (J0 !== undefined && (f.was === undefined || J0 < f.was - 0.05)) { const w = p.took ?? 1; f.vy += [-3, -13, 13, -4][w] * (0.85 + a.seed * 0.3); f.vb += [6, 7, 4, 13][w]; } f.was = J0;
    for (let i = 0, s = dt / 2; i < 2; i++) { f.vy += (-95 * f.y - 10 * f.vy) * s; f.y += f.vy * s; f.vb += (-75 * f.b - 9.5 * f.vb) * s; f.b += f.vb * s; } const rock = clamp(f.b, -0.25, 0.9), snap = clamp(f.y, -1, 1), hurt = Math.min(1, Math.abs(rock) * 1.6 + Math.abs(snap));
    f.c += ((p.cover ? 1 : 0) - f.c) * Math.min(1, dt * 12); f.w += ((p.won > 0 ? 1 : 0) - f.w) * Math.min(1, dt * 8);

    // where the punch is at. back is the windup, out is how far it's gotten
    const ps = (p.pose || 0) - 3, B = BLOWS[p.blow ?? (p.jab ? 0 : 1)] || BLOWS[1], c = p.isPlayer || p.you ? LAND : SLOW; let back = 0, out = 0;
    if (ps >= 0 && ps < 1) { back = ease(ps / (c * 0.6)) * (1 - ease((ps - c * 0.62) / (c * 0.3))); out = ps < c ? ease((ps - c * 0.62) / (c * 0.38)) ** 0.8 : 1 - ease((ps - c - 0.1) / (0.86 - c)); }
    const bob = Math.sin(t * 5.2) * 0.012, sway = Math.sin(t * 2.6) * 0.035 * (1 - out), of = (n, g) => mix(mix(g, B.pull[n], back), B[n], out);
    const calm = 1 - f.w, hip = of("hip", -0.5) * calm, chest = (of("chest", -0.55) + snap * 0.35) * calm, lean = (of("lean", 0.13) + f.c * 0.16) * calm - rock * 0.42, sink = (of("sink", 0.075) + f.c * 0.07 + hurt * 0.03) * calm + bob, ahead = of("go", 0) * calm - rock * 0.16 - f.c * 0.05;
    const at = [J[0] + sway * calm, J[1] - sink * u, J[2] + ahead * u]; for (let e = 0; e < 3; e++) h[e] = (at[e] - J[e]) / k0;

    const Q = []; Q[0] = q(0, turn(lean * 0.35, hip, 0)); Q[1] = q(1, turn(lean * 0.6, mix(hip, chest, 0.35), 0)); Q[2] = q(2, turn(lean * 0.85, mix(hip, chest, 0.7), 0)); Q[3] = q(3, turn(lean, chest, snap * 0.1));
    q(4, turn(lean * 0.7 - rock * 0.3, chest * 0.35 + snap * 0.5, 0)); q(5, turn((0.16 + f.c * 0.2) * calm - rock * 0.75, snap * 0.95, snap * 0.25)); Q[6] = q(6, turn(lean, chest, 0.12 * calm)); Q[11] = q(11, turn(lean, chest, -0.12 * calm));
    const X = []; X[0] = at; for (const [b, r] of [[1, 0], [2, 1], [3, 2], [4, 3], [6, 3], [11, 3], [7, 6], [12, 11]]) { const d = spun(Q[r], J[b * 3] - J[r * 3], J[b * 3 + 1] - J[r * 3 + 1], J[b * 3 + 2] - J[r * 3 + 2]); X[b] = [X[r][0] + d[0], X[r][1] + d[1], X[r][2] + d[2]]; }
    p.eye = (X[4][1] + J[16] - J[13]) * K; const nk = X[4], chin = [nk[0], nk[1] + 0.11 * u, nk[2] + 0.08 * u];

    // the hands. up by the chin, unless one of them's got somewhere to be
    const m = p.mark, far = m && !m.down ? Math.hypot(m.x - p.x, m.y - p.y) / K : 1.05, face = [0, clamp(far < 1.8 && m && m.eye ? m.eye / K : J[16], J[16] * 0.72, J[16] * 1.2) + 0.03 * u, clamp(far - 0.24, 0.5, 1.3)], down = hurt * 0.2, pump = Math.sin(t * 9) * 0.09;
    const H = [[chin[0] + mix(0.13, 0.08, f.c), chin[1] - mix(0.03, -0.05, f.c) - down + bob, chin[2] + mix(0.27, 0.15, f.c) + Math.sin(t * 3.1) * 0.02], [chin[0] - mix(0.1, 0.08, f.c), chin[1] - mix(0.05, -0.05, f.c) - down * 0.8, chin[2] + mix(0.15, 0.13, f.c)]], pole = [[0.35, -1, 0], [-0.35, -1, 0]];
    if (back > 0 || out > 0) {
      const i = B.arm > 0 ? 0 : 1, g = H[i], n = p.blow ?? (p.jab ? 0 : 1), pull = n === 2 ? [0.34 * u, chin[1] - 0.06, chin[2] + 0.1] : n === 3 ? [-0.2 * u, at[1] + 0.12 * u, at[2] + 0.16] : [g[0] + B.arm * 0.03, g[1] - 0.05, g[2] - 0.1], to = n === 2 ? [-0.03, face[1], face[2] - 0.02] : n === 3 ? [-0.02, face[1] - 0.05, face[2] - 0.03] : face;
      const s = g.map((v, e) => mix(v, pull[e], back)), arc = Math.sin(out * Math.PI); H[i] = s.map((v, e) => mix(v, to[e], out)); if (n === 2) { H[i][0] += arc * 0.24; pole[0] = [1, mix(-0.8, 0.15, Math.max(back, out)), -0.2]; } if (n === 3) { H[i][2] += arc * 0.1; H[i][1] -= arc * 0.1; } if (n < 2) pole[i] = [B.arm * mix(0.35, 0.7, out), -1, 0];
    }
    if (f.w > 0.01) { const y = J[37] - 0.02; H[1] = H[1].map((v, e) => mix(v, [-0.24 * u, y + (0.42 + pump) * u, 0.1][e], f.w)); H[0] = H[0].map((v, e) => mix(v, [0.27 * u, y - (0.36 - pump * 0.4) * u, 0.2][e], f.w)); pole[1] = [-1, -0.4, 0.2].map((v, e) => mix(pole[1][e], v, f.w)); }
    if (!f.hand) f.hand = [H[0].slice(), H[1].slice()]; else for (let i = 0; i < 2; i++) for (let e = 0; e < 3; e++) f.hand[i][e] += (H[i][e] - f.hand[i][e]) * Math.min(1, dt * (out > 0 ? 45 : 20));
    const len = (i, j) => Math.hypot(J[i * 3] - J[j * 3], J[i * 3 + 1] - J[j * 3 + 1], J[i * 3 + 2] - J[j * 3 + 2]), read = b => [T[b * 4], T[b * 4 + 1], T[b * 4 + 2], T[b * 4 + 3]];
    // the back of each fist: turned out in the guard, up when it's a straight punch or a hook, facing them for an uppercut
    const nb = p.blow ?? (p.jab ? 0 : 1), flip = Math.max(out, nb === 2 ? back : 0), back_ = [[0.85, 0.15, 0.5], [-0.85, 0.15, 0.5]]; if (flip > 0) { const e = B.arm > 0 ? 0 : 1; back_[e] = back_[e].map((v, n) => mix(v, (nb === 3 ? [0, 0.2, 1] : [B.arm * 0.2, 1, 0])[n], flip)); } if (f.w > 0.01) { back_[1] = back_[1].map((v, e) => mix(v, [-0.5, 0, 0.9][e], f.w)); back_[0] = back_[0].map((v, e) => mix(v, [0.9, 0.5, 0][e], f.w)); }
    const UP = [0, 1, 0];
    for (const [i, s, k] of [[0, 6, 1], [1, 11, -1]]) {
      two(s + 1, X[s + 1], f.hand[i], len(s + 1, s + 2), len(s + 2, s + 3), pole[i], k); const r0 = [k, 0, 0], U = spun(read(s + 1), ...r0), W = spun(read(s + 2), ...r0), a1 = unit(cross(U, W)), a2 = unit(cross(U, pole[i])), hinge = a1.map((v, e) => (v - a2[e] * 0.05) * -k);      // an elbow only bends one way
      setQ(s + 1, ...onto(r0, UP, U, hinge)); setQ(s + 2, ...onto(r0, UP, W, hinge)); const H_ = onto(r0, UP, W, back_[i]); setQ(s + 3, ...H_); const r = Math.sin(-k * CURL / 2); setQ(s + 4, ...mul(H_, [0, 0, r, Math.cos(CURL / 2)]));      // straight wrist, and a fist on the end of it
    }

    // the feet. each one stays where it is on the ground till they've moved far enough away from it, then it steps, one at a time
    const sin = Math.sin(p.a), cos = Math.cos(p.a), world = (l, z) => [p.x + (-cos * l + sin * z) * K, p.y + (-sin * l - cos * z) * K], still = p.won > 0; if (!f.foot || Math.hypot(f.foot[0].x - p.x, f.foot[0].y - p.y) > 1.2) f.foot = FEET.map(([l, z]) => { const [x, y] = world(l * u, z * u); return { x, y, s: 1, up: 0 }; });
    for (let i = 0; i < 2; i++) {
      const o = f.foot[i], [l0, z0, yaw] = FEET[i], step = (i ? -0.02 : 0.1) * out * (B.go > 0.2 ? 1.4 : 1), l = (still ? l0 * 0.8 : l0) * u, z = (still ? z0 * 0.25 : z0 + step) * u - rock * 0.12, [x, y] = world(l, z), d = Math.hypot(x - o.x, y - o.y);
      if (o.s >= 1 && d > 0.13 * K && (f.foot[1 - i].s >= 0.75 || d > 0.45)) { o.s = 0; o.fx = o.x; o.fy = o.y; } if (o.s < 1) { o.s = Math.min(1, o.s + dt / 0.17); const e = ease(o.s); o.x = mix(o.fx, x, e); o.y = mix(o.fy, y, e); o.up = Math.sin(o.s * Math.PI) * 0.07; }
      const wx = (o.x - p.x) / K, wy = (o.y - p.y) / K, L = i ? 20 : 16, k = i ? -1 : 1, j = L * 3, lift = i ? (0.35 + (B.heel || 0.2) * out) * calm : Math.max(0, -rock) * 0.2, F = [-cos * wx - sin * wy, J[j + 7] + o.up + Math.sin(lift) * 0.12 * u, J[j + 8] + sin * wx - cos * wy + Math.sin(lift) * 0.03];
      const d0 = spun(Q[0], J[j] - J[0], J[j + 1] - J[1], J[j + 2] - J[2]), yw = still ? k * 0.15 : mix(yaw, i ? 0.05 : yaw, out * (B.arm < 0 ? 1 : 0.3)); two(L, [at[0] + d0[0], at[1] + d0[1], at[2] + d0[2]], F, len(L, L + 1), len(L + 1, L + 2), [Math.sin(yw) + k * 0.12, 0.1, 1], 0); setQ(L + 2, ...turn(lift, yw, 0)); setQ(L + 3, ...turn(lift * 0.25, yw, 0));
    }

    // covering ground, or just getting into it or out of it: the rest comes from whatever they were doing before
    f.legs += ((a.v > 2.3 ? 0 : 1) - f.legs) * Math.min(1, dt * 7); const n4 = (b, k) => { const i = b * 4; let d = 0; for (let e = 0; e < 4; e++) d += T[i + e] * WAS[i + e]; const s = d < 0 ? -1 : 1; setQ(b, ...[0, 1, 2, 3].map(e => mix(WAS[i + e] * s, T[i + e], k))); }, kk = ease(f.k), lk = kk * f.legs;
    if (kk < 1 || lk < 1) { for (let b = 0; b < 24; b++) n4(b, b === 0 || b > 15 ? lk : kk); for (let e = 0; e < 3; e++) h[e] = mix(h0[e], h[e], lk); }
  }

  // knocked out, and getting back up. the fall's a clip, but it was the same one every time and half of it was somebody thinking about sitting down. so it starts later, spins them if it was a hook,
  // picks them up if it was an uppercut, and keeps them on the ground instead of a little over it. `ko` is the punch that did it. getting up is three poses: sit up, get their feet under them, stand
  const UP = 1.5, RAD = [[0, 0.1], [3, 0.11], [5, 0.1], [17, 0.055], [21, 0.055], [18, 0.05], [22, 0.05], [8, 0.045], [13, 0.045]], SPIN = [0.25, 0.5, -1.25, 0.15], yaw = r => [0, Math.sin(r / 2), 0, Math.cos(r / 2)];
  const PO = new Float32Array(72); function lowest(T, P, h, k0) {      // the lowest part of them, from the hips out
    const J = P.J, A = P.A, par = FOLK.data.par; let low = 9; for (let b = 0; b < 24; b++) { const r = par[b]; if (r < 0 || b === 0) { for (let e = 0; e < 3; e++) PO[b * 3 + e] = J[b * 3 + e] + h[e] * k0; continue; } const o = r * 4, i = b * 3, j = r * 3, v = spun([T[o], T[o + 1], T[o + 2], T[o + 3]], ...spun([A[o], A[o + 1], A[o + 2], A[o + 3]], J[i] - J[j], J[i + 1] - J[j + 1], J[i + 2] - J[j + 2])); for (let e = 0; e < 3; e++) PO[i + e] = PO[j + e] + v[e]; }
    for (const [b, r] of RAD) low = Math.min(low, PO[b * 3 + 1] - r); return low;
  }
  function floor(p, a, setQ, { T, P, h, dt, two }) {
    const J = P.J, k0 = J[1] / FOLK.data.hips, u = J[1] / 0.923, all = r => { if (!r) return; const q = yaw(r), [x, y, z] = spun(q, h[0], h[1], h[2]); h[0] = x; h[1] = y; h[2] = z; for (let b = 0; b < 24; b++) { const i = b * 4; setQ(b, ...mul(q, [T[i], T[i + 1], T[i + 2], T[i + 3]])); } };
    if (p.down) {
      const t = p.ko === undefined ? 0 : a.t - 0.5; a.spun = 0; if (p.ko !== undefined) { const hop = p.ko === 3 ? 0.24 : 0.07; h[1] += Math.sin(clamp(t / 0.42, 0, 1) * Math.PI) * hop; a.spun = SPIN[p.ko] * (a.seed > 0.5 || p.ko > 1 ? 1 : -1) * ease(t / 0.5); }
      const on_ = ease((a.t - 0.75) / 0.3); if (on_ > 0) { lowest(T, P, h, k0); const r = Math.atan2(PO[10] - PO[1], Math.hypot(PO[9] - PO[0], PO[11] - PO[2])) * on_, q = turn(-r, 0, 0); for (let b = 0; b < 24; b++) { const i = b * 4; setQ(b, ...mul(q, [T[i], T[i + 1], T[i + 2], T[i + 3]])); } h[1] -= lowest(T, P, h, k0) * on_ / k0; } all(a.spun); return;      // flat on their back, some of them were laying uphill
    }
    // getting up
    a.up_ = Math.min(1, a.up_ + dt / UP * (a.v > 1 ? 2.2 : 1)); const t = a.up_ * UP, q0 = T.slice(), h1 = [h[0], h[1], h[2]], Y = a.spun || 0, key = (hy, hz, lean, tuck, foot, hand, pole) => {
      const at = [0, hy * u, hz * u], D = [turn(lean * 0.7, 0, 0), turn(lean * 0.8, 0, 0), turn(lean * 0.95, 0, 0), turn(lean, 0, 0)]; T.fill(0); for (let b = 0; b < 24; b++) T[b * 4 + 3] = 1; for (let b = 0; b < 4; b++) setQ(b, ...D[b]); setQ(4, ...turn(lean + tuck * 0.5, 0, 0)); setQ(5, ...turn(lean + tuck, 0, 0)); setQ(6, ...D[3]); setQ(11, ...D[3]);
      const X = []; X[0] = at; for (const [b, r] of [[1, 0], [2, 1], [3, 2], [6, 3], [11, 3], [7, 6], [12, 11], [16, 0], [20, 0]]) { const d = spun(D[Math.min(r, 3)], J[b * 3] - J[r * 3], J[b * 3 + 1] - J[r * 3 + 1], J[b * 3 + 2] - J[r * 3 + 2]); X[b] = [0, 1, 2].map(e => X[r][e] + d[e]); }
      const len = (i, j) => Math.hypot(J[i * 3] - J[j * 3], J[i * 3 + 1] - J[j * 3 + 1], J[i * 3 + 2] - J[j * 3 + 2]);
      for (const [i, L, k] of [[0, 16, 1], [1, 20, -1]]) { const [fx, fz] = foot[i], F = [k * fx * u, J[L * 3 + 7], fz * u]; two(L, X[L], F, len(L, L + 1), len(L + 1, L + 2), [k * 0.25, 0.7, 1], 0); }
      for (const [i, s, k] of [[0, 6, 1], [1, 11, -1]]) { const [x, y, z] = hand[i]; two(s + 1, X[s + 1], [k * x * u, y * u, z * u], len(s + 1, s + 2), len(s + 2, s + 3), [k * pole[0], pole[1], pole[2]], k); for (const b of [s + 3, s + 4]) T.copyWithin(b * 4, (s + 2) * 4, (s + 2) * 4 + 4); }
      for (let e = 0; e < 3; e++) h[e] = (at[e] - J[e]) / k0;
    };
    const blend = (Q, H, k) => { for (let b = 0; b < 24; b++) { const i = b * 4; let d = 0; for (let e = 0; e < 4; e++) d += T[i + e] * Q[i + e]; const s = d < 0 ? -1 : 1; setQ(b, ...[0, 1, 2, 3].map(e => mix(Q[i + e] * s, T[i + e], k))); } for (let e = 0; e < 3; e++) h[e] = mix(H[e], h[e], k); };
    const sit = () => key(0.12, -0.3, -0.42, 0.75, [[0.14, 0.32], [0.13, 0.12]], [[0.3, 0.06, -0.62], [0.32, 0.06, -0.58]], [0.4, 0.2, -1]), squat = () => key(0.4, -0.2, 0.95, -0.35, [[0.13, 0.16], [0.13, -0.1]], [[0.16, 0.42, 0.24], [0.3, 0.07, 0.2]], [0.6, 0.3, -0.7]);
    const sat = a.prone ? () => key(0.44, -0.2, 1.3, -0.75, [[0.13, -0.42], [0.13, -0.5]], [[0.2, 0.05, 0.36], [0.2, 0.05, 0.36]], [0.5, 0.2, -0.7]) : sit;      // face down it's hands and knees first
    const A1 = 0.5, B1 = 0.95; if (t < A1) { sat(); all(Y); blend(a.from, a.fh, ease(t / A1)); } else if (t < B1) { sat(); all(Y); const Q = T.slice(), H = [h[0], h[1], h[2]]; squat(); all(Y * 0.5); blend(Q, H, ease((t - A1) / (B1 - A1))); }
    else { squat(); all(Y * 0.5); const Q = T.slice(), H = [h[0], h[1], h[2]]; T.set(q0); for (let e = 0; e < 3; e++) h[e] = h1[e]; blend(Q, H, ease((t - B1) / (UP - B1))); }
    if (a.up_ >= 1) { a.up_ = 0; p.ko = undefined; a.spun = 0; a.prone = false; } const low = lowest(T, P, h, k0); if (t < B1 && low < 0) h[1] -= low / k0;
  }
  const CURL = 2.1;
  return { SIZE, mul, turn, spun, onto, lowest, CURL, LAND, SLOW, UP, BLOWS, FEET, on, pose, floor };
})();
