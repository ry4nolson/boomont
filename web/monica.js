// monica runs the 911 desk. calm is the whole job: the people calling won't be, so she is. she's kind, she's heard it all, she prays
// for you while she sends three units after you, and "dad gummit" is as strong as it gets. the joke is never her and never her faith.
// she's on the scanner station all the time, and on every radio in town when you're being chased.
// {st} is the street you're on, {road} is some other real street, {car} and {way} are what you're driving and which way.
"use strict";
const MONICA = (() => {
  const M = "monica", C = "caller";
  const CALLS = [
    [[C, "there's a gator on my porch."], [M, "yes ma'am. is he inside the screen or outside the screen?"], [C, "he's ON the screen."], [M, "okay hon, go sit in the back room. unit 12, gator on {road}. be sweet to him."]],
    [["unit 7", "i'm out at HELL."], [M, "10-4. unit 7 is in HELL."], ["unit 7", "it's packed, monica."], [M, "i'm praying for you. get me some tortillas."]],
    [["unit 4", "where's this call at?"], [M, "the far left."], ["unit 4", "of what?"], [M, "it's a bar, four. you know good and well what it is."]],
    [[M, "unit 9, are you still at parched?"], ["unit 9", "yes ma'am. welfare check."], [M, "it's been an hour, hon. tell him farewell."]],
    [[C, "somebody died in the parking lot at market casket."], [M, "oh no. who, baby?"], [C, "my suburban."], [M, "well, praise the lord. i'll send you a tow."]],
    [[M, "911, this is monica."], [C, "yeah let me get two larges."], [M, "sir, this is 911."], [C, "how long's the wait?"], [M, "for you? somebody can be there in four minutes."]],
    [[M, "all units, there's a couch in the middle of i-10."], ["unit 3", "what kind of couch?"], [M, "a nice one, three. don't you even."]],
    [[M, "caller can't find her car at parkfail."], ["unit 5", "same lady?"], [M, "same lady. take her a cold water. she's got three grandbabies and a bad knee."]],
    [[C, "the whole sky's on fire."], [M, "which way are you looking, hon?"], [C, "at the refinery."], [M, "yes sir. it does that."]],
    [[M, "unit 3, small fire at HELL."], ["unit 3", "say again?"], [M, "you heard me. it's the bakery. bring an extinguisher and a good attitude."]],
    [[C, "i need somebody out here right now you blankety blank"], [M, "sir. i've got three units coming and my mama's in heaven listening. now breathe. what's on fire?"]],
    [["unit 12", "monica. i locked my keys in the cruiser."], [M, "dad gummit, twelve."], ["unit 12", "it's running."], [M, "i know it is, hon. i can hear it."]],
    [[M, "loose horse on {road}. brown. answers to biscuit."], ["unit 8", "how do we know that?"], [M, "he called last week."]],
    [[M, "shift change, y'all. there's a casserole in the break room with your names on it. it's one casserole. share."]],
    [[M, "i've got a caller stuck at a four way on {road}. everybody's waving everybody else through. it's been ten minutes."], ["unit 6", "what do you want me to do?"], [M, "go be rude, six. just this once."]],
    [[C, "i think i struck oil."], [M, "where are you, sir?"], [C, "swindletop. under my truck."], [M, "bless your heart. that's your transmission."]],
    [["unit 5", "i'm behind the guy with the stolen tv. he's doing exactly the speed limit."], [M, "then you do exactly the speed limit, five."]],
    [[C, "i'm not supposed to say where i'm at."], [M, "is it the no-tell, hon?"], [C, "how'd you know?"], [M, "unit 9, the no-tell."]],
    [[M, "unit 6, how's that foot?"], ["unit 6", "better, monica. thank you."], [M, "i put you on the prayer list. stay off it. also there's a foot chase on {road}."]],
    [[C, "i heard a gunshot."], [M, "okay. stay inside and stay low for me."], ["unit 2", "it was a transformer."], [M, "it's always a transformer. thank you for going to look, two. every time."]],
    [[C, "there's a man asleep in the drive-thru at whazaburden."], [M, "is he breathing okay?"], [C, "he's snoring. there's nine cars behind him."], [M, "unit 4, wake him up gentle. then get him some coffee."]],
    [["unit 7", "monica, copper thieves again on {road}."], [M, "did they get it?"], ["unit 7", "they got the lights. i can't see anything."], [M, "well don't move, baby. i'll send somebody with a flashlight."]],
    [[C, "my husband's been on the roof for two hours."], [M, "is he stuck or is he hiding?"], [C, "...i'll call you back."], [M, "take your time, hon."]],
    [["unit 8", "i'm at dollar general admission. they've got a raccoon."], [M, "for sale?"], ["unit 8", "no ma'am."], [M, "then he needs to go, eight."]],
    [[M, "all units, church lets out in five minutes. let those folks pull out onto {road}. i'll know if you didn't."]],
    [["unit 2", "guy out here says he's the mayor."], [M, "is he?"], ["unit 2", "he's in a bathrobe."], [M, "that's not a no. be respectful."]],
    [[C, "are y'all busy?"], [M, "never too busy for you. what's going on, hon?"], [C, "nothing. it's just quiet over here."], [M, "well tell me about it. unit 5, somebody's lonely on {road}. go knock and say hey."]],
    [["unit 3", "monica, you ever get rattled?"], [M, "sure. in the car, on the way home. not on the radio."]],
  ];
  const NIGHT = [[[M, "it's a quiet one tonight. don't anybody say it."], ["unit 4", "say what?"], [M, "four. i said don't."]], [["unit 9", "how late are you on, monica?"], [M, "till everybody's home."]]];
  const RAIN = [[[M, "it's coming down, y'all. if the road's under water, turn around. i don't want to meet your mama that way."]], [[C, "there's water in my yard."], [M, "is it in the house, hon?"], [C, "it's looking at the house."], [M, "put your shoes and your papers up high. unit 8's coming to sit with you."]]];
  const FAST = [[[M, "i've got a caller says somebody's doing {mph} down {st}. if you can hear me, hon, slow down. somebody loves you."]], [[M, "that's four calls about a {car} on {st}. baby, wherever it is, it'll still be there."]]];
  const WRECK = [[[M, "report of a wreck on {st}. sit tight, hon. i've got three units coming and i'm praying till they get there."]], [[C, "a {car} just hit everything on {st}."], [M, "is the driver moving?"], [C, "he's still driving."], [M, "well dad gummit."]]];
  const CHASE = { 1: [[[M, "unit 12, {car} on {st}, headed {way}. go have a word."]], [[M, "unit 4, somebody's cutting up on {st}. {car}. be nice first."]]], 2: [[[M, "that {car} on {st} isn't stopping. headed {way}. y'all be careful. i mean it."]]],
    3: [[[M, "send everybody. {car}, {way} on {st}. helicopter's up, and i'm praying for whoever's driving."]]], 4: [[[M, "swat's rolling. hon, if you've got a scanner in there, just pull over. nobody's mad at you."]]], 5: [[[M, "that's every unit i have. y'all come home tonight. you hear me?"]]] };
  const LOST = [[["unit 12", "monica, we lost them."], [M, "dad gummit. well. i hope they get home safe."]], [["unit 5", "they're gone."], [M, "okay. everybody breathe. who's hungry?"]]], GOT = [[["unit 12", "we got them."], [M, "thank you, lord. is everybody okay? are THEY okay?"]]], DOWN = [[[M, "ambulance to {st}. hurry for me, please."]]];

  let q = [], wait = 6, gap = 0, stars = 0, fastT = 0, cool = 0, hit = 0, was = false, deck = [], talking = false; const any = l => l[Math.random() * l.length | 0];
  const next = () => { if (!deck.length) deck = CALLS.map((c, i) => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map(v => v[1]); return deck.pop(); };
  const clean = n => n.split(";")[0].toLowerCase().replace(/^i (\d)/, "i-$1").replace(/^(north|south|east|west) /, "").replace(/ (street|avenue|boulevard|road|drive|parkway|lane)( (north|south|east|west))?$/, "");
  function fill(t) {
    if (!t.includes("{")) return t; const n = nearestRoad(car.x, car.y, 60, true), st = n ? clean(MAP.names[n.s.r.n]) : "the back forty"; let road = st; for (let i = 0; i < 40 && road === st; i++) { const r = MAP.roads[Math.random() * MAP.roads.length | 0]; if (r.n !== undefined && r.c >= 2 && r.c <= 6 && r.c !== 5) road = clean(MAP.names[r.n]); }
    const a = Math.atan2(car.vx, -car.vy), way = ["north", "east", "south", "west"][Math.round(a / (Math.PI / 2) + 4) % 4], v = car === player ? "somebody on foot" : car.spec.name; return t.replace(/\{st\}/g, st).replace(/\{road\}/g, road).replace(/\{way\}/g, way).replace(/\{car\}/g, v).replace(/\{mph\}/g, String(Math.round(Math.hypot(car.vx, car.vy) * MPS2MPH / 5) * 5));
  }
  // her voice is whatever the phone or computer has. no voice on it, and you still get the captions
  let voices = null; const synth = window.speechSynthesis;
  function speak(who, t) { if (!synth) return; try { if (!voices || !voices.length) { const l = synth.getVoices().filter(v => /^en/i.test(v.lang)), f = l.filter(v => /female|samantha|zira|jenny|aria|susan|allison|ava|joanna|google us english/i.test(v.name)); voices = l.length ? [f.find(v => /us/i.test(v.lang)) || f[0] || l[0], l.find(v => /\bmale|david|guy|alex|daniel|fred|mark/i.test(v.name) && !/female/i.test(v.name)) || l[l.length - 1]] : []; } const u = new SpeechSynthesisUtterance(t.replace(/HELL/g, "hell").replace(/i-10/g, "I 10")); const me = who === M; if (voices.length) u.voice = voices[me ? 0 : 1]; u.lang = "en-US"; u.pitch = me ? 1.05 : who === C ? 1.25 : 0.75; u.rate = me ? 0.96 : 1.1; u.volume = clamp(SAVE.vol, 0, 1) * 0.9; u.onstart = () => { talking = true; }; u.onend = u.onerror = () => { talking = false; }; synth.speak(u); } catch (e) {} }
  function hush() { q = []; gap = 0; talking = false; try { synth && synth.cancel(); } catch (e) {} HUD.scan(null); }
  const say = (call, now) => { if (now) hush(); q.push(...call); };
  function step(dt) {
    const S = GAME.S, on = SFX.scanner && car !== player && !S.dead; cool -= dt; hit = Math.max(0, hit - dt);
    // chases go out to everybody
    if (S.stars !== stars) { const up = S.stars > stars; if (up) say(any(CHASE[Math.min(5, S.stars)]), true); else if (!S.stars && !S.dead && !S.busted) say(any(LOST), true); stars = S.stars; wait = 14; }
    if (was && !on && !stars && !q.fromChase && !S.dead && !S.busted && cool < 0) hush(); if (on && !was) wait = Math.min(wait, 2.5); was = on;
    if (on && !stars) {
      const sp = Math.hypot(car.vx, car.vy); fastT = sp > 42 ? fastT + dt : 0; if (cool < 0 && !q.length && gap <= 0) { if (hit) { cool = 75; hit = 0; say(any(WRECK)); wait = 16; } else if (fastT > 3) { cool = 60; say(any(FAST)); wait = 16; } }
      if (!q.length && gap <= 0 && (wait -= dt) < 0) { wait = 9 + Math.random() * 12; say(env.rain > 0.5 && Math.random() < 0.35 ? any(RAIN) : (env.hour > 21 || env.hour < 5) && Math.random() < 0.2 ? any(NIGHT) : next()); }
    }
    if (gap > 0) { gap -= dt; if (gap < 0.6 && talking && gap > -4) gap = 0.6; if (gap <= 0) HUD.scan(null); }
    if (gap <= 0 && q.length) { const [who, raw] = q.shift(), t = fill(raw); gap = 1.5 + t.length * 0.055; HUD.scan(who, t); SFX.squelch(); speak(who, t); }
  }
  hooks.step.push(step); GAME.on.crash.push(n => { if (n > 13) hit = 4; }); GAME.on.death.push(how => { cool = 8; stars = 0; say(any(how === "busted" ? GOT : DOWN), true); });
  return { say, hush, CALLS, get queue() { return q; } };
})();
