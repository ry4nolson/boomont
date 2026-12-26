// maloo's and moon's bones. their models come with none, so this is where they get them, and what skin goes with which.
// pack.mjs uses it on a new model. to change the bones on the ones already in the game: node tools/crew/pets.mjs
import fs from "fs"; import { fileURLToPath } from "url";
// joints in the model's own size: nose at +z, y up. 0 body, 1 chest, 2 neck, 3 head, 4 to 6 tail, then three per leg: front left, front right, back left, back right.
// a leg's list is shoulder or hip, elbow or knee, wrist or ankle, toe. the top one goes way up inside the body, that's where it is on a real one. put it where the leg
// comes out of the belly and it moves like a table leg. thick is how much of the body goes along with the leg, top and bottom, front legs then back. split is where the left leg stops and the right one starts. all is how low you have to be to be nothing but leg
export const PETS = {
  maloo: { body: [[0, 0.12, -0.5], [0, 0.1, -0.02]], chest: [[0, 0.1, 0.02], [0, 0.12, 0.3]], neck: [0, 0.22, 0.36], head: [0, 0.4, 0.58], nose: [0, 0.32, 0.92], ear: [0, 0.58, 0.64], tail: [[0, 0.2, -0.7], [0, 0.03, -0.81], [0, -0.17, -0.88], [0, -0.38, -0.95]], front: [[0.12, 0.16, 0.31], [0.14, -0.18, 0.26], [0.15, -0.52, 0.32], [0.15, -0.64, 0.42]], back: [[0.1, 0.17, -0.55], [0.13, -0.13, -0.46], [0.13, -0.4, -0.74], [0.13, -0.64, -0.68]], thick: [[0.21, 0.12], [0.26, 0.24]], split: [0, 0], all: -0.2, fat: 0.2 },
  moon: { body: [[0, 0.02, -0.25], [0, 0.02, 0.05]], chest: [[0, 0.02, 0.1], [0, 0.04, 0.45]], neck: [0, 0.14, 0.58], head: [0, 0.27, 0.7], nose: [0, 0.25, 0.88], ear: [0, 0.42, 0.76], tail: [[0, 0.12, -0.34], [0, -0.08, -0.53], [0, -0.28, -0.72], [0, -0.42, -0.9]], front: [[0.1, 0.08, 0.48], [0.1, -0.2, 0.44], [0.1, -0.44, 0.55], [0.1, -0.52, 0.62]], back: [[0.1, 0.08, -0.19], [0.1, -0.21, -0.07], [0.1, -0.4, -0.2], [0.1, -0.52, -0.1]], thick: [[0.17, 0.12], [0.17, 0.12]], split: [0.016, 0.01], all: -0.4, fat: 0.2 },
};
const PAR = [-1, 0, 1, 2, 0, 4, 5, 1, 7, 8, 1, 10, 11, 0, 13, 14, 0, 16, 17], sub = (a, b) => a.map((v, i) => v - b[i]), ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// n is who, all is where every point of the model is, in a row
export function pet(n, all) {
  const P = structuredClone(PETS[n]); let lo = 1e9, hi = -1e9; for (let i = 1; i < all.length; i += 3) { lo = Math.min(lo, all[i]); hi = Math.max(hi, all[i]); }
  // the tail swings off to one side on moon, so its joints follow the hair
  for (const t of P.tail) { let s = 0, c = 0; for (let i = 0; i < all.length; i += 3) if (Math.abs(all[i + 2] - t[2]) < 0.06 && Math.abs(all[i + 1] - t[1]) < 0.14) { s += all[i]; c++; } if (c > 5) t[0] = s / c; }
  const leg = (l, k) => l.map(p => [p[0] * k, p[1], p[2]]), legs = [leg(P.front, 1), leg(P.front, -1), leg(P.back, 1), leg(P.back, -1)];
  // nobody stands with their feet lined up, so each leg goes to where its own paw is
  legs.forEach((l, f) => { let a = 9, b = -9; for (let i = 0; i < all.length; i += 3) if (all[i + 1] < lo + 0.03 && all[i] * (f % 2 ? -1 : 1) > 0 && Math.abs(all[i + 2] - l[3][2]) < 0.2) { a = Math.min(a, all[i + 2]); b = Math.max(b, all[i + 2]); } const by = (a + b) / 2 - l[3][2]; l[1][2] += by * 0.5; l[2][2] += by; l[3][2] += by; });
  const J = [P.body[0], P.chest[0], P.neck, P.head, ...P.tail.slice(0, 3), ...legs.flatMap(l => l.slice(0, 3))], SEG = [[...P.body, P.fat], [...P.chest, P.fat], [P.neck, P.head, 0.13], [P.head, P.nose, 0.1], [P.tail[0], P.tail[1], 0.03], [P.tail[1], P.tail[2], 0.03], [P.tail[2], P.tail[3], 0.03]];
  const far = (p, a, b) => { const e = sub(b, a), t = Math.min(1, Math.max(0, e.reduce((s, v, i) => s + v * (p[i] - a[i]), 0) / e.reduce((s, v) => s + v * v, 0))); return Math.hypot(...p.map((v, i) => v - a[i] - e[i] * t)); }, side = p => [0, p[1], p[2]];
  function weigh(m, i, p) {
    const w = new Float64Array(24); SEG.forEach(([a, b, r], s) => { const ear = s === 3 ? far(p, P.head, P.ear) : 9; w[s] = (ear < 0.16 ? 4 : 1) / Math.max(0.015, Math.min(far(p, a, b), ear) - r) ** 4; });
    // the back bends all along, not in one spot
    { const s = w[0] + w[1], k = ease(-0.3, 0.32, p[2] - P.chest[0][2]); w[0] = s * (1 - k); w[1] = s * k; } const sum = w.reduce((s, v) => s + v, 0); for (let b = 0; b < 7; b++) w[b] /= sum;
    // how much this spot goes with a leg: all of it down low, less and less going up the thigh or the shoulder, none along the middle of the back
    const share = legs.map((l, f) => {
      const x = (p[0] - P.split[f >> 1]) * (f % 2 ? -1 : 1), d = Math.min(...[0, 1, 2].map(k => far(side(p), side(l[k]), side(l[k + 1])))), low = ease(l[0][1], l[1][1], p[1]), T = P.thick[f >> 1], r = T[0] + (T[1] - T[0]) * low, tail = w[4] + w[5] + w[6] > 0.5 && d > 0.09 && Math.abs(p[0]) < 0.09, k = tail ? 0 : p[1] < P.all ? (x > 0 && d < 0.25 ? 1 : 0) : ease(f > 1 ? -0.012 - 0.06 * ease(P.all, P.all + 0.1, p[1]) : -0.012, 0.01 + 0.08 * ease(P.all, P.all + 0.2, p[1]), x) * (1 - w[2] - w[3]) * (1 - ease(r * 0.7, r * 1.6, d)) * (1 - ease(l[1][1] + 0.08, l[0][1] + 0.12, p[1])); return k;
    }), S = share.reduce((s, v) => s + v, 0), K = Math.min(1, S); if (!S) return w; for (let b = 0; b < 7; b++) w[b] *= 1 - K;
    // skin above a knee goes with the thigh even if the shin's closer, or the butt sags when the knee bends. right in the middle behind, the skin goes halfway between the two back legs
    legs.forEach((l, f) => { const q = [0, 1, 2].map(k => 1 / Math.max(0.02, far(side(p), side(l[k]), side(l[k + 1])) - 0.04) ** 3 * (k ? 1 - ease(l[k][1] - 0.06, l[k][1] + 0.1, p[1]) + 0.001 : 1)), s = q[0] + q[1] + q[2]; q.forEach((v, e) => { w[7 + f * 3 + e] = share[f] / S * K * v / s; }); });
    return w;
  }
  return { J: [...J, ...Array(24 - J.length).fill([0, 0, 0])], A: Array(24).fill([0, 0, 0, 1]), weigh, pet: { low: +lo.toFixed(4), high: +hi.toFixed(4), par: PAR } };
}
// puts the bones in a packed model. the weights get blurred along the skin from the knees up, so nothing pinches or sags where a leg turns into the body
export function skin(n, d) {
  const nums = (s, T) => { const b = Buffer.from(s, "base64"); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }, at = l => { const a = nums(l.pos, Int16Array), o = []; for (let i = 0; i < l.n; i++) o.push([a[i * 4] / 12000, a[i * 4 + 1] / 12000, a[i * 4 + 2] / 12000]); return o; };
  const best = d.lod[0], P = at(best), R = pet(n, P.flat()), spot = new Map(), id = P.map(p => { const k = p.map(v => Math.round(v * 2000)).join(); if (!spot.has(k)) spot.set(k, spot.size); return spot.get(k); }), pts = [], near = [];
  P.forEach((p, i) => { if (!pts[id[i]]) { pts[id[i]] = p; near[id[i]] = new Set(); } }); const idx = nums(best.idx, Uint16Array); for (let i = 0; i < idx.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const u = id[idx[i + a]], v = id[idx[i + b]]; if (u !== v) { near[u].add(v); near[v].add(u); } }
  let W = pts.map((p, i) => R.weigh(null, i, p)); const knee = p => R.J[p[2] > R.J[1][2] ? 8 : 14][1];
  for (let t = 0; t < 16; t++) W = W.map((w, i) => { const go = 0.6 * ease(knee(pts[i]) - 0.04, knee(pts[i]) + 0.1, pts[i][1]); if (!go || !near[i].size) return w; const o = w.map(v => v * (1 - go)); for (const j of near[i]) for (let b = 0; b < 19; b++) o[b] += W[j][b] * go / near[i].size; return o; });
  for (const l of d.lod) {
    const bn = Buffer.alloc(l.n * 4), wt = Buffer.alloc(l.n * 4);
    at(l).forEach((p, i) => { let j = l === best ? id[i] : 0; if (l !== best) { let m = 9; pts.forEach((q, e) => { const g = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2; if (g < m) { m = g; j = e; } }); }
      const w = W[j], top = [...w.keys()].sort((x, y) => w[y] - w[x]).slice(0, 4), sum = top.reduce((s, b) => s + w[b], 0), v = top.map(b => Math.round(w[b] / sum * 255)); v[0] += 255 - v.reduce((s, x) => s + x, 0); for (let k = 0; k < 4; k++) { bn[i * 4 + k] = top[k]; wt[i * 4 + k] = v[k]; } });
    l.bone = bn.toString("base64"); l.wt = wt.toString("base64");
  }
  d.J = R.J.flat().map(x => +x.toFixed(4)); return d;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const n of Object.keys(PETS)) { const file = new URL(`../../web/crew/${n}.json`, import.meta.url); fs.writeFileSync(file, JSON.stringify(skin(n, JSON.parse(fs.readFileSync(file))))); console.log(n, "has new bones"); }
