// hair, hats, glasses and beards for people somebody made up (looks.js). they sit on the head bone like the motorcycle helmets do, so every part fits every body and moves with it.
// the hair, the cap, the hard hat and the square glasses are cut off of people who've already got one, so there's no new picture and no new file. the rest is built down below.
// everything's measured from between the eyes: x is across, y is up, z is ahead, in meters, on the tee's head. nothing gets made till somebody wears it.
"use strict";
const PARTS = (() => {
  const Q = 12000, made = new Map(), HAIR = { short: "tee", shaggy: "long", afro: "shorts", bob: "track", bangs: "dress", "long bob": "sunday" }, BRIM = 0.032;
  const body = n => LOOKS.BODY.find(b => b.n === n), size = b => Array.isArray(b.head[2]) ? b.head[2] : [b.head[2], b.head[2], b.head[2]];
  // a piece of somebody. ok says which corners come along
  function cut(n, far, ok, move) {
    const P = FOLK.find(n); if (!P) return null; const A = P.m[far].geometry.attributes, X = P.m[far].geometry.index.array, [ey, ez, k] = body(n).head, p = A.position.array, u = A.uv.array, N = A.normal.array, at = new Map(), pos = [], nor = [], uv = [], ix = [];
    const yes = i => ok(A.grp.array[i], u[i * 2] / 65535, u[i * 2 + 1] / 65535, p[i * 3 + 1] / Q - ey > -0.3);
    for (let t = 0; t < X.length; t += 3) { if (!yes(X[t]) || !yes(X[t + 1]) || !yes(X[t + 2])) continue; for (let e = 0; e < 3; e++) { const i = X[t + e]; if (!at.has(i)) { at.set(i, at.size); const v = [p[i * 3] / Q / k, (p[i * 3 + 1] / Q - ey) / k, (p[i * 3 + 2] / Q - ez) / k]; if (move) move(v); pos.push(...v); nor.push(N[i * 4] / 127, N[i * 4 + 1] / 127, N[i * 4 + 2] / 127); uv.push(u[i * 2] / 65535, u[i * 2 + 1] / 65535); } ix.push(at.get(i)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return [g, P.m[far].material.map];
  }
  // hair under a hat: whatever's over the brim gets tucked in tight against the skull
  function tuck(v) { const c = [0, 0.012, -0.088], r = [0.071, 0.098, 0.092], k = clamp((v[1] - BRIM + 0.02) / 0.02, 0, 1); if (!k) return; const d = Math.hypot(...v.map((q, e) => (q - c[e]) / r[e])); if (d > 1) for (let e = 0; e < 3; e++) v[e] += (c[e] + (v[e] - c[e]) / d - v[e]) * k; }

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

  // ---------------------------------------------------------------- hair on a face. a thin sheet laid over the tee's own face, fat in the middle and gone at the edges, with hair off the overalls' beard for a picture
  let skinOf = null;
  function face(x, y) {      // how far ahead the face is, there
    if (!skinOf) { const P = FOLK.find("tee"), A = P.m[0].geometry.attributes, X = P.m[0].geometry.index.array, [ey, ez] = body("tee").head, p = A.position.array, u = A.uv.array; skinOf = []; for (let t = 0; t < X.length; t += 3) { const q = [0, 1, 2].map(e => { const i = X[t + e]; return [p[i * 3] / Q, p[i * 3 + 1] / Q - ey, p[i * 3 + 2] / Q - ez, A.grp.array[i] === 0 && u[i * 2] < 0.719 * 65535]; }); if (q.every(v => v[3] && v[2] > -0.09 && v[1] < 0 && v[1] > -0.16)) skinOf.push(q); } }
    let z = -9; for (const [a, b, c] of skinOf) { const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-9) continue; const s = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, t = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d; if (s > -0.02 && t > -0.02 && s + t < 1.02) z = Math.max(z, a[2] * s + b[2] * t + c[2] * (1 - s - t)); } return z;
  }
  // rows and columns in 0 to 1. to says where on the face a spot goes and how thick it is there
  function sheet(l) {
    const pos = [], uv = [], ix = []; for (const [R, C, to] of l) { const o = pos.length / 3; for (let j = 0; j <= R; j++) for (let i = 0; i <= C; i++) { const [x, y, fat] = to(i / C, j / R); let z = face(x, y); if (z < -1) z = pos.length > o * 3 ? pos[pos.length - 1] : 0; pos.push(x * (1 + fat * 4), y, z + fat - 0.0006); uv.push(0.752 + 0.23 * i / C, 0.555 + 0.12 * j / R); } for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) { const a = o + j * (C + 1) + i; ix.push(a, a + C + 1, a + 1, a + 1, a + C + 1, a + C + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return [g, FOLK.find("overall").m[0].material.map];
  }
  const lip = [5, 18, (u, v) => { const s = u * 2 - 1, a = Math.abs(s), top = -0.049 - a * a * 0.012, low = -0.0635 - a ** 3 * 0.014; return [s * 0.034, lerp(top, low, v), 0.0065 * Math.sin(Math.min(1, v * 1.1) * Math.PI * 0.9) * Math.sqrt(1 - a ** 3)]; }];
  const chin = [8, 14, (u, v) => { const s = u * 2 - 1, w = 0.021 + 0.004 * Math.sin(v * Math.PI); return [s * w, lerp(-0.081, -0.121, v), 0.011 * Math.sin(Math.min(1, 0.12 + v) * Math.PI * 0.93) * Math.sqrt(Math.max(0, 1 - s ** 4))]; }];
  const side = e => [7, 3, (u, v) => { const s = u * 2 - 1; return [e * (0.031 - 0.004 * v + s * 0.005), lerp(-0.062, -0.1, v), 0.005 * Math.sin((0.1 + v * 0.8) * Math.PI) * (1 - s * s)]; }];

  // ---------------------------------------------------------------- one pile for each part, close and far
  function get(kind, n, hat, far) {
    const key = kind + n + (hat ? "+" : "") + far; let m = made.get(key); if (m !== undefined) return m; let q = null, hair = true;
    if (kind === "hair") q = cut(HAIR[n], far, (g, u, v) => g === 3 && !(u > 0.9 && v > 0.8), hat ? tuck : null);
    else if (n === "beard") q = cut("overall", far, (g, u, v) => g === 3 && u > 0.9 && v > 0.8);
    else if (n === "goatee") q = sheet([lip, chin, side(-1), side(1)]); else if (n === "mustache") q = sheet([lip]);
    else { hair = false; const own = n === "ball cap" ? ["overall", (g, u, v, up) => g === 4 || up && !g && u > 0.79 && v > 0.94] : n === "hard hat" ? ["plant", (g, u, v, up) => up && !g && u > 0.79 && v > 0.94] : n === "square" ? ["stripes", (g, u, v, up) => up && !g && u > 0.86 && v > 0.94] : null;
      if (own) { q = cut(own[0], far, own[1]); if (q) { const g = q[0], N = g.attributes.position.count, c = new Float32Array(N * 4), U = g.attributes.uv.array; for (let i = 0; i < N; i++) c.set(n === "square" ? BLACK : n === "ball cap" && U[i * 2] > 0.79 ? [0.78, 0.74, 0.64, 0] : DYE, i * 4); g.setAttribute("color", new THREE.BufferAttribute(c, 4)); } } else { const s = shop(); BUILT[n](s); q = [s.done()]; } }
    if (!q || !q[0].attributes.position.count) { if (q) made.set(key, null); return null; }
    const mat = patch(hair ? new THREE.MeshStandardMaterial({ map: q[1], roughness: 0.82, alphaTest: 0.4, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: kind === "eyes" ? 0.3 : 0.85, side: THREE.DoubleSide }), { part: hair ? 1 : 2 }), was = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => { was(sh, r); sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 iTint; varying vec3 vTn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvTn = " + (hair ? "2. * iTint;" : "mix(vec3(1.), iTint, color.a);")); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vTn;").replace("#include <color_fragment>", (hair ? "" : "diffuseColor.rgb *= vColor.rgb;") + "\ndiffuseColor.rgb *= vTn; diffuseColor.a = 1.;"); };
    m = R3.inst(q[0], mat, 24, [["iTint", 3]], kind !== "eyes" && !far); made.set(key, m); return m;
  }
  const AT = new THREE.Matrix4(), M = new THREE.Matrix4(), F = new THREE.Matrix4(), S = new THREE.Vector3(), clear = () => { for (const m of made.values()) if (m) m.count = 0; };
  // people.js, for everybody it draws. they're number i in m, o is where their head bone is in buf, and lid is something else on their head already
  function wear(p, m, i, buf, o, far, hex, lid) {
    const l = p.mk; if (!l) return; m.getMatrixAt(i, AT); const b = LOOKS.BODY[l.body], own = f => !LOOKS.can(l, f), hat = !own("hat") && l.hat, k = size(b), old = !own("hair"), style = l.hair ? LOOKS.HAIR[l.hair].n : b.cut; M.set(...buf.subarray(o, o + 12), 0, 0, 0, 1).premultiply(AT);
    const put = (m, tint, k, up = 0, ahead = 0) => { if (!m || m.count >= m.max) return; const n = m.count++; m.setMatrixAt(n, F.makeTranslation(0, b.head[0] + up, b.head[1] + ahead).scale(S.set(...k)).premultiply(M)); m.A.iTint.setXYZ(n, ...hex(tint)); }, one = [1, 1, 1], dye = LOOKS.HAIRS[l.dye];
    if (old && !lid && style && HAIR[style]) put(get("hair", style, !!hat, far), dye, k);
    if (l.face && !own("face")) put(get("face", LOOKS.FACE[l.face].n, 0, far), dye, k);
    if (hat && !lid) put(get("hat", LOOKS.HAT[l.hat].n, 0, far), LOOKS.CLOTH[l.hatc], k); if (l.eyes) put(get("eyes", LOOKS.EYES[l.eyes].n, 0, far), "#000000", old ? k : one);
  }
  return { wear, clear, done: f => { for (const m of made.values()) if (m) f(m); }, get made() { return made; } };
})();
