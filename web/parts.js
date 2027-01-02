// hair, hats and glasses for people somebody made up (looks.js). they sit on the head bone like the motorcycle helmets do, so every part fits every body and moves with it.
// the cap, the hard hat and the square glasses are cut off of people who've already got one, so there's no new picture and no new file. the other hats and glasses are built down below, and hair and beards get grown on each head (locks.js, grow.js).
// everything's measured from between the eyes: x is across, y is up, z is ahead, in meters, on the tee's head. nothing gets made till somebody wears it.
"use strict";
const PARTS = (() => {
  const Q = 12000, made = new Map(), BRIM = { "ball cap": 0.032, "hard hat": 0.032, "cowboy hat": 0.05, beanie: 0.032 };
  const body = n => LOOKS.named(n), size = b => Array.isArray(b.head[2]) ? b.head[2] : [b.head[2], b.head[2], b.head[2]];
  // those three, off the old bodies (they used to be in town all the time, so this cut them off right here). they're in people.json now, hats, close and far. own is the part that isn't the color you picked
  const EYE = { "ball cap": [1.607, 0.134, 0.97], "hard hat": [1.682, 0.145, 1], square: [1.671, 0.133, 0.96] };
  function cut(n, far) {
    const d = FOLK.data && FOLK.data.hats && FOLK.data.hats[n]; if (!d) return null; const l = d[far], un = s => unpack64(s).buffer, p = new Int16Array(un(l.pos)), own = new Uint8Array(un(l.own)), [ey, ez, k] = EYE[n], c = [], at = [0, ey, ez];
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(Float32Array.from(p, (v, i) => (v / Q - at[i % 3]) / k), 3)); g.setAttribute("normal", new THREE.BufferAttribute(Float32Array.from(new Int8Array(un(l.nor)), v => v / 127), 3)); for (const o of own) c.push(...(n === "square" ? BLACK : n === "ball cap" && o ? [0.78, 0.74, 0.64, 0] : DYE)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 4)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(un(l.idx)), 1)); return [g];
  }
  // ---------------------------------------------------------------- the built ones. flat colors: [r, g, b, 1] takes your hat's color, 0 keeps its own
  const DYE = [1, 1, 1, 1], BLACK = [0.012, 0.012, 0.014, 0];
  function shop() {
    const P = [], N = [], C = []; return {
      put(g, col) { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) C.push(...col); g.dispose(); },
      // rings stacked up, each one [how high, half as wide, half as deep, how far ahead, bend(angle) for up]. smooth
      rings(l, col, K = 20, bend = null) { const p = [], ix = []; for (const [y, a, b, z, w = 0] of l) for (let i = 0; i <= K; i++) { const t = (i / K + 0.5) * TAU; p.push(Math.sin(t) * a, y + (bend ? bend(t) * w : 0), z + Math.cos(t) * b); } for (let j = 0; j + 1 < l.length; j++) for (let i = 0; i < K; i++) { const o = j * (K + 1) + i; ix.push(o, o + 1, o + K + 1, o + 1, o + K + 2, o + K + 1); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const q = g.toNonIndexed(); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) C.push(...col); },
      done() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 4)); return g; }
    };
  }
  const arms = (s, x, y, col) => { for (const e of [-1, 1]) s.put(new THREE.BoxGeometry(0.003, 0.005, 0.115).rotateY(e * -0.06).translate(e * (x + 0.004), y, -0.055), col); };
  const BUILT = {
    round(s) { const c = [0.16, 0.1, 0.045, 0]; for (const e of [-1, 1]) s.put(new THREE.TorusGeometry(0.0235, 0.0021, 6, 24).rotateY(e * 0.12).translate(e * 0.0325, -0.004, 0.022), c); s.put(new THREE.TorusGeometry(0.009, 0.0018, 5, 8, Math.PI).translate(0, -0.002, 0.026), c); arms(s, 0.0585, 0.002, c); },
    shades(s) {
      const f = [0.5, 0.42, 0.2, 0], q = []; for (let i = 0; i < 22; i++) { const t = i / 22 * TAU, c = Math.cos(t), n = Math.sin(t); q.push([c * (0.0275 + (n < 0 ? 0.0015 : 0)) + (n < 0 ? -n * 0.004 : 0), n * (n < 0 ? 0.025 : 0.017)]); }
      for (const e of [-1, 1]) { const sh = new THREE.Shape(q.map(([x, y]) => new THREE.Vector2(x * e, y))), put = (g, col) => s.put(g.rotateY(e * 0.14).translate(e * 0.033, -0.003, 0.023), col); put(new THREE.ShapeGeometry(sh, 1), [0.006, 0.007, 0.008, 0]); put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q.map(([x, y]) => new THREE.Vector3(x * e, y, 0)), true), 26, 0.0014, 4, true), f); }
      s.put(new THREE.BoxGeometry(0.018, 0.002, 0.002).translate(0, 0.004, 0.027), f); s.put(new THREE.BoxGeometry(0.024, 0.002, 0.002).translate(0, 0.012, 0.026), f); arms(s, 0.0595, 0.006, f);
    },
    // the brim curls up on the sides and dips in front, like it's been rained on and dried on a dashboard
    "cowboy hat"(s) { const up = t => Math.sin(t) ** 2 * 1.1 - 0.32 * Math.cos(t) ** 2, z = -0.08, y = 0.052; s.rings([[y + 0.002, 0.084, 0.106, z], [y + 0.004, 0.108, 0.128, z, 0.012], [y + 0.006, 0.134, 0.156, z, 0.034], [y + 0.002, 0.136, 0.158, z, 0.036], [y - 0.001, 0.108, 0.128, z, 0.011], [y - 0.004, 0.08, 0.1, z]], DYE, 32, up); const dent = t => -0.5 * Math.cos(t) ** 6; s.rings([[y - 0.004, 0.083, 0.105, z], [y + 0.03, 0.08, 0.101, z], [y + 0.075, 0.073, 0.093, z], [y + 0.112, 0.062, 0.084, z, 0.02], [y + 0.12, 0.052, 0.075, z, 0.03], [y + 0.112, 0.03, 0.055, z, 0.02], [y + 0.095, 0.001, 0.03, z]], DYE, 32, dent); s.rings([[y + 0.003, 0.0845, 0.1065, z], [y + 0.024, 0.0825, 0.1035, z]], BLACK, 32); },
    beanie(s) { const z = -0.083, tip = t => Math.cos(t) * 0.5, f = (y, a, b, w) => [y, a, b, z, w]; s.rings([f(0.032, 0.079, 0.099, 0.022), f(0.03, 0.085, 0.105, 0.022), f(0.045, 0.0875, 0.1075, 0.02), f(0.066, 0.086, 0.106, 0.018), f(0.069, 0.081, 0.101, 0.018), f(0.095, 0.077, 0.095, 0.012), f(0.118, 0.064, 0.079, 0.006), f(0.136, 0.041, 0.052, 0), f(0.144, 0.018, 0.024, 0), f(0.146, 0.001, 0.001, 0)], DYE, 26, tip); },
  };

  // ---------------------------------------------------------------- one pile for each part, close and far
  const id = (kind, n, hat, far, who = "") => kind + n + (GROW.has(n) ? who : "") + (hat || "") + far;
  // q is one that's already grown, out of the salon (salon.js)
  function get(kind, n, hat, far, who = "", q = null) {
    const hair = GROW.has(n); const key = id(kind, n, hat, far, who); let m = made.get(key); if (m !== undefined) return m; if (q); else if (hair) q = GROW.grow(who, n, far, hat);
    else if (EYE[n]) q = cut(n, far); else { const s = shop(); BUILT[n](s); q = [s.done()]; }
    if (!q || !q[0].attributes.position.count) { if (q) made.set(key, null); return null; }
    const mat = patch(hair ? new THREE.MeshStandardMaterial({ map: q[1], roughness: 0.95, alphaTest: 0.2, alphaToCoverage: true, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: kind === "eyes" ? 0.3 : 0.85, side: THREE.DoubleSide }), { part: hair ? 1 : 2 }), was = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => { was(sh, r); if (hair) return LOCKS.shine(sh); sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 iTint; varying vec3 vTn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvTn = mix(vec3(1.), iTint, color.a);"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vTn;").replace("#include <color_fragment>", "diffuseColor.rgb *= vColor.rgb;\ndiffuseColor.rgb *= vTn; diffuseColor.a = 1.;"); };
    m = R3.inst(q[0], mat, 24, [["iTint", 3]], kind !== "eyes" && !far); made.set(key, m); return m;
  }
  const FACE = { sorted: 1, face: 1 }, AT = new THREE.Matrix4(), M = new THREE.Matrix4(), F = new THREE.Matrix4(), S = new THREE.Vector3(), clear = () => { for (const m of made.values()) if (m) m.count = 0; FACES.clear(); };
  // people.js, for everybody it draws. they're number i in m, o is where their head bone is in buf, and lid is something else on their head already
  // how is which cut of their face, if they've got one that isn't their body's (faces.js). it's their body's till it gets here
  const late = new Map(), plain = l => { let q = late.get(l); if (!q) { q = { ...l, race: 0 }; if (!LOOKS.fits(q, "hair", q.hair)) q.hair = 0; late.set(l, q); if (late.size > 200) late.clear(); } return q; };
  function wear(p, m, i, buf, o, far, hex, lid, how = 1) {
    let l = p.mk; if (!l) return; if (l.race) { const f = FACES.get(l, how === 0); if (f) FACES.put(p, f, m, i, Math.floor(o / FOLK.row), how, (A, n) => LOOKS.paint(A, n, p, FACE)); else l = plain(l); } m.getMatrixAt(i, AT); const b = LOOKS.wearing(l), own = f => !LOOKS.can(l, f), hat = !own("hat") && l.hat, k = size(b), old = !(b.own || "").includes("hair"), brim = hat ? BRIM[LOOKS.HAT[l.hat].n] : 0, style = l.hair ? LOOKS.HAIR[l.hair].n : b.cut; M.set(...buf.subarray(o, o + 12), 0, 0, 0, 1).premultiply(AT);
    const put = (m, tint, k, up = 0, ahead = 0) => { if (!m || m.count >= m.max) return; const n = m.count++; m.setMatrixAt(n, F.makeTranslation(0, b.head[0] + up, b.head[1] + ahead).scale(S.set(...k)).premultiply(M)); m.A.iTint.setXYZ(n, ...hex(tint)); }, one = [1, 1, 1], dye = LOOKS.HAIRS[l.dye];
    // what's grown for one head is already the right size
    if (!lid && style && LOOKS.fits(l, "hair", l.hair) && GROW.has(style)) put(get("hair", style, brim, far, b.n), dye, one);
    if (l.face || p.chin) put(get("face", p.chin ? "chin" : LOOKS.FACE[l.face].n, 0, far, b.n), dye, one);
    if (hat && !lid) put(get("hat", LOOKS.HAT[l.hat].n, 0, far), LOOKS.CLOTH[l.hatc], k); if (l.eyes) put(get("eyes", LOOKS.EYES[l.eyes].n, 0, far), "#000000", old ? k : one); if (p.nose) put(get("eyes", p.nose, 0, far), "#000000", one);      // the ex says it's sugar
  }
  // what somebody's missing, or nothing if their face isn't here yet. look is what they'll really have on, if it's never coming
  function need(l) { if (l.race && !FACES.get(l)) { if (!FACES.lost(l)) return null; l = plain(l); } const b = LOOKS.wearing(l), q = []; if (!FOLK.find(b.who || b.n)) return null; const s = l.hair && LOOKS.fits(l, "hair", l.hair) ? LOOKS.HAIR[l.hair].n : !l.hair && GROW.has(b.cut) ? b.cut : "", hat = LOOKS.can(l, "hat") && l.hat ? BRIM[LOOKS.HAT[l.hat].n] : 0; for (const f of [0, 1]) { if (GROW.has(s)) q.push(["hair", s, hat, f, b.n]); if (l.face) q.push(["face", LOOKS.FACE[l.face].n, 0, f, b.n]); } return Object.assign(q.filter(a => !made.has(id(...a))), { look: l }); }
  // it makes one thing they're missing and says no, till there's nothing left to make. the salon's the better way to ask (salon.js)
  function ready(l) { const q = need(l); if (q && q.length) get(...q[0]); return !!q && !q.length; }
  return { BUILT, wear, ready, need, get, clear, done: f => { for (const m of made.values()) if (m) f(m); }, get made() { return made; } };
})();
