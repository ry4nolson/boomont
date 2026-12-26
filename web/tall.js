// the tall stuff: water towers (ryan: "i've not seen any water towers in the game"), and the interchange they started building.
// a tower is a list of rings, [how wide, how high], spun around. far.js spins the same list for the cheap one you see from across town.
// drive into a leg hard enough and the whole thing comes down. the columns don't. they're the only finished part.
"use strict";
const TALL = (() => {
  const TANK = [0.9, 0.9, 0.87], LEG = [0.5, 0.72, 0.84], TIN = [0.56, 0.55, 0.52], RUST = [0.42, 0.2, 0.1], TAN = [0.7, 0.62, 0.5], K = 28;
  // x, y, what kind, which way the name faces, and what it says if it isn't boomont's (a CELL in flags.js). a town gets its own by having the same kind of list called towers on its map. "legs" is the one off the lumberton drive, "ball" is a ball on a post, "tin" is the old one
  const TOWERS = [[-1120, -990, "legs", Math.PI], [-2210, -280, "ball", 0], [-670, 250, "tin", Math.PI / 2], [-1230, 1300, "legs", 0]];
  const KIND = {
    legs: { r: 8.2, h: 43, tank: [[0.9, 26.4], [4.6, 27.2], [7.4, 29], [8.9, 31.4], [9.1, 32.4], [9.1, 38.2], [8.7, 39.4], [6.6, 41], [3.4, 42], [0, 42.3]], name: [9.13, 32.9, 37.6, "tank", 0.72], stem: [[1.3, 0], [0.9, 1.6], [0.9, 26.6]], legs: 8, foot: 8.9, top: 31.6, ring: [9.9, 31.9], col: TANK, leg: LEG },
    ball: { r: 3.4, h: 40, tank: [[4.6, 0], [3.5, 2.2], [2.4, 6], [1.9, 11], [1.8, 21], [2.3, 24], [4.4, 26], [7, 28], [8.4, 30.6], [8.7, 33], [8.3, 35.6], [6.9, 38], [4.3, 39.6], [0, 40.2]], name: [0, 30.8, 35.2, "tank", 0.72], legs: 0, col: TANK },
    tin: { r: 4.6, h: 29, tank: [[0.5, 16.6], [2.6, 17.2], [4.3, 18.6], [4.5, 19.2], [4.5, 25.2], [5.1, 25.3], [0.25, 28.6], [0, 28.7]], name: [4.53, 20.2, 24.2, "old", 1.05], stem: [[0.5, 0], [0.35, 1], [0.35, 16.8]], legs: 4, foot: 5.6, top: 19.4, ring: [5.2, 19.1], col: TIN, leg: RUST },
  };
  // how wide a list of rings is at some height
  const wide = (l, h) => { for (let i = 1; i < l.length; i++) if (h <= l[i][1]) { const [a, y] = l[i - 1], [b, z] = l[i]; return a + (b - a) * clamp((h - y) / (z - y || 1), 0, 1); } return 0; };
  // which way each ring faces, up and out
  const slopes = l => l.map((_, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / d, -(b[0] - a[0]) / d]; });
  function spin(b, x, y, l, col, n = K) {
    const N = slopes(l), P = (i, j) => { const a = i / n * TAU; return [x + Math.cos(a) * l[j][0], l[j][1], y + Math.sin(a) * l[j][0], 0.125, 0.875]; }, V = (i, j) => { const a = i / n * TAU; return [Math.cos(a) * N[j][0], N[j][1], Math.sin(a) * N[j][0]]; };
    for (let j = 0; j + 1 < l.length; j++) for (let i = 0; i < n; i++) { const m = V(i + 0.5, j), q = V(i + 0.5, j + 1), f = m.map((v, k) => v + q[k]), c = [V(i, j), V(i + 1, j), V(i + 1, j + 1), V(i, j + 1)]; if (l[j + 1][0] < 0.01) b.tri(P(i, j), P(i + 1, j), P(i, j + 1), f, col, [c[0], c[1], c[3]]); else b.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), f, col, c); }
  }
  function tower(c, t, { loose, box, bucket }) {
    const [x, y, kind, face, says] = t, T = KIND[kind], st = T.leg, feet = []; for (let i = 0; i < T.legs; i++) { const a = (i + 0.5) / T.legs * TAU; feet.push([Math.cos(a), Math.sin(a)]); }
    loose("watertower", x, y, 0, T.r, T.r, T.h, () => {
      const kit = bucket("kit"), { limb } = CROWBAR.shaper(kit, (u, n) => ({ x: x + u, y: y + n }), [1, 0], [0, 1]); spin(kit, x, y, T.tank, T.col); if (T.stem) spin(kit, x, y, T.stem, T.col, 12);
      const up = h => lerp(T.foot, wide(T.tank, T.top) * 0.97, h / T.top), at = (i, h) => { const f = feet[(i + T.legs) % T.legs], r = up(h); return [f[0] * r, h, f[1] * r]; }, fat = kind === "tin" ? 0.17 : 0.42;
      for (let i = 0; i < T.legs; i++) { limb(at(i, 0), at(i, T.top), fat, fat, st, 8); box(x + feet[i][0] * T.foot, 0, y + feet[i][1] * T.foot, 1.5, 0.5, 1.5, 0, "kit", [0.62, 0.6, 0.55]); }
      const lv = kind === "tin" ? [0, 6.2, 12.4, 18] : [0, 9.5, 19, 28.5]; for (let k = 1; k < lv.length && T.legs; k++) for (let i = 0; i < T.legs; i++) { if (k < 3) limb(at(i, lv[k]), at(i + 1, lv[k]), 0.13, 0.13, st, 5); limb(at(i, lv[k - 1]), at(i + 1, lv[k]), 0.035, 0.035, st, 4); limb(at(i + 1, lv[k - 1]), at(i, lv[k]), 0.035, 0.035, st, 4); }
      if (T.ring) { const [r, h] = T.ring; spin(kit, x, y, [[r - 1, h - 0.12], [r, h - 0.12], [r, h], [r - 1, h]], st, 24); for (const e of [0.55, 1.05]) spin(kit, x, y, [[r - 0.04, h + e - 0.03], [r, h + e], [r - 0.04, h + e + 0.03]], st, 24); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; limb([Math.cos(a) * (r - 0.03), h, Math.sin(a) * (r - 0.03)], [Math.cos(a) * (r - 0.03), h + 1.05, Math.sin(a) * (r - 0.03)], 0.025, 0.025, st, 3); } }
      limb([0, T.h - 1, 0], [0, T.h + 2.2, 0], 0.05, 0.03, [0.4, 0.4, 0.42], 5);
      // the name, painted around both sides
      const [r0, h0, h1, own, arc] = T.name, cell = says || own, b = bucket("flags"), n = 10, m = r0 ? 1 : 4, R = h => r0 || wide(T.tank, h) + 0.09; for (const s of [0, Math.PI]) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const P = (i, j) => { const e = i / n, a = face + s + (e - 0.5) * 2 * arc, h = lerp(h0, h1, j / m), r = R(h); return [x + Math.cos(a) * r, h, y + Math.sin(a) * r, ...FLAGS.uv(cell, 1 - e, 1 - j / m)]; }, a = face + s + ((i + 0.5) / n - 0.5) * 2 * arc; b.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), [Math.cos(a), 0, Math.sin(a)], [1, 1, 1]); }
      if (kind === "ball") box(x + Math.cos(face) * 3.35, 0.1, y + Math.sin(face) * 3.35, 0.4, 2.3, 1.2, face, "kit", [0.35, 0.37, 0.4]);
    }, { keep: 0.2, hard: 11, col: T.col, legs: T.legs ? [...feet.map(f => [f[0] * T.foot, f[1] * T.foot, 0.55, 0.55]), [0, 0, 1, 1]] : null });
  }

  // ---------------------------------------------------------------- the interchange. columns with nothing on them, except the one piece they got to
  // a line of them: x, y, how high, and which way the road would go if there was one. deck is how many of the first ones got a road
  const RAMPS = [
    { deck: 3, bare: 1, l: [[-1045, -590, 9.5], [-1085, -592, 10.5], [-1125, -601, 11.5], [-1162, -616, 12.5], [-1194, -639, 13.5], [-1215, -669, 14]] },      // i-10 to the beastex. it gets about 80 meters
    { deck: 0, bare: 2, l: [[-1376, -400, 6], [-1373, -440, 7], [-1369, -480, 8], [-1364, -520, 9], [-1358, -560, 9.5], [-1353, -600, 10]] },
  ];
  for (const { l } of RAMPS) l.forEach((q, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)]; q[3] = Math.atan2(b[1] - a[1], b[0] - a[0]); });
  function bent([x, y, h, a], bare, { box, bucket }, solid) {
    const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + u * c - v * s, y + u * s + v * c], b = bucket("kit"), put = (u, v, z, w, t, l, col = TAN) => { const q = at(u, v); box(q[0], z, q[1], w, t, l, a, "kit", col); }, rod = CROWBAR.shaper(b, (u, v) => { const q = at(u, v); return { x: q[0], y: q[1] }; }, [c, s], [-s, c]).limb;      // u goes down the road, v goes across it
    for (const v of [-4.6, 0, 4.6]) { const q = at(0, v); put(0, v, 0, 1.5, h, 1.7); solid(q[0], q[1], 0.75, 0.85, a, 0, h); if (bare) for (const e of [-0.5, 0, 0.5]) for (const f of [-0.55, 0.55]) rod([e, h, v + f], [e * 1.15, h + 1.5, v + f * 1.1], 0.035, 0.035, RUST, 4); }
    if (bare) return; put(0, 0, h, 2, 1.7, 13.4); for (const v of [-4.6, 0, 4.6]) for (const [w, z, t] of [[2.9, 0.5, 0.5], [2.3, 1, 0.5]]) put(0, v, h - z, 1.5, t, w);      // it gets fatter up at the beam
    for (const v of [-5, -2.5, 0, 2.5, 5]) put(0, v, h + 1.7, 0.9, 0.35, 0.9, [0.6, 0.54, 0.45]);
  }
  function raise(c, o) { const mine = (x, y) => Math.floor(x / 250) === c.i && Math.floor(y / 250) === c.j; for (const t of all()) if (mine(t[0], t[1])) tower(c, t, o);
    for (const { l, deck, bare } of RAMPS) l.forEach((q, i) => { if (!mine(q[0], q[1])) return; bent(q, i >= l.length - bare, o, o.solid); const z = l[i + 1]; if (i + 1 >= deck) return;
      // beams first, then a road, then nothing
      const L = Math.hypot(z[0] - q[0], z[1] - q[1]), a = Math.atan2(z[1] - q[1], z[0] - q[0]), x = (q[0] + z[0]) / 2, y = (q[1] + z[1]) / 2, h = (q[2] + z[2]) / 2 + 2.05, s = Math.sin(a), k = Math.cos(a), put = (v, z, t, w, col) => o.box(x - s * v, z, y + k * v, L + 1, t, w, a, "kit", col); for (const v of [-5, -2.5, 0, 2.5, 5]) put(v, h, 1.1, 0.7, TAN); if (i + 2 < deck) { put(0, h + 1.1, 0.3, 12.6, [0.62, 0.57, 0.48]); for (const v of [-6.1, 6.1]) put(v, h + 1.4, 0.9, 0.3, TAN); } });
  }
  const towns = new Set(), all = () => towns.size ? [...TOWERS, ...[...towns].flatMap(m => m.towers || [])] : TOWERS; hooks.arrive.push(m => { towns.add(m); }); hooks.leave.push(m => { towns.delete(m); });
  function build(m) { m.towers = TOWERS; for (const [x, y] of TOWERS) m.areas.push({ k: "clear", own: 1, p: [x - 13, y - 13, x + 13, y - 13, x + 13, y + 13, x - 13, y + 13] }); for (const { l } of RAMPS) for (const [x, y] of l) m.areas.push({ k: "clear", own: 1, p: [x - 17, y - 17, x + 17, y - 17, x + 17, y + 17, x - 17, y + 17] }); }
  // what they left lying around. same stuff as works.js, so it all falls over
  const JUNK = [["wcrane", -1142, -638, 2.4, 1.15, 0xc8451c], ["wdigger", -1178, -604, 0.8], ["wdigger", -1104, -622, 4], ["wroller", -1150, -590, 1.2], ["wdirt", -1196, -606, 1, 1.5], ["wdirt", -1190, -600, 2, 1.1], ["wdirt", -1118, -634, 0.5, 1.3], ["wrebar", -1134, -616, 0.4], ["wrebar", -1172, -640, 1.1], ["wpipes", -1100, -606, 1.4], ["wpipes", -1066, -606, 0.2], ["wpipes", -1204, -652, 0.5], ["wjohn", -1090, -612, 2, 1, 0x2c6ea8], ["wjohn", -1092, -613.5, 2, 1, 0x2c6ea8], ["wtower", -1160, -632, 2],
    ["wboss", -1208, -628, 1.9, 1.6], ["wboss", -1022, -583, 1.3, 1.6], ["wdirt", -1379, -460, 1, 1.1], ["wrebar", -1378, -500, 0], ["wdigger", -1372, -540, 0.1], ["wpipes", -1367, -580, 0.1], ["wsmaybe", -1384, -380, 0], ["wsmiles", -1352, -622, Math.PI]];
  function place(c, prop) { for (const q of JUNK) { const [k, x, y, a, s, col] = q; if (!DIGGER.out(q) && Math.floor(x / 250) === c.i && Math.floor(y / 250) === c.j) { prop(k, x, y, 0, a, col || 0xffffff); c.props[c.props.length - 1].s = s || 1; c.props[c.props.length - 1].it = q; } } }

  // ---------------------------------------------------------------- it's full of water. was
  let t = 0; const down = new Set();
  hooks.step.push(dt => {
    if ((t -= dt) > 0) return; t = 0.3; for (const q of all()) { if (Math.hypot(q[0] - camX, q[1] - camY) > 120) { down.delete(q); continue; } if (down.has(q)) continue; const w = WORLD.near(q[0], q[1], 5).flatMap(c => c.things || []).find(o => o.k === "watertower" && o.hit); if (!w) continue;
      down.add(q); HUD.toast(q[2] === "tin" ? "that thing made it through eleven hurricanes. it didn't make it through you." : "well, there goes the water pressure.", 5); const h = KIND[q[2]].h * 0.8; for (let i = 0; i < 70; i++) { const a = Math.random() * TAU, d = Math.random() * 7; R3.puff({ x: q[0] + Math.cos(a) * d, y: q[1] + Math.sin(a) * d, z: h * (0.3 + Math.random() * 0.7), vx: Math.cos(a) * (2 + Math.random() * 6), vy: Math.sin(a) * (2 + Math.random() * 6), vz: Math.random() * 3 - 4, life: 1.6 + Math.random() * 1.6, size: 0.8, grow: 2.4, r: 0.72, g: 0.82, b: 0.9, a: 0.45 }); } }
  });
  return { TOWERS, RAMPS, JUNK, KIND, TANK, wide, slopes, build, raise, place };
})();
