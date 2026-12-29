// packs the blocks for the fair round: one big list of corners, one big list of triangles, cut into little bunches the culling can throw away.
// node tools/fair.js   reads web/pack, writes web/fair/pack.json and pack.bin
const fs = require("fs"), path = require("path"), zlib = require("zlib"), W = path.join(__dirname, "../web/"), S = JSON.parse(fs.readFileSync(W + "pack/scene.json"));
const un = f => { let b = fs.readFileSync(f); if (b[0] === 31 && b[1] === 139) b = zlib.gunzipSync(b); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, bin = un(W + "pack/scene.bin"), folk = un(W + "pack/folk.bin");
const MAX = 128, tr = m => S.mats[m].tr, big = m => S.mats[m].map >= 0 && S.tex[S.mats[m].map].w >= 1024;
// 0 big pictures, 1 small ones, 2 both sides or cut out, 3 see through
const group = m => tr(m) ? 3 : S.mats[m].side === 2 || S.mats[m].at ? 2 : big(m) ? 0 : 1;
const pos = [], att = [], idx = []; let nv = 0, ni = 0;
function corners(r, mat, at) {      // 12 bytes of where, 16 of everything else
  const q = new Uint16Array(bin, r.p, r.n * 4), nr = new Int8Array(bin, r.nr, r.n * 4), uv = new Float32Array(bin, r.uv, r.n * 2), c = new Uint8Array(bin, r.c, r.n * 4), P = new Float32Array(r.n * 3), A = new ArrayBuffer(r.n * 16), f = new Float32Array(A), b = new Int8Array(A), u = new Uint8Array(A);
  for (let i = 0; i < r.n; i++) { for (let e = 0; e < 3; e++) { P[i * 3 + e] = r.lo[e] + q[i * 4 + e] / 65535 * (r.hi[e] - r.lo[e]) + at[e]; b[i * 16 + 8 + e] = nr[i * 4 + e]; } b[i * 16 + 11] = mat; f[i * 4] = uv[i * 2]; f[i * 4 + 1] = uv[i * 2 + 1]; for (let e = 0; e < 4; e++) u[i * 16 + 12 + e] = c[i * 4 + e]; }
  pos.push(Buffer.from(P.buffer)); att.push(Buffer.from(A)); const base = nv; nv += r.n; return { P, base };
}
const list = (b, r) => r.w === 2 ? new Uint16Array(b, r.i, r.ni) : new Uint32Array(b, r.i, r.ni);
const put = I => { const first = ni; idx.push(Buffer.from(I.buffer, I.byteOffset, I.byteLength)); ni += I.length; return first; };
const part = (x) => { x &= 1023; x = (x | x << 16) & 0x30000ff; x = (x | x << 8) & 0x300f00f; x = (x | x << 4) & 0x30c30c3; return (x | x << 2) & 0x9249249; };
const ball = (P, l) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const v of l) for (let e = 0; e < 3; e++) { const p = P[v * 3 + e]; if (p < lo[e]) lo[e] = p; if (p > hi[e]) hi[e] = p; } const c = lo.map((v, e) => (v + hi[e]) / 2); let r = 0; for (const v of l) r = Math.max(r, Math.hypot(P[v * 3] - c[0], P[v * 3 + 1] - c[1], P[v * 3 + 2] - c[2])); return [...c, r + 0.01]; };
const pieces = [], bunches = [], order = S.meshes.map((r, i) => i).sort((a, b) => { const A = S.meshes[a], B = S.meshes[b]; return group(A.m) - group(B.m) || (A.ord || 0) - (B.ord || 0) || a - b; });
for (const k of order) {
  const r = S.meshes[k], g = group(r.m), { P, base } = corners(r, r.m, r.at), I = list(bin, r), n = I.length / 3, T = [];
  const all = ball(P, I), sc = 1023 / Math.max(1e-3, 2 * all[3]);
  for (let t = 0; t < n; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, u = [0, 1, 2].map(e => P[b + e] - P[a + e]), v = [0, 1, 2].map(e => P[c + e] - P[a + e]), N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...N); if (!(l > 1e-12)) continue; for (let e = 0; e < 3; e++) N[e] /= l;
    // which way it faces, then where it is
    const ax = Math.abs(N[1]) > 0.75 ? (N[1] > 0 ? 0 : 1) : 2 + (Math.floor((Math.atan2(N[2], N[0]) + Math.PI / 4) / (Math.PI / 2)) & 3), m = [0, 1, 2].map(e => Math.max(0, Math.min(1023, ((P[a + e] + P[b + e] + P[c + e]) / 3 - all[e] + all[3]) * sc | 0)));
    T.push({ t, N, l: l / 2, ax, k: part(m[0]) | part(m[1]) << 1 | part(m[2]) << 2 });
  }
  T.sort((a, b) => a.ax - b.ax || a.k - b.k); const out = new Uint32Array(T.length * 3), first = ni; let s = 0;
  const cut = e => { const l = [], ax = [0, 0, 0]; let area = 0; for (let i = s; i < e; i++) { const q = T[i]; for (let j = 0; j < 3; j++) { l.push(I[q.t * 3 + j]); out[i * 3 + j] = I[q.t * 3 + j] + base; ax[j] += q.N[j]; } area += q.l; } const L = Math.hypot(...ax) || 1; for (let j = 0; j < 3; j++) ax[j] /= L; let md = 1; for (let i = s; i < e; i++) md = Math.min(md, T[i].N[0] * ax[0] + T[i].N[1] * ax[1] + T[i].N[2] * ax[2]);
    bunches.push([...ball(P, l), ...ax, g > 1 || md < 0.1 ? 9 : Math.sqrt(1 - md * md) + 0.01, first + s * 3, (e - s) * 3, g, (r.cast && g < 2 ? 1 : 0) | (g < 2 && area > 60 && area / (e - s) > 3 ? 2 : 0) | pieces.length << 2]); s = e; };
  for (let i = 1; i <= T.length; i++) if (i === T.length || i - s >= MAX || T[i].ax !== T[i - 1].ax && i - s >= 24) cut(i);
  put(out); pieces.push([...all, first, out.length, g, r.cast && g < 2 ? 1 : 0]);
}
const still = ni, kinds = [];
for (const r of [...S.piles, ...S.cars]) { const { base } = corners(r, S.mats.length + (r.leaf ? 1 : 0), [0, 0, 0]); kinds.push({ leaf: r.leaf ? 1 : 0, near: r.near, cast: r.cast === undefined ? 1 : r.cast, lod: [r, ...r.lod].map(l => { const I = Uint32Array.from(list(bin, l), v => v + base); return [put(I), I.length]; }) }); }
// people. bones and weights go in where the paint goes
const fpos = [], fatt = [], fidx = []; let fv = 0, fi = 0;
const people = S.folk.kinds.map(k => ({ lod: k.lod.map(l => { const P = new Int16Array(folk, l.pos, l.n * 4), N = new Int8Array(folk, l.nor, l.n * 4), U = new Uint8Array(folk, l.uv, l.n * 4), B = new Uint8Array(folk, l.bone, l.n * 4), Wt = new Uint8Array(folk, l.wt, l.n * 4), p = new Float32Array(l.n * 3), a = Buffer.alloc(l.n * 16); for (let i = 0; i < l.n; i++) { for (let e = 0; e < 3; e++) { p[i * 3 + e] = P[i * 4 + e] / 12000; a.writeInt8(N[i * 4 + e], i * 16 + 4 + e); } a.writeInt8(P[i * 4 + 3], i * 16 + 7); for (let e = 0; e < 4; e++) { a[i * 16 + e] = U[i * 4 + e]; a[i * 16 + 8 + e] = B[i * 4 + e]; a[i * 16 + 12 + e] = Wt[i * 4 + e]; } } const I = Uint32Array.from(list(folk, l), v => v + fv), o = [fi, I.length]; fpos.push(Buffer.from(p.buffer)); fatt.push(a); fidx.push(Buffer.from(I.buffer)); fv += l.n; fi += I.length; return o; }) }));
// how each lot and house got here doesn't matter anymore, just where the piles go
const out = [], O = {}; let at = 0; const save = (k, b) => { O[k] = [at, b.length]; out.push(b); at += b.length; if (at % 4) { out.push(Buffer.alloc(4 - at % 4)); at += 4 - at % 4; } };
const C = Buffer.alloc(bunches.length * 48); bunches.forEach((b, i) => { for (let e = 0; e < 8; e++) C.writeFloatLE(b[e], i * 48 + e * 4); for (let e = 8; e < 12; e++) C.writeUInt32LE(b[e], i * 48 + e * 4); }); const D = Buffer.alloc(pieces.length * 32); pieces.forEach((b, i) => { for (let e = 0; e < 4; e++) D.writeFloatLE(b[e], i * 32 + e * 4); for (let e = 4; e < 8; e++) D.writeUInt32LE(b[e], i * 32 + e * 4); });
save("pos", Buffer.concat(pos)); save("att", Buffer.concat(att)); save("idx", Buffer.concat(idx)); save("bunch", C); save("piece", D); save("fpos", Buffer.concat(fpos)); save("fatt", Buffer.concat(fatt)); save("fidx", Buffer.concat(fidx));
const small = S.piles.map(p => { const q = { ...p }; for (const [k, n] of [["mt", 16], ["col", 3]]) { q[k] = at; const b = Buffer.from(bin.slice(p[k], p[k] + p.count * n * 4)); out.push(b); at += b.length; } return q; });
const J = { ...S, meshes: undefined, skipped: undefined, piles: small, still, off: O, kinds, people, groups: S.mats.map((_, i) => group(i)), count: { corners: nv, tris: still / 3, bunches: bunches.length, pieces: pieces.length } };
fs.writeFileSync(W + "fair/pack.json", JSON.stringify(J)); const raw = Buffer.concat(out); fs.writeFileSync(W + "fair/pack.bin", zlib.gzipSync(raw, { level: 9 }));
console.log(J.count, "raw mb", raw.length / 1e6, "squeezed", fs.statSync(W + "fair/pack.bin").size / 1e6, "blockers", bunches.filter(b => b[11] & 2).length, bunches.filter(b => b[11] & 2).reduce((a, b) => a + b[9] / 3, 0), "no cone", bunches.filter(b => b[7] > 1).length, "groups", [0, 1, 2, 3].map(g => pieces.filter(p => p[6] === g).reduce((a, p) => a + p[5] / 3, 0)));
