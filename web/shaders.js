// shader pieces. every material in the world goes through patch(), which adds the things three.js doesn't do:
// a light map for hundreds of street lights and headlights, lit windows, wet roads, cloud shadows, distance haze,
// and fading out whatever is between the camera and you.
"use strict";
const U = {
  uHeat: { value: 0 }, uThin: { value: 0.1 }, uStreet: { value: 0 }, uUp: { value: new THREE.Vector3() }, uAmb: { value: new THREE.Color() }, uLit: { value: 1 }, uT: { value: 0 }, uNight: { value: 0 }, uWet: { value: 0 }, uRain: { value: 0 }, uCloud: { value: 0 }, uWind: { value: 1 },
  uLM: { value: null }, uLMc: { value: new THREE.Vector3(0, 0, 100) }, uNoise: { value: null }, uUrban: { value: null }, uUrbanB: { value: new THREE.Vector4() }, uAsph: { value: null }, uWear: { value: null }, uTar: { value: null },
  uRoam: { value: new THREE.Vector2() }, uWild: { value: 0 },      // roam.js. how far you've been slid over so far, and how deep in the woods you are. 0 in town
  uFog: { value: new THREE.Color() }, uFogD: { value: 900 }, uFocus: { value: new THREE.Vector3() }, uCam: { value: new THREE.Vector3() }, uFadeR: { value: 5 }, uNear: { value: 0 }, uHole: { value: new THREE.Vector3() }, uKeen: { value: 70 },
  uPh: { value: null }, uFar: { value: null }, uPhS: { value: 1536 }, uPhOn: { value: 0 }, uFarB: { value: new THREE.Vector4(0, 0, 1, 1) }, uHt: { value: null }, uHtB: { value: new THREE.Vector4(0, 0, 100, 0) }, uSunL: { value: new THREE.Color() }, uSunD: { value: new THREE.Vector3(0, 1, 0) }, uTopC: { value: new THREE.Color() }, uPhR: { value: new THREE.Vector4() },
  uLD: { value: null }, uEnvH: { value: new THREE.Vector3(1, 1, 1) }, uEnvT: { value: new THREE.Vector3(1, 1, 1) }, uMir: { value: null }, uMirM: { value: new THREE.Matrix4() }, uMirK: { value: new THREE.Vector4() }, uNighK: { value: 0 }, uNighA: { value: new THREE.Vector3() }, uNighB: { value: new THREE.Vector3(9, 9, 9) }, uNighN: { value: new THREE.Matrix3() },
};
// bump pictures only carry red and green (bumps in world.js). the blue is whatever's left over, the arrow's always 1 long
THREE.ShaderChunk.normal_fragment_maps = THREE.ShaderChunk.normal_fragment_maps.replace("vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;", "vec3 mapN = vec3(texture2D(normalMap, vNormalMapUv).xy * 2. - 1., 0.); mapN.z = sqrt(max(0., 1. - dot(mapN.xy, mapN.xy)));");
// shadows. three.js reads the shadow map 16 times for every pixel to blur the edge. the chip can compare and blend four at once by itself,
// so four reads in the right spots come out the same. render3d.js makes the map that works with this (shadowRoom)
// the picture's as tall as the big square, and the sharp one (SHADE, below) hangs off its right side, so the big one's as wide as the picture is tall.
// `at` is in dots, z is how deep, px is one dot
{ const C = THREE.ShaderChunk, a = C.shadowmap_pars_fragment, i = a.indexOf("#elif defined( SHADOWMAP_TYPE_PCF_SOFT )"), j = a.indexOf("#elif defined( SHADOWMAP_TYPE_VSM )", i), k = a.indexOf("float getShadow(");
  if (i < 0 || j < 0 || k < 0) console.warn("three.js moved the shadow code around");
  C.shadowmap_pars_fragment = (a.slice(0, k) + `float soft4(highp sampler2DShadow m, vec2 at, float z, vec2 px) {
		vec2 f = fract(at + .5), b = at - f, w0 = 2. - f, w1 = 1. + f, u0 = (b + 1. / w0 - 1.) * px, u1 = (b + f / w1 + 1.) * px;
		return (w0.x * w0.y * textureLod(m, vec3(u0, z), 0.) + w1.x * w0.y * textureLod(m, vec3(u1.x, u0.y, z), 0.) + w0.x * w1.y * textureLod(m, vec3(u0.x, u1.y, z), 0.) + w1.x * w1.y * textureLod(m, vec3(u1, z), 0.)) / 9.;
	}
	` + a.slice(k, i) + `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			shadow = soft4(shadowMap, min(shadowCoord.xy * shadowMapSize.y, shadowMapSize.y - 2.), shadowCoord.z, 1. / shadowMapSize);
		` + a.slice(j)).replace("uniform sampler2D directionalShadowMap", "uniform highp sampler2DShadow directionalShadowMap").replace("float getShadow( sampler2D shadowMap", "float getShadow( highp sampler2DShadow shadowMap").replace("shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );", "shadow = textureLod(shadowMap, vec3(shadowCoord.x * shadowMapSize.y / shadowMapSize.x, shadowCoord.yz), 0.);")
    .replace("shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );", ""); }
// the newest snapdragon chips (FIT.odd, fit.js) get the compare by itself wrong in a shader as long as ours, and whole squares of street come out as garbage.
// so those get the plain picture, read nine times and compared by hand. same soft edge
if (FIT.odd) { const C = THREE.ShaderChunk, a = C.shadowmap_pars_fragment.replace(/float soft4[^]*?\n\t}\n/, ""), i = a.indexOf("\t\t\tshadow = soft4("), j = a.indexOf("#elif defined( SHADOWMAP_TYPE_VSM )", i); if (i < 0 || j < 0) console.warn("three.js moved the shadow code around");
  C.shadowmap_pars_fragment = (a.slice(0, i) + `
			vec2 p = shadowCoord.xy * shadowMapSize, f = fract(p); p = floor(p); vec2 wa = .5 * (1. - f) * (1. - f), wc = .5 * f * f, wb = 1. - wa - wc; shadow = 0.;
			for (int y = 0; y < 3; y++) for (int x = 0; x < 3; x++) shadow += (x == 0 ? wa.x : x == 1 ? wb.x : wc.x) * (y == 0 ? wa.y : y == 1 ? wb.y : wc.y) * step(shadowCoord.z, textureLod(shadowMap, (p + vec2(x, y) - .5) / shadowMapSize, 0.).r);
		` + a.slice(j)).replaceAll("sampler2DShadow", "sampler2D").replace("shadow = textureLod(shadowMap, vec3(shadowCoord.x * shadowMapSize.y / shadowMapSize.x, shadowCoord.yz), 0.);", "shadow = step(shadowCoord.z, textureLod(shadowMap, shadowCoord.xy, 0.).r);"); }
// one pixel that isn't a number turns into a black square with a white glow around it by the time the glow's done smearing it. so nothing gets out of here without being one.
// a bad one turns into the plain color of whatever it's on. 60 is already way past white
// one that's ours and not the chip's: pow() of something under zero. most chips give you the square anyway, an ipad gives you garbage. use sq()
const BAD = c => `(isnan(${c}.r + ${c}.g + ${c}.b) || isinf(${c}.r + ${c}.g + ${c}.b) || !(${c}.r + ${c}.g + ${c}.b > -1. && ${c}.r + ${c}.g + ${c}.b < 6e4))`;
// not on apple's chips. they don't have that bug, and asking "is this a number" once made the whole shader slow: 9 of the 12 ms ryan's ipad spent painting the ground. if one ever does get out, the last two
// passes at the bottom of this file still catch it, so it can't smear. unsure() is whether the check's in
const unsure = () => !(CUT.bad ?? FIT.apple);
THREE.ShaderChunk.opaque_fragment += `\n${FIT.apple ? "#ifdef KEEP_BAD" : "#ifndef CUT_BAD"}\nif (${BAD("gl_FragColor")}) gl_FragColor.rgb = ${BAD("diffuseColor")} ? vec3(.1) : clamp(diffuseColor.rgb, 0., 1.) * .5; gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(60.));\n#endif\n`;
// the ground and the blades standing on it (grass.js) both get their color from here. if they don't agree you can see right where the blades stop
const LAWN = `
#define WOODS vec3(.115, .135, .062)
vec3 calm(vec3 c) { float l = dot(c, vec3(.3, .55, .15));
  float bl = c.b / (c.r + c.g + .002); c = mix(c, vec3(l) * vec3(1.03, 1.03, .92), smoothstep(.49, .54, bl) * (1. - smoothstep(.75, .95, bl) * smoothstep(.12, .2, l)));   // shade in the photo is blue, ours isn't. pools get to stay blue
  c = mix(vec3(l), c, .84); c *= 1. + 1.5 * smoothstep(.17, .02, l);      // somebody else's shadows. ours fall somewhere else
  c = mix(vec3(.05, .062, .032), c, smoothstep(.0, .05, l));                       // the darkest shade has nothing in it, so call it grass
  return c * (.60 / (l + .55));                                                      // calm the bright stuff down a little. pavement down here is nearly white and it should stay that way
}
// what color the grass is at a spot. p is the photo, bank is 1 where it's a slope we built. nA to nE are the noise at 310, 47, 5.3 and 1.7 meters
vec3 lawn(vec2 w, vec3 p, float bank, vec4 nA, vec4 nB, vec4 nC, vec4 nE) {
  float l = dot(p, vec3(.3, .55, .15)), wide = nB.b * .6 + nB.r * .4, dry = smoothstep(.52, .72, nB.g * .55 + nC.r * .3 + nA.g * .15), an = floor(fract(sin(dot(floor(w / 70.), vec2(12.99, 78.23))) * 437.58) * 6.) * .5236;
  l = min(l, .11 + (l - .11) * .35); vec3 t = p; t.b = min(t.b, t.g * .5); t.r = clamp(t.r, t.g * .78, t.g * 1.05); t = mix(t * l / max(dot(t, vec3(.3, .55, .15)), .001), l * vec3(.98, 1.12, .4), .6 + .3 * bank);
  t *= mix(vec3(.74, .82, .72), vec3(1.16, 1.1, 1.), smoothstep(.34, .66, wide)) * mix(.86, 1.1, smoothstep(.3, .7, nC.g)); t = mix(t, l * vec3(1.3, 1.1, .56), dry * .55);      // yellow where nobody waters
  t = mix(t, t * vec3(.6, .74, .55), smoothstep(.58, .72, nE.b * .45 + nC.b * .55) * .6);      // dark clumps where the weeds won
  t *= 1. + .07 * smoothstep(-.35, .35, sin(dot(w, vec2(cos(an), sin(an))) * 2.3)) * smoothstep(.42, .55, nA.b + nA.r * .3);      // somebody mowed
  return t * (.88 + .24 * nB.r); }
`;
const GLSL_COMMON = `
uniform vec3 uEnvH, uEnvT, uAmb; uniform float uKeen, uStreet, uHeat, uLit, uT, uNight, uWet, uRain, uCloud, uFogD, uFadeR, uNear;
uniform sampler2D uLM, uNoise, uUrban, uAsph, uWear, uTar;
uniform vec3 uLMc, uFog, uFocus, uCam, uHole; uniform vec4 uUrbanB;
varying vec3 vWP; uniform vec2 uRoam; uniform float uWild;
uniform sampler2D uPh, uFar; uniform float uPhS, uPhOn; uniform vec4 uFarB, uPhR;
uniform sampler2D uHt; uniform vec4 uHtB; uniform vec3 uSunL, uSunD, uTopC;
${FIT.odd ? "" : "uniform vec3 uNighA, uNighB; uniform mat3 uNighN; "}uniform sampler2D uLD, uMir; uniform mat4 uMirM; uniform vec4 uMirK;
// beams stack up. three cop cars behind you put ten times a street light on one spot, so the more there is the less each one adds.
// it tops out a little over 1. let it go higher and concrete and white paint both come out as a white blob
vec3 tame(vec3 L) { return L / (1. + max(L.r, max(L.g, L.b)) * .9); }
// the light map read soft, w meters wide. it's what the lit up ground throws back at everything around it
vec3 spill(vec2 p, float w) { vec2 u = (p - uLMc.xy) / (2. * uLMc.z) + .5, e = min(u, 1. - u); vec3 c = textureLod(uLM, u, log2(w * 384. / uLMc.z)).rgb * smoothstep(0., .04, min(e.x, e.y)); return tame(c); }
// 1 up close, 0 far off, where nobody can see the small stuff. anything a pixel works hard for should check this first and skip it at 0.
// how far that is goes with the graphics level (keen in main.js)
float keen(vec3 p) { return smoothstep(uKeen * 1.3, uKeen, length(p - uCam)); }
// how much sky a spot can see. uHt is the height of everything around you, drawn from above, and its blurry copies say how
// crowded it is at 2, 7 and 20 meters. red is buildings and trees, green is only buildings
float skyAt(vec3 p) {
  if (uHtB.w < .5) return 1.; vec2 u = (p.xz - uHtB.xy) / (2. * uHtB.z) + .5, e = min(u, 1. - u); float k = smoothstep(0., .06, min(e.x, e.y)); if (k <= 0.) return 1.;
  float b = log2(768. / (2. * uHtB.z)), s = exp2(-b); float a1 = max(0., textureLod(uHt, u, b + 1.).r - p.y) / 2.6, a2 = max(0., textureLod(uHt, u, b + 2.7).r - p.y) / 6., a3 = 0.;
  vec2 o = vec2(4.5, 0.) / (2. * uHtB.z); float nr = ${FIT.small > 1 ? "0." : "keen(p)"}, wide = 0.; if (nr > 0.) wide = (textureLod(uHt, u + o.xy, b + 4.).r + textureLod(uHt, u - o.xy, b + 4.).r + textureLod(uHt, u + o.yx, b + 4.).r + textureLod(uHt, u - o.yx, b + 4.).r) * .25; if (nr < 1.) wide = mix(textureLod(uHt, u, b + 5.).r, wide, nr); a3 = max(0., wide - p.y) / 11.;
  float o1 = a1 / sqrt(1. + a1 * a1), o2 = a2 / sqrt(1. + a2 * a2), o3 = a3 / sqrt(1. + a3 * a3);
  return 1. - k * min(.9, o1 * .3 + o2 * .38 + o3 * .38);
}
${LAWN}// past the edge of the photo it's the made up ground, same as with no photo at all
bool shot(vec2 w) { w += vec2(5. * sin(w.y * .19) + 2.5 * sin(w.y * .71), 5. * sin(w.x * .17) + 2.5 * sin(w.x * .67)); vec2 q = (w - uFarB.xy) / uFarB.zw; return uPhOn > .5 && min(q.x, q.y) > 0. && max(q.x, q.y) < 1.; }
// the aerial photo at a spot. one photo pixel is 75 cm, so the lookup gets nudged by noise to keep edges from looking like a blurry jpeg
vec3 photo(vec2 w) {
  vec2 a = w - uPhR.xy, b = uPhR.zw - w; float k = smoothstep(4., 60., min(min(a.x, a.y), min(b.x, b.y)));
  vec4 n = texture2D(uNoise, w / 9.) - .5; vec2 q = (w - uFarB.xy + n.rg * .8) / uPhS; vec4 p = texture2D(uPh, q); ${FIT.small > 1 ? "" : "p.rgb = max(p.rgb + (p.rgb - texture2D(uPh, q, 2.5).rgb) * .55, p.rgb * .5);"}      // a little crisper than it really is. not on an old ipad, you can't tell on that many dots
  k *= p.a; if (k < .999) p.rgb = mix(textureLod(uFar, (w - uFarB.xy) / uFarB.zw, 0.).rgb, p.rgb, k); return calm(p.rgb);
}
float sq(float x) { return x * x; }
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
`;
const PED_VERT = `
attribute float limb, tint; attribute vec4 iA; attribute vec3 iShirt, iPants, iSkin, iHair;
varying vec3 vTint;
vec3 pose(vec3 p, bool dir) {
  float s = sin(iA.x) * iA.y, a = 0.; float piv = 0., co = cos(iA.x);
  // knees fold on the way forward, elbows stay bent, shoulders turn against the hips
  if (limb == 3. || limb == 4.) { float k = max(0., (limb == 3. ? co : -co)) * iA.y * 1.5; if (p.y < .47 || dir) { float w = dir ? .5 : 1.; float c = cos(k * w), n = sin(k * w); if (!dir) p.y -= .47; p.yz = vec2(p.y * c - p.z * n, p.y * n + p.z * c); if (!dir) p.y += .47; } }
  if ((limb == 1. || limb == 2.) && iA.z < .5 && p.y < 1.18 && !dir) { float k = -(.25 + iA.y * .9); float c = cos(k), n = sin(k); p.y -= 1.18; p.yz = vec2(p.y * c - p.z * n, p.y * n + p.z * c); p.y += 1.18; }
  if (limb == 1.) { a = s; piv = 1.42; } else if (limb == 2.) { a = -s; piv = 1.42; } else if (limb == 3.) { a = -s * .9; piv = .86; } else if (limb == 4.) { a = s * .9; piv = .86; }
  if (iA.z > .5 && iA.z < 1.5) { if (limb == 2.) a = 1.5; else if (limb == 1.) a = 1.2; }
  if (iA.z > 1.5 && iA.z < 2.5 && (limb == 1. || limb == 2.)) a = 2.9;
  if (iA.z > 2.5 && limb == 2.) a = 1.6 * sin(clamp((iA.z - 3.) * 3.14, 0., 3.14));
  if (piv > 0.) { if (!dir) p.y -= piv; float c = cos(a), n = sin(a); p.yz = vec2(p.y * c - p.z * n, p.y * n + p.z * c); if (!dir) p.y += piv; }
  if (iA.z < 1.5) { if (limb < 2.5) { float w = s * .22, c = cos(w), n = sin(w); p.xz = vec2(p.x * c + p.z * n, -p.x * n + p.z * c); } if (!dir) { p.y += (abs(co) - .5) * .05 * iA.y; p.x += co * .025 * iA.y; } }
  return p;
}`;
// bent metal. d is how hard the front, back, left and right got hit, 0 to 1. everything moves by where it is and nothing else, so trim stays on the body
const CAR_VERT = `uniform vec4 uCar, uBay, uBoot; varying vec3 vOP, vCO, vAx; varying vec4 vBent;
vec3 crush(vec3 p, vec4 d, bool open) {
  vec3 q = p; float f = clamp(1. - (p.z - uCar.x) / 1.05, 0., 1.), r = clamp(1. - (uCar.y - p.z - .24) / .9, 0., 1.), top = smoothstep(uCar.w * .72, uCar.w * .8, p.y), mid = 1. - min(1., p.x * p.x / (uCar.z * uCar.z));
  q.z += d.x * f * f * .5 * (.8 + .4 * sin(p.x * 2.3 + d.x * 9.)); q.z -= d.y * r * r * .34 * (.82 + .3 * sin(p.x * 2.1 + d.y * 7.)); q.y -= .06 * (d.x * f * f + d.y * r * r);
  if (!open) { float a = clamp((p.z - uBay.x) / (uBay.y - uBay.x), 0., 1.), b = clamp((p.z - uBoot.x) / (uBoot.y - uBoot.x), 0., 1.); q.y += top * mid * (d.x * .2 * (1. - abs(a - .5) * 2.) * step(p.z, uBay.y) + d.y * .13 * (1. - abs(b - .5) * 2.) * step(uBoot.x, p.z)); }      // the lids fold up in the middle
  float s = p.x < 0. ? d.z : d.w, z = (p.z - uBay.y - .7) / .75, y = (p.y - .6) / .36; q.x -= sign(p.x) * s * .17 * exp(-z * z - y * y);
  return q;
}`;
// what's under a missing panel. it's drawn with real depth, by following your line of sight down into a height map made of a few shapes
const CAR_FRAG = `uniform vec4 uCar, uBay, uBoot; varying vec3 vOP, vCO, vAx; varying vec4 vBent;
float bx(vec2 p, vec2 c, vec2 h) { p = abs(p - c) - h; return max(p.x, p.y); }
// x is how far down from the lid, y is what it's made of
vec2 under(vec2 p, bool boot, float len) {
  vec2 o = vec2(.5, 0.); float w = uCar.z;
  if (boot) { o = vec2(.36, 6.); float r = length(p - vec2(0., len * .52)); if (r < .29) o = vec2(r < .16 ? .33 : .27, r < .16 ? 3. : 1.); if (bx(p, vec2(w * .78, len * .5), vec2(.09, len * .3)) < 0.) o = vec2(.24, 5.); return o; }
  if (abs(p.x) > w - .1) o = vec2(.16, 6.);                                                                   // inner fenders
  if (p.y < .15) o = vec2(.07, p.y < .035 ? 2. : 1.); if (length(p - vec2(-.2, .16)) < .13 || length(p - vec2(.2, .16)) < .13) o = vec2(.12, 1.);      // radiator, fans
  float c = len * .56; if (bx(p, vec2(0., c), vec2(.27, .3)) < 0.) o = vec2(.24, 2.);                      // the engine
  float v = abs(abs(p.x) - .2); if (v < .075 && abs(p.y - c) < .27) o = vec2(.15 + v * .5, 4.); if (abs(p.x) < .1 && abs(p.y - c) < .24) o = vec2(.17 + .015 * step(.5, fract(p.y * 14.)), 2.);
  float r = length(p - vec2(0., c - .02)); if (r < .155) o = vec2(r < .03 ? .055 : r < .13 ? .075 : .09, r < .13 ? 3. : 1.);      // air cleaner
  if (bx(p, vec2(w - .24, len - .2), vec2(.11, .085)) < 0.) o = vec2(.12, 1.); if (length(p - vec2(w - .3, len - .2)) < .018 || length(p - vec2(w - .18, len - .2)) < .018) o = vec2(.1, 5.);      // battery
  if (bx(p, vec2(.22 - w, len - .17), vec2(.1, .1)) < 0.) o = vec2(.13, 7.);                                  // washer jug
  if (abs(p.x - .33 - .05 * sin(p.y * 9.)) < .024 && p.y > .1 && p.y < c) o = vec2(.13, 1.); if (abs(p.x + .37 + .04 * sin(p.y * 11.)) < .012 && p.y > .12) o = vec2(.15, 1.);      // hoses
  return o;
}`;
// the part of a bridge you're under goes away. uHole is where on the ground and how wide, and this works out what spot on the ground it's covering
const HOLE = `if (uHole.z > 0. && vWP.y > uFocus.y + 2.6 && uCam.y > vWP.y) {
  float d = length(uCam.xz + (vWP.xz - uCam.xz) * (uCam.y - uFocus.y) / (uCam.y - vWP.y) - uHole.xy);
  if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) >= smoothstep(uHole.z * .9, uHole.z, d)) discard;
}`;
// what bounces off the sky, scaled to the time of day. H is down by the horizon and T is up top. see bounce() in render3d.js
const BOUNCE = THREE.ShaderChunk.envmap_physical_pars_fragment.replace("return PI * envMapColor.rgb * envMapIntensity;", "return PI * envMapColor.rgb * envMapIntensity * mix(uEnvH, uEnvT, .5 * clamp(worldNormal.y, 0., 1.));")
  .replace("return envMapColor.rgb * envMapIntensity;", "return envMapColor.rgb * envMapIntensity * mix(uEnvH, uEnvT, clamp(reflectVec.y * 1.8, 0., 1.) * (1. - .5 * roughness));");
// dirt and dry road are so rough that what they bounce is a blur of the whole sky, same as what lights them. so look the sky up once and use it for both. wet or shiny still looks twice
const FLATSKY = BOUNCE.replace("vec3 getIBLIrradiance(", "vec3 sky_ = vec3(0.);\n\tvec3 getIBLIrradiance(").replace("vec4 envMapColor = textureCubeUV( envMap, worldNormal, 1.0 );", "vec4 envMapColor = textureCubeUV( envMap, worldNormal, 1.0 ); sky_ = envMapColor.rgb;")
  .replace("vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );", "vec4 envMapColor = roughness > .85 ? vec4(sky_, 1.) : textureCubeUV( envMap, reflectVec, roughness );");
if (FLATSKY.split("sky_").length !== 4) console.warn("three.js moved the sky around");
// the sun's shadow, off the sharp picture when you're close to it and the big one the rest of the way. they trade places over a couple meters, a dot at a time.
// both are pieces of one picture and both face the same way, so all this does is pick a spot, and then everybody reads four times, no ifs. ryan's phone took 3 to 4 ms
// longer when these were two pictures behind an if, even with the if never true
const SHADE = FIT.odd ? THREE.ShaderChunk.lights_fragment_begin : THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= [^;]*?\? getShadow\( directionalShadowMap[^;]*\) : 1\.0;/, `if (receiveShadow) {
			vec3 far_ = vDirectionalShadowCoord[ i ].xyz, by_ = far_ * uNighA + uNighB; vec2 S = directionalLightShadow.shadowMapSize, e = abs(by_.xy * 2. - 1.); far_.z += directionalLightShadow.shadowBias;
			bool sharp = max(e.x, e.y) < .8 + .2 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); by_ -= uNighN * vNormal;
			float sun_ = soft4(directionalShadowMap[ i ], sharp ? by_.xy * (S.x - S.y) + vec2(S.y, 0.) : min(far_.xy * S.y, S.y - 2.), sharp ? by_.z - .00006 : far_.z, 1. / S);
			directLight.color *= sharp || (far_.x >= 0. && far_.x <= 1. && far_.y >= 0. && far_.y <= 1. && far_.z <= 1.) ? sun_ : 1.; }`);
if (!FIT.odd && SHADE === THREE.ShaderChunk.lights_fragment_begin) console.warn("three.js moved the sun around");
// a wheel turning, and steering if it's up front. which way the rubber faces has to go through here too, not just where it is.
// skip that and the lit side of the tire stays stuck to the tire and rolls around with it, like it drove through wet paint
const ROLL = `vec3 roll(vec3 q) { float w = iMo.y > 50. && whl.w > .5 ? 0. : iMo.y, c = cos(w), s = sin(w);
  if (whl.w < 1.5 || whl.w > 2.5) q.yz = vec2(q.y * c + q.z * s, -q.y * s + q.z * c);
  if (whl.w > 1.5) { vec3 k = vec3(0., .891, .454); float a = -iMo.x * .55, d = cos(a), e = sin(a); q = q * d + cross(k, q) * e + k * dot(k, q) * (1. - d); } else { float a = -iMo.x * whl.w, d = cos(a), e = sin(a); q.xz = vec2(q.x * d + q.z * e, -q.x * e + q.z * d); }
  return q; }
`;
const CUT = {};      // only ?stress=flip touches this. it leaves a piece out of every shader to see what the piece costs
// the handheld's paint (?tiny, README "on a handheld"). same colors on everything, but all the fancy light is gone: no reflections, no bumps, no rooms behind the windows. it's the sun, one
// look at the shadow, the sky, and the street lights when it's dark. it keeps the spots other files hook into (roughnessmap_fragment, emissivemap_fragment), so they still work
function tinyPaint(f, o, mask) {
  const end = "vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;", a = f.indexOf("#include <roughnessmap_fragment>"), b = f.indexOf(end), flat = o.road || o.ground; if (a < 0 || b < 0) { console.warn("three.js moved the light around"); return f; }
  const mid = `float metalnessFactor = 0.;
#include <roughnessmap_fragment>
#include <normal_fragment_begin>
#include <emissivemap_fragment>
${o.water ? "diffuseColor.rgb = vec3(.06, .065, .04) + uFog * .12;" : ""}${o.kit ? "bool neon = max(vColor.r, max(vColor.g, vColor.b)) > 3.;" : ""}
vec3 wn = inverseTransformDirection(normal, viewMatrix); float sun_ = ${o.leaf ? ".25 + .6 * abs(dot(wn, uSunD))" : o.lush ? "abs(dot(wn, uSunD))" : "max(dot(wn, uSunD), 0.)"}, sky_ = .72 + .28 * wn.y;
#if NUM_DIR_LIGHTS > 0
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
if (receiveShadow && sun_ > 0.) { vec3 q = vDirectionalShadowCoord[0].xyz; vec2 S = directionalLightShadows[0].shadowMapSize; if (min(q.x, q.y) > 0. && max(q.x, q.y) < 1. && q.z < 1.) sun_ *= textureLod(directionalShadowMap[0], ${FIT.odd ? "vec2(q.x * S.y / S.x, q.y), 0.).r < q.z + directionalLightShadows[0].shadowBias ? 0. : 1." : "vec3(q.x * S.y / S.x, q.y, q.z + directionalLightShadows[0].shadowBias), 0.)"}; }
#endif
vec3 light_ = directionalLights[0].color * sun_ * RECIPROCAL_PI + uAmb * sky_;
#else
vec3 light_ = uAmb * sky_;
#endif
if (uLit > .5 && (uNight > .001 || uWet > .01)) { vec2 u = (vWP.xz + wn.xz * .9 - uLMc.xy) / (2. * uLMc.z) + .5; if (min(u.x, u.y) > 0. && max(u.x, u.y) < 1.) light_ += tame(textureLod(uLM, u, 0.).rgb * exp(-max(0., vWP.y - uFocus.y - 1.5) * .25)) * ${flat ? ".85" : ".6"}; }
${flat ? "light_ *= 1. - .3 * uWet;" : ""}${o.folk ? "light_ += uAmb * .35 + vec3(.05, .06, .08) * uNight;" : ""}${mask ? `
{ float win = texture2D(uMask, vMapUv).r; if (win > .02) { float on = step(.6, h21(floor(vMapUv) + .37)) * smoothstep(.05, .3, uNight); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.06, .07, .08), win * .75); totalEmissiveRadiance += win * (mix(uFog, vec3(dot(uTopC, vec3(.33))), .6) * .16 * (1. - uNight) + vec3(1., .66, .32) * .6 * on); } }` : ""}${o.kit ? `
if (neon) totalEmissiveRadiance += vColor.rgb * (.03 + .42 * uNight);` : ""}${o.sign ? `
totalEmissiveRadiance += diffuseColor.rgb * uNight * (vColor.r > 1.005 ? .1 : ${(o.sign === 1 ? 1.7 : o.sign).toFixed(2)});` : ""}${o.veh ? `
if (P == 1.) totalEmissiveRadiance += uFog * (1. - uNight * .9) * .12; else if (P == 3.) totalEmissiveRadiance += vec3(5., 4.6, 3.6) * vSt.x; else if (P == 4.) totalEmissiveRadiance += vec3(3., .035, .015) * (vSt.x * .24 + vSt.y * 2.3); else if (P == 17.) totalEmissiveRadiance += vec3(4., 1.3, .05) * vSt.y;
else if (P == 5.) totalEmissiveRadiance += vec3(9., .1, .1) * step(.5, vSt.z) * step(0., sin(uT * 17.)); else if (P == 6.) totalEmissiveRadiance += vec3(.1, .6, 10.) * step(.5, vSt.z) * step(0., -sin(uT * 17.));${o.car ? "\nif (P == 0. || P == 12.) light_ += uAmb * .3 * max(wn.y, 0.);" : ""}` : ""}${o.lampGlow ? `
if (P == 3.) totalEmissiveRadiance += vec3(7., 5., 2.6) * uNight; totalEmissiveRadiance += lit * (P > 79999. ? 2.6 * uNight : .06 + 4.2 * uNight);` : ""}
vec3 outgoingLight = diffuseColor.rgb * light_ + totalEmissiveRadiance;`;
  f = f.slice(0, a) + mid + f.slice(b + end.length); for (const k of ["iridescence_fragment", "cube_uv_reflection_fragment", "envmap_common_pars_fragment", "envmap_physical_pars_fragment", "lights_physical_pars_fragment", "transmission_pars_fragment", "clearcoat_pars_fragment", "iridescence_pars_fragment"]) f = f.replace(`#include <${k}>`, "");
  f = f.replace(BOUNCE, "").replace(FLATSKY, ""); return ["ENVMAP", "BUMPMAP", "NORMALMAP", "NORMALMAP_TANGENTSPACE", "ROUGHNESSMAP"].map(k => `#undef USE_${k}\n`).join("") + f;
}
function patch(mat, o = {}, own = null) {
  const kind = o.ground || o.road ? "street" : o.veh || o.folk || o.ped ? "things" : o.leaf ? "leaves" : "walls"; mat.holes = !!(o.fade || o.up);
  const what = mat.what = o.car ? "cars" : o.prop || o.veh ? "props" : o.folk || o.ped ? "people" : o.road ? "roads" : o.ground ? "dirt" : kind, gray = () => CUT.plain === kind || CUT.plain === what;
  mat.customProgramCacheKey = () => JSON.stringify(o) + (CUT.nigh ? "a" : "") + (unsure() ? "" : "b") + (CUT.fade && (o.fade || o.up) ? "f" : "") + (gray() ? CUT.carry ? "c" : "p" : "") + (CUT.holes && kind === "things" ? "h" : "") + (CUT.day ? "d" : "") + (CUT.sun ? "s" : "") + (lite() ? "l" : "") + (CUT.whole && o.car ? "w" : "") + (CUT.street && kind === "street" ? CUT.street : "");
  // an old ipad's ground looks up less. the big slow blotches come off one picture and not four, and wet streets shine without the mirror, which it never had room for anyway
  const lite = () => FIT.small > 1 && !CUT.rich && kind === "street"; const mask = o.mask || null; if (o.mask) o = Object.assign({}, o, { mask: 1 });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, own); if (mask) sh.uniforms.uMask = { value: mask };
    let v = sh.vertexShader, f = sh.fragmentShader;
    v = v.replace("#include <common>", `#include <common>
uniform float uT, uWind; varying vec3 vWP; ${o.lane ? "attribute vec4 rd; varying vec2 vRd; flat varying vec2 vRi;" : ""} ${o.lane || o.ground ? "uniform sampler2D map, uAsph; flat varying vec3 vMean, vTone;" : ""} ${o.leaf ? "uniform sampler2D uFar; uniform vec4 uFarB; uniform float uPhOn, uWild; uniform vec2 uRoam;" : ""}
${o.veh ? "attribute float part; attribute vec2 seam; varying vec2 vSm; varying float vPart; varying vec3 vCol; varying vec4 vSt;" + (o.prop ? "attribute vec4 wear; varying vec4 vWear; varying vec3 vLP;" : "") + (o.inst ? "attribute vec3 iCol; attribute vec4 iSt; attribute vec4 whl; attribute vec4 iMo; attribute float zone; varying float vDr; varying float vOff;" + (o.car ? "attribute vec4 iRide;" : "") : "") : ""}
${o.leaf ? "attribute float leaf; varying float vLeaf; varying vec3 vLN; varying vec2 vLU; varying float vTr; attribute vec3 iCol; varying vec3 vCol;" : ""}
${o.veh && o.inst ? ROLL : ""}${o.soft ? RATROD.FOLD : ""}${o.ped ? PED_VERT : ""}${o.car ? "\n" + CAR_VERT.replace("uniform vec4", "uniform vec3 uCam; uniform vec4") : ""}`);
    if (o.ped) v = v.replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nobjectNormal = pose(objectNormal, true);")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
if (tint > 4.5 && iA.w < .5) transformed = vec3(0., -5., 0.); else transformed = pose(transformed, false);
vTint = tint < .5 ? iShirt : tint < 1.5 ? iPants : tint < 2.5 ? iSkin : tint < 3.5 ? iHair : vec3(.02);`);
    if (o.veh && o.inst) v = v.replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nif (whl.y > .01) objectNormal = roll(objectNormal);" + (o.soft ? "\nvec3 soft_ = position; fold(soft_, objectNormal, seam.x, -iSt.z);" : ""));
    if (o.leaf) v = v.replace("#include <begin_vertex>", `#include <begin_vertex>
vLeaf = leaf; vLN = normal; vLU = uv; vTr = fract((instanceMatrix[3].x + uRoam.x) * .137 + (instanceMatrix[3].z + uRoam.y) * .211); vCol = iCol;
${o.lush ? "" : `vec2 fq = (instanceMatrix[3].xz - uFarB.xy) / uFarB.zw; if (uPhOn > .5 && min(fq.x, fq.y) > 0. && max(fq.x, fq.y) < 1.) { vec3 f = textureLod(uFar, fq, 0.).rgb; vCol = mix(vCol, vec3(.2, .27, .1) * clamp(f / vec3(.1, .13, .07), .45, 1.9), .55 * (1. - uWild)); }`}
{ vec2 gp = instanceMatrix[3].xz + uRoam; float gust = uWind * (.35 + 2.6 * pow(max(0., .5 + .5 * sin(gp.x * .031 + gp.y * .017 - uT * .55) * sin(gp.y * .023 - gp.x * .011 - uT * .31)), 2.)); float ph = uT * .9 + gp.x * .3 + gp.y * .2; float k = min(transformed.y * transformed.y, 40.) * .001 * gust; transformed.x += k * .5; transformed.x += sin(ph) * k + step(1.5, leaf) * sin(uT * 2.2 + position.z * 3. + ph) * (.01 + .014 * gust); transformed.z += cos(ph * .8) * k; }`);
    // cloth. red over 1.5 means this corner moves: 2 plus how many meters, and green is how far behind the pole it is (flags.js). under 2 is the back side of one with two sides (tamale.js), so they move together
    if (o.flag) v = v.replace("#include <begin_vertex>", `#include <begin_vertex>
if (color.r > 1.5) { float k = color.r - 2., q = abs(k), g = .65 + .35 * sin(uT * .5 + position.x * .02), a = uT * (5.5 - min(2.6, q * 2.4)) - color.g; transformed += normal * k * g * (sin(a) + .35 * sin(a * 1.7 + position.y)) * .5; vNormal = normalize(vNormal + normalMatrix * cross(vec3(0., 1., 0.), normal) * cos(a) * min(.55, q * 3.)); vColor = vec3(1.01); }`);
    if (o.veh) v = v.replace("#include <begin_vertex>", `#include <begin_vertex>\nvPart = part; vSm = seam; ${o.prop ? "vWear = wear; vLP = position + vec3(0., 0., instanceMatrix[3].x + instanceMatrix[3].z * .37);" : ""} ${o.inst ? "vCol = iCol; vSt = iSt; if (iSt.y > 1.5) { float y = iSt.y, on = step(31.5, y); y -= on * 32.; float sw = step(15.5, y); y -= sw * 16.; float bo = step(7.5, y); y -= bo * 8.; float g = step(1.5, y) + step(3.5, y), m = step(0., position.x * (g - 1.5)); vSt.y = y - 2. * g; if (part > 16.5 && part < 17.5) vSt.y = m * on * step(position.y, 1.9); else if (part > 3.5 && part < 4.5) { if (bo * m > .5 && abs(position.x) > .3) { vSt.y = on; if (on > .5) vPart = 17.; } } else if (part > 2.5 && part < 3.5 && sw * m * on > .5 && position.z < -.4) { vPart = 17.; vSt.y = 1.; } } else if (part > 16.5 && part < 17.5) vSt.y = 0.; vDr = iMo.z; if (whl.y > .01) { transformed = roll(transformed - whl.xyz) + whl.xyz;" + (o.car ? " vec2 rd = whl.z < 0. ? iRide.xy : iRide.zw; transformed.y += whl.x > 0. ? rd.x : rd.y;" : "") + " }" : "vCol = vec3(1.); vSt = vec4(0.);"}
${o.inst && !o.car ? "vOff = 0.;" : ""}${o.car ? `vOff = 0.; ${o.soft ? "if (whl.y < .01) transformed = soft_; " : ""}vOP = position; vAx = instanceMatrix[0].xyz; vCO = transpose(mat3(instanceMatrix)) * (uCam - instanceMatrix[3].xyz); vBent = vec4(0.);${o.calm ? "" : `
if (iMo.w < -.5) { if (abs(zone + iMo.w) > .5) transformed = vec3(0.); else { vBent = vec4(-1.); if (zone < 4.5 && zone > 2.5) { vec4 b = zone < 3.5 ? uBay : uBoot; transformed.y += abs(position.z - (b.x + b.y) * .5) * -.3; } } }      // a loose piece: only that part of the car. see wreck.js
else {
  float k = floor((iMo.w + .5) / 512.), m = iMo.w - k * 512.; vBent = floor(mod(vec4(k, k / 8., k / 64., k / 512.) + .01, 8.)) / 7.; bool open = false;
  if (zone > .5 && mod(floor(m / exp2(zone - 1.) + .001), 2.) > .5) { open = true; vOff = zone; vec4 b = zone < 3.5 ? uBay : uBoot;
    if (zone > 6.5) transformed = vec3(0.); else if (zone > 4.5) transformed.x -= sign(position.x) * .09; else if (zone > 2.5) transformed.y = min(transformed.y, mix(b.z, b.w, clamp((position.z - b.x) / (b.y - b.x), 0., 1.)) + .05); else { transformed.z += zone < 1.5 ? .11 : -.11; transformed.x *= .95; } }
  if (whl.y < .01) transformed = crush(transformed, vBent, open);
}`}` : ""}`);
    v = v.replace("#include <project_vertex>", `#include <project_vertex>
{ vec4 wp_ = vec4(transformed, 1.);
#ifdef USE_INSTANCING
wp_ = instanceMatrix * wp_;
#endif
vWP = (modelMatrix * wp_).xyz; ${o.lane ? "vRd = rd.xy; vRi = rd.zw;" : ""} ${o.lane || o.ground ? "vMean = max(textureLod(map, vec2(.5), 12.).rgb, .01); vTone = max(textureLod(uAsph, vec2(.5), 12.).rgb, .01);" : ""} }`);

    // vMean and vTone are what the ground's pictures come out to on average. same everywhere, so it's worked out once a corner and not once a dot
    f = f.replace("#include <common>", "#include <common>\n" + (lite() ? GLSL_COMMON.replace("w / 9.) - .5", "w / 5.3) - .5") : GLSL_COMMON) + (mask ? "uniform sampler2D uMask;\n" : "") + (o.lane ? "varying vec2 vRd; flat varying vec2 vRi;\n" : "") + (o.lane || o.ground ? "flat varying vec3 vMean, vTone;\n" : "") +
      (o.prop ? "varying vec4 vWear; varying vec3 vLP;\n" : "") + (o.veh ? "varying vec2 vSm; varying float vPart; varying vec3 vCol; varying vec4 vSt;\n" + (o.inst ? "varying float vDr, vOff;\n" : "") : "") + (o.car ? CAR_FRAG + "\n" : "") + (o.leaf ? "varying float vLeaf, vTr; varying vec3 vLN, vCol; varying vec2 vLU;\n" : "") + (o.ped || o.folk ? "varying vec3 vTint;\n" : "") + (o.dye ? "varying vec3 vTop, vLeg;\n" : "") + (CUT.holes && kind === "things" ? "#define discard\n" : "") + (CUT.day ? "#define uLit 0.\n" : "") + (lite() && !CUT.day && !CUT.sun ? "#define uMirK vec4(0.)\n" : "") + (CUT.day || CUT.sun ? "#define uNight 0.\n#define uWet 0.\n#define uRain 0.\n#define uMirK vec4(0.)\n" : "") + (o.calm || CUT.whole && o.car ? "#define vOff 0.\n#define vBent vec4(0.)\n" : ""));
    f = f.replace("#include <lights_fragment_begin>", CUT.nigh ? THREE.ShaderChunk.lights_fragment_begin : SHADE).replace("#include <envmap_physical_pars_fragment>", kind === "street" ? FLATSKY : BOUNCE); if (gray()) f = f.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
gl_FragColor = vec4(.2, .2, .2, 1.);${CUT.carry ? ` { float k = dot(vWP + vNormal + vViewPosition, vec3(1.));${o.veh ? " k += vSm.x + vSm.y + vPart + dot(vCol, vec3(1.)) + dot(vSt, vec4(1.));" + (o.inst ? " k += vDr + vOff;" : "") + (o.prop ? " k += dot(vWear, vec4(1.)) + dot(vLP, vec3(1.));" : "") + (o.car ? " k += dot(vOP + vCO + vAx, vec3(1.)) + dot(vBent, vec4(1.));" : "") : o.folk || o.ped ? " k += dot(vTint, vec3(1.));" : ""}
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
k += dot(vDirectionalShadowCoord[0], vec4(1.));
#endif
gl_FragColor.r += clamp(k * 1e-9, 0., .001); }` : ""} return;`); if (o.fade && !CUT.fade) f = f.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
if (vWP.y > uFocus.y + 2.3) {
  vec3 D = uFocus - uCam; float t = clamp(dot(vWP - uCam, D) / dot(D, D), 0., 1.);
  float d = length(vWP - uCam - D * t), r = uFadeR * (.35 + .65 * t);
  float b = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  if (d < r && b > smoothstep(r * .45, r, d) * .9 + .06) discard;
}${o.leaf ? "\nif (uNear > 0.) { float d = length(vWP - uCam); if (d < uNear && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) > smoothstep(uNear * .45, uNear, d) * .9 + .04) discard; }" : ""}`);
    if (o.up && !CUT.fade) f = f.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n${HOLE}`);      // bridges. see under.js
    // ---------------------------------------------------------------- color
    let col = ""; const less = lite();
    if (o.ground) col = `
float vegW = 0.;
{ vec2 gw = vWP.xz + uRoam; vec4 nA = texture2D(uNoise, gw / 310.), nB = texture2D(uNoise, gw / 47.);      // gw slides along with you when you cross over out in the woods, so the dirt under you doesn't change
  // up close the blades in the scan are the size they are. farther off it would all blur into a golf course, so the scan gets bigger the farther out it is, two sizes at a time, one fading into the next
  float far_ = uStreet * max(0., 1.6 * log2(max(length(vWP.xz - uCam.xz), 1.) / 9.)), big_ = 1. - abs(fract(far_ * .5) * 2. - 1.); vec2 g1 = mat2(.8, -.6, .6, .8) * gw / (6.1 * exp2(2. * floor(far_ * .5 + .5))), g2 = gw.yx / (6.1 * exp2(2. * floor(far_ * .5) + 1.)), g3 = gw.yx / 24., g4 = gw / 7., g5 = (gw - vec2(uT * 3.4, uT * 1.1)) / 31.; vec3 m0 = vMean, dg = vec3(1.), gr;
  #define BLADES dg = mix(texture2D(map, g1).rgb, texture2D(map, g2).rgb, mix(.5, big_, uStreet)) / m0; dg = max(vec3(.12), 1. + (dg - 1.) * (1. + .8 * uStreet));
  if (shot(vWP.xz)) { vec3 p = photo(vWP.xz); vec4 nC = texture2D(uNoise, gw / 5.3); float l = dot(p, vec3(.3, .55, .15)), hi = max(p.r, max(p.g, p.b)) + .004;
    // the photo knows what's green, what's dry and what's paved. it doesn't know where one stops, so the noise decides that
    float veg = max(smoothstep(.0, .12, p.g / (max(p.r, p.b) + .004) - 1.), smoothstep(.2, .42, (p.r - p.b) / hi)); vec4 nE = texture2D(uNoise, gw / 1.7); veg = smoothstep(.36, .56, veg + (nC.r - .5) * .16 + (nE.r - .5) * .34 + (nE.b - .5) * .2);${o.bank ? " veg = 1.;" : ""}
    // most spots are all grass or all pavement, so only do the one that's there. where to look gets worked out up top on purpose: a chip picks how blurry by checking the dot next door, and that one might not be in here
    vec3 A = vec3(0.), G = A;
    if (veg < 1.) { vec4 wr = texture2D(uWear, g3); A = mix(p, vec3(l) * vec3(1.05, 1., .93), .45) * mix(vec3(1.), texture2D(uAsph, g4).rgb / vTone, .8);
    A *= .66; A *= 1. - .26 * wr.r; A *= 1. + .1 * (wr.b - .3); A = mix(A, A * .3, wr.g * .7);
    A *= mix(vec3(.62, .6, .57), vec3(1.07, 1.06, 1.03), smoothstep(.36, .62, nA.r * .5 + nB.g * .5)); A = mix(A, A * vec3(.45, .43, .42), smoothstep(.6, .7, nC.b * .55 + nB.r * .45) * .7); A = mix(A, vec3(l) * vec3(1.02, .84, .6) * .8, smoothstep(.57, .68, nB.b * .6 + nC.r * .4) * .6);      // old and new pours, oil, and dirt that blew in A = mix(A, t * .8, smoothstep(.25, .6, wr.g) * smoothstep(.5, .62, nC.g) * .8);      // weeds come up through the cracks
    }
    if (veg > 0.) { BLADES G = lawn(gw, p, ${o.bank ? "1." : "0."}, nA, nB, nC, nE) * mix(vec3(dot(dg, vec3(.3, .55, .15))), dg, .6);
    { float bare = smoothstep(.66, .74, nC.b * .45 + nB.r * .55); G = mix(G, vec3(.3, .235, .16) * (.8 + .4 * nE.r), bare * .75); }
    { vec2 gp = gw; float gu = sin(gp.x * .031 + gp.y * .017 - uT * .55) * sin(gp.y * .023 - gp.x * .011 - uT * .31), rip = texture2D(uNoise, g5).g; G *= 1. + (.05 + .13 * max(0., gu)) * smoothstep(.42, .66, rip) * (1. - uNight); }      // and you can see it cross the grass
    G = mix(G, vec3(.25, .2, .135), smoothstep(.64, .74, nC.g * .6 + nE.g * .4) * .4);      // dirt coming through
    }
    vegW = veg; gr = mix(A * (.88 + .24 * nB.r), G, veg); gr *= 1. - .35 * smoothstep(.12, .0, abs(veg - .5) - .3) * smoothstep(.5, .6, nC.g); }
  else { BLADES
    gr = m0 * vec3(1.12, 1.04, .72) * dg * mix(vec3(.78, .86, .72), vec3(1.22, 1.12, .86), nA.g) * (.82 + .36 * nB.r);
    gr = mix(gr, gr * vec3(1.35, 1.12, .8), smoothstep(.56, .72, nB.g) * .55);
    float ur = texture2D(uUrban, (vWP.xz - uUrbanB.xy) / uUrbanB.zw).r + (nB.r - .5) * .34 + (nB.b - .5) * .1;
    float k = ${o.bank ? "0." : "smoothstep(.5, .57, ur)"};
    vec3 as = texture2D(uAsph, vWP.xz / 11.).rgb * (1.15 + nB.g * .55) * vec3(1.08, 1.04, .95);
    gr = mix(gr, as, k); }
  if (uWild > 0.) { vec4 nC = texture2D(uNoise, gw / 5.3), nE = texture2D(uNoise, gw / 1.7); BLADES vec3 W = lawn(gw, WOODS, 0., nA, nB, nC, nE) * mix(vec3(dot(dg, vec3(.3, .55, .15))), dg, .6); gr = mix(gr, W, uWild); vegW = mix(vegW, 1., uWild); }      // the woods past the fence. the photo's different everywhere out there, so it can't be what you see
  diffuseColor.rgb = gr; }`;
    if (o.road) col = `
${o.lane && less ? "vec4 nW = texture2D(uNoise, (vWP.xz + uRoam) / 71.);" : ""}
{ float n = ${o.lane && less ? "nW.g, m = nW.b" : "texture2D(uNoise, (vWP.xz + uRoam) / 83.).g, m = texture2D(uNoise, (vWP.xz + uRoam) / 19.).r"}; diffuseColor.rgb *= .8 + .36 * n + .16 * (m - .5); ${o.p ? `
  float fresh = step(.85, vColor.r), w = texture2D(uNoise, (vWP.xz + uRoam) / 6.3).r * .5 + texture2D(uNoise, (vWP.zx + uRoam.yx) / 1.9).b * .5, old = texture2D(uNoise, (vWP.xz + uRoam) / 270.).g; float wk = texture2D(uWear, (vWP.xz + uRoam) / 24.).g; diffuseColor.a *= mix(1., smoothstep(.3, .52, w + (.62 - old) * .5 - .05), .92 * (1. - fresh)) * (1. - wk * .8 * (1. - fresh)); diffuseColor.rgb *= .8 + .3 * w;` : `
  vec4 wr = texture2D(uWear, (vWP.xz + uRoam) / 24.);`} }`;
    // rd is where you are on the road: across, along. ri is the road itself: half width (over 1000 is the round end of a street), then
    // kind * 1000 + lane width * 10 + age. kinds: 1 neighborhood concrete, 2 big road, 3 asphalt, 4 interstate, 5 mlk, 6 the mall's ring road, 7 new dark asphalt, 8 the pinkish kind, 9 calder, old gray asphalt that's held up better than it should have
    if (o.lane) col += `
float rut = 0., gut = 0., wat = 0., tarW = 0.;
{ float round_ = step(900., vRi.x), hf = vRi.x - 1000. * round_, kd = floor(vRi.y / 1000.), lw = floor(mod(vRi.y, 1000.)) / 10., sd = fract(vRi.y), of = vRd.x, al = vRd.y;
  vec4 wr = texture2D(uWear, (vWP.xz + uRoam) / 24.), n2 = texture2D(uNoise, (vWP.xz + uRoam) / 7.7); vec2 rp = vec2(al, of), gx = dFdx(rp), gy = dFdy(rp); float aa = max(.02, (length(gx) + length(gy)) * .6); vec3 c = diffuseColor.rgb;
  float ed = round_ > .5 ? hf - length(rp) : hf - abs(of), x = of + (round_ > .5 ? lw * 8. : hf), id = floor(x / lw), t = abs(fract(x / lw) - .5) * lw, j = lw * .5 - t; rut = exp(-sq((t - .82) / .3)); float oil = exp(-sq(t / .32)) * (lw > 2.4 ? 1. : 0.);
  if (kd > 4.5 && kd < 5.5) { c = vec3(.05, .051, .054) * (.9 + .35 * n2.r) * (1. - rut * .08) * (1. - .1 * wr.r); c = mix(c, vec3(.44, .42, .37), smoothstep(.42, .38, ed)); }      // mlk gets fresh blacktop and a clean gutter
  else {
    bool hood = kd < 1.5, laid = kd > 6.5, tarmac = kd == 3. || kd > 5.5, fwy = kd == 4.; float bad = laid ? (kd > 8.5 ? .2 + .3 * sd : .12) : hood ? .55 + .4 * sd : tarmac ? .6 + .3 * sd : fwy ? .1 : .24 + .3 * sd;
    vec3 det = diffuseColor.rgb / max(vMean * vColor, .01); float peb = texture2D(uTar, rp / 7.).b * 2. - 1., big = ${less ? "nW.r" : "texture2D(uNoise, (vWP.xz + uRoam) / 61.).r"};
    // slabs. each one has its own luck
    float SL = hood ? 5.3 : fwy ? 4.6 : 6.1, sl = floor(al / SL), jl = abs(fract(al / SL + .5) - .5) * SL; vec2 key = vec2(sl, id) + sd * 37.; float q = h21(key), q2 = h21(key + 17.3), q3 = h21(key + 41.9);
    if (tarmac) c = (kd == 9. ? vec3(.33, .292, .25) : kd == 8. ? vec3(.33, .235, .205) : kd == 7. ? vec3(.085, .084, .083) : kd == 6. ? vec3(.2, .15, .118) : vec3(.165, .155, .142)) * mix(vec3(1.), det, .9) * (.8 + .4 * big);
    else { c = (hood ? vec3(.335, .28, .212) : fwy ? vec3(.35, .32, .275) : vec3(.385, .325, .25)) * mix(vec3(1.), det, .7) * (1. + peb * (hood ? .5 : .28)) * (.84 + .32 * big) * (.88 + .22 * q);
      c = mix(c, c * vec3(1.3, 1.36, 1.46), step(.95, q)); }      // the one they did replace
    c *= 1. - rut * .07 - oil * (.07 + .26 * n2.g) * (hood ? .6 : 1.);
    float nr = keen(vWP); vec4 tx = textureGrad(uTar, (rp + vec2(q, q2) * 16.) / 16. * (q3 < .5 ? 1. : -1.), gx / 16., gy / 16.); float tar = 0., crk = 0.;
    float pick = tarmac ? .5 : q2; tar = tx.r * step(pick, bad); crk = tx.g * step(q3, bad * (tarmac ? .5 : .3));
    if (!tarmac) { float sealed = step(hood ? .6 : .42, h21(vec2(floor(al / SL + .5), sd * 91.))), e = min(jl, j + .012); crk = max(crk, (1. - smoothstep(.012, .012 + aa, e)) * .85); tar = max(tar, (1. - smoothstep(.028, .028 + aa, jl + (n2.b - .5) * .03)) * sealed * (fwy ? .5 : .9));
      vec2 cn = vec2(floor(al / SL + .5), floor(x / lw + .5)); if (h21(cn * 1.7 + vec2(step(.5, fract(al / SL)), step(.5, fract(x / lw))) * 9.7 + sd * 11.) < bad * .3) { float cd = jl + j * .8 - .55 - n2.r * .7; crk = max(crk, (1. - smoothstep(.015, .015 + aa, abs(cd))) * .9); c *= 1. - .14 * step(cd, 0.); } }      // corners break off first
    if (!fwy) {                                    // and one long crack that goes on for blocks
      float on = (1. - round_) * smoothstep(.47, .5, textureLod(uNoise, vec2(al / 190., sd * 3.1), 0.).g + (bad - .5) * .16);
      if (on > 0.) { float g1 = textureLod(uNoise, vec2(al / 41., sd * 7.), 0.).r - .5, g2 = textureLod(uNoise, vec2(al / 27., sd * 5.3), 0.).g + textureLod(uNoise, vec2(al / 37., sd * 9.1), 0.).b * .22 - .61, d = abs(of - (sd - .5) * hf * .7 - g1 * 5. - g2 * 1.9);
        tar = max(tar, (1. - smoothstep(.045, .045 + aa, d + (n2.g - .5) * .06)) * on); } }
    // where somebody dug it up and filled it with whatever was on the truck
    vec2 pc = vec2(floor(al / 17.), id); float r2 = h21(pc * 1.7 + sd * 53.); if (nr > 0. && r2 < bad * (tarmac ? .5 : .28)) { float r3 = h21(pc + 7.7), r4 = h21(pc + 23.1); vec2 hs = vec2(.7 + r3 * r3 * 4.5, .45 + r4 * lw * .3), o_ = vec2(al - (pc.x + .5) * 17. - (r4 - .5) * 7., (fract(x / lw) - .5) * lw + (r3 - .5) * .8), e = abs(o_) - hs; float d = max(e.x, e.y) + (n2.b - .5) * .3 + (n2.g - .5) * .3, k = 1. - smoothstep(-.02, .02 + aa, d);
      vec3 fill = tarmac && r4 < .6 ? vec3(.29, .27, .235) * det : vec3(.075, .073, .07) * (.6 + .5 * det) * (1. + peb * .4) * (1. + r3 * .7); c = mix(c, fill, k * .92); tar *= 1. - k; crk *= 1. - k * .7; tar = max(tar, (1. - smoothstep(.035, .035 + aa, abs(d))) * .7); }
    // potholes. dirt in the bottom, some of them never dry out
    if (!fwy && nr > 0.) { vec2 hc = vec2(floor(al / 8.3), id); float h1 = h21(hc * 1.3 + sd * 71.); if (h1 < bad * (hood ? .16 : tarmac ? .2 : .07)) { float h2 = h21(hc + 3.3), h3 = h21(hc + 9.1); vec2 o_ = vec2(al - (hc.x + .25 + h2 * .5) * 8.3, (fract(x / lw) - .3 - h3 * .4) * lw); float R = .22 + h2 * h2 * .65, d = length(o_ * vec2(.75, 1.15)) - R + (n2.b - .5) * .3 + (n2.g - .5) * .35, k = 1. - smoothstep(-.02, .02 + aa, d);
      c *= 1. - .3 * smoothstep(.45, .0, d); c = mix(c, vec3(.27, .235, .19) * (1. + peb * .5), (1. - smoothstep(.0, .07 + aa, abs(d - .05))) * .55); c = mix(c, mix(vec3(.028, .024, .02), vec3(.15, .118, .08) * (.8 + peb * .5), smoothstep(-.03, -.3, d)), k); tar *= 1. - k; crk *= 1. - k; wat = k * smoothstep(-.05, -.12, d) * step(.45, h3); } }
    float low = smoothstep(.57, .63, ${less ? "nW.g" : "texture2D(uNoise, (vWP.xz + uRoam) / 71.).g"} * .7 + n2.g * .3); gut = smoothstep(hood ? 1.15 : .9, .05, ed + (n2.r - .5) * 1.3); c = mix(c, vec3(.17, .135, .088) * (.7 + .6 * n2.b), gut * (fwy ? .5 : .72)); if (!fwy) wat = max(wat, low * smoothstep(.75, .55, ed + (n2.b - .5) * .7));      // sand and leaves end up against the curb. so does the water
    c *= 1. - (hood ? .42 : .3) * wr.r; c *= 1. + .12 * (wr.b - .3); c = mix(c, c * .3, crk * .8); c = mix(c, vec3(.017, .017, .018) * (1. + peb * .3), tar * (fwy ? .5 : .93)); tarW = tar; }
  diffuseColor.rgb = c; }`;
    if (o.roof) col = `
{ float n = texture2D(uNoise, vWP.xz / 31.).r; diffuseColor.rgb *= .84 + .32 * n; ${o.flat ? "" : `
  float al = texture2D(uNoise, vec2(vMapUv.x * .21, vMapUv.y * .035)).b * .6 + texture2D(uNoise, vec2(vMapUv.x * .05, vMapUv.y * .02)).g * .4; diffuseColor.rgb *= mix(vec3(1.06), vec3(.62, .64, .63), smoothstep(.5, .68, al) * .75);      // the black streaks every roof down here gets
`}${o.flat ? `
  if (shot(vWP.xz) && abs(normalize(cross(dFdx(vWP), dFdy(vWP))).y) > .95) { vec3 d = texture2D(map, vMapUv).rgb / max(textureLod(map, vec2(.5), 12.).rgb, .01); vec3 p_ = photo(vWP.xz); float l_ = dot(p_, vec3(.3, .55, .15)); p_ = mix(p_, vec3(.29, .285, .27), smoothstep(.27, .12, l_) * .8); p_ *= 1. + .12 * smoothstep(.28, .4, l_); diffuseColor.rgb = p_ * mix(vec3(1.), d, .7) * (.92 + .16 * n); }
  if (abs(normalize(cross(dFdx(vWP), dFdy(vWP))).y) > .95) { vec4 wr = texture2D(uWear, vWP.zx / 19.); float po = texture2D(uNoise, vWP.xz / 14.).r * .7 + texture2D(uNoise, vWP.xz / 5.).g * .3, ring = smoothstep(.46, .62, po) - smoothstep(.62, .78, po) * .5;      // where the rain sits and dries
    vec2 sc = floor(vMapUv * vec2(.41, .29) + .3); float ag = h21(sc + 2.7); diffuseColor.rgb *= mix(vec3(.6, .59, .57), vec3(1.02, 1., .96), ag);      // big roofs get redone a piece at a time, so no two pieces are the same age
    vec2 q = abs(fract(vMapUv * vec2(3.3, .8)) - .5); float pt = step(.86, h21(floor(vMapUv * vec2(3.3, .8)) + 5.)); diffuseColor.rgb *= (1. - ring * .2) * (1. - wr.r * .4) * (1. - pt * .22) * (1. - smoothstep(.485, .5, max(q.x, q.y)) * .25); }` : ""} }`;
    if (o.slab) col += `
{ vec2 id = floor(vMapUv * 2.); float a = h21(id + 3.7), b = h21(id + 19.1); if (abs(normalize(cross(dFdx(vWP), dFdy(vWP))).y) > .9) { diffuseColor.rgb *= .91 + .16 * a; diffuseColor.rgb *= mix(vec3(1.), vec3(.74, .72, .68), step(.93, b)); vec4 w2 = texture2D(uWear, (vWP.zx + uRoam.yx) / 13.); diffuseColor.rgb *= 1. - .3 * w2.r - .35 * w2.g; float st = texture2D(uNoise, (vWP.xz + uRoam) / 4.1).b; diffuseColor.rgb *= 1. - .22 * smoothstep(.55, .75, st); } }`;
    if (!o.road && !o.ground && !o.roof && !o.veh && !o.leaf && !o.ped && !o.folk && !o.water && !o.sign) col += `
{ vec3 gn = floor(inverseTransformDirection(normalize(vNormal), viewMatrix) * 256. + .5) / 256.; if (abs(gn.y) < .5) { vec2 tn = normalize(vec2(-gn.z, gn.x) + 1e-4); float al = dot(vWP.xz, tn), y = max(vWP.y, 0.);
  // big soft blotches, then what the weather does: it runs down from the top of the wall for a couple of meters, and splashes up from the ground
  vec4 b1 = texture2D(uNoise, vec2(al / 27., y / 19. + gn.x)), b2 = texture2D(uNoise, vec2(al / 4.7 + gn.z, y / 3.9)); diffuseColor.rgb *= .9 + .2 * b1.r + .1 * (b2.g - .5);
  if (uHtB.w > .5) { vec2 hu = (vWP.xz - gn.xz * 1.1 - uHtB.xy) / (2. * uHtB.z) + .5; if (min(min(hu.x, hu.y), min(1. - hu.x, 1. - hu.y)) > 0.) { float top = textureLod(uHt, hu, 0.).g - y; if (top > -.3 && top < 9.) { float s1 = texture2D(uNoise, vec2(al * .37, y * .03)).b, s2 = texture2D(uNoise, vec2(al * .083, .3)).r;
    diffuseColor.rgb *= 1. - .34 * smoothstep(.5, .74, s1) * smoothstep(.42, .6, s2) * smoothstep(3.6 * s2 + .6, .2, top); diffuseColor.rgb *= 1. - .22 * smoothstep(.5, .0, top); } } }
  float sp = smoothstep(.75 + b2.r * .9, .0, y); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.6, .54, .45), sp * .7); diffuseColor.rgb *= 1. - .25 * smoothstep(.22, .0, y); } }`;
    if (o.ped) col = "\ndiffuseColor.rgb = vTint;"; if (o.folk) col = o.dye ? "\n{ float w = diffuseColor.a - .8; diffuseColor.rgb *= mix(mix(vTint, 2. * vTop, clamp(w * 5., 0., 1.)), 2. * vLeg, clamp(w * -5., 0., 1.)); diffuseColor.a = 1.; }" : "\ndiffuseColor.rgb *= vTint;";      // dye: the picture's alpha says what's shirt and what's pants (tools/crew/locals.py)
    if (o.leaf) col = `
{ vec3 lf = vCol * .16; if (vLeaf > .5 && vLeaf < 1.5) { vec2 u = vWP.xz * .55 + vWP.y * vec2(.37, .29); vec4 t = textureGrad(map, fract(u) * .42 + vec2(.04, .54), dFdx(u) * .42, dFdy(u) * .42); lf = vCol * (.05 + .3 * t.r * t.a); }      // the inside of the crown, leaves in the shade
  if (vLeaf > 1.5) { vec4 t = texture2D(map, vLU); float lod = log2(max(length(dFdx(vLU)), length(dFdy(vLU))) * 1024. + 1e-4); if (t.a * (1. + max(0., lod) * .16) < .5) discard;      // mips thin the leaves out, this puts them back
    float l = mix(t.r, t.r * .72, smoothstep(.8, .45, t.a)), ao = fract(vLeaf); float hue = fract(vTr * 7.3 + ao * 3.1);
    lf = vCol * (.2 + 1.25 * l * l) * (.16 + .9 * ao * ao) * mix(vec3(.88, .94, .8), vec3(1.14, 1.05, .95), hue); lf = mix(lf, lf * vec3(1.5, 1.05, .6), step(.86, vTr) * .5 * hue); }
  else if (vLeaf < .5) lf = vec3(.16, .125, .095);
  diffuseColor.rgb = lf; }`;
    if (o.lush) col = `
{ vec4 t = texture2D(map, vLU); float lod = log2(max(length(dFdx(vLU)) * 1536., length(dFdy(vLU)) * 1024.) + 1e-4), ao = fract(vLeaf); if (vLeaf > 1.5 && t.a * (1. + max(0., lod) * .16) < .5) discard;
  diffuseColor.rgb = t.rgb * t.rgb * vCol * (.22 + .95 * ao * ao) * (.86 + .28 * vTr); }`;      // these come with their own colors
    if (o.veh) col = `
vec3 lit = vec3(0.); ${o.car ? "float kD = 0., hD = 0., mD = 0., body = 0.; vec3 nD = vec3(0.); " : ""}float P = floor(vPart + .5); float burnt = smoothstep(.96, 1., vSt.w);
${o.inst && !o.calm ? "if (vDr > 2. && (P == 1. || P == 22. || abs(vSm.x - 7.) < .1 || !gl_FrontFacing)) discard;      // you're sitting in this one, cockpit.js draws its own glass, wipers and seats\n" : ""}${o.inst ? "if (!gl_FrontFacing && P != 15.) P = 2.;      // the inside of the body, behind the windows\n" : ""}{ vec3 c = vCol;
  if (P == 0. || P == 9. || P == 11. || P == 12.) { c = min(c, vec3(.62)); if (P == 9.) c = vec3(.6, .6, .585); if (P == 11.) c = vec3(.62, .36, .025); if (P == 12.) c = vec3(.02, .021, .025);
    ${o.prop ? "if (vWear.y < .01) { float ny = clamp(inverseTransformDirection(normalize(vNormal), viewMatrix).y, 0., 1.); c *= mix(.62, 1.05, smoothstep(.1, .97, ny)); }" : `{ float ny = clamp(inverseTransformDirection(normalize(vNormal), viewMatrix).y, 0., 1.); c *= mix(.42, 1.05, smoothstep(.15, .97, ny)); }
    vec2 f = abs(vSm - floor(vSm + .5)) / max(fwidth(vSm), vec2(1e-5)); c *= 1. - .72 * (1. - smoothstep(.35, 1.1, min(f.x, f.y))); c *= .9 + .16 * texture2D(uNoise, vWP.xz / 3.).b;
    if (vSm.x != .5 && vSm.y > .5) { float k = vSm.y - .76; c *= 1. + .16 * smoothstep(.0, .012, k) * smoothstep(.07, .02, k) - .2 * smoothstep(.0, -.012, k) * smoothstep(-.06, -.02, k); }`} }      // panel gaps, about a pixel wide however far up you are
  else if (P == 1.) { c = vec3(.018, .024, .03); if (vSm.x > 9.5 && vSm.x < 19.5) c = mix(vec3(.045, .044, .042), c, smoothstep(.3, .42, vSm.x - 10.)); } else if (P == 2.) c = vec3(.022); else if (P == 3.) c = vec3(.66, .67, .66); else if (P == 4.) c = vec3(.32, .012, .012);
  else if (P == 5.) c = vec3(.5, .02, .02); else if (P == 6.) c = vec3(.02, .05, .6); else if (P == 7.) c = vec3(.62, .63, .65); else if (P == 8.) c = vec3(.07, .072, .076);
 else if (P == 10.) c = vec3(.2, .13, .08);
  else if (P == 13.) { c = min(c, vec3(.5)) * (.82 + .5 * texture2D(uNoise, (vWP.xz + vWP.y) / 1.7).r) + .004; }      // bedliner
  else if (P == 14.) c = vec3(.62, .1, .018) * (.85 + .3 * texture2D(uNoise, (vWP.xz + vWP.y) / 1.7).r);
  else if (P == 15.) { c = vec3(.03); vec2 e = vec2(vSm.x * 14. + vSm.y * 26., vSm.x * 14. - vSm.y * 26.), w = fwidth(e); vec2 q = abs(fract(e) - .5); if (max(w.x, w.y) < .45 && max(q.x, q.y) < .39) ${o.calm ? "c = vec3(.03)" : "discard"}; }      // expanded metal
  else if (P == 16.) c = vec3(.4, .405, .415);
  else if (P == 17.) c = vec3(.6, .19, .015);
  else if (P == 18.) c = vec3(.5, .52, .54);
  else if (P == 19.) c = vec3(.14, .006, .007);
  else if (P == 20.) c = vec3(.045, .046, .05);
  else if (P == 22.) c = vec3(.02);
  else if (P > 99.) { float k = P > 79999. ? P - 80000. : P > 39999. ? P - 40000. : P - 100.; c = vec3(floor(k / 1024.), floor(mod(k, 1024.) / 32.), mod(k, 32.)) / 31.; c *= c; lit = P > 39999. ? c : vec3(0.); if (P > 79999.) c = vec3(.05, .055, .06); }
  ${o.car ? `
  bool loose = vBent.x < -.5; body = P == 0. || P == 9. || P == 11. || P == 12. ? 1. : 0.;
  { float f = clamp(1. - (vOP.z - uCar.x) / 1.5, 0., 1.), r = clamp(1. - (uCar.y - vOP.z) / 1.3, 0., 1.), z = (vOP.z - uBay.y - .7) / .95, y = (vOP.y - .6) / .42; kD = loose ? min(.55, vSt.w * 2.2) : max(max(vBent.x * f, vBent.y * r), (vOP.x < 0. ? vBent.z : vBent.w) * exp(-z * z - y * y) * smoothstep(.3, .6, abs(vOP.x))); }
  if (kD > .02 && vOff < .5) { vec2 u = vec2(vOP.x + vOP.y * .6, vOP.z + vOP.y * .8); float n1 = texture2D(uNoise, u * .13).r, n2 = texture2D(uNoise, u * .17 + .4).g, a = abs(fract(u.y * 1.7 + u.x * .5 + n1 * 2.2) * 2. - 1.), b = abs(fract(u.x * 1.9 - u.y * .9 + n2 * 2.4) * 2. - 1.), n3 = texture2D(uNoise, u * .8).b; hD = (a * .05 + b * .03 + n3 * .004) * kD * (P == 1. ? 0. : body > .5 ? 1. : .5);
    // paint goes where the metal folded and where something dragged down it. gray primer first, then steel
    float rub = texture2D(uNoise, vec2(vOP.y * 1.9 + vOP.x * .5, vOP.z * .16 + vOP.x * .3)).b, bare = max(smoothstep(.95, .99, a), smoothstep(.96, .995, b)) * smoothstep(.5, .58, n3) * smoothstep(.25, .6, kD) + smoothstep(.64, .74, rub) * smoothstep(.3, .8, kD); bare = min(1., bare) * body;
    c = mix(c, vec3(.17, .17, .165), bare * .85); c = mix(c, vec3(.3, .3, .31), smoothstep(.75, 1., bare) * .5); c *= 1. - .3 * smoothstep(.1, .7, kD) * texture2D(uNoise, u * .9).r * body; }
  if (P == 1. && vSm.x > 9.5 && vSm.x < 19.5 && !loose && vBent.x > .5) { vec2 q = vec2(vSm.y - .22, (vSm.x - 10.5) * .8); float r = length(q), a = atan(q.y, q.x), n = texture2D(uNoise, q * .7).r - .5, w = fwidth(r) + .0015, k = a * 2.07 + n * .7, l = abs(fract(k) - .5) / 2.07 * r, g = abs(fract(r * 7. + n * 2. + floor(k + .5) * .37) - .5) / 7.;      // a star in the windshield
    c = mix(c, vec3(.42, .45, .46), max(smoothstep(w, w * .2, l), smoothstep(w, w * .2, g) * step(r, .3) * .6) * smoothstep(.25 + .45 * vBent.x, .05, r) * .6); }
  if (vOff > .5) {
    vec3 D = normalize(vOP - vCO); nD = vec3(0., 1., 0.); mD = 0.; vec3 h = vOP; float sh = 1.;
    if (vOff > 2.5 && vOff < 4.5) {                                   // looking down in the hood or the trunk
      bool boot = vOff > 3.5; vec4 B = boot ? uBoot : uBay; float len = B.y - B.x, dn = max(.12, -D.y), at = 0.; vec2 dir = D.xz / dn, q0 = vec2(vOP.x, vOP.z - B.x), q = q0, m = vec2(0.); float wall = 0., go = min(.027, .04 / max(length(dir), .01));
      for (int i = 0; i < 40; i++) { at += go; q = q0 + dir * at; if (abs(q.x) > uCar.z || q.y < 0. || q.y > len) { wall = 1.; break; } m = under(q, boot, len); if (at >= m.x) { float lo = at - go, hi = at; for (int j = 0; j < 5; j++) { float md = (lo + hi) * .5; vec2 t = under(q0 + dir * md, boot, len); if (md >= t.x) { hi = md; m = t; } else lo = md; } at = hi; q = q0 + dir * at; break; } }
      if (wall > .5) { m = vec2(at, 6.); nD = abs(q.x) > uCar.z ? vec3(-sign(q.x), .3, 0.) : vec3(0., .3, q.y < 0. ? 1. : -1.); }
      else { float e = .012; vec2 g = vec2(under(q + vec2(e, 0.), boot, len).x - under(q - vec2(e, 0.), boot, len).x, under(q + vec2(0., e), boot, len).x - under(q - vec2(0., e), boot, len).x); g = clamp(g / (2. * e), -1.5, 1.5); nD = vec3(g.x, 1., g.y); }
      float k = m.y; c = k < .5 ? vec3(.012) : k < 1.5 ? vec3(.022) : k < 2.5 ? vec3(.17, .165, .155) : k < 3.5 ? vec3(.3) : k < 4.5 ? vec3(.055, .057, .06) : k < 5.5 ? vec3(.3, .03, .02) : k < 6.5 ? vCol * .22 + .008 : vec3(.36, .37, .33); mD = k > 1.5 && k < 3.5 ? .6 : 0.;
      if (k > 1.5 && k < 2.5 && q.y < .04) c *= .6 + .4 * step(.5, fract(q.x * 60.)); sh = mix(1., .22, clamp(at / .45, 0., 1.)); vec2 ed = vec2(uCar.z - abs(vOP.x), min(vOP.z - B.x, B.y - vOP.z)); sh *= .45 + .55 * smoothstep(0., .16, min(ed.x, ed.y)); if (min(ed.x, ed.y) < .022) { c = vec3(.012); sh = 1.; nD = vec3(0., 1., 0.); mD = 0.; }      // the rubber around the edge
      c *= .75 + .5 * texture2D(uNoise, q * 1.7).g;                   // grease
    } else if (vOff > 4.5) {                                          // no door: a seat, a sill, the dark
      float z = vOP.z - uBay.y - .14, y = vOP.y; c = vec3(.012); float seat = max(smoothstep(.02, -.02, bx(vec2(z, y), vec2(.6, .47), vec2(.24, .07)) - .03), smoothstep(.02, -.02, bx(vec2(z - (y - .5) * .25, y), vec2(.86, .72), vec2(.06, .22)) - .03)); c = mix(c, vec3(.07, .064, .056), seat); c = mix(c, vec3(.03), smoothstep(.02, -.02, bx(vec2(z, y), vec2(.1, .72), vec2(.13, .07)) - .02)); if (y < .37) c = vCol * .3; nD = vec3(sign(vOP.x), .3, 0.);
    } else {                                                          // no bumper: a crash bar on two brackets with the radiator behind it
      float y = vOP.y / uCar.w; c = vec3(.014); if (y < .53 && y > .2 && abs(vOP.x) < uCar.z * .8) c = vec3(.03) * (.5 + step(.5, fract(vOP.x * 45.))); if (vOff > 1.5 && y < .53) c = vCol * .2 + .01; if (y > .36 && y < .47) { c = vec3(.2, .2, .205); mD = .6; } if (abs(abs(vOP.x) - uCar.z * .72) < .045 && y < .5) c = vec3(.09, .06, .045); if (y > .53) c = vCol * .3; nD = vec3(0., .35, vOff < 1.5 ? -1. : 1.); nD.y += y > .36 && y < .47 ? (y - .415) * 14. : 0.;
      c *= .7 + .6 * texture2D(uNoise, vOP.xy * 1.3).g; }
    c *= sh;
  }` : ""}
  ${o.open ? "if (abs(vSm.x - 7.) < .1) c *= " + (o.soft ? "mix(.5, 1., clamp(-vSt.z, 0., 1.))" : ".5") + ";      // it's dim in there\n" : ""}${o.prop ? `{ vec4 n = texture2D(uNoise, vec2(vLP.x + vLP.z, vLP.y * .6 + vLP.x * .3) * .55); float d = 1. - vWear.w, g = smoothstep(.75 - d * .75, 1.05 - d * .45, n.g * .6 + n.b * .4); c *= .88 + .24 * n.r; c = mix(c, c * .45 + vec3(.05, .041, .03), g * min(1., d * 1.3)); c *= 1. - vWear.x; }      // dirt where dirt goes, and how much sky this corner gets
  ` : ""}diffuseColor.rgb = mix(c, vec3(.016, .014, .013), burnt); }`;
    if (o.kit) col += "\nif (max(vColor.r, max(vColor.g, vColor.b)) > 3.) diffuseColor.rgb *= .3;";      // neon. paint in the day, light at night
    if (o.lush) f = f.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;");      // light comes through a leaf, so both sides get it
    if (col) f = f.replace("#include <color_fragment>", "#include <color_fragment>" + col);
    // ---------------------------------------------------------------- roughness and metal
    let rough = "";
    if (o.veh) rough = "\nroughnessFactor = P == 1. ? .06 : P == 0. || P == 9. || P == 11. || P == 12. ? .3 : P == 7. ? .2 : P == 2. || P == 13. ? .9 : P == 14. ? .7 : P == 16. || P == 20. ? .34 : P > 16.5 && P < 19.5 || P == 3. || P == 4. ? .12 : P > 99. ? .74 : .5; " + (o.prop ? "if (vWear.y > .01) roughnessFactor = vWear.y; else if (P == 0. || P == 9. || P == 11.) roughnessFactor = .5; roughnessFactor = min(1., roughnessFactor + vWear.x * .4); " : "") + "roughnessFactor = mix(roughnessFactor, .95, burnt);" + (o.car ? " if (vOff > .5) roughnessFactor = mD > 0. ? .42 : .8; else roughnessFactor = mix(roughnessFactor, .62, smoothstep(.1, .8, kD) * body);" : "");
    if (mask) rough = `
vec3 wm = texture2D(uMask, vMapUv).rgb; float win = wm.r; roughnessFactor = mix(roughnessFactor, .1, win);${o.kit ? "" : " wm.g = win; wm.b = 0.;"}`;
    if (o.road || o.ground) rough = `
float pud = 0.;${o.lane ? " diffuseColor.rgb *= 1. - .5 * wat; roughnessFactor = mix(mix(roughnessFactor, .6, tarW), .06, wat);" : ""}
if (uWet > .01) { float n = texture2D(uNoise, (vWP.xz + uRoam) / 37.).r * .65 + texture2D(uNoise, (vWP.xz + uRoam) / 9.).g * .35;
  ${o.lane ? "n += rut * .035 + gut * .1 + wat * .3;" : ""} pud = smoothstep(.60 - .16 * uWet, .66 - .1 * uWet, n) * uWet ${o.ground ? "* mix(.95, .15, vegW)" : ""};
  diffuseColor.rgb *= 1. - mix(.42, .3, uNight) * uWet - .2 * pud; roughnessFactor = mix(mix(roughnessFactor, ${o.ground ? "mix(.38, .8, vegW)" : ".34"}, uWet), .05 + .25 * uNight, pud); }`;
    if (rough) f = f.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>" + rough);
    if (o.veh) f = f.replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = P == 7. ? .95 : P == 16. ? .7 : P == 20. || P == 18. ? .5 : P == 0. || P == 12. ? .35 : .0;" + (o.prop ? " if (vWear.y > .01) metalnessFactor = vWear.z; else if (P == 0.) metalnessFactor = .12;" : "") + (o.car ? " if (vOff > .5) metalnessFactor = mD;" : ""));
    if (o.car) f = f.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
if (vOff > .5) { vec3 ax = normalize(vAx), up = vec3(0., 1., 0.); normal = normalize(mat3(viewMatrix) * (ax * nD.x + up * nD.y + cross(ax, up) * nD.z)); }
else if (hD > 0.) { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1); vec3 g = sign(dt) * (dFdx(hD) * r1 + dFdy(hD) * r2); float l = length(g) / max(abs(dt), 1e-9); g *= min(1., .55 / max(l, 1e-4)); normal = normalize(abs(dt) * normal - g); }`);
    // puddles sit flat, and rain rings run across them
    if (o.road || o.ground) f = f.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
if (uWet > .01) { vec3 up = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); vec2 rr = vec2(0.);
  if (uRain > .05) for (int i = 0; i < 2; i++) { vec2 g = vWP.xz * (1.6 + float(i) * .7), id = floor(g), q = fract(g) - .5; float h = h21(id + float(i) * 17.), t = fract(uT * 1.4 + h); float d = length(q + (h - .5) * .4); rr += normalize(q + .001) * sin((d - t * .5) * 50.) * smoothstep(.09, .0, abs(d - t * .5)) * (1. - t) * uRain; }
  normal = normalize(mix(normal, up, max(pud, uWet * .5)) + (viewMatrix * vec4(rr.x, 0., rr.y, 0.)).xyz * .22 * (pud + .25)); }`);
    if (o.water) f = f.replace("#include <normal_fragment_maps>", `
{ vec2 p = vWP.xz; vec3 a = texture2D(normalMap, p / 19. + uT * vec2(.012, .018)).xyz * 2. - 1., b = texture2D(normalMap, p / 7. - uT * vec2(.03, .014)).xyz * 2. - 1.;
  vec2 n = (a.xy + b.xy * .7) * (.42 + uRain * .5); normal = normalize((viewMatrix * vec4(n.x, 1., n.y, 0.)).xyz);
  float m = texture2D(uNoise, p / 210.).r; diffuseColor.rgb = mix(vec3(.034, .05, .036), vec3(.085, .075, .042), m) ; }`);
    // ---------------------------------------------------------------- light map, windows, lamps
    let glow = `
float sky0; { vec3 wn = inverseTransformDirection(normalize(vNormal), viewMatrix); float sk = sky0 = skyAt(vWP + wn * 1.2); sk *= mix(.72, 1., uNight); reflectedLight.indirectDiffuse *= sk; reflectedLight.indirectSpecular *= sk; reflectedLight.directDiffuse *= .82 + .18 * sk;${o.ground ? " { float g = uNight * (1. - vegW) * .45; reflectedLight.indirectDiffuse *= 1. - g; reflectedLight.directDiffuse *= 1. - g; }" : ""}
  float side = 1. - smoothstep(.2, .7, abs(wn.y)); reflectedLight.indirectDiffuse += diffuseColor.rgb * uSunL * vec3(1., .93, .8) * side * exp(-max(0., vWP.y) * .16) * .055;      // sun off the ground, up the walls
  vec2 uv = (vWP.xz + wn.xz * .9 - uLMc.xy) / (2. * uLMc.z) + .5;
  // most of the day there's nothing in the light map. one look at it says whether any of this is worth doing
  vec3 L = uLit > .5 && uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1. ? textureLod(uLM, uv, 0.).rgb : vec3(-1.);
  if (L.r >= 0. && (uNight > .001 || L.r + L.g + L.b > .004)) {
    // uLD says where the light at this spot comes from: how far over to the lamp and how high it is, averaged over every lamp that reaches here
    vec4 D = textureLod(uLD, uv, 0.); vec3 to = vec3(D.xyz / max(D.w, 1e-4)).xzy, wp = inverseTransformDirection(normal, viewMatrix); float y = max(0., vWP.y - uFocus.y);
    vec3 tl = to + vec3(wn.x * .9, .02 - y, wn.z * .9); float g2 = dot(to, to), r2 = dot(tl, tl), tu = max(to.y * inversesqrt(g2 + 1e-4), .45); vec3 l = tl * inversesqrt(r2 + 1e-4);
    ${o.road || o.ground ? `L = tame(L * exp(-max(0., vWP.y - uFocus.y - 1.5) * .4)) * .85; float wt = clamp(1. + dot(wp - wn, l) / max(l.y, .3) * .8, .35, 1.9);
    totalEmissiveRadiance += (diffuseColor.rgb + .012 + .045 * uWet) * L * mix(wt, 1., uWet * .7) * (1. + .6 * uWet);      // wet or not, you still have to see the road
    if (uWet > .01) { vec3 v = normalize(uCam - vWP), hv = normalize(l + v), n = normalize(mix(wp, wn, .3)); float hl = max(dot(n, hv), 0.); totalEmissiveRadiance += L * uWet * uMirK.x * pow(hl, 12.) * (.12 + .1 * pud) * smoothstep(1.5, 5., to.y) * (.35 + .65 * smoothstep(.6, .1, v.y)); }      // wet pavement shines toward you under a lamp` : `
    L *= exp(-max(0., y - to.y) / (.5 + .13 * length(to.xz))) * clamp((g2 + 2.) / (r2 + 2.), .3, 2.2);      // nothing much goes up past the lamp, and closer to it is brighter
    float nl = dot(wp, l), wt = ${o.leaf ? ".3 + .5 * abs(nl)" : "max(nl, 0.)"}; ${o.car ? "L = tame(L) * (min(wt / max(tu, .7), 1.25) * .7 + .03);      // tame it first, then shade it. the other way around every panel comes out the same and the car goes flat" : "L = tame(L * (min(wt / tu, 1.7) + .06));"}
    vec3 B = spill(vWP.xz + wn.xz * 5., 9.) * (.5 - .5 * wn.y) * exp(-y * .12) * .3;
    ${o.car ? "vec3 E = (diffuseColor.rgb * (P == 7. ? .35 : 1.) + .012) * (L + B); totalEmissiveRadiance += E / (1. + .9 * max(E.r, max(E.g, E.b)));      // white paint and chrome under a street light, not a light of their own" : "totalEmissiveRadiance += (diffuseColor.rgb + .008) * (L + B);"}`}
    ${o.car ? `
    // a car at night is mostly what it reflects: lit up road down low, a glowing strip at the horizon with the lights in it, lamps overhead, dark sky. they slide as you move
    // paint, glass and chrome are sharp. bedliner, rubber and trim get the same thing smeared into a sheen
    if (vOff < .5 && P < 99.) { vec3 v = normalize(uCam - vWP), rw = reflect(-v, wp); float sh = P < 1.5 || P == 7. || P == 9. || P == 11. || P == 12. || P == 16. || P == 18. ? 1. : 0., fr = pow(1. - clamp(dot(v, wp), 0., 1.), 4.), F = (P == 7. ? .55 : P == 16. || P == 18. ? .4 : sh > .5 ? .06 : .035) + (sh > .5 ? .75 : .22) * fr;
      vec3 near_ = spill(vWP.xz + rw.xz * 6., 22.) + uFog * uNight * 2.5, gnd = spill(vWP.xz + rw.xz * min(10., y / max(-rw.y, .08)), mix(7., 2.5, sh)) * .3;
      vec2 st = rw.xz / (abs(rw.y) + .3); float n = texture2D(uNoise, st * .23 + vWP.xz * .011).r, m = texture2D(uNoise, st.yx * .61 - vWP.zx * .017).g, band = exp(-sq((rw.y - .1) / mix(.4, .16, sh))), dots = smoothstep(.6, .72, n * .55 + m * .45) * smoothstep(.0, .15, rw.y) * smoothstep(.95, .5, rw.y);
      vec3 sky_ = near_ * (band * .5 + .05 + dots * sh * 1.6); vec3 hv = normalize(l + v); float hl = max(dot(wp, hv), 0.) * step(0., nl), sp = sh > .5 ? pow(hl, 160.) * .55 : pow(hl, 9.) * .045;
      vec3 rf = mix(gnd, sky_, smoothstep(-.06, .06, rw.y)) * F; rf /= 1. + 2.5 * max(rf.r, max(rf.g, rf.b));      // a black car has to stay black with somebody's brights on it
      totalEmissiveRadiance += (rf + tame(textureLod(uLM, uv, 0.).rgb) * sp) * (1. - burnt * .8) * (1. - .5 * kD); totalEmissiveRadiance += vec3(.034, .037, .046) * uNight * (.1 + .3 * max(wp.y, 0.) + .9 * fr) * (sh > .5 ? 1. : .7);      // a little glow off the sky, so a dark car on a dark street still has a shape
      }` : ""}
    ${o.road || o.ground ? "totalEmissiveRadiance += L * L * .05 * (uWet * .45 + pud * 1.7) * (.75 + .5 * texture2D(uNoise, vWP.xz / 2.7).b) * (1. - uMirK.x);" : ""}
  } ${o.road || o.ground ? `
  // a wet street shows you everything standing on it, upside down. render3d.js draws that picture, this lays it on the road. standing water is a mirror, wet pavement smears it toward you
  if (uMirK.x > .0 && uWet > .01) { vec4 q = uMirM * vec4(vWP.x, uMirK.w, vWP.z, 1.); vec2 mu = q.xy / q.w; vec3 up = inverseTransformDirection(normal, viewMatrix), v = normalize(uCam - vWP); float c = clamp(v.y, 0., 1.), rf = 1. - pud * .85;
    float F = (.07 + .93 * pow(1. - c, 4.)) * mix(uWet * ${o.ground ? "mix(.4, .06, vegW)" : ".5"}, 1., pud) * uMirK.x * smoothstep(1.2, .3, abs(vWP.y - uMirK.w)) * smoothstep(.3, .7, up.y); vec3 R = vec3(0.);
    if (F > .012) {      // grass and dry spots barely shine, so they don't pay for it
    vec2 ax = mix(normalize(mu - .5 + 1e-4) * .02, vec2(0., .1 + .3 * c), uMirK.y) * rf; mu += vec2(up.x, up.z) * .05 * (1. - uMirK.y * .4); float ld = uMirK.z + rf * (2. + 1.2 * c * uMirK.y), j = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) * .3, tn = uMirK.z < 1. ? 4. : 6.;      // four looks on a phone, six on a computer
    for (int n = 0; n < 6; n++) { float i = float(n); if (i >= tn) break; float k = (i + .5 + j) / tn * 2. - 1.; vec3 t = textureLod(uMir, mu + ax * k, ld).rgb; R += t * (1. - k * k * .8) * 1.38 / tn; } }
    reflectedLight.indirectSpecular *= 1. - uMirK.x * uWet; totalEmissiveRadiance = totalEmissiveRadiance * (1. - F * .6) + R * F; }` : ""} }`;
    // windows. there's a room behind the glass: a box in the wall, and we work out which side of it your line of sight hits.
    // then the street reflects in the glass on top of it, more the flatter you look at it
    if (mask) glow += `
if (win > .02) { vec2 id = floor(vMapUv); float r = h21(id + .37), r2 = h21(id + 9.1); ${o.kit ? "vec2 kc = floor(fract(vMapUv) * 4.); r = max(r, step(2.5, kc.x) * step(2.5, kc.y) * step(.25, r)); id += kc; " : ""}
  vec3 wn = inverseTransformDirection(normalize(vNormal), viewMatrix); float sk = sky0; vec3 N = normalize(floor(vec3(wn.x, 0., wn.z) * 128. + .5) + 1e-3), V = normalize(vWP - uCam); vec2 T = vec2(-N.z, N.x); vec3 d = vec3(dot(V.xz, T), V.y, max(.04, -dot(V, N)));
  float shop = step(.5, wm.b), kind = floor(vMapUv.x / 16. + .001) * shop, W = mix(3.6, 14.2, shop), D = mix(3.4, 7., shop), F = 3.2, al = dot(vWP.xz, T), y = vWP.y + .02; vec2 rm = vec2(floor(al / W), floor(y / F)); vec3 o_ = vec3(al - rm.x * W, y - rm.y * F, 0.);
  float sd = floor(T.x * 9. + .5) + floor(T.y * 5. + .5) * 3.; rm = mod(rm + vec2(sd, 0.), 97.); float q1 = h21(rm + .31), q2 = h21(rm + 31.7), on = max(step(mix(.6, .3, shop), q1) * smoothstep(0., .1, uNight - .1 - .6 * fract(q1 * 9.7 + q2)), shop * step(.2, q1) * .24);      // stores leave the lights on all day
 
  vec3 lampC = mix(vec3(1.5, .92, .46), vec3(1.05, 1.12, 1.1), step(mix(.8, .45, shop), q2)); vec3 amb = dot(uFog, vec3(.42)) * vec3(1., .98, .93) * (1. - uNight), refl;
  vec3 tt = vec3(((d.x > 0. ? W : 0.) - o_.x) / (abs(d.x) < 1e-3 ? 1e-3 : d.x), ((d.y > 0. ? F - .3 : 0.) - o_.y) / (abs(d.y) < 1e-3 ? 1e-3 : d.y), D / d.z); tt.xy = max(tt.xy, 0.); float t = min(tt.x, min(tt.y, tt.z)); vec3 h = o_ + d * t;
  vec3 wall_ = mix(mix(vec3(.5, .46, .38), vec3(.36, .42, .44), q2), mix(vec3(.5, .47, .42), vec3(.3, .36, .38), q2), shop), c = wall_;
  if (t == tt.y) c = d.y > 0. ? vec3(.6) + step(.5, fract(h.z * .55)) * step(abs(fract(h.x * .5) - .5), .2) * shop * (.6 + 2. * on) : mix(vec3(.2, .13, .08), vec3(.3, .29, .27), shop);
  else if (t == tt.z) { float k = fract(h.x * .37 + q1); c *= mix(1., .35, step(abs(k - .5), .13) * step(h.y, 2.05) * (1. - shop)); c = mix(c, vec3(.13, .1, .08) + .3 * vec3(q2, .4, q1), step(abs(fract(h.x * .29 + q2) - .5), .16) * step(abs(h.y - 1.65), .32) * (1. - shop)); }
  // what's in there depends on what kind of place it is: 1 somewhere to eat, 2 clothes, 3 an office, 4 closed down, 5 washers. shelves in the rest, a couch or a table in the houses
  float nr = keen(vWP); vec3 bare = c; vec3 h0 = h;
  if (nr > 0.) { if (kind > .5 && t != tt.y) { vec3 pc = q2 < .25 ? vec3(.3, .1, .08) : q2 < .5 ? vec3(.13, .23, .25) : q2 < .75 ? vec3(.4, .31, .17) : vec3(.2, .25, .17); if (kind < 1.5) c = mix(c, pc, step(h.y, 1.15)); else if (kind < 2.5) c = mix(c, pc, .5 * step(1.9, h.y)); else if (kind < 3.5) c = vec3(.56, .56, .53);
    float fr_ = step(abs(fract(h.x * .31 + h.z * .31 + q1) - .5), .15) * step(abs(h.y - 1.85), .34); if (kind < 3.5) c = mix(c, .1 + .5 * vec3(q1, q2, fract(q1 * 7.)), fr_); }
  if (kind < 3.5 || kind > 4.5) for (int i = 0; i < 2; i++) { float z = (float(i) * 2.3 + 1.1 + q2 * .8) * mix(.8, 1., shop), s = z / d.z; if (s < t) { vec3 p = o_ + d * s; float hh = mix(.85, 1.25 + .5 * float(i), shop) - .1 * q1, gap = step(mix(.35, .16, shop), abs(fract(p.x / mix(2.9, 3.2, shop) + q1 + float(i) * .37) - .5) * 2.);
    if (kind > .5) { float px = p.x + float(i) * 1.1 + q1 * 2., f = fract(px / 2.2), k = h21(mod(vec2(floor(px / 2.2), float(i) * 7.), 61.) + q2), hit = 0.; vec3 g = c;
      if (kind < 1.5) { hit = max(step(abs(f - .5), .3) * step(abs(p.y - .76), .035), max(step(abs(f - .5), .02) * step(p.y, .74), step(.36, abs(f - .5)) * step(abs(f - .5), .47) * step(p.y, .98) * step(.42, p.y))); g = p.y > .7 && p.y < .8 ? vec3(.42, .3, .18) : mix(vec3(.34, .08, .06), vec3(.12, .12, .12), step(.5, q2)); if (p.y > 2. && p.y < 2.24 && abs(f - .5) < .09) { hit = 1.; g = vec3(1.6, 1.1, .6) * (.3 + on); } }
      else if (kind < 2.5) { float s2 = floor(px * 9.), k2 = h21(mod(vec2(s2, float(i) * 5. + 3.), 61.) + q1); hit = step(abs(f - .5), .4) * step(.55 + .22 * k2, p.y) * step(p.y, 1.42); g = p.y > 1.37 ? vec3(.3) : mix(vec3(.05 + .4 * k2), .06 + .4 * vec3(k2, fract(k2 * 5.3), fract(k2 * 9.7)), .45) * (.75 + .25 * step(.18, fract(px * 9.))); }
      else if (kind < 3.5) { hit = step(abs(f - .5), .36) * step(p.y, .76) * step(.3, k); g = p.y > .7 ? vec3(.4, .3, .2) : vec3(.26, .22, .18); if (k > .5 && abs(f - .55) < .12 && abs(p.y - 1.) < .16) { hit = 1.; g = vec3(.05, .06, .08); } }
      else { float m = fract(px / .74); hit = step(p.y, 1.05 + float(i) * .9) * step(.03, m); g = vec3(.62, .64, .64); float r_ = length(vec2((m - .5) * .74, fract(p.y / .98) * .98 - .5)); g = r_ < .2 ? vec3(.06, .08, .1) : r_ < .25 ? vec3(.4, .42, .44) : g; }
      if (p.y > 0. && hit > .5) { c = g; h = p; t = s; break; } }
    else if (p.y > 0. && p.y < hh && gap > .5) { float cx = floor(p.x * 5.5), cy = floor(p.y * 2.6), k = h21(mod(vec2(cx, cy * 3. + float(i) * 9.), 61.) + q1), ck = fract(k * 9.1), px = smoothstep(.25, .9, fwidth(al) * 5.5); vec3 g = ck < .3 ? vec3(.5, .13, .09) : ck < .5 ? vec3(.62, .55, .42) : ck < .68 ? vec3(.12, .22, .36) : ck < .82 ? vec3(.6, .42, .1) : vec3(.16, .3, .15); g = mix(vec3(.36, .3, .23), g * (.7 + .6 * k), .8 * (1. - px)) * mix(step(.12, fract(p.y * 2.6)) * step(fract(p.y * 2.6), .55 + k * .4), .55, px); c = mix(mix(vec3(.17, .13, .1), vec3(.2, .24, .3), q2) * (.8 + .3 * step(hh * .55, p.y)), g + .03, shop); h = p; t = s; break; } } } c = mix(bare, c, nr); h.z = mix(h0.z, h.z, nr); }
  float far_ = exp(-h.z * mix(.5, .26, shop)); vec3 room = c * amb * far_ * mix(.55, .75, shop) + c * lampC * on * (.5 + .5 * smoothstep(D, 0., h.z)) * mix(${o.kit ? "1.15" : "2.6"}, 1.25, shop) * (.6 + .6 * q2) + c * amb * shop * .12;
  // paper on the inside of the glass where somebody went out of business, and a poster or two on the ones that didn't
  if (shop > .5 && nr > 0.) { vec2 cu = fract(vMapUv * 4.); float ph = h21(id + 4.4); if (kind > 3.5 && kind < 4.5) { float cr = texture2D(uNoise, vMapUv * vec2(1.7, 1.1) + r).r; room = mix(room, vec3(.42, .34, .23) * (.75 + .5 * cr) * (amb * .8 + lampC * on * .3), step(.16, abs(cu.y - .98 + cr * .3)) * step(cu.y, .72 + .2 * sin(floor(cu.x * 4.) * 9. + r * 9.))); }
    vec2 pq = (cu - vec2(.2 + .5 * r2, .42 + .2 * ph)) / vec2(.065, .105); if (kind < 3.5 && ph > .62 && max(abs(pq.x), abs(pq.y)) < 1.) { vec3 pc = r < .3 ? vec3(.34, .07, .05) : r < .55 ? vec3(.42, .34, .12) : r < .8 ? vec3(.42, .42, .38) : vec3(.07, .13, .24); room = (abs(pq.y - .35) < .2 && abs(pq.x) < .75 || abs(pq.y + .3) < .08 && abs(pq.x) < .6 ? vec3(.55) - pc * .7 : pc) * (amb * 1.1 + lampC * on * .35 + uSunL * .06 * sk); } }
  vec3 R = reflect(V, N); float az = atan(R.z, R.x), sil = .1 + .13 * texture2D(uNoise, vec2(az * .21, .13)).r + .12 * step(.52, texture2D(uNoise, vec2(floor(az * 9.) * .073, .6)).g), up = R.y + .02 * (r - .5) + .05;
  float cl = texture2D(uNoise, R.xz / (max(R.y, 0.) + .25) * .11 + vWP.xz * .002).r; refl = mix(mix(uFog, uTopC, smoothstep(.05, .6, up)), uFog * 1.15 + uSunL * .05, smoothstep(.5, .68, cl) * .7); refl = mix(refl, uFog * vec3(.2, .22, .19) + uSunL * .012, smoothstep(sil + .015, sil - .015, up));
  float fr = .16 + .84 * pow(1. - clamp(-dot(V, N), 0., 1.), 4.); ${o.kit ? "" : "fr = mix(fr, 1., .28);"}
  vec3 curt = diffuseColor.rgb * lampC * on * .55; reflectedLight.directDiffuse *= 1. - wm.g; reflectedLight.indirectDiffuse *= 1. - wm.g; totalEmissiveRadiance *= 1. - .8 * wm.g;
  vec3 g_ = mix(curt, room, wm.g); totalEmissiveRadiance += win * (g_ * (1. - fr) + refl * fr * (1. - uNight * .85) * sk); if (wm.g > .5) { reflectedLight.directSpecular *= .6; reflectedLight.indirectSpecular *= .0; } }`;
    if (o.veh) glow += `
{ float on = vSt.x, bl = vSt.z;
  if (P < 1.5 || P == 9. || P == 11. || P == 12.) { vec3 rw = reflect(normalize(vWP - uCam), inverseTransformDirection(normal, viewMatrix)); float cl = texture2D(uNoise, rw.xz * .42 + vWP.xz * .006).r, gl = P == 1. ? ${o.clear ? ".45" : "1."} : .3;      // sky and clouds sliding over the glass
    totalEmissiveRadiance += uFog * (1. - uNight * .9) * gl * (.015 + .12 * smoothstep(.44, .6, cl)) * (1. - burnt); }
  if (P == 3.) totalEmissiveRadiance += vec3(5., 4.6, 3.6) * on;
  if (P == 4.) totalEmissiveRadiance += vec3(3., .035, .015) * (on * .24 + vSt.y * 2.3);
  if (P == 17.) totalEmissiveRadiance += vec3(4., 1.3, .05) * vSt.y;
  if (P == 5.) totalEmissiveRadiance += vec3(9., .1, .1) * step(.5, bl) * step(0., sin(uT * 17.));
  if (P == 6.) totalEmissiveRadiance += vec3(.1, .6, 10.) * step(.5, bl) * step(0., -sin(uT * 17.)); }`;
    if (o.kit) glow += "\nif (max(vColor.r, max(vColor.g, vColor.b)) > 3.) totalEmissiveRadiance += vColor.rgb * (.03 + .42 * uNight);";
    if (o.sign) glow += "\ntotalEmissiveRadiance += diffuseColor.rgb * uNight * (vColor.r > 1.005 ? .1 : " + (o.sign === 1 ? 1.7 : o.sign).toFixed(2) + ");";      // painted a hair over white means it's a piece of plywood, nobody's plugged it in
    // a little moon on everybody, more from way up top, or in a dark yard you can't find yourself. up close it backs off, and the edge only catches what faces the sky.
    // it used to go by the angle and not how far, so looking down at yourself from right there you glowed like a ghost
    if (o.folk || o.held) glow += "\n{ float e = 1. - abs(dot(normalize(vViewPosition), normal)), far_ = smoothstep(9., 30., length(vViewPosition)), up_ = .3 + .7 * max(0., inverseTransformDirection(normal, viewMatrix).y); totalEmissiveRadiance += uNight * (diffuseColor.rgb * mix(.12, .07, far_) + vec3(.10, .13, .20) * e * e * e * mix(.34 * up_, 1., far_)) * (1. + 2.5 * abs(viewMatrix[1].z) * far_); }";
    // the sun's high and the ground's bright, so in real life plenty of light comes back up under a chin. without it everybody had a beard at noon
    if (o.folk) glow += "\ntotalEmissiveRadiance += diffuseColor.rgb * hemisphereLights[0].skyColor * (1. - uNight) * .6 * (.55 - .45 * inverseTransformDirection(normal, viewMatrix).y);";
    if (o.lampGlow) glow += "\nif (floor(vPart + .5) == 3.) totalEmissiveRadiance += vec3(7., 5., 2.6) * uNight; totalEmissiveRadiance += lit * (P > 79999. ? 2.6 * uNight : .06 + 4.2 * uNight);";      // lit is christmas lights, and past 80000 it's a window
    f = f.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>" + glow);
    if (o.clear) f = f.replace("#include <opaque_fragment>", "{ float e = 1. - abs(dot(normalize(vViewPosition), normal)); diffuseColor.a = max(mix(.42 + .45 * e * e * e * e, .95, burnt), min(1., dot(diffuseColor.rgb, vec3(2.)) - .15)); if (vSm.x > 29.5) { vec2 q = vOP.xy; float h = texture2D(uNoise, q * vec2(2.1, .8)).r, s = smoothstep(.62, .75, texture2D(uNoise, vec2(q.x * 9. + q.y * 2., q.y * .35)).g), z = smoothstep(.45, .8, h) * .34 + s * .16; diffuseColor.a = mix(diffuseColor.a * .35, .9, z); outgoingLight = mix(outgoingLight, vec3(dot(outgoingLight, vec3(.4)) + dot(ambientLightColor, vec3(.12))), z); } }      // dark, and more like a mirror from the side. cracks and frost aren't see through\n#include <opaque_fragment>");
    f = f.replace("#include <opaque_fragment>", `
if (uCloud > 0.) outgoingLight *= 1. - uCloud * smoothstep(.44, .62, texture2D(uNoise, (vWP.xz + uRoam) / 900. + uT * vec2(.0035, .0016)).r);
{
  float d = length(vWP.xz - uCam.xz); float fg = 1. - exp(-pow(d / uFogD, 2.2)); vec3 vd = normalize(vWP - uCam);${o.lane || o.p ? `
  // hot pavement way down the road looks like water, because it's bouncing the sky. only the road does it, nothing on screen moves
  if (uHeat > .01 && d > 50.) { float n = texture2D(uNoise, vec2(vd.x * 2.3 + vd.z * 1.7, vd.y * 9. + uT * .035)).r * .6 + texture2D(uNoise, vec2(vd.z * 5.1 - vd.x * 4.3, vd.y * 21. - uT * .06)).g * .4; outgoingLight = mix(outgoingLight, uFog, uHeat * .6 * smoothstep(50., 120., d) * smoothstep(.075, .035, -vd.y + (n - .5) * .09)); }` : ""} outgoingLight = mix(outgoingLight, uFog + uSunL * vec3(1., .86, .66) * pow(max(dot(vd, uSunD), 0.), 7.) * .1, fg);
${!unsure() ? "" : `  if (${BAD("outgoingLight")}) { vec3 l = uLit > .5 ? spill(vWP.xz, 1.) : vec3(0.); if (${BAD("l")}) l = vec3(0.); outgoingLight = (${BAD("diffuseColor")} ? vec3(.2) : clamp(diffuseColor.rgb, 0., 1.)) * (uSunL * max(uSunD.y, 0.) * .32 * mix(.45, 1., smoothstep(.3, .8, uSunD.y)) + uAmb + l * .85 * exp(-max(0., vWP.y - uFocus.y - 1.5) * .4)); outgoingLight = mix(outgoingLight, uFog, fg); }`} }      // about what the sun, the sky and the lamps would've done to it. when the sun's low half of everything's in the shade, so it only gets half
#include <opaque_fragment>${o.road || o.ground ? "\ngl_FragColor.rgb = min(gl_FragColor.rgb, vec3(uWet > .01 ? 60. : 3.));      // a dry street never gets brighter than this" : ""}`);
    // one piece of the ground's paint gone, so ?stress=draws can time each one on an ipad
    if (CUT.street && kind === "street") { const drop = { color: [col && "#include <color_fragment>" + col, "#include <color_fragment>" + (o.lane ? "\nfloat rut = 0., gut = 0., wat = 0., tarW = 0.;" : o.ground ? "\nfloat vegW = 0.;" : "")], sky: ["#include <lights_fragment_maps>", ""], tall: ["  if (uHtB.w < .5) return 1.; vec2 u", "  return 1.; vec2 u"], shade: ["if (receiveShadow) {", "if (false) {"], bumps: ["#include <normal_fragment_maps>", ""] }[CUT.street]; if (drop && drop[0]) f = f.replace(drop[0], () => drop[1]); }
    if (FIT.tiny) f = tinyPaint(f, o, mask);
    sh.vertexShader = v; sh.fragmentShader = (unsure() ? "#define KEEP_BAD\n" : "#define CUT_BAD\n") + f;
  };
  return mat;
}
// the rat rod's top throws a shadow wherever it is right now, not where it started
function topDepth() { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 seam; attribute vec4 iSt;" + RATROD.FOLD).replace("#include <begin_vertex>", "#include <begin_vertex>\n{ vec3 n = vec3(0.); fold(transformed, n, seam.x, -iSt.z); }"); }; return m; }
// people need their own shadow pass or the shadows would stand still
function pedDepth() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + PED_VERT)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvTint = vec3(0.); if (tint > 4.5 && iA.w < .5) transformed = vec3(0., -5., 0.); else transformed = pose(transformed, false);");
  };
  return m;
}

const FS_VERT = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const SKY_FRAG = `
varying vec3 vD; uniform vec3 uTop, uHor, uSun, uSunC; uniform float uStars, uOver, uTime, uWild; uniform sampler2D uN; uniform vec3 uFog, uSunL, uSunD;
void main() {
  vec3 d = normalize(vD); float y = max(d.y, 0.);
  vec3 c = mix(uHor, uTop, pow(smoothstep(0., .55, y), .65));
  float s = max(dot(d, uSun), 0.);
  c += uSunC * (pow(s, 6.) * .22 + pow(s, 60.) * .5 + smoothstep(.9994, .9998, s) * 18. * step(0., d.y)) * (1. - uOver);
  if (d.y > .02) { vec2 p = d.xz / (d.y + .12) * .13; float n = texture2D(uN, p + uTime * .0006).r * .6 + texture2D(uN, p * 3.1 - uTime * .0009).g * .4;
    float k = smoothstep(.56 - uOver * .4, .74 - uOver * .3, n) * smoothstep(.02, .2, d.y); c = mix(c, mix(uHor * 1.05 + uSunC * .22 * (1. + pow(s, 4.) * 2.), uHor * .8, uOver), k * .85); }
  c += vec3(.8, .85, 1.) * uStars * step(.9955, fract(sin(dot(floor(d * 210.), vec3(12.98, 78.23, 37.7))) * 43758.5)) * smoothstep(.3, .05, length(fract(d * 210.) - .5)) * smoothstep(.05, .4, d.y);
  if (uWild > 0.) c = mix(c, uFog + uSunL * vec3(1., .86, .66) * pow(max(dot(d, uSunD), 0.), 7.) * .1, uWild * smoothstep(.3, .05, d.y));      // out in the woods the haze goes up a ways, or a sign that's all haze still shows against the blue
  gl_FragColor = vec4(c, 1.);
}`;
const COMPOSITE_FRAG = `
varying vec2 vUv; uniform sampler2D tA, tB, tO, tR; uniform vec3 uRay; uniform float uGrade, uOcc, uExp, uBloom, uVig, uGrain, uSat, uAb, uHurt, uT, uFlash, uGrey, uCon; uniform vec3 uTint, uLift;

#ifdef EDGES
// smooths edges out of the finished picture. looks at the corners of a dot, finds which way the edge runs, and blurs along it. bright dots count less, or a lamp eats everything next to it
float lum(vec3 c) { float l = dot(c, vec3(.3, .59, .11)); return sqrt(l / (1. + l)); }
vec4 soft(vec2 p) { vec3 c = min(textureLod(tA, p, 0.).rgb, vec3(60.)); float w = 1. / (1. + dot(c, vec3(.3, .59, .11))); return vec4(c * w, w); }
vec3 edges(vec3 h) {
  vec2 px = 1. / vec2(textureSize(tA, 0)); float a = lum(textureLod(tA, vUv - px * .5, 0.).rgb), b = lum(textureLod(tA, vUv + px * vec2(.5, -.5), 0.).rgb), c = lum(textureLod(tA, vUv + px * vec2(-.5, .5), 0.).rgb), d = lum(textureLod(tA, vUv + px * .5, 0.).rgb), m = lum(h), lo = min(m, min(min(a, b), min(c, d))), hi = max(m, max(max(a, b), max(c, d)));
  if (hi - lo < max(.03, hi * .11)) return h;
  vec2 g = vec2((c + d) - (a + b), (a + c) - (b + d)); g = clamp(g / (min(abs(g.x), abs(g.y)) + max((a + b + c + d) * .03, .008)), -8., 8.) * px;
  vec4 u = soft(vUv - g / 6.) + soft(vUv + g / 6.), v = u + soft(vUv - g * .5) + soft(vUv + g * .5); vec3 w = v.rgb / v.a; float l = lum(w); return l < lo || l > hi ? u.rgb / u.a : w; }
#endif
vec3 aces(vec3 x) { const mat3 a = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777), b = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602);
  x = a * x; x = (x * (x + .0245786) - .000090537) / (x * (.983729 * x + .4329510) + .238081); return clamp(b * x, 0., 1.); }
void main() {
  vec2 c = vUv - .5; float r = dot(c, c); vec2 o = c * r * uAb;
  vec3 h = vec3(texture2D(tA, vUv - o).r, texture2D(tA, vUv).g, texture2D(tA, vUv + o).b);
#ifdef EDGES
  h = edges(h);
#endif
  if (${BAD("h")}) { h = textureLod(tA, vUv + vec2(0., .012), 0.).rgb; if (${BAD("h")}) h = vec3(.3); }
  if (uOcc > 0.) h *= mix(1., texture2D(tO, vUv).r, uOcc);
  { vec3 a = min(h, vec3(14.)); h += (texture2D(tB, vUv).rgb + a * smoothstep(.95, 2.1, max(a.r, max(a.g, a.b)))) * uBloom; } if (uRay.r > 0.) h += texture2D(tR, vUv).r * uRay;
  h *= uExp * (1. + uFlash); h = aces(h);
  h = pow(h, vec3(1. / 2.2));
  h = mix(vec3(dot(h, vec3(.3, .59, .11))), h, uSat); h = (h - .5) * uCon + .5; h = h * uTint + uLift * (1. - h); { float mx = max(h.r, max(h.g, h.b)), mn = min(h.r, min(h.g, h.b)); h = mix(h, vec3(dot(h, vec3(.3, .59, .11))), .3 * smoothstep(.4, .95, mx - mn)); }      // nothing outside is that red
  // sunlight is warm and what it misses is lit by the sky, so the bright half leans gold and the dark half leans blue green
  { float l = dot(h, vec3(.3, .59, .11)); h += uGrade * (vec3(-.03, .004, .022) * smoothstep(.5, .08, l) * smoothstep(0., .1, l) + vec3(.018, .006, -.018) * smoothstep(.42, .85, l)); h = mix(h, h * h * (3. - 2. * h), .22 * uGrade); }
  h *= 1. - r * uVig; h = mix(h, vec3(.55, 0., 0.), uHurt * smoothstep(.12, .5, r));
  h = mix(h, vec3(dot(h, vec3(.3, .59, .11))), uGrey);
  h += (fract(sin(dot(vUv + fract(uT), vec2(12.9898, 78.233))) * 43758.5453) - .5) * uGrain;
  gl_FragColor = vec4(h, 1.);
}`;
const DOWN_FRAG = `
varying vec2 vUv; uniform sampler2D tA; uniform vec2 uPx; uniform float uFirst;
void main() { vec3 c = vec3(0.); for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) { vec3 a = texture2D(tA, vUv + (vec2(x, y) - .5) * 2. * uPx).rgb; if (${BAD("a")}) a = vec3(0.); a = min(a, vec3(14.)); if (uFirst > .5) a *= smoothstep(.95, 2.1, max(a.r, max(a.g, a.b))); c += a; }
  gl_FragColor = vec4(c * .25, 1.); }`;
const UP_FRAG = `
varying vec2 vUv; uniform sampler2D tA; uniform vec2 uPx;
// four looks between the pixels blur as wide as nine on top of them
void main() { vec2 o = uPx * .707; gl_FragColor = vec4((texture2D(tA, vUv + o).rgb + texture2D(tA, vUv - o).rgb + texture2D(tA, vUv + vec2(o.x, -o.y)).rgb + texture2D(tA, vUv - vec2(o.x, -o.y)).rgb) * .25, 1.); }`;
// contact shadows: the darkness in corners, under cars, behind trim. for every pixel, look at what's around it and see how much is in the way.
// half size. r is how open it is, g is how far away it is so the blur doesn't smear across edges
const OCC_FRAG = `
varying vec2 vUv; uniform highp sampler2D tD; uniform vec2 uPx, uNF; uniform vec4 uPr; uniform vec2 uFull; uniform float uFar;
float lin(vec2 u) { float d = textureLod(tD, u, 0.).r * 2. - 1.; return 2. * uNF.x * uNF.y / (uNF.y + uNF.x - d * (uNF.y - uNF.x)); }
vec3 pos(vec2 u, float z) { return vec3((u * 2. - 1.) * uPr.xy, -1.) * z; }
// always the middle of a real pixel. in between two of them the depth and the spot don't agree, and flat roads get stripes
vec2 mid(vec2 u) { return (floor(u * uFull) + .5) / uFull; }
void main() {
  vec2 me = mid(vUv); float z = lin(me); if (z > uFar) { gl_FragColor = vec4(1., z, 0., 1.); return; } vec3 P = pos(me, z);
  vec2 ex = vec2(uPx.x, 0.), ey = vec2(0., uPx.y); float l = lin(me - ex), r = lin(me + ex), d = lin(me - ey), u = lin(me + ey);
  vec3 dx = abs(r - z) < abs(z - l) ? pos(me + ex, r) - P : P - pos(me - ex, l), dy = abs(u - z) < abs(z - d) ? pos(me + ey, u) - P : P - pos(me - ey, d), N = normalize(cross(dx, dy));
  float n = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))), o = 0., R = clamp(z * .05, .7, 2.4); vec2 sc = min(vec2(R / z) / uPr.xy * .5, vec2(.16));
  for (int i = 0; i < 9; i++) { float k = (float(i) + n) / 9., a = (float(i) + n) * 2.399963; vec2 q = mid(me + vec2(cos(a), sin(a)) * sqrt(k) * sc); vec3 v = pos(q, lin(q)) - P; float vv = dot(v, v), c = max(0., dot(v, N) - .012 * z * .1 - .015) / sqrt(vv + 1e-4); o += c * smoothstep(R * R * 1.6, R * R * .3, vv); }
  o = pow(clamp(1. - o / 9. * 2.7, 0., 1.), 1.35); gl_FragColor = vec4(mix(o, 1., smoothstep(uFar * .55, uFar, z)), z, 0., 1.);
}`;
// sun shafts. walk from here toward the sun and count how much of the way is open sky
const RAY_FRAG = `
varying vec2 vUv; uniform highp sampler2D tD; uniform vec2 uSunP; uniform float uAsp;
void main() {
  vec2 d = uSunP - vUv; float far_ = length(d * vec2(uAsp, 1.)), n = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))), s = 0., w = 0.; d *= min(1., .75 / max(far_, 1e-3));
  for (int i = 0; i < 28; i++) { float k = (float(i) + n) / 28.; vec2 q = vUv + d * k; if (max(abs(q.x - .5), abs(q.y - .5)) > .5) { if (q.y > 1.) { s += .6 * (1. - k); w += 1. - k; } continue; } s += step(.99999, textureLod(tD, q, 0.).r) * (1. - k); w += 1. - k; }
  gl_FragColor = vec4(s / max(w, .01) * exp(-far_ * 1.5), 0., 0., 1.);
}`;
const OBLUR_FRAG = `
varying vec2 vUv; uniform sampler2D tA; uniform vec2 uPx;
void main() { vec2 c = texture2D(tA, vUv).rg; float s = c.x, w = 1.; for (int x = -1; x <= 2; x++) for (int y = -1; y <= 2; y++) { vec2 t = texture2D(tA, vUv + (vec2(x, y) - .5) * uPx).rg; float k = step(abs(t.y - c.y), .03 * c.y + .12); s += t.x * k; w += k; } gl_FragColor = vec4(s / w, c.y, 0., 1.); }`;
