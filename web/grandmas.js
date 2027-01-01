// the wrong house. three grandmas ring somebody's doorbell, walk right in, find out it's not the house they wanted, hustle back out and say sorry to the camera.
// it really happened around here and a few million people watched it. these three are made up, so is every house and every word. nobody's name is in here, and the joke's never on them. they're the coolest people in town.
// you see it from the car, and you see it on the doorbell's camera (`film` and `show`, render3d.js calls both). then it goes viral. front doors come from `b.door` in builds.js.
// nothing needs this while the game's loading, so main.js gets it once the title's up. ask for window.GRANS?. from anywhere else.
"use strict";
window.GRANS = (() => {
  const S = GAME.S, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), W = 320, H = 200, FIRST = 80, AGAIN = [720, 1080], SKIP = 864e5, START = 72, KEEPOUT = 110;      // seconds till the first one and between them, how long it's gone for when you say no thanks (a real day), how close you are when they go for it, and how far from anybody's real house
  // ring: on the way in. in: from inside. out: on the way out. sorry: to the camera. post: what whoever lives there wrote. the first one's always first
  const BITS = [
    { ring: "yoo hoo! it's us!", in: "...whose couch is this?", out: "wrong house. WRONG HOUSE.", sorry: ["we are SO sorry.", "you have a lovely home."], post: "whose grandmas are these" },
    { ring: "she said just come on in.", in: "that is not her dog.", out: "go. go go go.", sorry: ["we petted your dog.", "he's a good boy. sorry."], post: "three grandmas broke in and petted my dog" },
    { ring: "oh, it smells good in there.", in: "this isn't her gumbo.", out: "it's BETTER than her gumbo. move.", sorry: ["wrong house, baby. sorry.", "give that gumbo ten more minutes."], post: "they were right about the gumbo" },
    { ring: "did anybody bring the dip?", in: "sir. SIR.", out: "eyes down, ladies. eyes DOWN.", sorry: ["tell him we're sorry.", "tell him nice towel."], post: "my husband won't come out of the bathroom" },
    { ring: "i've been here a hundred times.", in: "she moved the tv. she moved the WALL.", out: "i've never been here in my life.", sorry: ["we're at the wrong house.", "we did your dishes real quick."], post: "whoever they are, they can come back" },
    { ring: "shoes off, she's got carpet.", in: "this is tile.", out: "get your shoes. get your SHOES.", sorry: ["so sorry about that.", "one of those shoes might still be in there."], post: "found a size 7. it's a nice shoe" },
    { ring: "everybody act surprised.", in: "SURPRISE! ...who are you?", out: "keep the cake. KEEP THE CAKE.", sorry: ["it's not your birthday, is it.", "well. happy birthday."], post: "it was not my birthday. great cake" },
  ];
  const TOP = ["let them back in", "that's my nana. she's fine", "they can break into my house", "i'd have made coffee", "protect them at all costs", "the one in the back knew"];
  // standing around after, or before
  const TALK = [["it's the NEXT one.", "it's always the next one."], ["you said left.", "i said left at the LAST one."], ["nobody saw that.", "there was a camera.", "nobody IMPORTANT saw that."], ["my granddaughter says we're viral.", "well i feel fine."], ["four million people.", "and i wore THIS."], ["who's driving?", "nobody's driving. we walked."]];

  // ---------------------------------------------------------------- the three of them
  const I = (l, n) => l.findIndex(q => q.n === n), old = o => LOOKS.read(LOOKS.code({ ...LOOKS.read(LOOKS.START), body: I(LOOKS.BODY, o.b), skin: o.skin, hair: I(LOOKS.HAIR, o.hair), dye: o.dye, eyes: o.eyes, shirt: o.shirt, pants: o.pants, build: o.build, tall: o.tall }));
  const WHO = [old({ b: "skirt", skin: 2, hair: "what they came with", dye: 10, eyes: 0, shirt: 10, pants: 11, build: 0, tall: 1 }), old({ b: "oldsunday", skin: 7, hair: "bun", dye: 9, eyes: 2, shirt: 14, pants: 14, build: 4, tall: 1 }), old({ b: "oldtrack", skin: 1, hair: "curls", dye: 10, eyes: 1, shirt: 15, pants: 2, build: 2, tall: 1 })];
  const t0 = () => U.uT.value, hands = (p, a, K, w) => BALLIN.pose(p, a, K, p.off || p.down ? null : w);
  const BEND = {
    ring: (p, a, set, aim, K) => hands(p, a, K, { q: 10, R: { p: [-0.07, 1.26 + Math.max(0, Math.sin(t0() * 9)) * 0.02, 0.5], n: [0, -1, 0], f: [0, 0.05, 1], q: 12, curl: 0.7 } }),
    sorry: (p, a, set, aim, K) => { const w = Math.sin(t0() * 5) * 0.015; hands(p, a, K, { q: 9, lean: 0.16, R: { p: [-0.035, 1.17 + w, 0.33], n: [1, 0, 0], f: [0, 1, 0.25], q: 11, e: [-1, -0.6, 0] }, L: { p: [0.035, 1.17 + w, 0.33], n: [-1, 0, 0], f: [0, 1, 0.25], q: 11, e: [1, -0.6, 0] } }); },
    wave: (p, a, set, aim, K) => { const w = Math.sin(t0() * 8 + p.speed * 9); hands(p, a, K, { q: 9, R: { p: [-0.36 - w * 0.06, 1.62, 0.2], n: [0, 0, 1], f: [-w * 0.4, 1, 0], q: 13, e: [-1, -0.5, 0] } }); },
  };

  // ---------------------------------------------------------------- the front door. u is along the wall from the middle of the door, d is how far out from it
  const at = (o, u, d) => ({ x: o.x + o.ux * u + o.nx * d, y: o.y + o.uy * u + o.ny * d }), face = (p, q) => Math.atan2(q.x - p.x, p.y - q.y);
  const LEFT = o => [-0.7, clamp(o.d - 0.45, 1.6, 2)], RIGHT = o => [1.2, clamp(o.d - 0.4, 1.65, 2.1)];      // where the other two stand, so the camera gets all three
  let group = null, slab = null; const HINGE = -0.47, TALL_ = 2.04;
  function room() {      // what's behind it, from the porch. somebody's hall, somebody's lamp, somebody's recliner
    const c = document.createElement("canvas"), g = c.getContext("2d"), r = (k, x, y, w, h) => { g.fillStyle = k; g.fillRect(x, y, w, h); }; c.width = 128; c.height = 256;
    r("#6b5238", 0, 0, 128, 256); r("#8d7150", 26, 30, 76, 160); g.fillStyle = "#3f2b1b"; g.beginPath(); g.moveTo(0, 256); g.lineTo(26, 190); g.lineTo(102, 190); g.lineTo(128, 256); g.fill(); g.fillStyle = "#4b3a2a"; g.beginPath(); g.moveTo(0, 0); g.lineTo(26, 30); g.lineTo(102, 30); g.lineTo(128, 0); g.fill();
    r("#2c2018", 36, 60, 24, 30); r("#b9a27c", 39, 63, 18, 24); r("#7a2f25", 58, 150, 38, 46); r("#8d3a2e", 62, 128, 30, 40); r("#61241c", 54, 158, 8, 34); r("#61241c", 92, 158, 8, 34); r("#30261c", 34, 122, 3, 68);
    const l = g.createRadialGradient(36, 116, 2, 36, 116, 60); l.addColorStop(0, "rgba(255,226,160,.95)"); l.addColorStop(1, "rgba(255,200,120,0)"); g.fillStyle = l; g.fillRect(0, 40, 128, 150); r("#ffe9bd", 27, 108, 18, 15); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function build() {
    const box = (w, h, d, m, x, y, z) => { const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); e.position.set(x, y, z); return e; }, mat = o => patch(new THREE.MeshStandardMaterial({ roughness: 0.6, ...o }), {}), hall = room();
    group = new THREE.Group(); const open = new THREE.Mesh(new THREE.PlaneGeometry(0.95, TALL_), mat({ map: hall, emissive: 0xffffff, emissiveMap: hall, emissiveIntensity: 0.35, roughness: 1 })); open.position.set(0, TALL_ / 2, 0.075); open.name = "hall"; group.add(open);
    const paint = mat({}), brass = mat({ color: 0xb98a3a, metalness: 0.6, roughness: 0.35 }); slab = new THREE.Group(); slab.position.set(HINGE, 0, 0.082); slab.add(box(0.94, TALL_, 0.01, paint, 0.47, TALL_ / 2, 0)); for (const x of [0.26, 0.68]) for (const [y, h] of [[0.5, 0.62], [1.42, 0.86]]) slab.add(box(0.29, h, 0.012, paint, x, y, 0.008)); slab.add(box(0.05, 0.05, 0.06, brass, 0.85, 1, 0.03)); slab.paint = paint; group.add(slab);
    const bell = new THREE.Group(); bell.add(box(0.07, 0.17, 0.03, mat({ color: 0x15161a }), 0, 0, 0.015)); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 6, 18), new THREE.MeshBasicMaterial({ color: 0x3fc4ff })); ring.position.set(0, -0.04, 0.031); bell.add(ring); bell.add(box(0.026, 0.026, 0.01, mat({ color: 0x050608, roughness: 0.1 }), 0, 0.045, 0.03)); bell.position.set(0.78, 1.2, 0.05); bell.name = "bell"; group.add(bell);
    group.traverse(m => { m.castShadow = false; m.receiveShadow = m.isMesh; });
  }
  function hang(o) { if (!group) build(); group.position.set(o.x, o.z, o.y); group.rotation.set(0, Math.atan2(o.nx, o.ny), 0); slab.paint.color.setRGB(...o.c); swing(0); R3.scene.add(group); }
  // it opens into the house. there's no inside to open into, so it gets skinnier like it would from out here
  function swing(k) { const e = k * k * (3 - 2 * k); slab.scale.x = Math.max(0.06, Math.cos(e * 1.5)); slab.visible = k > 0.001; group.getObjectByName("hall").visible = k > 0.001; }

  // ---------------------------------------------------------------- which house
  const off = q => HOMES.LABELS.some(l => Math.hypot(l[1] - q.x, l[2] - q.y) < KEEPOUT);
  function curb(o) {      // how far out there's a front yard with nothing in it
    let d = o.d + 1.2; for (; d < o.d + 9; d += 0.5) { const q = at(o, 0, d), r = nearestRoad(q.x, q.y, 30, false, 8); if (buildingAt(q.x, q.y) || r && r.d < r.s.r.w / 2 + 1) break; } d -= 0.5;
    if (d < o.d + 2.6) return 0; for (const u of [-0.9, 0.9]) for (let e = 0.7; e <= d; e += 0.6) { const q = at(o, u, e); if (buildingAt(q.x, q.y) || sinksAt(q.x, q.y, 0) || BUMP.near(q.x, q.y, 0.2).some(b => b.solid && Math.hypot(b.x - q.x, b.y - q.y) < 0.5)) return 0; } return d;
  }
  // the front door you're about to drive by: ahead of you, close to the way you're going, and either far enough off or out of sight, so nobody sees them turn up
  function find() {
    const l = [], v = Math.hypot(car.vx, car.vy), fx = v > 3 ? car.vx / v : 0, fy = v > 3 ? car.vy / v : 0; for (const c of WORLD.near(car.x, car.y, 170)) for (const b of c.blds || []) {
      const o = b.door, d = o && D(o, car); if (!o || d < 34 || d > 170 || off(o) || !NPC.farSpot(o.x, o.y, 4)) continue; const dx = o.x - car.x, dy = o.y - car.y, go = dx * fx + dy * fy, side = Math.abs(dx * fy - dy * fx); if (v > 3 ? go < 30 || side > 55 : (dx * o.nx + dy * o.ny) / d > -0.1) continue; l.push([v > 3 ? side + go * 0.3 : d, o]); }
    for (const [, o] of l.sort((a, b) => a[0] - b[0]).slice(0, 16)) { const L = curb(o), q = L && at(o, 0, L); if (L && NPC.farSpot(q.x, q.y, 3) && nearestRoad(q.x, q.y, 20, false, 9)) return { o, L }; } return null;
  }

  // ---------------------------------------------------------------- how it goes
  let g = null, next = FIRST, lookT = 0, bag = [], times = 0, talk = null, rest = 0;
  const quiet = () => S.state !== "play" || S.dead || S.busted || DEMO.on || STRESS.on || env.cine || env.flood > 0.1, busy = () => quiet() || S.stars || MISSIONS.cur || BOOTH.on || PICK.on || INK.on || POOL.on || HOOPS.on || RANGE.on || LUMBER.on || GAME.shop || HUD.mapOpen;
  const up = n => { const e = document.getElementById(n); return !!e && e.getBoundingClientRect().width > 0; };      // one thing asking at a time
  const send = (p, l, pace) => { p.way = l; p.home = [l[0].x, l[0].y]; p.pace = pace; p.slip = 1; }, there = p => !p.way.length;
  function put({ o, L }) {
    const spot = [[0, L], [-0.85, L - 0.5], [0.8, L - 0.7]].map(([u, d]) => at(o, u, d)), mid = at(o, 0, L - 0.4); hang(o);
    const ps = spot.map((q, i) => { const p = makePerson(q.x, q.y, { job: "stand", oils: "gran", safe: 1, calm: 1, z: 0, a: face(q, mid) }); LOOKS.dress(p, WHO[i]); p.look = p.a; p.home = [q.x, q.y]; p.was = p.hp; p.way = []; people.push(p); return p; });
    if (!bag.length) { bag = BITS.slice(1).map(b => [Math.random(), b]).sort((a, b) => a[0] - b[0]).map(b => b[1]); if (!times) bag.push(BITS[0]); } g = { o, L, ps, spot, bit: bag.pop(), st: "wait", t: 0, door: 0, to: 0, live: 0 }; talk = null; rest = 0; return g;
  }
  function drop() { if (!g) return; for (const p of g.ps) { const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); } R3.scene.remove(group); g = null; close(); }
  // the two buttons under the doorbell. go puts you out front with the whole thing starting over, so you never get there late. no is no grandmas for a day, and it remembers if you close the game
  const KEY = "gtb-grans"; let off_ = 0; try { off_ = +localStorage.getItem(KEY) || 0; } catch (e) {}
  const skip = () => Date.now() - off_ < SKIP && Date.now() >= off_, asking = () => !!g && on && !box.hidden && !g.came && !busy();
  function visit() {
    if (!asking()) return false; const { o, ps, spot, L } = g, q = at(o, 0, L + 3), m = at(o, 0, L - 0.4); if (!MAIN.jump(q.x, q.y, 9)) return false; close();
    ps.forEach((p, i) => { Object.assign(p, { x: spot[i].x, y: spot[i].y, vx: 0, vy: 0, hidden: false, bend: 0, way: [], wait: 0, slip: 0, spook: 0, home: [spot[i].x, spot[i].y], look: face(spot[i], m) }); p.a = p.look; if (!people.includes(p)) people.push(p); });
    Object.assign(g, { door: 0, to: 0, live: 0, rung: 0, said: 0, n: 0, near: 0, came: 1, hold: 1.2 }); swing(0); talk = null; go("wait"); if (car === player) MAIN.face(face(car, o)); else { MAIN.face(car.a); look.yaw = angDiff(face(car, o), car.a); look.t = 0; }      // like you turned to look. drive off and it swings back behind you
    HUD.toast("just watch. they think it's the right house.", 5); return true;
  }
  function nope() { if (!asking()) return false; close(); off_ = Date.now(); try { localStorage.setItem(KEY, off_); } catch (e) {} HUD.toast("ok. no grandmas till tomorrow.", 3); return true; }
  const go = st => { g.st = st; g.t = 0; }, home = pace => g.ps.forEach((p, i) => { p.bend = 0; send(p, [at(g.o, [0.1, -0.5, 0.5][i], g.o.d + 1), g.spot[i]], pace); });
  function scatter() { for (const p of g.ps) { if (p.hidden) { p.hidden = false; Object.assign(p, at(g.o, 0, 0.6)); } p.slip = 0; p.bend = 0; p.way = []; } g.ps.forEach((p, i) => { p.home = [g.spot[i].x, g.spot[i].y]; }); g.to = 0; close(); go("after"); }      // a car, a gun, whatever it was. they run, then they walk back to the sidewalk
  function play(dt) {
    const { o, ps, bit } = g, [a, b, c] = ps, bell = at(o, 0.78, 0), done = ps.every(there) || g.t > 14; g.t += dt; const was = g.door; g.door = clamp(g.door + Math.sign(g.to - g.door) * dt * 3, 0, 1); if (g.door !== was) swing(Math.abs(g.door - g.to) < 0.01 ? g.door = g.to : g.door);
    if (g.st !== "wait" && g.st !== "after" && ps.some(p => p.spook > 0 || p.down || !people.includes(p))) return scatter();
    for (const p of ps) if (p.way.length && Math.hypot(p.way[0].x - p.x, p.way[0].y - p.y) < 0.4) { p.way.shift(); if (p.way.length) p.home = [p.way[0].x, p.way[0].y]; }
    if (g.st === "wait") { if (D(o, car) < 130) for (const p of ps) if (!people.includes(p)) people.push(p);      // npc.js sends people home when you're far off. these three were only waiting on you
      if ((g.hold = (g.hold || 0) - dt) < 0 && D(o, car) < START && !busy() && (g.came || !NUDGE.line && !up("fwb"))) { times++; const y = o.d + 1; send(a, [at(o, 0.1, y), at(o, 0.42, 0.95)], 1.6); send(b, [at(o, -0.1, y + 0.5), at(o, ...LEFT(o))], 1.5); send(c, [at(o, 0.1, y + 1), at(o, ...RIGHT(o))], 1.4); a.look = face(at(o, 0.42, 0.95), bell); b.look = c.look = face(o, at(o, 0, -1)); go("go"); } }
    else if (g.st === "go") { if (!g.live && D(a, o) < o.d + 2.4) roll(); if (done) { a.bend = BEND.ring; go("ring"); say(bit.ring); } }
    else if (g.st === "ring") { if (g.t > 0.45 && !g.rung) { g.rung = 1; SFX.chime(o.x, o.y, 76); } if (g.t > 1 && g.rung === 1) { g.rung = 2; SFX.chime(o.x, o.y, 72); } if (g.t > 2.2) { a.bend = 0; g.to = 1; SFX.door(o.x, o.y); go("in"); [a, b, c].forEach((p, i) => { p.wait = 0.35 + i * 0.75; }); } }
    else if (g.st === "in") {
      for (const p of ps) { if (p.wait > 0 && (p.wait -= dt) <= 0) send(p, [at(o, 0, 0.7), at(o, 0, -0.75)], 1.5); if (!(p.wait > 0) && there(p)) p.hidden = true; }
      if (ps.every(p => p.hidden) || g.t > 9) { for (const p of ps) p.hidden = true; go("lost"); }
    } else if (g.st === "lost") { if (g.t > 0.7 && !g.said) { g.said = 1; say(bit.in); } if (g.t > 3.1) { go("out"); say(bit.out); [c, b, a].forEach((p, i) => { p.wait = 0.05 + i * 0.5; }); } }
    else if (g.st === "out") {
      for (const p of ps) if (p.wait > 0 && (p.wait -= dt) <= 0) { const i = ps.indexOf(p); Object.assign(p, at(o, 0, -0.45)); p.hidden = false; p.a = Math.atan2(o.nx, -o.ny); send(p, i ? [at(o, 0, 0.9), at(o, ...(i === 1 ? LEFT : RIGHT)(o))] : [at(o, 0, 0.9), at(o, 0.46, 1.15)], 2.7); p.look = face(p.way[1], bell); }
      if (ps.every(p => !(p.wait > 0)) && done) { g.to = 0; SFX.door(o.x, o.y); a.bend = BEND.sorry; b.bend = c.bend = BEND.wave; g.n = 0; go("sorry"); say(bit.sorry[0]); }
    } else if (g.st === "sorry") { if (g.t > 2.3 && !g.n) { g.n = 1; say(bit.sorry[1]); } if (g.t > 5) { frozen = 1; home(1.7); go("leave"); } }
    else if (g.st === "leave") { if (g.t > 1.4 && g.live) viral(); if (done) { const m = at(o, 0, g.L - 0.4); ps.forEach((p, i) => { p.way = []; p.look = face(g.spot[i], m); p.slip = 0; }); go("after"); } }
    if (g.st === "wait" || g.st === "after") {
      if (g.st === "after") for (const p of ps) p.slip = !(p.spook > 0);      // the way back goes through the porch rail if it has to
      gab(dt); const far = D(o, car); if ((g.st === "after" && g.t > 25 || far > 190 || g.t > 150 || g.st === "wait" && g.t > 3 && far > (g.near = Math.min(g.near || 999, far)) + 15) && NPC.farSpot(a.x, a.y, 3) && far > 60) { next = g.st === "after" ? rand(...AGAIN) : 4; drop(); }
    }
  }
  function gab(dt) {
    const p = g.ps[0], near = D(p, car) < (car === player ? 8 : 13) && Math.hypot(car.vx, car.vy) < 7 && !busy() && !g.ps.some(q => q.off); rest -= dt; if (!near) { talk = null; return; } if (!talk) { if (rest <= 0 && !POPS.few() && g.st === "after") talk = { l: TALK[(g.said_ = (g.said_ ?? Math.random() * TALK.length | 0) + 1) % TALK.length], i: 0, t: 0 }; return; }
    if ((talk.t -= dt) > 0) return; if (talk.i >= talk.l.length) { talk = null; rest = 9; return; } const q = talk.l[talk.i], long = 1.7 + q.length * 0.045; if (HUD.chat(`"${q}"`, long + 0.3)) { talk.i++; talk.t = long; }
  }

  // ---------------------------------------------------------------- the doorbell's camera. a little window with what it sees, then the post
  const css = document.createElement("style"); css.textContent = `#dingus { position: absolute; z-index: 6; width: 262px; pointer-events: none; font-size: 14px; line-height: 1.15; color: #fff; border-radius: 9px; overflow: hidden; box-shadow: 0 0 0 2px rgba(10,12,18,.9), 0 5px 18px rgba(0,0,0,.5); animation: post .25s; } #dingus[hidden] { display: none; } #dingus > b { display: flex; justify-content: space-between; background: rgba(10,12,18,.92); padding: 4px 9px; font-weight: 700; } #dingus > b i { font-style: normal; color: #ff5a4d; } #dingus.post > b i { color: #8dbaff; } #dingus > div { position: relative; aspect-ratio: ${W} / ${H}; } #dingus p { margin: 0; background: rgba(10,12,18,.92); padding: 5px 9px 6px; min-height: 2.3em; display: flex; align-items: center; text-wrap: balance; } #dingus u { position: absolute; right: 7px; bottom: 5px; text-decoration: none; font-weight: 800; font-size: 19px; text-shadow: 0 1px 4px #000, 0 0 2px #000; } #dingus s { position: absolute; left: 8px; top: 5px; text-decoration: none; font-size: .86em; opacity: .85; text-shadow: 0 1px 3px #000; } #dingus nav { display: flex; gap: 6px; padding: 2px 7px 7px; background: rgba(10,12,18,.92); } #dingus nav[hidden] { display: none; } #dingus button { flex: 1; white-space: pre-wrap; pointer-events: auto; touch-action: none; min-height: 34px; padding: 3px 4px; border-radius: 5px; font-size: 15px; font-weight: 800; line-height: 1.05; text-shadow: none; } #dingus button:first-child, #dingus button:first-child:hover { background: rgb(255,176,58); color: #17120a; } #dingus button:last-child, #dingus button:last-child:hover { background: #3a3f4b; color: #fff; } body.touch #dingus { width: min(206px, 54vw); font-size: 13px; } body.touch #dingus.came { width: min(168px, 42vw); } body.touch #dingus button { min-height: 44px; font-size: 16px; } body.touch #dingus u { font-size: 16px; } @media (max-height: 500px) { body.touch #dingus.ask:not([hidden]) { width: 300px; display: grid; grid-template-columns: 138px 1fr; } body.touch #dingus.ask > b { grid-column: 1 / -1; } body.touch #dingus.ask > div { grid-row: 2 / 4; align-self: start; } body.touch #dingus.ask p { min-height: 0; padding: 2px 8px; } body.touch #dingus.ask nav { padding: 2px 5px 5px; } body.touch #dingus.ask button { font-size: 15px; } }`; document.head.append(css);
  const box = document.createElement("div"); box.id = "dingus"; box.hidden = true; box.innerHTML = "<b><span></span><i></i></b><div><s>dingus doorbell</s><u></u></div><p></p><nav><button type=\"button\"></button><button type=\"button\"></button></nav>"; document.getElementById("hud").append(box); const [who, tag, hole, num, line, nav, yes, no] = ["b span", "b i", "div", "u", "p", "nav", "button", "button:last-child"].map(q => box.querySelector(q));
  let cam = null, rt = null, view = null, quad = null, on = false, frozen = 0, shotT = 0, placeT = 0, post = null; const say = t => { line.textContent = t ? `"${t}"` : ""; };
  function roll() { g.live = 1; if (POPS.few()) return; const o = g.o; on = true; frozen = 0; shotT = 0; placeT = 0; post = null; box.classList.remove("post"); box.classList.toggle("came", !!g.came); who.textContent = "grandmas, wrong house"; tag.textContent = "\u25cf live"; num.textContent = ""; line.textContent = "they think it's their friend's house"; upT = 0; SFX.pickup();
    if (!cam) cam = new THREE.PerspectiveCamera(86, W / H, 0.06, 260); const p = at(o, 0.78, 0.13), q = at(o, 0.3, 3); cam.position.set(p.x, o.z + 1.26, p.y); cam.up.set(0, 1, 0); cam.lookAt(q.x, o.z + 1.08, q.y); cam.updateMatrixWorld(); if (!rt) rt = new THREE.WebGLRenderTarget(W * 1.5, H * 1.5, { type: THREE.HalfFloatType }); }
  let upT = 0; const key = () => touch.on && !pad.on ? ["", ""] : pad.on ? [NUDGE.line ? "" : "d-pad up  ", "hold right  "] : [NUDGE.line ? "" : "t  ", "n  "];
  function ask(dt) { upT += dt; const a = asking(); nav.hidden = !a; box.classList.toggle("ask", a); const k = key(), l = [k[0] + "go see it", k[1] + "no thanks"]; [yes, no].forEach((b, i) => { if (b.textContent !== l[i]) b.textContent = l[i]; }); }
  for (const [b, f] of [[yes, visit], [no, nope]]) { b.onpointerdown = e => e.stopPropagation(); b.onpointerup = e => { e.stopPropagation(); if (upT > 0.4) f(); }; }      // not click: with a thumb already on the stick a phone never sends one
  press.push(c => { if (/^(KeyN|PadRightHold)$/.test(c) && S.state === "play" && !HUD.mapOpen) nope(); });      // go see it is t and d-pad up, main.js asks for that
  function close() { on = false; post = null; box.hidden = true; if (rt) { rt.dispose(); rt = null; } }
  function viral() { g.live = 0; if (!on) return; frozen = 1; post = { t: 0 }; box.classList.add("post"); who.textContent = "the homeowner"; tag.textContent = "posted this"; line.textContent = g.bit.post; }
  const views = n => n < 1000 ? n + " views" : n < 1e6 ? (n / 1000).toFixed(n < 1e4 ? 1 : 0) + "k views" : (n / 1e6).toFixed(2) + " million views";
  // wherever it covers the least. same list of things to stay off that the popups use
  function place() {
    const l = POPS.walls("dingus"); for (const n of ["low", "fwb", "fwt"]) { const e = document.getElementById(n), r = e && e.getBoundingClientRect(); if (r && r.width) l.push([r.left, r.top, r.right, r.bottom, 60]); } const o = g.o; if (!nav.hidden) { const r = document.getElementById("tzone").getBoundingClientRect(); if (r.width) l.push([r.left, r.top, r.right, r.bottom, 8]); }      // buttons stay out from under your steering thumb
    if (g.came) { const c = [[-3, 0], [3, 0], [-3, 2.6], [3, 2.6]].map(([u, z]) => { const q = at(o, u, 1); return R3.project(q.x, q.y, o.z + z); }); if (c.every(q => q[2])) { const x = c.map(q => q[0]), y = c.map(q => q[1]); l.push([Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y), 60]); } }      // you came to see the door, so it stays off the door
    const w = box.offsetWidth, h = box.offsetHeight, cost = (x, y) => POPS.over([x, y, x + w, y + h], l) + (innerWidth - x - w) / innerWidth * 0.8 + y / innerHeight * 0.4; const old_ = place.at ? cost(...place.at) : 1e9; let best = null;
    for (let y = 8; y + h < innerHeight - 8; y += 12) for (let x = innerWidth - w - 10; x > 8; x -= 14) { const n = cost(x, y); if (!best || n < best[0]) best = [n, x, y]; } if (best && best[0] < old_ - 4) place.at = [best[1], best[2]]; if (place.at) { box.style.left = place.at[0] + "px"; box.style.top = place.at[1] + "px"; }
  }
  function screen(dt) {
    if (!on) return; if (busy()) return close(); if (box.hidden) { box.hidden = false; place.at = null; } ask(dt); if ((placeT -= dt) < 0) { placeT = 0.5; place(); } if (!post) return;
    post.t += dt; const k = clamp((post.t - 0.6) / 3.4, 0, 1); num.textContent = views(Math.round(4.09e6 ** k)); if (post.t > 4.6 && !post.top) { post.top = 1; line.textContent = `top comment: "${pick(TOP)}"`; } if (post.t > 8.5) close();
  }
  // render3d.js calls these two. ten pictures a second, like a real one, and five on a phone that's turned down
  function film(peek) { if (!on || frozen || box.hidden) return; const now = performance.now(), gap = R3.quality.px >= 0.75 ? 95 : 190; if (now - shotT < gap) return; shotT = now; group.getObjectByName("bell").visible = false; peek(cam, rt); group.getObjectByName("bell").visible = true; if (frozen < 0) frozen = 1; }
  function show(renderer, m) {
    if (!on || box.hidden || !rt || !shotT) return;
    if (!quad) {      // a bent sheet, so it bulges like a doorbell does
      const N = 14, q = new THREE.PlaneGeometry(2, 2, N, N), p = q.attributes.position, uv = q.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), k = (1 + 0.34 * (x * x + y * y)) / 1.68; uv.setXY(i, 0.5 + x * k / 2, 0.5 + y * k / 2); } quad = new THREE.Mesh(q, m); quad.frustumCulled = false; view = new THREE.Scene(); view.add(quad); view.eye = new THREE.Camera();
    }
    const r = hole.getBoundingClientRect(), u = m.uniforms, keep = ["tA", "tO", "uOcc", "uBloom", "uVig", "uGrain", "uSat", "uExp", "uHurt", "uGrey"].map(n => [n, u[n].value]), ray = u.uRay.value.toArray(), auto = renderer.autoClear;
    Object.assign(u.tA, { value: rt.texture }); u.tO.value = null; u.uOcc.value = u.uBloom.value = u.uHurt.value = u.uGrey.value = 0; u.uRay.value.set(0, 0, 0); u.uVig.value = 0.9; u.uGrain.value = 0.07; u.uSat.value = 0.8; u.uExp.value *= g && g.o.d > 1.5 ? 1.7 : 1.15;      // looking out from under a porch it lets in more light
   
    renderer.setRenderTarget(null); renderer.autoClear = false; renderer.setViewport(r.left, innerHeight - r.bottom, r.width, r.height); renderer.render(view, view.eye); renderer.setViewport(0, 0, innerWidth, innerHeight); renderer.autoClear = auto; for (const [n, v] of keep) u[n].value = v; u.uRay.value.set(...ray);
  }

  hooks.step.push(dt => {
    if (g && (DEMO.on || STRESS.on)) return drop(); if (DEMO.on || STRESS.on) return; if (g) { play(dt); screen(dt); return; } if (busy() || skip()) return; next -= dt;
    if (next < 0 && (lookT -= dt) < 0) { lookT = 1.5; if (env.hour > 7.5 && env.hour < 20.5 && !(env.rain > 0.3)) { const q = find(); if (q) put(q); } }
  });
  // soon() is for checks and pictures: the closest front door that works, right now
  return { film, show, find, put, drop, BITS, TALK, TOP, WHO, get g() { return g; }, get on() { return on; }, get cam() { return cam; }, visit, nope, get line() { return asking() && !NUDGE.line; }, soon() { next = off_ = 0; lookT = 0; } };
})();
