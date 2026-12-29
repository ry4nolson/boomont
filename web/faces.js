// anybody's face on anybody's body, for people somebody made up (looks.js). every body in town came with one head, so your clothes used to pick your race for you.
// twelve faces, six kinds, men and women, baked by tools/people/faces.py. they're in faces.json and p/face-*.webp and nothing comes down till somebody's got one on.
// the body's own head gets cut off in the shader (LOOKS.shade), and this one goes on the same bones. the neck gets shrunk or let out to fit whatever neck is there, so the edge is under the skin or in a collar.
// everything about a face is in meters from between the eyes: x across, y up, z ahead.
"use strict";
const FACES = (() => {
  const Q = 12000, KEEP = 24, SOME = 6, made = new Map(), pics = new Map(), un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer, small = matchMedia("(pointer: coarse)").matches, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  let D = null, asked = null, tick = 0;
  async function load() { const d = await (await LOAD.get("faces.json")).json(); D = { n: d.n, flat: d.flat, uv: new Uint16Array(un(d.uv)), head: new Uint8Array(un(d.head)), neck: new Uint8Array(un(d.neck)), eye: new Uint8Array(un(d.eye)), lod: d.lod.map(l => new Uint16Array(un(l))), at: {} }; for (const k in d.at) D.at[k] = new Int16Array(un(d.at[k])); }
  // a picture. phones get theirs at half size unless it's you, or somebody you're making
  function want(n, big) {
    let f = pics.get(n); if (!f) { f = { name: "face " + n, n, on: 0, big: 0, tick, lost: 0, sorted: 1, sex: n.endsWith("f") ? "female" : "male" }; pics.set(n, f); }
    f.tick = tick; if (f.busy || f.lost || f.on && (!big || f.big || !small)) return f; f.busy = 1;
    (async () => { try { await (asked || (asked = load())); const img = await FOLK.pic(`p/face-${n}.webp`, big || !small ? 1 : 0.5); if (f.map) { f.map.dispose(); f.map.image = img; f.map.needsUpdate = true; } else FOLK.coated(f, img); LOOKS.tones(f).uSkin.value.set(0.5, 0.285, 0.19); f.big = big || !small; f.on = 1; } catch (e) { if (!D) asked = null; if (!f.on) { f.lost = 1; setTimeout(() => { f.lost = 0; }, 20000); console.warn("no face " + n, e); } } f.busy = 0; })(); return f;
  }
  // the one they've picked, once it's here. ask and it starts coming
  const get = (l, big) => { const n = LOOKS.facing(l); if (!n) return null; const f = want(n, big); return f.on ? f : null; };

  // ---------------------------------------------------------------- fitting one on a body
  const fits = new Map();
  function fit(l) {
    const b = LOOKS.wearing(l), key = b.n; let g = fits.get(key); if (g) return g; const n = LOOKS.facing(l), P = FOLK.find(b.who); LOOKS.sort(P); const at = D.at[n], [ey, ez, , f] = b.head, J = P.J, A = P.m[0].geometry.attributes, X = P.m[0].geometry.index.array, p = A.position.array, K = A.gk.array, I = A.skI.array, W = A.skW.array, N = D.n;
    const cut = b.cut_, skin = i => (P.dye ? K[i * 4] < 1 && K[i * 4 + 1] + (p[i * 3 + 2] / Q - ez > -0.08 ? K[i * 4 + 2] : 0) > 100 : K[i * 4 + 1] > 120) && p[i * 3 + 1] / Q > ey - 0.36 && p[i * 3 + 1] / Q < ey - 0.02, near = [], T = [], C_ = [], tri = t => [0, 1, 2].flatMap(e => [p[X[t + e] * 3] / Q, p[X[t + e] * 3 + 1] / Q - ey, p[X[t + e] * 3 + 2] / Q - ez]), rag = i => K[i * 4] < 2.5 && K[i * 4 + 1] < 100 && K[i * 4 + 2] < 100 && Math.abs(p[i * 3 + 1] / Q - ey + 0.18) < 0.13; for (let t = 0; t < X.length; t += 3) if (skin(X[t]) && skin(X[t + 1]) && skin(X[t + 2])) T.push(tri(t)); else if ([0, 1, 2].every(e => rag(X[t + e]))) C_.push(tri(t)); for (let i = 0; i < K.length / 4; i++) if (skin(i)) near.push(i);
    const cloth = GROW.probe(C_), hit = GROW.probe(T), mid = y => { const t = clamp((y + ey - J[13]) / (J[16] - J[13] || 1), -0.5, 1.2); return J[14] + (J[17] - J[14]) * t - ez; }, ALL = N + 49 * 13 + 25 * 8 + 13 * 5, V = new Float32Array(ALL * 3), bone = new Uint8Array(ALL * 4), wt = new Uint8Array(ALL * 4), deep = new Float32Array(ALL);
    const lay = (x, y, z) => y + 0.4 * (z + 0.1), nearest = (l, at, x, y, z) => { let best = -1, bd = 1; for (const j of l) { const q = at(j), e = (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2; if (e < bd) { bd = e; best = j; } } return best; };
    const put = (i, w) => { const all = w.reduce((s, q) => s + q[1], 0) || 1; let left = 255; w.sort((a, b) => a[1] - b[1]).slice(-4).forEach(([b, v], e, l) => { const q = e === l.length - 1 ? left : Math.min(left, Math.round(v / all * 255)); bone[i * 4 + e] = b; wt[i * 4 + e] = q; left -= q; }); }, own = i => [[5, D.head[i]], [4, D.neck[i]], [3, Math.max(0, 255 - D.head[i] - D.neck[i])]];
    for (let i = 0; i < N; i++) { const p = [0, 1, 2].map(e => at[i * 3 + e] / 1e5 * f); deep[i] = D.eye[i] ? 1 : lay(...p); V.set(p, i * 3); put(i, own(i)); }
    const mine = [], low = []; for (let t = 0; t < D.lod[0].length; t += 3) { const q = [0, 1, 2].map(e => D.lod[0][t + e]); if (!D.eye[q[0]] && Math.min(...q.map(i => deep[i])) < cut + 0.08) mine.push(q.flatMap(i => [V[i * 3], V[i * 3 + 1], V[i * 3 + 2]])); } for (let i = 0; i < N; i++) if (deep[i] < cut + 0.07) low.push(i); const self = GROW.probe(mine);
    // how thick the neck that's already there is, a turn of it, and up into their head that size, or down to their own neck if that's smaller. their own gets sucked in under it
    const LAP = 48, base = [], feel = (a, d) => { let r = 0.06, on = 0; for (let e = 0; e < 4; e++) { let y = d - 0.4 * (Math.cos(a) * r + mid(d) + 0.1); const c = mid(y); y = d - 0.4 * (c + Math.cos(a) * r + 0.1); on = hit([0, y, c], [Math.sin(a), 0, Math.cos(a)]); r = on || r; } return on; },
      // some had hair down their neck. back there it starts from wherever their skin does
      wide = Array.from({ length: LAP }, (_, i) => { const a = i / LAP * TAU, v = [Math.sin(a), 0, Math.cos(a)]; for (let d = cut - 0.004; d > cut - 0.09; d -= 0.006) { const r = feel(a, d), y = d - 0.4 * (mid(d) + v[2] * 0.06 + 0.1), w = r ? 9 : cloth([0, y, mid(y)], v, 1); if (w > 0.03 && w < 0.16) { const y = cut + 0.025 - 0.4 * (mid(cut) + v[2] * 0.05 + 0.1); base.push(cut); return Math.min(w - 0.005, v[2] < -0.2 && self([0, y, mid(y)], v) + 0.01 || 0.065); } if (r) { base.push(d + 0.004); return r; } } base.push(cut); return 0.055; }), size = a => { const q = ((a / TAU) % 1 + 1) % 1 * LAP, i = Math.floor(q), v = e => wide[(i + e + LAP) % LAP], t = q - i; return lerp((v(-1) + v(0) * 2 + v(1)) / 4, (v(0) + v(1) * 2 + v(2)) / 4, t); };
    { const w = base.map((_, i) => Math.min(...[-2, -1, 0, 1, 2].map(e => base[(i + e + LAP) % LAP]))); w.forEach((_, i) => { base[i] = [-2, -1, 0, 1, 2].reduce((s, e) => s + w[(i + e + LAP) % LAP], 0) / 5; }); }
    // where their head starts over it, and how far out the head goes there. the top of the sleeve has to stay in under that, or it sticks out past their jaw
    const over = Array.from({ length: LAP }, (_, i) => { const a = i / LAP * TAU, v = [Math.sin(a), 0, Math.cos(a)], R = size(a); for (let d = cut + (Math.cos(a) < -0.2 ? 0.012 : 0.03); d < cut + 0.1; d += 0.006) { const y = d - 0.4 * (mid(d) + Math.cos(a) * R + 0.1), m = self([0, y, mid(y)], v); if (m > 0.04) return [Math.max(d + 0.012, cut + (Math.cos(a) < -0.2 ? 0.06 : 0)), m]; } return [cut + 0.07, R]; });
    const lean = [], slim = low.map(i => { const c = mid(V[i * 3 + 1]), x = V[i * 3], z = V[i * 3 + 2] - c, r = Math.hypot(x, z) || 1, R = size(Math.atan2(x, z)), k = (1 - ss(cut + 0.006, cut + 0.05, deep[i])) * (1 - ss(1.15, 1.35, r / R) * ss(-0.5, 0, z / r)), q = lerp(r, Math.min(r, R) - 0.004, k) / r; return [i, x * q, c + z * q]; });
    const rings = [[48, 12], [24, 7], [12, 4]].map(([nu, nv], h) => { const o = N + [0, 49 * 13, 49 * 13 + 25 * 8][h], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const a = (i % nu) / nu * TAU, [top, far] = over[(i % nu) * LAP / nu], C = base[(i % nu) * LAP / nu], d = lerp(top, C - 0.024, j / nv), k = 1 - ss(C, C + 0.036, d); let y = d, r = size(a), z = 0; for (let e = 0; e < 4; e++) { const c = mid(y), R = size(a), v = [Math.sin(a), 0, Math.cos(a)], b = d < C ? hit([0, y, c], v) || R : R; r = lerp(lerp(R, Math.min(R, (Math.cos(a) < -0.2 && self([0, y, c], v) || far) - 0.006), ss(C, Math.min(top - 0.012, cut + 0.04), d)), b + lerp(-0.004, 0.0012, ss(C - 0.016, C - 0.004, d)), k); const w = cloth([0, y, c], v, 1); if (w > 0.03 && w < 1) r = Math.min(r, w - 0.005); z = c + Math.cos(a) * r; y = d - 0.4 * (z + 0.1); }
      const x = Math.sin(a) * r, n = o + j * (nu + 1) + i, A_ = nearest(low, q => [V[q * 3], V[q * 3 + 1], V[q * 3 + 2]], x, y, z), B_ = nearest(near, q => [p[q * 3] / Q, p[q * 3 + 1] / Q - ey, p[q * 3 + 2] / Q - ez], x, y, z), w = new Map(own(Math.max(0, A_)).map(([b, v]) => [b, v * (1 - k)])); for (let e = 0; e < 4 && B_ >= 0; e++) { const b = I[B_ * 4 + e]; w.set(b, (w.get(b) || 0) + W[B_ * 4 + e] * k); }
      V.set([x, y, z], n * 3); put(n, [...w]); deep[n] = d; lean[n - N] = [B_, k]; if (i < nu && j < nv) { const b = n + nu + 1; ix.push(n, b, n + 1, n + 1, b, b + 1); }
    } return ix; });
    for (const [i, x, z] of slim) { V[i * 3] = x; V[i * 3 + 2] = z; }
    for (let i = 0; i < V.length; i += 3) { V[i + 1] += ey; V[i + 2] += ez; } const lod = D.lod.map((l, h) => { const o = []; for (let t = 0; t < l.length; t += 3) if (Math.max(deep[l[t]], deep[l[t + 1]], deep[l[t + 2]]) > cut + 0.004) o.push(l[t], l[t + 1], l[t + 2]); return [...o, ...rings[h]]; });
    // which way it all faces, off the good one. two corners in one spot have to agree, or there's a line down the side of their head
    const nor = new Int8Array(ALL * 4); lod.forEach((L, h) => {
      const all = new Map(), id = i => (D.eye[i] || 0) + (i >= N) * 2 + "," + Math.round(V[i * 3] * 2e4) + "," + Math.round(V[i * 3 + 1] * 2e4) + "," + Math.round(V[i * 3 + 2] * 2e4); for (let t = 0; t < L.length; t += 3) { if (h && L[t] < N) continue; const [a, b, c] = [L[t] * 3, L[t + 1] * 3, L[t + 2] * 3], u = [0, 1, 2].map(e => V[b + e] - V[a + e]), v = [0, 1, 2].map(e => V[c + e] - V[a + e]), q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (let e = 0; e < 3; e++) { const k = id(L[t + e]), s = all.get(k) || [0, 0, 0]; for (let n = 0; n < 3; n++) s[n] += q[n]; all.set(k, s); } }
      for (const i of L) { if (h && i < N) { if (!nor[i * 4] && !nor[i * 4 + 1] && !nor[i * 4 + 2]) nor[i * 4 + 2] = 127; continue; } let s = all.get(id(i)); const [b, k] = lean[i - N] || [-1], n = A.normal.array; if (b >= 0) { const l = Math.hypot(...s) || 1; s = s.map((v, e) => v / l * (1 - k) + n[b * 4 + e] / 127 * k); } const l = Math.hypot(...s); nor.set(l > 1e-14 ? s.map(v => Math.round(v / l * 127)) : [0, 0, 127], i * 4); }
    });
    // all of the sleeve is the same bit of the picture, where it's one plain color
    const pos = Int16Array.from(V, v => Math.round(v * Q)), gk = new Uint8Array(ALL * 4), uv = new Uint16Array(ALL * 2); uv.set(D.uv); for (let i = 0; i < ALL; i++) { if (!D.eye[i]) gk[i * 4 + 1] = 255; if (i >= N) { uv[i * 2] = D.flat[0]; uv[i * 2 + 1] = D.flat[1]; } }
    g = lod.map(l => { const o = new THREE.BufferGeometry(), at = (n, a, s, norm) => o.setAttribute(n, new THREE.BufferAttribute(a, s, norm)); at("position", pos, 3); at("grp", new Uint8Array(ALL), 1); at("gk", gk, 4); at("normal", nor, 4, true); at("uv", uv, 2, true); at("skI", bone, 4); at("skW", wt, 4, true); o.setIndex(l); o.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3); return o; });
    fits.set(key, g); if (fits.size > KEEP) fits.delete(fits.keys().next().value); return g;
  }
  // for grow.js, so it can feel its way around this head and not the one it's covering
  const skull = l => { const g = fit(l)[1]; return { p: g.attributes.position.array, X: g.index.array, eye: D.eye }; };
  // parts.js, for everybody it dresses. m is the pile their body's in, i is which one, row is their bones. how is 0 up close, 1 across the street, 2 far off
  const M = new THREE.Matrix4();
  function put(p, f, m, i, row, how, tint) {
    const key = LOOKS.wearing(p.mk).n + how; let q = made.get(key); if (!q) { q = FOLK.like(f, fit(p.mk)[how]); q.face = f; made.set(key, q); } q.tick = tick; if (q.count >= q.max) return; const n = q.count++; m.getMatrixAt(i, M); q.setMatrixAt(n, M); q.A.iRow.setXY(n, row, 0); tint(q.A, n);
  }
  // once a frame. faces nobody's had on in a while go away, a phone's got better things to remember
  function clear() {
    tick++; if (tick % 120) return; for (const [k, q] of made) if (tick - q.tick > 900) { made.delete(k); FOLK.toss(q); }
    if (pics.size > SOME) for (const [n, f] of [...pics].sort((a, b) => a[1].tick - b[1].tick)) { if (pics.size <= SOME) break; if (!f.on || f.busy || tick - f.tick < 900 || [...made.values()].some(q => q.face === f)) continue; pics.delete(n); f.map.dispose(); f.m[0].material.dispose(); }
  }
  return { get, put, fit, skull, clear, lost: l => { const f = pics.get(LOOKS.facing(l)); return !!f && !!f.lost; }, get made() { return made; } };
})();
