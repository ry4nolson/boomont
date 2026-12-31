// do the food trucks work? opens the real game, goes to all six, eats, takes the old van and knocks one over.
// node tools/truckcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, cash: 500 }));
}
function run(crime) {
  const out = [], S = GAME.S, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), toast = () => document.getElementById("toast").textContent, step = s => __k.step(Math.round(s * 60)), T = TRUCKS;
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); T.draw(); }; env.trafficMul = 0; env.forced = "clear"; env.rain = 0; MAIN.play(); step(1); env.hour = 14; env.frozen = 1;
  const put = (x, y) => { if (car !== player) GAME.leave(true); S.stars = 0; Object.assign(player, { x, y, z: 0, vx: 0, vy: 0 }); camX = x; camY = y; }, away = () => { put(-1000, 200); step(1); }, food = k => GAME.places.find(p => p.n === k.n), thing = k => WORLD.near(k.x, k.y, 5, 1).flatMap(c => c.things || []).find(t => t.k === "foodtrailer" && Math.hypot(t.x0 - k.x, t.y0 - k.y) < 1);
  for (const k of T.KIND) {
    const bad = []; for (let u = k.van ? -13.5 : -4; u <= 5; u += 0.5) for (let n = -1.8; n <= 5.4; n += 0.6) { const p = k.at(u, n), r = nearestRoad(p.x, p.y, 20, false, 99); if (buildingAt(p.x, p.y)) bad.push("wall"); if (sinksAt(p.x, p.y, 0)) bad.push("water"); if (r && r.d < r.s.r.w / 2) bad.push("street"); }
    say(`${k.n}: nothing's in its spot`, !bad.length, [...new Set(bad)].join()); const p = food(k); say("you can pull up from the street", (() => { const r = nearestRoad(p.x, p.y, 20, false, 99); return k.lot || r && Math.hypot(r.s.ax - r.s.bx, 1) && r.d - r.s.r.w / 2 < p.r; })());
    away(); const q = k.at(0, 13); put(q.x, q.y); step(2); const t = thing(k), C = T.crew; say("it's there, and somebody's working", t && !t.hit && C && C.k === k && C.all.length > 1, C && C.all.length); const hit = t ? BUMP.near(k.x, k.y, 7).filter(e => e.o !== t && e !== t && BUMP.over(BUMP.carBox({ x: k.x, y: k.y, a: k.along, len: 2.3, wid: 6.2, z: 0, ht: 3 }), e)) : []; say("nothing's stuck in it", !hit.length, hit.map(e => e.k).join());
    player.hp = 40; S.fed = 0; const was = SAVE.cash; put(p.x, p.y); step(0.4); say("eating works", player.hp === 100 && S.fed > 0 && k.ate.some(a => toast().includes(a)), toast()); say(crime ? "it's $12" : "it's free", was - SAVE.cash === (crime ? 12 : 0), was - SAVE.cash);
    const h = env.hour; S.fed = 0; player.hp = 50; env.hour = 5; p.used = 0; step(0.4); say("shut at 5 in the morning", !(S.fed > 0) && /opens at/.test(GAME.hint), GAME.hint); env.hour = h;
  }
  { const k = T.KIND[2]; away(); const q = k.at(0, 7.5); put(q.x, q.y); step(12); const l = new Set(); for (let i = 0; i < 60; i++) { __k.step(20); l.add(toast()); } say("whoever's cooking has something to say", k.talk.some(a => [...l].some(w => w.includes(a))), [...l].join(" / ").slice(0, 120)); }
  { const k = T.KIND[0]; away(); let q = k.at(2, 7.5); put(q.x, q.y); step(2); const v = T.van; say("the old green van's next to it", v && Math.hypot(v.x - T.VAN.x, v.y - T.VAN.y) < 1 && T.mesh && T.mesh.n === 1); put(v.x, v.y + 2.5); GAME.enterNow(v); say("you can take it", car === v && /retired|grill/.test(toast()), toast()); const vx = Math.sin(v.a), vy = -Math.cos(v.a); for (let i = 0; i < 90; i++) { v.vx = -vx * 10; v.vy = -vy * 10; __k.step(1); } say("the window and the sign go with it", T.mesh.n === 1 && Math.hypot(v.x - T.VAN.x, v.y - T.VAN.y) > 8);
    v.vx = v.vy = 0; away(); step(1); q = k.at(2, 7.5); put(q.x, q.y); step(1); say("it's back when you come back, just the one", cars.filter(T.isVan).length === 1 && Math.hypot(T.van.x - T.VAN.x, T.van.y - T.VAN.y) < 1, cars.filter(T.isVan).length); }
  { const k = T.KIND[4]; away(); const q = k.at(0, 9); put(q.x, q.y); step(2); const v = makeVehicle("truck", q.x, q.y, k.out + Math.PI, { hp: 900 }); cars.push(v); GAME.enterNow(v); const n = T.crew ? T.crew.all.length : 0; for (let i = 0; i < 70; i++) { if (i < 40) { v.vx = -k.N[0] * 20; v.vy = -k.N[1] * 20; } __k.step(1); } say("hit it with a truck and it goes over", T.shut(k)); say("and everybody runs", n > 1 && !T.crew); GAME.leave(true); S.stars = 0; S.fed = 0; player.hp = 50; const p = food(k); put(p.x, p.y); step(0.4); say("nobody's selling after that", !(S.fed > 0) && /on its side/.test(GAME.hint), GAME.hint); }
  say("every sign fits a phone line", T.KIND.every(k => [...k.talk].every(q => q.length < 60)));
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
