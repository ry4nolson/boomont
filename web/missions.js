// missions, each built from a real southeast texas news story. nobody real is named and the brands are knockoffs.
"use strict";
const MISSIONS = (() => {
  const S = GAME.S, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), speed = v => Math.hypot(v.vx, v.vy); let cur = null, wait = 0, list = [], target = null;

  // ---------------------------------------------------------------- finding real places
  function street(re, x, y) { let b = null, bd = 1e9; for (const r of MAP.roads) if (r.n !== undefined && r.c <= 6 && re.test(MAP.names[r.n])) for (let i = 0; i < r.p.length; i += 2) { const d = Math.hypot(r.p[i] - x, r.p[i + 1] - y); if (d < bd) { bd = d; b = { x: r.p[i], y: r.p[i + 1] }; } } return b || snapToRoad(x, y); }
  function corner(a, b, x = 0, y = 0) { const pts = re => { const l = []; for (const r of MAP.roads) if (r.n !== undefined && r.c <= 6 && re.test(MAP.names[r.n])) for (let i = 0; i < r.p.length; i += 2) l.push([r.p[i], r.p[i + 1]]); return l; }, A = pts(a), B = pts(b); let best = null, bd = 1e9; for (const p of A) for (const q of B) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]) + Math.hypot(p[0] - x, p[1] - y) * 0.0005; if (d < bd) { bd = d; best = { x: p[0], y: p[1] }; } } return best; }
  const poi = (re, x = 0, y = 0) => MAP.pois.filter(p => re.test(p.k) || re.test(p.n)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  const road = p => { const q = snapToRoad(p.x, p.y); return { x: q.x, y: q.y, z: q.z, a: q.a }; };
  // open ground beside a building, facing the street
  function yard(b, off = 2) { const n = nearestRoad(b.cx, b.cy, 200, false, 6) || nearestRoad(b.cx, b.cy, 400); if (!n) return { x: b.cx, y: b.bb[3] + off, z: 0 }; const s = n.s, t = segT(b.cx, b.cy, s.ax, s.ay, s.bx, s.by), rx = lerp(s.ax, s.bx, t), ry = lerp(s.ay, s.by, t), d = Math.hypot(rx - b.cx, ry - b.cy) || 1; for (let k = 0; k < d; k += 0.5) { const x = b.cx + (rx - b.cx) / d * k, y = b.cy + (ry - b.cy) / d * k; if (!buildingAt(x, y)) return { x: x + (rx - b.cx) / d * off, y: y + (ry - b.cy) / d * off, z: 0 }; } return { x: rx, y: ry, z: 0 }; }
  const nearB = (x, y, r, f) => query(x - r, y - r, x + r, y + r, "buildings").filter(f).sort((a, b) => Math.hypot(a.cx - x, a.cy - y) - Math.hypot(b.cx - x, b.cy - y));

  // ---------------------------------------------------------------- step helpers
  const spawnCar = (type, p, o = {}) => { for (let i = cars.length - 1; i >= 0; i--) if (cars[i] !== car && !cars[i].keep && D(cars[i], p) < 6) cars.splice(i, 1); const v = makeVehicle(type, p.x, p.y, p.a || 0, Object.assign({ keep: 1, mission: 1, lock: 0, z: p.z || 0 }, o)); cars.push(v); cur.ents.push(v); return v; };
  const item = (k, p, o = {}) => { const it = GAME.drop(k, p.x, p.y, p.z || 0, Object.assign({ t: 1e9, still: 1, s: 1 }, o)); cur.items.push(it); return it; };
  const getIn = (v, text) => ({ text, target: () => v, done: () => car === v });
  const goTo = (p, text, o = {}) => ({ text, target: () => p, need: o.need, tick: o.tick, enter: o.enter, done: () => D(car, p) < (o.r || 5.5) && speed(car) < (o.fast ? 99 : 4.5) && (!o.need || car === o.need) && (!o.foot || car === player), after: o.after });
  const grab = (it, text, after) => ({ text, target: () => ({ x: it.x, y: it.y, z: it.bz, r: 1.4 }), done: () => car === player && D(player, it) < 1.6, after: () => { S.carry = it; SFX.pickup(); after && after(); } });
  const putIn = (v, text, after) => ({ text, target: () => v, done: () => S.carry && car === player && D(player, v) < v.len / 2 + 1.3, after: () => { const it = S.carry; S.carry = null; it.on = v; it.slot = (v.load = (v.load || 0) + 1) - 1; SFX.thud(v.x, v.y); after && after(); } });
  const lose = text => ({ text, target: () => null, done: () => !S.stars });

  // ---------------------------------------------------------------- the missions
  const DEFS = [
    { id: "gator", letter: "g", name: "porch gator", story: "june 2024. a young gator showed up on a doormat near the port.", pay: 500,
      at: () => road(poi(/animal_shelter/, 91, -1387) || { x: 91, y: -1387 }),
      run(m) {
        const vet = road(MAP.pois.find(p => /veterinary/.test(p.k) && /dowlen/i.test(p.n)) || { x: -2224, y: -560 }), house = nearB(1050, 900, 300, b => b.h < 4.6 && b.t === 0)[0], porch = house ? yard(house, 0.6) : { x: 1050, y: 900 }; let rel = null, best = 1e9;
        for (const r of MAP.rivers) if (r.n && /bayou/i.test(r.n)) for (let i = 0; i < r.p.length; i += 2) { const d = Math.hypot(r.p[i] - vet.x, r.p[i + 1] - vet.y); if (d < best && d > 900 && nearestRoad(r.p[i], r.p[i + 1], 25, false, 6)) { best = d; rel = { x: r.p[i], y: r.p[i + 1], n: r.n }; } }
        const bayou = road(rel || { x: -760, y: -1450 }), spot = curbSpot(m.at), truck = spawnCar("pickup", spot, { color: 0xe8e6e0 }), g = item("gator", porch, { col: 0x4a5c28, a: 2 }); m.mad = 15; m.t = 0;
        const angry = dt => { if (car === truck) { if (speed(truck) > 29) m.mad += 5 * dt; if (keys.hb && speed(truck) > 8) m.mad += 9 * dt; } m.mad = Math.max(0, m.mad - 2.4 * dt); g.a += Math.sin(performance.now() / (m.mad > 60 ? 40 : 200)) * 0.03; HUD.meter("gator", m.mad, true); if (m.mad >= 100) fail("the gator got loose in the cab. it's animal control's truck now."); };
        m.crash = n => { if (g.on) m.mad += Math.min(38, n * 2.6); }; m.vital = truck;
        return [getIn(truck, "animal control is short a driver. take the truck."), goTo(road(porch), "someone's got a gator on their doormat near the port. go get it.", { r: 9 }), grab(g, "there it is. pick it up. gently."), putIn(truck, "put it in the bed before it thinks about it"),
          Object.assign(getIn(truck, "get back in"), { tick: angry }), goTo(vet, "it's got a fishing hook in its mouth. vet on downleaux. drive nice.", { need: truck, enter: () => { m.t = D(truck, vet) / 15 + 45; }, tick: dt => { angry(dt); HUD.timer(m.t -= dt); if (m.t <= 0) fail("too slow. the hook's fine, you're fired."); }, after: () => HUD.timer(null) }),
          goTo(bayou, `hook's out. turn it loose at ${rel ? rel.n.toLowerCase() : "the bayou"}.`, { need: truck, tick: angry, r: 7, after: () => { m.bonus = Math.max(0, Math.round((60 - m.mad) * 10)); } })];
      }, end: "gator's home. it didn't say thanks." },

    { id: "k9", letter: "k", name: "good boy", story: "2016. a guy stole a k9 unit during a traffic stop. the dog was still in the back.", pay: 1200,
      at: () => road(corner(/^laurel/i, /interstate 10|i 10|frontage|service road|11th/i, -1530, 375) || { x: -1530, y: 375 }),
      run(m) {
        const q = curbSpot(m.at, 14), v = spawnCar("cop", q, { siren: 1 }), end = road(corner(/^college/i, /dowlen/i, -2190, 1000) || { x: -2190, y: 1000 }); m.vital = v; v.hp = v.spec.hp = VEH.cop.hp; S.lockSpray = "nobody's painting a cop car."; let bark = 0; m.dog = 100; m.crash = n => { if (car === v) { m.dog -= Math.min(24, n * 1.25); SFX.shout(v); } };
        const dog = dt => { HUD.meter("dog", m.dog); m.dog = Math.min(100, m.dog + dt * 0.4); if ((bark -= dt) < 0) { bark = 2 + Math.random() * 4; if (car === v) SFX.thud(v.x, v.y); } if (m.dog <= 0) fail("you hurt the dog. come on, man."); };
        return [getIn(v, "that cruiser's running and nobody's in it. perfect."), Object.assign(lose("there's a dog in the back. lose the cops. don't hurt the dog."), { enter: () => { GAME.setStars(3); HUD.toast("something in the back seat is breathing"); }, tick: dog }), goTo(end, "take him down to the south end of downleaux. somebody'll find him.", { need: v, tick: dog, after: () => { m.bonus = Math.round(m.dog * 6); v.siren = 0; } })];
      }, end: "he's fine. he's a good boy. you're not." },

    { id: "tv", letter: "t", name: "under the limit", story: "a guy ran from police with a stolen tv and never once broke the speed limit.", pay: 1500,
      at: () => { const w = MAP.pois.filter(p => /wal-?mart/i.test(p.n)).sort((a, b) => a.y - b.y)[0] || poi(/department_store|supermarket/); const b = buildingAt(w.x, w.y) || nearB(w.x, w.y, 120, () => true)[0]; return b ? yard(b, 5) : road(w); },
      run(m) {
        const car0 = curbSpot(m.at, 0), v = spawnCar("sedan", Object.assign({}, m.at, { x: m.at.x + 7, y: m.at.y + 4, a: 0 }), { color: 0x6d7278 }), tv = item("tv", { x: m.at.x - 5, y: m.at.y + 1 }, { a: 0.3 }), c = street(/^concord/i, -900, -1700), apt = nearB(c.x, c.y, 420, b => b.t === 5)[0] || nearB(c.x, c.y, 300, () => true)[0], door = yard(apt, 1.2), stop = road(door); m.sus = 0; m.vital = v; const LIM = [65, 55, 45, 40, 35, 40, 30, 20]; void car0; m.crash = n => { if (car === v && tv.on) m.sus += n * 1.6; };
        const watch = dt => { if (car === v) { const r = v.road, l = r ? LIM[r.c] : 20, mph = speed(v) * MPS2MPH; if (mph > l + 4) m.sus += dt * (6 + (mph - l) * 0.7); else m.sus -= dt * 2.5; HUD.objective(`take the tv home. speed limit: ${l}`); } m.sus = Math.max(0, m.sus); HUD.meter("suspicion", m.sus, true); if (m.sus >= 100) { m.sus = 55; GAME.setStars(Math.min(4, S.stars + 2)); HUD.toast("you broke the limit. now it's a chase."); } };
        return [grab(tv, "65 inches, wide open doors, nobody looking. grab it."), putIn(v, "it goes in the car. it doesn't fit. it goes in the car."), getIn(v, "drive it home. do not speed."), goTo(stop, "take the tv home. do not break the speed limit.", { need: v, tick: watch, r: 8, after: () => { HUD.meter("", null); GAME.setStars(2); } }), { text: "they found you anyway. get out and take the tv.", target: () => v, done: () => car === player && D(player, v) < 5, after: () => { tv.on = null; S.carry = tv; } }, goTo(Object.assign(door, { r: 1.6 }), "run it to the apartment", { foot: 1, r: 2.2, fast: 1, after: () => { S.carry = null; tv.x = door.x; tv.y = door.y; GAME.setStars(0); } })];
      }, end: "picture's great. there's a crack in it now." },

    { id: "copper", letter: "c", name: "copper season", story: "oct 2024. three people cut the copper out of an apartment complex.", pay: 1800,
      at: () => road(street(/^delaware/i, -2500, -470)),
      run(m) {
        const v = spawnCar("pickup", curbSpot(m.at, 8), { color: 0xb3261e }), bs = nearB(m.at.x, m.at.y, 330, b => b.t === 5 || b.t === 1 || b.t === 0).slice(0, 40), picks = []; for (const b of bs) { const y = yard(b, 1); if (picks.length < 3 && picks.every(p => D(p, y) > 26) && D(y, m.at) > 16) picks.push(y); } m.vital = v; const ind = MAP.areas.filter(a => a.k === "ind").map(a => ({ x: (a.bb[0] + a.bb[2]) / 2, y: (a.bb[1] + a.bb[3]) / 2 })).filter(p => D(p, m.at) > 1800).sort((a, b) => D(a, m.at) - D(b, m.at))[0] || { x: 1200, y: 1800 }, yardP = road(ind);
        const sp = picks.map(p => item("spool", p, { col: 0xffffff })), steps = []; sp.forEach((s, i) => { steps.push(grab(s, ["three spools of copper around this complex. go get the first one.", "two more", "last one"][i], () => { if (i === 1) { GAME.setStars(1); HUD.toast("somebody called it in"); } }), putIn(v, "load it in the red truck")); });
        steps.push(getIn(v, "that's all of it. go."), goTo(yardP, "scrap yard. every cop in town is looking for a red pickup. paint it or outrun them.", { need: v, r: 7, enter: () => { GAME.setStars(3); S.lockHeat = 1; m.spray = () => { S.lockHeat = 0; HUD.toast("what red truck"); }; } })); return steps;
      }, end: "$4 a pound. crime pays, barely." },

    { id: "wheel", letter: "p", name: "pop the wheel", story: "a 30 minute low speed chase in a stolen car, with the county helicopter overhead the whole way.", pay: 2000,
      at: () => road(street(/^ridgeland/i, 0, 1500)),
      run(m) {
        const v = spawnCar("compact", curbSpot(m.at, 9), { color: 0x9a9fa3, boost: 0.62 }), end = road(street(/martin luther king|mlk/i, 300, 1750)); m.vital = v; v.armorK = 0.55; m.t = 120; let cough = 4;
        const air = dt => { if ((cough -= dt) < 0) { cough = 3 + Math.random() * 6; if (car === v) { v.vx *= 0.75; v.vy *= 0.75; const [x, y] = [v.x - Math.sin(v.a) * 2, v.y + Math.cos(v.a) * 2]; for (let i = 0; i < 6; i++) GAME.smoke(x, y, 0.4, 0.6, 0.12, 0.4); SFX.shot("pistol", x, y); } } };
        return [getIn(v, "the column's already popped. usb cable's on the floor."), { text: "the helicopter's got you and this car won't do 65. outlast it.", target: () => null, enter: () => { GAME.setStars(2); S.lockHeat = 1; S.forceHeli = 1; S.lockSpray = "that car isn't worth paint."; }, tick: dt => { air(dt); HUD.timer(m.t -= dt); }, done: () => m.t <= 0, after: () => { HUD.timer(null); HUD.toast("helicopter's low on fuel"); S.forceHeli = 0; S.lockHeat = 0; GAME.setStars(1); } }, goTo(end, "it's leaving. dump the car on south mlk.", { need: v, tick: air, r: 7, after: () => GAME.setStars(0) })];
      }, end: "you parked it better than you stole it." },

    { id: "harvey", letter: "h", name: "dry town", story: "august 2017. harvey flooded the pump station. 120,000 people, no running water.", pay: 2500,
      at: () => road({ x: 900, y: -350 }),
      run(m) {
        const v = spawnCar("lifted", curbSpot(m.at, 8), { color: 0x1f4a36 }), civic = road(poi(/civic center/i) || { x: 300, y: 500 }), stops = []; for (let from = m.at, i = 0; i < 3; i++) { const p = MAP.pois.filter(q => /^shop:(convenience|supermarket)|^amenity:(fire_station|fuel|school)/.test(q.k) && D(q, from) > 500 && stops.every(s => D(s, q) > 450) && D(q, m.at) > 500).sort((a, b) => D(a, from) + D(a, civic) * 0.3 - D(b, from) - D(b, civic) * 0.3)[0]; if (p) stops.push(from = road(p)); } m.vital = v; m.t = 70 + [m.at, ...stops, civic].reduce((t, p, i, l) => i ? t + D(p, l[i - 1]) * 1.35 / 21 : 0, 0); m.undo = { hour: env.hour }; env.forced = "storm"; env.floodTo = 0.34; env.hour = 14; env.trafficMul = 0.18; HUD.fade();
        const wet = dt => { HUD.timer(m.t -= dt); if (m.t <= 0) fail("the shelter ran dry"); }, steps = [Object.assign(getIn(v, "the pump station's under water. take the big truck. it's the only thing that'll make it."), {})]; stops.forEach((p, i) => steps.push(goTo(p, `load bottled water. ${i + 1} of ${stops.length}.`, { need: v, r: 7, tick: wet, after: () => { const it = item("crate", v, {}); it.on = v; it.slot = i; SFX.thud(v.x, v.y); m.t += 45; } }))); steps.push(goTo(civic, "civic center. people are waiting on it.", { need: v, r: 8, tick: wet })); return steps;
      }, end: "you did a nice thing. don't make it weird." },
  ];
  function curbSpot(p, along = 7) { const q = snapToRoad(p.x, p.y, 200, 6), w = (q.r ? q.r.w / 2 : 3) - 0.9, s = Math.sin(q.a), c = Math.cos(q.a); return { x: q.x + c * w + s * along, y: q.y + s * w - c * along, a: q.a, z: q.z }; }

  // ---------------------------------------------------------------- running one
  hooks.ready.push(() => { list = DEFS.map(d => { let at = null; try { at = d.at(); } catch (e) { console.error(d.id, e); } return at && Object.assign(d, { at }); }).filter(Boolean); });
  function start(d) {
    HUD.clearWay(); cur = { d, at: d.at, ents: [], items: [], i: -1, bonus: 0, crash: null, spray: null }; GAME.setStars(0); try { cur.steps = d.run(cur); } catch (e) { console.error(e); cleanup(); cur = null; return; } HUD.big(d.name, "#ffb03a", "true story: " + d.story, 5); SFX.clear(); next();
  }
  function next() { const m = cur, o = m.steps[m.i]; if (o && o.after) o.after(); if (cur !== m) return; m.i++; const s = m.steps[m.i]; if (!s) return win(); if (s.enter) s.enter(); HUD.objective(s.text); HUD.dirty(); if (m.i > 0) SFX.tick(); }
  function cleanup() { S.lockHeat = S.lockSpray = S.forceHeli = 0; S.carry = null; env.forced = null; env.floodTo = 0; env.trafficMul = 1; HUD.meter("", null); HUD.timer(null); HUD.objective(""); if (cur) { for (const v of cur.ents) { v.keep = 0; v.mission = 0; v.boost = 0; v.armorK = 0; } for (const i of cur.items) { const k = GAME.items.indexOf(i); if (k >= 0) GAME.items.splice(k, 1); } } HUD.dirty(); }
  function win() { const d = cur.d, first = !SAVE.done[d.id], pay = Math.round((d.pay + cur.bonus) * (first ? 1 : 0.4)); SAVE.done[d.id] = 1; const n = Object.keys(SAVE.done).length; cleanup(); cur = null; wait = 5; GAME.pay(pay); SFX.win(); HUD.big("mission passed", "#8fd672", `$${pay.toLocaleString("en-US")}  ·  ${d.end}${n === list.length && first ? "  ·  that's all of them. for now." : ""}`, 5); }
  function fail(why) { if (!cur) return; cleanup(); cur = null; wait = 4; SFX.fail(); if (!S.dead && !S.busted) { HUD.big("mission failed", "#ff5a3c", why, 4.5); GAME.setStars(Math.min(S.stars, 1)); } }
  GAME.on.death.push(() => { if (cur) fail(""); }); GAME.on.crash.push(n => { if (cur && cur.crash) cur.crash(n); }); GAME.on.exit.push(v => { if (v.spray && cur && cur.spray) { cur.spray(); cur.spray = null; } });
  hooks.step.push(dt => {
    if (wait > 0) wait -= dt; target = null;
    if (!cur) { if (!SAVE.crime || wait > 0 || S.stars || S.dead || S.busted) return; for (const d of list) if (D(d.at, car) < 4 && speed(car) < 4) return start(d); return; }
    const m = cur; if (m.vital && (m.vital.dead || m.vital.sinking > 1 || m.vital.gone)) return fail("you wrecked the ride"); const s = m.steps[m.i]; if (s.tick) s.tick(dt); if (cur !== m) return;
    if (s.need && car !== s.need) { target = { x: s.need.x, y: s.need.y, z: s.need.z, r: 3.4 }; if (!m.nag) { m.nag = 1; HUD.objective("get back in"); } } else { if (m.nag) { m.nag = 0; HUD.objective(s.text); } target = s.target ? s.target() : null; } if (s.done()) next();
    if (S.carry) { const [x, y] = [Math.sin(player.a), -Math.cos(player.a)]; Object.assign(S.carry, { x: player.x + x * 0.75, y: player.y + y * 0.75, z: player.z + 0.75, a: player.a }); }
    if (cur) for (const it of cur.items) if (it.on) { const v = it.on, f = [Math.sin(v.a), -Math.cos(v.a)], b = v.type === "pickup" ? 0.68 : v.type === "lifted" ? 1.24 : 1.43, o = v.type === "sedan" ? 0 : -v.len * 0.2 - it.slot * 0.95; it.x = v.x + f[0] * o; it.y = v.y + f[1] * o; it.z = v.z + b; if (it.k !== "gator") it.a = v.a + (it.k === "tv" ? 0 : 0); }
  });
  hooks.frame.push(() => { const l = []; if (cur) { if (target && !target.isPed) l.push({ x: target.x, y: target.y, z: target.z, r: target.spec ? 3.2 : target.r || 5, col: "#ffd23f" }); } else if (!S.stars && SAVE.crime) for (const d of list) if (D(d.at, car) < 260) l.push({ x: d.at.x, y: d.at.y, z: d.at.z, r: 3, col: "#ffb03a" }); for (const p of GAME.places) if ((SAVE.crime || p.n) && l.length < 8 && D(p, car) < 200) l.push({ x: p.x, y: p.y, z: p.z, r: p.kind === "spray" ? 3.4 : 1.6, col: p.kind === "spray" ? "#3fc878" : "#4f97ff" }); R3.setMarkers(l); });
  return { open: () => cur || !SAVE.crime ? [] : list, get cur() { return cur; }, get target() { return target; }, start, fail, get list() { return list; }, next };
})();
