// are all the cats home, and do they stay out of the way? opens the real game and goes to every house: counts them, lets them wander for
// a while, runs a car through the yard, knocks over what they're sitting on, makes it rain, and stands still to see who comes over.
// node tools/catcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" }, HOUSES = { bones: 4, mama: 20, methica: 6 };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", "{}");
}
function run([name, want]) {
  const out = [], say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), h = CATS.HOMES.find(q => q.n === name), H = (x, y) => [h.x + x, h.y + y]; env.trafficMul = 0; MAIN.play(); __k.step(2); MAIN.warp(h.x, h.y); WORLD.stream(h.x, h.y, 150, 1e9); __k.step(45);
  // just the cats, not the whole game, so an hour goes by quick. every step, nobody's in a wall and nobody's lost
  let lost = 0, walled = 0, broke = 0; const look = () => { for (const c of CATS.cats) { if (!c.P.every(Number.isFinite) || !Number.isFinite(c.x + c.y + c.z + c.a)) broke++; if (Math.hypot(c.x - h.x, c.y - h.y) > 50) lost++; if (c.z < 0.4 && c.st !== "hop" && buildingAt(c.x, c.y)) walled++; } }, live = s => { for (let t = 0; t < s; t += 0.05) { U.uT.value += 0.05; CATS.tick(0.05); look(); } };
  say(`${want} cats`, CATS.home === h && CATS.cats.length === want, CATS.cats.length); const at = CATS.cats.map(c => [c.x, c.y]); say("one cat to a spot", at.every((a, i) => at.every((b, j) => i === j || Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.25)));
  const far = at.map(() => 0); for (let k = 0; k < 120; k++) { live(5); CATS.cats.forEach((c, i) => far[i] = Math.max(far[i], Math.hypot(c.x - at[i][0], c.y - at[i][1]))); } say("every one of them goes somewhere in ten minutes", far.every(d => d > 1), far.map(d => d.toFixed(0)).join(" "));
  // the game's own car, right down the driveway and over the yard, over and over
  const v = car, B = BUMP; let hit = 0, close = 0, deep = 0; const lines = { bones: [[-16, -11.5, 8, -12.6], [-14, 3, 4, 5]], mama: [[20.8, 20, 20.8, -22], [26, 9.4, 14.8, 9.6]], methica: [[-3, -32, -3, -13], [13, -10, 2, -10]] }[name];
  for (let k = 0; k < 12; k++) { const l = lines[k % 2], sp = [6, 12, 20, 30][k % 4], [x0, y0] = H(l[0], l[1]), [x1, y1] = H(l[2], l[3]), L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(x1 - x0, y0 - y1); live(25); for (let d = -10; d < L; d += sp * 0.02) { Object.assign(v, { x: x0 + (x1 - x0) * d / L, y: y0 + (y1 - y0) * d / L, a, vx: Math.sin(a) * sp, vy: -Math.cos(a) * sp }); U.uT.value += 0.02; CATS.tick(0.02); look(); const b = B.carBox(v); for (const c of CATS.cats) if (c.z < 0.5) { const r = B.round(c.x, c.y, 0.02, b); if (r) { hit++; deep = Math.max(deep, r[2]); } else if (Math.hypot(c.x - v.x, c.y - v.y) < 5) close++; } } v.vx = v.vy = 0; }
  say("no car ever runs one over", !hit, `${close} close calls, ${hit} times under it, ${deep.toFixed(2)} m`); Object.assign(v, { x: h.x + (name === "bones" ? -20 : 24), y: h.y - (name === "methica" ? 40 : 0), vx: 0, vy: 0 });
  { const p = h.spots.find(s => s[3] && s[3].on); if (p) { const c = CATS.cats[0], [x, y] = H(p[0], p[1]), S = { x, y, z: p[2], ...p[3], s: p }; Object.assign(c, { x, y, z: p[2], st: "rest", spot: S, path: null, come: 0, t: 1e9 }); live(1); const sat = c.spot === S; for (const e of B.near(x, y, S.r || 0.3)) if (e.k === S.on) B.knock(e, 5, 0); live(3); say(`knock over the ${S.on} and it gets off`, sat && c.z < 0.4, c.z.toFixed(2)); } }
  env.rain = 0.8; live(120); const dry = CATS.cats.filter(c => c.spot && c.spot.dry).length; say("they don't sit out in the rain", dry >= Math.min(want, h.spots.filter(s => s[3] && s[3].dry && (!s[3].on || B.near(h.x + s[0], h.y + s[1], s[3].r || 0.3).some(e => e.k === s[3].on))).length) * 0.7, `${dry} under something`); env.rain = 0; live(60);
  GAME.leave(true); const [px, py] = H(...{ bones: [-6, -11.5], mama: [17.5, 9.4], methica: [-5, -16] }[name]); Object.assign(player, { x: px, y: py, z: 0, vx: 0, vy: 0 }); live(25); const came = CATS.cats.filter(c => Math.hypot(c.x - px, c.y - py) < 3).length; say("stand still and some of them come over", came > 0, came);
  { player.vx = 6; live(1.5); player.vx = 0; } say("nobody's in a wall", !walled, walled); say("nobody wandered off", !lost, lost); say("nobody's bones came apart", !broke, broke);
  const t = performance.now(); for (let i = 0; i < 400; i++) CATS.tick(0.016); out.push(["(how long they take to think)", true, ((performance.now() - t) / 400).toFixed(2) + " ms a frame"]); MAIN.warp(-650, 60); __k.step(60); say("they're gone when you leave", !CATS.cats.length); return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set();
  const all = await Promise.all(Object.entries(HOUSES).map(async q => {
    const p = await (await browser.newContext()).newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.stack || e.message));
    await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden && BUMP.DIM.trailer && BUMP.DIM.birdbox, null, { polling: 200 }); return [q[0], await p.evaluate(run, q)];
  })); await browser.close(); srv.close();
  for (const [n, l] of all) { console.log("\n" + n); for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); }
  for (const e of broke) console.log("error in the game: " + e); process.exit(all.flatMap(a => a[1]).every(r => r[1]) && !broke.size ? 0 : 1);
})();
