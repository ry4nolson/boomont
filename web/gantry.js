// the big green signs over loop 409 and over i-10 where it meets it, so you know where you are without the map. they're worked out from the map when the game starts: it walks
// the loop both ways, finds the ramps that get off of it and the towns it runs into, and hangs a sign ahead of each one. all of the loop is up at bridge height, so that is where they stand.
// an exit with a lane of its own (aux in map.json) gets its sign right over that lane with a yellow strip on the bottom, and a little one where the ramp splits off. next() is the
// one coming up on your side, for the green box under the little map. every ramp up to the loop has a sign too.
// EXITS says what every ramp's called, SAYS says what each town has to say for itself. add a town or a ramp there and it gets signs.
"use strict";
const GANTRY = (() => {
  const MILE = 1609, SEE = 900, ROAD = 15.6, W = 26, UP = 6.2, OVER = 5;      // how far off they show up, how wide the road is, how wide a sign can get, how high the bottom of the green is, and how far it hangs out over the right side. they're about twice the size of a real one, so you can read them on a phone
  // the ramp that comes down closest to here, what's off of it (up to three), and its letter. every exit's 409
  const EXITS = [
    [-3333, 350, ["boomont", "felon"], "a"], [-1720, 2800, ["i-10 west"], "b"], [-1290, 1830, ["69 & i-10", "boomont"], "c"], [-2768, -3132, ["slumbertown", "hilsbilee"], "d"], [-2100, -3173, ["slumbertown", "hilsbilee"], "d"], [1471, -939, ["avoider", "ernge"], "e"],
    [2512, 328, ["ernge", "avoider"], "f"], [2448, 1089, ["grudge city"], "g"], [2435, 1912, ["grudge city"], "g"], [1822, 3043, ["port anger", "gropes", "port nachos"], "h"], [-656, 2653, ["port nachos", "gropes", "port anger"], "j"],
  ];
  // the same for the ramps that go up to the loop from i-10, by where they get on it
  const UPTO = [[-1950, 2270, ["loop 409", "downleaux"], "b"], [-1100, 2400, ["69 & loop 409", "port anger"], "c"]];
  // exits off i-10 with a lane of their own (x is "hook" in map.json), by where they come down. tools/hook.py draws the first one, tools/badmonth.py and tools/fraud.py the rest
  const HOOKS = [[-1514, 1403, ["washyursister"], "k"], [-2095.8, 2952.6, ["fraud park"], "n"], [-2060.8, 3037.6, ["downleaux", "fraud park"], "n"], [-2855.5, 3226.5, ["badmonth"], "m"], [-2796.9, 3306.7, ["badmonth"], "m"]];
  const SAYS = { slumbertown: "keep it down", avoider: "now on both sides of i-10", ernge: "nothing rhymes with it", "grudge city": "we remember", "port anger": "what are you looking at", gropes: "come see the nut", "port nachos": "extra cheese", noperland: "nope" };
  const GREEN = [0.004, 0.17, 0.065], YELLOW = [0.85, 0.5, 0.02], STEEL = [0.36, 0.37, 0.38], ALL = "abcdefghijklmnopqrstuvwxyz0123456789HEL.,'&-½¼↗↓";
  let list = [], loop = [], scene = null, mat = null, glyph = null;

  // one little picture with every letter in it, white on black. the green's a color on the sign and not in the picture, so it only takes one number a dot
  function letters() {
    const w = 512, h = 256, cell = 64, c = document.createElement("canvas"), g = c.getContext("2d"); c.width = w; c.height = h; g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = "#fff"; g.font = '800 54px "Barlow Condensed", "Arial Narrow", sans-serif'; g.textBaseline = "alphabetic";
    let x = 12, y = 0; glyph = {};
    for (const k of ALL) {
      const l = k === "↗" || k === "↓" ? 38 : g.measureText(k).width; if (x + l + 8 > w) { x = 6; y += cell; }
      if (k === "↗") { g.lineWidth = 9; g.beginPath(); g.moveTo(x + 4, y + 47); g.lineTo(x + 30, y + 19); g.moveTo(x + 9, y + 15); g.lineTo(x + 34, y + 15); g.lineTo(x + 34, y + 40); g.stroke(); } else if (k === "↓") { g.lineWidth = 9; g.beginPath(); g.moveTo(x + 19, y + 12); g.lineTo(x + 19, y + 44); g.moveTo(x + 5, y + 29); g.lineTo(x + 19, y + 44); g.lineTo(x + 33, y + 29); g.stroke(); } else g.fillText(k, x, y + 48);
      glyph[k] = { u: (x - 2) / w, U: (x + l + 2) / w, v: 1 - (y + cell - 2) / h, V: 1 - (y + 2) / h, l: l / 54 }; x += l + 8;
    }
    glyph[" "] = { l: 0.22 }; const t = new THREE.CanvasTexture(c); t.format = THREE.RedFormat; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.onUpdate = () => { t.onUpdate = null; c.width = c.height = 0; }; return t;
  }
  const wide = (s, size) => [...s].reduce((a, k) => a + (glyph[k] ? glyph[k].l : 0) * size, 0);

  // lines are [words, how tall, "l" or "r" or nothing for the middle]
  function build(one) {
    const pos = [], nor = [], uv = [], col = [], ind = []; for (const s of [one, one.gore]) if (s) board(s, pos, nor, uv, col, ind);
    const g = new THREE.BufferGeometry(); for (const [k, a] of [["position", pos], ["normal", nor], ["color", col]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ind); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.visible = false; m.receiveShadow = true; scene.add(m); return m;
  }
  function board(s, pos, nor, uv, col, ind) {
    const c = Math.cos(s.a), n = Math.sin(s.a), at = (x, y, z) => [s.x - n * x - c * z, s.z + y, s.y + c * x - n * z];      // x is to the right of the way you're headed, z is back toward you
    const quad = (p, N, k, q) => { const i = pos.length / 3; for (const v of p) pos.push(...at(...v)); const d = [-n * N[0] - c * N[2], N[1], c * N[0] - n * N[2]]; for (let j = 0; j < 4; j++) { nor.push(...d); col.push(...k); } uv.push(...(q ? [q.u, q.v, q.U, q.v, q.U, q.V, q.u, q.V] : [0.002, 0.99, 0.002, 0.99, 0.002, 0.99, 0.002, 0.99])); ind.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const face = (x0, x1, y0, y1, z, k, q) => quad([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, 1], k, q);
    const box = (x0, x1, y0, y1, z0, z1, k) => { face(x0, x1, y0, y1, z1, k); quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], k); quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], k); quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], k); quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], k); quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], k); };
    const H = s.lines.reduce((a, l) => a + l[1] * 1.11, 0.9) + (s.strip ? 0.25 : 0), white = [0.86, 0.88, 0.86], R = s.right || ROAD / 2 + 0.75, L = s.left || ROAD / 2 + 0.75, up = s.up || UP, half = Math.min(W / 2, Math.max(s.gore === 0 ? 3 : 8.2, ...s.lines.map(l => l.w / 2 + 0.7))), MID = s.mid !== undefined ? s.mid : Math.max(0, Math.min(OVER, half - ROAD / 2 + 0.4));
    if (s.gore === 0) box(-0.25, 0.25, -1.2, up + H * 0.8, -0.85, -0.35, STEEL);      // the little one stands on one leg, between the walls
    else { for (const x of [-L, R]) box(x - 0.3, x + 0.3, -1.2, up + H * 0.8, -0.95, -0.35, STEEL); for (const y of [0.18, 0.72]) box(Math.min(MID - half, 0.75 - L) - 0.75, Math.max(MID + half - 0.4, R), up + H * y - 0.2, up + H * y + 0.2, -0.8, -0.35, STEEL); }
    box(MID - half, MID + half, up, up + H, -0.3, 0, STEEL); face(MID - half, MID + half, up, up + H, 0.03, white); face(MID - half + 0.22, MID + half - 0.22, up + 0.22, up + H - 0.22, 0.08, s.gore === 0 ? YELLOW : GREEN);
    if (s.strip) { const l = s.lines[s.lines.length - 1]; face(MID - half + 0.22, MID + half - 0.22, up + 0.22, up + l[1] * 1.11 + 0.45, 0.1, YELLOW); }
    let y = up + H - 0.45, was = 0; for (const l of s.lines) { const [t, z, side] = l, ink = s.gore === 0 || s.strip && l === s.lines[s.lines.length - 1] ? YELLOW : GREEN; if (ink === YELLOW && s.strip) y -= 0.25; y -= was * 0.26 + z * 0.85; was = z; let x = MID + (side === "l" ? -half + 0.6 : side === "r" ? half - 0.6 - l.w : -l.w / 2); for (const k of t) { const q = glyph[k]; if (!q) continue; if (q.V) face(x - 0.037 * z, x + (q.l + 0.037) * z, y - 0.26 * z, y + 0.85 * z, 0.14, ink, q); x += q.l * z; } if (l[3]) { let r = MID + half - 0.6 - wide(l[3], z); for (const k of l[3]) { const q = glyph[k]; if (!q) continue; if (q.V) face(r - 0.037 * z, r + (q.l + 0.037) * z, y - 0.26 * z, y + 0.85 * z, 0.14, ink, q); r += q.l * z; } } }
  }
  // as big as it can be and still fit
  const line = (t, size, side, right) => { const room = W - 1.4 - (right ? 0.8 : 0), all = wide(t, 1) + (right ? wide(right, 1) : 0), z = Math.min(size, room / all), l = [t, z, side, right]; l.w = right ? all * z + 0.8 : all * z; return l; };

  // the loop's two circles, one for each way around. every corner knows how far along it is
  function rings() {
    const L = MAP.roads.filter(r => r.c === 0 && MAP.names[r.n] === "Loop 409"), from = new Map(L.map(r => [r.p[0] + "," + r.p[1], r])), used = new Set(), out = [];
    for (const r0 of L) { if (used.has(r0)) continue; const p = []; let r = r0, s = 0; while (r && !used.has(r)) { used.add(r); for (let i = 0; i + 3 < r.p.length; i += 2) { p.push([r.p[i], r.p[i + 1], s]); s += Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1]); } r = from.get(r.p.slice(-2).join()); } if (r === r0) out.push({ p, L: s }); }      // one that doesn't close isn't a loop
    return out;
  }
  function plan() {
    const out = [], ups = []; loop = []; const zones = TOWNS.all.map(w => [w.t.name, w.near.box]).filter(([n]) => SAYS[n]);
    for (const R of rings()) {
      const { p, L } = R, wrap = s => (s % L + L) % L, spot = s => { s = wrap(s); let i = 0, j = p.length - 1; while (i < j) { const m = i + j + 1 >> 1; if (p[m][2] <= s) i = m; else j = m - 1; } const a = p[i], b = p[(i + 1) % p.length], t = (s - a[2]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1); return { x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t), a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
      const key = new Map(p.map(q => [q[0] + "," + q[1], q[2]])), exits = [], places = [], mine = [];
      for (const r of MAP.roads) { if (r.c !== 5 && r.c !== 0 || MAP.names[r.n] === "Loop 409") continue; const s = key.get(r.p[0] + "," + r.p[1]); if (s === undefined) continue; const [x, y] = r.p.slice(-2), e = EXITS.map(e => [Math.hypot(e[0] - x, e[1] - y), e]).sort((a, b) => a[0] - b[0])[0]; if (e[0] < 400) exits.push({ s, r, x: r.p[0], y: r.p[1], to: e[1][2], id: e[1][3], split: s + (r.aux ? r.aux[1] : 35) }); }
      loop.push({ L, key, exits }); for (const r of MAP.roads) if (r.c === 5 && r.x === "loop" && key.has(r.p.slice(-2).join())) ups.push([r, key.get(r.p.slice(-2).join())]);
      for (const [n, b] of zones) { const has = q => q[0] > b[0] && q[0] < b[2] && q[1] > b[1] && q[1] < b[3]; for (let i = 0; i < p.length; i++) if (has(p[i]) && !has(p[(i || p.length) - 1])) places.push({ n, s: p[i][2] }); }
      for (const e of exits) if (e.to.includes("felon")) places.push({ n: "boomont", s: e.s, quiet: true });
      const hid = s => [0, 30, 60, 90].some(d => { const q = spot(s - d); return groundAt(q.x, q.y, 40).z > DECK + 2.5; });      // another bridge goes over right there, or right before it
      const put = (s, lines, room = 170, any) => { s = wrap(s); if (!any && (hid(s) || exits.some(e => { const d = wrap(e.split + 70 - s); return e.r.aux && d < 170; })) || mine.some(q => { const d = Math.abs(q.s - s); return Math.min(d, L - d) < room; })) return false; const q = { s, ...spot(s), lines }; q.z = DECK; q.right = clear(q); mine.push(q); return q; };
      for (const e of exits) { const lane = e.r.aux && [line("exit 409" + e.id + " ↗", 3.2, "r"), ...e.to.map(t => line(t, e.to.length > 2 ? 3.4 : 4.6)), line("this lane ↓", 2.6)], q = lane && (put(e.s + 72, lane, 60) || put(e.s + 72, lane, 0, true)); e.gore = gore(e); if (q) { q.strip = 1; q.mid = 8; q.gore = e.gore; continue; } const l = [line("exit 409" + e.id + " ↗", 3.2, "r"), ...e.to.map(t => line(t, e.to.length > 2 ? 3.7 : 5.2))]; put(e.s - 25, l, 60) || put(e.s - 70, l, 60) || put(e.s - 25, l, 0, true); }
      const last = new Map(); for (const q of places.sort((a, b) => a.s - b.s)) { if (q.quiet) continue; const was = last.get(q.n); last.set(q.n, q.s); if (was !== undefined && q.s - was < 700) { q.quiet = q.again = true; continue; } for (const d of [30, 90, 150, 210, 270, 330]) if (put(q.s + d, [line("welcome to", 2.6), line(q.n, 6), line(SAYS[q.n], 2.4)], 130)) break; }
      for (const e of exits) for (const [d, t] of [[402, "¼ mile"], [805, "½ mile"]]) for (const o of [0, 50, -50, 100]) if (put(e.s - d - o, [...e.to.map(t => line(t, e.to.length > 2 ? 3.7 : 5.2)), line("exit 409" + e.id, 3.2, "l", t)])) break;
      const ahead = places.filter(q => !q.again); for (let s = 0; s < L; s += 300) { const l = []; for (const q of ahead.map(q => [wrap(q.s - s), q.n]).sort((a, b) => a[0] - b[0])) if (q[0] > 250 && !l.some(v => v[1] === q[1]) && l.length < 3) l.push(q); if (!mine.some(q => { const d = wrap(q.s - s); return Math.min(d, L - d) < 520; })) put(s, l.map(([d, n]) => line(n, 3.9, "l", (d / MILE).toFixed(1))), 520); }
      out.push(...mine);
      // the ramps up to it. they say which way you're about to go
      for (const [r, s] of ups.splice(0)) { const to = ahead.map(q => [wrap(q.s - s), q.n]).filter(q => q[0] > 250).sort((a, b) => a[0] - b[0])[0], q = along(r, 24); if (!q) continue; const half = r.w / 2 + 0.75, small = [line("loop 409 ↗", 2, "", ""), ...(to ? [line("to " + to[1], 1.5)] : [])]; out.push({ ...q, z: top(q), lines: small, right: half, left: half, mid: 0, up: 5.4, see: 320 }); }
    }
    hooks10(out); out.push(...freeway(out));
    return out;
  }
  // so many meters down a road
  function along(r, d) { for (let i = 0; i + 3 < r.p.length; i += 2) { const [x, y, X, Y] = r.p.slice(i, i + 4), l = Math.hypot(X - x, Y - y); if (d <= l) return { x: lerp(x, X, d / l), y: lerp(y, Y, d / l), a: Math.atan2(Y - y, X - x), r }; d -= l; } return null; }
  // the closest spot on the right for a leg that isn't in somebody's lane
  function clear(q, low = DECK - 2) { for (let d = ROAD / 2 + 0.75; d < 20; d += 0.5) { const x = q.x - Math.sin(q.a) * d, y = q.y + Math.cos(q.a) * d; if (!query(x, y, x, y, "segs").some(s => s.r.c <= 5 && MAP.names[s.r.n] !== "Loop 409" && Math.max(s.az, s.bz) > low && segDist2(x, y, s.ax, s.ay, s.bx, s.by) < (s.r.w / 2 + 0.6) ** 2)) return d; } return ROAD / 2 + 0.75; }
  // where the ramp's walls and the loop's walls are far enough apart to stand a sign between them
  function gore(e) {
    const r = e.r; for (let d = r.aux ? r.aux[1] : 35; d < 400; d += 5) { const q = along(r, d); if (!q) return null; const n = nearLoop(q.x, q.y, 40); if (!n) return null; const gap = n.d - r.w / 2 - 7.5; if (gap < 2) continue;
      const x = q.x - n.x, y = q.y - n.y, k = (7.5 + gap / 2) / n.d; return { x: n.x + x * k, y: n.y + y * k, a: n.a, z: n.s.r.up ? DECK : top({ x: n.x, y: n.y, r: n.s.r }), up: 4.4, mid: 0, gore: 0, lines: [line("exit", 1.9), line("409" + e.id + " ↗", 2.6)] }; } return null;
  }
  // the closest bit of the loop, or of i-10 by one of HOOKS. z is how high you are, so the street underneath doesn't count
  function nearLoop(x, y, R, z, a) { let b = null; for (const s of query(x - R, y - R, x + R, y + R, "segs")) { if (!s.r.hooked && (!s.r.up || MAP.names[s.r.n] !== "Loop 409") || z !== undefined && Math.abs(s.az - z) > 2.5) continue; const h = Math.atan2(s.by - s.ay, s.bx - s.ax); if (a !== undefined && Math.cos(h - a) < 0) continue; const t = segT(x, y, s.ax, s.ay, s.bx, s.by), X = lerp(s.ax, s.bx, t), Y = lerp(s.ay, s.by, t), d = Math.hypot(X - x, Y - y); if (d < R && (!b || d < b.d)) b = { d, x: X, y: Y, a: h, s, t }; } return b; }
  // the next exit on your side of the loop: { id, to, d } and d is meters till its lane starts. less than nothing means you're beside it right now. null if you're not on the loop. a is which way you're headed, atan2 style
  function next(x, y, z, a) {
    const n = nearLoop(x, y, 15, z, a); if (!n || n.d > 9 && query(x, y, x, y, "segs").some(({ r, i, ax, ay, bx, by }) => { if (!r.aux || r.aux[0] > 60 || segDist2(x, y, ax, ay, bx, by) > 16) return false; let d = Math.hypot(x - ax, y - ay); for (let j = 0; j < i; j++) d += Math.hypot(r.p[2 * j + 2] - r.p[2 * j], r.p[2 * j + 3] - r.p[2 * j + 1]); return d > r.aux[1] + 15; })) return null; const k = n.s.ax + "," + n.s.ay, R = loop.find(R => R.key.has(k)); if (!R) return null; const s = R.key.get(k) + n.t * Math.hypot(n.s.bx - n.s.ax, n.s.by - n.s.ay); let b = null, low = 1e9;
    for (const e of R.exits) { const d = ((e.split - s) % R.L + R.L) % R.L; if (d < low) { low = d; b = e; } } return b && low < R.L / 2 && { e: b, id: b.id, to: b.to, d: low - (b.split - b.s), left: low };
  }
  // what the exit that gets off at this corner's called
  const called = (x, y) => { for (const R of loop) for (const e of R.exits) if (e.x === x && e.y === y) return "exit 409" + e.id; return ""; };
  // how high its own road is right there. i-10 climbs over the train tracks
  const top = q => { let d = 9, z = groundAt(q.x, q.y, 3).z; for (const s of query(q.x, q.y, q.x, q.y, "segs")) { if (s.r !== q.r) continue; const t = segT(q.x, q.y, s.ax, s.ay, s.bx, s.by), e = Math.hypot(lerp(s.ax, s.bx, t) - q.x, lerp(s.ay, s.by, t) - q.y); if (e < d) { d = e; z = lerp(s.az, s.bz, t); } } return z; };
  // i-10 on the way in to the stack. from every ramp that goes up to the loop, back down the road it leaves
  // there are signs up there already (HOOKS). it hangs its own around those
  function freeway(up) {
    const out = [], into = new Map(), on = new Map(); for (const r of MAP.roads) if (r.c === 0 && !r.b && MAP.names[r.n] !== "Loop 409") { into.set(r.p.slice(-2).join(), r); for (let i = 2; i < r.p.length; i += 2) on.set(r.p[i] + "," + r.p[i + 1], [r, i]); }
    const back = (r, i, d) => { for (;;) { if (i < 2) { r = into.get(r.p[0] + "," + r.p[1]); if (!r) return null; i = r.p.length - 2; } const x = r.p[i], y = r.p[i + 1], dx = x - r.p[i - 2], dy = y - r.p[i - 1], L = Math.hypot(dx, dy); if (L >= d) return { x: x - dx / L * d, y: y - dy / L * d, a: Math.atan2(dy, dx), r }; d -= L; i -= 2; } };
    for (const r of MAP.roads) {
      if (r.x !== "stack" || !r.b) continue; const at = on.get(r.p[0] + "," + r.p[1]); if (!at) continue; const [x, y] = r.p.slice(-2), e = UPTO.slice().sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0], to = e[2].map(t => line(t, 5.2));
      for (const [d, l] of [[25, [line("exit 409" + e[3] + " ↗", 3.2, "r"), ...to]], [402, [...to, line("exit 409" + e[3], 3.2, "l", "¼ mile")]], [805, [...to, line("exit 409" + e[3], 3.2, "l", "½ mile")]]]) for (const o of d > 100 ? [0, 60, -60, 120] : [0, 60, 120]) { const q = back(...at, d + o); if (!q || [...up, ...out].some(s => Math.hypot(s.x - q.x, s.y - q.y) < 70 && Math.cos(s.a - q.a) > 0)) continue; out.push({ ...q, z: top(q), right: clear(q, 0.5), lines: l }); break; }
    }
    return out;
  }
  // the exits in HOOKS. they go in with the loop's, so next() and called() know them too. a loop goes around and i-10 doesn't, so its L is just huge
  function hooks10(out) {
    const roads = MAP.roads.filter(r => r.c === 0 && r.o && !r.b && MAP.names[r.n] !== "Loop 409");
    for (const r of MAP.roads) {
      if (r.x !== "hook") continue; const has = q => { for (let i = 0; i < q.p.length; i += 2) if (q.p[i] === r.p[0] && q.p[i + 1] === r.p[1]) return i; return -1; }, own = roads.find(q => has(q) >= 0); if (!own) continue;
      const [x, y] = r.p.slice(-2), to = HOOKS.slice().sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0], p = [], at = has(own); let s = 0;
      for (let i = at; i < own.p.length && s < 400; i += 2) { p.push([own.p[i], own.p[i + 1], s, own]); s += Math.hypot(own.p[i + 2] - own.p[i], own.p[i + 3] - own.p[i + 1]); }
      s = 0; for (let q = own, i = at; q && s > -1000;) { if (i < 2) { q = roads.find(o => o.p.slice(-2).join() === q.p[0] + "," + q.p[1]); i = q ? q.p.length - 2 : 0; continue; } s -= Math.hypot(q.p[i] - q.p[i - 2], q.p[i + 1] - q.p[i - 1]); i -= 2; p.unshift([q.p[i], q.p[i + 1], s, q]); }
      for (const q of p) q[3].hooked = 1; const e = { s: 0, r, x: r.p[0], y: r.p[1], to: to[2], id: to[3], split: r.aux[1] }; loop.push({ L: 1e7, key: new Map(p.map(q => [q[0] + "," + q[1], q[2]])), exits: [e] }); e.gore = gore(e);
      const put = (s, lines) => { const i = p.findIndex((q, i) => i + 1 < p.length && p[i + 1][2] > s), a = p[i], b = p[i + 1]; if (!a || s < a[2]) return null; const t = (s - a[2]) / (b[2] - a[2]), q = { x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t), a: Math.atan2(b[1] - a[1], b[0] - a[0]), r: a[3], lines }; if (out.some(o => Math.hypot(o.x - q.x, o.y - q.y) < 70 && Math.cos(o.a - q.a) > 0)) return null; q.z = top(q); q.right = clear(q, 0.5); out.push(q); return q; };
      const name = e.to.map(t => line(t, 4.6)), q = put(66, [line("exit 409" + e.id + " ↗", 3.2, "r"), ...name, line("this lane ↓", 2.6)]); if (q) { q.strip = 1; q.mid = 8; q.gore = e.gore; }
      for (const d of [402, 342, 462]) if (put(-d, [...name, line("exit 409" + e.id, 3.2, "l", "¼ mile")])) break;
    }
  }
  function init(sc) {
    scene = sc; const t = letters(); mat = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { fade: 1, gantry: 1 }); const was = mat.onBeforeCompile;
    mat.onBeforeCompile = s => { was(s); s.fragmentShader = s.fragmentShader.replace("#include <alphatest_fragment>", "diffuseColor.rgb = mix(vColor, vColor.r > .6 && vColor.b < .1 ? vec3(.01) : vec3(.9), smoothstep(.3, .7, texture2D(map, vMapUv).r));\n#include <alphatest_fragment>").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * mix(.1, .55, uNight);"); };      // there's lights on them, so you can read it at night
    list = plan();
  }
  function draw(x, y) { if (!scene) return; for (const s of list) { const e = s.see || SEE, on = Math.abs(s.x - x) < e && Math.abs(s.y - y) < e; if (on && !s.m) s.m = build(s); if (s.m) s.m.visible = on; } }
  return { init, draw, top, next, called, get list() { return list; } };
})();
