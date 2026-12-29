// boomont unhinged high af. opens the real game, looks at the walls and the roads, finds the buses, then runs over the wolf and the tall sign.
// node tools/unhingedcheck.js       under a minute
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, cash: 500 }));
}
async function run(crime) {
  const out = [], S = GAME.S, U = UNHINGED, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)), LM = new Set(U.LAID.map(l => l[0]));
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); for (const h of hooks.frame) h(dt, 1, () => false); }; ALIENS.on = false; ALIENS.ship = null; ALIENS.wait = 1e9; MAIN.play(); step(1); env.frozen = 1; env.forced = "clear"; env.rain = 0; hooks.step.push(() => { env.hour = 14; S.stars = 0; S.heat = 0; });
  const stand = (u, v) => { if (car !== player) GAME.leave(true); Object.assign(player, { ...U.at(u, v), z: 0, vx: 0, vy: 0, hp: 100 }); step(2); }, all = MAP.buildings.filter(b => LM.has(b.lm));
  say("it's on the map", WORLD.landmarks.some(l => l.n === U.NAME)); say("went broke is too, and westbroke isn't", WORLD.landmarks.some(l => l.n === "went broke high af school") && !WORLD.landmarks.some(l => /westbroke/.test(l.n))); say("every building made it", all.length === U.LAID.length, all.length);
  { const inside = all.filter(b => { const p = b.p, n = p.length; let a = 0; for (let i = 0; i < n; i += 2) a += p[i] * p[(i + 3) % n] - p[(i + 2) % n] * p[i + 1]; return a < 0; }); say("the walls face out", !inside.length, inside.map(b => b.lm)); }
  { const who = new Set(); for (const r of MAP.roads) for (let i = 0; i + 3 < r.p.length; i += 2) { const l = Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1]); for (let d = 0; d <= l; d += 4) { const b = buildingAt(r.p[i] + (r.p[i + 2] - r.p[i]) * d / (l || 1), r.p[i + 1] + (r.p[i + 3] - r.p[i + 1]) * d / (l || 1)); if (b && LM.has(b.lm)) who.add(b.lm); } } say("no road goes through any of it", !who.size, [...who]); }
  say("the wolf and the tall sign aren't in the road", [U.WOLF, U.TALL].every(p => { const { x, y } = U.at(...p); return !buildingAt(x, y) && !MAP.roads.some(r => { for (let i = 0; i + 3 < r.p.length; i += 2) if (segDist2(x, y, r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3]) < (r.w / 2 + 0.5) ** 2) return true; return false; }); }));
  // they only show up where you are not looking, so how many are in after three seconds is luck
  stand(-318, 130); step(3); say("the buses are parked", cars.filter(c => c.type === "bus" && c.parked).length >= 2, cars.filter(c => c.type === "bus" && c.parked).length);
  const ram = (n, p) => { const near = () => { const q = U.at(...p); let o = null; for (const c of WORLD.near(q.x, q.y, 30)) for (const l of c.things || []) if (l.k === n && Math.hypot(l.x - q.x, l.y - q.y) < 2) o = l; return o; }; stand(p[0] - 30, p[1] - 4); const o = near(); if (!o) return say(n + " is there", 0); const v = makeVehicle("truck", player.x, player.y, 0, { hp: 100 }), a = U.at(p[0] - 14, p[1]); cars.push(v); GAME.enterNow(v); Object.assign(v, { ...a, a: Math.atan2(U.D[0], -U.D[1]), vx: 0, vy: 0, z: 0 }); let down = 0; for (let i = 0; i < 90 && !down; i++) { v.vx = U.D[0] * 24; v.vy = U.D[1] * 24; __k.step(1); down = o.hit || o.gone; } return down; };
  say("the wolf comes down", ram("bigsign", U.WOLF)); say("so does the tall sign", ram("bigsign", U.TALL)); say("nobody's nowhere", [...cars, ...people].every(o => isFinite(o.x + o.y)));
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
