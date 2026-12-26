// what corky and the mayor wear on top of a regular person: a hat, a mustache and the front of a shirt, or a suit and tie. drawn in code, bent by the
// same bones. put kit: "corky" or kit: "ron" on somebody and they're wearing it. no pictures, one draw each, and only when they're around.
"use strict";
const HAT = (() => {
  const TAN = [0.62, 0.45, 0.25], BAND = [0.06, 0.03, 0.016], GOLD = [0.6, 0.36, 0.07], RED = [0.2, 0.062, 0.02], KHAKI = [0.47, 0.385, 0.235], SEAM = [0.3, 0.235, 0.135], PEARL = [0.8, 0.78, 0.7];
  const WHITE = [0.8, 0.8, 0.78], TIE = [0.55, 0.012, 0.02], NAVY = [0.016, 0.028, 0.085], DARK = [0.009, 0.015, 0.045], NECK = [0.5, 0.27, 0.18];
  const on = {}; let mat = null, depth = null, inst = null;
  // a sheet w by h, bent by f(u, v) into whatever shape
  function sheet(g, w, h, col, f) {
    const at = g.pos.length / 3, k = w + 1; for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { g.pos.push(...f(i / w, j / h)); g.col.push(...col); }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = at + j * k + i; g.ind.push(a, a + 1, a + k + 1, a, a + k + 1, a + k); }
  }
  const empty = () => ({ pos: [], col: [], ind: [] });
  // the front of somebody at x, y, so things sit on it and not in it
  function front(P) {
    const m = P.m[0].geometry, p = m.attributes.position.array, G = m.attributes.grp.array, ix = m.index.array, T = []; for (let i = 0; i < ix.length; i += 3) { if (G[ix[i]] > 4.5) continue; const t = [0, 1, 2].map(k => { const q = ix[i + k] * 3; return [p[q] / 12000, p[q + 1] / 12000, p[q + 2] / 12000]; }); if (Math.max(t[0][2], t[1][2], t[2][2]) > 0) T.push([...t, Math.min(t[0][1], t[1][1], t[2][1]), Math.max(t[0][1], t[1][1], t[2][1])]); }
    const hit = (x, y) => { let z = -9; for (const [a, b, c, lo, up] of T) { if (y < lo || y > up) continue; const D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(D) < 1e-10) continue; const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / D, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / D; if (u >= -0.001 && v >= -0.001 && u + v <= 1.001) z = Math.max(z, a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2])); } return z; };
    return (x, y) => { let z = hit(x, y); for (let r = 0.003; z < 0 && r < 0.03; r += 0.003) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) z = Math.max(z, hit(x + i * r, y + j * r)); return z; };      // seams have a gap in them. go by what's next to it
  }
  // c is the middle of the head and how big it is. bigger than a real one on purpose, you've got to see it from the car
  function head(P, c) {
    const g = empty(), [cx, cy, cz, k] = c, s = k * 1.12, at = (x, y, z) => [cx + x * s, cy + 0.018 + y * s, cz + z * s], z = front(P);
    for (const under of [0, 1]) sheet(g, 40, 6, TAN, (u, v) => { const a = u * TAU, S = Math.sin(a), C = Math.cos(a), r = 0.092 + v * (0.118 + 0.03 * C * C); return at(S * r * (1 - 0.1 * v * v), 0.012 + 0.085 * v * v * S * S * S * S - 0.03 * v * v * C * C - under * 0.007 * (1 - v * 0.8), C * r * 1.16 + 0.004); });
    // the crown. straight up, then in, with a crease down the middle and a pinch on each side of the front
    sheet(g, 40, 12, TAN, (u, v) => { const a = u * TAU, S = Math.sin(a), C = Math.cos(a), t = Math.min(1, v / 0.62), q = Math.max(0, (v - 0.62) / 0.38), r = (0.096 - 0.018 * t * t) * Math.cos(q * Math.PI / 2), pinch = t * t * Math.max(0, C) * Math.abs(S) * 0.03, x = S * (r - pinch), y = 0.01 + t * 0.125 + Math.sin(q * Math.PI / 2) * 0.03 + 0.012 * C * t; return at(x, y - 0.045 * Math.exp(-x * x / 0.0007) * q, C * r * 1.2 + 0.004); });
    sheet(g, 40, 1, BAND, (u, v) => { const a = u * TAU, r = 0.0985; return at(Math.sin(a) * r, 0.012 + v * 0.024, Math.cos(a) * r * 1.2 + 0.004); });
    for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * TAU; sheet(g, 4, 4, GOLD, (u, v) => { const b = a + (u - 0.5) * 0.13 * (1 - Math.abs(v - 0.5)), r = 0.1; return at(Math.sin(b) * r, 0.017 + v * 0.014, Math.cos(b) * r * 1.2 + 0.004); }); }
    // the mustache. out from under the nose, around the corners of his mouth and down to his jaw
    const lip = P.lip || (P.lip = mouth(P, c)), way = [[0, 0.004, 0.75], [0.014, 0.005, 1.1], [0.028, -0.001, 1.15], [0.037, -0.014, 1], [0.04, -0.032, 0.9], [0.039, -0.05, 0.8], [0.037, -0.062, 0.45]];
    for (const e of [-1, 1]) sheet(g, 10, 18, RED, (u, v) => {
      const f = v * (way.length - 1), i = Math.min(way.length - 2, Math.floor(f)), w = way[i], n = way[i + 1], q = f - i, x = lerp(w[0], n[0], q), y = lerp(w[1], n[1], q), dx = n[0] - w[0], dy = n[1] - w[1], L = Math.hypot(dx, dy), r = lerp(w[2], n[2], q) * 0.0115 * k, a = u * TAU, X = cx + e * x * k, Y = lip + y * k, off = Math.cos(a) * r;
      return [X + e * -dy / L * off, Y + dx / L * off, z(X, Y) + 0.004 + Math.sin(a) * r * 0.75];
    });
    return g;
  }
  // where his top lip is. the nose is whatever sticks out the farthest, and it's a bit under that
  function mouth(P, c) { const z = front(P); let best = 0, zz = -9; for (let y = c[1] - 0.1; y < c[1] + 0.05; y += 0.004) { const q = z(c[0], y); if (q > zz) { zz = q; best = y; } } return best - 0.026 * c[3]; }
  // everything on the front of a shirt goes by how far it is from the middle, how far down from the neck, and how far out from the skin
  const onto = P => { const J = P.J, z = front(P); return (x, d, out) => [J[12] + x, J[13] - d, z(J[12] + x, J[13] - d) + out * 1.2 + 0.006]; };
  // open at the neck, a collar, buttons and two pockets. it's one flat color without them
  function chest(P) {
    const g = empty(), at = onto(P);
    sheet(g, 4, 8, NECK, (u, v) => at((u - 0.5) * 0.085 * (1 - v), 0.055 + v * 0.13, 0.004));
    for (const e of [-1, 1]) {
      sheet(g, 4, 8, KHAKI, (u, v) => at(e * (0.046 * (1 - v * 0.8) + u * 0.045 * Math.sin(Math.PI * (0.25 + v * 0.75))), 0.045 + v * 0.13 + u * 0.03, 0.008 + u * 0.006));
      sheet(g, 6, 8, KHAKI, (u, v) => at(e * (0.055 + u * 0.075), 0.2 + v * 0.095, 0.006)); sheet(g, 6, 3, SEAM, (u, v) => at(e * (0.052 + u * 0.081), 0.195 + v * (0.026 + 0.014 * (1 - Math.abs(u * 2 - 1))), 0.01)); sheet(g, 3, 3, PEARL, (u, v) => at(e * 0.0925 + (u - 0.5) * 0.013, 0.215 + v * 0.013, 0.014));
    }
    sheet(g, 2, 14, SEAM, (u, v) => at((u - 0.5) * 0.03, 0.18 + v * 0.27, 0.006)); for (let i = 0; i < 5; i++) sheet(g, 3, 3, PEARL, (u, v) => at((u - 0.5) * 0.013, 0.2 + i * 0.055 + v * 0.013, 0.011)); return g;
  }
  // the mayor's. a white shirt, a red tie, lapels and a little gold pin
  function suit(P) {
    const g = empty(), at = onto(P), wide = d => 0.066 * (1 - (d - 0.03) / 0.27);
    sheet(g, 8, 10, WHITE, (u, v) => { const d = 0.03 + v * 0.27; return at((u - 0.5) * 2 * wide(d), d, 0.005); });
    for (const e of [-1, 1]) { sheet(g, 3, 4, WHITE, (u, v) => at(e * (0.008 + u * 0.045), 0.03 + v * 0.045 - u * 0.012 * (1 - v), 0.013)); sheet(g, 5, 14, NAVY, (u, v) => { const d = 0.02 + v * 0.29, w = (v < 0.42 ? 0.024 + v * 0.085 : 0.046 * (1 - (v - 0.42) / 0.6)) ; return at(e * (wide(d) - 0.002 + u * w), d, 0.011 + 0.004 * Math.sin(u * Math.PI)); }); sheet(g, 1, 14, DARK, (u, v) => { const d = 0.02 + v * 0.29, w = (v < 0.42 ? 0.024 + v * 0.085 : 0.046 * (1 - (v - 0.42) / 0.6)); return at(e * (wide(d) - 0.002 + w + u * 0.004), d, 0.009); }); }
    sheet(g, 4, 3, TIE, (u, v) => at((u - 0.5) * (0.036 - v * 0.012), 0.045 + v * 0.03, 0.019)); sheet(g, 4, 12, TIE, (u, v) => at((u - 0.5) * (0.024 + v * 0.03), 0.073 + v * 0.215, 0.013 + 0.004 * Math.sin(u * Math.PI)));
    sheet(g, 1, 10, DARK, (u, v) => at((u - 0.5) * 0.005, 0.305 + v * 0.15, 0.005)); for (const d of [0.32, 0.39]) sheet(g, 3, 3, GOLD, (u, v) => at(0.012 + u * 0.013, d + v * 0.013, 0.01)); sheet(g, 5, 5, GOLD, (u, v) => { const a = u * TAU; return at(0.082 + Math.cos(a) * v * 0.012, 0.13 + Math.sin(a) * v * 0.012, 0.021); });
    return g;
  }
  // the bones pull these around the same way they pull whatever's underneath. every corner goes with the closest few bits of the person, or it's stuck to their head
  function skin(P, parts) {
    const g = P.m[0].geometry.attributes, p = Float32Array.from(g.position.array, v => v / 12000), I = g.skI.array, K = g.skW.array, b = new THREE.BufferGeometry(), pos = [], col = [], ind = [], sk = [], wt = [];
    for (const [part, bone] of parts) {
      const at = pos.length / 3, v = part.pos; for (const i of part.ind) ind.push(i + at); pos.push(...v); col.push(...part.col);
      for (let i = 0; i < v.length; i += 3) { if (bone) { sk.push(bone, 0, 0, 0); wt.push(255, 0, 0, 0); continue; } const near = []; for (let q = 0; q < g.grp.count; q++) { if (g.grp.array[q] > 4.5) continue; const e = (p[q * 3] - v[i]) ** 2 + (p[q * 3 + 1] - v[i + 1]) ** 2 + (p[q * 3 + 2] - v[i + 2]) ** 2; if (near.length < 5 || e < near[4][0]) { let k = near.length < 5 ? near.length : 4; while (k > 0 && near[k - 1][0] > e) { near[k] = near[k - 1]; k--; } near[k] = [e, q]; } }
        const mix = {}; for (const [e, q] of near) for (let k = 0; k < 4; k++) if (K[q * 4 + k]) mix[I[q * 4 + k]] = (mix[I[q * 4 + k]] || 0) + K[q * 4 + k] / (e + 0.00002); const top = Object.entries(mix).sort((a, b) => b[1] - a[1]).slice(0, 4), all = top.reduce((a, t) => a + t[1], 0) || 1; for (let k = 0; k < 4; k++) { sk.push(top[k] ? +top[k][0] : 0); wt.push(top[k] ? Math.round(top[k][1] / all * 255) : 0); }
      }
    }
    const at = (n, a, k, norm) => b.setAttribute(n, new THREE.BufferAttribute(a, k, norm)); at("position", new Float32Array(pos.map(v => v * 12000)), 3); at("color", new Float32Array(col), 3); at("grp", new Float32Array(pos.length / 3), 1); at("skI", new Uint8Array(sk), 4); at("skW", new Uint8Array(wt), 4, true); b.setIndex(ind); b.computeVertexNormals(); b.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3); return b;
  }
  // short white hair, under the messy kind he comes with. without it you see right through to the top of his head
  function crop(P, c) {
    const g = empty(), [cx, cy, cz, k] = c; for (const l of [0, 1]) for (let i = 0; i < 44; i++) for (let j = 0; j < 5; j++) {      // short bits, combed back and over, a few shades
      const a = (i + (j + l) % 2 * 0.5) / 44 * TAU, C = Math.cos(a), low = C > 0.35 ? 0.78 : C > -0.1 ? 0.4 : -0.3, e = lerp(low, 1.45, (j + l * 0.5) / 5), h = Math.sin(i * 12.9 + j * 78.2 + l * 37.7) * 43758.5, n = h - Math.floor(h), sh = 0.36 + n * 0.3, R = 0.099 * k;
      sheet(g, 1, 2, [sh, sh * 0.985, sh * 0.94], (u, v) => { const A = a + (u - 0.5) * (0.24 + 0.5 * (e > 1)) + v * 0.12 * (n - 0.3), E = Math.min(1.57, e + v * 0.42), r = R * (1 + v * (0.02 + n * 0.05)); return [cx + Math.sin(A) * Math.cos(E) * r * 0.86, cy + 0.02 + Math.sin(E) * r, cz - 0.004 + Math.cos(A) * Math.cos(E) * r * 1.12]; });
    } return g;
  }
  const KIT = { corky: (P, c) => [[head(P, c), 5], [chest(P), 0]], ron: (P, c) => [[suit(P), 0], [crop(P, c), 5]] };
  function init(i, dress, d) { inst = i; depth = d; mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), { folk: 1 }); const was = mat.onBeforeCompile; mat.onBeforeCompile = (sh, r) => { was(sh, r); dress(sh); }; }
  // sewn while the game loads. it takes a phone a moment, and that'd be a hiccup the first time you drove by one of them
  function fit(P, skull) { for (const k in KIT) { const m = on[k] = inst(skin(P, KIT[k](P, skull)), mat, 2, [["iRow", 2]]); m.customDepthMaterial = depth; } }
  // body: where they stand. row: which row their bones are in. box: how much of them a car door cuts off (people.js)
  function put(kit, body, row, box) {
    const m = on[kit]; if (!m || m.count >= m.max) return; m.setMatrixAt(m.count, body); m.A.iRow.setXY(m.count++, row, box);
  }
  return { init, fit, put, KIT, on, clear() { for (const k in on) on[k].count = 0; }, done(f) { for (const k in on) f(on[k]); } };
})();
