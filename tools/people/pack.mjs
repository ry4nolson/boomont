// thins the meshes out and packs everybody into people.json. node pack.mjs <scratch dir> <meshopt_simplifier.module.js> <out.json> name name ...
import fs from "fs";
const [tmp, mo, out, ...names] = process.argv.slice(2), { MeshoptSimplifier: S } = await import(mo); await S.ready;
const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString("base64"), P = [];
for (const n of names) {
  const c = JSON.parse(fs.readFileSync(`${tmp}/${n}.json`)), lod = [];
  for (const L of [1, 0.3]) {
    const V = [], I = []; let nv = 0;
    for (const m of c.meshes) {
      const pos = new Float32Array(m.pos), cnt = pos.length / 3; let idx = new Uint32Array(m.idx);
      if (m.tris) { const at = new Float32Array(cnt * 5); for (let i = 0; i < cnt; i++) at.set([m.nor[i * 3], m.nor[i * 3 + 1], m.nor[i * 3 + 2], m.uv[i * 2] * 4, m.uv[i * 2 + 1] * 4], i * 5);
        const want = Math.floor(m.tris * L) * 3; if (idx.length > want) { let r = S.simplifyWithAttributes(idx, pos, 3, at, 5, [0.25, 0.25, 0.25, 0.6, 0.6], null, want, 0.2, L < 1 ? ["Permissive"].slice(1) : [])[0]; if (r.length > want * 1.35) { const r2 = S.simplify(idx, pos, 3, want, 0.5, [])[0]; if (r2.length < r.length) r = r2; } idx = r; } }
      const map = new Map(); for (const i of idx) { if (!map.has(i)) { map.set(i, nv++); V.push([m, i]); } I.push(map.get(i)); }
    }
    const a = new Int16Array(nv * 4), nr = new Int8Array(nv * 4), uv = new Uint16Array(nv * 2), bn = new Uint8Array(nv * 4), wt = new Uint8Array(nv * 4);
    V.forEach(([m, i], v) => { for (let k = 0; k < 3; k++) { a[v * 4 + k] = Math.round(m.pos[i * 3 + k] * 12000); nr[v * 4 + k] = Math.round(m.nor[i * 3 + k] * 127); } a[v * 4 + 3] = m.grp[i]; uv[v * 2] = Math.round(m.uv[i * 2] * 65535); uv[v * 2 + 1] = Math.round(m.uv[i * 2 + 1] * 65535); let s = 0; for (let k = 0; k < 4; k++) { bn[v * 4 + k] = m.bone[i * 4 + k]; s += wt[v * 4 + k] = Math.round(m.wt[i * 4 + k] * 255); } wt[v * 4] += 255 - s; });
    lod.push({ n: nv, t: I.length / 3, pos: b64(a), nor: b64(nr), uv: b64(uv), bone: b64(bn), wt: b64(wt), idx: b64(new Uint16Array(I)) });
  }
  P.push({ name: n, many: c.many || undefined, sex: c.sex, J: c.J.map(x => +x.toFixed(4)), A: c.A.map(x => +x.toFixed(5)), lod }); console.log(n, lod.map(l => l.t + " tris " + l.n + " verts").join(", "));
}
const mv = JSON.parse(fs.readFileSync(`${tmp}/moves.json`)), clips = {}; for (const k in mv.clips) { const c = mv.clips[k]; clips[k] = { dur: c.dur, n: c.n, q: b64(Int16Array.from(c.q, x => Math.round(x * 32767))), h: b64(Float32Array.from(c.h)) }; }
fs.writeFileSync(out, JSON.stringify({ par: mv.par, hips: mv.hips, clips, people: P })); console.log((fs.statSync(out).size / 1e6).toFixed(2), "MB");
