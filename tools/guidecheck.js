// does the turn sign go away when there's nowhere to go, and say where it's taking you when there is? about a minute.
// node tools/guidecheck.js [folder for pictures]
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web"), PICS = process.argv[2];
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(draw) {      // same dice every time, frames stepped by hand, nothing drawn unless you want pictures
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; if (!draw) for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {};
}
// put the car on a road with a turn coming up, on the way to somewhere
function aim(kind) {
  const seen = () => !$("turn").hidden && getComputedStyle($("turn")).display !== "none"; window.__seen = seen;
  if (S0()) { MAIN.play(); MAIN.setCrime(true); } __k.step(3); for (const c of cars) if (c !== car) c.vx = c.vy = 0;
  const to = GAME.places.filter(p => p.n && Math.hypot(p.x - car.x, p.y - car.y) > 250);
  for (const p of kind === "job" ? MISSIONS.list : to.slice(0, 12)) {
    if (kind === "job") { if (MISSIONS.cur) MISSIONS.fail("no"); GAME.setStars(0); MISSIONS.start(p); for (let i = 0; i < 5 && MISSIONS.cur; i++) { const v = MISSIONS.cur.vital; if (v && car !== v) GAME.enterNow(v); __k.step(3); if (!MISSIONS.cur) break; if (GUIDE.path && GUIDE.path.turns.length) break; MISSIONS.next(); } if (!MISSIONS.cur) continue; } else HUD.setPick({ x: p.x, y: p.y, n: kind === "street" ? "" : p.n }); __k.step(2); const P = GUIDE.path; if (!P) continue;
    if (kind === "job") __k.step(420);      // the name of the job's across the screen first, and the sign stays out of its way
    for (const t of P.turns) { const i = Math.floor((t.s - 40) / 2); if (i < 2) continue; const a = Math.atan2(P.x[i + 2] - P.x[i], P.y[i] - P.y[i + 2]); Object.assign(car, { x: P.x[i], y: P.y[i], z: P.z[i], a, vx: 0, vy: 0, av: 0 }); __k.step(14); if (seen()) return $("turn").textContent; }
  }
  return "";
  function S0() { return GAME.S.state === "title"; }
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = [], l = [], say = (what, ok, more = "") => l.push([what, !!ok, more]);
  const c = await browser.newContext({ viewport: { width: 411, height: 756 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.setDefaultTimeout(240000); p.on("pageerror", e => broke.push(e.message));
  await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup, !!PICS); await p.addInitScript(() => localStorage.setItem("gtb-save", JSON.stringify({ picked: 1 })));
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 });
  const pic = async n => { if (PICS) await p.screenshot({ path: path.join(PICS, n + ".png") }); };
  for (const [kind, what] of [["spot", "a place you picked"], ["street", "a spot on a street"], ["job", "a job"]]) {
    const t = await p.evaluate(aim, kind), to = await p.evaluate(() => HUD.going); say(`${what}: the sign's up and says where`, t && to && t.endsWith("to " + to), t); await pic(kind);
    const up = await p.evaluate(kind => { if (kind === "job") MISSIONS.fail("no"); else HUD.setPick(null); __k.step(5); return __seen() || !!GUIDE.path; }, kind); say(`${what}: call it off and the sign goes with it`, t && !up); await pic(kind + "-after");
  }
  // from behind the car on a phone held upright, there's a column of buttons on the right, and the sign used to get shoved down on top of the car
  // the car just got dropped there, so the camera gets a moment to swing in behind it before anything counts
  await p.evaluate(() => MAIN.setCam(2)); const on = [0, 0]; for (const kind of ["spot", "job"]) { if (!await p.evaluate(aim, kind)) continue; const n = await p.evaluate(() => { let n = 0, up = 0; __k.step(40); for (let i = 0; i < 90; i++) { car.vx = Math.sin(car.a) * 9; car.vy = -Math.cos(car.a) * 9; __k.step(1); if (!__seen()) continue; up++; const t = $("turn").getBoundingClientRect(); if ([GUIDE.me(), ...[...document.querySelectorAll("#tc button, #radar, #speedo")].map(e => e.getBoundingClientRect())].some(b => b && b.right - b.left > 0 && Math.min(t.right, b.right) - Math.max(t.left, b.left) > 6 && Math.min(t.bottom, b.bottom) - Math.max(t.top, b.top) > 6)) n++; } return [up, n]; }); on[0] += n[0]; on[1] += n[1]; await pic("behind-" + kind); }
  // one long street name used to be too wide to fit, and then nothing fit after it either
  await p.evaluate(aim, "spot"); const fit = await p.evaluate(() => ["martin luther king jr. parkway", "colder avenue"].map(to => { for (const t of GUIDE.path.turns) t.to = to; __k.step(12); return __seen(); })); say("behind the car, a long street name fits, and so does the next one", fit[0] && fit[1], fit); await pic("behind-long");
  // the exit box on loop 409 has to agree with the directions. half of these go down the ramp, half go further around the loop. road work can send you some other way, so go by the route and not by where it ends
  const box = await p.evaluate(() => {
    if (MISSIONS.cur) MISSIONS.fail("no");
    const loop = MAP.roads.filter(r => r.x === "loop" && r.c === 0), next = new Map(loop.map(r => [r.p[0] + "," + r.p[1], r])), bad = [], n = [0, 0];
    for (const r of loop) {
      const [x, y, X, Y] = r.p, a = Math.atan2(X - x, y - Y); MAIN.warp(x, y); Object.assign(car, { x, y, z: r.z[0], a, vx: Math.sin(a) * 20, vy: -Math.cos(a) * 20, av: 0 }); HUD.setPick(null); __k.step(12); const q = HUD.exit; if (!q || q.d > 700) continue;
      let u = r, l = 0, far = null; for (let k = 0; k < 40 && u && !far; k++) { for (let i = 0; i + 3 < u.p.length && !far; i += 2) if ((l += Math.hypot(u.p[i + 2] - u.p[i], u.p[i + 3] - u.p[i + 1])) > q.left + 400) far = [u.p[i + 2], u.p[i + 3]]; u = next.get(u.p.slice(-2).join()); }
      for (const to of [far, q.e.r.p.slice(-2)]) {
        if (!to) continue; HUD.setPick({ x: to[0], y: to[1] }); __k.step(20); const E = HUD.exit, w = HUD.route; if (!E || !w) continue; const R = E.e.r.p;
        const off = w.some((p, i) => i && R.some((x, k) => k > 1 && k % 2 === 0 && w[i - 1][0] === R[k - 2] && w[i - 1][1] === R[k - 1] && p[0] === x && p[1] === R[k + 1])); n[off ? 1 : 0]++; if (($("exitto").textContent === "take this one") !== off) bad.push(E.id);
      }
    }
    HUD.setPick(null); return [n, bad.join(" ")];
  });
  say("loop 409: the exit box only says take it if the directions do", box[0][0] > 2 && box[0][1] > 2 && !box[1], `${box[0][1]} to take, ${box[0][0]} to pass${box[1] ? ", wrong at " + box[1] : ""}`);
  say("behind the car, the sign isn't on top of you or a button", on[0] > 60 && on[1] < 5, `${on[1]} of ${on[0]} frames`);
  await browser.close(); srv.close(); for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); for (const e of broke) console.log("error in the game: " + e); process.exit(l.every(r => r[1]) && !broke.length ? 0 : 1);
})();
