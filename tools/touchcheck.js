// does a phone do everything the keyboard and the controller do, and does any button sit on another one? opens the real game at seven sizes and pushes them.
// node tools/touchcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  Element.prototype.setPointerCapture = () => {}; const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, cash: 500 }));
}
function run(crime) {
  const out = [], S = GAME.S, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)), $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));
  const seen = id => { const e = $(id); return !!e && e.offsetWidth > 0 && getComputedStyle(e).visibility !== "hidden"; };
  const ev = (id, type, x, y, n = 7) => { const e = $(id), b = e.getBoundingClientRect(); e.dispatchEvent(new PointerEvent(type, { pointerType: "touch", pointerId: n, clientX: x ?? b.left + b.width / 2, clientY: y ?? b.top + b.height / 2, bubbles: true, cancelable: true })); };
  const down = id => { if (!seen(id)) throw Error(id + " isn't there"); ev(id, "pointerdown"); }, up = id => ev(id, "pointerup"), tap = id => { down(id); __k.step(2); up(id); __k.step(2); }, hold = async id => { down(id); await sleep(380); __k.step(2); };
  // does any button sit on another one, on the stick, or off the edge
  const sits = what => { const l = ["t-gas", "t-brake", "t-hb", "t-door", "t-fire", "t-more", "t-out", "t-in", "t-map", "t-cam", "t-radio", "t-pause", "gun", "speedo", "stick", "b-full"].filter(seen).map(id => [id, $(id).getBoundingClientRect()]), bad = []; for (const [n, r] of l) if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) bad.push(n + " off the edge"); l.forEach(([n, a], i) => l.slice(i + 1).forEach(([m, b]) => { if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) bad.push(n + " on " + m); })); say("nothing's covered, " + what, !bad.length, bad.join(", ")); };
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; NPC.density = 0; MAIN.play(); step(1); const rod = cars.find(c => c.type === "ratrod" && !c.away), ride = () => { player.x = rod.x + 2; player.y = rod.y; GAME.enterNow(rod); step(0.2); };
  return (async () => {
    if (car !== rod) ride(); MAIN.setCam(2); step(0.3); sits("driving"); { const e = $("street"), was = e.textContent; e.textContent = "south martin luther king jr. parkway frontage road"; const s = e.getBoundingClientRect(), on = ["t-map", "t-cam", "t-pause", "t-radio"].filter(seen).filter(id => { const b = $(id).getBoundingClientRect(); return b.left < s.right && b.right > s.left && b.top < s.bottom && b.bottom > s.top; }); say("the longest street name isn't under a button", !on.length, on); e.textContent = was; } say("no shoot button without a gun", !seen("t-fire"));
    let horns = 0; const honk = NET.honk; NET.honk = () => { horns++; return honk(); };
    tap("t-more"); sits("with more open"); tap("t-cam"); say("horn", horns === 1); const lamp = car.lamp; tap("t-radio"); say("headlights", car.lamp !== lamp); tap("t-out"); say("left blinker", car.sig === -1); tap("t-in"); say("right blinker", car.sig === 1); tap("t-in"); const z = zoomMul; tap("t-more"); down("t-in"); step(0.3); up("t-in"); say("and back, + zooms again", zoomMul > z);
    { const m = env.camMode; await hold("t-cam"); say("holding view looks back", behind() && env.camMode === m); up("t-cam"); say("till you let go", !behind() && env.camMode === m); tap("t-cam"); say("tapping it still switches", env.camMode !== m); MAIN.setCam(2); }
    SAVE.touch = "pedals"; step(0.1); sits("wheel and pedals"); if (crime) { S.guns.pistol = 30; S.guns.smg = 90; S.gun = "pistol"; step(0.2); sits("wheel and pedals with a gun"); } SAVE.touch = "point"; step(0.2);
    if (crime) {
      sits("driving with a gun"); let n = S.guns.pistol; step(1); down("t-fire"); step(0.1); up("t-fire"); step(0.1); say("shoot from the car", S.guns.pistol < n); n = S.guns.pistol; step(1); say("and it stops", S.guns.pistol === n); S.gun = "fist"; step(0.2); say("gun away, no shoot button", !seen("t-fire")); S.gun = "pistol"; GAME.leave(true); GAME.setStars(0); step(0.5); sits("on foot with a gun");
      n = S.guns.pistol; step(1); down("t-fire"); __k.step(2); const p = player.pose; up("t-fire"); say("punch with a gun out", p >= 3 && S.guns.pistol === n && S.gun === "pistol"); step(1); down("t-gas"); step(0.1); up("t-gas"); say("shoot on foot", S.guns.pistol < n);
      tap("gun"); say("tapping the ammo changes guns", S.gun === "smg"); await hold("gun"); up("gun"); say("holding it puts yours away", S.gun === "fist"); await hold("gun"); up("gun"); say("and pulls it back out", S.gun === "smg");
      step(1); ev("gl", "pointerdown", innerWidth * 0.6, innerHeight * 0.5, 9); step(0.1); say("dragging the view with a gun out aims", S.aimT > 0 && seen("dot")); ev("gl", "pointerup", innerWidth * 0.6, innerHeight * 0.5, 9); step(1); say("and quits", !(S.aimT > 0) && !seen("dot")); S.gun = "fist"; GAME.setStars(0); step(0.2);
    } else GAME.leave(true);
    step(0.3); sits("on foot"); say("no more button on foot", !seen("t-more"));
    { const b = $("tzone").getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, top = []; for (const d of [40, 90]) { player.vx = player.vy = 0; ev("tzone", "pointerdown", x, y); ev("tzone", "pointermove", x + d, y); step(1); top.push(Math.hypot(player.vx, player.vy)); ev("tzone", "pointerup", x + d, y); step(0.5); } say("pushing the stick all the way sprints", top[1] > 7.5 && top[0] < 6.5, top.map(v => v.toFixed(1)).join(", then ") + " m/s"); }
    { for (let i = 0; i < 100 && CREW.pets.length < 2; i++) await sleep(200); const m = CREW.pets.find(p => !p.away), was = m.k.say; let said = 0; m.k.say = p => { said++; return was(p); }; player.x = m.x; player.y = m.y; CREW.on(m); step(0.3); said = 0; sits("on a pet"); tap("t-more"); say("the pet talks", said === 1); m.k.say = was; CREW.off(true); step(0.2); }
    MAIN.pause(true); $("b-keys").click(); say("the list in the pause menu is the phone's", seen("b-keys") && document.querySelector(".touchkeys").offsetHeight > 200 && !document.querySelector(".padkeys").offsetHeight); MAIN.pause(false); step(0.1); return out;
  })();
}
const SIZES = [[990, 444], [780, 360], [640, 320], [390, 800], [360, 640], [820, 1180], [1180, 820]];
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set();
  const one = async ([crime, [width, height]]) => {
    const c = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message));
    await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup, crime); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 });
    const l = await p.evaluate(run, crime); await c.close(); return l;
  };
  const jobs = SIZES.flatMap(z => [[false, z], [true, z]]), all = []; let next = 0; await Promise.all([0, 1, 2].map(async () => { while (next < jobs.length) { const i = next++; all[i] = await one(jobs[i]); } })); await browser.close(); srv.close();
  all.forEach((l, k) => { console.log(`\n${jobs[k][1].join(" x ")}, cops ${jobs[k][0] ? "on" : "off"}`); for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); });
  for (const e of broke) console.log("error in the game: " + e); process.exit(all.flat().every(r => r[1]) && !broke.size ? 0 : 1);
})();
