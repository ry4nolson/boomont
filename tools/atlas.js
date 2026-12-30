// draws up the map on the website (site/map/). opens the real game with every town loaded and writes down what's on its big map: roads, water, buildings, street names, and every place with a sign.
// node tools/atlas.js [--out file] [--web folder]
// github runs this by itself after every merge that touches the game (.github/workflows/map.yml), so nobody has to. README "the map on the website" has the rest.
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright");
const args = process.argv.slice(2), arg = (n, d) => { const i = args.indexOf("--" + n); return i < 0 ? d : args[i + 1]; }, WEB = path.resolve(arg("web", path.join(__dirname, "../web"))), OUT = path.resolve(arg("out", path.join(__dirname, "../site/map/map.json")));
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp", ".woff2": "font/woff2" };
function setup() {      // same dice every time, so the same game always makes the same file. nothing gets drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; window.requestAnimationFrame = f => Q.push(f);
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", "{}");
}
// in the game's own page. everything's in quarter meters from here on
async function write() {
  await TOWNS.first(TOWNS.all.map(w => { const b = w.near.bounds; return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }));
  const maps = [MAP, ...TOWNS.here.values()], Q = 4, q = v => Math.round(v * Q);
  // drops the points you'd never miss, then keeps how far each one is from the last one. shorter numbers, smaller file
  const thin = (p, e) => { const n = p.length / 2, keep = new Uint8Array(n), go = [[0, n - 1]]; keep[0] = keep[n - 1] = 1; while (go.length) { const [a, b] = go.pop(); let far = e * e, at = 0; for (let i = a + 1; i < b; i++) { const d = segDist2(p[2 * i], p[2 * i + 1], p[2 * a], p[2 * a + 1], p[2 * b], p[2 * b + 1]); if (d > far) { far = d; at = i; } } if (at) { keep[at] = 1; go.push([a, at], [at, b]); } } const o = []; for (let i = 0; i < n; i++) if (keep[i]) o.push(p[2 * i], p[2 * i + 1]); return o; };
  const pack = (p, e = 0.35) => { const o = [], t = thin(p, e); let x = 0, y = 0; for (let i = 0; i < t.length; i += 2) { const a = q(t[i]), b = q(t[i + 1]); if (i && a === x && b === y) continue; o.push(a - x, b - y); x = a; y = b; } return o; };
  const names = [], num = new Map(), name = r => { if (r.n === undefined) return -1; const n = streetName(MAP.names[r.n]); if (!n) return -1; if (!num.has(n)) { num.set(n, names.length); names.push(n); } return num.get(n); };
  const all = k => maps.flatMap(m => m[k]);
  // the family's houses aren't on the website. the game's own map has them, this one leaves them off
  const home = new Set(HOMES.LABELS.map(l => l[0])), places = [], add = o => { if (!home.has(o.n)) places.push(o); };
  const shops = GAME.places.filter(p => p.n && p.kind !== "crawl"), town = new Map(TOWNS.all.map(w => [w.id, w.t.name]));
  for (const l of WORLD.landmarks) { const s = shops.find(p => p.n === l.n && Math.hypot(p.x - l.x, p.y - l.y) < 150); add({ n: l.n, x: q(l.x), y: q(l.y), go: [Math.round(l.gx), Math.round(l.gy)], look: l.look && l.look.slice(0, 3), big: l.big ? 1 : 0, late: l.late || 0, kind: s && s.kind, town: town.get(l.town), on: l.on }); }
  for (const p of shops) if (!places.some(l => l.n === p.n && Math.hypot(l.x / Q - p.x, l.y / Q - p.y) < 150)) add({ n: p.n, x: q(p.x), y: q(p.y), go: [Math.round(p.x), Math.round(p.y)], look: (SPOTS.LOOK[p.n] || SPOTS.PAINT[p.n] || []).slice(0, 3), big: 0, late: 1, kind: p.kind, town: town.get(p.town) });
  return {
    q: Q, bounds: MAP.bounds, updates: 0, names,
    towns: [...new Set(TOWNS.all.map(w => w.t.name))].map(n => { const l = TOWNS.all.filter(w => w.t.name === n).map(w => w.near.box), mid = i => q(l.reduce((a, b) => a + b[i] + b[i + 2], 0) / l.length / 2); return { n, x: mid(0), y: mid(1) }; }),      // one town can be in two pieces
    roads: all("roads").filter(r => r.c <= 7).map(r => [r.c, Math.round(r.w * 10), name(r), pack(r.p)]),
    water: all("water").filter(w => w.k !== "wet").map(w => [...w.o, ...w.i].map(p => pack(p, 0.6))), rivers: all("rivers").filter(r => r.w >= 10).map(r => [Math.round(r.w), pack(r.p)]),
    green: all("areas").filter(a => /park|pitch|wood|cem/.test(a.k)).map(a => pack(a.p, 0.6)), lots: all("areas").filter(a => a.k === "lot").map(a => pack(a.p, 0.6)), builds: all("buildings").filter(b => !b.thin).map(b => pack(b.p, 0.5)), rails: all("rails").filter(p => p.main).map(p => pack(p)), places,
  };
}
(async () => {
  const srv = http.createServer((r, s) => { const u = path.normalize(decodeURIComponent(r.url.split("?")[0])).replace(/\/$/, "/index.html"); fs.readFile(path.join(WEB, u), (e, b) => { s.writeHead(e ? 404 : 200, { "content-type": TYPES[path.extname(u)] || "application/octet-stream" }); s.end(b); }); }).listen(0), browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await browser.newPage(); p.setDefaultTimeout(300000); const broke = []; p.on("pageerror", e => broke.push(e.message)); await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.addInitScript(setup);
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 }); const m = await p.evaluate(write), want = await p.evaluate(() => TOWNS.all.length), got = await p.evaluate(() => TOWNS.here.size); await browser.close(); srv.close();
  m.updates = (fs.readFileSync(path.join(WEB, "changelog.md"), "utf8").match(/^- /gm) || []).length;
  // half a map is worse than yesterday's. anything missing and nothing gets written
  const thin = Object.entries({ roads: 1000, builds: 1000, places: 30, names: 200, water: 1 }).filter(([k, n]) => m[k].length < n).map(([k]) => k); if (broke.length || got !== want || thin.length) { console.error("not writing that. " + [...broke, got !== want && `${got} of ${want} towns showed up`, thin.length && "not enough " + thin.join(", ")].filter(Boolean).join("; ")); process.exit(1); }
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(m)); console.log(`${OUT}: ${m.roads.length} roads, ${m.builds.length} buildings, ${m.places.length} places, ${got} towns, ${Math.round(fs.statSync(OUT).size / 1024)} kb`);
})().catch(e => { console.error(e); process.exit(1); });
