// can you find the gun shops, and will they sell you one? opens the real game with cops off and on, looks at the map, and goes shopping.
// node tools/guncheck.js [--shots folder]
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web"), args = process.argv.slice(2), SHOTS = args.includes("--shots") ? args[args.indexOf("--shots") + 1] : "", FONT = path.join(__dirname, "../site/fonts/barlow-condensed-latin-800-normal.woff2");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn but the map
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, cash: 500 }));
}
function run(crime) {
  const out = [], S = GAME.S, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)), pawns = GAME.places.filter(p => p.kind === "pawn"), hint = () => document.getElementById("hint").textContent, counter = () => !document.getElementById("shop").hidden;
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; MAIN.play(); step(1); say("there's four of them", pawns.length === 4, pawns.length);
  HUD.openMap(true); const { view } = HUD.onMap; say("they're all on the map the second it opens", pawns.every(p => HUD.onMap.marks.some(m => m.ch === "gun" && m.q.x === p.x)));
  for (const p of pawns) { view.x = p.x; view.y = p.y; view.s = 0.4; HUD.lay(); const n = HUD.onMap.names.find(l => l.l.n === "guns" && l.at.q.x === p.x); say("zoomed in it says guns", n && n.box, n && n.at.q.n); } HUD.openMap(false);
  const rod = cars.find(c => c.type === "ratrod" && !c.away);
  for (const p of pawns) {
    Object.assign(rod, { x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, av: 0 }); if (car !== rod) { Object.assign(player, { x: p.x, y: p.y, z: p.z }); GAME.enterNow(rod); } step(0.5); say("pull up and it tells you what it is", crime ? /they sell guns. get out/.test(GAME.hint) : /cops and missions/.test(GAME.hint), hint());
    GAME.leave(true); Object.assign(rod, { x: p.x + 40, y: p.y + 40 }); Object.assign(player, { x: p.x, y: p.y, z: p.z, vx: 0, vy: 0 }); step(0.3); say(crime ? "walk up and they're open" : "cops off, they won't sell", counter() === crime && !!GAME.shop === crime, crime ? GAME.shop && GAME.shop.name : hint());
  }
  if (crime) { const had = SAVE.cash; GAME.buy(0); say("a pistol's $200 and it's in your hand", had - SAVE.cash === 200 && S.gun === "pistol" && S.guns.pistol > 0, had - SAVE.cash); GAME.buy(2); say("no money, no smg", !S.guns.smg); }
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set();
  const one = async crime => {
    const c = await browser.newContext({ viewport: { width: 915, height: 412 }, deviceScaleFactor: 2 }), p = await c.newPage(); p.setDefaultTimeout(90000); p.on("pageerror", e => broke.add(e.message));
    await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.request().url().includes("css") ? r.fulfill({ contentType: "text/css", body: `@font-face{font-family:"Barlow Condensed";font-weight:400 800;src:url(data:font/woff2;base64,${fs.readFileSync(FONT, "base64")})}` }) : r.abort());
    await p.addInitScript(setup, crime); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 }); const l = await p.evaluate(run, crime);
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); const w = crime ? "cops-on" : "cops-off"; await p.evaluate(async () => { await document.fonts.ready; HUD.openMap(true); }); await p.screenshot({ path: path.join(SHOTS, w + ".png") }); await p.evaluate(() => { const { view } = HUD.onMap; view.x = -2000; view.y = 430; }); for (let i = 0; i < 2; i++) await p.click("#b-zin"); await p.waitForTimeout(400); await p.screenshot({ path: path.join(SHOTS, w + "-close.png") }); }
    return l;
  };
  const all = await Promise.all([false, true].map(one)); await browser.close(); srv.close();
  all.forEach((l, k) => { console.log(k ? "\ncops on" : "cops off"); for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); });
  for (const e of broke) console.log("error in the game: " + e); process.exit(all.flat().every(r => r[1]) && !broke.size ? 0 : 1);
})().catch(e => { console.error("the check itself broke: " + e.message); process.exit(2); });
