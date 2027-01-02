// beards and long hair for people somebody made up (looks.js). parts.js asks for one and puts it on them.
// no two heads in town are the same shape, so nothing's shared: each one gets grown on the head it's for. it feels its way around that head first, then lays the hair a little off of whatever it found.
// everything's in meters from between the eyes on that body: x is across, y is up, z is ahead. a spot on a head is how far around it is (0 is the nose, half a turn is the back) and how high.
"use strict";
const GROW = (() => {
  const Q = 12000, R = Math.PI / 180, heads = new Map(), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // mouth and chin, how far under the eyes. the rest are the same face at different sizes
  const FACE = { gym: [-0.066, -0.121], dad: [-0.064, -0.13], polo: [-0.066, -0.127], tank: [-0.069, -0.115], jeans: [-0.064, -0.117], skirt: [-0.071, -0.12] };
  // ---------------------------------------------------------------- the head it goes on
  // the farthest thing out from o along d, in a pile of triangles. or the first one.
  // a head of hair asks this thousands of times and it used to go through every triangle every time. that was most of the freezing on phones while the people folks made got ready.
  // so the triangles get boxed up, half and half till there's eight or less in a box, and it only opens the boxes the line goes through
  function probe(T) {
    const n = T.length, K = new Float64Array(n * 11), ids = Array.from(T, (_, i) => i), box = [], kids = [], LOW = (i, e) => Math.min(K[i * 11 + e], K[i * 11 + 3 + e], K[i * 11 + 6 + e]), TOP = (i, e) => Math.max(K[i * 11 + e], K[i * 11 + 3 + e], K[i * 11 + 6 + e]);
    for (let i = 0; i < n; i++) { const t = T[i]; for (let e = 0; e < 9; e++) K[i * 11 + e] = t[e]; K[i * 11 + 9] = Math.min(t[1], t[4], t[7]) - 1e-4; K[i * 11 + 10] = Math.max(t[1], t[4], t[7]) + 1e-4; }
    const order = [], pack = l => {
      const me = kids.length, b = [9, 9, 9, -9, -9, -9]; kids.push(0, 0); for (const i of l) for (let e = 0; e < 3; e++) { b[e] = Math.min(b[e], LOW(i, e)); b[e + 3] = Math.max(b[e + 3], TOP(i, e)); } const w = [0, 1, 2].map(e => b[e + 3] - b[e]); for (let e = 0; e < 3; e++) box.push(b[e] - w[e] * 0.01 - 1e-4); for (let e = 0; e < 3; e++) box.push(b[e + 3] + w[e] * 0.01 + 1e-4);      // a little big, because the test below lets you miss by a hair
      if (l.length <= 8) { kids[me] = -1 - order.length; kids[me + 1] = l.length; order.push(...l); return me / 2; } const e = w.indexOf(Math.max(...w)); l.sort((a, c) => LOW(a, e) + TOP(a, e) - LOW(c, e) - TOP(c, e)); const h = l.length >> 1, a = pack(l.slice(0, h)), c = pack(l.slice(h)); kids[me] = a; kids[me + 1] = c; return me / 2;
    }; if (n) pack(ids); const B = Float64Array.from(box), N = Int32Array.from(kids), L = Int32Array.from(order), todo = new Int32Array(64);
    return (o, d, first = 0) => {
      let far = first ? 9 : 0, top = 0; if (!n) return far; const ox = o[0], oy = o[1], oz = o[2], dx = d[0], dy = d[1], dz = d[2], flat = dy === 0, O = [ox, oy, oz], D_ = [dx, dy, dz]; todo[top++] = 0;
      while (top) {
        const q = todo[--top]; let a0 = -1e-3, a1 = 1e9; for (let e = 0; e < 3; e++) { const lo = B[q * 6 + e] - O[e], hi = B[q * 6 + 3 + e] - O[e], k = D_[e]; if (Math.abs(k) < 1e-12) { if (lo > 0 || hi < 0) { a1 = -1; break; } } else { const u = lo / k, v = hi / k; a0 = Math.max(a0, Math.min(u, v)); a1 = Math.min(a1, Math.max(u, v)); } }
        if (a1 < a0 || (first ? a0 > far : a1 < far)) continue; if (N[q * 2] >= 0) { todo[top++] = N[q * 2]; todo[top++] = N[q * 2 + 1]; continue; }
        for (let i = -1 - N[q * 2], end = i + N[q * 2 + 1]; i < end; i++) {
          const t = L[i] * 11; if (flat && (oy < K[t + 9] || oy > K[t + 10])) continue; const e1x = K[t + 3] - K[t], e1y = K[t + 4] - K[t + 1], e1z = K[t + 5] - K[t + 2], e2x = K[t + 6] - K[t], e2y = K[t + 7] - K[t + 1], e2z = K[t + 8] - K[t + 2], px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, D = e1x * px + e1y * py + e1z * pz; if (Math.abs(D) < 1e-10) continue;
          const a = ox - K[t], b = oy - K[t + 1], c = oz - K[t + 2], v = (a * px + b * py + c * pz) / D; if (v < -1e-3 || v > 1.001) continue; const qx = b * e1z - c * e1y, qy = c * e1x - a * e1z, qz = a * e1y - b * e1x, w = (dx * qx + dy * qy + dz * qz) / D; if (w < -1e-3 || v + w > 1.001) continue; const at = (e2x * qx + e2y * qy + e2z * qz) / D; far = first ? at > 0.01 ? Math.min(far, at) : far : Math.max(far, at);
        }
      } return far;
    };
  }
  function feel(n) {
    let h = heads.get(n); if (h) return h; const b = LOOKS.named(n), other = !!b.who, P = FOLK.find(b.who || n); LOOKS.sort(P); const A = P.m[0].geometry.attributes, X = P.m[0].geometry.index.array, p = A.position.array, u = A.uv.array, G = A.grp.array, I = A.skI.array, W = A.skW.array, [ey, ez, k] = b.head, own = !!P.dye && !other, s = own ? 1 : Array.isArray(k) ? k[1] : k, T = [];
    const arm = i => { let w = 0; for (let e = 0; e < 4; e++) if (I[i * 4 + e] > 6 && I[i * 4 + e] !== 11 && I[i * 4 + e] < 16) w += W[i * 4 + e]; return w > 90; }, ok = i => G[i] < 3 && p[i * 3 + 1] / Q > ey - 0.5 && !arm(i) && (own || other || G[i] || u[i * 2] < 0.719 * 65535 || u[i * 2 + 1] < 0.5 * 65535);
    for (let t = 0; t < X.length; t += 3) { const a = X[t], q = X[t + 1], c = X[t + 2]; if (ok(a) && ok(q) && ok(c) && !(other && Math.max(...[a, q, c].map(i => G[i] > 2 || A.gk.array[i * 4 + 3] === 2 || A.gk.array[i * 4 + 2] > 128 ? 1 : p[i * 3 + 1] / Q - ey + 0.4 * (p[i * 3 + 2] / Q - ez + 0.1) - b.cut_)) > 0)) T.push([a, q, c].flatMap(i => [p[i * 3] / Q, p[i * 3 + 1] / Q - ey, p[i * 3 + 2] / Q - ez])); }
    if (other) { const k = FACES.skull(b.look); for (let t = 0; t < k.X.length; t += 3) if (!k.eye[k.X[t]]) T.push([0, 1, 2].flatMap(e => { const i = k.X[t + e] * 3; return [k.p[i] / Q, k.p[i + 1] / Q - ey, k.p[i + 2] / Q - ez]; })); }
    const f = FACE[n] || [-0.0715 * s, -0.123 * s];
    const hit = probe(T);
    const C = [0, 0.012 * s, -0.085 * s], ring = new Map(), ball = (a, e) => { const c = Math.cos(e), d = [Math.sin(a) * c, Math.sin(e), Math.cos(a) * c]; return [d, hit(C, d)]; };
    h = { n, s, own, hit, deep: (x, y) => hit([x, y, C[2]], [0, 0, -1]), lid: (b.own || "").includes("hat"), mouth: f[0], chin: f[1], C, ball, out: (a, y) => { const key = Math.round(a * 500) + "," + Math.round(y * 2000); let r = ring.get(key); if (r === undefined) ring.set(key, r = hit([0, y, C[2]], [Math.sin(a), 0, Math.cos(a)])); return r; } }; 
    // the chin's wherever the face quits and turns under. a guess isn't good enough, some of them it's an inch higher
    { let y = h.mouth - 0.022 * s, m = 0; for (; y > -0.15; y -= 0.001) { const r = h.out(0, y); m = Math.max(m, r); if (r < m - 0.012) break; } h.chin = y; }
    heads.set(n, h); return h;
  }

  // ---------------------------------------------------------------- beards. S is a pile from locks.js, and to(i, j) in a sheet says where, 0 to 1 both ways, and j runs down the hair
  const rough = i => (Math.sin(i * 12.9898 + 4.1) * 43758.5453 % 1 + 1) % 1, on = (h, a, y, r) => [Math.sin(a) * r, y, h.C[2] + Math.cos(a) * r];

  // a thin layer in that shape, and then n short locks laid over it. run(i, j) starts one there and says where it goes from 0 to 1
  function fur(h, S, far, to, nu, nv, wide, n, run, w = 0.0048) {
    S.sheet(nu, nv, to, -wide, 0, 1, far ? 0 : 1, (i, j) => [0.8, ss(0, 0.16, j) * ss(0, 0.09, Math.min(i, 1 - i)), 0.5]); if (far) n = Math.ceil(n / 6);
    for (let e = 0; e < n; e++) { const i = 0.02 + 0.96 * rough(e * 3 + 1), f = run(i, 0.9 * rough(e * 3 + 2) ** 1.1, e), pts = [], K = far ? 2 : 4, up = 0.0008 + 0.0022 * rough(e + 77); for (let k = 0; k <= K; k++) { const [a, b] = f(k / K), p = to(a, b, a * nu + e * 7, b * nv), o = S.out(p); pts.push(p.map((v, m) => v + o[m] * (up + 0.002 * (k / K) ** 2) * h.s)); } S.lock(pts, () => w * h.s * (far ? 2 : 1), 3, 0.82 + 0.4 * rough(e + 31), (rough(e + 9) - 0.5) * 0.5, { root: 0.9, soft: 0.25 }); }
  }

  // cheeks and jaw, ear to ear, with room for the mouth, then however long it hangs. wide is how far around, long is how far under the chin, fat is how far off the chin
  function beard(h, S, far, wide, long, fat) {
    const s = h.s, m = h.mouth, c = h.chin, nu = far ? 14 : 44, top = a => { const d = Math.abs(a) / R; return m + s * (-0.0105 + (wide < 30 ? 0.006 : 0.02) * ss(8, 27, d) + 0.03 * ss(42, 74, d) + (wide > 60 ? 0.055 * ss(76, 90, d) : 0)); }, jaw = a => { const d = Math.abs(a) / R; return c + s * (0.006 + 0.04 * ss(34, 88, d)); }, A = far ? 5 : 9, B = far ? 4 : 8;
    const to = (i, j, ii, jj) => {
      const a = (i * 2 - 1) * wide * R, d = Math.abs(i * 2 - 1), front = 1 - ss(0.15, 0.95, d), side = 1 - ss(0.8, 1, d) * 0.75, y0 = top(a), y1 = jaw(a), thick = s * (0.004 + (fat - 0.004) * front) * side;
      if (jj <= A) { const v = jj / A, y = lerp(y0, y1, v), r = h.out(a, y); return on(h, a, y, r + 0.0015 + thick * Math.sin(Math.min(1, v * 1.15) * Math.PI / 2)); }
      // under the jaw it comes back in toward the neck
      const v = (jj - A) / B, r1 = h.out(a, y1) + 0.0015 + thick, L = s * (0.012 + long * (0.12 + 0.88 * front)) * (0.86 + 0.24 * rough(ii)) * side, neck = Math.min(r1 - 0.012, lerp(r1, h.out(a, y1 - 0.03), long > 0.05 ? 0.8 - 0.45 * front : 0.8)), x = Math.sin(v * Math.PI * 0.62) / Math.sin(Math.PI * 0.62); return on(h, a * (1 - 0.35 * v * Math.min(1, long * 14)), y1 - L * Math.min(1, x), lerp(r1 + thick * 0.35 * Math.sin(v * Math.PI), neck, v ** 2.2));
    };
    fur(h, S, far, to, nu, A + B, wide / 28, wide < 30 ? 260 : 760, (i, j, n) => { const L = 0.2 + 0.16 * rough(n + 3); return k => [i + (0.5 - i) * 0.05 * k, Math.min(1, j + L * k)]; });
  }
  function mustache(h, S, far, fat, drop) {
    const s = h.s, m = h.mouth; fur(h, S, far, (i, j) => { const q = i * 2 - 1, d = Math.abs(q), a = q * 31 * R, hi = m + s * (0.0175 - 0.008 * d * d - drop * 0.8 * ss(0.45, 1, d)), lo = hi - s * 0.0165 * (1 - 0.8 * ss(0.6, 1, d)) - s * drop * 0.35 * ss(0.2, 0.6, d), y = lerp(hi, lo, j); return on(h, a, y, h.out(a, y) + 0.003 + s * fat * Math.sin(Math.min(1, 0.12 + j * 0.95) * Math.PI * 0.86) * (1 - 0.65 * d ** 4) * (1 - 0.22 * Math.exp(-((q / 0.09) ** 2)))); }, far ? 8 : 22, far ? 3 : 6, 1.6, 240, (i, j, n) => { const g = i < 0.5 ? -1 : 1, L = 0.12 + 0.1 * rough(n + 3); return k => [clamp(i + g * L * k, 0, 1), Math.min(1, j * 0.75 + 0.45 * k)]; }, 0.0032);
  }

  const BEARD = { beard(h, S, f) { beard(h, S, f, h.own ? 84 : 93, 0.012, 0.013); mustache(h, S, f, 0.0085, 0.014); }, "big beard"(h, S, f) { beard(h, S, f, h.own ? 85 : 95, 0.1, 0.024); mustache(h, S, f, 0.0115, 0.02); }, goatee(h, S, f) { beard(h, S, f, 27, 0.008, 0.01); mustache(h, S, f, 0.007, 0.014); }, mustache(h, S, f) { mustache(h, S, f, 0.008, 0.008); }, chin(h, S, f) { beard(h, S, f, 13, 0.002, 0.007); } };      // chin is the guy in namer.js, it's not on the make page
  // hair for one body. brim is how high the bottom of their hat is, if they've got one on
  // under a hat it lays down flat on the skull instead. from the hat up it goes under the skin, so none of it comes through the hat
  function flat(h, v, brim) { const k = clamp((v[1] - brim + 0.03) / 0.02, 0, 1); if (!k) return; const d = v.map((q, e) => q - h.C[e]), l = Math.hypot(...d), s = h.ball(Math.atan2(d[0], d[2]), Math.asin(clamp(d[1] / l, -1, 1)))[1] + 0.003, y = h.C[1] + d[1] * Math.min(1, s / l), r = s - 0.008 * Math.max(clamp((y - brim - 0.004) / 0.012, 0, 1), 0); if (l > r) for (let e = 0; e < 3; e++) v[e] += d[e] * (r / l - 1) * k; }
  function grow(n, style, far, brim) { const h = feel(n); if (LOCKS.has(style)) return LOCKS.cut(h, style, !!far, brim, v => flat(h, v, brim)); const S = LOCKS.pile(h, !!far); BEARD[style](h, S, !!far); return [S.done(), LOCKS.picture()]; }
  return { grow, has: n => LOCKS.has(n) || n in BEARD, feel, probe };
})();
