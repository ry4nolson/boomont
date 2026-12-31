// high water in the street. env.flood is how deep it is, in meters.
// it's muddy, so it gets drawn first and solid, and the chip never shades the street underneath. what you can still make out down there
// (pavement, stripes, curbs) comes from a small map drawn from above. the same map knows where everything standing in the water is, for the waterlines.
// the underpass on college fills up on its own (dip.js). then this only draws that one piece of it, with the same water. it always knows how deep it is there, so it doesn't need the map from above for that
// waves are real: a small patch of water around you that cars, people and pets push on, and it bounces off whatever's standing in it
"use strict";
const FLOOD = (() => {
  const N = 1024, REACH = 1.2, SOLIDS = 1500, PUSH = 40, FULL = 0.3;      // REACH is how many meters out from a pole the waterline knows about it. past FULL deep you can't see the street, so it goes solid
  const own = {
    uFM: { value: null }, uFMc: { value: new THREE.Vector3(0, 0, 60) }, uSim: { value: null }, uSimC: { value: new THREE.Vector4(0, 0, 32, 1 / 256) }, uDeep: { value: 0 }, uDip: { value: new THREE.Vector4() }, uDip2: { value: new THREE.Vector4() },
    uSkyL: { value: new THREE.Color() }, uGndL: { value: new THREE.Color() }, tN: { value: null },
  };
  let mesh, solid, rise, pond, low = false, map, eye, flat, solids, solidScene, sims = [], simScene, simCam, simQuad, stepM, push, pushScene, key = "", on = false, acc = 0, sx = 0, sy = 0, fresh = true;
  const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); return g; };
  const many = (g, n, s, max) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; };
  const top = (b, o = {}) => Object.assign({ depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: b, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }, o);

  const FRAG = `
uniform sampler2D uFM, uSim, tN; uniform vec3 uFMc, uSkyL, uGndL; uniform vec4 uSimC, uDip, uDip2; uniform float uDeep;
void main() {
  vec2 p = vWP.xz; vec3 E = uCam - vWP; float d = length(E); vec3 v = E / d; float c = clamp(v.y, 0., 1.), near = 1. - smoothstep(18., 60., d);
  // small lazy ripples. big ones make it look like the gulf
  vec2 w = (texture2D(tN, p / 9. + uT * vec2(.021, .013)).xy + texture2D(tN, p.yx / 3.7 - uT * vec2(.03, .017)).xy - 1.) * mix(.035, .085, near);
  vec4 big = texture2D(uNoise, p / 53. + uT * .0016); vec3 s = vec3(0.);
  vec2 su = (p - uSimC.xy) / (2. * uSimC.z) + .5, se = min(su, 1. - su); float sk = smoothstep(0., .08, min(se.x, se.y));
  if (sk > 0.) { s = texture2D(uSim, su).rgb; w += (texture2D(uNoise, p / 1.3 - uT * .05).rg - .5) * min(s.b, 1.) * .3 * sk; w += (vec2(texture2D(uSim, su + vec2(uSimC.w, 0.)).r, texture2D(uSim, su + vec2(0., uSimC.w)).r) - s.r) / (2. * uSimC.z * uSimC.w) * -sk * .95; s.b *= sk; }
  if (uRain > .05 && d < 34.) for (int i = 0; i < 2; i++) { vec2 g = p * (1.5 + float(i) * .8), id = floor(g), q = fract(g) - .5; float h = h21(id + float(i) * 17.), t = fract(uT * 1.3 + h); q += (vec2(h, fract(h * 7.3)) - .5) * .5; float r = length(q), k = r - t * .42; w += q / (r + .01) * sin(k * 46.) * smoothstep(.1, 0., abs(k)) * (1. - t) * uRain * .3 * (1. - smoothstep(12., 34., d)); }
  vec3 n = normalize(vec3(-w.x, 1., -w.y));
  // what's under it, bent a little by the ripples. shallow spots show more, and so does looking straight down
  vec2 mu = (p - w * 1.1 - uFMc.xy) / (2. * uFMc.z) + .5, me = min(mu, 1. - mu); float mk = smoothstep(0., .06, min(me.x, me.y)); 
#ifdef POOL
  vec2 dq = p - uDip.xy; float dt = clamp((abs(dot(dq, uDip.zw)) - uDip2.x) / uDip2.y, 0., 1.), deep = max(0., vWP.y + uDip2.z * (1. - dt * dt * (3. - 2. * dt)) - .09); mk = 1.; vec4 m = vec4(.5, max(1. - deep / .16, 1. - (uDip2.w - abs(dot(dq, vec2(-uDip.w, uDip.z)))) / .5) * .985, 0., 0.); m.g = max(m.g, 0.);
#else
  vec4 m = texture2D(uFM, mu) * mk; float deep = max(0., vWP.y - m.b * .6);
#endif
 
  vec3 mud = mix(vec3(.135, .096, .056), vec3(.19, .142, .086), smoothstep(.35, .65, big.r)); float see = exp(-deep * 4.2) * mix(.35, 1., c) * smoothstep(.05, .4, c);
  vec3 bed = mix(vec3(.06, .062, .032), mix(vec3(.3, .26, .2), vec3(.75, .68, .5), smoothstep(.6, .9, m.r)), smoothstep(.1, .4, m.r)); mud = mix(mud, bed, see * mk);
  float g = m.g, edge = smoothstep(.45, 1., g); mud *= 1. - .45 * edge;
  // foam where something pushes through it, a dirty line around whatever's standing in it, and scum drifting down the street
  vec2 fp = p + w * .5; vec4 fn = texture2D(uNoise, fp / 2.7 + uT * vec2(.012, .008)), f2 = texture2D(uNoise, fp.yx / .83 - uT * .02); float lace = fn.r * .55 + f2.g * .45, web = 1. - min(1., abs(fn.g + f2.r - 1.) * 4.);
#ifdef POOL
  if (deep < (lace - .32) * .14) discard;      // so it laps at the street and doesn't stop at a line
#endif
  float foam = smoothstep(.1, .75, min(s.b, 1.) * .95 - .62 + web * .45 + (lace - .5) * 1.6) * smoothstep(.02, .25, s.b), line = smoothstep(.84, .95, g + (lace - .5) * .22 + clamp(s.r, -.1, .1) * step(.4, g)) * .5 * step(g, .995);
  float scum = smoothstep(.6, .68, texture2D(uNoise, p / 23. + w * .3 + uT * vec2(.004, .0025)).g) * smoothstep(.52, .68, lace) * .24 * near; foam = clamp(max(max(foam * .85, line), scum), 0., 1.);
  vec3 lit = (uSkyL * (.5 + .5 * n.y) + uGndL * .12 + uSunL * max(dot(n, uSunD), 0.)) * .3183;
  if (uLit > .5) { vec2 lu = (p - uLMc.xy) / (2. * uLMc.z) + .5; if (min(lu.x, lu.y) > 0. && max(lu.x, lu.y) < 1.) { vec3 L = textureLod(uLM, lu, 0.).rgb; lit += L / (1. + max(L.r, max(L.g, L.b)) * .5) * .5; } }
  vec3 col = mix(mud, vec3(.52, .46, .37), foam) * lit * 1.35;
  // the reflection. sky first, then the trees and buildings around you off the height map, then the real picture of the signs, walls and lights where there is one
  float F = (.03 + .84 * pow(1. - c, 3.4)) * (1. - foam * .8);
  if (F > .03) { vec3 r = reflect(-v, n); r.y = abs(r.y) + .01; vec3 R = mix(uFog, uTopC, smoothstep(.05, .6, r.y));
    if (uMirK.x > .5) { vec4 q = uMirM * vec4(p.x, uMirK.w, p.y, 1.); vec2 u = q.xy / q.w + w * vec2(.22, .7) * mix(.35, 1., near); float l = uMirK.z + 1.2; R = textureLod(uMir, u, l).rgb * .5 + textureLod(uMir, u + vec2(0., .018), l + .6).rgb * .3 + textureLod(uMir, u - vec2(0., .022), l + 1.).rgb * .2; }
    if (uHtB.w > .5) { float o = 0.; vec2 a = normalize(r.xz + 1e-4) + w * 1.6 + (big.gb - .5) * .5; float up = r.y / max(length(r.xz), .05), t = 2.5; for (int i = 0; i < 5; i++) { vec2 u = (p + a * t - uHtB.xy) / (2. * uHtB.z) + .5; if (min(u.x, u.y) > 0. && max(u.x, u.y) < 1.) { vec2 h = textureLod(uHt, u, 2.).rg; float tall = uMirK.x > .5 ? h.r * smoothstep(.3, 1.5, h.r - h.g) : h.r; o = max(o, smoothstep(-.6, 3.2, tall - vWP.y - up * t + (lace - .5) * 2.)); } t *= 2.; }
      R = mix(R, uFog * vec3(.13, .16, .1) + uSkyL * vec3(.01, .014, .006), o * .88); }
    col = mix(col, R, F); }
  col *= 1. - uCloud * smoothstep(.44, .62, texture2D(uNoise, p / 900. + uT * vec2(.0035, .0016)).r);
  float fd = length(p - uCam.xz), fg = 1. - exp(-pow(fd / uFogD, 2.2)); col = mix(col, uFog + uSunL * vec3(1., .86, .66) * pow(max(dot(-v, uSunD), 0.), 7.) * .1, fg);
#ifdef RISE
  float a = smoothstep(0., .12, uDeep - .02 - (big.g - .35) * .3) * mix(.8, 1., smoothstep(.12, .3, uDeep)); gl_FragColor = vec4(col, max(a, foam * step(.03, uDeep)));
#else
  gl_FragColor = vec4(col, 1.);
#endif
}`;
  function init(scene, normals) {
    own.tN.value = normals; const U_ = Object.assign({}, U, own), vert = "varying vec3 vWP; void main() { vWP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vWP, 1.); }";
    const mat = o => new THREE.ShaderMaterial(Object.assign({ uniforms: U_, vertexShader: vert, fragmentShader: GLSL_COMMON + FRAG }, o)); solid = mat({}); rise = mat({ defines: { RISE: 1 }, transparent: true }); pond = mat({ defines: { POOL: 1 } });
    mesh = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000, 8, 8).rotateX(-Math.PI / 2), solid); mesh.visible = false; mesh.frustumCulled = false; scene.add(mesh);
    // the map. red is what's down there, blue is how high it comes up, green is how close you are to something solid
    map = new THREE.WebGLRenderTarget(N, N, { depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); map.texture.anisotropy = 4; own.uFM.value = map.texture;
    eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400); eye.up.set(0, 0, -1); eye.layers.set(5);
    flat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uFMc: own.uFMc }, vertexShader: "uniform vec3 uFMc; varying float h; void main() { vec4 w = modelMatrix * vec4(position, 1.); h = w.y; gl_Position = vec4((w.xz - uFMc.xy) / uFMc.z, -h * .5, 1.); }", fragmentShader: "varying float h; void main() { if (h > .62) discard; float k = h > .125 && h < .15 ? 1. : h > .15 ? .72 : h > .08 ? .5 : .4; gl_FragColor = vec4(k, 0., max(h, 0.) / .6, 1.); }" });
    { const g = quad(); solids = { p: many(g, "iP", 4, SOLIDS), q: many(g, "iQ", 2, SOLIDS), g }; const m = new THREE.Mesh(g, new THREE.ShaderMaterial(top(THREE.MaxEquation, { uniforms: { uFMc: own.uFMc }, vertexShader: `attribute vec4 iP; attribute vec2 iQ; uniform vec3 uFMc; varying vec2 q; varying vec2 b; void main() { b = iP.zw; q = position.xy * (iP.zw + ${REACH.toFixed(1)}); vec2 w = iP.xy + vec2(q.x * iQ.x - q.y * iQ.y, q.x * iQ.y + q.y * iQ.x); gl_Position = vec4((w - uFMc.xy) / uFMc.z, 0., 1.); }`, fragmentShader: `varying vec2 q, b; void main() { vec2 e = abs(q) - b; float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.); gl_FragColor = vec4(0., d < 0. ? 1. : .98 * max(0., 1. - d / ${REACH.toFixed(1)}), 0., 0.); }` }))); m.frustumCulled = false; solidScene = new THREE.Scene(); solidScene.add(m); }
    // the waves. red is how high, green is how fast it's moving, blue is foam
    simCam = new THREE.Camera(); stepM = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tA: { value: null }, uFM: own.uFM, uFMc: own.uFMc, uSimC: own.uSimC, uMove: { value: new THREE.Vector2() }, uGo: { value: 0 } }, vertexShader: "varying vec2 u; void main() { u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: `uniform sampler2D tA, uFM; uniform vec3 uFMc; uniform vec4 uSimC; uniform vec2 uMove; uniform float uGo; varying vec2 u;
      void main() { vec2 a = u + uMove, e = min(a, 1. - a); if (min(e.x, e.y) < uSimC.w) { gl_FragColor = vec4(0.); return; } vec4 c = texture2D(tA, a); float o = uSimC.w, l = texture2D(tA, a - vec2(o, 0.)).r + texture2D(tA, a + vec2(o, 0.)).r + texture2D(tA, a - vec2(0., o)).r + texture2D(tA, a + vec2(0., o)).r;
        c.g = (c.g + (l * .25 - c.r) * .34) * .988; c.r = (c.r + c.g) * .997; c.b *= .986; vec2 w = uSimC.xy + (u - .5) * 2. * uSimC.z, m = (w - uFMc.xy) / (2. * uFMc.z) + .5; float s = min(min(m.x, m.y), 1. - max(m.x, m.y)) > 0. ? smoothstep(.96, 1., textureLod(uFM, m, 0.).g) : 0.; c.rg *= 1. - s; float k = smoothstep(0., .06, min(e.x, e.y)); gl_FragColor = clamp(c * vec4(k, k, 1., 1.), -4., 4.); }` });
    simQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), stepM); simQuad.frustumCulled = false; simScene = new THREE.Scene(); simScene.add(simQuad);
    { const g = quad(); push = { p: many(g, "iP", 4, PUSH), q: many(g, "iQ", 4, PUSH), g, n: 0 }; const m = new THREE.Mesh(g, new THREE.ShaderMaterial(top(THREE.AddEquation, { uniforms: { uSimC: own.uSimC }, vertexShader: "attribute vec4 iP, iQ; uniform vec4 uSimC; varying vec2 q; varying vec4 b; void main() { b = vec4(iP.zw, iQ.zw); q = position.xy * (iP.zw + vec2(.9, 1.4)); vec2 w = iP.xy + vec2(q.x * iQ.x - q.y * iQ.y, q.x * iQ.y + q.y * iQ.x); gl_Position = vec4((w - uSimC.xy) / uSimC.z, 0., 1.); }",
      // b is half wide, half long, how fast (1 is flat out), and how much it's a car. forward is -y
      fragmentShader: `varying vec2 q; varying vec4 b; void main() { float y = q.y / b.y, side = max(abs(q.x) - b.x, 0.), wide = exp(-side * side * 7.), sp = abs(b.z), dir = sign(b.z); vec2 a = vec2(q.x, q.y + b.y * dir), z = vec2(q.x, q.y - b.y * dir);
        float bow = exp(-a.y * a.y * 5.) * wide, aft = exp(-z.y * z.y * 4.) * wide, ra = (abs(q.x) - b.x) * 3.4, wa = (abs(q.x) - b.x * .82) * 4.5, rim = exp(-ra * ra) * step(abs(q.y), b.y), wheel = exp(-wa * wa) * exp(-z.y * z.y * 1.6);
        gl_FragColor = vec4(0., (bow - aft * .9) * sp * .055, (bow * .07 + rim * .05 + wheel * .2 * b.w) * sp, 0.); }` }))); m.frustumCulled = false; pushScene = new THREE.Scene(); pushScene.add(m); }
  }
  const SEEN = m => /^(asphalt|concrete|road|lane|street|lot|walk|paint|brickroad)/.test(m);
  // the map of what's under there and what's standing in it. only gets drawn again when you've gone a ways or a new block shows up
  function survey(renderer, scene, x, y, half) {
    half = Math.ceil(half / 20) * 20; const st = half * 0.2, cx = Math.round(x / st) * st, cy = Math.round(y / st) * st, k = cx + "," + cy + "," + half + "," + WORLD.version; if (k === key) return; key = k; own.uFMc.value.set(cx, cy, half);
    let n = 0; const add = (bx, by, hw, hl, c, s) => { if (n < SOLIDS && Math.abs(bx - cx) < half + hl + hw && Math.abs(by - cy) < half + hl + hw) { solids.p.setXYZW(n, bx, by, hw, hl); solids.q.setXY(n++, c, s); } };
    for (const c of WORLD.near(cx, cy, half + 20)) { for (const b of c.bumps || []) if (b.z0 < 0.5 && b.z1 > 0.45 && !b.soft && !(b.o && b.o.hit)) add(b.x, b.y, b.hw, b.hl, b.c, b.s);
      for (const b of c.blds || []) { const p = b.p; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], l = Math.hypot(dx, dy); if (l > 0.3) add((p[i] + p[j]) / 2, (p[i + 1] + p[j + 1]) / 2, 0.08, l / 2, dy / l, -dx / l); } } }
    solids.g.instanceCount = n; solids.p.needsUpdate = solids.q.needsUpdate = true;
    eye.left = eye.bottom = -half; eye.right = eye.top = half; eye.position.set(cx, 60, cy); eye.up.set(0, 0, 1); eye.lookAt(cx, 0, cy); eye.updateProjectionMatrix(); eye.updateMatrixWorld();
    const bg = scene.environment, auto = renderer.shadowMap.autoUpdate, clear = renderer.autoClear, fm = own.uFM.value; scene.environment = null; own.uFM.value = null; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(map); renderer.setClearColor(0, 1); renderer.autoClear = false; renderer.clear(); map.texture.generateMipmaps = false;
    scene.overrideMaterial = flat; renderer.render(scene, eye); scene.overrideMaterial = null; map.texture.generateMipmaps = true; renderer.render(solidScene, simCam); scene.environment = bg; own.uFM.value = fm; renderer.shadowMap.autoUpdate = auto; renderer.autoClear = clear;
  }
  function shove(x, y, a, hw, hl, sp, car) { if (push.n >= PUSH || Math.abs(x - sx) > own.uSimC.value.z || Math.abs(y - sy) > own.uSimC.value.z) return; const i = push.n++; push.p.setXYZW(i, x, y, hw, hl); push.q.setXYZW(i, Math.cos(a), Math.sin(a), sp, car); }
  function waves(renderer, dt, focus, n) {
    if (!sims.length || sims[0].width !== n) { for (const t of sims) t.dispose(); sims = [0, 1].map(() => new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })); fresh = true; }
    const half = own.uSimC.value.z, tx = 2 * half / n, nx = Math.round(focus.x / tx) * tx, ny = Math.round(focus.y / tx) * tx; let mx = (nx - sx) / (2 * half), my = (ny - sy) / (2 * half); if (fresh || Math.abs(mx) > 0.5 || Math.abs(my) > 0.5) { fresh = false; mx = my = 2; }      // a jump starts over with flat water
    sx = nx; sy = ny; own.uSimC.value.set(sx, sy, half, 1 / n); push.n = 0;
    for (const v of cars) { if (v.spec.tow || (v.z || 0) > 0.5 || v.sinking || v.air || low && !DIP.deep(v.x, v.y, v.z)) continue; const f = v.vx * Math.sin(v.a) - v.vy * Math.cos(v.a), s = Math.min(1, Math.abs(f) / 13); if (s < 0.03) continue; shove(v.x, v.y, v.a, v.wid / 2, v.len / 2, s * Math.sign(f), 1); spray(v, f, s, dt); }
    for (const l of [people, CREW.pets, car === player ? [player] : []]) for (const p of l || []) { const s = Math.hypot(p.vx || 0, p.vy || 0); if (p.hidden || (p.z || 0) > 0.5 || s < 0.3 || low && !DIP.deep(p.x, p.y, p.z)) continue; shove(p.x, p.y, Math.atan2(p.vx, -p.vy), 0.2, 0.2, Math.min(0.5, s / 8), 0); }
    push.g.instanceCount = push.n; push.p.needsUpdate = push.q.needsUpdate = true;
    acc = Math.min(acc + dt * 60, 3); const go = Math.floor(acc + 1e-3); acc -= go; const auto = renderer.autoClear; renderer.autoClear = false;
    for (let i = 0; i < go || (i === 0 && (mx || my)); i++) { stepM.uniforms.tA.value = sims[0].texture; stepM.uniforms.uMove.value.set(mx, my); mx = my = 0; renderer.setRenderTarget(sims[1]); renderer.render(simScene, simCam); if (push.n) renderer.render(pushScene, simCam); sims.reverse(); }
    own.uSim.value = sims[0].texture; renderer.autoClear = auto;
  }
  const level = () => low ? DIP.top() : 0.1 + (env.flood || 0);
  // sheets of it off the front tires
  function spray(v, f, s, dt) {
    if (s < 0.25 || Math.abs(v.x - sx) + Math.abs(v.y - sy) > 90) return; v.wetT = (v.wetT || 0) + dt * s * (v === car ? 90 : 26); const fx = Math.sin(v.a) * Math.sign(f), fy = -Math.cos(v.a) * Math.sign(f), y = Math.max(level(), (v.z || 0) + 0.1);
    while (v.wetT > 1) { v.wetT--; const k = Math.random() < 0.5 ? -1 : 1, o = v.wid / 2 + 0.05, b = v.len * (Math.random() < 0.7 ? 0.36 : -0.3), out = (1.8 + Math.random() * 4.2) * s, m = 0.8 + Math.random() * 0.4; R3.puff({ x: v.x + fx * b - fy * o * k, y: v.y + fy * b + fx * o * k, z: y, vx: v.vx * 0.5 - fy * k * out, vy: v.vy * 0.5 + fx * k * out, vz: (1.8 + Math.random() * 3) * s, life: 0.5 + Math.random() * 0.3, size: 0.05 + Math.random() * 0.13, grow: 0.7, r: 0.5 * m, g: 0.44 * m, b: 0.36 * m, a: 0.62, grav: 9 }); }
  }
  const light = (sun, hemi) => { own.uSkyL.value.copy(hemi.color).multiplyScalar(hemi.intensity * 1.5); own.uGndL.value.copy(hemi.groundColor).multiplyScalar(hemi.intensity); };
  // d is the light, half is how much ground is on screen. n is how fine the waves are
  function draw(renderer, scene, dt, focus, x, y, half, sun, hemi, n) {
    const deep = env.flood || 0; low = deep <= 0.01 && DIP.top() > -90 && Math.hypot(x - DIP.A[0], y - DIP.A[1]) < 420; on = deep > 0.01 || low; mesh.visible = on; if (!on) { if (sims.length) { for (const t of sims) t.dispose(); map.dispose(); sims = []; own.uSim.value = null; } key = ""; return; }
    if (low) {
      const A = DIP.A; mesh.material = pond; mesh.renderOrder = -5; mesh.position.set(A[0], DIP.top(), A[1]); mesh.rotation.y = -Math.atan2(A[3], A[2]); mesh.scale.set(DIP.half / 1500, 1, DIP.WALL / 1500); own.uDip.value.set(A[0], A[1], A[2], A[3]); own.uDip2.value.set(A[4], A[5], A[6], DIP.WALL);
      light(sun, hemi); if (Math.hypot(focus.x - A[0], focus.y - A[1]) < 130) waves(renderer, dt, focus, n); return;
    }
    mesh.rotation.y = 0; mesh.scale.set(1, 1, 1); const thick = deep >= FULL; mesh.material = thick ? solid : rise; mesh.renderOrder = thick ? -5 : 3.5; mesh.position.set(Math.round(x / 50) * 50, 0.1 + deep, Math.round(y / 50) * 50); own.uDeep.value = deep;
    light(sun, hemi);
    survey(renderer, scene, x, y, half); waves(renderer, dt, focus, n);
  }
  return { init, draw, SEEN, get on() { return on; }, get y() { return on ? level() : -9; }, get solid() { return on && env.flood >= FULL; }, get mesh() { return mesh; } };
})();
