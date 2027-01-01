// lights out power & light. knock down a power pole and the street lights around it quit, then the on call crew shows up in a bucket truck to stand it back up.
// they had plans. every pole makes them madder, and after enough of them they quit caring about poles and come after you (rage.js does the chasing).
// the driving there and the walking around is the ambulance's (rescue.js). nobody needs this while the game's loading, so main.js gets it once the title's up.
// no real power company on any of it, keep it like that. README, "the power company"
"use strict";
const LINEMEN = window.LINEMEN = (() => {
  const S = GAME.S, P = PART, NAME = "lights out power & light", D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), R = () => window.RESCUE;
  const FED_UP = 4, FORGET = 75, DARK = 85, FAR = 260, MOST = 8;      // how many poles till they come for you, seconds till they forget about one, how far the lights go out, how far off somebody else fixes it, how many they'll keep track of

  const CALL = ["you knocked the power out. lights out power & light's been called.", "that's two poles. somebody's putting their boots back on.", "that's three poles. they know what you drive now."];
  const YELL = [
    ["\"i'd been home eleven minutes.\"", "\"it was a POLE. it was standing STILL.\"", "\"on call, they said. nothing ever happens, they said.\"", "\"there's a plate of ribs getting cold because of you.\""],
    ["\"again? AGAIN?\"", "\"i JUST put that one up, you son of a bitch.\"", "\"what'd electricity ever do to you?\"", "\"i'm missing my kid's birthday for this shit. he's forty, but still.\""],
    ["\"one more. i dare your ass. one more pole.\"", "\"i know what you drive, asshole.\"", "\"you know what a pole costs? me neither, but i'm PISSED.\""],
  ];
  const DONE = ["\"it's back on. don't touch it.\"", "\"good as it was. it wasn't good.\"", "\"power's on. next time hit a tree like a normal person.\""];
  const COMING = ["that's it. they're not coming for the pole. they're coming for you.", "the power company's done fixing poles. run."];
  const TALK = { hit: ["that's for the pole!", "i get time and a half for this!", "eleven minutes! i was home ELEVEN MINUTES!", "hold still like the pole did!"], over: ["we've got poles to fix. because of YOU.", "this is going on your bill."] }, MINE = ["\"that's a company truck, asshole!\"", "\"HEY. i've got ribs in there!\""];

  // ---------------------------------------------------------------- the truck
  // one of ours, so it isn't in models.js. late: shop.js doesn't know about it, and it gets made right here. it's yellow because somebody already hit the white one
  VEH.bucket = { name: "the bucket truck", len: 8.1, wid: 2.4, ht: 3.1, top: 44, mu: 0.76, pw: 80, pull: 0.5, rwd: 1, acc: 11, grip: 7.2, turn: 0.84, mass: 3.6, hp: 300, w: 0, late: 1, long: 1, paint: 0xf0b414 };
  COCKPIT.CABIN.bucket = { ...COCKPIT.CABIN.truck };
  const tint = h => { const k = s => Math.round(Math.sqrt(Math.pow((h >> s & 255) / 255, 2.2)) * 31); return 100 + k(16) * 1024 + k(8) * 32 + k(0); }, two = f => { f(-1); f(1); };
  function geometry(hi) {
    const { Car, body, cab, crv, lin, frontC, slats, handles } = CARS, m = new Car(hi), W = VEH.bucket.wid / 2, ZF = -4.05, ZR = 4.05, f = -2.85, r = 1.95, Q = 0.46, ORG = tint(0xe0560f), INK = tint(0x15161a); m.half = W;
    const sh = body(m, { zf: ZF + 0.1, zr: -1.72, w: 1.08, Rf: 0.42, Rr: 0.06, nf: 4.6, nr: 9, bot: lin([[-4, 0.55], [-3, 0.5], [-1.7, 0.5]]), top: crv([[-4, 1.22], [-3.6, 1.34], [-3.1, 1.42], [-1.7, 1.44]]), plan: crv([[-4, 0.94], [-3.0, 0.99], [-1.7, 1]]),
      front: [[0, 0.1], [0.12, 0.04], [0.3, 0.03], [0.34, 0.0], [0.86, 0.03], [0.95, 0.09], [1, 0.18]], rear: [[0, 0], [1, 0]], side: [[0, 0.06], [0.1, 0.02], [0.5, 0.02], [0.78, 0.0], [0.82, 0.01], [0.95, 0.03], [1, 0.06]], arches: [{ z: f, r: Q, R: 0.55 }], flare: 0.05, lip: P.trim, clad: 0.12, well: 0.42, doors: [-2.62, -1.78], cap: { hx: 0.74, hz: [[-3.66, -3.8, -3.1]], xs: [0.5] }, hole: (x, z) => z > -2.9 && z < -1.8 && x < 0.8 });
    cab(m, { zf: -3.16, zr: -1.74, w: 1.02, Rf: 0.2, Rr: 0.06, nr: 9, bot: sh.top, top: lin([[-2.6, 2.3], [-1.7, 2.34]]), front: [[0, 0], [0.5, 0.2], [0.86, 0.38], [0.94, 0.46], [1, 0.6]], rear: [[0, 0], [0.9, 0.01], [1, 0.05]], side: [[0, 0], [0.5, 0.05], [0.86, 0.1], [0.94, 0.13], [1, 0.22]], wins: [[-2.86, -1.86, -2.52, -1.86, "G", "p"]], noR: 1, crown: 0.03, wipe: [[-0.66, -0.05], [0.05, 0.62]] });
    frontC(m, sh, 0.5, 0.86, 1.2, 0.003, P.black); slats(m, sh, 0.49, 0.86, 1.2, 4, 0.022, P.chrome, 0.03); m.box(0, 0.5, ZF + 0.04, 2.2, 0.28, 0.2, P.black); two(e => { m.box(e * 0.82, 0.92, ZF + 0.16, 0.34, 0.24, 0.14, P.gun); m.box(e * 0.82, 0.95, ZF + 0.08, 0.28, 0.18, 0.02, P.head); });
    // the back half: tool boxes down both sides, a deck in the middle, and every door on it's been slammed
    const z0 = -1.58, z1 = ZR - 0.15, zc = (z0 + z1) / 2, l = z1 - z0, y = 0.72, T = 1.72; m.box(0, 0.98, zc, W * 2 - 0.5, 0.14, l, P.black); m.box(0, 0.55, zc, 1.1, 0.24, l, P.black);
    two(e => {
      for (const [a, b, lo] of [[z0, r - 0.6, y], [r - 0.6, r + 0.6, 1.1], [r + 0.6, z1, y]]) m.box(e * (W - 0.25), lo, (a + b) / 2, 0.5, T - lo, b - a, P.paint); m.box(e * (W - 0.25), T, zc, 0.52, 0.04, l, P.alloy);
      m.box(e * (W + 0.003), 1.5, zc, 0.012, 0.12, l, ORG); if (hi) for (const z of [z0 + 0.06, -0.7, 0.3, 1.3, 2.6, z1 - 0.06]) { m.box(e * (W + 0.004), 0.8, z, 0.012, 0.66, 0.014, P.gun); m.box(e * (W + 0.02), 1.14, z + 0.1, 0.02, 0.05, 0.12, P.chrome); }
      HOMES.write(m, "lights out", [e * (W + 0.012), 1.25, (z0 + r - 0.6) / 2], [0, 0, -e], [0, 1, 0], 0.052, INK); HOMES.write(m, "on call", [e * (W - 0.09), 1.06, -2.2], [0, 0, -e], [0, 1, 0], 0.024, INK);
      m.box(e * 0.98, 0.84, z1 + 0.02, 0.2, 0.34, 0.04, P.tail); m.box(e * 0.98, 1.22, z1 + 0.02, 0.2, 0.16, 0.04, P.amber); m.box(e * 0.84, 0.22, 2.72, 0.5, 0.5, 0.02, P.rubber);
      m.box(e * 1.24, 1.55, -2.72, 0.16, 0.5, 0.08, P.black, 0.92); m.box(e * 1.24, 1.6, -2.675, 0.13, 0.4, 0.01, P.glass); m.box(e * 1.12, 1.75, -2.66, 0.2, 0.04, 0.04, P.black); m.box(e * 1.0, 0.44, -2.15, 0.2, 0.05, 0.6, P.alloy);
      m.box(e * 0.5, 2.36, -2.3, 0.3, 0.14, 0.2, P.amber, 0.85);
      for (const z of [-0.9, 3.3]) { m.box(e * (W - 0.02), 0.3, z, 0.12, 0.5, 0.14, P.gun); m.box(e * (W - 0.02), 0.27, z, 0.22, 0.05, 0.3, P.gun); }      // the feet that are supposed to go down. they don't bother
    });
    m.box(0, 1.1, z1 + 0.0, 1.5, 0.5, 0.05, P.paint); HOMES.write(m, "we are aware", [0, 1.35, z1 + 0.04], [1, 0, 0], [0, 1, 0], 0.028, INK); m.box(0, 0.5, ZR - 0.06, W * 1.9, 0.14, 0.24, P.black);
    m.cyl(0, 1.35, ARM.z, 0.4, 0.75, "y", P.gun, hi ? 18 : 8); m.box(0, 1.12, -0.7, 1.1, 0.3, 0.9, P.alloy); m.cyl(-0.5, 1.3, 3.1, 0.34, 0.5, "x", P.wood, hi ? 16 : 8); m.cyl(-0.5, 1.3, 3.1, 0.25, 0.56, "x", P.black, 8);      // a toolbox and a spool of wire
    for (const x of [0.35, 0.55]) m.box(x, 1.12, 3.1, 0.16, 0.5, 0.16, ORG, 0.3);      // cones. they won't be putting them out
    HOMES.write(m, "lights out", [0, 2.375, -2.05], [1, 0, 0], [0, 0, -1], 0.046, INK);
    handles(m, sh, [-1.94], 1.22, P.black, 0.18); const st = { rim: 0.6, dish: P.alloy, holes: 10 }; m.wheel(f, Q, 0.28, 1.12, st); m.wheel(r, Q, 0.26, W - 0.05, st); m.wheel(r, Q, 0.26, W - 0.36, { rim: 0.6, dish: P.black, holes: 1 }); return m.done();
  }

  // ---------------------------------------------------------------- the arm
  // two pieces and a bucket, on a post behind the cab. it's drawn on top of the truck every frame, because it moves. lo and up are how far each piece is tipped, level is 0 and straight back is PI
  const ARM = { z: 1.05, y: 2.2, lo: 4.5, up: 5.3, x: 0.42 }, REST = { yaw: 0, lo: 0.14, up: Math.PI - 0.06 }, pool = []; let mats = null;
  const post = v => { const c = Math.cos(v.a), s = Math.sin(v.a); return { x: v.x - ARM.z * s, y: v.y + ARM.z * c }; };
  // what it takes to put the bucket next to something, or as close as it goes
  function aim(v, q) {
    const p = post(v), dx = q.x - p.x, dy = q.y - p.y, most = ARM.lo + ARM.up - 0.15, h = q.z - (v.z || 0) - ARM.y, r = clamp(Math.hypot(dx, dy) - 1, 1.2, Math.sqrt(most * most - h * h)), d = Math.hypot(r, h), k = Math.acos(clamp((ARM.lo ** 2 + d * d - ARM.up ** 2) / (2 * ARM.lo * d), -1, 1)), lo = Math.atan2(h, r) + k;
    return { yaw: angDiff(Math.atan2(dx, -dy), v.a), lo, up: Math.atan2(h - Math.sin(lo) * ARM.lo, r - Math.cos(lo) * ARM.lo) };
  }
  const arm = v => v.boom || (v.boom = { k: 0, want: 0, to: REST });
  function bent(v) { const b = arm(v), e = k => k * k * (3 - 2 * k), up = e(clamp(b.k * 1.5, 0, 1)), round = e(clamp(b.k * 1.5 - 0.5, 0, 1)); return { yaw: lerp(0, b.to.yaw, round), lo: lerp(REST.lo, b.to.lo, up), up: lerp(REST.up, b.to.up, round) }; }      // up first, then around, so it doesn't take the cab off
  // where somebody in the bucket stands
  function inBucket(v) { const q = bent(v), p = post(v), r = Math.cos(q.lo) * ARM.lo + Math.cos(q.up) * ARM.up, a = v.a + q.yaw; return { x: p.x + Math.sin(a) * r + Math.cos(a) * ARM.x, y: p.y - Math.cos(a) * r + Math.sin(a) * ARM.x, z: (v.z || 0) + ARM.y + Math.sin(q.lo) * ARM.lo + Math.sin(q.up) * ARM.up - 0.5, a }; }
  function build() {
    if (!mats) { const c = (h, o) => patch(new THREE.MeshStandardMaterial({ color: h, roughness: 0.55, metalness: 0, ...o }), {}); mats = { y: c(0xd99a0c), w: c(0xe6e4dc), k: c(0x1c1d20), g: c(0x8c9095) }; }
    const box = (to, w, h, l, x, y, z, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mats[k]); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; to.add(m); }, G = new THREE.Group(), turn = new THREE.Group(), lo = new THREE.Group(), up = new THREE.Group(), tub = new THREE.Group(); G.add(turn); turn.add(lo, up, tub);
    box(turn, 0.62, 0.5, 0.7, 0, -0.16, 0, "y"); box(lo, 0.3, 0.34, ARM.lo + 0.2, 0, 0, -ARM.lo / 2, "y"); box(lo, 0.12, 0.12, 1.9, 0, -0.26, -1.2, "g"); box(up, 0.24, 0.27, ARM.up * 0.45, 0, 0, -ARM.up * 0.22, "y"); box(up, 0.2, 0.22, ARM.up * 0.58, 0, 0, -ARM.up * 0.71, "w"); box(lo, 0.5, 0.3, 0.3, 0.1, 0, -ARM.lo, "k");      // the far half's fiberglass, so they don't fry
    for (const [w, l, x, z] of [[0.78, 0.05, 0, 0.36], [0.78, 0.05, 0, -0.36], [0.05, 0.78, 0.37, 0], [0.05, 0.78, -0.37, 0]]) { box(tub, w, 1.05, l, x, 0.02, z, "w"); box(tub, w + 0.04, 0.07, l + 0.04, x, 0.54, z, "k"); } box(tub, 0.76, 0.05, 0.76, 0, -0.5, 0, "k"); G.parts = { turn, lo, up, tub }; G.visible = false; R3.scene.add(G); return G;
  }
  function draw(G, v) {
    const q = bent(v), { turn, lo, up, tub } = G.parts, ey = Math.sin(q.lo) * ARM.lo, ez = -Math.cos(q.lo) * ARM.lo; G.visible = true; G.position.set(v.x, (v.z || 0) + (v.bob || 0), v.y); G.rotation.set(0, -v.a, 0); turn.position.set(0, ARM.y, ARM.z); turn.rotation.y = -q.yaw;
    lo.rotation.x = q.lo; up.position.set(0.28, ey, ez); up.rotation.x = q.up; tub.position.set(ARM.x + (ARM.x > 0.28 ? 0.12 : 0), ey + Math.sin(q.up) * ARM.up, ez - Math.cos(q.up) * ARM.up);
  }

  // ---------------------------------------------------------------- what you knocked down
  // one of these for every pole they know about: where it goes, and the pole itself
  const jobs = []; let heat = 0, cool = 0, n = Math.floor(Math.random() * 99), rig = null, think = 0, arcs = [], wait = 0;
  const off = () => DEMO.on || STRESS.on || env.frozen || !(env.trafficMul ?? 1), quiet = () => off() || S.state !== "play" || S.dead || S.busted || S.stars || MISSIONS.cur, kid = () => CREW.no(), say = (l, s = 4.5) => !quiet() && HUD.chat(l[n++ % l.length], s), scrap = (l, o) => { const i = l.indexOf(o); if (i >= 0) l.splice(i, 1); };
  // the lights around a pole that's down. 2 is out because the power's out, 1 is somebody hit it. some work their own switch, so leave those alone
  const own = l => { const d = Object.getOwnPropertyDescriptor(l, "off"); return !(d && d.get); };
  function dim(j) { for (const c of WORLD.near(j.x, j.y, DARK)) for (const l of c.lamps || []) if (!l.off && own(l) && D(l, j) < DARK) l.off = 2; }
  function lit(j) { for (const c of WORLD.near(j.x, j.y, DARK)) for (const l of c.lamps || []) if (l.off === 2 && D(l, j) < DARK && !jobs.some(o => o !== j && D(l, o) < DARK)) l.off = 0; }
  const prop = j => { for (const c of WORLD.near(j.x, j.y, 5)) for (const p of c.props || []) if (p === j.p || p.k === "powerpole" && Math.hypot(p.x - j.x, p.y - j.y) < 1.5) return [p, c]; return [null, null]; };
  // it's up, the wires are back and so are the lights
  function mend(j) {
    const [p, c] = prop(j); scrap(jobs, j); lit(j); if (p && p.hit) { scrap(BUMP.moving, p); const k = BUMP.downs.findIndex(d => d.p === p); if (k >= 0) BUMP.downs.splice(k, 1); Object.assign(p, { x: j.x, y: j.y, hit: 0, gone: 0, th: 0, up: 0, hop: 0, vx: 0, vy: 0 }); const e = BUMP.addProp(p); if (e && c.bumps) c.bumps.push(e); } WORLD.snip(j.x, j.y, true);
  }
  GAME.on.broke.push(k => {
    if (k !== "powerpole" || MISSIONS.cur || off()) return; const d = BUMP.downs[BUMP.downs.length - 1]; if (!d || d.e.k !== k) return; const j = { x: d.e.x, y: d.e.y, p: d.p, t: 0, tries: 0 }; jobs.push(j); if (jobs.length > MOST) lit(jobs.shift()); dim(j); arcs.push({ x: j.x, y: j.y, z: 8.5, t: 0.9 });
    GAME.sparks(j.x, j.y, 8.5, 26); heat++; cool = FORGET; wait = Math.max(wait, 1.5);
    if (rig && rig.state === "work" && D(rig.v, car) < 70) { heat = Math.max(heat, FED_UP); rig.run = 1; if (rig.step !== "down" && rig.step !== "back") leave(rig); say(["\"WE'RE STANDING RIGHT HERE!\"", "\"oh you have GOT to be kidding me. get in the truck.\""]); } else if (heat < FED_UP) say([CALL[Math.min(heat, 3) - 1]]);
  });

  // ---------------------------------------------------------------- them
  const hand = () => makePerson(0, 0, { who: "plant", cap: 0, speed: 2.4, hp: 60, tall: 1, wide: 1.05 }), plain = () => makePerson(0, 0, { shirt: "#d8661c" }), side = (g, k) => R().by(g.v, g.v.len * 0.26, (g.v.wid / 2 + 0.45) * k), ladder = g => R().by(g.v, -ARM.z - 0.4, g.v.wid / 2 + 0.45);
  function answer(j) {
    const to = R().route(j.x, j.y); if (!to) { j.tries = 99; return; }
    if (rig) { rig.v.way = to.way; NPC.reroute(rig.v); } else { const g = R().send("bucket", to, 65, 190, 1, { who: plain(), siren: 0, call: 0, temper: 0.9 }); if (!g) { j.tries++; return; } rig = { v: g.v }; }
    Object.assign(rig, { state: "go", job: j, t: 0, still: 0, run: 0 }); rig.v.halt = { x: j.x, y: j.y, back: 4 };
  }
  // enough's enough. wherever they are, they're coming
  function sic() {
    if (!window.RAGE || kid()) { heat = 1; return; } if (!rig) { const to = R().route(car.x, car.y), g = to && R().send("bucket", to, 50, 150, 1, { who: plain(), siren: 0, call: 0, temper: 1 }); if (!g) return; rig = { v: g.v }; } const v = rig.v; if (D(v, car) > 160) return; Object.assign(v, { way: null, halt: null, keep: 0 }); rig.job = null;
    if (RAGE.snap(v, 1, TALK)) { rig.state = "mad"; HUD.toast(COMING[n++ % 2], 4); heat = FED_UP; } else { rig.state = "roll"; rig.t = 0; }
  }
  function arrive(g) {
    const v = g.v, j = g.job; Object.assign(v, { mode: "free", vx: 0, vy: 0, v: 0, av: 0, keep: 1, hush: 1, halt: null, way: null, driver: 0, brake: 0, sig: 0, wheel: 0, who: null }); SFX.door(v.x, v.y); Object.assign(g, { state: "work", step: "walk", t: 0, told: 0, crew: [hand(), hand()] });
    g.crew.forEach((p, i) => { Object.assign(p, side(g, i ? 1 : -1), { z: v.z || 0, a: v.a, rig: 1, jam: 0, home: 0 }); people.push(p); }); const l = D(v, j) || 1, [p] = prop(j); g.at = { x: j.x + (v.x - j.x) / l * 1.3, y: j.y + (v.y - j.y) / l * 1.3 }; g.from = p && p.hit ? { x: p.x, y: p.y, th: p.th || 0 } : null; arm(v).to = aim(v, { x: j.x, y: j.y, z: 8.4 });
  }
  function leave(g) { const b = g.crew[1]; g.crew[0].dug = 0; if (b.aloft) { g.step = "down"; g.v.boom.want = 0; } else g.step = "back"; g.t = 0; }
  function work(g, dt) {
    const v = g.v, j = g.job, [a, b] = g.crew, boom = arm(v); g.t += dt; if (a.down || b.down || !cars.includes(v) || v.dead || v === car) return scatter(g); const { go, face } = R();
    if (!g.told && g.t > 1 && D(v, car) < 45) { g.told = 1; say(YELL[kid() ? 0 : clamp(Math.ceil(heat) - 1, 0, 2)], 5); } if (g.step !== "back" && g.step !== "walk") face(a, D(a, car) < 12 && g.step !== "raise" ? car : j, dt);
    if (b.aloft === 1) { Object.assign(b, inBucket(v)); b.amp = 0; }
    if (g.step === "walk") { if (!a.home) a.home = go(a, g.at, dt) ? 1 : 0; if (!b.home) b.home = go(b, ladder(g), dt) ? 1 : 0; if (a.home && b.home || g.t > 14) { a.home = b.home = 0; g.step = "climb"; g.t = 0; b.aloft = 2; g.b0 = { x: b.x, y: b.y, z: b.z || 0 }; } }
    else if (g.step === "climb") { const q = inBucket(v), k = Math.min(1, g.t / 1.1); Object.assign(b, { x: lerp(g.b0.x, q.x, k), y: lerp(g.b0.y, q.y, k), z: lerp(g.b0.z, q.z, Math.sqrt(k)), amp: 0.5 }); b.phase += dt * 9; if (k === 1) { b.aloft = 1; boom.want = 1; g.step = "raise"; g.t = 0; SFX.whine(v.x, v.y); } }
    else if (g.step === "raise") {      // one of them walks the pole up by himself. don't ask
      const [p] = prop(j), k = clamp((g.t - 0.6) / 5, 0, 1), e = k * k * (3 - 2 * k); a.dug = 1; if (p && p.hit && g.from) { scrap(BUMP.moving, p); p.gone = 0; p.x = lerp(g.from.x, j.x, e); p.y = lerp(g.from.y, j.y, e); p.th = g.from.th * (1 - e); p.up = (p.D || 0) * Math.sin(p.th); } if (k === 1 && boom.k === 1) { a.dug = 0; g.step = "wire"; g.t = 0; }
    } else if (g.step === "wire") { face(b, j, dt); b.dug = 1; if (Math.random() < dt * 3) { GAME.sparks(j.x, j.y, 9.2, 4); arcs.push({ x: j.x, y: j.y, z: 9.2, t: 0.12 }); } if (g.t > 4.5) { b.dug = 0; mend(j); arcs.push({ x: j.x, y: j.y, z: 9.2, t: 0.35 }); if (D(j, car) < 60) say(DONE); leave(g); } }
    else if (g.step === "down") { if (boom.k > 0) return; const q = ladder(g); Object.assign(b, { aloft: 0, dug: 0, x: q.x, y: q.y, z: groundAt(q.x, q.y, v.z || 0).z || 0 }); g.step = "back"; g.t = 0; }
    else {
      for (const [i, p] of g.crew.entries()) if (!p.home && (go(p, side(g, i ? 1 : -1), dt, g.run ? 4.8 : 2.4) || g.t > 15)) { p.home = 1; p.rig = 0; scrap(people, p); SFX.door(v.x, v.y); } if (!a.home || !b.home) return;
      Object.assign(v, { keep: 0, hush: 0, driver: 1, who: plain() }); Object.assign(g, { state: "roll", job: null, crew: null, t: 0 }); if (g.run && heat >= FED_UP) { sic(); if (g.state === "mad") return; } if (!NPC.rejoin(v)) v.mode = "free"; wait = 1;
    }
  }
  // somebody took the truck, or ran one of them over
  function scatter(g) {
    for (const p of g.crew || []) { if (p.home) continue; p.rig = p.dug = 0; if (p.aloft) { p.aloft = 0; p.z = groundAt(p.x, p.y, 0).z || 0; } if (p.down) { p.walk = 1; const q = nearestRoad(p.x, p.y, 60); if (q) Object.assign(p, { r: q.s.r, i: q.s.i, d: 1, s: 0, side: 1 }); continue; } NPC.joinWalk(p); const k = Math.atan2(p.y - car.y, p.x - car.x); Object.assign(p, { flee: rand(3, 6), fx: Math.cos(k), fy: Math.sin(k) }); }
    g.crew = null; drop(g);
  }
  function drop(g) { const v = g.v; if (g.job) g.job.t = 0; v.way = v.halt = null; v.hush = 0; if (v.boom) v.boom.want = 0; if (v !== car) v.keep = 0; if (rig === g) rig = null; wait = 12; }

  function look() {
    for (const j of [...jobs]) { if (D(j, car) > FAR || j.tries > 14 && D(j, car) > 120) { if (!(rig && rig.job === j)) mend(j); } else dim(j); }      // they got to it after you left. some other truck, somebody else's ribs
    if (quiet() || wait > 0 || !R() || rig && rig.state !== "roll") return; if (heat >= FED_UP) return sic(); let b = null, bd = 140; for (const j of jobs) { const d = D(j, car); if (j.t > 2 && j.tries <= 14 && d < bd) { b = j; bd = d; } } if (b) answer(b);
  }
  hooks.step.push(dt => {
    wait -= dt; for (const j of jobs) j.t += dt; if (heat > 0 && (cool -= dt) < 0) { heat = Math.max(0, heat - 1); cool = FORGET; } for (const v of cars) if (v.boom && v.boom.k !== v.boom.want) v.boom.k = v.boom.want ? Math.min(1, v.boom.k + dt / 4.5) : Math.max(0, v.boom.k - dt / 3);
    const g = rig; if (g) {
      const v = g.v; if (g.state === "work") work(g, dt); else if (!cars.includes(v) || v.dead || v === car || !v.driver) drop(g); else {
        g.t += dt; if (g.state === "go") { const d = g.job && D(v, g.job); if (!jobs.includes(g.job)) { g.state = "roll"; g.job = null; v.halt = v.way = null; } else { g.still = Math.hypot(v.vx, v.vy) < 0.6 && (v.mode === "lane" || d < 45) ? g.still + dt : 0; if (g.still > (D(v, car) < 17 ? 12 : d < 15 ? 0.7 : d < 45 ? 4 : 40)) { if (d < 45) arrive(g); else { g.job.tries += 5; drop(g); } } else if (g.t > 90) { g.job.tries += 5; drop(g); } } }      // can't get all the way there? close enough. stuck behind you, they get a while to go around. can't get anywhere near it, send another one
        else if (g.state === "mad" && !v.rage) { g.state = "roll"; g.t = 0; heat = 1; cool = FORGET; wait = 3; } else if (g.state === "roll" && g.t > 30 && !jobs.length) drop(g);
      }
    } if ((think -= dt) < 0) { think = 0.5; look(); }
  });
  GAME.on.enter.push(v => { if (!rig || rig.v !== v) return; const g = rig; if (g.crew) { GAME.crime(1.1); say(MINE); scatter(g); } else drop(g); v.keep = 0; });
  function scare(x, y, r) { const g = rig; if (!g || g.state !== "work" || Math.hypot(g.v.x - x, g.v.y - y) > r + 6) return; g.run = 1; if (g.step !== "down" && g.step !== "back") leave(g); }

  hooks.frame.push((dt, night) => {
    let k = 0; for (const v of cars) if (v.type === "bucket" && !v.gone && k < 3 && Math.hypot(v.x - camX, v.y - camY) < 190) {
      draw(pool[k] || (pool[k] = build()), v); k++; if (v.dead || v === car || !(v.driver || v.hush)) continue;
      const on = Math.sin(U.uT.value * 9) > 0, [e, f] = on ? [-0.5, 2.3] : [0.5, 2.3], q = R() ? R().by(v, f, e) : v; R3.glow(q.x, q.y, (v.z || 0) + 2.45, 1.1, 4 + night * 2, 1.7 + night, 0.1); if (night > 0.05) R3.light(q.x, q.y, 13, 1.5 * night, 0.65 * night, 0.05);      // the yellow lights on the roof
    } for (; k < pool.length; k++) pool[k].visible = false;
    arcs = arcs.filter(a => (a.t -= dt) > 0); for (const a of arcs) if (Math.random() < 0.7) { const s = 0.6 + Math.random(); R3.glow(a.x, a.y, a.z, 2.4 * s, 2 * s, 3 * s, 6 * s); R3.light(a.x, a.y, 26, 0.9 * s, 1.3 * s, 2.6 * s); }
  });
  setTimeout(() => R3.lateCars("bucket"), 0);
  return { NAME, FED_UP, geometry, jobs, mend, aim, bent, inBucket, scare, sic, get rig() { return rig; }, get heat() { return heat; }, set heat(v) { heat = v; cool = FORGET; } };
})();
