// is the glow on every car right on top of its real headlights and taillights? opens the real game, nothing drawn. about 15 seconds.
// node tools/bulbcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // frames stepped by hand, nothing drawn
  const Q = []; window.requestAnimationFrame = f => Q.push(f);
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {};
}
function run() {
  const out = [], say = (what, ok, more = "") => out.push([what, !!ok, more]), W = q => `${q.x.toFixed(2)}, ${q.y.toFixed(2)}, ${q.z.toFixed(2)}`;
  for (const t in VEH) {
    const far = BULBS.learn(t, WRECK.cut(carGeometry(t, false), t)), g = WRECK.cut(carGeometry(t), t), near = BULBS.learn(t, g), p = g.attributes.position.array, part = g.attributes.part.array, bad = [];
    for (const [k, tag] of [...VEH[t].tow ? [] : [["head", PART.head]], ["tail", PART.tail]]) {
      if (!near[k].length) bad.push("no " + k); if (near[k].length > 1 && k === "tail" && Math.abs(near[k].reduce((s, q) => s + q.x, 0)) > 0.1) bad.push(k + " is lopsided");
      for (const q of near[k]) { let d = 9; for (let i = 0; i < part.length; i++) if (Math.round(part[i]) === tag) d = Math.min(d, Math.hypot(p[i * 3] - q.x, p[i * 3 + 1] - q.y, p[i * 3 + 2] - q.z)); if (d > 0.1 + 0.55 * Math.sqrt(q.a) + ((t === "stepvan" || t === "yourex") ? 0.7 : 0)) bad.push(`${k} glow is ${d.toFixed(2)} m off the lamp at ${W(q)}`); }      // the van's are two strips as tall as the door
      if (!far[k].length) bad.push(`no ${k} from far off`);      // everybody uses the close up one's as soon as it's built
    }
    if (VEH[t].wid > 1.3 && !VEH[t].bike && !VEH[t].rig && !VEH[t].tow) for (const k of ["front", "rear"]) for (const e of [-1, 1]) if (!near[k].some(q => q.x * e > 0.2)) bad.push(`nothing blinks at the ${k} ${e < 0 ? "left" : "right"}`);
    if (t === "cop" || t === "swat") if (!near.red.length || !near.blue.length) bad.push("no red and blue");
    say(t, !bad.length, bad.join(". "));
  }
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(d); }); }); await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: 800, height: 400 } }); p.setDefaultTimeout(240000); const errs = []; p.on("pageerror", e => errs.push(e.message)); await p.addInitScript(setup); await p.goto(`http://127.0.0.1:${srv.address().port}/`);
  await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 }); const l = await p.evaluate(run); l.push(["no errors", !errs.length, errs[0] || ""]); for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); await b.close(); srv.close(); process.exit(l.every(q => q[1]) ? 0 : 1);
})();
