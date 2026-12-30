// the map on the website. it's the game's own map: map.json is written by tools/atlas.js out of the real game, and github does that again after every update.
// on /map/ you can drag it around. on the front page it's a still picture of the same thing (the canvas with id "whole").
"use strict";
{
  const $ = id => document.getElementById(id), HERE = document.currentScript.src, clamp = (v, a, b) => v < a ? a : v > b ? b : v, calm = matchMedia("(prefers-reduced-motion: reduce)");
  const FONT = '"Barlow Condensed", "Arial Narrow", sans-serif', ROAD = ["#ffb35c", "#f0a65a", "#cfc7b4", "#bdb6a6", "#a9a498", "#c08c56", "#807d76", "#55534d"], THICK = [3.2, 2.8, 2.3, 1.9, 1.6, 1.3, 0.9, 0.5];      // the same colors as the map in the game
  const KIND = { food: ["#ff8f4a", "food"], wash: ["#5fd4ec", "car wash"], spray: ["#5fd08a", "paint and body"], booth: ["#ff6fae", "photo booth"], hoops: ["#ff9a3c", "hoops"], fight: ["#e8563a", "a bar. mind the parking lot"], ink: ["#e23a30", "tattoos"], show: ["#9d86ff", "live music"], movie: ["#ff6a5c", "movies"], fair: ["#ffc83a", "the fair"], pawn: ["#7db7ff", "guns"] };
  const HELL = typeof Path2D === "function" && new Path2D("M0 0h15v71h-15zM35 0h15v71h-15zM14 28.8h22v13.5h-22zM60 0h15v71h-15zM74 0h36v13.5h-36zM74 28.8h31v13.5h-31zM74 57.5h36v13.5h-36zM120 0h15v30.9h-15zM134 19.9h32.5v11h-32.5zM120 40.1h15v30.9h-15zM134 60h36v11h-36z");      // same shape as the sign on the front page

  // ---------------------------------------------------------------- getting it
  // live.json is the one that's kept up to date (netlify.toml says where it comes from). map.json is the one that shipped with the site, in case the other one's not answering
  async function get() {
    for (const f of ["live.json", "map.json"]) try { const r = await fetch(new URL(f, HERE), { signal: AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined }); if (r.ok) return open(await r.json()); } catch (e) { console.warn(f, e); }
    throw new Error("no map");
  }
  // numbers come packed, each point as how far it is from the last one. back to meters, with a box around each so whatever's off the screen gets skipped
  function open(m) {
    const line = a => { const p = new Float32Array(a.length), b = [1e9, 1e9, -1e9, -1e9]; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; const u = p[i] = x / m.q, v = p[i + 1] = y / m.q; if (u < b[0]) b[0] = u; if (u > b[2]) b[2] = u; if (v < b[1]) b[1] = v; if (v > b[3]) b[3] = v; } return { p, b }; };
    const spot = o => ({ ...o, x: o.x / m.q, y: o.y / m.q }), join = l => l.reduce((a, r) => [Math.min(a[0], r.b[0]), Math.min(a[1], r.b[1]), Math.max(a[2], r.b[2]), Math.max(a[3], r.b[3])], [1e9, 1e9, -1e9, -1e9]);
    const M = { updates: m.updates, bounds: m.bounds, names: m.names, towns: m.towns.map(spot), places: m.places.map(spot), roads: m.roads.map(([c, w, n, p]) => ({ c, w: w / 10, n, ...line(p) })), water: m.water.map(l => { const rings = l.map(line); return { rings, b: join(rings) }; }), rivers: m.rivers.map(([w, p]) => ({ w, ...line(p) })) };
    for (const k of ["green", "lots", "builds", "rails"]) M[k] = m[k].map(line); M.by = ROAD.map((_, c) => M.roads.filter(r => r.c === c)); M.streets = chains(M); return M;
  }
  // a street comes in pieces. this hooks them back together so its name can run down the whole thing
  function chains(M) {
    const by = new Map(), out = [], key = (x, y) => Math.round(x * 2) + "," + Math.round(y * 2); for (const r of M.roads) if (r.n >= 0 && r.c <= 6) { if (!by.has(r.n)) by.set(r.n, []); by.get(r.n).push(r); }
    for (const [n, l] of by) {
      const left = new Set(l), at = new Map(); for (const r of l) for (const i of [0, r.p.length - 2]) { const k = key(r.p[i], r.p[i + 1]); if (!at.has(k)) at.set(k, []); at.get(k).push(r); }
      for (const r of l) {
        if (!left.delete(r)) continue; let p = [...r.p], c = r.c;
        for (let side = 0; side < 2; side++) { for (;;) { const e = p.length, q = (at.get(key(p[e - 2], p[e - 1])) || []).find(o => left.has(o)); if (!q) break; left.delete(q); c = Math.min(c, q.c); const a = [...q.p]; if (key(a[0], a[1]) !== key(p[e - 2], p[e - 1])) flip(a); p = p.concat(a.slice(2)); } flip(p); }
        const d = [0]; for (let i = 2; i < p.length; i += 2) d.push(d[d.length - 1] + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1])); out.push({ n: M.names[n], c, p, d, T: d[d.length - 1] });
      }
    }
    return out.sort((a, b) => a.c - b.c || b.T - a.T);
  }
  const flip = p => { for (let i = 0, j = p.length - 2; i < j; i += 2, j -= 2) { [p[i], p[j]] = [p[j], p[i]]; [p[i + 1], p[j + 1]] = [p[j + 1], p[i + 1]]; } };

  // ---------------------------------------------------------------- drawing it
  // W by H is how big, in css pixels. v is the middle and how many pixels a meter gets. d is how sharp the screen is
  function ground(g, M, v, W, H, d) {
    const s = v.s, x0 = v.x - W / 2 / s, y0 = v.y - H / 2 / s, x1 = x0 + W / s, y1 = y0 + H / s, on = l => l.filter(({ b }) => b[2] > x0 - 30 && b[0] < x1 + 30 && b[3] > y0 - 30 && b[1] < y1 + 30);
    const path = (p, shut) => { g.moveTo((p[0] - x0) * s, (p[1] - y0) * s); for (let i = 2; i < p.length; i += 2) g.lineTo((p[i] - x0) * s, (p[i + 1] - y0) * s); if (shut) g.closePath(); };
    g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = "#24271f"; g.fillRect(0, 0, W, H); g.lineCap = g.lineJoin = "round";
    g.fillStyle = "#2f3a26"; g.beginPath(); for (const a of on(M.green)) path(a.p, 1); g.fill(); if (s > 0.12) { g.fillStyle = "#2c2d27"; g.beginPath(); for (const a of on(M.lots)) path(a.p, 1); g.fill(); }
    g.fillStyle = "#1e4a5c"; for (const a of on(M.water)) { g.beginPath(); for (const r of a.rings) path(r.p, 1); g.fill("evenodd"); } g.strokeStyle = "#1e4a5c"; for (const r of on(M.rivers)) { g.lineWidth = Math.max(1, r.w * s); g.beginPath(); path(r.p); g.stroke(); }
    if (s > 0.05) { g.globalAlpha = clamp((s - 0.05) / 0.06, 0.15, 1); g.fillStyle = "#44443f"; g.beginPath(); for (const b of on(M.builds)) path(b.p, 1); g.fill(); if (s > 0.7) { g.strokeStyle = "#5b5a52"; g.lineWidth = 1; g.stroke(); } g.globalAlpha = 1; }
    const up = clamp(s / 0.17, 0.55, 6), wide = r => Math.max(THICK[r.c] * up * (s > 0.6 ? 0.5 : 1), s > 0.6 ? r.w * s * 0.8 : 0);
    for (let c = 7; c >= 0; c--) {
      if (c === 7 && s < 0.25) continue; const by = new Map(); for (const r of on(M.by[c])) { const w = Math.round(wide(r) * 4) / 4; if (!by.has(w)) by.set(w, []); by.get(w).push(r); }
      if (c < 6 && s > 0.12) { g.strokeStyle = "rgba(20,21,17,.75)"; for (const [w, l] of by) { g.lineWidth = w + 2; g.beginPath(); for (const r of l) path(r.p); g.stroke(); } } g.strokeStyle = ROAD[c]; for (const [w, l] of by) { g.lineWidth = w; g.beginPath(); for (const r of l) path(r.p); g.stroke(); }
    }
    const t = clamp(up, 0.8, 2.5), rails = on(M.rails); g.lineCap = "butt"; g.strokeStyle = "#8d8a84"; g.lineWidth = t * 0.8; g.beginPath(); for (const r of rails) path(r.p); g.stroke(); g.lineWidth = 3 * t; g.setLineDash([t * 0.8, 5 * t]); g.stroke(); g.setLineDash([]); g.lineCap = "round";
  }
  const hit = (a, b, m = 0) => a[0] < b[0] + b[2] + m && a[0] + a[2] + m > b[0] && a[1] < b[1] + b[3] + m && a[1] + a[3] + m > b[1];
  // where every place's name goes: next to its dot, wherever there's room. the big ones pick first. in pixels from the middle of the world and not the screen, so nothing hops around when you drag. no room means it's a dot till you zoom in
  const size = (g, p, f) => { g.font = `800 ${f}px ${FONT}`; return p.n === "HELL" && HELL ? [f * 1.05 * 170 / 71 + f * 0.9, f * 1.7] : [g.measureText(p.n).width + f * 0.8, f * 1.4]; };
  function lay(g, M, s, picked) {
    const l = M.places.filter(p => p === picked || !(p.late && s < 0.11 || p.late > 1 && s < 0.2)).sort((a, b) => (b === picked) - (a === picked) || b.big - a.big || a.late - b.late), out = [], put = [], small = s < 0.12;
    for (const p of l) { const r = p === picked ? 9 : p.big ? 6 : 5; out.push({ p, x: p.x * s, y: p.y * s, r }); } const dots = out.map(o => [o.x - o.r, o.y - o.r, 2 * o.r, 2 * o.r]);
    const towns = s < 0.4 ? [...(s < 0.16 ? [{ n: "boomont", x: -900, y: 500, home: 1 }] : []), ...M.towns].map(t => {
      const f = clamp(s * 190, 14, 40) * (t.home ? 1.5 : 1); g.font = `italic 800 ${f}px ${FONT}`; const w = g.measureText(t.n).width, x = t.x * s; let y = t.y * s, b; for (const k of t.home ? [0] : [0, 1, -1, 1.7, -1.7]) { y = (t.y * s) + k * f; b = [x - w / 2, y - f / 2, w, f]; if (t.home || !put.some(o => hit(b, o, 3))) break; } if (!t.home) put.push(b); return { t, f, x, y };
    }) : [];
    out.forEach((o, i) => {
      if (o.p !== picked && o.p.late && s < 0.16) return; const f = o.p === picked ? 18 : o.p.big ? (small ? 13 : 16) : small ? 12 : 14, [w, h] = size(g, o.p, f), e = o.r + 4;
      for (const [a, b] of [[1, 0], [-1, 0], [0, -1], [0, 1], [0.6, -1], [-0.6, -1], [0.6, 1], [-0.6, 1]]) { const q = [o.x - w / 2 + (Math.abs(a) === 1 ? a * (w / 2 + e) : a * w * 0.7), o.y - h / 2 + b * (h / 2 + e), w, h]; if (q[0] < M.bounds[0] * s - 8 || q[0] + w > M.bounds[2] * s + 8 || put.some(z => hit(q, z, 3)) || dots.some((z, j) => j !== i && hit(q, z, 1))) continue; o.box = q; o.f = f; put.push(q); break; }
    });
    return { s, marks: out, towns, put: [...put, ...dots] };
  }
  // a color off its own sign that shows up on a dark map. white's the last pick, half of them have some
  // the tattoo shops get a heart, same as on the map in the game. too small in here for it to say mom
  const heart = (g, x, y, r) => { g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.7, y - r * 0.1, x - r * 0.9, y - r * 1.5, x, y - r * 0.5); g.bezierCurveTo(x + r * 0.9, y - r * 1.5, x + r * 1.7, y - r * 0.1, x, y + r); g.closePath(); };
  const bright = h => { const v = parseInt(h.slice(1), 16); return (v >> 16) * 0.3 + (v >> 8 & 255) * 0.59 + (v & 255) * 0.11; }, colorOf = p => p.kind && KIND[p.kind] ? KIND[p.kind][0] : (p.look && [p.look[1], p.look[0], p.look[2]].find(h => h && bright(h) > 62 && bright(h) < 235)) || "#ffe2b0";
  function names(g, L, v, W, H, d, picked) {
    const X = W / 2 - v.x * v.s, Y = H / 2 - v.y * v.s; g.setTransform(d, 0, 0, d, 0, 0); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    for (const t of L.towns) { g.font = `italic 800 ${t.f}px ${FONT}`; g.globalAlpha = t.t.home ? 0.42 : 0.95; g.strokeStyle = "rgba(18,19,15,.8)"; g.lineWidth = t.f * 0.2; if (!t.t.home) g.strokeText(t.t.n, t.x + X, t.y + Y); g.fillStyle = "#f6f0e2"; g.fillText(t.t.n, t.x + X, t.y + Y); } g.globalAlpha = 1;
    for (const o of [...L.marks].reverse()) { const x = o.x + X, y = o.y + Y; if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue; g.beginPath(); if (o.p.kind === "ink") heart(g, x, y, o.r * 1.35); else g.arc(x, y, o.r, 0, 7); g.fillStyle = colorOf(o.p); g.fill(); g.lineWidth = o.p === picked ? 3 : 1.5; g.strokeStyle = o.p === picked ? "#fff" : "rgba(0,0,0,.75)"; g.stroke(); }
    for (const o of L.marks) {
      if (!o.box) continue; const x = o.box[0] + X, y = o.box[1] + Y, [, , w, h] = o.box, f = o.f; if (x > W || y > H || x + w < 0 || y + h < 0) continue; const k = o.p.look && o.p.look.length ? o.p.look : ["#2b2723", "#ffe2b0", "#5a5348"]; g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(x - 1.5, y - 1.5, w + 3, h + 3); g.fillStyle = k[0]; g.fillRect(x, y, w, h); g.fillStyle = k[1];
      if (o.p.n === "HELL" && HELL) { const z = f * 1.05 / 71; g.save(); g.translate(x + f * 0.45, y + (h - f * 1.05) / 2); g.scale(z, z); g.fill(HELL); g.restore(); } else { g.font = `800 ${f}px ${FONT}`; g.fillText(o.p.n, x + w / 2, y + h / 2 + f * 0.05); }
    }
  }
  // street names, laid along the street. the busy ones go first and nothing prints over anything
  function streets(g, M, L, v, W, H, d) {
    const s = v.s, X = W / 2 - v.x * s, Y = H / 2 - v.y * s, put = L.put.map(b => [b[0] + X, b[1] + Y, b[2], b[3]]).filter(b => hit(b, [0, 0, W, H], 20)), seen = new Map(); g.setTransform(d, 0, 0, d, 0, 0); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    for (const c of M.streets) {
      if (c.c >= 6 && s < 0.24 || c.c >= 4 && s < 0.1) continue; const f = c.c <= 1 ? 14 : c.c <= 4 ? 14 : 13; g.font = `800 ${f}px ${FONT}`; const w = g.measureText(c.n).width + 8, span = w / s; if (c.T < span * 0.9) continue;
      const at = q => { q = clamp(q, 0, c.T); let a = 1, b = c.d.length - 1; while (a < b) { const m = (a + b) >> 1; if (c.d[m] < q) a = m + 1; else b = m; } const t = (q - c.d[a - 1]) / (c.d[a] - c.d[a - 1] || 1), i = a * 2; return [c.p[i - 2] + (c.p[i] - c.p[i - 2]) * t, c.p[i - 1] + (c.p[i + 1] - c.p[i - 1]) * t]; };
      for (let q = Math.min(c.T / 2, span * 0.6); q <= c.T; q += Math.max(40, span * 0.5)) {
        const m = at(q), x = m[0] * s + X, y = m[1] * s + Y; if (x < 0 || y < 0 || x > W || y > H) continue; const a = at(q - span / 2), b = at(q + span / 2); if (Math.hypot(b[0] - a[0], b[1] - a[1]) < span * 0.86 || (seen.get(c.n) || []).some(o => Math.hypot(o[0] - x, o[1] - y) < 430)) continue;
        let an = Math.atan2(b[1] - a[1], b[0] - a[0]); if (an > Math.PI / 2) an -= Math.PI; else if (an <= -Math.PI / 2) an += Math.PI; const n = Math.ceil(w / f), bits = []; for (let i = 0; i < n; i++) { const e = ((i + 0.5) / n - 0.5) * w; bits.push([x + Math.cos(an) * e - f * 0.6, y + Math.sin(an) * e - f * 0.6, f * 1.2, f * 1.2]); } if (bits.some(p => put.some(o => hit(p, o, 2)))) continue; put.push(...bits); if (!seen.has(c.n)) seen.set(c.n, []); seen.get(c.n).push([x, y]);
        g.save(); g.translate(x, y); g.rotate(an); g.strokeStyle = "rgba(18,19,15,.92)"; g.lineWidth = 3.5; g.strokeText(c.n, 0, 0); g.fillStyle = c.c <= 1 ? "#ffd9a8" : "#f3eee0"; g.fillText(c.n, 0, 0); g.restore();
      }
    }
  }
  const letters = () => document.fonts ? Promise.all([document.fonts.load(`800 16px "Barlow Condensed"`), document.fonts.load(`italic 800 16px "Barlow Condensed"`)]).catch(() => {}) : null, sharp = () => Math.min(2, devicePixelRatio || 1), fit = (B, W, H, pad) => ({ x: (B[0] + B[2]) / 2, y: (B[1] + B[3]) / 2, s: Math.min((W - pad) / (B[2] - B[0]), (H - pad) / (B[3] - B[1])) });

  // ---------------------------------------------------------------- the front page. one picture, drawn when you scroll to it
  const still = $("whole");
  if (still) {
    const draw = M => { const d = sharp(), W = still.clientWidth, H = still.clientHeight, g = still.getContext("2d"), v = { x: -900, y: 300, s: Math.max(W / 7600, H / 6200) }; still.width = W * d; still.height = H * d; const L = lay(g, M, v.s); ground(g, M, v, W, H, d); names(g, L, v, W, H, d); };
    new IntersectionObserver((l, o) => { if (!l.some(e => e.isIntersecting)) return; o.disconnect(); Promise.all([get(), letters()]).then(([M]) => { let was = still.clientWidth; draw(M); addEventListener("resize", () => { if (still.clientWidth !== was) { was = still.clientWidth; draw(M); } }); }).catch(() => { still.parentElement.hidden = true; }); }, { rootMargin: "500px" }).observe(still);
  }

  // ---------------------------------------------------------------- /map/
  const c = $("map");
  if (c) Promise.all([get(), letters()]).then(([M]) => {
    const g = c.getContext("2d"), back = document.createElement("canvas"), bg = back.getContext("2d"), view = { x: 0, y: 0, s: 0.1 }, B = M.bounds, MOST = 4; let W = 0, H = 0, d = 1, least = 0.05, L = null, pick = null, spot = null, base = null, due = 0, still = 0, fly = 0, first = true;
    // the ground is drawn once, a little bigger than the screen, and slid around while your finger's down. it gets drawn again when you run off the edge of it or stop
    const PAST = 140;
    function redo() { const w = W + 2 * PAST, h = H + 2 * PAST; if (back.width !== Math.round(w * d) || back.height !== Math.round(h * d)) { back.width = Math.round(w * d); back.height = Math.round(h * d); } base = { ...view }; ground(bg, M, base, w, h, d); streets(bg, M, L, base, w, h, d); }
    function draw() {
      due = 0; view.x = clamp(view.x, B[0], B[2]); view.y = clamp(view.y, B[1], B[3]); if (!L || L.s !== view.s || L.pick !== pick) { L = lay(g, M, view.s, pick); L.pick = pick; }
      const k = base ? view.s / base.s : 0, w = (W + 2 * PAST) * k, h = (H + 2 * PAST) * k, x = base ? (base.x - view.x) * view.s + W / 2 - w / 2 : 0, y = base ? (base.y - view.y) * view.s + H / 2 - h / 2 : 0;
      if (!base || k > 1.5 || k < 0.7 || x > 0 || y > 0 || x + w < W || y + h < H) { redo(); return paint(-PAST, -PAST, W + 2 * PAST, H + 2 * PAST); } paint(x, y, w, h); if (k !== 1) { clearTimeout(still); still = setTimeout(() => { redo(); draw(); }, 130); }
    }
    function paint(x, y, w, h) {
      g.setTransform(1, 0, 0, 1, 0, 0); if (w === W + 2 * PAST) { x = Math.round(x * d) / d; y = Math.round(y * d) / d; } g.drawImage(back, x * d, y * d, w * d, h * d); names(g, L, view, W, H, d, pick);
      if (spot) { const a = (spot.x - view.x) * view.s + W / 2, b = (spot.y - view.y) * view.s + H / 2; g.beginPath(); g.arc(a, b, 9, 0, 7); g.fillStyle = "#f0b323"; g.fill(); g.lineWidth = 3; g.strokeStyle = "#fff"; g.stroke(); }
    }
    const ask = () => { if (!due) due = requestAnimationFrame(draw); }, stop = () => { cancelAnimationFrame(fly); fly = 0; };
    const zoom = (f, x = W / 2, y = H / 2) => { const s = clamp(view.s * f, least, MOST); view.x += (x - W / 2) * (1 / view.s - 1 / s); view.y += (y - H / 2) * (1 / view.s - 1 / s); view.s = s; ask(); };
    const whole = () => fit(B, W, H - 40, 24);
    function size() { const all = !W || view.s <= least * 1.02, r = c.parentElement.getBoundingClientRect(); if (!r.width || !r.height) return; W = r.width; H = r.height; d = sharp(); c.width = Math.round(W * d); c.height = Math.round(H * d); least = whole().s; if (all) Object.assign(view, first && least < 0.04 ? { x: -700, y: 400, s: 0.07 } : whole()); first = false;      // a phone on its side is too short for all of it, so that one starts in town
      view.s = Math.max(view.s, least); base = null; if (due) cancelAnimationFrame(due); draw(); }
    // up, over and down, or just there if you asked your computer to hold still
    function to(q) {
      stop(); const a = { ...view }, far = Math.hypot(q.x - a.x, q.y - a.y), t0 = performance.now(), dip = Math.min(1, Math.min(W, H) / 1.4 / far / Math.min(a.s, q.s)), T = 450 + Math.min(700, far * a.s * 0.4); if (calm.matches) { Object.assign(view, q); return ask(); }
      const step = now => { const t = clamp((now - t0) / T, 0, 1), e = t * t * (3 - 2 * t); view.x = a.x + (q.x - a.x) * e; view.y = a.y + (q.y - a.y) * e; view.s = clamp(a.s * (q.s / a.s) ** e * dip ** Math.sin(Math.PI * t), least, MOST); if (t === 1) Object.assign(view, q); fly = t < 1 ? requestAnimationFrame(step) : 0; ask(); }; fly = requestAnimationFrame(step);
    }

    // ---------------------------------------------------------------- picking something
    const near = (x, y, most = 1e9, named = true) => { let best = null, low = most * most; for (const r of M.roads) { if (named && r.n < 0 || r.c > 6) continue; const { p, b } = r, e = Math.sqrt(low); if (x < b[0] - e || x > b[2] + e || y < b[1] - e || y > b[3] + e) continue; for (let i = 0; i + 3 < p.length; i += 2) { const u = p[i + 2] - p[i], v = p[i + 3] - p[i + 1], t = clamp(((x - p[i]) * u + (y - p[i + 1]) * v) / (u * u + v * v || 1), 0, 1), a = p[i] + u * t, z = p[i + 1] + v * t, D = (a - x) ** 2 + (z - y) ** 2; if (D < low) { low = D; best = { r, x: a, y: z }; } } } return best; };
    const on = p => { if (p.on) return p.on; const n = near(...p.go, 120); return n ? M.names[n.r.n] : ""; };      // the street it's on. the closest one, unless the game says different
    const townAt = (x, y) => { let t = null, low = 1100; for (const q of M.towns) { const D = Math.hypot(q.x - x, q.y - y); if (D < low) { low = D; t = q; } } return t; };
    const slug = n => n.toLowerCase().replace(/['.]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), ids = new Map(); for (const p of M.places) { let k = slug(p.n), i = 2; while (ids.has(k)) k = `${slug(p.n)}-${i++}`; ids.set(k, p); p.id = k; }
    function card(n, what, x, y) { $("c-name").textContent = n; $("c-what").textContent = what; $("c-what").hidden = !what; $("c-go").href = `/play?at=${Math.round(x)},${Math.round(y)}`; $("card").hidden = false; }
    function mark() { for (const b of $("list").querySelectorAll("button")) b.classList.toggle("on", !!pick && b._p === pick); }
    function shut() { pick = spot = null; $("card").hidden = true; mark(); if (location.hash) history.replaceState(null, "", location.pathname + location.search); ask(); }
    function choose(p, go) {
      pick = p; spot = null; const st = on(p), bits = [p.kind && KIND[p.kind] && KIND[p.kind][1], st && st !== p.n && "on " + st, p.town && "in " + p.town].filter(Boolean); card(p.n, bits.join(", "), ...p.go); mark(); history.replaceState(null, "", "#" + p.id);
      if (go) to({ x: p.x, y: p.y + ($("card").offsetHeight > H * 0.4 ? H * 0.16 : 0) / Math.max(view.s, 0.45), s: Math.max(view.s, 0.45) }); ask();
    }
    function tap(x, y) {
      const mx = x - W / 2 + view.x * view.s, my = y - H / 2 + view.y * view.s, m = L.marks.find(o => o.box && hit([mx, my, 0, 0], o.box)) || L.marks.map(o => [Math.hypot(o.x - mx, o.y - my), o]).filter(q => q[0] < 20).sort((a, b) => a[0] - b[0]).map(q => q[1])[0]; if (m) return choose(m.p);
      const wx = mx / view.s, wy = my / view.s, n = near(wx, wy, Math.max(40, 26 / view.s)); if (!n) return shut(); if (location.hash) history.replaceState(null, "", location.pathname + location.search); const t = townAt(n.x, n.y); pick = null; spot = n; mark(); card(M.names[n.r.n], t ? "in " + t.n : "", n.x, n.y); ask();
    }

    // ---------------------------------------------------------------- fingers, mouse, keys
    const down = new Map(); let moved = 0, tapped = 0;
    const at = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, mid = () => { const l = [...down.values()]; return l.length > 1 ? [(l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2, Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1])] : [...l[0], 0]; };
    c.addEventListener("pointerdown", e => { if (e.button) return; stop(); if (!down.size) moved = 0; else moved = 99; down.set(e.pointerId, at(e)); try { c.setPointerCapture(e.pointerId); } catch (x) {} });
    c.addEventListener("pointermove", e => {
      if (!down.has(e.pointerId)) { if (e.pointerType === "mouse") { const [x, y] = at(e), q = [x - W / 2 + view.x * view.s, y - H / 2 + view.y * view.s, 0, 0]; c.classList.toggle("over", L.marks.some(o => o.box && hit(q, o.box) || Math.hypot(o.x - q[0], o.y - q[1]) < o.r + 4)); } return; }
      const a = mid(); down.set(e.pointerId, at(e)); const b = mid(); moved += Math.hypot(b[0] - a[0], b[1] - a[1]); if (moved < 6) return; c.classList.add("drag"); view.x -= (b[0] - a[0]) / view.s; view.y -= (b[1] - a[1]) / view.s; if (a[2] && b[2]) zoom(b[2] / a[2], b[0], b[1]); ask();
    });
    const up = e => { if (!down.delete(e.pointerId)) return; if (down.size) return; c.classList.remove("drag"); if (e.type === "pointerup" && moved < 6) { const now = performance.now(), [x, y] = at(e); if (now - tapped < 300) { tapped = 0; return zoom(2, x, y); } tapped = now; tap(x, y); } }; c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
    c.addEventListener("wheel", e => { e.preventDefault(); stop(); zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * (e.ctrlKey ? 0.01 : 0.0022)), ...at(e)); }, { passive: false });
    c.addEventListener("keydown", e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k) { stop(); view.x += k[0] * 90 / view.s; view.y += k[1] * 90 / view.s; ask(); } else if (e.key === "+" || e.key === "=") zoom(1.4); else if (e.key === "-") zoom(1 / 1.4); else if (e.key === "Escape") shut(); else return; e.preventDefault(); });
    const close = s => () => to({ x: view.x, y: view.y, s: clamp(view.s * s, least, MOST) }); $("in").onclick = close(1.8); $("out").onclick = close(1 / 1.8); $("all").onclick = () => to(whole()); $("shut").onclick = shut;

    // ---------------------------------------------------------------- the list
    const find = $("find"), finding = on => document.body.classList.toggle("finding", on), plain = t => t.toLowerCase().replace(/['.]/g, ""), long = new Map(); for (const s of M.streets) if (!long.has(s.n) || long.get(s.n).T < s.T) long.set(s.n, s);
    const twice = p => M.places.some(o => o !== p && o.n === p.n);
    const THINGS = [...[...M.places].sort((a, b) => plain(a.n) < plain(b.n) ? -1 : 1).map(p => ({ n: p.n, sub: p.town || (twice(p) && on(p)) || (p.kind && KIND[p.kind] ? KIND[p.kind][1].split(".")[0] : ""), p, col: colorOf(p), go: () => choose(p, true) })), ...M.towns.map(t => ({ n: t.n, sub: "town", cls: "tw", col: "#f6f0e2", go: () => { shut(); to({ x: t.x, y: t.y, s: 0.3 }); } })), ...[...long.values()].sort((a, b) => a.n < b.n ? -1 : 1).map(s => ({ n: s.n, sub: "street", cls: "st", col: ROAD[s.c], street: 1, go: () => { let i = s.d.findIndex(v => v >= s.T / 2) * 2; const x = s.p[i], y = s.p[i + 1], t = townAt(x, y); shut(); spot = { x, y }; card(s.n, t ? "in " + t.n : "", x, y); to({ x, y, s: 0.8 }); } }))];
    let shown = [];
    function list() {
      const q = plain(find.value.trim()); shown = THINGS.filter(t => q ? plain(t.n).includes(q) : !t.street); if (q) shown.sort((a, b) => plain(b.n).startsWith(q) - plain(a.n).startsWith(q)); shown = shown.slice(0, 120);
      $("list").replaceChildren(...shown.map(t => { const li = document.createElement("li"), b = document.createElement("button"), i = document.createElement("i"), n = document.createElement("span"), s = document.createElement("small"); i.className = t.cls || ""; i.style.background = t.col; n.textContent = t.n; s.textContent = t.sub; b._p = t.p; b.append(i, n, s); b.onclick = () => { finding(false); find.blur(); t.go(); }; li.append(b); return li; })); $("none").hidden = !!shown.length; $("side").scrollTop = 0; mark();
    }
    find.oninput = list; find.onfocus = () => finding(true); find.onkeydown = e => { if (e.key === "Enter" && find.value.trim() && shown.length) { finding(false); find.blur(); shown[0].go(); } else if (e.key === "Escape") { find.value = ""; list(); finding(false); find.blur(); } }; c.addEventListener("pointerdown", () => { finding(false); find.blur(); });
    // on a phone the list covers the map, so there has to be a way out of it without picking anything
    document.addEventListener("focusout", () => setTimeout(() => { const a = document.activeElement; if (a && a !== document.body && a !== find && !$("side").contains(a)) finding(false); }, 0));

    $("back").onclick = () => finding(false);
    list(); $("say").hidden = true; $("ver").textContent = `same map as the game, update ${M.updates}. `; new ResizeObserver(size).observe(c.parentElement); size(); const linked = () => { const p = ids.get(decodeURIComponent(location.hash.slice(1))); if (p) choose(p, true); }; linked(); addEventListener("hashchange", linked);
    window.MAPPED = { M, view, get L() { return L; }, get W() { return W; }, get H() { return H; }, get pick() { return pick; }, get busy() { return !!(fly || due); }, zoom, draw: () => { base = null; draw(); } };      // for tools/atlascheck.js
  }).catch(e => { console.error(e); $("say").hidden = false; $("say").textContent = "the map didn't show up. try it again in a minute."; });
}
