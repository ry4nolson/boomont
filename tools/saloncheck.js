// does the salon (web/salon.js) make everybody's hair, beard, face and cut up shirt exactly like the game would, and does everybody still get dressed if the salon can't open? under a minute.
// node tools/saloncheck.js
// needs: npm install --no-save playwright
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp", ".wasm": "application/wasm" };
function setup(closed) {      // nothing drawn, and the game doesn't get to ask for anybody itself
  const Q = []; window.requestAnimationFrame = f => Q.push(f); const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {};
  const W = window.Worker; window.Worker = function (u) { if (/shop/.test(u) || closed && /salon/.test(u)) throw new Error("no"); return new W(u); };
}
// one of every body, then every haircut and every beard on somebody, and a few with somebody else's face on. everything that comes out gets boiled down to a number
async function everybody() {
  while (!window.SALON) await new Promise(r => setTimeout(r, 20)); const start = LOOKS.read(LOOKS.START), looks = [], add = o => { const l = LOOKS.read(LOOKS.code({ ...start, ...o })); if (l) looks.push(l); }, B = LOOKS.BODY, at = n => B.findIndex(b => b.n === n);
  B.forEach((b, body) => { const l = { ...start, body }, o = f => LOOKS[f.toUpperCase()].map((_, i) => i).filter(i => i && LOOKS.fits({ ...l, hair: 0 }, f, i)); const h = o("hair"); add({ body, race: 0, hair: h[body % h.length] || 0, hat: 0, top: b.tops || 0 }); if (body % 4 === 0) add({ body, race: (b.race % 6) + 1, hair: 1 + body % 5, face: b.sex === "m" ? 1 : 0, hat: 0, top: 0 }); });
  const tee = at("oldtee"); LOOKS.HAIR.forEach((_, i) => i && i % 3 === 0 && add({ body: tee, race: 0, hair: i, hat: 0, top: 0 })); LOOKS.FACE.forEach((_, i) => i && add({ body: tee, race: 0, face: i, hair: 0, hat: 0, top: 0 })); add({ body: tee, race: 0, hair: 3, hat: 1, top: 0 });
  const sum = a => { let h = 2166136261; const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619); return (h >>> 0).toString(36); }, look = g => [...Object.keys(g.attributes).filter(k => k !== "iTint" && !/^i[A-Z]/.test(k)).sort().map(k => k + ":" + sum(g.attributes[k].array) + g.attributes[k].itemSize + g.attributes[k].normalized), "index:" + sum(g.index.array)], out = {}, t0 = performance.now(); let n = 0, was = null;
  for (const l of looks) { const who = [l.who, l.race, l.hair, l.face, l.top].join(); for (; ;) { if (performance.now() - t0 > 150000) throw new Error("stuck on " + who); FOLK.find(l.who) || await FOLK.add(l.who); if (SALON.ready(l)) break; if (SALON.open && !was) was = 1; await new Promise(r => setTimeout(r, 2)); } n++; if (l.race) out["face " + LOOKS.wearing(l).n] = FACES.fit(l).map(look).join(); const P = FOLK.find(l.who); LOOKS.sort(P); out["skin " + l.who] = P.m.map(m => sum(m.geometry.attributes.gk.array)).join() + JSON.stringify(Object.values(P.tones).map(t => t.value.toArray())); const m = CROP.body({ mk: l }, P); if (m) out["shirt " + l.who + l.top] = look(m.geometry).join(); }
  for (const [k, m] of PARTS.made) if (m) out["hair " + k] = look(m.geometry).join(); out.picture = sum(LOCKS.picture().image.data); return { out, n, open: !!was, lost: [...SALON.lost] };
}
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(d); }); }); await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }); let bad = 0; const say = (ok, what, more) => { if (!ok) bad++; console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); };
  const [A, B] = await Promise.all([false, true].map(async closed => {
    const p = await b.newPage({ viewport: { width: 800, height: 400 } }), errs = []; p.setDefaultTimeout(240000); p.on("pageerror", e => errs.push(e.message)); await p.addInitScript(setup, closed);
    await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 }); const r = await p.evaluate(everybody); await p.close(); return { ...r, errs };
  }));
  say(A.open && !A.lost.length, "the salon made everything it got asked for", A.lost.join(", ")); say(!B.open, "the other one's closed"); say(A.n === B.n && A.n > 20, "everybody gets dressed both ways", A.n + " people");
  const keys = [...new Set([...Object.keys(A.out), ...Object.keys(B.out)])]; for (const kind of ["skin", "hair", "face", "shirt", "picture"]) { const l = keys.filter(k => k.startsWith(kind)), off = l.filter(k => A.out[k] !== B.out[k]); say(l.length && !off.length, kind === "picture" ? "the picture of hair comes out the same" : `every ${kind} comes out the same`, off.length ? "different: " + off.slice(0, 8).join(", ") : l.length + ""); } say(!A.errs.length && !B.errs.length, "no errors", A.errs[0] || B.errs[0]);
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
