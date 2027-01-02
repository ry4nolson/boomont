// delivering for brutus (web/pizza.js): the cash job's only there once you've beat "30 minutes or less", it works with cops and missions off, it pays, it refills, and it lets you go. about a minute.
// node tools/pizzacheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web"), talk = process.argv.includes("--talk");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(save) {
  let seed = 2; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify(save));
}
function play(beat) {
  const out = [], log = [], say = (what, ok, more = "") => out.push([what, !!ok, more + ""]), L = PIZZA.LOT, money = () => SAVE.cash; R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; MAIN.play(); MAIN.setCam(2); __k.step(5);
  for (const k of ["toast", "big", "objective"]) { const f = HUD[k]; HUD[k] = (...a) => { if (a[0]) log.push(a[0] + (k === "big" ? " / " + a[2] : "")); return f(...a); }; }
  const stand = () => { if (car !== player) GAME.leave(true); MAIN.warp(L.x, L.y); __k.step(30); Object.assign(player, { x: L.x, y: L.y, vx: 0, vy: 0 }); __k.step(60); return MISSIONS.here; }, here = stand();
  if (!beat) { say("it's not there till you've beat the job", !here || here.id !== "shift", here && here.id); return [out, log]; }
  say("it's out front, cops and missions off", here && here.id === "shift", here && here.id); MISSIONS.pull(); const c = MISSIONS.cur; if (!c) { say("it starts", false); return [out, log]; }
  const m0 = money(); let T = 0, trips = 0, most = 0, dark = 0; while (MISSIONS.cur === c && T < 420) { if (trips < c.trip) trips = c.trip; most = Math.max(most, PIZZA.stack ? PIZZA.stack.n : 0); if (!MISSIONS.target) dark++; if (trips && c.run) c.t = Math.min(c.t, 4); BOT.tick("behind"); __k.step(1); T += 1 / 60; if (!isFinite(car.x + player.x)) break; }
  say("it pays", c.made > 0 && money() - m0 === c.made, `$${c.made} for ${c.sold} pizzas in ${T.toFixed(0)} s, ${trips} trips back for more`); say("brutus fills you back up", trips > 0 && most === 8, trips); say("it always says where to go", dark < 30, dark); say("the clock ends it, nicely", MISSIONS.cur !== c && log.some(l => /^clocked out/.test(l)) && !log.some(l => /mission failed/.test(l)), log.filter(l => /BIG|clocked|failed|wasted/.test(l)).pop());
  touch.sx = touch.sy = touch.b = 0; __k.step(300); say("the roof's empty after", !PIZZA.stack); say("it doesn't count as beating anything", !SAVE.done.shift);
  const again = stand(); MISSIONS.pull(); const c2 = MISSIONS.cur; say("you can go again", c2 && c2.d.id === "shift", again && again.id); __k.step(60); MISSIONS.fail("you walked away"); __k.step(60); say("quitting's fine too", !MISSIONS.cur && !PIZZA.stack); return [out, log];
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set(); let bad = 0;
  await Promise.all([[{ crime: true, picked: 1 }, false], [{ picked: 1, done: { pizza: 1 } }, true]].map(async ([save, beat]) => {
    const p = await (await browser.newContext()).newPage(); p.setDefaultTimeout(170000); p.on("pageerror", e => broke.add(e.message)); await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup, save);
    await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden && window.PIZZA, null, { polling: 200 }); await p.addScriptTag({ path: path.join(__dirname, "missionbot.js") });
    const [l, log] = await p.evaluate(play, beat); if (talk) console.log(log.map(s => "    " + s).join("\n")); for (const [what, ok, more] of l) { console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); if (!ok) bad++; }
  })); await browser.close(); srv.close(); for (const e of broke) console.log("error in the game: " + e); process.exit(bad || broke.size ? 1 : 0);
})();
