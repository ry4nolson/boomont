// do the excavators work, and can you see past the front of the big rigs? opens the real game, gets in both of them at a real job, drives, turns in place, swings at stuff, leans on a wall.
// node tools/diggercheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, cash: 500 }));
}
function run(crime) {
  const out = [], S = GAME.S, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)), up = () => { for (const k of ["up", "down", "left", "right", "hb"]) keys[k] = 0; pad.hb = touch.hb = false; };
  const draw = R3.frame; R3.frame = (dt, f) => WORLD.stream(f.x, f.y, 170, 3); env.trafficMul = 0; NPC.density = 0; MAIN.play(); step(1); env.hour = 14; env.frozen = 1; const clear = () => { up(); if (car !== player) GAME.leave(true); for (let i = cars.length - 1; i >= 0; i--) if (!cars[i].keep) cars.splice(i, 1); };
  const all = WORKS.ZONES.flatMap(z => z.items).filter(q => q.z < 0.3), left = q => WORLD.near(q.x, q.y, 3).flatMap(c => c.props).filter(p => p.it === q).length;
  for (const [k, t, n] of [["wdigger", "digger", "the big one"], ["wmini", "minidigger", "the little one"]]) {
    clear(); const it = all.filter(q => q.k === k)[3], go = (x, y) => { Object.assign(player, { x, y, z: it.z, vx: 0, vy: 0 }); camX = x; camY = y; }; go(it.x + Math.cos(it.a) * 2.4, it.y + Math.sin(it.a) * 2.4); for (let i = 0; i < 20 && !left(it); i++) step(0.2);      // the block loads a bit at a time, slower on a busy machine
    step(0.6); say(n + ": it says you can get in", /excavator/.test(document.getElementById("hint").textContent), document.getElementById("hint").textContent);
    GAME.useDoor(); step(0.6); const v = car; say(n + ": you're in it, right where it was", v.type === t && Math.hypot(v.x - it.x, v.y - it.y) < 0.6, v.type); say(n + ": there isn't another one under you", left(it) === 0, left(it));
    const a = v.a, x = v.x, y = v.y; keys.right = 1; step(0.7); up(); step(0.4); say(n + ": turns in place", v.a - a > 0.4 && Math.hypot(v.x - x, v.y - y) < 0.4, (v.a - a).toFixed(2));
    for (const [w, on] of [["keyboard", () => { keys.hb = 1; }], ["controller", () => { pad.hb = true; }], ["phone", () => { touch.hb = true; }]]) { let far = 0; on(); for (let i = 0; i < 70; i++) { __k.step(1); if (pad.hb !== undefined && w === "controller") pad.hb = true; far = Math.max(far, Math.abs(DIGGER.arm(v).a)); } up(); step(2.5); say(`${n}: the arm swings, ${w}`, far > 0.9 && Math.abs(DIGGER.arm(v).a) < 0.1, far.toFixed(2)); }
    GAME.leave(); step(0.3); say(n + ": you can get back in", car === player && GAME.nearestCar() === v);
    // out in the open
    const lot = () => { clear(); const s = snapToRoad(-1900, 1250), v = makeVehicle(t, s.x, s.y, s.a, { z: s.z || 0, lock: 0 }); cars.push(v); GAME.player.x = s.x; GAME.player.y = s.y; GAME.enterNow(v); step(0.2); return v; }, spot = (v, f, r) => [v.x + Math.sin(v.a) * f + Math.cos(v.a) * r, v.y - Math.cos(v.a) * f + Math.sin(v.a) * r], K = DIGGER.KIND[t].s;
    { const v = lot(); keys.up = 1; step(5); const top = v.speedF; up(); keys.down = 1; step(4); const back = v.speedF; up(); step(2); say(n + ": it's slow, both ways, and it stops", top > 3 && top < 7 && back < -2 && back > -6 && Math.hypot(v.vx, v.vy) < 0.1, `${top.toFixed(1)} and ${back.toFixed(1)} m/s`); }
    for (const o of ["sedan", "bus"]) { const v = lot(), [x, y] = spot(v, 5 * K, 2.2 * K + VEH[o].wid / 2), c = makeVehicle(o, x, y, v.a, { z: v.z }); cars.push(c); step(0.1); const hp = v.hp; keys.hb = 1; step(3); up(); step(1); const d = Math.hypot(c.x - x, c.y - y); say(`${n}: knocks a ${o} over there somewhere`, d > (o === "bus" ? 0.4 : 1) && c.hp < c.spec.hp && v.hp === hp, d.toFixed(1) + " m"); }
    { const v = lot(), c = WORLD.near(v.x, v.y, 5)[0], l = ["wbarrel", "wjohn", "lamp"].map((k, i) => { const [x, y] = spot(v, [5, 4, 4.6][i] * K, [1.5, -2.8, 2.6][i] * K), p = { k, x, y, z: v.z, a: 0, col: 0xffffff, hit: 0, wk: 1 }; c.props.push(p); BUMP.addProp(p); return p; }); keys.hb = 1; step(3.4); up(); say(n + ": barrel, porta potty and pole all go over", l.every(p => p.hit), l.map(p => p.hit)); }
    { const v = lot(), b = MAP.buildings.find(b => !b.gas && !b.thin && b.h > 4 && b.p.length === 8 && !buildingAt(b.bb[0] - 9, (b.bb[1] + b.bb[3]) / 2) && !inWater(b.bb[0] - 9, (b.bb[1] + b.bb[3]) / 2)); v.x = b.bb[0] - 9; v.y = (b.bb[1] + b.bb[3]) / 2; v.a = Math.PI / 2; v.z = groundAt(v.x, v.y, 0).z; DIGGER.arm(v).last = null; let bad = 0; keys.up = 1; for (let i = 0; i < 400; i++) { if (i === 200) keys.hb = 1; __k.step(1); if (BUMP.corners(DIGGER.boxes(v)[0]).some(([x, y]) => BUMP.house(x, y))) bad++; } up(); const x = v.x; keys.down = 1; step(3); up(); say(n + ": the bucket stays out of the wall, and you can back away from it", !bad && x - v.x > 1.5, `${bad} frames in, backed up ${(x - v.x).toFixed(1)} m`); }
    { const v = lot(); GAME.leave(true); player.x += 30; v.hp = 1; v.burn = 0.1; step(1); const l = DIGGER.show(v.x, v.y, 50); say(n + ": it burns, and the arm goes black with it", v.dead && l.length === 3 && l.every(p => p.col < 0x303030), l.length); }
  }
  clear(); S.stars = 0;
  // from behind, the road has to come back into view within 15 meters of the front bumper. that's about a car length and a half more than you'd stop in
  R3.frame = draw; for (const t of Object.keys(VEH)) for (const wide of [0, 1]) { if (VEH[t].bike || VEH[t].tow) continue; clear(); const s = snapToRoad(-1900, 1250), v = makeVehicle(t, s.x, s.y, s.a, { z: s.z || 0, lock: 0 }); cars.push(v); player.x = s.x; player.y = s.y; GAME.enterNow(v); MAIN.setCam(2); const cam = R3.camera; cam.aspect = wide ? 2.2 : 0.49; step(0.5); const c = cam.position, d = Math.hypot(c.x - v.x, c.z - v.y) + v.len / 2, h = c.y - v.z, hid = v.ht * d / (h - v.ht); if (!(hid < 15 && h > v.ht)) say(`${VEH[t].name}, ${wide ? "sideways" : "upright"}: you can see the road`, false, hid.toFixed(0) + " m hidden"); }
  say("you can see past the front of everything you drive", !out.some(l => /you can see the road/.test(l[0]))); return out;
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
