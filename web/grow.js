// beards and long hair for people somebody made up (looks.js). parts.js asks for one and puts it on them.
// no two heads in town are the same shape, so nothing's shared: each one gets grown on the head it's for. it feels its way around that head first, then lays the hair a little off of whatever it found.
// everything's in meters from between the eyes on that body: x is across, y is up, z is ahead. a spot on a head is how far around it is (0 is the nose, half a turn is the back) and how high.
"use strict";
const GROW = (() => {
  const Q = 12000, R = Math.PI / 180, heads = new Map(), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // mouth and chin, how far under the eyes. the rest are the same face at different sizes
  const FACE = { gym: [-0.066, -0.121], dad: [-0.064, -0.13], polo: [-0.066, -0.127], tank: [-0.069, -0.115], jeans: [-0.064, -0.117], skirt: [-0.071, -0.12] };
  // one color of gray strands, and your hair color goes over it. the top edge is ragged, that's where it comes out of the skin
  let strands = null;
  function picture() {
    if (strands) return strands; const W = 128, H = 256, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), I = g.createImageData(W, H), d = I.data; let s = 409; const r = () => (s = s * 16807 % 2147483647) / 2147483647, a = [], b = [], top = [], end = [];
    for (let i = 0; i < W; i++) { a.push(r()); b.push(r() * TAU); top.push(r() * r() * 22); end.push(r() * 26); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const w = x + Math.sin(y * 0.03 + 1) * 1.5, i = ((Math.floor(w) % W) + W) % W, j = (i + 1) % W, f = w - Math.floor(w), k = a[i] * (1 - f) + a[j] * f, v = 105 + 95 * k + 16 * Math.sin(y * 0.05 + b[i]) + 14 * Math.sin((x / W) * TAU * 5 + 2), o = (y * W + x) * 4; d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = y < top[x] || H - y < end[x] ? 0 : 255; }
    // the clear part keeps the color, or it shows up as a light edge
    g.putImageData(I, 0, 0); strands = new THREE.CanvasTexture(c); strands.colorSpace = THREE.SRGBColorSpace; strands.flipY = false; strands.wrapS = THREE.RepeatWrapping; strands.anisotropy = 4; return strands;
  }

  // ---------------------------------------------------------------- the head it goes on
  // the farthest thing out from o along d, in a pile of triangles. or the first one
  function probe(T) { for (const t of T) t.push(Math.min(t[1], t[4], t[7]) - 1e-4, Math.max(t[1], t[4], t[7]) + 1e-4); return (o, d, first = 0) => { let far = first ? 9 : 0; const flat = d[1] === 0; for (const t of T) { if (flat && (o[1] < t[9] || o[1] > t[10])) continue; const e1 = [t[3] - t[0], t[4] - t[1], t[5] - t[2]], e2 = [t[6] - t[0], t[7] - t[1], t[8] - t[2]], px = d[1] * e2[2] - d[2] * e2[1], py = d[2] * e2[0] - d[0] * e2[2], pz = d[0] * e2[1] - d[1] * e2[0], D = e1[0] * px + e1[1] * py + e1[2] * pz; if (Math.abs(D) < 1e-10) continue; const a = o[0] - t[0], b = o[1] - t[1], c = o[2] - t[2], v = (a * px + b * py + c * pz) / D; if (v < -1e-3 || v > 1.001) continue; const qx = b * e1[2] - c * e1[1], qy = c * e1[0] - a * e1[2], qz = a * e1[1] - b * e1[0], w = (d[0] * qx + d[1] * qy + d[2] * qz) / D; if (w < -1e-3 || v + w > 1.001) continue; const at = (e2[0] * qx + e2[1] * qy + e2[2] * qz) / D; far = first ? at > 0.01 ? Math.min(far, at) : far : Math.max(far, at); } return far; }; }
  function feel(n) {
    let h = heads.get(n); if (h) return h; const b = LOOKS.named(n), other = !!b.who, P = FOLK.find(b.who || n); LOOKS.sort(P); const A = P.m[0].geometry.attributes, X = P.m[0].geometry.index.array, p = A.position.array, u = A.uv.array, G = A.grp.array, I = A.skI.array, W = A.skW.array, [ey, ez, k] = b.head, own = !!P.dye && !other, s = own ? 1 : Array.isArray(k) ? k[1] : k, T = [];
    const arm = i => { let w = 0; for (let e = 0; e < 4; e++) if (I[i * 4 + e] > 6 && I[i * 4 + e] !== 11 && I[i * 4 + e] < 16) w += W[i * 4 + e]; return w > 90; }, ok = i => G[i] < 3 && p[i * 3 + 1] / Q > ey - 0.5 && !arm(i) && (own || other || G[i] || u[i * 2] < 0.719 * 65535);
    for (let t = 0; t < X.length; t += 3) { const a = X[t], q = X[t + 1], c = X[t + 2]; if (ok(a) && ok(q) && ok(c) && !(other && Math.max(...[a, q, c].map(i => G[i] > 2 || A.gk.array[i * 4 + 2] > 128 ? 1 : p[i * 3 + 1] / Q - ey + 0.4 * (p[i * 3 + 2] / Q - ez + 0.1) - b.cut_)) > 0)) T.push([a, q, c].flatMap(i => [p[i * 3] / Q, p[i * 3 + 1] / Q - ey, p[i * 3 + 2] / Q - ez])); }
    if (other) { const k = FACES.skull(b.look); for (let t = 0; t < k.X.length; t += 3) if (!k.eye[k.X[t]]) T.push([0, 1, 2].flatMap(e => { const i = k.X[t + e] * 3; return [k.p[i] / Q, k.p[i + 1] / Q - ey, k.p[i + 2] / Q - ez]; })); }
    const f = FACE[n] || [-0.0715 * s, -0.123 * s];
    const hit = probe(T);
    const C = [0, 0.012 * s, -0.085 * s], ring = new Map(), ball = (a, e) => { const c = Math.cos(e), d = [Math.sin(a) * c, Math.sin(e), Math.cos(a) * c]; return [d, hit(C, d)]; };
    h = { n, s, own, deep: (x, y) => hit([x, y, C[2]], [0, 0, -1]), lid: (b.own || "").includes("hat"), mouth: f[0], chin: f[1], C, ball, out: (a, y) => { const key = Math.round(a * 500) + "," + Math.round(y * 2000); let r = ring.get(key); if (r === undefined) ring.set(key, r = hit([0, y, C[2]], [Math.sin(a), 0, Math.cos(a)])); return r; } }; 
    // the chin's wherever the face quits and turns under. a guess isn't good enough, some of them it's an inch higher
    { let y = h.mouth - 0.022 * s, m = 0; for (; y > -0.15; y -= 0.001) { const r = h.out(0, y); m = Math.max(m, r); if (r < m - 0.012) break; } h.chin = y; }
    heads.set(n, h); return h;
  }

  // ---------------------------------------------------------------- sheets of it. to(i, j) says where, 0 to 1 both ways, and j runs down the hair
  // where it all comes together at one point there's a corner that faces nowhere, and that turns the whole screen black
  const face = g => { g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < N.count; i++) if (!(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) > 0.5)) N.setXYZ(i, 0, 0, -1); return g; };
  function sew() {
    const P = [], U = [], X = []; return {
      sheet(nu, nv, to, wide = 1, v0 = 0, v1 = 1, smooth = 0) {
        let g = []; for (let j = 0; j <= nv; j++) { g.push([]); for (let i = 0; i <= nu; i++) g[j].push(to(i / nu, j / nv, i, j)); }
        for (let k = 0; k < smooth; k++) g = g.map((r, j) => r.map((p, i) => i && i < nu && j && j < nv ? p.map((v, e) => v * 0.4 + 0.15 * (g[j][i - 1][e] + g[j][i + 1][e] + g[j - 1][i][e] + g[j + 1][i][e])) : p));
        const o = P.length / 3; g.forEach((r, j) => r.forEach((p, i) => { P.push(...p); U.push(i / nu * wide, lerp(v0, v1, j / nv)); })); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i; X.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2); }
      },
      done() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(X); return face(g); }
    };
  }
  const rough = i => (Math.sin(i * 12.9898 + 4.1) * 43758.5453 % 1 + 1) % 1, on = (h, a, y, r) => [Math.sin(a) * r, y, h.C[2] + Math.cos(a) * r];

  // cheeks and jaw, ear to ear, with room for the mouth, then however long it hangs. wide is how far around, long is how far under the chin, fat is how far off the chin
  function beard(h, S, far, wide, long, fat) {
    const s = h.s, m = h.mouth, c = h.chin, nu = far ? 14 : 44, top = a => { const d = Math.abs(a) / R; return m + s * (-0.0105 + (wide < 30 ? 0.006 : 0.02) * ss(8, 27, d) + 0.03 * ss(42, 74, d) + (wide > 60 ? 0.055 * ss(76, 90, d) : 0)); }, jaw = a => { const d = Math.abs(a) / R; return c + s * (0.006 + 0.04 * ss(34, 88, d)); }, A = far ? 5 : 9, B = far ? 4 : 8;
    S.sheet(nu, A + B, (i, j, ii, jj) => {
      const a = (i * 2 - 1) * wide * R, d = Math.abs(i * 2 - 1), front = 1 - ss(0.15, 0.95, d), side = 1 - ss(0.8, 1, d) * 0.75, y0 = top(a), y1 = jaw(a), thick = s * (0.004 + (fat - 0.004) * front) * side;
      if (jj <= A) { const v = jj / A, y = lerp(y0, y1, v), r = h.out(a, y); return on(h, a, y, r + 0.0015 + thick * Math.sin(Math.min(1, v * 1.15) * Math.PI / 2)); }
      // under the jaw it comes back in toward the neck
      const v = (jj - A) / B, r1 = h.out(a, y1) + 0.0015 + thick, L = s * (0.012 + long * (0.12 + 0.88 * front)) * (0.86 + 0.24 * rough(ii)) * side, neck = Math.min(r1 - 0.012, lerp(r1, h.out(a, y1 - 0.03), long > 0.05 ? 0.8 - 0.45 * front : 0.8)), x = Math.sin(v * Math.PI * 0.62) / Math.sin(Math.PI * 0.62); return on(h, a * (1 - 0.35 * v * Math.min(1, long * 14)), y1 - L * Math.min(1, x), lerp(r1 + thick * 0.35 * Math.sin(v * Math.PI), neck, v ** 2.2));
    }, wide / 28, 0, 0.9, far ? 0 : 1);
  }
  function mustache(h, S, far, fat, drop) {
    const s = h.s, m = h.mouth; S.sheet(far ? 8 : 22, far ? 3 : 6, (i, j) => { const q = i * 2 - 1, d = Math.abs(q), a = q * 31 * R, hi = m + s * (0.0175 - 0.008 * d * d - drop * 0.8 * ss(0.45, 1, d)), lo = hi - s * 0.0165 * (1 - 0.8 * ss(0.6, 1, d)) - s * drop * 0.35 * ss(0.2, 0.6, d), y = lerp(hi, lo, j); return on(h, a, y, h.out(a, y) + 0.003 + s * fat * Math.sin(Math.min(1, 0.12 + j * 0.95) * Math.PI * 0.86) * (1 - 0.65 * d ** 4) * (1 - 0.22 * Math.exp(-((q / 0.09) ** 2)))); }, 1.6, 0.04, 0.8, 1);
  }

  // ---------------------------------------------------------------- the long ones
  // where hair starts, going around: across the forehead, down the temple, in front of the ear, over it, down behind it, across the neck
  const line = (d, s) => s * (0.066 - 0.022 * ss(30, 62, d) - 0.05 * ss(64, 80, d) + 0.036 * ss(82, 92, d) - 0.078 * ss(95, 111, d) - 0.03 * ss(140, 175, d));
  // everything pulled back to one spot, t = [how far around, how high]
  function back(h, S, far, t, fat = 0.008) {
    const nu = far ? 26 : 72, nv = far ? 6 : 14, r = h.out(t[0], t[1]), to = [Math.sin(t[0]) * r, t[1] - h.C[1], Math.cos(t[0]) * r], tl = Math.hypot(...to);
    S.sheet(nu, nv, (i, j) => {
      const a = (i * 2 - 1) * Math.PI, y = line(Math.abs(a) / R, h.s), r0 = h.out(a, y), p = [Math.sin(a) * r0, y - h.C[1], Math.cos(a) * r0], l = Math.hypot(...p); if (!j) return on(h, a, y, r0 + 0.0012);
      const k = clamp((p[0] * to[0] + p[1] * to[1] + p[2] * to[2]) / l / tl, -1, 1), w = Math.max(0.02, Math.acos(k)), f = Math.sin((1 - j) * w) / Math.sin(w) / l, g = Math.sin(j * w) / Math.sin(w) / tl, d = p.map((v, e) => v * f + to[e] * g), q = h.ball(Math.atan2(d[0], d[2]), Math.asin(clamp(d[1] / Math.hypot(...d), -1, 1))); return q[0].map((v, e) => v * (q[1] + h.s * fat * ss(0, 0.22, j)) + h.C[e]);
    }, 9, 0.03, 0.88, far ? 0 : 1);
  }
  // one side of that. it starts at the hairline and at the part, and goes to t. k is which side
  function half(h, S, far, k, t, fat = 0.008) {
    const nu = far ? 24 : 64, nv = far ? 6 : 14, r = h.out(...t), to = [Math.sin(t[0]) * r, t[1] - h.C[1], Math.cos(t[0]) * r], tl = Math.hypot(...to), F = 0.6;
    S.sheet(nu, nv, (i, j) => {
      let p, first = null; if (i <= F) { const a = k * i / F * Math.PI, y = line(Math.abs(a) / R, h.s), r0 = h.out(a, y); p = [Math.sin(a) * r0, y - h.C[1], Math.cos(a) * r0]; first = on(h, a, y, r0 + 0.0012); }
      else { const y0 = line(180, h.s) - h.C[1], y1 = line(0, h.s) - h.C[1], e0 = Math.PI - Math.atan2(y0, h.out(Math.PI, y0 + h.C[1])), e1 = Math.atan2(y1, h.out(0, y1 + h.C[1])), e = lerp(e0, e1, (i - F) / (1 - F)), [d, q] = e > Math.PI / 2 ? h.ball(Math.PI, Math.PI - e) : h.ball(0, e); p = d.map(v => v * q); first = p.map((v, e) => v * (1 + 0.0015 / q) + h.C[e]); }
      if (!j) return first; const l = Math.hypot(...p), c = clamp((p[0] * to[0] + p[1] * to[1] + p[2] * to[2]) / l / tl, -1, 1), w = Math.max(0.02, Math.acos(c)), f = Math.sin((1 - j) * w) / Math.sin(w) / l, g = Math.sin(j * w) / Math.sin(w) / tl, d = p.map((v, e) => v * f + to[e] * g), q = h.ball(Math.atan2(d[0], d[2]), Math.asin(clamp(d[1] / Math.hypot(...d), -1, 1))); return q[0].map((v, e) => v * (q[1] + h.s * fat * ss(0, 0.22, j)) + h.C[e]);
    }, 8, 0.05, 0.88, far ? 0 : 1);
  }
  // everything pulled up to t and wound into a ball there
  function knot(h, S, far, pull, t, w, out) { pull(h, S, far, t); const r = h.out(...t), p = [Math.sin(t[0]) * r, t[1], h.C[2] + Math.cos(t[0]) * r], d = [p[0], p[1] - h.C[1], p[2] - h.C[2]], l = Math.hypot(...d), C = p.map((v, e) => v + d[e] / l * w * out); S.sheet(far ? 9 : 18, far ? 6 : 12, (i, j) => { const a = i * TAU, b = (j - 0.5) * Math.PI, q = w + 0.003 * Math.sin(a * 2 + b * 5); return [C[0] + Math.cos(a) * Math.cos(b) * q, C[1] + Math.sin(b) * q * 0.92, C[2] + Math.sin(a) * Math.cos(b) * q]; }, 3, 0.12, 0.88); }
  // a whole head of it. thick(how far around, how high, degrees around, 0 to 1 up) says how far off the skull. low drops the bottom edge, top is where it quits
  function cap(h, S, far, thick, low = null, wide = 1, top = 90) {
    const nu = far ? 28 : 84, nv = far ? 8 : 24; S.sheet(nu, nv, (i, j) => { const a = (i * 2 - 1) * Math.PI, d = Math.abs(a) / R, y = line(d, h.s) + (low ? low(d) * h.s : 0), r0 = h.out(a, y); if (!j) return on(h, a, y, r0 + 0.001 + (low ? 0.6 * thick(a, 0, d, 0) * ss(50, 90, d) : 0)); const e0 = Math.atan2(y - h.C[1], r0), e = lerp(e0, Math.max(top * R, e0 + 0.05), j), [q, r] = h.ball(a, Math.min(e, 89.5 * R)), t = thick(a, e, d, j); return q.map((v, n) => v * (r + lerp(0.001, t, ss(0, 0.16, j))) + h.C[n]); }, 9 * (wide || 1), 0.03, 0.9);
  }
  // a ball of it, fat meters past the skull. open in front, down over the ears and around the back. brim is the bottom of a hat, and then it's just what puffs out under there
  function afro(h, S, far, fat, brim) {
    const s = h.s, nu = far ? 30 : 110, nv = far ? 11 : 44, open = d => ss(42, 100, d), low = d => s * lerp(0.064, -0.045, open(d)), skin = (a, y) => Math.min(h.out(a, y), h.out(a, 0) + 0.006), fuzz = (i, j) => far ? 0 : (rough(i % nu + j * 131) - 0.5) * 0.011; if (h.lid) brim = 0.012;
    const to = brim ? (i, j, ii, jj) => {
      const a = lerp(54, 306, i) * R, d = Math.min(a, TAU - a) / R, y = lerp(Math.min(low(d), brim - 0.02) - 0.034 * ss(66, 110, d), brim, j), puff = Math.max(0, 1 - (j * 2 - 1) ** 2) ** 0.36 * ss(54, 90, d); return on(h, a, y, skin(a, y) + 0.001 + puff * (Math.min(fat, 0.022 + 0.28 * fat) + fuzz(ii, jj)));
    } : (i, j, ii, jj) => {
      const a = (i * 2 - 1) * Math.PI, d = Math.abs(a) / R, y0 = low(d), root = on(h, a, y0, skin(a, y0) + 0.001); if (!j) return root;
      const r = 0.108 * s + fat, C = [0, h.C[1] + 0.022 * s + 0.12 * fat, h.C[2] - 0.004], lo = lerp(Math.asin(clamp((y0 + 0.004 - C[1]) / r, -1, 1)), -(52 + 60 * fat) * R, open(d)), e = lerp(lo, Math.PI / 2, ss(0, 1, j) * 0.35 + j * 0.65), q = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], sq = q[2] > 0 ? 1 - q[2] * Math.min(0.45, 5 * fat) : 1, w = r + fuzz(ii, jj) * (j < 1 ? 1 : 0), p = q.map((v, n) => C[n] + v * w * (n === 2 ? sq : 1));
      // never thinner than the head under it
      const v = p.map((x, n) => x - h.C[n]), l = Math.hypot(...v), least = Math.min(0.14 * s, h.ball(Math.atan2(v[0], v[2]), Math.asin(clamp(v[1] / l, -1, 1)))[1] + 0.007); if (l < least) for (let n = 0; n < 3; n++) p[n] = h.C[n] + v[n] / l * least;
      const k = Math.min(1, j * 9); return p.map((x, n) => lerp(root[n], x, k ** 0.6));
    };
    S.sheet(nu, nv, to, 46, 0.42, 0.5);
  }
  // long curly hair. a hundred or so corkscrews, each one a ribbon wound around the way it falls, over a cap that keeps your scalp from showing. the ones up top are shorter and sit out farther, so it's biggest by your ears
  function ringlets(h, S, far, brim) {
    const s = h.s, lid = h.lid ? 0.012 : brim, rows = [[74, 13, 0, 0.034, -0.05], [54, 21, 20, 0.034, -0.085], [34, 27, 50, 0.031, -0.12], [14, 30, 68, 0.026, -0.145], [-4, 28, 80, 0.017, -0.165], [-20, 16, 108, 0.009, -0.175]];
    if (!h.lid) cap(h, S, far, (a, e, d) => s * (0.011 + 0.012 * ss(40, 80, d) + (far ? 0 : 0.004 * Math.sin(a * 13 + Math.sin(e * 8) * 2) * Math.sin(e * 14 + a * 3))), null, 1);
    // what's behind them, so you can't see through to the other side
    S.sheet(far ? 12 : 40, far ? 3 : 9, (i, j, ii) => { const e = lid ? 102 : 84, a = lerp(e, 360 - e, i) * R, d = Math.min(a, TAU - a) / R, y = lerp(-0.004, -0.13 + 0.03 * rough(ii + 7) - 0.015 * ss(120, 180, d), j) * s; return on(h, a, y, lerp(h.out(a, -0.004 * s) + 0.004, Math.max(h.out(a, 0) + s * 0.004, Math.min(h.out(a, y) + 0.008, h.out(a, 0) + 0.02)), ss(0, 0.3, j)) + (far ? 0 : 0.003 * Math.sin(ii * 2.1 + j * 9))); }, 7, 0.15, 0.85);
    const curl = (n, a0, e0, a1, off, end, tight = 0) => {
      const [d, r] = h.ball(a0, e0 * R), pts = [], mid = h.out(a1, 0) + off * s, y0 = h.C[1] + d[1] * r, K = 14; if (lid && y0 > lid - 0.012) return;
      // out from the root and over, then down. it quits when it lands on a shoulder
      let last = 0; for (let k = 0; k <= K; k++) { const v = k / K, a = lerp(a0, a1, ss(0, 0.5, v)), y = lerp(y0, end * s, v ** 1.25) + s * 0.012 * Math.sin(Math.min(1, v * 2.4) * Math.PI) * ss(0, 40, e0), up = (y - h.C[1]) / (r + off * s), skin = h.out(a, y), low = y < 0 ? 1 - 0.2 * rough(n + 8) * ss(0, 0.17, -y / s) : 1; let q = Math.max(up > 0 ? Math.sqrt(Math.max(0, 1 - up * up)) * mid : mid * low, y > -0.1 * s ? skin + 0.006 : 0); q = lerp(Math.hypot(d[0], d[2]) * r + 0.002, q, ss(0, 0.28, v)); if (y < -0.09 * s && skin + 0.008 > q) { if (skin > q + 0.02) break; q = skin + 0.008; } last = q; pts.push(new THREE.Vector3(...on(h, a + 0.05 * Math.sin(v * 5 + n) * v, y, q))); }
      if (pts.length < 4) return; const c = new THREE.CatmullRomCurve3(pts), L = c.getLength(), turns = Math.max(1.5, L / (tight ? 0.019 : 0.032 + 0.013 * rough(n + 3))), w = s * (tight ? 0.0075 : 0.0085 + 0.007 * rough(n + 11)), way = rough(n + 5) > 0.5 ? 1 : -1, ph = rough(n + 17) * TAU, size = v => w * ss(tight ? 0.1 : -0.12, tight ? 0.6 : 0.3, v) * (1 + 0.35 * ss(0.55, 0.9, v)) * (1 - 0.3 * ss(0.92, 1, v)), side = new THREE.Vector3(Math.cos(a1), 0, -Math.sin(a1));
      if (far) { S.sheet(3, 6, (i, j) => { const q = c.getPoint(j), g = c.getTangent(j), z = g.clone().cross(side).normalize(), b = i * TAU, x = size(j) * 1.5 * (1 + 0.25 * Math.sin(j * 20 + n)) * (j === 1 ? 0.3 : 1); return [q.x + side.x * Math.cos(b) * x + z.x * Math.sin(b) * x, q.y + side.y * Math.cos(b) * x + z.y * Math.sin(b) * x, q.z + side.z * Math.cos(b) * x + z.z * Math.sin(b) * x]; }, 2, 0.12, 0.93); return; }
      const nv = Math.ceil(turns * (tight ? 10 : 8)); S.sheet(1, nv, (i, j) => { const q = c.getPoint(j), g = c.getTangent(j), z = g.clone().cross(side).normalize(), b = way * j * turns * TAU + ph, x = size(j), e = (i - 0.5) * s * 0.0145 * (1 - 0.75 * ss(0.86, 1, j)); return [0, 1, 2].map(m => { const o = "xyz"[m]; return q[o] + (side[o] * Math.cos(b) + z[o] * Math.sin(b)) * x + g[o] * e; }); }, 0.45, 0.1, 0.92);
    };
    let n = 0; rows.forEach(([e, num, from, off, end], k) => { const N = far ? Math.ceil(num / 3.4) : num; for (let i = 0; i < N; i++) { n++; const q = (i + 0.5) / N * 2 - 1, d = lerp(from, 180, Math.abs(q)) + (rough(n) - 0.5) * 9, z = Math.sign(q) || 1, to = Math.max(d, lerp(74, 90, rough(n + 9))); curl(n, z * d * R, e + (rough(n + 2) - 0.5) * 9, z * to * R, off * (0.7 + 0.75 * rough(n + 4)) * (1 - 0.3 * ss(130, 180, d)), end - 0.062 * rough(n + 6) + 0.03); } });
    // a few get away and hang over the forehead
    if (!lid) for (const [a0, a1, y] of far ? [[-6, -9, 0.026], [26, 38, 0.02], [-34, -48, 0.01]] : [[-3, -5, 0.018], [7, 5, 0.034], [22, 30, 0.03], [34, 46, 0.012], [46, 60, -0.012], [-20, -27, 0.034], [-32, -44, 0.016], [-46, -59, -0.016]]) curl(++n, a0 * R, 58, a1 * R, 0.013, y, 1);
  }
  // a tube along pts, r wide at each one
  function rope(S, far, pts, r, flat = 1, nv = far ? 7 : 20, nu = far ? 7 : 14) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), K = r.length - 1; S.sheet(nu, nv, (i, j) => { const q = c.getPoint(j), g = c.getTangent(j), z = new THREE.Vector3(0, g.z, -g.y).normalize(), e = Math.min(K - 1e-6, j * K), w = lerp(r[e | 0], r[(e | 0) + 1], e % 1), a = i * TAU; return [q.x + Math.cos(a) * w, q.y + z.y * Math.sin(a) * w * flat, q.z + z.z * Math.sin(a) * w * flat]; }, 2, 0.12, 0.93); }
  // hanging straight down from y0, from a0 around the back to the other side. it rests on whatever it lands on
  function hang(h, S, far, a0, y0, long, up = null) {
    const nu = far ? 18 : 48, nv = far ? 7 : 16, top = up ? far ? 4 : 9 : 0; S.sheet(nu, nv + top, (i, j, ii, jj) => {
      const a = lerp(a0, TAU - a0, i), at = q => h.out(a, q); if (jj < top) return up(a, jj / top, at(y0) + h.s * 0.012); const v = (jj - top) / nv, L = long * (0.93 + 0.09 * rough(ii)); let r = at(y0) + h.s * (up ? 0.012 : 0.003 + 0.011 * Math.min(1, v * 6)), y = y0, stop = 0;
      // down your back it goes straight, and slides over whatever's back there
      if (Math.min(a, TAU - a) / R > 104) { const x = Math.sin(a) * r * (1 + 0.1 * v); let z = Math.cos(a) * r; y = y0 - L * v; const n = Math.ceil(8 * v); for (let k = 1; k <= n; k++) z = Math.min(z + 0.004, -Math.max(...[-0.02, 0, 0.02].map(e => h.deep(x + e, y0 - L * v * k / n))) - (h.n === "tank" ? 0.03 : 0.017)); return [x, y, h.C[2] + z - 0.003 * Math.sin(ii * 1.9) * v]; }
      for (let k = 1; k <= 10 * v; k++) { const y1 = y0 - L * k / 10, b = at(y1) + 0.01; if (stop || b > r + 0.022) { stop = 1; continue; } y = y1; r = Math.max(b, r - 0.0035); } if (!stop) y = y0 - L * v; return on(h, a, y, r + 0.003 * Math.sin(ii * 1.9) * v);
    }, 6, up ? 0.12 : 0, 1, far ? 0 : 1);
  }
  const HAIR = {
    ponytail(h, S, far) { const y = h.lid ? -0.022 : 0.012 * h.s, r = h.out(Math.PI, y), z = h.C[2] - r; if (!h.lid) back(h, S, far, [Math.PI, y]); rope(S, far, [[0, y, z + 0.012], [0, y + 0.004, z - 0.016], [0, y - 0.014, z - 0.038], [0.003, y - 0.07, z - 0.05], [0.006, y - 0.15, z - 0.048], [0.004, y - 0.225, z - 0.046]], [0.012, 0.014, 0.028, 0.033, 0.031, 0.025, 0.008]); },
    bun(h, S, far) { const y = 0.045 * h.s, r = h.out(Math.PI, y), z = h.C[2] - r; back(h, S, far, [Math.PI, y]); S.sheet(far ? 9 : 18, far ? 6 : 12, (i, j) => { const a = i * TAU, b = (j - 0.5) * Math.PI, w = 0.037 + 0.003 * Math.sin(a * 2 + b * 5); return [Math.cos(a) * Math.cos(b) * w, y + 0.008 + Math.sin(a) * Math.cos(b) * w, z - 0.02 - Math.sin(b) * w * 0.85]; }, 3, 0.12, 0.88); },
    // parted down the middle. each strand comes off the part, over the side and down
    long(h, S, far) {
      if (h.lid) return hang(h, S, far, 84 * R, -0.004, 0.27); const s = h.s, y0 = 0.002 * s;
      hang(h, S, far, 56 * R, y0, 0.27, (a, j, r) => { const d = Math.min(a, TAU - a) / R, e = lerp(47, 100, ss(56, 175, d)) * R, P = h.ball(0, 0), p = [0, Math.sin(e), Math.cos(e)], q = [Math.sin(a) * r, y0 - h.C[1], Math.cos(a) * r], l = Math.hypot(...q), k = clamp((p[1] * q[1] + p[2] * q[2]) / l, -1, 1), w = Math.max(0.02, Math.acos(k)), f = Math.sin((1 - j) * w) / Math.sin(w), g = Math.sin(j * w) / Math.sin(w) / l, v = p.map((x, i) => x * f + q[i] * g), b = h.ball(Math.atan2(v[0], v[2]), Math.asin(clamp(v[1] / Math.hypot(...v), -1, 1))); return b[0].map((x, i) => x * Math.max(b[1] + s * (0.007 + 0.005 * j), j > 0.7 ? 0 : 0) + h.C[i]); });
    },
    // half of it goes to each side, parted down the middle
    pigtails(h, S, far) { for (const k of [1, -1]) { const t = [k * 118 * R, h.lid ? -0.03 : -0.005 * h.s], r = h.out(...t), at = d => [Math.sin(t[0]) * (r + d), h.C[2] + Math.cos(t[0]) * (r + d)], [x, z] = at(0), [x1, z1] = at(0.028); if (!h.lid) half(h, S, far, k, t); rope(S, far, [[x - k * 0.006, t[1], z], [x1, t[1] + 0.002, z1], [x1 + k * 0.022, t[1] - 0.045, z1 - 0.004], [x1 + k * 0.024, t[1] - 0.11, z1], [x1 + k * 0.012, t[1] - 0.175, z1 + 0.004]], [0.011, 0.012, 0.025, 0.027, 0.022, 0.006]); } },
    braid(h, S, far) {
      const y = h.lid ? -0.05 : 0.004 * h.s, r = h.out(Math.PI, y), z = h.C[2] - r; if (!h.lid) back(h, S, far, [Math.PI, y]); const n = 9, pts = [], L = 0.3; let q = z - 0.016; for (let i = 0; i <= n; i++) { const v = y - L * i / n; q = Math.min(q + 0.006, -h.deep(0, v) + h.C[2] - 0.02); pts.push([0, v, i ? q : z + 0.004]); }
      // three strands going over and under each other
      const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); for (let k = 0; k < 3; k++) rope(S, far, Array.from({ length: far ? 13 : 40 }, (_, i, N = far ? 12 : 39) => { const v = i / N, p = c.getPoint(v), a = v * TAU * 4 + k * TAU / 3, w = 0.0135 * (1 - 0.45 * v); return [p.x + Math.sin(a) * w, p.y, p.z + Math.sin(a * 2) * w * 0.5]; }), [0.013, 0.0145, 0.014, 0.013, 0.012, 0.0105, 0.009, 0.004], 1, far ? 12 : 60, far ? 5 : 9);
    },
    topknot(h, S, far) { knot(h, S, far, back, [Math.PI, 0.1 * h.s], 0.031, 0.75); },
    buns(h, S, far) { for (const k of [1, -1]) knot(h, S, far, (h, S, far, t) => half(h, S, far, k, t), [k * 100 * R, 0.082 * h.s], 0.029, 0.72); },
    // a cap of it, then ropes hanging off all the way around
    dreads(h, S, far) {
      const n = far ? 15 : 34; if (!h.lid) cap(h, S, far, () => 0.009); for (let i = 0; i < n; i++) for (const row of far || h.lid ? [0] : [0, 1]) {
        const a = lerp(58, 302, (i + row * 0.5) / (n - 1 + row)) * R, y0 = h.lid ? -0.012 : (row ? 0.075 : 0.035) * h.s, L = (row ? 0.2 : 0.165) * (0.88 + 0.24 * rough(i + row * 50)), p = []; let r = h.out(a, y0) + 0.004; if (row) r += 0.008; p.push(on(h, a, y0 + 0.012, r - 0.008));
        for (let k = 0; k <= 6; k++) { const y = y0 - L * k / 6; r = clamp(h.out(a, y) + 0.012, r - 0.004, r + 0.007); p.push(on(h, a + 0.02 * Math.sin(k * 1.3 + i * 2.1), y, r + row * 0.004 + 0.003 * Math.sin(k + i))); } rope(S, far, p, [0.006, 0.0085, 0.0085, 0.008, 0.0075, 0.004], 1, far ? 5 : 9, far ? 4 : 6);
      }
    },
    ringlets(h, S, far, brim) { ringlets(h, S, far, brim); },
    curls(h, S, far) { cap(h, S, far, (a, e, d) => { const w = 0.5 + 0.5 * Math.sin(a * 11 + Math.sin(e * 9) * 1.4) * Math.sin(e * 15 + Math.sin(a * 7) * 1.2); return h.s * ((0.016 + 0.024 * ss(35, 80, d) + 0.01 * ss(20, 70, e / R)) + 0.018 * w); }, d => -0.045 * ss(60, 80, d) * (1 - ss(82, 94, d)), 2); },
    smallafro(h, S, far, brim) { afro(h, S, far, 0.024, brim); }, bigafro(h, S, far, brim) { afro(h, S, far, 0.066, brim); }, hugeafro(h, S, far, brim) { afro(h, S, far, 0.125, brim); },
    slick(h, S, far) { back(h, S, far, [Math.PI, 0.004 * h.s], 0.014); },
    // high on one side, low on the other
    part(h, S, far) { cap(h, S, far, (a, e, d, j) => { const x = Math.sin(a) * Math.cos(e), p = x + 0.38; return h.s * ((p > 0 ? 0.013 + 0.02 * ss(0, 0.3, p) * ss(-0.5, 0.9, Math.cos(a)) * ss(5, 45, e / R) : 0.008 + 0.004 * ss(0, -0.2, p)) - 0.007 * Math.exp(-((p / 0.045) ** 2)) * ss(20, 45, e / R)); }); },
    mohawk(h, S, far) {
      const nv = far ? 9 : 30, w = 0.017 * h.s; S.sheet(far ? 6 : 12, nv, (i, j) => { const e = lerp(34, 205, j) * R, up = Math.PI / 2, g = e > up ? [Math.PI, Math.PI - e] : [0, e], [d, r] = h.ball(...g), H = h.s * (0.075 * Math.sin(Math.min(1, j * 1.12 + 0.12) * Math.PI) ** 0.6 + 0.004) * (0.9 + 0.2 * rough(Math.round(j * nv))), q = i * 2 - 1, k = 1 - Math.abs(q), lift = Math.min(1, k * 1.25), z = d.map((v, n) => v * (r - 0.004 + H * lift) + h.C[n]); z[0] = Math.sign(q) * w * (1 - lift) ** 0.7 + 0.0025 * Math.sign(q) * k; return z; }, 1.5, 0.9, 0.12);
      cap(h, S, far, () => 0.0034);
    },
    // sides and back, and a few brave ones over the top
    combover(h, S, far) {
      cap(h, S, far, (a, e) => 0.008 * h.s * ss(38, 22, e / R) + 0.001, null, 0, 40);
      S.sheet(far ? 10 : 26, far ? 6 : 14, (i, j) => { const z = lerp(0.052, -0.075, i) * h.s, t = lerp(-66, 62, j) * R, d = [Math.sin(t), Math.cos(t), z / 0.1 * 0.75 + 0.12 * Math.sin(j * Math.PI)], l = Math.hypot(...d), [q, r] = h.ball(Math.atan2(d[0], d[2]), Math.asin(d[1] / l)); return q.map((v, n) => v * (r + 0.002 + 0.0055 * Math.sin(Math.min(1, j * 1.1 + 0.05) * Math.PI) ** 0.5) + h.C[n]); }, 1.4, 0.06, 1);
    },
    mullet(h, S, far) { hang(h, S, far, 116 * R, h.lid ? -0.012 : 0.006 * h.s, 0.15); },
  };
  const BEARD = { beard(h, S, f) { beard(h, S, f, h.own ? 84 : 93, 0.012, 0.013); mustache(h, S, f, 0.0085, 0.014); }, "big beard"(h, S, f) { beard(h, S, f, h.own ? 85 : 95, 0.1, 0.024); mustache(h, S, f, 0.0115, 0.02); }, goatee(h, S, f) { beard(h, S, f, 27, 0.008, 0.01); mustache(h, S, f, 0.007, 0.014); }, mustache(h, S, f) { mustache(h, S, f, 0.008, 0.008); } };
  // hair for one body. brim is how high the bottom of their hat is, if they've got one on
  // under a hat it lays down flat on the skull instead. from the hat up it goes under the skin, so none of it comes through the hat. short is a haircut somebody else had, and its bangs go all the way under
  function flat(h, v, brim, short = 0) { const k = clamp((v[1] - brim + 0.03) / 0.02, 0, 1); if (!k) return; const d = v.map((q, e) => q - h.C[e]), l = Math.hypot(...d), s = h.ball(Math.atan2(d[0], d[2]), Math.asin(clamp(d[1] / l, -1, 1)))[1] + 0.003, y = h.C[1] + d[1] * Math.min(1, s / l), r = s - 0.008 * Math.max(clamp((y - brim - (short ? 0.012 : 0.004)) / 0.012, 0, 1), short * ss(-0.045, -0.02, v[2])); if (l > r) for (let e = 0; e < 3; e++) v[e] += d[e] * (r / l - 1) * k; }
  // hair somebody else had, on a head it wasn't cut for. anywhere the head's bigger, it gets let out
  function lift(h, v) { const d = v.map((q, e) => q - h.C[e]), l = Math.hypot(...d), s = h.ball(Math.atan2(d[0], d[2]), Math.asin(clamp(d[1] / l, -1, 1)))[1], r = s + 0.004 + 0.15 * Math.max(0, l - s + 0.02); if (d[1] > -0.07 && s > 0.03 && l < r && r < l + 0.03) for (let e = 0; e < 3; e++) v[e] += d[e] * (r / l - 1); }
  function grow(n, style, far, brim) { const f = HAIR[style] || BEARD[style], S = sew(); f(feel(n), S, !!far, brim); const g = S.done(); if (brim) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)]; flat(feel(n), v, brim); p.setXYZ(i, ...v); } face(g); } return [g, picture()]; }
  return { grow, lift: (n, v) => lift(feel(n), v), flat: (n, v, brim) => flat(feel(n), v, brim, 1), has: n => n in HAIR || n in BEARD, feel, probe };
})();
