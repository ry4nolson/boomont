// checks what the game asks a phone to do, everywhere in town, and fails if it's over the limits in budget.json.
// node tools/budget.js [--town lumberton] [--web folder] [--base folder] [--json out.json] [--jobs 3] [--seed 409] [--pictures 60] [--at x,y]
// it opens the real game in a headless browser set up like a phone, visits a spot about every 260 m in every camera, and
// counts what gets sent to the graphics chip. nothing really gets drawn, so it's the same on any machine and takes about a minute.
// --base does the same to another copy (main, usually) so you can see what an update added.
// github counts both at the same time on two computers: --count out.json just counts and saves it, then --now one.json --was main.json compares them.
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), zlib = require("zlib"), { chromium } = require("playwright");
const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i < 0 ? d : process.argv[i + 1]; };
const { limits: LIMITS } = JSON.parse(fs.readFileSync(path.join(__dirname, "budget.json"), "utf8")), JOBS = +arg("jobs", 3);
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js");
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp", ".css": "text/css" };

// runs in the page before the game does. same dice every time, frames stepped by hand, and every call to the chip gets counted
function spy() {
  let sd = 409; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  // when the title came up. more files start coming right after, and those don't hold anybody up
  addEventListener("DOMContentLoaded", () => { const t = document.getElementById("title"); new MutationObserver(() => { if (!t.hidden && !K.ready) K.ready = performance.now(); }).observe(t, { attributes: true }); });
  const Q = []; window.requestAnimationFrame = f => Q.push(f); let t = 0;
  const K = window.__k = { calls: 0, tris: 0, sent: 0, tex: 0, buf: 0, draw: true, seed: n => { sd = n; }, step(n) { for (let i = 0; i < n; i++) { K.calls = K.tris = K.sent = 0; t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype, wrap = (n, f) => { const o = P[n]; P[n] = function (...a) { return f.call(this, a, () => o.apply(this, a)); }; };
  for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) wrap(n, (a, go) => { K.calls++; if (a[0] === 4) K.tris += (n.includes("Elements") ? a[1] : a[2]) / 3 * (n.includes("Instanced") ? a[a.length - 1] : 1); if (K.draw) go(); });
  for (const n of ["clear", "blitFramebuffer", "generateMipmap", "invalidateFramebuffer"]) wrap(n, (a, go) => { if (K.draw) go(); });
  // memory: how big every texture and buffer on the chip is
  const size = K.size = new Map(), bound = {}; let unit = 0; const put = (kind, o, v) => { if (!o) return; K[kind] += v - (size.get(o) || 0); size.set(o, v); }, info = K.info = new Map(), note = (o, w, h, f, l) => { if (o) info.set(o, `${w}x${h}${l > 1 ? " with small copies" : ""} ${f.toString(16)}`); }, drop = kind => (a, go) => { if (size.has(a[0])) { K[kind] -= size.get(a[0]); size.delete(a[0]); info.delete(a[0]); } go(); };
  const BPP = { 0x8058: 4, 0x8C43: 4, 0x881A: 8, 0x8814: 16, 0x8229: 1, 0x822B: 2, 0x822D: 2, 0x822F: 4, 0x8CAC: 4, 0x81A6: 4, 0x81A5: 2, 0x8057: 2, 0x88F0: 4, 0x8C3A: 4 }, bpp = f => BPP[f] || 4, face = g => g >= 0x8515 && g <= 0x851A ? 0x8513 : g;
  wrap("activeTexture", (a, go) => { unit = a[0]; go(); }); wrap("bindTexture", (a, go) => { bound[unit + "," + a[0]] = a[1]; go(); }); wrap("bindBuffer", (a, go) => { bound["b" + a[0]] = a[1]; go(); });
  wrap("texStorage2D", (a, go) => { const [g, levels, f, w, h] = a; note(bound[unit + "," + g], w, h, f, levels); put("tex", bound[unit + "," + g], w * h * bpp(f) * (levels > 1 ? 4 / 3 : 1) * (g === 0x8513 ? 6 : 1)); go(); });
  wrap("texImage2D", (a, go) => { const src = a.length < 9 ? a[a.length - 1] : null, w = src ? src.width : a[3], h = src ? src.height : a[4], g = face(a[0]); if (a[1] === 0) note(bound[unit + "," + g], w, h, a[2], 1), put("tex", bound[unit + "," + g], w * h * bpp(a[2]) * (g === 0x8513 ? 6 : 1)); go(); });
  wrap("bufferSubData", (a, go) => { K.sent += a[4] ? a[4] * a[2].BYTES_PER_ELEMENT : a[2].byteLength - (a[3] || 0) * (a[2].BYTES_PER_ELEMENT || 1); go(); });
  wrap("bufferData", (a, go) => { put("buf", bound["b" + a[0]], typeof a[1] === "number" ? a[1] : a[1] ? a[1].byteLength : 0); go(); }); wrap("deleteTexture", drop("tex")); wrap("deleteBuffer", drop("buf"));
}
// one share of the town. also in the page
async function visit([job, jobs, dice, at]) {
  const T0 = performance.now(), K = window.__k, stream = WORLD.stream; WORLD.stream = (x, y, r) => stream(x, y, r, 1e9);      // blocks finish loading no matter how slow this machine is
  K.draw = false; K.step(2); MAIN.play(); SAVE.quality = "fixed"; MAIN.setLevel(1); R3.allCars(); K.step(5); if (typeof FAR !== "undefined") while (FAR.busy) K.step(1);      // the far view gets built a bit at a time
  for (let i = 0, was = -1, same = 0; i < 60 && same < 4; i++) { const n = CREW.folks.length + CREW.pets.length; same = n && n === was ? same + 1 : 0; was = n; await new Promise(r => setTimeout(r, 500)); }
  const spots = [], seen = new Set(), rows = [], blocks = {}; for (const r of MAP.roads) if (r.c <= 6) for (let i = 0; i < r.p.length; i += 2) { const k = Math.round(r.p[i] / 260) + "," + Math.round(r.p[i + 1] / 260); if (!seen.has(k)) { seen.add(k); spots.push([r.p[i], r.p[i + 1], MAP.names[r.n] ? streetName(MAP.names[r.n]) : ""]); } }
  const col = p => Math.round(p[0] / 260); spots.sort((a, b) => col(a) - col(b) || (col(a) & 1 ? b[1] - a[1] : a[1] - b[1]));      // up one column and down the next, so the next stop is close by
  let from = Math.floor(spots.length * job / jobs), to = Math.floor(spots.length * (job + 1) / jobs); if (at) { from = spots.map((s, i) => [Math.hypot(s[0] - at[0], s[1] - at[1]), i]).sort((a, b) => a[0] - b[0])[0][1]; to = from + 1; } Object.assign(env, { frozen: true, forced: "clear", hour: 15, rain: 0, wet: 0, cloudy: 0 }); if (typeof SKY !== "undefined") SKY.june = true;      // same sun every time, or december's long shadows count as something you added
  zoomMul = 1;
  // the second worst of five frames. the height map redraws now and then, and one frame like that isn't what it costs to look at a place
  const five = () => { const c = [], q = [], u = []; for (let i = 0; i < 5; i++) { K.step(1); c.push(K.calls); q.push(K.tris); u.push(K.sent); } return [c, q, u].map(l => l.sort((a, b) => b - a)[1]); };
  // --at: what every triangle at one spot belongs to. the name of the thing, and what it was getting drawn for
  let mine = null; const bill = {}; if (at) { if (R3.names) R3.names(); const R = R3.renderer, draw = R.renderBufferDirect, sizes = new THREE.Vector2(); R.renderBufferDirect = function (cam, sc, g, m, o, gr) { const b = K.tris; draw.call(R, cam, sc, g, m, o, gr); if (!mine) return; const t = R.getRenderTarget(); if (!t) R.getDrawingBufferSize(sizes); let n = o; while (n && !n.name) n = n.parent; const k = `${t ? t.width + "x" + t.height : "screen"}${cam.isOrthographicCamera ? " flat" : ""} | ${o.name || (n && n.name) || m.name || m.type}${o.isInstancedMesh ? " x" + o.count : ""} (${Math.round((K.tris - b) / (o.isInstancedMesh && o.count || 1))} each)`, e = mine[k] = mine[k] || [0, 0]; e[0] += K.tris - b; e[1]++; }; }
  for (let i = from; i < to; i++) {
    const [x, y, n] = spots[i]; K.seed(dice + i); for (const l of [cars, people]) for (let j = l.length - 1; j >= 0; j--) if (l[j] !== car && !l[j].keep && (l[j].mode || l[j].walk)) l.splice(j, 1);      // fresh traffic off the same dice, or how busy it is depends on the last stop
    stream(x, y, -80, 1e9); for (let j = 0; j < 122; j++) stream(x, y, -80, 0); MAIN.warp(x, y);      // drops every block farther than 620 m, so a spot costs the same no matter where we were before. the first one finishes whatever block was half built. finishing one starts the count to 120 over, and then nothing got dropped
    for (const cam of typeof COCKPIT === "undefined" ? [0, 2] : [0, 2, 4]) { env.camMode = cam; scale = Math.min(innerWidth, innerHeight * 1.25) / 74; let calls = 0, tris = 0, sent = 0; K.step(cam ? 3 : 12); if (typeof LOD !== "undefined") while (LOD.busy) { await new Promise(r => setTimeout(r, 20)); if (!LOD.busy) K.step(2); } for (const back of cam === 2 ? [false, true] : [false]) { keys.behind = back; if (at) { mine = bill[cam + (back ? " looking back" : "")] = {}; K.step(1); mine = null; } const [c, q, u] = five(); sent = Math.max(sent, u); calls = Math.max(calls, c); tris = Math.max(tris, q); } keys.behind = false; rows.push({ cam, x: Math.round(x), y: Math.round(y), n, calls, tris, sent }); }
    if (at) return { spot: [x, y, n], bill, rows }; weigh(blocks); if (i % 8 === 0) await new Promise(r => setTimeout(r));
  }
  // every picture and every shape that isn't part of a block, whether or not anybody's looked at it yet. it used to be whatever had been
  // seen so far, and that came out different every time
  const hold = v => { if (v && v.isTexture && !v.isRenderTargetTexture && v.image && (v.image.width || v.image.data)) try { R3.renderer.initTexture(v); } catch (e) { } };
  R3.scene.traverse(m => { for (const q of [m.material].flat()) if (q) { for (const k in q) hold(q[k]); for (const k in q.uniforms) hold(q.uniforms[k].value); } }); for (const k in U) hold(U[k].value);
  // --pictures: every one of them by name, so you can see who's hogging it
  const who = new Map(), call = (v, n) => { const g = v && v.isTexture && R3.renderer.properties.get(v).__webglTexture; if (g && !who.has(g)) who.set(g, n); }; for (const k in U) call(U[k].value, "U." + k); for (const k in WORLD.mats) for (const q in WORLD.mats[k]) call(WORLD.mats[k][q], k + "." + q);
  R3.scene.traverse(m => { for (const q of [m.material].flat()) if (q) { for (const k in q) call(q[k], (m.name || q.name || m.type) + "." + k); for (const k in q.uniforms) call(q.uniforms[k].value, (m.name || q.name || m.type) + "." + k); } });
  const pictures = [...K.info].map(([o, t]) => [K.size.get(o) || 0, who.get(o) || "no name", t]).sort((a, b) => b[0] - a[0]);
  // the towns bring their own signs, and which ones happened to be loaded when we stopped is luck. so: everything that isn't a town's, and the most the towns could ever add at one spot
  const own = pictures.filter(p => p[1].includes("@")).reduce((a, p) => a + p[0], 0), towns = {}; let most = [0, 0, 0];
  if (!job && typeof TOWNS !== "undefined") {
    for (const w of TOWNS.all) { const [a, b, c, d] = w.near.bounds; let up = TOWNS.here.has(w.id); if (!up) { const p = TOWNS.bring((a + c) / 2, (b + d) / 2); if (p) p.then(() => { up = true; }, () => { up = true; }); for (let i = 0; i < 4000 && p && !up; i++) { K.step(1); await new Promise(r => setTimeout(r)); } }
      const seen = new Set(); for (const k in WORLD.mats) if (k.endsWith("@" + w.id)) for (const v of Object.values(WORLD.mats[k])) if (v && v.isTexture) { hold(v); const g = R3.renderer.properties.get(v).__webglTexture; if (g && !seen.has(g)) { seen.add(g); towns[w.id] = (towns[w.id] || 0) + (K.size.get(g) || 0); } } }
    const far = (w, x, y) => { const [a, b, c, d] = w.near.bounds; return Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d)); }, at = [...spots, ...TOWNS.all.map(w => [(w.near.bounds[0] + w.near.bounds[2]) / 2, (w.near.bounds[1] + w.near.bounds[3]) / 2])];
    for (const [x, y] of at) { const n = TOWNS.all.reduce((a, w) => a + (far(w, x, y) < 2700 ? towns[w.id] || 0 : 0), 0); if (n > most[0]) most = [n, Math.round(x), Math.round(y)]; }      // 2700 is FIT.go on a normal phone
  }
  // anything there's a lot of has to come with simple versions for when it's far off, and it gets those by going through `inst` (README, "simple from far away")
  const skips = []; if (typeof LOD !== "undefined") R3.scene.traverse(m => { const g = m.geometry, n = m.isInstancedMesh && !m.whole && !m.pile && g.attributes.position ? (g.index || g.attributes.position).count / 3 : 0; if (n > 300) skips.push(`${m.name || m.material.name || "something with no name"}, ${n} triangles each`); });
  return { skips, ms: performance.now() - T0, rows, pictures, towns, most, tex: K.tex, plain: pictures.reduce((a, p) => a + p[0], 0) - own, rest: weigh({}), blocks, folks: CREW.folks.length };

  // how big each standing block is, by where it is: [all of it but the trim, the trim, the close up stuff]. gives back the size of everything that isn't in a block
  function weigh(to) {
    const now = {}, seen = new Set(); let rest = 0; const one = l => { if (!l || seen.has(l)) return 0; seen.add(l); return l.byteLength; }, size = g => { let b = one(g.index && g.index.array) + (g.simple || []).reduce((a, i) => a + one(i.array), 0); for (const k in g.attributes) b += one(g.attributes[k].array || g.attributes[k].data.array); return b; };      // shapes share pieces, so each piece counts once
    R3.scene.traverse(m => { const g = m.geometry; if (!g) return; const b = size(g) + (m.isInstancedMesh ? m.instanceMatrix.array.byteLength : 0), s = g.boundingSphere; if (m.isInstancedMesh || m.matrixAutoUpdate || !(m.name in WORLD.mats || m.isLineSegments) || !s || s.radius > 400) { rest += b; return; } const k = Math.floor(s.center.x / 250) + "," + Math.floor(s.center.z / 250); (now[k] = now[k] || [0, 0, 0])[m.name === "kit2" ? 1 : m.name === "kit3" ? 2 : 0] += b; });
    for (const k in now) { const o = to[k] || [0, 0, 0]; to[k] = o.map((v, i) => Math.max(v, now[k][i])); } return rest;
  }
}
async function measure(web) {
  const sizes = {};
  const srv = http.createServer((q, r) => fs.readFile(path.join(web, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } const ext = path.extname(q.url.split("?")[0]) || ".html"; sizes[q.url.split("?")[0]] = /js|json|html|css|wasm/.test(ext) ? zlib.gzipSync(b, { level: 5 }).length : b.length; r.writeHead(200, { "content-type": TYPES[ext] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), errors = [];
  try {
    const open = async () => {
      const p = await (await browser.newContext({ viewport: { width: 915, height: 412 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage(); p.on("pageerror", e => errors.push(e.message)); p.setDefaultTimeout(180000);
      await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(spy);
      await p.goto(`http://localhost:${srv.address().port}/${arg("town") ? "?town=" + arg("town") : ""}`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 }); return p;
    };
    // the loading screen's pictures don't count. nothing waits on them, and how many you get depends on how long the rest takes. tools/artcheck.js keeps each one small
    const first = await open(), start = (await first.evaluate(() => ["/", ...performance.getEntriesByType("resource").filter(e => e.startTime < __k.ready).map(e => new URL(e.name).pathname).filter(u => !u.startsWith("/art/"))])).reduce((a, u, i, l) => a + (l.indexOf(u) === i && sizes[u] || 0), 0); if (arg("at")) { const { spot, bill, rows } = await first.evaluate(visit, [0, 1, +arg("seed", 409), arg("at").split(",").map(Number)]); console.log(spot.join(" ")); for (const q of rows) console.log(q.cam, q.calls, "calls", Math.round(q.tris), "triangles"); for (const c in bill) { console.log(`\ncamera ${c}`); const sum = {}; for (const [k, [t]] of Object.entries(bill[c])) { const [p, w] = k.split(" | "), q = p + " | " + w.replace(/ x\d+ .*| \(.*/, "").replace(/^(far car|car|glass|parts|tree) .*/, "$1s"); sum[q] = (sum[q] || 0) + t; } for (const [k, t] of Object.entries(sum).sort((a, b) => b[1] - a[1]).slice(0, 40)) console.log(String(Math.round(t)).padStart(8), k); console.log("\none by one"); for (const [k, [t, n]] of Object.entries(bill[c]).sort((a, b) => b[1][0] - a[1][0]).slice(0, 60)) console.log(String(Math.round(t)).padStart(8), String(n).padStart(4), k); } process.exit(0); }
    const pages = [first, ...await Promise.all(Array.from({ length: JOBS - 1 }, open))], parts = await Promise.all(pages.map((p, i) => p.evaluate(visit, [i, JOBS, +arg("seed", 409)])));
    if (errors.length) throw new Error("the game threw an error: " + errors[0]); if (parts.some(p => !p.folks)) throw new Error("the crew never loaded, so the memory number would be wrong");
    const rows = parts.flatMap(p => p.rows), worst = (cam, k) => rows.filter(r => r.cam === cam).reduce((a, b) => b[k] > a[k] ? b : a), MB = 1048576, at = r => `${r.n || "no name"} (${r.x}, ${r.y})`, m = {};
    for (const [n, cam] of [["down", 0], ["behind", 2], ["seat", 4]]) { if (!rows.some(r => r.cam === cam)) continue; const c = worst(cam, "calls"), t = worst(cam, "tris"); m["calls_" + n] = [c.calls, at(c)]; m["tris_" + n] = [t.tris / 1e6, at(t)]; }
    { const u = rows.reduce((a, b) => b.sent > a.sent ? b : a); m.sent = [u.sent / MB, at(u)]; }
    m.textures = [(Math.max(...parts.map(p => p.plain)) + parts[0].most[0]) / MB, parts[0].most[0] ? `(${parts[0].most.slice(1).join(", ")}), ${(parts[0].most[0] / MB).toFixed(1)} of it is towns` : ""]; if (arg("pictures")) for (const k in parts[0].towns) console.log(k, (parts[0].towns[k] / MB).toFixed(1), "mb"); if (arg("pictures")) for (const [b, n, t] of parts.reduce((a, b) => b.tex > a.tex ? b : a).pictures.slice(0, +arg("pictures"))) console.log((b / MB).toFixed(2).padStart(7), "mb ", n.padEnd(28), t);
    // the most that can be loaded at once: a spot, and every block that's still hanging around when you drive through it. WORLD.keep says how far off that is, and it only looks every 120 frames, so it can be another 120 m
    const blocks = Object.assign({}, ...parts.map(p => p.blocks)), keep = 120 + await first.evaluate(() => WORLD.keep ? WORLD.keep(620) : 1320), trim = await first.evaluate(() => WORLD.keep ? 350 : 1440), list = Object.entries(blocks).map(([k, v]) => [...k.split(",").map(q => (+q + 0.5) * 250), ...v]), here = r => list.reduce((a, [x, y, b, t, u]) => { const d = Math.hypot(x - r.x, y - r.y); return a + (d < keep ? b : 0) + (d < trim ? t : 0) + (d < 290 ? u : 0); }, 0);      // the last one is the close up stuff, NEAR in world.js
    { const l = rows.filter(r => r.cam === 2).map(r => [here(r), r]), t = l.reduce((a, b) => b[0] > a[0] ? b : a); if (arg("weigh")) console.log("not in a block", parts.map(p => (p.rest / MB).toFixed(1)).join(", "), "blocks", (t[0] / MB).toFixed(1), "whole town", (list.reduce((a, l) => a + l[2] + l[3] + l[4], 0) / MB).toFixed(1), "heaviest", JSON.stringify(list.sort((a, b) => b[2] + b[3] - a[2] - a[3]).slice(0, 6).map(l => l.map(v => v > 9999 ? +(v / MB).toFixed(1) : v)))); m.shapes = [(t[0] + Math.max(...parts.map(p => p.rest))) / MB, at(t[1])]; } m.download = [start / MB]; return { skips: [...new Set(parts.flatMap(p => p.skips))], m, rows };
  } finally { await browser.close(); srv.close(); }
}
const LABEL = { calls_down: "draw calls, straight down", calls_behind: "draw calls, behind the car", calls_seat: "draw calls, driver's seat", tris_down: "million triangles, straight down", tris_behind: "million triangles, behind the car", tris_seat: "million triangles, driver's seat", sent: "mb sent to the chip every frame", textures: "pictures in memory, mb", shapes: "shapes in memory, mb", download: "download before you can play, mb" };
(async () => {
  const read = f => JSON.parse(fs.readFileSync(f)), web = path.resolve(arg("web", path.join(__dirname, "../web"))); if (arg("count")) { fs.writeFileSync(arg("count"), JSON.stringify(await measure(web))); return; }
  const base = arg("base"), now = arg("now") ? read(arg("now")) : await measure(web), was = arg("was") ? read(arg("was")) : base ? await measure(path.resolve(base)) : null, f = v => v < 10 ? v.toFixed(2) : String(Math.round(v)), over = [];
  const T = [`| what | ${was ? "main | " : ""}this one | limit | room left | worst spot |`, `|---|${was ? "---|" : ""}---|---|---|---|`];
  for (const n of now.skips) over.push(`no simple version for far away: ${n}. make it with inst, README "simple from far away"`);
  for (const k in LABEL) { if (!now.m[k]) continue; const [v, spot] = now.m[k], lim = LIMITS[k]; if (v > lim) over.push(`${LABEL[k]}: ${f(v)}, the limit is ${f(lim)}${spot ? `, at ${spot}` : ""}`); T.push(`| ${LABEL[k]} | ${was ? (was.m[k] ? f(was.m[k][0]) : "") + " | " : ""}${f(v)} | ${f(lim)} | ${v > lim ? "over" : Math.round((1 - v / lim) * 100) + "%"} | ${spot || ""} |`); }
  const text = (over.length ? "over budget.\n\n" + over.map(o => "- " + o).join("\n") : "under budget.") + "\n\n" + T.join("\n"); console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, "## what this asks of a phone\n\n" + text + "\n"); if (arg("json")) fs.writeFileSync(arg("json"), JSON.stringify(now, null, 1));
  if (over.length) { if (process.env.GITHUB_ACTIONS) for (const o of over) console.log("::error::" + o); process.exit(1); }
})().catch(e => { console.error("the check itself broke: " + e.message); process.exit(2); });
