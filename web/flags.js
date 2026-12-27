// flags, pennants, for sale signs and billboards. ryan drove around and said there's flags everywhere and none in the game. now there's flags everywhere.
// every picture in here is one 512 by 256 sheet, and it's one material, so a block full of flags is one draw call.
// the cloth waves in the shader (o.flag in shaders.js). a corner that moves has 2 plus how many meters it swings for its red, and how far behind the pole it is for its green.
"use strict";
const FLAGS = (() => {
  const S = 512, H = 256, PX = matchMedia("(pointer: coarse)").matches ? 1 : 2, F = f => `800 ${f}px "Barlow Condensed", "Arial Narrow", sans-serif`, OLD = "#b22234", NAVY = "#1f2f66", DARK = "#17181c", WHITE = "#f5f3ec", AIR = [0.88, 0.47];      // which way the wind goes. it's the same for everybody
  const PIPE = "plumber's crack supply", NET = "scrotum internet", HOMES_ = "ream ass realty";
  // [left, top, wide, tall]
  const CELL = { us: [0, 0, 160, 84], tx: [160, 0, 160, 84], four: [320, 0, 160, 84], sale: [0, 86, 168, 84], net: [170, 86, 168, 84], pipe: [340, 86, 168, 84], tank: [0, 172, 150, 54], hilsbilee: [152, 172, 150, 54], old: [304, 172, 84, 36], r0: [390, 172, 120, 20], r1: [390, 192, 120, 20], r2: [390, 212, 120, 20], r3: [390, 232, 120, 20], plain: [490, 10, 12, 12] };
  const star = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, q = i % 2 ? r * 0.39 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); };
  const line = (g, t, x, y, f, max, col) => { g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, x, y); };
  const ART = {
    us(g, w, h) { for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? WHITE : OLD; g.fillRect(0, i * h / 13, w, h / 13 + 0.5); } const cw = w * 0.4, ch = h * 7 / 13; g.fillStyle = NAVY; g.fillRect(0, 0, cw, ch); g.fillStyle = WHITE; for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) star(g, cw * ((r % 2 ? 2 : 1) + c * 2) / 12, ch * (r + 1) / 10, h * 0.032); },
    tx(g, w, h) { g.fillStyle = WHITE; g.fillRect(0, 0, w, h / 2); g.fillStyle = OLD; g.fillRect(0, h / 2, w, h / 2); g.fillStyle = NAVY; g.fillRect(0, 0, w / 3, h); g.fillStyle = WHITE; star(g, w / 6, h / 2, w * 0.125); },
    // the city's. a cone on construction orange, and the area code
    four(g, w, h) { g.fillStyle = "#ef6a1a"; g.fillRect(0, 0, w, h); g.fillStyle = DARK; g.fillRect(0, h * 0.86, w, h * 0.14); const x = w * 0.2; g.fillStyle = WHITE; g.beginPath(); for (const [a, b] of [[-3, 8], [3, 8], [15, 64], [-15, 64]]) g.lineTo(x + a, b); g.fill(); g.fillStyle = "#ef6a1a"; g.fillRect(x - 15, 28, 30, 9); g.fillRect(x - 18, 46, 36, 9); g.fillStyle = WHITE; g.fillRect(x - 21, 64, 42, 7); line(g, "409", w * 0.67, h * 0.45, 72, w * 0.58, WHITE); },
    sale(g, w, h) { g.fillStyle = WHITE; g.fillRect(0, 0, w, h); g.fillStyle = "#c81e2c"; g.fillRect(0, 0, w, 19); g.fillStyle = "#1c3f94"; g.fillRect(0, h - 21, w, 21); line(g, "FOR SALE", w / 2, 10.5, 19, w - 10, WHITE); line(g, "REAM ASS", w / 2, 42, 47, w - 10, "#1c3f94"); line(g, "we bend over backwards", w / 2, h - 10, 17, w - 8, WHITE); },
    net(g, w, h) { g.fillStyle = "#0f3a5c"; g.fillRect(0, 0, w, h); g.fillStyle = "#19b5c9"; g.fillRect(0, h - 25, w, 25); line(g, "SCROTUM", w / 2, 24, 42, w - 12, WHITE); line(g, "internet", w / 2, 48, 22, w - 20, "#7fe3ee"); line(g, "it goes down. a lot.", w / 2, h - 11.5, 22, w - 10, DARK); },
    pipe(g, w, h) { g.fillStyle = "#1b4f9c"; g.fillRect(0, 0, w, h); g.fillStyle = "#f2b91d"; g.fillRect(0, h - 25, w, 25); line(g, "PLUMBER'S", w / 2, 18, 33, w - 14, WHITE); line(g, "CRACK SUPPLY", w / 2, 45, 31, w - 14, WHITE); line(g, "we've seen worse", w / 2, h - 11.5, 22, w - 10, DARK); },
    // these two get painted right on a tank, so there's nothing behind the letters
    tank(g, w, h) { line(g, "BOOMONT", w / 2, 20, 42, w - 4, "#1c4f86"); line(g, "boil it first", w / 2, 45, 17, w - 10, "#1c4f86"); }, hilsbilee(g, w, h) { line(g, "HILSBILEE", w / 2, 20, 42, w - 4, "#1c4f86"); line(g, "no hills, we looked", w / 2, 45, 17, w - 10, "#1c4f86"); },
    old(g, w, h) { line(g, "OLD TOWN", w / 2, 13, 26, w - 4, "#2a2420"); line(g, "since it was new", w / 2, 30, 12, w - 4, "#2a2420"); },
    plain(g, w, h) { g.fillStyle = "#fff"; g.fillRect(-4, -4, w + 8, h + 8); },
  };
  ["only flooded twice", "price improved. up.", "motivated. very.", "new roof. old leak."].forEach((t, i) => { ART["r" + i] = (g, w, h) => { g.fillStyle = i % 2 ? "#c81e2c" : "#1c3f94"; g.fillRect(0, 0, w, h); line(g, t, w / 2, h / 2 + 1, 17, w - 8, WHITE); }; });
  const sheet = () => TEX.canvas(S * PX, H * PX, g => { g.clearRect(0, 0, S * PX, H * PX); g.scale(PX, PX); g.textAlign = "center"; g.textBaseline = "middle"; for (const k in CELL) { const [x, y, w, h] = CELL[k]; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); if (k !== "plain") g.clip(); ART[k](g, w, h); g.restore(); } });
  const uv = (k, a, b) => { if (typeof k === "function") return k(a, b); const [x, y, w, h] = CELL[k], e = 0.75; return [(x + e + (w - 2 * e) * a) / S, 1 - (y + e + (h - 2 * e) * b) / H]; };      // a goes left to right, b goes top to bottom. got your own picture on your own sheet? hand in a function that does this instead of a name

  // ---------------------------------------------------------------- cloth
  const DIM = [1.01, 1.01, 1.01];      // a hair over white means nobody plugged it in
  // off a pole. x, y is the pole, top is the top corner, w is how long it is. big ones move slower and farther
  function fly(b, x, y, top, w, k) {
    const h = w * 0.525, n = 8, sag = w * 0.1, [ax, ay] = AIR, nor = [-ay, 0, ax], ph = (x * 0.7 + y * 0.4) % TAU, P = (i, j) => { const u = i / n; return [x + ax * (u * w + 0.06), top - j * h / 2 - sag * u * u, y + ay * (u * w + 0.06), ...uv(k, u, j / 2)]; }, C = i => [2 + Math.min(1.4, w * 0.075) * Math.sqrt(i / n), ph + i / n * 6.5, 0];
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) quad(b, [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], nor, [C(i), C(i + 1), C(i + 1), C(i)]);
  }
  // four corners with a color each. a bucket only takes one for all of them
  function quad(b, p, n, col) { for (const t of [[0, 1, 2], [0, 2, 3]]) for (const i of t) { b.pos.push(p[i][0], p[i][1], p[i][2]); b.nor.push(...n); b.uv.push(p[i][3], p[i][4]); b.col.push(...col[i]); } }
  // the one on the front of a house: a short pole leaning out, and the flag hangs off it
  function porch(b, kit, x, y, z, nx, ny, k) {
    const L = 1.75, c = 0.77, s = 0.64, at = d => [x + nx * d * c, z + d * s, y + ny * d * c], n = 4, W = 1.45, H0 = 0.92, ph = (x + y) % TAU, q = at(0), e = at(L), sx = -ny * 0.022, sy = nx * 0.022;
    kit.quad([q[0] - sx, q[1], q[2] - sy, 0.125, 0.875], [q[0] + sx, q[1], q[2] + sy, 0.125, 0.875], [e[0] + sx, e[1], e[2] + sy, 0.125, 0.875], [e[0] - sx, e[1], e[2] - sy, 0.125, 0.875], [-nx * s, c, -ny * s], [0.85, 0.85, 0.82]);
    const P = (i, j) => { const o = at(L - 0.05 - j / 2 * H0); return [o[0], o[1] - i / n * W, o[2], ...uv(k, i / n, j / 2)]; }, C = i => [2 + 0.13 * i / n, ph + i, 0]; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) quad(b, [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], [-ny, 0, nx], [C(i), C(i + 1), C(i + 1), C(i)]);
  }
  // a flat one, facing n. up is which way its top goes
  function plate(b, x, y, z, w, h, nx, ny, k, col = DIM) { const P = (e, v, u, t) => [x + ny * e * w / 2, z + v * h, y - nx * e * w / 2, ...uv(k, u, t)]; b.quad(P(-1, 0, 0, 1), P(1, 0, 1, 1), P(1, 1, 1, 0), P(-1, 1, 0, 0), [nx, 0, ny], col); }

  // ---------------------------------------------------------------- where they go
  // the biggest ones, by hand. x, y, how tall the pole is, which flag. used car lots started this
  const GIANT = [[-1580, -1942, 36, "tx"], [-1278, -238, 36, "us"]];
  // billboards. x, y, which way the road goes there, and what's on each side
  const BOARDS = [[-1418, -701, 1.554, "net", "pipe"], [-1237, -1191, 2.005, "sale", "net"], [-1288, 716, -1.598, "pipe", "sale"], [-2803, -395, -0.038, "net", "sale"], [114, -538, -2.616, "sale", "pipe"], [-1941, 1355, 0.163, "pipe", "net"]];
  // poles with pennants strung between them, out front of every dogass. more than 20 meters to the next one and there's no string, that's the driveway
  const DEAL = [[-1599, -1943], [-1586.7, -1936.3], [-1574.4, -1929.6], [-1562.1, -1922.9], [-1549.8, -1916.2], [-1640, -1965], [-1628, -1958.5], [-1616, -1952],
    [-1250.9, 908], [-1249.4, 922], [-1248, 936], [-1246.5, 950], [-1244.2, 972], [-1242.8, 985],      // the one on i-10
    [-3693, -1625.3], [-3683.8, -1635.8], [-3674.6, -1646.3], [-3665.4, -1656.8]];      // and the trucks out on minor
  // the tall sign at each one, tall enough to see from the freeway. x, y, and which way the road goes there
  const DOGASS = [[-1619, -1960.5, 0.504], [-1240.5, 943, 1.466], [-3684, -1645, -0.85]];
  let plan = null; const rnd = (x, y) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); };
  const gap = (x, y, r) => { let d = 99; for (const s of query(x - r, y - r, x + r, y + r, "segs")) d = Math.min(d, Math.sqrt(segDist2(x, y, s.ax, s.ay, s.bx, s.by)) - s.r.w / 2); return d; };
  const mine = () => [...Object.values(HOMES.AT), [YARD.AT.x, YARD.AT.y]];
  const free = (x, y, r = 0.8, road = 2.4) => gap(x, y, 40) > road && ![[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => buildingAt(x + a, y + b)) && !sinksAt(x, y, 0) && !INK.door(x, y);
  function layout() {
    const poles = [], sale = [], homes = new Map(), keep = mine(), far = (x, y, d) => keep.every(q => Math.hypot(q[0] - x, q[1] - y) > d), posts = WORLD.posts, clear = (x, y, d) => posts.every(q => Math.hypot(q.x - x, q.y - y) > d) && poles.every(q => Math.hypot(q.x - x, q.y - y) > 5) && !query(x - 3, y - 3, x + 3, y + 3, "areas").some(q => q.k === "lot" && inPoly(x, y, q.p));
    // everybody official gets a pair out front, the banks and the gas stations get one
    const TWO = /:(police|townhall|courthouse|school|post_office|library|fire_station|college|university|stadium|museum)$/, ONE = /:(bank|fuel|car|car_repair|hospital|department_store|hardware)$/, was = [];
    for (const p of MAP.pois) { const two = TWO.test(p.k); if (!two && !ONE.test(p.k) || /memorial/.test(p.k) || was.some(q => Math.hypot(q[0] - p.x, q[1] - p.y) < 45) || !far(p.x, p.y, 60)) continue; was.push([p.x, p.y]);
      const r = nearestRoad(p.x, p.y, 130, false, 6); if (!r) continue; const s = r.s, L = Math.hypot(s.bx - s.ax, s.by - s.ay) || 1, ux = (s.bx - s.ax) / L, uy = (s.by - s.ay) / L, t = segT(p.x, p.y, s.ax, s.ay, s.bx, s.by), rx = lerp(s.ax, s.bx, t), ry = lerp(s.ay, s.by, t), side = (p.x - rx) * -uy + (p.y - ry) * ux > 0 ? 1 : -1, set = two ? /town|court|police|library/.test(p.k) ? ["us", "tx", "four"] : ["us", "tx"] : [rnd(p.x, p.y) < 0.6 ? "us" : "tx"];
      let got = false; for (const off of [5.4, 7.5, 10, 14]) { for (const d of [12, -12, 18, -18, 26, -26, 36, -36, 5, -5]) { const l = set.map((k, i) => { const e = d + (i - (set.length - 1) / 2) * 3.4, o = (s.r.w / 2 + off) * side; return { x: rx + ux * e - uy * o, y: ry + uy * e + ux * o, k, h: two && set.length > 1 && !i ? 11 : two ? 10 : 9, w: two ? 3 : 2.6 }; }); if (!l.every(q => free(q.x, q.y) && clear(q.x, q.y, 7))) continue; poles.push(...l); got = true; break; } if (got) break; }
    }
    for (const [x, y, h, k] of GIANT) poles.push({ x, y, h, k, w: h * 0.42 });
    // about one house in seven flies one, and the odd one's for sale. the ones somebody built by hand get left alone
    for (const b of MAP.buildings) { if (b.t || b.lm || b.h > 9 || !far(b.cx, b.cy, 75)) continue; const w = b.bb[2] - b.bb[0], l = b.bb[3] - b.bb[1]; if (w * l < 70 || w * l > 700) continue; const R = rnd(b.cx, b.cy); if (R > 0.24) continue;
      const r = nearestRoad(b.cx, b.cy, 45, false, 6); if (!r || r.s.az > 0.3) continue; const s = r.s, t = segT(b.cx, b.cy, s.ax, s.ay, s.bx, s.by), rx = lerp(s.ax, s.bx, t), ry = lerp(s.ay, s.by, t), D = Math.hypot(b.cx - rx, b.cy - ry) || 1, ox = (b.cx - rx) / D, oy = (b.cy - ry) / D;
      if (R < 0.15) { let best = null; const p = b.p, n = p.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = p[2 * i], ay = p[2 * i + 1], dx = p[2 * j] - ax, dy = p[2 * j + 1] - ay, q = Math.hypot(dx, dy); if (q < 2.5) continue; let nx = dy / q, ny = -dx / q; const f = R < 0.08 ? 0.22 : 0.78, mx = ax + dx * f, my = ay + dy * f; if (inPoly(mx + nx * 0.2, my + ny * 0.2, p)) { nx = -nx; ny = -ny; } const k = -(nx * ox + ny * oy); if (k > 0.75 && !buildingAt(mx + nx * 1.6, my + ny * 1.6) && (!best || k * q > best[0])) best = [k * q, mx, my, nx, ny]; } if (best) homes.set(b, [...best.slice(1), R < 0.09 ? "us" : R < 0.135 ? "tx" : "four"]); }
      else { const side = r.s.r.w / 2 + 3.3, lx = -oy * (R < 0.2 ? 3 : -3), ly = ox * (R < 0.2 ? 3 : -3), x = rx + ox * side + lx, y = ry + oy * side + ly; if (free(x, y, 0.8, 2.6) && clear(x, y, 6) && sale.every(q => Math.hypot(q.x - x, q.y - y) > 95) && BEARD.yard().every(q => Math.hypot(q[0] - x, q[1] - y) > 8)) sale.push({ x, y, a: Math.atan2(oy, ox), i: R * 1e4 | 0 }); }
    }
    plan = { poles, sale, homes, cells: new Map() }; for (const k of ["poles", "sale"]) for (const q of plan[k]) { const c = Math.floor(q.x / 250) + "," + Math.floor(q.y / 250); if (!plan.cells.has(c)) plan.cells.set(c, { poles: [], sale: [] }); plan.cells.get(c)[k].push(q); }
    return plan;
  }
  const at = c => (plan || layout()).cells.get(c.i + "," + c.j);
  const inside = (c, x, y) => Math.floor(x / 250) === c.i && Math.floor(y / 250) === c.j;
  function build(m) { for (const [x, y, r] of BOARDS) { const c = Math.cos(r), s = Math.sin(r); m.areas.push({ k: "clear", own: 1, p: [[-32, -7], [32, -7], [32, 7], [-32, 7]].flatMap(([a, b]) => [x + c * a - s * b, y + s * a + c * b]) }); } }

  // ---------------------------------------------------------------- putting them up, every time the block does
  function raise(c, { loose, box, bucket, named }) {
    const l = at(c), lone = [0.8, 0.8, 0.82], gold = [0.85, 0.62, 0.15];
    if (l) for (const q of l.poles) { const r = q.h > 20 ? 0.32 : 0.075; loose("flagpole", q.x, q.y, 0, r, r, q.h, () => { const { limb, blob } = CROWBAR.shaper(bucket("kit"), (u, n) => ({ x: q.x + u, y: q.y + n }), [1, 0], [0, 1]); limb([0, 0, 0], [0, q.h, 0], r, r * 0.55, lone, q.h > 20 ? 10 : 6); blob(0, q.h, 0, r * 1.5, r * 1.5, r * 1.5, gold, 8, 5); if (q.h > 20) box(q.x, 0, q.y, 2.4, 0.4, 2.4, 0, "kit", [0.62, 0.6, 0.55]); fly(bucket("flags"), q.x, q.y, q.h - 0.25, q.w, q.k); }, { keep: q.h > 20 ? 0.55 : 0.88, hard: q.h > 20 ? 8 : 2.5, col: lone }); }
    if (l) for (const q of l.sale) { const nx = -Math.sin(q.a), ny = Math.cos(q.a), wt = [0.93, 0.93, 0.9], Z = groundAt(q.x, q.y, 0).z;      // it faces up and down the street
      loose("forsale", q.x, q.y, q.a, 0.75, 0.06, 1.9, () => { const b = bucket("flags"), ux = Math.cos(q.a), uy = Math.sin(q.a), px = q.x - ux * 0.72, py = q.y - uy * 0.72; box(px, Z, py, 0.09, 1.85, 0.09, q.a, "kit", wt); box(q.x + ux * 0.02, Z + 1.62, q.y + uy * 0.02, 1.62, 0.08, 0.08, q.a, "kit", wt);
        for (const k of [1, -1]) { plate(b, q.x + nx * k * 0.02 + ux * 0.04, q.y + ny * k * 0.02 + uy * 0.04, Z + 0.86, 1.4, 0.7, nx * k, ny * k, "sale"); plate(b, q.x + nx * k * 0.02 + ux * 0.04, q.y + ny * k * 0.02 + uy * 0.04, Z + 0.62, 1.32, 0.22, nx * k, ny * k, "r" + q.i % 4); } }, { keep: 0.95, hard: 0.6, col: wt }); }
    for (const b of c.blds) { const q = plan.homes.get(b); if (q) porch(bucket("flags"), bucket("kit"), q[0], q[1], 2.05, q[2], q[3], q[4]); }
    for (const [x, y, r, k, k2] of BOARDS) { if (!inside(c, x, y)) continue; const ux = Math.cos(r), uy = Math.sin(r), a = Math.atan2(ux, -uy), W = 12, T = 6, UP = 8.5;      // r is which way the road goes there
      loose("roadboard", x, y, a, W / 2, 0.4, UP + T, () => { for (const e of [1, -1]) plate(bucket("flags"), x + ux * e * 0.32, y + uy * e * 0.32, UP, W, T, ux * e, uy * e, e > 0 ? k : k2, [1, 1, 1]); box(x, UP - 0.12, y, W + 0.24, T + 0.24, 0.56, a, "kit", [0.3, 0.3, 0.32]); box(x, UP - 0.3, y, W, 0.1, 2, a, "kit", [0.42, 0.42, 0.44]); box(x, 0, y, 0.9, UP, 0.9, a, "kit", [0.5, 0.5, 0.52]); }, { keep: 0.45, hard: 8, legs: [[0, 0, 0.45, 0.45]] }); }
    // the middle of the same picture that's over the door. the rest of it's just red
    for (const [x, y, r] of DOGASS) { const q = named("dogass"); if (!q || !inside(c, x, y)) continue; const ux = Math.cos(r), uy = Math.sin(r), a = Math.atan2(ux, -uy), W = 8.4, T = 3.1, UP = 9.5, cream = [0.8, 0.77, 0.66], cut = 0.275, u0 = q.u + q.du * cut, u1 = q.u + q.du * (1 - cut);
      loose("bigsign", x, y, a, 0.22, 0.22, UP + T, () => { for (const e of [1, -1]) { const nx = ux * e, ny = uy * e, P = (k, h, u, v) => [x + nx * 0.24 + ny * k * W / 2, UP + h * T, y + ny * 0.24 - nx * k * W / 2, u, v]; bucket(q.m).quad(P(-1, 0, u0, q.v), P(1, 0, u1, q.v), P(1, 1, u1, q.v + q.dv), P(-1, 1, u0, q.v + q.dv), [nx, 0, ny], [1, 1, 1]); }
        box(x, UP - 0.1, y, W + 0.24, T + 0.2, 0.42, a, "kit", cream); for (const e of [-0.3, 0.3]) box(x - uy * e * W, 0, y + ux * e * W, 0.36, UP, 0.36, a, "kit", [0.5, 0.5, 0.52]); }, { keep: 0.55, hard: 7, legs: [-1, 1].map(e => [e * 0.3 * W, 0, 0.22, 0.22]) }); }
    // car lots string these from pole to pole. nobody's ever bought a truck because of one
    const PEN = [[0.72, 0.05, 0.06], [0.92, 0.92, 0.88], [0.05, 0.13, 0.5], [0.95, 0.6, 0.05]];
    DEAL.forEach(([x, y], i) => { const z = DEAL[i + 1]; if (!inside(c, x, y)) return; loose("pennant", x, y, 0, 0.07, 0.07, 5.2, () => { box(x, 0, y, 0.11, 5.2, 0.11, 0, "kit", lone); if (!z || Math.hypot(z[0] - x, z[1] - y) > 20) return; const L = Math.hypot(z[0] - x, z[1] - y), n = Math.round(L / 0.55), b = bucket("flags"), ux = (z[0] - x) / L, uy = (z[1] - y) / L, Y = t => 5.1 - 4 * t * (1 - t) * 0.75, [u, v] = uv("plain", 0.5, 0.5); for (let j = 0; j < n; j++) { const t = j / n, t1 = (j + 0.8) / n, p = t => [x + ux * L * t, Y(t), y + uy * L * t, u, v], m = p((t + t1) / 2); m[1] -= 0.5; m[0] -= uy * 0.12 * (j % 3 - 1); m[2] += ux * 0.12 * (j % 3 - 1); b.tri(p(t), p(t1), m, [-uy, 0.1, ux], PEN[j % 4]); } }, { keep: 0.93, hard: 1.5, col: lone }); });
  }
  return { PIPE, NET, HOMES: HOMES_, CELL, GIANT, BOARDS, DEAL, DOGASS, sheet, uv, fly, plate, build, raise, free, gap, get plan() { return plan || layout(); } };
})();
