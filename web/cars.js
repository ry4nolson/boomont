// the cars. every one is made here, from numbers. ryan's has its own file, ratrod.js. no real makes, no badges.
// a body is a skin stretched around the outline of the car: `a` runs around it (0 is the middle of the nose, 1 the front corner,
// 2 the back corner, 3 the middle of the tail, minus is the left side) and `v` runs up it, rocker to shoulder. lamps, grilles, bumpers,
// handles and trim are patches laid on that skin, so they wrap the corners like the real thing. the cab is a second skin on top.
"use strict";
Object.assign(PART, { alloy: 16, amber: 17, lens: 18, dred: 19, gun: 20, mesh: 21, wiper: 22 });
const CARS = (() => {
  const P = PART, HP = Math.PI / 2, mix = (a, b, t) => a + (b - a) * t, at = (v, t) => typeof v === "number" ? v : mix(v[0], v[1], t);
  // straight lines between points
  const lin = l => x => { if (x <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (x <= l[i][0]) return mix(l[i - 1][1], l[i][1], (x - l[i - 1][0]) / (l[i][0] - l[i - 1][0])); return l[l.length - 1][1]; };
  // a smooth line through points
  const crv = l => { const n = l.length, s = l.map((_, i) => i && i < n - 1 ? (l[i + 1][1] - l[i - 1][1]) / (l[i + 1][0] - l[i - 1][0]) : i ? (l[i][1] - l[i - 1][1]) / (l[i][0] - l[i - 1][0]) : (l[1][1] - l[0][1]) / (l[1][0] - l[0][0]));
    return x => { if (x <= l[0][0]) return l[0][1]; for (let i = 1; i < n; i++) if (x <= l[i][0]) { const h = l[i][0] - l[i - 1][0], t = (x - l[i - 1][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * l[i - 1][1] + (t3 - 2 * t2 + t) * h * s[i - 1] + (3 * t2 - 2 * t3) * l[i][1] + (t3 - t2) * h * s[i]; } return l[n - 1][1]; }; };
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));

  // o: zf zr w (half width), Rf Rr corner depth, nf nr how square, front rear side [[v, how far in]], bot top plan (by z), slope: the ends lean and take the sides with them
  class Shell {
    constructor(o) { Object.assign(this, { Rf: 0.7, Rr: 0.6, nf: 3.4, nr: 4, plan: () => 1, arches: [], flare: 0.02 }, o); this.F = lin(o.front); this.R = lin(o.rear); this.S = lin(o.side); this.levels = [...new Set([...o.front, ...o.rear, ...o.side].map(q => q[0]))].sort((x, y) => x - y).filter((v, i, l) => !i || v - l[i - 1] > 0.004); }
    ends(v) { const k = this.slope ? 1 : 0, f = this.F(v), r = this.R(v); return [this.zf + f, this.zf + this.Rf + f * k, this.zr - this.Rr - r * k, this.zr - r]; }
    xz(a, v) { const e = this.ends(v); a = Math.abs(a); if (a < 1) { const q = a * HP; return [Math.pow(Math.sin(q), 2 / this.nf), mix(e[0], e[1], 1 - Math.pow(Math.max(0, Math.cos(q)), 2 / this.nf))]; } if (a <= 2) return [1, mix(e[1], e[2], a - 1)]; const q = (3 - a) * HP; return [Math.pow(Math.max(0, Math.sin(q)), 2 / this.nr), mix(e[3], e[2], 1 - Math.pow(Math.max(0, Math.cos(q)), 2 / this.nr))]; }
    hts(a) { const z0 = this.slope ? this.xz(a, 0)[1] : this.nom(a), z1 = this.slope ? this.xz(a, 1)[1] : z0; return [this.bot(z0), this.top(z1)]; }
    nom(a) { a = Math.abs(a); if (a < 1) return mix(this.zf, this.zf + this.Rf, 1 - Math.pow(Math.max(0, Math.cos(a * HP)), 2 / this.nf)); if (a <= 2) return mix(this.zf + this.Rf, this.zr - this.Rr, a - 1); return mix(this.zr, this.zr - this.Rr, 1 - Math.pow(Math.max(0, Math.cos((3 - a) * HP)), 2 / this.nr)); }
    pt(a, v) { const [k, z] = this.xz(a, v), [b, t] = this.hts(a), y = mix(b, t, v); let x = this.w * this.plan(z) - this.S(v);
      for (const c of this.arches) { const d = Math.hypot(z - c.z, y - c.y) - c.R; if (d < 0.22) x += this.flare * Math.exp(-Math.pow(Math.max(0, d) / 0.075, 2)) * (1 - sm(0.8, 1, v)); }
      return [(a < 0 ? -1 : 1) * x * k, y, z]; }
    nor(a, v) { const e = 0.004, m = Math.abs(a) < 0.012, a0 = m ? -0.012 : a - e * Math.sign(a), a1 = m ? 0.012 : a + e * Math.sign(a), v0 = Math.max(0, v - 0.02), v1 = Math.min(1, v + 0.02), p = this.pt(a, v), A = this.pt(a0, v), B = this.pt(a1, v), C = this.pt(a, v0), D = this.pt(a, v1), n = unit(cross([B[0] - A[0], B[1] - A[1], B[2] - A[2]], [D[0] - C[0], D[1] - C[1], D[2] - C[2]])), f = Math.abs(a) < 1 ? -n[2] + n[0] * Math.sign(a) : Math.abs(a) > 2 ? n[2] + n[0] * Math.sign(a) : n[0] * Math.sign(a); return f < 0 ? [-n[0], -n[1], -n[2]] : n; }
    v(a, y) { const [b, t] = this.hts(a); return clamp((y - b) / (t - b), 0, 1); }
    x(X) { return Math.asin(Math.pow(clamp(X, 0, 1), this.nf / 2)) / HP; }                          // where on the nose, as a share of the half width
    xr(X) { return 3 - Math.asin(Math.pow(clamp(X, 0, 1), this.nr / 2)) / HP; }                     // same for the tail
    z(z, v = 0.5) { const e = this.ends(v), z0 = this.zf, z3 = this.zr; if (!this.slope) { e[0] = z0; e[3] = z3; } if (z < e[1]) return Math.acos(Math.pow(clamp(1 - (z - e[0]) / (e[1] - e[0]), 0, 1), this.nf / 2)) / HP; if (z > e[2]) return 3 - Math.acos(Math.pow(clamp(1 - (e[3] - z) / (e[3] - e[2]), 0, 1), this.nr / 2)) / HP; return 1 + (z - e[1]) / (e[2] - e[1]); }
  }

  class Car extends Mesh3 {
    constructor(hi) { super(); this.hi = hi; this.s = []; this.w = []; this.sm = []; this.k = []; }
    // everything made in f breaks off as piece k (wreck.js), or stays put with "stay". without this the wreck goes by where things are
    piece(k, f) { const s = this.p.length / 3; f(); this.k.push([s, this.p.length / 3, k === "stay" ? 99 : WRECK.Z[k]]); }
    // a quad with panel gap coordinates
    q4(a, b, c, d, t, out, sa, sb, sc, sd) { if (Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) < 1e-4 || Math.hypot(b[0] - d[0], b[1] - d[1], b[2] - d[2]) < 1e-4) return this;
      const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], w = [d[0] - b[0], d[1] - b[1], d[2] - b[2]], n = cross(u, w), m = [(a[0] + c[0]) / 2 - out[0], (a[1] + c[1]) / 2 - out[1], (a[2] + c[2]) / 2 - out[2]]; if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) { [b, d] = [d, b]; [sb, sd] = [sd, sb]; }
      const i = this.p.length / 3; if (sa) [sa, sb, sc, sa, sc, sd].forEach((s, k) => this.s.push([i + k, s[0], s[1]])); return this.tri(a, b, c, t).tri(a, c, d, t); }
    // the skin. cols: [a or v => a, tag], tags name the strip that follows. part(tag, v, z) says what it's made of, seam(tag, a, v, p) gives gap coordinates
    skin(sh, cols, levels, part, seam) {
      const row = c => levels.map(v => { const vb = c.vb || 0, u = Math.max(v, vb), a = typeof c.a === "function" ? c.a(u) : c.a; return { a, u, p: sh.pt(a, u) }; }), R = cols.map(row);
      for (const k of [1, -1]) { const m = p => k > 0 ? p : [-p[0], p[1], p[2]];
        for (let i = 0; i + 1 < cols.length; i++) for (let j = 0; j + 1 < levels.length; j++) { const A = R[i][j], B = R[i + 1][j], C = R[i + 1][j + 1], D = R[i][j + 1], v = (levels[j] + levels[j + 1]) / 2, zc = (A.p[2] + C.p[2]) / 2, t = part(cols[i].tag, v, zc); if (t < 0) continue;
          const f = seam && seam(cols[i].tag, v, zc, t), s = f ? [A, B, C, D].map(q => f(q, k)) : []; this.q4(m(A.p), m(B.p), m(C.p), m(D.p), t, [0, (A.p[1] + C.p[1]) / 2 - 0.05, zc * 0.8], ...s); } }
      return this;
    }
    // a piece laid on the skin. yb and yt are heights in meters, or [at a0, at a1]. off is how far it stands proud
    patch(sh, a0, a1, yb, yt, off, part, o = {}) {
      if (o.fine && !this.hi) return this; const one = a0 < 0 && a1 > 0 || o.one, dp = o.depth || 0.03, wob = o.bow || 0;
      // it bends exactly where the skin under it bends, or it would dip under in places
      const lo = Math.min(a0, a1), hi = Math.max(a0, a1), S = sh.src || sh, br = (S.ca || []).flatMap(a => sh.src ? [a, 6 - a] : [a, -a]).filter(a => a > lo + 1e-7 && a < hi - 1e-7), A = [...new Set([lo, ...br, hi])].sort((x, y) => x - y); if (a0 > a1) A.reverse(); const n = A.length - 1, L = S.lv || [], nv = L.length + 1 + (wob ? 3 : 0);
      for (const k of one ? [1] : [1, -1]) { const G = [], N = [];
        for (const a1_ of A) { const t = (a1_ - a0) / (a1 - a0), a = a1_ * k, r = [], rn = [], v0 = sh.v(a, at(yb, t)), v1 = sh.v(a, at(yt, t)); let vs = [v0, ...L.map(v => clamp(v, v0, v1)), v1]; if (wob) vs = [...vs, mix(v0, v1, 0.12), mix(v0, v1, 0.5), mix(v0, v1, 0.88)].sort((x, y) => x - y);
          for (const v of vs) { const p = sh.pt(a, v), q = sh.nor(a, v), f = off + wob * Math.sin((v - v0) / Math.max(1e-5, v1 - v0) * Math.PI); r.push([p[0] + q[0] * f, p[1] + q[1] * f, p[2] + q[2] * f]); rn.push(q); } G.push(r); N.push(rn); }
        const back = (i, j) => { const p = G[i][j], q = N[i][j]; return [p[0] - q[0] * dp, p[1] - q[1] * dp, p[2] - q[2] * dp]; }, inn = (i, j) => { const p = G[i][j], q = N[i][j]; return [p[0] - q[0], p[1] - q[1], p[2] - q[2]]; };
        for (let i = 0; i < n; i++) for (let j = 0; j < nv; j++) this.q4(G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1], part, inn(i, j));
        const ep = o.edge === undefined ? part : o.edge; if (ep >= 0) { const h = nv >> 1, w = n >> 1, m2 = (p, q) => [0, 1, 2].map(e => (p[e] + q[e]) / 2); for (let i = 0; i < n; i++) for (const j of [0, nv]) this.q4(G[i][j], G[i + 1][j], back(i + 1, j), back(i, j), ep, m2(back(i, nv - j), G[i][nv - j])); for (let j = 0; j < nv; j++) for (const i of [0, n]) this.q4(G[i][j], G[i][j + 1], back(i, j + 1), back(i, j), ep, m2(back(n - i, j), G[n - i][j])); } }
      return this;
    }
    // a frame around a patch
    frame(sh, a0, a1, yb, yt, th, off, part, o = {}) { const wd = a => { const X = Math.pow(Math.sin(Math.min(1, Math.abs(a)) * HP), 2 / sh.nf); return Math.min(0.12, Math.max(0.01, sh.x(X + th / sh.w) - Math.abs(a))); }, da = wd(a1), l = t => at(yb, t), h = t => at(yt, t); this.patch(sh, a0, a1, yt, [h(0) + th, h(1) + th], off, part, o); this.patch(sh, a0, a1, [l(0) - th, l(1) - th], yb, off, part, o); if (!o.open) { this.patch(sh, a0 - da, a0, [l(0) - th, l(0) - th], [h(0) + th, h(0) + th], off, part, { ...o, one: a0 < 0 && a1 > 0 }); this.patch(sh, a1, a1 + da, [l(1) - th, l(1) - th], [h(1) + th, h(1) + th], off, part, { ...o, one: a0 < 0 && a1 > 0 }); } return this; }
    // a round thing facing along n
    disc(p, n, r, d, part, cap = part, seg = 14, r2 = r) { n = unit(n); const u = unit(cross(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n)), w = cross(n, u), N = this.hi ? seg : Math.max(6, seg >> 1), R = (q, rr, e) => { const c = Math.cos(q / N * TAU) * rr, s = Math.sin(q / N * TAU) * rr; return [0, 1, 2].map(i => p[i] + u[i] * c + w[i] * s + n[i] * e); }, f = [0, 1, 2].map(i => p[i] + n[i] * d), o = [0, 1, 2].map(i => p[i] - n[i]);
      for (let i = 0; i < N; i++) { this.q4(R(i, r, 0), R(i + 1, r, 0), R(i + 1, r2, d), R(i, r2, d), part, p); const a = R(i, r2, d), b = R(i + 1, r2, d), x = cross([a[0] - f[0], a[1] - f[1], a[2] - f[2]], [b[0] - f[0], b[1] - f[1], b[2] - f[2]]); x[0] * n[0] + x[1] * n[1] + x[2] * n[2] > 0 ? this.tri(f, a, b, cap) : this.tri(f, b, a, cap); } return this; }
    on(sh, a, y, off = 0) { const v = sh.v(a, y), p = sh.pt(a, v), n = sh.nor(a, v); return [[p[0] + n[0] * off, y + n[1] * off, p[2] + n[2] * off], n]; }
    egg(x, y, z, a, b, c, t, back, sq = 0.62) { const U = this.hi ? 10 : 6, V = this.hi ? 7 : 4, e = v => Math.sign(v) * Math.pow(Math.abs(v), sq), f = (i, j) => { const q = i / U * TAU, h = (j / V - 0.5) * Math.PI; return [x + a * e(Math.cos(q)) * e(Math.cos(h)), y + b * e(Math.sin(h)), z + c * e(Math.sin(q)) * e(Math.cos(h))]; }; for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const q = [f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)], zz = (q[0][2] + q[2][2]) / 2; this.q4(...q, back !== undefined && zz > z + c * 0.8 ? back : t, [x, y, z]); } return this; }
    // a bent tube through points
    tube(l, r, t, seg = 6) { const N = this.hi ? seg : 4, ring = l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = unit(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d)), w = cross(d, u); return Array.from({ length: N + 1 }, (_, k) => { const c = Math.cos(k / N * TAU) * r, s = Math.sin(k / N * TAU) * r; return [0, 1, 2].map(e => p[e] + u[e] * c + w[e] * s); }); }); for (let i = 0; i + 1 < l.length; i++) for (let k = 0; k < N; k++) this.q4(ring[i][k], ring[i][k + 1], ring[i + 1][k + 1], ring[i + 1][k], t, [0, 1, 2].map(e => (l[i][e] + l[i + 1][e]) / 2)); return this; }
    // spin an outline [[x, r, part]] around the axle
    lathe(x0, k, y, z, prof, seg) { const f = (q, i) => { const c = i / seg * TAU; return [x0 + k * q[0], y + Math.cos(c) * q[1], z + Math.sin(c) * q[1]]; }; for (let j = 0; j + 1 < prof.length; j++) for (let i = 0; i < seg; i++) { const A = prof[j], B = prof[j + 1], a = f(A, i), b = f(A, i + 1), c = f(B, i + 1), d = f(B, i), nx = (B[1] - A[1]), nr = -(B[0] - A[0]), an = (i + 0.5) / seg * TAU, mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2], sg = A[3] || 1, n = [-nx * k * sg, -nr * Math.cos(an) * sg, -nr * Math.sin(an) * sg]; if (Math.abs(A[1]) < 1e-5 && Math.abs(B[1]) < 1e-5) continue;
        const o = [mid[0] - n[0], mid[1] - n[1], mid[2] - n[2]]; if (A[1] < 1e-5) this.tri3(a, c, d, B[2], o); else if (B[1] < 1e-5) this.tri3(a, b, d, B[2], o); else this.q4(a, b, c, d, B[2], o); } }
    tri3(a, b, c, t, o) { const n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]); return n[0] * (a[0] - o[0]) + n[1] * (a[1] - o[1]) + n[2] * (a[2] - o[2]) > 0 ? this.tri(a, b, c, t) : this.tri(a, c, b, t); }
    // tire, rim, brake and spokes. out is the outside face
    // open: you can see the back of it, so far off it needs one
    wheel(z, r, w, out, st) { const dish = st.dish !== undefined;
      for (const k of [-1, 1]) { const s0 = this.p.length / 3, hi = this.hi, x0 = k * (out - w), R = r * (st.rim || 0.68), seg = hi ? st.seg || 22 : 10, rim = st.col === undefined ? P.alloy : st.col, T = P.rubber, kn = st.knob ? 0.03 : 0;
        this.lathe(x0, k, r, z, hi ? [[0.012, R, T], [0, r * 0.88, T], [0.014, r * 0.965, T], [0.036, r - kn, T], [w * 0.36, r - kn, T], [w * 0.38, r - 0.01 - kn, T], [w * 0.43, r - 0.01 - kn, T], [w * 0.45, r - kn, T], [w * 0.57, r - kn, T], [w * 0.59, r - 0.01 - kn, T], [w * 0.64, r - 0.01 - kn, T], [w * 0.66, r - kn, T], [w - 0.036, r - kn, T], [w - 0.014, r * 0.965, T], [w, r * 0.88, T], [w - 0.004, R * 1.03, T], [w + 0.004, R, rim], [w - 0.012, R * 0.955, rim], [w - 0.1, R * 0.9, dish ? rim : P.gun], [w - 0.105, 0, dish ? st.dish : P.black]] : [...(st.open ? [[0, 0, P.black]] : []), [0, R, T], [0, r * 0.92, T], [0.03, r, T], [w - 0.03, r, T], [w, r * 0.92, T], [w, R, T], [w - 0.03, R * 0.92, rim], [w - 0.06, 0, dish ? st.dish : P.black]], seg);
        const at2 = (x, rr, a) => [x0 + k * x, r + Math.cos(a) * rr, z + Math.sin(a) * rr], bar = (a, r0, r1, w0, w1, x1, x2, d, t) => { const f = (x, rr, h) => { const c = Math.cos(a), s = Math.sin(a); return [x0 + k * x, r + c * rr - s * h, z + s * rr + c * h]; }, A = [f(x1, r0, -w0), f(x1, r0, w0)], B = [f(x2, r1, -w1), f(x2, r1, w1)], A2 = [f(x1 - d, r0, -w0 * 1.5), f(x1 - d, r0, w0 * 1.5)], B2 = [f(x2 - d, r1, -w1 * 1.5), f(x2 - d, r1, w1 * 1.5)], o = f((x1 + x2) / 2 - d, (r0 + r1) / 2, 0); this.q4(A[0], A[1], B[1], B[0], t, o); this.q4(A[0], B[0], B2[0], A2[0], t, o); this.q4(A[1], B[1], B2[1], A2[1], t, o); };
        if (st.knob && hi) for (let i = 0; i < 26; i++) for (const e of [0, 1]) { const a = (i + e * 0.5) / 26 * TAU, x1 = e ? 0.0 : w * 0.53, x2 = e ? w * 0.47 : w, c = 0.042, f = (x, rr, q) => at2(x, rr, a + q); const o = f((x1 + x2) / 2, r - 0.08, 0); this.q4(f(x1 + 0.01, r, -c), f(x2 - 0.01, r, -c), f(x2 - 0.01, r, c), f(x1 + 0.01, r, c), T, o); for (const q of [-c, c]) this.q4(f(x1, r, q), f(x2, r, q), f(x2, r - 0.035, q * 1.2), f(x1, r - 0.035, q * 1.2), T, o); const xe = e ? x1 : x2; this.q4(f(xe, r, -c), f(xe, r, c), f(xe, r - 0.07, c), f(xe, r - 0.07, -c), T, o); }
        if (hi && !dish) this.lathe(x0, k, r, z, [0.1, 0.08, 0.08].map((d, i) => [w - d, R * (i > 1 ? 0.42 : 0.8), st.rot || P.alloy]), 16);
        const hub = w - (st.deep || 0.02), n = st.n || 5; if (dish) { if (hi) { for (let i = 0; i < (st.holes || 8); i++) { const a = i / (st.holes || 8) * TAU; this.disc(at2(w - 0.102, R * 0.68, a), [k, 0, 0], R * 0.1, 0.004, P.black, P.black, 6); } this.lathe(x0, k, r, z, [[w - 0.1, R * 0.42, P.chrome], [w - 0.045, R * 0.38, P.chrome], [w - 0.03, R * 0.2, P.chrome], [w - 0.026, 0, P.chrome]], 14); } }
        else for (let i = 0; i < n; i++) { const a = i / n * TAU; if (st.kind === "twin") for (const e of hi ? [-1, 1] : [0]) bar(a + e * 0.17, R * 0.16, R * 0.97, 0.016, hi ? 0.014 : 0.035, hub, w - 0.012, 0.045, rim); else if (st.kind === "cap") bar(a, R * 0.1, R * 0.96, R * 0.05, R * 0.2, hub + 0.012, w - 0.006, 0.03, rim); else bar(a, R * 0.14, R * 0.97, st.fat || 0.035, st.fat2 || 0.028, hub, w - 0.012, 0.05, rim); }
        if (hi && !dish) { this.lathe(x0, k, r, z, [[hub - 0.05, R * 0.27, rim], [hub + 0.004, R * 0.24, rim], [hub + 0.008, R * 0.13, rim], [hub + 0.016, R * 0.12, P.gun], [hub + 0.02, 0, P.gun]], 12); for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * TAU; this.disc(at2(hub - 0.004, R * 0.185, a), [k, 0, 0], 0.011, 0.016, P.chrome, P.chrome, 6); } if (st.cal !== undefined) { const f = (x, rr, q) => at2(x, rr, HP + q); for (let i = 0; i < 4; i++) { const q0 = -0.4 + i * 0.2, q1 = q0 + 0.2; this.sm.push(0); this.q4(f(w - 0.055, R * 0.84, q0), f(w - 0.055, R * 0.84, q1), f(w - 0.055, R * 0.5, q1), f(w - 0.055, R * 0.5, q0), st.cal, [x0, r, z]); } } }
        this.w.push([s0, this.p.length / 3, k * (out - w / 2), r, z, z < 0 ? 1 : 0]); }
    }
    // normals: smooth where faces meet softly, hard where they don't. then shared corners get merged, so a phone has less to chew on
    done(crease = 0.74) {
      const p = this.p, n = p.length / 3, nf = n / 3, fn = new Float32Array(n), un = new Float32Array(n), H = new Map(), key = new Int32Array(n), next = new Int32Array(n).fill(-1), head = [];
      for (let i = 0; i < n; i++) { const h = (Math.round(p[i * 3] * 400) + 4096) * 67108864 + (Math.round(p[i * 3 + 1] * 400) + 2048) * 8192 + Math.round(p[i * 3 + 2] * 400) + 4096; let q = H.get(h); if (q === undefined) { q = head.length; H.set(h, q); head.push(-1); } key[i] = q; next[i] = head[q]; head[q] = i; }
      for (let f = 0; f < nf; f++) { const o = f * 9, ux = p[o + 3] - p[o], uy = p[o + 4] - p[o + 1], uz = p[o + 5] - p[o + 2], vx = p[o + 6] - p[o], vy = p[o + 7] - p[o + 1], vz = p[o + 8] - p[o + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1; fn[f * 3] = x; fn[f * 3 + 1] = y; fn[f * 3 + 2] = z; un[f * 3] = x / l; un[f * 3 + 1] = y / l; un[f * 3 + 2] = z / l; }
      const sx = new Float32Array(n).fill(0.5), sy = new Float32Array(n).fill(0.5), wh = new Float32Array(n * 4), pc = new Uint8Array(n), own = []; for (const [a, b, k] of this.k.reverse()) pc.fill(k, a, b); for (const [i, u, v] of this.s) { sx[i] = u; sy[i] = v; } for (const [a, b, ...q] of this.w) for (let i = a; i < b; i++) wh.set(q, i * 4);
      const V = new Map(), O = { p: [], n: [], a: [], s: [], w: [] }, idx = new Uint32Array(n); let c = 0;
      for (let i = 0; i < n; i++) { const f = (i / 3 | 0) * 3; let x = 0, y = 0, z = 0; for (let j = head[key[i]]; j >= 0; j = next[j]) { const g = (j / 3 | 0) * 3; if (un[f] * un[g] + un[f + 1] * un[g + 1] + un[f + 2] * un[g + 2] > crease) { x += fn[g]; y += fn[g + 1]; z += fn[g + 2]; } } const l = Math.hypot(x, y, z); if (l < 1e-9) { x = 0; y = 1; z = 0; } else { x /= l; y /= l; z /= l; }
        const k = key[i] + "," + this.a[i] + "," + (Math.round(x * 40) * 10000 + Math.round(y * 40) * 100 + Math.round(z * 40)) + "," + Math.round(sx[i] * 500) + "," + Math.round(sy[i] * 500) + "," + wh[i * 4 + 1] * wh[i * 4] + "," + pc[i]; let q = V.get(k); if (q === undefined) { q = c++; V.set(k, q); O.p.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); O.n.push(x, y, z); O.a.push(this.a[i]); own.push(pc[i]); O.s.push(sx[i], sy[i]); O.w.push(wh[i * 4], wh[i * 4 + 1], wh[i * 4 + 2], wh[i * 4 + 3]); } idx[i] = q; }
      const ix = []; for (let i = 0; i < n; i += 3) if (idx[i] !== idx[i + 1] && idx[i + 1] !== idx[i + 2] && idx[i] !== idx[i + 2]) ix.push(idx[i], idx[i + 1], idx[i + 2]);
      const g = new THREE.BufferGeometry(); g.userData.cab = this.cab; g.userData.mir = this.mir; g.userData.own = own; g.userData.cuts = this.cuts; for (const [k, l, s] of [["position", O.p, 3], ["normal", O.n, 3], ["part", O.a, 1], ["seam", O.s, 2], ["whl", O.w, 4]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(l), s)); g.setIndex(new THREE.BufferAttribute(c < 65536 ? new Uint16Array(ix) : new Uint32Array(ix), 1)); return g;
    }
  }

  // the lower body: skin with the wheel arches cut out, hood and trunk lid, wheel wells and a floor
  function body(m, o) {
    const hi = m.hi, sh = new Shell(o), ln = []; for (const c of sh.arches) c.y = c.r;
    const doors = o.doors || [], q = z => { if (!doors.length) return 0.5; if (z < doors[0]) return 1 - clamp((doors[0] - z) * 0.5, 0, 0.45); for (let i = 1; i < doors.length; i++) if (z < doors[i]) return i + (z - doors[i - 1]) / (doors[i] - doors[i - 1]); return doors.length + clamp((z - doors[doors.length - 1]) * 0.5, 0, 0.45); };
    const plain = [], add = a => plain.push(a); for (const x of hi ? [0, 0.12, 0.25, 0.4, 0.55, 0.68, 0.8, 0.9, 0.96] : [0, 0.35, 0.68, 0.9]) { add(sh.x(x)); add(sh.xr(x)); } add(hi ? 0.93 : 1); add(hi ? 2.07 : 2);
    for (const z of span(sh.zf + sh.Rf, sh.zr - sh.Rr, hi ? 16 : 5)) add(sh.z(z)); for (const z of [...doors, ...(o.cuts || [])]) add(sh.z(z));
    let cols = plain.filter(a => !sh.arches.some(c => Math.abs(sh.nom(a) - c.z) < c.R + 0.015 && a > 0.3 && a < 2.7)).map(a => ({ a, vb: 0 }));
    for (const c of sh.arches) { const N = hi ? 18 : 8; for (const e of [-1, 1]) cols.push({ a: sh.z(c.z + e * c.R), vb: 0, o: e < 0 ? -1 : 1 }); for (let i = 0; i <= N; i++) { const t = i / N * Math.PI, a = sh.z(c.z - Math.cos(t) * c.R), y = c.y + Math.sin(t) * c.R; cols.push({ a, vb: sh.v(a, y), o: 0, arch: c }); } }
    cols.sort((a, b) => a.a - b.a || (a.o || 0) - (b.o || 0)); cols = cols.filter((c, i) => c.arch || c.o || !i || c.a - cols[i - 1].a > 1e-7);
    cols.forEach((c, i) => { const n = cols[i + 1]; c.tag = c.arch && n && n.arch ? "arch" : ""; });
    let lv = sh.levels; if (hi) lv = lv.flatMap((v, i) => i && v - lv[i - 1] > 0.17 ? [(v + lv[i - 1]) / 2, v] : [v]); else lv = lv.filter((v, i) => i === 0 || i === lv.length - 1 || (o.keep || [0.5, 0.9]).some(k => Math.abs(k - v) < 0.05) || i % 3 === 0);
    sh.ca = plain; sh.lv = lv; const paint = o.paint || (() => P.paint), clad = o.clad || 0.07;
    m.skin(sh, cols, lv, (t, v, z) => v < clad ? P.trim : paint(z, v), (t, v, z, k) => v > clad && v < 0.985 && doors.length && z > doors[0] - 0.4 && z < doors[doors.length - 1] + 0.4 ? p => [q(p.p[2]), 0.5] : null);
    for (const c of sh.arches) { const l = cols.filter(q => q.arch === c), xi = sh.w - (o.well || 0.34); for (const k of [1, -1]) { const E = l.map(q => { const p = sh.pt(q.a, q.vb); return [p[0] * k, p[1], p[2]]; }), low = e => [e[0], sh.bot(e[2]), e[2]], pts = [low(E[0]), ...E, low(E[E.length - 1])], g = (p, x) => [k * x, p[1], p[2]], ctr = [0, c.y, c.z];
      for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], m2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], out = [m2[0], m2[1] * 2 - ctr[1] + 0.02, m2[2] * 2 - ctr[2]], a1 = [a[0] - k * 0.035, a[1], a[2]], b1 = [b[0] - k * 0.035, b[1], b[2]]; m.q4(a, b, b1, a1, o.lip === undefined ? P.paint : o.lip, out); m.q4(a1, b1, g(b, xi), g(a, xi), P.black + 0, out); m.tri3(g(a, xi), g(b, xi), [k * xi, c.y, c.z], P.black, [0, c.y, c.z]); } } }
    // the top: hood, shoulders, trunk lid
    const cap = o.cap || {}, xs = hi ? [...new Set([0, 0.15, 0.3, 0.45, 0.58, 0.68, 0.76, ...(cap.xs || [])])].filter(x => x < sh.w - 0.12).sort((a, b) => a - b) : [...new Set([0, 0.4, ...(cap.xs || [])])].sort((a, b) => a - b), bump = cap.bump || (() => 0), cr = cap.crown === undefined ? 0.035 : cap.crown, E = cols.map(c => sh.pt(c.a, 1)), F = E.map(e => { const k = sm(0, 0.4, e[2] - E[0][2]) * sm(0, 0.3, E[E.length - 1][2] - e[2]), r = xs.map(x => { const X = Math.min(x, e[0]); return [X, e[1] + (cr * (1 - (X / Math.max(0.01, e[0])) ** 2) + bump(X, e[2])) * k, e[2]]; }); r.push(e); return r; });
    const hx = cap.hx || 0.7, hz = cap.hz || [], skip = o.hole || (() => false);
    for (const k of [1, -1]) for (let i = 0; i + 1 < F.length; i++) for (let j = 0; j + 1 < F[0].length; j++) { const l = [F[i][j], F[i + 1][j], F[i + 1][j + 1], F[i][j + 1]], zc = (l[0][2] + l[2][2]) / 2, xc = (l[0][0] + l[2][0]) / 2; if (skip(xc, zc)) continue; const g = l.map(p => [p[0] * k, p[1], p[2]]), hzz = hz.filter(h => Math.abs(h[0] - zc) < 1.6), inz = hz.length && hz.some(h => zc > h[1] && zc < h[2]);
      const s = inz && hi ? l.map(p => { let b = 0.5; for (const h of hz) if (zc > h[1] && zc < h[2]) b = Math.abs(p[2] - h[0]) < 0.45 ? 1 + (p[2] - h[0]) : 1.45; return [xc < hx ? b : 0.5, clamp((p[0] - hx) * 1.0, -0.45, 0.45)]; }) : []; m.q4(...g, cap.part ? cap.part(xc, zc, k) : paint(zc, 1), [0, l[0][1] - 1, zc], ...s); }
    // floor
    if (o.floor !== 0) { const zs = [sh.zf + 0.3, ...sh.arches.flatMap(c => [c.z - c.R, c.z + c.R]), sh.zr - 0.3]; for (let i = 0; i + 1 < zs.length; i++) { const inA = i % 2, w = inA ? sh.w - (o.well || 0.34) : sh.w - 0.1, y = sh.bot((zs[i] + zs[i + 1]) / 2) + 0.03; if (zs[i + 1] > zs[i]) m.box(0, y, (zs[i] + zs[i + 1]) / 2, w * 2, 0.07, zs[i + 1] - zs[i], P.black); } }
    return sh;
  }

  // the cab. wins: side windows [z at the bottom front, z bottom back, top front, top back] in meters, A and C are the slanted ends. a 7th number bows the back edge out
  function cab(m, o) {
    const hi = m.hi, sh = new Shell({ slope: true, Rf: 0.2, Rr: 0.18, nf: 3, nr: 3, ...o, bot: z => o.bot(z) - 0.03 }), g0 = o.g0 || 0.07, g1 = o.g1 || 0.86, cols = [], push = (a, tag) => cols.push({ a, tag }), seg = (f, g, n, tag) => { for (let i = 0; i < n; i++) push(v => mix(f(v), g(v), i / n), tag); };
    const c = k => () => k, W0 = sh.x(o.wx || 0.9), rx = typeof o.rx === "function" ? o.rx : () => o.rx || 0.88, gR = o.gR || g0, R0 = v => sh.xr(rx(v)), side = (zb, zt, bow = 0) => v => { const t = clamp((v - g0) / (g1 - g0), -0.1, o.lid || 1.2), z = mix(zb, zt, t) + bow * 4 * Math.max(0, t * (1 - t)); return clamp(sh.z(z, v), 0.96, 2.04); }, tw = 0.022;
    const nA = o.fine ? 10 : hi ? 6 : 2; seg(c(0), c(W0), nA, "W"); push(c(W0), "t"); let prev = c(W0 + 0.03); push(prev, "p"); if (hi) push(c((W0 + 1) / 2 + 0.02), "p"); push(c(0.985), "p");
    for (const w of o.wins) { const f = side(w[0], w[2]), b = side(w[1], w[3], w[6]), f1 = side(w[0] + tw, w[2] + tw), b1 = side(w[1] - tw, w[3] - tw, w[6]); push(f, "t"); seg(f1, b1, o.fine ? 6 : hi ? 4 : 1, w[4] || "G"); push(b1, "t"); push(b, w[5] || "p"); }
    if (hi) push(c(2.03), "p"), push(v => (R0(v) + 2) / 2, "p"); push(v => R0(v) - 0.03, "t"); seg(R0, c(3), nA, o.noR === "B" ? "B" : o.noR ? "p" : "R"); push(c(3), "");
    const lv = [0, g0 - 0.02, g0, ...(gR > g0 ? [gR - 0.03, gR] : []), ...(hi ? span(g0, g1, o.fine ? 9 : 5).slice(1, -1) : [0.5]), g1, g1 + 0.02, ...sh.levels.filter(v => v > g1 + 0.03)].sort((a, b) => a - b), paint = o.paint || (() => P.paint), W = m.half || sh.w;
    m.skin(sh, cols, lv, (t, v, z) => { const g = t === "R" ? gR : g0, gl = v > g && v < g1, tr = v > g - (g > g0 ? 0.03 : 0.02) && v < g1 + 0.02; if (t === "B") return tr ? P.black : paint(z, v); if (t === "G" || t === "W" || t === "R") return gl ? P.glass : tr ? P.black : paint(z, v); if (t === "t") return tr ? P.black : paint(z, v); if (t === "V") return paint(z, v); return paint(z, v); },
      (t, v, z, part) => part === P.glass ? (q, k) => [(t === "W" ? 10 : 20) + clamp((q.u - g0) / (g1 - g0), 0, 1), q.p[0] * k / W] : null);
    // roof
    const cs = cols.map(q => sh.pt(q.a(1), 1)), xs = hi ? [0, 0.2, 0.36, 0.5] : [0, 0.35], cr = o.crown === undefined ? 0.045 : o.crown, z0 = cs[0][2], z1 = cs[cs.length - 1][2], F = cs.map(e => { const k = Math.min(1, Math.sqrt(sm(-0.02, 0.5, e[2] - z0) * sm(-0.02, 0.5, z1 - e[2]))); return [...xs.map(x => { const X = Math.min(x, e[0]); return [X, e[1] + cr * (1 - (X / Math.max(0.01, e[0])) ** 2) * k, e[2]]; }), e]; });
    // the skin's columns bunch up at the pillars, so the roof gets its own even rows
    for (const k of [1, -1]) for (let i = 0; i + 1 < F.length; i++) for (let j = 0; j + 1 < F[0].length; j++) { const l = [F[i][j], F[i + 1][j], F[i + 1][j + 1], F[i][j + 1]], zc = (l[0][2] + l[2][2]) / 2; m.q4(...l.map(p => [p[0] * k, p[1], p[2]]), o.roof ? o.roof((l[0][0] + l[2][0]) / 2, zc) : paint(zc, 1), [0, l[0][1] - 1, zc]); }
    m.cab = { sh, cols, lv, g0, g1, gR, F, W0, half: W };      // the cockpit gets built from the inside of this
    sh.roofY = (x, z) => { const e = sh.top(z); return e + cr * 0.9; };
    if (hi) { for (const [a, b] of o.wipe || [[-0.62, -0.08], [0.02, 0.56]]) { const A = Math.sign(a) * sh.x(Math.abs(a)), B = Math.sign(b) * sh.x(Math.abs(b)), yb = m.on(sh, 0, sh.hts(0)[0])[0][1]; const p = t => m.on(sh, mix(A, B, t), yb + (sh.top(0) - yb) * mix(0.09, 0.13, t), 0.012)[0]; m.tube([p(0), p(0.5), p(1)], 0.009, P.wiper, 4); } }
    return sh;
  }

  // little helpers the cars share
  const mirror = (m, x, y, z, t, w = 0.11, h = 0.075) => { m.mir = [x + w * 0.9, y, z + 0.074, w, h]; for (const k of [-1, 1]) { m.egg(k * (x + w * 0.9), y, z, w, h, 0.07, t, P.glass); m.box(k * x, y - h * 0.9, z + 0.01, 0.12, 0.035, 0.05, P.black); } };
  const handles = (m, sh, zs, y, t, l = 0.17) => { for (const z of zs) { m.patch(sh, sh.z(z - l * 0.62), sh.z(z + l * 0.62), y - 0.028, y + 0.028, 0.002, P.black, { n: 1, fine: 1, edge: -1 }); m.patch(sh, sh.z(z - l / 2), sh.z(z + l / 2), y - 0.012, y + 0.014, 0.024, t, { n: 2, fine: 1, depth: 0.012 }); } };
  // the tail counts on past 3 to the other side
  const around = sh => ({ src: sh, pt: (a, v) => sh.pt(a > 3 ? a - 6 : a, v), nor: (a, v) => sh.nor(a > 3 ? a - 6 : a, v), v: (a, y) => sh.v(a > 3 ? a - 6 : a, y) });
  const rearC = (m, sh, X, yb, yt, off, part, o = {}) => { const a = sh.xr(X); return m.patch(around(sh), a, 6 - a, yb, yt, off, part, { one: 1, ...o }); };
  const frontC = (m, sh, X, yb, yt, off, part, o = {}) => { const a = sh.x(X); return m.patch(sh, -a, a, yb, yt, off, part, { n: 6, ...o }); };
  const slats = (m, sh, X, yb, yt, n, off, part, th = 0.014) => { for (let i = 0; i < n; i++) { const y = mix(yb, yt, (i + 0.5) / n); frontC(m, sh, X, y - th / 2, y + th / 2, off, part, { fine: 1, depth: 0.02 }); } };
  const ribs = (m, sh, X, yb, yt, n, off, part, th = 0.006) => { if (m.hi) for (let i = 0; i < n; i++) { const x = mix(-X, X, (i + 0.5) / n), e = v => Math.sign(v) * sh.x(Math.abs(v)); m.patch(sh, e(x - th / sh.w), e(x + th / sh.w), yb, yt, off, part, { one: 1, n: 1, nv: 1, depth: 0.015, edge: -1 }); } };
  const signRear = (m, sh, y) => { rearC(m, sh, 0.2, y, y + 0.17, 0.006, P.black, { n: 2, depth: 0.02 }); rearC(m, sh, 0.165, y + 0.015, y + 0.155, 0.012, P.white, { n: 2, depth: 0.01 }); };
  const lightbar = (m, y, z, w = 0.62) => { m.box(0, y, z, w * 2, 0.04, 0.3, P.black); for (const k of [-1, 1]) { m.box(k * w * 0.62, y + 0.04, z, w * 0.72, 0.09, 0.27, k < 0 ? P.sirenR : P.sirenB, 0.9); m.box(k * (w - 0.03), y + 0.04, z, 0.05, 0.1, 0.24, P.lens, 0.85); m.box(k * w * 0.7, y - 0.05, z, 0.05, 0.06, 0.2, P.black); } m.box(0, y + 0.04, z, w * 0.42, 0.08, 0.25, P.lens, 0.9); m.box(0, y + 0.12, z, w * 0.4, 0.012, 0.24, P.black); };
  const tips = (m, xs, y, z, r = 0.04) => { for (const x of xs) { m.cyl(x, y, z, r, 0.16, "z", P.chrome, m.hi ? 12 : 6); m.cyl(x, y, z + 0.082, r * 0.8, 0.006, "z", P.black, m.hi ? 10 : 6); } };
  const fin = (m, y, z) => m.hi && m.box(0, y - 0.045, z, 0.05, 0.075, 0.18, P.black, 0.35);

  return { Shell, Car, body, cab, crv, lin, sm, mix, span, mirror, handles, rearC, frontC, slats, ribs, signRear, lightbar, tips, fin, around };
})();
