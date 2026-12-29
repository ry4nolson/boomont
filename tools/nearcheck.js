// is the rust that says who's near who (rust/near) ever wrong? opens the real game, jams it with cars and people, and checks every single answer
// the slow way while it runs. a no that should've been a yes is somebody driving or walking through somebody. then it does the same few seconds twice,
// with the rust and without, and everybody has to end up in the exact same spot.
// node tools/nearcheck.js. run it if you touch rust/near, near.js, or how far anything in bump.js, npc.js or traffic.js looks
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = process.env.WEB || path.join(__dirname, "../web");
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // same dice every time, a clock that only moves when it's told to, nothing drawn
  let seed = 409; window.__seed = n => { seed = n; }; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); const now = performance.now.bind(performance); window.__real = now; performance.now = () => t; Date.now = () => 1.8e12 + t; window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", "{}");
}
async function run([x, y, rust, watch]) {
  const here = () => typeof NEAR !== "undefined" && NEAR.on; for (let i = 0; i < 300 && !here(); i++) await new Promise(f => setTimeout(f, 20)); if (!here()) return { bad: ["near.wasm never loaded"] };
  const off = { knows: () => false, start() {}, stop() {}, moved() {} }; NPC.quick = off; R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.forced = "clear"; env.rain = 0; const { step: go } = NPC; NPC.step = () => {}; MAIN.play();      // nobody shows up till everything's downloaded. what comes in when is different every time
  __k.step(30); env.hour = 14; env.frozen = 1;
  const at = snapToRoad(x, y);  Object.assign(player, { x: at.x + 6, y: at.y + 6, z: 0, vx: 0, vy: 0 }); camX = at.x; camY = at.y; for (let i = 0; i < 12; i++) { __k.step(5); WORLD.stream(at.x, at.y, 420, 4000); await new Promise(f => setTimeout(f, 60)); }
  for (let i = 0, was = -1; i < 40 && (i < 15 || LOAD.got !== was); i++) { was = LOAD.got; await new Promise(f => setTimeout(f, 100)); } NPC.step = go; R3.frame = () => {}; cars.splice(0, cars.length, car === player ? cars[0] : car); people.splice(0, people.length, player); __seed((x * 7 + y & 0xffff) | 1); vehId = 1e5; NPC.density = 4; NPC.warm(); const step = n => { for (let i = 0; i < n * 2; i++) GAME.tick(1 / 120); }; step(60);
  const count = {}, bad = [], say = (n, no, ok, more) => { const c = count[n] = count[n] || [0, 0]; c[0]++; if (no) c[1]++; if (!ok && bad.length < 8) bad.push(n + " was wrong. " + more); };
  const near = (a, r) => NPC.near(a.x, a.y, r).filter(o => o !== a), flat = (a, o) => Math.abs((a.z || 0) - (o.z || 0)), who = a => (a.isPed ? "somebody" : a.type) + ` at ${a.x.toFixed(1)}, ${a.y.toFixed(1)}`;
  const slow = {
    company: a => near(a, 11).some(o => !o.isPed && !o.gone && flat(a, o) < 4 && (o.x - a.x) ** 2 + (o.y - a.y) ** 2 < ((a.len + a.wid) / 2 + 2 + (o.len + o.wid) / 2) ** 2),
    clash: a => near(a, 11).some(o => !o.isPed && !o.gone && flat(a, o) <= 2 && BUMP.over(BUMP.carBox(a, a.x, a.y, a.a, -0.04), BUMP.carBox(o, o.x, o.y, o.a, -0.04))),
    crowded: (p, r) => near(p, 7).some(o => o.isPed ? !o.down && !o.hidden && !o.gone && flat(p, o) < 1 && Math.hypot(p.x - o.x, p.y - o.y) < 0.45 : !o.gone && flat(p, o) < 1.6 && [BUMP.carBox(o), ...(o.spec.poke ? BUMP.pokes(o) : [])].some(b => BUMP.round(p.x, p.y, r, b))),
  };
  const checked = { ...NEAR, start: NEAR.start, stop: NEAR.stop, moved: NEAR.moved, knows: NEAR.knows };
  for (const n in slow) checked[n] = (a, r) => { const fast = NEAR[n](a, r), real = slow[n](a, r); say(n, !fast, fast || !real, who(a)); if (n === "company" && fast && !real) say(n, 0, 0, "it said yes to nobody. " + who(a)); return fast; };
  checked.folks = (p, rad, far) => { const l = NEAR.folks(p, rad, far), real = near(p, rad).filter(o => o.isPed && flat(p, o) < 1 && (Math.hypot(p.x - o.x, p.y - o.y) < far + 0.26 * ((p.wide || 1) + (o.wide || 1)) || o.dog && o.dog.x !== undefined && Math.hypot(p.x - o.dog.x, p.y - o.dog.y) < far + 0.4)); say("folks", !l.length, real.every(o => l.includes(o)) && l.length < real.length + 9, `${l.length} and ${real.length}, ${who(p)}`); return l; };
  checked.ahead = (a, W, rad) => { const l = NEAR.ahead(a, W, rad), real = near(a, rad).filter(o => { if (flat(a, o) > 3) return false; const dx = o.x - a.x, dy = o.y - a.y; if (dx * Math.sin(a.a) - dy * Math.cos(a.a) < -a.len * 0.4 && dx * dx + dy * dy > 200) return false; let b = 1e9, k = 0; for (let i = 0; i < W.n; i++) { const q = (W.x[i] - o.x) ** 2 + (W.y[i] - o.y) ** 2; if (q < b) { b = q; k = i; } } return b <= 60 && k; }); say("ahead", !l.length, l.length === real.length && l.every((o, i) => o === real[i]), `${l.length} and ${real.length}, ${who(a)}`); return l; };
  // the pushing gets done both ways from the same spot, and has to land in the same one. to the last digit
  if (watch) { const { around } = BUMP, KEYS = ["x", "y", "a", "goT", "goK"], get = p => KEYS.map(k => p[k]); BUMP.around = (p, ...l) => {
    if (!NEAR.knows(p)) return around(p, ...l); const was = get(p), q = NPC.quick; NPC.quick = off; const a = around(p, ...l), slow = get(p); KEYS.forEach((k, i) => { p[k] = was[i]; }); NPC.quick = q; let asked = 0; const { shove } = q; q.shove = (...v) => { asked++; const s = shove(...v); if (s === undefined) say("gave up", 0, 1); return s; };
    const b = around(p, ...l), fast = get(p); q.shove = shove; if (asked) say("shove", !b, fast.every((v, i) => Object.is(v, slow[i])) && !a === !b && (!a || a.o === b.o && a.h.every((v, i) => v === b.h[i])), `${slow} and ${fast}, ${who(p)}`); return b; }; }
  NPC.quick = rust ? watch ? checked : NEAR : off; const t0 = __real(); step(watch ? 420 : 900);
  return { bad, count, ms: __real() - t0, cars: cars.length, people: people.length, dice: Math.random(), spots: [...cars, ...people].map(o => [o.isPed ? 1 : 0, o.x, o.y, o.a, o.z || 0]) };
}
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(b); }); }); await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }); let fails = 0; const line = (w, ok, more = "") => { if (!ok) fails++; console.log(`${ok ? "ok " : "BAD"} ${w}${more ? ". " + more : ""}`); };
  const go = async a => { const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.setDefaultTimeout(170000); let err = ""; p.on("pageerror", e => { err = err || e.message; }); await p.addInitScript(setup); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 }); const r = await p.evaluate(run, a); await p.close(); if (err) r.bad.push("the game broke: " + err); return r; };
  const PLACES = { downtown: [60, 250], "out by the mall": [-2500, -1200] };
  for (const n in PLACES) {
    const [w, fast, slow] = await Promise.all([[1, 1], [1, 0], [0, 0]].map(k => go([...PLACES[n], ...k]))); const quiet = ["company", "clash", "crowded", "folks", "ahead", "shove"].filter(k => !(w.count?.[k]?.[0] > 1000)); if (quiet.length) w.bad.push("nobody's asking rust about " + quiet.join(", ") + ", so this proves nothing"); line(`${n}: rust never misses anybody`, !w.bad.length, w.bad.join("; ") || `${w.cars} cars, ${w.people} people. ` + Object.entries(w.count).map(([k, [all, no]]) => `${k} ${all}, ${Math.round(no / all * 100)}% nobody`).join(", "));
    let far = 0; fast.spots?.forEach((s, i) => { const o = slow.spots?.[i]; far = Math.max(far, !o || s[0] !== o[0] ? 1e9 : Math.hypot(s[1] - o[1], s[2] - o[2])); });
    line(`${n}: 15 seconds comes out the same with it and without it`, !fast.bad.length && !slow.bad.length && fast.spots.length === slow.spots.length && far === 0 && fast.dice === slow.dice, [...fast.bad, ...slow.bad].join("; ") || `${fast.spots.length} of them, ${far === 0 ? "no difference" : "off by " + far + " m"}. ${(fast.ms / 1000).toFixed(1)} s with, ${(slow.ms / 1000).toFixed(1)} s without`);
  }
  await b.close(); srv.close(); console.log(fails ? `${fails} BAD` : "all good"); process.exit(fails ? 1 : 0);
})();
