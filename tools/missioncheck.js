// can the missions be won? a robot plays the real game start to finish and says what happened, using a controller, the keyboard or touch. behind is touch from behind the car, where the stick is a steering wheel.
// node tools/missioncheck.js [gator,k9,tv] [--with pad,keys,touch,behind,chase] [--seeds 1,2] [--jobs 4] [--talk] [--flop]
// all sixteen once on a controller takes a couple of minutes. --talk prints everything it was told to do. --flop blows it on purpose at every checkpoint and picks it back up. fails if a mission can't be won on any try.
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright");
const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i < 0 ? d : process.argv[i + 1]; }, talk = process.argv.includes("--talk"), flop = process.argv.includes("--flop"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
// before the game loads: same dice every time, frames stepped by hand, nothing drawn, cops and missions on
function setup(seed) {
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime: true }));
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const open = async seed => { const c = await browser.newContext(), p = await c.newPage(); p.setDefaultTimeout(300000); p.on("pageerror", e => { broke.add(e.message); }); await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup, seed); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden && window.BOUDIN && window.PIZZA, null, { polling: 200 }); await p.addScriptTag({ path: path.join(__dirname, "missionbot.js") }); return p; };
  const broke = new Set(), first = await open(1), all = await first.evaluate(() => MISSIONS.list.map(d => d.id)); await first.context().close();
  const ids = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2].split(",") : all, jobs = arg("with", "pad").split(",").flatMap(how => arg("seeds", "1").split(",").flatMap(seed => ids.map(id => ({ id, how, seed: +seed })))), won = {}; for (const id of ids) if (!all.includes(id)) { console.log(`no mission called ${id}. there's ${all.join(", ")}`); process.exit(1); }
  await Promise.all(Array.from({ length: +arg("jobs", 4) }, async () => {
    for (let j; (j = jobs.shift());) {
      const p = await open(j.seed), r = await p.evaluate(([id, how, flop]) => { R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; HUD.update = () => {}; MAIN.play(); if (how === "behind" || how === "chase") MAIN.setCam(2); __k.step(5); return BOT.play(id, { how: how === "pad" ? "" : how, flop }); }, [j.id, j.how, flop]); await p.context().close();
      won[j.id] = (won[j.id] || 0) + r.won; console.log(`${r.won ? "won " : "lost"}  ${j.id.padEnd(7)} ${j.how.padEnd(5)} seed ${j.seed}  ${r.t.toFixed(0)} s  ${r.won ? "" : r.log.filter(l => /BIG|broke|never/.test(l)).pop() || ""}`); if (talk) console.log(r.log.map(l => "    " + l).join("\n"));
    }
  }));
  await browser.close(); srv.close(); const never = ids.filter(id => !won[id]); for (const e of broke) console.log("error in the game: " + e); console.log(never.length ? `never won: ${never.join(", ")}` : "every one of them can be won"); process.exit(never.length || broke.size ? 1 : 0);
})();
