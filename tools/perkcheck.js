// do tacos and car washes work? opens the real game, drives through the wash, eats, and checks what it did.
// node tools/perkcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, cash: 500 }));
}
function run(crime) {
  const out = [], S = GAME.S, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)), at = (k, thru) => GAME.places.find(p => p.kind === k && !!p.thru === !!thru), rod = () => cars.find(c => c.type === "ratrod" && !c.away);
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; MAIN.play(); step(1);
  const put = (x, y, a) => { const v = rod(); if (car !== v) GAME.enterNow(v); Object.assign(v, { x, y, a, vx: 0, vy: 0, av: 0, z: 0 }); step(0.5); }, cash = () => SAVE.cash, fee = n => crime ? n : 0;
  const run_ = () => { player.vx = player.vy = 0; const x = player.x; keys.right = keys.run = true; step(1.5); keys.right = keys.run = false; return player.x - x; };
  { const p = at("wash", true), v = (put(p.x + 24, p.y, -Math.PI / 2), rod()), was = cash(), hp = v.hp = v.spec.hp * 0.7; let t = 0; for (; t < 20 && v.x > p.x - 22; t += 1 / 60) { keys.up = Math.hypot(v.vx, v.vy) < 6; __k.step(1); } keys.up = false; say("you can drive all the way through HELL on wheels", t < 20, t.toFixed(1) + " s"); say("the car comes out clean", v.shine > 0 && v.boost > 1); say("it doesn't fix it, that's olson's job", v.hp === hp); say(crime ? "it's $10, once" : "it's free with cops off", was - cash() === fee(10), was - cash()); v.hp = v.spec.hp;
    v.shine = 0.2; step(0.6); say("it wears off", !(v.shine > 0) && v.boost === 1); }
  { const p = at("wash", true), v = (put(p.x + 34, p.y, -Math.PI / 2), rod()); v.vx = -16; for (let i = 0; i < 150 && v.x > p.x; i++) { v.vx = -16; v.vy = 0; __k.step(1); } say("too fast doesn't count", !(v.shine > 0)); }
  { const p = at("wash"); put(p.x, p.y, 0); say("stopping at suds & duds works too", rod().shine > 0); rod().shine = 0.01; step(0.2); }
  for (const p of GAME.places.filter(p => p.kind === "food")) { S.fed = 0; env.hour = 13; put(p.x, p.y, 0); step(1); say(`eat at ${p.n} from the car`, S.fed > 0); }
  { const p = at("food"); GAME.leave(true); const go = () => { player.x = p.x; player.y = p.y; player.z = 0; player.vx = player.vy = 0; }; player.x = p.x - 60; player.y = p.y; S.fed = 0; step(8); const slow = run_(); player.hp = 40; const was = cash(); go(); step(0.3); say("tacos fill you back up", player.hp === 100 && S.fed > 0); say(crime ? "they're $12, once" : "free with cops off", was - cash() === fee(12), was - cash()); step(2); say("no seconds till you need them", was - cash() === fee(12));
    player.x = p.x - 60; const fast = run_(); say("you run faster", fast > slow * 1.3, `${slow.toFixed(1)} m, then ${fast.toFixed(1)} m`); S.god = false; S.armor = 0; player.hp = 100; GAME.hurt(player, 50); say("hits hurt less", player.hp === 70, player.hp); S.fed = 0.1; step(0.5); player.hp = 100; GAME.hurt(player, 50); say("till they wear off", player.hp === 50, player.hp);
    if (crime) { SAVE.cash = 5; step(6); go(); step(0.3); say("no money, no tacos", player.hp === 50 && SAVE.cash === 5 && /don't have/.test(GAME.hint), GAME.hint); } }
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set();
  const one = async crime => {
    const c = await browser.newContext(), p = await c.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message));
    await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup, crime); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 });
    return p.evaluate(run, crime);
  };
  const all = await Promise.all([false, true].map(one)); await browser.close(); srv.close();
  all.forEach((l, k) => { console.log(k ? "\ncops on" : "cops off"); for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); });
  for (const e of broke) console.log("error in the game: " + e); process.exit(all.flat().every(r => r[1]) && !broke.size ? 0 : 1);
})();
