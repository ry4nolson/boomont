// the ex: do they call when they should, is a good day half the drive, and can you live through a bad one? about a minute.
// node tools/excheck.js [--jobs]      --jobs is a good day on every job they'll help with, about another minute
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {};
}
const kit = () => {
  window.T = { out: [], say: (what, ok, more = "") => T.out.push([what, !!ok, more + ""]), step: s => __k.step(Math.round(s * 60)), key: c => { for (const f of press) f(c, { code: c }); }, btn: () => $("again").hidden ? "" : $("again").textContent, heard: [] };
  const say = HUD.toast; HUD.toast = (t, s) => { if (/the ex/.test(t) || /halfway|shortcut/.test(t)) T.heard.push(t); return say(t, s); }; R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; MAIN.play(); T.step(1); NUDGE.soon(1e9);
  // take a job, get in its ride and get to the first real drive
  T.job = id => { if (MISSIONS.cur) MISSIONS.fail(""); GAME.setStars(0); player.hp = 100; for (let i = 0; i < 40 && !MISSIONS.take(MISSIONS.list.find(d => d.id === id)); i++) T.step(1); T.step(0.2); const m = MISSIONS.cur; if (m && m.vital && car !== m.vital) { Object.assign(player, { x: m.vital.x + 2, y: m.vital.y }); GAME.enterNow(m.vital); } for (let i = 0; i < 12 && EX.ride; i++) T.step(1); T.heard.length = 0; return m; };
  T.far = () => { const m = MISSIONS.cur, t = MISSIONS.target, w = t && HUD.findRoute(car.x, car.y, t.x, t.y); return w ? w.reduce((n, p, i) => i ? n + Math.hypot(p[0] - w[i - 1][0], p[1] - w[i - 1][1]) : 0, 0) : 0; };
  T.drive = () => { for (let i = 0; i < 12 && MISSIONS.cur; i++) { T.step(0.1); if (EX.leg()) return true; MISSIONS.next(); } return false; };
};
function main() {
  const { out, say, step, key, btn } = T, S = GAME.S; env.trafficMul = 0;
  // when they call
  SAVE.done = {}; T.job("gator"); step(6); say("they leave your first job alone", !EX.on && !btn(), btn()); SAVE.done = { gator: 1 }; const no = CREW.no; CREW.no = () => true; T.job("k9"); step(6); say("and they leave spade alone", !EX.on, btn()); CREW.no = no; T.job("harvey"); step(6); say("and the jobs with no driving", !EX.on, btn());
  let m = T.job("k9"); step(4); car.vx = car.vy = 0; step(0.3); say("one job down and they call", EX.on && /let the ex help. it's a risk/.test(btn()), btn()); say("they say something first", /^the ex: /.test(T.heard[0]), T.heard[0]);
  Object.assign(car, { vx: Math.sin(car.a) * 12, vy: -Math.cos(car.a) * 12 }); step(0.15); const roll = btn(); key("KeyT"); say("rolling, it says stop", /stop to let the ex help/.test(roll) && EX.on && !EX.mood, roll); car.vx = car.vy = 0; step(0.3); key("KeyT"); say("stopped, you can say yes", !EX.on && EX.mood === "soon"); step(3.3); say("then you find out", /nice|mean|who/.test(EX.mood) && !EX.on, EX.mood);
  m = T.job("k9"); if (!m.ex) m.ex = 2; step(4); step(20); say("ignore them and they hang up", !EX.on && !EX.mood && !/the ex/.test(btn()) && !EX.ride, btn());
  // blocked
  $("o-ex").click(); m = T.job("k9"); step(6); say("block them in the menu and they never call", !m.ex && !EX.on && SAVE.noex && $("o-ex").textContent === "blocked", $("o-ex").textContent); $("o-ex").click(); say("and you can take it back", !SAVE.noex && $("o-ex").textContent === "can call");
  // who your ex is
  const me = SAVE.me, own = PICK.look, ex = n => { SAVE.me = n; step(0.1); return EX.F.as.mk === EX.look() ? EX.look() === EX.HER ? "her" : "him" : "stuck"; }, got = ["ryan", "", "suit", "sara", "madi", "skirt"].map(ex); say("play a guy, she's your ex. play a woman, he is", got.join(" ") === "her her her him him him", got.join(" ")); PICK.look = () => EX.HER; const a = ex("mine"); ex("ryan"); PICK.look = () => EX.HIM; say("same for one you made", a + ex("mine") === "himher", a); PICK.look = own; ex("spade"); const clean = !EX.F.as.nose; ex("ryan"); say("nothing on their nose in front of spade", clean && EX.F.as.nose === "powder"); SAVE.me = me; step(0.1);
  // who is this
  T.job("copper"); EX.roll(0.99); step(8); say("sometimes they don't know you, and nothing happens", EX.mood === "who" && !EX.ride && !EX.wave, T.heard[0]);
  // a good day
  m = T.job("copper"); T.drive(); const far = T.far(), clock = m.t, i = m.i; EX.roll(0.1); let left = far, t = 0; for (; t < 6 && left > far * 0.8; t += 0.1) { step(0.1); left = T.far(); } const wet = BUMP.hits(car, car.x, car.y, car.a); say("a good day cuts the drive in half", left > far * 0.3 && left < far * 0.62, `${far | 0} m, then ${left | 0}`); say("you're on the road and in one piece", !wet && !!nearestRoad(car.x, car.y, 12) && car.hp > 0 && m === MISSIONS.cur && m.i === i); say("they're there, waving", EX.wave && Math.hypot(EX.wave.x - car.x, EX.wave.y - car.y) < 45); step(12); say("only once a drive", T.heard.filter(q => /half|shortcut/.test(q)).length === 1 && !EX.wave, T.heard.join(" / "));
  // a bad day, sitting there and driving off
  const bad = (id, f) => { T.job(id); T.drive(); GAME.setStars(0); player.hp = 100; car.hp = 100; T.heard.length = 0; EX.roll(0.6); let t = 0, d = 0, top = 0, stars = 0; const c = car; for (; t < 80 && EX.ride && !S.dead && car.hp > 0; t += 0.1) { if (f) f(); step(0.1); top = Math.max(top, EX.ride ? 1 : 0); stars = Math.max(stars, S.stars); } return { t, hp: c.hp, hits: EX.hits, stars, dead: S.dead, on: !!top }; };
  let r = bad("bees"); say("sit there on a bad day and it's bad", r.on && r.hits > 3 && r.hp < 50, `${r.hits} hits, ${r.t.toFixed(0)} s, car's at ${r.hp | 0}`); say("no cops over it", !r.stars, r.stars); step(8);
  // down the line at a normal clip, like a person would
  const go = () => { const t = MISSIONS.target, w = t && HUD.findRoute(car.x, car.y, t.x, t.y); if (!w) return; let i = 1, d = 0; while (i < w.length - 1 && (d = Math.hypot(w[i][0] - car.x, w[i][1] - car.y)) < 9) i++; const a = Math.atan2(w[i][0] - car.x, car.y - w[i][1]), k = clamp(angDiff(a, car.a), -0.25, 0.25); car.a += k; const sp = Math.min(17, Math.hypot(car.vx, car.vy) + 1.2); car.vx = Math.sin(car.a) * sp; car.vy = -Math.cos(car.a) * sp; };
  r = bad("wheel", go); say("keep driving and you live", r.on && !r.dead && r.hp > 20, `${r.hits} hits, ${r.t.toFixed(0)} s, car's at ${r.hp | 0}`); step(6); say("then they're gone", !EX.ride && !cars.some(c => c.ex), T.heard.slice(-1)[0]);
  // on foot, and taking their car
  T.job("bees"); T.drive(); EX.roll(0.6); let v = EX.ride; const m2 = MISSIONS.cur; GAME.leave(true); Object.assign(v, { x: player.x + 3, y: player.y, vx: 0, vy: 0 }); GAME.enterNow(v); step(0.3); say("take their car and it's over", !EX.ride && car === v && !v.ex && !S.stars, T.heard.slice(-1)[0]);
  T.job("bees"); T.drive(); EX.roll(0.6); v = EX.ride; v.hp = 0; GAME.hurtCar(v, 999); step(5); say("wreck it and they walk off", !EX.ride, T.heard.slice(-1)[0]);
  T.job("bees"); T.drive(); EX.roll(0.6); GAME.hurt(player, 999); step(1); say("get wasted and they quit", S.dead && !EX.ride); step(12); if (MISSIONS.cur) MISSIONS.fail("");
  // walking around
  for (let i = 0; i < 15 && (EX.ride || EX.wave); i++) step(1); const s = EX.F.spots[0]; env.hour = 14; SAVE.crime = true; GAME.setStars(0); if (car !== player) GAME.leave(true); Object.assign(player, { x: s.x + 30, y: s.y - 20, vx: 0, vy: 0, hp: 100 }); camX = player.x; camY = player.y; for (let i = 0; i < 40 && !EX.F.p; i++) { FANS.now(); step(0.5); } say("they're at the snow cones", !!EX.F.p && !buildingAt(s.x, s.y)); if (EX.F.p) { step(2); say("standing up, on the ground, not in anything", Math.hypot(EX.F.p.x - s.x, EX.F.p.y - s.y) < 1.5, `${(EX.F.p.x - s.x).toFixed(1)}, ${(EX.F.p.y - s.y).toFixed(1)}`); }
  return out;
}
function jobs() {
  const { out, say, step } = T; env.trafficMul = 0; SAVE.done = { gator: 1 };
  for (const id of EX.JOBS) { const m = T.job(id); if (!m) { say(id, false, "never started"); continue; } let n = 0, bad = ""; EX.roll(0.1); for (let k = 0; k < 14 && MISSIONS.cur === m; k++) { step(0.1); const far = T.far(), long = EX.leg(), i = m.i, had = T.heard.length; step(3.2); if (MISSIONS.cur !== m) { bad = "job ended at step " + i; break; } const now = T.far(); if (T.heard.length > had && long && m.i === i) { n++; if (now > far * 0.65) bad = `step ${i}: ${far | 0} then ${now | 0}`; } GAME.setStars(0); player.hp = 100; car.hp = Math.max(car.hp, 90); if (m.i === i) MISSIONS.next(); } say(id, n && !bad, bad || n + " drives cut"); }
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set(), p = await browser.newPage(); p.setDefaultTimeout(120000); p.on("pageerror", e => broke.add(e.stack));
  await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); await p.addInitScript(() => localStorage.setItem("gtb-save", JSON.stringify({ crime: true, picked: 1, done: { gator: 1 } }))); await p.goto(`http://localhost:${srv.address().port}/`);
  await p.waitForFunction(() => window.EX && GAME.S.state === "title", null, { polling: 100 }); await p.evaluate(kit); const l = await p.evaluate(process.argv.includes("--jobs") ? jobs : main); await browser.close(); srv.close();
  for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); for (const e of broke) console.log("error in the game: " + e); process.exit(l.every(r => r[1]) && !broke.size ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
