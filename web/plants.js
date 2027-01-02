// trees for when you're down on the street. the ones in models.js are built to be looked at from above and fall apart from the side,
// so low cameras get these instead: real bark, real limbs, and bunches of scanned leaves that turn to face you.
// there's a close one and a far one of each kind. the close one drops leaves as it gets farther off and the ones left grow, so by the
// time they trade places they're the same tree and nothing pops. tools/plants/ makes the pictures.
"use strict";
const PLANTS = (() => {
  const KEEP = 0.3, GROW = 1.62, NEAR = 24, SAME = 46, SWAP = 74;      // share of leaves a far tree keeps, how much bigger they get, and in meters: starts thinning, done thinning, handed over. drawTrees sorts them every 24 m, so there's slack
  const pics = {}, D = { value: 1 }, R = { value: 345 }, sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  async function load() {
    for (const [k, n] of [["leaves", 1024], ["bark", 512], ["turf", 1024]]) try {
      const r = await LOAD.get("m/" + k + ".webp"), im = await createImageBitmap(await r.blob(), { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" }), t = new THREE.Texture(im);
      t.flipY = false; t.wrapS = t.wrapT = k === "leaves" ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; if (k === "turf") t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = k === "bark" ? 4 : 2; t.needsUpdate = true; pics[k] = t;
    } catch (e) { console.warn("no picture of " + k, e); return; }
  }

  // ---------------------------------------------------------------- growing one
  // every corner has: where it is (for a bunch of leaves that's the middle of the bunch), leaf (0 bark, 2 to 3 leaves and how much light gets there),
  // cnr (how far the corner is from the middle, when this bunch falls off, 1 if it turns to face you) and tip (which way it leans)
  function grow(kind, top) {
    let sd = kind.length * 733 + kind.charCodeAt(kind.length - 1) * 57 + 11; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, j = k => (r() - 0.5) * k;
    const wood = [[], []], bunches = [], fronds = []; let C = [0, 4.3, 0], E = [4.3, 2.7, 4.3];      // the middle of the crown and about how big it is
    // a limb: a path, how thick at each end, how many sides. far trees get fewer of everything
    const tube = (path, w0, w1, sides, far = 3, flare = 0) => { for (const w of [0, 1]) { const S = w ? far : sides, P = w ? path.filter((_, i) => i % 2 === 0 || i === path.length - 1) : path; if (!S) continue; let was = null, len = 0;
      P.forEach((p, i) => { const t = i / (P.length - 1), d = unit(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)])), u = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(d, u), R = lerp(w0, w1, t) + flare * Math.pow(1 - t, 7); if (i) len += Math.hypot(...sub(p, P[i - 1]));
        const ring = Array.from({ length: S + 1 }, (_, k) => { const a = k / S * TAU, q = R * (1 + (flare ? 0.1 * Math.sin(a * 3 + 1) + 0.3 * Math.pow(1 - t, 6) * Math.max(0, Math.sin(a * 4)) : 0)), n = add(u.map(z => z * Math.cos(a)), v, Math.sin(a)); return { p: add(p, n, q), n, uv: [k / S * Math.max(1, Math.round(w0 * 5)), len * 0.62], lit: clamp(0.95 - 0.5 * smooth(2.4, 4.4, p[1]), 0.3, 0.95) }; });
        if (was) for (let k = 0; k < S; k++) wood[w].push(was[k], ring[k], ring[k + 1], was[k], ring[k + 1], was[k + 1]); was = ring; }); } };
    const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const bend = (a, b, up, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return a.map((v, k) => lerp(v, b[k], k === 1 ? 1 - Math.pow(1 - t, 1 + up) : t) + (i && i < n && k !== 1 ? j(0.22) : 0)); });
    // a ball of leaves. light gets to the outside of the whole crown and to the top of each ball, and not much else
    const puff = (c, R, n, size, cell, flat = 0.8) => { for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + r() * 0.7, q = Math.sqrt(1 - y * y), d = [Math.cos(a) * q, y, Math.sin(a) * q], k = R * (0.5 + 0.5 * Math.sqrt(r())), p = [c[0] + d[0] * k, c[1] + d[1] * k * flat, c[2] + d[2] * k], o = sub(p, C).map((v, m) => v / E[m]), out = Math.hypot(...o);
      bunches.push({ p, n: unit([d[0] * 0.6 + o[0] * 0.8, d[1] * 0.45 + o[1] * 0.6 + 0.4, d[2] * 0.6 + o[2] * 0.8]), lit: clamp(0.3 + 0.42 * smooth(0.35, 1.05, out) + 0.28 * (d[1] * 0.5 + 0.5) * smooth(-0.6, 0.6, o[1]), 0.05, 0.99), s: size * (0.78 + r() * 0.44), cell: cell + (cell ? 0 : r() < 0.5 ? 1 : 0), tip: [j(1), j(0.8), j(1)], roll: r() * TAU, k: r() }); } };
    if (kind.startsWith("oak")) {
      const ends = top.clumps.slice(1), H = 1.75 + r() * 0.3, lean = [j(0.35), 0, j(0.35)], fork = [lean[0], H, lean[2]]; tube([[0, -0.15, 0], [lean[0] * 0.1, 0.35, lean[2] * 0.1], [lean[0] * 0.45, 0.95, lean[2] * 0.45], fork], 0.34, 0.27, 9, 5, 0.3);
      puff([0, 5.0, 0], 2.05, 46, 0.86, 0, 0.72); tube(bend(fork, [j(0.8), 4.9, j(0.8)], 0.2, 3), 0.21, 0.05, 5);
      ends.forEach(([l, R], i) => { const e = [l[0], l[1] - 0.15, l[2]], path = bend([fork[0], H - 0.12 + r() * 0.2, fork[2]], e, 0.9, 4); tube(path, 0.17 + r() * 0.05, 0.035, 5); puff([l[0], l[1] + 0.1, l[2]], R, 23, 0.78, 0);
        // limbs dip under their own weight on the outside, that's most of what makes it a live oak
        const a = Math.atan2(l[2], l[0]) + 0.3 + r() * 0.3, q = Math.hypot(l[0], l[2]) * (0.94 + r() * 0.24), y = 3.25 + r() * 0.55, s = [Math.cos(a) * q, y, Math.sin(a) * q]; tube(bend(path[2], s, 0.3, 2), 0.07, 0.02, 4, 0); puff(s, 0.95 + r() * 0.3, 13, 0.7, 0, 0.62); });
    } else if (kind === "pear") {
      C = [0, 4.4, 0]; E = [2.5, 3.5, 2.5]; tube([[0, -0.1, 0], [0.02, 0.4, 0], [0.04, 1.1, 0.02], [0, 2.1, 0]], 0.17, 0.13, 8, 5, 0.12);
      for (const [l, R] of top.clumps) { if (l[1] < 6 && r() < 0.6) tube(bend([0, 1.3 + l[1] * 0.12, 0], l, 0.8, 3), 0.07, 0.02, 4, 0); puff(l, R * 1.02, 8, 0.6, 0); } tube(bend([0, 2, 0], [0, 6.6, 0], 0, 3), 0.12, 0.03, 5);
    } else if (kind === "pine") {                // loblolly. all pole, with the green up top in clumps and a few dead sticks underneath
      C = [0, 9.7, 0]; E = [2.5, 3, 2.5]; tube([[0, -0.1, 0], [0.03, 0.5, 0], [0.06, 3, 0.03], [0.02, 6, 0.05], [0, 9, 0], [0, 11.9, 0]], 0.23, 0.05, 8, 4, 0.1);
      for (let k = 0; k < 6; k++) { const n = [5, 6, 6, 5, 4, 3][k], y = 7.3 + k * 0.86, q = 2.2 - k * 0.31; for (let i = 0; i < n; i++) { const a = i / n * TAU + k * 0.9 + j(0.6), L = q * (0.72 + r() * 0.45), e = [Math.cos(a) * L, y + 0.35 + j(0.5), Math.sin(a) * L]; tube(bend([0, y - 0.25, 0], e, 0.4, 2), 0.05, 0.02, 3, 0); puff(e, 0.5, 4, 0.56, 2, 0.5); if (L > 1.3) puff([e[0] * 0.5, e[1] - 0.05, e[2] * 0.5], 0.35, 1, 0.5, 2, 0.6); } }
      puff([0, 12.0, 0], 0.55, 6, 0.55, 2, 1); for (let i = 0; i < 5; i++) { const a = i * 2.4 + j(1), y = 4.6 + i * 0.5; tube([[0, y, 0], [Math.cos(a) * (0.5 + r() * 0.5), y + j(0.3), Math.sin(a) * (0.5 + r() * 0.5)]], 0.035, 0.01, 3, 0); }
    } else if (kind === "palm") {
      C = [0.1, 6, 0]; E = [3, 2, 3]; tube([[0, -0.1, 0], [0, 0.5, 0], [0.05, 2, 0], [0.12, 4, 0], [0.1, 5.7, 0], [0.1, 6.15, 0]], 0.2, 0.17, 9, 5, 0.1);
      for (let i = 0; i < 30; i++) { const a = i * 2.39996, f = i / 29, up = lerp(1.25, -0.75, Math.pow(f, 0.85)) + j(0.2), L = 2.5 + r() * 0.5, c = Math.cos(a), s = Math.sin(a); let p = [0.1 + c * 0.1, 6.05, s * 0.1], e = up; const pts = [p]; for (let k = 0; k < 4; k++) { p = add(p, [c * Math.cos(e), Math.sin(e), s * Math.cos(e)], L / 4); e -= 0.24 + 0.2 * Math.cos(e); pts.push(p); } fronds.push({ pts, side: [-s, 0, c], w: 0.62, lit: lerp(0.98, 0.5, f) }); }
    } else { C = [0, 0.3, 0]; E = [0.75, 0.75, 0.75]; puff([0, 0.36, 0], 0.62, 20, 0.36, 0, 0.85); }

    const build = far => {
      const pos = [], nor = [], leaf = [], uv = [], cnr = [], tip = [], idx = [], put = (p, n, l, u, c, t) => { pos.push(...p); nor.push(...n); leaf.push(l); uv.push(...u); cnr.push(...c); tip.push(...t); return leaf.length - 1; }, Z = [0, 0, 0], N4 = [0, 0, 0, 0];
      const seen = new Map(); for (const v of wood[far]) { let i = seen.get(v); if (i === undefined) seen.set(v, i = put(v.p, v.n, v.lit, v.uv, N4, Z)); idx.push(i); }
      const near = kind === "bush" ? 0.5 : KEEP, big = kind === "bush" ? 1.35 : GROW, l = [...bunches].sort((a, b) => a.k - b.k), keep = Math.round(l.length * near);
      l.forEach((b, i) => { if (far && i >= keep) return; const u = b.cell % 2 * 0.5, v = b.cell > 1 ? 0 : 0.5, c = Math.cos(b.roll) * b.s, s = Math.sin(b.roll) * b.s, g = far ? big : 1, k = far ? 2 : i < keep ? -big : (i - keep) / (l.length - keep), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => put(b.p, b.n, 2 + b.lit, [u + 0.004 + (x + 1) * 0.246, v + 0.004 + (y + 1) * 0.246], [(x * c - y * s) * g, (x * s + y * c) * g, k, 1], b.tip)); idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); });
      fronds.forEach((f, i) => { if (far && i % 2) return; const w = f.w * (far ? 1.35 : 1), at = far ? [0, 2, 4] : [0, 1, 2, 3, 4]; let was = null; for (const k of at) { const p = f.pts[k], d = unit(sub(f.pts[Math.min(4, k + 1)], f.pts[Math.max(0, k - 1)])), n = unit(cross(f.side, d)), up = n[1] < 0 ? n.map(v => -v) : n, V = k / 4 * 0.49 + 0.005, row = [-1, 0, 1].map(x => put(add(add(p, f.side, x * w), up, -Math.abs(x) * w * 0.28), unit(add(up, f.side, x * 0.35)), 2 + f.lit * (0.75 + 0.06 * k), [0.75 + x * 0.246, V], N4, Z)); if (was) for (const x of [0, 1]) idx.push(was[x], was[x + 1], row[x + 1], was[x], row[x + 1], row[x]); was = row; } });
      const g = new THREE.BufferGeometry(); for (const [n, a, k] of [["position", pos, 3], ["normal", nor, 3], ["leaf", leaf, 1], ["uv", uv, 2], ["cnr", cnr, 4], ["tip", tip, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); g.setIndex(idx); g.computeBoundingSphere(); g.boundingSphere.radius += 1.3; return g;
    };
    return { near: build(0), far: build(1) };
  }

  // ---------------------------------------------------------------- drawing it
  // leaves stack up, so a pixel here has to be cheap. it gets one picture and one look at the shadows. clouds, haze, street lights and
  // what the sun does on the way through all get worked out at the corners
  const VERT = `uniform vec2 uRoam; uniform vec3 uCam, uFocus, uSunD, uSunL, uFog, uLMc; uniform float uT, uWind, uFadeR, uNear, uDet, uFogD, uCloud, uPhOn; uniform sampler2D uFar, uLM, uNoise; uniform vec4 uFarB;
varying vec3 vTone, vGlow, vHaze; varying vec2 vUv2; varying vec2 vAir; varying float vKind, vGone;
// clears a path between the camera and the car. on a raised road the trees start down in the ditch, so anything behind you goes from bumper height up. also anything about to be all over the lens when you're down behind the car
float inway(vec3 p) { float n = uNear > 0. ? smoothstep(uNear * .45, uNear, length(p - uCam)) : 1.; vec3 D = uFocus - uCam; float t = clamp(dot(p - uCam, D) / dot(D, D), 0., 1.); if (p.y < uFocus.y + (t < .95 ? .6 : 2.3)) return n; float r = uFadeR * (.35 + .65 * t); return n * smoothstep(r * .45, r, length(p - uCam - D * t)); }
// everything the light does that doesn't need a pixel. w is where, n is which way it faces
void lightUp(vec3 w, vec3 n, float thin) {
  vec3 vd = w - uCam; float d = length(vd.xz); vd = normalize(vd); vAir.x = 1. - exp(-pow(d / uFogD, 2.2)); vHaze = uFog + uSunL * vec3(1., .86, .66) * pow(max(dot(vd, uSunD), 0.), 7.) * .1;
  vAir.y = 1. - uCloud * smoothstep(.44, .62, textureLod(uNoise, (w.xz + uRoam) / 900. + uT * vec2(.0035, .0016), 0.).r);
  vGlow = vec3(0.); vec2 q = (w.xz + n.xz * .9 - uLMc.xy) / (2. * uLMc.z) + .5; if (min(q.x, q.y) > 0. && max(q.x, q.y) < 1.) { vec3 L = textureLod(uLM, q, 0.).rgb * exp(-max(0., w.y - uFocus.y - 1.5) * .4); vGlow = L * vLamp.x / (1. + max(L.r, max(L.g, L.b)) * vLamp.y); }
  vGlow += thin * uSunL * vec3(1.05, 1.15, .55) * (.02 + .24 * pow(max(dot(vd, uSunD), 0.), 3.) + .02 * max(0., dot(n, uSunD)));      // leaves light up when the sun's behind them
}`;
  const FRAG = `varying vec3 vTone, vGlow, vHaze; varying vec2 vUv2; varying vec2 vAir; varying float vKind, vGone;`;
  // amb: how much sky it gets. there's no reflected sky in a shader this cheap, so this makes up for it
  function dress(mat, own, vert, where, color, amb) {
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U, { uDet: D }, own); const flat = THREE.ShaderChunk.shadowmap_vertex.replace("worldPosition + vec4( shadowWorldNormal", "vec4(worldPosition.xyz + uSunD * vSkip, 1.) + vec4( shadowWorldNormal");
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nfloat vSkip = 0.; vec2 vLamp = vec2(1., .28);\n" + VERT + vert).replace("#include <begin_vertex>", "#include <begin_vertex>\n" + where).replace("#include <shadowmap_vertex>", flat);
      sh.fragmentShader = "#undef SHADOWMAP_TYPE_PCF_SOFT\n" + sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uNight, uThin; uniform vec3 uUp; uniform sampler2D uPic, uBark;\n" + FRAG).replace("#include <color_fragment>", color).replace("#include <normal_fragment_begin>", "float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;")
        .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= ${amb}; totalEmissiveRadiance += (diffuseColor.rgb + .004) * vGlow;`)
        .replace("#include <opaque_fragment>", "outgoingLight = mix(outgoingLight * vAir.y, vHaze, vAir.x);\n#include <opaque_fragment>\ngl_FragColor.a = cover;");
    };
    return mat;
  }
  function material() {
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.alphaToCoverage = true; m.customProgramCacheKey = () => "plants";
    return dress(m, { uPic: { value: pics.leaves }, uBark: { value: pics.bark } }, "uniform float uWild; attribute float leaf; attribute vec4 cnr; attribute vec3 tip, iCol;", `
mat3 im = mat3(instanceMatrix); float sc = length(im[0]); vec3 at = instanceMatrix[3].xyz; vec2 gp = at.xz + uRoam; float rnd = fract(gp.x * .137 + gp.y * .211), gone = 1.; vKind = leaf; vUv2 = uv;
{ float gust = uWind * (.35 + 2.6 * pow(max(0., .5 + .5 * sin(gp.x * .031 + gp.y * .017 - uT * .55) * sin(gp.y * .023 - gp.x * .011 - uT * .31)), 2.)), ph = uT * .9 + gp.x * .3 + gp.y * .2, k = min(transformed.y * transformed.y, 40.) * .001 * gust;      // a gust only changes how far things move. put it in the speed and the leaves buzz, worse the longer the game's open
  transformed.xz += vec2(k * .5 + sin(ph) * k, cos(ph * .8) * k);
  if (leaf > 1.5) transformed += sin(uT * 1.9 + position.zxy * 3. + ph) * (.008 + .012 * gust); }
vec3 w = (instanceMatrix * vec4(transformed, 1.)).xyz, wn = normalize(im * normal);
if (cnr.w > .5) {                                // a bunch of leaves. turn it to face you, give or take
  float d = length(at - uCam) / uDet, far = smoothstep(${NEAR}., ${SAME}., d), s = cnr.z < 0. ? mix(1., -cnr.z, far) : cnr.z > 1.5 ? 1. : 1. - smoothstep(cnr.z * .72, cnr.z * .72 + .28, far);
  vec3 to = cameraPosition - w; float l = length(to); s *= inway(w) * smoothstep(.5, 2.2, l); to = normalize(to / l + normalize(im * tip + 1e-4) * length(tip) * .62); vec3 R = normalize(cross(vec3(.02, 1., .013), to)), Up = cross(to, R);
  transformed += (R * cnr.x + Up * cnr.y) * im / sc * s; w += (R * cnr.x + Up * cnr.y) * s * sc; vSkip = 1.1 * sc; }
else if (leaf < 1.5) gone = inway(w); else vSkip = .5;
vGone = gone; float ao = fract(leaf); vec3 tint = iCol;
vec2 fq = (at.xz - uFarB.xy) / uFarB.zw; if (uPhOn > .5 && min(fq.x, fq.y) > 0. && max(fq.x, fq.y) < 1.) tint = mix(tint, vec3(.2, .27, .1) * clamp(textureLod(uFar, fq, 0.).rgb / vec3(.1, .13, .07), .45, 1.9), .55 * (1. - uWild));
if (leaf > 1.5) { tint = mix(tint, tint * vec3(1.5, 1.05, .6), step(.86, rnd) * .5 * fract(rnd * 7.3 + ao * 3.1)); vTone = tint * (.14 + .54 * ao * ao) * mix(vec3(.9, .95, .85), vec3(1.12, 1.04, .95), fract(rnd * 5.1 + ao * 7.7)); }
else vTone = mix(vec3(.3, .25, .2), vec3(.36, .33, .29), rnd) * leaf;
lightUp(w, wn, leaf > 1.5 ? ao : 0.); if (leaf < 1.5) vGlow *= .5;`, `
float cover = 1.;
if (vKind > 1.5) { vec4 t = texture2D(uPic, vUv2); vec2 dx = dFdx(vUv2), dy = dFdy(vUv2); float lod = clamp(.5 * log2(max(dot(dx, dx), dot(dy, dy)) * 1048576. + 1e-4), 0., 4.), a = t.a * (1. + lod * (vUv2.x > .5 && vUv2.y < .5 ? .05 : .15));      // shrinking a picture thins the leaves out, this puts them back
  cover = clamp((a - .5) / max(fwidth(a), .02) + .5, 0., 1.); if (cover < uThin) discard; vec3 c = t.rgb * vec3(2.77, 2.6, 5.4); diffuseColor.rgb = vTone * mix(c * c, c, .35) ; diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.33, .6, .07))), diffuseColor.rgb, .8); }
else { if (vGone < .97 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) > vGone * .9 + .06) discard; float b = texture2D(uBark, vUv2).r * 2.; diffuseColor.rgb = vTone * (.25 + .75 * b * b); }`, "1.9");
  }
  // near and far of each kind, keyed like the ones in render3d.js. inst makes one of its piles
  function init(inst, trees) {
    if (!pics.leaves || !pics.bark) return null; const m = material(), low = {};
    for (const k in trees) { const g = grow(k, trees[k].geometry), near = inst(g.near, m, k === "bush" ? 400 : 240, [["iCol", 3]], false), far = inst(g.far, m, trees[k].max, [["iCol", 3]], false); near.close = true; far.skip = new Uint8Array(far.max); low[k] = { near, far }; }
    return low;
  }
  return { load, init, D, R, dress, pics, NEAR, SAME, SWAP };
})();
