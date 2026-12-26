// the big green signs over loop 409 and over i-10 where it meets it, so you know where you are without the map. they're worked out from the map when the game starts: it walks
// the loop both ways, finds the ramps that get off of it and the towns it runs into, and hangs a sign ahead of each one. all of the loop is up at bridge height, so that is where they stand.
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
  const UPTO = [[-1950, 2270, ["loop 409", "slumbertown"], "b"], [-1100, 2400, ["69 & loop 409", "port anger"], "c"]];
  const SAYS = { slumbertown: "keep it down", avoider: "now on both sides of i-10", ernge: "nothing rhymes with it", "grudge city": "we remember", "port anger": "what are you looking at", gropes: "come see the nut", "port nachos": "extra cheese", noperland: "nope" };
  const GREEN = [0.004, 0.17, 0.065], STEEL = [0.36, 0.37, 0.38], ALL = "abcdefghijklmnopqrstuvwxyz0123456789HEL.,'&-½¼↗";
  let list = [], scene = null, mat = null, glyph = null;

  // one little picture with every letter in it, white on black. the green's a color on the sign and not in the picture, so it only takes one number a dot
  function letters() {
    const w = 512, h = 256, cell = 64, c = document.createElement("canvas"), g = c.getContext("2d"); c.width = w; c.height = h; g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = "#fff"; g.font = '800 54px "Barlow Condensed", "Arial Narrow", sans-serif'; g.textBaseline = "alphabetic";
    let x = 12, y = 0; glyph = {};
    for (const k of ALL) {
      const l = k === "↗" ? 38 : g.measureText(k).width; if (x + l + 8 > w) { x = 6; y += cell; }
      if (k === "↗") { g.lineWidth = 9; g.beginPath(); g.moveTo(x + 4, y + 47); g.lineTo(x + 30, y + 19); g.moveTo(x + 9, y + 15); g.lineTo(x + 34, y + 15); g.lineTo(x + 34, y + 40); g.stroke(); } else g.fillText(k, x, y + 48);
      glyph[k] = { u: (x - 2) / w, U: (x + l + 2) / w, v: 1 - (y + cell - 2) / h, V: 1 - (y + 2) / h, l: l / 54 }; x += l + 8;
    }
    glyph[" "] = { l: 0.22 }; const t = new THREE.CanvasTexture(c); t.format = THREE.RedFormat; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.onUpdate = () => { t.onUpdate = null; c.width = c.height = 0; }; return t;
  }
  const wide = (s, size) => [...s].reduce((a, k) => a + (glyph[k] ? glyph[k].l : 0) * size, 0);

  // lines are [words, how tall, "l" or "r" or nothing for the middle]
  function build(s) {
    const pos = [], nor = [], uv = [], col = [], ind = [], c = Math.cos(s.a), n = Math.sin(s.a), at = (x, y, z) => [s.x - n * x - c * z, s.z + y, s.y + c * x - n * z];      // x is to the right of the way you're headed, z is back toward you
    const quad = (p, N, k, q) => { const i = pos.length / 3; for (const v of p) pos.push(...at(...v)); const d = [-n * N[0] - c * N[2], N[1], c * N[0] - n * N[2]]; for (let j = 0; j < 4; j++) { nor.push(...d); col.push(...k); } uv.push(...(q ? [q.u, q.v, q.U, q.v, q.U, q.V, q.u, q.V] : [0.002, 0.99, 0.002, 0.99, 0.002, 0.99, 0.002, 0.99])); ind.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const face = (x0, x1, y0, y1, z, k, q) => quad([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, 1], k, q);
    const box = (x0, x1, y0, y1, z0, z1, k) => { face(x0, x1, y0, y1, z1, k); quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], k); quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], k); quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], k); quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], k); quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], k); };
    const H = s.lines.reduce((a, l) => a + l[1] * 1.11, 0.9), white = [0.86, 0.88, 0.86], half = Math.min(W / 2, Math.max(8.2, ...s.lines.map(l => l.w / 2 + 0.7))), MID = Math.max(0, Math.min(OVER, half - ROAD / 2 + 0.4));
    for (const e of [-1, 1]) box(e * (ROAD / 2 + 0.75) - 0.3, e * (ROAD / 2 + 0.75) + 0.3, -1.2, UP + H * 0.8, -0.95, -0.35, STEEL); for (const y of [0.18, 0.72]) box(Math.min(MID - half, -ROAD / 2) - 0.75, Math.max(MID + half - 0.4, ROAD / 2 + 0.75), UP + H * y - 0.2, UP + H * y + 0.2, -0.8, -0.35, STEEL);
    box(MID - half, MID + half, UP, UP + H, -0.3, 0, STEEL); face(MID - half, MID + half, UP, UP + H, 0.03, white); face(MID - half + 0.22, MID + half - 0.22, UP + 0.22, UP + H - 0.22, 0.08, GREEN);
    let y = UP + H - 0.45, was = 0; for (const l of s.lines) { const [t, z, side] = l; y -= was * 0.26 + z * 0.85; was = z; let x = MID + (side === "l" ? -half + 0.6 : side === "r" ? half - 0.6 - l.w : -l.w / 2); for (const k of t) { const q = glyph[k]; if (!q) continue; if (q.V) face(x - 0.037 * z, x + (q.l + 0.037) * z, y - 0.26 * z, y + 0.85 * z, 0.14, GREEN, q); x += q.l * z; } if (l[3]) { let r = MID + half - 0.6 - wide(l[3], z); for (const k of l[3]) { const q = glyph[k]; if (!q) continue; if (q.V) face(r - 0.037 * z, r + (q.l + 0.037) * z, y - 0.26 * z, y + 0.85 * z, 0.14, GREEN, q); r += q.l * z; } } }
    const g = new THREE.BufferGeometry(); for (const [k, a] of [["position", pos], ["normal", nor], ["color", col]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ind); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.visible = false; m.receiveShadow = true; scene.add(m); return m;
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
    const out = [], zones = TOWNS.all.map(w => [w.t.name, w.near.box]).filter(([n]) => SAYS[n]);
    for (const R of rings()) {
      const { p, L } = R, wrap = s => (s % L + L) % L, spot = s => { s = wrap(s); let i = 0, j = p.length - 1; while (i < j) { const m = i + j + 1 >> 1; if (p[m][2] <= s) i = m; else j = m - 1; } const a = p[i], b = p[(i + 1) % p.length], t = (s - a[2]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1); return { x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t), a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
      const key = new Map(p.map(q => [q[0] + "," + q[1], q[2]])), exits = [], places = [], mine = [];
      for (const r of MAP.roads) { if (r.c !== 5 && r.c !== 0 || MAP.names[r.n] === "Loop 409") continue; const s = key.get(r.p[0] + "," + r.p[1]); if (s === undefined) continue; const [x, y] = r.p.slice(-2), e = EXITS.map(e => [Math.hypot(e[0] - x, e[1] - y), e]).sort((a, b) => a[0] - b[0])[0]; if (e[0] < 400) exits.push({ s, to: e[1][2], id: e[1][3] }); }
      for (const [n, b] of zones) { const has = q => q[0] > b[0] && q[0] < b[2] && q[1] > b[1] && q[1] < b[3]; for (let i = 0; i < p.length; i++) if (has(p[i]) && !has(p[(i || p.length) - 1])) places.push({ n, s: p[i][2] }); }
      for (const e of exits) if (e.to.includes("felon")) places.push({ n: "boomont", s: e.s, quiet: true });
      const hid = s => [0, 30, 60, 90].some(d => { const q = spot(s - d); return groundAt(q.x, q.y, 40).z > DECK + 2.5; });      // another bridge goes over right there, or right before it
      const put = (s, lines, room = 170, any) => { s = wrap(s); if (!any && hid(s) || mine.some(q => { const d = Math.abs(q.s - s); return Math.min(d, L - d) < room; })) return false; const q = { s, ...spot(s), lines }; q.z = DECK; mine.push(q); return true; };
      for (const e of exits) { const l = [line("exit 409" + e.id + " ↗", 3.2, "r"), ...e.to.map(t => line(t, e.to.length > 2 ? 3.7 : 5.2))]; put(e.s - 25, l, 60) || put(e.s - 70, l, 60) || put(e.s - 25, l, 0, true); }
      const last = new Map(); for (const q of places.sort((a, b) => a.s - b.s)) { if (q.quiet) continue; const was = last.get(q.n); last.set(q.n, q.s); if (was !== undefined && q.s - was < 700) { q.quiet = q.again = true; continue; } for (const d of [30, 90, 150, 210, 270, 330]) if (put(q.s + d, [line("welcome to", 2.6), line(q.n, 6), line(SAYS[q.n], 2.4)], 130)) break; }
      for (const e of exits) for (const [d, t] of [[402, "¼ mile"], [805, "½ mile"]]) for (const o of [0, 50, -50, 100]) if (put(e.s - d - o, [...e.to.map(t => line(t, e.to.length > 2 ? 3.7 : 5.2)), line("exit 409" + e.id, 3.2, "l", t)])) break;
      const ahead = places.filter(q => !q.again); for (let s = 0; s < L; s += 300) { const l = []; for (const q of ahead.map(q => [wrap(q.s - s), q.n]).sort((a, b) => a[0] - b[0])) if (q[0] > 250 && !l.some(v => v[1] === q[1]) && l.length < 3) l.push(q); if (!mine.some(q => { const d = wrap(q.s - s); return Math.min(d, L - d) < 520; })) put(s, l.map(([d, n]) => line(n, 3.9, "l", (d / MILE).toFixed(1))), 520); }
      out.push(...mine);
    }
    out.push(...freeway());
    return out;
  }
  // how high its own road is right there. i-10 climbs over the train tracks
  const top = q => { let d = 9, z = groundAt(q.x, q.y, 3).z; for (const s of query(q.x, q.y, q.x, q.y, "segs")) { if (s.r !== q.r) continue; const t = segT(q.x, q.y, s.ax, s.ay, s.bx, s.by), e = Math.hypot(lerp(s.ax, s.bx, t) - q.x, lerp(s.ay, s.by, t) - q.y); if (e < d) { d = e; z = lerp(s.az, s.bz, t); } } return z; };
  // i-10 on the way in to the stack. from every ramp that goes up to the loop, back down the road it leaves
  function freeway() {
    const out = [], into = new Map(), on = new Map(); for (const r of MAP.roads) if (r.c === 0 && !r.b && MAP.names[r.n] !== "Loop 409") { into.set(r.p.slice(-2).join(), r); for (let i = 2; i < r.p.length; i += 2) on.set(r.p[i] + "," + r.p[i + 1], [r, i]); }
    const back = (r, i, d) => { for (;;) { if (i < 2) { r = into.get(r.p[0] + "," + r.p[1]); if (!r) return null; i = r.p.length - 2; } const x = r.p[i], y = r.p[i + 1], dx = x - r.p[i - 2], dy = y - r.p[i - 1], L = Math.hypot(dx, dy); if (L >= d) return { x: x - dx / L * d, y: y - dy / L * d, a: Math.atan2(dy, dx), r }; d -= L; i -= 2; } };
    for (const r of MAP.roads) {
      if (r.x !== "stack" || !r.b) continue; const at = on.get(r.p[0] + "," + r.p[1]); if (!at) continue; const [x, y] = r.p.slice(-2), e = UPTO.slice().sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0], to = e[2].map(t => line(t, 5.2));
      for (const [d, l] of [[25, [line("exit 409" + e[3] + " ↗", 3.2, "r"), ...to]], [402, [...to, line("exit 409" + e[3], 3.2, "l", "¼ mile")]], [805, [...to, line("exit 409" + e[3], 3.2, "l", "½ mile")]]]) for (const o of [0, 60, 120]) { const q = back(...at, d + o); if (!q || out.some(s => Math.hypot(s.x - q.x, s.y - q.y) < 70 && Math.cos(s.a - q.a) > 0)) continue; out.push({ ...q, z: top(q), lines: l }); break; }
    }
    return out;
  }
  function init(sc) {
    scene = sc; const t = letters(); mat = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.6 }), { fade: 1, gantry: 1 }); const was = mat.onBeforeCompile;
    mat.onBeforeCompile = s => { was(s); s.fragmentShader = s.fragmentShader.replace("#include <alphatest_fragment>", "diffuseColor.rgb = mix(vColor, vec3(.9), smoothstep(.3, .7, texture2D(map, vMapUv).r));\n#include <alphatest_fragment>").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * mix(.1, .55, uNight);"); };      // there's lights on them, so you can read it at night
    list = plan();
  }
  function draw(x, y) { if (!scene) return; for (const s of list) { const on = Math.abs(s.x - x) < SEE && Math.abs(s.y - y) < SEE; if (on && !s.m) s.m = build(s); if (s.m) s.m.visible = on; } }
  return { init, draw, top, get list() { return list; } };
})();
