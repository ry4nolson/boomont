// what a made up person looks like. somebody picks a body, a skin, hair, glasses, a hat, a beard and some colors, and that comes out as eleven letters.
// it costs a phone next to nothing: everything's off the bodies and pictures the town's already got (people.js), just put together a different way.
// make.js is the page where you do it, guests.js puts the ones ryan said yes to in town. the order of these lists is in people's saves and on the server, so only ever add to the end.
"use strict";
const LOOKS = (() => {
  // n is the body in people.json. head is where their eyes are, up and ahead (meters), and how big their head is next to the one the parts were made on. meshy ones get more room for the hair they've got.
  // own is what's modeled right into them, so you can't trade it. grow is what they can have on top of that. cut is the hair they came with. tops is what you can do to the shirt: 1 lose the sleeves, 2 show some stomach, 3 both
  const BODY = [
    { n: "tee", head: [1.682, 0.144, 1], cut: "short", tops: 3, say: "skinny, t-shirt" }, { n: "gym", head: [1.623, 0.085, [1.06, 1.06, 1.03]], own: "hair", grow: "ponytail long bun mullet", tops: 3, say: "big arms, t-shirt" }, { n: "dad", head: [1.583, 0.05, 1], own: "hair hat", grow: "ponytail long mullet", tops: 3, say: "big guy, cap" }, { n: "polo", head: [1.62, 0.089, [1.24, 1.12, 1.1]], own: "hair", grow: "ponytail long bun mullet", say: "work shirt, boots" }, { n: "long", head: [1.551, 0.13, 0.96], cut: "shaggy", tops: 2, say: "skinny, long sleeves" }, { n: "suit", head: [1.784, 0.145, 1], say: "a suit" }, { n: "stripes", head: [1.671, 0.133, 0.96], cut: "short", say: "older, striped shirt" }, { n: "overall", head: [1.607, 0.134, 0.97], cut: "short", say: "older, overalls" }, { n: "plant", head: [1.682, 0.145, 1], cut: "short", say: "hi-vis vest" },
    { n: "tank", head: [1.564, 0.12, [1.24, 1.17, 1.13]], own: "hair", tops: 3, say: "ponytail, jeans" }, { n: "jeans", head: [1.573, 0.067, [1.3, 1.12, 1.12]], own: "hair", grow: "ponytail long bun", tops: 1, say: "short hair, capris" }, { n: "shorts", head: [1.588, 0.121, 0.94], cut: "afro", tops: 3, say: "short shorts, t-shirt" }, { n: "track", head: [1.498, 0.129, 0.94], cut: "bob", tops: 3, say: "sweatpants, t-shirt" }, { n: "dress", head: [1.568, 0.127, 0.93], cut: "bangs", say: "a plain dress" }, { n: "sunday", head: [1.534, 0.125, 0.95], cut: "long bob", say: "a sundress" }, { n: "skirt", head: [1.409, 0.073, 1], own: "hair hat", say: "visor, blouse" },
  ];
  const SKIN = ["#f3d3bd", "#e8bd9e", "#d9a27e", "#c98f62", "#b47a4c", "#99623a", "#7d4a2b", "#613620", "#4f2d1d", "#3a2016"];
  const HAIRS = ["#0e0c0c", "#2b1c14", "#4a3020", "#6e4a2c", "#97683a", "#c39a5c", "#e3cb92", "#8a3418", "#c4581e", "#8d8a86", "#dcd8d0", "#b0307c", "#2f58b8", "#2f8a4c", "#6b3aa0"];
  const CLOTH = ["#17181a", "#4a4c50", "#8f9092", "#e4e0d6", "#7a1f1c", "#c22f26", "#d8661c", "#e0a92a", "#3f6b34", "#7ba05b", "#1f6f6c", "#26324a", "#2f58a8", "#7fa6cf", "#5b3a86", "#d06a98", "#5a4030", "#b59a6c"];

  const FIELDS = ["body", "skin", "hair", "dye", "eyes", "hat", "hatc", "face", "shirt", "pants", "top"];
  // the parts themselves are in parts.js
  const HAIR = [{ n: "what they came with" }, { n: "buzzed" }, { n: "short" }, { n: "shaggy" }, { n: "afro" }, { n: "bob" }, { n: "bangs" }, { n: "long bob" }, { n: "ponytail" }, { n: "long" }, { n: "bun" }, { n: "mullet" }];
  const EYES = [{ n: "none" }, { n: "square" }, { n: "round" }, { n: "shades" }], HAT = [{ n: "none" }, { n: "ball cap" }, { n: "hard hat" }, { n: "cowboy hat" }, { n: "beanie" }], FACE = [{ n: "none" }, { n: "beard" }, { n: "goatee" }, { n: "mustache" }, { n: "big beard" }];
  // 1 in the number is no sleeves, 2 is no bottom half (crop.js)
  const TOP = [{ n: "regular" }, { n: "tank top" }, { n: "crop top" }, { n: "cropped tank top" }];
  const LISTS = { body: BODY, skin: SKIN, hair: HAIR, dye: HAIRS, eyes: EYES, hat: HAT, hatc: CLOTH, face: FACE, shirt: CLOTH, pants: CLOTH, top: TOP };

  // ---------------------------------------------------------------- eleven letters and back. it comes from strangers, so anything odd is nobody. the first ones had ten, before there were tank tops, and those still work
  const code = l => FIELDS.map(f => l[f].toString(36)).join(""), seen = new Map();
  function read(s) {
    if (typeof s !== "string" || !/^[0-9a-z]{10,11}$/.test(s)) return null; let l = seen.get(s); if (l !== undefined) return l; l = {};
    for (const [i, f] of FIELDS.entries()) { l[f] = parseInt(s[i] || "0", 36); if (l[f] >= LISTS[f].length) { l = null; break; } } if (seen.size > 500) seen.clear(); if (l) { l.who = BODY[l.body].n; l.code = s; Object.freeze(l); } seen.set(s, l); return l;
  }
  const START = code({ body: 0, skin: 2, hair: 0, dye: 2, eyes: 0, hat: 0, hatc: 0, face: 0, shirt: 11, pants: 11, top: 0 });
  // can this body even wear one of those. a body with its own hair can still grow some more (grow.js)
  const can = (l, f) => { const b = BODY[l.body]; return f === "top" ? !!b.tops : f === "hair" && b.grow ? true : !(b.own || "").split(" ").includes(f); };
  const fits = (l, f, i) => { const b = BODY[l.body]; return !i || (f === "hair" && !b.cut && b.own ? (b.grow || "").split(" ").includes(HAIR[i].n) : f === "top" ? ((b.tops || 0) & i) === i : can(l, f)); };
  // their fists (guns.js), no brighter than anybody else's
  const palms = new Map(); function palm(l) { let c = palms.get(l.skin); if (!c) { const q = new THREE.Color(SKIN[l.skin]), k = Math.min(1, 0.46 / Math.max(q.r, q.g, q.b)); palms.set(l.skin, c = [q.r * k, q.g * k, q.b * k]); } return c; }
  // everything about them that isn't drawn here: the body, the clothes, and their hands on the wheel
  function dress(p, l) { p.mk = l; p.who = l.who; p.shirt = CLOTH[l.shirt]; p.pants = CLOTH[l.pants]; p.skin = SKIN[l.skin]; if (p.body) p.body.hair = HAIRS[l.dye]; }


  // ---------------------------------------------------------------- skin and hair in another color
  // it's painted into everybody's picture, so this works out which corners of a body are skin and which are hair, once, the first time somebody needs it. after that the chip
  // slides those from the color they were to the color you want. gk is four numbers a corner: which part it is, how much it's skin, how much it's hair. iRow.z is the skin, all in one number. the last number in gk is a hat or glasses that
  // are part of the body. iRow.w is 2 for a made up person, 3 if the hair and hat they came with are put away. going a lot lighter, part of it's laid on flat, or every speck in a dark picture gets blown up
  const SHADE = `
vAdd = vec3(0.); if (iRow.w > 1.5) { vec3 q = floor(mod(vec3(iRow.z, iRow.z / 256., iRow.z / 65536.), 256.)) / 255.; q *= q; vec4 a = toward(q, uSkin), b = toward(iHair, uLock); float s = gk.y / 255., h = gk.z / 255.;
  vTint = vTint * (1. - s - h) + a.rgb * (1. - a.w) * s + b.rgb * (1. - b.w) * h; vAdd = q * a.w * s + iHair * b.w * h; }`;
  const TOWARD = "uniform vec3 uSkin, uLock; varying vec3 vAdd; vec4 toward(vec3 want, vec3 was) { vec3 t = want / was; float g = (t.r + t.g + t.b) / 3.; return vec4(t, clamp(1. - 1.6 / g, 0., .72)); }\n";
  const tones = p => p.tones || (p.tones = { uSkin: { value: new THREE.Vector3(0.5, 0.3, 0.2) }, uLock: { value: new THREE.Vector3(0.1, 0.1, 0.1) } });
  // people.js runs every body's shader through here
  function shade(sh, p) {
    Object.assign(sh.uniforms, tones(p));
    sh.vertexShader = sh.vertexShader.replace("grp > 2.5) transformed", "(grp > 2.5 || gk.w > .5)) transformed").replace("attribute float grp;", "attribute vec4 gk;\n#define grp gk.x\n" + TOWARD).replace(/vTint = grp[^;]*;/, m => m + SHADE);
    sh.fragmentShader = sh.fragmentShader.replace("varying vec3 vTint;", "varying vec3 vTint, vAdd;").replace("diffuseColor.rgb *= vTint;", "diffuseColor.rgb = diffuseColor.rgb * vTint + vAdd;").replace("diffuseColor.a = 1.; }", "diffuseColor.rgb += vAdd * clamp(1. - 5. * abs(w), 0., 1.); diffuseColor.a = 1.; }");
  }
  // which bits of a meshy head are hair. up is over their eyes, z is ahead of them (meters), s is how bright the picture is there. 1 hair, 2 skin the color check missed, 0 neither
  const LOCK = {
    gym: (x, up, z, s) => up > -0.13 && s < 330 && !(up > 0.006 && up < 0.036 && z > -0.045), polo: (x, up, z, s) => up > -0.09 && s < 480 && (up > 0.04 || z < -0.02 || up < -0.04), tank: (x, up, z, s) => s < 260 ? up > -0.06 || z < -0.13 : up > 0.02 && up < 0.075 && z > -0.06 ? 2 : 0,
    dad: (x, up, z, s) => up < 0.012 - 0.26 * (z + 0.05) && up > -0.13 && s < 330, jeans: (x, up) => up > -0.14,
    skirt: (x, up, z, s) => s < 290 ? up > -0.11 : z > -0.09 && up < -0.02 + 0.39 * (z + 0.073) ? 2 : 0,
  };
  const lin = v => Math.pow(v / 255, 2.2), N = 512;
  // only is a mesh fine.js cut up smaller. just its head gets asked again, so the edge of the hair follows the hair instead of whatever big triangle was there
  function sort(P, only) {
    if (P.sorted && !only) return; if (!only) { P.sorted = 1; tones(P); } const c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(P.m[0].material.map.image, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data, sum = [[], []];
    for (const m of only ? [only] : P.m) {
      const A = m.geometry.attributes, K = A.gk.array, U = A.uv.array, I = A.skI.array, W = A.skW.array, X = m.geometry.index.array, n = K.length / 4, V = A.position.array, B = BODY.find(b => b.n === P.name), lock = LOCK[P.name], skin = new Float32Array(n), hair = new Float32Array(n), all = new Float32Array(n);
      const head = new Uint8Array(n); for (let i = 0; i < n; i++) { let w = 0; for (let k = 0; k < 4; k++) if (I[i * 4 + k] >= 3 && I[i * 4 + k] <= 5) w += W[i * 4 + k]; head[i] = w > 128; }
      if (!P.dye || !B) { for (let i = 0; i < n; i++) if (!K[i * 4] && U[i * 2] < 0.719 * 65535 && U[i * 2 + 1] > 0.5 * 65535) { K[i * 4 + 1] = 255; if (m === P.m[0]) tone(0, U[i * 2] / 65535, U[i * 2 + 1] / 65535); } else if (!K[i * 4] && head[i] && U[i * 2] > 0.79 * 65535 && U[i * 2 + 1] > 0.94 * 65535) K[i * 4 + 3] = 1;
        A.gk.needsUpdate = true; continue; }
      // the meshy ones are one big patchwork, so ask the picture. three spots a triangle, a bit in from each corner
      for (let t = 0; t < X.length; t += 3) for (let e = 0; e < 3; e++) {
        const i = X[t + e], j = X[t + (e + 1) % 3], k = X[t + (e + 2) % 3], u = (U[i * 2] * 0.76 + (U[j * 2] + U[k * 2]) * 0.12) / 65535, v = (U[i * 2 + 1] * 0.76 + (U[j * 2 + 1] + U[k * 2 + 1]) * 0.12) / 65535, o = at(u, v), a = d[o + 3]; if (a > 235 || a < 170) continue;
        const [r, gr, b] = [d[o], d[o + 1], d[o + 2]], s = r + gr + b, flesh = s > 130 && r / s > 0.395 && gr / s < 0.37, x = Math.abs(V[i * 3] / 12000), up = V[i * 3 + 1] / 12000 - B.head[0], z = V[i * 3 + 2] / 12000 - B.head[1], side = V[i * 3] / 12000,
          bangs = P.name === "jeans" && head[i] && up > (x > 0.072 ? 0 : 0.054 - 0.028 * Math.min(1, Math.max(0, (-side - 0.02) / 0.04))),      // hers are the color of skin. they hang lower on one side
          eye = z > -0.03 && x < 0.055 && Math.abs(up) < 0.013, fuzz = head[i] && up < -0.03 && up > -0.135 && x < 0.05 && z > -0.035 && (P.name === "polo" || P.name === "dad") && s < 340 && !(x < 0.024 && Math.abs(up + 0.066) < 0.005), is = fuzz || bangs ? 1 : flesh ? 2 : head[i] && !eye && lock ? +lock(x, up, z, s) : 0;
        all[i]++; if (is === 2) skin[i]++; else if (is) hair[i]++; if (m === P.m[0] && is) tone(2 - is, u, v);
      }
      for (let i = 0; i < n; i++) if (all[i] && (!only || head[i])) { K[i * 4 + 1] = 255 * skin[i] / all[i]; K[i * 4 + 2] = 255 * hair[i] / all[i]; } A.gk.needsUpdate = true;
    }
    function at(u, v) { return ((Math.min(N - 1, v * N | 0)) * N + Math.min(N - 1, u * N | 0)) * 4; }
    function tone(k, u, v) { const o = at(u, v); sum[k].push([lin(d[o]), lin(d[o + 1]), lin(d[o + 2])]); }
    if (only) return;
    // the brighter half of the skin, so a shaved head painted on there doesn't count
    ["uSkin", "uLock"].forEach((n, k) => { let q = sum[k].sort((a, b) => a[1] - b[1]); if (!k) q = q.slice(q.length >> 1); if (q.length) P.tones[n].value.set(...[0, 1, 2].map(e => Math.max(0.008, q.reduce((t, c) => t + c[e], 0) / q.length))); });
  }
  const packed = new Map(), pack = h => { if (!packed.has(h)) { const q = new THREE.Color(h); packed.set(h, [q.r, q.g, q.b].reduce((s, v, i) => s + Math.round(Math.sqrt(v) * 255) * 256 ** i, 0)); } return packed.get(h); };
  // people.js, for everybody it draws. most of them aren't made up and get zeros
  function paint(A, n, p, P) { const l = p.mk, R = A.iRow; if (!l) { R.setZ(n, 0); R.setW(n, 0); return; } sort(P); R.setZ(n, pack(SKIN[l.skin])); R.setW(n, P.dye ? 2 : 3); }

  return { shade, tones, sort, paint, BODY, SKIN, HAIRS, CLOTH, HAIR, EYES, HAT, FACE, FIELDS, LISTS, START, TOP, can, fits, code, palm, read, dress };
})();
