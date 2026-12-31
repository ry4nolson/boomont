// the guitar player. he stands in the median on downleaux, right where it meets college dropout on the bridge side, and plays for whoever's stuck at the light. somebody really does this.
// ours has a made up face and no name, and the jokes are about the light, never about him. nobody owes him anything, so there's no cup and no sign.
// this is his guitar, how he holds it, what he plays and what he says. he's a body out of tools/crew/picker.py. fans.js stands him up, and all of this comes down after the title's up (main.js).
"use strict";
window.PICKER = (() => {
  const S = GAME.S, SPOT = { n: "downleaux", x: -2142.6, y: 1220.5, a: -0.42 }, NAME = "the guitar player";

  // ---------------------------------------------------------------- the guitar. meters on him: left, up, ahead, same as BALLIN's. u is along the neck, v is across the strings, w is out the front
  const TILT = 0.3, O = [-0.045, 1.035, 0.262], cs = Math.cos(TILT), sn = Math.sin(TILT), on = (u, v, w) => [O[0] + u * cs - v * sn, O[1] + u * sn + v * cs, O[2] + w - u * 0.1], NUT = 0.525, DEEP = 0.05;
  const HALF = [[0, 0], [0.008, 0.06], [0.04, 0.118], [0.11, 0.168], [0.22, 0.193], [0.34, 0.183], [0.46, 0.15], [0.56, 0.134], [0.66, 0.138], [0.78, 0.147], [0.88, 0.137], [0.95, 0.105], [0.99, 0.056], [1, 0]];
  function wood({ pile, limb, blob }) {
    const g = p => [-p[0], p[1], -p[2]], dir = (u, v, w) => { const a = on(0, 0, 0), b = on(u, v, w); return g([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); }, F = dir(0, 0, 1), B = dir(0, 0, -1), P = (u, v, w) => g(on(u, v, w)), quad = (a, b, c, d, n, col) => pile.quad(P(...a), P(...b), P(...c), P(...d), n, col);
    const TOP = [0.76, 0.53, 0.26], SIDE = [0.2, 0.065, 0.026], EDGE = [0.72, 0.6, 0.4], DARK = [0.035, 0.018, 0.012], STEEL = [0.62, 0.6, 0.54], NECK = [0.27, 0.11, 0.045], U = t => -0.315 + t * 0.505;
    const slab = (x, X, v, V, w, W, col) => { quad([x, v, W], [X, v, W], [X, V, W], [x, V, W], F, col); quad([x, v, w], [X, v, w], [X, v, W], [x, v, W], dir(0, -1, 0), col); quad([x, V, w], [X, V, w], [X, V, W], [x, V, W], dir(0, 1, 0), col); quad([x, v, w], [x, V, w], [x, V, W], [x, v, W], dir(-1, 0, 0), col); quad([X, v, w], [X, V, w], [X, V, W], [X, v, W], dir(1, 0, 0), col); };
    for (let i = 0; i + 1 < HALF.length; i++) {
      const [a, h] = HALF[i], [b, k] = HALF[i + 1], x = U(a), X = U(b), m = q => Math.max(0, q - 0.006); quad([x, -m(h), DEEP], [X, -m(k), DEEP], [X, m(k), DEEP], [x, m(h), DEEP], F, TOP); quad([x, -h, -DEEP], [X, -k, -DEEP], [X, k, -DEEP], [x, h, -DEEP], B, SIDE);
      for (const s of [-1, 1]) { const N = q => { const [t0, h0] = HALF[Math.max(0, q - 1)], [t1, h1] = HALF[Math.min(HALF.length - 1, q + 1)], du = (t1 - t0) * 0.505, dv = h1 - h0, l = Math.hypot(du, dv); return dir(-dv / l, s * du / l, 0); }, n = N(i), o = N(i + 1); pile.quad(P(x, s * h, -DEEP), P(X, s * k, -DEEP), P(X, s * k, DEEP), P(x, s * h, DEEP), n, SIDE, [n, o, o, n]); quad([x, s * m(h), DEEP], [X, s * m(k), DEEP], [X, s * k, DEEP], [x, s * h, DEEP], F, EDGE); }
    }
    const disc = (r, w, col, n = 20) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, h = 0.045; pile.tri(P(h, 0, w), P(h + Math.cos(a) * r, Math.sin(a) * r, w), P(h + Math.cos(b) * r, Math.sin(b) * r, w), F, col); } }; disc(0.061, DEEP + 0.0015, DARK); disc(0.057, DEEP + 0.003, EDGE); disc(0.05, DEEP + 0.0045, [0.008, 0.005, 0.004]);
    { const g_ = [[0.1, -0.055], [0.06, -0.066], [0.0, -0.062], [-0.05, -0.09], [-0.045, -0.125], [0.01, -0.128], [0.075, -0.105]]; for (let i = 1; i + 1 < g_.length; i++) pile.tri(P(...g_[0], DEEP + 0.002), P(...g_[i], DEEP + 0.002), P(...g_[i + 1], DEEP + 0.002), F, [0.09, 0.028, 0.014]); }      // where the pick's been hitting it
    slab(-0.142, -0.108, -0.078, 0.078, DEEP, DEEP + 0.008, DARK); slab(-0.12, -0.117, -0.036, 0.036, DEEP + 0.008, DEEP + 0.012, [0.8, 0.76, 0.66]);
    slab(0.075, NUT, -0.026, 0.026, DEEP, DEEP + 0.007, DARK); for (let i = 1; i < 15; i++) { const u = NUT - 0.645 * (1 - 2 ** (-i / 12)); slab(u - 0.001, u + 0.001, -0.025, 0.025, DEEP + 0.007, DEEP + 0.0085, STEEL); if ([3, 5, 7, 9, 12].includes(i)) slab(u + 0.012, u + 0.017, -0.003, 0.003, DEEP + 0.007, DEEP + 0.0078, [0.8, 0.77, 0.68]); }
    { const n = 7, r = u => 0.0215 + (NUT - u) * 0.012, row = u => Array.from({ length: n }, (_, i) => { const a = i / (n - 1) * Math.PI; return [u, Math.cos(a) * r(u), DEEP - Math.sin(a) * r(u) * 0.95]; }), A = row(0.17), C = row(NUT); for (let i = 0; i + 1 < n; i++) { const a = (i + 0.5) / (n - 1) * Math.PI; quad(A[i], C[i], C[i + 1], A[i + 1], dir(0, Math.cos(a), -Math.sin(a)), NECK); } slab(0.155, 0.2, -0.026, 0.026, -DEEP, DEEP, NECK); }      // the back of the neck, and the heel
    slab(NUT, NUT + 0.004, -0.023, 0.023, DEEP, DEEP + 0.009, [0.8, 0.76, 0.66]); { const q = (u, v, w) => [u, v, DEEP + w - (u - NUT) * 0.24], x = NUT + 0.004, X = NUT + 0.18; quad(q(x, -0.023, 0.002), q(X, -0.037, 0.002), q(X, 0.037, 0.002), q(x, 0.023, 0.002), F, DARK); quad(q(x, -0.023, -0.015), q(X, -0.037, -0.015), q(X, 0.037, -0.015), q(x, 0.023, -0.015), B, NECK); for (const s of [-1, 1]) quad(q(x, s * 0.023, -0.015), q(X, s * 0.037, -0.015), q(X, s * 0.037, 0.002), q(x, s * 0.023, 0.002), dir(0, s, 0), NECK); quad(q(X, -0.037, -0.015), q(X, 0.037, -0.015), q(X, 0.037, 0.002), q(X, -0.037, 0.002), dir(1, 0, 0), NECK);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const u = x + 0.035 + i * 0.05, a = P(...q(u, s * 0.026, -0.007)), b = P(...q(u, s * 0.054, -0.007)), c = P(...q(u, s * 0.056, -0.007)); limb(a, b, 0.0028, 0.0028, STEEL, 5); blob(...c, 0.008, 0.008, 0.006, STEEL, 6, 4); limb(P(...q(u, s * 0.014, 0)), P(...q(u, s * 0.014, 0.014)), 0.003, 0.003, STEEL, 5); } }
    for (let i = 0; i < 6; i++) { const v = (i - 2.5), r = 0.0011 - i * 0.00009; quad([-0.118, v * 0.0108 - r, DEEP + 0.0125], [NUT, v * 0.0072 - r, DEEP + 0.0095], [NUT, v * 0.0072 + r, DEEP + 0.0095], [-0.118, v * 0.0108 + r, DEEP + 0.0125], F, STEEL); }
  }
  // the strap. off the end of the guitar, across his back, over his left shoulder and down to the neck
  const STRAP = [[-0.335, 0.945, 0.29, 0], [-0.285, 0.97, 0.13, 0.6], [-0.272, 1, 0.01, 0.8], [-0.251, 1.053, -0.105, 1], [-0.155, 1.112, -0.178, 1], [-0.062, 1.177, -0.196, 1], [0, 1.261, -0.202, 1], [0.065, 1.356, -0.206, 1], [0.112, 1.454, -0.204, 1], [0.135, 1.56, -0.19, 1], [0.139, 1.63, -0.15, 1], [0.142, 1.655, -0.06, 1], [0.142, 1.65, 0.03, 1], [0.137, 1.565, 0.115, 1], [0.131, 1.438, 0.155, 1], [0.133, 1.305, 0.152, 1], [0.134, 1.2, 0.165, 0.7], [0.135, 1.11, 0.262, 0]], IN = [0, 1.2, -0.02];
  function belt({ pile }) {
    const L = STRAP.map((p, i) => { const a = STRAP[Math.max(0, i - 1)], b = STRAP[Math.min(STRAP.length - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], o = [p[0] - IN[0] * 0, i > 8 && i < 14 ? 0.35 : 0.03, p[2] - IN[2]], c = [d[1] * o[2] - d[2] * o[1], d[2] * o[0] - d[0] * o[2], d[0] * o[1] - d[1] * o[0]], l = Math.hypot(...c) || 1, w = 0.013 + 0.012 * p[3], n = Math.hypot(...o); return { a: [0, 1, 2].map(e => p[e] + c[e] / l * w), b: [0, 1, 2].map(e => p[e] - c[e] / l * w), n: o.map(q => q / n) }; }), g = p => [-p[0], p[1], -p[2]];
    for (let i = 0; i + 1 < L.length; i++) { const p = L[i], q = L[i + 1], n = g(p.n), m = g(q.n), col = [0.05, 0.028, 0.018]; pile.quad(g(p.a), g(q.a), g(q.b), g(p.b), n, col, [n, m, m, n]); }
  }

  // ---------------------------------------------------------------- what he plays. all four are ours. the chords are how you'd really hold them, low string first
  const SHAPE = { C: "x32010", G: "320003", Am: "x02210", F: "xx3211", Em: "022000", D: "xx0232", A: "x02220", Bm: "x24432", E: "022100", Dm: "xx0231", G7: "320001" }, OPEN = [40, 45, 50, 55, 59, 64];
  const SONGS = [
    { n: "the one about the bridge", bpm: 88, meter: 4, how: "pick", go: "C C Am Am F F G G C Em Am F C G C C", tune: { 0: [[0, 72], [4, 76]], 1: [[0, 74], [4, 72]], 2: [[0, 72], [4, 69]], 3: [[2, 71], [4, 72]], 4: [[0, 69], [4, 72]], 5: [[0, 77], [4, 76]], 6: [[0, 74]], 7: [[4, 71]], 8: [[0, 76], [4, 79]], 9: [[0, 79], [4, 76]], 10: [[0, 76], [4, 72]], 11: [[0, 72], [4, 69]], 12: [[0, 67], [4, 72]], 13: [[0, 74], [4, 71]], 14: [[0, 72]] } },
    { n: "the one in G", bpm: 102, meter: 4, how: "strum", go: "G G C G Em Em D D C G D Em C D G G" },
    { n: "the slow dance", bpm: 112, meter: 3, how: "waltz", go: "D D G D Bm Bm A A D D G Em A A D D", tune: { 0: [[0, 74], [4, 78]], 1: [[0, 81]], 2: [[0, 79], [4, 74]], 3: [[0, 78]], 4: [[0, 78], [4, 74]], 5: [[0, 71]], 6: [[0, 73], [4, 76]], 8: [[0, 78], [4, 81]], 9: [[0, 78]], 10: [[0, 79], [4, 83]], 11: [[0, 79]], 12: [[0, 76], [4, 73]], 14: [[0, 74]] } },
    { n: "the one for red lights", bpm: 76, meter: 4, how: "pick", go: "Am Am C G Dm Am E E Am G F C Dm E Am Am", tune: { 0: [[0, 76]], 1: [[0, 74], [4, 72]], 2: [[0, 76], [4, 79]], 3: [[0, 74]], 4: [[0, 77], [4, 74]], 5: [[0, 72], [4, 76]], 6: [[0, 71]], 8: [[0, 76], [4, 81]], 9: [[0, 79], [4, 74]], 10: [[0, 72], [4, 77]], 11: [[0, 76]], 12: [[0, 74], [4, 77]], 13: [[0, 76], [4, 68]], 14: [[0, 69]] } },
  ].map(s => ({ ...s, go: s.go.split(" ") }));
  const REST = 6, TWICE = 2, per = s => s.meter * 2, ends = s => s.go.length * per(s) * TWICE;      // counted in eighths. he goes around twice, then he takes a second
  // which strings at eighth number i: [string, note, how hard, how late in seconds]
  function notes(s, i) {
    const k = i % per(s), bar = Math.floor(i / per(s)) % s.go.length, f = SHAPE[s.go[bar]], N = e => OPEN[e] + +f[e], low = [...f].findIndex(c => c !== "x"), alt = low === 2 ? 3 : 2, out = [], hit = (e, h, d = 0) => { if (f[e] !== "x") out.push([e, N(e), h, d]); };
    if (i >= ends(s) - per(s)) { if (k === 0) for (let e = low; e < 6; e++) hit(e, 0.62, (e - low) * 0.034); return out; }      // the last one, let it ring
    if (s.how === "pick") { if (k === 0 || k === 4) hit(low, k ? 0.62 : 0.78); if (k === 2 || k === 6) hit(alt, 0.5); if (k === 1 || k === 5) hit(3, 0.4); if (k === 3) hit(4, 0.46); if (k === 7) hit(4, 0.42); if (k === 0 && !s.tune[bar]) hit(5, 0.5); }
    else if (s.how === "waltz") { if (k === 0) hit(low, 0.8); if (k === 2 || k === 4) for (const e of [3, 4]) hit(e, 0.4, (e - 3) * 0.012); if (k === 5) hit(3, 0.3); }
    else { if (k === 0) hit(low, 0.8); const down = [2, 4, 6].includes(k), up = [3, 5, 7].includes(k); if (down || k === 0) for (let e = low + (k ? 1 : 2); e < 6; e++) hit(e, k === 2 || k === 6 ? 0.5 : 0.36, (e - low) * 0.008); if (up && k !== 3) for (let e = 5; e > 2; e--) hit(e, 0.27, (5 - e) * 0.007); }
    if (s.tune) for (const [q, m] of s.tune[bar] || []) if (q === k) out.push([5, m, 0.8, 0.01]); return out;
  }
  // one string getting plucked, worked out a sample at a time: a scrape of noise going around in a loop the length of the note, getting duller. nothing to download
  const RATE = 24000, made = {};
  function string(ac, m) {
    if (made[m]) return made[m]; const f = 440 * 2 ** ((m - 69) / 12), N = RATE / f, n = Math.floor(RATE * 2.6), b = ac.createBuffer(1, n, RATE), y = b.getChannelData(0), soft = 0.42 - (m - 40) * 0.004, L = Math.floor(N - soft - 0.2), d = N - L - soft, c = (1 - d) / (1 + d), g = 10 ** (-3 * N / (RATE * (5.2 - (m - 40) * 0.06)));
    const x = new Float32Array(L), at = Math.max(1, Math.round(L * 0.17)); let q = 0, was = 0, last = 0, r = 9 + m; const dice = () => (r = (r * 16807) % 2147483647) / 1073741823.5 - 1; for (let i = 0; i < L; i++) x[i] = q += (dice() - q) * 0.42; { let a = 0; for (const v of x) a += v / L; for (let i = 0; i < L; i++) x[i] -= a; }
    for (let i = 0; i < n; i++) { let v = i < L ? x[i] - (i >= at ? x[i - at] : 0) * 0.8 : 0; if (i > L) { const p = g * (y[i - L] * (1 - soft) + y[i - L - 1] * soft), o = c * (p - last) + was; was = p; last = o; v += o; } y[i] = v; }
    let top = 0; for (let i = 0; i < n; i++) { if (i > n * 0.8) y[i] *= (n - i) / (n * 0.2); top = Math.max(top, Math.abs(y[i])); } for (let i = 0; i < n; i++) y[i] = Math.tanh(y[i] / top * 2.2) / 0.976; return made[m] = b;
  }
  function box(ac, to) { const f = (type, hz, db, Q) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = hz; if (db) b.gain.value = db; if (Q) b.Q.value = Q; return b; }, l = [f("highpass", 75), f("peaking", 108, 5, 1.6), f("peaking", 215, 4, 1.8), f("peaking", 2600, 3, 0.9), f("lowpass", 7500)]; l.reduce((a, b) => (a.connect(b), b)); l[4].connect(to); return { in: l[0], far: l[4], live: [] }; }      // the hollow part
  function pluck(ac, B, [e, m, h, d], t) { t += d + Math.random() * 0.006; const s = ac.createBufferSource(), g = ac.createGain(), o = B.live[e]; s.buffer = string(ac, m); g.gain.setValueAtTime(h * (0.9 + Math.random() * 0.2), t); s.connect(g).connect(B.in); s.start(t); if (o) { o.gain.setTargetAtTime(0, t, 0.018); } B.live[e] = g; }      // same string twice, and the first one quits
  function render(ac, to, s, from, count, t) { const B = box(ac, to), q = 30 / s.bpm; for (let i = 0; i < count; i++) for (const n of notes(s, from + i)) pluck(ac, B, n, t + i * q); }      // a piece of one, for listening to it outside the game

  // ---------------------------------------------------------------- him playing it. `beat` runs the hands and the sound both, so they agree
  let nth = 0, beat = 0, gap = 2, nod = 0, bus = null, sent = -1, hushed = false; const now = () => SONGS[nth % SONGS.length], him = () => F.p && people.includes(F.p) ? F.p : null, up = p => p && !p.down && !p.off, SPOTS = { C: 0.47, G: 0.455, Am: 0.475, F: 0.5, Em: 0.465, D: 0.45, A: 0.46, Bm: 0.43, E: 0.48, Dm: 0.485, G7: 0.47 };
  function hold(p, a, setQ, aim, K) {
    if (!up(p)) return BALLIN.pose(p, a, K, null); const s = now(), i = beat * 2, live = gap <= 0, bar = Math.floor(i / per(s)) % s.go.length, T = U.uT.value, tap = live ? Math.max(0, Math.sin(beat * TAU)) : 0, st = live ? -Math.sin(beat * TAU) : 0, big = s.how === "strum" ? 0.05 : 0.012, u = live ? SPOTS[s.go[bar]] : 0.44;
    const n = on(u, -0.012, -0.0), r = on(live ? 0.02 : -0.03, live ? st * big : -0.03, 0.075), lookD = live ? 0.2 + 0.1 * Math.sin(T * 0.31) : 0.02, hi = nod > 0 ? Math.sin(Math.min(1, nod) * Math.PI) * 0.3 : 0;
    BALLIN.pose(p, a, K, { q: 9, hq: 30, drop: 0.004 + tap * 0.012, lean: 0.03, turn: 0.05 * Math.sin(T * 0.4), roll: 0.02 * Math.sin(beat * Math.PI), wide: 0.34, stag: 0.14, look: lookD + tap * 0.05 + hi,
      L: { p: [n[0] + 0.012, n[1] - 0.112, n[2] - 0.022], n: [-0.25, 0.1, 1], f: [-0.32, 1, 0.12], e: [0.55, -0.8, -0.1], q: 12, curl: 2 }, R: { p: [r[0] - 0.125, r[1] + 0.055 + st * big * 0.5, r[2] + 0.012], n: [0.05, -0.1, -1], f: [0.93, -0.36 + st * big * 3, -0.12], e: [-1, 0.05, -0.25], q: 34, curl: 0.55 } });
  }
  const F = {
    as: { who: "picker", sub: "polo", shirt: "#927046", pants: "#44587a", hair: "#2a2320", tall: 1.01, wide: 1, bend: hold, calm: 1 }, name: NAME, wait: 26, from: 7, to: 21.5, wait4: () => !(env.rain > 0.5), spots: [SPOT],
    bits: [
      ["you've got about forty seconds.", "this one's forty one."],
      ["any requests?", "you've got till it's green."],
      ["best crowd in town right here.", "nobody can leave."],
      ["the bridge is my favorite part of the song.", "it's also right behind you."],
      ["i've never finished one of these out here.", "somebody always gets a green."],
      ["you can hear every truck in town from here.", "most of them are flat."],
      ["the light's on your side today.", "it's red."],
      ["that one's not done. i'm just letting it breathe."],
      ["this one's got nine verses.", "so does the light."],
      ["y'all sound good. that belt's squeaking in key."],
      ["i played four songs for a guy in a bus yesterday.", "he was just waiting on a train."],
      ["wave if you like it. honk if it's green."],
      ["the high string's new.", "the rest of them have seen some things."],
      ["i play better when folks are stuck.", "so, every day."],
    ],
  };
  FANS.add("picker", F);
  const NICE = ["thank you, thank you.", "that's applause around here.", "i'll take it.", "right on the beat, too."];
  let thanks = 0; function honk() { const p = him(); if (!up(p) || car === player || thanks > 0 || Math.hypot(car.x - p.x, car.y - p.y) > 30) return; thanks = 12; nod = 1; if (!S.stars && !MISSIONS.cur && !F.play) HUD.chat(`"${pick(NICE)}"`, 2.2); }
  hooks.step.push(dt => { thanks -= dt; nod = Math.max(0, nod - dt * 1.1); const p = him(); if (!up(p)) { beat = 0; sent = -1; gap = Math.max(gap, 1.5); return; } if (gap > 0) { gap -= dt; if (gap <= 0) { beat = 0; sent = -1; } return; } beat += dt * now().bpm / 60; if (beat * 2 >= ends(now())) { nth++; gap = REST; nod = 1; } });

  let wood_ = null, belt_ = null; const mats = () => patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, side: THREE.DoubleSide }), { fade: 1 });
  function draw() {
    const p = him(), show = p && Math.hypot(p.x - camX, p.y - camY) < 170; if (!show) { for (const m of [wood_, belt_]) if (m && m.count) { m.count = 0; R3.done(m); } return; } if (!wood_) { const m = mats(); wood_ = R3.inst(LETTERING.mold(wood), m, 1, []); belt_ = R3.inst(LETTERING.mold(belt), m, 1, []); }
    const k = FOLK.hips(p) / 0.983, o = BALLIN.out(p, [0, 0, 0]); wood_.count = 1; belt_.count = p.down ? 0 : 1;
    if (p.down) { const a = p.a + 0.5, x = p.x + Math.cos(p.a) * 0.9, y = p.y + Math.sin(p.a) * 0.9; R3.place(wood_, 0, x + Math.sin(a) * O[1] * k, y - Math.cos(a) * O[1] * k, groundAt(x, y, 0).z - (O[2] - DEEP) * k + 0.1, a, Math.PI / 2, 0, k); }      // flat on its back next to him
    else R3.place(wood_, 0, o.x, o.y, o.z, p.a + (p.off ? Math.PI : 0), 0, 0, k); if (!p.down) R3.place(belt_, 0, o.x, o.y, o.z, p.a, 0, 0, k); R3.done(wood_); R3.done(belt_);      // running, it goes around on his back
  }
  hooks.frame.push(() => {
    draw(); const A = SFX.kit, p = him(), d = Math.hypot(car.x - SPOT.x, car.y - SPOT.y), live = up(p) && S.state === "play" && !DEMO.on && !STRESS.on && d < 110, slow = live && d < 24 && car !== player && Math.hypot(car.vx, car.vy) < 3;
    if (A && slow !== hushed) { hushed = slow; if (slow) SFX.radio(-1); else if (car !== player && !car.spec.bike && SFX.station < SFX.names.length) SFX.radio(SFX.station); }      // stop next to him and your radio turns itself down
    if (!A || !live && !bus) return; const t = A.now(); if (!bus) { const g = A.ac.createGain(), q = A.ac.createStereoPanner(); g.gain.value = 0; g.connect(q).connect(A.fx); bus = { g, p: q, b: box(A.ac, g) }; }
    const w = A.at(SPOT.x, SPOT.y, 13); bus.g.gain.setTargetAtTime(live ? w.v * LOUD * clamp((105 - d) / 40, 0, 1) : 0, t, 0.08); bus.b.far.frequency.setTargetAtTime(900 + 7000 / (1 + (d / 32) ** 2), t, 0.1); bus.p.pan.setTargetAtTime(w.p * 0.8, t, 0.1); if (!live || gap > 0) return;
    const s = now(), q = 30 / s.bpm, i = beat * 2; if (sent < i - 1.5) sent = Math.ceil(i) - 1; while (sent + 1 < Math.min(ends(s), i + 1.2)) { sent++; for (const n of notes(s, sent)) pluck(A.ac, bus.b, n, t + Math.max(0, (sent - i) * q)); }
  });
  const LOUD = 0.32;
  return { SPOT, SONGS, SHAPE, F, on, honk, notes, render, string, get him() { return him(); }, get now() { return now(); }, get beat() { return beat; }, get resting() { return gap > 0; }, get bus() { return bus; }, skip() { nth++; beat = 0; sent = -1; gap = 0; } };
})();
