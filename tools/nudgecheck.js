// does the game push you at the jobs, and can you win it? starts as somebody new who only drives, waits for the call, takes it, finishes everything and gets the ending. about two minutes.
// node tools/nudgecheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {};
}
async function play() {
  const out = [], S = GAME.S, N = MISSIONS.list.length, say = (what, ok, more = "") => out.push([what, !!ok, more + ""]), step = s => __k.step(Math.round(s * 60)), key = c => { for (const f of press) f(c, { code: c }); }, btn = () => $("again").hidden ? "" : $("again").textContent;
  const finish = () => { while (MISSIONS.cur) MISSIONS.next(); };
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; MAIN.play(); step(30); say("nobody bugs you right away", !btn() && !SAVE.crime); step(20); say("then somebody calls", /porch gator/.test(btn()), btn()); say("and says cops come with it", /cops/.test($("toast").textContent) && !SAVE.crime);
  step(30); say("ignore it and it goes away", !btn() && !SAVE.crime && !HUD.waypoint); step(120); say("and stays gone a while", !btn()); step(60); say("then it asks again", btn());
  key("KeyT"); say("take it and you're on the job", MISSIONS.cur && MISSIONS.cur.d.id === "gator" && SAVE.crime); step(8); say("no calls while you're working", !btn());
  finish(); step(2); say("the one you finished doesn't start over under you", !MISSIONS.cur && SAVE.done.gator); step(6); say("the next one calls right after", /good boy/.test(btn()) && /1 down/.test($("toast").textContent), $("toast").textContent); say("with a line on the road to it", HUD.waypoint && HUD.waypoint.job); say("no win yet", !NUDGE.on && !SAVE.won);
  MAIN.pause(true); say("it's in the pause menu too", !$("b-job").hidden && /good boy/.test($("b-job").textContent) && $("done").textContent === `1 of ${N} missions`); $("b-job").click(); say("and works from there", S.state === "play" && MISSIONS.cur && MISSIONS.cur.d.id === "k9");
  for (let i = 0; i < 3; i++) { MISSIONS.fail("no"); step(5); if (i < 2) MISSIONS.retry(true, true); } say("blow one three times and somebody else calls", NUDGE.next().id === "tv", NUDGE.next().id);
  let seen = 0; const won = [], ads = hooks.won.splice(0); hooks.won.push(f => won.push(f)); for (let i = 0; i < 40 && NUDGE.next(); i++) { GAME.setStars(0); step(4.5); if (S.dead || S.busted) { step(5); continue; } if (NUDGE.go() && MISSIONS.cur) { seen++; finish(); } } say("every job can be handed out", !NUDGE.next(), seen);
  GAME.setStars(0); const cash = SAVE.cash; step(9); say("do them all and you win", NUDGE.on && !$("won").hidden && $("hud").hidden && SAVE.won === N && /you win/.test($("won").textContent)); say("and get $409", SAVE.cash >= cash + 409, SAVE.cash - cash);
  key("KeyT"); key("KeyM"); say("the buttons don't do anything else", NUDGE.on && !HUD.mapOpen && S.state === "play"); key("Enter"); step(1); say("then you're back, on foot, with your car", !NUDGE.on && !env.cine && !$("hud").hidden && car === player && cars.some(c => c.type === "ratrod" && Math.hypot(c.x - player.x, c.y - player.y) < 40)); say("hooks.won ran once", won.join() === "true", won.join());
  const c2 = SAVE.cash; step(120); say("it only happens once, and nobody calls anymore", !NUDGE.on && !btn() && !MISSIONS.cur); GAME.setStars(0); step(1); MAIN.pause(true); $("b-job").click(); step(4); say("you can watch it again, no second check", NUDGE.on && SAVE.cash === c2, $("b-job").textContent); $("w-go").click(); say("and leave", !NUDGE.on && won.join() === "true,false");
  hooks.won.push(...ads); step(1); NUDGE.win(); step(4); key("Enter"); for (let i = 0; i < 100 && !BEARD.on; i++) await new Promise(r => setTimeout(r, 50)); say("the ad comes right after", !NUDGE.on && BEARD.on); BEARD.close(); step(1); say("and then you can drive", S.state === "play" && !NUDGE.on && !env.cine);
  return out;
}
// did all of it before there was an ending
function old() { R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; MAIN.play(); __k.step(300); return [["somebody who already did them all wins too", NUDGE.on && SAVE.won > 0, ""], ["the title knows", /you won/.test($("t-say").textContent), ""]]; }
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set(), l = [];
  const go = async (save, f) => { const c = await browser.newContext(), p = await c.newPage(); p.setDefaultTimeout(120000); p.on("pageerror", e => broke.add(e.message)); await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); if (save) await p.addInitScript(s => localStorage.setItem("gtb-save", s), JSON.stringify(save)); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 }); const r = await p.evaluate(f); const ids = await p.evaluate(() => MISSIONS.list.map(d => d.id)); await c.close(); l.push(...r); return ids; };
  const ids = await go(null, play); await go({ crime: true, picked: 1, done: Object.fromEntries(ids.map(i => [i, 1])) }, old); await browser.close(); srv.close();
  for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); for (const e of broke) console.log("error in the game: " + e); process.exit(l.every(r => r[1]) && !broke.size ? 0 : 1);
})();
