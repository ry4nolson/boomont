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
    // a headband and sunglasses. it's sized to the polo guy's head
    party: { b: 5, f(m, band = 1) {
      const X = -0.008, N = 28, B = RGB(4, 4, 6), at = (t, k, y) => [X + Math.sin(t) * (0.0955 + k), y, -0.002 + Math.cos(t) * (0.1035 + k)], tilt = t => 1.682 + Math.cos(t) * 0.008; if (band) m.loft([[-0.002, -0.018], [0.0035, -0.015], [0.005, 0], [0.0035, 0.015], [-0.002, 0.018]].map(([k, y]) => Array.from({ length: N }, (_, i) => at(i / N * TAU, k, tilt(i / N * TAU) + y))), CLOTH, false);
      for (const s of [-1, 1]) { const lens = (d, k) => Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU, c = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.65, n = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.65, x = s * (0.036 + c * 0.029 * k); return [X + x, 1.6235 + n * 0.0215 * k - Math.max(0, -n) * Math.abs(x) * 0.04, 0.1165 + d - x * x * 3.4]; }); m.loft([lens(-0.004, 1), lens(0.003, 1), lens(0.0045, 0.9)], P.black); m.loft([lens(0.0045, 0.86), lens(0.009, 0.8)], RGB(6, 10, 16)); const side = [[0.063, 1.63, 0.1], [0.085, 1.632, 0.06], [0.097, 1.632, 0.0], [0.097, 1.622, -0.03]]; m.loft(side.map(([x, y, z]) => [[-0.0025, -0.005], [0.0025, -0.005], [0.0025, 0.005], [-0.0025, 0.005]].map(([u, v]) => [X + s * x + u, y + v, z])), B); }
      m.box(X, 1.626, 0.115, 0.022, 0.006, 0.006, B);
    } },
    shades: { b: 5, f: m => MAKE.party.f(m, 0) },      // same ones, no headband
    hardhat: { b: 5, f(m) { dome(m, 1.38, 1.44, P.paint, 22, 7); brim(m, HEAD[1] + 0.02, HEAD[2] + 0.1, 0.115, 0.05, 0.008, P.paint); for (const x of [-0.03, 0, 0.03]) m.loft([-0.8, -0.4, 0, 0.4, 0.8].map(t => { const y = HEAD[1] + Math.cos(t) * 0.107 * 1.38, z = HEAD[2] + Math.sin(t) * 0.108 * 1.38, d = x ? -0.006 : 0; return [[x - 0.007, y - 0.004 + d, z], [x + 0.007, y - 0.004 + d, z], [x + 0.007, y + 0.008 + d, z], [x - 0.007, y + 0.008 + d, z]]; }), P.paint); } },
    // money. it's all ones
    cash: { b: 14, f(m) { const C = [-0.358, 0.818, 0.011], D = [-0.282, -0.941, 0.188], N = [0.959, -0.277, 0.055], Z = [0.000, 0.196, 0.981]; for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 1.7, up = (i - 5) * 0.0018, c = Math.cos(a), s = Math.sin(a), at = (u, v, h) => C.map((o, e) => o + D[e] * (u * c + v * s) + Z[e] * (v * c - u * s) + N[e] * (up + h)), K = [i & 1 ? RGB(20, 24, 17) : RGB(24, 27, 20), RGB(12, 19, 11), RGB(21, 25, 18), RGB(9, 14, 8)], R = [[0.032, 0.025, 0.181], [0.026, 0.035, 0.171], [0.021, 0.042, 0.164], [0.012, 0.085, 0.121], 0];
      // every color's its own ring with a hole in it. stacked on top of each other they flicker
      for (const e of [-1, 1]) { const q = (u0, u1, v0, v1, k) => m.quad(at(u0, v0, e * 0.0004), at(u1, v0, e * 0.0004), at(u1, v1, e * 0.0004), at(u0, v1, e * 0.0004), k, at(0, 0.1, -e)); for (let r = 0; r < 4; r++) { const [w, a0, a1] = R[r], n = R[r + 1]; if (!n) { q(-w, w, a0, a1, K[r]); break; } q(-w, w, a0, n[1], K[r]); q(-w, w, n[2], a1, K[r]); q(-w, -n[0], n[1], n[2], K[r]); q(n[0], w, n[1], n[2], K[r]); } } } } },      // in his fist, coming out the thumb side, so it goes wherever the hand goes. D is down the fingers, N is out of the palm, Z is the thumb
  };
  const meshes = {}, M = new THREE.Matrix4(), H = new THREE.Matrix4(), C3 = new THREE.Color();
  function init(inst) { const mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), { veh: 1, inst: 1, held: 1 }); for (const k in MAKE) { const m = new Mesh3(); MAKE[k].f(m); meshes[k] = inst(m.geometry(0.7), mat, 4, [["iCol", 3], ["iSt", 4]]); } }
  // body: where they stand. buf and o: their bones, and where their row starts (people.js)
  function put(p, body, buf, o) { const [k, col] = p.gear, m = meshes[k]; if (!m || m.count >= m.max || p.gear === p.shed) return; o += MAKE[k].b * 12; H.set(...buf.subarray(o, o + 12), 0, 0, 0, 1); M.copy(body).multiply(H); if (p.gear[2]) { const e = M.elements; for (let i = 0; i < 3; i++) e[12 + i] += e[4 + i] * p.gear[2]; } m.setMatrixAt(m.count, M); C3.set(col); m.A.iCol.setXYZ(m.count, C3.r, C3.g, C3.b); m.A.iSt.setXYZW(m.count, 0, 0, 0, 0); m.count++; }

  // ---------------------------------------------------------------- what they do with their hands
  const quiet = p => p.off || p.down;
  // phone up high, and sometimes the other hand waves at it
  function selfie(p, a, set, aim, K) { const t = U.uT.value, w = Math.sin(t * 1.7) * 0.5 + 0.5, fix = Math.sin(t * 0.37) > 0.35; BALLIN.pose(p, a, K, quiet(p) ? null : { q: 9, R: { p: [-0.3, 1.58 + Math.sin(t * 0.8) * 0.02, 0.47], n: [1, 0, 0], f: [0.06, 0.25, 1], q: 30, curl: 1.1 }, L: fix ? { p: [0.3 + w * 0.04, 1.53, 0.27], n: [0, 0, 1], f: [w * 0.5 - 0.1, 1, 0.1], q: 10 } : { p: [0.23, 0.97, 0.05], n: [-1, 0, 0], f: [0, -1, 0.2], q: 8 } }); }
  // counting it. one fist holds the fan by the bottom, the other hand picks at the end of it and never goes through
  function count(p, a, set, aim, K) { const w = Math.max(0, Math.sin(U.uT.value * 5)); BALLIN.pose(p, a, K, quiet(p) ? null : { q: 9, R: { p: [-0.13, 1.13, 0.33], n: [0, 0.1, -1], f: [1, 0, -0.1], q: 20, curl: 1.5 }, L: { p: [0.29 + w * 0.04, 1.17 + w * 0.02, 0.27], n: [-0.2, 0, -1], f: [-1, 0.25, 0.25], q: 20, curl: 0.7 } }); }

  // ---------------------------------------------------------------- who and where. x, y and which way they're looking. every line has to fit on a phone
  const TEMP = { who: "temp", sub: "gym", hair: "#14100e", tall: 1.01, wide: 1.05 }, BLACK = "#1b1c20";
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
        { n: "fraud park", x: -3396.6, y: -2368.9, a: -2.45, shirt: "#d9a520", l: ["parking's that way. or that way. it's a field.", "i start at the taco place in ten minutes."] },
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
      as: { who: "polo", shirt: "#dd7a17", pants: "#cbc5b6", hair: "#8f8a84", tall: 1, wide: 1, bend: GROOVE.bend, gear: ["party", "#e0301e"] }, home: 1, each: GROOVE.step, name: "the dancing guy", from: 9, to: 23, spots: [{ n: "college dropout", ...GROOVE.SPOT }],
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
        ["it's a hundred and two out here.", "a hundred and nine with the spins."],
        ["bad day? stand right there.", "ok. now move your left foot. see?"],
      ],
    },
    // the guy at the door at tempted'ish. it's always no, and it's never the same no twice in a row. he's made up. jokes are on the place, never on who works there, and kids get sent home
    bouncer: {
      as: { who: "polo", shirt: "#17171a", pants: "#1d1e22", hair: "#1d1611", tall: 1.07, wide: 1.2, bend: ISH.bend, gear: ["shades", "#17171a"] }, home: 1, name: "the bouncer", wait: 6, from: 11, to: 26, spots: [{ n: ISH.NAME, ...ISH.DOOR }],
      kid: [["nope. how old are you? don't answer that.", "go home. drink some water."], ["still no.", "you'll be a no when you're forty nine, too."]],
      bits: [
        ["can't let you in. dress code.", "you're overdressed."],
        ["we're full.", "there's nobody in there. that's how full it is."],
        ["not tonight. the buffet won."],
        ["i need two forms of id.", "and one for the car."],
        ["you're not on the list.", "there's no list. you're still not on it."],
        ["it's a private party.", "it's mine. i'm having it out here."],
        ["the health inspector's in there.", "he's been in there since thursday."],
        ["closed for remodeling.", "since 2009."],
        ["it says tempted. ISH.", "the ish is where you go home."],
        ["shrimp's out.", "not run out. OUT. watch your feet."],
        ["roof's leaking.", "bring a bucket and we'll talk."],
        ["cover's $409.", "it was five till you pulled up."],
        ["it holds ninety.", "i count as forty."],
        ["wrong door.", "yeah, there's only the one."],
        ["we don't take cards. or cash.", "or people."],
        ["tacos? we don't have tacos.", "the map's wrong. the map's always been wrong."],
        ["you're here for the taco truck.", "everybody is. there's no taco truck."],
        ["i saw you park.", "no."],
        ["you smile too much.", "folks'll think we're nice."],
        ["power's out.", "the sign? the sign's on its own thing."],
        ["you were here last week.", "no? then who ate all the rolls."],
        ["come back tomorrow.", "it'll be no then too, but fresh."],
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
  let lx = 0, ly = 0, jump = 0, lookT = 0; const seen = new Set(), deal = l => l.map(b => [Math.random(), b]).sort((a, b) => a[0] - b[0]).map(b => b[1]), near = l => l.reduce((a, b) => Math.hypot(b.x - camX, b.y - camY) < Math.hypot(a.x - camX, a.y - camY) ? b : a);
  for (const k in ALL) { const F = ALL[k]; F.p = F.s = F.play = null; F.rest = 0; F.bag = []; if (!F.home) hooks.ready.push(() => FOLK.lend(F.as.who, F.as.sub, () => near(F.spots))); }      // the body comes down when you get close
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
      const s = near(F.spots), d = Math.hypot(camX - s.x, camY - s.y), open = (env.hour > F.from && env.hour < F.to || env.hour < F.to - 24) && !(env.flood > 0.15), unseen = q => jump > 0 || NPC.hiddenSpot(q.x, q.y, 3);
      if (F.p) { const away = Math.hypot(camX - F.s.x, camY - F.s.y); if (away > 260 || (!here(F) || !open || F.s !== s) && away > (here(F) && !open ? 0 : 60) && unseen(F.p)) drop(F); }
      if (!F.p && open && d < 200 && unseen(s)) stand(F, s);
    }
    if (!here(F)) { F.play = null; return; } const p = F.p, w = { shirt: F.s.shirt, pants: "#26272c", ...F.as }; p.hush = !F.play || !!p.bend; p.shirt = w.shirt; p.pants = w.pants; if (p.body) { p.body.hair = w.hair; if (F.way) p.body.way = F.way; }
    if (F.each) F.each(p, F.s, dt); if (F.as.prop) p.prop = p.off ? "" : F.as.prop; p.shed = p.off && p.gear && p.gear[0] === "cash" ? p.gear : 0; if (p.off) { F.play = null; F.rest = 4; return; }
    const d = D(p, car), busy = S.stars || S.dead || S.busted || MISSIONS.cur || BOOTH.on || GAME.shop;
    if (!F.play) { if (d < (car === player ? 7 : 11) && Math.hypot(car.vx, car.vy) < 7 && !busy && F.rest <= 0 && !POPS.few()) F.play = { l: bit(F), i: 0, t: 0 }; return; }
    if (busy || d > 22) { F.play = null; F.rest = 8; return; } if (HUD.cut && F.play.i && F.play.t > 0) { F.play.i--; F.play.t = 0; } if ((F.play.t -= dt) > 0) return;
    if (F.play.i >= F.play.l.length) { F.play = null; F.rest = F.wait || 14; return; }
    const q = F.play.l[F.play.i], long = 1.7 + q.length * 0.045; if (HUD.chat(!F.play.i && F.name ? `${F.name}: "${q}"` : `"${q}"`, long + 0.3)) { F.play.i++; F.play.t = long; }
  }
  hooks.step.push(dt => { jump = Math.hypot(camX - lx, camY - ly) > 80 ? 0.5 : jump - dt; lx = camX; ly = camY; const off = DEMO.on || STRESS.on, look = (lookT -= dt) < 0 || jump > 0; if (look) lookT = 0.5; for (const k in ALL) if (off) drop(ALL[k]); else run(ALL[k], dt, look); });
  return { ALL, KINDS: Object.keys(MAKE), init, put, seen, clear() { for (const k in meshes) meshes[k].count = 0; }, done(f) { for (const k in meshes) f(meshes[k]); } };
})();
