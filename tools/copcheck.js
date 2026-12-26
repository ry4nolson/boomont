// are the cops all somebody, and do the extra ones leave the phone alone? gets the real game chased and looks at who shows up.
// node tools/copcheck.js      about a minute. needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup(phone) {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 9; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 30; for (const f of Q.splice(0)) f(t); } } };
  const mm = window.matchMedia.bind(window); window.matchMedia = q => q === "(pointer: coarse)" ? { matches: phone, addEventListener() { } } : mm(q);
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime: true, picked: 99 }));
}
async function chase(phone) {
  const out = [], say = (n, ok, d = "") => out.push([n, !!ok, String(d)]), wait = ms => new Promise(r => setTimeout(r, ms)), S = GAME.S, extra = () => FOLK.data.people.map(p => p.name).filter(n => /^cop\d/.test(n)), run = async n => { for (let i = 0; i < n; i++) { __k.step(15); await wait(15); } };
  MAIN.play(); S.god = true; await run(10); say("no police, no extra cops loaded", !extra().length, extra()); const met = new Map(); let turned = 0, most = 0, seen = new Set(), feet = 0;
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < 45; i++) { S.lockHeat = 1; if (S.stars < 2) GAME.setStars(2); player.hp = 100; S.busted = S.dead = 0; await run(1); for (const p of [...people, ...cars.filter(v => v.driver && v.who).map(v => v.who)]) if (p.cop && p.who) { if (met.has(p) && met.get(p) !== p.who) turned++; met.set(p, p.who); seen.add(p.who); if (people.includes(p)) feet++; } most = Math.max(most, extra().length); }
    S.lockHeat = 0; GAME.setStars(0); for (const l of [cars, people]) for (let i = l.length - 1; i >= 0; i--) if (l[i] !== car && l[i] !== player && (l[i].cop || l[i].type === "cop" || l[i].type === "swat")) l.splice(i, 1); await run(60); if (!cars.some(v => v.type === "cop" && Math.hypot(v.x - car.x, v.y - car.y) < 220)) say(`chase ${k + 1} over, they're unloaded`, !extra().length, extra());
  }
  say("cops got out and walked around", feet > 10, feet); say("they're not all the same guy", seen.size >= 3, [...seen]); say("nobody turned into somebody else", !turned, turned); say(phone ? "a phone only holds one extra" : "a computer holds all of them", phone ? most === 1 : most === 3, most); return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }); let bad = 0;
  await Promise.all([true, false].map(async phone => {
    const p = await b.newPage({ viewport: { width: 915, height: 412 } }); p.setDefaultTimeout(180000); p.on("pageerror", e => { bad++; console.log("error:", e.message); }); await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.addInitScript(setup, phone);
    await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 }); const l = await p.evaluate(chase, phone); console.log(phone ? "phone" : "computer"); for (const [n, ok, d] of l) { if (!ok) bad++; console.log(ok ? "  ok  " : "  BAD ", n, d && `(${d})`); }
  }));
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error("the check itself broke:", e.message); process.exit(2); });
