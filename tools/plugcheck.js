// do the shameless plugs work? the links, the button by the big one, the boards, and does it fall over. opens the real game, nothing drawn, about 20 seconds.
// node tools/plugcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime: false }));
}
function run() {
  const out = [], P = PLUG, C = P.C, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)), $ = i => document.getElementById(i); let opened = []; window.open = (...a) => { opened.push(a); return null; };
  const tap = i => { opened = []; $(i).click(); return opened.length === 1 && opened[0][0] === P.SHOP && /noopener/.test(opened[0][2]); }; say("it goes to the real shop", /^https:\/\/shop\.boomont\.com\//.test(P.SHOP));
  say("the title button opens it, and doesn't start the game", tap("b-shop") && GAME.S.state === "title"); R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; env.forced = "clear"; env.rain = 0; MAIN.play(); step(1); env.hour = 14; env.frozen = 1; say("so does the menu", tap("b-shop2"));
  const go = (x, y) => { if (car !== player) GAME.leave(true); Object.assign(player, { x, y, z: 0, vx: 0, vy: 0, hp: 100 }); camX = x; camY = y; step(0.6); }, it = k => WORLD.near(C.x, C.y, 20).flatMap(c => c.things || []).find(t => t.k === k), near = P.at(2, 8);
  say("no button when you're nowhere near it", $("plug").hidden); go(near.x, near.y); say("the plug, the outlet and the sign are there", it("bigplug") && it("outlet") && it("plugsign")); say("it's on the map once", WORLD.landmarks.filter(l => l.n === P.NAME).length === 1); say("there's a button next to it", !$("plug").hidden && tap("plug"));
  { const bad = []; for (const [u, v, r] of [[0, 0, 3], [-3.4, -1.6, 2], [...P.WALL, 1.8], [...P.SIGN, 2.3]]) { const q = P.at(u, v), n = nearestRoad(q.x, q.y, 60, false, 6); if (n.d < n.s.r.w / 2 + r) bad.push("in the road"); for (let i = 0; i < 12; i++) if (buildingAt(q.x + Math.cos(i * 0.524) * r, q.y + Math.sin(i * 0.524) * r)) bad.push("in a building"); } say("out of the road, off the buildings", !bad.length, bad.join()); }
  GAME.setStars(2); step(0.5); say("no button with cops on you", $("plug").hidden); GAME.setStars(0);
  say("two boards are ads, and they fit", P.ADS.every(([i, l]) => BOARDS.list[i] && BOARDS.list[i].say === l && l.every(t => t.length <= 16 && [...t].every(k => k === " " || BOARDS.FONT[k])))); { const words = []; const s = BOARDS.list.filter(b => b.say.join().includes("shop.")).length; say("the rest still rhyme", s === 2 && BOARDS.list.length > 6, `${s} of ${BOARDS.list.length}`); }
  for (const k of ["bigplug", "outlet", "plugsign"]) { go(near.x, near.y); const t = it(k), e = BUMP.near(t.x0, t.y0, 2).find(e => e.k === k); say(k + " falls over", e && (GAME.smash(e, 14, 3), step(3), it(k).hit)); }
  WORLD.mend(C.x, C.y); step(0.5); say("and goes back up", it("bigplug") && !it("bigplug").hit);
  { const big = HUD.big, said = []; HUD.big = (a, b, c = "") => { if (/wasted|busted/.test(a)) said.push(c); big(a, b, c); }; for (let i = 0; i < 4; i++) { const f = GAME.on.death; for (const g of f) g(i % 2 ? "busted" : "wasted"); } HUD.big = big; say("a line the first time, then every third", said.length === 2 && said.every(t => t.includes("shop.boomont.com")), said.join(" / ")); }
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set(), p = await browser.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message));
  await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden && window.PLUG, null, { polling: 200 });
  const all = await p.evaluate(run); await browser.close(); srv.close();
  for (const [what, ok, more] of all) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); for (const e of broke) console.log("error in the game: " + e); process.exit(all.every(r => r[1]) && !broke.size ? 0 : 1);
})();
