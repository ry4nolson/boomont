// do people get in their cars and leave, does anybody park, and does the door thing work? opens the real game, nothing drawn. about a minute and a half.
// node tools/parkcheck.js [which part, 0 to 3]
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 30; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {};
}
// three lots: behind sitty hall in slumbertown, where ryan saw the one that never left, and two in boomont
const LOTS = [["behind sitty hall", -2688, -4005], ["downtown", 160, 340], ["south side", 1000, 1000]];
async function lot(k) {
  const out = [], [name, x, y] = LOTS[k], say = (what, ok, more = "") => out.push([`${name}: ${what}`, !!ok, more]), step = s => __k.step(Math.round(s * 30)), nap = ms => new Promise(r => setTimeout(r, ms));
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; HUD.update = () => {}; if (PICK.on) PICK.close(); SAVE.crime = true; if (DEMO.on) DEMO.stop(true); MAIN.play(); step(0.5); { let on = TOWNS.bring(x, y); if (on) on.finally(() => { on = null; }); while (on) { TOWNS.wait(); await nap(5); } } MAIN.warp(x, y); step(0.5); say("got there", Math.hypot(player.x - x, player.y - y) < 300); for (let i = 0; i < 10; i++) { step(0.5); await nap(100); }
  // stand by the most parked cars there are
  { let b = null, n = 0; for (const c of cars) if (c.parked && !c.parked.own && NPC.errand(c)) { const m = cars.filter(o => o.parked && Math.hypot(o.x - c.x, o.y - c.y) < 40).length; if (m > n) { n = m; b = c; } } if (b) { const q = BUMP.open({ ...b, len: 1, wid: 1 }, 3) || [b.x, b.y]; player.x = camX = q[0]; player.y = camY = q[1]; } }
  env.frozen = true; env.hour = 13; const px = player.x, py = player.y, st = PARK.st, hits = [], seen = new Set(), sat = new Map(), jump = [], was = new Map(); let walls = 0, held = 0, longest = 0; const T = 170;
  for (let i = 0; i < T * 30; i++) {
    __k.step(1); if (i % 300 === 0) await nap(1); player.hp = 100; if (GAME.S.enter) GAME.S.enter = null; player.x = px; player.y = py;
    for (const v of cars) {
      if (v.driver && v.parked && !v.sat && v !== car) { const s = (sat.get(v) || 0) + 1 / 30; sat.set(v, s); longest = Math.max(longest, s); }
      if (v.mode !== "lot") { was.delete(v.id); continue; } const p = was.get(v.id); if (p && Math.hypot(v.x - p[0], v.y - p[1]) > 0.35) jump.push(v.type); was.set(v.id, [v.x, v.y]);
      if (i % 6) continue; const s = Math.hypot(v.vx, v.vy); v.t_ = s > 0.2 || v.lot.held ? 0 : (v.t_ || 0) + 0.2; held = Math.max(held, v.t_); const B = BUMP.carBox(v, v.x, v.y, v.a, -0.06); if (BUMP.corners(B).some(q => BUMP.house(...q))) walls++;
      for (const o of NPC.near(v.x, v.y, 8)) if (o !== v && !o.isPed && !o.gone && Math.abs((o.z || 0) - v.z) < 2 && BUMP.over(B, BUMP.carBox(o, o.x, o.y, o.a, -0.06))) { const id = v.id + "-" + o.id; if (!seen.has(id)) { seen.add(id); hits.push(v.type + " and " + o.type + " (" + (o.parked ? "parked" : o.mode) + ")"); } }
    }
  }
  say("people get in and drive off", st.left >= 3, `${st.left} in ${T / 60 | 0} min ${T % 60} s`); /* the street by sitty hall is slow, some days nobody shows up */ const due = cars.filter(c => c.into || c.lot && c.lot.P.into).length; say("people park and get out", k === 0 || st.parked + due >= 1, `${st.parked}, and ${due} on the way in. looked for somebody ${st.wish} times, found them ${st.match}, ${st.miss} missed the turn`); say("nobody sits in a parked car", longest < 6, `${longest.toFixed(1)} s`); say("nobody drives through anything", hits.length + walls < 2, hits.join(", ") + (walls ? ` walls ${walls}` : "")); say("nobody jumps", !jump.length, jump.join(", ")); say("hardly anybody gives up", st.quit <= 1, `${st.quit}, longest wait ${held.toFixed(0)} s`);
  return out;
}
// getting in and out yourself
async function door() {
  const out = [], say = (what, ok, more = "") => out.push([what, !!ok, more]), step = s => __k.step(Math.round(s * 30)), nap = ms => new Promise(r => setTimeout(r, ms)); const draw = R3.frame; HUD.update = () => {}; if (PICK.on) PICK.close(); SAVE.crime = true; MAIN.play(); env.trafficMul = 0; NPC.density = 0; const S = GAME.S, q = snapToRoad(77, 244);
  for (let i = 0; i < 200 && Object.keys(VEH).some(t => !VEH[t].bike && !VEH[t].tow && !SEATS.at[t]); i++) { __k.step(1); await nap(5); }      // the close up cars get built a few at a time, while it's drawing
  say("all the close up cars got built", Object.keys(VEH).every(t => VEH[t].bike || VEH[t].tow || SEATS.at[t])); R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); };
  const put = (t, k, on, far = 1.5) => { if (car !== player) GAME.leave(true); S.stars = 0; S.enter = null; for (const l of [cars, people]) for (let i = l.length - 1; i >= 0; i--) if (l[i] !== player) l.splice(i, 1); step(0.1); const v = makeVehicle(t, q.x, q.y, q.a, { lock: 0, driver: on ? 1 : 0, z: q.z || 0 }), d = k * (v.wid / 2 + far); cars.push(v); Object.assign(player, { x: v.x + Math.cos(v.a) * d, y: v.y + Math.sin(v.a) * d, z: v.z, hp: 100, down: 0, hidden: 0 }); S.dead = S.busted = 0; NPC.step(1 / 60); return v; }, side = (v, p) => Math.sign((p.x - v.x) * Math.cos(v.a) + (p.y - v.y) * Math.sin(v.a));
  const bad = [], slow = [], shut = []; for (const t of Object.keys(VEH).filter(t => !VEH[t].tow)) for (const k of [-1, 1]) { const v = put(t, k); GAME.useDoor(); let i = 0, wide = 0; for (; i < 75 && car !== v; i++) { __k.step(1); if (v.ajar) wide = 1; } if (car !== v) bad.push(t); if (i > 45) slow.push(t + " " + (i / 30).toFixed(1)); step(0.5); if (v.ajar) shut.push(t); }
  say("you can get in every car from both sides", !bad.length, bad.join(", ")); say("and it never takes over a second and a half", !slow.length, slow.join(", ")); say("doors shut behind you", !shut.length, shut.join(", "));
  { const v = put("sedan", -1); GAME.useDoor(); step(0.5); say("the door swings open", v.ajar && v.ajar[5] && v.ajar[5].th > 0.5, JSON.stringify(v.ajar)); step(1); GAME.useDoor(); say("and again when you get out", car === player && player.climb); step(0.8); say("you end up next to it", !player.climb && !player.hidden && Math.hypot(player.x - v.x, player.y - v.y) < 2.4 && !BUMP.round(player.x, player.y, 0.1, BUMP.carBox(v))); }
  for (const k of [-1, 1]) { const v = put("sedan", k, 1); v.who = makePerson(0, 0, { tag: 9 }); GAME.useDoor(); let i = 0; while (i++ < 60 && car !== v) __k.step(1); step(0.6); const p = people.find(p => p.tag === 9); say(`steal it from the ${k < 0 ? "driver's" : "passenger"} side and they go out the other`, car === v && p && side(v, p) === -k && !p.climb, p ? side(v, p) : "nobody got out"); }
  { put("sedan", -1, 0, 2.6); GAME.useDoor(); step(0.1); touch.x = 0; step(0.05); touch.x = 1; step(0.1); touch.x = 0; step(1.5); say("changing your mind works", car === player && !S.enter, ""); }
  { const v = put("sedan", -1); GAME.useDoor(); step(0.45); v.hp = 0; v.dead = 1; step(0.5); say("car blows up while you're getting in", car === player && !player.climb && !S.enter); }
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(d); }); }); await new Promise(r => srv.listen(0, r));
  const errs = [], one = async part => {
    const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: 800, height: 400 } }); p.setDefaultTimeout(400000); p.on("pageerror", e => errs.push(e.stack)); await p.addInitScript(setup); await p.goto(`http://127.0.0.1:${srv.address().port}/`);
    await p.waitForFunction(() => !document.getElementById("title").hidden && window.PARK, null, { polling: 200 }); await p.evaluate(l => { window.LOTS = l; }, LOTS); const l = await (part < 3 ? p.evaluate(lot, part) : p.evaluate(door)); await b.close(); return l;
  };
  const only = process.argv[2], l = (await Promise.all(only ? [one(+only)] : [0, 1, 2, 3].map(one))).flat(); l.push(["no errors", !errs.length, errs[0] || ""]);
  for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); srv.close(); process.exit(l.every(q => q[1]) ? 0 : 1);
})();
