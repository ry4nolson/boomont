// plumber's crack supply on mlk. opens the real game, counts what's in the yard, looks for anything in the road, runs over a rack, the sign and the fence, then drives through both gates.
// node tools/pipecheck.js       under a minute
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, cash: 500 }));
}
async function run(crime) {
  const out = [], S = GAME.S, P = PIPEYARD, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); for (const h of hooks.frame) h(dt, 1, () => false); }; ALIENS.on = false; ALIENS.ship = null; ALIENS.wait = 1e9; MAIN.play(); step(1); env.frozen = 1; env.forced = "clear"; env.rain = 0; hooks.step.push(() => { env.hour = 14; S.stars = 0; S.heat = 0; });
  const stand = (u, v) => { if (car !== player) GAME.leave(true); Object.assign(player, { ...P.at(u, v), z: 0, vx: 0, vy: 0, hp: 100 }); step(2); }, mine = MAP.buildings.filter(b => b.lm === P.LM), all = WORLD.landmarks.filter(l => l.n === P.NAME);
  say("both of them are on the map", all.length === 2, all.map(l => Math.round(l.x) + "," + Math.round(l.y))); say("the building's there, once", mine.length === 1); if (!mine.length) return out;
  const hits = MAP.roads.filter(r => { for (let i = 0; i + 3 < r.p.length; i += 2) { const l = Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1]); for (let d = 0; d <= l; d += 2) if (buildingAt(r.p[i] + (r.p[i + 2] - r.p[i]) * d / (l || 1), r.p[i + 1] + (r.p[i + 3] - r.p[i + 1]) * d / (l || 1)) === mine[0]) return true; } return false; }); say("no road goes through it", !hits.length);
  const near = (x, y, w = 0) => MAP.roads.filter(r => { if (r.c > 7) return false; for (let i = 0; i + 3 < r.p.length; i += 2) if (segDist2(x, y, r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3]) < (r.w / 2 + w) ** 2) return true; return false; });
  { const lane = near(P.at(60, P.LANE).x, P.at(60, P.LANE).y)[0], ends = lane ? [lane.p.slice(0, 2), lane.p.slice(-2)] : []; say("the lane ties into both streets", ends.length && ends.every(([x, y]) => MAP.roads.some(r => { if (r === lane) return false; for (let i = 0; i < r.p.length; i += 2) if (r.p[i] === x && r.p[i + 1] === y) return true; return false; }))); }
  stand(12, 70); step(1); const things = () => { const o = new Set(); for (const c of WORLD.near(P.C.x, P.C.y, 160)) for (const t of c.things || []) if (P.yard(t.x0, t.y0, 6) || t.k === "yardfence") o.add(t); return [...o]; }, k = n => things().filter(t => t.k === n);
  say("racks, piles, fence and sign", k("piperack").length === 18 && k("pipepile").length === 3 && k("culvert").length === 4 && k("yardfence").length > 60, ["piperack", "pipepile", "culvert", "yardfence"].map(n => n + " " + k(n).length));
  const T = things(), box = t => ({ x: t.x, y: t.y, c: Math.cos(t.turn), s: Math.sin(t.turn), hw: t.hw, hl: t.hl }), road = T.filter(t => t.k !== "yardfence" && near(t.x, t.y, 1).length); say("none of it's in the road", !road.length, road.map(t => t.k));
  { const cars_ = P.PARK.map(([u, v, a]) => ({ ...P.at(u, v), a: Math.atan2(-0.6727, 0.7399) + a, wid: 2, len: 5 })), bad = cars_.filter(v => T.some(t => BUMP.over(BUMP.carBox(v), box(t)))); say("nobody's parked in the pipe", !bad.length, bad.length); }
  const ram = (kind, u, v, k = 1) => { const q = P.at(u, v); stand(u - 24 * k, v); const t = things().filter(t => t.k === kind).sort((a, b) => D({ x: a.x0, y: a.y0 }, q) - D({ x: b.x0, y: b.y0 }, q))[0]; if (!t) return 0; const c = makeVehicle("truck", player.x, player.y, 0, { hp: 100 }), a = { x: t.x0, y: t.y0 }, dx = (P.at(1, 0).x - P.at(0, 0).x) * k, dy = (P.at(1, 0).y - P.at(0, 0).y) * k; cars.push(c); GAME.enterNow(c); Object.assign(c, { x: a.x - dx * 10, y: a.y - dy * 10, a: Math.atan2(dx, -dy), vx: 0, vy: 0, z: 0 }); for (let i = 0; i < 90; i++) { c.vx = dx * 22; c.vy = dy * 22; __k.step(1); if (t.hit || t.gone) return 1; } return 0; };
  say("a rack comes down", ram("piperack", 45.5, 77.4)); say("so does the sign", ram("bigsign", ...P.SIGN, -1)); say("and the fence", ram("yardfence", 92, 30));
  // in one gate and out the other, by hand
  { const lane = near(P.at(60, P.LANE).x, P.at(60, P.LANE).y)[0], p = lane.p, c = car; let i = 2, stuck = 0, hp = 0; stand(31, 84); GAME.enterNow(c); Object.assign(c, { x: p[0], y: p[1], z: 0, hp: 100, vx: 0, vy: 0 }); hp = c.hp; for (let n = 0; n < 900 && i < p.length; n++) { const dx = p[i] - c.x, dy = p[i + 1] - c.y, l = Math.hypot(dx, dy); if (l < 1.5) { i += 2; continue; } c.a = Math.atan2(dx, -dy); c.vx = dx / l * 8; c.vy = dy / l * 8; const x = c.x, y = c.y; __k.step(1); if (Math.hypot(c.x - x, c.y - y) < 0.02) stuck++; } say("you can drive in one gate and out the other", i >= p.length && stuck < 30, "stopped for " + stuck + " frames"); }
  say("nobody's nowhere", [...cars, ...people].every(o => isFinite(o.x + o.y)));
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
