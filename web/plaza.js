// pretty flat skate plaza, on laurel and hardly downtown. it's a round concrete bowl with a star in the floor, a bank all the way around, seats on the far
// side with seven stairs down the middle, and grass on the outside. the ground really does go up, so you can walk it, or take a car off the lip.
// a downtown skate plaza is a real thing. the name, the rules and what's lying around in it are ours.
"use strict";
const PLAZA = (() => {
  const NAME = "pretty flat skate plaza", C = { x: -193, y: 386 }, OUT = -0.694, SEATS = OUT + Math.PI;      // the middle, which way the way in faces, and which way the seats are
  const HIGH = 1.5, FLOOR = 10.5, LIP = 15, TOP = 17.5, GRASS = 25, SIDES = 96, TURN = TAU / SIDES, ROWS = 4, STAIRS = 7, WIDE = 9 * TURN, STEPS = 2 * TURN;      // how tall the bank is, then how far out the floor, the lip, the deck and the grass go. WIDE is half the seats, STEPS is half the stairs
  const N = [Math.sin(OUT), -Math.cos(OUT)], U_ = [-Math.cos(OUT), -Math.sin(OUT)], at = (u, n) => ({ x: C.x + U_[0] * u + N[0] * n, y: C.y + U_[1] * u + N[1] * n }), soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };      // n is out the front, u is to the right when you're looking at it

  // ---------------------------------------------------------------- how high it is. t is which way from the middle, r is how far
  function rise(r, t) {
    const way = Math.abs(angDiff(t, OUT)), side = Math.abs(angDiff(t, SEATS)), full = HIGH * soft((way - 0.2) / 0.3); if (r <= FLOOR - 0.6 || r >= GRASS) return 0; if (r >= TOP) return full * hill((r - TOP) / (GRASS - TOP));
    const u = clamp((r - FLOOR) / (LIP - FLOOR), 0, 1), k = soft((side - WIDE) / 0.2); return k < 1 ? full * lerp(clamp((r - FLOOR + 0.56) / (LIP - FLOOR), 0, 1), u * u, k) : full * u * u;      // a curve you can roll up, and an even slope under the seats
  }
  const polar = (x, y) => [Math.hypot(x - C.x, y - C.y), Math.atan2(x - C.x, C.y - y)], high = (x, y) => rise(...polar(x, y));
  // the same, only with every seat and stair in it. that's where feet go
  function foot(x, y) { const [r, t] = polar(x, y), side = Math.abs(angDiff(t, SEATS)); if (side > WIDE || r > LIP) return rise(r, t); if (r <= FLOOR) return 0; const n = side < STEPS ? STAIRS : ROWS; return Math.ceil((r - FLOOR) / (LIP - FLOOR) * n) / n * HIGH; }

  // ---------------------------------------------------------------- the signs. a 512 by 256 picture in the big picture of tall signs, so it costs no picture memory
  const CELL = { name: [0, 0, 512, 128], rules: [0, 128, 340, 128], cars: [340, 128, 172, 128] }; let home = null;
  function panel(g) {
    const line = (t, x, y, f, max, col) => { const F = k => `800 ${k}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, x, y); };
    g.fillStyle = "#20262e"; g.fillRect(0, 0, 512, 128); g.fillStyle = "#b8472c"; g.fillRect(0, 100, 512, 28); line("pretty flat skate plaza", 256, 54, 78, 456, "#f3ead6"); line("home of the tallest hill in boomont. it's five feet.", 256, 115, 24, 456, "#f3ead6");
    g.fillStyle = "#f4f1e6"; g.fillRect(0, 128, 340, 128); g.fillStyle = "#b8472c"; g.fillRect(0, 128, 340, 28); line("rules", 170, 143, 26, 320, "#ffffff"); ["skate at your own risk.", "sit at your own risk too.", "wax the ledge, not the stairs.", "409 stitches and counting."].forEach((t, i) => line(t, 170, 170 + i * 24, 25, 320, "#20262e"));
    g.fillStyle = "#ffd23f"; g.fillRect(340, 128, 172, 128); line("NO CARS", 426, 168, 54, 156, "#20262e"); line("we can see the", 426, 208, 26, 156, "#20262e"); line("tire marks", 426, 233, 26, 156, "#20262e");
  }
  function spare(g, nm, x, y, w, S) { if (nm !== NAME) return false; g.save(); g.translate(x, y); g.scale(w / 512, w / 512); g.textAlign = "center"; g.textBaseline = "middle"; panel(g); g.restore(); home = [x / S, y / S, w / 512 / S]; return true; }

  // ---------------------------------------------------------------- building it
  // before the map gets indexed: no trees and no parking in it, and the ground goes up
  function build(map) {
    map.areas.push({ k: "clear", own: 1, p: Array.from({ length: 24 }, (_, i) => [C.x + Math.sin(i / 24 * TAU) * 28, C.y - Math.cos(i / 24 * TAU) * 28]).flat() }, { k: "clear", own: 1, p: [[-9, 14], [9, 14], [9, 31], [-9, 31]].flatMap(([u, n]) => { const p = at(u, n); return [p.x, p.y]; }) });
    mounds.push({ x: C.x, y: C.y, r: GRASS, high, foot });
  }
  const here = c => c.i === Math.floor(C.x / 250) && c.j === Math.floor(C.y / 250);
  const LAMPS = [1.95, -1.95].map(k => ({ x: C.x + Math.sin(OUT + k) * 26.6, y: C.y - Math.cos(OUT + k) * 26.6, a: OUT + k + Math.PI / 2 }));
  function place(c, prop) { if (here(c)) for (const q of LAMPS) { prop("lotlamp", q.x, q.y, 0, q.a, 0x55585c); for (const k of [-1, 1]) c.lamps.push({ x: q.x - Math.sin(q.a) * 1.2 * k, y: q.y + Math.cos(q.a) * 1.2 * k, z: 8.6, wall: 26, lot: 1, rgb: [7, 6.5, 5.4] }); } }
  function raise(c, { loose, box, bucket }) {
    if (!here(c)) return; let sd = 409; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, con = bucket("concrete"), lawn = bucket("bank"), kit = bucket("kit"), UP = [0, 1, 0], BASE = 0.06;
    const TAN = [1.02, 0.93, 0.79], RUST = [0.86, 0.42, 0.3], SLATE = [0.46, 0.5, 0.56], PALE = [1.2, 1.16, 1.06], steel = [0.55, 0.57, 0.6], bk = [0.05, 0.05, 0.06], dim = (q, k) => q.map(v => v * k);
    const xy = (r, t) => [C.x + Math.sin(t) * r, C.y - Math.cos(t) * r], V = (r, t, h, s = 3) => { const [x, y] = xy(r, t); return [x, h, y, x / s, -y / s]; }, wallV = (r, t, h) => { const [x, y] = xy(r, t); return [x, h, y, r / 3 + t * 4, h / 3]; };
    const lean = (r, t) => { const [x, y] = xy(r, t), e = 0.15, gx = (high(x + e, y) - high(x - e, y)) / (2 * e), gy = (high(x, y + e) - high(x, y - e)) / (2 * e), l = Math.hypot(gx, 1, gy); return [-gx / l, 1 / l, -gy / l]; };
    // one patch of the round part, r0 to r1, on one slice. sink is how far under the edge goes, so the grass comes up out of the grass
    const patch_ = (b, r0, r1, i, col, s = 3, y0 = BASE, y1 = BASE) => { const a = SEATS + i * TURN, d = a + TURN, p = [[r0, a, y0], [r0, d, y0], [r1, d, y1], [r1, a, y1]], n = p.map(([r, t]) => lean(r === LIP ? LIP + (r1 === LIP ? -0.2 : 0.2) : r, t)); b.quad(...p.map(([r, t, y]) => V(r, t, rise(r, t) + y, s)), UP, col, n); };
    // the floor: rings of colored concrete, and a star in the middle
    const rings = [[0, 5.6, SLATE], [5.6, 6.1, PALE], [6.1, 8.9, TAN], [8.9, 9.4, RUST], [9.4, FLOOR, TAN]]; for (const [r0, r1, col] of rings) for (let i = 0; i < SIDES; i += 2) { const a = SEATS + i * TURN, d = a + TURN * 2, k = dim(col, 0.94 + (i / 2 * 7 % 5) * 0.03); if (r0) con.quad(V(r0, a, BASE), V(r0, d, BASE), V(r1, d, BASE), V(r1, a, BASE), UP, k); else con.tri(V(0, a, BASE), V(r1, a, BASE), V(r1, d, BASE), UP, col); }
    for (let i = 0; i < 5; i++) { const a = OUT + i / 5 * TAU, tip = V(5.1, a, BASE + 0.015), mid = V(0, 0, BASE + 0.015); for (const e of [-1, 1]) con.tri(mid, tip, V(1.95, a + e * TAU / 10, BASE + 0.015), UP, e > 0 ? RUST : dim(RUST, 0.82)); }
    // the bank, the deck and the grass
    const sod = r => r === TOP ? BASE - 0.015 : lerp(BASE, -0.04, clamp((r - 22) / (GRASS - 22), 0, 1));
    for (let i = 0; i < SIDES; i++) {
      const seat = i < 9 || i >= SIDES - 9, d = Math.abs(angDiff(SEATS + (i + 0.5) * TURN, OUT)), k = 0.95 + R() * 0.08, open = d < 0.35;
      if (!seat) for (const [r0, r1] of [[FLOOR, 11.7], [11.7, 12.9], [12.9, 14], [14, LIP]]) patch_(con, r0, r1, i, dim(open ? TAN : SLATE, open ? k : k * 1.25));
      patch_(con, LIP, TOP, i, dim(TAN, k)); for (const [r0, r1] of [[TOP, 19], [19, 20.5], [20.5, 22], [22, 23.5], [23.5, GRASS]]) patch_(lawn, r0, r1, i, [1, 1, 1], 14, sod(r0), sod(r1));
    }
    const W = CROWBAR.shaper(kit, (u, n) => ({ x: C.x + u, y: C.y + n }), [1, 0], [0, 1]), tube = (r0, t0, h0, r1, t1, h1, w, col, K = 6) => { const [ax, ay] = xy(r0, t0), [bx, by] = xy(r1, t1); W.limb([ax - C.x, h0, ay - C.y], [bx - C.x, h1, by - C.y], w, w, col, K); };
    for (let i = 9; i < SIDES - 9; i++) { const a = SEATS + i * TURN, h0 = rise(LIP, a), h1 = rise(LIP, a + TURN); if (Math.min(h0, h1) > 0.35) tube(LIP, a, h0 + BASE, LIP, a + TURN, h1 + BASE, 0.045, steel, 5); }      // the pipe along the lip
    // the seats, and seven stairs. it was six till somebody fixed it
    for (let i = -9; i < 9; i++) { const st = i >= -2 && i < 2, n = st ? STAIRS : ROWS, a = SEATS + i * TURN, d = a + TURN, m = a + TURN / 2, f = [-Math.sin(m), 0, Math.cos(m)];
      for (let j = 0; j < n; j++) { const r0 = lerp(FLOOR, LIP, j / n), r1 = lerp(FLOOR, LIP, (j + 1) / n), h0 = HIGH * j / n + BASE, h1 = HIGH * (j + 1) / n + BASE, e = r0 + 0.13; con.quad(wallV(r0, a, h0), wallV(r0, d, h0), wallV(r0, d, h1), wallV(r0, a, h1), f, st ? dim(TAN, 0.8) : dim(SLATE, 1.15)); con.quad(V(r0, a, h1), V(r0, d, h1), V(e, d, h1), V(e, a, h1), UP, st ? [1.25, 1, 0.3] : RUST); con.quad(V(e, a, h1), V(e, d, h1), V(r1, d, h1), V(r1, a, h1), UP, dim(TAN, st ? 1 : 0.92 + R() * 0.12)); } }
    // where the seats stop, there's a side to them
    for (const [i, a0] of [[-9, 0], [9, 0], [-2, 1], [2, 1]]) { const t = SEATS + i * TURN; for (let j = 0; j < 28; j++) { const r0 = lerp(FLOOR, LIP, j / 28), r1 = lerp(FLOOR, LIP, (j + 1) / 28), h = (Math.floor(j / 7) + 1) / ROWS * HIGH + BASE, low = q => a0 ? (Math.floor(j / 4) + 1) / STAIRS * HIGH + BASE : rise(q, t + Math.sign(i) * 0.02) + BASE - 0.05; for (const s of [1, -1]) con.quad(wallV(r0, t, low(r0)), wallV(r1, t, low(r1)), wallV(r1, t, h), wallV(r0, t, h), [Math.cos(t) * s, 0, Math.sin(t) * s], dim(TAN, 0.78)); } }
    // the walk in from the sidewalk
    { const Q = (u, n) => { const p = at(u, n); return [p.x, BASE + 0.012, p.y, p.x / 3, -p.y / 3]; }; for (let n = TOP - 0.6; n < 30.8; n += 2.3) con.quad(Q(-1.7, n), Q(1.7, n), Q(1.7, Math.min(n + 2.3, 30.8)), Q(-1.7, Math.min(n + 2.3, 30.8)), UP, dim(TAN, 0.92 + R() * 0.1)); }
    // ---- everything after this falls over
    const slab = (ax, ay, bx, by, w, z0, z1, th, col, b = con) => { const l = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / l, uy = (by - ay) / l, s = b === kit, p = (e, k, h) => { const x = lerp(ax, bx, e) - uy * w / 2 * k, y = lerp(ay, by, e) + ux * w / 2 * k; return [x, h, y, s ? 0.125 : x / 3, s ? 0.875 : (h - y) / 3]; }, t = e => lerp(z0, z1, e), lo = e => Math.max(0, t(e) - th); b.quad(p(0, -1, t(0)), p(1, -1, t(1)), p(1, 1, t(1)), p(0, 1, t(0)), UP, col); for (const k of [-1, 1]) b.quad(p(0, k, lo(0)), p(1, k, lo(1)), p(1, k, t(1)), p(0, k, t(0)), [-uy * k, 0, ux * k], dim(col, 0.85)); for (const e of [0, 1]) b.quad(p(e, -1, lo(e)), p(e, 1, lo(e)), p(e, 1, t(e)), p(e, -1, t(e)), [ux * (e ? 1 : -1), 0, uy * (e ? 1 : -1)], dim(col, 0.8)); };
    // a wall down each side of the stairs, and the rail down the middle
    for (const e of [-1, 1]) { const t = SEATS + e * (STEPS + 0.017), [ax, ay] = xy(FLOOR - 0.5, t), [bx, by] = xy(LIP + 0.2, t); loose("hubba", (ax + bx) / 2, (ay + by) / 2, t, 0.21, 2.6, 1.9, () => { slab(ax, ay, bx, by, 0.42, 0.5, HIGH + 0.52, 2, dim(TAN, 0.95)); for (const k of [-1, 1]) { const ox = Math.cos(t) * 0.2 * k, oy = Math.sin(t) * 0.2 * k; slab(ax + ox, ay + oy, bx + ox, by + oy, 0.05, 0.506, HIGH + 0.526, 0.05, [0.1, 0.09, 0.09], kit); } }, { keep: 0.6, hard: 6, col: [0.6, 0.55, 0.47] }); }
    { const [x, y] = xy((FLOOR + LIP) / 2, SEATS); loose("handrail", x, y, SEATS, 0.05, 2.5, 2.3, () => { const h = q => clamp((q - FLOOR) / (LIP - FLOOR), 0, 1) * HIGH + BASE; tube(FLOOR - 0.35, SEATS, 0.9, LIP + 0.3, SEATS, HIGH + 1, 0.035, steel, 8); for (const q of [FLOOR + 0.1, (FLOOR + LIP) / 2, LIP + 0.1]) tube(q, SEATS, Math.max(0.05, h(q) - 0.1), q, SEATS, lerp(0.9, HIGH + 1, (q - FLOOR + 0.35) / (LIP - FLOOR + 0.65)), 0.028, steel, 6); }, { keep: 0.9, hard: 2, col: steel }); }
    // a ledge somebody waxed, and a flat bar
    { const a = at(-6.8, -3.2), b = at(-4.2, 1.6), t = Math.atan2(b.x - a.x, a.y - b.y); loose("ledge", (a.x + b.x) / 2, (a.y + b.y) / 2, t, 0.3, 2.75, 0.46, () => { slab(a.x, a.y, b.x, b.y, 0.6, 0.46, 0.46, 0.46, PALE); for (const k of [-1, 1]) { const ox = Math.cos(t) * 0.28 * k, oy = Math.sin(t) * 0.28 * k; slab(a.x + ox, a.y + oy, b.x + ox, b.y + oy, 0.07, 0.466, 0.466, 0.06, [0.09, 0.08, 0.08], kit); } }, { keep: 0.6, hard: 5, col: [0.7, 0.68, 0.62] }); }
    { const a = at(4.6, -4), b = at(6.6, 0.4), t = Math.atan2(b.x - a.x, a.y - b.y), o = q => [q.x - C.x, q.y - C.y], [ax, ay] = o(a), [bx, by] = o(b); loose("flatbar", (a.x + b.x) / 2, (a.y + b.y) / 2, t, 0.22, 2.45, 0.42, () => { W.limb([ax, 0.4, ay], [bx, 0.4, by], 0.035, 0.035, [0.85, 0.55, 0.05], 8); for (const e of [0.08, 0.92]) { const x = lerp(ax, bx, e), y = lerp(ay, by, e); W.limb([x, 0.05, y], [x, 0.4, y], 0.03, 0.03, [0.85, 0.55, 0.05], 6); slab(C.x + x - Math.cos(t) * 0.24, C.y + y - Math.sin(t) * 0.24, C.x + x + Math.cos(t) * 0.24, C.y + y + Math.sin(t) * 0.24, 0.1, 0.08, 0.08, 0.05, dim(steel, 0.6), kit); } }, { keep: 0.92, hard: 1.5, col: [0.85, 0.55, 0.05] }); }
    // boards. nose and tail kick up, four wheels. flip is wheels up
    const board = (u, n, turn, col, flip) => { const q = at(u, n); loose("skateboard", q.x, q.y, turn, 0.11, 0.4, 0.14, () => {
      const s = Math.sin(turn), k = Math.cos(turn), L = (a, h, b) => [q.x + s * a + k * b, BASE + (flip ? 0.115 - h : h), q.y - k * a + s * b, 0.125, 0.875], f = flip ? -1 : 1, P = [[-0.41, 0.15, 0.05], [-0.36, 0.13, 0.085], [-0.25, 0.09, 0.1], [0.25, 0.09, 0.1], [0.36, 0.13, 0.085], [0.41, 0.15, 0.05]];
      for (let i = 0; i + 1 < P.length; i++) { const [a, h, w] = P[i], [b, g, z] = P[i + 1]; kit.quad(L(a, h, -w), L(b, g, -z), L(b, g, z), L(a, h, w), [0, f, 0], bk); kit.quad(L(a, h - 0.012, -w), L(b, g - 0.012, -z), L(b, g - 0.012, z), L(a, h - 0.012, w), [0, -f, 0], col); for (const e of [-1, 1]) kit.quad(L(a, h, w * e), L(b, g, z * e), L(b, g - 0.012, z * e), L(a, h - 0.012, w * e), [k * e, 0, s * e], [0.6, 0.42, 0.24]); }
      for (const a of [-0.2, 0.2]) { const A = L(a, 0.055, -0.07), B = L(a, 0.055, 0.07); W.limb([A[0] - C.x, A[1], A[2] - C.y], [B[0] - C.x, B[1], B[2] - C.y], 0.013, 0.013, steel, 5); for (const e of [-1, 1]) { const w = L(a, 0.028, e * 0.085); W.blob(w[0] - C.x, w[1], w[2] - C.y, 0.028, 0.028, 0.028, PALE, 8, 5); } } }, { keep: 0.99, hard: 0.3, col }); };
    board(3.4, 7.2, OUT + 0.7, [0.6, 0.06, 0.05], 0); board(-3.9, -4.4, OUT - 1.1, [0.1, 0.4, 0.5], 1); board(-3.25, 19.4, OUT + 1.35, [0.3, 0.06, 0.4], 0);
    // the signs out front, and a can
    const sign = (k, u, n, h0, w) => { if (!home) return; const [X, Y, sw, sh] = CELL[k], e = 0.8, [hx, hy, s] = home, u0 = hx + (X + e) * s, u1 = hx + (X + sw - e) * s, v1 = 1 - hy - (Y + e) * s, v0 = 1 - hy - (Y + sh - e) * s, h = w * sh / sw, p = (i, z, a, b) => { const q = at(u + i * w / 2, n); return [q.x, z, q.y, a, b]; }; bucket("sign2").quad(p(-1, h0, u0, v0), p(1, h0, u1, v0), p(1, h0 + h, u1, v1), p(-1, h0 + h, u0, v1), [N[0], 0, N[1]], [1.02, 1.02, 1.02]); };
    const wood = (u, n, h, w, t, d, col) => { const q = at(u, n); box(q.x, h, q.y, w, t, d, OUT, "kit", col); };
    { const q = at(5.4, 26.2); loose("plazasign", q.x, q.y, OUT, 2.3, 0.16, 2.2, () => { for (const e of [-2.13, 2.13]) wood(5.4 + e, 26.2, 0, 0.3, 2.1, 0.3, [0.5, 0.47, 0.41]); wood(5.4, 26.2, 0.85, 4.1, 1.03, 0.14, bk); sign("name", 5.4, 26.28, 0.87, 3.96); }, { keep: 0.7, hard: 4, col: [0.3, 0.3, 0.32] }); }
    for (const [k, u, n, w, h] of [["rules", -3.6, 23.6, 1.5, 1.1], ["cars", 2.6, 20.4, 0.8, 1.2]]) { const q = at(u, n), t = w * CELL[k][3] / CELL[k][2]; loose("plazapost", q.x, q.y, OUT, w / 2, 0.05, h + t, () => { wood(u, n, 0, 0.08, h + t, 0.08, steel); wood(u, n + 0.05, h - 0.02, w + 0.04, t + 0.04, 0.03, steel); sign(k, u, n + 0.075, h, w); }, { keep: 0.9, hard: 1.5, col: steel }); }
    { const q = at(3.2, 18.6), x = q.x - C.x, y = q.y - C.y; loose("plazacan", q.x, q.y, 0, 0.3, 0.3, 0.95, () => { W.limb([x, 0.05, y], [x, 0.9, y], 0.29, 0.3, [0.13, 0.2, 0.17], 14); W.blob(x, 0.9, y, 0.3, 0.05, 0.3, bk, 14, 4); }, { keep: 0.95, hard: 1, col: [0.13, 0.2, 0.17] }); }
  }
  return { NAME, C, ON: "laurel and hardly", OUT, HIGH, LIP, get signed() { return !!home; }, at, high, foot, spare, build, place, raise };
})();
