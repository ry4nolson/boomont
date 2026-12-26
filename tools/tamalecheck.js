// does the tamale truck work? opens the real game, parks it, eats, scares him off, steals it and brings it back.
// node tools/tamalecheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, cash: 500 }));
}
function run(crime) {
  const out = [], S = GAME.S, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), toast = () => document.getElementById("toast").textContent, step = s => __k.step(Math.round(s * 60));
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); TAMALE.draw(); }; env.trafficMul = 0; MAIN.play(); step(1); env.hour = 14; env.frozen = 1;
  // it parks in avoider, but this doesn't need a town. any street will do
  const [X, Y, ROAD] = [-985.5, 850, Math.PI / 2], go = (x, y) => { if (car !== player) GAME.leave(true); Object.assign(player, { x, y, z: 0, vx: 0, vy: 0 }); camX = x; camY = y; }, T = () => TAMALE.truck, food = () => GAME.places.find(p => p.n === TAMALE.NAME);
  for (const l of [cars, people]) for (let i = l.length - 1; i >= 0; i--) if (l[i] !== player && l[i] !== car && !l[i].keep) l.splice(i, 1);
  go(X + 60, Y + 90); TAMALE.park(X, Y, ROAD, "check"); step(1); const s = TAMALE.spot, first = T(), g = TAMALE.guy;
  say("the truck's in its spot", first && Math.hypot(first.x - X, first.y - Y) < 1); say("so is he", g && !g.down); say("he's not standing in the truck", g && (() => { const dx = g.x - X, dy = g.y - Y, f = dx * Math.sin(s.a) - dy * Math.cos(s.a), w = dx * Math.cos(s.a) + dy * Math.sin(s.a); return Math.abs(w) > 1.3 || Math.abs(f) > 3; })());
  say("there's a t on the map", !!food()); say("the flags get drawn", TAMALE.mesh && TAMALE.mesh.n === 1, TAMALE.mesh && TAMALE.mesh.n); say("one truck's plenty", cars.filter(TAMALE.mine).length === 1);
  { const p = food(); player.hp = 40; S.fed = 0; const was = SAVE.cash; go(p.x, p.y); step(0.4); say("tamales fill you back up", player.hp === 100 && S.fed > 0, document.getElementById("toast").textContent); say(crime ? "it's $12, once" : "free with cops off", was - SAVE.cash === (crime ? 12 : 0), was - SAVE.cash); }
  go(X + 60, Y + 90); step(9); go(g.x - Math.sin(s.look) * -3, g.y - Math.cos(s.look) * 3); { const l = new Set(); for (let i = 0; i < 60; i++) { __k.step(20); l.add(toast()); } say("he talks about his flags", [...l].some(t => /flag|politics|agree|truck|mileage|rules/.test(t)), [...l].join(" / ").slice(0, 160)); }
  go(X + 60, Y + 90); step(9); GAME.hurt(g, 5, 1, 0, player); S.stars = 0; step(1); { const p = food(); go(p.x, p.y); S.fed = 0; player.hp = 50; step(0.3); say("scare him off and nobody's selling", !(S.fed > 0) && /he'll be back/.test(GAME.hint), GAME.hint); go(X + 60, Y + 90); step(25); const h = TAMALE.guy; say("he comes back", h && !h.off && !h.down && Math.hypot(h.x - s.gx, h.y - s.gy) < 0.6); }
  { const v = T(); go(v.x + 2, v.y); GAME.enterNow(v); say("you can take it", car === v); say("he's got something to say about it", /personality|other side/.test(toast()), toast()); const n = TAMALE.mesh.n; v.a = s.a + Math.PI; for (let i = 0; i < 180; i++) { v.vx = Math.sin(v.a) * 12; v.vy = -Math.cos(v.a) * 12; __k.step(1); } say("it drives, and the flags come along", Math.hypot(v.x - X, v.y - Y) > 25 && TAMALE.mesh.n === 1, Math.hypot(v.x - X, v.y - Y).toFixed(0) + " m"); S.stars = 0;
    v.vx = v.vy = 0; const p = food(); GAME.leave(true); step(12); player.x = p.x; player.y = p.y; step(0.3); say("he wants to know where his truck went", /somebody took my truck/.test(GAME.hint), GAME.hint); go(X + 900, Y - 900); step(2); go(X + 60, Y + 90); step(1); say("it's back when you come back", T() && T() !== v && Math.hypot(T().x - X, T().y - Y) < 1 && cars.filter(TAMALE.mine).length === 1); }
  { const f = makeVehicle("pickup", X + 40, Y + 60, 0, { color: new THREE.Color(TAMALE.PAINT).getHex(), away: 1 }); cars.push(f); step(0.6); say("a friend's gets flags too, and it's not yours", TAMALE.mesh.n === 2 && T() !== f, TAMALE.mesh.n); cars.splice(cars.indexOf(f), 1); }
  env.hour = 23; go(X + 900, Y - 900); step(1); go(X + 60, Y + 90); step(1); say("he goes home at night, the truck doesn't", !TAMALE.guy && !!T()); TAMALE.leave("check"); step(0.2); say("it goes when the town goes", !TAMALE.spot && !food() && !cars.some(TAMALE.mine));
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
