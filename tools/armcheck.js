// are your arms okay in the driver's seat? every car, the wheel turned all the way both ways. the hands have to stay on the rim, nothing gets pulled apart, and nothing jumps.
// node tools/armcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // frames stepped by hand, nothing drawn
  const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ picked: 2, me: "ryan" }));
}
async function run() {
  const out = [], say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), H = await (await fetch("hands.json")).json(), len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), fore = len(H.wrist, H.elbow), upper = len(H.elbow, H.shoulder), deg = r => Math.round(r * 57.3);
  R3.frame = () => {}; MAIN.play(); __k.step(5); let wrist = 0, twist = 0; const N = 200;
  for (const type of Object.keys(COCKPIT.CABIN)) {
    let bad = ""; try {
      const c = COCKPIT.build(type); for (const n of ["position", "normal", "whl"]) if (c.geo.attributes[n].array.some(v => !Number.isFinite(v))) bad = "broken " + n; let was = null, far = 0, b = 0, t = 0, tight = 9;
      for (let i = 0; i <= N; i++) { const a = COCKPIT.arms(c, (i / N * 2 - 1) * COCKPIT.FULL); a.forEach((q, k) => {
        if (Math.abs(len(q.P, c.hub) - c.wr) > 1e-4) bad = "a hand came off the rim"; if (Math.abs(len(q.W, q.E) - fore) > 1e-3 || Math.abs(len(q.E, q.S) - upper) > 1e-3) bad = "an arm got stretched"; const e = q.F([0, 0, 0].map((_, j) => H.elbow[j] - H.wrist[j])).map((v, j) => v + q.W[j]); if (len(e, q.E) > 1e-3) bad = "it's cut at the elbow";
        if (was) far = Math.max(far, len(was[k].E, q.E), len(was[k].W, q.W), Math.abs(was[k].tw - q.tw) * 0.05); b = Math.max(b, q.bend); t = Math.max(t, Math.abs(q.tw)); tight = Math.min(tight, len(q.W, q.S)); }); was = a; }
      if (far > 0.03) bad = bad || `something jumps ${(far * 100).toFixed(1)} cm`; if (b > 1.25) bad = bad || `wrist bent ${deg(b)}`; if (t > 2) bad = bad || `forearm wrung ${deg(t)}`; wrist = Math.max(wrist, b); twist = Math.max(twist, t); say(type, !bad, bad || `wrist ${deg(b)}, twist ${deg(t)}, tightest elbow ${deg(Math.acos((fore * fore + upper * upper - tight * tight) / (2 * fore * upper)))}, most in one step ${(far * 100).toFixed(1)} cm`);
    } catch (e) { say(type, false, e.message); }
  }
  // everybody you can be has arms that go with what they've got on
  for (let i = 0; i < 100 && !CREW.done; i++) { __k.step(1); await new Promise(r => setTimeout(r, 50)); } const who = [...CREW.list.filter(f => !f.town).map(f => f.name), "", "overall", "stripes", "skirt", "plant", "track", "suit", "shorts", "sunday"], no = who.filter(n => !COCKPIT.ARMS[n]); say("everybody has a line in ARMS", !no.length, no.join(", "));
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await browser.newPage(); p.setDefaultTimeout(180000); let bad = 0; p.on("pageerror", e => { bad++; console.log("broke: " + e.message); });
  await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 });
  for (const [what, ok, more] of await p.evaluate(run)) { if (!ok) bad++; console.log(`${ok ? "ok  " : "BAD "} ${what}${more ? ": " + more : ""}`); }
  await browser.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
