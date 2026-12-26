// does the keyboard do everything the controller does? opens the real game, presses the keys and checks what happened.
// node tools/keycheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, cash: 500 }));
}
async function run(crime) {
  const out = [], S = GAME.S, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)), $ = id => document.getElementById(id);
  const key = (type, code) => { const e = new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }); (document.activeElement || document.body).dispatchEvent(e); return e; }, down = c => key("keydown", c), up = c => key("keyup", c), tap = c => { down(c); __k.step(2); up(c); __k.step(1); };
  const mouse_ = (type, buttons) => $("gl").dispatchEvent(new PointerEvent(type, { pointerType: "mouse", pointerId: 1, clientX: 600, clientY: 300, buttons, bubbles: true }));
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; NPC.density = 0; MAIN.play(); step(1); const rod = cars.find(c => c.type === "ratrod" && !c.away);
  if (car !== rod) GAME.enterNow(rod); step(0.2);
  if (!crime) {
    GAME.leave(true); S.guns.pistol = 20; for (const c of ["KeyG", "KeyX", "KeyZ"]) tap(c); say("with cops off none of the gun keys do anything", S.gun === "fist" && S.guns.pistol === 20 && !(player.pose >= 3)); return out;
  }
  S.guns.pistol = 30; S.guns.smg = 90; S.gun = "pistol";
  for (const c of ["KeyZ", "KeyJ", "ControlLeft"]) { const n = S.guns.pistol; step(1); down(c); step(0.1); up(c); say(c + " shoots from the car", S.guns.pistol < n, n - S.guns.pistol); }
  { const n = S.guns.pistol; step(1); tap("KeyX"); say("x does nothing in the car", S.guns.pistol === n && !(player.pose >= 3)); }
  GAME.leave(true); player.vx = player.vy = 0; step(0.5); GAME.setStars(0);
  { const n = S.guns.pistol; step(1); down("KeyZ"); step(0.1); up("KeyZ"); say("z shoots on foot", S.guns.pistol < n); }
  { step(1); const n = S.guns.pistol; down("KeyX"); __k.step(2); const p = player.pose; up("KeyX"); say("x punches with a gun out", p >= 3 && S.gun === "pistol" && S.guns.pistol === n, "pose " + p.toFixed(2)); }
  { step(1); const v = people.find(p => p !== player && !p.cop && !p.down && !p.hidden); if (v) { Object.assign(v, { x: player.x + Math.sin(player.a) * 1.2, y: player.y - Math.cos(player.a) * 1.2, z: player.z, hp: 100 }); down("KeyX"); __k.step(2); up("KeyX"); say("and it lands", v.hp < 100, v.hp.toFixed(0) + " left"); } else say("and it lands", false, "nobody around to hit"); GAME.setStars(0); step(1); }
  tap("KeyG"); say("g puts the gun away", S.gun === "fist"); tap("KeyG"); say("g pulls the same one back out", S.gun === "pistol"); tap("KeyQ"); say("q still goes through them", S.gun === "smg"); tap("Digit1"); say("1 is still fists", S.gun === "fist");
  { let top = 0, t = 0, early = 0; player.vx = player.vy = 0; down("ShiftLeft"); down("KeyD"); for (; t < 90; t++) { __k.step(1); const v = Math.hypot(player.vx, player.vy); if (t < 18) early = Math.max(early, v); top = Math.max(top, v); } up("KeyD"); up("ShiftLeft"); say("shift runs, then sprints", early < 6.6 && top > 7.5, `${early.toFixed(1)}, then ${top.toFixed(1)} m/s`); }
  MAIN.setCam(2); step(0.2); down("KeyC"); say("c looks behind you", behind() && !closer()); mouse_("pointerdown", 2); step(0.1); say("c while aiming looks closer", closer() && !behind()); mouse_("pointerup", 0); up("KeyC"); say("and lets go", !closer() && !behind());
  player.x = rod.x + 2; player.y = rod.y; GAME.enterNow(rod); step(0.2); { const l = []; for (let i = 0; i < 4; i++) { tap("KeyB"); l.push(env.camMode === 4 ? "in" : zoomMul.toFixed(2)); } say("b goes close, middle, far, in the car", new Set(l).size === 4, l.join(" ")); }
  { down("KeyW"); tap("KeyM"); const v = HUD.onMap.view, x = v.x, y = v.y, s = v.s; step(0.3); say("holding the gas doesn't slide the map", v.x === x && v.y === y); up("KeyW"); const z = zoomMul; down("KeyD"); step(0.4); up("KeyD"); say("wasd moves the map", v.x > x); down("Equal"); step(0.3); up("Equal"); say("+ zooms the map and not the game", v.s > s && zoomMul === z); const n = SAVE.spots.length; tap("KeyX"); say("x saves the spot", SAVE.spots.length === n + 1); GAME.setStars(0); const ox = car.x; tap("Enter"); for (let i = 0; HUD.mapOpen && i < 200; i++) { await new Promise(r => setTimeout(r, 50)); step(0.1); } say("enter jumps there", !HUD.mapOpen && Math.abs(car.x - ox) > 5); if (HUD.mapOpen) HUD.openMap(false); }      // out in one of the towns it has to go get it first
  { tap("KeyP"); tap("ArrowDown"); const a = document.activeElement.id; tap("ArrowDown"); const b = document.activeElement.id; tap("KeyW"); say("arrows and wasd move around the pause menu", a === "b-resume" && b !== a && document.activeElement.id === a, a + ", " + b); $("o-vol").focus(); const v = +$("o-vol").value; tap("ArrowLeft"); say("left turns the volume down", +$("o-vol").value === v - 10); const nm = $("o-name"); nm.focus(); nm.value = ""; say("you can still type a name", !down("KeyS").defaultPrevented && document.activeElement === nm); down("ArrowDown"); say("down gets out of the name", document.activeElement !== nm && S.state === "pause"); nm.focus(); tap("Escape"); say("so does esc, and you're still in the menu", document.activeElement !== nm && S.state === "pause"); tap("Escape"); say("esc goes back to the game", S.state === "play"); }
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
