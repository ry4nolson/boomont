// the good version of one person: whoever you're making, and you once you've made them. everybody else in town is about 4,500 triangles, and close up that's corners on their elbows.
// this rounds them off. it cuts every long edge in half and bends the new corner out to where the light already thinks the skin is, twice. no new files, it takes a phone a blink.
// heads keep their shape, because hair, beards and glasses are fitted to those. what does change on a head is the edge of the hair (LOOKS.sort) and the picture: a phone loads everybody's at half size, and this one person gets the whole thing.
"use strict";
const FINE = (() => {
  const Q = 12000, LONG = [0.02, 0.016], KEEP = 2, made = new Map();
  function cut(g) {
    const A = g.attributes, src = { position: [3, Int16Array], normal: [4, Int8Array], uv: [2, Uint16Array], skI: [4, Uint8Array], skW: [4, Uint8Array], grp: [1, Uint8Array], gk: [4, Uint8Array] }, V = {}; for (const k in src) V[k] = Array.from(A[k].array);
    let X = Array.from(g.index.array), n = A.position.count;
    for (const long of LONG) {
      // which way the skin faces at each spot. two corners in the same place have to agree on that, or they come apart
      const at = new Map(), key = i => V.position[i * 3] + "," + V.position[i * 3 + 1] + "," + V.position[i * 3 + 2], face = i => { const s = at.get(key(i)), l = Math.hypot(...s); return l > 0.5 ? s.map(v => v / l) : null; };
      for (let i = 0; i < n; i++) { const k = key(i), s = at.get(k) || [0, 0, 0], N = V.normal, l = Math.hypot(N[i * 4], N[i * 4 + 1], N[i * 4 + 2]) || 1; for (let e = 0; e < 3; e++) s[e] += N[i * 4 + e] / l; at.set(k, s); }
      const head = i => { let w = 0; for (let e = 0; e < 4; e++) if (V.skI[i * 4 + e] === 5) w += V.skW[i * 4 + e]; return w > 40; }, mids = new Map();
      const mid = (a, b) => {
        const k = a < b ? a * 1e5 + b : b * 1e5 + a; let m = mids.get(k); if (m !== undefined) return m; const p = [0, 1, 2].map(e => V.position[a * 3 + e] / Q), q = [0, 1, 2].map(e => V.position[b * 3 + e] / Q), d = q.map((v, e) => v - p[e]), l = Math.hypot(...d);
        if (l < long || V.grp[a] !== V.grp[b] || V.grp[a] > 2) { mids.set(k, -1); return -1; }
        const u = face(a), v = face(b), c = p.map((x, e) => (x + q[e]) / 2); if (u && v && !head(a) && !head(b)) { const s = d[0] * u[0] + d[1] * u[1] + d[2] * u[2], t = -(d[0] * v[0] + d[1] * v[1] + d[2] * v[2]), o = c.map((x, e) => -(s * u[e] + t * v[e]) / 8), r = Math.hypot(...o), f = Math.min(1, l * 0.14 / (r || 1)); for (let e = 0; e < 3; e++) c[e] += o[e] * f; }
        m = n++; for (const x of c) V.position.push(Math.round(x * Q)); const N = [0, 1, 2].map(e => V.normal[a * 4 + e] + V.normal[b * 4 + e]), nl = Math.hypot(...N); for (let e = 0; e < 3; e++) V.normal.push(nl > 20 ? Math.round(N[e] / nl * 127) : V.normal[a * 4 + e]); V.normal.push(0);
        for (let e = 0; e < 2; e++) V.uv.push(Math.round((V.uv[a * 2 + e] + V.uv[b * 2 + e]) / 2)); V.grp.push(V.grp[a]); V.gk.push(V.gk[a * 4]); for (let e = 1; e < 4; e++) { const x = V.gk[a * 4 + e], y = V.gk[b * 4 + e]; V.gk.push(e === 3 && (x === 2 || y === 2) ? 2 : Math.round((x + y) / 2)); }
        const w = new Map(); for (const i of [a, b]) for (let e = 0; e < 4; e++) { const x = V.skW[i * 4 + e]; if (x) w.set(V.skI[i * 4 + e], (w.get(V.skI[i * 4 + e]) || 0) + x); } const best = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), all = best.reduce((x, y) => x + y[1], 0) || 1; let left = 255; for (let e = 3; e > 0; e--) { const x = best[e] ? Math.round(best[e][1] / all * 255) : 0; best[e] = [best[e] ? best[e][0] : 0, x]; left -= x; } best[0] = [best[0] ? best[0][0] : 0, left]; for (const [b_, x] of best) { V.skI.push(b_); V.skW.push(x); }
        mids.set(k, m); return m;
      };
      const out = []; for (let t = 0; t < X.length; t += 3) {
        const v = [X[t], X[t + 1], X[t + 2]], h = [mid(v[0], v[1]), mid(v[1], v[2]), mid(v[2], v[0])], c = h.filter(x => x >= 0).length; if (!c) { out.push(...v); continue; } if (c === 3) { out.push(v[0], h[0], h[2], h[0], v[1], h[1], h[2], h[1], v[2], h[0], h[1], h[2]); continue; }
        let i = 0; while (c === 1 ? h[i] < 0 : h[(i + 2) % 3] >= 0) i++; const [p, q, r] = [v[i], v[(i + 1) % 3], v[(i + 2) % 3]], x = h[i], y = h[(i + 1) % 3]; if (c === 1) out.push(p, x, r, x, q, r); else out.push(x, q, y, p, x, y, p, y, r);
      } X = out; if (n > 60000) break;
    }
    const o = new THREE.BufferGeometry(); for (const k in src) o.setAttribute(k, new THREE.BufferAttribute(new src[k][1](V[k]), src[k][0], k === "normal" || k === "uv" || k === "skW")); o.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(X) : new Uint16Array(X), 1)); o.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3); return o;
  }
  // m is what they'd be wearing otherwise, their own body or one crop.js sewed. it holds on to a couple and lets the oldest one go
  function body(P, m) { let f = made.get(m); if (f) { made.delete(m); made.set(m, f); return f; } LOOKS.sort(P); const g = cut(m.geometry); if (P.dye) LOOKS.sort(P, { geometry: g }); f = FOLK.like(P, g); f.cutOf = P; made.set(m, f); for (const [k, v] of made) { if (made.size <= KEEP) break; made.delete(k); FOLK.toss(v); } FOLK.sharp(P); return f; }
  const drop = P => { for (const [k, v] of made) if (v.cutOf === P) { made.delete(k); FOLK.toss(v); } };
  return { body, cut, drop };
})();
