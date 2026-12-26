// drives around town and counts cars and people that show up or vanish while you're looking right at them.
// node tools/popcheck.js [movie] [down] [tilted] [behind] [seat] [--web folder] [--seed 409] [--list] [--max 40]
// movie is the stress test, cuts and all. the others are you driving the same streets in that view. all of them if you don't say.
// it opens the real game in a headless browser the size of a phone, steps the frames by hand and skips the drawing. takes a few minutes.
// something pops if it wasn't in the last frame, is in this one, and nothing's between it and the camera. walking out a door or coming around a corner doesn't count.
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright");
const args = process.argv.slice(2), arg = (n, d) => { const i = args.indexOf("--" + n); return i < 0 ? d : args[i + 1]; }, web = path.resolve(arg("web", path.join(__dirname, "../web")));
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
const CAMS = { down: 0, tilted: 1, behind: 2, seat: 4 }, ALL = ["movie", ...Object.keys(CAMS)], want = ALL.filter(k => args.includes(k)), JOBS = (want.length ? want : ALL), MAX = +arg("max", 0);

// in the page before the game: our own clock and dice, and nothing gets drawn
function setup() {
  let sd = 409; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f);
  window.__k = { seed: n => { sd = n; }, step(n) { for (let i = 0; i < n; i++) { t += 1000 / 30; for (const f of Q.splice(0)) f(t); } } };
  for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap", "invalidateFramebuffer"]) WebGL2RenderingContext.prototype[n] = () => {};
}
// one view, every scene in the movie. in the page
async function ride([cam, seed]) {
  const K = window.__k, stream = WORLD.stream; WORLD.stream = (x, y, r) => stream(x, y, r, 1e9); K.step(2); MAIN.play(); SAVE.quality = "fixed"; MAIN.setLevel(1); K.step(5); await new Promise(r => setTimeout(r, 3000)); while (FAR.busy) K.step(1);
  let inLM = () => true; hooks.frame.push((dt, night, f) => { inLM = f; });
  // is it on the screen, how tall in pixels, and is anything built in between
  const V = new THREE.Vector3(), M = new THREE.Matrix4(); let eye = [0, 0, 0], tall = 1;
  const look = () => { const c = R3.camera; M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); eye = [c.position.x, c.position.z, c.position.y]; tall = c.projectionMatrix.elements[5] * innerHeight / 2; };
  function px(a) {
    const h = a.isPed ? 1.7 : a.ht || 1.5, z = (a.z || 0) + h * 0.7; V.set(a.x, z, a.y).applyMatrix4(M); if (Math.abs(V.x) > 1 || Math.abs(V.y) > 1 || V.z > 1 || V.z < -1) return 0;
    const dx = a.x - eye[0], dy = a.y - eye[1], d = Math.hypot(dx, dy), far = Math.hypot(d, z - eye[2]), n = Math.ceil(d / 2.5); for (let i = 1; i < n; i++) { const t = i / n, b = buildingAt(eye[0] + dx * t, eye[1] + dy * t); if (b && (b.h || 5) > eye[2] + (z - eye[2]) * t) return 0; }
    return Math.max(h * Math.hypot(dx, dy) / far, a.len * eye[2] / far) / far * tall;
  }
  const pops = []; let was = new Map(), cut = true, secs = 0, scene = "", at = [0, 0];
  function watch(shot) {
    const now = new Map(), old = [M.clone(), eye, tall]; look(); if (Math.hypot(eye[0] - old[1][0], eye[1] - old[1][1]) > 12) cut = true;
    for (const l of [cars, people]) for (const a of l) if (a !== car && a !== player && !a.away && !a.crew && !a.hidden) now.set(a, a.isPed || inLM(a.x, a.y, 12) && !(a.vis < 0.02));
    const inside = a => a.job === "shop" && (buildingAt(a.x, a.y) || a.v && a.v.sat && Math.hypot(a.x - a.v.x, a.y - a.v.y) < 1.5);      // went in the store, or got in their truck
    const add = (a, how) => { const p = px(a) * (a.isPed || how === "vanished" ? 1 : a.vis ?? 1); if (p >= 1.5) pops.push({ how, scene, shot, t: Math.round(secs * 10) / 10, kind: a.isPed ? "person" : a.parked ? "parked" : "car", px: Math.round(p * 10) / 10, m: Math.round(Math.hypot(a.x - eye[0], a.y - eye[1])) }); };
    if (!cut) { for (const [a, on] of now) if (on && !was.get(a) && !inside(a)) add(a, was.has(a) ? "far edge" : "showed up"); for (const [a, on] of was) if (on && !now.get(a) && !a.mine && !inside(a)) add(a, now.has(a) ? "far edge" : "vanished"); }
    was = now; cut = false; secs += 1 / 30;
  }
  let D = null; const near = (l, s) => { const i = Math.max(0, Math.min(l.P.length - 1.001, s / 2)), k = i | 0, a = l.P[k], b = l.P[k + 1]; return a.map((v, j) => v + (b[j] - v) * (i - k)); };
  hooks.step.push(dt => {                                // the same streets with you behind the wheel. waits for whoever's in front, and moves them if they won't
    if (!D) return; const l = D.l, fx = Math.sin(car.a), fy = -Math.cos(car.a); let v = l.V[Math.min(l.V.length - 1, D.s / 2 + 1 | 0)], who = null;
    for (const o of NPC.near(car.x + fx * 20, car.y + fy * 20, 40)) { if (o === car || o === player) continue; const d = (o.x - car.x) * fx + (o.y - car.y) * fy; if (d < 1) continue; for (let s = 2; s < 50; s += 2) { const p = near(l, D.s + s); if (Math.hypot(p[0] - o.x, p[1] - o.y) < 2.4 && Math.abs((o.z || 0) - p[2]) < 2.5) { const q = Math.sqrt(10 * Math.max(0, s - 8)); if (q < v) { v = q; who = o; } break; } } }
    if (who && D.v < 1) { if ((D.stuck += dt) > 5) { D.stuck = 0; who.mine = 1; const L = who.isPed ? people : cars; if (L.includes(who)) L.splice(L.indexOf(who), 1); } } else D.stuck = 0;
    D.v = Math.max(Math.min(v, D.v + 5 * dt), D.v - 9 * dt); D.s = Math.min(l.len - 4, D.s + D.v * dt); const [x, y, z] = near(l, D.s), p = near(l, Math.max(0, D.s - 1.6)), q = near(l, Math.min(l.len - 0.1, D.s + 1.6)), a = Math.atan2(q[0] - p[0], p[1] - q[1]);
    Object.assign(car, { x, y, a, vx: Math.sin(a) * D.v, vy: -Math.cos(a) * D.v, av: 0, knock: 0, air: 0, vz: 0, drift: 0, hp: car.spec.hp, speedF: D.v }); if (Math.abs(car.z - z) > 0.4) car.z = z;
  });
  let sum = 0, n = 0, ahead = 0, went = 0, ms = 0, lx = 0, ly = 0; const step = NPC.step; NPC.step = dt => { const a = performance.now(); step(dt); ms += performance.now() - a; };
  for (const [i, q] of MOVIE.SCENES.entries()) {
    K.seed(seed + i * 1000); scene = q.name; D = null; const len = q.shots.reduce((a, b) => a + b[1], 0); MOVIE.set(cam === null ? q : { ...q, shots: [["behind", 999]] }, () => {}); if (cam !== null) { const l = MOVIE.line(q.go, q.fast); MOVIE.stop(); env.camMode = cam; camYaw = camBase = car.a; D = { l, s: 4, v: l.V[2] * 0.8, stuck: 0 }; }
    K.step(60); cut = true; look(); lx = car.x; ly = car.y; if (cam === null) { MOVIE.roll(); } let shot = MOVIE.shot;
    for (let k = 0; k < len * 30; k++) { K.step(1); if (cam === null && (MOVIE.shot !== shot)) { shot = MOVIE.shot; cut = true; } watch(cam === null ? shot && shot.name : ""); let c = 0, f = 0; for (const a of cars) if (a.mode === "lane") { const x = a.x - car.x, y = a.y - car.y; c++; if (Math.hypot(x, y) < 160 && x * Math.sin(car.a) - y * Math.cos(car.a) > 0) f++; } sum += c; ahead += f; n++; went += Math.hypot(car.x - lx, car.y - ly); lx = car.x; ly = car.y; if (cam === null && !MOVIE.cur.rolling) break; if (k % 60 === 0) await new Promise(r => setTimeout(r)); }
  }
  return { pops, secs, cars: sum / n, ahead: ahead / n, went, ms: ms / n };
}
(async () => {
  const srv = http.createServer((q, r) => { const u = q.url.split("?")[0].replace(/\/$/, "/index.html"); if (u === "/stress.js") { r.writeHead(200, { "content-type": "text/javascript" }); return r.end("const STRESS = { on: false };"); } fs.readFile(path.join(web, decodeURIComponent(u)), (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": TYPES[path.extname(u)] || "application/octet-stream" }); r.end(b); }); }).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), errs = []; let total = 0;
  const run = async job => {
    const p = await (await browser.newContext({ viewport: { width: 915, height: 412 } })).newPage(); p.setDefaultTimeout(1800000); p.on("pageerror", e => errs.push(e.message)); await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup);
    await p.goto(`http://localhost:${srv.address().port}/?stress`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 }); const { pops, secs, cars, ahead, went, ms } = await p.evaluate(ride, [job === "movie" ? null : CAMS[job], +arg("seed", 409)]); await p.context().close(); total += pops.length;
    const by = {}; for (const q of pops) { const k = `${q.kind} ${q.how}`; (by[k] = by[k] || []).push(q); }
    console.log(`\n${job}: ${pops.length} pops in ${Math.round(secs)} seconds. ${cars.toFixed(0)} cars driving around, ${ahead.toFixed(1)} of them ahead of you. you drove ${(went / 1609).toFixed(2)} miles, and traffic took ${ms.toFixed(1)} ms a frame`); for (const k in by) { const l = by[k].sort((a, b) => b.px - a.px); console.log(`  ${k}: ${l.length}, biggest ${l[0].px} px at ${l[0].m} m, half are over ${l[l.length >> 1].px} px`); }
    if (args.includes("--list")) for (const q of pops.sort((a, b) => b.px - a.px).slice(0, 25)) console.log("   ", JSON.stringify(q));
  };
  const todo = JOBS.slice(); await Promise.all([1, 2, 3].map(async () => { while (todo.length) await run(todo.shift()); })); await browser.close(); srv.close();
  for (const e of new Set(errs)) console.log("error in the game: " + e); process.exitCode = errs.length || total > MAX ? 1 : 0;
})().catch(e => { console.error("the check itself broke: " + e.message); process.exit(2); });
