// where college goes down under mlk. the road itself is on the map (tools/dip.py) and core.js bends it down.
// this is everything around it: the hole in the ground, the walls, the columns, and the water, because it always fills up.
// env.pool is how deep it is at the bottom, in meters. it creeps up by itself when it really rains, and a mission can set env.poolTo to whatever it wants
"use strict";
const DIP = (() => {
  const WALL = 9.35, THICK = 0.45, RISE = 0.85, RAIN = 0.55;      // how far out from the middle of the road the walls are, how thick, how far they stick up out of the grass, and how deep plain old rain gets it
  let A = null;      // [middle x, middle y, which way college goes x and y, half the flat part, one ramp, how deep], off the road
  const half = () => A[4] + A[5], at = (u, n) => [A[0] + A[2] * u - A[3] * n, A[1] + A[3] * u + A[2] * n];
  const rel = (x, y) => [(x - A[0]) * A[2] + (y - A[1]) * A[3], (y - A[1]) * A[2] - (x - A[0]) * A[3]], low = (x, y) => dipZ(A, x, y), lowU = u => dipZ(A, ...at(u, 0));
  function build(map) {
    const r = map.roads.find(r => r.dip); A = r ? r.dip : null; if (!A) return;
    const q = (h, w) => [[-h, -w], [h, -w], [h, w], [-h, w]].flatMap(p => at(...p)); map.areas.push({ k: "clear", own: 1, p: q(half() + 8, WALL + 3) });
  }
  const here = c => A && c.i === Math.floor(A[0] / 250) && c.j === Math.floor(A[1] / 250);

  // ---------------------------------------------------------------- the ground
  // it's one big flat sheet cut in squares. the squares around the dip come out and one piece with a hole in it goes back in. (cx, cy) is where the sheet sits
  function hole(g, cx, cy) {
    if (!A) return; const P = g.attributes.position, ix = g.index.array, h = half(), xs = [...new Set(Array.from({ length: P.count }, (_, i) => P.getX(i)))].sort((a, b) => a - b), ys = [...new Set(Array.from({ length: P.count }, (_, i) => P.getZ(i)))].sort((a, b) => a - b);
    const q = [[-h, -WALL], [h, -WALL], [h, WALL], [-h, WALL]].map(p => { const [x, y] = at(...p); return [x - cx, y - cy]; }), span = (l, k) => [l.filter(v => v < Math.min(...q.map(p => p[k])) - 1).pop(), l.find(v => v > Math.max(...q.map(p => p[k])) + 1)], [x0, x1] = span(xs, 0), [y0, y1] = span(ys, 1);
    const keep = []; for (let i = 0; i < ix.length; i += 3) { const mx = (P.getX(ix[i]) + P.getX(ix[i + 1]) + P.getX(ix[i + 2])) / 3, my = (P.getZ(ix[i]) + P.getZ(ix[i + 1]) + P.getZ(ix[i + 2])) / 3; if (mx < x0 || mx > x1 || my < y0 || my > y1) keep.push(ix[i], ix[i + 1], ix[i + 2]); }
    // it keeps every corner the squares next to it have, or you'd get pinholes along the edge
    const X = xs.filter(v => v >= x0 && v <= x1), Y = ys.filter(v => v >= y0 && v <= y1), rim = [...X.slice(0, -1).map(x => [x, y0]), ...Y.slice(0, -1).map(y => [x1, y]), ...X.slice(1).reverse().map(x => [x, y1]), ...Y.slice(1).reverse().map(y => [x0, y])];
    const V = l => l.map(p => new THREE.Vector2(...p)), tris = THREE.ShapeUtils.triangulateShape(V(rim), [V(q)]), all = [...rim, ...q], n0 = P.count, grow = (name, k, f) => { const old = g.attributes[name].array, a = new Float32Array(old.length + all.length * k); a.set(old); all.forEach((p, i) => a.set(f(p), old.length + i * k)); g.setAttribute(name, new THREE.BufferAttribute(a, k)); };
    grow("position", 3, p => [p[0], 0, p[1]]); grow("normal", 3, () => [0, 1, 0]); grow("uv", 2, p => [(p[0] + cx) / 14, -(p[1] + cy) / 14]);
    for (const [a, b, c] of tris) { const [p, r, s] = [all[a], all[b], all[c]], up = (r[1] - p[1]) * (s[0] - p[0]) - (r[0] - p[0]) * (s[1] - p[1]) > 0; keep.push(n0 + a, n0 + (up ? b : c), n0 + (up ? c : b)); }
    g.setIndex(keep);
  }

  // ---------------------------------------------------------------- walls, columns, signs
  // one 320 by 256 picture: how deep it is, the warning, and the sign on the bridge
  const W = 320, H = 256;
  function sheet() {
    return TEX.canvas(W, H, g => {
      const T = (t, x, y, f, col, w) => { const Q = k => `800 ${k}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.font = Q(f); const l = g.measureText(t).width; if (l > w) g.font = Q(f * w / l); g.fillStyle = col; g.fillText(t, x, y); }; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillStyle = "#e8e6dc"; g.fillRect(0, 0, W, H); for (let i = 0; i < 8; i++) { const y = H - 16 - i * 32; g.fillStyle = "#16181a"; g.fillRect(0, y + 14, 22, 4); g.fillRect(0, y - 2, 12, 3); T(["", "nope", "no", "nuh uh", "stop", "bye", "hat", "boat"][i] || "ft", 78, y, 24, "#16181a", 60); if (i) T(String(i), 34, y, 32, "#c0261c", 26); }
      g.save(); g.translate(144, 0); g.scale(0.956, 0.956); g.translate(-128, 0); g.fillStyle = "#f4b81c"; g.fillRect(128, 0, 184, 184); g.strokeStyle = "#16181a"; g.lineWidth = 5; g.strokeRect(137, 9, 166, 166); g.save(); g.translate(220, 92); g.rotate(-Math.PI / 4); T("it floods", 0, -34, 40, "#16181a", 128); T("every", 0, 4, 40, "#16181a", 128); T("time", 0, 42, 40, "#16181a", 128); g.restore(); g.restore();
      g.translate(-192, 176); g.fillStyle = "#1c5a3a"; g.fillRect(320, 0, 192, 80); g.strokeStyle = "#e8e6dc"; g.lineWidth = 3; g.strokeRect(325, 5, 182, 70); T("clearance 14 ft 6 in", 416, 28, 26, "#f2f0e6", 170); T("depth varies", 416, 56, 24, "#f2f0e6", 170);
    });
  }
  const GAUGE = [0, 0, 112, 256], WARN = [144, 0, 176, 176], CLEAR = [128, 176, 192, 80], UP = [0, 1, 0];
  function raise(c, { bucket, box, solid, tw }) {
    if (!here(c)) return; const b = bucket("concrete"), S = half(), k3 = i => (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1, [ux, uy] = [A[2], A[3]], N = [-uy, ux], V = (u, n, y, s, t) => { const [x, z] = at(u, n); return [x, y, z, s / 3, t / 3]; }, STEP = 3.5, n0 = Math.ceil(S / STEP);
    const lip = u => RISE * (1 - hill(clamp((S + 1.5 - Math.abs(u)) / 5, 0, 1)));      // the wall comes up out of the grass at each end instead of just starting
    for (let i = -n0; i < n0; i++) { const u0 = i * STEP, u1 = u0 + STEP, um = (u0 + u1) / 2, z0 = lowU(u0), z1 = lowU(u1), t0 = lip(u0), t1 = lip(u1), v = 0.9 + k3(i) * 0.12;
      for (const k of [-1, 1]) {
        const C = [0.8 * v, 0.79 * v, 0.76 * v], wet = [0.5 * v, 0.48 * v, 0.42 * v], n = [-N[0] * k, 0, -N[1] * k], w = WALL * k, o = (WALL + THICK) * k, line = Math.max(z0, -1.55), line1 = Math.max(z1, -1.55);
        // two pieces. below the line's where the water's been
        b.quad(V(u0, w, t0, u0, t0), V(u1, w, t1, u1, t1), V(u1, w, line1, u1, line1), V(u0, w, line, u0, line), n, C);
        if (Math.min(z0, z1) < -1.55) b.quad(V(u0, w, line, u0, line), V(u1, w, line1, u1, line1), V(u1, w, z1 - 0.1, u1, z1), V(u0, w, z0 - 0.1, u0, z0), n, wet);
        b.quad(V(u0, w, t0, u0, 0), V(u1, w, t1, u1, 0), V(u1, o, t1, u1, THICK), V(u0, o, t0, u0, THICK), UP, [1.02, 1.01, 0.97]); b.quad(V(u0, o, t0, u0, t0), V(u1, o, t1, u1, t1), V(u1, o, -0.1, u1, 0), V(u0, o, -0.1, u0, 0), n.map(q => -q), C);
        b.quad(V(u1 - 0.05, w - 0.012 * k, t1, u1, t1), V(u1, w - 0.012 * k, t1, u1, t1), V(u1, w - 0.012 * k, z1 - 0.1, u1, 0), V(u1 - 0.05, w - 0.012 * k, z1 - 0.1, u1, 0), n, [0.22, 0.21, 0.2]);
        // the strip between the pavement and the wall, with a curb on it
        const e = 8.42 * k, h = 0.15 * (1 - hill(clamp((S - Math.abs(um)) / 6, 0, 1))) + 0.06, g = [0.88 * v, 0.87 * v, 0.82 * v]; b.quad(V(u0, e, z0 + h, u0, 0), V(u0 + STEP, e, lowU(u0 + STEP) + h, u1, 0), V(u0 + STEP, w, lowU(u0 + STEP) + h, u1, 1), V(u0, w, z0 + h, u0, 1), UP, g); b.quad(V(u0, e, z0 + h, u0, 0), V(u0 + STEP, e, lowU(u0 + STEP) + h, u1, 0), V(u0 + STEP, e, lowU(u0 + STEP) - 0.1, u1, 0.2), V(u0, e, z0 - 0.1, u0, 0.2), n, g.map(q => q * 0.7));
      } }
    for (const k of [-1, 1]) { const [x, y] = at(0, (WALL + THICK / 2) * k); solid(x, y, S - 2, THICK / 2 + 0.05, Math.atan2(uy, ux), -A[6], RISE); }
    under(b, V, solid);
    const s = bucket("dip"), pic = (u, n, y, w, h, a, R) => { const [x, z] = at(u, n), cs = Math.cos(a), sn = Math.sin(a), f = [sn, 0, -cs], p = (i, j) => [x + cs * w / 2 * i, y + h * j, z + sn * w / 2 * i, (R[0] + R[2] * (1 - i) / 2) / W, 1 - (R[1] + R[3] * (1 - j)) / H]; s.quad(p(-1, 0), p(1, 0), p(1, 1), p(-1, 1), f, [1, 1, 1]); };
    const along = Math.atan2(ux, -uy);      // facing down the road toward the light on the east side
    for (const k of [-1, 1]) {
      const back = k > 0 ? along + Math.PI : along; pic(-14.6 * k, (WALL - 0.12) * k, -A[6] + 0.1, 0.72, 2.44, back, GAUGE);      // eight feet of it, on a board at the bottom of the hill
      const [x, y] = at(-14.55 * k, (WALL - 0.12) * k); box(x, -A[6], y, 0.78, 2.6, 0.05, along, "metal" in tw ? "metal" : "concrete", [0.6, 0.6, 0.6]);
      { const u = -(S + 4) * k, n = (WALL + 1.2) * k, [px, py] = at(u, n), y0 = 2.1, r = 0.86; box(px, 0, py, 0.08, 3.8, 0.08, along, "concrete", [0.55, 0.56, 0.57]); const cs = Math.cos(back), sn = Math.sin(back), f = [sn, 0, -cs], d = 0.07, p = (i, j, U, Q) => [px + cs * r * i + sn * d, y0 + r + r * j, py + sn * r * i - cs * d, (WARN[0] + WARN[2] * (1 - U)) / W, 1 - (WARN[1] + WARN[3] * Q) / H]; s.quad(p(-1, 0, 0, 0), p(0, 1, 1, 0), p(1, 0, 1, 1), p(0, -1, 0, 1), f, [1, 1, 1]); }
      { const n = 4.2 * k, e = [-1.7, 1.7].map(q => OVER(n + q)); pic(k > 0 ? Math.min(e[0][0], e[1][0]) - 0.07 : Math.max(e[0][1], e[1][1]) + 0.07, n, 4.42, 3.4, 1.42, back, CLEAR); }
    }
  }
  // where mlk crosses, n meters off to the side of college: [how far along its near edge is, its far edge, how high]
  function OVER(n) { let a = 1e9, b = -1e9, z = 9; for (const r of MAP.roads) if (r.c === 2 && r.z) for (let i = 0; i + 3 < r.p.length; i += 2) { const [u0, n0] = rel(r.p[i], r.p[i + 1]), [u1, n1] = rel(r.p[i + 2], r.p[i + 3]); if ((n0 - n) * (n1 - n) > 0 || n0 === n1 || Math.abs(u0) > 40) continue; const t = (n - n0) / (n1 - n0), h = lerp(r.z[i / 2], r.z[i / 2 + 1], t); if (h < 3) continue; const u = lerp(u0, u1, t), w = r.w / 2 + walkW(r); a = Math.min(a, u - w); b = Math.max(b, u + w); z = Math.min(z, h); } return a > b ? [-14, 14, 5.2] : [a, b, z]; }
  // what mlk sits on: a row of round columns on each side with a beam across the top, and behind them the dirt slopes up to it with concrete poured over it. that's the end of the bridge.
  // past there it's a wall of dirt: north till it's low enough that world.js does its own walls, south till the train goes under (FILL)
  const FILL = { [-1]: 41, 1: 45 };
  function under(b, V, solid) {
    const mid = n => (OVER(n)[0] + OVER(n)[1]) / 2, TOP = 4.08;
    for (const k of [-1, 1]) {
      const m = mid(11 * k), C = [1.04, 1.03, 0.99], HW = (OVER(20 * k)[1] - OVER(20 * k)[0]) / 2 - 0.02, wide = HW - 0.8; for (let i = -2; i <= 2; i++) { const [x, z] = at(m + i * (wide - 1) / 2, 11 * k), R = 0.48, K = 12; for (let j = 0; j < K; j++) { const a = j / K * TAU, e = (j + 1) / K * TAU, p = (t, y) => [x + Math.cos(t) * R, y, z + Math.sin(t) * R, t * R / 3, y / 3]; b.quad(p(a, -0.05), p(e, -0.05), p(e, TOP - 0.7), p(a, TOP - 0.7), [Math.cos((a + e) / 2), 0, Math.sin((a + e) / 2)], C, [a, e, e, a].map(t => [Math.cos(t), 0, Math.sin(t)])); } solid(x, z, 0.42, 0.42, 0, 0, TOP); }
      const slab = (n0, n1, u0, u1, y0, y1, col) => { const q = (u, n, y) => V(u, n * k, y, u, n + y); for (const [e, u] of [[-1, u0], [1, u1]]) b.quad(q(u, n0, y0), q(u, n1, y0), q(u, n1, y1), q(u, n0, y1), [A[2] * e, 0, A[3] * e], col); for (const [e, n] of [[-1, n0], [1, n1]]) b.quad(q(u0, n, y0), q(u1, n, y0), q(u1, n, y1), q(u0, n, y1), [-A[3] * e * k, 0, A[2] * e * k], col); b.quad(q(u0, n0, y0), q(u1, n0, y0), q(u1, n1, y0), q(u0, n1, y0), [0, -1, 0], col); };
      slab(10.45, 11.55, m - wide, m + wide, TOP - 0.75, TOP + 0.02, C);
      const a = 13, d = 20.5, ma = mid(a * k), md = mid(d * k), D = [0.52, 0.5, 0.46], q = (u, n, y) => V(u, n * k, y, u, n + y), sl = Math.hypot(d - a, TOP); for (let i = 0; i < 6; i++) { const f = i / 6, g = (i + 1) / 6, l = D.map(v => v * (0.94 + (i * 7 % 3) * 0.06)), y = (t, w) => q(lerp(ma, md, t) + HW * w, lerp(a, d, t), TOP * t - 0.02); b.quad(y(f, -1), y(f, 1), y(g, 1), y(g, -1), [A[3] * k * TOP / sl, (d - a) / sl, -A[2] * k * TOP / sl], l); }
      const f = (u, n, y) => V(u, n * k, y, n, y); for (const w of [-1, 1]) b.tri(f(ma + HW * w, a, -0.02), f(md + HW * w, d, TOP), f(md + HW * w, d, -0.05), [A[2] * w, 0, A[3] * w], C);
      for (let g = d; g < FILL[k];) { const h = Math.min(FILL[k], g + 4), [a0, b0, z0] = OVER(g * k), [a1, b1, z1] = OVER(h * k), t0 = z0 - 1.08, t1 = z1 - 1.08; for (const [w, u0, u1] of [[-1, a0 + 0.02, a1 + 0.02], [1, b0 - 0.02, b1 - 0.02]]) b.quad(f(u0, g, -0.05), f(u1, h, -0.05), f(u1, h, t1), f(u0, g, t0), [A[2] * w, 0, A[3] * w], C); const [x, z] = at((a0 + b0 + a1 + b1) / 4, (g + h) / 2 * k); solid(x, z, (b0 - a0 + b1 - a1) / 4, (h - g) / 2 + 0.1, Math.atan2(A[3], A[2]), 0, Math.min(t0, t1)); if (h === FILL[k]) b.quad(q(a1, h, -0.05), q(b1, h, -0.05), q(b1, h, t1), q(a1, h, t1), [-A[3] * k, 0, A[2] * k], C); g = h; }
    }
  }
  const place = c => { if (here(c)) for (const k of [-1, 1]) for (const u of [-6, 6]) { const [x, y] = at(u, (WALL - 0.4) * k); c.lamps.push({ x, y, z: 2.6, wall: 9, lot: 1, rgb: [2.6, 2.2, 1.5] }); } };

  // ---------------------------------------------------------------- the water
  const top = () => A && (env.flood || 0) > 0.05 ? 0.1 + env.flood : A && (env.pool || 0) > 0.03 ? env.pool + 0.08 - A[6] : -99;      // how high the top of it is. the street is 0
  const inside = (x, y) => { if (!A || Math.abs(x - A[0]) > 70 || Math.abs(y - A[1]) > 70) return false; const [u, n] = rel(x, y); return Math.abs(u) < half() && Math.abs(n) < WALL; };
  // how deep it is right here, for something at height z. up on mlk you're dry
  const deep = (x, y, z = 0) => { const t = top(); return t < -90 || z > 1 || !inside(x, y) ? 0 : Math.max(0, t - low(x, y)); };
  // where a person ends up in it: feet on the road, or swimming on top once it's over their head
  const OVER_ = 1.2, swims = (x, y, z) => deep(x, y, z) > OVER_;
  const edge = d => { const t = top() - d; if (t < -A[6]) return 0; let a = 0, b = half(); for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (lowU(m) < t) a = m; else b = m; } return a; };      // how far from the middle it's d deep
  hooks.step.push(dt => {
    if (!A) return; const want = env.poolTo ?? (env.rain > 0.55 ? RAIN : 0), p = env.pool || 0; if (env.poolTo == null) env.pool = clamp(want, p - dt * 0.02, p + dt * 0.014); else env.pool = clamp(want, p - dt * 0.6, p + dt * 0.6);      // about 40 seconds of hard rain fills it up to your hubcaps
  });

  // ---------------------------------------------------------------- the people who try it anyway (the mission's in missions.js)
  // everybody comes down college from the west. u is meters along it from the middle of the dip, minus is the side you're on. past the light the road bends, so that part goes by points
  let trail = null, gates = [], links = null, pull = null, slack = 3;
  function spot(u, n) {
    if (u > -57) { const [x, y] = at(u, n); return { x, y, a: Math.atan2(A[2], -A[3]) }; }
    if (!trail) { const l = MAP.roads.filter(r => /^college/i.test(MAP.names[r.n] || "") && !r.o), d = l.find(r => r.dip), P = []; for (let i = 0; i < d.p.length; i += 2) if (rel(d.p[i], d.p[i + 1])[0] < -57) P.push([d.p[i], d.p[i + 1]]); let [x, y] = P[0]; for (let go = 1; go && P.length < 60;) { go = 0; for (const r of l) { const q = r.p, k = q.length; if (r === d) continue; if (Math.hypot(q[k - 2] - x, q[k - 1] - y) < 0.1) { for (let i = k - 4; i >= 0; i -= 2) P.unshift([q[i], q[i + 1]]); go = 1; } if (go) { [x, y] = P[0]; break; } } } P.push(at(-57, 0)); trail = { P, S: [0] }; for (let i = P.length - 1; i > 0; i--) trail.S.push(trail.S[trail.S.length - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); }
    const { P, S } = trail, s = Math.min(-57 - u, S[S.length - 1] - 0.1); let k = 1; while (k < S.length - 1 && S[k] < s) k++; const b = P[P.length - k], a = P[P.length - 1 - k], t = (s - S[k - 1]) / (S[k] - S[k - 1]), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    return { x: lerp(b[0], a[0], t) - dy / L * n, y: lerp(b[1], a[1], t) + dx / L * n, a: Math.atan2(dx, -dy) };
  }
  const busy = () => { const c = TRAINS.crossings().filter(c => Math.hypot(c.x - A[0], c.y - A[1]) < 95).sort((a, b) => Math.abs(rel(a.x, a.y)[1]) - Math.abs(rel(b.x, b.y)[1]))[0]; return !!c && TRAINS.shut(c); };
  // the city puts out three of these and leaves a hole in the middle you could get a truck through
  function close(on) {
    for (const { c, p } of gates) { c.props = c.props.filter(q => q !== p); if (c.built) BUMP.index(c); } gates = []; if (!on || !A) return;
    for (const n of [-7, -3.6, 6.7]) { const { x, y, a } = spot(-55, n), c = WORLD.near(x, y, 1).find(c => c.i === Math.floor(x / 250) && c.j === Math.floor(y / 250)); if (!c || !c.props) continue; const p = { k: "wgate", x, y, z: 0, a: a + Math.PI, col: 0xf07818, hit: 0 }; c.props.push(p); gates.push({ c, p }); if (c.built) BUMP.index(c); }
  }
  // one driver. go: on the way in, stuck: found out how deep it is, tow: on the chain, dry: back on the road, home: leaving
  function drive(v, o) { return Object.assign({ v, st: "go", u: -230, n: 3.6, sp: 17, t: 0, lane: 4.4, sway: Math.random() * 6 }, o); }
  function set(d, u, n, dt) { const q = spot(u, n), v = d.v, w = { ...q, z: groundAt(q.x, q.y, u > -57 ? lowU(u) : 0).z }; v.x = w.x; v.y = w.y; v.a = w.a + (d.turn || 0); v.z = w.z; v.vx = v.vy = v.av = 0; if (dt) { const f = d.sp * (d.turn ? -1 : 1); v.vx = Math.sin(w.a) * f; v.vy = -Math.cos(w.a) * f; } }
  // how far over to be so you don't hit anybody. it'd like to be at n
  function clear(d, n, others) { let best = n, c = 1e9; const l = others.map(o => rel(o.x, o.y)).filter(q => q[0] > d.u - 6 && q[0] < d.u + 26); for (let k = -6.4; k <= 6.5; k += 0.4) { const w = Math.abs(k - n) + (l.some(q => Math.abs(q[1] - k) < 3) ? 50 : 0); if (w < c) { c = w; best = k; } } return Math.abs(c - Math.abs(best - n)) < 1 && Math.abs(best - n) < 0.4 ? n : best; }
  function step(d, dt, truck, others) {
    const v = d.v; d.t += dt; if (d.st === "go") {
      if (d.u < -88 && d.u > -98 && busy()) d.sp = Math.max(0, d.sp - 14 * dt); else { const w = deep(v.x, v.y, v.z); d.sp += clamp((w > 0.1 ? Math.max(2.5, 15 * (1 - w)) : d.u > -190 && d.u < -60 ? 13 : 17) - d.sp, -22 * dt, 6 * dt); if (w > 0.1 && !d.wet) { d.wet = 1; SFX.splash(v.x, v.y); for (let i = 0; i < 30; i++) R3.puff({ x: v.x, y: v.y, z: v.z + 0.4, vx: rand(-5, 5), vy: rand(-5, 5), vz: rand(3, 8), life: 0.9, size: 0.3, grow: 1, r: 0.5, g: 0.44, b: 0.36, a: 0.6, grav: 12 }); } }
      // around the barricade, then to whichever side's open
      if (d.u > -56 && !d.side) { d.side = 1; const n = clear(d, d.lane, others); if (Math.abs(n - d.lane) > 3) d.lane = -d.lane; } const to = clear(d, d.u < -80 ? 3.6 : d.u < -52 ? 1.6 : d.lane, others); d.n += clamp(to - d.n, -6 * dt, 6 * dt); d.u += d.sp * dt; for (const e of BUMP.near(v.x, v.y, 2)) if (e.k === "wgate" && BUMP.over(BUMP.carBox(v), e)) GAME.smash(e, v.vx, v.vy);      // you're parked in the hole, so he makes his own
      set(d, d.u, d.n, dt); if (d.u > -edge(0.95) - 1) { d.st = "stuck"; d.t = 0; SFX.hiss(v.x, v.y); }
    } else if (d.st === "stuck") {
      const u = Math.min(d.u, -edge(1.02)); d.u += clamp(u - d.u, -1.2 * dt, 1.2 * dt); d.n += (d.lane - d.n) * Math.min(1, dt); d.turn = Math.sin(d.t * 0.35 + d.sway) * 0.16 * Math.min(1, d.t); set(d, d.u, d.n); v.z = Math.max(v.z, top() - 0.5 + Math.sin(d.t * 1.7) * 0.05); v.roll = Math.sin(d.t * 1.3 + d.sway) * 0.03;      // it floats a little, so it backs up when the water does
    } else if (d.st === "tow") {
      if (d.len > 5) d.len -= 2 * dt;      // winch
      const f = [Math.sin(truck.a), -Math.cos(truck.a)], h = [truck.x + f[0] * d.end * truck.len / 2, truck.y + f[1] * d.end * truck.len / 2], g = [Math.sin(v.a) * d.tip, -Math.cos(v.a) * d.tip]; let tx = v.x + g[0] * v.len / 2, ty = v.y + g[1] * v.len / 2; const dx = h[0] - tx, dy = h[1] - ty, L = Math.hypot(dx, dy) || 1, k = L > d.len ? (L - d.len) / L : 0; tx += dx * k; ty += dy * k;
      const mx = tx - v.x, my = ty - v.y, M = Math.hypot(mx, my) || 1, a = Math.atan2(mx * d.tip, -my * d.tip); v.x = tx - mx / M * v.len / 2; v.y = ty - my / M * v.len / 2; v.a = a; v.vx = v.vy = v.av = 0; [d.u, d.n] = rel(v.x, v.y); if (Math.abs(d.n) > WALL - 1.3 && Math.abs(d.u) < half()) { d.n = Math.sign(d.n) * (WALL - 1.3); [v.x, v.y] = at(d.u, d.n); } v.z = Math.max(groundAt(v.x, v.y, lowU(d.u)).z, top() - 0.5); v.roll = 0;
      slack = d.len + 0.1; pull = [[h[0], h[1], (truck.z || 0) + 0.75], [tx, ty, v.z + 0.5]]; const s = Math.hypot(truck.vx, truck.vy); if (s > 8) { truck.vx *= 8 / s; truck.vy *= 8 / s; } if (d.u < -40 && deep(v.x, v.y, v.z) < 0.3) { d.st = "dry"; d.t = 0; pull = null; }
    } else if (d.st === "home") {      // backs off, turns around, and goes home the long way. not till you're out from in front of it
      if (d.off === undefined) { const q = spot(d.u, d.n); d.off = angDiff(v.a, q.a + Math.PI); d.sp = 0; } const [tu, tn] = rel(truck.x, truck.y), by = d.u > -80 && tu < d.u + 5 && tu > d.u - 16, to = by ? tn > 0 ? tn - 4 : tn + 4 : -4, gap = d.u - tu, shut = by && gap > 0 && gap < 5.6 && Math.abs(tn - d.n) < 2.4 || d.u < -52 && d.u > -56 && busy();
      d.sp = clamp(shut ? 0 : by ? 5 : 13, d.sp - 9 * dt, d.sp + 4 * dt); const dn = clamp(to - d.n, -1, 1) * Math.max(1.4, 0.8 * Math.min(d.sp, 6)); d.u -= d.sp * dt; d.n = clamp(d.n + dn * dt, 1.4 - WALL, WALL - 1.4); d.off += (-Math.atan2(dn, Math.max(4, d.sp)) - d.off) * Math.min(1, dt * 3);
      const q = spot(d.u, d.n); v.x = q.x; v.y = q.y; v.a = q.a + Math.PI + d.off; v.z = groundAt(v.x, v.y, d.u > -57 ? lowU(d.u) : 0).z; v.vx = -Math.sin(q.a) * d.sp; v.vy = Math.cos(q.a) * d.sp; v.av = 0; if (Math.random() < dt * 9) R3.puff({ x: v.x - Math.sin(v.a) * v.len / 2, y: v.y + Math.cos(v.a) * v.len / 2, z: v.z + 0.35, vx: 0, vy: 0, vz: 0.5, life: 1.2, size: 0.3, grow: 1, r: 0.8, g: 0.8, b: 0.82, a: 0.4, drag: 1 });
      if (d.u < -230) d.st = "gone";
    } else set(d, d.u, d.n);
  }
  // close enough to hook up? it goes on whichever ends are closest
  function hook(d, truck) {
    const v = d.v, tip = (o, k) => [o.x + Math.sin(o.a) * k * o.len / 2, o.y - Math.cos(o.a) * k * o.len / 2]; let b = 1e9; for (const e of [-1, 1]) for (const t of [-1, 1]) { const p = tip(truck, e), q = tip(v, t), l = Math.hypot(p[0] - q[0], p[1] - q[1]); if (l < b) { b = l; d.end = e; d.tip = t; } } if (b > 8) return false; d.len = Math.max(b, 4.6); d.st = "tow"; d.t = 0; d.turn = 0; SFX.clank(v.x, v.y); return true;
  }
  let _m, _q, _a, _b, _s, Z;
  hooks.frame.push(() => {
    if (!pull && !links) return; if (!links) { _m = new THREE.Matrix4(); _q = new THREE.Quaternion(); [_a, _b, _s, Z] = [0, 0, 0, 1].map(z => new THREE.Vector3(0, 0, z)); }
    if (!links) links = R3.inst(new THREE.BoxGeometry(0.07, 0.07, 1), new THREE.MeshStandardMaterial({ color: 0xb8b4aa, metalness: 0.5, roughness: 0.45 }), 12, [], false); links.count = 0;
    if (pull) { const [p, q] = pull, l = Math.hypot(p[0] - q[0], p[1] - q[1]), sag = Math.max(0, slack - l) * 0.25 + 0.05, pt = (t, o) => o.set(lerp(p[0], q[0], t), lerp(p[2], q[2], t) - Math.sin(t * Math.PI) * sag, lerp(p[1], q[1], t)); for (let i = 0; i < 10; i++) { pt(i / 10, _a); pt((i + 1) / 10, _b); const d = _b.distanceTo(_a) || 0.01; _q.setFromUnitVectors(Z, _b.clone().sub(_a).normalize()); links.setMatrixAt(links.count++, _m.compose(_a.add(_b).multiplyScalar(0.5), _q, _s.set(1, 1, d * 1.05))); } } R3.done(links);
  });
  const stop = () => { close(false); pull = null; };
  return { close, drive, step, hook, stop, spot, get gates() { return gates; }, build, hole, sheet, raise, place, at, rel, low, lowU, top, inside, deep, swims, edge, OVER: OVER_, get half() { return A ? half() : 0; }, get A() { return A; }, WALL };
})();
