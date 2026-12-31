// hit somebody or cut them off: do they come after you, do they quit, and does anybody get mad who shouldn't? opens the real game, nothing drawn. about a minute.
// node tools/ragecheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = process.env.WEB || path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp", ".wasm": "application/wasm" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {};
}
function main() {
  const out = [], say = (w, ok, more = "") => out.push([w, !!ok, more + ""]), step = s => __k.step(Math.round(s * 60)), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), S = GAME.S; R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; if (PICK.on) PICK.close(); MAIN.play(); step(1); env.camMode = 2; NUDGE.soon(1e9);
  const X = -2479.7, Y = -429.8; MAIN.warp(X, Y); step(1);
  // you and one other car on a big empty street. they're behind you, one lane over or right on you
  function pair(off, back, nuts, vy = 20, mine = 12) {
    RAGE.calm(); env.trafficMul = 0; player.hp = 100; S.dead = 0; GAME.setStars(0); if (car === player) { const v = makeVehicle("sedan", X, Y, 0, { lock: 0 }); cars.push(v); Object.assign(player, { x: X, y: Y }); GAME.enterNow(v); }
    for (const l of [cars, people]) for (let i = l.length - 1; i >= 0; i--) if (l[i] !== car && l[i] !== player) l.splice(i, 1); const q = nearestRoad(X, Y, 60, false, 6).s, a = makeVehicle("sedan", 0, 0, 0, { mode: "lane", driver: 1, temper: 0.5, ...(nuts ? { nuts } : {}) }); NPC.send(a, q.r, q.i, 1, 4); cars.push(a); step(0.05); a.v = vy;
    const f = [Math.sin(a.a), -Math.cos(a.a)]; Object.assign(car, { x: a.x + f[0] * back - f[1] * off, y: a.y + f[1] * back + f[0] * off, z: a.z, a: a.a, vx: f[0] * mine, vy: f[1] * mine, av: 0, hp: car.spec.hp, dead: 0, mode: "player" }); return { a, f };
  }
  const go = (f, v, slide = 0) => Object.assign(car, { vx: f[0] * v - f[1] * slide, vy: f[1] * v + f[0] * slide });
  // cut them off
  for (const nuts of ["", "lost", "late"]) { const { a, f } = pair(-3.6, 11, nuts, 16); for (let t = 0; t < 0.8 && !a.rage; t += 0.05) { a.v = Math.max(a.v, 12); go(f, 11, 5); step(0.05); } say(`cut off ${nuts || "a normal one"} and they snap`, a.rage && a.mode === "rage", a.mode); }
  { const { a, f } = pair(0, 26, "", 16); for (let t = 0; t < 4; t += 0.05) { go(f, 9); step(0.05); } say("drive in front of somebody like a normal person and they don't", !a.rage && !RAGE.mad.length); }
  { const { a, f } = pair(-3.6, 4, "", 12); for (let t = 0; t < 4; t += 0.05) { go(f, 12); step(0.05); } say("or next to them", !a.rage); }
  // hit them
  { const { a, f } = pair(0, -9, "lost", 8, 18); a.v = 8; for (let t = 0; t < 1.5 && !a.rage; t += 0.05) { go(f, 18); step(0.05); } say("rear end a slowpoke and they snap", a.rage, a.mode);
    let hits = 0, near = 0, n = 0, t = 0; const h = (o, rel) => { if (o === a && rel > 2) hits++; }; GAME.on.bump.push(h); const p0 = { x: car.x, y: car.y }; for (; t < 60 && a.rage; t += 0.1) { player.hp = 100; car.hp = car.spec.hp; const r = nearestRoad(car.x, car.y, 40, false, 6), L = Math.hypot(r.s.bx - r.s.ax, r.s.by - r.s.ay), k = (r.s.bx - r.s.ax) * f[0] + (r.s.by - r.s.ay) * f[1] > 0 ? 1 : -1; car.a = Math.atan2(k * (r.s.bx - r.s.ax) / L, -k * (r.s.by - r.s.ay) / L); go([Math.sin(car.a), -Math.cos(car.a)], 14); step(0.1); n++; if (D(a, car) < 40) near++; }
    say("they stay on you and hit you back", near / n > 0.6 && hits > 1, `${hits} hits, close ${Math.round(near / n * 100)}% of the time`); say("they get over it", t > 8 && t < 45 && !a.rage, `${t.toFixed(0)} s`); step(8); say("and go back to driving", a.mode === "lane" || !cars.includes(a), a.mode); GAME.on.bump.splice(GAME.on.bump.indexOf(h), 1); }
  { const { a } = pair(-3.6, 11, "", 16); RAGE.snap(a, 0); Object.assign(car, { x: car.x + 400 }); step(1); say("get far enough away and it's over", !a.rage && !RAGE.mad.length); }
  { const { a } = pair(0, 15, "", 4, 0); let t = 0; car.vx = car.vy = 0; for (; t < 12; t += 0.1) { step(0.1); } say("sit there and get honked at, that's not a fight", !a.rage); }
  { pair(-3.6, 11); const l = []; for (let i = 0; i < 6; i++) { const v = makeVehicle("sedan", car.x + 40 + i * 6, car.y + 30, 0, { mode: "free", driver: 1, temper: 0.5 }); cars.push(v); l.push(RAGE.snap(v, 1)); } say("three at a time, tops", l.filter(Boolean).length === 3, l.filter(Boolean).length); RAGE.calm(); }
  { const l = ["cop", "bus"].map(t => { const v = makeVehicle(VEH[t] ? t : "sedan", car.x + 30, car.y, 0, { mode: "lane", driver: 1, ...(t === "cop" ? { cop: 1 } : { keep: 1 }) }); return RAGE.snap(v, 1); }); say("cops and anybody a job's using don't", !l.some(Boolean)); }
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(d); }); }); await new Promise(r => srv.listen(0, r)); const errs = [];
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: 800, height: 400 } }); p.setDefaultTimeout(240000); p.on("pageerror", e => errs.push(e.message)); await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); await p.goto(`http://127.0.0.1:${srv.address().port}/`);
  await p.waitForFunction(() => { __k.step(1); return window.RAGE && GAME.S.state === "title"; }, null, { polling: 100 }); const out = await p.evaluate(main); out.push(["no errors", !errs.length, errs[0] || "none"]); for (const [w, ok, m] of out) console.log(`${ok ? "ok  " : "BAD "}  ${w}  (${m})`); await b.close(); srv.close(); process.exit(out.some(o => !o[1]) ? 1 : 0);
})();
