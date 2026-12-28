// 11th hour drag. the car show that used to line up on 11th street: 7 at night to 1 in the big empty lot between i-10 and calder. hoods up, lawn chairs out,
// and somebody always doing a burnout in the street. you can too: stop in the road, hold slide and give it gas. the wheel swings the tail around. see burn in game.js.
// this half is the lot: the chairs, the signs, the lights. dragshow.js is the cars and the people, and it loads once you're playing so nobody waits on it to start.
// where it is, when it's on and what's parked there are all made up. it's a car show. nobody races anybody.
"use strict";
const DRAG = (() => {
  const NAME = "11th hour drag", E = Math.PI / 2, C = { x: -970, y: -112 }, ST = { x: -955, y: -116 };
  const JUDGE = { x: -982.5, y: -99 };
  // the stretch of road people do it on. no work crew and no yellow sticks down the middle, somebody'd just hit them
  const street = p => Math.abs(p.x - ST.x) < 8.5 && p.y > -205 && p.y < -42, clear_ = { x: -955, y: -115, r: 112 }, bare = (x, y) => street({ x, y });

  const SEATS_ = [[-967.6, -145], [-967.7, -135.4], [-967.4, -133.6], [-967.6, -124.1], [-967.5, -114.8], [-967.6, -106.8]], SPARE = [[-967.3, -119.4], [-969.4, -98.2], [-985.8, -103.6]], CHAIRCOL = [[0.2, 0.52, 0.36], [0.62, 0.12, 0.1], [0.12, 0.28, 0.6], [0.85, 0.5, 0.1]];
  const POST = [[-978.4, -146], [-978.4, -130], [-978.4, -114], [-978.4, -98]], FRONT = [[-968.8, -141.2], [-968.8, -128.7], [-968.8, -110.5], [-968.8, -96.5]];
  const HANG = [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3], [3, 3]], sag = t => 4.7 - Math.sin(t * Math.PI) * 0.7;
  const mine = c => c.i === Math.floor(C.x / 250) && c.j === Math.floor(C.y / 250), inLot = s => s.x > -992 && s.x < -963 && s.y > -150 && s.y < -48;

  function place(c, prop) {
    if (!mine(c)) return; for (const k of ["autoSpots", "lotSpots"]) if (c[k]) c[k] = c[k].filter(s => !inLot(s)); c.props = c.props.filter(p => !(p.k === "lotlamp" && Math.hypot(p.x + 972, p.y + 134) < 3));
    const L = c.strings = c.strings || []; let i = 0; for (const [p, q] of HANG) for (let k = 0; k < 9; k++) { const t = (k + 0.5) / 9, a = POST[p], b = FRONT[q]; L.push({ x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t), z: sag(t) - 0.1, size: 0.13, c: [1, 0.72, 0.34], spill: k % 4 === 1 ? 7 : 0, i: i++ }); }
    for (const y of [-140, -128, -116, -104]) c.lamps.push({ x: -969.5, y, z: 4.6, wall: 13, lot: 1, rgb: [3, 2.35, 1.45] }); for (const y of [-94.8, -90.4]) c.lamps.push({ x: -967.2, y, z: 3.9, wall: 6, lot: 1, rgb: [2.6, 2, 1.2] }); c.lamps.push({ x: ST.x - 5, y: ST.y, z: 6, wall: 19, rgb: [2.3, 2, 1.5] });
  }

  // ---------------------------------------------------------------- the stuff that never leaves. the chairs stay out all day, that's how you hold a spot
  const WD = [0.42, 0.29, 0.18], BK = [0.05, 0.055, 0.06], IR = [0.6, 0.62, 0.64], WT = [0.92, 0.92, 0.88];
  function raise(c, { loose, box, bucket }) {
    if (!mine(c)) return; const { limb } = CROWBAR.shaper(bucket("kit"), (u, n) => ({ x: u, y: n }), [1, 0], [0, 1]);
    [...SEATS_, ...SPARE].forEach(([x, y], n) => { const a = E + (n > 5 ? [0, 0.5, 2.4][n - 6] : 0), s = Math.sin(a), k = Math.cos(a), col = CHAIRCOL[n % 4], b = (u, h, v, w, t, d, q) => box(x + u * k - v * s, h, y + u * s + v * k, w, t, d, a, "kit", q);
      loose("lawnchair", x, y, a, 0.34, 0.36, 0.95, () => {
        for (const e of [-0.31, 0.31]) { b(e, 0, -0.24, 0.03, 0.62, 0.03, IR); b(e, 0, 0.3, 0.03, 0.5, 0.03, IR); b(e, 0.62, 0.02, 0.055, 0.03, 0.56, WT); b(e, 0.02, 0.03, 0.03, 0.03, 0.56, IR); for (let i = 0; i < 4; i++) b(e, 0.38 + i * 0.158, 0.24 + i * 0.049, 0.03, 0.17, 0.035, IR); }
        for (let i = 0; i < 6; i++) b(0, 0.375, -0.23 + i * 0.09, 0.6, 0.012, 0.075, i & 1 ? WT : col); for (let i = 0; i < 6; i++) b(0, 0.47 + i * 0.088, 0.262 + i * 0.028, 0.6, 0.072, 0.012, i & 1 ? WT : col);
      }, { keep: 0.9, hard: 0.6, col }); });
    for (const [x, y, col] of [[-967.9, -134.5, [0.62, 0.12, 0.1]], [-967.8, -115.9, [0.12, 0.28, 0.6]]]) loose("cooler", x, y, E, 0.33, 0.2, 0.42, () => { box(x, 0, y, 0.62, 0.32, 0.38, E, "kit", col); box(x, 0.32, y, 0.66, 0.09, 0.42, E, "kit", WT); }, { keep: 0.92, hard: 0.6, col });
    for (const [x, y] of [...POST, ...FRONT]) loose("bulbpost", x, y, 0, 0.2, 0.2, 4.8, () => { limb([x, 0, y], [x, 4.8, y], 0.05, 0.04, IR, 6); limb([x, 0, y], [x, 0.34, y], 0.26, 0.24, [0.85, 0.42, 0.08], 10); }, { keep: 0.88, hard: 1.2, col: IR });      // stuck in a bucket of concrete
    for (const [p, q] of HANG) for (let i = 0; i < 5; i++) { const a = POST[p], b = FRONT[q], f = t => [lerp(a[0], b[0], t), sag(t), lerp(a[1], b[1], t)]; limb(f(i / 5), f((i + 1) / 5), 0.015, 0.015, BK, 3); }
    // the tent where the judge is, and one table
    { const x = -986.6, y = -101; loose("canopy", x, y, 0, 1.6, 1.6, 3.1, () => { for (const a of [-1.45, 1.45]) for (const b of [-1.45, 1.45]) limb([x + a, 0, y + b], [x + a, 2.25, y + b], 0.035, 0.035, IR, 5); for (let i = 0; i < 4; i++) { const w = i * E, v = w + E, R = 2.3; bucket("kit").tri([x + Math.cos(w + E / 2) * R, 2.2, y + Math.sin(w + E / 2) * R, 0, 0], [x + Math.cos(v + E / 2) * R, 2.2, y + Math.sin(v + E / 2) * R, 0, 0], [x, 3.15, y, 0, 0], [Math.cos(v) * 0.5, 0.86, Math.sin(v) * 0.5], i & 1 ? [0.88, 0.88, 0.84] : [0.62, 0.12, 0.1]); }
      box(x + 0.6, 0.7, y, 0.75, 0.05, 1.8, 0, "kit", WT); for (const a of [-0.8, 0.8]) box(x + 0.6, 0, y + a, 0.5, 0.7, 0.04, 0, "kit", IR); for (const [a, h] of [[-0.55, 0.24], [-0.3, 0.34], [-0.05, 0.2]]) { box(x + 0.6, 0.75, y + a, 0.11, 0.05, 0.11, 0, "kit", BK); limb([x + 0.6, 0.8, y + a], [x + 0.6, 0.8 + h, y + a], 0.02, 0.06, [0.85, 0.62, 0.16], 8); } }, { keep: 0.75, hard: 1.4, col: WT }); }
    // the signs. the big one's by the way in, two sided, so you see it coming from either end of 11th
    // the letters are shapes (lettering.js). the picture all the store names are in has three rows left, and those are the tattoo shops'
    const board = (t, x, y, a, w, h, e, col, k = w / (LETTERING.wide(t) + 2)) => { const n = [Math.cos(a), Math.sin(a)]; LETTERING.write(bucket("kit"), t, (u, v) => [x + n[0] * e + n[1] * u * k, h + v * k, y + n[1] * e - n[0] * u * k], [n[0], 0, n[1]], col, 0.5); };
    { const x = -967.2, y = -92.6, W = 5; loose("bannersign", x, y, 0, W / 2, 0.15, 3.7, () => { for (const e of [-1, 1]) limb([x + e * (W / 2 + 0.06), 0, y], [x + e * (W / 2 + 0.06), 3.7, y], 0.07, 0.06, WD, 7); box(x, 2.68, y, W, 0.9, 0.07, 0, "kit", BK); box(x, 2.16, y, W * 0.8, 0.7, 0.06, 0, "kit", BK); for (const e of [-1, 1]) { board("11TH HOUR DRAG", x, y, e * E, W - 0.3, 3.13, 0.045, [2.6, 1.5, 0.3]); board("IT'S A CAR SHOW. MOSTLY", x, y, e * E, W * 0.76, 2.42, 0.04, WT); } }, { keep: 0.7, hard: 2, col: WD, legs: [[-W / 2, 0, 0.12, 0.12], [W / 2, 0, 0.12, 0.12]] }); }
    for (const [k, x, y] of [[["NO BURNOUTS", "TILL 7"], -965, -99.6], [["THAT CHAIR'S", "TAKEN"], -966.9, -129.6]]) loose("aframe", x, y, E, 0.85, 0.2, 0.75, () => { box(x, 0, y, 0.34, 0.66, 1.66, 0, "kit", WD); for (const a of [0, Math.PI]) { box(x + Math.cos(a) * 0.172, 0.06, y, 0.012, 0.56, 1.56, 0, "kit", WT); board(k[0], x, y, a, 1.45, 0.47, 0.182, [0.6, 0.1, 0.07]); board(k[1], x, y, a, 0.8, 0.22, 0.182, [0.6, 0.1, 0.07]); } }, { keep: 0.95, hard: 0.5, col: WD });
  }
  // old burnouts. you can see where it happens any time of day
  function marks() { let s = 409; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let n = 0; n < 7; n++) { const x = ST.x + (R() - 0.5) * 4, y = ST.y - 22 + R() * 46, r = 2.4 + R() * 1.4, a0 = R() * 7, m = 12 + R() * 16 | 0; for (const e of [0, 1.45]) for (let i = 0; i < m; i++) { const f = j => [x + Math.cos(a0 + j * 0.22) * (r + e), y + Math.sin(a0 + j * 0.22) * (r + e)], p = f(i), q = f(i + 1); if (Math.abs(p[0] - ST.x) < 6.5) R3.skid(...p, ...q, 0.24, 0, 0.42); } } }

  // the other half. nothing's there to look at until you're driving around anyway
  let show = null; hooks.step.push(() => { if (show !== null || GAME.S.state !== "play" || DEMO.on || STRESS.on) return; show = 0; const s = document.createElement("script"); s.src = "dragshow.js"; s.onerror = () => { s.remove(); setTimeout(() => { show = null; }, 20000); }; document.head.append(s); });
  return { NAME, C, ST, JUDGE, AT: clear_, SEATS: SEATS_, bare, street, place, raise, marks, scare() {}, show: [], loud: [], fans: [], run: null };
})();
