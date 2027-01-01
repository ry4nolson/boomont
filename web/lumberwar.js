// EMPTY DEEZ and SUFFERLAKES: what the two lumber yards look like, and the war. ryan's words: "having the rival lumber yards and having them throw shit, chunk shit at each other across the street".
// nail guns, two by fours out of a bazooka, and potato cannons. it never stops, they're both open 24 hours out of spite. nobody dies, nobody bleeds, and it's never a crime. they get knocked down, they get back up.
// stand on the spot behind either pile of lumber and you're on that side, first to 9. where it all sits is in lumber.js. nothing needs this while the game's loading, so ask for window.LUMBERWAR from anywhere else.
"use strict";
window.LUMBERWAR = (() => {
  const G = GAME.S, { EMPTY, SUFFER, E, S } = LUMBER, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), gauss = () => rand(-1, 1) + rand(-1, 1);

  // ---------------------------------------------------------------- what it looks like
  const WT = [0.92, 0.91, 0.87], BK = [0.05, 0.05, 0.06], ST = [0.52, 0.54, 0.56], RED = [0.6, 0.04, 0.03], TAN = [0.74, 0.66, 0.5], TEAL = [0.03, 0.34, 0.4], SKY = [0.45, 0.66, 0.72], PINE = [0.78, 0.6, 0.36], DKP = [0.6, 0.43, 0.24], YEL = [0.95, 0.68, 0.08], LIT = [1.5, 1.35, 1];
  const SLIM = { "'": 0.4, ".": 0.6, " ": 2.6, I: 2.6 }, long = t => [...t].reduce((n, k) => n + (SLIM[k] ?? 4) + 1.5, -1.5), line = (b, t, put, n, col, w) => { let x = -long(t) / 2; for (const k of t) { const m = SLIM[k] ?? 4; if (k !== " ") LETTERING.write(b, k, (a, y) => put(x + m / 2 + a, y), n, col, w); x += m + 1.5; } };
  const kitOf = (q, bucket, box) => {
    const kit = bucket("kit"), K = CROWBAR.shaper(kit, q.at, q.U, q.N), { P, V } = K, B = (u, n, h, w, t, d, col, a = 0) => { const p = q.at(u, n); box(p.x, h, p.y, w, t, d, q.a + a, "kit", col); };
    // words on something. dir 1 faces the street, -1 faces the store
    const say = (t, u, n, h, wide, col, o = {}) => { const e = o.back ? -1 : 1, k = Math.min(wide / long(t), (o.tall || 9) / 6); line(kit, t, (a, v) => { const p = q.at(u - a * k * e, n); return [p.x, h + v * k, p.y]; }, [q.N[0] * e, 0, q.N[1] * e], col, o.w || 0.6); };
    // words on the side of something, so you can read it coming down the road. e is which side
    const side = (t, u, n, h, wide, col, e, o = {}) => { const k = Math.min(wide / long(t), (o.tall || 9) / 6); line(kit, t, (a, v) => { const p = q.at(u, n + e * a * k); return [p.x, h + v * k, p.y]; }, [q.U[0] * e, 0, q.U[1] * e], col, o.w || 0.7); };
    const face = (a, b, c, d, n, col) => kit.quad(P(...a), P(...b), P(...c), P(...d), V(...n), col), tri = (a, b, c, n, col) => kit.tri(P(...a), P(...b), P(...c), V(...n), col);
    // a metal roof with two sides, standing seams and all. the top runs along u
    const gable = (u0, u1, n0, n1, h0, h1, col, end) => { const m = (n0 + n1) / 2, N = Math.max(1, Math.round((u1 - u0) / 1.1)), r = (h1 - h0) / (n1 - m); for (let i = 0; i < N; i++) { const a = lerp(u0, u1, i / N), b = lerp(u0, u1, (i + 1) / N), c = col.map(v => v * (i % 2 ? 1 : 0.9)); face([a, h0, n1], [b, h0, n1], [b, h1, m], [a, h1, m], [0, 1, r], c); face([a, h0, n0], [b, h0, n0], [b, h1, m], [a, h1, m], [0, 1, -r], c); } for (const [u, e] of [[u0, -1], [u1, 1]]) tri([u, h0, n0], [u, h0, n1], [u, h1, m], [e, 0, 0], end); };
    // a little one on the front of a big one, pointed at the street
    const peak = (u, w, n0, n1, h0, h1, col, front) => { const r = (h1 - h0) / (w / 2); for (const e of [-1, 1]) face([u + e * w / 2, h0, n0], [u + e * w / 2, h0, n1], [u, h1, n1], [u, h1, n0], [e * r, 1, 0], col); tri([u - w / 2, h0, n1 - 0.06], [u + w / 2, h0, n1 - 0.06], [u, h1, n1 - 0.06], [0, 0, 1], front); };
    return { kit, B, say, side, face, tri, gable, peak, ...K };
  };
  const TAU_ = Math.PI * 2;
  // a hex nut as big as a truck. there's nothing in it, that's the name of the place. it stands up and looks at the street
  function nut({ face }, u, h, n, R, r, t, col) {
    const K = 24, hex = i => { const a = i / K * TAU_, m = ((a % (TAU_ / 6)) + TAU_ / 6) % (TAU_ / 6) - TAU_ / 12, q = R * Math.cos(TAU_ / 12) / Math.cos(m); return [Math.cos(a) * q, Math.sin(a) * q]; }, rnd = (i, q) => [Math.cos(i / K * TAU_) * q, Math.sin(i / K * TAU_) * q];
    for (let i = 0; i < K; i++) { const a = hex(i), b = hex(i + 1), c = rnd(i, r), d = rnd(i + 1, r), m = (i + 0.5) / K * TAU_, g = Math.round((i - 1.5) / 4) * TAU_ / 6 + TAU_ / 12, P = (p, z) => [u + p[0], h + p[1], n + z]; for (const e of [-1, 1]) face(P(a, e * t / 2), P(b, e * t / 2), P(d, e * t / 2), P(c, e * t / 2), [0, 0, e], col); face(P(a, -t / 2), P(a, t / 2), P(b, t / 2), P(b, -t / 2), [Math.cos(g), Math.sin(g), 0], col.map(v => v * 0.9)); face(P(c, -t / 2), P(c, t / 2), P(d, t / 2), P(d, -t / 2), [-Math.cos(m), -Math.sin(m), 0], col.map(v => v * (i % 2 ? 0.45 : 0.6))); }
  }
  // the saddest duck in town. u, h, n is where he sits
  function duck({ blob, limb }, u, h, n, s) {
    const Y = [0.98, 0.72, 0.1], O = [0.95, 0.38, 0.05], B = (a, b, c, x, y, z, col, i = 14, j = 10) => blob(u + a * s, h + b * s, n + c * s, x * s, y * s, z * s, col, i, j); B(0, 0.75, -0.2, 0.95, 0.78, 1.25, Y, 18, 12); B(0, 1.15, -1.35, 0.35, 0.3, 0.45, Y); B(0, 1.95, 0.55, 0.66, 0.64, 0.64, Y, 16, 12); for (const e of [-1, 1]) { B(e * 0.9, 0.85, -0.3, 0.2, 0.45, 0.8, [0.88, 0.6, 0.06]); B(e * 0.27, 2.12, 1.06, 0.16, 0.2, 0.1, WT, 10, 8); B(e * 0.25, 2.06, 1.14, 0.08, 0.1, 0.06, BK, 8, 6); limb([u + e * 0.08 * s, h + 2.5 * s, n + 1.02 * s], [u + e * 0.5 * s, h + 2.28 * s, n + 0.98 * s], 0.055 * s, 0.055 * s, BK, 6); B(e * 0.33, 1.72, 1.16, 0.09, 0.15, 0.07, [0.25, 0.75, 1.1], 8, 6); B(e * 0.36, 1.36, 1.1, 0.07, 0.12, 0.06, [0.25, 0.75, 1.1], 8, 6); }
    B(0, 1.8, 1.2, 0.3, 0.1, 0.34, O, 12, 8); for (const e of [-1, 1]) limb([u, h + 1.8 * s, n + 1.42 * s], [u + e * 0.3 * s, h + 1.6 * s, n + 1.22 * s], 0.07 * s, 0.05 * s, O.map(v => v * 0.8), 6);      // the corners of his mouth go down
  }
  const shape = {
    // a long tan metal building, a red band all the way across the front with little peaks on it, and a nut on the roof
    [EMPTY](K, b, Z) {
      const { walls, deck, bucket, box } = K, q = kitOf(E, bucket, box), { B, say, gable, peak, face, limb } = q, f = E.d, F = Z.Es.reduce((a, e) => e.ny > 0.9 && e.l > (a ? a.l : 0) ? e : a, null); Z.wall = "metal"; Z.wc = TAN; Z.pm = "metal"; b.signY = 9; for (const e of Z.Es) if (e.ny > 0.9) e.res.push([0, e.l]);
      walls(b.p, 0, E.h, "metal", TAN, 3.2, 3, false); deck(b, b.p, E.h, 0.35, "metal", TAN, RED, Z.R, { units: 2 }); gable(-33.4, 33.4, -13, f + 2.6, E.h + 0.3, 9.4, [0.66, 0.58, 0.43], TAN);
      B(0, f + 2.62, 3.75, 67, 1.75, 0.14, RED); B(0, f + 2.7, 5.42, 67.1, 0.12, 0.1, WT); B(0, f + 2.7, 3.7, 67.1, 0.12, 0.1, WT); B(0, f + 1.3, 3.7, 66.8, 0.06, 2.5, WT); for (const e of [-33.4, 33.4]) B(e, f + 1.3, 3.75, 0.14, 1.75, 2.7, RED); for (let u = -32; u <= 32.1; u += 8) if (Math.abs(u) > 1) B(u, f + 2.4, 0, 0.22, 3.75, 0.22, WT);
      for (const u of [-25, 25]) { peak(u, 9, f - 6, f + 2.75, 5.4, 7.6, RED.map(v => v * 0.8), RED); B(u, f + 2.72, 5.5, 1, 1, 0.06, WT, Math.PI); }
      peak(0, 30, f - 9, f + 2.85, 5.45, 10.6, RED.map(v => v * 0.8), RED); for (const e of [-1, 1]) limb([e * 15, 5.45, f + 2.9], [0, 10.6, f + 2.9], 0.12, 0.12, WT, 6); say("EMPTY DEEZ", 0, f + 2.84, 6.75, 16.5, [3.1, 3, 2.7], { w: 0.95 }); nut(q, 0, 12.2, f - 6, 2.5, 1.35, 1.3, [0.72, 0.74, 0.76]); B(0, f - 6, 9.4, 3, 0.75, 1.6, ST);
      for (const [t, u, w] of [["LUMBER", 27, 7], ["HARDWARE", 15, 8], ["NUTS NOT INCLUDED", 0, 12], ["PAINT", -15, 6], ["REGRET", -27, 7]]) say(t, u, f + 2.71, 4.6, w, WT, { w: 0.9, tall: 0.95 });
      for (const [u, w] of [[26, 9], [13.5, 7], [-7, 5], [-17, 9]]) { B(u, f + 0.05, 0.6, w, 2.3, 0.08, BK); for (let i = 0, n = Math.round(w / 1.6); i < n; i++) B(u - w / 2 + (i + 0.5) * w / n, f + 0.1, 0.7, w / n - 0.12, 2.1, 0.03, [0.72, 0.68, 0.52]); }
      for (const e of [-0.95, 0.95]) { B(3 + e, f + 0.06, 0, 1.8, 2.6, 0.1, ST); B(3 + e, f + 0.13, 0.12, 1.6, 2.35, 0.03, [1.1, 1, 0.75]); } say("OPEN 24 HOURS", 3, f + 0.2, 3.1, 4, RED, { tall: 0.4 }); say("OUT OF SPITE", -7, f + 0.2, 1.9, 4, RED, { tall: 0.42 }); say("WE PRICE MATCH", 26, f + 0.2, 2.25, 7, RED, { tall: 0.5 }); say("AND RETURN FIRE", 26, f + 0.2, 1.45, 7, RED, { tall: 0.5 }); say("2X4S ACTUAL SIZE MAY VARY", -17, f + 0.2, 1.85, 8.4, RED, { tall: 0.5 });
      B(-28, f + 0.05, 0, 5, 3.4, 0.1, BK); for (let i = 0; i < 11; i++) B(-28, f + 0.12, 0.05 + i * 0.3, 4.8, 0.27, 0.05 + i % 2 * 0.03, ST);
    },
    // blue metal, a wavy line, and a duck who's had enough
    [SUFFER](K, b, Z) {
      const { walls, deck, bucket, box } = K, q = kitOf(S, bucket, box), { B, say, gable, limb } = q, f = S.d; Z.wall = "metal"; Z.wc = SKY; Z.pm = "metal"; b.signY = 9; for (const e of Z.Es) if (e.ny < -0.9) e.res.push([0, e.l]);
      walls(b.p, 0, S.h, "metal", SKY, 3.2, 3, false); deck(b, b.p, S.h, 0.35, "metal", SKY, TEAL, Z.R, { units: 2 }); gable(-24.5, 24.5, -14.6, f - 1.2, S.h + 0.3, 9, [0.1, 0.36, 0.42], SKY);
      // the front's a big flat wall that goes up past the roof, so it looks like more store than it is
      B(0, f + 0.2, 4.1, 49, 5.3, 0.5, TEAL); B(0, f + 0.3, 9.3, 49.4, 0.2, 0.7, WT); B(0, f + 0.3, 4, 49.4, 0.2, 0.7, WT); say("SUFFERLAKES", 0, f + 0.48, 7.2, 27, [2.8, 3.05, 3.1], { w: 0.95 }); for (let i = 0; i < 40; i++) { const u = k => -20 + k, h = k => 4.95 + Math.sin(k * 0.9) * 0.28; limb([u(i), h(i), f + 0.5], [u(i + 1), h(i + 1), f + 0.5], 0.1, 0.1, [0.9, 2.6, 3.2], 5); }
      duck(q, 0, 9.4, f - 2.2, 1.75); B(0, f + 1.9, 3.5, 30, 0.14, 3.2, TEAL); for (const u of [-14.5, -5, 5, 14.5]) B(u, f + 3.2, 0, 0.24, 3.5, 0.24, WT); say("LUMBER TOOLS SORROW", 0, f + 3.52, 3.57, 13, WT, { tall: 0.3, w: 0.9 });
      for (const [u, w] of [[10, 9], [-9, 8], [-19, 7]]) { B(u, f + 0.05, 0.6, w, 2.3, 0.08, BK); for (let i = 0, n = Math.round(w / 1.6); i < n; i++) B(u - w / 2 + (i + 0.5) * w / n, f + 0.1, 0.7, w / n - 0.12, 2.1, 0.03, [0.5, 0.66, 0.66]); }
      for (const e of [-0.95, 0.95]) { B(1.5 + e, f + 0.06, 0, 1.8, 2.6, 0.1, ST); B(1.5 + e, f + 0.13, 0.12, 1.6, 2.35, 0.03, [0.9, 1.05, 1.1]); } say("OPEN 24 HOURS", 10, f + 0.2, 2.3, 7.5, TEAL, { tall: 0.5 }); say("THEY STARTED IT", 10, f + 0.2, 1.5, 7.5, TEAL, { tall: 0.5 }); say("FREE ESTIMATES", -9, f + 0.2, 2.3, 7, TEAL, { tall: 0.5 }); say("IT'LL BE A LOT", -9, f + 0.2, 1.5, 7, TEAL, { tall: 0.5 }); say("NO RETURNS", -19, f + 0.2, 1.9, 6, TEAL, { tall: 0.6 });
      B(19.5, f + 0.05, 0, 5, 3.4, 0.1, BK); for (let i = 0; i < 11; i++) B(19.5, f + 0.12, 0.05 + i * 0.3, 4.8, 0.27, 0.05 + i % 2 * 0.03, ST);
    },
  };
  // who stands where. y is where they stand, wall is the lumber they hide behind, a is which way they look
  const XS = [-1926, -1914, -1902, -1890], HALF = 1.75, TOP = 1.08, SIDE = [{ q: E, n: EMPTY, tag: "EMPTY DEEZ", y: 1223.1, wall: 1224.7, a: Math.PI, f: 1, col: RED, shirt: "#b3120f", pants: "#3a3f4a", css: "#ff6a55" }, { q: S, n: SUFFER, tag: "SUFFERLAKES", y: 1256, wall: 1254.4, a: 0, f: -1, col: TEAL, shirt: "#12808f", pants: "#4a4034", css: "#5fd4ec" }];
  const SPOT = SIDE.map(s => ({ x: -1908, y: s.y }));
  // everything that isn't the building. all of it falls over if you drive through it
  function raise(i, { loose, box, bucket }) {
    const s = SIDE[i], q = s.q, { B, say, side, limb, peak, blob } = kitOf(q, bucket, box), un = (x, y) => [(x - q.x) * q.U[0] + (y - q.y) * q.U[1], (x - q.x) * q.N[0] + (y - q.y) * q.N[1]], put = (k, x, y, hw, hl, ht, draw, o) => { const [u, n] = un(x, y); loose(k, x, y, q.a, hw, hl, ht, () => draw(u, n), { keep: 0.85, hard: 2, col: PINE, ...o }); }, wood = k => (k % 3 ? PINE : DKP).map(v => v * (0.92 + (k * 7 % 5) * 0.04));
    // what they hide behind: two by sixes, or concrete by the bag
    XS.forEach((x, k) => put("lumberpile", x, s.wall, HALF, 0.45, TOP, (u, n) => {
      if ((k + i) % 2) { for (const e of [-1.2, 0, 1.2]) B(u + e, n, 0, 0.12, 0.12, 0.9, DKP); for (let h = 0; h < 5; h++) for (const e of [-0.22, 0.22]) B(u + (h * 5 % 3 - 1) * 0.05, n + e, 0.12 + h * 0.19, 3.4, 0.17, 0.42, wood(h * 2 + (e > 0) + k)); for (const e of [-1, 1]) B(u + e, n, 0.1, 0.06, 0.985, 0.92, s.col); }
      else { B(u, n, 0, 3.5, 0.12, 0.95, DKP); for (let h = 0; h < 5; h++) for (let j = 0; j < 4; j++) for (const e of [-0.23, 0.23]) { const o = u - 1.29 + j * 0.86 + (h % 2 ? 0.06 : -0.06); B(o, n + e, 0.12 + h * 0.19, 0.82, 0.175, 0.44, [0.66, 0.64, 0.58].map(v => v * (0.94 + (h + j) % 3 * 0.04))); if (e > 0) B(o, n + 0.455, 0.16 + h * 0.19, 0.5, 0.09, 0.012, s.col); } }
    }, { hard: 6, keep: 0.6 }));
    // the big sign by the road. same words both ways, so you get it whichever way you're driving
    { const x = i ? -1933 : -1877, y = i ? 1255.2 : 1223.6; put("bigsign", x, y, 0.3, 2.2, 7.6, (u, n) => { for (const e of [-1.9, 1.9]) B(u, n + e, 0, 0.3, 7.4, 0.3, i ? WT : [0.45, 0.3, 0.18]); B(u, n, 3.6, 0.34, 3.4, 5.2, s.col); B(u, n, 6.95, 0.44, 0.16, 5.4, WT); B(u, n, 3.5, 0.44, 0.16, 5.4, WT); B(u, n, 1.9, 0.3, 1.3, 4.1, WT); for (const e of [-1, 1]) { const o = u + e * 0.18, [a, b] = i ? ["SUFFER", "LAKES"] : ["EMPTY", "DEEZ"]; side(a, o, n, 6.05, 4.6, [3.1, 3, 2.7], e, { w: 0.95, tall: 1.15 }); side(b, o, n, 4.55, 4.6, [3.1, 3, 2.7], e, { w: 0.95, tall: 1.15 }); const [c, d] = i ? ["THEIR BOARDS", "ARE CROOKED"] : ["THEIR HAMMERS", "ARE LEFT HANDED"]; side(c, o - e * 0.01, n, 2.82, 3.8, BK, e, { tall: 0.36 }); side(d, o - e * 0.01, n, 2.28, 3.8, BK, e, { tall: 0.36 }); } }, { keep: 0.6, hard: 6, col: s.col, legs: [-1.9, 1.9].map(e => [0, e, 0.18, 0.18]) }); }
    { const x = i ? -1920 : -1896, y = s.wall + s.f * 0.6; put("yardsign", x, y, 0.95, 0.08, 1.7, (u, n) => { for (const e of [-0.7, 0.7]) B(u + e, n, 0, 0.07, 1.6, 0.07, DKP); B(u, n + 0.05, 0.5, 1.9, 1.15, 0.05, WT); say("DAYS SINCE", u, n + 0.09, 1.48, 1.5, BK, { tall: 0.17 }); say("LAST INCIDENT", u, n + 0.09, 1.24, 1.6, BK, { tall: 0.17 }); say(i ? "0" : "0", u, n + 0.09, 0.83, 1, [0.75, 0.05, 0.04], { tall: 0.5, w: 1 }); }, { hard: 0.5, col: WT }); }
    // the yard. one side sells sheds, the other one sells doghouses to guys who bought a shed without asking
    const stack = (x, y, w, h, k) => put("lumberpile", x, y, w / 2, 0.7, h * 0.3, (u, n) => { for (let j = 0; j < h; j++) { for (const e of [-0.35, 0.35]) B(u + e * w, n, j * 0.3, 0.1, 0.07, 1.35, DKP); for (const e of [-0.45, 0, 0.45]) B(u, n + e, 0.07 + j * 0.3, w - j % 2 * 0.15, 0.22, 0.42, wood(j + k + Math.round(e * 2))); } }, { hard: 6, keep: 0.6 });
    if (!i) { for (const [x, h] of [[-1938, 5], [-1930, 7], [-1869, 6]]) stack(x, 1201, 5.5, h, 1);
      for (const [x, col, t] of [[-1891, [0.55, 0.1, 0.08], "$999"], [-1883.5, [0.3, 0.36, 0.3], "$998"], [-1868, [0.55, 0.45, 0.3], "HAUNTED"]]) put("shed", x, 1212, 1.5, 1.3, 2.9, (u, n) => { B(u, n, 0, 3, 2.1, 2.5, col); peak(u, 3.3, n - 1.4, n + 1.4, 2.1, 3, [0.28, 0.27, 0.27], col); B(u, n + 1.27, 0.1, 1.2, 1.8, 0.05, WT); B(u, n + 1.3, 0.1, 0.05, 1.8, 0.04, col); say(t, u, n + 1.34, 1.25, 1.1, RED, { tall: 0.34, w: 0.9 }); }, { hard: 3, col }); }
    else { for (const [x, y, h] of [[-1931, 1283, 6], [-1931, 1278, 4], [-1881.5, 1283, 7]]) stack(x, y, 5.5, h, 2);
      for (const [x, col] of [[-1924, [0.6, 0.12, 0.1]], [-1920.5, [0.12, 0.3, 0.5]], [-1917, [0.75, 0.62, 0.3]]]) put("doghouse", x, 1275, 0.6, 0.6, 1.3, (u, n) => { B(u, n, 0, 1.1, 0.85, 1.15, col); peak(u, 1.4, n - 0.7, n + 0.7, 0.85, 1.35, WT, col); B(u, n + 0.58, 0.05, 0.5, 0.6, 0.03, BK); }, { hard: 1, col }); put("yardsign", -1920.5, 1271.8, 1.2, 0.06, 1.4, (u, n) => { for (const e of [-1, 1]) B(u + e, n, 0, 0.06, 1.2, 0.06, DKP); B(u, n + 0.04, 0.45, 2.5, 0.95, 0.04, WT); say("DOGHOUSES", u, n + 0.07, 1.15, 2.1, TEAL, { tall: 0.28 }); say("YOU'LL NEED IT", u, n + 0.07, 0.72, 2.1, TEAL, { tall: 0.24 }); }, { hard: 0.4, col: WT }); }
    // what they're shooting
    for (const k of [0, 3]) put("potatoes", XS[k] + 2.9, s.y - s.f * 0.5, 0.45, 0.35, 0.7, (u, n) => { B(u, n, 0, 0.9, 0.42, 0.65, DKP); for (let j = 0; j < 9; j++) blob(u - 0.28 + j % 3 * 0.28, 0.44 + (j > 5) * 0.06, n - 0.18 + (j / 3 | 0) * 0.18, 0.13, 0.1, 0.1, [0.62, 0.45, 0.26], 8, 6); }, { hard: 0.8, col: [0.62, 0.45, 0.26] });
  }

  // ---------------------------------------------------------------- what they've got
  // v is how fast it goes, g how hard it falls, big how close it has to be to get you, off how bad their aim is
  const GUNS_ = [{ n: "nail gun", v: 44, g: 3, big: 0.5, off: 0.55, rate: 0.13 }, { n: "2x4 bazooka", v: 25, g: 13, big: 0.85, off: 0.9, rate: 1.1 }, { n: "potato cannon", v: 23, g: 13, big: 1.15, off: 1, rate: 1.3, lob: 1 }], NAIL = 0, BOARD = 1, TATER = 2;
  // where each one sits on you: left, up from your feet, ahead. then your right hand and your left
  const HOLD = [{ at: [-0.15, 1.34, 0.42], R: [-0.15, 1.26, 0.36], L: [-0.02, 1.3, 0.5], tip: 0.34 }, { at: [-0.24, 1.56, 0.12], R: [-0.24, 1.38, 0.26], L: [-0.1, 1.42, 0.56], tip: 0.95 }, { at: [-0.2, 1.08, 0.3], R: [-0.24, 1.0, 0.12], L: [-0.1, 1.05, 0.58], tip: 0.95 }];
  const MODEL = [
    ({ box, limb }) => { box(0, 0.02, -0.1, 0.11, 0.17, 0.34, YEL); box(0, 0.19, -0.08, 0.1, 0.05, 0.2, BK); limb([0, 0.08, -0.26], [0, 0.06, -0.38], 0.045, 0.03, BK, 8); box(0, -0.16, 0.02, 0.06, 0.2, 0.08, BK); box(0, -0.2, 0.0, 0.05, 0.05, 0.3, ST); box(0, -0.18, -0.22, 0.045, 0.24, 0.1, ST); limb([0, -0.17, 0.05], [0.06, -0.5, 0.2], 0.016, 0.016, [0.9, 0.35, 0.05], 6); },
    ({ box, limb }) => { limb([0, 0, 0.62], [0, 0, -0.85], 0.115, 0.115, [0.2, 0.26, 0.14], 14); limb([0, 0, 0.85], [0, 0, 0.6], 0.2, 0.115, [0.2, 0.26, 0.14], 14); limb([0, 0, -0.84], [0, 0, -0.93], 0.135, 0.135, BK, 14); for (const z of [-0.5, 0.35]) limb([0, 0, z], [0, 0, z - 0.07], 0.125, 0.125, YEL, 14); box(0, -0.25, -0.16, 0.05, 0.18, 0.07, BK); box(0, -0.22, -0.46, 0.05, 0.14, 0.06, BK); box(0.13, 0.05, -0.2, 0.03, 0.12, 0.1, BK); box(0, -0.022, -1.12, 0.1, 0.045, 0.5, PINE); },
    ({ blob, limb }) => { const W = [0.9, 0.9, 0.87], P = [0.4, 0.12, 0.55]; limb([0, 0, 0.36], [0, 0, -0.08], 0.1, 0.1, W, 14); limb([0, 0, 0.44], [0, 0, 0.34], 0.115, 0.115, [0.95, 0.42, 0.05], 10); limb([0, 0, -0.06], [0, 0, -0.16], 0.115, 0.07, W, 14); limb([0, 0, -0.14], [0, 0, -0.95], 0.058, 0.058, W, 12); for (const z of [-0.04, -0.17]) limb([0, 0, z], [0, 0, z - 0.025], z > -0.1 ? 0.118 : 0.072, z > -0.1 ? 0.118 : 0.072, P, 12); blob(0, 0, -0.96, 0.052, 0.052, 0.08, [0.62, 0.45, 0.26], 8, 6); limb([0, -0.1, 0.16], [0, -0.17, 0.16], 0.02, 0.03, BK, 6); },
    ({ limb }) => { limb([0, 0, 0.2], [0, 0, -0.17], 0.016, 0.016, [0.8, 0.82, 0.86], 6); limb([0, 0, -0.17], [0, 0, -0.24], 0.016, 0.002, [0.8, 0.82, 0.86], 6); limb([0, 0, 0.215], [0, 0, 0.195], 0.045, 0.045, [0.8, 0.82, 0.86], 8); },
    ({ box }) => { box(0, -0.03, 0, 0.16, 0.06, 1.7, PINE); for (const z of [-0.855, 0.855]) box(0, -0.028, z, 0.15, 0.056, 0.01, [0.75, 0.1, 0.07]); },
    ({ blob }) => { blob(0, 0, 0, 0.1, 0.095, 0.14, [0.62, 0.45, 0.26], 10, 8); for (const [x, y, z] of [[0.07, 0.05, 0.05], [-0.06, 0.06, -0.04], [0.02, -0.08, 0.07]]) blob(x, y, z, 0.02, 0.02, 0.02, [0.35, 0.23, 0.12], 5, 4); },
  ], MOST = [10, 10, 10, 60, 44, 16];
  let piles = null, shots = [], lying = [], men = null, clock = 0, awake = false, seen = 0;

  const ready = p => p && !p.down && !p.off && !p.flop && !(p.daze > 0) && !(p.spook > 0);
  // how they stand with it. duck goes from 0 to 1
  function hold(p, a, setQ, aim, K) {
    const w = p.lw; if (!w || !ready(p) || p === player && !my) return BALLIN.pose(p, a, K, null); const h = HOLD[w.gun], d = w.duck * 0.46, k = w.kick, e = (o, i) => [o[0], o[1] - d * 1.05 + k * 0.03 + i * (w.up || 0), o[2] - k * 0.09 - d * 0.1];
    BALLIN.pose(p, a, K, { q: 15, drop: d, lean: 0.06 + w.duck * 0.3 - k * 0.14, turn: w.gun === BOARD ? -0.18 : -0.1, wide: 0.42, stag: 0.3, look: -w.duck * 0.2, R: { p: e(h.R, -0.1), n: [1, 0, 0.2], f: [0.15, -0.1, 1], e: [-0.8, -0.7, -0.3], q: 24, curl: 1.3 }, L: { p: e(h.L, 0.25), n: [-0.3, 1, 0], f: [-0.5, 0.2, 0.8], e: [0.6, -0.8, 0.1], q: 24, curl: 1.1 } });
  }
  function hire() {
    men = []; SIDE.forEach((s, i) => XS.forEach((x, k) => { const t = pick([0.95, 1, 1.04, 1.08]), p = makePerson(x, s.y, { job: "stand", look: s.a, a: s.a, oils: "yard", who: pick(["tee", "dad", "overall", "polo", "jeans"]), shirt: s.shirt, pants: s.pants, tall: t, wide: pick([0.95, 1.05, 1.2]), safe: 1, calm: 1, bend: hold }); p.home = [x, s.y]; p.was = p.hp; p.pace = 3.4; p.lw = { side: i, k, gun: (k + i * 2) % 4 % 3, duck: 1, kick: 0, up: 0, st: "down", t: rand(0.3, 2.5), n: 0, nails: 0 }; people.push(p); men.push(p); }));
  }
  function fire_() { if (men) for (const p of men) { const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); } men = null; shots = []; lying = []; }      // everybody goes home

  // ---------------------------------------------------------------- shooting
  // how far up you have to point it to come down right there
  function rise(g, d, dz) { const v2 = g.v * g.v, q = v2 * v2 - g.g * (g.g * d * d + 2 * dz * v2); if (q < 0) return Math.PI / 4; return Math.atan((v2 + (g.lob ? 1 : -1) * Math.sqrt(q)) / (g.g * d)); }
  function shot(p, tx, ty, tz, off) {
    const w = p.lw, g = GUNS_[w.gun], h = HOLD[w.gun], m = BALLIN.out(p, [h.at[0], h.at[1], h.at[2]]), d0 = Math.hypot(tx - m.x, ty - m.y) || 1, x = tx + gauss() * g.off * off * d0 / 32, y = ty + gauss() * g.off * off * d0 / 32, a = Math.atan2(x - m.x, m.y - y), d = clamp(Math.hypot(x - m.x, y - m.y), 3, 44), up = rise(g, d, tz - m.z), c = Math.cos(up), s = Math.sin(up); w.up = clamp(up, -0.3, 1.1); w.kick = 1;
    const q = { k: w.gun, x: m.x + Math.sin(a) * h.tip * c, y: m.y - Math.cos(a) * h.tip * c, z: m.z + h.tip * s, vx: Math.sin(a) * c * g.v, vy: -Math.cos(a) * c * g.v, vz: s * g.v, a, t: 0, side: w.side, by: p, spin: w.gun === BOARD ? rand(5, 11) * (Math.random() < 0.5 ? -1 : 1) : rand(4, 9), roll: rand(-1, 1) }; if (shots.length < 70) shots.push(q); bang(w.gun, q); return q;
  }
  function bang(k, q) {
    const near_ = Math.hypot(q.x - camX, q.y - camY) < 90; if (!near_) return; const K = SFX.kit, n = k === NAIL ? 1 : 7;
    if (!K) { } else if (k === NAIL) K.play(q.x, q.y, 22, (o, t) => { K.burst(o, t, 0.05, "highpass", 2600, 900, 0.42); K.tone(o, t, 0.05, "square", 190, 70, 0.16); K.burst(o, t + 0.05, 0.09, "highpass", 5200, 3600, 0.1); });
    else if (k === BOARD) K.play(q.x, q.y, 40, (o, t) => { K.tone(o, t, 0.32, "sine", 120, 38, 0.95); K.burst(o, t, 0.34, "lowpass", 1900, 160, 0.75); K.burst(o, t + 0.05, 0.3, "bandpass", 700, 240, 0.25); });
    else K.play(q.x, q.y, 36, (o, t) => { K.tone(o, t, 0.2, "sine", 330, 70, 0.9); K.burst(o, t, 0.16, "bandpass", 620, 190, 0.7); });      // thoomp
    for (let i = 0; i < n; i++) R3.puff({ x: q.x, y: q.y, z: q.z, vx: q.vx * rand(0.02, 0.12) + rand(-0.5, 0.5), vy: q.vy * rand(0.02, 0.12) + rand(-0.5, 0.5), vz: rand(0.1, 0.9), life: k ? rand(0.5, 1.1) : 0.2, size: k ? 0.2 : 0.07, grow: k ? 1.2 : 0.6, r: 0.82, g: 0.82, b: 0.8, a: k ? 0.34 : 0.25, drag: 2.5 });
  }
  const dust = (x, y, z, n, c, v = 1.6) => { for (let i = 0; i < n; i++) R3.puff({ x, y, z, vx: rand(-v, v), vy: rand(-v, v), vz: rand(0.3, v * 1.3), life: rand(0.3, 0.7), size: 0.07, grow: 0.5, r: c[0], g: c[1], b: c[2], a: 0.75, grav: 5, drag: 1 }); }, MASH = [0.9, 0.82, 0.55];
  // somebody caught one. nails sting, and it takes a few. the other two put you on your back
  function caught(p, q) {
    const l = Math.hypot(q.vx, q.vy) || 1, dx = q.vx / l, dy = q.vy / l, me = p === player, w = p.lw; if (q.k === NAIL && w) { w.nails++; w.ow = 2.5; SFX.ping(p.x, p.y); dust(p.x, p.y, q.z, 3, [0.9, 0.9, 0.9]); if (me) sting(1); if (w.nails < (me ? 5 : 3)) { if (!me) w.t = Math.max(w.t, 0.3); return; } }
    if (me) { if (since < 3.5) return; since = 0; sting(3); } if (w) { w.nails = 0; w.st = "down"; w.t = rand(0.6, 1.4); } if (!me) p.a = Math.atan2(-dx, dy);
    if (typeof FLOP !== "undefined") FLOP.dropped(p, q.k === NAIL ? { vx: dx * 2.4, vy: dy * 2.4 } : { vx: dx * rand(3, 5.5), vy: dy * rand(3, 5.5), up: rand(2, 4.2) }); SFX.thud(p.x, p.y); dust(p.x, p.y, 1.2, 8, q.k === TATER ? MASH : PINE); if (me || Math.random() < 0.4) SFX.scream(p); scored(p, q);
  }
  // it hurts, but you can't die over there
  function sting(n) { const c = Math.min(n, player.hp - 20); if (c > 0) player.hp -= c; env.hurt = Math.min(0.4, (env.hurt || 0) + n * 0.05); shake = Math.max(shake, n * 1.6); if (!player.flop && player.jolt === undefined) { player.took = 0; player.jolt = 0; jolted = 1; } }
  const mess = q => { if (q.k === TATER) { R3.splat(q.x, q.y, rand(0.35, 0.6), 0, 0.3, 0.25, 0.13, 0.6); dust(q.x, q.y, Math.max(0.1, q.z), 9, MASH, 2.4); SFX.thud(q.x, q.y); } else if (q.k === BOARD) { dust(q.x, q.y, Math.max(0.1, q.z), 4, PINE); SFX.bump(q.x, q.y, 2); } else dust(q.x, q.y, Math.max(0.05, q.z), 1, [0.8, 0.8, 0.8], 1); };
  const mine_ = () => car === player && !player.hidden && !G.dead && !G.busted && !G.mount && !G.swim && !G.enter && !player.down && !player.flop;
  // everything in the air
  function fly(dt) {
    if (!shots.length && !lying.length) return; const C = []; if (shots.length) for (const c of cars) if (!c.gone && !c.prop && Math.abs(c.x + 1908) < 60 && Math.abs(c.y - 1239) < 34) C.push(c); const P = shots.length ? people.filter(p => p !== player && !p.down && !p.hidden && Math.abs(p.x + 1908) < 45 && Math.abs(p.y - 1239) < 30) : []; if (shots.length && mine_()) P.push(player);
    for (let i = shots.length - 1; i >= 0; i--) {
      const q = shots[i], g = GUNS_[q.k], n = Math.ceil(dt * Math.hypot(q.vx, q.vy) / 0.7) || 1, h = dt / n; let done = false; q.t += dt;
      for (let j = 0; j < n && !done; j++) {
        q.x += q.vx * h; q.y += q.vy * h; q.z += q.vz * h; q.vz -= g.g * h;
        // the wood they're hiding behind. it works
        for (const s of SIDE) if (q.z < TOP && Math.abs(q.y - s.wall) < 0.5) for (let k = 0; k < 4; k++) if (Math.abs(q.x - XS[k]) < HALF && standing(s, k)) { if (q.t < 0.1 && q.by.lw && s === SIDE[q.side]) continue; if (q.k === BOARD) { q.vy *= -0.25; q.vx *= 0.4; q.y = s.wall + Math.sign(q.vy) * 0.6; mess(q); } else { mess(q); done = true; } }
        if (done) break; for (const p of P) { if (p === q.by || p.down) continue; const w = p.lw, top = 1.72 * (p.tall || 1) - (w ? w.duck * 0.62 : 0), r = g.big * (q.k === TATER && q.z < 0.6 ? 1 : 0.8); if (q.z > top + 0.15 || q.t < 0.12 || w && w.side === q.side && q.by.lw && p.lw !== q.by.lw || Math.hypot(p.x - q.x, p.y - q.y) > r) continue; if (!w && p !== player && !p.walk) continue; caught(p, q); mess(q); if (q.k === BOARD) { q.vx *= -0.15; q.vy *= -0.15; q.vz = 2; } else done = true; break; }
        if (done) break; for (const c of C) { const dx = q.x - c.x, dy = q.y - c.y, s = Math.sin(c.a), o = Math.cos(c.a), z = q.z - (c.z || 0); if (z > (c.spec && c.ht || c.ht || 1.5) || z < 0.2 || Math.abs(dx * s - dy * o) > c.len / 2 || Math.abs(dx * o + dy * s) > c.wid / 2) continue;
          if (q.hit === c) continue; q.hit = c; if (q.k === NAIL) { SFX.ping(q.x, q.y); GAME.sparks(q.x, q.y, q.z, 2); done = true; } else { SFX.clank(q.x, q.y); mess(q); } if (c === car && c.hp > c.spec.hp * 0.5) { GAME.hurtCar(c, q.k === NAIL ? 0.3 : 2, null, q.x, q.y); shake = Math.max(shake, q.k ? 4 : 1); dinged(); } if (q.k === BOARD) { q.vx = q.vx * -0.2 + c.vx * 0.5; q.vy = q.vy * -0.3 + c.vy * 0.5; q.vz = rand(2, 4); } else done = true; break; }
        if (q.z < 0.05) { if (q.k === BOARD) { q.z = 0.05; if (q.vz < -2.5) { mess(q); q.vz *= -0.32; q.vx *= 0.55; q.vy *= 0.55; q.spin *= 0.6; } else { lying.push({ x: q.x, y: q.y, a: q.a + rand(-1.2, 1.2), t: 14 }); if (lying.length > 26) lying.shift(); done = true; } } else { mess(q); done = true; } }
        else if (q.z < 6 && q.t > 0.15 && buildingAt(q.x, q.y)) { q.z < 5 ? mess(q) : 0; if (q.k === BOARD) { q.vx *= -0.2; q.vy *= -0.2; q.x += q.vx * 0.05; q.y += q.vy * 0.05; if (buildingAt(q.x, q.y)) done = true; } else done = true; }
      }
      if (done || q.t > 6) shots.splice(i, 1);
    }
    for (let i = lying.length - 1; i >= 0; i--) if ((lying[i].t -= dt) < 0) lying.splice(i, 1);
  }
  // somebody drove through the lumber. they still stand there, it just doesn't help anymore
  let things = [], lookT = 0; const standing = (s, k) => { const t = things[SIDE.indexOf(s) * 4 + k]; return !t || !t.gone && !t.hit && !(Math.abs(t.fa || 0) > 0.3); };
  const count = () => { things = []; SIDE.forEach((s, i) => XS.forEach((x, k) => { things[i * 4 + k] = BUMP.near(x, s.wall, 0.4).find(e => e.k === "lumberpile"); })); };

  // one guy. down behind the wood, up, take a shot, back down
  function work(p, dt) {
    const w = p.lw; w.kick = Math.max(0, w.kick - dt * (w.gun === NAIL ? 12 : 4)); if ((w.ow = (w.ow || 0) - dt) < 0) w.nails = 0; if (!ready(p)) { w.st = "down"; w.duck = Math.max(0, w.duck - dt * 3); w.t = rand(0.4, 1.2); return; }
    const want = w.st === "down" ? 1 : 0; w.duck += clamp(want - w.duck, -dt * 5, dt * 5); if (w.tgt && w.st !== "down") p.look = Math.atan2(w.tgt.x - p.x, p.y - w.tgt.y); if (calm > 0 && w.st === "down") return; if ((w.t -= dt) > 0) return;
    if (w.st === "down") { if (Math.random() < 0.12) w.gun = Math.random() * 3 | 0; const L = men.filter(o => o.lw.side !== w.side && ready(o)); if (my && my.side !== w.side && mine_() && Math.random() < 0.5) w.tgt = player; else w.tgt = pick(L); if (!w.tgt) { w.t = 0.5; return; } w.st = "up"; w.t = rand(0.45, 0.8); w.n = w.gun === NAIL ? 4 + (Math.random() * 4 | 0) : 1; return; }
    if (w.n > 0) { const t = w.tgt, o = t.lw; w.n--; w.t = w.n ? GUNS_[w.gun].rate : rand(0.3, 0.6); shot(p, t.x + (t.vx || 0) * (w.gun ? 0.9 : 0.5), t.y + (t.vy || 0) * (w.gun ? 0.9 : 0.5), (t.z || 0) + (w.gun === TATER ? 0.5 : o && o.duck > 0.5 ? 1.15 : 1.35), t === player ? 1 : my && w.side !== my.side ? 1.5 : 2); return; }
    w.st = "down"; w.t = rand(0.9, 2.8) * (my && w.side !== my.side ? 0.6 : 1);      // they try harder once you show up
  }

  // ---------------------------------------------------------------- picking a side
  const GOAL = 9; let my = null, since = 9, still = 0, armed = true, jolted = 0, calm = 0, done_ = 0, rest = 4, play = null, bag = [], quiet_ = 0;
  const no = () => G.stars ? "not with the cops here. they'd want to join." : G.mount ? "no pets on the line." : MISSIONS.cur || CROWBAR.job || SUIT.job || NUDGE.on || HOOPS.on || BRAWL.near ? "you've already got a job." : "";
  function go(p) {
    if (my || done_ > 0 || !men) return ""; const s = SIDE[p.side]; if (car !== player) return `${s.n}. get out and stand behind the lumber if you want in.`; const why = no(); if (why) return why; if (!armed) return ""; if (Math.hypot(player.vx, player.vy) > 0.6) still = 0; else if ((still += 1 / 60) > 0.7) { still = 0; join(p.side); return ""; } return `stand here and you're with ${s.n}`;
  }
  const meter = () => HUD.meter(`us ${my.us}, them ${my.them}`, my.us / GOAL * 100);
  function join(i) {
    my = { side: i, us: 0, them: 0, me: 0, cool: 0, t: 0, was: player.bend || null }; since = 0; player.lw = { side: i, gun: NAIL, duck: 0, kick: 0, up: 0, nails: 0 }; player.bend = hold; player.a = SIDE[i].a; player.pose = 0; player.gun = 0; if (env.camMode >= 2) MAIN.face(SIDE[i].a); SFX.pickup(); meter(); document.body.classList.add("war");
    HUD.big(SIDE[i].tag, SIDE[i].css, `first to ${GOAL}. ${touch.on && !pad.on ? "hold shoot, tap the gun's name to switch" : pad.on ? "right trigger shoots, left bumper switches" : "click or space to shoot, q to switch"}. let go and you duck.`, 4);
  }
  function stop(how) { if (!my) return; const m = my; my = null; armed = false; still = 0; HUD.meter("", null); document.body.classList.remove("war"); player.lw = null; player.bend = m.was; touch.fire = false; touch.was = null; COUNT.game("lumber", how || "quit"); }
  function scored(p, q) {
    if (!my || done_ > 0 || my.t < 1.5) return; const w = p.lw; if (!w || w.side === q.side) return; if (w.side === my.side) my.them++; else { my.us++; if (q.by === player) { my.me++; HUD.toast(pick(NICE), 1.6); SFX.tick(); } } meter(); if (my.us >= GOAL || my.them >= GOAL) over();
  }
  const NICE = ["timber.", "nailed it.", "he'll be in the returns line.", "cleanup on college.", "no refunds.", "that one's load bearing.", "special order.", "sold."];
  function over() {
    const won = my.us >= GOAL, s = SIDE[my.side], n = won ? 40 + Math.min(8, my.me) * 10 : 0; HUD.big(won ? "sold" : "returned", won ? s.css : "#ff5a3c", won ? my.me ? `${s.n} wins. that's $${n}, and nothing's settled.` : `${s.n} wins. you were there.` : `${SIDE[1 - my.side].n} wins. they'll never shut up about it.`, 4); if (won) { GAME.pay(n); SFX.win(); } else SFX.clank(player.x, player.y); calm = 5; done_ = 5; stop(won ? "won" : "lost");
  }
  // game.js asks this instead of its own guns while you're in it
  function shoot(dt) {
    const w = player.lw; if (!my || !w) return; const want = mouse.down || keys.fire || keys.punch || touch.fire || touch.punch || pad.on && (pad.gas > 0.5 || pad.punch); my.cool -= dt; my.hot = want ? 0.5 : Math.max(0, (my.hot || 0) - dt); if (!want || my.cool > 0 || !mine_() || w.duck > 0.5) return; const g = GUNS_[w.gun]; my.cool = g.rate * (w.gun ? 0.85 : 1);
    let a, far = 32; if (mouse.down && !(look.held && env.camMode >= 2)) { const [mx, my_] = R3.ground(mouse.x, mouse.y, 1.1); a = Math.atan2(mx - player.x, player.y - my_); far = clamp(Math.hypot(mx - player.x, my_ - player.y), 4, 44); } else a = env.camMode >= 2 ? camYaw : player.a;
    let t = null, best = 0.5; for (const p of men) { if (p.lw.side === my.side || p.down || p.off) continue; const e = Math.abs(angDiff(Math.atan2(p.x - player.x, player.y - p.y), a)) + (p.lw.duck > 0.5 && w.gun !== TATER ? 0.12 : 0); if (e < best) { best = e; t = p; } }      // it helps you out some
    player.a = t ? Math.atan2(t.x - player.x, player.y - t.y) : a; if (t) shot(player, t.x, t.y, w.gun === TATER ? 0.5 : t.lw.duck > 0.5 ? 1.15 : 1.35, 1.25); else shot(player, player.x + Math.sin(a) * far, player.y - Math.cos(a) * far, 1.2, 0.5);
  }
  function swap(d = 1) { const w = player.lw; if (!w) return; w.gun = (w.gun + d + 3) % 3; my.cool = 0.25; SFX.tick(); }
  function mine(dt) {
    since += dt; if (jolted) { player.jolt = (player.jolt ?? 0) + dt / 0.3; if (player.jolt >= 1) { player.jolt = undefined; jolted = 0; } } if (!armed && SPOT.every(s => D(s, player) > 5)) armed = true; if (!my) return; my.t += dt;
    const w = player.lw, s = SIDE[my.side]; w.kick = Math.max(0, w.kick - dt * (w.gun === NAIL ? 12 : 4)); if ((w.ow = (w.ow || 0) - dt) < 0) w.nails = 0; if (car !== player || G.dead || G.busted || G.mount || G.stars || MISSIONS.cur || DEMO.on || Math.abs(player.x + 1908) > 45 || Math.abs(player.y - 1239.5) > 42) { HUD.toast(car !== player ? "you left. they saw that." : "you're out of it.", 2.5); return stop(); }
    const k = XS.findIndex(x => Math.abs(player.x - x) < HALF), hid = k >= 0 && (player.y - s.wall) * s.f < -0.3 && (player.y - s.wall) * s.f > -2.6 && standing(s, k), quick = Math.hypot(player.vx, player.vy); my.hid = hid; w.duck += clamp((hid && quick < 1 && !(my.hot > 0) && mine_() ? 1 : 0) - w.duck, -dt * 7, dt * 5);
    if (!my.told && since > 7 && !hid) { my.told = 1; HUD.toast("get behind the lumber. it's what it's for.", 3); } player.pose = 0; player.gun = 0;
  }

  // ---------------------------------------------------------------- what they yell
  const BITS = [
    ["0:go buy your nails somewhere else!", "1:we've got plenty. here!"], ["1:your name's not even a real joke!", "0:neither's your lumber!"], ["0:two by fours aren't even two by four!", "1:we KNOW. quit telling people!"], ["1:measure twice!", "0:shoot once!"],
    ["0:we price match!", "1:match THIS!"], ["1:where's your permit?", "0:where's YOURS?"], ["0:who threw the potato?", "1:that was my lunch!"], ["0:my cousin works over there!", "1:i AM your cousin!"], ["1:we never close!", "0:we never close MORE!"],
    ["0:that's pressure treated!", "1:so am i!"], ["1:i needed one bolt! ONE!", "0:they come in a box of forty!"], ["0:is that a load bearing wall?", "1:it was!"], ["1:we do free delivery!", "0:i noticed!"], ["0:your duck looks sad!", "1:he's SEEN your prices!"], ["1:y'all are out of half inch!", "0:check the back!"], ["0:how long's this been going on?", "1:what year is it?"], ["1:break?", "0:break.", "1:...okay go!"],
  ], CAR = ["sorry! you're fine! keep driving!", "that'll buff out! we sell buffers!", "that one's on them!", "you got a free nail! you're welcome!"];
  let dingT = 0; function dinged() { if (dingT > 0 || MISSIONS.cur || G.stars || play) return; dingT = 25; HUD.chat(`"${pick(CAR)}"`, 2.6); }
  function talk(dt) {
    dingT -= dt; rest -= dt; const d = Math.hypot(car.x + 1908, car.y - 1239), busy = G.stars || G.dead || G.busted || MISSIONS.cur || BOOTH.on || calm > 0 || d > 42 || Math.hypot(car.vx, car.vy) > 14; if (busy) { play = null; return; }
    if (!play) { if (rest > 0 || POPS.few()) return; if (!bag.length) bag = BITS.map(b => [Math.random(), b]).sort((a, b) => a[0] - b[0]).map(b => b[1]); play = { l: bag.pop(), i: 0, t: 0 }; } if ((play.t -= dt) > 0) return; if (play.i >= play.l.length) { play = null; rest = rand(7, 13); return; }
    const q = play.l[play.i], t = q.slice(2), long_ = 1.2 + t.length * 0.045; if (!HUD.chat(`${SIDE[+q[0]].tag}: "${t}"`, long_ + 0.2)) return; play.t = long_; play.i++;
  }

  // ---------------------------------------------------------------- every frame
  SIDE.forEach((s, i) => GAME.places.push({ kind: "fight", n: s.n, side: i, x: SPOT[i].x, y: SPOT[i].y, z: 0, r: 2.6, go }));
  hooks.step.push(dt => {
    const d = Math.hypot(camX + 1908, camY - 1239); if (DEMO.on && d > 260 || STRESS.on || d > 240) { if (men) { stop(); fire_(); } return; } if (!men) { if (d > 210) return; hire(); } for (const p of men) if (!people.includes(p)) { p.down = 0; fire_(); return; }
    clock += dt; calm -= dt; done_ -= dt; if ((lookT -= dt) < 0) { lookT = 1; count(); } if (d < 130) for (const p of men) work(p, dt); mine(dt); fly(dt); talk(dt);
  });
  // a real gun goes off and everybody remembers they work at a hardware store
  function scare(x, y, rad) { if (men && Math.hypot(x + 1908, y - 1239) < rad + 20) calm = 8; }
  function draw() {
    if (!men && !(piles && piles.some(m => m.count))) return; if (!piles) { const m = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), { fade: 1 }); piles = MODEL.map((f, i) => R3.inst(LETTERING.mold(f), m, MOST[i], [])); } const n = [0, 0, 0, 0, 0, 0], put = (i, ...a) => { if (n[i] < MOST[i]) R3.place(piles[i], n[i]++, ...a); };
    for (const p of men ? my ? [...men, player] : men : []) { const w = p.lw; if (!w || p.down || p.flop || p.hidden || p.daze > 0) continue; const h = HOLD[w.gun], run_ = p.off, s = p.mv, k = p.tall || 1, q = BALLIN.out(p, [h.at[0], h.at[1] - w.duck * 0.48, h.at[2] - w.kick * 0.09 - w.duck * 0.05]); put(w.gun, q.x, q.y, q.z, p.a, run_ ? 0.5 : w.duck > 0.5 ? 0.25 : w.up || (w.gun === TATER ? 0.7 : 0.03), 0, k); }
    for (const q of shots) { const i = q.k + 3, up = Math.atan2(q.vz, Math.hypot(q.vx, q.vy)); put(i, q.x, q.y, q.z, q.k === NAIL ? Math.atan2(q.vx, -q.vy) : q.a, q.k === NAIL ? up : up + q.t * q.spin, q.k === BOARD ? q.roll : 0, q.k === NAIL ? 1.5 : 1); } for (const q of lying) put(4, q.x, q.y, 0.05 - Math.max(0, 1 - q.t) * 0.08, q.a, 0, 0, 1);
    piles.forEach((m, i) => { if (m.count || n[i]) { m.count = n[i]; R3.done(m); } });
  }
  hooks.frame.push(draw);
  return { shape, raise, scare, shoot, swap, stop, join, SIDE, XS, SPOT, GUNS: GUNS_, get on() { return !!my; }, get my() { return my; }, get men() { return men; }, get shots() { return shots; }, get lying() { return lying; }, get gun() { return my && player.lw ? GUNS_[player.lw.gun].n : ""; } };
})();
