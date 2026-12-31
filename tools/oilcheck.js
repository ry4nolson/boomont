// is she mad about the essential oils? opens the real game, goes to all four stores and listens.
// node tools/oilcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, cash: 500 }));
}
function run(crime) {
  const out = [], S = GAME.S, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), toast = () => document.getElementById("toast").textContent, step = s => __k.step(Math.round(s * 60));
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; MAIN.play(); step(1); env.hour = 14; env.frozen = 1;
  const mine = () => people.filter(p => p.oils === "her" || p.oils === "him"), go = (s, d = 6) => { if (car !== player) GAME.leave(true); Object.assign(player, { x: s.x - Math.sin(s.a) * d, y: s.y + Math.cos(s.a) * d, z: 0, vx: 0, vy: 0 }); camX = player.x; camY = player.y; };
  const listen = t => { const l = []; for (let k = 0; k < t * 6; k++) { __k.step(10); const w = toast(); if (w !== l[l.length - 1]) l.push(w); } return l; };
  for (const s of OILS.SPOTS) {
    say(`${s.n} is on the map there`, MAP.pois.some(p => parody(p) === s.n && Math.hypot(p.x - s.x, p.y - s.y) < 110)); go(s); step(0.5); const p = OILS.pair; say(`she's at ${s.n}`, p && p.s === s && mine().length === 2, mine().length); say("nobody's standing in a wall", p && !buildingAt(p.her.x, p.her.y) && !buildingAt(p.him.x, p.him.y));
    const l = listen(30), want = s.bit.map(q => q.slice(4)); say("she says ryan's line, he says what, and the store gets its own bit", l.some(w => w.includes(OILS.QUOTE)) && l.some(w => w.includes("what?")) && want.every(q => l.some(w => w.includes(q))));
  }
  const s = OILS.SPOTS[0]; go(s); step(1); listen(22); const l2 = listen(40); say("stick around and she's got more", OILS.BITS.some(b => b.every(q => l2.some(w => w.includes(q.slice(4))))));
  { // something you need to know is up, before she starts and again halfway through. nobody loses a line, and they stay in order
    const lines = go => { const seen = []; for (let k = 0; k < 360; k++) { go(k, seen); __k.step(10); const w = toast(); if (document.getElementById("toast").classList.contains("on") && /^("|the cart guy)/.test(w) && w !== seen[seen.length - 1]) seen.push(w); } return seen; }, whole = l => [...OILS.BITS, ...OILS.SPOTS.map(q => q.bit)].some(b => { const all = ["her:" + OILS.QUOTE, "him:what?", ...b].map(q => q[2] === "r" ? `"${q.slice(4)}"` : `the cart guy: "${q.slice(4)}"`); return all.every((w, i) => l[i] === w); });
    go(s, 40); step(20); HUD.toast("the bridge is out", 5); go(s); let mid = 0; const l3 = lines((k, seen) => { if (!mid && seen.length === 2) { mid = 1; HUD.toast("the other bridge is out", 6); } }); say("a real message doesn't cost them a line", mid && whole(l3), l3.slice(0, 6).join(" / "));
    go(s, 40); step(20); SAVE.pops = "few"; go(s); const l4 = lines(() => {}); say("fewer popups: she doesn't start", !l4.length, l4.join(" / ")); SAVE.pops = "all"; const l5 = lines(() => {}); say("turn them back on and you get it from the top", whole(l5), l5.slice(0, 3).join(" / ")); }
  go(s, 40); step(30); const quiet = listen(5); say("you can't hear her from the street", !quiet.some((w, i) => i && w.startsWith("\"")), quiet.length);
  { go(s); step(0.5); const { her, him } = OILS.pair, v = makeVehicle("sedan", her.x + 14, her.y - 0.8, -Math.PI / 2, { hp: 500 }); cars.push(v); player.x = v.x; player.y = v.y + 2; GAME.enterNow(v); say("you're driving", car === v); let ran = 0, said = 0; for (let i = 0; i < 90; i++) { if (i < 60) { v.vx = -9; v.vy = 0; } __k.step(1); ran |= her.spook > 0 && him.spook > 0; said |= toast().includes("lavender would"); }
    say("they get out of the way of a car", ran && !her.down && !him.down); say("and she's got something to say about it", said, toast()); GAME.leave(true); cars.splice(cars.indexOf(v), 1); go(s, 8); step(12); say("then they walk back and keep going", OILS.pair.her === her && !her.off && !him.off && Math.hypot(her.x - her.home[0], her.y - her.home[1]) < 0.5, toast()); }
  { const { her } = OILS.pair; NPC.scare(her.x + 3, her.y, 20); step(0.5); say("a gunshot scares them too", her.off); step(15); GAME.hurt(her, 5, 1, 0, player); step(0.3); say("so does getting hit", her.off); S.stars = 0; GAME.hurt(her, 99, 1, 0, player); step(1); say("she can go down like anybody", her.down && mine().length === 2); S.stars = 0; }
  go(OILS.SPOTS[1]); step(0.5); go(s); step(0.5); say("they come back", OILS.pair && OILS.pair.s === s && !OILS.pair.her.down && people.filter(p => p.oils && !p.down).length === 2);
  S.stars = 2; go(OILS.SPOTS[2]); step(0.5); HUD.toast("x", 1); const c = listen(4); say("she waits if the cops are after you", !c.some(w => w.includes("oils"))); S.stars = 0;
  env.hour = 2; go(OILS.SPOTS[3]); step(1); say("everybody goes home at night", !OILS.pair);
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set();
  const one = async crime => {
    const c = await browser.newContext(), p = await c.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message));
    await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup, crime); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden && typeof OILS !== "undefined", null, { polling: 200 });
    return p.evaluate(run, crime);
  };
  const all = await Promise.all([false, true].map(one)); await browser.close(); srv.close();
  all.forEach((l, k) => { console.log(k ? "\ncops on" : "cops off"); for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); });
  for (const e of broke) console.log("error in the game: " + e); process.exit(all.flat().every(r => r[1]) && !broke.size ? 0 : 1);
})();
