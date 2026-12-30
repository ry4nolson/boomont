// drives every lane of every freeway, ramp and street with no browser and reports anything that would stop a car.
// node tools/drivecheck.js [web folder] [--all] [--json out.json] [--town lumberton]
// it loads the game's own core.js, so it sees the same heights, walls and rails the game does.
const fs = require("fs"), path = require("path"), vm = require("vm");
const args = process.argv.slice(2), web = args[0] && !args[0].startsWith("--") ? args[0] : path.join(__dirname, "../web"), all = args.includes("--all"), out = args.includes("--json") ? args[args.indexOf("--json") + 1] : null;
const el = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : el(), apply: () => el(), set: () => true });
const box = { console, performance, Math, addEventListener() {}, localStorage: { getItem: () => null, setItem() {} }, navigator: {}, document: el(), location: { search: "", hash: "" }, matchMedia: () => ({ matches: false }) };
box.window = box.self = box; vm.createContext(box);
for (const f of ["names.js", "core.js"]) vm.runInContext(fs.readFileSync(path.join(web, f), "utf8"), box, { filename: f });
box.__m = require("./towns.js")(web, box);
const G = vm.runInContext("prepare(typeof unpack === 'function' ? unpack(__m) : __m); ({ MAP, query, groundAt, offsets, BANK, walkW, segDist2, segT, lerp, railsOf: typeof railsOf === 'function' ? railsOf : null })", box);
const { MAP, query, groundAt, offsets, BANK, walkW, segDist2, segT, lerp } = G;

const bad = [], hit = (kind, r, x, y, a, z, o, extra = 0) => bad.push({ kind, x: Math.round(x), y: Math.round(y), z: +z.toFixed(1), a: +a.toFixed(2), n: r.n || "", c: r.c, o: o ? o.n || "" : "", oc: o ? o.c : -1, extra: +extra.toFixed(1) });
// the rails as they get drawn: [x0, y0, x1, y1, z0, z1, road]
const grid = new Map(), C = 40;
function rail(x0, y0, x1, y1, z0, z1, r) { const e = [x0, y0, x1, y1, z0, z1, r]; for (let i = Math.floor(Math.min(x0, x1) / C); i <= Math.floor(Math.max(x0, x1) / C); i++) for (let j = Math.floor(Math.min(y0, y1) / C); j <= Math.floor(Math.max(y0, y1) / C); j++) { const k = i + "," + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(e); } }
for (const r of MAP.roads) if (r.z && r.c <= 7) {
  const o = offsets(r.p), hw = r.w / 2 + walkW(r);
  for (let i = 0; i + 1 < r.z.length; i++) {
    const za = r.z[i], zb = r.z[i + 1]; if (Math.max(za, zb) <= BANK) continue;
    for (const k of [1, -1]) for (const [t0, t1] of G.railsOf ? G.railsOf(r, i, k) : [[0, 1]]) {
      const at = t => [lerp(r.p[2 * i] + o[2 * i] * hw * k, r.p[2 * i + 2] + o[2 * i + 2] * hw * k, t), lerp(r.p[2 * i + 1] + o[2 * i + 1] * hw * k, r.p[2 * i + 3] + o[2 * i + 3] * hw * k, t)];
      rail(...at(t0), ...at(t1), lerp(za, zb, t0), lerp(za, zb, t1), r);
    }
  }
}
const X = (a, b, c, d, e, f, g, h) => { const D = (c - a) * (h - f) - (d - b) * (g - e); if (Math.abs(D) < 1e-9) return -1; const t = ((e - a) * (h - f) - (f - b) * (g - e)) / D, u = ((e - a) * (d - b) - (f - b) * (c - a)) / D; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? u : -1; };
let km = 0;
for (const r of MAP.roads) {
  if (r.c > (all ? 7 : 6)) continue;
  const n = r.p.length / 2, o = offsets(r.p), half = r.w / 2, lanes = Math.max(1, Math.round((r.o ? r.w : half) / 3.5)), W = r.o ? r.w / lanes : half / lanes, offs = [];
  if (r.o) for (let k = 0; k < lanes; k++) offs.push([-half + (k + 0.5) * W, 1]); else for (let k = 0; k < lanes; k++) offs.push([(k + 0.5) * W, 1], [-(k + 0.5) * W, -1]);
  for (const [off] of offs) for (const dir of r.o ? [1] : [1, -1]) {
    if (!r.o && (off > 0) !== (dir > 0)) continue;
    let px, py, z = null, last = -99, dist = 0;
    for (let q = 0; q < n - 1; q++) {
      const i = dir > 0 ? q : n - 1 - q, j = i + dir, L = Math.hypot(r.p[2 * j] - r.p[2 * i], r.p[2 * j + 1] - r.p[2 * i + 1]), m = Math.max(1, Math.ceil(L / 1.5));
      for (let k = q ? 1 : 0; k <= m; k++) {
        const t = k / m, x = lerp(r.p[2 * i] + o[2 * i] * off, r.p[2 * j] + o[2 * j] * off, t), y = lerp(r.p[2 * i + 1] + o[2 * i + 1] * off, r.p[2 * j + 1] + o[2 * j + 1] * off, t), h = r.z ? lerp(r.z[i], r.z[j], t) : 0;
        if (z === null) { z = h; px = x; py = y; continue; }
        const st = Math.hypot(x - px, y - py), a = Math.atan2(x - px, -(y - py)); dist += st; km += st;
        const g = groundAt(x, y, z), gz = g.z, wall = g.wall, on = g.road, gb = g.bank;
        if (dist - last > 12) {
          const say = (kind, other, e) => { hit(kind, r, x, y, a, h, other, e); last = dist; };
          let rl = null; for (const e of grid.get(Math.floor(x / C) + "," + Math.floor(y / C)) || []) { const u = X(px, py, x, y, e[0], e[1], e[2], e[3]); if (u >= 0) { const ez = lerp(e[4], e[5], u); if (Math.abs(ez - h) < 2.2 || ez > h && ez < 4.6 && h < ez) { rl = [e[6], ez - h]; break; } } }
          if (rl) say(rl[1] > 2.2 ? "side" : "rail", rl[0], rl[1]);
          else if (wall) say("dirt", null, 0);
          else if (Math.abs(gz - h) > 0.9) say(gz > h ? "bump" : "drop", on, gz - h);
          else if (gb && gz > h + 0.25) say("grass", null, gz - h);
        }
        z = Math.abs(gz - h) < 0.9 ? gz : h; px = x; py = y;
      }
    }
  }
}
// two roads crossing in the air with no room between them, and freeways crossed flat by a street
const seen = new Set();
for (const r of MAP.roads) if (r.c <= 6) for (let i = 0; i + 3 < r.p.length; i += 2) for (const s of query(Math.min(r.p[i], r.p[i + 2]), Math.min(r.p[i + 1], r.p[i + 3]), Math.max(r.p[i], r.p[i + 2]), Math.max(r.p[i + 1], r.p[i + 3]), "segs")) {
  if (s.r === r || s.r.c > 6) continue; const D = (r.p[i + 2] - r.p[i]) * (s.by - s.ay) - (r.p[i + 3] - r.p[i + 1]) * (s.bx - s.ax); if (Math.abs(D) < 1e-6) continue;
  const t = ((s.ax - r.p[i]) * (s.by - s.ay) - (s.ay - r.p[i + 1]) * (s.bx - s.ax)) / D, u = ((s.ax - r.p[i]) * (r.p[i + 3] - r.p[i + 1]) - (s.ay - r.p[i + 1]) * (r.p[i + 2] - r.p[i])) / D;
  if (t < -0.0001 || t > 1.0001 || u < -0.0001 || u > 1.0001) continue; const x = lerp(r.p[i], r.p[i + 2], t), y = lerp(r.p[i + 1], r.p[i + 3], t), za = r.z ? lerp(r.z[i / 2], r.z[i / 2 + 1], t) : 0, zb = lerp(s.az, s.bz, u), k = Math.round(x / 6) + "," + Math.round(y / 6), d = Math.abs(za - zb), a = Math.atan2(r.p[i + 2] - r.p[i], -(r.p[i + 3] - r.p[i + 1]));
  if (seen.has(k)) continue;
  const node = (t < 0.001 || t > 0.999) && (u < 0.001 || u > 0.999), through = Math.min(r.c, s.r.c) <= 1 && Math.max(r.c, s.r.c) >= 2 && Math.max(r.c, s.r.c) !== 5 && Math.abs(D) > 0.35 * Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1]) * Math.hypot(s.bx - s.ax, s.by - s.ay);
  if (d > 0.6 && d < 4.4 && Math.max(za, zb) > 1) { seen.add(k); hit("low", r, x, y, a, za, s.r, zb - za); }
  else if (through && d <= 0.6) { seen.add(k); hit("flat", r, x, y, a, za, s.r, 0); }
}
for (const r of MAP.roads) if (r.z) for (let i = 0; i < r.z.length; i++) if (r.z[i] > (r.x === "stack" ? 23 : r.x === "span" ? 14 : 13)) hit("tall", r, r.p[2 * i], r.p[2 * i + 1], 0, r.z[i], null);
// gather hits from neighboring lanes into places
const spots = []; for (const b of bad) { const s = spots.find(q => q.kind === b.kind && Math.hypot(q.x - b.x, q.y - b.y) < 25); if (s) s.lanes++; else spots.push({ ...b, lanes: 1 }); }
const by = {}; for (const s of spots) { const k = s.kind + (s.c <= 1 || s.oc === 0 || s.oc === 1 ? " fwy" : s.c === 5 || s.oc === 5 ? " ramp" : ""); by[k] = (by[k] || 0) + 1; }
console.log((km / 1000).toFixed(0) + " km of lanes,", spots.length, "bad spots", by);
if (out) fs.writeFileSync(out, JSON.stringify(spots)); process.exitCode = spots.length ? 1 : 0;
