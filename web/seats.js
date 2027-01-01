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
    if (COCKPIT.CABIN[type].open) { const w = HW * 0.93; pad(0, f.sit - 0.07, E[2] - 0.08, w, 0.075, 0.27, seat); pad(0, f.sit + 0.26, E[2] + 0.21, w, 0.31, 0.06, seat, 0.14); for (const e of [-1, 1]) { pad(e * E[0], f.sit + 0.72, E[2] + 0.28, 0.13, 0.07, 0.045, seat2, 0.1); m.box(e * E[0], f.sit + 0.5, E[2] + 0.29, 0.05, 0.2, 0.02, dark); } } else { chair(E[0], E[2], 0.24); if (type !== "bus") chair(-E[0], E[2], 0.24); }
    if (type === "bus") for (let i = 1; i < 8; i++) for (const e of [-1, 1]) pad(e * 0.62, f.sit + 0.1, E[2] + 0.2 + i * 0.88, 0.42, 0.38, 0.07, seat, 0.1); else if (!["van", "stepvan", "yourex", "truck", "bucket", "hauler", "swat", "ambulance", "firetruck"].includes(type) && back - E[2] > 1.2 && !COCKPIT.CABIN[type].open) { const z = E[2] + 0.88; pad(0, f.sit - 0.1, z - 0.1, HW * 0.86, 0.09, 0.27, seat); pad(0, f.sit + 0.2, Math.min(z + 0.2, back - 0.12), HW * 0.86, 0.3, 0.07, seat, 0.22); }
    grid((u, v) => f.dash(mix(-HW, HW, u), v), 4, 7, (0, top), (u, v) => [0, f.yT - 0.45, f.zL - 0.45]);
    m.q4([-HW, fl, f.zL - 0.3], [HW, fl, f.zL - 0.3], [HW, fl, back], [-HW, fl, back], floor, [0, -9, 0]);
    if (type === "ratrod") for (const k of [-1, 1]) m.q4([k * HW, fl, f.zL - 0.2], [k * HW, f.low - 0.12, f.zL - 0.2], [k * HW, f.low - 0.12, f.zL + 0.1], [k * HW, fl, f.zL + 0.1], dark, [k * 9, 0, 0]);      // there's a gap in front of its doors, and you could see their legs
    if (type === "ratrod") for (const e of [-1, 1]) { const y = f.roof, z = E[2] + 0.42, l = [[0.14, f.sit], [0.15, y - 0.16], [0.17, y - 0.11], [0.22, y - 0.09], [0.44, y - 0.09], [0.5, y - 0.12], [0.52, y - 0.17], [0.53, f.sit]]; m.hi = true; m.tube(l.map(([a, b]) => [e * a, b, z]), 0.022, col(0x5b5e62), 8); m.hi = false;
      for (let i = 0; i < 6; i++) { const z0 = mix(f.zL + 0.05, 0.6, i / 6), z1 = mix(f.zL + 0.05, 0.6, (i + 1) / 6), [a, ya] = f.belt(z0), [b, yb] = f.belt(z1), X = HW - 0.03; m.q4([e * X, fl, z0], [e * X, ya - 0.01, z0], [e * X, yb - 0.01, z1], [e * X, fl, z1], face, [e * 9, 0, z0]); m.q4([e * X, ya - 0.01, z0], [e * (a + 0.03), ya, z0], [e * (b + 0.03), yb, z1], [e * X, yb - 0.01, z1], top, [0, -9, z0]); }
      if (e > 0) m.q4([-HW, fl, 0.6], [HW, fl, 0.6], [HW, 0.9, 0.6], [-HW, 0.9, 0.6], dark, [0, 0, 9]); }      // the hoops behind the seats
    const on = (r, a, o = 0) => [0, 1, 2].map(i => hub[i] + (i === 0 ? r * Math.sin(a) : up[i] * r * Math.cos(a)) + ax[i] * o); grid((u, v) => on(wr + Math.cos(v * TAU) * 0.017, u * TAU, Math.sin(v * TAU) * 0.017), 14, 3, dark, u => on(wr, (u + 0.03) * TAU));
    for (const a of [-1.45, 1.45, Math.PI]) m.q4(on(0.03, a - 0.7), on(0.03, a + 0.7), on(wr, a + 0.08), on(wr, a - 0.08), dark, on(0.1, a, -1)); pad(...on(0, 0, -0.01), 0.06, 0.045, 0.03, face, -f.tilt); m.tube([on(0, 0, -0.02), on(0, 0, -0.24)], 0.035, dark, 5);
    return m.done(0.4);
  }
  // how high the roof or the windshield is over any spot by the driver's head
  function ceiling(f, p, ix) {
    const tri = [], had = {}, P = i => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
    for (let t = 0; t < ix.length; t += 3) { const a = P(ix[t]), b = P(ix[t + 1]), c = P(ix[t + 2]), D = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]), off = (k, r) => Math.min(a[k], b[k], c[k]) > f.E[k] + r || Math.max(a[k], b[k], c[k]) < f.E[k] - r; if (Math.abs(D) > 1e-9 && Math.max(a[1], b[1], c[1]) > f.E[1] - 0.1 && !off(0, 0.5) && !off(2, 0.7)) tri.push([a, b, c, D]); }
    return (x, z) => {
      const k = Math.round(x * 50) + "," + Math.round(z * 50); if (had[k] !== undefined) return had[k]; let y = 99;
      for (const [a, b, c, D] of tri) { const u = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / D, v = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / D; if (u < 0 || v < 0 || u + v > 1) continue; const h = a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]); if (h > f.E[1] - 0.1 && h < y) y = h; } return had[k] = y;
    };
  }
  // the body runs right through the cabin, so this cuts that part out. it used to get skipped a pixel at a time, and ryan's phone chip is slow at anything that skips pixels, holes or not.
  // F says how far outside the cabin a corner is, one number per wall. a triangle gets sliced where it crosses a wall, and what's inside all of them goes away
  function hollow(g, ix, box, under) {
    const names = Object.keys(g.attributes), size = names.map(q => g.attributes[q].itemSize), hard = names.map(q => ["part", "whl", "zone"].includes(q)), was = g.attributes.position.count, V = names.map(q => g.attributes[q].array), more = names.map(() => []), P = names.indexOf("position"), S = names.indexOf("seam"), out = [];
    const get = (q, i, e) => i < was ? V[q][i * size[q] + e] : more[q][(i - was) * size[q] + e], F = i => { const x = get(P, i, 0), y = get(P, i, 1), z = get(P, i, 2); return [box.x + box.y * x * x - z, z - box.z, x - box.w, -x - box.w, under.x - y, y - under.y]; };
    const mids = new Map(); let next = was; const mid = (a, b, w, fa, fb) => { const key = a < b ? a + "," + b + "," + w : b + "," + a + "," + w; let j = mids.get(key); if (j !== undefined) return j; const k = fa / (fa - fb); j = next++; names.forEach((_, q) => { for (let e = 0; e < size[q]; e++) { const u = get(q, a, e); more[q].push(hard[q] ? u : u + (get(q, b, e) - u) * k); } }); mids.set(key, j); return j; };
    for (let t = 0; t < ix.length; t += 3) {
      let T = [[ix[t], ix[t + 1], ix[t + 2]]]; const f0 = T[0].map(F); if ([0, 1, 2, 3, 4, 5].some(w => f0.every(f => f[w] >= 0))) { out.push(...T[0]); continue; }
      const keep = []; for (let w = 0; w < 6 && T.length; w++) { const inn = []; for (const [a, b, c] of T) {
        const f = [F(a)[w], F(b)[w], F(c)[w]], up = f.map(v => v >= 0), n = up.filter(Boolean).length; if (!n) { inn.push([a, b, c]); continue; } if (n === 3) { keep.push([a, b, c]); continue; }
        const one = n === 1, k = up.indexOf(one), I = [a, b, c], A = I[k], B = I[(k + 1) % 3], C = I[(k + 2) % 3], ab = mid(A, B, w, f[k], f[(k + 1) % 3]), ac = mid(A, C, w, f[k], f[(k + 2) % 3]); (one ? keep : inn).push([A, ab, ac]); (one ? inn : keep).push([ab, B, C], [ab, C, ac]); } T = inn; }
      if (!T.length) out.push(ix[t], ix[t + 1], ix[t + 2]); else for (const q of keep) out.push(...q);
    }
    names.forEach((n, q) => { const A = g.attributes[n], d = new A.array.constructor(next * size[q]); d.set(A.array); d.set(more[q], was * size[q]); g.setAttribute(n, new THREE.BufferAttribute(d, size[q], A.normalized)); }); return out;
  }
  // cut the glass out of a close up car and put the seats in. gives back the glass
  function open(type, g) {
    if (VEH[type].bike) { at[type] = { box: { value: new THREE.Vector4() }, under: { value: new THREE.Vector2() } }; const none = new THREE.BufferGeometry(); none.setIndex([0, 0, 0]); for (const q in g.attributes) none.setAttribute(q, g.attributes[q]); return none; }      // nothing to sit inside of. bikes.js puts the rider on
    if (VEH[type].rig) { at[type] = DIGGER.fit(type); const none = new THREE.BufferGeometry(); none.setIndex([0, 0, 0]); for (const q in g.attributes) none.setAttribute(q, g.attributes[q]); return none; }      // wide open. the seat's part of the machine
    const f = COCKPIT.fit(type, g), ix = g.index.array, p = g.attributes.position.array, part = g.attributes.part.array, seam = g.attributes.seam.array, clear = []; let rest = [], n = g.attributes.position.count; at[type] = f; f.sit = Math.max(f.E[1] - 0.76, f.fl + 0.1);
    { const w = f.cowl(f.HW * 0.9), z = f.ws0[2]; f.box = { value: new THREE.Vector4(z + 0.02, (w[2] - z) / (f.HW * f.HW * 0.81), f.back + 0.03 - (COCKPIT.CABIN[type].solid || 0), f.HW + 0.028) };      // solid: how much of the back stays filled in, for cars you can't see into back there. it was eating their rear corners
      f.under = { value: new THREE.Vector2(f.fl, f.low + 0.05) }; if (type === "bus") { f.box.value.set(-3.64, 0, f.back, 1.08); f.under.value.set(1.6, 2.36); } if (COCKPIT.CABIN[type].open) f.under.value.set(0, 0); }      // the side by side is already hollow
    for (let t = 0; t < ix.length; t += 3) { const a = ix[t], b = ix[t + 1], c = ix[t + 2], x = Math.abs(p[a * 3] + p[b * 3] + p[c * 3]) / 3; (Math.round(part[a]) === PART.glass && (type === "bus" ? x < 1 && p[a * 3 + 2] < -3.3 && p[a * 3 + 2] > -3.8 : seam[a * 2] > 9.5) ? clear : rest).push(a, b, c); }      // only real windows. mirrors and glass that's stuck on a wall stay solid
    f.over = ceiling(f, p, ix); { let y = 9; for (const i of ix) if (Math.abs(p[i * 3 + 2] - f.E[2]) < 0.6) y = Math.min(y, p[i * 3 + 1]); const h = g.attributes.whl.array; let toe = -99, tall = 0; for (let i = 0; i < n; i++) if (h[i * 4 + 1] > 0.01 && h[i * 4 + 2] < f.E[2]) { toe = Math.max(toe, p[i * 3 + 2]); tall = Math.max(tall, p[i * 3 + 1]); } f.toe = toe + 0.26; if (f.toe > f.E[2] - 0.5) { f.toe = -99; y = Math.max(y, tall + 0.08); } f.pan = clamp(y + 0.05, f.fl, f.sit - 0.04); }      // the lowest their feet can go
    rest = hollow(g, rest, f.box.value, f.under.value); n = g.attributes.position.count;
    const glass = new THREE.BufferGeometry(); glass.setIndex(clear);
    const s = furnish(type, f), k = s.attributes.position.count; s.attributes.seam.array.fill(IN); for (const i of s.index.array) rest.push(i + n);
    for (const q in g.attributes) { const A = g.attributes[q], d = new Float32Array((n + k) * A.itemSize); d.set(A.array); if (s.attributes[q]) d.set(s.attributes[q].array, n * A.itemSize); g.setAttribute(q, new THREE.BufferAttribute(d, A.itemSize)); }
    g.setIndex(new THREE.BufferAttribute(n + k < 65536 ? new Uint16Array(rest) : new Uint32Array(rest), 1)); for (const q in g.attributes) glass.setAttribute(q, g.attributes[q]); return glass;      // same corners, so they're only in memory once
  }

  // ---------------------------------------------------------------- the driver
  // who's in there. they stay the same person if you pull them out
  const sat = [];
  function rider(v) { if (v === window.GAME?.car || v === car) return GAME.player; if (!v.who) { v.who = makePerson(v.x, v.y); if (v.spec.bike) v.who.who = pick(BIKES.DRESS[v.type]); if (v.cop || v.type === "cop" || v.type === "swat") { v.who.cop = 1; v.who.swat = v.type === "swat" ? 1 : 0; } } return v.who; }
  function ride(v, m, i) { if (sat.length < 30 && (at[v.type] || v.spec.bike)) sat.push({ v, p: rider(v), M: m.instanceMatrix.array.slice(i * 16, i * 16 + 16) }); }
  // fits one person in one car. if their head's in the roof they lean back some, and if that's not enough they get a little smaller.
  // gap says how much room is left over their head (people.js)
  function bend(type, P, B, gap) {
    const key = type + P.name; if (posed[key]) return posed[key]; const f = at[type], ROOM = 0.035; let lean = 0.24, big = 1, w, g;
    for (let i = 0; i < 14; i++) { w = sit(f, P, B, lean, big); g = gap(w, f) - ROOM; if (g >= 0) break; if (lean < 0.4) lean = Math.min(0.4, lean + 0.08); else big *= 1 - clamp(-g / 0.9, 0.01, 0.12); }
    return posed[key] = w;
  }
  // back in the seat, feet down, hands on the wheel. q is where each bone points, same as people.js
  function sit(f, P, B, LEAN, big) {
    const J = b => [P.J[b * 3], P.J[b * 3 + 1], P.J[b * 3 + 2]], len = (a, b) => Math.hypot(...J(a).map((v, i) => v - J(b)[i])), q = new Float32Array(B * 4), tall = P.J[16] - P.J[1] + 0.08, s = big * clamp((f.E[1] - f.sit) / Math.cos(0.24) / tall, 0.85, 1.06);
    const set = (b, x, y, z, w) => { const l = 1 / Math.hypot(x, y, z, w); q.set([x * l, y * l, z * l, w * l], b * 4); }, aim = (b, k, arm, to) => { const l = Math.hypot(...to), [x, y, z] = to.map(v => v / l), F = arm ? [k, 0, 0] : [0, -1, 0]; set(b, F[1] * z - F[2] * y, F[2] * x - F[0] * z, F[0] * y - F[1] * x, 1 + F[0] * x + F[1] * y + F[2] * z); };
    for (const b of [0, 1, 2, 3, 6, 11]) set(b, -Math.sin(LEAN / 2), 0, 0, Math.cos(LEAN / 2)); set(4, -0.05, 0, 0, 1); set(5, 0.02, 0, 0, 1);
    const hip = [f.E[0], Math.min(f.sit + 0.04, f.E[1] - tall * s * Math.cos(LEAN) + 0.06), f.E[2] - 0.02], toP = p => [-(p[0] - hip[0]) / s, (p[1] - hip[1]) / s, -(p[2] - hip[2]) / s], c = Math.cos(LEAN), n = Math.sin(LEAN);
    for (const [a, l, k] of [[7, 16, 1], [12, 20, -1]]) {
      const d = J(a).map((v, i) => v - J(0)[i]), S = [d[0], d[1] * c + d[2] * n, d[2] * c - d[1] * n], R = [0, 1, 2].map(i => f.hub[i] + (i === 0 ? -k * f.wr * 0.95 : f.up[i] * f.wr * 0.3) + f.ax[i] * 0.03), G = toP(R), L1 = len(a, a + 1), L2 = len(a + 1, a + 2), W = [G[0] + k * 0.03, G[1] - 0.045, G[2] - 0.07];
      let v = W.map((x, i) => x - S[i]), D = Math.hypot(...v), far = Math.min(D, (L1 + L2) * 0.985); v = v.map(x => x / D); const u = (L1 * L1 + far * far - L2 * L2) / (2 * far), h = Math.sqrt(Math.max(0, L1 * L1 - u * u)), hint = [k * 0.55, -1, -0.1], t = hint.reduce((r, x, i) => r + x * v[i], 0); let o = hint.map((x, i) => x - v[i] * t); const ol = Math.hypot(...o); o = o.map(x => x / ol);
      const el = v.map((x, i) => x * u + o[i] * h), wr = v.map(x => x * far); aim(a, k, 1, el); aim(a + 1, k, 1, wr.map((x, i) => x - el[i])); aim(a + 2, k, 1, [-k * 0.35, 0.35, 0.8]); aim(a + 3, k, 1, [-k * 0.8, -0.1, 0.5]);
      const T1 = len(l, l + 1), T2 = len(l + 1, l + 2), leg = rise => { const h = Math.hypot(rise, 1), down = clamp((hip[1] - f.pan) / s + T1 * rise / h - 0.09, 0.1, T2 * 0.92) / T2; return [down, T1 / h + T2 * Math.sqrt(1 - down * down)]; }; let rise = 0.2; while (rise < 1.4 && hip[2] - leg(rise)[1] * s < Math.max(f.toe, f.zL - 0.12)) rise += 0.1;      // knees come up if there's no room for their feet
      const down = leg(rise)[0]; aim(l, k, 0, [k * 0.16, rise, 1]); aim(l + 1, k, 0, [0, -down, Math.sqrt(1 - down * down)]); set(l + 2, -0.12, 0, 0, 1); set(l + 3, -0.12, 0, 0, 1);
    }
    return { q, s, hip, fl: f.pan + 0.015, door: f.HW - 0.01, toe: f.toe };
  }
  return { open, ride, rider, bend, at, sat };
})();
