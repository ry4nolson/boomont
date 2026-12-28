// thins the faces out three ways (up close, across the street, far off) and packs them into web/faces.json. node faces.mjs <scratch dir> <meshopt_simplifier.module.js> <web dir>
// the corners get picked once, off of the average face, so every face uses the same list and only the places are different
import fs from "fs";
const [tmp, mo, web] = process.argv.slice(2), { MeshoptSimplifier: S } = await import(mo); await S.ready;
const d = JSON.parse(fs.readFileSync(`${tmp}/faces.json`)), names = Object.keys(d.faces), n = d.head.length, b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString("base64"), mid = new Float32Array(n * 3);
for (const k of names) d.faces[k].forEach((v, i) => { mid[i] += v / names.length; });
const at = new Float32Array(n * 5), N = new Float32Array(n * 3), X = [...d.idx, ...d.eidx];
for (let t = 0; t < X.length; t += 3) { const [a, b, c] = X.slice(t, t + 3).map(i => i * 3), u = [0, 1, 2].map(e => mid[b + e] - mid[a + e]), v = [0, 1, 2].map(e => mid[c + e] - mid[a + e]), q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const i of [a, b, c]) for (let e = 0; e < 3; e++) N[i + e] += q[e]; }
for (let i = 0; i < n; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; at.set([N[i * 3] / l, N[i * 3 + 1] / l, N[i * 3 + 2] / l, d.uv[i * 2] * 4, d.uv[i * 2 + 1] * 4], i * 5); }
const thin = (x, want) => { const I = new Uint32Array(x); if (x.length <= want * 3) return I; let r = S.simplifyWithAttributes(I, mid, 3, at, 5, [0.25, 0.25, 0.25, 0.6, 0.6], null, want * 3, 0.5, [])[0]; if (r.length > want * 4.2) { const q = S.simplify(I, mid, 3, want * 3, 0.8, [])[0]; if (q.length < r.length) r = q; } return r; };
const lod = [[5200, 200], [1500, 90], [430, 40]].map(([a, b]) => [...thin(d.idx, a), ...thin(d.eidx, b)]), map = new Map(); for (const l of lod) for (const i of l) if (!map.has(i)) map.set(i, map.size); const keep = [...map.keys()];
const o = { n: keep.length, flat: d.flat.map(v => Math.round(v * 65535)), uv: b64(Uint16Array.from(keep.flatMap(i => [d.uv[i * 2], d.uv[i * 2 + 1]]), v => Math.round(Math.min(1, Math.max(0, v)) * 65535))), head: b64(Uint8Array.from(keep, i => Math.round(d.head[i] * 255))), neck: b64(Uint8Array.from(keep, i => Math.round(d.neck[i] * 255))), eye: b64(Uint8Array.from(keep, i => +(i >= d.eye))), lod: lod.map(l => b64(Uint16Array.from(l, i => map.get(i)))), at: {} };
for (const k of names) o.at[k] = b64(Int16Array.from(keep.flatMap(i => d.faces[k].slice(i * 3, i * 3 + 3)), v => Math.round(v * 100000)));
fs.writeFileSync(`${web}/faces.json`, JSON.stringify(o)); console.log(names.length, "faces", keep.length, "corners", lod.map(l => l.length / 3).join(" / "), "triangles", (fs.statSync(`${web}/faces.json`).size / 1000).toFixed(0), "kb");
