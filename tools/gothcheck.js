// is the goth out front of the mall? opens the real game, walks up, listens, then runs off at her with a car.
// node tools/gothcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, cash: 500 }));
}
function run(crime) {
  const out = [], S = GAME.S, G = GOTH.SPOT, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), toast = () => { const e = document.getElementById("toast"); return e.classList.contains("on") ? e.textContent : ""; }, step = s => __k.step(Math.round(s * 60));
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; env.forced = "clear"; env.rain = 0; MAIN.play(); step(1); env.hour = 14; env.frozen = 1;
  const go = (d = 5) => { if (car !== player) GAME.leave(true); Object.assign(player, { x: G.x + Math.sin(G.a) * d, y: G.y - Math.cos(G.a) * d, z: 0, vx: 0, vy: 0 }); camX = player.x; camY = player.y; }, mine = () => people.filter(p => p.who === "goth" && !p.down);
  const listen = t => { const l = []; for (let k = 0; k < t * 6; k++) { __k.step(10); const w = toast(); if (w !== l[l.length - 1]) l.push(w); } return l; }, heard = (l, b) => b.every(q => l.some(w => w.includes(q)));
  go(30); step(4); say("the mall's right there", MAP.pois.some(p => parody(p) === "parkfail" && Math.hypot(p.x - G.x, p.y - G.y) < 300)); go(); step(0.5); say("she's out front, just the one", mine().length === 1, mine().length);
  const r = nearestRoad(G.x, G.y, 40, false, 6); say("not in a wall, not in the road", !buildingAt(G.x, G.y) && ![0, 1, 2, 3].some(i => buildingAt(G.x + Math.cos(i * 1.57) * 0.5, G.y + Math.sin(i * 1.57) * 0.5)) && (!r || r.d > r.s.r.w / 2 + 0.3), r && r.d.toFixed(1)); say("she's facing out", !buildingAt(G.x + Math.sin(G.a) * 4, G.y - Math.cos(G.a) * 4) && [6, 9, 12].some(d => buildingAt(G.x - Math.sin(G.a) * d, G.y + Math.cos(G.a) * d)));
  const l = listen(12); say("walk up and she says the hot one first", heard(l, GOTH.BITS[0]) && l.some(w => w.startsWith(GOTH.NAME)), l.join(" / ")); const l2 = listen(60); say("stick around and she's got more", GOTH.BITS.slice(1).filter(b => heard(l2, b)).length > 1, l2.join(" / "));
  say("everything fits on a phone", [...GOTH.BITS, ...GOTH.DARK, ...GOTH.WET].flat().every(q => q.length < 56)); go(40); step(20); say("you can't hear her from the street", !listen(5).some(w => w.startsWith(GOTH.NAME)));
  { go(9); step(0.5); const her = GOTH.her, c = Math.cos(G.a), s = Math.sin(G.a), v = makeVehicle("sedan", her.x + s * 13, her.y - c * 13, G.a + Math.PI, { hp: 500 }); cars.push(v); player.x = v.x; player.y = v.y + 2; GAME.enterNow(v); let ran = 0; for (let i = 0; i < 90; i++) { if (i < 45) { v.vx = -s * 9; v.vy = c * 9; } __k.step(1); ran |= her.spook > 0; } say("she gets out of the way of a car", car === v && ran && !her.down); GAME.leave(true); cars.splice(cars.indexOf(v), 1); go(8); step(14); say("then she walks back", GOTH.her === her && !her.off && Math.hypot(her.x - G.x, her.y - G.y) < 0.5); }
  S.stars = 2; go(40); step(20); S.stars = 2; go(); say("she's quiet if the cops are after you", !listen(4).some(w => w.startsWith(GOTH.NAME))); S.stars = 0;
  { const her = GOTH.her; GAME.hurt(her, 99, 1, 0, player); step(1); S.stars = 0; say("she can go down like anybody", her.down && !mine().length); player.x += 600; camX = player.x; step(2); S.stars = 0; go(); step(1); say("and she's back later", mine().length === 1); }
  player.x += 600; camX = player.x; step(1); env.hour = 3; go(); step(1); say("she goes home when the mall closes", !GOTH.her);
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
