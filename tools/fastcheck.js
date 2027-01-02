// how fast can you go before the city can't keep up? drives the whole loop flat out with somebody a third of a second late on everything, no browser.
// node tools/fastcheck.js [kind of car, getter if you leave it out] [seconds late, 0.3] [--hands-off]
// --hands off lets go of the wheel, which is how you play on a phone half the time. that one can't touch the rail at all.
// about half a minute. exits 1 if it flies, beats itself up, or gets stuck slow somewhere.
const fs = require("fs"), path = require("path"), vm = require("vm"), args = process.argv.slice(2), web = args.find(a => a.includes("/")) || path.join(__dirname, "../web"); let seed = 1;
const el = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? () => [][Symbol.iterator]() : el(), apply: () => el(), set: () => true });
const M = Object.create(Math); for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k]; M.random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const box = { console, performance, Math: M, addEventListener() {}, localStorage: { getItem: () => null, setItem() {} }, navigator: {}, document: el(), location: { search: "", hash: "" }, matchMedia: () => ({ matches: false }), innerWidth: 1400, innerHeight: 900, THREE: el(), SFX: el(), R3: el(), HUD: el(), WRECK: el(), BIKES: el(), CREW: el(), WORLD: { near: () => [], urbanAt: () => 1, snip() {} }, UNDER: { k: 0, up: () => 0 } };
box.GUESTS = { cast: p => p }; box.RANGE = { on: false, under: () => false }; box.window = box.self = box; vm.createContext(box); const run = (s, f) => vm.runInContext(s, box, { filename: f }), load = f => run(fs.readFileSync(path.join(web, f), "utf8"), f);
["names.js", "core.js", "models.js"].forEach(load); run("var camX = 0, camY = 0, scale = 5, camYaw = 0, camBase = 0, shake = 0, zoomMul = 1, save = () => {};"); for (const [k, v] of Object.entries({ env: "{}", pad: "{ x: 0, y: 0, rx: 0, ry: 0, gas: 0, brake: 0 }", mouse: "{}", keys: "{}", look: "{}", SAVE: "{ cash: 0 }", SPOTS: "{ AT: { garage: [0, 0] } }", PLACES: "{}", LUMBER: "{}", FOLK: "{}", HOSPITAL: "{ WAKE: { x: 0, y: 0, a: 0 } }", HOOPS: "{ pace: 1 }", BRAWL: "{ own: () => false }", CROWBAR: "{}", SUIT: "{}", CORKY: "{ post() {} }", NUDGE: "{}" })) if (run(`typeof ${k}`) === "undefined") run(`var ${k} = ${v}`);
run("Object.assign(env, { hour: 14, rain: 0, wet: 0, camMode: 0, trafficMul: 0 })"); ["bump.js", "works.js", "near.js", "traffic.js", "npc.js", "dip.js", "game.js", "riders.js"].filter(f => fs.existsSync(path.join(web, f))).forEach(load); box.__m = require("./towns.js")(web, box); run("NEAR").wake(fs.readFileSync(path.join(web, "logic.wasm"))); run("prepare(__m); for (const f of hooks.ready) f();");
const plain = args.filter(a => !a.startsWith("--") && !a.includes("/")), type = plain[0] || "getter", late = +(plain[1] || 0.3), hands = args.includes("--hands-off");

// the loop is a lot of short roads. hook them end to end, once each way around
function loops() {
  const roads = run('MAP.roads.filter(r => r.x === "loop" && r.c === 0)'), from = new Map(roads.map(r => [r.p[0] + "," + r.p[1], r])), seen = new Set(), out = [];
  for (const first of roads) {
    const l = []; for (let r = first; r && !seen.has(r); r = from.get(r.p.slice(-2).join())) { seen.add(r); for (let i = 0; i < r.p.length / 2 - 1; i++) l.push([r.p[2 * i], r.p[2 * i + 1], r.z ? r.z[i] : 0]); }
    if (l.length) out.push(l);
  }
  return out.sort((a, b) => b.length - a.length).slice(0, 2);
}
const gap = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
function lap(P, dt) {
  const n = P.length, len = P.reduce((s, p, i) => s + gap(p, P[(i + 1) % n]), 0); box.at = [...P[0], Math.atan2(P[1][0] - P[0][0], P[0][1] - P[1][1])];
  const c = run(`cars.length = 0; people.length = 1; car = makeVehicle("${type}", at[0], at[1], at[3]); Object.assign(car, { z: at[2], driver: 1, mode: "player" }); player.hidden = 1; cars.push(car); car`), pad = run("pad"), hp = c.hp, seen = [], me = () => [c.x, c.y];
  const o = { t: 0, top: 0, slow: 999, sixty: 0, edge: 0, air: 0 }; let j = 0, went = 0;
  for (; o.t < 400 && went < len; o.t += dt) {
    while (gap(P[(j + 1) % n], me()) < gap(P[j], me())) j = (j + 1) % n;
    const v = Math.hypot(c.vx, c.vy); let k = j; for (let l = 0; l < 8 + v * 0.55; k = (k + 1) % n) l += gap(P[k], P[(k + 1) % n]);      // eyes down the road, farther the faster it goes
    const e = Math.atan2(P[k][0] - c.x, c.y - P[k][1]) - c.a; seen.push(Math.atan2(Math.sin(e), Math.cos(e))); const h = seen[Math.max(0, seen.length - 1 - Math.round(late / dt))];
    pad.x = hands || Math.abs(h) < 0.02 ? 0 : Math.max(-1, Math.min(1, h * 3)); pad.gas = 1; run(`camX = car.x; camY = car.y; GAME.tick(${dt})`);
    let off = 1e9; for (let q = j - 2; q <= j + 2; q++) { const A = P[(q + n) % n], B = P[(q + 1 + n) % n], dx = B[0] - A[0], dy = B[1] - A[1], u = Math.max(0, Math.min(1, ((c.x - A[0]) * dx + (c.y - A[1]) * dy) / (dx * dx + dy * dy || 1))); off = Math.min(off, Math.hypot(A[0] + dx * u - c.x, A[1] + dy * u - c.y)); }
    const now = Math.hypot(c.vx, c.vy), mph = now * 2.237; went += now * dt; o.top = Math.max(o.top, mph); if (!o.sixty && mph > 60) o.sixty = o.t; if (o.t > 15) o.slow = Math.min(o.slow, mph); if (off > 7.5) o.edge += dt; if (c.air) o.air += dt;
  }
  o.hp = c.hp / hp; o.ok = went >= len && o.air < 0.2 && o.hp > 0.85 && o.slow > o.top * (hands ? 0.8 : 0.4) && (!hands || o.edge < 0.5); return o;
}
let bad = 0; console.log(`${type}, ${hands ? "hands off the wheel" : late + " s late"}`);
loops().forEach((P, way) => { for (const fps of [30, 60, 120]) { const o = lap(P, 1 / fps); if (!o.ok) bad++; console.log(`${o.ok ? "ok  " : "BAD "}  ${way ? "the other way" : "one way      "}, ${fps} fps: ${o.t.toFixed(0)} s around, top ${o.top.toFixed(0)} mph, slowest ${o.slow.toFixed(0)}, 0 to 60 in ${o.sixty.toFixed(1)}, ${o.edge.toFixed(1)} s on the rail, ${o.air.toFixed(1)} s in the air, ${Math.round((1 - o.hp) * 100)}% beat up`); } });
process.exit(bad ? 1 : 0);
