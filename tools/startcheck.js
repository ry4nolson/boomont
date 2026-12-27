// can a thumb start a job by accident? the real game on a phone, upright and sideways, behind the car, with real touches on the screen.
// node tools/startcheck.js [360x662]. about a minute
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 30; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime: true, cash: 12541, picked: 1 }));
}
// things to do from out here, on window.T
function kit() {
  const real = R3.frame, cheap = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; R3.frame = cheap;      // the real one only runs when it matters where things are on the screen
  env.trafficMul = 0; NPC.density = 0; MAIN.play(); __k.step(30); MAIN.setCam(2); if (car === player) { const v = cars.find(c => c.type === "ratrod" && !c.away); Object.assign(player, { x: v.x + 2, y: v.y }); GAME.enterNow(v); } __k.step(30);
  const r = MAP.roads.filter(r => r.c > 0 && r.c <= 5).map(r => { let b = null; for (let i = 0; i + 3 < r.p.length; i += 2) { const l = Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1]); if (!b || l > b.l) b = { l, x: r.p[i], y: r.p[i + 1], X: r.p[i + 2], Y: r.p[i + 3] }; } return b; }).filter(b => b && b.l > 90 && !MISSIONS.list.some(d => Math.hypot(d.at.x - (b.x + b.X) / 2, d.at.y - (b.y + b.Y) / 2) < 60)).slice(0, 4), all = ["a", "b"].flatMap(k => r.map(q => k === "a" ? q : { ...q, x: q.X, y: q.Y, X: q.x, Y: q.y }));
  const sit = (x, y, a, sp, n) => { for (let i = 0; i < n; i++) { if (!S.dead) GAME.setStars(0); Object.assign(car, { x, y, vx: Math.sin(a) * sp, vy: -Math.cos(a) * sp, av: 0, hp: 999, a }); __k.step(1); } }, S = GAME.S, on = () => MISSIONS.cur ? MISSIONS.cur.d.id : "", box = () => { const e = document.getElementById("again"), b = e.getBoundingClientRect(); return e.hidden || !b.width ? null : [b.left, b.top, b.right, b.bottom]; };
  window.T = { n: all.length, on, box, sit, quit() { if (MISSIONS.cur) MISSIONS.fail("test"); GAME.setStars(0); for (let i = 0; i < 60 && (MISSIONS.again() || NUDGE.line); i++) sit(0, 340, 0, 0, 30); NUDGE.soon(1e9); HUD.hush(); __k.step(10); },
    // somebody calls while you're on road i at this speed
    call(i, sp) { const q = all[i], a = Math.atan2(q.X - q.x, q.y - q.Y); camYaw = a; HUD.hush(); this.at = [(q.x + q.X) / 2, (q.y + q.Y) / 2, a]; sit(...this.at, sp, 3); R3.frame = real; sit(...this.at, sp, 2); R3.frame = cheap; if (!NUDGE.line) { NUDGE.soon(0.01); } sit(...this.at, sp, 20); R3.frame = real; for (let k = 0; k < 6 && (!box() || POPS.show[0] !== "again"); k++) { HUD.hush(); HUD.scan(null); document.getElementById("post").hidden = true; sit(...this.at, sp, 10); } sit(...this.at, sp, 24); R3.frame = cheap; const b = box(); return { box: b, line: NUDGE.line, on: b ? POPS.over(b, POPS.walls()) : 0 }; }, stay(sp, n) { sit(...this.at, sp, n); }, look: () => ({ box: box(), say: document.getElementById("again").textContent, up: POPS.show.join() + " " + document.getElementById("toast").textContent + " on:" + POPS.on, on: on() }) };
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set(), SIZES = [[360, 662], [390, 800], [740, 360], [915, 412]].filter(z => !process.argv[2] || z.join("x") === process.argv[2]);
  const one = async ([width, height]) => {
    const out = [], say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), c = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.setDefaultTimeout(120000); p.on("pageerror", e => broke.add(e.message));
    await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 }); await p.evaluate(kit);
    const zone = await p.evaluate(() => { const b = document.getElementById("tzone").getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }), N = await p.evaluate(() => T.n), tap = (x, y) => p.touchscreen.tap(x, y), mid = b => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], hits = b => Math.min(b[2], zone[2]) - Math.max(b[0], zone[0]) > 2 && Math.min(b[3], zone[3]) - Math.max(b[1], zone[1]) > 2;
    // 40 is all the way on the car, a button counts 40 or more. moving, nothing's allowed. parked, the smallest phones get a corner of it on the bumper
    const look = () => p.evaluate(() => T.look()), quit = () => p.evaluate(() => T.quit()); let shown = 0, went = 0, under = 0, parked = 0; const over = [];
    for (let i = 0; i < N; i++) { const q = await p.evaluate(i => T.call(i, 16), i); if (!q.box) continue; shown++; if (q.on > 2) over.push(q.on.toFixed(0)); await tap(...mid(q.box)); await p.evaluate(() => T.stay(16, 6)); if ((await look()).on) went++; await quit(); }
    say("tapping where the job button is while you're driving never takes it", shown > N / 2 && !went, `${went} of ${shown}`);
    for (let i = 0; i < N; i++) { const q = await p.evaluate(i => T.call(i, 0), i); if (q.box) { parked++; if (q.on > 10) over.push("parked " + q.on.toFixed(0)); if (hits(q.box)) under++; } await quit(); }
    say("parked, it's never where your steering thumb goes", parked > N / 2 && !under, `${under} of ${parked}`);
    say("and it's not on your car or a button", !over.length, `${over.length} of ${shown + parked}. ${over.join(", ")}`);
    const q = await p.evaluate(() => T.call(0, 0)); if (q.box) await tap(...mid(q.box)); await p.evaluate(() => T.stay(0, 6)); say("stop and tap it and you've got the job", (await look()).on, (await look()).on); await quit();
    // rolling through a circle, then stopping in it
    const roll = await p.evaluate(() => { const l = []; for (const d of MISSIONS.list) { T.sit(d.at.x, d.at.y, 0, 3, 12); if (T.on()) l.push(d.id); T.quit(); T.sit(d.at.x, d.at.y, 0, 0, 30); if (T.on()) l.push(d.id + " stopped"); T.quit(); } return l; }); say("going through a circle never starts one, stopped or not", !roll.length, roll.join(", "));
    const pull = await p.evaluate(() => { const d = MISSIONS.list[2]; T.at = [d.at.x, d.at.y, 0]; T.quit(); for (let i = 0; i < 20 && (!T.box() || i < 2); i++) T.stay(0, 20); return T.look(); }); say("it asks, once whatever was on the screen is done", pull.box && pull.say === "start: under the limit", pull.say + (pull.box ? "" : ", but it's behind " + pull.up)); if (pull.box) await tap(...mid(pull.box)); await p.evaluate(() => T.stay(0, 6)); say("and one tap starts it", (await look()).on === "tv", (await look()).on);
    await c.close(); return out;
  };
  const all = await Promise.all(SIZES.map(one)); await browser.close(); srv.close();
  all.forEach((l, k) => { console.log(`\n${SIZES[k].join(" x ")}`); for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); });
  for (const e of broke) console.log("error in the game: " + e); process.exit(all.flat().every(r => r[1]) && !broke.size ? 0 : 1);
})();
