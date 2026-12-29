// what both sides share: the pack, the camera, the sun, and what our own code throws out when it's the one deciding.
export const L = { dir: [0.52, 0.74, 0.43], sun: [1, 0.94, 0.84], sunK: 3.4, sky: [0.60, 0.72, 0.92], ground: [0.40, 0.37, 0.33], hemiK: 1.15, fog: [0.62, 0.72, 0.84], near: 140, far: 1500, exposure: 0.62, half: [47.5, 14], back: 220, aw: 3072, ah: 2048, box: [[0, 0, 2048], [2048, 0, 1024]], mirror: [512, 176] };
const norm = v => { const l = Math.hypot(...v); return v.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const SD = norm(L.dir), SX = norm(cross([0, 1, 0], SD)), SY = cross(SD, SX);
export const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
// webgl's depth goes -1 to 1, webgpu's 0 to 1. this turns the second into the first
const TO_GL = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 2, 0, 0, 0, -1, 1]);
const lens = (fov, asp, n, f) => { const t = 1 / Math.tan(fov * Math.PI / 360); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, f / (n - f), -1, 0, 0, n * f / (n - f), 0]); };
const eyeAt = (p, X, Y, Z) => new Float32Array([X[0], Y[0], Z[0], 0, X[1], Y[1], Z[1], 0, X[2], Y[2], Z[2], 0, -dot(X, p), -dot(Y, p), -dot(Z, p), 1]);
const planes = m => { const o = new Float32Array(24), row = r => [m[r], m[r + 4], m[r + 8], m[r + 12]], [x, y, z, w] = [0, 1, 2, 3].map(row); [[w, x, 1], [w, x, -1], [w, y, 1], [w, y, -1], [z, z, 0], [w, z, -1]].forEach(([a, b, k], i) => { const p = a.map((v, e) => v + b[e] * k), l = Math.hypot(p[0], p[1], p[2]); for (let e = 0; e < 4; e++) o[i * 4 + e] = p[e] / l; }); return o; };
const FAR = 38;
export const get = async f => { const r = await fetch(f); if (!r.ok) throw new Error(`couldn't get ${f}, ${r.status}`); return r; };
const unzip = async f => { const b = await (await get(f)).arrayBuffer(), h = new Uint8Array(b, 0, 2); return h[0] === 31 && h[1] === 139 ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : b; };
const pic = async (f, s) => createImageBitmap(await (await get(f)).blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none", resizeWidth: s, resizeHeight: s, resizeQuality: "high" });
const flat = async (s, c) => createImageBitmap(new ImageData(new Uint8ClampedArray(s * s * 4).map((_, i) => c[i & 3]), s, s), { premultiplyAlpha: "none", colorSpaceConversion: "none" });

export async function load() {
  const [J, bin, folk] = await Promise.all([get("pack.json").then(r => r.json()), unzip("pack.bin"), unzip("../pack/folk.bin")]), O = J.off, u8 = k => new Uint8Array(bin, ...O[k]), W = WORLD(J, bin, folk);
  // pictures: two stacks, big and small, each with its bumps. every material just says which layer
  const sets = [1024, 512].map(s => ({ size: s, color: [], bump: [] })), nm = J.mats.length, mats = new Float32Array((nm + 2) * 8), jobs = []; for (const s of sets) { jobs.push(flat(s.size, [255, 255, 255, 255]).then(p => { s.color[0] = p; }), flat(s.size, [128, 128, 255, 255]).then(p => { s.bump[0] = p; })); s.nc = s.nb = 1; s.seen = {}; }
  const want = (s, k, n, i, f) => s.seen[k + i] ??= (jobs.push(pic(f, s.size).then(((l, at) => p => { l[at] = p; })(s[k], s[n]))), s[n]++);
  J.mats.forEach((m, i) => { const s = sets[J.groups[i] === 0 || J.groups[i] === 3 ? 0 : 1]; mats.set([m.map >= 0 ? want(s, "color", "nc", m.map, `../pack/t${m.map}.webp`) : 0, m.nor >= 0 ? want(s, "bump", "nb", m.nor, `../pack/t${m.nor}.webp`) : 0, m.nor >= 0 ? m.ns : 0, m.rough, m.metal, m.at || 0, m.wrap || 0, 0], i * 8); });
  mats.set([0, 0, 0, 0.6, 0, 0, 0, 0], nm * 8); mats.set([want(sets[0], "color", "nc", "leaf", "../pack/leaves.webp"), 0, 0, 0.9, 0, 0.4, 0, 0], nm * 8 + 8); const faces = J.folk.kinds.map(k => want(sets[0], "color", "nc", "p" + k.name, `../pack/people-${k.name}.webp`)); await Promise.all(jobs);
  return { J, W, sets, mats, faces, pos: u8("pos"), att: u8("att"), idx: new Uint32Array(bin, O.idx[0], O.idx[1] / 4), fpos: u8("fpos"), fatt: u8("fatt"), fidx: u8("fidx"), bunch: u8("bunch").slice(), piece: u8("piece").slice(), drop() { for (const s of sets) for (const l of [s.color, s.bump]) { for (const p of l) p.close(); l.length = 0; } this.pos = this.att = this.idx = this.fpos = this.fatt = this.fidx = null; }, nb: J.count.bunches, np: J.count.pieces };
}

// one crowd. think-tidy does the driving, walking and posing, the same in all of them, so it isn't what's being tested
export function crowd(D, nCars, nPeople) {
  const th = THINK_TIDY(D.W, nCars, nPeople), kinds = [...D.J.kinds.map(k => ({ ...k, folk: 0 })), ...D.J.people.map((k, i) => ({ ...k, folk: 1, cast: 1, near: 0, leaf: 0, face: D.faces[i] }))]; let n = 0;
  kinds.forEach((k, i) => { const q = th.piles[i]; k.q = q; k.at = n; k.max = q.max; k.moves = i >= D.J.piles.length; k.reach = q.reach; k.close = q.close; n += q.max; });
  const src = new Float32Array(n * 16); let moving = n; for (const k of kinds) if (k.moves) { moving = Math.min(moving, k.at); }
  // 64 bytes each: where it is as three rows, then its color. people put their row of bones and their face there
  const copy = k => { const { m, c, n } = k.q; for (let i = 0; i < n; i++) { const o = (k.at + i) * 16, a = i * 16; for (let r = 0; r < 3; r++) for (let e = 0; e < 4; e++) src[o + r * 4 + e] = m[a + e * 4 + r]; if (k.folk) { src[o + 12] = c[i * 3]; src[o + 13] = k.face; } else { src[o + 12] = c[i * 3]; src[o + 13] = c[i * 3 + 1]; src[o + 14] = c[i * 3 + 2]; } } };
  th.place(); for (const k of kinds) copy(k); return { th, kinds, src, n, moving, people: nPeople, step(dt) { th.step(dt / 2); th.step(dt / 2); th.pose(dt); th.place(); for (const k of kinds) if (k.moves) copy(k); } };
}

// the four places the scene gets looked at from: you, the wide shadow, the sharp one by you, and the mirror
export function views(c, w, h, mirror) {
  const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), X = [cy, 0, -sy], Z = [sy * cp, -sp, cy * cp], Y = cross(Z, X), one = (vp, o) => ({ vp, gl: mul(TO_GL, vp), planes: planes(vp), ...o }), px = h / (2 * Math.tan(58 * Math.PI / 360)), out = [one(mul(lens(58, w / h, 0.3, 4000), eyeAt(c.p, X, Y, Z)), { eye: c.p, px })];
  L.half.forEach((R, i) => { const t = R * 2 / L.box[i][2], f = [26, 9][i], at = [c.p[0] - sy * f, 0, c.p[2] - cy * f], a = Math.round(dot(at, SX) / t) * t, b = Math.round(dot(at, SY) / t) * t, d = dot(at, SD) + L.back, p = [0, 1, 2].map(e => SX[e] * a + SY[e] * b + SD[e] * d), n = 20, fa = 420, o = new Float32Array([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, 1 / (n - fa), 0, 0, 0, n / (n - fa), 1]); out.push(one(mul(o, eyeAt(p, SX, SY, SD)), { eye: c.p, px, sun: 1 })); });
  if (mirror) { const x = X.map(v => -v), z = [-sy, 0, -cy]; out.push(one(mul(lens(40, L.mirror[0] / L.mirror[1], 0.5, 1500), eyeAt(c.p, x, [0, 1, 0], z)), { eye: c.p, px: L.mirror[1] / (2 * Math.tan(20 * Math.PI / 180)) })); } return out;
}
export function frameData(v, heavy, squash) { const o = new Float32Array(64); o.set(v[1].vp, 0); o.set(v[2].vp, 16); o.set([...v[0].eye, L.near], 32); o.set([...SD, L.far], 36); o.set([...L.sun.map(q => q * L.sunK), L.aw], 40); o.set([...L.sky.map(q => q * L.hemiK), L.ah], 44); o.set([...L.ground.map(q => q * L.hemiK), heavy], 48); o.set([...L.fog, squash], 52); return o; }

// ---------------------------------------------------------------- our side deciding. pieces is how the game does it now, bunches is the same thing finer, plus skipping whatever faces away
const inside = (f, x, y, z, r) => { for (let i = 0; i < 24; i += 4) if (f[i] * x + f[i + 1] * y + f[i + 2] * z + f[i + 3] < -r) return false; return true; };
export function culler(D) {
  const pf = new Float32Array(D.piece.buffer, D.piece.byteOffset, D.np * 8), pu = new Uint32Array(D.piece.buffer, D.piece.byteOffset, D.np * 8), bf = new Float32Array(D.bunch.buffer, D.bunch.byteOffset, D.nb * 12), bu = new Uint32Array(D.bunch.buffer, D.bunch.byteOffset, D.nb * 12);
  const starts = new Int32Array(D.np + 1); for (let i = 0; i < D.nb; i++) starts[(bu[i * 12 + 11] >> 2) + 1]++; for (let i = 0; i < D.np; i++) starts[i + 1] += starts[i];
  const ids = [...Array(D.np).keys()], gone = new Float32Array(D.np), ends = [0, 1, 2, 3].map(g => { let n = 0; while (n < D.np && pu[n * 8 + 6] <= g) n++; return n; });
  const mk = () => ({ n: 0, first: new Int32Array(D.nb), count: new Int32Array(D.nb), from: new Int32Array(5) });
  return { lists: [mk(), mk(), mk(), mk()], out: null, runs: [[], [], [], []],
    still(v, vi, fine) {      // fills lists[vi] with what to draw, group by group. whole pieces first, so most bunches never get looked at
      const o = this.lists[vi], P = v.planes, [ex, ey, ez] = v.eye, sun = v.sun, A = o.first, B = o.count; let n = 0, g = 0; o.from[0] = 0;
      // near stuff first, like three.js does, so what's hidden gets skipped before it's painted. see-through stuff keeps its order
      if (!sun) { for (let i = 0; i < ends[2]; i++) gone[i] = (pf[i * 8] - ex) ** 2 + (pf[i * 8 + 1] - ey) ** 2 + (pf[i * 8 + 2] - ez) ** 2; for (let g = 0; g < 3; g++) { const a = g ? ends[g - 1] : 0; ids.splice(a, ends[g] - a, ...ids.slice(a, ends[g]).sort((x, y) => gone[x] - gone[y])); } }
      for (let j = 0; j < D.np; j++) { const i = sun ? j : ids[j], k = i * 8;
        const G = pu[k + 6]; while (g < G) o.from[++g] = n; if (sun && !pu[k + 7]) continue; const X = pf[k], Y = pf[k + 1], Z = pf[k + 2], R = pf[k + 3]; let all = true, out = false;
        for (let e = 0; e < 24; e += 4) { const d = P[e] * X + P[e + 1] * Y + P[e + 2] * Z + P[e + 3]; if (d < -R) { out = true; break; } if (d < R) all = false; } if (out) continue;
        if (!fine) { A[n] = pu[k + 4]; B[n++] = pu[k + 5]; continue; }
        for (let b = starts[i], e = starts[i + 1], q = b * 12; b < e; b++, q += 12) {
          const x = bf[q], y = bf[q + 1], z = bf[q + 2], r = bf[q + 3], w = bf[q + 7]; if (w < 2) { if (sun) { if (-(SD[0] * bf[q + 4] + SD[1] * bf[q + 5] + SD[2] * bf[q + 6]) >= w) continue; } else { const dx = x - ex, dy = y - ey, dz = z - ez; if (dx * bf[q + 4] + dy * bf[q + 5] + dz * bf[q + 6] >= w * Math.sqrt(dx * dx + dy * dy + dz * dz) + r) continue; } }
          if (!all && !inside(P, x, y, z, r)) continue; const f = bu[q + 8], c = bu[q + 9]; if (n > o.from[g] && A[n - 1] + B[n - 1] === f) B[n - 1] += c; else { A[n] = f; B[n++] = c; }
        }
      } while (g < 4) o.from[++g] = n; o.n = n; return o;
    },
    piles(C, vs) {      // every prop, tree, car and person, for every view, one after the other in one list
      const need = C.n * vs.length * 16; if (!this.out || this.out.length < need) this.out = new Float32Array(need); const out = this.out, S = C.src; let at = 0; const tmp = this.tmp ||= [new Int32Array(8192), new Int32Array(8192), new Int32Array(8192)], cnt = [0, 0, 0], away = this.away ||= new Float32Array(8192);
      vs.forEach((v, vi) => { const R = this.runs[vi]; R.length = 0; const [ex, ey, ez] = v.eye, P = v.planes;
        for (let ki = 0; ki < C.kinds.length; ki++) { const k = C.kinds[ki], n = k.q.n, ls = k.lod.length; if (!n || v.sun && !k.cast) continue; cnt[0] = cnt[1] = cnt[2] = 0;
          for (let i = 0; i < n; i++) { const o = (k.at + i) * 16, x = S[o + 3], y = S[o + 7], z = S[o + 11], big = Math.sqrt(Math.max(S[o] * S[o] + S[o + 4] * S[o + 4] + S[o + 8] * S[o + 8], S[o + 1] * S[o + 1] + S[o + 5] * S[o + 5] + S[o + 9] * S[o + 9], S[o + 2] * S[o + 2] + S[o + 6] * S[o + 6] + S[o + 10] * S[o + 10])), r = k.reach * big, dx = x - ex, dy = y - ey, dz = z - ez, far = Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (k.close > 0 && far > FAR || k.close < 0 && far <= FAR || !inside(P, x, y, z, r)) continue; let l = 0; if (k.folk) l = far > 9 ? 1 : 0; else if (ls > 1) { const miss = big * v.px / Math.max(0.5, far - r); if (ls > 2 && 0.06 * miss < 0.5) l = 2; else if (0.02 * miss < 0.5) l = 1; } away[i] = far; tmp[l][cnt[l]++] = o; }
          for (let l = 0; l < ls; l++) if (cnt[l]) { if (!v.sun) tmp[l].subarray(0, cnt[l]).sort((a, b) => away[a / 16 - k.at] - away[b / 16 - k.at]); R.push(ki, l, at, cnt[l]); for (let i = 0; i < cnt[l]; i++) { const o = tmp[l][i], d = at++ * 16; for (let e = 0; e < 16; e++) out[d + e] = S[o + e]; } } } }); return at;
    } };
}

// this rebooted an old ipad twice, so nothing made by apple with a touch screen gets to run it
export const apple = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
