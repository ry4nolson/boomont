// drives real traffic through every work zone with no browser and counts what goes wrong: cars stuck behind the barrels, driving through them, inside each other.
// also makes sure the gps line stays in the open lane. node tools/workcheck.js [seconds] [seed] [interstate, street, block or the numbers of the ones you want]. all of them takes a while
// it wants 60 seconds or more. shorter than that and nobody's made it to the end of the big ones yet
const fs = require("fs"), path = require("path"), vm = require("vm"), web = path.join(__dirname, "../web"), nums = process.argv.slice(2).filter(a => /^\d+$/.test(a)), secs = +(nums[0] || 120); let seed = +(nums[1] || 1);
const el = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? () => [][Symbol.iterator]() : el(), apply: () => el(), set: () => true });
const M = Object.create(Math); for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k]; M.random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const box = { console, performance, Math: M, addEventListener() {}, localStorage: { getItem: () => null, setItem() {} }, navigator: {}, document: el(), location: { search: "", hash: "" }, matchMedia: () => ({ matches: false }), innerWidth: 1400, innerHeight: 900, THREE: el(), GAME: { eject() {} }, SFX: el(), R3: el(), HUD: el(), WORLD: { near: () => [] }, UNDER: { k: 0, up: () => 0 } };
box.GUESTS = { cast: p => p }; box.RANGE = { on: false, under: () => false }; box.window = box.self = box; vm.createContext(box); const run = (s, f) => vm.runInContext(s, box, { filename: f }), load = f => run(fs.readFileSync(path.join(web, f), "utf8"), f);
["names.js", "core.js", "models.js"].forEach(load); run("const streetName = n => n; let camX = 0, camY = 0, scale = 5, camYaw = 0, car = {}, player = {}; const env = { hour: 14, rain: 0, camMode: 0 };"); ["bump.js", "works.js", "near.js", "traffic.js", "npc.js", "guide.js"].forEach(load);
box.__m = require("./towns.js")(web, box); run("NEAR").wake(fs.readFileSync(path.join(web, "logic.wasm"))); run("prepare(__m); for (const f of hooks.ready) f();");
const W = run("WORKS"), dt = 1 / 60; let bad = 0; if (W.ZONES.length < 5) { console.log("only found", W.ZONES.length, "zones"); bad++; }
const only = process.argv.slice(2).filter(a => !/^\d+$/.test(a)), kind = z => z.fast ? "interstate" : z.n ? "street" : "block";
if (!only.length || W.ZONES.some(z => kind(z) === only[0])) {      // a process per core, a handful of zones each
  const todo = W.ZONES.filter(z => !only.length || kind(z) === only[0]).map(z => z.id), all = todo.length; let left = 0;
  const next = () => { const ids = todo.splice(0, 4); if (!ids.length) return; left++; require("child_process").execFile(process.execPath, [__filename, String(secs), String(+(nums[1] || 1)), ...ids], (e, out, err) => { process.stdout.write(out || err); if (e) bad++; next(); if (!--left) { console.log(all, "work zones,", bad ? "some of them bad" : "all ok"); process.exitCode = bad ? 1 : 0; } }); }; for (let i = Math.max(1, require("os").cpus().length); i--;) next();
} else for (const z of W.ZONES) {
  if (!only.includes(z.id)) continue; seed = +(nums[1] || 1);
  // watch from where they have to get over. barrels are only counted, nothing gets knocked down in here
  const c = W.at(z, z.a + 10, 0); box.X = c.x; box.Y = c.y; run("car = player = Object.assign(makePerson(0, 0), { x: X + 9999, y: Y + 9999 }); camX = X; camY = Y; cars.length = people.length = 0; NPC.warm();");
  const cars = run("cars"), rows = z.items.filter(i => i.k === "wbarrel" || i.k === "cone"), was = new Map(), clip = new Set(), hits = new Set(), through = new Set(), closed = new Set(); let stuck = 0, worst = 0, sum = 0, n = 0;
  for (let k = 0; k < secs * 60; k++) {
    run(`NPC.step(${dt})`); if (k < 60) continue; for (const a of cars) {
      if (a.mode !== "lane" || a.r !== z.r || a.d !== z.d) continue; const u = W.along(z.r, z.d, a.x, a.y); if (u < z.a - 90 || u > z.c) continue; n++; sum += a.v; const p = was.get(a.id) || was.set(a.id, { t: 0, in: u < z.a }).get(a.id); p.t = a.v < 0.3 ? p.t + dt : 0; worst = Math.max(worst, p.t); if (p.t > 45 && !p.f) { p.f = 1; stuck++; } if (p.in && u > Math.min(z.c - 8, z.b + 60)) through.add(a.id);
      if (k % 6) continue; const fx = Math.sin(a.a), fy = -Math.cos(a.a); for (const q of rows) { const dx = q.x - a.x, dy = q.y - a.y; if (Math.abs(dx * fx + dy * fy) < a.len / 2 && Math.abs(dy * fx - dx * fy) < a.wid / 2 + 0.2) clip.add(a.id); }
      if (u > z.b + 5) { const m = W.at(z, u, 0), off = (a.x - m.x) * Math.cos(m.a) + (a.y - m.y) * Math.sin(m.a); if (z.side * (off - z.line) > 0.5) closed.add(a.id); }
      for (const b of cars) if (b.id > a.id && !b.parked && Math.abs(b.z - a.z) < 2 && Math.hypot(b.x - a.x, b.y - a.y) < (a.wid + b.wid) * 0.45) hits.add(a.id + "-" + b.id);
    }
  }
  // the gps, all the way down this road
  const p = z.r.p, pts = []; for (let i = 0; i < p.length; i += 2) pts.push([p[i], p[i + 1]]); if (z.d < 0) pts.reverse(); box.__r = pts; box.__s = W.at(z, 0.5, 0); run("car.x = __s.x; car.y = __s.y;"); const g = run("GUIDE.build(__r)"); let over = g ? 0 : 1; if (g) for (let i = 0; i < g.n; i++) for (const q of rows) if (Math.hypot(q.x - g.x[i], q.y - g.y[i]) < 1.3) { over++; break; }
  const wrong = stuck || closed.size > Math.max(1, through.size * 0.05) || clip.size > Math.max(1, through.size * 0.1) || over || hits.size || !through.size && worst > 20; bad += wrong ? 1 : 0;
  console.log((wrong ? "bad  " : "ok   ") + kind(z).padEnd(10), z.id.padEnd(13), "made it through", through.size, "average", (sum / (n || 1) * 2.237).toFixed(0), "mph, longest wait", worst.toFixed(0) + "s, stuck", stuck, "clipped a barrel", clip.size, "behind the barrels", closed.size, "inside each other", hits.size, "gps over a barrel", over);
}
if (bad && only.length) process.exitCode = 1;
