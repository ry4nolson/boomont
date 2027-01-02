// can you see into a bridge from under it? goes all over town, stands under everything that's off the ground, looks around, and counts any concrete or road it sees from the inside.
// node tools/bellycheck.js [web folder]
// needs: npm install --no-save playwright three@0.158.0. about a minute and a quarter. slivers under half a percent of the picture don't count, there's always a few way off by the horizon
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.resolve(process.argv[2] || path.join(__dirname, "../web"));
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp", ".wasm": "application/wasm" }, PARTS = 3;
function setup() {      // same dice every time, frames stepped by hand
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
}
async function run([part, parts]) {
  R3.frame = () => {}; const W = 192, H = 96, rt = new THREE.WebGLRenderTarget(W, H), cam = new THREE.PerspectiveCamera(75, W / H, 0.1, 400), px = new Uint8Array(W * H * 4), R = R3.renderer, sc = new THREE.Scene();
  // two pictures of how far off everything is, one with the insides and one without, the way the game draws it. an inside with nothing right behind it is a hole. (a ledge sticking out of a wall is fine, the wall's behind it)
  const look = side => new THREE.ShaderMaterial({ side, vertexShader: "varying vec3 v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); v = p.xyz; gl_Position = projectionMatrix * p; }", fragmentShader: "varying vec3 v; void main() { gl_FragColor = vec4(gl_FrontFacing ? 0. : 1., min(1., length(v) / 255.), 0., 1.); }" }), both = look(THREE.DoubleSide), game = look(THREE.FrontSide), far = new Uint8Array(W * H * 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), both); floor.position.y = -0.03;
  // somewhere to stand: on the ground, out from under any wall of dirt, with something overhead or right next to you
  const open = (x, y) => !groundAt(x, y, 0).wall && groundAt(x, y, 0).z < 0.6 && !query(x - 1, y - 1, x + 1, y + 1, "segs").some(s => s.r.c <= 7 && Math.max(s.az, s.bz) > 0.3 && Math.min(s.az, s.bz) <= 4.6 && segDist2(x, y, s.ax, s.ay, s.bx, s.by) < (s.r.w / 2 + walkW(s.r) + 1) ** 2), spots = new Map();
  const add = (x, y) => { const k = Math.round(x / 14) + "," + Math.round(y / 14); if (!spots.has(k) && open(x, y)) spots.set(k, [x, y]); };
  const end = [], mid = []; for (const r of MAP.roads) { if (!r.z || r.c > 7) continue; for (let i = 0; i + 1 < r.z.length; i++) { if (Math.min(r.z[i], r.z[i + 1]) <= 4.6) continue; const [ax, ay, bx, by] = r.p.slice(2 * i, 2 * i + 4), L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L;
    for (const [j, d] of [[i - 1, 1], [i + 1, -1]]) if (j >= 0 && j < r.z.length - 1 && Math.min(r.z[j], r.z[j + 1]) <= 4.6) end.push([(d > 0 ? ax : bx) + ux * d * 11 - uy * 1.5, (d > 0 ? ay : by) + uy * d * 11 + ux * 1.5]); const o = Math.max(1.5, r.w * 0.15); mid.push([(ax + bx) / 2 - uy * o, (ay + by) / 2 + ux * o], [(ax + bx) / 2 - uy * (r.w / 2 + 8), (ay + by) / 2 + ux * (r.w / 2 + 8)]); } }
  for (const q of end) add(...q); const n = spots.size; mid.forEach((q, i) => { if (i % 9 === 0) add(...q); });
  const all = [...spots.values()].sort((a, b) => Math.floor(a[0] / 400) - Math.floor(b[0] / 400) || a[1] - b[1]), mine = all.slice(Math.floor(all.length * part / parts), Math.floor(all.length * (part + 1) / parts)), bad = [];
  for (const [x, y] of mine) {
    for (let k = 0; k < 400 && WORLD.stream(x, y, 90, 200) > 0; k++); const l = R3.scene.children.filter(m => m.isMesh && /^(asphalt|concrete|bank|dirt)/.test(m.name)); sc.clear(); for (const m of l) { const q = new THREE.Mesh(m.geometry, both); q.matrixAutoUpdate = false; sc.add(q); } floor.position.x = x; floor.position.z = y; sc.add(floor);
    let red = 0, way = 0; cam.position.set(x, groundAt(x, y, 0).z + 1.6, y); for (let a = 0; a < 4; a++) { const t = a * Math.PI / 2 + 0.3; cam.lookAt(x + Math.cos(t), cam.position.y + 0.25, y + Math.sin(t)); for (const [m, to] of [[both, px], [game, far]]) { sc.overrideMaterial = m; R.setRenderTarget(rt); R.setClearColor(0x00ff00, 1); R.clear(); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, W, H, to); } let c = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 128 && far[i + 1] - px[i + 1] > 3) c += px[i + 1] < 2 ? 1e6 : 1; if (c > W * H * 0.25) { red = 0; break; }      // that's not a hole, that's standing inside of a leg or a wall
      if (c > red) { red = c; way = t; } }
    R.setRenderTarget(null); if (red > W * H * 0.006) bad.push([Math.round(x), Math.round(y), +(red / W / H * 100).toFixed(2), +way.toFixed(2)]);
  }
  return { n: mine.length, bad };
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set();
  const all = await Promise.all(Array.from({ length: PARTS }, async (_, i) => { const p = await browser.newPage({ viewport: { width: 400, height: 240 } }); p.setDefaultTimeout(400000); p.on("pageerror", e => broke.add(e.message)); await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); await p.goto(`http://localhost:${srv.address().port}/`); await p.evaluate(() => { window.__p = setInterval(() => __k.step(1), 30); }); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 300 }); await p.evaluate(() => clearInterval(__p)); return p.evaluate(run, [i, PARTS]); }));
  await browser.close(); srv.close(); const bad = all.flatMap(a => a.bad).sort((a, b) => b[2] - a[2]), n = all.reduce((a, b) => a + b.n, 0);
  for (const [x, y, k, t] of bad.slice(0, 40)) console.log(`BAD   ${x}, ${y}  ${k}% of the picture is the inside of something, looking ${t}`); if (bad.length > 40) console.log(`and ${bad.length - 40} more`);
  for (const e of broke) console.log("error in the game: " + e); console.log(`${bad.length} bad of ${n} places under a bridge`); process.exit(bad.length || broke.size ? 1 : 0);
})();
