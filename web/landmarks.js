// the places people actually drive to. each one gets built by hand here instead of by type. keyed by the name on the sign
"use strict";
const LANDMARKS = T => {
  const { loose, kit, bump, post, lean, band, gablet, windw, tube, tank, tower2, shopfront, awning, unit, rail, roof, rects, frontOf, clearOut, at, pt, proud, flat, box, walls, bucket, mul, deck, CELL, trimC, W1, ring, plain, backs, fuel, clear } = T;
  const NEON = { pink: [6, 0.7, 2.6], cyan: [0.6, 4.6, 6], orange: [7, 2.2, 0.3], green: [0.8, 6, 2.6], red: [6, 0.4, 0.2], amber: [6, 3.6, 0.9] };      // over 3 glows at night
  // a whole box in a wall's own directions: u along it, d out from it
  const blk = (E, u0, u1, y0, y1, d0, d1, col, mat = "kit", top) => { const [x, z] = at(E, (u0 + u1) / 2, (d0 + d1) / 2); box(x, y0, z, u1 - u0, y1 - y0, d1 - d0, E.a, mat, col, top || mat); };
  const tri = (a, b, c, n, col) => { const q = v => [...v, ...plain]; bucket("kit").tri(q(a), q(b), q(c), n, col); bucket("kit").tri(q(a), q(b), q(c), n.map(v => -v), col); };
  // any flat shape standing up, facing out, with some thickness. pts are [u, y]
  function slab(E, pts, d0, d1, col, side = mul(col, 0.7)) { const n = pts.length, q = v => [...v, ...plain], b = bucket("kit"), c = pts.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]); for (let i = 0; i < n; i++) { const A = pts[i], B = pts[(i + 1) % n]; b.tri(q(pt(E, c[0], d1, c[1])), q(pt(E, A[0], d1, A[1])), q(pt(E, B[0], d1, B[1])), [E.nx, 0, E.ny], col); b.tri(q(pt(E, c[0], d0, c[1])), q(pt(E, A[0], d0, A[1])), q(pt(E, B[0], d0, B[1])), [-E.nx, 0, -E.ny], col); const du = B[0] - A[0], dy = B[1] - A[1], mu = (A[0] + B[0]) / 2 - c[0], my = (A[1] + B[1]) / 2 - c[1]; let nu = dy, ny = -du; if (nu * mu + ny * my < 0) { nu = -nu; ny = -ny; } const L = Math.hypot(nu, ny) || 1; b.quad(q(pt(E, A[0], d0, A[1])), q(pt(E, B[0], d0, B[1])), q(pt(E, B[0], d1, B[1])), q(pt(E, A[0], d1, A[1])), [E.ux * nu / L, ny / L, E.uy * nu / L], side); } }
  const beam = (a, b, w, col) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, f = d.map(v => v / L), s = Math.abs(f[1]) > 0.95 ? [1, 0, 0] : [f[2] / Math.hypot(f[0], f[2]), 0, -f[0] / Math.hypot(f[0], f[2])], t = [f[1] * s[2] - f[2] * s[1], f[2] * s[0] - f[0] * s[2], f[0] * s[1] - f[1] * s[0]], k = bucket("kit"), P = (e, i, j) => [0, 1, 2].map(m => e[m] + s[m] * i * w / 2 + t[m] * j * w / 2).concat(plain); for (const [i, j, i2, j2, n] of [[1, -1, 1, 1, s], [-1, -1, -1, 1, s.map(v => -v)], [-1, 1, 1, 1, t], [-1, -1, 1, -1, t.map(v => -v)]]) k.quad(P(a, i, j), P(b, i, j), P(b, i2, j2), P(a, i2, j2), n, col); };
  const start = (b, S, wall, wc, long = 2) => { S.wall = wall; S.wc = wc; S.pm = wall === "brick" ? wall : "kit"; walls(b.p, 0, b.h, wall, wc, 3.2, 3, false); return frontOf(b, S.Es, 6, long); };
  const lone = (E, w = 1) => Math.min(E.l, w);

  const WHT = [0.95, 0.97, 1];
  // half a ball sitting at y, r wide and h tall. minus h is the bottom half
  const bubble = (x, z, y, r, h, col, n = 28, m = 8) => { const b = bucket("kit"), f = (i, j) => { const a = i / n * TAU, t = j / m * Math.PI / 2; return [x + Math.cos(a) * Math.cos(t) * r, y + Math.sin(t) * h, z + Math.sin(a) * Math.cos(t) * r, ...plain]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = (i + 0.5) / n * TAU, t = (j + 0.5) / m * Math.PI / 2, N = [Math.cos(a) * Math.cos(t), Math.sin(t) * Math.sign(h), Math.sin(a) * Math.cos(t)], c = mul(col, i % 4 ? 1 : 0.93); if (j === m - 1) b.tri(f(i, j), f(i + 1, j), f(i, m), N, c); else b.quad(f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1), N, c); } };

  return {
    // the old dance hall. six bays along the street, then a low shed out back
    "boomont jelly rooms"(b, S) {
      const F = S.Es.find(e => e.l < 20 && e.ny > 0), street = S.Es[(F.i + 1) % 4], yard = S.Es[(F.i + 3) % 4];
      const w = F.l, c = w / 2, len = 36.6, h = 9.4, brick = [0.89, 1.24, 1.25], chalk = [1.33, 1.36, 1.42], iron = [0.1, 0.11, 0.12], stone = [0.68, 0.56, 0.42];
      const hall = [...at(F, 0, 0), ...at(F, w, 0), ...at(F, w, -len), ...at(F, 0, -len)];
      const shed = [...at(F, 0, -len), ...at(F, w, -len), ...at(F, w, -street.l), ...at(F, 0, -yard.l)];
      walls(hall, 0, h, "block", chalk, 3.2, 3, false);
      walls(shed, 0, 3.7, "block", stone, 3.2, 3, false);
      flat(shed, [], 3.7, "metal", [0.46, 0.27, 0.19]);
      const Q = rects(hall);
      roof(Q, Q.R[0], h, 0.3, 0, "metal", [0.54, 0.57, 0.61], "brick", brick, chalk, 0.04, 0);
      const board = (E, u, y, a, d, color = [0.79, 0.79, 0.73]) => {
        kit(E, u - a, u + a, y, y + 1.7, d + 0.06, CELL.plain, color);
        T.nib(E, u - a - 0.14, u + a + 0.14, y - 0.1, y, d, d + 0.15, stone);
        T.nib(E, u - 0.01, u + 0.01, y, y + 1.7, d, d + 0.075, trimC, "f");
      };
      // stepped parapet, vent, four capped piers and boarded windows
      const [xBack, yBack] = at(F, w, -len);
      for (const E of [F, { ...S.Es[(F.i + 2) % 4], x: xBack, y: yBack }]) {
        blk(E, 0, w, E === F ? 5.2 : 3.7, 11.8, -0.25, 0.15, brick, "brick");
        blk(E, c - 3.8, c + 3.8, 11.8, 13.35, -0.25, 0.15, brick, "brick");
        for (const u of [0.29, c - 3.65, c + 3.65, w - 0.29]) {
          const outer = u < 1 || u > w - 1, top = outer ? 11.8 : 13.35;
          post(E, u, 0.2, outer ? 5.2 : 9, top, 0.54, brick, "brick");
          post(E, u, 0.2, top, top + 0.12, 0.68, stone);
          post(E, u, 0.2, top + 0.12, top + 0.72, 0.32, [0.76, 0.49, 0.24]);
        }
        kit(E, c - 0.72, c + 0.72, 11.36, 12.86, 0.18, CELL.vent, iron);
        bump(E, c - 2.2, c + 2.2, 10.6, 11.32, 0.14, 0.2, stone);
        if (E === F) { const [x, z] = at(E, c, 0.215); HOMES.write({ quad: (p, q, r, t) => bucket("kit").quad([...p, ...plain], [...q, ...plain], [...r, ...plain], [...t, ...plain], [E.nx, 0, E.ny], iron) }, "jelly rooms", [x, 10.96, z], [-E.ux, 0, -E.uy], [0, 1, 0], 0.075); }
      }
      bump(F, 0, w, 8.56, 8.8, 0.15, 0.25, brick, "brick");
      post(F, c, 0.2, 5.2, 8.8, 0.44, brick, "brick");
      [0.17, 0.35, 0.65, 0.83].forEach((u, i) => board(F, w * u, 6, 0.5, 0.16, i % 2 ? [0.52, 0.32, 0.19] : chalk));
      bump(F, 0, w, 0, 4.45, 0, 0.12, [0.13, 0.2, 0.25], "brick");
      bump(F, 0, w, 4.45, 5.2, 0, 0.15, brick, "brick");
      kit(F, c - 0.55, c + 0.55, 0, 2.34, 0.15, CELL.steel, iron);
      post(F, 0.3, 0.57, 0, 10.4, 0.14, chalk);
      bump(street, 0, len, 5.2, h, -0.08, 0.09, brick, "brick");
      bump(street, 0, len, h - 0.18, h, 0.09, 0.25, chalk);
      kit(street, len - 2, len - 1, 0, 2.3, 0.1, CELL.steel, stone);
      kit(street, len + 2, len + 6, 0, 3.3, 0.12, CELL.rollup, stone);
      for (let i = 0; i < 6; i++) {
        const u = (i + 0.5) * len / 6;
        board(street, u, 6.3, 1.13, 0.11);
        post(street, u - 2.91, 0.24, 0, h, 0.11, chalk);
        if (i !== 1) for (const y of [2.5, 5.8]) board(yard, yard.l - u, y, 1.13, 0.08);
      }
      // iron stairs double back under the top landing
      const x = yard.l - 9.15;
      kit(yard, x - 1, x + 1, 5.2, 7.7, 0.12, CELL.steel, iron);
      for (const [u, y, d] of [[x, 5.2, 1.3], [x - 5.6, 2.6, 2.5]]) {
        bump(yard, u - 1, u + 1, y - 0.14, y, 0, d, iron);
        for (const a of [-0.92, 0, 0.92]) post(yard, u + a, d, a ? 0 : y, y + 1, 0.07, iron);
        bump(yard, u - 1, u + 1, y + 0.96, y + 1, d - 0.04, d + 0.04, iron);
      }
      for (const [u, y, s, d] of [[x - 1, 5.2, -1, 1.3], [x - 4.6, 2.6, 1, 2.5]]) {
        for (const z of [d - 1.12, d]) for (const a of [0, 1]) beam(pt(yard, u, z, y + a), pt(yard, u + s * 3.6, z, y + a - 2.6), a ? 0.05 : 0.12, iron);
        for (let i = 0; i < 14; i++) {
          const v = u + s * (i + 0.5) * 3.6 / 14, t = y - (i + 1) * 2.6 / 14;
          // the treads stay on every phone. only give them thickness up close.
          const step = (a, z) => [...pt(yard, v + a, z, t), ...plain];
          for (const up of [1, -1]) bucket("kit").quad(step(-0.13, d), step(0.13, d), step(0.13, d - 1.12), step(-0.13, d - 1.12), [0, up, 0], iron);
          T.nib(yard, v - 0.13, v + 0.13, t - 0.06, t, d - 1.12, d, iron, "s");
          if (i % 3 === 0) T.nib(yard, v - 0.02, v + 0.02, t, t + 1.1, d - 0.02, d + 0.02, iron, "fs");
        }
      }
    },
    // slumbertown's. the round white gym by the school, one door, and it's got a night cap on
    "the snoredome"(b, S) {
      const x = b.cx, z = b.cy, r = (b.bb[2] - b.bb[0]) / 2, { E: F } = frontOf(b, S.Es, 3), h = 2.6, bl = [0.16, 0.24, 0.5]; tube(x, z, r, 0, h, WHT, "kit", r, 28, 0); tube(x, z, r + 0.15, h - 0.5, h, bl, "kit", r + 0.15, 28, 0); bubble(x, z, h, r, r * 0.72, WHT);
      const c = F.l / 2; bump(F, c - 2.6, c + 2.6, 0, 3.2, -1, 3, [0.8, 0.82, 0.86]); bump(F, c - 2.9, c + 2.9, 3.2, 3.5, -1, 3.3, bl); for (const s of [-1, 0]) kit(F, c + s * 1.1, c + s * 1.1 + 1.1, 0.1, 2.4, 3.04, CELL.shopdoor);
      const t = h + r * 0.72; tube(x, z, 1.5, t - 0.2, t + 0.5, WHT, "kit", 1.4, 14, 0); tube(x, z, 1.2, t + 0.5, t + 3.4, bl, "kit", 0.15, 14, 0); for (const s of [1, -1]) bubble(x, z, t + 3.4, 0.45, 0.45 * s, WHT, 10, 4);
    },
    // noperland's windmill. it doesn't turn, nobody ever got around to it
    "the nope mill"(b, S) {
      const x = b.cx, z = b.cy, H = 13, { E: F } = frontOf(b, S.Es, 1), wd = [0.42, 0.27, 0.17], a = Math.atan2(F.ny, F.nx), f = [Math.cos(a), Math.sin(a)], s = [-f[1], f[0]], p = (u, y, d) => [x + s[0] * u + f[0] * d, y, z + s[1] * u + f[1] * d]; tube(x, z, 5.4, 0, 3, [0.72, 0.4, 0.3], "brick", 4.9, 8, false); tube(x, z, 5.6, 3, 3.3, WHT, "kit", 5.6, 8, 0.1); tube(x, z, 4.7, 3.3, H, wd, "siding", 3, 8, 0); bubble(x, z, H, 3.2, 3, [0.16, 0.24, 0.5], 12, 4);
      kit(F, F.l / 2 - 0.6, F.l / 2 + 0.6, 0.1, 2.3, 0.6, CELL.shopdoor); beam(p(0, H + 1, 0), p(0, H + 1, 4.6), 0.5, wd);
      for (let i = 0; i < 4; i++) { const t = i / 4 * TAU + 0.5, c = Math.cos(t), n = Math.sin(t), at = (l, w) => p(c * l - n * w, H + 1 + n * l + c * w, 4.5); beam(at(0, 0), at(10, 0), 0.24, WHT); beam(at(2, 1.7), at(10, 1.7), 0.12, WHT); for (let l = 2; l <= 10; l += 1.6) beam(at(l, 0), at(l, 1.7), 0.1, WHT); }
    },
    // port nachos has one of these where other towns have a fountain
    "the big nacho"(b) {
      const x = b.cx, z = b.cy, ch = [0.95, 0.66, 0.22], gold = [1, 0.62, 0.06], q = v => [...v, ...plain]; tube(x, z, 4.4, 0, 0.7, [0.6, 0.58, 0.54], "concrete", 4.4, 24, 0); tube(x, z, 3.2, 0.7, 1.1, [0.8, 0.16, 0.1], "kit", 4.6, 24, 0.1);
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 1 + i % 3 * 0.75 : 0, cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r, h = i ? 2.4 + i % 4 * 0.5 : 5.4, w = h * 0.52, y = 1.1, u = [Math.cos(a + 1.1), Math.sin(a + 1.1)], n = [-u[1], 0.25, u[0]], tip = [cx + Math.cos(a) * 0.7, y + h, cz + Math.sin(a) * 0.7], L = [cx - u[0] * w, y, cz - u[1] * w], R = [cx + u[0] * w, y, cz + u[1] * w], m = (p, t) => p.map((v, k) => v + (tip[k] - v) * t); tri(L, R, tip, n, ch); tri(m(L, 0.38).map((v, k) => v + n[k] * 0.06), m(R, 0.38).map((v, k) => v + n[k] * 0.06), tip.map((v, k) => v + n[k] * 0.06), n, gold); tri(m(L, 0.38).map((v, k) => v - n[k] * 0.06), m(R, 0.38).map((v, k) => v - n[k] * 0.06), tip.map((v, k) => v - n[k] * 0.06), n, gold); }
      bubble(x + 1.6, z - 1.2, 1.1, 1.3, 0.8, gold, 14, 4); bubble(x - 1.5, z + 1.4, 1.1, 1.1, 0.7, [0.35, 0.55, 0.12], 14, 4);
    },
    // gropes says it's the pecan capital of texas. this is the proof
    "the big nut"(b) {
      const x = b.cx, z = b.cy, c = [0.5, 0.26, 0.12], y = 5.2, r = 2.5; tube(x, z, 3.1, 0, 0.8, [0.6, 0.58, 0.54], "concrete", 2.8, 16, 0); tube(x, z, 0.8, 0.8, 2.2, [0.3, 0.3, 0.32], "kit", 1.1, 10, 0); bubble(x, z, y, r, 4.6, c, 22, 8); bubble(x, z, y, r, -3.6, c, 22, 8);
      for (let i = 0; i < 7; i++) { const a = i * 0.9; for (let j = 0; j < 6; j++) { const P = k => { const t = 0.15 + k * 0.2, n = Math.cos(t); return [x + Math.cos(a) * r * n * 1.01, y + Math.sin(t) * 4.6, z + Math.sin(a) * r * n * 1.01]; }; if (j < 5) beam(P(j), P(j + 1), 0.13, [0.2, 0.1, 0.05]); } }
    },
    // ernge's. it sells oranges, or it did
    "the big ernge"(b, S) {
      const x = b.cx, z = b.cy, r = 6.2, o = [1, 0.42, 0.04], { E: F } = frontOf(b, S.Es, 1); tube(x, z, 4.4, 0, 1, [0.6, 0.58, 0.54], "concrete", 4.2, 20, 0); bubble(x, z, r - 0.4, r, r - 0.6, o, 30, 10); bubble(x, z, r - 0.4, r, -(r - 0.8), o, 30, 8); tube(x, z, 0.35, 11.2, 12.6, [0.3, 0.2, 0.08], "kit", 0.2, 8, 0);
      for (const s of [0.4, 2.6]) { const u = [Math.cos(s), Math.sin(s)], n = [0, 1, 0]; tri([x, 11.6, z], [x + u[0] * 2.6 - u[1] * 1.1, 12.5, z + u[1] * 2.6 + u[0] * 1.1], [x + u[0] * 4.6, 11.9, z + u[1] * 4.6], n, [0.15, 0.4, 0.08]); tri([x, 11.6, z], [x + u[0] * 2.6 + u[1] * 1.1, 12.5, z + u[1] * 2.6 - u[0] * 1.1], [x + u[0] * 4.6, 11.9, z + u[1] * 4.6], n, [0.15, 0.4, 0.08]); }
      const c = F.l / 2; bump(F, c - 1.6, c + 1.6, 1, 1.3, -1, 2.6, [0.9, 0.88, 0.8]); bump(F, c - 1.8, c + 1.8, 3.2, 3.4, -1, 2.9, [0.15, 0.4, 0.08]); kit(F, c - 1.5, c + 1.5, 1.3, 3.2, 1.9, CELL.shopdoor);
    },
    // the bridge between port anger and grudge city. one tower each side of the river, and the loop's hanging off of it. span is where the cables land, one list for each edge
    "the grudge bridge"(b) {
      const { x, y: z, a, l, r } = b.span, top = 58, w = [Math.cos(a), Math.sin(a)], P = (s, y, o) => [x + w[0] * o * s, y, z + w[1] * o * s], col = [0.72, 0.74, 0.76]; for (const s of [-1, 1]) { beam(P(s, 0, 27), P(s, 30, 21), 3, col); beam(P(s, 30, 21), P(s, top, 9), 2.4, col); } beam(P(-1, 32, 21), P(1, 32, 21), 2, col); beam(P(-1, top - 1, 9.5), P(1, top - 1, 9.5), 2.2, col);
      for (const [s, L] of [[-1, l], [1, r]]) { L.forEach(([u, v], i) => { while (query(u, v, u, v, "segs").some(q => q.r.c <= 5 && Math.max(q.az, q.bz) > 4.6 && segDist2(u, v, q.ax, q.ay, q.bx, q.by) < (q.r.w / 2 + 0.6) ** 2)) { u += w[0] * s * 0.5; v += w[1] * s * 0.5; } beam(P(s, top - 12 + Math.abs(i - 4.5) * 2, 13 - Math.abs(i - 4.5) * 0.7), [u, 7.6, v], 0.24, [0.9, 0.86, 0.5]); }); box(...P(s, top + 0.4, 9), 0.6, 0.8, 0.6, 0, "kit", NEON.red); }
    },
    "bridge leg"() {},
    // and its water tower, the golf ball kind, all white
    "slumber tower"(b) {
      const x = b.cx, z = b.cy, H = 27, r = 6.4; tube(x, z, 2.9, 0, 3.5, WHT, "kit", 1.7, 20, false); tube(x, z, 1.7, 3.5, H, WHT, "kit", 1.5, 20, false); tube(x, z, 1.5, H, H + 3.2, WHT, "kit", 4.6, 24, false);
      bubble(x, z, H + 6.4, r, 5, WHT); bubble(x, z, H + 6.4, r, -4.6, WHT); for (const y of [H + 5.6, H + 7.1]) tube(x, z, r + 0.05, y, y + 0.22, [0.16, 0.24, 0.5], "kit", r + 0.05, 28, false); tube(x, z, 0.5, H + 11.2, H + 12.3, [0.7, 0.72, 0.75], "kit", 0.5, 10, 0.2); box(x, H + 12.4, z, 0.35, 0.5, 0.35, 0, "kit", NEON.red);
    },
    // hilsbilee's. the old ice house down by the tracks, with the last block on the roof. it's been going for a hundred years and it's mostly drip now
    "ice ice maybe"(b, S) {
      const { E: F } = start(b, S, "siding", WHT, 1), x = b.cx, z = b.cy, h = b.h, ice = [0.62, 0.86, 0.98], wet = [0.45, 0.72, 0.9], red = [0.72, 0.12, 0.1], ir = [0.16, 0.16, 0.18]; flat(b.p, [], h, "kit", [0.5, 0.5, 0.52]); const c = F.l / 2;
      bump(F, c - 1.4, c + 1.4, 0.9, 3.2, -1, 0.12, [0.5, 0.33, 0.2]); bump(F, c - 2.6, c + 2.6, 0, 0.8, -0.2, 1.5, [0.55, 0.52, 0.48]); bump(F, c - 2.9, c + 2.9, 3.35, 3.5, -0.2, 1.9, red);      // the dock they slid it out of
      const y = h + 0.5, a = F.a + 0.22; box(x, h, z, 4.6, 0.5, 4.6, a, "kit", ir); box(x, y, z, 3.5, 3.3, 3.5, a, "kit", ice); box(x, y + 3.3, z, 2.9, 0.35, 2.9, a, "kit", WHT); box(x + 0.3, y, z + 0.2, 3.9, 0.7, 3.8, a, "kit", wet);
      const u = [Math.cos(a), Math.sin(a)], p = (e, k) => [x + u[0] * e, y + k, z + u[1] * e]; for (const s of [-1, 1]) { beam(p(s * 1.7, 1.5), p(s * 2.7, 2.6), 0.2, ir); beam(p(s * 2.7, 2.6), p(s * 2.2, 4.5), 0.2, ir); beam(p(s * 2.2, 4.5), p(-s * 0.7, 6.1), 0.2, ir); }      // the tongs
      for (let i = 0; i < 9; i++) { const e = F.l * (i + 0.5) / 9, l = 0.35 + i * 7 % 5 * 0.22; bump(F, e - 0.09, e + 0.09, h - l, h + 0.05, 0, 0.16, ice); }
    },
    // a boxcar that's been sitting in the yard so long it's a building
    "parked freight"(b) {
      const p = b.p, L = Math.hypot(p[2] - p[0], p[3] - p[1]), a = Math.atan2(p[3] - p[1], p[2] - p[0]), u = [Math.cos(a), Math.sin(a)], x = b.cx, z = b.cy, q = (e, d) => [x + u[0] * e - u[1] * d, z + u[1] * e + u[0] * d], n = Math.floor(Math.abs(Math.sin(x * 12.9 + z * 7.3)) * 997), c = [[0.42, 0.16, 0.1], [0.3, 0.33, 0.24], [0.52, 0.3, 0.12], [0.2, 0.28, 0.38]][n % 4], dk = mul(c, 0.7), put = (e, d, y0, w, h, t, col) => { const [X, Z] = q(e, d); box(X, y0, Z, w, h, t, a, "kit", col); };
      put(0, 0, 1.05, L, 2.75, 2.9, c); put(0, 0, 3.8, L + 0.1, 0.14, 3, dk); put(0, 0, 0.85, L, 0.22, 2.3, [0.12, 0.12, 0.13]); for (const s of [-1, 1]) { put(0, s * 1.47, 1.15, 3, 2.5, 0.1, dk); for (const e of [-5.6, -4, -2.6, 2.6, 4, 5.6]) put(e, s * 1.47, 1.1, 0.12, 2.65, 0.08, dk); for (const e of [-L / 2 + 1.9, L / 2 - 1.9]) { put(e, s * 0.72, 0.42, 2.5, 0.35, 0.16, [0.2, 0.19, 0.18]); for (const w of [-0.85, 0.85]) put(e + w, s * 0.72, 0.1, 0.76, 0.76, 0.12, [0.24, 0.17, 0.13]); } }
    },
    ...HOMES.build({ ...T, NEON, blk, tri, slab, beam, start }), ...YARD.build({ ...T, blk }), ...DANCE.build({ ...T, slab, beam }), ...BOOKEM.build({ ...T, beam, blk }), ...DUDDS.build({ ...T, beam }), ...ELEVENTH.build({ ...T, NEON, blk, slab, beam }), ...DANILE.build({ ...T, blk }), ...BRAWL.shapes(T), ...AWFUL.shapes(T), ...BUMS.shapes(T), ...TORNADO.shapes(T), ...CROCKPOT.shapes(T), ...FRAUD.shapes(T), ...BUTCH.shapes(T), ...FLICKS.shapes(T), ...BADISONS.shapes(T), ...BUTTSKIN.shapes(T), ...ISH.shapes(T), ...YOUREX.shapes(T), ...POOL.shapes(T), ...SPORTS.shapes(T), ...HOSPITAL.shapes(T), ...BADMONTH.shapes(T), ...BIGSIGN.shapes(T), ...UNHINGED.shapes(T), ...PIPEYARD.shapes(T), ...QUEEN.shapes(T), ...REUP.shapes(T), ...LUMBER.shapes(T), ...INK.shapes({ ...T, beam }), ...CALDER.build(T),
    // black brick, fire along the top. the lot's on the east, so that's the front: the big mouth with the horns, and another way in under the long sign. the middle's sara's, no door behind her chair. there's a second store, tools/hell2.py put it there
    HELL(b, S) {
      const dk = [0.3, 0.25, 0.24], blk1 = [0.1, 0.09, 0.09], bone = [1.3, 1.25, 1.1], { E: F, nr } = start(b, S, "brick", [0.42, 0.3, 0.28]), h = b.h; deck(b, b.p, h, 0.7, "brick", [0.42, 0.3, 0.28], blk1, S.R);
      band(b.p, 0, 0.7, 0.1, blk1); band(b.p, h - 0.3, h - 0.05, 0.16, NEON.red);
      const R = S.R; for (const E of S.Es) { if (E.l < 3) continue; const n = Math.round(E.l / 1.1); for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const u = (i + 0.5 + k * 0.5) * E.l / n, t = (k ? 1.1 : 1.9) + R() * (k ? 0.6 : 1.5), w = 0.62, s = (R() - 0.5) * 0.7, y = h + 0.7, d = 0.08 + k * 0.14, c = k ? [7, 3.4, 0.5] : [5, 0.75, 0.12]; tri(pt(E, u - w, d, y), pt(E, u + w, d, y), pt(E, u + s, d, y + t), [E.nx, 0, E.ny], c); } }
      const two = inPoly(-920, 1120, b.p); if (!two && !inPoly(-2493, -627, b.p)) {      // the gas station, and slumbertown's. one front, whichever side the road's on
        shopfront(b, F, 0.4, F.l - 0.4, 3, 7, { pier: blk1, bay: 3.2 }); bump(F, 0, F.l, 3.05, 3.35, 0, 1.4, blk1); for (const E of S.Es) if (E !== F) backs(b, S, E, 5, { pier: blk1 });
        const c = F.l / 2, w = 4.4, H = h + 3.4; bump(F, c - w, c + w, 0, H, -1, 1.7, dk, "brick"); proud(b, F, c - w, c + w, 1.7); bump(F, c - w - 0.2, c + w + 0.2, H, H + 0.4, -1.2, 1.9, blk1); const G = { ...F, x: at(F, 0, 1.7)[0], y: at(F, 0, 1.7)[1] };
        slab(G, [[c - 2.5, 0], [c - 2.5, 2.6], [c - 1.4, 3.7], [c, 4.1], [c + 1.4, 3.7], [c + 2.5, 2.6], [c + 2.5, 0]], 0, 0.12, [5, 1.1, 0.15]); slab(G, [[c - 2, 0], [c - 2, 2.4], [c - 1.1, 3.3], [c, 3.6], [c + 1.1, 3.3], [c + 2, 2.4], [c + 2, 0]], 0.1, 0.18, [0.03, 0.02, 0.02]); kit(G, c - 1.4, c + 1.4, 0.05, 2.5, 0.21, CELL.shopdoor);
        for (let i = 0; i < 7; i++) tri(pt(G, c - 1.8 + i * 0.6 - 0.24, 0.24, 3.05), pt(G, c - 1.8 + i * 0.6 + 0.24, 0.24, 3.05), pt(G, c - 1.8 + i * 0.6, 0.24, 2.5), [G.nx, 0, G.ny], [1.3, 1.25, 1.1]);      // teeth
        for (const s of [-1, 1]) { let a = pt(F, c + s * 2.6, 0.4, H + 0.3); for (let i = 1; i <= 7; i++) { const t = i / 7, e = pt(F, c + s * (2.6 + Math.sin(t * 2.2) * 2.6), 0.4, H + 0.3 + t * 4.4); beam(a, e, 1.15 * (1 - (i - 1) / 7.4), i > 5 ? [0.9, 0.82, 0.66] : [0.62, 0.1, 0.06]); a = e; } }
        for (const u of [c - w - 1.4, c + w + 1.4]) { post(F, u, 2.4, 0, 1.7, 0.7, blk1); const a = pt(F, u, 2.4, 1.7); for (const q of [0, 1]) tri([a[0] - (q ? 0 : 0.4), a[1], a[2] - (q ? 0.4 : 0)], [a[0] + (q ? 0 : 0.4), a[1], a[2] + (q ? 0.4 : 0)], [a[0], a[1] + 1.2, a[2]], q ? [1, 0, 0] : [0, 0, 1], NEON.orange); }
        if (b.fuel) fuel(b, F, nr, [0.7, 0.07, 0.04], 1); return;
      }
      const wall = (x, y) => S.Es.reduce((m, e) => { const [u, v] = at(e, e.l / 2, 0), d = Math.hypot(u - x, v - y); return d < m[1] ? [e, d] : m; }, [null, 1e9])[0], A = two ? wall(-933, 1135.5) : wall(-2439, -619), B = two ? wall(-891, 1135.5) : wall(-2441, -667.5);      // two is the one on college dropout and 11th hour. same store, the lot's on the south
      const glass = (two ? [[-950.5, 1134], [-913, 1134], [-959, 1120]] : [[-2438, -607], [-2438.5, -600], [-2439.2, -594], [-2440.7, -630.5], [-2445.8, -576.5]]).map(q => wall(...q));
      const say = (E, t, u, y, d, k, col) => { const [x, z] = at(E, u, d); HOMES.write({ quad: (p, q, r, s) => bucket("kit").quad([...p, ...plain], [...q, ...plain], [...r, ...plain], [...s, ...plain], [E.nx, 0, E.ny], col) }, t, [x, y, z], [-E.ux, 0, -E.uy], [0, 1, 0], k); };
      const shops = (E, u0, u1) => { shopfront(b, E, u0, u1, 3, 7, { pier: blk1, bay: 3.2, glass: 1 }); bump(E, u0, u1, 3.05, 3.35, 0, 1.1, blk1); bump(E, u0, u1, 3.15, 3.25, 1.1, 1.16, NEON.orange); };
      const fire = (E, u, d) => { post(E, u, d, 0, 1.7, 0.7, blk1); const a = pt(E, u, d, 1.7); for (const q of [0, 1]) tri([a[0] - (q ? 0 : 0.4), a[1], a[2] - (q ? 0.4 : 0)], [a[0] + (q ? 0 : 0.4), a[1], a[2] + (q ? 0.4 : 0)], [a[0], a[1] + 1.2, a[2]], q ? [1, 0, 0] : [0, 0, 1], NEON.orange); };
      b.ways = { [A.i]: 3.4, [B.i]: 1.9 };      // where shoppers go in, and how far out they line up for it
      for (const E of S.Es) if (E === A || E === B) continue; else if (glass.includes(E)) shops(E, 0.3, E.l - 0.3); else backs(b, S, E, 5, { pier: blk1, dock: two ? E.nx > 0.9 : E.nx < -0.9 });
      { // the mouth. you walk in under the teeth, the doors are 3 m back
        const c = A.l / 2, D = 3, W = 6.9, w = 4, y0 = 2.7, r = 3, H = h + 3.2, top = 6, N = 12, P = (i, e = 0) => { const t = i / N * Math.PI; return [c + Math.cos(t) * (w + e), y0 + Math.sin(t) * (r + e)]; };
        for (const s of [-1, 1]) bump(A, ...(s < 0 ? [c - W, c - w] : [c + w, c + W]), 0, top, -0.3, D, dk, "brick"); bump(A, c - W, c + W, top, H, -1, D, dk, "brick"); proud(b, A, c - W, c + W, D); bump(A, c - W - 0.2, c + W + 0.2, H, H + 0.4, -1.2, D + 0.2, blk1);
        for (let i = 0; i < N; i++) { const p = P(i), q = P(i + 1), e = P(i, 0.5), f = P(i + 1, 0.5); slab(A, [p, q, [q[0], top], [p[0], top]], D - 0.5, D, [0.085, 0.032, 0.026]); slab(A, [p, q, f, e], D, D + 0.16, [5, 1.1, 0.15]); }
        for (const s of [-1, 1]) bump(A, c + s * (w + 0.25) - 0.25, c + s * (w + 0.25) + 0.25, 0, y0, D, D + 0.16, [5, 1.1, 0.15]);
        for (let i = 1; i < N; i++) { const [u, y] = P(i), l = i % 2 ? 0.75 : 1.15; slab(A, [[u - 0.34, y + 0.12], [u + 0.34, y + 0.12], [u, y - l]], D - 0.3, D - 0.1, bone); }
        shopfront(b, A, c - w, c + w, 3, 7, { pier: blk1, bay: 2.7, doors: 3, sill: 0 }); bump(A, c - w, c + w, 3.05, top, 0, 0.14, [0.16, 0.05, 0.04]); say(A, "hot deals inside", c, 4, 0.2, 0.115, NEON.amber); for (const d of [0.9, 2]) bump(A, c - 3, c + 3, top - 0.12, top - 0.02, d - 0.1, d + 0.1, [6, 4.6, 3]); bump(A, c - 2.6, c + 2.6, 0, 0.03, 0.3, D + 1.2, [0.35, 0.04, 0.03]);
        const g = T.K.named("HELL"); if (g) { const k = W - 0.5, q = k * 2 * 0.166, y = (top + H) / 2 - q / 2 + 0.15, f = (s, v, e, z) => [...pt(A, c - s * k, D + 0.2, y + v), e, z]; blk(A, c - k - 0.12, c + k + 0.12, y - 0.12, y + q + 0.12, D, D + 0.17, blk1); bucket(g.m).quad(f(-1, 0, g.u, g.v), f(1, 0, g.u + g.du, g.v), f(1, q, g.u + g.du, g.v + g.dv), f(-1, q, g.u, g.v + g.dv), [A.nx, 0, A.ny], W1); }
        for (const s of [-1, 1]) { let a = pt(A, c + s * 3.4, 1.2, H + 0.3); for (let i = 1; i <= 7; i++) { const t = i / 7, e = pt(A, c + s * (3.4 + Math.sin(t * 2.2) * 3.2), 1.2, H + 0.3 + t * 5.2); beam(a, e, 1.4 * (1 - (i - 1) / 7.4), i > 5 ? [0.9, 0.82, 0.66] : [0.62, 0.1, 0.06]); a = e; } fire(A, c + s * 5.6, D + 1); }
      }
      { // the other way in. the lane's right there, so it only sticks out as far as the walk does
        const c = B.l / 2, D = 1.5, w = 5, y = 3.6; for (const s of [-1, 1]) { bump(B, c + s * (w + 0.5) - 0.5, c + s * (w + 0.5) + 0.5, 0, 5.5, -0.3, D, dk, "brick"); bump(B, c + s * (w + 0.5) - 0.12, c + s * (w + 0.5) + 0.12, 0.3, 5.2, D, D + 0.1, NEON.red); }
        bump(B, c - w, c + w, y, 5.5, -0.3, D, blk1); bump(B, c - w, c + w, y, y + 0.14, D, D + 0.1, NEON.orange); say(B, two ? "hotter than the other one" : "all sales eternal", c, 4.6, D + 0.05, two ? 0.095 : 0.13, NEON.amber); shopfront(b, B, c - w, c + w, y - 0.1, 7, { pier: blk1, bay: 3.3, doors: 1, sill: 0 }); bump(B, c - w + 0.6, c + w - 0.6, y - 0.1, y - 0.02, 0.6, 0.8, [6, 4.6, 3]);
        shops(B, 0.4, c - w - 1.1); shops(B, c + w + 1.1, B.l - 0.4);
      }
    },
    // a saloon with a dry water tank on the roof
    parched(b, S) {
      const wd = [0.8, 0.58, 0.38], dk = [0.3, 0.19, 0.12], { E: F } = start(b, S, "siding", [0.72, 0.52, 0.34], 0.5), h = b.h, l = F.l, c = l / 2; deck(b, b.p, h, 0.5, "siding", [0.72, 0.52, 0.34], dk, S.R, { units: 3 });
      const pl = (u0, u1, y0, y1, d0, d1) => { bump(F, u0, u1, y0, y1, d0, d1, wd); const n = Math.max(1, Math.round((u1 - u0) / 4)); for (let i = 0; i < n; i++) kit(F, u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n, y0, y1, d1 + 0.02, CELL.planks, [0.86, 0.7, 0.52]); };
      pl(0, l, h - 0.6, h + 1.3, -0.5, 0.25); pl(l * 0.14, l * 0.86, h + 1.3, h + 2.3, -0.5, 0.25); pl(l * 0.3, l * 0.7, h + 2.3, h + 3.2, -0.5, 0.25); proud(b, F, 0, l, 0.3); for (const [a, e, y] of [[0, l * 0.14, 1.3], [l * 0.86, l, 1.3], [l * 0.14, l * 0.3, 2.3], [l * 0.7, l * 0.86, 2.3], [l * 0.3, l * 0.7, 3.2]]) bump(F, a - 0.15, e + 0.15, h + y, h + y + 0.24, -0.6, 0.5, dk);
      const D = clearOut(F, 3) ? 2.8 : 1.2; bump(F, 0, l, 0, 0.32, 0, D, [0.62, 0.45, 0.3], "concrete"); lean(F, -0.3, l + 0.3, 0, h - 0.7, D + 0.2, 2.75, "metal", [0.9, 0.66, 0.48], dk); const n = Math.round(l / 3); for (let i = 0; i <= n; i++) { const u = 0.15 + (l - 0.3) * i / n; post(F, u, D - 0.15, 0.32, 2.8, 0.2, dk); if (i < n && Math.abs(u + l / n / 2 - c) > 2) for (const y of [0.75, 1.2]) bump(F, u, u + l / n, y, y + 0.1, D - 0.2, D - 0.1, dk); }
      for (let i = 0; i < 2; i++) { kit(F, c + (i - 1) * 0.85, c + i * 0.85, 0.75, 2.1, 0.3, CELL.vent, [0.62, 0.36, 0.2]); } bump(F, c - 1.1, c - 0.88, 0.3, 2.7, 0, 0.25, dk); bump(F, c + 0.88, c + 1.1, 0.3, 2.7, 0, 0.25, dk); kit(F, c - 0.86, c + 0.86, 0.32, 2.6, 0.04, 0, [0.03, 0.025, 0.02]); F.res.push([c - 1.3, c + 1.3]);
      for (let i = 0, m = Math.floor(l / 3.4); i < m; i++) { const u = (i + 0.5) * l / m; if (Math.abs(u - c) > 2.2) windw(F, u, 1.7, 1.05, 1.35, CELL.gridwin, i * 3 + 1, { trim: dk, head: 1 }); }
      for (const E of S.Es) if (E !== F && !E.blind && E.l > 4) { const m = Math.floor(E.l / 5); for (let i = 0; i < m; i++) (i % 3 ? windw(E, (i + 0.5) * E.l / m, 1.2, 1.3, 1.3, CELL.sash, i, { trim: dk, head: 1 }) : kit(E, (i + 0.5) * E.l / m - 0.5, (i + 0.5) * E.l / m + 0.5, 0.05, 2.1, 0.04, CELL.steel, [0.5, 0.34, 0.24])); }
      for (const u of [1.1, 1.95, l - 1.2]) { const [x, z] = at(F, u, 0.7); tube(x, z, 0.36, 0.32, 1.2, [0.5, 0.31, 0.18], "kit", 0.36, 10, 0); for (const y of [0.5, 0.95]) tube(x, z, 0.385, y, y + 0.07, [0.2, 0.2, 0.2], "kit", 0.385, 10, false); }
      { const [x, z] = at(F, l * 0.2, -9); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) beam([x + i * 1.9, h, z + j * 1.9], [x + i * 1.5, h + 5, z + j * 1.5], 0.22, dk); for (const y of [1.6, 3.4]) for (const [i, j, k, m] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) beam([x + i * 1.75, h + y, z + j * 1.75], [x + k * 1.7, h + y + 1, z + m * 1.7], 0.12, dk); tube(x, z, 2.4, h + 5, h + 8.6, [0.66, 0.46, 0.3], "kit", 2.3, 18, 0); for (const y of [5.4, 6.8, 8.1]) tube(x, z, 2.44, h + y, h + y + 0.12, [0.25, 0.22, 0.2], "kit", 2.42, 18, false); tube(x, z, 2.7, h + 8.6, h + 10.2, [0.42, 0.3, 0.22], "kit", 0.06, 18, 0); }
    },
    // the car wash. no roof, so you can see yourself in there from straight above
    "HELL on wheels"(b, S) {
      const dk = [0.3, 0.25, 0.24], bk = [0.1, 0.09, 0.09], h = 3.6, L = [...S.Es].sort((x, y) => y.l - x.l).slice(0, 2);
      for (const E of L) {
        blk(E, 0, E.l, 0, h, -0.35, 0, dk, "brick"); blk(E, -0.1, E.l + 0.1, h, h + 0.2, -0.45, 0.1, bk); bump(E, 0.2, E.l - 0.2, h - 0.5, h - 0.35, 0, 0.1, NEON.red); { const [x, z] = at(E, E.l / 2, -0.18); T.K.solid(x, z, E.l / 2, 0.18, E.a, 0, h); }
        const n = 9; for (let i = 0; i < n; i++) { const u = (i + 0.5) * E.l / n, k = E.l / n / 2, t = 0.7 + (i * 7 % 4) * 0.22; slab(E, [[u - k, h + 0.2], [u + k, h + 0.2], [u + k * 0.3, h + 0.2 + t]], -0.3, -0.05, i % 2 ? NEON.orange : NEON.red); }      // fire along the top
        for (let i = 0; i < 4; i++) { const [x, z] = at(E, (i + 0.5) * E.l / 4, -0.95); for (let j = 0; j < 5; j++) tube(x, z, j % 2 ? 0.44 : 0.56, 0.15 + j * 0.55, 0.7 + j * 0.55, i % 2 ? [0.15, 0.3, 0.75] : [0.8, 0.12, 0.08], "kit", j % 2 ? 0.56 : 0.44, 12, 0); }      // brushes
      }
      const [A, B] = L; if (!B) return; for (let i = 0; i < 5; i++) { const u = 0.3 + i * (A.l - 0.6) / 4, [x, z] = at(A, u, 0), v = (x - B.x) * B.ux + (z - B.y) * B.uy; beam(pt(A, u, -0.2, h + 0.1), pt(B, v, -0.2, h + 0.1), i % 4 ? 0.14 : 0.4, i % 4 ? [0.6, 0.62, 0.64] : NEON.orange); }
    },
    // dark, low, and lit up pink. the arrow points left
    "the far left"(b, S) {
      const h = b.h, dk = [0.1, 0.1, 0.12], { E: F } = start(b, S, "siding", [0.36, 0.22, 0.2]), l = F.l; deck(b, b.p, h, 0.8, "siding", [0.24, 0.16, 0.16], dk, S.R, { units: 2 }); band(b.p, 0, 0.9, 0.12, [0.5, 0.42, 0.4], "brick", false); band(b.p, h + 0.35, h + 0.5, 0.12, NEON.pink); band(b.p, h + 0.08, h + 0.2, 0.12, NEON.cyan);
      for (const E of S.Es) if (E !== F) backs(b, S, E, 3, { pier: dk });
      const n = Math.round(l / 3.6); for (let i = 0; i < n; i++) { const u = (i + 0.5) * l / n; if (i === n >> 1) { kit(F, u - 0.95, u + 0.95, 0.1, 2.3, 0.14, CELL.shopdoor); for (const [a, e, y0, y1] of [[-1.2, -1.06, 0.1, 2.6], [1.06, 1.2, 0.1, 2.6], [-1.2, 1.2, 2.46, 2.6]]) bump(F, u + a, u + e, y0, y1, 0, 0.22, NEON.cyan); } else { windw(F, u, 2.1, 1.15, 1.25, CELL.wide, i * 5 + 2, { trim: dk }); bump(F, u - 1.1, u + 1.1, 2.48, 2.56, 0, 0.16, i % 2 ? NEON.pink : NEON.amber); } }
      if (clearOut(F, 4.4)) { const D = 4.2; bump(F, 0.4, l - 0.4, 0, 0.3, 0.1, D, [0.55, 0.42, 0.32], "concrete"); for (let i = 0; i <= 6; i++) { const u = 0.55 + (l - 1.1) * i / 6; post(F, u, D - 0.15, 0.3, 3.1, 0.15, dk); if (i < 6) { if (i !== 3 && i !== 2) for (const y of [0.7, 1.15]) bump(F, u, u + (l - 1.1) / 6, y, y + 0.08, D - 0.18, D - 0.1, dk); const w = (l - 1.1) / 6; for (let k = 0; k < 7; k++) { const t = (k + 0.5) / 7, a = pt(F, u + w * t, D - 0.15, 3.02 - Math.sin(t * Math.PI) * 0.35); box(a[0], a[1], a[2], 0.12, 0.15, 0.12, 0, "kit", NEON.amber); } } } for (let i = 1; i < 6; i++) { const u = 0.55 + (l - 1.1) * i / 6; beam(pt(F, u, 0, 3.2), pt(F, u, D, 3.05), 0.1, dk); } }
      const c = l * 0.5, y = h + 4.4, A = [[c + 8, y], [c + 4.6, y + 2.2], [c + 4.6, y + 1], [c - 6, y + 1], [c - 6, y - 1], [c + 4.6, y - 1], [c + 4.6, y - 2.2]]; for (const u of [c + 3, c - 4]) blk(F, u - 0.15, u + 0.15, h, y - 1, -3.4, -3.1, dk); slab(F, A.map(([u, v]) => [c + (u - c) * 1.05, y + (v - y) * 1.14]), -3.5, -3.1, [0.08, 0.08, 0.1]); slab(F, A, -3.2, -3, NEON.pink); slab(F, A.map(([u, v]) => [c + (u - c) * 0.9, y + (v - y) * 0.72]), -3.05, -2.95, [0.14, 0.05, 0.1]); b.signY = 0;
    },
    // three bays, a sawtooth roof and more tires than anybody needs
    "olson's garage"(b, S) {
      const navy = [0.12, 0.2, 0.42], gold = [1.25, 0.86, 0.12], h = b.h, { E: F } = start(b, S, "corrugated", [0.8, 0.88, 0.95], 0.4), l = F.l; band(b.p, 0, 1, 0.12, [0.72, 0.7, 0.66], "block", false); band(b.p, h - 1.5, h - 0.5, 0.12, navy); band(b.p, h - 0.5, h - 0.28, 0.14, gold); deck(b, b.p, h, 0.7, "corrugated", [0.8, 0.88, 0.95], navy, S.R, { units: 2 });
      const bays = Math.max(2, Math.min(5, Math.floor((l - 7) / 5.6))), x0 = 6.4, w = (l - x0 - 0.6) / bays; for (let i = 0; i < bays; i++) { const u = x0 + (i + 0.5) * w, open = i === 1; kit(F, u - 2.1, u + 2.1, 0.05, 4.1, 0.15, open ? 0 : CELL.rollup, open ? [0.035, 0.035, 0.04] : W1); if (open) { kit(F, u - 2.1, u + 2.1, 3.3, 4.1, 0.17, CELL.rollup); bump(F, u - 1.2, u + 1.2, 1.1, 1.25, 0.18, 0.26, [0.7, 0.1, 0.06]); } for (const e of [-1, 1]) { bump(F, u + e * 2.28 - 0.18, u + e * 2.28 + 0.18, 0, 4.3, 0, 0.34, gold); post(F, u + e * 2.28, 0.8, 0, 1.1, 0.2, gold); } bump(F, u - 2.46, u + 2.46, 4.1, 4.45, 0, 0.34, gold); bump(F, u - 0.3, u + 0.3, 4.65, 4.85, 0, 0.7, [0.2, 0.2, 0.2]); }
      shopfront(b, F, 0.5, x0 - 0.6, 2.9, 3, { pier: navy, bay: 2.6 }); if (clearOut(F, 2)) awning(F, 0.3, x0 - 0.4, 2.95, 1.6, [0.14, 0.24, 0.5], 1); for (const E of S.Es) if (E !== F) backs(b, S, E, 4, { dock: 1, pier: navy });
      const Q = rects(b.p), r = Q && Q.R[0]; if (r) { const P = (u, v) => [u * Q.c - v * Q.s, u * Q.s + v * Q.c], n = 4, x1 = r[2] - 3, x2 = r[0] + 3, d = (x1 - x2) / n, m = bucket("metal"), G = bucket("kit"), [a, c2, e2, f] = T.uvK(CELL.gridwin); for (let i = 0; i < n; i++) { const u = x2 + i * d, v0 = r[1] + (r[3] - r[1]) * 0.42, v1 = r[3] - 3.5, q = (x, v, y) => { const s = P(x, v); return [s[0], y, s[1]]; }, H = h + 2.6; m.quad([...q(u, v0, H), 0, 0], [...q(u, v1, H), (v1 - v0) / 4, 0], [...q(u + d, v1, h + 0.1), (v1 - v0) / 4, 2], [...q(u + d, v0, h + 0.1), 0, 2], [Q.c * 0.4, 0.9, Q.s * 0.4], W1); const g = Math.round((v1 - v0) / 4); for (let k = 0; k < g; k++) { const p0 = v0 + (v1 - v0) * k / g, p1 = v0 + (v1 - v0) * (k + 1) / g; G.quad([...q(u, p0, h), k + a, c2], [...q(u, p1, h), k + e2, c2], [...q(u, p1, H), k + e2, f], [...q(u, p0, H), k + a, f], [-Q.c, 0, -Q.s], W1); } for (const v of [v0, v1]) { const N = v === v0 ? -1 : 1; m.tri([...q(u, v, h), 0, 0], [...q(u, v, H), 0, 0.6], [...q(u + d, v, h), 1, 0], [-Q.s * N, 0, Q.c * N], [0.85, 0.9, 0.95]); } } }
      for (const [u, k] of [[x0 - 0.1, 5], [l - 0.4, 6], [l - 1.2, 3]]) { const [x, z] = at(F, u, 0.95); if (clear(x, z, 0.3)) for (let i = 0; i < k; i++) tube(x, z, 0.36, i * 0.24, i * 0.24 + 0.2, [0.05, 0.05, 0.055], "kit", 0.36, 12, 0); }
    },
    // green roof, striped awnings, and yes, that's a sandwich
    "johnson's deli"(b, S) {
      const cr = [1.15, 1.06, 0.86], gr = [0.2, 0.42, 0.28], h = b.h, { E: F } = start(b, S, "stucco", cr), Q = rects(b.p); band(b.p, 0, 0.9, 0.1, [0.8, 0.5, 0.42], "brick", false); band(b.p, h - 0.5, h - 0.25, 0.12, [0.6, 0.12, 0.09]); let top = h + 1, o = null; if (Q) { Q.R.forEach((r, i) => { const q = roof(Q, r, h, 0.42, 1, "metal", gr, "stucco", cr, trimC, 0.9); if (!i) o = q; }); top = o.top; } else deck(b, b.p, h, 0.7, "stucco", cr, trimC, S.R);
      shopfront(b, F, 0.4, F.l - 0.4, 2.8, 4, { pier: cr, bay: 3 }); for (const E of S.Es) if (E !== F && !E.blind) { const n = Math.floor(E.l / 4); for (let i = 0; i < n; i++) { const u = (i + 0.5) * E.l / n; if ((i + E.i) % 4 === 3) kit(E, u - 0.5, u + 0.5, 0.05, 2.1, 0.12, CELL.steel, gr); else { windw(E, u, 1.8, 1.05, 1.5, CELL.gridwin, i * 3 + E.i, { trim: trimC }); if (E.l > 9) awning(E, u - 1.2, u + 1.2, 2.55, 0.9, [0.62, 0.1, 0.08], 1); } } }
      if (clearOut(F, 2)) { awning(F, 0.3, F.l - 0.3, 2.75, 1.7, [0.62, 0.1, 0.08], 1); } for (const E of S.Es) proud(b, E, 0, E.l, 1.05);
      const c = o ? o.P(0, 0, 0) : [b.cx, 0, b.cy], a = F.a, y = top + 0.2, L = [[4.2, 0.75, [1.05, 0.62, 0.26]], [4.7, 0.16, [0.3, 0.75, 0.16]], [4.3, 0.34, [0.95, 0.36, 0.34]], [4.5, 0.16, [1.3, 0.92, 0.16]], [4.3, 0.34, [0.72, 0.2, 0.16]], [4.6, 0.16, [0.95, 0.14, 0.08]], [4.7, 0.16, [0.3, 0.75, 0.16]]]; tube(c[0], c[2], 0.5, top - 1, y, [0.5, 0.5, 0.5], "kit", 0.5, 8, 0); let Y = y; for (const [r, t, col] of L) { tube(c[0], c[2], r * 0.72, Y, Y + t, col, "kit", r * 0.72, 18, 0); Y += t; } for (const [r0, r1, t] of [[3.05, 2.95, 0.4], [2.95, 2.3, 0.5], [2.3, 0.9, 0.35]]) { tube(c[0], c[2], r0, Y, Y + t, [1.1, 0.64, 0.26], "kit", r1, 18, 0.02); Y += t; } tube(c[0], c[2], 0.06, Y, Y + 1.7, [1.1, 0.8, 0.5], "kit", 0.06, 6, 0); tube(c[0], c[2], 0.12, Y + 0.7, Y + 0.95, [0.36, 0.5, 0.12], "kit", 0.42, 10, false); tube(c[0], c[2], 0.42, Y + 0.95, Y + 1.25, [0.36, 0.5, 0.12], "kit", 0.14, 10, 0); b.signY = -1;
    },
    // a grocery store with a funeral home on the front of it
    "marked casket"(b, S) {
      const br = [0.62, 0.4, 0.34], wt = [1.25, 1.24, 1.2], wood = [0.24, 0.11, 0.06], h = b.h, { E: F } = start(b, S, "brick", br, 0.5), l = F.l; band(b.p, 0, 0.6, 0.1, wt); band(b.p, h - 0.7, h - 0.2, 0.2, wt); deck(b, b.p, h, 0.9, "brick", br, wt, S.R); for (const E of S.Es) if (E !== F) backs(b, S, E, 2, { dock: 1, pier: br });
      const c = l / 2, w = Math.min(13, l * 0.32), D = clearOut(F, 6.5) ? 6 : 2.4, H = h + 0.4; bump(F, c - w - 0.8, c + w + 0.8, 0, 0.3, 0, D + 0.8, [1, 0.98, 0.94], "concrete"); bump(F, c - w - 0.4, c + w + 0.4, H - 0.9, H, -1, D + 0.3, wt); gablet(F, c, w * 2 + 1, -9, D + 0.35, H, w * 0.36, "shingle", [0.3, 0.3, 0.34], "stucco", [1.2, 1.18, 1.12], wt); proud(b, F, c - w, c + w, D + 0.35);
      for (let i = 0; i < 6; i++) { const u = c - w + i * w * 2 / 5; if (i !== 0 && i !== 5 || 1) { const [x, z] = at(F, u, D - 0.3); tube(x, z, 0.42, 0.7, H - 1.2, wt, "kit", 0.35, 12, 0); post(F, u, D - 0.3, 0.3, 0.7, 1.1, wt); post(F, u, D - 0.3, H - 1.2, H - 0.9, 1.05, wt); } }
      shopfront(b, F, c - w, c + w, 3.4, 3, { pier: wt, bay: 3.2, doors: 2 }); const n = Math.max(1, Math.floor((c - w - 2) / 6)); for (const s of [0, 1]) for (let i = 0; i < n; i++) { const u = (s ? c + w + 1 : 1) + (i + 0.5) * (c - w - 2) / n; windw(F, u, 2.4, 1.2, 2.2, CELL.gridwin, i * 3 + s, { trim: wt, head: 1 }); bump(F, u + (c - w - 2) / n / 2 - 0.3, u + (c - w - 2) / n / 2 + 0.3, 0, h - 0.7, 0, 0.2, wt); }
      const cof = (u, y, k) => [[-0.55, -2.4], [-1.15, 1.1], [-0.6, 2.4], [0.6, 2.4], [1.15, 1.1], [0.55, -2.4]].map(([a, e]) => [u + a * k, y + e * k]), y = H + 7.4; blk(F, c - 0.3, c + 0.3, H + 2, y - 3, 1.6, 2.2, wt); slab(F, cof(c, y, 1.7), 1.5, 2.5, wood); slab(F, cof(c, y, 1.46), 2.4, 2.62, [0.36, 0.17, 0.09]); for (const s of [-1, 1]) for (const q of [-2.2, 0.4]) slab(F, [[c + s * 0.62 - 0.12, y + q - 0.7], [c + s * 0.62 - 0.12, y + q + 0.7], [c + s * 0.62 + 0.12, y + q + 0.7], [c + s * 0.62 + 0.12, y + q - 0.7]], 2.6, 2.8, [1.25, 0.9, 0.3]);      // handles
    },
    // old brick, tall windows, and something green going on inside
    "olson labs"(b, S) {
      const br = [0.86, 0.74, 0.68], dk = [0.16, 0.19, 0.2], st = [0.9, 0.86, 0.78], h = b.h, { E: F } = start(b, S, "brick", br, 0.5); deck(b, b.p, h, 1, "brick", br, st, S.R, { units: 2 }); const fl = Math.max(2, Math.round(h / 4.6)), fh = h / fl; band(b.p, 0, 1, 0.16, st); band(b.p, h - 0.8, h - 0.45, 0.26, st);
      for (const E of S.Es) { if (E.blind || E.l < 4) continue; const n = Math.max(1, Math.round(E.l / 5)), w = E.l / n; for (let i = 0; i <= n; i++) { const u = Math.min(E.l - 0.4, Math.max(0.4, i * w)); bump(E, u - 0.4, u + 0.4, 0, h - 0.8, 0, 0.36, br, "brick"); } for (let f = 0; f < fl; f++) for (let i = 0; i < n; i++) { const u = (i + 0.5) * w; if (f === 0 && E === F && i === n >> 1) { kit(E, u - 1.2, u + 1.2, 0.05, 2.6, 0.2, CELL.shopdoor); bump(E, u - 1.9, u + 1.9, 2.8, 3.05, 0, 1.8, dk); bump(E, u - 1.9, u + 1.9, 2.72, 2.8, 1.6, 1.8, NEON.green); continue; } windw(E, u, w - 1.6, f * fh + 1.2, fh - 2, CELL.gridwin, i * 7 + f * 3 + E.i, { trim: st, head: 1, col: (i + f * 2 + E.i) % 5 === 0 ? [0.7, 1.7, 1.1] : W1 }); } }
      const E = S.Es.filter(e => e !== F && !e.blind && clearOut(e, 1.8)).sort((x, y) => y.l - x.l)[0]; if (E) { const u = E.l * 0.3; for (let f = 1; f < fl + 0; f++) { bump(E, u - 2.4, u + 2.4, f * fh - 0.1, f * fh, 0.3, 1.5, dk); rail(E, u - 2.4, u + 2.4, f * fh, 1.5, dk, 0); beam(pt(E, u + (f % 2 ? -2.2 : 2.2), 1, f * fh), pt(E, u + (f % 2 ? 2.2 : -2.2), 1, (f + 1) * fh - 0.1), 0.2, dk); } }
      const [x, z] = at(F, F.l * 0.16, -6); tank(x, z, h, 2.1, 3.4, [0.44, 0.3, 0.2], 1); { const [x, z] = at(F, F.l * 0.8, -6); tube(x, z, 1.5, h, h + 0.8, dk, "kit", 1.5, 16, 0); tube(x, z, 1.25, h + 0.8, h + 2.6, [0.5, 4.2, 1.8], "kit", 1.25, 16, 0); tube(x, z, 1.5, h + 2.6, h + 3, dk, "kit", 0.6, 16, 0.2); }
    },
    // orange stucco and clay tile, in the middle of a strip mall
    "hyena's"(b, S) {
      T.store(b, S); const q = b.lmAt; let F = null, bd = 1e9, bu = 0; for (const E of S.Es) { if (E.l < 8 || E.blind) continue; const u = Math.min(E.l - 6, Math.max(6, (q[0] - E.x) * E.ux + (q[1] - E.y) * E.uy)), [x, y] = at(E, u, 0), d = Math.hypot(x - q[0], y - q[1]); if (d < bd && clear(...at(E, u, 3), 0.2)) { bd = d; F = E; bu = u; } } if (!F) return;
      const h = b.h, c = bu, or = [1.2, 0.62, 0.3], br = [0.36, 0.2, 0.12], D = 2.9, H = h + 1.4, w = Math.min(7, F.l / 2 - 0.5); proud(b, F, c - w, c + w, D); bump(F, c - w, c + w, 3.1, H, -0.8, D, or, "stucco"); const n = 4; for (let i = 0; i <= n; i++) { const u = c - w + 0.45 + (w * 2 - 0.9) * i / n; bump(F, u - 0.45, u + 0.45, 0, 3.1, D - 0.9, D, or, "stucco"); if (i < n) { const m = u + (w * 2 - 0.9) / n / 2, r = (w * 2 - 0.9) / n / 2 - 0.45; for (const s of [-1, 1]) slab(F, [[m + s * r, 2.4], [m + s * r, 3.12], [m, 3.12], [m + s * r * 0.4, 2.95]], D - 0.7, D - 0.02, or); } }
      for (let i = 0; i < 9; i++) bump(F, c - w + 0.8 + i * (w * 2 - 1.6) / 8 - 0.12, c - w + 0.8 + i * (w * 2 - 1.6) / 8 + 0.12, H - 0.75, H - 0.5, D, D + 0.55, br); lean(F, c - w - 0.4, c + w + 0.4, -0.8, H + 1.2, D + 0.7, H - 0.05, "shingle", [1.3, 0.5, 0.3], br); for (const s of [-1, 1]) { blk(F, c + s * (w - 1.2) - 1.3, c + s * (w - 1.2) + 1.3, H, H + 2.4, -0.2, 2.4, or, "stucco"); gablet(F, c + s * (w - 1.2), 2.8, -0.4, 2.6, H + 2.4, 0.9, "shingle", [1.3, 0.5, 0.3], "stucco", or, br); }
    },
    // the mall. mostly roof, with a few ways in
    parkfail(b, S) {
      const h = b.h, wc = [1.02, 0.98, 0.92], gy = [0.5, 0.53, 0.56]; walls(b.p, 0, h, "stucco", wc, 3.2, 1, false); deck(b, b.p, h, 1, "stucco", wc, gy, S.R, { units: 60 }); band(b.p, 0, 1.1, 0.12, [0.72, 0.6, 0.5], "block", false); band(b.p, h - 1.5, h - 1.1, 0.14, [0.62, 0.3, 0.22]); band(b.p, h - 0.9, h - 0.7, 0.14, [0.24, 0.42, 0.46]);
      { const a = [...S.Es].sort((x, y) => y.l - x.l)[0], cx = b.cx, cy = b.cy, W = 8; for (const [ux, uy, a1] of [[a.ux, a.uy, a.a], [a.nx, a.ny, a.a + TAU / 4]]) for (let t = -280; t < 280; t += 11) { const x = cx + ux * t, z = cy + uy * t; if (![[-W, -W], [W, -W], [W, W], [-W, W]].every(([i, j]) => inPoly(x + i, z + j, b.p))) continue; box(x, h, z, 10, 1, 9, a1, "kit", gy); box(x, h + 1, z, 9.6, 0.9, 6.4, a1, "kit", [0.6, 0.84, 0.94]); box(x, h + 1.9, z, 9.6, 0.7, 3, a1, "kit", [0.7, 0.92, 1]); box(x - Math.cos(a1) * 5, h, z - Math.sin(a1) * 5, 0.5, 2.8, 9, a1, "kit", gy); } }      // the glass roof down the middle
      const L = S.Es.filter(e => !e.blind && e.l > 24 && clearOut(e, 7)).sort((x, y) => y.l - x.l), doors = L.slice(0, 7); for (const E of S.Es) { if (E.blind || E.l < 6) continue; const n = Math.round(E.l / 10); for (let i = 0; i <= n; i++) { const u = Math.min(E.l - 0.5, Math.max(0.5, i * E.l / n)); bump(E, u - 0.5, u + 0.5, 0, h, 0, 0.3, [0.92, 0.88, 0.82]); } if (doors.includes(E)) continue; for (let i = 0; i < n; i++) if ((i + E.i) % 5 === 2) { const u = (i + 0.5) * E.l / n; kit(E, u - 1.6, u + 1.6, 0.05, 3.3, 0.14, CELL.rollup); } else if ((i + E.i) % 5 === 4) kit(E, (i + 0.5) * E.l / n - 0.5, (i + 0.5) * E.l / n + 0.5, 0.05, 2.1, 0.14, CELL.steel, gy); }
      doors.forEach((E, i) => { const c = E.l / 2, w = i % 3 === 0 ? 11 : 8, H = h + (i % 3 === 0 ? 4 : 2.4), D = 4, tl = [[0.62, 0.3, 0.22], [0.24, 0.42, 0.46], [0.7, 0.56, 0.3]][i % 3]; proud(b, E, c - w, c + w, D); bump(E, c - w, c - w + 3, 0, H, -2, D, wc, "stucco"); bump(E, c + w - 3, c + w, 0, H, -2, D, wc, "stucco"); for (const s of [-1, 1]) bump(E, c + s * (w - 1.5) - 1.7, c + s * (w - 1.5) + 1.7, H, H + 0.4, -2.2, D + 0.2, gy); bump(E, c - w + 3, c + w - 3, h - 1.6, H - 0.6, -2, D - 1, tl);
        const G = { ...E, x: at(E, 0, 1.2)[0], y: at(E, 0, 1.2)[1], res: [] }; const n = Math.round((w * 2 - 6) / 2.6); for (let k = 0; k < n; k++) for (let y = 0; y < 2; y++) kit(G, c - w + 3 + k * (w * 2 - 6) / n, c - w + 3 + (k + 1) * (w * 2 - 6) / n, y * 2.9 + 0.05, y * 2.9 + 2.9, 0, y ? CELL.strip : CELL.shopdoor, W1, k * 3 + i); lean(E, c - w + 2.8, c + w - 2.8, 1, 5, D + 3, 3.5, "metal", mul(tl, 1.4), gy); for (const s of [-1, 1]) post(E, c + s * (w - 3.4), D + 2.7, 0, 3.6, 0.35, gy);
        const m = 5; for (let k = 0; k < m; k++) blk(E, c - 3, c + 3, h, h + 1.6, -6 - k * 5 - 4.4, -6 - k * 5, [0.68, 0.86, 0.94]); });
    },
    // the oil well that started it, next to a little museum
    swindletop(b, S) {
      T.house(b, S); const wd = [0.52, 0.38, 0.26]; let at2 = null; for (const r of [16, 20, 25, 30]) { for (let i = 0; i < 12 && !at2; i++) { const a = i / 12 * TAU, x = b.cx + Math.cos(a) * r, z = b.cy + Math.sin(a) * r; if ([[-4, -4], [4, -4], [4, 4], [-4, 4], [0, 0]].every(([p, q]) => clear(x + p, z + q, 0.8))) at2 = [x, z]; } if (at2) break; } if (!at2) return; const [x, z] = at2, H = 24, r = y => 3.3 - (3.3 - 0.8) * y / H, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], P = (i, y) => [x + C[i % 4][0] * r(y), y, z + C[i % 4][1] * r(y)];
      box(x, 0, z, 8, 0.4, 8, 0, "kit", mul(wd, 0.8)); loose("derrick", x, z, 0, 3.3, 3.3, 30, () => { for (let i = 0; i < 4; i++) { beam(P(i, 0.3), P(i, H), 0.34, wd); for (let k = 0; k < 7; k++) { const y0 = 0.6 + k * (H - 1) / 7, y1 = 0.6 + (k + 1) * (H - 1) / 7; beam(P(i, y1), P(i + 1, y1), 0.2, wd); beam(P(i, y0), P(i + 1, y1), 0.14, wd); beam(P(i + 1, y0), P(i, y1), 0.14, wd); } } box(x, H, z, 2.6, 0.2, 2.6, 0, "kit", wd); for (const s of [-1, 1]) box(x, H + 0.2, z + s * 1.2, 2.6, 1, 0.1, 0, "kit", wd);
      tube(x, z, 0.2, 0.4, H + 1, [0.2, 0.2, 0.22], "kit", 0.2, 8, 0); for (const [r0, r1, y0, y1] of [[0.35, 0.6, H + 1, H + 5], [0.6, 1.7, H + 5, H + 8.5], [1.7, 0.4, H + 8.5, H + 9.6]]) tube(x, z, r0, y0, y1, [0.035, 0.03, 0.028], "kit", r1, 9, 0); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; beam([x + Math.cos(a) * 1.2, H + 8.4, z + Math.sin(a) * 1.2], [x + Math.cos(a) * 2.7, H + 5.5 + i % 3, z + Math.sin(a) * 2.7], 0.22, [0.035, 0.03, 0.028]); }
      }, { keep: 0.35, hard: 8, col: [0.3, 0.22, 0.15] }); loose("shack", x + 5.4, z, 0, 0.8, 1.5, 2.4, () => box(x + 5.4, 0, z, 1.6, 2.4, 3, 0, "metal", [0.6, 0.4, 0.3]));
    },
    // brick, white columns and a clock tower. tuition goes up every fall
    "lame degree factory"(b, S) {
      const br = [0.9, 0.72, 0.62], wt = [1.25, 1.24, 1.2], h = b.h, { E: F } = start(b, S, "brick", br, 0.6), l = F.l, fl = Math.max(1, Math.round(h / 3.8)), fh = h / fl; deck(b, b.p, h, 0.9, "brick", br, wt, S.R); band(b.p, 0, 0.7, 0.12, wt); band(b.p, h - 0.6, h - 0.1, 0.3, wt); const c = l / 2, w = Math.min(8.5, l * 0.3), D = clearOut(F, 5) ? 4.4 : 1.4;
      for (const E of S.Es) { if (E.blind || E.l < 4) continue; const n = Math.max(1, Math.round(E.l / 3.6)); for (let f = 0; f < fl; f++) for (let i = 0; i < n; i++) { const u = (i + 0.5) * E.l / n; if (E === F && Math.abs(u - c) < w) continue; windw(E, u, 1.5, f * fh + 1.1, fh - 1.9, CELL.gridwin, i * 5 + f * 3 + E.i, { trim: wt, head: 1 }); } for (let i = 0; i <= n; i += 3) { const u = Math.min(E.l - 0.35, Math.max(0.35, i * E.l / n)); bump(E, u - 0.35, u + 0.35, 0, h - 0.6, 0, 0.24, br, "brick"); } }
      shopfront(b, F, c - w + 0.4, c + w - 0.4, 3.2, 2, { pier: wt, bay: 3 }); bump(F, c - w - 0.6, c + w + 0.6, 0, 0.5, 0, D + 0.7, [1, 0.98, 0.94], "concrete"); bump(F, c - w - 1, c + w + 1, 0, 0.25, 0, D + 1.4, [1, 0.98, 0.94], "concrete"); bump(F, c - w - 0.3, c + w + 0.3, h - 0.5, h + 0.6, -0.6, D + 0.2, wt); gablet(F, c, w * 2 + 0.6, -5, D + 0.25, h + 0.6, w * 0.36, "shingle", [0.36, 0.38, 0.42], "stucco", [1.2, 1.18, 1.12], wt); proud(b, F, c - w, c + w, D + 0.2); for (let i = 0; i < 6; i++) { const u = c - w + 0.4 + i * (w * 2 - 0.8) / 5, [x, z] = at(F, u, D - 0.5); tube(x, z, 0.46, 0.9, h - 0.9, wt, "kit", 0.38, 12, 0); post(F, u, D - 0.5, 0.5, 0.9, 1.2, wt); post(F, u, D - 0.5, h - 0.9, h - 0.5, 1.1, wt); }
      const s = 2.9, y = h + 9, dd = -9; blk(F, c - s, c + s, h, y, dd - s, dd + s, br, "brick"); for (const k of [h + 5, y]) blk(F, c - s - 0.3, c + s + 0.3, k, k + 0.4, dd - s - 0.3, dd + s + 0.3, wt); const [x, z] = at(F, c, dd); for (let i = 0; i < 4; i++) { const a = F.a + i * TAU / 4, G = { x: x + Math.sin(a) * s, y: z - Math.cos(a) * s, ux: Math.cos(a), uy: Math.sin(a), nx: Math.sin(a), ny: -Math.cos(a), l: 0, a }, R = 1.55, Y = h + 7.2; slab(G, Array.from({ length: 16 }, (_, k) => [Math.cos(k / 16 * TAU) * R, Y + Math.sin(k / 16 * TAU) * R]), 0, 0.12, wt); for (let k = 0; k < 12; k++) { const q = k / 12 * TAU; bump(G, Math.sin(q) * 1.28 - 0.07, Math.sin(q) * 1.28 + 0.07, Y + Math.cos(q) * 1.28 - 0.07, Y + Math.cos(q) * 1.28 + 0.07, 0.1, 0.17, [0.1, 0.1, 0.1]); } bump(G, -0.06, 0.06, Y, Y + 1.05, 0.1, 0.18, [0.1, 0.1, 0.1]); bump(G, 0, 0.75, Y - 0.06, Y + 0.06, 0.1, 0.18, [0.1, 0.1, 0.1]); }
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) blk(F, c + i * 2.1 - 0.3, c + i * 2.1 + 0.3, y + 0.4, y + 3.6, dd + j * 2.1 - 0.3, dd + j * 2.1 + 0.3, wt); tube(x, z, 0.9, y + 1, y + 2.4, [0.6, 0.44, 0.16], "kit", 0.4, 12, 0); blk(F, c - 2.7, c + 2.7, y + 3.6, y + 4, dd - 2.7, dd + 2.7, wt); T.spire(x, y + 4, z, 2.4, 6, F.a);
    },
    // cranes and boxes. nobody asks what's in the boxes
    "port of last resort"(b, S) {
      T.shop(b, S); const E = S.Es.filter(e => !e.blind).sort((x, y) => y.l - x.l), COL = [[0.62, 0.14, 0.09], [0.12, 0.26, 0.46], [0.8, 0.42, 0.1], [0.16, 0.36, 0.26], [0.72, 0.72, 0.7], [0.5, 0.14, 0.2]]; let cr = 0; const R = S.R;
      for (const F of E.slice(0, 2)) { for (let u = 30; u < F.l - 30 && cr < 3; u += 60) { const D0 = 7, D1 = 25, W = 8, ok = [-1, 0, 1].every(i => [D0, (D0 + D1) / 2, D1].every(d => clear(...at(F, u + i * W, d), 1))); if (!ok) continue; cr++; const c = [[1.1, 0.42, 0.08], [0.14, 0.34, 0.62]][cr % 2], H = 24; for (const i of [-1, 1]) { for (const d of [D0, D1]) { blk(F, u + i * W - 0.6, u + i * W + 0.6, 0, H, d - 0.6, d + 0.6, c); blk(F, u + i * W - 1.5, u + i * W + 1.5, 0, 1, d - 0.8, d + 0.8, [0.2, 0.2, 0.2]); } blk(F, u + i * W - 0.5, u + i * W + 0.5, 11, 12.2, D0, D1, c); beam(pt(F, u + i * W, D0, 12), pt(F, u + i * W, D1, H - 1), 0.5, c); } for (const d of [D0, D1]) blk(F, u - W, u + W, H - 1.6, H, d - 0.6, d + 0.6, c); for (const i of [-1, 1]) blk(F, u + i * 2.4 - 0.6, u + i * 2.4 + 0.6, H, H + 1.8, -12, D1 + 18, c); for (const d of [-10, 0, 12, 24, 36]) blk(F, u - 2.4, u + 2.4, H + 0.6, H + 1.2, d - 0.3, d + 0.3, c); for (const i of [-1, 1]) { beam(pt(F, u + i * 2.4, D1, H), pt(F, u + i * 1.2, D1, H + 12), 0.7, c); beam(pt(F, u + i * 1.2, D1, H + 12), pt(F, u + i * 2.4, D1 + 17, H + 1.6), 0.3, c); beam(pt(F, u + i * 1.2, D1, H + 12), pt(F, u + i * 2.4, -10, H + 1.6), 0.3, c); } blk(F, u - 2, u + 2, H - 2.4, H, 14, 17, [0.9, 0.92, 0.94]); for (const i of [-1, 1]) beam(pt(F, u + i * 2, 10, H), pt(F, u + i * 2, 10, 13), 0.08, [0.1, 0.1, 0.1]); blk(F, u - 3, u + 3, 10.4, 13, 8.8, 11.2, COL[cr], "corrugated"); }
        for (let u = 6, n = 0; u < F.l - 8 && n < 46; u += 6.6) { const d = 4.4; if (![-3, 0, 3].every(i => clear(...at(F, u + i, d), 0.9)) || R() < 0.25) continue; const k = 1 + (R() * 3 | 0); for (let i = 0; i < k; i++) { blk(F, u - 3, u + 3, i * 2.6, i * 2.6 + 2.55, d - 1.2, d + 1.2, mul(COL[R() * 6 | 0], 1.5), "corrugated"); n++; } } }
    }
  };
};
