// how somebody fights. the clips only ever moved the arms, so everybody stood there flat footed slapping the air. this does the whole body:
// one foot forward, chin down, hands up, feet that stay where they're put till it's time for a step, and four punches that turn the hips and reach the other guy.
// people.js asks for it when somebody's got `stance` (squared up), is swinging (`pose` from 3 to 4) or just got hit (`jolt`).
// on a person: `mark` is who they're fighting, `blow` is which punch (0 jab, 1 cross, 2 hook, 3 uppercut), `cover` is hiding behind their hands, `took` is which punch hit them, `won` is seconds left of being proud of it.
"use strict";
const FISTS = (() => {
  // LAND is how far through a swing it gets there. you're quick, everybody else winds up so you can see it coming (brawl.js has the same number in seconds)
  const LAND = 0.3, SLOW = 0.525, SIZE = 1.08, ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const turn = (x, y, z) => { const s = Math.sin(x / 2), c = Math.cos(x / 2), t = Math.sin(y / 2), d = Math.cos(y / 2), r = Math.sin(z / 2), e = Math.cos(z / 2); return mul(mul([0, t, 0, d], [s, 0, 0, c]), [0, 0, r, e]); };      // tip forward, then face that way
  const spun = (q, x, y, z) => { const [a, b, c, w] = q, u = 2 * (b * z - c * y), v = 2 * (c * x - a * z), n = 2 * (a * y - b * x); return [x + w * u + b * n - c * v, y + w * v + c * u - a * n, z + w * n + a * v - b * u]; };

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
    const nk = X[4], chin = [nk[0], nk[1] + 0.11 * u, nk[2] + 0.08 * u];

    // the hands. up by the chin, unless one of them's got somewhere to be
    const m = p.mark, far = m && !m.down ? Math.hypot(m.x - p.x, m.y - p.y) / K : 1.05, face = [0, J[16] + 0.03 * u, clamp(far - 0.24, 0.5, 1.3)], down = hurt * 0.2, pump = Math.sin(t * 9) * 0.09;
    const H = [[chin[0] + mix(0.13, 0.08, f.c), chin[1] - mix(0.03, -0.05, f.c) - down + bob, chin[2] + mix(0.27, 0.15, f.c) + Math.sin(t * 3.1) * 0.02], [chin[0] - mix(0.1, 0.08, f.c), chin[1] - mix(0.05, -0.05, f.c) - down * 0.8, chin[2] + mix(0.15, 0.13, f.c)]], pole = [[0.35, -1, 0], [-0.35, -1, 0]];
    if (back > 0 || out > 0) {
      const i = B.arm > 0 ? 0 : 1, g = H[i], n = p.blow ?? (p.jab ? 0 : 1), pull = n === 2 ? [0.34 * u, chin[1] - 0.06, chin[2] + 0.1] : n === 3 ? [-0.2 * u, at[1] + 0.12 * u, at[2] + 0.16] : [g[0] + B.arm * 0.03, g[1] - 0.05, g[2] - 0.1], to = n === 2 ? [-0.03, face[1], face[2] - 0.02] : n === 3 ? [-0.02, face[1] - 0.05, face[2] - 0.03] : face;
      const s = g.map((v, e) => mix(v, pull[e], back)), arc = Math.sin(out * Math.PI); H[i] = s.map((v, e) => mix(v, to[e], out)); if (n === 2) { H[i][0] += arc * 0.24; pole[0] = [1, mix(-0.8, 0.15, Math.max(back, out)), -0.2]; } if (n === 3) { H[i][2] += arc * 0.1; H[i][1] -= arc * 0.1; } if (n < 2) pole[i] = [B.arm * mix(0.35, 0.7, out), -1, 0];
    }
    if (f.w > 0.01) { const y = J[37] - 0.02; H[1] = H[1].map((v, e) => mix(v, [-0.24 * u, y + (0.42 + pump) * u, 0.1][e], f.w)); H[0] = H[0].map((v, e) => mix(v, [0.27 * u, y - (0.36 - pump * 0.4) * u, 0.2][e], f.w)); pole[1] = [-1, -0.4, 0.2].map((v, e) => mix(pole[1][e], v, f.w)); }
    if (!f.hand) f.hand = [H[0].slice(), H[1].slice()]; else for (let i = 0; i < 2; i++) for (let e = 0; e < 3; e++) f.hand[i][e] += (H[i][e] - f.hand[i][e]) * Math.min(1, dt * (out > 0 ? 45 : 20));
    const len = (i, j) => Math.hypot(J[i * 3] - J[j * 3], J[i * 3 + 1] - J[j * 3 + 1], J[i * 3 + 2] - J[j * 3 + 2]), read = b => [T[b * 4], T[b * 4 + 1], T[b * 4 + 2], T[b * 4 + 3]];
    for (const [i, s, k] of [[0, 6, 1], [1, 11, -1]]) {
      two(s + 1, X[s + 1], f.hand[i], len(s + 1, s + 2), len(s + 2, s + 3), pole[i], k); T.copyWithin((s + 3) * 4, (s + 2) * 4, (s + 3) * 4); const r = Math.sin(-k * CURL / 2); setQ(s + 4, ...mul(read(s + 3), [0, 0, r, Math.cos(CURL / 2)]));      // and a fist on the end of it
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
  const CURL = 2.1;
  return { CURL, LAND, SLOW, BLOWS, FEET, on, pose };
})();
