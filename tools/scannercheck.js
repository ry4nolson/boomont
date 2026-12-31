// the police scanner (web/monica.js) in a car and on foot: does it keep going when you get out, and stay quiet when it's supposed to. about 30 seconds.
// node tools/scannercheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp", ".mp3": "audio/mpeg" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {};
}
async function play(half) {
  const out = [], heard = [], say = (w, ok, more = "") => out.push([w, !!ok, more + ""]), step = async n => { for (let i = 0; i < n * 60; i += 30) { __k.step(30); await new Promise(r => setTimeout(r, 1)); } };
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; env.hour = 12; ALIENS.ship = null; const tell = HUD.scan; HUD.scan = (w, t, d) => { if (w) heard.push(t); return tell(w, t, d); }; Object.defineProperty(window, "SHOW", { value: null, configurable: true, writable: true }); HOLIDAYS.today = [];
  let st = "scanner"; Object.defineProperty(SFX, "scanner", { get: () => st === "scanner", configurable: true });
  MAIN.play(); if (car !== player) GAME.leave(true); const n = async s => { heard.length = 0; await step(s); return heard.length; };
  if (!half) { say("on foot it talks", await n(45) > 1 && car === player, heard.length + " lines"); say("no wrecks or speeding on foot", !heard.some(t => /wreck|slow down/.test(t))); st = "off"; await step(12); say("another station and it's quiet", !await n(45), heard.join(" / ")); return out; }
  const v = makeVehicle("sedan", player.x, player.y, 0); cars.push(v); GAME.enterNow(v); say("in a car it talks", await n(45) > 1 && car === v, heard.length + " lines"); let i = 0; while (!MONICA.queue.length && i++ < 80) await step(0.5);
  const left = MONICA.queue.length; GAME.leave(true); await step(0.5); say("get out in the middle of a call and it finishes", left > 0 && car === player && MONICA.busy && MONICA.queue.length >= left - 1, `${left} left`); return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set(); async function run(half) { const p = await (await browser.newContext({ timezoneId: "America/Chicago" })).newPage(); p.setDefaultTimeout(120000); p.on("pageerror", e => broke.add(e.message));
  await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); await p.addInitScript(() => { if (!localStorage.getItem("gtb-save")) localStorage.setItem("gtb-save", JSON.stringify({ crime: true, picked: 1 })); });
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden && window.HOLIDAYS && window.SHOWTALK, null, { polling: 200 }); return p.evaluate(play, half); }
  const l = (await Promise.all([run(0), run(1)])).flat(); await browser.close(); srv.close();      // on foot and in a car, side by side
  for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); for (const e of broke) console.log("error in the game: " + e); process.exit(l.every(r => r[1]) && !broke.size ? 0 : 1);
})();
