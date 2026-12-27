// the movie theaters. Bollywood Theatres is the one by the mall, Twinkletoe Flix is the big one you see from i-10. bollywood came out of a facebook comment, twinkletoe flix is ours.
// stop out front and you see a movie: two hours go by and you feel fine. every movie's made up. SHOWS is the list, check that a new one isn't real.
// bollywood's joke is one letter. they put up a B, and the H is still sitting by the front door. that's all it is, so leave it at that.
// no map tool to run, `build` puts it all on the map when the game loads. bollywood's building was already there, twinkletoe's spot is ours: the real one's by i-10 too, there just wasn't any of that road here.
"use strict";
const FLICKS = (() => {
  const BOLLY = "Bollywood Theatres", TWINKLE = "Twinkletoe Flix", OPEN = 10, CLOSE = 1, PRICE = 12;
  // a spot goes by u (to your left when you're looking at the front) and n (out toward you)
  const frame = (x, y, N) => { const U_ = [-N[1], N[0]]; return { x, y, N, U_, ALONG: Math.atan2(U_[1], U_[0]), at: (u, n) => ({ x: x + U_[0] * u + N[0] * n, y: y + U_[1] * u + N[1] * n }) }; };
  const B_ = frame(-1553.3, -1396.65, [0.0174, 0.99985]), K_ = frame(-1432, 1569, [1, 0]), WAY = 55, FIRE = 14;      // twinkletoe's driveway and the lane out front, how far out from the doors

  // what's playing, and what you thought of it
  const SHOWS = [
    ["pothole 2: it's deeper", "it's one guy and a tire. you cried."], ["grandma's got a bass boat", "she catches one. that's the movie. four stars."], ["it's the humidity", "nobody in it moves for two hours. very real."], ["the hoa strikes twice", "they fined the monster."],
    ["left lane, forty five", "scariest thing you've ever seen."], ["hurricane party 3: still no power", "it's all in the dark. you think that's on purpose."], ["the last good parking spot", "he circles for two hours. he doesn't get it."], ["one big mosquito", "it's based on your backyard."],
    ["my truck, my rules", "the truck was better than the guy."], ["who brought this casserole", "nobody ever finds out."], ["forty five minutes of previews", "there wasn't a movie. you stayed anyway."], ["sequel to something 6", "you didn't see the first five. neither did they."],
  ];

  // ---------------------------------------------------------------- everything with words on it. one picture, 1024 by 512
  const CELL = { bolly: [0, 0, 1024, 112], twinkle: [0, 112, 1024, 112], now0: [0, 224, 512, 160], now1: [512, 224, 512, 160], freeh: [0, 384, 256, 128], floor: [256, 384, 256, 128], screens: [512, 384, 256, 128], seats: [768, 384, 256, 128] };
  const sheet = () => TEX.canvas(1024, 512, g => {
    g.textAlign = "center"; g.textBaseline = "middle"; const F = k => `800 ${k}px "Barlow Condensed", "Arial Narrow", sans-serif`, RED = "#c2231b", INK = "#16181a", CR = "#f6f0dd", GR = "#1d7a46";
    const line = (t, x, y, f, max, col) => { g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, x, y); }, card = (k, bg) => { const [x, y, w, h] = CELL[k]; g.fillStyle = bg; g.fillRect(x, y, w, h); return [x + w / 2, y + h / 2]; };
    // the first letter's off some other sign
    card("bolly", "#e2b13f"); g.textAlign = "left"; g.font = F(104); { const rest = "OLLYWOOD THEATRES", w = g.measureText(rest).width, k = Math.min(1, 890 / w), x = 512 - (w * k + 74) / 2; g.font = F(104 * k); g.fillStyle = RED; g.fillText(rest, x + 74, 62); g.save(); g.translate(x + 34, 58); g.rotate(-0.09); g.textAlign = "center"; g.font = "900 112px Georgia, serif"; g.fillStyle = "#14407e"; g.fillText("B", 0, 4); g.restore(); } g.textAlign = "center";
    card("twinkle", "#d8432a"); for (const [o, c] of [[4, "#5a130a"], [0, CR]]) line("TWINKLETOE FLIX", 512 + o, 173 + o, 108, 970, c);
    for (const e of [0, 1]) { const [x, y] = card("now" + e, CR); g.fillStyle = e ? GR : RED; g.fillRect(x - 256, y - 80, 512, 30); line("now showing", x, y - 64, 28, 300, CR); for (let i = 0; i < 4; i++) line(SHOWS[e * 6 + i][0], x, y - 32 + i * 29, 30, 490, INK); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(x - 254, y - 78, 508, 156); }
    { const [x, y] = card("freeh", CR); line("FREE H", x, y - 20, 70, 230, RED); line("you haul it", x, y + 36, 42, 230, INK); } { const [x, y] = card("floor", INK); line("12 screens", x, y - 24, 54, 230, "#ffd23f"); line("one sticky floor", x, y + 28, 42, 236, CR); }
    { const [x, y] = card("screens", INK); line("15 screens", x, y - 24, 56, 230, "#ffd23f"); line("14 of them work", x, y + 28, 42, 236, CR); } { const [x, y] = card("seats", GR); line("every seat reclines", x, y - 22, 44, 236, CR); line("some on purpose", x, y + 28, 42, 236, "#ffd23f"); }
  });

  // ---------------------------------------------------------------- before the map gets indexed
  const r1 = v => Math.round(v * 10) / 10, D = 30;
  // the curve twinkletoe's front follows. e is -1 to 1 across it, out is how far off the wall
  const rim = (e, out = 0) => { const a = e * 0.76, r = 25.5; return [Math.sin(a) * (r + out), Math.cos(a) * (r + out) - 18.4]; };
  const PLAN = [[-57, 0], ...Array.from({ length: 9 }, (_, i) => rim(i / 4 - 1)), [57, 0], [57, -D], [40, -D], [40, -D - 8], [20, -D - 8], [20, -D - 14], [-20, -D - 14], [-20, -D - 8], [-40, -D - 8], [-40, -D], [-57, -D]];
  // roads only connect where they share a corner, so this puts one in whatever street's closest to `y` on the line x = X, or the other way around with `flat`
  function tap(map, X, y, flat = 0) { let hit = null; for (const r of map.roads) for (let j = 0; j + 3 < r.p.length; j += 2) { const a = r.p[j + flat], b = r.p[j + 2 + flat]; if ((a - X) * (b - X) >= 0) continue; const t = (X - a) / (b - a), v = lerp(r.p[j + 1 - flat], r.p[j + 3 - flat], t), d = Math.abs(v - y); if (d < 25 && (!hit || d < hit.d)) hit = { r, j, v: r1(v), d }; } if (hit) hit.r.p.splice(hit.j + 2, 0, ...flat ? [hit.v, X] : [X, hit.v]); return hit && hit.v; }
  function build(map) {
    const b = map.buildings.find(q => q.n === "Hollywood Theaters"); if (b) Object.assign(b, { lm: BOLLY, t: 1 });
    const K = l => l.flatMap(([u, n]) => { const p = K_.at(u, n); return [r1(p.x), r1(p.y)]; }), R = (a, z, c, d) => K([[a, c], [z, c], [z, d], [a, d]]), way = (...l) => map.roads.push({ c: 7, w: 7, k: 14408406, x: "place", p: K(l) });
    map.buildings.push({ p: K(PLAN), h: 9.4, t: 1, lm: TWINKLE });
    map.areas.push({ k: "pad", own: 1, p: R(-58, 58, 0, 21) }, { k: "pad", own: 1, p: R(-58, 58, 21, 92) }, { k: "clear", own: 1, p: R(-62, 62, -D - 18, 96) });
    const y = tap(map, K_.x + WAY, 1398); if (y !== null) { map.roads.push({ c: 7, w: 7, k: 14408406, x: "place", p: [K_.x + WAY, y, K_.x + WAY, 1450, K_.x + WAY, K_.y - 53] }); way([-53, WAY], [0, WAY], [53, WAY]); way([-53, WAY], [-53, FIRE], [0, FIRE], [53, FIRE], [53, WAY]); }
  }
  const mine = (c, F) => c.i === Math.floor(F.x / 250) && c.j === Math.floor(F.y / 250), PYLON = [32, 146];
  // twinkletoe's parking. each row is how far out it starts and which way the cars point. nobody parks on the way in
  const ROWS = [[21.2, 1], [33, 1], [38, -1], [65, 1], [70, -1], [82, 1]], STALL = 2.9, HALF = 16, bare = s => { const u = s.y - K_.y, n = s.x - K_.x; return Math.abs(u) < 62 && n > -50 && n < 96; };
  function place(c) {
    const L = c.strings = c.strings || []; let i = L.length;
    if (mine(c, B_)) { for (let k = 0; k < 6; k++) c.lamps.push({ ...B_.at(-17 + k * 6.8, 3), z: 3.4, wall: 9, lot: 1, rgb: [2, 1.5, 0.8] }); c.lamps.push({ ...B_.at(3, 3), z: 8, wall: 15, lot: 1, rgb: [1.6, 0.9, 0.4] }); for (let k = 0; k < 28; k++) L.push({ ...B_.at(-19.6 + k * 1.45, 5.35), z: 3.72, size: 0.1, c: [1, 0.7, 0.3], spill: k % 7 === 3 ? 4 : 0, i: i++ }); }
    for (const k of ["autoSpots", "lotSpots"]) if (c[k]) c[k] = c[k].filter(s => !bare(s));
    if (mine(c, K_)) { c.autoSpots = c.autoSpots || []; ROWS.forEach(([n, d], r) => { for (let j = 0; j < HALF * 2; j++) if ((j * 7 + r * 5) % 11 < 4 - (r >> 1)) c.autoSpots.push({ ...K_.at((j - HALF + 0.5) * STALL, n + 2.5), a: Math.PI / 2 * d }); });
      for (const u of [-32, 0, 32]) for (const n of [38, 70]) c.lamps.push({ ...K_.at(u, n), z: 8.2, wall: 20, lot: 1, rgb: [1.7, 1.5, 1.1] });
      for (let k = 0; k < 5; k++) c.lamps.push({ ...K_.at(-14 + k * 7, 9.4), z: 3.4, wall: 9, lot: 1, rgb: [2, 1.5, 0.8] }); for (const u of [-40, 40]) c.lamps.push({ ...K_.at(u, 3), z: 6, wall: 16, lot: 1, rgb: [1.2, 0.9, 0.6] }); c.lamps.push({ ...K_.at(0, 11), z: 9, wall: 16, lot: 1, rgb: [1.7, 0.7, 0.4] }); for (let k = 0; k < 26; k++) { const [u, n] = rim(k / 25 * 2 - 1, 3.7); L.push({ ...K_.at(u, n), z: 4.05, size: 0.11, c: [1, 0.7, 0.3], spill: k % 6 === 3 ? 4 : 0, i: i++ }); } }
  }

  // ---------------------------------------------------------------- what they look like
  const UP = [0, 1, 0], WHT = [0.94, 0.93, 0.88], BK = [0.05, 0.05, 0.06], ST = [0.55, 0.57, 0.6], BRK = [0.46, 0.11, 0.08], GLOW = [3.6, 2.5, 0.9];
  function tools(F, bucket, box) {
    const kit = bucket("kit"), { P, blob, limb } = CROWBAR.shaper(kit, F.at, F.U_, F.N), B = (u, n, h, w, t, d, col, a = 0, mat = "kit") => { const q = F.at(u, n); box(q.x, h, q.y, w, t, d, F.ALONG + a, mat, col); };
    // a sign facing out. turn has it facing along the front, one way or the other. slice is which part of it, for bending one around a curve
    const sign = (k, u, n, h0, w, { side = 1, turn = 0 } = {}) => { const [x, y, cw, ch] = CELL[k], e = 0.8, u0 = (x + e) / 1024, u1 = (x + cw - e) / 1024, v0 = 1 - (y + ch - e) / 512, v1 = 1 - (y + e) / 512, h = w * ch / cw, V = (i, z, a, b) => { const q = turn ? F.at(u, n + i * turn * w / 2) : F.at(u - i * side * w / 2, n); return [q.x, z, q.y, a, b]; }; bucket("flicks").quad(V(-1, h0, u0, v0), V(1, h0, u1, v0), V(1, h0 + h, u1, v1), V(-1, h0 + h, u0, v1), turn ? [F.U_[0] * turn, 0, F.U_[1] * turn] : [F.N[0] * side, 0, F.N[1] * side], [1.02, 1.02, 1.02]); };
    // a flat shape lying down, for looking at from above
    const disc = (u, n, y, r, col, K = 24) => { for (let k = 0; k < K; k++) { const p = t => P(u + Math.cos(t / K * TAU) * r, y, n + Math.sin(t / K * TAU) * r); kit.tri(P(u, y, n), p(k + 1), p(k), UP, col); } };
    // a flat shape standing up with some thickness. pts go around it, in u and height
    const slab = (pts, n0, n1, col, edge = col.map(v => v * 0.6)) => { const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; for (const [n, s] of [[n1, 1], [n0, -1]]) kit.tri(P(c[0], c[1], n), P(p[0], p[1], n), P(q[0], q[1], n), [F.N[0] * s, 0, F.N[1] * s], col); const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, m = [(p[0] + q[0]) / 2 - c[0], (p[1] + q[1]) / 2 - c[1]]; let a = (q[1] - p[1]) / l, b = -(q[0] - p[0]) / l; if (a * m[0] + b * m[1] < 0) { a = -a; b = -b; } kit.quad(P(p[0], p[1], n0), P(q[0], q[1], n0), P(q[0], q[1], n1), P(p[0], p[1], n1), [F.U_[0] * a, b, F.U_[1] * a], edge); }); };
    const star = (u, y, r) => Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU + Math.PI / 2, k = i % 2 ? r * 0.42 : r; return [u + Math.cos(a) * k, y + Math.sin(a) * k]; });
    return { kit, P, blob, limb, B, sign, disc, slab, star };
  }
  function shapes({ walls, deck, bump, backs, shopfront, band, bucket, box, K: G3 }) {
    return {
      // yellow stucco, a deep walk on red posts, and the big flame colored fin. that much is off the real one
      [BOLLY](b, S) {
        const { kit, P, blob, limb, B, sign, disc, slab, star } = tools(B_, bucket, box), h = b.h, Y = [1.22, 0.9, 0.4], TN = [0.74, 0.64, 0.5], F = S.Es.filter(e => e.l > 30).sort((p, q) => q.nx * B_.N[0] + q.ny * B_.N[1] - p.nx * B_.N[0] - p.ny * B_.N[1])[0], G = S.Es.find(e => e !== F && e.l > 15 && e.nx < -0.5 && e.ny > 0.4);
        b.ownSign = 1; b.sells = 1; b.signY = h; S.wall = "stucco"; S.wc = Y; S.pm = "kit"; walls(b.p, 0, h, "stucco", Y, 3.2, 3, false); deck(b, b.p, h, 0.8, "stucco", Y, BRK, S.R, { units: 4 }); band(b.p, h - 1.1, h - 0.85, 0.14, BRK); for (const E of S.Es) if (E !== F && E !== G && E.l > 5) backs(b, S, E, 4, { pier: Y });
        const l = F.l; shopfront(b, F, 12, l - 1, 3.3, 7, { pier: Y, bay: 3.6, doors: 5 }); if (G) shopfront(b, G, 1, G.l - 1, 3.3, 7, { pier: Y, bay: 3.6 });
        // the roof over the walk, wrapped around the corner
        B(0, 2.7, 3.8, l + 0.6, 1.15, 5.4, TN); B(0, 2.75, 4.95, l + 0.8, 0.12, 5.6, BRK); B(0, 2.7, 0, l, 0.1, 5.4, [0.72, 0.7, 0.66], 0, "concrete"); for (let i = 0; i < 7; i++) { B(-l / 2 + 0.6 + i * (l - 1.2) / 6, 4.9, 0.1, 0.75, 3.7, 0.75, BRK); }
        if (G) { bump(G, -2, G.l, 3.8, 4.95, 0, 3, TN); B(l / 2 + 2.6, 3.2, 3.81, 5.6, 1.12, 4.4, TN, 0.45); }
        // windows up top, the name, and the taller piece on the right with the fin on it
        for (let i = 0; i < 6; i++) { const u = 16.6 - i * 4.6; B(u, 0.02, 5.7, 3.9, 1.7, 0.12, [0.1, 0.17, 0.22]); for (const e of [-1.95, -0.65, 0.65, 1.95]) B(u + e, 0.1, 5.7, 0.09, 1.7, 0.12, WHT); for (const z of [5.66, 6.5, 7.36]) B(u, 0.1, z, 3.98, 0.08, 0.12, WHT); }
        B(5, 0.1, 7.72, 25.4, 2.92, 0.3, [0.86, 0.6, 0.18]); sign("bolly", 5, 0.27, 7.8, 25);
        B(-14.6, -2.4, h - 0.2, 10.6, 3.6, 5.2, [1, 0.72, 0.28]); B(-14.6, 0.35, 5, 10.6, h - 1.8, 0.7, [1, 0.72, 0.28]); B(-14.6, -2.3, h + 3.4, 11.4, 0.45, 5.9, BRK);
        { const u = -14.6, y0 = 5.1, y1 = 18.4, w = y => 0.55 + (y - y0) / (y1 - y0) * 0.75, K = 7, col = [[0.72, 0.06, 0.03], [0.85, 0.12, 0.03], [3.3, 0.55, 0.08], [3.6, 1, 0.1], [3.8, 1.6, 0.15], [3.6, 1, 0.1], [3.3, 0.45, 0.08]]; for (let i = 0; i < K; i++) { const a = lerp(y0, y1, i / K), z = lerp(y0, y1, (i + 1) / K); slab([[u - w(a), a], [u + w(a), a], [u + w(z), z], [u - w(z), z]], 0.75, 1.7, col[i]); } slab(star(u, y1 + 1.2, 1.5), 0.95, 1.5, [3.8, 2.4, 0.4]); }
        // under the walk
        sign("now0", 13.5, 5.44, 3.92, 3); sign("floor", -8, 5.44, 3.92, 1.9); for (const u of [-10.4, -13.4, -16.4]) { B(u, 0.75, 1, 1.5, 2.2, 0.1, BK); B(u, 0.82, 1.1, 1.3, 2, 0.06, u < -16 ? [0.5, 0.12, 0.1] : u < -13 ? [0.12, 0.3, 0.42] : [0.72, 0.5, 0.12]); }
        // a bucket of popcorn on the roof, so you can find it from straight above
        { const u = 6, n = -22, y = h + 0.7, r = 4.6, K = 20; for (let i = 0; i < K; i++) { const p = (j, q, k) => P(u + Math.cos(j / K * TAU) * q, k, n + Math.sin(j / K * TAU) * q), a = (i + 0.5) / K * TAU; kit.quad(p(i, r * 0.74, h), p(i + 1, r * 0.74, h), p(i + 1, r, y + 4), p(i, r, y + 4), [Math.cos(a) * B_.U_[0] + Math.sin(a) * B_.N[0], 0, Math.cos(a) * B_.U_[1] + Math.sin(a) * B_.N[1]], i % 2 ? [0.72, 0.06, 0.05] : WHT); limb([u + Math.cos(i / K * TAU) * r, y + 4, n + Math.sin(i / K * TAU) * r], [u + Math.cos((i + 1) / K * TAU) * r, y + 4, n + Math.sin((i + 1) / K * TAU) * r], 0.28, 0.28, i % 2 ? [0.72, 0.06, 0.05] : WHT, 6); } disc(u, n, y + 3.8, r, [0.8, 0.62, 0.24]);
          for (let i = 0; i < 46; i++) { const a = i * 2.4, q = Math.sqrt(i / 46) * (r - 0.5); blob(u + Math.cos(a) * q, y + 4 + (1 - q / r) * 1.5, n + Math.sin(a) * q, 0.62 + i % 3 * 0.12, 0.5, 0.6 + i % 4 * 0.08, i % 5 ? [0.98, 0.93, 0.74] : [0.96, 0.78, 0.34], 7, 5); } }
      },
      // the curved red front, three green towers with striped tops, and checkerboard walls. off the real one too
      [TWINKLE](b, S) {
        const { kit, P, blob, limb, B, sign, disc, slab, star } = tools(K_, bucket, box), h = b.h, TN = [0.86, 0.76, 0.6], BR = [0.5, 0.38, 0.27], RD = [0.82, 0.2, 0.1], GR = [0.08, 0.4, 0.2], out = E => E.nx * K_.N[0] + E.ny * K_.N[1];
        b.ownSign = 1; b.signY = h; S.wall = "stucco"; S.wc = TN; S.pm = "kit"; walls(b.p, 0, h, "stucco", [1.08, 0.98, 0.82], 3.2, 3, false); deck(b, b.p, h, 0.8, "stucco", [1.08, 0.98, 0.82], BR, S.R, { units: 6 }); for (const E of S.Es) if (out(E) < -0.5) backs(b, S, E, 4, { pier: TN });
        for (const E of S.Es) { if (E.l < 20 || out(E) < -0.5) continue; const m = Math.round(E.l / 2.3), w = E.l / m, k = 4, z = (h - 0.7) / k; for (let i = 0; i < m; i++) for (let j = 0; j < k; j++) if ((i + j) % 2) bump(E, i * w, (i + 1) * w, 0.6 + j * z, 0.6 + (j + 1) * z, 0, 0.05, BR); bump(E, 0, E.l, 0, 0.6, 0, 0.1, RD); }
        // the front, in slices. dark glass, a roof on posts, then the red
        const N = 16, V = (e, o, y) => { const [u, n] = rim(e, o); return P(u, y, n); }, wall = (e0, e1, o, y0, y1, col) => { const m = (e0 + e1) / 2 * 0.76; kit.quad(V(e0, o, y0), V(e1, o, y0), V(e1, o, y1), V(e0, o, y1), [K_.U_[0] * Math.sin(m) + K_.N[0] * Math.cos(m), 0, K_.U_[1] * Math.sin(m) + K_.N[1] * Math.cos(m)], col); }, top = (e0, e1, a, z, y, col, s = 1) => kit.quad(V(e0, a, y), V(e1, a, y), V(e1, z, y), V(e0, z, y), [0, s, 0], col);
        for (let i = 0; i < N; i++) { const a = i / N * 2 - 1, z = (i + 1) / N * 2 - 1, m = (a + z) / 2; wall(a, z, 0.3, 0.1, 3.9, [0.07, 0.1, 0.12]); wall(lerp(a, z, 0.94), z, 0.34, 0.1, 3.9, ST); wall(a, z, 0.36, 2.5, 2.62, ST); if (i % 3 === 1) for (const q of [0.38, 0.54]) wall(lerp(a, z, q), lerp(a, z, q + 0.06), 0.4, 0.9, 1.5, WHT);
          top(a, z, 0, 3.6, 3.95, WHT, -1); wall(a, z, 3.6, 3.95, 4.75, RD); wall(a, z, 3.64, 4.25, 4.4, GLOW); top(a, z, 0, 3.6, 4.75, [0.6, 0.15, 0.08]); wall(a, z, 0.5, 4.75, 13.2, RD); wall(a, z, 0.56, 12.5, 12.7, GLOW); wall(a, z, 0.56, 5.4, 5.6, GLOW); top(a, z, -1.6, 0.5, 13.2, [0.9, 0.86, 0.76]); wall(z, a, -1.6, h, 13.2, [0.6, 0.15, 0.08]); top(a, z, 0.3, 4, 0.1, [0.66, 0.64, 0.6]); if (i % 2 === 0 || i === N - 1) { const [u, n] = rim(i === N - 1 ? 0.98 : a + 0.02, 3.2); limb([u, 0.1, n], [u, 3.95, n], 0.32, 0.32, BK, 8); limb([u, 0.1, n], [u, 0.9, n], 0.45, 0.45, [0.4, 0.13, 0.09], 8); const q = K_.at(u, n); G3.solid(q.x, q.y, 0.35, 0.35, 0, 0, 3.9); } }
        for (const e of [-1, 1]) { const [u, n] = rim(e, 0.5); B(u, n - 1.6, 0, 1.6, 13.5, 4.2, [0.62, 0.15, 0.08]); }
        // the towers, and the name across them
        for (const e of [-1, 0, 1]) { const u = e * 6, n = 8 - Math.abs(e) * 0.5; B(u, n, 4.75, 3.4, 10.6, 1.9, GR); for (const k of [-1.2, 0, 1.2]) B(u + k, n + 0.98, 4.9, 0.14, 10.3, 0.08, [0.6, 3.4, 1.2]); let y = 15.35; for (const [r, t, c] of [[1.75, 0.7, WHT], [1.6, 0.6, GR], [1.6, 0.6, WHT], [1.5, 0.6, [0.75, 0.08, 0.05]], [1.4, 0.6, WHT], [1.25, 0.5, GR]]) { limb([u, y, n], [u, y + t, n], r, r * 0.97, c, 16); y += t; } blob(u, y, n, 1.1, 1, 1.1, [0.8, 0.1, 0.06], 14, 8); limb([u, y + 0.8, n], [u, y + 2.6, n], 0.1, 0.04, ST, 6); blob(u, y + 2.6, n, 0.22, 0.22, 0.22, GLOW, 8, 6); }
        B(0, 9.5, 7.6, 21.6, 2.65, 0.3, BK); sign("twinkle", 0, 9.68, 7.75, 21.2);      // flat, out in front of the curve
        for (const [k, u] of [["now1", 26.5], ["now0", -26.5]]) { B(u, 0.12, 3.2, 8.4, 2.85, 0.2, BK); sign(k, u, 0.26, 3.33, 8.1); } sign("screens", 21, 0.2, 0.9, 3.4); sign("seats", -21, 0.2, 0.9, 3.4);
        // two reels and the film running between them, for whoever's looking down
        { const y = h + 1.1, n = -17, R = 6.4; for (const u of [-15, 15]) { limb([u, h, n], [u, y, n], R, R, [0.2, 0.21, 0.23], 32); disc(u, n, y + 0.01, R, [0.62, 0.64, 0.67], 32); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + u; disc(u + Math.cos(a) * 3.8, n + Math.sin(a) * 3.8, y + 0.04, 1.45, BK, 16); } disc(u, n, y + 0.05, 0.9, BK, 14); } const q = n + R - 0.6; B(0, q, y - 0.1, 31, 0.14, 2.6, BK); for (let i = 0; i < 9; i++) B(-13.6 + i * 3.4, q, y + 0.03, 2.6, 0.04, 1.3, i % 2 ? [0.72, 0.5, 0.12] : [0.2, 0.42, 0.5]); for (let i = 0; i < 36; i++) for (const e of [-1, 1]) B(-15 + i * 0.86, q + e * 1.02, y + 0.03, 0.4, 0.04, 0.28, WHT); }
      },
    };
  }
  // every time the block gets built: what can fall over
  function raise(c, { loose, box, bucket }) {
    if (mine(c, B_)) {
      const { B, sign, limb } = tools(B_, bucket, box), RED = [0.7, 0.05, 0.04];
      // the H. it's as big as the ones up on the wall ought to be
      { const u = 21.6, n = 7.6, q = B_.at(u, n); loose("oldh", q.x, q.y, B_.ALONG, 1.3, 0.35, 2.7, () => { for (const e of [-0.95, 0.95]) B(u + e, n, 0, 0.6, 2.7, 0.45, RED); B(u, n, 1.08, 1.5, 0.56, 0.45, RED); for (const e of [-0.95, 0.95]) B(u + e, n + 0.235, 0.1, 0.12, 2.5, 0.02, [3.2, 0.5, 0.3]); B(u, n + 0.235, 1.32, 1.8, 0.1, 0.02, [3.2, 0.5, 0.3]); }, { keep: 0.8, hard: 1.4, col: RED }); }
      { const u = 18.6, n = 8, q = B_.at(u, n); loose("aframe", q.x, q.y, B_.ALONG, 0.75, 0.25, 1, () => { B(u, n - 0.08, 0.1, 1.5, 0.8, 0.12, BK); sign("freeh", u, n, 0.13, 1.45); for (const e of [-0.6, 0.6]) limb([u + e, 0, n - 0.1], [u + e, 0.12, n - 0.1], 0.04, 0.04, BK, 5); }, { keep: 0.95, hard: 0.5, col: WHT }); }
      ropes(B_, 6.5, 6.4, { B, limb }, loose);
    }
    if (mine(c, K_)) {
      const { kit, P, B, sign, limb } = tools(K_, bucket, box), WH = [0.86, 0.84, 0.78], stripe = (a, z, f, g) => kit.quad(P(z, 0.075, f), P(a, 0.075, f), P(a, 0.075, g), P(z, 0.075, g), UP, WH); for (const [n] of ROWS) for (let j = -HALF; j <= HALF; j++) stripe(j * STALL - 0.05, j * STALL + 0.05, n, n + 5); for (const n of [38, 70]) stripe(-HALF * STALL, HALF * STALL, n - 0.05, n + 0.05);
      for (const u of [-32, 0, 32]) for (const n of [38, 70]) { const q = K_.at(u, n); loose("lotlamp", q.x, q.y, K_.ALONG, 0.3, 0.3, 8.6, () => { limb([u, 0, n], [u, 0.8, n], 0.34, 0.32, [0.7, 0.69, 0.65], 10); limb([u, 0.8, n], [u, 8.4, n], 0.1, 0.07, BK, 6); B(u, n, 8.4, 2.6, 0.12, 0.3, BK); for (const e of [-1.1, 1.1]) B(u + e, n, 8.34, 0.6, 0.07, 0.28, [2.6, 2.2, 1.5]); }, { keep: 0.6, hard: 4, col: BK }); }
      ropes(K_, -6, 12.1, { B, limb }, loose);
      // the tall one. it faces up and down the interstate, and since that's most of who sees it, it's big
      { const [u, n] = PYLON, q = K_.at(u, n); loose("bigsign", q.x, q.y, K_.ALONG, 0.8, 5, 17, () => { for (const e of [-3.6, 3.6]) B(u, n + e, 0, 0.7, 11, 0.7, [0.08, 0.4, 0.2]); B(u, n, 10.9, 1, 2.2, 18.4, BK); for (const e of [-1, 1]) sign("twinkle", u + e * 0.53, n, 11, 18, { turn: e }); B(u, n, 7.9, 0.8, 2.9, 8.6, BK); for (const e of [-1, 1]) sign("now1", u + e * 0.43, n, 8, 8.4, { turn: e }); for (const e of [-1, 0, 1]) { limb([u, 13.1, n + e * 3], [u, 14.4, n + e * 3], 0.8, 0.75, [0.08, 0.4, 0.2], 12); limb([u, 14.4, n + e * 3], [u, 15, n + e * 3], 0.75, 0.72, WHT, 12); limb([u, 15, n + e * 3], [u, 16.4, n + e * 3], 0.7, 0.1, [0.75, 0.08, 0.05], 12); } }, { keep: 0.6, hard: 8, col: ST, legs: [[0, -3.6, 0.35, 0.35], [0, 3.6, 0.35, 0.35]] }); }
    }
  }
  // the rope you stand behind when nobody else is there
  function ropes(F, u0, n, { limb }, loose) { for (let i = 0; i < 5; i++) { const u = u0 + i * 1.7, q = F.at(u, n); loose("ropepost", q.x, q.y, F.ALONG, 0.2, 0.2, 1, () => { limb([u, 0, n], [u, 0.05, n], 0.2, 0.18, [0.8, 0.62, 0.2], 10); limb([u, 0.05, n], [u, 1, n], 0.035, 0.035, [0.8, 0.62, 0.2], 6); if (i < 4) for (let k = 0; k < 5; k++) { const f = t => [u + 1.7 * t, 0.92 - Math.sin(t * Math.PI) * 0.28, n]; limb(f(k / 5), f((k + 1) / 5), 0.035, 0.035, [0.45, 0.03, 0.05], 5); } }, { keep: 0.95, hard: 0.3, col: [0.8, 0.62, 0.2] }); } }

  // ---------------------------------------------------------------- the movie
  let S = null, last = -1;
  const open = () => env.hour >= OPEN || env.hour < CLOSE;
  function go(p, clock) {
    if (S.dead || S.busted || S.enter || MISSIONS.cur || p.used > clock || Math.hypot(car.vx, car.vy) > 2.5) return ""; if (S.stars) return "they saw the lights. no movie till you lose 'em."; if (!open()) return `${p.n}. first show's at ${OPEN}.`;
    const cost = SAVE.crime ? PRICE : 0; if (cost > SAVE.cash) return `it's $${PRICE} for a movie. you don't have $${PRICE}. the popcorn's more.`; let i = Math.floor(Math.random() * SHOWS.length); if (i === last) i = (i + 1) % SHOWS.length; last = i;
    p.used = clock + 20; if (cost) GAME.pay(-cost); player.hp = 100; HUD.fade(); MAIN.later(2); SFX.pickup(); HUD.toast(`you saw "${SHOWS[i][0]}". ${SHOWS[i][1]}`, 5.5); return "";
  }
  const DOORS = [{ n: BOLLY, ...B_.at(0, 13.4), r: 6 }, { n: TWINKLE, ...K_.at(0, FIRE), r: 6.5 }];
  hooks.ready.push(() => { S = GAME.S; for (const d of DOORS) GAME.places.push({ kind: "movie", z: 0, go, ...d }); });
  return { BOLLY, TWINKLE, SHOWS, DOORS, B_, K_, PYLON, build, tap, place, raise, shapes, sheet, LABELS: [[BOLLY, B_.x, B_.y - 30], [TWINKLE, K_.x - 15, K_.y]] };
})();
