// do people catch fire at HELL's doors, and only there? opens the real game, watches shoppers for two minutes, and another minute at the second store.
// node tools/burstcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ picked: 99 }));
}
async function run() {
  const out = [], say = (what, ok, more = "") => out.push([what, !!ok, String(more)]); R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; MAIN.play(); env.hour = 14; env.frozen = 1;
  for (let i = 0; i < 200 && !window.BURST; i++) await new Promise(r => setTimeout(r, 100));
  const go = async (x, y) => { if (car !== player) GAME.leave(true); Object.assign(player, { x, y, z: 0, vx: 0, vy: 0 }); camX = x; camY = y; for (let i = 0; i < 20; i++) { __k.step(10); await new Promise(r => setTimeout(r, 30)); } };
  const watch = async secs => { const r = { in: new Set(), out: new Set(), gone: new Set(), hurt: 0, most: 0, still: 0 }; for (let i = 0; i < secs * 10; i++) { __k.step(6); r.most = Math.max(r.most, BURST.lit.size); for (const [p, f] of BURST.lit) { (f.in ? r.in : r.out).add(p); if (p.down || p.flee > 0) r.hurt++; } for (const p of r.out) if (!BURST.lit.has(p)) { r.gone.add(p); } if (i % 50 === 0) await new Promise(q => setTimeout(q, 5)); } return r; };
  await go(-2410, -640); const a = await watch(120); say("they catch fire going in", a.in.size > 2, a.in.size); say("and coming out", a.out.size > 2, a.out.size); say("it goes out once they're outside", a.gone.size >= a.out.size - 2 && a.gone.size > 2, a.gone.size); say("nobody gets hurt and nobody runs", a.hurt < 3, a.hurt); say("never more than six at once", a.most <= 6, a.most); say("you're not wanted for it", !GAME.S.stars);
  await go(-925, 1152); const two = new Set(); hooks.step.push(() => { for (const p of people) if (p.job === "shop" && p.thru && p.d && Math.hypot(p.x + 920, p.y - 1135) < 60) two.add(Math.round(p.d[2])); }); const b = await watch(60); say("same at the one on college dropout", b.in.size + b.out.size > 2, b.in.size + " in, " + b.out.size + " out"); say("and they use both doors there", two.size === 2, [...two].join(", "));
  const n = BURST.n; await go(-3020, 300); let seen = 0; for (let i = 0; i < 1800 && !(seen && i > 120); i++) { __k.step(10); if (people.some(p => p.job === "shop" && p.thru)) seen = 1; if (i % 10 === 0) await new Promise(q => setTimeout(q, 5)); } say("nobody burns at marked casket", seen && BURST.n === n, seen ? "" : "nobody went in"); return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set(), p = await browser.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message));
  await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 });
  const l = await p.evaluate(run); await browser.close(); srv.close(); for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); for (const e of broke) console.log("error in the game: " + e); process.exit(l.every(r => r[1]) && !broke.size ? 0 : 1);
})();
