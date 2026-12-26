// corky crankface, city councilman. he posts about everything that's wrong with the streets, usually about ten seconds after you did it,
// and he's out at the road work filming holes. he's loud and he's right about most of it. ryan named him.
// city problems only in here: streets, ditches, lights, water, trash. no parties, no national anything, and he's never crooked. he just wants it fixed.
"use strict";
const CORKY = (() => {
  const S = GAME.S, NAME = "corky crankface", D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), GAP = 38, SAME = 300, STAY = 6.5;      // seconds: between any two posts, before the same thing gets another one, and how long one's up
  // {st} is the street you're on, {car} is what you're driving, {mph} is how fast. one with {st} in it gets skipped when you're not on a street
  const POSTS = {
    cone: ["somebody finally moved a cone on {st}. wrong person. right idea.", "that cone on {st} has been there so long it gets mail. now it's in the road.", "a {car} just did more on {st} in four seconds than we've seen all year."],
    machine: ["somebody hit the digger on {st}. first time it's moved since spring.", "a {car} ran into the road work on {st}. in their defense, it's always there."],
    john: ["somebody knocked over the porta potty on {st}. i'm not filming that. ok i filmed it."],
    pole: ["power's out on {st}. a pole didn't fall. a pole got HIT. there's a difference.", "that's a power pole. it was holding up the power."],
    lamp: ["there goes a street light on {st}. we had nine. we've got eight.", "a {car} just took out a light on {st}. took me two years to get that light."],
    signal: ["the light at {st} is on the ground. honestly traffic's moving better.", "signal's down on {st}. treat it like a four way stop. or like you treat a four way stop."],
    stop: ["stop sign's down on {st}. nobody was using it, but still."],
    hydrant: ["there's a hydrant going off on {st}. that's YOUR water bill, boomont.", "free car wash on {st}. it isn't free."],
    tower: ["the water tower's on the ground. i said check the bolts. it's in the minutes.", "if your water's off, look out the window. if there's a tower in your yard, that's why."],
    board: ["somebody knocked over a billboard on {st}. leave the pole. we'll need it for a light."],
    flag: ["who hits a flagpole. who does that."],
    tree: ["there's a tree down on {st}. call it in. i already called it in. call it in anyway.", "that tree was older than the street. it was in better shape too."],
    trash: ["there's trash all over {st}. it's not pickup day. it wasn't pickup day on pickup day either."],
    hood: ["whoever left a car part on {st}, it's still there. so's the pothole that did it."],
    flood: ["it rained and {st}'s a lake. clean the ditches. i'll bring the shovel.", "if you can kayak it, it's not a street.", "water's coming up on {st}. don't drive in it. i can see you driving in it."],
    rain: ["it's raining. go look at your ditch. send me a picture of your ditch."],
    cops: ["there's six police cars on {st} and not one of them's looked at this pothole.", "whatever's going on over on {st}, they're tearing up the grass."],
    fast: ["somebody just did {mph} down {st}. at that speed you don't even feel the potholes. that's not the fix.", "a {car} went by at {mph}. i was standing right there. i was measuring."],
    jump: ["a {car} just jumped off of something on {st}. that's how bad the road is. they'd rather not touch it."],
    ship: ["i don't know what that is over {st} but it doesn't have a permit."],
    train: ["there's a train stopped on {st}. i've been here so long i wrote this whole post. and this part."],
    him: ["just about got run over filming a hole on {st}. got it on video. it's a real nice shot of the hole."],
    nice: ["mlk looks great. do the rest of them like that."],
    night: ["it's dark on {st}. i called about that light. i'm calling again.", "i'm out here with a flashlight looking at {st}. it's worse at night."],
    // nothing going on. he finds something
    any: [
      "found one on {st} with a fish in it. a fish.", "eleven inches deep, that one on {st}. that's not a pothole, that's a floor plan.", "i don't care whose pothole it is. city, county, state. fill it.",
      "the sign on {st} says road work ahead. ahead of what.", "one guy digging on {st}, three guys looking. i counted twice.", "meeting's tuesday. bring a chair. i've got slides.",
      "trash didn't get picked up? comment your street. not your whole life. your street.", "the grass on {st}'s so tall something's living in it. i heard it.", "drove {st} with a cup of coffee. i'm wearing the coffee.",
      "they patched the patch on {st}. there's more patch than street. i'm proposing we call it patch.", "every exit on the loop is exit 409. i've asked about it. they said take exit 409.", "a lady on {st} named her pothole. she wants it left alone. i'm torn.",
      "i'll say it again since nobody read the last one. ditches.", "somebody's got a couch out on {st}. it's a good couch. it's still not allowed.", "{st} got one new cone today. that's the update.",
    ],
  };
  // what people say back. some of the time
  const BACK = ["debbie: what about MY street", "gene: it's been like that since '88", "debbie: come look at my ditch", "tammy: is the taco place open", "gene: who's got a truck", "earl: i hit that one twice", "tammy: following", "earl: that's my couch", "debbie: call me", "gene: somebody ought to run for something"];
  // which thing you broke gets which post
  const KIND = { cone: "cone", wbarrel: "cone", wgate: "cone", barrel: "cone", barricade: "cone", wdigger: "machine", wroller: "machine", wcrane: "machine", wwall: "machine", wtower: "machine", wjohn: "john", powerpole: "pole", lamp: "lamp", finelamp: "lamp", lotlamp: "lamp", lightpole: "lamp", signal: "signal", stop: "stop", hydrant: "hydrant", bighydrant: "hydrant", watertower: "tower", roadboard: "board", itchy: "board", flagpole: "flag", oak: "tree", pear: "tree", pine: "tree", palm: "tree", bin: "trash", dumpster: "trash", bag: "trash" };
  const RANK = { tower: 9, ship: 8, him: 7, flood: 6, signal: 5, pole: 5, hydrant: 5, john: 5, machine: 4, board: 4, cops: 4, jump: 3, fast: 3 };      // when two things happen at once he goes with the bigger one

  // ---------------------------------------------------------------- posting
  const el = n => document.getElementById(n); el("post").firstChild.textContent = NAME; const last = {}, bags = {}; let want = null, wait = 0, up = 0, idle = 70, gap = 25, clock = 0;
  const street = () => { const n = nearestRoad(car.x, car.y, 30, true); return n ? streetName(MAP.names[n.s.r.n]) : ""; };
  function line(k) {
    const st = street(), v = car === player ? "" : car.spec.name.replace(/^the /, ""), mph = Math.round(Math.hypot(car.vx, car.vy) * MPS2MPH), ok = t => (st || !t.includes("{st}")) && (v || !t.includes("{car}"));
    let b = bags[k]; if (!b || !b.some(ok)) b = bags[k] = POSTS[k].map(t => [Math.random(), t]).sort((a, b) => a[0] - b[0]).map(t => t[1]); const i = b.findIndex(ok); if (i < 0) return ""; return b.splice(i, 1)[0].replace("{st}", st).replace("{car}", v).replace("{mph}", mph);
  }
  // something happened. he needs a second to type. words get worked out right now, so it's the street you did it on and not the one you're on when it shows up
  function post(k) {
    if (!POSTS[k] || clock - (last[k] ?? -1e9) < SAME || want && (RANK[want.k] || 1) >= (RANK[k] || 1)) return false; const t = line(k); if (!t) return false; want = { k, t }; wait = rand(2.5, 4.5); return true;
  }
  const quiet = () => S.state !== "play" || S.dead || S.busted || S.enter || S.up || MISSIONS.cur || DEMO.on || STRESS.on || NUDGE.on || BEARD.on || PICK.on || INK.on || HOOPS.on || BOOTH.on || CROWBAR.job || GAME.shop || HUD.mapOpen, taken = () => NUDGE.line || el("toast").classList.contains("on");      // monica never stops talking, so he doesn't wait on her. on a phone his post sits where her line goes
  function hide() { up = 0; el("post").hidden = true; }
  function show() {
    const { k, t } = want; want = null; last[k] = clock; gap = GAP; idle = rand(110, 190); up = STAY + t.length * 0.02;
    el("c-say").textContent = t; const n = Math.random() < 0.12 ? 409 : 12 + Math.random() * 240 | 0; el("c-back").textContent = (Math.random() < 0.55 ? pick(BACK) + "  \u00b7  " : "") + n + " comments"; el("post").hidden = false; SFX.tick();
  }

  // ---------------------------------------------------------------- him
  // a few of the road work spots around town are his, never the interstate. he's on the grass with his phone out, aimed at the hole
  const BITS = [
    ["i'm standing here. i'm looking at it. you're looking at it.", "now watch. here comes a truck.", "SEE that? see what it did to that truck?"],
    ["eleven inches. i measured.", "i've got the ruler in the video so nobody can say anything."],
    ["they told me two weeks.", "i didn't ask which two weeks. that's on me."],
    ["this right here is a hole.", "that right there is the cone for the hole.", "the cone's in the hole."],
    ["how're you doing. you live around here?", "you like this street?", "me neither. comment on it."],
    ["see that ditch? that's a ditch. now look at that one.", "that's not a ditch. that's a garden."],
    ["i'm not mad at these guys. these guys are digging.", "well. he's digging."],
    ["hang on. i've got it sideways.", "ok. starting over. this right here is a hole."],
    ["i was going home an hour ago.", "then i saw this one."],
  ];
  let spots = null, him = null, bag = [], talk = null, rest = 0, lookT = 0, jump = 0, lx = 0, ly = 0;
  function find() {
    const mine = new Set(MAP.roads), out = []; for (const z of WORKS.ZONES) {
      if (z.fast || !mine.has(z.r) || !z.sites[0] || !z.sites[0].crew.length) continue; const h = z.sites[0].h, hole = WORKS.at(z, h, (z.line + z.edge) / 2); if (hole.z > 0.3 || out.some(q => D(q, hole) < 420)) continue;
      for (const [du, off] of [[2, 2.2], [-2, 2.2], [5, 2.4], [-5, 2.4], [0, 3], [7, 1.8], [-7, 1.8]]) {
        const q = WORKS.at(z, h + du, z.edge + z.side * off); if (groundAt(q.x, q.y, 0).z > 0.3 || !FLAGS.free(q.x, q.y, 0.9, 0.9) || z.items.some(o => Math.hypot(o.x - q.x, o.y - q.y) < (/^w[dprc]/.test(o.k) ? 2.6 : 1.3)) || WORLD.posts.some(o => Math.hypot(o.x - q.x, o.y - q.y) < 1)) continue;
        out.push({ x: q.x, y: q.y, a: Math.atan2(hole.x - q.x, -(hole.y - q.y)) }); break;
      }
    }
    return out;
  }
  // phone up in one hand, the other one's pointing at whatever's wrong
  function film(p, a, set, aim, K) {
    const t = U.uT.value, w = Math.sin(t * 2.3) * 0.5 + 0.5, on = p.off || p.down ? null : { q: 9, R: { p: [-0.07, 1.5 + Math.sin(t * 0.9) * 0.015, 0.4], n: [1, 0, 0], f: [0.06, -0.22, 1], q: 30 }, L: Math.sin(t * 0.43) > -0.1 ? { p: [0.27, 1.12 + w * 0.12, 0.5], n: [0, -1, 0], f: [-0.15, -0.35, 1], q: 14 } : { p: [0.24, 0.98, 0.16], n: [-1, 0, 0], f: [0, -0.3, 1], q: 14 } };
    BALLIN.pose(p, a, K, on);
  }
  const drop = () => { const i = people.indexOf(him); if (i >= 0) people.splice(i, 1); him = null; talk = null; };
  function put(s) { him = makePerson(s.x, s.y, { who: "suit", oils: "corky", safe: 1, tall: 1, wide: 1.12, job: "stand", look: s.a, a: s.a, bend: film, shirt: "#8fa9c4", pants: "#4a4338", hair: "#7d7a74" }); him.home = [s.x, s.y]; him.was = him.hp; him.s = s; people.push(him); talk = null; rest = 0; }

  function person(dt) {
    jump = Math.hypot(camX - lx, camY - ly) > 80 ? 0.5 : jump - dt; lx = camX; ly = camY; rest -= dt; if (DEMO.on || STRESS.on) return drop(); if (!spots) spots = find();
    if ((lookT -= dt) < 0 || jump > 0) {
      lookT = 0.5; if (!spots.length) return; const me = { x: camX, y: camY }, s = spots.reduce((a, b) => D(b, me) < D(a, me) ? b : a), ok = q => jump > 0 || NPC.hiddenSpot(q.x, q.y, 3), open = env.hour > 6.5 && env.hour < 21 && !(env.flood > 0.15);
      if (him && (!people.includes(him) || (him.s !== s || !open) && ok(him) && D(him, me) > 60)) drop(); if (!him && open && D(s, me) < 200 && ok(s)) put(s);
    }
    if (!him) return; him.prop = him.off ? "" : "phone"; if (him.off) { if (him.spook > 0 && D(him, car) < 25 && Math.hypot(car.vx, car.vy) > 5) post("him"); talk = null; rest = 4; return; }
    const near = D(him, car) < (car === player ? 8 : 13) && Math.hypot(car.vx, car.vy) < 7, busy = S.stars || S.dead || S.busted || MISSIONS.cur; if (!talk) { if (near && !busy && rest <= 0 && !want) { if (!bag.length) bag = BITS.map(b => [Math.random(), b]).sort((a, b) => a[0] - b[0]).map(b => b[1]); talk = { l: bag.pop(), i: 0, t: 0 }; } return; }
    if (busy || D(him, car) > 24) { talk = null; rest = 8; return; } if ((talk.t -= dt) > 0) return; if (talk.i >= talk.l.length) { talk = null; rest = 16; return; }
    const t = talk.l[talk.i++]; talk.t = 1.7 + t.length * 0.045; HUD.toast(`${talk.i === 1 ? NAME : "corky"}: "${t}"`, talk.t + 0.3);
  }

  // ---------------------------------------------------------------- what he keeps an eye on
  GAME.on.broke.push(k => { const w = KIND[k]; if (w) post(w); }); let fastT = 0, airT = 0, seenT = 0;
  function watch(dt) {
    const v = car === player ? 0 : Math.hypot(car.vx, car.vy); fastT = v > 45 ? fastT + dt : 0; if (fastT > 2.5) { fastT = 0; post("fast"); } airT = v > 12 && car.air > 0 ? airT + dt : 0; if (airT > 1.1) { airT = -9; post("jump"); }
    if ((seenT -= dt) > 0) return; seenT = 1; if (env.flood > 0.12) post("flood"); else if (env.rain > 0.6) post("rain"); if (S.stars >= 3) post("cops"); if (ALIENS.ship && ALIENS.ship.mode === "hunt") post("ship"); if (v > 10 && car.gone_ && Math.random() < 0.04) post("hood");
  }
  hooks.step.push(dt => {
    clock += dt; person(dt); if (up > 0) { if ((up -= dt) <= 0 || quiet()) hide(); return; } if (DEMO.on || STRESS.on || MISSIONS.cur) { want = null; return; } gap -= dt; watch(dt);
    if (want) { if ((wait -= dt) < 0 && gap <= 0 && !quiet() && !taken()) show(); else if (wait < -GAP - 15) want = null; return; }      // old news
    if ((idle -= dt) < 0) { idle = 30; const n = env.hour; const r = nearestRoad(car.x, car.y, 30, true); if (r && r.s.r.nice && post("nice")) return; if ((n > 21.5 || n < 5) && post("night")) return; last.any = -1e9; post("any"); }
  });
  return { NAME, POSTS, BITS, KIND, post, get spots() { return spots || (spots = find()); }, get him() { return him; }, get up() { return up > 0; }, get want() { return want; } };
})();
