// are the people somebody asked for in the game, and do they work? that's the four who asked for themselves, the dancing guy, the guy at the door at tempted'ish, the three dancers out front of it, and the guitar player on downleaux. opens the real game, walks up to every spot, listens, runs off with a car at them, and comes back at night.
// node tools/fanscheck.js [groove] [bouncer] [roxy] [dee] [jo] [picker]     name somebody to do just them
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, cash: 500 }));
}
async function run(who) {
  const out = [], draw = R3.frame, S = GAME.S, A = FANS.ALL, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), toast = () => { const e = document.getElementById("toast"); return e.classList.contains("on") ? e.textContent : ""; }, step = s => __k.step(Math.round(s * 60));
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; env.forced = "clear"; env.rain = 0; MAIN.play(); step(1); for (let i = 0; i < 200 && !(GROOVE.dressed && window.PICKER); i++) await new Promise(r => setTimeout(r, 50)); env.hour = 14; env.frozen = 1;
  const go = (s, d = 5) => { if (car !== player) GAME.leave(true); Object.assign(player, { x: s.x + Math.sin(s.a) * d, y: s.y - Math.cos(s.a) * d, z: groundAt(s.x, s.y, 0).z, vx: 0, vy: 0 }); camX = player.x; camY = player.y; }, mine = k => people.filter(p => p.oils === A[k].as.who && (!A[k].as.mk || p.mk === A[k].as.mk) && !p.down);
  const listen = t => { const l = []; for (let k = 0; k < t * 6; k++) { __k.step(10); const w = toast(); if (w !== l[l.length - 1]) l.push(w); } return l; }, heard = (l, b) => b.every(q => l.some(w => w.includes(q)));
  for (const k of who) { const F = A[k]; for (const o of Object.values(A)) if (o.turns) { o.was4 = o.was4 || o.wait4 || (() => true); o.wait4 = o === F ? o.was4 : () => false; }      // the ones who take turns, one at a time
    if (F.as.mk) { await FOLK.add(F.as.who); for (let i = 0; i < 200 && !FACES.get(F.as.mk); i++) await new Promise(r => setTimeout(r, 50)); say(`${k}'s face loads`, FACES.get(F.as.mk)); }
    say(`${k}'s body loads`, F.home || FOLK.has(k) || await FOLK.add(k)); for (const [i, s] of F.spots.entries()) {
    go(s, 30); step(4); go(s, 6); step(0.7); const p = F.p, all = mine(k), r = nearestRoad(s.x, s.y, 40, false, 6), gap = r ? r.d - r.s.r.w / 2 : 9, bad = [];
    if (!p || F.s !== s || all.length !== 1) bad.push("not there"); if ([0, 1, 2, 3].some(q => buildingAt(s.x + Math.cos(q * 1.57) * 0.4, s.y + Math.sin(q * 1.57) * 0.4))) bad.push("in a wall"); if (gap < 0.2 && s.n !== "the road work") bad.push("in the road " + gap.toFixed(1)); if (Math.abs(groundAt(s.x, s.y, 0).z) > 0.1) bad.push("under the road"); if (BUMP.near(s.x, s.y, 0.3).some(e => !e.soft && e.o !== p && Math.abs((s.x - e.x) * e.c + (s.y - e.y) * e.s) < e.hw + 0.2 && Math.abs((s.y - e.y) * e.c - (s.x - e.x) * e.s) < e.hl + 0.2)) bad.push("in something");
    say(`${k}, ${s.n}: right where they should be`, !bad.length, bad.join(", ")); if (!p) continue;
    if (s.l) { const l = listen(12); say(`${k}, ${s.n}: says what he does here`, heard(l, s.l) && l.some(w => w.startsWith(F.name)), heard(l, s.l) ? "" : l.join(" / ")); if (i === 1) say("he knows he's seen you before", heard(l, F.again[0])); }
    else { const l = listen(12); say(`${k} says the first one first`, heard(l, F.bits[0]), heard(l, F.bits[0]) ? "" : l.join(" / ")); }
    if (i) continue;
    { const l = listen(60); say(`${k}: stick around and there's more`, F.bits.slice(1).filter(b => heard(l, b)).length > 1, l.join(" / ").slice(0, 400)); }
    { go(s, 9); step(0.5); const c = Math.cos(s.a), n = Math.sin(s.a), v = makeVehicle("sedan", p.x + n * 13, p.y - c * 13, s.a + Math.PI, { hp: 500 }); cars.push(v); player.x = v.x; player.y = v.y + 2; GAME.enterNow(v); let ran = 0; for (let q = 0; q < 90; q++) { if (q < 45) { v.vx = -n * 9; v.vy = c * 9; } __k.step(1); ran |= p.spook > 0; } say(`${k} gets out of the way of a car`, ran && !p.down); GAME.leave(true); cars.splice(cars.indexOf(v), 1); go(s, 8); step(16); say(`${k} walks back`, F.p === p && !p.off && Math.hypot(p.x - s.x, p.y - s.y) < 0.6, Math.hypot(p.x - s.x, p.y - s.y).toFixed(1)); }
    { S.stars = 2; go(s, 40); step(16); S.stars = 2; go(s); const l = listen(4), lines = [...F.bits, ...F.spots.flatMap(q => q.l ? [q.l] : [])].flat(); say(`${k}'s quiet if the cops are after you`, !l.some(w => lines.some(q => w.includes(q)))); S.stars = 0; }
    { go(s); step(1); GAME.hurt(F.p, 99, 1, 0, player); step(1); S.stars = 0; say(`${k} can go down like anybody`, !mine(k).length); player.x += 700; camX = player.x; step(2); S.stars = 0; go(s); step(1); say(`${k}'s back later`, mine(k).length === 1); }
    player.x += 700; camX = player.x; step(1); env.hour = 3; go(s); step(1); say(`${k} goes home at night`, !F.p); env.hour = 14; player.x += 700; camX = player.x; step(1);
  } }
  if (who.includes("bouncer")) {
    const F = A.bouncer, s = F.spots[0], at = h => { player.x += 700; camX = player.x; step(1); env.hour = h; go(s); step(1); return !!F.p; }; say("he's still at it at 1 am", at(1)); say("and gone by 3", !at(3)); say("he's back for lunch", at(12));
    player.x += 700; camX = player.x; step(1); go(s); const full = F.bits.map(b => b.join(" ")), said = []; F.play = null; F.bag = []; let k = 0; for (let was = 0; k < 400 * 6 && said.length < full.length; k++) { __k.step(10); if (F.play && F.play.l !== was) said.push(was = F.play.l); } say("no no comes back around till he's out of them", said.length > 9 && new Set(said).size === said.length, new Set(said).size + " of " + full.length + ", " + said.length + " said in " + Math.round(k / 6) + " seconds"); say("no two the same", new Set(full).size === full.length);
    const me = SAVE.me; SAVE.me = "spade"; F.shoo = 0; player.x += 700; camX = player.x; step(1); go(s); const kl = listen(14); say("he sends kids home", heard(kl, F.kid[0]) && !kl.some(w => F.bits.flat().some(q => w.includes(`"${q}"`))), kl.join(" / ")); SAVE.me = me;
  }
  if (who.includes("roxy")) {      // all of them at once, for three minutes. nobody talks over anybody
    const L = ["roxy", "dee", "jo", "bouncer"].map(k => A[k]), s = A.roxy.spots[0]; for (const o of L) { o.wait4 = o.was4; for (let i = 0; o.as.mk && i < 200 && !FACES.get(o.as.mk); i++) await new Promise(r => setTimeout(r, 50)); } player.x += 700; camX = player.x; step(1); go(s, 5); step(1); let most = 0; const spoke = new Set(); for (let i = 0; i < 180 * 6; i++) { __k.step(10); const l = L.filter(o => o.play); most = Math.max(most, l.length); l.forEach(o => spoke.add(o)); }
    say("all three are out there with the guy at the door", L.every(o => o.p)); say("everybody gets a turn and nobody talks over anybody", most === 1 && spoke.size >= 3, `${most} at once, ${spoke.size} of 4 spoke`);
    const gap = Math.min(...L.flatMap((a, i) => L.slice(i + 1).map(b => Math.hypot(a.p.x - b.p.x, a.p.y - b.p.y)))); say("and they're not standing in each other", gap > 0.9, gap.toFixed(1));
    const me = SAVE.me; SAVE.me = "spade"; A.roxy.rest = A.dee.rest = A.jo.rest = 0; for (const o of L) o.play = null; const l = listen(30); say("kids get sent home, clean", !l.some(w => L.some(o => o.bits.flat().some(q => w.includes(`"${q}"`)))), l.join(" / ").slice(0, 200)); SAVE.me = me;
  }
  if (who.includes("picker")) {
    const P = PICKER, s = P.SPOT, p0 = () => A.picker.p; go(s, 30); step(2); go(s, 6); step(1);
    say("he's got a hand spot for every chord", P.SONGS.every(q => q.go.length === 16 && q.go.every(c => P.SPOTS[c])));
    { const ac = new OfflineAudioContext(1, 44100, 44100), bad = []; for (const [k, q] of P.SONGS.entries()) { const r = await fetch(`sounds/busk-${k}.mp3`), b = r.ok && await ac.decodeAudioData(await r.arrayBuffer()), want = P.parts(q)[2][2]; if (!b || b.duration < want + 5 || b.duration > want + 8) bad.push(q.n); } say("the recordings are all there and as long as he thinks they are", !bad.length, bad.join(", ")); }
    say("no two songs the same", new Set(P.SONGS.map(q => q.go.join())).size === P.SONGS.length);
    { const names = new Set(); let rest = 0; for (let i = 0; i < 60 * 90 && names.size < 2; i++) { __k.step(1); names.add(P.now.n); rest |= P.resting; } for (let i = 0; i < 4; i++) { P.skip(); step(1); names.add(P.now.n); } say("he plays all of them, and takes a second in between", names.size === P.SONGS.length && rest, [...names].join(", ")); }
    { const r = [-1, 1].map(k => { const c = nearestRoad(s.x + k * 5, s.y, 40, false, 6); return c.d - c.s.r.w / 2; }); say("there's road on both sides of him, so that's the median", r.every(d => d < 0), r.map(d => d.toFixed(1)).join(", ")); }
    {      // real traffic for three minutes, and nobody makes him run. then a red light, and he has to be out ahead of whoever's stopped
      env.trafficMul = 1; go(s, 14); let ran = 0, off = 0, lined = 0; const was = R3.frame; for (let i = 0; i < 60 * 180; i++) { if (player.x !== s.x + 9) { player.x = s.x + 14; player.y = s.y - 4; } S.stars = 0; __k.step(1); const p = p0(); if (!p) continue; if (p.spook > 0) { ran += !off; off = 1; } else off = 0; if (i % 30 === 0) lined = Math.max(lined, cars.filter(c => c !== car && Math.hypot(c.vx, c.vy) < 1 && c.y < s.y + 8 && c.y > s.y - 45 && c.x < s.x - 2 && c.x > s.x - 22).length); } R3.frame = was; env.trafficMul = 0;
      say("regular traffic leaves him alone", ran < 3, ran + " times in three minutes"); say("people do get stuck at the light in front of him", lined > 0, lined + " at once"); }
    { for (const c of cars.slice()) if (c !== car && Math.hypot(c.x - s.x, c.y - s.y) < 80) cars.splice(cars.indexOf(c), 1); go(s); step(18); const v = makeVehicle("sedan", s.x - 6, s.y - 9, Math.PI, { hp: 500 }); cars.push(v); player.x = v.x; player.y = v.y; GAME.enterNow(v); A.picker.play = null; A.picker.rest = 99; step(0.5); P.honk(); step(0.2); say("honk and he says thanks", /thank you|applause|take it|right on the beat/.test(toast()), toast()); GAME.leave(true); cars.splice(cars.indexOf(v), 1); }
    env.rain = 1; player.x += 700; camX = player.x; step(1); go(s); step(1); say("he's not out there in the rain", !A.picker.p); env.rain = 0;
  }
  if (who.includes("groove")) {
    const s = GROOVE.SPOT, F = A.groove, g = GROOVE.g, seen = new Set(); go(s, 30); step(2); go(s, 6); step(1); const p = F.p, k = [p.x, p.y]; let turn = 0, was = p.a; for (let i = 0; i < 60 * 55; i++) { __k.step(1); seen.add(g.now.n); const d = Math.abs(angDiff(p.a, was)); was = p.a; turn = Math.max(turn, d); }
    say("he does every move he knows", GROOVE.ROUTINE.every(n => seen.has(n)), [...seen].join(" ")); say("he stays put, and he doesn't jerk around", Math.hypot(p.x - k[0], p.y - k[1]) < 0.3 && turn < 0.25, turn.toFixed(2));
    say("every move's all real numbers", Object.values(GROOVE.LOOK).every(f => Array.from({ length: 80 }, (_, i) => f(i / 10, i / 10)).every(q => q.length === 30 && q.every(Number.isFinite))));
    say("the boombox is there", GROOVE.plays()); const r = nearestRoad(GROOVE.BOX.x, GROOVE.BOX.y, 40, false, 6); say("and it's not in the road", r.d - r.s.r.w / 2 > 0.3, (r.d - r.s.r.w / 2).toFixed(1));
    const c = Math.cos(s.a), n = Math.sin(s.a), v = makeVehicle("sedan", s.x + n * 14 + c * 9, s.y - c * 14 + n * 9, s.a + 1.57, { hp: 500 }); cars.push(v); player.x = v.x; player.y = v.y; GAME.enterNow(v); step(1); GROOVE.honk(); step(1); const spun = g.now.n; step(2.2); const at = g.now.n, off = Math.abs(angDiff(Math.atan2(car.x - p.x, p.y - car.y), p.a)); say("honk and he spins, then he points at you", spun === "spin" && at === "you" && off < 0.2, `${spun}, ${at}, ${off.toFixed(2)}`); step(6); say("then he goes back to it", g.now.n !== "you" && Math.abs(angDiff(p.a, s.a)) < 0.1 || g.now.n === "spin");
    const b = GROOVE.BOX, e = BUMP.near(b.x, b.y, 1).find(q => q.k === "boombox"); GAME.smash(e, 6, 0); step(0.5); say("run over the boombox and it quits. he doesn't", !GROOVE.plays() && F.p === p && !!g.now); GAME.leave(true); cars.splice(cars.indexOf(v), 1); player.x += 700; camX = player.x; step(2); go(s, 30); step(1); go(s, 6); step(2); say("he's got another one next time", GROOVE.plays());
    {      // come down the road like anybody would, from behind the car. he has to be there before you are
      const c = makeVehicle("sedan", s.x - 200, s.y + 10, Math.PI / 2, { hp: 500 }); cars.push(c); player.x = c.x; player.y = c.y; GAME.enterNow(c); const dull = R3.frame; R3.frame = draw; MAIN.setCam(2); let born = null; const y = s.y + 10; for (let i = -200; i < 660; i++) { const x = s.x - 200 + Math.max(0, i) * 0.3; Object.assign(car, { x, y, a: Math.PI / 2, z: groundAt(x, y, 0).z, vx: 18, vy: 0, av: 0, hp: 500 }); if (i < -3 && F.p) { people.splice(people.indexOf(F.p), 1); F.p = null; } __k.step(1); if (i >= 0 && F.p && born === null) born = Math.round(s.x - x); }
      say("drive down college and you see him coming", born > 90, born === null ? "never" : born + " m ahead"); R3.frame = dull; GAME.leave(true); cars.splice(cars.indexOf(c), 1);
    }
  }
  say("every line fits on a phone", Object.values(A).flatMap(F => [F.bits, F.again || [], F.spots.flatMap(s => s.l ? [s.l] : [])]).flat(2).every(q => q.length < 56));
  say("every hat and the money is something it knows how to draw", Object.values(A).flatMap(F => [F.as.gear, ...F.spots.map(s => s.gear)]).filter(Boolean).every(g => FANS.KINDS.includes(g[0])));
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set();
  const one = async who => {
    const c = await browser.newContext(), p = await c.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message));
    await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup, false); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 });
    return p.evaluate(run, who);
  };
  const all = (await Promise.all((process.argv[2] ? [process.argv.slice(2)] : [["temp"], ["bangs", "shag", "locs"], ["groove"], ["bouncer"], ["roxy"], ["dee", "jo"], ["picker"]]).map(one))).flat(); await browser.close(); srv.close();
  for (const [what, ok, more] of all) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`);
  for (const e of broke) console.log("error in the game: " + e); process.exit(all.every(r => r[1]) && !broke.size ? 0 : 1);
})();
