// two million bees, give or take. about 300 of them are real, the rest is how it feels. the mission "beeline" (missions.js) is the only thing that calls them.
// they hang back behind whatever they're after, along the way it really went, and pull in tight as they get madder. it's one small shape drawn a lot of times, no picture, and it isn't made till somebody needs it.
"use strict";
const BEES = (() => {
  const MAX = 300, BODY = 0.075, C = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, "YXZ"), S = new THREE.Vector3(), M = new THREE.Matrix4();
  let mesh = null, way = [], went = 0, t = 0, after = null, mad = 0, many = 0, spots = [], home = 0;
  // a fat striped body and two wings. way bigger than a real one, or you'd never see it from up there
  function shape() {
    const b = new THREE.SphereGeometry(1, 7, 6).toNonIndexed(), p = b.attributes.position, pos = [], nor = [], col = [], n = b.attributes.normal;
    for (let i = 0; i < p.count; i += 3) { const z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, c = z < -0.45 || z > 0.05 && z < 0.5 ? [0.018, 0.014, 0.01] : [0.86, 0.46, 0.03]; for (let k = i; k < i + 3; k++) { pos.push(p.getX(k) * BODY * 0.72, p.getY(k) * BODY * 0.72, p.getZ(k) * BODY * 1.25); nor.push(n.getX(k), n.getY(k), n.getZ(k)); col.push(...c); } }
    for (const s of [-1, 1]) { const a = [0, 0.05, -0.02], q = [s * 0.13, 0.085, 0.0], r = [s * 0.11, 0.08, 0.075], o = [0, 0.05, 0.03]; for (const v of [a, q, r, a, r, o]) { pos.push(...v); nor.push(0, 1, 0); col.push(0.62, 0.66, 0.7); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); b.dispose(); return g;
  }
  function make() { mesh = R3.inst(shape(), patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), { fade: 1 }), MAX, [], false); }
  // where it was this many meters ago
  function back(d) { let i = way.length - 1; while (i > 0 && went - way[i].d < d) i--; return way[i] || after; }
  // who they're after, how many are out (0 to 1), and how mad (0 is way back there, 1 is in your shirt)
  function chase(o, n, k) { if (!after) { way = []; went = 0; mad = k; } after = o; many = n; home = 0; mad += (k - mad) * 0.06; }
  // the ones that aren't chasing anybody: [{ x, y, z, r, n }]
  function idle(l) { spots = l; }
  // back in the box. k goes 0 to 1
  function settle(o, k) { way = []; went = 0; after = o; mad = 1; home = k; }
  // that car's got its own problem now
  let stung = null; function sting(c) { stung = { c, t: 0 }; }
  function stop() { stung = null; after = null; spots = []; way = []; went = many = mad = home = 0; if (mesh) mesh.count = 0; SFX.bees(0); }
  function put(i, x, y, z, s) {      // every bee's got its own lap, and points the way it's going
    const a = i * 2.399, f = 2.2 + (i * 0.618 % 1) * 2.6, u = t * f + a, w = t * f * 0.73 + a * 1.7, px = x + Math.cos(u) * s, py = y + Math.sin(w) * s, pz = Math.max(0.15, z + Math.sin(t * f * 1.31 + a) * s * 0.55);
    E.set(0.15 * Math.sin(t * 31 + a), -Math.atan2(-Math.sin(u) * f, -Math.cos(w) * f * 0.73), 0.5 * Math.sin(t * 47 + a)); M.compose(C.set(px, pz, py), Q.setFromEuler(E), S.set(1, 1, 1)); mesh.setMatrixAt(mesh.count++, M);
  }
  hooks.frame.push(dt => {
    if (!after && !spots.length) return; if (!mesh) make(); t += dt; mesh.count = 0; let loud = 0, at = after || car;
    if (after) {
      const l = way[way.length - 1], d = l ? Math.hypot(after.x - l.x, after.y - l.y) : 1; if (d > 60) { way = []; went = 0; } if (!l || d > 0.7) { went += d; way.push({ x: after.x, y: after.y, z: after.z || 0, d: went }); if (way.length > 90) way.shift(); }
      const n = Math.round(many * (MAX - 60) * (1 - home)), far = lerp(30, 1.5, mad), low = after.isPed ? 1.1 : 1.5;
      for (let i = 0; i < n; i++) { const u = i * 0.7548 % 1, p = u * far + lerp(5, 0, mad) < 1 ? after : back(u * far + lerp(5, 0, mad)); put(i, p.x, p.y, (p.z || 0) + low, (after.isPed ? 0.8 : 1.7) * lerp(1.25, 0.75, mad) * (0.35 + (i * 0.5698 % 1)) * (1 - home * 0.8)); }
      loud = many * (0.25 + mad * 0.75) * (1 - home);
    }
    let k = MAX; for (const s of spots) { const d = Math.hypot(s.x - camX, s.y - camY); if (d > 130) continue; for (let i = 0; i < s.n && mesh.count < MAX; i++) put(--k, s.x, s.y, (s.z || 0) + 0.8, s.r * (0.4 + (k * 0.5698 % 1) * 0.8)); if (d < 30 && !after) { loud = Math.max(loud, 0.25); at = s; } }
    if (stung) { const c = stung.c; if ((stung.t += dt) > 9 || !cars.includes(c)) stung = null; else for (let i = 0; i < 45 && mesh.count < MAX; i++) put(--k, c.x, c.y, (c.z || 0) + 1.2, 0.7 + (k * 0.5698 % 1) * 1.6); }
    mesh.instanceMatrix.needsUpdate = true; SFX.bees(loud, at.x, at.y);
  });
  return { chase, idle, settle, sting, stop, get out() { return mesh ? mesh.count : 0; } };
})();
