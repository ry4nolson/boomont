// the green thing costume. makes sure you can't have it early, the mission hands it over, everybody fits in it and the pause menu takes it off.
// node tools/suitcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, picked: 2, me: "ryan" }));
}
async function run() {
  const out = [], S = GAME.S, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)), row = document.getElementById("suit-row"), but = document.getElementById("o-suit");
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; MAIN.play(); env.hour = 14; env.frozen = 1; for (let i = 0; i < 200 && !FOLK.has("ryan"); i++) { __k.step(1); await new Promise(r => setTimeout(r, 50)); }
  if (car !== player) GAME.leave(true); step(1); say("you don't have it yet", !SUIT.on && row.hidden); SAVE.suit = 1; say("and an old save can't sneak it on", !SUIT.on);
  // the mission hands it over. a robot plays that part (missioncheck.js), so this one just wins it
  const d = MISSIONS.list.find(d => d.id === "hair"); say("the mission's there", d); SAVE.suit = 0; MISSIONS.start(d); step(0.2); const thing = people.find(p => p.suit); say("somebody's already in it", thing && thing.prop === "comb"); SUIT.lend(1); say("you can borrow it in the middle", SUIT.on); MISSIONS.fail("quit"); step(6); say("blow it and you give it back", !SUIT.on && row.hidden && !people.includes(thing));
  MISSIONS.start(d); for (let i = 0; i < 20 && MISSIONS.cur; i++) MISSIONS.next(); step(0.5); say("win it and you're wearing it", SAVE.done.hair && SAVE.suit === 1 && SUIT.on && !row.hidden, but.textContent);
  Object.assign(S, { stars: 0 }); GAME.setStars(0); if (car !== player) GAME.leave(true); MAIN.warp(-650, 60); step(0.5);
  step(1); say("you've got the comb", player.prop === "comb"); step(2.5); say("stand still and you comb your beard", player.bend === SUIT.comb); player.vx = 3; step(0.1); say("walk off and you quit", player.bend !== SUIT.comb); player.vx = 0;
  for (const who of ["ryan", "sara", "jessica", "mary", "spade", "adam", "madi", "louis", "daryl", "monica", "suit", "dress"]) { SAVE.me = who; let bad = ""; try { for (let i = 0; i < 60 && !FOLK.has(who); i++) { __k.step(1); await new Promise(r => setTimeout(r, 40)); } const P = FOLK.data.people.find(p => p.name === who); if (!P) bad = "never showed up"; else for (const far of [0, 1]) { const b = SUIT.body(P, far), n = b.geometry.index.count, all = P.m[far].geometry.index.count; if (!n || n > all * 0.75) bad = `${n} of ${all} left`; const m = b.geometry; if (!Number.isFinite(m.attributes.position.array[0])) bad = "broken"; } } catch (e) { bad = e.message; } say(`${who} fits in it`, !bad, bad); }
  SAVE.me = "ryan"; const v = makeVehicle("sedan", player.x + 2, player.y, 0, {}); cars.push(v); GAME.enterNow(v); step(0.5); say("you can drive in it", car === v && SUIT.sleeve && !player.prop); GAME.leave(true); step(0.5);
  but.click(); step(0.5); say("the pause menu takes it off", !SUIT.on && !player.prop, but.textContent); but.click(); say("and puts it back", SUIT.on);
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set();
  const one = async crime => {
    const c = await browser.newContext(), p = await c.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message));
    await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup, crime); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 });
    return p.evaluate(run, crime);
  };
  const all = await one(true); await browser.close(); srv.close();
  for (const [what, ok, more] of all) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`);
  for (const e of broke) console.log("error in the game: " + e); process.exit(all.every(r => r[1]) && !broke.size ? 0 : 1);
})();
