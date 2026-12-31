// ron south, the mayor. he films himself in his truck in a full suit, and he cuts ribbons on things nobody else would. corky finds a problem, ron finds the
// good part. he means it, and he's usually there helping. ryan named him, the rest is ours. what he says in a post is here, corky.js does the posting.
// same rules as corky: city stuff only. no parties, nothing national, nobody's crooked and nobody's bad at their job. he's just really, really happy to be here.
"use strict";
const RON = (() => {
  const S = GAME.S, NAME = "mayor ron south", PAINT = 0xe9e6de, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // his answer to one of corky's, by what it was about
  const BACK = {
    cone: ["one less cone on {st}! that's what i call progress. ribbon at noon.", "that cone's FREE now, corky."], machine: ["the digger on {st} is getting a lot of visitors. love the excitement."], john: ["{st} now has an open air restroom. we're on it. hold your nose and wave."],
    pole: ["crews are headed to {st}. meanwhile, look at those STARS, boomont."], lamp: ["eight street lights and every one of them's giving a hundred and ten percent."], signal: ["{st} is now a great place to practice being polite."], stop: ["we've got a spare stop sign. i'll hold it myself till they get there. suit and all."],
    hydrant: ["boomont's newest water feature is open on {st}! ribbon at noon. bring a towel."], tower: ["a water tower you can walk right up and TOUCH. how many towns have that."], board: ["what a view on {st}. crew's on the way, take a picture first."], flag: ["we'll have it back up by supper. thank you to everybody who gasped."],
    tree: ["free firewood on {st}! see, corky? we're planting two more."], trash: ["i'm bringing a second pair of gloves, corky. save me some."], flood: ["{st} is lakefront today! please don't drive on the lake.", "waterfront property, boomont! stay home, stay dry, we've got pumps going."], rain: ["the grass says thank you."],
    cops: ["proud of every one of them out there on {st}. proud of the pothole too, it's hanging in."], fast: ["i love the enthusiasm on {st}. let's love it at thirty five."], jump: ["boomont has an air show now!"], ship: ["we welcome visitors from anywhere."], train: ["great day to roll the windows down and meet somebody!"], him: ["glad you're ok corky. great footage of the hole."],
    sinkhole: ["{st} has a lower level now! how many streets can say that.", "not a hole, corky. a grand opening."], swallowed: ["glad you're ok! you're the first one in. there's a ribbon and everything."],
    sign: ["i laughed so hard i had to pull over. i was already pulled over."], night: ["corky i can see your flashlight from my truck. HI CORKY."], nice: ["see?? SEE??"],
    any: ["love it. we're on it. ribbon at noon.", "corky i'm two streets over, i'll come look at it with you.", "that's the spirit, corky!"],
  };
  const POSTS = {
    ribbon: ["it's OPEN! somebody drove right through my ribbon on {st}. that's one way to do it!", "ribbon's cut on {st}! a {car} did it. i didn't even get to use the scissors!"],
    truck: ["somebody needed my truck more than i did. godspeed. there's gum in the console."],
    any: [
      "just parked. wanted to say it's a GREAT day to be on {st}.", "we filled one! one pothole! ribbon's at noon and there's cake!", "somebody moved a cone and i got to thank them in person. that's why i do this.", "i'm in my truck. it's 97 degrees and i'm in a full suit. feeling GREAT.",
      "big thank you to everybody who came out to see the new stop sign. all four of you.", "shout out to {st}. you know what you did. you were a street. all day.", "is it hot? sure. is it OUR hot? you bet it is.", "corky and i don't always agree on a hole. but we agree it's a hole.",
      "i counted nine cones on {st} and every one of them was standing up straight.", "ran out of ribbon. used caution tape. still counts!",
    ],
  };
  const SAY = ["debbie: hi ron!", "tammy: what time's the cake", "gene: which pothole", "earl: i was one of the four", "debbie: aren't you hot", "tammy: love the suit", "gene: you're double parked", "corky: come look at this one"];
  // what he says when you walk up. in the truck, he's filming
  const TAPE = [
    ["hey everybody, it's your mayor, i'm in my truck!", "it's parked. safety first.", "i just want to say: great job. all of you. at everything."], ["ok. rolling. what a DAY, boomont.", "somebody's waving at me! hi! what a town!"], ["thank you for coming out!", "you didn't know you were coming out. but you're OUT."],
    ["take nine.", "hey everybody!", "nope. blinked. take ten."], ["is the air on? the air's not on.", "that's ok! we LOVE the heat!"], ["corky sent me a picture of a hole.", "i sent him back a thumbs up. then i sent a truck. with dirt in it."],
  ];
  const SPEECH = [
    ["welcome to the grand opening!", "of this spot. where a cone used to be.", "it's over there now. beautiful, isn't it."], ["ladies and gentlemen. and you.", "we filled one!", "not that one. the one next to it."], ["i declare this pothole...", "smaller!"], ["who wants to hold the ribbon?", "just you and me? even better."],
    ["these scissors are two feet long.", "they don't actually cut. it's about the FEELING."], ["you're the biggest crowd we've had all week!", "you're the only crowd we've had all week!"],
  ];
  // where he parks. he takes whichever parking spot's closest to these
  const PARK = [{ n: "city hall", x: 711, y: 462 }, { n: "marked casket", x: -3031, y: 300 }, { n: "downtown", x: 236, y: 313 }, { n: "one open register", x: -2462, y: -1330 }];
  let spots = null, him = null, truck = null, ribbon = null, mat = null, talk = null, rest = 0, lookT = 0, jump = 0, lx = 0, ly = 0, cut = 0, back = null; const bags = {};
  const find = () => CORKY.find(1100, CORKY.spots);
  const who = (x, y, o) => Object.assign(makePerson(x, y), { who: "ron", safe: 1, tall: 1.03, wide: 1, shirt: "#1b3a8c", pants: "#1b3a8c" }, o);

  // arm out, phone up. q is where every bone points (people.js), grip's the hand that goes with the phone
  function selfie(q, grip) {
    const t = U.uT.value, w = Math.sin(t * 0.7) * 0.05, set = (b, x, y, z) => { const l = Math.hypot(x, y, z), X = x / l, Y = y / l, Z = z / l, W = 1 - X, k = Math.hypot(Z, Y, W); q[b * 4] = 0; q[b * 4 + 1] = Z / k; q[b * 4 + 2] = -Y / k; q[b * 4 + 3] = W / k; };      // from straight out to his right, the shortest way around
    set(12, 0.02, -0.25 + w, 1); set(13, 0.3, 0.55 + w, 1); q.set(grip, 56); q.set(grip, 60);
    if (!talk) return; const left = (b, x, y, z) => { const l = Math.hypot(x, y, z), X = x / l, Y = y / l, Z = z / l, W = 1 + X, k = Math.hypot(Z, Y, W); q[b * 4] = 0; q[b * 4 + 1] = -Z / k; q[b * 4 + 2] = Y / k; q[b * 4 + 3] = W / k; }, s = Math.sin(t * 3.1), c = Math.sin(t * 4.7 + 1);      // the other one, talking
    left(7, 0.35, -0.8 + c * 0.1, 0.5); left(8, -0.15 + s * 0.3, 0.45 + c * 0.35, 0.8); left(9, -0.1 + s * 0.4, 0.6 + c * 0.4, 0.7); left(10, -0.1 + s * 0.4, 0.6 + c * 0.4, 0.7);
  }
  hooks.ready.push(() => FOLK.lend("ron", "long", () => him || truck));      // his own body comes down when you get close (people.js)
  // talking. one hand's got the scissors and the other one's all over the place
  const wave = t => { const a = Math.sin(t * 3.1), b = Math.sin(t * 4.7 + 1); return { q: 9, look: b * 0.05, turn: a * 0.1, R: { p: [-0.27 - a * 0.05, 1.02 + b * 0.05, 0.27], n: [1, 0, 0], f: [-0.15, 0.1 + b * 0.15, 1], q: 10, curl: 1.2 }, L: { p: [0.32 + a * 0.11, 1.17 + b * 0.13, 0.33 + a * 0.05], n: [-0.4, 0.9, 0.2], f: [0.35 + a * 0.4, 0.35 + b * 0.3, 1], q: 10 } }; };
  // both hands on the big scissors, and he snips at nothing
  function snip(p, a, set, aim, K) { const t = U.uT.value; if (talk && p === him && !p.off && !p.down) return BALLIN.pose(p, a, K, wave(t)); const w = Math.max(0, Math.sin(t * 1.1)) * Math.sin(t * 9) * 0.02; BALLIN.pose(p, a, K, p.off || p.down ? null : { q: 9, R: { p: [-0.09, 1.08 + w, 0.36], n: [1, 0, 0], f: [0.1, 0.12, 1], q: 20, curl: 1.2 }, L: { p: [0.12, 1.07 - w, 0.36], n: [-1, 0, 0], f: [-0.25, 0.1, 1], q: 20, curl: 1.2 } }); }

  // two gold posts and a red ribbon with a bow. one of them, and it moves to wherever he is
  function tape() {
    if (ribbon) return ribbon; const pos = [], col = [], ind = [], RED = [0.62, 0.01, 0.02], DEEP = [0.36, 0.006, 0.014], GOLD = [0.66, 0.42, 0.09];
    const sheet = (w, h, c, f) => { const at = pos.length / 3, k = w + 1; for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { pos.push(...f(i / w, j / h)); col.push(...c); } for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = at + j * k + i; ind.push(a, a + 1, a + k + 1, a, a + k + 1, a + k); } };
    for (const e of [-1, 1]) { const rod = [[0.17, 0], [0.17, 0.04], [0.04, 0.07], [0.032, 0.95], [0.065, 0.99], [0.05, 1.06], [0, 1.09]]; sheet(12, 6, GOLD, (u, v) => { const [r, y] = rod[Math.round(v * 6)], a = u * TAU; return [e * 1.7 + Math.cos(a) * r, y, Math.sin(a) * r]; }); }
    sheet(20, 1, RED, (u, v) => { const x = (u - 0.5) * 3.4; return [x, 0.9 - 0.16 * (1 - (u * 2 - 1) ** 2) + (v - 0.5) * 0.15, 0.02 * Math.sin(u * 20)]; });
    for (const e of [-1, 1]) { sheet(8, 1, RED, (u, v) => { const a = u * Math.PI; return [e * Math.sin(a) * 0.3, 0.76 + Math.sin(a) * 0.12 - Math.cos(a) * 0.05 + (v - 0.5) * 0.13, 0.06 + Math.cos(a) * 0.07]; }); sheet(4, 1, DEEP, (u, v) => [e * (0.03 + u * 0.16) + (v - 0.5) * 0.12, 0.72 - u * 0.42, 0.06 + 0.03 * Math.sin(u * 5)]); } sheet(6, 2, DEEP, (u, v) => { const a = u * TAU; return [Math.cos(a) * 0.055, 0.70 + v * 0.13, 0.07 + Math.sin(a) * 0.05]; });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ind); g.computeVertexNormals();
    ribbon = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide }), {})); ribbon.castShadow = ribbon.receiveShadow = true; ribbon.visible = false; R3.scene.add(ribbon); return ribbon;
  }

  const gone = () => { const i = people.indexOf(him); if (i >= 0) people.splice(i, 1); him = null; if (ribbon) ribbon.visible = false; talk = null; };
  const scrap = () => { const i = cars.indexOf(truck); if (i >= 0 && truck !== car) cars.splice(i, 1); truck = null; talk = null; };
  function put(s) { him = who(s.x, s.y, { oils: "ron", job: "stand", look: s.a, a: s.a, bend: snip }); him.home = [s.x, s.y]; him.was = him.hp; him.s = s; people.push(him); rest = 0; talk = null; const m = tape(), x = s.x + Math.sin(s.a) * 1.05, y = s.y - Math.cos(s.a) * 1.05; m.position.set(x, groundAt(x, y, 0).z + 0.05, y); m.rotation.y = -s.a; m.visible = true; cut = 0; s.rx = x; s.ry = y; }
  // the closest parking spot. somebody else's car might be in it, and they won't mind
  function pull(s, ok) {
    let best = null, d = 130; for (const c of WORLD.near(s.x, s.y, 130)) for (const q of c.spots) { const e = D(q, s); if (!q.t && e < d && Math.hypot(q.x - car.x, q.y - car.y) > 8 && ok(q)) { d = e; best = q; } } if (!best) return;
    for (let i = cars.length - 1; i >= 0; i--) { const c = cars[i]; if (D(c, best) < 5.5) { if (!c.parked || c.keep || c === car || c.driver) return; cars.splice(i, 1); } }
    const v = makeVehicle("pickup", best.x, best.y, best.a, { parked: best, driver: 1, sat: 1, lock: 0, color: PAINT, ron: s, who: who(best.x, best.y, { selfie }) }); if (BUMP.hits(v, v.x, v.y, v.a)) return; best.used = true; cars.push(v); truck = v; rest = 0; talk = null;
  }
  function chat(l, k, at, near, dt) {
    rest -= dt; const busy = S.stars || S.dead || S.busted || MISSIONS.cur, slow = Math.hypot(car.vx, car.vy) < 7; if (!talk) { if (near && slow && !busy && rest <= 0 && !CORKY.up && !POPS.few()) { const b = bags[k] && bags[k].length ? bags[k] : bags[k] = l.map(b => [Math.random(), b]).sort((a, b) => a[0] - b[0]).map(b => b[1]); talk = { l: b.pop(), i: 0, t: 0 }; } return; }
    if (busy || D(at, car) > 24) { talk = null; rest = 8; return; } if (HUD.cut && talk.i && talk.t > 0) { talk.i--; talk.t = 0; } if ((talk.t -= dt) > 0) return; if (talk.i >= talk.l.length) { talk = null; rest = 16; return; } const t = talk.l[talk.i], long = 1.7 + t.length * 0.045; if (HUD.chat(`${talk.i ? "ron" : NAME}: "${t}"`, long + 0.3)) { talk.i++; talk.t = long; }
  }
  hooks.step.push(dt => {
    jump = Math.hypot(camX - lx, camY - ly) > 80 ? 0.5 : jump - dt; lx = camX; ly = camY; if (DEMO.on || STRESS.on) { if (him) gone(); if (truck) scrap(); return; } if (!spots) spots = find();
    if ((lookT -= dt) < 0 || jump > 0) {
      lookT = 0.5; const me = { x: camX, y: camY }, close = l => l.reduce((a, b) => D(b, me) < D(a, me) ? b : a), ok = q => jump > 0 || NPC.farSpot(q.x, q.y, 4), open = env.hour > 7 && env.hour < 20 && !(env.flood > 0.15), p = close(PARK), s = spots.length ? close(spots) : null;
      if (truck && (!cars.includes(truck) || truck === car || !truck.driver)) truck = null; if (truck && (truck.ron !== p && D(truck, me) > 150 || !open && ok(truck))) scrap(); if (him && (!people.includes(him) || (him.s !== s || !open || D(him, me) > 240) && ok(him) && D(him, me) > 60)) gone();
      if (!truck && !him && !back && open && D(p, me) < 260) pull(p, ok); if (back && D(back, me) > 400) back = null; if (!him && s && open && !truck && D(s, me) < 200 && ok(s)) put(s);      // he's only ever in one place
    }
    if (truck && !truck.dead) return chat(TAPE, "tape", truck, D(truck, car) < (car === player ? 8 : 12), dt); if (!him) return; him.prop = him.off ? "" : "scissors"; const s = him.s;
    // you're supposed to let him do it
    if (ribbon.visible && Math.hypot(car.x - s.rx, car.y - s.ry) < (car === player ? 0.9 : car.wid / 2 + 1.1)) { ribbon.visible = false; cut = 90; SFX.cash(); talk = null; rest = 9; if (!MISSIONS.cur) HUD.toast("ron: \"and it's OPEN! that's one way to do it!\"", 3.5); CORKY.post("ribbon", "ron"); R3.puff({ x: s.rx, y: s.ry, z: 0.9, vx: 0, vy: 0, vz: 0.6, life: 0.7, size: 0.3, grow: 0.8, r: 0.8, g: 0.05, b: 0.06, a: 0.6 }); }
    if (cut > 0 && (cut -= dt) <= 0) { if (NPC.hiddenSpot(s.rx, s.ry, 3)) ribbon.visible = true; else cut = 3; } if (him.off) { talk = null; rest = 4; return; } chat(SPEECH, "speech", him, D(him, car) < (car === player ? 8 : 13), dt);
  });
  GAME.on.enter.push(v => { if (!v.ron) return; back = v.ron; v.ron = 0; truck = null; HUD.toast("ron: \"take it! it's everybody's truck! not really! but GO AHEAD!\"", 4); CORKY.post("truck", "ron"); });
  return { NAME, PAINT, BACK, POSTS, SAY, TAPE, SPEECH, PARK, selfie, get spots() { return spots || (spots = find()); }, get him() { return him; }, get truck() { return truck; }, get ribbon() { return ribbon; } };
})();
