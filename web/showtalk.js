// monica on the new year's eve fireworks. what she says and when. the show itself is somebody else's file, this only reads its clock (`show()` below is the one place that does).
// the recordings are web/voices/fireworks, made by hand on december 31, 2026, the last day that voice was around. so don't change the words. tools/voices.js doesn't know about them and leaves them alone.
"use strict";
const SHOWTALK = window.SHOWTALK = (() => {
  // what she says, and which recording it is. captions are the same words
  const T = {
    tonight: [1, "there's a big fireworks show downtown tonight, y'all. eight o'clock, our time."], early: [2, "if you're going to the show tonight, go early. parking's going to be a mess."],
    ten: [3, "the fireworks start in about ten minutes, y'all. downtown, by the river."], minute: [4, "one more minute, y'all. if you're driving, pull over and look up."],
    go: [5, "there they go. all units, y'all can look up. just for a minute."], noise: [6, "if you're calling about the noise downtown, that's the show, hon. it's supposed to do that."], flares: [7, "if you see fire at the refinery, that's part of the show. i called and asked."],
    over: [8, "that's the show, y'all. let people out of the parking lot. be nice."], rest: [9, "the show's over, hon. the rest of these are illegal."],
  };
  // nobody follows the law
  const LAW = {
    hear: [10, "yes, ma'am. i hear them too. that's fireworks."], illegal: [11, "fireworks are illegal in the city limits, y'all. i know you can't hear me over them."], whole: [12, "all units, i've got a fireworks complaint. it's the whole city."],
    forty: [13, "i've had forty calls about fireworks, and it's not even dark yet."], fence: [14, "sir, if your fence is on fire, that's not a fireworks call anymore."], pro: [15, "he says he's a professional. he's holding it in his hand."],
    tramp: [16, "they're shooting them off a trampoline. dad gummit."], dog: [17, "if your dog's hiding in the bathtub, leave him be. he's got the right idea."], ticket: [18, "we can't write everybody a ticket, hon. i did the math."],
  };
  const M = LINES.M, one = q => [[M, q[1]]], clips = {}; for (const [n, t] of [...Object.values(T), ...Object.values(LAW)]) clips[`${M}: ${t}`] = `fireworks/${n}.mp3`;

  // seconds till it starts (under zero once it has), is it going, are the refinery's flares going, are people shooting off their own. null means there's no show
  const show = () => { const s = window.SHOW; return s ? { left: s.left, on: !!s.on, finale: !!s.finale, strays: !!s.strays } : null; };

  // ---------------------------------------------------------------- when she says it
  // the show's lines go out on any station, once each every time it runs. you can replay it all day. the ones while it's going, on foot too: that's where you'd be standing. never on a job, never with cops on you. the ones that can't wait cut off whatever call's on
  const said = new Set(); let look = 0, drove = 0, gap = 0, moan = 240, was = false, ended = 0, next = 0, hot = false, deck = [];
  const AIR = [[0, "go"], [9, "any"], [18, "noise"], [27, "any"], [34, "any"], [41.2, "flares"], [50, "any"]];      // seconds in, and which one. any is one of the complaints
  // get the recordings down ahead of time, a phone's busy enough once it starts
  const warm = () => { if (hot) return; hot = true; for (const f of Object.values(clips)) fetch("voices/" + f).catch(() => {}); };
  const clear = () => GAME.S.state === "play" && !DEMO.on && !STRESS.on && !MISSIONS.cur && !MAIN.busy() && !GAME.S.stars && !GAME.S.dead && !GAME.S.busted && (was || !NUDGE.line);      // a job calling waits for the show, she doesn't
  const dark = () => env.hour > 19 || env.hour < 6, once = (k, now) => { if (said.has(k)) return false; said.add(k); gap = 20; MONICA.say(one(T[k]), now); return true; };
  function law() { const ok = k => k !== "forty" || !dark(); if (!deck.some(ok)) deck = Object.keys(LAW).map(k => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map(v => v[1]); const i = deck.findIndex(ok); return one(LAW[deck.splice(i, 1)[0]]); }
  // on the scanner, about one call in three is fireworks while they're going off
  const pick = () => { const s = show(); return s && s.strays && !MISSIONS.cur && Math.random() < 0.34 ? law() : null; };
  function tick() {
    const s = show(); if (!s) return; gap--; moan--; if (s.on && !was) { said.delete("over"); next = 0; ended = 0; } if (was && !s.on) ended = 1; else if (ended) ended++; was = s.on;
    if (!clear()) return; const foot = car === player, busy = MONICA.busy || gap > 0; if (!foot) drove++;
    // the minute it's going, she's on most of it. it goes by the show's own clock, so a slow phone gets every one. a late one's skipped, and they're far enough apart to not talk over each other
    const room = gap <= 14; if (!s.on && s.left > 0 && s.left < 70) warm(); if (s.on) { const t = -s.left; let k = ""; while (next < AIR.length && t >= AIR[next][0]) { k = t < AIR[next][0] + 6 ? AIR[next][1] : ""; next++; } if (k === "any") { gap = 20; MONICA.say(law(), true); } else if (k) { said.delete(k); once(k, true); } return; }
    if (ended && ended < 90 && room && once("over", true)) return; if (s.left > 35 && s.left < 70 && once("minute", true)) return; if (s.left > 480 && s.left < 690 && once("ten", true)) return; if (busy) return;
    if (ended > 150 && ended < 900 && s.left < 0 && s.strays && once("rest")) return;
    if (foot || s.left > 0 && s.left < 120) return;
    if (s.left > 900 && s.left < 64800) { if (drove > 80 && once("tonight")) return; if (drove > 420 && s.left < 14400 && once("early")) return; }
    if (s.strays && moan < 0 && drove > 150) { moan = 420; gap = 20; MONICA.say(law()); }
  }
  hooks.step.push(dt => { if ((look += dt) >= 1) { look = 0; tick(); } }); MONICA.learn(clips, pick);
  return { T, LAW, clips, show };
})();
