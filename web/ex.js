// the ex. you're on a job and they call: want some help? it's a risk. on a good day they take the wheel and every long drive is half as long. on a bad day they try to run you over.
// sometimes they don't know who you are. that's how it ends, too: they forget what they were mad about. the rest of the time they're at the snow cone trailer, dressed for snow.
// made up, nobody real, and it's only ever "the ex", no name. the joke's that you never know which one you're getting, not what's wrong with them. they don't ask on your first job, and they leave spade alone.
// it's always up to you: no answer means no, and "the ex" in the pause menu blocks the number for good (SAVE.noex).
// nothing needs this while the game's loading, so main.js gets it once the title's up. ask for window.EX?. from anywhere else.
"use strict";
window.EX = (() => {
  const S = GAME.S, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), speed = v => Math.hypot(v.vx, v.vy), gone = (l, o) => { const i = l.indexOf(o); if (i >= 0) l.splice(i, 1); }, says = q => `the ex: "${q}"`;
  // the jobs with a real drive in them. the others are all short hops, or on foot, or you're chasing something
  const JOBS = new Set(["gator", "k9", "tv", "copper", "wheel", "drums", "clean", "lever", "bees"]);
  const ASK = 18, LONG = 300, NICE = 0.45, MEAN = 0.4;      // how long they stay on the line, how far a drive has to be before it's worth taking over, and the odds. whatever's left is "who is this?"
  // two of them, and you get the one that goes with who you're playing as: a woman if you're a guy, a guy if you're a woman. dressed for snow either way. change these, or put in any sixteen letters off the character page
  const cold = o => LOOKS.read(LOOKS.code({ ...LOOKS.read(LOOKS.START), race: 1, skin: 1, dye: 5, eyes: 3, hat: 4, hatc: 3, shirt: 13, pants: 0, ...o })), cut = n => LOOKS.HAIR.findIndex(h => h.n === n);
  const HIM = cold({ body: LOOKS.BODY.findIndex(b => b.n === "long"), hair: cut("mullet"), face: 3, build: 5, tall: 3 }), HER = cold({ body: LOOKS.BODY.findIndex(b => b.n === "track"), hair: cut("long"), dye: 7, face: 0 });
  const HERS = new Set(["sara", "jessica", "mary", "monica", "madi"]);      // the crew who are women. the townspeople and the one you made already say
  const woman = () => { const n = SAVE.me, o = n === "mine" && PICK.own(), b = LOOKS.BODY.find(b => b.n === n); return o ? LOOKS.wearing(o).sex === "f" : b ? b.sex === "f" : HERS.has(n); }, look = () => woman() ? HIM : HER;
  const nose = () => CREW.no() ? "" : "powder";      // what's under their nose. not in front of spade
  PARTS.BUILT.powder = s => { for (let i = 0; i < 34; i++) { const a = i * 2.4, k = Math.sqrt(i / 34), x = 0.002 + Math.cos(a) * k * 0.022, y = -0.044 + Math.sin(a) * k * 0.012, r = 0.0052 - k * 0.0034; s.put(new THREE.SphereGeometry(1, 7, 5).scale(r * 1.3, r, 0.0022).rotateY(x * 16).translate(x, y, 0.0285 - x * x * 14 + (y > -0.04 ? 0.003 : 0)), [0.95, 0.96, 1, 0]); } };
  const me = o => makePerson(0, 0, { mk: look(), who: look().who, nose: nose(), cap: 0, hp: 60, ...o }), RIDE = "muscle", PAINT = 0xdfe9ee;

  const HI = ["i'm right by you. want some help?", "i've been up since tuesday. want help?", "i miss you. you need a hand?", "i've got SO much energy. want help?"];
  const WHO = ["who is this?", "new phone. who's this?", "you're not my guy. how'd you get this number?"];
  const GOOD = ["good day. great day. GREATEST day. scoot over.", "one line and i'm yours. ok, two. scoot over.", "you're in luck. i just re-upped."], BAD = ["i'm out. so now it's about you.", "you flushed it. i KNOW you flushed it.", "i found your hoodie. i was SO nice about it.", "you said \"fine\" in 2019. i've been thinking about it."];
  const MAD = ["WHERE'S MY BAG?", "are you a COP?", "i just want to talk!", "who's KAREN?", "my heart's going 140! KEEP UP!", "you left ME on read!", "that was my GOOD mirror!", "i'm not even high!", "i loved that couch!", "say something nice!"];
  const LOST = ["wait. do i know you?", "hang on. my nose is bleeding.", "what was i mad about?", "found it. it was in my sock. we're good."], DROVE = ["you're halfway there. i don't do brakes.", "halfway. i didn't blink once.", "i know a shortcut. knew one. it's a lawn."], BYE = ["see? we're good together.", "you owe me forty bucks. you know what for.", "ok i'm gonna go clean a stranger's house."];
  const said = {}, line = (k, l) => { let i; do i = Math.floor(Math.random() * l.length); while (l.length > 1 && i === said[k]); said[k] = i; return says(l[i]); };

  // job is the one they called about. mood: "" they haven't said, "soon" they're on the way, then "nice", "mean" or "who"
  let job = null, up = 0, wait = 0, mood = "", asked = 0, on = -1, legT = 0, wave = null, waveT = 0, ride = null, T = 0, off = 0, talk = 0, heat = 0, hits = 0, late = 0, lean = 0, way = null, wayT = 0;
  const veteran = () => Object.keys(SAVE.done).length > 0, kid = () => CREW.no(), quiet = () => S.state !== "play" || S.dead || S.busted || DEMO.on || STRESS.on, busy = () => S.enter || S.up || S.out || S.swim || BOOTH.on || env.cine;

  // ---------------------------------------------------------------- a good day
  // the drive you're on, if there's enough of it left to be worth it: the way there and how long it is
  function leg() {
    const m = MISSIONS.cur, t = MISSIONS.target; if (!m || !t || t.isPed || t.spec || !m.vital || car !== m.vital || busy() || car.air || D(car, t) < LONG * 0.6) return null;
    const way = HUD.findRoute(car.x, car.y, t.x, t.y); if (!way) return null; let L = 0; for (let i = 1; i < way.length; i++) L += Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]); return L < LONG ? null : { way, L };
  }
  const along = (way, d) => { for (let i = 1; i < way.length; i++) { const [ax, ay] = way[i - 1], [bx, by] = way[i], l = Math.hypot(bx - ax, by - ay); if (d <= l && l > 0.1) return { x: lerp(ax, bx, d / l), y: lerp(ay, by, d / l), a: Math.atan2(bx - ax, ay - by) }; d -= l; } return null; };
  // a spot on the way that's on a real street, in your lane, pointed right, with nothing in it
  function halfway({ way, L }) {
    for (const f of [0.5, 0.52, 0.47, 0.55, 0.44, 0.58, 0.41]) {
      const p = along(way, L * f); if (!p) continue; const q = snapToRoad(p.x, p.y, 12, 6); if (!q.r || Math.hypot(q.x - p.x, q.y - p.y) > 9) continue;
      const w = q.r.o ? 0 : q.r.w / 4, x = p.x + Math.cos(p.a) * w, y = p.y + Math.sin(p.a) * w; if (inWater(x, y) && !(q.z > 0.5) || BUMP.hits(car, x, y, p.a, 0.4)) continue; return { x, y, z: q.z || 0, a: p.a };
    }
    return null;
  }
  function drive() {
    const l = leg(), p = l && halfway(l); if (!p) return false; const v = car, sp = clamp(speed(v), 9, 32); for (let i = cars.length - 1; i >= 0; i--) if (cars[i] !== v && !cars[i].keep && D(cars[i], p) < 14) cars.splice(i, 1);
    MAIN.warp(p.x, p.y, 6); Object.assign(v, p, { vx: Math.sin(p.a) * sp, vy: -Math.cos(p.a) * sp, av: 0 }); Object.assign(player, { x: v.x, y: v.y, z: v.z }); camX = v.x; camY = v.y; MAIN.face(p.a); SFX.door(v.x, v.y);
    // they get out and wave. they're already on to something else
    bye(); const c = Math.cos(p.a), n = Math.sin(p.a), q = nearestRoad(p.x + n * 16, p.y - c * 16, 20, false, 6), e = q ? q.s.r.w / 2 + 1.5 : 5, x = p.x + n * 16 + c * e, y = p.y - c * 16 + n * e; if (!buildingAt(x, y) && !inWater(x, y) && p.z < 0.5) { wave = me({ x, y, z: groundAt(x, y, 0).z, a: p.a + Math.PI, crew: 1 }); wave.pose = 2; people.push(wave); waveT = 9; }
    HUD.toast(line("drove", DROVE), 4); return true;
  }
  function bye() { if (wave) gone(people, wave); wave = null; }

  // ---------------------------------------------------------------- a bad day
  // they come up the street behind you
  function hunt() {
    if (ride) return; const s = Math.sin(car.a), c = Math.cos(car.a); let at = null;
    for (const far of [60, 45, 80, 105]) for (const t of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, 3.1]) { if (at) break; const b = Math.cos(t) * far, o = Math.sin(t) * far;
      const q = snapToRoad(car.x - s * b + c * o, car.y + c * b + s * o, 40, 6); if (!q.r || D(q, car) < 28) continue; if (Math.sin(q.a) * (car.x - q.x) - Math.cos(q.a) * (car.y - q.y) < 0) q.a += Math.PI; const v = makeVehicle(RIDE, q.x, q.y, q.a, { z: q.z || 0 }); if (!BUMP.hits(v, q.x, q.y, q.a, 0.2) && !NPC.near(q.x, q.y, 5).length) { const w = clearLine(q.x, q.y, car.x, car.y) ? null : HUD.findRoute(q.x, q.y, car.x, car.y); if (!w || long(w) < far * 2) at = v; } }
    if (!at) return false; ride = Object.assign(at, { mode: "ex", ex: 1, keep: 1, driver: 1, lock: 0, color: PAINT, who: me(), hp: 190, armorK: 1, vx: Math.sin(at.a) * 12, vy: -Math.cos(at.a) * 12 }); cars.push(ride); T = rand(36, 50); off = 0; talk = 2.5; heat = 0; hits = 0; lean = 0; way = null; SFX.horn(ride, 0.8); return true;
  }
  // round the block, when they can't see you. looks up the way again every second
  const long = w => { let L = 0; for (let i = 1; i < w.length; i++) L += Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]); return L; };
  function hunted(v, dt) {
    if (!way || (wayT -= dt) < 0) { way = HUD.findRoute(v.x, v.y, car.x, car.y); wayT = 1; } if (!way || way.length < 2) return [car.x, car.y];
    let b = 1e9, at = 0, run = 0; for (let i = 1; i < way.length; i++) { const [ax, ay] = way[i - 1], [bx, by] = way[i], l = Math.hypot(bx - ax, by - ay) || 1, t = clamp(((v.x - ax) * (bx - ax) + (v.y - ay) * (by - ay)) / l / l, 0, 1), d = Math.hypot(ax + (bx - ax) * t - v.x, ay + (by - ay) * t - v.y); if (d < b - 0.1) { b = d; at = run + t * l; } run += l; }
    const p = along(way, at + 9 + Math.abs(v.speedF || 0) * 0.5); return p ? [p.x, p.y] : [car.x, car.y];
  }
  // done being mad. regular traffic from here
  function calm(why) { const v = ride; if (!v || off) return; off = 3.2; v.vx *= 0.5; v.vy *= 0.5; if (why && D(v, car) < 120) HUD.toast(why, 4); }
  function leave() { const v = ride; ride = null; if (!v) return; if (v === car || v.dead || !cars.includes(v)) { v.ex = v.keep = 0; return; } v.ex = v.keep = 0; v.mode = "free"; if (!NPC.rejoin(v) && NPC.hiddenSpot(v.x, v.y, 6)) gone(cars, v); }
  function chase(dt) {
    const v = ride; if (!cars.includes(v)) { ride = null; return; } if (v === car) { HUD.toast("you took the ex's car. that's how the last one ended.", 4); return leave(); } if (v.dead) { HUD.toast("the ex walked away from it. the ex always does.", 4); return leave(); } if (!v.driver) return leave();
    if (S.dead || S.busted) return leave(); const d = D(v, car); if (off) { GAME.drive(v, 0, 0, true, dt); if ((off -= dt) <= 0) leave(); return; }
    if ((T -= dt) < 0) return calm(line("lost", LOST)); if (d > 260) { HUD.chat("you lost the ex. again.", 3.5); return leave(); } if (kid()) return calm("");
    heat -= dt; const ps = speed(car), sp = v.speedF || 0, foot = car === player, see = d < 60 && Math.abs(v.z - car.z) < 3 && clearLine(v.x, v.y, car.x, car.y); let tx, ty, want;
    if (d < (car.len || 1) / 2 + v.len / 2 + 0.7 && (lean += dt) > 0.6) { lean = 0; again(); }      // no leaning on you down the whole street. back up and do it right
    if (see) { const lead = clamp(d / 32, 0, 1); tx = car.x + car.vx * lead; ty = car.y + car.vy * lead; want = heat > 0 ? Math.max(3, ps - 7) : foot ? 11 : ps + 8 + d * 0.25; way = null; } else { [tx, ty] = hunted(v, dt); want = Math.min(30, 9 + Math.hypot(tx - v.x, ty - v.y) * 0.75); }
    const da = angDiff(Math.atan2(tx - v.x, v.y - ty), v.a), ad = Math.abs(da); if (ad > 0.5) want = Math.min(want, 13); if (ad > 1.2) want = Math.min(want, 8);
    if (Math.abs(sp) < 1.2 && want > 4) v.stuckT = (v.stuckT || 0) + dt; else v.stuckT = Math.max(0, (v.stuckT || 0) - dt); if (v.stuckT > 1) { v.rev = 1.2; v.stuckT = 0; } let gas = clamp((want - sp) * 0.4, -1, 1), st = clamp(da * 2.3, -1, 1), hb = ad > 0.9 && sp > 13; if (v.rev > 0) { v.rev -= dt; gas = -1; st = -st; hb = false; } GAME.drive(v, gas, st, hb, dt);
    // it's all over the inside of that car. some of it gets out
    if (sp > 6 && (late -= dt) < 0) { late = 0.05; R3.puff({ x: v.x - Math.sin(v.a) * 2.3 + rand(-0.5, 0.5), y: v.y + Math.cos(v.a) * 2.3 + rand(-0.5, 0.5), z: (v.z || 0) + rand(0.6, 1.5), vx: v.vx * 0.3, vy: v.vy * 0.3, vz: 0.4, life: rand(0.5, 1), size: 0.24, grow: 0.9, r: 0.96, g: 0.98, b: 1, a: 0.6 }); }
    if ((talk -= dt) < 0 && d < 45) { talk = HUD.chat(line("mad", MAD), 2.6) ? rand(6, 9) : 1.5; if (Math.random() < 0.5) SFX.horn(v, 0.7); }
  }
  function again() { heat = 2; if (speed(car) < 8) { ride.rev = 1.4; ride.stuckT = 0; } }
  // a real hit costs you more than a fender bender, and then they back off a second and line up another one
  function hit(rel) { if (!ride || off || heat > 0 || rel < 3 || D(ride, car) > (car.len || 1) / 2 + ride.len / 2 + 1.5) return; again(); hits++; for (let i = 0; i < 14; i++) R3.puff({ x: ride.x + rand(-1, 1), y: ride.y + rand(-1, 1), z: (ride.z || 0) + rand(0.8, 1.6), vx: rand(-3, 3), vy: rand(-3, 3), vz: rand(0.5, 2), life: rand(0.6, 1.3), size: 0.3, grow: 1.1, r: 0.96, g: 0.98, b: 1, a: 0.6 }); lean = 0; if (car !== player) GAME.hurtCar(car, clamp(rel * 2.7, 14, 36), null, ride.x, ride.y); }
  GAME.on.crash.push(hit);

  // ---------------------------------------------------------------- the call
  function reset() { up = wait = 0; mood = ""; on = -1; legT = 0; }
  function take() {
    if (!(up > 0)) return false; if (MISSIONS.rolling()) { up = Math.max(up, 8); HUD.toast("stop first, then say yes", 2.5); return false; }
    up = 0; mood = "soon"; wait = 3; SFX.tick(); HUD.toast(says("on my way."), 2.8); return true;
  }
  function roll(k = Math.random()) { mood = k < NICE ? "nice" : k < NICE + MEAN ? "mean" : "who"; if (mood === "mean" && !hunt()) mood = "who"; HUD.toast(mood === "nice" ? line("good", GOOD) : mood === "mean" ? line("bad", BAD) : line("who", WHO), 4); legT = 2.5; }
  hooks.step.push(dt => {
    if (DEMO.on || STRESS.on) { if (ride) { gone(cars, ride); ride = null; } bye(); return; } if (ride) chase(dt); if (wave && ((waveT -= dt) < 0 || wave.down)) { if (!wave.down) { wave.pose = 0; wave.crew = 0; NPC.joinWalk(wave); if (!wave.walk) gone(people, wave); } wave = null; }
    const m = MISSIONS.cur; if (m !== job) { if (job && mood === "nice" && SAVE.done[job.d.id] && !quiet()) late = 0, HUD.chat(line("bye", BYE), 4); if (ride) T = Math.min(T, 4); reset(); job = m; if (m) m.ex = JOBS.has(m.d.id) && !SAVE.noex && veteran() && !kid() && (!asked || Math.random() < 0.5) ? 2 : 0; }
    if (!m || quiet()) { up = 0; return; }
    if (up > 0) { if ((up -= dt) <= 0) HUD.chat(says("fine. FINE."), 2.5); return; }
    if (m.ex > 0 && !mood) { if (m.vital && car === m.vital && !busy() && (m.ex -= dt) <= 0) { asked++; up = ASK; m.ex = 0; SFX.tick(); HUD.toast(says(pick(HI)), 5); } return; }
    if (mood === "soon") { if ((wait -= dt) <= 0) roll(); return; }
    if (mood !== "nice" || on === m.i) return; if ((legT -= dt) > 0) return; legT = 0.5; if (drive()) { on = m.i; legT = 2.5; }
  });

  // ---------------------------------------------------------------- when you're not on a job
  // they're at the snow cone trailer. they're just here for the snow. not that snow
  const as = (l = look()) => ({ mk: l, who: "ex", shirt: LOOKS.CLOTH[l.shirt], pants: LOOKS.CLOTH[l.pants], hair: LOOKS.HAIRS[l.dye], calm: 1, nose: nose() }), TRAILER = TRUCKS.KIND.find(k => k.cold), F = {
    as: as(), home: 1, name: "the ex", wait: 12, from: 9, to: 23, wait4: () => !SAVE.noex && !ride && !wave, spots: [{ n: "the snow cones", ...TRAILER.at(-5.1, 4), a: TRAILER.out + 0.35 }],
    kid: [["i'm not mad at you, kid.", "i'm not mad at anybody. it's a good day."], ["get a snow cone. get a blue one."]],
    bits: [
      ["oh my god. HI.", "...who are you?"],
      ["i'm just here for the snow.", "he keeps giving me ice. i said the OTHER snow."],
      ["do i have something on my nose?", "no i don't."],
      ["it's powdered sugar.", "no. there's no donut."],
      ["it's allergies.", "i'm allergic to running out."],
      ["i quit.", "that was at lunch."],
      ["can you break a hundred?", "never mind. it's already rolled up."],
      ["i haven't slept since thursday.", "i've got nine business ideas."],
      ["feel my heart.", "that's the slow part."],
      ["i cleaned your whole house last night.", "you don't have a blue couch? then whose was it."],
      ["it's a beanie. i run cold.", "it's 97. i KNOW it's 97. why am i sweating."],
      ["i'm not mad anymore.", "ok, i'm mad again."],
      ["next time you're working, i'll call.", "you don't have to pick up. you should."],
      ["you're talking really slow.", "no, YOU are."],
      ["you look good.", "i take it back. it's wearing off."],
    ],
  };
  FANS.add("ex", F);
  // you switched who you are, so somebody else is your ex now
  let who = SAVE.me, how = SAVE.look; hooks.step.push(() => { if (who === SAVE.me && how === SAVE.look) return; who = SAVE.me; how = SAVE.look; F.as = as(); if (F.p) gone(people, F.p); F.p = F.s = F.play = null; });
  // the switch in the pause menu. block them in the middle of something and they quit right there
  function block(no) { if (no) SAVE.noex = 1; else delete SAVE.noex; save(); word(); if (!no) return; up = 0; if (MISSIONS.cur) MISSIONS.cur.ex = 0; if (mood) mood = "who"; calm(""); if (F.p) F.play = null; }
  const word = () => { $("o-ex").textContent = SAVE.noex ? "blocked" : "can call"; }; $("o-ex").onclick = () => block(!SAVE.noex); word();

  return { JOBS, HIM, HER, look, F, block, take, roll, hunt, drive, leg, get ride() { return ride; }, get wave() { return wave; }, get mood() { return mood; }, get hits() { return hits; }, get on() { return up > 0 && !quiet() && !!MISSIONS.cur; }, get line() { return this.on ? (MISSIONS.rolling() ? "stop to let the ex help" : "let the ex help. it's a risk") : ""; } };
})();
