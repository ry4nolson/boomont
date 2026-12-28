// turns the pack into what the logic wants, and wraps the rust version so it looks just like the javascript one
"use strict";
function WORLD(S, bin, folk) {
  const f32 = (b, o, n) => new Float32Array(b.slice(o, o + n * 4)), lin = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  const reach = r => Math.hypot(...[0, 1, 2].map(e => Math.max(Math.abs(r.lo[e]), Math.abs(r.hi[e])))), tris = r => [r.ni / 3, ...r.lod.map(l => l.ni / 3)];
  const tint = c => (c.some(v => v) ? c : c.fill(1));
  const line = (X, Y, Z, V) => { const l = { X, Y, Z: Z || X.map(() => 0.17), V: V || X.map(() => 0), S: [0] }; for (let i = 1; i < X.length; i++) l.S.push(l.S[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1])); l.len = l.S[X.length - 1]; return l; };
  const F = S.folk, clips = {}; for (const k in F.clips) { const c = F.clips[k]; clips[k] = { dur: c.dur, n: c.n, q: Float32Array.from(new Int16Array(folk.slice(c.q, c.q + c.n * 24 * 8)), v => v / 32767), h: f32(folk, c.h, c.n * 3) }; }
  return {
    at: [S.hold.x, S.hold.y], solids: S.solids, paths: S.paths.map(p => line(p.X, p.Y, p.Z, p.V)), walks: S.walks.map(p => line(p.X, p.Y)).filter(p => p.len > 8),
    cars: S.cars.map(c => { const v = S.veh[c.name]; return { len: v.len, wid: v.wid, mass: v.mass, reach: reach(c), tris: tris(c) }; }), colors: S.colors.map(lin),
    kinds: F.kinds.map(k => ({ leg: k.J[1] / F.hips, J: Float32Array.from(k.J), A: Float32Array.from(k.A), tris: k.lod.map(l => l.ni / 3) })), par: F.par, hips: F.hips, clips,
    shirts: [0xb04a3a, 0x2f5d8a, 0xe6e2d8, 0x3c7a4a, 0x222428, 0xd9a441, 0x8a8f96, 0x6a3a78].map(lin), pants: [0x2a3650, 0x1d1f24, 0x8a7a5c, 0x4a5a78, 0x5a5048].map(lin), hairs: [0x1a120c, 0x3a2412, 0x6a4420, 0xb08a50, 0x7a7a7a].map(lin),
    piles: S.piles.map(p => ({ count: p.count, reach: reach(p), cast: p.cast, close: p.leaf ? (p.near ? 1 : -1) : 0, tris: tris(p), m: f32(bin, p.mt, p.count * 16), c: tint(f32(bin, p.col, p.count * 3)) })),
  };
}
WORLD.flat = W => { const o = [...W.at], add = a => { for (const v of a) o.push(v); }, line = l => { o.push(l.X.length, l.len); for (let i = 0; i < l.X.length; i++) o.push(l.X[i], l.Y[i], l.Z[i], l.V[i], l.S[i]); }, many = l => { o.push(l.length); l.forEach(add); };
  many(W.solids); o.push(W.paths.length); W.paths.forEach(line); o.push(W.walks.length); W.walks.forEach(line);
  o.push(W.piles.length); for (const p of W.piles) { o.push(p.count, p.reach, p.cast, p.close, p.tris.length); add(p.m); add(p.c); }
  o.push(W.cars.length); for (const c of W.cars) o.push(c.len, c.wid, c.mass, c.reach, c.tris.length); o.push(W.kinds.length); for (const k of W.kinds) { o.push(k.tris.length, k.leg); add(k.J); add(k.A); }
  o.push(W.hips); add(W.par); for (const k of ["idle", "walk", "stroll", "jog"]) { const c = W.clips[k]; o.push(c.dur, c.n); add(c.q); add(c.h); } [W.colors, W.shirts, W.pants, W.hairs].forEach(many); return Float64Array.from(o); };
const THINK_WASM = async (mod, W, nCars, nPeople) => {
  const x = (await WebAssembly.instantiate(mod, {})).exports, flat = W.flat || (W.flat = WORLD.flat(W)), p = x.room(flat.length); new Float64Array(x.memory.buffer, p, flat.length).set(flat); x.build(p, flat.length, nCars, nPeople);
  // everything's made up front, so the memory never moves and these stay good
  const M = x.memory.buffer, sizes = [...W.piles.map(p => [Math.max(1, p.count), p]), ...W.cars.map(c => [Math.max(1, Math.ceil(nCars / W.cars.length)), c]), ...W.kinds.map(k => [Math.max(1, Math.ceil(nPeople / W.kinds.length)), k])], eye = new Float32Array(M, x.eye(), 37), piles = sizes.map(([max, k], i) => ({ max, tris: k.tris, out: k.tris.map((_, l) => ({ m: new Float32Array(M, x.out_m(i, l), max * 16), c: new Float32Array(M, x.out_c(i, l), max * 3), count: 0, casts: 0, lo: 0, hi: 0 })) })), outs = piles.flatMap(p => p.out), info = new Int32Array(M, x.info(), outs.length * 4);
  return { name: "rust", piles, bones: new Float32Array(M, x.bones(), 76 * 4 * Math.max(1, nPeople)), step: x.step, pose: x.pose, place: x.place, sift(e, f) { eye.set(e, 0); eye.set(f, 13); x.sift(); for (let i = 0; i < outs.length; i++) { const w = outs[i], o = i * 4; w.count = info[o]; w.casts = info[o + 1]; w.lo = info[o + 2]; w.hi = info[o + 3]; } }, dump: () => { const p = x.dump(); return [...new Float64Array(x.memory.buffer, p, nCars * 5 + nPeople * 3)]; }, moved: () => x.memory.buffer !== M };
};
if (typeof module !== "undefined") module.exports = { WORLD, THINK_WASM };
