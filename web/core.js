// map data, spatial queries, road heights, input and saved progress. everything else builds on this.
// the game is 2d map meters: x east, y south, z up.
"use strict";
const $ = id => document.getElementById(id);
// arrive and leave are for a town coming and going while you drive, see towns.js
const hooks = { won: [], ready: [], arrive: [], leave: [], step: [], frame: [], screen: [], bigmap: [], hud: [] };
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
let used = null;                                 // which squares a town's in, so it can be taken back out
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
    let c = grid.get(k); if (used) used.add(k);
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

// numbers that came down as letters. Uint8Array.from does this in one line and takes twenty times as long, and there's megabytes of it
function unpack64(s) { const t = atob(s), n = t.length, o = new Uint8Array(n); for (let i = 0; i < n; i++) o[i] = t.charCodeAt(i); return o; }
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
  for (const { p } of query(x, y, x, y, "rails")) for (let i = 0; i + 3 < p.length; i += 2) if (segDist2(x, y, p[i], p[i + 1], p[i + 2], p[i + 3]) < 1.9 ** 2) return false;
  return true;
}
function buildingAt(x, y) {
  for (const b of query(x, y, x, y, "buildings"))
    if (!b.thin && x > b.bb[0] && x < b.bb[2] && y > b.bb[1] && y < b.bb[3] && inPoly(x, y, b.p)) return b;      // thin is a garden wall. those come down, bump.js has them
  return null;
}
// is this spot pavement? pad is how far past the edge still counts. a road going over or under it doesn't. ask this before you stand anything up next to a street: the street you measured from isn't the only one there, and it might bend
function paved(x, y, z = 0, pad = 0) {
  for (const s of query(x - pad, y - pad, x + pad, y + pad, "segs")) { const w = s.r.w / 2 + pad; if (s.r.c <= 7 && segDist2(x, y, s.ax, s.ay, s.bx, s.by) < w * w && Math.abs(lerp(s.az, s.bz, segT(x, y, s.ax, s.ay, s.bx, s.by)) - z) < 2.5) return true; }
  return false;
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
// little hills that aren't a road's: new Mound(x, y, r, high(x, y), foot(x, y)). nothing past r. high is what cars ride on, foot is the same with any steps in it. plaza.js has the only one
// it has to be a class with its numbers in an array, not a plain { x, y, r }. chrome keeps track of what shape a thing is, and every plain { x, y, r } in the game counts as the same kind. one of those gets a decimal where there used to be
// a whole number, chrome throws out the old shape, and the hill's still wearing it. so the fast version of groundAt came out broken, got thrown out and got made again, thousands of times, and a phone froze for up to a second at a time. tools/deoptcheck.js
class Mound { constructor(x, y, r, high, foot) { this.at = Float64Array.of(x, y, r); this.high = high; this.foot = foot; } }
const mounds = [];
// what's underfoot at height z: the road surface closest to where you already are, or dirt
const _g = { z: 0, road: null, seg: null, bank: false, wall: false, gx: 0, gy: 0 };
// a piece of road reaches half its width past its own end, flat. on a hill the next piece is already higher or lower than that, so a piece you're actually on beats one you're past the end of.
// without that you'd stay at the old height for 8 meters, then jump half a meter
function groundAt(x, y, z) {
  let past = false, bdd = 0, best = null, bh = 0, bd = Infinity, bs = null, eh = 0, ex = 0, ey = 0, wall = false;
  for (const s of query(x, y, x, y, "segs")) {
    if (s.r.c > 8) continue;
    const t = segT(x, y, s.ax, s.ay, s.bx, s.by);
    const dx = lerp(s.ax, s.bx, t) - x, dy = lerp(s.ay, s.by, t) - y, dd = dx * dx + dy * dy, h = lerp(s.az, s.bz, t), half = s.r.w / 2 + (h > BANK + 0.3 && s.r.c <= 7 ? walkW(s.r) : 0.7);      // up high it quits at the outside of the wall. it used to go a bit past, so two highways side by side had a floor between them that you couldn't see
    if (s.bank || s.berm) {                       // the grass slope beside anything raised a little
      const d = Math.sqrt(dd), left = (s.bx - s.ax) * dy - (s.by - s.ay) * dx < 0, B = s.r.bank, run = left ? lerp(B.l[s.i], B.l[s.i + 1], t) : lerp(B.r[s.i], B.r[s.i + 1], t), e = d - B.half;
      if (e > 0 && e < run) { const T = lerp(B.t[s.i], B.t[s.i + 1], t), u = e / run, q = T * hill(u); if (q > eh) { const k = T * hillD(u) / run / d; eh = q; ex = dx * k; ey = dy * k; } }
    }
    if (dd > half * half) continue;
    if (h > z + 1.3 && !s.bank) { if (s.solid) wall = true; continue; }                    // that one is overhead
    const d = Math.abs(h - z);
    const over = (t <= 0 || t >= 1) && dd > 0.0001 && Math.abs(dx * (s.bx - s.ax) + dy * (s.by - s.ay)) > 0.01, slope = best && Math.abs(h - bh) > 0.002 && Math.abs(h - bh) < 0.8;
    if (slope && over !== past ? past : slope && s.r === best ? dd < bdd : d < bd - 0.05 || (d < bd + 0.05 && best && s.r.c < best.c)) { bd = slope ? d : Math.min(bd, d); best = s.r; bh = h; bs = s; bdd = dd; past = over; }
  }
  for (const m of mounds) if (Math.abs(x - m.at[0]) < m.at[2] && Math.abs(y - m.at[1]) < m.at[2]) { const h = m.high(x, y); if (h > eh) { eh = h; ex = (m.high(x + 0.1, y) - m.high(x - 0.1, y)) * 5; ey = (m.high(x, y + 0.1) - m.high(x, y - 0.1)) * 5; } }
  if (bs && bs.berm && bh > z + 0.35 && z < eh + 0.3) wall = true;      // you're on the grass, looking at the side of the wall
  _g.z = bh; _g.road = best; _g.seg = bs; _g.bank = false; _g.wall = wall; _g.gx = _g.gy = 0;
  if (eh > bh && !(best && best.c <= 6)) { _g.z = eh; _g.road = _g.seg = null; _g.bank = true; _g.gx = ex; _g.gy = ey; }
  else if (bs && bs.az !== bs.bz) { const ux = bs.bx - bs.ax, uy = bs.by - bs.ay, k = (bs.bz - bs.az) / (ux * ux + uy * uy || 1); _g.gx = ux * k; _g.gy = uy * k; }
  return _g;
}

// ------------------------------------------------------------ overpasses
// osm says which ways are bridges but not how high. bridges over a road, and long ones over water, go up;
// the roads feeding them ramp down at a normal grade.
// the interstate sits up on a bank the whole way, RISE meters, with grass slopes you can take at speed.
const DECK = 6.6, GRADE = 0.06, RISE = 1.4, SLOPE = 0.2, BANK = 2.6;       // over BANK it's walls and rails instead of grass
// every slope in town has this shape: level at the top, level at the bottom, and no corners. 0 is the top, 1 is the bottom. hillD is how steep, hillU goes the other way
const hill = u => 1 - u * u * (3 - 2 * u), hillD = u => 6 * u * (1 - u), hillU = h => 0.5 - Math.sin(Math.asin(clamp(2 * h - 1, -1, 1)) / 3);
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
// ------------------------------------------------------------ curbs
// the walks on the big roads sit CURB meters up, with a lip you bump over. everything that cares asks kerbAt(x, y), which says how far up that spot is, 0 to 1.
// world.js draws it from the same numbers, so what you see is what you hit. it comes down to nothing at driveways, side streets, lots, tracks and corners.
const CURB = 0.18, SKIRT = 2.4;                  // SKIRT is how far the grass behind the walk takes to get back down
const NO_WALK = /interstate|frontage|freeway|cardinal|fannett|frint road|tyrrell park|keith road|end of the world|erie street/i;      // feeders and country roads. they've got ditches
const curbed = r => r.c >= 2 && r.c <= 4 && r.s !== 0;
const flatSeg = s => s.az <= 0.05 && s.bz <= 0.05;
// does the other road carry on the same way from this end, or is it a corner?
function straight(r, at, o) {
  return !!onward(r, at, o);
}
// the next point on the other road, if it does
function onward(r, at, o) {
  const n = r.p.length, x = r.p[at ? n - 2 : 0], y = r.p[at ? n - 1 : 1], dir = (p, i, j) => { const a = p[j] - p[i], b = p[j + 1] - p[i + 1], l = Math.hypot(a, b) || 1; return [a / l, b / l]; }, A = at ? dir(r.p, n - 2, n - 4) : dir(r.p, 0, 2);
  for (let i = 0; i < o.p.length; i += 2) if (o.p[i] === x && o.p[i + 1] === y) for (const j of [i - 2, i + 2]) if (o.p[j] !== undefined) { const B = dir(o.p, i, j); if (A[0] * B[0] + A[1] * B[1] < -0.9) return [o.p[j], o.p[j + 1]]; }
  return null;
}
let ends = new Map();                            // "x,y" -> every road with a point there
// how much curb there is along each side, every half meter: [left, right]. worked out once, the first time somebody gets close
function lips(r) {
  if (r.lip) return r.lip; const p = r.p, n = p.length / 2, D = [0], ready = typeof PHOTO !== "undefined" && PHOTO.on; for (let i = 1; i < n; i++) D.push(D[i - 1] + Math.hypot(p[2 * i] - p[2 * i - 2], p[2 * i + 1] - p[2 * i - 1]));
  const T = D[n - 1], M = Math.ceil(T * 2) + 1, out = [new Float32Array(M + 1).fill(1), new Float32Array(M + 1).fill(1)], half = r.w / 2, ww = walkW(r), rails = query(r.bb[0] - 9, r.bb[1] - 9, r.bb[2] + 9, r.bb[3] + 9, "rails");
  for (const [e, k] of [[0, 1], [1, -1]]) {
    const cuts = []; let open = null, i = 0;
    for (let d = 0; d <= T; d += 1.5) {
      while (i < n - 2 && D[i + 1] < d) i++; const L = D[i + 1] - D[i] || 1, t = (d - D[i]) / L, nx = -(p[2 * i + 3] - p[2 * i + 1]) / L * k, ny = (p[2 * i + 2] - p[2 * i]) / L * k, x = lerp(p[2 * i], p[2 * i + 2], t), y = lerp(p[2 * i + 1], p[2 * i + 3], t), at = o => [x + nx * o, y + ny * o];
      if (ready && PHOTO.paved(...at(half + ww + 1.4)) > 0.5 && WORLD.urbanAt(...at(half + ww + 5)) > 0.5) { if (open && d - open[1] < 4) open[1] = d; else cuts.push(open = [d, d]); }
      const [wx, wy] = at(half + 1); for (const q of rails) for (let j = 0; j + 3 < q.p.length; j += 2) if (segDist2(wx, wy, q.p[j], q.p[j + 1], q.p[j + 2], q.p[j + 3]) < 9) cuts.push([d, d, 1]);
    }
    // a lot that runs the whole block gets a way in every so often. the rest of it is curb
    const l = cuts.flatMap(([a, b, rail]) => rail ? [[a - 1, b + 1]] : b - a < 13 ? [[a - 1.5, b + 1.5]] : Array.from({ length: Math.max(1, Math.round((b - a) / 38)) }, (_, j, N = Math.max(1, Math.round((b - a) / 38))) => { const m = a + (b - a) * (j + 0.5) / N; return [m - 3.5, m + 3.5]; }));
    // and where the walk just stops, or the street gets wider or skinnier, it ramps down
    for (const at of [0, 1]) { const o = (ends.get(p[at ? 2 * n - 2 : 0] + "," + p[at ? 2 * n - 1 : 1]) || []).filter(q => q !== r); if (!o.length || o.length === 1 && curbed(o[0]) && (Math.abs(o[0].w - r.w) > 0.3 || !straight(r, at, o[0]))) l.push(at ? [T, T] : [0, 0]); }
    const f = out[e]; for (const [a, b] of l) for (let m = Math.max(0, Math.floor((a - 1.3) * 2)); m <= Math.min(M, Math.ceil((b + 1.3) * 2)); m++) f[m] = Math.min(f[m], clamp(Math.max(a - m / 2, m / 2 - b, 0) / 1.2, 0, 1));
  }
  r.lipD = D; const done = ready || typeof PHOTO === "undefined"; if (done) r.lip = out; return out;
}
// 0 is street level or plain ground, 1 is up on the walk. thru skips the part where pavement wins, for drawing: world.js cuts that out itself
const goesOn = (r, z) => { const l = r.goes || (r.goes = []); if (l[z] === undefined) { const m = z ? r.p.length - 2 : 0; l[z] = (ends.get(r.p[m] + "," + r.p[m + 1]) || []).some(q => q !== r && curbed(q) && Math.abs(q.w - r.w) < 0.3 && straight(r, z, q)); } return l[z]; };
const _near = []; let nearCurb = new Map();      // 32 m squares with a curb in them -> every street that has a say
function curbGrid(segs) {
  const g = new Map(), has = new Set(); for (const s of segs) { const pad = s.r.w / 2 + 2.4 + SKIRT; for (let i = Math.floor((Math.min(s.ax, s.bx) - pad) / 32); i <= Math.floor((Math.max(s.ax, s.bx) + pad) / 32); i++) for (let j = Math.floor((Math.min(s.ay, s.by) - pad) / 32); j <= Math.floor((Math.max(s.ay, s.by) + pad) / 32); j++) { const k = cellKey(i, j), l = g.get(k); if (l) l.push(s); else g.set(k, [s]); if (curbed(s.r) && flatSeg(s)) has.add(k); } }
  for (const k of g.keys()) if (!has.has(k)) g.delete(k); nearCurb = g;
}
// the same thing for a few squares at a time, when a town shows up or goes away
function curbSquares(segs) { const l = new Map(); for (const s of segs) { const pad = s.r.w / 2 + 2.4 + SKIRT; for (let i = Math.floor((Math.min(s.ax, s.bx) - pad) / 32); i <= Math.floor((Math.max(s.ax, s.bx) + pad) / 32); i++) for (let j = Math.floor((Math.min(s.ay, s.by) - pad) / 32); j <= Math.floor((Math.max(s.ay, s.by) + pad) / 32); j++) { const k = cellKey(i, j); if (!l.has(k)) l.set(k, [i, j]); } } return [...l.values()]; }
function curbAgain(squares) {
  for (const [i, j] of squares) { const x = i * 32, y = j * 32, l = query(x - 24, y - 24, x + 56, y + 56, "segs").filter(({ r, ax, ay, bx, by }) => { const pad = r.w / 2 + 2.4 + SKIRT; return r.c <= 8 && Math.min(ax, bx) - pad < x + 32 && Math.max(ax, bx) + pad >= x && Math.min(ay, by) - pad < y + 32 && Math.max(ay, by) + pad >= y; }), k = cellKey(i, j); if (l.some(s => curbed(s.r) && flatSeg(s))) nearCurb.set(k, l); else nearCurb.delete(k); }
}
function kerbAt(x, y, thru = false) {
  const here = nearCurb.get(cellKey(Math.floor(x / 32), Math.floor(y / 32))); if (!here) return 0; let best = 0, cut = 1, n = 0;
  for (const s of here) {
    const r = s.r; if (r.c > 8) continue; const reach = r.w / 2 + 2.2 + SKIRT; if (x < Math.min(s.ax, s.bx) - reach || x > Math.max(s.ax, s.bx) + reach || y < Math.min(s.ay, s.by) - reach || y > Math.max(s.ay, s.by) + reach) continue;
    const dx = s.bx - s.ax, dy = s.by - s.ay, L = Math.hypot(dx, dy); if (L < 0.01) continue; const raw = ((x - s.ax) * dx + (y - s.ay) * dy) / (L * L), t = clamp(raw, 0, 1); if (lerp(s.az, s.bz, t) > 0.8) continue;
    const e = Math.hypot(s.ax + dx * t - x, s.ay + dy * t - y) - r.w / 2, past = Math.abs(raw - t) * L, z = raw < 0 ? 0 : 1;
    if (past > 0.1 && (z ? s.i === r.p.length / 2 - 2 : s.i === 0)) {      // off the end of it. the pavement's rounded there unless it runs into another street, and the walk only goes on if the street does
      if (e < 0 ? past > 1.7 && r.stop && r.stop[z] : past > 1.7 || curbed(r) && !goesOn(r, z)) continue;
    }
    if (!curbed(r) || !flatSeg(s)) { cut = Math.min(cut, clamp((e - (flatSeg(s) ? 0.35 : walkW(r))) / 1.5, 0, 1)); if (cut <= 0) return 0; continue; }
    if (r.med && r.onMed && !thru && e + r.w / 2 < 1 && r.onMed(s.i, t)) return 1;      // the one down the middle of mlk
    if (e < 0 && !thru) return 0; if (e < 4) { let q = _near[n] || (_near[n] = {}); n++; q.r = r; q.e = Math.max(0, e); q.x = dx / L; q.y = dy / L; }
    const ww = walkW(r); if (e > ww + SKIRT) continue; const l = lips(r), f = l[(dx * (y - s.ay) - dy * (x - s.ax)) > 0 ? 0 : 1], at = clamp(r.lipD[s.i] + t * L, 0, r.lipD[r.lipD.length - 1]) * 2, m = Math.floor(at);
    best = Math.max(best, lerp(f[m], f[m + 1], at - m) * (e > ww ? 1 - (e - ww) / SKIRT : 1));
  }
  if (!best) return 0;
  // the corner itself is ramped, for the crosswalks and anybody who turns too tight
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = _near[i], b = _near[j]; if (a.r !== b.r && Math.abs(a.x * b.y - a.y * b.x) > 0.45) cut = Math.min(cut, clamp((Math.hypot(a.e, b.e) - 1) / 1.8, 0, 1)); }
  best *= cut; return best * best * (3 - 2 * best);      // no corners on the ramps either
}
// ------------------------------------------------------------ porches
// porches, steps, patios and pads: anything low and flat that got poured on top of the ground. world.js puts them in here while it builds a block and takes them out when it drops it.
// floorAt(x, y) is how high the top of it is, or 0. it reaches STEP past the edge, so a foot's already up when it gets there instead of going through the front
const STEP = 0.22, floors = new Map();
function addFloor(p, y) {
  const bb = [Infinity, Infinity, -Infinity, -Infinity], f = { p, y, bb, at: [] }; for (let i = 0; i < p.length; i += 2) { bb[0] = Math.min(bb[0], p[i] - STEP); bb[1] = Math.min(bb[1], p[i + 1] - STEP); bb[2] = Math.max(bb[2], p[i] + STEP); bb[3] = Math.max(bb[3], p[i + 1] + STEP); }
  for (let i = Math.floor(bb[0] / 8); i <= Math.floor(bb[2] / 8); i++) for (let j = Math.floor(bb[1] / 8); j <= Math.floor(bb[3] / 8); j++) { const k = cellKey(i, j), l = floors.get(k); if (l) l.push(f); else floors.set(k, [f]); f.at.push(k); }
  return f;
}
function dropFloor(f) { for (const k of f.at) { const l = floors.get(k), i = l ? l.indexOf(f) : -1; if (i >= 0) l.splice(i, 1); if (l && !l.length) floors.delete(k); } }
function floorAt(x, y) {
  const l = floors.get(cellKey(Math.floor(x / 8), Math.floor(y / 8))); let best = 0; if (!l) return 0;
  for (const { p, y: h, bb } of l) {
    if (h <= best || x < bb[0] || y < bb[1] || x > bb[2] || y > bb[3]) continue; let on = inPoly(x, y, p);
    for (let i = 0, n = p.length; i < n && !on; i += 2) on = segDist2(x, y, p[i], p[i + 1], p[(i + 2) % n], p[(i + 3) % n]) < STEP * STEP; if (on) best = h;
  }
  return best;
}
// how high somebody's feet go at (x, y), on top of p.z. dirt is how thick the plain ground is there
function footing(x, y, z, dirt) {
  for (const m of mounds) if (Math.hypot(x - m.at[0], y - m.at[1]) < m.at[2] && z < 5) { const h = m.foot(x, y); if (h > 0 || z > 0.02) return h - z + 0.062; }
  if (z >= 0.5) return groundAt(x, y, z).road ? 0.105 : dirt; const k = kerbAt(x, y);
  return Math.max(k ? lerp(0.075, 0.105 + CURB, k) : groundAt(x, y, z).road ? 0.105 : dirt, floorAt(x, y));
}
// how far out each slope runs. shorter where a street, a ramp or a building is in the way
function banks(roads) {
  for (const r of roads) {
    if (!r.z || r.c > 7) continue;
    const n = r.p.length / 2, half = r.w / 2 + walkW(r) + 0.2, o = offsets(r.p), B = { l: new Float32Array(n), r: new Float32Array(n), t: new Float32Array(n), on: [], half }; r.bank = B;      // how far out it runs on each side, and how high the top of the grass is
    // too high for grass, the dirt sinks away along the wall instead of just stopping
    for (let i = 0; i < n; i++) B.t[i] = r.z[i] <= BANK ? r.z[i] : BANK * hill(Math.min(1, (r.z[i] - BANK) / 2.4));
    for (let i = 0; i < n; i++) for (const k of [1, -1]) {
      const z = B.t[i], ox = o[2 * i] * k, oy = o[2 * i + 1] * k, m = Math.hypot(ox, oy) || 1; let run = z / SLOPE; if (z <= 0.05) { (k > 0 ? B.l : B.r)[i] = 0.15; continue; }
      const X = r.p[2 * i], Y = r.p[2 * i + 1], ex = X + ox / m * (half + run), ey = Y + oy / m * (half + run), by = new Set(); for (const s of query(Math.min(X, ex), Math.min(Y, ey), Math.max(X, ex), Math.max(Y, ey), "segs")) if (s.r !== r && s.r.c > 1 && s.r.c <= 8 && segDist2(X, Y, s.ax, s.ay, s.bx, s.by) < (half + run + s.r.w / 2 + 2.6) ** 2) by.add(s);      // the only streets close enough to matter
      for (let d = 0.3; d < run; d += 0.5) {
        const x = r.p[2 * i] + ox / m * (half + d), y = r.p[2 * i + 1] + oy / m * (half + d); let q = Infinity;
        for (const s of by) { if (segDist2(x, y, s.ax, s.ay, s.bx, s.by) < (s.r.w / 2 + walkW(s.r) + 0.3) ** 2) q = Math.min(q, lerp(s.az, s.bz, segT(x, y, s.ax, s.ay, s.bx, s.by))); }
        if (buildingAt(x, y)) q = 0;
        if (q < z - 0.03) run = Math.min(run, d / Math.max(0.05, hillU(q / z)));
      }
      (k > 0 ? B.l : B.r)[i] = Math.max(run, 0.15);
    }
    // where something's in the way it pulls in a little at a time
    for (const R of [B.l, B.r]) for (let k = 0; k < 4; k++) { const w = R.slice(); for (let i = 1; i + 1 < n; i++) R[i] = Math.min(w[i], (w[i - 1] + w[i] * 2 + w[i + 1]) / 4 + 0.3); }
  }
}
// who goes over who, and how high everything is.
// 1. every place two roads cross without meeting, one goes over: the freeway over a street, unless the street's a real bridge and the freeway isn't.
// 2. where pavement overlaps because two roads merge or split, they're glued: same height, so there's nothing to put a wall between.
// 3. heights start at the crossings and the interstate and run downhill from there at a normal grade, through every road that's hooked on.
const GAP = 5.9;
// a low spot, where a street goes down under another one. dip in map.json is [x, y of the middle, which way the street runs there, half of the flat part, how long each ramp is, how deep]. dip.js does the walls and the water
const dipZ = ([x, y, ux, uy, flat, ramp, deep], px, py) => -deep * hill(clamp((Math.abs((px - x) * ux + (py - y) * uy) - flat) / ramp, 0, 1));
function* elevate(roads) {      // a second of work for a whole city, so it stops for air every so often
  let tick = 0;
  const K = (x, y) => x + "," + y, drive = roads.filter(r => r.c <= 7), R1 = v => Math.round(v * 100) / 100, C = 40;
  const plen = p => { let L = 0; for (let i = 0; i + 3 < p.length; i += 2) L += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); return L; };
  const box = (x0, y0, x1, y1, f) => { for (let i = Math.floor(Math.min(x0, x1) / C); i <= Math.floor(Math.max(x0, x1) / C); i++) for (let j = Math.floor(Math.min(y0, y1) / C); j <= Math.floor(Math.max(y0, y1) / C); j++) f(i * 4096 + j); };
  const gridOf = (list, pad) => { const g = new Map(); for (const r of list) for (let i = 0; i + 3 < r.p.length; i += 2) { const s = [r, i]; box(Math.min(r.p[i], r.p[i + 2]) - pad, Math.min(r.p[i + 1], r.p[i + 3]) - pad, Math.max(r.p[i], r.p[i + 2]) + pad, Math.max(r.p[i + 1], r.p[i + 3]) + pad, k => { let l = g.get(k); if (!l) g.set(k, l = []); l.push(s); }); } return g; };
  // put a point into a road, t of the way along segment i
  const cuts = new Map(), cut = (r, i, t, x, y) => { let l = cuts.get(r); if (!l) cuts.set(r, l = []); l.push([i / 2 + t, x, y]); };
  const splice = () => { for (const [r, l] of cuts) { l.sort((a, b) => a[0] - b[0]); const q = []; let k = 0; for (let i = 0; i < r.p.length; i += 2) { q.push(r.p[i], r.p[i + 1]); while (k < l.length && l[k][0] < i / 2 + 1) { const [, x, y] = l[k++], n = q.length; if ((q[n - 2] !== x || q[n - 1] !== y) && (r.p[i + 2] !== x || r.p[i + 3] !== y)) q.push(x, y); } } r.p = q; } cuts.clear(); };

  // crossings
  const X = [], big = drive.filter(r => r.c <= 1 || r.up || r.b && r.c <= 6), g0 = gridOf(big, 0), seen = new Set();
  const over = (a, b) => { if (a.dip || b.dip) return a.dip ? b : a; const A = a.c <= 1, B = b.c <= 1; if (A !== B) { const f = A ? a : b, o = A ? b : a; return o.b && !f.b ? o : f; } if (!a.b !== !b.b) return a.b ? a : b; if (a.c !== b.c) return a.c < b.c ? a : b; return (a.d || 0) >= (b.d || 0) ? a : b; };
  for (const r of drive) { if (!(++tick % 150)) yield; for (let i = 0; i + 3 < r.p.length; i += 2) {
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
  } } yield;
  const meet = new Map(); for (const r of drive) for (const i of [0, r.p.length - 2]) { const k = K(r.p[i], r.p[i + 1]); if (!meet.has(k)) meet.set(k, []); meet.get(k).push(r); }
  const kin = r => { const s = new Set([r]); for (let n = 0; n < 2; n++) for (const q of [...s]) for (const i of [0, q.p.length - 2]) for (const o of meet.get(K(q.p[i], q.p[i + 1])) || []) if (o.c === q.c) s.add(o); return s; };
  for (const c of X) { c.A = kin(c.up); c.B = kin(c.lo); } yield;

  // little pieces, so the ramps can bend: the interstate, what's hooked to it, and anything near a crossing
  const hop = new Set(drive.filter(r => r.c <= 1 || r.up));
  { const near = new Set(); for (const r of hop) for (let i = 0; i < r.p.length; i += 2) near.add(K(r.p[i], r.p[i + 1])); for (let k = 0; k < 2; k++) { const l = drive.filter(r => { for (let i = 0; i < r.p.length; i += 2) if (near.has(K(r.p[i], r.p[i + 1]))) return true; return false; }); for (const r of l) { hop.add(r); for (const i of [0, r.p.length - 2]) near.add(K(r.p[i], r.p[i + 1])); } } }
  for (const r of drive) if (r.b && r.c <= 6 || X.some(c => c.x > r.bb[0] - 230 && c.x < r.bb[2] + 230 && c.y > r.bb[1] - 230 && c.y < r.bb[3] + 230)) hop.add(r);
  yield; const extra = new Set();                         // every point that got put in. the ones that turn out not to matter come back out at the end
  for (const r of hop) {
    const q = [r.p[0], r.p[1]];
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      const L = Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1]), n = Math.min(180, Math.max(1, Math.ceil(L / 6)));
      for (let k = 1; k <= n; k++) { const x = k === n ? r.p[i + 2] : R1(lerp(r.p[i], r.p[i + 2], k / n)), y = k === n ? r.p[i + 3] : R1(lerp(r.p[i + 1], r.p[i + 3], k / n)); q.push(x, y); if (k < n) extra.add(K(x, y)); }
    }
    r.p = q;
  }

  // glue
  const G = [], fast = drive.filter(r => hop.has(r) && r.c <= 6), g1 = gridOf(fast, 0);
  const clear = (a, b, x, y) => { for (const c of X) if (Math.abs(c.x - x) < c.wide && Math.abs(c.y - y) < c.wide && Math.hypot(c.x - x, c.y - y) < c.wide && (c.A.has(a) && c.B.has(b) || c.A.has(b) && c.B.has(a))) return true; return false; };
  yield; for (const r of fast) { if (!(++tick % 30)) yield; for (let i = 0; i < r.p.length; i += 2) {
    const x = r.p[i], y = r.p[i + 1], best = new Map();
    box(x - 15, y - 15, x + 15, y + 15, k => { for (const s of g1.get(k) || []) { const [o, j] = s; if (o === r) continue; const d = segDist2(x, y, o.p[j], o.p[j + 1], o.p[j + 2], o.p[j + 3]), w = (r.w + o.w) / 2 + (r.c > 1 && o.c > 1 ? 2.5 : -0.5); if (d < w * w && d < (best.get(o) || [1e9])[0]) best.set(o, [d, j]); } });
    // next to the end of a road is that far down the road from it, not right beside it
    for (const [o, [d, j]] of best) { if (clear(r, o, x, y)) continue; const t = segT(x, y, o.p[j], o.p[j + 1], o.p[j + 2], o.p[j + 3]); const e = Math.max(0.02, 0.6 / (Math.hypot(o.p[j + 2] - o.p[j], o.p[j + 3] - o.p[j + 1]) || 1)); if (t <= e || t >= 1 - e) { const m = t < 0.5 ? j : j + 2, ux = o.p[j + 2] - o.p[j], uy = o.p[j + 3] - o.p[j + 1]; G.push([K(x, y), K(o.p[m], o.p[m + 1]), Math.abs((x - o.p[m]) * ux + (y - o.p[m + 1]) * uy) / (Math.hypot(ux, uy) || 1)]); } else { const px = R1(lerp(o.p[j], o.p[j + 2], t)), py = R1(lerp(o.p[j + 1], o.p[j + 3], t)); cut(o, j, t, px, py); extra.add(K(px, py)); G.push([K(x, y), K(px, py)]); } }
  } }
  splice(); yield;

  const h = new Map(), adj = new Map(), link = (a, b, L) => { if (!adj.has(a)) adj.set(a, []); if (!adj.has(b)) adj.set(b, []); adj.get(a).push([b, L]); adj.get(b).push([a, L]); };
  for (const r of drive) for (let i = 0; i + 3 < r.p.length; i += 2) link(K(r.p[i], r.p[i + 1]), K(r.p[i + 2], r.p[i + 3]), Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1]));
  for (const [a, b, L = 0] of G) if (a !== b) link(a, b, L < 0.02 ? 0 : L);
  yield;
  // anything that has to be up stays level for FLAT meters past where it has to be, then heads down. rounding off the top eats into that and not into the headroom
  let open = []; const lift = (k, v) => { if ((h.get(k) || 0) < v - 0.005) { h.set(k, v); open.push(k); } };
  const raise = (k, v) => { const far = new Map([[k, 0]]), q = [k]; lift(k, v); while (q.length) { const a = q.shift(), d = far.get(a); for (const [b, L] of adj.get(a) || []) { const e = d + L; if (e <= FLAT && e < (far.get(b) ?? 1e9) - 0.01) { far.set(b, e); lift(b, v); q.push(b); } } } };
  const steep = new Map(); for (const r of drive) if (r.steep) for (let i = 0; i < r.p.length; i += 2) steep.set(K(r.p[i], r.p[i + 1]), r.steep);      // a road that says how steep its ramps are, like the bridge on downleaux
  const spread = () => { while (open.length) { const next = [], was = open; open = next; for (const k of was) for (const [o, L] of adj.get(k) || []) { const v = h.get(k) - L * Math.max(GRADE, Math.min(steep.get(k) || 0, steep.get(o) || 0)); if (v > 0.05) lift(o, v); } } };
  for (const r of drive) if (r.c <= 1) for (let i = 0; i < r.p.length; i += 2) raise(K(r.p[i], r.p[i + 1]), RISE);
  // stretches the map says stay up (up: 1, or how many meters). a town's streets go under those, and the town isn't here yet to ask
  for (const r of drive) if (r.up) for (let i = 0; i < r.p.length; i += 2) raise(K(r.p[i], r.p[i + 1]), r.up > 1 ? r.up : DECK);
  // long bridges over the water
  for (const r of drive) if (r.b && r.c <= 6 && plen(r.p) >= 130) for (let i = 0; i < r.p.length; i += 2) if (inWater(r.p[i], r.p[i + 1])) raise(K(r.p[i], r.p[i + 1]), DECK + 1.4);
  spread(); yield;
  const zAt = (r, x, y) => { let b = 1e9, z = 0; for (let i = 0; i + 3 < r.p.length; i += 2) { const d = segDist2(x, y, r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3]); if (d < b) { b = d; z = lerp(h.get(K(r.p[i], r.p[i + 1])) || 0, h.get(K(r.p[i + 2], r.p[i + 3])) || 0, segT(x, y, r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3])); } } return z; };
  for (const c of X) { c.on = []; for (const r of c.A) for (let i = 0; i < r.p.length; i += 2) if (Math.hypot(r.p[i] - c.x, r.p[i + 1] - c.y) < c.reach + 6) c.on.push(K(r.p[i], r.p[i + 1])); }
  for (let n = 0; n < 5; n++) { let any = false; for (const c of X) { const z = zAt(c.lo, c.x, c.y) + (c.lo.dip ? dipZ(c.lo.dip, c.x, c.y) : 0) + GAP; for (const k of c.on) if ((h.get(k) || 0) < z - 0.02) { raise(k, z); any = true; } } spread(); yield; if (!any) break; }
  yield* round(h, adj); yield;
  for (const r of drive) if (r.dip) for (let i = 0; i < r.p.length; i += 2) { const v = dipZ(r.dip, r.p[i], r.p[i + 1]); if (v < -0.01) h.set(K(r.p[i], r.p[i + 1]), v); }
  tidy(drive, h, extra); yield;
  for (const r of drive) {
    let any = false; const z = [];
    for (let i = 0; i < r.p.length; i += 2) { const v = h.get(K(r.p[i], r.p[i + 1])) || 0; z.push(v); if (v) any = true; }
    if (any) r.z = z;
  }
  return X;
}
// a hill made of straight ramps has a corner at the top and another one at the bottom. this rounds them off: every point moves toward the average of what it's hooked to, closer ones counting more,
// till a corner's spread out over about ROUND meters each way. flat stays flat, a ramp stays a ramp, and roads that share a point still do
const ROUND = 12, FLAT = 16;
function* round(h, adj) {
  const id = new Map(), keys = [], add = k => { if (!id.has(k)) { id.set(k, keys.length); keys.push(k); } };
  const far = new Map(), q = []; for (const k of h.keys()) { far.set(k, 0); q.push(k); } for (let i = 0; i < q.length; i++) { const k = q[i], d = far.get(k); if (d > 45) continue; for (const [o, L] of adj.get(k) || []) if (!far.has(o)) { far.set(o, d + L); q.push(o); } }      // everything that's up, and the flat part it runs out onto
  for (const k of far.keys()) add(k); const n = keys.length, z = new Float64Array(n), m = new Float64Array(n), to = [], w = [];
  // first go, two roads glued together are one point. second go they're only pulled together, so a road that's glued to one neighbor and then another doesn't come out in steps
  for (const loose of [0, 1]) {
    const up = Array.from({ length: n }, (_, i) => i), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, near = L => L < 0.02;
    if (!loose) for (let i = 0; i < n; i++) for (const [o, L] of adj.get(keys[i])) if (near(L) && far.has(o)) up[root(i)] = root(id.get(o));
    z.fill(0); m.fill(0); for (let i = 0; i < n; i++) { to[i] = []; w[i] = h.get(keys[i]) || 0; }
    for (let i = 0; i < n; i++) { const a = root(i); z[a] = Math.max(z[a], w[i]); for (const [o, L] of adj.get(keys[i])) { const c = id.has(o) ? root(id.get(o)) : a; if (c === a) continue; to[a].push(c, 1 / Math.max(L, 1)); if (!near(L)) m[a] += L / 2; } }
    const T = ROUND * ROUND / 4, was = z.slice(); yield;
    for (let it = 0; it < 80; it++) { if (it % 8 === 7) yield; let most = 0; for (let j = 0; j < n; j++) { const i = it & 1 ? n - 1 - j : j, l = to[i]; if (!l.length) continue; const M = Math.max(m[i], 0.5); let a = was[i] * M, b = M; for (let e = 0; e < l.length; e += 2) { a += T * l[e + 1] * z[l[e]]; b += T * l[e + 1]; } const v = a / b; most = Math.max(most, Math.abs(v - z[i])); z[i] = v; } if (most < 0.002) break; }
    for (let i = 0; i < n; i++) { const v = z[root(i)]; if (v > 0.015) h.set(keys[i], v); else h.delete(keys[i]); }
  }
}
// take back out every point that isn't doing anything: in line with its neighbors, going down the same slope, and nobody else's
function tidy(roads, h, extra) {
  const K = (x, y) => x + "," + y, use = new Map(); for (const r of roads) for (let i = 0; i < r.p.length; i += 2) { const k = K(r.p[i], r.p[i + 1]); use.set(k, (use.get(k) || 0) + 1); }
  for (const r of roads) {
    const p = r.p, n = p.length / 2, z = Array.from({ length: n }, (_, i) => h.get(K(p[2 * i], p[2 * i + 1])) || 0), long = r.c <= 1 || r.c === 5 ? 12.5 : 22.5, q = [p[0], p[1]]; let a = 0;
    const ok = b => { const dx = p[2 * b] - p[2 * a], dy = p[2 * b + 1] - p[2 * a + 1], L = Math.hypot(dx, dy); if (L > long || L < 0.01) return false; for (let i = a + 1; i < b; i++) { const ex = p[2 * i] - p[2 * a], ey = p[2 * i + 1] - p[2 * a + 1], t = (ex * dx + ey * dy) / (L * L); if (Math.abs(ex * dy - ey * dx) / L > 0.03 || Math.abs(lerp(z[a], z[b], t) - z[i]) > 0.012) return false; } return true; };
    for (let i = 1; i < n; i++) { const k = K(p[2 * i], p[2 * i + 1]); if (i < n - 1 && extra.has(k) && use.get(k) === 1 && ok(i + 1)) continue; q.push(p[2 * i], p[2 * i + 1]); a = i; }
    r.p = q;
  }
}
// is this spot off past the very end of that street?
function pastEnd(s, x, y) { const dx = s.bx - s.ax, dy = s.by - s.ay, L = Math.hypot(dx, dy) || 1, u = ((x - s.ax) * dx + (y - s.ay) * dy) / L; return s.i === 0 && u < -0.3 || s.i === s.r.p.length / 2 - 2 && u > L + 0.3; }
// where the wall along one side of a raised road gets drawn. it stops wherever somebody else's pavement carries on at the same height, so merges and splits stay open.
// r, segment, side (1 left, -1 right) -> [[from, to], ...] along the segment, 0 to 1
function railsOf(r, i, k) {
  const p = r.p, o = offsets2(r), hw = r.w / 2 + walkW(r), L = Math.hypot(p[2 * i + 2] - p[2 * i], p[2 * i + 3] - p[2 * i + 1]), n = Math.max(1, Math.ceil(L)), out = []; let from = null;
  const at = (e, s) => [p[2 * (i + e)] + o[2 * (i + e)] * hw * k, p[2 * (i + e) + 1] + o[2 * (i + e) + 1] * hw * k][s], x0 = at(0, 0), y0 = at(0, 1), x1 = at(1, 0), y1 = at(1, 1);
  const near = query(Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1), "segs").filter(s => s.r !== r && s.r.c <= 7);
  // 0 is rail, 2 is somebody else's pavement, and 1 is only the round end of a street that stopped back there. nobody's driving over that, so if it goes on for a bit it gets a rail. a crack shorter than that is two streets meeting at an angle
  const is = []; for (let m = 0; m < n; m++) {
    const t = (m + 0.5) / n, x = lerp(x0, x1, t), y = lerp(y0, y1, t), z = lerp(r.z[i], r.z[i + 1], t); let v = 0;
    for (const s of near) { const w = s.r.w / 2 + walkW(s.r) - 0.05; if (segDist2(x, y, s.ax, s.ay, s.bx, s.by) >= w * w || Math.abs(lerp(s.az, s.bz, segT(x, y, s.ax, s.ay, s.bx, s.by)) - z) >= 1.5) continue; if (pastEnd(s, x, y)) v = 1; else { v = 2; break; } }
    is.push(v);
  }
  for (let m = 0; m < n;) { let e = m; while (e < n && is[e] === is[m]) e++; const hid = is[m] === 2 || is[m] === 1 && (e - m) * L / n < 1.4; if (hid) { if (from !== null) out.push([from, m / n]); from = null; } else if (from === null) from = m / n; m = e; }
  if (from !== null) out.push([from, 1]); return out;
}
// the same walls as something to run into: one flat box for every stretch of wall on a piece of road. (nx, ny) points at the pavement, t0 and t1 are how high the top is at each end, b0 and b1 the bottom,
// and e0 and e1 say if that end is out in the open or just runs into the next one. worked out the first time somebody gets close, and again when a town comes or goes
const RAIL = 0.28, railTop = z => 0.1 + 0.85 * clamp((z - BANK) / 0.5 + 0.1, 0, 1); let railAge = 0;
function railWalls(s) {
  if (s.walls && s.wallsAt === railAge) return s.walls; s.wallsAt = railAge; const l = s.walls = [], { r, i } = s; if (!r.z || r.c > 7 || Math.max(s.az, s.bz) <= BANK) return l;
  const p = r.p, o = offsets2(r), hw = r.w / 2 + walkW(r) - RAIL / 2, n = r.z.length, hi = Math.min(s.az, s.bz) > 4.6;
  const on = (j, k, e) => j >= 0 && j < n - 1 && Math.max(r.z[j], r.z[j + 1]) > BANK && railsOf(r, j, k).some(q => e ? q[1] === 1 : q[0] === 0), more = j => (ends.get(p[2 * j] + "," + p[2 * j + 1]) || []).some(q => q !== r && q.z);
  for (const k of [1, -1]) {
    const x0 = p[2 * i] + o[2 * i] * hw * k, y0 = p[2 * i + 1] + o[2 * i + 1] * hw * k, x1 = p[2 * i + 2] + o[2 * i + 2] * hw * k, y1 = p[2 * i + 3] + o[2 * i + 3] * hw * k, L = Math.hypot(x1 - x0, y1 - y0); if (L < 0.01) continue; const dx = (x1 - x0) / L, dy = (y1 - y0) / L;
    for (const [a, b] of railsOf(r, i, k)) {
      const za = lerp(s.az, s.bz, a), zb = lerp(s.az, s.bz, b), m = (a + b) / 2;
      l.push({ x: lerp(x0, x1, m), y: lerp(y0, y1, m), c: dy, s: -dx, hw: RAIL / 2, hl: (b - a) * L / 2, dx, dy, nx: dy * k, ny: -dx * k, t0: za + railTop(za), t1: zb + railTop(zb), b0: hi ? za - 1.1 : 0, b1: hi ? zb - 1.1 : 0, e0: a > 0 || !(i ? on(i - 1, k, 1) : more(0)), e1: b < 1 || !(i < n - 2 ? on(i + 1, k, 0) : more(n - 1)) });
    }
  }
  return l;
}
const offsets2 = r => r._o || (r._o2 && r._o2.length === r.p.length ? r._o2 : r._o2 = offsets(r.p));

// ---------------------------------------------------------------- bends
// the map draws a curve as a handful of straight pieces. this rounds them off once, before anything else looks at the roads,
// so the pavement, paint, curbs, traffic and the big map all get the same curve.
// roads only connect where they share the exact same point, so ends, corners, signals and stop signs never move. the street bends through them instead.
const HOLD = new Set();                          // spots where a town hooks on. those can't move even when the town isn't here, or it won't fit when it is
const BEND = { most: 1.05, long: 45, off: 0.04, turn: 0.14, least: 1 };       // sharpest bend a corner gets bent through, longest run up to a bend, how far off the true curve, sharpest leftover kink, shortest piece
function* smooth(m) {
  let tick = 0;
  const K = (x, y) => x + "," + y, use = new Map(), hold = new Set(HOLD), R2 = v => Math.round(v * 100) / 100;
  for (const l of [m.signals, m.stops, m.crossings, m.ctrls]) for (const q of l || []) hold.add(q.x === undefined ? K(q[0], q[1]) : K(q.x, q.y));
  for (const r of m.roads) for (let i = 0, n = r.p.length / 2; i < n; i++) { const k = K(r.p[2 * i], r.p[2 * i + 1]); let l = use.get(k); if (!l) use.set(k, l = []); l.push([r, i, n]); }
  const dir = (r, i, j) => { const x = r.p[2 * j] - r.p[2 * i], y = r.p[2 * j + 1] - r.p[2 * i + 1], L = Math.hypot(x, y) || 1; return [x / L, y / L, L]; };
  // the map has little jogs of a meter or two in it. drop any point the street doesn't need, or they come out as wiggles
  const solid = (r, i, n) => { const k = K(r.p[2 * i], r.p[2 * i + 1]); return i === 0 || i === n - 1 || use.get(k).length > 1 || hold.has(k); };
  yield; for (const r of m.roads) {
    const p = r.p, n = p.length / 2, keep = new Uint8Array(n), tol = r.c <= 1 ? 0.1 : r.c > 6 ? 0.5 : 0.35;
    const thin = (a, b) => { let w = tol * tol, at = -1; for (let i = a + 1; i < b; i++) { const d = segDist2(p[2 * i], p[2 * i + 1], p[2 * a], p[2 * a + 1], p[2 * b], p[2 * b + 1]); if (d > w) { w = d; at = i; } } if (at > 0) { keep[at] = 1; thin(a, at); thin(at, b); } };
    let a = 0; keep[0] = 1; for (let i = 1; i < n; i++) if (solid(r, i, n)) { keep[i] = 1; if (i > a + 1) thin(a, i); a = i; }
    r.p = p.filter((v, i) => keep[i >> 1]);
  }
  use.clear(); for (const r of m.roads) for (let i = 0, n = r.p.length / 2; i < n; i++) { const k = K(r.p[2 * i], r.p[2 * i + 1]); let l = use.get(k); if (!l) use.set(k, l = []); l.push([r, i, n]); }
  yield;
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
    for (const [, A, B, t] of pairs) { if (A.done || B.done) continue; A.done = B.done = 1; if (t < 0.01) continue; const a = B.r.old && !A.r.old ? 0 : 1, b = A.r.old && !B.r.old ? 0 : 1; let x = A.v[0] * a - B.v[0] * b, y = A.v[1] * a - B.v[1] * b; const L = Math.hypot(x, y); x /= L; y /= L; lean.set(tag(A.r, A.i, A.d), [x, y]); lean.set(tag(B.r, B.i, B.d), [-x, -y]); }
  }
  for (const r of m.roads) { if (!(++tick % 250)) yield;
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
const meet = r => { for (let i = 0; i < r.p.length; i += 2) { const k = r.p[i] + "," + r.p[i + 1], l = ends.get(k); if (!l) ends.set(k, [r]); else if (!l.includes(r)) l.push(r); } };
function prepare(m) { MAP = m; ends = new Map(); for (const _ of settle(m)); }
// gets one map ready to drive on: boomont's when the game starts, and a town's when you get close to it. it stops at every yield so a town doesn't freeze the game.
// boomont doesn't move for anybody. a town's roads bend and climb to match the ones they hook on to
function* settle(m) {
  const town = m !== MAP, segs = [], raised = []; let old = []; used = null;
  if (town) { m.cells = new Set(); m.seam = new Map(); for (const r of m.roads) if (r.c <= 8) for (let i = 0; i < r.p.length; i += 2) { const k = r.p[i] + "," + r.p[i + 1]; if (ends.has(k)) m.seam.set(k, ends.get(k).slice()); } m.next = [...new Set([...m.seam.values()].flat())]; old = m.next.map(r => ({ c: r.c, w: r.w, n: r.n, o: r.o, b: r.b, up: r.up, d: r.d, s: r.s, bb: r.bb, p: r.p.slice(), old: 1 })); }
  let tick = 0; yield* smooth(town ? { ...m, roads: [...m.roads, ...old] } : m); yield;
  for (const r of m.roads) { r.bb = bbox(r.p); if (r.s === 0 && !r.back && r.c >= 2 && r.c <= 4 && !NO_WALK.test(MAP.names[r.n] || "")) delete r.s; }      // the map says no sidewalk on half of these. ryan wants one on every big road. not calder
  used = m.cells;
  for (const w of m.water) { w.bb = bbox(w.o.flat()); insert(w, "water", w.bb); }
  // the middle line of a big river runs down water that's already on the map, and the map knows how wide it really is. so a river's only a strip where there isn't any. otherwise you sink in grass
  { const wet = (x, y) => m.water.some(w => w.k !== "wet" && w.o.some(o => inPoly(x, y, o))); m.rivers = m.rivers.flatMap(r => { const runs = []; let run = null; for (let i = 0; i + 3 < r.p.length; i += 2) { const [x0, y0, x1, y1] = r.p.slice(i, i + 4); if (wet(x0, y0) && wet(x1, y1)) { run = null; continue; } if (!run) runs.push({ ...r, p: run = [x0, y0] }); run.push(x1, y1); } return runs; }); }
  for (const r of m.rivers) { r.bb = bbox(r.p); insert(r, "rivers", [r.bb[0] - r.w, r.bb[1] - r.w, r.bb[2] + r.w, r.bb[3] + r.w]); }
  for (const p of m.rails) insert({ p }, "rails", bbox(p));
  used = null; yield* elevate([...m.roads, ...old]); if (town) { yield; level(m); yield; } used = m.cells;
  for (const r of m.roads) { if (!(++tick % 250)) yield;
    insert(r, "roads", r.bb); const pad = r.z ? Math.max(r.w, r.w / 2 + 3 + BANK / SLOPE) : r.w;
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      const s = { r, i: i / 2, ax: r.p[i], ay: r.p[i + 1], bx: r.p[i + 2], by: r.p[i + 3], az: r.z ? r.z[i / 2] : 0, bz: r.z ? r.z[i / 2 + 1] : 0 };
      insert(s, "segs", [Math.min(s.ax, s.bx) - pad, Math.min(s.ay, s.by) - pad, Math.max(s.ax, s.bx) + pad, Math.max(s.ay, s.by) + pad]);
      if (r.z && r.c <= 7) raised.push(s); if (r.c <= 8) segs.push(s);
    }
  }
  for (const b of m.buildings) {
    b.bb = bbox(b.p);
    b.cx = (b.bb[0] + b.bb[2]) / 2; b.cy = (b.bb[1] + b.bb[3]) / 2;
    stand(b); insert(b, "buildings", b.bb);
  }
  yield; if (town) { m.curbs = curbSquares(segs); for (let i = 0; i < m.curbs.length; i += 300) { curbAgain(m.curbs.slice(i, i + 300)); yield; } } else curbGrid(segs);
  for (const r of m.roads) if (r.c <= 8) meet(r); if (town) forget(m.next);
  yield; for (let i = 0; i < m.roads.length; i += 60) { banks(m.roads.slice(i, i + 60)); yield; }
  for (const s of raised) {
    const hi = Math.max(s.az, s.bz), lo = Math.min(s.az, s.bz); s.bank = hi > 0.05 && hi <= BANK;
    if (hi > BANK && lo <= 4.6) { const x = (s.ax + s.bx) / 2, y = (s.ay + s.by) / 2; s.solid = !query(x - 8, y - 8, x + 8, y + 8, "segs").some(q => q.r.c <= 7 && Math.max(q.az, q.bz) < 1 && segDist2(x, y, q.ax, q.ay, q.bx, q.by) < 64); s.berm = s.r.bank.on[s.i] = Math.max(s.r.bank.t[s.i], s.r.bank.t[s.i + 1]) > 0.05; }      // dirt behind the walls, nobody drives through it. berm is grass piled against them
  }
  yield; for (const b of m.buildings) unbury(b);
  for (const a of m.areas) { a.bb = bbox(a.p); insert(a, "areas", a.bb); }
  used = null;
}
// a lot of the heights we got are wrong. some are under two meters and a few are zero, so the door was taller than the wall and all you saw was a roof sitting on the grass.
// nobody's is shorter than this now: sheds, houses, then everything with a store front. hand built ones and the refinery know what they're doing
const LOW = [2.4, 3.2, 4];
function stand(b) {
  if (b.lm || b.t === 3) return; let a = 0; for (let i = 0, p = b.p, n = p.length; i < n; i += 2) a += p[i] * p[(i + 3) % n] - p[(i + 2) % n] * p[i + 1];
  const low = LOW[Math.abs(a) < 120 ? 0 : !b.t || b.t === 6 ? 1 : 2]; if (b.h < low) { b.was = b.h; b.h = low + Math.abs(Math.round(b.cx * 7 + b.cy * 3)) % 6 / 10; }      // not all the same, or the block looks cut with a saw
}
// the dirt under a ramp can run up against a wall. that one gets taller by however much it lost
function unbury(b) {
  if (b.lm || b.t === 3) return; let up = 0; for (let i = 0, p = b.p, n = p.length; i < n; i += 2) for (const t of [0, 0.5]) { const g = groundAt(lerp(p[i], p[(i + 2) % n], t), lerp(p[i + 1], p[(i + 3) % n], t), 0); if (g.bank) up = Math.max(up, g.z); }
  if (up > 0.3) { b.was ??= b.h; b.h += up; }
}
// where a town's road comes out higher or lower than the one it hooks on to, it makes up the difference over the first RAMP meters
const RAMP = 60;
function level(m) {
  const K = (r, i) => r.p[2 * i] + "," + r.p[2 * i + 1], off = new Map(), to = new Map(), open = [], add = (a, b, L) => { let l = to.get(a); if (!l) to.set(a, l = []); l.push([b, L]); };
  for (const r of m.roads) if (r.c <= 7) for (let i = 0; i < r.p.length / 2; i++) {
    const k = K(r, i), was = m.seam.get(k); if (i) { const j = K(r, i - 1), L = Math.hypot(r.p[2 * i] - r.p[2 * i - 2], r.p[2 * i + 1] - r.p[2 * i - 1]); add(j, k, L); add(k, j, L); } if (!was || off.has(k)) continue;
    const q = was.find(q => q.c <= 7); if (!q) continue; let z = 0; for (let n = 0; n < q.p.length / 2; n++) if (K(q, n) === k) z = q.z ? q.z[n] : 0; const d = z - (r.z ? r.z[i] : 0); if (Math.abs(d) > 0.004) { off.set(k, { d, far: 0 }); open.push(k); }
  }
  while (open.length) { const k = open.shift(), { d, far } = off.get(k); for (const [b, L] of to.get(k) || []) { const e = far + L; if (e < RAMP && !m.seam.has(b) && e < (off.has(b) ? off.get(b).far : 1e9) - 0.01) { off.set(b, { d, far: e }); open.push(b); } } }
  if (off.size) for (const r of m.roads) if (r.c <= 7) { const n = r.p.length / 2, z = Array.from({ length: n }, (_, i) => { const o = off.get(K(r, i)), z = (r.z ? r.z[i] : 0) + (o ? o.d * hill(o.far / RAMP) : 0); return z < 0.015 ? 0 : z; }); if (z.some(v => v > 0)) r.z = z; else delete r.z; }
}
// what a road worked out about its own ends isn't true anymore once something new is hooked on to it
const forget = roads => { railAge++; for (const r of roads) { delete r.goes; delete r.lip; delete r.lipD; delete r._o; delete r._o2; delete r._x; delete r._st; delete r._r; delete r._q; delete r._w; } };
// and this takes a town back out
function unsettle(m) {
  const gone = new Set([...m.roads, ...m.buildings, ...m.water, ...m.rivers, ...m.areas, ...m.rails]);
  for (const k of m.cells) { const c = grid.get(k); if (!c) continue; let n = 0; for (const t in c) { c[t] = c[t].filter(o => !gone.has(o) && !(t === "segs" && gone.has(o.r)) && !(t === "rails" && gone.has(o.p))); n += c[t].length; } if (!n) grid.delete(k); }
  for (const r of m.roads) if (r.c <= 8) for (let i = 0; i < r.p.length; i += 2) { const k = r.p[i] + "," + r.p[i + 1], l = (ends.get(k) || []).filter(q => q !== r); if (l.length) ends.set(k, l); else ends.delete(k); }
  curbAgain(m.curbs); forget(m.next);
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
                 ArrowRight: "right", KeyD: "right", Space: "hb", ShiftLeft: "run", ShiftRight: "run", ControlLeft: "fire", ControlRight: "fire", KeyZ: "fire", KeyJ: "fire", KeyX: "punch", KeyC: "behind" };      // ctrl has z and j as backups: with an arrow it switches desktops on a mac, with w it closes the tab on windows
const press = [];                                         // functions called with each fresh key code
addEventListener("keydown", e => {
  if (e.target && e.target.type === "text" && !/^Arrow(Up|Down)$/.test(e.code)) return;      // they're typing their name, not driving
  if (e.metaKey || (e.ctrlKey && /^(Equal|Minus|Numpad)/.test(e.code))) return;          // leave the browser its own zoom
  if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (!e.repeat) for (const f of press) f(e.code, e);
});
addEventListener("keyup", e => { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; });
addEventListener("blur", () => { for (const k in keys) keys[k] = false; mouse.down = false; });

// gamepad, laid out like gta 6. this part only reads it. what each button does is padPress in main.js
const PADN = { 0: "PadA", 1: "PadB", 2: "PadX", 3: "PadY", 4: "PadLB", 8: "PadView", 9: "PadMenu", 10: "PadL3", 12: "PadUp", 13: "PadDown", 14: "PadLeft", 15: "PadRight" };
const PAD0 = { on: false, x: 0, y: 0, rx: 0, ry: 0, gas: 0, brake: 0, hb: false, shoot: false, punch: false, behind: false, close: false, down: false, right: false };
const pad = Object.assign({ was: [], at: [], more: 0, name: "", state: "none" }, PAD0);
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
  Object.assign(pad, { state: "on", x: dz(g.axes[0]), y: dz(g.axes[1]), rx: dz(rx), ry: dz(ry), gas: rt, brake: lt, hb: b(0) > 0.5, shoot: b(5) > 0.5, punch: b(2) > 0.5 && b(13) < 0.5, behind: b(11) > 0.5 && lt < 0.3, close: b(11) > 0.5 && lt >= 0.3, down: b(13) > 0.5, right: b(15) > 0.5 });
  // every button says so when it goes down. the d-pad, lb, b and the left stick click also say whether it was a tap or a hold. lb keeps saying hold
  const now = performance.now(), say = c => { for (const f of press) f(c, {}); };
  for (const i in PADN) {
    const d = b(i) > 0.5, n = PADN[i]; if (d && !pad.was[i]) { pad.at[i] = now; say(n); } if ((i > 12 || i == 4 || i == 10 || i == 1) && pad.at[i]) { if (!d) { pad.at[i] = 0; say(n + "Tap"); } else if (now - pad.at[i] > 350) { pad.at[i] = 0; say(n + "Hold"); if (i == 4) pad.more = now; } } if (i == 4 && pad.more) { if (!d) pad.more = 0; else if (now - pad.more > 450) { pad.more = now; say(n + "Hold"); } } pad.was[i] = d;
  }
}

// aiming on foot, c (or the right stick click) looks closer. the rest of the time it looks behind you
// from behind, a phone held upright only shows a skinny slice of the road and the bottom of it is thumb buttons. so upright backs the camera up, opens the lens
// and looks lower, which puts you smaller and above the buttons. `tall` is how much of that to do: 0 for anything wide, 1 for a phone standing up
const tall = as => clamp((1 - as) / 0.4, 0, 1), lowLens = (f, as) => (f.isPed ? 55 + tall(as) * 7 : 58 + tall(as) * 7 + Math.min(16 - tall(as) * 6, Math.hypot(f.vx, f.vy) * 0.32));
const closer = () => pad.close || !!(keys.behind && mouse.on && look.held && SAVE.crime && car === player && env.camMode >= 2), behind = () => pad.behind || touch.behind || !!keys.behind && !closer();

// ------------------------------------------------------------ saved progress
const SAVE = { cash: 0, done: {}, vol: 0.7, cam: 0, quality: "auto", touch: "point", crime: false, fps: false, pops: "all", spots: [], me: "ryan", look: "", folk: null, picked: 0, name: "", fit: null, ink: {}, pool: {}, suit: 0, icon: 0, top: 0 };
try {
  Object.assign(SAVE, JSON.parse(localStorage.getItem("gtb-save") || "{}"));
  const old = +localStorage.getItem("gtb-cash"); if (old && !SAVE.cash) SAVE.cash = old;       // from the first versions
} catch (e) {}
function save() { try { localStorage.setItem("gtb-save", JSON.stringify(SAVE)); } catch (e) {} }
