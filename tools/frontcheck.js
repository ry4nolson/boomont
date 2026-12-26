// does every store show the road a front? builds the whole city (or a town), stands on the road side of every store wall and looks for glass.
// node tools/frontcheck.js [--town lumberton] [--list]     about 15 seconds. --list says where the blank ones are
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web"), args = process.argv.slice(2);
const at = args.indexOf("--town"), TOWN = at < 0 ? null : args[at + 1], LIST = args.includes("--list"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp", ".css": "text/css" };
function look() {
  const out = [], bl = (TOWNS.here.size ? [...TOWNS.here.values()][0] : MAP).buildings.filter(b => b.t === 1);
  for (const b of bl) WORLD.stream(b.cx, b.cy, 60, 1e9);
  for (const b of bl) { if (!b.fronts || b.lm) continue; const p = b.p, n = p.length / 2; let top = null, best = 0;      // the landmarks are made by hand, so they're not in here
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = p[2 * i], ay = p[2 * i + 1], dx = p[2 * j] - ax, dy = p[2 * j + 1] - ay, l = Math.hypot(dx, dy); if (l < 6) continue; let near = 99;
      for (const t of [0.3, 0.5, 0.7]) for (let d = 2; d < 40; d += 2) { const x = ax + dx * t + dy / l * d, y = ay + dy * t - dx / l * d; if (buildingAt(x, y)) break; if (query(x, y, x, y, "segs").some(s => s.r.c <= 4 && segDist2(x, y, s.ax, s.ay, s.bx, s.by) < (s.r.w / 2) ** 2)) { near = Math.min(near, d); break; } }
      if (near < 99 && l * (1 - near / 90) > best) { best = l * (1 - near / 90); top = i; } }
    if (top !== null) out.push({ ok: b.fronts.has(top), x: Math.round(b.cx), y: Math.round(b.cy), signed: !!b.signed }); }
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => { const u = q.url.split("?")[0].replace(/\/$/, "/index.html"); fs.readFile(path.join(WEB, decodeURIComponent(u)), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(u)] || "application/octet-stream" }); r.end(b); }); }).listen(0);
  const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await br.newPage({ viewport: { width: 320, height: 180 } }), errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.addInitScript(() => { const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) P[n] = () => {}; });
  await p.goto(`http://localhost:${srv.address().port}/${TOWN ? "?town=" + TOWN : ""}`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { timeout: 120000, polling: 200 });
  const l = await p.evaluate(look), blank = l.filter(q => !q.ok), k = l.length ? blank.length / l.length : 1; if (LIST) for (const q of blank) console.log(`   ${q.x}, ${q.y}${q.signed ? ", and it's got a sign" : ""}`);
  console.log(k <= 0.05 ? "ok " : "BAD", `${l.length} stores on a big road in ${TOWN || "boomont"}, ${blank.length} show it a blank wall`); if (errs.length) console.log("BAD", errs.join(" | ")); await br.close(); srv.close(); process.exit(k <= 0.05 && !errs.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
