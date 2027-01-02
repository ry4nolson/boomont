// missions, each built from a real southeast texas news story, except the ones with a tale instead of a story. nobody real is named and the brands are knockoffs.
"use strict";
const MISSIONS = (() => {
  const buzz = (f, ...a) => { if (typeof BEES !== "undefined") BEES[f](...a); };      // bees.js shows up right after the title does
  const S = GAME.S, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), speed = v => Math.hypot(v.vx, v.vy); let cur = null, wait = 0, list = [], target = null, last = null, lastT = 0, saved = null, fresh = null, here = null; const STOP = 2;      // slower than this, in meters a second, counts as stopped


  // ---------------------------------------------------------------- finding real places
  function street(re, x, y) { let b = null, bd = 1e9; for (const r of MAP.roads) if (r.n !== undefined && r.c <= 6 && re.test(MAP.names[r.n])) for (let i = 0; i < r.p.length; i += 2) { const d = Math.hypot(r.p[i] - x, r.p[i + 1] - y); if (d < bd) { bd = d; b = { x: r.p[i], y: r.p[i + 1] }; } } return b || snapToRoad(x, y); }
  function tail(re) { let b = null; for (const r of MAP.roads) if (r.n !== undefined && r.c >= 2 && r.c <= 6 && re.test(MAP.names[r.n])) for (let i = 0; i < r.p.length; i += 2) if (!b || r.p[i + 1] > b.y) b = { x: r.p[i], y: r.p[i + 1] }; return b; }      // the south end of a street
  const poi = (re, x = 0, y = 0) => MAP.pois.filter(p => re.test(p.k) || re.test(p.n)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  const road = p => { const q = snapToRoad(p.x, p.y); return { x: q.x, y: q.y, z: q.z, a: q.a }; };
  // open ground beside a building, facing the street
  function yard(b, off = 2) { const n = nearestRoad(b.cx, b.cy, 200, false, 6) || nearestRoad(b.cx, b.cy, 400); if (!n) return { x: b.cx, y: b.bb[3] + off, z: 0 }; const s = n.s, t = segT(b.cx, b.cy, s.ax, s.ay, s.bx, s.by), rx = lerp(s.ax, s.bx, t), ry = lerp(s.ay, s.by, t), d = Math.hypot(rx - b.cx, ry - b.cy) || 1; for (let k = 0; k < d; k += 0.5) { const x = b.cx + (rx - b.cx) / d * k, y = b.cy + (ry - b.cy) / d * k; if (!buildingAt(x, y)) return { x: x + (rx - b.cx) / d * off, y: y + (ry - b.cy) / d * off, z: 0 }; } return { x: rx, y: ry, z: 0 }; }
  const nearB = (x, y, r, f) => query(x - r, y - r, x + r, y + r, "buildings").filter(f).sort((a, b) => Math.hypot(a.cx - x, a.cy - y) - Math.hypot(b.cx - x, b.cy - y));

  // the closest regular house to a spot, and the closest apartment building
  const size = b => (b.bb[2] - b.bb[0]) * (b.bb[3] - b.bb[1]), house = (x, y) => nearB(x, y, 700, b => b.t === 0 && b.h < 6 && size(b) > 70 && size(b) < 420 && nearestRoad(b.cx, b.cy, 45, false, 6))[0], flats = (x, y) => nearB(x, y, 900, b => b.t === 5 && nearestRoad(b.cx, b.cy, 70, false, 6))[0];
  // somewhere right by p that a car really fits. nothing in the way, not in a building, not in the water
  function fits(type, p) { const v = makeVehicle(type, p.x, p.y, p.a || 0, { z: p.z || 0 }); if (!BUMP.hits(v, p.x, p.y, v.a, 0.2)) return p; const q = BUMP.open(v, 1); return q ? Object.assign({}, p, { x: q[0], y: q[1] }) : p; }
  // and the same for something you pick up on foot
  const free = (x, y) => !buildingAt(x, y) && !inWater(x, y) && !BUMP.near(x, y, 1).some(e => !e.soft && BUMP.round(x, y, 0.6, e));
  function reach(p) { for (let r = 0; r < 14; r += 0.7) for (let i = 0; i < (r ? 12 : 1); i++) { const x = p.x + Math.cos(i / 12 * TAU) * r, y = p.y + Math.sin(i / 12 * TAU) * r; if (free(x, y)) return Object.assign({}, p, { x, y }); } return p; }

  // ---------------------------------------------------------------- step helpers
  const spawnCar = (type, p, o = {}) => { for (let i = cars.length - 1; i >= 0; i--) if (cars[i] !== car && !cars[i].keep && D(cars[i], p) < 6) cars.splice(i, 1); p = fits(type, p); const v = makeVehicle(type, p.x, p.y, p.a || 0, Object.assign({ keep: 1, mission: 1, lock: 0, z: p.z || 0 }, o)); cars.push(v); cur.ents.push(v); return v; };
  const item = (k, p, o = {}) => { p = reach(p); const it = GAME.drop(k, p.x, p.y, p.z || 0, Object.assign({ t: 1e9, still: 1, s: 1 }, o)); cur.items.push(it); return it; };
  const getIn = (v, text) => ({ text, target: () => v, done: () => car === v });
  const goTo = (p, text, o = {}) => ({ text, target: () => p, need: o.need, fast: o.fast, tick: o.tick, enter: o.enter, done: () => D(car, p) < (o.r || 5.5) && speed(car) < (o.fast ? 99 : 4.5) && (!o.need || car === o.need) && (!o.foot || car === player), after: o.after });
  const grab = (it, text, after) => ({ text, target: () => ({ x: it.x, y: it.y, z: it.bz, r: 1.4 }), it, hint: () => car !== player ? (speed(car) < STOP ? key("get out") : "") : D(player, it) < 40 ? "walk into the glow" : "", done: () => car === player && (it.got || D(player, it) < 1.6), after: () => { S.carry = it; SFX.pickup(); after && after(); } });
  const putIn = (v, text, after) => ({ text, target: () => v, hint: () => S.carry && car === player ? "walk back to " + (/pickup|lifted/.test(v.type) ? "the truck" : "your ride") : "", done: () => S.carry && car === player && D(player, v) < v.len / 2 + 1.3, after: () => { const it = S.carry; S.carry = null; it.on = v; if (it.k === "spool") it.s = 0.7; it.slot = (v.load = (v.load || 0) + 1) - 1; SFX.thud(v.x, v.y); after && after(); } });
  // seconds from one place to another along the streets, at mps meters a second
  const drivetime = (a, b, mps) => { const l = HUD.findRoute(a.x, a.y, b.x, b.y); let L = 0; if (l) for (let i = 1; i < l.length; i++) L += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return (L || D(a, b) * 1.4) / mps; };
  // a step that's a checkpoint. blow it after this and "pick it back up" starts here, in the car, with whatever you'd loaded. fix(m) can go easy on the numbers
  // say is for the "try again" button: [what you're doing over, what you've already got]
  const save = (step, fix, say) => Object.assign(step, { save: fix || (() => {}), say });
  const key = s => (touch.on && !pad.on ? "" : pad.on ? "y  " : "e  ") + s;
  // a job's clock. it holds still while a train's got you stopped, and only then, so it never adds any time
  const tock = (m, dt, v) => { const held = TRAINS.stuck(v, HUD.route); if (!held) m.t -= dt; HUD.timer(m.t, !!held); return held; };
  const lose = text => ({ text, target: () => null, done: () => !S.stars });

  // ---------------------------------------------------------------- the missions
  const DEFS = [
    { id: "gator", letter: "g", name: "porch gator", call: "animal control: there's a gator on somebody's porch and we're short a driver.", ride: 1, story: "june 2024. a young gator showed up on a doormat near the port.", pay: 500,
      at: () => road({ x: 511, y: 1032 }),      // one right turn from the porch. it used to be twice as far, and nobody new got to the gator
      run(m) {
        const vet = road({ x: 333, y: 298 }), h = house(700, 980), porch = h ? yard(h, 0.8) : { x: 700, y: 980 }, bayou = road({ x: 560, y: -95 }), spot = curbSpot(m.at, 7, road(porch)), truck = spawnCar("pickup", spot, { color: 0xe8e6e0 }), g = item("gator", porch, { col: 0x4a5c28, a: 2 }); m.mad = 15; m.t = 0;
        const angry = dt => { if (car === truck) { if (speed(truck) > 29) m.mad += 5 * dt; if (truck.hbT > 0 && speed(truck) > 8) m.mad += 9 * dt; } m.mad = Math.max(0, m.mad - 2.4 * dt); g.wig = Math.sin(performance.now() / (m.mad > 60 ? 40 : 200)) * (m.mad > 60 ? 0.22 : 0.1); HUD.meter("how mad the gator is", m.mad, true); if (m.mad >= 100) fail("the gator got up in the cab with you. it's animal control's truck now."); };
        m.crash = n => { if (g.on) m.mad += Math.min(26, n * 1.8); }; m.vital = truck;
        return [getIn(truck, "animal control is short a driver. take the truck."), goTo(road(porch), "someone's got a gator on their doormat near the port. go get it.", { r: 13 }), grab(g, "there it is. pick it up. gently."), putIn(truck, "put it in the bed before it thinks about it"),
          Object.assign(getIn(truck, "get back in"), { tick: angry }), save(goTo(vet, "it's got a fishing hook in its mouth. vet's downtown. drive nice, crashing and speeding make it mad.", { need: truck, enter: () => { m.t = drivetime(truck, vet, 13) + 25; }, tick: dt => { angry(dt); const c = tock(m, dt, truck); if (c && !m.told) { m.told = c; MONICA.say(LINES.TRAIN, true); } else if (m.told && !TRAINS.shut(m.told)) m.told = null; if (m.t <= 0) fail("too slow. the hook's fine, you're fired."); }, after: () => HUD.timer(null) }), m => { m.mad = Math.min(m.mad, 25); }, ["the vet run", "gator's already loaded"]),
          save(goTo(bayou, `hook's out. ${waterName("hillebrandt")}'s too far. turn it loose at the ${waterName("neches")}.`, { need: truck, tick: angry, r: 7, after: () => { m.bonus = Math.max(0, Math.round((60 - m.mad) * 10)); } }), m => { m.mad = Math.min(m.mad, 25); }, ["the river run", "gator's already loaded"])];
      }, end: "gator's home. it didn't say thanks.", bye: { say: "GATOR", next: "k9" } },

    { id: "k9", letter: "k", name: "good boy", call: "somebody left a cop car running. nobody's in it.", story: "2016. a guy stole a k9 unit during a traffic stop. the dog was still in the back.", pay: 1200,
      at: () => road(street(/^laurel/i, -600, 300)),
      run(m) {
        const q = curbSpot(m.at, 14), v = spawnCar("cop", q, { siren: 1 }), end = road(tail(/^(south )?dowlen/i) || { x: -2190, y: 1000 }); m.vital = v; v.armorK = 0.5; S.copK = 0; m.run = 0; S.cap = 2; S.slip = 2; S.lockSpray = "nobody's painting a cop car."; let bark = 0; m.dog = 100; m.crash = n => { if (car === v && n > 3) { m.dog -= Math.min(12, n * 0.5); SFX.shout(v); } };
        const dog = dt => { if ((m.run += dt) > 5) S.copK = 0.7; HUD.meter("dog", m.dog); m.dog = Math.min(100, m.dog + dt * 0.8); if ((bark -= dt) < 0) { bark = 2 + Math.random() * 4; if (car === v) SFX.thud(v.x, v.y); } if (m.dog <= 0) fail("you hurt the dog. come on, man."); };
        // shake them quick and it's two minutes of nothing, so somebody spots you again on the way
        let quiet = 0; const again = dt => { if (!m.lost) m.lost = m.run; dog(dt); if (car === v && !m.seen && m.lost < 75 && (quiet += dt) > 22 && D(v, end) > 450) { m.seen = 1; GAME.setStars(1); HUD.toast("somebody noticed there's no cop in the cop car"); } };
        return [getIn(v, "that cruiser's running and nobody's in it. perfect."), Object.assign(lose("there's a dog in the back. lose the cops. don't hurt the dog."), { enter: () => { GAME.setStars(2); HUD.toast("something in the back seat is breathing"); }, tick: dog }), save(goTo(end, "take him down to the south end of downleaux. somebody'll find him.", { need: v, tick: again, after: () => { m.bonus = Math.round(m.dog * 6); v.siren = 0; } }), m => { m.dog = Math.max(m.dog, 60); })];
      }, end: "he's fine. he's a good boy. you're not." },

    { id: "tv", letter: "t", name: "under the limit", call: "there's a 65 inch tv that needs a ride home.", story: "a guy ran from police with a stolen tv and never once broke the speed limit.", pay: 1500,
      at: () => { const w = MAP.pois.filter(p => /wal-?mart/i.test(p.n)).sort((a, b) => a.y - b.y)[0] || poi(/department_store|supermarket/); const b = buildingAt(w.x, w.y) || nearB(w.x, w.y, 120, () => true)[0]; return b ? yard(b, 5) : road(w); },
      run(m) {
        const v = spawnCar("sedan", Object.assign({}, m.at, { x: m.at.x + 7, y: m.at.y + 4, a: 0 }), { color: 0x6d7278 }), tv = item("tv", { x: m.at.x - 5, y: m.at.y + 1 }, { a: 0.3 }), apt = flats(-1940, 0) || house(-1940, 0), door = reach(yard(apt, 1.2)), stop = road(door); m.sus = 0; m.vital = v; if (backwards(v, stop)) v.a += Math.PI; const LIM = [65, 55, 45, 40, 35, 40, 30, 20]; m.crash = n => { if (car === v && tv.on) m.sus += n * 1.6; };
        const watch = dt => { if (car === v) { const r = v.road, l = r && LIM[r.c] || 20, mph = speed(v) * MPS2MPH; if (mph > l + 4) m.sus += dt * (6 + (mph - l) * 0.7); else m.sus -= dt * 2.5; HUD.objective(`take the tv home. speed limit: ${l}`); } m.sus = Math.max(0, m.sus); HUD.meter("suspicion", m.sus, true); if (m.sus >= 100) { m.sus = 55; GAME.setStars(Math.min(4, S.stars + 2)); HUD.toast("you broke the limit. now it's a chase."); } };
        return [grab(tv, "65 inches, wide open doors, nobody looking. grab it."), putIn(v, "it goes in the car. it doesn't fit. it goes in the car."), getIn(v, "drive it home. do not speed."), save(goTo(stop, "take the tv home. do not break the speed limit.", { need: v, tick: watch, r: 8, after: () => { HUD.meter("", null); GAME.setStars(2); } })), save({ text: "they found you anyway. get out and take the tv.", target: () => v, done: () => car === player && D(player, v) < 5, after: () => { tv.on = null; S.carry = tv; } }), goTo(Object.assign(door, { r: 1.6 }), "run it to the apartment", { foot: 1, r: 2.2, fast: 1, after: () => { S.carry = null; tv.x = door.x; tv.y = door.y; GAME.setStars(0); } })];
      }, end: "picture's great. there's a crack in it now." },

    { id: "copper", letter: "c", name: "copper season", call: "some apartments have more copper than they need.", story: "oct 2024. three people cut the copper out of an apartment complex.", pay: 1800,
      at: () => road({ x: -2340, y: 280 }),
      run(m) {
        const bs = nearB(m.at.x, m.at.y, 330, b => b.t === 5 || b.t === 1 || b.t === 0).sort((a, b) => (b.t === 5) - (a.t === 5)).slice(0, 40), picks = []; for (const b of bs) { const y = yard(b, 1); if (picks.length < 3 && picks.every(p => D(p, y) > 26) && D(y, m.at) > 16) picks.push(y); } const ind = MAP.areas.filter(a => a.k === "ind").map(a => ({ x: (a.bb[0] + a.bb[2]) / 2, y: (a.bb[1] + a.bb[3]) / 2 })).filter(p => D(p, m.at) > 1800).sort((a, b) => D(a, m.at) - D(b, m.at))[0] || { x: 1200, y: 1800 }, yardP = road(ind), v = spawnCar("pickup", curbSpot(m.at, 8, yardP), { color: 0xb3261e }); m.vital = v;
        v.armorK = 0.28; S.copK = 0.6; S.cap = 2; S.slip = 2; const sp = picks.map(p => item("spool", p, { col: 0xffffff })), steps = []; sp.forEach((s, i) => { steps.push(grab(s, ["three spools of copper around this complex. go get the first one.", "two more", "last one"][i], () => { if (i === 2) { GAME.setStars(1); HUD.toast("somebody called it in"); } }), putIn(v, "load it in the red truck")); });
        steps.push(save(getIn(v, "that's all of it. go.")), goTo(yardP, "scrap yard. they're all looking for a red pickup. outrun them, or get it painted at a green s on the map. $100.", { need: v, r: 7, enter: () => { GAME.setStars(2); S.copK = 0.9; S.lockHeat = 1; env.trafficMul = 0.6; m.spray = () => { S.lockHeat = 0; HUD.toast("what red truck"); }; } })); return steps;
      }, end: "$4 a pound. crime pays, barely." },

    { id: "wheel", letter: "p", name: "pop the wheel", call: "there's a car with the column already popped.", story: "a 30 minute low speed chase in a stolen car, with the county helicopter overhead the whole way.", pay: 2000,
      at: () => road(street(/^jimmy simmons/i, -330, 1700)),
      run(m) {
        const v = spawnCar("compact", curbSpot(m.at, 9), { color: 0x9a9fa3, spec: { ...VEH.compact, top: 28 } }); let end = road(street(/martin luther king|mlk/i, 300, 1750)); m.vital = v; v.armorK = 0.4; S.copK = 0; S.cap = 2; S.slip = 2; m.t = 100; let cough = 4;
        const air = dt => { if ((cough -= dt) < 0) { cough = 3 + Math.random() * 6; if (car === v) { v.vx *= 0.75; v.vy *= 0.75; const [x, y] = [v.x - Math.sin(v.a) * 2, v.y + Math.cos(v.a) * 2]; for (let i = 0; i < 6; i++) GAME.smoke(x, y, 0.4, 0.6, 0.12, 0.4); SFX.shot("pistol", x, y); } } };
        // the chase can end anywhere, so the drop is wherever's about 750 m of driving from there. a set spot was 40 seconds away or four minutes
        function drop() {
          let best = 1e9;
          for (let i = 0; i < 24 && best > (i < 12 ? 150 : 700); i++) {      // on one way roads everything close can be a long way around, so then look farther out
            const a = v.a + i * TAU / 12, R = i < 12 ? 550 : 1300, q = snapToRoad(v.x + Math.sin(a) * R, v.y - Math.cos(a) * R, 250, 6); if (!q.r || q.r.c < 3 || q.r.n === undefined || q.z > 0.5 || D(q, v) < 350) continue;
            const w = HUD.findRoute(v.x, v.y, q.x, q.y); if (!w) continue; let l = 0; for (let k = 1; k < w.length; k++) l += Math.hypot(w[k][0] - w[k - 1][0], w[k][1] - w[k - 1][1]); if (Math.abs(l - 750) < best) { best = Math.abs(l - 750); end = q; }
          }
          if (end.r) this.text = `it's leaving. dump the car on ${streetName(MAP.names[end.r.n])}.`;
        }
        return [getIn(v, "the column's already popped. usb cable's on the floor."), { text: "the helicopter's got you and this car won't do 65. outlast it.", target: () => null, enter: () => { GAME.setStars(1); S.lockHeat = 1; S.forceHeli = 1; S.lockSpray = "that car isn't worth paint."; }, tick: dt => { air(dt); HUD.timer(m.t -= dt); if (!m.hot && m.t < 80) { m.hot = 1; S.copK = 0.5; env.trafficMul = 0.6; GAME.setStars(2); } }, done: () => m.t <= 0, after: () => { HUD.timer(null); HUD.toast("helicopter's low on fuel"); S.forceHeli = 0; S.lockHeat = 0; GAME.setStars(1); } }, save({ text: "it's leaving. dump the car on south mlk.", need: v, target: () => end, enter: drop, tick: air, done: () => D(v, end) < 7 && speed(v) < 4.5 && car === v, after: () => GAME.setStars(0) })];
      }, end: "you parked it better than you stole it." },

    { id: "harvey", letter: "h", name: "dry town", call: "the whole town's thirsty and you know how to drive.", story: "august 2017. harvey flooded the pump station. 120,000 people, no running water.", pay: 2500,
      at: () => road(street(/^pine/i, 330, 0)),
      // people stuck on top of their cars, all the way around old town. you're the water truck. throw it to them on the way by and don't slow down
      run(m) {
        const N = 9, civic = road(poi(/civic center/i) || { x: 300, y: 500 }), far = road({ x: -330, y: 190 }), v = spawnCar("lifted", curbSpot(m.at, 8, far), { color: 0x1f4a36 }), way = [...HUD.findRoute(m.at.x, m.at.y, far.x, far.y), ...HUD.findRoute(far.x, far.y, civic.x, civic.y)], len = way.reduce((t, p, i) => i ? t + Math.hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1]) : 0, 0);
        const along = d => { for (let i = 1; i < way.length; i++) { const l = Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]); if (d <= l && l > 0) return { x: lerp(way[i - 1][0], way[i][0], d / l), y: lerp(way[i - 1][1], way[i][1], d / l) }; d -= l; } return civic; };
        const folks = Array.from({ length: N }, (_, i) => { const q = curbSpot(along(110 + (len - 200) * i / (N - 1)), 0), c = spawnCar(["sedan", "compact", "suv"][i % 3], q), p = makePerson(c.x, c.y, { z: c.spec.ht, a: c.a, who: ["tee", "shorts", "overall", "jeans"][i % 4] }); people.push(p); cur.folks.push(p); return { c, p }; });      // a guy, a girl, and so on, so they match who's yelling (spoken.js)
        const leg = (a, b) => drivetime(a, b, 13), SAY = ["god bless you", "it's cold! it's cold water!", "tell my mama i'm on the roof of my car", "you got any chips?", "i love you, truck man", "it's wet. everything's wet. thank you", "that's my good side, throw it again", "y'all got a boat in there?", "you're the best thing i've seen since tuesday"];
        m.vital = v; m.cases = N + 3; m.t = 24 + leg(v, folks[0].c); m.hit = 0; for (let i = 0; i < m.cases; i++) { const it = item("crate", v, {}); it.on = v; it.slot = i; it.s = 0.62; } v.load = m.cases;
        env.forced = "storm"; env.floodTo = 0.34; env.flood = Math.max(env.flood || 0, 0.2); env.rain = Math.max(env.rain || 0, 0.7); env.hour = 14; env.trafficMul = 0.12; HUD.fade();
        // the last one in the truck goes flying: to somebody, or in the drink
        const toss = (x, y, z) => { const it = m.items.filter(o => o.on).pop(); if (!it) return; it.on = null; it.fly = { t: 0, x: it.x, y: it.y, z: it.z, tx: x, ty: y, tz: z }; m.cases--; };
        const wet = dt => {
          HUD.timer(m.t -= dt); HUD.meter(`water  ${m.cases}`, m.cases / (N + 3) * 100); m.hit -= dt; folks.forEach((o, i) => { if (o.p.down) return; const c = o.c; if (i < m.i - 1) o.got = 1; Object.assign(o.p, { x: c.x, y: c.y, z: c.z + c.spec.ht, vx: 0, vy: 0, amp: 0 }); o.p.a = Math.atan2(v.x - c.x, c.y - v.y); o.p.pose = 2; });
          if (m.t <= 0) fail("too slow. they swam for it."); else if (m.cases < Math.max(0, N + 1 - m.i)) fail("most of it's floating down the street");
        };
        m.crash = n => { if (car === v && n > 7 && m.hit <= 0 && m.i > 0) { m.hit = 1.5; const a = Math.random() * TAU; toss(v.x + Math.cos(a) * 5, v.y + Math.sin(a) * 5, 0); const extra = m.cases - Math.max(0, N + 1 - m.i); if (extra >= 0) HUD.toast(extra ? `lost a case overboard. ${extra} extra left` : "lost a case. that was the last extra", 2.6); } };
        const steps = [getIn(v, "town's under water and everybody's thirsty. take the big truck.")];
        folks.forEach((o, i) => { const st = goTo(o.c, i ? `${N - i} to go` : "folks are stuck on their cars. drive by close and throw them water. don't stop, don't crash.", { need: v, r: 11, fast: 1, tick: wet, after: () => { o.got = 1; toss(o.c.x, o.c.y, o.c.z + o.c.spec.ht + 1); m.t += i + 1 < N ? leg(o.c, folks[i + 1].c) + 5 : leg(o.c, civic) + 8; SFX.pickup(); HUD.toast(SAY[i], 2.2); } }); steps.push(i === 3 || i === 6 ? save(st, m => { m.t = Math.max(m.t, 18 + leg(v, o.c)); m.cases = Math.max(m.cases, N - i + 2); }) : st); });
        steps.push(save(goTo(civic, "last of it goes to the civic center. slide it in.", { need: v, r: 9, fast: 1, tick: wet, after: () => { m.bonus = Math.max(0, m.cases) * 100 + Math.round(Math.max(0, m.t) * 10); } }), m => { m.t = Math.max(m.t, 18 + leg(v, civic)); })); return steps;
      }, end: "you did a nice thing. don't make it weird." },

    { id: "drums", letter: "b", name: "not my barrels", call: "the boss needs some barrels moved. don't ask.", story: "2017. a local company dumped its waste under its own storage sheds so it wouldn't have to pay to get rid of it. the fine was $22,312.", pay: 2200,
      at: () => road({ x: 717, y: 1659 }),
      // the boss buried some barrels in the 80s and the state's on the way. drive by close and they hop in the truck. it runs better on every one, which is the problem
      run(m) {
        const v = spawnCar("pickup", curbSpot(m.at, 9, { x: 745, y: 1290 }), { color: 0x2f5d50 }), q0 = snapToRoad(-323, 2421, 60, 7), hole = { x: q0.x, y: q0.y, z: q0.z }, eye = { x: -323, y: 2405, z: 8.5 };
        // half buried, just off the edge of the street
        const bury = (x, y) => { const q = snapToRoad(x, y, 300, 6), w = (q.r ? q.r.w / 2 : 4) + 2.2, it = item("drum", { x: q.x + Math.cos(q.a) * w, y: q.y + Math.sin(q.a) * w, z: q.z }, { col: 0xe0a80e }); it.z -= 0.4; it.px = 0.22; return { x: q.x, y: q.y, z: q.z, it }; };
        const dig = [bury(745, 1290), bury(790, 790), bury(20, 1080), bury(-354, 1640)], N = dig.length, old = makePerson(m.at.x, m.at.y, { shirt: 0x2c2f33, pants: 0x2c2f33, hair: 0xd9d9d6, tall: 0.95, wide: 0.95 }); { const c = Math.cos(v.a), n = Math.sin(v.a); Object.assign(old, reach({ x: v.x + c * 3.4, y: v.y + n * 3.4 })); } old.home = { x: old.x, y: old.y }; people.push(old); m.folks.push(old);
        const leg = (a, b, k = 16.5) => drivetime(a, b, k), have = () => m.items.filter(i => i.on || i.fly && i.fly.into).length;
        const TALK = [[5.2, "boss: i put some barrels in the ground around town. for safekeeping."], [9.5, "you: what's in them?"], [11.7, "boss: the label said don't open it. i respected that."], [15.7, "boss: the state calls it dumping. i call it planting."], [19.7, "you: what'd you think was gonna grow?"], [22.1, "boss: so far, lawyers."]];
        const FOUND = ["one. it's warm. that's probably fine.", "two. right by the sheriff's office. nobody looks there.", "three. the radio's picking up a ball game from 1974.", "that's all four. you can see your bones. they look good."];
        m.vital = v; m.leak = m.hit = m.c = m.drip = m.up = 0; m.t = 45 + leg(v, dig[0]); env.hour = 21.4; S.cap = S.slip = 2; HUD.fade();
        const hum = dt => {
          const was = m.c; m.c += dt; for (const [t, s] of TALK) if (was < t && m.c >= t) HUD.toast(s, 3.3);
          if (!old.down) { Object.assign(old, { x: old.home.x, y: old.home.y, vx: 0, vy: 0, amp: 0 }); old.a = Math.atan2(car.x - old.x, old.y - car.y); }
        };
        const haul = dt => {
          hum(dt); m.hit -= dt; const n = have(); v.boost = 1 + n * 0.09; m.leak = Math.max(0, m.leak - dt * 1.5); HUD.meter("leak", m.leak, true); HUD.timer(m.t -= dt);
          if (m.leak > 20 && speed(v) > 2 && (m.drip -= dt) < 0) { m.drip = 0.22; R3.splat(v.x - Math.sin(v.a) * 2.6, v.y + Math.cos(v.a) * 2.6, 0.35 + m.leak * 0.006, v.z, 0.09, 0.42, 0.05, 0.8); }
          if (m.leak >= 100) fail("it's all over the road. the road's glowing. that's evidence."); else if (m.t <= 0) fail("the state got there first. they brought clipboards.");
        };
        m.crash = n => { const k = have(); if (car === v && n > 3 && k && m.hit <= 0) { m.hit = 0.8; m.leak += Math.min(8 + k * 4, n * 1.4); SFX.hiss(v.x, v.y); } };
        // whatever it is, it's been out here since the gusher. same saucer as everybody else gets
        m.draw = night => {
          const k = 0.35 + night * 0.65, t = performance.now() / 1000, n = have(), mid = 2; if (n) R3.light(v.x - Math.sin(v.a) * mid, v.y + Math.cos(v.a) * mid, 5 + n * 0.8, 0.04 * n * k, 0.17 * n * k, 0.05 * n * k);
          for (const d of dig) if (!d.it.on && !d.it.fly && !d.it.hide && D(d, car) < 150) R3.light(d.it.x, d.it.y, 6, 0.15 * k, 0.8 * k, 0.2 * k);
          if (m.i < N + 1 || D(eye, car) > 700) return;      // it hangs back over the gusher till you've parked, then slides over the truck. the saucer itself is in aliens.js
          const q = clamp(m.up / 1.2, 0, 1), e = q * q * (3 - 2 * q); ALIENS.draw({ x: lerp(eye.x, v.x, e), y: lerp(eye.y, v.y, e), z: eye.z + 3 + Math.sin(t * 0.9) * 0.5, gz: v.z || 0, spin: t * 0.5, tilt: Math.sin(t * 1.1) * 0.03, roll: Math.cos(t * 1.3) * 0.03, beam: q });
        };
        const easy = p => m => { m.t = Math.max(m.t, 20 + leg(v, p, 13)); m.leak = Math.min(m.leak, 40); };
        const steps = [Object.assign(getIn(v, "take the truck. the boss needs a few things moved."), { tick: hum })];
        dig.forEach((d, i) => { const st = goTo(d, i ? `${N - i} to go` : "drive by the barrels close, they'll hop in. don't stop. don't crash.", { need: v, r: 9, fast: 1, tick: haul, after: () => { const it = d.it; it.slot = v.load = (v.load || 0) + 1; it.slot--; it.px = 0; it.fly = { t: 0, x: it.x, y: it.y, z: it.z, into: v }; for (let k = 0; k < 7; k++) GAME.smoke(it.x, it.y, 0.3, 0.5, 0.2, 0.5); m.t += leg(d, dig[i + 1] || hole) + (i + 1 < N ? 6 : 8); SFX.pickup(); HUD.toast(FOUND[i], 3.2); } }); steps.push(i ? save(st, easy(d)) : st); });
        steps.push(save(goTo(hole, "take them out to the old gusher. leave them for the light.", { need: v, r: 8, tick: haul, after: () => { m.bonus = Math.round(Math.max(0, m.t) * 5 + (100 - m.leak) * 4); HUD.timer(null); HUD.meter("", null); } }), easy(hole)),
          { text: "don't touch anything.", target: () => null, tick: dt => { const n = Math.floor(m.up / 0.6); m.up += dt; v.vx = v.vy = 0; if (Math.floor(m.up / 0.6) > n) { const it = m.items.filter(i => i.on).pop(); if (it) { it.on = null; it.fly = { t: 0, x: it.x, y: it.y, z: it.z, tx: v.x, ty: v.y, tz: eye.z + 1.6, gone: 1 }; v.load--; v.squash = 0.06; } else if (!m.said) { m.said = 1; HUD.toast("it says thank you. you didn't hear it. you just know.", 3.2); } } }, done: () => m.up > 0.6 * N + 3.4 });
        return steps;
      }, end: "that's $22,312 the boss didn't have to pay. you got some of it." },

    { id: "booth", letter: "a", name: "action shots", call: "the photo booth wants you to do something stupid.", tale: "the photo booth's sick of birthday parties. it wants you to do something stupid.", pay: 1800,
      at: () => road({ x: -1478, y: 374 }),
      // three pictures nobody should be able to take, then one on the platform. somebody loaded the money gun out of the wrong bag
      run(m) {
        // parked across the street, so it's already pointed at the interstate
        const q = curbSpot(m.at, 9), w = (q.r ? q.r.w : 6) - 1.8, v = spawnCar("muscle", { x: q.x - Math.cos(q.a) * w, y: q.y - Math.sin(q.a) * w, a: q.a + Math.PI, z: q.z }, { color: 0xff3f8e }), B = Object.assign({ z: 0 }, BOOTH.AT), hop = { x: -1366, y: 369, z: 0, r: 6 }; m.vital = v; m.snap = m.side = m.law = m.t = 0; S.cap = 1; S.slip = 2;
        // a picture. it's waiting on when(), then the camera does its lap and you're on to the next one
        const picture = (text, said, when, o = {}) => ({ text, need: v, target: () => m.snap ? null : o.target || null, enter: () => { m.snap = 0; if (o.enter) o.enter(); }, tick: dt => { if (!m.snap && car === v && when(dt)) { m.snap = 1; HUD.meter("", null); if (!BOOTH.shoot({ ...o.cam, done: () => { m.snap = 2; HUD.toast(said, 3); } })) m.snap = 0; } }, done: () => m.snap === 2, after: () => { m.snap = 0; if (o.after) o.after(); } });
        // sideways is the car pointed one way and going another
        const slid = () => { const s = speed(v); return s > 7 && v.drift > 0.3 ? Math.abs(angDiff(Math.atan2(v.vx, -v.vy), v.a)) : 0; };
        const cop = () => cars.find(c => c.cop && c.mode === "cop" && !c.dead && !c.sinking && D(c, v) < 15);
        return [getIn(v, "the booth wants action shots. take the pink one."),
          picture("first one's in the air. end of the street, jump the interstate. 60 or better.", "got it. your mouth was open.", () => v.air > 0.2 && speed(v) > 12, { target: hop, enter: () => { env.trafficMul = 0.5; }, after: () => { env.trafficMul = 1; }, cam: { secs: 3, slow: 0.1, r: 8.4, up: 1.2 } }),
          save(picture("now one sideways. tap slide in a turn and stay on the gas.", "that one's going over the fireplace.", dt => { m.side = clamp(m.side + (slid() > 0.3 ? dt / 0.8 : -dt * 0.25), 0, 1); HUD.meter("sideways", m.side * 100); return m.side >= 1; }, { cam: { secs: 2.8, slow: 0.12 } }), m => { m.side = 0; }),
          save(picture("last one needs a cop in it. let one get close.", "the officer wants a copy. you're free to go.", () => { if (!S.stars) GAME.setStars(1); const c = cop(); return !!c; }, { enter: () => { S.lockHeat = 1; GAME.setStars(1); HUD.toast("somebody told them you'd be flattered", 3); }, cam: { secs: 3, slow: 0.1, r: 9, up: 3.1 }, after: () => { S.lockHeat = 0; GAME.setStars(0); } })),
          save(goTo(B, "back to the booth. park on the platform for the big one.", { need: v, r: 4.8, enter: () => { m.t = drivetime(v, B, 12) + 25; }, tick: dt => { tock(m, dt, v); if (m.t <= 0) fail("the booth got rented out. it's a baby shower now."); }, after: () => HUD.timer(null) }), m => { m.t = 0; }),
          { text: "hold still. don't blink.", target: () => null, tick: () => { v.vx = v.vy = v.av = 0; if (!m.snap) { m.snap = 1; if (!BOOTH.pose(1, () => { m.snap = 2; })) m.snap = 0; } }, done: () => m.snap === 2, after: () => { m.t = 16; SFX.cash(); HUD.toast("that wasn't the fake money", 3); } },
          { text: "that's the rent money. grab all you can before somebody notices.", target: () => null, tick: dt => { HUD.timer(m.t -= dt); HUD.meter(`$${BOOTH.kept * 10}`, BOOTH.kept / 1.3); }, done: () => m.t <= 0 || m.t < 14 && !BOOTH.loose, after: () => { m.bonus = BOOTH.kept * 10; HUD.timer(null); HUD.meter("", null); } }];
      }, end: "every one of them came out blurry. they love it." },

    { id: "clean", letter: "d", name: "clean getaway", call: "the boss needs something picked up. he won't say what.", tale: "the boss needs something picked up. he won't say what it is, and he won't look at you when he says it.", pay: 2000,
      at: () => { const q = snapToRoad(COLON.SEAT.x, COLON.SEAT.y, 60, 6); return { x: q.x, y: q.y, z: q.z, a: q.a }; },
      // meet the boss, find the right guy at the strip mall, drive it back. one of the wrong guys was a cop. the stuff works fast, so let a cop get close behind you and a jug rolls out
      run(m) {
        const C = COLON, HAVE = 8, KEEP = 3, home = m.at, there = snapToRoad(-2101, 286.4, 60, 3), v = spawnCar("sedan", { x: there.x, y: there.y, z: there.z, a: there.a }, { color: 0x2a0f1c }), wall = Math.atan2(C.N[0], -C.N[1]);
        const stand = (p, a, who, o = {}) => { const q = makePerson(p.x, p.y, { a, who, tall: 1, wide: 1, ...o }); q.home = { x: p.x, y: p.y, a }; people.push(q); m.folks.push(q); return q; };
        const boss = stand(C.BOSS, wall, "boss", { tall: 1.03 }), guys = C.GUYS.map((g, i) => stand(g, Math.PI / 2, ["dad", "polo", "track"][i])), box = item("crate", { x: C.GUYS[2].x + 1, y: C.GUYS[2].y - 1.3 }, { a: 0.2 }), jugs = Array.from({ length: HAVE }, () => item("jug", box, { hide: 1, col: 0xf2f4ec }));
        m.vital = v; m.t = m.c = m.got = m.cool = 0; S.cap = S.slip = 2; v.armorK = 0.35; const left = () => jugs.filter(j => j.on), sick = [];
        // nobody wanders off in the middle of a sentence. whoever's talking looks at you
        const hold = (dt, talking) => { for (const p of m.folks) { if (p.down || p.off) continue; Object.assign(p, { x: p.home.x, y: p.home.y, vx: 0, vy: 0, amp: 0, chat: p === talking ? 1 : 0 }); p.a = p === talking || D(p, car) < 6 ? Math.atan2(car.x - p.x, p.y - car.y) : p.home.a; } if (boss.down) fail("you killed the boss. there's no version of this where you get paid."); };
        const lines = (dt, l) => { const was = m.c; m.c += dt; for (const [t, s, d = 3] of l) if (was < t && m.c >= t) HUD.toast(s, d); };
        // the two of you at the table. the camera's across the sidewalk
        const scene = (l, end, more) => ({ text: "", target: () => null, enter: () => { m.c = 0; if (car !== player) GAME.leave(true); }, done: () => m.c >= end, tick: dt => {
          hold(dt, boss); Object.assign(player, { x: C.SEAT.x, y: C.SEAT.y, a: Math.atan2(boss.x - C.SEAT.x, C.SEAT.y - boss.y), vx: 0, vy: 0, amp: 0 }); const k = m.c / end, u = lerp(-6.6, -5.9, k), n = lerp(5.6, 5.1, k), p = C.out(u, n), at = C.out(-3.1, 2.6); env.cine = { pos: [p.x, 1.75, p.y], look: [at.x, 1.25, at.y], fov: 50 }; lines(dt, l);
        }, after: () => { env.cine = null; GLIDE.go(); if (more) more(); } });
        const ask = (i, text, said) => ({ text, target: () => ({ ...C.GUYS[i], x: C.GUYS[i].x + 1.5, r: 1.3 }), done: () => car === player && D(player, guys[i]) < 2.3 && !window.SPOKEN?.on, tick: dt => hold(dt, null), after: () => { guys[i].chat = 1; HUD.toast(said, 4.2); SFX.pickup(); } });
        // one roll, one jug, one cop who has somewhere to be
        const roll = c => { const j = left().pop(); if (!j) return; j.on = null; j.fly = { t: 0, x: j.x, y: j.y, z: j.z, tx: c.x + c.vx * 0.6, ty: c.y + c.vy * 0.6, tz: 0.4 }; sick.push({ c, t: 0 }); m.cool = 2.2; };
        const SAID = ["he got some in his mouth. he's pulling over.", "that one's not gonna make it to the gas station", "10-4. 10-2. he needs a number.", "he just left the car running", "that's the whole night shift. they all had to go."], N = HAVE - KEEP;
        const run = o => {      // out of the car and gone, holding on
          const c = o.c; if (c.dead || c === car || !cars.includes(c)) return; const a = c.a + (Math.random() < 0.5 ? 1 : -1) * 1.5, x = c.x + Math.sin(a) * 1.8, y = c.y - Math.cos(a) * 1.8; c.driver = c.crew = 0; if (buildingAt(x, y)) return; const p = GAME.makeCop(makePerson(x, y, { z: c.z, a }), 0); Object.assign(p, { cop: 0, gun: 0, who: "cop" }); NPC.joinWalk(p); Object.assign(p, { flee: 14, fx: Math.sin(a), fy: -Math.cos(a) }); people.push(p); SFX.door(x, y); SFX.scream(p);
        };
        const heat = () => { if (m.got >= N) return; S.lockHeat = 1; S.copK = 0.8; GAME.setStars(2); };      // they wait on the street. boxed in at a strip mall isn't a chase
        const chase = dt => {
          HUD.timer(m.t -= dt); HUD.meter(`jugs  ${left().length}`, left().length / HAVE * 100); m.cool -= dt; hold(dt, null);
          for (let i = sick.length - 1; i >= 0; i--) { const o = sick[i], c = o.c, was = o.t; o.t += dt;
            if (was < 0.65 && o.t >= 0.65) { R3.splat(c.x, c.y, 2, c.z || 0, 0.75, 0.7, 0.16, 0.7); SFX.splash(c.x, c.y); Object.assign(c, { cop: 0, mode: "free", nav: null }); HUD.toast(SAID[Math.min(m.got, SAID.length - 1)], 3); if (++m.got >= N) { S.lockHeat = 0; S.copK = 0; GAME.setStars(0); } }
            if (o.t > 0.65 && c !== car) { const k = Math.exp(-2.6 * dt); c.vx *= k; c.vy *= k; } if (o.t > 1.7) { sick.splice(i, 1); run(o); } }
          if (car === v && S.stars && m.cool <= 0 && m.got + sick.filter(o => o.t < 0.65).length < N && left().length > KEEP) { const f = [Math.sin(v.a), -Math.cos(v.a)], c = cars.find(c => c.cop && c.mode === "cop" && c.driver && !c.dead && !c.sinking && !sick.some(o => o.c === c) && D(c, v) < 17 && (c.x - v.x) * f[0] + (c.y - v.y) * f[1] < -1); if (c) roll(c); }
          if (m.t <= 0) fail("too late. he ate a sandwich. now he has to start over.");
        };
        return [{ text: "the boss is at the table out front. go see him.", target: () => ({ ...C.SEAT, r: 1.4 }), done: () => car === player && D(player, C.SEAT) < 2, tick: dt => hold(dt, null) },
          scene([[0.4, "boss: sit down. don't eat in front of me.", 2.7], [3.5, "boss: i need a pickup. out at the colonoscopy.", 2.8], [6.6, "you: is it the good stuff?", 2.1], [8.9, "boss: it'll clean a man out by morning.", 2.8], [11.9, "boss: i haven't eaten since yesterday. don't be late.", 3]], 15.7, () => { HUD.fade(); GAME.enterNow(v); MAIN.warp(there.x, there.y, 3); HUD.toast("ten minutes of felon later. nobody said a word.", 3.4); }),
          goTo({ ...C.LOT, z: 0 }, "it's the strip mall with the columns. park.", { need: v, r: 13, tick: dt => hold(dt, null) }),
          ask(0, "his guy's under the columns. ask around.", "guy: what stuff? i'm here for my taxes."), ask(1, "not him. try the next one.", "guy: i love crimes. say it again, but into my shirt."), ask(2, "definitely not him. one more.", "he snaps a glove. \"relax. it's in the box.\""),
          Object.assign(grab(box, "that's the guy. get the box."), { tick: dt => hold(dt, null) }), putIn(v, "put it in the trunk", () => { box.on = null; box.hide = 1; jugs.forEach((j, i) => { j.on = v; j.slot = i; j.hide = 0; }); v.load = HAVE; HUD.toast("it's jugs. they don't fit in the trunk.", 3); }),
          Object.assign(getIn(v, "get back in"), { tick: dt => hold(dt, null), after: () => { m.t = drivetime(v, home, 13.5) + 30; } }),
          save(Object.assign(goTo(home, "the shirt guy's a cop. drive it to the boss.", { need: v, r: 8, enter: () => { env.trafficMul = 0.6; jugs.forEach(j => { if (j.on) j.hide = 0; }); if (m.away) heat(); else HUD.toast("the lids are loose. if one gets close behind you, that's his problem.", 5); }, tick: chase, after: () => { m.bonus = Math.round(Math.max(0, m.t) * 8) + m.got * 100; S.lockHeat = 0; S.copK = 0; GAME.setStars(0); HUD.timer(null); HUD.meter("", null); HUD.fade(); } }), { target: () => { if (!m.away && D(v, C.LOT) > 80) { m.away = 1; heat(); } return m.away ? home : C.GATE; } }), m => { m.t = Math.max(m.t, 25 + drivetime(v, home, 12)); }),
          scene([[0.4, "you: it got all over the cops. what is this stuff?", 2.8], [4.4, "boss: it's for tomorrow. 8 am. i'm 45 now.", 3], [9.6, "you: the pickup at the colonoscopy was for a colonoscopy?", 3], [13.5, "boss: a gallon of it. tonight. pray for me.", 3]], 17.8)];
      }, end: "he's fine. if you're 45, go get yours. that part's not a joke." },
    { id: "dues", letter: "u", name: "past due", call: "the hoa took over the basketball court.", tale: "the hoa took over the court at raunchy park. nobody plays without a form.", pay: 1600,
      at: () => road({ x: -2526, y: -330 }),
      // three games, one for each officer (hoops.js), then they call a vote and you leave in the president's car
      run(m) {
        const c = Object.assign({ z: 0 }, HOOPS.C), out = road({ x: -2312, y: -830 }), ride = spawnCar("suv", curbSpot({ x: -2348, y: -304 }, 3, out), { color: 0x23262c }); m.res = 0; HOOPS.gather(); S.lockHeat = 1;
        const beat = (i, text) => save({ text, target: () => null, enter: () => { m.res = 0; HOOPS.start(i, r => { m.res = r; }); }, tick: () => { if (m.res < 0) fail(i ? "they won. you've been fined for loitering." : "you lost to the treasurer. it's $50 and a letter."); }, done: () => m.res === 1, after: () => { if (i < 2) HUD.big(HOOPS.CREW[i + 1].n, "#ffb03a", `that's ${i + 1} down`, 1.8); } });
        return [goTo(Object.assign(c, { r: 1.7 }), "the hoa's on the court. go tell them you've got next.", { foot: 1, r: 2 }), beat(0, `beat the treasurer. first to ${HOOPS.CREW[0].to}.`), beat(1, `beat the secretary. first to ${HOOPS.CREW[1].to}.`), beat(2, `beat the president. first to ${HOOPS.CREW[2].to}.`),
          save(Object.assign(getIn(ride, "they called a vote and you lost. take the president's car."), { foot: 1, enter: () => { m.vital = ride; HOOPS.angry(true); SFX.shout(player); HUD.toast("the president: all in favor of beating them up?", 3.5); } })),
          goTo(out, "go. up downleaux and out of the neighborhood.", { need: ride, fast: 1, r: 14, after: () => { HOOPS.angry(false); } })];
      }, end: "the court's yours. so's the car. the lien isn't." },
    { id: "lever", letter: "l", name: "leverage", call: "effoff put up a statue. somebody's got a crowbar.", story: "june 2025. no kings protests all over the country, and one of them was in a park right here.", pay: 1900,
      at: () => road(CROWBAR.at(-3, 15)),
      // round up the picket line, pry the crown off the statue, and get it to a pothole before the cops get it back. everything at the square is in crowbar.js
      run(m) {
        const B = CROWBAR, home = m.at, v = spawnCar("pickup", curbSpot(home, 16), { color: 0xa32218 }), hole = Object.assign({ z: 0 }, B.HOLE), STOPS = [[589, 586], [482.5, 763]].map(([x, y]) => curbSpot({ x, y }, 0)), WHO = ["overall", "shorts", "gym", "skirt", "stripes", "polo"];
        const crew = WHO.map((who, i) => { const q = STOPS[i / 3 | 0], s = (i % 3 - 1) * 1.3, w = 2.3, p = makePerson(q.x + Math.cos(q.a) * w + Math.sin(q.a) * s, q.y + Math.sin(q.a) * w - Math.cos(q.a) * s, { who, a: q.a - Math.PI / 2 }); people.push(p); m.folks.push(p); B.wait(p, i); return p; });
        m.vital = v; m.got = m.t = m.c = m.off = 0; m.say = 6; S.cap = S.slip = 2; v.armorK = 0.4; if (env.hour < 8 || env.hour > 14) { HUD.fade(); env.hour = 13; } B.mend();
        const load = () => { for (let i = 0; i < m.got * 3; i++) if (!crew[i].aboard || !crew[i].aboard.v) B.ride(crew[i], v, i); }, park = () => crew.forEach((p, i) => { const q = B.at(i * 1.1 - 3, 9); B.join(p, q.x, q.y); });
        const lines = (dt, l) => { const was = m.c; m.c += dt; for (const [t, s, d = 3] of l) if (was < t && m.c >= t) HUD.toast(s, d); };
        const SAID = ["the library let out early. they've been quiet for 40 years. not today.", "that's six. nobody's got a permit. go."], YELL = ["what do we want? roads!", "when do we want it? 2030 at the latest!", "no kings! no crowns! no tax breaks!", "hey hey! ho ho! slow down! ow! ho!"]; let y = 0;
        const clock = dt => { tock(m, dt, v); if (m.got && car === v && (m.say -= dt) < 0) { m.say = 10; HUD.toast(YELL[y++ % YELL.length], 2.6); SFX.cheer(v.x, v.y, 0.6); for (const p of crew) p.upT = 1.6; } if (m.t <= 0) fail("too late. the county voted him a second statue."); };
        const stop = (i, text) => save(goTo(Object.assign({ r: 6 }, STOPS[i]), text, { need: v, fast: 1, r: 9, tick: clock, after: () => { m.got = i + 1; load(); SFX.cheer(v.x, v.y, 0.8); HUD.toast(SAID[i], 3.4); m.say = 6; } }), m => { m.t = Math.max(m.t, 75 - i * 20); load(); });
        const you = B.at(-9, 5.7), a = Math.atan2(B.HOST.x - you.x, you.y - B.HOST.y);
        return [{ text: "somebody's waving you over to the red and white tent.", target: () => ({ ...B.HOST, r: 1.4 }), done: () => car === player && D(player, B.HOST) < 2.4 },
          { text: "", target: () => null, enter: () => { m.c = 0; B.talk(true); }, done: () => m.c >= 14.6, tick: dt => {
            Object.assign(player, { x: you.x, y: you.y, a, vx: 0, vy: 0, amp: 0 }); const k = m.c / 14.6, p = B.at(lerp(-14.6, -13.9, k), lerp(7.2, 6.7, k)), q = B.at(-7, 3.6); env.cine = { pos: [p.x, 1.9, p.y], look: [q.x, 1.6, q.y], fov: 52 };
            lines(dt, [[0.4, "volunteer: the county gave effoff another tax break.", 2.7], [3.6, "volunteer: so effoff gave the county a statue. of effoff's boss.", 3.2], [7.9, "you: who paid for that?", 1.7], [9.8, "volunteer: you did. do you have a truck?", 2.4], [12.4, "you: i have access to trucks.", 2.4]]);
          }, after: () => { B.talk(false); env.cine = null; GLIDE.go(); } },
          Object.assign(getIn(v, "take the club's truck. people need a ride to the protest."), { after: () => { m.t = [v, ...STOPS, home].reduce((t, p, i, l) => t + (i ? drivetime(l[i - 1], p, 12) : 0), 38); } }),
          stop(0, "three of them are waiting by the library. just roll by, they'll jump in."), stop(1, "three more over on college dropout"),
          save(goTo(home, "that's everybody. take them to the square.", { need: v, r: 8, tick: clock, after: () => { HUD.timer(null); m.t = 0; park(); B.loud(3); HUD.toast("volunteer: here's a loaner crowbar. go get our money back.", 4); } }), m => { m.t = Math.max(m.t, 45); load(); }),
          { text: "there's a scaffold behind the king. climb it.", target: () => ({ ...B.LADDER, r: 1.2 }), done: () => car === player && D(player, B.LADDER) < 1.5 },
          { text: "pry that crown off", target: () => null, enter: () => B.pull(() => { m.off = 1; HUD.meter("", null); B.loud(4); m.c = 0; B.toss(v, 1.5, 5, () => HUD.toast("it landed in the truck. nobody planned that.", 3)); }), done: () => m.off === 1 && m.c >= 2.5, tick: dt => {
            if (!m.off) return; m.c += dt; const o = B.at(0, 1), x = o.x - B.C.x, y = o.y - B.C.y, q = B.where(), k = Math.min(1, m.c / 1.5); env.cine = { pos: [v.x + x * 6 + y * 1.5, 3.7, v.y + y * 6 - x * 1.5], look: [q.x, lerp(q.z, 1, k * k), q.y], fov: 52 };      // from across the street, so it comes right at you
          }, after: () => { env.cine = null; GLIDE.go(); } },
          Object.assign(getIn(v, "somebody called it in. get in the truck."), { after: () => { S.copK = 0.8; GAME.setStars(2); } }),
          save(goTo(hole, "that crown's gotta be good for something. biggest pothole in town's on libre. go.", { need: v, fast: 1, r: 12, enter: () => { env.trafficMul = 0.7; } }), m => { park(); B.load(v); S.copK = 0.8; }),
          { text: "", target: () => null, enter: () => { m.c = 0; GAME.setStars(0); S.copK = 0; S.lockHeat = 1; B.toss(B.HOLE, 1.1, 3.4, () => HUD.toast("it fits. it fits perfect.", 3)); }, done: () => m.c >= 3.6, tick: dt => { m.c += dt; const f = Math.exp(-2.5 * dt); v.vx *= f; v.vy *= f; const k = m.c / 3.6, w = 0.6 + k * 0.5; env.cine = { pos: [hole.x + Math.cos(w) * lerp(8, 6, k), lerp(3.4, 2.6, k), hole.y + Math.sin(w) * lerp(8, 6, k)], look: [hole.x, 0.7, hole.y], fov: 50 }; }, after: () => { env.cine = null; GLIDE.go(); } }];
      }, end: "first road effoff ever paid for." },
    { id: "hair", letter: "z", name: "bad hair day", call: "animal control's got one they can't describe.", tale: "something big, green and fuzzy is loose on colder. it's got lips. it's got a comb.", pay: 1700,
      at: () => road({ x: -985, y: 549 }),
      // run down the green thing, comb whoever's in there out of it, and then it's yours, which is a problem. the costume's in suit.js
      run(m) {
        const here = curbSpot({ x: -900, y: 46 }, 0), v = spawnCar("pickup", curbSpot(m.at, 8, here), { color: 0xe8e6e0 }), end = curbSpot({ x: -330, y: 100 }, 0), way = HUD.findRoute(here.x, here.y, end.x, end.y) || [[here.x, here.y], [end.x, end.y]], L = way.map((p, i) => i ? Math.hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1]) : 0), all = L.reduce((a, b) => a + b);
        const q = makePerson(here.x, here.y, { z: here.z || 0, who: "polo", crew: 1, safe: 1, suit: 1, prop: "comb", bend: SUIT.comb, tall: 1.04, wide: 1, a: here.a + Math.PI / 2 }); people.push(q); m.folks.push(q); m.vital = v; m.far = m.gone = m.fast = m.side = m.c = m.hits = 0; m.cry = 4; S.cap = S.slip = 2; v.armorK = 0.4;
        // where it is after so many meters of running, a little right of the middle of the road, and which way that goes
        const at = d => { let i = 1; while (i < way.length - 1 && d > L[i]) d -= L[i++]; const [ax, ay] = way[i - 1], [bx, by] = way[i], l = L[i] || 1, t = clamp(d / l, 0, 1); return { x: lerp(ax, bx, t), y: lerp(ay, by, t), hx: (bx - ax) / l, hy: (by - ay) / l }; };
        const fluff = (n, z = 1.6) => { for (let i = 0; i < n; i++) { const g = i % 4 === 0; R3.puff({ x: q.x + rand(-0.3, 0.3), y: q.y + rand(-0.3, 0.3), z: (q.z || 0) + z + rand(-0.3, 0.3), vx: rand(-2, 2), vy: rand(-2, 2), vz: rand(0.6, 2.8), life: rand(0.5, 1), size: rand(0.02, 0.045), grow: 0, r: g ? 0.3 : 0.1, g: g ? 0.36 : 0.05, b: g ? 0.17 : 0.025, a: 1, grav: 6, drag: 1.2 }); } };
        const YELL = ["thing: i have a meeting!", "thing: it's machine washable!", "thing: that's a school zone!", "thing: do you know what this does to my hair!", "thing: i pay taxes!"], BOING = ["it bounced. that's four inches of fleece.", "it bounced again. it said thank you.", "you can't hurt it. it's basically a couch."];
        const stay = () => Object.assign(q, { x: q.hx, y: q.hy, vx: 0, vy: 0, amp: 0, spook: 0, hop: 0 });
        const chase = dt => {
          // it waits up a little if you're way back and digs in when you're on top of it, so you've always got something to look at
          const gap = D(q, v), was = { x: q.x, y: q.y }; m.fast = Math.max(0, m.fast - dt); if (q.spook > 4 && m.fast <= 0) { m.fast = 0.7; SFX.thud(q.x, q.y); fluff(26); HUD.toast(BOING[Math.min(m.hits++, 2)], 3); } q.spook = 0;
          const sp = (m.far < 25 ? 6 + m.far * 0.2 : gap > 70 ? 1.5 : gap > 50 ? 6 : gap > 28 ? 10.5 : 13) + (m.fast > 0 ? Math.max(0, speed(v)) * 0.8 + 6 : 0); m.far = Math.min(all, m.far + sp * dt);
          const p = at(m.far), w = 2.2, clear = k => !cars.some(c => c !== v && Math.abs(c.z - (q.z || 0)) < 2 && Math.hypot(c.x - p.x - p.hx * 3 + p.hy * k, c.y - p.y - p.hy * 3 - p.hx * k) < 3) && free(p.x + p.hx * 2 - p.hy * k, p.y + p.hy * 2 + p.hx * k), want = all - m.far < 25 ? 0 : [w, 0, -w, w * 2, -w * 2].find(clear) ?? m.side; m.side += clamp(want - m.side, -7 * dt, 7 * dt);
          q.x += (p.x - p.hy * m.side - q.x) * Math.min(1, dt * 12); q.y += (p.y + p.hx * m.side - q.y) * Math.min(1, dt * 12); q.z = groundAt(q.x, q.y, q.z || 0).z; const mx = q.x - was.x, my = q.y - was.y, l = Math.hypot(mx, my); if (l > 0.01) q.a += angDiff(Math.atan2(mx, -my), q.a) * Math.min(1, dt * 10); q.phase += l * 2.6; q.amp = 1; q.hop = m.fast > 0 ? Math.sin(m.fast / 0.7 * Math.PI) * 1.9 : 0; q.hx = q.x; q.hy = q.y;
          m.gone = Math.max(0, m.gone + (gap > 85 ? dt : -dt * 2)); HUD.meter("getting away", m.gone / 14 * 100, true); if ((m.cry -= dt) < 0) { m.cry = 7; m.say = (m.say || 0) + 1; if (gap < 45) { HUD.toast(YELL[(m.say - 1) % YELL.length], 2.6); SFX.scream(q); } } if (m.gone > 14) fail("you lost it. it's four hundred square feet of green fuzz and you lost it.");
        };
        // you and it, face to face. the camera's off to the side
        const put = () => { const f = [Math.sin(q.a), -Math.cos(q.a)]; Object.assign(player, { x: q.x + f[0] * 1.2, y: q.y + f[1] * 1.2, a: q.a + Math.PI, vx: 0, vy: 0, amp: 0 }); return f; };
        const look = (k, r = 3.5) => { if (innerWidth < innerHeight) r *= 1.5; const f = [Math.sin(q.a), -Math.cos(q.a)], c = { x: q.x + f[0] * 0.75, y: q.y + f[1] * 0.75 }, s = m.cam || (m.cam = free(c.x - f[1] * 3.5 + f[0], c.y + f[0] * 3.5 + f[1]) ? 1 : -1), a = lerp(0.35, 0.7, k); env.cine = { pos: [c.x - f[1] * s * r * Math.cos(a) + f[0] * r * Math.sin(a), (q.z || 0) + 1.7, c.y + f[0] * s * r * Math.cos(a) + f[1] * r * Math.sin(a)], look: [c.x - f[0] * 0.3, (q.z || 0) + 1.3, c.y - f[1] * 0.3], fov: 50 }; };
        const scene = (l, secs, o = {}) => ({ text: "", target: () => null, enter: () => { m.c = 0; if (car !== player) GAME.leave(true); if (o.enter) o.enter(); }, done: () => m.c >= secs, tick: dt => { stay(); put(); q.chat = 1; const was = m.c; m.c += dt; look(m.c / secs); for (const [t, s, d = 3] of l) if (was < t && m.c >= t) HUD.toast(s, d); }, after: () => { q.chat = 0; env.cine = null; GLIDE.go(); if (o.after) o.after(); } });
        q.hx = q.x; q.hy = q.y;
        return [getIn(v, "animal control got a call and hung up on it. take the truck."), goTo(q, "somebody saw it on colder, combing itself. go look.", { need: v, fast: 1, r: 26, tick: stay, after: () => { q.bend = null; SFX.scream(q); HUD.toast("oh. it saw you.", 2.4); } }),
          save({ text: "it's faster than it looks. stay on it.", need: v, target: () => q, tick: chase, done: () => m.far >= all - 1 && D(q, at(all)) < 2.5, after: () => { HUD.meter("", null); const c = snapToRoad(q.x, q.y); q.a = D(c, q) > 0.5 ? Math.atan2(c.x - q.x, q.y - c.y) : q.a; q.hop = 0; fluff(8); } }, m => { m.gone = m.far = m.fast = m.side = 0; Object.assign(q, { x: here.x, y: here.y, hx: here.x, hy: here.y, bend: null }); }),
          { text: "it's out of breath. get out and go talk to it.", target: () => ({ x: q.x, y: q.y, z: q.z, r: 1.6 }), tick: dt => { stay(); q.pose = 0; }, done: () => car === player && D(player, q) < 2.6 },
          scene([[0.3, "thing: okay. okay. you got me.", 2.2], [3.2, "you: is there somebody in there?", 2], [5.4, "thing: i sell insurance. the zipper's been stuck since halloween.", 3.2], [9.2, "you: it's december.", 1.7], [11.1, "thing: just get the hair out of it. use the comb.", 2.8]], 14.1),
          { text: "comb it out", target: () => null, enter: () => { put(); q.prop = 0; SUIT.groom(q, fluff); }, tick: dt => { stay(); put(); look(0.35 + SUIT.job.k * 0.3, 3); }, done: () => !!SUIT.job && SUIT.job.k >= 1, after: () => { SUIT.groom(null); HUD.fade(); fluff(40); SFX.pickup(); Object.assign(q, { suit: 0, prop: 0 }); SUIT.lend(1); } },
          scene([[0.5, "him: oh that's nice. that's air.", 2.3], [3.3, "you: why am i wearing it?", 2], [5.5, "him: i'm not taking it to work. do you have flood coverage?", 3.2]], 9, { after: () => { NPC.joinWalk(q); } }),
          getIn(v, "it's really warm in here. get back in the truck."),
          save(Object.assign(lose("everybody's calling in a green thing. that's you now. lose them."), { need: v, enter: () => { SUIT.lend(1); S.copK = 0.7; GAME.setStars(2); } }), m => { SUIT.lend(1); q.suit = q.prop = 0; q.bend = null; S.copK = 0.6; })];
      }, prize: () => { SAVE.suit = 1; }, end: "the costume's yours. it's under costume in the pause menu." },
    { id: "bees", letter: "q", name: "beeline", call: "a bee truck tipped over out in grudge city. they need a driver who's not thinking about it.", story: "june 2026. a truck full of beehives tipped over one county east of here. two million bees got out. the guy filming it got stung. once.", pay: 2100,
      at: () => road({ x: 2489, y: 1500 }),
      // four hives fell off the truck. drive by and they hop in, and every one you've got makes the rest madder. then it's 409 most of the way around with two million bees behind you, and they go about 55. the bees are in bees.js
      run(m) {
        const N = 4, LOOP = 23, home = m.at, v = spawnCar("pickup", curbSpot(home, 10), { color: 0xd9a514 }), side = { x: home.x + Math.sin(home.a) * 21 - Math.cos(home.a) * 9.5, y: home.y - Math.cos(home.a) * 21 - Math.sin(home.a) * 9.5, z: 0, a: home.a + 0.45 }, big = spawnCar("truck", side, { color: 0xf0efe8, lock: 1 }), half = road({ x: -37, y: -1788 }), off = road({ x: -2330, y: -3277 }), lot = { x: -2676, y: -3727, z: 0 }, DOOR = { x: -2646, y: -3722.6, z: 0, r: 1.4 };
        const lay = (x, y) => { const q = snapToRoad(x, y, 60, 6), w = (q.r ? q.r.w / 2 : 3.5) + 1.3; return { x: q.x, y: q.y, z: q.z, it: item("hive", { x: q.x + Math.cos(q.a) * w, y: q.y + Math.sin(q.a) * w, z: q.z }, { col: 0xf4f1e6, a: q.a + rand(-0.6, 0.6) }) }; };
        const hives = [lay(2494, 1395), lay(2499, 1295), lay(2504, 1200), lay(2510, 1110)], guy = makePerson(home.x, home.y, { who: "plant", crew: 1, safe: 1 }), keeper = makePerson(lot.x, lot.y, { who: "stripes", crew: 1, safe: 1, hidden: 1 });
        Object.assign(guy, reach({ x: home.x + Math.cos(home.a) * 6.5 + Math.sin(home.a) * 3, y: home.y + Math.sin(home.a) * 6.5 - Math.cos(home.a) * 3 })); guy.home = { x: guy.x, y: guy.y }; people.push(guy, keeper); m.folks.push(guy, keeper);
        m.vital = v; v.armorK = 0.5; m.n = m.sting = m.need = m.grace = m.worst = m.c = m.law = m.lawT = m.inside = m.town = 0; S.cap = 1; S.slip = 3; S.lockHeat = 1;
        const TALK = [[0.6, "driver: queen's in that one. they want their queen back."], [4.6, "driver: a bee goes about 15. a mad one goes about 55."], [9.4, "driver: beekeeper's up in slumbertown. i'd hurry."]], HALF = [[1, "you: there's one in here. it's just looking at me."], [6.5, "driver: how many you got left?"], [9.5, "you: i'm not counting them."], [12, "driver: well, the beekeeper's gonna."]];
        const lines = (dt, l) => { const was = m.c; m.c += dt; for (const [t, s, d = 3] of l) if (was < t && m.c >= t) HUD.toast(s, d); };
        const stand = () => { if (!guy.down) Object.assign(guy, { x: guy.home.x, y: guy.home.y, vx: 0, vy: 0, amp: 0, a: Math.atan2(car.x - guy.home.x, guy.home.y - car.y), chat: D(guy, car) < 14 ? 1 : 0 }); const l = hives.filter(h => !h.it.on && !h.it.fly).map(h => ({ x: h.it.x, y: h.it.y, z: h.it.z, r: 1.1, n: 12 })); l.push({ x: big.x, y: big.y, z: 1.2, r: 3.4, n: 60 }); buzz("idle", l); };
        // word got out. most of the traffic goes home, but nobody disappears right in front of you
        const thin = () => { env.trafficMul = 0.15; for (let i = cars.length - 1; i >= 0; i--) { const c = cars[i]; if (c.route && !c.cop && !c.keep && c !== car && D(c, car) > 110 && Math.random() < 0.85) cars.splice(i, 1); } };
        // slower than they are and they catch up, faster and they fall back. on foot it's a run
        const swarm = dt => {
          stand(); const foot = car === player, sp = speed(car), r = v.road; m.grace = Math.max(0, m.grace - dt);
          if (foot) m.need = 3.4; else { const want = m.n < N ? [0, 4, 7, 9][m.n] : m.town ? 7.5 : r && r.c === 0 ? LOOP : 12; m.need += clamp(want - m.need, -8 * dt, 1.4 * dt); }
          if (m.n) m.sting = clamp(m.sting + (sp < m.need ? m.grace > 0 ? 0 : 2 + (m.need - sp) * 0.2 : -8) * dt, 0, 101); m.worst = Math.max(m.worst, m.sting);
          HUD.meter(m.n && sp < m.need ? "bees  hurry up" : "bees", m.sting, true); buzz("chase", foot ? player : v, m.n / N, m.sting / 100); for (const p of people) if (p.walk && !p.down && !(p.flee > 0) && D(p, car) < 15) { p.flee = 2.5; const a = Math.atan2(p.y - car.y, p.x - car.x); p.fx = Math.cos(a); p.fy = Math.sin(a); SFX.scream(p); }
          if (m.sting > 55 && !m.inside) { m.inside = 1; HUD.toast("one's in the cab. don't swat it. it has friends.", 3.4); }
          if (m.sting >= 100) fail(foot ? "you were so close. you're so puffy." : "they're in the cab. they're driving now.");
        };
        // one cop thinks you're speeding. then he's right behind you, which is where the bees are
        const law = dt => {
          swarm(dt); if (cur !== m || m.law === 2) return; if (!m.law) { if (v.x < 1250 && car === v) { m.law = 1; S.lockHeat = 0; GAME.setStars(1); S.lockHeat = 1; S.copK = 1; HUD.toast("somebody called in a speeder", 2.6); } return; }
          m.lawT += dt; const c = cars.find(c => c.cop && c.mode === "cop" && !c.dead && D(c, v) < 24); if (!c && m.lawT < 26) return;
          m.law = 2; S.lockHeat = 0; GAME.setStars(0); S.lockHeat = 1; if (c) { Object.assign(c, { cop: 0, mode: "free", nav: null, siren: 0 }); buzz("sting", c); SFX.scream(c); } HUD.toast(c ? "cop: nope. nope. nope nope nope." : "the cops heard what's in the truck. they said good luck.", 3.4);
        };
        const pick = h => { const it = h.it; it.slot = v.load = (v.load || 0) + 1; it.slot--; it.fly = { t: 0, x: it.x, y: it.y, z: it.z, into: v }; m.n++; SFX.pickup(); }, GOT = ["that's one. they noticed.", "that's two. they're telling the others.", "that's three. roll your window up."], easy = m => { m.sting = Math.min(m.sting, 20); m.grace = 8; m.need = 0; };
        const steps = [Object.assign(getIn(v, "bee truck tipped over. the driver's fine. take his pickup."), { tick: stand, enter: () => { thin(); HUD.toast("driver: i took the turn a little fast.", 3.2); } })];
        hives.forEach((h, i) => steps.push(goTo(h, i ? `${N - i} to go. don't slow down` : "four hives fell off. drive by close, they'll hop in.", { need: v, r: 8.5, fast: 1, tick: swarm, enter: i ? null : () => HUD.toast("driver: it's two million, give or take. mostly take.", 3.4), after: () => { pick(h); if (GOT[i]) HUD.toast(GOT[i], 2.8); } })));
        const RUN = "get on 409 and stay over 55, or they catch you.", scene = 14.7;
        steps.push(save(goTo(half, RUN, { need: v, r: 24, fast: 1, enter: () => { m.c = 0; thin(); }, tick: dt => { lines(dt, TALK); law(dt); } }), easy),
          save(goTo(off, "stay over 55. slumbertown's the next one.", { need: v, r: 14, fast: 1, enter: () => { m.c = 0; thin(); }, tick: dt => { lines(dt, HALF); law(dt); } }), easy),
          save(goTo(lot, "beekeeper's at the any day now, up snooze. stay over 20.", { need: v, r: 9, enter: () => { m.town = 1; m.law = 2; GAME.setStars(0); }, tick: swarm }), easy),
          { text: "leave the truck. get inside. run.", target: () => DOOR, tick: swarm, done: () => car === player && D(player, DOOR) < 1.9, after: () => { m.bonus = Math.round((100 - m.worst) * 6); HUD.meter("", null); } },
          // from across the lot: the beekeeper smokes them back into the box, then counts
          { text: "", target: () => null, enter: () => { m.c = 0; const b = { x: v.x - Math.sin(v.a) * (v.len / 2 + 1.5), y: v.y + Math.cos(v.a) * (v.len / 2 + 1.5) }; Object.assign(keeper, reach({ ...b, z: v.z })); Object.assign(keeper, { home: { x: keeper.x, y: keeper.y }, hidden: 0, a: Math.atan2(v.x - keeper.x, keeper.y - v.y) }); }, done: () => m.c >= scene, tick: dt => {
            const k = m.c / scene, bed = { x: v.x - Math.sin(v.a) * 1.4, y: v.y + Math.cos(v.a) * 1.4, z: v.z }; lines(dt, [[0.3, "clerk: we're open. the sign's just wrong.", 2.7], [3.3, "beekeeper: is that all of them?", 2.2], [5.8, "you: all two million.", 2], [8.1, "beekeeper: i count 1,999,999.", 2.6], [13.4, "you: ow.", 2]]);
            v.vx = v.vy = v.av = 0; Object.assign(player, { x: DOOR.x, y: DOOR.y, vx: 0, vy: 0, amp: 0, hidden: 1 }); Object.assign(keeper, { x: keeper.home.x, y: keeper.home.y, vx: 0, vy: 0, amp: 0, chat: m.c > 3 ? 1 : 0 }); buzz("settle", bed, clamp((m.c - 1.5) / 7, 0, 1));
            if (m.c < 7.5 && Math.random() < dt * 9) R3.puff({ x: keeper.x + (bed.x - keeper.x) * 0.35, y: keeper.y + (bed.y - keeper.y) * 0.35, z: (v.z || 0) + 1.25, vx: (bed.x - keeper.x) * 0.5, vy: (bed.y - keeper.y) * 0.5, vz: 0.5, life: 1.8, size: 0.3, grow: 0.9, r: 0.75, g: 0.75, b: 0.76, a: 0.4, drag: 0.8 });
            const a = v.a + 2.2 + k * 0.35, r = innerWidth < innerHeight ? 10 : 7.5, at = { x: (v.x + keeper.x) / 2, y: (v.y + keeper.y) / 2 }; env.cine = { pos: [at.x + Math.sin(a) * r, (v.z || 0) + 2.5, at.y - Math.cos(a) * r], look: [at.x, (v.z || 0) + 1.1, at.y], fov: 48 };
          }, after: () => { player.hidden = 0; env.cine = null; GLIDE.go(); } });
        m.draw = () => { big.roll = 1.52; big.bob = 1.16; big.pitch = 0; };
        return steps;
      }, end: "the last one was in your shirt." },

    { id: "deep", letter: "w", name: "it ain't that deep", call: "college went under water under mlk. people keep trying it.", story: "may 2020. up to ten inches of rain, and the fire department had to tell people to stay out of the underpasses.", pay: 2200,
      at: () => road({ x: -262, y: 1202 }),
      // pull them out before it's over their roofs. they keep coming. everybody's fine, they just feel stupid, except the ones who don't
      run(m) {
        const WHO = [["compact", 0x6fb7d6, "tee", "driver: my phone said go straight.", "driver: it says i've arrived."], ["suv", 0x2b2f36, "stripes", "driver: it's got all wheel drive.", "driver: all four of them got wet."], ["sedan", 0xb8322a, "dress", "driver: everybody else is doing it.", "driver: why's everybody else doing it."], ["van", 0xe8e6e0, "polo", "driver: it's got to be there by two.", "driver: it's damp. it still counts."], ["compact", 0x6fb7d6, "tee", "driver: it's telling me to go straight again.", "driver: ok. i'm deleting it."]], N = WHO.length, SAY = ["that's the same guy", "he saw the sign. he waved at it.", "went around all three barricades", "turn signal and everything"];
        const v = spawnCar("lifted", curbSpot(m.at, 6), { color: 0xd8791e }), D_ = []; m.vital = v; m.w = 0; m.n = 0; m.cold = 0; m.told = 0; env.forced = "storm"; env.rain = Math.max(env.rain || 0, 0.8); env.wet = 1; env.cloudy = 1; env.hour = 15; env.trafficMul = 0; env.poolTo = 1.45; env.pool = 1.45; HUD.fade(); DIP.close(true);
        for (let i = cars.length - 1; i >= 0; i--) { const c = cars[i]; if (c !== car && c !== v && !c.keep && Math.hypot(c.x + 135, c.y - 1158) < 420) cars.splice(i, 1); }
        const send = (i, o = {}) => { const [type, color, who] = WHO[i], q = DIP.spot(o.u ?? -230, 3.6), c = spawnCar(type, { ...q, z: 0 }, { color, driver: 1 }), p = makePerson(c.x, c.y, { z: c.z, a: c.a, who }); people.push(p); cur.folks.push(p); return D_[i] = DIP.drive(c, { p, i, lane: i % 2 ? -4.6 : 4.6, ...o }); };
        const wreck = o => { for (const [l, q] of [[cars, o.v], [people, o.p]]) { const k = l.indexOf(q); if (k >= 0) l.splice(k, 1); } o.st = "gone"; };
        const tick = dt => {
          m.w = Math.min(100, m.w + dt * 0.36); env.poolTo = lerp(1.45, 2.3, m.w / 100); HUD.meter("water", m.w, true);
          for (const o of D_) { if (!o || o.st === "gone") continue; DIP.step(o, dt, v, [v, ...D_.filter(q => q && q !== o && q.st !== "gone" && q.st !== "home").map(q => q.v)]); if (o.st === "gone") { wreck(o); continue; } const c = o.v, up = o.st === "stuck" || o.st === "tow" || o.st === "dry"; o.p.hidden = up ? 0 : 1; c.out = up; if (up) { Object.assign(o.p, { x: c.x, y: c.y, z: c.z + c.spec.ht, vx: 0, vy: 0, amp: 0, pose: o.st === "stuck" ? 2 : 0 }); o.p.a = Math.atan2(v.x - c.x, c.y - v.y); } if (o.st === "stuck" && !o.said) { o.said = 1; HUD.toast(WHO[o.i][3], 3.2); } }
          const d = car === v ? DIP.deep(v.x, v.y, v.z) : 0; m.cold = d > 1.5 ? m.cold + dt : Math.max(0, m.cold - dt); if (m.cold > 0.4 && !m.told) { m.told = 1; HUD.toast("that's too deep for you too. back up.", 3); } if (m.cold > 5) return fail("now there's one more car in there"); if (m.w >= 100) fail("it's over their roofs. the coast guard's got it from here.");
        };
        // set one down in the water when the mission starts, or you come back to a checkpoint
        const sunk = i => { const o = send(i, { u: -DIP.edge(1.02), said: 1, wet: 1, side: 1 }); o.st = "stuck"; o.n = o.lane; return o; }; sunk(0); sunk(1);
        const again = i => m => { for (let j = 0; j < i; j++) if (D_[j]) wreck(D_[j]); m.w = Math.min(m.w, 30); }, bar = i => { const o = D_[i], [, n] = DIP.rel(o.v.x, o.v.y); return { ...DIP.spot(o.u - 6.6, n), z: o.v.z, r: 4 }; }, dry = { ...DIP.spot(-60, -4.5), z: 0, r: 4.5 };
        const steps = [Object.assign(getIn(v, "take the big truck. it's got a chain on it."), { tick })];
        WHO.forEach((w, i) => {
          const near = { text: i ? i === N - 1 ? "oh come on." : i > 1 ? "here comes another one" : "now that one. nose up to it and stop." : "two of them already. nose up to the blue one and stop.", need: v, target: () => D_[i].st === "stuck" ? bar(i) : dry, tick, wait: () => D_[i] && D_[i].st === "go", enter: () => { if (!D_[i]) { send(i); HUD.toast(i === N - 1 ? SAY[0] : SAY[i - 1], 3); m.back = 0; } else if (D_[i].st === "gone") sunk(i); }, done: () => D_[i].st === "stuck" && car === v && speed(v) < 3 && DIP.hook(D_[i], v), after: () => { if (!i) HUD.toast("hooked. now back out.", 2.4); } };
          const out = { text: "got it. back it up the hill.", need: v, back: 1, target: () => dry, tick, done: () => D_[i].st === "dry", after: () => { const o = D_[i]; o.st = "home"; o.sp = 0; m.n++; m.w = Math.max(0, m.w - 5); SFX.pickup(); HUD.toast(WHO[i][4], 3); if (i === N - 1) m.bonus = Math.round((100 - m.w) * 8); } };
          steps.push(i === 2 || i === 4 ? save(near, again(i)) : near, out);
        });
        steps.push({ text: "", target: () => null, enter: () => { m.c = 0; HUD.meter("", null); }, tick: dt => { m.c += dt; tick(dt); HUD.meter("", null); }, done: () => m.c > 3 }); return steps;
      }, end: "the sign said it floods every time. it's a sign." },
    { id: "boudin", letter: "r", name: "boudin & backroads", call: "unc's dry and it's friday. he's on the porch.", tale: "the house is dry, ray's hungry, and there's a train on the shortcut.", pay: 2500,
      at: () => { const q = snapToRoad(REUP.T.at(0, 20).x, REUP.T.at(0, 20).y, 40, 6); return { x: q.x, y: q.y, z: q.z, a: q.a }; },
      // ryan wrote this one, all of it. it's in boudin.js
      run: m => BOUDIN.start(m, KIT), end: "ray's number's in your phone. he answers if you've got food." },
    { id: "pizza", letter: "o", name: "30 minutes or less", call: "big brutus needs a driver. the car's already in the building.", tale: "fourteen pizzas on the roof, nothing holding them down, and it's thirty minutes or it's free.", pay: 400, ride: 1,
      at: () => road({ x: -2480, y: 412 }),
      // the stack, the potholes and everybody who ordered are in pizza.js
      run: m => PIZZA.start(m, KIT), end: "the skeleton tipped you. want more? brutus pays cash, park out front." },
  ];
  const KIT = { goTo, grab, getIn, save, item, spawnCar, drivetime, curbSpot, reach, tock, fail: w => fail(w) };
  // a job you do for cash as many times as you want, over and over. it's not one of the ones you have to beat, and it works with cops and missions off. open() says when it's there
  const sides = [], jobs = () => [...SAVE.crime ? list : [], ...sides.filter(d => d.open())];
  // is it pointed away from the way you'd drive to get there?
  function backwards(v, to) { const l = HUD.findRoute(v.x, v.y, to.x, to.y), q = l && l.find(q => Math.hypot(q[0] - v.x, q[1] - v.y) > 12); return !!q && Math.sin(v.a) * (q[0] - v.x) - Math.cos(v.a) * (q[1] - v.y) < 0; }
  // parked at the curb a little ways down the street, and never in a corner where it plugs up traffic
  // to is where you're driving it. with one of those it's on whichever side of the street is headed there, so nobody's first instruction is "turn around"
  function curbSpot(p, along = 7, to = null) {
    let k = 1; const at = d => { const o = snapToRoad(p.x, p.y, 200, 6), q = snapToRoad(o.x + Math.sin(o.a) * d, o.y - Math.cos(o.a) * d, 200, 6), w = ((q.r ? q.r.w / 2 : 3) - 0.9) * k; return { x: q.x + Math.cos(q.a) * w, y: q.y + Math.sin(q.a) * w, a: q.a + (k < 0 ? Math.PI : 0), z: q.z, r: q.r }; };
    if (to) { const q = at(along); if (!(q.r && q.r.o) && backwards(q, to)) k = -1; }
    const corner = q => query(q.x - 25, q.y - 25, q.x + 25, q.y + 25, "segs").some(s => s.r !== q.r && s.r.c <= 7 && segDist2(q.x, q.y, s.ax, s.ay, s.bx, s.by) < (s.r.w / 2 + 6) ** 2);
    for (let d = along; d < 60; d += 4) for (const e of [d, -d]) { const q = at(e); if (!corner(q)) return q; } return at(along);
  }

  // ---------------------------------------------------------------- running one
  hooks.ready.push(() => { list = DEFS.map(d => { let at = null; try { at = d.at(); } catch (e) { console.error(d.id, e); } return at && Object.assign(d, { at }); }).filter(Boolean); });
  const shut = d => (d.id === "lever" || d.id === "boudin") && CREW.no();      // the crowbar club won't hand spade a crowbar, and unc's not sending a kid
  function start(d, from) {
    if (d.id === "boudin" && !window.BOUDIN) { fresh = d; return HUD.toast("unc's still puttin' his shoes on. give it a second."); } if (d.id === "pizza" && !window.PIZZA) { fresh = d; return HUD.toast("brutus is still looking for the keys. give it a second."); } if (shut(d)) { fresh = d; return HUD.toast(d.id === "boudin" ? "unc's not sending you. go home. come back as somebody else." : "they won't hand you a crowbar. come back as somebody else.", 4); }
    if (d.side) COUNT.game(d.game); last = d; lastT = 0; saved = null; HUD.clearWay(); cur = { d, at: d.at, ents: [], items: [], folks: [], i: -1, bonus: 0, crash: null, spray: null }; GAME.setStars(0); try { cur.steps = d.run(cur, KIT); if (from) resume(cur, from); } catch (e) { console.error(e); cleanup(); cur = null; return; } HUD.big(d.name, "#ffb03a", from ? "back to the checkpoint" : d.tale || "true story: " + d.story, from ? 2.5 : 5); SFX.clear(); if (!d.side) COUNT.job(d, "go"); if (from) begin(); else next();
  }
  function next() { const m = cur, o = m.steps[m.i]; if (o && o.after) o.after(); if (cur !== m) return; m.i++; begin(); }
  function begin() { const m = cur, s = m.steps[m.i]; if (!s) return win(); if (s.save) checkpoint(m); if (s.enter) s.enter(); HUD.objective(s.text); HUD.dirty(); if (m.i > 0) SFX.tick(); }
  // everything it takes to put you back here: the step, where the car was, what was in it, and every number the mission keeps on m
  function checkpoint(m) { const v = m.vital || player, nums = {}; for (const k in m) if (typeof m[k] === "number") nums[k] = m[k]; saved = { d: m.d, nums, say: m.steps[m.i].say, stars: S.stars, at: { x: v.x, y: v.y }, items: m.items.map(o => ({ k: o.k, on: !!(o.on || o.fly && o.fly.into), slot: o.slot })) }; }
  // the mission's already set up from the top. move its car to the checkpoint, load it back up and put you in it
  function resume(m, c) {
    if (!m.vital) { Object.assign(m, c.nums); m.steps[m.i].save(m); Object.assign(player, c.at, { z: groundAt(c.at.x, c.at.y, 0).z }); camX = player.x; camY = player.y; return; }      // on foot, nothing to load
    let to = null; try { to = m.steps[m.i].target(); } catch (e) { }      // some of them aren't there till the step starts
    const v = m.vital, p = curbSpot(c.at, 0, to); for (let i = cars.length - 1; i >= 0; i--) if (cars[i] !== v && !cars[i].keep && D(cars[i], p) < 9) cars.splice(i, 1); const q = fits(v.type, p); Object.assign(v, { x: q.x, y: q.y, a: q.a, z: q.z || 0, vx: 0, vy: 0, av: 0 });
    c.items.forEach((o, i) => { const it = m.items[i] || item(o.k, v); it.on = o.on ? v : null; if (o.on) it.slot = o.slot; else if (it.k === "crate" || it.k === "jug") it.hide = 1; }); v.load = c.items.filter(o => o.on).length; Object.assign(m, c.nums); m.steps[m.i].save(m); Object.assign(player, { x: v.x, y: v.y, z: v.z }); GAME.enterNow(v); GAME.setStars(c.stars);
  }
  function cleanup() { if (cur && env.cine && !BOOTH.on) env.cine = null; HOOPS.stop(true); HOOPS.angry(false); CROWBAR.stop(); SUIT.lend(0); buzz("stop"); window.BOUDIN?.clean(); window.PIZZA?.clean(); DIP.stop(); if (car === player) player.hidden = 0; S.lockHeat = S.lockSpray = S.forceHeli = S.cap = 0; S.slip = 1; S.copK = 1; S.carry = null; env.forced = null; env.floodTo = 0; env.poolTo = null; env.trafficMul = 1; HUD.meter("", null); HUD.timer(null); HUD.objective(""); if (cur) { for (const v of cur.ents) { v.keep = 0; v.mission = 0; v.boost = 0; v.armorK = 0; } for (const i of cur.items) { const k = GAME.items.indexOf(i); if (k >= 0) GAME.items.splice(k, 1); } for (const p of cur.folks) { const k = people.indexOf(p); if (k >= 0) people.splice(k, 1); } } HUD.dirty(); }
  // somebody thanks you after the money and points at the next one. it waits for the banner to go away, and doesn't happen if you're already busy
  let bye = null; hooks.step.push(dt => { if (!bye || (bye.t -= dt) > 0) return; const b = bye; bye = null; if (!cur && !S.stars && !S.dead && !S.busted && !SAVE.done[b.next]) MONICA.say(LINES[b.say], true); });
  function win() { if (cur.d.bye) bye = { ...cur.d.bye, t: 6.5 }; COUNT.job(cur.d, "won"); const d = cur.d, first = !SAVE.done[d.id], pay = Math.round((d.pay + cur.bonus) * (first ? 1 : 0.4)); SAVE.done[d.id] = 1; if (first && d.prize) d.prize(); saved = null; cleanup(); cur = null; wait = 5; fresh = d; GAME.pay(pay); SFX.win(); HUD.big("mission passed", "#8fd672", `$${pay.toLocaleString("en-US")}  ·  ${d.end}`, 5); }
  function fail(why) { if (!cur) return; if (cur.d.side) return off(why); COUNT.job(cur.d, why === "you walked away" || !why && !S.dead && !S.busted ? "quit" : "lost"); NUDGE.flop(cur.d); window.SPOKEN?.stop(); cleanup(); cur = null; wait = 4; lastT = 25; SFX.fail(); if (!S.dead && !S.busted) { HUD.big("mission failed", "#ff5a3c", why, 4.5); GAME.setStars(Math.min(S.stars, 1)); } }
  // clocked out of a side job. you keep what you made, so nobody lost
  function off(why) { const d = cur.d, n = cur.made || 0; cleanup(); cur = null; wait = 4; fresh = d; if (!S.dead && !S.busted) { SFX.tick(); HUD.big("clocked out", "#ffb03a", `you made $${n.toLocaleString("en-US")}${why ? `  ·  ${why}` : ""}`, 4.5); } }
  // back to the last checkpoint, or to where it started if you didn't get to one. over = from the top no matter what
  const again = () => !cur && SAVE.crime && lastT > 0 && !S.dead && !S.busted && !S.enter ? last : null;
  // what the "try again" button says. roll is when you're still moving and can't press it yet
  function redo(roll) { const w = saved && saved.say; return w ? `${roll ? "stop to " : ""}try ${w[0]} again${roll ? "" : ". " + w[1]}` : (roll ? "stop to try again: " : saved ? "pick it back up: " : "try again: ") + last.name; }
  // what to do right now, for the line at the bottom. beats "get in the" whatever's parked there
  const hint = () => { const s = cur && !S.dead && !S.busted && !S.enter && cur.steps[cur.i]; return s && s.hint ? s.hint() : ""; };
  // the get in button, standing near something you're supposed to pick up. that beats climbing on a pet
  function grabIt() { const s = cur && cur.steps[cur.i]; if (!s || !s.it || D(player, s.it) > 5) return false; return s.it.got = true; }
  function retry(any, over) { return go(any ? last : again(), over ? null : saved); }
  // you're parked on one and you said yes
  // moving too much to say yes. treading water never stops all the way, so that doesn't count
  const rolling = () => Math.hypot(car.vx, car.vy) > STOP && !S.swim;
  function pull() { const d = here; if (!d || cur) return false; start(d); return true; }
  // ride on a mission means you start behind the wheel, for when somebody called and you said yes
  function go(d, c) { if (!d || shut(d) || S.dead || S.busted || S.enter) return false; if (cur) fail(""); if (S.mount) CREW.off(); for (const l of [cars, people]) for (let i = l.length - 1; i >= 0; i--) if (l[i].cop && l[i] !== car) l.splice(i, 1); GAME.setStars(0); GAME.clearHeli(); if (car !== player) GAME.leave(true); player.hp = 100; const p = c ? c.at : d.at; MAIN.warp(p.x, p.y, 7); start(d, c); if (d.ride && !c && cur && cur.vital) { const v = cur.vital; Object.assign(player, { x: v.x, y: v.y, z: v.z || 0 }); GAME.enterNow(v); } return true; }
  GAME.on.death.push(() => { if (cur) fail(""); }); GAME.on.crash.push(n => { if (cur && cur.crash) cur.crash(n); }); GAME.on.exit.push(v => { if (v.spray && cur && cur.spray) { cur.spray(); cur.spray = null; } });
  // what's in the bed. two across, three deep, then another layer, so nothing hangs out the tailgate. a tv rides on the roof and a gator gets the whole bed
  function trunk(it, v, f, n) { const o = -v.len * (0.37 + (n >> 2) * 0.062), w = (n % 4 - 1.5) * 0.34; it.x = v.x + f[0] * o - f[1] * w; it.y = v.y + f[1] * o + f[0] * w; it.z = v.z + 1; it.a = v.a; }      // jugs go on the trunk lid, four across. they don't fit in it
  function ride(it, v) { const f = [Math.sin(v.a), -Math.cos(v.a)], b = v.type === "pickup" ? 0.735 : v.type === "lifted" ? 1.24 : 1.43, bed = v.type === "pickup" || v.type === "lifted", big = it.k === "gator", n = it.slot || 0; if (it.k === "jug") return trunk(it, v, f, n); if (big && bed) return chin(it, v, f, b); const o = !bed ? 0 : big ? -v.len * 0.32 : -v.len * 0.17 - (n >> 1) % 3 * 0.66, w = !bed || big ? 0 : (n & 1 ? 0.37 : -0.37); it.x = v.x + f[0] * o - f[1] * w; it.y = v.y + f[1] * o + f[0] * w; it.z = v.z + b + (bed && !big ? Math.floor(n / 6) * 0.47 : 0); it.a = v.a + (it.wig || 0); }
  // a gator lies in the bed backwards with its chin up over the tailgate, so you can see it from behind and it can see you. flat on the floor it's under the tailgate and it looks like an empty truck
  function chin(it, v, f, b) { const o = -v.len * 0.35; it.x = v.x + f[0] * o; it.y = v.y + f[1] * o; it.z = v.z + b + 0.4; it.a = v.a + Math.PI + (it.wig || 0); it.px = 0.2; }
  hooks.step.push(dt => {
    if (wait > 0) wait -= dt; if (lastT > 0 && !S.dead && !S.busted) lastT -= dt; target = here = null;
    if (!cur) { if (wait > 0 || S.stars || S.dead || S.busted) return; if (fresh && D(fresh.at, car) > 12) fresh = null; for (const d of jobs()) if (d !== fresh && D(d.at, car) < 4 && speed(car) < STOP) { if (shut(d)) return start(d); here = d; } return; }      // nothing starts by itself, it asks (here). fresh is the one you just finished, it doesn't even ask till you've driven off
    const m = cur; if (m.vital && (m.vital.dead || m.vital.sinking > 1 || m.vital.gone)) return fail("you wrecked the ride"); const s = m.steps[m.i]; if (s.tick) s.tick(dt); if (cur !== m) return;
    if (s.need && car !== s.need) { target = { x: s.need.x, y: s.need.y, z: s.need.z, r: 3.4 }; if (!m.nag) { m.nag = 1; HUD.objective("get back in"); } } else { if (m.nag) { m.nag = 0; HUD.objective(s.text); } target = s.target ? s.target() : null; } if (s.done()) next();
    if (S.carry) { const g = S.carry.k === "gator", h = g && player.held || { f: 0.55, z: g ? 1.1 : 0.75 }; Object.assign(S.carry, { x: player.x + Math.sin(player.a) * h.f, y: player.y - Math.cos(player.a) * h.f, z: player.z + h.z, a: player.a + (g ? Math.PI / 2 : 0) }); }      // a gator sits wherever their arms are (cradle in people.js)
    if (cur) for (const it of cur.items) if (it.on) ride(it, it.on);
      else if (it.fly) { const q = it.fly, t = Math.min(1, q.t += dt / 0.65); if (q.into) { ride(it, q.into); q.tx = it.x; q.ty = it.y; q.tz = it.z; if (t >= 1) { it.fly = null; it.on = q.into; SFX.thud(it.x, it.y); continue; } } it.x = lerp(q.x, q.tx, t); it.y = lerp(q.y, q.ty, t); it.z = lerp(q.z, q.tz, t) + Math.sin(t * Math.PI) * 2.4; it.a += dt * 7; if (t >= 1) { it.fly = null; if (q.gone) { it.hide = 1; SFX.hiss(it.x, it.y); } else if (q.tz < 0.5) { it.hide = 1; SFX.splash(it.x, it.y); } else it.t = 2; } } else if (it.k === "crate" && it.t < 9) it.hide = 1;
  });
  hooks.frame.push((dt, night) => { if (cur && cur.draw) cur.draw(night); const l = []; if (cur) { if (target && !target.isPed) l.push({ x: target.x, y: target.y, z: target.z, r: target.spec ? 3.2 : target.r || 5, col: "#ffd23f" }); } else if (!S.stars) for (const d of jobs()) if (D(d.at, car) < 260) l.push({ x: d.at.x, y: d.at.y, z: d.at.z, r: 3, col: "#ffb03a" }); for (const p of GAME.places) if ((SAVE.crime || p.n) && !(p.kind === "hoops" && (HOOPS.on || HOOPS.mad || cur)) && !(p.kind === "range" && RANGE.on) && !(p.kind === "fight" && (LUMBER.on || BRAWL.on(p.n))) && !(p.kind === "crawl" && !CROCKPOT.ring(p)) && !(p.kind === "drag" && !DRAG.fans.length) && l.length < 8 && D(p, car) < 200) l.push({ x: p.x, y: p.y, z: p.z, r: p.side !== undefined || p.kind === "pawn" || p.kind === "hoops" || p.kind === "range" || p.kind === "ink" || p.kind === "drag" || p.kind === "pool" ? 1.6 : p.kind === "crawl" ? 0.8 : 3.4, col: { spray: "#3fc878", food: "#ff8f4a", wash: "#5fd4ec", booth: "#ff6fae", hoops: "#ff9a3c", range: "#9fd05a", fight: "#e8563a", ink: "#58c7a0", crawl: "#ffb84a", fair: "#ffc83a", drag: "#ff5a2a", pool: "#2fb39c" }[p.kind] || "#4f97ff" }); if (BOOTH.on) l.length = 0; R3.setMarkers(l); });
  // for an update (update.js): the last job and its checkpoint, in a shape that fits in localStorage, and back again
  const keep = () => last ? { id: last.id, at: saved && { ...saved, d: 0, nums: Object.fromEntries(Object.entries(saved.nums).filter(e => Number.isFinite(e[1]))) } } : null;
  function bring(q) { const d = q && list.find(o => o.id === q.id); if (!d) return; last = d; saved = q.at ? { ...q.at, d } : null; }
  return { side: d => sides.push(Object.assign(d, { side: 1 })), redo, reach: grabIt, get hint() { return hint(); }, keep, bring, shut, rolling, take: d => go(d, null), open: () => cur || !SAVE.crime ? [] : list.filter(d => !shut(d)), get cur() { return cur; }, get target() { return target; }, start, fail, again, retry, pull, STOP, get here() { return cur ? null : here; }, get last() { return last; }, get saved() { return saved; }, get list() { return list; }, next };
})();
