// is crockpot street open? opens the real game, walks into all eight doors, then drives through the middle of it.
// node tools/crockpotcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, cash: 500 }));
}
async function run(crime) {
  const out = [], S = GAME.S, C = CROCKPOT, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)), toast = () => document.getElementById("toast").textContent, doors = GAME.places.filter(p => p.kind === "crawl" && C.DOORS.some(d => d.n === p.n));
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); for (const h of hooks.frame) h(dt, 1, () => false); }; ALIENS.on = false; ALIENS.ship = null; ALIENS.wait = 1e9; MAIN.play(); step(1); env.frozen = 1; env.forced = "clear"; env.rain = 0; env.trafficMul = 1; let hour = 14, rain = 0; hooks.step.push(() => { env.hour = hour; env.rain = rain; });
  const foot = () => { if (car !== player) GAME.leave(true); }, stand = (x, y) => { foot(); Object.assign(player, { x, y, z: 0, vx: 0, vy: 0 }); step(0.3); }, far = () => { stand(640, 1200); step(1.5); };
  let v = null; const drive = (x, y, a) => { if (car === player) { v = makeVehicle("sedan", player.x + 2, player.y, 0, { hp: 100 }); cars.push(v); GAME.enterNow(v); } Object.assign(v, { x, y, a, vx: 0, vy: 0, av: 0, z: 0 }); step(0.3); };
  say("it's on the map", WORLD.landmarks.some(l => l.n === C.NAME)); say("all five buildings are there", MAP.buildings.filter(b => b.lm === "crockpot row").length === 5); say("eight doors", doors.length === 8);
  const lane = MAP.roads.filter(r => r.x === "crockpot"); say("the block's closed to traffic", lane.length === 1 && lane[0].c === 7); say("no door's inside a wall", doors.every(p => !buildingAt(p.x, p.y)));
  // traffic and the gps still get around it
  { const a = { x: 180, y: 276 }, b = { x: 375, y: 139 }, r = HUD.findRoute ? HUD.findRoute(a, b) : null; if (r) say("the gps goes around", r.length > 1, r.length); }
  stand(doors[0].x, doors[0].y); step(0.5); say("nobody's out in the afternoon", !C.crew.length); say("and the door says when", /7/.test(GAME.hint), GAME.hint);
  far(); hour = 22; const mid = C.at(80, 2); stand(mid.x, mid.y); step(3); say("four in the band, seventeen watching", C.crew.length === 4 && C.fans.length === 17, `${C.crew.length}, ${C.fans.length}`); say("they're playing", C.playing, C.now); say("five of them are up on the balconies", C.fans.filter(p => p.z > 3).length === 5); say("nobody's standing in a wall", [...C.crew, ...C.fans].every(p => !buildingAt(p.x, p.y)));
  { const inside = cars.filter(c => c.mode === "lane" && !c.parked && (([u, n]) => u > 8 && u < 102 && Math.abs(n) < 11)(C.rel(c))); step(20); say("no traffic turns down it", !inside.length && !cars.some(c => c.mode === "lane" && (([u, n]) => u > 8 && u < 102 && Math.abs(n) < 11)(C.rel(c)))); }
  { const was = CREW.no; CREW.no = () => true; stand(doors[0].x, doors[0].y); say("no kids in the bars", !C.seen.size && /21/.test(GAME.hint), GAME.hint); CREW.no = was; }
  player.hp = 20; const c0 = SAVE.cash; if (crime) { SAVE.cash = 4; far(); stand(doors[0].x, doors[0].y); step(1); say("no money, no wristband", !C.band, GAME.hint); SAVE.cash = c0; stand(mid.x, mid.y); }
  doors.forEach((p, i) => { stand(p.x, p.y); step(0.6); if (!i) say(crime ? "the wristband's $10" : "it's free with cops off", c0 - SAVE.cash === (crime ? 10 : 0), toast()); if (i === 3) say("and only once", C.seen.size === 4 && c0 - SAVE.cash === (crime ? 10 : 0)); }); say("all eight doors work", C.seen.size === 8, C.seen.size); say("and you come out healthy", player.hp === 100, player.hp); if (crime) say("and $70 up", SAVE.cash - c0 === 70, SAVE.cash - c0);
  { const k = SAVE.cash; stand(mid.x, mid.y); stand(doors[2].x, doors[2].y); step(3); say("you can't do it twice in a night", SAVE.cash === k && C.seen.size === 8); } stand(mid.x, mid.y); hour = 14; step(1); hour = 22; step(1); say("tomorrow you can", !C.seen.size && !C.band); far(); stand(mid.x, mid.y); step(2);
  say("they came back", C.crew.length === 4); NPC.scare(mid.x, mid.y, 20); step(0.3); say("a gunshot clears it out", !C.crew.length, toast()); say("nobody's left hanging in the air", people.every(p => p === player || p.down || (p.z || 0) < 1 || Math.hypot(p.x - C.MID.x, p.y - C.MID.y) > 60)); far(); step(75); stand(mid.x, mid.y); step(1); say("they come back later", C.crew.length === 4);
  { const a = C.at(-8, 0); for (let i = people.length - 1; i >= 0; i--) if (people[i] !== player && !people[i].gig) people.splice(i, 1); drive(a.x, a.y, Math.atan2(0.7474, 0.6643)); let hit = 0; for (let i = 0; i < 480; i++) { v.vx = 0.7474 * 16; v.vy = -0.6643 * 16; __k.step(1); hit = Math.max(hit, C.rel(v)[0]); } say("you can drive all the way through it", hit > 104, hit.toFixed(0) + " m"); say("and nobody at the show got run over", !C.crew.length && !people.some(p => p.down && Math.abs(C.rel(p)[1]) < 11 && C.rel(p)[0] > 8 && C.rel(p)[0] < 102), [toast(), ...people.filter(p => p.down).map(p => C.rel(p).map(Math.round))].join(" ")); }
  S.stars = 0; far(); step(75); rain = 1; step(0.5); stand(mid.x, mid.y); step(1); say("no band in the rain", !C.crew.length);
  // a real song off the carport. the file's one off the radio, standing in
  if (!crime) { rain = 0; COUNT.song = () => {}; far(); GIGS.list = [{ id: "1".repeat(16), title: "a song", by: "somebody" }]; stand(mid.x, mid.y); step(3); for (let i = 0; i < 40 && !(GIGS.el && GIGS.el.currentTime > 0.2); i++) { await new Promise(r => setTimeout(r, 100)); step(0.05); } say("a real band's song plays", GIGS.on(C.NAME) && GIGS.el.currentTime > 0.2 && C.now === 'somebody, "a song"', C.now); far(); say("and quits when you leave", !GIGS.on(C.NAME) && GIGS.el.paused); }
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(/^\/song\/play\/1/.test(q.url) ? path.join(WEB, "sounds/radio/whiskey.mp3") : path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] }), broke = new Set();
  const one = async crime => {
    const c = await browser.newContext(), p = await c.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message));
    await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup, crime); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 });
    return p.evaluate(run, crime);
  };
  const all = await Promise.all([false, true].map(one)); await browser.close(); srv.close();
  all.forEach((l, k) => { console.log(k ? "\ncops on" : "cops off"); for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); });
  for (const e of broke) console.log("error in the game: " + e); process.exit(all.flat().every(r => r[1]) && !broke.size ? 0 : 1);
})();
