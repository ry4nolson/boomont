// does the rat rod's top go up and down with the keys, a controller and a phone, and stay how you left it? opens the real game and pushes all of it.
// node tools/topcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(save) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  Element.prototype.setPointerCapture = () => {}; const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ cash: 500, ...save }));
}
async function run() {
  const out = [], S = GAME.S, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)), $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; NPC.density = 0; MAIN.play(); step(1); const rod = cars.find(c => c.type === "ratrod" && !c.away), was = SAVE.top;
  if (car !== rod) GAME.enterNow(rod); step(0.2); say(was ? "you left it down, so it's down" : "it starts up", rod.top === was && rod.down === was); if (was) return out;
  // keyboard
  const key = c => { for (const t of ["keydown", "keyup"]) document.body.dispatchEvent(new KeyboardEvent(t, { code: c, key: c, bubbles: true, cancelable: true })); __k.step(1); };
  key("KeyK"); step(1); const mid = rod.top; step(2.5); say("k puts it down, and it takes a second", mid > 0.1 && mid < 0.9 && rod.top === 1, mid.toFixed(2) + " halfway"); say("it's saved", JSON.parse(localStorage.getItem("gtb-save")).top === 1);
  key("KeyK"); step(1); key("KeyK"); step(3); say("changing your mind halfway works", rod.top === 1); rod.vx = 20; key("KeyK"); step(3); say("and at speed", rod.top === 0); rod.vx = rod.vy = 0;
  // controller
  const g = { id: "test", mapping: "standard", timestamp: 1, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }, b = (i, on) => { g.buttons[i] = { pressed: on, value: on ? 1 : 0 }; g.timestamp++; __k.step(2); }; navigator.getGamepads = () => [g]; b(0, true); b(0, false);
  let lamp = rod.lamp = null; b(1, true); b(1, false); say("tapping b is still headlights", rod.lamp !== lamp && !rod.down); lamp = rod.lamp = null; b(1, true); await sleep(400); __k.step(2); b(1, false); say("holding b is the top, and not the lights", rod.down === 1 && rod.lamp === lamp); step(3);
  MAIN.pause(true); lamp = rod.lamp = null; b(1, true); b(1, false); say("b out of the pause menu doesn't do either one", S.state === "play" && rod.lamp === lamp && rod.down === 1); navigator.getGamepads = () => []; step(0.2);
  // phone
  const ev = (id, t) => $(id).dispatchEvent(new PointerEvent(t, { pointerType: "touch", pointerId: 7, bubbles: true, cancelable: true })), hold = async (id, ms) => { ev(id, "pointerdown"); await sleep(ms); ev(id, "pointerup"); __k.step(2); };
  await hold("t-more", 0); lamp = rod.lamp = null; await hold("t-radio", 0); say("tapping lights is lights", rod.lamp !== lamp && rod.down === 1); lamp = rod.lamp = null; await hold("t-radio", 380); say("holding lights is the top", rod.down === 0 && rod.lamp === lamp); await hold("t-more", 0); step(3);
  // the cloth, the same math the shader does it with
  { const n = RATROD.geometry(true), s = n.attributes.seam.array, p = n.attributes.position.array; let cloth = 0, low = 9; for (let i = 0; i < s.length / 2; i++) if (s[i * 2] === 8.5) { cloth++; low = Math.min(low, p[i * 3 + 1]); } say("the cloth's marked, and only the cloth", cloth > 200 && low > 0.8, cloth + " corners, lowest " + low.toFixed(2)); let left = 0; const x = n.index.array; for (let i = 0; i < x.length; i += 3) { const t = [x[i], x[i + 1], x[i + 2]]; if (t.every(v => p[v * 3 + 1] > 1 && p[v * 3 + 2] > -0.03) && t.some(v => s[v * 2] < 8)) left++; } say("nothing's left floating where the roof was", !left, left); }
  // everybody else's car, and being on foot
  const v = makeVehicle("sedan", rod.x + 8, rod.y, 0, {}); cars.push(v); GAME.leave(true); step(0.2); player.x = v.x + 1.5; player.y = v.y; GAME.enterNow(v); step(0.2); key("KeyK"); step(0.2); say("other cars don't have one", v.down === undefined && car === v); lamp = v.lamp = null; navigator.getGamepads = () => [g]; b(1, true); say("b is instant in those", v.lamp !== lamp); b(1, false); navigator.getGamepads = () => []; GAME.leave(true); step(0.2); key("KeyK"); say("on foot k does nothing", !rod.down); return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set();
  const one = async save => {
    const c = await browser.newContext({ viewport: { width: 780, height: 360 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message));
    await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup, save); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 });
    return p.evaluate(run);
  };
  const all = await Promise.all([{}, { top: 1 }].map(one)); await browser.close(); srv.close();
  all.forEach((l, k) => { console.log(k ? "\nleft down last time" : "first time"); for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); });
  for (const e of broke) console.log("error in the game: " + e); process.exit(all.flat().every(r => r[1]) && !broke.size ? 0 : 1);
})();
