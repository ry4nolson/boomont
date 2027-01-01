// can somebody who isn't great at this get away from the cops? puts stars on you in the real game and drives off like a person with a thumb on a phone: late, a little wobbly, and not that fast.
// node tools/chasecheck.js [--stars 1,2,3] [--seeds 1,2] [--jobs 4] [--sit]      about a minute for one seed. needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright");
const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i < 0 ? d : process.argv[i + 1]; }, WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
// before the game loads: same dice every time, frames stepped by hand, nothing drawn, cops and missions on
function setup() {
  let seed = 1; window.__seed = n => { seed = n * 7919 + 1; }; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime: true }));
}
const sit = +process.argv.includes("--sit");      // just stop and see how long till you're busted
const SPOTS = [[-650, 60], [-1400, -900], [300, 300], [-1330, 700]];
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0), broke = new Set();
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), all = {}, jobs = arg("stars", "1,2,3").split(",").flatMap(s => arg("seeds", "1,2").split(",").flatMap(seed => SPOTS.map((at, i) => ({ stars: +s, seed: +seed * 10 + i, at }))));
  await Promise.all(Array.from({ length: +arg("jobs", 4) }, async () => {
    const p = await browser.newPage(); p.setDefaultTimeout(300000); p.on("pageerror", e => broke.add(e.message)); await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup);
    await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden && window.BOUDIN, null, { polling: 200 }); await p.addScriptTag({ path: path.join(__dirname, "missionbot.js") });
    await p.evaluate(() => { R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; HUD.update = () => {}; MAIN.play(); MAIN.setCam(2); __k.step(5); });
    for (let j; (j = jobs.shift());) {
      const r = await p.evaluate(({ stars, at, seed, sit }) => {
        __seed(seed); GAME.setStars(0); GAME.clearHeli(); GAME.S.dead = GAME.S.busted = 0; player.hp = 100; player.down = 0; if (car !== player) GAME.leave(true); for (let i = cars.length; i--;) if (cars[i].cop) cars.splice(i, 1); for (let i = people.length; i--;) if (people[i].cop) people.splice(i, 1);
        MAIN.warp(...at); __k.step(10); const q = snapToRoad(...at, 200, 4), v = makeVehicle("sedan", q.x, q.y, q.a, {}); cars.push(v); player.x = v.x; player.y = v.y; player.z = v.z = q.z; GAME.enterNow(v); __k.step(60); if (car !== v) throw new Error("couldn't get in the car"); return BOT.getaway({ stars, sit }); }, { ...j, sit }); (all[j.stars] ||= []).push(r);
      console.log(`${j.stars} stars  seed ${j.seed}  ${r.end.padEnd(11)} ${r.t.toFixed(0).padStart(3)} s  first cop ${r.first.toFixed(0)} s, ${r.hits} hits, ${r.close.toFixed(1)} cops on you, ${r.most} stars at most, ${(r.far / r.all * 2.237).toFixed(0)} mph, ${r.foot.toFixed(0)} s on foot, lost ${(r.hp * 100).toFixed(0)}% of the car`);
    }
  }));
  await browser.close(); srv.close(); let bad = broke.size; for (const e of broke) console.log("error in the game: " + e);
  for (const [s, l] of Object.entries(all)) { const away = l.filter(r => r.end === "got away"), av = k => l.reduce((a, r) => a + r[k], 0) / l.length, mins = l.reduce((a, r) => a + r.all, 0) / 60, need = [1, 0.75, 0.75, 0.5, 0.25, 0][s], ok = sit ? av("t") > 4 && (s > 3 || l.every(r => r.end !== "still going")) : away.length >= l.length * need; if (!ok) bad++; console.log(`${ok ? "  ok  " : "  BAD "} ${s} stars: ${sit ? `lasted ${av("t").toFixed(1)} s sitting still, ` : ""}got away ${away.length} of ${l.length}, ${away.length ? (away.reduce((a, r) => a + r.t, 0) / away.length).toFixed(0) + " s" : "never"}. ${(l.reduce((a, r) => a + r.hits, 0) / mins).toFixed(1)} hits a minute, ${av("close").toFixed(1)} cops within 30 m`); }
  process.exit(bad ? 1 : 0);
})();
