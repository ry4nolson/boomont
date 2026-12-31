// is L at the skate plaza, and does the plaza work? opens the real game, walks up, listens, runs off at L with a car, then takes the stairs, jumps a car off the lip and knocks everything over.
// node tools/gothcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, cash: 500 }));
}
function run(crime) {
  const out = [], S = GAME.S, G = GOTH.SPOT, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), toast = () => { const e = document.getElementById("toast"); return e.classList.contains("on") ? e.textContent : ""; }, step = s => __k.step(Math.round(s * 60));
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; env.forced = "clear"; env.rain = 0; MAIN.play(); step(1); env.hour = 14; env.frozen = 1;
  const go = (d = 5) => { if (car !== player) GAME.leave(true); Object.assign(player, { x: G.x + Math.sin(G.a) * d, y: G.y - Math.cos(G.a) * d, z: 0, vx: 0, vy: 0 }); camX = player.x; camY = player.y; }, mine = () => people.filter(p => p.who === "goth" && !p.down);
  const listen = t => { const l = []; for (let k = 0; k < t * 6; k++) { __k.step(10); const w = toast(); if (w !== l[l.length - 1]) l.push(w); } return l; }, heard = (l, b) => b.every(q => l.some(w => w.includes(q)));
  go(30); step(4); say("the skate plaza's right there", Math.hypot(PLAZA.C.x - G.x, PLAZA.C.y - G.y) < 25 && PLAZA.high(G.x, G.y) < 0.02); go(); step(0.5); say("L's out front, just the one", mine().length === 1, mine().length);
  const r = nearestRoad(G.x, G.y, 40, false, 6); say("not in a wall, not in the road", !buildingAt(G.x, G.y) && ![0, 1, 2, 3].some(i => buildingAt(G.x + Math.cos(i * 1.57) * 0.5, G.y + Math.sin(i * 1.57) * 0.5)) && (!r || r.d > r.s.r.w / 2 + 0.3), r && r.d.toFixed(1)); say("facing out, with the plaza behind", (G.x - PLAZA.C.x) * Math.sin(G.a) - (G.y - PLAZA.C.y) * Math.cos(G.a) > 15);
  const l = listen(12); say("walk up and L says the hot one first", heard(l, GOTH.BITS[0]) && l.some(w => w.startsWith(GOTH.NAME)), l.join(" / ")); const l2 = listen(60); say("stick around and there's more", GOTH.BITS.slice(1).filter(b => heard(l2, b)).length > 1, l2.join(" / "));
  say("everything fits on a phone", [...GOTH.BITS, ...GOTH.DARK, ...GOTH.WET].flat().every(q => q.length < 56)); go(40); step(20); say("you can't hear L from the street", !listen(5).some(w => w.startsWith(GOTH.NAME)));
  { go(9); step(0.5); const her = GOTH.her, c = Math.cos(G.a), s = Math.sin(G.a), v = makeVehicle("sedan", her.x + s * 13, her.y - c * 13, G.a + Math.PI, { hp: 500 }); cars.push(v); player.x = v.x; player.y = v.y + 2; GAME.enterNow(v); let ran = 0; for (let i = 0; i < 90; i++) { if (i < 45) { v.vx = -s * 9; v.vy = c * 9; } __k.step(1); ran |= her.spook > 0; } say("L gets out of the way of a car", car === v && ran && !her.down); GAME.leave(true); cars.splice(cars.indexOf(v), 1); go(8); step(14); say("then walks back", GOTH.her === her && !her.off && Math.hypot(her.x - G.x, her.y - G.y) < 0.5); }
  S.stars = 2; go(40); step(20); S.stars = 2; go(); say("L's quiet if the cops are after you", !listen(4).some(w => w.startsWith(GOTH.NAME))); S.stars = 0;
  { const her = GOTH.her; GAME.hurt(her, 99, 1, 0, player); step(1); S.stars = 0; say("L can go down like anybody", her.down && !mine().length); player.x += 600; camX = player.x; step(2); S.stars = 0; go(); step(1); say("and L's back later", mine().length === 1); }
  player.x += 600; camX = player.x; step(1); env.hour = 3; go(); step(1); say("L goes home at ten", !GOTH.her);
  // ---- the plaza
  env.hour = 14; const Z = PLAZA, C = Z.C, back = Z.OUT + Math.PI, on = (r, t) => [C.x + Math.sin(t) * r, C.y - Math.cos(t) * r], put = (r, t) => { if (car !== player) GAME.leave(true); const [x, y] = on(r, t); Object.assign(player, { x, y, z: groundAt(x, y, 0).z, vx: 0, vy: 0 }); camX = x; camY = y; step(1.5); };
  say("the signs have something on them", Z.signed);
  { let worst = 0, edge = 0; for (let i = 0; i < 180; i++) for (let r = 0.2; r < 27; r += 0.1) { const t = i / 180 * TAU, a = Z.high(...on(r, t)), b = Z.high(...on(r + 0.1, t)); worst = Math.max(worst, Math.abs(b - a)); if (r > 24.9) edge = Math.max(edge, a); } say("flat in the middle, five feet at the lip, flat again outside, and no walls", Z.high(C.x, C.y) === 0 && Math.abs(Z.high(...on(16, back)) - Z.HIGH) < 0.01 && edge < 0.001 && worst < 0.08, worst.toFixed(3)); }
  { put(9.5, back); let bad = 0, top = 0; for (let r = 9.5; r < 16.5; r += 0.05) { const [x, y] = on(r, back); player.x = x; player.y = y; __k.step(2); const feet = player.z + footing(player.x, player.y, player.z, 0.075); top = Math.max(top, player.z); if (r > 10.6 && r < 15) bad = Math.max(bad, Math.abs(feet - 0.062 - Z.foot(player.x, player.y))); } say("feet go on the stairs, not in them", bad < 0.03 && top > 1.4, bad.toFixed(3)); }
  const ride = (r, t, a, v) => { put(r, t); const c = makeVehicle("sedan", player.x, player.y, a, { hp: 500, z: player.z }); cars.push(c); player.y += 2; GAME.enterNow(c); c.vx = Math.sin(a) * v; c.vy = -Math.cos(a) * v; return c; }, off = c => { GAME.leave(true); const i = cars.indexOf(c); if (i >= 0) cars.splice(i, 1); };
  for (const v of [13, 19]) { const a = Z.OUT + 2.35, c = ride(2, a, a, v); let hi = 0, air = 0; for (let i = 0; i < 240; i++) { __k.step(1); hi = Math.max(hi, c.z); air += c.air > 0 ? 1 / 60 : 0; } say(`a car goes off the lip at ${v} m/s and comes back down`, air > 0.35 && hi > 1.8 && hi < 7 && c.z < 0.1 && !c.air && !c.dead && c.hp > 400, `${hi.toFixed(1)} m up, ${air.toFixed(1)} s, hp ${Math.round(c.hp)}`); off(c); }
  { const a = Z.OUT - 1.75, c = ride(34, a, a + Math.PI, 14); let hi = 0, low = 9; for (let i = 0; i < 200; i++) { __k.step(1); hi = Math.max(hi, c.z); low = Math.min(low, c.z - groundAt(c.x, c.y, c.z).z); } say("you can come in over the grass too", hi > 1.4 && low > -0.05, `${hi.toFixed(1)} m up`); off(c); }
  { const all = () => WORLD.near(C.x, C.y, 60).flatMap(c => c.things || []).filter(t => /^(plaza|hubba|handrail|ledge|flatbar|skateboard)/.test(t.k)); put(5, 0); const n = all().length; let down = 0; for (const t of all()) { const e = BUMP.near(t.x, t.y, 1).find(e => e.o === t); if (e) GAME.smash(e, 9, 3); } step(1); down = all().filter(t => t.hit).length; say("everything in it falls over", n === 12 && down === n, `${down} of ${n}`); }
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set();
  const one = async crime => {
    const c = await browser.newContext(), p = await c.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message));
    await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup, crime); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden && typeof GOTH !== "undefined", null, { polling: 200 });
    return p.evaluate(run, crime);
  };
  const all = await Promise.all([false, true].map(one)); await browser.close(); srv.close();
  all.forEach((l, k) => { console.log(k ? "\ncops on" : "cops off"); for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); });
  for (const e of broke) console.log("error in the game: " + e); process.exit(all.flat().every(r => r[1]) && !broke.size ? 0 : 1);
})();
