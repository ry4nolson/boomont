// monica on what's going on around you (web/callouts.js): sinkholes, road rage, roofs, the grandmas and the saucer. is it the right line, and is every recording there. about a minute.
// node tools/calloutcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp", ".mp3": "audio/mpeg" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {};
}
async function play(half) {
  const out = [], S = GAME.S, T = CALLOUTS.T, heard = [], say = (w, ok, more = "") => out.push([w, !!ok, more + ""]), step = async n => { for (let i = 0; i < n * 60; i += 30) { __k.step(Math.min(30, Math.round(n * 60 - i))); await new Promise(r => setTimeout(r, 1)); } };
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; env.hour = 14; env.frozen = 1; env.forced = "clear"; env.rain = 0; HOLIDAYS.today = []; Object.defineProperty(window, "SHOW", { value: null, configurable: true, writable: true });
  const tell = HUD.scan; HUD.scan = (w, t, d) => { if (w) heard.push(t); return tell(w, t, d); }; let st = "scanner"; Object.defineProperty(SFX, "scanner", { get: () => st === "scanner", configurable: true });
  // did she say one of these in the next n seconds? the regular calls get cut short, or it's luck whether the radio's free before the news is old
  const got = (...k) => k.find(k => heard.includes(T[k][1])), wait = async (n, ...k) => { for (let i = 0; i < n * 2 && !got(...k); i++) { await step(0.5); if (!got(...k)) MONICA.hush(); } return got(...k); }, ready = () => { MONICA.hush(); heard.length = 0; CALLOUTS.fresh(); };
  MAIN.play(); if (car !== player) GAME.leave(true); ALIENS.ship = null; ALIENS.wait = 1e9; SINK.soon(1e9); await step(3);
  const drive = t => { if (car !== player) GAME.leave(true); const v = makeVehicle(t, player.x, player.y, 0); cars.push(v); GAME.enterNow(v); return v; };
  if (!half) {
    const bad = [], ac = new OfflineAudioContext(1, 1, 24000); for (const [l, f] of Object.entries(CALLOUTS.clips)) try { const b = await ac.decodeAudioData(await (await fetch("voices/" + f)).arrayBuffer()); if (b.duration < 0.7 || b.duration > 8) bad.push(l); } catch (e) { bad.push(l); } say("every recording's there and plays", !bad.length, bad.join(", ") || Object.keys(CALLOUTS.clips).length);
    const cave = () => SINK.cave(player.x + 25, player.y, 0, 2.6); ready(); cave(); say("the road falls in", await wait(50, "fell")); ready(); cave(); say("the second one's another one", await wait(50, "another") && !got("fell"));
    ready(); const p = makeVehicle("sedan", player.x + 12, player.y + 6, 0); cars.push(p); SINK.swallow(SINK.list.filter(h => h.live).pop(), p); say("a car in a hole", await wait(50, "hole"));
    ready(); drive("sedan"); const o = makeVehicle("sedan", player.x + 9, player.y - 9, 0, { ai: 1 }); o.driver = true; o.mode = "free"; cars.push(o); const mad = RAGE.snap(o, 1); say("somebody's mad at you", mad && await wait(50, "race"), mad);
    RAGE.calm(); await step(1); ready(); o.driver = true; o.mode = "free"; Object.assign(o, { x: car.x + 9, y: car.y - 9 }); const cut = RAGE.snap(o, 0); say("you cut them off, so wave", cut && await wait(50, "wave"), cut); RAGE.calm();
    st = "off"; ready(); cave(); await step(30); say("nothing with the scanner off", !Object.keys(T).some(k => got(k))); st = "scanner"; ready(); SHOW = { on: true, left: -10 }; cave(); await step(20); say("nothing over the fireworks", !Object.keys(T).some(k => got(k))); SHOW = null;
    ready(); MISSIONS.take(MISSIONS.list.find(d => d.id === "gator")); await step(2); heard.length = 0; cave(); await step(30); say("nothing on a job", !Object.keys(T).some(k => got(k)), heard.length + " lines"); return out;
  }
  // on a roof, going somewhere, down a straight flat street
  const flat = MAP.roads.flatMap(r => r.c >= 2 && r.c <= 6 ? [r] : []).flatMap(r => { const l = []; for (let i = 0; i + 3 < r.p.length; i += 2) { const x = (r.p[i] + r.p[i + 2]) / 2, y = (r.p[i + 1] + r.p[i + 3]) / 2; if (Math.hypot(r.p[i] - r.p[i + 2], r.p[i + 1] - r.p[i + 3]) > 64 && Math.hypot(x, y) < 6000 && !query(x - 30, y - 30, x + 30, y + 30, "segs").some(s => s.r !== r || s.az > 0.02 || s.bz > 0.02) && !query(x - 34, y - 34, x + 34, y + 34, "buildings").length) l.push([x, y]); } return l; })[0];
  const [X, Y] = flat, ride = async (t, her) => {
    if (car !== player) GAME.leave(true); for (let i = cars.length - 1; i >= 0; i--) if (Math.hypot(cars[i].x - X, cars[i].y - Y) < 60) cars.splice(i, 1); Object.assign(player, { x: X, y: Y, z: 0, hop: 0, vx: 0, vy: 0 }); camX = X; camY = Y; await step(1); for (const e of BUMP.near(X, Y, 45)) BUMP.take(e); ready();
    const v = makeVehicle(t, X - 20, Y, Math.PI / 2, { lock: 0 }); v.z = 0; cars.push(v); player.her = her; Object.assign(player, { x: v.x, y: v.y, z: v.spec.ht - 0.1, hop: 1 }); S.leap = 1; S.hopV = 0; for (let i = 0; i < 120 && S.leap; i++) __k.step(1); if (!HOP.on) return "never got on";
    for (let i = 0; i < 900 && !got("truck", "down"); i++) { v.vx = 4.6; v.vy = 0; v.mode = "free"; __k.step(1); if (i % 30 === 0) { if (!got("truck", "down")) MONICA.hush(); await new Promise(r => setTimeout(r, 1)); } } const k = got("truck", "down"), on = !!HOP.on; cars.splice(cars.indexOf(v), 1); await step(0.5); return k || `nothing, ${on ? "still on" : "fell off"}`;
  }, rides = []; for (const [t, her] of [["pickup", false], ["pickup", false], ["sedan", false], ["pickup", true]]) rides.push(await ride(t, her)); player.her = false;
  say("standing on a moving truck", rides[0] === "truck", rides); say("the next time she wants you down", rides[1] === "down"); say("a car's not a truck", rides[2] === "down"); say("no 'he' if you're a she", rides[3] === "down");
  ready(); env.hour = 22; let i = 0; while (ALIENS.call() && i++ < 40) { await step(0.5); await new Promise(r => setTimeout(r, 50)); } say("lights in the sky at night", ALIENS.ship && await wait(50, "lights", "hover"), got("lights", "hover")); 
  ready(); Object.assign(ALIENS.ship || {}, { mode: "you", t: 0, on: 0 }); say("it takes you and gives you back", await wait(70, "again")); ALIENS.ship = null; ALIENS.wait = 1e9; env.hour = 14; S.up = 0; S.god = false; await step(2);
  const seen = []; for (const [x, y] of [[-2200, 1000], [-1500, 700], [-2700, 1300], [700, 980], [-1900, -300]]) {
    GRANS.drop(); MAIN.warp(x, y, 9); await step(1.5); if (seen.length > 2) break; for (let i = 0; i < 40 && !GRANS.g; i++) { GRANS.soon(); await step(0.3); await new Promise(r => setTimeout(r, 30)); } const g = GRANS.g; if (!g) continue; if (car !== player) GAME.leave(true);
    Object.assign(player, { x: g.o.x + g.o.nx * (g.L + 5) + g.o.ux * 4, y: g.o.y + g.o.ny * (g.L + 5) + g.o.uy * 4, z: 0 }); camX = player.x; camY = player.y; ready(); seen.push(await wait(70, "maam", "ladies", "back") || "nothing");
  }
  say("the grandmas, a different one every time", seen.length > 1 && !seen.includes("nothing") && new Set(seen).size === seen.length, seen.join(", ")); return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set(); async function run(half) { const p = await (await browser.newContext({ timezoneId: "America/Chicago" })).newPage(); p.setDefaultTimeout(120000); p.on("pageerror", e => broke.add(e.message));
  await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); await p.addInitScript(() => { if (!localStorage.getItem("gtb-save")) localStorage.setItem("gtb-save", JSON.stringify({ crime: true, picked: 1 })); });
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden && window.HOLIDAYS && window.CALLOUTS && window.GRANS && window.SINK && window.RAGE, null, { polling: 200 }); return p.evaluate(play, half); }
  const l = (await Promise.all([run(0), run(1)])).flat(); await browser.close(); srv.close();      // two pages, side by side
  for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); for (const e of broke) console.log("error in the game: " + e); process.exit(l.every(r => r[1]) && !broke.size ? 0 : 1);
})();
