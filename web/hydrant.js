// hot flash, the giant leopard print fire hydrant on the corner by the old fire station downtown. there's a 24 foot spotted one in that spot for real.
// the leopard's ryan's. the name and what's on the plaque are ours. hit it hard enough and it goes over, and the water does what you'd think (`smash` in game.js).
"use strict";
const HYDRANT = (() => {
  const NAME = "hot flash", C = { x: 295.1, y: 19.9 }, F = [-Math.SQRT1_2, Math.SQRT1_2], R_ = [-F[1], F[0]], A = Math.atan2(F[0], -F[1]), TALL = 7.3, SPOT = 2.1;      // the middle, the way the big cap points (at the intersection), and how many meters the picture of the spots covers
  const PLAQUE = { x: C.x + F[0] * 2.75, y: C.y + F[1] * 2.75 };

  // ---------------------------------------------------------------- one 512 by 256 picture: the spots on the left, the plaque on the right, and a white strip under it for everything that's just a color
  const W = 512, H = 256, EDGE = 16, SKIN = 256, CARD = [296, 4, 208, 230], PLAIN = [400 / W, 1 - 247 / H];
  function sheet() {
    return TEX.canvas(W, H, g => {
      let sd = 409; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, n = 4, S = SKIN / n; g.fillStyle = "#d99b3f"; g.fillRect(0, 0, W, H);
      // it repeats, so whatever hangs off one side comes back in on the other. the extra on the edges is so the far away version doesn't pick up the plaque
      const all = f => { for (const x of [-SKIN, 0, SKIN]) for (const y of [-SKIN, 0, SKIN]) { g.save(); g.translate(EDGE + x, y); f(); g.restore(); } }; g.save(); g.beginPath(); g.rect(0, 0, SKIN + EDGE * 2, H); g.clip(); g.lineCap = "round";
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const x = (i + (j % 2) * 0.5 + 0.5 + (R() - 0.5) * 0.24) * S, y = (j + 0.5 + (R() - 0.5) * 0.24) * S, a = S * (0.27 + R() * 0.06), b = a * (0.78 + R() * 0.2), t = R() * TAU, k = 3 + (R() < 0.5 ? 1 : 0), cut = Array.from({ length: k }, (_, q) => [(q + 0.16 + R() * 0.1) / k * TAU, (q + 0.84 - R() * 0.1) / k * TAU, S * (0.13 + R() * 0.07)]);
        all(() => { g.translate(x, y); g.rotate(t); g.fillStyle = "#a5601f"; g.beginPath(); g.ellipse(0, 0, a, b, 0, 0, TAU); g.fill(); g.strokeStyle = "#1c110a"; for (const [p, q, w] of cut) { g.lineWidth = w; g.beginPath(); g.ellipse(0, 0, a, b, 0, p, q); g.stroke(); } });
        const u = x + S * 0.5, v = y + S * (0.42 + R() * 0.16), r = S * (0.05 + R() * 0.05); all(() => { g.fillStyle = "#1c110a"; g.beginPath(); g.ellipse(u, v, r * 1.4, r, t, 0, TAU); g.fill(); });
      }
      g.restore(); const [cx, cy, cw, ch] = CARD, line = (t, y, f, col) => { const Q = k => `800 ${k}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.font = Q(f); const w = g.measureText(t).width; if (w > cw - 24) g.font = Q(f * (cw - 24) / w); g.fillStyle = col; g.fillText(t, cx + cw / 2, cy + y); };
      g.fillStyle = "#2a1a0e"; g.fillRect(cx - 8, 0, W - cx + 8, 238); g.strokeStyle = "#d9a24a"; g.lineWidth = 3; g.strokeRect(cx + 5, cy + 5, cw - 10, ch - 10); g.textAlign = "center"; g.textBaseline = "middle";
      line("HOT FLASH", 40, 60, "#ffc862"); line("24 feet tall.", 88, 32, "#f6e6c4"); line("409 spots, give or take.", 122, 32, "#f6e6c4"); line("we ordered dalmatian.", 166, 32, "#f6e6c4"); line("no refunds.", 199, 32, "#f6e6c4");
      g.fillStyle = "#ffffff"; g.fillRect(cx - 8, 238, W - cx + 8, 18);
    });
  }

  // ---------------------------------------------------------------- building it
  // before the map gets indexed: nothing else gets put on that corner
  function build(map) { map.areas.push({ k: "clear", own: 1, p: [C.x - 4.5, C.y - 4, C.x + 4, C.y - 4, C.x + 4, C.y + 4, C.x - 4.5, C.y + 4] }); }
  const here = c => c.i === Math.floor(C.x / 250) && c.j === Math.floor(C.y / 250);
  function place(c) { if (here(c)) c.lamps.push({ x: C.x + F[0] * 3, y: C.y + F[1] * 3, z: 0.6, wall: 9, lot: 1, rgb: [2.4, 1.9, 1.2] }); }
  const by = (x, y) => Math.hypot(x - C.x, y - C.y) < 6;      // world.js asks before it puts up a speed limit sign. there was one right in front of it
  // the store's on its northeast side, so it goes down the sidewalk or into the street, never through the wall
  const away = (x, y) => x > 0 && y < x * 0.8 ? (-y > x ? [0, -1] : [0.6, 0.8]).map(v => v * Math.hypot(x, y)) : [x, y];
  function raise(c, { loose, bucket }) {
    if (!here(c)) return; const b = bucket("hydrant"), WHITE = [1, 1, 1], STONE = [0.5, 0.48, 0.44], IRON = [0.05, 0.045, 0.04], STEEL = [0.42, 0.43, 0.45], add = (p, q, k) => p.map((v, i) => v + q[i] * k), X = [R_[0], 0, R_[1]], Z = [F[0], 0, F[1]], Y = [0, 1, 0], O = [C.x, 0, C.y];
    // anything round. o is where it starts, d is the way it goes, e and f are across, prof is [how far along, how fat]. two of the same spot in a row is a hard edge. no color means spots
    function turn(o, d, e, f, prof, K, col) {
      const fat = Math.max(...prof.map(p => p[1])), tiles = Math.max(1, Math.round(fat * TAU / SPOT)); if (!col) K = Math.ceil(K / tiles) * tiles; const per = K / tiles; let s = 0;
      for (let i = 0; i + 1 < prof.length; i++) {
        const [h0, r0] = prof[i], [h1, r1] = prof[i + 1], l = Math.hypot(h1 - h0, r1 - r0); if (l < 1e-4) continue; const s1 = s + l, nr = (h1 - h0) / l, nd = (r0 - r1) / l;
        const at = (k, h, r, v, u) => { const t = k / K * TAU, w = add(e.map(q => q * Math.cos(t)), f, Math.sin(t)), p = add(add(o, d, h), w, r); return [[...p, ...col ? PLAIN : [(EDGE + u / per * SKIN) / W, v / SPOT]], add(w.map(q => q * nr), d, nd)]; };
        for (let k = 0; k < K; k++) { const u = k % per, q = [at(k, h0, r0, s, u), at(k + 1, h0, r0, s, u + 1), at(k + 1, h1, r1, s1, u + 1), at(k, h1, r1, s1, u)], p = q.map(v => v[0]), n = q.map(v => v[1]), m = add(n[0], n[1], 1); if (r1 < 1e-4) b.tri(p[0], p[1], p[2], m, col || WHITE, [n[0], n[1], n[2]]); else if (r0 < 1e-4) b.tri(p[0], p[2], p[3], m, col || WHITE, [n[0], n[2], n[3]]); else b.quad(...p, m, col || WHITE, n); }
        s = s1;
      }
    }
    const bolts = (o, d, e, f, r, n, w, h) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * TAU; turn(add(add(o, e, Math.cos(t) * r), f, Math.sin(t) * r), d, e, f, [[0, w], [h, w], [h, 0]], 6, IRON); } };
    loose("bighydrant", C.x, C.y, A, 1.55, 1.55, TALL, () => {
      turn(O, Y, X, Z, [[0, 1.95], [0.3, 1.95], [0.34, 1.9], [0.34, 0]], 24, STONE);
      const dome = Array.from({ length: 6 }, (_, i) => { const t = i / 6 * Math.PI / 2; return [5.45 + Math.sin(t) * 1.15, 0.36 + Math.cos(t) * 0.89]; });
      turn(O, Y, X, Z, [[0.34, 1.62], [0.72, 1.62], [0.78, 1.56], [0.78, 1.22], [0.95, 1.12], [4.75, 1.08], [4.9, 1.14], [4.95, 1.5], [5.4, 1.5], [5.45, 1.44], ...dome, [6.62, 0.36], [6.78, 0.36], [6.78, 0]], 28);
      turn(add(O, Y, 6.78), Y, X, Z, [[0, 0.21], [0.52, 0.19], [0.52, 0]], 5, IRON); bolts(add(O, Y, 0.78), Y, X, Z, 1.41, 8, 0.1, 0.13); bolts(add(O, Y, 5.42), Y, X, Z, 1.32, 8, 0.1, 0.13);
      // the big cap out front, one on each side, and the chains nobody ever puts back
      for (const [d, e, h, r, out] of [[Z, X, 3.05, 0.68, 1.75], [X, Z, 3.75, 0.5, 1.72], [X.map(v => -v), Z, 3.75, 0.5, 1.72]]) {
        const o = add(O, Y, h); turn(o, d, e, Y, [[0.85, r * 0.86], [out - 0.36, r * 0.86], [out - 0.36, r * 1.12], [out, r * 1.12], [out + 0.1, r * 0.95], [out + 0.1, 0]], 16); turn(add(o, d, out + 0.1), d, e, Y, [[0, r * 0.3], [0.22, r * 0.27], [0.22, 0]], 5, IRON);
        let p = null; for (let i = 0; i <= 7; i++) { const k = i / 7, q = add(add(add(o, d, 1.12 + (out - 1.3) * k), Y, -r * (0.95 + 0.15 * k) - Math.sin(k * Math.PI) * 0.55), e, 0.22 * (1 - k)); if (p) { const m = q.map((v, j) => v - p[j]), l = Math.hypot(...m), t = m.map(v => v / l), a = e, z = [t[1] * a[2] - t[2] * a[1], t[2] * a[0] - t[0] * a[2], t[0] * a[1] - t[1] * a[0]]; turn(p, t, a, z, [[0, 0.045], [l, 0.045]], 5, STEEL); } p = q; }
      }
    }, { keep: 0.5, hard: 6, col: [0.72, 0.46, 0.16], low: 0.08, away });
    // the plaque, tipped back so you can read it
    loose("plaque", PLAQUE.x, PLAQUE.y, A, 0.6, 0.12, 1.5, () => {
      const O2 = [PLAQUE.x, 0, PLAQUE.y], w = 0.56, [cx, cy, cw, ch] = CARD, T = [w * 2, w * 2 * ch / cw], up = [Z[0] * -0.45, 0.893, Z[2] * -0.45], n = [Z[0] * 0.893, 0.45, Z[2] * 0.893], base = add(add(O2, Z, 0.25), Y, 0.42), P = (i, j, o, u, v) => [...add(add(add(base, X, i * w), up, j * T[1]), n, o), u, v], U0 = cx / W, U1 = (cx + cw) / W, V1 = 1 - cy / H, V0 = 1 - (cy + ch) / H;
      const flip = X[0] * F[1] - X[2] * F[0] > 0 ? 1 : -1;      // which end the first letter's on
      b.quad(P(-flip, 0, 0.03, U0, V0), P(flip, 0, 0.03, U1, V0), P(flip, 1, 0.03, U1, V1), P(-flip, 1, 0.03, U0, V1), n, [0.72, 0.72, 0.72]); b.quad(P(-1, 0, -0.03, ...PLAIN), P(1, 0, -0.03, ...PLAIN), P(1, 1, -0.03, ...PLAIN), P(-1, 1, -0.03, ...PLAIN), n.map(v => -v), IRON);
      for (const k of [-1, 1]) b.quad(P(k, 0, -0.03, ...PLAIN), P(k, 0, 0.03, ...PLAIN), P(k, 1, 0.03, ...PLAIN), P(k, 1, -0.03, ...PLAIN), X.map(v => v * k), IRON); for (const j of [0, 1]) b.quad(P(-1, j, -0.03, ...PLAIN), P(1, j, -0.03, ...PLAIN), P(1, j, 0.03, ...PLAIN), P(-1, j, 0.03, ...PLAIN), up.map(v => v * (j ? 1 : -1)), IRON);
      for (const k of [-0.7, 0.7]) turn(add(O2, X, k * w), Y, X, Z, [[0, 0.05], [0.9, 0.05]], 6, IRON);
    }, { keep: 0.93, hard: 1.5, col: [0.16, 0.1, 0.05], low: 0.08 });
  }
  return { NAME, C, F, A, TALL, PLAQUE, sheet, build, by, place, raise };
})();
