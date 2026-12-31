// cars come apart. every car is cut into nine pieces: bumpers, hood, trunk, front doors, three of the wheels. `gone` on a car is which ones are missing.
// a piece on the ground isn't a new model. it's the same car drawn again with everything but that piece folded away, so it always matches.
"use strict";
const WRECK = (() => {
  // the order matters, it's the number each corner of the mesh carries (`zone`). 0 is the rest of the car, which never comes off
  const Z = { front: 1, rear: 2, hood: 3, trunk: 4, left: 5, right: 6, wheelA: 7, wheelB: 8, wheelC: 9 }, N = 9, bit = z => 1 << (z - 1), WHEELS = [7, 8, 9];
  const NOHOOD = new Set(["van", "stepvan", "yourex", "bus", "truck", "ratrod", "sxs", "cart", "dirtbike", "quad", "possum", "badidea", "earlybird", "creek", "digger", "minidigger", "scooter", "minibike", "ambulance", "firetruck", "hauler"]), NOTRUNK = new Set(["ambulance", "hauler", "firetruck", "digger", "minidigger", "scooter", "minibike", "dirtbike", "quad", "possum", "badidea", "pickup", "lifted", "jacked", "f409", "van", "stepvan", "yourex", "truck", "bus", "swat", "slab", "suv", "compact", "tantrum", "getter", "whale", "heeler"]);
  const MID = {}, HALF = {}, MOST = 48, loose = [];                       // where each piece's middle is and how big it is, by kind of car

  // ---------------------------------------------------------------- cutting a car up
  // works off the shape, so a new car in carkinds.js gets this for free. the glass says where the hood stops and the doors start.
  // every piece is a plain box, and triangles that cross an edge of it get sliced there. that's what keeps the hole's edges straight.
  // BOX goes to the shader: ends and width of the car, then the hood and trunk openings, then how high each one's lid is front and back
  const BOX = {};
  function cut(geo, type) {
    const names = Object.keys(geo.attributes), size = names.map(n => geo.attributes[n].itemSize), V = names.map(n => Array.from(geo.attributes[n].array)), p = V[names.indexOf("position")], part = V[names.indexOf("part")], whl = V[names.indexOf("whl")], n0 = p.length / 3, W = VEH[type].wid, L = VEH[type].len;
    let z0 = 1e9, z1 = -1e9, g0 = 1e9, g1 = -1e9, y0 = 1e9; for (let i = 0; i < n0; i++) { const z = p[i * 3 + 2]; if (whl[i * 4 + 1] > 0.01) continue; if (z < z0) z0 = z; if (z > z1) z1 = z; if (Math.round(part[i]) === PART.glass && Math.abs(p[i * 3]) < 0.35 && Math.abs(z) < L * 0.45) { if (z < g0) g0 = z; if (z > g1) g1 = z; y0 = Math.min(y0, p[i * 3 + 1]); } }
    if (g0 > g1) { g0 = -L * 0.2; g1 = L * 0.25; y0 = 0.95; }
    // [piece, x from, to, y from, to, z from, to]
    const hw = W * 0.36, low = y0 * 0.64, lid = y0 * 0.74, far = 9, R = [[Z.front, -far, far, 0.12, low, -far, z0 + 0.34], [Z.rear, -far, far, 0.12, low, z1 - 0.34, far]];
    if (!NOHOOD.has(type) && g0 - z0 > 0.6) R.push([Z.hood, -hw, hw, lid, y0 + 0.25, z0 + 0.2, g0 - 0.05]); if (!NOTRUNK.has(type) && z1 - g1 > 0.4) R.push([Z.trunk, -hw, hw, lid, y0 + 0.25, g1 + 0.06, z1 - 0.13]);
    for (const e of [-1, 1]) R.push([e < 0 ? Z.left : Z.right, e < 0 ? -far : W * 0.36, e < 0 ? -W * 0.36 : far, 0.3, y0 - 0.02, g0 + 0.14, g0 + 1.2]);
    const own = geo.userData.own || [], cuts = geo.userData.cuts; if (cuts) R.splice(0, 9, ...cuts);      // ratrod.js knows its own seams
    // only paint gets sliced, trim goes with whichever side most of it's on. slicing everything cost 2,000 triangles a car
    const ix = geo.index.array, fine = ix.length > 27000, skin = new Set([PART.paint, PART.white, PART.yellow, PART.black, 13]); let T = []; for (let t = 0; t < ix.length; t += 3) T.push([ix[t], ix[t + 1], ix[t + 2]]);
    const mids = new Map(), split = (a, b, e, at) => { const key = Math.min(a, b) + "," + Math.max(a, b) + "," + e + "," + at; let j = mids.get(key); if (j !== undefined) return j; const k = (at - p[a * 3 + e]) / (p[b * 3 + e] - p[a * 3 + e]); j = p.length / 3; V.forEach((A, q) => { const s = size[q], hard = names[q] === "part" || names[q] === "whl"; for (let i = 0; i < s; i++) A.push(hard ? A[a * s + i] : A[a * s + i] + (A[b * s + i] - A[a * s + i]) * k); }); mids.set(key, j); return j; };
    const span = (t, e) => { const a = p[t[0] * 3 + e], b = p[t[1] * 3 + e], c = p[t[2] * 3 + e]; return [Math.min(a, b, c), Math.max(a, b, c)]; };
    for (const r of R) for (const e of [0, 1, 2]) for (const at of [r[1 + e * 2], r[2 + e * 2]]) {
      if (Math.abs(at) === far) continue; const out = [], lids = r[0] === Z.hood || r[0] === Z.trunk, slack = fine ? lids ? 0.005 : 0.025 : lids ? 0.03 : 0.07;
      for (const t of T) {
        const s = span(t, e); let no = own[t[0]] || whl[t[0] * 4 + 1] > 0.01 || !skin.has(Math.round(part[t[0]])) || s[0] > at - slack || s[1] < at + slack; for (let q = 0; q < 3 && !no; q++) if (q !== e) { const u = span(t, q); no = u[1] < r[1 + q * 2] + 0.002 || u[0] > r[2 + q * 2] - 0.002; }
        if (no) { out.push(t); continue; }
        const up = t.map(i => p[i * 3 + e] > at), one = up.filter(Boolean).length === 1, k = up.indexOf(one), A = t[k], B = t[(k + 1) % 3], C = t[(k + 2) % 3], ab = split(A, B, e, at), ac = split(A, C, e, at); out.push([A, ab, ac], [ab, B, C], [ab, C, ac]);
      }
      T = out;
    }
    const n = p.length / 3, zone = new Array(n).fill(-1), dup = new Map(), src = [], ids = [], box = {}; let next = n;
    for (const [a, b, c] of T) {
      const m = [0, 1, 2].map(e => (p[a * 3 + e] + p[b * 3 + e] + p[c * 3 + e]) / 3); let k = 0;
      if (whl[a * 4 + 1] > 0.01) { const l = whl[a * 4] < 0, f = whl[a * 4 + 3] > 0.5; k = f ? l ? 7 : 8 : l ? 0 : 9; }
      else if (own[a]) k = own[a] === 99 ? 0 : own[a] === Z.left && m[0] > 0 ? Z.right : own[a]; else { const r = R.find(r => m[0] > r[1] && m[0] < r[2] && m[1] > r[3] && m[1] < r[4] && m[2] > r[5] && m[2] < r[6]); if (r) k = r[0]; }
      for (const i of [a, b, c]) { let j = i; if (zone[i] < 0) zone[i] = k; else if (zone[i] !== k) { const q = i * 16 + k; j = dup.get(q); if (j === undefined) { dup.set(q, j = next++); src.push([i, k]); } } ids.push(j); }
      if (k) { const B = box[k] || (box[k] = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); for (const i of [a, b, c]) for (let e = 0; e < 3; e++) { B[e] = Math.min(B[e], p[i * 3 + e]); B[e + 3] = Math.max(B[e + 3], p[i * 3 + e]); } }
    }
    V.forEach((A, q) => { const s = size[q], d = new Float32Array(next * s); d.set(A); src.forEach(([i], k) => { for (let e = 0; e < s; e++) d[(n + k) * s + e] = A[i * s + e]; }); geo.setAttribute(names[q], new THREE.BufferAttribute(d, s)); });
    const zz = new Uint8Array(next); zz.set(zone); src.forEach(([, k], q) => { zz[n + q] = k; }); geo.setAttribute("zone", new THREE.BufferAttribute(zz, 1)); geo.setIndex(new THREE.BufferAttribute(next < 65536 ? new Uint16Array(ids) : new Uint32Array(ids), 1));
    // how high the body is along the front and back edge of an opening, out by the fender. scoops and such don't count
    const rim = (r, z) => { let y = 0; if (r) for (let i = 0; i < n; i++) if (Math.abs(p[i * 3 + 2] - z) < 0.06 && Math.abs(Math.abs(p[i * 3]) - hw) < 0.03) y = Math.max(y, p[i * 3 + 1]); return y || y0; }, H = R.find(r => r[0] === Z.hood), K = R.find(r => r[0] === Z.trunk);
    if (!BOX[type]) BOX[type] = { uCar: { value: new THREE.Vector4(z0, z1, hw, y0) }, uBay: { value: H ? new THREE.Vector4(H[5], H[6], rim(H, H[5]), rim(H, H[6])) : new THREE.Vector4(z0 + 0.2, g0, y0, y0) }, uBoot: { value: K ? new THREE.Vector4(K[5], K[6], rim(K, K[5]), rim(K, K[6])) : new THREE.Vector4(g1, z1, y0, y0) } };
    MID[type] = {}; HALF[type] = {}; for (const k in box) { const B = box[k]; MID[type][k] = [(B[0] + B[3]) / 2, (B[1] + B[4]) / 2, (B[2] + B[5]) / 2]; HALF[type][k] = [(B[3] - B[0]) / 2, (B[4] - B[1]) / 2, (B[5] - B[2]) / 2]; }
    return geo;
  }

  // just the corners that can come off. a loose piece never needs the body, and that's most of the car
  function only(geo) { const z = geo.attributes.zone.array, ix = geo.index.array, l = []; for (let t = 0; t < ix.length; t += 3) if (z[ix[t]] > 0.5) l.push(ix[t], ix[t + 1], ix[t + 2]); return new THREE.BufferAttribute(new ix.constructor(l), 1); }

  // ---------------------------------------------------------------- coming off
  const has = (v, z) => !!(MID[v.type] && MID[v.type][z]) && !((v.gone_ || 0) & bit(z));
  function drop(v, z, kick = 1) {
    if (!has(v, z)) return; v.gone_ = (v.gone_ || 0) | bit(z); const [mx, my, mz] = MID[v.type][z], c = Math.cos(v.a), s = Math.sin(v.a), ox = mx * c - mz * s, oy = mx * s + mz * c, d = Math.hypot(ox, oy) || 1, out = rand(1.5, 4) * kick, w = WHEELS.includes(z);
    if (loose.length >= MOST) loose.shift();
    loose.push({ v: v.id, type: v.type, z, col: v.color, burnt: v.dead ? 1 : 0, x: v.x + ox, y: v.y + oy, h: (v.z || 0) + my, vx: v.vx * 0.75 + ox / d * out, vy: v.vy * 0.75 + oy / d * out, vz: (z === Z.hood || z === Z.trunk ? rand(4, 6.5) : rand(1.5, 3.5)) * kick, a: v.a, p: 0, r: 0, wa: rand(-3, 3), wp: w ? 0 : rand(-7, 7), wr: w ? 0 : rand(-6, 6), t: 0, hx: HALF[v.type][z], w, spin: 0 });
  }
  // which end took it. x, y is where it touched. without one it's whichever way the car was going
  function side(v, x, y) {
    let f, r; if (x === undefined) { f = (v.speedF ?? v.vx * Math.sin(v.a) - v.vy * Math.cos(v.a)) >= -1 ? 1 : -1; r = 0; } else { const dx = x - v.x, dy = y - v.y; f = (dx * Math.sin(v.a) - dy * Math.cos(v.a)) / (v.len / 2); r = (dx * Math.cos(v.a) + dy * Math.sin(v.a)) / (v.wid / 2); }
    if (Math.abs(r) > 0.75 && Math.abs(f) < 0.6) return [r < 0 ? Z.left : Z.right]; return f > 0 ? [Z.front, Z.hood] : [Z.rear, Z.trunk];
  }
  // n is how much that hurt. a tap does nothing, and the deeper pieces wait till the car's in worse shape
  function hit(v, n, x, y) {
    if (!MID[v.type]) return; const at = side(v, x, y), e = SIDE.indexOf(at[0]), b = v.bent || (v.bent = [0, 0, 0, 0]); b[e] = Math.min(1, b[e] + n * 0.026);      // the metal gives where you got hit, and keeps giving
    if (n < 3) return; const k = v.hp / v.spec.hp, l = at.filter(z => has(v, z)); if (!l.length) return;
    const z = l[0]; const bump = z === Z.front || z === Z.rear; if (k < (bump ? 0.86 : 0.66) || n > (bump ? 4.5 : 11)) drop(v, z); if (n > 13 && l[1]) drop(v, l[1]);
  }
  // blown up. all of it goes, in every direction
  function burst(v) { v.bent = [rand(0.5, 1), rand(0.4, 1), rand(0.2, 0.8), rand(0.2, 0.8)]; for (let z = 1; z <= N; z++) if (z < 7 || Math.random() < 0.6) drop(v, z, 2.2); }
  const fix = v => { v.gone_ = 0; v.bent = null; };
  // what's missing and how bent each side is, squeezed into one number for the shader. bent goes in eighths
  const SIDE = [Z.front, Z.rear, Z.left, Z.right], pack = v => { let k = 0; if (v.bent) for (let i = 3; i >= 0; i--) k = k * 8 + Math.round(v.bent[i] * 7); return k * 512 + (v.gone_ || 0); };

  // ---------------------------------------------------------------- on the ground
  const near0 = (a, to) => to + Math.round((a - to) / Math.PI) * Math.PI;      // flat either way up
  function step(dt) {
    for (const v of cars) if ((v.gone_ || v.bent) && !v.popped && !v.dead && v.hp > v.spec.hp * 0.98) fix(v);
    for (let i = loose.length - 1; i >= 0; i--) {
      const o = loose[i]; o.t += dt; const far = Math.hypot(o.x - car.x, o.y - car.y); if (far > 220 || o.t > 60 && far > 90) { loose.splice(i, 1); continue; }
      const sp = Math.hypot(o.vx, o.vy), door = o.z === Z.left || o.z === Z.right, tall = o.w ? lerp(o.hx[1], o.hx[0], clamp(o.r / 1.5, 0, 1)) : door ? o.hx[0] : Math.min(o.hx[1], 0.16);
      if (!o.still) {
        const nx = o.x + o.vx * dt, ny = o.y + o.vy * dt; if (BUMP.house(nx, ny)) { o.vx *= -0.35; o.vy *= -0.35; } else { o.x = nx; o.y = ny; }
        const g = groundAt(o.x, o.y, o.h).z + (o.h < 3 ? kerbAt(o.x, o.y) * CURB : 0), down = o.h - tall <= g + 0.02; o.h += o.vz * dt; o.vz -= 13 * dt;
        if (o.h - tall < g) { o.h = g + tall; if (o.vz < -2.5) { SFX.crash(o.x, o.y, 2.2); GAME.sparks(o.x, o.y, g + 0.1, 3); o.vz *= -0.32; o.wp *= 0.5; o.wr *= 0.5; o.wa *= 0.7; } else o.vz = 0; }
        if (o.w) {                                         // a wheel rolls till it's too slow to stand up, then it lies down
          if (sp > 0.6) o.a += angDiff(Math.atan2(o.vx, -o.vy), o.a) * Math.min(1, dt * 5); o.spin += sp / Math.max(0.2, o.hx[1]) * dt; const k = Math.exp(-dt * (down ? 0.55 : 0.1)); o.vx *= k; o.vy *= k;
          if (sp < 2) { o.r += (Math.PI / 2 - o.r) * Math.min(1, dt * 4); if (o.r > 1.5) { o.vx *= 0.8; o.vy *= 0.8; if (sp < 0.2) o.still = 1; } }
        } else if (down) {
          const k = Math.exp(-dt * 2.6), q = Math.min(1, dt * 9); o.vx *= k; o.vy *= k; o.wa *= k; o.wp *= 1 - q; o.wr *= 1 - q; o.p += (near0(o.p, 0) - o.p) * q; o.r += (near0(o.r, door ? Math.PI / 2 : 0) - o.r) * q; if (sp > 4 && Math.random() < dt * 14) GAME.sparks(o.x, o.y, g + 0.1, 1); if (sp < 0.15 && Math.abs(o.vz) < 0.3) o.still = 1;
        }
        o.a += o.wa * dt; o.p += o.wp * dt; o.r += o.wr * dt;
      }
      // drive into one and it goes skating
      if (o.t > 0.7 && far < 60) for (const v of NPC.near(o.x, o.y, 5)) { if (v.isPed || Math.abs((v.z || 0) - o.h) > 1.2) continue; const s = Math.hypot(v.vx, v.vy); if (s < 2 || !BUMP.inside(BUMP.carBox(v, v.x, v.y, v.a, 0.2), o.x, o.y)) continue; o.still = 0; o.t = 0; o.vx = v.vx * 1.15 + rand(-2, 2); o.vy = v.vy * 1.15 + rand(-2, 2); o.vz = rand(0.8, 2.4); o.wa = rand(-6, 6); if (o.w) o.r = 0; else { o.wp = rand(-4, 4); o.wr = rand(-4, 4); } SFX.crash(o.x, o.y, 2.5); break; }
    }
  }
  hooks.step.push(step);
  return { Z, N, MID, HALF, BOX, loose, pack, cut, only, has, drop, hit, burst, fix, side };
})();
