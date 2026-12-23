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
const _g = { z: 0, road: null, seg: null };
function groundAt(x, y, z) {
  let best = null, bh = 0, bd = Infinity, bs = null;
  for (const s of query(x, y, x, y, "segs")) {
    if (s.r.c > 8) continue;
    const t = segT(x, y, s.ax, s.ay, s.bx, s.by);
    const dx = lerp(s.ax, s.bx, t) - x, dy = lerp(s.ay, s.by, t) - y, half = s.r.w / 2 + 0.7;
    if (dx * dx + dy * dy > half * half) continue;
    const h = lerp(s.az, s.bz, t);
    if (h > z + 1.3) continue;                    // that one is overhead
    const d = Math.abs(h - z);
    if (d < bd - 0.05 || (d < bd + 0.05 && best && s.r.c < best.c)) { bd = Math.min(bd, d); best = s.r; bh = h; bs = s; }
  }
  _g.z = bh; _g.road = best; _g.seg = bs;
  return _g;
}

// ------------------------------------------------------------ overpasses
// osm says which ways are bridges but not how high. bridges over a road, and long ones over water, go up;
// the roads feeding them ramp down at a normal grade.
const DECK = 6.6, GRADE = 0.06;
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
  // chop long segments near a raised bridge so the ramps can bend
  const ends = [];
  for (const r of up) { const n = r.p.length; ends.push([r.p[0], r.p[1]], [r.p[n - 2], r.p[n - 1]]); }
  for (const r of drive) {
    if (!ends.some(([x, y]) => x > r.bb[0] - 230 && x < r.bb[2] + 230 && y > r.bb[1] - 230 && y < r.bb[3] + 230)) continue;
    const q = [r.p[0], r.p[1]];
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      const L = Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1]), n = Math.min(60, Math.max(1, Math.ceil(L / 22)));
      for (let k = 1; k <= n; k++) q.push(k === n ? r.p[i + 2] : lerp(r.p[i], r.p[i + 2], k / n), k === n ? r.p[i + 3] : lerp(r.p[i + 1], r.p[i + 3], k / n));
    }
    r.p = q;
  }
  const h = new Map(), adj = new Map(), K = (x, y) => x + "," + y;
  for (const r of drive) for (let i = 0; i + 3 < r.p.length; i += 2) {
    const a = K(r.p[i], r.p[i + 1]), b = K(r.p[i + 2], r.p[i + 3]), L = Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1]);
    if (!adj.has(a)) adj.set(a, []); if (!adj.has(b)) adj.set(b, []);
    adj.get(a).push([b, L]); adj.get(b).push([a, L]);
  }
  let open = [];
  for (const r of up) for (let i = 0; i < r.p.length; i += 2) { const k = K(r.p[i], r.p[i + 1]); if ((h.get(k) || 0) < r.deck) { h.set(k, r.deck); open.push(k); } }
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
  elevate(m.roads);
  for (const r of m.roads) {
    insert(r, "roads", r.bb);
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      const s = { r, i: i / 2, ax: r.p[i], ay: r.p[i + 1], bx: r.p[i + 2], by: r.p[i + 3], az: r.z ? r.z[i / 2] : 0, bz: r.z ? r.z[i / 2 + 1] : 0 };
      insert(s, "segs", [Math.min(s.ax, s.bx) - r.w, Math.min(s.ay, s.by) - r.w, Math.max(s.ax, s.bx) + r.w, Math.max(s.ay, s.by) + r.w]);
    }
  }
  for (const b of m.buildings) {
    b.bb = bbox(b.p);
    b.cx = (b.bb[0] + b.bb[2]) / 2; b.cy = (b.bb[1] + b.bb[3]) / 2;
    insert(b, "buildings", b.bb);
  }
  for (const w of m.water) { w.bb = bbox(w.o.flat()); insert(w, "water", w.bb); }
  for (const r of m.rivers) { r.bb = bbox(r.p); insert(r, "rivers", [r.bb[0] - r.w, r.bb[1] - r.w, r.bb[2] + r.w, r.bb[3] + r.w]); }
  for (const a of m.areas) { a.bb = bbox(a.p); insert(a, "areas", a.bb); }
}

// ------------------------------------------------------------ brand names. knockoffs only.
const BRAND = [
  [/wal-?mart/i, "wal-most"], [/target/i, "targette"], [/mcdonald/i, "mcdoodle's"], [/whataburger/i, "whataburden"], [/wendy/i, "windy's"],
  [/burger king/i, "burger thing"], [/taco bell/i, "taco knell"], [/sonic/i, "chronic drive-in"], [/popeye/i, "pop-eyed chicken"], [/chick-fil/i, "chick-fil-nay"],
  [/jack in/i, "jack's in a box"], [/dairy queen/i, "dairy quit"], [/subway/i, "sub-par"], [/domino/i, "dominoes fall"], [/pizza hut/i, "pizza hutch"],
  [/little caesar/i, "lil' brutus"], [/raising cane/i, "raisin' pain's"], [/kfc/i, "kfsee"], [/starbucks/i, "starstruck"], [/market basket/i, "market casket"],
  [/exxon|mobil/i, "exxoff"], [/shell/i, "shill"], [/chevron/i, "chevwrong"], [/valero/i, "valhero"], [/texaco/i, "texahno"], [/conoco/i, "co-no-go"], [/circle k/i, "circle pay"],
  [/h-?e-?b/i, "h-e-bleh"], [/kroger/i, "croaker"], [/dollar general/i, "dollar general admission"], [/family dollar/i, "family dolor"], [/dollar tree/i, "dollar twig"],
  [/walgreens/i, "wallgrins"], [/cvs/i, "cv-yes"], [/best buy/i, "worst buy"], [/home depot/i, "home despot"], [/lowe'?s/i, "lower's"], [/autozone/i, "auto-moan"], [/o'?reilly/i, "oh really auto"],
  [/wells fargo/i, "wells cargo"], [/chase/i, "chased bank"], [/capital one/i, "capital none"], [/motel 6/i, "motel 5"], [/la quinta/i, "la quit-a"], [/holiday inn/i, "holiday out"], [/hampton/i, "hamperton"],
];
const BY_KIND = {
  "amenity:fast_food": ["boudin hut", "fry daddy's", "burger thing", "lil' brutus", "taco knell", "whataburden", "wing dingers"],
  "amenity:restaurant": ["gumbo jumbo", "crawdaddy's", "casa molé", "the brisket case", "pho gettaboutit", "catfish cabana", "nana's plate lunch"],
  "amenity:fuel": ["exxoff", "shill", "chevwrong", "valhero", "gas pains", "texahno"],
  "shop:convenience": ["stop n' rob", "circle pay", "neches mart", "ice beer bait", "lucky's"],
  "amenity:bank": ["wells cargo", "neches savings & groan", "chased bank", "capital none"],
  "shop:variety_store": ["dollar general admission", "family dolor", "dollar twig"],
  "tourism:hotel": ["holiday out", "la quit-a", "spindletop suites", "hamperton"], "tourism:motel": ["motel 5", "the no-tell"],
  "shop:supermarket": ["h-e-bleh", "croaker", "market casket"], "shop:alcohol": ["spec-tacular liquor", "thirsty gator"],
  "shop:car": ["honest dave's autos", "repo depot"], "shop:car_repair": ["spray & pray"], "shop:mall": ["parkdull mall"],
  "shop:clothes": ["ross for loss", "denim & sons"], "amenity:bar": ["the leaky derrick", "crude awakening"], "amenity:cafe": ["starstruck", "rao's-ish"],
  "shop:money_lender": ["cash landslide", "title maximum"], "amenity:pharmacy": ["wallgrins", "cv-yes"], "shop:department_store": ["dullard's", "targette"],
  "amenity:car_wash": ["suds & duds"], "shop:car_parts": ["auto-moan", "oh really auto"], "shop:furniture": ["sofa so good"], "shop:tyres": ["tire swing"], "amenity:cinema": ["cine-mark it down"],
};
function parody(p) {
  for (const [re, to] of BRAND) if (re.test(p.n)) return to;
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
const SAVE = { cash: 0, done: {}, vol: 0.7, cam: 0, quality: "auto", touch: "point", crime: false };
try {
  Object.assign(SAVE, JSON.parse(localStorage.getItem("gtb-save") || "{}"));
  const old = +localStorage.getItem("gtb-cash"); if (old && !SAVE.cash) SAVE.cash = old;       // from the first versions
} catch (e) {}
function save() { try { localStorage.setItem("gtb-save", JSON.stringify(SAVE)); } catch (e) {} }
