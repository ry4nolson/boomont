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
  function feel(n) {
    let h = heads.get(n); if (h) return h; const P = FOLK.find(n), b = LOOKS.BODY.find(q => q.n === n), A = P.m[0].geometry.attributes, X = P.m[0].geometry.index.array, p = A.position.array, u = A.uv.array, G = A.grp.array, I = A.skI.array, W = A.skW.array, [ey, ez, k] = b.head, own = !!P.dye, s = own ? 1 : Array.isArray(k) ? k[1] : k, T = [];
    const arm = i => { let w = 0; for (let e = 0; e < 4; e++) if (I[i * 4 + e] > 6 && I[i * 4 + e] !== 11 && I[i * 4 + e] < 16) w += W[i * 4 + e]; return w > 90; }, ok = i => G[i] < 3 && p[i * 3 + 1] / Q > ey - 0.5 && !arm(i) && (own || G[i] || u[i * 2] < 0.719 * 65535);
    for (let t = 0; t < X.length; t += 3) { const a = X[t], q = X[t + 1], c = X[t + 2]; if (ok(a) && ok(q) && ok(c)) T.push([a, q, c].flatMap(i => [p[i * 3] / Q, p[i * 3 + 1] / Q - ey, p[i * 3 + 2] / Q - ez])); }
    const f = FACE[n] || [-0.0715 * s, -0.123 * s];
    // the farthest thing out from o along d
    for (const t of T) t.push(Math.min(t[1], t[4], t[7]) - 1e-4, Math.max(t[1], t[4], t[7]) + 1e-4); const hit = (o, d) => { let far = 0; const flat = d[1] === 0; for (const t of T) { if (flat && (o[1] < t[9] || o[1] > t[10])) continue; const e1 = [t[3] - t[0], t[4] - t[1], t[5] - t[2]], e2 = [t[6] - t[0], t[7] - t[1], t[8] - t[2]], px = d[1] * e2[2] - d[2] * e2[1], py = d[2] * e2[0] - d[0] * e2[2], pz = d[0] * e2[1] - d[1] * e2[0], D = e1[0] * px + e1[1] * py + e1[2] * pz; if (Math.abs(D) < 1e-10) continue; const a = o[0] - t[0], b = o[1] - t[1], c = o[2] - t[2], v = (a * px + b * py + c * pz) / D; if (v < -1e-3 || v > 1.001) continue; const qx = b * e1[2] - c * e1[1], qy = c * e1[0] - a * e1[2], qz = a * e1[1] - b * e1[0], w = (d[0] * qx + d[1] * qy + d[2] * qz) / D; if (w < -1e-3 || v + w > 1.001) continue; far = Math.max(far, (e2[0] * qx + e2[1] * qy + e2[2] * qz) / D); } return far; };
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
  // a tube along pts, r wide at each one
  function rope(S, far, pts, r, flat = 1) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), K = r.length - 1; S.sheet(far ? 7 : 14, far ? 7 : 20, (i, j) => { const q = c.getPoint(j), g = c.getTangent(j), z = new THREE.Vector3(0, g.z, -g.y).normalize(), e = Math.min(K - 1e-6, j * K), w = lerp(r[e | 0], r[(e | 0) + 1], e % 1), a = i * TAU; return [q.x + Math.cos(a) * w, q.y + z.y * Math.sin(a) * w * flat, q.z + z.z * Math.sin(a) * w * flat]; }, 2, 0.12, 0.93); }
  // hanging straight down from y0, from a0 around the back to the other side. it rests on whatever it lands on
  function hang(h, S, far, a0, y0, long, up = null) {
    const nu = far ? 18 : 48, nv = far ? 7 : 16, top = up ? far ? 4 : 9 : 0; S.sheet(nu, nv + top, (i, j, ii, jj) => {
      const a = lerp(a0, TAU - a0, i), at = q => h.out(a, q); if (jj < top) return up(a, jj / top, at(y0) + h.s * 0.012); const v = (jj - top) / nv, L = long * (0.93 + 0.09 * rough(ii)); let r = at(y0) + h.s * (up ? 0.012 : 0.003 + 0.011 * Math.min(1, v * 6)), y = y0, stop = 0;
      // down your back it goes straight, and slides over whatever's back there
      if (Math.min(a, TAU - a) / R > 104) { const x = Math.sin(a) * r * (1 + 0.1 * v); let z = Math.cos(a) * r; y = y0 - L * v; const n = Math.ceil(8 * v); for (let k = 1; k <= n; k++) z = Math.min(z + 0.004, -h.deep(x, y0 - L * v * k / n) - 0.009); return [x, y, h.C[2] + z - 0.003 * Math.sin(ii * 1.9) * v]; }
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
    mullet(h, S, far) { hang(h, S, far, 116 * R, h.lid ? -0.012 : 0.006 * h.s, 0.15); },
  };
  const BEARD = { beard(h, S, f) { beard(h, S, f, h.own ? 84 : 93, 0.012, 0.013); mustache(h, S, f, 0.0085, 0.014); }, "big beard"(h, S, f) { beard(h, S, f, h.own ? 85 : 95, 0.1, 0.024); mustache(h, S, f, 0.0115, 0.02); }, goatee(h, S, f) { beard(h, S, f, 27, 0.008, 0.01); mustache(h, S, f, 0.007, 0.014); }, mustache(h, S, f) { mustache(h, S, f, 0.008, 0.008); } };
  // hair for one body. brim is how high the bottom of their hat is, if they've got one on
  // under a hat it lays down flat on the skull instead. from the hat up it goes under the skin, so none of it comes through the hat. short is a haircut somebody else had, and its bangs go all the way under
  function flat(h, v, brim, short = 0) { const k = clamp((v[1] - brim + 0.03) / 0.02, 0, 1); if (!k) return; const d = v.map((q, e) => q - h.C[e]), l = Math.hypot(...d), r = h.ball(Math.atan2(d[0], d[2]), Math.asin(clamp(d[1] / l, -1, 1)))[1] + 0.003 - 0.008 * Math.max(clamp((v[1] - brim - (short ? 0.012 : 0.004)) / 0.012, 0, 1), short * ss(-0.045, -0.02, v[2])); if (l > r) for (let e = 0; e < 3; e++) v[e] += d[e] * (r / l - 1) * k; }
  function grow(n, style, far, brim) { const f = HAIR[style] || BEARD[style], S = sew(); f(feel(n), S, !!far); const g = S.done(); if (brim) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)]; flat(feel(n), v, brim); p.setXYZ(i, ...v); } face(g); } return [g, picture()]; }
  return { grow, flat: (n, v, brim) => flat(feel(n), v, brim, 1), has: n => n in HAIR || n in BEARD, feel };
})();
