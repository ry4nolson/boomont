// the aliens. a saucer that comes by at night, takes cars, looks them over and mostly gives them back. sit still under it and it takes you too.
// some of them are already here, in a cap and a big shirt, trying to pass for a local. the bodies come from tools/aliens/, their skin is all shader.
// they work with missions off. every player's game runs its own, friends don't see yours.
"use strict";
const ALIENS = (() => {
  const S = GAME.S, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), fwd = a => [Math.sin(a), -Math.cos(a)], ease = (dt, k) => 1 - Math.exp(-dt * k);
  const R = 6.6, NEXT = [110, 230], GREYS = 4;      // how wide it is, how long between visits at night, how many get out at swindletop
  // how high it hangs. over the roofs downtown, and lower when you're looking down the road, so it fits on the screen
  const high = () => env.camMode >= 2 ? 11 : 15, out = () => env.camMode >= 2 ? 38 : 13, ahead = () => env.camMode >= 2 ? fwd(camYaw) : fwd(car.a);
  let ship = null, wait = 22, on = false, asked = false, sat = false, came = 0, slow = 0, talk = 0;
  const crew = [];      // the ones walking around that aren't pretending
  const dark = () => SKY.hour > 20.8 || SKY.hour < 5, busy = () => S.state !== "play" || DEMO.on || STRESS.on || !!MISSIONS.cur || !!BRAWL.cur || !!BRAWL.out || S.dead || S.busted;

  // ---------------------------------------------------------------- skin
  // vP is the spot on the body before it bends, so nothing swims. x of the picture spot is how much light gets into that corner, y is what it's made of
  const NOISE = `
float h3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1., 0., 0.)), f.x), mix(h3(i + vec3(0., 1., 0.)), h3(i + vec3(1., 1., 0.)), f.x), f.y), mix(mix(h3(i + vec3(0., 0., 1.)), h3(i + vec3(1., 0., 1.)), f.x), mix(h3(i + vec3(0., 1., 1.)), h3(i + vec3(1., 1., 1.)), f.x), f.y), f.z); }`;
  const HIDE = `
bool eyeOf() { return vMapUv.y < .15; } bool clothOf() { return vMapUv.y > .15 && vMapUv.y < .6; }
vec3 hide() {
  float ao = vMapUv.x; vec3 p = vP;
  if (eyeOf()) return vec3(.004, .0045, .007);
  if (clothOf()) { vec3 c = vTint * .5; float worn = n3(p * 13.); c *= (.82 + .3 * worn) * mix(.3, 1., ao) * (.94 + .12 * n3(p * vec3(420., 90., 420.)));
    if (vMapUv.y < .35 && vP.z > 0.) { vec2 u = vec2(p.x / .15 + .5, (.955 - p.y) / .1); if (min(u.x, u.y) > 0. && max(u.x, u.y) < 1.) c *= texture2D(map, u).rgb; } return c; }
  float a = n3(p * 9.), b = n3(p * 31. + 4.), d = n3(p * 85.), head = smoothstep(1.13, 1.2, p.y), back = smoothstep(.03, -.05, p.z);
  vec3 c = mix(vec3(.36, .385, .35), vec3(.215, .235, .225), smoothstep(.3, .75, a * .65 + b * .35));
  c = mix(c, vec3(.13, .145, .145), smoothstep(.56, .68, b * .7 + d * .3) * (.3 + .5 * back + .3 * head * smoothstep(1.3, 1.42, p.y)));      // blotches, more on the back and the top of the head
  float v = 1. - abs(2. * n3(p * vec3(15., 11., 15.) + 2.5 * n3(p * 7.)) - 1.); c = mix(c, vec3(.15, .17, .24), smoothstep(.93, 1., v) * (.25 + .5 * head));      // veins
  c = mix(c, vec3(.34, .25, .23), .4 * smoothstep(.62, .75, abs(p.x)) + .3 * smoothstep(.06, .0, p.y));      // fingertips and toes
  c *= .66 + .14 * d; return c * mix(vec3(.17, .16, .18), vec3(1.), smoothstep(0., .95, ao));
}`;
  function skin(sh) {
    sh.vertexShader = "varying vec3 vP;\n" + sh.vertexShader.replace("vTint = grp", "vP = position / 12000.; vTint = grp");
    sh.fragmentShader = sh.fragmentShader.replace("varying vec3 vTint;", "varying vec3 vTint, vP;" + NOISE).replace("void main() {", HIDE + "\nvoid main() {").replace("diffuseColor.rgb *= vTint;", "diffuseColor.rgb = hide();")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = eyeOf() ? .05 : clothOf() ? .9 : .4 + .25 * n3(vP * 60.);")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
if (eyeOf()) { vec3 V = normalize(vViewPosition), U_ = (viewMatrix * vec4(.25, .93, .28, 0.)).xyz; float g = pow(max(dot(reflect(-V, normal), normalize(U_)), 0.), 90.), e = 1. - abs(dot(V, normal)); totalEmissiveRadiance += vec3(.75, .85, .9) * g * .9 + vec3(.10, .14, .17) * e * e * e; }
else if (!clothOf()) totalEmissiveRadiance += diffuseColor.rgb * uNight * .16;`);
  }
  // the shirt's got something on it
  function print() { const c = document.createElement("canvas"); c.width = 256; c.height = 128; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 256, 128); g.textAlign = "center"; g.fillStyle = "#141414"; g.font = "bold 58px sans-serif"; g.fillText("100%", 128, 56, 240); g.fillStyle = "#a01818"; g.font = "bold 50px sans-serif"; g.fillText("human", 128, 108, 240); return c; }

  // ---------------------------------------------------------------- the saucer
  let hull, legs, cone, coneM; const uShip = { uBeam: { value: 0 }, uOpen: { value: 0 } };
  const PROFILE = [[0, -0.86], [0.7, -0.88], [1.3, -0.84], [1.42, -0.98], [1.62, -1], [1.78, -0.86], [2.5, -0.74], [3.1, -0.62], [3.16, -0.68], [3.4, -0.66], [3.46, -0.56], [4.6, -0.34], [5.5, -0.15], [5.95, -0.06], [6.02, 0.0], [6.36, 0.03], [6.6, 0.13], [6.6, 0.2], [6.36, 0.3], [6.02, 0.33], [5.95, 0.38], [5.0, 0.6], [4.0, 0.84], [3.94, 0.79], [3.8, 0.83], [3.74, 0.91], [2.9, 1.12], [2.45, 1.28], [2.4, 1.42], [2.18, 1.46], [2.12, 1.4], [2.06, 1.62], [1.86, 1.98], [1.5, 2.3], [1.0, 2.53], [0.5, 2.64], [0, 2.67]];
  function build() {
    const g = new THREE.LatheGeometry(PROFILE.map(([r, y]) => new THREE.Vector2(r, y)), R3.low ? 48 : 72); g.deleteAttribute("uv");
    const mat = patch(new THREE.MeshStandardMaterial({ color: 0x8d9296, metalness: 0.85, roughness: 0.3, side: THREE.DoubleSide }), { fade: 1, ufo: 1 }), was = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => {
      was(sh, r); Object.assign(sh.uniforms, uShip); sh.vertexShader = "varying vec3 vP;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position;");
      // plates, rivets, streaks and a few dents. the rim lights go around slow, no blinking
      sh.fragmentShader = "varying vec3 vP; uniform float uBeam, uOpen;\n" + sh.fragmentShader.replace("void main() {", NOISE + "\nvoid main() {").replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
float rr = length(vP.xz), an = atan(vP.z, vP.x), up_ = step(.17, vP.y), dome = step(rr, 2.11) * step(1.41, vP.y), eye_ = step(rr, 1.36) * step(vP.y, -.8), rim = step(6.04, rr), px = fwidth(rr) + .012, pa = fwidth(vP.x) + fwidth(vP.z) + .012;
if (uOpen > 0. && rr < 5.7 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) < uOpen) discard;      // from straight up, you can see through it while the beam's on
float band = rr > 4.62 ? 2. : rr > 3.43 ? 1. : 0., cells = band > 1.5 ? 20. : band > .5 ? 10. : 5., cell = an / 6.2831853 * cells + band * .25, line = smoothstep(pa, 0., (.5 - abs(fract(cell) - .5)) * rr * 6.28 / cells), ring = smoothstep(px, 0., min(abs(rr - 4.62), abs(rr - 5.6))), id = h3(vec3(floor(cell), band, up_)), seam = max(line, ring) * (1. - dome) * (1. - rim) * (1. - eye_);
float dirt = n3(vP * vec3(1.3, 3., 1.3)), streak = n3(vec3(an * 19., rr * .5, up_ * 9.)); diffuseColor.rgb *= (.8 + .22 * id) * (.8 + .4 * dirt) * (1. - .6 * seam); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .17, .14), .35 * smoothstep(.62, .85, streak) * (1. - dome));
roughnessFactor = clamp(.22 + .26 * id + .3 * dirt * streak + .3 * seam, .1, 1.); if (dome > .5) { diffuseColor.rgb = vec3(.012, .02, .02); roughnessFactor = .06; }`)
        .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nif (dome > .5) metalnessFactor = .2;")
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
{ totalEmissiveRadiance += diffuseColor.rgb * uNight * (.05 + .16 * up_ * (.4 + .6 * abs(viewMatrix[1].z))); float w = an / 6.2831853 * 30., lamp = smoothstep(.34, .26, abs(fract(w) - .5)) * smoothstep(.075, .05, abs(vP.y - .165)) * step(6.4, rr), go = .5 + .5 * sin(an * 3. - uT * 1.5), night = .25 + .75 * uNight; diffuseColor.rgb *= 1. - .8 * lamp; totalEmissiveRadiance += lamp * mix(vec3(.25, 1.5, .75), vec3(1.7, 1.25, .5), step(.5, fract(floor(w) * .5))) * (.35 + 1.5 * go * go) * night;
  float slot = smoothstep(.05, .03, abs(rr - 3.29)) * step(vP.y, -.5) * smoothstep(.46, .4, abs(fract(an / 6.2831853 * 18.) - .5)); totalEmissiveRadiance += slot * vec3(.5, 1.3, 1.1) * night;
  totalEmissiveRadiance += eye_ * vec3(.75, 1.5, 1.25) * (.12 + 2.2 * uBeam) * (1. - .45 * smoothstep(.2, 1.36, rr)) * (.8 + .2 * sin(rr * 16. - uT * 4.)); if (dome > .5) { float e = 1. - abs(dot(normalize(vViewPosition), normal)); totalEmissiveRadiance += (vec3(.05, .16, .12) * smoothstep(2.3, 1.45, vP.y) + vec3(.06, .1, .1) * e * e) * night; } }`);
    };
    hull = R3.inst(g, mat, 5, []);
    // three legs and a plank to walk down
    const box = (w, h, d, x, y, z, rx, ry) => { const b = new THREE.BoxGeometry(w, h, d); b.rotateX(rx); b.translate(x, y, z); b.rotateY(ry); return b; }, l = []; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; l.push(box(0.2, 2.1, 0.26, 0, -1.25, 3.95, -0.5, a), box(0.13, 1.5, 0.13, 0, -1.3, 4.35, 0.12, a), box(0.95, 0.12, 0.95, 0, -2.12, 4.45, 0, a)); } l.push(box(1.25, 0.07, 2.6, 0, -1.44, 2.6, 0.55, Math.PI));
    const n = l.reduce((s, b) => s + b.index.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0; for (const b of l) { const q = b.toNonIndexed(); P.set(q.attributes.position.array, o); N.set(q.attributes.normal.array, o); o += q.attributes.position.array.length; } const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.BufferAttribute(P, 3)); lg.setAttribute("normal", new THREE.BufferAttribute(N, 3));
    legs = R3.inst(lg, patch(new THREE.MeshStandardMaterial({ color: 0x5c6063, metalness: 0.7, roughness: 0.45 }), { fade: 1 }), 1, []);
    // the beam. brightest up at the ship, thin where you look straight through it, with slow bands going up
    const cg = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true); cg.translate(0, 0.5, 0); coneM = new THREE.ShaderMaterial({ uniforms: { ...uShip, uT: U.uT, uR: { value: new THREE.Vector2(1.2, 3.4) }, uK: { value: 0 }, uH: { value: 10 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: "uniform vec2 uR; varying float h; varying vec3 n, v; void main() { h = position.y; vec3 p = position; p.xz *= mix(uR.y, uR.x, h); vec4 q = modelViewMatrix * vec4(p, 1.); n = normalMatrix * vec3(position.x, 0., position.z); v = -q.xyz; gl_Position = projectionMatrix * q; }",
      fragmentShader: "uniform float uT, uK, uH; varying float h; varying vec3 n, v; void main() { float f = abs(dot(normalize(n), normalize(v))), a = pow(max(f, 0.), 1.6) * (.35 + .65 * h * h) * smoothstep(0., .07, h); a *= .8 + .2 * sin((h * uH * 1.1 - uT * 3.2)); gl_FragColor = vec4(vec3(.42, .95, .78) * a * uK, 1.); }" });
    cone = new THREE.Mesh(cg, coneM); cone.frustumCulled = false; cone.renderOrder = 12; cone.visible = false; R3.scene.add(cone);
  }
  // s: where it is and what it's doing. missions.js uses this one too
  function show(s, night) {
    if (!hull) return; const far = Math.hypot(s.x - R3.camera.position.x, s.y - R3.camera.position.z); if (far > 900) return; const b = s.beam || 0, k = 0.35 + 0.9 * night; uShip.uBeam.value = b; uShip.uOpen.value = env.camMode < 2 ? b * 0.78 : 0; hull.count = 1; R3.place(hull, 0, s.x, s.y, s.z, s.spin || 0, s.tilt || 0, s.roll || 0, 1); if (s.legs > 0.02) { legs.count = 1; R3.place(legs, 0, s.x, s.y, s.z + (1 - s.legs) * 1.7, s.a || 0, 0, 0, 1); }
    const q = s.legs > 0.5 ? 2.2 : 1; R3.light(s.x, s.y, 17 + q * 3, 0.32 * k * q, 0.75 * k * q, 0.6 * k * q, 0, Math.max(3, s.z - (s.gz || 0)));
    if (b > 0.01) { const gz = s.gz || 0, bx = s.bx ?? s.x, by = s.by ?? s.y, r = s.wide || 3.4; cone.visible = true; cone.position.set(bx, gz + 0.12, by); cone.scale.set(1, s.z - 0.9 - gz, 1); coneM.uniforms.uR.value.set(1.25, r * (0.4 + 0.6 * b)); coneM.uniforms.uK.value = b * (0.1 + 0.2 * night); coneM.uniforms.uH.value = s.z - gz; const e = b * (0.8 + 1.7 * night) * (env.camMode < 2 ? 1.7 : 1); R3.light(bx, by, r * 2.1, 0.75 * e, 1.5 * e, 1.25 * e, 0, 9); }
  }
  let guest = null, more = []; const draw = s => { guest = s; };      // somebody else's saucer, good for one frame
  // a few of them just hanging around, good for one frame too. k is how big. fireworks.js does this
  const hang = l => { more = l; };
  function company(night) { for (const q of more) { if (hull.count > 4) break; R3.place(hull, hull.count++, q.x, q.y, q.z, q.spin || 0, q.tilt || 0, q.roll || 0, q.k || 1); R3.light(q.x, q.y, 40, 0.3 * night, 0.75 * night, 0.6 * night, 0, q.z); } }
  hooks.frame.push((dt, night) => { if (!hull) return; hull.count = legs.count = 0; cone.visible = false; const s = guest || ship; guest = null; if (s) show(s, night); const m = more[0]; if (m) { if (!s) uShip.uBeam.value = uShip.uOpen.value = 0; company(night); more = []; } R3.done(hull); R3.done(legs); const h = s || m; SFX.ufo(h ? 0.34 * (h.loud ?? 1) : 0, h ? h.x : 0, h ? h.y : 0, h ? h.beam || 0 : 0); });

  hooks.ready.push(async () => {
    build(); if (!FOLK.on) return; const img = print();
    while (S.state === "load") await new Promise(r => setTimeout(r, 200));      // nobody needs them before the title's up, and they're 130 kb
    on = await FOLK.add("grey", { img, skin }) && await FOLK.add("tourist", { img, skin });
  });

  // ---------------------------------------------------------------- how they hold themselves
  function bend(p, a, set, aim) {
    const t = U.uT.value + a.seed * 40, still = a.v < 0.25;
    if (p.float) {      // on the way up. nobody's in charge of their arms and legs
      const w = Math.sin(t * 2.1), u = Math.cos(t * 1.6); set(0, -0.12 + w * 0.06, 0, u * 0.08, 1); for (let b = 1; b < 4; b++) set(b, -0.1 + w * 0.05, 0, u * 0.05, 1); set(5, -0.2, w * 0.2, 0, 1);
      for (const [s, l, k] of [[6, 16, 1], [11, 20, -1]]) { const q = Math.sin(t * 2.6 + k) * 0.35; aim(s + 1, k, 1, [0.9, 0.25 + q, 0.35]); for (const e of [2, 3, 4]) aim(s + e, k, 1, [0.7, 0.55 + q, 0.4]); aim(l, k, 0, [0.28, -1, 0.35 + q * 0.6]); for (const e of [1, 2, 3]) aim(l + e, k, 0, [0.16, -1, -0.45 + q * 0.5]); } return;
    }
    if (!p.alien || p.gun) return; const k = still ? 1 : 0.35, look = clamp(angDiff(p.look ?? p.a, p.a), -1.1, 1.1) * k, tip = (p.tip || 0) * k;
    if (still) { set(1, 0.03, 0, 0, 1); set(2, 0.07, -look * 0.06, 0, 1); set(3, 0.1, -look * 0.12, 0, 1); set(4, 0.16, -look * 0.28, tip * 0.4, 1); set(5, 0.05 + Math.sin(t * 0.9) * 0.02, -Math.tan(look / 2), tip, 1); }
    if (p.reach > 0) { const r = p.reach, w = Math.sin(t * 3) * 0.05; aim(7, 1, 1, [0.3, lerp(-1, -0.12, r), 0.9 * r]); aim(8, 1, 1, [0.02, lerp(-1, 0.12 + w, r), r]); aim(9, 1, 1, [0, lerp(-1, 0.05 - w, r), r]); aim(10, 1, 1, [0, lerp(-1, -0.25 - w, r), r]); }
  }
  const grey = (x, y, z, o) => { const p = makePerson(x, y, Object.assign({ who: "grey", alien: 1, tall: rand(0.9, 1), wide: 1, hp: 20, z, a: rand(0, TAU), bend, speed: rand(1.1, 1.5), shirt: "#ffffff", tip: 0, nod: rand(-1, 1) }, o)); people.push(p); crew.push(p); return p; };
  function goo(x, y, z, n, vx = 0, vy = 0) { for (let i = 0; i < n; i++) R3.puff({ x, y, z: z + 0.9, vx: rand(-2, 2) + vx * 0.2, vy: rand(-2, 2) + vy * 0.2, vz: rand(0.5, 3), life: 0.7, size: 0.12, grow: 0.3, r: 0.22, g: 0.62, b: 0.08, a: 0.95, grav: 11 }); }
  // no stars for this. it's not in the book. they leak green, and somebody comes for the body
  function hurt(p, n, dx, dy) {
    p.hp -= n; goo(p.x, p.y, p.z || 0, 7, dx, dy); SFX.grey(p); if (p.hp > 0) { p.flee = 6; const l = Math.hypot(dx, dy) || 1; p.fx = dx / l || 1; p.fy = dy / l; return; }
    p.down = 1; p.downT = 0; p.reach = 0; const l = Math.hypot(dx, dy); if (l > 0.5) p.a = Math.atan2(-dx, dy); p.x += dx * 0.07; p.y += dy * 0.07; R3.splat(p.x, p.y, rand(0.6, 1), p.z || 0, 0.1, 0.34, 0.03, 0.85); S.stats.hit++;
    if (!crew.includes(p)) { p.walk = 0; p.job = null; crew.push(p); } for (const q of crew) if (q !== p && !q.down && D(q, p) < 40) q.run = 1; if (talk <= 0) { talk = 9; HUD.chat(pick(["that wasn't from around here", "there's no law against that. nobody thought they'd need one.", "it's green. why's it green."]), 3.2); }
  }

  // ---------------------------------------------------------------- the ones trying to pass for local
  const TEES = ["#e8e4d8", "#d9d0b8", "#b9c9d4", "#e6c9a0", "#d8b0a8", "#c8d6b8"], LINES = ["\"howdy, fellow human.\"", "\"i too enjoy the brisket.\"", "\"hot enough for you?\" it doesn't blink.", "\"go cowboys. the sports one.\"", "\"i have a normal number of fingers.\"", "\"which way to the refinery? asking for a friend.\"", "\"i was born here. in the hospital. as a baby.\"", "\"nice skin.\""];
  const local = o => Object.assign(o, { who: "tourist", alien: 1, body: null, tall: rand(0.94, 1.02), wide: 1, hp: 20, shirt: pick(TEES), pants: pick(["#5b5a48", "#3a4d6e", "#7a6a4c", "#4d5048"]), bend, tip: 0 });
  function mingle() {
    if (!on || DEMO.on || STRESS.on) return; const most = dark() ? 3 : 1; let n = 0, m = 0; for (const p of people) if (p.who === "tourist") n++; for (const v of cars) if (v.who && v.who.who === "tourist") m++;
    if (n < most) { const p = people.find(p => p.walk && !p.job && !p.down && !p.alien && !p.cop && !p.crew && !(p.flee > 0) && NPC.hiddenSpot(p.x, p.y, 3)); if (p) local(p); }
    if (m < most - 1) { const v = cars.find(v => v.mode === "lane" && v.driver && !v.spec.bike && !v.cop && !v.trip && !v.who && !v.away && NPC.hiddenSpot(v.x, v.y, 6)); if (v) v.who = local(makePerson(0, 0)); }
    if (car !== player && Math.hypot(car.vx, car.vy) > 6 || talk > 0) return; const p = people.find(p => p.who === "tourist" && !p.down && !p.float && D(p, car) < (car === player ? 4 : 6)); if (p && !p.said) { p.said = 1; p.wait = Math.max(p.wait || 0, 3); talk = 12; SFX.grey(p); HUD.chat(pick(LINES), 3.6); }
  }

  // ---------------------------------------------------------------- the greys on foot
  function step1(p, dt) {
    const i = crew.indexOf(p); if (!people.includes(p)) { crew.splice(i, 1); return; } const gone = () => { people.splice(people.indexOf(p), 1); crew.splice(crew.indexOf(p), 1); };
    if (p.down) { p.downT += dt; if (p.downT > 5) { if (!p.lift) { p.lift = 1; SFX.grey(p); } p.z += dt * (1 + (p.downT - 5) * 9); R3.light(p.x, p.y, 4, 0.5, 1.1, 0.9); if (p.downT > 7.4) gone(); } return; }      // called home
    if (p.float) { const s = ship; if (!s || D(p, s) > 30) return gone(); const k = ease(dt, 2.2); p.x += (s.x - p.x) * k; p.y += (s.y - p.y) * k; p.z += dt * 5 * p.float; if (p.float > 0 && p.z > s.z - 2) return gone(); if (p.float < 0 && p.z <= p.floor) { p.z = p.floor; p.float = 0; } return; }
    if (D(p, car) > (p.post ? 460 : 210)) return gone(); const me = D(p, car), v = Math.hypot(car.vx, car.vy); p.nod += dt;
    // everybody's head tips the same way at the same time. nobody told them to
    const see = me < 45, want = see ? Math.sin(U.uT.value * 0.55) > 0.1 ? 0.2 : -0.08 : 0; p.tip += (want - p.tip) * ease(dt, 3); p.look = see ? Math.atan2(car.x - p.x, -(car.y - p.y)) : p.a;
    let to = null, sp = p.speed; if (p.flee > 0) p.flee -= dt;
    if (p.run || !ship || ship.mode === "out") { sp = 4.4; if (ship && ship.mode === "sit") { to = ship.door; if (D(p, to) < 0.9) return gone(); } else to = { x: p.x + (p.x - car.x), y: p.y + (p.y - car.y) }; if (!ship && (p.lost = (p.lost || 0) + dt) > 8 && (NPC.hiddenSpot(p.x, p.y, 2) || p.lost > 25)) return gone(); }
    else if (p.job1) { const j = p.job1; to = j.done ? j.home : j.at; if (D(p, to) < (j.done ? 0.8 : j.r)) { to = null; if (j.done) { p.reach = 0; p.float = 1; return; } p.look = Math.atan2(j.at.x - p.x, -(j.at.y - p.y)); p.a += angDiff(p.look, p.a) * ease(dt, 5); p.reach = Math.min(1, p.reach + dt * 1.5); if ((j.t -= dt) < 0) { j.done = 1; SFX.grey(p); } else if (Math.random() < dt * 0.5) SFX.grey(p); } else p.reach = Math.max(0, (p.reach || 0) - dt * 2); if (me < 5 && v > 5) p.run = 1; }
    else if (p.post) { if (D(p, p.post) > 0.6) to = p.post; else if ((p.hang = (p.hang ?? rand(2, 9)) - dt) < 0 && !see) { p.hang = rand(4, 12); const a = rand(0, TAU), r = rand(6.5, 11), x = ship.x + Math.cos(a) * r, y = ship.y + Math.sin(a) * r; if (!buildingAt(x, y)) p.post = { x, y }; } if (see && me > 12) to = null; }
    if (to) { const dx = to.x - p.x, dy = to.y - p.y, l = Math.hypot(dx, dy) || 1, s = Math.min(l, sp * dt), nx = p.x + dx / l * s, ny = p.y + dy / l * s; p.a += angDiff(Math.atan2(dx, -dy), p.a) * ease(dt, 9); if (!buildingAt(nx, ny)) { p.x = nx; p.y = ny; } else if (!buildingAt(nx, p.y)) p.x = nx; else if (!buildingAt(p.x, ny)) p.y = ny; p.amp = Math.min(1, sp / 2); p.phase += sp * dt * 2; if (!p.job1 || D(p, to) > 1.6) BUMP.around(p, to.x, to.y, sp, dt); }
    else { p.amp = 0; if (see && !p.job1) { const turn = angDiff(p.look, p.a); if (Math.abs(turn) > 0.7) p.turn = 1; if (p.turn) { p.a += turn * ease(dt, 2.4); if (Math.abs(turn) < 0.12) p.turn = 0; } if (Math.random() < dt * 0.12) SFX.grey(p); } }
  }

  // ---------------------------------------------------------------- what it wants
  const cab = v => !v.away && !v.keep && !v.mission && !v.parked && !v.trip && !v.sinking && !v.burn && !v.gone && v !== car && v !== S.last && (v.z || 0) < 1 && v.type !== "bus" && v.len < 8, near = (l, r, f) => { let b = null, bd = r; for (const o of l) { const d = D(o, ship); if (d < bd && f(o)) { b = o; bd = d; } } return b; };
  const front = o => { if (env.camMode < 2) return NPC.inView(o.x, o.y, -4); const [x, y] = ahead(); return (o.x - car.x) * x + (o.y - car.y) * y > D(o, car) * 0.86; };
  function want() {
    const cop = S.stars > 0 && near(cars, 90, v => v.cop && v.driver && !v.block && D(v, car) < 80); if (cop && Math.random() < 0.75) return cop;
    const c = near(cars, 70, v => cab(v) && !v.cop && v.driver && v.mode === "lane" && v !== ship.had && D(v, car) < 100 && D(v, car) > 7 && front(v)), p = near(people, 55, p => p.walk && !p.job && !p.down && !p.alien && !p.crew && !p.cop && D(p, car) < 80 && front(p) && !buildingAt(p.x, p.y)); return c && (!p || Math.random() < 0.7) ? c : p;
  }
  const still = () => !window.FIREWORKS?.on && Math.hypot(car.vx, car.vy) < 2.5 && !S.enter && !S.mount && !car.sinking && !S.swim && !S.dead && !S.busted && !S.carry && !player.hop && !buildingAt(car.x, car.y) && (car.z || 0) < 1;
  // the button on the pause menu
  function call() {
    if (!hull || !on) return "they're not picking up. try again in a second"; if (MISSIONS.cur) return "finish the job first"; if (S.dead || S.busted || S.up) return "hang on a second"; if (ship && ship.mode !== "sit" && ship.mode !== "out" && D(ship, car) < 200) return "they're already here"; for (const p of [...crew]) if (!p.down) { people.splice(people.indexOf(p), 1); crew.splice(crew.indexOf(p), 1); } asked = true; arrive(); return "";
  }
  // somebody who's never played: a few seconds in, it comes and takes a car right in front of them, day or night, before anybody's asked them for anything.
  // it's a car that's already on the road if there's a good one, or the one we left at the curb for it. it doesn't look at you and it doesn't stay
  let hi = 0, bait = null; const good = v => v && v !== car && cars.includes(v) && !v.float && front(v) && D(v, car) > 12 && D(v, car) < 75;
  function leave_() { const [x, y] = fwd(car.a); for (const d of [42, 52, 34, 62]) { const q = snapToRoad(car.x + x * d, car.y + y * d, 40, 6), w = (q.r ? q.r.w / 2 : 3) - 0.9, p = { x: q.x + Math.cos(q.a) * w, y: q.y + Math.sin(q.a) * w }; if ((q.z || 0) > 1 || (p.x - car.x) * x + (p.y - car.y) * y < 20 || cars.some(v => D(v, p) < 7)) continue; cars.push(bait = makeVehicle("sedan", p.x, p.y, q.a, { lock: 0 })); return; } }
  function hello(dt) { if (S.rookie && hi >= 0 && !busy()) { if (!hi) leave_(); if ((hi += dt) > 2.5) { hi = -1; if (!ship && !S.up) { arrive(); Object.assign(ship, { hello: 1, takes: 4 }); } } } }
  function arrive() {
    const a = car.a + rand(-0.5, 0.5), [x, y] = fwd(a); ship = { mode: "in", x: car.x + x * 230, y: car.y + y * 230, z: 95, vx: 0, vy: 0, vz: 0, a: 0, spin: 0, beam: 0, tilt: 0, roll: 0, gz: 0, t: 0, takes: 2 + (Math.random() * 3 | 0), had: null, held: [], loud: 1, over: 0 }; came++;
  }
  // it flies like nothing you've seen: no banking around, it just decides to be somewhere else
  function fly(s, tx, ty, tz, top, dt) {
    const dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy), v = Math.min(top, d * 2.2), k = ease(dt, 3.2), wx = d > 0.01 ? dx / d * v : 0, wy = d > 0.01 ? dy / d * v : 0, ax = wx - s.vx, ay = wy - s.vy; s.vx += ax * k; s.vy += ay * k; s.x += s.vx * dt; s.y += s.vy * dt; const b = buildingAt(s.x + s.vx * 0.5, s.y + s.vy * 0.5) || buildingAt(s.x, s.y); if (b) tz = Math.max(tz, (b.h || 6) + 5); s.z += (tz - s.z) * ease(dt, tz > s.z + 4 ? 5 : 1.7);
    const t = U.uT.value; s.z += Math.cos(t * 1.7) * 0.22 * dt; const q = ease(dt, 4); s.tilt += (clamp(s.vy * 0.011, -0.28, 0.28) + Math.sin(t * 1.1) * 0.02 - s.tilt) * q; s.roll += (clamp(-s.vx * 0.011, -0.28, 0.28) + Math.cos(t * 1.3) * 0.02 - s.roll) * q; s.spin += dt * 0.5; return d;
  }
  const say = l => HUD.chat(pick(l), 3.4), TOOK = ["they took the {car}", "there goes somebody's {car}", "well, that {car}'s gone"], WHO = ["they got somebody", "somebody's going to be late", "that's one way out of boomont"], BACK = ["they didn't want it", "they looked at it and gave it back", "wrong one, i guess", "it's got 200,000 miles on it. they noticed."], BACKP = ["they brought that one back", "back already. won't talk about it.", "they just had some questions about crawfish"], COP = ["they took the cop. you're welcome.", "that's one less cop", "that cop's out of his jurisdiction now"];
  function grab(o) { o.float = 1; o.phase0 = rand(0, 6); if (o.isPed) { o.walk0 = o.walk; o.walk = 0; o.flee = 0; o.amp = 0; o.push = null; o.bend = bend; SFX.scream(o); } else { o.was = o.cop ? { cop: o.cop } : null; o.cop = 0; o.mode = "beam"; o.vx = o.vy = o.av = o.v = 0; SFX.horn(o, 1.1); } NPC.scare(o.x, o.y, 24, 6); }
  function letGo(o) { o.float = 0; if (o.isPed) { o.z = o.floor || 0; o.walk = 1; NPC.joinWalk(o); o.flee = 5; const a = rand(0, TAU); o.fx = Math.cos(a); o.fy = Math.sin(a); } else { o.mode = "free"; o.air = 0.001; o.vz = 0; o.slick = 0.5; } }
  function rise(o, s, dt) {
    const k = ease(dt, 2.4); o.x += (s.x - o.x) * k; o.y += (s.y - o.y) * k; const h = clamp(((o.z || 0) - (s.gz || 0)) / 4, 0, 1); o.z = (o.z || 0) + dt * lerp(1.5, 5.2, h); o.a += dt * lerp(0.15, 1.1, h);
    if (!o.isPed) { const t = U.uT.value + o.phase0; o.pitch = Math.sin(t * 1.4) * 0.13 * h; o.roll = Math.cos(t * 1.1) * 0.16 * h; o.nose = o.tip = 0; o.vx = o.vy = 0; } if (Math.random() < dt * 14) R3.puff({ x: o.x + rand(-1.6, 1.6), y: o.y + rand(-1.6, 1.6), z: (s.gz || 0) + 0.2, vx: 0, vy: 0, vz: rand(4, 8), life: 1, size: 0.05, grow: 0, r: 0.8, g: 1.8, b: 1.4, a: 0.8, add: 1 }); return o.z > s.z - (o.isPed ? 1.8 : 1.4);
  }
  function hide(o) { const l = o.isPed ? people : cars, i = l.indexOf(o); if (i >= 0) l.splice(i, 1); }

  function step(dt) {
    const s = ship; s.t += dt; s.gz = 0; const night = dark(), quit = () => { s.mode = "out"; s.t = 0; s.tgt = null; };
    if (s.hello && s.mode !== "out") { s.all = (s.all || 0) + dt; s.over = 0; if (s.all > 16 && !(s.tgt && s.tgt.float)) quit(); } if (busy() && s.mode !== "out" && !S.up) { if (s.tgt && s.tgt.float) letGo(s.tgt); quit(); }
    if (s.mode !== "in" && !s.hello) s.over = still() && !S.stars ? (s.over || 0) + dt : Math.max(0, (s.over || 0) - dt * 3);
    const glowTo = b => { s.beam += (b - s.beam) * ease(dt, b > s.beam ? 3.5 : 6); };
    if (s.mode === "in") {
      const [x, y] = ahead(), lead = clamp(Math.hypot(car.vx, car.vy) * 1.1, 0, 26) + out(); glowTo(0); if (fly(s, car.x + x * lead, car.y + y * lead, high(), 95, dt) < 9 || s.t > 9) { s.mode = "hunt"; s.t = 0; if (came === 1 || asked) say(["that's not a helicopter", "that's not the news", "what in the world is that"]); asked = false; }
    } else if (s.mode === "hunt") {
      // sit still out in the open and you're the most interesting thing around
      glowTo(0.0); const [x, y] = ahead(), v = Math.hypot(car.vx, car.vy), l = out() + v * 0.9; fly(s, car.x + x * l, car.y + y * l, high(), 42, dt);
      if (s.over > 3.5 && !s.you) { s.mode = "you"; s.t = 0; s.on = 0; HUD.toast("they're looking at you", 2.2); } else if (s.hello) { if (s.t > 0.3 && s.takes > 0) { s.t = 0; s.tgt = good(bait) ? bait : want(); if (s.tgt) { s.mode = "take"; s.takes--; } } } else if (s.t > 1.6 && s.takes > 0) { s.t = 0.6; if (S.stars || Math.random() < 0.8 || s.party) { s.tgt = want(); if (s.tgt) { s.mode = "take"; s.t = 0; s.takes--; } } else party(s); } if (s.t > 9 && !s.over || s.takes <= 0 && s.t > 4 && !s.over && !crew.some(p => p.job1)) quit(); if (D(s, car) > 260) quit();
    } else if (s.mode === "take") {
      const o = s.tgt, l = o.isPed ? people : cars; if (!l.includes(o) || o === car || o.down || o.dead) { s.tgt = null; s.mode = "hunt"; s.t = 0; return; } o.floor ??= o.z || 0;
      if (!o.float) { const d = fly(s, o.x + (o.vx || Math.sin(o.a) * (o.v || 0)) * 0.42, o.y + (o.vy || -Math.cos(o.a) * (o.v || 0)) * 0.42, high(), 40, dt); glowTo(d < 9 ? 1 : 0); s.on = D(s, o) < 2.6 ? (s.on || 0) + dt : 0; if (s.on > 0.55) { s.gz = 0; grab(o); s.on = 0; } else if (s.t > 11 || D(o, car) > 110) { s.mode = "hunt"; s.t = 0; s.tgt = null; } }
      else { glowTo(1); fly(s, s.x, s.y, high(), 5, dt); if (rise(o, s, dt)) { hide(o); s.tgt = null; s.t = 0; s.had = o; if (s.hello) { say(o.isPed ? WHO : TOOK.map(t => t.replace("{car}", o.spec.name))); quit(); } else if (o.was && o.was.cop) { say(COP); s.mode = "hunt"; } else if (Math.random() < 0.55) { s.mode = "look"; s.hold = rand(2.2, 4); } else { say(o.isPed ? WHO : TOOK.map(t => t.replace("{car}", o.spec.name))); s.mode = "hunt"; } } }
    } else if (s.mode === "look") {      // going over it up there. then out it comes
      glowTo(0); const o = s.had, q = s.at || (s.at = (() => { for (let i = 0; i < 12; i++) { const a = rand(0, TAU), r = snapToRoad(car.x + Math.cos(a) * 22, car.y + Math.sin(a) * 22, 60, 6); if (!buildingAt(r.x, r.y) && (r.z || 0) < 0.5 && !sinksAt(r.x, r.y, 0) && D(r, car) > 9) return r; } return null; })()); if (!q) { s.mode = "hunt"; s.at = null; s.t = 0; return; }
      const d = fly(s, q.x, q.y, 11, 30, dt); if (s.t > s.hold && d < 2.5) { if (NPC.near(s.x, s.y, 7).some(c => c === car || c === player)) { s.at = null; return; } Object.assign(o, { x: s.x, y: s.y, z: o.isPed ? 0 : s.z - 2.4, a: o.isPed ? o.a : q.a, vx: 0, vy: 0, pitch: 0, roll: 0 }); (o.isPed ? people : cars).push(o); letGo(o); if (!o.isPed) o.vz = -1; say(o.isPed ? BACKP : BACK); s.at = null; s.mode = "hunt"; s.t = 0; }
    } else if (s.mode === "you") {
      if (!S.up) { const d = fly(s, car.x, car.y, high(), D(s, car) > 16 ? 26 : 11, dt); glowTo(d < 7 ? 1 : 0); s.gz = car.z || 0; if (d < 7) s.you = 1; s.on = d < 2.8 ? s.on + dt : Math.max(0, s.on - dt * 2); if (s.on > 1.7 && !window.FIREWORKS?.on && !S.enter && !S.mount && !car.sinking && !(player.hop > 0)) { S.up = 1; s.x0 = car.x; s.y0 = car.y; car.float = 1; car.phase0 = 0; car.bend = bend; car.vx = car.vy = car.av = 0; S.god = true; HUD.toast("oh no", 2); if (car !== player) SFX.engineOff(); else player.amp = 0; } else if (s.t > 13 || d > 110) { s.mode = "hunt"; s.t = 0; s.over = 0; if (d > 14) HUD.toast("you lost it. it can go 40,000 miles an hour and you lost it.", 3.4); } }
      else { glowTo(1); fly(s, s.x, s.y, high(), 4, dt); if (D(car, s) > 25) return free(false); if (rise(car, s, dt)) dropYou(s); if (car !== player) { player.x = car.x; player.y = car.y; } }
    } else if (s.mode === "party") {
      const l = crew.filter(p => p.job1 && !p.down), up = l.some(p => p.float); glowTo(up ? 0.8 : 0); fly(s, s.home.x, s.home.y, high() - 3, 6, dt); if (!l.length || s.t > 28) { for (const p of l) hide(p); s.mode = "hunt"; s.t = 5; }
    } else if (s.mode === "sit") {
      glowTo(0); s.x += (s.home.x - s.x) * ease(dt, 2); s.y += (s.home.y - s.y) * ease(dt, 2); s.z += (2.2 - s.z) * ease(dt, 1.5); s.tilt *= 1 - ease(dt, 3); s.roll *= 1 - ease(dt, 3); s.legs = 1; s.loud = 0.35; const d = D(s, car), v = Math.hypot(car.vx, car.vy), l = crew.filter(p => p.post && !p.down); if (d < 15 + v * 0.8 || !night) { if (!l.some(p => p.run) && l.length) say(["they saw you", "company's here. they're leaving.", "you scared them off"]); for (const p of l) p.run = 1; s.go = (s.go || 0) + dt; } if (s.go && (!l.length || s.go > 7) || d < 7) { for (const p of l) { hide(p); } quit(); } else if (d > 420) ship = null;
    } else if (s.mode === "out") {
      glowTo(0); s.legs = Math.max(0, (s.legs || 0) - dt); s.loud = 1; if (s.t < 1.4) fly(s, s.x, s.y, high() + 5, 4, dt); else { s.oa ??= Math.atan2(s.y - car.y, s.x - car.x) + rand(-0.6, 0.6); const k = Math.min(1, s.t - 1.4); s.vx += Math.cos(s.oa) * 230 * k * dt; s.vy += Math.sin(s.oa) * 230 * k * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += dt * 46 * k; s.tilt += (clamp(s.vy * 0.006, -0.5, 0.5) - s.tilt) * ease(dt, 4); s.roll += (clamp(-s.vx * 0.006, -0.5, 0.5) - s.roll) * ease(dt, 4); if (D(s, car) > 520) { ship = null; wait = rand(...NEXT); } }
    }
  }
  // back on the ground, or on the way there. moved is how far off
  function free(moved) { S.up = 0; S.god = false; car.float = 0; car.pitch = car.roll = 0; if (car !== player) SFX.engineOn(car); ship && (ship.mode = "out", ship.t = moved ? -1.5 : 0); }
  const LOST = ["they kept your left sock", "you know calculus now", "your teeth are cleaner", "you taste pennies", "nobody's going to believe you"];
  function dropYou(s) {
    let q = null; for (let i = 0; i < 40 && !q; i++) { const a = rand(0, TAU), r = rand(180, 420), p = snapToRoad(s.x0 + Math.cos(a) * r, s.y0 + Math.sin(a) * r, 120, 5); if (p.r && !buildingAt(p.x, p.y) && (p.z || 0) < 0.4 && !sinksAt(p.x, p.y, 0) && D(p, { x: s.x0, y: s.y0 }) > 120 && !cars.some(c => c !== car && D(c, p) < 9)) q = p; }
    q ??= snapToRoad(s.x0, s.y0, 300, 6); car.float = 0; MAIN.warp(q.x, q.y, 5); if (S.stars) GAME.setStars(0); Object.assign(s, { x: car.x, y: car.y, z: high() + 1, vx: 0, vy: 0, beam: 0.8 }); free(true);
    const h = NET.room ? 0 : 1 + (Math.random() * 3 | 0); if (h) env.hour = (env.hour + h) % 24;
    if (car === player) { player.hop = 5; S.hopV = 0; player.pose = 0; } else { car.z += 8; car.air = 0.001; car.vz = -1; car.boost = 1.3; car.zap = 60; } S.soft = 3.5; S.god = true;
    HUD.toast(h ? `you're missing ${h === 1 ? "an hour" : h + " hours"}. ${pick(LOST)}.` : `${pick(LOST)}.`, 4.5); if (car !== player) setTimeout(() => HUD.toast("the car runs different now", 3), 5200);
  }
  // two of them come down for a closer look at somebody's parked car
  function party(s) {
    const v = near(cars, 60, v => !v.away && !v.driver && v !== car && Math.hypot(v.vx, v.vy) < 0.2 && !v.dead && (v.z || 0) < 0.5 && D(v, car) < 45 && !v.sinking), at = v ? { x: v.x, y: v.y } : car === player ? player : null; if (!at || buildingAt(s.x, s.y) || sinksAt(s.x, s.y, 0)) return; s.party = 1; const g = groundAt(s.x, s.y, 0).z || 0;
    for (let i = 0; i < 2; i++) grey(s.x + i * 1.6 - 0.8, s.y, s.z - 2.5 - i * 2, { float: -1, floor: g, job1: { at, r: v ? v.wid / 2 + 0.95 : 1.8, t: rand(4, 8), home: { x: s.x, y: s.y } } }); s.mode = "party"; s.t = 0; s.home = { x: s.x, y: s.y }; say(["two of them are getting out", "they're getting out. why are they getting out."]);
  }

  // ---------------------------------------------------------------- swindletop. some nights it's parked out by the gusher and they're standing around looking at it
  let site; const SPOT = [-340, 2435];
  function findSite() {
    if (site !== undefined) return site; site = null; const ok = (x, y) => { for (let a = 0; a < TAU; a += 0.52) for (const r of [2.5, 5, 8]) { const X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; if (buildingAt(X, Y) || groundAt(X, Y, 0).road || sinksAt(X, Y, 0)) return false; } return !BUMP.near(x, y, 7).length; };
    for (let r = 0; r < 110 && !site; r += 6) for (let a = 0; a < TAU && !site; a += 0.4) { const x = SPOT[0] + Math.cos(a) * r, y = SPOT[1] + Math.sin(a) * r; if (ok(x, y)) site = { x, y }; } return site;
  }
  function park() {
    const h = findSite(); if (!h) return; ship = { mode: "sit", x: h.x, y: h.y, z: 2.2, vx: 0, vy: 0, a: rand(0, TAU), spin: 0, beam: 0, tilt: 0, roll: 0, gz: 0, t: 0, legs: 1, home: h, loud: 0.35 }; const [x, y] = fwd(ship.a); ship.door = { x: h.x - x * 3.6, y: h.y - y * 3.6 };
    for (let i = 0; i < GREYS; i++) for (let k = 0; k < 9; k++) { const a = rand(0, TAU), r = rand(7, 11), p = { x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r }; if (!buildingAt(p.x, p.y)) { grey(p.x, p.y, 0, { post: p }); break; } }
  }

  // ---------------------------------------------------------------- when
  hooks.step.push(dt => {
    if (S.soft > 0 && !S.up && (S.soft -= dt) <= 0) S.god = false; talk -= dt; if (!hull) return; hello(dt);
    for (const v of cars) if (v.zap > 0) { v.zap -= dt; if (v === car && Math.random() < dt * 5) R3.puff({ x: v.x + rand(-0.9, 0.9), y: v.y + rand(-0.9, 0.9), z: v.z + rand(0.4, 1.2), vx: v.vx * 0.8, vy: v.vy * 0.8, vz: 0.6, life: 0.4, size: 0.07, grow: 0, r: 0.6, g: 2.2, b: 1.5, a: 1, add: 1 }); if (v.zap <= 0) { v.boost = v.shine > 0 ? 1.18 : 1; if (v === car) HUD.toast("whatever they did to the car wore off"); } }
    if (S.up && (!ship || S.dead)) { free(false); } if (ship) step(dt); for (const p of [...crew]) step1(p, dt);
    if ((slow -= dt) > 0) return; slow = 1; mingle(); if (busy() || !on) return; const night = dark(); if (!night) sat = false;
    if (!ship && night && findSite() && D(site, car) < 330 && D(site, car) > 120 && !sat) { if (NPC.hiddenSpot(site.x, site.y, 12)) { sat = true; return park(); } }
    if (!ship) { wait -= night ? 1 : came ? 0.12 : 0.05; if (wait <= 0 && (car.z || 0) < 1 && !S.up && !car.sinking) arrive(); }
  });
  return { call, draw, hang, hurt, show, bend, get ship() { return ship; }, set ship(s) { ship = s; }, get on() { return on && !!hull; }, get site() { return findSite(); }, crew, park, grey, party, local, get wait() { return wait; }, set wait(t) { wait = t; } };
})();
