// do the parking lot fights work? opens the real game, watches one at both bars, wins five, loses one on purpose, and scares everybody off.
// node tools/brawlcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, cash: 500 }));
}
function run(crime) {
  const out = [], S = GAME.S, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), hour = h => { env.frozen = true; env.hour = h; };
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; MAIN.play(); step(1); const foot = () => { if (car !== player) GAME.leave(true); }, stand = (x, y) => { Object.assign(player, { x, y, z: 0, vx: 0, vy: 0 }); }, none = () => { keys.up = keys.punch = false; };
  const until = (f, s) => { let t = 0; for (; t < s && !f(); t += 1 / 60) __k.step(1); return t < s; };
  // plays like somebody who's paying attention: stays close, swings, and backs off when they cover up or wind up
  const play = (b, s, bad) => { let t = 0; for (; t < s && BRAWL.foe && !BRAWL.out; t += 1 / 60) { const f = BRAWL.foe, q = f.brawl, d = D(f, player), away = !bad && (q.guard > 0 || q.swing > 0.42); keys.punch = !bad && d < 1.85 && !away; const want = away ? 2.5 : 1.45, k = Math.max(-1, Math.min(1, (d - want) * 3)) * 3.2 / 60; if (!q.jolt) { let x = player.x + (f.x - player.x) / d * k, y = player.y + (f.y - player.y) / d * k; const r = Math.hypot(x - b.x, y - b.y); if (r > 3.9) { x = b.x + (x - b.x) / r * 3.9 + (y - b.y) / r * 0.05; y = b.y + (y - b.y) / r * 3.9 - (x - b.x) / r * 0.05; } player.x = x; player.y = y; } __k.step(1); } none(); return t; };
  // it watches from out past where a fight keeps the saucer off you, so some runs it got abducted halfway through and the lot emptied out
  const calm = () => { ALIENS.ship = null; ALIENS.wait = 1e9; }; calm();
  for (const b of BRAWL.BARS) {
    hour(13); MAIN.warp(b.x - 20, b.y); step(3); say(`${b.n}: nobody's out there at lunch`, !b.phase);
    const [ox, oy] = b.n === BRAWL.POOR ? [-5, 5] : b.n === AWFUL.NAME ? [-7, 0] : [6, 5], q = buildingAt(b.door[0] + ox, b.door[1] + oy); say("the building's there with the right name on it", q && q.lm === b.n, q && q.lm);
    hour(b.open + 0.75); MAIN.warp(b.x - 20, b.y); step(12); say(`there's a crowd ${b.when}`, b.all.length === 13 && b.all.every(p => !p.hidden), `${b.all.length}, ${b.all.filter(p => p.hidden).length} still inside`);
    say("two of them go at it", until(() => b.phase === "spar", 12)); say("somebody lands one", until(() => b.f.some(p => p.brawl && p.brawl.hp < 45), 20)); say("somebody goes down", until(() => b.phase === "won", 60)); const d = b.all.find(p => p.down); say("and gets back up", d && until(() => !d.down, 9)); say("then there's another one", until(() => b.phase === "spar", 20));
    step(1); say("the crowd stays out of the circle", b.all.filter(p => !b.f.includes(p) && !p.down && D(p, b) < 4.2).length < 2); say("nobody's standing in anybody", b.all.every(p => b.all.every(o => o === p || o.down || p.down || D(o, p) > 0.4)));
  }
  const b = BRAWL.BARS[0]; hour(21.5); MAIN.warp(b.x - 20, b.y); step(2); foot(); stand(b.x - 7.5, b.y); step(1); say("the hit button works out here", BRAWL.near); step(6); say("standing there doesn't get you in it", !BRAWL.foe && player.hp === 100);
  { ALIENS.wait = 0; let came = 0; for (let i = 0; i < 25; i++) { step(1); came += !!ALIENS.ship || !!S.up; } calm(); say("the saucer leaves you alone at a fight", ALIENS.on && !came && b.phase); }
  { MAIN.warp(b.x - 400, b.y); step(3); const gone = !b.phase; MAIN.warp(b.x - 20, b.y); step(3); foot(); say("get taken away from one and there's another when you're back", gone && until(() => b.phase === "spar", 30)); stand(b.x - 7.5, b.y); step(1); }
  let cash = SAVE.cash, won = 0; S.god = false; stand(b.x - 2, b.y); step(0.2); say("walking in does", !!BRAWL.foe); const hp = [];
  for (let i = 0; i < 5 && BRAWL.foe; i++) { play(b, 90); if (BRAWL.out) break; if (!BRAWL.foe) won++; hp.push(Math.round(player.hp)); if (i < 4) until(() => BRAWL.foe, 12); } say("you can win all five", won === 5, `won ${won}, health after each: ${hp.join(", ")}`); say("it pays", SAVE.cash - cash === 525 || won < 5, SAVE.cash - cash); say("no cops for it", !S.stars); say("then it's over", until(() => b.phase === "spar", 40) && !BRAWL.foe);
  // just holding the button down and walking at them
  { stand(b.x - 8, b.y); step(1); player.hp = 100; stand(b.x - 2, b.y); step(0.2); let k = 0; while (BRAWL.foe && !BRAWL.out && k < 5) { let t = 0; for (; t < 90 && BRAWL.foe && !BRAWL.out; t += 1 / 60) { const f = BRAWL.foe, d = D(f, player); keys.punch = true; if (d > 1.5 && !f.brawl.jolt) { player.x += (f.x - player.x) / d * 0.05; player.y += (f.y - player.y) / d * 0.05; } __k.step(1); } none(); if (BRAWL.out) break; k++; if (k < 5) until(() => BRAWL.foe, 12); } say("mashing the button gets you some of the way", k > 0 && k < 5, `${k} wins`); step(6); player.hp = 100; until(() => b.phase === "spar", 40); }
  // lose one on purpose
  stand(b.x - 8, b.y); step(1); stand(b.x - 2, b.y); step(0.2); cash = SAVE.cash; play(b, 120, 1); say("stand there and you get knocked out", BRAWL.out > 0 && player.down && !S.dead); GAME.useDoor(); GAME.jump(); step(6); say("you wake up outside the circle, not in the hospital", !player.down && !S.dead && !S.out && D(player, b) < 14 && player.hp >= 50, `${Math.round(player.hp)} health, $${cash - SAVE.cash} gone`); say("and it doesn't start again by itself", !BRAWL.foe);
  until(() => b.phase === "spar", 30); stand(b.x - 2, b.y); step(0.5); const was = !!BRAWL.foe; stand(b.x - 9, b.y); step(0.5); say("you can walk away", was && !BRAWL.foe && b.phase);
  { const n = b.all.length; NPC.scare(b.x + 10, b.y, 32); step(0.5); say("a gunshot clears the lot", !b.phase && n > 6 && !people.some(p => p.brawl)); step(20); say("it stays clear a while", !b.phase); b.shut = 0; }
  { MAIN.warp(b.x - 90, b.y); step(1); MAIN.warp(b.x - 22, b.y); step(2); const v = cars.find(c => c.type === "ratrod" && !c.away); if (car !== v) { Object.assign(v, { x: player.x + 2, y: player.y, z: 0 }); GAME.enterNow(v); } Object.assign(v, { x: b.x - 16, y: b.y, a: Math.PI / 2, vx: 9, vy: 0, z: 0 }); const had = !!b.phase, n0 = b.all.length; for (let i = 0; i < 90; i++) { v.vx = Math.max(v.vx, 9); __k.step(1); } say("so does driving through it", had && !b.phase, `there were ${n0}, the car got within ${Math.round(D(v, b))} m`); b.shut = 0; v.vx = v.vy = 0; }
  if (crime) { MAIN.warp(b.x - 20, b.y); step(2); const had = !!b.phase; GAME.setStars(2); step(0.5); say("so do the cops", had && !b.phase); GAME.setStars(0); b.shut = 0; foot(); MAIN.warp(b.x - 20, b.y); step(3); foot(); const p = b.all.find(p => !p.down); GAME.hurt(p, 200, 1, 0, player); say("shooting somebody's still shooting somebody", p.down && !b.phase && !p.brawl); GAME.setStars(0); b.shut = 0; }
  hour(2.9); MAIN.warp(b.x - 20, b.y); step(2); { const had = !!b.phase; hour(3.1); step(0.5); say("everybody goes home at 3", had && !b.phase); } hour(21.5); MAIN.warp(b.x - 20, b.y); b.shut = 0; step(2); const n = people.length; MAIN.warp(0, 0); step(2); say("nobody's left behind when you drive off", !people.some(p => p.brawl) && !b.phase, `${n} people, then ${people.length}`);
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set();
  const one = async crime => {
    const c = await browser.newContext(), p = await c.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message));
    await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup, crime); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 }); await p.waitForFunction(() => ALIENS.on, null, { polling: 200 });
    return p.evaluate(run, crime);
  };
  const all = await Promise.all([false, true].map(one)); await browser.close(); srv.close();
  all.forEach((l, k) => { console.log(k ? "\ncops on" : "cops off"); for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); });
  for (const e of broke) console.log("error in the game: " + e); process.exit(all.flat().every(r => r[1]) && !broke.size ? 0 : 1);
})();
