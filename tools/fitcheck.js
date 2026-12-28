// does the game turn itself down on a slow phone, and quit doing it once it's good? about two minutes.
// node tools/fitcheck.js [--shots folder]
// speed: it feeds the pacer made up frame times from phones between "ryan's" and "ancient" and watches what it does for ten minutes of play each.
// memory: it opens the game on a phone that says it's small, one that died last time and one that got put away nicely, and weighs the pictures.
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web"), SHOTS = process.argv.includes("--shots") && process.argv[process.argv.indexOf("--shots") + 1];
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" }, srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
const out = [], say = (what, ok, more = "") => out.push([what, !!ok, more]);
function setup([gb, fit, pad]) {      // a phone, frames stepped by hand. pad: an ipad, which says it's a mac and won't say how much memory it has. "mouse" is one in a keyboard case
  if (pad) for (const [k, v] of [["platform", "MacIntel"], ["maxTouchPoints", 5]]) Object.defineProperty(navigator, k, { get: () => v, configurable: true });
  const mm = window.matchMedia; window.matchMedia = q => /coarse/.test(q) ? { matches: pad !== "mouse", addEventListener() {} } : mm.call(window, q); Object.defineProperty(navigator, "deviceMemory", { get: () => gb || undefined, configurable: true });
  if (fit && !sessionStorage.did) { sessionStorage.did = 1; localStorage.setItem("gtb-fit", JSON.stringify(fit)); } const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = n => { for (let i = 0; i < n; i++) { t += 1000 / 30; for (const f of Q.splice(0)) f(t); } };
  const P = WebGL2RenderingContext.prototype, st = P.texStorage2D; window.__draw = false; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer"]) { const f = P[n]; P[n] = function (...a) { if (window.__draw) f.apply(this, a); }; } window.__tex = 0; P.texStorage2D = function (g, l, f, w, h) { if (l > 1) window.__tex += w * h * 4 * 4 / 3; return st.apply(this, arguments); };
}
// what a frame costs: how hard the picture is at full size, and how long our code takes. fewer pixels and lower levels make the first one cheaper, fewer cars the second
function speeds() {
  const PX = [0.8, 0.8, 0.72, 0.55, 0.5], EXTRA = [1.2, 1, 0.85, 0.8, 0.65], res = {}; let t = 1e7, sd = 409; const dice = () => (sd = (sd * 16807) % 2147483647) / 2147483647; MAIN.play(); env.camMode = 2;
  for (const [name, work, js, noise, from] of [["fast phone", 12, 6, 0], ["ryan's phone", 26, 14, 0], ["ryan's phone, stuck on low", 26, 14, 0, 4], ["one with hiccups", 26, 14, 0.03], ["old phone", 60, 12, 0], ["ancient phone", 150, 30, 0], ["slow brain, fine picture", 20, 38, 0], ["an old ipad before it had a chance", 200, 45, 0]]) {
    FIT.settled(0); MAIN.setQual("auto"); if (from) MAIN.setLevel(from); const t0 = t, log = []; let was = "", late = 0, n = 0; const last = [];
    while (t - t0 < 600e3) {
      const gpu = work * (PX[MAIN.level] * (1 - MAIN.soft / 10) / 0.8) ** 2 * EXTRA[MAIN.level], code = js * [1, 0.8, 0.62][MAIN.few], cap = MAIN.pace === 30 ? 2 : 1, ms = Math.max(cap, Math.ceil((Math.max(gpu, code) + (dice() < noise ? 25 : 0)) / 16.7)) * 16.7;
      t += ms; MAIN.watch(ms, t, code); if (t - t0 > 60e3) { n++; if (ms > 38) late++; } const k = [MAIN.level, MAIN.soft, MAIN.few].join(); if (k !== was) { log.push([Math.round((t - t0) / 1000), k]); was = k; }
    }
    res[name] = { log, late: late / n, level: MAIN.level, soft: MAIN.soft, up: from && (log.find(l => l[1][0] === "1") || [Infinity])[0] };
  }
  FIT.settled(0); MAIN.setQual("auto"); return res;
}
(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), url = `http://localhost:${srv.address().port}/`, errs = [];
  const open = async (gb, fit, pad) => { const c = await browser.newContext(pad ? { viewport: { width: 1080, height: 740 }, screen: { width: 1080, height: 810 }, deviceScaleFactor: 2 } : { viewport: { width: 915, height: 412 }, deviceScaleFactor: 2.6 }), p = await c.newPage(); p.setDefaultTimeout(60000); p.on("pageerror", e => errs.push(e.message)); await p.addInitScript(setup, [gb, fit, pad]); await go(p); return p; };
  const go = async p => { await p.goto(url); await p.waitForFunction(() => typeof MAIN !== "undefined" && !document.getElementById("title").hidden, null, { polling: 200 }); };
  // people keep showing up for a few seconds after the title does. weigh it before they're all here and the number depends on how busy this computer is
  const mb = async p => { await p.evaluate(async () => { for (let i = 0, was = -1, same = 0; i < 60 && same < 4; i++) { __k(2); const n = CREW.folks.length + CREW.pets.length + __tex; same = n === was ? same + 1 : 0; was = n; await new Promise(r => setTimeout(r, 500)); } }); return weigh(p); }, weigh = p => p.evaluate(() => { __k(2); R3.scene.traverse(m => { for (const q of [m.material].flat()) if (q) for (const k in q) if (q[k] && q[k].isTexture && q[k].image) try { R3.renderer.initTexture(q[k]); } catch (e) {} }); return [Math.round(__tex / 1048576), FIT.small, MAIN.level]; });
  const shot = async (p, n) => { if (!SHOTS) return; await p.evaluate(() => { document.getElementById("title").hidden = true; MAIN.warp(-912, 344); env.frozen = true; env.hour = 15; MAIN.setCam(2); __k(60); }); await p.waitForTimeout(1500); await p.evaluate(() => { __draw = true; __k(3); __draw = false; }); await p.screenshot({ path: path.join(SHOTS, n + ".png"), scale: "css" }); };
  const jobs = [async () => {
    const p = await open(8), [m, small] = await mb(p); say("a normal phone gets everything", small === 0, m + " mb"); await p.evaluate(() => { MAIN.play(); __k(5); });
    await p.reload(); await p.waitForFunction(() => typeof FIT !== "undefined", null, { polling: 200 }); say("leaving on purpose isn't dying", await p.evaluate(() => FIT.small) === 0); out.mb = m;
    await p.waitForFunction(() => typeof MAIN !== "undefined" && !document.getElementById("title").hidden, null, { polling: 200 }); await shot(p, "small0"); const r = await p.evaluate(speeds);
    { const q = r["ryan's phone, stuck on low"]; delete r["ryan's phone, stuck on low"]; say("one that can hold 30 and got stuck on low climbs out in five minutes", q.up < 300 && q.level === 1 && q.late < 0.04, `there at ${q.up} s, ${(q.late * 100).toFixed(1)}% late`); say("with room left over it gets sharper than it started", r["fast phone"].soft < 0, r["fast phone"].soft); }
    say("high on a phone is one a phone can run", await p.evaluate(() => { MAIN.setQual("high"); const l = MAIN.level; MAIN.setQual("auto"); return l; }) === 1);
    for (const n in r) { const { log, late, level } = r[n], moves = log.filter(l => l[0] > 30).length, quick = log.filter(l => l[0] <= 30).pop()[0]; say(`${n}: under 4% late after a minute`, late < 0.04, (late * 100).toFixed(1) + "%"); say(`${n}: settled in 30 seconds and sits still`, moves <= 12, `done at ${quick} s, then ${moves} small changes in ten minutes. level ${level}`); }
    say("a fast phone doesn't get turned down", r["fast phone"].level <= 1 && r["ryan's phone"].level === 1);
  }, async () => { const p = await open(4), [m, small] = await mb(p); await shot(p, "small1"); out.one = m; say("a 4 gb phone gets smaller pictures", small === 1, m + " mb"); },
  async () => { const p = await open(8, { up: 1, died: 1, level: 3, n: 1 }), [m, small, level] = await mb(p); await shot(p, "small2"); out.two = m; say("one that died twice gets the smallest, and starts where it left off", small === 2 && level === 3, `${m} mb, level ${level}`); },
  async () => {
    const p = await open(0, null, "touch"), [m, small, level] = await mb(p); await shot(p, "ipad"); say("an old ipad starts small", small === 2 && level === 3, `${m} mb, level ${level}`);
    const dots = await p.evaluate(() => [1, 2, 3, 4].map(l => { MAIN.setLevel(l); const c = R3.renderer.domElement; return +(c.width * c.height / 1e6).toFixed(2); })); say("and doesn't draw more dots than a phone could", dots[0] < 2.05 && dots[2] < 0.8 && dots[3] < 0.6, dots.join(" > ") + " million");
    const [slow, ms] = await p.evaluate(() => { MAIN.play(); MAIN.setQual("auto"); MAIN.setLevel(1); let t = 1e7, n = 0; while (MAIN.level < 4 && t < 1e7 + 120e3) { const ms = n++ % 2 ? 230 : 280; t += ms; MAIN.watch(ms, t, 60); } return [MAIN.level, Math.round((t - 1e7) / 1000)]; }); say("4 frames a second gets turned all the way down in 15 seconds", slow === 4 && ms <= 15, ms + " s");
    await p.evaluate(() => { document.querySelector("#gl canvas").dispatchEvent(new Event("webglcontextlost")); }); const died = await p.evaluate(() => localStorage.getItem("gtb-fit")); say("losing the graphics counts as dying", JSON.parse(died).died === 1, died); await p.context().close();
  }, async () => {
    // a hot phone or a dying battery drags it down, and it used to stay there for days
    for (const [ago, want, what] of [[60e3, 4, "a phone that just got turned down stays there"], [3 * 3600e3, 2, "one that's had a few hours off gets another shot"]]) { const p = await open(8, { at: Date.now() - ago, level: 4, n: 1 }), [, , level] = await mb(p); say(what, level === want, "level " + level); await p.context().close(); }
    const p = await open(0, null, "mouse"); say("one with a keyboard case is still an ipad", await p.evaluate(() => FIT.small === 2 && matchMedia("(pointer: coarse)").matches && document.body.classList.contains("touch"))); await p.context().close();
    { const c = await browser.newContext({ viewport: { width: 1080, height: 740 }, screen: { width: 1080, height: 810 }, deviceScaleFactor: 2 }), q = await c.newPage(); q.setDefaultTimeout(60000); q.on("pageerror", e => errs.push(e.message)); await q.addInitScript(setup, [0, null, "touch"]); await q.goto(url + "?stress"); await q.waitForFunction(() => { if (typeof STRESS === "undefined") return false; __k(1); return STRESS.on && MAIN.level === 3; }, null, { polling: 200 }).then(() => say("the stress test starts an old ipad where the game would", true), () => say("the stress test starts an old ipad where the game would", false)); await c.close(); }
    const c = await browser.newContext({ viewport: { width: 915, height: 412 } }), q = await c.newPage(); await q.addInitScript(setup, [8]); await q.goto(url, { waitUntil: "commit" }); await q.waitForFunction(() => typeof FIT !== "undefined", null, { polling: 50 }); say("there's a note out while it's still loading", await q.evaluate(() => JSON.parse(localStorage.getItem("gtb-fit")).up) === 1); await c.close();
  }];
  await Promise.all(jobs.slice(0, 3).map(j => j())); await Promise.all(jobs.slice(3).map(j => j())); say("each step is a real drop", out.one < out.mb * 0.85 && out.two < out.one * 0.75, [out.mb, out.one, out.two].join(" > ") + " mb"); say("no errors", !errs.length, errs[0]);
  await browser.close(); srv.close(); for (const [what, ok, more] of out) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); process.exit(out.every(r => r[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
