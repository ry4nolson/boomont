// knock a power pole down: do the lights go out, does the crew show up, fix it and leave, and do they come after you when they've had enough? opens the real game, nothing drawn. about a minute and a half.
// node tools/linemencheck.js [fix | again | four | far | steal]    one part of it, or all of them side by side
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = process.env.WEB || path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp", ".wasm": "application/wasm" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {};
}
function main(only) {
  const out = [], say = (w, ok, more = "") => out.push([w, !!ok, more + ""]), step = s => __k.step(Math.round(s * 60)), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), S = GAME.S, L = LINEMEN; R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; if (PICK.on) PICK.close(); MAIN.play(); step(1); env.camMode = 2; NUDGE.soon(1e9);
  const said = [], chat = HUD.chat; HUD.chat = (t, s) => { said.push(t); return chat(t, s); };
  const until = (f, s) => { let t = 0; for (; t < s && !f(); t += 0.1) { player.hp = 100; car.hp = car.spec?.hp || car.hp; S.dead = 0; step(0.1); } return f() ? t : 0; };
  const poles = () => WORLD.near(car.x, car.y, 150).flatMap(c => (c.props || []).filter(p => p.k === "powerpole" && !p.hit)).sort((a, b) => D(a, car) - D(b, car));
  function wipe(x, y) { const g = L.rig; if (g) { g.v.dead = 1; step(0.2); } for (const j of [...L.jobs]) L.mend(j); L.heat = 0; GAME.setStars(0); player.hp = 100; for (const l of [cars, people]) for (let i = l.length - 1; i >= 0; i--) if (l[i] !== car && l[i] !== player) l.splice(i, 1); env.trafficMul = 0.3; MAIN.warp(x, y); step(3); if (car === player) { const q = snapToRoad(player.x, player.y, 90, 8), v = makeVehicle("pickup", q.x, q.y, 0, { lock: 0 }); cars.push(v); GAME.enterNow(v); } step(1); }
  // run it over, with the real bumper, then get out of the way of it
  function hit(p) { const p0 = { x: p.x, y: p.y }, q = snapToRoad(p.x, p.y, 60, 8), a = Math.atan2(p.x - q.x, -(p.y - q.y)), f = [Math.sin(a), -Math.cos(a)]; Object.assign(car, { x: p.x - f[0] * 5, y: p.y - f[1] * 5, a, vx: f[0] * 16, vy: f[1] * 16, av: 0, hp: car.spec.hp }); until(() => p.hit, 1.5); Object.assign(car, { vx: 0, vy: 0, av: 0, x: p0.x - f[1] * 24, y: p0.y + f[0] * 24 }); return p.hit; }
  const lamps = (x, y) => WORLD.near(x, y, 85).flatMap(c => c.lamps || []).filter(l => D(l, { x, y }) < 85);
  // four parts of town
  let came = 0, fixed = 0, left = 0; const notes = [], spots = [[-2479.7, -429.8], [-2597, 380], [-3097, -895], [-363, 1336]];
  if (only === "fix") { for (const [x, y] of spots) {
    wipe(x, y); const p = poles()[0]; if (!p) { notes.push("no pole"); continue; } const p0 = { x: p.x, y: p.y }, lit0 = lamps(p.x, p.y).filter(l => !l.off).length; if (!hit(p)) { notes.push("missed it"); continue; }
    step(0.6); const dark = lamps(p0.x, p0.y).filter(l => l.off).length, t = until(() => L.rig && L.rig.state === "work", 90); if (t) came++; const sayAt = said.length, f = t && until(() => !L.jobs.length, 40), ok = f && !p.hit && !p.th && D(p, p0) < 0.01 && lamps(p0.x, p0.y).filter(l => !l.off).length >= lit0; if (ok) fixed++;
    const v = L.rig?.v, r = v && until(() => !v.hush && v.mode === "lane" && v.v > 3, 30); if (r) left++; else notes.push(v ? `still here: ${L.rig?.state} ${L.rig?.step} ${v.mode} ${v.v?.toFixed(1)} keep ${v.keep} hush ${v.hush} in town ${cars.includes(v)} job ${L.jobs.length} ${D(v, p0).toFixed(0)} m` : "no truck"); notes.push(`lights ${lit0} to ${lit0 - dark}, there in ${t.toFixed(0)} s, up in ${(f || 0).toFixed(0)} s, gone in ${(r || 0).toFixed(0)} s${ok ? "" : ` NOT FIXED jobs ${L.jobs.length} hit ${p.hit} th ${p.th} off by ${D(p, p0).toFixed(2)} lights ${lamps(p0.x, p0.y).map(l => l.off || 0).join("")}`}, ${said.length - sayAt} things said`);
  }
  say("they show up", came >= spots.length - 1, `${came} of ${spots.length}. ${notes.join(" / ")}`); say("the pole goes back up where it was and the lights come on", fixed === came, fixed); say("and they drive off", left === came, left); }
  // knock another one down right in front of them
  if (only === "again") { wipe(...spots[0]); const ps = poles(); hit(ps[0]); if (until(() => L.rig?.state === "work" && L.rig.step === "raise", 90)) { step(2); const q = ps.slice(1).filter(p => D(p, L.rig.v) > 9).sort((a, b) => D(a, L.rig.v) - D(b, L.rig.v))[0]; hit(q); const t = until(() => L.rig?.state === "mad", 30); say("another one right in front of them and they come after you", t, `${t.toFixed(1)} s, ${L.rig?.v.mode}`); const v = L.rig?.v; if (t) { const d = until(() => D(v, car) < 8, 25), e = until(() => !v.rage, 60); say("they catch up", d, d.toFixed(1)); say("and they get over it", e, `${e.toFixed(0)} s, ${L.heat} left`); } } else say("another one right in front of them", 0, "never showed up"); }
  // four poles anywhere
  if (only === "four") { wipe(...spots[1]); const q = poles().slice(0, 4); let n = 0; for (const p of q) n += hit(p) ? 1 : 0; const t = until(() => L.rig?.state === "mad", 60); say("four poles and they quit fixing them", n === 4 && t, `${n} down, ${t.toFixed(0)} s`); }
  // far away, it gets fixed without you
  if (only === "far") { wipe(...spots[0]); const p = poles()[0]; hit(p); Object.assign(car, { x: car.x + 420 }); step(3); say("leave and somebody fixes it", !L.jobs.length, L.jobs.length); }
  // shoot near them, steal the truck
  if (only === "steal") { wipe(...spots[0]); hit(poles()[0]); if (until(() => L.rig?.state === "work" && L.rig.step === "raise", 90)) { const v = L.rig.v; step(1); GAME.leave(true); Object.assign(player, { x: v.x + 2, y: v.y }); SAVE.crime = true; GAME.enterNow(v); step(0.5); say("take the truck and that's stealing", car === v && !L.rig && S.stars > 0, `stars ${S.stars}`); step(3); say("nobody's stuck in the air", !people.some(p => p.aloft || p.rig && p.who === "plant")); car.vx = 5; step(3); say("it drives", car === v && isFinite(v.x)); } else say("steal it", 0, "never showed up"); }
  return out;
}
const ALL = ["fix", "again", "four", "far", "steal"], ONE = process.argv[2];
if (!ONE) (async () => { let bad = 0; const q = [...ALL], run = async () => { for (let k; k = q.shift();) await new Promise(r => require("child_process").spawn(process.execPath, [__filename, k], { stdio: "inherit" }).on("close", c => { bad |= c; r(); })); }; await Promise.all([run(), run()]); process.exit(bad); })();      // two at a time
else (async () => {
  const srv = http.createServer((q, r) => { const f = path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(d); }); }); await new Promise(r => srv.listen(0, r)); const errs = [];
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: 800, height: 400 } }); p.setDefaultTimeout(240000); p.on("pageerror", e => errs.push(e.message)); await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); await p.goto(`http://127.0.0.1:${srv.address().port}/`);
  await p.waitForFunction(() => { __k.step(1); return window.LINEMEN && window.RESCUE && window.RAGE && GAME.S.state === "title"; }, null, { polling: 100 }); const out = await p.evaluate(main, ONE); out.push(["no errors", !errs.length, errs[0] || "none"]); for (const [w, ok, m] of out) console.log(`${ok ? "ok  " : "BAD "}  ${w}  (${m})`); await b.close(); srv.close(); process.exit(out.some(o => !o[1]) ? 1 : 0);
})();
