// everything on the glass: title, minimap with gps, stars, health, money, objectives, the pause menu.
"use strict";
const HUD = (() => {
  const el = {}, id = n => el[n] || (el[n] = $(n)); let ctx, mc, bigOpen = false, mini, miniS = 0.17, toastT = 0, bigT = 0, objT = 0, waypoint = null, route = null, routeT = 0, cashShown = SAVE.cash;
  const hide = (n, h) => { const e = id(n); if (e.hidden !== h) e.hidden = h; }, text = (n, t) => { const e = id(n); if (e._t !== t) { e._t = t; e.textContent = t; } };

  const roadName = n => streetName(n);
  // ---------------------------------------------------------------- gps. shortest drive on the real street grid
  function findRoute(ax, ay, bx, by, any) {
    const J = NPC.junction, a = nearestRoad(ax, ay, 90, false, 6), b = nearestRoad(bx, by, 420, false, 6); if (!a || !b) return null;
    const K = (r, i) => r.p[2 * i] + "," + r.p[2 * i + 1], goalA = K(b.s.r, b.s.i), goalB = K(b.s.r, b.s.i + 1), H = (x, y) => Math.hypot(x - bx, y - by) / 27, heap = [], g = new Map(), from = new Map();
    const push = n => { heap.push(n); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
    const SP = [27, 22, 16, 15, 13, 13, 9]; for (const i of a.s.r.o ? [a.s.i + 1] : [a.s.i, a.s.i + 1]) { const x = a.s.r.p[2 * i], y = a.s.r.p[2 * i + 1], c = Math.hypot(x - ax, y - ay) / 12; g.set(x + "," + y, c); push([c + H(x, y), x, y, c]); }
    let end = null, n = 0; while (heap.length && n++ < 60000) { const [, x, y, c] = pop(), k = x + "," + y; if (c > g.get(k) + 1e-6) continue; if (k === goalA || k === goalB) { end = k; break; } for (const { r, i } of J.get(k) || []) { if (r.c > 6) continue; for (const d of r.o && !any ? [1] : [1, -1]) { const j = i + d; if (j < 0 || j >= r.p.length / 2) continue; const u = r.p[2 * j], v = r.p[2 * j + 1], q = u + "," + v, nc = c + Math.hypot(u - x, v - y) / SP[r.c] + 0.02; if (nc < (g.get(q) ?? 1e9)) { g.set(q, nc); from.set(q, k); push([nc + H(u, v), u, v, nc]); } } } }
    if (!end) return any ? null : findRoute(ax, ay, bx, by, true);      // no legal way there. it's boomont, go the wrong way
    const pts = []; for (let k = end; k; k = from.get(k)) { const c = k.indexOf(","); pts.push([+k.slice(0, c), +k.slice(c + 1)]); } pts.reverse(); pts.push([bx, by]); return pts;
  }
  function gps(dt) {
    const t = MISSIONS.target || waypoint; if (!t) { route = null; DETOUR.forget(); return; } if (waypoint && !MISSIONS.target && Math.hypot(waypoint.x - car.x, waypoint.y - car.y) < 15) { waypoint = null; route = null; api.toast("you're here"); return; }
    if (route) { let bi = 0, bd = 1e9; for (let i = 0; i + 1 < Math.min(route.length, 60); i++) { const d = segDist2(car.x, car.y, ...route[i], ...route[i + 1]); if (d < bd) { bd = d; bi = i; } } if (bi) route.splice(0, bi); route.off = bd > 35 * 35; }
    routeT -= dt; if (!route || route.tx !== t.x && Math.hypot(route.tx - t.x, route.ty - t.y) > 25 || (route.off && routeT < 0)) { if (routeT > 0 && route && !route.off) return; routeT = 2.5; route = Math.hypot(t.x - car.x, t.y - car.y) > 60 ? (MISSIONS.target ? findRoute(car.x, car.y, t.x, t.y) : DETOUR.route(car.x, car.y, t.x, t.y, findRoute, route && route.off)) || [] : []; route.tx = t.x; route.ty = t.y; }
    if (!MISSIONS.target && !bigOpen) { const s = DETOUR.tell(route, car.x, car.y); if (s) api.toast(s, 5); }
  }

  // ---------------------------------------------------------------- maps
  const ROAD_COL = ["#ffb35c", "#f0a65a", "#cfc7b4", "#bdb6a6", "#a9a498", "#c08c56", "#807d76"], ICON = { mission: "#ffb03a", target: "#ffd23f", spray: "#5fd08a", pawn: "#7db7ff", food: "#ff8f4a", wash: "#5fd4ec", booth: "#ff6fae", fight: "#e8563a", cop: "#ff4a4a", way: "#d58bff" };
  function buildMini() {
    const B = MAP.bounds, w = Math.ceil((B[2] - B[0]) * miniS), h = Math.ceil((B[3] - B[1]) * miniS); mini = document.createElement("canvas"); mini.width = w; mini.height = h; const m = mini.getContext("2d"), path = p => { m.moveTo((p[0] - B[0]) * miniS, (p[1] - B[1]) * miniS); for (let i = 2; i < p.length; i += 2) m.lineTo((p[i] - B[0]) * miniS, (p[i + 1] - B[1]) * miniS); };
    m.fillStyle = "#24271f"; m.fillRect(0, 0, w, h); m.fillStyle = "#2f3a26"; for (const a of MAP.areas) if (/park|pitch|wood|cem/.test(a.k)) { m.beginPath(); path(a.p); m.fill(); } m.fillStyle = "#1e4a5c"; for (const wt of MAP.water) { if (wt.k === "wet") continue; m.beginPath(); for (const r of wt.o) path(r); for (const r of wt.i) path(r); m.fill("evenodd"); }
    m.strokeStyle = "#1e4a5c"; m.lineCap = "round"; for (const r of MAP.rivers) { if (r.w < 10) continue; m.lineWidth = Math.max(1, r.w * miniS); m.beginPath(); path(r.p); m.stroke(); } m.fillStyle = "#44443f"; m.beginPath(); for (const b of MAP.buildings) path(b.p); m.fill();
    for (const [c, lw] of [[6, 0.9], [5, 1.4], [4, 1.6], [3, 1.9], [2, 2.3], [1, 2.8], [0, 3.2]]) { m.strokeStyle = ROAD_COL[c]; m.lineWidth = lw; m.beginPath(); for (const r of MAP.roads) if (r.c === c) path(r.p); m.stroke(); }
  }
  const letterOf = p => p.kind === "food" ? "t" : p.kind === "wash" ? "w" : p.kind === "booth" ? "f" : p.kind === "fight" ? "x" : p.n ? "o" : p.kind === "spray" ? "s" : "$";
  const icons = () => { const l = []; for (const p of GAME.places) if (SAVE.crime || p.n) l.push([p.x, p.y, ICON[p.kind], letterOf(p), 1]); for (const m of MISSIONS.open()) l.push([m.at.x, m.at.y, ICON.mission, m.letter, 0]); if (MISSIONS.target) l.push([MISSIONS.target.x, MISSIONS.target.y, ICON.target, "", 0]); else if (waypoint) l.push([waypoint.x, waypoint.y, ICON.way, "", 0]); for (const f of NET.friends) l.push([f.x, f.y, f.col, f.name[0], 0]); return l; };
  function dot(g, x, y, col, ch, r) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 2; g.strokeStyle = "rgba(0,0,0,.75)"; g.stroke(); if (ch) { g.fillStyle = "#15130f"; g.font = `800 ${r * 1.55}px "Barlow Condensed", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(ch, x, y + 0.5); } }
  // the compass. rot is how far the map is turned, and red points at real north. the letters stay right side up. all four only when there's room to read them
  function compass(g, x, y, r, rot, all) {
    g.save(); g.translate(x, y); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = "rgba(14,15,12,.84)"; g.fill(); g.lineWidth = r * 0.07; g.strokeStyle = "rgba(246,240,226,.55)"; g.stroke(); g.rotate(rot);
    const tip = r * (all ? 0.42 : 0.3), tail = r * (all ? 0.42 : 0.74), side = r * 0.2; for (const [e, c] of [[-tip, "#ff5a3c"], [tail, "#f6f0e2"]]) { g.beginPath(); g.moveTo(-side, 0); g.lineTo(0, e); g.lineTo(side, 0); g.closePath(); g.fillStyle = c; g.fill(); }
    g.textAlign = "center"; g.textBaseline = "middle"; "NESW".slice(0, all ? 4 : 1).split("").forEach((ch, i) => { const a = i * Math.PI / 2; g.save(); g.translate(Math.sin(a) * r * 0.68, -Math.cos(a) * r * 0.68); g.rotate(-rot); g.font = `800 ${r * (all ? 0.48 : 0.72)}px "Barlow Condensed", sans-serif`; g.fillStyle = i ? "#f6f0e2" : "#ff5a3c"; g.fillText(ch, 0, r * 0.04); g.restore(); }); g.restore();
  }
  // a landmark's name in its own sign colors
  const nameWide = (g, n, f) => { g.font = `800 ${f}px "Barlow Condensed", sans-serif`; return n === "HELL" ? TEX.hellWide(f * 0.62, f * 0.14) : TEX.nameWide(g, n, f); };
  function tag(g, l, x, y, f) { const w = nameWide(g, l.n, f) + f * 0.8, h = f * 1.3; g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(x - w / 2 - f * 0.14, y - h / 2 - f * 0.14, w + f * 0.28, h + f * 0.28); g.fillStyle = l.look[0]; g.fillRect(x - w / 2, y - h / 2, w, h); if (l.n === "HELL") return TEX.hell(g, x, y, f * 0.86, f * 0.62, f * 0.14, l.look[1]); g.fillStyle = l.look[1]; g.textAlign = "center"; g.textBaseline = "middle"; TEX.name(g, l.n, x, y + f * 0.05, f); }
  // everything with a dot on the big map, and where its name went. in screen pixels. tags.js does the thinking, this says what's what
  const HAVE = { spray: "the paint shop", pawn: "the pawn shop" }, WALLS = ["b-closemap", "b-zin", "b-zout", "mapgo", "spots", "maphelp"], slots = new Map(), wide = new Map(); let marks = [], names = [], walls = [], corner = [0, 0, 40];
  const sizeOf = l => { const small = innerHeight < 500, f = l.look ? (l.n === "HELL" ? 21 : 15) - (small ? 3 : 0) : small ? 13 : 15, k = l.n + f; if (!wide.has(k)) { const g = ctx; g.save(); g.font = `800 ${f}px "Barlow Condensed", sans-serif`; wide.set(k, l.look ? nameWide(g, l.n, f) + f * 1.1 : g.measureText(l.n).width + 5); g.restore(); } return [wide.get(k), f * (l.look ? 1.6 : 1.25), f]; };
  function layMap(quick) {
    const W = innerWidth, H = innerHeight, X = x => (x - view.x) * view.s + W / 2, Y = y => (y - view.y) * view.s + H / 2, add = (x, y, r, col, ch, q, more) => { const m = { x: X(x), y: Y(y), r, col, ch, q, ...more }; if (m.x > -40 && m.x < W + 40 && m.y > -40 && m.y < H + 40) marks.push(m); }; marks = [];
    const shops = GAME.places.filter(p => SAVE.crime || p.n), same = l => shops.find(p => p.n === l.n && Math.hypot(p.x - l.x, p.y - l.y) < 150);      // a landmark that's also a shop only gets the one marker
    for (const l of WORLD.landmarks) if (!same(l)) add(l.x, l.y, 5, l.look[1] === "#ffffff" ? l.look[0] : l.look[1], "", placeOf(l), { pin: true, name: l });
    const R = H < 500 ? 8 : 10;
    for (const p of shops) { if (p.kind === "booth" && MISSIONS.open().some(m => Math.hypot(m.at.x - p.x, m.at.y - p.y) * view.s < 27)) continue; const l = WORLD.landmarks.find(l => same(l) === p); add(p.x, p.y, R, ICON[p.kind], letterOf(p), { x: p.x, y: p.y, n: p.n || HAVE[p.kind], k: 7 }, l && { name: l }); }      // the booth's job starts across the street from it, so zoomed out you just get the job
    for (const m of MISSIONS.open()) add(m.at.x, m.at.y, R, ICON.mission, m.letter, { x: m.at.x, y: m.at.y, n: m.name, k: 7 }, { name: { n: m.name }, job: true });
    for (const q of SAVE.spots) add(q.x, q.y, R - 2, "#7fd4ff", "", q);
    const aim = MISSIONS.target || waypoint; if (aim) add(aim.x, aim.y, 10, MISSIONS.target ? ICON.target : ICON.way, "", null, { top: true }); for (const f of NET.friends) add(f.x, f.y, 10, f.col, f.name[0], null, { top: true }); add(car.x, car.y, 11, "", "", null, { top: true, me: true });
    TAGS.spread(marks); walls = []; for (const n of WALLS) { const b = id(n).getBoundingClientRect(); if (b.width) walls.push([b.left, b.top, b.width, b.height]); }
    const S = getComputedStyle(document.documentElement), [sl, sr, st, sb] = ["--sl", "--sr", "--st", "--sb"].map(n => parseFloat(S.getPropertyValue(n)) || 0); walls.push([0, 0, sl, H], [W - sr, 0, sr, H], [0, 0, W, st], [0, H - sb, W, sb]);      // the camera hole and the home bar
    { const b = walls[0], r = clamp(H * 0.055, 34, 46); corner = [b[0] + b[2] - r, b[1] + b[3] + 12 + r, r]; walls.push([corner[0] - r, corner[1] - r, 2 * r, 2 * r]); }      // the compass, under the close button, clear of the notch
    names = marks.filter(m => m.name).map(m => { const [w, h, f] = sizeOf(m.name); return { id: m.name.n + Math.round(m.q.x), at: m, w, h, f, l: m.name, first: m.job || m.name.n === "HELL" }; }); TAGS.lay(names, marks, walls, W, H, slots, quick);
  }
  function drawMarks(g, d) {
    const line = (a, b, c, e) => { g.beginPath(); g.moveTo(a * d, b * d); g.lineTo(c * d, e * d); g.stroke(); }; g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 1.5 * d;
    for (const m of marks) if (Math.hypot(m.x - m.ox, m.y - m.oy) > 5) { line(m.x, m.y, m.ox, m.oy); g.fillStyle = "#fff"; g.beginPath(); g.arc(m.ox * d, m.oy * d, 2 * d, 0, 7); g.fill(); } for (const l of names) if (l.box) line(...l.line);
    for (const m of marks) if (!m.me) dot(g, m.x * d, m.y * d, m.col, m.ch, m.r * d);
    for (const l of names) if (l.box) { const x = (l.box[0] + l.w / 2) * d, y = (l.box[1] + l.h / 2) * d; if (l.l.look) { tag(g, l.l, x, y, l.f * d); continue; } g.font = `800 ${l.f * d}px "Barlow Condensed", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.strokeStyle = "rgba(0,0,0,.8)"; g.lineWidth = 4 * d; g.strokeText(l.l.n, x, y); g.fillStyle = "#ffe2b0"; g.fillText(l.l.n, x, y); }
  }
  // what's under a finger. a name if it's right on one, or the closest marker. null means it's just a street
  function under(x, y, far = 22) {
    const l = names.find(l => l.box && TAGS.hit([x, y, 0, 0], l.box)); if (l) return l.at.q; let best = null, low = far; for (const m of marks) { if (!m.q) continue; const d = Math.hypot(m.x - x, m.y - y); if (d < low) { low = d; best = m.q; } } return best;
  }
  const placeOf = l => ({ x: l.gx, y: l.gy, n: l.n, k: l.k });
  function radar() {
    const w = mc.width, h = mc.height, d = w / mc.clientWidth || 1, rot = env.camMode >= 2 ? -camYaw : 0, sp = Math.hypot(car.vx, car.vy), span = lerp(150, 290, clamp(sp / 40, 0, 1)), k = h / span; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = "#22251d"; ctx.fillRect(0, 0, w, h); ctx.translate(w / 2, h * (rot ? 0.66 : 0.5)); ctx.rotate(rot); const R = Math.hypot(w, h) / k * 0.75, X = x => (x - car.x) * k, Y = y => (y - car.y) * k, path = p => { ctx.moveTo(X(p[0]), Y(p[1])); for (let i = 2; i < p.length; i += 2) ctx.lineTo(X(p[i]), Y(p[i + 1])); };
    const q = t => query(car.x - R, car.y - R, car.x + R, car.y + R, t); ctx.fillStyle = "#2f3a26"; for (const a of q("areas")) if (/park|pitch|wood|cem/.test(a.k)) { ctx.beginPath(); path(a.p); ctx.fill(); } ctx.fillStyle = "#1e4a5c"; for (const a of q("water")) { if (a.k === "wet") continue; ctx.beginPath(); for (const r of a.o) path(r); for (const r of a.i) path(r); ctx.fill("evenodd"); }
    ctx.lineCap = ctx.lineJoin = "round"; ctx.strokeStyle = "#1e4a5c"; for (const r of q("rivers")) if (r.w >= 10) { ctx.lineWidth = r.w * k; ctx.beginPath(); path(r.p); ctx.stroke(); } ctx.fillStyle = "#3b3b36"; ctx.beginPath(); for (const b of q("buildings")) path(b.p); ctx.fill();
    const rs = q("roads").filter(r => r.c <= 7).sort((a, b) => b.c - a.c); for (const r of rs) { ctx.strokeStyle = r.c === 7 ? "#55534d" : ROAD_COL[r.c]; ctx.lineWidth = Math.max(1.6 * d, r.w * k * (r.c === 7 ? 0.7 : 0.95)); ctx.beginPath(); path(r.p); ctx.stroke(); }
    for (const l of WORLD.landmarks) if (Math.hypot(l.x - car.x, l.y - car.y) < R) { const a = X(l.x), b = Y(l.y); ctx.save(); ctx.translate(a, b); ctx.rotate(-rot); tag(ctx, l, 0, 0, 11 * d); ctx.restore(); }
    if (route && route.length) { ctx.strokeStyle = MISSIONS.target ? ICON.target : ICON.way; ctx.lineWidth = 5 * d; ctx.beginPath(); ctx.moveTo(0, 0); route.forEach((p, i) => { if (i || route.length < 2) ctx.lineTo(X(p[0]), Y(p[1])); }); ctx.stroke(); }
    { const r = (touch.on ? 29 : 23) * d; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); compass(ctx, w - r - 6 * d, h - r - 6 * d, r, rot); ctx.restore(); }      // bigger on touch, the whole corner gets shrunk there. under the icons, so it never covers one
    const hw = w / 2 - 9 * d, top = h * (rot ? 0.66 : 0.5) - 9 * d, bot = h - h * (rot ? 0.66 : 0.5) - 9 * d; const put = (x, y, col, ch, r, only) => { let a = X(x), b = Y(y); const u = a * Math.cos(rot) - b * Math.sin(rot), v = a * Math.sin(rot) + b * Math.cos(rot), f = Math.max(Math.abs(u) / hw, v < 0 ? -v / top : v / bot, 1); if (f > 1 && only) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, w / 2 + u / f, h * (rot ? 0.66 : 0.5) + v / f); dot(ctx, 0, 0, col, ch, r * d); ctx.restore(); };
    for (const [x, y, c, ch, only] of icons()) put(x, y, c, ch, 7, only); const fl = Math.floor(performance.now() / 260) % 2; if (GAME.S.stars) for (const c of cars) if (c.cop && !c.dead) put(c.x, c.y, fl ? "#ff4a4a" : "#4a7dff", "", 4, 1); if (GAME.S.stars) for (const p of people) if (p.cop && !p.down) put(p.x, p.y, "#7da2ff", "", 2.6, 1);
    ctx.rotate(car.a); ctx.fillStyle = "#fff"; ctx.strokeStyle = "#000"; ctx.lineWidth = 2 * d; ctx.beginPath(); ctx.moveTo(0, -8 * d); ctx.lineTo(6 * d, 7 * d); ctx.lineTo(0, 4 * d); ctx.lineTo(-6 * d, 7 * d); ctx.closePath(); ctx.stroke(); ctx.fill();
    if (GAME.S.stars) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.lineWidth = 6 * d; ctx.strokeStyle = GAME.S.unseen > 1 ? "rgba(255,255,255,.35)" : fl ? "rgba(255,60,50,.8)" : "rgba(70,110,255,.8)"; ctx.strokeRect(0, 0, w, h); }
  }
  const view = { s: 1, x: 0, y: 0 };
  function openMap(o) { bigOpen = o; hide("bigmap", !o); if (o) { keys.up = keys.down = keys.left = keys.right = false;      // still holding the gas shouldn't slide the map
    const c = id("bigc"); c.width = innerWidth * Math.min(2, devicePixelRatio || 1); c.height = innerHeight * Math.min(2, devicePixelRatio || 1); view.s = Math.max(0.05, innerHeight / 5200); view.x = car.x; view.y = car.y; pick = waypoint; spots(); drawBig(); } }
  // jumping. tap a spot, or line it up under the cross with the sticks. saved spots live on this phone or computer and nowhere else
  let pick = null; const streetAt = (x, y) => { const n = nearestRoad(x, y, 60, true); return n ? roadName(MAP.names[n.s.r.n]) : "the middle of nowhere"; };
  function spots() {
    hide("mapgo", !pick); if (pick) text("mapwhere", pick.n || streetAt(pick.x, pick.y)); const box = id("spots"); box.textContent = ""; hide("spots", !SAVE.spots.length);
    SAVE.spots.forEach((q, i) => { const r = document.createElement("div"), go = document.createElement("button"), x = document.createElement("button"); go.textContent = q.n; go.onclick = () => MAIN.jump(q.x, q.y, q.k); x.textContent = "\u00d7"; x.setAttribute("aria-label", "forget " + q.n); x.className = "x"; x.onclick = () => { SAVE.spots.splice(i, 1); save(); spots(); drawBig(); }; r.append(go, x); box.append(r); });
  }
  function zoomMap(f, sx = innerWidth / 2, sy = innerHeight / 2) { const s = clamp(view.s * f, 0.035, 1.6), a = (sx - innerWidth / 2), b = (sy - innerHeight / 2); view.x += a / view.s - a / s; view.y += b / view.s - b / s; view.s = s; drawBig(true); }
  function setPick(q) { pick = q; waypoint = q; route = null; if (q) { routeT = 0; gps(1); } spots(); drawBig(); }
  function mapPad(dt) { const on = (a, b) => (a ? 1 : 0) - (b ? 1 : 0), px = pad.x + on(keys.right, keys.left), py = pad.y + on(keys.down, keys.up), pz = (Math.abs(pad.ry) > 0.3 ? -pad.ry : 0) + on(keys.Equal || keys.NumpadAdd, keys.Minus || keys.NumpadSubtract); if (!(px || py || pz)) return; view.x += px * dt * 620 / view.s; view.y += py * dt * 620 / view.s; view.x = clamp(view.x, MAP.bounds[0], MAP.bounds[2]); view.y = clamp(view.y, MAP.bounds[1], MAP.bounds[3]); if (pz) view.s = clamp(view.s * Math.exp(pz * 1.8 * dt), 0.035, 1.6); layMap(true); let q = null, low = 22; for (const m of marks) if (m.q) { const d = Math.hypot(m.x - innerWidth / 2, m.y - innerHeight / 2); if (d < low) { low = d; q = m.q; } } q = q || snapToRoad(view.x, view.y); pick = q; hide("mapgo", false); text("mapwhere", q.n || streetAt(q.x, q.y)); drawBig(true); }
  // street names on the big map, laid along the street. the busy streets go first and nothing prints over anything else
  let chains = null;
  function chain() {
    const by = new Map(); for (const r of MAP.roads) if (r.n !== undefined && r.c <= 6) { const n = streetName(MAP.names[r.n]); if (!by.has(n)) by.set(n, { n, c: 9, l: [] }); const q = by.get(n); q.c = Math.min(q.c, r.c); q.l.push(r.p); } chains = [];
    for (const q of by.values()) { const left = q.l.map(p => { const a = []; for (let i = 0; i < p.length; i += 2) a.push([p[i], p[i + 1]]); return a; }), eq = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 0.5; while (left.length) { let a = left.pop(), go = true; while (go) { go = false; for (let i = 0; i < left.length; i++) { let b = left[i]; if (eq(a[a.length - 1], b[b.length - 1]) || eq(a[0], b[0])) b = [...b].reverse(); if (eq(a[a.length - 1], b[0])) a = a.concat(b.slice(1)); else if (eq(b[b.length - 1], a[0])) a = b.concat(a.slice(1)); else continue; left.splice(i, 1); go = true; break; } } const d = [0]; for (let i = 1; i < a.length; i++) d.push(d[i - 1] + Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1])); chains.push({ n: q.n, c: q.c, p: a, d }); } }
    chains.sort((a, b) => a.c - b.c || b.d[b.d.length - 1] - a.d[a.d.length - 1]);
  }
  function streetTags(g, d, X, Y, k, W, H) {
    if (!chains) chain(); const near = 2 * d, put = [...names.filter(l => l.box).map(l => l.box), ...walls, ...marks.map(m => [m.x - m.r, m.y - m.r, 2 * m.r, 2 * m.r])].map(b => b.map(v => v * d)), lines = names.filter(l => l.box).map(l => l.line.map(v => v * d)), seen = new Map(); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    for (const c of chains) { const f = (c.c <= 1 ? 13 : c.c <= 4 ? 13.5 : 12) * d, T = c.d[c.d.length - 1]; if (c.c === 6 && k / d < 0.24) continue; g.font = `${c.c <= 4 ? 700 : 600} ${f}px "Barlow Condensed", sans-serif`; const w = g.measureText(c.n).width + 8 * d, span = w / k; if (T < span * 0.9) continue;
      const at = q => { q = clamp(q, 0, T); let i = 1; while (i < c.d.length - 1 && c.d[i] < q) i++; const t = (q - c.d[i - 1]) / (c.d[i] - c.d[i - 1] || 1); return [lerp(c.p[i - 1][0], c.p[i][0], t), lerp(c.p[i - 1][1], c.p[i][1], t)]; };
      for (let q = Math.min(T / 2, span * 0.6); q <= T; q += Math.max(40, span * 0.5)) { const a = at(q - span / 2), b = at(q + span / 2), m = at(q), x = X(m[0]), y = Y(m[1]); if (x < 0 || y < 0 || x > W || y > H) continue; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < span * 0.86) continue; if ((seen.get(c.n) || []).some(o => Math.hypot(o[0] - x, o[1] - y) < 430 * d)) continue; let an = Math.atan2(b[1] - a[1], b[0] - a[0]); if (an > Math.PI / 2) an -= Math.PI; else if (an <= -Math.PI / 2) an += Math.PI;
        const n = Math.max(1, Math.ceil(w / f)), pts = []; for (let i = 0; i < n; i++) { const e = ((i + 0.5) / n - 0.5) * w; pts.push([x + Math.cos(an) * e - f * 0.6, y + Math.sin(an) * e - f * 0.6, f * 1.2, f * 1.2]); } if (pts.some(p => p[0] < 0 || p[1] < 0 || p[0] + p[2] > W || p[1] + p[3] > H || put.some(o => TAGS.hit(p, o, near)) || lines.some(l => TAGS.cuts(l, p)))) continue; put.push(...pts); if (!seen.has(c.n)) seen.set(c.n, []); seen.get(c.n).push([x, y]);
        g.save(); g.translate(x, y); g.rotate(an); g.strokeStyle = "rgba(18,19,15,.92)"; g.lineWidth = 3.5 * d; g.strokeText(c.n, 0, 0); g.fillStyle = c.c <= 1 ? "#ffd9a8" : "#f3eee0"; g.fillText(c.n, 0, 0); g.restore(); } }
  }
  // quick is for while the map's moving. once it holds still the names get placed right
  let still = 0;
  function drawBig(quick) {
    clearTimeout(still); if (!bigOpen) return; if (quick) still = setTimeout(drawBig, 140); layMap(quick); const c = id("bigc"), g = c.getContext("2d"), d = c.width / innerWidth, B = MAP.bounds, k = view.s * d, X = x => (x - view.x) * k + c.width / 2, Y = y => (y - view.y) * k + c.height / 2; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#1b1d17"; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = "high"; g.drawImage(mini, X(B[0]), Y(B[1]), (B[2] - B[0]) * k, (B[3] - B[1]) * k);
    if (route && route.length) { g.strokeStyle = MISSIONS.target ? ICON.target : ICON.way; g.lineWidth = 5 * d; g.lineJoin = "round"; g.beginPath(); g.moveTo(X(car.x), Y(car.y)); for (const p of route) g.lineTo(X(p[0]), Y(p[1])); g.stroke(); } streetTags(g, d, X, Y, k, c.width, c.height); drawMarks(g, d); if (pick && pick !== waypoint) { g.strokeStyle = "#fff"; g.lineWidth = 3 * d; g.beginPath(); g.arc(X(pick.x), Y(pick.y), 13 * d, 0, 7); g.moveTo(X(pick.x), Y(pick.y) - 20 * d); g.lineTo(X(pick.x), Y(pick.y) + 20 * d); g.moveTo(X(pick.x) - 20 * d, Y(pick.y)); g.lineTo(X(pick.x) + 20 * d, Y(pick.y)); g.stroke(); } g.save(); g.translate(X(car.x), Y(car.y)); g.rotate(car.a); g.fillStyle = "#fff"; g.strokeStyle = "#000"; g.lineWidth = 3 * d; g.beginPath(); g.moveTo(0, -12 * d); g.lineTo(8 * d, 9 * d); g.lineTo(0, 5 * d); g.lineTo(-8 * d, 9 * d); g.closePath(); g.stroke(); g.fill(); g.restore();
    compass(g, corner[0] * d, corner[1] * d, corner[2] * d, 0, true);
  }

  // ---------------------------------------------------------------- per frame
  let slow = 0, radarT = 0;
  // standing in a shop. every item is a real button, so a thumb, a mouse, the number keys and a controller all work
  let at = 0, sold = "";
  function counter() {
    const s = GAME.S.dead || GAME.S.busted ? null : GAME.shop, how = pad.on ? "pad" : touch.on ? "touch" : "keys", k = s ? [s.name, how, pad.on ? at : "", SAVE.cash].join() : ""; if (k === sold) return; if (!s) at = 0; sold = k; hide("shop", !s); if (!s) return;
    const box = id("shop"), h = document.createElement("div"); h.textContent = s.name + (pad.on ? ". d-pad picks, a buys" : ""); box.replaceChildren(h, ...s.wares.map(([n, c], i) => { const b = document.createElement("button"); b.textContent = `${how === "keys" ? i + 1 + "  " : ""}${n} $${c}`; b.className = (pad.on && i === at ? "on " : "") + (c > SAVE.cash ? "no" : ""); b.onclick = () => GAME.buy(i); return b; }));
  }
  // a controller button while you're in one. true if the shop used it
  function shopPad(c) { const s = GAME.shop, d = { PadLeft: -1, PadUp: -2, PadRight: 1, PadDown: 2 }[c]; if (!s) return false; if (c === "PadA") GAME.buy(at); else if (d) { at = (at + d + s.wares.length) % s.wares.length; SFX.tick(); } else return false; counter(); return true; }
  // on a phone a long objective covers the road, so it goes away once you've had time to read it. it's back when you stop, or in the pause menu. short ones stay
  function objFade(dt) { const t = id("obj").textContent; if (!t || !touch.on || bigT > 0) return; objT = Math.hypot(car.vx, car.vy) < 1 ? Math.max(0, objT - dt * 8) : objT + dt; hide("obj", t.length > 45 && objT > 10); }
  // on a phone the radio is one line at a time, like subtitles, so it doesn't cover the road. each bit is [words, how far into the call it's done, 0 to 1]
  let bits = [], bitT = 0, bitS = 0;
  function oneLine(t, who) {
    const e = id("scan"), c = getComputedStyle(e), wide = n => { ctx.save(); ctx.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; const w = ctx.measureText(n).width; ctx.restore(); return w; };
    const room = Math.max(120, (id("low").clientWidth || 300) - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) - parseFloat(c.borderLeftWidth) - wide(who + "  ") - 10), out = [];
    const pack = (l, max) => { const o = []; for (const w of l) { const n = o.length && o[o.length - 1] + " " + w; if (n && wide(n) <= max) o[o.length - 1] = n; else o.push(w); } return o; };
    // as few lines as it takes, cut about even, so there's never one word left by itself
    const even = l => { let best = pack(l, room); for (let m = room - 8; m > 60 && best.length > 1; m -= 8) { const o = pack(l, m); if (o.length > best.length) break; best = o; } return best; };
    for (const q of t.match(/[.?!]*[^.?!]+[.?!]*\s*/g) || [t]) out.push(...even(q.trim().split(/\s+/)));
    const all = even(out), sum = all.reduce((n, q) => n + q.length + 4, 0); let n = 0; return all.map(q => [q, (n += q.length + 4) / sum]);
  }
  function radio(dt) { if (bits.length < 2 || !bitS) return; bitT += dt; if (bitT > bitS * bits[0][1]) { bits.shift(); text("said", bits[0][0]); } }
  function update(dt) {
    objFade(dt); radio(dt);
    const S = GAME.S; if (toastT > 0 && (toastT -= dt) <= 0) id("toast").classList.remove("on"); if (bigT > 0 && (bigT -= dt) <= 0) { id("big").classList.remove("on"); document.body.classList.remove("cine"); }
    if ((radarT -= dt) <= 0) { radarT = 1 / 30; radar(); } gps(dt); if (bigOpen) return; const inCar = car !== player; hide("speedo", !inCar); if (inCar) text("mph", String(Math.round(Math.hypot(car.vx, car.vy) * MPS2MPH)));
    if (cashShown !== SAVE.cash) { const d = SAVE.cash - cashShown; cashShown += Math.abs(d) < 3 ? d : Math.round(d * Math.min(1, dt * 7)) || Math.sign(d); text("cash", "$" + cashShown.toLocaleString("en-US")); }
    if ((slow -= dt) > 0) return; slow = 0.1; id("hp").style.width = clamp(player.hp, 0, 100) + "%"; id("ap").style.width = S.armor + "%"; id("carhp").style.width = inCar ? clamp(car.hp / car.spec.hp * 100, 0, 100) + "%" : "0"; id("vitals").classList.toggle("low", player.hp < 30);
    text("gun", touch.on && !pad.on && (inCar || Object.keys(S.guns).length < 2) ? "" : S.gun === "fist" ? touch.on && !pad.on ? "fists" : "" : `${GUNS[S.gun].name}  ${S.guns[S.gun]}`); const ev = S.stars && S.unseen > 1; id("stars").classList.toggle("evade", !!ev); const h = Math.floor(env.hour), m = Math.floor((env.hour % 1) * 60); text("clock", `${(h + 11) % 12 + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`);
    const n = nearestRoad(car.x, car.y, 25, true); text("street", n ? roadName(MAP.names[n.s.r.n]) : "off the grid"); counter(); let hint = GAME.hint || ""; if (GAME.shop) hint = ""; else if (!hint && !inCar && !S.enter && !S.dead) { const v = GAME.nearestCar(); if (S.mount) hint = ""; else if (!v) hint = CREW.hint; else hint = `${touch.on ? "" : pad.on ? "y  " : "e  "}${v.driver ? "take" : "get in"} the ${v.spec.name.replace(/^the /, "")}`; } if (!hint && inCar && Math.hypot(car.vx, car.vy) < 1 && car.burn) hint = touch.on && !pad.on ? "get out" : pad.on ? "y  get out" : "e  get out"; text("hint", hint); hide("hint", !hint); const redo = MISSIONS.again(); hide("again", !redo); if (redo) text("again", `${touch.on && !pad.on ? "" : pad.on ? "d-pad up  " : "t  "}${MISSIONS.saved ? "pick it back up" : "try again"}: ${redo.name}`);
  }
  const api = {
    update, findRoute, buildMini, get mapOpen() { return bigOpen; }, openMap, mapPad, shopPad, mapGo: () => { if (pick) MAIN.jump(pick.x, pick.y, pick.k); }, get waypoint() { return waypoint; }, get route() { return route; }, get routeColor() { return MISSIONS.target ? ICON.target : ICON.way; }, setPick, get onMap() { return { view, marks, names, walls }; }, zoomMap, lay: layMap,
    init() { mc = id("radar"); const d = Math.min(2, devicePixelRatio || 1); mc.width = 236 * d; mc.height = 168 * d; ctx = mc.getContext("2d"); buildMini(); document.fonts.addEventListener("loadingdone", () => wide.clear()); text("cash", "$" + SAVE.cash.toLocaleString("en-US")); api.stars(0);
      const c = id("bigc"), on = new Map(); let drag = null, pinch = 0;      // one finger drags, two zoom
      const down = e => { on.set(e.pointerId, [e.clientX, e.clientY]); c.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, m: on.size > 1 ? 99 : 0 }; if (on.size === 2) pinch = gap(); }, gap = () => { const [a, b] = [...on.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
      const move = e => { if (!on.has(e.pointerId)) return; on.set(e.pointerId, [e.clientX, e.clientY]); if (on.size === 2) { const [a, b] = [...on.values()], n = gap(); zoomMap(n / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = n; return; } const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m = Math.max(drag.m, Math.hypot(dx, dy)); if (drag.m < 8) return; hide("maphelp", true); view.x = drag.vx - dx / view.s; view.y = drag.vy - dy / view.s; drawBig(true); };
      const up = e => { if (!on.delete(e.pointerId)) return; if (on.size) { const [q] = [...on.values()]; drag = { x: q[0], y: q[1], vx: view.x, vy: view.y, m: 99 }; return; } if (e.type === "pointerup" && drag.m < 8) { const x = view.x + (e.clientX - innerWidth / 2) / view.s, y = view.y + (e.clientY - innerHeight / 2) / view.s, hit = under(e.clientX, e.clientY), q = hit || snapToRoad(x, y); if (e.shiftKey) MAIN.jump(q.x, q.y, q.k); else if (waypoint && Math.hypot(waypoint.x - x, waypoint.y - y) * view.s < 14 && (!hit || Math.hypot(waypoint.x - q.x, waypoint.y - q.y) < 15)) setPick(null); else setPick({ x: q.x, y: q.y, n: q.r ? undefined : q.n, k: q.k }); } drag = null; };
      c.addEventListener("pointerdown", down); c.addEventListener("pointermove", move); c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up); c.addEventListener("wheel", e => zoomMap(e.deltaY > 0 ? 0.87 : 1.15, e.clientX, e.clientY), { passive: true });
      id("b-jump").onclick = () => pick && MAIN.jump(pick.x, pick.y, pick.k); id("b-zin").onclick = () => zoomMap(1.5); id("b-zout").onclick = () => zoomMap(1 / 1.5);
      id("b-save").onclick = () => { if (!pick) return; const n = pick.n || streetAt(pick.x, pick.y); if (!SAVE.spots.some(q => Math.hypot(q.x - pick.x, q.y - pick.y) < 15)) { SAVE.spots.push({ n, x: Math.round(pick.x), y: Math.round(pick.y), k: pick.k }); if (SAVE.spots.length > 6) SAVE.spots.shift(); save(); } spots(); drawBig(); }; },
    toast(t, s = 2.6) { text("toast", t); id("toast").classList.add("on"); toastT = s; },
    big(t, col = "#ffb03a", sub = "", s = 3.4) { text("bigt", t); text("bigs", sub); id("bigt").style.color = col; id("big").classList.add("on"); document.body.classList.add("cine"); bigT = s; },
    stars(n) { id("stars").innerHTML = [0, 1, 2, 3, 4].map(i => `<svg viewBox="0 0 24 24" class="${i < n ? "on" : ""}"><path d="M12 1.8l3.1 6.7 7.3.8-5.4 5 1.5 7.2L12 17.9l-6.5 3.6L7 14.3l-5.4-5 7.3-.8z"/></svg>`).join(""); },
    cash(n) { if (!n) return; const e = id("cashd"); e.textContent = (n > 0 ? "+$" : "-$") + Math.abs(n).toLocaleString("en-US"); e.className = n > 0 ? "up go" : "dn go"; clearTimeout(e._h); e._h = setTimeout(() => { e.className = ""; }, 1500); },
    carName(n) { text("carname", n); const e = id("carname"); e.classList.remove("in"); void e.offsetWidth; e.classList.add("in"); }, station(n) { text("station", n); const e = id("station"); e.classList.remove("in"); void e.offsetWidth; e.classList.add("in"); },
    objective(t) { if (id("obj").textContent !== (t || "")) objT = 0; text("obj", t || ""); hide("obj", !t); }, meter(label, v, bad) { hide("meter", v === null); if (v === null) return; text("ml", label); const b = id("mb"); b.style.width = clamp(v, 0, 100) + "%"; b.style.background = bad ? (v > 70 ? "#ff5a3c" : v > 40 ? "#ffb03a" : "#8fd672") : (v < 30 ? "#ff5a3c" : v < 60 ? "#ffb03a" : "#8fd672"); }, timer(t) { hide("timer", t === null); if (t !== null) { const s = Math.max(0, Math.ceil(t)); text("timer", `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`); id("timer").classList.toggle("low", s <= 10); } },
    scan(who, t, s = 0) { const e = id("scan"); bits = []; hide("scan", !who); if (!who) return; e.classList.toggle("other", who !== "monica"); e.children[0].textContent = who; if (touch.on) { bits = oneLine(t, who); bitS = s; bitT = 0; } text("said", bits.length ? bits[0][0] : t); },
    scanTime(s) { bitS = s; bitT = 0; },      // how long the recording really is, once it's loaded
    fade() { const e = id("fade"); e.classList.add("on"); setTimeout(() => e.classList.remove("on"), 380); }, clearWay() { waypoint = null; route = null; }, dirty() { route = null; routeT = 0; },
  };
  return api;
})();
