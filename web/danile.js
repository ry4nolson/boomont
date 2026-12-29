// the delivery station out on waldon't, and the vans. they stop at your house, throw a box at it, take a picture and leave. the throwing's in drops.js.
// the name's ryan's, the rest is ours. every joke's on the company, never on whoever works there.
// the road, the lot and the footprint are tools/danile.py. the van's shape is `stepvan` in carkinds.js.
"use strict";
const DANILE = (() => {
  const NAME = "DaNile", F = f => `800 ${f}px "Barlow Condensed", "Arial Narrow", sans-serif`, SLATE = "#232c38", BLUE = "#2f86e0", WHITE = "#f4f4f0", INK = "#1b1d20", YEL = "#f0c020";
  // every sign, on one 512 by 256 picture: [left, top, wide, tall]
  const CELL = { name: [0, 0, 512, 120], road: [0, 120, 256, 136], hire: [256, 120, 160, 44], ret: [416, 120, 96, 44], dir: [256, 164, 128, 92], board: [384, 164, 64, 92], lock: [448, 164, 64, 92] };
  // same deal as eleventh.js: a phone draws it in this place's own spot in the big picture of tall signs, a computer gets a sharper one
  const small = matchMedia("(pointer: coarse)").matches, MAT = small ? "sign2" : "danile"; let home = [0, 0, 1 / 512, 1 / 256];
  const line = (g, t, x, y, f, max, col, al = "center") => { g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.textAlign = al; g.fillStyle = col; g.fillText(t, x, y); };
  // the river, and what's in it
  function river(g, x, y, w, k) {
    g.strokeStyle = BLUE; g.lineWidth = 5 * k; g.lineCap = "round"; g.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60, Y = y + Math.sin(u * TAU * 4) * 2.6 * k; i ? g.lineTo(x + u * w, Y) : g.moveTo(x, Y); } g.stroke();
    const e = x + w * 0.72; g.fillStyle = "#3f7a3a"; g.beginPath(); g.ellipse(e, y - 2 * k, 19 * k, 5 * k, 0, Math.PI, TAU); g.fill(); g.beginPath(); g.ellipse(e - 48 * k, y - 2 * k, 8 * k, 4 * k, 0, Math.PI, TAU); g.fill(); for (const d of [-8, 8]) { g.fillStyle = "#3f7a3a"; g.beginPath(); g.arc(e + d * k, y - 7 * k, 6 * k, 0, TAU); g.fill(); g.fillStyle = YEL; g.beginPath(); g.arc(e + d * k, y - 8 * k, 3.6 * k, 0, TAU); g.fill(); g.fillStyle = INK; g.fillRect(e + d * k - 0.9 * k, y - 11 * k, 1.8 * k, 6.4 * k); }
  }
  const ART = {
    name: [WHITE, (g, w, h) => { line(g, NAME, w / 2, 50, 104, w - 30, SLATE); river(g, 116, 105, 280, 1.15); }],
    road: [WHITE, (g, w, h) => { g.strokeStyle = SLATE; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); line(g, NAME, w / 2, 34, 56, w - 30, SLATE); river(g, 62, 65, 132, 0.7); line(g, "delivery station 409", w / 2, 85, 24, w - 24, INK); line(g, "0 days since we lost yours", w / 2, 114, 24, w - 24, "#b3261e"); }],
    hire: [BLUE, (g, w, h) => { line(g, "want a new job?", w / 2, 15, 25, w - 10, "#fff"); line(g, "so does the last one we hired", w / 2, 34, 15, w - 10, "#fff"); }],
    ret: ["#2f6b3a", (g, w, h) => line(g, "returns", w / 2, h / 2 + 2, 32, w - 12, "#fff")],
    dir: [SLATE, (g, w, h) => [["visitors", "<"], ["vans", "^"], ["big trucks", ">"], ["complaints: ditch", ""]].forEach(([t, a], i) => { const y = 13 + i * 22; line(g, t, a ? 28 : 8, y + 1, 19, w - 14 - (a ? 22 : 0), i === 3 ? YEL : "#fff", "left"); if (a) { g.save(); g.translate(15, y); g.rotate({ "<": -Math.PI / 2, "^": 0, ">": Math.PI / 2 }[a]); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(0, -7); g.lineTo(6, 0); g.lineTo(2, 0); g.lineTo(2, 7); g.lineTo(-2, 7); g.lineTo(-2, 0); g.lineTo(-6, 0); g.fill(); g.restore(); } })],
    board: [YEL, (g, w, h) => ["we tried", "to deliver", "this sign"].forEach((t, i) => line(g, t, w / 2, 20 + i * 26, 19, w - 8, INK))],
    lock: ["#d8dadb", (g, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { g.fillStyle = "#3a5f86"; g.fillRect(3 + i * 15, 22 + j * 11.4, 13, 9.6); g.fillStyle = "#c8d0d6"; g.fillRect(13 + i * 15, 26 + j * 11.4, 1.6, 2.6); } line(g, "it's in one", w / 2, 7, 11, w - 6, INK); line(g, "of these", w / 2, 16, 11, w - 6, INK); }],
  };
  function panel(g, x, y, k) { g.save(); g.translate(x, y); g.scale(k, k); g.textAlign = "center"; g.textBaseline = "middle"; for (const c in CELL) { const [X, Y, w, h] = CELL[c]; g.save(); g.beginPath(); g.rect(X, Y, w, h); g.clip(); g.translate(X, Y); g.fillStyle = ART[c][0]; g.fillRect(0, 0, w, h); ART[c][1](g, w, h); g.restore(); } g.restore(); }
  const sheet = () => TEX.canvas(1536, 768, g => panel(g, 0, 0, 3));
  function spare(g, nm, x, y, w, W) { if (!small || nm !== NAME) return false; panel(g, x, y, w / 512); home = [x / W, y / W, w / 512 / W, w / 512 / W]; return true; }
  const uv = c => { const [x, y, w, h] = CELL[c], [X, Y, a, b] = home, e = 0.6; return [X + (x + e) * a, 1 - Y - (y + h - e) * b, X + (x + w - e) * a, 1 - Y - (y + e) * b]; }, tallness = c => CELL[c][3] / CELL[c][2];

  // out by the road: a white panel on two steel posts
  function tall(q, { box, bucket }) {
    const a = Math.atan2(q.ux, -q.uy), w = 7, h = w * tallness("road"), y = 3.6, T = 0.14, [u0, v0, u1, v1] = uv("road"), bx = (e, Y, W, H, l, c, m) => box(q.x - q.uy * e, Y, q.y + q.ux * e, W, H, l, a, m, c);
    for (const e of [-2.4, 2.4]) bx(e, 0, 0.24, y + h + 0.3, 0.24, [0.72, 0.74, 0.76], "metal"); bx(0, y - 0.06, w + 0.12, h + 0.12, T * 2, [0.6, 0.62, 0.64], "kit");
    for (const s of [1, -1]) { const nx = q.ux * s, nz = q.uy * s, P = (i, Y, u, v) => [q.x + nz * i * w / 2 + nx * (T + 0.02), Y, q.y - nx * i * w / 2 + nz * (T + 0.02), u, v]; bucket(MAT).quad(P(-1, y, u0, v0), P(1, y, u1, v0), P(1, y + h, u1, v1), P(-1, y + h, u0, v1), [nx, 0, nz], [0.95, 0.95, 0.95]); }
  }

  // ---------------------------------------------------------------- the building. the long side with the doors looks west, at the road
  const X0 = -1640, X1 = -1574, Y0 = 1560, Y1 = 1692, ROW = { x: -1684.5, y: 1610, step: 4.3, n: 15 }, CAN = { y0: 1626, y1: 1686, out: 12.5 };      // the row of vans, and the roof they load under
  const LAMPS = [[-1692, 1600], [-1692, 1676], [-1656, 1612], [-1692, 1734], [-1630, 1734], [-1570, 1734], [-1692, 1552], [-1645, 1552]], TREES = [[-1711, 1556], [-1711, 1572], [-1711, 1608], [-1711, 1626], [-1711, 1644], [-1711, 1662], [-1711, 1680], [-1711, 1698], [-1676, 1579.5], [-1688, 1579.5]];
  function build(T) {
    const { loose, kit, bump, post, lean, at, box, flat, walls, bucket, band, deck, blk, tube, CELL: K, plain, K: { Y } } = T, UP = [0, 1, 0], wt = [1.16, 1.17, 1.16], wall = [1.2, 1.3, 1.52], gy = [0.5, 0.53, 0.56], dk = [0.13, 0.17, 0.22], bl = [0.1, 0.36, 0.85], yl = [1.0, 0.68, 0.06], st = [0.62, 0.64, 0.67], bk = [0.05, 0.05, 0.055];
    const side = (S, x, y) => S.Es.find(e => e.nx * x + e.ny * y > 0.9), mark = (x0, y0, x1, y1, col, h = Y.lot + 0.012) => { const p = (x, y) => [x, h, y, ...plain]; bucket("kit").quad(p(x0, y0), p(x1, y0), p(x1, y1), p(x0, y1), UP, col); };
    const sign = (E, k, u, y0, w, d) => { const h = w * tallness(k), [u0, v0, u1, v1] = uv(k), P = (i, j, a, b) => { const q = at(E, u - i * w / 2, d); return [q[0], y0 + j * h, q[1], a, b]; }; bucket(MAT).quad(P(-1, 0, u0, v0), P(1, 0, u1, v0), P(1, 1, u1, v1), P(-1, 1, u0, v1), [E.nx, 0, E.ny], [0.92, 0.92, 0.92]); };
    const stand = (x, y, a) => ({ x, y, ux: Math.cos(a), uy: Math.sin(a), nx: Math.sin(a), ny: -Math.cos(a), a, res: [], l: 1 }), WEST = -Math.PI / 2;
    return {
      [NAME](b, S) {
        const h = b.h, W = side(S, -1, 0), So = side(S, 0, 1), N = side(S, 0, -1), E = side(S, 1, 0), U = y => W.uy < 0 ? Y1 - y : y - Y0, V = x => So.ux > 0 ? x - X0 : X1 - x;
        walls(b.p, 0, h, "stucco", wall, 6, 3, false); deck(b, b.p, h, 1, "stucco", wall, dk, S.R, { units: 7, rc: [1.25, 1.25, 1.22] }); band(b.p, 0, 1.1, 0.05, gy, "kit", false); band(b.p, h - 0.9, h - 0.5, 0.06, bl); b.ownSign = 1; b.signY = h + 1.4;
        for (const G of S.Es) for (let u = 11; u < G.l - 4; u += 11) bump(G, u - 0.06, u + 0.06, 1.1, h - 0.9, 0, 0.03, [0.8, 0.81, 0.82]);      // where one slab of wall stops and the next one starts
        { const [u0, v0, u1, v1] = uv("name"), w = 46, l = w * tallness("name"), cx = b.cx, cz = b.cy, y = h + 0.5, p = (i, j, u, v) => [cx + i * w / 2, y, cz + j * l / 2, u, v]; box(cx, h, cz, w + 1, 0.46, l + 1, 0, "kit", dk); bucket(MAT).quad(p(-1, 1, u0, v0), p(1, 1, u1, v0), p(1, -1, u1, v1), p(-1, -1, u0, v1), UP, [0.74, 0.74, 0.74]); }      // on the roof, for whoever's looking straight down
        sign(W, "name", U(1606), 5.35, 20, 0.08); sign(N, "name", N.l / 2, 4.6, 22, 0.08); sign(E, "name", E.l / 2, 4.4, 24, 0.08);
        // where people go in
        { const c = U(1580), D = 3; bump(W, c - 9, c + 9, 0, 5.2, 0, D, gy); bump(W, c - 9.2, c + 9.2, 5.2, 5.5, 0, D + 0.2, dk); for (const e of [-1, 1]) kit(W, c + e * 0.95 - 0.95, c + e * 0.95 + 0.95, 0.06, 2.6, D + 0.02, K.shopdoor, [0.8, 0.9, 1], 21); for (const e of [-5.4, 5.4]) kit(W, c + e - 2.2, c + e + 2.2, 0.8, 2.7, D + 0.02, K.wide, [0.8, 0.9, 1], 22);
          lean(W, c - 3.4, c + 3.4, D, 3.5, D + 2.4, 2.95, "metal", [0.42, 0.78, 1.15], [0.3, 0.62, 0.98], 0.3); sign(W, "hire", c, 3.62, 5.4, D + 0.05); bump(W, c - 9, c + 9, 0, 0.16, D, D + 3, [0.82, 0.81, 0.78], "concrete"); mark(X0 - D - 3.35, 1571, X0 - D - 3, 1589, [0.75, 0.08, 0.05], 0.17);
          const [lx, ly] = at(W, c - 7, D + 0.55); loose("locker", lx, ly, WEST, 1.3, 0.4, 2.1, () => { const G = stand(lx, ly, WEST); box(lx, 0, ly, 2.6, 2.05, 0.7, WEST, "kit", [0.24, 0.38, 0.54]); for (const e of [-0.65, 0.65]) sign(G, "lock", e, 0.14, 1.24, 0.37); }, { keep: 0.7, hard: 2.5, col: [0.4, 0.55, 0.7], low: 0.16 }); }
        // the long roof the vans load under, with a door behind every one
        { const a = U(CAN.y1), z = U(CAN.y0), u0 = Math.min(a, z), u1 = Math.max(a, z), n = 10, w = (u1 - u0) / n; blk(W, u0, u1, 4.7, 5.35, 0, CAN.out, [0.7, 0.71, 0.72]); blk(W, u0 - 0.05, u1 + 0.05, 4.95, 5.2, CAN.out, CAN.out + 0.06, bl); for (let i = 0; i <= n; i += 2) { const u = clamp(u0 + i * w, u0 + 0.3, u1 - 0.3); post(W, u, CAN.out - 0.5, 0, 4.7, 0.46, st); post(W, u, CAN.out - 0.5, 0, 1.2, 0.56, yl); }
          for (let i = 0; i < n; i++) { const u = u0 + (i + 0.5) * w; kit(W, u - 1.7, u + 1.7, 0.05, 3.5, 0.07, K.rollup, [0.95, 0.97, 1]); bump(W, u - 1.95, u - 1.75, 0, 3.7, 0, 0.12, yl); bump(W, u + 1.75, u + 1.95, 0, 3.7, 0, 0.12, yl); blk(W, u - 0.9, u + 0.9, 4.58, 4.7, 5, 5.3, [3.4, 3.5, 3.6]); }
          for (let i = 0; i <= n; i++) { const [x, y] = at(W, u0 + i * w, 6); mark(x - 5, y - 0.07, x + 5, y + 0.07, yl); } }
        // round the side, where the big trucks back in
        for (let i = 0; i < 9; i++) { const u = V(-1634 + i * 6.7); kit(So, u - 1.5, u + 1.5, 1.2, 4.2, 0.1, K.rollup, [0.9, 0.92, 0.95]); bump(So, u - 1.8, u + 1.8, 4.2, 4.6, 0, 0.5, bk); for (const e of [-1.66, 1.66]) bump(So, u + e - 0.16, u + e + 0.16, 1.1, 4.2, 0, 0.42, bk); for (const e of [-1, 1]) bump(So, u + e - 0.15, u + e + 0.15, 0.75, 1.15, 0, 0.3, bk); }
        for (const G of [N, E]) for (const u of [8, G.l - 8]) { kit(G, u - 0.5, u + 0.5, 0.05, 2.2, 0.06, K.steel, [0.5, 0.55, 0.6]); bump(G, u - 0.7, u + 0.7, 2.3, 2.4, 0, 0.8, dk); }
        { const x = X1 - 5, y = Y1 + 3.4; loose("dumpster", x, y, 0, 2.2, 1.1, 1.9, () => { box(x, 0.12, y, 4.2, 1.6, 2, 0, "kit", [0.12, 0.34, 0.17]); box(x, 1.72, y, 4.3, 0.1, 2.1, 0, "kit", bk); sign(stand(x, y, Math.PI), "ret", 0, 0.45, 2.3, 1.03); for (const [a, c, r] of [[-1.2, 0.2, 0.3], [0.1, -0.3, 1], [1.1, 0.3, 0.6]]) box(x + a, 1.82, y + c, 0.7, 0.5, 0.55, r, "kit", [0.62, 0.42, 0.24]); }, { keep: 0.55, hard: 2.5, col: [0.2, 0.4, 0.25] }); }

        // ---------------------------------------------------------------- paint on the lot
        for (let i = 0; i <= ROW.n; i++) { const y = ROW.y + (i - 0.5) * ROW.step; mark(ROW.x - 3.4, y - 0.06, ROW.x + 3.6, y + 0.06, yl); } for (let i = 0; i <= 13; i++) { const x = -1688 + i * 2.9; mark(x - 0.05, 1549, x + 0.05, 1554, [0.8, 0.8, 0.78]); }
        const arrow = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a), h = Y.paint + 0.01, p = (u, v) => [x + c * u - s * v, h, y + s * u + c * v, ...plain], k = bucket("kit"); k.quad(p(-0.14, 1.4), p(0.14, 1.4), p(0.14, -0.4), p(-0.14, -0.4), UP, yl); k.tri(p(-0.55, -0.4), p(0.55, -0.4), p(0, -1.6), UP, yl); };
        for (const y of [1606, 1630, 1654, 1678, 1700]) arrow(-1665.7, y, Math.PI); for (const y of [1612, 1642, 1672, 1702]) arrow(-1662.3, y, 0); arrow(-1708, 1591.6, -Math.PI / 2); arrow(-1708, 1588.4, Math.PI / 2); for (const x of [-1705, -1650, -1600]) arrow(x, 1717.7, Math.PI / 2);
        for (const [x0, x1, y0, y1] of [[-1693, -1671, 1577, 1582], [-1693, -1674, 1597.5, 1602]]) { mark(x0, y0, x1, y1, [0.75, 0.74, 0.7], Y.lot + 0.03); flat([x0 + 0.25, y0 + 0.25, x1 - 0.25, y0 + 0.25, x1 - 0.25, y1 - 0.25, x0 + 0.25, y1 - 0.25], [], Y.lot + 0.05, "dirt", [1, 0.9, 0.78]); }
        // ---------------------------------------------------------------- everything you can hit
        for (const y of [1572.6, 1576.4, 1583.6, 1587.4]) { const x = X0 - 7.4; loose("bollard", x, y, 0, 0.13, 0.13, 1.1, () => { tube(x, y, 0.12, 0, 1.05, yl, "kit", 0.12, 8, 0); }, { keep: 0.9, hard: 1.6, col: yl }); }
        for (let i = 0; i < ROW.n; i += 2) { const x = ROW.x + 4.3, y = ROW.y + (i + 0.5) * ROW.step; loose("charger", x, y, 0, 0.2, 0.3, 1.7, () => { box(x, 0, y, 0.34, 1.6, 0.5, 0, "kit", wt); box(x - 0.18, 1.05, y, 0.02, 0.3, 0.34, 0, "kit", bk); box(x, 1.6, y, 0.36, 0.08, 0.52, 0, "kit", i % 6 ? [0.2, 1.2, 3.4] : [3.4, 0.3, 0.15]); }, { keep: 0.88, hard: 1, col: wt }); }
        { const x = -1651, y = 1583, a = WEST + 0.3; loose("aframe", x, y, a, 0.4, 0.3, 1.1, () => { const G = stand(x, y, a), [u0, v0, u1, v1] = uv("board"), P = (i, j, s, u, v) => { const d = s * (0.3 - j * 0.27), q = at(G, -i * 0.4 * s, d); return [q[0], 0.06 + j * 1.05, q[1], u, v]; }; for (const s of [1, -1]) bucket(MAT).quad(P(-1, 0, s, u0, v0), P(1, 0, s, u1, v0), P(1, 1, s, u1, v1), P(-1, 1, s, u0, v1), [G.nx * s, 0.25, G.ny * s], [0.95, 0.95, 0.95]); }, { keep: 0.95, hard: 0.5, col: yl }); }
        { const x = -1701, y = 1600, a = WEST; loose("sign", x, y, a, 1.4, 0.1, 2.9, () => { const G = stand(x, y, a), w = 2.6; box(x, 0.85, y, w + 0.1, w * tallness("dir") + 0.1, 0.1, a, "kit", st); sign(G, "dir", 0, 0.9, w, 0.07); for (const e of [-1.1, 1.1]) { const q = at(G, e, -0.06); box(q[0], 0, q[1], 0.1, 2.8, 0.1, a, "metal", st); } }, { keep: 0.88, hard: 1.4, col: st }); }
      },
    };
  }
  // lights, trees, boxes, and what's parked there
  function place(c, prop) {
    if (c.i !== Math.floor(X0 / 250) || c.j !== Math.floor(Y0 / 250)) return; const put = (k, x, y, a, col, s = 1, z = 0) => { prop(k, x, y, z, a, col); c.props[c.props.length - 1].s = s; };
    for (const [x, y] of LAMPS) { put("lotlamp", x, y, 0, 0x55585c); for (const e of [-1, 1]) c.lamps.push({ x, y: y + e * 1.2, z: 8.6, wall: 24, lot: 1, rgb: [0.95, 0.98, 1.05] }); }
    for (let y = CAN.y0 + 6; y < CAN.y1; y += 12) c.lamps.push({ x: X0 - 5.2, y, z: 4.5, wall: 13, lot: 1, rgb: [1.3, 1.4, 1.5] }); c.lamps.push({ x: X0 - 5, y: 1580, z: 3.2, wall: 11, lot: 1, rgb: [1.4, 1.35, 1.2] });
    for (const [x, y] of TREES) c.trees.push({ k: "pear", x, y, a: x + y, s: 0.5 + (y * 7 % 5) * 0.03, col: [0.24, 0.36, 0.13] });
    put("bin", X0 - 4.6, 1589.6, 0, 0x33383d); for (const [x, y] of [[-1649.5, 1622], [-1652.5, 1690], [-1579, 1700]]) put("pallet", x, y, 0.1, 0xffffff);
    // somebody's stuff, waiting
    let s = 409; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (const [x, y, n] of [[-1649.5, 1622, 3], [-1652.5, 1690, 3], [-1641.6, 1637, 2], [-1641.6, 1661, 2], [-1641.8, 1679, 1], [-1590, 1697.4, 3]]) for (let i = 0; i < n; i++) put("parcel", x + (i - (n - 1) / 2) * 0.62, y + (R() - 0.5) * 0.4, R() * 0.6, BOX[R() * 3 | 0], 0.9 + R() * 0.45);
    const l = c.autoSpots = c.autoSpots || []; for (let i = 0; i < 5; i++) if (i !== 2) l.unshift({ x: X0 - 6.6, y: CAN.y0 + 9 + i * 12, a: Math.PI / 2, t: "stepvan", used: false }); for (const x of [-1620.6, -1600.5]) l.unshift({ x, y: Y1 + 4.6, a: Math.PI, t: "truck", used: false, as: { color: 0xe8e6e0 } });
    for (let i = ROW.n - 1; i >= 0; i--) if (i !== 4 && i !== 10) l.unshift({ x: ROW.x, y: ROW.y + i * ROW.step, a: Math.PI / 2, t: "stepvan", used: false }); for (const i of [1, 2, 5, 9]) l.push({ x: -1686.55 + i * 2.9, y: 1551.6, a: 0 });
  }

  // the name on a truck, out of little flat bricks. x is the side it's on, z the middle, k how big a brick is. a number in ROWS picks which color out of part
  const bricks = rows => { const on = rows.map(r => [...r]), l = []; for (let j = 0; j < rows.length; j++) for (let i = 0; i < on[j].length; i++) { const c = on[j][i]; if (c === "." || c === "0") continue; let w = 1, h = 1; while (on[j][i + w] === c) w++; while (j + h < rows.length && on[j + h].slice(i, i + w).every(q => q === c)) h++; for (let b = 0; b < h; b++) on[j + b].fill(".", i, i + w); l.push([i, j, w, h, c - 1]); } l.wide = rows[0].length / 2; return l; };
  const NAMES = {
    stepvan: bricks(["1110......1...1.1.1.....", "1001......11..1...1.....", "1001.110..1.1.1.1.1.011.", "1001....1.1.1.1.1.1.1..1", "1001.1111.1..11.1.1.1111", "1001.1..1.1...1.1.1.1...", "1110.1111.1...1.1.1.0111"]),
    yourex: bricks(["1...1...............2222......", "1...1...............2.........", ".1.1..11..1..1.1.11.2....2...2", "..1..1..1.1..1.11...222...2.2.", "..1..1..1.1..1.1....2......2..", "..1..1..1.1..1.1....2.....2.2.", "..1...11...111.1....2222.2...2"]),
  };
  function letter(m, type, x, y, z, k, parts, side) { const l = NAMES[type]; for (const [i, j, w, h, c] of l) { const a = z + side * (l.wide - i) * k, b = z + side * (l.wide - i - w) * k, y1 = y + (7 - j) * k, y0 = y1 - h * k; m.quad([x, y0, a], [x, y0, b], [x, y1, b], [x, y1, a], parts[c], [0, y, z]); } }
  // and flat on the roof, for whoever's looking straight down
  function above(m, type, y, z, k, parts) { const l = NAMES[type]; for (const [i, j, w, h, c] of l) { const a = z + (l.wide - i) * k, b = z + (l.wide - i - w) * k, x0 = (j - 3.5) * k, x1 = x0 + h * k; m.quad([x0, y, a], [x0, y, b], [x1, y, b], [x1, y, a], parts[c], [0, 0, z]); } }

  // what they throw. drops.js does the throwing
  const BOX = [0xb98a56, 0xa87a48, 0xc49a68], KINDS = ["parcel"], P = PART;
  Object.assign(window.YARD_BUILD, { parcel(m) { m.box(0, 0, 0, 0.56, 0.4, 0.44, P.paint); m.box(0, 0.002, 0, 0.09, 0.402, 0.444, P.trim); m.box(0.14, 0.4, 0.08, 0.17, 0.004, 0.13, P.white); } });
  return { NAME, MAT, KINDS, small, sheet, spare, tall, letter, above, build, place };
})();
