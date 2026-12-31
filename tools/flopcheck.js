// does everybody fall off a motorcycle right? opens the real game and wrecks a pile of them, nothing drawn. under a minute.
// node tools/flopcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime: true, cash: 500, me: "ryan" }));
}
function run() {
  const out = [], S = GAME.S, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), X = -971, Y = 1168, frame = R3.frame; let watch = null, bad = 0, longest = 0, lost = 0;
  MAIN.play(); env.frozen = true; env.hour = 14; env.trafficMul = 0; RIDERS.on = false; ALIENS.wait = 1e9; SAVE.crime = true;
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); };
  const ok = f => f.q.every(P => P.every(Number.isFinite) && P[1] > f.g - 0.01), step = n => { for (let i = 0; i < n; i++) { __k.step(1); for (const p of FLOP.all) if (p.flop) { if (!ok(p.flop)) bad++; longest = Math.max(longest, p.flop.t); const [a, b] = [p.flop.q[0], p.flop.q[4]], d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / p.flop.s; if (d < 0.45 || d > 1.1) lost++; } } };
  const clean = (x = X, y = Y, z = 0) => { if (car !== player) GAME.leave(true); for (const p of [...FLOP.all]) FLOP.end(p); S.dead = S.busted = 0; S.slow = 1; GAME.setStars(0); Object.assign(player, { down: 0, hp: 100 }); if (Math.hypot(player.x - x, player.y - y) > 60) { MAIN.warp(x - 20, y); step(20); } if (car !== player) GAME.leave(true); for (const l of [cars, people]) for (let i = l.length - 1; i >= 0; i--) if (l[i] !== player && !l[i].keep) l.splice(i, 1); Object.assign(player, { x: x - 22, y, z, vx: 0, vy: 0 }); };
  const put = (t, x, y, a, o = {}) => { const v = makeVehicle(t, x, y, a, { lock: 0, ...o }); cars.push(v); return v; }, until = (f, s) => { let i = 0; for (; i < s * 60 && !f(); i++) step(1); return i < s * 60; };
  // into the side of a parked car, one of everything
  for (const t of ["possum", "badidea", "scooter", "minibike", "dirtbike", "quad"]) {
    clean(); const b = put(t, X, Y + 4, 0, { driver: 1, mode: "free" }); put("sedan", X, Y - 4, Math.PI / 2); for (let i = 0; i < 40 && b.driver; i++) { b.vx = 0; b.vy = -18; step(1); } const p = people.find(q => q.flop); if (!p) { say(`${t}: they come off`, false); continue; }
    let up = 0; const top = (() => { let m = 0; for (let i = 0; i < 60; i++) { step(1); m = Math.max(m, p.hop); } return m; })(), done = until(() => p.hp <= 0 ? p.flop && p.flop.still : !p.flop, 8); say(`${t}: they come off, land and stop`, done && top > 0.1, `${top.toFixed(1)} m up, ${Math.hypot(p.x - X, p.y - Y + 4).toFixed(1)} m from the car, ${p.hp > 0 ? "fine" : "not fine"}`); if (p.hp > 0) { up = until(() => !p.limp, 3); step(60); say("  and get up and leave", up && !p.down && !p.hop && (p.walk || p.flee)); }
  }
  // tapping one doesn't knock anybody off, hitting one does
  for (const [v, off] of [[2.5, false], [9, true], [16, true]]) { clean(); const b = put("possum", X, Y - 3, 0, { driver: 1, mode: "free" }), c = put("sedan", X, Y + 4, 0); player.x = X; player.y = Y + 4; GAME.enterNow(c); for (let i = 0; i < 200 && b.driver && Math.abs(b.vy) < 0.3; i++) { c.vx = 0; c.vy = -v; step(1); } step(10); say(`you hit one at ${Math.round(v * 2.24)} mph and they ${off ? "come off" : "stay on"}`, !b.driver === off); }
  // you
  const me = (v, fn) => { clean(); const b = put("badidea", X, Y + 4, 0); put("sedan", X, Y - 4, Math.PI / 2); player.x = X; player.y = Y + 4; GAME.enterNow(b); for (let i = 0; i < 60 && car === b; i++) { b.vx = 0; b.vy = -v; step(1); } if (fn) fn(b); return b; };
  me(18); say("you come off too", car === player && player.flop && player.hp > 0 && player.hp < 100, `${Math.round(player.hp)} health`); { let t = 0; for (; t < 600 && player.flop; t++) step(1); say("and you're up quick", t < 260, `${(t / 60).toFixed(1)} s on the ground`); until(() => !S.out, 3); const x = player.x; keys.right = true; step(60); keys.right = false; say("then you can walk", !S.out && !player.down && Math.abs(player.x - x) + Math.abs(player.vy) > 1); }
  me(18); step(10); { let t = 0; const v = put("sedan", player.x + 3, player.y + 3, 0); GAME.useDoor(); step(5); say("can't get in a car upside down", car === player); GAME.enterNow(v); step(5); say("but if the game puts you in one it lets go", car === v && !player.flop && !S.out && !player.limp); }
  me(18, () => { step(5); player.hp = 1; player.down = 0; GAME.hurt(player, 50); }); say("dying in the middle of it", S.dead && player.flop); S.slow = 1; until(() => !S.dead, 20); step(5); say("you wake up at the hospital standing", !S.dead && !player.down && !player.flop && !S.out && !player.limp && player.hp > 0);
  me(18); step(20); MAIN.warp(-230, 200); step(10); say("get moved across town and it's over", !player.flop && !player.down && !S.out);
  // a car on top of somebody that's lying there
  { clean(); const b = put("possum", X, Y, 0, { driver: 1, mode: "free" }); RIDERS.spill(b, 9, true); step(100); const p = people.find(q => q.flop), c = p && put("pickup", p.x, p.y + 9, 0); for (let i = 0; i < 90 && c; i++) { c.vx = 0; c.vy = -12; step(1); } say("run over on the ground and they stay on the ground", p && p.hop < 1.2 && Math.hypot(p.x - X, p.y - Y) < 25, p && `${p.hop.toFixed(1)} up`); }
  { clean(); for (let i = 0; i < 12; i++) RIDERS.spill(put("possum", X + (i % 4) * 2 - 3, Y + (i >> 2) * 3, i, { driver: 1, mode: "free", vx: Math.sin(i) * 14, vy: -Math.cos(i) * 14 }), 12, true); step(5); const t = Date.now(); step(60); say("twelve at once", FLOP.all.length > 9, `${((Date.now() - t) / 60).toFixed(1)} ms a frame, everything included`); step(500); say("and nobody's stuck", people.every(p => !p.limp)); }
  { clean(); const b = put("possum", X, Y, 0, { driver: 1 }); b.hp = 1; b.vy = -8; GAME.hurtCar(b, 50, null, null); const p = until(() => { if (b.driver) { b.vx = 0; b.vy = -8; } return people.some(q => q.flop); }, 6); say("one that blows up throws them", p && !b.driver); }
  say("no part of anybody went through the road", !bad, bad); say("nobody's neck came off", !lost, lost); say("nothing goes on forever", longest < 9.2, `longest was ${longest.toFixed(1)} s`); R3.frame = frame;
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await browser.newPage(), broke = new Set(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message));
  await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden && typeof FLOP !== "undefined", null, { polling: 200 });
  const l = await p.evaluate(run); await browser.close(); srv.close(); for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`);
  for (const e of broke) console.log("error in the game: " + e); process.exit(l.every(r => r[1]) && !broke.size ? 0 : 1);
})();
