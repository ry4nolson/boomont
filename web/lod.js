// simpler versions of everything, for when it's far off. nobody has to make them by hand: anything that goes through `inst` in render3d.js
// gets them. README, "simple from far away".
"use strict";
const LOD = (() => {
  // how far off a version can be, in meters. it only gets used once that's smaller than PX pixels on the screen, so you can't see the swap
  const OFF = [0.02, 0.06], PX = 0.6;
  // take corners out of a model one at a time, the ones that matter least first, till the next one would move the outside by more than `off`.
  // no new corners, just a shorter list of triangles, so all the versions of a thing share one set of points. p, N, tag, zone and ix are the
  // model's own lists, k is how many units are in a meter. it takes a while, so it only ever runs in the worker
  function thin({ p, N, nn, tag, zone, whl, ix, k, draw, lamps, bare }, offs) {
    const n = p.length / 3, T = (ix ? ix.length : n) / 3;
    // corners in the same spot are one point. they're only apart because the paint or the shading changes there
    const at = new Map(), pt = new Int32Array(n), P = [], kin = []; for (let i = 0; i < n; i++) { const x = p[i * 3] / k, y = p[i * 3 + 1] / k, z = p[i * 3 + 2] / k, h = Math.round(x * 2000) + "," + Math.round(y * 2000) + "," + Math.round(z * 2000); let j = at.get(h); if (j === undefined) { at.set(h, j = P.length / 3); P.push(x, y, z); kin.push([]); } pt[i] = j; kin[j].push(i); }
    const M = kin.length, C = new Int32Array(T * 3), dead = new Uint8Array(T), use = Array.from({ length: M }, () => new Set()), flat = [], known = new Map(), on = Array.from({ length: M }, () => []); let left = 0;
    const what = i => (tag ? tag[i] : 0) * 16 + (zone ? zone[i] : 0) + (whl ? Math.round(whl[i * 4] * 50) * 1e3 + Math.round(whl[i * 4 + 2] * 50) * 1e6 : 0);
    // every point keeps a list of the flat faces that ever touched it. it can go as long as it lands within reach of all of them. it's the
    // worst one that counts, not the average. on average a fence board is nearly nothing, and then the whole fence is gone
    const face = (x, y, z, d) => { const h = Math.round(x * 50) + "," + Math.round(y * 50) + "," + Math.round(z * 50) + "," + Math.round(d * 500); let i = known.get(h); if (i === undefined) { known.set(h, i = flat.length / 4); flat.push(x, y, z, d); } return i; }, add = (j, i) => { if (!on[j].includes(i)) on[j].push(i); };
    const cross = (a, b, c) => { const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; }, edge = new Map();
    for (let t = 0; t < T; t++) {
      for (let e = 0; e < 3; e++) C[t * 3 + e] = ix ? ix[t * 3 + e] : t * 3 + e; const [a, b, c] = [pt[C[t * 3]], pt[C[t * 3 + 1]], pt[C[t * 3 + 2]]]; if (a === b || b === c || a === c) { dead[t] = 1; continue; } left++; const q = cross(a, b, c), L = Math.hypot(...q) || 1e-12, x = q[0] / L, y = q[1] / L, z = q[2] / L, d = -(x * P[a * 3] + y * P[a * 3 + 1] + z * P[a * 3 + 2]);
      const f = face(x, y, z, d); for (const j of [a, b, c]) { use[j].add(t); add(j, f); } for (const [u, v] of [[a, b], [b, c], [c, a]]) { const h = u < v ? u * M + v : v * M + u, s = edge.get(h); if (s) { s.n++; if (s.w !== what(C[t * 3])) s.cut = 1; } else edge.set(h, { n: 1, w: what(C[t * 3]), q: [x, y, z] }); }
    }
    // the rim of an open piece, or where two paints meet, holds its shape too
    let c = 0; for (const [h, s] of edge) { if (s.n === 1 || s.cut) { const u = Math.floor(h / M), v = h % M, ex = P[v * 3] - P[u * 3], ey = P[v * 3 + 1] - P[u * 3 + 1], ez = P[v * 3 + 2] - P[u * 3 + 2]; let x = ey * s.q[2] - ez * s.q[1], y = ez * s.q[0] - ex * s.q[2], z = ex * s.q[1] - ey * s.q[0]; const L = Math.hypot(x, y, z) || 1; x /= L; y /= L; z /= L; const d = -(x * P[u * 3] + y * P[u * 3 + 1] + z * P[u * 3 + 2]); const f = face(x, y, z, d); add(u, f); add(v, f); } }
    // sinking in a little is fine. sticking out covers up the lights and handles, and a light that sinks goes behind the paint
    const lit = new Uint8Array(M); if (lamps && tag) for (let i = 0; i < n; i++) if (tag[i] === 3 || tag[i] === 4) lit[pt[i]] = 1;
    const cost = (u, v) => { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; let m = 0; for (const i of on[u]) { const o = i * 4, e = flat[o] * x + flat[o + 1] * y + flat[o + 2] * z + flat[o + 3], q = e > 0 ? e * 8 : lit[u] ? -e * 8 : -e; if (q > m) m = q; } return m + 0.001 * Math.hypot(P[u * 3] - x, P[u * 3 + 1] - y, P[u * 3 + 2] - z); };
    // the cheapest move first
    const heap = [], up = e => { let i = heap.push(e) - 1; while (i) { const j = i - 1 >> 1; if (heap[j][0] <= heap[i][0]) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } }, down = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let j = i * 2 + 1; if (j >= heap.length) break; if (j + 1 < heap.length && heap[j + 1][0] < heap[j][0]) j++; if (heap[i][0] <= heap[j][0]) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } } return r; };
    const gone = new Uint8Array(M), age = new Uint32Array(M), push = (u, v) => { const e = cost(u, v); if (e <= offs[offs.length - 1]) up([e, u, v, age[u] + age[v]]); }; c = 0; for (const h of edge.keys()) { const u = Math.floor(h / M), v = h % M; push(u, v); push(v, u); }
    // how far across a triangle is at its skinniest
    const wide = (a, b, c) => { const l = (i, j) => Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]); return Math.hypot(...cross(a, b, c)) / (Math.max(l(a, b), l(b, c), l(c, a)) || 1); };
    // small stuff is made of layers, slats over a dark box, and the box is close enough to the slats that they'd all fold up and leave it the wrong
    // color. so on those no paint gets to lose more than a quarter of what there was
    const paint = new Map(), had = new Map(), size = (a, b, c) => Math.hypot(...cross(a, b, c)); if (bare) { for (let t = 0; t < T; t++) if (!dead[t]) { const w = what(C[t * 3]); paint.set(w, (paint.get(w) || 0) + size(pt[C[t * 3]], pt[C[t * 3 + 1]], pt[C[t * 3 + 2]])); } for (const [w, a] of paint) had.set(w, a * 0.75); }
    const out = [], snap = () => { const l = []; for (let t = 0; t < T; t++) if (!dead[t] && !(bare && bare[t] && o === offs.length && wide(pt[C[t * 3]], pt[C[t * 3 + 1]], pt[C[t * 3 + 2]]) < bare[t] * 1.5)) l.push(C[t * 3], C[t * 3 + 1], C[t * 3 + 2]); return l; }; let o = 0;
    // the corner at v that looks the most like corner i did. -1 if there's nothing there with the same paint, facing about the same way.
    // without that a flat board picks up the light its edge gets
    // `draw` is the numbers the panel lines and the skin get drawn from. they have to land where the old triangle would've put them, or the lines go crooked
    const want = []; const aim = (t, v) => { const a = pt[C[t * 3]], b = pt[C[t * 3 + 1]], c = pt[C[t * 3 + 2]], q = cross(a, b, c), L = q[0] * q[0] + q[1] * q[1] + q[2] * q[2] || 1e-12, f = (i, j) => { const r = cross(i, j, v); return (r[0] * q[0] + r[1] * q[1] + r[2] * q[2]) / L; }, wa = f(b, c), wb = f(c, a), wc = 1 - wa - wb; draw.forEach(([l], n) => { for (let e = 0; e < 2; e++) want[n * 2 + e] = l[C[t * 3] * 2 + e] * wa + l[C[t * 3 + 1] * 2 + e] * wb + l[C[t * 3 + 2] * 2 + e] * wc; }); };
    const like = (i, v) => { const w = what(i); let r = -1, m = N ? 0.6 : -9; for (const j of kin[v]) if (what(j) === w && !(draw && draw.some(([l, by], n) => Math.abs(l[j * 2] - want[n * 2]) > by || Math.abs(l[j * 2 + 1] - want[n * 2 + 1]) > by))) { const s = N ? N[i * nn] * N[j * nn] + N[i * nn + 1] * N[j * nn + 1] + N[i * nn + 2] * N[j * nn + 2] : 0; if (s > m) { m = s; r = j; } } return r; };
    for (c = 0; heap.length && o < offs.length; c++) {
      const [e, u, v, w] = down(); if (gone[u] || gone[v] || w !== age[u] + age[v]) continue; while (o < offs.length && e > offs[o]) { out[o++] = snap(); } if (o >= offs.length) break;
      const move = [], lost = new Map(), lose = (t, a) => { const w = what(C[t * 3]); lost.set(w, (lost.get(w) || 0) + a); }; let ok = true, shut = 0;
      for (const t of use[u]) { const i = [0, 1, 2].find(q => pt[C[t * 3 + q]] === u), b = pt[C[t * 3 + (i + 1) % 3]], d = pt[C[t * 3 + (i + 2) % 3]]; if (b === v || d === v) { shut++; if (bare) lose(t, size(u, b, d)); continue; } const was = cross(u, b, d), now = cross(v, b, d), l = Math.hypot(...was) * Math.hypot(...now), s = (draw && aim(t, v), like(C[t * 3 + i], v)); if (s < 0 || l < 1e-14 || (was[0] * now[0] + was[1] * now[1] + was[2] * now[2]) / l < 0.2) { ok = false; break; } move.push(t * 3 + i, s); if (bare) lose(t, Math.hypot(...was) - Math.hypot(...now)); }
      if (!ok || !shut) continue;
      if (bare) { for (const [w, a] of lost) if (a > 0 && paint.get(w) - a < had.get(w)) ok = false; if (!ok) continue; for (const [w, a] of lost) paint.set(w, paint.get(w) - a); }
      for (const t of [...use[u]]) if ([0, 1, 2].some(q => pt[C[t * 3 + q]] === v)) { dead[t] = 1; left--; for (let q = 0; q < 3; q++) use[pt[C[t * 3 + q]]].delete(t); } for (let i = 0; i < move.length; i += 2) { C[move[i]] = move[i + 1]; use[v].add(move[i] / 3 | 0); }
      for (const i of on[u]) add(v, i); gone[u] = 1; use[u].clear(); age[v]++; const near = new Set(); for (const t of use[v]) for (let q = 0; q < 3; q++) near.add(pt[C[t * 3 + q]]); near.delete(v); for (const j of near) { push(v, j); push(j, v); }
    }
    while (o < offs.length) out[o++] = snap(); return out.map(l => n < 65536 ? new Uint16Array(l) : new Uint32Array(l));
  }
  if (typeof window === "undefined") { onmessage = e => { let r = null; try { const m = e.data; r = thin(m, m.off); r.push(...thin({ ...m, N: null, draw: null, bare: null, tag: m.k > 1 ? m.tag : null }, [m.off[m.off.length - 1]])); } catch (q) { console.warn("lod: " + q.message); } postMessage({ id: e.data.id, r }); }; return; }

  // the game's side. ask for a model once, and `then` gets the shorter lists when the worker's done with it. the last one's only for
  // its shadow, that doesn't care about paint or which way things face. no worker, no simple versions
  let crew, n = 0; const wait = new Map();
  function ask(g, then) {
    if (crew === undefined) { try { crew = new Worker("lod.js"); crew.onmessage = e => { const f = wait.get(e.data.id); wait.delete(e.data.id); if (e.data.r) f(e.data.r); }; crew.onerror = () => { crew = null; wait.clear(); }; } catch (e) { crew = null; } }
    if (!crew) return; const A = g.attributes, own = a => a ? a.array.slice() : null, id = ++n; wait.set(id, then);
    crew.postMessage({ id, off: OFF, p: own(A.position), N: A.normal && !(A.normal.array instanceof Float32Array) ? Float32Array.from(A.normal.array, v => v / (A.normal.array instanceof Int16Array ? 32767 : 127)) : own(A.normal), nn: A.normal ? A.normal.itemSize : 3, tag: own(A.grp || A.part || A.tag), lamps: !!A.part, zone: own(A.zone), whl: own(A.whl), draw: [[A.seam, 0.03], [A.uv, 0.02]].filter(e => e[0]).map(([a, by]) => { const l = new Float32Array(a.count * 2); for (let i = 0; i < a.count; i++) { l[i * 2] = a.getX(i); l[i * 2 + 1] = a.getY(i); } return [l, by]; }), ix: g.index ? g.index.array.slice() : null, bare: g.bare || null, k: A.grp && A.skI ? 12000 : 1 });
  }
  // taking corners out can't do much with a thin board or a chain, every one of its corners matters. so mark the faces that are too thin to see
  // from far off, and the farthest version goes without them. drop gets which way a face points and how far across it is at its skinniest, in meters
  function bare(g, drop) {
    const p = g.attributes.position.array, ix = g.index.array, o = g.bare = new Float32Array(ix.length / 3), v = [0, 1, 2].map(() => new THREE.Vector3()), n = new THREE.Vector3(), e = new THREE.Vector3();
    for (let t = 0; t < o.length; t++) { v.forEach((q, i) => q.fromArray(p, ix[t * 3 + i] * 3)); const l = Math.max(v[0].distanceTo(v[1]), v[1].distanceTo(v[2]), v[2].distanceTo(v[0])); n.subVectors(v[1], v[0]).cross(e.subVectors(v[2], v[0])); const w = n.length() / (l || 1); n.normalize(); if (drop(n.x, n.y, n.z, w)) o[t] = w || 1e-9; }
    return g;
  }
  return { OFF, PX, ask, bare, on: true, get busy() { return wait.size; } };
})();
