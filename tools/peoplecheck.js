// do people walk through each other? opens the real game, stands around on the busy corners downtown and watches everybody for a couple of minutes each,
// then looks for anybody walking in place against a fence, packs a corner, squeezes a crowd past a parked van and sends two people at each other head on.
// node tools/peoplecheck.js, or with a number after it for different dice
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = process.env.WEB || path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(SEED) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = SEED; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", "{}");
}
// what: a number stands on that corner, a word is one of the setups
async function run(what) {
  const out = [], say = (w, ok, more = "") => out.push([w, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)), IN = 0.4;      // two people whose middles are closer than this are inside each other
  const real = R3.frame; R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.forced = "clear"; env.rain = 0; MAIN.play(); step(1); env.hour = 14; env.frozen = 1;
  const go = (x, y) => { if (car !== player) GAME.leave(true); Object.assign(player, { x, y, z: 0, vx: 0, vy: 0 }); camX = x; camY = y; NPC.warm(); };
  const up = () => people.filter(p => p !== player && !p.down && !p.hidden && !p.gone && !p.aboard && Math.hypot(p.x - player.x, p.y - player.y) < 110);
  // everybody's time, how much of it was spent inside somebody, the biggest pile, how far they got
  function watch(secs, who = up) {
    let time = 0, in_ = 0, pile = 0, jump = 0, moved = 0, wall = 0, road = 0; const last = new Map(), since = new Map(); let longest = 0;
    for (let i = 0; i < secs * 60; i++) {
      __k.step(1); const l = who(); for (const p of l) { const q = last.get(p); if (q) { const d = Math.hypot(p.x - q[0], p.y - q[1]); moved += d; if (d > 0.2 && p.walk) jump++; } last.set(p, [p.x, p.y]); } if (i % 6) continue;
      for (const p of l) { if (!p.walk && !p.job) continue; time += 0.1; wall += !!buildingAt(p.x, p.y) && !p.thru; let n = 0; for (const o of l) if (o !== p && Math.abs((o.z || 0) - (p.z || 0)) < 1 && Math.hypot(o.x - p.x, o.y - p.y) < IN) n++; if (n) { in_ += 0.1; pile = Math.max(pile, n + 1); const s = (since.get(p) || 0) + 0.1; since.set(p, s); longest = Math.max(longest, s); } else since.delete(p); }
    }
    return { time, in_, pct: in_ / (time || 1) * 100, pile, longest, jump, speed: moved / (time || 1), wall: wall / 10 };
  }
  const tell = w => `${w.pct.toFixed(2)}% of ${w.time.toFixed(0)} s, biggest pile ${w.pile}, longest ${w.longest.toFixed(1)} s, ${w.speed.toFixed(2)} m/s, ${w.jump} jumps, ${w.wall.toFixed(1)} s in walls`;
  if (typeof what === "number") {
    // the corners with the most going on, spread out
    const all = MAP.ctrls.map(c => ({ x: c.x, y: c.y, n: query(c.x - 90, c.y - 90, c.x + 90, c.y + 90, "buildings").filter(b => b.t === 1 || b.t === 2).length })).sort((a, b) => b.n - a.n), C = []; for (const c of all) if (C.every(q => Math.hypot(q.x - c.x, q.y - c.y) > 150)) C.push(c);
    const c = C[what]; go(c.x + 6, c.y + 6); step(2); const w = watch(60); say(`corner ${what} (${c.x | 0}, ${c.y | 0}): nobody's inside anybody`, w.pct < 0.5 && w.longest < 1, tell(w)); say(`corner ${what}: and they still get places`, w.speed > 0.5 && w.jump < 9, `${w.speed.toFixed(2)} m/s, ${w.jump} jumps`); return out;
  }
  if (what === "stuck" || what === "fence") {      // ryan saw somebody walk in place against the fence next to sitty hall. that's fence, stuck is downtown
    let at = [60, 250], up_ = 0; const still = R3.frame; if (what === "fence") { at = [-2688, -4030]; R3.frame = real; go(...at); TOWNS.bring(...at).then(() => up_ = 1); for (let i = 0; i < 900 && !up_; i++) { __k.step(1); await new Promise(f => setTimeout(f, 15)); } R3.frame = still; say("slumbertown showed up", up_); } NPC.density = 2;
    let worst = 0, where = "", seen = 0; for (const [u, v] of [[-25, -25], [25, 25], [25, -25]]) { go(at[0] + u, at[1] + v); const M = new Map(); for (let k = 0; k < 60 * 45; k++) { __k.step(1); if (k % 15) continue; for (const p of people) { if (p === player || p.down || !(p.walk || p.job)) continue; if (p.standing || p.amp < 0.3) { M.delete(p); continue; } seen++; const q = M.get(p); if (!q || Math.hypot(q[0] - p.x, q[1] - p.y) > 1.2) { M.set(p, [p.x, p.y, k]); continue; } const t = (k - q[2]) / 60; if (t > worst) { worst = t; where = `${p.job || "walking"} at ${p.x.toFixed(0)}, ${p.y.toFixed(0)}`; } } } }
    say(`${what === "fence" ? "sitty hall" : "downtown"}: nobody walks in place for long`, seen > 500 && worst < 15, `${worst.toFixed(1)} s at the most, ${where}`); return out;
  }
  // somewhere plain to put people: a long straight street with a sidewalk, no traffic
  env.trafficMul = 0; const c = MAP.ctrls.map(c => ({ x: c.x, y: c.y, n: query(c.x - 90, c.y - 90, c.x + 90, c.y + 90, "buildings").filter(b => b.t === 1 || b.t === 2).length })).sort((a, b) => b.n - a.n)[0]; go(c.x + 6, c.y + 6); step(2);
  const s = query(c.x - 120, c.y - 120, c.x + 120, c.y + 120, "segs").filter(s => s.r.c >= 2 && s.r.c <= 4 && !s.r.z && walkW(s.r)).map(s => ({ s, L: Math.hypot(s.bx - s.ax, s.by - s.ay) })).sort((a, b) => b.L - a.L)[0].s;
  const L = Math.hypot(s.bx - s.ax, s.by - s.ay), clean = () => { for (let i = people.length - 1; i >= 0; i--) if (people[i] !== player) people.splice(i, 1); }, put = (t, d, side = 1, o = {}) => { const p = makePerson(0, 0, { walk: 1, r: s.r, i: d > 0 ? s.i : s.i + 1, d, side: side * d, s: d > 0 ? t : L - t, speed: 1.4, ...o }), fx = (s.bx - s.ax) / L, fy = (s.by - s.ay) / L, off = side * (s.r.w / 2 + 1.3); p.x = s.ax + fx * t - fy * off; p.y = s.ay + fy * t + fx * off; p.a = Math.atan2(fx * d, -fy * d); people.push(p); return p; };
  go((s.ax + s.bx) / 2, (s.ay + s.by) / 2); step(1); clean();
  if (what === "two") { const a = put(L / 2 - 6, 1), b = put(L / 2 + 6, -1), ax = a.x, ay = a.y; let min = 9; for (let i = 0; i < 60 * 9; i++) { __k.step(1); min = Math.min(min, Math.hypot(a.x - b.x, a.y - b.y)); } say("two people head on go around each other", min > 0.5, min.toFixed(2) + " m apart at the closest"); say("and keep going", Math.hypot(a.x - ax, a.y - ay) > 9, Math.hypot(a.x - ax, a.y - ay).toFixed(1) + " m"); }
  if (what === "slow") for (const [name, la, lb, dog] of [["same spot on the walk", 0.3, 0.3], ["a little left", 0.1, 0.5], ["a little right", 0.5, 0.1], ["with a dog", 0.3, 0, 1]]) {
    clean(); const a = put(L / 2 - 6, 1, 1, { speed: 1.8, lane: la }), b = put(L / 2 - 3, 1, 1, { speed: 0.9, lane: lb, ...(dog ? { dog: { roll: 0.4 } } : {}) }), t = () => ((a.x - b.x) * (s.bx - s.ax) + (a.y - b.y) * (s.by - s.ay)) / L; let min = 9;
    for (let i = 0; i < 60 * 9; i++) { __k.step(1); min = Math.min(min, Math.hypot(a.x - b.x, a.y - b.y)); } say(`somebody fast gets by somebody slow, ${name}`, min > 0.48 && t() > 0.5, `${min.toFixed(2)} m apart, ends up ${t().toFixed(1)} m ahead`);
  }
  if (what === "stack") { const l = []; for (let i = 0; i < 9; i++) l.push(put(L / 2, i % 2 ? 1 : -1)); step(3); let min = 9; for (const a of l) for (const b of l) if (a !== b) min = Math.min(min, Math.hypot(a.x - b.x, a.y - b.y)); say("nine people in the exact same spot come apart", min > 0.42, min.toFixed(2) + " m"); }
  if (what === "van") {      // the picture that started this. a van on the walk, and everybody going both ways past it
    const off = s.r.w / 2 + 1.3, fx = (s.bx - s.ax) / L, fy = (s.by - s.ay) / L, v = makeVehicle("stepvan", s.ax + fx * L / 2 - fy * off, s.ay + fy * L / 2 + fx * off, Math.atan2(fx, -fy), { parked: {}, keep: 1 }); cars.push(v); const l = []; for (let i = 0; i < 6; i++) { l.push(put(L / 2 - 8 - i * 0.9, 1)); l.push(put(L / 2 + 8 + i * 0.9, -1)); }
    const at0 = l.map(p => [p.x, p.y]), w = watch(25, () => l.filter(p => people.includes(p))); say("a crowd squeezes past a van", w.pct < 1 && w.longest < 1, tell(w)); const far = l.filter((p, i) => Math.hypot(p.x - at0[i][0], p.y - at0[i][1]) > 12).length; say("and most of them make it", far > 8, far + " of 12");
  }
  if (what === "corner") {      // everybody shows up at the same light
    NPC.density = 3; env.trafficMul = 1; go(c.x + 6, c.y + 6); step(2); const w = watch(45); say("a corner with three times the people", w.pct < 1 && w.longest < 1.5, tell(w)); }
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set();
  const one = async what => {
    const c = await browser.newContext(), p = await c.newPage(); p.setDefaultTimeout(300000); p.on("pageerror", e => broke.add(e.message));
    await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup, +process.argv[2] || 1); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 });
    const o = await p.evaluate(run, what); await c.close(); return o;
  };
  const jobs = [0, 1, 2, 3, "corner", "fence", "stuck", "two", "slow", "stack", "van"], all = jobs.map(() => []); let k = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (k < jobs.length) { const i = k++; all[i] = await one(jobs[i]); } })); await browser.close(); srv.close();      // four at a time
  for (const l of all) for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`);
  for (const e of broke) console.log("error in the game: " + e); process.exit(all.flat().every(r => r[1]) && !broke.size ? 0 : 1);
})();
