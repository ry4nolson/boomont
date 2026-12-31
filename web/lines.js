// everything said over the 911 radio. monica, carolyn, the callers and the units. web/monica.js decides when, tools/voices.js records it.
// monica is calm because the people calling won't be. she's kind, she's heard it all, she prays for you while she sends three units
// after you, and "dad gummit" is as strong as it gets. the joke is never her and never her faith.
// carolyn's the other dispatcher. quick, dry, known everybody forever. same rules, the joke is never her. she doesn't get {st} lines, every street would need recording again.
// they never call somebody by a bare number. "stay with him, five" sounds wrong out loud. say "unit 5" up front, or leave it off.
// {st} is the street you're on, {road} is one of ROADS, {car} and {way} are what you're driving and which way, {mph} is how fast.
// a | is where she takes a breath. each side is its own recording, so a street name can drop in without wrecking the sentence. a street nobody's recorded gets skipped.
// change a line and it goes quiet (captions still work) until somebody records it again: node tools/voices.js
"use strict";
const LINES = (() => {
  const M = "monica", C = "caller", K = "carolyn";
  const CALLS = [
    [[C, "there's a gator on my porch."], [M, "yes ma'am. is he inside the screen or outside the screen?"], [C, "he's ON the screen."], [M, "okay hon, go sit in the back room. unit 12, gator on {road}. be sweet to him."]],
    [["unit 7", "i'm out at HELL."], [M, "10-4. unit 7 is in HELL."], ["unit 7", "it's packed, monica."], [M, "i'm praying for you. get me some tortillas."]],
    [["unit 4", "where's this call at?"], [M, "the far left."], ["unit 4", "of what?"], [M, "it's a bar. you know good and well what it is."]],
    [[M, "unit 9, are you still at parched?"], ["unit 9", "yes ma'am. welfare check."], [M, "it's been an hour, hon. tell him farewell."]],
    [[C, "somebody died in the parking lot at marked casket."], [M, "oh no. who, baby?"], [C, "my suburban."], [M, "well, praise the lord. i'll send you a tow."]],
    [[M, "911, this is monica."], [C, "yeah let me get two larges."], [M, "sir, this is 911."], [C, "how long's the wait?"], [M, "for you? somebody can be there in four minutes."]],
    [[M, "all units, there's a couch in the middle of i-10."], ["unit 3", "what kind of couch?"], [M, "a nice one. don't you even."]],
    [[M, "caller can't find her car at parkfail."], ["unit 5", "same lady?"], [M, "same lady. take her a cold water. she's got three grandbabies and a bad knee."]],
    [[C, "something smells awful out here."], [M, "where are you, hon?"], [C, "corner of foul and odor."], [M, "well. yes ma'am."]],
    [[C, "the whole sky's on fire."], [M, "which way are you looking, hon?"], [C, "at the refinery."], [M, "yes sir. it does that."]],
    [[M, "unit 3, small fire at HELL."], ["unit 3", "say again?"], [M, "you heard me. it's the bakery. bring an extinguisher and a good attitude."]],
    [[C, "i need somebody out here right now you blankety blank"], [M, "sir. i've got three units coming and my mama's in heaven listening. now breathe. what's on fire?"]],
    [["unit 12", "monica. i locked my keys in the cruiser."], [M, "dad gummit. again?"], ["unit 12", "it's running."], [M, "i know it is, hon. i can hear it."]],
    [[M, "loose horse on {road}. brown. answers to biscuit."], ["unit 8", "how do we know that?"], [M, "he called last week."]],
    [[M, "shift change, y'all. there's a casserole in the break room with your names on it. it's one casserole. share."]],
    [[M, "i've got a caller stuck at a four way on {road}. everybody's waving everybody else through. it's been ten minutes."], ["unit 6", "what do you want me to do?"], [M, "unit 6, go be rude. just this once."]],
    [[C, "i think i struck oil."], [M, "where are you, sir?"], [C, "swindletop. under my truck."], [M, "bless your heart. that's your transmission."]],
    [["unit 5", "i'm behind the guy with the stolen tv. he's doing exactly the speed limit."], [M, "then you do exactly the speed limit too."]],
    [[C, "i'm not supposed to say where i'm at."], [M, "is it the no-tell, hon?"], [C, "how'd you know?"], [M, "unit 9, the no-tell."]],
    [[M, "unit 6, how's that foot?"], ["unit 6", "better, monica. thank you."], [M, "i put you on the prayer list. stay off it. also there's a foot chase on {road}."]],
    [[C, "i heard a gunshot."], [M, "okay. stay inside and stay low for me."], ["unit 2", "it was a transformer."], [M, "it's always a transformer. thank you for going to look. every time."]],
    [[C, "there's a man asleep in the drive-thru at whazaburden."], [M, "is he breathing okay?"], [C, "he's snoring. there's nine cars behind him."], [M, "unit 4, wake him up gentle. then get him some coffee."]],
    [["unit 7", "monica, copper thieves again on {road}."], [M, "did they get it?"], ["unit 7", "they got the lights. i can't see anything."], [M, "well don't move, baby. i'll send somebody with a flashlight."]],
    [[C, "my husband's been on the roof for two hours."], [M, "is he stuck or is he hiding?"], [C, "...i'll call you back."], [M, "take your time, hon."]],
    [["unit 8", "i'm at the used to be a dollar. they've got a raccoon."], [M, "for sale?"], ["unit 8", "no ma'am."], [M, "then he needs to go."]],
    [[M, "all units, church lets out in five minutes. let those folks pull out onto {road}. i'll know if you didn't."]],
    [["unit 2", "guy out here says he's the mayor."], [M, "is he?"], ["unit 2", "he's in a bathrobe."], [M, "that's not a no. be respectful."]],
    [[C, "are y'all busy?"], [M, "never too busy for you. what's going on, hon?"], [C, "nothing. it's just quiet over here."], [M, "well tell me about it. unit 5, somebody's lonely on {road}. go knock and say hey."]],
    [["unit 3", "monica, you ever get rattled?"], [M, "sure. in the car, on the way home. not on the radio."]],
    [[C, "there's a man doing donuts in the parkfail parking lot."], [M, "what's he driving, hon?"], [C, "i think he built it himself. he's having the best day of his life."], [M, "oh no. that's my son."]],
    [["unit 5", "monica, i've got a guy here says his mama works dispatch."], [M, "what'd he do?"], ["unit 5", "nothing yet."], [M, "oh no. i think that's my son. stay with him for me."]],
    [[C, "is this monica?"], [K, "this is carolyn, baby. monica's at lunch."], [C, "i'll call back."], [K, "sir. is something on fire?"], [C, "a little."]],
    [[C, "there's a strange car parked in front of my house."], [K, "what color is it?"], [C, "blue."], [K, "sir, what color's yours?"], [C, "...have a good night."]],
    [["unit 7", "carolyn, the lights are out at parkfail again."], [K, "then how'd you find it?"], ["unit 7", "i hit it."]],
    [["unit 2", "carolyn, do we have a code for this?"], [K, "for what?"], ["unit 2", "there's a goat in the bounce house."], [K, "no. you're going to have to use your words."]],
    [["unit 9", "carolyn, can i go home early?"], [K, "can i?"], ["unit 9", "no ma'am."], [K, "well there you go."]],
    [[M, "carolyn, you want to take this one?"], [K, "who is it?"], [M, "the man with the peacock."], [K, "no ma'am. i had him tuesday."]],
    [[K, "monica, did you eat?"], [M, "i had a cracker."], [K, "unit 4, bring monica a plate."]],
    [[K, "all units, somebody left a boat on {road}."], ["unit 3", "on a trailer?"], [K, "no."]],
    [[M, "carolyn, who's that on i-10 with his head out the window?"], [K, "monica. that's your son."], [M, "oh no."]],
    // the singing is really her, she recorded it for the game. those two aren't elevenlabs, see "sung" in tools/voices/cast.json
    [[K, "(singing amazing grace)"], ["unit 4", "carolyn, your mic's open. don't stop."], [K, "(still singing)"], [M, "all units, hold your traffic. she's got another verse."]],
  ];
  const NIGHT = [[[M, "it's a quiet one tonight. don't anybody say it."], ["unit 4", "say what?"], [M, "unit 4. i said don't."]], [["unit 9", "how late are you on, monica?"], [M, "till everybody's home."]]];
  const RAIN = [[[M, "it's coming down, y'all. if the road's under water, turn around. i don't want to meet your mama that way."]], [[C, "there's water in my yard."], [M, "is it in the house, hon?"], [C, "it's looking at the house."], [M, "put your shoes and your papers up high. unit 8's coming to sit with you."]]];
  const FAST = [[[M, "i've got a caller says somebody's doing {mph}.| on {st}.| if you can hear me, hon, slow down. somebody loves you."]], [[M, "that's four calls.| it's {car}.| on {st}.| baby, wherever it is, it'll still be there."]]];
  const WRECK = [[[M, "i've got a report of a wreck.| on {st}.| sit tight, hon. i've got three units coming and i'm praying till they get there."]], [[C, "somebody just hit everything on this street."], [M, "is the driver moving?"], [C, "he's still driving."], [M, "well dad gummit."]]];
  const CHASE = { 1: [[[M, "unit 12.| it's {car}.| on {st}.| headed {way}.| go have a word."]], [[M, "unit 4. somebody's cutting up.| on {st}.| it's {car}.| be nice first."]]], 2: [[[M, "it's {car}.| not stopping.| on {st}.| headed {way}.| y'all be careful. i mean it."]]],
    3: [[[M, "send everybody.| it's {car}.| on {st}.| headed {way}.| helicopter's up, and i'm praying for whoever's driving."]]], 4: [[[M, "swat's rolling. hon, if you've got a scanner in there, just pull over. nobody's mad at you."]]], 5: [[[M, "that's every unit i have. y'all come home tonight. you hear me?"]]] };
  const LOST = [[["unit 12", "monica, we lost them."], [M, "dad gummit. well. i hope they get home safe."]], [["unit 5", "they're gone."], [M, "okay. everybody breathe. who's hungry?"]]], GOT = [[["unit 12", "we got them."], [M, "thank you, lord. is everybody okay? are THEY okay?"]]], DOWN = [[[M, "i need an ambulance.| on {st}.| hurry for me, please."]]];
  // when it might be her son. one of these goes on the end of the regular call, and not often (monica.js). car is for when it's the rat rod and there's no maybe about it
  const SON = {
    fast: [[[M, "hold on. i think that's my son. oh no."], ["unit 4", "you want me to pull him over?"], [M, "no. i want you to tell him i saw it."]]],
    car: [[[M, "i know that car. oh no. that's my son."], ["unit 6", "how do you know, monica?"], [M, "it was in my driveway for two years."]]],
    wreck: [[[M, "please don't be my son. please don't be my son."], ["unit 8", "he's waving at me, monica."], [M, "oh no. that's him."]]],
    chase: [[[M, "wait a minute. i think that's my son. oh no."], ["unit 12", "you want us to back off?"], [M, "no. go get him. he didn't call me sunday."]], [[M, "lord, please let that be somebody else's boy."], ["unit 3", "he just used his blinker."], [M, "oh no. i taught him that."]],
      [[K, "monica, you might want to sit down."], [M, "why?"], [K, "i've known that boy thirty years. i know how he takes a corner."], [M, "oh no."]]],
    hot: [[[M, "that's my baby. nobody hurt him. that's my job."]]],
    lost: [[[M, "if that was my son, he's coming to supper and he's explaining himself."]]],
    got: [[["unit 12", "monica, he says you're his mama."], [M, "oh no. well, buckle him up. and tell him to sit up straight."]], [[K, "monica, your son's on line two."], [M, "oh no. tell him i'm working."]]],
  };
  // porch gator, when a train's got you stopped and the clock quits (missions.js)
  const TRAIN = [[M, "well, you're caught by the train. i'll call the vet and tell 'em you're gonna be late."]];
  // after porch gator pays out. it points at the next job, so it's only said while that one's still waiting (`bye` in missions.js)
  const GATOR = [[M, "thank you for getting him home, hon. if you're not busy, one of my units left his car running and nobody's in it."]];
  // {road} calls are recorded whole, two streets each, so nothing gets stitched
  const ROADS = ["felon", "colder", "washyursister", "libre", "croakland", "crockpot", "verge of tears", "pearl clutcher", "mangolia", "fat chance", "two grand", "downleaux"];
  const all = [CALLS, NIGHT, RAIN, FAST, WRECK, ...Object.values(CHASE), LOST, GOT, DOWN, ...Object.values(SON), [TRAIN, GATOR]].flat(2), roads = new Map(); for (const [, t] of all) if (t.includes("{road}")) { const i = roads.size * 2; roads.set(t, [0, 1].map(k => ROADS[(i + k) % ROADS.length])); }
  const MPH = [90, 170], WAYS = ["north", "east", "south", "west"], LOSTST = "the back forty";      // LOSTST is anywhere there's no street
  const a = n => /^(the|somebody) /.test(n) ? n : (/^([aeiou]|f\d)/.test(n) ? "an " : "a ") + n;
  return { M, C, CALLS, NIGHT, RAIN, FAST, WRECK, CHASE, LOST, GOT, DOWN, SON, TRAIN, GATOR, MPH, WAYS, LOSTST, all, roads, a, foot: "somebody on foot" };
})();
