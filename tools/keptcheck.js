// do the rat rod, the side by side, the golf cart and the grocery getter always come back? opens the real game and loses each one every way there is: missions, wrecks, jail, the hospital, walking off.
// node tools/keptcheck.js
// also checks it never moves while you're near it or looking, that there's only ever one, that a friend's is left alone, and that you can drive it out. about half a minute.
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" };
function setup() {      // same dice every time, frames stepped by hand, nothing drawn, cops and missions on
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = { step(n) { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } } };
  const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; localStorage.setItem("gtb-save", JSON.stringify({ crime: true }));
}
function run(which) {
  const out = [], S = GAME.S, [type, , at] = GAME.KEPT[which], rods = () => cars.filter(c => c.type === type && !c.away), rod = () => rods()[0], far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), home = () => rods().length === 1 && far(rod(), at) < 0.5 && !rod().dead && rod().hp === rod().spec.hp;
  const say = (what, ok, more = "") => out.push([what, !!ok, more]), step = s => __k.step(Math.round(s * 60)), calm = () => { GAME.setStars(0); player.hp = 100; for (const l of [cars, people]) for (let i = l.length - 1; i >= 0; i--) if (l[i].cop && l[i] !== car) l.splice(i, 1); };
  R3.frame = (dt, f) => { WORLD.stream(f.x, f.y, 170, 3); }; HUD.update = () => {};
  const stand = (x, y) => { if (car !== player) GAME.leave(true); player.x = x; player.y = y; player.z = 0; }, town = [77, 244], sit = () => { stand(rod().x + 1.6, rod().y); GAME.enterNow(rod()); }, reset = () => { calm(); stand(...town); step(0.2); step(1.5); bring(); step(0.2); };      // the camera takes a second to catch up
  const bring = () => { if (type === "ratrod" || type === "getter") return GAME.bringCar(type); const v = rod(), c = snapToRoad(player.x, player.y); v.x = c.x; v.y = c.y; v.z = c.z || 0; v.a = c.a; v.vx = v.vy = 0; };      // only his cars have a button for it
  MAIN.play(); step(2); if (type === "ratrod") say("you start next to it", rods().length === 1 && far(rod(), player) < 6); else { say("it starts in its spot", home()); bring(); }
  { const v = rod(), x = v.x, y = v.y; for (let i = 0; i < 20; i++) { player.x += 10; step(0.15); } say("still where you parked it 200 meters off", far(rod(), { x, y }) < 0.5, far(v, player).toFixed(0) + " m"); for (let i = 0; i < 10; i++) { player.x += 10; step(0.15); } step(1); say("in its spot past 250", home()); }
  { stand(at.x, at.y + 3); rod().x += 9; const x = rod().x; step(3); say("doesn't slide back while you're standing there", rod().x === x); stand(...town); step(1); say("back in line once you leave", home()); }
  for (const how of ["win", "fail"]) { reset(); sit(); step(0.5); const d = MISSIONS.list[0]; MAIN.warp(d.at.x, d.at.y, 7); GAME.leave(true); step(0.3); MISSIONS.start(d); step(1); const on = !!MISSIONS.cur, v = MISSIONS.cur && MISSIONS.cur.vital; if (v) { GAME.enterNow(v); MAIN.warp(600, 300); } step(1); say(`a mission moved you across town (${how})`, on && home()); const n = Object.keys(SAVE.done).length; if (how === "fail") MISSIONS.fail("test"); else { const m = MISSIONS.cur; m.steps = [{ done: () => true }]; m.i = 0; } step(1); say(`and after it's over (${how})`, !MISSIONS.cur && Object.keys(SAVE.done).length === n + (how === "win") && home()); calm(); }
  { reset(); S.god = true; const v = rod(); GAME.hurtCar(v, 9999); v.burn = 0.1; step(1); const died = v.dead; step(2); const stay = rod().dead && far(rod(), at) > 100; stand(player.x + 140, player.y); step(1.5); say("a wreck stays while you can see it", died && stay); say("and it's fixed and home once you can't", home()); S.god = false; }
  for (const how of ["dead", "busted"]) { reset(); sit(); step(0.3); GAME.S[how] = 0; if (how === "dead") { GAME.leave(true); GAME.hurt(player, 9999); } else { S.busted = 0.5; } step(20); say(how === "dead" ? "after the hospital" : "after jail", !S.dead && !S.busted && (home() || far(rod(), player) < 250), `${far(rod(), player).toFixed(0)} m from you, ${home() ? "home" : "where you left it"}`); }
  { reset(); cars.splice(cars.indexOf(rod()), 1); step(1); say("if it's gone for good you get another", home()); }
  { const f = makeVehicle(type, 300, 300, 0, { away: 1, keep: 1, mode: "away" }); cars.push(f); step(1.5); say("a friend's is left alone", f.x === 300 && f.y === 300 && home()); cars.splice(cars.indexOf(f), 1); }
  { reset(); const b = makeVehicle("van", at.x, at.y, 0, { keep: 1 }); cars.push(b); stand(700, 300); step(1.5); say("somebody's in the spot, so it's right next to it", rods().length === 1 && far(rod(), at) < 8 && far(rod(), b) > 4, far(rod(), b).toFixed(1) + " m"); cars.splice(cars.indexOf(b), 1); stand(...town); step(0.5); }
  { reset(); stand(700, 300); step(1.5); MAIN.warp(at.x - 40, at.y); step(1); say("it's there when you jump over", home()); step(2); const v = rod(); say("and there's nothing on top of it", v.hp === v.spec.hp && far(v, at) < 0.3);
    if (type === "getter") stand(v.x, v.y + 1.8); else stand(v.x + (which ? 1.7 : -1.7), v.y); step(0.2); say("it's the car you'd get in", GAME.nearestCar() === v); GAME.useDoor(); step(1); say("get in, no alarm, no cops", car === v && !S.stars); const hp = v.hp, path = type === "cart" ? [[-1840, -712], [-1842, -740], [-1845, -765]] : type === "getter" ? [[-2592, 755], [-2603, 752]] : [[at.x, 776], [-2566, 782], [-2590, 786], [-2603, 786]]; let k = 0, t = 0; for (; k < path.length && t < 40; t += 1 / 60) { for (const o of cars) if (o !== v && o.driver && Math.hypot(o.x - v.x, o.y - v.y) < 25) o.x += 500;      // this is about the yard, not whoever pulls in
      const [x, y] = path[k], d = Math.hypot(x - v.x, y - v.y); if (d < 3.5) { k++; continue; } const h = angDiff(Math.atan2(x - v.x, -(y - v.y)), v.a); keys.right = h > 0.08; keys.left = h < -0.08; keys.up = Math.hypot(v.vx, v.vy) < 6; __k.step(1); } keys.up = keys.left = keys.right = false; say("you can drive it out to the street", k === path.length, `${t.toFixed(0)} s, ${Math.round(hp - v.hp)} damage`); }
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = new Set();
  const one = async k => {
    const p = await browser.newPage(); p.setDefaultTimeout(180000); p.on("pageerror", e => broke.add(e.message));
    await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(setup); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => !document.getElementById("title").hidden, null, { polling: 200 });
    return p.evaluate(run, k);
  };
  const all = await Promise.all([0, 1, 2, 3].map(one)); await browser.close(); srv.close();
  all.forEach((l, k) => { console.log(["the rat rod", "\nthe side by side", "\nthe golf cart", "\nthe grocery getter"][k]); for (const [what, ok, more] of l) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); });
  for (const e of broke) console.log("error in the game: " + e); process.exit(all.flat().every(r => r[1]) && !broke.size ? 0 : 1);
})();
