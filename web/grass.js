// grass you can see from the street. it's a patch of little cutouts that stays out in front of the camera, and the graphics chip works
// out where every one goes, so nothing gets sent to it while you drive. each tuft belongs to a spot in the world: it's there or it isn't,
// it never slides, and at the edge of the patch they shrink into the ground instead of blinking out.
// the aerial photo says where there's grass and what color it is, same as it does for the ground (shaders.js). `cut` is a little map of
// everything poured, paved or built around you, drawn from above, so nothing grows through the road.
"use strict";
const GRASS = (() => {
  const G = 0.24, HALF = 64, PX = 512, SIZES = 3;      // meters between the close tufts, the map of what's paved (how far out it goes, how many pixels), and how many patches there are, each one twice as big and half as thick as the last
  const own = { uPic: { value: null }, uCut: { value: null }, uCutC: { value: new THREE.Vector2() }, uAim: { value: new THREE.Vector2() }, uN: { value: 100 }, uNeat: { value: new THREE.Vector4(1e6, 1e6, 1e6, 1e6) } };
  let mesh = null, on = false, rt, eye, hard, soft, key = "";
  const WHERE = `
int n_ = int(uN), id_ = gl_InstanceID % (n_ * n_), lv = gl_InstanceID / (n_ * n_); float big = exp2(float(lv)), g_ = big * ${G}, R = uN * g_ * .5; vec2 mid = uCam.xz + uAim * R * .8, cell = vec2(float(id_ % n_), float(id_ / n_)), c0 = floor(mid / g_) - uN * .5; cell = c0 + mod(cell - c0, uN);      // same spot in the world, whichever way the patch moves
vec2 me = cell + floor(uRoam / g_ + .5); float a1 = h1(me + big * 13.), a2 = h1(me + 31.7 + big), a3 = h1(me + 77.1 + big), a4 = fract(a1 * 7.3 + a3 * 3.1); vec2 at = (cell + vec2(a1, a2)) * g_; float s = 1. - smoothstep(a4 * .5 + .3, a4 * .5 + .5, length(at - mid) / R);      // they give out one here and one there, so there's no line where they stop
if (lv > 0) { R *= .5; s *= smoothstep(a4 * .5 + .3, a4 * .5 + .5, length(at - uCam.xz - uAim * R * .8) / R); }      // the big ones stay out of where the small ones are
vec2 cu = (at - uCutC) / ${2 * HALF}. * vec2(1., -1.) + .5; vec4 ct = textureLod(uCut, cu, 0.); float e = .42 / ${2 * HALF}., edge = max(max(textureLod(uCut, cu + vec2(e, 0.), 0.).r, textureLod(uCut, cu - vec2(e, 0.), 0.).r), max(textureLod(uCut, cu + vec2(0., e), 0.).r, textureLod(uCut, cu - vec2(0., e), 0.).r));
s *= step(ct.r, .02) * step(max(abs(cu.x - .5), abs(cu.y - .5)), .49);
vec3 col = vec3(.075, .105, .032); vec4 w_ = vec4(at + uRoam, 0., 0.), nA = textureLod(uNoise, w_.xy / 310., 0.), nB = textureLod(uNoise, w_.xy / 47., 0.), nC = textureLod(uNoise, w_.xy / 5.3, 0.), nE = textureLod(uNoise, w_.xy / 1.7, 0.); vec2 fq = (at - uFarB.xy) / uFarB.zw;
if (uPhOn > .5 && min(fq.x, fq.y) > 0. && max(fq.x, fq.y) < 1.) {
  vec3 p = textureLod(uFar, fq, 0.).rgb; vec2 a = at - uPhR.xy, b = uPhR.zw - at; float k = smoothstep(4., 60., min(min(a.x, a.y), min(b.x, b.y))); vec4 q = textureLod(uPh, (at - uFarB.xy) / uPhS, 0.); p = calm(mix(p, q.rgb, k * q.a)); float hi = max(p.r, max(p.g, p.b)) + .004;
  float veg = max(smoothstep(.0, .12, p.g / (max(p.r, p.b) + .004) - 1.), smoothstep(.2, .42, (p.r - p.b) / hi)); veg = max(veg, step(.001, ct.g)); s *= max(uWild, smoothstep(.42, .62, veg + (nC.r - .5) * .16));
  col = lawn(w_.xy, p, step(.001, ct.g), nA, nB, nC, nE); }
else if (textureLod(uUrban, (at - uUrbanB.xy) / uUrbanB.zw, 0.).r > .5 && ct.g < .001) s *= uWild;
if (uWild > 0.) col = mix(col, lawn(w_.xy, WOODS, 0., nA, nB, nC, nE), uWild);      // same as the dirt does out there
// who mows here. along mlk somebody does it twice a week. other places it gets away from them, mostly up against things
vec2 na = uNeat.xy, nd = uNeat.zw - na; float neat = 1. - smoothstep(15., 22., length(at - na - nd * clamp(dot(at - na, nd) / max(dot(nd, nd), .01), 0., 1.)));
float wild = smoothstep(.55, .72, nB.g * .6 + nC.b * .4 + (a3 - .5) * .12) * (1. - neat), weed = step(.86 - wild * .5 - step(.02, edge) * .22, a3) * step(.02, wild + step(.02, edge) * (1. - neat));
weed *= step(big, 1.5); float tall = mix(mix(.17, .09, neat) * (.75 + .5 * a1) * (1. + .5 * step(.02, edge) * (1. - neat)), .19 + .2 * a2 * a1 + .1 * wild, weed), wide = mix(.115, .17, weed) * (.8 + .5 * a2);
wide *= big; tall *= .8 + .2 * big; tall *= s; wide *= step(.001, s);
float an = a2 * 6.2832; vec2 dir = vec2(cos(an), sin(an)), px = position.xy; float gust = uWind * (.35 + 2.6 * pow(max(0., .5 + .5 * sin(w_.x * .031 + w_.y * .017 - uT * .55) * sin(w_.y * .023 - w_.x * .011 - uT * .31)), 2.));
vec2 lean = vec2(-dir.y, dir.x) * (a1 - .5) * .7 + vec2(.10 + .16 * gust * (.6 + .4 * sin(uT * 2.3 + at.x * .9 + at.y * .6)), .05 * sin(uT * 1.7 + at.y)); float base = max(-.045, ct.g);
transformed = vec3(at.x + dir.x * px.x * wide + lean.x * px.y * tall, base - .012 + px.y * tall, at.y + dir.y * px.x * wide + lean.y * px.y * tall);
vUv2 = vec2((floor(a1 * 8.) + .5 + px.x * .47 * (a3 < .5 ? -1. : 1.)) / 8., (weed > .5 ? .004 : .504) + px.y * .49); vKind = px.y; vGone = 1.; float calm_ = smoothstep(12., 45., length(at - uCam.xz)); vTone = col * mix(mix(.93, 1.07, a3) * mix(.86, 1.3, px.y), 1.05, calm_ * .85); vTone = mix(vTone, vTone * vec3(1.35, 1.1, .75), step(.93, a1) * .5 * (1. - calm_)) * (1. - mix(.42, .3, uNight) * uWet);
vNormal = normalize((viewMatrix * vec4(vec3(0., 1., 0.) + vec3(uSunD.x, 0., uSunD.z) * .13, 0.)).xyz);      // a low sun hits blades more than it hits flat dirt
vLamp = vec2(.72, .9);      // same as the ground takes a street light. any more and the blades glow and the dirt doesn't
lightUp(vec3(at.x, base, at.y), vec3(0., 1., 0.), px.y * .2);`;
  const COLOR = `
vec4 t = texture2D(uPic, vUv2); float cover = clamp((t.a - .45) / max(fwidth(t.a), .02) + .5, 0., 1.); if (cover < uThin) discard;
diffuseColor.rgb = vTone * mix(vec3(1.), t.rgb * vec3(2.9, 2.6, 5.4), .4);`;
  function init(scene) {
    if (!PLANTS.pics.turf) return; own.uPic.value = PLANTS.pics.turf;
    rt = new THREE.WebGLRenderTarget(PX, PX, { type: THREE.HalfFloatType, depthBuffer: false }); own.uCut.value = rt.texture; eye = new THREE.OrthographicCamera(-HALF, HALF, HALF, -HALF, 1, 400); eye.up.set(0, 0, -1);
    const flat = (mask, frag) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: "varying float y; void main() { vec4 w = modelMatrix * vec4(position, 1.); y = w.y; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: "varying float y; void main() { gl_FragColor = " + frag + "; }" });
    hard = flat(0, "vec4(1., 0., 0., 1.)"); soft = flat(1, "vec4(0., max(y, .002), 0., 1.)");
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.alphaToCoverage = true; m.customProgramCacheKey = () => "grass";
    PLANTS.dress(m, own, "uniform sampler2D uCut, uPh, uUrban; uniform vec2 uCutC, uAim; uniform float uWet, uNight, uWild; uniform float uN, uPhS; uniform vec4 uNeat, uPhR, uUrbanB; float h1(vec2 p) { p = fract(p * vec2(.12334, .45621)); p += dot(p, p + 45.32); return fract(p.x * p.y); }" + LAWN, WHERE, COLOR, 'vec3(1.); reflectedLight.indirectDiffuse += diffuseColor.rgb * uUp');
    mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; scene.add(mesh);
  }
  // what's paved, and how high the ground is where it isn't flat. only gets redrawn when you've gone a ways or a new block shows up
  function survey(renderer, scene, x, y) {
    const cx = Math.round(x / 9) * 9, cy = Math.round(y / 9) * 9, k = cx + "," + cy + "," + WORLD.version; if (k === key) return; key = k; own.uCutC.value.set(cx, cy);
    let best = 40; own.uNeat.value.set(1e6, 1e6, 1e6, 1e6); for (const c of WORLD.near(cx, cy, 60, true)) for (const s of c.segs) if (s.r.nice) { const d = Math.sqrt(segDist2(cx, cy, s.ax, s.ay, s.bx, s.by)); if (d < best) { best = d; own.uNeat.value.set(s.ax, s.ay, s.bx, s.by); } }
    eye.position.set(cx, 300, cy); eye.lookAt(cx, 0, cy); eye.updateMatrixWorld(); const bg = scene.environment, auto = renderer.shadowMap.autoUpdate, clear = renderer.autoClear; scene.environment = null; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); renderer.setClearColor(0, 1); renderer.autoClear = false; renderer.clear();
    for (const [n, m] of [[2, hard], [3, soft]]) { eye.layers.set(n); scene.overrideMaterial = m; renderer.render(scene, eye); } scene.overrideMaterial = null; scene.environment = bg; renderer.shadowMap.autoUpdate = auto; renderer.autoClear = clear;
  }
  const F = new THREE.Vector3();
  function draw(renderer, scene, camera, low, px) {
    if (!mesh) return; mesh.visible = on = low && !this.off; if (!on) return; const n = px >= 1 ? 150 : px <= 0.6 ? 56 : env.camMode === 4 ? 71 : 97; camera.getWorldDirection(F); const l = Math.hypot(F.x, F.z) || 1; own.uN.value = n; own.uAim.value.set(F.x / l, F.z / l); mesh.geometry.instanceCount = n * n * SIZES;
    const mx = camera.position.x + F.x / l * 38, my = camera.position.z + F.z / l * 38; survey(renderer, scene, mx, my);
  }
  return { init, draw, HARD: m => !/^(lawn|bank|decal|stain|paint|sign|sign2|blade|bladeTop|tarp)$/.test(m), SOFT: m => m === "lawn" || m === "bank", hide(v) { if (mesh) mesh.visible = !v && on; }, get mesh() { return mesh; } };
})();
