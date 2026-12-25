// the "who are you?" screen. opens the real game the way somebody new would and picks people, on the title and out of the pause menu. about 40 seconds.
// node tools/pickcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn, nothing saved
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; 
}
// a made up friend, who's really madi's files under another name. new people have to show up in the line without anybody touching pick.js
const EXTRA = "somebody";
async function first(EXTRA) {
  const out = [], S = GAME.S, say = (what, ok, more = "") => out.push([what, !!ok, more + ""]), step = s => __k.step(Math.round(s * 60)), key = c => { for (const f of press) f(c, { code: c }); }, seen = id => !$(id).hidden, all = () => Object.keys(PICK.TOWN).length + CREW.folks.length;
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; const saw = [people.length, cars.length, env.hour];
  $("title").click(); say("the first tap asks who you are", PICK.on && S.state === "title" && seen("pick") && !seen("title")); key("Enter"); say("a double tap doesn't pick for you", PICK.on);
  step(0.5); key("Escape"); say("back goes back", !PICK.on && seen("title") && !SAVE.picked && people.length === saw[0] && cars.length === saw[1] && env.hour === saw[2] && !people.some(p => p.you));
  key("Enter"); const early = PICK.line.length; for (let i = 0; i < 600 && !CREW.done; i++) { step(0.05); await new Promise(r => setTimeout(r, 50)); } step(0.1); say("everybody's in the line, late ones too", PICK.line.length === all() && new Set(PICK.line).size === all(), `${early} to start, ${PICK.line.length} once they all load`);
  say("it starts on ryan", PICK.at === "ryan"); say("a new friend shows up by themselves, with a line of their own or without", PICK.line.includes(EXTRA)); PICK.choose(EXTRA); say("and gets a name and something to say", $("p-name").textContent === EXTRA && $("p-say").textContent === "new in town.");
  const l = PICK.line, went = []; PICK.choose(l[0]); for (let i = 0; i < l.length; i++) { went.push(PICK.at); key("ArrowRight"); step(0.1); } say("right goes through all of them and around", went.join() === l.join() && PICK.at === l[0]); key("PadLeft"); say("left goes the other way", PICK.at === l[l.length - 1]);
  pad.x = 1; step(0.2); say("the stick works", PICK.at === l[0]); pad.x = 0; step(0.1); PICK.choose("skirt"); step(3); const p = people.find(q => q.who === "skirt"), o = people.find(q => q.who === "suit"); say("whoever you're on walks out and faces you", p.y - o.y > 1 && Math.abs(angDiff(p.a, Math.PI)) < 0.1, `${(p.y - o.y).toFixed(1)} m`);
  key("PadA"); step(1); say("picking starts the game", S.state === "play" && !PICK.on && SAVE.me === "skirt" && SAVE.picked === 1 && player.shirt === PICK.TOWN.skirt.shirt && !people.some(p => p.you)); say("in the rat rod, like always", car.type === "ratrod");
  // out of the pause menu, halfway through a drive on a wet night
  MAIN.warp(-1500, 500); Object.assign(env, { hour: 23, rain: 0.7, wet: 1 }); step(0.5); MAIN.pause(true); const was = [car.x, car.y, people.length, cars.length, env.hour, env.rain], now = () => [car.x, car.y, people.length, cars.length, env.hour, env.rain];
  $("o-me").click(); say("the pause menu gets you there", PICK.on && !seen("pause") && PICK.at === "skirt"); PICK.choose("adam"); step(0.5); say("it's daytime in the lot", env.hour === 16 && !env.rain); $("p-go").click(); say("then you're back in the menu, as somebody else", S.state === "pause" && seen("pause") && seen("hud") && SAVE.me === "adam" && $("o-me").textContent === "adam"); say("and the world's how you left it", now().join() === was.join() && !env.cine, now().join());
  $("o-me").click(); PICK.choose(""); step(0.5); $("p-go").click(); say("nobody special still works", SAVE.me === "" && $("o-me").textContent === "nobody special" && player.shirt === PICK.TOWN[""].shirt); $("o-me").click(); step(0.4); PICK.choose("suit"); $("p-go").click(); MAIN.pause(false); step(1); say("and you can drive off", S.state === "play" && car.type === "ratrod");
  return out;
}
function again() { const out = [], say = (what, ok) => out.push([what, !!ok, ""]); R3.frame = () => {}; say("next time the title knows you", SAVE.me === "suit" && /the suit/.test($("b-who").textContent)); $("title").click(); say("and start just starts", GAME.S.state === "play" && !PICK.on); return out; }
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set(), p = await browser.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message));
  const missing = []; p.on("response", r => { if (r.status() === 404 && !/favicon/.test(r.url())) missing.push(r.url()); }); const copy = e => path.join(WEB, "crew/madi." + e);
  await p.route(/crew\/list\.json/, r => { const l = JSON.parse(fs.readFileSync(path.join(WEB, "crew/list.json"))); l.people.push({ name: EXTRA, at: [-3000, 430] }); r.fulfill({ json: l }); }); await p.route(/crew\/somebody\.json/, r => r.fulfill({ json: { ...JSON.parse(fs.readFileSync(copy("json"))), name: EXTRA } })); await p.route(/crew\/somebody\.webp/, r => r.fulfill({ path: copy("webp"), contentType: "image/webp" }));
  await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); const up = () => p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 });
  await p.goto(`http://localhost:${srv.address().port}/`); await up(); const l = await p.evaluate(first, EXTRA); await p.reload(); await up(); l.push(...await p.evaluate(again)); l.push(["nothing's missing", !missing.length, missing.join(" ")]); await browser.close(); srv.close();
  for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); for (const e of broke) console.log("error in the game: " + e); process.exit(l.every(r => r[1]) && !broke.size ? 0 : 1);
})();
