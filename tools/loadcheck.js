// breaks the download every way we know of and makes sure the game either starts anyway or says what's wrong, with a button that works. about two minutes.
// node tools/loadcheck.js
// needs: npm install --no-save playwright
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp", ".woff2": "font/woff2" }, PAGE = "<!DOCTYPE html><h1>sign in to your router</h1>";
let poison = false;      // the server hands out a sign in page instead of core.js, and tells the browser to hang on to it
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]); if (poison && u === "/core.js") { r.writeHead(200, { "content-type": "text/html", "cache-control": "max-age=9999" }); return r.end(PAGE); }
  fs.readFile(path.join(WEB, u.replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(u) || ".html"] || "application/octet-stream" }); r.end(b); }); }).listen(0);
const out = [], say = (what, ok, more = "") => out.push([what, !!ok, more]), hang = () => {}, gone = r => r.abort(), page = r => r.fulfill({ contentType: "text/html", body: PAGE }), empty = r => r.fulfill({ contentType: "text/javascript", body: "" });
const look = p => p.evaluate(() => ({ up: !document.getElementById("title").hidden && document.getElementById("load").hidden, over: LOAD.over, t: document.getElementById("loadt").textContent, go: !document.getElementById("l-go").hidden }));
const nogl = () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); }; };
const CASES = [      // what, which file, what happens to it, and what the screen should say. nothing means the game starts anyway
  ["the map never comes", /\/map\.json/, hang, /map\.json didn't get here/], ["the map's a web page", /\/map\.json/, page, /map\.json didn't get here/], ["the map's blocked", /\/map\.json/, gone, /map\.json didn't get here/],
  ["three.js is blocked", /three\.min/, gone, /three\.min\.js/], ["a script's blocked", /\/net\.js/, gone, /net\.js/], ["a script's a web page", /\/core\.js/, page, /core\.js/], ["a script's empty", /\/net\.js/, empty, /couldn't start/],
  ["one person's picture never comes", /people-tee/, hang], ["the photo never comes", /real\.json/, hang], ["the letters never come", /\/fonts\//, hang], ["no 3d at all", null, nogl, /graphics card/],
  ["somebody else's script got stuck in the page and it's blocked", /:\d+\/$/, async r => { const q = await r.fetch(); r.fulfill({ response: q, body: (await q.text()).replace("</body>", '<script defer src="https://counter.invalid/beacon.js"></script></body>') }); }]];
(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), url = `http://localhost:${srv.address().port}/`;
  const open = async (still = true) => { const p = await (await browser.newContext({ viewport: { width: 1000, height: 560 } })).newPage(); p.setDefaultTimeout(100000); if (still) await p.addInitScript(() => { const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) P[n] = () => {}; }); return p; };
  const settled = p => p.waitForFunction(() => typeof LOAD !== "undefined" && (LOAD.over || document.getElementById("title") && !document.getElementById("title").hidden)), outside = [];
  const broken = async ([what, file, how, want]) => {
    const p = await open(); p.on("request", r => { if (!r.url().startsWith(url) && !/^(data|blob):|counter\.invalid/.test(r.url())) outside.push(r.url()); }); if (file) await p.route(file, how); else await p.addInitScript(how);
    await p.goto(url, { waitUntil: "commit" }); await settled(p); if (how === empty) await p.waitForTimeout(3000); const s = await look(p); say(what + (want ? ", so it says so" : ", and it starts anyway"), want ? s.over && s.go && want.test(s.t) : s.up && !s.over, s.t.slice(0, 60)); await p.context().close();
  };
  const slow = async () => { const p = await open(); await p.route(/\/core\.js/, hang); await p.goto(url, { waitUntil: "commit" }); await p.waitForFunction(() => /nothing's coming down/.test(document.getElementById("loadt").textContent)); say("a script that never comes gets a message and a button while it waits", (await look(p)).go); await p.context().close(); };
  const again = async () => {
    const p = await open(), next = async f => { const n = p.waitForNavigation({ waitUntil: "commit" }); await f(); await n; await settled(p); };
    poison = true; await p.goto(url); poison = false; await p.reload(); say("a bad copy the browser saved lives through a refresh", (await look(p)).over); await next(() => p.click("#l-go")); say("try again gets rid of it", (await look(p)).up);
    await p.evaluate(() => { SAVE.picked = 2; MAIN.play(); SAVE.cash = 1234; MAIN.warp(-1500, 500); }); await p.waitForTimeout(1500); const at = await p.evaluate(() => [car.x, car.y]);
    await p.evaluate(() => document.querySelector("#gl canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext()); await p.waitForFunction(() => LOAD.over); say("the graphics card quits and it says so", /graphics card quit/.test((await look(p)).t));
    await next(() => p.keyboard.press("Enter")); await p.evaluate(() => document.getElementById("title").click()); await p.waitForTimeout(500); const b = await p.evaluate(() => [car.x, car.y, SAVE.cash, GAME.S.state]); say("enter puts you back where you were, money and all", Math.hypot(b[0] - at[0], b[1] - at[1]) < 30 && b[2] === 1234 && b[3] === "play", b.join(", "));
  };
  await again(); const todo = [slow, ...CASES.map(c => () => broken(c))]; await Promise.all([0, 1, 2].map(async () => { while (todo.length) await todo.shift()(); }));
  say("nothing comes from anybody else's site", !outside.length, outside[0]); await browser.close(); srv.close();
  for (const [what, ok, more] of out) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); process.exit(out.every(r => r[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
