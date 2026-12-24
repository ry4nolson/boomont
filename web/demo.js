// what plays when nobody touches the title screen. about two and a half minutes of the real game driving itself around, then it starts over.
// touch anything and you're playing. movie.js does the driving and the filming, this is the list of what to show and everything it takes to
// put the town back the way it was. ?demo in the address starts it right away.
// SCENES is the whole thing. keep it away from anybody's house.
"use strict";
const DEMO = (() => {
  const S = GAME.S, WAIT = 9, off = /[?&](stress|town=)/.test(location.search) || matchMedia("(prefers-reduced-motion: reduce)").matches && !/[?&]demo\b/.test(location.search);
  let on = false, still = /[?&]demo\b/.test(location.search) ? WAIT - 1 : 0, tired = false, kept = null, n = 0, phase = "", go = "", t = 0, c = null, went = 0;
  const avg = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), fwd = a => [Math.sin(a), -Math.cos(a)];
  const say = text => { if (text) $("dsay").textContent = text; $("dsay").classList.toggle("on", !!text); }, dark = v => $("dk").classList.toggle("on", v);
  const radio = l => { $("dradio").hidden = !l; if (l) { $("dradio").children[0].textContent = l[0]; $("dradio").children[1].textContent = l[1]; $("dradio").classList.toggle("other", l[0] !== "monica"); } };
  const star = '<svg viewBox="0 0 24 24"><path d="M12 2l3 6.6 7.2.8-5.4 4.8 1.6 7.1L12 17.6l-6.4 3.7 1.6-7.1L1.8 9.4 9 8.6z"/></svg>', stars = k => { $("dstars").hidden = !k; $("dstars").innerHTML = star.repeat(k); };

  // ---------------------------------------------------------------- what's in it
  // standing still, watching the car
  const spot = (x, y, z, fov) => () => ({ at: [x, y, z], on: [car.x, car.y, car.z + 0.9], fov, still: 1 });
  const at = (c, s, side = 0) => { const P = c.line.P, i = clamp(s / 2, 0, P.length - 1.001), k = i | 0, a = P[k], b = P[k + 1], q = i - k, h = Math.atan2(b[0] - a[0], -(b[1] - a[1])); return { x: avg(a[0], b[0], q) + Math.cos(h) * side, y: avg(a[1], b[1], q) + Math.sin(h) * side, z: avg(a[2], b[2], q), a: h }; };
  const add = (c, type, s, side, o) => { const q = at(c, s, side), v = makeVehicle(type, q.x, q.y, q.a, { z: q.z, prop: 1, ...o }); cars.push(v); return v; };
  // nobody on the street you're about to come down, or where you land. the freeway keeps its traffic, that's the point
  function clear(c) { for (let i = cars.length - 1; i >= 0; i--) { const v = cars[i]; if (v === car || v.z > 0.9) continue; for (let s = c.s + 3; s < c.line.len; s += 3) { const q = at(c, s); if (Math.hypot(q.x - v.x, q.y - v.y) < 5) { cars.splice(i, 1); break; } } } }
  function leap(c) { clear(c); if (car.air > 0 && !c.up && c.t > 1.5) { c.up = 1; car.vz = Math.max(car.vz, 8.2); } S.slow = car.air > 0.05 && c.t > 2.6 ? 0.42 : 1; }
  // slow cars in the way, about to have a bad day
  function ahead(c, l, first, gap, v) { c.row = l.map((k, i) => add(c, k, 0, 0, { driver: 1, hp: i % 3 === 1 ? 20 : 90, run: v, s: c.s + first + i * gap, side: i % 2 ? 1.2 : -1.2 })); shove(c, 0); }
  function shove(c, dt) { for (const v of c.row) { if (!v.run) continue; if (v.s - c.s < (v.len + car.len) / 2 + 0.4) { v.run = 0; continue; } v.s += v.run * dt; const q = at(c, v.s, v.side); Object.assign(v, q, { vx: Math.sin(q.a) * v.run, vy: -Math.cos(q.a) * v.run, speedF: v.run, av: 0 }); } }
  // out front and down low, looking back past the car at whatever it just did
  const low = (k, h, o) => { const [x, y] = fwd(h), s = 2.2 * o.side; return { at: [car.x + x * avg(9, 6.5, k) - y * s, car.y + y * avg(9, 6.5, k) + x * s, car.z + 2.1], on: [car.x - x * 6, car.y - y * 6, car.z + 0.6], fov: 62 }; };
  // up over the hood, looking back at whoever's chasing you
  const back = (k, h) => { const [x, y] = fwd(h + avg(-0.45, 0.35, k)); return { at: [car.x + x * 17, car.y + y * 17, car.z + 8], on: [car.x - x * 9, car.y - y * 9, car.z], fov: 58 }; };
  // hanging back over the bumper
  const chop = (k, h) => { const [x, y] = fwd(h + avg(0.5, -0.1, k)); return { at: [car.x - x * 15, car.y - y * 15, car.z + 7.5], on: [car.x + x * 7, car.y + y * 7, car.z], fov: 56 }; };
  // starts behind the car and backs away up into the sky, still looking down the road
  const away = (k, h) => { const e = ease(k), [x, y] = fwd(h), d = avg(9, 74, e), f = avg(12, 70, e); return { at: [car.x - x * d, car.y - y * d, car.z + avg(2.4, 46, e)], on: [car.x + x * f, car.y + y * f, 1 + 6 * e], fov: 54, free: 1 }; };
  // somebody next to you, the way a friend's car looks
  function buddy(c) { c.pal = add(c, "muscle", c.s - 4, 3.3, { away: 1, mode: "away", driver: 1, color: "#e8622a" }); }
  function beside(c) { const v = c.pal, q = at(c, c.s - 1 + Math.sin(c.t * 0.7) * 5, 3.3); Object.assign(v, q, { vx: Math.sin(q.a) * c.v, vy: -Math.cos(q.a) * c.v, speedF: c.v }); }
  function chase(c) { S.lockHeat = S.forceHeli = 1; S.slip = 99; GAME.setStars(3); stars(3); for (const [s, o] of [[-11, 2.8], [-15, -2.6], [-27, 0.6]]) { const v = add(c, "cop", c.s + s, o, { prop: 0, mode: "cop", cop: 1, driver: 1, crew: 2, siren: 1 }); v.vx = Math.sin(v.a) * c.v; v.vy = -Math.cos(v.a) * c.v; }
    for (const o of [-3.4, 2.2]) { const v = add(c, "cop", c.s + 335, o, { mode: "free", cop: 1, siren: 1, block: 1, t: 99, driver: 0 }); v.a += Math.PI / 2 + o * 0.08; } }
  const talk = (c, l) => { const q = l.filter(e => c.t > e[0]).pop(), k = q && c.t < q[0] + 3 ? q : null; if (k !== c.said) { c.said = k; radio(k && k.slice(1)); } };
  // parked cars that go up one after another right behind you
  function line_(c) { c.row = []; for (let i = 0; i < 16; i++) c.row.push(add(c, ["sedan", "van", "pickup", "compact", "suv"][i % 5], c.s + 8 + i * 13, i % 2 ? 6 : -6, {})); }
  function boom(c) { S.slow = c.t > 6.5 ? 0.4 : 1; for (const v of c.row) if (!v.dead && !v.burn && (car.x - v.x) * Math.sin(car.a) - (car.y - v.y) * Math.cos(car.a) > 9) v.burn = 0.01; }
  const SCENES = [
    { name: "jump", say: "welcome to boomont", over: [[-1460, 370.2], [-1200, 365.2]], from: 6, fast: 38, real: 1, hour: [18, 18.05], traffic: 1.6,
      shots: [["behind", 2.2], ["front", 0.7], [spot(-1322, 384, 2.4, 46), 1.05], ["side", 1.6]], start: clear, each: leap },
    { name: "streets", say: "real streets. some of them paved", go: [[-1500, 265], [-1000, 285], [-600, 310]], fast: 17, hour: [16.6, 16.9], shots: [["wheel", 4], ["pass", 3.5], ["front", 4]] },
    { name: "views", say: "drive it like it's 1997", go: [[60, -200], [90, 30], [330, 290], [520, 480]], fast: 15, hour: [10, 10.3], glide: 1, zoom: 1.7, shots: [["down", 4], ["tilted", 3], ["behind", 3.5], ["seat", 4.5]], words: [[4, "or tilt it"], [7, "or get behind it"], [10.5, "or get in"]] },
    { name: "HELL", say: "get your groceries at HELL", over: [[-2432, -585], [-2433, -740]], fast: 10, hour: [19.7, 19.8], shots: [[(k, h) => ({ at: [avg(-2384, -2410, ease(k)), avg(-682, -668, k), avg(9, 3, ease(k))], on: [-2442, -667.5, avg(6, 7.5, k)], fov: 52, still: 1 }), 5], [k => ({ at: [-2421, -652, 1.2], on: [-2440, -667, avg(6, 7, k)], fov: 62, still: 1 }), 3.5]] },
    { name: "dog", say: "ride the dog", car: "maloo", go: [[520, 480], [330, 290], [90, 30]], fast: 13, hour: [16.8, 17], shots: [["front", 3.5], ["behind", 3], ["side", 3]] },
    { name: "cat", say: "or the cat", car: "moon", go: [[-820, 360], [-350, 860]], fast: 13, hour: [15.4, 15.5], shots: [["front", 3.5], ["side", 3.5]] },
    { name: "gators", say: "watch the gators do ballet", over: [[-1955, 1540], [-1945, 1606], [-1941, 1640]], fast: 4, hour: [18.7, 18.8], shots: [[(k, h) => ({ at: [avg(-1868, -1852, k), avg(1660, 1665, k), avg(3.2, 2.2, k)], on: [-1832, 1667.5, 2.4], fov: 50, still: 1 }), 5], [(k, h) => ({ at: [-1845, avg(1652, 1657, k), 1.4], on: [-1834, 1669, 2.6], fov: 46, still: 1 }), 4]] },
    { name: "freeway", say: "nobody uses a blinker", go: [[-1300, 1250], [-1330, 400], [-1330, -260]], fast: 31, from: 20, hour: [15.5, 15.7], shots: [["behind", 4], [chop, 3.5], ["orbit", 4]], start: c => ahead(c, ["sedan", "suv", "compact", "taxi", "van", "sedan", "pickup", "compact"], 26, 21, 13), each: shove },
    { name: "flood", say: "it floods. drive anyway", car: "sxs", go: [[420, 900], [250, 680], [20, 390]], fast: 14, rain: 1, flood: 0.34, hour: [15.5, 15.8], traffic: 0.3, shots: [["front", 4], ["side", 3.5], ["behind", 3.5]] },
    { name: "friend", say: "bring a friend", go: [[-820, 360], [-350, 860], [150, 1360]], fast: 22, hour: [18.1, 18.3], from: 30, shots: [["orbit", 5], ["behind", 3], ["front", 4]], start: buddy, each: beside },
    { name: "refinery", say: "smells like money", go: [[1470, 2602], [1276, 2538], [763, 2390]], fast: 24, hour: [20.4, 20.6], traffic: 0.25, shots: [["skyline", 7]] },
    { name: "cops", say: "run from the cops", go: [[-300, -590], [-900, -520], [-1330, -260], [-1330, 400], [-1300, 1250]], fast: 33, from: 60, traffic: 0.3, wild: 1, hour: [21.4, 21.6], wet: 1, shots: [[low, 4.5], [back, 3.5], ["behind", 4], [low, 4], ["seat", 3.5]], start: chase, each: c => { S.stars = 3; S.unseen = 0; talk(c, [[3, "monica", "all units, he's in the rat rod again."], [6, "unit 4", "which way's he going?"], [8.4, "monica", "all of them, hon."], [12, "unit 9", "he just waved at me, monica."], [15, "monica", "well, did you wave back?"]]); } },
    { name: "booms", say: "it's fine", go: [[1470, 2602], [1276, 2538], [763, 2390]], fast: 20, from: 60, hour: [20.5, 20.6], traffic: 0.2, shots: [["front", 4], [low, 3], ["front", 4]], start: line_, each: boom },
    { name: "end", say: "it's free. go drive around", go: [[700, 660], [520, 480], [330, 290], [90, 30]], fast: 10, hour: [18.75, 18.95], hold: 12, big: 1, shots: [[away, 10]] },
  ];

  // ---------------------------------------------------------------- the car for each scene
  function ride(type) {
    CREW.off(true); if (car !== player) { const v = car; GAME.leave(true); cars.splice(cars.indexOf(v), 1); }
    if (type === "maloo" || type === "moon") { player.hidden = 0; const p = CREW.pets.find(q => q.n === type); return !!p && CREW.on(p); }
    const v = makeVehicle(type, player.x, player.y, player.a, { lock: 0, keep: 1 }); cars.push(v); GAME.enterNow(v); return car === v;
  }

  // ---------------------------------------------------------------- running it
  const KEEP = ["frozen", "hour", "forced", "cloudy", "rain", "wet", "flood", "floodTo", "trafficMul", "flash", "grey", "hurt", "camMode"], POSE = ["x", "y", "z", "a", "vx", "vy", "hp", "hidden", "down", "pose"];
  // called every frame the title's up
  function idle(dt) { if (off || document.hidden || !(CREW.pets.length || still > WAIT + 15)) return; if ((still += dt) > WAIT) start(); }
  function start() {
    const some = l => Object.fromEntries(l.map(k => [k, env[k]]));
    kept = { env: some(KEEP), save: window.save, SAVE: JSON.stringify(SAVE), sky: MAIN.sky(), zoom: zoomMul, cars: cars.filter(v => v.keep), me: Object.fromEntries(POSE.map(k => [k, player[k]])), safe: S.lastSafe };
    window.save = () => {}; on = true; tired = false; went = 0; n = -1; S.state = "play"; S.god = true; cars.length = 0; document.body.classList.add("demo"); go = $("go").textContent; $("go").textContent = touch.on ? "tap to drive" : "press anything to drive"; $("demo").hidden = false; dark(true); next(); AWAKE.check();
  }
  function next() {
    end(); n++; if (n >= SCENES.length) { n = 0; went++; tired = true; AWAKE.check(); }      // it keeps the screen on for one time through. after that a phone can go to sleep
    const q = SCENES[n]; phase = "load"; t = 0; document.body.classList.toggle("last", !!q.big); dark(true); say(q.say);
    if (!ride(q.car || "ratrod")) return void (t = -1);
    try { c = MOVIE.set(q, () => {}); } catch (e) { console.warn(e.message); t = -1; return; }
    zoomMul = q.zoom || 1; scale = Math.min(innerWidth, innerHeight * 1.25) / 74 * zoomMul; env.trafficMul = q.traffic ?? 1; NPC.warm(); env.flood = env.floodTo = q.flood || 0; if (q.wet) env.wet = 1; if (q.start) q.start(c);
  }
  // cleans up after a scene
  function end() { c = null; MOVIE.stop(); S.slow = S.slip = 1; S.lockHeat = S.forceHeli = 0; if (S.stars) GAME.setStars(0); GAME.clearHeli(); touch.x = touch.gas = 0; touch.hb = false; stars(0); radio(null); for (let i = cars.length - 1; i >= 0; i--) if (cars[i].prop || cars[i].cop) cars.splice(i, 1); for (let i = people.length - 1; i >= 0; i--) if (people[i].cop) people.splice(i, 1); }
  const ready = () => !FAR.busy && WORLD.near(car.x, car.y, 150, true).every(q => q.grown);
  function frame(dt) {
    dt = Math.min(dt, 0.1); if (t < 0) return next(); t += dt;
    if (phase === "load") { if (t > 1.5 && (ready() || t > 9)) { phase = "roll"; t = 0; MOVIE.roll(); dark(false); } return; }
    const left = c.all - c.t; const w = (c.scene.words || []).filter(e => c.t > e[0]).pop(); if (w) say(c.t < w[0] + 2.2 ? w[1] : ""); else if (c.t > (c.scene.hold || 2.4)) say(""); if (left < 0.3 * S.slow) dark(true); if (!c.rolling) next();
  }
  hooks.step.push(dt => { if (on && c && c.rolling && c.scene.each) c.scene.each(c, dt); });
  // puts everything back. playing means there's no title to go back to, somebody wants to drive
  function stop(playing) {
    if (!on) return; end(); on = false; still = 0; phase = ""; say(""); dark(false); $("demo").hidden = true; document.body.classList.remove("demo", "last"); $("go").textContent = go;
    CREW.off(true); if (car !== player) GAME.leave(true); cars.length = 0; cars.push(...kept.cars); people.length = 0; people.push(player); Object.assign(player, kept.me, { vx: 0, vy: 0 });
    Object.assign(env, kept.env); env.cine = null; MAIN.sky(kept.sky); zoomMul = kept.zoom; window.save = kept.save; Object.assign(SAVE, JSON.parse(kept.SAVE)); S.god = false; S.last = null; S.lastSafe = kept.safe; S.heat = 0; look.yaw = look.p = look.px = look.py = 0; for (const k in keys) keys[k] = false; for (const k of ["toast", "big"]) $(k).classList.remove("on");
    camX = player.x; camY = player.y; camYaw = camBase = player.a; shake = 0; S.state = "title"; AWAKE.check(); if (playing) WORLD.stream(player.x, player.y, 170, 600);      // the blocks around the start got dropped while we were across town
  }
  addEventListener("pointermove", () => { if (!on) still = Math.min(still, WAIT - 5); });
  return { idle, frame, stop, SCENES, get on() { return on; }, get tired() { return on && tired; }, get n() { return n; }, get phase() { return phase; }, start };
})();
