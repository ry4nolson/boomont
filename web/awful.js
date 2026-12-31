// awful house. there's two of them right across the interstate from each other, because there always are, and each one's sign says the other one's better.
// the third one's on downleaux by calder, where the real one is. its sign knows about the other two.
// they never close. not at 3 am, not in a storm, not with the street under water. eating there works like the tacos (perks.js),
// and late at night there's a fight in the lot at the southbound one (brawl.js). nobody in here is real. the jokes are on the place and the hour, not on who works there.
// no map tool to run, `build` puts all of them on the map when the game loads. to move one, change SITES. to add one, add a line, and one in LOT.
"use strict";
const AWFUL = (() => {
  const NAME = "awful house", W = 8.5, D = 4.5, H = 3.7;      // half the front, half as deep as it is, and how tall
  // the middle of the building, and which way it looks. the east one has train tracks (trains.js) right north of it. everything else goes by u (along the front) and n (toward the street) from there
  const SITES = [[-1379, 1030, 0.12], [-1211.6, 1084, Math.PI + 0.13], [-2174, 714, Math.PI]].map(([x, y, a]) => { const N = [Math.cos(a), Math.sin(a)], U = [-N[1], N[0]], at = (u, n) => ({ x: x + U[0] * u + N[0] * n, y: y + U[1] * u + N[1] * n }); return { x, y, N, U, at, turn: Math.atan2(U[1], U[0]) }; });
  const RING = SITES[0].at(16.5, 5), DOOR = SITES[0].at(1.5, D + 1.4);      // where they fight, and where they come out
  const LOT = [[-12.5, 23.5], [-12.5, 12.5], [-8.5, 8.5]], POLE = [[-11.6, D + 7.8], [-11.6, D + 7.8], [-4, D + 17.4]], DEEP = 18.6, STALLS = [-10.8, -8, -5.2, 6.6, 9.4];      // how far the lot goes each way, how far out, where the tall sign goes, and where people park. the one on downleaux already had a drive around it, so the lot's skinny and it doesn't need a way in

  const fits = (i, u) => u - 1.4 > LOT[i][0] && u + 1.4 < LOT[i][1];

  // ---------------------------------------------------------------- the small signs. they get their own picture and it's a little one, 512 by 320, because the big picture of tall signs is full (world.js)
  const CELL = { across: [0, 0, 512, 64], never: [0, 64, 512, 64], menu: [0, 128, 256, 128], rule: [256, 128, 256, 64], hire: [256, 192, 256, 64], third: [0, 256, 512, 64] }, TALL = 320;
  function panel(g) {
    const line = (t, x, y, f, max, col) => { const F = k => `800 ${k}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, x, y); }, INK = "#17150f", YEL = "#ffc814", PAPER = "#f6f1e0";
    const card = (k, bg, edge) => { const [x, y, w, h] = CELL[k]; g.fillStyle = edge; g.fillRect(x, y, w, h); g.fillStyle = bg; g.fillRect(x + 4, y + 4, w - 8, h - 8); };
    card("across", PAPER, INK); line("the good one's across the highway", 256, 35, 52, 486, INK);
    card("third", PAPER, INK); line("there's two more. they're worse", 256, 291, 52, 486, INK);
    card("never", INK, YEL); line("we never close. we lost the key", 256, 99, 52, 486, YEL);
    card("menu", INK, YEL); line("HASH BROWNS", 128, 150, 30, 230, YEL); [["scattered", "3"], ["questioned", "4"], ["released", "6"], ["with cheese", "7"]].forEach(([a, b], i) => { g.textAlign = "left"; line(a, 16, 177 + i * 21, 26, 180, PAPER); g.textAlign = "right"; line(b, 240, 177 + i * 21, 26, 40, YEL); g.textAlign = "center"; });
    card("rule", PAPER, "#b3221c"); line("fight outside", 384, 150, 32, 236, "#b3221c"); line("tip first", 384, 176, 28, 236, INK);
    card("hire", YEL, INK); line("now hiring", 384, 214, 34, 236, INK); line("can you duck?", 384, 239, 26, 236, "#b3221c");
  }
  const sheet = () => TEX.canvas(512, TALL, g => { g.textAlign = "center"; g.textBaseline = "middle"; panel(g); });

  // ---------------------------------------------------------------- the letters. they're shapes and not a picture, so they stay sharp however close you get. 0 to 1 both ways, y is up
  const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], flip = q => q.map(([x, y]) => [1 - x, y]), T = 0.24;
  const ABC = {
    A: [[[0, 0], [0.24, 0], [0.61, 1], [0.39, 1]], flip([[0, 0], [0.24, 0], [0.61, 1], [0.39, 1]]), R(0.22, 0.2, 0.78, 0.38)],
    W: [[[0, 1], [0.21, 1], [0.38, 0], [0.19, 0]], flip([[0, 1], [0.21, 1], [0.38, 0], [0.19, 0]]), [[0.2, 0], [0.38, 0], [0.59, 0.8], [0.41, 0.8]], flip([[0.2, 0], [0.38, 0], [0.59, 0.8], [0.41, 0.8]])],
    F: [R(0, 0, T, 1), R(T, 0.8, 0.95, 1), R(T, 0.42, 0.82, 0.61)], U: [R(0, 0, T, 1), R(1 - T, 0, 1, 1), R(T, 0, 1 - T, 0.2)], L: [R(0.05, 0, 0.29, 1), R(0.29, 0, 0.98, 0.2)], H: [R(0, 0, T, 1), R(1 - T, 0, 1, 1), R(T, 0.4, 1 - T, 0.6)],
    O: [R(0, 0, T, 1), R(1 - T, 0, 1, 1), R(T, 0, 1 - T, 0.2), R(T, 0.8, 1 - T, 1)], S: [R(0, 0, 1, 0.19), R(0, 0.81, 1, 1), R(0, 0.405, 1, 0.595), R(0, 0.595, T, 0.81), R(1 - T, 0.19, 1, 0.405)], E: [R(0, 0, T, 1), R(T, 0, 0.95, 0.2), R(T, 0.8, 0.95, 1), R(T, 0.4, 0.84, 0.6)],
  };
  const YEL = [3.4, 2.1, 0.06], DIM = [1.05, 0.7, 0.03], BLK = [0.012, 0.011, 0.01], BRICK = [0.98, 0.86, 0.72], WHT = [0.95, 0.94, 0.9], STEEL = [0.62, 0.64, 0.67], RED = [0.62, 0.05, 0.03], WOOD = [0.4, 0.24, 0.13], RUST = [[0.5, 0.17, 0.1], [0.4, 0.13, 0.08], [0.57, 0.22, 0.13]];      // anything over 3 lights up at night
  // a row of yellow squares with a letter on each. to(x, y, up) turns a spot on the row into a corner, up is how far off it
  function tiles(k, word, s, to, nrm) { [...word].forEach((c, i) => { const q = (l, up, col) => k.quad(...l.map(([x, y]) => to(i * s + x, y, up)), nrm, col), g = s * 0.035; q(R(g, g, s - g, s - g), 0, YEL); for (const p of ABC[c]) q(p.map(([x, y]) => [s * (0.19 + x * 0.62), s * (0.16 + y * 0.68)]), 0.025, BLK); }); }

  // ---------------------------------------------------------------- before the map gets indexed: the buildings, the lots, and a driveway off the frontage road
  function build(map) {
    SITES.forEach((s, i) => {
      const P = l => l.flatMap(([u, n]) => { const p = s.at(u, n); return [p.x, p.y]; }), [a, b] = LOT[i];
      map.buildings.push({ p: P([[-W, D], [W, D], [W, -D], [-W, -D]]), h: H, t: 1, lm: NAME });
      map.areas.push({ k: "pad", own: 1, p: P([[a, D], [b, D], [b, DEEP], [a, DEEP]]) }, { k: "clear", own: 1, p: P([[a - 2, -D - 2], [b + 2, -D - 2], [b + 2, DEEP + 2], [a - 2, DEEP + 2]]) }); if (b > W + 5) map.areas.push({ k: "pad", own: 1, p: P([[W, -D], [b, -D], [b, D], [W, D]]) });
      if (i > 1) return;
      // straight out the front till it hits the frontage road. roads only connect where they share a corner, so the road gets one there
      const o = s.at(1, 0); let hit = null; for (const r of map.roads) { if (r.c !== 3) continue; for (let j = 0; j + 3 < r.p.length; j += 2) { const [ax, ay, bx, by] = r.p.slice(j, j + 4), dx = bx - ax, dy = by - ay, k = s.N[0] * dy - s.N[1] * dx; if (Math.abs(k) < 1e-6) continue; const t = ((ax - o.x) * dy - (ay - o.y) * dx) / k, v = ((ax - o.x) * s.N[1] - (ay - o.y) * s.N[0]) / k; if (t > 0 && t < 45 && v > 0.02 && v < 0.98 && (!hit || t < hit.t)) hit = { r, j, t }; } }
      if (hit) { const q = s.at(1, hit.t), x = Math.round(q.x * 10) / 10, y = Math.round(q.y * 10) / 10, e = s.at(1, D + 8.5); hit.r.p.splice(hit.j + 2, 0, x, y); map.roads.push({ c: 7, w: 6, k: 14408406, x: "place", p: [x, y, Math.round(e.x * 10) / 10, Math.round(e.y * 10) / 10] }); }
    });
  }
  const mine = c => SITES.map((s, i) => [s, i]).filter(([s]) => c.i === Math.floor(s.x / 250) && c.j === Math.floor(s.y / 250));
  // once a block: the lights and who's parked. the lights never go off, that's the point of the place
  function place(c) {
    for (const [s, i] of mine(c)) {
      c.props = c.props.filter(q => q.k !== "ac" || Math.hypot(q.x - s.x, q.y - s.y) > 11);      // breakfast's up there
      const lamp = (u, n, z, wall, rgb) => c.lamps.push({ ...s.at(u, n), z, wall, lot: 1, rgb }), WARM = [2.3, 1.8, 0.9]; lamp(-4.2, -0.6, 2.7, 8, WARM); lamp(4.2, -0.6, 2.7, 8, WARM); lamp(-5, D + 2.2, 3.1, 12, WARM); lamp(5, D + 2.2, 3.1, 12, WARM); lamp(0, D + 12, 6, 15, [1.8, 1.5, 0.8]);
      c.lotSpots = (c.lotSpots || []).filter(q => Math.hypot(q.x - s.x, q.y - s.y) > 27); STALLS.forEach((u, j) => { if (fits(i, u) && (j + i) % 5 !== 2) c.lotSpots.push({ ...s.at(u, D + 4.3), a: Math.atan2(-s.N[0], s.N[1]) }); });
    }
  }
  const bare = q => SITES.some(s => Math.hypot(q.x - s.x, q.y - s.y) < 24);

  // ---------------------------------------------------------------- what it looks like. landmarks.js asks for this by the name on the building
  function shapes(T_) {
    const { loose, bump, deck, band, bucket, box } = T_;
    return { [NAME](b, S) {
      const i = SITES.findIndex(q => Math.hypot(b.cx - q.x, b.cy - q.y) < 5), s = SITES[i], { at, U, N } = s, kit = bucket("kit"), { P, blob, limb } = CROWBAR.shaper(kit, at, U, N), F = S.Es.find(e => e.nx * N[0] + e.ny * N[1] > 0.9), l = F.l, near = [N[0], 0, N[1]], UP = [0, 1, 0], disc = (u, n, y, r, col, K = 16) => { for (let k = 0; k < K; k++) { const p = t => P(u + Math.cos(t / K * TAU) * r, y, n + Math.sin(t / K * TAU) * r); kit.tri(P(u, y, n), p(k), p(k + 1), UP, col); } };
      const B = (u, n, h, w, t, d, col, a = 0, m = "kit") => { const q = at(u, n); box(q.x, h, q.y, w, t, d, s.turn + a, m, col); };      // a box: middle, middle, bottom, wide, tall, deep
      // a small sign. r is which way it reads, in u and n, and it faces a quarter turn from that
      const sign = (k, u, n, h0, w, r = [-1, 0], back = 0) => { const [x, y, cw, ch] = CELL[k], e = 0.8, u0 = (x + e) / 512, u1 = (x + cw - e) / 512, v0 = 1 - (y + ch - e) / TALL, v1 = 1 - (y + e) / TALL, h = w * ch / cw, [fu, fn] = [r[1], -r[0]], V = (j, t, a, c) => { const o = -(t - h0) * back, q = at(u + r[0] * j * w / 2 + fu * o, n + r[1] * j * w / 2 + fn * o); return [q.x, t, q.y, a, c]; }; bucket("awful").quad(V(-1, h0, u0, v0), V(1, h0, u1, v0), V(1, h0 + h, u1, v1), V(-1, h0 + h, u0, v1), [U[0] * fu + N[0] * fn, back, U[1] * fu + N[1] * fn], [1.02, 1.02, 1.02]); };
      b.ownSign = 1; b.signY = H; S.wall = "brick"; S.wc = BRICK; S.pm = "brick"; F.res.push([0, l]);

      // three brick walls, and a front that's nearly all glass. it's open so you can see in, there's a real room in there
      for (const E of S.Es) if (E !== F) bump(E, 0, E.l, 0, H, -0.25, 0, BRICK, "brick"); bump(F, 0, l, 0, 0.8, -0.2, 0, BRICK, "brick"); bump(F, 0, l, 2.75, H, -0.3, 0, WHT); for (let k = 0; k <= 8; k++) if (k !== 4) bump(F, l * k / 8 - 0.07, l * k / 8 + 0.07, 0.8, 2.75, -0.14, 0.02, STEEL); bump(F, 0, l, 0.78, 0.86, -0.24, 0.06, STEEL);
      deck(b, b.p, H, 0.35, "kit", DIM, BLK, S.R, { units: 1 }); band(b.p, 2.85, 2.95, 0.36, BLK); band(b.p, 2.95, 3.95, 0.32, YEL); band(b.p, 3.95, 4.05, 0.36, BLK);
      // the door, and a mat that's seen things
      B(0, D + 0.02, 0, 1.2, 2.75, 0.1, STEEL); B(0, D + 0.06, 0.12, 1, 2.45, 0.08, [0.09, 0.12, 0.14]); B(0.4, D + 0.14, 0.95, 0.06, 0.5, 0.06, WHT); B(0, D + 0.8, 0.07, 1.6, 0.025, 1, [0.1, 0.08, 0.06]);
      // inside. brown and cream floor, the counter, red stools, booths by the glass, and the grill along the back
      { const n = 16, m = 8, w = (2 * W - 0.5) / n, d = (2 * D - 0.5) / m; for (let a = 0; a < n; a++) for (let c = 0; c < m; c++) { const u = -W + 0.25 + a * w, v = -D + 0.25 + c * d; kit.quad(P(u, 0.09, v), P(u + w, 0.09, v), P(u + w, 0.09, v + d), P(u, 0.09, v + d), UP, (a + c) % 2 ? [0.3, 0.17, 0.1] : [0.86, 0.8, 0.66]); } }
      { const f = [-1, 1].map(e => e * (W - 0.27)), z = -D + 0.27; kit.quad(P(f[0], 0.1, z), P(f[1], 0.1, z), P(f[1], H, z), P(f[0], H, z), near, [0.9, 0.84, 0.7]); for (const e of f) kit.quad(P(e, 0.1, -D + 0.2), P(e, 0.1, D - 0.2), P(e, H, D - 0.2), P(e, H, -D + 0.2), [-Math.sign(e) * U[0], 0, -Math.sign(e) * U[1]], [0.86, 0.78, 0.62]); kit.quad(P(f[0], 2.95, z), P(f[1], 2.95, z), P(f[1], 2.95, D - 0.2), P(f[0], 2.95, D - 0.2), [0, -1, 0], [0.92, 0.9, 0.84]); }
      B(0, -1.3, 0.09, 12.6, 0.95, 0.55, WOOD); B(0, -1.25, 1.04, 12.9, 0.07, 0.8, [0.88, 0.72, 0.36]); for (let k = 0; k < 9; k++) { const u = -5.6 + k * 1.4; limb([u, 0.09, -0.4], [u, 0.66, -0.4], 0.05, 0.05, STEEL, 6); limb([u, 0.66, -0.4], [u, 0.78, -0.4], 0.21, 0.21, RED, 10); disc(u, -0.4, 0.78, 0.21, RED, 10); if (k % 2) { limb([u, 1.12, -1.2], [u, 1.21, -1.2], 0.05, 0.055, WHT, 7); } else B(u, -1.15, 1.115, 0.3, 0.025, 0.24, WHT); }
      B(0, -D + 0.75, 0.09, 12, 0.9, 0.85, STEEL); B(-2, -D + 0.78, 0.99, 4.2, 0.05, 0.75, [0.08, 0.08, 0.085]); B(-2, -D + 0.75, 2.25, 4.6, 0.7, 0.95, [0.7, 0.72, 0.74]); for (const u of [1.6, 2.3, 5]) { B(u, -D + 0.7, 1, 0.5, 0.62, 0.45, [0.14, 0.13, 0.13]); limb([u, 1.05, -D + 1.02], [u, 1.25, -D + 1.02], 0.09, 0.07, [0.16, 0.07, 0.03], 8); } for (let k = 0; k < 7; k++) blob(-3.6 + k * 0.5, 1.05, -D + 0.75 + (k % 3 - 1) * 0.18, 0.14, 0.02, 0.12, k % 3 ? [0.75, 0.5, 0.14] : [0.95, 0.9, 0.75], 8, 4);
      sign("menu", 3.4, -D + 0.3, 1.75, 2.1); sign("menu", -6.2, -D + 0.3, 1.45, 2.4);
      for (const e of [1, -1]) for (const k of [0, 1]) { const u = e * (2.7 + k * 2.6), v = 2.45; B(u, v, 0.72, 0.75, 0.06, 1.5, [0.88, 0.72, 0.36]); limb([u, 0.09, v], [u, 0.72, v], 0.05, 0.05, STEEL, 6); for (const j of [-0.85, 0.85]) { B(u + j, v, 0.09, 0.5, 0.4, 1.5, WOOD); B(u + j, v, 0.47, 0.5, 0.12, 1.5, RED); B(u + j * 1.24, v, 0.47, 0.1, 0.72, 1.5, RED); } }
      for (let k = 0; k < 7; k++) { const u = -6 + k * 2; limb([u, 2.95, -0.9], [u, 2.5, -0.9], 0.012, 0.012, BLK, 4); blob(u, 2.4, -0.9, 0.17, 0.17, 0.17, [5, 3.9, 2], 12, 8); }

      B(0, 0, H + 0.01, W * 2 - 0.7, 0.02, D * 2 - 0.7, [0.5, 0.49, 0.47]);      // there's grass in the photo here, and a roof picks up what's in the photo
      // on the roof: the name, for anybody looking straight down, and breakfast
      { const q = 1.5, e = Math.sign(N[0]); for (const [w, m] of [["AWFUL", -0.85], ["HOUSE", 0.85]]) { const u = 4.1 + e * m; B(u, 0, H + 0.1, 1.68, 0.4, 7.7, BLK); tiles(kit, w, q, (x, y, up) => P(u - e * (y - q / 2), H + 0.52 + up, e * (x - 3.75)), UP); } }      // it reads right with north up
      { const u = -4.3, n = -0.1, r = 3.1, y = H + 0.62, c0 = [0.84, 0.5, 0.17], c1 = [0.62, 0.32, 0.09], syr = [0.2, 0.065, 0.015], K = 32; for (const e of [-1.6, 1.6]) B(u + e, n, H, 0.2, 0.7, 3, STEEL);
        limb([u, y - 0.1, n], [u, y, n], r + 0.55, r + 0.75, WHT, K); limb([u, y, n], [u, y + 0.3, n], r, r, c1, K); disc(u, n, y, r + 0.75, WHT, K); disc(u, n, y + 0.3, r, c1, K);      // the plate, and the waffle
        for (let k = -4; k <= 4; k++) { const v = k * 0.68, w = Math.sqrt(r * r - v * v) * 2 - 0.1; B(u + v, n, y + 0.28, 0.24, 0.24, w, c0); B(u, n + v, y + 0.28, w, 0.24, 0.24, c0); }
        for (let k = 0; k < K; k++) { const a = k / K * Math.PI * 2, e = (k + 1) / K * Math.PI * 2; limb([u + Math.cos(a) * r, y + 0.34, n + Math.sin(a) * r], [u + Math.cos(e) * r, y + 0.34, n + Math.sin(e) * r], 0.2, 0.2, c0, 6); }
        for (const [a, e, w] of [[0, 0, 1.15], [0.9, 0.5, 0.75], [-0.8, 0.75, 0.6], [-0.5, -0.95, 0.65], [1.7, 0.9, 0.42], [-1.5, 1.35, 0.36]]) blob(u + a, y + 0.46, n + e, w, 0.14, w * 0.94, syr, 16, 6);
        limb([u + 1.7, y + 0.5, n + 1.5], [u + 2.3, y + 0.5, n + 2.45], 0.3, 0.26, syr, 8); blob(u + 2.35, y + 0.42, n + 2.5, 0.34, 0.3, 0.34, syr, 10, 7); limb([u + 2.38, y + 0.4, n + 2.6], [u + 2.4, y - 0.1, n + 2.75], 0.22, 0.14, syr, 8); blob(u + 2.42, y + 0.02, n + 2.8, 0.4, 0.05, 0.3, syr, 10, 5);
        B(u - 0.05, n + 0.05, y + 0.56, 1.05, 0.34, 1.05, [1, 0.86, 0.36], 0.5); }

      // what's hanging on the outside
      sign("never", 4.4, D + 0.05, 0.12, 5); sign("rule", -4.4, D + 0.05, 0.1, 2.4); for (const e of [1, -1]) for (const [w, n] of [["AWFUL", -4.55], ["HOUSE", 0.3]]) tiles(kit, w, 0.85, (x, y, up) => P(e * (W + 0.35 + up), 3 + y, e * (n + x)), [U[0] * e, 0, U[1] * e]);
      for (const [w, u] of [["AWFUL", 3.5], ["HOUSE", -3.5]]) { B(u, D + 0.24, 3.98, 6.4, 1.34, 0.28, BLK); tiles(kit, w, 1.25, (x, y, up) => P(u + 3.125 - x, 4.03 + y, D + 0.4 + up), near); }

      // the tall one, by the road. you can read it off the interstate
      // it's turned to face up and down the road, so you see it coming
      { const [u, n] = POLE[i], q = at(u, n), z = 2.3, y = 10.6; loose("bigsign", q.x, q.y, s.turn, 0.3, 5.9, y + z * 2, () => {
        for (const e of [-2.6, 2.6]) B(u, n + e, 0, 0.42, y, 0.42, BLK); for (const [w, r] of [["AWFUL", 1], ["HOUSE", 0]]) { const o = y + r * (z + 0.12); B(u, n, o - 0.06, 0.44, z + 0.18, z * 5 + 0.24, BLK); for (const e of [1, -1]) tiles(kit, w, z, (x, t, up) => P(u + e * (0.25 + up), o + t, n + e * (x - z * 2.5)), [U[0] * e, 0, U[1] * e]); }
        B(u, n, y - 1.36, 0.3, 1.14, 8.6, BLK); for (const e of [1, -1]) sign(i > 1 ? "third" : "across", u + e * 0.24, n, y - 1.32, 8.4, [0, e]);
      }, { keep: 0.55, hard: 7, legs: [[0, -2.6, 0.21, 0.21], [0, 2.6, 0.21, 0.21]] }); }
      // the red wood fence down the south side of the one on downleaux. there's one there for real. comes apart a piece at a time, and one's already leaning on its own
      if (i === 2) for (let k = 0; k < 16; k++) { const u = -21.6, n = 20.5 - k * 3, q = at(u, n), lean = k === 9 ? 0.28 : 0; loose("fence", q.x, q.y, s.turn, 0.08, 1.5, 1.85, () => {
        for (const y of [0.35, 1.45]) B(u + y * lean, n, y, 0.07, 0.1, 3, RUST[1]); B(u, n - 1.5, 0, 0.12, 1.95, 0.12, RUST[1]);
        for (let j = 0; j < 14; j++) { if ((k * 14 + j) * 7 % 61 === 5) continue; const v = n - 1.39 + j * 0.214, h = 1.78 + ((k * 5 + j * 3) % 7) * 0.012, c = RUST[(k * 3 + j * 5) % 3]; for (let m = 0; m < (lean ? 3 : 1); m++) { const e = lean ? h / 3 : h; B(u + 0.07 + (m + 0.5) * e * lean, v, 0.04 + m * e, 0.03, e, 0.2, c); } }
      }, { keep: 0.9, hard: 1, col: RUST[0] }); }
      // by the door
      { const u = 2.6, n = D + 1.5, q = at(u, n); loose("aframe", q.x, q.y, s.turn, 0.75, 0.3, 0.75, () => { B(u, n - 0.16, 0.02, 1.5, 0.72, 0.04, BLK); sign("hire", u, n + 0.1, 0.22, 1.4, [-1, 0], 0.3); for (const e of [-0.72, 0.72]) limb([u + e, 0, n + 0.18], [u + e, 0.72, n - 0.12], 0.025, 0.025, WOOD, 5); }, { keep: 0.95, hard: 0.5, col: YEL.map(v => v / 4) }); }
      for (const [k, u, n, col] of [["bin", -2.2, D + 0.7, [0.25, 0.16, 0.1]], ["news", 7.6, D + 0.6, [0.16, 0.28, 0.55]]]) { const q = at(u, n); loose(k, q.x, q.y, s.turn, 0.28, 0.28, 1, () => { B(u, n, 0, 0.55, 0.95, 0.55, col); B(u, n, 0.95, 0.6, 0.08, 0.6, BLK); }, { keep: 0.9, hard: 0.7, col }); }
      for (const v of STALLS.filter(v => fits(i, v))) { const q = at(v, D + 1.5); loose("wheelstop", q.x, q.y, s.turn, 0.85, 0.09, 0.14, () => B(v, D + 1.5, 0.05, 1.7, 0.13, 0.18, [0.7, 0.69, 0.65]), { keep: 0.98, hard: 0.6 }); for (const e of [-1.4, 1.4]) kit.quad(P(v + e - 0.05, 0.075, D + 1.6), P(v + e + 0.05, 0.075, D + 1.6), P(v + e + 0.05, 0.075, D + 6.8), P(v + e - 0.05, 0.075, D + 6.8), UP, [0.86, 0.84, 0.76]); }
    } };
  }
  // ---------------------------------------------------------------- who's in there, all night
  const ATE = ["scattered, smothered and questioned. you could run through a wall.", "you ordered the waffle. you got the waffle. nobody spoke.", "the plate slid eleven feet and stopped right in front of you. you feel fast.", "eggs. no idea how you asked for them. hits don't hurt as much."];
  const LATE = ["it's this late and you're here. everybody in there gets it.", "somebody's asleep in booth two. he paid. you feel fast."], WET = ["there's water in the parking lot. they asked if you want it smothered.", "the whole street's flooded. your eggs took four minutes."];
  let crew = [], t = 0;
  function eat(p, now) { p.said = (env.flood || 0) > 0.05 ? WET : env.hour < 5 && Math.random() < 0.6 ? LATE : ATE; return PERKS.eat(p, now); }
  const FOOD = { kind: "food", n: NAME, z: 0, go: eat, what: "the hash browns" };
  function clear() { for (const p of crew) { const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); } crew = []; }
  // back and forth behind the counter. npc.js calls this for anybody with `fry` on them
  function work(p, dt, turn) {
    const f = p.fry; if ((f.t -= dt) < 0) { f.t = rand(3, 9); f.u = rand(f.u0, f.u1); f.face = Math.random() < 0.5 ? 1 : -1; }
    const q = f.s.at(f.u, f.n), dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d > 0.08) { const v = Math.min(1.3, d / dt); p.x += dx / d * v * dt; p.y += dy / d * v * dt; p.phase += dt * v * 4.6; p.amp = 0.5; turn(p, dx / d, dy / d, Math.min(1, dt * 8)); } else { p.amp = 0; turn(p, f.s.N[0] * f.face, f.s.N[1] * f.face, Math.min(1, dt * 6)); }
  }
  hooks.ready.push(() => { for (const s of SITES) GAME.places.push({ ...FOOD, ...s.at(1, D + 8), r: 6.5 }); });
  hooks.step.push(dt => {
    if ((t -= dt) > 0) return; t = 0.6; const s = SITES.find(q => Math.hypot(q.x - camX, q.y - camY) < 110); if (!s || DEMO.on || STRESS.on) return clear(); if (crew.length && crew[0].fry.s === s && crew.every(p => people.includes(p))) return; clear();
    for (const o of [{ who: "polo", shirt: "#23252b", pants: "#2a2a2e", u0: -4, u1: -0.5, n: -2.5 }, { who: "polo", shirt: "#d9a514", pants: "#2a2a2e", u0: 0.6, u1: 5, n: -2.3 }]) { const q = s.at((o.u0 + o.u1) / 2, o.n), p = makePerson(q.x, q.y, { who: o.who, job: "stand", shirt: o.shirt, pants: o.pants }); p.fry = { ...o, s, u: (o.u0 + o.u1) / 2, t: 1, face: 1 }; people.push(p); crew.push(p); }
  });
  return { NAME, FOOD, SITES, RING, DOOR, build, place, bare, shapes, sheet, work, get crew() { return crew; } };
})();
