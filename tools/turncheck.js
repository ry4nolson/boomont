// turn the phone, and does the picture still fill the screen? an iphone says "resize" before its numbers are right, so this one does too. under a minute.
// node tools/turncheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" }, srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
let bad = 0; const say = (what, ok, more) => { if (!ok) bad++; console.log(`${ok ? "ok  " : "BAD "}  ${what}  (${more})`); };
function setup() {      // frames stepped by hand, nothing drawn, and window sizes that can be wrong
  const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = n => { for (let i = 0; i < n; i++) { t += 1000 / 30; for (const f of Q.splice(0)) f(t); } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {};
  const real = ["innerWidth", "innerHeight"].map(k => [k, Object.getOwnPropertyDescriptor(window, k)]); window.__lie = v => real.forEach(([k, d], i) => Object.defineProperty(window, k, v ? { configurable: true, get: () => v[i] } : d));
}
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), c = await b.newContext({ viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await c.newPage(), cdp = await c.newCDPSession(p); p.setDefaultTimeout(100000); p.on("pageerror", e => say("no errors", false, e.message));
  const size = (width, height) => cdp.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: true });
  const see = () => p.evaluate(async () => { await new Promise(r => setTimeout(r, 300)); __k(2); const e = document.querySelector("#gl canvas"), r = e.getBoundingClientRect(), m = R3.project(player.x, player.y, 0); return { win: [innerWidth, innerHeight], box: [r.left, r.top, r.width, r.height].map(Math.round), shape: e.width / e.height, cam: R3.camera.aspect, m }; });
  const full = (what, q, w, h) => say(what, q.win.join() === [w, h].join() && q.box.join() === [0, 0, w, h].join() && Math.abs(q.shape / (w / h) - 1) < 0.01 && Math.abs(q.cam / (w / h) - 1) < 0.01, `${q.win.join("x")} screen, picture ${q.box.slice(2).join("x")} at ${q.box.slice(0, 2)}, drawn ${q.shape.toFixed(2)} wide, camera ${q.cam.toFixed(2)}`);
  const turn = async (w, h, was) => { await p.evaluate(v => __lie(v), was); await size(w, h); await p.waitForTimeout(300); await p.evaluate(() => __lie(null)); return see(); };
  await p.addInitScript(setup); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => typeof MAIN !== "undefined" && !document.getElementById("title").hidden, null, { polling: 200 });
  full("upright", await see(), 390, 664); full("on its side", await turn(750, 342), 750, 342); full("back upright", await turn(390, 664), 390, 664);
  await p.evaluate(() => { MAIN.play(); __k(5); }); full("on its side while driving, late numbers", await turn(750, 342, [390, 664]), 750, 342); full("back upright, late numbers", await turn(390, 664, [750, 342]), 390, 664);
  full("an app that opens it half tall and slides up", (await turn(390, 332), await turn(390, 664, [390, 332])), 390, 664);
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
