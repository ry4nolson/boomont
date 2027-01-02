// three.js renderer: camera, sun and moon, the light map, shadows, bloom, and everything that moves.
// game positions are 2d map meters (x east, y south, z up). three's axes are X = x, Y = z, Z = y.
"use strict";
let camX = 0, camY = 0, scale = 5, zoomMul = 1, shake = 0, camYaw = 0, camBase = 0;      // camBase is which way you're headed, camYaw is where the camera really points
const look = { yaw: 0, p: 0, t: 9, wait: 1, k: 1, px: 0, py: 0, mx: 0, my: 0, s: 0, z: 1 };       // the free look: how far around, how far up or down, how long since you touched it
const env = { hour: 10, wet: 0, rain: 0, cloud: 0.25, target: 0, flash: 0, sepia: 0, grey: 0, hurt: 0, frozen: false, forced: null };

const R3 = (() => {
  let FOV = 58;                                  // how hard buildings lean away from the middle of the screen. 45 is mild, 75 is a lot
  let renderer, scene, camera, sun, sunN, nearby, hemi, sky, skyMat, envs = [], sigArms = [];
  let hdr, bloomA = [], bloomB = [], lmT, fsQuad, fsScene, fsCam, matComp, matOcc, matOB, matRay, occA, occB, rayT, matDown, matUp, lmScene, lmMesh, rainMesh;
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Eu = new THREE.Euler(0, 0, 0, "YXZ"), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  const veh = {}, vehNear = {}, vehGlass = {}, vehLoose = {}, vehRuff = {}, nearRuff = {}, vehTodo = [], trees = {}, props = {}; let low = null, lateCars, peds, cutPaint, folk, fence, under, fenceT = 0, heli, rotor, marker, beam;
  // what we don't make the chip do (README, "staying fast"). ?stress=chip flips these to see what each one's worth, nothing else touches them
  // depth: three.js copies out how far away every pixel is, every frame. only contact shadows ever look at it. thin: the shadow picture in 16 bits, a dot's still 1 cm deep
  // edges: smooth them out of the finished picture and not with msaa. on for powervr phones, ?edges turns it on anywhere and ?edges=off turns it off
  const cheap = /[?&]edges=off\b/.test(location.search) ? false : FIT.power || FIT.tiny || /[?&]edges\b/.test(location.search), thrift = { depth: true, thin: true, small: false, rest: false, dark: false, smooth: !cheap, edges: cheap, calm: true, owe: 3, again: 0, last: 0, brakes: FIT.small < 2 };      // brakes: red on the street behind a car in broad daylight. you can barely see it, and it's the only thing that keeps the light map going all day, so old ipads skip it
  let Wd = 0, Hd = 0, pr = 1, quality = { px: 1, shadow: 2048, bloom: true };

  // ---------------------------------------------------------------- time of day
  // hour, sun color, sun strength, sky light, ground light, ambient strength, sky top, horizon, exposure, tint, saturation
  const DAY = [
    [0,    [0.42, 0.52, 0.8], 0.42, [0.19, 0.225, 0.34], [0.085, 0.08, 0.085], 0.72, [0.006, 0.01, 0.03],  [0.03, 0.04, 0.085], 1.5, [0.96, 1.0, 1.08], 1.02],
    [4.5,  [0.42, 0.52, 0.8], 0.4,  [0.19, 0.225, 0.34], [0.085, 0.08, 0.085], 0.72, [0.008, 0.013, 0.04],   [0.04, 0.045, 0.095], 1.5, [0.97, 1.0, 1.08], 1.02],
    [5.2,  [0.42, 0.52, 0.8], 0.14,  [0.24, 0.27, 0.41], [0.11, 0.1, 0.105], 0.84, [0.022, 0.038, 0.12],   [0.2, 0.125, 0.17], 1.4, [0.99, 1.0, 1.05], 1.03],
    [5.7,  [0.42, 0.52, 0.8], 0,  [0.31, 0.34, 0.49], [0.16, 0.135, 0.13], 2.4, [0.045, 0.08, 0.22],   [0.48, 0.25, 0.22], 1.28, [1.01, 1.0, 1.0], 1.04],
    [5.9,  [1.0, 0.42, 0.22], 0,  [0.34, 0.37, 0.52], [0.18, 0.15, 0.135], 2.9, [0.055, 0.1, 0.27],   [0.6, 0.31, 0.24], 1.23, [1.02, 1.0, 0.98], 1.045],
    [6.5,  [1.0, 0.56, 0.3],   2.1,  [0.44, 0.49, 0.64], [0.24, 0.2, 0.17], 2.4, [0.09, 0.17, 0.4],     [0.9, 0.46, 0.3],   1.14, [1.03, 1.01, 0.95], 1.05],
    [8.2,  [1.0, 0.87, 0.68],  4.3,  [0.6, 0.73, 0.95], [0.32, 0.3, 0.2],  0.9,  [0.12, 0.29, 0.72],     [0.5, 0.66, 0.88],  1.24, [1.02, 1.0, 0.97], 1.1],
    [13,   [1.0, 0.95, 0.85],  5.2,  [0.62, 0.78, 1.0],   [0.36, 0.34, 0.24], 0.8, [0.09, 0.26, 0.74],    [0.46, 0.64, 0.9],  1.14, [1.02, 1.0, 0.97], 1.12],
    [18,   [1.0, 0.83, 0.6],  5.1,  [0.58, 0.7, 0.93],   [0.34, 0.3, 0.2],  0.78,  [0.11, 0.26, 0.66],    [0.6, 0.66, 0.76],   1.24, [1.04, 1.0, 0.95], 1.12],
    [19.5, [1.0, 0.6, 0.31],    4.4,  [0.52, 0.56, 0.72],  [0.34, 0.25, 0.19], 1.0, [0.12, 0.16, 0.4],     [1.0, 0.5, 0.28],  1.6,  [1.05, 1.02, 0.93], 1.08],
    [20.3, [1.0, 0.36, 0.17],    0,  [0.42, 0.42, 0.58],  [0.24, 0.18, 0.16], 2.8, [0.065, 0.095, 0.29],     [0.72, 0.32, 0.22],  1.58,  [1.03, 1.01, 0.97], 1.07],
    [20.5, [0.42, 0.52, 0.8],    0,  [0.37, 0.38, 0.54],  [0.2, 0.155, 0.145], 2.3, [0.052, 0.078, 0.245],     [0.56, 0.255, 0.2],  1.56,  [1.02, 1.0, 0.99], 1.06],
    [21,   [0.42, 0.52, 0.8],  0.12,  [0.26, 0.29, 0.44],  [0.12, 0.105, 0.11], 0.84, [0.024, 0.038, 0.13],   [0.2, 0.12, 0.155], 1.52, [0.99, 1.0, 1.04], 1.05],
    [21.7, [0.42, 0.52, 0.8], 0.4,  [0.19, 0.225, 0.34], [0.085, 0.08, 0.085], 0.72, [0.008, 0.013, 0.04], [0.045, 0.045, 0.1], 1.5, [0.97, 1.0, 1.08], 1.04],
    [24,   [0.42, 0.52, 0.8], 0.42, [0.19, 0.225, 0.34], [0.085, 0.08, 0.085], 0.72, [0.006, 0.01, 0.03],  [0.03, 0.04, 0.085], 1.5, [0.96, 1.0, 1.08], 1.02],
  ];
  // the sun's down to nothing at 5.8 and 20.4, and that's when it trades places with the moon. so shadows never jump
  const UP = 5.8, DOWN = 20.4;
  // how dark it is, 0 to 1. lamps, windows, headlights and stars all go by this one
  const DARK = [[0, 1], [4.5, 1], [5.2, 0.8], [5.9, 0.4], [6.7, 0], [19.6, 0], [20.4, 0.36], [21, 0.78], [21.6, 1], [24, 1]];
  // the glow in the sky around the sun, and after dark the moon. it hangs on a while after the sun's gone
  const MOON = [0.055, 0.068, 0.105], GLOW = [[0, MOON], [4.4, MOON], [5.1, [0, 0, 0]], [5.9, [0.45, 0.18, 0.09]], [6.5, [0.7, 0.39, 0.21]], [8.2, [1.34, 1.17, 0.91]], [13, [1.63, 1.54, 1.38]], [18, [1.59, 1.32, 0.96]], [19.5, [1.38, 0.83, 0.43]], [20.3, [1.05, 0.42, 0.18]], [21, [0, 0, 0]], [21.7, MOON], [24, MOON]];
  // real seconds in an hour. the day's long, dusk takes its time, and the middle of the night goes by quick. adds up to about 21 minutes
  const secs = h => h > 6.5 && h < 19.4 ? 60 : h > 21.7 || h < 4.5 ? 40 : 50;
  // which of the five reflections it's going by (envs), and how it gets from one to the next
  const ROOM = [[0, 0], [4.6, 0], [6.4, 1], [8.4, 1], [10.4, 2], [15, 2], [17.8, 3], [19.5, 3], [21.4, 0], [24, 0]];
  const mix_ = (a, b, t) => Array.isArray(a) ? a.map((q, j) => lerp(q, b[j], t)) : lerp(a, b, t), spot = (T, h) => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < h) i++; return [T[i], T[i + 1], (h - T[i][0]) / (T[i + 1][0] - T[i][0])]; }, at = (T, h) => { const [a, b, t] = spot(T, h); return mix_(a[1], b[1], t); };
  function dayAt(h) { const [a, b, t] = spot(DAY, h); return a.map((v, k) => mix_(v, b[k], t)); }
  const darkAt = (h, over = 0) => at(DARK, h > 12 ? Math.min(24, h + over * 0.3) : Math.max(0, h - over * 0.3));      // clouds bring it on a little sooner
  const arc = (h, low) => { const a = (h - 5.9) / 14.3 * Math.PI, el = Math.max(low, Math.sin(a) * 1.02); return new THREE.Vector3(Math.cos(a) * 1.1, el * 1.15, 0.42).normalize(); }, moon = () => new THREE.Vector3(-0.45, 0.8, 0.35).normalize();
  // where the light comes from. it never gets lower than this, or one mailbox shades the whole block
  const sunDir = h => h > UP && h < DOWN ? arc(h, 0.3) : moon();
  // where you see it in the sky. that one does go all the way down
  const sunSeen = h => h > 5.1 && h < 21 ? arc(h, -1) : moon();

  // ---------------------------------------------------------------- lights drawn from above into one texture
  const LMAX = 900; let ln = 0, lPos, lCol, lDir, lCut; const OPEN = [1, 1, 1, 1];
  // type 0 is a round pool with the lamp `a` meters up, 1 is a headlight pointing along angle a, 2 is a tail light, 3 is a reflection stretched `cut[0]` times along a
  function light(x, y, r, cr, cg, cb, type = 0, a = 0, cut = OPEN) { if (ln >= LMAX) return; const i = ln++; lPos.setXYZ(i, x, y, r); lCol.setXYZ(i, cr, cg, cb); lDir.setXY(i, type, a); lCut.setXYZW(i, cut[0], cut[1], cut[2], cut[3]); }
  // on a wet street you see every light twice, and the second one slides as you drive. it sits where the bounce lines up with the camera
  // rough pavement smears it toward you, more the flatter you're looking at it. far off ones fade out, they only ever looked like spots
  const smear = [1, 1, 1, 1];
  function shine(x, y, z, r, cr, cg, cb, k) { if (env.wet < 0.1 || U.uMirK.value.x > 0.5) return; const H = Math.max(4, camera.position.y), dx = camera.position.x - x, dy = camera.position.z - y, t = z / (z + H), f = Math.hypot(dx, dy) / (z + H), w = k * env.wet * clamp((5.5 - f) / 3, 0, 1); if (w <= 0) return; smear[0] = 1 + f * 1.5; light(x + dx * t, y + dy * t, r, cr * w, cg * w, cb * w, 3, Math.atan2(dx, -dy), smear); }
  // how far each quarter of a headlight beam gets before it hits a wall. looked up a few times a second, not every frame
  function beamCut(a) {
    if (a.cut && a.cutT > U.uT.value && a.cutT < U.uT.value + 1) return a.cut; a.cutT = U.uT.value + 0.08 + Math.random() * 0.05; const c = a.cut || (a.cut = [1, 1, 1, 1]), fx = Math.sin(a.a), fy = -Math.cos(a.a), L = a.len / 2, R = 34;
    for (let k = 0; k < 4; k++) { c[k] = 1; if ((a.z || 0) > 3) continue; const e = (k - 1.5) * 0.5; for (let d = 0.5; d < 26; d += d < 8 ? 1 : 2) { const s = e * (0.16 + 0.84 * d / R) * R * 0.42; if (buildingAt(a.x + fx * (L + d) - fy * s, a.y + fy * (L + d) + fx * s)) { c[k] = d / R; break; } } }
    return c;
  }
  // ---------------------------------------------------------------- how tall everything around you is, drawn from above
  // the ground and the walls use it to know how much sky they can see, and street lights use it to stop at buildings
  const uTrace = { value: 1 }; let htT, htM, htKey = "", htT0 = -9;
  function initHeights() {
    htT = new THREE.WebGLRenderTarget(768, 768, { type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); U.uHt.value = htT.texture;
    htM = new THREE.ShaderMaterial({ uniforms: { uHtB: U.uHtB }, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: "uniform vec4 uHtB; varying vec2 h; void main() { vec4 w = vec4(position, 1.); float tree = 0.;\n#ifdef USE_INSTANCING\nw = instanceMatrix * w; tree = 1.;\n#endif\nw = modelMatrix * w; h = vec2(w.y * (tree > .5 ? .82 : 1.), tree > .5 ? 0. : w.y); gl_Position = vec4((w.xz - uHtB.xy) / uHtB.z, 0., 1.); }", fragmentShader: "varying vec2 h; void main() { gl_FragColor = vec4(max(h, 0.), 0., 1.); }" });
  }
  function heights(cx, cy, half) {
    if (quality.sky === false) { U.uHtB.value.w = 0; return; }
    half = Math.ceil(half / 40) * 40; const st = half * 0.2, k = Math.round(cx / st) + "," + Math.round(cy / st) + "," + half, t = U.uT.value; if (k + "," + WORLD.version === htKey || (k === htKey.slice(0, k.length) && Math.abs(t - htT0) < 0.4)) return; htKey = k + "," + WORLD.version; htT0 = t;
    U.uHtB.value.set(Math.round(cx / st) * st, Math.round(cy / st) * st, half, 1);
    camera.layers.set(1); const bg = scene.environment; scene.environment = null; scene.overrideMaterial = htM; const sh = renderer.shadowMap.enabled; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(htT); renderer.setClearColor(0, 1); renderer.autoClear = true; U.uHt.value = null; for (const t in trees) if (trees[t].src) sift(trees[t], 1); renderer.render(scene, camera); for (const t in trees) if (trees[t].src) sift(trees[t]);      // this one looks down on all of them
    U.uHt.value = htT.texture; scene.overrideMaterial = null; scene.environment = bg; renderer.shadowMap.autoUpdate = true; camera.layers.set(0); camera.layers.enable(5);      // 5 is far off stuff the car mirrors skip
  }
  // ---------------------------------------------------------------- the wet street
  // everything on layer 4 (walls, signs, cars, lamps, sky) drawn again from under the road, small, into one picture. the road shader lays it down.
  // no trees, people, ground or shadows, and nothing far off. quality.wet is how much smaller than the screen, 0 is off, and then shine() does it the cheap way
  const wetCam = new THREE.PerspectiveCamera(), wetF = new THREE.Vector3(), wetU = new THREE.Vector3(); let wetT = null, wetRest = false;
  function wetStart(focus, lo) {
    wetY = Math.max((focus.z || 0) + 0.1, FLOOD.y); wetOn = !!quality.wet && FIT.small < 2 && (env.wet > 0.02 || FLOOD.on) && (!env.cine || FLOOD.on); U.uMirK.value.set(wetOn ? 1 : 0, lo, quality.wet === 2 ? 1.2 : 0.4, wetY); if (!wetOn) return;
    const w = Math.max(2, Math.round(Wd * pr / quality.wet)), h = Math.max(2, Math.round(Hd * pr / quality.wet)); if (!wetT || wetT.width !== w || wetT.height !== h) { if (wetT) wetT.dispose(); wetT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); U.uMir.value = wetT.texture; }
  }
  function wetDraw(mirror) {
    if (!wetOn) return; if (COCKPIT.on) { if (mirror || wetRest) { wetRest = false; return; } wetRest = quality.mir !== 2; }      // the driver's seat has the least room to spare, so it takes turns with the mirrors there
    const e = camera.matrixWorld.elements, c = wetCam; c.position.set(camera.position.x, 2 * wetY - camera.position.y, camera.position.z); c.up.set(e[4], -e[5], e[6]); c.lookAt(wetF.set(c.position.x - e[8], c.position.y + e[9], c.position.z - e[10])); c.fov = camera.fov; c.aspect = camera.aspect; c.near = 0.5; c.far = quality.wet === 2 && !COCKPIT.on ? 350 : 200; c.updateProjectionMatrix(); c.updateMatrixWorld(); c.layers.set(4);
    U.uMirM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const vis = sky.visible, cam = U.uCam.value, r = U.uFadeR.value, au = renderer.shadowMap.autoUpdate, mir = U.uMir.value; sky.visible = true; cam.copy(c.position); U.uFadeR.value = 0.01; U.uMir.value = null; renderer.shadowMap.autoUpdate = false; pC.m.uniforms.uPxH.value = c.projectionMatrix.elements[5] * wetT.height / 2;
    for (const l of [veh, vehNear, vehRuff, nearRuff]) for (const t in l) if (l[t] && !l[t].wet) { l[t].wet = true; l[t].layers.enable(4); wetPile.push(l[t]); } mirE.setFromProjectionMatrix(M4.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); for (const m of wetPile) sift(m, false, true);      // it can see tall things you can't
    renderer.autoClear = true; renderer.setRenderTarget(wetT); renderer.render(scene, c); if (thrift.depth) toss("DEPTH_ATTACHMENT");
    for (const m of wetPile) sift(m); sky.visible = vis; cam.copy(camera.position); U.uFadeR.value = r; U.uMir.value = mir; renderer.shadowMap.autoUpdate = au;
  }
  const wetPile = [];
  function initLights() {
    lmT = new THREE.WebGLMultipleRenderTargets(768, 768, 2, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); U.uLM.value = lmT.texture[0]; U.uLD.value = lmT.texture[1];      // how much light, and where it's coming from
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    const at = (n, s) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(LMAX * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; };
    lPos = at("iP", 3); lCol = at("iC", 3); lDir = at("iD", 2); lCut = at("iK", 4);
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uLMc: U.uLMc, uHt: U.uHt, uHtB: U.uHtB, uTr: uTrace }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide,
      vertexShader: `attribute vec3 iP, iC; attribute vec2 iD; attribute vec4 iK; uniform vec3 uLMc; varying vec2 q, wp; varying vec3 c, lp; varying vec4 cut; varying float t, rad;
        void main() { q = position.xy; c = iC; cut = iK; t = iD.x; vec2 p = q * iP.z; if (t > .5) { p = t > 2.5 ? vec2(q.x, -mix(q.y, q.y * .8 + .2, min(1., iK.x - 1.)) * iK.x) * iP.z * (mix(.6, .3, min(1., (iK.x - 1.) / 3.)) + .012 * max(0., iK.x - 4.)) : vec2(q.x * iP.z * (t > 1.5 ? .9 : .42), -(q.y * .5 + .5) * iP.z); float s = sin(iD.y), k = cos(iD.y); p = vec2(p.x * k - p.y * s, p.x * s + p.y * k); }
          wp = iP.xy + p; lp = vec3(iP.xy, iD.x > .5 ? 0. : max(iD.y, 2.4)); rad = iP.z; gl_Position = vec4((wp - uLMc.xy) / uLMc.z, 0., 1.); }`,
      fragmentShader: `layout(location = 0) out vec4 oL; layout(location = 1) out vec4 oD; varying vec2 q, wp; varying vec3 c, lp; varying float t, rad; varying vec4 cut; uniform sampler2D uHt; uniform vec4 uHtB; uniform float uTr;
        void main() { float v;
          if (t > 2.5) { float d = dot(q, q); v = max(0., 1. - d); v *= v * exp(-d * 4.); }
          else if (t > 1.5) { vec2 m = vec2(q.x * .9, q.y * .5 + .5); float a = atan(m.x, m.y + .03); v = exp(-a * a * 1.6) * smoothstep(0., .12, m.y) * (1. - m.y) * (1. - m.y) / (1. + m.y * m.y * 14.) * smoothstep(1., .5, abs(q.x)); }
          // a low beam: a hot stripe down the lane, a dim wide spill, a dark gap under the bumper, and it reaches farther on the right so it stays out of people's eyes
          else if (t > .5) { float y = q.y * .5 + .5, w = .16 + y * .84, m = y * rad, a = atan(q.x * rad * .42, m + .5), kick = smoothstep(-.03, .12, a);
            v = (exp(-a * a * 30.) * 1.3 + exp(-(a - .06) * (a - .06) / .0081) * .22 + exp(-a * a * 5.) * .3) * smoothstep(.3, 3.6, m) / (1. + pow(m / 13., 2.)) * smoothstep(.8 + .2 * kick, .3 + .15 * kick, y) * smoothstep(1., .7, abs(q.x)) * 1.7; float s = q.x / w, k = s < -.5 ? cut.x : s < 0. ? cut.y : s < .5 ? cut.z : cut.w; v *= 1. - smoothstep(k, k + .02, y); } else { float d = dot(q, q); v = max(0., 1. - d); v = v * v * (.05 + 1.2 * pow(1. + d * clamp(rad * rad / (lp.z * lp.z), 4., 12.), -1.5));
          // walk from the pavement up to the lamp. a building in the way means no light
          if (uTr > .5 && uHtB.w > .5 && rad > 6. && v > .004) { float b = 0.; for (int i = 0; i < 7; i++) { float k = (float(i) + .4) / 7.; vec2 p = mix(wp, lp.xy, k); float h = textureLod(uHt, (p - uHtB.xy) / (2. * uHtB.z) + .5, 0.).g; b = max(b, smoothstep(.2, 1.6, h - lp.z * k)); } v *= 1. - b * .93; } }
          float w = t > 2.5 ? 0. : dot(c, vec3(.3, .5, .2)) * v; oL = vec4(c * v, 1.); oD = vec4(lp.xy - wp, t > .5 ? .75 : lp.z, 1.) * w; }` });
    lmMesh = new THREE.Mesh(g, m); lmMesh.frustumCulled = false; lmScene = new THREE.Scene(); lmScene.add(lmMesh);
  }

  // ---------------------------------------------------------------- particles: smoke, sparks, fire, water, and glow sprites
  const PMAX = 1700, parts = []; let pnA = 0, pnB = 0, pnC = 0, pA, pB, pC, wetOn = false, wetY = 0;
  // o: {x,y,z, vx,vy,vz, life, size, grow, r,g,b, a, drag, grav, add}
  // the shader fades these when they're right up on the camera, or one gun going off next to it whites out the screen
  // everything that's loose in the air and every tire mark, moved over. roam.js
  function slide(dx, dy) { lastX += dx; lastY += dy; for (const p of parts) { p.x += dx; p.y += dy; } const P = dp.array; for (let i = 0; i < P.length; i += 3) if (P[i] || P[i + 2]) { P[i] += dx; P[i + 2] += dy; } if (dTop) { dLo = 0; dHi = dTop; } }
  function puff(o) { if (parts.length > 1100) parts.shift(); o.t = 0; o.rot = Math.random() * 7; parts.push(o); }
  // a light you can look at: a small hot lens and a faint halo around it. size is how far the halo gets, the lens is about a seventh of that
  function glow(x, y, z, size, r, g, b) { pushP(pB, pnB, x, z, y, size, r, g, b, 1, 2); pnB++; if (wetOn) upside(x, y, z, size, r, g, b); }
  // the one in the wet street. way brighter than it looks straight on, because a real lamp is, and only the reflection has room for it
  function upside(x, y, z, size, r, g, b) { pushP(pC, pnC, x, z, y, size * 1.8, r * 4.5, g * 4.5, b * 4.5, 1, 2); pnC++; }
  // the same, for a lamp that points somewhere (dx, dy, dz). most of them you can't see from behind or from on top. low is what's left when you're not in front of it
  function aim(x, y, z, size, r, g, b, dx, dy, dz, low = 0, kind = 2) { const ex = camera.position.x - x, ey = camera.position.z - y, ez = camera.position.y - z, c = (ex * dx + ey * dy + ez * dz) / (Math.hypot(ex, ey, ez) || 1), face = c => Math.max(low, Math.min(1, c * 1.5 + 0.1)), k = face(c); if (k > 0.01) { pushP(pB, pnB, x, z, y, size, r * k, g * k, b * k, 1, kind); pnB++; }
    if (wetOn) { const e = 2 * wetY - camera.position.y - z, q = face((ex * dx + ey * dy + e * dz) / (Math.hypot(ex, ey, e) || 1)); if (q > 0.01) upside(x, y, z, size, r * q, g * q, b * q); } }      // seen from down in the puddle, a street light points right at you
  // a lamp on a car. the lamp's already part of the car and lit, so up close this is only the light around it, no ball on top. far off it turns back into a dot, or you'd lose it.
  // q is one of the ones in bulbs.js, m and i are the car it's on, so it leans, bounces and comes off with the rest of it. way is 1 for ones that face forward, -1 back, 0 all around
  function bulb(m, i, a, q, way, size, r, g, b, low = 0) {
    if (q.zone && (a.gone_ || 0) >> (q.zone - 1) & 1) return; const e = m.instanceMatrix.array, o = i * 16, X = e[o] * q.x + e[o + 4] * q.y + e[o + 8] * q.z + e[o + 12], Y = e[o + 1] * q.x + e[o + 5] * q.y + e[o + 9] * q.z + e[o + 13], Z = e[o + 2] * q.x + e[o + 6] * q.y + e[o + 10] * q.z + e[o + 14];
    aim(X, Z, Y, size, r, g, b, -e[o + 8] * way, -e[o + 10] * way, -e[o + 9] * way, way ? low : 1, 2.4);
  }
  // a soft patch of lit up air
  function haze(x, y, z, size, r, g, b) { pushP(pB, pnB, x, z, y, size, r, g, b, 1, 3); pnB++; }
  function pushP(P, i, X, Y, Z, s, r, g, b, a, kind) { if (i >= PMAX) return; P.p.setXYZW(i, X, Y, Z, s); P.c.setXYZW(i, r, g, b, a); P.k.setX(i, kind); }
  function initParticles() {
    const mk = add => {
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
      const at = (n, s) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(PMAX * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; };
      const P = { p: at("iP", 4), c: at("iC", 4), k: at("iK", 1), g };
      const m = new THREE.ShaderMaterial({ uniforms: { uNoise: U.uNoise, uAmb: { value: new THREE.Color(1, 1, 1) }, uPxH: { value: 500 } }, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
        vertexShader: `uniform float uPxH; attribute vec4 iP, iC; attribute float iK; varying vec2 q; varying vec4 c; varying float k; void main() { q = position.xy; c = iC; k = iK; vec4 v = modelViewMatrix * vec4(iP.xyz, 1.); float s = iP.w; float up = .8; if (iK > 1.5 && iK < 2.5) { float m = 7. * max(1., -v.z) / uPxH; if (iK > 2.2) { k = mix(2., 2.4, smoothstep(1., 3., s / m)); up = .3; } if (s < m) { c.rgb *= pow(s / m, 1.2); s = m; } } if (iK < 1.5) c.a *= smoothstep(.5, 2. + s * 2., -v.z); v.xy += q * s; if (iK > 1.5) v.xyz += normalize(-v.xyz) * up; gl_Position = projectionMatrix * v; }`,
        fragmentShader: `uniform sampler2D uNoise; uniform vec3 uAmb; varying vec2 q; varying vec4 c; varying float k; void main() { float d = dot(q, q); if (d > 1.) discard; float a = 1. - d;
          ${add ? "a = k > 2.5 ? a * a * a : k > 1.5 ? smoothstep(.17, .09, sqrt(d)) * (6. - k * 2.5) + .13 * a * a / (1. + d * 70.) : a * a * (.5 + texture2D(uNoise, q * .3 + c.xy).r); gl_FragColor = vec4(c.rgb * a * c.a, 1.);" : "a *= smoothstep(.25, .75, texture2D(uNoise, q * .22 + vec2(c.a, k)).r + a * .45); gl_FragColor = vec4(c.rgb * uAmb, a * c.a);"} }` });
      const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = add ? 11 : 10; scene.add(mesh); P.m = m; P.mesh = mesh; return P;
    };
    pA = mk(false); pB = mk(true); pC = mk(true); pC.mesh.layers.set(4);
  }
  function stepParticles(dt) {
    let n = 0; const shade = lerp(1, 0.3, clamp(UNDER.k, 0, 1));      // dust and smoke are in the shade too when you're under a bridge. without this it looks like a spotlight on the ground behind you
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]; p.t += dt; if (p.t >= p.life) continue; parts[n++] = p;
      if (p.leaf) { p.vx += Math.sin(p.t * 5 + p.rot) * dt * 2.4; p.vy += Math.cos(p.t * 4.1 + p.rot * 2) * dt * 2; if (p.z < 0.2) p.vx = p.vy = p.vz = 0; } const f = Math.exp(-(p.drag || 0) * dt); p.vx *= f; p.vy *= f; p.vz = p.vz * f - (p.grav || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.z < 0.05 && p.grav) { p.z = 0.05; p.vz *= -0.35; p.vx *= 0.6; p.vy *= 0.6; }
      const k = p.t / p.life, a = p.a * (p.add ? 1 - k : Math.min(1, k * 8) * (1 - k)), s = p.size + p.grow * p.t;
      const lit = p.r > 1 ? 1 : shade; if (p.add) pushP(pB, pnB++, p.x, p.z, p.y, s, p.r, p.g, p.b, a, 1); else pushP(pA, pnA++, p.x, p.z, p.y, s, p.r * lit, p.g * lit, p.b * lit, a, i % 7 * 0.13);
    }
    parts.length = n;
  }

  // ---------------------------------------------------------------- tire marks, scorch and blood: a ring of flat quads
  const DMAX = 2600; let dg, dp, dc, di = 0, dLo = DMAX, dHi = 0, dTop = 0;
  function initDecals() {
    dg = new THREE.BufferGeometry(); dp = new THREE.BufferAttribute(new Float32Array(DMAX * 18), 3); dc = new THREE.BufferAttribute(new Float32Array(DMAX * 24), 4); const uv = new Float32Array(DMAX * 12);
    for (let i = 0; i < DMAX; i++) uv.set([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], i * 12);
    dg.setAttribute("position", dp); dg.setAttribute("color", dc); dg.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uNoise: U.uNoise },
      vertexShader: "attribute vec4 color; varying vec4 c; varying vec2 u, w; void main() { c = color; u = uv; w = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: "uniform sampler2D uNoise; varying vec4 c; varying vec2 u, w; void main() { float a = abs(c.a); if (c.a < 0.) { vec2 q = u * 2. - 1.; float n = texture2D(uNoise, w * .09).g; a *= smoothstep(1., .5, length(q) + (n - .5) * .9); } else a *= smoothstep(0., .25, u.y) * smoothstep(1., .75, u.y) * (.6 + .6 * texture2D(uNoise, w * .6).r); if (a < .01) discard; gl_FragColor = vec4(c.rgb, a); }", side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(dg, m); mesh.frustumCulled = false; mesh.renderOrder = 3; scene.add(mesh);
  }
  function quadDecal(q, z, r, g, b, a) { const o = di * 18, P = dp.array, D = dc.array; [0, 1, 2, 0, 2, 3].forEach((k, i) => { P[o + i * 3] = q[k][0]; P[o + i * 3 + 1] = z + 0.155; P[o + i * 3 + 2] = q[k][1]; D.set([r, g, b, a], di * 24 + i * 4); }); dLo = Math.min(dLo, di); dHi = Math.max(dHi, ++di); di %= DMAX; }
  function skid(x0, y0, x1, y1, w, z, a) { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy); if (L < 0.05 || L > 4) return; const nx = -dy / L * w / 2, ny = dx / L * w / 2; quadDecal([[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], z, 0.012, 0.012, 0.013, a); }
  function splat(x, y, r, z, cr, cg, cb, a) { const t = Math.random() * 7, c = Math.cos(t) * r, s = Math.sin(t) * r; quadDecal([[x + c - s, y + s + c], [x - c - s, y - s + c], [x - c + s, y - s - c], [x + c + s, y + s - c]], z, cr, cg, cb, -a); }

  // ---------------------------------------------------------------- instanced things
  function inst(geo, mat, max, attrs, shadow = true) {
    const m = new THREE.InstancedMesh(geo, mat, max); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.count = 0; m.pile = true; m.matrixAutoUpdate = false; m.A = {};
    for (const [n, s] of attrs) { const b = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s); b.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, b); m.A[n] = b; }
    m.max = max; scene.add(m); return m;
  }
  // ---------------------------------------------------------------- only draw what somebody can see
  // these meshes hold everything around you, 360 degrees, and three.js would draw every copy, twice. so each one gets sorted first:
  // copies that can throw a shadow into view, then copies you can only see, and the rest doesn't get drawn or sent to the chip at all.
  // the shadow pass stops after the first bunch
  const eyes = new THREE.Frustum(), mirE = new THREE.Frustum(), moving = [], kids = [], cast_ = [], sx3 = new THREE.Vector3(), sy3 = new THREE.Vector3(), seen = []; let mirOn = false, sunSpan = 0, sunX = 0, sunY = 0, nigh = 0, nighX = 0, nighY = 0, sightN = 0, sightK = "";
  function sight(sd, x, y, span, mirror) {
    eyes.setFromProjectionMatrix(M4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); mirOn = !!mirror; if (mirror) mirE.setFromProjectionMatrix(M4.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse));
    sx3.set(0, 1, 0).cross(sd).normalize(); sy3.copy(sd).cross(sx3); sunX = x * sx3.x + y * sx3.z; sunY = x * sy3.x + y * sy3.z; sunSpan = span + 1; { const p = sunN.target.position; nigh = U.uNighK.value; nighX = p.x * sx3.x + p.y * sx3.y + p.z * sx3.z; nighY = p.x * sy3.x + p.y * sy3.y + p.z * sy3.z; }
    sharp = camera.projectionMatrix.elements[5] * renderer.domElement.height / 2; sharpM = mirror ? mirror.projectionMatrix.elements[5] * 88 : 0;
    const k = camera.matrixWorldInverse.elements.join() + camera.projectionMatrix.elements[0] + "," + camera.projectionMatrix.elements[5] + "," + sunX + "," + sunY + "," + span + "," + nigh + "," + nighX + "," + nighY + LOD.on + LOD.PX; if (k !== sightK) { sightK = k; sightN++; }
  }
  const inside = (f, x, y, z, r) => { for (const p of f.planes) if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < -r) return false; return true; };
  // how many pixels a meter is at one meter off, for you and for the mirrors
  let sharp = 0, sharpM = 0; const pass_ = new Uint8Array(4096), tally = [0, 0, 0];
  // the simpler versions of a pile, out of lod.js. each one's a pile of its own that borrows the big one's points. leaves are cut out of a
  // picture, and those already come in near and far (plants.js). anything small enough isn't worth it
  function simple(m) {
    const g = m.geometry; if (m.lod !== undefined && m.lodOf === g) return m.lod; if (m.lod) for (const f of m.lod) if (f) { scene.remove(f); f.dispose(); } m.lod = null; m.lodOf = g; const A = g.attributes, tris = (g.index ? g.index.count : A.position.count) / 3;
    if (m.whole || tris < 100 || m.customDepthMaterial && !m.bendy && !(A.grp && A.skI)) return null;
    const got = l => { if (m.lodOf !== g || !m.parent) return; let was = tris; g.simple = l; m.lod = g.simple.slice(0, -1).map(ix => {
      const n = ix.count / 3; if (n > was * 0.85) return null; was = n; const q = new THREE.BufferGeometry(); for (const k in A) if (!m.A[k]) q.setAttribute(k, A[k]); q.setIndex(ix); q.simple = g.simple; q.boundingSphere = g.boundingSphere; const f = new THREE.InstancedMesh(q, m.material, m.max); f.instanceMatrix.setUsage(THREE.DynamicDrawUsage); f.frustumCulled = false; f.receiveShadow = m.receiveShadow; f.renderOrder = m.renderOrder; f.customDepthMaterial = m.customDepthMaterial; f.count = f.casts = f.nigh = f.shown = 0; f.tris = n; f.bufs = [f.instanceMatrix];
      for (const k in m.A) { const b = new THREE.InstancedBufferAttribute(new Float32Array(m.A[k].array.length), m.A[k].itemSize); b.setUsage(THREE.DynamicDrawUsage); q.setAttribute(k, b); f.bufs.push(b); } f.order = new Uint16Array(m.max); f.pile = true; f.matrixAutoUpdate = false; f.name = m.name && m.name + " simple"; kids.push(f); scene.add(f); return f; }); m.lodTris = tris; }; if (g.twin && g.twin.simple) got(g.twin.simple); else LOD.ask(g, l => got(l.map(a => new THREE.BufferAttribute(a, 1))));
    m.addEventListener("dispose", () => { for (const f of m.lod || []) if (f) { scene.remove(f); f.dispose(); kids.splice(kids.indexOf(f), 1); } m.lod = null; }); return m.lod;
  }
  // all: everything, for the height map. mir: only what's in the mirrors, for their turn
  function sift(m, all, mir) {
    if (!m.n) { m.nigh = m.casts = m.count = m.shown = 0; m.visible = false; if (m.lod) for (const f of m.lod) if (f) { f.nigh = f.casts = f.count = f.shown = 0; f.visible = false; } m.sightN = sightN; return; }      // most piles are empty most of the time
    const n = m.n, a = m.src[0], G = m.geometry; if (!m.reach) { if (!G.boundingSphere) G.computeBoundingSphere(); m.reach = G.boundingSphere.center.length() + G.boundingSphere.radius + 0.3; m.speck = G.boundingSphere.radius < 0.95; }
    const L = LOD.on && n ? simple(m) : null, e = camera.matrixWorld.elements, px = mir ? sharpM : sharp; tally[0] = tally[1] = tally[2] = 0; let any = 0; const casts = m.castShadow && !(quality.lean && m.speck);      // down on the lowest levels a dot of shadow is 20 to 40 cm, so a hydrant's shadow is a smudge that costs a whole trip to the chip
    // all is the height map, and that's half a meter to a dot, so the simple ones are plenty
    for (let i = 0; i < n; i++) {
      pass_[i] = 0; if (all) { const q = i * 16, h = U.uHtB.value, r = h.z + m.reach * Math.hypot(a[q], a[q + 1], a[q + 2]), k = !L ? 0 : L[1] ? 2 : L[0] ? 1 : 0; if (all === 1 && (Math.abs(a[q + 12] - h.x) > r || Math.abs(a[q + 14] - h.y) > r)) continue; pass_[i] = 4 | k; tally[k]++; any++; continue; } if (mir ? m.hide || m.close : m.skip && m.skip[i]) continue; const o = i * 16, x = a[o + 12], y = a[o + 13], z = a[o + 14], big = Math.sqrt(Math.max(a[o] * a[o] + a[o + 1] * a[o + 1] + a[o + 2] * a[o + 2], a[o + 4] * a[o + 4] + a[o + 5] * a[o + 5] + a[o + 6] * a[o + 6], a[o + 8] * a[o + 8] + a[o + 9] * a[o + 9] + a[o + 10] * a[o + 10])), R = m.reach * big;
      if (mir) { if (!inside(mirE, x, y, z, R)) continue; pass_[i] = 8; }
      else if (casts && Math.abs(x * sx3.x + y * sx3.y + z * sx3.z - sunX) < sunSpan + R && Math.abs(x * sy3.x + y * sy3.y + z * sy3.z - sunY) < sunSpan + R) pass_[i] = nigh && Math.abs(x * sx3.x + y * sx3.y + z * sx3.z - nighX) < NIGH + R && Math.abs(x * sy3.x + y * sy3.y + z * sy3.z - nighY) < NIGH + R ? 20 : 4;
      else if (!m.hide && inside(eyes, x, y, z, R)) pass_[i] = 8; else continue;
      any++; let k = 0; if (L) { const d = Math.max(0.5, Math.hypot(x - e[12], y - e[13], z - e[14]) - R), miss = big * px / d; if (L[1] && LOD.OFF[1] * miss < LOD.PX) k = 2; else if (L[0] && LOD.OFF[0] * miss < LOD.PX) k = 1; } pass_[i] |= k; tally[k]++;
    }
    // a version nobody much needs isn't worth another trip to the chip. those go in with the next better one. the driver's
    // seat sees the most triangles and has trips to spare, so it's pickier
    const worth = env.camMode === 4 ? 800 : 4000; let to2 = 2, to1 = 1; if (L) { const T = [m.lodTris, L[0] ? L[0].tris : m.lodTris]; if (tally[2] && tally[2] * (T[1] - L[1].tris) < worth) { to2 = L[0] ? 1 : 0; tally[to2] += tally[2]; tally[2] = 0; } if (tally[1] && tally[1] * (T[0] - T[1]) < worth) { to1 = 0; tally[0] += tally[1]; tally[1] = 0; if (to2 === 1) to2 = 0; } }
    for (let k = 0; k < 3; k++) {
      const f = k ? m.lod && m.lod[k - 1] : m; if (!f) continue; const order = f.order; let s = 0, v = 0, c = 0; seen.length = 0; cast_.length = 0; if (tally[k]) for (let i = 0; i < n; i++) { const q = pass_[i]; if (!q) continue; const w = q & 3; if ((w === 2 ? to2 : w === 1 ? to1 : 0) !== k) continue; if (q & 16) order[s++] = i; else if (q & 4) cast_[c++] = i; else seen[v++] = i; }
      f.nigh = s; for (let i = 0; i < c; i++) order[s++] = cast_[i]; for (let i = 0; i < v; i++) order[s + i] = seen[i]; f.casts = s; f.count = s + v; f.shown = m.hide && !(all && FLOOD.y) ? 0 : f.count; f.visible = f.count > 0; if (k) { f.layers.mask = m.layers.mask; f.castShadow = m.castShadow; } if (!f.count) continue;
      for (let j = 0; j < f.bufs.length; j++) {      // only what's different from last time goes to the chip. colors hardly ever are
        const b = f.bufs[j], q = b.itemSize, d = b.array, g = m.src[j], s = b.sent || (b.sent = new Float32Array(d.length).fill(NaN)), u = b.updateRange; let a = 1e9, z = -1; for (let i = 0, t = 0; i < f.count; i++) { let o = order[i] * q; for (let h = 0; h < q; h++, t++, o++) { const v = d[t] = g[o]; if (s[t] !== v) { s[t] = v; if (t < a) a = t; z = t; } } }
        if (z >= 0) { if (u.count > 0) { a = Math.min(a, u.offset); z = Math.max(z, u.offset + u.count - 1); } u.offset = a; u.count = z - a + 1; b.needsUpdate = true; }
      }
    }
    m.sightN = sightN;
  }
  // the pile's finished for now. keep a copy, since the sorting shuffles it
  function done(m) { if (!m.src) { m.bufs = [m.instanceMatrix, ...Object.values(m.A)]; m.src = m.bufs.map(b => new Float32Array(b.array.length)); m.order = new Uint16Array(m.max); moving.push(m); } m.n = m.count; m.bufs.forEach((b, k) => { const e = m.n * b.itemSize, d = m.src[k], f = b.array; for (let i = 0; i < e; i++) d[i] = f[i]; }); sift(m); }
  // trees and fences only get laid out again when you've moved, but turning your head still changes which ones you see
  const again = m => { if (m.src && m.sightN !== sightN) sift(m); };
  const known = (k, geo, ...a) => { BUMP.learn(k, geo); return inst(geo, ...a); };      // the collisions go by the size of the model
  function initThings() {
    const cm = cutPaint = (t, o = { side: THREE.DoubleSide }, k) => patch(new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.4 }, o)), Object.assign({ veh: 1, inst: 1, car: 1 }, t === "ratrod" ? { soft: 1 } : null, k), WRECK.BOX[t]), VM = {}, vm = t => VM[t] || (VM[t] = cm(t, null, { calm: 1 })),      // one each, because the shader wants to know where that car's hood is
      // dents, missing doors and see through metal take a lot of code, and a lot of phones slow way down for a car that might skip a pixel, even if it never does. so a car in one piece gets
      // paint without any of it, and the beat up ones go in a rough pile of their own. same corners, so they're only in memory once
      rough = (t, m, k) => { const g = m.geometry, q = new THREE.BufferGeometry(); for (const n in g.attributes) if (!m.A[n]) q.setAttribute(n, g.attributes[n]); q.setIndex(g.index); q.twin = g; q.boundingSphere = g.boundingSphere; return bendy(t, inst(q, k ? cm(t, { side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }, { open: 1 }) : cm(t), m.max, va)); },
    // the close up ones are hollow, with seats (seats.js) and glass you can see through. the glass gets drawn after everything solid
      // which way each corner faces and where its wheel is, in half the room. the wheels are still good to a millimeter. only the up close ones, those are the big ones
      slim = (...gs) => { const N = gs[0].attributes.normal, n = N.count, d = new Int16Array(n * 4); for (let i = 0; i < n; i++) { const x = N.getX(i), y = N.getY(i), z = N.getZ(i), l = 32767 / (Math.hypot(x, y, z) || 1); d[i * 4] = x * l; d[i * 4 + 1] = y * l; d[i * 4 + 2] = z * l; } const A = new THREE.BufferAttribute(d, 4, true); const w = gs[0].attributes.whl, h = new THREE.Float16BufferAttribute(Array.from(w.array, THREE.DataUtils.toHalfFloat), 4); for (const g of gs) { if (g.attributes.normal === N) g.setAttribute("normal", A); if (g.attributes.whl === w) g.setAttribute("whl", h); } },
      bendy = (t, m) => { if (t === "ratrod") { m.customDepthMaterial = topDepth(); m.bendy = true; } return m; },
      full = (t, g, n) => { split(t, g); const l = SEATS.open(t, g); slim(g, l); const w = vehGlass[t] = inst(l, cm(t, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, { clear: 1 }), n, va, false); w.renderOrder = 4; const m = bendy(t, inst(g, cm(t, { side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }, { open: 1, calm: 1 }), n, va)); m.grate = g.attributes.part.array.includes(15); nearRuff[t] = rough(t, m, true); return m; };
    // two of each car, a plain one for far off and the full one for up close. the full ones come out of shop.js
    const va = [["iCol", 3], ["iSt", 4], ["iMo", 4], ["iRide", 4]], split = (t, g) => { if (!g.attributes.zone) WRECK.cut(g, t); BULBS.learn(t, g); if (!vehLoose[t]) { const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(WRECK.only(g)); vehLoose[t] = inst(q, cm(t, { side: THREE.DoubleSide }), 24, va, false); } return g; }; const add = t => { veh[t] = bendy(t, inst(split(t, carGeometry(t, false)), vm(t), 60, va)); slim(veh[t].geometry, vehLoose[t].geometry); veh[t].grate = veh[t].geometry.attributes.part.array.includes(15); vehRuff[t] = rough(t, veh[t]); if (!VEH[t].tow) vehTodo.push(Object.assign(() => vehNear[t] = full(t, SHOP.car(t, veh[t].geometry.userData.cab), 24), { t })); }; for (const t in VEH) if (!VEH[t].late) add(t);
    // the close up ones come out one at a time, so get their paint going now
    for (const t of ["ratrod", "sedan"]) { soon(cm(t, { side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }, { open: 1, calm: 1 }), true); soon(cm(t, { side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }, { open: 1 }), true); soon(cm(t, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, { clear: 1 }), true); }
    lateCars = only => { for (const t in VEH) if (!veh[t] && (only ? t === only : t !== "bucket")) add(t); };      // the ones trailers.js makes, or just the one linemen.js does
    BIKES.lids = inst(BIKES.helmet(), vm("dirtbike"), 30, va); BIKES.shells = inst(BIKES.helmet(true), vm("dirtbike"), 30, va);
    folk = FOLK.init(inst); if (!folk) peds = inst(pedGeometry(), patch(new THREE.MeshStandardMaterial({ roughness: 0.8 }), { ped: 1 }), 160, [["iA", 4], ["iShirt", 3], ["iPants", 3], ["iSkin", 3], ["iHair", 3]]); if (peds) peds.customDepthMaterial = pedDepth();
    // the canvas leaves the clear parts black, which would put a dark edge on every leaf once it's shrunk. so they get a middle gray
    const lc = TEX.leaf.c, li = lc.getContext("2d").getImageData(0, 0, lc.width, lc.height), ld = new Uint8Array(li.data.length); for (let y = 0; y < lc.height; y++) for (let x = 0, w = lc.width; x < w; x++) { const i = (y * w + x) * 4, o = ((lc.height - 1 - y) * w + x) * 4, a = li.data[i + 3], v = a > 40 ? li.data[i] : 90; ld[o] = ld[o + 1] = ld[o + 2] = v; ld[o + 3] = a; }
    const lt = new THREE.DataTexture(ld, lc.width, lc.height, THREE.RGBAFormat); lt.generateMipmaps = true; lt.minFilter = THREE.LinearMipmapLinearFilter; lt.magFilter = THREE.LinearFilter; lt.anisotropy = 2; lt.needsUpdate = true;
    const lm = patch(new THREE.MeshStandardMaterial({ map: lt, roughness: 0.85 }), { leaf: 1, fade: 1 }), leafDepth = map => { const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.4, side: THREE.DoubleSide }); d.onBeforeCompile = sh => { sh.vertexShader = "attribute float leaf; varying float vL;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvL = leaf;"); sh.fragmentShader = "varying float vL;\n" + sh.fragmentShader.replace("#include <alphatest_fragment>", "if (vL > 1.5 && diffuseColor.a < .4) discard;"); }; return d; }, ld2 = leafDepth(lt);
    lm.shadowSide = THREE.DoubleSide; for (const [k, n] of [["oak", 1000], ["oak2", 1000], ["pear", 60], ["pine", 1300], ["palm", 300], ["bush", 1500]]) { trees[k] = inst(treeGeometry(k), lm, n, [["iCol", 3]]); trees[k].customDepthMaterial = ld2; trees[k].layers.enable(1); } low = PLANTS.init(inst, trees); for (const k in low) low[k].near.whole = low[k].far.whole = true; GRASS.init(scene); GANTRY.init(scene); BOARDS.init(scene);
    const pm = patch(new THREE.MeshStandardMaterial({ roughness: 0.6 }), { veh: 1, inst: 1, lampGlow: 1, fade: 1, prop: 1 });
    for (const k of ["lamp", "finelamp", "signal", "hydrant", "bin", "dumpster", "bench", "mailbox", "powerpole", "wallpack", "stop", "crate", "jug", "hive", "duffel", "foil", "keys", "spool", "drum", "tv", "gun", "heart", "vest", "cash", "lotlamp", "ac", "tramp", "pool", "shed", "trash", "oldtire", "boat", "cart", "mower", "grill", "cone", "stick", "barrel", "xfmr", "pallet", "tires", "table", "umbrella", "logs", "propane", "planter", "roadsign", "swing", "toys", "roofac", "roofvent", "roofhatch", "satdish", ...YARD.KINDS, ...Object.keys(YARD.FAR).map(k => k + "~"), ...SPOTS.KINDS, ...HOMES.KINDS, ...DANCE.KINDS, ...WORKS.KINDS, ...DIGGER.KINDS, ...DANILE.KINDS, ...GROOVE.KINDS, ...TRAINS.KINDS]) props[k] = known(k, propGeometry(YARD.FAR[k] ? k + "~" : k), pm, k === "lamp" || k === "stick" || k === "hydrant" || k === "mailbox" || k === "powerpole" || k === "wallpack" || k === WORKS.MANY || k.startsWith("roof") ? 420 : 160, [["iCol", 3], ["iSt", 4]]);
    // the yard is a lot of sculpting, so shop.js makes it. until it's done it's the rough ones
    { const todo = [...YARD.KINDS, ...COLOSSUS.FAR], next = () => { if (todo.length && !SHOP.ready("yard", todo[0])) return void setTimeout(next, 120); const k = todo.shift(); if (!k) { for (const c of WORLD.near(YARD.AT.x, YARD.AT.y, 60)) if (c.bumps) BUMP.index(c); return; } const m = props[k], g = SHOP.take("yard", k) || YARD.sculpt(k), old = m.geometry; for (const n in m.A) g.setAttribute(n, m.A[n]); m.geometry = g; BUMP.learn(k, g); m.castShadow = !YARD.FLAT.has(k); old.dispose(); setTimeout(next, 40); }; setTimeout(next, 600); }
    // big mama's plants. they're props, so you can run them over, but they get leaves instead of paint
    { const jt = JUNGLE.sheet(), jm = patch(new THREE.MeshStandardMaterial({ map: jt, roughness: 0.9, side: THREE.DoubleSide }), { leaf: 1, lush: 1, fade: 1 }), jd = leafDepth(jt); for (const k of JUNGLE.KINDS) { props[k] = known(k, JUNGLE.geometry(k), jm, 160, [["iCol", 3], ["iSt", 4]]); props[k].customDepthMaterial = jd; } }
    for (const k of ["held", "good"]) props[k === "good" ? "gator" : "gatorheld"] = known("gator", GATOR.geometry(k), GATOR.material(), 2, [["iCol", 3], ["iSt", 4]]);
    DANCE.models((k, g, m, n) => { props[k] = inst(g, m, n, [["iCol", 3], ["iSt", 4]]); });
    fence = known("fence", LOD.bare(propGeometry("fence"), (x, y) => Math.abs(x) > 0.9 || y < -0.9), pm, 1600, [["iCol", 3], ["iSt", 4]]);      // from far off a board's just its front, its back and its top. the rest is 3.5 cm
    const hm = patch(new THREE.MeshStandardMaterial({ roughness: 0.4 }), { veh: 1, inst: 1, heli: 1 });
    under = inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { uSoft: uUnder }, transparent: true, depthWrite: false, vertexShader: "varying vec2 u; void main() { u = uv * 2. - 1.; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }", fragmentShader: "uniform float uSoft; varying vec2 u; void main() { vec2 q = smoothstep(vec2(1.), vec2(mix(.45, .3, uSoft)), abs(u)); gl_FragColor = vec4(0., 0., 0., q.x * q.y * mix(.62, .8, uSoft)); }" }), 160, [], false); under.renderOrder = 3;
    heli = inst(heliGeometry(), hm, 1, [["iCol", 3], ["iSt", 4]]); rotor = new THREE.Mesh(rotorGeometry(), new THREE.MeshBasicMaterial({ color: 0x101112, transparent: true, opacity: 0.45, side: THREE.DoubleSide })); rotor.visible = false; scene.add(rotor);
    marker = []; for (let i = 0; i < 8; i++) {
      const g = new THREE.Group(), ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })), tube = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color() } }, vertexShader: "varying float h; void main() { h = position.y + .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "uniform vec3 c; varying float h; void main() { gl_FragColor = vec4(c * (1. - h) * (1. - h) * .9, 1.); }" }));
      tube.position.y = 0.5; g.add(ring, tube); g.ring = ring; g.tube = tube; g.visible = false; scene.add(g); marker.push(g);
    }
    // rain: a box of streaks that follows you around
    { const n = 2600, p = new Float32Array(n * 6), k = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); p.set([x, y, z, x, y, z], i * 6); k[i * 2 + 1] = 1; }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("k", new THREE.BufferAttribute(k, 1));
      rainMesh = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.uT, uF: { value: new THREE.Vector4() }, uA: { value: 0 } }, vertexShader: "attribute float k; uniform float uT; uniform vec4 uF; varying float a; void main() { vec3 b = vec3(uF.w, 46., uF.w); vec3 p = position * b; p.y = mod(p.y - uT * 34., b.y); p.x = mod(p.x - uF.x + uT * 3., b.x) - b.x * .5 + uF.x; p.z = mod(p.z - uF.z, b.z) - b.z * .5 + uF.z; p.y += k * 1.5; p.x -= k * .13; a = .1 + .5 * k; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }", fragmentShader: "uniform float uA; varying float a; void main() { gl_FragColor = vec4(vec3(.62, .7, .82), a * uA); }" })); rainMesh.frustumCulled = false; rainMesh.renderOrder = 12; scene.add(rainMesh); }
    FLOOD.init(scene, WORLD.mats.water.normalMap);
    arms(MAP);
  }
  hooks.arrive.push(m => arms(m));
  hooks.leave.push(m => { sigArms = sigArms.filter(a => { if (a.town !== m.id) return true; if (a.box) BUMP.take(a.box); return false; }); });
  // signals: an arm over each approach. streets.js says where (poles)
  function arms(m) {
    for (const { x, y, hx, hy, z, c } of WORLD.poles(m)) {
      const dd = Math.abs(((Math.atan2(hy, hx) - MAP.ctrls[c].a) % Math.PI + Math.PI) % Math.PI), a = { k: "signal", pose: WORLD.hang, x0: x, y0: y, col: 0x44474a, x, y, z, a: Math.atan2(hy, hx), hx: x + hy * 4.3, hy: y - hx * 4.3, c, axis: dd < Math.PI / 4 || dd > Math.PI * 3 / 4 ? 0 : 1, town: m.id };
      sigArms.push(a); const b = BUMP.addProp(a); if (a.town) a.box = b;
    }
  }
  const hexCache = new Map(); function hex(c) { let v = hexCache.get(c); if (!v) { C.set(c); hexCache.set(c, v = [C.r, C.g, C.b]); } return v; }
  function place(m, i, x, y, z, yaw, pitch = 0, roll = 0, s = 1) { Eu.set(pitch, -yaw, roll); Q.setFromEuler(Eu); M4.compose(V.set(x, z, y), Q, S.set(s, s, s)); m.setMatrixAt(i, M4); }

  // ---------------------------------------------------------------- setup
  function init() {
    renderer = new THREE.WebGLRenderer({ antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
    renderer.shadowMap.enabled = true; { const f = renderer.shadowMap.render, piles = g => { for (const m of moving) g(m); for (const m of kids) g(m); };
      // one dot of the shadow picture is about 9 cm on the ground when you're down low, so shadows come off the simplest version no matter how close you are
      let swap = []; const back = () => { for (let i = 0; i < swap.length; i += 2) swap[i].index = swap[i + 1]; swap = []; };
      nearby = () => { back(); piles(m => { m.count = m.nigh || 0; }); };
      renderer.shadowMap.render = (...a) => {
        if (!a[0].length) return;
        if (renderer.shadowMap.autoUpdate) {
          const rough = sun.shadow.camera.right * 2 / quality.shadow > 0.07; piles(m => { m.count = m.casts; const g = m.geometry, q = g.simple; if (LOD.on && rough && q && m.casts) { swap.push(g, g.index); g.index = q[q.length - 1]; } }); f.apply(renderer.shadowMap, a); sun.shadow.done(); back();
          if (U.uNighK.value) { const e = M4.copy(sun.shadow.matrix).invert().premultiply(sunN.shadow.matrix).elements; U.uNighA.value.set(e[0], e[5], e[10]); U.uNighB.value.set(e[12], e[13], e[14]); } else { U.uNighA.value.set(0, 0, 0); U.uNighB.value.set(9, 9, 9); }
        }
        if (U.uNighK.value) U.uNighN.value.setFromMatrix4(M4.multiplyMatrices(sunN.shadow.matrix, a[2].matrixWorld)).multiplyScalar(0.085);      // which way a wall faces, from this camera to that one. it scoots the spot over so nothing shades itself
        piles(m => { m.count = m.shown; }); }; } renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.info.autoReset = false;
    $("gl").appendChild(renderer.domElement);
    // the scene itself never moves. if three.js thinks it might have, it works out where all 1900 things in it are again, every frame. so whatever's new gets worked out once
    scene = new THREE.Scene(); scene.matrixAutoUpdate = false; { const add = scene.add; scene.add = (...l) => { for (const o of l) o.matrixWorldNeedsUpdate = true; return add.apply(scene, l); }; } camera = new THREE.PerspectiveCamera(FOV, 1, 1, 3000);
    hemi = new THREE.HemisphereLight(0xffffff, 0x555555, 1); sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.12; twoUp(sun.shadow); scene.add(hemi, sun, sun.target); for (const l of [hemi, sun]) l.layers.enable(4); shadowRoom(sun);
    // a second shadow picture for just the street around you, three times as sharp. not in the scene, it only aims (nighAt). the picture itself hangs off the side of the big one (twoUp, and SHADE in shaders.js)
    sunN = new THREE.DirectionalLight(); { const c = sunN.shadow.camera; c.left = c.bottom = -NIGH; c.right = c.top = NIGH; c.near = 20; c.far = 640; c.updateProjectionMatrix(); }
    WORLD.init(scene, renderer); PHOTO.init(renderer);
    skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3() }, uSunC: { value: new THREE.Color() }, uStars: { value: 0 }, uOver: { value: 0 }, uTime: U.uT, uN: U.uNoise, uWild: U.uWild, uFog: U.uFog, uSunL: U.uSunL, uSunD: U.uSunD }, vertexShader: "varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }", fragmentShader: SKY_FRAG });
    sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 20), skyMat); sky.frustumCulled = false; sky.renderOrder = 50;      // after everything solid, so it only gets drawn where you can see it
    sky.layers.enable(4); scene.add(sky);
    // reflections for a few times of day, rendered once. bounce() gets from one to the next
    const rooms = [], pm = Object.assign(new THREE.PMREMGenerator(renderer), { _setSize() { THREE.PMREMGenerator.prototype._setSize.call(this, 128); } }), es = new THREE.Scene(), s2 = new THREE.Mesh(sky.geometry, skyMat.clone()); s2.material.uniforms.uN = U.uNoise; s2.material.vertexShader = "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }"; es.add(s2);
    // 128 across instead of the 256 it wants. the sky gets blurred more than that anyway, and it's a quarter of the memory, five times over
    for (const [h, o] of [[0, 0], [6.6, 0], [12, 0], [19.5, 0], [12, 1]]) { const d = dayAt(h), u = s2.material.uniforms; setSky(u, d, h, o); u.uStars.value = 0; const f = pm.fromScene(es, 0.02, 1, 1000), t = f.texture; rooms.push(f); envs.push([t, ...skyNow(u)]); }
    { const gl = renderer.getContext(); for (const f of rooms) { const p = renderer.properties.get(f); gl.deleteFramebuffer(p.__webglFramebuffer); gl.deleteRenderbuffer(p.__webglDepthbuffer); } pm.dispose(); }      // they're done being drawn on. three.js hangs on to a depth buffer for each one and a spare, about 20 mb all together
    initHeights(); initLights(); initParticles(); initDecals(); initThings(); COCKPIT.init(scene);
    for (const k of ["lamp", "finelamp", "signal", "powerpole", "lotlamp"]) { props[k].layers.enable(4); wetPile.push(props[k]); }
    // post
    fsScene = new THREE.Scene(); fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); fsQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); fsQuad.frustumCulled = false; fsScene.add(fsQuad);
    const sm = (frag, u) => new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: frag, uniforms: u, depthTest: false, depthWrite: false }), v = x => ({ value: x });
    matOcc = sm(OCC_FRAG, { tD: v(null), uPx: v(new THREE.Vector2()), uNF: v(new THREE.Vector2()), uPr: v(new THREE.Vector4()), uFar: v(160), uFull: v(new THREE.Vector2()) }); matOB = sm(OBLUR_FRAG, { tA: v(null), uPx: v(new THREE.Vector2()) });
    matRay = sm(RAY_FRAG, { tD: v(null), uSunP: v(new THREE.Vector2()), uAsp: v(1) });
    matComp = sm(COMPOSITE_FRAG, { tO: v(null), tR: v(null), uRay: v(new THREE.Vector3()), uGrade: v(0), uOcc: v(0), tA: v(null), tB: v(null), uExp: v(1), uBloom: v(0.75), uVig: v(0.34), uGrain: v(0.02), uSat: v(1), uAb: v(0.006), uHurt: v(0), uT: v(0), uFlash: v(0), uGrey: v(0), uCon: v(1.13), uTint: v(new THREE.Vector3(1, 1, 1)), uLift: v(new THREE.Vector3()) });
    matDown = sm(DOWN_FRAG, { tA: v(null), uPx: v(new THREE.Vector2()), uFirst: v(0) }); matUp = sm(UP_FRAG, { tA: v(null), uPx: v(new THREE.Vector2()) }); matUp.transparent = true; matUp.blending = THREE.CustomBlending; matUp.blendSrc = THREE.OneFactor; matUp.blendDst = THREE.OneFactor;
    resize(); const look = () => { loose = true; }; addEventListener("resize", look); new ResizeObserver(look).observe(gl);
  }
  // the graphics chip has to put a program together for every kind of material, and a phone can stop dead for a good part of a second on a big one. three.js doesn't ask for it until the first time something's
  // on screen, so dogs and car doors used to do it while you were pulling out. this asks ahead for everything in the scene, a few at a time on the chip's own time, and only looks again once they say they're done
  const asked = new WeakMap(), baking = new Set(), ahead = [], blank = new THREE.BufferGeometry(); let warmOn = false, askT = 0;
  function warm(most = 2, all = false) {
    for (const p of baking) if (p.isReady() || performance.now() - p.since > 8000) { baking.delete(p); if (all || GAME.S.state === "title") p.getUniforms(); }      // it's done, so this just picks up the paperwork. before you play, because that part can still wait on the chip
    if (baking.size >= most) return false; const todo = [], P = renderer.properties;
    const ask = o => { if (todo.length + baking.size >= most || !o.material) return; for (const m of [o.material, o.castShadow && o.customDepthMaterial].flat()) { if (!m) continue; const k = (o.isInstancedMesh ? "i" : "m") + (o.instanceColor ? "c" : ""); if (asked.get(m) === k) continue; asked.set(m, k); if (P.get(m).currentProgram && P.get(m).__version === m.version) continue; todo.push([o, m]); } }; ahead.forEach(ask); scene.traverse(ask);
    if (!todo.length) return !baking.size;
    const was = renderer.getRenderTarget(), one = [], look = { traverse: f => one.forEach(f), traverseVisible() {} }; renderer.setRenderTarget(hdr);      // what it's going to get drawn on is part of the program too
    for (const [o, m] of todo) { const q = Object.create(o, { material: { value: m } }); one[0] = q; try { renderer.compile(look, camera, scene); const p = P.get(m).currentProgram; if (p && !p.was) { p.was = 1; p.since = performance.now(); baking.add(p); } } catch (e) { console.warn("warm: " + e.message); } }
    renderer.setRenderTarget(was); return false;
  }
  // for a material nothing's wearing yet. crowd means a lot of them get drawn in one go
  function soon(m, crowd) { ahead.push(crowd ? new THREE.InstancedMesh(blank, m, 1) : new THREE.Mesh(blank, m)); }
  // the loading screen waits on this one. not forever though
  async function warmUp(ms) { if (!scene.environment) scene.environment = envs[0][0]; const t = performance.now(); while (!warm(8, true) && performance.now() - t < ms) await new Promise(r => setTimeout(r, 8)); if (!(FIT.small > 1)) for (const k in WORLD.mats) if (WORLD.mats[k].isMeshStandardMaterial) soon(WORLD.mats[k]); warmOn = true; }
  // go by the box the picture sits in, not by what the window says. turn an iphone and it says "resize" while it's still handing out the old numbers, and nothing comes after that. half a screen, for good.
  // the new size waits for the next frame, because a picture that just changed size is blank until it gets drawn on
  const gl = document.getElementById("gl"), room = () => [gl.clientWidth || innerWidth || 1, gl.clientHeight || innerHeight || 1, devicePixelRatio || 1]; let had = "", loose = false;
  function fits() { loose = false; if (room().join() !== had) resize(); }
  function resize() {
    if (!!matComp.defines.EDGES !== thrift.edges) { matComp.defines = thrift.edges ? { EDGES: 1 } : {}; matComp.needsUpdate = true; }
    const now = room(); had = now.join(); [Wd, Hd] = now; pr = Math.min(Math.min(devicePixelRatio || 1, 2) * quality.px, Math.sqrt((quality.most || Infinity) * 1e6 / (Wd * Hd)));      // most: fit.js. a big screen on a small chip
    renderer.setPixelRatio(pr); renderer.setSize(Wd, Hd, false); camera.aspect = Wd / Hd;
    const w = Math.max(2, Math.round(Wd * pr)), h = Math.max(2, Math.round(Hd * pr)); if (hdr) { if (hdr.depthTexture) hdr.depthTexture.dispose(); hdr.dispose(); } for (const t of [...bloomA]) t.dispose();
    hdr = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: !thrift.smooth ? 0 : pr >= 1.5 || quality.px < 1 ? 2 : 4 }); if (thrift.depth && !quality.occ) renderer.properties.get(hdr).__ignoreDepthValues = true; U.uThin.value = hdr.samples ? 0.1 : 0.5; if (thrift.small) smaller(w, h); bloomA = []; for (const t of [occA, occB, rayT]) if (t) t.dispose(); occA = occB = rayT = null;
    if (quality.occ) { hdr.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); const o = { type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false }; occA = new THREE.WebGLRenderTarget(Math.max(2, w >> 1), Math.max(2, h >> 1), o); occB = occA.clone(); if (quality.top) rayT = new THREE.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), o); }
    for (let i = 2; i <= 6; i++) bloomA.push(new THREE.WebGLRenderTarget(Math.max(2, w >> i), Math.max(2, h >> i), { type: THREE.HalfFloatType, depthBuffer: false }));      // starts at a quarter of the screen. the half size one cost more than the rest put together
  }
  // 11 bits a color where three.js uses 16. half the memory to push around, and maybe stripes in the sky. only the stress test tries it so far
  function smaller(w, h) {
    renderer.setRenderTarget(hdr); const gl = renderer.getContext(), P = renderer.properties, f = gl.R11F_G11F_B10F, rb = P.get(hdr).__webglColorRenderbuffer; renderer.state.bindTexture(gl.TEXTURE_2D, P.get(hdr.texture).__webglTexture); gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, gl.RGB, gl.HALF_FLOAT, null);
    if (rb) for (const b of [rb].flat()) { gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, hdr.samples, f, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, null); } renderer.setRenderTarget(null);
  }
  // how many pictures the chip still owes us. safari lets you keep handing them over faster than it can draw them, and they pile up till the whole ipad locks up. three's plenty to keep it busy.
  // skipping one also makes the gap between frames honest, so watchPace in main.js can tell it's too much. one that's two seconds old isn't coming
  // the checks step the game by hand, a lot of frames in one go, and the browser doesn't look up from that to see what's done. so it's only for frames the browser asked for
  const owed = []; let real = null;
  function behind() { if (real === null) real = STRESS.on || /native code/.test(requestAnimationFrame); if (!real) return false; const gl = renderer.getContext(), now = performance.now(); while (owed.length && (now - owed[0][1] > 2000 || gl.getSyncParameter(owed[0][0], gl.SYNC_STATUS) !== gl.UNSIGNALED)) gl.deleteSync(owed.shift()[0]); return owed.length >= thrift.owe; }
  function owe() { if (!real) return; const gl = renderer.getContext(), f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (f) { owed.push([f, performance.now()]); gl.flush(); } }
  // done with this part of whatever just got drawn on, so the chip can drop it and not write it out to memory. has to come right after the render
  function toss(what) { const gl = renderer.getContext(); gl.invalidateFramebuffer(gl.DRAW_FRAMEBUFFER, [gl[what]]); }
  // the shadow map, as a depth picture the chip can compare against by itself. shaders.js reads it four times where three.js would take 16
  const NIGH = 12, uUnder = { value: 0 };      // uUnder: no contact shadows on this level, so the dark patch under a car does more of it
  // three.js takes the big one, then the sharp one next to it, in one go
  function twoUp(sh) {
    const all = sh.updateMatrices, big = sh.camera; let sharp = 0;
    // three.js thinks the chip can't take a shadow picture over 1024 or 512 when the game's saving room (BIG in fit.js), so it drew them small in the corner of this one and they came out in the wrong place.
    // it checks the size times this, so this keeps it under
    sh._frameExtents.set(1 / 64, 1 / 64);
    sh.updateMatrices = (l, vp) => { sharp = vp; sh.camera = big; if (!vp) return all.call(sh, l); nearby(); sunN.shadow.updateMatrices(sunN); sh.camera = sunN.shadow.camera; };
    sh.getFrustum = () => (sharp ? sunN.shadow : sh)._frustum; sh.done = () => { sh.camera = big; }; sh.getViewportCount = () => (U.uNighK.value ? 2 : 1);
  }
  function shadowRoom(sun) {
    const h = quality.shadow || 2048, w = h + (quality.nigh || 0), sh = sun.shadow; sh.mapSize.set(w, h); sh._viewports = [new THREE.Vector4(0, 0, h / w, 1), new THREE.Vector4(h / w, 0, 1 - h / w, (w - h) / h)];
    if (sun.old) sun.old(); const m = new THREE.WebGLRenderTarget(w, h, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), d = m.depthTexture = new THREE.DepthTexture(w, h, thrift.thin ? THREE.UnsignedShortType : THREE.UnsignedIntType), color = m.texture;
    d.minFilter = d.magFilter = FIT.odd ? THREE.NearestFilter : THREE.LinearFilter; if (!FIT.odd) d.compareFunction = THREE.LessEqualCompare; renderer.setRenderTarget(m);
    { const gl = renderer.getContext(); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0); gl.drawBuffers([gl.NONE]); gl.deleteTexture(renderer.properties.get(color).__webglTexture); } renderer.setRenderTarget(null);      // three.js wants a color picture on there too. nobody looks at it, and it's 4 mb
    m.texture = d; sun.shadow.map = m; sun.old = () => { m.texture = color; d.dispose(); m.dispose(); };      // three.js hands the shaders whatever .texture is
  }
  // the sharp one goes a little ahead of you, snapped to its own dots so the edges don't crawl. down low only: from up top the big one's already fine, and the driver's seat has no room to spare
  function nighAt(focus, lo, sd) {
    U.uNighK.value = quality.nigh && lo > 0.6 && !COCKPIT.on && !env.cine ? 1 : 0; if (!U.uNighK.value) return;
    sx3.set(0, 1, 0).cross(sd).normalize(); sy3.copy(sd).cross(sx3); const t = NIGH * 2 / quality.nigh, p = sunN.target.position.set(focus.x + Math.sin(camYaw) * 3.5, focus.z || 0, focus.y - Math.cos(camYaw) * 3.5), a = p.dot(sx3), b = p.dot(sy3); p.addScaledVector(sx3, Math.round(a / t) * t - a).addScaledVector(sy3, Math.round(b / t) * t - b);
    sunN.position.copy(p).addScaledVector(sd, 300); sunN.updateMatrixWorld(); sunN.target.updateMatrixWorld();
  }
  function setQuality(q) { Object.assign(quality, q); if (FIT.odd) quality.nigh = 0; U.uKeen.value = quality.keen; uUnder.value = quality.occ ? 0 : 1; { const z = sun.shadow.mapSize; if (z.y !== quality.shadow || z.x !== quality.shadow + (quality.nigh || 0)) { shadowRoom(sun); U.uNighK.value = 0; } } resize(); }
  function setSky(u, d, h, over) { const g = over * 0.75, lum = (d[7][0] + d[7][1] + d[7][2]) / 3; u.uTop.value.setRGB(...d[6].map(v => lerp(v, lum * 0.36, g))); u.uHor.value.setRGB(...d[7].map(v => lerp(v, lum * 0.55, g))); u.uSun.value.copy(sunSeen(h)); u.uSunC.value.setRGB(...at(GLOW, h)); u.uStars.value = clamp((darkAt(h) - 0.55) * 2.4, 0, 1) * (1 - over); u.uOver.value = over; }
  // about how bright a sky is, down low and up top, with the sun spread around in it
  function skyNow(u) { const f = c => ["r", "g", "b"].map(k => c[k] + u.uSunC.value[k] * 0.023); return [f(u.uHor.value), f(u.uTop.value)]; }
  // reflections come from one picture at a time, and swapping pictures used to turn the whole town down in one frame. so the light off of it
  // gets scaled to what it ought to be right now, and at the moment they swap both of them come out about the same
  function bounce(h, over, night) {
    const [a, b, t] = spot(ROOM, h), c = clamp((over - 0.2) / 0.6, 0, 1), dark = clamp((night - 0.2) / 0.6, 0, 1), e = envs[c > 0.5 && dark < 0.5 ? 4 : c > 0.5 ? 0 : (t < 0.5 ? a : b)[1]];
    for (const [i, u] of [[1, U.uEnvH], [2, U.uEnvT]]) { const want = mix_(mix_(envs[a[1]][i], envs[b[1]][i], t), mix_(envs[4][i], envs[0][i], dark), c); u.value.set(...want.map((v, k) => v / e[i][k])); if (i === 1) U.uUp.value.set(...want).multiplyScalar(0.5); else for (const [k, n] of [[0, "x"], [1, "y"], [2, "z"]]) U.uUp.value[n] += want[k] * 0.5; }      // uUp is what the whole sky puts on something flat, for grass.js
    scene.environment = e[0];
  }

  // ---------------------------------------------------------------- per frame
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(); let camInit = false, dip = 0, lastX = 1e9, lastY = 1e9, treeKey = "", propVer = -1;
  // is there a wall or somebody else's car where the camera wants to be
  function blocked(x, y, h, z, me) {
    if (z < 4 && buildingAt(x, y)) return true;
    for (const c of cars) { const dx = x - c.x, dy = y - c.y; if (c === me || dx * dx + dy * dy > 49 || h < (c.z || 0) - 0.3 || h > (c.z || 0) + c.spec.ht + 0.5) continue; const sa = Math.sin(c.a), ca = Math.cos(c.a); if (Math.abs(dx * sa - dy * ca) < c.len / 2 + 0.7 && Math.abs(dx * ca + dy * sa) < c.wid / 2 + 0.7) return true; }
    return false;
  }
  // under a balcony or a motel walkway. they hang out past the wall and nothing else knows about them, so on foot the camera ended up standing on one
  const eaves = (x, y) => query(x - 2, y - 2, x + 2, y + 2, "buildings").some(b => { if (b.t !== 5 || b.h < 5) return false; const p = b.p, n = p.length; for (let i = 0, j = n - 2; i < n; j = i, i += 2) if (segDist2(x, y, p[j], p[j + 1], p[i], p[i + 1]) < 3.6) return true; return false; });
  // how high the camera has to be to see past the front of what you're driving. you get the road back 14 m ahead of the bumper. a car's low enough already, a bus isn't
  let haul = 0;      // how much farther back it has to be to see around a trailer
  const PULL = 0.8, over = (v, back, low) => { const h = v.tamale ? 2.45 : v.ht || 1.5, k = h / 14; return (h + (back - PULL * low + v.len / 2) * k) / (1 - PULL * k); };      // PULL: it backs up some as it goes up, so the back end stays in the picture
  function setCamera(dt, focus) {
    FOV = env.lean || 58;
    const h = (Hd / 2) / (Math.tan(FOV * Math.PI / 360) * scale), mode = env.camMode || 0; let sx = 0, sy = 0; if (shake > 0) { sx = (Math.random() - 0.5) * shake / 14; sy = (Math.random() - 0.5) * shake / 14; }
    const z = focus.eye ?? (focus.z || 0);      // on foot it follows hop.js
    if (mode >= 2) {
      dip = 0; if (env.cine) UNDER.reset(); else UNDER.step(dt, focus);      // it keeps track down here too, so switching views under a bridge goes straight to the right one
      const up1 = tall(camera.aspect), back = 1 + up1 * (focus.isPed ? 0.4 : 0.3), zm = clamp(1 / zoomMul, 0.6, 2.4) * back, up_ = focus.perch ? 1 : 0, d1 = (focus.isPed ? 5.2 + up_ * 3.4 : 7.6 + Math.min(4, Math.hypot(focus.vx, focus.vy) * 0.07) + focus.len * 0.3 + (focus.spec && focus.spec.rig ? 2.2 : 0) + (haul += ((window.TOW ? TOW.behind(focus) : 0) - haul) * Math.min(1, dt * 1.6))) * zm, low0 = (focus.isPed ? 2.7 + up_ * 1.8 : 3.1 + (focus.ht || 1.5) * 0.45) * zm, up0 = focus.isPed ? low0 : Math.max(low0, over(focus, d1 - haul, low0)) + haul * 0.26, d0 = d1 + (up0 - low0) * PULL, fx = Math.sin(camYaw), fy = -Math.cos(camYaw);
      // swing it over the top or down low, same distance from the car. lower than the ground turns into looking up
      const e0 = Math.atan2(up0, d0), e = clamp(e0 + look.p, 0.03, 1.25), R = Math.hypot(d0, up0), d = R * Math.cos(e), up = R * Math.sin(e);
      let k = 1; for (let t = 0.25; t < back + 0.12; t += 0.125) { const q = Math.min(1, t / back); if (z < 4 && buildingAt(focus.x - fx * d * q, focus.y - fy * d * q)) { k = Math.max(0.25, t - 0.15) / back; break; } } k = look.k = k < look.k ? k : look.k + (k - look.k) * Math.min(1, dt * 4);
      camPos.set(focus.x - fx * d * k + sx * 0.3, z + up + (1 - k) * 2.5, focus.y - fy * d * k + sy * 0.3); camPos.y = Math.max(UNDER.lid(dt, focus, camPos.x, camPos.z, camPos.y), groundAt(camPos.x, camPos.z, z).z + 0.5);
      { const low = focus.isPed && z < 1 && !look.mx && !look.my && camPos.y > 2.3 && eaves(camPos.x, camPos.z) ? 1 : 0; look.o = (look.o || 0) + (low - (look.o || 0)) * Math.min(1, dt * 8); if (look.o > 0.01) camPos.y = lerp(camPos.y, Math.min(camPos.y, 2.3), look.o); }
      const ahead = 6 * clamp((1.25 - e) / (1.25 - e0), 0, 1) * lerp(1, Math.min(1, k * back), up1);      // upright with your back to a wall, it looks down at you instead of over your head
      camLook.set(focus.x + fx * ahead, z + 1.2 - up1 * 0.05 * (d + ahead) + Math.tan(Math.max(0, 0.03 - e0 - look.p)) * (d + ahead), focus.y + fy * ahead); camera.up.set(0, 1, 0); camera.near = 0.6; camera.far = 2600;
      if (look.mx || look.my) { const to = look.mx * 4 * zm, sg = Math.sign(to); let s = 0; while (s < Math.abs(to) && !blocked(camPos.x - fy * sg * (s + 0.25), camPos.z + fx * sg * (s + 0.25), camPos.y + look.my * 4 * zm, z, focus)) s += 0.25; s = Math.min(s, Math.abs(to)) * sg; s = look.s += (s - look.s) * Math.min(1, dt * (Math.abs(s) < Math.abs(look.s) ? 18 : 9)); const h = Math.max(look.my * 4 * zm, groundAt(camPos.x - fy * s, camPos.z + fx * s, z).z + 0.5 - camPos.y); for (const v of [camPos, camLook]) v.set(v.x - fy * s, v.y + h, v.z + fx * s); }      else look.s = 0;      // slid over or up, without turning. stops short of walls and other cars
      if (mode === 3 && !focus.isPed) { const a = focus.a, hx = Math.sin(a), hy = -Math.cos(a), o = focus.len * 0.2, ey = z + (focus.ht || focus.spec.ht) * 0.86 + (focus.bob || 0); camPos.set(focus.x + hx * o, ey, focus.y + hy * o); camLook.set(focus.x + hx * 30, ey - 0.7 + (focus.pitch || 0) * 26, focus.y + hy * 30); camera.up.set(Math.cos(a) * (focus.roll || 0) * 0.5, 1, Math.sin(a) * (focus.roll || 0) * 0.5); camera.near = 0.25; }
    } else {
      const tilt = mode === 1 ? 0.62 : 0.0; camPos.set(camX + sx, z + h * Math.cos(tilt), camY + sy + h * Math.sin(tilt)); camLook.set(camX + sx, z, camY + sy); camera.up.set(0, mode === 1 ? 1 : 0, mode === 1 ? 0 : -1); camera.near = Math.max(2, h * 0.08); camera.far = h * 3.2 + 260;
      dip = env.cine ? 0 : UNDER.step(dt, focus);
      if (dip > 0) {                                     // something's over the car. come down on a slant, see under.js
        const o = UNDER.shot(focus, camX, camY, z, h, Math.PI / 2 - tilt), c = Math.cos(o.e), n = Math.sin(o.e);
        camLook.set(o.x + sx, o.z, o.y + sy); camPos.set(camLook.x, o.z + n * o.r, camLook.z + c * o.r); camera.up.set(0, c, -n); camera.near = Math.min(camera.near, 2);
      }
    }
    const seated = COCKPIT.seat(camera, focus, dt, sx, sy);      // in the driver's seat the camera is bolted to the car, so everything below gets skipped
    if (seated) { const f = COCKPIT.fov(camera, focus); camera.fov += (f - camera.fov) * (COCKPIT.snap() ? 1 : Math.min(1, dt * 4)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); return; } if (COCKPIT.snap()) camera.fov = 58;
    if (DIGGER.rides(focus)) { DIGGER.seat(camera, focus, sx, sy); camera.fov += (COCKPIT.fov(camera, focus) - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); return; }
    if (BIKES.rides(focus)) { BIKES.seat(camera, focus, sx, sy); camera.fov += (COCKPIT.fov(camera, focus) - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); return; }
    if (env.cine) { camPos.set(...env.cine.pos); camLook.set(...env.cine.look); camera.up.set(0, 1, 0); camera.near = 1; camera.far = 2600; }
    camera.position.copy(camPos); camera.lookAt(camLook); const wide = mode < 2 && !env.cine ? FOV : closer() && focus.isPed ? 30 : lowLens(focus, env.cine ? 1 : camera.aspect); camera.fov += (wide - camera.fov) * (mode >= 2 ? Math.min(1, dt * 4) : 1); if (env.cine && env.cine.fov) camera.fov = env.cine.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  let shOdd = false, shX = 1e9, shY = 0;
  function frame(dt, focus) {
    if (loose) fits();
    if (warmOn && (askT += dt) > (GAME.S.state === "title" ? 0.05 : 0.5)) { askT = 0; warm(); }
    frameDt = dt; ln = pnA = pnB = pnC = 0; U.uT.value = (U.uT.value + dt) % 5000;
    GLIDE.before(camera, focus); setCamera(dt, focus); GLIDE.after(camera, focus, dt, camPos, camLook, FOV);
    const mode = env.camMode || 0, lo = env.cine ? 1 : GLIDE.low; WORLD.signs(lo); const far = lo > 0.003, vx = env.cine ? camLook.x : focus.x + look.px, vy = env.cine ? camLook.z : focus.y + look.py, viewR = far ? quality.view || 620 : Math.max(Math.hypot(Wd, Hd) / 2 / scale + (mode === 1 || GLIDE.on ? 190 : 60), dip ? 180 : 0);      // lo is 0 looking down, 1 from down low, and in between on the way from one to the other
    WORLD.stream(vx, vy, viewR, Math.hypot(vx - lastX, vy - lastY) > 120 ? 1500 : 4); lastX = vx; lastY = vy; R3api.eye.x = vx; R3api.eye.y = vy;      // a jump cut gets the whole neighborhood at once, behind the fade
    // sun, sky, haze
    const H = SKY.hour, fog = SKY.staged ? 0 : env.fog || 0, d = dayAt(H), over = env.cloudy || 0, night = darkAt(H, over), sd = sunDir(H), seen = sunSeen(H);
    U.uStreet.value = lo; U.uNight.value = night; U.uWet.value = env.wet; U.uRain.value = env.rain; U.uCloud.value = (1 - night) * 0.3 * (1 - over); U.uFocus.value.set(focus.x, focus.z || 0, focus.y); U.uCam.value.copy(camera.position); U.uFadeR.value = lerp(7, 2.2, lo); if (env.cine || COCKPIT.on) U.uFadeR.value = 0.01; U.uNear.value = lo > 0.5 && !env.cine && !COCKPIT.on ? 9 : 0;
    const gray = SKY.staged ? 0 : over * (1 - night) * (1 - clamp(env.rain * 1.6, 0, 1));      // a storm's supposed to be dark. a plain gray day isn't, and there's days of those in a row in january
    sun.color.setRGB(...d[1]); sun.intensity = d[2] * (1 + 0.22 * (1 - night)) * (1 - over * 0.82) * (1 - fog * 0.6) + env.flash * 5; hemi.color.setRGB(...d[3]); hemi.groundColor.setRGB(...d[4]); hemi.intensity = d[5] * (1.25 - 0.3 * (1 - night) * (1 - over) + over * (0.25 + night * 2)) * (1 + 0.8 * gray) + env.flash * 2; if (night * over > 0) hemi.color.lerp(C.setRGB(0.3, 0.255, 0.23), night * over * 0.55);      // low clouds over a town glow a little orange
    setSky(skyMat.uniforms, d, H, over); sky.visible = far; U.uFog.value.copy(skyMat.uniforms.uHor.value).lerp(C.copy(skyMat.uniforms.uTop.value), 0.03); U.uTopC.value.copy(skyMat.uniforms.uTop.value); U.uFogD.value = 2600 * Math.pow(lerp(1150, 480, Math.max(over * 0.8, night * 0.25)) / 2600, lo) * (1 - fog * 0.88 * lo); U.uWind.value = SKY.staged ? 1 : env.wind ?? 1; UNDER.hole(focus, U.uHole.value);
    bounce(H, over, night); U.uAmb.value.copy(hemi.color).multiplyScalar(hemi.intensity / Math.PI); for (const [k, n] of [["r", "x"], ["g", "y"], ["b", "z"]]) U.uAmb.value[k] += U.uUp.value[n] * 0.45;      // everything the sky puts on the street, for patching broken pixels. .45 is the street's envMapIntensity
    // shadows follow the view, snapped to whole texels so edges don't crawl
    const top = Math.min(260, Math.hypot(Wd, Hd) / 2 / scale + (mode ? 40 : 14)), span = lerp(top, 95, lo), cx = env.cine ? vx : lerp(camX, focus.x + Math.sin(camYaw) * 55, lo), cy = env.cine ? vy : lerp(camY - (mode === 1 ? 22 : 0), focus.y - Math.cos(camYaw) * 55, lo), tx = span * 2 / quality.shadow * 4, sxx = Math.round(cx / tx) * tx, syy = Math.round(cy / tx) * tx;
    sun.position.set(sxx + sd.x * 300, sd.y * 300, syy + sd.z * 300); sun.target.position.set(sxx, 0, syy); const sc = sun.shadow.camera; if (sc.right !== span) { sc.left = sc.bottom = -span; sc.right = sc.top = span; sc.near = 20; sc.far = 640; sc.updateProjectionMatrix(); }
    U.uHeat.value = far && !env.cine ? lo * (1 - night) * (1 - over) * (1 - env.wet) * clamp(1 - Math.abs(H - 14.5) / 4, 0, 1) * SKY.hot : 0;      // only from down low. from up top it just looks broken
    const mirror = COCKPIT.look(focus, quality.mir || 0); nighAt(focus, lo, sd); sight(sd, sxx, syy, span, mirror);
    // light map window
    PHOTO.update(cx, cy);
    const lh = Math.ceil(lerp(top * 1.02 + 10, 210, lo) / 8) * 8 + 4, lt = lh / 12; U.uLMc.value.set(Math.round(cx / lt) * lt, Math.round(cy / lt) * lt, lh); wetStart(focus, lo);      // it moves 32 texels at a time, or the soft copies of it crawl
    const inLM = (x, y, r) => Math.abs(x - cx) < lh + r && Math.abs(y - cy) < lh + r, edge = (x, y) => clamp((lh + 12 - Math.max(Math.abs(x - cx), Math.abs(y - cy))) / 30, 0, 1);

    U.uSunL.value.copy(sun.color).multiplyScalar(sun.intensity * (1 - night)); U.uSunD.value.copy(sd); uTrace.value = quality.trace === false ? 0 : 1;
    WORLD.mats.wire.opacity = lerp(clamp(scale / 15, 0.2, 0.75), 0.8, lo); WORLD.mats.wire.uLow.value = lo; drawTrees(vx, vy, viewR); GANTRY.draw(vx, vy); BOARDS.draw(vx, vy); GRASS.draw(renderer, scene, camera, lo > 0.2 && !FLOOD.solid, quality.px); drawFences(vx, vy, viewR, dt); drawProps(vx, vy, night, inLM, dt, viewR); drawSignals(inLM, night);
    drawVehicles(night, inLM, lo > 0.5 ? edge : null); drawPeds(); COCKPIT.light(focus, dt, d, night, over);
    for (const f of hooks.frame) f(dt, night, inLM);
    FLOOD.draw(renderer, scene, dt, focus, cx, cy, lerp(top, 70, lo), sun, hemi, quality.px > 0.75 ? 384 : 256);
    stepParticles(dt);
    for (const [P, n] of [[pA, pnA], [pB, pnB], [pC, pnC]]) { const k = P.g.instanceCount = Math.min(PMAX, n); if (k) for (const b of [P.p, P.c, P.k]) { b.updateRange.count = k * b.itemSize; b.needsUpdate = true; } }      // only as many as there are. it used to send all 1700 every frame, most of them empty
    pB.m.uniforms.uPxH.value = camera.projectionMatrix.elements[5] * renderer.domElement.height / 2; pA.m.uniforms.uAmb.value.setRGB(...d[3]).multiplyScalar(0.5 + d[2] * 0.12);
    // only send the new skid marks, not all 2600. if the last batch never went out, send that too
    dTop = Math.max(dTop, dHi); dg.setDrawRange(0, dTop * 6);
    if (dHi) { for (const [b, n] of [[dp, 18], [dc, 24]]) { const u = b.updateRange, w = u.count > 0, lo = w ? Math.min(u.offset, dLo * n) : dLo * n, hi = Math.max(w ? u.offset + u.count : 0, dHi * n); u.offset = lo; u.count = hi - lo; b.needsUpdate = true; } dLo = DMAX; dHi = 0; }
    lmMesh.geometry.instanceCount = ln; if (ln) for (const b of [lPos, lCol, lDir, lCut]) { b.updateRange.count = ln * b.itemSize; b.needsUpdate = true; }
    rainMesh.visible = env.rain > 0.02; rainMesh.material.uniforms.uA.value = env.rain * (far ? 0.5 : 0.75); rainMesh.material.uniforms.uF.value.set(far ? camera.position.x : cx, 0, far ? camera.position.z : cy, far ? 60 : span * 1.8);

    heights(cx, cy, lerp(top * 1.35 + 20, 200, lo)); renderer.info.reset();
    if (thrift.dark) ln = 0; if (ln || U.uLit.value) { renderer.setRenderTarget(lmT); renderer.setClearColor(0, 1); renderer.clear(); renderer.autoClear = false; renderer.render(lmScene, fsCam); } U.uLit.value = ln ? 1 : 0;      // no lights on, no light map. shaders.js skips it too
    wetDraw(mirror); if (mirror) { mirE.setFromProjectionMatrix(M4.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)); for (const m of moving) sift(m, false, true); GRASS.hide(true); } COCKPIT.mirrors(renderer, scene, focus, quality.mir || 0); if (mirror) { for (const m of moving) sift(m); GRASS.hide(false); } window.GRANS?.film(peek);      // the mirrors look the other way, so they get their own pile
    // on a rainy night the moon's so dim you can barely find a shadow, so the shadows take turns with the mirrors. a flash of lightning or a jump across town gets fresh ones
    shOdd = !shOdd; const rest = thrift.rest || sun.intensity < 0.15 && Math.hypot(sxx - shX, syy - shY) < 12 && (COCKPIT.on && quality.mir === 2 ? !!mirror : shOdd); if (!rest) { shX = sxx; shY = syy; }
    renderer.shadowMap.autoUpdate = !rest; renderer.autoClear = true; renderer.setRenderTarget(hdr); renderer.render(scene, camera); if (thrift.depth && hdr.samples) toss("COLOR_ATTACHMENT0"); for (let i = 0; i < thrift.again; i++) renderer.render(scene, camera); renderer.shadowMap.autoUpdate = true;      // again and last are only for ?stress=draws
    // not in the driver's seat. the dash is 40 cm away with its own depth, and that view has the least room to spare
    const occ = occA && !COCKPIT.on; if (occ) { const e = camera.projectionMatrix.elements, q = matOcc.uniforms; q.tD.value = hdr.depthTexture; q.uPx.value.set(1 / occA.width, 1 / occA.height); q.uFull.value.set(hdr.width, hdr.height); q.uNF.value.set(camera.near, camera.far); q.uPr.value.set(1 / e[0], 1 / e[5], 0, 0); q.uFar.value = lo > 0.5 ? 130 : 900; pass(matOcc, occA); matOB.uniforms.tA.value = occA.texture; matOB.uniforms.uPx.value.set(1 / occA.width, 1 / occA.height); pass(matOB, occB); }
    // shafts, when the sun is somewhere ahead. it can be off the screen a little and still reach in
    let ray = 0; if (rayT && !COCKPIT.on && lo > 0.5 && seen.y > 0.02 && night < 0.5) { V.set(camera.position.x + seen.x * 900, camera.position.y + seen.y * 900, camera.position.z + seen.z * 900).applyMatrix4(camera.matrixWorldInverse); if (V.z < -1) { V.applyMatrix4(camera.projectionMatrix); const q = matRay.uniforms, m = Math.max(Math.abs(V.x), Math.abs(V.y)); ray = clamp((2.6 - m) / 1.4, 0, 1) * (1 - over) * clamp(d[2] / 2.5, 0, 1) * lerp(0.5, 0.16, clamp(seen.y * 1.6, 0, 1)); if (ray > 0.004) { q.tD.value = hdr.depthTexture; q.uSunP.value.set(V.x / 2 + 0.5, V.y / 2 + 0.5); q.uAsp.value = camera.aspect; pass(matRay, rayT); } else ray = 0; } }
    const u = matComp.uniforms; u.tA.value = hdr.texture; u.tO.value = occ ? occB.texture : null; u.uOcc.value = occ ? 0.85 : 0; u.tB.value = bloomA[0].texture; u.tR.value = ray ? rayT.texture : null; u.uRay.value.set(...d[1]).multiplyScalar(ray); u.uGrade.value = (1 - night) * (1 - over * 0.7); u.uBloom.value = quality.bloom ? 0.17 : 0; u.uExp.value = d[8] * (1 + 0.6 * gray); u.uT.value = U.uT.value; u.uFlash.value = env.flash * 0.5; u.uHurt.value = env.hurt; u.uGrey.value = env.grey; u.uSat.value = d[10] * (1 - over * 0.25);
    u.uTint.value.set(...d[9]); u.uLift.value.set(0.0, 0.004, 0.012); u.uAb.value = 0.004 + shake * 0.0022; for (let i = 0; i <= thrift.last; i++) { blooms(); pass(matComp, null); } window.GRANS?.show(renderer, matComp); owe();
  }
  // one more look at the town from somewhere else, drawn small into t. the doorbell camera uses it (grandmas.js)
  function peek(c, t) {
    mirE.setFromProjectionMatrix(M4.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); sharpM = c.projectionMatrix.elements[5] * t.height / 2; for (const m of moving) sift(m, false, true); const au = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false; renderer.autoClear = true; renderer.setRenderTarget(t); const v = sky.visible, r = U.uFadeR.value; sky.visible = true; U.uCam.value.copy(c.position); U.uFadeR.value = 0.01; renderer.render(scene, c); sky.visible = v; U.uCam.value.copy(camera.position); U.uFadeR.value = r; renderer.shadowMap.autoUpdate = au; for (const m of moving) sift(m);
  }
  function blooms() {
    if (!quality.bloom) return;
    let src = hdr; bloomA.forEach((t, i) => { matDown.uniforms.tA.value = src.texture; matDown.uniforms.uPx.value.set((i ? 0.5 : 1) / src.width, (i ? 0.5 : 1) / src.height); matDown.uniforms.uFirst.value = i ? 0 : 1; pass(matDown, t); src = t; });
    renderer.autoClear = false; for (let i = bloomA.length - 1; i > 0; i--) { matUp.uniforms.tA.value = bloomA[i].texture; matUp.uniforms.uPx.value.set(1 / bloomA[i].width, 1 / bloomA[i].height); pass(matUp, bloomA[i - 1]); } renderer.autoClear = true;
  }
  function pass(m, t) { fsQuad.material = m; renderer.setRenderTarget(t); renderer.render(fsScene, fsCam); }

  function drawTrees(x, y, R) {
    // two sets. from up top it's these, from down low they only throw the shadows and plants.js draws the rest. in each set of those, close ones and far ones
    const lo = !!low && (env.cine || GLIDE.low > 0.2), det = PLANTS.D.value = quality.px >= 1 ? 1.5 : quality.px > 0.6 ? 1 : 0.7, near = (PLANTS.SWAP * det) ** 2, each = f => { for (const t in trees) { f(trees[t]); if (low) { f(low[t].near); f(low[t].far); } } };
    R = Math.min(R, lo ? (det > 1 ? 270 : det === 1 ? 210 : 180) : 330); const k = Math.round(x / 24) + "," + Math.round(y / 24) + "," + WORLD.version + "," + Math.round(R / 40) + lo + det; if (env.treeHit > 0) env.treeHit -= frameDt; else if (k === treeKey) return each(again); treeKey = k; PLANTS.R.value = R + 15;      // the flat ones in far.js start here. a phone hands over sooner, that's what pays for having this many
    each(m => { m.count = 0; }); for (const t in trees) trees[t].hide = lo;
    const all = []; for (const c of WORLD.near(x, y, R + 30)) for (const t of c.trees) { const d = (t.x - x) ** 2 + (t.y - y) ** 2; if (d < (t.k === "bush" && lo ? Math.min(R + 30, 170) : R + 30) ** 2) all.push(d, t); }
    const put = (m, t) => { if (t.hit) m.setMatrixAt(m.count, BUMP.pose(t, M4)); else place(m, m.count, t.x, t.y, t.z || 0, t.a, 0, 0, t.s); m.A.iCol.setXYZ(m.count, ...t.col); m.count++; };
    for (let i = 0; i < all.length; i += 2) { const t = all[i + 1], k = t.k === "oak" && t.a > Math.PI ? "oak2" : t.k, m = trees[k]; if (m.count >= m.max || t.gone) continue; put(m, t); if (!lo) continue; const { near: n, far: f } = low[k], c = all[i] < near && n.count < n.max; if (c) put(n, t); f.skip[f.count] = c ? 1 : 0; put(f, t); }
    each(done);
  }
  // there are hundreds of panels, so they only get sorted out when you've moved, or while one's in the air
  let fenceKey = ""; function drawFences(x, y, R, dt) {
    R = Math.min(R, 230); const k = Math.round(x / 20) + "," + Math.round(y / 20) + "," + WORLD.version + "," + Math.round(R / 30); if (env.fenceHit > 0) env.fenceHit -= dt; else if (k === fenceKey) return again(fence); fenceKey = k; fence.count = 0;
    for (const c of WORLD.near(x, y, R + 25)) for (const p of c.fences) { if (Math.abs(p.x - x) > R + 25 || Math.abs(p.y - y) > R + 25) continue; addProp(fence, p); } done(fence);
  }
  // a mailbox doesn't go anywhere, so work out how it sits once and keep it. the last seven are what it was worked out from
  function still(m, i, p) {
    const z = p.z || 0, px = p.px || 0, pr = p.pr || 0, s = p.s || 1, d = m.instanceMatrix.array, o = i * 16; let k = p.sits;
    if (!k || k[16] !== p.x || k[17] !== p.y || k[18] !== z || k[19] !== p.a || k[20] !== px || k[21] !== pr || k[22] !== s) { place(m, i, p.x, p.y, z, p.a, px, pr, s); if (!k) k = p.sits = new Float64Array(23); for (let j = 0; j < 16; j++) k[j] = d[o + j]; k[16] = p.x; k[17] = p.y; k[18] = z; k[19] = p.a; k[20] = px; k[21] = pr; k[22] = s; return; }
    for (let j = 0; j < 16; j++) d[o + j] = k[j];
  }
  function addProp(m, p, extra) { const i = m.count; if (i >= m.max || p.gone) return; if (p.M) m.setMatrixAt(i, p.M); else if (p.hit) m.setMatrixAt(i, BUMP.pose(p, M4)); else still(m, i, p); m.A.iCol.setXYZ(i, ...hex(p.col)); m.A.iSt.setXYZW(i, extra || 0, 0, 0, 0); m.count++; }
  // they don't all come on at once. every lamp has its own idea of dark, and takes a second to warm up
  const lampOn = (l, night) => night >= 1 ? 1 : clamp((night - 0.06 - ((l.x * 0.37 + l.y * 0.61) % 1 + 1) % 1 * 0.42) * 14, 0, 1) * (0.45 + 0.55 * night);
  function drawProps(x, y, dark, inLM, dt, view) {
    let night = dark;
    for (const k in props) props[k].count = 0;
    const R = Math.min(250, view - 15);
    for (const c of WORLD.near(x, y, R)) {
      for (const p of c.props) {
        if (Math.abs(p.x - x) > R || Math.abs(p.y - y) > R) continue;
        const d = (YARD.FAR[p.k] || YARD.NEAR.has(p.k)) && Math.hypot(p.x - x, p.y - y); if (d > (quality.half ? 38 : quality.px < 1 ? 50 : 70)) { if (YARD.FAR[p.k]) addProp(props[p.k + "~"], p); continue; }      // the fancy ones are only for close up
        addProp(props[p.k], p);
      }
      night = dark; if (c.strings && night > 0.02) for (const s of c.strings) { if (s.p && s.p.hit) continue; const k = night * (0.75 + 0.25 * Math.sin(U.uT.value * 2.3 + s.i * 1.9)); if (s.size) glow(s.x, s.y, s.z, s.size * 1.6, s.c[0] * k * 2, s.c[1] * k * 2, s.c[2] * k * 2); if (s.spill) light(s.x, s.y, s.spill, s.c[0] * 0.5 * k, s.c[1] * 0.5 * k, s.c[2] * 0.5 * k); }
      if (dark > 0.02) for (const l of c.lamps) if (!l.off && inLM(l.x, l.y, 20) && (night = lampOn(l, dark)) > 0) { if (l.wall) { const q = l.rgb; light(l.x, l.y, l.wall, q[0] * night * 0.62, q[1] * night * 0.62, q[2] * night * 0.62, 0, l.z); if (l.lot) aim(l.x, l.y, l.z - 0.02, 1.5, q[0] * 5 * night, q[1] * 5 * night, q[2] * 5 * night, 0, 0, -1, 0.02); else if (l.n) aim(l.x - l.n[0] * 0.86, l.y - l.n[1] * 0.86, l.z, 0.8, q[0] * 3 * night, q[1] * 3 * night, q[2] * 3 * night, l.n[0] * 0.85, l.n[1] * 0.85, -0.5); else if (!l.sign) haze(l.x, l.y, l.z, 1.5, q[0] * 0.05 * night, q[1] * 0.05 * night, q[2] * 0.05 * night); shine(l.x, l.y, l.z, l.sign ? 2.6 : 2.2, q[0] * 1.3, q[1] * 1.3, q[2] * 1.3, night); continue; } const k = night, w = l.col; light(l.x, l.y, 27, (w ? 1.55 : 2.1) * k, (w ? 1.45 : 1.02) * k, (w ? 1.25 : 0.3) * k, 0, l.z); shine(l.x, l.y, l.z, 3.2, w ? 5 : 6, w ? 4.4 : 3.6, w ? 3.4 : 1.5, k); aim(l.x, l.y, l.z - 0.02, 1.7, 7 * k, (w ? 6.2 : 4.2) * k, (w ? 5 : 1.7) * k, 0, 0, -1, 0.02); }
    }
    for (const p of env.loose || []) if (Math.abs(p.x - x) < R && Math.abs(p.y - y) < R) addProp(props[p.k], p);
    for (const p of DANCE.show()) if (Math.abs(p.x - x) < R && Math.abs(p.y - y) < R) addProp(props[p.k], p);
    for (const p of TRAINS.show(x, y)) addProp(props[p.k], p);
    for (const p of DIGGER.show(x, y, R)) addProp(props[p.k], p);
    if (SAVE.crime) for (const p of env.items || []) if (!p.hide && Math.abs(p.x - x) < R && Math.abs(p.y - y) < R) addProp(props[p === GAME.S.carry && p.k === "gator" ? "gatorheld" : p.k], p);
  }
  const SIG = { g: [0.1, 2.6, 0.7], y: [3, 1.7, 0.1], r: [3.2, 0.12, 0.08] };
  function drawSignals(inLM, night) {
    const m = props.signal;
    for (const s of sigArms) { if (!inLM(s.x, s.y, 5)) continue; addProp(m, s); if (s.hit) continue; const st = window.signalState ? signalState(s.c, s.axis) : "r", c = SIG[st], o = st === "r" ? 0.42 : st === "g" ? -0.42 : 0, lx = Math.sin(s.a), ly = -Math.cos(s.a); for (const e of [0, -2.1]) glow(s.hx + lx * (o + e), s.hy + ly * (o + e), s.z + 5.72, 1.35, c[0] * 1.4, c[1] * 1.4, c[2] * 1.4); shine(s.hx, s.hy, 5.7, 2.4, c[0] * 2, c[1] * 2, c[2] * 2, 0.3 + night * 0.7); if (night > 0) light(s.hx, s.hy, 9, c[0] * (0.1 + night * 0.3), c[1] * (0.1 + night * 0.3), c[2] * (0.1 + night * 0.3)); }
    for (const k in props) done(props[k]);
  }
  let frameDt = 0.016;
  let tickV = 0;
  const WHEEL = { digger: 0.4, minidigger: 0.25, compact: 0.315, tantrum: 0.305, muscle: 0.345, pickup: 0.4, suv: 0.38, van: 0.36, stepvan: 0.39, yourex: 0.39, truck: 0.46, hauler: 0.5, tbox: 0.5, ttank: 0.5, tpipe: 0.5, tscrap: 0.5, tboat: 0.31, tjet: 0.28, tjunk: 0.32, bus: 0.5, swat: 0.48, lifted: 0.54, ratrod: 0.32, sxs: 0.33, cart: 0.35, dirtbike: 0.34, quad: 0.275, possum: 0.33, badidea: 0.305, scooter: 0.215, minibike: 0.19, earlybird: 0.27, creek: 0.33, getter: 0.375, dreamsicle: 0.345, whale: 0.392, heeler: 0.435, slab: 0.345, junebug: 0.33, ambulance: 0.4, firetruck: 0.52, bucket: 0.46, jacked: 0.66, f409: 0.43 };      // how big around the tires are
  const NOB = [0, 0, 0];
  // the close up cars, one at a time as they come out of the shop. putting one out still costs a phone most of a frame, so once you're playing it's the kinds you're looking at and the rest get one a second
  const wanted = new Set(); function putOut() {
    let i = vehTodo.findIndex(f => wanted.has(f.t) && SHOP.ready("car", f.t)); if (i < 0 && (GAME.S.state === "title" || tickV % 30 === 0)) i = vehTodo.findIndex(f => SHOP.ready("car", f.t)); if (i >= 0) vehTodo.splice(i, 1)[0]();
  }
  function drawVehicles(night, inLM, edge) {
    tickV++;
    if (vehTodo.length && tickV % 3 === 0) putOut();
    for (const t in veh) { veh[t].count = vehRuff[t].count = 0; if (vehNear[t]) vehNear[t].count = nearRuff[t].count = vehGlass[t].count = 0; } under.count = 0; SEATS.sat.length = 0; const pxm = camera.projectionMatrix.elements[5] * renderer.domElement.height / 2;
    const on = a => { const k = (a.id * 0.37) % 1; return night > 0.08 + k * 0.4 || env.rain > 0.15 + k * 0.4 ? 1 : 0; }, inMine = COCKPIT.on ? car : null;
    for (const a of window.cars || cars) {
      if (a.half || !veh[a.type]) continue; if (!inLM(a.x, a.y, 12) || UNDER.gone(camera.position, U.uHole.value, U.uFocus.value.y, a.x, a.y, a.z || 0)) continue; const near = vehNear[a.type], dr = a.spec.tow ? a.rig && a.boss : a.driver, big = pxm / Math.max(1, Math.hypot(a.x - camera.position.x, (a.z || 0) - camera.position.y, a.y - camera.position.z)); a.fine = big > (a.top || a.posted ? 9 : a.fine ? 21 : 24); a.behind = Math.hypot(a.x - camera.position.x, a.y - camera.position.z) < (a.behind ? 18 : 16); const shot = a === car || inside(eyes, a.x, (a.z || 0) + 1, a.y, a.len) || mirOn && a.behind && inside(mirE, a.x, (a.z || 0) + 1, a.y, a.len), fine = near && a.fine && shot && near.count + nearRuff[a.type].count < near.max, hurt = WRECK.pack(a) + (a.ajar ? DOORS.bits(a) & ~(a.gone_ || 0) : 0), tidy = fine ? near : veh[a.type], m = !hurt && a !== inMine && !tidy.grate && thrift.calm ? tidy : (fine ? nearRuff : vehRuff)[a.type], i = m.count;      // out of the picture it's only a shadow, so the plain one will do. the mirrors are small, so in there it has to be twice as close to get the nice one
      if (!near && a.fine && shot) wanted.add(a.type);
      if (i >= m.max) continue;
      a.show = Math.min(1, (a.show ?? 1) + frameDt / 2); const grown = a.vis = edge && a !== car ? Math.min(a.show, edge(a.x, a.y)) : 1; if (grown < 0.02) continue;      // way down the road they grow out of nothing instead of popping in. they're a few pixels tall out there
      const lit = dr && (a.lamp ?? on(a)) ? 1 : 0, siren = a.siren ? 1 : 0, wreck = (a.lit = lit, a.dead) ? 1 : clamp(1 - a.hp / a.spec.hp, 0, 0.9) * 0.9;
      if (a.up === undefined || ((tickV + a.id) & 7) === 0) { const k = (a.z || 0) < 0.5 ? kerbAt(a.x, a.y) : 0, g = (k || groundAt(a.x, a.y, a.z || 0).road ? 0.118 : 0.062) + (a.hop === undefined ? k * CURB : 0); a.on = k * CURB; if (a.up === undefined) a.lift = g; a.up = g; } a.lift += (a.up - a.lift) * Math.min(1, frameDt * 9);      // the pavement has a thickness. tires go on top of it, not in it
      const lamps = BULBS.at[a.type], turn = dr && !a.dead && !(a.spec.bike && a.spec.dirt) ? Math.sign(a.sig || 0) : 0, blink = turn && (U.uT.value * 1.4 + a.id * 0.37) % 1 < 0.5;      // the last number in iSt.y's pile is whether it's lit this half of the blink. shaders.js takes it apart
      const B = a.spec.bike ? BIKES.stand(a) : NOB; place(m, i, a.x, a.y, B[2] + (a.z || 0) + (a.bob || 0) + a.lift + (a.type === "ratrod" ? 0.03 : 0) - (a.sinking || 0) * 1.1 - (a.squash || 0), a.a, (a.pitch || 0) + (a.nose || 0) + B[0], (a.roll || 0) + (a.tip || 0) + B[1], grown); m.A.iCol.setXYZ(i, ...hex(a.color)); m.A.iSt.setXYZW(i, a.dead ? 0 : lit, (a.brake && dr && !a.dead ? 1 : 0) + (turn ? (turn < 0 ? 2 : 4) + (lamps.both ? 8 : 0) + (lamps.swap ? 16 : 0) + (blink ? 32 : 0) : 0), a.top ? -a.top : siren, a.dead ? 1 : wreck); { const fx = Math.sin(a.a), fy = -Math.cos(a.a); a.spin = ((a.spin || 0) + (a.vx * fx + a.vy * fy + (a.roast || 0) * 21) * frameDt / (WHEEL[a.type] || 0.34)) % (Math.PI * 2); m.A.iMo.setXYZW(i, a.wheel || 0, a.roast > 0.1 ? a.spin + 100 : a.spin, dr && !a.dead ? 1 + (a.id * 0.37) % 0.99 + (a === inMine ? 2 : 0) : 0, hurt); const R = a.hop === undefined ? null : a.ride; if (R) m.A.iRide.setXYZW(i, R[0], R[1], R[2], R[3]); else m.A.iRide.setXYZW(i, 0, 0, 0, 0); } m.count++;
      if (fine && a !== inMine && !a.spec.bike) { const w = vehGlass[a.type], j = w.count++; for (const [q, b] of [[m.instanceMatrix, w.instanceMatrix], [m.A.iCol, w.A.iCol], [m.A.iSt, w.A.iSt], [m.A.iMo, w.A.iMo]]) { const s = q.itemSize; for (let e = 0; e < s; e++) b.array[j * s + e] = q.array[i * s + e]; } if (a.driver && !a.out && !a.dead && folk && !a.spec.bike && !(a === car && DIGGER.rides(a)) && ((env.camMode || 0) < 2 || Math.hypot(a.x - camera.position.x, a.y - camera.position.z) < 30)) { const y = (a.z || 0) + 1; if (inside(eyes, a.x, y, a.y, 1.5) || mirOn && inside(mirE, a.x, y, a.y, 1.5)) SEATS.ride(a, m, i); } }
      if (a.spec.bike && a.driver && !a.dead && folk && shot) SEATS.ride(a, m, i);      // nothing around them, so you see them from anywhere
      const fx = Math.sin(a.a), fy = -Math.cos(a.a), L = a.len / 2;
      if (under.count < under.max) { Eu.set(0, -a.a, 0); Q.setFromEuler(Eu); M4.compose(V.set(a.x, (a.z || 0) + 0.15 + (a.on || 0), a.y), Q, S.set(a.wid * (quality.occ ? 1.45 : 1.75) * grown, 1, a.len * (quality.occ ? 1.2 : 1.32) * grown)); under.setMatrixAt(under.count++, M4); }
      const bk = a.spec.bike, one = bk && a.spec.two; if (lit && !a.dead && !a.spec.tow) for (const k of bk ? one ? [0] : [-0.1, 0.1] : [-0.62, 0.62]) light(a.x + fx * L - fy * k, a.y + fy * L + fx * k, 34, 1.5 * grown, 1.38 * grown, 1.12 * grown, 1, a.a, beamCut(a));
      if (blink) for (const q of lamps.front) if (q.x * turn > 0) bulb(m, i, a, q, 1, 0.5, 4, 1.5, 0.08, 0.35);
      if (blink) for (const q of lamps.rear) if (q.x * turn > 0) bulb(m, i, a, q, -1, lamps.both ? 0.6 : 0.5, 4, 1.5, 0.08, 0.35);
      if (lit && !a.dead) for (const q of lamps.head) if (!(blink && lamps.swap && q.x * turn > 0)) bulb(m, i, a, q, 1, q.size, 4.5 * q.k * grown, 4.2 * q.k * grown, 3.5 * q.k * grown);
      if (dr && !a.dead && (a.brake || lit)) { const k = (a.brake ? 3.6 : 1.3) * grown * (0.35 + 0.65 * night); for (const q of lamps.tail) if (!(turn && lamps.both && q.x * turn > 0.3)) bulb(m, i, a, q, -1, q.size * (a.brake ? 1.2 : 0.9), k * q.k, k * q.k * 0.03, k * q.k * 0.015); }
      if (dr && !a.dead && (a.brake || lit)) for (const k of bk ? [0] : [-0.6, 0.6]) shine(a.x - fx * L - fy * k, a.y - fy * L + fx * k, 0.8, 1.5, a.brake ? 3 : 1.6, 0.08, 0.05, (0.4 + night * 0.6) * grown); if (a.driver && !a.dead && (a.brake || lit) && (thrift.brakes || night > 0.02 || env.wet > 0.05)) light(a.x - fx * L * 0.96, a.y - fy * L * 0.96, a.brake ? 8 : 5, a.brake ? 1.5 : 0.4, a.brake ? 0.05 : 0.015, 0.02, 2, a.a + Math.PI);
      if (siren) { const f = Math.sin(U.uT.value * 17) > 0, k = 0.5 + night * 0.7; light(a.x - fy * (f ? -4 : 4), a.y + fx * (f ? -4 : 4), 24, f ? 1.7 * k : 0.05, 0.05, f ? 0.04 : 2.4 * k); for (const q of f ? lamps.red : lamps.blue) bulb(m, i, a, q, 0, 1.6, f ? 5 : 0.2, 0.3, f ? 0.2 : 6); }
      if (a.type === "taxi" && lit) for (const q of lamps.sign) bulb(m, i, a, q, 0, 1.3, 1, 0.8, 0.2);
    }
    { const k = U.uHole.value.z ? UNDER.k * lerp(0.3, 0.7, night) : 0; if (k > 0.01) light(U.uHole.value.x, U.uHole.value.y, U.uHole.value.z * 1.5, k, k * 0.98, k * 0.94); }      // it's dark under there, and so is half the cars
    STUPID.draw(inLM); drawLoose(inLM); for (const t in veh) { done(veh[t]); if (vehNear[t]) { done(vehNear[t]); done(vehGlass[t]); if (nearRuff[t].count || nearRuff[t].visible) done(nearRuff[t]); } if (vehRuff[t].count || vehRuff[t].visible) done(vehRuff[t]); if (vehLoose[t].count || vehLoose[t].visible) done(vehLoose[t]); } done(under);
  }
  // pieces that came off, wreck.js moves them. the very first frame draws a speck of one so the first real crash doesn't stutter
  const QL = new THREE.Quaternion(), QC = new THREE.Vector3(); let warmed = false, primed = false;
  function drawLoose(inLM) {
    for (const t in vehLoose) vehLoose[t].count = 0;
    const put = (o, s, m = vehLoose[o.type]) => { const i = m.count; if (i >= m.max) return; const c = WRECK.MID[o.type][o.z]; Eu.set(o.p, -o.a, o.r); QL.setFromEuler(Eu); QC.set(c[0], c[1], c[2]).multiplyScalar(s).applyQuaternion(QL); M4.compose(V.set(o.x - QC.x, o.h - QC.y + 0.1, o.y - QC.z), QL, S.set(s, s, s)); m.setMatrixAt(i, M4); m.A.iCol.setXYZ(i, ...hex(o.col)); m.A.iSt.setXYZW(i, 0, 0, -(o.top || 0), o.burnt ? 1 : o.wear ?? 0.25); m.A.iMo.setXYZW(i, 0, o.spin, 0, -o.z); m.count++; };
    if (!warmed) { warmed = true; const f = camLook; put({ type: "sedan", z: 1, x: f.x, y: f.z, h: f.y, a: 0, p: 0, r: 0, col: 0, spin: 0 }, 0.001); }
    if (!primed && nearRuff.sedan) { primed = true; const f = camLook; for (const m of [vehRuff.sedan, nearRuff.sedan]) put({ type: "sedan", z: 1, x: f.x, y: f.z, h: f.y, a: 0, p: 0, r: 0, col: 0, spin: 0 }, 0.001, m); }      // same for the first dent
    // a hood or a trunk that's just open (v.popped, see drag.js). same piece, stood up on its hinge by the windshield
    for (const v of cars) if (v.popped && !v.dead && inLM(v.x, v.y, 6)) for (const k in v.popped) { const z = +k, M = WRECK.MID[v.type][z], h = WRECK.HALF[v.type][z][2], th = v.popped[k], e = z === 3 ? -1 : 1, l = M[2] - e * h + e * h * Math.cos(th), c = Math.cos(v.a), s = Math.sin(v.a); put({ type: v.type, z, col: v.color, x: v.x + M[0] * c - l * s, y: v.y + M[0] * s + l * c, h: (v.z || 0) + (v.lift || 0) - 0.1 + M[1] + h * Math.sin(th), a: v.a, p: -e * th, r: 0, spin: 0 }, 1); }
    // a front door somebody's got open, swung out from its front edge (doors.js)
    for (const v of cars) if (v.ajar && !v.dead && inLM(v.x, v.y, 6)) for (const q in v.ajar) { const z = +q, th = v.ajar[q].th; if (th < 0.02 || (v.gone_ || 0) >> z - 1 & 1) continue; const M = WRECK.MID[v.type][z], H = WRECK.HALF[v.type][z], e = z === WRECK.Z.left ? -1 : 1, hx = M[0], hz = M[2] - H[2], x = hx + e * Math.sin(th) * H[2], l = hz + Math.cos(th) * H[2], c = Math.cos(v.a), s = Math.sin(v.a); put({ type: v.type, z, col: v.color, x: v.x + x * c - l * s, y: v.y + x * s + l * c, h: (v.z || 0) + (v.lift || 0) + (v.bob || 0) - 0.1 + M[1], a: v.a - e * th, p: 0, r: 0, spin: 0, top: v.top, wear: clamp(1 - v.hp / v.spec.hp, 0, 0.9) * 0.9 }, 1); }
    for (const o of WRECK.loose) { if (!inLM(o.x, o.y, 4)) continue; put(o, 1); if (under.count < under.max && o.h < 3) { Eu.set(0, -o.a, 0); QL.setFromEuler(Eu); const g = groundAt(o.x, o.y, o.h).z; M4.compose(V.set(o.x, g + 0.14, o.y), QL, S.set(o.hx[o.w && o.r < 1 ? 0 : o.w ? 1 : 0] * 2.6 + 0.2, 1, o.hx[2] * 2.6 + 0.2)); under.setMatrixAt(under.count++, M4); } }
  }
  const stand = (m, i, x, y, z, yaw, pitch, roll, s, tall, wide) => { place(m, i, x, y, z, yaw, pitch, roll, s); M4.scale(S.set(wide * tall, tall, wide * tall)); m.setMatrixAt(i, M4); };
  function drawPeds() {
    if (folk) { FOLK.draw(env.people || [], stand, hex, done, camera.position, quality.shadow < 1024); DOGS.draw(env.people || [], camera.position, quality.shadow < 1024); return; }
    let n = 0; const m = peds, A = m.A;
    for (const p of env.people || []) {
      if (n >= m.max || p.hidden) continue;
      if (p.down) place(m, n, p.x + Math.sin(p.a) * 0.8, p.y - Math.cos(p.a) * 0.8, (p.z || 0) + 0.16, p.a, Math.min(1, (p.downT || 1) * 5) * Math.PI / 2, 0, 1.18); else place(m, n, p.x, p.y, p.z || 0, p.a, p.amp > 0.9 ? -0.16 : 0, 0, 1.18); if (p.wide) { M4.fromArray(m.instanceMatrix.array, n * 16); M4.scale(S.set(p.wide, p.tall, p.wide)); m.setMatrixAt(n, M4); }
      A.iA.setXYZW(n, p.phase || 0, p.down ? 0.4 : p.amp ?? 0, p.down ? 2 : p.pose || 0, p.gun ? 1 : 0); A.iShirt.setXYZ(n, ...hex(p.shirt)); A.iPants.setXYZ(n, ...hex(p.pants)); A.iSkin.setXYZ(n, ...hex(p.skin)); A.iHair.setXYZ(n, ...hex(p.hair)); n++;
    }
    m.count = n; done(m);
  }
  function drawHeli(h) { heli.count = h ? 1 : 0; rotor.visible = !!h; if (h) { place(heli, 0, h.x, h.y, h.z, h.a, h.tilt || 0, h.roll || 0, 1.15); heli.A.iSt.setXYZW(0, 0, 0, 1, 0); heli.A.iCol.setXYZ(0, 1, 1, 1); rotor.position.set(h.x, h.z + 3.35, h.y); rotor.rotation.y = U.uT.value * 31; } done(heli); }
  function setMarkers(list) { marker.forEach((g, i) => { const t = list[i]; g.visible = !!t; if (!t) return; const p = 1 + Math.sin(U.uT.value * 4) * 0.05, r = t.r || 4; g.position.set(t.x, Math.max((t.z || 0) + 0.17, FLOOD.y + 0.04), t.y); g.scale.set(r * p, 1, r * p); g.tube.scale.y = t.r < 2 ? 2.4 : 9; g.tube.position.y = g.tube.scale.y / 2; g.tube.visible = Math.hypot(camera.position.x - t.x, camera.position.z - t.y) > r + 1.5 || camera.position.y > 14; C.set(t.col); g.ring.material.color.copy(C).multiplyScalar(1.5); g.tube.material.uniforms.c.value.copy(C).multiplyScalar(camera.position.y > 40 ? 1 : clamp((Math.hypot(camera.position.x - t.x, camera.position.z - t.y) - r) / 26, 0.1, 1));      // thins out as you get to it, or the whole screen goes green
      light(t.x, t.y, r * 2.6, C.r * 0.9, C.g * 0.9, C.b * 0.9); }); }

  function project(x, y, h = 0) { V.set(x, h, y).project(camera); return [(V.x + 1) / 2 * Wd, (1 - V.y) / 2 * Hd, V.z < 1]; }
  // where the mouse ray meets height h
  function ground(mx, my, h = 0) { V.set(mx / Wd * 2 - 1, 1 - my / Hd * 2, 0.5).unproject(camera).sub(camera.position); if (V.y > -0.01) V.y = -0.01; const t = Math.min(400, (h - camera.position.y) / V.y); return [camera.position.x + V.x * t, camera.position.z + V.z * t]; }
  // paint for a car that only half made it (stupid.js). the same kind the loose parts have, so there's nothing new to get ready
  const halfCar = (t, g) => inst(g, cutPaint(t), 4, [["iCol", 3], ["iSt", 4], ["iMo", 4], ["iRide", 4]]), halfShade = (x, y, z, a, w, l) => { if (under.count >= under.max) return; Eu.set(0, -a, 0); Q.setFromEuler(Eu); M4.compose(V.set(x, z + 0.15, y), Q, S.set(w * 1.5, 1, l * 1.3)); under.setMatrixAt(under.count++, M4); };
  const R3api = { slide, secs, warmUp, soon, inst, halfCar, halfShade, hex, place, done, carShape: t => veh[t] && veh[t].geometry, carGeo(t) { const i = vehTodo.findIndex(f => f.t === t); if (i >= 0) vehTodo.splice(i, 1)[0](); return (vehNear[t] || veh[t] || veh.truck).geometry; }, lateCars: only => lateCars(only), allCars() { while (vehTodo.length) vehTodo.shift()(); }, names() { for (const [w, l] of [["far car", veh], ["car", vehNear], ["glass", vehGlass], ["parts", vehLoose], ["far rough car", vehRuff], ["rough car", nearRuff], ["prop", props], ["tree", trees]]) for (const t in l) if (l[t]) l[t].name = w + " " + t; }, get scene() { return scene; }, eye: { x: 0, y: 0 }, get low() { return low; }, trees, init, frame, behind, project, ground, light, glow, aim, haze, puff, skid, splat, drawHeli, setMarkers, setQuality, quality, thrift, resize, reshade() { shadowRoom(sun); U.uNighK.value = 0; }, get hdr() { return hdr; }, sunDir, dayAt, darkAt, get renderer() { return renderer; }, get camera() { return camera; } };
  return R3api;
})();
