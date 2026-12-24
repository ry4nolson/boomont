// what you see through the windows: seats, a dash, a wheel, and somebody driving. cars far off keep plain dark glass.
// the seats are part of the car's own mesh, and the glass gets pulled out into a see through one. the driver is one of the people from people.js, sat down.
// where everything goes comes from `CABIN` in cockpit.js, so it's the same car from the inside and the outside
"use strict";
const SEATS = (() => {
  const at = {}, posed = {};      // by kind of car: where the driver goes. by car and person: how they're bent
  const mix = (a, b, t) => a + (b - a) * t, IN = 7;      // IN marks these corners, so they go away when you're the one sitting in there
  const col = h => { const k = s => Math.round(Math.sqrt(Math.pow((h >> s & 255) / 255, 2.2)) * 31); return 100 + k(16) * 1024 + k(8) * 32 + k(0); };

  // ---------------------------------------------------------------- furniture
  function furnish(type, f) {
    const m = new CARS.Car(false), look = COCKPIT.CABIN[type].look, C = (k, d) => col(look[k] ? look[k][0] : d), seat = C("seat", 0x35363a), seat2 = C("seat2", 0x232427), top = C("top", 0x1d1e20), face = C("face", 0x2a2b2e), floor = C("floor", 0x141414), dark = col(0x161617), { E, hub, ax, up, wr, HW, fl, back } = f;
    const grid = (g, nu, nv, t, o) => { for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) m.q4(g(i / nu, j / nv), g((i + 1) / nu, j / nv), g((i + 1) / nu, (j + 1) / nv), g(i / nu, (j + 1) / nv), t, typeof o === "function" ? o(i / nu, j / nv) : o); };
    const pad = (x, y, z, w, h, l, t, lean = 0) => { const e = v => Math.sign(v) * Math.pow(Math.abs(v), 0.5), c = Math.cos(lean), s = Math.sin(lean); grid((u, v) => { const a = u * TAU + 0.39, b = (v - 0.5) * Math.PI, X = w * e(Math.cos(a)) * e(Math.cos(b)), Y = h * e(Math.sin(b)), Z = l * e(Math.sin(a)) * e(Math.cos(b)); return [x + X, y + Y * c - Z * s, z + Y * s + Z * c]; }, 8, 4, t, [x, y, z]); };
    const chair = (x, z, w) => { pad(x, f.sit - 0.09, z - 0.12, w, 0.08, 0.27, seat); pad(x, f.sit + 0.24, z + 0.2, w, 0.33, 0.07, seat, 0.22); pad(x, f.sit + 0.66, z + 0.28, w * 0.55, 0.09, 0.05, seat2, 0.15); };
    chair(E[0], E[2], 0.24); if (type !== "bus") chair(-E[0], E[2], 0.24);
    if (type === "bus") for (let i = 1; i < 8; i++) for (const e of [-1, 1]) pad(e * 0.62, f.sit + 0.1, E[2] + 0.2 + i * 0.88, 0.42, 0.38, 0.07, seat, 0.1); else if (!["van", "truck", "swat"].includes(type) && back - E[2] > 1.2) { const z = E[2] + 0.88; pad(0, f.sit - 0.1, z - 0.1, HW * 0.86, 0.09, 0.27, seat); pad(0, f.sit + 0.2, Math.min(z + 0.2, back - 0.12), HW * 0.86, 0.3, 0.07, seat, 0.22); }
    grid((u, v) => f.dash(mix(-HW, HW, u), v), 4, 7, (0, top), (u, v) => [0, f.yT - 0.45, f.zL - 0.45]);
    m.q4([-HW, fl, f.zL - 0.3], [HW, fl, f.zL - 0.3], [HW, fl, back], [-HW, fl, back], floor, [0, -9, 0]);
    const on = (r, a, o = 0) => [0, 1, 2].map(i => hub[i] + (i === 0 ? r * Math.sin(a) : up[i] * r * Math.cos(a)) + ax[i] * o); grid((u, v) => on(wr + Math.cos(v * TAU) * 0.017, u * TAU, Math.sin(v * TAU) * 0.017), 14, 3, dark, u => on(wr, (u + 0.03) * TAU));
    for (const a of [-1.45, 1.45, Math.PI]) m.q4(on(0.03, a - 0.7), on(0.03, a + 0.7), on(wr, a + 0.08), on(wr, a - 0.08), dark, on(0.1, a, -1)); pad(...on(0, 0, -0.01), 0.06, 0.045, 0.03, face, -f.tilt); m.tube([on(0, 0, -0.02), on(0, 0, -0.24)], 0.035, dark, 5);
    return m.done(0.4);
  }
  // cut the glass out of a close up car and put the seats in. gives back the glass
  function open(type, g) {
    const f = COCKPIT.fit(type, g), n = g.attributes.position.count, ix = g.index.array, p = g.attributes.position.array, part = g.attributes.part.array, seam = g.attributes.seam.array, clear = [], rest = []; at[type] = f; f.sit = Math.max(f.E[1] - 0.76, f.fl + 0.1);
    { const w = f.cowl(f.HW * 0.9), z = f.ws0[2]; f.box = { value: new THREE.Vector4(z + 0.02, (w[2] - z) / (f.HW * f.HW * 0.81), f.back + 0.03, f.HW + 0.028) }; f.under = { value: new THREE.Vector2(f.fl, f.low + 0.05) }; if (type === "bus") { f.box.value.set(-3.64, 0, f.back, 1.08); f.under.value.set(1.6, 2.36); } }
    for (let t = 0; t < ix.length; t += 3) { const a = ix[t], b = ix[t + 1], c = ix[t + 2], x = Math.abs(p[a * 3] + p[b * 3] + p[c * 3]) / 3, y = (p[a * 3 + 1] + p[b * 3 + 1] + p[c * 3 + 1]) / 3; (Math.round(part[a]) === PART.glass && (type === "ratrod" ? x < f.HW + 0.12 && y > f.low - 0.08 : type === "bus" ? x < 1 && p[a * 3 + 2] < -3.3 && p[a * 3 + 2] > -3.8 : seam[a * 2] > 9.5) ? clear : rest).push(a, b, c); }      // only real windows. mirrors and glass that's stuck on a wall stay solid
    const glass = new THREE.BufferGeometry(); glass.setIndex(clear);
    const s = furnish(type, f), k = s.attributes.position.count; s.attributes.seam.array.fill(IN); for (const i of s.index.array) rest.push(i + n);
    for (const q in g.attributes) { const A = g.attributes[q], d = new Float32Array((n + k) * A.itemSize); d.set(A.array); if (s.attributes[q]) d.set(s.attributes[q].array, n * A.itemSize); g.setAttribute(q, new THREE.BufferAttribute(d, A.itemSize)); }
    g.setIndex(new THREE.BufferAttribute(n + k < 65536 ? new Uint16Array(rest) : new Uint32Array(rest), 1)); for (const q in g.attributes) glass.setAttribute(q, g.attributes[q]); return glass;      // same corners, so they're only in memory once
  }

  // ---------------------------------------------------------------- the driver
  // who's in there. they stay the same person if you pull them out
  const sat = [];
  function rider(v) { if (v === window.GAME?.car || v === car) return GAME.player; if (!v.who) { v.who = makePerson(0, 0); if (v.cop || v.type === "cop" || v.type === "swat") { v.who.cop = 1; v.who.swat = v.type === "swat" ? 1 : 0; } } return v.who; }
  function ride(v, m, i) { if (sat.length < 30 && at[v.type]) sat.push({ v, p: rider(v), M: m.instanceMatrix.array.slice(i * 16, i * 16 + 16) }); }
  // bends one person to fit one car: back in the seat, feet down, hands on the wheel. q is where each bone points, same as people.js
  function bend(type, P, B) {
    const key = type + P.name, old = posed[key]; if (old) return old;
    const f = at[type], J = b => [P.J[b * 3], P.J[b * 3 + 1], P.J[b * 3 + 2]], len = (a, b) => Math.hypot(...J(a).map((v, i) => v - J(b)[i])), q = new Float32Array(B * 4), LEAN = 0.24, s = Math.min(1.06, (f.E[1] - f.sit) / Math.cos(LEAN) / (P.J[16] - P.J[1] + 0.08));
    const set = (b, x, y, z, w) => { const l = 1 / Math.hypot(x, y, z, w); q.set([x * l, y * l, z * l, w * l], b * 4); }, aim = (b, k, arm, to) => { const l = Math.hypot(...to), [x, y, z] = to.map(v => v / l), F = arm ? [k, 0, 0] : [0, -1, 0]; set(b, F[1] * z - F[2] * y, F[2] * x - F[0] * z, F[0] * y - F[1] * x, 1 + F[0] * x + F[1] * y + F[2] * z); };
    for (const b of [0, 1, 2, 3, 6, 11]) set(b, -Math.sin(LEAN / 2), 0, 0, Math.cos(LEAN / 2)); set(4, -0.05, 0, 0, 1); set(5, 0.02, 0, 0, 1);
    const hip = [f.E[0], f.sit + 0.04, f.E[2] - 0.02], toP = p => [-(p[0] - hip[0]) / s, (p[1] - hip[1]) / s, -(p[2] - hip[2]) / s], c = Math.cos(LEAN), n = Math.sin(LEAN);
    for (const [a, l, k] of [[7, 16, 1], [12, 20, -1]]) {
      const d = J(a).map((v, i) => v - J(0)[i]), S = [d[0], d[1] * c + d[2] * n, d[2] * c - d[1] * n], R = [0, 1, 2].map(i => f.hub[i] + (i === 0 ? -k * f.wr * 0.95 : f.up[i] * f.wr * 0.3) + f.ax[i] * 0.03), G = toP(R), L1 = len(a, a + 1), L2 = len(a + 1, a + 2), W = [G[0] + k * 0.03, G[1] - 0.045, G[2] - 0.07];
      let v = W.map((x, i) => x - S[i]), D = Math.hypot(...v), far = Math.min(D, (L1 + L2) * 0.985); v = v.map(x => x / D); const u = (L1 * L1 + far * far - L2 * L2) / (2 * far), h = Math.sqrt(Math.max(0, L1 * L1 - u * u)), hint = [k * 0.55, -1, -0.1], t = hint.reduce((r, x, i) => r + x * v[i], 0); let o = hint.map((x, i) => x - v[i] * t); const ol = Math.hypot(...o); o = o.map(x => x / ol);
      const el = v.map((x, i) => x * u + o[i] * h), wr = v.map(x => x * far); aim(a, k, 1, el); aim(a + 1, k, 1, wr.map((x, i) => x - el[i])); aim(a + 2, k, 1, [-k * 0.35, 0.35, 0.8]); aim(a + 3, k, 1, [-k * 0.8, -0.1, 0.5]);
      const T1 = len(l, l + 1), T2 = len(l + 1, l + 2), rise = 0.2, knee = (f.sit + 0.02 - f.fl) / s + T1 * rise, down = clamp(knee - 0.09, 0.1, T2 * 0.92) / T2; aim(l, k, 0, [k * 0.16, rise, 1]); aim(l + 1, k, 0, [0, -down, Math.sqrt(1 - down * down)]); set(l + 2, -0.12, 0, 0, 1); set(l + 3, -0.12, 0, 0, 1);
    }
    return posed[key] = { q, s, hip };
  }
  return { open, ride, rider, bend, at, sat };
})();
