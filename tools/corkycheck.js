// is corky posting? opens the real game, breaks things, floods the street and goes to see him at a few holes. under a minute.
// node tools/corkycheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, cash: 500 }));
}
function run(crime) {
  const out = [], S = GAME.S, el = n => document.getElementById(n), say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)), up = () => el("post").hidden ? "" : el("c-say").textContent;
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; MAIN.play(); step(1); env.hour = 14; env.frozen = 1; NUDGE.soon(1e9);
  const wait = (f, s) => { for (let k = 0; k < s * 10; k++) { const w = f(); if (w) return w; __k.step(6); } return ""; }, off = () => wait(() => !up(), 20);
  // the words
  const all = Object.entries(CORKY.POSTS).flatMap(([k, l]) => l.map(t => [k, t])), bad = all.filter(([, t]) => t.length > 118 || /[\u2014A-Z]{6}/.test(t) || /republican|democrat|maga|trump|biden|election|vote|party/i.test(t)); say("every post's short and about the city", !bad.length, bad.map(b => b[1]).join(" / "));
  say("everything that breaks has a post", Object.values(CORKY.KIND).every(k => CORKY.POSTS[k])); say("you don't hear from him right away", !up());
  // where he stands
  const Z = CORKY.spots; say("he's got plenty of holes to look at", Z.length > 30, Z.length); say("none in a wall, the road or the water", Z.every(q => !buildingAt(q.x, q.y) && !sinksAt(q.x, q.y, 0) && FLAGS.gap(q.x, q.y, 40) > 0.5)); say("none by the family houses", Z.every(q => [...Object.values(HOMES.AT), [YARD.AT.x, YARD.AT.y]].every(h => Math.hypot(h[0] - q.x, h[1] - q.y) > 100)));
  const go = (q, d) => { if (car !== player) GAME.leave(true); Object.assign(player, { x: q.x + Math.sin(q.a + 1) * d, y: q.y - Math.cos(q.a + 1) * d, z: 0, vx: 0, vy: 0 }); camX = player.x; camY = player.y; };
  for (const i of [0, Z.length >> 1, Z.length - 1]) { go(Z[i], 4); step(1); const h = CORKY.him; say("he's there, filming", h && Math.hypot(h.x - Z[i].x, h.y - Z[i].y) < 0.5 && h.prop === "phone" && people.filter(p => p.oils === "corky").length === 1); const t = wait(() => /corky/.test(el("toast").textContent) && el("toast").textContent, 8); say("and he'll tell you about it", t, t); }
  { const h = CORKY.him; GAME.hurt(h, 500, 1, 0, player); step(0.5); say("you can't hurt him, he runs", !h.down && h.hp > 0 && h.off && h.prop !== "phone"); step(26); say("and he comes right back and keeps filming", CORKY.him === h && !h.off && h.prop === "phone"); S.stars = 0; }
  // break something for real
  const road = nearestRoad(Z[0].x, Z[0].y, 60, true, 6).s, a = Math.atan2(road.bx - road.ax, -(road.by - road.ay)); go(Z[0], 30); step(1); const v = makeVehicle("sedan", player.x + 2, player.y, 0, { hp: 5000 }); cars.push(v); GAME.enterNow(v); step(1); off(); step(40); off();
  const cone = WORLD.near(v.x, v.y, 200).flatMap(c => c.props).find(p => /^(cone|wbarrel)$/.test(p.k) && !p.hit); Object.assign(v, { x: cone.x - 8, y: cone.y, a: Math.PI / 2, vx: 0, vy: 0 }); step(1.5); for (let i = 0; i < 40 && !cone.hit; i++) { Object.assign(v, { x: cone.x - 5 + i * 0.27, y: cone.y, a: Math.PI / 2, vx: 16, vy: 0 }); __k.step(1); } v.vx = v.vy = 0; say("hit a cone and he's typing", cone.hit && CORKY.want && CORKY.want.k === "cone", (CORKY.want && CORKY.want.t));
  const p = wait(up, 45); say("then it's on your phone", p && CORKY.POSTS.cone.some(t => p.startsWith(t.split("{")[0])), p); say("no blanks left in it", !/[{}]|undefined/.test(p)); say("signed, with comments", el("post").textContent.startsWith("corky crankface") && /\d+ comments/.test(el("c-back").textContent), el("c-back").textContent); off(); say("same thing twice doesn't get two", !CORKY.post("cone")); say("something bigger bumps something smaller", CORKY.post("flag") && CORKY.post("tower") && CORKY.want.k === "tower"); wait(up, 45); off();
  env.forced = "storm"; env.floodTo = env.flood = 0.3; const w = wait(() => /lake|kayak|water's/.test(up()) && up(), 60); say("he sees the flood", w, w); env.forced = null; env.floodTo = env.flood = 0; off();
  if (crime) { MISSIONS.start(MISSIONS.list[0]); CORKY.post("pole"); let n = 0; for (let k = 0; k < 60 && MISSIONS.cur; k++) { step(1); n += !!up(); } say("quiet on a job", !n); if (MISSIONS.cur) MISSIONS.fail("x"); }
  const every = []; for (const k in CORKY.POSTS) for (const t of CORKY.POSTS[k]) every.push(t); say("nobody's named by accident", every.length === new Set(every).size, every.length + " posts");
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
