// what does traffic do when you leave your car in the road? parks one across the street in a bunch of spots, stands there, and watches.
// node tools/blockcheck.js [seconds] [seed]
// it keeps sending cars at yours from both ends, so every spot gets a crowd. spots run side by side, about a minute for the lot.
// "through" is cars that ended up inside yours, and it has to be 0. "turned" went back the way they came, "around" squeezed by, "longest wait" is one car not moving at all, "sitting" is how much of the time the ones up close had been still for over 3 seconds.
const fs = require("fs"), os = require("os"), path = require("path"), vm = require("vm"), { fork } = require("child_process"), web = path.join(__dirname, "../web"), nums = process.argv.slice(2).filter(a => +a), secs = +(nums[0] || 90); let seed = +(nums[1] || 1);
const el = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? () => [][Symbol.iterator]() : el(), apply: () => el(), set: () => true });
const M = Object.create(Math); for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k]; M.random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const box = { console, performance, Math: M, addEventListener() {}, localStorage: { getItem: () => null, setItem() {} }, navigator: {}, document: el(), location: { search: "", hash: "" }, matchMedia: () => ({ matches: false }), innerWidth: 1400, innerHeight: 900, THREE: el(), GAME: { eject() {} }, SFX: el(), R3: el(), HUD: el(), WORLD: { near: () => [] }, UNDER: { k: 0, up: () => 0 } };
box.GUESTS = { cast: p => p }; box.RANGE = { on: false, under: () => false }; box.window = box.self = box; vm.createContext(box); const run = (s, f) => vm.runInContext(s, box, { filename: f }), load = f => run(fs.readFileSync(path.join(web, f), "utf8"), f);
["names.js", "core.js", "models.js"].forEach(load); run("let camX = 0, camY = 0, scale = 5, camYaw = 0, car = {}, player = {}; const env = { hour: 14, rain: 0, camMode: 0 };"); ["bump.js", "works.js", "near.js", "traffic.js", "npc.js"].forEach(load);
box.__m = require("./towns.js")(web, box); run("NEAR").wake(fs.readFileSync(path.join(web, "logic.wasm"))); run("prepare(__m); for (const f of hooks.ready) f();");
const dt = 1 / 60, roads = run("MAP.roads"), names = run("MAP.names"), mid = (r, f = 0.5) => { const n = r.p.length / 2 - 1; let L = 0; for (let i = 0; i < n; i++) L += Math.hypot(r.p[2 * i + 2] - r.p[2 * i], r.p[2 * i + 3] - r.p[2 * i + 1]); let t = L * f; for (let i = 0; ; i++) { const dx = r.p[2 * i + 2] - r.p[2 * i], dy = r.p[2 * i + 3] - r.p[2 * i + 1], l = Math.hypot(dx, dy); if (t <= l || i === n - 1) return { x: r.p[2 * i] + dx * t / l, y: r.p[2 * i + 1] + dy * t / l, a: Math.atan2(dx, -dy), r, L }; t -= l; } };
// a street with houses, a two lane, a big one, each picked the same way every time. then where ryan parked
const spots = []; { const bend = roads.filter(r => names[r.n] === "Breaking Bend")[0]; spots.push(["dead end", mid(bend, 0.97), Math.PI / 2], ["dead end, mouth", mid(bend, 0.3), Math.PI / 2]); const e = mid(bend, 1); for (const [k, f, l, t] of [[2, -7, 3, 0.8], [3, -2, 3, 1.4], [4, -1, -3, 2.4], [5, -9, -1.5, 2.9]]) spots.push(["dead end " + k, { ...e, x: e.x + Math.sin(e.a) * f + Math.cos(e.a) * l, y: e.y - Math.cos(e.a) * f + Math.sin(e.a) * l }, t]); }
for (const [name, ok] of [["back street", r => r.c === 6 && !r.o], ["two lane", r => r.c >= 3 && r.c <= 5 && !r.o && r.w < 11], ["big road", r => r.c <= 4 && !r.o && r.w >= 13], ["one way", r => r.c >= 3 && r.c <= 5 && r.o]]) { const l = roads.filter(r => ok(r) && !(r.z && r.z.some(z => z))).map(r => mid(r)).filter(q => q.L > 90).sort((a, b) => b.L - a.L); for (const k of [0, Math.min(3, l.length - 1)]) if (l[k] && (k || !spots.some(s => s[1] === l[k]))) { const q = l[k], o = q.r.w / 5; spots.push([name + (k ? " 2" : ""), { ...q, x: q.x + Math.cos(q.a) * o, y: q.y + Math.sin(q.a) * o }, k ? 0.5 : Math.PI / 2]); } }
// somebody comes down the road at you. 45 meters back, or from the end of it if that's closer
function send(q, d) {
  const r = q.r, n = r.p.length / 2 - 1; if (r.o) d = 1; let i = 0, b = 1e9; for (let j = 0; j < n; j++) { const e = run(`segDist2(${q.x}, ${q.y}, ${[0, 1, 2, 3].map(o => r.p[2 * j + o])})`); if (e < b) { b = e; i = j; } }
  let at = d > 0 ? i : i + 1, back = 45, t = 0; for (let L = Math.hypot(q.x - r.p[2 * at], q.y - r.p[2 * at + 1]); ; ) { if (back <= L) { t = L - back; break; } back -= L; if (at - d < 0 || at - d > n) break; at -= d; L = Math.hypot(r.p[2 * at] - r.p[2 * at + 2 * d], r.p[2 * at + 1] - r.p[2 * at + 1 + 2 * d]); }
  Object.assign(box, { r_: r, i_: at, d_: d, t_: t }); run("{ const a = makeVehicle(['sedan', 'suv', 'pickup', 'compact', 'van'][Math.floor(Math.random() * 5)], 0, 0, 0, { mode: 'lane', driver: 1, temper: Math.random() }); NPC.send(a, r_, i_, d_, t_); if (!cars.some(o => Math.hypot(o.x - a.x, o.y - a.y) < 9)) cars.push(a); }");
}
const only = process.env.SPOT; if (only === undefined) {      // one process a spot, as many at once as there are cores
  let next = 0, bad = 0; const out = [], go = () => { const i = next++; if (i >= spots.length) return; const p = fork(__filename, process.argv.slice(2), { env: { ...process.env, SPOT: i }, silent: true }); out[i] = ""; p.stdout.on("data", d => out[i] += d); p.stderr.on("data", d => out[i] += d); p.on("close", c => { bad |= c; go(); if (!--left) { console.log(out.join("").trimEnd()); process.exitCode = bad; } }); }; let left = spots.length; for (let i = 0; i < Math.max(1, os.cpus().length); i++) go(); return;
}
let bad = 0;
for (const [name, q, turn] of [spots[+only]]) {
  box.q_ = { ...q, a: q.a + turn }; run("cars.length = people.length = 0; car = player = Object.assign(makePerson(0, 0), { x: q_.x + 9, y: q_.y + 9 }); camX = q_.x; camY = q_.y; mine_ = makeVehicle('ratrod', q_.x, q_.y, q_.a, { mode: 'free', keep: 1 }); cars.push(mine_); NPC.warm();");
  const cars = run("cars"), mine = box.mine_, B = run("BUMP"), thru = new Set(), back = new Set(), round = new Set(), wait = new Map(), prev = new Map(); let most = 0, worst = 0, sat = 0, all = 0, jump = 0;
  for (let k = 0; k < secs * 60; k++) {
    for (const c of cars) prev.set(c, [c.x, c.y]); if (k % 300 === 0) send(q, k % 600 ? 1 : -1); run(`NPC.step(${dt})`); if (k < 60) continue; const mb = B.carBox(mine);
    for (const c of cars) {
      if (c === mine || c.parked) continue; const d = Math.hypot(c.x - mine.x, c.y - mine.y); if (d > 40) { wait.delete(c.id); continue; } const h = d < 12 && B.over(B.carBox(c), mb); if (h && h[2] > 0.15) { thru.add(c.id); worst = Math.max(worst, h[2]); } if (c.flip) back.add(c.id); if (c.around === mine) round.add(c.id);
      const p = prev.get(c); if (p) jump = Math.max(jump, Math.hypot(c.x - p[0], c.y - p[1]) / dt); const w = Math.hypot(c.vx, c.vy) < 0.2 && d < 25 ? (wait.get(c.id) || 0) + dt : 0; wait.set(c.id, w); if (d < 14) { all++; if (w > 3) sat++; } most = Math.max(most, w);
    }
  }
  bad += thru.size; console.log(name.padEnd(16), "through", String(thru.size).padEnd(3), "worst", worst.toFixed(1) + " m,", "turned", back.size, "around", round.size, "longest wait", most.toFixed(0) + " s, sitting", (sat / all * 100 || 0).toFixed(0) + "%", process.argv.includes("-v") ? `${q.x.toFixed(0)},${q.y.toFixed(0)} w${q.r.w} fastest ${jump.toFixed(0)}` : "");
}
process.exitCode = bad ? 1 : 0;
