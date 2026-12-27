// does buttskin brewing work? opens the real game, eats there, makes sure the rest of the strip still does, and drives through the patio.
// node tools/buttskincheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, cash: 500 }));
}
function run(crime) {
  const out = [], S = GAME.S, B = BUTTSKIN, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)), toast = () => document.getElementById("toast").textContent;
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); for (const h of hooks.frame) h(dt, 1, () => false); }; ALIENS.on = false; ALIENS.ship = null; ALIENS.wait = 1e9; env.trafficMul = 0; MAIN.play(); step(1); env.forced = "clear"; env.rain = 0; let rain = 0; hooks.step.push(() => { env.rain = rain; });
  let v = null; const put = (x, y, a = 0) => { if (car === player) { v = makeVehicle("sedan", player.x + 2, player.y, 0, { hp: 100 }); cars.push(v); GAME.enterNow(v); } else v = car; Object.assign(v, { x, y, a, vx: 0, vy: 0, av: 0, z: 0 }); step(0.5); };
  const spot = n => GAME.places.find(p => p.n === n), p = spot(B.NAME), away = () => { put(-1500, -700); step(1); }, come = (q, hour) => { away(); env.hour = hour; put(q.x, q.y); step(1.5); }, hungry = () => { away(); S.fed = 0; step(8); player.hp = 50; };
  say("it's on the map", p && WORLD.landmarks.some(l => l.n === B.NAME)); const b = MAP.buildings.find(q => q.lm === B.NAME); say("it's its own building", b && inPoly(-1757.5, -43.3, b.p) && !inPoly(-1797.5, -47.2, b.p) && !inPoly(-1754.6, 22.6, b.p)); say("woozy's and hyena's are still there", ["lil' woozy's", "hyena's"].every(n => MAP.buildings.some(q => q.lm === n)));
  say("nobody's sign says the real name", !MAP.pois.some(q => /^buckstin/i.test(q.n) && q.sign)); say("you're not stopped inside the building", !buildingAt(p.x, p.y));
  { const c0 = SAVE.cash, me = SAVE.me; come(p, 14); say("it feeds you", S.fed > 100 && c0 - SAVE.cash === (crime ? 12 : 0), `$${c0 - SAVE.cash}, ${toast()}`); say("there's people on the patio", B.crowd.length === 5, B.crowd.length); say("nobody's standing in a wall", B.crowd.every(q => !buildingAt(q.x, q.y))); say("nobody's parked on it", !cars.some(c => c !== v && c.x > B.PATIO[0] && c.x < B.PATIO[2] && c.y > B.PATIO[1] && c.y < B.PATIO[3]));
    hungry(); SAVE.me = "spade"; come(p, 14); say("kids get pizza and no beer", S.fed > 100 && !/blonde|flight|double wide|full moon/.test(toast()), toast()); SAVE.me = me; }
  { hungry(); come(p, 8); say("closed at 8 in the morning", !(S.fed > 0), GAME.hint); say("  and nobody's out there", !B.crowd.length); if (crime) { S.stars = 2; come(p, 14); say("not with cops on you", !(S.fed > 0), GAME.hint); S.stars = 0; S.heat = 0; } }
  { hungry(); const h = spot("hyena's"); come(h, 14); say("hyena's still feeds you", S.fed > 100); say("the two circles don't touch", Math.hypot(h.x - p.x, h.y - p.y) > h.r + p.r, Math.hypot(h.x - p.x, h.y - p.y).toFixed(1)); }
  { away(); step(75); come(p, 19); const n = B.crowd.length, things = () => WORLD.near(B.C.x, B.C.y, 40).flatMap(c => c.things || []).filter(t => ["barrel", "aframe", "keg", "silo"].includes(t.k) && Math.hypot(t.x0 - B.C.x, t.y0 - B.C.y) < 14); put(-1778, -10, 0); for (let i = 0; i < 90; i++) { v.vy = -9; v.vx = 0; __k.step(1); } say("drive through the patio and they leave", n === 5 && !B.crowd.length, toast()); const T = things(); say("something went over", T.length === 8 && T.some(t => t.hit), `${T.filter(t => t.hit).length} of ${T.length}`); step(6); say("nobody's floating", people.every(q => q === player || q.down || (q.z || 0) < 0.6 || Math.hypot(q.x - B.C.x, q.y - B.C.y) > 45)); S.stars = 0; }
  { away(); step(75); come(p, 19); say("they come back later", B.crowd.length === 5); NPC.scare(-1777, -26, 20); step(0.3); say("a gunshot clears it", !B.crowd.length, toast()); away(); step(75); rain = 1; come(p, 19); say("nobody's out there in the rain", !B.crowd.length); }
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
