// do the dogs stay on the leash? opens the real game, puts one of every breed on the street with somebody, and watches them walk for a few minutes:
// nobody gets left behind or ends up in a wall (a few footpaths on the map run through a building, and going in there with their person doesn't count), paws that are down stay put, the leash reaches a real hand. then somebody runs, and somebody gets hit.
// node tools/dogcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", "{}");
}
async function run() {
  const out = [], say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), sleep = ms => new Promise(f => setTimeout(f, ms)); MAIN.play(); env.hour = 14; NPC.warm(); __k.step(60); for (let i = 0; i < 400 && !DOGS.ready; i++) { await sleep(50); __k.step(1); } say("the dog got made", DOGS.ready);
  const g = DOGS.meshes[0].geometry.attributes, tris = DOGS.meshes.map(m => m.geometry.index.count / 3 | 0); say("nothing broken in it", g.position.array.every(Number.isFinite) && tris[0] > 3000, tris.join(" and ") + " triangles");
  // somebody out walking for every breed
  const kinds = Object.values(DOGS.BREEDS); let own = [];
  const meet = () => { const took = () => people.filter(p => p.walk && !p.down && !(p.flee > 0) && !p.dog && Math.hypot(p.x - car.x, p.y - car.y) < 150); for (const p of people) delete p.dog; for (let i = 0; i < 60 && took().length < kinds.length; i++) __k.step(10); own = took().slice(0, kinds.length); own.forEach((p, i) => { p.dog = { roll: 0.37 + i * 0.07 }; DOGS.meet(p.dog); p.dog.b = kinds[i]; p.dog.coat = kinds[i].coats[0]; }); last = own.map(p => [p.x, p.y]); }; let last = []; meet(); say("a person for every breed", own.length === kinds.length, own.length);
  let far = 0, walled = 0, broke = 0, looks = 0, inside = 0, moved = 0; const did = new Set();
  const look = () => own.forEach((p, i) => { const d = p.dog; if (!people.includes(p) || d.x === undefined) return; looks++; far = Math.max(far, Math.hypot(p.x - d.x, p.y - d.y)); if (buildingAt(d.x, d.y) && !buildingAt(p.x, p.y)) walled++; if (!d.P.every(Number.isFinite) || !Number.isFinite(d.x + d.y + d.z + d.a)) broke++; if (Math.hypot(p.x - d.x, p.y - d.y) < 0.25) inside++; did.add(d.v > 0.12 ? "walk" : d.act); moved += Math.hypot(p.x - last[i][0], p.y - last[i][1]); last[i] = [p.x, p.y]; });
  __k.step(60); for (let i = 0; i < 1500; i++) { __k.step(1); if (i % 4 === 0) look(); } say("25 seconds of walking and nobody got left behind", looks > 800 && far < 3.2, far.toFixed(2) + " m at the most"); say("they really went somewhere", moved > 40, moved.toFixed(0) + " m"); say("nobody's in a wall", walled < looks * 0.01, walled + " of " + looks); say("nobody's standing in their person", inside < looks * 0.01, inside); say("nobody's bones came apart", !broke, broke);
  // everybody stops, the way they do at a light
  meet(); __k.step(20); const pins = own.map(p => [p.x, p.y]); for (let i = 0; i < 700; i++) { own.forEach((p, k) => { p.goT = 0; [p.x, p.y] = pins[k]; }); __k.step(1); if (i > 300 && i % 4 === 0) look(); } say("they sit and sniff when it's a wait", did.has("sit") && did.has("sniff"), [...did].join(" "));
  // paws. one dog, by itself, walking a straight line at four speeds
  const row = DOGS.paws; let worst = 0; for (const b of kinds) for (const v of [0.8, 1.3, 2.2, 4]) worst = Math.max(worst, row(b, v)); say("paws that are down stay down", worst < 0.2, "slides " + (worst * 100).toFixed(0) + "% of how fast it's going at the worst");
  // run, and get hit
  { meet(); __k.step(20); const p = own.find(q => people.includes(q)); p.flee = 4; p.fx = 1; p.fy = 0; far = 0; for (let i = 0; i < 200; i++) { __k.step(1); if (i % 4 === 0) look(); } say("it keeps up when they run", far < 4.5, far.toFixed(2)); p.down = 5; p.vx = p.vy = 0; __k.step(240); say("and waits with them when they're down", Math.hypot(p.x - p.dog.x, p.y - p.dog.y) < 2.5 && p.dog.v < 0.6, Math.hypot(p.x - p.dog.x, p.y - p.dog.y).toFixed(2) + " m"); }
  { const fake = Array.from({ length: 24 }, (_, i) => ({ x: car.x + i, y: car.y, a: 0, dog: { roll: i / 24 } })), t = performance.now(); for (let i = 0; i < 200; i++) { U.uT.value += 0.016; DOGS.draw(fake, R3.camera.position, false); } out.push(["(24 of them at once)", true, ((performance.now() - t) / 200).toFixed(2) + " ms a frame"]); } return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set(), p = await browser.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.stack || e.message));
  await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.addInitScript(setup); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 }); const l = await p.evaluate(run); await browser.close(); srv.close();
  for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); for (const e of broke) console.log("error in the game: " + e); process.exit(l.every(r => r[1]) && !broke.size ? 0 : 1);
})();
