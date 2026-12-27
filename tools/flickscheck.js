// do the movie theaters and badisons work? opens the real game, goes to all three, sees some movies, eats, and drives through the patio.
// node tools/flickscheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, cash: 500 }));
}
function run(crime) {
  const out = [], S = GAME.S, F = FLICKS, G = BADISONS, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)), toast = () => document.getElementById("toast").textContent;
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); for (const h of hooks.frame) h(dt, 1, () => false); }; ALIENS.on = false; ALIENS.ship = null; ALIENS.wait = 1e9; env.trafficMul = 0; MAIN.play(); step(1); env.forced = "clear"; env.rain = 0; let rain = 0; hooks.step.push(() => { env.rain = rain; });
  let v = null; const put = (x, y, a = 0) => { if (car === player) { v = makeVehicle("sedan", player.x + 2, player.y, 0, { hp: 100 }); cars.push(v); GAME.enterNow(v); } else v = car; Object.assign(v, { x, y, a, vx: 0, vy: 0, av: 0, z: 0 }); step(0.5); };
  const spot = n => GAME.places.find(p => p.n === n), away = () => { const c = G.C; put(c.x + 300, c.y - 700); step(1); }, come = (p, hour) => { away(); env.hour = hour; put(p.x, p.y); step(1.5); }, gone = h => (env.hour - h + 24) % 24;
  for (const n of [F.BOLLY, F.TWINKLE, G.NAME]) say(`${n} is on the map`, WORLD.landmarks.some(l => l.n === n) && spot(n));
  { const ways = MAP.roads.filter(r => r.x === "place"), hit = (x, y) => MAP.roads.some(r => !ways.includes(r) && r.p.some((q, i) => i % 2 === 0 && Math.abs(q - x) < 0.2 && Math.abs(r.p[i + 1] - y) < 0.2)), ends = r => [[r.p[0], r.p[1]], r.p.slice(-2)], near = (r, c, d) => ends(r).some(([x, y]) => Math.hypot(x - c.x, y - c.y) < d); for (const [n, c, d] of [[F.TWINKLE, F.K_, 90], [G.NAME, G.C, 60]]) { const l = ways.filter(r => near(r, c, d)); say(`${n}'s driveway meets a real street`, l.some(r => ends(r).some(e => hit(...e))), l.length + " pieces"); } }
  { const near = () => cars.filter(c => c.parked && Math.hypot(c.x - F.K_.x - 50, c.y - F.K_.y) < 60).length; env.hour = 14; const p = spot(F.TWINKLE); put(p.x + 60, p.y); step(3); step(5); say("twinkletoe has cars parked at it", near() > 5, near()); say("  and nobody's parked in the way", !cars.some(c => c.parked && Math.hypot(c.x - p.x, c.y - p.y) < 6)); }
  for (const n of [F.BOLLY, F.TWINKLE]) {
    const p = spot(n); SAVE.cash = 500; v = car; come(p, 14); const paid = 500 - SAVE.cash, was = gone(14); say(`${n}: a movie takes two hours`, was > 1.9 && was < 2.4, `${was.toFixed(2)}, ${toast()}`); say(crime ? "  it's $12" : "  it's free with cops off", paid === (crime ? 12 : 0), paid);
    const h = env.hour, c0 = SAVE.cash; step(3); say("  sitting there doesn't get you another one", gone(h) < 0.5 && SAVE.cash === c0, gone(h).toFixed(2)); away(); step(20); player.hp = 40; come(p, 20); say("  you feel fine after", player.hp >= 99, player.hp); come(p, 4); say("  closed at 4 in the morning", gone(4) < 0.3, GAME.hint);
    if (crime) { S.stars = 2; come(p, 14); say("  not with cops on you", gone(14) < 0.3, GAME.hint); S.stars = 0; S.heat = 0; SAVE.cash = 5; come(p, 14); say("  not without $12", gone(14) < 0.3 && SAVE.cash === 5, GAME.hint); SAVE.cash = 500; }
    const u = GAME.places.find(q => q.n === n); say("  you're not stopped inside the building", !buildingAt(u.x, u.y));
  }
  { const p = spot(G.NAME), c0 = SAVE.cash; come(p, 14); say("badisons feeds you", S.fed > 100 && c0 - SAVE.cash === (crime ? 12 : 0), `$${c0 - SAVE.cash}`); say("nobody's playing at 2 in the afternoon", !G.guy); away(); step(50); env.hour = 21; put(p.x, p.y); step(2); say("he's out there at night", G.guy && G.crowd.length === 8, G.crowd.length); step(3); say("he's playing", G.playing, toast()); say("nobody's standing in a wall", [G.guy, ...G.crowd].every(q => !buildingAt(q.x, q.y))); say("some of them are upstairs", G.crowd.filter(q => q.z > 2.5).length === 3);
    const a = G.at(-20, 14); put(a.x, a.y, Math.PI / 2); for (let i = 0; i < 90 && G.guy; i++) { v.vx = 9; v.vy = 0; __k.step(1); } say("drive through the patio and they leave", !G.guy, toast()); step(6); say("nobody's floating", people.every(q => q === player || q.down || (q.z || 0) < 0.6 || Math.hypot(q.x - G.C.x, q.y - G.C.y) > 45)); S.stars = 0; away(); step(75); env.hour = 21; put(p.x, p.y); step(2); say("they come back later", G.guy); NPC.scare(G.STAGE.x, G.STAGE.y, 20); step(0.3); say("a gunshot clears it too", !G.guy, toast()); away(); step(75); env.hour = 21; rain = 1; step(1); put(p.x, p.y); step(2); say("he doesn't play in the rain", !G.guy); rain = 0; }
  for (const [n, c, r, leg] of [[F.TWINKLE, F.K_.at(F.PYLON[0], F.PYLON[1]), 14, 3.6], [G.NAME, G.C, 60, 1.7]]) { put(c.x + 20, c.y + 25); step(1); const l = WORLD.near(c.x, c.y, 80).flatMap(q => q.things || []).filter(t => t.k === "bigsign" && Math.hypot(t.x0 - c.x, t.y0 - c.y) < r), s = l[0]; say(`${n} has a sign by the road`, l.length === 1, l.length); if (s) { put(s.x0 + leg, s.y0 + 14, 0); for (let i = 0; i < 90 && !s.hit; i++) { v.vy = -16; v.vx = 0; __k.step(1); } say("  you can knock it down", s.hit); step(3); } }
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
