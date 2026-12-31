// do people get tired of waiting? opens the real game, nothing drawn: jams, you standing in the road, all four kinds of drivers, and who gets run over. about a minute.
// node tools/madcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = process.env.WEB || path.join(__dirname, "../web");
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp", ".wasm": "application/wasm" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {};
}
function run([part, x, y, on]) {
  const step = s => __k.step(Math.round(s * 60)), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y); R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; HUD.update = () => {}; if (PICK.on) PICK.close(); MAIN.play(); step(1); env.camMode = 2; MAIN.warp(x, y); step(1);
  if (car !== player) { const v = car; GAME.leave(true); v.x += 14; v.y += 16; } player.x = x + (on ? 0 : 12); player.y = y + (on ? 0 : 12);
  if (part === "street") {      // a minute of regular traffic
    const wait = new Map(), out = { long: 0, sat: 0, n: 0, by: 0, kinds: {}, went: {}, curb: 0, rig: 0, rigs: 0 }, met = new Set(), went = new Set(), up = new Set(), close = new Set();
    for (let k = 0; k < 220; k++) {
      step(0.25); player.hp = 100; if (on) { player.x = x; player.y = y; player.down = 0; } for (const c of cars) {
        if (c.mode !== "lane") continue; const kind = c.nuts || (c.call ? "siren" : "normal"); if (!met.has(c.id)) { met.add(c.id); out.kinds[kind] = (out.kinds[kind] || 0) + 1; } if (c.call) { out.rigs++; if (c.v > 0.5) out.rig++; }
        if (c.around && !went.has(c.id + "," + c.around.id)) { went.add(c.id + "," + c.around.id); out.went[kind] = (out.went[kind] || 0) + 1; }
        if (c.around && !up.has(c.id)) { const n = nearestRoad(c.x, c.y, 30, false, 6), s = n && n.s; if (s && !s.r.z && Math.sqrt(segDist2(c.x, c.y, s.ax, s.ay, s.bx, s.by)) > s.r.w / 2 - c.wid / 2 + 0.3) { up.add(c.id); out.curb++; } }
        const d = D(c, player); if (d < 12) close.add(c.id); else if (d > 30 && close.delete(c.id)) out.by++; if (d > 70) continue; const t = c.v < 0.3 ? (wait.get(c.id) || 0) + 0.25 : 0; wait.set(c.id, t); out.long = Math.max(out.long, t); out.n++; if (t > 8) out.sat++;
      } } return out;
  }
  // three people standing in the lane and here comes one of each
  const out = {}; for (const kind of ["normal", "late", "max", "gta", "ambulance", "firetruck"]) {
    let hit = 0, n = 0; for (let t = 0; t < 4; t++) {
      for (const l of [cars, people]) for (let i = l.length - 1; i >= 0; i--) if (l[i] !== car) l.splice(i, 1); env.trafficMul = 0; const q = nearestRoad(x, y, 60, false, 6).s, L = Math.hypot(q.bx - q.ax, q.by - q.ay), rig = kind === "ambulance" || kind === "firetruck", a = makeVehicle(rig ? kind : "sedan", 0, 0, 0, { mode: "lane", driver: 1, temper: 0.5, ...(rig ? { siren: 1, call: 1 } : kind === "normal" ? {} : { nuts: kind }) });
      NPC.send(a, q.r, q.i, 1, 4); cars.push(a); step(0.3); const ps = [-1.3, 0, 1.3].map(w => makePerson(a.x + Math.sin(a.a) * 26 + Math.cos(a.a) * w, a.y - Math.cos(a.a) * 26 + Math.sin(a.a) * w, { walk: 1, r: q.r, i: q.i, d: 1, s: Math.min(L - 1, 30), side: 1, rest: 999 })); people.push(...ps); player.x = x + 30; player.y = y + 30; step(7); n++; if (ps.some(p => p.down)) hit++;
    } out[kind] = [hit, n]; } env.trafficMul = 1; return out;
}
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(d); }); }); await new Promise(r => srv.listen(0, r)); const errs = [];
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), one = async a => { const p = await b.newPage({ viewport: { width: 800, height: 400 } }); p.setDefaultTimeout(240000); p.on("pageerror", e => errs.push(e.message)); await p.addInitScript(setup); await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden && window.RESCUE, null, { polling: 200 }); const r = await p.evaluate(run, a); await p.close(); return r; };
  // the corner where ryan got stuck, downtown, and two streets with you standing in them
  const [jam, town, road, wide, hit] = await Promise.all([["street", 709, 555], ["street", 60, 190], ["street", 505.1, 747, 1], ["street", -2479.7, -429.8, 1], ["hit", 505.1, 747]].map(one)), all = [jam, town, road, wide], sum = (k, n) => all.reduce((s, o) => s + (o[k][n] || 0), 0);
  let bad = 0; const say = (w, ok, more) => { if (!ok) bad++; console.log(`${ok ? "ok  " : "BAD "}  ${w}  (${more})`); }, kinds = Object.fromEntries(["normal", "phone", "lost", "late", "max", "gta"].map(k => [k, sum("kinds", k)])), many = Object.values(kinds).reduce((a, b) => a + b, 0);
  for (const [w, o] of [["college and main keeps moving", jam], ["so does downtown", town]]) say(w, o.sat / o.n < 0.25, `${Math.round(o.sat / o.n * 100)}% of them had been sitting over 8 s, ${o.long} s at the most`); say("they go around you", road.long < 15 && wide.long < 15 && road.by + wide.by > 5, `${road.by + wide.by} got by, ${Math.max(road.long, wide.long)} s at the most`);
  say("sirens keep moving", all.reduce((s, o) => s + o.rig, 0) / all.reduce((s, o) => s + o.rigs, 0) > 0.6, `${Math.round(all.reduce((s, o) => s + o.rig, 0) / all.reduce((s, o) => s + o.rigs, 0) * 100)}% of the time`);
  const fast = (kinds.late + kinds.max + kinds.gta) / many; say("plenty of speeders, some slowpokes", fast > 0.25 && fast < 0.55 && kinds.lost / many > 0.03 && kinds.normal / many > 0.3, `${Math.round(fast * 100)}% speeding`); say("all four kinds, fewer the worse they are", kinds.late > kinds.max && kinds.late > kinds.gta && kinds.max > 0 && kinds.gta > 0, Object.entries(kinds).map(([k, n]) => `${k} ${n}`).join(", ")); say("they go around each other", sum("went", "max") + sum("went", "gta") > 3, `mad max ${sum("went", "max")}, gta ${sum("went", "gta")}, asshole ${sum("went", "late")}, everybody else ${sum("went", "normal")}`); say("and up over the curb", all.some(o => o.curb), `${all.reduce((s, o) => s + o.curb, 0)}`);
  for (const k of ["gta", "ambulance", "firetruck"]) say(`${k} runs people over`, hit[k][0] >= 3, `${hit[k][0]} of ${hit[k][1]}`); for (const k of ["normal", "late", "max"]) say(`${k} doesn't`, !hit[k][0], `${hit[k][0]} of ${hit[k][1]}`); say("no errors", !errs.length, errs[0] || "none");
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
