// the people. bodies, clothes and moves come from people.json (made by tools/people/), one picture each in p/people-*.webp.
// every person's bones get worked out here each frame and go to the graphics chip in one small picture, a row per person
const FOLK = (() => {
  let coat = null, late = null;      // the santa suit. it downloads after you start playing (santa.js, groove.js), so it might not be here yet
  const B = 24, MAX = 196, W = B * 3 + 3;      // a row is everybody's bones, then three more for how somebody's built (form)
  let sent = false, make = null, coated = null, depth = null, data = null, meshes = [], tex = null, buf, clips, last = 0, tick = 0;
  // who's out walking and driving. everybody's in one of these piles, and the number is how often you see them next to the rest of their pile. skin and dye (LOOKS) is somebody whose skin and hair got
  // painted over, same body and no new files, because there's only so many bodies. how big each pile is comes from the town they're in: `mix` in its town.json, or HOME for boomont. those are the 2020 census
  const PILE = { black: [["gym", 11], ["shorts", 8], ["stripes", 7], ["dress", 7], ["tank", 10], ["suit", 5]], white: [["tee", 7], ["dad", 5], ["plant", 3, 1, 3], ["jeans", 5], ["track", 5], ["overall", 3], ["skirt", 3]],
    hispanic: [["polo", 8], ["dad", 4, 4, 0], ["jeans", 5, 3, 1], ["plant", 4], ["sunday", 4]], asian: [["long", 5], ["sunday", 2, 2, 0]] }, HOME = { black: 47, white: 28, hispanic: 18, asian: 4 }, NEARBY = 90;
  const draw_ = (l, n) => { let r = Math.random() * l.reduce((a, q) => a + n(q), 0); return l.find(q => (r -= n(q)) <= 0) || l[0]; }, looks = new Map();
  // whose town is this. a little past the edge still counts, and with two of them it's the closer one
  function mix(x, y) { let m = HOME, best = NEARBY; if (typeof TOWNS !== "undefined") for (const w of TOWNS.all) { const [a, b, c, d] = w.near.box, k = Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d)); if (k < best && w.t.mix) { best = k; m = w.t.mix; } } return m; }
  const paint = ([who, , skin, dye]) => { const k = who + skin + dye; if (!looks.has(k)) looks.set(k, { ...LOOKS.read(LOOKS.code({ ...LOOKS.read(LOOKS.START), body: LOOKS.BODY.findIndex(b => b.n === who), skin, dye })), crowd: 1 }); return looks.get(k); };
  // two of them come down after the title (crew.js), and their hair might still be getting made (salon.js, and that comes after the title too). till then it's somebody else from the same pile
  function cast(p) { const m = mix(p.x, p.y), l = PILE[draw_(Object.keys(PILE), k => m[k] || 0)], q = draw_(l, q => find(q[0]) && (q.length < 3 || window.SALON && SALON.ready(paint(q))) ? q[1] : 0); if (q.length > 2) p.mk = paint(q); return p.who = q[0]; }
  const LOCKS = { dark: ["#1b1410", "#241a14", "#120e0c"], light: ["#2f2015", "#4a3220", "#6e4e2c", "#a07a48", "#1d1611", "#7a3a1c"], old: ["#9a9690", "#c4c0b8", "#6f6b66"] }, OF = { overall: "old", stripes: "old", skirt: "old", tee: "light", dad: "light", plant: "light", jeans: "light", track: "light", sunday: "light", cop: "light" };
  const HATS = ["#7a2620", "#23395c", "#c9c2ae", "#8a7a52", "#2c2f33", "#b05a20", "#33472f"], HER = ["#7d2f4a", "#2f6b6a", "#c9a23f", "#5a4a86", "#d8d2c6", "#a8433a", "#36557f", "#1f2022"];
  const DENIM = ["tee", "gym", "dad", "long", "stripes", "overall", "plant", "jeans", "shorts"];
  const un = s => unpack64(s).buffer;
  const get = LOAD.get;      // a few tries each. one bad download used to turn the whole town blocky
  // a picture, k times its size. it has to come through fetch and not new Image(). if the host sends you somewhere else for the file (the try it
  // links do), the browser won't let a plain image into webgl and everybody goes invisible
  // willReadFrequently keeps it off the graphics chip. lacy and a few others look at the colors right after, and getting a picture back from the chip makes a phone stop and wait for it, every person
  async function pic(u, k = 1) {
    const b = await createImageBitmap(await (await get(u)).blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }); if (k === 1) return b;
    const c = document.createElement("canvas"); c.width = b.width * k; c.height = b.height * k; const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(b, 0, 0, c.width, c.height); b.close(); return c;
  }
  // who you are comes down with the rest of the game, everybody else's friends wait until it's up. otherwise you start out as somebody else
  const parts = n => Promise.all([get(`crew/${n}.json`).then(r => r.json()), pic(`crew/${n}.webp`, matchMedia("(pointer: coarse)").matches ? 0.5 : 1)]); let mine = null;
  async function load() {
    const me = PICK.soon; if (/^[a-z]+$/.test(me) && !PICK.is(me)) { mine = [me, parts(me)]; mine[1].catch(() => {}); }
    try { const d = await (await get("people.json")).json(); clips = d.clips; for (const k in clips) { const c = clips[k], q = new Int16Array(un(c.q)); c.q = Float32Array.from(q, v => v / 32767); c.h = new Float32Array(un(c.h)); }
      const small = matchMedia("(pointer: coarse)").matches;      // a phone gets quarter size pictures, 25 MB instead of 100
      await Promise.all(d.people.map(async p => { try { p.img = await pic(`p/people-${p.name}.webp`, small ? 0.5 : 1); } catch (e) { console.warn("couldn't load " + p.name, e); } })); d.people = d.people.filter(p => p.img); if (!d.people.length) throw "no pictures"; data = d; } catch (e) { console.warn("no people, using the old ones", e); data = null; }
  }
  // one more, after everybody else is in. the crew and the pets come this way (crew.js), a file and a picture each
  // o is for somebody with no picture, whose skin is worked out in the shader instead (aliens.js): what to hand the shader, and how many can be around at once
  async function add(n, o) {
    if (!data || !make) return false; if (find(n)) return true;
    try {
      const [p, img] = await (o ? get(`crew/${n}.json`).then(async r => [await r.json(), o.img]) : mine && mine[0] === n ? mine[1] : parts(n)); if (!o) mine = null; if (find(n)) return true; p.img = img; p.one = p.many ? 0 : 1; Object.assign(p, o); make(p); data.people.push(p); return true;
    } catch (e) { console.warn("couldn't load " + n, e); return false; }
  }
  const find = n => data.people.find(q => q.name === n), look = n => find(n) || LENT[n] && find(LENT[n].sub) || data.people[0];
  // made up people with one spot in town (the oils lady, the hoa president, the boss, the crawfish guy). they come down when you get close and go away again when you leave,
  // so having a lot of them costs a phone nothing. sub is who stands in till they're here. at says where they'd be right now, or nothing. 1 is right here, don't let go of them
  const LENT = {}; let lendT = 0;
  function lend(n, sub, at) { LENT[n] = { sub, at, on: data && find(n) ? 2 : 0 }; }
  // clothes that aren't in the first download. somebody's got them on, or is about to, so go get them and hang on to them. a bad signal gets another try in half a minute
  function want(n) { const l = LENT[n] || (lend(n, LOOKS.named(n).sub, () => null), LENT[n]); l.want = performance.now(); return !!find(n); }
  function lending(x, y, dt) {
    if ((lendT -= dt) > 0) return; lendT = 0.5; const me = player.mk && LOOKS.named((player.mk.real || player.mk).who).sub ? (player.mk.real || player.mk).who : "";      // yours stay, even when you're in the car looking out and nobody's drawing you
    for (const p of people) if (p.mk && LOOKS.BODY[(p.mk.real || p.mk).body].sub) want((p.mk.real || p.mk).who);      // behind you counts too
    for (const n in LENT) { const l = LENT[n], q = me === n ? performance.now() > (l.rest || 0) ? 1 : null : l.want && performance.now() - l.want < 8000 ? performance.now() > (l.rest || 0) ? 1 : null : l.at(), d = q === 1 ? 0 : q ? Math.hypot(q.x - x, q.y - y) : 1e9; if (!l.on && d < 170) { l.on = 1; add(n).then(ok => { l.on = ok ? 2 : 0; if (!ok) { l.at = () => null; l.rest = performance.now() + 30000; } }); } else if (l.on === 2 && d > 260) { l.on = 0; drop(n); } }
  }
  // the other cops. "cop" is always around, these come down when there's police somewhere near and go away once there isn't, because pictures are what a phone runs out of.
  // a phone holds one of them at a time, a computer holds all three. who a cop is gets picked once and sticks (who), so nobody turns into somebody else. env.police = 1 gets everybody here no matter what, for filming
  const FORCE = ["cop2", "cop3", "cop4"], beat = new Set(); let next = Math.floor(Math.random() * FORCE.length), copT = 0, quiet = 0, coming = 0;
  function police(list, dt) {
    if ((copT -= dt) > 0) return; copT = 0.5; if (coming) return; const most = env.police || !matchMedia("(pointer: coarse)").matches ? FORCE.length : 1, on = {}; let some = env.police || GAME.S.stars > 0;
    for (const p of list) if (p.cop) { some = true; on[p.who] = 1; } for (const v of cars) if (v.cop || v.type === "cop") { if (v.driver && v.who) on[v.who.who] = 1; if (!v.posted && Math.hypot(v.x - camX, v.y - camY) < 200) some = true; }
    if (some) { quiet = 0; if (beat.size < most) { const n = FORCE[next++ % FORCE.length]; if (beat.has(n)) return; coming = 1; add(n).then(ok => { coming = 0; if (ok) beat.add(n); else copT = 30; }); } } else if ((quiet += 0.5) > 20) for (const n of beat) if (!on[n]) { beat.delete(n); drop(n); }
  }
  function officer(p) { if (p.swat) return "swat"; if (!p.who || p.who !== "cop" && !find(p.who)) { const l = ["cop", ...beat]; p.who = l[Math.floor(Math.random() * l.length)]; } return p.who; }
  // another cut of the same person (crop.js): same picture, same everything, different corners
  function like(P, g) { const o = P.m[0], m = R3.inst(g, o.material, 16, [["iRow", 4], ["iShirt", 3], ["iPants", 3], ["iHair", 3], ["iHat", 3]]); m.customDepthMaterial = o.customDepthMaterial; m.count = 0; meshes.push(m); return m; }
  // and that one's gone again (fine.js)
  function toss(m) { const i = meshes.indexOf(m); if (i < 0) return; meshes.splice(i, 1); m.parent.remove(m); m.geometry.dispose(); m.dispose(); }
  // the full size picture for one person at a time. phones load everybody's at half (fine.js)
  let crisp = null; async function sharp(P) {
    if (crisp && crisp.P === P || P.one || P.many && !LOOKS.named(P.name) || !matchMedia("(pointer: coarse)").matches) return; const job = crisp, c = crisp = { P, was: P.m[0].material.map.image }, set = (P, img) => { const t = P.m[0].material.map; t.dispose(); t.image = img; t.needsUpdate = true; }; if (job && job.on) set(job.P, job.was);
    try { const img = await pic(P.many ? `crew/${P.name}.webp` : `p/people-${P.name}.webp`, 1); if (crisp !== c) return; set(P, img); c.on = 1; } catch (e) { if (crisp === c) crisp = null; }
  }
  function drop(n) { const p = find(n); if (!p) return; SUIT.drop(p); SHAPE.drop(p); FINE.drop(p); CROP.drop(p); if (crisp && crisp.P === p) crisp = null; data.people.splice(data.people.indexOf(p), 1); for (const m of p.m) { meshes.splice(meshes.indexOf(m), 1); m.parent.remove(m); m.geometry.dispose(); m.dispose(); } const t = p.m[0].material; t.map.dispose(); t.dispose(); }
  // ---------------------------------------------------------------- drawing them
  const VERT = `
attribute float grp; attribute vec4 skI, skW; attribute vec4 iRow; attribute vec3 iShirt, iPants, iHair, iHat; varying vec3 vTint; uniform sampler2D uBones;
mat4 bone(float b) { int x = int(b + .5) * 3, y = int(iRow.x + .5); vec4 r = texelFetch(uBones, ivec2(x, y), 0), s = texelFetch(uBones, ivec2(x + 1, y), 0), t = texelFetch(uBones, ivec2(x + 2, y), 0); return mat4(r.x, s.x, t.x, 0., r.y, s.y, t.y, 0., r.z, s.z, t.z, 0., r.w, s.w, t.w, 1.); }

// boobs, a butt, and a ponytail tucked away, for people somebody made (LOOKS). it pushes the skin out in a soft bump before the bones move it, and turns the light with it
vec3 form(vec3 p, inout vec3 n) {
  int y = int(iRow.x + .5); vec4 a = texelFetch(uBones, ivec2(72, y), 0), b = texelFetch(uBones, ivec2(73, y), 0), c = texelFetch(uBones, ivec2(74, y), 0); if (a.x == 0. && b.x == 0. && c.x == 0.) return p;
  float w = dot(vec4(lessThan(skI, vec4(3.5))), skW), l = w + dot(vec4(equal(floor(skI + .5), vec4(16.))) + vec4(equal(floor(skI + .5), vec4(20.))), skW); vec3 o = p, up = vec3(0., -.18, 1.), back = vec3(0., .1, -1.);
  for (int i = 0; i < 2; i++) { float e = float(i) * 2. - 1.; vec3 q = (p - vec3(e * a.w, a.yz)) / .07; float g = exp(-dot(q, q)) * a.x * w; o += up * g; n += dot(up, n) * g * q * (2. / .07); q = (p - vec3(e * b.w, b.yz)) / .095; g = exp(-dot(q, q)) * b.x * l; o += back * g; n += dot(back, n) * g * q * (2. / .095); }
  if (c.x > 0. && grp > 5.5) o = vec3(0., -9., 0.);
  n = normalize(n); return o; }
mat4 skin() { return bone(skI.x) * skW.x + bone(skI.y) * skW.y + bone(skI.z) * skW.z + bone(skI.w) * skW.w; }`;
  const MOVE = `mat4 skM = skin(); vec3 skN = vec3(0., 0., 1.); transformed = (skM * vec4(form(position / 12000., skN), 1.)).xyz; if (grp > 4.5 && grp < 5.5 || iRow.w > 2.5 && grp > 2.5) transformed = vec3(0., -9., 0.); if (iRow.y > 5.) { vec3 box = floor(mod(vec3(iRow.y, iRow.y / 256., iRow.y / 65536.), 256.)) * .01; transformed = vec3(min(transformed.x, box.y), max(transformed.y, box.x - 1.), min(transformed.z, box.z)); }`;
  function dress(sh) { sh.uniforms.uBones = { value: tex }; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + VERT).replace("#include <beginnormal_vertex>", "vec3 objectNormal = normal; form(position / 12000., objectNormal); objectNormal = mat3(skin()) * objectNormal;").replace("#include <begin_vertex>", `vec3 transformed; ${MOVE}\nvTint = grp < .5 || grp > 4.5 ? vec3(1.) : 2. * (grp < 1.5 ? iShirt : grp < 2.5 ? iPants : grp < 3.5 ? iHair : iHat);`); }
  // anything that might skip a pixel is slow on a lot of phones, even when it doesn't (README, "staying fast"). hardly anybody has a hole in them, so it's only for pictures with clear spots, and for
  // a body with somebody else's head on it (looks.js), where the old one gets cut off
  const lacy = img => { try { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, 128, 128); const d = g.getImageData(0, 0, 128, 128).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 148) return true; return false; } catch (e) { return true; } };
  function holes(P) { for (const m of P.m) if (m.material.alphaTest !== 0.4) { m.material.alphaTest = 0.4; m.material.needsUpdate = true; } }
  function init(inst) {
    if (!data) return false;
    buf = new Float32Array(W * MAX * 4); tex = new THREE.DataTexture(buf, W, MAX, THREE.RGBAFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.onUpdate = () => { sent = true; }; tex.needsUpdate = true;
    depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); depth.onBeforeCompile = dress;
    // the piece on a neck that hides where a face goes on (faces.js) can't throw a shadow on the neck it's hiding
    const thin = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); thin.onBeforeCompile = sh => { dress(sh); sh.vertexShader = sh.vertexShader.replace("void main() {", "attribute float veil;\nvoid main() {").replace(/}\s*$/, "if (veil < .998) gl_Position = vec4(2., 2., 2., 1.); }"); };
    const cloth = p => {
      const map = new THREE.Texture(p.img); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4; map.needsUpdate = true; if (p.wear) WEAR.add(p.name, map, p.img);
      const mat = patch(new THREE.MeshStandardMaterial({ map, roughness: 0.82, alphaTest: lacy(p.img) ? 0.4 : 0, side: THREE.DoubleSide }), p.skin ? { folk: 1, skin: 1 } : p.dye ? { folk: 1, dye: 1 } : p.veil ? { folk: 1, veil: 1 } : { folk: 1 }), was = mat.onBeforeCompile; mat.onBeforeCompile = (sh, r) => { was(sh, r); dress(sh); if (!p.skin) LOOKS.shade(sh, p); for (const k of ["vertex", "fragment"]) sh[k + "Shader"] = sh[k + "Shader"].replace(`#include <uv_pars_${k}>`, m => THREE.ShaderChunk[m.slice(10, -1)].replace("varying vec2 vMapUv", "centroid varying vec2 vMapUv")); if (p.dye) sh.vertexShader = sh.vertexShader.replace("varying vec3 vTint;", "varying vec3 vTint, vTop, vLeg;").replace("vTint = grp", "{ float t = gk.w > 2.5 ? gk.w / 128. : 1.; vTop = iShirt * t; vLeg = iPants * t; } vTint = grp"); if (p.skin) p.skin(sh); if (p.veil) p.veil(sh); }; return [map, mat]; };
    // a face by itself (faces.js), no body on it
    coated = (p, img) => { p.img = img; const [map, mat] = cloth(p); p.map = map; p.img = null; p.m = [{ material: mat, customDepthMaterial: thin }]; };
    make = p => {
      const mat = cloth(p)[1]; p.m = p.lod.map(l => { const g = new THREE.BufferGeometry(), P4 = new Int16Array(un(l.pos)), P3 = new Int16Array(l.n * 3), G = new Uint8Array(l.n); for (let i = 0; i < l.n; i++) { P3.set(P4.subarray(i * 4, i * 4 + 3), i * 3); G[i] = P4[i * 4 + 3]; }
        const at = (n, a, s, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, s, norm)); at("position", P3, 3); at("grp", G, 1); { const k = new Uint8Array(l.n * 4); for (let i = 0; i < l.n; i++) k[i * 4] = G[i]; at("gk", k, 4); } at("normal", new Int8Array(un(l.nor)), 4, true); at("uv", new Uint16Array(un(l.uv)), 2, true); const bI = new Uint8Array(un(l.bone)), bW = new Uint8Array(un(l.wt)); if (p.tail) spare(p, P3, bI, bW); at("skI", bI, 4); at("skW", bW, 4, true); g.setIndex(new THREE.BufferAttribute(new Uint16Array(un(l.idx)), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3);
        const m = inst(g, mat, p.many || (p.one ? 2 : 40), [["iRow", 4], ["iShirt", 3], ["iPants", 3], ["iHair", 3], ["iHat", 3]]); m.customDepthMaterial = depth; return m; });
      p.lod = null; p.img = null; meshes.push(...p.m);
    };
    data.people.forEach(make); HELD.init(inst); PURSE.init(inst); SKATES.init(inst); FANS.init(inst); INK.init(inst, dress); SUIT.init(inst, dress, depth); late = s => { s.init(inst, depth); coat = s; };
    return true;
  }
  // ---------------------------------------------------------------- moving them
  const T = new Float32Array(B * 4), U_ = new Float32Array(B * 4), Rw = new Float32Array(B * 4), Pw = new Float32Array(B * 3), hT = [0, 0, 0], hU = [0, 0, 0];
  function nl(o, i, a, ai, b, bi, t) { let d = a[ai] * b[bi] + a[ai + 1] * b[bi + 1] + a[ai + 2] * b[bi + 2] + a[ai + 3] * b[bi + 3], s = d < 0 ? -t : t, u = 1 - t, x = a[ai] * u + b[bi] * s, y = a[ai + 1] * u + b[bi + 1] * s, z = a[ai + 2] * u + b[bi + 2] * s, w = a[ai + 3] * u + b[bi + 3] * s, l = 1 / Math.sqrt(x * x + y * y + z * z + w * w); o[i] = x * l; o[i + 1] = y * l; o[i + 2] = z * l; o[i + 3] = w * l; }
  // a clip at some moment into o. from/to pick a run of bones, k blends over what's there already
  function sample(name, t, o, h, loop = true, only = null, k = 1) {
    const c = clips[name], n = c.n - 1; let f = t / c.dur; f = loop ? f - Math.floor(f) : clamp(f, 0, 1); f *= n; const i = Math.min(n - 1, f | 0), u = f - i, A = i * B * 4, D = A + B * 4;
    for (let b = 0; b < B; b++) { if (only && !only[b]) continue; if (k < 1) { nl(TMP, 0, c.q, A + b * 4, c.q, D + b * 4, u); nl(o, b * 4, o, b * 4, TMP, 0, k); } else nl(o, b * 4, c.q, A + b * 4, c.q, D + b * 4, u); }
    if (h) for (let e = 0; e < 3; e++) h[e] = c.h[i * 3 + e] * (1 - u) + c.h[i * 3 + 3 + e] * u;
  }
  // standing around like a person: arms down, a breath, a look around. the game clips all stand like they want to fight
  // P is whose body it is. everybody leans on one leg and swaps now and then. way is what their arms are up to: 0 down, 1 hands on their hips, 2 crossed, 3 one hand on a hip
  function stand(a, P, arms) {
    T.fill(0); for (let b = 0; b < B; b++) T[b * 4 + 3] = 1; const t = U.uT.value + a.seed * 50, br = Math.sin(t * 1.5) * 0.012, sw = Math.sin(t * 0.37) * 0.025, lk = Math.sin(t * 0.31) * Math.sin(t * 0.83 + 1) * 0.45;
    setQ(2, br, 0, sw, 1); setQ(3, br * 2, lk * 0.12, sw * 0.6, 1); setQ(4, 0.03, lk * 0.5, 0, 1); setQ(5, 0.04, lk, sw, 1);
    for (const [b, k] of [[6, 1], [11, -1]]) { hang(b + 1, k, 1.46 + br, 0.06 + a.seed * 0.1); hang(b + 2, k, 1.5, 0.2 + a.seed * 0.25, 0.2); hang(b + 3, k, 1.5, 0.25 + a.seed * 0.2, 0.4); hang(b + 4, k, 1.95, 0.3, 0.4); }
    if (!P) return; const J = P.J, g = P.build || (P.build = build(P)), k0 = J[1] / data.hips, sh = a.lean * (0.03 + a.seed * 0.02) + sw * 0.3, on = a.lean > 0 ? 1 : -1, tip = a.lean * 0.05, toe = (i, k, free) => [k * (Math.max(0.085, Math.abs(J[i]) * 0.95) + a.seed * 0.03 + free * 0.035), J[i + 7], Math.max(J[i + 8], J[i + 2] - 0.015) + free * 0.05];
    // as tall as their legs go. a set height left everybody's knees bent like they were skiing
    let dy = 0.05; for (const [l, k] of [[16, 1], [20, -1]]) { const i = l * 3, free = k === on ? 0 : Math.abs(a.lean), E = toe(i, k, free), L = (dist3(J, i, i + 3) + dist3(J, i + 3, i + 6)) * (0.9985 - free * 0.004), x = J[i] + sh - tip * (J[i + 1] - J[1]) - E[0]; dy = Math.min(dy, E[1] + Math.sqrt(Math.max(0, L * L - x * x - (J[i + 2] - E[2]) ** 2)) - J[i + 1] - tip * (J[i] - J[0])); } dy = Math.max(dy, -0.04);
    hT[0] = sh / k0; hT[1] = dy / k0; hT[2] = 0;
    setQ(0, 0, 0, tip * 0.5, 1); setQ(1, 0, 0, tip * 0.2, 1); setQ(2, br, 0, sw - tip * 0.3, 1); setQ(3, br * 2, lk * 0.12, sw * 0.6 - tip * 0.5, 1);
    for (const [l, k] of [[16, 1], [20, -1]]) {
      const i = l * 3, n = i + 3, f = i + 6, L1 = dist3(J, i, n), L2 = dist3(J, n, f), free = k === on ? 0 : Math.abs(a.lean), hx = J[0] + sh + (J[i] - J[0]) - tip * (J[i + 1] - J[1]), hy = J[1] + dy + tip * (J[i] - J[0]) + J[i + 1] - J[1], hz = J[i + 2];
      two(l, [hx, hy, hz], toe(i, k, free), L1, L2, [k * (0.15 + free * 0.5), 0, 1], 0); setQ(l + 2, 0, k * (0.12 + free * 0.16), 0, 1); T.copyWithin((l + 3) * 4, (l + 2) * 4, (l + 3) * 4);
    }
    if (arms && g.waist) for (const [b, k] of [[6, 1], [11, -1]]) {
      const i = (b + 1) * 3, n = i + 3, w = i + 6, L1 = dist3(J, i, n), L2 = dist3(J, n, w), S = [J[i] + sh, J[i + 1] + dy, J[i + 2]], y = J[1];
      if (a.way === 1 || a.way === 2 && !g.cross || a.way === 3 && k === on) { two(b + 1, S, [k * (g.side + 0.035) + sh, y + 0.1, g.mid + 0.02], L1, L2, [k, -0.1, -0.45], k); aim(b + 3, k, 1, [-0.55, -0.55, 0.62]); aim(b + 4, k, 1, [-0.75, -0.45, 0.45]); }
      else if (a.way === 2 && g.cross) { const o = k > 0; two(b + 1, S, [k * (o ? -0.07 : -0.08) + sh, J[i + 1] - 0.27 + (o ? 0.05 : -0.01), g.front + (o ? 0.105 : 0.04)], L1, L2, [k * 0.8, -1, 0.1], k); aim(b + 3, k, 1, o ? [-0.65, 0.35, -0.65] : [-0.7, 0.3, -0.65]); aim(b + 4, k, 1, o ? [-0.25, 0.1, -0.95] : [-0.35, 0.2, -0.9]); }      // hands wrap around the arms. point them straight across and they stick out like flippers
    }
  }
  const dist3 = (J, a, b) => Math.hypot(J[a] - J[b], J[a + 1] - J[b + 1], J[a + 2] - J[b + 2]);
  // two bones from S to E, bent toward pole. k is 0 for a leg, or which arm
  function two(b, S, E, L1, L2, pole, k) {
    let x = E[0] - S[0], y = E[1] - S[1], z = E[2] - S[2]; const d = Math.min(Math.hypot(x, y, z), (L1 + L2) * 0.9995), l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; const p = pole[0] * x + pole[1] * y + pole[2] * z; let u = pole[0] - p * x, v = pole[1] - p * y, w = pole[2] - p * z; const m = Math.hypot(u, v, w) || 1; u /= m; v /= m; w /= m;
    const c = (d * d + L1 * L1 - L2 * L2) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - c * c)), up = [x * c + u * h, y * c + v * h, z * c + w * h], lo = [x * d - up[0], y * d - up[1], z * d - up[2]], q = k || 1;
    aim(b, q, k, [up[0] * q, up[1], up[2]]); aim(b + 1, q, k, [lo[0] * q, lo[1], lo[2]]);
  }
  // how far their waist sticks out, so hands land on them and not in them. cross: can their arms get around the front of them. big jacket or a big belly and short arms can't, the elbows go in and the shoulders blow up like balloons. madi and daryl's big sleeves stick out like boards
  function build(P) { const g = P.m[0].geometry.attributes, p = g.position.array, G = g.grp.array, I = g.skI.array, J = P.J, r = { side: 0.1, front: 0.05, mid: J[2] }; for (let i = 0; i < G.length; i++) { const b = I[i * 4], x = Math.abs(p[i * 3] / 12000), y = p[i * 3 + 1] / 12000, z = p[i * 3 + 2] / 12000; if (G[i] > 4 || b > 3) continue; if (Math.abs(y - J[1] - 0.1) < 0.06) r.side = Math.max(r.side, x); if (y > J[1] + 0.12 && y < J[13] - 0.12 && x < 0.16) r.front = Math.max(r.front, z); } r.cross = Math.hypot(J[21] + 0.08, r.front + 0.04 - J[23], 0.28) < (dist3(J, 21, 24) + dist3(J, 24, 27)) * 0.99 && !/^(madi|daryl)$/.test(P.name); r.waist = !/^(adam|daryl|louis)$/.test(P.name); return r; }      // those three have too much hanging off of them to find their own hips
  function hang(b, k, z, x, tw = 0) { const s = -Math.sin(z / 2) * k, c = Math.cos(z / 2), S_ = -Math.sin(x / 2), C_ = Math.cos(x / 2); const r = [S_ * c, -S_ * s, C_ * s, C_ * c], e = Math.sin(tw / 2), f = Math.cos(tw / 2); setQ(b, r[0] * f + r[3] * e, r[1] * f + r[2] * e, r[2] * f - r[1] * e, r[3] * f - r[0] * e); }
  // two quaternions, a after b. and where a joint is right now, from the turns in T
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], nod = x => [Math.sin(x / 2), 0, 0, Math.cos(x / 2)], four = (l, b) => [l[b * 4], l[b * 4 + 1], l[b * 4 + 2], l[b * 4 + 3]];
  const spun = (q, v) => { const [a, b, c, w] = q, [x, y, z] = v, u = 2 * (b * z - c * y), s = 2 * (c * x - a * z), n = 2 * (a * y - b * x); return [x + w * u + b * n - c * s, y + w * s + c * u - a * n, z + w * n + a * s - b * u]; };
  function joint(P, b) { const J = P.J, up = data.par[b]; if (up < 0) { const k = J[1] / data.hips; return [J[0] + hT[0] * k, J[1] + hT[1] * k, J[2] + hT[2] * k]; } const o = joint(P, up), d = spun(mul(four(T, up), four(P.A, up)), [0, 1, 2].map(e => J[b * 3 + e] - J[up * 3 + e])); return o.map((v, e) => v + d[e]); }
  // the running clips are bent over like they lost a contact. straighten them up, in radians: hips, three up the back, neck, head, arms
  const PERK = { walk: [0, 0, 0.03, 0.15, 0.05, 0.13, 0], stroll: [0, 0, 0.02, 0.1, 0.04, 0.12, 0], jog: [0.05, 0.05, 0.14, 0.47, 0.28, 0.24, 0.24], sprint: [0.14, 0.14, 0.24, 0.52, 0.4, 0.22, 0.28] };
  function perk(want) { const l = PERK[want]; if (l) for (let b = 0; b < 16; b++) { const x = l[Math.min(b, 6)]; if (x) setQ(b, ...mul(nod(-x), four(T, b))); } }
  // both hands on a gun. HOLD is where the grip goes from the right shoulder (left, up, ahead) and how far their chest turns. at is where the other hand goes on the gun itself.
  // aimed it's up at their eyes, not aimed it points at the ground out in front of them. guns.js puts the gun in the right hand, this puts the hands where the gun needs them
  const HOLD = { pistol: { up: [0, 0.03, 0.47], down: [0, -0.3, 0.33], dip: 0.75, turn: 0 }, smg: { up: [0.05, -0.04, 0.36], down: [0.05, -0.2, 0.32], dip: 0.65, turn: 0.42, fore: 0.17, low: 0.004 }, shotgun: { up: [0.05, -0.03, 0.43], down: [0.05, -0.24, 0.36], dip: 0.65, turn: 0.55, fore: 0.36, low: -0.004 } };
  // both hands over the bar of whatever they're pushing. how far ahead, how high and how far apart, in meters
  const BAR = { cart: [0.45, 1, 0.19], mower: [0.48, 0.98, 0.14] };
  function shove(p, P) {
    const J = P.J, s = 1.08 * (p.tall || 1), [z, y, x] = BAR[p.push.k] || BAR.cart, len = (i, j) => dist3(J, i * 3, j * 3), c = Math.sin(0.75), d = Math.cos(0.75);
    for (const [b, k] of [[6, 1], [11, -1]]) {
      const S = joint(P, b + 1), H = BALLIN.palm(k, [0, -0.25, 1], [0, -1, -0.25]), arm = (len(b + 1, b + 2) + len(b + 2, b + 3)) * 0.985, E = [k * x / s, y / s + 0.012, z / s - len(b + 3, b + 4) * 0.8], far = Math.hypot(...E.map((v, e) => v - S[e])); if (far > arm) for (let e = 0; e < 3; e++) E[e] = S[e] + (E[e] - S[e]) * arm / far;
      two(b + 1, S, E, len(b + 1, b + 2), len(b + 2, b + 3), [k * 0.5, -1, -0.3], k); setQ(b + 3, ...H); setQ(b + 4, ...mul(H, [0, 0, -k * c, d]));
    }
  }
  // the gator, across both arms. it goes by whoever's got it: up against their belly, a bit under their shoulders, and it bobs when they do. p.held is where that is in meters, ahead and up (missions.js puts it there).
  // then the arms go under it, one by the front legs and one by the back ones, palms up. short arms don't make it all the way across, they still end up underneath
  const GIRTH = 0.158, UNDER = 0.045;      // half as wide as it is, and how thick a forearm is
  function cradle(p, P) {
    const J = P.J, k = p.fit || 1.08 * (p.tall || 1), w = k * (1 + ((p.wide || 1) - 1) * 0.35), fat = p.mk && LOOKS.girth(p.mk), L = joint(P, 7), R = joint(P, 12), belly = (P.build || (P.build = build(P))).front * (fat ? fat.belly[1] : 1) + (SUIT.worn(p) ? 0.1 : 0), len = (i, j) => dist3(J, i * 3, j * 3);
    const lean = Math.max(0, (L[2] + R[2]) / 2 - J[23]), z = belly + lean + GIRTH / w, y = (L[1] + R[1]) / 2 - 0.36 / k; p.held = { f: z * w, z: y * k + (p.body ? p.body.lift : 0.07) };
    for (const [b, q, S] of [[6, 1, L], [11, -1, R]]) {
      const a = len(b + 1, b + 2), c = len(b + 2, b + 3), E = [q * 0.2 / w, y - UNDER / k, z + 0.04 / w], x = E[0] - S[0], h = E[1] - S[1], far = Math.sqrt(Math.max(0, ((a + c) * 0.985) ** 2 - x * x - h * h)); E[2] = Math.min(E[2], S[2] + far);
      two(b + 1, S, E, a, c, [q * 0.5, -1, -0.5], q); const H = BALLIN.palm(q, [-q * 0.25, 0.12, 1], [0, 1, -0.2]); setQ(b + 3, ...H); setQ(b + 4, ...mul(H, [0, 0, -q * Math.sin(0.3), Math.cos(0.3)]));
    }
  }
  function wield(p, a, P, dt, move) {
    const want = (p.pose || 0) > 0.5 ? 1 : 0, u = a.sight = a.sight === undefined ? want : a.sight + clamp(want - a.sight, -dt * 5, dt * 9), k = u * u * (3 - 2 * u), G = HOLD[p.gun] || HOLD.pistol, J = P.J, s = J[1] / 0.923, long = !!G.fore, dip = G.dip * (1 - k), w = -G.turn * (0.55 + 0.45 * k);
    const face = (b, y, x) => setQ(b, ...mul([0, Math.sin(y / 2), 0, Math.cos(y / 2)], nod(x))); if (!move) for (const [b, f] of [[2, 0.4], [3, 1]]) face(b, w * f, 0.04 + k * 0.05); else if (w) for (const b of [2, 3]) setQ(b, ...mul([0, Math.sin(w * (b - 1) / 4), 0, Math.cos(w * (b - 1) / 4)], four(T, b)));
    if (k > 0.3 || !move) { const lk = (1 - k) * Math.sin(U.uT.value * 0.31 + a.seed * 15) * 0.35; face(4, lk * 0.5 + w * 0.2, 0.05); face(5, lk, 0.03 + (long ? k * 0.06 : 0)); } for (const [b, z] of [[6, 1], [11, -1]]) { T.copyWithin(b * 4, 12, 16); setQ(b, ...mul(four(T, b), [0, 0, z * 0.04, 1])); }
    const g = HELD.grip(P), R = joint(P, 12), L = joint(P, 7), tilt = nod(dip), belly = (P.build || (P.build = build(P))).front, fat = clamp((belly - 0.14) * 6, 0, 1), at = G.up.map((v, e) => lerp(e === 2 ? Math.max(G.down[2], belly + 0.17) : G.down[e], v, k) * s), mid = long ? R[0] : (R[0] + L[0]) / 2 - 0.015, grip = [mid + at[0], R[1] + at[1], R[2] + at[2]], off = spun(tilt, g), len = (i, j) => dist3(J, i * 3, j * 3), wrist = grip.map((v, e) => v - off[e]);
    // arms that don't reach that far bring it in closer
    const reach = (len(12, 13) + len(13, 14)) * 0.985, far = Math.hypot(...wrist.map((v, e) => v - R[e])); if (far > reach) for (let e = 0; e < 3; e++) { const d = (wrist[e] - R[e]) * (reach / far - 1); wrist[e] += d; grip[e] += d; }
    two(12, R, wrist, len(12, 13), len(13, 14), long ? [-0.9, -1, -0.1] : [-0.45 - fat, -1, 0], -1); const hand = mul(tilt, HELD.level(four(clips.aim.q, 14))); setQ(14, ...hand); setQ(15, ...mul(hand, [0, 0, Math.sin(0.6), Math.cos(0.6)]));
    const arm = (len(7, 8) + len(8, 9)) * 0.985, on = (x, y, z) => { const d = spun(tilt, [x * g[3], y * g[3], z * g[3]]); return grip.map((v, e) => v + d[e]); }, palm = len(9, 10); let E, H, curl;
    if (long) { let z = G.fore; do E = on(0.012, G.low - 0.03 * s, z - palm * 0.75); while (Math.hypot(...E.map((v, e) => v - L[e])) > arm && (z -= 0.02) > 0.1); H = BALLIN.palm(1, spun(tilt, [-0.35, 0.12, 1]), spun(tilt, [-0.25, 1, 0])); curl = 1.15; }
    else { E = on(0.062, -0.052, -0.045); H = BALLIN.palm(1, spun(tilt, [-0.42, 0.1, 1]), spun(tilt, [-1, 0.1, -0.3])); curl = 1.25; }
    two(7, L, E, len(7, 8), len(8, 9), [(long ? 0.25 : 0.45) + fat, -1, 0], 1); setQ(9, ...H); setQ(10, ...mul(H, [0, 0, -Math.sin(curl / 2), Math.cos(curl / 2)]));
  }
  const TMP = new Float32Array(4), UP = new Array(B).fill(0).map((_, i) => i >= 2 && i < 16 ? 1 : 0), ARMS = UP.map((_, i) => i >= 6 && i < 16 ? 1 : 0);
  const GAIT = { walk: 1.25, stroll: 1.25, jog: 2.9, sprint: 5.2 };
  const setQ = (b, x, y, z, w) => { const l = 1 / Math.hypot(x, y, z, w); T[b * 4] = x * l; T[b * 4 + 1] = y * l; T[b * 4 + 2] = z * l; T[b * 4 + 3] = w * l; };
  function who(p) {
    if (p.cop) return officer(p); if (p.mk) { const l = p.mk.real || p.mk; if (LOOKS.BODY[l.body].sub) { const here = want(l.who); if (here === !!p.mk.real) { LOOKS.dress(p, here ? l : LOOKS.standin(l)); p.wear = null; } } return p.mk.who; } if (p.isPlayer) return SAVE.me && find(SAVE.me) ? SAVE.me : "tee"; if (p.who) return p.who; return cast(p);
  }
  function pose(p, a, dt, person) {
    const dx = p.x - (a.x ?? p.x), dy = p.y - (a.y ?? p.y), d = Math.hypot(dx, dy); a.x = p.x; a.y = p.y; if (dt > 0 && d < 3) a.v += (d / dt - a.v) * Math.min(1, dt * 9); if (p.amp < 0.05) a.v = Math.min(a.v, 0.2);
    if (p.flop && p.down) return FLOP.pose(p, a, setQ, { T, P: person, h: hT }); if (p.perch) { a.v = 0; return ride(p, a, dt, person); } const wet = p.wade && !p.hop && !p.down; a.flat = (a.flat || 0) + ((wet && !(p.pose > 0.5) ? clamp((a.v - 0.5) / 1.2, 0, 1) : 0) - (a.flat || 0)) * Math.min(1, dt * 4); if (wet) return swim(p, a, dt);
    let want = p.down ? "die" : a.v > 4.1 ? "sprint" : a.v > 2.1 ? "jog" : a.v > 0.22 ? a.gait : p.smoke || p.dug ? "use" : p.party ? "dance" : p.chat || p.job === "stand" && !p.push ? "talk" : "idle";
    if (want !== a.clip) { if (a.clip === "die" && !(p.sinking || p.lift)) a.up_ = 1e-3; if (want === "die") a.up_ = 0; if (a.clip) { if (!(a.up_ > 1e-3)) { a.from.set(a.q); a.fh = [...a.h]; } a.mix = a.up_ ? 1 : 0; } const g = GAIT[want] && GAIT[a.clip]; if (a.clip === "swim") a.t = 0; a.t = g ? a.t / clips[a.clip].dur * clips[want].dur : want === "die" ? p.ko === undefined ? 0 : 0.5 : a.seed * clips[want].dur; a.clip = want; }
    a.t += dt * (want === "die" && p.ko !== undefined && a.t < 1 ? 1.25 : GAIT[want] ? clamp(a.v / GAIT[want] / person.leg, 0.5, 1.7) : 1); if (a.mix < 1) a.mix = Math.min(1, a.mix + dt * (want === "die" ? 9 : 5));
    if (want === "idle" || want === "talk") {
      if ((a.shift = (a.shift ?? 0) - dt) < 0) { if (a.shift > -1 && a.lean !== undefined && a.mix >= 1) { a.from.set(a.q); a.fh = [...a.h]; a.mix = 0; } a.shift = 7 + Math.random() * 14; a.lean = (a.lean > 0 ? -1 : 1) * (0.6 + Math.random() * 0.4); const r = Math.random(); a.way = p.isPlayer || p.push || p.smoke ? 0 : r < 0.5 ? 0 : r < 0.68 ? 1 : r < 0.84 ? p.mk ? 3 : 2 : 3; }      // crossed arms bunch up at the shoulder, and people look close at the ones they made
     
      hT[0] = hT[1] = hT[2] = 0; const busy = p.bend || p.gun || p.stance || p.jolt !== undefined || p.pose || p.pet; stand(a, p.bend || p.alien ? null : person, want === "idle" && !busy); if (want === "talk") sample("talk", a.t, T, null, true, ARMS, 0.7); } else { sample(want, a.t, T, hT, want !== "die"); perk(want); } const ps = p.pose || 0;
    if (!p.down) {
      if (ps >= 3 || p.jolt !== undefined || p.won > 0) ;      // fists.js has it, down below
      else if (ps > 1.5) { const s = Math.sin(U.uT.value * 5 + a.seed * 9) * 0.05; for (const [b, k] of [[7, 1], [12, -1]]) { setQ(b, 0, 0, k * (0.5 + s), 0.86); for (const e of [1, 2, 3]) setQ(b + e, -0.1, 0, k * (0.68 + s), 0.72); } }
      else if (ps > 0.5 && p.isPlayer && GAME.S.carry && GAME.S.carry.k === "gator") cradle(p, person);
      else if (ps > 0.5 && p.isPlayer && GAME.S.carry) for (const [b, k] of [[6, 1], [11, -1]]) { aim(b + 1, k, 1, [0.32, -0.86, 0.36]); aim(b + 2, k, 1, [-0.05, -0.06, 1]); for (const e of [3, 4]) aim(b + e, k, 1, [-0.12, 0.05, 1]); }      // arms full
      else if (p.gun) wield(p, a, person, dt, !!GAIT[want]);
      else if (ps > 0.5) sample("push", a.t, T, null, true, ARMS);
      else if (p.push && !p.push.still) shove(p, person);
      else if (p.dog && a.v < 4) { hang(12, -1, 1.4, 0.3); hang(13, -1, 1.45, 1); hang(14, -1, 1.5, 1.15, -0.5); hang(15, -1, 2.3, 1.2, -0.5); }      // one hand on the leash
      fly(p, a, dt); if (p.bend) p.bend(p, a, setQ, aim, { T, P: person, h: hT, dt, two }); else if (!p.gun && SUIT.worn(p) && !(p.isPlayer && GAME.S.carry)) SUIT.wide(T); FISTS.pose(p, a, setQ, aim, { T, P: person, h: hT, dt, two });
    }
    if (p.down || a.up_) FISTS.floor(p, a, setQ, { T, P: person, h: hT, dt, two });
    if (a.mix < 1) { const k = a.mix * a.mix * (3 - 2 * a.mix); for (let b = 0; b < B; b++) nl(T, b * 4, a.from, b * 4, T, b * 4, k); for (let e = 0; e < 3; e++) hT[e] = a.fh[e] * (1 - k) + hT[e] * k; }
    a.q.set(T); a.h = [...hT];
  }
  // off the ground: one knee up and the other leg behind, arms out. on the way down the legs reach for it
  const AIR = new Float32Array(B * 4);
  function fly(p, a, dt) {
    const h = p.hop || 0, to = h > 0.15 && !p.bend && !p.down && !p.perch ? 1 : 0, v = dt > 0 ? (h - (a.hop0 || 0)) / dt : 0; a.hop0 = h; a.air = (a.air || 0) + (to - (a.air || 0)) * Math.min(1, dt * (to ? 13 : 18)); a.fall = (a.fall || 0) + ((to && v < 0 ? 1 : 0) - (a.fall || 0)) * Math.min(1, dt * 7); if (a.air < 0.02) return;
    AIR.set(T); const f = a.fall, mix = (l, m) => l.map((q, i) => lerp(q, m[i], f)), arms = !p.gun && !(p.pose > 0.5);
    aim(16, 1, 0, mix([0.08, -0.5, 0.85], [0.1, -0.85, 0.5])); aim(17, 1, 0, mix([0, -1, -0.3], [0.02, -1, 0.05])); aim(20, -1, 0, mix([0.08, -0.95, -0.35], [0.1, -0.95, 0.1])); aim(21, -1, 0, mix([0, -0.5, -0.85], [0.02, -1, -0.25])); for (const l of [16, 20]) for (const e of [2, 3]) T.copyWithin((l + e) * 4, (l + 1) * 4, (l + 2) * 4);
    if (arms) for (const [s, k, q] of [[7, 1, -0.25], [12, -1, 0.4]]) { aim(s, k, 1, mix([0.6, -0.6, q], [0.75, -0.42, 0.12])); aim(s + 1, k, 1, mix([0.3, -0.35, q + 0.6], [0.6, -0.05, 0.5])); for (const e of [2, 3]) T.copyWithin((s + e) * 4, (s + 1) * 4, (s + 2) * 4); }
    for (let b = arms ? 7 : 16; b < B; b++) nl(T, b * 4, AIR, b * 4, T, b * 4, a.air);
  }
  function aim(b, k, from, to) { const l = Math.hypot(...to), x = to[0] / l * k, y = to[1] / l, z = to[2] / l, f = from ? [k, 0, 0] : [0, -1, 0]; setQ(b, f[1] * z - f[2] * y, f[2] * x - f[0] * z, f[0] * y - f[1] * x, 1 + f[0] * x + f[1] * y + f[2] * z); }
  // on a pet's back. it goes by the pet they're on: legs around its ribs, hands on its neck, and the back bends till the hands get there.
  // their middle gives when it comes up under them, and the head stays level
  function ride(p, a, dt, P) {
    const m = p.steed || GAME.S.mount; T.fill(0); for (let b = 0; b < B; b++) T[b * 4 + 3] = 1; a.h = [0, 0, 0];
    if (m && m.sad) {
      const J = P.J, s = CREW.size(m), K = 1.08 * (p.tall || 1), go = clamp(Math.hypot(p.vx, p.vy) / 16, 0, 1), to = q => [q[0] * s / K, (q[1] * s - p.perch) / K, (q[2] * s - p.seat) / K], G = to(m.hold), high = (p.z || 0) + p.perch + m.bob, turn = (r, y, z) => [Math.cos(r) * y - Math.sin(r) * z, Math.sin(r) * y + Math.cos(r) * z], tilt = m.tilt || 0;
      a.high = a.clip === "ride" ? a.high + (high - a.high) * Math.min(1, dt * 7) : high; const give = clamp(high - a.high, -0.12, 0.12), S = {}, shy = [0.35, 0.65, 0.85, 1];
      // how far the shoulders are from the neck, bent over this much. they bend just enough to reach. if that's too far their hands go lower down on the shoulders, and if that's too far (louis) they sit up
      const arm = (h, lean, E) => { const i = h * 3 + 3; let y = J[1], z = J[2]; for (const [f, t, w] of [[0, 1, 0.35], [1, 2, 0.65], [2, 3, 0.85], [3, h, 1], [h, h + 1, 1]]) { const q = turn(lean * w, J[t * 3 + 1] - J[f * 3 + 1], J[t * 3 + 2] - J[f * 3 + 2]); y += q[0]; z += q[1]; } S[h] = [y, z]; return Math.hypot(Math.abs(J[i]) - E[0], E[1] + 0.03 - y, E[2] - 0.05 - z) - (dist3(J, i, i + 3) + dist3(J, i + 3, i + 6)) * 0.95; }, far = (lean, E) => Math.max(arm(6, lean, E), arm(11, lean, E));      // whichever arm's shorter, daryl's don't match
      const half = (lo, hi, f) => { for (let i = 0; i < 9; i++) { const c = (lo + hi) / 2; if (f(c) > 0) lo = c; else hi = c; } return hi; }, sit = 0.05 + go * 0.38 - m.sad[2] * 1.1 + give * 1.8, most = Math.max(sit, 0.6 + go * 0.2), near = [G[0], J[1] + 0.02, J[2] + 0.24], E = k => [G[0], lerp(G[1], near[1], k), lerp(G[2], near[2], k)];
      let lean = sit, k0 = 0; if (far(sit, G) > 0) { if (far(most, G) <= 0) lean = half(sit, most, l => far(l, G)); else if (far(most, near) <= 0) { lean = most; k0 = half(0, 1, k => far(most, E(k))); } } const W = E(k0); far(lean, W);
      const nod = (b, x, y = 0, z = 0) => setQ(b, Math.sin(x / 2), y, z, Math.cos(x / 2)); for (let b = 0; b < 4; b++) nod(b, lean * shy[b]); nod(6, lean); nod(11, lean); nod(4, lean * 0.6); nod(5, lean * 0.12 - give * 0.5, Math.sin(U.uT.value * 0.5) * 0.12 * (1 - go) - clamp((m.turn || 0) * 0.12, -0.25, 0.25), -tilt * 0.3);
      const out = m.k.wide * s / K + 0.05, L1 = dist3(J, 48, 51), L2 = dist3(J, 51, 54);
      for (const [h, l, k] of [[6, 16, 1], [11, 20, -1]]) {
        const i = h * 3 + 3, A1 = dist3(J, i, i + 3), A2 = dist3(J, i + 3, i + 6); two(h + 1, [J[i], ...S[h]], [k * W[0], W[1] + 0.03, W[2] - 0.05], A1, A2, [k, -0.7, -0.35], k); aim(h + 3, k, 1, [-0.15, -0.4, 0.9]); aim(h + 4, k, 1, [-0.2, -0.9, 0.35]);
        const H = turn(lean * 0.35, J[l * 3 + 1] - J[1], J[l * 3 + 2] - J[2]); two(l, [J[l * 3], J[1] + H[0], J[2] + H[1]], [k * out, J[1] - (L1 + L2) * 0.74 - give * 0.6, J[2] + 0.12 - go * 0.2], L1, L2, [k * 0.75, 0.1, 1], 0); setQ(l + 2, 0.1 + go * 0.12, k * 0.2, 0, 1); T.copyWithin((l + 3) * 4, (l + 2) * 4, (l + 3) * 4);
      }
    }
    if (a.clip !== "ride") { a.from.set(a.q); a.mix = 0; a.clip = "ride"; } a.mix = Math.min(1, a.mix + dt * 5); if (a.mix < 1) for (let b = 0; b < B; b++) nl(T, b * 4, a.from, b * 4, T, b * 4, a.mix); a.q.set(T);
  }
  // in the water. moving, they're laid out flat doing the crawl. not moving, they stay up with their arms out and their legs going around.
  // a.flat is how laid out they are, draw() tips the whole body over with it. so here up is ahead of them and back is out of the water
  function swim(p, a, dt) {
    const f = a.flat; a.t += dt * (0.55 + a.v * 0.13) * TAU; const c = a.t, idle = c * 1.1; T.fill(0); for (let b = 0; b < B; b++) T[b * 4 + 3] = 1;
    const roll = Math.sin(c) * 0.22 * f, lie = (x, y, z, X, Y, Z) => [lerp(x, X, f), lerp(y, Y, f), lerp(z, Z, f)];
    setQ(1, 0, roll * 0.3, 0, 1); setQ(2, -0.04 * f, roll * 0.6, 0, 1); setQ(3, -0.06 * f, roll, 0, 1); setQ(4, -0.2 * f, roll * 0.5, 0, 1); setQ(5, -0.38 * f, Math.max(0, Math.sin(c)) * 0.35 * f + Math.sin(U.uT.value * 0.7) * 0.15 * (1 - f), 0, 1);
    for (const [s, l, k] of [[6, 16, 1], [11, 20, -1]]) {
      const h = c + (k > 0 ? 0 : Math.PI), over = Math.max(0, -Math.sin(h)), w = Math.sin(idle), kick = Math.sin(c * 3 + (k > 0 ? 0 : Math.PI)) * 0.24, g = idle * 1.2 + (k > 0 ? 0 : Math.PI);      // over: that arm's out of the water, coming back around with the elbow bent
      aim(s + 1, k, 1, lie(0.8, -0.35, 0.45 + w * 0.2, 0.22 + over * 0.45, Math.cos(h), Math.sin(h))); aim(s + 2, k, 1, lie(0.55 + w * 0.5, 0.05, 0.7, 0.1, Math.cos(h) + over * 0.9, Math.sin(h) + over * 0.5)); T.copyWithin((s + 3) * 4, (s + 2) * 4, (s + 3) * 4); T.copyWithin((s + 4) * 4, (s + 2) * 4, (s + 3) * 4);
      aim(l, k, 0, lie(0.3 + Math.sin(g) * 0.12, -0.85, 0.45 + Math.cos(g) * 0.3, 0.06, -1, kick)); aim(l + 1, k, 0, lie(0.05 - Math.sin(g) * 0.2, -1, -0.45 + Math.cos(g) * 0.25, 0.04, -1, kick - 0.18)); T.copyWithin((l + 2) * 4, (l + 1) * 4, (l + 2) * 4); T.copyWithin((l + 3) * 4, (l + 1) * 4, (l + 2) * 4);
    }
    if (p.gun && p.pose > 0.5 && p.pose < 3) sample("aim", a.t, T, null, true, UP);
    if (a.clip !== "swim") { a.from.set(a.q); a.mix = 0; a.clip = "swim"; } a.mix = Math.min(1, a.mix + dt * 4); if (a.mix < 1) for (let b = 0; b < B; b++) nl(T, b * 4, a.from, b * 4, T, b * 4, a.mix); a.q.set(T); a.h = [0, 0, 0];
  }
  // a pet's bones bend from the one before, not from the world like people's do
  function bend(row, P, R) {
    const o = row * W * 4, J = P.J, par = P.pet.par;
    for (let b = 0; b < par.length; b++) {
      const i = b * 3, [sx, sy, sz] = [Math.sin(R[i]), Math.sin(R[i + 1]), Math.sin(R[i + 2])], [cx, cy, cz] = [Math.cos(R[i]), Math.cos(R[i + 1]), Math.cos(R[i + 2])], L = [cy * cz, -cy * sz, sy, cx * sz + sx * sy * cz, cx * cz - sx * sy * sz, -sx * cy, sx * sz - cx * sy * cz, sx * cz + cx * sy * sz, cx * cy], x = J[i], y = J[i + 1], z = J[i + 2], m = o + b * 12, p = par[b] < 0 ? -1 : o + par[b] * 12;
      for (let r = 0; r < 3; r++) { const l = [L[r * 3], L[r * 3 + 1], L[r * 3 + 2]]; BD[r * 4] = l[0]; BD[r * 4 + 1] = l[1]; BD[r * 4 + 2] = l[2]; BD[r * 4 + 3] = J[i + r] - l[0] * x - l[1] * y - l[2] * z; }
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) buf[m + r * 4 + c] = p < 0 ? BD[r * 4 + c] : buf[p + r * 4] * BD[c] + buf[p + r * 4 + 1] * BD[4 + c] + buf[p + r * 4 + 2] * BD[8 + c] + (c === 3 ? buf[p + r * 4 + 3] : 0);
    }
  }
  const BD = new Float32Array(12);
  // walk down the skeleton and write this person's row
  function solve(row, who, q, h) {
    const par = data.par, J = who.J, A = who.A, o = row * W * 4, k = who.J[1] / data.hips;
    for (let b = 0; b < B; b++) {
      const i = b * 4, x = q[i], y = q[i + 1], z = q[i + 2], w = q[i + 3], X = A[i], Y = A[i + 1], Z = A[i + 2], V = A[i + 3], a = w * X + x * V + y * Z - z * Y, c = w * Y - x * Z + y * V + z * X, d = w * Z + x * Y - y * X + z * V, e = w * V - x * X - y * Y - z * Z; Rw[i] = a; Rw[i + 1] = c; Rw[i + 2] = d; Rw[i + 3] = e;
      const p = par[b], j = b * 3; if (p < 0) { Pw[0] = J[0] + h[0] * k; Pw[1] = J[1] + h[1] * k; Pw[2] = J[2] + h[2] * k; } else { const M = o + p * 12, u = J[j] - J[p * 3], v = J[j + 1] - J[p * 3 + 1], n = J[j + 2] - J[p * 3 + 2]; for (let r = 0; r < 3; r++) Pw[j + r] = Pw[p * 3 + r] + buf[M + r * 4] * u + buf[M + r * 4 + 1] * v + buf[M + r * 4 + 2] * n; }
      const m = o + b * 12; buf[m] = 1 - 2 * (c * c + d * d); buf[m + 1] = 2 * (a * c - d * e); buf[m + 2] = 2 * (a * d + c * e); buf[m + 4] = 2 * (a * c + d * e); buf[m + 5] = 1 - 2 * (a * a + d * d); buf[m + 6] = 2 * (c * d - a * e); buf[m + 8] = 2 * (a * d - c * e); buf[m + 9] = 2 * (c * d + a * e); buf[m + 10] = 1 - 2 * (a * a + c * c);
      for (let r = 0; r < 3; r++) buf[m + r * 4 + 3] = Pw[j + r] - buf[m + r * 4] * J[j] - buf[m + r * 4 + 1] * J[j + 1] - buf[m + r * 4 + 2] * J[j + 2];
    }
  }
  // how somebody's built, for the ones people make. every body's got one shape it came in, so this makes each bone fatter or thinner around itself, and it works in any clothes.
  // out is how much their arms and legs scoot over to make room. somebody driving doesn't scoot, or their hands come off the wheel
  // shaped is somebody who gets a real body for it (shape.js). that's done already, so all that's left is moving their arms and legs over
  const real = p => !!p.mk && !(p.santa && coat) && !SUIT.worn(p) && SHAPE.has(p.mk);
  function form(row, P, l, out = 1, shaped = false) {
    const o = row * W * 4, J = P.J, g = shaped ? SHAPE.move(l) : LOOKS.girth(l), c = P.curves || (P.curves = curves(P)), t = o + B * 12; buf.set([shaped ? 0 : LOOKS.bust(l), ...c.bust, shaped ? 0 : LOOKS.seat(l), ...c.seat], t); if (LOOKS.shorn(l)) buf[t + 8] = 1; if (!g) return;
    const cz = J[5] - 0.01, one = [1, 1], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], fat = (b, D, sx, sz, C) => {      // D is which way the bone runs. it only grows around that
      const m = o + b * 12; for (let r = 0; r < 3; r++) { const i = m + r * 4, v = [buf[i], buf[i + 1], buf[i + 2]], q = D ? v[0] * D[0] + v[1] * D[1] + v[2] * D[2] : 0, w = D ? v.map((x, e) => x * sx + (1 - sx) * q * D[e]) : [v[0] * sx, v[1], v[2] * sz]; for (let e = 0; e < 3; e++) { buf[i + 3] += (v[e] - w[e]) * C[e]; buf[i + e] = w[e]; } } };
    const chest = [0, 4, 8].map(r => buf[o + 36 + r]), hip = [0, 4, 8].map(r => buf[o + r]);
    if (out) for (let r = 0; r < 3; r++) { const a = chest[r] * (shaped ? g.arm : (g.chest[0] - 1) * J[21] * 0.85) * out, h = hip[r] * (shaped ? g.leg : (g.hip[0] - 1) * J[48] * 0.9) * out; for (let b = 7; b < 11; b++) { buf[o + b * 12 + r * 4 + 3] += a; buf[o + (b + 5) * 12 + r * 4 + 3] -= a; } for (let b = 16; b < 20; b++) { buf[o + b * 12 + r * 4 + 3] += h; buf[o + (b + 4) * 12 + r * 4 + 3] -= h; } }
    if (out && g.up) for (const [b, k] of [[7, 1], [12, -1]]) { const i = b * 3, m = o + b * 12, S = [0, 1].map(r => buf[m + r * 4] * J[i] + buf[m + r * 4 + 1] * J[i + 1] + buf[m + r * 4 + 2] * J[i + 2] + buf[m + r * 4 + 3]), s = Math.sin(g.up * k), c = Math.cos(g.up); for (let q = m; q < m + 48; q += 12) for (let e = 0; e < 4; e++) { const x = buf[q + e] - (e > 2 ? S[0] : 0), y = buf[q + 4 + e] - (e > 2 ? S[1] : 0); buf[q + e] = x * c - y * s + (e > 2 ? S[0] : 0); buf[q + 4 + e] = x * s + y * c + (e > 2 ? S[1] : 0); } }
    if (shaped) { if (g.head !== 1) fat(5, null, g.head, g.head, [0, 0, J[17]]); return; }
    [g.hip, g.belly, mid(g.belly, g.chest), g.chest].forEach((s, b) => fat(b, null, s[0], s[1], [0, 0, cz])); fat(4, null, g.neck, g.neck, [0, 0, J[14]]); if (g.head !== 1) fat(5, null, g.head, g.head, [0, 0, J[17]]); for (const b of [6, 11]) { const s = mid(one, g.chest); fat(b, null, s[0], s[1], [0, 0, cz]); }
    for (const [b, s] of [[7, g.arm], [8, g.fore], [12, g.arm], [13, g.fore], [16, g.leg], [17, g.calf], [20, g.leg], [21, g.calf]]) { const i = b * 3, D = [0, 1, 2].map(e => J[i + 3 + e] - J[i + e]), L = Math.hypot(...D); fat(b, D.map(v => v / L), s, s, [J[i], J[i + 1], J[i + 2]]); }
  }
  // where their boobs and butt are: whatever sticks out the most, front and back
  function curves(P) {
    const g = P.m[0].geometry.attributes, p = g.position.array, I = g.skI.array, J = P.J, far = (y0, y1, k, ok) => { let z = -9, y = 0; for (let i = 0; i < I.length / 4; i++) { const x = Math.abs(p[i * 3] / 12000), h = p[i * 3 + 1] / 12000, d = p[i * 3 + 2] / 12000 * k; if (ok(I[i * 4]) && x > 0.04 && x < 0.12 && h > y0 && h < y1 && d > z) { z = d; y = h; } } return [y, z * k]; };
    const S = J[22], H = J[49], b = far(S - 0.22, S - 0.09, 1, b => b < 4), s = far(H - 0.08, H + 0.1, -1, b => b < 4 || b === 16 || b === 20), h = LOOKS.BODY.find(q => q.n === P.name); return { bust: [b[0], b[1] - 0.012, 0.078], seat: [s[0], s[1] + 0.015, 0.08] };
  }
  // a ponytail. it hangs off the head, straight down, and lags behind when they speed up, turn, or bounce. it borrows the left fingers' bone (pack.mjs).
  // tx is how far it's swung out sideways, tz front to back, both in radians
  function tail(row, P, a, dt, go, turn, Q) {
    const f = mul([-Q[36], -Q[37], -Q[38], Q[39]], four(Q, 10)); knuckles(row, P, clamp(-2 * Math.atan2(f[2] * Math.sign(f[3] || 1), Math.abs(f[3])), 0, 1.6));
    const o = row * W * 4, m = o + 10 * 12, h = o + 5 * 12, c = o + 3 * 12, [X, Y, Z] = P.tail, k = a.tail || (a.tail = { x: 0, z: 0, vx: 0, vz: 0, go, turn }), n = Math.min(4, Math.ceil(dt / 0.016)) || 0;
    if (n) { const s = dt / n, push = clamp((go - k.go) / dt, -30, 30), whip = clamp((turn - k.turn) / dt, -60, 60), bob = Math.sin(a.t / (clips[a.clip] || clips.idle).dur * TAU) * Math.min(1, go / 3), hop = Math.min(1, go / 7); k.go = go; k.turn = turn;
      for (let i = 0; i < n; i++) { k.vx += (-52 * k.x - 4.2 * k.vx + bob * 13 - whip * 0.35 + turn * 2.2) * s; k.vz += (-52 * k.z - 4.2 * k.vz - push * 1.1 - hop * 16 + Math.abs(bob) * hop * 12) * s; k.x = clamp(k.x + k.vx * s, -1, 1); k.z = clamp(k.z + k.vz * s, -1.3, 0.05); } }
    const p = [0, 1, 2].map(r => buf[h + r * 4] * X + buf[h + r * 4 + 1] * Y + buf[h + r * 4 + 2] * Z + buf[h + r * 4 + 3]), lean = Math.max(0, Math.atan2(buf[c + 9], buf[c + 10])), sx = Math.sin(k.x), cx = Math.cos(k.x), sz = Math.sin(lean - k.z), cz = Math.cos(lean - k.z);
    const R = [cx, -sx, 0, cz * sx, cz * cx, -sz, sz * sx, sz * cx, cz]; for (let r = 0; r < 3; r++) { for (let e = 0; e < 3; e++) buf[m + r * 4 + e] = R[r * 3 + e]; buf[m + r * 4 + 3] = p[r] - R[r * 3] * X - R[r * 3 + 1] * Y - R[r * 3 + 2] * Z; }
  }
  // a ponytail took the left fingers' bone, so they couldn't make a fist. they get the left toes' one instead, and those toes go with the foot
  function spare(p, X, I, K) {
    const J = p.J, d = [30, 31, 32].map(i => J[i] - J[i - 3]), L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
    for (let i = 0; i < I.length; i += 4) for (let k = 0; k < 4; k++) { if (I[i + k] === 19) I[i + k] = 18; else if (I[i + k] === 9 && K[i + k]) { const n = i / 4 * 3, s = clamp((((X[n] / 12000 - J[27]) * d[0] + (X[n + 1] / 12000 - J[28]) * d[1] + (X[n + 2] / 12000 - J[29]) * d[2]) / L - 0.8) / 0.3, 0, 1), w = Math.round(K[i + k] * s); if (!w) continue; let e = [0, 1, 2, 3].find(e => !K[i + e]); if (w === K[i + k]) e = k; else if (e === undefined) { if (s < 0.5) continue; e = k; } if (e !== k) { K[i + k] -= w; K[i + e] = w; } I[i + e] = 19; break; } }
  }
  // that hand again, bent at the knuckles by however much
  function knuckles(row, P, k) {
    const o = row * W * 4, h = o + 9 * 12, m = o + 19 * 12, A = P.A, J = P.J, s = Math.sin(-k / 2), c = Math.cos(k / 2), [x, y, z, w] = [A[36], A[37], A[38], A[39]], n = [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)], [a, b, d] = n.map(v => v * s), M = [1 - 2 * (b * b + d * d), 2 * (a * b - d * c), 2 * (a * d + b * c), 2 * (a * b + d * c), 1 - 2 * (a * a + d * d), 2 * (b * d - a * c), 2 * (a * d - b * c), 2 * (b * d + a * c), 1 - 2 * (a * a + b * b)], v = [0, 1, 2].map(e => J[30 + e] - M[e * 3] * J[30] - M[e * 3 + 1] * J[31] - M[e * 3 + 2] * J[32]);
    for (let r = 0; r < 3; r++) for (let e = 0; e < 4; e++) { const q = i => e < 3 ? M[i * 3 + e] : v[i]; buf[m + r * 4 + e] = buf[h + r * 4] * q(0) + buf[h + r * 4 + 1] * q(1) + buf[h + r * 4 + 2] * q(2) + (e === 3 ? buf[h + r * 4 + 3] : 0); }
  }
  // what they're made of besides the picture: hair, hat, and clothes that suit them
  function flesh(p, name, P) {
    let a = p.body; if (!a) { const s = Math.random(), lk = LOCKS[OF[name] || "dark"]; a = p.body = { up: 0.07, lift: 0.07, v: 0, t: 0, mix: 1, seed: s, clip: "", gait: Math.random() < 0.5 ? "walk" : "stroll", q: new Float32Array(B * 4), from: new Float32Array(B * 4), h: [0, 0, 0], fh: [0, 0, 0], hair: pick(lk), hat: pick(HATS) }; if (P.sex === "female" && !p.isPlayer && Math.random() < 0.65) p.shirt = pick(HER); if ((name === "tank" || name === "track") && !p.isPlayer) p.pants = pick(["#17181a", "#1f2230", "#2a2f38"]); if (DENIM.includes(name) && !p.isPlayer && Math.random() < 0.75) p.pants = pick(["#3a4d6e", "#2b3850", "#5a708f", "#465c80", "#23293a"]); }
    if (p.wear !== name) { p.wear = name; p.her = P.sex === "female"; if (p.cop) a.hair = "#1b1410"; if (p.mk) { if (p.mk.crowd) a.hair = LOOKS.HAIRS[p.mk.dye]; else LOOKS.dress(p, p.mk); } else if (p.isPlayer || p.you) PICK.dress(p, name); } return a;
  }
  const tint = (A, n, p, a, hex, P) => { A.iShirt.setXYZ(n, ...hex(p.shirt)); A.iPants.setXYZ(n, ...hex(p.pants)); A.iHair.setXYZ(n, ...hex(a.hair)); A.iHat.setXYZ(n, ...hex(a.hat)); if (A.iRow.itemSize > 3) LOOKS.paint(A, n, p, P); };
  const CM = new THREE.Matrix4(), SM = new THREE.Matrix4(), SV = new THREE.Vector3(), DQ = new Float32Array(B * 4), NONE = [0, 0, 0];
  // how much room there is between the top of somebody and the roof of the car they're sat in
  function gap(row, P, w, f) {
    const g = P.m[0].geometry.attributes, p = g.position.array, I = g.skI.array, K = g.skW.array, J = P.J, o = row * W * 4; solve(row, P, w.q, NONE); if (P.tail) tail(row, P, { t: 0 }, 0, 0, 0, w.q); let least = 9;
    if (!P.top) { P.top = []; for (let i = 0; i < g.grp.count; i++) if (g.grp.array[i] < 4.5 && p[i * 3 + 1] / 12000 > J[13]) P.top.push(i); }      // neck and up
    for (const i of P.top) { const r = [0, 0, 0]; for (let k = 0; k < 4; k++) { const h = K[i * 4 + k] / 255, m = o + I[i * 4 + k] * 12; if (h) for (let e = 0; e < 3; e++) r[e] += h * (buf[m + e * 4] * p[i * 3] / 12000 + buf[m + e * 4 + 1] * p[i * 3 + 1] / 12000 + buf[m + e * 4 + 2] * p[i * 3 + 2] / 12000 + buf[m + e * 4 + 3]); }
      least = Math.min(least, f.over(w.hip[0] + (J[0] - r[0]) * w.s, w.hip[2] + (J[2] - r[2]) * w.s) - w.hip[1] - (r[1] - J[1]) * w.s); }
    return least;
  }
  // how they sit in that kind of car, for somebody that's on their way in (doors.js). the last row's never anybody, so it's good for measuring
  function sat(type, p, P) { const suit = SUIT.worn(p); return SEATS.bend(type, suit ? P.suited || (P.suited = Object.create(P, { name: { value: P.name + " suit" } })) : P, B, (w, f) => gap(MAX - 1, P, w, f) - (suit ? SUIT.OVER * w.s : 0)); }
  // the ones behind a wheel. they hang on the car's own matrix, so they lean when it leans
  const cm = v => clamp(Math.round(v * 100), 10, 255), same = w => w;      // p.out: somebody hanging out the window. it gets how they'd sit and gives back how they do (posted.js)
  function drivers(row, hex, cam, dt) {
    for (const { v, p, M } of SEATS.sat) {
      const bike = v.spec.bike;      if (row >= MAX - 4) break; const name = who(p), P = look(name), a = flesh(p, name, P), near = P.one || Math.hypot(M[12] - cam.x, M[13] - cam.y, M[14] - cam.z) < (bike ? 13 : 5.5) ? 0 : 1, suit = SUIT.worn(p), top = !suit && (CROP.body(p, P) || P.m[near]), m = suit ? SUIT.body(P, near) : real(p) ? SHAPE.body(P, top, p.mk) : top, n = m.count; if (n >= m.max) continue; const w = bike ? BIKES.pose(v, P) : (p.out || same)(SEATS.bend(v.type, suit ? P.suited || (P.suited = Object.create(P, { name: { value: P.name + " suit" } })) : P, B, (w, f) => gap(row, P, w, f) - (suit ? SUIT.OVER * w.s : 0))); DQ.set(bike ? w.q.subarray(0, B * 4) : w.q);      // the crew's simple models look like crumpled foil up close
      const t = U.uT.value + a.seed * 50, y = clamp(-(v.wheel || 0) * 0.5 + Math.sin(t * 0.31) * Math.sin(t * 0.83 + 1) * 0.25, -0.5, 0.5); v.gaze = y * 0.6; if (!bike) DQ[5 * 4 + 1] = Math.sin(y / 2); if (!bike) DQ[5 * 4 + 3] = Math.cos(y / 2);      // looking where they're going, mostly
      if (p.selfie && !bike) p.selfie(DQ, clips.aim.q.subarray(56, 60)); solve(row, P, DQ, NONE); if (p.mk) form(row, P, p.mk, 0, real(p)); if (P.tail) tail(row, P, a, dt, 0, clamp(v.av || 0, -3, 3), DQ); if (bike && BIKES.rides(v) && v === car) bald(row, P); SM.makeRotationY(Math.PI).scale(SV.setScalar(w.s)).setPosition(w.hip[0] + P.J[0] * w.s, w.hip[1] - P.J[1] * w.s, w.hip[2] + P.J[2] * w.s); m.setMatrixAt(n, CM.fromArray(M).multiply(SM)); m.count++; if (bike) { if (suit) { m.A.iRow.setXY(n, row, 0); tint(m.A, n, p, a, hex, P); row += 1 + SUIT.wear(P, m, n, row, buf, near); continue; } if (p !== GAME.player && !P.one) lid(row, P, p, v.type); if (p.isPlayer || p.ink) INK.wear(p, P, name, m, n, row, buf, real(p) ? near : P.m.indexOf(m)); if (p.mk) PARTS.wear(p, m, n, buf, row * W * 4 + 60, near, hex, p !== GAME.player, near + 1); m.A.iRow.setXY(n, row++, 0); tint(m.A, n, p, a, hex, P); continue; } const cut = cm(P.J[1] + (w.fl - w.hip[1]) / w.s + 1) + cm(P.J[0] + (w.hip[0] + w.door) / w.s) * 256 + cm(P.J[2] + (w.hip[2] - w.toe) / w.s) * 65536; if (p.selfie) HELD.put("phone", P, clips.aim.q.subarray(56, 60), CM, buf, row * W * 4); if (p.mk) PARTS.wear(p, m, n, buf, row * W * 4 + 60, near, hex, suit, near + 1); m.A.iRow.setXY(n, row++, cut); tint(m.A, n, p, a, hex, P); if (suit) row += SUIT.wear(P, m, n, row - 1, buf, false, cut, 0.8);      // the car's floor, door and front wheel, so boots and robes don't hang out. three numbers in one, in cm
    }
    return row;
  }
  // most of them wear a helmet, less on the big loud one, this is texas. it goes wherever their head went
  const LM = new THREE.Matrix4(), LIDS = [0xe8e6e0, 0x17181a, 0xc8481a, 0x1d4fa8, 0xb3161c, 0x2f8a2a, 0xd8b414], LC = new THREE.Color();
  function lid(row, P, p, type) {
    const m = VEH[type].dirt && type !== "minibike" ? BIKES.lids : BIKES.shells; p.lid ??= Math.random() < ({ possum: 0.4, badidea: 0.92, scooter: 0.6, minibike: 0.25 }[type] ?? 0.75) ? pick(LIDS) : 0; if (!m || !p.lid || m.count >= m.max) return; const o = row * W * 4 + 5 * 12, J = P.J, h = P.skull || (P.skull = skull(P)), n = m.count++;
    LM.set(...buf.subarray(o, o + 12), 0, 0, 0, 1); m.setMatrixAt(n, CM.multiply(LM).multiply(SM.makeTranslation(h[0], h[1], h[2]).scale(SV.setScalar(h[3])))); LC.set(p.lid); m.A.iCol.setXYZ(n, LC.r, LC.g, LC.b); m.A.iSt.setXYZW(n, 0, 0, 0, 0); m.A.iMo.setXYZW(n, 0, 0, 0, 0);
  }
  // looking out of your own eyes your head and chest are in the way, so everything but your forearms and legs shrinks to a point
  function bald(row, P) { for (const [b, j] of [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [11, 0], [7, 8], [12, 13]]) { const o = row * W * 4 + b * 12, J = P.J.slice(j * 3, j * 3 + 3); for (let i = o; i < o + 12; i += 4) { buf[i + 3] += buf[i] * J[0] + buf[i + 1] * J[1] + buf[i + 2] * J[2]; buf[i] = buf[i + 1] = buf[i + 2] = 0; } } }
  // a hand down to next to nothing, for when they get a different one (guns.js). not all the way to zero, or the skin by the wrist forgets which way it's facing and goes black
  function fold(row, P, at, ...more) { const J = P.J, w = row * W * 4 + at * 12; for (let r = 0; r < 12; r += 4) { const v = buf[w + r] * J[at * 3] + buf[w + r + 1] * J[at * 3 + 1] + buf[w + r + 2] * J[at * 3 + 2] + buf[w + r + 3]; const E = [buf[w + r] * 0.002, buf[w + r + 1] * 0.002, buf[w + r + 2] * 0.002]; for (const b of [at, ...more]) { const o = row * W * 4 + b * 12 + r; buf[o] = E[0]; buf[o + 1] = E[1]; buf[o + 2] = E[2]; buf[o + 3] = v - E[0] * J[at * 3] - E[1] * J[at * 3 + 1] - E[2] * J[at * 3 + 2]; } } }
  // the middle of somebody's head and how big it is next to the helmet
  function skull(P) { const g = P.m[0].geometry.attributes, p = g.position.array, I = g.skI.array, K = g.skW.array, lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < g.grp.count; i++) { if (g.grp.array[i] > 4.5) continue; let w = 0; for (let k = 0; k < 4; k++) if (I[i * 4 + k] === 5) w += K[i * 4 + k] / 255; if (w > 0.9) for (let e = 0; e < 3; e++) { const v = p[i * 3 + e] / 12000; lo[e] = Math.min(lo[e], v); hi[e] = Math.max(hi[e], v); } } return [(lo[0] + hi[0]) / 2, hi[1] - 0.115, (lo[2] + hi[2]) / 2, clamp((hi[0] - lo[0]) / 0.20, 0.95, 1.25)]; }
  const HV = new THREE.Vector3();
  function draw(list, place, hex, done, cam, low) {
    if (BIKES.lids) BIKES.lids.count = BIKES.shells.count = 0; HELD.clear(); PURSE.clear(); SKATES.clear(); FANS.clear(); INK.clear(); SUIT.clear(); if (coat) coat.clear(); PARTS.clear(); SHAPE.clear();
    tick++; for (const [i, p] of list.entries()) if (p.body && !p.hidden && (p.isPlayer || (tick + i & 7) === 0)) { p.body.up = PICK.up && !TOWNS.start ? -0.05 : p.stood ?? footing(p.x, p.y, p.z || 0, p.walk || p.isPlayer ? 0.075 : 0.055); p.wade = sinksAt(p.x, p.y, p.z || 0) || DIP.swims(p.x, p.y, p.z || 0) ? 1 : 0; }      // the pavement is a few cm thick. the lot everybody lines up in isn't, and you're close enough there to see them float
    for (const p of env.pets || []) if (!p.hidden && (tick & 7) === 0) p.wade = sinksAt(p.x, p.y, p.z || 0) ? 1 : 0;
    const now = U.uT.value, dt = clamp(now - last, 0, 0.1); last = now; lending(cam.x, cam.z, dt); police(list, dt);
    // how far down in the river they are. people are in it to the shoulders, or laid out along the top when they're swimming, a pet to the top of its back, and whoever's riding one goes down with it
    const deep = (p, full) => { p.sunk = (p.sunk || 0) + ((p.wade && !p.hop ? full : 0) - (p.sunk || 0)) * Math.min(1, dt * 5); return p.sunk && p.sunk - Math.sin(now * 2.6 + p.x) * 0.05 * p.sunk; }; for (const m of meshes) m.count = 0; for (let i = B * 12; i < buf.length; i += W * 4) buf.fill(0, i, i + 12); let row = 0;
    for (const p of list) {
      if (row >= MAX - 4) break; if (p.hidden) continue; const name = who(p), P = look(name); P.leg = P.leg || P.J[1] / data.hips;
      const a = flesh(p, name, P);
      pose(p, a, dt, P); if (PURSE.has(name)) PURSE.grip(p, a.q); solve(row, P, a.q, a.h); if (p.mk) form(row, P, p.mk, 1, real(p)); if (P.tail) { const w = dt > 0 ? clamp(angDiff(p.a, a.yaw ?? p.a) / dt, -9, 9) : 0; a.yaw = p.a; tail(row, P, a, dt, a.v, w, a.q); } const off = Math.hypot(p.x - cam.x, p.y - cam.z, cam.y - (p.z || 0)), far = low && !p.isPlayer && off > (PICK.up ? 12 : 9) || off > 34 || p.rough, fine = p.mk && (p.isPlayer || PICK.up && !p.plain) && off < 14, suit = SUIT.worn(p), top = !suit && CROP.body(p, P), onto = m => real(p) ? SHAPE.body(P, m, p.mk) : m, m = suit ? SUIT.body(P, far ? 1 : 0) : p.santa && coat ? coat.body(P, far ? 1 : 0) : fine && !far && !(p.isPlayer && INK.any()) ? FINE.body(P, onto(top || P.m[0])) : onto(top || P.m[far ? 1 : 0]), n = m.count; if (n >= m.max) continue; m.count++;
      const flat = p.perch ? 0 : a.flat || 0, st = p.perch ? p.seat : -0.95 * flat, on = p.perch ? p.steed || GAME.S.mount : null, sink = deep(p, on ? CREW.size(on) * on.k.back * 0.62 : lerp(1.34 * (p.tall || 1), 0.3, flat)); const tip = on && on.tilt || 0, hi = p.perch ? p.perch + on.bob : 0, over = Math.sin(tip) * hi; place(m, n, p.x + Math.sin(p.a) * st + Math.cos(p.a) * over, p.y - Math.cos(p.a) * st + Math.sin(p.a) * over, (p.z || 0) + hi * Math.cos(tip) - sink + (p.hop || 0) + (a.lift += (a.up - a.lift) * Math.min(1, dt * 14)), p.a + Math.PI, 1.33 * flat, tip, p.fit ? p.fit / (p.tall || 1) : 1.08, p.tall || 1, 1 + ((p.wide || 1) - 1) * 0.35); if ((p.isPlayer || p.ink) && !suit && (!far || low)) INK.wear(p, P, name, m, n, row, buf, far ? 1 : 0); if (p.dog) { m.getMatrixAt(n, CM); HV.set(Pw[45], Pw[46], Pw[47]).applyMatrix4(CM); DOGS.hold(p.dog, HV.x, HV.z, HV.y); } const A = m.A; if ((p.prop || p.gun) && !p.perch && !(p.prop === "comb" && SUIT.lost(p, P))) { m.getMatrixAt(n, CM); HELD.put(p.prop || p.gun, P, clips.aim.q.subarray(56, 60), CM, buf, row * W * 4); } if (PURSE.has(name) && !p.perch && !a.flat) { m.getMatrixAt(n, CM); PURSE.put(p, P, CM, buf, row * W * 4); } if (p.skates && !p.perch && !a.flat) { m.getMatrixAt(n, CM); SKATES.put(p, P, CM, buf, row * W * 4); } if (p.gear && !p.perch && !suit) { m.getMatrixAt(n, CM); FANS.put(p, CM, buf, row * W * 4); } A.iRow.setXY(n, row, 0); tint(A, n, p, a, hex, P); if (p.mk) PARTS.wear(p, m, n, buf, row * W * 4 + 60, far ? 1 : 0, hex, suit, far ? 2 : fine ? 0 : 1); const own = row; if (suit) row += SUIT.wear(P, m, n, row, buf, far); else if (p.helm && !p.perch && !a.flat) { m.getMatrixAt(n, CM); lid(row, P, p, p.helm); } else if (p.santa && coat) coat.wear(P, m, n, row, far ? 1 : 0); if (p.prop === "comb" && !p.perch) fold(own, P, 14, 15); else if (!suit && a.fist && a.fist.k > 0.5 && !p.perch) { m.getMatrixAt(n, CM); if (HELD.fists(P, CM, buf, own * W * 4, p.mk && LOOKS.palm(p.mk))) { fold(own, P, 14, 15); fold(own, P, 9, P.tail ? 19 : 10); } } row++;
    }
    row = drivers(row, hex, cam, dt);
    for (const p of env.pets || []) {
      const P = find(p.n); if (p.hidden || !P || row >= MAX) continue; bend(row, P, p.rot); const s = CREW.size(p), far = low || Math.hypot(p.x - cam.x, p.y - cam.z, cam.y - (p.z || 0)) > 40 + p.big * 40, m = P.m[far ? 1 : 0], n = m.count; if (n >= m.max) continue; m.count++; m.A.iRow.setXY(n, row++, 0);
      p.lift = (p.lift ?? 0.07) + ((p.up || 0.07) - (p.lift ?? 0.07)) * Math.min(1, dt * 8); const over = -P.pet.low * s * Math.sin(p.tilt || 0); place(m, n, p.x + Math.cos(p.a) * over, p.y + Math.sin(p.a) * over, (p.z || 0) + p.lift + p.bob + (p.hop || 0) - P.pet.low * s * Math.cos(p.tilt || 0) - deep(p, s * p.k.back * 0.62), p.a + Math.PI, 0, p.tilt || 0, s, 1, 1);
    }
    for (const m of meshes) done(m); if (BIKES.lids) { done(BIKES.lids); done(BIKES.shells); } HELD.done(done); PURSE.done(done); SKATES.done(done); FANS.done(done); INK.finish(done); SUIT.finish(done); if (coat) coat.finish(done); PARTS.done(done); if (sent) tex.image = { data: buf.subarray(0, Math.max(1, row) * W * 4), width: W, height: Math.max(1, row) }; tex.needsUpdate = true;      // the first time it's all of it, to make room. after that it's only the people who are here
  }
  return { load, init, draw, sat, coat(s) { late(s); }, find, add, lend, want, lending, holes, get, like, cast, PILE, toss, sharp, pic, coated: (p, img) => coated(p, img), row: W * 4, has: n => !!data && !!find(n), hips: p => { const P = data && look(who(p)); return P ? P.J[1] * 1.08 * (p.tall || 1) : 1; }, get on() { return !!data; }, get data() { return data; } };
})();
