// what's in your hand. a pistol, an smg and a shotgun, and where each person holds one.
// they used to be two little black boxes baked into everybody's model. ryan's hands are half again as big as everybody else's and he wears black
// gloves, so his was in there, it just never came out the other side.
"use strict";
const HELD = (() => {
  const P = PART;
  // a bar that's narrower on top but the same length all the way up. y is the bottom, z the middle
  const bar = (m, y, z, w, h, l, t, k = 0.8) => m.loft([-1, 1].map(e => [[-w / 2, y, z + e * l / 2], [w / 2, y, z + e * l / 2], [w / 2 * k, y + h, z + e * l / 2], [-w / 2 * k, y + h, z + e * l / 2]]), t);
  // a plain yellow (100 and up is a color, shaders.js), and the one that's dull and takes whatever color it's given
  const BUTTER = 100 + 28 * 1024 + 22 * 32 + 8, SKIN = 13;
  // round soft shapes for hands: a tube through some rings, a smooth line for it to follow, and a rounded end
  const clay = m => {
    const N = 10, tube = l => { const at = l.map(q => q.slice(0, 3)), rings = l.map(([f, u, z, r, w = r], i) => { const a = at[Math.max(0, i - 1)], b = at[Math.min(l.length - 1, i + 1)], d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), s = new THREE.Vector3(0, 0, 1).addScaledVector(d, -d.z).normalize(), n = new THREE.Vector3().crossVectors(d, s); return Array.from({ length: N }, (_, k) => { const c = Math.cos(k / N * TAU) * w, e = Math.sin(k / N * TAU) * r; return [-(f + s.x * c + n.x * e) * 10, (u + s.y * c + n.y * e) * 10, (z + s.z * c + n.z * e) * 10]; }); }); m.loft(rings, SKIN); };
    const curve = (l, n) => { const c = new THREE.CatmullRomCurve3(l.map(q => new THREE.Vector3(q[0], q[1], q[2]))); return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, k = t * (l.length - 1), j = Math.min(l.length - 2, k | 0), v = c.getPoint(t); return [v.x, v.y, v.z, lerp(l[j][3], l[j + 1][3], k - j)]; }); }, tip = l => { const [a, b] = l.slice(-2), d = [0, 1, 2].map(i => b[i] - a[i]), k = b[3] / Math.hypot(...d); return [...l, ...[[0.5, 0.86], [0.85, 0.5], [0.98, 0.15]].map(([s, r]) => [...[0, 1, 2].map(i => b[i] + d[i] * k * s), b[3] * r])]; };
    return { tube, curve, tip };
  };
  // the grip's at 0, the barrel points down +z, up is +y, in meters
  const MAKE = {
    pistol(m) {
      bar(m, 0.026, 0.055, 0.028, 0.034, 0.205, P.alloy); m.box(0, 0.008, 0.05, 0.025, 0.02, 0.175, P.gun);      // slide, frame
      m.cyl(0, 0.043, 0.16, 0.0075, 0.012, "z", P.black, 8); for (let i = 0; i < 4; i++) bar(m, 0.031, -0.036 + i * 0.009, 0.0292, 0.022, 0.004, P.gun, 0.86);
      m.box(0, 0.06, 0.146, 0.004, 0.007, 0.008, P.black); m.box(0, 0.06, -0.038, 0.016, 0.007, 0.007, P.black);      // sights
      m.loft([[-0.088, -0.062, -0.012], [0.014, -0.038, 0.014]].map(([y, a, b]) => [[-0.014, y, a], [0.014, y, a], [0.014, y, b], [-0.014, y, b]]), P.rubber);
      m.box(0, -0.018, 0.052, 0.008, 0.004, 0.05, P.gun); m.box(0, -0.018, 0.076, 0.008, 0.028, 0.004, P.gun); m.box(0, -0.01, 0.036, 0.006, 0.02, 0.005, P.black);
    },
    smg(m) {
      bar(m, 0.01, 0.06, 0.046, 0.062, 0.29, P.gun); for (let i = 0; i < 3; i++) bar(m, 0.03, 0.13 + i * 0.022, 0.0465, 0.02, 0.01, P.black, 0.93); m.box(0, 0.072, 0.03, 0.014, 0.01, 0.2, P.black); m.cyl(0, 0.044, 0.245, 0.013, 0.1, "z", P.alloy, 10); m.cyl(0, 0.044, 0.3, 0.017, 0.03, "z", P.black, 10);
      m.box(0, -0.15, 0.115, 0.024, 0.165, 0.042, P.alloy); m.loft([[-0.09, -0.055, -0.01], [0.012, -0.032, 0.018]].map(([y, a, b]) => [[-0.015, y, a], [0.015, y, a], [0.015, y, b], [-0.015, y, b]]), P.rubber);
      for (const k of [-1, 1]) m.box(k * 0.014, 0.05, -0.18, 0.007, 0.012, 0.2, P.alloy); m.box(0, -0.02, -0.28, 0.036, 0.09, 0.012, P.gun); m.box(0.024, 0.04, 0.06, 0.012, 0.012, 0.03, P.alloy); m.box(0, -0.018, 0.05, 0.008, 0.004, 0.06, P.gun);
    },
    shotgun(m) {
      m.cyl(0, 0.052, 0.4, 0.0125, 0.56, "z", P.alloy, 10); m.cyl(0, 0.024, 0.36, 0.0115, 0.44, "z", P.gun, 10); bar(m, 0.004, 0.035, 0.038, 0.066, 0.2, P.alloy); m.cyl(0, 0.026, 0.34, 0.024, 0.17, "z", P.wood, 10); m.box(0, 0.064, 0.67, 0.005, 0.009, 0.007, P.chrome);
      m.loft([[-0.06, 0.066, 0.012, 0.016], [-0.12, 0.034, -0.026, 0.016], [-0.2, 0.026, -0.05, 0.017], [-0.36, 0.022, -0.1, 0.019]].map(([z, t, b, w]) => [[-w, b, z], [w, b, z], [w, t, z], [-w, t, z]]), P.wood); m.box(0, -0.1, -0.368, 0.038, 0.124, 0.016, P.rubber);
      m.box(0, -0.022, 0.03, 0.008, 0.004, 0.06, P.gun);
    },
    // not a gun. the councilman's always filming something (corky.js). held sideways, the bright side faces him. keep these last, net.js counts the ones before them
    phone(m) { m.box(0.055, 0, 0.03, 0.165, 0.08, 0.01, P.black); m.box(0.055, 0.005, 0.0235, 0.15, 0.07, 0.003, P.head); m.box(0.115, 0.05, 0.037, 0.03, 0.022, 0.006, P.alloy); },
    // the mayor's, for ribbons (ron.js). two feet long
    scissors(m) { for (const k of [-1, 1]) { m.loft([[0.02, 0.05, 0.028], [0.3, 0.03, 0.026], [0.62, 0.006, 0.004]].map(([z, x, w]) => [[k * x - w, 0.03 + k * 0.004, z], [k * x + w, 0.03 + k * 0.004, z], [k * x + w, 0.038 + k * 0.004, z], [k * x - w, 0.038 + k * 0.004, z]]), P.chrome); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; m.box(k * 0.06 + Math.cos(a) * 0.055, 0.022, -0.06 + Math.sin(a) * 0.075, 0.036, 0.024, 0.05, P.tail); } } m.cyl(0, 0.036, 0.06, 0.016, 0.03, "y", P.alloy, 8); },
    // goes with the costume (suit.js). it's yellow, and it's as long as your arm. these two sit in the wrist's own space, arm straight out: the hand goes
    // toward -x, the back of it's up, the thumb's at +z. comb and hand get put down together, so the fingers always go around it
    comb(m) { const x = -0.076, y = -0.034; bar(m, y - 0.015, 0.17, 0.013, 0.03, 0.45, BUTTER, 0.7); for (const z of [0.068, 0.389]) m.box(0, y - 0.082, z, 0.011, 0.07, 0.012, BUTTER); for (let i = 0; i < 33; i++) m.box(0, y - 0.076, 0.08 + i * 0.0093, 0.007, 0.064, 0.0042, BUTTER); for (let i = 0; i < m.p.length; i += 3) m.p[i] += x; },
    // everybody's own hand is stuck open, so whoever's holding the comb gets this one, in their color (people.js folds theirs away)
    fist(m) {
      const { tube, curve, tip } = clay(m);
      tube([[-0.07, 0, 0, 0.022, 0.027], [-0.02, 0, 0, 0.023, 0.029], [0.012, 0, 0.001, 0.026, 0.036], [0.045, 0.001, 0.001, 0.025, 0.043], [0.075, 0, 0.001, 0.021, 0.043], [0.092, -0.004, 0.001, 0.014, 0.038]]);
      for (const [z, k] of [[0.033, 0.97], [0.011, 1.04], [-0.011, 1], [-0.032, 0.86]]) tube(tip(curve([[0.07, 0.002, z, 0.0115 * k], [0.094 * (0.5 + k / 2), 0.002, z, 0.0125 * k], [0.116 * (0.6 + k * 0.4), -0.022, z, 0.0108 * k], [0.106, -0.052, z * 0.97, 0.0112 * k], [0.08, -0.063, z * 0.95, 0.0098 * k], [0.06, -0.054, z * 0.94, 0.0088 * k]], 13)));
      tube(tip(curve([[0.004, -0.008, 0.024, 0.018], [0.034, -0.03, 0.046, 0.0165], [0.066, -0.058, 0.05, 0.0135], [0.088, -0.077, 0.037, 0.0125], [0.1, -0.08, 0.02, 0.0105]], 10)));
    },
    // and this one's shut all the way, for hitting people with. fingers folded in, thumb across them
    punch(m) {
      const { tube, curve, tip } = clay(m);
      tube([[-0.062, 0, 0, 0.012, 0.014], [-0.04, 0, 0, 0.02, 0.025], [-0.012, 0, 0, 0.0225, 0.029], [0.014, -0.001, 0.001, 0.026, 0.036], [0.045, -0.004, 0.001, 0.027, 0.042], [0.072, -0.006, 0.001, 0.0245, 0.042], [0.088, -0.012, 0.001, 0.015, 0.037]]);
      for (const [z, k] of [[0.032, 0.98], [0.0105, 1.05], [-0.0115, 1.01], [-0.032, 0.88]]) tube(tip(curve([[0.06, 0.004, z, 0.0125 * k], [0.086 * (0.6 + k * 0.4), 0.004, z, 0.0136 * k], [0.099 * (0.6 + k * 0.4), -0.014, z, 0.0122 * k], [0.097 * (0.6 + k * 0.4), -0.038 * k, z * 0.98, 0.0122 * k], [0.08, -0.049 * k, z * 0.97, 0.0114 * k], [0.057, -0.045 * k, z * 0.95, 0.0105 * k], [0.047, -0.032, z * 0.93, 0.0095 * k]], 15)));
      m.loft([[-0.039, 0.5], [-0.034, 1], [0.034, 1], [0.04, 0.5]].map(([z, r]) => Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU; return [-(0.076 + Math.cos(a) * 0.019 * r) * 10, (-0.026 + Math.sin(a) * 0.019 * r) * 10, z * 10]; })), SKIN);      // so you can't see through the middle of it
      tube(tip(curve([[-0.002, -0.008, 0.022, 0.016], [0.022, -0.024, 0.043, 0.0165], [0.05, -0.043, 0.05, 0.014], [0.072, -0.058, 0.036, 0.0128], [0.079, -0.062, 0.015, 0.0115]], 11)));
    },
    punchl(m) { MAKE.punch(m); },      // the left one. same thing in a mirror, see init
  };
  // where the grip goes, from the wrist, once the hand's lined up with the barrel: right, up, ahead, and how big. townspeople all have the same hand,
  // so theirs goes by its length. the crew's hands are all different, so those are by eye
  const GRIP = { adam: [0, 0.03, 0.11, 1.1], madi: [0.02, 0.03, 0.09, 1.05], louis: [0.018, 0.015, 0.045, 0.8], daryl: [0.005, 0, 0.075, 1], sara: [0.01, -0.005, 0.065, 1], jessica: [0.01, -0.005, 0.065, 1], mary: [0.009, -0.005, 0.062, 0.95], monica: [0.012, -0.005, 0.06, 0.95], hunter: [0.012, -0.005, 0.068, 1.05], aaron: [0.012, -0.005, 0.068, 1.05], corky: [0.02, 0.02, 0.08, 1], ron: [0.02, -0.03, 0.08, 1] };
  const GUNS = { pistol: 1, smg: 1, shotgun: 1 }, meshes = {}, M = new THREE.Matrix4(), H = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
  function mirror(g) { const p = g.attributes.position, n = g.attributes.normal, x = g.index ? g.index.array : null; for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); } if (x) for (let i = 0; i < x.length; i += 3) { const a = x[i]; x[i] = x[i + 1]; x[i + 1] = a; } else for (const k in g.attributes) { const a = g.attributes[k], z = a.itemSize; for (let i = 0; i < a.count; i += 3) for (let e = 0; e < z; e++) { const v = a.array[i * z + e]; a.array[i * z + e] = a.array[(i + 1) * z + e]; a.array[(i + 1) * z + e] = v; } } g.computeBoundingSphere(); }
  function init(inst) { const mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.5 }), { veh: 1, inst: 1, held: 1 }); for (const k in MAKE) { const m = new Mesh3(); MAKE[k](m); const hand = k === "fist" || k.startsWith("punch"), g = m.geometry(hand ? 0.2 : 0.7); if (hand) g.scale(0.1, 0.1, 0.1); if (k === "punchl") mirror(g); meshes[k] = inst(g, mat, 48, [["iCol", 3], ["iSt", 4]]); } }
  const grip = p => { const J = p.J, len = Math.hypot(J[45] - J[42], J[46] - J[43], J[47] - J[44]); return GRIP[p.name] || [len * 0.19, len * 0.17, len * 0.72, clamp(len / 0.115, 0.85, 1.1)]; };
  // the hand's tipped down a little on a gun, or their fingers go up the side of it instead of around the grip
  const level = q => { const s = Math.sin(0.19), c = Math.cos(0.19), [x, y, z, w] = q; return [c * x + s * w, c * y - s * z, c * z + s * y, c * w - s * x]; };
  // how the gun sits in somebody's hand before any bones move. aim is which way the hand turns in the aiming move, so that's when it points dead ahead
  function hold(p, aim) {
    const J = p.J, A = p.A; Q.set(...aim).multiply(new THREE.Quaternion(A[56], A[57], A[58], A[59])).invert();
    const g = grip(p); V.set(g[0], g[1], g[2]).applyQuaternion(Q); V.x += J[42]; V.y += J[43]; V.z += J[44];
    return new THREE.Matrix4().compose(V, Q, S.setScalar(g[3]));
  }
  // body: where they stand. buf and o: their bones, and where their row starts
  function put(kind, p, aim, body, buf, o) {
    if (kind === "comb") return comb(p, body, buf, o);
    const m = meshes[kind] || meshes.pistol; if (!m || m.count >= m.max) return; const gun = kind in GUNS, h = gun ? p.grasp || (p.grasp = hold(p, level(aim))) : p.hold || (p.hold = hold(p, aim)); o += 14 * 12;
    H.set(buf[o], buf[o + 1], buf[o + 2], buf[o + 3], buf[o + 4], buf[o + 5], buf[o + 6], buf[o + 7], buf[o + 8], buf[o + 9], buf[o + 10], buf[o + 11], 0, 0, 0, 1); m.setMatrixAt(m.count, M.copy(body).multiply(H).multiply(h)); m.A.iCol.setXYZ(m.count, 0.1, 0.1, 0.1); m.A.iSt.setXYZW(m.count, 0, 0, 0, 0); m.count++;
  }
  // what color their hands are, off their own picture
  const PALE = [0.5, 0.25, 0.16]; function skin(p) {
    if (p.palm) return p.palm; const g = p.m[0].geometry.attributes, map = p.m[0].material.map, img = map && map.image; if (!img || !img.width || p.skin) return p.palm = PALE; const c = document.createElement("canvas"), N = 256, sum = [0, 0, 0], arm = [0, 0, 0]; let n = 0, wn = 0; c.width = c.height = N;
    const x = c.getContext("2d", { willReadFrequently: true }); try { x.drawImage(img, 0, 0, N, N); const d = x.getImageData(0, 0, N, N).data; for (let i = 0; i < g.grp.count; i++) {
      let w = 0, f = 0; for (let k = 0; k < 4; k++) { const b = g.skI.array[i * 4 + k], v = g.skW.array[i * 4 + k]; if (b === 14 || b === 15) w += v; else if (b === 13) f += v; } const wrist = f > 230 && Math.abs(g.position.array[i * 3] / 12000 - p.J[42]) < 0.09; if (w < 230 && !wrist || g.grp.array[i] > 0) continue;
      const o = ((clamp(g.uv.array[i * 2 + 1] / 65535 * N, 0, N - 1) | 0) * N + (clamp(g.uv.array[i * 2] / 65535 * N, 0, N - 1) | 0)) * 4, S_ = wrist ? arm : sum; if (wrist) wn++; else n++; for (let e = 0; e < 3; e++) S_[e] += Math.pow(d[o + e] / 255, 2.2);
    } } catch (e) { n = 0; }
    if (n && wn && sum.every((v, e) => { const r = arm[e] / wn / (v / n); return r > 0.5 && r < 1.7; })) for (let e = 0; e < 3; e++) sum[e] = sum[e] * 0.4 + arm[e] / wn * n * 0.6;      // hands are pinker than arms, and a fist has to match the wrist it's on. unless that's a sleeve
    const top = Math.max(...sum) / 0.46; return p.palm = n ? sum.map(v => v / Math.max(n, top)) : PALE;      // any brighter and it comes out white
  }
  function comb(p, body, buf, o) {
    const J = p.J, A = p.A, len = Math.hypot(J[45] - J[42], J[46] - J[43], J[47] - J[44]), h = p.fist || (p.fist = new THREE.Matrix4().compose(V.set(J[42], J[43], J[44]), Q.set(A[56], A[57], A[58], A[59]).invert(), S.setScalar(clamp(len / 0.1, 0.72, 1.2)))); o += 14 * 12;
    H.set(buf[o], buf[o + 1], buf[o + 2], buf[o + 3], buf[o + 4], buf[o + 5], buf[o + 6], buf[o + 7], buf[o + 8], buf[o + 9], buf[o + 10], buf[o + 11], 0, 0, 0, 1); M.copy(body).multiply(H).multiply(h);
    const c = skin(p); for (const k of ["comb", "fist"]) { const m = meshes[k]; if (m.count >= m.max) continue; m.setMatrixAt(m.count, M); m.A.iCol.setXYZ(m.count, ...c); m.A.iSt.setXYZW(m.count, 0, 0, 0, 0); m.count++; }
  }
  // two real fists for somebody who's fighting, in their own color. false if there's too many people fighting already, then they keep the hands they've got
  function fists(p, body, buf, o, tone) {
    if (meshes.punch.count >= meshes.punch.max || meshes.punchl.count >= meshes.punchl.max) return false; const J = p.J, A = p.A, c = tone || skin(p);
    for (const [k, b, at] of [["punch", 14, "fist"], ["punchl", 9, "fistl"]]) {
      const i = b * 3, q = b * 4, w = o + b * 12, m = meshes[k], len = Math.hypot(J[45] - J[42], J[46] - J[43], J[47] - J[44]), h = p[at] || (p[at] = new THREE.Matrix4().compose(V.set(J[i], J[i + 1], J[i + 2]), Q.set(A[q], A[q + 1], A[q + 2], A[q + 3]).invert(), S.setScalar(clamp(len / 0.107, 0.7, 1.12))));
      H.set(buf[w], buf[w + 1], buf[w + 2], buf[w + 3], buf[w + 4], buf[w + 5], buf[w + 6], buf[w + 7], buf[w + 8], buf[w + 9], buf[w + 10], buf[w + 11], 0, 0, 0, 1); m.setMatrixAt(m.count, M.copy(body).multiply(H).multiply(h)); m.A.iCol.setXYZ(m.count, ...c); m.A.iSt.setXYZW(m.count, 0, 0, 0, 0); m.count++;
    }
    return true;
  }
  const KINDS = Object.keys(MAKE);
  return { init, put, fists, grip, level, KINDS, GRIP, clear() { for (const k in meshes) meshes[k].count = 0; }, done(f) { for (const k in meshes) f(meshes[k]); } };
})();
