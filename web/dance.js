// gator dance co. it's an alligator park, but nobody told the alligators, and nobody told the dance company either. the map part (street, lot,
// pit, footprints) is tools/gators.py. this is the building, the stage, the signs, and the show. the gator itself is gator.js.
"use strict";
const DANCE = (() => {
  const { Sculpt, C, E: LIT } = BONES, AT = [-1850, 1668], POND = [24, 16.5], BANK = [29, 22], NAME = "gator dance co";
  const PINK = [1.15, 0.42, 0.66], HOT = [1, 0.16, 0.42], CREAM = [1.2, 1.12, 0.94], WHITE = [1.2, 1.2, 1.17], GOLD = [1.15, 0.76, 0.16], RED = [0.62, 0.03, 0.05], GREEN = [0.2, 0.42, 0.13], DARK = [0.1, 0.23, 0.08], BELLY = [0.86, 0.86, 0.5], WOOD = [0.62, 0.45, 0.3], BLACK = [0.03, 0.03, 0.035], IRON = [0.4, 0.4, 0.42];

  // ---------------------------------------------------------------- the signs. one sheet for all of them: [left, top, wide, tall] in pixels
  const SHEET = [1024, 512], CELL = {
    cast: [0, 0, 512, 192], exit: [512, 0, 512, 192], stage: [0, 192, 512, 64], tail: [0, 256, 256, 64], bite: [256, 256, 256, 64], days: [512, 192, 256, 128], feed: [768, 192, 256, 128],
    snack: [0, 320, 256, 96], class: [256, 320, 256, 96], lost: [512, 320, 256, 96], shoes: [768, 320, 256, 96], tall: [0, 416, 256, 96], box: [256, 416, 256, 96], clap: [512, 416, 256, 96], pose: [768, 416, 256, 96] };
  // background, letters, and what it says. a number in front of a line is how big that line is
  const SAYS = {
    cast: ["#f7c9d8", "#7a1438", [1, "now casting a new lead"], [0.62, "the last one was delicious"], [0.5, NAME]], exit: ["#17301a", "#ffd0e0", [1, NAME], [0.55, "next exit. bring a date."], [0.55, "bring a spare date."]],
    stage: ["#3a0710", "#ffd76a", [1, "swamp lake. tonight at 7"]], tail: ["#f4f1e6", "#1c5a2c", [1, "exit (sorry)"]], bite: ["#ffd23f", "#16181a", [1, "bite zone"], [0.6, "rows 1 through 5"]],
    days: ["#f4f1e6", "#16181a", [0.72, "days since last incident"], [1.3, "0"]], feed: ["#1c5a2c", "#fff6dc", [1, "feed the dancers $2"], [0.7, "hands not included"]],
    snack: ["#a81c3c", "#fff6dc", [1, "fried gator bites"], [0.62, "formerly the understudies"]], class: ["#f7c9d8", "#7a1438", [1, "beginner ballet"], [0.6, "bring your own leg warmers."], [0.6, "and legs."]],
    lost: ["#f4f1e6", "#1d3f6a", [1, "lost and found"], [0.7, "mostly lefts"]], shoes: ["#f7c9d8", "#7a1438", [1, "toe shoes"], [0.7, "toes sold separately"]], tall: ["#1d3f6a", "#fff6dc", [0.8, "you must be this tall"], [0.8, "to not look like lunch"]],
    box: ["#3a0710", "#ffd76a", [1, "box office"], [0.6, "in the mouth. it's fine."]], clap: ["#f4f1e6", "#a81c3c", [0.9, "please clap quietly"], [0.6, "they think it's a splash"]], pose: ["#17301a", "#ffd0e0", [0.9, "photos with the dancers"], [0.6, "one per arm"]] };
  function sheet() {
    const k = 0.75; return TEX.canvas(SHEET[0] * k, SHEET[1] * k, g => {      // as big as the phone's got room for
      g.scale(k, k); g.textAlign = "center"; g.textBaseline = "middle";
      for (const c in CELL) {
        const [x, y, w, h] = CELL[c], [bg, ink, ...l] = SAYS[c], F = f => `800 ${f}px "Barlow Condensed", "Arial Narrow", sans-serif`, e = Math.round(h / 20) + 1; g.fillStyle = ink; g.fillRect(x, y, w, h); g.fillStyle = bg; g.fillRect(x + e, y + e, w - 2 * e, h - 2 * e); g.fillStyle = ink;
        const all = l.reduce((s, q) => s + q[0], 0), room = h - e * 4; let at = y + e * 2; for (const [s, t] of l) { const tall = room * s / all; let f = tall * 1.02; g.font = F(f); const wide = g.measureText(t).width, max = w - e * 6; if (wide > max) g.font = F(f = f * max / wide); g.fillText(t, x + w / 2, at + tall / 2 + f * 0.05); at += tall; }
      }
    });
  }

  // ---------------------------------------------------------------- the gator you walk into
  // down the middle of it: s is meters from the nose. it lies straight, then the tail swings off. tools/gators.py has the same numbers
  const SPINE = (() => { const l = []; let x = -1888, y = 1612; for (let i = 0; i <= 150; i++) { const k = i * 0.5, a = k < 40 ? 0 : -0.85 * Math.sin(Math.min(1, (k - 40) / 30) * Math.PI * 1.25); l.push([x, y, a]); x += Math.cos(a) * 0.5; y += Math.sin(a) * 0.5; } return l; })();
  const on = (s, side, h) => { const k = clamp(s * 2, 0, 149.9), i = k | 0, f = k - i, A = SPINE[i], B = SPINE[i + 1], a = lerp(A[2], B[2], f); return [lerp(A[0], B[0], f) - Math.sin(a) * side, h, lerp(A[1], B[1], f) + Math.cos(a) * side]; };
  // [s, half as wide as it is there, how tall]
  const BODY = [[11.6, 4.3, 5.7], [15, 4.6, 6.4], [18, 4.2, 6.1], [22, 6, 7.4], [28, 7.1, 8.4], [33, 7, 8.2], [37, 6, 7.2], [41, 4.6, 5.8], [46, 3.6, 4.6], [52, 2.6, 3.5], [58, 1.8, 2.5], [64, 1, 1.5], [69, 0.35, 0.6]];
  const girth = s => { let i = 0; while (i < BODY.length - 2 && BODY[i + 1][0] < s) i++; const A = BODY[i], B = BODY[i + 1], t = clamp((s - A[0]) / (B[0] - A[0]), 0, 1), k = t * t * (3 - 2 * t); return [lerp(A[1], B[1], k), lerp(A[2], B[2], k)]; };
  const JAW = 12, OPEN = 0.4, jaw = (q, side, y) => { const d = JAW - q; return on(JAW - d * Math.cos(OPEN) - y * Math.sin(OPEN) * 0.6, side, 3.7 + d * Math.sin(OPEN) + y * Math.cos(OPEN)); };      // the top one. q from the nose, y up from the roof of its mouth
  const snout = q => lerp(2.5, 4.3, clamp((q - 3) / 9, 0, 1)) * Math.min(1, Math.sqrt((q + 0.02) / 1.5)) + 0.35 * Math.max(0, 1 - Math.abs(q - 1.6) / 1.6);

  // props: what they look like. they're all things you can run over
  const KINDS = ["pitfence", "velvet", "barre", "cutout", "gnome"];
  Object.assign(window.YARD_BUILD, {
    pitfence(m) { const w = C(0.92, 0.9, 0.86), p = C(0.9, 0.36, 0.56); for (const x of [-1.2, 1.2]) m.box(x, 0, 0, 0.12, 1.35, 0.12, w); for (const y of [0.25, 0.95]) m.box(0, y, 0, 2.4, 0.09, 0.05, p); for (let i = 0; i < 9; i++) m.box(-0.98 + i * 0.245, 0.06, -0.04, 0.11, 1.1 + (i % 2 ? 0.1 : 0), 0.03, w); },
    velvet(m) { const g = C(0.86, 0.6, 0.16), r = C(0.55, 0.03, 0.06); for (const x of [-0.95, 0.95]) { m.cyl(x, 0.03, 0, 0.17, 0.06, "y", g, 10); m.cyl(x, 0.5, 0, 0.03, 0.95, "y", g, 6); m.blob(x, 1.02, 0, 0.07, g, 0, 1, 0); } for (let i = 0; i < 8; i++) { const a = -0.95 + i * 0.2375, d = v => 0.88 - 0.3 * Math.sin((v + 0.95) / 1.9 * Math.PI), y = (d(a) + d(a + 0.2375)) / 2; m.box(a + 0.119, y - 0.035, 0, 0.25, 0.07, 0.07, r); } },
    barre(m) { const w = C(0.6, 0.42, 0.26), g = C(0.7, 0.76, 0.8); m.box(0, 0.2, 0.12, 3, 2.1, 0.07, w); m.box(0, 0.3, 0.075, 2.8, 1.9, 0.03, g); for (const x of [-1.4, 1.4]) { m.box(x, 0, 0.1, 0.1, 0.4, 0.7, w); m.box(x, 0.8, -0.1, 0.06, 0.06, 0.4, w); } m.cyl(0, 0.86, -0.28, 0.035, 3, "x", w, 6); },
    // stick your face in it. that's a gator's mouth. that's the joke
    cutout(m) { const g = C(0.2, 0.42, 0.14), p = C(0.95, 0.45, 0.65), w = C(0.95, 0.93, 0.88); m.box(0, 0, 0.05, 1.7, 2.2, 0.04, C(0.55, 0.75, 0.86)); for (const x of [-0.7, 0.7]) m.box(x, 0, 0.4, 0.07, 1.2, 0.7, C(0.5, 0.36, 0.22)); m.box(0, 0.1, 0, 0.5, 1.2, 0.05, g); m.box(0, 0.72, -0.03, 1.3, 0.24, 0.05, p); m.box(0, 0.62, -0.03, 1.05, 0.12, 0.05, C(1, 0.62, 0.78)); m.box(0, 1.3, 0, 0.85, 0.16, 0.05, g); m.box(0, 1.86, 0, 0.85, 0.22, 0.05, g); for (const x of [-0.42, 0.42]) m.box(x, 1.3, 0, 0.12, 0.7, 0.05, g); m.box(0, 1.46, 0.02, 0.76, 0.4, 0.03, C(0.03, 0.02, 0.03)); for (let i = 0; i < 6; i++) { m.box(-0.3 + i * 0.12, 1.76, -0.035, 0.06, 0.1, 0.02, w); m.box(-0.24 + i * 0.1, 1.46, -0.035, 0.05, 0.08, 0.02, w); } for (const x of [-0.24, 0.24]) { m.box(x, 2.04, -0.02, 0.2, 0.18, 0.05, w); m.box(x, 2.07, -0.05, 0.07, 0.11, 0.02, C(0.02, 0.02, 0.02)); } for (const s of [-1, 1]) m.box(s * 0.4, 0.95, -0.01, 0.4, 0.1, 0.04, g); },
    // a garden gnome, except it's half gone
    gnome(m) { m.cyl(0, 0.16, 0, 0.17, 0.32, "y", C(0.2, 0.34, 0.7), 8, 0.12); m.blob(0, 0.42, 0, 0.13, C(0.86, 0.6, 0.46), 0, 1, 0); m.cyl(0, 0.7, 0, 0.14, 0.4, "y", C(0.75, 0.08, 0.06), 8, 0.01); m.blob(0, 0.33, -0.09, 0.1, C(0.92, 0.92, 0.9), 0, 1.2, 0); m.box(0.17, 0.2, 0, 0.06, 0.05, 0.06, C(0.8, 0.1, 0.08)); },
  });

  let gaps = [];      // panels somebody knocked down
  function place(c, prop) {
    if (c.i !== -8 || c.j !== 6) return; const put = (k, x, y, a, col = 0xffffff, s = 1) => { prop(k, x, y, 0, a, col); const p = c.props[c.props.length - 1]; p.s = s; return p; }; gaps = [];
    { const [a, b] = BANK, P = t => [AT[0] + a * Math.cos(t), AT[1] + b * Math.sin(t)]; let t = 0.42; while (t < TAU + 0.42) { const p = P(t); let e = t; while (Math.hypot(P(e)[0] - p[0], P(e)[1] - p[1]) < 2.42) e += 0.002; const q = P(e), x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2; t = e; if (Math.abs(x + 1857) < 2.3 || x > -1828 && Math.abs(y - AT[1]) < 11.4) continue; gaps.push(put("pitfence", x, y, Math.atan2(q[1] - p[1], q[0] - p[0]))); } }
    for (let i = 0; i < 4; i++) for (const k of [-1, 1]) put("velvet", -1896.6 + i * 2.1, 1612 + k * 2.2, 0);
    put("barre", -1814, 1646.6, 0); put("cutout", -1890, 1632.4, -Math.PI / 2 - 0.4); put("cutout", -1887.2, 1630.6, -0.5); for (const [x, y] of [[-1880.2, 1650], [-1868, 1646.2], [-1845, 1644], [-1819.4, 1643.5]]) put("gnome", x, y, x);
    for (const [x, y, a] of [[-1873, 1659, 0.5], [-1862, 1688, 1.7], [-1847, 1647.6, 1.2]]) put("logs", x, y, a); for (const [x, y] of [[-1893, 1649], [-1893, 1652], [-1890.6, 1650.5]]) put("table", x, y, 0.3 * x, 0xd8a0b4); for (const [x, y] of [[-1891.8, 1637], [-1880.6, 1648], [-1862, 1633.6], [-1826, 1634.4]]) put("bin", x, y, 0, 0x2a5a34);
    for (const [x, y, s] of [[-1899, 1600, 1.1], [-1899, 1625, 1], [-1893, 1590, 0.9], [-1876, 1702, 1.1], [-1836, 1698, 1], [-1814, 1652, 0.8], [-1868, 1594, 1.1], [-1842, 1592, 1], [-1940, 1548, 1.1], [-1930, 1684, 1]]) c.trees.push({ k: "palm", x, y, a: x, s, col: [0.25, 0.35, 0.12] });
    c.autoSpots = c.autoSpots || []; for (const [x, y, a, t] of [[-1903, 1562, -1], [-1903, 1571, -1], [-1903, 1580, -1], [-1920, 1566, 1], [-1920, 1575, 1], [-1920, 1587, 1, "van"], [-1903, 1640, -1], [-1903, 1646, -1], [-1903, 1658, -1], [-1920, 1636, 1], [-1920, 1648, 1], [-1920, 1660, 1, "bus"]]) c.autoSpots.unshift({ x, y, a: a * Math.PI / 2, t, used: false });
    const lamp = (x, y, z, wall, rgb) => c.lamps.push({ x, y, z, wall, lot: 1, rgb }); lamp(-1884, 1612, 4, 13, [2.6, 0.9, 0.7]); lamp(-1893, 1612, 7, 18, [1.9, 1.3, 1.2]); lamp(-1876, 1601, 7, 20, [1.2, 1.7, 1]); lamp(-1858, 1623, 8, 22, [1.9, 1, 1.4]); lamp(-1829.5, 1663, 5.8, 13, [2.6, 1.5, 1.9]); lamp(-1829.5, 1673, 5.8, 13, [2.6, 1.5, 1.9]); lamp(-1838, 1668, 7, 20, [1.5, 1.1, 1.7]); lamp(-1862, 1660, 6, 22, [1.3, 1.1, 0.8]); lamp(-1885, 1637, 3, 13, [1.6, 1.3, 0.8]); lamp(-1814, 1638, 4, 12, [2, 1.1, 1.5]);
    const L = c.strings = c.strings || []; let n = 0; const bulb = (x, y, z, col, spill = 0) => L.push({ x, y, z, size: 0.16, c: col, spill, i: n++ });
    for (let i = 0; i <= 24; i++) bulb(-1826.7, 1657.6 + i * 0.866, 6.35, i % 2 ? [1, 0.75, 0.3] : [1, 0.3, 0.55]); for (let i = 0; i < 9; i++) bulb(-1833.4, 1659.4 + i * 2.15, 1.15, [1, 0.8, 0.45], i % 3 === 1 ? 5 : 0);
  }

  // ---------------------------------------------------------------- what's built. T is the toolbox from builds.js, it hangs things on a wall
  function build(T) {
    const { loose, floor, kit, bump, post, lean, band, at, box, walls, bucket, flat, plain, slab, beam, CELL: K } = T;
    // a wall that isn't there: its middle, and which way it looks. u runs to your right when you're looking at it
    const face = (x, y, nx, ny) => ({ x, y, nx, ny, ux: -ny, uy: nx, a: Math.atan2(nx, -ny), l: 0, res: [] });
    function sign(E, k, u, y0, w, d, h = w * CELL[k][3] / CELL[k][2]) { const [x, y, cw, ch] = CELL[k], e = 1.5, u0 = (x + e) / SHEET[0], u1 = (x + cw - e) / SHEET[0], v1 = 1 - (y + e) / SHEET[1], v0 = 1 - (y + ch - e) / SHEET[1], P = (i, j, a, b) => { const q = at(E, u - i * w / 2, d + 0.02); return [q[0], y0 + j * h, q[1], a, b]; }; bucket("dance").quad(P(-1, 0, u0, v0), P(1, 0, u1, v0), P(1, 1, u1, v1), P(-1, 1, u0, v1), [E.nx, 0, E.ny], [1, 1, 1]); return h; }
    // on two legs, so it falls over like anything else
    function stand(k, x, y, a, w, y0, back) { const E = face(x, y, Math.sin(a), -Math.cos(a)), h = w * CELL[k][3] / CELL[k][2]; loose("sign", x, y, a, w / 2, 0.08, y0 + h, () => { bump(E, -w / 2 - 0.05, w / 2 + 0.05, y0 - 0.05, y0 + h + 0.05, -0.05, 0.02, WOOD); sign(E, k, 0, y0, w, 0.02); if (back) sign(face(x, y, -E.nx, -E.ny), back, 0, y0, w, 0.07); for (const u of [-0.42, 0.42]) post(E, u * w, -0.1, 0, y0 + h * 0.8, 0.09, WOOD); }, { keep: 0.93, hard: 1 }); }
    // puts something sculpted in the block. pal is the colors, and the sculpting picks them by number
    function set(m, mat, pal) { const b = bucket(mat), p = m.p, n = m.n; for (let i = 0; i < p.length; i += 3) { b.pos.push(p[i], p[i + 1], p[i + 2]); b.nor.push(n[i], n[i + 1], n[i + 2]); b.uv.push(plain[0], plain[1]); b.col.push(...pal[m.a[i / 3]]); } }

    return {
      gatorhall(b, S) {
        const m = new Sculpt(), skirt = new Sculpt(), pal = [GREEN, DARK, BELLY, PINK, HOT, WHITE, BLACK, GOLD, RED, [0.9, 0.3, 0.36], [0.27, 0.52, 0.18], [0.5, 0.2, 0.62]];
        const ring = (s, t) => { const [w, h] = girth(s), c = Math.cos(t * Math.PI), q = Math.sin(t * Math.PI); return on(s, Math.sign(c) * Math.abs(c) ** 0.75 * w * (0.86 + 0.14 * Math.min(1, q * 3)), q ** 0.72 * h); };
        m.surf(18, 46, (u, v) => ring(11.6 + v * 57.4, u), (u, v) => { const k = Math.abs(u - 0.5); return k > 0.43 ? 2 : k > 0.36 ? 10 : (Math.floor(v * 46) % 6 < 2 && k < 0.3) || k < 0.09 ? 1 : 0; }, { mid: j => on(11.6 + j / 46 * 57.4, 0, 0) });
        // two rows of plates down the back that turn into one on the tail
        for (let s = 19; s < 67; s += 1.45) for (const e of s < 47 ? [-0.62, 0.62] : [0]) { if (s > 24.6 && s < 33.4) continue; const [w, h] = girth(s), x = e * w * 0.6, H = h - Math.abs(e) * 0.5, r = 0.25 + w * 0.07, up = 0.4 + w * 0.12, tip = on(s + r, x, H + up), q = [on(s - r, x, H - 0.1), on(s, x + r * 0.55, H - 0.15), on(s + r * 1.2, x, H - 0.1), on(s, x - r * 0.55, H - 0.15)]; for (let i = 0; i < 4; i++) { const A = q[i], B = q[(i + 1) % 4], N = [(A[0] + B[0]) / 2 - on(s, x, 0)[0], 0.5, (A[2] + B[2]) / 2 - on(s, x, 0)[2]], l = Math.hypot(...N), n = N.map(v => v / l), o = [(B[1] - A[1]) * (tip[2] - A[2]) - (B[2] - A[2]) * (tip[1] - A[1]), (B[2] - A[2]) * (tip[0] - A[0]) - (B[0] - A[0]) * (tip[2] - A[2]), (B[0] - A[0]) * (tip[1] - A[1]) - (B[1] - A[1]) * (tip[0] - A[0])]; o[0] * n[0] + o[1] * n[1] + o[2] * n[2] > 0 ? m.tri(A, B, tip, n, n, n, 1) : m.tri(A, tip, B, n, n, n, 1); } }
        // the top jaw, propped open. the roof of its mouth is red and so is the lipstick
        m.surf(14, 16, (u, v) => { const q = v * JAW, w = snout(q), t = lerp(0.9, 2.3, v * v) * Math.min(1, Math.sqrt(v * 9 + 0.03)) + 0.75 * Math.max(0, 1 - Math.abs(q - 1.3) / 1.2), c = Math.cos(u * Math.PI), s = Math.sin(u * Math.PI); return jaw(q, Math.sign(c) * Math.abs(c) ** 0.6 * w, s ** 0.6 * t); }, u => Math.abs(u - 0.5) > 0.43 ? 8 : Math.abs(u - 0.5) < 0.15 ? 1 : 0, { mid: j => jaw(j / 16 * JAW, 0, -0.4) });
        m.surf(4, 12, (u, v) => { const q = v * JAW; return jaw(q, (u * 2 - 1) * snout(q), 0.35 * Math.sin(u * Math.PI)); }, () => 9, { mid: j => jaw(j / 12 * JAW, 0, 9) });
        for (const k of [-1, 1]) { m.ball(...jaw(1.1, k * 1.0, 1.05), 0.55, 0.42, 0.5, 1, 8, 5); m.surf(1, 6, (u, v) => { const q = lerp(8, JAW, v), w = snout(q); return u ? jaw(q, k * w, 0.05) : on(q, k * w, lerp(0.4, 2.2, v)); }, () => 9, {}); }      // and the skin in the corners
        // teeth. one of them's gold
        const tooth = (g, f, q, side, len, tag) => g.tube([f(q, side, 0), f(q, side * 1.02, -len * 0.55), f(q, side * 0.98, -len)], [0.3, 0.22, 0.02], 6, tag, { cap: false }); for (let i = 0; i < 9; i++) for (const k of [-1, 1]) { const q = 0.9 + i * 1.12; tooth(m, jaw, q, k * (snout(q) - 0.22), i === 1 || i === 4 ? 1.5 : 0.95, i === 4 && k > 0 ? 7 : 5); } for (const k of [-0.9, 0, 0.9]) tooth(m, jaw, 0.35, k, 0.8, 5);
        // the bottom jaw's the porch. the tongue's the red carpet
        m.surf(10, 14, (u, v) => { const q = v * 12.6, w = snout(q) + 0.15, c = u * 2 - 1; return on(q, c * w, 0.13 + (Math.abs(c) > 0.85 && q > 0.4 ? 0.34 : 0)); }, u => Math.abs(u - 0.5) > 0.4 ? 10 : 9, { mid: () => [-1882, -9, 1612] }); m.surf(6, 14, (u, v) => { const q = -5.6 + v * 18, w = 1.35 * Math.min(1, Math.sqrt(v * 8 + 0.05)); return [q - 1888, 0.17 + 0.05 * Math.sin(u * Math.PI) + (v < 0.99 ? 0 : 0), 1612 + (u * 2 - 1) * w]; }, () => 8, { mid: () => [-1882, -9, 1612] });
        { const q = [0.4, 1.6, 3, 6, 9, 12.6], e = k => q.map(s => { const p = on(s, k * snout(s) * 0.85, 0); return [p[0], p[2]]; }); floor([...e(-1), ...e(1).reverse()].flat(), 0, 0.13); floor([-1893, 1610.7, -1875.7, 1610.7, -1875.7, 1613.3, -1893, 1613.3], 0, 0.2); }      // those two are bent by hand, so say where you stand on them
        for (let i = 0; i < 7; i++) for (const k of [-1, 1]) { const q = 2.2 + i * 1.3, p = on(q, k * (snout(q) - 0.05), 0); loose("tooth", p[0], p[2], 0, 0.28, 0.28, 1.3, () => { const t = new Sculpt(); t.tube([[p[0], 0.4, p[2]], [p[0], 0.95, p[2] + k * 0.04], [p[0], 1.45, p[2]]], [0.29, 0.21, 0.02], 6, 0, { cap: false }); set(t, "kit", [WHITE]); }, { keep: 0.95, hard: 1.5, col: [0.8, 0.8, 0.76] }); }
        // eyes, with lashes, because it's a performance
        for (const k of [-1, 1]) { const [x, , z] = on(14.2, k * 2.35, 0), y = 6.35; m.ball(x + 0.25, y, z, 1.35, 1.3, 1.25, 0, 14, 9); m.ball(x - 0.28, y + 0.12, z + k * 0.18, 1.12, 1.05, 1.08, 5, 14, 9); m.ball(x - 1.02, y + 0.18, z + k * 0.42, 0.42, 0.72, 0.32, 6, 8, 6); m.ball(x + 0.05, y + 0.5, z + k * 0.1, 1.3, 0.98, 1.25, 11, 14, 7); for (let i = 0; i < 6; i++) { const a = -1 + i * 0.4, bx = x - 0.95 + Math.abs(a) * 0.35, bz = z + k * 0.15 + a * 1.1; m.tube([[bx, y + 0.72, bz], [bx - 0.62, y + 1.0, bz + a * 0.32], [bx - 0.9, y + 1.55, bz + a * 0.6]], [0.1, 0.075, 0.02], 4, 6, { cap: false }); } }
        // a bow you can see from the interstate
        { const p = on(17.6, 0, 6.7), F = (s, k) => (u, v) => { const a = u * TAU, r = Math.sin(Math.min(1, v * 1.08) * Math.PI * 0.62) ** 0.8; return [p[0] + Math.cos(a) * r * 1.0 * s, p[1] + 0.5 + Math.sin(a) * r * 1.35 + v * 0.9, p[2] + k * (0.3 + v * 3.3)]; }; for (const k of [-1, 1]) { m.surf(12, 7, F(1, k), (u, v) => v > 0.86 ? 4 : 3, { wrap: 1, mid: j => [p[0], p[1] + 0.5 + j / 7 * 0.9, p[2] + k * (0.3 + j / 7 * 3.3)] }); m.surf(3, 5, (u, v) => [p[0] + 0.8 + v * 2.2, p[1] + 0.4 - v * v * 0.5 + 0.25, p[2] + k * (0.3 + v * 1.7 + (u - 0.5) * (0.8 + v * 0.9))], () => 4, { mid: () => [p[0], -9, p[2]] }); } m.ball(p[0], p[1] + 0.6, p[2], 0.8, 0.85, 0.75, 4, 10, 7); }
        // the tutu
        for (const [k, r, tag, s0] of [[-1, 4.3, 0, 27.6], [-0.45, 4.9, 1, 28.4], [0.15, 5.1, 2, 29], [0.7, 4.8, 1, 29.6], [1.25, 4.2, 0, 30.4]]) skirt.surf(76, 4, (u, v) => { const [w, h] = girth(s0), t = lerp(-0.02, 1.02, u), c = Math.cos(t * Math.PI), q = Math.max(0, Math.sin(t * Math.PI)), f = Math.sin(u * 76 * Math.PI / 2 + k * 2) * v * 0.55, R = 0.1 + v * r + f * 0.25; return on(s0 + k * v * 3.4 + f, Math.sign(c) * Math.abs(c) ** 0.75 * (w + R), Math.max(0.1, q ** 0.72 * (h + R * 0.8) - v * v * 0.8)); }, (u, v) => v > 0.75 ? 3 : tag, { mid: () => on(s0 - k * 30, 0, 2) });
        m.surf(20, 2, (u, v) => { const p = ring(27.2 + v * 3.8, u), c = on(27.2 + v * 3.8, 0, 0); return [p[0], p[1] * 1.03 + 0.05, c[2] + (p[2] - c[2]) * 1.03]; }, () => 4, { mid: () => on(29, 0, 0) });
        set(skirt, "tarp", [[0.95, 0.36, 0.58], [1.1, 0.5, 0.72], [1.2, 0.68, 0.84], [1.25, 0.95, 1.05]]);
        // back feet in slippers, front ones up like somebody's going to catch it
        for (const k of [-1, 1]) {
          const P = (l, r, n, t) => m.tube(BONES.curve(l.map(([s, d, h]) => on(s, k * d, h)), 8), r, n, t); P([[37, 5, 3.4], [38.6, 7.8, 3.6], [36.4, 9.4, 1.5], [35, 9.7, 0.7]], [2.1, 1.7, 1, 0.75], 9, 0); m.ball(...on(33.6, k * 9.8, 0.55), 2, 0.78, 0.95, 3, 12, 7); m.surf(10, 1, (u, v) => { const a = u * TAU, c = on(35.3 + v * 0.7, k * 9.62, 0.95 + v * 0.5); return [c[0] + Math.cos(a) * 0.35, c[1] + Math.sin(a) * 0.95, c[2] + Math.sin(a + 1.57) * 0.95]; }, () => 4, { wrap: 1 }); solid(...at2(33.8, k * 9.8), 1.7, 0.85);
          P([[20.5, 4.4, 3.6], [19.2, 7.6, 3.4], [17.6, 9.4, 5.4], [16.6, 9.2, 8.2]], [1.5, 1.15, 0.8, 0.5], 9, 0); m.ball(...on(16.4, k * 9, 8.7), 0.62, 0.8, 0.55, 0, 8, 6); for (let i = 0; i < 4; i++) m.tube([on(16.4, k * 9, 8.9), on(15.9 + i * 0.35, k * (8.5 - i * 0.12), 9.9 + (i % 2) * 0.12)], [0.2, 0.05], 5, 2, { cap: false }); m.tube([0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => { const a = i / 8 * TAU, c = on(16.9, k * 9.28, 7.5); return [c[0] + Math.cos(a) * 0.72, c[1] + Math.sin(a) * 0.1, c[2] + Math.sin(a) * 0.72]; }), 0.2, 5, 4, { cap: false });
        }
        set(m, "kit", pal);
        // way in the back of the throat there's a door
        { const E = face(-1876.45, 1612, -1, 0); slab(E, [[-4.1, 0], [-4.3, 2.6], [-3.4, 4.6], [-1.6, 5.6], [1.6, 5.6], [3.4, 4.6], [4.3, 2.6], [4.1, 0]], -0.3, 0, [0.34, 0.05, 0.08]); kit(E, -1.1, 1.1, 0.14, 2.6, 0.06, K.shopdoor); bump(E, -1.35, 1.35, 2.6, 2.8, 0, 0.14, GOLD); for (const u of [-1.23, 1.23]) bump(E, u - 0.12, u + 0.12, 0.14, 2.6, 0, 0.14, GOLD); sign(E, "box", 0, 2.92, 3, 0.05); for (const k of [-1, 1]) { kit(E, k * 2.5 - 0.7, k * 2.5 + 0.7, 1.1, 2.3, 0.05, K.wide, [1.4, 1.2, 0.8], 2); bump(E, k * 2.5 - 0.8, k * 2.5 + 0.8, 0.95, 1.1, 0, 0.4, GOLD); } }
        // and that's the way out. nobody thought about where the way out was going to be
        { const p = on(45, 3.55, 0), q = on(46, 3.4, 0), a = Math.atan2(q[2] - p[2], q[0] - p[0]), E = face(p[0], p[2], -Math.sin(a), Math.cos(a)); bump(E, -1, 1, 0, 2.7, -1.5, 0.35, CREAM); kit(E, -0.6, 0.6, 0.05, 2.15, 0.38, K.steel, PINK); sign(E, "tail", 0, 2.35, 2.6, 0.4); lean(E, -1.5, 1.5, -1.2, 3.5, 1.1, 3.05, "metal", PINK, WHITE); }
        // what's standing around out front
        stand("days", -1900.4, 1604.4, -Math.PI / 2, 2.4, 0.9, "tall"); stand("class", -1822, 1633.4, Math.PI, 2.2, 0.8, "class"); stand("feed", -1861.4, 1643.6, 0, 2.2, 0.7, "lost"); stand("pose", -1884.4, 1628.6, -Math.PI / 4, 2, 0.7, "shoes"); stand("clap", -1880.4, 1652.6, -Math.PI / 2, 2, 0.6, "clap"); stand("shoes", -1868, 1640, Math.PI, 2, 0.7, "lost");
        // the boardwalk. planks, and rails that'll hold you right up until they don't
        for (let i = 0; i < 74; i++) { const y = 1650 + i * 0.49, k = 0.75 + (i * 7 % 5) * 0.09; box(-1857, 0.085, y, 3.1, 0.05, 0.42, 0, "kit", [WOOD[0] * k, WOOD[1] * k, WOOD[2] * k]); }
        for (const k of [-1, 1]) for (let i = 0; i < 12; i++) { const x = -1857 + k * 1.52, y = 1651.4 + i * 3; loose("rail", x, y + 1.5, Math.PI / 2, 1.5, 0.05, 1.05, () => { const w = [0.95, 0.93, 0.88]; box(x, 0, y + 0.06, 0.12, 1.1, 0.12, 0, "kit", w); box(x, 0.98, y + 1.5, 0.1, 0.07, 3, 0, "kit", PINK); box(x, 0.52, y + 1.5, 0.06, 0.07, 3, 0, "kit", w); }, { keep: 0.94, hard: 1, col: [0.7, 0.7, 0.66] }); }
        // the good seats. they're good because you can still leave
        for (let j = 0; j < 3; j++) { const y = 1659 + j * 8.8; loose("bleachers", -1883.6, y, 0, 2.2, 4.2, 2.6, () => { for (let i = 0; i < 5; i++) { box(-1881.9 - i * 0.85, 0, y, 0.85, 0.4 + i * 0.45, 8.4, 0, "metal", [0.72, 0.74, 0.76]); box(-1882 - i * 0.85, 0.4 + i * 0.45, y, 0.36, 0.06, 8.4, 0, "kit", i % 2 ? WHITE : PINK); } }, { keep: 0.5, hard: 6 }); } { const E = face(-1881.44, 1667.8, 1, 0); }
        for (const y of [1654.2, 1690]) stand("bite", -1880.2, y, Math.PI / 2 * (y < 1660 ? 1 : 1), 2.4, 0.5);
        function at2(s, d) { const p = on(s, d, 0); return [p[0], p[2]]; } function solid(x, y, hw, hl) { T.K.solid(x, y, hw, hl, 0, 0, 1.4); }
      },

      // the stage. it faces the bleachers, with the pit in between, so that's where you land if you can't dance
      recital(b, S) {
        const h = b.h, x0 = -1826, y0 = 1668, E = face(x0, y0, -1, 0), D = 7.4; walls(b.p, 0, h, "siding", [0.95, 0.62, 0.72], 3.2, 3, false); band(b.p, h - 0.4, h + 0.35, 0.1, WHITE); for (let i = 0; i < 7; i++) { const y = 1657.5 + i * 3; flat([-1826, y, -1821, y, -1821, y + 3, -1826, y + 3], [], h + 0.05, "metal", i % 2 ? WHITE : PINK); }
        box(x0 - D / 2, 0, y0, D, 1, 20, 0, "kit", [0.42, 0.3, 0.2]); for (let i = 0; i < 20; i++) { const k = 0.85 + (i * 7 % 4) * 0.08; box(x0 - D / 2, 1, y0 - 9.5 + i, D, 0.02, 0.97, 0, "kit", [0.78 * k, 0.52 * k, 0.3 * k]); }
        const m = new Sculpt(); for (const k of [-1, 1]) m.surf(34, 3, (u, v) => { const y = y0 + k * lerp(4.4 + v * v * 0 + (1 - v) * 1.1 * Math.sin(v * Math.PI) * -1, 9.6, u); return [x0 - 0.55 + Math.sin(u * 40) * 0.17, lerp(1.02, 6.2, v), y]; }, u => Math.sin(u * 40) > 0.2 ? 0 : 1, { mid: () => [0, 3, y0] }); m.surf(60, 4, (u, v) => { const e = Math.abs(Math.sin(u * 7 * Math.PI)); return [x0 - 0.8 + Math.sin(u * 90) * 0.08, 6.3 - v * (0.7 + e * 0.75), y0 + (u * 2 - 1) * 9.7]; }, (u, v) => v > 0.8 ? 2 : 0, { mid: () => [0, 3, y0] }); set(m, "tarp", [[0.6, 0.03, 0.06], [0.4, 0.015, 0.035], GOLD]);
        bump(E, -4.6, 4.6, 1, 6.2, 0, 0.08, [0.07, 0.12, 0.3]); { const g = new Sculpt(); g.surf(20, 2, (u, v) => [x0 - 0.12, 4.6 + Math.sin(u * TAU) * 1.05 * v, y0 - 1.9 + Math.cos(u * TAU) * 1.05 * v], () => 0, { mid: () => [0, 4, y0] }); for (let i = 0; i < 9; i++) g.surf(6, 1, (u, v) => [x0 - 0.14, 5.4 - (i * 5 % 7) * 0.32 + Math.sin(u * TAU) * 0.07 * v, y0 - 4 + i + Math.cos(u * TAU) * 0.07 * v], () => 0, { mid: () => [0, 4, y0] }); for (let i = 0; i < 3; i++) { const z = y0 - 2.6 + i * 2.9; g.tube(BONES.curve([[x0 - 0.35, 1.5, z - 0.7], [x0 - 0.35, 2.2, z - 0.8], [x0 - 0.35, 2.6, z - 0.4], [x0 - 0.35, 2.4, z - 0.05]], 6), [0.17, 0.12, 0.13, 0.1], 6, 1); g.ball(x0 - 0.35, 1.42, z, 0.16, 0.42, 0.9, 1, 10, 6); g.tube([[x0 - 0.35, 2.42, z], [x0 - 0.35, 2.36, z + 0.75]], [0.13, 0.07], 5, 2); } set(g, "kit", [[3.4, 3.1, 2.2], WHITE, GREEN]); }      // plywood swans. somebody put the wrong mouths on them
        for (const u of [-10.05, 10.05]) { bump(E, u - 0.45, u + 0.45, 0, 7.6, 0, 1.1, CREAM); bump(E, u - 0.6, u + 0.6, 7.6, 7.9, -0.1, 1.25, GOLD); bump(E, u - 0.6, u + 0.6, 1, 1.3, 0, 1.25, GOLD); } bump(E, -10.5, 10.5, 6.2, 8.3, 0.1, 0.95, CREAM); bump(E, -10.7, 10.7, 8.3, 8.6, 0, 1.15, GOLD); bump(E, -10.5, 10.5, 6.12, 6.26, 0.1, 1, GOLD); sign(E, "stage", 0, 6.36, 14.6, 0.96);
        for (let i = 0; i < 9; i++) bump(E, -8.8 + i * 2.15 - 0.2, -8.4 + i * 2.15 + 0.1, 1.02, 1.2, D - 0.3, D - 0.05, BLACK);
      },

      snackshack(b, S) {
        const h = b.h; walls(b.p, 0, h, "siding", CREAM, 3.2, 1, false); flat(b.p, [], h, "metal", PINK); for (const E of S.Es) { const n = Math.round(E.l); for (let i = 0; i < n; i += 2) bump(E, i * E.l / n, (i + 1) * E.l / n, 0, h, 0, 0.03, PINK); lean(E, -0.3, E.l + 0.3, 0, h, 1.4, h - 0.55, "metal", [1.2, 0.5, 0.7], WHITE); }
        for (const [nx, ny, o] of [[-1, 0, 3.2], [0, -1, 2.6]]) { const E = S.Es.reduce((a, e) => e.nx * nx + e.ny * ny > a.nx * nx + a.ny * ny ? e : a), c = E.l / 2; bump(E, c - o / 2, c + o / 2, 1.05, 2.35, 0, 0.06, [0.05, 0.045, 0.04]); bump(E, c - o / 2 - 0.1, c + o / 2 + 0.1, 0.92, 1.05, 0, 0.4, WHITE); sign(E, "snack", c, 3.05, 4, 1.5); post(E, c - 1.2, 1.4, 2.6, 3.3, 0.08, WHITE); post(E, c + 1.2, 1.4, 2.6, 3.3, 0.08, WHITE); }
      },

      // one ad for each direction. neither one's a good sign
      billboard(b, S) {
        const n = nearestRoad(b.cx, b.cy, 90, false, 0), s = n && n.s, L = s ? Math.hypot(s.bx - s.ax, s.by - s.ay) : 1, nx = s ? (s.bx - s.ax) / L : 1, ny = s ? (s.by - s.ay) / L : 0, E = face(b.cx, b.cy, nx, ny), w = 14, y0 = 8;
        loose("billboard", b.cx, b.cy, E.a, w / 2, 0.4, y0 + 5.4, () => { bump(E, -w / 2 - 0.15, w / 2 + 0.15, y0 - 0.15, y0 + 5.4, -0.3, 0.3, IRON); sign(E, "cast", 0, y0, w, 0.32); sign(face(b.cx, b.cy, -nx, -ny), "exit", 0, y0, w, 0.32); bump(E, -w / 2, w / 2, y0 - 0.32, y0 - 0.2, -1.1, 1.1, IRON); for (const u of [-4, 4]) post(E, u, 0, 0, y0, 0.5, IRON); }, { keep: 0.5, hard: 7, legs: [[-4, 0, 0.25, 0.25], [4, 0, 0.25, 0.25]] });
      },
    };
  }

  // ---------------------------------------------------------------- the dancers. gator.js makes one gator, lying down. these stand it up and dress it
  // up is how far it leans back on its tail, arms is where the front legs go: 0 as they come, 1 out to the side, 2 over its head
  function dress(kind, up, arms, skirt, crown) {
    const g = GATOR.geometry(kind), P = [...g.attributes.position.array], K = [...g.attributes.color.array], U = [...g.attributes.uv.array], I = [...g.index.array], N = 140, line = [[0.1, 0.14, 0]]; let y = 0.1, z = 0.14; const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    for (let i = 1; i <= N; i++) { const d = i * 0.01, t = up * ss(0, 0.4, d) - up * 0.95 * ss(0.56, 0.76, d); y += Math.sin(t) * 0.01; z -= Math.cos(t) * 0.01; line.push([y, z, t]); }      // its backbone, from the hips up. the head tips back level so it can see the crowd
    const bend = (x, y, z) => { const d = 0.14 - z; if (d <= 0) return [x, y, z]; const i = Math.min(N - 1, d * 100 | 0), f = Math.min(1, d * 100 - i), A = line[i], B = line[i + 1], t = lerp(A[2], B[2], f), h = y - 0.1; return [x, lerp(A[0], B[0], f) + h * Math.cos(t), lerp(A[1], B[1], f) + h * Math.sin(t)]; };
    for (let i = 0; i < P.length; i += 3) {
      let [x, y, z] = [P[i], P[i + 1], P[i + 2]]; const k = Math.sign(x), o = Math.abs(x), arm = arms && z < -0.22 && z > -0.62 && o > 0.112;
      if (skirt) { K[i] *= 1.5; K[i + 1] *= 2; K[i + 2] *= 1.3; }      // stage makeup
      if (skirt && !arm && z > -0.05 && z < 0.3 && o > 0.17 && y < 0.06) { K[i] = 0.9; K[i + 1] = 0.3; K[i + 2] = 0.5; }      // slippers
      if (arm) { const t = clamp((o - 0.112) / 0.15, 0, 1), w = (z + 0.4) * 0.45; if (arms > 1) { x = k * (0.112 + 0.17 * Math.sin(t * Math.PI * 0.86)); z = -0.42 - t * 0.56 + w * 0.3; y = 0.02 - t * 0.1 + w * 0.5; } else { x = k * (0.112 + t * 0.4); z = -0.42 - t * 0.16 + w * 0.6; y = 0.08 + (y - 0.08) * 0.3; } }
      [P[i], P[i + 1], P[i + 2]] = bend(x, y, z);
    }
    if (skirt) {
      const n = 22, ring = (z, r, k, c) => { const at = P.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = r + (i % 2 ? k : 0), p = bend(Math.cos(a) * q, 0.12 + Math.sin(a) * q * (up ? 1 : 0.9), z + (i % 2 ? k * 0.5 : 0)); P.push(...p); K.push(...c); U.push(0.01, 0.01); } return at; }, W = skirt === 2 ? [1.1, 1.08, 1.05] : [0.95, 0.36, 0.58], V = skirt === 2 ? [1.1, 0.72, 0.84] : [1.15, 0.62, 0.8];
      for (const [r, dz, c] of [[0.36, 0.02, W], [0.31, 0.075, V]]) for (const back of [0, 1]) { const a = ring(-0.06, 0.1, 0, c), b = ring(-0.06 + dz, r, 0.03, V); for (let i = 0; i < n; i++) back ? I.push(a + i, b + i, a + i + 1, a + i + 1, b + i, b + i + 1) : I.push(a + i, a + i + 1, b + i, a + i + 1, b + i + 1, b + i); }
    }
    if (crown) { const c = [1.3, 0.9, 0.2], n = 7; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, m = (a + b) / 2, R = 0.062, q = [[Math.cos(a) * R, 0.135, -0.64 + Math.sin(a) * R], [Math.cos(b) * R, 0.135, -0.64 + Math.sin(b) * R], [Math.cos(m) * R * 1.25, 0.235, -0.64 + Math.sin(m) * R * 1.25]]; for (const f of [[0, 1, 2], [0, 2, 1]]) for (const j of f) { I.push(P.length / 3); P.push(...bend(...q[j])); K.push(...c); U.push(0.01, 0.01); } } }
    const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); o.setAttribute("color", new THREE.Float32BufferAttribute(K, 3)); o.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); o.setIndex(I); o.computeVertexNormals(); g.dispose(); return o;
  }
  // name: how it's made, and the most there'll ever be. two poses each, and they switch on the beat
  const POSES = { gclay: [["cheap", 0, 0, 0], 24], gcrun: [["cheap", 0, 0, 1], 12], gcup: [["cheap", 1.32, 2, 1], 14], gcout: [["cheap", 1.22, 1, 1], 14], gcstar: [["good", 1.36, 2, 2, 1], 1], gcstar2: [["good", 1.26, 1, 2, 1], 1] };
  const models = add => { for (const k in POSES) add(k, dress(...POSES[k][0]), GATOR.material(), POSES[k][1]); };

  // ---------------------------------------------------------------- the show
  // swan lake, off a music box. tchaikovsky's been dead since 1893 so he can't stop us. [note, how many beats]
  const TUNE = [[76, 4], [69, 1], [71, 1], [72, 1], [74, 1], [76, 3], [72, 1], [76, 3], [72, 1], [76, 3], [69, 1], [72, 1], [69, 1], [65, 1], [72, 1], [69, 5], [74, 1], [72, 1], [71, 1], [76, 4], [69, 1], [71, 1], [72, 1], [74, 1], [76, 3], [72, 1], [76, 3], [72, 1], [76, 3], [69, 1], [72, 1], [69, 1], [65, 1], [72, 1], [69, 8]], BEAT = 0.29, AT_ = []; let LONG = 0; for (const [n, l] of TUNE) { AT_[LONG] = n; LONG += l; }
  const inPit = (x, y, k = 1) => ((x - AT[0]) / BANK[0]) ** 2 + ((y - AT[1]) / BANK[1]) ** 2 < k * k, wet = (x, y, k = 1) => ((x - AT[0]) / POND[0]) ** 2 + ((y - AT[1]) / POND[1]) ** 2 < k * k, walk = x => Math.abs(x + 1857) < 2.3;
  let cast = [], T = 0, last = -1, live = false, loose = null, saidBite = 0, turnUp = 0, crowd = false, look = 0; const R = Math.random;
  const spot = g => { for (let i = 0; i < 20; i++) { const x = AT[0] + (R() * 2 - 1) * 21, y = AT[1] + (R() * 2 - 1) * 14; if (wet(x, y, 0.84) && !walk(x) && x > -1857 === g.x > -1857 && x < -1844) return [x, y]; } return [g.x, g.y]; };
  function open() {
    cast = []; loose = null; crowd = false; const add = (job, x, y, a, s, o) => cast.push({ job, x, y, a, s, z: 0, hx: x, hy: y, ha: a, px: 0, pr: 0, t: R() * 9, i: cast.filter(g => g.job === job).length, vx: 0, vy: 0, vz: 0, flip: 0, cool: 0, ...o }), W = -Math.PI / 2;
    add("star", -1830.2, 1668, W, 3.5); for (let i = 0; i < 6; i++) add("corps", -1839.5 + Math.abs(i - 2.5) * 0.5, 1660.6 + i * 2.95, W, 2.7); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; add("kid", -1814 + Math.cos(a) * 2.7, 1638 + Math.sin(a) * 2.7, W + a, 0.95 + R() * 0.2); }
    for (const [x, y, s] of [[-1868, 1664, 1.7], [-1864, 1674, 1.4], [-1862, 1658, 1.9], [-1850, 1674, 1.5], [-1848, 1660, 1.75]]) add("swim", x, y, R() * TAU, s); for (const [x, y, a, s] of [[-1876, 1664, 0.6, 1.8], [-1875, 1672, 2.2, 1.45], [-1869, 1653.4, 1.2, 1.9], [-1850, 1688, 1.5, 1.6], [-1866, 1685, -1.9, 1.3], [-1843, 1649.4, 2, 1.7]]) add("sun", x, y, a, s);
  }
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // walk or swim that way. it won't go through a wall, it'll slide along it
  function head(g, x, y, v, dt, turn = 2.4) { const dx = x - g.x, dy = y - g.y, d = Math.hypot(dx, dy); g.a += clamp(wrap(Math.atan2(dx, -dy) - g.a), -turn * dt, turn * dt); const mx = Math.sin(g.a) * v * dt, my = -Math.cos(g.a) * v * dt; if (!buildingAt(g.x + mx, g.y + my)) { g.x += mx; g.y += my; } else { g.a += turn * 1.6 * dt; } g.go = v; return d; }
  // whoever's closest and still standing. everybody counts, not just you. the boardwalk's safe, that's what it's for
  function meal(g, far) { let b = null, bd = far; const try_ = p => { if (p.down || p.hidden || p.away || (p.z || 0) > 1.2) return; const d = Math.hypot(p.x - g.x, p.y - g.y) * (p === player ? 0.6 : 1); if (d < bd && (loose && g.out || inPit(p.x, p.y, 0.98) && !walk(p.x))) { bd = d; b = p; } }; if (car === player && !GAME.S.dead) try_(player); for (const p of people) if (p !== player) try_(p); return b && [b, bd]; }
  function bite(g, p, d) { if (g.cool > 0 || T < turnUp || d > 0.7 + g.s * 0.75) return; g.cool = 1.5; turnUp = T + 0.8; g.snap = 0.35; const dx = p.x - g.x, dy = p.y - g.y; SFX.snap(g.x, g.y); GAME.hurt(p, p === player ? 15 : 11, dx * 4 / d, dy * 4 / d, null); if (p === player && T > saidBite) { saidBite = T + 30; HUD.toast(["days since last incident: 0", "the dancers don't take requests", "that one's lunch. you're lunch"][R() * 3 | 0], 2.6); } }
  function wake(gap) {
    loose = [gap.x, gap.y]; HUD.toast("you let the dancers out", 3.2); SFX.hiss(gap.x, gap.y); NPC.scare(gap.x, gap.y, 60, 6); crowd && scatter();
    cast.filter(g => g.job !== "star" && g.job !== "kid" && !g.flip).sort((a, b) => Math.hypot(a.x - gap.x, a.y - gap.y) - Math.hypot(b.x - gap.x, b.y - gap.y)).slice(0, 7).forEach((g, i) => { g.out = 1; g.wait = i * 0.3; });
  }
  function scatter() { for (const p of people) if (p.fan && !p.down) { p.fan = 0; p.job = null; p.z = 0; p.x = -1889; NPC.joinWalk(p); p.walk = 1; p.flee = 5 + R() * 3; p.fx = -1; p.fy = (R() - 0.5) * 1.6; if (R() < 0.5) SFX.scream(p); } }
  function seat() { crowd = true; if (env.rain > 0.4 || env.hour < 7 || env.hour > 23.5) return; for (let i = 0; i < 9; i++) { const r = i * 7 % 5; if (people.length > 60) return; people.push(makePerson(-1882 - r * 0.85, 1655.6 + i * 2.95 + R(), { z: 0.46 + r * 0.45, a: Math.PI / 2, job: "stand", look: Math.PI / 2, fan: 1 })); } }

  function step(dt) {
    const far = Math.hypot(car.x - AT[0], car.y - AT[1]); if (far > 190) { if (live) { live = false; cast = []; } return; } if (!live) { live = true; open(); } T += dt;
    if (!crowd && far < 150) seat();
    const b = T / BEAT, n = Math.floor(b); if (n !== last) { last = n; if (far < 90) { const m = AT_[n % LONG]; if (m && !(loose && n % 3 === 0)) SFX.chime(-1830, 1668, m + (loose ? Math.random() * 1.4 - 0.7 : 0)); if (n % 8 === 0 || n % 8 === 4) SFX.chime(-1830, 1668, n % 16 < 8 ? 45 : 41, 1); } }
    if ((look -= dt) < 0) { look = 0.4; if (!loose) { const g = gaps.find(p => p.hit); if (g) wake({ x: g.x0 ?? g.x, y: g.y0 ?? g.y }); } }
    const bar = b / 8, half = Math.floor(b / 4) % 2, act = Math.floor(bar / 4) % 4, turn = v => { const t = v - Math.floor(v); return t * t * (3 - 2 * t) * TAU; };
    for (const g of cast) {
      g.t += dt; g.cool -= dt; g.snap = Math.max(0, (g.snap || 0) - dt); g.go = 0;
      // somebody drove into it
      if (!g.flip) for (const v of cars) { const sp = Math.hypot(v.vx, v.vy), dx = g.x - v.x, dy = g.y - v.y; if (sp < 2.5 || Math.abs(dx) > 6 || Math.abs(dy) > 6 || Math.abs((v.z || 0) - g.z) > 1.4) continue; const fx = Math.sin(v.a), fy = -Math.cos(v.a), u = dx * fx + dy * fy, w = dx * -fy + dy * fx; if (Math.abs(u) > v.len / 2 + g.s * 0.35 || Math.abs(w) > v.wid / 2 + g.s * 0.3) continue; g.flip = 5 + R() * 3; g.vx = v.vx * 0.75 - fy * w * 1.5; g.vy = v.vy * 0.75 + fx * w * 1.5; g.vz = 2.5 + Math.min(4, sp * 0.14); v.vx *= 0.95; v.vy *= 0.95; SFX.thud(g.x, g.y); SFX.hiss(g.x, g.y); break; }
      if (g.flip) { g.flip -= dt; const mx = g.vx * dt, my = g.vy * dt; if (!buildingAt(g.x + mx, g.y + my)) { g.x += mx; g.y += my; } g.vz -= 14 * dt; g.z += g.vz * dt; if (g.z < 0) { g.z = 0; g.vz *= -0.3; g.vx *= 0.5; g.vy *= 0.5; } const d = Math.exp(-dt * 0.8); g.vx *= d; g.vy *= d; g.over = Math.min(1, (g.over || 0) + dt * 3); if (g.flip <= 0) { g.flip = 0; g.fell = 1; } continue; }
      g.over = Math.max(0, (g.over || 0) - dt * 2.5);
      if (g.out && (g.wait -= dt) < 0 || g.fell) {
        const m = meal(g, g.out ? 45 : 9), gone = !inPit(g.x, g.y, 1.03); g.z += ((wet(g.x, g.y) ? -0.09 * g.s : 0) - g.z) * Math.min(1, dt * 4);
        if (g.out && !gone && !(m && m[1] < 6)) head(g, loose[0] + (loose[0] - AT[0]) * 0.12, loose[1] + (loose[1] - AT[1]) * 0.12, 4.2, dt, 5);
        else if (m) { const d = head(g, m[0].x, m[0].y, 3.7, dt, 3.4); bite(g, m[0], Math.max(0.1, d)); if (m[0].walk && d < 12 && !(m[0].flee > 0)) { m[0].flee = 3; m[0].fx = (m[0].x - g.x) / d; m[0].fy = (m[0].y - g.y) / d; } }
        else { if (!g.to || g.t > g.toT) { g.toT = g.t + 5; const c = g.out ? loose : [g.hx, g.hy], r = g.out ? 34 : 2; g.to = [c[0] + (R() - 0.5) * r, c[1] + (R() - 0.5) * r]; } if (Math.hypot(g.to[0] - g.x, g.to[1] - g.y) > 1) head(g, ...g.to, 1.1, dt); else if (!g.out) g.fell = 0; }
        continue;
      }
      if (g.job === "swim" || g.job === "sun") {
        const m = meal(g, 13); if (m) { const d = head(g, m[0].x, m[0].y, wet(g.x, g.y) ? 3 : 3.9, dt, 3.6); bite(g, m[0], Math.max(0.1, d)); if (!inPit(g.x, g.y, 0.95)) { g.x += (AT[0] - g.x) * 0.02; g.y += (AT[1] - g.y) * 0.02; } }
        else if (g.job === "swim") { if (!g.to || g.t > g.toT) { g.to = spot(g); g.toT = g.t + 9 + R() * 8; } if (Math.hypot(g.to[0] - g.x, g.to[1] - g.y) > 1.5) head(g, ...g.to, 0.55, dt, 0.7); }
        else if (Math.hypot(g.hx - g.x, g.hy - g.y) > 1) head(g, g.hx, g.hy, 1, dt); g.z += ((wet(g.x, g.y) ? -0.09 * g.s : 0) - g.z) * Math.min(1, dt * 3); continue;
      }
      // everybody else is working. sway, then the wave, then turns, then the part where one of them forgets
      const late = g.job === "kid" ? 1.6 + g.i * 0.7 : 0, B = b - late, k = Math.sin(B * Math.PI / 4), floor = g.job === "star" ? 1.02 : g.job === "kid" ? 0.08 : 0.3; g.x = g.hx; g.y = g.hy; g.a = g.ha; g.px = 0; g.pr = k * 0.13; g.up = Math.floor(B / 4) % 2; g.z = floor;
      if (g.job === "star") { g.y = g.hy + Math.sin(b / 16 * Math.PI) * 5.2; g.x = g.hx + Math.cos(b / 8 * Math.PI) * 1.1; if (act % 2) { g.a = g.ha + turn(b / 4); g.pr = 0; g.up = 0; } else g.z += Math.max(0, Math.sin(b * Math.PI / 2)) * 0.35; }
      else if (act === 1) { const w = Math.max(0, Math.sin((B - g.i * 0.9) * Math.PI / 5)); g.up = w > 0.25 ? 0 : 1; g.z += w * 0.4; g.pr = 0; } else if (act === 2) { g.a = g.ha + turn(B / 8 + (g.i % 2 ? 0 : 0.5)) * (g.i % 2 ? 1 : -1); g.pr = 0; } else if (act === 3) { g.y = g.hy + (g.job === "kid" ? 0 : k * 1.2); if (g.i === (Math.floor(bar / 16) * 3 + 1) % 6) { const t = bar % 4; const o = clamp((t - 0.6) * 3, 0, 1) * clamp((3.4 - t) * 2, 0, 1); g.pr = o * 1.45; g.z += o * 0.12; } }
    }
  }
  // what to draw. render3d.js asks once a frame
  const out = []; function show() {
    out.length = 0; for (const g of cast) {
      const dance = !(g.job === "swim" || g.job === "sun" || g.out || g.flip || g.fell), w = Math.sin(g.t * (2 + (g.go || 0) * 3.2)) * Math.min(0.2, 0.03 + (g.go || 0) * 0.07), q = g.q || (g.q = {}); q.k = dance ? g.job === "star" ? g.up ? "gcstar2" : "gcstar" : g.up ? "gcout" : "gcup" : g.job === "swim" || g.job === "sun" ? "gclay" : "gcrun";
      q.x = g.x; q.y = g.y; q.a = g.a + (dance ? 0 : w); q.s = g.s; q.px = dance ? g.px : g.snap > 0 ? Math.sin(g.snap / 0.35 * Math.PI) * 0.4 : 0; q.pr = (dance ? g.pr : 0) + (g.over || 0) * Math.PI; q.z = g.z + (g.over || 0) * 0.22 * g.s; out.push(q);
    }
    return out;
  }
  hooks.step.push(step);
  return { NAME, AT, KINDS, sheet, place, build, models, show, get cast() { return cast; }, get loose() { return loose; }, get gaps() { return gaps; } };
})();
