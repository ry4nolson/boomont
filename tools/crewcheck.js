// friends who aren't around get put away, and come back. and spade gets turned away where spade should. about 20 seconds.
// node tools/crewcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {};
}
async function run() {
  const out = [], S = GAME.S, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), nap = ms => new Promise(r => setTimeout(r, ms)), until = async f => { for (let i = 0; i < 200 && !f(); i++) { __k.step(4); await nap(40); } return !!f(); }, here = () => CREW.folks.filter(f => FOLK.has(f.n)).map(f => f.n);
  for (let i = 0; i < 400 && !CREW.done; i++) { __k.step(1); await nap(50); } const all = CREW.folks.filter(f => !f.town).map(f => f.n), locals = CREW.folks.filter(f => f.town), lent = all.filter(n => n !== "ryan"), at = n => CREW.folks.find(f => f.n === n);
  say("everybody's loaded for the lineup", all.every(n => FOLK.has(n)) && all.length === CREW.list.length, here().join(" ")); SAVE.me = "ryan"; SAVE.crime = true; MAIN.play(); env.trafficMul = 0; const go = (x, y) => { if (car !== player) GAME.leave(true); MAIN.warp(x, y); __k.step(2); };
  go(-3500, -2500); await until(() => here().length === 1); say("way out of town it's only ryan", here().join() === "ryan", here().join(" ")); const meshes = () => { let n = 0; R3.scene.traverse(() => n++); return n; };
  for (const n of ["jessica", "mary", "monica", "hunter", "aaron", "sara"]) { const f = at(n); go(f.x + 12, f.y + 12); await until(() => f.p); say(`${n}'s there when you pull up, as themselves`, FOLK.has(n) && f.p && f.p.who === n && !buildingAt(f.x, f.y), `${f.x.toFixed()},${f.y.toFixed()}`); }
  go(-3500, -2500); await until(() => here().length === 1); say("and gone again after", here().join() === "ryan", here().join(" "));
  SAVE.me = "mary"; await until(() => FOLK.has("mary")); __k.step(200); say("whoever you are never leaves", FOLK.has("mary")); SAVE.me = "ryan";
  MAIN.pause(true); PICK.open(); await until(() => all.every(n => FOLK.has(n))); say("the lineup gets everybody back", all.every(n => FOLK.has(n)) && !people.some(p => p.you && p.hidden), here().join(" ")); PICK.close(); MAIN.pause(false);
  // "town": 1 in list.json. they're in town and that's it
  for (const f of locals) {
    go(f.x + 12, f.y + 12); await until(() => f.p); say(`${f.n}'s in town`, FOLK.has(f.n) && f.p && f.p.who === f.n && !buildingAt(f.x, f.y), `${f.x.toFixed()},${f.y.toFixed()}`); const was = NET.is; NET.is = n => n === f.n; __k.step(5); say(`${f.n}: a friend saying that's them doesn't make it so`, people.includes(f.p)); NET.is = was;
    MAIN.pause(true); PICK.open(); __k.step(60); say(`${f.n}: not in the lineup`, !PICK.line.includes(f.n) && !CREW.list.some(q => q.name === f.n) && ![...document.querySelectorAll("#p-line button")].some(b => b.textContent === f.n)); PICK.close(); MAIN.pause(false);
  }
  // spade
  say("spade doesn't stand around town", !at("spade").at && !people.some(p => p !== player && p.who === "spade")); const night = () => { env.hour = 22; env.frozen = 1; }, bar = BRAWL.BARS[0], place = k => GAME.places.find(p => p.kind === k), lever = MISSIONS.list.find(d => d.id === "lever");
  for (const [me, no] of [["ryan", 0], ["spade", 1]]) {
    SAVE.me = me; await until(() => FOLK.has(me)); night(); S.stars = 0; go(bar.x + 7, bar.y); await until(() => bar.phase); __k.step(30); player.x = bar.x; player.y = bar.y; __k.step(40); say(`${me}: ${no ? "can't get in a bar fight" : "can fight at the bar"}`, !!BRAWL.foe === !no, bar.phase); if (no) say("spade: gets told no", /go on home/.test(place("fight").go(place("fight")))); player.x += 30; __k.step(30);
    const ink = place("ink"); go(ink.x + 8, ink.y); player.x = ink.x; player.y = ink.y; __k.step(10); ink.go(ink); say(`${me}: ${no ? "no tattoos" : "can get a tattoo"}`, INK.on === !no); INK.close();
    __k.step(5); say(`${me}: ${no ? "no crowbar" : "can do leverage"}`, MISSIONS.open().includes(lever) === !no); if (no) { MISSIONS.start(lever); say("spade: and walking up to it doesn't start it", !MISSIONS.cur); say("spade: everything but that and boudin is still open", MISSIONS.open().length === MISSIONS.list.length - 2); }
  }
  say("a friend can't send spade ink", !Object.keys(INK.good({ armL: Object.keys(INK.ART)[0] }, "spade")).length && Object.keys(INK.good({ armL: Object.keys(INK.ART)[0] }, "sara")).length === 1);
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set(), p = await browser.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message));
  await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 });
  const l = await p.evaluate(run); await browser.close(); srv.close();
  for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); for (const e of broke) console.log("error in the game: " + e); process.exit(l.every(r => r[1]) && !broke.size ? 0 : 1);
})();
