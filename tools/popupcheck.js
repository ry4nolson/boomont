// do popups stay off the road? opens the real game at nine phone sizes, drives in every view and looks at where they land.
// node tools/popupcheck.js [393x660]. about three minutes for all of them
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 30; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime: true, cash: 12541, fps: true }));
}
async function run() {
  const out = [], S = GAME.S, $ = n => document.getElementById(n), say = (what, ok, more = "") => out.push([what, !!ok, String(more)]), step = s => __k.step(Math.round(s * 30)), low = $("low"), bad = {}, seen = {};
  const vis = n => { const e = $(n), b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && (n !== "toast" || e.classList.contains("on")) && !!e.textContent.trim(); }, POP = ["toast", "post", "scan"];
  env.trafficMul = 0; NPC.density = 0; MAIN.play(); step(1); NUDGE.soon(1e9); STRESS.on = true; if (car === player) { const rod = cars.find(c => c.type === "ratrod" && !c.away); player.x = rod.x + 2; player.y = rod.y; GAME.enterNow(rod); } step(1);
  // a long straight piece of road, going each way
  const v = car, r = MAP.roads.filter(r => r.c > 0 && r.c <= 5).map(r => { let b = null; for (let i = 0; i + 3 < r.p.length; i += 2) { const l = Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1]); if (!b || l > b.l) b = { l, a: [r.p[i], r.p[i + 1]], b: [r.p[i + 2], r.p[i + 3]] }; } return b; }).filter(b => b && b.l > 90);
  const pickR = f => r.reduce((a, b) => f(b) > f(a) ? b : a), ns = pickR(b => Math.abs(b.b[1] - b.a[1]) / b.l + b.l / 5000), ew = pickR(b => Math.abs(b.b[0] - b.a[0]) / b.l + b.l / 5000), WAYS = [[ns.a, ns.b], [ns.b, ns.a], [ew.a, ew.b], [ew.b, ew.a]];
  const LONG = "i don't know what that is over mainge street but it doesn't have a permit and i've called about it twice now. bring a chair.", put = {
    town: () => HUD.toast("port of last resort", 9), long: () => HUD.toast("the taco place by the interstate. somebody's going to be late, and you can't take that, it says so right on the other side.", 9), radio: () => HUD.scan("monica", "unit 5, that's a red pickup headed north on mainge street at a hundred miles an hour. be careful out there, hon.", 9),
    three: () => HUD.toast("nobody's here till 8. that's when they start setting up.", 9),
    post: () => { $("c-say").textContent = LONG; $("post").hidden = false; }, job: () => HUD.objective("take it to the scrap yard. they're all looking for a red pickup, so outrun them."), };
  // even a corner on a button, the clock or the money is a no
  const corner = b => POPS.walls().some(o => o[4] > 50 && Math.min(b[2], o[2]) - Math.max(b[0], o[0]) > 4 && Math.min(b[3], o[3]) - Math.max(b[1], o[1]) > 4) ? 50 : 0;
  // 40 is all the way on the car and 25 is all the way on the road, so 2 is a corner of it on the shoulder
  const clean = () => { HUD.hush(); HUD.scan(null); $("post").hidden = true; HUD.objective(""); __k.step(2); };
  for (const m of [0, 1, 2, 4]) for (const [w, [a, b]] of WAYS.entries()) for (const sp of [9, 34]) {
    if (SAVE.fps !== !(w % 2)) $("o-fps").click();      // the fps counter shoves the clock over, so half with it and half without
    MAIN.setCam(m); const an = Math.atan2(b[0] - a[0], a[1] - b[1]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), hold = n => { for (let i = 0; i < n; i++) { if (!hold.d || hold.d > L * 0.85) hold.d = L * 0.15; hold.d += sp / 30; Object.assign(v, { x: a[0] + (b[0] - a[0]) * hold.d / L, y: a[1] + (b[1] - a[1]) * hold.d / L, a: an, vx: Math.sin(an) * sp, vy: -Math.cos(an) * sp, av: 0, hp: v.spec.hp }); __k.step(1); } };
    hold.d = L * 0.15; camYaw = an; hold(45);
    for (const k in put) {
      clean(); put[k](); hold(18); const b = low.getBoundingClientRect(), box = [b.left, b.top, b.right, b.bottom], where = `${["down", "tilted", "behind", 0, "seat"][m]} ${"nsew"[w]} ${sp} ${k}`; let n = Math.max(corner(box), POPS.over(box, POPS.walls())); seen[k] = (seen[k] || 0) + (b.height > 0);
      if (!b.height || b.left < 0 || b.top < 0 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1) n = 99; if (n > 2) bad[where] = `${n.toFixed(1)} at ${box.map(Math.round)}`;
    }
  }
  clean(); { const l = Object.entries(bad); say("nothing lands on the car, the road or a button", !l.length, l.length + " of 192. " + l.slice(0, 60).map(q => q.join(": ")).join(" / ")); }
  MAIN.setCam(2); step(1); const roll = s => { for (let i = 0; i < s * 30; i++) { v.vx = Math.sin(v.a) * 34; v.vy = -Math.cos(v.a) * 34; v.x = ns.a[0]; v.y = ns.a[1]; v.hp = v.spec.hp; __k.step(1); } };
  put.town(); put.radio(); put.post(); roll(0.4); say("one at a time", POP.filter(vis).length === 1 && vis("toast"), POP.filter(vis)); HUD.hush(); roll(0.3); say("then the next one", POP.filter(vis).join() === "post", POP.filter(vis));
  const tap = (n, hold = 0) => { const b = $(n).getBoundingClientRect(), o = { clientX: b.left + b.width / 2, clientY: b.top + b.height / 2, pointerId: 5, bubbles: true }, on = document.elementFromPoint(o.clientX, o.clientY) || document.body; on.dispatchEvent(new PointerEvent("pointerdown", o)); on.dispatchEvent(new PointerEvent("pointerup", { ...o, clientX: o.clientX + hold })); roll(0.3); };
  Element.prototype.setPointerCapture = () => {}; tap("post", 60); say("dragging across one doesn't close it", vis("post")); tap("post"); say("tapping a post closes it", !vis("post")); put.town(); roll(0.3); tap("toast"); say("same with a message", !vis("toast")); put.radio(); roll(0.3); tap("scan"); say("same with the radio", !vis("scan")); step(13);
  { clean(); put.long(); roll(1); const e = $("toast"), two = e.scrollHeight > e.clientHeight + 6; roll(2.4); say("you get to read all of a long one", vis("toast") && e.scrollTop + e.clientHeight > e.scrollHeight - 6, two ? "in two parts" : "in one"); }
  { HUD.timer(74); HUD.meter("the truck", 60); roll(0.3); const at = n => $(n).getBoundingClientRect(), hits = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top, l = []; for (const n of ["timer", "meter"]) for (const e of [$("speedo"), $("radar"), $("street"), ...$("tc").querySelectorAll("button")]) { const b = e.getBoundingClientRect(); if (b.width && hits(at(n), b)) l.push(n + " on " + e.id); } say("the clock and the meter aren't on anything", !l.length, l); HUD.timer(null); HUD.meter("", null); }
  clean(); put.job(); roll(5); say("the job's there", vis("obj")); tap("obj"); say("till you tap it", !vis("obj")); HUD.objective("now go back"); roll(0.3); say("a new one still shows", vis("obj")); clean();
  { const time = sp => { HUD.toast("the car's dirty again", 3); let n = 0; while ($("toast").classList.contains("on") && n < 300) { v.vx = Math.sin(v.a) * sp; v.vy = -Math.cos(v.a) * sp; v.x = ns.a[0]; v.y = ns.a[1]; __k.step(1); n++; } return n / 30; }, a = time(5), b = time(42); say("gone sooner when you're moving", b < a * 0.7 && b > 1.2, a.toFixed(1) + " s, then " + b.toFixed(1)); }
  $("o-pops").click(); say("the switch says so", SAVE.pops === "few", $("o-pops").textContent); HUD.chat("port of last resort", 3); put.radio(); roll(0.3); say("fewer popups: nobody talks", !POP.some(vis)); HUD.toast("it's on fire. get out.", 3); roll(0.3); say("but you still hear about your car", vis("toast")); HUD.hush(); $("o-pops").click(); clean();
  // walking, then on a pet, with every button either one has
  GAME.setStars(0); GAME.leave(true); step(1); const call = () => HUD.toast("animal control is short a driver. take the truck. cops come with the job.", 9), JOB = $("again"), feet = what => { const l = []; for (const m of [0, 1, 2]) for (const a of [0, 1.6, 3.1, 4.7]) for (const k of ["call", ...Object.keys(put)]) { MAIN.setCam(m); player.a = camYaw = a; clean(); (put[k] || call)(); for (let i = 0; i < 24; i++) { player.vx = player.vy = 0; player.a = a; __k.step(1); } const b = low.getBoundingClientRect(), q = [b.left, b.top, b.right, b.bottom], n = b.height ? Math.max(corner(q), POPS.over(q, POPS.walls())) : 99; if (n > 2 || b.left < 0 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1) l.push(`${m} ${a} ${k} ${n.toFixed(1)} at ${[b.left, b.top, b.right, b.bottom].map(Math.round)}`); } clean(); say("nothing on you or a button, " + what, !l.length, l.length + " of 84. " + l.slice(0, 12).join(" / ")); };
  if (!SAVE.fps) $("o-fps").click(); step(1); say("the clock, the money and the fps counter are all up", ["clock", "cash", "fps"].every(n => $(n).offsetWidth && $(n).textContent), $("clock").textContent + " " + $("cash").textContent + " " + $("fps").textContent);
  { const l = []; for (const z of [1.8, 2.6]) for (const a of [0, 1.6, 3.1, 4.7]) for (const k of ["three", "town", "long"]) { MAIN.setCam(2); zoomMul = z; clean(); put[k](); for (let i = 0; i < 24; i++) { camYaw = player.a = a; player.vx = player.vy = 0; __k.step(1); } const b = low.getBoundingClientRect(), q = [b.left, b.top, b.right, b.bottom]; if (!b.height || corner(q)) l.push(`${z} ${a} ${k} at ${q.map(Math.round)}`); } zoomMul = 1; clean(); say("zoomed in close, it's still off the clock, the money and the buttons", !l.length, l.length + " of 24. " + l.slice(0, 8).join(" / ")); }
  feet("on foot"); for (let i = 0; i < 100 && CREW.pets.length < 2; i++) await new Promise(r => setTimeout(r, 200));
  for (const n of ["moon", "maloo"]) { const p = CREW.pets.find(q => q.n === n); player.x = p.x; player.y = p.y; CREW.on(p); step(0.5); say("on " + n, S.mount === p && $("t-more").offsetWidth > 0, [...$("tc").querySelectorAll("button")].filter(b => b.offsetWidth).map(b => b.textContent)); feet("riding " + n); CREW.off(true); step(0.3); } return out;
}
const SIZES = [[393, 660], [390, 800], [360, 640], [360, 662], [430, 740], [844, 390], [990, 444], [740, 360], [820, 1180]];
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set();
  const one = async ([width, height]) => {
    const c = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.setDefaultTimeout(300000); p.on("pageerror", e => broke.add(e.message));
    await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 });
    const l = await p.evaluate(run); await c.close(); return l;
  };
  const only = process.argv[2], jobs = only ? SIZES.filter(z => z.join("x") === only) : SIZES, all = []; let next = 0; await Promise.all([0, 1, 2].map(async () => { while (next < jobs.length) { const i = next++; all[i] = await one(jobs[i]); } })); await browser.close(); srv.close();
  all.forEach((l, k) => { console.log(`\n${jobs[k].join(" x ")}`); for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); });
  for (const e of broke) console.log("error in the game: " + e); process.exit(all.flat().every(r => r[1]) && !broke.size ? 0 : 1);
})();
