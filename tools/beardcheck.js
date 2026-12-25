// does the ad at the end play, move along, link to the right place and let you go? opens the real game with ?ad on the address, then looks at the billboards.
// node tools/beardcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp", ".svg": "image/svg+xml" };
function setup() {      // frames stepped by hand, nothing drawn
  const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } }; Element.prototype.requestFullscreen = () => Promise.reject();
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {};
}
async function run() {
  const out = [], S = GAME.S, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)), up = async () => { for (let i = 0; i < 100 && !BEARD.on; i++) await new Promise(r => setTimeout(r, 50)); return BEARD.on; }, ad = document.getElementById("ad"), text = () => ad.textContent;
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; MAIN.play(); step(2); say("?ad starts it", await up()); say("the game holds still for it", S.state === "pause");
  const x = car.x; car.vx = 5; step(1); say("nothing moves back there", car.x === x); car.vx = 0; let seen = [text()]; for (let i = 0; i < 40 * 4 && !document.getElementById("ad-x"); i++) { step(0.25); if (text() !== seen[seen.length - 1]) seen.push(text()); }
  say("it gets to the end by itself", document.getElementById("ad-x"), seen.length + " cards"); say("the card before that gives it away", /whole game was an ad/.test(seen[seen.length - 2])); say("real logo's on the bottle", ad.querySelectorAll("#ad-b path").length > 3);
  const a = document.getElementById("ad-go"); say("the link goes to the real store", a && new URL(a.href).hostname === "www.texasbeardcompany.com" && a.rel.includes("noopener")); BEARD.key("PadRight"); say("a controller can get to it", document.activeElement === a); BEARD.key("PadLeft"); BEARD.key("PadA"); say("keep driving works", !BEARD.on && S.state === "play" && ad.hidden);
  for (const f of hooks.won) f(true); await up(); say("winning plays it too", BEARD.on); step(1); BEARD.key("Space"); say("a button skips ahead", BEARD.card === 1, BEARD.card); BEARD.key("Escape"); say("escape goes to the last card", document.getElementById("ad-x")); BEARD.key("Escape"); say("and again gets you out", !BEARD.on && S.state === "play");
  for (const [bx, by, r] of BEARD.AT) {
    if (car !== player) GAME.leave(true); Object.assign(player, { x: bx + 12, y: by + 12, z: 0 }); camX = bx; camY = by; step(1); const t = WORLD.near(bx, by, 5, 1).flatMap(c => c.things || []).filter(q => q.k === "itchy");
    const legs = [-4, 4].map(e => [bx - Math.sin(r) * e, by + Math.cos(r) * e]), road = Math.min(...legs.flatMap(([x, y]) => query(x - 60, y - 60, x + 60, y + 60, "segs").map(s => Math.sqrt(segDist2(x, y, s.ax, s.ay, s.bx, s.by)) - s.r.w / 2)));
    say(`billboard at ${bx}, ${by} is up, and not in the road`, t.length === 1 && road > 1 && !legs.some(l => buildingAt(...l)), road.toFixed(1) + " m");
  }
  const gap = (x, y) => Math.min(99, ...query(x - 60, y - 60, x + 60, y + 60, "segs").map(s => Math.sqrt(segDist2(x, y, s.ax, s.ay, s.bx, s.by)) - s.r.w / 2)), up1 = (x, y, k) => { Object.assign(player, { x: x + 12, y: y + 12, z: 0 }); camX = x; camY = y; step(1); return WORLD.near(x, y, 5, 1).flatMap(c => c.things || []).filter(q => q.k === k).length; };
  const [gx, gy] = BEARD.BIG; say("the giant bottle's up, and not in the road", up1(gx, gy, "bigbottle") === 1 && gap(gx, gy) > 3 && !buildingAt(gx, gy), gap(gx, gy).toFixed(1) + " m"); const Y = BEARD.yard();
  say("yard signs, none in a road or a building", Y.length > 20 && Y.every(s => gap(s[0], s[1]) > 1 && !buildingAt(s[0], s[1])), Y.length + " of them"); say("the first few got put out", Y.slice(0, 4).every(s => up1(s[0], s[1], "yardsign") === 1));
  const fuzz = t => { let n = 0; for (let i = 0; i < 200; i++) if (BEARD.hair(makeVehicle(t, 0, 0, 0, {}))) n++; return n / 200; }, some = [fuzz("sedan"), fuzz("cop")]; say("some cars have beards, more cops have mustaches", some[0] > 0.05 && some[0] < 0.3 && some[1] > 0.35 && some[1] < 0.65, some.join(", "));
  const prints = () => { const l = new Set(), b = document.getElementById("o-print"); for (let i = 0; i < 40; i++) { b.onclick(); l.add(SAVE.fit.print); } return l; }; SAVE.won = 0; const a0 = prints(); SAVE.won = 11; const a1 = prints(); say("the texas beard co shirt's only for people who won", a0.has("itchy?") && !a0.has("texas beard co") && a1.has("texas beard co"));
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await browser.newPage(), broke = new Set(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message));
  await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); await p.goto(`http://localhost:${srv.address().port}/?ad`);
  await p.evaluate(() => { window.__pump = setInterval(() => __k.step(1), 20); }); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 300 }); await p.evaluate(() => clearInterval(__pump));
  const l = await p.evaluate(run); await browser.close(); srv.close();
  for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); for (const e of broke) console.log("error in the game: " + e); process.exit(l.every(r => r[1]) && !broke.size ? 0 : 1);
})();
