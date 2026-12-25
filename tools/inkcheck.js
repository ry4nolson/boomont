// do the tattoo shops work? opens the real game, walks up to all three, gets inked, gets it lasered off, and checks what it did.
// node tools/inkcheck.js
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(crime) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime, cash: 500, picked: 2, me: "ryan" }));
}
async function run(crime) {
  const out = [], S = GAME.S, say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), step = s => __k.step(Math.round(s * 60)), fee = n => crime ? n : 0, el = id => document.getElementById(id), tap = c => window.dispatchEvent(new KeyboardEvent("keydown", { code: c, bubbles: true }));
  for (let i = 0; i < 300 && !(FOLK.data.people.some(p => p.name === "ryan") && CREW.done); i++) await new Promise(r => setTimeout(r, 100));
  const real = R3.frame; R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; env.trafficMul = 0; MAIN.play(); step(1); if (car !== player) GAME.leave(true); step(0.5);
  const stand = (s, d = 0) => { player.x = s.door.x + Math.sin(s.door.a) * d; player.y = s.door.y - Math.cos(s.door.a) * d; player.z = 0; player.vx = player.vy = 0; };
  say("three shops, all with a door you can stand at", INK.SHOPS.length === 3 && INK.SHOPS.every(s => s.door && !buildingAt(s.door.x, s.door.y)), INK.SHOPS.map(s => s.n).join(", "));
  for (const s of INK.SHOPS) {
    stand(s, 8); step(0.5); const was = { hour: env.hour, cash: SAVE.cash }; stand(s); step(0.1); say(`${s.n} opens when you walk up`, INK.on && !el("ink").hidden && el("hud").hidden, el("i-name").textContent); if (!INK.on) continue;
    tap("Enter"); say("  it ignores the key you were already mashing", !INK.at.busy); step(0.6);
    const seen = new Set(); for (let i = 0; i < 12; i++) { seen.add(INK.at.d); tap("ArrowRight"); } say("  you can look through everything on the wall", s.what.every(k => seen.has(k)), seen.size); while (INK.at.i) tap("ArrowLeft");
    const at = INK.at.at; tap("ArrowDown"); say("  and pick where it goes", INK.at.sites.length < 2 || INK.at.at !== at, INK.at.sites.join(" ")); if (INK.at.at !== at) tap("ArrowUp");
    const same = INK.own()[at]; tap("Enter"); say("  no leaving while the needle's in", (tap("Escape"), INK.on)); step(3); say(crime ? "  it's $60" : "  it's free with cops off", was.cash - SAVE.cash === fee(60), was.cash - SAVE.cash); say("  and it's on you", INK.own()[at] === s.what[0] && same !== s.what[0], at + ": " + INK.own()[at]);
    say("  it's in the save", JSON.parse(localStorage.getItem("gtb-save")).ink.ryan[at] === s.what[0]); step(0.6); tap("Escape"); say("  leaving puts it all back", !INK.on && el("ink").hidden && !el("hud").hidden && !env.cine && Math.abs(env.hour - was.hour) < 0.1); step(1); say("  it doesn't grab you again while you're standing there", !INK.on);
  }
  { const s = INK.SHOPS[0], cash = SAVE.cash; stand(s, 8); step(0.5); stand(s); step(0.8); const at = INK.at.at; for (let i = 0; i < 9 && INK.at.d; i++) tap("ArrowRight"); say("the laser's there if you've got one", INK.at.d === ""); tap("Enter"); step(3); say("it takes it off" + (crime ? " for $40" : ""), !INK.own()[at] && cash - SAVE.cash === fee(40), cash - SAVE.cash); INK.close(); }
  if (crime) { const s = INK.SHOPS[1]; stand(s, 8); step(0.5); SAVE.cash = 5; stand(s); step(0.8); tap("Enter"); step(0.2); say("no money, no tattoo", !INK.at.busy && SAVE.cash === 5 && /they take cash/.test(el("i-say").textContent), el("i-say").textContent); INK.close(); SAVE.cash = 500; stand(s, 8); step(0.5); S.stars = 2; stand(s); __k.step(3); say("not with cops on you", !INK.on && /cops/.test(GAME.hint), GAME.hint); S.stars = 0; }
  { const s = INK.SHOPS[2]; const v = cars.find(c => c.type === "ratrod" && !c.away); const q = { x: s.door.x + Math.sin(s.door.a) * 3, y: s.door.y - Math.cos(s.door.a) * 3, vx: 0, vy: 0, z: 0 }; Object.assign(v, q); stand(s, 6); GAME.enterNow(v); Object.assign(v, q); step(0.4); say("not through the car window", !INK.on && /window/.test(GAME.hint), GAME.hint); }
  // everybody you can be
  const own = { ryan: ["armL", "armR", "upL", "calfL", "calfR"] }; let worst = 0; for (const p of FOLK.data.people) { if (["maloo", "moon"].includes(p.name)) continue; const t = performance.now(), l = INK.bare(p.name); worst = Math.max(worst, performance.now() - t); if (!l.length || l.some(k => !INK.piece(p, p.name, k)) || (own[p.name] || []).some(k => l.includes(k))) say(p.name + " has somewhere to put one", false, l.join(" ")); }
  say("everybody's got somewhere to put one, and ryan's real ones are left alone", !out.some(q => /somewhere/.test(q[0]) && !q[1]), "slowest " + worst.toFixed(0) + " ms");
  say("junk from a friend or an old save gets thrown out", JSON.stringify(INK.good({ face: "mama", brow: "nope", tail: "mama", neck: 5, __proto__: { shinL: "mama" }, armL: "constructor" }, "sara")) === '{"face":"mama"}' && JSON.stringify(INK.good("x")) === "{}" && JSON.stringify(INK.good({ armL: "mama" }, "ryan")) === "{}");
  for (const k in INK.ART) if (!INK.SHOPS.some(s => s.what.includes(k))) say(k + " is on somebody's wall", false);
  // for real this time, with everything on. it has to compile and it has to show up
  SAVE.ink = { ryan: { shinL: "mama", brow: "engine" } }; if (car !== player) GAME.leave(true); step(0.5); R3.frame = real; __k.step(4); const on = [...INK.meshes].filter(([, m]) => m && m.n).map(([k]) => k); say("it gets drawn", on.length === 2, on.join(" "));
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set();
  const one = async crime => {
    const c = await browser.newContext(), p = await c.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message)); p.on("console", m => /WebGLProgram|Shader Error/.test(m.text()) && broke.add(m.text().slice(0, 300)));
    await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup, crime); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 });
    return p.evaluate(run, crime);
  };
  const all = await Promise.all([false, true].map(one)); await browser.close(); srv.close();
  all.forEach((l, k) => { console.log(k ? "\ncops on" : "cops off"); for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); });
  for (const e of broke) console.log("error in the game: " + e); process.exit(all.flat().every(r => r[1]) && !broke.size ? 0 : 1);
})();
