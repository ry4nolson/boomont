// do the ambulance and the fire truck show up, does traffic get out of the way, and do they do their job? opens the real game, nothing drawn. about two and a half minutes.
// node tools/rescuecheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {};
}
function run(part) {
  const out = [], say = (what, ok, more = "") => out.push([what, !!ok, more]), step = s => __k.step(Math.round(s * 60)); R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; HUD.update = () => {}; if (PICK.on) PICK.close(); MAIN.play(); step(1);
  const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), clean = () => { for (const l of [cars, people]) for (let i = l.length - 1; i >= 0; i--) if (l[i] !== car && l[i] !== player) l.splice(i, 1); RESCUE.rigs.length = 0; }, SPOTS = [[60, 190], [-650, 60], [-2190, 1000], [1000, 1000], [-1477, 2250]];
  // your car starts out in a lane, and an ambulance stuck behind it says nothing about the ambulance. so pull it off the street
  const park = () => { for (let d = 6; d < 40; d += 2) for (let a = 0; a < 6.28; a += 0.4) { const x = car.x + Math.cos(a) * d, y = car.y + Math.sin(a) * d; if (!nearestRoad(x, y, 60, false, 6) || groundAt(x, y, 0).road || buildingAt(x, y) || inWater(x, y) || [0, 1.6, 3.1, 4.7].some(q => { const X = x + Math.cos(q) * 3.5, Y = y + Math.sin(q) * 3.5; return groundAt(X, Y, 0).road || buildingAt(X, Y); })) continue; Object.assign(car, { x, y, vx: 0, vy: 0 }); return; } };
  if (part === 0) {
  // running around. how often one goes by, how fast, how close, and does anybody get hit
  { let runs = 0, near = 0, late = 0, dist = 0, secs = 0, dents = 0, stuck = 0; for (const [x, y] of [...SPOTS, ...SPOTS]) {      // twice around. once is four or five of them, and that's a coin flip
       clean(); MAIN.warp(x, y); step(2); RESCUE.wait = 0; const seen = new Map(); let q = 0; for (let k = 0; k < 90; k++) { step(0.5); player.hp = 100; for (const g of RESCUE.rigs) { const v = g.v; if (!seen.has(v)) seen.set(v, { best: 1e9, hp: v.hp, k }); const s = seen.get(v); s.best = Math.min(s.best, D(v, car)); s.end = v.hp; if (v.mode === "lane" && v.call) { secs += 0.5; dist += Math.hypot(v.vx, v.vy) * 0.5; if (v.v < 0.5) stuck += 0.5; } } } for (const s of seen.values()) { runs++; if (s.best < 45) near++; else if (s.k > 20) late++;      // it comes from 220 m off and that takes 25 to 35 s, so one that left later than this ran out of clock
       if (s.hp - s.end > 2) dents++; } }
    say("they keep coming by", runs >= 8, `${runs} runs in ${SPOTS.length * 90} s`); say("right by you", near / (runs - late) > 0.4, `${near} of ${runs - late} within 45 m`); say("moving", dist / secs > 5.5, `${(dist / secs * 2.237).toFixed(0)} mph, stopped ${(stuck / secs * 100).toFixed(0)}% of the time`); say("without hitting everybody", dents <= Math.max(1, runs * 0.2), `${dents} of ${runs} got dented`); }
  } if (part === 1) {
  // somebody's down
  { let ok = 0, up = 0, n = 0, t = [], gone = 0; for (const [x, y] of SPOTS) { clean(); MAIN.warp(x, y); park(); step(3); const p = people.filter(p => p.walk && !p.crew && !p.mission && D(p, car) < 80 && nearestRoad(p.x, p.y, 24, false, 6)).sort((a, b) => D(a, car) - D(b, car))[0]; if (!p) continue; n++; Object.assign(p, { down: 1, downT: 0, vx: 0, vy: 0 }); let s = 0, came = 0; for (; s < 100 && p.down; s++) { step(1); if (RESCUE.rigs.some(g => g.who === p && g.state === "work")) came = 1; } ok += came; if (!p.down) { up++; t.push(s); step(14); if (!RESCUE.rigs.some(g => g.state === "work") && !people.some(q => q.rig)) gone++; } }
    say("the ambulance comes when somebody's down", ok >= n - 1 && n > 2, `${ok} of ${n}`); say("they get back up", up >= ok && up, `${up}, in ${t.join(", ")} s`); say("and the crew gets back in and leaves", gone >= up - 1, `${gone} of ${up}`); }
  } if (part === 2) {
  // something's on fire
  { let ok = 0, n = 0, t = []; for (const [x, y] of SPOTS.slice(0, 4)) { clean(); MAIN.warp(x, y); park(); step(2); const r = nearestRoad(x, y, 90, false, 6), q = { x: r.s.bx, y: r.s.by }, L = Math.hypot(r.s.bx - r.s.ax, r.s.by - r.s.ay) || 1, nx = -(r.s.by - r.s.ay) / L, ny = (r.s.bx - r.s.ax) / L, m = { x: (r.s.ax + r.s.bx) / 2 + nx * (r.s.r.w / 2 + 1), y: (r.s.ay + r.s.by) / 2 + ny * (r.s.r.w / 2 + 1) }; const c = makeVehicle("sedan", m.x, m.y, Math.atan2(r.s.bx - r.s.ax, -(r.s.by - r.s.ay)), { dead: 1, hp: 0, smolder: 26 }); cars.push(c); n++; let s = 0; for (; s < 100 && !c.hosed; s++) step(1); if (c.hosed && !(c.smolder > 0)) { ok++; t.push(s); } }
    say("engine 409 puts out burning cars", ok >= n - 1, `${ok} of ${n}, in ${t.join(", ")} s`); }
  } if (part === 3) {
  SAVE.crime = true;
  // parked at home
  for (const [t, x, y] of RESCUE.HOME) { MAIN.warp(x + 12, y + 14); step(2); NPC.warm(); step(1); say(`${t} parked at ${x}, ${y}`, cars.some(c => c.type === t && Math.hypot(c.x - x, c.y - y) < 1.5)); }
  // take one, run the siren, see who moves. the two worst kinds of drivers don't pull over for anybody, so they don't count
  { let over = [0, 0], n = [0, 0]; for (const on of [0, 1]) for (const [x, y] of SPOTS) { clean(); MAIN.warp(x, y); const r = nearestRoad(x, y, 90, false, 6), a = Math.atan2(r.s.bx - r.s.ax, -(r.s.by - r.s.ay)), c = makeVehicle("ambulance", (r.s.ax + r.s.bx) / 2, (r.s.ay + r.s.by) / 2, a, { keep: 1, lock: 0 }); cars.push(c); if (car !== player) GAME.leave(true); GAME.enterNow(c); step(1); c.siren = on; for (let k = 0; k < 16; k++) { RESCUE.wait = 99; NPC.warm(); step(0.5); Object.assign(c, { vx: 0, vy: 0 }); GAME.S.stars = 0; for (const o of cars) if (o.mode === "lane" && !o.call && o.nuts !== "max" && o.nuts !== "gta") { const dx = o.x - c.x, dy = o.y - c.y, al = dx * Math.sin(c.a) - dy * Math.cos(c.a); if (al > 0 && D(o, c) < 38 && Math.abs(o.z - c.z) < 3) { n[on]++; if (o.pulled) over[on]++;  } } } c.siren = 0; }
    say("siren off, nobody cares", !over[0], `${over[0]} of ${n[0]}`); say("siren on, they pull over", n[1] && over[1] / n[1] > 0.95, `${over[1]} of ${n[1]}`); if (car !== player) GAME.leave(true); }
  // take one off a crew that's working
  { clean(); const [x, y] = SPOTS[0]; MAIN.warp(x, y); step(2); const to = RESCUE.route(x, y); let g = null; for (let i = 0; i < 20 && !g; i++) { g = RESCUE.send("ambulance", to); step(0.2); } say("one can be sent", g); if (g) { car.x = g.v.x + 14; car.y = g.v.y + 14; step(0.1); const p = people.find(p => p.walk && !p.crew); Object.assign(p, { x: g.v.x + 8, y: g.v.y, down: 1, downT: 2 }); Object.assign(g, { state: "go", who: p, t: 0 }); g.v.v = g.v.vx = g.v.vy = 0; g.v.halt = { x: g.v.x, y: g.v.y, back: 20 }; let k = 0; while (g.state !== "work" && k++ < 20) step(0.5); say("the crew gets out", g.state === "work" && people.filter(q => q.rig).length === 2, g.state); player.x = g.v.x + 2; player.y = g.v.y; GAME.enterNow(g.v); step(0.5); say("you can take it while they're busy", car === g.v && !RESCUE.rigs.includes(g) && GAME.S.stars > 0, `${GAME.S.stars} stars, heat ${GAME.S.heat}, in it ${car === g.v}, crew let go ${!RESCUE.rigs.includes(g)}, immune ${GAME.S.immune}`); say("nobody's left frozen", !people.some(q => q.rig)); } }
  }
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(d); }); }); await new Promise(r => srv.listen(0, r));
  // four pages at once, a piece of it each
  const errs = [], one = async part => {
    const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: 800, height: 400 } }); p.setDefaultTimeout(240000); p.on("pageerror", e => errs.push(e.message)); await p.addInitScript(setup); await p.goto(`http://127.0.0.1:${srv.address().port}/`);
    await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 }); await p.waitForFunction(() => window.RESCUE, null, { polling: 200 }); const l = await p.evaluate(run, part); await b.close(); return l;
  };
  const only = process.argv[2], l = (await Promise.all(only ? [one(+only)] : [0, 1, 2, 3].map(one))).flat(); l.push(["no errors", !errs.length, errs[0] || ""]);
  for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); srv.close(); process.exit(l.every(q => q[1]) ? 0 : 1);
})();
