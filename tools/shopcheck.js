// does the body shop (web/shop.js) make every car and everything in the yard exactly like the game would, and does the game still get its cars if the shop can't open? about half a minute.
// node tools/shopcheck.js
// needs: npm install --no-save playwright
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp", ".wasm": "application/wasm" };
function setup(closed) {      // frames stepped by hand, nothing drawn
  const Q = []; window.requestAnimationFrame = f => Q.push(f); let t = 0; window.__step = n => { while (n--) { t += 33; for (const f of Q.splice(0)) f(t); } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {};
  if (closed) { const W = window.Worker; window.Worker = function (u) { if (/shop/.test(u)) throw new Error("no"); return new W(u); }; }
}
// the title hasn't stepped a frame yet, so nobody's taken anything out of the shop
async function same() {
  const out = [], eq = (a, b) => a === b || a && b && a.constructor === b.constructor && a.length === b.length && a.every((v, i) => v === b[i]), t0 = Date.now(); while (SHOP.open && Date.now() - t0 < 90000) await new Promise(r => setTimeout(r, 50)); out.push(["the shop finished", !SHOP.open, ""]);
  const look = (n, g, h) => {
    if (!g) return out.push([n, false, "the shop couldn't make it. is there a file missing from NEEDS?"]); const bad = []; for (const k of new Set([...Object.keys(g.attributes), ...Object.keys(h.attributes)])) { const A = g.attributes[k], B = h.attributes[k]; if (!A || !B || A.normalized !== B.normalized || A.itemSize !== B.itemSize || !eq(A.array, B.array)) bad.push(k); }
    if (!eq(g.index && g.index.array, h.index && h.index.array)) bad.push("index"); for (const k of ["own", "mir", "cuts"]) if (JSON.stringify(g.userData[k]) !== JSON.stringify(h.userData[k])) bad.push(k); if (g.bare !== h.bare) bad.push("bare"); out.push([n, !bad.length, bad.length ? "different: " + bad.join(", ") : ""]);
  };
  // where the glass is, going by the plain car and by the close up one. the seats go by that
  const glass = c => c && JSON.stringify([c.g0, c.g1, ...[0, 0.5, 1].flatMap(v => [-1.2, 0, 1.2, 2.2, 3].flatMap(a => c.sh.pt(a, v)))].map(v => v.toFixed(5)));
  for (const t in VEH) { if (VEH[t].late || VEH[t].tow) continue; const g = SHOP.take("car", t), mid = JSON.stringify([WRECK.MID[t], WRECK.HALF[t]]), h = WRECK.cut(carGeometry(t), t); look(t, g, h); if (mid !== JSON.stringify([WRECK.MID[t], WRECK.HALF[t]])) out.push([t + "'s loose pieces", false, "different"]); if (glass(carGeometry(t, false).userData.cab) !== glass(h.userData.cab)) out.push([t + "'s windows", false, "not where the plain one has them"]); }
  for (const k of [...YARD.KINDS, ...COLOSSUS.FAR]) if (SHOP.ready("yard", k)) { const g = SHOP.take("yard", k), h = YARD.sculpt(k); look("yard " + k, g, h); } return out;
}
function closed() { const out = [["the shop's closed", !SHOP.open, ""]]; __step(200); R3.names(); const left = Object.keys(VEH).filter(t => !VEH[t].late && !R3.scene.children.some(m => m.name === "car " + t)); out.push(["every close up car gets made anyway", !left.length, left.join(", ")]); return out; }
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(d); }); }); await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }); let bad = 0;
  for (const [shut, f] of [[false, same], [true, closed]]) {
    const p = await b.newPage({ viewport: { width: 800, height: 400 } }), errs = []; p.setDefaultTimeout(240000); p.on("pageerror", e => errs.push(e.message)); await p.addInitScript(setup, shut); if (!shut) await p.addInitScript(() => { const T = window.setTimeout; window.setTimeout = (f, ms, ...a) => T(f, ms === 600 ? 1e8 : ms, ...a); });      // the yard waits 600 ms and then starts taking things out of the shop, and this wants to see them first
    await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 }); const l = await p.evaluate(f); l.push(["no errors", !errs.length, errs[0] || ""]);
    for (const [what, ok, more] of l) { if (!ok) bad++; console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); } await p.close();
  }
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
