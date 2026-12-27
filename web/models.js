// every 3d model in the game, built from code. vehicles face -z, people face -z, y is up, units are meters.
"use strict";

// what a vertex is made of. the vehicle shader turns these into paint, glass, chrome and lamps.
const PART = { paint: 0, glass: 1, rubber: 2, head: 3, tail: 4, sirenR: 5, sirenB: 6, chrome: 7, trim: 8, white: 9, wood: 10, yellow: 11, black: 12 };

class Mesh3 {
  constructor() { this.p = []; this.a = []; this.s = null; }                 // positions, one tag per vertex
  // the round things get their lids out of quads with two corners in the same spot. half of one of those is nothing, so it doesn't go in
  tri(a, b, c, t) { const at = (u, v) => u[0] === v[0] && u[1] === v[1] && u[2] === v[2]; if (at(a, b) || at(b, c) || at(a, c)) return this; this.p.push(...a, ...b, ...c); this.a.push(t, t, t); return this; }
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
  compact: { name: "nachos hatch", len: 3.9, wid: 1.74, ht: 1.42, top: 50, mu: 0.86, pw: 58, pull: 0.42, rwd: 0, acc: 10, grip: 9, turn: 1.08, mass: 1, hp: 90, w: 12 },
  sedan:   { name: "newish orleans", len: 4.8, wid: 1.86, ht: 1.42, top: 55, mu: 0.86, pw: 74, pull: 0.48, rwd: 0, acc: 11, grip: 8.5, turn: 1, mass: 1.2, hp: 100, w: 22 },
  sports:  { name: "colder gt", len: 4.5, wid: 1.92, ht: 1.16, top: 75, mu: 1.0, pw: 150, pull: 0.74, rwd: 1, acc: 19, grip: 10.5, turn: 1.12, mass: 1.1, hp: 90, w: 5 },
  muscle:  { name: "swindletop v8", len: 4.9, wid: 1.92, ht: 1.3, top: 69, mu: 0.88, pw: 138, pull: 0.74, rwd: 1, acc: 17, grip: 6.6, turn: 1, mass: 1.35, hp: 110, w: 6 },
  pickup:  { name: "big ticket 1500", len: 5.7, wid: 2.04, ht: 1.86, top: 48, mu: 0.78, pw: 80, pull: 0.5, rwd: 1, acc: 11, grip: 7.4, turn: 0.92, mass: 1.7, hp: 140, w: 28 },
  suv:     { name: "downleaux", len: 5.0, wid: 2.0, ht: 1.8, top: 51, mu: 0.8, pw: 76, pull: 0.5, rwd: 0, acc: 10.5, grip: 7.6, turn: 0.94, mass: 1.6, hp: 130, w: 18 },
  van:     { name: "gulp hauler", len: 5.4, wid: 2.04, ht: 2.2, top: 43, mu: 0.72, pw: 52, pull: 0.42, rwd: 1, acc: 8, grip: 7, turn: 0.88, mass: 1.8, hp: 130, w: 7 },
  truck:   { name: "box truck", len: 7.6, wid: 2.4, ht: 3.2, top: 33, mu: 0.62, pw: 30, pull: 0.36, rwd: 1, acc: 6.5, grip: 6.4, turn: 0.74, mass: 3.2, hp: 200, w: 6 },
  bus:     { name: "the cheese wagon", len: 10.4, wid: 2.44, ht: 3.0, top: 31, mu: 0.62, pw: 28, pull: 0.34, rwd: 1, acc: 6, grip: 6.6, turn: 0.66, mass: 4.2, hp: 260, w: 1.2, paint: 0xe8a010 },
  taxi:    { name: "boomont yellow", len: 4.8, wid: 1.86, ht: 1.42, top: 52, mu: 0.84, pw: 72, pull: 0.48, rwd: 0, acc: 12, grip: 8.6, turn: 1, mass: 1.2, hp: 100, w: 4 },
  cop:     { name: "boomont pd cruiser", len: 4.95, wid: 1.92, ht: 1.46, top: 64, mu: 0.95, pw: 112, pull: 0.62, rwd: 0, acc: 15.5, grip: 9.4, turn: 1.08, mass: 1.45, hp: 130, w: 0 },
  swat:    { name: "swat van", len: 6.2, wid: 2.3, ht: 2.7, top: 42, mu: 0.72, pw: 60, pull: 0.45, rwd: 1, acc: 12, grip: 7.6, turn: 0.86, mass: 3.2, hp: 260, w: 0 },
  lifted:  { name: "mudbug 4x4", len: 5.8, wid: 2.3, ht: 2.5, top: 44, mu: 0.72, pw: 82, pull: 0.52, rwd: 1, acc: 13, grip: 7.2, turn: 0.9, mass: 2.2, hp: 180, w: 0 },
};
// ryan's car. what it looks like is in ratrod.js
VEH.ratrod = { name: "the rat rod", len: 3.94, wid: 1.8, ht: 1.28, top: 77, mu: 0.97, pw: 205, pull: 0.86, rwd: 1, acc: 22, grip: 9, turn: 1.14, mass: 1.05, hp: 100, w: 0, paint: 0x3b3b39, fire: [2, 0.5, 0.35, 0.13] };
// his side by side, sxs.js. dirt: grass and mud don't slow it down or cost it any grip
VEH.sxs = { name: "the side by side", len: 2.95, wid: 1.52, ht: 1.95, top: 30, mu: 0.9, pw: 74, pull: 0.72, rwd: 0, acc: 14, grip: 9, turn: 1.15, mass: 0.8, hp: 110, w: 0, paint: 0xb4b8bb, dirt: 1 };
// what you hear tearing around at night, bikes.js and riders.js. bike: you sit on it and not in it, so no doors, no cab and no radio, and a hard enough hit throws you off.
// new ones go at the end. net.js sends what somebody's driving by its place in this list
VEH.dirtbike = { name: "skeeter 250", len: 2.2, wid: 0.8, ht: 1.25, top: 36, mu: 0.98, pw: 78, pull: 0.72, rwd: 0, acc: 24, grip: 9.5, turn: 1.25, mass: 0.28, hp: 100, w: 0, dirt: 1, bike: 1, two: 1 };
VEH.quad = { name: "mud dauber 450", len: 1.98, wid: 1.2, ht: 1.15, top: 29, mu: 0.95, pw: 70, pull: 0.72, rwd: 0, acc: 16, grip: 9.5, turn: 1.2, mass: 0.42, hp: 130, w: 0, dirt: 1, bike: 1 };
// somebody asked for a little blue hatchback. always blue. slow, and turns like a shopping cart with good wheels
VEH.tantrum = { name: "tantrum", len: 4.0, wid: 1.7, ht: 1.54, top: 51, mu: 0.88, pw: 60, pull: 0.44, rwd: 0, acc: 10.5, grip: 9.6, turn: 1.14, mass: 0.98, hp: 90, w: 5, paint: 0x1d5fb4 };
// a golf cart with a lift on it, cart.js. nobody drives one in traffic, there's just the one
VEH.cart = { name: "the golf cart", len: 2.9, wid: 1.48, ht: 2.4, top: 21, mu: 0.92, pw: 46, pull: 0.62, rwd: 1, acc: 11, grip: 9, turn: 1.3, mass: 0.6, hp: 90, w: 0, paint: 0x2f9a2c, dirt: 1 };
// the delivery van, danile.js. always that color
VEH.stepvan = { name: "delivery van", len: 6.3, wid: 2.12, ht: 2.86, top: 41, mu: 0.72, pw: 58, pull: 0.46, rwd: 1, acc: 9, grip: 7, turn: 0.84, mass: 2.2, hp: 150, w: 5, paint: 0x2b3038 };
// what else is out there in regular traffic. two: it's got two wheels, so it leans. cruise: as fast as anybody takes one on the street (m/s). paints: what color they come in.
// the big loud one and the fast one, both in bikes.js. `ODD` in npc.js is how many
VEH.possum = { name: "thunder possum 1800", len: 2.45, wid: 0.92, ht: 1.2, top: 54, mu: 0.94, pw: 122, pull: 0.68, rwd: 1, acc: 17, grip: 9.4, turn: 1.12, mass: 0.42, hp: 120, w: 0, bike: 1, two: 1, paints: [0x101113, 0x101113, 0x101113, 0x6e1016, 0x17305c, 0xc9c4b6, 0x8a4a12, 0x3c4045] };
VEH.badidea = { name: "bad idea 600", len: 2.08, wid: 0.76, ht: 1.15, top: 80, mu: 1.04, pw: 190, pull: 0.82, rwd: 1, acc: 26, grip: 10.5, turn: 1.25, mass: 0.28, hp: 90, w: 0, bike: 1, two: 1, paints: [0x1d4fb8, 0xc01a1c, 0x3aa526, 0x15161a, 0xe9e7e1, 0xe0650f, 0xe0c314] };
// a golf cart nobody jacked up, and a side by side like ryan's without his stripes, his winch or his triangle. cart.js and sxs.js make both. slow: they keep off the highway.
// these two don't go by w, because what street it is matters more. `ODD` in npc.js picks them
VEH.earlybird = { name: "the early bird special", len: 2.62, wid: 1.22, ht: 1.98, top: 15, mu: 0.88, pw: 26, pull: 0.44, rwd: 1, acc: 7, grip: 8.6, turn: 1.3, mass: 0.38, hp: 80, w: 0, cruise: 10.5, slow: 1, paints: [0xe9e4d2, 0xe9e4d2, 0x7a1418, 0x1d3a6e, 0x1f5a34, 0xa9adb0, 0x4fa3c4, 0xd9a41c] };
VEH.creek = { name: "creek jumper 800", len: 2.95, wid: 1.52, ht: 1.95, top: 30, mu: 0.9, pw: 74, pull: 0.72, rwd: 0, acc: 14, grip: 9, turn: 1.15, mass: 0.8, hp: 110, w: 0, dirt: 1, cruise: 17, slow: 1, paints: [0xb3161c, 0xc8541a, 0x5b6236, 0x2459a8, 0x9a8a62, 0x24262a, 0x6aa51e] };
// ryan's family car, after somebody left it alone in a garage with a credit card. the fastest thing in town by a long way, on purpose, and it shouldn't be hard to drive.
// geared: how far the gears are spread out. press: how hard the air pushes it down, so it holds the road better the faster you go. fire: where flames come out, [how far back, out to each side, how high, how big]
VEH.getter = { name: "the grocery getter", len: 4.72, wid: 2.04, ht: 1.6, top: 125, mu: 1.12, pw: 1500, pull: 2, rwd: 1, acc: 40, grip: 11, turn: 1.14, mass: 2.1, hp: 220, w: 0, paint: 0x0b0c0f, geared: 1.7, press: 1.2, fire: [2.36, 0.62, 0.3, 0.2] };
// his old coupe. close to stock, so it's quick, not silly
VEH.dreamsicle = { name: "the dreamsicle", len: 4.67, wid: 1.88, ht: 1.38, top: 84, mu: 1.06, pw: 300, pull: 0.95, rwd: 1, acc: 26, grip: 10.4, turn: 1.16, mass: 1.45, hp: 120, w: 0, paint: 0xd8560f, geared: 1.18, press: 0.4 };
// the excavators from the road work, digger.js. tracks: it turns in place and never slides. rig: there's no inside to it, so digger.js says where you sit and what you see from there
VEH.digger = { name: "the excavator", len: 3.9, wid: 2.5, ht: 2.83, top: 6, mu: 0.9, pw: 40, pull: 0.4, rwd: 0, acc: 4, grip: 9, turn: 1, mass: 6, hp: 400, w: 0, paint: 0xeaa414, dirt: 1, tracks: 1.05, rig: 1 };
VEH.minidigger = { name: "the mini excavator", len: 2.2, wid: 1.45, ht: 2.35, top: 5, mu: 0.9, pw: 22, pull: 0.45, rwd: 0, acc: 4, grip: 9, turn: 1, mass: 2, hp: 220, w: 0, paint: 0xeaa414, dirt: 1, tracks: 1.5, rig: 1 };
// his old suv. quick for its size, and you hear it before you see it
VEH.whale = { name: "the white whale", len: 4.86, wid: 2.0, ht: 1.76, top: 74, mu: 0.98, pw: 250, pull: 0.88, rwd: 0, acc: 22, grip: 9.2, turn: 1.05, mass: 2.3, hp: 170, w: 0, paint: 0xf1f1ee, geared: 1.05, press: 0.3, loud: 1.6 };
// sara's. it goes anywhere
VEH.heeler = { name: "the blue heeler", len: 4.4, wid: 2.0, ht: 1.92, top: 56, mu: 0.92, pw: 130, pull: 0.72, rwd: 0, acc: 16, grip: 9, turn: 1.14, mass: 1.9, hp: 180, w: 0, paint: 0x93b1c1, dirt: 1 };
// a slab: slow, loud and bangin. long old sedan, candy paint, wire wheels that stick way out. it cruises, it doesn't race.
// poke: how far the spokes stick out past the paint. they catch on things, slab.js. axles: where they are, front and back. sway: it drifts side to side in its lane
VEH.slab = { name: "the slab", len: 5.6, wid: 1.92, ht: 1.41, top: 54, mu: 0.86, pw: 92, pull: 0.5, rwd: 1, acc: 11, grip: 8, turn: 0.94, mass: 1.6, hp: 130, w: 0, cruise: 11.5, slow: 1, sway: 0.42, poke: 0.5, axles: [-1.78, 1.24], paints: [0xa8060e, 0xa8060e, 0xd86f06, 0x0b3fb4, 0x0a7a2c, 0x5414a0, 0x04828c, 0xb0084e, 0xd49a08] };
// a step through scooter with a grocery hook, and the thing in the back of everybody's uncle's shed: a lawnmower motor, a pipe frame and no good ideas. bikes.js
VEH.scooter = { name: "wet noodle 50", len: 1.78, wid: 0.7, ht: 1.12, top: 20, mu: 0.92, pw: 34, pull: 0.5, rwd: 1, acc: 10, grip: 9.2, turn: 1.3, mass: 0.2, hp: 70, w: 0, bike: 1, two: 1, cruise: 13, slow: 1, paints: [0x7fc4b4, 0xe9e0c8, 0xc8281e, 0xe8b423, 0x5f93c8, 0xe58aa0, 0x1b1c1e, 0xf0efe9] };
VEH.minibike = { name: "pull start 212", len: 1.3, wid: 0.66, ht: 0.95, top: 17, mu: 0.94, pw: 34, pull: 0.62, rwd: 0, acc: 13, grip: 9.2, turn: 1.35, mass: 0.17, hp: 70, w: 0, dirt: 1, bike: 1, two: 1, cruise: 11.5, slow: 1, paints: [0xc01a1c, 0x15161a, 0xe0650f, 0x1d4fb8, 0x3aa526, 0xe0c314] };
// the little round one with the motor in the back. rear: that's where it smokes from. always one of the old colors
VEH.junebug = { name: "june bug", len: 4.06, wid: 1.62, ht: 1.5, top: 42, mu: 0.86, pw: 46, pull: 0.44, rwd: 1, acc: 9, grip: 8.8, turn: 1.18, mass: 0.82, hp: 90, w: 5, rear: 1, paints: [0x7fb2c0, 0x7fb2c0, 0xb4231c, 0xe6dcc0, 0xe6dcc0, 0x3f6b4a, 0xd9a21e, 0xc9531a, 0x24508a, 0x17181a] };
const BIKE_PAINTS = [0xc8481a, 0xc8481a, 0x1d4fa8, 0x1d4fa8, 0xb3161c, 0x2f8a2a, 0xd8b414, 0xe4e2dc, 0x1a1b1e];
const PAINTS = [0xe8e6e0, 0xe8e6e0, 0xf0efea, 0xd9d5ca, 0x17181a, 0x17181a, 0x222427, 0x9a9fa3, 0x9a9fa3, 0x6d7278, 0xb9bcbe, 0x4b4f55, 0x7c1417, 0x203f74, 0xd9d5ca, 0xe8e6e0, 0x17181a, 0x6d7278, 0x9a9fa3, 0x203f74, 0x7c1417, 0xb3261e, 0x1f4a36, 0x3d2a1e, 0x155063, 0xc27a1a, 0x4b4f55, 0x8c7b5f];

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
  const m = new Mesh3(), cards = [], clumps = []; let sd = kind.length * 977 + kind.charCodeAt(kind.length - 1) * 31; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const card = (p, n, size, cell, nor, lit, dir = null, wide = 1) => { const u = unit(cross(dir ? dir : [r() - 0.5, 0.01, r() - 0.5], n)), v = unit(cross(n, u)); cards.push({ p, u: u.map(q => q * size * wide), v: v.map(q => q * size), cell, nor: unit(nor), lit }); };
  // leaves around one limb end. c is the middle of the whole crown, so the light rolls over the tree and not over every clump
  const clump = (l, c, R, n, size, cell, y0, y1) => { clumps.push([l, R]); for (let i = 0; i < n; i++) { const a = r() * TAU, up = Math.pow(r(), 0.7), q = Math.sqrt(1 - up * up), d = [Math.cos(a) * q, up, Math.sin(a) * q], k = R * (0.55 + 0.45 * r()), p = [l[0] + d[0] * k, l[1] + d[1] * k * 0.72, l[2] + d[2] * k], o = unit([p[0] - c[0], (p[1] - c[1]) * 1.2, p[2] - c[2]]);
    card(p, unit([d[0] * 0.7 + r() * 0.5 - 0.25, d[1] * 0.6 + 0.75, d[2] * 0.7 + r() * 0.5 - 0.25]), size * (0.75 + r() * 0.5), cell + (r() < 0.5 ? 1 : 0), [d[0] * 0.55 + o[0] * 0.6, d[1] * 0.5 + 0.35, d[2] * 0.55 + o[2] * 0.6], clamp((p[1] - y0) / (y1 - y0), 0, 1) * 0.7 + 0.3 * Math.min(1, k / R)); } };
  const limb = (a, b, w) => { m.quad([a[0] - w, a[1], a[2]], [a[0] + w, a[1], a[2]], [b[0] + w * 0.5, b[1], b[2]], [b[0] - w * 0.5, b[1], b[2]], 0); m.quad([a[0], a[1], a[2] - w], [a[0], a[1], a[2] + w], [b[0], b[1], b[2] + w * 0.5], [b[0], b[1], b[2] - w * 0.5], 0); };
  if (kind.startsWith("oak")) {
    const two = kind === "oak2", N = two ? 6 : 8, R = two ? 2.3 : 2.75; m.cyl(0, 2.6, 0, 0.32, 5.2, "y", 0, 7, 0.17); m.blob(0, 4.4, 0, 2.4, 1, 1, 0.5, 0.15); clump([0, 5.2, 0], [0, 3.6, 0], 2.1, 38, 1.15, 0, 3.4, 7.4);
    for (let i = 0; i < N; i++) { const a = i / N * TAU + r() * 0.5, q = R * (0.8 + r() * 0.42), l = [Math.cos(a) * q, 4.2 + r() * 1.0, Math.sin(a) * q]; limb([0, 2.4, 0], l, 0.13); clump(l, [0, 3.6, 0], 1.2 + r() * 0.5, 15, 1.0, 0, 3.4, 7.4); }
  } else if (kind === "pear") {                  // the round yard tree. short trunk, limbs going up, leaves nearly to the grass
    m.cyl(0, 1.2, 0, 0.17, 2.4, "y", 0, 7, 0.13); m.blob(0, 4.6, 0, 1.75, 1, 1, 1.35, 0.12);
    for (const [y, q, n, k] of [[2.6, 1.75, 7, 10], [3.8, 2.0, 8, 11], [5.1, 1.7, 7, 10], [6.3, 1.0, 5, 9], [7.1, 0.25, 2, 9]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + y + r() * 0.5, d = q * (0.85 + r() * 0.3), l = [Math.cos(a) * d, y + r() * 0.5 - 0.25, Math.sin(a) * d]; if (y < 6) limb([0, 1.5 + y * 0.12, 0], l, 0.06); clump(l, [0, 4.2, 0], 0.85, k, 0.72, 0, 1.6, 7.8); }
  } else if (kind === "pine") {                  // loblolly: a pole with everything up top, in rings of limbs with gaps between
    m.cyl(0, 4.95, 0, 0.22, 9.9, "y", 0, 6, 0.09); m.blob(0, 9.4, 0, 0.85, 1, 1, 1.6, 0.15);
    for (let k = 0; k < 5; k++) { const n = 7 - (k >> 1), y = 7.7 + k * 0.92, q = 2.25 - k * 0.38; for (let i = 0; i < n; i++) { const a = i / n * TAU + k * 0.9 + r() * 0.5, L = q * (0.8 + r() * 0.35), e = [Math.cos(a) * L, y + 0.2, Math.sin(a) * L]; limb([0, y - 0.35, 0], e, 0.05); for (const t of [0.52, 0.95]) card([e[0] * t, y + 0.12 + r() * 0.25, e[2] * t], unit([r() * 0.5 - 0.25, 1, r() * 0.5 - 0.25]), 0.82, 2, [Math.cos(a) * 0.6, 0.8, Math.sin(a) * 0.6], 0.35 + k * 0.15); } }
    for (let i = 0; i < 5; i++) card([r() * 0.5 - 0.25, 12 - i * 0.12, r() * 0.5 - 0.25], unit([r() - 0.5, 1, r() - 0.5]), 0.62, 2, [0, 1, 0], 1);
  } else if (kind === "palm") {
    m.cyl(0.1, 3, 0, 0.2, 6, "y", 0, 7, 0.14);
    // three rings of fronds: the new ones stand up, the old ones hang
    for (let i = 0; i < 24; i++) { const a = i * 2.4, el = [0.75, 0.2, -0.5][i % 3] + r() * 0.2 - 0.1, c = Math.cos(a), s = Math.sin(a), ce = Math.cos(el), se = Math.sin(el), L = 1.5; card([0.1 + c * ce * L, 6.05 + se * L, s * ce * L], [-c * se, ce, -s * se], L, 3, [c * 0.4, 0.9, s * 0.4], 0.62 + el * 0.4, [c * ce, se, s * ce], 0.5); }
  } else { m.blob(0, 0.32, 0, 0.55, 1, 1, 0.8, 0.2); clump([0, 0.3, 0], [0, 0.1, 0], 0.72, 13, 0.5, 0, 0, 1.1); }
  // the lump only needs its top, nobody ever sees under there
  { const P = [], A = [], o = m.p; for (let i = 0; i < o.length; i += 9) { const vx = o[i + 6] - o[i], vz = o[i + 8] - o[i + 2], ux = o[i + 3] - o[i], uz = o[i + 5] - o[i + 2]; if (m.a[i / 3] === 1 && uz * vx - ux * vz < 0) continue; P.push(...o.slice(i, i + 9)); A.push(...m.a.slice(i / 3, i / 3 + 3)); } m.p = P; m.a = A; }
  const g = m.geometry(-1, "leaf"), pos = [...g.attributes.position.array], nor = [...g.attributes.normal.array], lf = [...g.attributes.leaf.array], uv = new Array(lf.length * 2).fill(0);
  for (const c of cards) {
    const at = (x, y) => c.p.map((q, i) => q + c.u[i] * x + c.v[i] * y), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]], cu = c.cell % 2 * 0.5, cv = c.cell >> 1 ? 0 : 0.5, U3 = cross(c.u, c.v)[1] > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (const i of U3) { pos.push(...at(...q[i])); nor.push(...c.nor); lf.push(2 + clamp(c.lit, 0, 0.99)); uv.push(cu + (q[i][0] + 1) * 0.25, cv + (q[i][1] + 1) * 0.25); }
  }
  const f = new THREE.BufferGeometry(); for (const [n, a, k] of [["position", pos, 3], ["normal", nor, 3], ["leaf", lf, 1], ["uv", uv, 2]]) f.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); f.clumps = clumps; return f;      // plants.js hangs the street level tree on the same limbs
}
// block letters out of flat strips, for the signs that say something. z is which side of the plate they're on, and they read right from that side
const STROKES = (() => { const T = [0, 1, 1, 1], M = [0, 0.5, 1, 0.5], B = [0, 0, 1, 0], L = [0, 0, 0, 1], R = [1, 0, 1, 1], ul = [0, 0.5, 0, 1], ur = [1, 0.5, 1, 1], lr = [1, 0, 1, 0.5]; return { S: [T, M, B, ul, lr], T: [T, [0.5, 0, 0.5, 1]], O: [T, B, L, R], P: [T, M, L, ur], E: [T, M, B, L], D: [[0, 1, 0.8, 1], [0, 0, 0.8, 0], L, [1, 0.15, 1, 0.85], [0.8, 1, 1, 0.85], [0.8, 0, 1, 0.15]], L: [L, B], I: [[0.5, 0, 0.5, 1]], M: [L, R, [0, 1, 0.5, 0.35], [1, 1, 0.5, 0.35]], 3: [T, M, B, R], 4: [ul, M, R], 9: [T, M, B, ul, R], 5: [T, M, B, ul, lr],
  A: [T, M, L, R], C: [T, B, L], F: [T, M, L], G: [T, B, L, lr, [0.55, 0.5, 1, 0.5]], H: [L, R, M], K: [L, [0, 0.45, 1, 1], [0.3, 0.62, 1, 0]], N: [L, R, [0, 1, 1, 0]], R: [T, M, L, ur, [0.45, 0.5, 1, 0]], U: [L, R, B], W: [[0, 1, 0.25, 0], [0.25, 0, 0.5, 0.6], [0.5, 0.6, 0.75, 0], [0.75, 0, 1, 1]], X: [[0, 0, 1, 1], [0, 1, 1, 0]], Y: [[0, 1, 0.5, 0.5], [1, 1, 0.5, 0.5], [0.5, 0.5, 0.5, 0]], 0: [T, B, L, R], 2: [T, ur, M, [0, 0, 0, 0.5], B], "'": [[0.5, 1, 0.5, 0.72]], " ": [] }; })();
function letters(m, str, cx, y, z, h, t) {
  const w = h * 0.5, e = h * 0.085, step = w + h * 0.27, k = Math.sign(z), x0 = -(str.length - 1) * step / 2 - w / 2;
  [...str].forEach((ch, i) => { for (const [ax, ay, bx, by] of STROKES[ch]) { const p = [x0 + i * step + ax * w, y + ay * h], q = [x0 + i * step + bx * w, y + by * h], L = Math.hypot(q[0] - p[0], q[1] - p[1]), u = (q[0] - p[0]) / L * e, v = (q[1] - p[1]) / L * e, V = (r, a, b) => [cx + k * (r[0] + u * a - v * b), r[1] + v * a + u * b, z]; m.quad(V(p, -1, -1), V(q, 1, -1), V(q, 1, 1), V(p, -1, 1), t, [cx, y, 0]); } });
}
function propGeometry(kind) {
  const m = new Mesh3(), P = PART;
  if (kind === "finelamp") {                        // the good ones, only on mlk
    m.cyl(0, 0.3, 0, 0.26, 0.6, "y", P.paint, 10, 0.2); m.cyl(0, 0.66, 0, 0.17, 0.12, "y", P.paint, 10); m.cyl(0, 2.3, 0, 0.075, 3.3, "y", P.paint, 10, 0.06); m.cyl(0, 3.9, 0, 0.12, 0.14, "y", P.paint, 10); m.box(0, 4.0, 0, 1.25, 0.07, 0.07, P.paint); m.cyl(0, 4.3, 0, 0.05, 0.7, "y", P.paint, 8);
    for (const [x, y] of [[-0.58, 4.28], [0.58, 4.28], [0, 4.85]]) { m.cyl(x, y - 0.22, 0, 0.11, 0.1, "y", P.paint, 10); m.cyl(x, y - 0.09, 0, 0.13, 0.16, "y", P.head, 12, 0.22); m.cyl(x, y + 0.07, 0, 0.22, 0.16, "y", P.head, 12, 0.21); m.cyl(x, y + 0.2, 0, 0.21, 0.1, "y", P.head, 12, 0.1); m.cyl(x, y + 0.28, 0, 0.1, 0.08, "y", P.paint, 8, 0.02); }
  }
  if (kind === "wallpack") { m.box(0, -0.02, 0.06, 0.34, 0.22, 0.1, P.trim); m.box(0, 0.12, -0.05, 0.34, 0.06, 0.2, P.trim); m.box(0, -0.02, -0.04, 0.28, 0.14, 0.12, P.head); }      // the light over the back door
  if (kind === "lamp") { m.cyl(0, 4, 0, 0.1, 8, "y", P.trim, 8, 0.06); m.box(0, 7.9, -1.1, 0.09, 0.09, 2.2, P.trim); m.box(0, 7.8, -2.2, 0.28, 0.12, 0.7, P.trim); m.box(0, 7.77, -2.2, 0.22, 0.04, 0.56, P.head); }
  if (kind === "signal") { m.cyl(0, 3, 0, 0.12, 6, "y", P.trim, 8, 0.09); m.box(0, 5.8, -2.8, 0.11, 0.11, 5.6, P.trim); for (const z of [-4.3, -2.2]) { m.box(0, 5.5, z, 0.2, 0.42, 1.25, P.black); m.box(0.12, 5.44, z, 0.03, 0.54, 1.4, P.black); } }      // they lie on their side down here
  if (kind === "hydrant") { m.cyl(0, 0.35, 0, 0.14, 0.7, "y", P.paint, 10, 0.12); m.cyl(0, 0.76, 0, 0.13, 0.14, "y", P.paint, 10, 0.03); m.cyl(0, 0.5, 0, 0.07, 0.44, "x", P.paint, 8); }
  if (kind === "bin") { m.cyl(0, 0.5, 0, 0.27, 1, "y", P.paint, 10, 0.32); m.cyl(0, 1.03, 0, 0.34, 0.08, "y", P.trim, 10, 0.25); }
  if (kind === "dumpster") { m.box(0, 0.12, 0, 2, 1.2, 1.3, P.paint, 1.04); m.box(0, 1.32, 0, 2.1, 0.08, 1.4, P.black); }
  if (kind === "bench") { m.box(0, 0.42, 0, 1.7, 0.07, 0.45, P.wood); m.box(0, 0.6, 0.23, 1.7, 0.36, 0.06, P.wood); for (const k of [-0.7, 0.7]) m.box(k, 0, 0, 0.07, 0.42, 0.42, P.trim); }
  if (kind === "mailbox") { m.box(0, 0, 0, 0.09, 1, 0.09, P.wood); const arch = z => [[-0.105, 1], [0.105, 1], [0.105, 1.13], [0.09, 1.19], [0.05, 1.235], [0, 1.25], [-0.05, 1.235], [-0.09, 1.19], [-0.105, 1.13]].map(([x, y]) => [x, y, z]); m.loft([arch(-0.24), arch(0.24)], P.paint); m.box(0, 1.03, -0.243, 0.17, 0.15, 0.012, P.trim); m.box(0, 1.15, -0.255, 0.04, 0.02, 0.02, P.chrome); m.box(0.115, 1.06, 0.06, 0.012, 0.16, 0.025, P.tail); m.box(0.115, 1.17, 0.03, 0.012, 0.05, 0.085, P.tail); }
  if (kind === "powerpole") { m.cyl(0, 5, 0, 0.17, 10, "y", P.wood, 7, 0.12); m.box(0, 9.1, 0, 2.6, 0.14, 0.14, P.wood); for (const k of [-1.15, 0.5, 1.15]) m.cyl(k, 9.33, 0, 0.05, 0.2, "y", P.white, 6); m.cyl(0.3, 7.8, 0, 0.24, 0.8, "y", P.chrome, 8); }
  if (kind === "mower") { m.box(0, 0.12, 0, 0.56, 0.2, 0.7, P.paint, 0.9); m.box(0, 0.32, 0, 0.3, 0.2, 0.32, P.black); for (const k of [-0.27, 0.27]) { m.loft([[0.3, 0.3], [1.02, 1.15]].map(([y, z]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [k + u * 0.014, y + v * 0.014, z - v * 0.014])), P.trim); for (const z of [-0.28, 0.28]) m.cyl(k, 0.1, z, 0.1, 0.06, "x", P.black, 8); } m.box(0, 1, 1.15, 0.6, 0.04, 0.04, P.black); }
  if (kind === "grill") { m.cyl(0, 0.85, 0, 0.32, 0.9, "x", P.black, 12); m.box(0, 0, 0, 0.7, 0.8, 0.4, P.trim, 0.8); m.cyl(0.3, 1.3, 0, 0.07, 0.5, "y", P.black, 8); m.box(-0.75, 0.85, 0, 0.4, 0.05, 0.4, P.wood); }
  if (kind === "fence") { for (let i = 0; i < 12; i++) m.box(-1.1 + i * 0.2, 0.04, 0, 0.17, 1.78 + (i * 7 % 5) * 0.015, 0.035, P.paint); for (const y of [0.4, 1.4]) m.box(0, y, 0.05, 2.4, 0.09, 0.05, P.paint); m.box(-1.2, 0, 0.05, 0.1, 1.85, 0.1, P.paint); }
  if (kind === "lotlamp") { m.cyl(0, 0.4, 0, 0.32, 0.8, "y", P.white, 10); m.cyl(0, 4.8, 0, 0.09, 8, "y", P.trim, 8, 0.07); for (const k of [-1, 1]) { m.box(0, 8.75, k * 0.6, 0.07, 0.07, 1.2, P.trim); m.box(0, 8.68, k * 1.2, 0.34, 0.12, 0.6, P.trim); m.box(0, 8.65, k * 1.2, 0.26, 0.04, 0.46, P.head); } }
  if (kind === "ac") { m.box(0, 0, 0, 1, 0.08, 1, P.white); m.box(0, 0.08, 0, 0.78, 0.8, 0.78, P.paint); m.cyl(0, 0.89, 0, 0.31, 0.03, "y", P.black, 12); m.box(0, 0.9, 0, 0.62, 0.02, 0.04, P.chrome); m.box(0, 0.9, 0, 0.04, 0.02, 0.62, P.chrome); }
  if (kind === "tramp") { m.cyl(0, 0.82, 0, 2, 0.05, "y", P.black, 20); for (let i = 0; i < 20; i++) { const a = (i + 0.5) / 20 * TAU; const c = Math.cos(a), q = Math.sin(a), A = i / 20 * TAU, B = (i + 1) / 20 * TAU, f = (t, r) => [Math.cos(t) * r, 0.88, Math.sin(t) * r]; m.quad(f(A, 1.85), f(B, 1.85), f(B, 2.2), f(A, 2.2), P.paint, [c, -9, q]); if (i % 4 === 0) m.box(c * 2.1, 0, q * 2.1, 0.06, 0.85, 0.06, P.chrome); } }
  if (kind === "pool") { m.cyl(0, 0.6, 0, 2.7, 1.2, "y", P.white, 22); m.cyl(0, 1.21, 0, 2.5, 0.02, "y", P.paint, 22); }
  if (kind === "shed") { m.box(0, 0, 0, 2.6, 2, 3.2, P.paint); const g = (x, y, z) => [x, y, z]; for (const k of [-1, 1]) { m.quad(g(k * 1.5, 1.95, -1.8), g(k * 1.5, 1.95, 1.8), g(0, 2.8, 1.8), g(0, 2.8, -1.8), P.trim, [0, 0, 0]); m.tri(g(-1.3, 2, k * 1.6), g(1.3, 2, k * 1.6), g(0, 2.72, k * 1.6), P.paint); m.tri(g(1.3, 2, k * 1.6), g(-1.3, 2, k * 1.6), g(0, 2.72, k * 1.6), P.paint); } }
  if (kind === "trash") { m.box(0, 0.08, 0, 0.5, 0.9, 0.56, P.paint, 1.22); m.box(0, 0.93, 0, 0.66, 0.05, 0.74, P.paint); m.quad([-0.33, 1.0, -0.4], [0.33, 1.0, -0.4], [0.33, 1.1, 0.36], [-0.33, 1.1, 0.36], P.trim, [0, 0, 0]); m.quad([-0.33, 0.97, -0.4], [0.33, 0.97, -0.4], [0.33, 1.0, -0.4], [-0.33, 1.0, -0.4], P.trim, [0, 1, 9]); m.cyl(0, 1.02, 0.42, 0.025, 0.56, "x", P.trim, 6); for (const k of [-0.3, 0.3]) m.cyl(k, 0.13, 0.3, 0.13, 0.07, "x", P.black, 10); }
  if (kind === "oldtire") { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, b = (i + 1) / 16 * TAU, f = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r], c = [Math.cos((a + b) / 2), Math.sin((a + b) / 2)]; m.quad(f(a, 0.36, 0.03), f(b, 0.36, 0.03), f(b, 0.36, 0.19), f(a, 0.36, 0.19), P.rubber, [0, 0.1, 0]); m.quad(f(a, 0.36, 0.19), f(b, 0.36, 0.19), f(b, 0.2, 0.21), f(a, 0.2, 0.21), P.rubber, [c[0] * 0.28, -9, c[1] * 0.28]); m.quad(f(a, 0.2, 0.21), f(b, 0.2, 0.21), f(b, 0.22, 0.03), f(a, 0.22, 0.03), P.black, [c[0] * 9, 0.1, c[1] * 9]); } }
  if (kind === "boat") { const st = [[-2.7, 0.06, 0.95], [-1.9, 0.62, 0.8], [-0.6, 0.98, 0.62], [2.3, 0.95, 0.6]]; m.loft(st.map(([z, w, y]) => [[-w * 0.5, y, z], [-w, y + 0.52, z], [w, y + 0.52, z], [w * 0.5, y, z]]), P.paint); m.box(0, 1.02, 0.7, 1.55, 0.13, 3, P.white); m.box(0, 1.14, 0.2, 0.7, 0.5, 0.6, P.trim); for (const z of [-0.9, 1.7]) m.box(0, 1.14, z, 1.5, 0.2, 0.4, P.wood); m.box(0, 0.8, 2.6, 0.4, 0.95, 0.42, P.black); m.box(0, 0.4, -2, 0.1, 0.1, 3.4, P.chrome); for (const k of [-0.85, 0.85]) { m.box(k * 0.8, 0.42, 1, 0.09, 0.09, 2.8, P.chrome); m.cyl(k * 1.12, 0.3, 1.1, 0.3, 0.2, "x", P.rubber, 12); } }
  // a wire basket you can see through, not a box
  if (kind === "cart") { for (const y of [0.55, 0.72, 0.92]) { for (const k of [-1, 1]) { m.box(k * 0.25, y, 0, 0.02, 0.025, 0.8, P.chrome); m.box(0, y, k * 0.4, 0.5, 0.025, 0.02, P.chrome); } } for (const z of [-0.4, -0.2, 0, 0.2, 0.4]) for (const k of [-1, 1]) m.box(k * 0.25, 0.55, z, 0.018, 0.39, 0.018, P.chrome); for (const x of [-0.12, 0, 0.12]) m.box(x, 0.55, 0, 0.02, 0.02, 0.8, P.chrome); m.box(0, 0.98, 0.5, 0.52, 0.05, 0.05, P.paint); for (const k of [-0.22, 0.22]) { m.box(k, 0.14, 0, 0.03, 0.03, 0.75, P.chrome); m.box(k, 0.14, 0.38, 0.03, 0.85, 0.03, P.chrome); for (const z of [-0.34, 0.34]) m.box(k, 0.02, z, 0.04, 0.12, 0.12, P.black); } }
  if (kind === "dog") { m.loft([[-0.42, 0.03, 0.05], [-0.36, 0.07, 0.09], [-0.24, 0.07, 0.1], [-0.18, 0.09, 0.12], [0.1, 0.09, 0.11], [0.26, 0.07, 0.09], [0.3, 0.02, 0.03]].map(([z, w, h], i) => Array.from({ length: 8 }, (_, k) => { const a = k / 8 * TAU; return [Math.cos(a) * w, (i < 3 ? 0.52 : 0.4) + Math.sin(a) * h, z]; })), P.paint); for (const x of [-0.06, 0.06]) { m.box(x, 0, -0.16, 0.05, 0.36, 0.05, P.paint); m.box(x, 0, 0.2, 0.05, 0.36, 0.05, P.paint); m.box(x, 0.56, -0.27, 0.05, 0.1, 0.03, P.trim); } m.box(0, 0.42, 0.38, 0.03, 0.03, 0.2, P.paint); }
  if (kind === "cone") { m.box(0, 0, 0, 0.42, 0.05, 0.42, P.black); m.cyl(0, 0.4, 0, 0.15, 0.7, "y", P.paint, 10, 0.03); m.cyl(0, 0.46, 0, 0.115, 0.12, "y", P.white, 10, 0.095); }
  if (kind === "stick") {                          // the yellow posts down the middle of the road. five sided and no bottoms, there can be a couple hundred in view
    const ring = (y0, y1, t) => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, b = (i + 1) / 5 * TAU, r = 0.075, c = Math.cos(a) * r, d = Math.sin(a) * r, e = Math.cos(b) * r, f = Math.sin(b) * r; m.quad([c, y0, d], [e, y0, f], [e, y1, f], [c, y1, d], t, [0, (y0 + y1) / 2, 0]); if (y1 > 1) m.tri([0, y1, 0], [e, y1, f], [c, y1, d], t); } };
    m.box(0, 0, 0, 0.24, 0.05, 0.24, P.black); ring(0.05, 0.62, P.paint); ring(0.62, 0.72, P.white); ring(0.72, 0.8, P.paint); ring(0.8, 0.9, P.white); ring(0.9, 1.06, P.paint);
  }
  if (kind === "barrel") { m.cyl(0, 0.05, 0, 0.36, 0.1, "y", P.black, 12); for (let i = 0; i < 4; i++) m.cyl(0, 0.24 + i * 0.24, 0, 0.29 - i * 0.012, 0.24, "y", i % 2 ? P.white : P.paint, 12, 0.28 - i * 0.012); }
  // a 55 gallon drum, left in the ground since the 80s. rust, a warning nobody read, and something green coming out the top
  if (kind === "drum") { const RUST = 100 + 13 * 1024 + 8 * 32 + 5, OOZE = 40000 + 6 * 1024 + 20 * 32 + 5; m.cyl(0, 0.44, 0, 0.29, 0.88, "y", P.paint, 14); m.cyl(0, 0.05, 0, 0.297, 0.1, "y", RUST, 14); for (const y of [0.3, 0.58, 0.87]) m.cyl(0, y, 0, 0.308, 0.035, "y", y > 0.8 ? P.trim : P.paint, 14); m.cyl(0, 0.885, 0, 0.26, 0.012, "y", OOZE, 12); for (const [a, h] of [[0.5, 0.34], [0.8, 0.16], [2.9, 0.25], [4.6, 0.4]]) m.cyl(Math.cos(a) * 0.292, 0.88 - h / 2, Math.sin(a) * 0.292, 0.026, h, "y", OOZE, 6); for (const k of [-1, 1]) { m.box(0, 0.33, k * 0.285, 0.26, 0.22, 0.02, P.black); m.tri([0, 0.53, k * 0.299], [k * 0.1, 0.36, k * 0.299], [-k * 0.1, 0.36, k * 0.299], P.yellow); } }
  if (kind === "xfmr") { m.box(0, 0, 0, 1.9, 0.12, 1.7, P.white); m.box(0, 0.12, 0, 1.5, 1.2, 1.25, P.paint); m.box(0, 1.32, 0.04, 1.6, 0.07, 1.36, P.paint); m.box(0, 0.2, -0.64, 0.03, 1.05, 0.02, P.trim); }
  if (kind === "pallet") { for (let j = 0; j < 4; j++) { const y = j * 0.15; for (let i = 0; i < 6; i++) m.box(-0.5 + i * 0.2 + (j % 2) * 0.02, y + 0.1, 0, 0.14, 0.03, 1.2, P.wood); for (const z of [-0.5, 0, 0.5]) m.box(0, y, z, 1.2, 0.1, 0.09, P.wood); } }
  if (kind === "tires") { for (const [x, z, n] of [[0, 0, 4], [0.68, 0.1, 2], [0.25, 0.66, 3]]) for (let i = 0; i < n; i++) { m.cyl(x + (i % 2) * 0.05, 0.11 + i * 0.22, z, 0.32, 0.2, "y", P.rubber, 12, 0.32, P.black); } }
  if (kind === "table") { m.box(0, 0.7, 0, 0.8, 0.06, 1.8, P.wood); for (const k of [-0.75, 0.75]) m.box(k, 0.42, 0, 0.28, 0.05, 1.8, P.wood); for (const z of [-0.6, 0.6]) m.box(0, 0, z, 1.4, 0.4, 0.07, P.wood, 0.5); }
  if (kind === "umbrella") { m.cyl(0, 0.72, 0, 0.62, 0.05, "y", P.white, 14); m.cyl(0, 1.2, 0, 0.03, 2.4, "y", P.chrome, 6); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, b = (i + 1) / 8 * TAU; m.tri([0, 2.6, 0], [Math.cos(b) * 1.45, 2.12, Math.sin(b) * 1.45], [Math.cos(a) * 1.45, 2.12, Math.sin(a) * 1.45], i % 2 ? P.white : P.paint); } for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4, x = Math.cos(a) * 1.05, z = Math.sin(a) * 1.05; m.cyl(x, 0.45, z, 0.21, 0.05, "y", P.white, 10); m.cyl(x, 0.23, z, 0.03, 0.42, "y", P.chrome, 6); m.cyl(x, 0.03, z, 0.16, 0.04, "y", P.trim, 10); } }
  if (kind === "logs") { for (let i = 0; i < 6; i++) for (let j = 0; j < 4 - (i % 2); j++) m.cyl(-0.9 + i * 0.36, 0.14 + j * 0.24, (i * j % 3) * 0.04, 0.13, 0.7, "z", P.wood, 7, 0.13, P.yellow); }
  if (kind === "propane") { m.cyl(0, 0.75, 0, 0.42, 2.1, "z", P.white, 14); for (const z of [-0.6, 0.6]) m.box(0, 0, z, 0.6, 0.4, 0.14, P.trim); m.cyl(0, 1.22, 0, 0.14, 0.2, "y", P.trim, 8); }
  if (kind === "planter") { m.cyl(0, 0.24, 0, 0.5, 0.5, "y", P.white, 12, 0.6); m.cyl(0, 0.49, 0, 0.52, 0.03, "y", P.black, 12); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i * 0.05; m.blob(Math.cos(a) * r, 0.6, Math.sin(a) * r, 0.17, P.paint, 0, 0.8); } }
  if (kind === "roadsign") { m.box(0, 0, 0, 0.06, 2.8, 0.06, P.chrome); m.box(0, 1.85, -0.034, 0.72, 0.92, 0.01, P.chrome); m.box(0, 1.85, -0.04, 0.72, 0.92, 0.01, P.black); m.box(0, 1.87, -0.045, 0.68, 0.88, 0.02, P.white); letters(m, "SPEED", 0, 2.57, -0.057, 0.115, P.black); letters(m, "LIMIT", 0, 2.41, -0.057, 0.115, P.black); letters(m, "35", 0, 1.94, -0.057, 0.38, P.black); }
  if (kind === "swing") { for (const x of [-1.6, 1.6]) for (const z of [-0.8, 0.8]) m.quad([x - 0.04, 0, z], [x + 0.04, 0, z], [x + 0.04, 2.2, 0], [x - 0.04, 2.2, 0], P.paint); m.box(0, 2.16, 0, 3.3, 0.09, 0.09, P.paint); for (const x of [-0.8, 0.8]) { m.box(x, 0.5, 0, 0.5, 0.04, 0.2, P.yellow); for (const k of [-0.22, 0.22]) m.box(x + k, 0.5, 0, 0.02, 1.7, 0.02, P.chrome); } }
  if (kind === "toys") { m.cyl(0, 0.13, 0, 0.75, 0.26, "y", P.paint, 16, 0.8); m.cyl(0, 0.27, 0, 0.68, 0.01, "y", P.glass, 16); m.box(1.2, 0.05, 0.3, 0.4, 0.3, 0.7, P.yellow, 0.8); m.cyl(1.2, 0.12, 0.05, 0.12, 0.5, "x", P.black, 8); m.blob(-0.9, 0.16, 0.8, 0.16, P.tail, 1, 1, 0); }
  if (kind === "roofac") { m.box(0, 0, 0, 2.5, 0.22, 1.9, P.trim); m.box(0, 0.22, 0, 2.3, 1.05, 1.7, P.paint); m.box(0, 1.27, 0, 2.36, 0.05, 1.76, P.white); for (const x of [-0.55, 0.55]) { m.cyl(x, 1.36, 0, 0.44, 0.1, "y", P.black, 14, 0.46); for (let i = 0; i < 3; i++) { const c = Math.cos(i * 1.05) * 0.4, q = Math.sin(i * 1.05) * 0.4; m.quad([x - c - q * 0.12, 1.42, -q + c * 0.12], [x + c - q * 0.12, 1.42, q + c * 0.12], [x + c + q * 0.12, 1.42, q - c * 0.12], [x - c + q * 0.12, 1.42, -q - c * 0.12], P.trim); } } m.box(1.5, 0.1, 0, 0.9, 0.5, 0.7, P.chrome); }
  if (kind === "roofvent") { m.cyl(0, 0.3, 0, 0.2, 0.6, "y", P.chrome, 10); m.cyl(0, 0.72, 0, 0.34, 0.26, "y", P.chrome, 12, 0.24); m.cyl(1.1, 0.25, 0.3, 0.06, 0.5, "y", P.white, 7); m.cyl(-0.8, 0.2, -0.7, 0.05, 0.4, "y", P.white, 7); }
  if (kind === "roofhatch") { m.box(0, 0, 0, 1.2, 0.35, 1.5, P.trim); m.box(0, 0.35, 0, 1.12, 0.05, 1.42, P.glass, 0.9); }
  if (kind === "satdish") { m.cyl(0, 0.3, 0, 0.04, 0.6, "y", P.chrome, 6); m.cyl(0.08, 0.72, 0.1, 0.12, 0.12, "z", P.trim, 12, 0.36, P.white); m.box(0.08, 0.6, -0.3, 0.05, 0.05, 0.5, P.trim); }
  if (kind === "stop") {
    m.box(0, 0, 0, 0.06, 2.75, 0.06, P.chrome); const at = (r, i, z) => { const a = (i + 0.5) / 8 * TAU; return [Math.cos(a) * r, 2.35 + Math.sin(a) * r, z]; };
    for (const [r, h, t] of [[0.46, 0.032, P.white], [0.425, 0.037, P.paint]]) for (let i = 0; i < 8; i++) { for (const z of [-h, h]) m.quad([0, 2.35, z], at(r, i, z), at(r, i + 1, z), at(r, i + 1, z), t, [0, 2.35, 0]); m.quad(at(r, i, -h), at(r, i + 1, -h), at(r, i + 1, h), at(r, i, h), t, [0, 2.35, 0]); }
    for (const z of [-0.042, 0.042]) letters(m, "STOP", 0, 2.225, z, 0.25, P.white);
  }
  if (kind === "crate") { m.box(0, 0, 0, 0.9, 0.7, 0.7, P.wood); m.box(0, 0.7, 0, 0.94, 0.05, 0.74, P.trim); m.box(0, 0.2, 0, 0.94, 0.08, 0.74, P.trim); }
  // a beehive. white boxes, a lid that's too big, and a slot for the front door
  if (kind === "hive") { m.box(0, 0, 0, 0.62, 0.3, 0.74, P.paint); m.box(0, 0.31, 0, 0.62, 0.3, 0.74, P.paint); m.box(0, 0.62, 0, 0.7, 0.07, 0.82, P.chrome); m.box(0, 0.02, -0.375, 0.34, 0.05, 0.02, P.black); for (const k of [-1, 1]) for (const y of [0.17, 0.48]) m.box(k * 0.315, y, 0, 0.02, 0.04, 0.2, P.black); }
  // a gallon of something. cap, handle, a label with one word on it
  if (kind === "jug") { const ring = (y, w, d) => [[-1, -0.6], [-0.6, -1], [0.6, -1], [1, -0.6], [1, 0.6], [0.6, 1], [-0.6, 1], [-1, 0.6]].map(([x, z]) => [x * w, y, z * d]); m.loft([ring(0, 0.135, 0.105), ring(0.02, 0.15, 0.12), ring(0.26, 0.15, 0.12), ring(0.32, 0.115, 0.095), ring(0.37, 0.05, 0.05), ring(0.4, 0.045, 0.045)], P.paint); m.cyl(0, 0.42, 0, 0.056, 0.05, "y", P.tail, 12); m.loft([ring(0.06, 0.153, 0.123), ring(0.21, 0.153, 0.123)], P.yellow); m.loft([[0.05, 0.375, 0.02], [0.13, 0.365, 0.022], [0.165, 0.32, 0.022], [0.155, 0.25, 0.022]].map(([x, y, r]) => [[x, y - r, -r], [x + r, y, -r], [x + r, y, r], [x, y - r, r]]), P.paint); }
  if (kind === "spool") { m.cyl(0, 0.5, 0, 0.32, 0.7, "x", P.yellow, 14); for (const k of [-0.36, 0.36]) m.cyl(k, 0.5, 0, 0.5, 0.06, "x", P.wood, 14); }
  if (kind === "tv") { m.box(0, 0.25, 0, 1.5, 0.86, 0.07, P.black); m.box(0, 0.29, -0.04, 1.42, 0.78, 0.01, P.glass); }
  // a pistol, blown up big enough to see from up high. same shapes as the real one in guns.js
  if (kind === "gun") { const at = (y, z, w, h, l, t) => m.box(0, 0.76 + y, z, w, h, l, t); at(0.09, -0.02, 0.105, 0.125, 0.76, P.alloy); at(0.03, -0.12, 0.09, 0.07, 0.54, P.black); m.cyl(0, 0.915, -0.41, 0.028, 0.04, "z", P.black, 8); for (let i = 0; i < 4; i++) at(0.11, 0.22 + i * 0.034, 0.109, 0.08, 0.014, P.black); at(0.215, -0.36, 0.016, 0.028, 0.03, P.black); at(0.215, 0.32, 0.06, 0.028, 0.026, P.black); m.loft([[0.42, 0.26, 0.45], [0.82, 0.14, 0.33]].map(([y, a, b]) => [[-0.05, y, a], [0.05, y, a], [0.05, y, b], [-0.05, y, b]]), P.black); at(-0.07, 0, 0.03, 0.016, 0.2, P.black); at(-0.07, -0.1, 0.03, 0.1, 0.016, P.black); at(-0.03, 0.05, 0.022, 0.07, 0.018, P.alloy); }
  if (kind === "heart") { m.box(0, 0.6, 0, 0.8, 0.55, 0.3, P.white); m.box(0, 0.8, -0.16, 0.36, 0.12, 0.03, P.tail); m.box(0, 0.68, -0.16, 0.12, 0.36, 0.03, P.tail); }
  if (kind === "vest") { const ring = (y, w, d) => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU, c = Math.cos(a), e = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.7 * w, y, Math.sign(e) * Math.abs(e) ** 0.7 * d]; }); m.loft([ring(0.5, 0.26, 0.14), ring(0.72, 0.27, 0.155), ring(0.92, 0.25, 0.15), ring(1.0, 0.2, 0.13)], P.paint); for (const k of [-0.14, 0.14]) m.loft([[0.96, -0.12], [1.16, -0.07], [1.19, 0], [1.16, 0.07], [0.96, 0.12]].map(([y, z]) => [[k - 0.045, y - 0.02, z], [k + 0.045, y - 0.02, z], [k + 0.045, y + 0.02, z * 1.1], [k - 0.045, y + 0.02, z * 1.1]]), P.paint); for (const e of [-1, 1]) { m.box(0, 0.74, e * 0.15, 0.3, 0.2, 0.03, P.trim); for (const x of [-0.13, 0, 0.13]) m.box(x, 0.55, e * 0.148, 0.1, 0.14, 0.05, P.trim); } }
  if (window.YARD_BUILD && YARD_BUILD[kind]) YARD_BUILD[kind](m);
  if (kind === "cash") { m.box(0, 0.25, 0, 0.5, 0.12, 0.28, P.paint); m.box(0, 0.25, 0, 0.12, 0.13, 0.29, P.white); }
  return m.geometry(0.7);
}
function heliGeometry() {      // nose is -z. w wide, h tall, y is the middle. rounder than an oval so there's room for doors
  const m = new Mesh3(), P = PART, N = 16, R = (z, w, h, y) => Array.from({ length: N }, (_, i) => { const a = (i + 0.5) / N * TAU, c = Math.cos(a), s = Math.sin(a), q = v => Math.sign(v) * Math.abs(v) ** 0.8; return [q(c) * w, y + q(s) * h, z]; });
  m.loft([R(-2.55, 0.12, 0.12, 0.98), R(-2.35, 0.45, 0.32, 1), R(-1.8, 0.78, 0.45, 1.02), R(-0.9, 0.92, 0.5, 1.06)], P.white);      // the chin
  m.loft([R(-2.38, 0.3, 0.2, 1.22), R(-2.05, 0.64, 0.5, 1.4), R(-1.5, 0.86, 0.78, 1.52), R(-0.8, 0.95, 0.92, 1.58)], P.glass);
  m.loft([R(-0.82, 0.965, 0.95, 1.57), R(0.6, 0.97, 0.95, 1.58), R(1.3, 0.8, 0.78, 1.68), R(1.95, 0.42, 0.44, 1.86), R(2.4, 0.24, 0.26, 1.96), R(5.6, 0.11, 0.12, 2.12)], P.black);
  m.loft([[-2.2, 1.42], [-1.6, 1.98], [-0.8, 2.5]].map(([z, y]) => [[-0.035, y, z], [0.035, y, z], [0.035, y + 0.06, z], [-0.035, y + 0.06, z]]), P.black);      // the post down the middle of the windshield
  m.loft([R(-0.75, 0.3, 0.12, 2.5), R(-0.3, 0.46, 0.26, 2.52), R(0.9, 0.44, 0.27, 2.5), R(1.7, 0.2, 0.16, 2.3)], P.white); m.cyl(0, 2.78, 0.1, 0.09, 0.3, "y", P.trim, 8); m.cyl(0, 2.92, 0.1, 0.2, 0.1, "y", P.trim, 10); for (const k of [-0.3, 0.3]) m.cyl(k, 2.42, 1.5, 0.1, 0.5, "z", P.chrome, 8);
  for (const k of [-1, 1]) {
    for (const [z, l] of [[-0.32, 0.8], [0.5, 0.62]]) { m.box(k * 0.965, 1.62, z, 0.03, 0.52, l, P.glass, 0.9); m.box(k * 0.975, 1.02, z, 0.03, 0.5, l, P.white); m.box(k * 0.995, 1.42, z + l * 0.32, 0.03, 0.04, 0.14, P.chrome); }
    m.loft([[-2.15, 0.42], [-1.95, 0.2], [-1.6, 0.12], [1.7, 0.12]].map(([z, y]) => [[k * 1.05 - 0.045, y - 0.045, z], [k * 1.05 + 0.045, y - 0.045, z], [k * 1.05 + 0.045, y + 0.045, z], [k * 1.05 - 0.045, y + 0.045, z]]), P.trim);
    for (const z of [-0.9, 0.75]) m.loft([[1.05, 0.12], [0.86, 0.55], [0.45, 0.78]].map(([x, y]) => [[k * x, y, z - 0.05], [k * x, y, z + 0.05], [k * (x - 0.04), y + 0.09, z + 0.05], [k * (x - 0.04), y + 0.09, z - 0.05]]), P.trim);
    m.loft([[0.05, 4.2, 4.65], [0.95, 4.35, 4.65]].map(([x, a, b]) => [[k * x, 2.03, a], [k * x, 2.03, b], [k * x, 2.08, b], [k * x, 2.08, a]]), P.white); m.box(k * 0.96, 1.86, 4.5, 0.03, 0.42, 0.36, P.black);
  }
  m.loft([[1.62, 5.35, 5.7], [2.1, 5.1, 5.75], [3.05, 5.75, 6.1]].map(([y, a, b]) => [[-0.04, y, a], [0.04, y, a], [0.03, y, b], [-0.03, y, b]]), P.white); m.cyl(0.14, 2.35, 5.65, 0.07, 0.2, "x", P.trim, 8); for (const a of [0.6, 2.17]) { const c = Math.cos(a) * 0.62, s = Math.sin(a) * 0.62; m.loft([-1, 1].map(k => [[0.23, 2.35 + s * k - c * 0.08, 5.65 + c * k + s * 0.08], [0.23, 2.35 + s * k + c * 0.08, 5.65 + c * k - s * 0.08], [0.25, 2.35 + s * k + c * 0.08, 5.65 + c * k - s * 0.08], [0.25, 2.35 + s * k - c * 0.08, 5.65 + c * k + s * 0.08]]), P.trim); }
  m.cyl(0, 0.42, -1.55, 0.17, 0.26, "y", P.chrome, 10);      // the spotlight
  m.box(-0.3, 0.46, -1.05, 0.2, 0.12, 0.2, P.sirenR); m.box(0.3, 0.46, -1.05, 0.2, 0.12, 0.2, P.sirenB);
  return m.geometry(0.6);
}
function rotorGeometry() { const m = new Mesh3(); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU, c = Math.cos(a), s = Math.sin(a); m.quad([0, 0, 0], [c * 5 - s * 0.15, 0, s * 5 + c * 0.15], [c * 5 + s * 0.15, 0, s * 5 - c * 0.15], [s * 0.1, 0, -c * 0.1], PART.trim, [0, -9, 0]); } return m.geometry(0.5); }
