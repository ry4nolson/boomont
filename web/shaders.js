// shader pieces. every material in the world goes through patch(), which adds the things three.js doesn't do:
// a light map for hundreds of street lights and headlights, lit windows, wet roads, cloud shadows, distance haze,
// and fading out whatever is between the camera and you.
"use strict";
const U = {
  uT: { value: 0 }, uNight: { value: 0 }, uWet: { value: 0 }, uRain: { value: 0 }, uCloud: { value: 0 },
  uLM: { value: null }, uLMc: { value: new THREE.Vector3(0, 0, 100) }, uNoise: { value: null }, uUrban: { value: null }, uUrbanB: { value: new THREE.Vector4() }, uAsph: { value: null },
  uFog: { value: new THREE.Color() }, uFogD: { value: 900 }, uFocus: { value: new THREE.Vector3() }, uCam: { value: new THREE.Vector3() }, uFadeR: { value: 5 },
  uPh: { value: null }, uFar: { value: null }, uPhS: { value: 1536 }, uPhOn: { value: 0 }, uFarB: { value: new THREE.Vector4(0, 0, 1, 1) }, uPhR: { value: new THREE.Vector4() },
};
const GLSL_COMMON = `
uniform float uT, uNight, uWet, uRain, uCloud, uFogD, uFadeR;
uniform sampler2D uLM, uNoise, uUrban, uAsph;
uniform vec3 uLMc, uFog, uFocus, uCam; uniform vec4 uUrbanB;
varying vec3 vWP;
uniform sampler2D uPh, uFar; uniform float uPhS, uPhOn; uniform vec4 uFarB, uPhR;
// the aerial photo at a spot. one photo pixel is 75 cm, so the lookup gets nudged by noise to keep edges from looking like a blurry jpeg
vec3 photo(vec2 w) {
  vec3 f = texture2D(uFar, (w - uFarB.xy) / uFarB.zw).rgb; vec2 a = w - uPhR.xy, b = uPhR.zw - w; float k = smoothstep(4., 60., min(min(a.x, a.y), min(b.x, b.y)));
  vec4 n = texture2D(uNoise, w / 9.) - .5; vec2 q = (w - uFarB.xy + n.rg * .8) / uPhS; vec4 p = texture2D(uPh, q); p.rgb = max(p.rgb + (p.rgb - texture2D(uPh, q, 2.5).rgb) * .55, p.rgb * .5);      // a little crisper than it really is
  vec3 c = mix(f, p.rgb, k * p.a); float l = dot(c, vec3(.3, .55, .15));
  float bl = c.b / (c.r + c.g + .002); c = mix(c, vec3(l) * vec3(1.03, 1.03, .92), smoothstep(.49, .54, bl) * (1. - smoothstep(.75, .95, bl) * smoothstep(.12, .2, l)));   // shade in the photo is blue, ours isn't. pools get to stay blue
  c = mix(vec3(l), c, .84);
  c = mix(vec3(.05, .062, .032), c, smoothstep(.0, .05, l));                       // the darkest shade has nothing in it, so call it grass
  return c * (.32 / (l + .24));                                                      // lift the baked in shadows, calm the bright stuff down
}
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
`;
const PED_VERT = `
attribute float limb, tint; attribute vec4 iA; attribute vec3 iShirt, iPants, iSkin, iHair;
varying vec3 vTint;
vec3 pose(vec3 p, bool dir) {
  float s = sin(iA.x) * iA.y, a = 0.; float piv = 0.;
  if (limb == 1.) { a = s; piv = 1.42; } else if (limb == 2.) { a = -s; piv = 1.42; } else if (limb == 3.) { a = -s * .9; piv = .86; } else if (limb == 4.) { a = s * .9; piv = .86; }
  if (iA.z > .5 && iA.z < 1.5) { if (limb == 2.) a = 1.5; else if (limb == 1.) a = 1.2; }
  if (iA.z > 1.5 && iA.z < 2.5 && (limb == 1. || limb == 2.)) a = 2.9;
  if (iA.z > 2.5 && limb == 2.) a = 1.6 * sin(clamp((iA.z - 3.) * 3.14, 0., 3.14));
  if (piv > 0.) { if (!dir) p.y -= piv; float c = cos(a), n = sin(a); p.yz = vec2(p.y * c - p.z * n, p.y * n + p.z * c); if (!dir) p.y += piv; }
  return p;
}`;
function patch(mat, o = {}) {
  mat.customProgramCacheKey = () => JSON.stringify(o);
  const mask = o.mask || null; if (o.mask) o = Object.assign({}, o, { mask: 1 });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U); if (mask) sh.uniforms.uMask = { value: mask };
    let v = sh.vertexShader, f = sh.fragmentShader;
    v = v.replace("#include <common>", `#include <common>
uniform float uT; varying vec3 vWP; ${o.leaf ? "uniform sampler2D uFar; uniform vec4 uFarB; uniform float uPhOn;" : ""}
${o.veh ? "attribute float part; varying float vPart; varying vec3 vCol; varying vec4 vSt;" + (o.inst ? "attribute vec3 iCol; attribute vec4 iSt;" : "") : ""}
${o.leaf ? "attribute float leaf; varying float vLeaf; varying vec3 vLN; varying vec3 vLP; attribute vec3 iCol; varying vec3 vCol;" : ""}
${o.ped ? PED_VERT : ""}`);
    if (o.ped) v = v.replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nobjectNormal = pose(objectNormal, true);")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
if (tint > 4.5 && iA.w < .5) transformed = vec3(0., -5., 0.); else transformed = pose(transformed, false);
vTint = tint < .5 ? iShirt : tint < 1.5 ? iPants : tint < 2.5 ? iSkin : tint < 3.5 ? iHair : vec3(.02);`);
    if (o.leaf) v = v.replace("#include <begin_vertex>", `#include <begin_vertex>
vLeaf = leaf; vLN = normal; float sc_ = length(instanceMatrix[0].xyz); vLP = position * sc_ + instanceMatrix[3].xyz * .37; vCol = iCol;
if (uPhOn > .5) { vec3 f = textureLod(uFar, (instanceMatrix[3].xz - uFarB.xy) / uFarB.zw, 0.).rgb; vCol = mix(vCol, vec3(.2, .27, .1) * clamp(f / vec3(.1, .13, .07), .45, 1.9), .55); }
{ float ph = uT * 1.3 + instanceMatrix[3].x * .3 + instanceMatrix[3].z * .2; float k = transformed.y * transformed.y * .0022; transformed.x += sin(ph) * k + leaf * sin(uT * 3.7 + position.z * 3. + ph) * .035; transformed.z += cos(ph * .8) * k; }`);
    if (o.veh) v = v.replace("#include <begin_vertex>", `#include <begin_vertex>\nvPart = part; ${o.inst ? "vCol = iCol; vSt = iSt;" : "vCol = vec3(1.); vSt = vec4(0.);"}
${o.inst ? "if (iSt.w > .02) { float d = sin(position.x * 9. + iSt.z) * cos(position.z * 5. + iSt.w * 9.) * iSt.w; transformed += normal * d * .11; }" : ""}`);
    v = v.replace("#include <project_vertex>", `#include <project_vertex>
{ vec4 wp_ = vec4(transformed, 1.);
#ifdef USE_INSTANCING
wp_ = instanceMatrix * wp_;
#endif
vWP = (modelMatrix * wp_).xyz; }`);

    f = f.replace("#include <common>", "#include <common>\n" + GLSL_COMMON + (mask ? "uniform sampler2D uMask;\n" : "") +
      (o.veh ? "varying float vPart; varying vec3 vCol; varying vec4 vSt;\n" : "") + (o.leaf ? "varying float vLeaf; varying vec3 vLN, vLP, vCol;\n" : "") + (o.ped ? "varying vec3 vTint;\n" : ""));
    if (o.fade) f = f.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
if (vWP.y > uFocus.y + 2.3) {
  vec3 D = uFocus - uCam; float t = clamp(dot(vWP - uCam, D) / dot(D, D), 0., 1.);
  float d = length(vWP - uCam - D * t), r = uFadeR * (.35 + .65 * t);
  float b = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  if (d < r && b > smoothstep(r * .45, r, d) * .9 + .06) discard;
}`);
    // ---------------------------------------------------------------- color
    let col = "";
    if (o.ground) col = `
{ vec4 nA = texture2D(uNoise, vWP.xz / 310.), nB = texture2D(uNoise, vWP.xz / 47.);
  vec3 gr = diffuseColor.rgb * mix(vec3(.78, .86, .72), vec3(1.22, 1.12, .86), nA.g) * (.82 + .36 * nB.r);
  gr = mix(gr, gr * vec3(1.35, 1.12, .8), smoothstep(.56, .72, nB.g) * .55);
  float ur = texture2D(uUrban, (vWP.xz - uUrbanB.xy) / uUrbanB.zw).r + (nB.r - .5) * .34 + (nB.b - .5) * .1;
  float k = smoothstep(.5, .57, ur);
  vec3 as = texture2D(uAsph, vWP.xz / 11.).rgb * (1.15 + nB.g * .55) * vec3(1.08, 1.04, .95);
  gr = mix(gr, as, k);
  if (uPhOn > .5) { vec3 p = photo(vWP.xz); float g = smoothstep(.02, .22, p.g / max(max(p.r, p.b), .004) - 1.);
    vec3 dg = diffuseColor.rgb / max(texture2D(map, vMapUv, 12.).rgb, .01), da = texture2D(uAsph, vWP.xz / 7.).rgb / max(texture2D(uAsph, vWP.xz / 7., 12.).rgb, .01);
    gr = p * mix(vec3(dot(da, vec3(.333))), mix(vec3(dot(dg, vec3(.333))), dg, .35), g) * (.86 + .28 * nB.r); }
  diffuseColor.rgb = gr; }`;
    if (o.road) col = `
{ float n = texture2D(uNoise, vWP.xz / 83.).g, m = texture2D(uNoise, vWP.xz / 19.).r; diffuseColor.rgb *= .8 + .36 * n + .16 * (m - .5); }`;
    if (o.roof) col = `
{ float n = texture2D(uNoise, vWP.xz / 31.).r; diffuseColor.rgb *= .84 + .32 * n; ${o.flat ? `
  if (uPhOn > .5 && abs(normalize(cross(dFdx(vWP), dFdy(vWP))).y) > .95) { vec3 d = texture2D(map, vMapUv).rgb / max(texture2D(map, vMapUv, 12.).rgb, .01); vec3 p_ = photo(vWP.xz); float l_ = dot(p_, vec3(.3, .55, .15)); p_ = mix(p_, vec3(.2, .195, .185), smoothstep(.17, .06, l_) * .75); diffuseColor.rgb = p_ * mix(vec3(1.), d, .7) * (.92 + .16 * n); }` : ""} }`;
    if (o.ped) col = "\ndiffuseColor.rgb = vTint;";
    if (o.leaf) col = `
{ vec3 w = abs(vLN) + .001; w /= w.x + w.y + w.z; vec3 q = vLP * .31;
  float l = dot(vec3(texture2D(map, q.zy).r, texture2D(map, q.xz).r, texture2D(map, q.xy).r), w);
  float l3 = dot(vec3(texture2D(map, q.zy * 2.7).r, texture2D(map, q.xz * 2.7).r, texture2D(map, q.xy * 2.7).r), w); l = clamp(l * .55 + l3 * .75 - .12, 0., 1.);
  if (vLeaf > .5) { vec3 vd = normalize(uCam - vWP); float e = abs(dot(normalize(cross(dFdx(vWP), dFdy(vWP))), vd)); if (l * 1.1 + e * 1.5 < .74) discard; }
  vec3 lf = vCol * (.07 + 1.75 * l * l) * (.26 + .84 * smoothstep(-.25, .95, vLN.y));
  diffuseColor.rgb = mix(vec3(.16, .115, .08), lf, vLeaf); }`;
    if (o.veh) col = `
float P = floor(vPart + .5); float burnt = smoothstep(.96, 1., vSt.w);
{ vec3 c = vCol;
  if (P == 1.) c = vec3(.018, .024, .03); else if (P == 2.) c = vec3(.022); else if (P == 3.) c = vec3(.85, .84, .78); else if (P == 4.) c = vec3(.32, .012, .012);
  else if (P == 5.) c = vec3(.5, .02, .02); else if (P == 6.) c = vec3(.02, .05, .6); else if (P == 7.) c = vec3(.62, .63, .65); else if (P == 8.) c = vec3(.07, .072, .076);
  else if (P == 9.) c = vec3(.78, .78, .76); else if (P == 10.) c = vec3(.2, .13, .08); else if (P == 11.) c = vec3(.85, .5, .035); else if (P == 12.) c = vec3(.022, .023, .027);
  diffuseColor.rgb = mix(c, vec3(.016, .014, .013), burnt); }`;
    if (col) f = f.replace("#include <color_fragment>", "#include <color_fragment>" + col);
    // ---------------------------------------------------------------- roughness and metal
    let rough = "";
    if (o.veh) rough = "\nroughnessFactor = P == 1. ? .06 : P == 0. || P == 9. || P == 11. || P == 12. ? .3 : P == 7. ? .2 : P == 2. ? .9 : .5; roughnessFactor = mix(roughnessFactor, .95, burnt);";
    if (mask) rough = "\nfloat win = texture2D(uMask, vMapUv).r; roughnessFactor = mix(roughnessFactor, .12, win);";
    if (o.road || o.ground) rough = `
float pud = 0.;
if (uWet > .01) { float n = texture2D(uNoise, vWP.xz / 37.).r * .65 + texture2D(uNoise, vWP.xz / 9.).g * .35;
  pud = smoothstep(.60 - .16 * uWet, .66 - .1 * uWet, n) * uWet ${o.ground ? "* .5" : ""};
  diffuseColor.rgb *= 1. - .42 * uWet - .2 * pud; roughnessFactor = mix(mix(roughnessFactor, ${o.ground ? ".75" : ".34"}, uWet), .05, pud); }`;
    if (rough) f = f.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>" + rough);
    if (o.veh) f = f.replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = P == 7. ? .95 : P == 0. || P == 12. ? .35 : .0;");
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
{ vec2 uv = (vWP.xz - uLMc.xy) / (2. * uLMc.z) + .5;
  if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) {
    vec3 L = texture2D(uLM, uv).rgb * exp(-max(0., vWP.y - uFocus.y - 1.5) * .4); L /= 1. + max(L.r, max(L.g, L.b)) * .28;
    totalEmissiveRadiance += (diffuseColor.rgb + .012) * L;
    ${o.road ? "totalEmissiveRadiance += L * L * .035 * (uWet * .5 + pud * 1.6);" : ""}
  } }`;
    if (mask) glow += `
{ vec2 id = floor(vMapUv); float r = h21(id + .37), r2 = h21(id + 9.1); float on = step(1. - ${o.shop ? ".72" : ".38"}, r) * smoothstep(.25, .8, uNight);
  totalEmissiveRadiance += win * on * mix(vec3(1.5, .86, .38), vec3(.8, 1., 1.25), step(.78, r2)) * (.35 + r2 * .8); }`;
    if (o.veh) glow += `
{ float on = vSt.x, bl = vSt.z;
  if (P == 3.) totalEmissiveRadiance += vec3(5., 4.6, 3.6) * on;
  if (P == 4.) totalEmissiveRadiance += vec3(3., .06, .03) * (on * .35 + vSt.y * 2.2);
  if (P == 5.) totalEmissiveRadiance += vec3(9., .1, .1) * step(.5, bl) * step(0., sin(uT * 17.));
  if (P == 6.) totalEmissiveRadiance += vec3(.1, .6, 10.) * step(.5, bl) * step(0., -sin(uT * 17.)); }`;
    if (o.sign) glow += "\ntotalEmissiveRadiance += diffuseColor.rgb * uNight * 1.7;";
    if (o.lampGlow) glow += "\nif (floor(vPart + .5) == 3.) totalEmissiveRadiance += vec3(7., 5., 2.6) * uNight;";
    f = f.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>" + glow);
    f = f.replace("#include <opaque_fragment>", `
{ float c = texture2D(uNoise, vWP.xz / 900. + uT * vec2(.0035, .0016)).r; outgoingLight *= 1. - uCloud * smoothstep(.44, .62, c);
  float d = length(vWP.xz - uCam.xz); float fg = 1. - exp(-pow(d / uFogD, 2.2)); outgoingLight = mix(outgoingLight, uFog, fg); }
#include <opaque_fragment>`);
    sh.vertexShader = v; sh.fragmentShader = f;
  };
  return mat;
}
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
varying vec3 vD; uniform vec3 uTop, uHor, uSun, uSunC; uniform float uStars, uOver, uTime; uniform sampler2D uN;
void main() {
  vec3 d = normalize(vD); float y = max(d.y, 0.);
  vec3 c = mix(uHor, uTop, pow(smoothstep(0., .55, y), .65));
  float s = max(dot(d, uSun), 0.);
  c += uSunC * (pow(s, 6.) * .22 + pow(s, 60.) * .5 + smoothstep(.9994, .9998, s) * 18.) * (1. - uOver);
  if (d.y > .02) { vec2 p = d.xz / (d.y + .12) * .13; float n = texture2D(uN, p + uTime * .0006).r * .6 + texture2D(uN, p * 3.1 - uTime * .0009).g * .4;
    float k = smoothstep(.56 - uOver * .4, .74 - uOver * .3, n) * smoothstep(.02, .2, d.y); c = mix(c, mix(uHor * 1.05 + uSunC * .22 * (1. + pow(s, 4.) * 2.), uHor * .8, uOver), k * .85); }
  c += vec3(.8, .85, 1.) * uStars * step(.9975, fract(sin(dot(floor(d * 210.), vec3(12.98, 78.23, 37.7))) * 43758.5)) * smoothstep(.05, .4, d.y);
  gl_FragColor = vec4(c, 1.);
}`;
const COMPOSITE_FRAG = `
varying vec2 vUv; uniform sampler2D tA, tB; uniform float uExp, uBloom, uVig, uGrain, uSat, uAb, uHurt, uT, uFlash, uGrey, uCon; uniform vec3 uTint, uLift;
vec3 aces(vec3 x) { const mat3 a = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777), b = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602);
  x = a * x; x = (x * (x + .0245786) - .000090537) / (x * (.983729 * x + .4329510) + .238081); return clamp(b * x, 0., 1.); }
void main() {
  vec2 c = vUv - .5; float r = dot(c, c); vec2 o = c * r * uAb;
  vec3 h = vec3(texture2D(tA, vUv - o).r, texture2D(tA, vUv).g, texture2D(tA, vUv + o).b);
  h = h + texture2D(tB, vUv).rgb * uBloom;
  h *= uExp * (1. + uFlash); h = aces(h);
  h = pow(h, vec3(1. / 2.2));
  h = mix(vec3(dot(h, vec3(.3, .59, .11))), h, uSat); h = (h - .5) * uCon + .5; h = h * uTint + uLift * (1. - h);
  h *= 1. - r * uVig; h = mix(h, vec3(.55, 0., 0.), uHurt * smoothstep(.12, .5, r));
  h = mix(h, vec3(dot(h, vec3(.3, .59, .11))), uGrey);
  h += (fract(sin(dot(vUv + fract(uT), vec2(12.9898, 78.233))) * 43758.5453) - .5) * uGrain;
  gl_FragColor = vec4(h, 1.);
}`;
const DOWN_FRAG = `
varying vec2 vUv; uniform sampler2D tA; uniform vec2 uPx; uniform float uFirst;
void main() { vec3 c = vec3(0.); for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) c += min(texture2D(tA, vUv + (vec2(x, y) - .5) * 2. * uPx).rgb, vec3(14.)); c *= .25;
  if (uFirst > .5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.95, 2.1, l); } gl_FragColor = vec4(c, 1.); }`;
const UP_FRAG = `
varying vec2 vUv; uniform sampler2D tA; uniform vec2 uPx;
void main() { vec3 c = texture2D(tA, vUv).rgb * 4.; for (int i = -1; i < 2; i += 2) { c += texture2D(tA, vUv + vec2(i, 0) * uPx).rgb * 2. + texture2D(tA, vUv + vec2(0, i) * uPx).rgb * 2. + texture2D(tA, vUv + vec2(i, i) * uPx).rgb + texture2D(tA, vUv + vec2(i, -i) * uPx).rgb; } gl_FragColor = vec4(c / 16., 1.); }`;
