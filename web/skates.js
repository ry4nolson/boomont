// roller skates, how somebody moves on them, and the one who's out there on them. she goes around the block on the sidewalk, so there's no street to
// cross, and she's good at it: spins, backwards, one foot, down low. she's made up. somebody else can have the job: change WHO.
// anybody can wear them: `skates` on a person puts them on their feet (people.js), and `bend: SKATES.bend` moves them.
"use strict";
const SKATES = (() => {
  const S = GAME.S, WHO = { who: "skater", sub: "tank", shirt: "#e0705a", pants: "#24406e", hair: "#1a1412", trim: [0.75, 0.06, 0.05], tall: 0.98, wide: 1 };
  const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  // ---------------------------------------------------------------- the skates. a white boot on a plate with four wheels and a toe stop.
  // straight up from the ankle is 0, the bottom of the foot's at 0, and RIDE is how far that is off the ground. meters, on a foot that's FOOT from the ankle to the toes
  const RIDE = 0.095, FOOT = 0.117, P = PART, M = new THREE.Matrix4(), H = new THREE.Matrix4(), R = new THREE.Matrix4(), G = new THREE.Matrix4(), V = new THREE.Vector3(); let shoe, pad; const wheels = [];
  function boot(m) {
    const N = 14, ring = f => Array.from({ length: N }, (_, i) => f(Math.cos(i / N * TAU), Math.sin(i / N * TAU))), sq = v => Math.sign(v) * Math.abs(v) ** 0.72;
    m.loft([[-0.066, 0.022, 0.045], [-0.052, 0.034, 0.072], [-0.01, 0.038, 0.09], [0.04, 0.041, 0.086], [0.09, 0.046, 0.068], [0.13, 0.045, 0.053], [0.163, 0.037, 0.043], [0.186, 0.02, 0.029]].map(([z, w, h]) => ring((c, s) => [sq(c) * w, h / 2 + sq(s) * h / 2, z])), P.white);
    const shaft = l => l.map(([y, z, rx, rz]) => ring((c, s) => [c * rx, y - s * 0.012 * (y > 0.12 ? 1 : 0), z + s * rz]));
    m.loft(shaft([[0.03, -0.008, 0.036, 0.055], [0.08, -0.008, 0.037, 0.053], [0.12, -0.012, 0.039, 0.05], [0.16, -0.015, 0.045, 0.053], [0.19, -0.017, 0.05, 0.058]]), P.white, false); m.loft(shaft([[0.19, -0.017, 0.05, 0.058], [0.193, -0.017, 0.046, 0.054], [0.17, -0.016, 0.038, 0.044], [0.168, -0.016, 0.002, 0.002]]), P.black, false);
    m.loft(shaft([[0.15, -0.0145, 0.0455, 0.0538], [0.167, -0.0155, 0.0485, 0.0566]]), P.paint, false); m.loft(shaft([[0.125, -0.0125, 0.0415, 0.0522], [0.134, -0.013, 0.043, 0.053]]), P.paint, false);      // two stripes, same as the socks
    for (let i = 0; i < 4; i++) m.box(0, 0.088 - i * 0.0055, 0.042 + i * 0.014, 0.034, 0.005, 0.006, P.paint); for (let i = 0; i < 4; i++) m.box(0, 0.094 + i * 0.021, 0.0445 - i * 0.0005, 0.03, 0.006, 0.006, P.paint);      // laces
    const sole = [[-0.068, 0.022], [-0.05, 0.036], [0, 0.038], [0.05, 0.042], [0.1, 0.048], [0.14, 0.046], [0.17, 0.036], [0.19, 0.018]]; m.loft(sole.map(([z, w]) => [[-w, -0.012, z], [w, -0.012, z], [w, 0.004, z], [-w, 0.004, z]]), P.black); m.box(0, -0.03, -0.034, 0.056, 0.02, 0.05, P.black);
    m.box(0, -0.034, 0.045, 0.04, 0.01, 0.2, P.chrome); for (const z of [-0.022, 0.112]) {
      m.box(0, -0.066, z, 0.03, 0.034, 0.026, P.chrome, 0.8); m.cyl(0, -0.06, z, 0.008, 0.118, "x", P.chrome, 8);
      for (const k of [-1, 1]) { m.cyl(k * 0.043, -0.06, z, 0.035, 0.028, "x", P.paint, 16); m.cyl(k * 0.0585, -0.06, z, 0.031, 0.004, "x", P.paint, 16, 0.026); m.cyl(k * 0.043, -0.06, z, 0.015, 0.038, "x", P.white, 10); }
    }
    m.loft([[-0.03, 0.137, 0.009], [-0.05, 0.166, 0.011], [-0.052, 0.168, 0.021], [-0.078, 0.176, 0.019]].map(([y, z, r]) => ring((c, s) => [c * r, y + s * r * 0.35, z + s * r])), P.paint);
  }
  function cap(m) { const N = 12, st = [[-0.075, 0.03, 0.006], [-0.06, 0.044, 0.02], [0, 0.05, 0.034], [0.05, 0.044, 0.024], [0.068, 0.03, 0.008]], arc = (g, w0, d) => st.map(([y, w, z]) => [...Array.from({ length: N }, (_, i) => { const a = i / (N - 1) * Math.PI; return [Math.cos(a) * w * w0, y * g, Math.sin(a) * z * w0 + d]; }), [0, y * g, -0.015]]); m.loft(arc(1, 1, 0), P.black); m.loft(arc(0.62, 0.72, 0.017), P.white); for (const y of [-0.045, 0.035]) m.loft([-1, 1].map(e => Array.from({ length: N }, (_, i) => { const a = i / N * TAU; return [Math.cos(a) * 0.056, y + e * 0.009, -0.045 + Math.sin(a) * 0.056]; })), P.black, false); }
  function init(inst) { const mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.45 }), { veh: 1, inst: 1, held: 1 }), one = (f, k) => { const m = new Mesh3(); f(m); return inst(m.geometry(k), mat, 16, [["iCol", 3], ["iSt", 4]]); }; shoe = one(boot, 0.8); pad = one(cap, 0.9); }
  const size = J => Math.hypot(J[57] - J[54], J[59] - J[56]) / FOOT;
  // body: where they stand. buf and o: their bones, and where their row starts
  function put(p, who, body, buf, o) {
    if (!shoe || shoe.count > shoe.max - 2) return; const J = who.J, k = size(J), row = (m, b) => { const q = o + b * 12; H.set(buf[q], buf[q + 1], buf[q + 2], buf[q + 3], buf[q + 4], buf[q + 5], buf[q + 6], buf[q + 7], buf[q + 8], buf[q + 9], buf[q + 10], buf[q + 11], 0, 0, 0, 1); m.setMatrixAt(m.count, M.copy(body).multiply(H).multiply(R)); m.A.iCol.setXYZ(m.count, ...(p.trim || WHO.trim)); m.A.iSt.setXYZW(m.count, 0, 0, 0, 0); m.count++; };
    for (const l of [16, 20]) {
      const f = l * 3 + 6, n = l * 3 + 3; const yaw = Math.atan2(J[f + 3] - J[f], J[f + 5] - J[f + 2]); R.makeRotationY(yaw).scale(V.setScalar(k)).setPosition(J[f], 0, J[f + 2]);
      { const at = (b, j) => { const q = o + b * 12, x = J[j], y = J[j + 1], z = J[j + 2]; return [0, 4, 8].map(e => buf[q + e] * x + buf[q + e + 1] * y + buf[q + e + 2] * z + buf[q + e + 3]); }, kn = at(l + 1, n), an = at(l + 2, f), d = kn.map((v, e) => v - an[e]), q = o + (l + 2) * 12, t = [0, 1, 2].map(e => buf[q + e] * d[0] + buf[q + 4 + e] * d[1] + buf[q + 8 + e] * d[2]), y = Math.max(t[1], 0.05), c = Math.cos(yaw), w = Math.sin(yaw);
        G.identity(); G.elements[4] = clamp((t[0] * c - t[2] * w) / y, -0.8, 0.8) * 0.63; G.elements[6] = clamp((t[0] * w + t[2] * c) / y, -0.8, 0.8) * 0.63; R.multiply(G); }      // the top of the boot leans with the shin, or the sock comes out the front
      row(shoe, l + 2); for (const z of [-0.022, 0.112]) { V.set(0, -0.06, z).applyMatrix4(M); wheels.push([V.x, V.z, V.y]); }
      R.makeScale(k, k, k).setPosition(J[n], J[n + 1] - 0.012, J[n + 2] + 0.034 * k); row(pad, l + 1);
    }
  }
  // the wheels light up after dark
  hooks.frame.push((dt, night) => { if (night > 0.05) for (const [i, [x, y, z]] of wheels.entries()) { const c = [[2.4, 0.3, 1.2], [0.3, 1.6, 2.6]][i & 1], k = night * 0.9; R3.glow(x, y, z, 0.17, c[0] * k, c[1] * k, c[2] * k); } wheels.length = 0; });

  // ---------------------------------------------------------------- how it looks. every one of these says where the middle, the feet and the arms are at some moment
  // hip: left, how much the knees give, ahead. b: lean, turn, tip over. hd: chin down, look left. f: each foot's left, up, ahead, which way it points, toes down. arms: which way the upper half goes, then the lower. out is +
  const flat = (hip, b, hd, fl, fr, al, ar) => [...hip, ...b, ...hd, ...fl, ...fr, ...al, ...ar], mirror = q => [-q[0], q[1], q[2], q[3], -q[4], -q[5], q[6], -q[7], ...foot(q, 13), ...foot(q, 8), ...q.slice(24, 30), ...q.slice(18, 24)], foot = (q, i) => [-q[i], q[i + 1], q[i + 2], -q[i + 3], q[i + 4]];
  const LOOK = {
    // push with one, ride on the other. w goes around once for a left and a right
    stroke(t, w) {
      const f = [1, -1].map((k, i) => { const u = (w + i * 0.5) % 1; let q; if (u < 0.5) { q = u / 0.5; return [k * lerp(0.045, 0.13, q), 0, lerp(0.09, -0.03, q), k * lerp(0, 0.24, q), 0]; } if (u < 0.7) { q = ease((u - 0.5) / 0.2); return [k * lerp(0.13, 0.36, q), 0, lerp(-0.03, -0.27, q), k * lerp(0.24, 0.6, q), 0.12 * q]; } q = (u - 0.7) / 0.3; const e = ease(q); return [k * lerp(0.36, 0.045, e), Math.sin(q * Math.PI) * 0.09, lerp(-0.27, 0.09, e) - Math.sin(q * Math.PI) * 0.1, k * lerp(0.6, 0, e), lerp(0.12, 0, q) + Math.sin(q * Math.PI) * 0.35]; });
      const s = Math.sin(w * TAU), c = Math.cos((w - 0.6) * TAU), arm = v => [0.32 - v * 0.14, -0.85, v * 0.62, -0.05 - Math.max(0, v) * 0.3, -0.62 + Math.max(0, v) * 0.55, 0.45 + v * 0.5];
      return flat([s * 0.07, 0.105 + 0.03 * Math.cos(w * TAU * 2 - 0.7), 0], [0.34, -c * 0.2, -s * 0.11], [-0.26, c * 0.12], f[0], f[1], arm(c), arm(-c));
    },
    glide(t) { const s = Math.sin(t * 1.9); return flat([0, 0.1 + s * 0.012, 0], [0.2 + s * 0.02, 0.12, s * 0.03], [-0.14, -0.08], [0.075, 0, 0.13, 0.05, 0], [-0.085, 0, -0.1, -0.12, 0], [0.5, -0.8, 0.12, 0.3, -0.7, 0.5], [0.55, -0.78, -0.1, 0.35, -0.75, 0.4]); },
    // in and out with both feet, looking back over a shoulder
    back(t) { const s = Math.sin(t * 5.2), w = 0.08 + (1 - Math.cos(t * 5.2)) * 0.075; return flat([0, 0.12 - s * 0.03, -0.02], [0.2, 0.3, 0], [-0.1, 0.85], [w, 0, 0.02, s * 0.32, 0], [-w, 0, 0.02, -s * 0.32, 0], [0.8, -0.5, -0.1, 0.8, -0.35, 0.35], [0.8, -0.55, 0.3, 0.6, -0.45, 0.6]); },
    // arms in and around she goes
    spin(t, w, T) { const k = Math.sin(clamp(t / T, 0, 1) * Math.PI), a = [lerp(0.95, 0.35, k), lerp(-0.2, -0.75, k), lerp(0.1, 0.5, k), lerp(0.9, -0.75, k), lerp(0, 0.35, k), lerp(0.2, 0.55, k)]; return flat([0, 0.05 + (1 - k) * 0.06, 0], [0.04, 0.15, 0], [-0.05, 0.25], [0.06, 0, 0.05, 0.1, 0], [-0.06, 0, -0.06, -0.1, 0.08 * k], a, a); },
    // one leg out behind, arms out like wings
    wings(t) { const s = Math.sin(t * 2.4) * 0.05; return flat([0.05, 0.04, -0.02], [1.02, 0, s], [-0.85, 0], [0.035, 0, 0.03, 0.04, 0], [-0.1, 0.6, -0.72, -0.15, 1.85], [1, 0.12 + s, 0.05, 1, 0.16, 0.05], [1, 0.12 - s, 0.05, 1, 0.16, 0.05]); },
    // sitting on one heel, the other leg straight out front
    low(t) { const s = Math.sin(t * 3) * 0.02; return flat([0.04, 0.45 + s, -0.1], [0.78, 0, 0], [-0.62, 0], [0.05, 0, 0.05, 0.05, 0], [-0.07, 0.27, 0.62, -0.05, -1.1], [0.35, -0.3, 0.9, 0, -0.1, 1], [0.35, -0.3, 0.9, 0, -0.1, 1]); },
    // stopped. rolls back and forth an inch
    wait(t) { const s = Math.sin(t * 1.7), z = s * 0.045; return flat([0.03, 0.035, 0], [0.03, 0.1, -0.03], [0.02, Math.sin(t * 0.6) * 0.5], [0.1, 0, 0.03 + z, 0.2, 0], [-0.1, 0, -0.03 - z, -0.42, 0], [0.42, -0.9, -0.1, 0.24, -0.9, 0.3], [0.42, -0.9, -0.14, 0.22, -0.9, 0.34]); },
    // somebody's shooting. get low and go
    bolt(t, w) { const q = LOOK.stroke(t, w); q[1] += 0.05; q[3] += 0.28; q[6] -= 0.22; return q; },
  };
  const tip = (x, y, z) => { const a = Math.sin(x / 2), b = Math.cos(x / 2), c = Math.sin(y / 2), d = Math.cos(y / 2), e = Math.sin(z / 2), f = Math.cos(z / 2); return [d * a * f + c * b * e, c * b * f - d * a * e, d * b * e - c * a * f, d * b * f + c * a * e]; };
  const spun = (q, x, y, z) => { const [a, b, c, w] = q, u = 2 * (b * z - c * y), v = 2 * (c * x - a * z), n = 2 * (a * y - b * x); return [x + w * u + b * n - c * v, y + w * v + c * u - a * n, z + w * n + a * v - b * u]; };
  // puts it on their bones. it all goes by how long their legs are, so anybody fits
  function bend(p, a, setQ, aim, { T, P, h, two }) {
    const g = p.roll || p.groove, J = P.J; if (!g) return; a.mix = 1; const u = (J[49] - J[55]) / 0.703, k0 = J[1] / FOLK.data.hips, lift = g.looks ? 0 : RIDE * size(J), on = l => { const q = (g.looks || LOOK)[l.n](l.t, g.w, l.T || 1); return l.flip ? mirror(q) : q; };
    let q = on(g.now); if (g.was && g.mix < 1) { const o = on(g.was), e = ease(g.mix); q = q.map((v, i) => lerp(o[i], v, e)); } const [hx, drop, hz, lean, turn, roll, nod, look] = q, set = (b, x, y, z) => { const r = tip(x, y, z); setQ(b, ...r); return r; };
    const at = [J[0] + hx * u, J[1] + lift - drop * u, J[2] + hz * u]; for (let e = 0; e < 3; e++) h[e] = (at[e] - J[e]) / k0;
    const q0 = set(0, lean * 0.45, turn * -0.4, roll * 0.5); set(1, lean * 0.65, turn * 0.1, roll * 0.7); set(2, lean * 0.88, turn * 0.6, roll); for (const b of [3, 6, 11]) set(b, lean, turn, roll); const see = look + (g.see || 0); set(4, lean * 0.7 + nod * 0.5, turn * 0.6 + see * 0.4, roll * 0.5); set(5, lean + nod, see, 0);
    for (const [l, i, k] of [[16, 8, 1], [20, 13, -1]]) {
      const j = l * 3, L1 = Math.hypot(J[j + 3] - J[j], J[j + 4] - J[j + 1], J[j + 5] - J[j + 2]), L2 = Math.hypot(J[j + 6] - J[j + 3], J[j + 7] - J[j + 4], J[j + 8] - J[j + 5]), s = spun(q0, J[j] - J[0], J[j + 1] - J[1], J[j + 2] - J[2]), [x, y, z, yaw, toe] = q.slice(i, i + 5), hi = clamp(y * 2 - 0.4, 0, 1) * (z < 0 ? 1 : 0);
      two(l, [at[0] + s[0], at[1] + s[1], at[2] + s[2]], [x * u, J[j + 7] + lift + y * u, J[2] + 0.075 * u + z * u], L1, L2, [Math.sin(yaw) + k * 0.12, lerp(0.1, -1, hi), lerp(1, 0.2, hi)], 0); set(l + 2, toe, yaw, 0); set(l + 3, toe, yaw, 0);
    }
    for (const [s, i, k] of [[6, 18, 1], [11, 24, -1]]) { const f = q.slice(i + 3, i + 6); aim(s + 1, k, 1, q.slice(i, i + 3)); aim(s + 2, k, 1, f); aim(s + 3, k, 1, f); if (P.tail && k > 0) continue; aim(s + 4, k, 1, [f[0] * 0.8, f[1] - 0.25, f[2]]); }
  }
  // on to the next thing, over about a quarter second
  function go(g, n, o) { if (g.now && g.now.n === n && !o) return; g.was = g.now; g.now = { n, t: 0, ...o }; g.mix = g.was ? 0 : 1; }

  // ---------------------------------------------------------------- where she skates. each one's the sidewalk all the way around one block. x, y, x, y, and it goes back to the start.
  // they're worked out from the map, clear of buildings, never over a street and never through the grass. `node tools/skatecheck.js` makes sure that's still so. none of them's by anybody's house
  const LOOPS = [
    { n: "downtown", p: [258.6,38,259,35.4,260.5,33.7,263,32.9,287.7,32.2,370,31.4,372.9,32.4,374,33.8,374.6,35.9,375.2,96.2,374.3,104.8,373.5,108.2,371.6,113.5,368.4,119.4,363.8,124.9,350.8,138.4,347.9,139.4,345.1,138.5,279.5,62.6,277.6,59.2,274.4,56.8,259.7,40.4] },
    { n: "by olson labs", p: [192.8,279.2,203.3,274.8,214,269.3,219,266.2,236.2,253.6,261.1,232.7,262.7,232,264.4,231.9,267,233.4,325.4,299.1,326.3,300.6,326.5,302.8,325,305.5,258.2,365.1,256.7,366,254.5,366.2,251.8,364.8,184.5,288.5,183.5,286.5,183.5,284.3,184.7,282.3,186.6,281.2] },
    { n: "by dudd's", p: [-2881.9,435.9,-2882.9,437.4,-2883.4,439.5,-2883,441.3,-2881.6,443,-2879.9,443.7,-2869.2,446,-2849.3,437.6,-2834.8,429.6,-2831.6,428.5,-2825.8,427.3,-2815.2,426.5,-2785.1,427.5,-2697.5,426.1,-2695,424.6,-2694,422.2,-2693.4,389.8,-2694.9,387.6,-2696.1,386.9,-2697.8,386.6,-2785,388.2,-2814.2,386.5,-2821.2,387,-2824.7,387.7,-2830.7,389.9,-2836.2,393.5,-2841.1,398,-2853.8,411.3] },
    { n: "by raunchy park", p: [-2626.5,-1749.5,-2624.1,-1748.5,-2622.5,-1745.9,-2622.9,-1688.4,-2625.9,-1592,-2627,-1589.2,-2628.3,-1588.1,-2629.9,-1587.6,-2655.8,-1587.3,-2658.5,-1588.6,-2659.8,-1590.9,-2659.8,-1745.4,-2659.3,-1747.5,-2658.2,-1748.9,-2656.6,-1749.7,-2650,-1749.3] },
    { n: "by HELL", p: [-2841.5,-673.1,-2846.7,-674,-2848.8,-673.3,-2850.3,-671.7,-2850.8,-670,-2850.8,-613.5,-2850.1,-611,-2848.5,-609.5,-2846.3,-609,-2830,-609,-2800.4,-609.7,-2797.9,-610.5,-2797,-611.4,-2796.2,-613,-2793.7,-626.4,-2792.5,-633.1,-2790.3,-653.3,-2789.6,-677.4,-2789.7,-686,-2790.5,-688.1,-2792.2,-689.5,-2793.9,-690,-2825.4,-689,-2827.6,-687.7,-2838.4,-674.3] },
    { n: "mlk", p: [-951.8,-9,-951.2,-6.5,-949.2,-4.7,-948,-4.3,-944.4,-4.3,-942.6,-3.9,-938.5,-1.7,-936.8,-1.2,-885.9,-2.5,-883.5,-3.5,-882.1,-5.7,-885.1,-211.8,-885.9,-214.3,-886.8,-215.3,-888.4,-216.1,-943,-215.4,-945.4,-214.3,-946.8,-212.2,-947.6,-109.8,-949.1,-64.7] },
    { n: "south", p: [318.8,772.9,317.7,769.7,318.2,768,319.2,766.6,385.8,707,387.4,706.1,390.4,706.2,391.9,707.1,449.9,774.6,450.8,776.2,451,778,450.4,779.7,449.3,781.1,381.7,834.9,380.2,835.7,378.4,835.9,376.8,835.4,340.7,798.5] },
  ];
  const STEP = 0.5; function lay(l) {      // the corners rounded off, and a point every half meter
    if (l.X) return l; const q = l.p, n = q.length / 2, X = [], Y = []; let left = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = q[2 * j] - q[2 * i], dy = q[2 * j + 1] - q[2 * i + 1], L = Math.hypot(dx, dy); for (; left < L; left += STEP) { X.push(q[2 * i] + dx * left / L); Y.push(q[2 * i + 1] + dy * left / L); } left -= L; }
    const N = X.length, W = 5, soft = A => A.map((_, i) => { let s = 0; for (let k = -W; k <= W; k++) s += A[(i + k + N) % N]; return s / (2 * W + 1); }); let x = X, y = Y; for (let i = 0; i < 2; i++) { x = soft(x); y = soft(y); }
    let area = 0; for (let i = 0; i < N; i++) area += x[i] * y[(i + 1) % N] - x[(i + 1) % N] * y[i]; l.in = area > 0 ? 1 : -1;      // which side the block's on
    const B = i => { const a = (i - 3 + N) % N, b = (i + 3) % N; return Math.atan2(y[b] - y[a], x[b] - x[a]); }; l.K = x.map((_, i) => Math.abs(angDiff(B((i + 3) % N), B((i - 3 + N) % N))) / (6 * STEP)); l.N = N; l.X = x; l.Y = y; return l;
  }
  const near_ = (l, x, y) => { let b = 0, bd = 1e9; for (let i = 0; i < l.N; i += 4) { const d = (l.X[i] - x) ** 2 + (l.Y[i] - y) ** 2; if (d < bd) { bd = d; b = i; } } return [b * STEP, Math.sqrt(bd)]; };
  // s meters around it and `off` meters in from the sidewalk
  function spot(l, s, off = 0) { const f = ((s / STEP) % l.N + l.N) % l.N, i = f | 0, j = (i + 1) % l.N, u = f - i, a = (i - 1 + l.N) % l.N, b = (i + 2) % l.N; let tx = lerp(l.X[j] - l.X[a], l.X[b] - l.X[i], u), ty = lerp(l.Y[j] - l.Y[a], l.Y[b] - l.Y[i], u); const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L; const nx = -ty * l.in, ny = tx * l.in; return { x: lerp(l.X[i], l.X[j], u) + nx * off, y: lerp(l.Y[i], l.Y[j], u) + ny * off, tx, ty, nx, ny }; }
  const tight = (l, s, dir, far) => { let k = 0; for (let d = 0; d < far; d += 1) k = Math.max(k, l.K[((Math.round((s + dir * d) / STEP) % l.N) + l.N) % l.N]); return k; };

  // ---------------------------------------------------------------- her
  const SAY = ["on your left.", "i know where every crack on this block is.", "i've fallen 409 times. ask me about today. zero.", "sidewalks are for wheels. small ones.", "no brakes. just a toe stop and a good attitude.", "you should see me on fresh concrete. so should i. there isn't any.", "it's faster than minor at five o'clock."], SHOVE = ["hey! sidewalk!", "that's a sidewalk!", "you've got a whole street!"];
  let her = null, lookT = 0, lx = 0, ly = 0, jump = 0, hush = 6, last = -1; for (const l of LOOPS) lay(l);
  const closest = () => LOOPS.map(l => [l, near_(l, camX, camY)]).reduce((a, b) => b[1][1] < a[1][1] ? b : a);
  FOLK.lend(WHO.who, WHO.sub, () => { if (her && people.includes(her)) return Math.hypot(her.x - camX, her.y - camY) < 250 ? 1 : her; const [l, [s]] = closest(); return spot(l, s); });
  // how far in she can go before it's another street. some blocks have one poking in. looked up once, the first time she's on that block
  function room(l) { if (l.R) return; l.R = new Float32Array(l.N); for (let i = 0; i < l.N; i++) { let o = 0; for (; o < 3.2; o += 0.4) { const q = spot(l, i * STEP, o + 0.8), r = nearestRoad(q.x, q.y, 12, false, 6); if (r && r.d < r.s.r.w / 2) break; } l.R[i] = o + 0.01; } }
  function make(l, s, dir) { room(l); const q = spot(l, s), a = Math.atan2(q.tx * dir, -q.ty * dir), g = { l, s, dir, v: dir * 4, off: 0, slide: 0, to: 0, free: 99, w: 0, yaw: 0, a, rest: 4, legs: 5, plan: 0, stuck: 0, mix: 1 }; go(g, "stroke"); return makePerson(q.x, q.y, { who: WHO.who, tall: WHO.tall, wide: WHO.wide, shirt: WHO.shirt, pants: WHO.pants, trim: WHO.trim, job: "skate", skates: 1, roll: g, bend, a }); }
  // looks up the sidewalk and picks which side of everything to go by. cars that are moving get looked at where they'll be, not where they are
  function plan(p, g) {
    const v = Math.abs(g.v), far = 4 + v * 2.2, m = spot(g.l, g.s + g.dir * far / 2), solid = BUMP.near(m.x, m.y, far / 2 + 3).filter(e => !e.soft && e.z1 > 0.2 && e.z0 < 1.5), all = NPC.near(m.x, m.y, far / 2 + 22).filter(o => o !== p && !o.hidden && !o.gone && !(o.isPed && o.down) && Math.abs(o.z || 0) < 1.5); let best = 1e9; g.hurry = 0;
    for (const o of [g.to, 0, -0.55, 0.6, 1.2, 1.8, 2.5, 3.2]) {
      let d = 0.6, by = null; for (; d < far && !by; d += 0.6) { const at = lerp(g.off, o, Math.min(1, d / (0.6 + v * Math.abs(o - g.off) / 1.7))), q = spot(g.l, g.s + g.dir * d, at), i = ((Math.round((g.s + g.dir * d) / STEP) % g.l.N) + g.l.N) % g.l.N, t = d / Math.max(v, 1.5); if (BUMP.house(q.x, q.y) || at > 0 && at > g.l.R[i]) by = 1; else by = solid.find(e => BUMP.round(q.x, q.y, 0.42, e)) || all.find(c => { const X = c.x + (c.vx || 0) * t, Y = c.y + (c.vy || 0) * t; if (c.isPed) return Math.hypot(q.x - X, q.y - Y) < 0.75; if (Math.hypot(X - q.x, Y - q.y) > 8) return false; const b = BUMP.carBox(c); return BUMP.round(q.x, q.y, 0.5, { ...b, x: b.x + X - c.x, y: b.y + Y - c.y }); }); }
      const cost = (by ? (far - d + 1) * 3 : 0) + Math.abs(o - g.off) * 0.3 + Math.abs(o) * 0.15; if (cost < best) { best = cost; g.to = o; g.free = by ? d - 0.6 : 99; } if (o === 0 && by && by.spec && Math.hypot(by.vx, by.vy) > 5) g.hurry = 1;
    }
  }
  function work(p, dt) {
    const g = p.roll, l = g.l; if (p.hp < p.was) { p.spook = 6; const k = Math.atan2(p.y - car.y, p.x - car.x); p.fx = Math.cos(k); p.fy = Math.sin(k); SFX.scream(p); } p.was = p.hp; const scared = p.spook > 0; if (scared) p.spook -= dt;
    { const q = spot(l, g.s); if (scared && !g.ran) { g.ran = 1; if (q.tx * p.fx + q.ty * p.fy < 0 !== g.dir < 0) g.dir = -g.dir; } if (!scared) g.ran = 0; }
    if ((g.plan -= dt) < 0) { g.plan = 0.12; plan(p, g); } const v = Math.abs(g.v), kk = tight(l, g.s, g.dir, 3 + v), T = g.now, trick = "spin back wings low".includes(T.n);
    // how fast
    let want = scared ? 8.5 : 5; want = Math.min(want, Math.sqrt((scared ? 5 : 3) / Math.max(kk, 0.02))); if (g.free < 90) want = Math.min(want, Math.sqrt(5 * Math.max(0, g.free - 0.7))); if (T.n === "glide" || trick) want = Math.min(want, v - dt * 0.35 > 3.2 ? v - dt * 0.35 : 3.2);
    const to = want * g.dir, up = Math.abs(to) > v && to * g.v >= 0; g.v += clamp(to - g.v, -dt * (up ? scared ? 5 : 2.2 : 6), dt * (up ? scared ? 5 : 2.2 : 6)); if (want < 0.3 && v < 0.4) { if ((g.stuck += dt) > 2.5) { g.stuck = 0; g.dir = -g.dir; g.plan = 0; } } else g.stuck = 0;
    // over to the side, no quicker than somebody could
    { const most = g.hurry || scared ? 4.5 : 2.2 * Math.min(1, v / 2 + 0.15); g.slide += (clamp((g.to - g.off) * 2.6, -most, most) - g.slide) * Math.min(1, dt * 7); g.off += g.slide * dt; } g.s = (g.s + g.v * dt + l.N * STEP) % (l.N * STEP);
    // what the body's up to
    T.t += dt; g.mix = Math.min(1, g.mix + dt * 3.8); g.w = (g.w + dt * (scared ? 1.05 : 0.62 + v * 0.03)) % 1; let ex = 0; g.rest -= dt; const open = g.free > 90 && tight(l, g.s, g.dir, 5 + v * 2.2) < 0.045;
    if (trick) { if ((!open || scared) && T.n !== "spin" && T.t < T.T - 0.45) T.T = T.t + 0.45; if (T.n === "spin") ex = ease(T.t / T.T) * TAU * T.k; else if (T.n === "back") ex = (ease(T.t / 0.5) + ease((T.t - T.T + 0.45) / 0.45)) * Math.PI * T.k; if (T.t >= T.T) { ex = 0; g.a0 = 1; go(g, T.n === "spin" ? "glide" : "stroke"); g.legs = 1.6; g.rest = rand(3, 7) * (D(p, car) < 45 ? 0.5 : 1); } }
    else if (scared) go(g, "bolt"); else if (v < 0.5 && want < 1.2) go(g, "wait"); else if (T.n === "wait" || T.n === "bolt") { go(g, "stroke"); g.legs = 4; }
    else if (g.rest < 0 && v > 3.4 && open) { const r = Math.random(), flip = Math.random() < 0.5, k = flip ? -1 : 1; if (r < 0.32) { const n = Math.random() < 0.4 ? 2 : 1; go(g, "spin", { T: 0.55 + n * 0.5, k: k * n, flip }); } else if (r < 0.62) go(g, "back", { T: rand(2.6, 5), k, flip }); else go(g, r < 0.82 ? "wings" : "low", { T: rand(1.8, 2.8), flip }); }
    else if ((g.legs -= dt) < 0) { const st = T.n === "stroke"; go(g, st ? "glide" : "stroke"); g.legs = st ? rand(1.2, 2.4) : rand(3.5, 7); }
    // where that puts her. riding one foot and then the other, she weaves a little
    const sw = g.now.n === "stroke" || g.now.n === "bolt" ? 1 : 0; g.weave = (g.weave || 0) + (sw - (g.weave || 0)) * Math.min(1, dt * 3); const q = spot(l, g.s, g.off), W = Math.sin(g.w * TAU) * 0.07 * g.weave, x = q.x - q.ty * W * -g.dir, y = q.y + q.tx * W * -g.dir; p.x = x; p.y = y; BUMP.around(p, x + q.tx * g.dir, y + q.ty * g.dir, 0, 0); { const dx = p.x - x, dy = p.y - y; if (dx || dy) { const al = dx * q.tx + dy * q.ty; g.off = clamp(g.off + dx * q.nx + dy * q.ny, -1.2, 5); g.s += al; if (al * g.v < 0) g.v *= 0.85; } }      // bumped into something. she stays where it left her
    const fx = q.tx * Math.max(v, 1) * g.dir + q.nx * g.slide, fy = q.ty * Math.max(v, 1) * g.dir + q.ny * g.slide; g.a += angDiff(Math.atan2(fx, -fy) - Math.cos(g.w * TAU) * 0.08 * g.weave * g.dir * g.dir, g.a) * Math.min(1, dt * 8); p.a = g.a + ex; p.amp = v > 0.3 ? 0.55 : 0; p.phase = 0; p.pose = 0;
    { const d = D(p, car), b = angDiff(Math.atan2(car.x - p.x, p.y - car.y), p.a), w = d < 12 && d > 1 && Math.abs(b) < 1.9 && !trick ? clamp(-b, -1, 1) : 0; g.see = (g.see || 0) + (w - (g.see || 0)) * Math.min(1, dt * 4); }
  }
  const here = () => her && people.includes(her) && !her.down, drop = () => { const i = her ? people.indexOf(her) : -1; if (i >= 0 && !her.down) people.splice(i, 1); her = null; };
  hooks.step.push(dt => {
    hush -= dt; jump = Math.hypot(camX - lx, camY - ly) > 80 ? 0.5 : jump - dt; lx = camX; ly = camY; if (DEMO.on || STRESS.on) return drop();
    if ((lookT -= dt) < 0 || jump > 0) {
      lookT = 0.5; const out = env.hour > 7 && env.hour < 23 && env.rain < 0.2, hid = q => NPC.hiddenSpot(q.x, q.y, 3); if (her && !here() && (Math.hypot(her.x - camX, her.y - camY) > 60 || !people.includes(her))) her = null;      // hit by a car, or a long way behind you. back on her feet once you've been gone a bit
      if (here() && (!out || jump > 0 && Math.hypot(her.x - camX, her.y - camY) > 120) && (jump > 0 || hid(her))) drop();
      if (!her && out) { const [l, [s, d]] = closest(); if (d < 150) for (let i = 0; i < 8 && !her; i++) { const k = Math.random() < 0.5 ? 1 : -1, s1 = s + k * (jump > 0 ? rand(12, 40) : rand(20, 120)), q = spot(l, s1); if (jump > 0 || hid(q)) { her = make(l, s1, -k); her.was = her.hp; people.push(her); } } }      // headed your way
    }
    if (!here()) return; if (her.body) { her.shirt = WHO.shirt; her.pants = WHO.pants; her.body.hair = WHO.hair; }
    const d = D(her, car), v = Math.hypot(car.vx, car.vy), busy = S.stars || S.dead || S.busted || MISSIONS.cur || BOOTH.on || POPS.few(); if (busy || hush > 0) return;
    if (car !== player && d < 6 && v > 6 && her.roll.hurry) { if (HUD.chat(`"${pick(SHOVE)}"`, 2.4)) hush = 14; } else if (d < (car === player ? 7 : 9) && v < 8 && !(her.spook > 0)) { let i; do i = Math.random() * SAY.length | 0; while (i === last); if (HUD.chat(`the skater: "${SAY[i]}"`, 1.8 + SAY[i].length * 0.045)) { last = i; hush = 28; } }
  });
  return { WHO, LOOPS, LOOK, SAY, SHOVE, RIDE, STEP, init, put, bend, go, work, lay, spot, make, get her() { return her; }, clear() { if (shoe) shoe.count = pad.count = 0; }, done(f) { if (shoe) { f(shoe); f(pad); } } };
})();
