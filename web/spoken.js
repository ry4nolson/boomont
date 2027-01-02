// everybody in the missions talks out loud. the words are still in missions.js (and hoops.js), this is the list of which ones got recorded. whatever comes up on the screen, if it's in here, you hear it.
// so if you change a line in a mission, change it here and record it again. till then it goes quiet, the words still show up. boudin & backroads has its own, in boudin.js. `node tools/spokencheck.js` makes sure the two match.
// nothing needs it before the title, so main.js gets it after. the recordings are web/voices/jobs, and they come down when the job starts.
"use strict";
window.SPOKEN = (() => {
  // who says what, by job. the file's named for the job, who it is and which line, counting from 0: clean-boss-2.mp3. yours come twice, an m and an f
  const SAID = {
    gator: {
      animal: ["animal control is short a driver. take the truck.", "someone's got a gator on their doormat near the port. go get it.", "there it is. pick it up. gently.", "put it in the bed before it thinks about it", "it's got a fishing hook in its mouth. vet's downtown. drive nice, crashing and speeding make it mad.", "hook's out. hellabrat bayou's too far. turn it loose at the nachos river."],
    },
    k9: {
      phone: ["that cruiser's running and nobody's in it. perfect.", "there's a dog in the back. lose the cops. don't hurt the dog.", "take him down to the south end of downleaux. somebody'll find him."],
    },
    tv: {
      phone: ["65 inches, wide open doors, nobody looking. grab it.", "it goes in the car. it doesn't fit. it goes in the car.", "drive it home. do not speed.", "take the tv home. do not break the speed limit.", "they found you anyway. get out and take the tv.", "run it to the apartment"],
    },
    copper: {
      phone: ["three spools of copper around this complex. go get the first one.", "load it in the red truck", "two more", "last one", "that's all of it. go.", "scrap yard. they're all looking for a red pickup. outrun them, or get it painted at a green s on the map. $100."],
    },
    wheel: {
      phone: ["the column's already popped. usb cable's on the floor.", "the helicopter's got you and this car won't do 65. outlast it."],
    },
    harvey: {
      roof: ["god bless you", "it's cold! it's cold water!", "tell my mama i'm on the roof of my car", "you got any chips?", "i love you, truck man", "it's wet. everything's wet. thank you", "that's my good side, throw it again", "y'all got a boat in there?", "you're the best thing i've seen since tuesday"],
    },
    drums: {
      boss: ["boss: i put some barrels in the ground around town. for safekeeping.", "boss: the label said don't open it. i respected that.", "boss: the state calls it dumping. i call it planting.", "boss: so far, lawyers."],
      you: ["you: what's in them?", "you: what'd you think was gonna grow?"],
    },
    booth: {
      booth: ["the booth wants action shots. take the pink one.", "first one's in the air. end of the street, jump the interstate. 60 or better.", "got it. your mouth was open.", "now one sideways. tap slide in a turn and stay on the gas.", "that one's going over the fireplace.", "last one needs a cop in it. let one get close.", "the officer wants a copy. you're free to go.", "back to the booth. park on the platform for the big one.", "hold still. don't blink."],
    },
    clean: {
      boss: ["boss: sit down. don't eat in front of me.", "boss: i need a pickup. out at the colonoscopy.", "boss: it'll clean a man out by morning.", "boss: i haven't eaten since yesterday. don't be late.", "boss: it's for tomorrow. 8 am. i'm 45 now.", "boss: a gallon of it. tonight. pray for me."],
      you: ["you: is it the good stuff?", "you: it got all over the cops. what is this stuff?", "you: the pickup at the colonoscopy was for a colonoscopy?"],
      taxes: ["guy: what stuff? i'm here for my taxes."],
      wire: ["guy: i love crimes. say it again, but into my shirt."],
      glove: ["he snaps a glove. \"relax. it's in the box.\""],
    },
    dues: {
      treasurer: ["the treasurer: your dues are late and so's your jumper.", "the treasurer: put it on your account.", "the treasurer: that's a processing fee.", "the treasurer: i'm going to need a receipt.", "the treasurer: that's not in the budget.", "the treasurer: i'm just a volunteer.", "the treasurer: game. pay up.", "the treasurer: denied.", "the treasurer: you didn't file for that.", "the treasurer: not without a permit."],
      secretary: ["the secretary: let the minutes show you got cooked.", "the secretary: so noted.", "the secretary: motion carries.", "the secretary: i'm not writing that down.", "the secretary: strike that.", "the secretary: i resign.", "the secretary: game. pay up.", "the secretary: denied.", "the secretary: you didn't file for that.", "the secretary: not without a permit."],
      president: ["the president: that hoop's four inches over code. so am i.", "the president: all in favor? me.", "the president: that's going in the newsletter.", "the president: who approved that?", "the president: i know your landlord.", "the president: this isn't over. there's a meeting tuesday.", "the president: game. pay up.", "the president: denied.", "the president: you didn't file for that.", "the president: not without a permit.", "the president: all in favor of beating them up?"],
    },
    lever: {
      volunteer: ["volunteer: the county gave effoff another tax break.", "volunteer: so effoff gave the county a statue. of effoff's boss.", "volunteer: you did. do you have a truck?", "volunteer: here's a loaner crowbar. go get our money back."],
      you: ["you: who paid for that?", "you: i have access to trucks."],
      crowd: ["what do we want? roads!", "when do we want it? 2030 at the latest!", "no kings! no crowns! no tax breaks!", "hey hey! ho ho! slow down! ow! ho!"],
    },
    hair: {
      thing: ["thing: i have a meeting!", "thing: it's machine washable!", "thing: that's a school zone!", "thing: do you know what this does to my hair!", "thing: i pay taxes!", "thing: okay. okay. you got me.", "thing: i sell insurance. the zipper's been stuck since halloween.", "thing: just get the hair out of it. use the comb.", "him: oh that's nice. that's air.", "him: i'm not taking it to work. do you have flood coverage?"],
      you: ["you: is there somebody in there?", "you: it's december.", "you: why am i wearing it?"],
    },
    bees: {
      trucker: ["driver: i took the turn a little fast.", "driver: it's two million, give or take. mostly take.", "driver: queen's in that one. they want their queen back.", "driver: a bee goes about 15. a mad one goes about 55.", "driver: beekeeper's up in slumbertown. i'd hurry.", "driver: how many you got left?", "driver: well, the beekeeper's gonna."],
      you: ["you: there's one in here. it's just looking at me.", "you: i'm not counting them.", "you: all two million.", "you: ow."],
      cop: ["cop: nope. nope. nope nope nope."],
      clerk: ["clerk: we're open. the sign's just wrong."],
      beekeeper: ["beekeeper: is that all of them?", "beekeeper: i count 1,999,999."],
    },
    deep: {
      lost: ["driver: my phone said go straight.", "driver: it says i've arrived.", "driver: it's telling me to go straight again.", "driver: ok. i'm deleting it."],
      suv: ["driver: it's got all wheel drive.", "driver: all four of them got wet."],
      red: ["driver: everybody else is doing it.", "driver: why's everybody else doing it."],
      van: ["driver: it's got to be there by two.", "driver: it's damp. it still counts."],
    },
  };
  const PHONE = { animal: 1, phone: 1 }, BOOK = {};      // these two are on the phone, everybody else is standing there
  for (const job in SAID) { const b = BOOK[job] = new Map(); for (const who in SAID[job]) SAID[job][who].forEach((t, i) => b.set(t, { f: `${job}-${who}-${i}`, who })); }
  const file = (l, her = player.her) => `voices/jobs/${l.f}${l.who === "you" ? (her ? "f" : "m") : ""}.mp3`, files = (job, her) => [...BOOK[job].values()].map(l => file(l, her));

  let run = null, q = [], end = 0, going = 0, turn = 0, long = 0, told = new Set(); const now = () => SFX.kit ? SFX.kit.ac.currentTime : 0, step = () => { const m = MISSIONS.cur; return m && m.steps && m.steps[m.i]; }, on = () => going > 0 || end > now();
  // the hoa plays whether you're on the job or not, and when they block you it's whoever you're playing
  function find(t) { const m = MISSIONS.cur, g = HOOPS.game, b = m ? BOOK[m.d.id] : g && g.on ? BOOK.dues : null; return b && (b.get(t) || g && g.k && b.get(`${g.k.n}: ${t}`)) || null; }
  // a job just started or just ended. a new one gets its recordings down and forgets what you've heard
  function fresh() { const m = MISSIONS.cur; if (m === run) return; run = m; q = []; told.clear(); if (m && BOOK[m.d.id]) SFX.warm(files(m.d.id)); }
  const toast = HUD.toast, objective = HUD.objective;
  // one at a time. if somebody's still talking it waits, and if it waits too long nobody needs to hear it. what to do next waits as long as it's still what to do next
  function hear(t, s) { fresh(); const l = SFX.on && find(t); if (l) { q.push({ l, t, s, at: now(), step: step() }); pump(); } }
  function pump() {
    while (q.length && !on()) {
      const o = q.shift(); if (o.s ? now() - o.at > 5 : o.step !== step()) continue; if (!o.s) told.add(o.t); const me = ++turn; going++; long = 0; if (MONICA.talking) MONICA.hush();
      SFX.speak([file(o.l)], PHONE[o.l.who] ? 1 : 2).then(d => { if (me !== turn) return; going = 0; end = d ? now() + d : 0; if (d && o.s) toast(o.t, Math.max(o.s, d + 0.3)); });      // the words stay up till they're done saying it
    }
  }
  function stop() { const was = on(); q = []; turn++; going = end = 0; if (was) SFX.quiet(); }
  HUD.toast = (t, s) => { toast(t, s); hear(t, s || 2.6); };
  // what to do next. it comes up again every time you get out and back in, you only hear it once
  HUD.objective = t => { objective(t); fresh(); if (t && MISSIONS.cur && !told.has(t) && !q.some(o => o.t === t)) hear(t, 0); };
  // nobody's got more than that to say. so the recording never showed up, or a phone call stopped the sound. some jobs wait on them to finish, and that'd be forever
  hooks.step.push(dt => { fresh(); if (!on()) long = 0; else if ((long += dt) > 12) { turn++; going = end = long = 0; } pump(); });
  return { SAID, BOOK, file, files, stop, find, get on() { return on(); }, get queue() { return q; } };
})();
