// do the delivery trucks stop, does whoever's driving get out, throw and leave, and what happens when you get in the middle of it? opens the real game, nothing drawn. about a minute and a half.
// node tools/dropcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {};
}
function run(part) {
  const out = [], say = (what, ok, more = "") => out.push([what, !!ok, more]), step = s => __k.step(Math.round(s * 60)), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y); R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; HUD.update = () => {}; if (PICK.on) PICK.close(); SAVE.crime = true; MAIN.play(); step(1);
  const said = [], chat = HUD.chat; HUD.chat = (t, s) => { said.push(t); return chat(t, s); }; const works = v => DROPS.FIRMS[v.type] && v.mode === "lane", put = (x, y) => Object.assign(player, { x, y, vx: 0, vy: 0 });
  // somewhere with houses, standing in the grass, well back from the curb or traffic waits on you, with your car out of the road
  const go = (x, y) => { if (car !== player) GAME.leave(true); MAIN.warp(x, y); step(1); if (car !== player) GAME.leave(true); for (let i = cars.length - 1; i >= 0; i--) if (cars[i].keep && !cars[i].parked) cars.splice(i, 1); for (let d = 5, ok = 0; d < 40 && !ok; d += 2) for (let a = 0; a < 6.28 && !ok; a += 0.4) { const X = player.x + Math.cos(a) * d, Y = player.y + Math.sin(a) * d; if ([[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].every(([p, q]) => !groundAt(X + p, Y + q, 0).road) && !buildingAt(X, Y)) { put(X, Y); ok = 1; } } GAME.S.stars = GAME.S.heat = 0; player.hp = 100; };
  const until = (f, s) => { for (let i = 0; i < s * 4; i++) { const r = f(); if (r) return r; step(0.25); player.hp = Math.max(player.hp, 50); } return null; }, busy = (...e) => until(() => cars.find(v => works(v) && e.includes(DROPS.errand(v)) && D(v, car) < 130), 90), SPOTS = [[-700, -100], [-700, -1100], [-1900, 900]];
  if (part < 2) {      // just watch them
    let stops = 0, left = 0, far = 0, long = 0, bare = 0, high = 0, most = 0; const by = {}, open = new Map(); go(...SPOTS[part]);
    for (let k = 0; k < 90 * 6; k++) {
      step(1 / 6); player.hp = 100; for (const v of cars) if (works(v)) { const e = DROPS.errand(v), o = open.get(v); if (e > 1 && !o) { open.set(v, { t: 0, threw: 0 }); stops++; by[v.type] = 1; const p = DROPS.out.get(v); if (!p || !p.mk || !p.mk.hat) bare++; } else if (o) { o.t += 1 / 6; if (e < 2) { open.delete(v); if (v.driver && !DROPS.out.has(v)) left++; long = Math.max(long, o.t); } } }
      for (const v of open.keys()) if (!cars.includes(v)) open.delete(v); most = Math.max(most, DROPS.boxes.length); for (const b of DROPS.boxes) { high = Math.max(high, b.z); if (b.still && (b.z > 12 || b.z < -3)) far++; }
    }
    say("they stop", stops >= 2, `${stops} in 90 s, ${Object.keys(by).join(" and ")}`); say("whoever gets out is in uniform", !bare); say("they get back in and leave", left >= stops - open.size && long < 16, `${left} of ${stops}, longest took ${long.toFixed(0)} s`); say("boxes fly and land somewhere real", most > 1 && high > 2.2 && !far, `${most} at once, up to ${high.toFixed(1)} m`); say("nobody's left standing there", people.filter(p => p.carry !== undefined && !p.walk && ![...DROPS.out.values()].includes(p)).length === 0);
  }
  if (part === 2) {      // you, in the way
    go(...SPOTS[1]); let hit = 0, low = 100; const was = DROPS.rust.bonk; DROPS.rust.bonk = (...a) => { const h = player.hp; was(...a); hit++; low = Math.min(low, player.hp - h); };
    for (let n = 0; n < 5 && !hit; n++) { const v = busy(2, 3); if (!v) break; const p = DROPS.out.get(v); for (let i = 0; i < 40 && DROPS.out.get(v) === p; i++) { const a = v.a + Math.PI / 2; put(v.x + Math.cos(a - Math.PI / 2) * 9, v.y + Math.sin(a - Math.PI / 2) * 9); step(0.25); } } say("they throw them at you too", hit, `${hit} got you, ${low.toFixed(0)} health`); say("it doesn't kill you", !GAME.S.dead && low > -5); DROPS.rust.bonk = was;
    { const v = busy(3, 4), p = v && DROPS.out.get(v); if (p) { DROPS.scare(p.x, p.y, 10); step(4.5); } say("a loud noise puts them back in the truck", p && !people.includes(p) && !DROPS.out.has(v) && v.driver, v ? `step ${DROPS.errand(v)}` : "none came"); }
  }
  if (part === 3) {
    go(...SPOTS[0]); { const v = busy(3, 4), p = v && DROPS.out.get(v); if (v) { put(v.x + 2, v.y); GAME.enterNow(v); step(1); } say("you can take the truck while they're throwing", v && car === v && !DROPS.out.has(v) && p.walk && !p.bend, `${said.at(-1)}`); if (car !== player) { step(1); GAME.leave(true); } }
    go(...SPOTS[1]); { const v = busy(3, 4), p = v && DROPS.out.get(v); if (p) { GAME.hurt(p, 200, 3, 0, player); step(1); } say("hit the driver and the truck just sits", p && p.down && !DROPS.out.has(v) && v.mode === "free" && !v.driver); }
    go(...SPOTS[0]); { const v = busy(3, 4), p = v && DROPS.out.get(v); if (v) { GAME.loosen(v); v.vx += 2; step(6); } say("bump it and they get back in and go", v && !people.includes(p) && v.driver && !DROPS.out.has(v), v ? `${v.mode}` : "none came"); }
    MAIN.warp(-2526, 1447); step(2); NPC.warm(); step(1); say("trucks backed in at the terminal", cars.filter(c => c.type === "yourex" && c.parked).length >= 3, `${cars.filter(c => c.type === "yourex" && c.parked).length}`);
  }
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(d); }); }); await new Promise(r => srv.listen(0, r));
  // four pages at once, a piece of it each
  const errs = [], one = async part => {
    const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: 800, height: 400 } }); p.setDefaultTimeout(240000); p.on("pageerror", e => errs.push(e.message)); await p.addInitScript(setup); await p.goto(`http://127.0.0.1:${srv.address().port}/`);
    await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 }); await p.waitForFunction(() => window.DROPS, null, { polling: 200 }); const l = await p.evaluate(run, part); await b.close(); return l;
  };
  const only = process.argv[2], l = (await Promise.all(only ? [one(+only)] : [0, 1, 2, 3].map(one))).flat(); l.push(["no errors", !errs.length, errs[0] || ""]);
  for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); srv.close(); process.exit(l.every(q => q[1]) ? 0 : 1);
})();
