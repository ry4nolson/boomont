// runs the real traffic with no browser and counts what looks wrong: cars turning on a dime, sliding sideways, inside each other, or stuck.
// node tools/trafficcheck.js [seconds] [seed] [--town lumberton]
// it loads the game's own files, so it drives the same roads by the same rules the game does. about a minute for 60 seconds.
const fs = require("fs"), path = require("path"), vm = require("vm"), web = path.join(__dirname, "../web"), nums = process.argv.slice(2).filter(a => +a), secs = +(nums[0] || 60); let seed = +(nums[1] || 1);
const el = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? () => [][Symbol.iterator]() : el(), apply: () => el(), set: () => true });
const M = Object.create(Math); for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k]; M.random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const box = { console, performance, Math: M, addEventListener() {}, localStorage: { getItem: () => null, setItem() {} }, navigator: {}, document: el(), location: { search: "", hash: "" }, matchMedia: () => ({ matches: false }), innerWidth: 1400, innerHeight: 900, THREE: el(), GAME: { eject() {} }, SFX: el(), R3: el(), HUD: el(), WORLD: { near: () => [] }, UNDER: { k: 0, up: () => 0 } };
box.GUESTS = { cast: p => p }; box.RANGE = { on: false, under: () => false }; box.window = box.self = box; vm.createContext(box); const run = (s, f) => vm.runInContext(s, box, { filename: f }), load = f => run(fs.readFileSync(path.join(web, f), "utf8"), f);
["names.js", "core.js", "models.js"].forEach(load); run("let camX = 0, camY = 0, scale = 5, camYaw = 0, car = {}, player = {}; const env = { hour: 14, rain: 0, camMode: 0 };"); ["bump.js", "works.js", "near.js", "traffic.js", "npc.js"].filter(f => fs.existsSync(path.join(web, f))).forEach(load);
box.__m = require("./towns.js")(web, box); run("NEAR").wake(fs.readFileSync(path.join(web, "logic.wasm"))); run("prepare(__m); for (const f of hooks.ready) f();");
const PLACES = { downtown: [60, 190], "far west": [-3176, -900], "old town": [-650, 60], "west side": [-2190, 1000], "south side": [1000, 1000], south: [-369, 1880], stack: [-1477, 2250] }, dt = 1 / 60;
if (box.__t) for (const { id, near: { box: b } } of run("TOWNS.all")) { box.X = (b[0] + b[2]) / 2; box.Y = (b[1] + b[3]) / 2; const s = run("snapToRoad(X, Y)"); PLACES[id] = [s.x, s.y]; }
const ONLY = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1].split(",") : null;      // --only gropes,downtown, when you just want the one
let bad = 0;
for (const [name, [x, y]] of Object.entries(PLACES)) {
  if (ONLY && !ONLY.includes(name)) continue;
  box.X = x; box.Y = y; run("car = player = Object.assign(makePerson(0, 0), { x: X + 9999, y: Y + 9999 }); camX = X; camY = Y; cars.length = people.length = 0; NPC.warm();");
  const cars = run("cars"), was = new Map(), hits = new Set(); let n = 0, spin = 0, slide = 0, still = 0, sum = 0, stuck = 0, right = 0, two = 0, wrecks = 0, fast = 0; const odd = new Map(), swung = new Set();
  for (let k = 0; k < secs * 60; k++) {
    run(`NPC.step(${dt})`); if (k < 60) continue;
    for (const c of cars) { if (c.nuts && !odd.has(c.id)) odd.set(c.id, c.nuts); if (c.mode === "free" && !c.parked) { if (!c.was) { c.was = 1; wrecks++; } c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= 0.97; c.vy *= 0.97; } else c.was = 0; if (c.swing) swung.add(c.id); if (c.nuts === "late" && c.mode === "lane") fast = Math.max(fast, c.v); }      // no crash code in here, so a wreck just slides to a stop
    for (const c of cars) {
      if (c.mode !== "lane") { was.delete(c.id); continue; } const p = was.get(c.id), q = { x: c.x, y: c.y, a: c.a, t: 0, f: p && p.f }; was.set(c.id, q); if (!p) continue;
      const dx = c.x - p.x, dy = c.y - p.y, d = Math.hypot(dx, dy), v = d / dt, da = c.a - p.a; n++; sum += v; const R = run("NPC").route(c), l = R.legs[R.cur], w = run("NPC").lanes(l.r).length; if (w > 1 && v > 2) { two++; if (l.lane === w - 1) right++; } if (Math.abs(Math.atan2(Math.sin(da), Math.cos(da))) / dt > 1.7) spin++; const B = c.len * 0.3, bx = dx - B * (Math.sin(c.a) - Math.sin(p.a)), by = dy + B * (Math.cos(c.a) - Math.cos(p.a)); if (v > 0.5 && Math.abs(by * Math.sin(c.a) + bx * Math.cos(c.a)) / d > 0.35) slide++;      // at the back axle. the middle of a bus goes sideways in any tight turn, the back tires don't
      if (v < 0.2) { still++; q.t = p.t + dt; if (q.t > 60 && !q.f) { q.f = 1; stuck++; } }
    }
    if (k % 6 === 0) { const l = cars.filter(c => !c.parked); for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j]; if (Math.abs(a.x - b.x) > 10 || Math.abs(a.y - b.y) > 10 || Math.abs(a.z - b.z) > 2) continue; for (const e of [-0.3, 0, 0.3]) for (const f of [-0.3, 0, 0.3]) if (Math.hypot(a.x + Math.sin(a.a) * a.len * e - b.x - Math.sin(b.a) * b.len * f, a.y - Math.cos(a.a) * a.len * e - b.y + Math.cos(b.a) * b.len * f) < (a.wid + b.wid) * 0.45) hits.add(a.id + "-" + b.id); } }
  }
  bad += spin + slide + stuck; console.log(name.padEnd(11), "average", (sum / n * 2.237).toFixed(0), "mph, stopped", (still / n * 100).toFixed(0) + "%, spinning", spin, "sliding", slide, "overlapping pairs", hits.size, "stuck", stuck, "in the right lane", (right / two * 100 || 0).toFixed(0) + "%, bad drivers", odd.size, "wrecks", wrecks, "passed on the wrong side", swung.size, "fastest", (fast * 2.237).toFixed(0));
}
process.exitCode = bad ? 1 : 0;
