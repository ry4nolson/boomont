// does the blood on the screen do what it should? opens the real game, hurts you, and looks at the picture.
// node tools/gorecheck.js, about half a minute
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime: true, cash: 500 }));
}
function run() {
  const out = [], S = GAME.S, c = document.getElementById("gore"), hp = document.getElementById("hp"), say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)), W = innerWidth, H = innerHeight;
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; NPC.density = 0; MAIN.play(); step(1); if (car !== player) GAME.leave(true); step(1); NUDGE.soon(1e9);
  // how much of a piece of the screen has blood on it, 0 to 1. x and y go from 0 to 1 too
  const red = (x0, y0, x1, y1) => { if (c.hidden) return 0; const w = c.width, h = c.height, d = c.getContext("2d").getImageData(w * x0 | 0, h * y0 | 0, w * (x1 - x0) | 0, h * (y1 - y0) | 0).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; return n / (d.length / 4); }, pct = n => (n * 100).toFixed(1) + "%";
  const at = (h, s = 4) => { player.hp = h; step(s); return red(0, 0, 1, 1); };
  say("nothing there when you're fine", c.hidden && at(100) === 0 && at(50) === 0); const l = [42, 28, 14, 1].map(h => at(h)); say("the worse off you are the more there is", l[0] > 0 && l[0] < l[1] && l[1] < l[2] && l[2] < l[3], l.map(pct));
  { const m = red(0.3, 0, 0.7, 1); say("the middle stays clear, even about dead", m < 0.01, pct(m)); say("it's not most of the screen", l[3] < 0.35, pct(l[3])); }
  say("it's under every button and the map", [...document.querySelectorAll("#hud > :not(#gore, #tags)")].every(e => c.compareDocumentPosition(e) & 4)); say("it can't take a tap", getComputedStyle(c).pointerEvents === "none");
  { let n = 0; const g = c.getContext("2d"), was = g.clearRect; g.clearRect = function (...a) { n++; return was.apply(this, a); }; step(2); g.clearRect = was; say("it isn't getting drawn when nothing's changing", n === 0, n); }
  say("the bar matches", Math.abs(parseFloat(hp.style.width) - player.hp) < 0.01 && document.getElementById("vitals").classList.contains("low"), hp.style.width);
  say("all better, all gone", at(100, 3) === 0 && c.hidden); S.armor = 0; S.fed = 0; GAME.hurt(player, 9); step(0.3); const hit = red(0, 0, 1, 1); step(4); say("one hit shows, then it runs off", hit > 0 && c.hidden, pct(hit));
  { const v = document.getElementById("vest"), a = v.hidden; S.armor = 60; step(0.3); say("the vest bar's only there with a vest on", a && !v.hidden); S.armor = 0; player.hp = 100; step(1); }
  GAME.hurt(player, 500); step(1); say("a lot when you're wasted", red(0, 0, 1, 1) > l[2], pct(red(0, 0, 1, 1))); for (let i = 0; i < 40 && S.dead; i++) step(1); step(2); say("clean when you're out of the hospital", player.hp === 100 && c.hidden, player.hp);
  { player.hp = 100; step(1); player.hp = 10; step(7); const a = player.hp; step(4); const b = player.hp; step(12); say("you heal by yourself, after a bit", a === 10 && b > 15 && b < 40, `${a}, then ${b.toFixed(0)}`); say("only about half, and the blood's gone", player.hp === 50 && c.hidden, player.hp); player.hp = 70; step(12); say("over half stays put", player.hp === 70, player.hp); }
  { player.hp = 100; step(1); let low = 100; for (let i = 0; i < 9; i++) { player.hp = Math.min(player.hp, 40 - i * 4); step(6); low = Math.min(low, player.hp); } say("no healing while you're getting hit", low === 8 && player.hp === 8, player.hp); }
  { player.hp = 100; step(1); player.hp = 20; const n = GAME.makeCop(makePerson(player.x + 6, player.y, {})); people.push(n); S.copK = 0; S.lockHeat = 1; for (let i = 0; i < 130; i++) { S.heat = 1.4; S.stars = 1; S.bustT = 0; n.x = player.x + 6; n.y = player.y; n.down = 0; if (!people.includes(n)) people.push(n); step(0.1); } const a = player.hp; people.splice(people.indexOf(n), 1); S.lockHeat = 0; GAME.setStars(0); step(14); say("not while a cop can see you, then yes", a <= 20 && player.hp > a, `${a.toFixed(0)}, then ${player.hp.toFixed(0)}`); }
  player.hp = 20; step(1); S.god = true; step(0.2); say("not in the demo", c.hidden); S.god = false; player.hp = 100; return out;
}
const SIZES = [[990, 444], [360, 662], [1440, 900]];
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set();
  const one = async ([width, height]) => {
    const c = await browser.newContext({ viewport: { width, height }, hasTouch: width < 1000, isMobile: width < 1000 }), p = await c.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message));
    await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 });
    return p.evaluate(run);
  };
  const all = await Promise.all(SIZES.map(one)); await browser.close(); srv.close();
  all.forEach((l, k) => { console.log((k ? "\n" : "") + SIZES[k].join("x")); for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); });
  for (const e of broke) console.log("error in the game: " + e); process.exit(all.flat().every(r => r[1]) && !broke.size ? 0 : 1);
})();
