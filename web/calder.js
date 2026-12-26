// calder, the part west of the old town. skinny, no curb, and the trees are trying to take it back.
// the road part is tools/calder.py: any road with `back` on it is one of these, and the two numbers are how far down calder each end is.
// everything here goes by that distance, so "north, 135 to 265" means the same thing no matter how the road bends. it all looks for driveways,
// side streets, buildings and parking lots by itself and stays out of them.
"use strict";
const CALDER = (() => {
  const N = 1, S = -1;      // north side, south side, if you're headed west. after the road turns up it's more like east and west
  // brush: a wall of vines and saplings right at the edge of the road, with trees behind it
  const BRUSH = [[N, 8, 126], [S, 14, 120], [N, 140, 262], [S, 262, 325], [N, 692, 772], [N, 990, 1088], [N, 1112, 1226], [S, 1186, 1238], [N, 1236, 1254]];
  // big oaks with their arms over the road, how far apart
  const OAKS = [[N, 4, 262, 17], [S, 12, 330, 19], [N, 285, 425, 26], [S, 395, 432, 18], [N, 545, 690, 17], [S, 545, 700, 18], [N, 942, 1100, 17], [S, 960, 1120, 21], [N, 1110, 1250, 17], [S, 1105, 1250, 19], [N, 1275, 1420, 18], [S, 1280, 1365, 17], [S, 1392, 1470, 24]];
  // somebody's back fence. every one's a different age
  const FENCES = [[S, 132, 206, 0xc89a68], [N, 545, 604, 0xbdb6a8], [S, 566, 604, 0xd29a60], [S, 604, 668, 0xa89a86], [N, 1285, 1356, 0xc0b8aa], [S, 1120, 1184, 0xc08e5c], [S, 1284, 1330, 0x9c8468]];
  // crape myrtles. every business has some, and they all go this color
  const MYRTLE = [[S, 440, 545, 9], [N, 432, 540, 13], [S, 336, 390, 12], [N, 268, 300, 9], [S, 1366, 1450, 11], [N, 1412, 1510, 11], [S, 940, 958, 8], [N, 940, 985, 12]];
  const RUST = [[0.62, 0.035, 0.03], [0.5, 0.025, 0.025], [0.66, 0.06, 0.03]], VINE = [0xe6c890, 0xe0a468, 0xc98a50, 0xe8dc98, 0xe08a4c], LEAF = [[0.24, 0.25, 0.09], [0.34, 0.22, 0.08], [0.46, 0.15, 0.05], [0.2, 0.23, 0.08], [0.38, 0.24, 0.07]];
  const OAK = [[0.19, 0.27, 0.09], [0.16, 0.24, 0.08], [0.24, 0.28, 0.1], [0.3, 0.27, 0.09]];
  const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
  const CH = 250;      // how big a block is in world.js
  let blocks = null, rows = null;

  // where you are d meters down calder and o meters off the edge, and which way the road's going
  function spot(d, side, o) {
    for (const w of rows) { if (d < w.lo || d > w.hi) continue; const t = (d - w.d0) / (w.d1 - w.d0) * w.L; let i = 0; while (i < w.at.length - 2 && w.at[i + 1] < t) i++; const p = w.r.p, k = (t - w.at[i]) / (w.at[i + 1] - w.at[i]), f = Math.sign(w.d1 - w.d0), dx = p[2 * i + 2] - p[2 * i], dy = p[2 * i + 3] - p[2 * i + 1], l = Math.hypot(dx, dy) || 1, ux = dx / l * f, uy = dy / l * f, off = side * (w.r.w / 2 + o); return { x: p[2 * i] + dx * k - uy * off, y: p[2 * i + 1] + dy * k + ux * off, a: Math.atan2(uy, ux), z: w.r.z ? w.r.z[i] : 0 }; }
    return null;
  }
  const near = (x, y, r) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(q => buildingAt(x + q[0], y + q[1]));
  // open ground? pad is how much room it wants from any road. lot is whether it minds being in a parking lot
  function open(q, pad, room, lot) {
    if (!q || q.z > 0.1 || near(q.x, q.y, room) || inWater(q.x, q.y) || lot && PHOTO.has(q.x, q.y) && PHOTO.paved(q.x, q.y)) return false;
    for (const s of query(q.x - 9, q.y - 9, q.x + 9, q.y + 9, "segs")) { const w = s.r.w / 2 + (s.r.back ? 0.5 : s.r.c <= 6 ? pad + 3 : pad); if (segDist2(q.x, q.y, s.ax, s.ay, s.bx, s.by) < w * w) return false; }
    return true;
  }
  function plan() {
    blocks = new Map(); rows = [];
    for (const r of MAP.roads) if (r.back) { const at = [0]; for (let i = 0; i + 3 < r.p.length; i += 2) at.push(at[at.length - 1] + Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1])); const [d0, d1] = r.back; rows.push({ r, at, L: at[at.length - 1], d0, d1, lo: Math.min(d0, d1), hi: Math.max(d0, d1) }); }
    const get = (x, y) => { const k = Math.floor(x / CH) + "," + Math.floor(y / CH); if (!blocks.has(k)) blocks.set(k, { trees: [], props: [], fences: [] }); return blocks.get(k); }, big = [];
    const tree = (k, q, s, col, a) => get(q.x, q.y).trees.push({ k, x: q.x, y: q.y, a, s, col }), prop = (k, q, a, col, s = 1) => get(q.x, q.y).props.push({ k, x: q.x, y: q.y, z: 0, a, col, s, hit: 0 });
    const room = (q, r) => !big.some(b => Math.hypot(b.x - q.x, b.y - q.y) < r), side = v => v > 0 ? 0 : 1;
    OAKS.forEach(([e, a, b, gap], n) => { const R = rng(409 + n * 77); for (let d = a + R() * 6; d < b; d += gap * (0.75 + R() * 0.5)) { const q = spot(d, e, 2.3 + R() * 1.6), k = R(), s = 1.12 + R() * 0.38; if (!open(q, 2.2, 3.2, 1) || !room(q, 9)) continue; big.push(q); tree("oak", q, s, OAK[k * 4 | 0], R() * TAU); if (R() < 0.45) prop("creeper", q, R() * TAU, VINE[R() * 3 | 0], s); } });
    BRUSH.forEach(([e, a, b], n) => { const R = rng(1901 + n * 131);
      for (let d = a; d < b; d += 2.7) { const q = spot(d, e, 1.5 + R() * 0.7), c = R(), back = spot(d, e, 5); if (!open(q, 2.4, 1.6, 0) || PHOTO.has(back.x, back.y) && PHOTO.paved(back.x, back.y)) continue; if (R() < 0.8) prop("vinewall", q, q.a + (e > 0 ? 0 : Math.PI) + (R() - 0.5) * 0.3, VINE[c * 5 | 0], 0.62 + R() * 0.38); const w = spot(d + R() * 2, e, 2.4 + R() * 1.4); if (R() < 0.85 && open(w, 2.6, 2, 0)) tree("bush", w, 2.2 + R() * 1.8, LEAF[R() * 5 | 0], R() * TAU); }
      for (let d = a + 3; d < b; d += 5.5 + R() * 5) { const q = spot(d, e, 5 + R() * 9); if (!open(q, 3, 3, 1) || !room(q, 4)) continue; const pine = R() < 0.6; big.push(q); tree(pine ? "pine" : "oak", q, pine ? 0.85 + R() * 0.65 : 0.6 + R() * 0.35, pine ? [0.12, 0.2, 0.09] : LEAF[R() * 5 | 0], R() * TAU); } });
    FENCES.forEach(([e, a, b, col], n) => { const R = rng(77 + n * 19); for (let d = a + 1.2; d < b; d += 2.38) { const q = spot(d, e, 4.6); if (!open(q, 1.6, 1.4, 0) || big.some(t => Math.hypot(t.x - q.x, t.y - q.y) < 1.5)) continue; const k = 0.9 + R() * 0.2, c = [16, 8, 0].reduce((v, s) => v | Math.min(255, (col >> s & 255) * k) << s, 0); get(q.x, q.y).fences.push({ k: "fence", x: q.x, y: q.y, z: 0, a: q.a, col: c, hit: 0, pr: (R() - 0.5) * 0.05, s: 1 }); } });
    MYRTLE.forEach(([e, a, b, gap], n) => { const R = rng(3001 + n * 53); for (let d = a; d < b; d += gap * (0.8 + R() * 0.4)) { const q = spot(d, e, 2.2 + R() * 0.8); if (open(q, 1.4, 1.6, 0) && room(q, 4)) { big.push(q); tree("pear", q, 0.5 + R() * 0.16, RUST[R() * 3 | 0], R() * TAU); } } });
  }
  const block = c => { if (!blocks) plan(); return blocks.get(c.i + "," + c.j); };
  const trees = c => { const q = block(c); return q ? q.trees.map(t => ({ ...t })) : []; };
  function place(c) { const q = block(c); if (!q) return; for (const p of q.props) c.props.push({ ...p }); for (const f of q.fences) c.fences.push({ ...f }); }

  // which way a pole's leaning. nobody's been out to look at them
  const lean = (x, y) => Math.sin(x * 12.9898 + y * 78.233) * 0.055;

  // the tower behind the gas station. red, white, red, white, and nobody knows whose it is
  const TOWER = { x: -2046, y: 327, h: 58 };
  function raise(c, { loose, box, bucket }) {
    // plain concrete barriers on the little bridge. nobody's ever hit one. look at it. nobody
    if (!blocks) plan(); for (let i = 0; i < 7; i++) for (const e of [N, S]) { const q = spot(1256.4 + i * 3.04, e, 0.3); if (!q || Math.floor(q.x / CH) !== c.i || Math.floor(q.y / CH) !== c.j) continue; loose("barrier", q.x, q.y, q.a, 1.5, 0.2, 0.86, () => { box(q.x, 0, q.y, 3, 0.3, 0.42, q.a, "concrete", [0.96, 0.93, 0.86]); box(q.x, 0.3, q.y, 3, 0.56, 0.24, q.a, "concrete", [1.08, 1.05, 0.97]); }, { keep: 0.6, hard: 4, col: [0.8, 0.77, 0.7] }); }
    const { x, y, h } = TOWER; if (Math.floor(x / CH) !== c.i || Math.floor(y / CH) !== c.j) return;
    loose("mast", x, y, 0, 1.6, 1.6, h, () => {
      const b = bucket("kit"), W = [0, 0], n = 21, r = t => lerp(2.3, 0.8, t), at = (k, t) => { const a = k * TAU / 3 + 0.4; return [x + Math.cos(a) * r(t), h * t, y + Math.sin(a) * r(t)]; };
      const bar = (p, q, w, col) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d), f = d.map(v => v / l), s = Math.abs(f[1]) > 0.95 ? [1, 0, 0] : [f[2], 0, -f[0]].map(v => v / Math.hypot(f[0], f[2])), t = [f[1] * s[2] - f[2] * s[1], f[2] * s[0] - f[0] * s[2], f[0] * s[1] - f[1] * s[0]]; for (const v of [s, t]) { const e = (m, k) => [...m.map((u, i) => u + v[i] * k * w / 2), ...W], o = v === s ? t : s; b.quad(e(p, -1), e(p, 1), e(q, 1), e(q, -1), o, col); b.quad(e(p, 1), e(p, -1), e(q, -1), e(q, 1), o.map(u => -u), col); } };
      for (let i = 0; i < n; i++) { const col = Math.floor(i * 7 / n) % 2 ? [0.95, 0.94, 0.9] : [0.72, 0.09, 0.05]; for (let k = 0; k < 3; k++) { bar(at(k, i / n), at(k, (i + 1) / n), 0.2, col); bar(at(k, i / n), at((k + 1) % 3, (i + 1) / n), 0.1, col); bar(at(k, i / n), at((k + 1) % 3, i / n), 0.1, col); } }
      bar([x, h, y], [x, h + 3, y], 0.07, [0.9, 0.9, 0.88]); bar([x - 0.14, h + 0.15, y], [x + 0.14, h + 0.15, y], 0.3, [7, 0.5, 0.3]);
    }, { keep: 0.5, hard: 8, col: [0.7, 0.1, 0.06] });
  }

  // the buildings that go with it
  const build = T => {
    const { bump, post, band, gablet, windw, kit, lean: slope, roof, rects, walls, deck, shopfront, backs, proud, CELL } = T;
    // the long side that looks at calder
    const front = (b, S) => { let q = null, bd = 1e9; for (const w of CALDER.rows) for (let i = 0; i < w.r.p.length; i += 2) { const d = Math.hypot(w.r.p[i] - b.cx, w.r.p[i + 1] - b.cy); if (d < bd) { bd = d; q = [(w.r.p[i] - b.cx) / d, (w.r.p[i + 1] - b.cy) / d]; } } return S.Es.reduce((a, E) => { const v = (E.nx * q[0] + E.ny * q[1]) * E.l; return !a || v > a[0] ? [v, E] : a; }, null)[1]; };
    return {
      // tan brick, brown shingles hanging off the front, and one place in there that sells vacuums
      "calder shops"(b, S) {
        const tan = [1.16, 0.92, 0.66], br = [0.42, 0.3, 0.2], tr = [0.3, 0.2, 0.13], h = b.h, F = front(b, S), l = F.l, D = 2.6; walls(b.p, 0, h, "block", tan, 3.2, 3, false);
        shopfront(b, F, 0.4, l - 0.4, 2.7, S.hs, { pier: tan, pm: "block", bay: 3, doors: Math.max(3, Math.round(l / 7)), units: 3 }); for (const E of S.Es) if (E !== F) backs(b, S, E, S.hs, { pier: tan });
        bump(F, 0, l, 0, 0.14, 0, D, [0.9, 0.87, 0.8], "concrete"); slope(F, -0.3, l + 0.3, -0.5, h + 0.75, D, 2.75, "shingle", br, tr, 0.24); proud(b, F, 0, l, 1.3); const n = Math.round(l / 4.2); for (let i = 0; i <= n; i++) post(F, 0.25 + i * (l - 0.5) / n, D - 0.3, 0.14, 2.7, 0.2, tr);
        deck(b, b.p, h, 0.55, "block", tan, tr, S.R); b.signY = h + 1;
      },
      // two stories, white, porches up and down, dormers up top
      "calder porches"(b, S) {
        const wt = [1.16, 1.14, 1.08], tc = [1.22, 1.2, 1.15], rf = [0.34, 0.33, 0.33], h = b.h, F = front(b, S), l = F.l, Q = rects(b.p), D = 2.5, P = 0.62; walls(b.p, 0, h, "siding", wt, 3.05, 7, false); let hw = 6;
        if (Q) for (const r of Q.R) { const o = roof(Q, r, h, P, 0, "shingle", rf, "siding", wt, tc, 0.5); b.signY = o.top; hw = o.hw; }
        for (const y of [0.3, 3.2]) { bump(F, 0, l, y - 0.2, y, 0, D, y < 1 ? [0.86, 0.83, 0.77] : tc, y < 1 ? "concrete" : "kit"); } slope(F, -0.3, l + 0.3, -0.3, h + 0.2, D + 0.35, h - 0.55, "shingle", rf, tc); const n = 7; for (let i = 0; i <= n; i++) post(F, 0.15 + i * (l - 0.3) / n, D - 0.15, 0.3, h - 0.6, 0.2, tc);
        for (const y of [0.3, 3.2]) { bump(F, 0, l, y + 0.86, y + 0.94, D - 0.19, D - 0.11, tc); for (let i = 0, m = Math.round(l / 0.42); i < m; i++) { const u = (i + 0.5) * l / m; if (y < 1 && Math.abs(u - l / 2) < 1) continue; bump(F, u - 0.025, u + 0.025, y, y + 0.86, D - 0.17, D - 0.13, tc); } }
        for (let f = 0; f < 2; f++) for (let i = 0; i < n; i++) { const u = (i + 0.5) * l / n, y = f ? 3.2 : 0.3; if (i % 3 === 0) kit(F, u - 0.5, u + 0.5, y, y + 2.1, 0.05, CELL.door, [0.16, 0.24, 0.2]); else windw(F, u, 1.05, y + 0.65, 1.45, CELL.sash, i + f * 4, { trim: tc, head: 1, shut: [0.1, 0.14, 0.12] }); }
        for (let i = 0; i < 3; i++) gablet(F, (i + 0.5) * l / 3, 1.8, -hw * 0.95, -1.5, h + 1.5 * P + 1.2, 0.75, "shingle", rf, "siding", wt, tc, 1.15);
        for (const E of S.Es) if (E !== F) for (let f = 0; f < 2; f++) for (let i = 0, m = Math.round(E.l / 3.8); i < m; i++) windw(E, (i + 0.5) * E.l / m, 1, f * 2.95 + 1, 1.35, CELL.sash, i * 3 + f, { trim: tc });
      },
    };
  };
  return { trees, place, raise, lean, build, spot, TOWER, get rows() { if (!blocks) plan(); return rows; } };
})();
