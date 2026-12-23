// every 3d model in the game, built from code. vehicles face -z, people face -z, y is up, units are meters.
"use strict";

// what a vertex is made of. the vehicle shader turns these into paint, glass, chrome and lamps.
const PART = { paint: 0, glass: 1, rubber: 2, head: 3, tail: 4, sirenR: 5, sirenB: 6, chrome: 7, trim: 8, white: 9, wood: 10, yellow: 11, black: 12 };

class Mesh3 {
  constructor() { this.p = []; this.a = []; this.s = null; }                 // positions, one tag per vertex
  tri(a, b, c, t) { this.p.push(...a, ...b, ...c); this.a.push(t, t, t); return this; }
  // corners go around the face; `out` is a point the face should look away from
  quad(a, b, c, d, t, out) {
    if (out) {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const m = [(a[0] + c[0]) / 2 - out[0], (a[1] + c[1]) / 2 - out[1], (a[2] + c[2]) / 2 - out[2]];
      if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) [b, d] = [d, b];
    }
    return this.tri(a, b, c, t).tri(a, c, d, t);
  }
  box(x, y, z, w, h, l, t, taper = 1) {
    const X = w / 2, Z = l / 2, o = [x, y + h / 2, z];
    const B = [[x - X, y, z - Z], [x + X, y, z - Z], [x + X, y, z + Z], [x - X, y, z + Z]];
    const T = [[x - X * taper, y + h, z - Z * taper], [x + X * taper, y + h, z - Z * taper], [x + X * taper, y + h, z + Z * taper], [x - X * taper, y + h, z + Z * taper]];
    this.quad(T[0], T[1], T[2], T[3], t, o); this.quad(B[0], B[1], B[2], B[3], t, o);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(B[i], B[j], T[j], T[i], t, o); }
    return this;
  }
  // tube along an axis: 'x', 'y' or 'z'
  cyl(x, y, z, r, len, axis, t, n = 14, r2 = r, capT = t) {
    const P = (a, s, q) => { const c = Math.cos(a) * q, d = Math.sin(a) * q, k = s * len / 2; return axis === "x" ? [x + k, y + c, z + d] : axis === "y" ? [x + c, y + k, z + d] : [x + c, y + d, z + k]; };
    const C0 = P(0, -1, 0), C1 = P(0, 1, 0), o = [x, y, z];
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, b = (i + 1) / n * TAU;
      this.quad(P(a, -1, r), P(b, -1, r), P(b, 1, r2), P(a, 1, r2), t, o);
      this.quad(C0, P(a, -1, r), P(b, -1, r), P(b, -1, r), capT, o); if (r2 > 0.01) this.quad(C1, P(a, 1, r2), P(b, 1, r2), P(b, 1, r2), capT, o);
    }
    return this;
  }
  // skin a set of cross sections. each station is a list of the same number of points
  loft(st, t, caps = true) {
    const n = st[0].length;
    for (let i = 0; i + 1 < st.length; i++) {
      const o = [0, 0, 0]; for (const q of [...st[i], ...st[i + 1]]) for (let k = 0; k < 3; k++) o[k] += q[k] / (2 * n);
      for (let j = 0; j < n; j++) { const k = (j + 1) % n; this.quad(st[i][j], st[i][k], st[i + 1][k], st[i + 1][j], t, o); }
    }
    if (caps) for (const [s, q] of [[st[0], st[1]], [st[st.length - 1], st[st.length - 2]]]) for (let j = 1; j + 1 < n; j++) {
      const a = s[0], b = s[j], c = s[j + 1];
      this.quad(a, b, c, c, t, q[0].map((v, k) => (q[0][k] + q[n >> 1][k]) / 2));
    }
    return this;
  }
  blob(x, y, z, r, t, detail = 1, squash = 1, wob = 0.18) {
    const g = new THREE.IcosahedronGeometry(1, detail).attributes.position;
    const sd = x * 3.1 + z * 7.7 + y;
    for (let i = 0; i < g.count; i++) {
      const a = g.getX(i), b = g.getY(i), c = g.getZ(i), k = r * (1 + wob * Math.sin(a * 5 + sd) * Math.cos(c * 6 - sd) + wob * 0.6 * Math.sin(b * 9 + sd * 2));
      this.p.push(x + a * k, y + b * k * squash, z + c * k); this.a.push(t);
    }
    return this;
  }
  // smooth normals where faces meet softly, hard edges where they don't
  geometry(crease = 0.7, attr = "part") {
    const p = new Float32Array(this.p), n = p.length / 9, fn = [], map = new Map();
    const K = i => Math.round(p[i] * 200) + "," + Math.round(p[i + 1] * 200) + "," + Math.round(p[i + 2] * 200);
    for (let f = 0; f < n; f++) {
      const o = f * 9, ux = p[o + 3] - p[o], uy = p[o + 4] - p[o + 1], uz = p[o + 5] - p[o + 2], vx = p[o + 6] - p[o], vy = p[o + 7] - p[o + 1], vz = p[o + 8] - p[o + 2];
      fn.push([uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]);
      for (let k = 0; k < 3; k++) { const q = K(o + k * 3); let l = map.get(q); if (!l) map.set(q, l = []); l.push(f); }
    }
    const nor = new Float32Array(p.length), unit = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, U = fn.map(unit);
    for (let f = 0; f < n; f++) for (let k = 0; k < 3; k++) {
      const o = f * 9 + k * 3, s = [0, 0, 0];
      for (const g of map.get(K(o))) if (U[f][0] * U[g][0] + U[f][1] * U[g][1] + U[f][2] * U[g][2] > crease) for (let q = 0; q < 3; q++) s[q] += fn[g][q];
      const u = Math.hypot(...s) < 1e-6 ? [0, 1, 0] : unit(s); nor[o] = u[0]; nor[o + 1] = u[1]; nor[o + 2] = u[2];
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    g.setAttribute(attr, new THREE.BufferAttribute(new Float32Array(this.a), 1));
    if (attr === "part") { const q = new Float32Array(p.length / 3 * 2).fill(0.5); if (this.s) for (const [i, u, v] of this.s) { q[i * 2] = u; q[i * 2 + 1] = v; } g.setAttribute("seam", new THREE.BufferAttribute(q, 2)); }
    return g;
  }
}

// ---------------------------------------------------------------- vehicles
// handling: top (m/s), acc, grip (sideways hold), turn, mass, hp
const VEH = {
  compact: { name: "neches hatch", len: 3.9, wid: 1.74, ht: 1.42, top: 50, mu: 0.86, pw: 58, pull: 0.42, rwd: 0, acc: 10, grip: 9, turn: 1.08, mass: 1, hp: 90, w: 12 },
  sedan:   { name: "orleans", len: 4.8, wid: 1.86, ht: 1.42, top: 55, mu: 0.86, pw: 74, pull: 0.48, rwd: 0, acc: 11, grip: 8.5, turn: 1, mass: 1.2, hp: 100, w: 22 },
  sports:  { name: "calder gt", len: 4.5, wid: 1.92, ht: 1.16, top: 75, mu: 1.0, pw: 150, pull: 0.74, rwd: 1, acc: 19, grip: 10.5, turn: 1.12, mass: 1.1, hp: 90, w: 5 },
  muscle:  { name: "swindletop v8", len: 4.9, wid: 1.92, ht: 1.3, top: 69, mu: 0.88, pw: 138, pull: 0.74, rwd: 1, acc: 17, grip: 6.6, turn: 1, mass: 1.35, hp: 110, w: 6 },
  pickup:  { name: "big thicket 1500", len: 5.7, wid: 2.04, ht: 1.86, top: 48, mu: 0.78, pw: 80, pull: 0.5, rwd: 1, acc: 11, grip: 7.4, turn: 0.92, mass: 1.7, hp: 140, w: 28 },
  suv:     { name: "dowlen", len: 5.0, wid: 2.0, ht: 1.8, top: 51, mu: 0.8, pw: 76, pull: 0.5, rwd: 0, acc: 10.5, grip: 7.6, turn: 0.94, mass: 1.6, hp: 130, w: 18 },
  van:     { name: "gulf hauler", len: 5.4, wid: 2.04, ht: 2.2, top: 43, mu: 0.72, pw: 52, pull: 0.42, rwd: 1, acc: 8, grip: 7, turn: 0.88, mass: 1.8, hp: 130, w: 7 },
  truck:   { name: "box truck", len: 7.6, wid: 2.4, ht: 3.2, top: 33, mu: 0.62, pw: 30, pull: 0.36, rwd: 1, acc: 6.5, grip: 6.4, turn: 0.74, mass: 3.2, hp: 200, w: 6 },
  taxi:    { name: "boomont yellow", len: 4.8, wid: 1.86, ht: 1.42, top: 52, mu: 0.84, pw: 72, pull: 0.48, rwd: 0, acc: 12, grip: 8.6, turn: 1, mass: 1.2, hp: 100, w: 4 },
  cop:     { name: "boomont pd cruiser", len: 4.95, wid: 1.92, ht: 1.46, top: 64, mu: 0.95, pw: 112, pull: 0.62, rwd: 0, acc: 15.5, grip: 9.4, turn: 1.08, mass: 1.45, hp: 130, w: 0 },
  swat:    { name: "swat van", len: 6.2, wid: 2.3, ht: 2.7, top: 42, mu: 0.72, pw: 60, pull: 0.45, rwd: 1, acc: 12, grip: 7.6, turn: 0.86, mass: 3.2, hp: 260, w: 0 },
  lifted:  { name: "mudbug 4x4", len: 5.8, wid: 2.3, ht: 2.5, top: 44, mu: 0.72, pw: 82, pull: 0.52, rwd: 1, acc: 13, grip: 7.2, turn: 0.9, mass: 2.2, hp: 180, w: 0 },
};
// ryan's car. the mesh is real, shrunk down by tools/s2000/. everything else on the road is drawn by the code below
VEH.ratrod = { name: "the rat rod", len: 3.94, wid: 1.8, ht: 1.28, top: 77, mu: 0.97, pw: 205, pull: 0.86, rwd: 1, acc: 22, grip: 9, turn: 1.14, mass: 1.05, hp: 100, w: 0, paint: 0x3b3b39 };
const RATROD = {
  data: null,
  async load() { try { const r = await fetch("s2000.json"); if (!r.ok) throw r.status; this.data = Uint8Array.from(atob((await r.json()).d), c => c.charCodeAt(0)).buffer; } catch (e) { console.warn("no rat rod", e); } },
  // 16 bytes a vertex: position in 1/8000 m, what it's made of, normal, which wheel, glass coordinates
  geometry() {
    const d = new DataView(this.data), n = d.getUint32(0, true), ni = d.getUint32(4, true), p = new Float32Array(n * 3), nor = new Float32Array(n * 3), part = new Float32Array(n), seam = new Float32Array(n * 2), whl = new Float32Array(n * 4);
    const W = [null, [-0.735, 0.314, -1.425, 1], [0.735, 0.314, -1.425, 1], [-0.755, 0.325, 0.975, 0], [0.755, 0.325, 0.975, 0]];
    for (let i = 0; i < n; i++) { const o = 8 + i * 16; for (let k = 0; k < 3; k++) { p[i * 3 + k] = d.getInt16(o + k * 2, true) / 8000; nor[i * 3 + k] = d.getInt8(o + 8 + k) / 127; } part[i] = d.getUint16(o + 6, true); const w = W[d.getUint8(o + 11)]; if (w) whl.set(w, i * 4); seam[i * 2] = d.getUint16(o + 12, true) / 1000; seam[i * 2 + 1] = d.getInt16(o + 14, true) / 10000; }
    const g = new THREE.BufferGeometry(); for (const [k, a, s] of [["position", p, 3], ["normal", nor, 3], ["part", part, 1], ["seam", seam, 2], ["whl", whl, 4]]) g.setAttribute(k, new THREE.BufferAttribute(a, s));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(this.data, 8 + n * 16, ni), 1)); return g;
  },
};
const PAINTS = [0xe8e6e0, 0xe8e6e0, 0xf0efea, 0xd9d5ca, 0x17181a, 0x17181a, 0x222427, 0x9a9fa3, 0x9a9fa3, 0x6d7278, 0xb9bcbe, 0x4b4f55, 0x7c1417, 0x203f74, 0xd9d5ca, 0xe8e6e0, 0x17181a, 0x6d7278, 0x9a9fa3, 0x203f74, 0x7c1417, 0xb3261e, 0x1f4a36, 0x3d2a1e, 0x155063, 0xc27a1a, 0x4b4f55, 0x8c7b5f];

// a car body as one smooth skin. slices run nose to tail, each one goes from one rocker panel up over the top and down the other
// side. k has where the glass starts and stops, in fractions of the length (-0.5 is the nose). seams are where the shader draws panel gaps
function shell(m, s, k, paint) {
  const L = s.len, W = s.wid / 2, P = PART, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }; m.s = m.s || [];
  const { cowl, roof0, roof1, deck, hood, belt, top, wr = 0.74, nose = 0.13, tail = 0.09, box = 0 } = k, keys = [-0.5, -0.496, -0.485, -0.465, -0.44, -0.38, -0.3, (cowl - 0.3) / 2, cowl - 0.012, cowl, ...[0.25, 0.5, 0.75].map(t => lerp(cowl, roof0, t)), roof0, roof0 + 0.012, ...[0.18, 0.36, 0.5, 0.53, 0.7, 0.85].map(t => lerp(roof0, roof1, t)), roof1 - 0.012, roof1, ...[0.25, 0.5, 0.75].map(t => lerp(roof1, deck, t)), deck, deck + 0.012, (deck + 0.44) / 2, 0.44, 0.47, 0.487, 0.496, 0.5].filter((v, i, a) => v >= -0.5 && v <= 0.5).sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > 0.002);
  const wide = z => W * (1 - nose * Math.pow(sm(-0.36, -0.5, z), 1.6) - 0.10 * Math.pow(clamp((-0.47 - z) / 0.03, 0, 1), 2) - tail * Math.pow(sm(0.36, 0.5, z), 1.6) - 0.08 * Math.pow(clamp((z - 0.475) / 0.025, 0, 1), 2)) * (1 - 0.018 * Math.cos(z * 9));
  const bel = z => { const n = clamp((z + 0.5) / 0.09, 0, 1), t = clamp((0.5 - z) / 0.06, 0, 1); return lerp(hood, belt, sm(-0.42, cowl, z)) - (hood - 0.42) * 0.42 * (1 - n) ** 2 - (belt - 0.42) * 0.3 * (1 - t) ** 2.4 * (box ? 0.2 : 1); };
  const up = z => z <= cowl || z >= deck ? 0 : z < roof0 ? Math.pow((z - cowl) / (roof0 - cowl), 0.86) : z > roof1 ? Math.pow((deck - z) / (deck - roof1), 0.8) : 1;
  const y0 = k.y0 || 0.2, slice = z => {
    const w = wide(z), b = bel(z), u = up(z), r = b + (top - b) * u - (u === 1 ? 0.035 * Math.pow(Math.abs((z - (roof0 + roof1) / 2) / (roof1 - roof0)) * 2, 2) : 0), wc = w * lerp(0.86, wr, u), Z = z * L, e = 0.05 * u, lip = z < -0.49 || z > 0.49 ? 0.06 : 0;
    const half = [[w * 0.9, y0 + lip], [w * 0.985, y0 + 0.1 + lip], [w, (y0 + b) * 0.52], [w * 0.995, b - 0.15], [w * 0.965, b - 0.05], [w * 0.9, b - 0.008], [lerp(w * 0.84, w * 0.86, u), b + 0.004], [lerp(w * 0.8, lerp(w * 0.86, wc, 0.5), u), lerp(b + 0.008, (b + r) / 2, u)], [lerp(w * 0.72, wc, u), r - e], [lerp(w * 0.62, wc - 0.07, u), r - e * 0.16], [w * 0.36, r + 0.018 + 0.012 * u], [0, r + 0.026 + 0.02 * u]];
    return [...half.map(([x, y]) => [-x, y, Z]), ...half.slice(0, -1).reverse().map(([x, y]) => [x, y, Z])];
  };
  const S = keys.map(slice), n = S[0].length, q = z => { const c = [[-0.475, 0], [cowl - 0.012, 1], [lerp(roof0, roof1, 0.52), 2], [Math.min(0.42, lerp(roof1, deck, 0.35)), 3], [deck + 0.012, 4], [0.478, 5]]; for (let i = 0; i + 1 < c.length; i++) if (z <= c[i + 1][0]) return z < c[0][0] ? -0.5 : c[i][1] + (z - c[i][0]) / Math.max(0.001, c[i + 1][0] - c[i][0]); return 5.5; };
  for (let i = 0; i + 1 < S.length; i++) { const z = (keys[i] + keys[i + 1]) / 2, u = up(z), slope = z > cowl && z < roof0 || z > roof1 && z < deck;
    for (let j = 0; j + 1 < n; j++) { const h = Math.min(j, n - 2 - j); let t = paint(z);      // h counts up from the rocker: 0-5 door, 6-7 side glass, 8 the edge of the roof, 9-10 the top
      if (h === 0) t = P.trim; if (u > 0.02) { if (h === 6 || h === 7) t = u < 0.12 ? t : box && z > lerp(roof0, roof1, box) ? t : Math.abs(z - lerp(roof0, roof1, 0.515)) < 0.012 ? P.black : P.glass; else if (h >= 9 && slope) t = P.glass; }
      const a = S[i][j], b = S[i][j + 1], c = S[i + 1][j + 1], d = S[i + 1][j], base = m.p.length / 3, topS = h >= 5 && (z < cowl || z > deck), side = h >= 1 && h < 6 && z > cowl - 0.012 && z < 0.44;
      const glass = t === P.glass && h >= 9 ? (z < roof0 ? 10 : 20) : 0, sv = (kz, jj) => { const g = q(kz), f = Math.min(jj, n - 1 - jj); if (glass) return [glass + clamp(glass < 15 ? (kz - cowl) / (roof0 - cowl) : (deck - kz) / (deck - roof1), 0, 1), slice(kz)[jj][0] / W]; return topS ? [g, f <= 5 ? 0 : f / 12] : side ? [g, 0.5] : [0.5, 0.5]; }, A = sv(keys[i], j), B = sv(keys[i], j + 1), Cc = sv(keys[i + 1], j + 1), D = sv(keys[i + 1], j);
      m.tri(a, c, b, t).tri(a, d, c, t); [A, Cc, B, A, D, Cc].forEach((v, e) => m.s.push([base + e, v[0], v[1]])); } }
  for (const [sl, zz, f] of [[S[0], -1, 0], [S[S.length - 1], 1, 1]]) for (let j = 1; j + 1 < n; j++) f ? m.tri(sl[0], sl[j + 1], sl[j], P.trim) : m.tri(sl[0], sl[j], sl[j + 1], P.trim);
  // lamps wrap the corners, mirrors, wipers, a plate
  const wf = wide(-0.485), wb = wide(0.488), hf = bel(-0.48), hb = bel(0.485);
  for (const e of [-1, 1]) { m.box(e * wf * 0.74, hf - 0.15, -0.478 * L, wf * 0.4, 0.13, 0.17, P.head, 0.8); m.box(e * wb * 0.78, hb - 0.17, 0.484 * L, wb * 0.36, 0.17, 0.12, P.tail, 0.85); m.box(e * (W + 0.05), belt - 0.02, (cowl + 0.045) * L, 0.2, 0.13, 0.12, paint(cowl), 0.8); }
  m.box(0, 0.3, -0.5 * L, wf * 1.1, 0.2, 0.05, P.black); m.box(0, hf - 0.16, -0.497 * L, wf * 0.9, 0.08, 0.04, P.black); m.box(0, hb - 0.3, 0.5 * L, 0.34, 0.12, 0.03, P.white);
  for (const e of [-0.42, 0.16]) m.box(e * W, belt + 0.035, (cowl + 0.006) * L, 0.62, 0.015, 0.025, P.black);
}

function vehicleGeometry(type) {
  if (type === "ratrod" && RATROD.data) return RATROD.geometry();      // didn't load? it falls through and gets a plain body
  const s = VEH[type], m = new Mesh3(), L = s.len, W = s.wid / 2, P = PART;
  const wheel = (z, r, w = 0.24, out = W) => { for (const k of [-1, 1]) { const at = m.p.length / 3; (m.w = m.w || []).push([at, 0, k * (out - w / 2), r, z, z < 0 ? 1 : 0]); m.cyl(k * (out - w / 2 + 0.02), r, z, r, w, "x", P.rubber, 16); m.cyl(k * (out + 0.03), r, z, r * 0.6, 0.03, "x", P.chrome, 8, r * 0.52); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; m.box(k * (out + 0.045), r + Math.cos(a) * r * 0.32 - 0.03, z + Math.sin(a) * r * 0.32, 0.02, 0.07, 0.07, P.trim); } m.w[m.w.length - 1][1] = m.p.length / 3; } };
  // a slice through the body: rocker, door, shoulder, deck
  const slice = (z, w, y0, y1, ch = 0.12) => [[-w * 0.9, y0, z], [-w, y0 + 0.16, z], [-w, y1 - ch, z], [-w + ch * 1.1, y1, z], [w - ch * 1.1, y1, z], [w, y1 - ch, z], [w, y0 + 0.16, z], [w * 0.9, y0, z]];
  const body = (rows, t = P.paint) => m.loft(rows.map(([z, w, y0, y1, c]) => slice(z * L, w * W, y0, y1, c)), t);
  // greenhouse: glass all round, a painted roof and thin pillars
  const cabin = (zf0, zf1, zr1, zr0, y0, y1, w0 = 0.9, w1 = 0.72, roof = P.paint) => {
    const a = W * w0, b = W * w1, F0 = zf0 * L, F1 = zf1 * L, R1 = zr1 * L, R0 = zr0 * L, o = [0, (y0 + y1) / 2 - 0.2, (F0 + R0) / 2];
    const lb = [-a, y0, F0], rb = [a, y0, F0], lt = [-b, y1 - 0.05, F1], rt = [b, y1 - 0.05, F1], LB = [-a, y0, R0], RB = [a, y0, R0], LT = [-b, y1 - 0.05, R1], RT = [b, y1 - 0.05, R1];
    m.quad(lb, rb, rt, lt, P.glass, o); m.quad(LB, RB, RT, LT, P.glass, o); m.quad(lb, lt, LT, LB, P.glass, o); m.quad(rb, rt, RT, RB, P.glass, o);
    const c = 0.1;
    m.loft([[[-b - 0.02, y1 - 0.06, F1 - 0.03], [b + 0.02, y1 - 0.06, F1 - 0.03], [b + 0.02, y1 - 0.06, R1 + 0.03], [-b - 0.02, y1 - 0.06, R1 + 0.03]],
            [[-b + c, y1, F1 + c], [b - c, y1, F1 + c], [b - c, y1, R1 - c], [-b + c, y1, R1 - c]]], roof);
    const post = (p, q) => { const d = 0.045; m.loft([[[p[0] - d, p[1], p[2] - d], [p[0] + d, p[1], p[2] - d], [p[0] + d, p[1], p[2] + d], [p[0] - d, p[1], p[2] + d]], [[q[0] - d, q[1], q[2] - d], [q[0] + d, q[1], q[2] - d], [q[0] + d, q[1], q[2] + d], [q[0] - d, q[1], q[2] + d]]], roof, false); };
    post(lb, lt); post(rb, rt); post(LB, LT); post(RB, RT);
    const mz = lerp(F1, R1, 0.5), ax = lerp(a, b, 0.5); for (const k of [-1, 1]) m.box(k * (ax - 0.02), y0, mz, 0.09, y1 - y0 - 0.05, 0.09, roof);
    for (const k of [-1, 1]) m.box(k * (W + 0.07), y0 - 0.02, F0 + 0.34, 0.2, 0.15, 0.13, P.trim);
  };
  const lamps = (y, zf, zr, w = 0.36, h = 0.13) => {
    for (const k of [-1, 1]) { m.box(k * (W * 0.72), y, zf * L, w, h, 0.09, P.head); m.box(k * (W * 0.74), y + 0.06, zr * L, w, h, 0.08, P.tail); }
    m.box(0, y - 0.1, zf * L + 0.01, W * 0.86, 0.2, 0.07, P.trim);
    m.box(0, 0.24, zf * L + 0.04, W * 1.86, 0.16, 0.16, P.trim); m.box(0, 0.26, zr * L - 0.04, W * 1.86, 0.16, 0.16, P.trim);
    m.box(0, y - 0.02, zr * L + 0.02, 0.36, 0.12, 0.04, P.white);
  };
  const lightbar = (y, z) => { m.box(0, y, z, 1.24, 0.06, 0.32, P.black); m.box(-0.36, y + 0.05, z, 0.5, 0.12, 0.26, P.sirenR); m.box(0.36, y + 0.05, z, 0.5, 0.12, 0.26, P.sirenB); };

  if (type === "pickup" || type === "lifted") {
    const u = type === "lifted" ? 0.55 : 0, r = type === "lifted" ? 0.56 : 0.4;
    { const half = Object.assign({}, s, {}), at = m.p.length; shell(m, half, { cowl: -0.215, roof0: -0.125, roof1: 0.085, deck: 0.113, hood: 1.06, belt: 1.13, top: 1.86, wr: 0.77, nose: 0.09, y0: 0.34 }, () => P.paint);
      const p = m.p, keep = [], map = new Map(); for (let i = at; i < p.length; i += 9) { const zc = (p[i + 2] + p[i + 5] + p[i + 8]) / 3; if (zc < 0.118 * L) keep.push(i); }      // only the cab comes from the skin. the bed gets built
      const P2 = p.slice(0, at), A2 = m.a.slice(0, at / 3); for (const i of keep) { for (let e = 0; e < 3; e++) { map.set(i / 3 + e, P2.length / 3); P2.push(p[i + e * 3], p[i + e * 3 + 1] + u, p[i + e * 3 + 2]); A2.push(m.a[i / 3 + e]); } } m.p = P2; m.a = A2; m.s = m.s.filter(q => map.has(q[0])).map(q => [map.get(q[0]), q[1], q[2]]); }
    m.box(0, 0.36 + u, 0.305 * L, W * 1.96, 0.3, 0.38 * L, P.paint);                              // bed floor
    m.box(0, 0.662 + u, 0.305 * L, W * 1.7, 0.02, 0.36 * L, P.black); for (let i = 0; i < 6; i++) m.box((i - 2.5) * W * 0.28, 0.68 + u, 0.305 * L, 0.09, 0.02, 0.35 * L, P.trim); for (const e of [-1, 1]) m.box(e * W * 0.68, 0.68 + u, 0.33 * L, 0.22, 0.24, 0.8, P.trim, 0.8); m.box(0, 0.7 + u, 0.135 * L, W * 1.6, 0.42, 0.42, P.chrome);
    for (const k of [-1, 1]) m.box(k * (W * 0.93), 0.5 + u, 0.305 * L, 0.14, 0.62, 0.38 * L, P.paint);
    m.box(0, 0.5 + u, 0.49 * L, W * 1.92, 0.6, 0.1, P.paint);
    for (const k of [-1, 1]) { m.box(k * W * 0.93, 0.7 + u, 0.502 * L, 0.15, 0.32, 0.05, P.tail); }
    m.box(0, 0.66 + u, -0.502 * L, W * 0.98, 0.32, 0.06, P.chrome); m.box(0, 0.36 + u, -0.5 * L, W * 1.94, 0.2, 0.2, P.chrome); m.box(0, 0.36 + u, 0.505 * L, W * 1.9, 0.18, 0.18, P.chrome);
    if (u) { m.box(0, 0.62, 0, W * 1.1, 0.2, L * 0.72, P.black); for (const x of [-0.5, -0.17, 0.17, 0.5]) m.box(x, 1.88 + u, -0.1 * L, 0.2, 0.14, 0.1, P.head); }
    wheel(-0.33 * L, r, u ? 0.42 : 0.28, W + (u ? 0.06 : 0)); wheel(0.31 * L, r, u ? 0.42 : 0.28, W + (u ? 0.06 : 0));
  } else if (type === "truck") {
    body([[-0.5, 0.86, 0.5, 1.24], [-0.47, 0.94, 0.45, 1.4], [-0.27, 0.94, 0.45, 1.45]]);
    cabin(-0.48, -0.44, -0.29, -0.275, 1.4, 2.35, 0.92, 0.84);
    m.box(0, 0.5, 0.1 * L, W * 1.2, 0.3, 0.78 * L, P.black);
    m.box(0, 0.8, 0.12 * L, W * 2, 2.4, 0.74 * L, P.white); m.box(0, 3.2, 0.12 * L, W * 1.94, 0.04, 0.72 * L, P.trim); m.box(0, 3.21, 0.12 * L, W * 1.86, 0.05, 0.7 * L, P.white);
    for (let i = 0; i < 6; i++) m.box(0, 3.25, (-0.18 + i * 0.12) * L, W * 1.8, 0.03, 0.06, P.trim);
    for (const k of [-1, 1]) { m.box(k * W * 0.7, 0.8, -0.502 * L, 0.32, 0.2, 0.06, P.head); m.box(k * W * 0.8, 0.62, 0.49 * L, 0.24, 0.14, 0.06, P.tail); m.box(k * W * 0.5, 0.95, 0.492 * L, 0.03, 2.1, 0.03, P.trim); }
    m.box(0, 0.62, -0.5 * L, W * 1.8, 0.24, 0.16, P.chrome);
    wheel(-0.36 * L, 0.45, 0.3); wheel(0.24 * L, 0.45, 0.42); wheel(0.38 * L, 0.45, 0.42);
  } else if (type === "van" || type === "swat") {
    const h = s.ht, col = type === "swat" ? P.black : P.paint;
    shell(m, s, { cowl: -0.41, roof0: -0.28, roof1: 0.478, deck: 0.496, hood: 1.02, belt: 1.2, top: h, wr: 0.86, nose: 0.1, tail: 0.03, y0: 0.28, box: 0.2 }, () => col); for (let i = 0; i < 7; i++) m.box(0, h + 0.03, (-0.2 + i * 0.1) * L, W * 1.5, 0.015, 0.05, col);
    if (type === "swat") { lightbar(h, -0.2 * L); m.box(0, h, 0.15 * L, 0.9, 0.1, 0.9, P.trim); for (const k of [-1, 1]) m.box(k * W * 1.0, 1.35, 0.16 * L, 0.03, 0.3, 2, P.white); }
    else for (const k of [-0.5, 0.5]) m.box(k, h + 0.02, 0.1 * L, 0.05, 0.07, 0.6 * L, P.trim);
    wheel(-0.32 * L, 0.38, 0.24, W - 0.02); wheel(0.31 * L, 0.38, 0.24, W - 0.02);
  } else {
    const c2 = type === "taxi" ? P.yellow : P.paint, col = type === "cop" ? z => z > -0.17 && z < 0.2 ? P.white : P.black : () => c2, h = s.ht;
    const K = { suv: { cowl: -0.24, roof0: -0.12, roof1: 0.41, deck: 0.478, hood: 0.98, belt: 1.08, top: h, wr: 0.76, nose: 0.1, y0: 0.28 }, sports: { cowl: -0.17, roof0: 0.0, roof1: 0.12, deck: 0.35, hood: 0.7, belt: 0.82, top: h, wr: 0.6, nose: 0.17, tail: 0.1, y0: 0.15 }, compact: { cowl: -0.25, roof0: -0.09, roof1: 0.32, deck: 0.462, hood: 0.86, belt: 0.95, top: h, wr: 0.7, nose: 0.16, tail: 0.12 },
      muscle: { cowl: -0.13, roof0: 0.0, roof1: 0.17, deck: 0.33, hood: 0.84, belt: 0.9, top: h, wr: 0.66, nose: 0.08 } }[type] || { cowl: -0.22, roof0: -0.075, roof1: 0.16, deck: 0.33, hood: 0.84, belt: 0.94, top: h, wr: 0.68, nose: 0.14 };
    shell(m, s, K, col); const r = type === "suv" ? 0.38 : type === "sports" ? 0.34 : 0.335; wheel(-0.31 * L, r, 0.22, W - 0.02); wheel(0.29 * L, r, 0.22, W - 0.02);
    if (type === "suv") for (const e of [-1, 1]) m.box(e * W * 0.66, h - 0.02, 0.13 * L, 0.05, 0.07, 0.42 * L, P.trim);
    if (type === "sports") { m.box(0, 0.98, 0.465 * L, W * 1.7, 0.04, 0.28, P.paint); for (const e of [-0.6, 0.6]) m.box(e, 0.8, 0.465 * L, 0.05, 0.2, 0.14, P.black); for (const e of [-0.24, 0.24]) m.box(e, 0.755, -0.27 * L, 0.2, 0.02, 0.32, P.black, 0.8); }
    if (type === "muscle") { m.box(0, 0.86, -0.27 * L, 0.56, 0.09, 0.8, P.paint, 0.75); for (const e of [-0.2, 0.2]) { m.box(e, 0.862, -0.41 * L, 0.18, 0.012, 0.07 * L, P.white); m.box(e, 0.95, -0.27 * L, 0.16, 0.008, 0.55, P.white); m.box(e, h + 0.036, 0.085 * L, 0.18, 0.01, 0.15 * L, P.white); m.box(e, 0.928, 0.4 * L, 0.18, 0.01, 0.12 * L, P.white); } }
    if (type === "taxi") { m.box(0, h + 0.02, 0.04 * L, 0.8, 0.18, 0.2, P.head); m.box(0, h + 0.2, 0.04 * L, 0.82, 0.03, 0.22, P.black); }
    if (type === "cop") { lightbar(h + 0.03, 0.04 * L); m.box(0, 0.34, -0.515 * L, 1.0, 0.4, 0.07, P.black); }
    if (type !== "cop") m.box(0.05, h + 0.02, 0.13 * L, 0.05, 0.06, 0.16, P.black, 0.5);      // the little fin on the roof
  }
  const g = m.geometry(0.72), wh = new Float32Array(g.attributes.position.count * 4); for (const [a, b, ...q] of m.w || []) for (let i = a; i < b; i++) wh.set(q, i * 4); g.setAttribute("whl", new THREE.BufferAttribute(wh, 4)); return g;
}

// ---------------------------------------------------------------- people
// limb: 0 torso, 1 left arm, 2 right arm, 3 left leg, 4 right leg, 5 head. tint: 0 shirt, 1 pants, 2 skin, 3 hair or hat, 4 shoes, 5 gun
function pedGeometry() {
  const parts = [], add = (limb, tint, f) => { const m = new Mesh3(); f(m); const g = m.geometry(0.5, "tint"); const n = g.attributes.tint.count; g.attributes.tint.array.fill(tint); g.setAttribute("limb", new THREE.BufferAttribute(new Float32Array(n).fill(limb), 1)); parts.push(g); };
  const ring = (y, w, d, z = 0, n = 12) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * TAU; return [Math.cos(a) * w, y, Math.sin(a) * d + z]; });
  add(0, 0, m => m.loft([ring(0.88, 0.17, 0.115), ring(1.08, 0.175, 0.12), ring(1.3, 0.212, 0.135), ring(1.39, 0.225, 0.125), ring(1.45, 0.17, 0.105), ring(1.5, 0.07, 0.07)], 0));
  add(0, 1, m => m.loft([ring(0.8, 0.165, 0.12), ring(0.92, 0.178, 0.122)], 1));
  add(5, 2, m => m.loft([ring(1.48, 0.055, 0.06), ring(1.56, 0.08, 0.09), ring(1.66, 0.095, 0.115), ring(1.75, 0.085, 0.1), ring(1.8, 0.03, 0.04)], 2).box(0, 1.62, -0.12, 0.03, 0.05, 0.04, 2));
  add(5, 3, m => m.loft([ring(1.65, 0.103, 0.115, 0.022), ring(1.74, 0.104, 0.118, 0.012), ring(1.815, 0.07, 0.085, 0.01), ring(1.84, 0.02, 0.02, 0.01)], 3));
  for (const k of [-1, 1]) {
    const arm = k < 0 ? 1 : 2, leg = k < 0 ? 3 : 4, off = (r, x) => r.map(p => [p[0] + x, p[1], p[2]]);
    add(arm, 0, m => m.loft([ring(1.17, 0.055, 0.06), ring(1.36, 0.062, 0.066), ring(1.45, 0.045, 0.05)].map(r => off(r, k * 0.265)), 0));
    add(arm, 2, m => m.loft([ring(0.84, 0.035, 0.045), ring(0.94, 0.036, 0.04), ring(1.18, 0.046, 0.05)].map(r => off(r, k * 0.27)), 2));
    add(leg, 1, m => m.loft([ring(0.12, 0.06, 0.068), ring(0.45, 0.072, 0.08), ring(0.85, 0.09, 0.105)].map(r => off(r, k * 0.095)), 1));
    add(leg, 4, m => m.loft([ring(0, 0.055, 0.13, -0.045), ring(0.07, 0.055, 0.125, -0.045), ring(0.14, 0.05, 0.06)].map(r => off(r, k * 0.095)), 4));
  }
  add(2, 5, m => { m.box(0.27, 0.62, 0.0, 0.05, 0.26, 0.07, 5); m.box(0.27, 0.8, 0.07, 0.045, 0.06, 0.12, 5); });
  return mergeGeo(parts);
}
function mergeGeo(list) {
  const g = new THREE.BufferGeometry();
  for (const k of Object.keys(list[0].attributes)) {
    const sz = list[0].attributes[k].itemSize, a = new Float32Array(list.reduce((s, q) => s + q.attributes[k].array.length, 0));
    let o = 0; for (const q of list) { a.set(q.attributes[k].array, o); o += q.attributes[k].array.length; }
    g.setAttribute(k, new THREE.BufferAttribute(a, sz));
  }
  return g;
}

// ---------------------------------------------------------------- scenery. tag 0 is bark or steel, 1 is leaves, others are listed per model
// a tree is a trunk, a dark lump in the middle, and a couple hundred cards with leaves drawn on them, laid over the limbs so
// it reads right from straight up. `leaf` is 0 for bark, 1 for the dark middle, 2 to 3 for a card, more light the higher it goes
function treeGeometry(kind) {
  const m = new Mesh3(), cards = []; let sd = kind.length * 977 + kind.charCodeAt(kind.length - 1) * 31; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const card = (p, n, size, cell, nor, lit, dir = null, wide = 1) => { const u = unit(cross(dir ? dir : [r() - 0.5, 0.01, r() - 0.5], n)), v = unit(cross(n, u)); cards.push({ p, u: u.map(q => q * size * wide), v: v.map(q => q * size), cell, nor: unit(nor), lit }); };
  // leaves around one limb end. c is the middle of the whole crown, so the light rolls over the tree and not over every clump
  const clump = (l, c, R, n, size, cell, y0, y1) => { for (let i = 0; i < n; i++) { const a = r() * TAU, up = Math.pow(r(), 0.7), q = Math.sqrt(1 - up * up), d = [Math.cos(a) * q, up, Math.sin(a) * q], k = R * (0.55 + 0.45 * r()), p = [l[0] + d[0] * k, l[1] + d[1] * k * 0.72, l[2] + d[2] * k], o = unit([p[0] - c[0], (p[1] - c[1]) * 1.2, p[2] - c[2]]);
    card(p, unit([d[0] * 0.7 + r() * 0.5 - 0.25, d[1] * 0.6 + 0.75, d[2] * 0.7 + r() * 0.5 - 0.25]), size * (0.75 + r() * 0.5), cell + (r() < 0.5 ? 1 : 0), [d[0] * 0.55 + o[0] * 0.6, d[1] * 0.5 + 0.35, d[2] * 0.55 + o[2] * 0.6], clamp((p[1] - y0) / (y1 - y0), 0, 1) * 0.7 + 0.3 * Math.min(1, k / R)); } };
  const limb = (a, b, w) => { m.quad([a[0] - w, a[1], a[2]], [a[0] + w, a[1], a[2]], [b[0] + w * 0.5, b[1], b[2]], [b[0] - w * 0.5, b[1], b[2]], 0); m.quad([a[0], a[1], a[2] - w], [a[0], a[1], a[2] + w], [b[0], b[1], b[2] + w * 0.5], [b[0], b[1], b[2] - w * 0.5], 0); };
  if (kind.startsWith("oak")) {
    const two = kind === "oak2", N = two ? 6 : 8, R = two ? 2.3 : 2.75; m.cyl(0, 2.6, 0, 0.32, 5.2, "y", 0, 7, 0.17); m.blob(0, 4.4, 0, 2.4, 1, 1, 0.5, 0.15); clump([0, 5.2, 0], [0, 3.6, 0], 2.1, 38, 1.15, 0, 3.4, 7.4);
    for (let i = 0; i < N; i++) { const a = i / N * TAU + r() * 0.5, q = R * (0.8 + r() * 0.42), l = [Math.cos(a) * q, 4.2 + r() * 1.0, Math.sin(a) * q]; limb([0, 2.4, 0], l, 0.13); clump(l, [0, 3.6, 0], 1.2 + r() * 0.5, 15, 1.0, 0, 3.4, 7.4); }
  } else if (kind === "pine") {                  // loblolly: a pole with everything up top, in rings of limbs with gaps between
    m.cyl(0, 4.95, 0, 0.22, 9.9, "y", 0, 6, 0.09); m.blob(0, 9.4, 0, 0.85, 1, 1, 1.6, 0.15);
    for (let k = 0; k < 5; k++) { const n = 7 - (k >> 1), y = 7.7 + k * 0.92, q = 2.25 - k * 0.38; for (let i = 0; i < n; i++) { const a = i / n * TAU + k * 0.9 + r() * 0.5, L = q * (0.8 + r() * 0.35), e = [Math.cos(a) * L, y + 0.2, Math.sin(a) * L]; limb([0, y - 0.35, 0], e, 0.05); for (const t of [0.52, 0.95]) card([e[0] * t, y + 0.12 + r() * 0.25, e[2] * t], unit([r() * 0.5 - 0.25, 1, r() * 0.5 - 0.25]), 0.82, 2, [Math.cos(a) * 0.6, 0.8, Math.sin(a) * 0.6], 0.35 + k * 0.15); } }
    for (let i = 0; i < 5; i++) card([r() * 0.5 - 0.25, 12 - i * 0.12, r() * 0.5 - 0.25], unit([r() - 0.5, 1, r() - 0.5]), 0.62, 2, [0, 1, 0], 1);
  } else if (kind === "palm") {
    m.cyl(0.1, 3, 0, 0.2, 6, "y", 0, 7, 0.14);
    for (let i = 0; i < 15; i++) { const a = i / 15 * TAU + (i % 2) * 0.2, c = Math.cos(a), s = Math.sin(a), up = i % 3 * 0.22, n = unit([c * (0.45 - up), 1, s * (0.45 - up)]); card([0.1 + c * 1.45, 6.1 - 0.35 + up * 1.1, s * 1.45], n, 1.55, 3, [c * 0.4, 0.9, s * 0.4], 0.6 + up, [s, 0, -c], 0.55); }
  } else { m.blob(0, 0.32, 0, 0.55, 1, 1, 0.8, 0.2); clump([0, 0.3, 0], [0, 0.1, 0], 0.72, 13, 0.5, 0, 0, 1.1); }
  // the lump only needs its top, nobody ever sees under there
  { const P = [], A = [], o = m.p; for (let i = 0; i < o.length; i += 9) { const vx = o[i + 6] - o[i], vz = o[i + 8] - o[i + 2], ux = o[i + 3] - o[i], uz = o[i + 5] - o[i + 2]; if (m.a[i / 3] === 1 && uz * vx - ux * vz < 0) continue; P.push(...o.slice(i, i + 9)); A.push(...m.a.slice(i / 3, i / 3 + 3)); } m.p = P; m.a = A; }
  const g = m.geometry(-1, "leaf"), pos = [...g.attributes.position.array], nor = [...g.attributes.normal.array], lf = [...g.attributes.leaf.array], uv = new Array(lf.length * 2).fill(0);
  for (const c of cards) {
    const at = (x, y) => c.p.map((q, i) => q + c.u[i] * x + c.v[i] * y), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]], cu = c.cell % 2 * 0.5, cv = c.cell >> 1 ? 0 : 0.5, U3 = cross(c.u, c.v)[1] > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (const i of U3) { pos.push(...at(...q[i])); nor.push(...c.nor); lf.push(2 + clamp(c.lit, 0, 0.99)); uv.push(cu + (q[i][0] + 1) * 0.25, cv + (q[i][1] + 1) * 0.25); }
  }
  const f = new THREE.BufferGeometry(); for (const [n, a, k] of [["position", pos, 3], ["normal", nor, 3], ["leaf", lf, 1], ["uv", uv, 2]]) f.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); return f;
}
function propGeometry(kind) {
  const m = new Mesh3(), P = PART;
  if (kind === "lamp") { m.cyl(0, 4, 0, 0.1, 8, "y", P.trim, 8, 0.06); m.box(0, 7.9, -1.1, 0.09, 0.09, 2.2, P.trim); m.box(0, 7.8, -2.2, 0.28, 0.12, 0.7, P.trim); m.box(0, 7.77, -2.2, 0.22, 0.04, 0.56, P.head); }
  if (kind === "signal") { m.cyl(0, 3, 0, 0.12, 6, "y", P.trim, 8, 0.09); m.box(0, 5.8, -2.2, 0.1, 0.1, 4.4, P.trim); m.box(0, 5.15, -4.3, 0.34, 1.0, 0.3, P.black); }
  if (kind === "hydrant") { m.cyl(0, 0.35, 0, 0.14, 0.7, "y", P.paint, 10, 0.12); m.cyl(0, 0.76, 0, 0.13, 0.14, "y", P.paint, 10, 0.03); m.cyl(0, 0.5, 0, 0.07, 0.44, "x", P.paint, 8); }
  if (kind === "bin") { m.cyl(0, 0.5, 0, 0.27, 1, "y", P.paint, 10, 0.32); m.cyl(0, 1.03, 0, 0.34, 0.08, "y", P.trim, 10, 0.25); }
  if (kind === "dumpster") { m.box(0, 0.12, 0, 2, 1.2, 1.3, P.paint, 1.04); m.box(0, 1.32, 0, 2.1, 0.08, 1.4, P.black); }
  if (kind === "bench") { m.box(0, 0.42, 0, 1.7, 0.07, 0.45, P.wood); m.box(0, 0.6, 0.23, 1.7, 0.36, 0.06, P.wood); for (const k of [-0.7, 0.7]) m.box(k, 0, 0, 0.07, 0.42, 0.42, P.trim); }
  if (kind === "mailbox") { m.box(0, 0, 0, 0.09, 1, 0.09, P.wood); m.box(0, 1, 0, 0.22, 0.24, 0.46, P.paint); }
  if (kind === "powerpole") { m.cyl(0, 5, 0, 0.17, 10, "y", P.wood, 7, 0.12); m.box(0, 9.1, 0, 2.6, 0.14, 0.14, P.wood); for (const k of [-1.15, 0.5, 1.15]) m.cyl(k, 9.33, 0, 0.05, 0.2, "y", P.white, 6); m.cyl(0.3, 7.8, 0, 0.24, 0.8, "y", P.chrome, 8); }
  if (kind === "mower") { m.box(0, 0.12, 0, 0.56, 0.2, 0.7, P.paint, 0.9); m.box(0, 0.32, 0, 0.3, 0.2, 0.32, P.black); for (const k of [-0.27, 0.27]) { m.quad([k, 0.3, 0.3], [k + 0.03, 0.3, 0.3], [k + 0.03, 1, 1.15], [k, 1, 1.15], P.trim); for (const z of [-0.28, 0.28]) m.cyl(k, 0.1, z, 0.1, 0.06, "x", P.black, 8); } m.box(0, 1, 1.15, 0.6, 0.04, 0.04, P.black); }
  if (kind === "grill") { m.cyl(0, 0.85, 0, 0.32, 0.9, "x", P.black, 12); m.box(0, 0, 0, 0.7, 0.8, 0.4, P.trim, 0.8); m.cyl(0.3, 1.3, 0, 0.07, 0.5, "y", P.black, 8); m.box(-0.75, 0.85, 0, 0.4, 0.05, 0.4, P.wood); }
  if (kind === "fence") { for (let i = 0; i < 12; i++) m.box(-1.1 + i * 0.2, 0.04, 0, 0.17, 1.78 + (i * 7 % 5) * 0.015, 0.035, P.paint); for (const y of [0.4, 1.4]) m.box(0, y, 0.05, 2.4, 0.09, 0.05, P.paint); m.box(-1.2, 0, 0.05, 0.1, 1.85, 0.1, P.paint); }
  if (kind === "lotlamp") { m.cyl(0, 0.4, 0, 0.32, 0.8, "y", P.white, 10); m.cyl(0, 4.8, 0, 0.09, 8, "y", P.trim, 8, 0.07); for (const k of [-1, 1]) { m.box(0, 8.75, k * 0.6, 0.07, 0.07, 1.2, P.trim); m.box(0, 8.68, k * 1.2, 0.34, 0.12, 0.6, P.trim); m.box(0, 8.65, k * 1.2, 0.26, 0.04, 0.46, P.head); } }
  if (kind === "ac") { m.box(0, 0, 0, 1, 0.08, 1, P.white); m.box(0, 0.08, 0, 0.78, 0.8, 0.78, P.paint); m.cyl(0, 0.89, 0, 0.31, 0.03, "y", P.black, 12); m.box(0, 0.9, 0, 0.62, 0.02, 0.04, P.chrome); m.box(0, 0.9, 0, 0.04, 0.02, 0.62, P.chrome); }
  if (kind === "tramp") { m.cyl(0, 0.82, 0, 2, 0.05, "y", P.black, 20); for (let i = 0; i < 20; i++) { const a = (i + 0.5) / 20 * TAU; const c = Math.cos(a), q = Math.sin(a), A = i / 20 * TAU, B = (i + 1) / 20 * TAU, f = (t, r) => [Math.cos(t) * r, 0.88, Math.sin(t) * r]; m.quad(f(A, 1.85), f(B, 1.85), f(B, 2.2), f(A, 2.2), P.paint, [c, -9, q]); if (i % 4 === 0) m.box(c * 2.1, 0, q * 2.1, 0.06, 0.85, 0.06, P.chrome); } }
  if (kind === "pool") { m.cyl(0, 0.6, 0, 2.7, 1.2, "y", P.white, 22); m.cyl(0, 1.21, 0, 2.5, 0.02, "y", P.paint, 22); }
  if (kind === "shed") { m.box(0, 0, 0, 2.6, 2, 3.2, P.paint); const g = (x, y, z) => [x, y, z]; for (const k of [-1, 1]) { m.quad(g(k * 1.5, 1.95, -1.8), g(k * 1.5, 1.95, 1.8), g(0, 2.8, 1.8), g(0, 2.8, -1.8), P.trim, [0, 0, 0]); m.tri(g(-1.3, 2, k * 1.6), g(1.3, 2, k * 1.6), g(0, 2.72, k * 1.6), P.paint); m.tri(g(1.3, 2, k * 1.6), g(-1.3, 2, k * 1.6), g(0, 2.72, k * 1.6), P.paint); } }
  if (kind === "trash") { m.box(0, 0.1, 0, 0.56, 0.95, 0.66, P.paint, 1.1); m.box(0, 1.05, 0.02, 0.64, 0.07, 0.78, P.trim); m.cyl(0, 0.12, 0.3, 0.12, 0.6, "x", P.black, 8); }
  if (kind === "boat") { const st = [[-2.7, 0.06, 0.95], [-1.9, 0.62, 0.8], [-0.6, 0.98, 0.62], [2.3, 0.95, 0.6]]; m.loft(st.map(([z, w, y]) => [[-w * 0.5, y, z], [-w, y + 0.52, z], [w, y + 0.52, z], [w * 0.5, y, z]]), P.paint); m.box(0, 1.02, 0.7, 1.55, 0.13, 3, P.white); m.box(0, 1.14, 0.2, 0.7, 0.5, 0.6, P.trim); for (const z of [-0.9, 1.7]) m.box(0, 1.14, z, 1.5, 0.2, 0.4, P.wood); m.box(0, 0.8, 2.6, 0.4, 0.95, 0.42, P.black); m.box(0, 0.4, -2, 0.1, 0.1, 3.4, P.chrome); for (const k of [-0.85, 0.85]) { m.box(k * 0.8, 0.42, 1, 0.09, 0.09, 2.8, P.chrome); m.cyl(k * 1.12, 0.3, 1.1, 0.3, 0.2, "x", P.rubber, 12); } }
  if (kind === "cart") { m.box(0, 0.5, 0, 0.5, 0.45, 0.8, P.chrome, 1.15); m.box(0, 0.62, 0, 0.42, 0.36, 0.7, P.trim, 1.15); m.box(0, 0.98, 0.5, 0.52, 0.05, 0.05, P.paint); for (const k of [-0.22, 0.22]) m.box(k, 0.08, 0, 0.04, 0.44, 0.7, P.chrome); }
  if (kind === "dog") { m.loft([[-0.42, 0.03, 0.05], [-0.36, 0.07, 0.09], [-0.24, 0.07, 0.1], [-0.18, 0.09, 0.12], [0.1, 0.09, 0.11], [0.26, 0.07, 0.09], [0.3, 0.02, 0.03]].map(([z, w, h], i) => Array.from({ length: 8 }, (_, k) => { const a = k / 8 * TAU; return [Math.cos(a) * w, (i < 3 ? 0.52 : 0.4) + Math.sin(a) * h, z]; })), P.paint); for (const x of [-0.06, 0.06]) { m.box(x, 0, -0.16, 0.05, 0.36, 0.05, P.paint); m.box(x, 0, 0.2, 0.05, 0.36, 0.05, P.paint); m.box(x, 0.56, -0.27, 0.05, 0.1, 0.03, P.trim); } m.box(0, 0.42, 0.38, 0.03, 0.03, 0.2, P.paint); }
  if (kind === "cone") { m.box(0, 0, 0, 0.42, 0.05, 0.42, P.black); m.cyl(0, 0.4, 0, 0.15, 0.7, "y", P.paint, 10, 0.03); m.cyl(0, 0.46, 0, 0.115, 0.12, "y", P.white, 10, 0.095); }
  if (kind === "barrel") { m.cyl(0, 0.05, 0, 0.36, 0.1, "y", P.black, 12); for (let i = 0; i < 4; i++) m.cyl(0, 0.24 + i * 0.24, 0, 0.29 - i * 0.012, 0.24, "y", i % 2 ? P.white : P.paint, 12, 0.28 - i * 0.012); }
  if (kind === "xfmr") { m.box(0, 0, 0, 1.9, 0.12, 1.7, P.white); m.box(0, 0.12, 0, 1.5, 1.2, 1.25, P.paint); m.box(0, 1.32, 0.04, 1.6, 0.07, 1.36, P.paint); m.box(0, 0.2, -0.64, 0.03, 1.05, 0.02, P.trim); }
  if (kind === "pallet") { for (let j = 0; j < 4; j++) { const y = j * 0.15; for (let i = 0; i < 6; i++) m.box(-0.5 + i * 0.2 + (j % 2) * 0.02, y + 0.1, 0, 0.14, 0.03, 1.2, P.wood); for (const z of [-0.5, 0, 0.5]) m.box(0, y, z, 1.2, 0.1, 0.09, P.wood); } }
  if (kind === "tires") { for (const [x, z, n] of [[0, 0, 4], [0.68, 0.1, 2], [0.25, 0.66, 3]]) for (let i = 0; i < n; i++) { m.cyl(x + (i % 2) * 0.05, 0.11 + i * 0.22, z, 0.32, 0.2, "y", P.rubber, 12, 0.32, P.black); } }
  if (kind === "table") { m.box(0, 0.7, 0, 0.8, 0.06, 1.8, P.wood); for (const k of [-0.75, 0.75]) m.box(k, 0.42, 0, 0.28, 0.05, 1.8, P.wood); for (const z of [-0.6, 0.6]) m.box(0, 0, z, 1.4, 0.4, 0.07, P.wood, 0.5); }
  if (kind === "umbrella") { m.cyl(0, 0.72, 0, 0.62, 0.05, "y", P.white, 14); m.cyl(0, 1.2, 0, 0.03, 2.4, "y", P.chrome, 6); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, b = (i + 1) / 8 * TAU; m.tri([0, 2.6, 0], [Math.cos(b) * 1.45, 2.12, Math.sin(b) * 1.45], [Math.cos(a) * 1.45, 2.12, Math.sin(a) * 1.45], i % 2 ? P.white : P.paint); } for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; m.box(Math.cos(a) * 1.05, 0.05, Math.sin(a) * 1.05, 0.42, 0.42, 0.42, P.trim); } }
  if (kind === "logs") { for (let i = 0; i < 6; i++) for (let j = 0; j < 4 - (i % 2); j++) m.cyl(-0.9 + i * 0.36, 0.14 + j * 0.24, (i * j % 3) * 0.04, 0.13, 0.7, "z", P.wood, 7, 0.13, P.yellow); }
  if (kind === "propane") { m.cyl(0, 0.75, 0, 0.42, 2.1, "z", P.white, 14); for (const z of [-0.6, 0.6]) m.box(0, 0, z, 0.6, 0.4, 0.14, P.trim); m.cyl(0, 1.22, 0, 0.14, 0.2, "y", P.trim, 8); }
  if (kind === "planter") { m.cyl(0, 0.24, 0, 0.5, 0.5, "y", P.white, 12, 0.6); m.cyl(0, 0.49, 0, 0.52, 0.03, "y", P.black, 12); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i * 0.05; m.blob(Math.cos(a) * r, 0.6, Math.sin(a) * r, 0.17, P.paint, 0, 0.8); } }
  if (kind === "roadsign") { m.box(0, 0, 0, 0.06, 2.5, 0.06, P.chrome); m.box(0, 1.9, -0.04, 0.62, 0.78, 0.02, P.white); m.box(0, 2.16, -0.055, 0.34, 0.26, 0.01, P.black); m.box(0, 2.5, -0.055, 0.44, 0.06, 0.01, P.black); }
  if (kind === "swing") { for (const x of [-1.6, 1.6]) for (const z of [-0.8, 0.8]) m.quad([x - 0.04, 0, z], [x + 0.04, 0, z], [x + 0.04, 2.2, 0], [x - 0.04, 2.2, 0], P.paint); m.box(0, 2.16, 0, 3.3, 0.09, 0.09, P.paint); for (const x of [-0.8, 0.8]) { m.box(x, 0.5, 0, 0.5, 0.04, 0.2, P.yellow); for (const k of [-0.22, 0.22]) m.box(x + k, 0.5, 0, 0.02, 1.7, 0.02, P.chrome); } }
  if (kind === "toys") { m.cyl(0, 0.13, 0, 0.75, 0.26, "y", P.paint, 16, 0.8); m.cyl(0, 0.27, 0, 0.68, 0.01, "y", P.glass, 16); m.box(1.2, 0.05, 0.3, 0.4, 0.3, 0.7, P.yellow, 0.8); m.cyl(1.2, 0.12, 0.05, 0.12, 0.5, "x", P.black, 8); m.blob(-0.9, 0.16, 0.8, 0.16, P.tail, 1, 1, 0); }
  if (kind === "roofac") { m.box(0, 0, 0, 2.5, 0.22, 1.9, P.trim); m.box(0, 0.22, 0, 2.3, 1.05, 1.7, P.paint); m.box(0, 1.27, 0, 2.36, 0.05, 1.76, P.white); for (const x of [-0.55, 0.55]) { m.cyl(x, 1.36, 0, 0.44, 0.1, "y", P.black, 14, 0.46); for (let i = 0; i < 3; i++) { const c = Math.cos(i * 1.05) * 0.4, q = Math.sin(i * 1.05) * 0.4; m.quad([x - c - q * 0.12, 1.42, -q + c * 0.12], [x + c - q * 0.12, 1.42, q + c * 0.12], [x + c + q * 0.12, 1.42, q - c * 0.12], [x - c + q * 0.12, 1.42, -q - c * 0.12], P.trim); } } m.box(1.5, 0.1, 0, 0.9, 0.5, 0.7, P.chrome); }
  if (kind === "roofvent") { m.cyl(0, 0.3, 0, 0.2, 0.6, "y", P.chrome, 10); m.cyl(0, 0.72, 0, 0.34, 0.26, "y", P.chrome, 12, 0.24); m.cyl(1.1, 0.25, 0.3, 0.06, 0.5, "y", P.white, 7); m.cyl(-0.8, 0.2, -0.7, 0.05, 0.4, "y", P.white, 7); }
  if (kind === "roofhatch") { m.box(0, 0, 0, 1.2, 0.35, 1.5, P.trim); m.box(0, 0.35, 0, 1.12, 0.05, 1.42, P.glass, 0.9); }
  if (kind === "satdish") { m.cyl(0, 0.3, 0, 0.04, 0.6, "y", P.chrome, 6); m.cyl(0.08, 0.72, 0.1, 0.12, 0.12, "z", P.trim, 12, 0.36, P.white); m.box(0.08, 0.6, -0.3, 0.05, 0.05, 0.5, P.trim); }
  if (kind === "stop") { m.box(0, 0, 0, 0.06, 2, 0.06, P.chrome); m.cyl(0, 2.3, 0, 0.4, 0.05, "z", P.paint, 8); m.cyl(0, 2.3, 0, 0.36, 0.06, "z", P.paint, 8); m.box(0, 2.24, -0.04, 0.5, 0.13, 0.02, P.white); m.box(0, 2.24, 0.04, 0.5, 0.13, 0.02, P.white); }
  if (kind === "crate") { m.box(0, 0, 0, 0.9, 0.7, 0.7, P.wood); m.box(0, 0.7, 0, 0.94, 0.05, 0.74, P.trim); m.box(0, 0.2, 0, 0.94, 0.08, 0.74, P.trim); }
  if (kind === "spool") { m.cyl(0, 0.5, 0, 0.32, 0.7, "x", P.yellow, 14); for (const k of [-0.36, 0.36]) m.cyl(k, 0.5, 0, 0.5, 0.06, "x", P.wood, 14); }
  if (kind === "tv") { m.box(0, 0.25, 0, 1.5, 0.86, 0.07, P.black); m.box(0, 0.29, -0.04, 1.42, 0.78, 0.01, P.glass); }
  if (kind === "gun") { m.box(0, 0.8, 0, 0.12, 0.16, 0.75, P.black); m.box(0, 0.6, 0.2, 0.1, 0.24, 0.16, P.black); }
  if (kind === "heart") { m.box(0, 0.6, 0, 0.8, 0.55, 0.3, P.white); m.box(0, 0.8, -0.16, 0.36, 0.12, 0.03, P.tail); m.box(0, 0.68, -0.16, 0.12, 0.36, 0.03, P.tail); }
  if (kind === "vest") { m.box(0, 0.5, 0, 0.6, 0.7, 0.26, P.paint, 0.85); }
  if (kind === "gator") {                          // about four feet of bad attitude
    const S = (z, w, y0, y1) => [[-w, y0, z], [-w, (y0 + y1) / 2, z], [-w * 0.5, y1, z], [w * 0.5, y1, z], [w, (y0 + y1) / 2, z], [w, y0, z]];
    m.loft([S(-0.8, 0.06, 0.05, 0.12), S(-0.62, 0.08, 0.04, 0.15), S(-0.45, 0.12, 0.04, 0.22), S(-0.3, 0.1, 0.05, 0.2), S(-0.1, 0.17, 0.03, 0.25), S(0.2, 0.16, 0.03, 0.25), S(0.45, 0.08, 0.04, 0.17), S(1.0, 0.015, 0.04, 0.08)], P.paint);
    for (const k of [-1, 1]) { for (const z of [-0.18, 0.22]) m.box(k * 0.2, 0, z, 0.18, 0.09, 0.09, P.paint); m.box(k * 0.06, 0.2, -0.45, 0.04, 0.05, 0.05, P.yellow); }
  }
  if (window.YARD_BUILD && YARD_BUILD[kind]) YARD_BUILD[kind](m);
  if (kind === "cash") { m.box(0, 0.25, 0, 0.5, 0.12, 0.28, P.paint); m.box(0, 0.25, 0, 0.12, 0.13, 0.29, P.white); }
  return m.geometry(0.7);
}
function heliGeometry() {
  const m = new Mesh3(), P = PART, R = (z, w, h, y) => Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU; return [Math.cos(a) * w, y + Math.sin(a) * h, z]; });
  m.loft([R(-2.2, 0.25, 0.25, 1.2), R(-1.7, 0.75, 0.7, 1.35), R(-0.7, 1, 0.95, 1.5)], P.glass);
  m.loft([R(-0.7, 1, 0.95, 1.5), R(0.7, 0.95, 0.95, 1.55), R(1.9, 0.4, 0.45, 1.8), R(5.4, 0.13, 0.15, 2.05)], P.black);
  m.box(0, 1.9, 5.3, 0.08, 1.2, 0.6, P.white); m.box(0, 2, 4.7, 1.6, 0.06, 0.4, P.white); m.cyl(0, 2.6, 0.1, 0.12, 0.6, "y", P.trim, 8);
  for (const k of [-1, 1]) { m.box(k * 0.95, 0.12, 0, 0.08, 0.08, 3.4, P.trim); for (const z of [-0.8, 0.8]) m.box(k * 0.8, 0.15, z, 0.07, 0.75, 0.07, P.trim); m.box(k * 0.99, 1.35, 0.1, 0.04, 0.3, 1.3, P.white); }
  m.box(-0.3, 0.55, -1.2, 0.2, 0.12, 0.2, P.sirenR); m.box(0.3, 0.55, -1.2, 0.2, 0.12, 0.2, P.sirenB);
  return m.geometry(0.6);
}
function rotorGeometry() { const m = new Mesh3(); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU, c = Math.cos(a), s = Math.sin(a); m.quad([0, 0, 0], [c * 5 - s * 0.15, 0, s * 5 + c * 0.15], [c * 5 + s * 0.15, 0, s * 5 - c * 0.15], [s * 0.1, 0, -c * 0.1], PART.trim, [0, -9, 0]); } return m.geometry(0.5); }
