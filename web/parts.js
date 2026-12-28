// hair, hats and glasses for people somebody made up (looks.js). they sit on the head bone like the motorcycle helmets do, so every part fits every body and moves with it.
// the hair, the cap, the hard hat and the square glasses are cut off of people who've already got one, so there's no new picture and no new file. the other hats and glasses are built down below, and beards and long hair get grown on each head (grow.js).
// everything's measured from between the eyes: x is across, y is up, z is ahead, in meters, on the tee's head. nothing gets made till somebody wears it.
"use strict";
const PARTS = (() => {
  const Q = 12000, made = new Map(), HAIR = { short: "tee", shaggy: "long", afro: "shorts", bob: "track", bangs: "dress", "long bob": "sunday" }, BRIM = { "ball cap": 0.032, "hard hat": 0.032, "cowboy hat": 0.05, beanie: 0.032 };
  const body = n => LOOKS.named(n), size = b => Array.isArray(b.head[2]) ? b.head[2] : [b.head[2], b.head[2], b.head[2]];
  // a piece of somebody. ok says which corners come along. the shaggy one and the bob had strands stuck in their eyes, so those don't
  function cut(n, far, ok, move) {
    const P = FOLK.find(n); if (!P) return null; const A = P.m[far].geometry.attributes, X = P.m[far].geometry.index.array, [ey, ez, k] = body(n).head, p = A.position.array, u = A.uv.array, N = A.normal.array, at = new Map(), pos = [], nor = [], uv = [], ix = [];
    const yes = i => ok(A.grp.array[i], u[i * 2] / 65535, u[i * 2 + 1] / 65535, p[i * 3 + 1] / Q - ey > -0.3);
    for (let t = 0; t < X.length; t += 3) { if (!yes(X[t]) || !yes(X[t + 1]) || !yes(X[t + 2])) continue; if (n === "long" && [0, 1, 2].some(e => { const i = X[t + e] * 3; return p[i + 1] / Q - ey < 0.03 && p[i + 2] / Q - ez > -0.075; }) || n === "track" && [0, 1, 2].some(e => { const i = X[t + e] * 3; return p[i + 1] / Q - ey < 0.03 && p[i + 2] / Q - ez > -0.03 && Math.abs(p[i] / Q) < 0.052; })) continue; for (let e = 0; e < 3; e++) { const i = X[t + e]; if (!at.has(i)) { at.set(i, at.size); const v = [p[i * 3] / Q / k, (p[i * 3 + 1] / Q - ey) / k, (p[i * 3 + 2] / Q - ez) / k]; if (move) move(v); pos.push(...v); nor.push(N[i * 4] / 127, N[i * 4 + 1] / 127, N[i * 4 + 2] / 127); uv.push(u[i * 2] / 65535, u[i * 2 + 1] / 65535); } ix.push(at.get(i)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return [g, P.m[far].material.map];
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
  function get(kind, n, hat, far, who = "") {
    if (!GROW.has(n) && !(kind === "hair" && (hat || who.includes(":")))) who = ""; const key = kind + n + who + (hat || "") + far; let m = made.get(key); if (m !== undefined) return m; let q = null, hair = true;
    if (GROW.has(n)) q = GROW.grow(who, n, far, hat); else if (kind === "hair") q = cut(HAIR[n], far, (g, u, v) => g === 3 && !(u > 0.9 && v > 0.8), who ? v => { const k = size(body(who)); for (let e = 0; e < 3; e++) v[e] *= k[e]; if (who.includes(":")) GROW.lift(who, v); if (hat) GROW.flat(who, v, hat); for (let e = 0; e < 3; e++) v[e] /= k[e]; } : null);
    else { hair = false; const own = n === "ball cap" ? ["overall", (g, u, v, up) => g === 4 || up && !g && u > 0.79 && v > 0.94] : n === "hard hat" ? ["plant", (g, u, v, up) => up && !g && u > 0.79 && v > 0.94] : n === "square" ? ["stripes", (g, u, v, up) => up && !g && u > 0.86 && v > 0.94] : null;
      if (own) { q = cut(own[0], far, own[1]); if (q) { const g = q[0], N = g.attributes.position.count, c = new Float32Array(N * 4), U = g.attributes.uv.array; for (let i = 0; i < N; i++) c.set(n === "square" ? BLACK : n === "ball cap" && U[i * 2] > 0.79 ? [0.78, 0.74, 0.64, 0] : DYE, i * 4); g.setAttribute("color", new THREE.BufferAttribute(c, 4)); } } else { const s = shop(); BUILT[n](s); q = [s.done()]; } }
    if (!q || !q[0].attributes.position.count) { if (q) made.set(key, null); return null; }
    const mat = patch(hair ? new THREE.MeshStandardMaterial({ map: q[1], roughness: 0.82, alphaTest: 0.4, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: kind === "eyes" ? 0.3 : 0.85, side: THREE.DoubleSide }), { part: hair ? 1 : 2 }), was = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => { was(sh, r); sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 iTint; varying vec3 vTn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvTn = " + (hair ? "2. * iTint;" : "mix(vec3(1.), iTint, color.a);")); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vTn;").replace("#include <color_fragment>", (hair ? "" : "diffuseColor.rgb *= vColor.rgb;") + "\ndiffuseColor.rgb *= vTn; diffuseColor.a = 1.;"); };
    m = R3.inst(q[0], mat, 24, [["iTint", 3]], kind !== "eyes" && !far); made.set(key, m); return m;
  }
  const FACE = { sorted: 1, face: 1 }, AT = new THREE.Matrix4(), M = new THREE.Matrix4(), F = new THREE.Matrix4(), S = new THREE.Vector3(), clear = () => { for (const m of made.values()) if (m) m.count = 0; FACES.clear(); };
  // people.js, for everybody it draws. they're number i in m, o is where their head bone is in buf, and lid is something else on their head already
  // how is which cut of their face, if they've got one that isn't their body's (faces.js). it's their body's till it gets here
  const late = new Map(), plain = l => { let q = late.get(l); if (!q) { q = { ...l, race: 0 }; if (!LOOKS.fits(q, "hair", q.hair)) q.hair = 0; late.set(l, q); if (late.size > 200) late.clear(); } return q; };
  function wear(p, m, i, buf, o, far, hex, lid, how = 1) {
    let l = p.mk; if (!l) return; if (l.race) { const f = FACES.get(l, how === 0); if (f) FACES.put(p, f, m, i, Math.floor(o / FOLK.row), how, (A, n) => LOOKS.paint(A, n, p, FACE)); else l = plain(l); } m.getMatrixAt(i, AT); const b = LOOKS.wearing(l), own = f => !LOOKS.can(l, f), hat = !own("hat") && l.hat, k = size(b), old = !(b.own || "").includes("hair"), brim = hat ? BRIM[LOOKS.HAT[l.hat].n] : 0, style = l.hair ? LOOKS.HAIR[l.hair].n : b.cut; M.set(...buf.subarray(o, o + 12), 0, 0, 0, 1).premultiply(AT);
    const put = (m, tint, k, up = 0, ahead = 0) => { if (!m || m.count >= m.max) return; const n = m.count++; m.setMatrixAt(n, F.makeTranslation(0, b.head[0] + up, b.head[1] + ahead).scale(S.set(...k)).premultiply(M)); m.A.iTint.setXYZ(n, ...hex(tint)); }, one = [1, 1, 1], dye = LOOKS.HAIRS[l.dye];
    // what's grown for one head is already the right size. a mullet's just short hair till it gets to your neck
    if (!lid && style && LOOKS.fits(l, "hair", l.hair)) { const cut = style === "mullet" ? "short" : style; if (GROW.has(style)) put(get("hair", style, old || style !== "mullet" ? brim : 0, far, b.n), dye, one); if (old && HAIR[cut]) put(get("hair", cut, brim, far, b.n), dye, k); }
    if (l.face) put(get("face", LOOKS.FACE[l.face].n, 0, far, b.n), dye, one);
    if (hat && !lid) put(get("hat", LOOKS.HAT[l.hat].n, 0, far), LOOKS.CLOTH[l.hatc], k); if (l.eyes) put(get("eyes", LOOKS.EYES[l.eyes].n, 0, far), "#000000", old ? k : one);
  }
  // guests.js, before somebody comes to town. it makes one thing they're missing and says no, till there's nothing left to make
  function ready(l) { if (l.race && !FACES.get(l)) { if (!FACES.lost(l)) return false; l = plain(l); } const b = LOOKS.wearing(l), n = made.size, far = [0, 1]; if (!FOLK.find(b.who || b.n)) return false; const s = l.hair && LOOKS.fits(l, "hair", l.hair) ? LOOKS.HAIR[l.hair].n : !l.hair && GROW.has(b.cut) ? b.cut : "", old = !(b.own || "").includes("hair"), hat = LOOKS.can(l, "hat") && l.hat ? BRIM[LOOKS.HAT[l.hat].n] : 0; const cut = s === "mullet" ? "short" : s || (!LOOKS.can(l, "hair") || l.hair ? "" : b.cut); for (const f of far) { if (GROW.has(s)) get("hair", s, old || s !== "mullet" ? hat : 0, f, b.n); if (made.size !== n) return false; if ((hat || l.race) && old && HAIR[cut]) get("hair", cut, hat, f, b.n); if (made.size !== n) return false; if (l.face) get("face", LOOKS.FACE[l.face].n, 0, f, b.n); if (made.size !== n) return false; } return true; }
  return { wear, ready, clear, done: f => { for (const m of made.values()) if (m) f(m); }, get made() { return made; } };
})();
