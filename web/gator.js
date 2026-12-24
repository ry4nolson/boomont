// the gator. built once, used by porch gator and anywhere else that needs one. no mission stuff in here.
// GATOR.geometry("good" | "cheap" | "held") and GATOR.material(). faces -z, y is up, the origin is on the ground under the middle of the belly. 2.1 meters nose to tail at scale 1.
"use strict";
const GATOR = (() => {
  // the outline, nose to tail: how far back, half width, bottom, top, how boxy (under 1 is boxy, over 1 comes to a ridge)
  const BODY = [[-1, 0.02, 0.066, 0.08, 0.7], [-0.985, 0.046, 0.056, 0.093, 0.7], [-0.955, 0.06, 0.054, 0.104, 0.65], [-0.915, 0.063, 0.056, 0.098, 0.65], [-0.86, 0.063, 0.058, 0.096, 0.65], [-0.81, 0.068, 0.058, 0.103, 0.65], [-0.765, 0.081, 0.058, 0.123, 0.6], [-0.725, 0.096, 0.062, 0.143, 0.55], [-0.68, 0.107, 0.064, 0.147, 0.55], [-0.64, 0.112, 0.05, 0.146, 0.65], [-0.6, 0.108, 0.034, 0.146, 0.75], [-0.55, 0.1, 0.024, 0.152, 0.8], [-0.48, 0.102, 0.018, 0.165, 0.8], [-0.4, 0.12, 0.014, 0.182, 0.8], [-0.3, 0.143, 0.012, 0.197, 0.8], [-0.17, 0.158, 0.01, 0.208, 0.8], [-0.04, 0.155, 0.01, 0.21, 0.8], [0.08, 0.136, 0.012, 0.202, 0.8], [0.17, 0.11, 0.016, 0.19, 0.85], [0.26, 0.088, 0.02, 0.176, 0.95], [0.4, 0.068, 0.022, 0.157, 1.1], [0.56, 0.051, 0.022, 0.136, 1.25], [0.72, 0.036, 0.022, 0.114, 1.3], [0.88, 0.023, 0.024, 0.09, 1.3], [1.02, 0.012, 0.028, 0.066, 1.2], [1.1, 0.003, 0.036, 0.046, 1]];
  const JAW = [[-0.985, 0.022, 0.032, 0.05, 0.7], [-0.96, 0.05, 0.022, 0.054, 0.7], [-0.89, 0.056, 0.02, 0.055, 0.7], [-0.81, 0.061, 0.018, 0.055, 0.7], [-0.74, 0.083, 0.016, 0.058, 0.7], [-0.68, 0.1, 0.014, 0.062, 0.7], [-0.62, 0.098, 0.014, 0.075, 0.8], [-0.55, 0.075, 0.02, 0.08, 0.8]];
  const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, sat = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const row = (T, z) => { let i = 0; while (i < T.length - 2 && z > T[i + 1][0]) i++; const p = T[Math.max(0, i - 1)], a = T[i], b = T[i + 1], q = T[Math.min(T.length - 1, i + 2)], t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0]))), l = b[0] - a[0];
    return a.map((v, k) => { if (!k) return z; const m0 = (b[k] - p[k]) / (b[0] - p[0] || 1) * l, m1 = (q[k] - a[k]) / (q[0] - a[0] || 1) * l, t2 = t * t, t3 = t2 * t; return v * (2 * t3 - 3 * t2 + 1) + m0 * (t3 - 2 * t2 + t) + b[k] * (3 * t2 - 2 * t3) + m1 * (t3 - t2); }); };
  const bump = (x, y, z) => Math.sin(x * 31 + z * 17) * Math.sin(z * 23 - y * 41 + 2) * 0.5 + Math.sin(z * 61 + x * 47) * Math.sin(y * 67 + z * 11) * 0.3;
  // wet mud on top, dirty cream underneath, faint yellow bands down the tail like a young one has
  const TOP = [0.085, 0.084, 0.066], SIDE = [0.135, 0.13, 0.095], LOW = [0.5, 0.45, 0.3];
  function skin(x, y, z, f, jaw) { const n = bump(x, y, z), up = sat(f + n * 0.12, -0.15, 0.5), dn = sat(-f + n * 0.1, 0.42, 0.85), band = sat(z, 0.1, 0.4) * sat(Math.sin(z * 41 + n * 0.8), 0.45, 0.95) * (1 - up) * 0.5, c = [0, 1, 2].map(i => mix(mix(mix(SIDE[i], TOP[i], up), LOW[i] * 0.8, band), LOW[i], Math.max(dn, jaw || 0)) * (1 + n * 0.3)); return c; }

  // how it's bent. everything is built straight and then pushed onto a curved back
  const POSE = { lay: { yaw: z => 0.13 * sat(-z, 0.3, 0.8) + (z > 0.1 ? 1.5 * (z - 0.1) ** 1.35 : 0), pitch: () => 0 }, held: { yaw: z => z > 0.2 ? 0.35 * (z - 0.2) : 0, pitch: z => z > 0.12 ? -1.25 * sat(z, 0.1, 0.72) : z < -0.28 ? 0.5 * sat(-z, 0.25, 0.7) : 0 } };
  function warper(P) {
    const N = 120, H = 0.1, at = (s, n) => { const l = [[0, H, 0]]; let p = [0, H, 0]; for (let i = 1; i <= n; i++) { const z = (i - 0.5) * s * 0.01, y = P.yaw(z), q = P.pitch(z); p = [p[0] + Math.sin(y) * Math.cos(q) * 0.01, p[1] + Math.sin(q) * 0.01 * (s > 0 ? 1 : -1), p[2] + Math.cos(y) * Math.cos(q) * 0.01 * s]; if (s < 0) p[0] -= 2 * Math.sin(y) * Math.cos(q) * 0.01 * 0; l.push(p); } return l; }, back = at(1, N), front = at(-1, N);
    return ([x, y, z]) => { const l = z >= 0 ? back : front, d = Math.min(N - 0.001, Math.abs(z) * 100), i = Math.floor(d), t = d - i, a = l[i], b = l[i + 1], yw = P.yaw(z) * (z < 0 ? -1 : 1), q = P.pitch(z), h = y - H, sq = Math.sin(q), cq = Math.cos(q); return [mix(a[0], b[0], t) + x * Math.cos(yw) - h * sq * Math.sin(yw), mix(a[1], b[1], t) + h * cq, mix(a[2], b[2], t) - x * Math.sin(yw) - h * sq * Math.cos(yw)]; };
  }
  function geometry(kind = "good") {
    const good = kind !== "cheap", held = kind === "held", warp = warper(held ? POSE.held : POSE.lay), pos = [], col = [], uv = [], idx = [];
    const vert = (p, c, u, v) => { pos.push(...p); col.push(...c); uv.push(u, v); return pos.length / 3 - 1; };
    // whatever f just built, make sure it faces out
    const out = f => (...a) => { const s = idx.length; f(...a); let c = [0, 0, 0], vol = 0; const P = i => [0, 1, 2].map(k => pos[i * 3 + k]); for (let i = s; i < idx.length; i++) { const p = P(idx[i]); for (let k = 0; k < 3; k++) c[k] += p[k] / (idx.length - s); }
      for (let i = s; i < idx.length; i += 3) { const [p, q, r] = [P(idx[i]), P(idx[i + 1]), P(idx[i + 2])].map(p => p.map((v, k) => v - c[k])); vol += p[0] * (q[1] * r[2] - q[2] * r[1]) + p[1] * (q[2] * r[0] - q[0] * r[2]) + p[2] * (q[0] * r[1] - q[1] * r[0]); } if (vol < 0) for (let i = s; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; };
    // a skin over a list of rings. smooth, and both sides share the seam under the belly
    const shell = out((T, zs, n, jaw) => {
      const R = zs.map(z => { const [, w, y0, y1, e] = row(T, z), yc = mix(y0, y1, jaw ? 0.7 : 0.45); let u = 0, px = 0, py = y1; return Array.from({ length: n }, (_, i) => { const a = Math.PI / 2 + i / n * TAU, c = Math.cos(a), s = Math.sin(a), x = Math.sign(c) * Math.abs(c) ** e * w, y = yc + (s > 0 ? s ** e * (y1 - yc) : -((-s) ** 0.62) * (yc - y0)); const k = Math.min(i, n - i) / n; u = k * (w + y1 - y0) * 3.2; return vert([x, y, z], skin(x, y, z, s, jaw ? sat(-s, -0.6, 0.5) * 0.85 : z < -0.66 ? sat(-s, 0.55, 1) * 0.5 : 0), u * 3.6, z * 3.6); }); });
      for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n, a = R[i][j], b = R[i][k], c = R[i + 1][k], d = R[i + 1][j]; idx.push(a, d, b, b, d, c); }
      for (const [r, f] of [[R[0], 0], [R[R.length - 1], 1]]) for (let j = 1; j + 1 < n; j++) f ? idx.push(r[0], r[j + 1], r[j]) : idx.push(r[0], r[j], r[j + 1]);
    });
    // flat bits: scutes, teeth, claws. their own corners, so they stay sharp
    const flat = (a, b, c, k) => { const f = [a, b, c].map(p => vert(p, k, p[0] * 5, p[2] * 5)); idx.push(...f); };
    const spike = out((base, tip, k, k2) => { for (let i = 0; i < base.length; i++) { const a = base[i], b = base[(i + 1) % base.length], f = [vert(a, k, 0, 0), vert(b, k, 0, 0), vert(tip, k2 || k, 0, 0)]; idx.push(...f); } });
    // a limb: a tube through some points
    const tube = out((P, r, n, dark) => {
      const R = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, t = d.map(v => v / l), h = Math.abs(t[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], s = [h[1] * t[2] - h[2] * t[1], h[2] * t[0] - h[0] * t[2], h[0] * t[1] - h[1] * t[0]], m = Math.hypot(...s), S = s.map(v => v / m), U = [t[1] * S[2] - t[2] * S[1], t[2] * S[0] - t[0] * S[2], t[0] * S[1] - t[1] * S[0]], [rx, ry] = [].concat(r[i], r[i]);
        return Array.from({ length: n }, (_, j) => { const g = j / n * TAU, c = Math.cos(g) * rx, q = Math.sin(g) * ry, v = [0, 1, 2].map(k => p[k] + S[k] * c + U[k] * q); return vert(v, skin(v[0], v[1], v[2], dark ? 0.6 : Math.sin(g) * U[1] + 0.15), j / n, i * 0.35); }); });
      for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n; idx.push(R[i][j], R[i][k], R[i + 1][j], R[i][k], R[i + 1][k], R[i + 1][j]); }
      const e = R[R.length - 1]; for (let j = 1; j + 1 < n; j++) idx.push(e[0], e[j], e[j + 1]);
    });
    if (good) { const zs = [], js = []; for (let z = -1; z < 1.1; z += z < -0.6 ? 0.02 : 0.035) zs.push(z); zs.push(1.1); shell(BODY, zs, 22); for (let z = -0.985; z <= -0.55; z += 0.029) js.push(z); shell(JAW, js, 14, true); }
    else shell(BODY.map(r => r[0] < -0.6 ? [r[0], r[1], 0.016, ...r.slice(3)] : r), [-1, -0.955, -0.82, -0.7, -0.55, -0.3, 0, 0.2, 0.5, 0.8, 1.1], 7);
    const surf = (x, z) => { const [, w, y0, y1, e] = row(BODY, z), yc = mix(y0, y1, 0.45), c = Math.min(0.98, Math.abs(x) / w) ** (1 / e); return yc + Math.sqrt(1 - c * c) ** e * (y1 - yc); };
    // legs, sprawled out to the side. they hang when somebody picks it up
    for (const k of [-1, 1]) for (const f of [1, 0]) {
      const z = f ? -0.4 : 0.1, b = f ? 1 : 1.22, dir = f ? -1 : 0.25, X = f ? 0.095 : 0.1, P = held ? [[X, 0.1, z], [X + 0.06, 0.075, z + 0.01], [X + 0.095, 0.01, z + (f ? 0.03 : 0.06)], [X + 0.09, -0.075 * b, z + (f ? -0.01 : 0.09)], [X + 0.1, -0.125 * b, z + (f ? -0.05 : 0.07)]] : [[X, 0.105, z], [X + 0.075 * b, 0.1, z + (f ? 0.035 : -0.03)], [X + 0.125 * b, 0.075, z + (f ? 0.05 : -0.055)], [X + 0.14 * b, 0.03, z + (f ? -0.02 : 0.03)], [X + 0.175 * b, 0.014, z + (f ? -0.075 : 0.0)]], r = [0.05 * b, 0.043 * b, 0.032 * b, 0.022 * b, [0.03 * b, 0.011]], Q = P.map(p => [p[0] * k, p[1], p[2]]);
      if (!good) { tube([Q[0], Q[2], Q[4]], [0.042 * b, 0.03 * b, 0.02], 3); continue; }
      tube(Q, r, 9); const e = Q[4], q = Q[3], dx = e[0] - q[0], dy = held ? e[1] - q[1] : 0, dz = e[2] - q[2], l = Math.hypot(dx, dy, dz), n = f ? 5 : 4;
      for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * (f ? 1.9 : 1.2), c = Math.cos(a), s = Math.sin(a), D = held ? [dx / l + s * 0.15, dy / l * c, dz / l * c + s * 0.8] : [(dx * c - dz * s) / l, 0, (dx * s + dz * c) / l], g = (f ? 0.05 : 0.066) * (1 - Math.abs(a) * 0.12), A = t => [e[0] + D[0] * t, e[1] + D[1] * t + (held ? 0 : 0.004 - t * 0.12), e[2] + D[2] * t]; tube([A(0), A(g * 0.6), A(g)], [0.011, 0.009, 0.006], 5, 1); const t = A(g); spike([[t[0] - 0.005, t[1], t[2]], [t[0], t[1] + 0.005, t[2] + 0.004], [t[0] + 0.005, t[1], t[2]], [t[0], t[1] - 0.004, t[2] - 0.004]], A(g + 0.018), [0.03, 0.028, 0.024]); }
    }
    // the armor: low plates in rows across the back, then two saw blades down the tail that turn into one
    const plate = out((x, z, w, l, h, lean) => { const y = q => surf(q, z) - 0.004, c = skin(x, 0.2, z, 0.8).map(v => v * 0.9), hi = c.map(v => v * 1.9), a = [x - w, surf(x - w, z - l) - 0.003, z - l], b = [x + w, surf(x + w, z - l) - 0.003, z - l], d = [x + w, surf(x + w, z + l) - 0.003, z + l], e = [x - w, surf(x - w, z + l) - 0.003, z + l], t0 = [x + lean, y(x) + h * 0.45, z - l * 0.9], t1 = [x + lean, y(x) + h, z + l * 0.75]; const F = (p, q, r, m) => { idx.push(vert(p, c, p[0] * 5, p[2] * 5), vert(q, m ? hi : c, q[0] * 5, q[2] * 5), vert(r, hi, r[0] * 5, r[2] * 5)); }; F(e, t1, a, 1); F(a, t1, t0, 1); F(d, b, t1, 0); F(b, t0, t1, 1); F(b, a, t0, 0); F(e, d, t1, 0); });
    if (good) {
      for (const [z, xs] of [[-0.55, [0.022, 0.06]], [-0.515, [0.024, 0.066]]]) for (const x of xs) for (const k of [-1, 1]) plate(x * k, z, 0.016, 0.014, 0.014, 0);
      for (let i = 0; i < 16; i++) { const z = -0.43 + i * 0.041, w = row(BODY, z)[1], n = i < 2 || i > 13 ? 2 : 3, s = w * 0.27; for (let j = 0; j < n; j++) for (const k of [-1, 1]) plate((j + 0.5) * s * k, z, s * 0.44, 0.017, (j ? 0.013 : 0.016) - j * 0.001, 0); }
      for (let i = 0; i < 12; i++) { const z = 0.235 + i * 0.037, w = row(BODY, z)[1], t = i / 11; for (const k of [-1, 1]) plate(mix(w * 0.42, 0.007, t) * k, z, mix(0.014, 0.006, t), 0.019, mix(0.02, 0.036, t), mix(0.006, 0, t) * k); }
      for (let i = 0; i < 11; i++) { const z = 0.68 + i * 0.036; plate(0, z, 0.006, 0.02, mix(0.042, 0.016, i / 10), 0); }
      // brow bumps, eyes with a slit, nostrils, and the teeth that stick out over the bottom lip
      const ball = out((x, y, z, r, c, sy = 1, sz = 1) => { const n = 9, R = []; for (let i = 0; i <= 5; i++) R.push(Array.from({ length: n }, (_, j) => { const a = i / 5 * Math.PI, g = j / n * TAU, q = Math.sin(a); return vert([x + q * Math.cos(g) * r, y + Math.cos(a) * r * sy, z + q * Math.sin(g) * r * sz], typeof c === "function" ? c(x, y, z) : c, j / n * 0.5, i * 0.1); })); for (let i = 0; i < 5; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n; idx.push(R[i][j], R[i][k], R[i + 1][j], R[i][k], R[i + 1][k], R[i + 1][j]); } }), dk = (x, y, z) => skin(x, y, z, 0.9);
      for (const k of [-1, 1]) {
        ball(k * 0.06, 0.138, -0.73, 0.023, dk, 0.75, 1.5); ball(k * 0.0735, 0.141, -0.741, 0.0115, [0.32, 0.21, 0.05]); ball(k * 0.083, 0.141, -0.742, 0.0045, [0.004, 0.004, 0.004], 2, 0.6);
        ball(k * 0.02, 0.102, -0.963, 0.014, dk, 0.7, 1.1); ball(k * 0.022, 0.1085, -0.968, 0.005, [0.005, 0.005, 0.005], 0.6, 1.4);
        for (let i = 0; i < 11; i++) { const z = -0.965 + i * 0.024, w = row(BODY, z)[1] * 0.93, h = [0.013, 0.01, 0.017, 0.011, 0.009, 0.012, 0.015, 0.012, 0.009, 0.01, 0.008][i]; spike([[k * w - 0.004, 0.064, z - 0.004], [k * w + 0.004, 0.064, z - 0.004], [k * w + 0.004, 0.064, z + 0.004], [k * w - 0.004, 0.064, z + 0.004]], [k * w * 1.02, 0.059 - h, z], [0.62, 0.56, 0.4]); }
      }
    } else for (const k of [-1, 1]) { spike([[k * 0.04, 0.13, -0.76], [k * 0.085, 0.125, -0.76], [k * 0.085, 0.13, -0.7], [k * 0.04, 0.135, -0.7]], [k * 0.062, 0.156, -0.735], skin(0, 0.1, 0, 1)); }
    if (!good) for (let i = 0; i < 7; i++) { const z = 0.25 + i * 0.12, y = surf(0, z) - 0.01, c = skin(0, 0, z, 1); for (const s of [0, 1]) { const a = [0, y, z - 0.06], b = [0, surf(0, z + 0.06) - 0.01, z + 0.06], t = [0, y + 0.045 - i * 0.004, z + 0.03]; s ? flat(a, b, t, c) : flat(b, a, t, c); } }
    for (let i = 0; i < pos.length; i += 3) { const p = warp([pos[i], pos[i + 1], pos[i + 2]]); pos[i] = p[0]; pos[i + 1] = p[1]; pos[i + 2] = p[2]; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // scales: square-ish plates in rows with dark cracks between. the same picture makes the bumps
  let mat = null;
  function material() {
    if (mat) return mat;
    const make = tone => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; g.fillStyle = tone ? "#aaa79e" : "#303030"; g.fillRect(0, 0, 256, 256); for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) { const S = 256 / 12, x = (i + (j % 2) * 0.5) * S, y = j * S, v = 190 + r() * 60 | 0, w = S - 2.5 - r() * 1.5; for (const X of [x, x - 256]) { const q = g.createRadialGradient(X + S / 2, y + S / 2, 1, X + S / 2, y + S / 2, S * 0.62); q.addColorStop(0, `rgb(${v},${v},${v})`); q.addColorStop(1, tone ? `rgb(${v - 50},${v - 50},${v - 56})` : "#606060"); g.fillStyle = q; g.beginPath(); g.roundRect(X + 1.2, y + 1.2, w, w, 5); g.fill(); } } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (tone) t.colorSpace = THREE.SRGBColorSpace; return t; };
    return mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, map: make(true), bumpMap: make(false), bumpScale: 1.2, roughness: 0.62 }), { fade: 1 });
  }
  return { geometry, material };
})();
