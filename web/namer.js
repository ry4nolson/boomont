// the guy who named the hospital. he stands out front of it, and every so often he can't help it and busts out singing and dancing. he asked for that himself, and the dancing's supposed to be bad.
// he said yes to being in here. nobody's name is in here. the jokes are on the place and what it costs, never on him and never on anybody who's hurt.
// he doesn't have a recorded voice: you get the words, and something like a kazoo playing the tune. the songs are ours. it comes down after the title's up. the cap and the earring are `flatcap` in fans.js, the rest of him is off the make page (looks.js).
"use strict";
const NAMER = (() => {
  const S = GAME.S, SPOT = { n: HOSPITAL.NAME, ...HOSPITAL.at(-128, 67), a: 0.86 }, BPM = 116, Q = 60 / BPM, sin = Math.sin, PI = Math.PI, ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const look = LOOKS.read(LOOKS.code({ ...LOOKS.read(LOOKS.START), body: LOOKS.BODY.findIndex(b => b.n === "polo"), hair: LOOKS.HAIR.findIndex(h => h.n === "buzzed"), skin: 1, dye: 3, shirt: 0, pants: 11, build: 5, tall: 3, race: 1 }));

  // ---------------------------------------------------------------- the moves. same numbers as the dancing guy's (LOOK in groove.js), and nowhere near as good. b is the beat. his arms are half a beat behind his feet on purpose
  const put = (hip, back, head, fl, fr, al, ar) => [...hip, ...back, ...head, ...fl, ...fr, ...al, ...ar], dip = b => 0.05 + 0.03 * Math.cos(b * TAU), sway = b => { const s = sin(b * PI); return Math.sign(s) * Math.abs(s) ** 0.5; }, feet = (s, k = 1) => [[0.15, Math.max(0, -s) * 0.06 * k, 0.02, 0.2, Math.max(0, -s) * 0.3], [-0.15, Math.max(0, s) * 0.06 * k, 0.02, -0.2, Math.max(0, s) * 0.3]];
  const LOOK = {
    // step, touch, step, touch. elbows glued on, chin going
    shuffle(b) { const s = sway(b), t = sway(b - 0.5), arm = v => [0.16, -0.95, 0.06, 0.05 + v * 0.12, 0.12 + v * 0.3, 1]; return put([s * 0.12, dip(b), 0], [0.06, 0, -s * 0.05], [0.14 * Math.cos(b * TAU), 0], ...feet(s), arm(t), arm(-t)); },
    // there's no roof. he's raising it anyway
    roof(b) { const k = ease(0.5 + 0.7 * sin(b * TAU - 0.9)), s = sway(b / 2), arm = [0.62, lerp(-0.15, 0.62, k), 0.28, lerp(0.02, -0.08, k), 1, 0.12]; return put([s * 0.06, dip(b), 0], [-0.05, 0, 0], [-0.16, 0], ...feet(s, 0.6), arm, arm); },
    // stirring the pot
    cabbage(b) { const t = b * PI, x = sin(t) * 0.42, z = Math.cos(t) * 0.3, arm = v => [0.3 + x * v * 0.5, -0.72, 0.5 + z * 0.4, -0.62 + x * v, 0.18, 0.72 + z]; return put([-sin(t) * 0.09, dip(b), 0], [0.08, x * 0.5, 0], [0.05, -x * 0.4], ...feet(-sin(t), 0.5), arm(1), arm(-1)); },
    // finger guns, one and then the other
    guns(b) { const s = sway(b / 2), arm = v => { const k = ease(0.5 + v * 0.7); return [lerp(0.3, 0.2, k), -0.75, lerp(0, 0.72, k), 0.05, lerp(0.7, 0.16, k), lerp(0.7, 1, k)]; }; return put([s * 0.07, dip(b), 0], [0.02, -s * 0.28, s * 0.07], [-0.06, s * 0.3], ...feet(s), arm(s), arm(-s)); },
  };
  const g = { looks: Object.fromEntries(Object.keys(LOOK).map(k => [k, (t, w) => LOOK[k](w, t)])), w: 0 }, MOVES = Object.keys(LOOK);

  // ---------------------------------------------------------------- what he sings. two lines each, a line's eight beats. the notes are [which half beat, how high, how many half beats]
  const TUNES = [
    [[0, 0, 1], [1, 2, 1], [2, 4, 2], [4, 7, 3], [7, 4, 1], [8, 5, 2], [10, 4, 2], [12, 2, 4]], [[0, 0, 1], [1, 2, 1], [2, 4, 2], [4, 7, 2], [6, 9, 2], [8, 7, 2], [10, 2, 2], [12, 0, 4]],
    [[0, 9, 3], [3, 7, 1], [4, 4, 4], [8, 9, 3], [11, 7, 1], [12, 5, 4]], [[0, 5, 2], [2, 4, 2], [4, 2, 2], [6, 4, 2], [8, 2, 2], [10, -1, 2], [12, 0, 4]],
    [[0, 12, 6], [6, 11, 2], [8, 9, 4], [12, 7, 4]], [[0, 7, 2], [2, 9, 1], [3, 7, 1], [4, 5, 2], [6, 4, 2], [8, 2, 4], [12, 0, 4]],
  ];
  const SONGS = [
    { t: 0, l: ["i went in there for a BAAANDAGE", "and i came out with a LOAN"] }, { t: 2, l: ["ohhh the waiting room, the waiting room", "i've raised a family in the waiting room"] }, { t: 4, l: ["BOOOOMONT, you smell like a refinery", "and baby so do i"] },
    { t: 0, l: ["who's gonna love me when i'm gone", "like my deductible loves me"] }, { t: 2, l: ["this gown has got no back in it", "and the wind is blowin tonight"] }, { t: 4, l: ["FOUR OH NIIIINE", "that's the price of an aspirin"] },
    { t: 2, l: ["turn left on 11th, baby, turn left", "and then we'll wait on the train"] }, { t: 0, l: ["you can take my truck, you can take my dog", "they already billed me for both"] },
  ], AFTER = ["sorry. it just comes out.", "anyway.", "what? nobody was singing.", "there's nine more verses.", "don't clap. it makes it worse.", "that one's about my deductible.", "the knees aren't covered either."];
  const F = {
    as: { who: "polo", mk: look, chin: 1, bend, gear: ["flatcap", "#6b6660"] }, home: 1, each, wait4: () => FOLK.has("polo") && !!FACES.get(look), from: 8, to: 21.5, spots: [SPOT],
    bits: [
      ["they had a contest to name this place.", "i won. they sent me a bill for it."],
      ["you did see the sign, right?", "nobody reads it till they're already inside."],
      ["i'm not sick.", "i just like looking at it."],
      ["i asked how long the wait was.", "they handed me a calendar."],
      ["it's forty nine dollars to get fixed up.", "it's four hundred and nine to park."],
      ["second place in the contest was getting seen today.", "nobody's won that one yet."],
      ["they wanted to call it \"general something.\"", "i said be specific."],
      ["i took a picture with the sign.", "turns out that's out of network."],
      ["that ambulance goes two blocks.", "it's priced like a cruise."],
      ["they asked me to name the cafeteria too.", "i said i'd have to eat there first. so, no."],
      ["i don't plan the singing.", "it's more like a sneeze."],
    ],
  };
  const up = p => p && !p.off && !p.down, busy = () => S.stars || S.dead || S.busted || MISSIONS.cur || BOOTH.on || GAME.shop;
  let on = null, wait = 14, bag = [], out = null, said = -1, mix = 0, him = null, last = null;      // on is the song he's in the middle of, and beat is how far in
  function bust() { if (!bag.length) bag = SONGS.map(s => [Math.random(), s]).sort((a, b) => a[0] - b[0]).map(s => s[1]); const l = last; last = bag.pop(); if (last === l) { bag.unshift(l); last = bag.pop(); } on = { s: last, b: 0, n: 0, next: 0 }; said = -1; F.play = null; }
  function stop() { on = null; wait = rand(16, 30); F.rest = Math.max(F.rest, 3); }
  function each(p, s, dt) {
    if (p !== him) { him = p; on = null; mix = 0; wait = 14; } const d = Math.hypot(car.x - p.x, car.y - p.y); p.look = s.a; out = out && (out.t -= dt) > 0 ? out : null; if (!up(p)) { on = null; mix = 0; p.groove = null; return; }
    if (!on) { mix = Math.max(0, mix - dt * 3); if (!mix) p.groove = null; if (d < 30 && !busy() && !POPS.few() && !DEMO.on && !STRESS.on && (wait -= dt) < 0) bust(); else return void (g.now && (g.now.t += dt / Q)); }
    if (busy() || d > 45) return stop(); p.groove = g; mix = Math.min(1, mix + dt * 4); on.b += dt / Q; g.w = on.b; F.rest = Math.max(F.rest, 2); p.hush = true;
    const k = Math.floor(on.b / 4); if (!g.now || on.n <= k) { on.n = k + 1; SKATES.go(g, MOVES[(k + SONGS.indexOf(on.s)) % MOVES.length], {}); } g.now.t += dt / Q; g.mix = Math.min(1, g.mix + dt * 5);      // a new move every four beats
    const l = Math.floor(on.b / 8); if (l > said && l < 2 && HUD.chat(`(singing) "${on.s.l[l]}"`, 8 * Q)) said = l;
    if (on.b >= 17) { HUD.chat(`"${pick(AFTER)}"`, 2.6); stop(); }
  }
  hooks.step.push(() => { if (on && (F.p !== him || !up(him))) stop(); });      // knocked over, ran off, or you drove away
  // his hands turn with his arms, same as the dancing guy's. if they don't, it looks like he's parking a plane
  function bend(p, a, setQ, aim, K) {
    if (!p.groove || !up(p) || !mix) return; SKATES.bend(p, a, setQ, aim, K); const q = g.looks[g.now.n](g.now.t, g.w); for (const [b, i, k] of [[10, 18, 1], [15, 24, -1]]) { const l = Math.hypot(q[i + 3], q[i + 4], q[i + 5]), [x, y, z] = [q[i + 3] / l, q[i + 4] / l, q[i + 5] / l], u = y / Math.max(0.2, 1 + x), n = [u * (1 + x), u * y - 1, u * z]; aim(b, k, 1, [x * 0.35 + n[0] * 0.94, y * 0.35 + n[1] * 0.94, z * 0.35 + n[2] * 0.94]); } a.mix = mix;
  }

  // ---------------------------------------------------------------- the tune. it goes by the same beat his feet do
  let bus = null; const hz = n => 440 * 2 ** ((n - 9) / 12);
  hooks.frame.push(() => {
    const A = SFX.kit, go = on && him && S.state === "play"; if (!A || !go && !bus) return; const t = A.now();
    if (!bus) { const f = A.ac.createBiquadFilter(), v = A.ac.createGain(), p = A.ac.createStereoPanner(); f.type = "bandpass"; f.frequency.value = 1150; f.Q.value = 0.7; v.gain.value = 0; v.connect(f).connect(p).connect(A.fx); bus = { v, p }; }
    if (!go) { bus.v.gain.setTargetAtTime(0, t, 0.15); return; } const w = A.at(him.x, him.y, 9); bus.v.gain.setTargetAtTime(w.v * 0.5, t, 0.05); bus.p.pan.setTargetAtTime(w.p * 0.7, t, 0.1);
    for (; on.next < 32 && on.next < on.b * 2 + 0.6; on.next++) { const h = on.next, at = t + Math.max(0, (h / 2 - on.b) * Q); if (h % 4 === 2) A.burst(bus.v, at, 0.05, "bandpass", 2300, 1900, 0.5, 2); for (const [k, n, len] of TUNES[on.s.t + (h >> 4)]) if (k === h % 16) { const e = len * Q / 2 * 1.15; A.tone(bus.v, at, e, "sawtooth", hz(n) * 0.97, hz(n), 0.34, 0.03); A.tone(bus.v, at, e, "square", hz(n) * 1.006, hz(n) * 1.006, 0.12, 0.03); } }
  });
  FANS.add("namer", F);
  return { SPOT, F, SONGS, TUNES, LOOK, AFTER, g, bust, stop, get on() { return on; } };
})();
