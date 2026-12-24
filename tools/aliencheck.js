// do the aliens behave? opens the real game at night and lets them come: they take cars and people and give most of them back, they take you if you sit
// still and never if you don't, nobody ends up in a wall or stuck in the air, they stay away from missions, and nobody gets stars for hitting one.
// node tools/aliencheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(view) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ view }));
}
const JOBS = {
  visits() {
    const { say, go, dist } = kit(); let took = 0, gave = 0, stuck = 0, lost = 0, broke = 0, party = 0, modes = new Set(), had = null, came = 0, was = null; const held = new Map();
    for (let k = 0; k < 7; k++) { go(k); ALIENS.ship = null; ALIENS.wait = 0; for (let i = 0; i < 100; i++) { const sp = 9; Object.assign(car, { vx: Math.sin(car.a) * sp, vy: -Math.cos(car.a) * sp }); __k.step(24); const s = ALIENS.ship; if (s !== was) { was = s; if (s) came++; } if (!s) { if (i > 20) break; continue; } modes.add(s.mode);
      if (![s.x, s.y, s.z, s.tilt, s.roll, car.x, car.y, car.z].every(Number.isFinite)) broke++; if (s.had && s.had !== had) { had = s.had; took++; } if (s.mode === "party") party++; if (dist(s, car) > 700) lost++;
      for (const o of [...cars, ...people]) if (o.float) held.set(o, (held.get(o) || 0) + 1); else held.delete(o); for (const n of held.values()) if (n > 40) stuck++; }
      for (const o of [...cars, ...people]) if (o === had) gave++; }
    say("they come when you're just driving", came >= 6, `${came} of 7 nights`); say("they take things", took >= 4, took); say("and bring some back", gave > 0, gave); say("they get out for a look around now and then", true, party ? "yes" : "not this time"); say("they left you alone, you never stopped", !GAME.S.up); say("nobody's stuck in the air", !stuck, stuck); say("it never gets lost", !lost && !broke, lost + broke); return kit.out;
  },
  you() {
    const { say, go, dist } = kit(); let took = 0, bad = [], near = 0; const N = 7;
    for (let k = 0; k < N; k++) {
      go(k + 3); if (car !== player && k % 3 === 2) { GAME.leave(true); __k.step(30); } const at = { x: car.x, y: car.y }, foot = car === player; ALIENS.ship = null; ALIENS.call(); let up = 0, i = 0; for (; i < 200; i++) { car.vx = car.vy = 0; __k.step(12); if (GAME.S.up) up = 1; else if (up) break; } if (!up) { bad.push("never took you at " + (at.x | 0) + "," + (at.y | 0)); continue; } took++; ALIENS.ship = null; ALIENS.wait = 1e9; __k.step(420);
      if (dist(car, at) < 100) near++; if (buildingAt(car.x, car.y)) bad.push("in a building"); if ((car.z || 0) > 0.6 || player.hop) bad.push("still in the air " + car.z); if (GAME.S.god || GAME.S.up || car.float) bad.push("still can't be hurt"); if (player.hp < 60 || car.hp < 60 || GAME.S.dead) bad.push("got hurt " + player.hp); if (foot !== (car === player)) bad.push("lost the car"); if (!groundAt(car.x, car.y, 0).road && !foot) bad.push("not on a road");
      Object.assign(car, { vx: 0, vy: 0 }); touch.gas = 1; const x = car.x, y = car.y; if (!foot) { __k.step(90); if (dist(car, { x, y }) < 3) bad.push("won't drive after"); } touch.gas = 0; if (foot) { const v = makeVehicle("sedan", player.x, player.y, 0); cars.push(v); GAME.enterNow(v); __k.step(5); }
    }
    say("sit still and it takes you", took === N, `${took} of ${N}`); say("you come back somewhere else, on the ground, in one piece", !bad.length, bad.slice(0, 4).join(", ")); say("not right where you were", near === 0, near);
    // drive off while it's lining up
    let caught = 0; for (let k = 0; k < 4; k++) { go(k + 20); ALIENS.ship = null; ALIENS.call(); for (let i = 0; i < 200 && !(ALIENS.ship && ALIENS.ship.mode === "you" && ALIENS.ship.beam > 0.3); i++) { car.vx = car.vy = 0; __k.step(6); } for (let i = 0; i < 60; i++) { Object.assign(car, { vx: Math.sin(car.a) * 16, vy: -Math.cos(car.a) * 16 }); __k.step(6); if (GAME.S.up) { caught++; break; } } while (GAME.S.up) __k.step(30); } say("you can drive away from it", !caught, caught); return kit.out;
  },
  rest() {
    const { say, go, dist } = kit(); const h = ALIENS.site; say("there's room to park at swindletop", h, h && `${h.x | 0}, ${h.y | 0}`);
    if (h) { MAIN.warp(h.x + 210, h.y); __k.step(60); for (let i = 0; i < 20 && !(ALIENS.ship && ALIENS.ship.mode === "sit"); i++) __k.step(60); const s = ALIENS.ship; say("it's there at night", s && s.mode === "sit", s && s.mode); say("with somebody standing around", ALIENS.crew.length >= 3, ALIENS.crew.length); __k.step(1200); say("not in a wall", !ALIENS.crew.some(p => buildingAt(p.x, p.y)));
      GAME.leave(true); Object.assign(player, { x: h.x + 13, y: h.y }); __k.step(900); say("walk up and they leave", !ALIENS.crew.length && (!ALIENS.ship || ALIENS.ship.mode === "out"), ALIENS.crew.length); }
    SAVE.crime = true; ALIENS.ship = null; ALIENS.wait = 1e9; const p = ALIENS.grey(car.x + 3, car.y, 0, {}), n = people.length; GAME.hurt(p, 100, 5, 0, player); __k.step(20); say("no stars for hitting one", p.down && !GAME.S.stars && !GAME.S.heat, GAME.S.heat); __k.step(600); say("somebody comes for the body", !people.includes(p) && !ALIENS.crew.includes(p));
    let most = 0, wheel = 0; for (let k = 0; k < 6; k++) { go(k); __k.step(300); most = Math.max(most, people.filter(p => p.who === "tourist").length); wheel = Math.max(wheel, cars.filter(v => v.who && v.who.who === "tourist").length); } say("some of them live here", most > 0 && most <= 4, `${most} walking, ${wheel} driving`);
    go(1); GAME.setStars(2); for (let i = 0; i < 40 && !cars.some(v => v.cop && v.driver); i++) __k.step(60); const cop = cars.find(v => v.cop && v.driver); ALIENS.ship = null; ALIENS.call(); let got = 0; for (let i = 0; i < 160 && !got && !GAME.S.busted; i++) { __k.step(12); const s = ALIENS.ship; if (s && s.had && s.had.was) got = 1; } out.push(["(took a cop)", true, got ? "yes" : cop ? "not this time" : "no cops came"]); GAME.setStars(0); __k.step(200);
    ALIENS.ship = null; ALIENS.wait = 0; const m = MISSIONS.list[0]; MISSIONS.start ? MISSIONS.start(m) : 0; __k.step(600); say("they stay out of missions", !MISSIONS.cur || !ALIENS.ship, MISSIONS.cur ? "in one" : "couldn't start one"); return kit.out;
  },
};
const KIT = `var out = []; function kit() { kit.out = out; const spots = [[84, 296], [-650, 60], [700, 700], [-1500, 500], [300, 1500], [-2400, 300], [1100, 900], [-200, 1900], [-3000, 500], [500, 300]]; env.hour = 21; env.rain = 0; if (!kit.on) { kit.on = 1; MAIN.play(); __k.step(120); }
  return { say: (what, ok, more = "") => out.push([what, !!ok, String(more ?? "")]), dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y), go: k => { env.hour = 21; env.rain = 0; const s = spots[k % spots.length]; MAIN.warp(s[0] + (k * 37) % 90, s[1] + (k * 53) % 90, 5); __k.step(90); } }; }`;
const show = ([n, l]) => { console.log("\n" + n); for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); };
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set();
  const all = await Promise.all([["visits", 2], ["visits", 0], ["you", 2], ["rest", 2]].map(async q => {
    const p = await (await browser.newContext()).newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.stack || e.message));
    await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup, q[1]); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden && ALIENS.on, null, { polling: 200 }); const l = [q[0] + (q[1] ? "" : ", straight down"), await p.evaluate(`${KIT}\n({ ${JOBS[q[0]].toString()} }).${q[0]}()`)]; show(l); return l;
  })); await browser.close(); srv.close();
  for (const e of broke) console.log("error in the game: " + e); process.exit(all.flatMap(a => a[1]).every(r => r[1]) && !broke.size ? 0 : 1);
})();
