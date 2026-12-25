// puts the pulled models on the game's own bones and thins them out. node pack.mjs <pull.js out dir> <meshopt_simplifier.module.js> <web/crew> name name ...
// people go on the same 24 bones as everybody else, so they walk with the same moves. the pets come with no bones at all, so they get some here.
import fs from "fs";
const [src, mo, out, ...names] = process.argv.slice(2), { MeshoptSimplifier: S } = await import(mo); await S.ready;
const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString("base64"), sub = (a, b) => a.map((v, i) => v - b[i]), lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const BONES = ["hips", "spine1", "spine2", "spine3", "neck", "head", "shoulderL", "upperL", "foreL", "handL", "fingersL", "shoulderR", "upperR", "foreR", "handR", "fingersR", "thighL", "shinL", "footL", "toeL", "thighR", "shinR", "footR", "toeR"], PAR = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 9, 3, 11, 12, 13, 14, 0, 16, 17, 18, 0, 20, 21, 22];
// where the moves expect everybody's joints (bake.py's RP)
const REST = [[0, 0.9167, -0.0501], [0, 1.0505, -0.0156], [0, 1.1736, -0.0004], [0, 1.3148, -0.0049], [0, 1.4876, -0.0105], [0, 1.5687, 0.0051], [0.0188, 1.4579, 0.0714], [0.1919, 1.4408, -0.0654], [0.4663, 1.4408, -0.0701], [0.7389, 1.4408, -0.0654], [0.8605, 1.4412, -0.0602], [-0.0188, 1.4579, 0.0714], [-0.1919, 1.4408, -0.0654], [-0.4663, 1.4408, -0.0701], [-0.7389, 1.4408, -0.0654], [-0.8605, 1.4412, -0.0602], [0.089, 0.9321, 0.0014], [0.089, 0.5318, -0.0014], [0.089, 0.1037, -0.0358], [0.089, 0.0152, 0.1132], [-0.089, 0.9321, 0.0014], [-0.089, 0.5318, -0.0014], [-0.089, 0.1037, -0.0358], [-0.089, 0.0152, 0.1132]];
const LIMB = side => ({ [side + "Shoulder"]: "shoulder", [side + "Arm"]: "upper", [side + "ForeArm"]: "fore", [side + "Elbow"]: "fore", [side + "Hand"]: "hand", [side + "Wrist"]: "hand", [side + "UpLeg"]: "thigh", [side + "Thigh"]: "thigh", [side + "Leg"]: "shin", [side + "Shin"]: "shin", [side + "Foot"]: "foot", [side + "ToeBase"]: "toe" });
const MAP = { Hips: "hips", LowerSpine: "spine1", Spine: "spine2", Chest: "spine3", neck: "neck", Head: "head", head_end: "head", headfront: "head" }; for (const s of ["Left", "Right"]) for (const [k, v] of Object.entries(LIMB(s))) MAP[k] = v + s[0];
// meshy's newer rigs name everything mixamorig and count the back from the bottom. they come with fingers too, those all go on one bone and the thumb stays with the hand
const MIX = { mixamorigHips: "hips", mixamorigSpine: "spine1", mixamorigSpine1: "spine2", mixamorigSpine2: "spine3", mixamorigNeck: "neck", mixamorigHead: "head" }; for (const s of ["Left", "Right"]) { for (const [k, v] of Object.entries(LIMB(s))) MIX["mixamorig" + k] = v + s[0]; for (const i of [1, 2, 3]) { MIX[`mixamorig${s}HandThumb${i}`] = "hand" + s[0]; for (const f of ["Middle", "Index", "Ring", "Pinky"]) MIX[`mixamorig${s}Hand${f}${i}`] = "fingers" + s[0]; } }
// palms is for somebody modeled with their hands facing ahead instead of in, how far to turn them, in radians
// anything odd about one of them goes in odd.json next to the pulled files: { name: { map: { their bone: ours }, headYaw, palms, near, far, face } }. near and far are how many triangles, face is how much more a face counts when it's getting thinned out, uv is the same for sliding around on the picture (too low and specks of the next piece show up at the seams)
const ODD = fs.existsSync(`${src}/odd.json`) ? JSON.parse(fs.readFileSync(`${src}/odd.json`)) : {};
// the hand clip from the aiming move, so a gun points straight ahead
const AIM = (() => { const c = JSON.parse(fs.readFileSync(`${out}/../people.json`)).clips.aim, b = Buffer.from(c.q, "base64"); return [0, 1, 2, 3].map(k => b.readInt16LE((14 * 4 + k) * 2) / 32767); })();
const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qr = (q, v) => { const [x, y, z, w] = q, t = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])]; return [v[0] + w * t[0] + y * t[2] - z * t[1], v[1] + w * t[1] + z * t[0] - x * t[2], v[2] + w * t[2] + x * t[1] - y * t[0]]; };
const between = (a, b) => { const A = Math.hypot(...a), B = Math.hypot(...b); a = a.map(v => v / A); b = b.map(v => v / B); const q = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0], 1 + a[0] * b[0] + a[1] * b[1] + a[2] * b[2]], l = Math.hypot(...q); return q.map(v => v / l); };

// the same two boxes bake.py puts in everybody's hand. they stay hidden until there's a reason
function gun(J, A) {
  const q = qm(AIM, A[14]), inv = [-q[0], -q[1], -q[2], q[3]], o = J[14].map((v, i) => v + (J[15][i] - v) * 0.75), pos = [], nor = [], idx = [];
  for (const [x0, x1, y0, y1, z0, z1] of [[-0.014, 0.014, 0.02, 0.055, -0.03, 0.17], [-0.013, 0.013, -0.075, 0.02, -0.03, 0.015]]) for (const [ax, sg] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const lo = [x0, y0, z0], hi = [x1, y1, z1], b = pos.length / 3, N = [0, 0, 0]; N[ax] = sg; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const p = [0, 0, 0]; p[ax] = sg > 0 ? hi[ax] : lo[ax]; p[(ax + 1) % 3] = u ? hi[(ax + 1) % 3] : lo[(ax + 1) % 3]; p[(ax + 2) % 3] = v ? hi[(ax + 2) % 3] : lo[(ax + 2) % 3]; pos.push(...qr(inv, p).map((c, i) => c + o[i])); nor.push(...qr(inv, N)); } idx.push(...(sg > 0 ? [b, b + 1, b + 2, b, b + 2, b + 3] : [b, b + 2, b + 1, b, b + 3, b + 2])); }
  return { gun: 1, pos, nor, idx };
}

function person(n, d) {
  const odd = ODD[n] || {}, map = Object.assign({}, MAP, MIX, d.bones.Spine02 && { Spine02: "spine1", Spine01: "spine2", Spine: "spine3" }, odd.map), J = [], id = b => BONES.indexOf(b); for (const k in d.bones) if (map[k] && !/Hand(Thumb|Index|Ring|Pinky|Middle[23])/.test(k)) J[id(map[k])] = d.bones[k];
  if (!J[1]) J[1] = lerp(J[0], J[3], 0.35); if (!J[2]) J[2] = lerp(J[0], J[3], 0.68); if (!J[4]) J[4] = lerp(J[3], J[5], 0.6);
  for (const [s, k] of [[6, 1], [11, -1]]) { if (!J[s]) J[s] = lerp(J[3], J[s + 1], 0.25); J[s + 4] ||= J[s + 3].map((v, i) => v + (v - J[s + 2][i]) * 0.4); } for (const s of [16, 20]) if (!J[s + 3]) J[s + 3] = [J[s + 2][0], 0.02, J[s + 2][2] + 0.13];
  const A = BONES.map(() => [0, 0, 0, 1]); for (const s of [6, 11]) for (const b of [s + 1, s + 2, s + 3]) { const p = b > s + 1 ? A[b - 1] : [0, 0, 0, 1]; A[b] = qm(between(qr(p, sub(J[b + 1], J[b])), sub(REST[b + 1], REST[b])), p); } if (odd.palms) for (const s of [6, 11]) for (const [b, k] of [[s + 2, 0.5], [s + 3, 1]]) A[b] = qm([Math.sin(odd.palms * k / 2), 0, 0, Math.cos(odd.palms * k / 2)], A[b]); A[10] = A[9]; A[15] = A[14];
  for (const s of [16, 20]) for (const b of [s, s + 1]) { const p = b > s ? A[b - 1] : [0, 0, 0, 1]; A[b] = qm(between(qr(p, sub(J[b + 1], J[b])), sub(REST[b + 1], REST[b])), p); }
  if (odd.headYaw) { A[5] = [0, Math.sin(odd.headYaw / 2), 0, Math.cos(odd.headYaw / 2)]; A[4] = [0, Math.sin(odd.headYaw / 4), 0, Math.cos(odd.headYaw / 4)]; }
  const spine = [0, 1, 2, 3], up = y => { let i = 0; while (i < 3 && J[i + 1][1] < y) i++; if (i === 3 || y < J[0][1]) return [[i, 1]]; const t = (y - J[i][1]) / (J[i + 1][1] - J[i][1]); return [[spine[i], 1 - t], [spine[i + 1], t]]; };
  // capes, coats and robes had bones of their own for swinging. here they hang off whatever part of the back is at that height. a beard goes with the chin up top and the chest down low
  // a ponytail (ponytail.py) needs a bone and there's no spare, so it takes the left fingers' and they go with the hand
  const pull = (name, p) => { if (name === "Tail") return [[10, 1]]; const m = d.tail && map[name] === "fingersL" ? "handL" : map[name]; if (m) return [[id(m), 1]]; if (name.startsWith("Beard")) { const t = Math.min(1, Math.max(0, (J[5][1] - 0.02 - p[1]) / 0.35)); return [[5, 1 - t * 0.75], [3, t * 0.75]]; } if (name.startsWith("Locks")) { const t = Math.min(1, Math.max(0, (J[5][1] - p[1]) / 0.3)); return [[5, 1 - t], [3, t]]; } if (/Bell/.test(name)) return [[/Left/.test(name) ? 8 : 13, 1]];
    if (/Skirt|KneeFold/.test(name)) { const t = Math.min(1, Math.max(0, p[0] / 0.2 + 0.5)), k = 0.5 * Math.min(1, Math.max(0, (J[0][1] - p[1]) / 0.25)); return k ? [[0, 1 - k], [16, k * t], [20, k * (1 - t)]] : up(p[1]); } return up(p[1]); };
  return { J, A, weigh: (m, i, p) => { const w = new Float64Array(24); for (let k = 0; k < 4; k++) if (m.wt[i * 4 + k]) for (const [b, v] of pull(m.names[m.bone[i * 4 + k]], p)) w[b] += v * m.wt[i * 4 + k]; return w; }, gun: gun(J, A), near: odd.near || 9000, far: odd.far || 2200 };
}

// the pets. joints in the model's own size: nose at +z, y up. 0 body, 1 chest, 2 neck, 3 head, 4 to 6 tail, then three per leg: front left, front right, back left, back right
const PETPAR = [-1, 0, 1, 2, 0, 4, 5, 1, 7, 8, 1, 10, 11, 0, 13, 14, 0, 16, 17];
const PETS = {
  maloo: { body: [[0, 0.12, -0.5], [0, 0.1, -0.02]], chest: [[0, 0.1, 0.02], [0, 0.12, 0.3]], neck: [0, 0.22, 0.36], head: [0, 0.4, 0.58], nose: [0, 0.32, 0.92], ear: [0, 0.58, 0.64], tail: [[0, 0.2, -0.7], [0, 0.03, -0.81], [0, -0.17, -0.88], [0, -0.38, -0.95]], front: [[0.13, -0.02, 0.34], [0.15, -0.22, 0.31], [0.15, -0.52, 0.32], [0.15, -0.64, 0.42]], back: [[0.12, 0.05, -0.56], [0.13, -0.18, -0.55], [0.13, -0.4, -0.76], [0.13, -0.64, -0.68]], fat: 0.2, legTop: -0.08 },
  moon: { body: [[0, 0.02, -0.25], [0, 0.02, 0.05]], chest: [[0, 0.02, 0.1], [0, 0.04, 0.45]], neck: [0, 0.14, 0.58], head: [0, 0.27, 0.7], nose: [0, 0.25, 0.88], ear: [0, 0.42, 0.76], tail: [[0, 0.12, -0.34], [0, -0.08, -0.53], [0, -0.28, -0.72], [0, -0.42, -0.9]], front: [[0.1, -0.08, 0.5], [0.1, -0.27, 0.53], [0.1, -0.44, 0.55], [0.1, -0.52, 0.62]], back: [[0.1, -0.05, -0.18], [0.1, -0.24, -0.12], [0.1, -0.4, -0.2], [0.1, -0.52, -0.1]], fat: 0.2, legTop: -0.2 },
};
function pet(n, d) {
  const P = PETS[n]; let lo = 1e9, hi = -1e9; const all = d.meshes[0].pos; for (let i = 1; i < all.length; i += 3) { lo = Math.min(lo, all[i]); hi = Math.max(hi, all[i]); }
  // the tail swings off to one side on moon, so its joints follow the hair
  for (const t of P.tail) { let s = 0, c = 0; for (let i = 0; i < all.length; i += 3) if (Math.abs(all[i + 2] - t[2]) < 0.06 && Math.abs(all[i + 1] - t[1]) < 0.14) { s += all[i]; c++; } if (c > 5) t[0] = s / c; }
  const leg = (l, k) => l.map(p => [p[0] * k, p[1], p[2]]), legs = [leg(P.front, 1), leg(P.front, -1), leg(P.back, 1), leg(P.back, -1)], J = [P.body[0], P.chest[0], P.neck, P.head, ...P.tail.slice(0, 3)], SEG = [[...P.body, P.fat], [...P.chest, P.fat], [P.neck, P.head, 0.13], [P.head, P.nose, 0.1], [P.tail[0], P.tail[1], 0.03], [P.tail[1], P.tail[2], 0.03], [P.tail[2], P.tail[3], 0.03]]; for (const l of legs) for (let i = 0; i < 3; i++) { J.push(l[i]); SEG.push([l[i], l[i + 1], 0.05]); }
  const far = (p, a, b) => { const e = sub(b, a), t = Math.min(1, Math.max(0, e.reduce((s, v, i) => s + v * (p[i] - a[i]), 0) / e.reduce((s, v) => s + v * v, 0))); return Math.hypot(...p.map((v, i) => v - a[i] - e[i] * t)); };
  const weigh = (m, i, p) => { const w = new Float64Array(24); SEG.forEach(([a, b, r], s) => { let k = 1; if (s >= 7) { const f = Math.floor((s - 7) / 3); if ((f % 2 ? -p[0] : p[0]) < -0.01) return; k = Math.min(1, Math.max(0, (P.legTop + 0.12 - p[1]) / 0.2)); } else if (s < 4) k = Math.min(1, Math.max(0, (p[1] - P.legTop + 0.2) / 0.2)); if (s === 3 && far(p, P.head, P.ear) < 0.16) k = 4; const q = Math.max(0.015, Math.min(far(p, a, b), s === 3 ? far(p, P.head, P.ear) : 9) - r); w[s] = k / q ** 4; }); if (!w.some(v => v)) w[0] = 1; return w; };
  return { J: [...J, ...Array(24 - J.length).fill([0, 0, 0])], A: BONES.map(() => [0, 0, 0, 1]), weigh, near: 1e5, far: 3000, pet: { low: +lo.toFixed(4), high: +hi.toFixed(4), par: PETPAR } };
}

for (const n of names) {
  const d = JSON.parse(fs.readFileSync(`${src}/${n}.json`)), odd = ODD[n] || {}, R = PETS[n] ? pet(n, d) : person(n, d), lod = [], total = d.meshes.reduce((s, m) => s + m.idx.length / 3, 0);
  // one vertex per place where nothing differs, or the thinning can't close seams
  for (const want of [R.near, R.far]) {
    const V = [], I = []; let nv = 0;
    for (const m of d.meshes) {
      const pos = new Float32Array(m.pos), cnt = pos.length / 3; let idx = new Uint32Array(m.idx); const at = new Float32Array(cnt * 5); const head = odd.face && m.names ? m.names.findIndex(b => /Head$/.test(b)) : -1; for (let i = 0; i < cnt; i++) { let f = 1; if (head >= 0) for (let k = 0; k < 4; k++) if (m.bone[i * 4 + k] === head) f += m.wt[i * 4 + k] * (odd.face - 1); at.set([m.nor[i * 3] * f, m.nor[i * 3 + 1] * f, m.nor[i * 3 + 2] * f, m.uv[i * 2] * 4 * f * (odd.uv || 1), m.uv[i * 2 + 1] * 4 * f * (odd.uv || 1)], i * 5); }
      const share = d.meshes.length > 1 ? (idx.length / 3 / total) ** 0.6 / d.meshes.reduce((s, q) => s + (q.idx.length / 3 / total) ** 0.6, 0) : 1, goal = Math.floor(want * share) * 3;
      if (idx.length > goal) { const thin = o => S.simplifyWithAttributes(idx, pos, 3, at, 5, [0.25, 0.25, 0.25, 0.5, 0.5], null, goal, 0.3, o)[0]; let r = odd.loose ? thin(["Permissive"]) : thin([]); if (r.length > goal * 1.3) r = S.simplify(idx, pos, 3, goal, 0.6, [])[0]; if (r.length > goal * 1.6) r = thin(["Permissive"]); idx = r; }
      const seen = new Map(); for (const i of idx) { if (!seen.has(i)) { seen.set(i, nv++); V.push([m, i]); } I.push(seen.get(i)); }
    }
    if (R.gun) { const m = Object.assign({ uv: Array(R.gun.pos.length / 3).fill(d.dark).flat() }, R.gun), b = nv; for (let i = 0; i < m.pos.length / 3; i++) { V.push([m, i]); nv++; } for (const i of m.idx) I.push(b + i); }
    const a = new Int16Array(nv * 4), nr = new Int8Array(nv * 4), uv = new Uint16Array(nv * 2), bn = new Uint8Array(nv * 4), wt = new Uint8Array(nv * 4);
    V.forEach(([m, i], v) => {
      const p = m.pos.slice(i * 3, i * 3 + 3), w = m.gun ? Array.from({ length: 24 }, (_, b) => b === 14 ? 1 : 0) : R.weigh(m, i, p), top = [...w.keys()].sort((x, y) => w[y] - w[x]).slice(0, 4), sum = top.reduce((s, b) => s + w[b], 0); let s = 0;
      for (let k = 0; k < 3; k++) { a[v * 4 + k] = Math.round(p[k] * 12000); nr[v * 4 + k] = Math.round(m.nor[i * 3 + k] * 127); } a[v * 4 + 3] = m.gun ? 5 : 0; for (let k = 0; k < 2; k++) uv[v * 2 + k] = Math.round(m.uv[i * 2 + k] * 65535); for (let k = 0; k < 4; k++) { bn[v * 4 + k] = top[k]; s += wt[v * 4 + k] = Math.round(w[top[k]] / sum * 255); } wt[v * 4] += 255 - s;
    });
    lod.push({ n: nv, t: I.length / 3, pos: b64(a), nor: b64(nr), uv: b64(uv), bone: b64(bn), wt: b64(wt), idx: b64(new Uint16Array(I)) });
  }
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(`${out}/${n}.json`, JSON.stringify({ name: n, tail: d.tail, dye: d.dye, J: R.J.flat().map(x => +x.toFixed(4)), A: R.A.flat().map(x => +x.toFixed(5)), pet: R.pet, lod })); fs.copyFileSync(`${src}/${n}.webp`, `${out}/${n}.webp`);
  console.log(n, lod.map(l => l.t + " tris " + l.n + " verts").join(", "), Math.round((fs.statSync(`${out}/${n}.json`).size + fs.statSync(`${out}/${n}.webp`).size) / 1024) + " KB");
}
