// the car show part of 11th hour drag: what's parked there, who's sitting in the chairs, the two that do burnouts, the judge, and what they think of yours. the lot's in drag.js, and that's what loads this.
"use strict";
(() => {
  const { NAME, C, ST, JUDGE, SEATS: SEATS_, street, marks } = DRAG, OPEN = 19, CLOSE = 1, E = Math.PI / 2, CROWD = -965.3, TAU_ = Math.PI * 2, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), fwd = a => [Math.sin(a), -Math.cos(a)], STAND = [-141.6, -137, -129.4, -122.6, -118, -112.6, -109.4, -104];
  // ---------------------------------------------------------------- what's parked there. up is the hood
  const CARS = [
    { t: "muscle", y: -143.5, col: "#b3161b", up: 1 }, { t: "slab", y: -138.6, col: "#5a1790", up: 1, bass: 1 }, { t: "junebug", y: -131, col: "#86c5b4" }, { t: "lifted", y: -126.4, col: "#1f3f7a" }, { t: "sports", y: -121.8, col: "#f0b400", up: 1 },
    { t: "muscle", y: -117.2, col: "#101114", up: 1 }, { t: "pickup", y: -112.4, col: "#c9793a", up: 1 }, { t: "possum", y: -108.6, col: "#1b1c1f" }, { t: "compact", y: -105, col: "#77756c", junk: 1 }, { t: "earlybird", y: -101.4, col: "#e9e4d2" },
  ], ROWX = -972.6;
  // the two that can't sit still. each one goes out of the lot, does its thing in front of everybody, and comes back in a loop to where it was
  const LOUD = [{ t: "muscle", col: "#e8641b", y: -77, stage: -110, in: -88 }, { t: "slab", col: "#0d6b5e", y: -63, stage: -126, in: -55 }];
  // ---------------------------------------------------------------- who's out
  const FANS = ["jeans", "tee", "dad", "tank", "skirt", "polo", "long", "shorts", "track", "plant", "dress", "stripes", "gym", "sunday"];
  let S = null, show = [], loud = [], fans = [], shut = 0, told = false, tolled = false, marked = false, wasH = 0, pays = 0, judged = new Set(), run = null, hot = 0, cheer = 0, scuffed = false, hold = 0;
  const late = () => env.hour >= OPEN || env.hour < CLOSE, wet = () => (env.rain || 0) > 0.7, quiet = () => DEMO.on || STRESS.on || S.state !== "play", take = p => { const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); }, lose = p => { p.gig = null; p.bend = null; p.party = p.pose = 0; }, on = () => fans.length > 0;
  const lounge = (p, a, setQ, aim, K) => { if (!p.down) PURSE.lounge(p, a, setQ, aim, K); }, seatUp = (x, y) => !WORLD.near(x, y, 4).some(c => (c.things || []).some(t => t.k === "lawnchair" && t.hit && Math.hypot(t.x - x, t.y - y) < 0.5));
  // a hood or a trunk standing open. the hole's the same one a wreck leaves, and the lid gets drawn on its hinge (drawLoose in render3d.js)
  const pop = (v, z, th) => { if (!WRECK.MID[v.type] || !WRECK.MID[v.type][z]) return; v.gone_ = (v.gone_ || 0) | 1 << z - 1; (v.popped = v.popped || {})[z] = th; }, shutIt = v => { if (!v.popped) return; for (const z in v.popped) v.gone_ &= ~(1 << z - 1); v.popped = null; };
  const park = (t, x, y, a, o) => { for (let i = cars.length - 1; i >= 0; i--) if (cars[i] !== car && !cars[i].keep && Math.hypot(cars[i].x - x, cars[i].y - y) < 5) cars.splice(i, 1); if (Math.hypot(car.x - x, car.y - y) < 4) return null; const v = makeVehicle(t, x, y, a, { mode: "show", keep: 1, lock: 0, ...o }); cars.push(v); return v; };
  function gather() {
    clear(); const off = Math.floor(Math.random() * FANS.length); let n = 0;
    for (const q of CARS) { const v = park(q.t, ROWX, q.y, E + (n++ * 7 % 5 - 2) * 0.012, { color: q.col, lamp: 0 }); if (!v) continue; if (q.up) pop(v, 3, 0.95); if (q.junk) { v.gone_ = 1 | 4 | 16; v.popped = {}; v.hp = v.spec.hp * 0.62; } v.stand = { q, x: v.x, y: v.y }; show.push(v); }
    LOUD.forEach((q, i) => { const v = park(q.t, -971, q.y, E, { color: q.col, driver: 1 }); if (v) loud.push({ v, q, i, st: "park", t: i ? 22 : 5, way: [], n: 0 }); });
    const add = (x, y, o) => { const p = makePerson(x, y, { who: FANS[(off + fans.length) % FANS.length], hp: 40, a: E }); p.gig = { home: [x, y], fun: rand(0, 3), ...o }; people.push(p); fans.push(p); return p; };
    for (const [x, y] of SEATS_) if (seatUp(x, y)) { const p = add(x, y, { sit: 1 }); p.bend = lounge; p.tall = 1; } for (const y of STAND) add(CROWD + rand(-0.3, 0.3), y + rand(-0.4, 0.4), {});
    add(-969.2, -122.9, { look: [-971.6, -121.8] }); add(-969, -111, { look: [-971.6, -112.4] }); add(-985.2, -99.6, { look: [JUDGE.x, JUDGE.y] });
  }
  const mineNow = v => v === car || v.mode === "player" || v === S.last;
  function clear() { for (const p of fans) { take(p); lose(p); } fans = []; for (const v of [...show, ...loud.map(l => l.v)]) { v.roast = 0; if (mineNow(v)) { shutIt(v); continue; } const i = cars.indexOf(v); if (i >= 0) cars.splice(i, 1); } show = []; loud = []; run = null; }
  // everybody goes at once. the cars stay, you can't carry a car
  function scatter(why, calm) {
    if (!on()) return; const l = fans; fans = []; shut = 75; run = null; for (const p of l) { lose(p); if (p.down) continue; p.z = 0; NPC.joinWalk(p); if (!p.walk) { take(p); continue; } if (calm) continue; const a = Math.PI + rand(-0.9, 0.9); Object.assign(p, { flee: rand(4, 8), fx: Math.cos(a), fy: Math.sin(a) }); if (Math.random() < 0.3) SFX.scream(p); }
    if (why && dist(C, car) < 90) HUD.toast(why, 3.4);
  }
  function scare(x, y, rad) { if (on() && x > -990 - rad && x < -960 + rad && y > -150 - rad && y < -92 + rad) scatter("show's over. nobody even closed their hood."); }
  function crowd(dt) {
    hot = Math.max(0, hot - dt * 0.5); let see = null; for (const l of loud) if (l.v.roast > 0.2) see = l.v; if (run) see = car; if (see) hot = Math.min(1, hot + dt);
    for (const p of fans) {
      if (p.down) return scatter("somebody got hurt. show's over."); const g = p.gig; let [x, y] = g.home;
      if (g.sit) { if ((g.chk = (g.chk || 0) - dt) < 0) { g.chk = 1; if (!seatUp(x, y)) { g.sit = 0; g.home[0] = CROWD; p.bend = null; } } Object.assign(p, { x, y, a: E, vx: 0, vy: 0, amp: 0 }); p.eye = see ? clamp(angDiff(Math.atan2(see.x - x, y - see.y), E), -1, 1) : 0; continue; }
      if (car === player) { const dx = x - player.x, dy = y - player.y, d = Math.hypot(dx, dy) || 1; if (d < 1.1) { x = player.x + dx / d * 1.1; y = player.y + dy / d * 1.1; } }
      const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d > 0.08) { const v = Math.min(1.6 * dt, d); p.x += dx / d * v; p.y += dy / d * v; } p.vx = p.vy = p.amp = 0; const to = see && !g.look ? see : g.look ? { x: g.look[0], y: g.look[1] } : { x: ST.x, y: p.y - 6 }; p.a += angDiff(Math.atan2(to.x - p.x, p.y - to.y), p.a) * Math.min(1, dt * 5);
      if ((g.fun -= dt) < 0) { g.fun = rand(1.5, 4); g.how = Math.random(); } const up = hot > 0.4 && !g.look; p.party = up && g.how < 0.5 ? 1 : 0; p.pose = up && g.how > 0.68 ? 2 : 0;
    }
    if (hot > 0.6 && (cheer -= dt) < 0) { cheer = rand(3, 6); SFX.cheer(CROWD, ST.y, 0.6); }
  }

  // ---------------------------------------------------------------- the two in the street
  const busy = (x0, x1, y0, y1, me) => cars.some(c => c !== me && !c.stand && !c.dead && c.x > x0 && c.x < x1 && c.y > y0 && c.y < y1), law = () => S.stars > 0 || MISSIONS.cur || cars.some(c => c.cop && !c.dead && dist(c, ST) < 75) || car.type === "cop" && dist(car, ST) < 75;
  // aim at the next spot on the list. it stops for whatever's in front of it
  function steerTo(l, x, y, sp, dt) {
    const v = l.v, a = Math.atan2(x - v.x, v.y - y), d = angDiff(a, v.a), s = v.speedF || 0, [fx, fy] = fwd(v.a), shutOff = o => { const dx = o.x - v.x, dy = o.y - v.y, u = dx * fx + dy * fy, n = Math.abs(dx * -fy + dy * fx); return u > 0 && u < v.len / 2 + (o.len || 0.5) / 2 + 2 + s * 0.7 && n < 1.6 + (o.wid || 0.5) / 2; };
    const blocked = cars.some(o => o !== v && !o.stand && Math.abs(o.x - v.x) < 25 && Math.abs(o.y - v.y) < 25 && shutOff(o)) || people.some(p => !p.down && !p.hidden && Math.abs(p.x - v.x) < 18 && Math.abs(p.y - v.y) < 18 && shutOff(p)); const want = blocked ? 0 : Math.min(sp, Math.abs(d) > 0.5 ? 4.5 : sp);
    l.jam = blocked ? (l.jam || 0) + dt : 0; if (l.jam > 5) { l.back = 1.8; l.jam = 0; } if (l.back > 0) { l.back -= dt; GAME.drive(v, s < -4 ? 0 : -0.7, clamp(-d * 2, -1, 1), false, dt); return; }      // stuck behind something. back up and try it again
    GAME.drive(v, s > want + 0.8 ? -clamp((s - want) * 0.25, 0.2, 1) : s < want ? clamp((want - s) * 0.5, 0.25, 1) : 0, clamp(d * 2.4, -1, 1), false, dt);
  }
  const follow = (l, sp, dt) => { const w = l.way[0]; if (!w) return true; const v = l.v, s = w[2] || sp; steerTo(l, w[0], w[1], s, dt); const [fx, fy] = fwd(v.a), dx = w[0] - v.x, dy = w[1] - v.y, m = Math.hypot(dx, dy); if (m < (s > 9 ? 6 : 2.4) || m < 7 && dx * fx + dy * fy < -0.3) l.way.shift(); return !l.way.length; };
  const homeWay = q => [[-957.6, q.in - 14, 9], [-959.6, q.in - 4, 5], [-965, q.in - 0.5, 5], [-975, q.in, 5], [-982.5, q.in + 2.5, 4], [-984, q.y - 4, 4], [-980.5, q.y, 4], [-975, q.y, 4], [-970, q.y, 3]];
  function act(l, dt) {
    const { v, q } = l; if (v.dead || mineNow(v)) { if (mineNow(v)) { v.keep = 0; HUD.toast("you took it in the middle of the show. they're all on their phones.", 3.4); } loud.splice(loud.indexOf(l), 1); return; } v.mode = "show"; v.driver = 1; l.t -= dt; l.n += dt; const go = (st, t) => { l.st = st; l.t = t; l.n = 0; };
    if (l.st === "park") { const s = v.speedF || 0; v.lamp = 0; GAME.drive(v, s > 0.4 ? -1 : 0, 0, false, dt); if (l.t > 0 || !on() || wet() || law() || dist(car, ST) > 190) return; if (loud.some(o => o !== l && o.st !== "park") && !hold) return; if (busy(-964, -946, q.y - 16, q.y + 16, v) && l.t > -10) return; v.lamp = 1; l.way = [[-963, q.y, 5], [-956.5, q.y - 3.5, 5], [-953, q.y - 11, 7], [-953.6, q.stage + 7, 8]]; go("out", 0); return; }
    if (l.st === "out") { if (follow(l, 7, dt)) go("stop", 0); else if (l.jam > 4 && v.y > -160 && Math.abs(v.x - ST.x) < 5) go("stop", 0); else if (l.n > 40) { l.way = homeWay(q); go("home", 0); } }
    else if (l.st === "stop") { const s = v.speedF || 0; GAME.drive(v, s > 0.3 ? -1 : 0, 0, false, dt); if (l.n > 1.2 && s < 0.4) { l.dir = Math.random() < 0.5 ? -1 : 1; l.turn = 0; l.want = 2 + Math.floor(Math.random() * 3); go("burn", 0); } }
    else if (l.st === "burn") {      // hold it still and cook them, then let it come around a few times. it quits pointed up the road
      const spin = l.n > 3.6, was = v.a, end = l.turn > (l.want - 0.12) * TAU_ && Math.abs(angDiff(0, v.a)) < 0.7; if (law() && l.n > 1 || end || l.n > 17 || spin && busy(v.x - 4.6, v.x + 4.6, v.y - 5, v.y + 5, v)) { l.way = [[-953.4, v.y - 24, 17], [-952, -158, 17], [-950.6, -174, 7], [-951.6, -178.5, 4], [-955, -181.5, 4], [-958.6, -178.5, 4], [-958.2, -165, 9]].filter(w => w[1] < v.y - 6 || w[0] < -957); l.way.push(...homeWay(q)); go("home", 0); return; }
      GAME.drive(v, 1, spin ? l.dir : Math.sin(l.n * 2.3) * 0.07, true, dt); l.turn += Math.abs(angDiff(v.a, was));
    } else if (l.st === "home") {
      const jump = l.way[0] && l.way[0][2] > 12; if (follow(l, 8, dt)) { go("park", hold ? 30 : rand(12, 26)); return; } if (jump && l.n < 1.6) v.roast = Math.max(v.roast, 0.5 - l.n * 0.3);
      if (l.n > 55) { if (dist(car, v) > 60 || NPC.hiddenSpot(v.x, v.y, 4) && NPC.hiddenSpot(-970, q.y, 4)) { Object.assign(v, { x: -970.5, y: q.y, a: E, vx: 0, vy: 0, av: 0 }); go("park", 15); } else l.n = 45; }
    }
  }

  // ---------------------------------------------------------------- yours. how long you held it, how many times around, and what they think of it
  function burnout(dt) {
    if (car === player || !on()) { run = null; return; } const hotNow = car.roast > 0.25 && street(car); if (hotNow) { run = run || { t: 0, a: 0, gap: 0 }; run.t += dt; run.a += Math.abs(car.av) * dt; run.gap = 0; return; } if (!run || (run.gap += dt) < 0.7) return;
    const r = run, n = Math.floor(r.a / TAU_ + 0.15); run = null; if (r.t < 1.6) return; COUNT.game("burnouts"); const all = clamp(10 + n * 15 + r.t * 2, 10, 120), cash = SAVE.crime && pays < 4 ? Math.round(all / 5) * 5 : 0; if (cash) { pays++; GAME.pay(cash); } SFX.cheer(CROWD, car.y, n > 2 ? 1 : 0.6); hot = 1;
    const what = !n ? "that's a burnout. somebody's dad nodded." : n === 1 ? "one donut. it counts." : n < 4 ? `${n} donuts. a guy stood up out of his chair.` : n < 8 ? `${n} donuts. those tires were new tuesday.` : `${n} donuts. those were tires. now they're the road.`; HUD.toast(`${what} ${cash ? `they passed a hat, you got $${cash}.` : SAVE.crime ? "the hat's empty. do it for the love of it." : ""}`.trim(), 4);
  }
  const SAYS = { muscle: "it's loud. that's most of the points.", sports: "clean. nobody trusts it.", slab: "they heard you from calder.", junebug: "everybody smiled. it's 46 horsepower.", lifted: "had to stand on a chair to judge it.", jacked: "the judge asked if you're ok. he meant it.", f409: "it's here. the back's still pulling in.", pickup: "it's got a real scratch in the bed. respect.", sedan: "it's a sedan. you parked it nice though.", compact: "it's got a wing now? no. ok.", tantrum: "it's cute. it's scared.", taxi: "the meter's running.", bus: "you brought a bus to a car show.", van: "nobody asked what's in it.", truck: "it's a truck truck.", ratrod: "409 inches of who knows. one short.", getter: "somebody's grandma does the shopping in that?", dreamsicle: "now everybody wants ice cream.", whale: "it's big and it's white and it knows it.", heeler: "good dog.", earlybird: "it's a golf cart. it wins every year.", cart: "second place. the other golf cart's been coming here longer.", possum: "it leaked on the judge.", badidea: "it's in the name.", scooter: "the judge gave it a push.", minibike: "adorable. next.", creek: "it's still dripping.", sxs: "there's half a pasture on it.", digger: "you dug this spot yourself.", minidigger: "it's a little guy." };
  const score = v => v.type === "earlybird" ? 409 : v.type === "ratrod" || v.type === "cart" ? 408 : 180 + [...v.type + v.color].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7) % 210;
  function go(p, clock) {
    if (S.dead || S.busted || S.enter || MISSIONS.cur || p.used > clock) return ""; if (!late()) return "the show's at 7. the chairs are holding everybody's spot."; if (wet()) return "rained out. it's paint, you know."; if (!on()) return "nobody's here to judge you."; if (car === player) return "the judge only does cars. bring one."; if (Math.hypot(car.vx, car.vy) > 2) return "";
    if (car.type === "cop" || car.type === "swat") { scatter("you pulled up in that. everybody remembered something they had to do."); return ""; } if (judged.has(car.id)) return "you've been judged. it's final."; p.used = clock + 2; judged.add(car.id); COUNT.game("carshow"); const s = score(car), cash = SAVE.crime && judged.size < 4 ? s === 409 ? 100 : 25 : 0; if (cash) GAME.pay(cash); SFX.cheer(JUDGE.x, JUDGE.y, s > 400 ? 1 : 0.4);
    HUD.toast(`${s} out of 409. ${SAYS[car.type] || "it's got wheels. that's the first box."}${car.hp < car.spec.hp * 0.7 ? " they're calling the damage patina." : ""}${cash ? ` $${cash}.` : ""}`, 4.6); return "";
  }

  // the slab's bass. it's one note, it's always one note
  let bus = null, nextT = 0, step = 0;
  function thump() {
    const K = SFX.kit, v = show.find(s => s.stand && s.stand.q.bass), live = v && !quiet() && on(), d = v ? dist(v, car) : 999; if (!K || !live && !bus) return; if (!bus) { const g = K.ac.createGain(), p = K.ac.createStereoPanner(); g.gain.value = 0; g.connect(p).connect(K.fx); bus = { g, p }; }
    const q = K.at(ROWX, -138.6, 22), t = K.now(); bus.g.gain.setTargetAtTime(live && d < 90 ? q.v * 0.42 : 0, t, 0.15); bus.p.pan.setTargetAtTime(q.p * 0.7, t, 0.1); if (!live || d > 100) return; const s16 = 60 / 72 / 4; if (nextT < t - 0.3) nextT = t + 0.05;
    while (nextT < t + 0.18) { const k = step % 16; if ([0, 3, 6, 10].includes(k)) K.tone(bus.g, nextT, 0.5, "sine", 62, step % 64 > 47 ? 34 : 41, 0.95); if (k === 4 || k === 12) K.burst(bus.g, nextT, 0.12, "bandpass", 1700, 1200, 0.6, 0.35); if (k % 2 === 0) K.burst(bus.g, nextT, 0.025, "highpass", 6500, 6500, 0.08); if (k === 0) K.burst(bus.g, nextT, 0.3, "bandpass", 180, 150, 3, 0.3); step++; nextT += s16; }      // the last one's the license plate
  }

  S = GAME.S; GAME.places.push({ kind: "drag", n: NAME, x: JUDGE.x, y: JUDGE.y, z: 0, r: 3, go });
  hooks.step.push(dt => {
    if (!S) return; if (!late()) { told = tolled = false; pays = 0; judged.clear(); } if (shut > 0) shut -= dt; if (hold > 0) hold = Math.max(0, hold - dt); const d = dist(C, car); if (d < 200 && !marked) { marked = true; marks(); } else if (d > 420) marked = false;
    if (quiet()) { if (show.length || on()) clear(); return; } const can = late() && !wet(), out = show.length || loud.length;
    if (out ? d > 245 || !can && d > 110 : false) return clear(); if (!out && can && d < 225 && shut <= 0) gather(); else if (out && !on() && can && shut <= 0 && (d > 70 || NPC.hiddenSpot(CROWD, ST.y, 6))) gather();
    for (const l of [...loud]) act(l, dt); for (let i = show.length - 1; i >= 0; i--) { const v = show[i], s = v.stand; if (mineNow(v)) { shutIt(v); v.keep = 0; v.stand = null; show.splice(i, 1); if (on()) HUD.toast(v.type === "earlybird" ? "you took the golf cart. it was winning." : "that's somebody's baby. he's running after you in sandals.", 3.4); continue; } if (v.dead) { v.popped = null; v.stand = null; v.keep = 0; show.splice(i, 1); continue; } if (Math.hypot(v.x - s.x, v.y - s.y) > 0.9 && !scuffed) { scuffed = true; if (on()) HUD.toast("you bumped one. he just had it painted. in 1998.", 3.4); } }
    if (!on()) return; if (!can) return scatter(wet() ? "rain. everybody ran to get their windows up." : "1 am. they've all got church or work.", !wet());
    crowd(dt); if (!on()) return; burnout(dt);
    if (env.hour >= 23 && env.hour < 23.5 && !tolled) { tolled = true; if (d < 120 && loud.length > 1 && !law()) { hold = 40; for (const l of loud) if (l.st === "park") l.t = l.i * 1.5; HUD.toast("it's 11. it's the 11th hour. on 11th hour.", 3.6); } }
    if (d < 45 && !told && !MISSIONS.cur && !S.stars && car !== player) { told = true; HUD.toast(touch.on ? "11th hour drag. stop in the street, then hold slide. that's a burnout. steer it for donuts." : "11th hour drag. stop in the street, then hold slide and gas. that's a burnout. steer it for donuts.", 5.5); }
    // anything quick up in the chairs and they're gone
    if (car !== player && Math.hypot(car.vx, car.vy) > 5 && car.x < -961.8 && fans.some(p => Math.abs(p.x - car.x) < 4.5 && Math.abs(p.y - car.y) < 4.5)) scatter("you drove through the chairs. there's a line for that.");
  });
  hooks.frame.push(() => { if (S) thump(); });
  Object.assign(DRAG, { CARS, scare, scatter }); for (const [k, f] of [["show", () => show], ["loud", () => loud], ["fans", () => fans], ["run", () => run]]) Object.defineProperty(DRAG, k, { get: f });
})();
