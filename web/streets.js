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
  const SHEET = 2048, ROW = 52, sheets = new Map();      // one sheet for boomont and one for each town. cells says where each name is on it: x, y, wide, tall
  // m is boomont, or a town
  function init(m, nodes, NK, chunkAt) {
    for (const r of m.roads) if (isMLK(r)) { r.nice = 1; r.med = !r.o && r.w > 20; if (r.med) r.onMed = (i, t) => { if (!r._x) return false; const d = lerp(r._d[i], r._d[i + 1], t); return medianRuns(r, i).some(([u, v]) => d > u && d < v); }; } else if (!r.o && r.w > 16.5 && r.n !== undefined && /major drive/i.test(MAP.names[r.n])) r.five = 1;      // two lanes each way and one in the middle for turning
    // corners: anywhere two streets with different names meet
    const id = m.id ? "@" + m.id : "", on = { m: "blade" + id, top: "bladeTop" + id, w: SHEET, h: SHEET, cells: new Map(), spots: [] }, at = new Map(); for (const r of m.roads) { if (r.c < 2 || r.c > 6 || r.c === 5 || r.n === undefined) continue; const n = r.p.length / 2; for (let i = 0; i < n; i++) { const x = r.p[2 * i], y = r.p[2 * i + 1], k = NK(x, y), q = nodes.get(k); if (!q || q.n < 3 || r.z && r.z[i] > 0.2) continue; let l = at.get(k); if (!l) at.set(k, l = { x, y, m: new Map() }); const nm = streetName(MAP.names[r.n], "blade"); if (l.m.has(nm)) continue; const j = i + 1 < n ? i + 1 : i - 1, dx = r.p[2 * j] - x, dy = r.p[2 * j + 1] - y, L = Math.hypot(dx, dy) || 1; l.m.set(nm, { nm, real: MAP.names[r.n].toLowerCase(), ux: dx / L, uy: dy / L, w: r.w, nice: r.nice }); } }
    const used = [], names = new Set(), big = m => FAMOUS.some(f => f.every(n => [...m.values()].some(q => q.real.startsWith(n))));
    for (const { x, y, m } of [...at.values()].sort((p, q) => big(q.m) - big(p.m))) { if (m.size < 2) continue; const [a, b] = [...m.values()].sort((p, q) => q.w - p.w); if (Math.abs(a.ux * b.uy - a.uy * b.ux) < 0.4 || used.some(q => Math.hypot(q[0] - x, q[1] - y) < 34)) continue; const spots = [], fame = big(m);
      const t0 = b.uy * a.ux - b.ux * a.uy < 0 ? -1 : 1;      // first pick is the corner with both streets running away from it
      for (const [s, t] of [[1, t0], [-1, -t0], [1, -t0], [-1, t0]]) { const da = b.w / 2 + 2, db = a.w / 2 + 2, X = x + a.ux * da * s - a.uy * db * t, Y = y + a.uy * da * s + a.ux * db * t; if (clearOfRoads(X, Y, -1.4) && !paved(X, Y, 0, 0.2) && !buildingAt(X, Y) && !inWater(X, Y)) { const f = Math.sign(-b.ux * a.uy + b.uy * a.ux) * t; spots.push([X, Y, [a.ux * s, a.uy * s], [b.ux * f, b.uy * f]]); if (spots.length > (fame ? 1 : 0)) break; } } if (!spots.length) continue;
      used.push([x, y]); on.spots.push(...spots); for (const q of [a, b]) names.add(q.nm); const under = query(x - 9, y - 9, x + 9, y + 9, "segs").some(s => Math.max(s.az, s.bz) > 3);
      for (const [i, p] of spots.entries()) { const c = chunkAt(p[0], p[1]); (c.blades = c.blades || []).push({ on, x: p[0], y: p[1], l: [a, b], k: fame ? 1.4 : a.w > 12 ? 1.2 : 1, face: fame ? (i ? a : b) : null, lie: i || under ? null : [p[2], p[3]] }); } }
    arms(m, on, nodes, NK, chunkAt, names); if (!names.size) return; const t = tex(sheet(names, on)); sheets.set(m.id, on);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; const mat = o => new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.8, envMapIntensity: 0.45, ...o });
    mats[on.m] = patch(mat({}), { sign: 0.45 }); mats[on.top] = patch(mat({ transparent: true, depthTest: false, depthWrite: false }), { sign: 0.8 }); tw[on.m] = tw[on.top] = [1, 1]; see();
  }
  // where every stoplight pole stands. one for each way in, past the cross street on your right, arm reaching back over the lanes. render3d.js puts the arms up and arms() under here hangs the names on them.
  // that spot's only any good when the corner's square. if it's in a road it goes to the closest one that isn't: farther on, farther over, or back on your side of the light if there's nothing over there
  const stood = new WeakMap(), GAP = 0.5;
  function poles(m, nodes, NK) {
    if (stood.has(m)) return stood.get(m); const all = [], bad = [];
    const ok = (p, x, y) => !paved(x, y, p.z, GAP) && !buildingAt(x, y) && !buildingAt(x + p.hy * 4.3, y - p.hx * 4.3) && !inWater(x, y) && !TRAINS.onLine(x, y, GAP) && !all.some(q => q.x !== undefined && Math.hypot(q.x - x, q.y - y) < 1.5);
    for (const [x, y, c] of m.signals) {
      const q = nodes.get(NK(x, y)), K = MAP.ctrls[c], dirs = [], mid = !!q && q.n >= 3;
      for (const s of query(x, y, x, y, "segs")) { if (s.r.c > 6) continue; for (const [ax, ay, bx, by, z] of [[s.ax, s.ay, s.bx, s.by, s.az], [s.bx, s.by, s.ax, s.ay, s.bz]]) if (ax === x && ay === y) { const l = Math.hypot(bx - ax, by - ay) || 1; dirs.push({ x: (bx - ax) / l, y: (by - ay) / l, w: s.r.w, z: z || 0, n: s.r.n }); } }
      for (const d of dirs) {
        const hx = -d.x, hy = -d.y; if (q && q.n < 3) { const tx = K.x - x, ty = K.y - y; if (Math.hypot(tx, ty) > 2 && tx * hx + ty * hy < 0) continue; }
        const fwd = mid ? q.w / 2 + 2 : 1, off = d.w / 2 + 0.9, p = { hx, hy, z: d.z, c, d, dirs, mid, at: (f, o) => [x + hx * f - hy * o, y + hy * f + hx * o], fwd, off }, [px, py] = p.at(fwd, off); all.push(p); if (ok(p, px, py)) { p.x = px; p.y = py; } else bad.push(p);
      }
    }
    // the good ones have their spots by now, so nobody gets put on top of one
    for (const p of bad) { let best = null, least = 1e9; const twin = (x, y) => all.some(q => q.x !== undefined && q.hx * p.hx + q.hy * p.hy > 0.9 && Math.hypot(q.x - x, q.y - y) < 4); const go = (f0, f1, o1) => { for (let f = f0; f <= f1; f += 0.5) for (let o = p.off; o <= p.off + o1; o += 0.5) { const k = Math.hypot(f - p.fwd, (o - p.off) * 1.6); if (k >= least) continue; const [x, y] = p.at(f, o); if (ok(p, x, y)) { least = k; best = [x, y]; } } };
      go(p.fwd, p.fwd + 16, 7); if (!best) go(-p.fwd - 16, p.mid ? -p.fwd : 0, 7); if (!best) go(-34, 34, 12); if (best && twin(...best)) p.extra = 1; else if (best) [p.x, p.y] = best; }      // the last one's for corners with turn lanes all over. it can end up a ways back. right next to one that faces the same way, there's no point
    const l = all.filter(p => p.x !== undefined); l.none = all.filter(p => p.x === undefined && !p.extra).map(p => p.at(p.fwd, p.off).concat(p.hx, p.hy, p.fwd, p.off).map(v => +v.toFixed(2)).join()); stood.set(m, l); return l;
  }
  // a big one on top of the arm at every light, with the name of the street you're about to cross
  function arms(m, on, nodes, NK, chunkAt, names) {
    for (const { x, y, hx, hy, c, d, dirs, mid } of poles(m, nodes, NK)) {
      if (d.z > 0.3) continue; const K = MAP.ctrls[c], cross = mid ? dirs : []; if (!mid) for (const s of query(K.x - 30, K.y - 30, K.x + 30, K.y + 30, "segs")) if (s.r.c >= 2 && s.r.c <= 6 && s.r.c !== 5 && s.r.n !== undefined) { const l = Math.hypot(s.bx - s.ax, s.by - s.ay) || 1; cross.push({ x: (s.bx - s.ax) / l, y: (s.by - s.ay) / l, w: s.r.w, n: s.r.n }); }
      const o = cross.filter(e => e.n !== undefined && e.n !== d.n && Math.abs(e.x * d.y - e.y * d.x) > 0.6).sort((a, b) => b.w - a.w)[0]; if (!o) continue; const nm = streetName(MAP.names[o.n], "blade"); if (d.n !== undefined && nm === streetName(MAP.names[d.n], "blade")) continue;
      names.add(nm); const k = chunkAt(x, y); (k.arms = k.arms || []).push({ on, x, y, hx, hy, nm });
    }
  }
  // every name once, as wide as it needs to be, the way the real ones are made: white on green, a thin line around it, and a little st or rd up high
  function sheet(names, on) {
    const F = f => `600 ${f}px "Barlow Condensed", "Arial Narrow", sans-serif`, TAIL = / (st|ave|blvd|rd|dr|pkwy|ln|cir|pl|fwy)$/, PAD = 15, { cells } = on; let x = 0, y = 0;
    // long names first, short ones in what's left of each row, and whatever shape leaves the least empty room
    { let l = [], best = null; TEX.canvas(8, 8, g => { g.font = F(43); for (const nm of names) l.push([nm, Math.max(96, Math.min(520, g.measureText(nm).width + 36)) + 2]); }); l = l.sort((a, b) => b[1] - a[1]);
      for (let W = SHEET, top = 1e9; W >= 768; W -= 256) { const rows = []; for (const [nm, u] of l) { let r = rows.find(r => r.w + u <= W); if (!r) rows.push(r = { w: 0, l: [] }); r.w += u; r.l.push(nm); } const h = Math.ceil(rows.length * ROW / 32) * 32; if (h <= SHEET && W * h < top) { top = W * h; on.w = W; on.h = h; best = rows; } } if (best) names = best.flatMap(r => r.l); }
    return TEX.canvas(on.w, on.h, g => {
      g.textBaseline = "alphabetic"; g.fillStyle = "#0a5136"; g.fillRect(0, 0, on.w, on.h);
      for (const nm of names) {
        const king = /martin luther king/.test(nm), t = nm.match(TAIL), a = t ? nm.slice(0, t.index) : nm, b = t ? t[1] : ""; let f = 43; g.font = F(f); let wa = g.measureText(a).width; if (wa > 400) { f *= 400 / wa; g.font = F(f); wa = 400; }
        const fb = f * 0.56; g.font = F(fb); const wb = b ? g.measureText(b).width + 6 : 0, w = Math.max(96, Math.ceil(wa + wb + PAD * 2)), H = ROW - 2; if (x + w > on.w) { x = 0; y += ROW; } if (y + ROW > on.h) { console.warn("out of room for street names, starting at " + nm); break; }
        g.fillStyle = king ? "#14284f" : "#0a5136"; g.fillRect(x, y, w, H); g.strokeStyle = king ? "#d9b55a" : "#f4f3ea"; g.lineWidth = 2; g.beginPath(); if (g.roundRect) g.roundRect(x + 3, y + 3, w - 6, H - 6, 5); else g.rect(x + 3, y + 3, w - 6, H - 6); g.stroke();
        const x0 = x + (w - wa - wb) / 2; g.fillStyle = "#fdfcf6"; g.font = F(f); g.fillText(a, x0, y + 37 - (43 - f) * 0.3); if (b) { g.font = F(fb); g.fillText(b, x0 + wa + 6, y + 27); }
        cells.set(nm, [x, y, w, H]); x += w + 2;
      }
    });
  }
  const UV = (on, nm) => { const [x, y, w, h] = on.cells.get(nm); return { u0: x / on.w, u1: (x + w) / on.w, v1: 1 - y / on.h, v0: 1 - (y + h) / on.h, k: w / h }; }, ALU = [0.5, 0.52, 0.53];
  // a flat plate standing on edge, running along ux, uy. sides is which faces get the name
  function plate(on, nm, x, y, z, ux, uy, H, sides) {
    const { u0, u1, v0, v1, k } = UV(on, nm), W = H * k, b = bucket(on.m); box(x, z - 0.01, y, W + 0.02, H + 0.02, 0.034, Math.atan2(uy, ux), "kit", ALU);
    for (const s of sides) { const nx = -uy * s, ny = ux * s, X = ny, Z = -nx, P = (e, h, u, v) => [x + X * e * W / 2 + nx * 0.022, z + h, y + Z * e * W / 2 + ny * 0.022, u, v]; b.quad(P(-1, 0, u0, v0), P(1, 0, u1, v0), P(1, H, u1, v1), P(-1, H, u0, v1), [nx, 0, ny], [1.15, 1.15, 1.15]); } return W;
  }
  // one lying face up over the sidewalk, along its own street, for looking straight down. it starts at the post and always reads left to right
  function label(on, nm, x, y, [dx, dy], H, gap) {
    const { u0, u1, v0, v1, k } = UV(on, nm), W = H * k, f = dx > 0.05 || dx > -0.05 && dy < 0 ? 1 : -1, ex = dx * f, ey = dy * f, cx = x + dx * (gap + W / 2), cy = y + dy * (gap + W / 2), P = (a, b, u, v) => [cx + ex * a * W / 2 + ey * b * H / 2, 3.1, cy + ey * a * W / 2 - ex * b * H / 2, u, v];
    bucket(on.top).quad(P(-1, -1, u0, v0), P(1, -1, u1, v0), P(1, 1, u1, v1), P(-1, 1, u0, v1), [0, 1, 0], [0.7, 0.7, 0.7]);
  }
  function blades(c) {
    for (const { on, x, y, l, k, face, lie } of c.blades || []) { if (!l.every(q => on.cells.has(q.nm)) || paved(x, y, 0, 0.1)) continue; const H = 0.56 * k, z0 = 2.7 + 0.25 * k, z1 = z0 + H + 0.07;
      loose("blade", x, y, 0, 0.09, 0.09, z1 + H, () => {
        box(x, 0, y, 0.075, z0 - 0.02, 0.075, 0, "kit", ALU); box(x, z0 - 0.09, y, 0.13, 0.09, 0.13, 0, "kit", ALU); box(x, z0 + H, y, 0.1, 0.07, 0.1, 0, "kit", ALU);
        l.forEach((q, i) => { const d = face || q; plate(on, q.nm, x, y, i ? z0 : z1, d.ux, d.uy, H, [1, -1]); });      // a famous corner turns both names at whoever's coming
        if (lie) { const [p, q] = lie, T = face ? 2.6 : l[0].w > 12 ? 2.3 : 1.9, gap = T / 2 / Math.tan(Math.max(0.5, Math.acos(clamp(p[0] * q[0] + p[1] * q[1], -1, 1))) / 2) + 0.15; l.forEach((n, i) => label(on, n.nm, x, y, lie[i], T, gap)); } }, { keep: 0.93, hard: 1.5 }); }
    for (const { on, x, y, hx, hy, nm } of c.arms || []) if (on.cells.has(nm)) loose("armsign", x, y, 0, 0.1, 0.1, 6.6, () => { const H = Math.min(0.72, 4.2 / UV(on, nm).k), X = x + hy * 3.2, Y = y - hx * 3.2; for (const e of [-0.6, 0.6]) box(X + hy * e, 5.88, Y - hx * e, 0.05, 0.16, 0.05, 0, "kit", ALU); plate(on, nm, X, Y, 6.02, hy, -hx, H, [1, -1]); }, { hung: 1 });
  }
  // from up high you get the flat ones, from down low the ones on the post
let lowest = 0; function see(low = lowest) { lowest = low; for (const on of sheets.values()) { mats[on.m].visible = low > 0.4; mats[on.top].visible = low <= 0.4; } }
  function away(id) { sheets.delete(id); }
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
    row(15, 5, (t, k) => { for (const e of [-1, 1]) { const [x, y] = spot(t, e * (hw + 3.7)); if (other(x, y, 2.4) || buildingAt(x, y) || buildingAt(x - uy * e * 1.6, y + ux * e * 1.6) || inWater(x, y) || [...sheets.values()].some(on => on.spots.some(q => Math.hypot(q[0] - x, q[1] - y) < 6.5))) continue; c.trees = c.trees.filter(q => Math.hypot(q.x - x, q.y - y) > (q.k === "bush" ? 1.5 : 7) || q.mlk); tree("oak", x, y, 1.12 + R() * 0.25, OAK[R() * 3 | 0]); c.trees[c.trees.length - 1].mlk = 1; } });
    row(30, 12.5, t => { for (const e of [-1, 1]) { const [x, y] = spot(t, e * (hw + 0.55)); if (other(x, y, 1)) continue; prop("finelamp", x, y, 0, a, 0x16201c); c.lamps.push({ x, y, z: 4.5, wall: 21, rgb: [2.7, 1.9, 1.02] }); } });
    row(30, 27.5, (t, k) => { for (const e of [-1, 1]) { const [x, y] = spot(t, e * (hw + 0.6)); if (other(x, y, 1)) continue; prop("planter", x, y, 0, 0, PINK[(k & 1) * 2 % 3] === PINK[0] ? 0xb04a72 : 0xa83a5c); } });
    row(60, 20, t => { for (const e of [-1, 1]) { const [x, y] = spot(t, e * (hw + 1.5)); if (!other(x, y, 1)) prop("bench", x, y, 0, e > 0 ? a : a + Math.PI, 0xffffff); } });
    if (r.med) for (const [u, v] of medianRuns(r, s.i)) row(3, 0, (t, k) => { const d = t + d0; if (d < u + 1 || d > v - 1) return; const [x, y] = spot(t, 0); if (k % 6 === 0) tree("palm", x, y, 0.95 + R() * 0.15, [0.25, 0.35, 0.12], 0.2); else tree("bush", x, y, 0.8 + R() * 0.15, k % 6 === 3 ? [0.2, 0.3, 0.09] : PINK[(k % 6) % 3], 0.24); });
  }
  return { init, away, poles, blades, see, median, walks, plant, MED };
};
