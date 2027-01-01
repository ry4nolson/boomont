// what a made up person looks like. somebody picks a body, a skin, hair, glasses, a hat, a beard and some colors, and that comes out as sixteen letters.
// it costs a phone next to nothing: everything's off the bodies and pictures the town's already got (people.js), just put together a different way.
// make.js is the page where you do it, guests.js puts the ones ryan said yes to in town. the order of these lists is in people's saves and on the server, so only ever add to the end.
"use strict";
const LOOKS = (() => {
  // n is the body in people.json. head is where their eyes are, up and ahead (meters), and how big their head is next to the one the parts were made on. meshy ones get more room for the hair they've got.
  // own is what's modeled right into them, so you can't trade it. grow is what they can have on top of that. cut is the hair they came with. tops is what you can do to the shirt: 1 lose the sleeves, 2 show some stomach, 3 both
  const BODY = [
    { n: "oldtee", sub: "tee", hidden: 1, race: 1, head: [1.682, 0.144, 1], cut: "short", tops: 3, sex: "m", kin: 9, build: 2, say: "t-shirt, shorts" }, { n: "gym", race: 2, head: [1.623, 0.085, [1.06, 1.06, 1.03]], own: "hair", grow: "ponytail long bun mullet pigtails braid topknot buns dreads curls slick part smallafro bigafro hugeafro ringlets", tops: 3, sex: "m", kin: 9, build: 3, say: "t-shirt, gym shorts" }, { n: "dad", race: 1, head: [1.583, 0.05, 1], own: "hair hat", grow: "ponytail long mullet pigtails braid dreads smallafro bigafro hugeafro ringlets", tops: 3, sex: "m", kin: 10, build: 4, say: "t-shirt, jeans, cap" }, { n: "polo", race: 3, head: [1.62, 0.089, [1.24, 1.12, 1.1]], own: "hair", grow: "ponytail long bun mullet pigtails braid topknot buns dreads curls slick part smallafro bigafro hugeafro ringlets", sex: "m", kin: 15, build: 2, say: "work shirt, jeans" }, { n: "oldlong", sub: "long", hidden: 1, race: 4, head: [1.551, 0.13, 0.96], cut: "shaggy", tops: 2, sex: "m", kin: 24, build: 1, say: "long sleeves" }, { n: "oldsuit", sub: "suit", hidden: 1, race: 2, head: [1.784, 0.145, 1], sex: "m", kin: 25, build: 2, say: "a suit" }, { n: "oldstripes", sub: "stripes", hidden: 1, race: 2, head: [1.671, 0.133, 0.96], cut: "short", sex: "m", kin: 15, build: 2, say: "striped shirt" }, { n: "oldoverall", sub: "dad", hidden: 1, race: 1, head: [1.607, 0.134, 0.97], cut: "short", sex: "m", kin: 10, build: 2, say: "overalls" }, { n: "oldplant", sub: "plant", hidden: 1, race: 1, head: [1.682, 0.145, 1], cut: "short", sex: "m", kin: 9, build: 2, say: "hi-vis vest" },
    { n: "tank", race: 2, head: [1.564, 0.12, [1.24, 1.17, 1.13]], own: "hair", tail: 1, grow: "long bun pigtails braid topknot buns dreads curls slick part smallafro bigafro hugeafro ringlets", tops: 3, sex: "f", kin: 17, build: 2, say: "t-shirt, jeans" }, { n: "jeans", race: 1, head: [1.573, 0.067, [1.3, 1.12, 1.12]], own: "hair", grow: "ponytail long bun pigtails braid topknot buns dreads bigafro hugeafro ringlets", tops: 1, sex: "f", kin: 2, build: 4, say: "t-shirt, capris" }, { n: "oldshorts", sub: "shorts", hidden: 1, race: 2, head: [1.588, 0.121, 0.94], cut: "afro", tops: 3, sex: "f", kin: 1, build: 2, say: "short shorts" }, { n: "oldtrack", sub: "track", hidden: 1, race: 1, head: [1.498, 0.129, 0.94], cut: "bob", tops: 3, sex: "f", kin: 18, build: 2, say: "sweatpants" }, { n: "olddress", sub: "dress", hidden: 1, race: 2, head: [1.568, 0.127, 0.93], cut: "bangs", sex: "f", kin: 19, build: 2, say: "plain dress" }, { n: "oldsunday", sub: "dress", hidden: 1, race: 1, head: [1.534, 0.125, 0.95], cut: "long bob", sex: "f", kin: 19, build: 2, say: "sundress" }, { n: "skirt", race: 3, head: [1.409, 0.073, 1], own: "hair hat", grow: "ponytail long pigtails braid smallafro bigafro hugeafro ringlets", sex: "f", kin: 3, build: 2, say: "blouse, visor" },
    // the bikini. it comes down by itself like the crew does (web/crew/bikini.json), only once somebody's wearing one. sub is the body that stands in till it's here (people.js). grown: it doesn't come in tiny
    { n: "bikini", race: 1, head: [1.546, 0.121, 0.94], cut: "long", sex: "f", kin: 1, build: 2, sub: "track", grown: 1, say: "a bikini" },
    // the ten bodies everybody in town's wearing now. they took over from the old ones up there. hidden is those: you can't pick them anymore, but whoever's got one on keeps it, and it comes down by itself (people.js)
    // these got one head, modeled right in. pick hair, a hat or a beard for one and they get the face from faces.js that's the same race (settle)
    { n: "tee", race: 1, head: [1.637, 0.069, 1], own: "hair", tops: 3, sex: "m", kin: 9, build: 2, say: "t-shirt, shorts" }, { n: "long", race: 4, head: [1.593, 0.057, 1], own: "hair", tops: 3, sex: "m", kin: 24, build: 1, say: "long sleeves, jeans" }, { n: "suit", race: 2, head: [1.714, 0.062, 1], own: "hair", sex: "m", kin: 25, build: 2, say: "a suit" }, { n: "stripes", race: 2, head: [1.66, 0.05, 1], own: "hair hat", sex: "m", kin: 15, build: 2, say: "polo, slacks" }, { n: "overall", race: 1, head: [1.639, 0.111, 1], own: "hair hat", sex: "m", kin: 10, build: 4, say: "overalls" },
    { n: "plant", race: 5, head: [1.672, 0.06, 1], own: "hair hat", sex: "m", kin: 9, build: 2, say: "work vest" }, { n: "shorts", race: 2, head: [1.544, 0.083, 0.95], own: "hair", tops: 2, sex: "f", kin: 1, build: 2, say: "t-shirt, shorts" }, { n: "track", race: 1, head: [1.54, 0.099, 0.95], own: "hair", tops: 2, sex: "f", kin: 18, build: 2, say: "long polo, sweatpants" }, { n: "dress", race: 2, head: [1.559, 0.092, 0.95], own: "hair", sex: "f", kin: 19, build: 2, say: "plain dress" }, { n: "sunday", race: 3, head: [1.513, 0.075, 0.95], own: "hair", sex: "f", kin: 19, build: 2, say: "sundress" },
  ];
  const SKIN = ["#f3d3bd", "#e8bd9e", "#d9a27e", "#c98f62", "#b47a4c", "#99623a", "#7d4a2b", "#613620", "#4f2d1d", "#3a2016"];
  const HAIRS = ["#0e0c0c", "#2b1c14", "#4a3020", "#6e4a2c", "#97683a", "#c39a5c", "#e3cb92", "#8a3418", "#c4581e", "#8d8a86", "#dcd8d0", "#b0307c", "#2f58b8", "#2f8a4c", "#6b3aa0"];
  const CLOTH = ["#17181a", "#4a4c50", "#8f9092", "#e4e0d6", "#7a1f1c", "#c22f26", "#d8661c", "#e0a92a", "#3f6b34", "#7ba05b", "#1f6f6c", "#26324a", "#2f58a8", "#7fa6cf", "#5b3a86", "#d06a98", "#5a4030", "#b59a6c"];

  const FIELDS = ["body", "skin", "hair", "dye", "eyes", "hat", "hatc", "face", "shirt", "pants", "top", "build", "tall", "bust", "seat", "race"];
  // the parts themselves are in parts.js
  const HAIR = [{ n: "what they came with" }, { n: "buzzed" }, { n: "short" }, { n: "shaggy" }, { n: "afro" }, { n: "bob" }, { n: "bangs" }, { n: "long bob" }, { n: "ponytail" }, { n: "long" }, { n: "bun" }, { n: "mullet" }, { n: "pigtails" }, { n: "braid" }, { n: "topknot", say: "top knot" }, { n: "buns", say: "two buns" }, { n: "dreads" }, { n: "curls", say: "big curls" }, { n: "slick", say: "slicked back" }, { n: "part", say: "side part" }, { n: "mohawk" }, { n: "combover", say: "comb over" }, { n: "smallafro", say: "small afro" }, { n: "bigafro", say: "big afro" }, { n: "hugeafro", say: "huge afro" }, { n: "ringlets", say: "long curls" }];
  const EYES = [{ n: "none" }, { n: "square" }, { n: "round" }, { n: "shades" }], HAT = [{ n: "none" }, { n: "ball cap" }, { n: "hard hat" }, { n: "cowboy hat" }, { n: "beanie" }], FACE = [{ n: "none" }, { n: "beard" }, { n: "goatee" }, { n: "mustache" }, { n: "big beard" }];
  // 1 in the number is no sleeves, 2 is no bottom half (crop.js)
  const TOP = [{ n: "regular" }, { n: "tank top" }, { n: "crop top" }, { n: "cropped tank top" }];
  // the first one of each is however the body came. everything they've got on works with every build, because it's their bones that get wider (form in people.js)
  const BUILD = [{ n: "" }, { n: "skinny" }, { n: "average" }, { n: "strong" }, { n: "big" }, { n: "stick thin" }, { n: "jacked" }, { n: "huge" }], TALL = [{ n: "" }, { n: "short" }, { n: "average" }, { n: "tall" }, { n: "tiny" }, { n: "giant" }], SIZE = [{ n: "medium" }, { n: "small" }, { n: "large" }];
  // whose face (faces.js). the first one is whatever face their clothes came with, and race in BODY says which kind that is. skin, dye and hair are what they start out with when you pick it
  const RACE = [{ n: "" }, { n: "white", skin: 1, dye: 2, m: "short", f: "long bob" }, { n: "black", skin: 6, dye: 0, m: "buzzed", f: "afro" }, { n: "hispanic", skin: 3, dye: 1, m: "short", f: "ponytail" }, { n: "asian", skin: 2, dye: 0, m: "part", f: "bangs" }, { n: "south asian", skin: 4, dye: 0, m: "short", f: "braid" }, { n: "middle eastern", skin: 3, dye: 0, m: "short", f: "long bob" }];
  // how big around, side to side and front to back. up is how far out their arms hang, so they don't go through the rest of them
  const GIRTH = [null, { hip: [0.92, 0.92], belly: [0.88, 0.86], chest: [0.93, 0.92], neck: 0.95, arm: 0.86, fore: 0.9, leg: 0.88, calf: 0.92 }, { hip: [1, 1], belly: [1, 1], chest: [1, 1], neck: 1, arm: 1, fore: 1, leg: 1, calf: 1 }, { hip: [1.03, 1.03], belly: [1.02, 1], chest: [1.15, 1.13], neck: 1.13, arm: 1.27, fore: 1.16, leg: 1.12, calf: 1.1, up: 0.05 }, { hip: [1.17, 1.18], belly: [1.27, 1.42], chest: [1.17, 1.22], neck: 1.13, arm: 1.22, fore: 1.12, leg: 1.2, calf: 1.12, up: 0.09 },
    { hip: [0.8, 0.8], belly: [0.72, 0.7], chest: [0.82, 0.8], neck: 0.85, arm: 0.66, fore: 0.74, leg: 0.68, calf: 0.76, head: 0.96 }, { hip: [1.06, 1.06], belly: [1.06, 1.04], chest: [1.42, 1.36], neck: 1.4, arm: 1.75, fore: 1.45, leg: 1.36, calf: 1.28, up: 0.2 }, { hip: [1.74, 1.72], belly: [1.95, 2.15], chest: [1.52, 1.62], neck: 1.42, arm: 1.75, fore: 1.45, leg: 1.76, calf: 1.45, head: 1.08, up: 0.36 }];
  const TINY = 4;
  // eyes this far up, in meters
  const EYE = { m: [0, 1.53, 1.65, 1.79, 1.3, 2.02], f: [0, 1.42, 1.54, 1.67, 1.22, 1.9] }, girths = new Map(), near = (a, v) => a.reduce((b, x, i) => i && Math.abs(x - v) < Math.abs(a[b] - v) ? i : b, 1);
  function girth(l) { const w = BODY[l.body].build; if (!l.build || l.build === w) return null; const k = w * 9 + l.build; let g = girths.get(k); if (!g) { const A = GIRTH[l.build], B = GIRTH[w]; g = { head: (A.head || 1) / (B.head || 1), up: (A.up || 0) - (B.up || 0) }; for (const n in A) if (n !== "head" && n !== "up") g[n] = Array.isArray(A[n]) ? A[n].map((v, i) => v / B[n][i]) : A[n] / B[n]; girths.set(k, g); } return g; }
  const height = l => { const b = BODY[l.body]; return l.tall ? EYE[b.sex][l.tall] / b.head[0] : 1; }, bust = l => BODY[l.body].sex === "f" ? [0, -0.022, 0.034][l.bust] : 0, seat = l => [0, -0.022, 0.042][l.seat];
  // same person, said out loud. so they keep their size when they change clothes
  const sized = l => ({ ...l, build: l.build || BODY[l.body].build, tall: l.tall || near(EYE[BODY[l.body].sex], BODY[l.body].head[0]), race: l.race || BODY[l.body].race });
  // their body with that other head on it. the hair, hat and beard that were part of the old head are gone, so it can wear anything. head is where the eyes are, how big to make hats and glasses, and how big to make the face
  const FACE_ = { gym: 0.97, dad: 1.02, polo: 0.97, skirt: 0.97 }, swaps = new Map(), facing = l => l.race ? RACE[l.race].n.replace(" ", "").replace("middleeastern", "mideast") + "-" + BODY[l.body].sex : "";
  function wearing(l) { const b = BODY[l.body]; if (!l.race) return b; const k = b.n + ":" + facing(l); let q = swaps.get(k); if (!q) { const f = FACE_[b.n] || 1, s = f * (b.sex === "m" ? 1 : 0.94); swaps.set(k, q = { ...b, n: k, who: b.n, look: l, head: [b.head[0], b.head[1], s, f], own: "", grow: "", tail: 0, cut: RACE[l.race][b.sex], cut_: (b.sex === "m" ? -0.132 : -0.112) * f }); } return q; }
  const named = n => swaps.get(n) || BODY.find(b => b.n === n);
  // the ponytail that's modeled in goes away for another haircut
  const shorn = l => !!(BODY[l.body].tail && !l.race && l.hair && fits(l, "hair", l.hair));
  const LISTS = { body: BODY, skin: SKIN, hair: HAIR, dye: HAIRS, eyes: EYES, hat: HAT, hatc: CLOTH, face: FACE, shirt: CLOTH, pants: CLOTH, top: TOP, build: BUILD, tall: TALL, bust: SIZE, seat: SIZE, race: RACE };

  // ---------------------------------------------------------------- sixteen letters and back. it comes from strangers, so anything odd is nobody. the first ones had ten, then eleven, then fifteen, and those still work
  const code = l => FIELDS.map(f => l[f].toString(36)).join(""), seen = new Map();
  function read(s) {
    if (typeof s !== "string" || !/^[0-9a-z]{10,16}$/.test(s)) return null; let l = seen.get(s); if (l !== undefined) return l; l = {};
    for (const [i, f] of FIELDS.entries()) { l[f] = parseInt(s[i] || "0", 36); if (l[f] >= LISTS[f].length) { l = null; break; } } if (seen.size > 500) seen.clear(); if (l) { if (BODY[l.body].grown && l.tall === TINY) l.tall = 1; l.who = BODY[l.body].n; l.code = s; Object.freeze(l); } seen.set(s, l); return l;
  }
  const START = code({ body: 17, skin: 2, hair: 0, dye: 2, eyes: 0, hat: 0, hatc: 0, face: 0, shirt: 11, pants: 11, top: 0, build: 0, tall: 0, bust: 0, seat: 0, race: 0 });
  // can this body even wear one of those. a body with its own hair can still grow some more (grow.js)
  const can = (l, f) => { const b = wearing(l); return f === "bust" ? b.sex === "f" : f === "top" ? !!b.tops : f === "hair" && b.grow ? true : !(b.own || "").split(" ").includes(f); };
  const fits = (l, f, i) => { const b = wearing(l); if (f === "tall") return !(b.grown && i === TINY); return !i || (f === "hair" && !b.cut && b.own ? (b.grow || "").split(" ").includes(HAIR[i].n) : f === "top" ? ((b.tops || 0) & i) === i : can(l, f)); };
  // the newest bodies can't change anything about the head they came with but the color. so that head's for whoever leaves it alone, and anybody else gets the baked one that's the same race. a whole lot lighter skin counts, it wrecks a painted face
  const free = l => NAPE[BODY[l.body].n] && !l.race ? { ...l, race: BODY[l.body].race } : l;
  function settle(l) { const b = BODY[l.body]; if (l.race && l.race !== b.race) return l; return { ...l, race: NAPE[b.n] && (l.hair || l.hat || l.face || l.skin < RACE[b.race].skin - 2) ? b.race : 0 }; }
  // their fists (guns.js), no brighter than anybody else's
  const palms = new Map(); function palm(l) { let c = palms.get(l.skin); if (!c) { const q = new THREE.Color(SKIN[l.skin]), k = Math.min(1, 0.46 / Math.max(q.r, q.g, q.b)); palms.set(l.skin, c = [q.r * k, q.g * k, q.b * k]); } return c; }
  // everything about them that isn't drawn here: the body, the clothes, and their hands on the wheel
  // somebody whose clothes are still coming down wears something else till then, same everything besides that. real is what they picked
  const subs = new Map(); function standin(l) { let q = subs.get(l); if (!q) { const body = BODY.findIndex(b => b.n === BODY[l.body].sub); q = { ...sized(l), body, who: BODY[body].n, code: l.code, real: l }; for (const f of ["hair", "top"]) if (!fits(q, f, q[f])) q[f] = 0; if (q.race === BODY[body].race) q.race = 0; if (subs.size > 100) subs.clear(); subs.set(l, q); } return q; }
  function dress(p, l) { p.mk = l; p.who = l.who; p.tall = height(l); p.wide = 1; p.shirt = CLOTH[l.shirt]; p.pants = CLOTH[l.pants]; p.skin = SKIN[l.skin]; if (p.body) p.body.hair = HAIRS[l.dye]; }


  // ---------------------------------------------------------------- skin and hair in another color
  // it's painted into everybody's picture, so this works out which corners of a body are skin and which are hair, once, the first time somebody needs it. after that the chip
  // slides those from the color they were to the color you want. gk is four numbers a corner: which part it is, how much it's skin, how much it's hair. iRow.z is the skin, all in one number. the last number in gk is 1 for a hat or glasses that
  // are part of the body, and over 1 it's how bright that corner is, 128 is regular (crop.js). iRow.w is 2 for a made up person, 3 if the hair and hat they came with are put away. going a lot lighter, part of it's laid on flat, or every speck in a dark picture gets blown up
  const SHADE = `
vCut = -1.; if (iRow.w > 3.5) { vec4 hd = vec4(equal(floor(skI + .5), vec4(5.))); vCut = position.y / 12000. - uCut.x + .4 * (position.z / 12000. - uCut.y + .1) - uCut.z; float on = dot(hd, skW); if (grp > 2.5 || gk.z > 128. && vCut > -.05 || gk.w > 1.5 && gk.w < 2.5) vCut = 1.; else if (gk.y + gk.z < 100. && on < .5) vCut = -1.; }
vAdd = vec3(0.); if (iRow.w > 1.5) { vec3 q = floor(mod(vec3(iRow.z, iRow.z / 256., iRow.z / 65536.), 256.)) / 255.; q *= q; vec4 a = toward(q, uSkin), b = toward(iHair, uLock); float s = gk.y / 255., h = gk.z / 255.; if (vCut > -.07 && s > .25) { s = 1.; h = 0.; }
  vTint = vTint * (1. - s - h) + a.rgb * (1. - a.w) * s + b.rgb * (1. - b.w) * h; vAdd = q * a.w * s + iHair * b.w * h; }
if (gk.w > 2.5) { vec3 t = vec3(gk.w / 128.); if (gk.y > 128.) t = pow(t, vec3(.8, 1., 1.1)); vTint *= t; vAdd *= t; }`;
  const TOWARD = "uniform vec3 uSkin, uLock, uCut; varying vec3 vAdd; varying float vCut; vec4 toward(vec3 want, vec3 was) { vec3 t = want / was; float g = (t.r + t.g + t.b) / 3.; return vec4(t, clamp(1. - 1.6 / g, 0., .72)); }\n";
  const tones = p => p.tones || (p.tones = { uSkin: { value: new THREE.Vector3(0.5, 0.3, 0.2) }, uLock: { value: new THREE.Vector3(0.1, 0.1, 0.1) }, uCut: { value: new THREE.Vector3() } });
  // people.js runs every body's shader through here
  function shade(sh, p) {
    Object.assign(sh.uniforms, tones(p));
    sh.vertexShader = sh.vertexShader.replace("grp > 2.5) transformed", "(grp > 2.5 || gk.w > .5 && gk.w < 1.5)) transformed").replace("attribute float grp;", "attribute vec4 gk;\n#define grp gk.x\n" + TOWARD).replace(/vTint = grp[^;]*;/, m => m + SHADE);
    sh.fragmentShader = sh.fragmentShader.replace("varying vec3 vTint;", "varying vec3 vTint, vAdd; varying float vCut; uniform vec3 uSkin;").replace("diffuseColor.rgb *= vTint;", "\n#ifdef USE_ALPHATEST\nif (vCut > 0.) discard;\n#endif\ndiffuseColor.rgb = mix(diffuseColor.rgb, uSkin * .82, smoothstep(-.05, -.02, vCut)) ; diffuseColor.rgb = diffuseColor.rgb * vTint + vAdd;").replace("diffuseColor.a = 1.; }", "\n#ifdef USE_ALPHATEST\nif (vCut > 0.) discard;\n#endif\ndiffuseColor.rgb = mix(diffuseColor.rgb, uSkin * .82 * vTint, smoothstep(-.05, -.02, vCut)); diffuseColor.rgb += vAdd * clamp(1. - 5. * abs(w), 0., 1.); diffuseColor.a = 1.; }");
  }
  // which bits of a meshy head are hair. up is over their eyes, z is ahead of them (meters), s is how bright the picture is there. 1 hair, 2 skin the color check missed, 0 neither
  const LOCK = {
    gym: (x, up, z, s) => up > -0.13 && s < 330 && !(up > 0.006 && up < 0.036 && z > -0.045), polo: (x, up, z, s) => up > -0.09 && s < 480 && (up > 0.04 || z < -0.02 || up < -0.04), tank: (x, up, z, s) => s < 260 ? up > -0.06 || z < -0.13 : up > 0.02 && up < 0.075 && z > -0.06 ? 2 : 0,
    dad: (x, up, z, s) => up < 0.012 - 0.26 * (z + 0.05) && up > -0.13 && s < 330, jeans: (x, up) => up > -0.14,
    skirt: (x, up, z, s) => s < 290 ? up > -0.11 : z > -0.09 && up < -0.02 + 0.39 * (z + 0.073) ? 2 : 0,
    // the ten newest ones. 3 is a hat
    tee: (x, up, z, s) => s < 330 && up > -0.1 && (up > 0.045 || z < (up < -0.02 ? -0.075 : -0.035)) || up > 0.075 || z < -0.1 && up > -0.08, long: (x, up, z, s) => s < 230 && up > -0.12 && (up > 0.035 || z < -0.02),
    suit: (x, up, z, s) => s < 330 && up > 0.045 || s < 250 && up < -0.03 && up > -0.125 && z > -0.07 && x < 0.07 || s < 300 && z < -0.06 && up > 0.01, stripes: (x, up, z, s) => up > 0.03 + 0.4 * Math.min(0, z + 0.02) ? 3 : s > 340 && up < -0.03 && up > -0.125 && z > -0.08,
    overall: (x, up, z, s) => up > (z > -0.1 ? 0.05 + 0.33 * z : 0.03 + 0.36 * z) ? 3 : s > 470 && up > -0.2 && (up < -0.02 && z > -0.07 || z < -0.05 && up > -0.06), plant: (x, up, z, s) => up > 0.022 - 0.02 * z ? 3 : s < 270 && (up < 0 && up > -0.135 || z < -0.06 && up > -0.14),
    shorts: (x, up, z, s) => s < 150 && up > -0.16 && !(up < 0.05 && z > -0.035 && x < 0.06), track: (x, up, z, s) => s < 300 && up > -0.32 && (up > 0.05 || z < -0.05 || s < 250 && up > 0 && z < -0.03), dress: (x, up, z, s) => s < 160 && up > -0.6 && !(up < -0.05 && x < 0.07) && !(up < 0.05 && z > -0.02 && x < 0.05), sunday: (x, up, z, s) => s < 330 && up > -0.25 && (up > 0.045 || z < (up > 0 ? -0.03 : -0.05)),
  };
  // where the middle of their neck is, ahead of their eyes, 15 cm down. the joint these came with is too far up front to go by
  const NAPE = { tee: -0.097, long: -0.09, suit: -0.095, stripes: -0.088, overall: -0.12, plant: -0.1, shorts: -0.095, track: -0.095, dress: -0.095, sunday: -0.096 };
  const lin = v => Math.pow(v / 255, 2.2), N = 512;
  // only is a mesh fine.js cut up smaller. just its head gets asked again, so the edge of the hair follows the hair instead of whatever big triangle was there
  function sort(P, only) {
    if (P.sorted && !only) return; if (!only) { P.sorted = 1; tones(P); const b = BODY.find(b => b.n === P.name); if (b) P.tones.uCut.value.set(b.head[0], b.head[1], (b.sex === "m" ? -0.132 : -0.112) * (FACE_[b.n] || 1)); } const c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(P.m[0].material.map.image, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data, sum = [[], []];
    for (const m of only ? [only] : P.m) {
      const A = m.geometry.attributes, K = A.gk.array, U = A.uv.array, I = A.skI.array, W = A.skW.array, X = m.geometry.index.array, n = K.length / 4, V = A.position.array, B = BODY.find(b => b.n === P.name), lock = LOCK[P.name], pale = P.name === "skirt", skin = new Float32Array(n), hair = new Float32Array(n), all = new Float32Array(n);
      const head = new Uint8Array(n); for (let i = 0; i < n; i++) { let w = 0; for (let k = 0; k < 4; k++) if (I[i * 4 + k] >= 3 && I[i * 4 + k] <= 5) w += W[i * 4 + k]; head[i] = w > 128; }
      if (!P.dye || !B) { for (let i = 0; i < n; i++) if (!K[i * 4] && (U[i * 2] < 0.719 * 65535 && U[i * 2 + 1] > 0.5 * 65535 || P.name === "bikini" && U[i * 2 + 1] < 0.5 * 65535)) { K[i * 4 + 1] = 255; if (m === P.m[0]) tone(0, U[i * 2] / 65535, U[i * 2 + 1] / 65535); } else if (!K[i * 4] && head[i] && U[i * 2] > 0.79 * 65535 && U[i * 2 + 1] > 0.94 * 65535) K[i * 4 + 3] = 1;
        A.gk.needsUpdate = true; continue; }
      // the grandma's hands are so pale the color check misses half of them. nothing else on her that isn't dyed is up that high
      // the meshy ones are one big patchwork, so ask the picture. three spots a triangle, a bit in from each corner
      for (let t = 0; t < X.length; t += 3) for (let e = 0; e < 3; e++) {
        const i = X[t + e], j = X[t + (e + 1) % 3], k = X[t + (e + 2) % 3], u = (U[i * 2] * 0.76 + (U[j * 2] + U[k * 2]) * 0.12) / 65535, v = (U[i * 2 + 1] * 0.76 + (U[j * 2 + 1] + U[k * 2 + 1]) * 0.12) / 65535, o = at(u, v), a = d[o + 3]; if (a > 235 || a < 170) continue;
        const main = I[i * 4], worn = NAPE[B.n] && (V[i * 3 + 1] < (B.sex === "f" ? 660 : 1500) || P.name === "plant" && !head[i] && main !== 9 && main !== 10 && main !== 14 && main !== 15 || P.name === "suit" && V[i * 3 + 1] / 12000 < B.head[0] - (d[o] + d[o + 1] + d[o + 2] < 240 || V[i * 3 + 2] / 12000 < B.head[1] - 0.12 ? 0.125 : 0.165) && !(main > 6 && main < 16 && main !== 11));      // brown boots and an orange vest are the color of somebody, going by the picture
        const [r, gr, b] = [d[o], d[o + 1], d[o + 2]], s = r + gr + b, flesh = s > 130 && r / s > 0.395 && gr / s < 0.37 && !worn || P.name === "track" && head[i] && s > 330 && r - gr > 14 || pale && !head[i] && V[i * 3 + 1] > 6000, x = Math.abs(V[i * 3] / 12000), up = V[i * 3 + 1] / 12000 - B.head[0], z = V[i * 3 + 2] / 12000 - B.head[1], side = V[i * 3] / 12000,
          bangs = P.name === "jeans" && head[i] && up > (x > 0.072 ? 0 : 0.054 - 0.028 * Math.min(1, Math.max(0, (-side - 0.02) / 0.04))),      // hers are the color of skin. they hang lower on one side
          eye = z > -0.03 && x < 0.055 && Math.abs(up) < 0.013, fuzz = head[i] && up < -0.03 && up > -0.135 && x < 0.05 && z > -0.035 && (P.name === "polo" || P.name === "dad") && s < 340 && !(x < 0.024 && Math.abs(up + 0.066) < 0.005), new_ = NAPE[B.n] && head[i] && !eye ? +lock(x, up, z, s) : 0, is = new_ || (fuzz || bangs ? 1 : flesh ? 2 : head[i] && !eye && lock ? +lock(x, up, z, s) : 0);
        if (new_) K[i * 4 + 3] = 2; if (is === 3) continue; all[i]++; if (is === 2) skin[i]++; else if (is) hair[i]++; if (m === P.m[0] && is) tone(2 - is, u, v);
      }
      if (P.name === "dress") locs();
      for (let i = 0; i < n; i++) if (all[i] && (!only || head[i])) { K[i * 4 + 1] = 255 * skin[i] / all[i]; K[i * 4 + 2] = 255 * hair[i] / all[i]; } A.gk.needsUpdate = true;
      // each of her locs is its own piece that starts up on her head. the ends are so close to the dress that the picture's no help
      function locs() {
        const up = new Map(), id = new Int32Array(n), top = []; for (let i = 0; i < n; i++) { const k = V[i * 3] + "," + V[i * 3 + 1] + "," + V[i * 3 + 2]; if (!up.has(k)) up.set(k, i); id[i] = up.get(k); } const of = i => { while (id[i] !== i) i = id[i] = id[id[i]]; return i; }, big = new Map();
        for (let t = 0; t < X.length; t += 3) { id[of(X[t + 1])] = of(X[t]); id[of(X[t + 2])] = of(X[t]); } for (let i = 0; i < n; i++) { const r = of(i); top[r] = Math.max(top[r] || 0, V[i * 3 + 1] / 12000 - B.head[0] + 9); big.set(r, (big.get(r) || 0) + 1); } const face = [...big].reduce((a, b) => b[1] > a[1] ? b : a)[0];
        for (let i = 0; i < n; i++) { const r = of(i); if (r !== face && top[r] > 9) { K[i * 4] = 0; K[i * 4 + 3] = 2; all[i] = hair[i] = 1; skin[i] = 0; } }
      }
    }
    function at(u, v) { return ((Math.min(N - 1, v * N | 0)) * N + Math.min(N - 1, u * N | 0)) * 4; }
    function tone(k, u, v) { const o = at(u, v); sum[k].push([lin(d[o]), lin(d[o + 1]), lin(d[o + 2])]); }
    if (only) return;
    // the brighter half of the skin, so a shaved head painted on there doesn't count
    ["uSkin", "uLock"].forEach((n, k) => { let q = sum[k].sort((a, b) => a[1] - b[1]); if (!k) q = q.slice(q.length >> 1); if (q.length) P.tones[n].value.set(...[0, 1, 2].map(e => Math.max(0.008, q.reduce((t, c) => t + c[e], 0) / q.length))); });
  }
  const packed = new Map(), pack = h => { if (!packed.has(h)) { const q = new THREE.Color(h); packed.set(h, [q.r, q.g, q.b].reduce((s, v, i) => s + Math.round(Math.sqrt(v) * 255) * 256 ** i, 0)); } return packed.get(h); };
  // people.js, for everybody it draws. most of them aren't made up and get zeros
  function paint(A, n, p, P) { const l = p.mk, R = A.iRow; if (!l) { R.setZ(n, 0); R.setW(n, 0); return; } sort(P); R.setZ(n, pack(SKIN[l.skin])); const other = !P.face && l.race && FACES.get(l); if (other) FOLK.holes(P); R.setW(n, other ? 4 : P.face || P.dye ? 2 : 3); }

  return { NAPE, RACE, free, settle, standin, wearing, facing, named, shade, tones, sort, paint, BODY, SKIN, HAIRS, CLOTH, HAIR, EYES, HAT, FACE, FIELDS, LISTS, START, TOP, girth, height, bust, seat, shorn, sized, can, fits, code, palm, read, dress };
})();
