// dogs on leashes. about one in eight people out walking has one (npc.js says who).
// one dog, grown here out of a lot of round shapes while the title screen's up, the same way the cats and cows are. every breed is that dog with its
// bones longer or shorter, and the coat gets painted in the shader. the leash is part of the dog, and the other end is in whoever's hand it is.
// maloo isn't one of these. there's one maloo.
"use strict";
const DOGS = (() => {
  // ---------------------------------------------------------------- the breeds
  // coat: 0 plain with a lighter belly, 1 shepherd, 2 hound, 3 pit, 4 leopard spots, 5 black and tan. a_ and b are its two colors
  // body, neck, head and snout are [wide, tall, long] next to a lab. leg is how long, bone is how thick. ear: under 0 stands up, over 0 hangs, and how big. up is how it carries its tail
  const BLACK = [0.018, 0.016, 0.015], TAN = [0.36, 0.17, 0.055], BONE = [0.62, 0.56, 0.46];
  const BREEDS = {
    lab: { odds: 26, s: 1, ear: 1, coats: [[0, [0.55, 0.36, 0.16], [0.68, 0.52, 0.31]], [0, BLACK, [0.026, 0.023, 0.021]], [0, [0.075, 0.032, 0.016], [0.11, 0.052, 0.028]]] },
    shepherd: { odds: 15, s: 1.06, body: [0.98, 1.02, 1.08], neck: [1.28, 1.2, 1.12], head: [0.95, 0.97, 1], snout: [0.8, 0.9, 1.22], leg: 1.04, ear: -1.28, tail: [1.75, 1.05], up: -0.55, coats: [[1, [0.024, 0.02, 0.018], [0.4, 0.21, 0.085]], [1, [0.03, 0.024, 0.02], [0.3, 0.125, 0.045]]] },
    hound: { odds: 14, s: 0.86, body: [0.92, 0.98, 1], snout: [0.9, 1.08, 1.16], leg: 1.02, bone: 0.95, ear: 1.5, tail: [0.75, 1.05], up: 0.95, coats: [[2, [0.022, 0.018, 0.016], [0.36, 0.15, 0.045]], [2, [0.33, 0.14, 0.045], [0.38, 0.18, 0.065]]] },
    pit: { odds: 16, s: 0.88, body: [1.24, 1, 0.94], neck: [1.36, 1.22, 0.96], head: [1.2, 1.04, 1.02], snout: [1.34, 1.06, 0.72], leg: 0.86, bone: 1.24, ear: 0.72, tail: [0.75, 0.86], up: 0.1, coats: [[3, [0.125, 0.135, 0.155], BONE], [3, [0.3, 0.125, 0.05], BONE], [3, [0.055, 0.04, 0.032], BONE]] },
    leopard: { odds: 9, s: 0.98, body: [0.92, 0.97, 1.03], neck: [0.92, 0.95, 1.05], leg: 1.07, bone: 0.92, ear: 0.92, tail: [0.75, 1.1], up: 0.35, coats: [[4, [0.24, 0.25, 0.27], [0.03, 0.028, 0.03]], [4, [0.36, 0.22, 0.12], [0.09, 0.042, 0.02]]] },
    little: { odds: 11, s: 0.42, body: [0.92, 0.9, 0.86], neck: [0.8, 0.9, 1], head: [1.5, 1.52, 1.36], snout: [0.9, 0.9, 0.86], leg: 0.94, bone: 0.8, ear: -1.7, tail: [0.75, 0.9], up: 1.25, coats: [[0, [0.46, 0.25, 0.1], [0.68, 0.52, 0.34]], [5, BLACK, TAN], [0, [0.6, 0.52, 0.4], [0.74, 0.68, 0.58]]] },
    weenie: { odds: 9, s: 0.62, body: [0.86, 0.82, 1.34], neck: [0.92, 0.95, 1.08], head: [1, 1.05, 1.1], snout: [0.9, 0.94, 1.12], leg: 0.52, bone: 1.05, ear: 1.4, tail: [0.8, 0.95], up: 0.25, coats: [[5, BLACK, TAN], [0, [0.26, 0.085, 0.03], [0.33, 0.13, 0.05]]] },
  };
  const COLLARS = [0xb3261e, 0x1f56a0, 0x1c1d20, 0x5a2f86, 0x1f7a3a, 0xc23a7a, 0x4a2c18];

  // ---------------------------------------------------------------- the dog
  // a lab standing up, facing -z, life size in meters. where each bone hangs from, and which one it hangs off
  const BODY = 0, NECK = 1, HEAD = 2, JAW = 3, SNOUT = 4, TAIL = 5, LEG = 8, FLOP = 20, PRICK = 22, TONGUE = 24, B = 25, PAR = [-1, 0, 1, 2, 2, 0, 5, 6, 0, 8, 9, 0, 11, 12, 0, 14, 15, 0, 17, 18, 2, 2, 2, 2, 3];
  const J = [[0, 0.46, 0], [0, 0.5, -0.24], [0, 0.655, -0.385], [0, 0.645, -0.445], [0, 0.665, -0.495], [0, 0.535, 0.3], [0, 0.5, 0.405], [0, 0.44, 0.505]], SHAPES = [];
  const FRONT = [[0.07, 0.44, -0.235], [0.078, 0.3, -0.165], [0.078, 0.105, -0.19]], BACK = [[0.064, 0.47, 0.225], [0.078, 0.315, 0.16], [0.072, 0.15, 0.32]];
  for (const l of [FRONT, BACK]) for (const k of [-1, 1]) J.push(...l.map(([x, y, z]) => [x * k, y, z]));
  for (const p of [[0.05, 0.728, -0.415], [0.043, 0.735, -0.415]]) for (const k of [-1, 1]) J.push([p[0] * k, p[1], p[2]]); J.push([0, 0.632, -0.5]);
  {
    // k is how far it blends into what it touches. fat over 1 is skinnier side to side. soft is how sharp the line is between its bone and the next one. cut takes a bite out
    const s = (bone, a, b, ra, rb, k = 0.05, fat = 1, soft = 0.03, cut = 0) => SHAPES.push({ bone, a, d: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ra, rb, k, fat, soft, cut }), both = f => [-1, 1].forEach(f);
    s(BODY, [0, 0.45, -0.165], [0, 0.46, 0.03], 0.132, 0.115, 0.05, 1.12); s(BODY, [0, 0.475, 0.04], [0, 0.49, 0.2], 0.1, 0.088, 0.06); s(BODY, [0, 0.488, 0.2], [0, 0.485, 0.265], 0.09, 0.072, 0.05); s(BODY, [0, 0.545, -0.2], [0, 0.54, 0.05], 0.046, 0.036, 0.06); s(BODY, [0, 0.42, -0.235], [0, 0.415, -0.285], 0.092, 0.066, 0.05); s(BODY, [0, 0.36, -0.17], [0, 0.365, -0.05], 0.05, 0.045, 0.05);
    both(k => { s(BODY, [k * 0.062, 0.5, -0.2], [k * 0.078, 0.41, -0.235], 0.052, 0.05, 0.035); s(BODY, [k * 0.035, 0.375, -0.265], [k * 0.03, 0.42, -0.3], 0.04, 0.034, 0.04); });
    s(NECK, [0, 0.49, -0.225], [0, 0.65, -0.37], 0.098, 0.066, 0.06, 1.08); s(NECK, [0, 0.445, -0.285], [0, 0.6, -0.385], 0.05, 0.046, 0.05);
    s(HEAD, [0, 0.69, -0.4], [0, 0.688, -0.45], 0.063, 0.056, 0.03, 0.96, 0.02); both(k => { s(HEAD, [k * 0.034, 0.655, -0.41], [k * 0.026, 0.65, -0.475], 0.04, 0.028, 0.03, 1, 0.02); s(HEAD, [k * 0.024, 0.712, -0.462], [k * 0.021, 0.703, -0.487], 0.021, 0.013, 0.02, 1, 0.02); });
    s(HEAD, [0, 0.68, -0.47], [0, 0.668, -0.51], 0.036, 0.03, 0.03, 1, 0.014);
    s(SNOUT, [0, 0.667, -0.5], [0, 0.66, -0.594], 0.029, 0.0235, 0.022, 1, 0.012); both(k => s(SNOUT, [k * 0.018, 0.652, -0.495], [k * 0.014, 0.646, -0.592], 0.0215, 0.0185, 0.012, 1, 0.01)); s(SNOUT, [0, 0.669, -0.606], [0, 0.667, -0.612], 0.0155, 0.0145, 0.01, 0.85, 0.01);
    s(JAW, [0, 0.628, -0.44], [0, 0.607, -0.575], 0.024, 0.0145, 0.01, 0.9, 0.008); s(JAW, [0, 0.632, -0.5], [0, 0.6225, -0.615], 0.0045, 0.0085, 0.006, 0.32, 0.01, 1);      // the bite is his mouth, open a little
    both(k => s(HEAD, [k * 0.037, 0.692, -0.496], [k * 0.05, 0.69, -0.488], 0.0095, 0.009, 0.012, 1, 0.02, 1));      // and his eyes sit in these
    s(TAIL, [0, 0.532, 0.29], [0, 0.5, 0.405], 0.034, 0.025, 0.035); s(TAIL + 1, [0, 0.5, 0.405], [0, 0.44, 0.505], 0.0245, 0.019, 0.02); s(TAIL + 2, [0, 0.44, 0.505], [0, 0.365, 0.59], 0.0185, 0.0125, 0.02);
    both(k => {
      const f = LEG + (k > 0 ? 3 : 0), b = f + 6, F = FRONT.map(([x, y, z]) => [x * k, y, z]), R = BACK.map(([x, y, z]) => [x * k, y, z]), foot = (q, x, z) => { s(q + 2, [x, 0.03, z], [x, 0.022, z - 0.022], 0.0255, 0.022, 0.018); for (const [e, d] of [[-0.0215, 0.004], [-0.0075, -0.004], [0.0075, -0.004], [0.0215, 0.004]]) s(q + 2, [x + e, 0.02, z - 0.026 + d], [x + e, 0.0115, z - 0.043 + d], 0.0112, 0.0095, 0.007); };
      s(f, F[0], F[1], 0.056, 0.036, 0.04); s(f + 1, [F[1][0], F[1][1] + 0.012, F[1][2] + 0.012], [F[1][0], F[1][1] - 0.01, F[1][2]], 0.03, 0.031, 0.02); s(f + 1, F[1], [F[2][0], 0.13, F[2][2] + 0.002], 0.033, 0.02, 0.025); s(f + 1, [F[2][0], 0.118, F[2][2]], [F[2][0], 0.096, F[2][2]], 0.0215, 0.021, 0.02); s(f + 2, F[2], [F[2][0], 0.04, F[2][2] - 0.012], 0.0195, 0.021, 0.02); foot(f, F[2][0], F[2][2] - 0.018);
      s(b, [k * 0.06, 0.46, 0.215], [k * 0.074, 0.345, 0.185], 0.088, 0.05, 0.05, 1.3); s(b, [k * 0.062, 0.43, 0.275], [k * 0.072, 0.33, 0.235], 0.05, 0.032, 0.04, 1.2); s(b + 1, R[1], [R[2][0], 0.185, 0.285], 0.041, 0.021, 0.03); s(b + 1, [R[2][0], 0.24, 0.285], [R[2][0], 0.158, 0.328], 0.011, 0.0135, 0.02); s(b + 2, [R[2][0], 0.155, 0.322], [R[2][0], 0.135, 0.312], 0.0205, 0.0195, 0.015); s(b + 2, [R[2][0], 0.135, 0.312], [R[2][0], 0.04, 0.29], 0.0185, 0.0205, 0.018); foot(b, R[2][0], 0.283);
    });
  }
  // how far from the skin, every shape blended into the next
  const far = new Float32Array(SHAPES.length);
  function skin(x, y, z, plump) {
    let r = 9; for (let i = 0; i < SHAPES.length; i++) { const s = SHAPES[i], [ax, ay, az] = s.a, [bx, by, bz] = s.d, px = x - ax, py = y - ay, pz = z - az, t = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))), dx = (px - bx * t) * s.fat, dy = py - by * t, dz = pz - bz * t, d = Math.sqrt(dx * dx + dy * dy + dz * dz) - (s.ra + (s.rb - s.ra) * t); if (s.cut) { far[i] = 9; if (plump) continue; const h = Math.max(0, s.k - Math.abs(r + d)) / s.k; r = Math.max(r, -d) + h * h * s.k * 0.25; continue; } const e = d - plump; far[i] = e; const h = Math.max(0, s.k - Math.abs(r - e)) / s.k; r = Math.min(r, e) - h * h * s.k * 0.25; } return Math.max(r, 0.002 - y);
  }
  const unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const HIDE = 0, EYE = 1, LIP = 2, INNER = 3, OUTER = 4, BAND = 5, TAG = 6, ROPE = 7;
  // a net pulled tight around it, one point in every little cube the skin runs through. the head and the feet get a finer one than the rest, and it all overlaps by a hair so there's no seam
  function* grow(sizes, plump) {
    const P = [], N = [], K = [], W = [], G = [], T = [], E = 0.004;
    const add = (p, n, tag = HIDE, bone = -1) => { P.push(...p); N.push(...n.map(v => Math.round(clamp(v, -1, 1) * 127)), 0); G.push(tag); if (bone >= 0) { K.push(bone, 0, 0, 0); W.push(255, 0, 0, 0); return G.length - 1; } skin(...p, plump); let c = 0; far.forEach((v, i) => { if (v < far[c]) c = i; }); const soft = SHAPES[c].soft, w = new Map(); SHAPES.forEach((s, i) => { const v = Math.exp(-(far[i] - far[c]) / Math.min(soft, s.soft)); if (v > 0.03) w.set(s.bone, Math.max(w.get(s.bone) || 0, v)); }); const l = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = l.reduce((a, b) => a + b[1], 0); let left = 255; for (let i = 0; i < 4; i++) { const v = l[i] ? Math.min(left, Math.round(l[i][1] / sum * 255)) : 0; K.push(l[i] ? l[i][0] : 0); W.push(v); left -= v; } W[W.length - 4] += left; return G.length - 1; };
    // which net a spot belongs to: 1 the head, 2 the feet, 0 everything else
    const zone = (y, z, o) => z < -0.43 + o && y > 0.56 - o ? 1 : y < 0.065 + o ? 2 : 0;
    for (const [w, h, x0, y0, z0, x1, y1, z1] of [[0, sizes[0], -0.2, 0.03, -0.46, 0.2, 0.8, 0.63], [1, sizes[1], -0.09, 0.53, -0.65, 0.09, 0.78, -0.4], [2, sizes[1], -0.13, -0.01, -0.29, 0.13, 0.09, 0.34]]) {
      const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1, F = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k), S = 4;
      for (let k = 0; k < nz; k += S) { for (let j = 0; j < ny; j += S) for (let i = 0; i < nx; i += S) { const m = skin(x0 + (i + 1.5) * h, y0 + (j + 1.5) * h, z0 + (k + 1.5) * h, plump), skip = Math.abs(m) > h * 5; for (let c = k; c < Math.min(nz, k + S); c++) for (let b = j; b < Math.min(ny, j + S); b++) for (let a = i; a < Math.min(nx, i + S); a++) F[at(a, b, c)] = skip ? Math.sign(m) : skin(x0 + a * h, y0 + b * h, z0 + c * h, plump); } yield; }
      const id = new Int32Array(nx * ny * nz).fill(-1);
      for (let k = 0; k + 1 < nz; k++) { for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) {
        let n = 0, x = 0, y = 0, z = 0; for (let e = 0; e < 12; e++) { const ax = e >> 2, u = e & 1, v = e >> 1 & 1, a0 = ax === 0 ? 0 : u, a1 = ax === 1 ? 0 : ax === 0 ? u : v, a2 = ax === 2 ? 0 : v, b0 = ax === 0 ? 1 : a0, b1 = ax === 1 ? 1 : a1, b2 = ax === 2 ? 1 : a2, p = F[at(i + a0, j + a1, k + a2)], q = F[at(i + b0, j + b1, k + b2)]; if (p < 0 === q < 0) continue; const t = p / (p - q); x += a0 + (b0 - a0) * t; y += a1 + (b1 - a1) * t; z += a2 + (b2 - a2) * t; n++; }
        if (!n) continue; const X = x0 + (i + x / n) * h, Y = y0 + (j + y / n) * h, Z = z0 + (k + z / n) * h; if (w ? zone(Y, Z, h) !== w : zone(Y, Z, -h)) continue;
        id[at(i, j, k)] = add([X, Y, Z], unit([skin(X + E, Y, Z, plump) - skin(X - E, Y, Z, plump), skin(X, Y + E, Z, plump) - skin(X, Y - E, Z, plump), skin(X, Y, Z + E, plump) - skin(X, Y, Z - E, plump)]));
      } yield; }
      const quad = (a, b, c, d, flip) => { if (Math.min(a, b, c, d) < 0) return; flip ? T.push(a, c, b, a, d, c) : T.push(a, b, c, a, c, d); };
      for (let k = 1; k + 1 < nz; k++) { for (let j = 1; j + 1 < ny; j++) for (let i = 1; i + 1 < nx; i++) { const p = F[at(i, j, k)] < 0; if (p !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !p); if (p !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !p); if (p !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !p); } } yield;
    }
    extras(add, T, plump > 0);
    const g = new THREE.BufferGeometry(), A = (n, a, s, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, s, norm)); A("position", new Float32Array(P), 3); A("normal", new Int8Array(N), 4, true); A("skI", new Uint8Array(K), 4); A("skW", new Uint8Array(W), 4, true); A("tag", new Uint8Array(G), 1); g.setIndex(T); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 1.4); return g;
  }
  // eyes, ears, tongue, collar, tag and leash
  const RING = [0, 0.575, -0.313], AX = unit([0, 0.75, -0.66]), UPS = unit(cross([1, 0, 0], AX));      // UPS is out the back of the neck, that's where the leash clips on
  function extras(add, T, rough) {
    // a ball bent into whatever f says. (u, v, w) is a spot on the ball
    const blob = (n, m, tag, bone, f) => { const ids = [], q = (i, j) => { const a = i / n * TAU, b = j / m * Math.PI; return f(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)); }; for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const p = q(i, j), jj = clamp(j, 0.15, m - 0.15), a = q(i + 0.1, jj), b = q(i - 0.1, jj), c = q(i, jj + 0.1), d = q(i, jj - 0.1), N = unit(cross(a.map((v, e) => v - b[e]), c.map((v, e) => v - d[e]))).map(v => -v); ids.push(add(p, N, typeof tag === "function" ? tag(N) : tag, bone)); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; T.push(ids[a], ids[b], ids[a + n], ids[b], ids[b + n], ids[a + n]); } };
    for (const k of [-1, 1]) {
      blob(rough ? 6 : 12, rough ? 3 : 7, EYE, HEAD, (u, v, w) => [k * 0.0345 + u * 0.0103, 0.6925 + v * 0.0103, -0.4885 + w * 0.0103]);
      // one that hangs, folded over at the top and laying on his cheek
      blob(rough ? 6 : 12, rough ? 4 : 9, n => n[0] * k < -0.1 ? INNER : OUTER, FLOP + (k > 0 ? 1 : 0), (u, v, w) => { const t = (1 - v) / 2, wide = 0.036 * Math.pow(Math.max(0, Math.sin(Math.min(1, 0.16 + t * 0.94) * Math.PI)), 0.6), out = 0.021 * Math.sin(Math.min(1, t * 1.7) * Math.PI / 2) - 0.006 * t; return [k * (0.05 + out + u * k * 0.0055), 0.738 - t * t * 0.098 - t * 0.012, -0.408 + w * wide - t * 0.026]; });
      // one that stands up
      blob(rough ? 6 : 12, rough ? 4 : 8, n => n[2] < -0.05 ? INNER : OUTER, PRICK + (k > 0 ? 1 : 0), (u, v, w) => { const t = (1 + v) / 2, wide = 0.031 * Math.pow(1 - t, 0.62) + 0.002; return [k * (0.041 + t * 0.013) + u * wide, 0.728 + t * 0.088, -0.412 + w * 0.005 - (u * u) * 0.018 * (1 - t) - t * 0.006]; });
    }
    if (!rough) blob(8, 7, LIP, TONGUE, (u, v, w) => { const t = (1 - v) / 2; return [u * 0.0125 * (1 - 0.25 * t), 0.6255 - 0.002 * t - 0.034 * Math.pow(Math.max(0, t - 0.55) / 0.45, 1.6) + w * 0.0028, -0.5 - 0.108 * Math.sin(t * Math.PI / 2)]; });
    // the collar goes wherever his neck is
    const n = rough ? 10 : 26, C = i => { const a = i / n * TAU, d = UPS.map((v, e) => v * Math.cos(a) + (e ? 0 : Math.sin(a))); let r = 0.03; while (skin(RING[0] + d[0] * r, RING[1] + d[1] * r, RING[2] + d[2] * r, rough ? 0.004 : 0) < 0 && r < 0.2) r += 0.001; return [d, r + 0.002]; }, prof = [[-0.0125, -0.004], [-0.0125, 0.0035], [0.0125, 0.0035], [0.0125, -0.004]], rows = [];
    for (let i = 0; i < n; i++) { const [d, r] = C(i); rows.push(prof.map(([h, o]) => add(RING.map((v, e) => v + d[e] * (r + o) + AX[e] * h), unit(d.map((v, e) => v + AX[e] * h * 30)), BAND, NECK))); }
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const a = rows[i], b = rows[(i + 1) % n]; T.push(a[j], b[j], a[j + 1], b[j], b[j + 1], a[j + 1]); }
    if (!rough) { const r = C(n / 2)[1], c = RING.map((v, e) => v - UPS[e] * (r + 0.004) - (e === 1 ? 0.016 : 0)); blob(10, 4, TAG, NECK, (u, v, w) => [c[0] + u * 0.0125, c[1] + w * 0.0125, c[2] + v * 0.0022]); }
    // the leash is a tube standing on its own out of x (how far along) and y, z (which side). the shader strings it up
    const L = rough ? 7 : 16, M = rough ? 3 : 5, rope = []; for (let i = 0; i <= L; i++) rope.push(Array.from({ length: M }, (_, j) => { const a = j / M * TAU; return add([i / L, Math.cos(a), Math.sin(a)], [0, 1, 0], ROPE, NECK); })); for (let i = 0; i < L; i++) for (let j = 0; j < M; j++) { const a = rope[i], b = rope[i + 1], q = (j + 1) % M; T.push(a[j], b[j], a[q], b[j], b[q], a[q]); }
  }

  // ---------------------------------------------------------------- drawing it
  const MAX = 24, W = B * 3, bones = new Float32Array(W * MAX * 4), CLIP = RING.map((v, e) => v + UPS[e] * 0.093); let tex = null, near = null, rough = null, dot = null, started = false;
  // iH is where the other end of the leash is, next to the dog, and how much it hangs. nothing if there's nobody on it
  const VERT = `
attribute vec4 skI, skW, iC, iH; attribute float tag, iR; attribute vec3 iA, iB, iK; varying vec3 vP, vA, vB, vK; varying vec4 vC; varying float vTag; uniform sampler2D uBones;
mat4 bone(float b) { int x = int(b + .5) * 3, y = int(iR + .5); vec4 r = texelFetch(uBones, ivec2(x, y), 0), s = texelFetch(uBones, ivec2(x + 1, y), 0), t = texelFetch(uBones, ivec2(x + 2, y), 0); return mat4(r.x, s.x, t.x, 0., r.y, s.y, t.y, 0., r.z, s.z, t.z, 0., r.w, s.w, t.w, 1.); }
mat4 skin() { return bone(skI.x) * skW.x + bone(skI.y) * skW.y + bone(skI.z) * skW.z + bone(skI.w) * skW.w; }
vec3 rope(out vec3 n) { vec3 a = (bone(1.) * vec4(${CLIP.map(v => v.toFixed(4))}, 1.)).xyz, d = iH.xyz - a, s = normalize(vec3(d.z, 0., -d.x) + vec3(1e-4, 0., 0.)), u = normalize(cross(s, d + vec3(0., 1e-4, 0.))); float t = position.x, on = step(.0001, iH.w); n = s * position.y + u * position.z; return a + (d * t - vec3(0., iH.w * 4. * t * (1. - t), 0.) + n * .006 * iC.w) * on; }`;
  const COAT = `
float h31(vec3 p) { p = fract(p * vec3(.1031, .103, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float fur(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.); return mix(mix(mix(h31(i), h31(i + e.yxx), f.x), mix(h31(i + e.xyx), h31(i + e.yyx), f.x), f.y), mix(mix(h31(i + e.xxy), h31(i + e.yxy), f.x), mix(h31(i + e.xyy), h31(i + e.yyy), f.x), f.y), f.z); }
vec3 coat() {
  vec3 p = vP, s = p + vC.y * 7.; float ax = abs(p.x), k = vC.x;
  if (vTag > .5 && vTag < 1.5) { vec2 q = vec2(ax - .0385, p.y - .6925); float r = length(q); return mix(vec3(.006), mix(vec3(.075, .03, .01), vC.z * vec3(.25, .38, .48), step(.01, vC.z)), smoothstep(.0048, .0056, r)) * smoothstep(.0092, .0074, r) + .55 * smoothstep(.0024, .0012, length(q - vec2(-.002, .0036))); }
  if (vTag > 1.5 && vTag < 2.5) return vec3(.55, .17, .17) * (1. - .35 * smoothstep(.002, .0, ax));
  if (vTag > 4.5 && vTag < 5.5) return vK * (.85 + .3 * step(.5, fract(p.x * 260.)));
  if (vTag > 5.5 && vTag < 6.5) return vec3(.62, .55, .4); if (vTag > 6.5) return vK * (.75 + .35 * step(.5, fract(p.x * 60.)));
  float n = fur(s * 14.), hair = fur(vec3(s.xy * 300., s.z * 85.)), wob = (n - .5), ear = step(2.5, vTag), body = 1. - ear;
  float legs = smoothstep(.34, .24, p.y), head = max(ear, smoothstep(-.4, -.44, p.z) * step(.52, p.y)), tail = smoothstep(.31, .35, p.z) * step(.33, p.y), snout = smoothstep(-.485, -.525, p.z) * body * step(.5, p.y), under = body * (1. - tail) * (1. - head) * smoothstep(.43, .33, p.y + wob * .05 - smoothstep(-.2, -.3, p.z) * .1);
  vec3 c = vA;
  if (k < .5) c = mix(vA, vB, max(max(under * .75, snout * .4), max(smoothstep(.06, .03, p.y) * .4, tail * smoothstep(.47, .38, p.y + (p.z - .4) * .6) * .7))) * (1. - .16 * ear);
  else if (k < 1.5) {
    float top = .47 - smoothstep(-.12, -.26, p.z) * -.03 + smoothstep(.14, .3, p.z) * .02, saddle = smoothstep(-.02, .03, p.y - top + wob * .045) * (1. - head) * smoothstep(-.37, -.3, p.z + wob * .05), face = max(snout, smoothstep(.022, .012, length(vec3(ax, p.yz) - vec3(.035, .693, -.49)) - .004));
    c = mix(vB, vA, clamp(max(max(saddle, face * .92), max(ear * .8, tail * smoothstep(.44, .5, p.y + (p.z - .3) * .75 + wob * .08) * .85)), 0., 1.)); c = mix(c, vB * 1.5, body * smoothstep(.36, .2, p.y) * .35);
  } else if (k < 2.5) {
    float saddle = smoothstep(-.012, .012, p.y - .435 + wob * .13 - smoothstep(.2, .3, p.z) * .04) * (1. - head) * smoothstep(-.3, -.26, p.z + wob * .08), white = max(max(smoothstep(.012, -.012, p.y - .27 + wob * .1), smoothstep(.47, .51, p.z)), max(smoothstep(.02, -.02, p.y - .4 + wob * .05) * smoothstep(-.17, -.22, p.z) * (1. - head), max(snout * smoothstep(.69, .67, p.y), smoothstep(.0105, .006, ax + wob * .006) * head * step(p.z, -.44))));
    white = max(white, smoothstep(.055, .035, ax) * smoothstep(-.24, -.28, p.z) * smoothstep(.56, .5, p.y) * (1. - head)) * body; c = mix(mix(vB, vA, saddle), vec3(.7, .67, .6), white);
    c = mix(c, vA, white * smoothstep(.74, .8, fur(s * 60.)) * .4);
  } else if (k < 3.5) {
    float white = max(smoothstep(.045, .03, ax + wob * .03) * smoothstep(-.235, -.265, p.z) * smoothstep(.55, .47, p.y + wob * .06) * (1. - head), max(smoothstep(.012, -.012, p.y - .05 - vC.y * .05 + wob * .06), smoothstep(.0095, .005, ax + wob * .008) * head * step(p.z, -.45) * step(.4, vC.y)));
    c = mix(vA * (1. + .25 * under), vB, white * body); c *= 1. - .3 * snout * (1. - white);
  } else if (k < 4.5) {
    float b = fur(s * 9.) * .62 + fur(s * 24.) * .38; c = mix(vA, vB, max(smoothstep(.53, .57, b), ear * .85)); c = mix(c, vec3(.3, .14, .05), body * max(smoothstep(.2, .11, p.y + wob * .06), snout * .6) * .85); c = mix(c, vec3(.62, .57, .5), body * smoothstep(.045, .03, ax) * smoothstep(-.24, -.27, p.z) * smoothstep(.52, .46, p.y) * (1. - head));
  } else {
    float tan_ = max(max(smoothstep(.15, .1, p.y + wob * .04), snout * smoothstep(.672, .66, p.y - (p.z + .52) * .1)), max(smoothstep(.0095, .0065, length(vec2(ax - .02, p.y - .716)) ) * step(p.z, -.45), smoothstep(.026, .018, length(vec2(ax - .042, (p.y - .4) * .8))) * smoothstep(-.25, -.28, p.z))); c = mix(vA, vB, tan_ * body);
  }
  if (vTag > 2.5 && vTag < 3.5) c = mix(c, vec3(.34, .17, .14), .42);
  if (body > .5) {
    vec3 q = vec3(ax, p.yz); float lid = smoothstep(.0165, .0125, length(q - vec3(.0365, .6925, -.4925))); c = mix(c, vec3(.02, .016, .014), lid * .88);
    float nose = smoothstep(.0175, .0155, length((p - vec3(0., .6695, -.612)) * vec3(.9, 1.05, .8))); c = mix(c, vec3(.022, .019, .018), nose); c *= 1. - .85 * nose * smoothstep(.0045, .003, length(q.xy - vec2(.0085, .6675)));
    float mouth = smoothstep(.0085, .006, abs(p.y - (.629 + (p.z + .5) * .075)) - .002) * step(p.z, -.468) * step(p.y, .64) * smoothstep(-.462, -.485, p.z) * smoothstep(-.606, -.6, p.z); c = mix(c, vec3(.035, .018, .017), mouth);
    c = mix(c, vec3(.03, .026, .024), smoothstep(.0065, .003, p.y) * .8);
  }
  return c * (.76 + .4 * hair) * (.88 + .24 * n);
}`;
  function dress(sh) { sh.uniforms.uBones = { value: tex }; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + VERT).replace("#include <beginnormal_vertex>", "vec3 ropeN = vec3(0.), ropeP = tag > 6.5 ? rope(ropeN) : ropeN; vec3 objectNormal = tag > 6.5 ? ropeN : mat3(skin()) * normal;").replace("#include <begin_vertex>", "vec3 transformed = tag > 6.5 ? ropeP : (skin() * vec4(position, 1.)).xyz; vP = position; vA = iA; vB = iB; vC = iC; vK = iK; vTag = tag;"); }
  const depthDress = sh => { dress(sh); sh.vertexShader = sh.vertexShader.replace("#include <beginnormal_vertex>", "").replace("vec3 transformed = tag > 6.5 ? ropeP", "vec3 ropeN, ropeP = tag > 6.5 ? rope(ropeN) : vec3(0.); vec3 transformed = tag > 6.5 ? ropeP"); };
  function init() {
    started = true; tex = new THREE.DataTexture(bones, W, MAX, THREE.RGBAFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
    const mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.78, side: THREE.DoubleSide }), { folk: 1, dog: 1 }), was = mat.onBeforeCompile, depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); depth.onBeforeCompile = depthDress;
    mat.onBeforeCompile = (sh, r) => { was(sh, r); dress(sh); sh.fragmentShader = sh.fragmentShader.replace("varying vec3 vTint;", "varying vec3 vP, vA, vB, vK; varying vec4 vC; varying float vTag;\n" + COAT).replace("diffuseColor.rgb *= vTint;", "diffuseColor.rgb = coat();").replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nif (vTag > .5 && vTag < 1.5) roughnessFactor = .34; else if (vTag > 1.5 && vTag < 2.5 || vP.z < -.607 && vTag < .5) roughnessFactor = .38; else if (vTag > 5.5 && vTag < 6.5) roughnessFactor = .3;"); };
    const wear = g => { const m = R3.inst(g, mat, MAX, [["iR", 1], ["iC", 4], ["iA", 3], ["iB", 3], ["iK", 3], ["iH", 4]]); m.customDepthMaterial = depth; return m; };
    R3.soon(mat, true); R3.soon(depth, true);
    THINGS.later(function* () { dot = wear(yield* grow([0.048, 0.034], 0.012)); dot.castShadow = false; rough = wear(yield* grow([0.034, 0.02], 0.004)); near = wear(yield* grow([0.023, 0.0115], 0)); });
  }

  // ---------------------------------------------------------------- how it's standing
  // hy: hips up. pi: nose up. np, ny: neck up and sideways. hp, hy2, tl: head on top of that. ja: mouth open. tp, ty, tw: tail up, sideways, and how much it curls. er: ears.
  // f and b: front and back feet, how far back they are and how high. fp, bp: feet folded
  const KEYS = ["dy", "pi", "ro", "np", "ny", "hp", "ht", "tl", "ja", "tp", "ty", "tw", "er", "f1", "g1", "f2", "g2", "fp1", "fp2", "b1", "c1", "b2", "c2", "bp1", "bp2", "bp"], NK = KEYS.length, I = Object.fromEntries(KEYS.map((k, i) => [k, i])), pose = o => Float32Array.from(KEYS, k => o[k] || 0);
  const POSE = { stand: pose({}), sit: pose({ dy: -0.175, pi: 0.56, np: -0.22, hp: -0.3, tp: -0.62, tw: 0.1, b1: -0.115, b2: -0.115, c1: -0.093, c2: -0.093, bp: 1.12, f1: 0.01, f2: 0.01 }), sniff: pose({ np: -1.12, hp: -0.12, pi: -0.07, dy: -0.012, tp: 0.15 }) };
  const D = new Float32Array(NK), R = Array.from({ length: B }, () => new Float32Array(9)), Q = J.map(() => [0, 0, 0]);
  const LEGS = [["f1", "g1", "fp1", -1], ["f2", "g2", "fp2", -1], ["b1", "c1", "bp1", 1], ["b2", "c2", "bp2", 1]].map(([a, b, p, s], i) => { const q = LEG + i * 3, d = (m, n) => [J[n][1] - J[m][1], J[n][2] - J[m][2]], A = d(q, q + 1), C = d(q + 1, q + 2); return { q, a: I[a], b: I[b], p: I[p], s, l1: Math.hypot(...A), l2: Math.hypot(...C), t1: Math.atan2(A[1], A[0]), t2: Math.atan2(C[1], C[0]), z: J[q + 2][2] - J[q][2], y: J[q + 2][1] }; });
  // turned around y, then x, then z, on top of whatever it hangs from
  function turn(o, p, y, x, z = 0) { const cy = Math.cos(y), sy = Math.sin(y), cx = Math.cos(x), sx = Math.sin(x), cz = Math.cos(z), sz = Math.sin(z), l = [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx, cx * sz, cx * cz, -sx, -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx]; if (!p) return o.set(l); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = p[r * 3] * l[c] + p[r * 3 + 1] * l[3 + c] + p[r * 3 + 2] * l[6 + c]; }
  // how big every bone is on this kind of dog
  for (const k in BREEDS) {
    const b = BREEDS[k], S = b.S = Array.from({ length: B }, () => [1, 1, 1]), t = b.bone || 1, l = b.leg = b.leg || 1, h = b.head || [1, 1, 1], e = Math.abs(b.ear), w = (b.tail || [1, 1]); b.name = k; S[BODY] = b.body || S[BODY]; S[NECK] = b.neck || S[NECK]; S[HEAD] = h; const sn = b.snout || [1, 1, 1]; for (const i of [SNOUT, JAW, TONGUE]) S[i] = sn.map((v, i) => v * h[i]);
    for (let i = 0; i < 3; i++) S[TAIL + i] = [w[0], (w[0] + w[1]) / 2, w[1]]; for (let i = 0; i < 4; i++) { const q = LEG + i * 3; S[q] = [t, l, t]; S[q + 1] = [t, l, t]; S[q + 2] = [t, l, Math.max(l, t * 0.9)]; } for (const i of [0, 1]) { S[FLOP + i] = b.ear > 0 ? [h[0], h[1] * e, h[2] * (0.5 + e / 2)] : [0, 0, 0]; S[PRICK + i] = b.ear < 0 ? [h[0] * e, h[1] * e, h[2]] : [0, 0, 0]; }
  }
  const joint = (i, S) => { const p = PAR[i], m = R[p], s = S[p], x = (J[i][0] - J[p][0]) * s[0], y = (J[i][1] - J[p][1]) * s[1], z = (J[i][2] - J[p][2]) * s[2]; for (let r = 0; r < 3; r++) Q[i][r] = Q[p][r] + m[r * 3] * x + m[r * 3 + 1] * y + m[r * 3 + 2] * z; };
  function bend(row, P, b) {
    const g = k => P[I[k]], S = b.S, l = b.leg, hang = (i, y, x, z = 0) => { joint(i, S); turn(R[i], R[PAR[i]], y, x, z); };
    Q[0][0] = 0; Q[0][1] = J[LEG + 6][1] * l - (J[LEG + 6][1] - J[0][1]) * S[0][1] + g("dy") * l; Q[0][2] = 0; turn(R[0], null, 0, g("pi"), g("ro"));
    hang(NECK, g("ny"), g("np") - g("pi")); hang(HEAD, g("ht"), g("hp"), g("tl")); hang(SNOUT, 0, 0); hang(JAW, 0, 0.13 - g("ja")); hang(TONGUE, 0, 0); S[TONGUE][2] = g("ja") > 0.06 ? S[JAW][2] * clamp((g("ja") - 0.06) * 14, 0.01, 1) : 0.01;
    hang(TAIL, 0, -g("tp")); turn(TM, R[TAIL], g("ty"), 0); R[TAIL].set(TM); hang(TAIL + 1, g("ty") * 0.55, -g("tw")); hang(TAIL + 2, g("ty") * 0.7, -g("tw") * 1.2);
    for (const i of [0, 1]) { const k = i ? 1 : -1; hang(FLOP + i, 0, g("er") * 0.6, k * Math.max(0, -g("er")) * 0.8); hang(PRICK + i, -k * 0.35, g("er") * 0.5, 0); }
    for (const L of LEGS) {      // the feet go where they're told and the knees work it out
      const q = L.q; joint(q, S); const s = Q[q], l1 = L.l1 * l, l2 = L.l2 * l, y = L.y * l + P[L.b] * l - s[1], z = (L.z + P[L.a]) * l, d = clamp(Math.hypot(y, z), Math.abs(l1 - l2) + 0.002, l1 + l2 - 0.0005), to = Math.atan2(z, y), a1 = to + L.s * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), a2 = Math.atan2(Math.sin(to) * d - Math.sin(a1) * l1, Math.cos(to) * d - Math.cos(a1) * l1);
      turn(R[q], null, 0, a1 - L.t1); turn(R[q + 1], null, 0, a2 - L.t2); joint(q + 1, S); joint(q + 2, S); turn(R[q + 2], null, 0, P[L.p] + (L.s > 0 ? g("bp") : 0));
    }
    const o = row * W * 4; for (let b = 0; b < B; b++) { const m = R[b], j = J[b], s = S[b], k = o + b * 12; for (let r = 0; r < 3; r++) { const x = m[r * 3] * s[0], y = m[r * 3 + 1] * s[1], z = m[r * 3 + 2] * s[2]; bones[k + r * 4] = x; bones[k + r * 4 + 1] = y; bones[k + r * 4 + 2] = z; bones[k + r * 4 + 3] = Q[b][r] - x * j[0] - y * j[1] - z * j[2]; } }
  }
  const TM = new Float32Array(9), GAITS = { walk: [0, 0.5, 0.75, 0.25], trot: [0, 0.5, 0.5, 0], run: [0, 0.14, 0.58, 0.7] };
  // where every part is headed right now. dt later it's most of the way there
  function shape(d, dt) {
    const b = d.b, now = U.uT.value + d.seed * 40, going = d.v > 0.12, H = 0.47 * b.leg * b.s, hard = d.v / Math.sqrt(9.8 * H), run = clamp((hard - 1.15) / 0.5, 0, 1); D.set(POSE[going ? "stand" : d.act]); const t = Math.sin(now * 1.3);
    if (going) {
      const on = lerp(0.62, 0.34, clamp((hard - 0.3) / 1.1, 0, 1)), st = lerp(0.095, 0.142, clamp(hard / 1.2, 0, 1)) * Math.min(1, d.v * 2.5), G = run > 0.5 ? GAITS.run : hard > 0.42 ? GAITS.trot : GAITS.walk; d.g = G; d.on = on; d.ph = (d.ph + d.v / (b.s * b.leg) * dt / (st * 2 / on)) % 1;
      LEGS.forEach((L, i) => { const u = (d.ph + G[i]) % 1, k = u < on ? u / on : (u - on) / (1 - on), up = Math.sin(k * Math.PI); D[L.a] += u < on ? lerp(-st, st, k) : lerp(st, -st, k * k * (3 - 2 * k)); if (u >= on) { D[L.b] += up * lerp(0.05, 0.095, run); D[L.p] += (i < 2 ? 1.15 : 0.75) * Math.sin(Math.min(1, k * 1.25) * Math.PI); } else if (k > 0.75) { const e = (k - 0.75) * 4; D[L.p] += e * 0.35; D[L.b] += e * 0.01; } });
      const c = Math.sin(d.ph * TAU * 2), f = Math.sin(d.ph * TAU); D[I.dy] += -0.012 - 0.022 * clamp(hard, 0, 1) + (run > 0.5 ? f * 0.03 : c * 0.009); D[I.pi] += run > 0.5 ? f * 0.13 : 0; D[I.ro] += f * 0.02; D[I.np] += -0.16 - run * 0.2 + c * 0.03; D[I.hp] += 0.1 - c * 0.04; D[I.er] += run * -0.8 + c * 0.12; D[I.ny] += d.turn * -0.5; D[I.ja] += 0.13 + 0.02 * Math.sin(now * 17);
      if (d.act === "sniff" && run < 0.1) { D[I.np] += -0.85; D[I.ny] += Math.sin(now * 3) * 0.16; D[I.ja] = 0; }
    } else if (d.act === "sniff") { D[I.ny] += Math.sin(now * 2.2) * 0.3; D[I.hp] += Math.sin(now * 9) * 0.03; } else { D[I.ny] += d.look * 0.5; D[I.ht] += d.look * 0.5; D[I.hp] += t * 0.04; D[I.tl] += Math.max(0, Math.sin(now * 0.37) - 0.7) * 1.1; D[I.ja] += (Math.sin(now * 0.21) > -0.3 ? 0.15 : 0) * (1 + 0.12 * Math.sin(now * 19)); }
    const glad = d.act === "sniff" ? 0.35 : 1; D[I.tp] += (b.up || 0) * (d.act === "sit" && !going ? 0 : 1); D[I.tw] += (b.up || 0) * 0.32 + 0.12; D[I.ty] += Math.sin(now * lerp(7, 13, d.nice)) * lerp(0.2, 0.55, d.nice) * glad; D[I.er] += Math.max(0, Math.sin(now * 0.9) - 0.96) * 5;
    const k = 1 - Math.exp(-dt * (going ? 22 : 6)); d.up = going ? Math.min(1, (d.up || 0) + dt * 4) : 0; const f = Math.max(k, d.up); for (let i = 0; i < NK; i++) d.P[i] += (D[i] - d.P[i]) * (i < I.f1 ? k : f);      // once it's going the paws can't lag, or they'd skate
  }

  // ---------------------------------------------------------------- what it's up to
  const KIN = Object.values(BREEDS), SUM = KIN.reduce((n, b) => n + b.odds, 0), out = [];
  function meet(d) {      // which one it is. npc.js only says that there is one, and rolls the dice
    let r = d.roll * SUM, i = 0; while (i < KIN.length - 1 && (r -= KIN[i].odds) > 0) i++; const b = KIN[i], q = (d.roll * 9973) % 1, w = (d.roll * 6151) % 1; d.b = b; d.coat = b.coats[q * b.coats.length | 0]; d.collar = COLLARS[w * COLLARS.length | 0]; d.seed = (d.roll * 3571) % 1; d.nice = d.seed;
    Object.assign(d, { v: 0, turn: 0, ph: d.seed, act: "stand", t: 0, look: 0, slack: 0.2, P: Float32Array.from(POSE.stand), hand: null });
  }
  // the hand on the other end, from people.js once it knows where the arm ended up
  function hold(d, x, y, z) { (d.hand = d.hand || [0, 0, 0])[0] = x; d.hand[1] = y; d.hand[2] = z; }
  function heel(p, d, dt) {
    const fx = Math.sin(p.a), fy = -Math.cos(p.a), now = U.uT.value + d.seed * 40, wide = 0.42 + 0.16 * d.b.s, down = p.down, ahead = down ? 0 : 0.55 + Math.sin(now * 0.31) * 0.4; let tx = p.x - fy * wide + fx * ahead, ty = p.y + fx * wide + fy * ahead; if (buildingAt(tx, ty)) { tx = p.x + fy * wide + fx * ahead; ty = p.y - fx * wide + fy * ahead; if (buildingAt(tx, ty)) { tx = p.x + fx * 0.8; ty = p.y + fy * 0.8; } }      // a wall on that side, so it walks on the other one
    if (d.x === undefined || Math.hypot(tx - d.x, ty - d.y) > 7) { d.x = tx; d.y = ty; d.a = p.a; d.z = p.z || 0; }
    const vx = (p.x - (d.px ?? p.x)) / dt, vy = (p.y - (d.py ?? p.y)) / dt, pv = Math.min(6, Math.hypot(vx, vy)); d.px = p.x; d.py = p.y;
    const dx = tx - d.x, dy = ty - d.y, gap = Math.hypot(dx, dy), go = pv > 0.25 || gap > (d.v > 0.12 ? 0.25 : 0.7), lead = pv > 0.25 ? 1.3 : 0, gx = dx + fx * lead, gy = dy + fy * lead, along = dx * fx + dy * fy, want = !go ? 0 : pv > 0.25 ? clamp(pv + along * 1.3, 0, 6.5) : clamp(gap * 2, 0.5, 4);
    d.v += clamp(want - d.v, -dt * 9, dt * 7); if (!go && d.v < 0.12) d.v = 0; let off = 0; if (go && Math.hypot(gx, gy) > 0.05) { off = angDiff(Math.atan2(gx, -gy), d.a); const s = clamp(off * 6, -4.5, 4.5) * dt; d.a += Math.abs(s) > Math.abs(off) ? off : s; } d.turn += (clamp(off, -1, 1) - d.turn) * Math.min(1, dt * 5);
    const k = d.v * clamp(1.3 - Math.abs(off), 0.15, 1) * dt; const ox = d.x, oy = d.y; d.x += Math.sin(d.a) * k; d.y -= Math.cos(d.a) * k;
    // cutting a corner. slide along the wall, and if it's already in there it comes back out to its person
    if (buildingAt(d.x, d.y)) { if (!buildingAt(d.x, oy)) d.y = oy; else if (!buildingAt(ox, d.y)) d.x = ox; else if (!buildingAt(p.x, p.y)) { const t = Math.min(1, dt * 8); d.x = ox + (p.x - ox) * t; d.y = oy + (p.y - oy) * t; } }
    // it doesn't stand in its own person, and it gets out of the way of cars
    { const ex = d.x - p.x, ey = d.y - p.y, e = Math.hypot(ex, ey) || 1, r = 0.3 + 0.14 * d.b.s; if (e < r && !down) { d.x += ex / e * (r - e); d.y += ey / e * (r - e); } } if (!car.isPed && Math.abs(car.x - d.x) < 7 && Math.abs(car.y - d.y) < 7) { const h = BUMP.round(d.x, d.y, 0.35, BUMP.carBox(car)); if (h && Math.abs((car.z || 0) - (d.z || 0)) < 1.6) { d.x += h[0] * h[2]; d.y += h[1] * h[2]; d.v = 0; if (Math.hypot(car.vx, car.vy) > 3) SFX.bark(d); } }
    if ((d.t -= dt) < 0) { const r = Math.random(); d.t = rand(2, 6); d.act = d.v > 0.12 ? (r < 0.22 && pv < 2 ? "sniff" : "stand") : down || r < 0.62 ? "sit" : r < 0.8 ? "sniff" : "stand"; if (pv < 0.25 && r > 0.97) SFX.bark(d); } if (d.v > 0.12 && d.act === "sit") d.act = "stand"; if (pv > 2) d.act = "stand";
    const o = GAME.player || car, od = Math.hypot(o.x - d.x, o.y - d.y), who = od < 6 ? o : p, to = angDiff(Math.atan2(who.x - d.x, d.y - who.y), d.a); d.look += ((Math.abs(to) < 2.3 ? -clamp(to, -1.25, 1.25) : 0) - d.look) * Math.min(1, dt * 3);
    d.z += ((p.z || 0) + footing(d.x, d.y, p.z || 0, 0.045) - d.z) * Math.min(1, dt * 12);
  }
  let last = 0; const list = [];
  // after the people, because it needs their hands
  function draw(people, cam, small) {
    if (!started) init(); if (!near) return; near.count = rough.count = dot.count = 0; out.length = list.length = 0; const now = U.uT.value, dt = clamp(now - last, 0, 0.1); last = now;
    for (const p of people) { const d = p.dog; if (!d) continue; if (!d.b) meet(d); if (dt > 0 || d.x === undefined) { if (!d.stay) heel(p, d, dt || 0.016); shape(d, dt || 0.016); } out.push(d); if (p.hidden) continue; d.m = Math.hypot(d.x - cam.x, d.y - cam.z, (d.z || 0) - cam.y); if (d.m < 170) list.push(d); }
    list.sort((a, b) => a.m - b.m); if (list.length > MAX) list.length = MAX;
    list.forEach((d, i) => {
      const b = d.b, s = b.s, q = d.m / (0.5 + s * 0.5) / (small ? 0.65 : 1); bend(i, d.P, b); const m = q < 8.5 ? near : q < 26 ? rough : dot, n = m.count++, A = m.A, c = d.coat; R3.place(m, n, d.x, d.y, d.z, d.a, 0, 0, s); A.iR.setX(n, i); A.iC.setXYZW(n, c[0], d.seed, c[0] === 4 && d.seed > 0.4 ? 1 : 0, 1 / s); A.iA.setXYZ(n, ...c[1]); A.iB.setXYZ(n, ...c[2]); const k = hex(d.collar); A.iK.setXYZ(n, k[0], k[1], k[2]);
      if (d.hand && Math.hypot(d.hand[0] - d.x, d.hand[1] - d.y) < 3.2) { const x = d.hand[0] - d.x, y = d.hand[1] - d.y, u = Math.sin(d.a), v = Math.cos(d.a), l = Math.hypot(x, y, d.hand[2] - d.z - 0.55 * s), sag = Math.max(0.03, Math.sqrt(Math.max(0, 1.75 * 1.75 - l * l)) * 0.2); A.iH.setXYZW(n, (x * v + y * u) / s, (d.hand[2] - d.z) / s, -(x * u - y * v) / s, Math.min(sag, (0.55 * s + 0.35) * 0.5) / s); } else A.iH.setXYZW(n, 0, 0, 0, 0); d.hand = null;
    });
    if (list.length) tex.needsUpdate = true; R3.done(near); R3.done(rough); R3.done(dot);
  }
  // for tools/dogcheck.js: how much the worst paw slides while it's down, next to how fast the dog's going
  function paws(b, v) {
    const d = { roll: 0.5, stay: 1 }, at = q => { const o = q * 12, j = J[q], s = b.s; return [bones[o + 4] * j[0] + bones[o + 5] * (j[1] - 0.1) + bones[o + 6] * j[2] + bones[o + 7], bones[o + 8] * j[0] + bones[o + 9] * (j[1] - 0.1) + bones[o + 10] * j[2] + bones[o + 11]].map(e => e * s); }; meet(d); d.b = b; d.v = v; let n = 0, sum = 0, was = null; const dt = 1 / 60;
    for (let i = 0; i < 240; i++) { shape(d, dt); bend(0, d.P, b); const now = LEGS.map((L, k) => [(d.ph + d.g[k]) % 1 < d.on * 0.72, ...at(L.q + 2)]); if (was && i > 60) now.forEach((p, k) => { if (p[0] && was[k][0]) { sum += Math.abs((p[2] - was[k][2]) / dt - v); n++; } }); was = now; } return n ? sum / n / v : 0;
  }
  const HEX = new Map(), hex = c => { let v = HEX.get(c); if (!v) { const q = new THREE.Color(c); HEX.set(c, v = [q.r, q.g, q.b]); } return v; };
  return { BREEDS, POSE, draw, hold, meet, paws, out, get meshes() { return [near, rough, dot]; }, get ready() { return !!near; } };
})();
