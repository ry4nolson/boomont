// changing clothes. ryan's shirt is blank and his shorts are plain, so both get dyed and the shirt gets printed right here.
// crew/<name>-wear.webp says which spots on his picture are cloth and where the print goes (tools/crew/ink.py makes it). anybody with one of those can change.
"use strict";
const WEAR = (() => {
  const DYE = { black: "#3b3b40", white: "#e9e7e1", gray: "#85878b", red: "#a3231f", orange: "#d3611c", yellow: "#dba628", green: "#2f5a36", mint: "#8fcfb4", blue: "#27487f", purple: "#553577", pink: "#db7d9d" };
  const SHORTS = { gray: "#5d5e65", black: "#2e2e32", khaki: "#a8926a", olive: "#53552f", navy: "#232e49", denim: "#4b6489", brown: "#5b412c", red: "#8a2320", white: "#d9d7d0", pink: "#d57b9a" };
  const PLAIN = { shirt: "black", print: "plain", shorts: "gray" };
  const F = (g, s, w = 800, it = "") => { g.font = `${it} ${w} ${s}px "Barlow Condensed", "Arial Narrow", sans-serif`; };
  // a line of words squeezed or stretched to w wide, y is its bottom
  const line = (g, s, y, h, w = 460) => { F(g, h); const k = w / g.measureText(s).width; g.save(); g.translate(256, y); g.scale(Math.min(k, 1.5), 1); g.fillText(s, 0, 0); g.restore(); };
  const path = (g, d, fill, stroke, w = 8) => { const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(p); } };
  // every print, on a 512 square. ink is whatever shows up on that color shirt, cloth is the shirt. the big one goes on the back, since that's the side you look at
  const PRINT = {
    plain: null,
    "olson's garage"(g, ink, cloth) {
      g.save(); g.translate(256, 218); for (const a of [-0.78, 0.78]) { g.save(); g.rotate(a); path(g, "M-17 -120 H17 V120 H-17Z M-17 -110 Q-62 -128 -52 -176 Q-46 -196 -26 -206 V-160 L0 -144 L26 -160 V-206 Q46 -196 52 -176 Q62 -128 17 -110Z M-34 122 a34 34 0 1 0 68 0 a34 34 0 1 0 -68 0Z", ink, cloth, 7); g.restore(); } g.restore();
      g.fillStyle = cloth; g.fillRect(8, 172, 496, 96); g.fillStyle = "#d8531f"; g.fillRect(14, 180, 484, 80); g.fillStyle = "#fff4e2"; line(g, "OLSON'S GARAGE", 247, 82, 452); g.fillStyle = ink; line(g, "WE'LL GET TO IT", 460, 58, 330);
    },
    409(g, ink) { g.fillStyle = "#ffb03a"; g.strokeStyle = ink; F(g, 400, 800, "italic"); const k = 440 / g.measureText("409").width; g.save(); g.translate(250, 350); g.scale(Math.min(k, 1.2), 1); g.lineWidth = 18; g.strokeText("409", 0, 0); g.fillText("409", 0, 0); g.restore(); g.fillStyle = ink; line(g, "BOOMONT, TEXAS", 456, 80, 440); },
    hell(g, ink) { path(g, "M256 20 C310 90 350 110 340 190 C370 170 372 140 366 120 C430 200 410 290 330 320 H182 C102 290 82 200 146 120 C140 150 146 172 172 190 C160 110 226 90 256 20Z", "#d8271c"); path(g, "M256 130 C282 180 306 200 300 250 C298 290 214 290 212 250 C206 200 238 180 256 130Z", "#f7a52a"); g.fillStyle = ink; line(g, "HELL", 452, 150, 330); line(g, "EVERYDAY LOW STANDARDS", 500, 40, 400); },
    effoff(g, ink) { g.fillStyle = "#c9202a"; g.fillRect(16, 130, 480, 190); g.fillStyle = "#fff"; g.save(); g.translate(0, 0); line(g, "EFFOFF", 296, 190, 420); g.restore(); g.fillStyle = "#2453a4"; g.fillRect(16, 332, 480, 26); g.fillStyle = ink; line(g, "REGULAR AND UNPLEASANT", 420, 52, 460); },
    "the far left"(g, ink) { path(g, "M40 200 L190 80 V150 H470 V250 H190 V320Z", null, ink, 16); g.fillStyle = ink; line(g, "THE FAR LEFT", 412, 88, 440); line(g, "BEER. DARTS. REGRET.", 470, 48, 330); },
    "gator dance co"(g, ink) {
      path(g, "M60 270 Q40 180 130 190 Q150 130 200 160 Q230 120 262 170 L460 200 Q488 212 470 234 L250 250 L470 262 Q480 290 440 296 L230 320 Q120 340 60 270Z", "#4d8a3a", ink, 9); g.fillStyle = "#fff"; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(290 + i * 28, 247); g.lineTo(304 + i * 28, 270); g.lineTo(314 + i * 28, 247); g.fill(); }
      path(g, "M160 176 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0Z", "#ffe08a", ink, 6); path(g, "M184 162 V190", null, "#111", 7); path(g, "M110 188 L132 66 H214 L236 160Z M70 186 Q170 130 270 168", "#1b1b1e", ink, 9); g.fillStyle = ink; line(g, "GATOR DANCE CO", 424, 84, 470); line(g, "HE LEADS", 482, 54, 180);
    },
    "crowbar club"(g, ink) { for (const k of [-1, 1]) { g.save(); g.translate(256, 190); g.scale(k, 1); g.rotate(0.7); path(g, "M0 170 L0 -120 Q0 -172 46 -164 Q70 -158 72 -128", null, ink, 26); path(g, "M0 160 L-14 196", null, ink, 26); g.restore(); } g.fillStyle = ink; line(g, "BOOMONT CROWBAR CLUB", 432, 76, 480); line(g, "PRY HARDER", 490, 54, 230); },
    "itchy?"(g, ink) { g.fillStyle = "#f39f41"; g.fillRect(16, 130, 480, 220); g.fillStyle = "#0b0b0c"; line(g, "itchy?", 296, 200, 420); },
    "texas beard co"(g, ink) { BEARD.mark(g, 76, 34, 360, ink); },      // you get this one for winning
    "road work"(g, ink) { path(g, "M256 20 L448 212 L256 404 L64 212Z", "#f08a1d", "#17171a", 12); g.fillStyle = "#17171a"; line(g, "ROAD WORK", 190, 74, 250); line(g, "NEXT 40 YEARS", 256, 66, 250); path(g, "M226 340 L250 280 H262 L286 340Z", "#17171a"); g.fillStyle = ink; line(g, "BOOMONT, TEXAS", 478, 66, 400); },
    "hot dog"(g, ink) {      // he sat for this
      g.fillStyle = "#4d5358"; g.fillRect(96, 16, 320, 380); g.fillStyle = "#70777b"; g.beginPath(); g.ellipse(256, 190, 130, 165, 0, 0, 7); g.fill(); path(g, "M150 396 V210 Q150 120 206 120 Q240 120 240 200 V396Z M272 396 V200 Q272 120 306 120 Q362 120 362 210 V396Z", "#d29a55", "#3a2412", 6); path(g, "M200 396 V130 Q200 46 256 46 Q312 46 312 130 V396Z", "#a94a2c", "#3a1a10", 6);
      path(g, "M256 176 q-34 18 0 36 t0 36 t0 36 t0 36 t0 36", null, "#f0c02c", 13); path(g, "M222 104 h26 M264 104 h26", null, "#2a120a", 6); path(g, "M242 150 h28", null, "#2a120a", 5); g.fillStyle = "#1b0d08"; for (const x of [235, 277]) { g.beginPath(); g.arc(x, 116, 5, 0, 7); g.fill(); } g.strokeStyle = "#b08a3c"; g.lineWidth = 14; g.strokeRect(96, 16, 320, 380); g.fillStyle = ink; line(g, "HOT DOG", 484, 94, 330);
    },
    bones(g, ink) { g.lineCap = "round"; for (let i = 0; i < 7; i++) path(g, `M256 ${70 + i * 48} h1 M236 ${66 + i * 50} Q${110 - (i > 4 ? -40 : 0)} ${40 + i * 50} ${96 + Math.abs(i - 2) * 12} ${110 + i * 50} M276 ${66 + i * 50} Q${402 - (i > 4 ? 40 : 0)} ${40 + i * 50} ${416 - Math.abs(i - 2) * 12} ${110 + i * 50}`, null, ink, 17); for (let i = 0; i < 10; i++) { g.fillStyle = ink; g.beginPath(); g.ellipse(256, 48 + i * 46, 19, 16, 0, 0, 7); g.fill(); } },
  };
  // the front's just a small one up on the chest, except the bones
  const fronts = { bones: 1 }, all = new Map(), lum = (r, g, b) => r * 0.3 + g * 0.59 + b * 0.11, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const good = f => ({ shirt: f && Object.hasOwn(DYE, f.shirt) ? f.shirt : PLAIN.shirt, print: f && Object.hasOwn(PRINT, f.print) ? f.print : PLAIN.print, shorts: f && Object.hasOwn(SHORTS, f.shorts) ? f.shorts : PLAIN.shorts });      // it might come from a friend, so nothing's taken as is
  const str = f => f.shirt + "|" + f.print + "|" + f.shorts;
  function sheet(name, dye) { if (!PRINT[name]) return null; const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d", { willReadFrequently: true }); g.textAlign = "center"; g.lineJoin = "round"; PRINT[name](g, lum(...rgb(dye)) > 120 ? "#1d1d20" : "#ece8dc", dye); return g.getImageData(0, 0, 512, 512).data; }
  const read = (img, w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, w, h); return [c, g, g.getImageData(0, 0, w, h)]; };
  // people.js hands over the picture when somebody with a change of clothes loads. it stays how it came if the map doesn't make it
  async function add(name, map, img) {
    try {
      const b = await createImageBitmap(await (await FOLK.get(`crew/${name}-wear.webp`)).blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }), w = img.width, h = img.height, [c, g, d] = read(img, w, h), m = read(b, w, h)[2].data; b.close();
      const S = d.data, at = [], n = [0, 0], sum = [0, 0]; for (let i = 0; i < m.length; i += 4) if (m[i] > 25) { const k = m[i] > 175 ? 1 : 0; at.push(i); n[k]++; sum[k] += lum(S[i], S[i + 1], S[i + 2]); }
      const q = { c, g, d, map, at: Uint32Array.from(at), m: new Uint8Array(at.length * 3), shade: new Float32Array(at.length), on: "" }; at.forEach((i, j) => { const k = m[i] > 175 ? 1 : 0; q.m[j * 3] = Math.round(m[i] / 50); q.m[j * 3 + 1] = m[i + 1]; q.m[j * 3 + 2] = m[i + 2]; q.shade[j] = clamp(lum(S[i], S[i + 1], S[i + 2]) / (sum[k] / n[k]), 0.35, 1.3); });
      await document.fonts.load('800 40px "Barlow Condensed"').catch(() => {}); all.set(name, q); look();
    } catch (e) { console.warn("no change of clothes for " + name, e); }
  }
  // what's 1 on the back is about a third as big on the front, over his heart
  function paint(q, f) {
    const s = str(f); if (q.on === s) return; q.on = s; const D = q.d.data, a = rgb(DYE[f.shirt]), b = rgb(SHORTS[f.shorts]), ink = sheet(f.print, DYE[f.shirt]), big = fronts[f.print], P = [0, 0, 0];
    for (let j = 0; j < q.at.length; j++) {
      const i = q.at[j], k = q.m[j * 3], c = k === 4 ? b : a, l = q.shade[j]; P[0] = c[0]; P[1] = c[1]; P[2] = c[2];
      if (ink && (k === 2 || k === 3)) { let u = q.m[j * 3 + 1] / 255, v = q.m[j * 3 + 2] / 255; if (k === 2 && !big) { u = (u - 0.62) / 0.3; v = (v - 0.12) / 0.3; } if (u >= 0 && u < 1 && v >= 0 && v < 1) { const o = ((v * 512 | 0) * 512 + (u * 512 | 0)) * 4, t = ink[o + 3] / 255 * 0.93; for (let e = 0; e < 3; e++) P[e] += (ink[o + e] - P[e]) * t; } }
      D[i] = P[0] * l; D[i + 1] = P[1] * l; D[i + 2] = P[2] * l;
    }
    q.g.putImageData(q.d, 0, 0); q.map.image = q.c; q.map.needsUpdate = true;
  }
  // whoever's being that person picks. nobody is, they're in what they always wear
  const look = () => { for (const [n, q] of all) { const f = NET.friends.find(f => f.me === n); paint(q, good(SAVE.me === n ? SAVE.fit : f ? f.fit : null)); } };
  let t = 0, shown = ""; const next = (o, k) => { const l = Object.keys(o).filter(n => n !== "texas beard co" || SAVE.won > 0); return l[(l.indexOf(k) + 1) % l.length]; }, mine = () => SAVE.fit = good(SAVE.fit);
  function ui() { const f = mine(), on = all.has(SAVE.me), s = on + str(f); if (s === shown) return; shown = s; $("wear").hidden = !on; $("o-shirt").textContent = f.shirt; $("o-print").textContent = f.print; $("o-shorts").textContent = f.shorts; }
  for (const [id, k, o] of [["o-shirt", "shirt", DYE], ["o-print", "print", PRINT], ["o-shorts", "shorts", SHORTS]]) $(id).onclick = () => { const f = mine(); f[k] = next(o, f[k]); save(); look(); ui(); NET.hello(); };
  hooks.step.push(dt => { if ((t -= dt) < 0) { t = 0.4; look(); ui(); } });
  // the color of your shirt, for the arms you see from the driver's seat
  return { add, look, again() { for (const q of all.values()) q.on = ""; look(); }, ui, PRINT, DYE, SHORTS, get sleeve() { return all.has(SAVE.me) ? DYE[mine().shirt] : null; } };
})();
