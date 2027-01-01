// people somebody asked for. four of them asked to be in the game themselves, so they are. the temp, who has every job in town. somebody taking pictures of herself with the big hydrant, somebody waiting on a tattoo, and
// a guy in port anger who keeps losing count. nobody's name is in here. the bodies come out of tools/crew/fans.py. one more person is one more entry in ALL.
"use strict";
const FANS = (() => {
  const S = GAME.S, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), P = PART, RGB = (r, g, b) => 100 + r * 1024 + g * 32 + b, CLOTH = 13;      // RGB is 0 to 31 each. CLOTH is dull and takes whatever color it's given

  // ---------------------------------------------------------------- what they've got on them. meters, on the person standing straight up, stuck to one bone
  const HEAD = [0, 1.655, -0.012];
  const dome = (m, k, low, part, n = 18, rows = 6, tall = k) => { const l = Array.from({ length: rows + 1 }, (_, i) => { const e = Math.max(0.02, i / rows) * low; return Array.from({ length: n }, (_, j) => { const t = j / n * TAU; return [HEAD[0] + Math.sin(e) * Math.sin(t) * 0.094 * k, HEAD[1] + Math.cos(e) * 0.107 * tall, HEAD[2] + Math.sin(e) * Math.cos(t) * 0.108 * k]; }); }); m.loft(l, part, false); };
  // a bill: from side to side, how far out it goes and how far it drops
  function brim(m, y, z, w, out, drop, part) { const N = 12, row = (r, dy) => Array.from({ length: N + 1 }, (_, i) => { const t = (i / N - 0.5) * Math.PI; return [Math.sin(t) * w, y + dy - drop * Math.cos(t) * r - Math.abs(Math.sin(t)) ** 2 * 0.012, z + Math.cos(t) * (0.02 + out * r)]; }); const a = row(0, 0), b = row(1, 0), c = row(1, -0.006), d = row(0, -0.006), up = [0, y - 9, z], dn = [0, y + 9, z]; for (let i = 0; i < N; i++) { m.quad(a[i], a[i + 1], b[i + 1], b[i], part, up); m.quad(d[i], d[i + 1], c[i + 1], c[i], part, dn); m.quad(b[i], b[i + 1], c[i + 1], c[i], part, HEAD); } }
  const MAKE = {
    cap: { b: 5, f(m) { dome(m, 1.32, 1.42, CLOTH, 20, 7, 1.23); brim(m, HEAD[1] + 0.022, HEAD[2] + 0.095, 0.1, 0.1, 0.026, CLOTH); m.box(0, HEAD[1] + 0.132, HEAD[2], 0.014, 0.008, 0.014, CLOTH); } },
    cone: { b: 5, f(m) { const N = 18, ring = (y, r) => Array.from({ length: N }, (_, i) => { const t = i / N * TAU; return [HEAD[0] + Math.sin(t) * r, HEAD[1] + y, HEAD[2] - 0.01 + Math.cos(t) * r]; }); m.loft([ring(0.1, 0.082), ring(0.18, 0.057), ring(0.27, 0.028), ring(0.33, 0.005)], P.paint, false); m.loft([ring(0.32, 0.004), ring(0.335, 0.022), ring(0.355, 0.022), ring(0.37, 0.004)], CLOTH); } },      // a birthday hat
    // sunglasses. they're sized to the polo guy's head
    shades: { b: 5, f(m) {
      const X = -0.008, B = RGB(4, 4, 6);
      for (const s of [-1, 1]) { const lens = (d, k) => Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU, c = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.65, n = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.65, x = s * (0.036 + c * 0.029 * k); return [X + x, 1.6235 + n * 0.0215 * k - Math.max(0, -n) * Math.abs(x) * 0.04, 0.1165 + d - x * x * 3.4]; }); m.loft([lens(-0.004, 1), lens(0.003, 1), lens(0.0045, 0.9)], P.black); m.loft([lens(0.0045, 0.86), lens(0.009, 0.8)], RGB(6, 10, 16)); const side = [[0.063, 1.63, 0.1], [0.085, 1.632, 0.06], [0.097, 1.632, 0.0], [0.097, 1.622, -0.03]]; m.loft(side.map(([x, y, z]) => [[-0.0025, -0.005], [0.0025, -0.005], [0.0025, 0.005], [-0.0025, 0.005]].map(([u, v]) => [X + s * x + u, y + v, z])), B); }
      m.box(X, 1.626, 0.115, 0.022, 0.006, 0.006, B);
    } },
    hardhat: { b: 5, f(m) { dome(m, 1.38, 1.44, P.paint, 22, 7); brim(m, HEAD[1] + 0.02, HEAD[2] + 0.1, 0.115, 0.05, 0.008, P.paint); for (const x of [-0.03, 0, 0.03]) m.loft([-0.8, -0.4, 0, 0.4, 0.8].map(t => { const y = HEAD[1] + Math.cos(t) * 0.107 * 1.38, z = HEAD[2] + Math.sin(t) * 0.108 * 1.38, d = x ? -0.006 : 0; return [[x - 0.007, y - 0.004 + d, z], [x + 0.007, y - 0.004 + d, z], [x + 0.007, y + 0.008 + d, z], [x - 0.007, y + 0.008 + d, z]]; }), P.paint); } },
    // a wool flat cap, and a black ring in his left ear. they're sized to the work shirt guy with the white guy's head on him (looks.js). Y and Z are his eyes
    flatcap: { b: 5, f(m) { const Y = 1.62, Z = 0.089, N = 26, ring = ([y, a, b, z, dip]) => Array.from({ length: N }, (_, i) => { const t = i / N * TAU, c = Math.cos(t); return [Math.sin(t) * a, Y + y - dip * (c + 1) / 2, Z + z + c * b]; });
      m.loft([[0.032, 0.085, 0.104, -0.083, 0], [0.03, 0.089, 0.109, -0.083, 0], [0.05, 0.096, 0.118, -0.08, 0.006], [0.074, 0.097, 0.123, -0.073, 0.026], [0.108, 0.09, 0.114, -0.078, 0.036], [0.131, 0.064, 0.082, -0.084, 0.034], [0.14, 0.03, 0.038, -0.088, 0.03], [0.1275, 0.001, 0.001, -0.088, 0]].map(ring), CLOTH, false); brim(m, Y + 0.047, Z + 0.002, 0.084, 0.042, 0.016, CLOTH);
      m.loft(Array.from({ length: 13 }, (_, i) => { const t = i / 12 * TAU, o = [0.0795, Y - 0.047, Z - 0.081]; return Array.from({ length: 6 }, (_, j) => { const u = j / 6 * TAU, r = 0.0095 + Math.cos(u) * 0.0026; return [o[0] + Math.sin(u) * 0.0026, o[1] + Math.cos(t) * r, o[2] + Math.sin(t) * r]; }); }), P.black); } },
    // money. it's all ones
    cash: { b: 14, f(m) { const C = [-0.358, 0.818, 0.011], D = [-0.282, -0.941, 0.188], N = [0.959, -0.277, 0.055], Z = [0.000, 0.196, 0.981]; for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 1.7, up = (i - 5) * 0.0018, c = Math.cos(a), s = Math.sin(a), at = (u, v, h) => C.map((o, e) => o + D[e] * (u * c + v * s) + Z[e] * (v * c - u * s) + N[e] * (up + h)), K = [i & 1 ? RGB(20, 24, 17) : RGB(24, 27, 20), RGB(12, 19, 11), RGB(21, 25, 18), RGB(9, 14, 8)], R = [[0.032, 0.025, 0.181], [0.026, 0.035, 0.171], [0.021, 0.042, 0.164], [0.012, 0.085, 0.121], 0];
      // every color's its own ring with a hole in it. stacked on top of each other they flicker
      for (const e of [-1, 1]) { const q = (u0, u1, v0, v1, k) => m.quad(at(u0, v0, e * 0.0004), at(u1, v0, e * 0.0004), at(u1, v1, e * 0.0004), at(u0, v1, e * 0.0004), k, at(0, 0.1, -e)); for (let r = 0; r < 4; r++) { const [w, a0, a1] = R[r], n = R[r + 1]; if (!n) { q(-w, w, a0, a1, K[r]); break; } q(-w, w, a0, n[1], K[r]); q(-w, w, n[2], a1, K[r]); q(-w, -n[0], n[1], n[2], K[r]); q(n[0], w, n[1], n[2], K[r]); } } } } },      // in his fist, coming out the thumb side, so it goes wherever the hand goes. D is down the fingers, N is out of the palm, Z is the thumb
    // a cigarette, between two fingers. the end glows. it's measured on the bikini body's hand
    smoke: { b: 14, f(m) { const C = [-0.487, 0.951, 0.262], D = [-0.433, -0.534, 0.726], N = [0.777, -0.630, 0.000], Z = [0.457, 0.564, 0.688], ring = (d, r) => Array.from({ length: 6 }, (_, i) => { const t = i / 6 * TAU; return C.map((o, e) => o + D[e] * Math.cos(t) * r + Z[e] * Math.sin(t) * r - N[e] * (d - 0.02)); }); m.loft([ring(0, 0.0045), ring(0.022, 0.0045)], RGB(26, 15, 6)); m.loft([ring(0.022, 0.0045), ring(0.074, 0.0045)], CLOTH); m.loft([ring(0.074, 0.0046), ring(0.082, 0.0036)], RGB(31, 9, 2)); } },
  };
  const meshes = {}, M = new THREE.Matrix4(), H = new THREE.Matrix4(), C3 = new THREE.Color();
  function init(inst) { const mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), { veh: 1, inst: 1, held: 1 }); for (const k in MAKE) { const m = new Mesh3(); MAKE[k].f(m); meshes[k] = inst(m.geometry(0.7), mat, 4, [["iCol", 3], ["iSt", 4]]); } }
  // body: where they stand. buf and o: their bones, and where their row starts (people.js)
  function put(p, body, buf, o) { const [k, col] = p.gear, m = meshes[k]; if (!m || m.count >= m.max || p.gear === p.shed) return; o += MAKE[k].b * 12; H.set(...buf.subarray(o, o + 12), 0, 0, 0, 1); M.copy(body).multiply(H); if (p.gear[2]) { const e = M.elements; for (let i = 0; i < 3; i++) e[12 + i] += e[4 + i] * p.gear[2]; } m.setMatrixAt(m.count, M); C3.set(col); m.A.iCol.setXYZ(m.count, C3.r, C3.g, C3.b); m.A.iSt.setXYZW(m.count, 0, 0, 0, 0); m.count++; }

  // ---------------------------------------------------------------- what they do with their hands
  const quiet = p => p.off || p.down;
  // phone up high, and sometimes the other hand waves at it
  function selfie(p, a, set, aim, K) { const t = U.uT.value, w = Math.sin(t * 1.7) * 0.5 + 0.5, fix = Math.sin(t * 0.37) > 0.35; BALLIN.pose(p, a, K, quiet(p) ? null : { q: 9, R: { p: [-0.3, 1.58 + Math.sin(t * 0.8) * 0.02, 0.47], n: [1, 0, 0], f: [0.06, 0.25, 1], q: 30, curl: 1.1 }, L: fix ? { p: [0.3 + w * 0.04, 1.53, 0.27], n: [0, 0, 1], f: [w * 0.5 - 0.1, 1, 0.1], q: 10 } : { p: [0.23, 0.97, 0.05], n: [-1, 0, 0], f: [0, -1, 0.2], q: 8 } }); }
  // the smoke break. up for a drag, back down, and the other arm's holding that one up
  const drag = p => { const t = (U.uT.value + (p.speed || 0) * 40) % 9; return t < 1 ? t : t < 2.4 ? 1 : t < 3.4 ? 3.4 - t : 0; };
  function smoking(p, a, set, aim, K) { const k = drag(p), e = k * k * (3 - 2 * k); BALLIN.pose(p, a, K, quiet(p) ? null : { q: 9, R: { p: [-0.2 + 0.13 * e, 1.3 + 0.16 * e, 0.3 - 0.1 * e], n: [0.5, 0, -0.85], f: [0.2 + 0.4 * e, 1, 0.1], q: 9, curl: 0.35, e: [-1, -0.7, 0.1] }, L: { p: [-0.1, 1.12, 0.26], n: [0, -0.2, -1], f: [-1, 0.1, -0.2], q: 9, curl: 0.8, e: [1, -0.5, 0.1] } }); }
  // arms folded. it's been a long shift
  function folded(p, a, set, aim, K) { const y = 1.2 + Math.sin(U.uT.value * 1.2) * 0.005; BALLIN.pose(p, a, K, quiet(p) ? null : { q: 9, R: { p: [0.13, y - 0.02, 0.27], n: [0, -0.2, -1], f: [1, 0.1, -0.25], q: 9, curl: 0.9, e: [-1, -0.45, 0.15] }, L: { p: [-0.13, y + 0.03, 0.31], n: [0, -0.2, -1], f: [-1, 0.1, -0.25], q: 9, curl: 0.9, e: [1, -0.45, 0.15] } }); }
  // counting it. one fist holds the fan by the bottom, the other hand picks at the end of it and never goes through
  function count(p, a, set, aim, K) { const w = Math.max(0, Math.sin(U.uT.value * 5)); BALLIN.pose(p, a, K, quiet(p) ? null : { q: 9, R: { p: [-0.13, 1.13, 0.33], n: [0, 0.1, -1], f: [1, 0, -0.1], q: 20, curl: 1.5 }, L: { p: [0.29 + w * 0.04, 1.17 + w * 0.02, 0.27], n: [-0.2, 0, -1], f: [-1, 0.25, 0.25], q: 20, curl: 0.7 } }); }

  // ---------------------------------------------------------------- who and where. x, y and which way they're looking. every line has to fit on a phone
  const TEMP = { who: "temp", sub: "gym", hair: "#14100e", tall: 1.01, wide: 1.05 }, BLACK = "#1b1c20";
  const look = o => LOOKS.read(LOOKS.code({ ...LOOKS.read(LOOKS.START), body: LOOKS.BODY.findIndex(b => b.n === "bikini"), ...o, hair: LOOKS.HAIR.findIndex(h => h.n === o.hair) }));      // somebody made up, the way the make page would write them down
  const made = F => FOLK.has(F.as.who) && !!FACES.get(F.as.mk);      // the body and the face both have to be here, or they'd show up in somebody else's head
  const ALL = {
    // same guy, same eyes, same cloud on his back, different shirt. he's at whichever one's closest to you
    temp: {
      as: TEMP, name: "the temp", from: 7, to: 23.5, spots: [
        { n: "bumholds", x: -1889.7, y: 124.1, a: -2.15, shirt: "#55585c", gear: ["cap", BLACK], l: ["welcome to bumholds.", "i'm only here till four. then i'm somewhere else."] },
        { n: "the other bumholds", x: -915.5, y: -495, a: 1.4, shirt: "#55585c", gear: ["cap", BLACK], l: ["welcome to the other bumholds.", "yes, i was just at the first one. there was traffic."] },
        { n: "suds & duds", x: -2240.2, y: -618.9, a: -2.04, shirt: "#2f62a8", l: ["put it in neutral. hands off the wheel.", "that's also how i got through high school."] },
        { n: "the road work", x: 25.4, y: -387.5, a: -1.6, shirt: "#e8641c", gear: ["hardhat", "#e9b81c"], l: ["i hold the cone.", "yes, it stands up by itself. don't tell them."] },
        { n: "bollywood theatres", x: -1551, y: -1388, a: 3.14, shirt: "#8c1f2b", l: ["enjoy the movie. i've seen the first nine minutes.", "of all of them."] },
        { n: "twinkletoe flix", x: -1424.4, y: 1564.5, a: 1.48, shirt: "#4a2d78", l: ["popcorn's inside. so's the other me.", "kidding. there's one of me. they checked."] },
        { n: "the tornado", x: -972, y: -1172, a: -2.7, shirt: BLACK, gear: ["cap", BLACK], l: ["security.", "i don't know what i'd do either."] },
        { n: "fraud park", x: -2259.4, y: 3237.3, a: -2, shirt: "#d9a520", l: ["parking's that way. or that way. it's a field.", "i start at the taco place in ten minutes."] },
        { n: "hell on wheels", x: -2534.8, y: -462.6, a: 3.14, shirt: "#b3261e", l: ["welcome to HELL on wheels.", "i've had worse mondays."] },
        { n: "olson's garage", x: -651.7, y: 794.8, a: -0.91, shirt: "#2b3a55", gear: ["cap", "#2b3a55"], l: ["i do tires here.", "well. i've done A tire here."] },
        { n: "awful house", x: -1373, y: 1027, a: 1.55, shirt: "#3f4a58", l: ["it's my break.", "from the other place. i start here at the end of it."] },
      ],
      again: [["oh hey. you again."], ["no, i didn't follow you. i got here first."], ["that wasn't my brother. that was me."], ["yeah. here too."], ["at this point just wave."]],
      bits: [
        ["the eyes? they're just red.", "i've been up since tuesday. couldn't say which one."],
        ["the cloud goes on every shirt.", "that's how payroll knows it's me."],
        ["i've got nine name tags.", "none of them are right."],
        ["what do i do for a living?", "yes."],
        ["i clocked in at three places this morning.", "i'm at one of them."],
        ["lunch? i sold lunch. i didn't have any."],
        ["they asked where i see myself in five years.", "i said \"where don't you.\""],
        ["like a cartoon. same outfit every episode.", "mine's just got better benefits."],
        ["i've got two days off.", "they're both today, and i'm working them."],
      ],
    },
    bangs: {
      as: { who: "bangs", sub: "tank", shirt: "#c22338", pants: "#17171b", hair: "#4a2c1e", tall: 0.98, wide: 1, bend: selfie, prop: "phone" }, from: 8, to: 21.5, spots: [{ n: "hot flash", x: 295.6, y: 23.1, a: 3.14 }],
      bits: [
        ["hang on. don't move. you're blocking the hydrant.", "ok. you're fine. you're in it now."],
        ["fifty pictures.", "the hydrant looks good in all of them. i don't get it."],
        ["my hair took two hours.", "the humidity took one minute."],
        ["people say there's nothing to do here.", "there's a LEOPARD HYDRANT."],
        ["can you see the whole thing back there?", "no? i'll back up.", "...i'm in the street, aren't i."],
        ["does this say \"casual\" or \"i live downtown now\"?"],
        ["it's got more followers than me.", "it's a hydrant."],
      ],
    },
    shag: {
      as: { who: "shag", sub: "goth", shirt: "#8d8c8e", pants: "#3a3a3a", hair: "#0e0d10", tall: 0.99, wide: 1 }, way: 3, from: 9, to: 23, spots: [{ n: "that's permanent", x: 831.4, y: 1003.3, a: -2.53 }],
      bits: [
        ["my appointment was at two.", "they didn't say what day."],
        ["the spider's name is gerald.", "say hi to gerald."],
        ["YOOO. do you drive like that on purpose?"],
        ["it's not a phase.", "it's right there on the sign."],
        ["the bone's from a craft store.", "everybody can relax."],
        ["these boots have been in two floods.", "the boots won."],
        ["the spikes keep people about this far back.", "you're good right there."],
        ["i cut my own hair. in the dark.", "best one i ever got."],
      ],
    },
    // the dancing guy on college dropout. his moves, his song and the boombox are in groove.js. body's one that's always here, so there's nothing to load
    groove: {
      as: { who: "suit", santa: 1, shirt: "#17171a", pants: "#17171a", hair: "#15110f", tall: 0.97, wide: 1, bend: GROOVE.bend }, home: 1, each: GROOVE.step, wait4: () => GROOVE.dressed, name: "the dancing guy", from: 9, to: 23, spots: [{ n: "college dropout", ...GROOVE.SPOT }],
      bits: [
        ["best day of my life.", "yesterday was too."],
        ["i'm not late for anything.", "this is where i was going."],
        ["that one's called the lawn mower.", "you've got to pull it twice."],
        ["nobody asked me to.", "that's the best part."],
        ["honk if you've got a request.", "i only know the one song. i know it GOOD."],
        ["a guy rolled his window down to yell at me once.", "he yelled \"GET IT.\""],
        ["you can dance in a car, you know.", "i can see your shoulders. go on."],
        ["they named it college dropout.", "so i teach out here. it's free."],
        ["eight batteries.", "only bill i like paying."],
        ["it's a hundred and two out here.", "a hundred and nine in the suit."],
        ["yes, all year.", "somebody's got to stay ready."],
        ["the other guy works one night.", "i'm out here every day."],
        ["i don't sell couches.", "i just make you look over here."],
        ["bad day? stand right there.", "ok. now move your left foot. see?"],
      ],
    },
    // the guy at the door at tempted'ish. it's always no, and it's never the same no twice in a row. he's made up. it's a strip club, so the jokes are dirty. they're on the place and on you, never on who works there. the kid gets sent home, and those lines stay clean
    bouncer: {
      as: { who: "polo", shirt: "#17171a", pants: "#1d1e22", hair: "#1d1611", tall: 1.07, wide: 1.2, bend: ISH.bend, gear: ["shades", "#17171a"] }, home: 1, name: "the bouncer", turns: "ish", wait: 6, from: 11, to: 26, spots: [{ n: ISH.NAME, ...ISH.DOOR }],
      kid: [["nope. how old are you? don't answer that.", "go home. drink some water."], ["still no.", "you'll be a no when you're forty nine, too."]],
      bits: [
        ["can't let you in. dress code.", "you're wearing way too many clothes."],
        ["you're here for the taco truck.", "uh huh. with cologne on."],
        ["no sweatpants.", "you know why. everybody knows why."],
        ["we're full.", "it's one guy. he bought the whole package."],
        ["not tonight. the legs and eggs won."],
        ["i need two forms of id.", "and a note from whoever you're married to."],
        ["oh, you're on the list.", "the other list. you know what you did."],
        ["it's a private party.", "it's a divorce. they're both in there."],
        ["the health inspector's in there.", "he's been in the champagne room since thursday."],
        ["closed for remodeling.", "the pole fell. took the ceiling with it."],
        ["it says tempted. ISH.", "the ish is where you go home and finish up."],
        ["shrimp's out.", "not run out. OUT. watch your feet."],
        ["champagne room's leaking.", "it ain't champagne."],
        ["cover's $409. in ones.", "go ahead. i'll count it."],
        ["hands where i can see 'em.", "yeah, you'd last about a minute in there."],
        ["wrong door.", "you want the shame entrance. it's around back."],
        ["cards are fine. it comes up as tacos.", "yours got declined. i can just tell."],
        ["i saw you park.", "so did your mama. she drives by."],
        ["is that a roll of quarters in your pocket?", "we don't take change."],
        ["you were here last week.", "you fell in love. it was a whole thing."],
        ["your ex is in there.", "said to tell you it's bigger. the booth."],
        ["your boss is in there.", "yeah, they called in sick too."],
        ["somebody wore out the good chair.", "don't sit on anything. actually, don't come in."],
        ["come back tomorrow.", "bring ones. it'll still be no."],
      ],
    },
    // out front at tempted'ish on a smoke break, one at a time so they never talk over each other (turns). they're made up and they're grown, forty or close to it. same body, three looks (looks.js), and it's a bikini
    // like you'd wear to the lake. they stand there and talk, that's all they do. the jokes are theirs, about the customers and their feet. the kid gets told to go home
    roxy: {
      as: { who: "bikini", mk: look({ skin: 3, hair: "long", dye: 7, shirt: 5, pants: 5, tall: 3, race: 1 }), bend: smoking, gear: ["smoke", "#e8e4da"] }, home: 1, turns: "ish", wait4: made, from: 12, to: 26, spots: [{ n: ISH.NAME, ...ISH.at(4.0, 18.3), a: 2.5 }],
      kid: [["nope. go home, baby.", "it's a school night. it's always a school night."]],
      bits: [
        ["i'm on break.", "so whatever you're about to say, it's ten dollars."],
        ["you can look at the truck.", "the truck's free."],
        ["nineteen years i've been doing this.", "my knees sound like a bag of chips."],
        ["he said he'd leave his wife for me.", "sir, you left your card at the bar. go home."],
        ["my stage name's roxanne.", "my real name's also roxanne. i got lazy."],
        ["a guy tipped me a coupon once.", "it was a good coupon. i used it."],
        ["i put two kids through college out here.", "they tell people i'm in \"events.\""],
        ["no i don't want to see it.", "nobody's ever wanted to see it."],
        ["it's a hundred and two and i'm the only one", "in this town dressed right."],
        ["he asked if i do private parties.", "i do taxes. in the spring. bring your w-2."],
        ["if he says he's a producer", "he's got a van and a podcast."],
        ["i quit smoking.", "this is the last one. it's been the last one since may."],
      ],
    },
    dee: {
      as: { who: "bikini", mk: look({ skin: 6, hair: "bigafro", dye: 0, shirt: 7, pants: 7, tall: 3, race: 2 }), bend: folded }, home: 1, turns: "ish", wait4: made, from: 12, to: 26, spots: [{ n: ISH.NAME, ...ISH.at(5.4, 18.6), a: 3.4 }],
      kid: [["nope. go home, baby.", "it's a school night. it's always a school night."]],
      bits: [
        ["my eyes are up here.", "they're rolling."],
        ["i don't fall in love at work.", "i fall in love at the taco truck. every shift."],
        ["guy cried on me for four songs.", "i charged him for five. therapy's more."],
        ["the pole's not even the hard part.", "it's acting like he's funny."],
        ["you want my number?", "it's 409. that's all you get."],
        ["they play that same song every night.", "i hear it when i close my eyes. i hear it now."],
        ["somebody proposed to me tonight.", "he used an onion ring. it was my onion ring."],
        ["i've got a degree.", "it's in hotel management. look around."],
        ["is he staring or is that just his face?", "oh. it's just his face. bless his heart."],
        ["you should see what it says on the wall in there.", "i wrote most of it."],
        ["i smell like vanilla, and fryer, and regret.", "the regret's yours. it rubs off."],
        ["he said size doesn't matter.", "sir, it's a tip. it matters."],
      ],
    },
    jo: {
      as: { who: "bikini", mk: look({ skin: 4, hair: "ponytail", dye: 1, shirt: 10, pants: 10, tall: 2, race: 3 }), bend: smoking, gear: ["smoke", "#e8e4da"] }, home: 1, turns: "ish", wait4: made, from: 12, to: 26, spots: [{ n: ISH.NAME, ...ISH.at(4.5, 19.6), a: -0.5 }],
      kid: [["nope. go home, baby.", "it's a school night. it's always a school night."]],
      bits: [
        ["my feet hurt. that's it. that's the whole story."],
        ["these are house shoes.", "the eight inch ones are inside. so's eight inch steve."],
        ["wednesdays are slow.", "tuesdays are your dad."],
        ["i asked for ones. he venmo'd me a thumbs up."],
        ["the ceiling leaks on the main stage.", "they put it on the sign. \"wet t-shirt night.\""],
        ["i turned forty in there.", "they gave me a cake and a mop."],
        ["your buddy's asleep in the bathroom.", "he's fine. he tipped the hand dryer."],
        ["it's a bikini. people wear them to the lake.", "nobody yells at the lake."],
        ["there's no champagne in the champagne room.", "there's a couch. nobody should sit on the couch."],
        ["don't touch the shrimp.", "one guy touched the shrimp."],
        ["my husband dances too.", "at weddings. it's awful. i pay HIM to stop."],
        ["boss says smile more.", "boss drives a car with a door that's a tarp."],
      ],
    },
    locs: {
      as: { who: "locs", sub: "gym", shirt: "#1c1d20", pants: "#1d1e22", hair: "#15110f", tall: 0.98, wide: 1, bend: count, gear: ["cash", "#ffffff"] }, from: 9, to: 22, spots: [{ n: "port anger", x: 851.5, y: 3042.8, a: -2.8 }],
      bits: [
        ["forty one. forty two. forty...", "you made me lose count.", "one. two."],
        ["it's all ones.", "looks good though, right?"],
        ["i can see you.", "i can see fine."],
        ["everybody's always boomont this, boomont that.", "i stay in port anger, though."],
        ["mowed nine yards for this.", "it was nine yards. it's hot."],
        ["the hair's not in my face.", "my face is in my hair."],
        ["bank's closed.", "so right now i'm the bank."],
      ],
    },
  };

  // ---------------------------------------------------------------- them being there
  let lx = 0, ly = 0, jump = 0, lookT = 0, clock = 0; const seen = new Set(), deal = l => l.map(b => [Math.random(), b]).sort((a, b) => a[0] - b[0]).map(b => b[1]), near = l => l.reduce((a, b) => Math.hypot(b.x - camX, b.y - camY) < Math.hypot(a.x - camX, a.y - camY) ? b : a);
  function add(k, F) { ALL[k] = F; F.p = F.s = F.play = null; F.rest = 0; F.bag = []; if (!F.home) { const f = () => FOLK.lend(F.as.who, F.as.sub, () => near(F.spots)); FOLK.on ? f() : hooks.ready.push(f); } }
  hooks.ready.push(() => FOLK.lend("bikini", "track", () => Object.values(ALL).some(F => F.p && F.as.who === "bikini") ? 1 : ISH.DOOR));      // it stays as long as one of them's out there
  for (const k in ALL) add(k, ALL[k]);      // the body comes down when you get close
  const here = F => F.p && people.includes(F.p) && !F.p.down;
  function drop(F) { const i = F.p ? people.indexOf(F.p) : -1; if (i >= 0 && !F.p.down) people.splice(i, 1); F.p = F.s = F.play = null; }
  function stand(F, s) { const p = F.p = makePerson(s.x, s.y, { shirt: s.shirt, pants: "#26272c", ...F.as, ...s.gear ? { gear: s.gear } : {}, job: "stand", look: s.a, a: s.a, oils: F.as.who }); F.s = s; p.home = [s.x, s.y]; p.was = p.hp; people.push(p); F.rest = 0; F.hi = 0; }      // oils.js knows how to stand somewhere, run from a car and walk back
  // the temp says what he does here first. if you've already seen him somewhere else today, that comes up
  function bit(F) {
    if (F.kid && CREW.no()) return F.kid[(F.shoo = (F.shoo || 0) + 1) > 1 ? 1 : 0];
    if (F.s.l && !F.hi) { F.hi = 1; const n = seen.size, old = seen.has(F.s.n); seen.add(F.s.n); if (!old) return n ? [...F.again[Math.min(n, F.again.length) - 1], ...F.s.l] : F.s.l; }
    if (!F.bag.length) F.bag = F.met || F.s.l ? deal(F.bits) : [...deal(F.bits.slice(1)), F.bits[0]]; F.met = 1; return F.bag.pop();
  }
  function run(F, dt, look) {
    F.rest -= dt; if (look) {
      const s = near(F.spots), d = Math.hypot(camX - s.x, camY - s.y), open = (!F.wait4 || F.wait4(F)) && (env.hour > F.from && env.hour < F.to || env.hour < F.to - 24) && !(env.flood > 0.15), unseen = q => jump > 0 || NPC.farSpot(q.x, q.y, 3);
      if (F.p) { const away = Math.hypot(camX - F.s.x, camY - F.s.y); if (away > 260 || (!here(F) || !open || F.s !== s) && away > (here(F) && !open ? 0 : 60) && unseen(F.p)) drop(F); }
      if (!F.p && open && d < 200 && unseen(s)) stand(F, s);
    }
    if (!here(F)) { F.play = null; return; } const p = F.p, w = { shirt: F.s.shirt, pants: "#26272c", ...F.as }; p.hush = !F.play || !!p.bend; if (F.as.mk) { if (p.mk !== F.as.mk) LOOKS.dress(p, F.as.mk); } else { p.shirt = w.shirt; p.pants = w.pants; } if (p.body && !F.as.mk) { p.body.hair = w.hair; if (F.way) p.body.way = F.way; }
    if (F.each) F.each(p, F.s, dt); if (F.as.prop) p.prop = p.off ? "" : F.as.prop; p.shed = p.off && p.gear && p.gear[0] === "cash" ? p.gear : 0; if (p.off) { F.play = null; F.rest = 4; return; }
    const d = D(p, car), busy = S.stars || S.dead || S.busted || MISSIONS.cur || BOOTH.on || GAME.shop;
    if (!F.play) { if (d < (car === player ? 7 : 11) && Math.hypot(car.vx, car.vy) < 7 && !busy && F.rest <= 0 && !POPS.few() && !(F.turns && Object.values(ALL).some(o => o.turns === F.turns && (o.play || o.said > clock - 3)))) F.play = { l: bit(F), i: 0, t: 0 }; return; }
    if (busy || d > 22) { F.play = null; F.rest = 8; return; } if (HUD.cut && F.play.i && F.play.t > 0) { F.play.i--; F.play.t = 0; } if ((F.play.t -= dt) > 0) return;
    if (F.play.i >= F.play.l.length) { F.play = null; F.said = clock; F.rest = F.wait || 14; return; }
    const q = F.play.l[F.play.i], long = 1.7 + q.length * 0.045; if (HUD.chat(!F.play.i && F.name ? `${F.name}: "${q}"` : `"${q}"`, long + 0.3)) { F.play.i++; F.play.t = long; }
  }
  hooks.step.push(dt => { clock += dt; jump = Math.hypot(camX - lx, camY - ly) > 80 ? 0.5 : jump - dt; lx = camX; ly = camY; const off = DEMO.on || STRESS.on, look = (lookT -= dt) < 0 || jump > 0; if (look) lookT = 0.5; for (const k in ALL) if (off) drop(ALL[k]); else run(ALL[k], dt, look); });
  // now() is for somebody whose clothes just got here. they can show up even if you're already looking at their spot
  return { ALL, add, KINDS: Object.keys(MAKE), init, put, seen, now() { jump = 0.5; }, clear() { for (const k in meshes) meshes[k].count = 0; }, done(f) { for (const k in meshes) f(meshes[k]); } };
})();
