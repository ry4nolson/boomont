// sculpts the aliens and puts them on the same 24 bones as everybody else, so they walk, drive and fall over with the moves people already have.
// there's no model to download. it's a pile of round shapes blended into each other, then a skin pulled tight around it and thinned out.
// npm install --no-save meshoptimizer, then node tools/aliens/grow.mjs
// writes web/crew/grey.json and tourist.json (the one who's trying to fit in), and one small picture they share
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url"; import { MeshoptSimplifier as S } from "meshoptimizer"; await S.ready;
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../web/crew"), b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString("base64");
// where the joints are, arms straight out, facing +z, meters. same order as BONES in tools/crew/pack.mjs
const arm = k => [[k * 0.015, 1.02, 0.01], [k * 0.108, 1.012, -0.02], [k * 0.365, 1.012, -0.024], [k * 0.61, 1.012, -0.02], [k * 0.7, 1.012, -0.018]], leg = k => [[k * 0.056, 0.66, 0], [k * 0.056, 0.365, 0.004], [k * 0.056, 0.062, -0.018], [k * 0.056, 0.014, 0.075]];
const J = [[0, 0.665, -0.02], [0, 0.745, -0.012], [0, 0.835, -0.01], [0, 0.93, -0.014], [0, 1.065, -0.018], [0, 1.135, -0.006], ...arm(1), ...arm(-1), ...leg(1), ...leg(-1)];

// ---------------------------------------------------------------- the shapes
const V = { add: (a, b, k = 1) => a.map((v, i) => v + b[i] * k), len: a => Math.hypot(...a) }, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const cone = (bone, a, b, ra, rb, k = 0.02, flat = [1, 1, 1]) => { const d = V.add(b, a, -1), L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1; return { bone, k, f: p => { const q = V.add(p, a, -1), t = clamp((q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / L, 0, 1); return Math.hypot((q[0] - d[0] * t) * flat[0], (q[1] - d[1] * t) * flat[1], (q[2] - d[2] * t) * flat[2]) - ra - (rb - ra) * t; } }; };
const turn = (p, yaw, roll) => { const c = Math.cos(yaw), s = Math.sin(yaw), x = p[0] * c - p[2] * s, z = p[0] * s + p[2] * c, C = Math.cos(roll), N = Math.sin(roll); return [x * C + p[1] * N, -x * N + p[1] * C, z]; };
const egg = (bone, c, r, k = 0.02, yaw = 0, roll = 0) => ({ bone, k, f: p => { const q = turn(V.add(p, c, -1), yaw, roll), a = Math.hypot(q[0] / r[0], q[1] / r[1], q[2] / r[2]), g = Math.hypot(q[0] / r[0] ** 2, q[1] / r[1] ** 2, q[2] / r[2] ** 2); return g < 1e-6 ? -Math.min(...r) : a * (a - 1) / g; } });
// the eyes: big, slanted, wrapped around the side of the head
const EYE = k => ({ c: [k * 0.063, 1.258, 0.088], r: [0.053, 0.0335, 0.031], yaw: k * 0.62, roll: k * 0.5 });
const body = [], dig = [];
body.push(egg(5, [0, 1.335, -0.012], [0.123, 0.128, 0.142], 0.05), egg(5, [0, 1.275, 0.012], [0.099, 0.1, 0.108], 0.05), cone(5, [0, 1.235, 0.04], [0, 1.168, 0.068], 0.058, 0.021, 0.04), cone(5, [0, 1.13, -0.012], [0, 1.2, -0.015], 0.03, 0.055, 0.035));
body.push(cone(5, [0, 1.25, 0.113], [0, 1.212, 0.112], 0.006, 0.0085, 0.016), cone(5, [-0.012, 1.1835, 0.0935], [0.012, 1.1835, 0.0935], 0.0042, 0.0042, 0.012));      // what's left of a nose, and a lip
body.push(cone(4, [0, 1.055, -0.02], [0, 1.15, -0.012], 0.027, 0.0245, 0.03));
body.push(egg(3, [0, 0.965, -0.016], [0.083, 0.088, 0.054], 0.03), egg(2, [0, 0.88, -0.012], [0.066, 0.07, 0.048], 0.04), egg(1, [0, 0.79, -0.002], [0.059, 0.068, 0.052], 0.04), egg(0, [0, 0.69, -0.012], [0.071, 0.05, 0.05], 0.04));
for (let i = 0; i < 9; i++) { const y = 0.7 + i * 0.042; body.push(egg(y > 0.92 ? 3 : y > 0.83 ? 2 : y > 0.74 ? 1 : 0, [0, y, -0.058 - (y > 0.86 ? 0.008 : 0) + (y < 0.82 ? 0.005 : 0)], [0.0075, 0.011, 0.009], 0.012)); }      // the backbone
for (const k of [1, -1]) {
  const s = k > 0 ? 6 : 11, l = k > 0 ? 16 : 20, X = (x, y, z) => [k * x, y, z];
  for (let i = 0; i < 5; i++) { const y = 1.0 - i * 0.03, w = 0.081 - Math.abs(i - 1) * 0.0035 - (i > 3 ? 0.008 : 0); body.push(cone(i > 3 ? 2 : 3, X(0.016, y - 0.016, 0.0415 - i * 0.0015), X(w, y + 0.002, -0.004), 0.0055, 0.0055, 0.008), cone(i > 3 ? 2 : 3, X(w, y + 0.002, -0.004), X(0.03, y + 0.014, -0.06), 0.005, 0.0045, 0.009)); }
  body.push(cone(s, X(0.012, 1.022, 0.024), X(0.1, 1.03, -0.008), 0.008, 0.009, 0.014), cone(s, X(0.05, 1.0, -0.03), X(0.11, 1.014, -0.02), 0.03, 0.028, 0.03), cone(s, X(0.035, 0.93, -0.066), X(0.075, 0.995, -0.052), 0.008, 0.012, 0.02));      // collarbone, shoulder, shoulder blade
  body.push(cone(s + 1, X(0.108, 1.012, -0.02), X(0.21, 1.011, -0.022), 0.0265, 0.0215, 0.02), cone(s + 1, X(0.21, 1.011, -0.022), X(0.36, 1.012, -0.024), 0.0215, 0.0155, 0.015), egg(s + 2, X(0.366, 1.012, -0.028), [0.021, 0.018, 0.0185], 0.012), cone(s + 2, X(0.366, 1.012, -0.024), X(0.44, 1.012, -0.023), 0.0165, 0.019, 0.015), cone(s + 2, X(0.44, 1.012, -0.023), X(0.605, 1.012, -0.02), 0.019, 0.0115, 0.015));
  body.push(egg(s + 3, X(0.648, 1.012, -0.019), [0.045, 0.0125, 0.0255], 0.012));
  for (const [z, L, dz] of [[0.004, 0.1, 0.018], [-0.02, 0.118, -0.002], [-0.042, 0.096, -0.02]]) { const a = X(0.683, 1.012, z), m = X(0.683 + L * 0.5, 1.013, z + dz * 0.55), e = X(0.683 + L, 1.006, z + dz); body.push(cone(s + 4, a, m, 0.0088, 0.0072, 0.007), cone(s + 4, m, e, 0.0072, 0.0066, 0.004), egg(s + 4, e, [0.0105, 0.0085, 0.0098], 0.004)); }      // three long fingers with pads on the ends
  body.push(cone(s + 3, X(0.632, 1.009, 0.002), X(0.668, 1.0, 0.042), 0.0098, 0.008, 0.01), cone(s + 3, X(0.668, 1.0, 0.042), X(0.71, 0.999, 0.054), 0.008, 0.0082, 0.004));
  body.push(cone(l, X(0.05, 0.665, -0.004), X(0.056, 0.53, 0.004), 0.041, 0.034, 0.03), cone(l, X(0.056, 0.53, 0.004), X(0.056, 0.38, 0.004), 0.034, 0.0215, 0.02), egg(l + 1, X(0.056, 0.367, 0.012), [0.0225, 0.028, 0.0225], 0.014), cone(l + 1, X(0.056, 0.355, -0.002), X(0.056, 0.265, -0.012), 0.0215, 0.025, 0.02), cone(l + 1, X(0.056, 0.265, -0.012), X(0.056, 0.07, -0.018), 0.025, 0.0135, 0.02));
  body.push(egg(l + 2, X(0.056, 0.024, -0.03), [0.0185, 0.022, 0.024], 0.016), cone(l + 2, X(0.056, 0.05, -0.016), X(0.057, 0.019, 0.045), 0.0165, 0.0165, 0.018, [0.85, 1, 1]));
  for (const [x, L] of [[0.04, 0.052], [0.058, 0.06], [0.075, 0.048]]) body.push(cone(l + 3, X(0.057 + (x - 0.057) * 0.5, 0.017, 0.05), X(x, 0.0115, 0.055 + L), 0.0125, 0.0105, 0.008));
  const e = EYE(k); body.push({ ...egg(5, V.add(e.c, [k * 0.002, 0.011, -0.003]), [0.061, 0.0385, 0.03], 0.018, e.yaw, e.roll) });      // the brow, all the way around
  dig.push({ ...egg(5, V.add(e.c, [k * 0.004, 0, 0.012]), [0.0535, 0.034, 0.034], 0.009, e.yaw, e.roll) }, egg(5, X(0.052, 1.19, 0.095), [0.022, 0.03, 0.02], 0.03), egg(5, X(0.0052, 1.2075, 0.1235), [0.0026, 0.0042, 0.008], 0.004), egg(5, X(0.142, 1.315, 0.035), [0.03, 0.05, 0.05], 0.04));      // sockets, cheeks, nostrils, temples
}
dig.push(cone(5, [-0.019, 1.186, 0.0985], [0, 1.1845, 0.104], 0.0014, 0.002, 0.004), cone(5, [0, 1.1845, 0.104], [0.019, 1.186, 0.0985], 0.002, 0.0014, 0.004));      // mouth. it never says anything
const skin = p => { let r = 9; for (const s of body) { const d = s.f(p), h = Math.max(0, s.k - Math.abs(r - d)) / s.k; r = Math.min(r, d) - h * h * s.k * 0.25; } for (const s of dig) { const d = -s.f(p), h = Math.max(0, s.k - Math.abs(r - d)) / s.k; r = Math.max(r, d) + h * h * s.k * 0.25; } return r; };
const near = l => p => { let r = 9; for (const s of l) r = Math.min(r, s.f(p)); return r; }, box = (p, lo, hi) => Math.max(...p.map((v, i) => Math.max(lo[i] - v, v - hi[i])));
// what the tourist's got on. all of it a size too big
const trunk = p => { const y = clamp((p[1] - 0.6) / 0.42, 0, 1), rx = 0.088 - 0.012 * Math.sin(y * 3.1) + 0.012 * y, rz = 0.063 + 0.004 * y, q = Math.hypot(p[0] / rx, (p[2] + 0.012) / rz); return Math.max((q - 1) * rz, p[1] - 1.012 - 0.03 * (1 - Math.min(1, Math.abs(p[0]) / 0.1)), -99); }, sleeve = near(body.filter(s => s.bone === 7 || s.bone === 12)), legs = near(body.filter(s => s.bone === 0 || s.bone === 16 || s.bone === 20)), bend = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * 0.25; };
const wave = p => (Math.sin(p[0] * 95 + p[1] * 9 + Math.sin(p[1] * 17) * 1.4) * 0.6 + Math.sin(p[2] * 80 - p[1] * 12) * 0.4) * 0.0042 * clamp((1.02 - p[1]) / 0.25, 0.15, 1);
const shirt = p => { const low = clamp((0.95 - p[1]) / 0.32, 0, 1), hem = 0.622 + 0.008 * Math.sin(p[0] * 40 + p[2] * 25), t = Math.max(bend(trunk(p) - 0.017 - low * 0.02 - wave(p), sleeve(p) - 0.024 - Math.max(0, Math.abs(p[0]) - 0.12) * 0.1, 0.03), hem - p[1], Math.abs(p[0]) - 0.235, p[1] - 1.075 + p[2] * 0.25); return Math.max(t, -cone(3, [0, 1.03, -0.012], [0, 1.2, 0.008], 0.036, 0.075).f(p)); };
const shorts = p => Math.max(legs(p) - 0.015 - clamp((0.6 - p[1]) / 0.2, 0, 1) * 0.013 - wave(p) * 0.8, 0.405 - p[1], p[1] - 0.72);
// a cap that was made for a much smaller head
const capAt = p => { const a = -0.17, y = p[1] - 1.402, z = p[2] + 0.02; return [p[0], y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]; };
const cap = p => { const q = capAt(p), dome = Math.max(egg(5, [0, 0, 0], [0.117, 0.1, 0.137]).f([q[0], Math.max(0, q[1]), q[2]]), -0.014 - q[1]), r = Math.hypot(q[0] / 0.092, (q[2] - 0.112) / 0.108), brim = Math.max((r - 1) * 0.09, Math.abs(q[1] - 0.006 + q[0] * q[0] * 1.9 + Math.max(0, q[2] - 0.1) * 0.12) - 0.0042, 0.075 - q[2]); return Math.min(dome, brim, egg(5, [0, 0.1, 0], [0.009, 0.006, 0.009]).f(q)); };

// ---------------------------------------------------------------- the skin around it
// one point in every little cube the surface runs through (surface nets), then the simplifier takes out what nobody would miss
function net(F, lo, hi, h) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / h) + 1), [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz).fill(1), at = (i, j, k) => i + nx * (j + ny * k), B = 5, P = [], T = [], id = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { const c = F([lo[0] + (i + 2) * h, lo[1] + (j + 2) * h, lo[2] + (k + 2) * h]), far = Math.abs(c) > h * 9; for (let z = k; z < Math.min(nz, k + B); z++) for (let y = j; y < Math.min(ny, j + B); y++) for (let x = i; x < Math.min(nx, i + B); x++) D[at(x, y, z)] = far ? c : F([lo[0] + x * h, lo[1] + y * h, lo[2] + z * h]); }
  for (let k = 0; k + 1 < nz; k++) for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) {
    let c = 0, x = 0, y = 0, z = 0; for (let e = 0; e < 12; e++) { const ax = e >> 2, u = e & 1, v = e >> 1 & 1, a = ax === 0 ? [0, u, v] : ax === 1 ? [u, 0, v] : [u, v, 0], b = [...a]; b[ax] = 1; const p = D[at(i + a[0], j + a[1], k + a[2])], q = D[at(i + b[0], j + b[1], k + b[2])]; if (p < 0 === q < 0) continue; const t = p / (p - q); x += a[0] + (b[0] - a[0]) * t; y += a[1] + (b[1] - a[1]) * t; z += a[2] + (b[2] - a[2]) * t; c++; }
    if (c) { id[at(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / c) * h, lo[1] + (j + y / c) * h, lo[2] + (k + z / c) * h); }
  }
  const quad = (a, b, c, d, f) => f ? T.push(a, c, b, a, d, c) : T.push(a, b, c, a, c, d);
  for (let k = 1; k + 1 < nz; k++) for (let j = 1; j + 1 < ny; j++) for (let i = 1; i + 1 < nx; i++) { const p = D[at(i, j, k)] < 0; if (p !== D[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !p); if (p !== D[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !p); if (p !== D[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !p); }
  return { P: new Float32Array(P), T: new Uint32Array(T) };
}
const grad = (F, p, e = 0.0015) => { const g = [0, 1, 2].map(i => { const a = [...p], b = [...p]; a[i] += e; b[i] -= e; return F(a) - F(b); }), l = V.len(g) || 1; return g.map(v => v / l); };
// how boxed in a spot is. dark in the sockets, under the chin, between the ribs
const shade = (F, p, n) => { let o = 0; for (const [d, w] of [[0.006, 0.9], [0.014, 0.7], [0.03, 0.55], [0.06, 0.35]]) o += w * clamp((d - F(V.add(p, n, d))) / d, 0, 1); return clamp(1 - o * 0.62, 0, 1); };
function bones(p, only) {
  const l = new Map(), d = (only ? body.filter(s => only.includes(s.bone)) : body).map(s => [s.bone, s.f(p)]), least = Math.min(...d.map(q => q[1])); for (const [b, v] of d) { const w = Math.exp(-(v - least) / 0.011); if (w > 0.04) l.set(b, Math.max(l.get(b) || 0, w)); }
  // knees, elbows and so on bend over a few centimeters instead of all at once
  const s = [...l].sort((a, b) => b[1] - a[1]).slice(0, 4), t = s.reduce((a, b) => a + b[1], 0), I = [0, 0, 0, 0], W = [0, 0, 0, 0]; let left = 255; s.forEach(([b, w], i) => { I[i] = b; W[i] = Math.min(left, Math.round(w / t * 255)); left -= W[i]; }); W[0] += left; return [I, W];
}
// v in the picture says what it's made of: 0.05 an eye, 0.3 cloth, 0.8 skin. u is how much light gets in there
function part(F, lo, hi, h, tris, o) { const m = net(F, lo, hi, h), P = [], out = { pos: [], nor: [], uv: [], grp: [], bone: [], wt: [], idx: [] }, G = new Float32Array(m.P.length), [ix] = (() => { for (let i = 0; i < m.P.length; i += 3) G.set(grad(F, [m.P[i], m.P[i + 1], m.P[i + 2]]), i); return S.simplifyWithAttributes(m.T, m.P, 3, G, 3, [0.5, 0.5, 0.5].map(w => w * (o.keep || 0.6)), null, tris * 3, 1, []); })(), to = new Map(); for (const i of ix) { if (!to.has(i)) { to.set(i, to.size); const p = [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]], n = grad(F, p), [I, W] = o.bone !== undefined ? [[o.bone, 0, 0, 0], [255, 0, 0, 0]] : bones(p, o.only); out.pos.push(p); out.nor.push(n); out.uv.push([o.dark ?? shade(o.ao || F, p, n), o.v]); out.grp.push(o.grp || 0); out.bone.push(I); out.wt.push(W); } out.idx.push(to.get(i)); } console.log(o.n, "from", m.T.length / 3, "to", out.idx.length / 3); return out; }
function eyes(nu, nv) { const o = { pos: [], nor: [], uv: [], grp: [], bone: [], wt: [], idx: [] }; for (const k of [1, -1]) { const e = EYE(k), s = o.pos.length, back = ([x, y, z]) => { const C = Math.cos(e.roll), N = Math.sin(e.roll), a = x * C - y * N, b = x * N + y * C, c = Math.cos(e.yaw), n = Math.sin(e.yaw); return [a * c + z * n, b, -a * n + z * c]; };
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = i / nu * Math.PI * 2, t = j / nv * 1.75, d = [Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a), Math.cos(t)], pinch = 1 - 0.35 * Math.max(0, d[0] * -k) ** 3, n = back(d.map((v, i) => v / e.r[i])), l = V.len(n); o.pos.push(V.add(e.c, back([d[0] * e.r[0], d[1] * e.r[1] * pinch, d[2] * e.r[2]]))); o.nor.push(n.map(v => v / l)); o.uv.push([0.5, 0.05]); o.grp.push(0); o.bone.push([5, 0, 0, 0]); o.wt.push([255, 0, 0, 0]); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = s + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (j) o.idx.push(a, c, b); o.idx.push(b, c, d); } } return o; }
function pack(parts) {
  const all = { pos: [], nor: [], uv: [], grp: [], bone: [], wt: [], idx: [] }; for (const p of parts) { const s = all.pos.length; for (const i of p.idx) all.idx.push(i + s); for (const k in all) if (k !== "idx") for (const v of p[k]) all[k].push(v); }
  const n = all.pos.length, pos = new Int16Array(n * 4), nor = new Int8Array(n * 4), uv = new Uint16Array(n * 2), bone = new Uint8Array(n * 4), wt = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let e = 0; e < 3; e++) { pos[i * 4 + e] = Math.round(all.pos[i][e] * 12000); nor[i * 4 + e] = Math.round(all.nor[i][e] * 127); } pos[i * 4 + 3] = all.grp[i]; uv[i * 2] = all.uv[i][0] * 65535; uv[i * 2 + 1] = all.uv[i][1] * 65535; bone.set(all.bone[i], i * 4); wt.set(all.wt[i], i * 4); }
  return { n, t: all.idx.length / 3, pos: b64(pos), nor: b64(nor), uv: b64(uv), bone: b64(bone), wt: b64(wt), idx: b64(new Uint16Array(all.idx)) };
}
const LO = [-0.84, -0.01, -0.18], HI = [0.84, 1.48, 0.18], TRUNK = [0, 1, 2, 3, 6, 7, 11, 12], HIPS = [0, 16, 17, 20, 21];
const bare = [[0.0046, 7600], [0.009, 1700]].map(([h, t], i) => part(skin, LO, HI, h, t, { n: "body " + i, v: 0.8 })), look = [eyes(18, 9), eyes(9, 4)];
const wear = [[0.007, 1500, 700, 800], [0.01, 380, 200, 240]].map(([h, a, b, c], i) => [part(shirt, [-0.26, 0.6, -0.14], [0.26, 1.1, 0.14], h, a, { n: "shirt " + i, v: 0.3, grp: 1, only: TRUNK }), part(shorts, [-0.15, 0.39, -0.12], [0.15, 0.74, 0.12], h, b, { n: "shorts " + i, v: 0.4, grp: 2, only: HIPS }), part(cap, [-0.13, 1.36, -0.16], [0.13, 1.53, 0.22], i ? 0.006 : 0.0035, c, { n: "cap " + i, v: 0.4, grp: 4, bone: 5, ao: p => Math.min(cap(p), skin(p)) })]);
const A = J.flatMap(() => [0, 0, 0, 1]), r4 = v => Math.round(v * 1e4) / 1e4, base = { J: J.flat().map(r4), A, skin: "grey" };
fs.writeFileSync(`${OUT}/grey.json`, JSON.stringify({ name: "grey", many: 14, ...base, lod: [0, 1].map(i => pack([bare[i], look[i]])) }));
fs.writeFileSync(`${OUT}/tourist.json`, JSON.stringify({ name: "tourist", many: 6, ...base, lod: [0, 1].map(i => pack([bare[i], look[i], ...wear[i]])) }));
for (const n of ["grey", "tourist"]) console.log(n, (fs.statSync(`${OUT}/${n}.json`).size / 1024).toFixed(0) + " kb");
