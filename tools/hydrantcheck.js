// is the big leopard hydrant still standing, and does it fall right? opens the real game, runs into it slow, then fast from every side.
// node tools/hydrantcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime: false }));
}
function run() {
  const out = [], H = HYDRANT, C = H.C, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)); let puffs = 0; const puff = R3.puff; R3.puff = p => { if (p.vz >= 9 && Math.hypot(p.x - C.x, p.y - C.y) < 0.1) puffs++; return puff(p); };
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; env.forced = "clear"; env.rain = 0; MAIN.play(); step(1); env.hour = 14; env.frozen = 1;
  const go = (x, y) => { if (car !== player) GAME.leave(true); Object.assign(player, { x, y, z: 0, vx: 0, vy: 0 }); camX = x; camY = y; step(0.5); }, it = k => WORLD.near(C.x, C.y, 5).flatMap(c => c.things || []).find(t => t.k === k), box = () => BUMP.near(C.x, C.y, 2).find(e => e.k === "bighydrant"), mend = () => { WORLD.mend(C.x, C.y); step(0.5); };
  go(289, 27); say("it's there, and the plaque too", it("bighydrant") && it("plaque")); say("it's on the map", WORLD.landmarks.some(l => l.n === H.NAME)); say("nothing standing in front of it", !WORLD.near(C.x, C.y, 5).flatMap(c => c.props).some(p => Math.hypot(p.x - C.x, p.y - C.y) < 4), WORLD.near(C.x, C.y, 5).flatMap(c => c.props).filter(p => Math.hypot(p.x - C.x, p.y - C.y) < 4).map(p => p.k));
  const r = nearestRoad(C.x, C.y, 40, false, 6); say("out of the road and off the building", r.d > r.s.r.w / 2 + 2 && [0, 1, 2, 3, 4, 5, 6, 7].every(i => !buildingAt(C.x + Math.cos(i * 0.785) * 2, C.y + Math.sin(i * 0.785) * 2)), r.d.toFixed(1));
  const ride = v => { const x = v < 9 ? 289.5 : 283, y = C.y, c = makeVehicle("sedan", x, y, Math.PI / 2, { hp: 500 }); cars.push(c); go(x, y + 3); GAME.enterNow(c); c.vx = v; for (let i = 0; i < 90 && !(it("bighydrant") || {}).hit; i++) { c.vx = Math.max(c.vx, i < 40 ? v : 0); __k.step(1); } return c; }, off = c => { GAME.leave(true); cars.splice(cars.indexOf(c), 1); };
  { const c = ride(3); say("a slow bump doesn't do it", !it("bighydrant").hit && c.x > 290 && c.x < C.x - 2, c.x.toFixed(1)); off(c); } { const c = ride(18); say("40 miles an hour does", it("bighydrant").hit && !c.dead, `hp ${Math.round(c.hp)}`); puffs = 0; for (let i = 0; i < 60; i++) for (const f of hooks.frame) try { f(1 / 60, 0); } catch (e) {} say("and there's water", puffs > 60, puffs); off(c); }
  { const bad = []; for (let i = 0; i < 24; i++) { mend(); const a = i / 24 * Math.PI * 2; GAME.smash(box(), Math.cos(a) * 14, Math.sin(a) * 14); step(3); const t = it("bighydrant"), s = Math.sin(t.fa), k = -Math.cos(t.fa); if (t.th < 1.5) bad.push(i + " still up"); for (let d = 0; d <= H.TALL; d += 0.4) for (const w of [-1.4, 0, 1.4]) if (buildingAt(t.x + s * d - k * w, t.y + k * d + s * w)) { bad.push(i); d = 99; break; } } say("hit from any side, it never lands in the building", !bad.length, bad.join(" ")); }
  mend(); say("and it can go back up", it("bighydrant") && !it("bighydrant").hit); return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set(), p = await browser.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message));
  await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 });
  const all = await p.evaluate(run); await browser.close(); srv.close();
  for (const [what, ok, more] of all) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); for (const e of broke) console.log("error in the game: " + e); process.exit(all.every(r => r[1]) && !broke.size ? 0 : 1);
})();
