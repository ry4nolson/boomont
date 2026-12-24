// map data, spatial queries, road heights, input and saved progress. everything else builds on this.
// the game is 2d map meters: x east, y south, z up.
"use strict";
const $ = id => document.getElementById(id);
const hooks = { ready: [], step: [], frame: [], screen: [], bigmap: [], hud: [] };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;
const angDiff = (a, b) => { const d = (a - b) % TAU; return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const rand = (a, b) => a + Math.random() * (b - a);
const MPS2MPH = 2.23694;

// ------------------------------------------------------------ spatial grid
const CELL = 128;
let MAP;
const grid = new Map();
let stamp = 1;
const cellKey = (i, j) => i * 100003 + j;
function bbox(p) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < p.length; i += 2) {
    const x = p[i], y = p[i + 1];
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return [x0, y0, x1, y1];
}
function insert(obj, type, b) {
  const i0 = Math.floor(b[0] / CELL), i1 = Math.floor(b[2] / CELL);
  const j0 = Math.floor(b[1] / CELL), j1 = Math.floor(b[3] / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const k = cellKey(i, j);
    let c = grid.get(k);
    if (!c) grid.set(k, c = { roads: [], buildings: [], water: [], rivers: [], areas: [], segs: [], rails: [] });
    c[type].push(obj);
  }
}
function query(x0, y0, x1, y1, type) {
  stamp++;
  const out = [];
  const i0 = Math.floor(x0 / CELL), i1 = Math.floor(x1 / CELL);
  const j0 = Math.floor(y0 / CELL), j1 = Math.floor(y1 / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const c = grid.get(cellKey(i, j));
    if (!c) continue;
    for (const o of c[type]) if (o._s !== stamp) { o._s = stamp; out.push(o); }
  }
  return out;
}

// ------------------------------------------------------------ geometry helpers
function segT(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  return L ? clamp(((px - ax) * dx + (py - ay) * dy) / L, 0, 1) : 0;
}
function segDist2(px, py, ax, ay, bx, by) {
  const t = segT(px, py, ax, ay, bx, by);
  const qx = ax + t * (bx - ax) - px, qy = ay + t * (by - ay) - py;
  return qx * qx + qy * qy;
}
function inPoly(x, y, p) {
  let ins = false;
  for (let i = 0, n = p.length, j = n - 2; i < n; j = i, i += 2) {
    const xi = p[i], yi = p[i + 1], xj = p[j], yj = p[j + 1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}
function inWater(x, y) {
  for (const w of query(x, y, x, y, "water")) {
    if (w.k === "wet" || x < w.bb[0] || x > w.bb[2] || y < w.bb[1] || y > w.bb[3]) continue;
    let ins = false;
    for (const r of w.o) if (inPoly(x, y, r)) ins = !ins;
    for (const r of w.i) if (inPoly(x, y, r)) ins = !ins;
    if (ins) return true;
  }
  for (const r of query(x, y, x, y, "rivers")) {
    if (r.w < 10) continue;
    // the same four corners strip() in world.js draws. measuring from the middle line instead puts a round end on every canal that nobody can see
    const p = r.p, o = offsets2(r), h = r.w / 2;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const j = i + 2, q = _q; q[0] = p[i] + o[i] * h; q[1] = p[i + 1] + o[i + 1] * h; q[2] = p[i] - o[i] * h; q[3] = p[i + 1] - o[i + 1] * h;
      q[4] = p[j] - o[j] * h; q[5] = p[j + 1] - o[j + 1] * h; q[6] = p[j] + o[j] * h; q[7] = p[j + 1] + o[j + 1] * h; if (inPoly(x, y, q)) return true;
    }
  }
  return false;
}
const _q = new Float64Array(8);
// water you'd go into from here. a street, its sidewalk, a footpath or the train tracks over it will hold you up. z is how high you are, so a bridge over your head won't
function sinksAt(x, y, z) {
  if (z >= 0.6 || !inWater(x, y)) return false;
  for (const s of query(x, y, x, y, "segs")) {
    const w = s.r.w / 2 + Math.max(0.7, walkW(s.r));
    if (segDist2(x, y, s.ax, s.ay, s.bx, s.by) < w * w && lerp(s.az, s.bz, segT(x, y, s.ax, s.ay, s.bx, s.by)) <= z + 1.3) return false;
  }
  for (const { p } of query(x, y, x, y, "rails")) for (let i = 0; i + 3 < p.length; i += 2) if (segDist2(x, y, p[i], p[i + 1], p[i + 2], p[i + 3]) < 1.7 ** 2) return false;
  return true;
}
function buildingAt(x, y) {
  for (const b of query(x, y, x, y, "buildings"))
    if (!b.thin && x > b.bb[0] && x < b.bb[2] && y > b.bb[1] && y < b.bb[3] && inPoly(x, y, b.p)) return b;      // thin is a garden wall. those come down, bump.js has them
  return null;
}
// straight line between two points with no building in the way
function clearLine(ax, ay, bx, by) {
  const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 4);
  for (let i = 1; i < n; i++) if (buildingAt(lerp(ax, bx, i / n), lerp(ay, by, i / n))) return false;
  return true;
}
function nearestRoad(x, y, rad = 40, needName = false, maxClass = 8) {
  let best = null, bd = rad * rad;
  for (const s of query(x - rad, y - rad, x + rad, y + rad, "segs")) {
    if (s.r.c > maxClass || (needName && s.r.n === undefined)) continue;
    const d = segDist2(x, y, s.ax, s.ay, s.bx, s.by);
    if (d < bd) { bd = d; best = s; }
  }
  return best ? { s: best, d: Math.sqrt(bd) } : null;
}
function snapToRoad(x, y, rad = 300, maxClass = 6) {
  const n = nearestRoad(x, y, rad, false, maxClass) || nearestRoad(x, y, 3000, false, maxClass);
  if (!n) return { x, y, z: 0, a: 0, r: null };
  const s = n.s, t = segT(x, y, s.ax, s.ay, s.bx, s.by);
  return { x: lerp(s.ax, s.bx, t), y: lerp(s.ay, s.by, t), z: lerp(s.az, s.bz, t), a: Math.atan2(s.bx - s.ax, -(s.by - s.ay)), r: s.r };
}
// what's underfoot at height z: the road surface closest to where you already are, or dirt
const _g = { z: 0, road: null, seg: null, bank: false, wall: false, gx: 0, gy: 0 };
function groundAt(x, y, z) {
  let best = null, bh = 0, bd = Infinity, bs = null, eh = 0, ex = 0, ey = 0, wall = false;
  for (const s of query(x, y, x, y, "segs")) {
    if (s.r.c > 8) continue;
    const t = segT(x, y, s.ax, s.ay, s.bx, s.by);
    const dx = lerp(s.ax, s.bx, t) - x, dy = lerp(s.ay, s.by, t) - y, half = s.r.w / 2 + 0.7, dd = dx * dx + dy * dy, h = lerp(s.az, s.bz, t);
    if (s.bank) {                                 // the grass slope beside anything raised a little
      const d = Math.sqrt(dd), left = (s.bx - s.ax) * dy - (s.by - s.ay) * dx < 0, B = s.r.bank, run = left ? lerp(B.l[s.i], B.l[s.i + 1], t) : lerp(B.r[s.i], B.r[s.i + 1], t), e = d - B.half;
      if (e > 0 && e < run) { const q = h * (1 - e / run); if (q > eh) { eh = q; ex = dx / d * h / run; ey = dy / d * h / run; } }
    }
    if (dd > half * half) continue;
    if (h > z + 1.3 && !s.bank) { if (s.solid) wall = true; continue; }                    // that one is overhead
    const d = Math.abs(h - z);
    if (d < bd - 0.05 || (d < bd + 0.05 && best && s.r.c < best.c)) { bd = Math.min(bd, d); best = s.r; bh = h; bs = s; }
  }
  _g.z = bh; _g.road = best; _g.seg = bs; _g.bank = false; _g.wall = wall; _g.gx = _g.gy = 0;
  if (eh > bh && !(best && best.c <= 6)) { _g.z = eh; _g.road = _g.seg = null; _g.bank = true; _g.gx = ex; _g.gy = ey; }
  else if (bs && bs.az !== bs.bz) { const ux = bs.bx - bs.ax, uy = bs.by - bs.ay, k = (bs.bz - bs.az) / (ux * ux + uy * uy || 1); _g.gx = ux * k; _g.gy = uy * k; }
  return _g;
}

// ------------------------------------------------------------ overpasses
// osm says which ways are bridges but not how high. bridges over a road, and long ones over water, go up;
// the roads feeding them ramp down at a normal grade.
// the interstate sits up on a bank the whole way, RISE meters, with grass slopes you can take at speed.
const DECK = 6.6, GRADE = 0.06, RISE = 1.4, SLOPE = 0.25, BANK = 2.6;       // over BANK it's walls and rails instead of grass
// left-pointing miter at every vertex of a polyline
function offsets(p) {
  const n = p.length / 2, o = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    let nx = 0, nz = 0, lx = 0, lz = 0;
    if (i > 0) { const dx = p[2 * i] - p[2 * i - 2], dz = p[2 * i + 1] - p[2 * i - 1], l = Math.hypot(dx, dz) || 1; lx = -dz / l; lz = dx / l; nx += lx; nz += lz; }
    if (i < n - 1) { const dx = p[2 * i + 2] - p[2 * i], dz = p[2 * i + 3] - p[2 * i + 1], l = Math.hypot(dx, dz) || 1; if (!i) { lx = -dz / l; lz = dx / l; } nx += -dz / l; nz += dx / l; }
    const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    const m = Math.min(2.2, 1 / Math.max(0.45, nx * lx + nz * lz));
    o[2 * i] = nx * m; o[2 * i + 1] = nz * m;
  }
  return o;
}
const walkW = r => r.s === 0 ? 0 : r.c >= 2 && r.c <= 6 && r.c !== 5 ? 2.2 : 0;
// how far out each slope runs. shorter where a street, a ramp or a building is in the way
function banks(roads) {
  for (const r of roads) {
    if (!r.z || r.c > 7) continue;
    const n = r.p.length / 2, half = r.w / 2 + walkW(r) + 0.2, o = offsets(r.p), B = { l: new Float32Array(n), r: new Float32Array(n), half }; r.bank = B;
    for (let i = 0; i < n; i++) for (const k of [1, -1]) {
      const z = r.z[i], ox = o[2 * i] * k, oy = o[2 * i + 1] * k, m = Math.hypot(ox, oy) || 1; let run = z / SLOPE;
      if (z > 0.05 && z <= BANK + 1) for (let d = 0.3; d < run; d += 0.5) {
        const x = r.p[2 * i] + ox / m * (half + d), y = r.p[2 * i + 1] + oy / m * (half + d); let q = Infinity;
        for (const s of query(x, y, x, y, "segs")) { if (s.r === r || s.r.c <= 1 || s.r.c > 8) continue; if (segDist2(x, y, s.ax, s.ay, s.bx, s.by) < (s.r.w / 2 + walkW(s.r) + 0.3) ** 2) q = Math.min(q, lerp(s.az, s.bz, segT(x, y, s.ax, s.ay, s.bx, s.by))); }
        if (buildingAt(x, y)) q = 0;
        if (q < z - 0.03) run = Math.min(run, d / (1 - q / z));
      }
      (k > 0 ? B.l : B.r)[i] = Math.max(run, 0.15);
    }
  }
}
// who goes over who, and how high everything is.
// 1. every place two roads cross without meeting, one goes over: the freeway over a street, unless the street's a real bridge and the freeway isn't.
// 2. where pavement overlaps because two roads merge or split, they're glued: same height, so there's nothing to put a wall between.
// 3. heights start at the crossings and the interstate and run downhill from there at a normal grade, through every road that's hooked on.
const GAP = 5.9;
function elevate(roads) {
  const K = (x, y) => x + "," + y, drive = roads.filter(r => r.c <= 7), R1 = v => Math.round(v * 100) / 100, C = 40;
  const plen = p => { let L = 0; for (let i = 0; i + 3 < p.length; i += 2) L += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); return L; };
  const box = (x0, y0, x1, y1, f) => { for (let i = Math.floor(Math.min(x0, x1) / C); i <= Math.floor(Math.max(x0, x1) / C); i++) for (let j = Math.floor(Math.min(y0, y1) / C); j <= Math.floor(Math.max(y0, y1) / C); j++) f(i * 4096 + j); };
  const gridOf = (list, pad) => { const g = new Map(); for (const r of list) for (let i = 0; i + 3 < r.p.length; i += 2) { const s = [r, i]; box(Math.min(r.p[i], r.p[i + 2]) - pad, Math.min(r.p[i + 1], r.p[i + 3]) - pad, Math.max(r.p[i], r.p[i + 2]) + pad, Math.max(r.p[i + 1], r.p[i + 3]) + pad, k => { let l = g.get(k); if (!l) g.set(k, l = []); l.push(s); }); } return g; };
  // put a point into a road, t of the way along segment i
  const cuts = new Map(), cut = (r, i, t, x, y) => { let l = cuts.get(r); if (!l) cuts.set(r, l = []); l.push([i / 2 + t, x, y]); };
  const splice = () => { for (const [r, l] of cuts) { l.sort((a, b) => a[0] - b[0]); const q = []; let k = 0; for (let i = 0; i < r.p.length; i += 2) { q.push(r.p[i], r.p[i + 1]); while (k < l.length && l[k][0] < i / 2 + 1) { const [, x, y] = l[k++], n = q.length; if ((q[n - 2] !== x || q[n - 1] !== y) && (r.p[i + 2] !== x || r.p[i + 3] !== y)) q.push(x, y); } } r.p = q; } cuts.clear(); };

  // crossings
  const X = [], big = drive.filter(r => r.c <= 1 || r.b && r.c <= 6), g0 = gridOf(big, 0), seen = new Set();
  const over = (a, b) => { const A = a.c <= 1, B = b.c <= 1; if (A !== B) { const f = A ? a : b, o = A ? b : a; return o.b && !f.b ? o : f; } if (!a.b !== !b.b) return a.b ? a : b; if (a.c !== b.c) return a.c < b.c ? a : b; return (a.d || 0) >= (b.d || 0) ? a : b; };
  for (const r of drive) for (let i = 0; i + 3 < r.p.length; i += 2) {
    const ax = r.p[i], ay = r.p[i + 1], dx = r.p[i + 2] - ax, dy = r.p[i + 3] - ay, done = new Set();
    box(ax, ay, ax + dx, ay + dy, k => { for (const s of g0.get(k) || []) {
      const [o, j] = s; if (o === r || done.has(s)) continue; done.add(s);
      const ex = o.p[j + 2] - o.p[j], ey = o.p[j + 3] - o.p[j + 1], D = dx * ey - dy * ex; if (Math.abs(D) < 1e-9) continue;
      const t = ((o.p[j] - ax) * ey - (o.p[j + 1] - ay) * ex) / D, u = ((o.p[j] - ax) * dy - (o.p[j + 1] - ay) * dx) / D; if (t < 0 || t > 1 || u < 0 || u > 1) continue;
      const x = ax + dx * t, y = ay + dy * t, near = q => { const l = new Set(); for (let m = 0; m < q.length; m += 2) if (Math.abs(q[m] - x) < 0.3 && Math.abs(q[m + 1] - y) < 0.3) l.add(K(q[m], q[m + 1])); return l; }, here = near(o.p);
      if (here.size && [...near(r.p)].some(k => here.has(k))) continue;             // they meet here, it's a corner
      const id = K(Math.round(x), Math.round(y)); if (seen.has(id)) continue; seen.add(id);
      let same = false; for (let m = 0; m < r.p.length && !same; m += 2) if (Math.hypot(r.p[m] - x, r.p[m + 1] - y) < 45) for (let n = 0; n < o.p.length; n += 2) if (r.p[m] === o.p[n] && r.p[m + 1] === o.p[n + 1]) { same = true; break; } if (same) continue;      // one's a ramp for the other
      const sin = Math.max(0.12, Math.abs(D) / (Math.hypot(dx, dy) * Math.hypot(ex, ey))), up = over(r, o), lo = up === r ? o : r;
      X.push({ x, y, up, lo, reach: Math.min(150, (lo.w / 2 + walkW(lo) + 1.5) / sin + up.w / 2 * Math.sqrt(1 - sin * sin) / sin), wide: Math.min(170, (r.w + o.w) / 2 / sin + 12), ends: [r, o] });
    } });
  }
  const meet = new Map(); for (const r of drive) for (const i of [0, r.p.length - 2]) { const k = K(r.p[i], r.p[i + 1]); if (!meet.has(k)) meet.set(k, []); meet.get(k).push(r); }
  const kin = r => { const s = new Set([r]); for (let n = 0; n < 2; n++) for (const q of [...s]) for (const i of [0, q.p.length - 2]) for (const o of meet.get(K(q.p[i], q.p[i + 1])) || []) if (o.c === q.c) s.add(o); return s; };
  for (const c of X) { c.A = kin(c.up); c.B = kin(c.lo); }

  // little pieces, so the ramps can bend: the interstate, what's hooked to it, and anything near a crossing
  const hop = new Set(drive.filter(r => r.c <= 1));
  { const near = new Set(); for (const r of hop) for (let i = 0; i < r.p.length; i += 2) near.add(K(r.p[i], r.p[i + 1])); for (let k = 0; k < 2; k++) { const l = drive.filter(r => { for (let i = 0; i < r.p.length; i += 2) if (near.has(K(r.p[i], r.p[i + 1]))) return true; return false; }); for (const r of l) { hop.add(r); for (const i of [0, r.p.length - 2]) near.add(K(r.p[i], r.p[i + 1])); } } }
  for (const r of drive) if (r.b && r.c <= 6 || X.some(c => c.x > r.bb[0] - 230 && c.x < r.bb[2] + 230 && c.y > r.bb[1] - 230 && c.y < r.bb[3] + 230)) hop.add(r);
  for (const r of hop) {
    const q = [r.p[0], r.p[1]];
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      const L = Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1]), n = Math.min(90, Math.max(1, Math.ceil(L / (r.c <= 1 || r.c === 5 ? 12 : 22))));
      for (let k = 1; k <= n; k++) q.push(k === n ? r.p[i + 2] : R1(lerp(r.p[i], r.p[i + 2], k / n)), k === n ? r.p[i + 3] : R1(lerp(r.p[i + 1], r.p[i + 3], k / n)));
    }
    r.p = q;
  }

  // glue
  const G = [], fast = drive.filter(r => hop.has(r) && r.c <= 6), g1 = gridOf(fast, 0);
  const clear = (a, b, x, y) => { for (const c of X) if (Math.abs(c.x - x) < c.wide && Math.abs(c.y - y) < c.wide && Math.hypot(c.x - x, c.y - y) < c.wide && (c.A.has(a) && c.B.has(b) || c.A.has(b) && c.B.has(a))) return true; return false; };
  for (const r of fast) for (let i = 0; i < r.p.length; i += 2) {
    const x = r.p[i], y = r.p[i + 1], best = new Map();
    box(x - 15, y - 15, x + 15, y + 15, k => { for (const s of g1.get(k) || []) { const [o, j] = s; if (o === r) continue; const d = segDist2(x, y, o.p[j], o.p[j + 1], o.p[j + 2], o.p[j + 3]), w = (r.w + o.w) / 2 + (r.c > 1 && o.c > 1 ? 2.5 : -0.5); if (d < w * w && d < (best.get(o) || [1e9])[0]) best.set(o, [d, j]); } });
    for (const [o, [d, j]] of best) { if (clear(r, o, x, y)) continue; const t = segT(x, y, o.p[j], o.p[j + 1], o.p[j + 2], o.p[j + 3]); const e = Math.max(0.02, 0.6 / (Math.hypot(o.p[j + 2] - o.p[j], o.p[j + 3] - o.p[j + 1]) || 1)); if (t <= e || t >= 1 - e) { const m = t < 0.5 ? j : j + 2; G.push([K(x, y), K(o.p[m], o.p[m + 1])]); } else { const px = R1(lerp(o.p[j], o.p[j + 2], t)), py = R1(lerp(o.p[j + 1], o.p[j + 3], t)); cut(o, j, t, px, py); G.push([K(x, y), K(px, py)]); } }
  }
  splice();

  const h = new Map(), adj = new Map(), link = (a, b, L) => { if (!adj.has(a)) adj.set(a, []); if (!adj.has(b)) adj.set(b, []); adj.get(a).push([b, L]); adj.get(b).push([a, L]); };
  for (const r of drive) for (let i = 0; i + 3 < r.p.length; i += 2) link(K(r.p[i], r.p[i + 1]), K(r.p[i + 2], r.p[i + 3]), Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1]));
  for (const [a, b] of G) if (a !== b) link(a, b, 0);
  let open = []; const lift = (k, v) => { if ((h.get(k) || 0) < v - 0.005) { h.set(k, v); open.push(k); } };
  const spread = () => { while (open.length) { const next = [], was = open; open = next; for (const k of was) for (const [o, L] of adj.get(k) || []) { const v = h.get(k) - L * GRADE; if (v > 0.05) lift(o, v); } } };
  for (const r of drive) if (r.c <= 1) for (let i = 0; i < r.p.length; i += 2) lift(K(r.p[i], r.p[i + 1]), RISE);
  // long bridges over the water
  for (const r of drive) if (r.b && r.c <= 6 && plen(r.p) >= 130) for (let i = 0; i < r.p.length; i += 2) if (inWater(r.p[i], r.p[i + 1])) lift(K(r.p[i], r.p[i + 1]), DECK + 1.4);
  spread();
  const zAt = (r, x, y) => { let b = 1e9, z = 0; for (let i = 0; i + 3 < r.p.length; i += 2) { const d = segDist2(x, y, r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3]); if (d < b) { b = d; z = lerp(h.get(K(r.p[i], r.p[i + 1])) || 0, h.get(K(r.p[i + 2], r.p[i + 3])) || 0, segT(x, y, r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3])); } } return z; };
  for (const c of X) { c.on = []; for (const r of c.A) for (let i = 0; i < r.p.length; i += 2) if (Math.hypot(r.p[i] - c.x, r.p[i + 1] - c.y) < c.reach + 6) c.on.push(K(r.p[i], r.p[i + 1])); }
  for (let n = 0; n < 5; n++) { let any = false; for (const c of X) { const z = zAt(c.lo, c.x, c.y) + GAP; for (const k of c.on) if ((h.get(k) || 0) < z - 0.02) { lift(k, z); any = true; } } spread(); if (!any) break; }
  for (const r of drive) {
    let any = false; const z = [];
    for (let i = 0; i < r.p.length; i += 2) { const v = h.get(K(r.p[i], r.p[i + 1])) || 0; z.push(v); if (v > 0) any = true; }
    if (any) r.z = z;
  }
  return X;
}
// where the wall along one side of a raised road gets drawn. it stops wherever somebody else's pavement carries on at the same height, so merges and splits stay open.
// r, segment, side (1 left, -1 right) -> [[from, to], ...] along the segment, 0 to 1
function railsOf(r, i, k) {
  const p = r.p, o = offsets2(r), hw = r.w / 2 + walkW(r), L = Math.hypot(p[2 * i + 2] - p[2 * i], p[2 * i + 3] - p[2 * i + 1]), n = Math.max(1, Math.ceil(L)), out = []; let from = null;
  const at = (e, s) => [p[2 * (i + e)] + o[2 * (i + e)] * hw * k, p[2 * (i + e) + 1] + o[2 * (i + e) + 1] * hw * k][s], x0 = at(0, 0), y0 = at(0, 1), x1 = at(1, 0), y1 = at(1, 1);
  const near = query(Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1), "segs").filter(s => s.r !== r && s.r.c <= 7);
  for (let m = 0; m < n; m++) {
    const t = (m + 0.5) / n, x = lerp(x0, x1, t), y = lerp(y0, y1, t), z = lerp(r.z[i], r.z[i + 1], t); let hid = false;
    for (const s of near) { const w = s.r.w / 2 + walkW(s.r) - 0.05; if (segDist2(x, y, s.ax, s.ay, s.bx, s.by) < w * w && Math.abs(lerp(s.az, s.bz, segT(x, y, s.ax, s.ay, s.bx, s.by)) - z) < 1.5) { hid = true; break; } }
    if (hid) { if (from !== null) out.push([from, m / n]); from = null; } else if (from === null) from = m / n;
  }
  if (from !== null) out.push([from, 1]); return out;
}
const offsets2 = r => r._o || (r._o2 && r._o2.length === r.p.length ? r._o2 : r._o2 = offsets(r.p));

// ---------------------------------------------------------------- bends
// the map draws a curve as a handful of straight pieces. this rounds them off once, before anything else looks at the roads,
// so the pavement, paint, curbs, traffic and the big map all get the same curve.
// roads only connect where they share the exact same point, so ends, corners, signals and stop signs never move. the street bends through them instead.
const BEND = { most: 1.05, long: 45, off: 0.04, turn: 0.14, least: 1 };       // sharpest bend a corner gets bent through, longest run up to a bend, how far off the true curve, sharpest leftover kink, shortest piece
function smooth(m) {
  const K = (x, y) => x + "," + y, use = new Map(), hold = new Set(), R2 = v => Math.round(v * 100) / 100;
  for (const l of [m.signals, m.stops, m.crossings, m.ctrls]) for (const q of l || []) hold.add(q.x === undefined ? K(q[0], q[1]) : K(q.x, q.y));
  for (const r of m.roads) for (let i = 0, n = r.p.length / 2; i < n; i++) { const k = K(r.p[2 * i], r.p[2 * i + 1]); let l = use.get(k); if (!l) use.set(k, l = []); l.push([r, i, n]); }
  const dir = (r, i, j) => { const x = r.p[2 * j] - r.p[2 * i], y = r.p[2 * j + 1] - r.p[2 * i + 1], L = Math.hypot(x, y) || 1; return [x / L, y / L, L]; };
  // the map has little jogs of a meter or two in it. drop any point the street doesn't need, or they come out as wiggles
  const solid = (r, i, n) => { const k = K(r.p[2 * i], r.p[2 * i + 1]); return i === 0 || i === n - 1 || use.get(k).length > 1 || hold.has(k); };
  for (const r of m.roads) {
    const p = r.p, n = p.length / 2, keep = new Uint8Array(n), tol = r.c <= 1 ? 0.1 : r.c > 6 ? 0.5 : 0.35;
    const thin = (a, b) => { let w = tol * tol, at = -1; for (let i = a + 1; i < b; i++) { const d = segDist2(p[2 * i], p[2 * i + 1], p[2 * a], p[2 * a + 1], p[2 * b], p[2 * b + 1]); if (d > w) { w = d; at = i; } } if (at > 0) { keep[at] = 1; thin(a, at); thin(at, b); } };
    let a = 0; keep[0] = 1; for (let i = 1; i < n; i++) if (solid(r, i, n)) { keep[i] = 1; if (i > a + 1) thin(a, i); a = i; }
    r.p = p.filter((v, i) => keep[i >> 1]);
  }
  use.clear(); for (const r of m.roads) for (let i = 0, n = r.p.length / 2; i < n; i++) { const k = K(r.p[2 * i], r.p[2 * i + 1]); let l = use.get(k); if (!l) use.set(k, l = []); l.push([r, i, n]); }
  // where a street carries on through a shared point, both sides agree on one heading there. at.get(k) says which way road r leaves point i going d
  const lean = new Map(), id = new Map(m.roads.map((r, i) => [r, i])), tag = (r, i, d) => id.get(r) * 8192 + i * 2 + (d > 0 ? 1 : 0);
  for (const [k, l] of use) {
    const arms = []; for (const [r, i, n] of l) { if (r.c > 8) continue; for (const d of [1, -1]) if (i + d >= 0 && i + d < n) arms.push({ r, i, d, v: dir(r, i, i + d) }); }
    if (arms.length < 2 || l.length < 2 && !hold.has(k)) continue;
    const pairs = []; for (let a = 0; a < arms.length; a++) for (let b = a + 1; b < arms.length; b++) {
      const A = arms[a], B = arms[b], own = A.r === B.r; if (!own && (A.r.c !== B.r.c || A.r.o !== B.r.o || A.r.o && A.d === B.d)) continue;
      const t = Math.acos(clamp(-(A.v[0] * B.v[0] + A.v[1] * B.v[1]), -1, 1)); if (t < (own && Math.abs(A.i - B.i) > 1 ? 1.4 : BEND.most)) pairs.push([t - (own ? 0.35 : 0) - (A.r.n === B.r.n ? 0.2 : 0), A, B, t]);
    }
    pairs.sort((a, b) => a[0] - b[0]);
    for (const [, A, B, t] of pairs) { if (A.done || B.done) continue; A.done = B.done = 1; if (t < 0.01) continue; let x = A.v[0] - B.v[0], y = A.v[1] - B.v[1]; const L = Math.hypot(x, y); x /= L; y /= L; lean.set(tag(A.r, A.i, A.d), [x, y]); lean.set(tag(B.r, B.i, B.d), [-x, -y]); }
  }
  for (const r of m.roads) {
    const p = r.p, n = p.length / 2; if (n < 2) continue; const q = [p[0], p[1]];
    // a bend from a to b, both ends already known: the curve with the corner at c, or (through a shared point) one that leaves along u and lands along v
    const rough = r.c > 6 ? 2.2 : 1, curve = (f, bend, L) => { const N = Math.min(24, Math.max(1, Math.ceil(bend / BEND.turn / rough), Math.ceil(Math.sqrt(L * bend / 8 / BEND.off / rough / rough))), Math.max(1, Math.floor(L / BEND.least))); for (let k = 1; k < N; k++) { const [x, y] = f(k / N); q.push(R2(x), R2(y)); } };
    const put = (x, y) => { const e = q.length; if (Math.hypot(q[e - 2] - x, q[e - 1] - y) > 0.3) q.push(R2(x), R2(y)); };
    for (let i = 0; i < n; i++) {
      const x = p[2 * i], y = p[2 * i + 1], k = K(x, y), fixed = i === 0 || i === n - 1 || use.get(k).length > 1 || hold.has(k), back = i ? dir(r, i, i - 1) : null, on = i < n - 1 ? dir(r, i, i + 1) : null, far = L => Math.min(L / 2, BEND.long);
      const herm = (ax, ay, ux, uy, bx, by, vx, vy) => { const D = Math.hypot(bx - ax, by - ay); return t => { const s = 1 - t, c = D / 3, a = s * s * s, b = 3 * s * s * t, d = 3 * s * t * t, e = t * t * t; return [a * ax + b * (ax + ux * c) + d * (bx - vx * c) + e * bx, a * ay + b * (ay + uy * c) + d * (by - vy * c) + e * by]; }; };
      if (fixed) {
        const u = back && lean.get(tag(r, i, -1)), v = on && lean.get(tag(r, i, 1));
        if (u) { const T = far(back[2]), a = Math.acos(clamp(u[0] * back[0] + u[1] * back[1], -1, 1)), ax = x + back[0] * T, ay = y + back[1] * T; put(ax, ay); curve(herm(ax, ay, -back[0], -back[1], x, y, -u[0], -u[1]), a * 2.4, T); }
        if (i) q.push(x, y);
        if (v) { const T = far(on[2]), a = Math.acos(clamp(v[0] * on[0] + v[1] * on[1], -1, 1)), bx = x + on[0] * T, by = y + on[1] * T; curve(herm(x, y, v[0], v[1], bx, by, on[0], on[1]), a * 2.4, T); if (T < on[2] - 0.5) put(bx, by); }
        continue;
      }
      const a = Math.acos(clamp(-(back[0] * on[0] + back[1] * on[1]), -1, 1)); if (a < 0.02 || a > 2.6) { put(x, y); continue; }
      // a street that turns a hard corner gets a corner you can drive, not a sweeping bend through somebody's yard
      const most = Math.min(BEND.long, (r.c <= 1 ? 6 : r.c === 5 ? 4 : r.w * 0.45) / Math.max(0.05, Math.sin(a / 2) / 2)), T0 = Math.min(far(back[2]), most), T1 = Math.min(far(on[2]), most), ax = x + back[0] * T0, ay = y + back[1] * T0, bx = x + on[0] * T1, by = y + on[1] * T1;
      put(ax, ay); curve(t => { const s = 1 - t; return [s * s * ax + 2 * s * t * x + t * t * bx, s * s * ay + 2 * s * t * y + t * t * by]; }, a, T0 + T1); put(bx, by);
    }
    const e = q.length; if (e > 4 && Math.hypot(q[e - 4] - q[e - 2], q[e - 3] - q[e - 1]) < 0.3) q.splice(e - 4, 2);
    // a straight piece much over 200 meters goes missing when you stand at one end of it, so none are
    r.p = [q[0], q[1]]; for (let i = 0; i + 3 < q.length; i += 2) { const N = Math.ceil(Math.hypot(q[i + 2] - q[i], q[i + 3] - q[i + 1]) / 110); for (let k = 1; k < N; k++) r.p.push(R2(lerp(q[i], q[i + 2], k / N)), R2(lerp(q[i + 1], q[i + 3], k / N))); r.p.push(q[i + 2], q[i + 3]); }
  }
}
function prepare(m) {
  MAP = m; smooth(m);
  for (const r of m.roads) r.bb = bbox(r.p);
  for (const w of m.water) { w.bb = bbox(w.o.flat()); insert(w, "water", w.bb); }
  for (const r of m.rivers) { r.bb = bbox(r.p); insert(r, "rivers", [r.bb[0] - r.w, r.bb[1] - r.w, r.bb[2] + r.w, r.bb[3] + r.w]); }
  for (const p of m.rails) insert({ p }, "rails", bbox(p));
  m.under = elevate(m.roads).map(c => ({ x: c.x, y: c.y })); const raised = [];
  for (const r of m.roads) {
    insert(r, "roads", r.bb); const pad = r.z ? Math.max(r.w, r.w / 2 + 3 + BANK / SLOPE) : r.w;
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      const s = { r, i: i / 2, ax: r.p[i], ay: r.p[i + 1], bx: r.p[i + 2], by: r.p[i + 3], az: r.z ? r.z[i / 2] : 0, bz: r.z ? r.z[i / 2 + 1] : 0 };
      insert(s, "segs", [Math.min(s.ax, s.bx) - pad, Math.min(s.ay, s.by) - pad, Math.max(s.ax, s.bx) + pad, Math.max(s.ay, s.by) + pad]);
      if (r.z && r.c <= 7) raised.push(s);
    }
  }
  for (const b of m.buildings) {
    b.bb = bbox(b.p);
    b.cx = (b.bb[0] + b.bb[2]) / 2; b.cy = (b.bb[1] + b.bb[3]) / 2;
    insert(b, "buildings", b.bb);
  }
  banks(m.roads);
  for (const s of raised) {
    const hi = Math.max(s.az, s.bz), lo = Math.min(s.az, s.bz); s.bank = hi > 0.05 && hi <= BANK;
    if (hi > BANK && lo <= 4.6) { const x = (s.ax + s.bx) / 2, y = (s.ay + s.by) / 2; s.solid = !query(x - 8, y - 8, x + 8, y + 8, "segs").some(q => q.r.c <= 7 && Math.max(q.az, q.bz) < 1 && segDist2(x, y, q.ax, q.ay, q.bx, q.by) < 64); }      // dirt behind the walls, nobody drives through it
  }
  for (const a of m.areas) { a.bb = bbox(a.p); insert(a, "areas", a.bb); }
}

function parody(p) {
  if (p.as !== undefined) return p.as;                    // a town's own joke, see towns.js
  for (const [re, to] of BRAND) if (re.test(p.n || "")) return to;
  const l = BY_KIND[p.k];
  return l ? l[Math.abs(Math.round(p.x * 7 + p.y * 13)) % l.length] : null;
}

// ------------------------------------------------------------ input
const keys = {};
const mouse = { x: 0, y: 0, down: false, moved: 0, on: false };
const KEYMAP = { Equal: "Equal", Minus: "Minus", NumpadAdd: "NumpadAdd", NumpadSubtract: "NumpadSubtract", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left",
                 ArrowRight: "right", KeyD: "right", Space: "hb", ShiftLeft: "run", ShiftRight: "run", ControlLeft: "fire", ControlRight: "fire", KeyC: "behind" };
const press = [];                                         // functions called with each fresh key code
addEventListener("keydown", e => {
  if (e.metaKey || (e.ctrlKey && /^(Equal|Minus|Numpad)/.test(e.code))) return;          // leave the browser its own zoom
  if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (!e.repeat) for (const f of press) f(e.code, e);
});
addEventListener("keyup", e => { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; });
addEventListener("blur", () => { for (const k in keys) keys[k] = false; mouse.down = false; });

// gamepad, laid out like gta 6. this part only reads it. what each button does is padPress in main.js
const PADN = { 0: "PadA", 1: "PadB", 2: "PadX", 3: "PadY", 4: "PadLB", 8: "PadView", 9: "PadMenu", 10: "PadL3", 12: "PadUp", 13: "PadDown", 14: "PadLeft", 15: "PadRight" };
const PAD0 = { on: false, x: 0, y: 0, rx: 0, ry: 0, gas: 0, brake: 0, hb: false, shoot: false, punch: false, behind: false, down: false, right: false };
const pad = Object.assign({ was: [], at: [], name: "", state: "none" }, PAD0);
let padSeen = 0;
function pollPad() {
  let list; try { list = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []; } catch (e) { pad.state = "blocked"; pad.on = false; return; }      // some apps won't let a page look
  // phones list odd things as gamepads (fingerprint readers, volume keys). want one with sticks that's been touched last
  const g = list.filter(q => q.axes.length >= 2 && q.buttons.length >= 8).sort((a, b) => b.timestamp - a.timestamp)[0];
  if (!g) { if (pad.on) Object.assign(pad, PAD0, { was: [], at: [] }); pad.state = "none"; return; }
  const std = g.mapping === "standard", dz = v => { const a = Math.abs(v || 0); return a < 0.13 ? 0 : Math.sign(v) * Math.min(1, (a - 0.13) / 0.82); }, b = i => g.buttons[i] ? Math.max(g.buttons[i].value, g.buttons[i].pressed ? 1 : 0) : 0;
  let lt = b(6), rt = b(7), rx = g.axes[2], ry = g.axes[3];
  if (!std && g.axes.length >= 6) {                      // unmapped pads send triggers as sticks that sit at -1
    pad.rest = pad.rest || [...g.axes]; const low = i => pad.rest[i] < -0.8, t = i => low(i) ? clamp((g.axes[i] + 1) / 2, 0, 1) : 0;
    if (low(2)) { lt = Math.max(lt, t(2)); rt = Math.max(rt, t(5)); rx = g.axes[3]; ry = g.axes[4]; } else if (low(3)) { lt = Math.max(lt, t(3)); rt = Math.max(rt, t(4)); ry = g.axes[5]; } else { lt = Math.max(lt, t(4)); rt = Math.max(rt, t(5)); }
  }
  const used = g.buttons.some(q => q.pressed) || Math.abs(dz(g.axes[0])) + Math.abs(dz(g.axes[1])) > 0; if (used) padSeen = performance.now();
  if (!pad.on) { if (!used) { pad.state = "idle"; pad.name = g.id; return; } pad.on = true; pad.name = g.id; }
  Object.assign(pad, { state: "on", x: dz(g.axes[0]), y: dz(g.axes[1]), rx: dz(rx), ry: dz(ry), gas: rt, brake: lt, hb: b(0) > 0.5, shoot: b(5) > 0.5, punch: b(2) > 0.5 && b(13) < 0.5, behind: b(11) > 0.5, down: b(13) > 0.5, right: b(15) > 0.5 });
  // every button says so when it goes down. the d-pad also says whether it was a tap or a hold
  const now = performance.now(), say = c => { for (const f of press) f(c, {}); };
  for (const i in PADN) {
    const d = b(i) > 0.5, n = PADN[i]; if (d && !pad.was[i]) { pad.at[i] = now; say(n); } if (i > 12 && pad.at[i]) { if (!d) { pad.at[i] = 0; say(n + "Tap"); } else if (now - pad.at[i] > 350) { pad.at[i] = 0; say(n + "Hold"); } } pad.was[i] = d;
  }
}

// ------------------------------------------------------------ saved progress
const SAVE = { cash: 0, done: {}, vol: 0.7, cam: 0, quality: "auto", touch: "point", crime: false, fps: false, spots: [], me: "ryan" };
try {
  Object.assign(SAVE, JSON.parse(localStorage.getItem("gtb-save") || "{}"));
  const old = +localStorage.getItem("gtb-cash"); if (old && !SAVE.cash) SAVE.cash = old;       // from the first versions
} catch (e) {}
function save() { try { localStorage.setItem("gtb-save", JSON.stringify(SAVE)); } catch (e) {} }
