// do the spokes on a slab catch on things, and does everybody else leave room for them? opens the real game, nothing drawn. about half a minute.
// node tools/slabcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {};
}
function run() {
  const out = [], say = (what, ok, more = "") => out.push([what, !!ok, more]), step = s => __k.step(Math.round(s * 60)); R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; HUD.update = () => {}; MAIN.play(); step(1); env.trafficMul = 0;
  // a long straight piece of a wide road, with nothing on it
  const wipe = () => { for (const l of [cars, people]) for (let i = l.length - 1; i >= 0; i--) if (l[i] !== car && l[i] !== player) l.splice(i, 1); }; let S0 = null; for (const r of MAP.roads) if (r.c > 1 && r.c < 5 && r.w > 11 && !r.z && !r._wk && !r.med) for (let i = 0; i + 3 < r.p.length && !S0; i += 2) { const [x, y, X, Y] = r.p.slice(i, i + 4), L = Math.hypot(X - x, Y - y); if (L > 75) S0 = { x, y, a: Math.atan2(X - x, -(Y - y)), L }; }
  const fx = Math.sin(S0.a), fy = -Math.cos(S0.a), at = (f, s) => ({ x: S0.x + fx * f - fy * s, y: S0.y + fy * f + fx * s }), go = (type, v) => { wipe(); if (car !== player) GAME.leave(true); wipe(); const q = at(25, 0), c = makeVehicle(type, q.x, q.y, S0.a, { keep: 1, lock: 0 }); cars.push(c); MAIN.warp(q.x, q.y); step(0.3); wipe(); if (!cars.includes(c)) cars.push(c); Object.assign(c, q, { a: S0.a }); GAME.enterNow(c); step(0.1); Object.assign(c, q, { a: S0.a, vx: fx * v, vy: fy * v, av: 0, z: 0 }); return c; };
  const cone = s => { const q = at(42, s), p = { k: "cone", ...q, z: 0, low: 0, a: 0 }; BUMP.addProp(p); return p; };
  for (const [type, s, want] of [["slab", 1.3, 1], ["slab", 1.75, 0], ["taxi", 1.35, 0]]) { go(type, 14); const p = cone(s); step(1.6); say(`${type} going by a cone ${s} m off its middle ${want ? "gets it" : "misses"}`, !!p.hit === !!want); }
  for (const [gap, want] of [[0.3, 1], [0.8, 0]]) { const c = go("slab", 12), q = at(40, (c.wid + VEH.sedan.wid) / 2 + gap), o = makeVehicle("sedan", q.x, q.y, S0.a, { keep: 1 }); cars.push(o); const hp = o.hp; step(1.8); say(`parked car ${gap} m away ${want ? "gets scratched" : "is fine"}`, hp - o.hp > 0 === !!want && hp - o.hp < 15, (hp - o.hp).toFixed(1) + " damage"); }
  { const c = go("slab", 0), P = BUMP.pokes(c)[1], p = makePerson(P.x, P.y); people.push(p); NPC.warm(); step(0.05); for (let i = 0; i < 30; i++) BUMP.around(p, p.x, p.y, 1, 1 / 60); say("nobody stands in the spokes", !BUMP.round(p.x, p.y, 0.25, P)); }
  { wipe(); GAME.leave(true); wipe(); MAIN.warp(SLAB.HOME.x + 4, SLAB.HOME.y + 9); step(2); const c = cars.find(q => q.type === "slab" && Math.hypot(q.x - SLAB.HOME.x, q.y - SLAB.HOME.y) < 1); say("one's parked by suds & duds", c); if (c) { if (car !== player) GAME.leave(true); player.x = c.x; player.y = c.y + 1.8; step(0.1); GAME.useDoor(); step(1); say("and you can take it", car === c); } }
  // how many there are, and where
  wipe(); GAME.leave(true); env.trafficMul = 1; let n = 0, all = 0, high = 0; for (const [x, y] of [[60, 190], [-650, 60], [-2190, 1000], [1000, 1000], [-1477, 2250], [-3176, -900]]) { wipe(); MAIN.warp(x, y); for (let k = 0; k < 6; k++) { wipe(); NPC.warm(); step(0.5); for (const c of cars) if (c.mode === "lane") { all++; if (c.type === "slab") { n++; if (c.r.c < 2 || c.z > 2) high++; } } } } say("some of them are out there", n / all > 0.008 && n / all < 0.05, `${n} of ${all}`); say("none on the interstate", !high);
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(d); }); }); await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: 800, height: 400 } }); p.setDefaultTimeout(240000); const errs = []; p.on("pageerror", e => errs.push(e.message)); await p.addInitScript(setup); await p.goto(`http://127.0.0.1:${srv.address().port}/`);
  await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 }); const l = await p.evaluate(run); l.push(["no errors", !errs.length, errs[0] || ""]); for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); await b.close(); srv.close(); process.exit(l.every(q => q[1]) ? 0 : 1);
})();
