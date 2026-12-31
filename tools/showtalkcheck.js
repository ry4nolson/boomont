// monica on the fireworks (web/showtalk.js): the right line at the right time, once, on foot or in a car, never over a job, and is every recording there. about 30 seconds.
// node tools/showtalkcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp", ".mp3": "audio/mpeg" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {};
}
async function play(half) {
  const out = [], S = GAME.S, say = (what, ok, more = "") => out.push([what, !!ok, more + ""]), F = { left: 20000, on: false, finale: false, strays: false }; Object.defineProperty(window, "SHOW", { value: F, configurable: true, writable: true });
  const step = async s => { for (let i = 0; i < s * 60; i += 30) { __k.step(Math.min(30, Math.round(s * 60 - i))); F.left -= 0.5; await new Promise(r => setTimeout(r, 1)); } };
  if (!half) { const bad = [], ac = new OfflineAudioContext(1, 1, 24000); for (const [line, f] of Object.entries(SHOWTALK.clips)) try { const b = await ac.decodeAudioData(await (await fetch("voices/" + f)).arrayBuffer()); if (b.duration < 0.7 || b.duration > 8) bad.push(line); } catch (e) { bad.push(line); } say("every recording's there and plays", !bad.length, bad.length ? bad.length + " missing or wrong" : Object.keys(SHOWTALK.clips).length); }
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; const heard = [], tell = HUD.scan; HUD.scan = (w, t, d) => { if (w) heard.push(t); return tell(w, t, d); }; const T = SHOWTALK.T, got = k => heard.filter(t => t === (T[k] || SHOWTALK.LAW[k])[1]).length, laws = () => Object.keys(SHOWTALK.LAW).reduce((n, k) => n + got(k), 0), last = () => heard.slice(-3).join(" / ");
  HOLIDAYS.today = []; MAIN.play(); if (car !== player) GAME.leave(true); await step(20); const v = makeVehicle("sedan", player.x, player.y, 0); cars.push(v); GAME.enterNow(v); if (!half) { await step(30); say("not the second you get in", !got("tonight")); await step(90); say("then she says there's a show", got("tonight") === 1, last()); say("no complaints with nobody shooting any", !laws());
  F.left = 720; await step(60); say("a ten minute heads up", got("ten") === 1, last()); F.left = 90; await step(50); say("and a one minute one", got("minute") === 1, last()); say("none of them twice", Object.keys(T).every(k => got(k) < 2)); return out; }
  GAME.leave(true); F.left = 0; F.on = true; await step(20); say("there they go, on foot too", got("go") === 1, last()); await step(80); say("the noise", got("noise") === 1, last()); F.finale = true; await step(30); say("the refinery", got("flares") === 1, last());
  F.on = F.finale = false; F.strays = true; await step(30); say("that's the show", got("over") === 1, last()); await step(150); say("the rest are illegal", got("rest") === 1, last());
  GAME.enterNow(v); say("back in the car", car === v, `${S.state} dead ${S.dead} stars ${S.stars}`); env.hour = 22; await step(260); say("complaints once people are shooting", laws() > 0, last()); say("none of the show's lines twice", Object.keys(T).every(k => got(k) < 2)); say("not dark yet, only when it isn't", !got("forty"));
  MISSIONS.take(MISSIONS.list.find(d => d.id === "gator")); await step(3); const n = laws(), g = got("go"); F.on = true; await step(40); say("not on a job", laws() === n && got("go") === g, last()); return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set(); async function run(half) { const p = await (await browser.newContext({ timezoneId: "America/Chicago" })).newPage(); p.setDefaultTimeout(120000); p.on("pageerror", e => broke.add(e.message));
  await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); await p.addInitScript(() => { if (!localStorage.getItem("gtb-save")) localStorage.setItem("gtb-save", JSON.stringify({ crime: true, picked: 1 })); });
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden && window.HOLIDAYS && window.SHOWTALK, null, { polling: 200 }); return p.evaluate(play, half); }
  const l = (await Promise.all([run(0), run(1)])).flat(); await browser.close(); srv.close();      // before the show and after, side by side
  for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); for (const e of broke) console.log("error in the game: " + e); process.exit(l.every(r => r[1]) && !broke.size ? 0 : 1);
})();
