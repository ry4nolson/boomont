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
    if (!c) grid.set(k, c = { roads: [], buildings: [], water: [], rivers: [], areas: [], segs: [] });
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
    for (let i = 0; i + 3 < r.p.length; i += 2)
      if (segDist2(x, y, r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3]) < (r.w / 2) ** 2) return true;
  }
  return false;
}
function buildingAt(x, y) {
  for (const b of query(x, y, x, y, "buildings"))
    if (x > b.bb[0] && x < b.bb[2] && y > b.bb[1] && y < b.bb[3] && inPoly(x, y, b.p)) return b;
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
  if (eh > bh + (best ? 0.05 : 0)) { _g.z = eh; _g.road = _g.seg = null; _g.bank = true; _g.gx = ex; _g.gy = ey; }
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
      (k > 0 ? B.l : B.r)[i] = Math.max(run, z * 0.9);
    }
  }
}
function elevate(roads) {
  const cross = (ax, ay, bx, by, cx, cy, dx, dy) => {
    const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
    if (Math.abs(d) < 1e-9) return false;
    const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d, u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d;
    return t > 0.002 && t < 0.998 && u > 0.002 && u < 0.998;
  };
  const crosses = (a, b) => {
    const A = a.bb, B = b.bb;
    if (A[0] > B[2] || A[2] < B[0] || A[1] > B[3] || A[3] < B[1]) return false;
    for (let i = 0; i + 3 < a.p.length; i += 2) for (let j = 0; j + 3 < b.p.length; j += 2)
      if (cross(a.p[i], a.p[i + 1], a.p[i + 2], a.p[i + 3], b.p[j], b.p[j + 1], b.p[j + 2], b.p[j + 3])) return true;
    return false;
  };
  const plen = p => { let L = 0; for (let i = 0; i + 3 < p.length; i += 2) L += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); return L; };
  const drive = roads.filter(r => r.c <= 7), up = [];
  for (const r of drive) {
    if (!r.b || r.c > 6) continue;
    const over = drive.filter(o => o !== r && crosses(r, o));
    if (!over.length && plen(r.p) < 130) continue;
    r.deck = r.c === 5 && over.some(o => o.b) ? DECK * 2 : DECK;
    if (r.d > 3.5) r.deck = clamp(r.d, 5.4, 18);           // measured by the lidar
    up.push(r);
  }
  // a driveway or a street that runs flat across the interstate has to climb up to it, so they share a point
  const low = drive.filter(r => r.c > 1 && !up.includes(r));
  for (const r of drive) if (r.c <= 1 && !up.includes(r)) for (const o of low) {
    if (!crosses(r, o)) continue;
    for (let i = 0; i + 3 < r.p.length; i += 2) for (let j = 0; j + 3 < o.p.length; j += 2) {
      const a = r.p, b = o.p; if (!cross(a[i], a[i + 1], a[i + 2], a[i + 3], b[j], b[j + 1], b[j + 2], b[j + 3])) continue;
      const ux = a[i + 2] - a[i], uy = a[i + 3] - a[i + 1], vx = b[j + 2] - b[j], vy = b[j + 3] - b[j + 1], t = ((b[j] - a[i]) * vy - (b[j + 1] - a[i + 1]) * vx) / (ux * vy - uy * vx), x = Math.round((a[i] + ux * t) * 10) / 10, y = Math.round((a[i + 1] + uy * t) * 10) / 10;
      a.splice(i + 2, 0, x, y); b.splice(j + 2, 0, x, y); j += 2;
    }
  }
  const K = (x, y) => x + "," + y, hop = new Set(drive.filter(r => r.c <= 1));       // the interstate, and whatever is hooked to it
  { const near = new Set(); for (const r of hop) for (let i = 0; i < r.p.length; i += 2) near.add(K(r.p[i], r.p[i + 1])); for (let k = 0; k < 2; k++) { const l = drive.filter(r => { for (let i = 0; i < r.p.length; i += 2) if (near.has(K(r.p[i], r.p[i + 1]))) return true; return false; }); for (const r of l) { hop.add(r); for (const i of [0, r.p.length - 2]) near.add(K(r.p[i], r.p[i + 1])); } } }
  // chop long segments near a raised bridge so the ramps can bend
  const ends = [];
  for (const r of up) { const n = r.p.length; ends.push([r.p[0], r.p[1]], [r.p[n - 2], r.p[n - 1]]); }
  for (const r of drive) {
    if (!hop.has(r) && !ends.some(([x, y]) => x > r.bb[0] - 230 && x < r.bb[2] + 230 && y > r.bb[1] - 230 && y < r.bb[3] + 230)) continue;
    const q = [r.p[0], r.p[1]];
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      const L = Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1]), n = Math.min(60, Math.max(1, Math.ceil(L / 22)));
      for (let k = 1; k <= n; k++) q.push(k === n ? r.p[i + 2] : lerp(r.p[i], r.p[i + 2], k / n), k === n ? r.p[i + 3] : lerp(r.p[i + 1], r.p[i + 3], k / n));
    }
    r.p = q;
  }
  const h = new Map(), adj = new Map();
  for (const r of drive) for (let i = 0; i + 3 < r.p.length; i += 2) {
    const a = K(r.p[i], r.p[i + 1]), b = K(r.p[i + 2], r.p[i + 3]), L = Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1]);
    if (!adj.has(a)) adj.set(a, []); if (!adj.has(b)) adj.set(b, []);
    adj.get(a).push([b, L]); adj.get(b).push([a, L]);
  }
  let open = [];
  for (const r of up) for (let i = 0; i < r.p.length; i += 2) { const k = K(r.p[i], r.p[i + 1]); if ((h.get(k) || 0) < r.deck) { h.set(k, r.deck); open.push(k); } }
  for (const r of drive) if (r.c <= 1) for (let i = 0; i < r.p.length; i += 2) { const k = K(r.p[i], r.p[i + 1]); if ((h.get(k) || 0) < RISE) { h.set(k, RISE); open.push(k); } }
  while (open.length) {
    const next = [];
    for (const k of open) for (const [o, L] of adj.get(k) || []) {
      const v = h.get(k) - L * GRADE;
      if (v > 0.05 && v > (h.get(o) || 0) + 0.01) { h.set(o, v); next.push(o); }
    }
    open = next;
  }
  for (const r of drive) {
    let any = false; const z = [];
    for (let i = 0; i < r.p.length; i += 2) { const v = h.get(K(r.p[i], r.p[i + 1])) || 0; z.push(v); if (v > 0) any = true; }
    if (any) r.z = z;
  }
}

function prepare(m) {
  MAP = m;
  for (const r of m.roads) r.bb = bbox(r.p);
  elevate(m.roads); const raised = [];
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
  for (const w of m.water) { w.bb = bbox(w.o.flat()); insert(w, "water", w.bb); }
  for (const r of m.rivers) { r.bb = bbox(r.p); insert(r, "rivers", [r.bb[0] - r.w, r.bb[1] - r.w, r.bb[2] + r.w, r.bb[3] + r.w]); }
  for (const a of m.areas) { a.bb = bbox(a.p); insert(a, "areas", a.bb); }
}

function parody(p) {
  for (const [re, to] of BRAND) if (re.test(p.n || "")) return to;
  const l = BY_KIND[p.k];
  return l ? l[Math.abs(Math.round(p.x * 7 + p.y * 13)) % l.length] : null;
}

// ------------------------------------------------------------ input
const keys = {};
const mouse = { x: 0, y: 0, down: false, moved: 0 };
const KEYMAP = { Equal: "Equal", Minus: "Minus", NumpadAdd: "NumpadAdd", NumpadSubtract: "NumpadSubtract", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left",
                 ArrowRight: "right", KeyD: "right", Space: "hb", ShiftLeft: "run", ShiftRight: "run", ControlLeft: "fire", ControlRight: "fire" };
const press = [];                                         // functions called with each fresh key code
addEventListener("keydown", e => {
  if (e.metaKey || (e.ctrlKey && /^(Equal|Minus|Numpad)/.test(e.code))) return;          // leave the browser its own zoom
  if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (!e.repeat) for (const f of press) f(e.code, e);
});
addEventListener("keyup", e => { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; });
addEventListener("blur", () => { for (const k in keys) keys[k] = false; mouse.down = false; });

// gamepad: left stick steers, triggers drive, face buttons do the rest. built around the mcon, works with anything
const pad = { on: false, x: 0, y: 0, rx: 0, gas: 0, brake: 0, hb: false, fire: false, run: false, zoom: 0, was: [], name: "", state: "none" };
let padSeen = 0;
function pollPad() {
  let list; try { list = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []; } catch (e) { pad.state = "blocked"; pad.on = false; return; }      // some apps won't let a page look
  // phones list odd things as gamepads (fingerprint readers, volume keys). want one with sticks that's been touched last
  const g = list.filter(q => q.axes.length >= 2 && q.buttons.length >= 8).sort((a, b) => b.timestamp - a.timestamp)[0];
  if (!g) { if (pad.on) Object.assign(pad, { on: false, x: 0, y: 0, rx: 0, gas: 0, brake: 0, hb: false, fire: false, run: false, zoom: 0, was: [] }); pad.state = "none"; return; }
  const std = g.mapping === "standard", dz = v => { const a = Math.abs(v || 0); return a < 0.13 ? 0 : Math.sign(v) * Math.min(1, (a - 0.13) / 0.82); }, b = i => g.buttons[i] ? Math.max(g.buttons[i].value, g.buttons[i].pressed ? 1 : 0) : 0;
  let lt = b(6), rt = b(7), rx = g.axes[2];
  if (!std && g.axes.length >= 6) { const t = i => pad.rest && pad.rest[i] < -0.8 ? clamp((g.axes[i] + 1) / 2, 0, 1) : 0; pad.rest = pad.rest || [...g.axes]; lt = Math.max(lt, t(2), t(4)); rt = Math.max(rt, t(5)); if (pad.rest[2] < -0.8) rx = g.axes[3]; }      // unmapped pads send triggers as sticks
  const used = g.buttons.some(q => q.pressed) || Math.abs(dz(g.axes[0])) + Math.abs(dz(g.axes[1])) > 0; if (used) padSeen = performance.now();
  if (!pad.on) { if (!used) { pad.state = "idle"; pad.name = g.id; return; } pad.on = true; pad.name = g.id; }
  pad.state = "on"; pad.x = dz(g.axes[0]) + (b(15) > 0.5 ? 1 : 0) - (b(14) > 0.5 ? 1 : 0); pad.y = dz(g.axes[1]); pad.rx = dz(rx); pad.gas = Math.max(rt, b(0)); pad.brake = Math.max(lt, b(2)); pad.hb = b(1) > 0.5 || b(5) > 0.5; { const z = std ? dz(g.axes[3]) : 0; pad.zoom = Math.abs(z) > 0.3 ? -z : 0; }
  pad.fire = b(7) > 0.5 || b(2) > 0.5; pad.run = b(0) > 0.5;
  const map = { 0: "PadA", 3: "KeyE", 9: "KeyP", 8: "KeyM", 12: "KeyR", 13: "KeyQ", 4: "KeyV", 10: "KeyH" };
  for (const i in map) { const d = b(i) > 0.5; if (d && !pad.was[i]) for (const f of press) f(map[i], {}); pad.was[i] = d; }
}

// ------------------------------------------------------------ saved progress
const SAVE = { cash: 0, done: {}, vol: 0.7, cam: 0, quality: "auto", touch: "point", crime: false, spots: [] };
try {
  Object.assign(SAVE, JSON.parse(localStorage.getItem("gtb-save") || "{}"));
  const old = +localStorage.getItem("gtb-cash"); if (old && !SAVE.cash) SAVE.cash = old;       // from the first versions
} catch (e) {}
function save() { try { localStorage.setItem("gtb-save", JSON.stringify(SAVE)); } catch (e) {} }
