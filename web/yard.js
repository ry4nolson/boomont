// the skeleton yard. two giants, a couple of dogs, a guy in a rocking chair, one on his way up out of the ground, and a lot of
// lights. december gets canes and red lights, october gets pumpkins and orange, and the rest of the year they just stand there.
"use strict";
const YARD = (() => {
  const P = PART, W = P.white, KINDS = ["giant", "pirate", "bonedog", "bonedogbow", "rocker", "riser", "windmill", "sack", "birdbox", "pumpkin", "flamingo", "bauble"];
  // a bone from a to b, knobby at both ends
  const bone = (m, a, b, r) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(3, Math.round(L / (r * 2.2))); for (let i = 0; i <= n; i++) { const t = i / n, k = i === 0 || i === n ? 1.5 : 1; m.box(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - r * k, a[2] + (b[2] - a[2]) * t, r * 2 * k, r * 2 * k, r * 2 * k, W); } };
  const path = (m, l, r) => { for (let i = 0; i + 1 < l.length; i++) bone(m, l[i], l[i + 1], r); };
  function skull(m, x, y, z, s) { m.blob(x, y, z, 0.13 * s, W, 1, 1.15, 0); m.box(x, y - 0.2 * s, z - 0.05 * s, 0.14 * s, 0.1 * s, 0.14 * s, W); for (const k of [-0.05, 0.05]) m.box(x + k * s, y - 0.05 * s, z - 0.135 * s, 0.055 * s, 0.06 * s, 0.03 * s, P.black); }
  function torso(m, y, z, s) { bone(m, [0, y, z], [0, y + 0.62 * s, z], 0.025 * s); for (let i = 0; i < 6; i++) { const w = (0.36 - Math.abs(i - 3) * 0.03) * s, h = y + (0.2 + i * 0.07) * s; for (const d of [-0.1, 0.08]) m.box(0, h, z + d * s, w, 0.025 * s, 0.025 * s, W); for (const k of [-1, 1]) m.box(k * w / 2, h, z - 0.01 * s, 0.025 * s, 0.025 * s, 0.2 * s, W); } m.box(0, y - 0.06 * s, z, 0.3 * s, 0.12 * s, 0.15 * s, W); m.box(0, y + 0.6 * s, z, 0.46 * s, 0.04 * s, 0.05 * s, W); }
  // december only, and the pirate already has a hat
  const hat = (m, x, y, z, part = P.paint, k = 1) => { if (new Date().getMonth() !== 11) return; m.cyl(x, y, z, 0.17 * k, 0.07 * k, "y", W, 10); m.cyl(x, y + 0.13 * k, z, 0.145 * k, 0.22 * k, "y", part, 10, 0.05 * k); m.blob(x + 0.06 * k, y + 0.27 * k, z + 0.04 * k, 0.07 * k, W, 1, 1, 0); };
  function person(m, arms) { torso(m, 0.92, 0, 1); skull(m, 0, 1.76, -0.02, 1); for (const k of [-1, 1]) { path(m, [[k * 0.1, 0.88, 0], [k * 0.14, 0.48, -0.03], [k * 0.16, 0.06, 0.02]], 0.026); m.box(k * 0.16, 0, -0.06, 0.09, 0.05, 0.25, W); path(m, arms(k), 0.022); const h = arms(k)[2]; m.box(h[0], h[1] - 0.1, h[2], 0.08, 0.14, 0.04, W); } }
  function dog(m, bow) {
    const f = bow ? 0.28 : 0.72, z0 = -0.5, z1 = 0.5; path(m, [[0, f, z0], [0, (f + 0.78) / 2 + 0.03, 0], [0, 0.76, z1]], 0.032);
    for (let i = 0; i < 7; i++) { const t = i / 6, y = f + (0.76 - f) * t * 0.7, z = z0 + 0.08 + t * 0.62, w = 0.3 - Math.abs(t - 0.4) * 0.14; for (const k of [-1, 1]) m.box(k * w / 2, y - 0.24, z, 0.025, 0.24, 0.03, W); m.box(0, y - 0.25, z, w, 0.025, 0.03, W); m.box(0, y, z, w, 0.025, 0.03, W); }
    for (const k of [-1, 1]) { path(m, bow ? [[k * 0.14, f, z0], [k * 0.16, 0.05, z0 - 0.15], [k * 0.16, 0.05, z0 - 0.45]] : [[k * 0.14, f, z0], [k * 0.15, 0.36, z0 + 0.05], [k * 0.15, 0.04, z0 - 0.03]], 0.028); path(m, [[k * 0.13, 0.74, z1], [k * 0.15, 0.4, z1 - 0.08], [k * 0.15, 0.2, z1 + 0.1], [k * 0.15, 0.04, z1]], 0.028); }
    path(m, [[0, 0.76, z1], [0, 0.98, z1 + 0.2], [0, 1.24, z1 + 0.22]], 0.022); const h = bow ? 0.24 : 0.92, hz = z0 - 0.35; path(m, [[0, f, z0], [0, h, hz + 0.1]], 0.03); m.blob(0, h, hz, 0.15, W, 1, 0.9, 0); m.box(0, h - 0.12, hz - 0.23, 0.15, 0.14, 0.28, W, 0.8); m.box(0, h - 0.04, hz - 0.37, 0.07, 0.06, 0.05, P.black); for (const k of [-1, 1]) { m.box(k * 0.09, h, hz - 0.1, 0.05, 0.07, 0.07, P.black); m.box(k * 0.17, h - 0.12, hz + 0.05, 0.04, 0.22, 0.14, W); } if (!bow) m.box(0, h + 0.09, hz + 0.02, 0.29, 0.05, 0.2, P.paint); hat(m, 0, h + 0.17, hz + 0.02);
  }
  const BUILD = {
    giant(m) { person(m, k => [[k * 0.23, 1.5, 0], [k * 0.36, 1.2, 0.04], [k * 0.44, 0.92, -0.1]]); for (const [x, z] of [[-0.1, -0.13], [0.1, -0.13], [0, 0.11]]) for (let i = 0; i < 5; i++) m.box(x, 1.28 - i * 0.09, z, 0.03, 0.05, 0.03, i % 2 ? W : P.paint); hat(m, 0, 1.9, -0.02); },
    pirate(m) { person(m, k => k < 0 ? [[-0.23, 1.5, 0], [-0.4, 1.24, -0.05], [-0.42, 1.12, -0.32]] : [[0.23, 1.5, 0], [0.37, 1.2, 0.03], [0.45, 0.92, -0.05]]); m.cyl(0, 1.87, 0, 0.13, 0.12, "y", P.black, 12, 0.1); m.box(0, 1.83, -0.13, 0.42, 0.13, 0.03, P.black); m.box(0, 1.83, 0.12, 0.42, 0.13, 0.03, P.black); m.box(0, 1.81, 0, 0.44, 0.03, 0.28, P.black); m.box(-0.42, 1.04, -0.78, 0.025, 0.05, 0.9, P.chrome); },
    bonedog(m) { dog(m, false); }, bonedogbow(m) { dog(m, true); },
    rocker(m) {
      for (const k of [-1, 1]) { m.box(k * 0.3, 0, 0, 0.05, 0.06, 1.1, P.paint); m.box(k * 0.3, 0.06, -0.26, 0.05, 0.6, 0.05, P.paint); m.box(k * 0.3, 0.06, 0.26, 0.05, 1.15, 0.05, P.paint); m.box(k * 0.3, 0.64, 0, 0.08, 0.04, 0.62, P.paint); } m.box(0, 0.42, 0, 0.6, 0.05, 0.56, P.paint); for (let i = 0; i < 5; i++) m.box(-0.22 + i * 0.11, 0.5, 0.27, 0.05, 0.66, 0.03, P.paint);
      torso(m, 0.55, 0.12, 1); skull(m, 0, 1.38, 0.1, 1); m.cyl(0, 1.56, 0.1, 0.13, 0.2, "y", P.tail, 10, 0.02); hat(m, 0, 1.51, 0.1, P.tail); for (const k of [-1, 1]) { path(m, [[k * 0.1, 0.52, 0.08], [k * 0.13, 0.54, -0.36], [k * 0.13, 0.08, -0.46]], 0.026); path(m, [[k * 0.23, 1.13, 0.12], [k * 0.3, 0.86, 0.14], [k * 0.3, 0.72, -0.16]], 0.022); } },
    riser(m) { torso(m, 0.04, 0, 1); skull(m, 0, 0.88, -0.06, 1); hat(m, 0, 1.02, -0.06); for (const k of [-1, 1]) path(m, [[k * 0.23, 0.62, 0], [k * 0.42, 0.5, -0.22], [k * 0.34, 0.04, -0.46]], 0.024); m.blob(0, -0.05, 0, 0.5, P.wood, 1, 0.3, 0.2); },
    windmill(m) { for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (let i = 0; i < 8; i++) { const t = i / 8, w = 0.42 - t * 0.27; m.box(x * w, i * 0.26, z * w, 0.07, 0.27, 0.07, P.paint); } for (let i = 0; i < 7; i++) { const w = 0.84 - i / 7 * 0.5; for (const z of [-1, 1]) m.box(0, 0.2 + i * 0.27, z * w / 2, w, 0.09, 0.03, P.yellow); for (const x of [-1, 1]) m.box(x * w / 2, 0.2 + i * 0.27, 0, 0.03, 0.09, w, P.yellow); } m.box(0, 2.08, 0, 0.32, 0.26, 0.36, P.paint, 0.5); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.5; for (let r = 0.15; r < 0.85; r += 0.1) m.box(Math.cos(a) * r, 2.16 + Math.sin(a) * r, -0.26, 0.17, 0.12, 0.03, P.paint); } },
    sack(m) { m.blob(0, 0.32, 0, 0.38, P.paint, 1, 1, 0.12); m.cyl(0, 0.74, 0, 0.1, 0.18, "y", P.paint, 8, 0.17); },
    birdbox(m) { for (const k of [-0.18, 0.18]) m.box(k, 0, 0, 0.09, 1.1, 0.09, P.wood); m.box(0, 1.1, 0, 0.62, 0.66, 0.42, P.trim); m.box(0, 1.76, 0, 0.72, 0.06, 0.54, P.black); },
    pumpkin(m) { m.blob(0, 0.26, 0, 0.34, P.paint, 1, 0.8, 0.05); m.box(0, 0.5, 0, 0.07, 0.12, 0.07, P.wood); for (const k of [-0.12, 0.12]) m.box(k, 0.3, -0.31, 0.09, 0.09, 0.06, P.head); m.box(0, 0.16, -0.31, 0.26, 0.06, 0.06, P.head); },
    flamingo(m) { bone(m, [0.04, 0, 0], [0.04, 0.6, 0], 0.014); m.blob(0, 0.72, 0.03, 0.2, W, 1, 0.7, 0.05); path(m, [[0, 0.75, -0.15], [0, 1.02, -0.3], [0, 1.2, -0.2]], 0.02); m.box(0, 1.15, -0.32, 0.05, 0.05, 0.16, P.black); },
    bauble(m) { m.blob(0, 0, 0, 0.17, P.paint, 1, 1, 0); m.box(0, 0.16, 0, 0.05, 0.05, 0.05, P.chrome); m.box(0, 0.2, 0, 0.015, 3.5, 0.015, P.black); },
  };
  // map meters. most things look at the street, which is west
  const AT = { x: -7460, y: 1541, wall: [-7449.2, 1532, 1547.5] }, FACE = -Math.PI / 2;
  const RED = [3.6, 0.12, 0.3], GRN = [0.1, 2.2, 0.7], BLU = [0.25, 0.5, 3], ORG = [3, 0.95, 0.08], PNK = [2.4, 0.3, 1.5], PUR = [1.2, 0.25, 2.8], WHT = [1.7, 1.8, 2.1];
  function place(c, prop) {
    const mo = new Date().getMonth(), xmas = mo === 11, spooky = mo === 9, G = 2.05, L = c.strings = []; let n = 0;
    const put = (k, x, y, a = 0, s = 1, col = 0xb5161c) => { prop(k, x, y, 0, FACE + a, col); const p = c.props[c.props.length - 1]; p.s = s; return p; };
    const lamp = (x, y, z, col, spill = 0, size = 0.2) => L.push({ x, y, z, i: n++, c: col, spill, size });
    const run = (x0, y0, x1, y1, z, step, cols, spill = 5) => { const d = Math.hypot(x1 - x0, y1 - y0), k = Math.max(1, Math.round(d / step)); for (let i = 0; i <= k; i++) lamp(x0 + (x1 - x0) * i / k, y0 + (y1 - y0) * i / k, z, cols[i % cols.length], i % 5 === 2 ? spill : 0); };
    const main = spooky ? ORG : RED;
    // the pirate, by the driveway, wearing most of the lights
    put("pirate", -7453.5, 1531.6, 0.15, G); put("sack", -7452.6, 1533.6, 0, 1.3, 0xa8101a);
    if (xmas || spooky) { for (const [y, z] of [[-0.34, 0.9], [-0.33, 1.9], [0.34, 0.9], [0.33, 1.9], [-0.7, 2.7], [0.7, 2.7], [-0.85, 2.1], [0.9, 2.0], [0, 2.4], [-0.3, 3.0], [0.3, 3.0], [0, 3.3], [-0.2, 2.6], [0.2, 2.6]]) for (let k = 0; k < 2; k++) lamp(-7453.7 + k * 0.4, 1531.6 + y, z + k * 0.2, (n * 7) % 5 === 0 ? BLU : main, n % 9 === 0 ? 8 : 0); for (let i = 0; i < 9; i++) lamp(-7452.6 + Math.cos(i * 0.7) * 0.5, 1533.6 + Math.sin(i * 0.7) * 0.5, 0.3 + i * 0.07, main, i === 4 ? 6 : 0); run(-7453, 1530.6, -7458.5, 1528.9, 0.1, 0.35, [main], 4); lamp(-7455.6, 1532.4, 2.2, WHT, 3, 0.3); }
    // the other giant, over by the pergola
    put("giant", -7453.2, 1546.4, -0.25, G);
    // windmill, and the dog that guards it
    put("windmill", -7459.4, 1535.2, 0.5, 1.1, 0x27507e); put("bonedog", -7461.2, 1533, -0.2, 1.35); lamp(-7462.7, 1533.2, 1.05, GRN, 2.5, 0.22);
    put("rocker", -7464.6, 1542.2, 0.5, 1.05, 0xc4561a); put("riser", -7466.4, 1538.6, -0.2, 1.1); put("flamingo", -7450.8, 1541, 0.6, 1);
    if (xmas || spooky) for (let i = 0; i < 12; i++) lamp(-7466.4 + Math.cos(i * 1.9) * 0.4, 1538.6 + Math.sin(i * 1.9) * 0.4, 0.15 + i * 0.07, ORG, i === 5 ? 6 : 0);
    put("bonedogbow", -7469.6, 1548.6, 0.5, 1.3); lamp(-7471, 1548, 0.3, GRN, 2.5, 0.22); put("birdbox", -7471.4, 1550.2, 0, 1.2); if (xmas) for (let i = 0; i < 14; i++) lamp(-7471.4 + Math.cos(i * 0.9) * 0.8, 1550.2 + Math.sin(i * 0.9) * 0.8, 0.3 + (i % 4) * 0.22, WHT, i === 6 ? 3 : 0, 0.14);
    if (xmas) {                                    // canes: a stem and a hook, all bulbs
      for (const [x, y, dx, dy, k, col] of [[-7470.5, 1541.4, 0, 0.95, 5, RED], [-7466, 1534.6, 0.95, 0.1, 5, GRN]]) for (let i = 0; i < k; i++) { for (let j = 0; j < 4; j++) lamp(x + dx * i, y + dy * i, 0.15 + j * 0.24, col, j === 1 ? 4 : 0); lamp(x + dx * i + 0.18, y + dy * i + 0.1, 1.08, col); lamp(x + dx * i + 0.34, y + dy * i + 0.18, 0.92, col); }
      for (const [x, y, z, col] of [[-7463, 1546, 3.4, 0x7a2fa8], [-7466.5, 1544.4, 3.9, 0x2c8a4a], [-7461.2, 1539.4, 3.2, 0xb8962a], [-7467.8, 1546.8, 3, 0x2a4fb0]]) put("bauble", x, y, 0, 1.6, col).z = z;
    }
    if (spooky) for (const [x, y] of [[-7462.5, 1531.2], [-7455, 1535], [-7467, 1535], [-7452, 1543], [-7468.5, 1544], [-7463.5, 1548]]) put("pumpkin", x, y, 0, 1, 0xd9640c);
    // the porch is lit all year
    const [wx, wy0, wy1] = AT.wall; run(wx, wy0, wx, wy1, 2.5, 0.42, spooky ? [ORG, PUR] : [BLU, PNK, PUR, BLU], 7);
  }
  window.YARD_BUILD = BUILD;                     // propGeometry looks here for shapes it doesn't know
  return { KINDS, AT, place };
})();
