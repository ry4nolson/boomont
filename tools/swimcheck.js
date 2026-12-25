// can you swim, and does the water leave you alone? opens the real game, swims, sinks cars and climbs out. about 20 seconds.
// node tools/swimcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn, cops and missions on
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime: true }));
}
function run() {
  const out = [], S = GAME.S, RIVER = [545, -440], say = (what, ok, more = "") => out.push([what, !!ok, more + ""]), step = s => __k.step(Math.round(s * 60)), let_go = () => { keys.left = keys.right = keys.up = keys.down = keys.run = false; }, wet = p => sinksAt(p.x, p.y, p.z || 0);
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; HUD.update = () => {};
  const calm = () => { GAME.setStars(0); player.hp = 100; let_go(); if (car !== player) GAME.leave(true); }, dip = () => { calm(); MAIN.warp(560, -440); if (car !== player) GAME.leave(true); Object.assign(player, { x: RIVER[0], y: RIVER[1], z: 0, vx: 0, vy: 0 }); step(0.2); };
  const drop = (type, vx = 0) => { dip(); const v = makeVehicle(type, RIVER[0] - 4, RIVER[1], Math.PI / 2, { lock: 0 }); v.z = 0; cars.push(v); GAME.enterNow(v); v.vx = vx; return v; };
  MAIN.play(); step(1);
  dip(); step(60); say("a minute in the river doesn't hurt", player.hp === 100 && !S.dead && S.swim > 55, `${player.hp} health`);
  S.guns.pistol = 20; S.gun = "pistol"; keys.fire = true; step(1); keys.fire = false; say("no shooting while you swim", S.guns.pistol === 20); S.gun = "fist";
  { dip(); keys.left = true; let t = 0; for (; wet(player) && t < 90; t += 0.1) step(0.1); step(1); say("you can swim to the bank and walk out", !wet(player) && !S.swim && player.hp === 100, `${t.toFixed(0)} seconds`); keys.left = false; keys.right = true; step(2.5); say("and get back in", S.swim > 0); }
  for (const [type, vx] of [["sedan", 0], ["pickup", 25], ["dirtbike", 15]]) { const v = drop(type, vx); let t = 0; for (; car !== player && t < 5; t += 0.1) step(0.1); const hp = player.hp; step(3); say(`the ${type} sinks${vx ? " at speed" : ""} and you don't`, car === player && t < 2 && wet(player) && S.swim > 0 && !player.hidden && hp === 100 && !S.dead && !cars.includes(v), `out in ${t.toFixed(1)} s`); }
  { const v = drop("sedan", 20); step(0.4); const down = v.sinking > 0; GAME.useDoor(); step(0.1); say("the get out button works while it sinks, and doesn't hurt", down && car === player && player.hp === 100 && S.swim > 0); }
  { dip(); const v = cars.find(c => c.type === "ratrod"); Object.assign(v, { x: RIVER[0] - 4, y: RIVER[1], z: 0, vx: 0, vy: 0, parked: null }); GAME.enterNow(v); S.lastSafe = [560, -300, 0]; step(1.6); const swam = car === player && S.swim > 0; step(2); say("the rat rod comes back up on the road, without you", swam && S.swim > 0 && car === player && !wet(v) && !v.sinking && Math.hypot(v.x - 560, v.y + 300) < 150, `${Math.hypot(v.x - 560, v.y + 300).toFixed(0)} m from where you left the road`); }
  { dip(); const v = makeVehicle("sedan", RIVER[0] + 8, RIVER[1], 0, { lock: 0 }); v.driver = 1; v.mode = "free"; v.z = 0; cars.push(v); const n = people.length; v.vx = 0.5; step(1.6); say("somebody else's car lets them out too", !v.driver && people.length > n - 3 && people.some(p => p !== player && Math.hypot(p.x - v.x, p.y - v.y) < 15 && wet(p)), v.sinking); }
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set(), p = await browser.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message));
  await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 });
  const l = await p.evaluate(run); await browser.close(); srv.close();
  for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); for (const e of broke) console.log("error in the game: " + e); process.exit(l.every(r => r[1]) && !broke.size ? 0 : 1);
})();
