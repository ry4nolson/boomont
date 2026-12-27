// is the skater okay? opens the real game, looks at every route, rides along on each one, then parks cars in the way, scares her and knocks her down.
// node tools/skatecheck.js, or with a number after it for different dice
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(SEED) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = SEED; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", "{}");
}
// what: "map" looks at the routes, a number rides that one for a while, "town" is everything that can happen to her
function run(what) {
  const out = [], S = GAME.S, say = (w, ok, more = "") => out.push([w, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)), L = SKATES.LOOPS;
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; env.forced = "clear"; env.rain = 0; MAIN.play(); step(1); env.hour = 14; env.frozen = 1;
  const go = (l, s, off) => { const q = SKATES.spot(l, s, off); if (car !== player) GAME.leave(true); Object.assign(player, { x: q.x, y: q.y, z: 0, vx: 0, vy: 0 }); camX = player.x; camY = player.y; }, her = () => { const h = SKATES.her; return h && people.includes(h) && !h.down ? h : null; };
  // a driveway or a footpath is fine, those run over the sidewalk
  const street = (x, y) => query(x - 14, y - 14, x + 14, y + 14, "segs").some(q => { if (q.r.c > 6) return false; const dx = q.bx - q.ax, dy = q.by - q.ay, t = clamp(((x - q.ax) * dx + (y - q.ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - q.ax - dx * t, y - q.ay - dy * t) < q.r.w / 2; });
  const walk = (x, y) => query(x - 14, y - 14, x + 14, y + 14, "segs").some(q => { const dx = q.bx - q.ax, dy = q.by - q.ay, t = clamp(((x - q.ax) * dx + (y - q.ay) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(x - q.ax - dx * t, y - q.ay - dy * t) - q.r.w / 2; return d >= 0 && d < walkW(q.r) + 0.25; });
  if (what === "map") for (const l of L) {
    let road = 0, wall = 0, wet = 0, walked = 0, home = 1e9; for (let i = 0; i < l.N; i++) { const x = l.X[i], y = l.Y[i]; road += street(x, y); wall += !!buildingAt(x, y); wet += !!inWater(x, y); walked += walk(x, y); for (const h of HOMES.LABELS) home = Math.min(home, Math.hypot(x - h[1], y - h[2])); home = Math.min(home, Math.hypot(x - YARD.AT.x, y - YARD.AT.y)); }
    say(`${l.n}: never in a street, a wall or the water`, !road && !wall && !wet, [road, wall, wet].join(" ")); say(`${l.n}: it's sidewalk`, walked / l.N > 0.85, Math.round(walked / l.N * 100) + "%"); say(`${l.n}: not by anybody's house`, home > 80, Math.round(home) + " m");
  }
  if (typeof what === "number") {
    env.trafficMul = 1; const l = L[what]; go(l, 0, 10); step(1.5); const h = her(); say(`${l.n}: she's out`, h); if (!h) return out; const g = h.roll, did = {}; let road = 0, wall = 0, jump = 0, dist = 0, px = h.x, py = h.y, there = 1, still = 0, worst = 0;
    for (let i = 0; i < 60 * 75 && there; i++) { if (i % 60 === 0) { const q = SKATES.spot(l, g.s - g.dir * 9, 2.5); player.x = q.x; player.y = q.y; } __k.step(1); there = her() === h; if (!there) break; did[g.now.n] = 1; const d = Math.hypot(h.x - px, h.y - py); dist += d; jump += d > 0.25; still = d < 0.005 ? still + 1 : 0; worst = Math.max(worst, still); px = h.x; py = h.y; road += street(px, py); wall += !!buildingAt(px, py); }
    say(`${l.n}: she's still at it a minute later`, there); say(`${l.n}: she stayed out of the street and the walls`, road < 30 && !wall && jump < 4, [road, wall, jump].join(" ")); say(`${l.n}: she got somewhere`, dist > 180 && worst < 60 * 8, Math.round(dist) + " m"); say(`${l.n}: and did some tricks`, did.stroke && did.glide && ["spin", "back", "wings", "low"].filter(k => did[k]).length > 1, Object.keys(did).join(" "));
  }
  if (what === "town") {
    const l = L[0], toast = () => document.getElementById("toast").textContent; go(l, 60, 8); step(1); let h = her(); say("she's out", h && h.who === SKATES.WHO.who); if (!h) return out; say("one of her", people.filter(p => p.roll).length === 1);
    { const g = h.roll, along = (d, off = 0) => { const q = SKATES.spot(l, g.s + g.dir * d, off); return { ...q, a: Math.atan2(q.tx, -q.ty) }; }; Object.assign(g, { s: 62, off: 0, to: 0, dir: 1, v: 4 }); SKATES.go(g, "stroke"); step(0.3);
      const q = along(14), v = makeVehicle("sedan", q.x, q.y, q.a, { hp: 500 }); cars.push(v); let least = 9, hit = 0; const s0 = g.s; for (let i = 0; i < 60 * 9; i++) { __k.step(1); const b = BUMP.carBox(v); least = Math.min(least, Math.hypot(h.x - v.x, h.y - v.y)); hit += !!BUMP.round(h.x, h.y, 0.2, b); } say("she goes around a car parked on the sidewalk", !hit && g.s - s0 > 18 && Math.hypot(v.x - q.x, v.y - q.y) < 0.3, `${(g.s - s0).toFixed(0)} m, ${hit} touching`); cars.splice(cars.indexOf(v), 1);
      const w = along(12), p = makePerson(w.x, w.y, { job: "stand", a: 0 }), s1 = g.s; people.push(p); let close = 9; for (let i = 0; i < 60 * 7; i++) { __k.step(1); p.x = w.x; p.y = w.y; close = Math.min(close, Math.hypot(h.x - w.x, h.y - w.y)); } say("and around somebody standing there", close > 0.45 && Math.abs(g.s - s1) > 14, `${close.toFixed(2)} m from them`); people.splice(people.indexOf(p), 1); }
    { const g = h.roll; step(4); const q = SKATES.spot(l, g.s + g.dir * 34, 0), v = makeVehicle("sedan", q.x, q.y, Math.atan2(-q.tx * g.dir, q.ty * g.dir), { hp: 500 }); cars.push(v); player.x = q.x + 2; player.y = q.y; GAME.enterNow(v); const vx = Math.sin(v.a) * 9, vy = -Math.cos(v.a) * 9; let hit = 0; for (let i = 0; i < 60 * 4; i++) { v.vx = vx; v.vy = vy; __k.step(1); hit += h.down || h.hp < 1 && !h.hp; } say("you drive down the sidewalk at her, she moves", car === v && !hit && her() === h); GAME.leave(true); cars.splice(cars.indexOf(v), 1); go(l, g.s - g.dir * 9, 4); S.stars = 0; step(8); }
    { const g = h.roll; NPC.scare(h.x + h.roll.dir * 3, h.y, 20); let fast = 0; for (let i = 0; i < 180; i++) { __k.step(1); fast = Math.max(fast, Math.abs(g.v)); } say("a gunshot and she's gone", g.now.n === "bolt" && fast > 5.5, fast.toFixed(1) + " m/s"); step(8); say("then she calms down", g.now.n !== "bolt" && her() === h); }
    { step(1); const q = SKATES.spot(l, h.roll.s, 0); player.x = q.x + q.nx * 4; player.y = q.y + q.ny * 4; let t = ""; for (let i = 0; i < 60 * 40 && !SKATES.SAY.some(s => t.includes(s)); i += 10) { const e = SKATES.spot(l, h.roll.s, 3.5); player.x = e.x; player.y = e.y; __k.step(10); t = toast(); } say("she's got something to say", SKATES.SAY.some(s => t.includes(s)), t); }
    GAME.hurt(h, 99, 1, 0, player); step(0.5); say("she can go down like anybody", h.down && !her()); S.stars = 0; go(L[1], 0, 10); step(1); go(l, 60, 8); step(1.5); say("and she's back next time you come by", her() && her() !== h);
    env.hour = 3; go(L[1], 0, 10); step(1); say("she goes home at night", !her()); env.hour = 14; go(l, 60, 8); step(1); say("back in the morning", her()); env.forced = "storm"; env.rain = 1; go(L[1], 0, 10); step(0.3); env.rain = 1; step(0.2); say("no skating in the rain", !her() || env.rain < 0.2, env.rain);
  }
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set();
  const one = async what => {
    const c = await browser.newContext(), p = await c.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message));
    await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup, +process.argv[2] || 1); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 });
    const o = await p.evaluate(run, what); await c.close(); return o;
  };
  const jobs = ["map", "town", 0, 1, 2, 3, 4, 5, 6], all = jobs.map(() => []); let k = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (k < jobs.length) { const i = k++; all[i] = await one(jobs[i]); } })); await browser.close(); srv.close();      // four at a time
  for (const l of all) for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`);
  for (const e of broke) console.log("error in the game: " + e); process.exit(all.flat().every(r => r[1]) && !broke.size ? 0 : 1);
})();
