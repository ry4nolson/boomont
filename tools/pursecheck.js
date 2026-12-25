// sara, her chair and the purse. opens the real game, walks up to her, runs over the chair, then plays as her and swings.
// node tools/pursecheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, cash: 500 }));
}
async function run(crime) {
  const out = [], S = GAME.S, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)), C = PURSE.CHAIR, her = () => CREW.folks.find(f => f.n === "sara");
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; MAIN.play(); env.hour = 14; env.frozen = 1; for (let i = 0; i < 200 && !her(); i++) { __k.step(1); await new Promise(r => setTimeout(r, 100)); }
  say("sara loads", her()); if (car !== player) GAME.leave(true); const go = (x, y) => { Object.assign(player, { x, y, z: 0, vx: 0, vy: 0 }); camX = x; camY = y; step(1); };
  go(C.x + 1, C.y - 6); for (let i = 0; i < 200 && !PURSE.chair(); i++) { __k.step(1); await new Promise(r => setTimeout(r, 100)); } step(1); const p = her().p; say("she's in her chair at HELL", p && PURSE.chair() && p.bend === PURSE.lounge && Math.hypot(p.x - C.x, p.y - C.y) < 0.1); say("not in a wall", !buildingAt(C.x, C.y)); say("she looks at you", p && Math.abs(p.eye) > 0.05, p && p.eye); step(5); say("and stays put", p === her().p && Math.hypot(p.x - C.x, p.y - C.y) < 0.1);
  { const v = makeVehicle("pickup", C.x + 9, C.y + 0.1, -Math.PI / 2, { hp: 500 }); cars.push(v); player.x = v.x; player.y = v.y - 3; GAME.enterNow(v); her().p.x = C.x; for (let i = 0; i < 90 && PURSE.chair(); i++) { v.vx = -7; v.vy = 0; __k.step(1); } say("a truck can take the chair out", !PURSE.chair()); GAME.leave(true); cars.splice(cars.indexOf(v), 1); }
  { SAVE.me = "sara"; go(C.x + 60, C.y - 40); say("play as her and she's not in two places", !people.some(q => q !== player && q.who === "sara")); say("you've got the purse", PURSE.mine());
    const two = () => [-0.7, 0.7].map(o => { const q = makePerson(player.x + 1.5, player.y + o, { hp: 60 }); people.push(q); return q; }), hit = l => l.filter(q => q.hp < 60).length, swing = () => { player.a = Math.PI / 2; S.cool = 0; touch.punch = true; __k.step(1); touch.punch = false; step(0.6); }; S.stars = 0;
    let l = two(); swing(); say(crime ? "one swing gets both of them" : "with cops and missions off she can't hurt anybody", hit(l) === (crime ? 2 : 0), hit(l)); for (const q of l) people.splice(people.indexOf(q), 1);
    SAVE.me = "ryan"; l = two(); swing(); say(crime ? "ryan's fists still only get one" : "neither can ryan", hit(l) === (crime ? 1 : 0), hit(l)); SAVE.me = "sara"; for (const q of l) people.splice(people.indexOf(q), 1); }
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
