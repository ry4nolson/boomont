// does anything on the big map cover anything else, and can you still tap every place? opens the real game at phone and computer sizes.
// node tools/mapcheck.js [--shots folder] [--web folder]
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright");
const args = process.argv.slice(2), arg = (n, d) => { const i = args.indexOf("--" + n); return i < 0 ? d : args[i + 1]; }, WEB = path.resolve(arg("web", path.join(__dirname, "../web"))), SHOTS = arg("shots", ""), FONT = path.join(__dirname, "../site/fonts/barlow-condensed-latin-800-normal.woff2");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp", ".woff2": "font/woff2" };
// sideways has a camera hole on the left, like most phones
const SIZES = { sideways: [915, 412], "small phone": [667, 375], upright: [412, 915], computer: [1440, 900] };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn but the map
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime: true, cash: 500 }));
}
// everything wrong with what's on the map right now. in the page
function look() {
  const { marks, names, walls } = HUD.onMap, hit = (a, b) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1], bad = [], W = innerWidth, H = innerHeight, up = names.filter(l => l.box); let lost = [];
  up.forEach((l, i) => {
    const b = l.box, n = l.l.n; if (b[0] < 0 || b[1] < 0 || b[0] + b[2] > W || b[1] + b[3] > H) bad.push(n + " runs off the edge"); for (const o of up.slice(i + 1)) { if (hit(b, o.box)) bad.push(`${n} is on ${o.l.n}`); if (TAGS.cuts(o.line, b) || TAGS.cuts(l.line, o.box)) bad.push(`there's a line through ${n} or ${o.l.n}`); } for (const w of walls) if (hit(b, w)) bad.push(n + " is under a button");
    for (const m of marks) if (hit(b, [m.x - m.r, m.y - m.r, 2 * m.r, 2 * m.r])) bad.push(`${n} is on the marker for ${m.q ? m.q.n : m.me ? "you" : "a friend or the target"}`);
  });
  const seen = m => m.x > 0 && m.y > 0 && m.x < W && m.y < H; for (const l of names) if (!l.box && seen(l.at)) lost.push(l.l.n); return { bad, lost, up: up.length, far: Math.max(0, ...up.map(l => Math.hypot(l.line[2] - l.line[0], l.line[3] - l.line[1]))) };
}
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html"); fs.readFile(path.join(WEB, u), (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": TYPES[path.extname(u)] || "application/octet-stream" }); r.end(b); }); }).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set(); let fails = 0;
  const one = async ([size, [width, height]]) => {
  const out = [], p = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 })).newPage(), say = (what, ok, more = "") => { if (!ok) fails++; out.push(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); }; p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message));
  await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.request().url().includes("css") ? r.fulfill({ contentType: "text/css", body: `@font-face{font-family:"Barlow Condensed";font-weight:400 800;src:url(data:font/woff2;base64,${fs.readFileSync(FONT, "base64")})}` }) : r.abort());
  await p.addInitScript(setup); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 });
  await p.evaluate(async () => { MAIN.play(); __k(5); await document.fonts.ready; }); const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, n.replace(/ /g, "-") + ".png") }); } };
  if (args.includes("--only-shots")) { await p.evaluate(() => { SAVE.spots = [{ n: "my spot", x: -4000, y: -800, k: 6 }]; HUD.openMap(false); HUD.openMap(true); }); await shot(size); return out; }
    for (const saved of [0, 1]) {
      await p.evaluate(s => { const L = WORLD.landmarks; if (innerWidth === 915) document.documentElement.style.setProperty("--sl", "61px"); SAVE.spots = s ? [0, 9].map(i => ({ n: "my spot", x: L[i].gx + 150, y: L[i].gy, k: 6 })) : []; HUD.setPick(null); HUD.openMap(false); HUD.openMap(true); }, saved); const q = await p.evaluate(look); if (saved) await shot(size); const what = `${size}, just opened${saved ? ", with saved spots" : ""}`;
      say(what + ": nothing's covered", !q.bad.length, q.bad.join(", ")); say(what + ": the names are there", q.lost.length <= (size === "small phone" ? 7 : 3), `${q.up} names, longest line ${Math.round(q.far)} px${q.lost.length ? ". just a dot till you zoom in: " + q.lost.join(", ") : ""}`);
    }
    // drag and zoom all over
    const all = await p.evaluate(look => { look = eval("(" + look + ")"); const { view } = HUD.onMap, B = MAP.bounds, was = { ...view }, bad = new Set(); let n = 0, ms = 0, full = 0, worst = 0, up = 0, lost = 0; for (const s of [0.5, 0.75, 1, 1.5, 2.5, 5]) for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) { view.x = B[0] + (B[2] - B[0]) * i / 6; view.y = B[1] + (B[3] - B[1]) * j / 6; view.s = was.s * s; const t = performance.now(); HUD.lay(true); const e = performance.now() - t; look().bad.forEach(b => bad.add(b)); const t2 = performance.now(); HUD.lay(); full = Math.max(full, performance.now() - t2); ms += e; worst = Math.max(worst, e); n++; const q = look(); q.bad.forEach(b => bad.add(b)); up += q.up; lost += q.lost.length; } Object.assign(view, was); HUD.zoomMap(1); return { bad: [...bad], n, ms: ms / n, full, worst, up, lost }; }, look.toString());
    say(`${size}, ${all.n} other looks at it: nothing's covered`, !all.bad.length, all.bad.slice(0, 6).join(", ")); out.push(`      ${all.lost} of ${all.up + all.lost} names had no room there. ${all.ms.toFixed(1)} ms to place them while it moves, ${all.full.toFixed(0)} at worst once it stops`);
    // real taps. on every name, then on every marker, then zoomed in on each place
    const tap = async (x, y) => { await p.mouse.click(x, y); return p.evaluate(() => HUD.waypoint && { n: HUD.waypoint.n, x: HUD.waypoint.x, y: HUD.waypoint.y }); }, miss = [], under = new Set(); let taps = 0;
    const where = () => p.evaluate(() => { const { marks, names, walls } = HUD.onMap, l = names.filter(l => l.box).map(l => ({ x: l.box[0] + l.box[2] / 2, y: l.box[1] + l.box[3] / 2, n: l.at.q.n, gx: l.at.q.x })); for (const m of marks) if (m.q && m.x > 2 && m.y > 2 && m.x < innerWidth - 2 && m.y < innerHeight - 2 && !walls.some(w => TAGS.hit([m.x, m.y, 0, 0], w))) l.push({ x: m.x, y: m.y, n: m.q.n, gx: m.q.x }); return l; });
    await p.evaluate(() => { SAVE.spots = []; HUD.setPick(null); HUD.openMap(false); HUD.openMap(true); }); const n = (await where()).length;
    for (let i = 0; i < n; i++) { await p.evaluate(() => { HUD.setPick(null); HUD.openMap(false); HUD.openMap(true); }); const s = (await where())[i]; if (!s) continue; const g = await tap(s.x, s.y); taps++; for (const b of (await p.evaluate(look)).bad) under.add(b); if (!g || g.n !== s.n || Math.abs(g.x - s.gx) > 1) miss.push(`${s.n} gave ${g ? g.n : "nothing"}`); } say(`${size}: ${taps} taps all picked the right place`, !miss.length, miss.join(", ")); say(`${size}: nothing's covered with a place picked`, !under.size, [...under].slice(0, 6).join(", "));
    await p.evaluate(() => { HUD.setPick(null); HUD.openMap(false); HUD.openMap(true); }); const x0 = await p.evaluate(() => HUD.onMap.view.x); await p.mouse.move(width / 2, height / 2); await p.mouse.down(); await p.mouse.move(width / 2 + 60, height / 2, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(300); const gone = await p.evaluate(() => [HUD.onMap.view.x, document.getElementById("maphelp").hidden, !HUD.waypoint]); say(`${size}: dragging moves it, picks nothing, and the tip goes away`, gone[0] < x0 && gone[1] && gone[2]);
    const hid = await p.evaluate(() => { HUD.setPick(null); const { view } = HUD.onMap, out = []; for (const l of WORLD.landmarks) { view.s = 0.4; view.x = l.x; view.y = l.y; HUD.lay(); if (!HUD.onMap.names.some(q => q.l === l && q.box)) out.push(l.n); } return out; }); say(`${size}: zoom in on any place and its name's there`, !hid.length, hid.join(", ")); return out;
  };
  for (const l of await Promise.all(Object.entries(SIZES).map(one))) console.log(l.join("\n")); await browser.close(); srv.close(); for (const e of broke) console.log("error in the game: " + e); process.exit(fails || broke.size ? 1 : 0);
})().catch(e => { console.error("the check itself broke: " + e.message); process.exit(2); });
