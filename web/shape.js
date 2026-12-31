// what somebody's "build" does to them: a real thin, strong, big, jacked or huge body under whatever they've got on (LOOKS.BUILD).
// shapes.json is how far the skin moves from an average person, all over (tools/people/shapes.py). it's a map of the trunk, the neck and the pieces of an arm and a leg, so it fits every outfit there is.
// every corner of them gets looked up on that map and moved, once, and that's a new body. it comes down the first time somebody needs it, and till then their bones just get wider (form in people.js), the way it used to work
"use strict";
const SHAPE = (() => {
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, Q = 12000, KEEP = 24, TAU = Math.PI * 2, spots = new WeakMap(), made = new Map(); let D = null, asked = -1, tick = 0;
  // which tube each bone's part of, and which bones it runs between. -1 is a bone that doesn't change: hands, feet and heads
  const TUBE = [0, 0, 0, 0, 1, -1, 0, 2, 3, 3, -1, 0, 2, 3, 3, -1, 4, 5, 5, -1, 4, 5, 5, -1];
  function load() { asked = performance.now() + 20000; LOAD.get("shapes.json").then(r => r.json()).then(d => { for (const s of ["m", "f"]) for (const k in d[s]) { const un = v => Int8Array.from(atob(v), c => c.charCodeAt(0)); d[s][k] = Array.isArray(d[s][k]) ? d[s][k].map(un) : un(d[s][k]); } d.lo = Object.values(d.tubes).map(q => q[0]); d.hi = Object.values(d.tubes).map(q => q[1]); D = d; }).catch(e => console.warn("couldn't load the shapes", e)); }
  // the make page asks for it early, so nobody watches it change
  const want = () => { if (!D && performance.now() > asked) load(); };
  // is there one for this look? nothing if they left it all how their clothes came
  const bust = l => LOOKS.BODY[l.body].sex === "f" ? l.bust : 0, key = l => [l.build, bust(l), l.seat].join();
  function has(l) { if (!l || l.crowd || (!l.build || l.build === LOOKS.BODY[l.body].build) && !bust(l) && !l.seat) return false; want(); return !!D; }
  const sex = l => LOOKS.BODY[l.body].sex, NONE = [0, 0, 0], arm = (l, b) => D.arm[sex(l)][b] || NONE;
  // how far their arms and legs scoot over, and how far out the arms hang
  const move = l => { const w = LOOKS.BODY[l.body].build, a = arm(l, l.build || w), b = arm(l, w), g = LOOKS.girth(l); return { arm: a[0] - b[0], leg: a[1] - b[1], up: a[2] - b[2], head: g ? 1 + (g.head - 1) * 0.6 : 1 }; };
  // where every corner is on the map. same for every build, so it's kept
  function place(g, P) {
    let q = spots.get(g); if (q) return q; const A = g.attributes, p = A.position.array, k = p instanceof Float32Array ? 1 : Q, I = A.skI.array, W = A.skW.array, n = A.position.count, J = b => [P.J[b * 3], P.J[b * 3 + 1], P.J[b * 3 + 2]], ends = [], hipY = J(16)[1], armY = J(7)[1], kneeY = J(17)[1];
    // the middle of the trunk, front to back, at any height
    const C = [J(0), J(1), J(2), J(3), J(4)], zAt = y => { let i = 0; while (i < 3 && y > C[i + 1][1]) i++; const t = clamp((y - C[i][1]) / (C[i + 1][1] - C[i][1] || 1), 0, 1); return C[i][2] + (C[i + 1][2] - C[i][2]) * t; };
    for (const b of [7, 8, 12, 13, 16, 17, 20, 21]) { const a = J(b), e = J(b + 1), d = e.map((v, i) => v - a[i]), L = Math.hypot(...d), y = d.map(v => v / L), z = [-y[2] * y[0], -y[2] * y[1], 1 - y[2] * y[2]], l = Math.hypot(...z); for (let i = 0; i < 3; i++) z[i] /= l; ends[b] = { a, y, z, x: [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]], L, s: b < 12 || b > 15 && b < 20 ? 1 : -1 }; }
    const NECK = [J(4), J(5)], N = [], F = [], R = new Float32Array(n * 4), add = (i, tube, w, t, x, z, fr) => { N.push(i, tube, fr); F.push(w, t, Math.atan2(x, z)); };
    for (let i = 0; i < n; i++) {
      const v = [p[i * 3] / k, p[i * 3 + 1] / k, p[i * 3 + 2] / k], w = new Map(); for (let e = 0; e < 4; e++) { const b = I[i * 4 + e], x = W[i * 4 + e] / 255; if (x && TUBE[b] >= 0) { const f = TUBE[b] < 2 ? -1 - TUBE[b] : b === 9 || b === 14 || b === 18 || b === 22 ? b - 1 : b; w.set(f, (w.get(f) || 0) + x); } }
      // boobs and butts get looked up from straight ahead or straight behind. how far over, how far up, which side, and how much
      { let body = 0; for (const [f, x] of w) if (f === -1 || f === 16 || f === 20) body += x; const S = armY - hipY, d = v[2] - zAt(v[1]); R.set([Math.abs(v[0]) / S, (v[1] - hipY) / S, Math.sign(v[0]), body * clamp(d / 0.03, -1, 1)], i * 4); }
      // where it is decides which piece it's part of, not the bones, since a cut off sleeve and the arm next to it don't agree on the bones and then they come apart
      const mid = (w.get(-1) || 0) + (w.get(-2) || 0); if (mid) {
        const y = v[1], tn = (y - NECK[0][1]) / (NECK[1][1] - NECK[0][1]), k = ss(-0.35, 0.25, tn) * (1 - ss(0.09, 0.16, Math.abs(v[0])));
        if (k < 1) add(i, 0, mid * (1 - k), y > hipY ? (y - hipY) / (armY - hipY) : (y - hipY) / (hipY - kneeY) * 0.85, v[0], v[2] - zAt(y), 0);
        if (k) add(i, 1, mid * k, tn, v[0] - NECK[0][0], v[2] - lerp(NECK[0][2], NECK[1][2], clamp(tn, 0, 1)), 0);
      }
      for (const up of [7, 12, 16, 20]) if (w.has(up) || w.has(up + 1)) limb(up);
      function limb(up) {
        const x = (w.get(up) || 0) + (w.get(up + 1) || 0), leg = up > 15, on = b => { const E = ends[b], d = v.map((c, e) => c - E.a[e]), dot = u => d[0] * u[0] + d[1] * u[1] + d[2] * u[2]; return [dot(E.y) / E.L, dot(E.x) * E.s, dot(E.z)]; }, a = on(up), b = on(up + 1), k = ss(0.88, 1.1, a[0]);
        if (k < 1) add(i, TUBE[up], x * (1 - k), ...a, up); if (k) add(i, TUBE[up + 1], x * k * (1 - (leg ? ss(0.75, 1, b[0]) : ss(0.7, 1.05, b[0]))), ...b, up + 1);
      }
    }
    // corners that sit in the same place have to face the same way after, or there's a seam
    const at = new Map(), same = new Uint32Array(n); for (let i = 0; i < n; i++) { const id = p[i * 3] + "," + p[i * 3 + 1] + "," + p[i * 3 + 2]; let j = at.get(id); if (j === undefined) at.set(id, j = i); same[i] = j; }
    q = { N: Uint32Array.from(N), F: Float32Array.from(F), R, ends, same, big: (armY - hipY) / 0.5 }; spots.set(g, q); return q;
  }
  const faces = (p, X, same) => { const o = new Float32Array(same.length * 3); for (let t = 0; t < X.length; t += 3) { const [a, b, c] = [X[t] * 3, X[t + 1] * 3, X[t + 2] * 3], u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], v = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]], m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const i of [X[t], X[t + 1], X[t + 2]]) for (let e = 0; e < 3; e++) o[same[i] * 3 + e] += m[e]; } return o; };
  // the same geometry on that build
  function geo(g, P, l) {
    const own = LOOKS.BODY[l.body].build, S = D[sex(l)], to = S[l.build || own], was = S[own], q = place(g, P), A = g.attributes, src = A.position.array, k = src instanceof Float32Array ? 1 : Q, n = A.position.count, p = Float32Array.from(src, v => v / k), T = D.t, R = D.a, v = [0, 0, 0], big = q.big * D.step, X = g.index ? g.index.array : Uint32Array.from({ length: n }, (_, i) => i);
    const look = (m, tube, t, a, e) => { const y0 = Math.floor(t), fy = t - y0, x0 = Math.floor(a), fx = a - x0, o = (y, x) => m[(tube * T * R + Math.min(T - 1, y) * R + x % R) * 3 + e]; return (o(y0, x0) * (1 - fx) + o(y0, x0 + 1) * fx) * (1 - fy) + (o(y0 + 1, x0) * (1 - fx) + o(y0 + 1, x0 + 1) * fx) * fy; };
    for (let i = 0; i < q.N.length; i += 3) {
      const c = q.N[i], tube = q.N[i + 1], f = q.N[i + 2], w = q.F[i], t = clamp((q.F[i + 1] - D.lo[tube]) / (D.hi[tube] - D.lo[tube]), 0, 1) * (T - 1), a = (q.F[i + 2] / TAU + 1) % 1 * R; for (let e = 0; e < 3; e++) v[e] = ((to ? look(to, tube, t, a, e) : 0) - (was ? look(was, tube, t, a, e) : 0)) * big * w;
      const E = q.ends[f]; if (tube < 2) for (let e = 0; e < 3; e++) p[c * 3 + e] += v[e]; else for (let e = 0; e < 3; e++) p[c * 3 + e] += v[0] * E.s * E.x[e] + v[1] * E.y[e] + v[2] * E.z[e];
    }
    const skin = LOOKS.BODY[l.body].n === "bikini" ? 0 : 1, H = D.h, Wd = D.w; for (const [k, n, way] of [["b", bust(l), 1], ["s", l.seat, -1]]) { if (!n || !S[k + n]) continue; const m = S[k + n][skin], [x0, x1, y0, y1] = D.box[k];
      for (let i = 0; i < A.position.count; i++) { const r = i * 4, w = q.R[r + 3] * way; if (w <= 0) continue; const x = (q.R[r] - x0) / (x1 - x0) * (Wd - 1), y = (q.R[r + 1] - y0) / (y1 - y0) * (H - 1); if (x >= Wd - 1 || y <= 0 || y >= H - 1) continue; const X0 = Math.floor(x), Y0 = Math.floor(y), fx = x - X0, fy = y - Y0, o = (Y0 * Wd + X0) * 3; for (let e = 0; e < 3; e++) p[i * 3 + e] += ((m[o + e] * (1 - fx) + m[o + 3 + e] * fx) * (1 - fy) + (m[o + Wd * 3 + e] * (1 - fx) + m[o + Wd * 3 + 3 + e] * fx) * fy) * big * w * (e ? 1 : q.R[r + 2]); } }
    const a = faces(Float32Array.from(src, v => v / k), X, q.same), b = faces(p, X, q.same), N = A.normal.array, nor = new Int8Array(N.length); for (let i = 0; i < n; i++) { const j = q.same[i] * 3, la = Math.hypot(a[j], a[j + 1], a[j + 2]) || 1, lb = Math.hypot(b[j], b[j + 1], b[j + 2]) || 1, o = [0, 1, 2].map(e => N[i * 4 + e] / 127 + b[j + e] / lb - a[j + e] / la), m = Math.hypot(...o); for (let e = 0; e < 3; e++) nor[i * 4 + e] = m > 0.05 ? Math.round(o[e] / m * 127) : N[i * 4 + e]; }
    const out = new THREE.BufferGeometry(); for (const m in A) if (!A[m].isInstancedBufferAttribute) out.setAttribute(m, A[m]); out.setAttribute("position", new THREE.BufferAttribute(k === 1 ? p : Int16Array.from(p, v => Math.round(v * Q)), 3)); out.setAttribute("normal", new THREE.BufferAttribute(nor, 4, true)); if (g.index) out.setIndex(g.index); out.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3); return out;
  }
  // people.js, for everybody it draws. m is what they'd be wearing otherwise, their own body or one crop.js sewed
  function body(P, m, l) { const id = m.uuid + key(l); let q = made.get(id); if (!q) { const g = geo(m.geometry, P, l); q = { m: FOLK.like(P, g), P }; made.set(id, q); } q.tick = tick; return q.m; }
  // everything but where the corners are belongs to the body it came from, so that stays
  const gone = m => { const g = m.geometry; for (const n in g.attributes) if (n !== "position" && n !== "normal" && !g.attributes[n].isInstancedBufferAttribute) g.deleteAttribute(n); g.setIndex(null); FOLK.toss(m); };
  // once a frame. the ones nobody's worn in a while go away
  function clear() { tick++; if (tick % 120) return; if (made.size > KEEP) for (const [k, q] of made) if (tick - q.tick > 600) { made.delete(k); gone(q.m); } }
  const drop = P => { for (const [k, q] of made) if (q.P === P) { made.delete(k); gone(q.m); } };
  return { want, has, key, move, geo, body, clear, drop, get made() { return made; } };
})();
