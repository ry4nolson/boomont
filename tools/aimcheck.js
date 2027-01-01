// how fast do the cops kill you? puts real cops around you in the real game and counts what they hit: standing there, running, riding moon, in a car, and with a car in the way.
// node tools/aimcheck.js      about a minute, four at once. numbers are seconds from full health, no vest. needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 5; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 30; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime: true, picked: 99 }));
}
async function run([part, parts]) {
  const out = [], S = GAME.S, X = 430, Y = 390; env.trafficMul = 0; MAIN.play(); env.hour = 14; env.frozen = 1; env.forced = "clear";
  for (let i = 0; i < 400 && !CREW.done; i++) { __k.step(1); await new Promise(r => setTimeout(r, 100)); } GAME.leave(true); S.copK = 0; S.lockHeat = 1;
  // n cops in a ring around the spot. you go around in a circle at v. gives back how many seconds you'd last from full health
  const last = ({ v = 0, stars = 3, n = 4, SECS = 25, ride, wheels, wall, ring = 12, swat = 0 }) => {
    if (S.mount) CREW.off(true); if (car !== player) GAME.leave(true); cars.length = 0; people.splice(0, people.length, player); Object.assign(player, { x: X, y: Y, hidden: 0, hop: 0, down: 0, hp: 100 }); S.dead = S.busted = 0;
    if (ride) CREW.on(CREW.pets.find(p => p.n === ride)); if (wheels) { const c = makeVehicle("sedan", X, Y, 0, {}); cars.push(c); GAME.enterNow(c); if (car !== c) throw new Error("couldn't get in"); }
    if (wall) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; cars.push(makeVehicle("sedan", X + Math.sin(a) * 5, Y - Math.cos(a) * 5, a + Math.PI / 2, { mode: "free" })); }
    const L = []; for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n + 0.3, p = GAME.makeCop(makePerson(X + Math.sin(a) * ring, Y - Math.cos(a) * ring, {}), swat); L.push([p, p.x, p.y]); people.push(p); }
    let lost = 0, dents = 0, b = 0; const r = 6;
    for (let i = 0; i < SECS * 30; i++) {
      b += v / r / 30; const o = { x: X + (v ? Math.cos(b) * r : 0), y: Y + (v ? Math.sin(b) * r : 0), vx: v ? -Math.sin(b) * v : 0, vy: v ? Math.cos(b) * v : 0 }; Object.assign(car, o); player.x = o.x; player.y = o.y; player.hp = 100; if (car !== player) { car.hp = car.spec.hp; car.burn = 0; }
      S.heat = stars + 0.4; S.stars = stars; S.bustT = 0; S.armor = 0; for (const [p, x, y] of L) { p.x = x; p.y = y; p.hp = 75; p.down = 0; if (!people.includes(p)) people.push(p); } if (wall) for (const c of cars) { c.hp = c.spec.hp; c.burn = 0; }
      __k.step(1); lost += 100 - Math.max(0, player.hp); if (player.hp <= 0) { S.dead = 0; player.down = 0; } if (car !== player) dents += car.spec.hp - car.hp;
    }
    return { secs: lost ? 100 / (lost / SECS) : 999, dents: dents / SECS };
  };
  const R = {}; const T = [["standing, 4 cops", {}], ["running, 4 cops", { v: 8, SECS: 240 }], ["moon, 4 cops", { v: 18, SECS: 240, ride: "moon" }], ["moon, not moving", { ride: "moon" }], ["behind cars, 4 cops", { wall: 1 }], ["moon with cars around", { ride: "moon", wall: 1 }], ["standing, 1 cop", { n: 1 }], ["standing, 2 stars", { stars: 2 }], ["standing, 8 cops, 3 stars", { n: 8, stars: 3 }], ["running, 8 cops, 3 stars", { n: 8, stars: 3, v: 8 }], ["moon, 8 cops, 3 stars", { n: 8, stars: 3, v: 18, ride: "moon" }], ["running, 4 stars, swat and the helicopter", { n: 6, stars: 4, v: 8, swat: 1 }], ["moon, 4 stars, swat and the helicopter", { n: 6, stars: 4, v: 18, swat: 1, ride: "moon" }], ["car, 3 stars", { n: 6, stars: 3, v: 16, wheels: 1 }]];
  for (const [n, o] of T.filter((_, i) => i % parts === part)) { R[n] = last(o); await new Promise(r => setTimeout(r, 5)); } return R;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), R = {}; let bad = 0;
  await Promise.all([0, 1, 2, 3].map(async part => {
    const p = await b.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => { bad++; console.log("error:", e.message); }); await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup);
    await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 }); Object.assign(R, await p.evaluate(run, [part, 4]));
  }));
  await b.close(); srv.close(); for (const [n, r] of Object.entries(R)) console.log(n.padEnd(44), r.secs > 900 ? "never" : r.secs.toFixed(1) + " s to die", r.dents ? `, car loses ${r.dents.toFixed(1)} a second` : "");
  const at = n => R[n].secs, ok = (what, t) => { if (!t) bad++; console.log(t ? "  ok  " : "  BAD ", what); };
  ok("standing in the open with four of them lasts 5 to 15 seconds", at("standing, 4 cops") > 5 && at("standing, 4 cops") < 15); ok("nobody shoots under 3 stars", at("standing, 2 stars") > 900); ok("running beats standing", at("running, 4 cops") > at("standing, 4 cops") * 1.3); ok("riding fast beats running", at("moon, 4 cops") > at("running, 4 cops") * 1.3);
  ok("sitting still on a pet is about the same as standing", at("moon, not moving") < at("standing, 4 cops") * 1.6); ok("cars stop bullets, on foot and on a pet", at("behind cars, 4 cops") > 900 && at("moon with cars around") > 900); ok("eight of them on foot still isn't instant", at("standing, 8 cops, 3 stars") > 4); ok("and they can still get you", at("moon, 8 cops, 3 stars") < 60);
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error("the check itself broke:", e.message); process.exit(2); });
