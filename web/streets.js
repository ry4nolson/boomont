// street names on everything that says one, the green signs on the corners, and mlk, the nicest road in town
"use strict";
// what a street is called here. short leaves off the direction and the street or drive, the way people say it. blade is what fits on a sign
const streetName = (() => {
  const TAIL = / (street|avenue|boulevard|road|drive|parkway|lane|circle|place|loop|way|freeway|frontage road)( (north|south|east|west))?$/, SHORT = { street: "st", avenue: "ave", boulevard: "blvd", road: "rd", drive: "dr", parkway: "pkwy", lane: "ln", circle: "cir", place: "pl", freeway: "fwy", loop: "loop", way: "way", "frontage road": "feeder" }, memo = new Map();
  return (raw, how = "") => {
    const key = how + raw; let v = memo.get(key); if (v !== undefined) return v; const [road, town] = raw.split("@"), T = town && TOWNS.streets[town] || {}, joke = q => T[q] || STREET[q]; let n = road.split(";")[0].toLowerCase().trim();
    if (/^i (\d)/.test(n)) v = n.replace(/^i /, "i-"); else if (/^interstate highway 10/.test(n)) v = "i-10 feeder";
    else if (/martin luther king/.test(n)) { const f = /frontage/.test(n), d = /^south /.test(n); v = how === "short" ? "mlk" : how === "blade" ? "martin luther king jr pkwy" : (d ? "south " : "") + "martin luther king jr. parkway" + (f ? " frontage road" : ""); }
    else if (joke(n)) v = joke(n).replace(/ street$/, how === "short" ? "" : how === "blade" ? " st" : " street");
    else { let pre = "", m = n.match(/^((?:north|south|east|west|old) )(?=\S+ \S)/); if (m && m[1]) { pre = m[1]; n = n.slice(pre.length); } let tail = "", t = n.replace(/ freeway frontage road$/, " frontage road").match(TAIL); if (t) { n = n.replace(/ freeway frontage road$/, " frontage road").slice(0, t.index); tail = t[1]; } n = joke(n) || n; const old = pre === "old " ? pre : ""; v = how === "short" ? old + n : how === "blade" ? old + n + (tail ? " " + SHORT[tail] : "") : pre + n + (tail ? " " + tail : "") + (t && t[2] ? t[2] : ""); }
    memo.set(key, v); return v;
  };
})();

const STREETS = K => {
  const { loose, bucket, tw, box, clearOfRoads, tex, patch, mats, rng } = K, isMLK = r => r.n !== undefined && r.c <= 3 && /martin luther king/i.test(MAP.names[r.n]) && !/frontage/i.test(MAP.names[r.n]);
  // corners worth slowing down for: bigger signs, and one on each side so you can't miss it. real names, first two words are enough
  const FAMOUS = [["folsom", "odom"], ["pinchback", "wall"]];
  const MED = 1.0;                                 // half the median
  let cells = new Map(); const corners = []; const CW = 340, CR = 40;
  function init(nodes, NK, chunkAt) {
    for (const r of MAP.roads) if (isMLK(r)) { r.nice = 1; r.med = !r.o && r.w > 20; if (r.med) r.onMed = (i, t) => { if (!r._x) return false; const d = lerp(r._d[i], r._d[i + 1], t); return medianRuns(r, i).some(([u, v]) => d > u && d < v); }; } else if (!r.o && r.w > 16.5 && r.n !== undefined && /major drive/i.test(MAP.names[r.n])) r.five = 1;      // two lanes each way and one in the middle for turning
    // corners: anywhere two streets with different names meet
    const at = new Map(); for (const r of MAP.roads) { if (r.c < 2 || r.c > 6 || r.c === 5 || r.n === undefined) continue; const n = r.p.length / 2; for (let i = 0; i < n; i++) { const x = r.p[2 * i], y = r.p[2 * i + 1], k = NK(x, y), q = nodes.get(k); if (!q || q.n < 3 || r.z && r.z[i] > 0.2) continue; let l = at.get(k); if (!l) at.set(k, l = { x, y, m: new Map() }); const nm = streetName(MAP.names[r.n], "blade"); if (l.m.has(nm)) continue; const j = i + 1 < n ? i + 1 : i - 1, dx = r.p[2 * j] - x, dy = r.p[2 * j + 1] - y, L = Math.hypot(dx, dy) || 1; l.m.set(nm, { nm, real: MAP.names[r.n].toLowerCase(), ux: dx / L, uy: dy / L, w: r.w, nice: r.nice }); } }
    const used = [], big = m => FAMOUS.some(f => f.every(n => [...m.values()].some(q => q.real.startsWith(n))));
    for (const { x, y, m } of [...at.values()].sort((p, q) => big(q.m) - big(p.m))) { if (m.size < 2) continue; const [a, b] = [...m.values()].sort((p, q) => q.w - p.w); if (Math.abs(a.ux * b.uy - a.uy * b.ux) < 0.4 || used.some(q => Math.hypot(q[0] - x, q[1] - y) < 34)) continue; const spots = [], fame = big(m);
      for (const [s, t] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) { const da = b.w / 2 + 2, db = a.w / 2 + 2, X = x + a.ux * da * s - a.uy * db * t, Y = y + a.uy * da * s + a.ux * db * t; if (clearOfRoads(X, Y, -1.4) && !buildingAt(X, Y) && !inWater(X, Y)) { spots.push([X, Y]); if (spots.length > (fame ? 1 : 0)) break; } } if (!spots.length) continue;
      used.push([x, y]); corners.push(...spots); for (const q of [a, b]) if (!cells.has(q.nm) && cells.size < 306) cells.set(q.nm, cells.size); if (cells.has(a.nm) && cells.has(b.nm)) for (const [i, p] of spots.entries()) { const c = chunkAt(...p); (c.blades = c.blades || []).push({ x: p[0], y: p[1], l: [a, b], k: fame ? 1.75 : 1, face: fame ? (i ? a : b) : null }); } }
    const c = TEX.canvas(2048, 2048, g => { g.textAlign = "center"; g.textBaseline = "middle"; for (const [nm, i] of cells) { const x = i % 6 * CW, y = (i / 6 | 0) * CR, king = /martin luther king/.test(nm); g.fillStyle = "#f1efe6"; g.fillRect(x, y, CW, CR); g.fillStyle = king ? "#14284f" : "#0c5a34"; g.fillRect(x + 3, y + 3, CW - 6, CR - 6); if (king) { g.fillStyle = "#d9b55a"; g.fillRect(x + 7, y + 6, CW - 14, 2); g.fillRect(x + 7, y + CR - 8, CW - 14, 2); } let f = king ? 27 : 33; do g.font = `700 ${f}px "Barlow Condensed", "Arial Narrow", sans-serif`; while (g.measureText(nm).width > CW - 24 && --f > 14); g.fillStyle = "#fbfaf4"; g.fillText(nm, x + CW / 2, y + CR / 2 + 1.5); } });
    const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mats.blade = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.5 }), { sign: 1 }); tw.blade = [1, 1];
  }
  // each sign is a little tent, so you can read it from the street and from straight up
  function blades(c) {
    for (const { x, y, l, k: big, face } of c.blades || []) loose("blade", x, y, 0, 0.09 * big, 0.09 * big, 3.05 + big, () => { const g = [0.62, 0.64, 0.66]; box(x, 0, y, 0.13 * big, 3.05 + big, 0.13 * big, 0, "kit", g);
      l.forEach((q, i) => { if (face) { const t = i ? 0.2 : -0.2; q = { nm: q.nm, ux: face.ux * Math.cos(t) - face.uy * Math.sin(t), uy: face.uy * Math.cos(t) + face.ux * Math.sin(t) }; }      // a famous corner turns both names at whoever's coming
        const W = 4.6 * big, H = 0.52 * big, y0 = 3.05 + (1 - i) * 0.62 * big, j = cells.get(q.nm), u0 = (j % 6 * CW + 1) / 2048, u1 = (j % 6 * CW + CW - 1) / 2048, v1 = 1 - ((j / 6 | 0) * CR + 1) / 2048, v0 = 1 - ((j / 6 | 0) * CR + CR - 1) / 2048, b = bucket("blade"); for (const k of [1, -1]) { const nx = -q.uy * k, ny = q.ux * k, X = ny, Z = -nx, P = (e, h, o, u, v) => [x + X * e * W / 2 + nx * o * big, y0 + h, y + Z * e * W / 2 + ny * o * big, u, v]; b.quad(P(-1, 0, 0.3, u0, v0), P(1, 0, 0.3, u1, v0), P(1, H, 0.02, u1, v1), P(-1, H, 0.02, u0, v1), [nx * 0.88, 0.47, ny * 0.88], [1, 1, 1]); } }); }, { keep: 0.93, hard: 1.5 });
  }
  // ------------------------------------------------------------ mlk
  // the median, wherever there's room and no cross street
  function medianRuns(r, i) { const d0 = r._d[i], d1 = r._d[i + 1]; let l = [[d0, d1]]; const T = r._d[r._d.length - 1]; for (const [x0, x1] of [...r._x.map(q => [q[0] - 5, q[1] + 5]), ...r._x.length ? [] : [[-1, 2], [T - 2, T + 1]]]) l = l.flatMap(([u, v]) => x1 <= u || x0 >= v ? [[u, v]] : [[u, x0], [x1, v]].filter(q => q[1] - q[0] > 0.2)); return l; }
  const along = (s, d) => { const t = (d - s.r._d[s.i]) / (s.r._d[s.i + 1] - s.r._d[s.i]); return [lerp(s.ax, s.bx, t), lerp(s.ay, s.by, t)]; };
  function median(s) {
    const r = s.r, L = Math.hypot(s.bx - s.ax, s.by - s.ay) || 1, ux = (s.bx - s.ax) / L, uy = (s.by - s.ay) / L, a = Math.atan2(uy, ux);
    for (const [u, v] of medianRuns(r, s.i)) { const [x, y] = along(s, (u + v) / 2), l = v - u, g = tw.lawn; box(x, 0, y, l, 0.26, MED * 2, a, "concrete", [1.3, 1.28, 1.22]); const q = (e, o) => { const X = x + ux * e * (l / 2 - 0.02) - uy * o, Y = y + uy * e * (l / 2 - 0.02) + ux * o; return [X, 0.285, Y, X / g[0], -Y / g[1]]; }, m = MED - 0.22; bucket("lawn").quad(q(-1, -m), q(1, -m), q(1, m), q(-1, m), [0, 1, 0], [0.8, 1.25, 0.62]); }
  }
  // brick down the middle of both walks
  function walks(s, P, hw) { const [w, h] = tw.brick, r = s.r, y = K.Y.walk + 0.006, d0 = r._d[s.i], d1 = r._d[s.i + 1]; for (const k of [-1, 1]) { const q = (e, o) => { const v = P(e, o * k, y, 1, 1); return [v[0], v[1], v[2], (e ? d1 : d0) / w, o / h * 1.0]; }; bucket("brick").quad(q(0, hw + 0.75), q(1, hw + 0.75), q(1, hw + 1.95), q(0, hw + 1.95), [0, 1, 0], [1.15, 1.02, 0.95]); } }
  // live oaks, lamps, benches and flowers, on both sides and in rows
  function plant(c, s, prop) {
    const r = s.r; if (r.z && (s.az > 0.3 || s.bz > 0.3)) return; const L = Math.hypot(s.bx - s.ax, s.by - s.ay) || 1, ux = (s.bx - s.ax) / L, uy = (s.by - s.ay) / L, a = Math.atan2(uy, ux), d0 = r._d[s.i], hw = r.w / 2, R = rng(Math.round(s.ax * 7 + s.ay * 13)), OAK = [[0.17, 0.28, 0.09], [0.2, 0.3, 0.1], [0.15, 0.25, 0.08]], PINK = [[1.5, 0.06, 0.62], [1.35, 0.3, 0.8], [1.1, 0.04, 0.55]];
    const other = (x, y, p) => { for (const q of query(x, y, x, y, "segs")) if (q.r !== r && q.r.c <= 7 && segDist2(x, y, q.ax, q.ay, q.bx, q.by) < (q.r.w / 2 + p) ** 2) return true; return false; };
    const row = (step, ph, f) => { for (let k = Math.ceil((d0 - ph) / step); k * step + ph < d0 + L; k++) { const t = k * step + ph - d0; if (t >= 0) f(t, k); } }, spot = (t, o) => [s.ax + ux * t - uy * o, s.ay + uy * t + ux * o], tree = (k, x, y, size, col, z = 0) => c.trees.push({ k, x, y, z, a: R() * TAU, s: size, col });
    row(15, 5, (t, k) => { for (const e of [-1, 1]) { const [x, y] = spot(t, e * (hw + 3.7)); if (other(x, y, 2.4) || buildingAt(x, y) || buildingAt(x - uy * e * 1.6, y + ux * e * 1.6) || inWater(x, y) || corners.some(q => Math.hypot(q[0] - x, q[1] - y) < 6.5)) continue; c.trees = c.trees.filter(q => Math.hypot(q.x - x, q.y - y) > (q.k === "bush" ? 1.5 : 7) || q.mlk); tree("oak", x, y, 1.12 + R() * 0.25, OAK[R() * 3 | 0]); c.trees[c.trees.length - 1].mlk = 1; } });
    row(30, 12.5, t => { for (const e of [-1, 1]) { const [x, y] = spot(t, e * (hw + 0.55)); if (other(x, y, 1)) continue; prop("finelamp", x, y, 0, a, 0x16201c); c.lamps.push({ x, y, z: 4.5, wall: 21, rgb: [2.7, 1.9, 1.02] }); } });
    row(30, 27.5, (t, k) => { for (const e of [-1, 1]) { const [x, y] = spot(t, e * (hw + 0.6)); if (other(x, y, 1)) continue; prop("planter", x, y, 0, 0, PINK[(k & 1) * 2 % 3] === PINK[0] ? 0xb04a72 : 0xa83a5c); } });
    row(60, 20, t => { for (const e of [-1, 1]) { const [x, y] = spot(t, e * (hw + 1.5)); if (!other(x, y, 1)) prop("bench", x, y, 0, e > 0 ? a : a + Math.PI, 0xffffff); } });
    if (r.med) for (const [u, v] of medianRuns(r, s.i)) row(3, 0, (t, k) => { const d = t + d0; if (d < u + 1 || d > v - 1) return; const [x, y] = spot(t, 0); if (k % 6 === 0) tree("palm", x, y, 0.95 + R() * 0.15, [0.25, 0.35, 0.12], 0.2); else tree("bush", x, y, 0.8 + R() * 0.15, k % 6 === 3 ? [0.2, 0.3, 0.09] : PINK[(k % 6) % 3], 0.24); });
  }
  return { init, blades, median, walks, plant, MED };
};
