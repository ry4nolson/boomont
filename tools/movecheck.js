// does your save make it from the old address to the new one? pretends to be both of them and plays the real game.
// node tools/movecheck.js
// needs: npm install --no-save playwright three@0.158.0. under a minute.
const fs = require("fs"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web"), OLD = "https://boomont.beard.workers.dev", NEW = "https://play.boomont.com";
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp", ".md": "text/markdown", ".woff2": "font/woff2" };
function setup() {
  let t = 0; const Q = []; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(s) { for (let i = 0; i < s * 60; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {};
}
const MINE = { cash: 4321, done: { good: 1 }, vol: 0.4, quality: "low", crime: true, spots: [{ n: "home & 'garden' #1?", x: 10, y: 20, k: 6 }], me: "adam", picked: 2, name: "bo", ink: { adam: { arm: "409" } } };
(async () => {
  let bad = 0; const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), parts = [], part = f => parts.push(f);
  const go = async f => {
    const out = [], say = (w, ok, more = "") => { if (!ok) bad++; out.push(`${ok ? "ok  " : "BAD "}  ${w}${ok || !more ? "" : "  (" + more + ")"}`); };
    const c = await browser.newContext(), dead = new Set(), hops = [], broke = []; await c.addInitScript(setup);
    await c.route("**/*", r => {
      const u = new URL(r.request().url()); if (dead.has(u.origin) || ![OLD, NEW].includes(u.origin)) return r.abort(); if (r.request().isNavigationRequest()) hops.push(u.origin === OLD ? "old" + u.pathname : "new" + u.pathname);
      let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html"; if (p === "/carry") p = "/carry.html"; const file = path.join(WEB, p); if (!fs.existsSync(file)) return r.fulfill({ status: 404, body: "" }); r.fulfill({ path: file, contentType: TYPES[path.extname(file)] || "application/octet-stream", headers: u.pathname === "/carry" ? { "access-control-allow-origin": "*" } : {} });
    });
    const p = await c.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.push(e.message));
    const put = async (at, o) => { await p.goto(at + "/changelog.md"); await p.evaluate(o => { for (const k in o) localStorage.setItem(k, typeof o[k] === "string" ? o[k] : JSON.stringify(o[k])); }, o); hops.length = 0; };
    const settle = async () => { let n = -1; while (n !== hops.length) { n = hops.length; await p.waitForTimeout(3500); } await p.waitForFunction(() => typeof UPDATE !== "undefined" && !document.getElementById("title").hidden && UPDATE.mine, null, { polling: 200 }); };
    const visit = async u => { hops.length = 0; await p.goto(u).catch(e => { if (!/interrupted|ERR_ABORTED/.test(e.message)) throw e; }); await settle(); };
    try { await f({ say, p, c, dead, hops, put, visit, save: () => p.evaluate(() => ({ ...SAVE })) }); } catch (e) { say("fell over: " + e.message.split("\n")[0], false); } say("  nothing broke", !broke.length, broke.join(" | ")); console.log(out.join("\n")); await c.close();
  };
  part(async ({ say, p, hops, put, visit, save }) => {
    const at = { x: 100, y: 100, z: 0, a: 1 }; await put(OLD, { "gtb-save": MINE, "gtb-back": { t: Date.now(), at, v: null, in: false, guns: {}, hp: 77 } }); await visit(NEW + "/?with=abcdefgh23");
    const s = await save(); say("the save comes over, all of it", Object.keys(MINE).every(k => JSON.stringify(s[k]) === JSON.stringify(MINE[k])), JSON.stringify(s)); say("so does where you were", await p.evaluate(() => UPDATE.waiting)); say("the friend's code is still on the link, and the save isn't", p.url() === NEW + "/?with=abcdefgh23", p.url()); say("one trip: " + hops.join(", "), hops.join() === "new/,old/carry,new/");
    await p.evaluate(() => { SAVE.cash = 5; window.save(); }); await visit(NEW + "/"); say("next time it stays put and keeps the new save", hops.length === 1 && (await save()).cash === 5, hops.join());
  });
  part(async ({ say, hops, visit, save, p }) => { await visit(NEW + "/"); say("never played: one trip, then a fresh start", hops.length === 3 && (await save()).cash === 0 && p.url() === NEW + "/", hops.join()); });
  part(async ({ say, hops, dead, visit, put, save }) => {
    await put(OLD, { "gtb-save": MINE }); dead.add(OLD); await visit(NEW + "/"); say("old address is down: the game still opens", hops.length === 1); dead.clear(); await visit(NEW + "/"); say("and it gets the save the next time", (await save()).cash === 4321);
  });
  part(async ({ say, put, visit, save }) => { await put(OLD, { "gtb-save": MINE }); await put(NEW, { "gtb-save": { ...MINE, cash: 9, done: { good: 1, k9: 1 } } }); await visit(NEW + "/"); say("played at both: the one that got further wins", (await save()).cash === 9); });
  part(async ({ say, visit, save, p }) => { const x = encodeURIComponent(JSON.stringify({ "gtb-save": JSON.stringify({ cash: 666 }) })); await visit(NEW + "/#carry=aaaaaaaaaaaaaaaa." + x); await visit(NEW + "/#carry=aaaaaaaaaaaaaaaa." + x); say("somebody else's link can't hand you a save", (await save()).cash === 0); });
  part(async ({ say, put, visit, save }) => { await put(OLD, { "gtb-save": "{half a", "gtb-cash": "250" }); await visit(NEW + "/"); say("a broken old save doesn't stop anything", (await save()).cash === 250); });
  if (/location\.hostname === OLD/.test(fs.readFileSync(path.join(WEB, "index.html"), "utf8"))) {
    part(async ({ say, p, put, visit, save, hops }) => { await put(OLD, { "gtb-save": MINE }); await visit(OLD + "/?town=lumberton"); say("the old address sends you over with your save and your link: " + hops.join(", "), p.url() === NEW + "/?town=lumberton" && (await save()).cash === 4321, p.url()); await visit(OLD + "/"); say("and straight over after that", hops.join() === "old/,new/" && p.url() === NEW + "/", hops.join()); });
    part(async ({ say, p, put, dead, visit, save }) => { await put(OLD, { "gtb-save": MINE }); dead.add(NEW); await visit(OLD + "/"); say("new address is down: the old one's still the game", p.url() === OLD + "/" && (await save()).cash === 4321); });
  }
  const next = async () => { while (parts.length) await go(parts.shift()); }; await Promise.all([next(), next(), next(), next()]);
  await browser.close(); console.log(bad ? `${bad} bad` : "all good"); process.exit(bad ? 1 : 0);
})();
