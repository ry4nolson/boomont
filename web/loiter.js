// no loitering: an empty lot on 11th with everybody people made (guests.js) standing around in it. ryan: "Make an area that has all of the UGC characters just hanging out."
// and "Ya, they should still be NPC bystanders too", so they're only here while you are. leave and they go back to walking the sidewalks. the name, the signs and the couches are ours.
// everybody on the list gets a spot and keeps it. SPOTS is in the order they fill up, so it looks busy with 28 and it holds 100. main.js gets this file once the title's up, places.js has the ground.
"use strict";
window.LOITER = (() => {
  const NAME = "no loitering", O = [-974, 560], U_ = [1, 0], V_ = [0, 1], at = (u, v) => ({ x: O[0] + u, y: O[1] + v }), SLAB = [4, 30.5, 24, 56.5], C = at(17, 40), S = GAME.S, PI = Math.PI, COMES = 120, GOES = 155, NEAR = () => touch.on || R3.low ? 4 : 12;
  const mine = c => c.i === Math.floor(C.x / 250) && c.j === Math.floor(C.y / 250), inside = (x, y, e = 0) => x > O[0] + SLAB[0] - e && x < O[0] + SLAB[1] + e && y > O[1] + SLAB[2] - e && y < O[1] + SLAB[3] + e;
  const CARS = [7, 10.4, 13.8, 20.6, 27.4], FIRE = [11, 30.5], BOOM = [27.3, 31.6], FLOOR = [21, 31.6], TABLES = [[9.8, 39.8], [16.4, 42.6], [9.4, 46]], GRILL = [22.2, 45.4], POTTY = [28.3, 54.2], WALL = 29.9, BAGS = [[6.6, 51.6], [14.6, 51.6]], SIGN = [1.4, 41];
  const POLES = [[5, 25], [17, 24.6], [28.9, 25], [28.9, 55.6], [17, 56], [5, 55.6]], ROPE = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [1, 4]], UPTO = 4.6;

  // ---------------------------------------------------------------- where everybody goes: [u, v, which way they look, what they're doing]. 0 looks north, a quarter turn is east
  const to = (u, v, a, b) => Math.atan2(a - u, v - b), ring = (u, v, r, n, turn = 0) => Array.from({ length: n }, (_, i) => { const t = turn + i / n * TAU, a = u + Math.cos(t) * r, b = v + Math.sin(t) * r; return [a, b, to(a, b, u, v), "stand"]; });
  const couch = (u, v, a) => [-0.68, 0, 0.68].map((e, i) => [u + Math.cos(a) * e, v + Math.sin(a) * e, a, i === 1 ? "slump" : "couch"]), table = ([u, v]) => [[-0.5, 1], [0.45, -1], [0.5, 1], [-0.45, -1]].map(([e, s]) => [u + e, v + s * 0.78, s > 0 ? 0 : PI, "table"]);
  const lean = (...l) => l.map(v => [WALL - 0.36, v, -PI / 2, "lean"]), dance = (...l) => l.map(([x, y]) => [FLOOR[0] + x, FLOOR[1] + y, to(x, y, 1.2, 0), "dance"]), line = (a, b) => Array.from({ length: b - a }, (_, i) => [POTTY[0] - 1.9 - (a + i) * 0.95, POTTY[1] + Math.sin((a + i) * 2.1) * 0.12, PI / 2, "wait"]);
  const bag = (i, e) => { const f = i ? 1 : -1; return [BAGS[i][0] + f * 0.9, BAGS[i][1] + e, -f * PI / 2, "stand"]; }, A_ = [11, 27.2, PI], B_ = [7.4, 30.7, PI / 2];
  const GROUPS = [
    couch(...A_), table(TABLES[0]), dance([-1.2, -0.9], [1, 1.3], [-0.4, 1.2], [1.4, -1.1]), [[GRILL[0], GRILL[1] + 0.85, 0, "cook"], [GRILL[0] - 1.3, GRILL[1] + 0.5, 1, "stand"]], lean(37.2, 38.4, 44.6), ring(15.6, 36.4, 0.8, 3, 0.4), table(TABLES[2]), line(0, 3), couch(...B_).slice(0, 2),      // 28. that's how many there were when this went in
    couch(...B_).slice(2), [[14.3, 30.9, -PI / 2, "slump"]], table(TABLES[1]), dance([-2.3, 0.5], [0.2, -2], [2.1, 1.9], [-1.7, 2]), lean(30.4, 45.9, 50.6), [bag(0, -0.4), bag(1, 0.4)], ring(6.4, 36, 0.85, 3, 1), ring(20.6, 50.6, 0.9, 4, 0.7), line(3, 6),
    ring(25.4, 40.6, 0.95, 4, 0.2), ring(25.6, 27, 0.85, 3, 0.1), dance([-2.3, -1.9], [2.4, 0.2], [0.6, 2.4], [-0.5, 0.1]), lean(28, 31.7, 51.8), ring(15.2, 47.5, 0.9, 4, 0.3), [bag(0, 0.6), bag(1, -0.6)], ring(25.9, 49.6, 0.8, 3, 1.2), line(6, 9), ring(20.6, 38.4, 0.85, 4, 0.5), ring(17.4, 27.2, 0.8, 3, 0.9), ring(11.4, 34.8, 0.75, 3, 1.9),
  ], SPOTS_ = GROUPS.flatMap((g, k) => g.map(([u, v, a, how]) => ({ ...at(u, v), a, how, g: k, shut: 0 }))).slice(0, 100);

  // ---------------------------------------------------------------- how they sit, and how they lean
  // everybody's built different, so nobody gets a set height. their own legs and butt get measured against the seat, once: on top of it, shins out in front of it, feet on the ground if they reach.
  // top is how high the seat is, front is how far out it goes, back is where the backrest starts. bones: 0 is hips, 16 and 20 are thighs, then shin, foot, toes
  const LEGS = [0, 16, 17, 18, 19, 20, 21, 22, 23], SINK = 0.02;
  function corners(m) {      // every other corner that's legs or butt, and what it hangs on
    const g = m.geometry.attributes, p = g.position.array, I = g.skI.array, K = g.skW.array, l = []; for (let i = 0; i < p.length / 3; i += 2) { let k = 0; for (let e = 1; e < 4; e++) if (K[i * 4 + e] > K[i * 4 + k]) k = e; if (LEGS.includes(I[i * 4 + k])) l.push([p[i * 3] / 12000, p[i * 3 + 1] / 12000, p[i * 3 + 2] / 12000, I[i * 4 + k], ...[0, 1, 2, 3].flatMap(e => K[i * 4 + e] && LEGS.includes(I[i * 4 + e]) ? [I[i * 4 + e], K[i * 4 + e]] : [])]); } return l;
  }
  function measure(p, P, T, s, legs) {
    const own = m => SHAPE.has(p.mk) ? SHAPE.body(P, m, p.mk) : m, all = [CROP.body(p, P) || P.m[0], P.m[1]].flatMap(m => corners(own(m))), K = p.fit || 1.08 * (p.tall || 1), J = P.J, par = FOLK.data.par, R = {}, f = { y: 0, z: 0, up: [0, 0] };
    for (let n = 0; n < 8; n++) {
      legs(f.up); for (const b of LEGS) { const i = b * 4, o = P.A, x = T[i], y = T[i + 1], z = T[i + 2], w = T[i + 3], X = o[i], Y = o[i + 1], Z = o[i + 2], V = o[i + 3], q = new THREE.Quaternion(x, y, z, w).multiply(new THREE.Quaternion(X, Y, Z, V)), e = new THREE.Matrix4().makeRotationFromQuaternion(q).elements, c = b ? R[par[b]](J[b * 3], J[b * 3 + 1], J[b * 3 + 2]) : [0, 0, 0]; R[b] = (u, v, d) => { u -= J[b * 3]; v -= J[b * 3 + 1]; d -= J[b * 3 + 2]; return [c[0] + e[0] * u + e[4] * v + e[8] * d, c[1] + e[1] * u + e[5] * v + e[9] * d, c[2] + e[2] * u + e[6] * v + e[10] * d]; }; }
      const at_ = all.map(c => { let y = 0, z = 0, t = 0; for (let e = 4; e < c.length; e += 2) { const q = R[c[e]](c[0], c[1], c[2]), w = c[e + 1]; y += q[1] * w; z += q[2] * w; t += w; } return [y / t * K, z / t * K, c[3]]; });
      for (let k = 0; k < 4; k++) { let y = 9, z = 9; for (const q of at_) if ((q[2] === 0 || q[2] === 16 || q[2] === 20) && q[1] + f.z < s.front && q[1] + f.z > -s.back) y = Math.min(y, q[0]); f.y = s.top - SINK - y; for (const q of at_) if (q[2] && q[0] + f.y < s.top - SINK - 0.01) z = Math.min(z, q[1]); f.z = Math.max(0, s.front + 0.01 - z); }
      let off = 0; [16, 20].forEach((b, i) => { let y = 9; for (const q of at_) if (q[2] > b && q[2] < b + 4) y = Math.min(y, q[0]); y += f.y; f["foot" + i] = y; const was = f.up[i]; f.up[i] = clamp(was - y / 0.45, -0.3, 0.45); off = Math.max(off, Math.abs(was - f.up[i])); }); if (off < 0.02) break;
    }
    return f;
  }
  let sized = -1;
  function sit(s, slouch, arms) {
    return (p, a, setQ, aim, { T, P, h }) => {
      const t = U.uT.value + a.seed * 40, k0 = P.J[1] / FOLK.data.hips, K = p.fit || 1.08 * (p.tall || 1), br = Math.sin(t * 1.4) * 0.01, look = p.eye ?? Math.sin(t * 0.23) * Math.sin(t * 0.61 + 1) * 0.6, e = a.seed; p.gaze = (p.gaze || 0) + (look - (p.gaze || 0)) * 0.06;
      for (const [b, x] of [[0, -slouch * 0.8], [1, -slouch], [2, -slouch + br], [3, -slouch * 0.5 + br], [4, 0.02], [5, slouch * 0.7]]) setQ(b, x, b === 5 ? Math.tan(-p.gaze / 2) : b === 4 ? Math.tan(-p.gaze / 5) : 0, 0, 1);
      for (const [s, k] of [[6, 1], [11, -1]]) {
        const up = k * (e - 0.5) > 0; if (arms === 2) { aim(s + 1, k, 1, [0.25, -0.72, 0.62]); aim(s + 2, k, 1, [up ? -0.35 : -0.15, up ? 0.75 : 0.08, 1]); for (const q of [3, 4]) aim(s + q, k, 1, [-0.45, up ? 0.5 : -0.1, 0.9]); }
        else if (up && arms) { aim(s + 1, k, 1, [1, -0.3, -0.25]); aim(s + 2, k, 1, [1, 0.1, -0.1]); for (const q of [3, 4]) aim(s + q, k, 1, [0.9, -0.35, 0.1]); } else { aim(s + 1, k, 1, [0.38, -0.88, 0.1]); aim(s + 2, k, 1, [-0.12, -0.25, 1]); for (const q of [3, 4]) aim(s + q, k, 1, [-0.1, -0.5, 0.9]); }
      }
      const legs = rise => [[16, 1], [20, -1]].forEach(([l, k], i) => { const far = arms === 2 ? 0 : k * (e - 0.5) > 0 ? 0.5 : 0.12; aim(l, k, 0, [0.14 + e * 0.1, rise[i], 1]); aim(l + 1, k, 0, [0.03, -1, far]); for (const q of [2, 3]) setQ(l + q, far > 0.3 ? -0.2 : 0, k * 0.12, 0, 1); });
      let f = p.sits; if (!f || f.P !== P) { if (sized === U.uT.value) f = { y: s.top + 0.1, z: 0.05, up: [0, 0] }; else { sized = U.uT.value; f = p.sits = Object.assign(measure(p, P, T, s, legs), { P }); } } legs(f.up);      // one a frame, it's a few ms. they're far off when they show up, so a guess does till it's their turn h[0] = 0; h[1] = (f.y / K - P.J[1]) / k0; h[2] = (f.z / K - P.J[2]) / k0;
    };
  }
  // back on the wall, one foot up on it
  function prop(p, a, setQ, aim, { h }) {
    const t = U.uT.value + a.seed * 40, br = Math.sin(t * 1.4) * 0.01, up = a.seed > 0.5 ? 1 : -1; p.gaze = (p.gaze || 0) + ((p.eye ?? Math.sin(t * 0.2) * Math.sin(t * 0.5 + 1) * 0.7) - (p.gaze || 0)) * 0.06; h[0] = 0; h[1] = -0.022; h[2] = -0.02; for (const [b, x] of [[0, -0.05], [1, -0.03], [2, br], [3, 0.03 + br], [4, 0.05], [5, 0.08]]) setQ(b, x, b === 5 ? Math.tan(-p.gaze / 2) : b === 4 ? Math.tan(-p.gaze / 5) : 0, 0, 1);
    for (const [s, l, k] of [[6, 16, 1], [11, 20, -1]]) { aim(s + 1, k, 1, [0.3, -0.95, -0.12]); aim(s + 2, k, 1, [-0.12, -0.95, 0.42]); for (const q of [3, 4]) aim(s + q, k, 1, [-0.25, -0.95, 0.2]); if (k === up) { aim(l, k, 0, [0.06, -0.86, 0.52]); aim(l + 1, k, 0, [0, -0.62, -0.78]); for (const q of [2, 3]) setQ(l + q, 0.5, 0, 0, 1); } else { aim(l, k, 0, [0.03, -1, 0.17]); aim(l + 1, k, 0, [0, -1, 0.13]); for (const q of [2, 3]) setQ(l + q, 0, k * 0.1, 0, 1); } }
  }
  const SOFA = { top: 0.44, front: 0.42, back: 0.3 }, DO = { couch: sit(SOFA, 0.13, 1), slump: sit(SOFA, 0.24, 0), table: sit({ top: 0.465, front: 0.13, back: 0.16 }, -0.1, 2), lean: prop };

  // ---------------------------------------------------------------- the stuff. it all falls over
  const WT = [0.93, 0.92, 0.88], RED = [0.7, 0.04, 0.03], INK_ = [0.05, 0.05, 0.06], WOOD = [0.5, 0.35, 0.2], ST = [0.5, 0.52, 0.54], CMU = [0.6, 0.58, 0.54], BLUE = [0.07, 0.2, 0.5], dim = (c, k) => c.map(v => v * k);
  function place(c) {
    if (!mine(c)) return; for (const k of ["autoSpots", "lotSpots", "lotLamps", "trees"]) if (c[k]) c[k] = c[k].filter(s => !(Array.isArray(s) ? inside(s[0], s[1], 1.5) : inside(s.x, s.y, 1.5) || s.x < O[0] + SLAB[1] && s.x > O[0] - 1 && s.y > O[1] + 14 && s.y < O[1] + 58)); c.props = c.props.filter(q => !inside(q.x, q.y, 1));
    c.lotSpots = c.lotSpots || []; for (const u of CARS) c.lotSpots.push({ ...at(u, 19.4), a: PI });
    POLES.forEach((q, i) => c.lamps.push({ ...at(...q), z: UPTO + 0.1, wall: 14, lot: 1, rgb: i % 2 ? [1.6, 0.95, 1.5] : [1.8, 1.25, 0.75], get off() { return up_[i] && up_[i].hit; } })); c.lamps.push({ ...at(SIGN[0], SIGN[1] + 0.6), z: 4.8, wall: 8, lot: 1, rgb: [1.5, 1.4, 1.3], get off() { return up_[6] && up_[6].hit; } });      // one on every pole, and one on the sign. they go out when it goes down
  }
  const up_ = [], dip = t => UPTO - Math.sin(t * PI) * 0.75;      // how far the lights hang down, t is how far along
  function raise(c, { loose, box, bucket }) {
    if (!mine(c)) return; const H = { at, U_, V_, A: 0 }, { B, b, stand, flat, limb, blob, P } = PIPEYARD.tools(bucket, box, H), side = PIPEYARD.tools(bucket, box, { at: (a, b) => at(b, -a), U_: [0, -1], V_: U_, A: 0 }), put = (k, u, v, a, hw, hl, ht, draw, o) => { const q = at(u, v); loose(k, q.x, q.y, a, hw, hl, ht, draw, o); return c.things && c.things[c.things.length - 1]; };
    // words facing 11th (f is -1) or away from it
    const west = (t, u, v, h, W, col, w, f = -1) => side.stand(t, -v, u, h, W, f, col, w);
    // a little sign on a post, looking at 11th. everybody under it is doing exactly that
    const no = (t, u, v) => put("nosign", u, v, 0, 0.3, 0.45, 2.1, () => { limb([u, 0, v], [u, 2.1, v], 0.035, 0.035, ST, 6); B(u - 0.05, v, 1.25, 0.03, 0.8, 0.95, WT); west("NO", u - 0.075, v, 1.68, 0.4, RED, 0.9); west(t, u - 0.075, v, 1.38, 0.82, RED, 0.8); }, { keep: 0.9, hard: 0.8, col: WT });
    // the big one. it reads from both ways down 11th
    { const [u, v] = SIGN, W = 4.6; up_[6] = put("loitersign", u, v, 0, W / 2, 0.16, 4.7, () => { for (const e of [-1, 1]) limb([u + e * 2, 0, v], [u + e * 2, 4.5, v], 0.1, 0.1, ST, 7); B(u, v, 1.45, W, 3, 0.16, WT); for (const f of [1, -1]) { const n = v + f * 0.1; B(u, v + f * 0.085, 3.2, W - 0.2, 1.1, 0.02, RED); stand("NO LOITERING", u, n, 3.47, W - 0.6, f, WT, 0.8); stand("LOITERING NOW", u - f * 0.65, n, 2.52, 2.75, f, INK_, 0.8); stand("ALLOWED", u - f * 1.23, n, 1.75, 1.6, f, INK_, 0.8); stand("0", u + f * 1.5, n, 1.68, 0.3, f, RED, 0.9); } }, { keep: 0.7, hard: 4, col: RED }); }
    // the wall, a letter to every piece
    [..."NO LOITERING"].forEach((k, i) => { const v = 26.5 + i * 2.52; put("blockwall", WALL, v, 0, 0.12, 1.25, 2.7, () => { B(WALL, v, 0, 0.2, 2.6, 2.5, dim(CMU, 0.96 + (i * 7 % 5) * 0.02)); B(WALL, v, 2.6, 0.28, 0.1, 2.52, dim(CMU, 0.8)); for (let h = 0.4; h < 2.5; h += 0.4) B(WALL - 0.101, v, h, 0.006, 0.02, 2.5, dim(CMU, 0.72)); if (k !== " ") west(k, WALL - 0.13, v, 0.42, k === "I" ? 0.5 : 1.25, i % 4 === 3 ? dim(RED, 1.1) : RED, 0.95); if (i === 7) west("NO LEANING", WALL - 0.14, v, 2.3, 1.4, INK_, 0.7); }, { keep: 0.5, hard: 5, col: CMU }); });
    // string lights. every pole's got its half of every wire
    POLES.forEach(([u, v], i) => { const mine_ = ROPE.filter(r => r.includes(i)).map(r => POLES[r[0] === i ? r[1] : r[0]]), t = put("lightpole", u, v, 0, 0.14, 0.14, UPTO + 0.2, () => { limb([u, 0, v], [u, UPTO + 0.15, v], 0.07, 0.055, WOOD, 7); limb([u, 0, v], [u, 0.28, v], 0.26, 0.2, [0.75, 0.3, 0.08], 10); for (const [x, y] of mine_) for (let j = 0; j < 6; j++) { const a = j / 12, z = (j + 1) / 12, q = s => [lerp(u, x, s), dip(s), lerp(v, y, s)]; limb(q(a), q(z), 0.012, 0.012, INK_, 3); if (j) blob(...q(a).map((n, e) => e === 1 ? n - 0.07 : n), 0.05, 0.06, 0.05, [1, 0.85, 0.5], 5, 4); } }, { keep: 0.8, hard: 2.5, col: WOOD }); up_[i] = t; const L = c.strings = (c.strings || []).filter(s => s.loit !== i); for (const [x, y] of mine_) for (let j = 1; j < 6; j++) { const a = j / 12; L.push({ ...at(lerp(u, x, a), lerp(v, y, a)), z: dip(a) - 0.07, size: 0.14, c: [[1, 0.75, 0.35], [1, 0.4, 0.3], [0.5, 0.8, 1]][(j + i) % 3], spill: j === 3 ? 6 : 0, i: i * 10 + j, p: t, loit: i }); } });
    // couches somebody left here. a is which way you're looking when you're on it
    const sofa = (u, v, a, w, col, k = "couch") => { const X = Math.cos(a), Y = Math.sin(a), G = (e, d, h, W, T, D, c2) => { const q = at(u + X * e + Y * d, v + Y * e - X * d); box(q.x, h, q.y, W, T, D, a, "kit", c2); }, s = (w - 0.4) / Math.round((w - 0.4) / 0.68), n = Math.round((w - 0.4) / 0.68); put(k, u, v, a, w / 2, 0.45, 0.85, () => { G(0, -0.02, 0.08, w, 0.22, 0.86, dim(col, 0.8)); G(0, -0.36, 0.1, w, 0.74, 0.22, col); for (const e of [-1, 1]) G(e * (w / 2 - 0.1), 0, 0.1, 0.2, 0.52, 0.9, dim(col, 0.92)); for (let i = 0; i < n; i++) { const e = (i - (n - 1) / 2) * s; G(e, 0.08, 0.3, s - 0.03, 0.14, 0.68, dim(col, 1.12 - (i % 2) * 0.08)); G(e, -0.24, 0.42, s - 0.04, 0.4, 0.14, dim(col, 1.06)); } }, { keep: 0.72, hard: 2, col }); };
    sofa(...A_, 2.44, [0.34, 0.2, 0.12]); sofa(...B_, 2.44, [0.2, 0.3, 0.22]); sofa(14.3, 30.9, -PI / 2, 1.08, [0.42, 0.34, 0.24], "recliner"); no("SITTING", 7.8, 27.6);
    { const [u, v] = FIRE; put("firebarrel", u, v, 0, 0.3, 0.3, 0.9, () => { const r = [0.3, 0.17, 0.1]; for (const [a, z] of [[0, 0.3], [0.3, 0.6], [0.6, 0.88]]) { limb([u, a, v], [u, z, v], 0.29, 0.29, dim(r, 1 - a * 0.5), 14); limb([u, z - 0.02, v], [u, z + 0.01, v], 0.305, 0.305, dim(r, 0.8), 14); } limb([u, 0.86, v], [u, 0.87, v], 0.27, 0.01, [0.9, 0.3, 0.05], 14); for (const t of [0.4, 2.4, 4.3]) limb([u + Math.cos(t) * 0.2, 0.55, v + Math.sin(t) * 0.2], [u - Math.cos(t) * 0.16, 1.1, v - Math.sin(t) * 0.16], 0.035, 0.03, WOOD, 5); }, { keep: 0.85, hard: 1.2, col: [0.3, 0.17, 0.1] }); }
    // the dance floor is plywood and tape
    { const s = 1.1; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const u = FLOOR[0] + (i - 3) * s, v = FLOOR[1] + (j - 3) * s, y = 0.1; b.quad(P(u, y, v), P(u + s - 0.03, y, v), P(u + s - 0.03, y, v + s - 0.03), P(u, y, v + s - 0.03), [0, 1, 0], [[0.75, 0.12, 0.4], [0.1, 0.45, 0.6], [0.8, 0.6, 0.12]][(i + j) % 3].map(k => k * (0.85 + (i * 5 + j * 3) % 4 * 0.05))); } } no("DANCING", 17.1, 30);
    for (const e of [-1, 1]) { const [u, v0] = BOOM, v = v0 + e * 1.15; put("speaker", u, v, 0, 0.34, 0.36, 1.5, () => { B(u, v, 0.06, 0.62, 1.4, 0.68, INK_); for (const [h, r] of [[0.48, 0.26], [1.08, 0.18]]) { limb([u - 0.31, h, v], [u - 0.335, h, v], r, r, [0.25, 0.25, 0.27], 14); limb([u - 0.335, h, v], [u - 0.34, h, v], r * 0.8, r * 0.25, [0.1, 0.1, 0.11], 14); } }, { keep: 0.8, hard: 1.5, col: INK_ }); }
    { const [u, v] = BOOM; put("boombox", u, v, 0, 0.3, 0.45, 0.95, () => { for (let i = 0; i < 2; i++) B(u, v, 0.06 + i * 0.26, 0.4, 0.24, 0.5, i ? [0.15, 0.35, 0.6] : [0.65, 0.2, 0.1]); B(u, v, 0.58, 0.2, 0.3, 0.74, ST); for (const e of [-0.23, 0.23]) limb([u - 0.1, 0.73, v + e], [u - 0.115, 0.73, v + e], 0.1, 0.1, INK_, 12); limb([u, 0.98, v - 0.25], [u, 0.98, v + 0.25], 0.015, 0.015, INK_, 5); }, { keep: 0.94, hard: 0.5, col: ST }); }
    TABLES.forEach(([u, v], i) => put("picnic", u, v, 0, 1, 0.95, 0.8, () => { const w = dim(WOOD, 0.95 + i * 0.08); for (let j = -2; j < 3; j++) B(u, v + j * 0.15, 0.74, 1.9, 0.045, 0.14, dim(w, 1 + (j & 1) * 0.08)); for (const e of [-1, 1]) { for (const d of [0, 0.15]) B(u, v + e * (0.72 + d), 0.42, 1.9, 0.045, 0.14, w); for (const x of [-0.7, 0.7]) limb([u + x, 0, v + e * 0.72], [u + x, 0.74, v + e * 0.22], 0.045, 0.045, w, 4); } for (const x of [-0.7, 0.7]) B(u + x, v, 0.37, 0.05, 0.09, 1.72, w); for (const [x, y, col] of [[-0.6, 0.1, RED], [0.1, -0.2, [0.1, 0.3, 0.7]], [0.62, 0.16, RED], [0.3, 0.2, WT]]) limb([u + x, 0.785, v + y], [u + x, 0.9, v + y], 0.03, 0.04, col, 7); if (i < 2) B(u - 0.12, v, 0.785, 0.36, 0.05, 0.36, [0.72, 0.55, 0.36]); }, { keep: 0.78, hard: 2, col: WOOD }));
    { const [u, v] = GRILL; put("grill", u, v, 0, 0.6, 0.35, 1.15, () => { for (const e of [-0.4, 0.4]) for (const d of [-0.2, 0.2]) limb([u + e, 0, v + d], [u + e, 0.62, v + d], 0.025, 0.025, INK_, 4); limb([u - 0.52, 0.78, v], [u + 0.52, 0.78, v], 0.27, 0.27, INK_, 12); B(u, v + 0.02, 0.86, 0.96, 0.012, 0.44, ST); for (let i = 0; i < 5; i++) blob(u - 0.36 + i * 0.18, 0.9, v + (i % 2) * 0.14 - 0.05, 0.06, 0.03, 0.06, [0.3, 0.13, 0.06], 7, 4); B(u + 0.78, v, 0.72, 0.4, 0.03, 0.4, WOOD); limb([u - 0.3, 1, v - 0.16], [u - 0.3, 1.35, v - 0.16], 0.05, 0.05, INK_, 6); }, { keep: 0.85, hard: 1.2, col: INK_ }); no("GRILLING", u + 1.8, v + 0.6); }
    { const [u, v] = POTTY, T = [0.1, 0.32, 0.3]; put("potty", u, v, 0, 0.6, 0.6, 2.35, () => { B(u, v, 0.06, 1.15, 2.1, 1.15, T); B(u, v, 2.16, 1.22, 0.14, 1.22, WT); B(u - 0.58, v, 0.16, 0.03, 1.85, 0.85, dim(T, 1.25)); west("USED TO WORK", u - 0.605, v, 1.55, 0.78, WT, 0.8); B(u - 0.61, v + 0.3, 1, 0.03, 0.06, 0.12, RED); limb([u + 0.4, 2.3, v + 0.4], [u + 0.4, 2.65, v + 0.4], 0.05, 0.05, WT, 6); }, { keep: 0.8, hard: 1.6, col: T }); no("LINES", u - 1.4, v - 1.2); }
    BAGS.forEach(([u, v], i) => { const f = i ? -1 : 1; put("cornhole", u, v, 0, 0.6, 0.32, 0.35, () => { const col = i ? BLUE : RED, q = (x, y, z) => P(u + x * f, y, v + z); b.quad(q(0.6, 0.12, -0.3), q(0.6, 0.12, 0.3), q(-0.6, 0.38, 0.3), q(-0.6, 0.38, -0.3), [0.2 * f, 0.97, 0], col); B(u, v, 0.03, 1.1, 0.1, 0.56, WOOD); B(u - 0.5 * f, v, 0.05, 0.05, 0.3, 0.56, WOOD); limb([u - 0.36 * f, 0.335, v], [u - 0.361 * f, 0.342, v], 0.09, 0.09, INK_, 10); for (const [x, z, k] of [[0.9, 0.3, 0], [0.2, -0.15, 1], [1.5, -0.4, 1]]) B(u + x * f, v + z, x < 0.6 ? 0.23 : 0.08, 0.14, 0.05, 0.14, k ? BLUE : RED); }, { keep: 0.92, hard: 0.6, col: WOOD }); });
    for (const [u, v, col] of [[13.4, 28.6, BLUE], [20.2, 46.8, RED], [25.6, 29, [0.1, 0.4, 0.3]]]) put("cooler", u, v, 0, 0.36, 0.24, 0.45, () => { B(u, v, 0.05, 0.66, 0.32, 0.4, col); B(u, v, 0.37, 0.7, 0.07, 0.44, WT); }, { keep: 0.93, hard: 0.5, col });
    no("STANDING", 13.9, 36.2); no("PARKING", 17.2, 22.4); flat("NO LOITERING", 16.6, 40.3, 0.1, 9, [0.72, 0.56, 0.1], 0.8);      // for whoever's straight above
  }

  // ---------------------------------------------------------------- who's here. everybody on the list has a spot, and it's the same one all night
  const has = new Map(); let here = [], t = 0, fast = 0, calm = 0, rest = 2, n = 0;
  const off = () => S.state !== "play" || DEMO.on || STRESS.on, take = p => { const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); }, D = p => Math.hypot(p.x - car.x, p.y - car.y);
  const drop = p => { p.loiter.who = null; Object.assign(p, { loiter: null, job: null, bend: null, party: 0, chat: 0, rough: 0, amp: 0, left: 0, eye: undefined }); here = here.filter(q => q !== p); };
  // one of them's had enough. they run, and then they're just somebody on the sidewalk. the spot stays empty for a bit
  function bolt(p, x, y) { p.loiter.shut = rand(30, 60); p.loiter.ran = 1; drop(p); if (p.down) return; NPC.joinWalk(p); const a = Math.atan2(p.y - y, p.x - x) + rand(-0.4, 0.4); p.flee = rand(4, 8); p.fx = Math.cos(a); p.fy = Math.sin(a); if (Math.random() < 0.25) SFX.scream(p); }
  function scare(x, y, rad) { const l = here.filter(p => Math.hypot(p.x - x, p.y - y) < rad + 3); for (const p of l) bolt(p, x, y); if (l.length > 3 && calm <= 0 && !off() && !MISSIONS.cur) { calm = 20; HUD.toast(pick(["the sign finally worked.", "everybody had somewhere to be.", "well, now it's just a parking lot."]), 2.6); } }
  function come(q, s) {
    const p = makePerson(s.x, s.y, { a: s.a, look: s.a, hp: 40, job: "loiter", guest: q, tall: 1, wide: 1, cap: null }); LOOKS.dress(p, q.look); p.loiter = s; s.who = p; s.t = 0; p.bend = DO[s.how] || null; if (s.how === "dance") p.party = 1; p.rough = 1; people.push(p); here.push(p);
  }
  function fill(dt) {
    if ((t -= dt) > 0) return; t = fast > 0 ? 0.03 : 0.12; GUESTS.all(); const live = GUESTS.list, ids = new Set(live.map(q => q.id)); for (const [id] of has) if (!ids.has(id)) has.delete(id);
    for (const q of live) {
      let s = has.get(q.id); if (!s) { const used = new Set(has.values()); s = SPOTS_.find(s => !used.has(s)); if (!s) return; has.set(q.id, s); } if (!q.ok || s.who || s.shut > 0) continue; if (fast <= 0 && D(s) < 70 && NPC.seen(s.x, s.y, 1) && ((s.wait = (s.wait || 0) + 0.12) < 3 || s.ran || D(s) < 14)) continue;      // nobody pops in right in front of you. but the first time, some of them are still getting dressed, so they show up when they're ready
      const p = people.find(p => p.guest && p.guest.id === q.id); if (p) { if (p.down || fast <= 0 && NPC.seen(p.x, p.y, 1) && D(p) < 90) continue; take(p); } come(q, s); return;      // they were out walking. once you can't see that one, they're over here
    }
  }
  const NODS = ["{} nods at you.", "{} looked up, then back down.", "{} doesn't say much.", "{} gave you the chin."];
  function talk(dt) {
    if ((rest -= dt) > 0) return; rest = 0.4; if (S.stars || S.dead || S.busted || MISSIONS.cur || GAME.shop || Math.hypot(car.vx, car.vy) > 6) return; const r = car === player ? 7 : 9; let f = null, best = 99; for (const p of here) { const d = D(p); if (d > r || p.down) continue; const k = d + (n - (p.loiter.said ?? -99) < 6 ? 6 : 0); if (k < best) { best = k; f = p; } } if (!f) return;
    const q = f.guest, s = q.lines.length ? GUESTS.line(q) : null, long = s ? 2 + s.length * 0.05 : 2.2; if (HUD.chat(s ? `${q.name}: "${s}"` : pick(NODS).replace("{}", q.name), long)) { f.loiter.said = n++; f.loiter.t = long; rest = long + 1.6; if (s) window.GRIPES?.read(f, s); } else if (s) GUESTS.line(q, -1);
  }
  let px = 0, py = 0;
  hooks.step.push(dt => {
    const d = Math.hypot(car.x - C.x, car.y - C.y); calm -= dt; fast -= dt; if (Math.hypot(car.x - px, car.y - py) > 60) fast = 2.5; px = car.x; py = car.y;      // you just showed up out of nowhere, so they can too
    if (off() || d > GOES) { if (here.length) for (const p of [...here]) { take(p); drop(p); } for (const s of SPOTS_) s.shut = s.ran = s.wait = 0; return; } for (const s of SPOTS_) if (s.shut > 0) s.shut -= dt; if (d < COMES) fill(dt);
    for (const p of [...here]) {
      const s = p.loiter; if (!s) continue; if (!p.guest) take(p); /* ryan pulled that one */ if (!p.guest || !people.includes(p)) { drop(p); continue; } if (p.down) { scare(p.x, p.y, 9); continue; } if (p.flee > 0 || p.hp < 40) { bolt(p, car.x, car.y); continue; }
      const c = D(p), look = Math.atan2(car.x - p.x, -(car.y - p.y)), on = c < 6 && Math.hypot(car.vx, car.vy) < 5; Object.assign(p, { x: s.x, y: s.y, vx: 0, vy: 0, amp: 0, left: 0 }); s.t -= dt;
      if (p.bend) { p.a = s.a; p.look = s.a; p.eye = on ? clamp(angDiff(look, s.a), -1.1, 1.1) : undefined; } else if (s.how === "dance") p.look = p.a = s.a + Math.sin(clock * 0.4 + s.x * 9) * 0.5; else p.look = on && (s.t > 0 || c < 3) ? look : s.a; p.chat = s.t > 0 || s.how === "stand" && Math.floor(clock / 4 + s.g * 1.7) % 3 === (s.x * 10 | 0) % 3 ? 1 : 0;
    }
    talk(dt);
  });

  // ---------------------------------------------------------------- every frame: who gets the good body, the number on the sign, the fire, and the smoke off the grill
  let M = null, puff = 0, clock = 0; const up = k => WORLD.near(C.x, C.y, 30).some(c => (c.things || []).some(t => t.k === k && !t.hit));
  hooks.frame.push((dt, night) => {
    clock += dt; if (Math.hypot(car.x - C.x, car.y - C.y) > 260) { if (M && M[0].visible) for (const m of M) m.count = 0; return; } const cam = R3.camera.position, l = here.map(p => [Math.hypot(p.x - cam.x, p.y - cam.z), p]).sort((a, b) => a[0] - b[0]), k = NEAR(); l.forEach(([d, p], i) => { p.rough = i >= k || d > 18 ? 1 : 0; });
    if (!M) { const mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), { fade: 1 }); M = Array.from({ length: 10 }, (_, i) => R3.inst(LETTERING.mold(({ pile }) => LETTERING.write(pile, String(i), (x, y) => [x * 0.1, y * 0.1, 0], [0, 0, 1], RED, 0.95)), mat, 6, [], false)); } for (const m of M) m.count = 0;
    if (up("loitersign")) for (const f of [1, -1]) { const s = String(here.length); [...s].forEach((c, i) => { const m = M[+c], q = at(SIGN[0] + f * (1.5 + (i - (s.length - 1) / 2) * 0.52), SIGN[1] + f * 0.11); R3.place(m, m.count++, q.x, q.y, 2.46, f > 0 ? 0 : PI); }); } for (const m of M) R3.done(m);
    const fire = at(...FIRE), g = at(...GRILL); if (night > 0.02 && up("firebarrel")) { const w = night * (0.8 + Math.sin(clock * 11) * 0.1 + Math.sin(clock * 17.3) * 0.1); R3.light(fire.x, fire.y, 9, 2 * w, 0.9 * w, 0.25 * w); for (let i = 0; i < 9; i++) { const u = (clock * 0.9 + i / 9 + i * i * 0.13) % 1, k = w * (1 - u), e = (1 - u) * 0.14; R3.glow(fire.x + Math.sin(i * 2.4 + clock * 3) * e, fire.y + Math.cos(i * 3.1 + clock * 2.3) * e, 0.85 + u * 0.75, 0.5 * (1 - u * 0.75), 2.4 * k, (1.1 - u * 0.6) * k, 0.18 * k); } }
    if ((puff -= dt) < 0) { puff = 0.35; if (up("grill")) R3.puff({ x: g.x - 0.3, y: g.y - 0.16, z: 1.4, vx: 0.3, vy: -0.2, vz: 0.8, life: 3, size: 0.2, grow: 0.5, r: 0.66, g: 0.66, b: 0.68, a: 0.15 }); }
  });

  { const q = snapToRoad(C.x, C.y, 220, 8); WORLD.landmarks.push({ n: NAME, x: C.x, y: C.y, gx: q.x, gy: q.y, k: 8, look: ["#b3140f", "#ffffff", "#16181c"], big: 1.5 }); }      // big, so the name's there when the map opens, and it gets its pick before the other big ones. ryan couldn't find it
  for (const c of WORLD.near(C.x, C.y, 1)) if (c.trees) { place(c); WORLD.mend(C.x, C.y); }      // that block was already up before this file got here
  // a phone on its side can't fit one more name. these are just dots there till you zoom in. they made the most room, even on a slow phone that gives up early. the next big place that goes in has to bump something too
  { const DOTS = ["marked casket", "went broke high af school", "johnson's deli", "butch llamas football center"]; for (const l of WORLD.landmarks) if (DOTS.includes(l.n)) Object.defineProperty(l, "late", { get: () => innerHeight < 500 ? 1 : 0 }); }
  return { NAME, C, SLAB, SPOTS: SPOTS_, SIGN, at, place, raise, scare, inside, get here() { return here; } };
})();
