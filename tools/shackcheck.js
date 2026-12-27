// does the guy in the shack know you're there? walks up to it from the road, stands on the porch, tries to get in, shows up at 1 in the morning
// and drives over his signs. about 20 seconds.
// node tools/shackcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", "{}");
}
function run() {
  const out = [], said = [], say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), { C, at, SAY } = SHACK, all = Object.values(SAY).flat(), chat = HUD.chat; HUD.chat = (t, s) => { const ok = chat(t, s); if (ok && /^from inside/.test(t)) said.push(t.slice(14, -1)); return ok; };
  env.trafficMul = 0; env.hour = 11; env.frozen = 1; MAIN.play(); __k.step(2); const put = (u, n) => { const p = at(u, n); Object.assign(player, { x: p.x, y: p.y, z: 0, hop: 0, vx: 0, vy: 0 }); }, wait = s => __k.step(s * 60);
  MAIN.warp(at(0, 16).x, at(0, 16).y); if (car !== player) GAME.leave(true); WORLD.stream(C.x, C.y, 150, 1e9); __k.step(30); const parts = SHACK.things();
  say("it's standing", parts.length >= 10 && !parts.some(q => q.hit), parts.length + " things you can knock over"); say("nobody's house is near it", [...HOMES.LABELS, ["", YARD.AT.x, YARD.AT.y]].every(([, x, y]) => Math.hypot(x - C.x, y - C.y) > 800)); say("it's on the map, and gps can get there", WORLD.landmarks.some(l => l.n === SHACK.NAME && Math.hypot(l.gx - C.x, l.gy - C.y) < 30));
  const trees = WORLD.near(C.x, C.y, 20).flatMap(c => c.trees || []).filter(q => q.k !== "bush"), inThe = (x, y) => { const u = (x - C.x) * -0.146 + (y - C.y) * 0.989, n = (x - C.x) * 0.989 + (y - C.y) * 0.146; return Math.abs(u) < 3 && n > -2.3 && n < 14; }; say("no trees in the shack or the way in", !trees.some(q => inThe(q.x, q.y)));
  const hear = (what, u, n, k, s = 16) => { said.length = 0; put(u, n); wait(s); say(what, said.length && said.every(l => SAY[k].includes(l)), said[0] || "nothing"); };
  hear("stop out front and he hears you", 0, 15, "road"); hear("come up the drive and he says something else", 1, 8, "yard"); hear("get on the porch and he really does", 0.2, 2.7, "porch"); say("you're standing on the porch, not in it", footing(player.x, player.y, 0, 0.1) > 0.15, footing(player.x, player.y, 0, 0.1).toFixed(2));
  { let bad = 0; for (const [u, n, du, dn] of [[-0.5, 2.6, 0, -1], [0, -5, 0, 1], [-5.5, -1, 1, 0]]) { put(u, n); const g = at(du, dn), vx = (g.x - C.x) * 3, vy = (g.y - C.y) * 3; for (let i = 0; i < 180; i++) { player.vx = vx; player.vy = vy; player.x += vx / 60; player.y += vy / 60; __k.step(1); const a = (player.x - C.x) * -0.146 + (player.y - C.y) * 0.989, b = (player.x - C.x) * 0.989 + (player.y - C.y) * 0.146; if (Math.abs(a) < 2.5 && b > -1.8 && b < 1.5) bad++; } } say("you can't walk in", !bad, bad); }
  env.hour = 1; hear("he's asleep at 1 in the morning, sort of", 1, 8, "late"); env.hour = 11; said.length = 0; put(0, 15); wait(300); say("he doesn't say the same thing twice in a row", said.length > 5 && said.every((l, i) => l !== said[i - 1]), said.length + " in five minutes"); say("nothing he says is too long for a phone", all.every(l => l.length < 90), Math.max(...all.map(l => l.length)));
  put(0, 60); wait(3); say("he quits when you leave", (said.length = 0, wait(20), !said.length));
  // his signs. at 30 miles an hour
  { const v = makeVehicle("pickup", at(2.7, 24).x, at(2.7, 24).y, Math.atan2(-0.989, 0.146), { lock: 0 }); cars.push(v); put(2.7, 26); GAME.enterNow(v); __k.step(30); v.vx = -0.989 * 14; v.vy = -0.146 * 14; for (let i = 0; i < 240; i++) __k.step(1); const n = SHACK.things().filter(q => q.hit).length; say("the signs come down", n > 0, n); say("and he heard it", said.some(l => SAY.broke.includes(l)), said[0] || "nothing"); const b = (v.x - C.x) * 0.989 + (v.y - C.y) * 0.146; say("the shack doesn't", b > 0.5, b.toFixed(1) + " m from the middle"); }
  HUD.chat = chat; return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set(), p = await browser.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.stack || e.message));
  await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.addInitScript(setup); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 }); const l = await p.evaluate(run); await browser.close(); srv.close();
  for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); for (const e of broke) console.log("error in the game: " + e); process.exit(l.every(r => r[1]) && !broke.size ? 0 : 1);
})();
