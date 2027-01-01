// corky crankface, city councilman. big hat, big mustache. he posts about everything, usually about ten seconds after you did it, and he's out at the
// road work filming holes. he likes everybody. he doesn't like potholes. ryan named him. the mayor posts too, that's ron.js, and this file does the posting for both.
// city problems only in here: streets, ditches, lights, water, trash. no parties, no national anything, and nobody's crooked. they're all just trying to help.
"use strict";
const CORKY = (() => {
  const S = GAME.S, NAME = "corky crankface", D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), GAP = 38, SAME = 300, STAY = 6.5;      // seconds: between any two posts, before the same thing gets another one, and how long one's up
  // {st} is the street you're on, {car} is what you're driving, {mph} is how fast, {sign} is the last message board you went under. one gets skipped if there's nothing to put in it
  const POSTS = {
    cone: ["whoever's moving cones on {st}, come see me. i've got forty more you can do.", "that cone on {st} was two years old. we'd gotten close.", "a {car} just did more on {st} in four seconds than we've seen all year. proud of you."],
    machine: ["somebody woke up the digger on {st}. first time it's moved since spring. looks great out there.", "a {car} ran into the road work on {st}. y'all be sweet, those guys are just standing there."],
    john: ["porta potty's down on {st}. everybody's fine. nobody's HAPPY, but everybody's fine."],
    pole: ["power's out on {st}. go sit on the porch and meet your neighbors. mine's got a boat.", "pole's down on {st}. go hug a lineman. ask first."],
    lamp: ["lost a street light on {st}. we had nine. eight's still a lot of lights.", "a {car} got a light on {st}. took me two years to get that light. it was a good two years."],
    signal: ["light's down at {st} and everybody's waving each other through. i about cried.", "signal's out on {st}. wave with the whole hand, folks."],
    stop: ["stop sign's down on {st}. i know y'all know where it was."],
    hydrant: ["hydrant's going on {st}. kids are having the best day of their lives. the water bill's gonna be something.", "free car wash on {st}. it isn't free, but it's nice."],
    tower: ["well the water tower's laying down. she held up a long time. fill your tub."],
    board: ["billboard's down on {st}. you can see the sunset now. leave it a day."],
    flag: ["flagpole's down. i'll bring a ladder, somebody bring a taller guy."],
    tree: ["tree's down on {st}. three trucks and four chainsaws showed up before i got my boots on. love this town.", "that oak on {st} was older than the street. in better shape too."],
    trash: ["trash all over {st}. i've got gloves and a cooler. ten minutes, we'll have it."],
    hood: ["somebody's bumper is on {st}. it's a nice one. i set it up by the mailbox for you."],
    flood: ["{st}'s a lake again. fella in a kayak waved at me. i waved back. clean the ditches.", "water's up on {st}. don't drive in it. if you need a ride i've got a tall truck."],
    rain: ["it's raining. go look at your ditch. then go look at your neighbor's, they might be at work."],
    cops: ["whole lot of lights over on {st}. be nice to them, it's a long shift. and fellas, mind the pothole."],
    fast: ["somebody just did {mph} down {st}. you'll get there. your muffler won't.", "a {car} went by at {mph}. hat's in the ditch. nobody touch it, i'm coming back."],
    jump: ["a {car} just went OVER the bad part of {st}. that's the smartest thing i've seen all week."],
    ship: ["don't know who that is over {st} but they're parked real nice."],
    train: ["there's a train stopped on {st}. got out and met everybody. there's a dozen of us. somebody has ribs."],
    him: ["just about got run over filming a hole on {st}. no hard feelings. it's a real nice shot of the hole."],
    sign: ["the sign on the freeway says \"{sign}.\" somebody got paid to write that and i want to shake their hand.", "\"{sign}.\" it's on the big sign. i've gone around twice to read it again.", "whoever does the freeway signs, i see you. \"{sign}.\" i missed my exit.", "\"{sign}.\" that's a real sign. that's up there right now."],
    sinkhole: ["{st} opened up and ate a truck. fella's fine. we're calling it a sinkhole, i'm calling it kevin.", "there's a car standing on its nose on {st}. driver's fine, he's telling everybody. twice.", "you can see the water main from {st} now. never met it before. good looking pipe.", "sinkhole on {st}. i dropped a rock in it and somebody down there said ow. kidding. it was a frog."],
    swallowed: ["a {car} went down the hole on {st}. they're ok. i waved, they waved, it's a nice hole.", "somebody parked on {st}. straight down. best parking job i've seen this year.", "just watched {st} swallow a {car} like a vitamin. everybody's fine. bring cones. bring a lot of cones."],
    nice: ["drove down mlk just because. windows down. do the rest of them like that."],
    night: ["it's dark out here on {st}. pretty stars though. fix the light, but pretty stars.", "out here with a flashlight looking at {st}. a lady brought me a plate."],
    // nothing going on. he likes somebody, or he found a hole
    any: [
      "found a pothole on {st} with a fish in it. nice fish.", "eleven inches deep, that one on {st}. i lost a sandwich in there.", "johnson's deli. get the big one. tell them corky sent you. it won't get you anything.",
      "fella on {st} stopped and changed a stranger's tire in the rain. didn't get his name. he had a hat.", "big brutus drove a truck through his own wall and still opened at eleven. that's work ethic.", "meeting's tuesday. there's donuts. there's also slides.",
      "shout out to the guy digging on {st}. and to the three fellas watching, for the moral support.", "olson's garage did me right. took a pothole out of my truck. i mean the whole pothole. it was in there.", "drove {st} with a cup of coffee. i'm wearing the coffee. good coffee.",
      "they patched the patch on {st}. there's more patch than street. it's kind of a quilt now.", "a lady on {st} named her pothole gary. everybody's real fond of gary. we're still filling gary.", "had two breakfasts at awful house. one on each side of i-10. couldn't hurt anybody's feelings.",
      "somebody's got a couch out on {st}. sat in it. it's a good couch. can't stay there though.", "{st} got one new cone today. welcome.", "tamale fella in avoider gave me an extra one. fifteen flags and one big heart.",
      "whoever painted that mailbox on {st} like a bass, that's art.", "new hat. same hat, i cleaned it.",
    ],
  };
  // what people say back. some of the time
  const BACK = ["debbie: what about MY street", "gene: it's been like that since '88", "debbie: come look at my ditch", "tammy: is the taco place open", "gene: who's got a truck", "earl: i hit that one twice", "tammy: following", "earl: that's my couch", "debbie: call me", "gene: nice hat", "tammy: we love you corky", "earl: i've got ribs"];
  // which thing you broke gets which post
  const KIND = { cone: "cone", wbarrel: "cone", wgate: "cone", barrel: "cone", barricade: "cone", wdigger: "machine", wmini: "machine", wroller: "machine", wcrane: "machine", wwall: "machine", wtower: "machine", wjohn: "john", powerpole: "pole", lamp: "lamp", finelamp: "lamp", lotlamp: "lamp", lightpole: "lamp", signal: "signal", stop: "stop", hydrant: "hydrant", bighydrant: "hydrant", watertower: "tower", roadboard: "board", signalbox: "signal", itchy: "board", flagpole: "flag", oak: "tree", pear: "tree", pine: "tree", palm: "tree", bin: "trash", dumpster: "trash", bag: "trash" };
  const RANK = { swallowed: 8.5, sinkhole: 6.5, tower: 9, ship: 8, him: 7, flood: 6, signal: 5, pole: 5, hydrant: 5, john: 5, machine: 4, board: 4, cops: 4, jump: 3, fast: 3, sign: 2, ribbon: 6, truck: 6 };      // when two things happen at once he goes with the bigger one

  // ---------------------------------------------------------------- posting
  const el = n => document.getElementById(n); const last = {}, bags = {}; let want = null, echo = "", wait = 0, up = 0, idle = 70, gap = 25, clock = 0;
  const street = () => { const n = nearestRoad(car.x, car.y, 30, true); return n ? streetName(MAP.names[n.s.r.n]) : ""; };
  function line(k, who, list) {
    const id = who + k, sign = BOARDS.said, st = street(), v = car === player ? "" : car.spec.name.replace(/^the /, ""), mph = Math.round(Math.hypot(car.vx, car.vy) * MPS2MPH), ok = t => (st || !t.includes("{st}")) && (v || !t.includes("{car}")) && (sign || !t.includes("{sign}"));
    let b = bags[id]; if (!b || !b.some(ok)) b = bags[id] = list.map(t => [Math.random(), t]).sort((a, b) => a[0] - b[0]).map(t => t[1]); const i = b.findIndex(ok); if (i < 0) return ""; return b.splice(i, 1)[0].replace("{st}", st).replace(/\ba {car}/, /^[aeiou]/.test(v) ? "an " + v : "a " + v).replace("{car}", v).replace("{mph}", mph).replace("{sign}", sign);
  }
  // something happened. he needs a second to type. words get worked out right now, so it's the street you did it on and not the one you're on when it shows up
  function post(k, who = "corky") {
    const list = (who === "ron" ? RON.POSTS : POSTS)[k], id = who + k; if (!list || clock - (last[id] ?? -1e9) < SAME || want && (RANK[want.k] || 1) >= (RANK[k] || 1)) return false; const t = line(k, who, list); if (!t) return false; want = { k, t, who }; wait = rand(2.5, 4.5); return true;
  }
  const quiet = () => S.state !== "play" || S.dead || S.busted || S.enter || S.up || MISSIONS.cur || DEMO.on || STRESS.on || NUDGE.on || BEARD.on || PICK.on || INK.on || POOL.on || HOOPS.on || RANGE.on || LUMBER.on || BOOTH.on || CROWBAR.job || GAME.shop || HUD.mapOpen || POPS.few(), taken = () => NUDGE.line || el("toast").classList.contains("on");      // monica never stops talking, so he doesn't wait on her. on a phone his post sits where her line goes
  function hide() { up = 0; el("post").hidden = true; }
  function skip() { echo = ""; want = null; hide(); }      // tapped. nobody answers it either
  function show() {
    const { k, t, who } = want, ron = who === "ron"; want = null; last[who + k] = clock; el("post").firstChild.textContent = ron ? RON.NAME : NAME; el("post").classList.toggle("ron", ron); echo = !ron && RON.BACK[k] && Math.random() < 0.6 ? k : ""; gap = GAP; idle = rand(110, 190); up = STAY + t.length * 0.02;
    el("c-say").textContent = t; const n = Math.random() < 0.12 ? 409 : 12 + Math.random() * 240 | 0; el("c-back").textContent = (Math.random() < 0.55 ? pick(ron ? RON.SAY : BACK) + "  \u00b7  " : "") + n + " comments"; el("post").hidden = false; SFX.tick();
  }

  // ---------------------------------------------------------------- him
  // a few of the road work spots around town are his, never the interstate. he's on the grass with his phone out, aimed at the hole
  const BITS = [
    ["how're you doing. come look at this.", "no, come LOOK at it.", "that's something, isn't it."],
    ["now watch. here comes a truck.", "SEE that? that's a good truck. he didn't deserve that."],
    ["eleven inches. i measured.", "i've got the ruler in the video so nobody can say anything."],
    ["they told me two weeks.", "i didn't ask which two weeks. that's on me."],
    ["these fellas work hard.", "well. that one does.", "the other three are real supportive."],
    ["you live around here?", "i love this street. i love everybody on it.", "i don't love THAT."],
    ["see that ditch? that's a ditch. now look at that one.", "that's not a ditch. that's a garden.", "nice garden though."],
    ["hang on. i've got it sideways.", "ok. starting over. hey y'all. it's a hole."],
    ["i was going home an hour ago.", "then i saw this one.", "then i met the guy next to it. great guy."],
    ["you like the hat?", "it keeps the sun off the video."],
  ];
  let spots = null, him = null, bag = [], talk = null, rest = 0, lookT = 0, jump = 0, lx = 0, ly = 0;
  // room: how far apart they have to be. not: somebody else's spots, stay away from those
  function find(room = 420, not = []) {
    const mine = new Set(MAP.roads), out = []; for (const z of WORKS.ZONES) {
      if (z.fast || !mine.has(z.r) || !z.sites[0] || !z.sites[0].crew.length) continue; const h = z.sites[0].h, hole = WORKS.at(z, h, (z.line + z.edge) / 2); if (hole.z > 0.3 || out.some(q => D(q, hole) < room) || not.some(q => D(q, hole) < 160)) continue;
      for (const [du, off] of [[2, 2.2], [-2, 2.2], [5, 2.4], [-5, 2.4], [0, 3], [7, 1.8], [-7, 1.8]]) {
        const q = WORKS.at(z, h + du, z.edge + z.side * off); if (groundAt(q.x, q.y, 0).z > 0.3 || !FLAGS.free(q.x, q.y, 0.9, 0.9) || z.items.some(o => Math.hypot(o.x - q.x, o.y - q.y) < (/^w[dprc]/.test(o.k) ? 2.6 : 1.3)) || WORLD.posts.some(o => Math.hypot(o.x - q.x, o.y - q.y) < 1)) continue;
        out.push({ x: q.x, y: q.y, a: Math.atan2(hole.x - q.x, -(hole.y - q.y)) }); break;
      }
    }
    return out;
  }
  // phone up in one hand, the other one's pointing at whatever's wrong
  function film(p, a, set, aim, K) {
    const t = U.uT.value, w = Math.sin(t * 2.3) * 0.5 + 0.5, on = p.off || p.down ? null : { q: 9, R: { p: [-0.07, 1.5 + Math.sin(t * 0.9) * 0.015, 0.4], n: [1, 0, 0], f: [0.06, -0.22, 1], q: 30, curl: 1.1 }, L: Math.sin(t * 0.43) > -0.1 ? { p: [0.27, 1.12 + w * 0.12, 0.5], n: [0, -1, 0], f: [-0.15, -0.35, 1], q: 14 } : { p: [0.24, 0.98, 0.16], n: [-1, 0, 0], f: [0, -0.3, 1], q: 14 } };
    BALLIN.pose(p, a, K, on);
  }
  hooks.ready.push(() => FOLK.lend("corky", "long", () => him));      // his own body comes down when you get close (people.js)
  const drop = () => { const i = people.indexOf(him); if (i >= 0) people.splice(i, 1); him = null; talk = null; };
  function put(s) { him = makePerson(s.x, s.y, { who: "corky", oils: "corky", safe: 1, tall: 1.05, wide: 1, job: "stand", look: s.a, a: s.a, bend: film, shirt: "#c9b88e", pants: "#2f3d57" }); him.home = [s.x, s.y]; him.was = him.hp; him.s = s; people.push(him); talk = null; rest = 0; }

  function person(dt) {
    jump = Math.hypot(camX - lx, camY - ly) > 80 ? 0.5 : jump - dt; lx = camX; ly = camY; rest -= dt; if (DEMO.on || STRESS.on) return drop(); if (!spots) spots = find();
    if ((lookT -= dt) < 0 || jump > 0) {
      lookT = 0.5; if (!spots.length) return; const me = { x: camX, y: camY }, s = spots.reduce((a, b) => D(b, me) < D(a, me) ? b : a), ok = q => jump > 0 || NPC.farSpot(q.x, q.y, 3), open = env.hour > 6.5 && env.hour < 21 && !(env.flood > 0.15);
      if (him && (!people.includes(him) || (him.s !== s || !open) && ok(him) && D(him, me) > 60)) drop(); if (!him && open && D(s, me) < 200 && ok(s)) put(s);
    }
    if (!him) return; him.prop = him.off ? "" : "phone"; if (him.off) { if (him.spook > 0 && D(him, car) < 25 && Math.hypot(car.vx, car.vy) > 5) post("him"); talk = null; rest = 4; return; }
    const near = D(him, car) < (car === player ? 8 : 13) && Math.hypot(car.vx, car.vy) < 7, busy = S.stars || S.dead || S.busted || MISSIONS.cur; if (!talk) { if (near && !busy && rest <= 0 && !want && !POPS.few()) { if (!bag.length) bag = BITS.map(b => [Math.random(), b]).sort((a, b) => a[0] - b[0]).map(b => b[1]); talk = { l: bag.pop(), i: 0, t: 0 }; } return; }
    if (busy || D(him, car) > 24) { talk = null; rest = 8; return; } if (HUD.cut && talk.i && talk.t > 0) { talk.i--; talk.t = 0; } if ((talk.t -= dt) > 0) return; if (talk.i >= talk.l.length) { talk = null; rest = 16; return; }
    const t = talk.l[talk.i], long = 1.7 + t.length * 0.045; if (HUD.chat(`${talk.i ? "corky" : NAME}: "${t}"`, long + 0.3)) { talk.i++; talk.t = long; }
  }

  // ---------------------------------------------------------------- what he keeps an eye on
  GAME.on.broke.push(k => { const w = KIND[k]; if (w) post(w); }); let fastT = 0, airT = 0, seenT = 0;
  function watch(dt) {
    const v = car === player ? 0 : Math.hypot(car.vx, car.vy); fastT = v > 45 ? fastT + dt : 0; if (fastT > 2.5) { fastT = 0; post("fast"); } airT = v > 12 && car.air > 0 ? airT + dt : 0; if (airT > 1.1) { airT = -9; post("jump"); }
    if ((seenT -= dt) > 0) return; seenT = 1; if (env.flood > 0.12) post("flood"); else if (env.rain > 0.6) post("rain"); if (BOARDS.fresh) { BOARDS.fresh = 0; if (!BOARDS.said.includes("shop.")) post("sign"); } if (S.stars >= 3) post("cops"); if (ALIENS.ship && ALIENS.ship.mode === "hunt") post("ship"); if (v > 10 && car.gone_ && Math.random() < 0.04) post("hood");
  }
  hooks.step.push(dt => {
    clock += dt; person(dt); if (up > 0) { if ((up -= POPS.seen("post") ? dt * POPS.rush() : 0) <= 0 || quiet()) { hide(); if (echo && !quiet()) { const t = line(echo, "back", RON.BACK[echo]); if (t) { want = { k: echo, t, who: "ron" }; wait = 1.2; gap = 0; } } echo = ""; } return; }      // the mayor saw it too. he thinks it's going great
   if (DEMO.on || STRESS.on || MISSIONS.cur) { want = null; return; } gap -= dt; watch(dt);
    if (want) { if ((wait -= dt) < 0 && gap <= 0 && !quiet() && !taken()) show(); else if (wait < -GAP - 15) want = null; return; }      // old news
    if ((idle -= dt) < 0) { idle = 30; const n = env.hour; const r = nearestRoad(car.x, car.y, 30, true); if (r && r.s.r.nice && post("nice")) return; if ((n > 21.5 || n < 5) && post("night")) return; last.corkyany = last.ronany = -1e9; post("any", Math.random() < 0.3 ? "ron" : "corky"); }
  });
  return { NAME, POSTS, BITS, KIND, post, skip, find, get spots() { return spots || (spots = find()); }, get him() { return him; }, get up() { return up > 0; }, get want() { return want; } };
})();
