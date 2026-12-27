// L. all black, in southeast texas, at the skate plaza downtown. boots, tights, the band shirt nobody can read. it's fine. it's a dry heat (it isn't).
// somebody else can have the job: change WHO. somewhere else to stand: change SPOT.
"use strict";
const GOTH = (() => {
  const S = GAME.S, NAME = "L", WHO = { who: "goth", sub: "tank", shirt: "#141416", pants: "#141416", hair: "#0d0c0f", tall: 1, wide: 1 }, SPOT = { ...PLAZA.at(-2.55, 20.2), a: PLAZA.OUT - 0.15 }, OPEN = 10, CLOSE = 22;
  // one of these the first time you walk up, then the rest in no order. keep them short, they have to fit on a phone
  const BITS = [
    ["yes. i'm hot.", "everybody asks. nobody brings a fan."],
    ["the shirt? it's a band.", "it says boomont.", "you've got to kind of squint."],
    ["it's called pretty flat.", "it's the only hill downtown."],
    ["it's just L.", "no, it's not short for anything."],
    ["these boots weigh nine pounds. each.", "i've cleared the seven stairs in them once."],
    ["people think i'm sad.", "i'm having a great day. nobody's fallen yet."],
    ["somebody drove a truck in there once.", "best trick anybody's landed all year."],
    ["my favorite color? black.", "second favorite's that sky right before it floods."],
    ["it's eyeliner. it's waterproof.", "it's not humidity proof. nothing is."],
    ["concrete's a hundred and forty degrees.", "so nobody stays down for long."],
    ["the refinery at night, though.", "all those lights. the big flame.", "prettiest thing in town."],
    ["somebody asked if i was in a play.", "i said yeah. it's called tuesday."],
  ];
  const DARK = [["finally. my time.", "the mosquitoes think so too."], ["see? now i match."]], WET = [["now THIS is weather.", "i've been waiting all week."], ["everybody else ran inside.", "cowards."]];
  let her = null, t = 0, play = null, rest = 0, bag = [], lx = 0, ly = 0, jump = 0, met = 0; const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), here = () => her && people.includes(her) && !her.down;
  const drop = () => { const i = her ? people.indexOf(her) : -1; if (i >= 0 && !her.down) people.splice(i, 1); her = null; play = null; };
  const deal = l => l.map(b => [Math.random(), b]).sort((a, b) => a[0] - b[0]).map(b => b[1]);
  function bit() {
    if (!met) { met = 1; bag = deal(BITS.slice(1)); return BITS[0]; } if (env.rain > 0.3 && Math.random() < 0.6) return pick(WET); if ((env.hour > 20 || env.hour < 6) && Math.random() < 0.4) return pick(DARK);
    if (!bag.length) bag = deal(BITS); return bag.pop();
  }
  hooks.ready.push(() => FOLK.lend(WHO.who, WHO.sub, () => SPOT));      // the body comes down when you get close (people.js)
  hooks.step.push(dt => {
    rest -= dt; jump = Math.hypot(camX - lx, camY - ly) > 80 ? 0.5 : jump - dt; lx = camX; ly = camY; if (DEMO.on || STRESS.on) return drop();
    if ((t -= dt) < 0 || jump > 0) {
      t = 0.5; const d = Math.hypot(camX - SPOT.x, camY - SPOT.y), open = env.hour > OPEN && env.hour < CLOSE && !(env.flood > 0.15), unseen = jump > 0 || NPC.hiddenSpot(SPOT.x, SPOT.y, 3);
      if (her && (d > 260 || !here() && d > 60 && unseen || here() && !open && unseen)) drop();
      if (!her && open && d < 200 && unseen) { her = makePerson(SPOT.x, SPOT.y, { ...WHO, job: "stand", look: SPOT.a, a: SPOT.a, oils: "goth" }); her.home = [SPOT.x, SPOT.y]; her.was = her.hp; people.push(her); rest = 0; }      // oils.js knows how to stand somewhere, run from a car and walk back. hush is hands down, nobody's talking
    }
    if (!here()) { play = null; return; } her.hush = !play; if (her.body) { her.body.hair = WHO.hair; her.body.way = 3; her.shirt = WHO.shirt; her.pants = WHO.pants; }
    if (her.off) { play = null; rest = 4; return; }
    const d = D(her, car), busy = S.stars || S.dead || S.busted || MISSIONS.cur || BOOTH.on;
    if (!play) { if (d < (car === player ? 7 : 11) && Math.hypot(car.vx, car.vy) < 7 && !busy && rest <= 0 && !POPS.few()) play = { l: bit(), i: 0, t: 0 }; return; }
    if (busy || d > 22) { play = null; rest = 8; return; } if (HUD.cut && play.i && play.t > 0) { play.i--; play.t = 0; } if ((play.t -= dt) > 0) return;
    if (play.i >= play.l.length) { play = null; rest = 16; return; }
    const q = play.l[play.i], long = 1.7 + q.length * 0.045; if (HUD.chat(play.i ? `"${q}"` : `${NAME}: "${q}"`, long + 0.3)) { play.i++; play.t = long; }
  });
  return { NAME, WHO, SPOT, BITS, DARK, WET, get her() { return her; } };
})();
