// do all 17 bumholds work? opens the real game, goes to every one, checks nothing's in the way, eats, and finds the one with the ice cream.
// node tools/bumcheck.js, about 40 seconds
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, cash: 900 }));
}
async function run(crime) {
  const out = [], S = GAME.S, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), toast = () => document.getElementById("toast").textContent, step = s => __k.step(Math.round(s * 60)), B = BUMS;
  const real = R3.frame; R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; env.forced = "clear"; env.rain = 0; MAIN.play(); step(1); env.hour = 14; env.frozen = 1; ALIENS.ship = null; ALIENS.wait = 1e9;
  const put = (x, y) => { if (car !== player) GAME.leave(true); S.stars = 0; Object.assign(player, { x, y, z: 0, vx: 0, vy: 0 }); camX = x; camY = y; };
  B.works = B.SITES[7];      // boomont's last one, so everybody before it is out of ice cream
  for (const s of B.SITES) {
    const nm = `${s.i} ${s.on}`, w = TOWNS.bring(s.x, s.y); if (w) { let on = true; w.finally(() => on = false); while (on) { TOWNS.wait(); await new Promise(r => setTimeout(r, 2)); } }
    const b = buildingAt(s.x, s.y), p = GAME.places.find(q => q.site === s); say(`${nm}: it's there and you can eat`, b && b.lm === B.NAME && p); if (!b || !p) continue;
    const bad = new Set(), half = s.old ? [6, 13.4] : [11.6, 18]; for (let u = -half[0]; u <= half[0]; u += 0.8) for (let n = -half[1]; n <= (s.old ? 13.4 : 24); n += 0.8) {
      const q = s.at(u, n), o = buildingAt(q.x, q.y); if (o && o !== b) bad.add("another building"); if (inWater(q.x, q.y)) bad.add("water"); if (Math.abs(groundAt(q.x, q.y, 0).z) > 0.6) bad.add("a bank");
      for (const g of query(q.x, q.y, q.x, q.y, "segs")) if (g.r.c <= (s.old ? 7 : 6) && segDist2(q.x, q.y, g.ax, g.ay, g.bx, g.by) < (g.r.w / 2) ** 2) { if (Math.abs(u) < 5.4 && Math.abs(n) < 12.9 || g.r.c < 7) bad.add("a street"); }
      for (const { p: r } of query(q.x - 6, q.y - 6, q.x + 6, q.y + 6, "rails")) for (let i = 0; i + 3 < r.length; i += 2) if (segDist2(q.x, q.y, r[i], r[i + 1], r[i + 2], r[i + 3]) < 16) bad.add("tracks");
    }
    say("nothing's in its spot", !bad.size, [...bad].join());
    if (!s.old) { const e = s.at(9, 21.3), k = [Math.round(e.x * 10) / 10, Math.round(e.y * 10) / 10], way = ends.get(k.join()) || [], far = way.filter(r => r.w === 6).map(r => r.p.slice(0, 2).join()).flatMap(q => ends.get(q) || []); say("the driveway goes to a street", far.some(r => r.c <= 6), far.map(r => r.c).join()); }
    put(p.x, p.y); step(0.2); p.used = 0; S.fed = 0; player.hp = 40; const was = SAVE.cash; step(0.5);
    const cold = s.i === 7; say(cold ? "the ice cream works, and it lasts twice as long" : "eating works", player.hp === 100 && (cold ? S.fed > PERKS.FED * 1.9 && /it works/.test(toast()) : S.fed > PERKS.FED * 0.9 && S.fed <= PERKS.FED && (B.ATE.some(a => toast().includes(a)) || /down\. they said try/.test(toast()))), toast()); say(crime ? "it's $12" : "it's free", was - SAVE.cash === (crime ? 12 : 0), was - SAVE.cash); if (cold) { say("then it broke, and it's somewhere else", B.works !== s, B.works.on); B.works = B.SITES[0]; }
    const tall = () => WORLD.near(s.x, s.y, 45).flatMap(c => c.things || []).filter(t => t.k === "bigsign" && Math.hypot(t.x0 - s.x, t.y0 - s.y) < 41); for (let i = 0; i < 40 && !tall().length; i++) step(0.1); const t = tall(); say("there's a tall sign, and it isn't in a street", t.some(t => { const n = nearestRoad(t.x0, t.y0, 30, false, 7); return !buildingAt(t.x0, t.y0) && (!n || n.d > n.s.r.w / 2); }), t.length);
  }
  say("the names go on the map", WORLD.landmarks.filter(l => l.n === B.NAME && !l.town).length === 8); { const T = TOWNS.all.find(w => w.id === "hilsbilee"); if (!TOWNS.here.has("hilsbilee")) { const w = TOWNS.bring(-2690, -4871); if (w) { let on = true; w.finally(() => on = false); while (on) { TOWNS.wait(); await new Promise(r => setTimeout(r, 2)); } } } put(1500, 2500); R3.frame = real; for (let i = 0; i < 1500 && TOWNS.here.has(T.id); i++) { step(0.1); await new Promise(r => setTimeout(r, 2)); if (i % 60 === 59) await new Promise(r => setTimeout(r, 500)); } say("a town takes its own with it", !TOWNS.here.has(T.id) && !GAME.places.some(p => p.n === B.NAME && p.town === T.id) && !WORLD.landmarks.some(l => l.n === B.NAME && l.town === T.id)); }
  say("every line fits a phone", [...B.ATE, ...B.SITES.map(s => `ice cream machine's down. they said try the one ${s.on}.`)].every(l => l.length < 90));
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
