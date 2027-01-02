// haircuts for people somebody made up (looks.js). every one's a few hundred locks of hair, each lock a skinny ribbon with a picture of strands on it, laid over a thin layer that's just there so you can't see scalp.
// grow.js feels out the head first. then every lock starts at a root, gets combed whichever way that haircut goes, falls when it runs out of head, and lays on whatever it lands on.
// everything's in meters from between the eyes on that body: x is across, y is up, z is ahead. a spot on a head is how far around it is (0 is the nose, half a turn is the back) and how high.
"use strict";
const LOCKS = (() => {
  const R = Math.PI / 180, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, rnd = i => (Math.sin(i * 12.9898 + 4.1) * 43758.5453 % 1 + 1) % 1;
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a); return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 1, 0]; }, mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], aim = (a, e) => [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];

  // ---------------------------------------------------------------- the picture. red is how light a strand is, green is a number that's different for every strand, and the clear part is where there isn't one
  // the top of it is hair packed solid, then a strip of stubble, and both go around forever. the bottom half is eight kinds of lock: three full ones, one with the strands all spread out for short hair, a thin one, a flat one for curls, and two little tangles for afros
  let pic = null; const W = 1024, H = 256, SOLID = 192, LANES = 8, FULL = [0, 1, 2], COMB = 3, WISP = 4, CURL = 5, FUZZ = [6, 7];
  function picture() {
    if (pic) return pic; let seed = 409; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, D = new Uint8Array(W * H * 8), tone = [], own = [], top = [], end = [], wob = [];
    for (let i = 0; i < W; i++) { tone.push(r()); own.push(r()); wob.push(r() * TAU); top.push(r() * r() * 22); end.push(r() * 26); }
    for (let y = 0; y < SOLID; y++) for (let x = 0; x < W; x++) { const w = x + Math.sin(y * 0.03 + 1) * 2.5, i = (Math.floor(w) % W + W) % W, j = (i + 1) % W, f = w - Math.floor(w), at = a => a[i] * (1 - f) + a[j] * f, o = (y * W + x) * 4; D[o] = clamp(75 + 95 * at(tone) + 16 * Math.sin(y * 0.05 + wob[i]) + 26 * Math.sin(x / W * TAU * 11 + 2) * Math.sin(x / W * TAU * 4), 0, 255); D[o + 1] = 255 * at(own); D[o + 3] = y < top[i] || SOLID - y < end[i] ? 0 : 255; }
    // stubble. every little hair has its own number, so it thins out one hair at a time
    for (let y = SOLID; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4; D[o] = 95; D[o + 1] = 235; D[o + 3] = 255; }
    for (let i = 0; i < 7000; i++) { const x = Math.floor(r() * W), y = SOLID + Math.floor(r() * 64), v = 85 + 90 * r(), g = 215 * r(), n = 3 + r() * 5, q = (r() - 0.5) * 0.8; for (let e = 0; e < n; e++) for (let f = 0; f < 2; f++) { const o = ((SOLID + (y - SOLID + e) % 64) * W + (Math.round(x + f + e * q) + W) % W) * 4; D[o] = v; D[o + 1] = g; } }
    const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d", { willReadFrequently: true }), L = W / LANES; g.lineCap = "round";
    for (let k = 0; k < LANES; k++) {
      const mid = (k + 0.5) * L, half = L / 2 - 7; g.save(); g.beginPath(); g.rect(k * L + 2, 0, L - 4, H); g.clip();
      if (FUZZ.includes(k)) { for (let i = 0; i < 34; i++) { const v = Math.round(70 + 130 * r()), x0 = mid + (r() - 0.5) * half * 0.5, x1 = mid + (r() - 0.5) * half * 1.35, y1 = H * (0.05 + 0.75 * Math.sqrt(r())), n = 5 + r() * 8, q = 5 + r() * 9, ph = r() * TAU; g.strokeStyle = `rgb(${v},${Math.round(r() * 255)},0)`; g.lineWidth = 1.5 + r(); g.beginPath(); for (let e = 0; e <= 60; e++) { const u = e / 60, z = u * n * TAU + ph; g.lineTo(clamp(lerp(x0, x1, u) + Math.cos(z) * q, k * L + 6, (k + 1) * L - 6), 6 + y1 * u + Math.sin(z) * q * 0.8 * u); } g.stroke(); } }
      else { const N = k === WISP ? 14 : k === COMB ? 30 : k === CURL ? 110 : 120; for (let i = 0; i < N; i++) {
        // strands fan out a little in the middle and come together at the tip, and they don't all quit at the same place
        const q = k === WISP ? r() * 2 - 1 : (i + r()) / N * 2 - 1, v = Math.round(78 + 118 * r()), y0 = k === COMB ? 2 + r() * 90 : 2 + r() * r() * 26 + 10 * Math.abs(q), y1 = k === COMB ? H * (0.5 + 0.48 * r()) : k === CURL ? H - 2 - r() * 20 : H * (k === WISP ? 0.75 + 0.24 * r() : 1 - 0.02 - (0.1 + 0.34 * Math.abs(q)) * r()), bow = (r() - 0.5) * 12, tip = k === CURL ? 0.7 : k === COMB ? 0.75 + 0.2 * r() : 0.12 + 0.3 * r() + (k % 4) * 0.05, lean = k === WISP || k === COMB ? (r() - 0.5) * 26 : [0, 11, -11, 0][k % 4];
        g.strokeStyle = `rgb(${v},${Math.round(r() * 255)},0)`; g.lineWidth = k === WISP ? 1.6 : k === COMB ? 2.4 + r() * 1.6 : 1.8 + r() * 1.4; g.beginPath(); for (let e = 0; e <= 24; e++) { const u = e / 24, y = lerp(y0, y1, u), z = y / H; g.lineTo(mid + q * half * (0.86 + 0.14 * Math.sin(z * 3)) * lerp(1, tip, ss(0.35, 1, z)) + bow * Math.sin(z * Math.PI) + lean * z * z, y); } g.stroke();
      } } g.restore();
    }
    const I = g.getImageData(0, 0, W, H).data; for (let i = 0; i < W * H; i++) { const o = (W * H + i) * 4, a = I[i * 4 + 3]; D[o] = a > 8 ? I[i * 4] : 110; D[o + 1] = a > 8 ? I[i * 4 + 1] : 128; D[o + 3] = a; }
    return framed(D);
  }
  // the salon sends its picture over too (salon.js), so it only ever gets painted once
  function framed(D) {
    if (pic) return pic; pic = new THREE.DataTexture(D, W, H * 2, THREE.RGBAFormat); pic.wrapS = THREE.RepeatWrapping; pic.magFilter = THREE.LinearFilter; pic.minFilter = THREE.LinearMipmapLinearFilter; pic.generateMipmaps = true; pic.anisotropy = 4; pic.needsUpdate = true; return pic;
  }

  // ---------------------------------------------------------------- a pile of ribbons and sheets. dir is which way the hair runs there, for the shine. lk is how light, how much of it's there (0 to 1) and how shiny
  function pile(h, far) {
    const P = [], N = [], U = [], T = [], K = [], X = [], C = h.C;
    // out from the head. under your ears it's out from the neck
    const out = p => { const d = [p[0], Math.max(0.012, p[1] - C[1]), p[2] - C[2]]; return unit(d); };
    const vert = (p, n, u, v, t, a, b, c) => { P.push(...p); N.push(...n); U.push(u, v); T.push(...t); K.push(a, b, c); };
    return {
      out, get size() { return X.length / 3; },
      // one lock down pts, w(how far along) wide. roll tips it on its side, tone is how light
      lock(pts, w, lane = 0, tone = 1, roll = 0, o = {}) {
        const n = pts.length - 1; if (n < 1) return; const nu = far || o.flat ? 1 : 2, b = P.length / 3, u0 = (lane + 0.05) / LANES, u1 = (lane + 0.95) / LANES, flip = rnd(pts[0][0] * 9e3 + pts[0][2] * 7e3) > 0.5;
        for (let j = 0; j <= n; j++) {
          const v = j / n, p = pts[j], t = unit(add(pts[Math.min(n, j + 1)], pts[Math.max(0, j - 1)], -1)), up = o.up ? o.up(j, p) : out(p); let side = cross(t, up); side = Math.hypot(...side) < 0.05 ? unit(cross(t, [0.3, 0.2, 1])) : unit(side); const face = unit(cross(side, t)), a = roll * (0.3 + 0.7 * v), sd = add(face.map(q => q * Math.sin(a)), side, Math.cos(a)), nr = unit(cross(sd, t)), x = w(v);
          for (let i = 0; i <= nu; i++) { const q = i / nu * 2 - 1; vert(add(add(p, sd, q * x), nr, nu > 1 && !i % 2 ? 0 : (1 - q * q) * x * 0.4), o.out || unit(add(add(up.map(e => e * 0.75), nr, 0.25), sd, q * 0.32)), lerp(u0, u1, flip ? 1 - i / nu : i / nu), 0.5 + lerp(0.004, 0.496, lerp(o.v0 || 0, 1, v)), t, tone * lerp(o.root === undefined ? 0.6 : o.root, 1.08, ss(0, 0.45, v)), o.soft ? ss(0, o.soft, v) * (o.fade ? 1 - ss(1 - o.fade, 1, v) : 1) : 1, o.shine === undefined ? 1 : o.shine); }
        }
        for (let j = 0; j < n; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i; X.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2); }
      },
      // a sheet. to(i, j) says where, 0 to 1 both ways, and j runs down the hair. wide is how many times the picture goes across it, and it's stubble if that's under 0. look(i, j) says how light, how much and how shiny
      sheet(nu, nv, to, wide = 1, v0 = 0, v1 = 1, smooth = 0, look = null) {
        let g = []; for (let j = 0; j <= nv; j++) { g.push([]); for (let i = 0; i <= nu; i++) g[j].push(to(i / nu, j / nv, i, j)); }
        for (let k = 0; k < smooth; k++) g = g.map((r, j) => r.map((p, i) => i && i < nu && j && j < nv ? p.map((v, e) => v * 0.4 + 0.15 * (g[j][i - 1][e] + g[j][i + 1][e] + g[j - 1][i][e] + g[j + 1][i][e])) : p));
        const b = P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = g[j][i], t = unit(add(g[Math.min(nv, j + 1)][i], g[Math.max(0, j - 1)][i], -1)), x = add(g[j][Math.min(nu, i + 1)], g[j][Math.max(0, i - 1)], -1); let n = cross(t, x); n = Math.hypot(...n) < 1e-7 ? out(p) : unit(n); if (wide < 0) n = out(p); else if (dot(n, out(p)) < -0.2) n = n.map(q => -q); const l = look ? look(i / nu, j / nv) : [1, 1, 1]; vert(p, n, i / nu * Math.abs(wide), wide < 0 ? (j % 2 ? 0.394 : 0.481) : lerp(0.004, 0.371, lerp(v0, v1, j / nv)), t, ...l); }
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i; X.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2); }
      },
      // under is what a hat does to it. anything all the way up inside the hat isn't there
      done(under = null, brim = 0) {
        if (under) for (let i = 0; i < P.length; i += 3) { const v = [P[i], P[i + 1], P[i + 2]], y = v[1]; K[i] = y > brim + 0.03 ? -1 : K[i]; under(v); P[i] = v[0]; P[i + 1] = v[1]; P[i + 2] = v[2]; }
        const I = []; for (let t = 0; t < X.length; t += 3) if (!under || K[X[t] * 3] >= 0 || K[X[t + 1] * 3] >= 0 || K[X[t + 2] * 3] >= 0) I.push(X[t], X[t + 1], X[t + 2]);
        const g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); f("position", P, 3); f("normal", N, 3); f("uv", U, 2); f("hd", T, 3); f("lk", K.map(Math.abs), 3); g.setIndex(I); return g;
      }
    };
  }

  // ---------------------------------------------------------------- the head it's going on
  // the feeler in grow.js is slow, so what it finds goes in a table, only the spots somebody asks about
  const tables = new WeakMap(); function ground(h) {
    let q = tables.get(h); if (q) return q; const grid = (f, na, sa, sb, b0) => { const m = new Map(), at = (i, j) => { i = (i % na + na) % na; const k = i * 4096 + j; let v = m.get(k); if (v === undefined) m.set(k, v = f(i * sa, b0 + j * sb, () => at(i, j + 1))); return v; }; return (a, b) => { const x = a / sa, y = Math.max(0, (b - b0) / sb), i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v); }; };
    const flat = sg => { const m = new Map(); return (x, y) => { const i = Math.round(x * 125), j = Math.round(y * 125), k = i * 4096 + j + 2048; let v = m.get(k); if (v === undefined) m.set(k, v = h.hit([i / 125, j / 125, h.C[2]], [0, 0, sg])); return v; }; };
    // going down from your ears it can't get wider in a hurry. that's not your head anymore, that's your shoulders
    tables.set(h, q = { ball: grid((a, e, over) => { const w = h.ball(a, Math.min(e, 89.9 * R))[1]; return e < -0.1 && e > -1.2 ? Math.min(w, over() * 1.05) : w; }, 90, TAU / 90, 4 * R, -90 * R), ring: grid((a, y, over) => { const w = h.out(a, y); return y < 0 && y > -0.1 * h.s ? Math.min(w, over() + 0.005) : w; }, 90, TAU / 90, 0.005, -0.5), back: flat(-1), front: flat(1) }); return q;
  }
  // where hair starts, going around: across the forehead, down the temple, in front of the ear, over it, down behind it, across the neck
  const edge = (d, s) => s * (0.066 - 0.02 * ss(26, 64, d) - 0.05 * ss(62, 80, d) + 0.024 * ss(82, 92, d) - 0.066 * ss(100, 114, d) - 0.014 * ss(140, 175, d));

  // everything a haircut needs: h is the head, S is the pile it goes in
  function chair(h, S, far) {
    const { ball, ring, back, front } = ground(h), s = h.s, C = h.C; let seed = 1; const r = () => rnd(seed++);
    // onto the head, pad meters off of it. stuck means it can't float off either. says how far it had to move
    function rest(p, pad, stuck) { const x = p[0], y = p[1] - C[1], z = p[2] - C[2]; if (y > -0.045 * s) { const l = Math.hypot(x, y, z) || 1e-6, w = ball(Math.atan2(x, z), Math.asin(clamp(y / l, -1, 1))) + pad; if (l < w || stuck) { p[0] = x * w / l; p[1] = C[1] + y * w / l; p[2] = C[2] + z * w / l; } return w - l; } const l = Math.hypot(x, z) || 1e-6, w = ring(Math.atan2(x, z), p[1]) + pad; if (l < w && w - l < 0.03 || stuck === 2 && l - w < 0.06) { const m = l > w ? Math.max(w, l - 0.018) : w; p[0] = x * m / l; p[2] = C[2] + z * m / l; } return w - l; }
    const at = (a, e, pad = 0) => add(C, aim(a, e), ball(a, e) + pad), dirOf = p => unit(add(p, C, -1)), flat = (f, d) => add(f, d, -dot(f, d));
    // spots spread out even over the part of a head that has hair on it, n of them if it went all the way around. from is how far in from the hairline
    function roots(n, from, fn) { if (far) n = Math.ceil(n / 5); const g = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 1.62, a = ((i * g + (r() - 0.5) * 0.3 + Math.PI) % TAU + TAU) % TAU - Math.PI, e = Math.asin(y), w = C[1] + y * ball(a, e), d = Math.abs(a) / R; if (w > edge(d, s) + from) fn(a, e, d, i, (w - edge(d, s)) / s); } }
    // and all the way around the edge, n of them, up meters in
    function rim(n, up, fn, a0 = 0) { if (far) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = ((i + r() * 0.8) / n * 2 - 1) * Math.PI, d = Math.abs(a) / R; if (d < a0) continue; const y = edge(d, s) + up * (0.6 + 0.8 * r()) + (d > 104 ? 0.016 * r() : 0), rr = ring(a, y); if (d > 84 && d < 112 && y < 0.02 * s) continue; fn(a, Math.atan2(y - C[1], rr), d, i, 0); } }
    // comb one lock. way(d, p, v) is which way it goes there, long meters or till it gets down to end
    // drape: which side of the shoulder it falls on, 1 in front, -1 behind
    function comb(a, e, o) {
      const n = far ? Math.max(3, Math.ceil(o.n / 2)) : o.n, step = o.long / n, p = at(a, e, o.root || 0.001), pts = [[...p]], fat = o.fat, loose = o.loose === undefined ? 1 : o.loose; let t = unit(flat(o.way(dirOf(p), p, 0), dirOf(p)));
      for (let k = 1; k <= n; k++) {
        const v = k / n, d = dirOf(p), up = ss(0.02, -0.03, (p[1] - C[1]) / s), w = o.way(d, p, v), want = up > 0.5 && !o.cling ? w : flat(w, d); t = unit(add(add(t.map(q => q * (o.stiff || 0.5)), unit(want), 1 - (o.stiff || 0.5)), [0, -1, 0], (o.drop || 0) * v)); const q = add(p, t, step), low = q[1] < -0.085 * s; let pad = typeof fat === "function" ? fat(v, d, q) : fat * ss(0, 0.3, v);
        if (o.drape && low) { const g = o.drape, lim = (g > 0 ? lerp(0.1, o.lane, ss(-0.09, -0.19, q[1])) : 0.125) * s; if (Math.abs(q[0]) > lim) q[0] = lerp(q[0], Math.sign(q[0]) * lim, 0.5); const f = C[2] + g * (Math.max(...[-0.012, 0, 0.012].map(e => (g > 0 ? front : back)(q[0] + e, q[1]))) + (g > 0 ? 0.01 : h.n.startsWith("tank") ? 0.04 : 0.022) + pad * 0.6); if (g * (f - q[2]) > 0) q[2] = q[2] + clamp(f - q[2], -0.035, 0.035); }
        else if (rest(q, pad, o.hug ? 2 : v < loose && q[1] - C[1] > -0.02 * s) > 0.03 && low) break;
        p[0] = q[0]; p[1] = q[1]; p[2] = q[2]; pts.push(q); if (o.end !== undefined && q[1] < o.end) break;
      }
      for (let k = 0; k < (pts.length > 7 ? 2 : 0); k++) for (let i = 1, q = pts.map(p => [...p]); i < pts.length - 1; i++) pts[i] = q[i].map((v, e) => v * 0.5 + 0.25 * (q[i - 1][e] + q[i + 1][e]));
      if (o.wave) { const [amp, turns, ph = 0] = o.wave, n = pts.length - 1; for (let k = 1; k <= n; k++) { const v = k / n, d = S.out(pts[k]), t = unit(add(pts[Math.min(n, k + 1)], pts[k - 1], -1)), x = cross(t, d), z = v * turns * TAU + ph; pts[k] = add(add(pts[k], x, Math.sin(z) * amp * ss(0, 0.3, v)), d, Math.max(0, Math.cos(z * 0.9)) * amp * 0.5 * ss(0, 0.3, v)); } }
      return pts;
    }
    const wide = (w, tip = 0.35) => { if (far) w *= 2.1; return v => w * (0.65 + 0.35 * ss(0, 0.2, v)) * (1 - (1 - tip) * ss(0.45, 1, v)); }, tone = (lo = 0.78, hi = 1.22) => lerp(lo, hi, r()), lane = () => r() < 0.12 && !far ? WISP : FULL[Math.floor(r() * 3)];
    // the thin layer. it starts out as a few strands at the hairline and fills in. fat(degrees around, 0 to 1 up) is how thick, top is where it quits
    function scalp(fat = () => 0.003, o = {}) {
      const nu = far ? 30 : 96, nv = far ? 8 : 18, low = o.low || 0, top = o.top || 90; S.sheet(nu, nv, (i, j, ii) => { const a = (i * 2 - 1) * Math.PI, d = Math.abs(a) / R, y = edge(d, s) - 0.004 * s - low * s + s * 0.0035 * Math.sin(ii * 2.4) * Math.sin(ii * 0.7), e0 = Math.atan2(y - C[1], ring(a, y)), e = lerp(e0, Math.max(top * R, e0 + 0.05), j ** 1.35); return at(a, Math.min(e, 89.5 * R), (far ? 0.0045 : 0.0013) + (fat(d, j) * s) * ss(0, 0.2, j)); }, -1.5, 0, 1, 0, (i, j) => { const d = Math.abs(i * 2 - 1) * 180; return [(o.tone || 0.8) * (o.lit || 1), (o.full || 1) * ss(0, o.soft || 4, j ** 1.35 * (90 - Math.atan2(edge(d, s) - C[1], 0.1) / R)) * (o.top ? (1 - ss(0.75, 1, j)) * ss(48, 64, d) : 1), o.shine || 0.5]; });
    }
    return { h, S, far, s, C, r, rest, at, dirOf, flat, roots, rim, comb, wide, tone, lane, scalp, ball, ring, back, front, no: () => (r() - 0.5) * 2 };
  }

  // ---------------------------------------------------------------- which way it goes
  // away from a spot, like the swirl on the back of your head. toward it with k -1
  const from = (q, k = 1) => () => q.map(v => v * -k), SWIRL = aim(170 * R, 60 * R);
  // off a part and down. px is where the part is, meters off the middle
  const parted = (px, s) => (d, p) => { const x = (p[0] - px) / (0.05 * s), g = Math.sign(x) || 1, b = ss(0.25, -0.4, d[2]), side = [g * 1.1 * (1 - ss(0.4, 1.9, Math.abs(x))) + 0.12 * g, -0.25 - 0.9 * ss(0.3, 1.6, Math.abs(x)), -0.35 * ss(0.95, 0.4, d[1]) * ss(-0.2, 0.5, d[2])]; return mix(side, [d[0] * 0.35, -0.9, -1.1 * ss(0.3, 0.9, d[1]) - 0.1], b); };

  // hair short enough to stand up by itself. long(degrees around, how far over the hairline, dir) is how long, fat is how far off the head
  function crop(c, n, long, fat, way, o = {}) {
    const go = (a, e, d, i, up) => { const q = aim(a, e), L = long(d, up, q) * lerp(0.8, 1.2, c.r()) * (d > 100 ? lerp(0.45, 1, ss(0, 0.03, up)) : 1); if (L < 0.002) return; const f = fat(d, up, q) * lerp(0.75, 1.25, c.r()), jx = c.no() * (o.mess || 0.25), jz = c.no() * (o.mess || 0.25); c.S.lock(c.comb(a, e, { long: L, n: L > 0.06 ? 6 : 4, fat: v => f * Math.sin(Math.min(1, v * 1.25 + 0.05) * Math.PI / 2) * (1 - (o.tuck === undefined ? 0.25 : o.tuck) * ss(0.6, 1, v)) + 0.0015, way: (d, p, v) => { const w = way(d, p, v); return [w[0] + jx, w[1], w[2] + jz]; }, stiff: 0.55, drop: o.drop || 0, end: o.end, wave: o.wave ? [o.wave * lerp(0.5, 1.3, c.r()), 0.7 + c.r() * 0.6, c.r() * TAU] : null }), c.wide((o.w || 0.009) * lerp(0.75, 1.3, c.r()) * c.s, o.tip || 0.8), COMB, c.tone(0.8, 1.2), c.no() * (o.roll || 0.4), { root: o.root || 0.78, shine: 0.65, soft: 0.3, v0: 0.2 * (1 - ss(0.02, 0.06, L)) }); };
    c.roots(n, 0.003, go); c.rim(o.rim || 90, 0.004, go);
  }
  // hair long enough to hang. end(degrees around) is how far down it goes
  function hang(c, n, px, end, fat, o = {}) {
    const way = o.way || parted(px * c.s, c.s), go = (a, e, d, i, up) => {
      if (o.skip && o.skip(d, up)) return; const y1 = end(d, a) * c.s * lerp(0.94, 1.05, c.r()), y0 = c.C[1] + Math.sin(e) * 0.12, side = Math.sin(a), jz = c.no() * 0.12, g = d > (o.split || 96) ? -1 : 1, lift = lerp(0.35, 1, ss(0, 0.09, up)) * lerp(0.8, 1.2, c.r()), pts = c.comb(a, e, { long: (y0 - y1) * 1.05 + 0.13 * ss(0, 0.1, up) + 0.02, n: o.n || 12, fat: v => c.s * fat(d) * lift * ss(0, 0.22, v) * (1 - (o.tuck || 0) * ss(0.75, 1, v)) + 0.0015, way: (d, p, v) => { const w = way(d, p, v); return [w[0], w[1], w[2] + jz]; }, stiff: 0.5, drop: 0.5, end: y1, drape: y1 < -0.13 * c.s ? g : 0, lane: lerp(0.05, 0.108, c.r()), wave: o.wave ? [o.wave * lerp(0.4, 1.4, c.r()), o.turns || 1.6, a * 3 + c.r() * 1.5] : null });
      c.S.lock(pts, c.wide((o.w || 0.0135) * c.s * lerp(0.8, 1.25, c.r()), o.tip || 0.55), c.lane(), c.tone(0.8, 1.2) * lerp(0.72, 1, ss(0, 0.05, up)), c.no() * 0.3, { root: 0.75, soft: 0.12 });
    };
    c.roots(n, 0.002, go); c.rim(o.rim || 70, 0.004, go);
    // little ones packed in tight across the front, or you see scalp where it parts
    if (!c.h.lid) for (let i = 0, m = c.far ? 10 : 52; i < m; i++) { const a = ((i + 0.3 + 0.4 * c.r()) / m * 2 - 1) * 48 * R, d = Math.abs(a) / R; if (o.skip && o.skip(d, 0)) continue; const y = edge(d, c.s) - 0.0015 * c.s, e = Math.atan2(y - c.C[1], c.ring(a, y)); c.S.lock(c.comb(a, e, { long: 0.055 * c.s, n: 6, fat: v => 0.0012 + 0.006 * c.s * ss(0, 0.6, v), way: (d, p, v) => { const w = way(d, p, v); return [w[0] * 0.55 * ss(3, 22, Math.abs(a) / R), w[1] * ss(0, 15, Math.abs(a) / R), w[2] - 0.5]; }, stiff: 0.4, hug: 1 }), c.wide(0.011 * c.s, 0.6), FULL[i % 3], c.tone(0.75, 1), c.no() * 0.2, { root: 0.95, soft: 0.1 }); }
  }
  // bangs. cut straight across at y1
  function fringe(c, y1, w = 46, n = 34, sweep = 0) { for (let i = 0; i < (c.far ? n / 3 : n); i++) for (const row of [0, 1]) { const q = ((i + c.r()) / (c.far ? Math.ceil(n / 3) : n) * 2 - 1), a = q * w * R, e = (58 + row * 14) * R, pts = c.comb(a * 0.75, e, { long: 0.14 * c.s, n: 7, fat: v => c.s * (0.004 + (0.011 + row * 0.004) * Math.sin(Math.min(1, v * 1.4) * Math.PI / 2) * (1 - 0.35 * ss(0.6, 1, v))), way: (d, p) => [q * 0.35 + sweep + c.no() * 0.05, -1, 0.35 * ss(0.8, 0.4, d[1]) + 0.5], stiff: 0.45, end: (y1 + 0.012 * q * q * (w > 40 ? -1 : 1)) * c.s + c.no() * 0.002 }); c.S.lock(pts, c.wide(0.0085 * c.s, 0.8), FULL[i % 3], c.tone(0.85, 1.18), c.no() * 0.15, { root: 0.8, soft: 0.2 }); } }
  // everything combed toward one spot, [around, up]. only is which side of the head
  function pull(c, t, n = 300, only = 0, fat = 0.0065) {
    const q = aim(t[0], Math.atan2(t[1] - c.C[1], c.ring(t[0], t[1]))), way = from(q, -1), go = (a, e, d, i, up) => { if (only && Math.sin(a) * only < -0.02) return; const u = aim(a, e), L = Math.acos(clamp(dot(u, q), -1, 1)) * 0.105 * c.s; if (L < 0.01) return; const f = fat * c.s * lerp(0.6, 1.2, c.r()), far_ = c.r() < 0.55 ? 1 : 0.5 + 0.4 * c.r(); const l = c.comb(a, e, { long: L * 1.05 * far_, n: 7, fat: v => 0.0012 + f * ss(0, 0.35, v), way, stiff: 0.3, cling: 1, hug: 1 });
      // one that got caught on an ear and went under it
      if (l.some(p => p[1] < edge(Math.abs(Math.atan2(p[0], p[2] - c.C[2])) / R, c.s) - 0.01 * c.s)) return; c.S.lock(l, c.wide(0.0105 * c.s * lerp(0.7, 1.2, c.r()), 0.5), c.lane(), c.tone(0.82, 1.2), c.no() * 0.12, { root: 0.92, soft: 0.25, fade: far_ < 1 ? 0.35 : 0 }); };
    c.roots(n, 0.002, go); c.rim(110, 0.003, go);
  }
  // a bunch of it along pts, r(how far along) fat, n locks
  function bunch(c, pts, r, n, o = {}) {
    const q = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), K = c.far ? 7 : 16; if (c.far) n = Math.ceil(n / 4); const fr = []; for (let k = 0; k <= K; k++) { const p = q.getPoint(k / K), t = q.getTangent(k / K), x = unit(cross([t.x, t.y, t.z], [0, 0.15, 1])); fr.push([[p.x, p.y, p.z], x, unit(cross(x, [t.x, t.y, t.z]))]); }
    for (let i = 0; i < n; i++) { const a = i * 2.39996, d = Math.sqrt((i + 0.5) / n), end = lerp(1, 0.72 + 0.28 * c.r(), d), tw = c.no() * 0.5 + (o.twist || 0), ph = c.r() * TAU, l = []; for (let k = 0; k <= K; k++) { const v = k / K * end, f = Math.min(K - 1e-4, v * K), j = Math.floor(f), P = mix(fr[j][0], fr[j + 1][0], f - j), g = r(v) * d * lerp(1, 0.55, ss(0.8, 1, v)), b = a + tw * v; l.push(add(add(P, fr[j][1], Math.cos(b) * g + (o.wave || 0) * Math.sin(v * 9 + ph) * v), fr[j][2], Math.sin(b) * g)); }
      const m = k => fr[Math.min(K, Math.floor(k * end))][0]; const w = c.wide((o.w || 0.0095) * c.s * lerp(0.8, 1.2, c.r()), 0.3); c.S.lock(l, v => w(v) * lerp(0.4, 1, ss(0, 0.22, v)), FULL[i % 3], c.tone(0.8, 1.2) * lerp(0.65, 1.05, d), c.no() * 0.3, { up: (k, p) => d < 0.15 ? S0(c, p) : unit(add(p, m(k), -1)), root: 0.75 }); }
  }
  const S0 = (c, p) => c.S.out(p);
  // wound into a ball at p, w across, and d is which way it sticks out
  function knot(c, p, d, w, n = 46) {
    const x = unit(cross(d, [0.1, 1, 0.2])), y = cross(d, x), put = (a, b, r) => add(add(add(p, x, Math.cos(a) * Math.cos(b) * r), y, Math.sin(a) * Math.cos(b) * r), d, Math.sin(b) * r * 0.82); c.S.sheet(c.far ? 9 : 16, c.far ? 5 : 9, (i, j) => put(i * TAU, (j - 0.5) * Math.PI, w * 0.86), 3, 0.15, 0.85, 0, () => [0.5, 1, 0.4]); if (c.far) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) { const a0 = c.r() * TAU, b0 = lerp(-0.9, 1.2, c.r()), up = lerp(0.12, 0.5, c.r()), L = lerp(1.6, 3, c.r()), l = [], K = c.far ? 5 : 11; for (let k = 0; k <= K; k++) { const v = k / K; l.push(put(a0 + L * v, clamp(b0 + up * Math.sin(v * 3), -1.3, 1.4), w * (0.9 + 0.16 * Math.sin(v * Math.PI)))); } c.S.lock(l, c.wide(w * 0.27, 0.45), FULL[i % 3], c.tone(0.75, 1.2), c.no() * 0.35, { up: (k, q) => unit(add(q, p, -1)), root: 0.8 }); }
  }
  // a round one, r(how far along) thick, with hair running down it. dreads and braids
  function rope(c, pts, r, nv, nu, tone = 1, turn = 0, wide = 0.12) { const q = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), u = c.r(); c.S.sheet(nu, nv, (i, j) => { const p = q.getPoint(j), g = q.getTangent(j), t = [g.x, g.y, g.z], x = unit(cross(t, [0.1, 0.1, 1])), z = cross(x, t), a = i * TAU, w = r(j); return add(add([p.x, p.y, p.z], x, Math.cos(a) * w), z, Math.sin(a) * w); }, wide, 0.14 + u * 0.05, 0.86, 0, (i, j) => [tone * (turn ? 0.82 + 0.3 * Math.sin(j * turn + i * TAU) : 1), 1, 0.7]); }

  // what's holding it
  const band = (c, a, b, w) => rope(c, [a, mix(a, b, 0.5), b], v => w * (0.8 + 0.2 * Math.sin(v * Math.PI)), 5, c.far ? 6 : 12, 0.22);

  // ---------------------------------------------------------------- afros, and anything that winds up tight
  // a ball of it fat meters past the skull, solid in the middle, with little tangles sticking out all over so the edge is fuzzy
  function afro(c, fat, brim) {
    const { S, s, C, far, h } = c, open = d => ss(40, 96, d), low = d => s * lerp(0.062, -0.052, open(d)), at = (a, y) => Math.min(c.ring(a, y), c.ring(a, 0) + 0.006); c.scalp(() => 0.003, { tone: 0.5, shine: 0.1 });
    const bump = (a, e) => 1 + 0.03 * Math.sin(a * 5 + 1) * Math.sin(e * 6) + 0.022 * Math.sin(a * 9 - e * 7) + 0.02 * Math.sin(a * 21 + e * 5) * Math.sin(e * 19 - a * 3), shape = (a, j, k) => {
      const d = Math.abs(a) / R, y0 = low(d), r = (0.106 * s + fat) * bump(a, j * 1.6), O = [0, C[1] + 0.02 * s + 0.12 * fat, C[2] - 0.004]; const lo = lerp(Math.asin(clamp((y0 + 0.004 - O[1]) / r, -1, 1)), -(50 + 60 * fat) * R, open(d)), e = lerp(lo, Math.PI / 2, j), q = aim(a, e), sq = q[2] > 0 ? 1 - q[2] * Math.min(0.42, 5 * fat) : 1; let p = [q[0] * r * k, O[1] + q[1] * r * k, O[2] + q[2] * r * sq * k]; const v = add(p, C, -1), l = Math.hypot(...v), least = Math.min(0.14 * s, c.ball(Math.atan2(v[0], v[2]), Math.asin(clamp(v[1] / l, -1, 1))) + 0.004); if (l < least) p = add(C, v, least / l); return p; };
    const nu = far ? 26 : 84, nv = far ? 10 : 34; S.sheet(nu, nv, (i, j) => { const a = (i * 2 - 1) * Math.PI; if (!j) { const d = Math.abs(a) / R, y = low(d), r = at(a, y); return [Math.sin(a) * r, y, C[2] + Math.cos(a) * r]; } return shape(a, Math.max(0, j * 1.04 - 0.04), 0.965); }, -5, 0, 1, 0, (i, j) => [(0.72 + 0.4 * j) * (1 + 0.16 * Math.sin(i * 61 + 3 * Math.sin(j * 17)) * Math.sin(j * 31 + 2 * Math.sin(i * 40))), 1, 0.3]);
    // half of them stick out, so the edge is fuzzy. the other half lay flat, so the middle isn't smooth
    const tuft = (p, lit, lay, ahead = 0) => { const o = unit(add(add(p, add(C, [0, 0.01, 0]), -1), [0, 0, 1], ahead * 0.12)), sd = unit(cross(o, [c.no(), c.no(), c.no()])), L = (far ? 0.03 : 0.0155) * (ahead ? 1.45 : 1) * s * lerp(0.7, 1.35, c.r()), w = L * 0.62, q = lay ? add(sd, o, 0.25) : add(o, sd, c.no() * 0.7), k = lay ? cross(o, sd) : sd; S.lock([add(add(p, o, lay ? 0.001 : 0), q, -L * 0.75), add(p, q, L * 0.42)], () => w, FUZZ[c.r() > 0.5 ? 1 : 0], c.tone(0.9, 1.3) * lit, 0, { up: () => lay ? o : k, flat: 1, root: 0.95, shine: 0.3, out: o }); };
    const n = Math.round((far ? 230 : 2300) * (1 + fat * 5)), g = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 1.98, a = ((i * g + Math.PI) % TAU + TAU) % TAU - Math.PI, j = (Math.asin(y) / R + 60) / 150; if (j >= 0) tuft(shape(a, clamp(j, 0, 1), 1), lerp(0.8, 1.1, clamp(j, 0, 1)), i % 2); }
    // the part that faces front, from your cheeks out to the edge of it
    const m = Math.round((far ? 60 : 800) * (0.6 + fat * 14)); for (let i = 0; i < m; i++) { const a = ((i + c.r()) / m * 2 - 1) * Math.PI, d = Math.abs(a) / R, y = low(d), r = at(a, y), v = Math.sqrt(c.r()); tuft(mix([Math.sin(a) * r, y, C[2] + Math.cos(a) * r], shape(a, 0, 0.98), v), lerp(0.75, 1, v), i % 2, 1); }
  }
  // a corkscrew hanging off a root. a1 is where it ends up around the head, off is how far out it sits, end is how low
  function curl(c, i, a0, e0, a1, off, end, o = {}) {
    const { S, s, C, far, h } = c, d = aim(a0, e0 * R), r = c.ball(a0, e0 * R), pts = [], mid = c.ring(a1, 0) + off * s, y0 = C[1] + d[1] * r, K = 14, tight = o.tight; if (o.lid && y0 > o.lid - 0.012) return;
    // out from the root and over, then down. it quits when it lands on a shoulder
    for (let k = 0; k <= K; k++) { const v = k / K, a = lerp(a0, a1, ss(0, 0.5, v)), y = lerp(y0, end * s, v ** 1.25) + s * 0.012 * Math.sin(Math.min(1, v * 2.4) * Math.PI) * ss(0, 40, e0) + s * 0.017 * ss(52, 72, e0) * (1 - ss(0.3, 0.7, v)), up = (y - C[1]) / (r + off * s), skin = c.ring(a, y), low = y < 0 ? 1 - 0.2 * rnd(i + 8) * ss(0, 0.17, -y / s) : 1; let q = Math.max(up > 0 ? Math.sqrt(Math.max(0, 1 - up * up)) * mid : mid * low, y > -0.1 * s ? skin + 0.006 : 0); q = lerp(Math.hypot(d[0], d[2]) * r + 0.002, q, ss(0, 0.28, v)); if (y < -0.09 * s && skin + 0.018 > q) { if (skin > q + 0.004) break; q = skin + 0.018; } const b = a + 0.05 * Math.sin(v * 5 + i) * v; pts.push(new THREE.Vector3(Math.sin(b) * q, y, C[2] + Math.cos(b) * q)); }
    if (pts.length < 4) return; const q = new THREE.CatmullRomCurve3(pts), L = q.getLength(), turns = Math.max(1.5, L / (tight ? 0.019 : 0.03 + 0.013 * rnd(i + 3))), w = s * (o.w || 1) * (tight ? 0.0075 : 0.0085 + 0.007 * rnd(i + 11)), way = rnd(i + 5) > 0.5 ? 1 : -1, ph = rnd(i + 17) * TAU, size = v => w * ss(tight ? 0.1 : e0 > 60 ? -0.6 : -0.12, tight ? 0.6 : 0.3, v) * (1 + 0.35 * ss(0.55, 0.9, v)) * (1 - 0.3 * ss(0.92, 1, v)), side = [Math.cos(a1), 0, -Math.sin(a1)], tone = c.tone(0.78, 1.25);
    if (far) { const l = []; for (let k = 0; k <= 6; k++) { const p = q.getPoint(k / 6); l.push(add([p.x, p.y, p.z], side, Math.sin(k * 2.2 + i) * 0.006)); } S.lock(l, v => size(v) * 2.1, FULL[i % 3], tone, 0, { root: 0.6 }); return; }
    const nv = Math.ceil(turns * (tight ? 10 : 8)), l = [], mids = []; for (let k = 0; k <= nv; k++) { const v = k / nv, p = q.getPoint(v), g = q.getTangent(v), z = unit(cross([g.x, g.y, g.z], side)), b = way * v * turns * TAU + ph, x = size(v); mids.push([p.x, p.y, p.z, g.x, g.y, g.z]); l.push([0, 1, 2].map(m => mids[k][m] + (side[m] * Math.cos(b) + z[m] * Math.sin(b)) * x)); }
    // the ribbon lays flat around the outside of the coil, and the light part is the outside of every turn
    S.lock(l, v => s * (o.w || 1) * 0.0068 * (1 - 0.7 * ss(0.86, 1, v)), CURL, tone, 0, { flat: 1, root: 0.6, up: (k, p) => { const o_ = unit(add(p, mids[k], -1)), h_ = S.out(p); return unit(add(o_, h_, 0.6)); } });
  }
  function ringlets(c, brim, o = {}) {
    const { S, s, h, far } = c, lid = h.lid ? 0.012 : brim, rows = o.rows || [[87, 14, 0, 0.036, -0.01], [76, 16, 0, 0.038, -0.05], [65, 18, 10, 0.036, -0.07], [54, 21, 20, 0.034, -0.085], [34, 27, 50, 0.031, -0.12], [14, 30, 68, 0.026, -0.145], [-4, 28, 80, 0.017, -0.165], [-20, 16, 108, 0.009, -0.175]];
    if (!h.lid) c.scalp((d, j) => 0.009 - 0.005 * ss(0.5, 0.8, j) + 0.01 * ss(40, 80, d) * ss(0.1, 0.5, j) * (1 - ss(0.5, 0.8, j)), { tone: 0.75, soft: 5 });
    // what's behind them, so you can't see through to the other side
    if (!o.short) S.sheet(far ? 12 : 40, far ? 3 : 9, (i, j, ii) => { const e = lid ? 102 : 84, a = lerp(e, 360 - e, i) * R, d = Math.min(a, TAU - a) / R, y = lerp(-0.004, -0.13 + 0.03 * rnd(ii + 7) - 0.015 * ss(120, 180, d), j) * s, r = lerp(h.out(a, -0.004 * s) + 0.004, Math.max(h.out(a, 0) + s * 0.004, Math.min(h.out(a, y) + 0.008, h.out(a, 0) + 0.02)), ss(0, 0.3, j)) + (far ? 0 : 0.003 * Math.sin(ii * 2.1 + j * 9)); return [Math.sin(a) * r, y, c.C[2] + Math.cos(a) * r]; }, 7, 0.15, 1, 0, () => [0.45, 1, 0.3]);
    let n = 0; rows.forEach(([e, num, from, off, end], k) => { const N = far ? Math.ceil(num / 2.4) : num; for (let i = 0; i < N; i++) { n++; const q = (i + 0.5) / N * 2 - 1, d = lerp(from, 180, Math.abs(q)) + (rnd(n) - 0.5) * 9, z = Math.sign(q) || 1, to = Math.max(d, lerp(74, 90, rnd(n + 9))); curl(c, n, z * d * R, e + (rnd(n + 2) - 0.5) * 9, z * (o.short ? Math.max(d, 52) : to) * R, off * (0.7 + 0.75 * rnd(n + 4)) * (1 - 0.3 * ss(130, 180, d)), end - (o.short ? 0.03 : 0.062) * rnd(n + 6) + 0.03, { lid, w: o.w }); } });
    // a few get away and hang over the forehead
    if (!lid) for (let i = 0, N = far ? 5 : 11; i < N; i++) { const a = ((i + 0.2 + 0.6 * c.r()) / N * 2 - 1) * 52; curl(c, ++n, a * R, 62 + 8 * c.r(), a * 1.2 * R, 0.018, 0.034 - 0.03 * c.r() - 0.03 * ss(20, 60, Math.abs(a)), { w: 0.9 }); }
    // and a few more behind those, or there's a bald spot
    if (!lid) for (let i = 0, N = far ? 4 : 10; i < N; i++) { const a = ((i + 0.5) / N * 2 - 1) * 46; curl(c, ++n, a * R, 74 + 8 * c.r(), a * 1.3 * R, 0.022, 0.075 - 0.02 * c.r(), { w: 1 }); }
  }

  // ---------------------------------------------------------------- the haircuts
  const tight = (d, up) => ss(0.02, 0.07, up), topish = q => ss(0.45, 0.85, q[1]);
  const backs = (c, y) => { const r = c.ring(Math.PI, y); return [0, y, c.C[2] - r]; };
  const short = (c, o = {}) => { c.scalp(() => 0.003, { soft: 8 }); const sw = from(SWIRL); crop(c, o.n || 1050, (d, up, q) => c.s * lerp(0.022, 0.05, topish(q)) * (1 + 0.2 * ss(0.3, 0.8, q[2])), (d, up, q) => c.s * (0.0025 + 0.003 * ss(0, 0.05, up) + 0.013 * topish(q) + 0.007 * topish(q) * ss(0.1, 0.6, q[2])), d => { const w = sw(d), t = topish(d); return [w[0] + 0.55 * t, w[1] + 0.55 * t * ss(0.2, 0.7, d[2]), w[2]]; }, { mess: 0.2, w: 0.0085, tuck: 0.55, roll: 0.2, rim: 130 }); };
  const under = { tone: 0.85 }, HAIR = {
    // clippers. it's just the thin layer
    buzzed(c) { c.scalp(() => 0.0018, { tone: 1.05, soft: 11, shine: 0.25 }); },
    short(c) { short(c); },
    shaggy(c) { c.scalp(() => 0.005); const sw = from(aim(165 * R, 66 * R)); crop(c, 430, (d, up, q) => c.s * lerp(0.075, 0.12, topish(q)), (d, up, q) => c.s * (0.006 + 0.016 * ss(0, 0.07, up)), d => { const w = sw(d), f = ss(0.1, 0.7, d[2]) * ss(0.3, 0.7, d[1]); return [w[0] + 0.8 * f, w[1] - 0.25, w[2] * (1 - 0.5 * f)]; }, { mess: 0.45, w: 0.0115, drop: 0.25, wave: 0.006, roll: 0.7, tuck: -0.25, rim: 60, tip: 0.3 }); },
    bob(c) { c.scalp(() => 0.004); hang(c, 330, 0.022, d => -0.088 + 0.012 * ss(120, 180, d), d => 0.017 + 0.006 * ss(60, 100, d), { tuck: 0.6, n: 9 }); },
    bangs(c) { c.scalp(() => 0.004); hang(c, 330, 0, d => -0.2 - 0.06 * ss(100, 150, d), d => 0.013, { n: 13, split: 100, skip: (d, up) => d < 50 && up < 0.03 }); fringe(c, 0.016, 60, 42); },
    "long bob"(c) { c.scalp(() => 0.004); hang(c, 340, 0.03, d => -0.135 - 0.01 * ss(100, 40, d), d => 0.015 + 0.004 * ss(60, 100, d), { tuck: 0.35, n: 11, wave: 0.004, turns: 1.1 }); },
    long(c) { if (c.h.lid) { hang(c, 200, 0, d => -0.24, d => 0.008, { n: 13, split: 90, skip: (d, up) => d < 74 || up > 0.06 }); return; } c.scalp(() => 0.004); hang(c, 340, 0, d => -0.25 - 0.05 * ss(100, 150, d), d => 0.013, { n: 15, split: 102, wave: 0.005, turns: 1.5 }); },
    ponytail(c) { const y = c.h.lid ? -0.022 : 0.03 * c.s, [, , z] = backs(c, y); if (!c.h.lid) { c.scalp(() => 0.003, under); pull(c, [Math.PI, y]); band(c, [0, y, z + 0.004], [0, y + 0.009, z - 0.014], 0.012); } bunch(c, [[0, y, z + 0.004], [0, y + 0.012, z - 0.022], [0, y - 0.006, z - 0.048], [0.003, y - 0.07, z - 0.056], [0.006, y - 0.15, z - 0.05], [0.004, y - 0.235, z - 0.044]], v => lerp(0.0055, 0.026, ss(0.02, 0.32, v)) * (1 - 0.6 * ss(0.6, 1, v)), 60, { wave: 0.004 }); },
    bun(c) { const y = 0.045 * c.s, p = backs(c, y); c.scalp(() => 0.003, under); pull(c, [Math.PI, y]); knot(c, add(p, [0, 0.006, -0.02]), unit([0, 0.25, -1]), 0.037, 60); },
    topknot(c) { const t = [Math.PI, 0.1 * c.s], d = aim(Math.PI, 52 * R), p = c.at(Math.PI, 52 * R, 0.018); c.scalp(() => 0.003, under); pull(c, t); knot(c, p, d, 0.03, 50); },
    buns(c) { c.scalp(() => 0.003, under); for (const k of [1, -1]) { const e = 42 * R, a = k * 100 * R, d = aim(a, e), p = c.at(a, e, 0.016); pull(c, [a, c.C[1] + Math.sin(e) * c.ball(a, e)], 260, k); knot(c, p, d, 0.029, 44); } },
    pigtails(c) { if (!c.h.lid) c.scalp(() => 0.003, under); for (const k of [1, -1]) { const y = c.h.lid ? -0.03 : 0.0, a = k * 118 * R, r = c.ring(a, y), g = d => [Math.sin(a) * (r + d), 0, c.C[2] + Math.cos(a) * (r + d)], [x, , z] = g(0), [x1, , z1] = g(0.026); if (!c.h.lid) { pull(c, [a, y], 260, k); band(c, [x, y, z], [x1, y + 0.005, z1].map((v, i) => lerp([x, y, z][i], v, 0.6)), 0.011); } bunch(c, [[x, y, z], [x1, y + 0.008, z1], [x1 + k * 0.022, y - 0.035, z1 - 0.004], [x1 + k * 0.022, y - 0.1, z1], [x1 + k * 0.01, y - 0.18, z1 + 0.004]], v => lerp(0.005, 0.022, ss(0.02, 0.32, v)) * (1 - 0.6 * ss(0.6, 1, v)), 40, { wave: 0.003 }); } },
    braid(c) {
      const y = c.h.lid ? -0.05 : 0.004 * c.s, z = backs(c, y)[2], n = 15, pts = [], L = 0.3; if (!c.h.lid) { c.scalp(() => 0.003, under); pull(c, [Math.PI, y]); } const clear = Array.from({ length: n + 1 }, (_, i) => { const v = y - L * i / n; return i ? c.C[2] - 0.025 - Math.max(...[-0.012, 0, 0.012].map(x => c.back(x, v)), c.back(0, v - 0.016)) : z - 0.002; });
      // it can't bend sharp, so whatever sticks out down low pushes it out up high too
      for (let i = 0; i <= n; i++) pts.push([0, y - L * i / n, i ? Math.min(z - 0.012, ...clear.map((q, k) => q + 0.009 * Math.abs(i - k))) : z - 0.002]);
      // three strands going over and under each other
      const g = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), T = 5; for (let k = 0; k < 3; k++) { const N = c.far ? 14 : 46, l = Array.from({ length: N }, (_, i) => { const v = i / (N - 1) * 0.9, p = g.getPoint(v), a = v * TAU * T + k * TAU / 3, w = 0.0125 * (1 - 0.4 * v); return [p.x + Math.sin(a) * w, p.y, p.z + Math.sin(a * 2) * w * 0.55]; }); rope(c, l, v => 0.0108 * (1 - 0.4 * v), c.far ? 14 : 70, c.far ? 5 : 8, 0.95, 0, 0.2); if (!c.far) for (let e = 0; e < 5; e++) { const o = e * 1.3, m = l.filter((_, i) => i % 2 === 0); c.S.lock(m.map((p, i) => add(p, [Math.cos(o) * 0.0098, 0, -Math.abs(Math.sin(o)) * 0.0098], 1 - 0.4 * i / m.length)), () => 0.0045, FULL[e % 3], c.tone(0.85, 1.2), 0, { root: 1, flat: 1 }); } }
      const e = g.getPoint(0.88), b = g.getPoint(1); bunch(c, [[e.x, e.y, e.z], [lerp(e.x, b.x, 0.6), lerp(e.y, b.y, 0.6), lerp(e.z, b.z, 0.6)], [b.x, b.y - 0.015, b.z]], v => 0.005 + 0.005 * Math.sin(v * 3), 12, { w: 0.005 });
    },
    // ropes, rooted all over
    dreads(c) {
      const { s, far, h } = c, sw = parted(0, s); if (!h.lid) c.scalp(() => 0.003, { tone: 0.55 }); const go = (a, e, d, i, up) => { if (h.lid && (d < 70 || up > 0.05) || d < 40 && up < 0.03) return; const end = lerp(-0.12, -0.17, ss(70, 160, d)) * s * lerp(0.85, 1.12, c.r()), jz = c.no() * 0.2, pts = c.comb(a, e, { long: 0.13 - end + 0.1 * ss(0, 0.1, up), n: 12, root: 0.002, fat: v => (0.007 + 0.014 * ss(0, 0.09, up)) * ss(0, 0.2, v) + 0.002, way: (d, p, v) => { const w = sw(d, p, v); return [w[0], w[1], w[2] + jz]; }, stiff: 0.5, drop: 0.5, end, wave: [0.003, 1.5, c.r() * 6] }); if (pts.length < 4) return; const w = lerp(0.0056, 0.0076, c.r()) * s * (far ? 1.7 : 1), k = c.r() * 9; rope(c, pts, v => w * (0.8 + 0.25 * ss(0, 0.2, v)) * (far ? 1 : 1 + 0.1 * Math.sin(v * 47 + k)) * (1 - 0.75 * ss(0.95, 1, v)), far ? 6 : 16, far ? 4 : 6, c.tone(0.75, 1.15), 60); };
      c.roots(far ? 260 : 150, 0.004, go); c.rim(far ? 60 : 44, 0.006, go, 62);
    },
    curls(c, brim) { ringlets(c, brim, { short: 1, w: 1.15, rows: [[87, 14, 0, 0.036, 0.04], [77, 15, 0, 0.038, 0.03], [64, 20, 0, 0.042, 0.015], [48, 26, 12, 0.044, -0.005], [30, 30, 38, 0.044, -0.03], [12, 32, 62, 0.036, -0.045], [-6, 28, 84, 0.024, -0.062], [-20, 18, 112, 0.014, -0.075]] }); },
    ringlets(c, brim) { ringlets(c, brim); },
    afro(c, brim) { afro(c, 0.03, brim); }, smallafro(c, brim) { afro(c, 0.018, brim); }, bigafro(c, brim) { afro(c, 0.066, brim); }, hugeafro(c, brim) { afro(c, 0.125, brim); },
    slick(c) { c.scalp(() => 0.004); const go = (a, e, d, i, up) => { const f = c.s * lerp(0.005, 0.015, ss(0, 0.06, up)) * lerp(0.8, 1.15, c.r()); c.S.lock(c.comb(a, e, { long: c.s * lerp(0.07, 0.13, ss(0, 0.08, up)), n: 8, fat: v => 0.0015 + f * ss(0, 0.3, v) * (1 - 0.35 * ss(0.7, 1, v)), way: q => [-q[0] * 0.25, -0.25 - 0.75 * ss(0.1, -0.7, q[2]), -1], stiff: 0.4, hug: 1, end: -0.085 * c.s }), c.wide(0.0105 * c.s, 0.4), c.lane(), c.tone(0.85, 1.18), c.no() * 0.15, { root: 0.9, shine: 1.5, soft: 0.25 }); }; c.roots(400, 0.002, go); c.rim(100, 0.003, go); },
    // high on one side, low on the other
    part(c) { c.scalp(() => 0.003, { soft: 8 }); const px = -0.034 * c.s, sw = from(SWIRL); crop(c, 1000, (d, up, q) => { const over = ss(px - 0.004, px + 0.01, q[0] * 0.1); return c.s * lerp(0.022, 0.085 * over + 0.03 * (1 - over), topish(q)); }, (d, up, q) => c.s * (0.003 + 0.003 * ss(0, 0.05, up) + topish(q) * ss(px - 0.004, px + 0.012, q[0] * 0.1) * (0.013 + 0.006 * ss(0, 0.7, q[2]))), (d, p) => { const t = topish(d), g = p[0] > px ? 1 : -1, w = sw(d); return [lerp(w[0], g * 1.2, t), lerp(w[1], -0.2, t), lerp(w[2], -0.45, t)]; }, { mess: 0.1, w: 0.009, roll: 0.15, rim: 130, tuck: 0.5 }); },
    mohawk(c) { c.scalp(() => 0.0018, { tone: 1.05, soft: 11, shine: 0.25 }); const n = c.far ? 46 : 250; for (let i = 0; i < n; i++) { const v = (i + c.r()) / n, e = lerp(36, 200, v), x = c.no(), a = e > 90 ? Math.PI : 0, el = (e > 90 ? 180 - e : e) * R, base = c.at(a, el), b = c.at(a, el, 0.01), d = unit(add(b, base, -1)), H = c.s * (0.012 + 0.076 * Math.sin(Math.min(1, v * 0.97 + 0.12) * Math.PI) ** 0.75) * ss(1, 0.8, v) * lerp(0.75, 1.1, c.r()), p0 = [base[0] + x * 0.017 * c.s, base[1] - 0.002, base[2]], lean = c.no() * 0.16, pts = []; for (let k = 0; k <= 5; k++) { const q = k / 5; pts.push([p0[0] * (1 - 0.75 * q) + c.no() * 0.001, p0[1] + d[1] * H * q, p0[2] + (d[2] + lean) * H * q - 0.012 * q * q]); } if (H > 0.009) c.S.lock(pts, c.wide(0.0085 * c.s, 0.35), c.lane(), c.tone(), c.no() * 1.2, { up: () => unit([x + 0.01, 0.35, 0]), root: 0.5 }); } },
    // sides and back, and a few brave ones over the top
    combover(c) {
      c.scalp(() => 0.003, { top: 41, soft: 8 }); const sw = from(SWIRL); crop(c, 1000, (d, up, q) => q[1] > 0.62 || d < 50 ? 0 : c.s * 0.024, () => c.s * 0.0045, sw, { mess: 0.12, w: 0.0085, roll: 0.15, tuck: 0.6, rim: 120 });
      const n = c.far ? 9 : 34; for (let i = 0; i < n; i++) { const z = lerp(0.75, -0.5, (i + c.r() * 0.7) / n), pts = []; for (let k = 0; k <= 10; k++) { const t = lerp(-62, 50 + 10 * c.r(), k / 10) * R, d = unit([Math.sin(t), Math.cos(t), z * (0.75 + 0.25 * Math.cos(t)) + 0.14 * Math.sin(k / 10 * Math.PI)]), a = Math.atan2(d[0], d[2]), e = Math.asin(d[1]); pts.push(c.at(a, e, 0.0015 + 0.004 * Math.sin(k / 10 * Math.PI) ** 0.6)); } c.S.lock(pts, c.wide(0.0058 * c.s, 0.4), i % 3 ? WISP : FULL[i % 3], c.tone(0.8, 1.1), 0, { root: 0.9 }); }
    },
    // short up top, and then it isn't
    mullet(c) { if (!c.h.lid) short(c); hang(c, 260, 0, d => -0.15 - 0.03 * ss(130, 180, d), d => 0.012, { n: 10, w: 0.0115, split: 60, wave: 0.005, turns: 1.2, rim: 60, way: (d, p) => [d[0] * 0.25, -1, -0.25], skip: (d, up) => d < 108 || up > 0.075 }); },
  };

  // ---------------------------------------------------------------- how it takes light. two shines, one off the outside of the hair and one that's been through it and picked up the color
  function shine(sh) {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 iTint, hd, lk; varying vec3 vTn, vHd, vLk;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvTn = iTint + .004; vLk = lk; vHd = mat3(modelViewMatrix) * (mat3(instanceMatrix) * hd);");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vTn, vHd, vLk; float band(vec3 t, vec3 h, float e) { float d = dot(t, h); return smoothstep(-1., 0., d) * pow(max(0., 1. - d * d), e * .5); }")
      .replace("#include <map_fragment>", `vec4 hx = texture2D(map, vMapUv); diffuseColor.rgb = vTn * (.3 + 1.5 * hx.r) * vLk.x; float cover = clamp((hx.a - .42) / max(fwidth(hx.a), .08) + .5, 0., 1.); if (vLk.y < .995) cover *= smoothstep(hx.g * .78, hx.g * .78 + .22, vLk.y + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) * .2); diffuseColor.a = cover;`)
      .replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;")
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{ vec3 V = normalize(vViewPosition), T = normalize(vHd), T1 = normalize(T + normal * (hx.g * .3 - .2)), T2 = normalize(T + normal * (hx.g * .3 + .06)), L = directionalLights[0].direction, U_ = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); float wrap = clamp(dot(normal, L) * .7 + .3, 0., 1.), sky = clamp(dot(normal, U_) * .5 + .5, 0., 1.); vec3 H = normalize(L + V), G = normalize(U_ + V * .8);
  reflectedLight.directSpecular += directLight.color * wrap * vLk.z * vLk.x * (band(T1, H, 70.) * (.012 + .05 * vTn) + band(T2, H, 14.) * (.006 + .16 * vTn)) + hemisphereLights[0].skyColor * sky * vLk.z * vLk.x * band(T1, G, 26.) * (.022 + .08 * vTn); }
#endif`).replace("#include <opaque_fragment>", "#include <opaque_fragment>\ngl_FragColor.a = cover;");
  }
  function cut(h, n, far, brim, under) { const S = pile(h, far), c = chair(h, S, far); HAIR[n](c, brim); return [S.done(brim ? under : null, brim), picture()]; }
  return { cut, has: n => n in HAIR, picture, framed, pile, shine };
})();
