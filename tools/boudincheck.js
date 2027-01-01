// the recordings in boudin & backroads (web/boudin.js): is there one for every line, in both of your voices, and does each one play start to finish while the words are up. about a minute.
// node tools/boudincheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp", ".mp3": "audio/mpeg" };
function setup() { const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step() { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } }; const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; }
async function play() {
  const out = [], say = (what, ok, more = "") => out.push([what, !!ok, more + ""]), ac = new OfflineAudioContext(1, 1, 24000), bad = [], all = new Set(), was = player.her, long = {};
  for (const h of [0, 1]) { player.her = h; for (const n of [...Object.keys(BOUDIN.TALK), "run"]) for (const f of BOUDIN.lines(n)) all.add(f); } player.her = was;
  await Promise.all([...all].map(async f => { try { const b = await ac.decodeAudioData(await (await fetch(f)).arrayBuffer()); long[f] = b.duration; if (b.duration < 0.8 || b.duration > 8) bad.push(f); } catch (e) { bad.push(f); } })); say("every recording's there and plays", !bad.length && all.size === 52, bad.join(", ") || all.size);
  // the porch, at the speed it really goes. every line gets said, in order, and the next one waits for it
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; MAIN.play(); const speak = SFX.speak, log = []; SFX.speak = async (u, p) => { const at = performance.now(), d = await speak(u, p); log.push({ u: u[0], at, d }); return d; }; MISSIONS.take(MISSIONS.list.find(d => d.id === "boudin"));
  let last = performance.now(), owe = 0; const t0 = last, want = BOUDIN.lines("porch"); while (performance.now() - t0 < 75000 && !(log.length >= want.length && !BOUDIN.tell)) { await new Promise(r => setTimeout(r, 8)); const n = performance.now(); owe = Math.min(owe + n - last, 200); last = n; for (; owe > 16.7; owe -= 16.7) __k.step(); }
  const mine = log.filter(l => l.u.includes("porch")); say("the porch gets said, in order", mine.map(l => l.u).join() === want.join(), `${mine.length} of ${want.length}`); say("with sound", mine.every(l => l.d > 0.8), mine.filter(l => !l.d).length + " silent"); const cut = mine.filter((l, i) => mine[i + 1] && mine[i + 1].at - l.at < long[l.u] * 1000); say("nobody gets cut off", !cut.length, cut.map(l => l.u).join(", ")); return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] }), broke = new Set(), p = await (await browser.newContext()).newPage(); p.setDefaultTimeout(150000); p.on("pageerror", e => broke.add(e.message));
  await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); await p.addInitScript(() => localStorage.setItem("gtb-save", JSON.stringify({ crime: true, picked: 1 })));
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden && window.BOUDIN, null, { polling: 200 }); const l = await p.evaluate(play); await browser.close(); srv.close();
  for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); for (const e of broke) console.log("error in the game: " + e); process.exit(l.every(r => r[1]) && !broke.size ? 0 : 1);
})();
