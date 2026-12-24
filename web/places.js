// the places that aren't on any real map: olson labs and its antennas, olson's garage, the far left, and the signs that go with them.
"use strict";
const SPOTS = (() => {
  const P = PART, KINDS = ["mast", "yagi", "dish", "whips"], AT = { garage: [-646, 784], labs: [261, 340], bar: [-3698, 372] };
  Object.assign(window.YARD_BUILD, {
    mast(m) { for (let i = 0; i < 9; i++) { const w = 0.34 - i * 0.024; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.box(x * w, i, z * w, 0.07, 1.02, 0.07, i % 2 ? P.white : P.paint); for (const k of [-1, 1]) { m.box(0, i + 0.5, k * w, w * 2, 0.05, 0.04, P.chrome); m.box(k * w, i + 0.95, 0, 0.04, 0.05, w * 2, P.chrome); } } m.box(0, 9, 0, 0.05, 2.4, 0.05, P.chrome); m.blob(0, 11.4, 0, 0.17, P.tail, 1, 1, 0); for (const [y, a] of [[6.4, 0], [7.4, 1.2], [5.2, 2.4]]) m.box(Math.cos(a) * 0.45, y, Math.sin(a) * 0.45, 0.3, 0.9, 0.3, P.white); },
    yagi(m) { m.box(0, 0, 0, 0.08, 3.4, 0.08, P.chrome); m.box(0, 3.4, 0, 0.06, 0.06, 3.4, P.chrome); for (let i = 0; i < 9; i++) m.box(0, 3.4, -1.6 + i * 0.4, 1.9 - i * 0.13, 0.045, 0.045, P.chrome); },
    dish(m) { m.cyl(0, 0.5, 0, 0.12, 1, "y", P.trim, 8); m.cyl(0, 1.35, 0, 0.35, 0.55, "y", P.white, 18, 1.35); m.cyl(0, 1.66, 0, 1.2, 0.04, "y", P.trim, 18); m.box(0, 1.6, 0, 0.05, 0.9, 0.05, P.chrome); m.blob(0, 2.5, 0, 0.14, P.paint, 1, 1, 0); },
    whips(m) { for (const [x, z, h] of [[-0.6, 0, 4.2], [0, 0.4, 5.6], [0.7, -0.2, 3.4], [0.2, -0.7, 4.8]]) { m.box(x, 0, z, 0.22, 0.25, 0.22, P.trim); m.box(x, 0.2, z, 0.045, h, 0.045, P.black); } m.box(0, 0, 0, 1.8, 0.1, 1.8, P.trim); },
  });
  // before the map gets indexed: the bar goes up, and the lab gets its brick
  function build(map) {
    REFINERY.build(map); BOOTH.build(map);
    const [x, y] = AT.bar; map.buildings.push({ p: [x - 15, y - 8, x + 15, y - 8, x + 15, y + 5, x - 15, y + 5], h: 4.4, t: 1, c: 0x4a4038, m: "siding", mc: [0.34, 0.2, 0.17] }, { p: [x - 15, y - 13, x - 5, y - 13, x - 5, y - 8, x - 15, y - 8], h: 3.2, t: 1, c: 0x4a4038, m: "siding", mc: [0.3, 0.19, 0.16] });
    const near = ([px, pz]) => map.buildings.reduce((b, q) => { let cx = 0, cy = 0; for (let i = 0; i < q.p.length; i += 2) { cx += q.p[i]; cy += q.p[i + 1]; } const d = Math.hypot(cx / q.p.length * 2 - px, cy / q.p.length * 2 - pz); return d < b.d ? { d, q } : b; }, { d: 1e9 }).q;
    Object.assign(near(AT.labs), { m: "brick", mc: [0.86, 0.74, 0.68], f: 0, c: 0x4a4744, t: 1, lab: 1 }); Object.assign(near(AT.garage), { m: "corrugated", mc: [0.8, 0.88, 0.95] });
  }
  // way too many antennas
  function place(c, prop, ck) {
    const lab = c.blds.find(b => b.lab); if (!lab) return; let sd = 409; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, L = [["mast", 3], ["dish", 7], ["yagi", 9], ["whips", 9]], used = [], p = lab.p;
    const inside = (x, y, r) => [[-r, -r], [r, -r], [r, r], [-r, r]].every(([a, b]) => inPoly(x + a, y + b, p));
    for (const [k, n] of L) for (let i = 0, t = 0; i < n && t < 300; t++) { const x = lerp(lab.bb[0], lab.bb[2], R()), y = lerp(lab.bb[1], lab.bb[3], R()), r = k === "whips" ? 1.1 : 1.5; if (!inside(x, y, r) || used.some(q => Math.hypot(q[0] - x, q[1] - y) < 2.5)) continue; used.push([x, y]); i++; prop(k, x, y, lab.h, R() * TAU, k === "mast" ? 0xc4281c : 0xd8d2c4); c.props[c.props.length - 1].s = k === "dish" ? 0.8 + R() * 0.9 : k === "mast" ? 0.9 + R() * 0.35 : 1; }
  }
  // [name, x, y, widest it can be, on a pole]. the ones on real buildings mostly come from the map on their own
  const SIGNS = [[PLACES.labs, ...AT.labs, 16], [PLACES.garage, ...AT.garage, 20], [PLACES.bar, ...AT.bar, 22], ["port of last resort", 1278, 660, 40], ["lame degree factory", 54, 1680, 30], ["effoff refinery", 990, 1322, 18, 1], ["swindletop", -359, 2391, 14],
    ["NotOK", -1150, 1508, 12], ["westbroke high af school", -4080, 262, 40], ["boomont insolvent school district", -1008, 1240, 22], ["congr ts cla s of 26", -4066, 356, 9, 1], ["budget meeting canc led", -1000, 1207, 9, 1],
    ["gator dance co", -1914, 1552, 18, 1], [BOOKEM.NAME, -1594, 140, 13], [DUDDS.NAME, -2504, 384, 13], [LOCKEDUP.NAME, -2456, 372, 13], [BRUTUS.NAME, -2474, 378, 13], [BOOTH.NAME, BOOTH.AT.x, BOOTH.AT.y + 11.4, 9, 1], [COLON.NAME, -1810, 62, 9, 1], [COLON.CLUB, 216, 436, 13], ["welcome to " + CITY, -3420, 432, 9, 1], ["welcome to " + CITY, -1532, 1925, 11, 1], ["welcome to " + CITY, 1720, -395, 11, 1], ["welcome to " + CITY, -1980, -2240, 11, 1], ["welcome to " + CITY, 1240, 2570, 11, 1]];
  // our own look for the ones that matter: background, letters, trim, how wide it can go
  const LOOK = { HELL: ["#17090a", "#ff7a1a", "#e02a12", 34], "HELL on wheels": ["#17090a", "#ff7a1a", "#e02a12", 12], parched: ["#e2c48c", "#7a3414", "#7a3414", 18], "marked casket": ["#2a1710", "#e8d9b0", "#8a5a2c", 26], "the far left": ["#101418", "#ff4fa0", "#38d6e8", 22], "johnson's deli": ["#f1e6c8", "#7a1f1a", "#2f5a34", 16], "hyena's": ["#c8551c", "#fff0c8", "#4a2a12", 16], parkfail: ["#d9d5ca", "#5a5f66", "#5a5f66", 44], "olson labs": ["#0e1a1c", "#7fffd0", "#2c6b62", 16], "olson's garage": ["#1c2c4a", "#ffd23f", "#e8e2d0", 20], ["welcome to " + CITY]: ["#14603a", "#ffffff", "#ffffff", 11], "port of last resort": ["#e9e4d6", "#1a3a5c", "#a8281c", 40], "lame degree factory": ["#a81c24", "#fff4e0", "#fff4e0", 30], "effoff refinery": ["#f1eee6", "#b81c28", "#1d3f8a", 18], "gator dance co": ["#f4a8c4", "#14502a", "#14502a", 18], [BOOKEM.NAME]: ["#f4b41c", "#a32a1c", "#24408c", 13], [DUDDS.NAME]: ["#1f8f8c", "#ffffff", "#d9541e", 13], [LOCKEDUP.NAME]: ["#f4f3ec", "#1c2f4a", "#e8661a", 13], [BRUTUS.NAME]: ["#ef6a1a", "#fff3da", "#fff3da", 13], [ELEVENTH.NAME]: ["#17452f", "#f6ecd2", "#f0b52c", 13], [ELEVENTH.HOME]: ["#6b4a30", "#f6ecd2", "#f6ecd2", 12], [BOOTH.NAME]: ["#24102c", "#ffd23f", "#ff3f8e", 13], [COLON.NAME]: ["#f3ead6", "#7c2230", "#7c2230", 13], [COLON.CLUB]: ["#2a1236", "#ff9ec4", "#f2c14e", 13], "NotOK": ["#f4f4f0", "#1d56b8", "#1d56b8", 12], "westbroke high af school": ["#14305e", "#ffd23f", "#ffd23f", 40], "boomont insolvent school district": ["#5a6066", "#f0ead8", "#b8862c", 22], "big mama's house": ["#1f5a2c", "#ffffff", "#ffffff", 12], "the fortress": ["#20242a", "#ff5a4a", "#ff5a4a", 12], "methica's lab": ["#2b1c12", "#8dff5a", "#8dff5a", 12], "the plantation house": ["#f6f1e2", "#4a5a34", "#4a5a34", 12], swindletop: ["#2b2117", "#e0b050", "#e0b050", 16] };
  // same, only the colors. no spot on the map and no giant sign
  const PAINT = { "congr ts cla s of 26": ["#f6f3e6", "#16181a", "#14305e"], "budget meeting canc led": ["#f6f3e6", "#16181a", "#5a6066"], effoff: ["#f4f1e8", "#b81c28", "#1d3f8a", "#1d3f8a"], "effpress mart": ["#b81c28", "#fff8e6", "#f4f1e8"], immobile: ["#16326e", "#ffffff", "#d3202c", "#16326e"] };
  // tells you what part of town you just drove into
  let zone = null, t = 0; const where = (x, y) => { for (const [n, a, b, c, d] of ZONES) if (x >= a && x < c && y >= b && y < d) return n; return null; };
  hooks.step.push(dt => { if ((t -= dt) > 0) return; t = 0.5; const z = where(car.x, car.y); if (z !== zone) { zone = z; if (z) HUD.toast(z, 2.4); } });
  return { KINDS, AT, SIGNS, LOOK, PAINT, build, place, where };
})();
