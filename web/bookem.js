// book 'em stan. comics, games and bail bonds, on felon where it belongs. the map part (lot, driveway, footprint) is tools/bookem.py.
// the hero on the fence is ours. he got out early.
"use strict";
const BOOKEM = (() => {
  const NAME = "book 'em stan", F = f => `800 ${f}px "Barlow Condensed", "Arial Narrow", sans-serif`, YEL = "#f4b41c", RED = "#a32a1c", BLUE = "#24408c", INK = "#17181c";
  // the yellow boards and the banners, all one picture: [left, top, wide, tall] in pixels
  const SHEET = [768, 384], CELL = { hero: [0, 0, 384, 288], board: [384, 0, 384, 288], door: [0, 288, 384, 96], back: [384, 288, 384, 96] };
  const line = (g, t, x, y, f, max, col, edge) => { g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f *= max / w); if (edge) { g.lineJoin = "round"; g.lineWidth = f * 0.16; g.strokeStyle = edge; g.strokeText(t, x, y); } g.fillStyle = col; g.fillText(t, x, y); };
  function burst(g, x, y, rx, ry, col, edge, n = 11) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, k = i % 2 ? 0.66 : 1; g.lineTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k); } g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 3; g.lineJoin = "miter"; g.strokeStyle = edge; g.stroke(); }
  // stripes, a cape, and a ball and chain he never got around to taking off
  function hero(g) {
    const limb = (p, w, stripes) => { const go = () => { g.beginPath(); p.forEach(q => g.lineTo(...q)); g.stroke(); }; g.lineCap = g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = w + 7; go(); g.strokeStyle = "#f6f3ea"; g.lineWidth = w; go(); if (!stripes) return; g.save(); g.lineCap = "butt"; g.setLineDash([7, 8]); g.strokeStyle = INK; go(); g.restore(); };
    const shape = (p, col) => { g.beginPath(); p.forEach(q => q.length > 2 ? g.quadraticCurveTo(...q) : g.lineTo(...q)); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 4; g.lineJoin = "round"; g.strokeStyle = INK; g.stroke(); };
    const ball = (x, y, r, col) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); };
    g.fillStyle = "rgba(214,120,10,.55)"; for (let i = 0; i < 26; i++) for (let j = 0; j < 20; j++) { const r = 4.6 * (1 - j / 17); if (r > 0.4) { g.beginPath(); g.arc(i * 15 + (j % 2) * 7.5, 284 - j * 13, r, 0, 7); g.fill(); } }
    shape([[176, 92], [92, 74, 22, 128], [58, 134, 40, 176], [80, 172, 74, 214], [120, 196, 150, 206], [190, 150]], "#c22a1e");      // cape
    limb([[176, 168], [122, 196], [84, 244]], 25, 1); limb([[196, 170], [248, 186], [226, 240]], 27, 1); ball(80, 250, 13, INK); ball(224, 248, 13, INK);
    g.strokeStyle = "#6d7178"; g.lineWidth = 5; g.setLineDash([8, 4]); g.beginPath(); g.moveTo(224, 252); g.quadraticCurveTo(262, 284, 306, 240); g.stroke(); g.setLineDash([]); ball(322, 228, 24, "#34373e"); g.fillStyle = "#8a8f98"; g.beginPath(); g.arc(314, 219, 6, 0, 7); g.fill();
    limb([[186, 104], [184, 166]], 50, 1); limb([[168, 100], [122, 122], [134, 158]], 21, 1); ball(136, 162, 12, "#dca27c"); limb([[206, 98], [262, 88], [312, 62]], 23, 1); ball(322, 57, 19, "#dca27c");
    burst(g, 340, 46, 34, 32, "#fff7d8", INK, 9); ball(322, 57, 17, "#dca27c");
    ball(198, 56, 29, "#dca27c"); g.save(); g.beginPath(); g.arc(198, 56, 27, 0, 7); g.clip(); g.fillStyle = INK; g.fillRect(168, 44, 62, 16); g.restore(); g.fillStyle = "#fff"; for (const x of [200, 217]) { g.beginPath(); g.ellipse(x, 52, 6, 3.6, -0.2, 0, 7); g.fill(); }
    shape([[169, 42], [172, 18, 198, 20], [226, 20, 226, 42]], "#f6f3ea"); g.fillStyle = INK; g.fillRect(170, 33, 55, 5); g.strokeStyle = INK; g.lineWidth = 3.5; g.beginPath(); g.moveTo(198, 70); g.quadraticCurveTo(210, 77, 219, 68); g.stroke();
    shape([[166, 118], [206, 118], [206, 136], [166, 136]], "#f6f3ea"); line(g, "409", 186, 128, 19, 36, INK);
  }
  function sheet() {
    return TEX.canvas(...SHEET, g => {
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = YEL; g.fillRect(0, 0, 768, 288); g.save(); g.beginPath(); g.rect(0, 0, 384, 288); g.clip(); hero(g); g.restore();
      line(g, "book 'em", 576, 58, 104, 350, RED, "#ffe9a8"); line(g, "stan", 576, 134, 104, 350, RED, "#ffe9a8"); line(g, "comics, games", 576, 206, 62, 340, BLUE); line(g, "and bail bonds", 576, 254, 62, 340, BLUE);
      g.strokeStyle = "rgba(90,60,10,.4)"; g.lineWidth = 2; for (const x of [192, 576]) { g.beginPath(); g.moveTo(x - 190, 172); g.lineTo(x + 190, 172); g.stroke(); }      // the seam. they're two sheets of plywood each
      g.fillStyle = BLUE; g.fillRect(0, 288, 384, 96); g.fillStyle = "#f6f3ea"; g.fillRect(384, 288, 384, 96); line(g, "walk in. bail out.", 192, 318, 46, 360, "#fff6dc"); line(g, "buy a comic.", 192, 358, 40, 360, YEL); line(g, "trade-ins welcome", 576, 318, 46, 360, RED); line(g, "we don't ask where you got it", 576, 358, 38, 360, INK);
    });
  }
  // the big one by the road, the kind with letters you move around by hand. world.js paints it on the picture all the tall signs share
  function marquee(g, x, y, w, h) {
    const k = w / 512; g.save(); g.translate(x, y); g.scale(k, k); g.beginPath(); g.rect(0, 0, 512, h / k); g.clip(); g.fillStyle = INK; g.fillRect(0, 0, 512, 256); g.fillStyle = "#f5f0dc"; g.fillRect(7, 7, 498, 242);
    line(g, NAME, 256, 50, 88, 330, "#e2481e", BLUE); for (const [bx, t, a] of [[48, "comics", -0.2], [464, "games", 0.2]]) { burst(g, bx, 48, 42, 40, "#fff", BLUE, 9); g.save(); g.translate(bx, 49); g.rotate(a); line(g, t, 0, 0, 25, 56, "#e2481e"); g.restore(); }
    line(g, "comics, games and bail bonds", 256, 107, 40, 450, BLUE); g.fillStyle = "#a9a389"; for (const v of [132, 188, 243]) g.fillRect(14, v, 484, 3);
    line(g, "tournament  fri 6:30", 256, 163, 54, 460, INK); line(g, "arraignment  mon 9:00", 256, 219, 54, 460, INK); g.restore();
  }
  const POSTS = [0.62, 0.13, 0.08];      // red, and rusting

  function build(T) {
    const { loose, kit, bump, post, band, at, walls, bucket, flat, plain, lean, deck, shopfront, proud, windw, backs, mul, CELL: K, W1 } = T;
    function sign(E, k, u, y0, w, d) { const [x, y, cw, ch] = CELL[k], e = 1.5, h = w * ch / cw, u0 = (x + e) / SHEET[0], u1 = (x + cw - e) / SHEET[0], v1 = 1 - (y + e) / SHEET[1], v0 = 1 - (y + ch - e) / SHEET[1], P = (i, j, a, b) => { const q = at(E, u - i * w / 2, d); return [q[0], y0 + j * h, q[1], a, b]; }; bucket("bookem").quad(P(-1, 0, u0, v0), P(1, 0, u1, v0), P(1, 1, u1, v1), P(-1, 1, u0, v1), [E.nx, 0, E.ny], [0.82, 0.82, 0.82]); }
    return {
      [NAME](b, S) {
        const h = b.h, wc = S.wc, wt = [1.12, 1.12, 1.08], gy = [0.42, 0.47, 0.5], side = (nx, ny) => S.Es.reduce((a, e) => e.nx * nx + e.ny * ny > a.nx * nx + a.ny * ny ? e : a), F = side(0, -1), L = side(-1, 0), B = side(0, 1), D = side(1, 0), l = F.l;
        // a metal warehouse with a taller white front on it
        S.wall = "corrugated"; walls(b.p, 0, h, "corrugated", wc, 3.2, 3, false); deck(b, b.p, h, 0.5, "corrugated", wc, wt, S.R, { units: 2, roof: "metal", rc: [0.86, 0.9, 0.94] }); band(b.p, 0, 0.5, 0.06, [0.6, 0.58, 0.54], "block", false);
        bump(F, -0.25, l + 0.25, 3.35, h + 2, -0.7, 0.4, wt, "stucco"); bump(F, -0.45, l + 0.45, h + 2, h + 2.35, -0.9, 0.65, gy); bump(F, -0.25, l + 0.25, 3.15, 3.4, -0.1, 0.5, [0.62, 0.13, 0.08]); proud(b, F, 0, l, 0.42); b.signY = h + 2.6; b.signMax = 9;
        shopfront(b, F, 1, l - 1, 3, 3, { pier: gy, bay: 2.8, doors: 1 }); sign(F, "door", l / 2, 3.55, 5.2, 0.43); flat([b.bb[0] - 3.2, b.bb[1] - 7, b.bb[2], b.bb[1] - 7, b.bb[2], b.bb[1], b.bb[0] - 3.2, b.bb[1]], [], 0.063, "concrete", [0.96, 0.93, 0.88]);
        for (const E of [D, B]) backs(b, S, E, 3, { pier: gy, dock: E === B ? 1 : 0 }); sign(B, "back", B.l / 2, 3.5, 5.6, 0.36);
        for (let i = 0; i < 6; i++) windw(L, (i + 0.5) * L.l / 6, 3, h - 1.15, 0.7, K.strip, i, { trim: gy });
        // the plank fence down the lot side, a piece at a time so you only lose what you hit. nobody's stained it since it went up
        const n = 9, w = 3.9, u0 = (L.l - n * w) / 2, O = 3.1, H = 3.7, at2 = { 3: "board", 5: "hero" }; for (let i = 0; i < n; i++) { const a = u0 + i * w, c = a + w, m = (a + c) / 2, t = 0.72 + (i * 5 % 4) * 0.07, [x, z] = at(L, m, O); loose("plankfence", x, z, L.a, w / 2, 0.12, H, () => {
          bump(L, a, c, 0.06, H, O - 0.05, O + 0.05, [0.32 * t, 0.29 * t, 0.26 * t]); for (const s of [0, 1]) for (const d of [0.065, -0.065]) kit(L, a + s * w / 2, a + (s + 1) * w / 2, 0.06, H, O + d, K.planks, [0.4 * t, 0.53 * t, 0.86 * t], i + s); for (const y of [0.6, 3]) bump(L, a, c, y, y + 0.12, O - 0.16, O - 0.06, [0.3, 0.26, 0.22]); post(L, a + 0.08, O - 0.12, 0, H + 0.1, 0.14, [0.3, 0.27, 0.24]);
          if (at2[i]) { bump(L, m - 1.92, m + 1.92, 0.72, 3.62, O + 0.07, O + 0.12, [0.4, 0.28, 0.1]); sign(L, at2[i], m, 0.745, 3.8, O + 0.14); }
        }, { keep: 0.86, hard: 1.6, col: [0.4, 0.36, 0.32] }); }
      },
    };
  }
  function place(c) { if (c.i !== Math.floor(-1604 / 250) || c.j !== 0) return; for (const [x, y, z, wall] of [[-1594, 121, 3.4, 14], [-1609, 139, 4.2, 15]]) c.lamps.push({ x, y, z, wall, lot: 1, rgb: [2.2, 1.9, 1.3] }); }      // so you can read it at night
  return { NAME, POSTS, sheet, marquee, build, place };
})();
