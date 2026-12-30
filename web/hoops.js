// raunchy park: one court on the southwest corner of downleaux and dela-what, where ryan says it goes, and the hoa that thinks it runs it. play them one at a time, make it or lose the ball.
// it works with missions off. the mission "past due" plays the same three games and then has to get you out of there.
// the park, the hoa and everything they say are made up. SAID is what they say, CREW is who they are and how good they are.
"use strict";
const HOOPS = (() => {
  const NAME = "raunchy park", HOME = { x: -2350, y: -364 }, C = { ...HOME }, W = 7.5, L = 14, RIM = 3.05, G = 9.8, BALL = 0.15;      // the middle of the court, half its width and length, how high the rim is, where two pointers start
  const H = { x: C.x, y: C.y - 12.3 }, FAR = { x: C.x, y: C.y + 12.3 }, HOOP_ = { ...H }, FAR_ = { ...FAR }, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), fwd = a => [Math.sin(a), -Math.cos(a)], face = (p, t) => Math.atan2(t.x - p.x, p.y - t.y);
  // run is how fast they are without the ball, drive with it. aim is how often a wide open shot goes in, hands is steals, up is blocks
  let ARC = 6.3; const HOA = [
    { n: "the treasurer", who: "polo", shirt: "#2f7a78", pants: "#c9b894", tall: 0.93, wide: 1.45, run: 3.7, drive: 3.4, aim: 0.38, hands: 0.1, up: 0.3, to: 3, hair: "#6f6b66" },
    { n: "the secretary", who: "track", shirt: "#2f7a78", pants: "#23262c", tall: 1, wide: 0.92, run: 5.1, drive: 4.7, aim: 0.45, hands: 0.24, up: 0.45, to: 4, hair: "#7a3a1c" },
    { n: "the president", who: "hoa", shirt: "#23262c", pants: "#23262c", tall: 1.2, wide: 1.05, run: 4.5, drive: 4.2, aim: 0.5, hands: 0.16, up: 0.75, to: 5, hair: "#120e0c" },
  ];
  const MINUTES = {
    hi: ["your dues are late and so's your jumper.", "let the minutes show you got cooked.", "that hoop's four inches over code. so am i."],
    score: [["put it on your account.", "that's a processing fee."], ["so noted.", "motion carries."], ["all in favor? me.", "that's going in the newsletter."]],
    got: [["i'm going to need a receipt.", "that's not in the budget."], ["i'm not writing that down.", "strike that."], ["who approved that?", "i know your landlord."]],
    block: ["denied.", "you didn't file for that.", "not without a permit."], out: ["i'm just a volunteer.", "i resign.", "this isn't over. there's a meeting tuesday."],
  };

  // the middle court at the sports complex. same ball, same rules, different people. whichever court you're close to is the one that's going, C, H and FAR are that one
  const REGULARS = [
    { n: "the warmup", who: "dad", shirt: "#c9b27c", pants: "#23262c", tall: 0.95, wide: 1.15, run: 4, drive: 3.7, aim: 0.36, hands: 0.1, up: 0.3, to: 3, hair: "#3a2a1c" },
    { n: "the ringer", who: "track", shirt: "#f2602a", pants: "#1f2022", tall: 1.03, wide: 0.95, run: 5, drive: 4.7, aim: 0.46, hands: 0.22, up: 0.5, to: 4, hair: "#17120e" },
    { n: "the almost pro", who: "tank", shirt: "#06383c", pants: "#06383c", tall: 1.12, wide: 1, run: 4.9, drive: 4.6, aim: 0.52, hands: 0.18, up: 0.7, to: 5, hair: "#17120e" },
  ];
  const TALK = {
    hi: ["i just got here. go easy.", "they called me in for this.", "i had a tryout once. there was traffic."],
    score: [["my knee's not even warm.", "that one was for the parking lot."], ["i do this for gas money.", "next."], ["they still talk about that one. i do.", "put that on the tape."]],
    got: [["it's windy.", "i was tying my shoe."], ["i'm still getting paid.", "that's one."], ["that's a travel in most states.", "the scout didn't see that."]],
    block: ["not in this complex.", "read the sign.", "nope."], out: MINUTES.out,
  };
  const COURTS = [{ ...HOME, rim: 12.3, arc: 6.3, crew: HOA, said: MINUTES, side: [-9.6, -2.6], ask: "stand here to play the hoa", lose: who => `${HOA[who].n} wins. ${who ? "and you were this close." : "it's $50 and a letter."}`, won: ["your court now", "the hoa's been dissolved. until tuesday."], fined: "you got fined" },
    { x: 0, y: 0, rim: 12.45, arc: 6.75, crew: REGULARS, said: TALK, side: [-9, 2.2], ask: "stand here to get next", lose: who => `${REGULARS[who].n} stays on. ${who ? "you're next again, if you wait." : "that was the easy one."}`, won: ["it's your court", "you beat everybody who showed up. it's a tuesday."], fined: "you lost" }];
  let K = COURTS[0], CREW = HOA, SAID = MINUTES;

  // ---------------------------------------------------------------- the sign. a 512 by 256 picture in the big picture of tall signs, so it costs no picture memory
  const CELL = { name: [0, 0, 512, 128], rules: [0, 128, 340, 128], paid: [340, 128, 172, 84], plaque: [340, 212, 172, 44] }; let home = null;
  function panel(g) {
    const line = (t, x, y, f, max, col) => { g.font = `800 ${f}px "Barlow Condensed", "Arial Narrow", sans-serif`; const w = g.measureText(t).width; if (w > max) g.font = `800 ${f * max / w}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.fillStyle = col; g.fillText(t, x, y); };
    g.fillStyle = "#4a2f1a"; g.fillRect(0, 0, 512, 128); g.fillStyle = "#5c3b20"; for (let i = 0; i < 6; i++) g.fillRect(0, i * 22, 512, 19); g.strokeStyle = "#f0dfae"; g.lineWidth = 5; g.strokeRect(9, 9, 494, 110); line("raunchy park", 256, 54, 84, 440, "#f0dfae"); line("another amenity of your hoa", 256, 101, 27, 440, "#f0dfae");
    g.fillStyle = "#f4f1e6"; g.fillRect(0, 128, 340, 128); g.fillStyle = "#2f7a78"; g.fillRect(0, 128, 340, 28); line("court rules", 170, 143, 26, 320, "#ffffff"); ["no running. no jumping.", "dribbling by appointment only.", "to dunk, file form 409.", "the hoa always has next."].forEach((t, i) => line(t, 170, 170 + i * 24, 25, 320, "#23262c"));
    g.fillStyle = "#ffd23f"; g.fillRect(340, 128, 172, 84); line("this ball is", 426, 144, 22, 156, "#23262c"); line("PAST DUE", 426, 172, 40, 156, "#b3261e"); line("$50 a bounce", 426, 199, 22, 156, "#23262c");
    g.fillStyle = "#23262c"; g.fillRect(340, 212, 172, 44); line("a gift from your hoa", 426, 225, 21, 160, "#e6e2d6"); line("smelling the flowers: $409", 426, 244, 17, 160, "#e6e2d6");
  }
  function spare(g, nm, x, y, w, S) { if (nm !== NAME) return false; g.save(); g.translate(x, y); g.scale(w / 512, w / 512); g.textAlign = "center"; g.textBaseline = "middle"; panel(g); g.restore(); home = [x / S, y / S, w / 512 / S]; return true; }

  // ---------------------------------------------------------------- the court
  // before the map gets indexed: a clearing in the trees
  function build(map) { map.areas.push({ k: "pitch", p: [HOME.x - 20, HOME.y - 22, HOME.x + 17, HOME.y - 22, HOME.x + 17, HOME.y + 22, HOME.x - 20, HOME.y + 22], own: 1 }, { k: "clear", own: 1, p: [[-9, -6], [9, -6], [9, 9], [-9, 9]].flatMap(([u, n]) => { const q = onBed(u, n); return [q.x, q.y]; }) },
    { k: "park", own: 1, p: [-2514, -405, -2304, -405, -2297, -396, -2296, -345, -2307, -324, -2349, -311, -2384, -299, -2404, -290, -2428, -274, -2429, -324, -2514, -324] }); }      // the grass, out to the streets
  const here = c => c.i === Math.floor(HOME.x / 250) && c.j === Math.floor(HOME.y / 250);
  // ---------------------------------------------------------------- the big concrete letters on the corner, facing the light, in a round brick flower bed
  // BOO. it was BMT till ryan changed it. u runs along the street, the way you read it, n is out toward the street, and a letter is TALL of these shapes high
  const T = { x: -2309, y: -396 }, N1 = [Math.SQRT1_2, -Math.SQRT1_2], U1 = [N1[1], -N1[0]], LOOKS = Math.atan2(N1[0], -N1[1]), TALL = 3.1, DEEP = 0.66, SEAT = 0.92, RX = 5.7, RY = 2.9, onBed = (u, n) => ({ x: T.x + U1[0] * u + N1[0] * n, y: T.y + U1[1] * u + N1[1] * n }), aim = (u, h, n) => [U1[0] * u + N1[0] * n, h, U1[1] * u + N1[1] * n];      // N1 is which way they look
  const LETTERS = [
    { k: "b", w: 0.74, out: [0, 0, 0.68, 0, 0.74, 0.07, 0.74, 0.36, 0.65, 0.43, 0.74, 0.5, 0.74, 0.94, 0.68, 1, 0, 1], holes: [[0.215, 0.16, 0.46, 0.16, 0.515, 0.21, 0.515, 0.38, 0.215, 0.38], [0.215, 0.53, 0.515, 0.53, 0.515, 0.7, 0.46, 0.75, 0.215, 0.75]] },
    { k: "o", w: 0.74, out: [0.1, 0, 0.64, 0, 0.74, 0.1, 0.74, 0.9, 0.64, 1, 0.1, 1, 0, 0.9, 0, 0.1], holes: [[0.27, 0.18, 0.47, 0.18, 0.525, 0.235, 0.525, 0.765, 0.47, 0.82, 0.27, 0.82, 0.215, 0.765, 0.215, 0.235]] },
  ]; LETTERS.push(LETTERS[1]);
  function letters(c, { loose, bucket }, sign) {
    let sd = 409; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, GAP = 0.3, kit = bucket("kit"), { blob, limb } = CROWBAR.shaper(kit, onBed, U1, N1), wall = [0.46, 0.47, 0.49], dirt = [0.075, 0.045, 0.028];
    const FERN = [[0.2, 0.36, 0.05], [0.28, 0.44, 0.07], [0.13, 0.26, 0.05]], WINE = [[0.2, 0.02, 0.05], [0.3, 0.03, 0.07]], BLOOM = [[0.75, 0.03, 0.05], [0.8, 0.08, 0.32], [0.88, 0.86, 0.8], [0.9, 0.35, 0.5], [0.5, 0.05, 0.4]], one = l => l[R() * l.length | 0];
    const V = (u, h, n, a, b) => { const q = onBed(u, n); return [q.x, h, q.y, a / 4, b / 3.2]; }, ring = (t, k) => [Math.sin(t) * (RX - k), Math.cos(t) * (RY - k)];
    // a bunch of leaves, both sides, lit like one round bush. r is how wide, t is how tall
    const leaves = (u, h, n, r, t, col, m) => { for (let i = 0; i < m; i++) { const a = R() * TAU, up = 0.15 + R() * 0.85, o = r * (1.1 - up * 0.6) * (0.6 + R() * 0.5), l = 0.13 + R() * 0.12, cu = Math.cos(a), cn = Math.sin(a), x = u + cu * o, z = n + cn * o, y = h + t * up, w = l * 0.36, tip = V(x + cu * l, y + l * (0.9 - R() * 1.1), z + cn * l, 0.5, 0.5), p = [V(x - cn * w, y, z + cu * w, 0.5, 0.5), V(x + cn * w, y, z - cu * w, 0.5, 0.5), tip].map(q => [q[0], q[1], q[2], 0.125, 0.875]), lit = aim(cu * 0.7, 0.75, cn * 0.7), c0 = col.map(q => q * (0.55 + up * 0.6 + R() * 0.25)); for (const f of [1, -1]) kit.tri(...p, [0, f, 0.001], c0, [lit, lit, lit]); } };
    // the dirt. it's still there if you take the bricks out
    { const n = 28, dirtAt = (k, h) => i => { const [u, v] = ring(i / n * TAU, k), q = onBed(u, v); return [q.x, h, q.y, 0.125, 0.875]; }, a = dirtAt(0.15, 0.03), b = dirtAt(0.34, 0.44), d = dirtAt(1.5, 0.52), mid = [T.x, 0.52, T.y, 0.125, 0.875];
      for (let i = 0; i < n; i++) { const [u, v] = ring((i + 0.5) / n * TAU, 0), col = dirt.map(q => q * (0.8 + R() * 0.5)); kit.quad(a(i), a(i + 1), b(i + 1), b(i), aim(u, 1, v), col); kit.quad(b(i), b(i + 1), d(i + 1), d(i), [0, 1, 0], col); kit.tri(d(i), d(i + 1), mid, [0, 1, 0], col); }
      c.floors.push(addFloor(Array.from({ length: 14 }, (_, i) => { const [u, v] = ring(i / 14 * TAU, 0.34), q = onBed(u, v); return [q.x, q.y]; }).flat(), 0.48)); }
    // the bricks, a piece at a time, so you only knock out what you hit
    const N = 16, H0 = 0.52, brick = bucket("brick"), cap = bucket("stucco");
    for (let i = 0; i < N; i++) { const m = (i + 0.5) / N * TAU, [mu, mn] = ring(m, 0.17), q = onBed(mu, mn), [p0, p1] = [ring(i / N * TAU, 0.17), ring((i + 1) / N * TAU, 0.17)], half = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 2;
      loose("bedwall", q.x, q.y, (([x,, y]) => Math.atan2(y, x))(aim(p1[0] - p0[0], 0, p1[1] - p0[1])), half, 0.17, H0 + 0.12, () => {
        for (let j = 0; j < 2; j++) { const t0 = (i + j / 2) / N * TAU, t1 = (i + (j + 1) / 2) / N * TAU, tm = (t0 + t1) / 2, nn = aim(Math.sin(tm) * RY, 0, Math.cos(tm) * RX), l = Math.hypot(nn[0], nn[2]), o = nn.map(v => v / l), k0 = (i + j / 2) * 1.75, k1 = k0 + 0.875, P = (t, k, h, a, b) => V(...ring(t, k).slice(0, 1), h, ring(t, k)[1], a, b), W = [1.05, 0.92, 0.86], G = [0.86, 0.84, 0.79];
          brick.quad(P(t0, 0, 0, k0, 0), P(t1, 0, 0, k1, 0), P(t1, 0, H0, k1, H0), P(t0, 0, H0, k0, H0), o, W); brick.quad(P(t0, 0.32, 0, k0, 0), P(t1, 0.32, 0, k1, 0), P(t1, 0.32, H0, k1, H0), P(t0, 0.32, H0, k0, H0), o.map(v => -v), W);
          cap.quad(P(t0, -0.05, H0, k0, 0), P(t1, -0.05, H0, k1, 0), P(t1, -0.05, H0 + 0.12, k1, 0.12), P(t0, -0.05, H0 + 0.12, k0, 0.12), o, G); cap.quad(P(t0, 0.37, H0, k0, 0), P(t1, 0.37, H0, k1, 0), P(t1, 0.37, H0 + 0.12, k1, 0.12), P(t0, 0.37, H0 + 0.12, k0, 0.12), o.map(v => -v), G); cap.quad(P(t0, -0.05, H0 + 0.12, k0, 0), P(t1, -0.05, H0 + 0.12, k1, 0), P(t1, 0.37, H0 + 0.12, k1, 0.42), P(t0, 0.37, H0 + 0.12, k0, 0.42), [0, 1, 0], G); }
      }, { keep: 0.86, hard: 3, col: [0.5, 0.2, 0.13] }); }
    { const q = onBed(0, RY + 0.12); loose("plaque", q.x, q.y, LOOKS, 0.75, 0.05, 0.5, () => sign("plaque", q.x, q.y, LOOKS, 1.5, 0.08), { keep: 1, hard: 0.6, col: [0.1, 0.1, 0.1] }); }
    // the letters. each one's a solid piece of concrete with stuff growing out the top, and each one goes over by itself
    let u0 = -(LETTERS.reduce((s, l) => s + l.w * TALL, 0) + GAP * 2) / 2;
    LETTERS.forEach((L, li) => { const at0 = u0, w = L.w * TALL, mid = at0 + w / 2, q = onBed(mid, 0); u0 += w + GAP;
      loose("letter" + L.k, q.x, q.y, LOOKS, w / 2, DEEP / 2, SEAT + TALL, () => {
        const b = bucket("stucco"); LETTERING.carve(b, [L.out, ...L.holes], (x, y, n, a, d) => V(at0 + x * TALL, SEAT + y * TALL, n, a, d), U1, N1, DEEP / 2, wall, TALL);
        // what it stands on
        { const g = GAP / 2, z = SEAT, y0 = 0.4, d = 0.5, a = at0 - g, e = at0 + w + g, S = wall.map(q => q * 0.86); for (const s of [1, -1]) { b.quad(V(a, y0, s * d, a, 0), V(e, y0, s * d, e, 0), V(e, z, s * d, e, z), V(a, z, s * d, a, z), aim(0, 0, s), S); const x = s > 0 ? e : a; b.quad(V(x, y0, d, 0, 0), V(x, y0, -d, 1, 0), V(x, z, -d, 1, z), V(x, z, d, 0, z), aim(s, 0, 0), S); } b.quad(V(a, z, d, a, 0), V(e, z, d, e, 0), V(e, z, -d, e, 1), V(a, z, -d, a, 1), [0, 1, 0], S); }
        // half fern, half red stuff. the fern hangs down the front
        const top = SEAT + TALL, side = li ? 1 : -1; for (let i = 0; i < 11; i++) { const k = (i + 0.5) / 11, u = at0 + 0.12 + k * (w - 0.24), fern = side > 0 ? k > 0.45 : k < 0.5; leaves(u, top - 0.02, (R() - 0.5) * 0.3, 0.3, fern ? 0.42 : 0.3, one(fern ? FERN : WINE), 22);
          for (let j = 0, m = fern ? 7 : 2; j < m; j++) { const f = R() < 0.7 ? 1 : -1, r = 0.15 + R() * R() * 0.85, x = u + (R() - 0.5) * 0.4, z = f * (DEEP / 2 + 0.04 + R() * 0.1), p = [x, top + 0.12 + R() * 0.2, z * 0.7]; limb([u, top, 0], p, 0.02, 0.022, one(fern ? FERN : WINE), 3); if (fern) limb(p, [x + (R() - 0.5) * 0.25, top - r, z + f * 0.05], 0.04, 0.008, one(FERN), 3); } }
      }, { keep: 0.55, hard: 7, col: wall }); });
    // flowers, front and back
    for (let i = 0; i < 22; i++) { const back = i > 14, k = back ? (i - 14.5) / 7 : (i + 0.5) / 15, t = (k - 0.5) * 2, lim = Math.sqrt(1 - t * t * 0.8), u = t * (RX - 0.95), n = (back ? -1 : 1) * lerp(0.85, Math.max(0.9, lim * (RY - 0.75)), R()), tall = Math.abs(t) > 0.82 ? 1.5 : 0.45 + R() * 0.45, q = onBed(u, n);
      loose("flowers", q.x, q.y, 0, 0.22, 0.22, 0.5 + tall, () => { const g = R() < 0.3 ? [0.3, 0.36, 0.3] : one(FERN), hot = one(BLOOM); leaves(u, 0.5, n, 0.42, tall * 0.8, g, 34);
        for (let j = 0; j < 6; j++) { const x = u + (R() - 0.5) * 0.7, y = 0.55 + tall * (0.45 + R() * 0.6), z = n + (R() - 0.5) * 0.6; limb([u, 0.5, n], [x, y, z], 0.014, 0.01, g, 3); blob(x, y, z, 0.08, 0.05, 0.08, hot, 5, 2); } }, { keep: 0.98, hard: 0.6, col: [0.2, 0.36, 0.05] }); }
  }
  // the lights, once. raise() is the rest, every time the block gets built, so whatever got run over stays down
  function place(c, prop) {
    if (here(c)) for (const e of [-1, 1]) { const lx = HOME.x + e * 9.6, ly = HOME.y - 7 * e, a = Math.PI / 2; prop("lotlamp", lx, ly, 0, a, 0x55585c); for (const k of [-1, 1]) c.lamps.push({ x: lx - Math.sin(a) * 1.2 * k, y: ly, z: 8.6, wall: 24, lot: 1, rgb: [7, 6.5, 5.4] }); }
    if (here(c)) for (const e of [-2.7, 2.7]) c.lamps.push({ ...onBed(e, RY + 0.6), z: 0.3, wall: 11, lot: 1, rgb: [5, 4.4, 3.3] });      // two spotlights in the grass
  }
  function raise(c, { loose, box, bucket }) {
    if (!here(c)) return;
    const { x, y } = HOME, UP = [0, 1, 0], kit = bucket("kit"), st = [0.5, 0.52, 0.55], wd = [0.42, 0.29, 0.18], wt = [0.88, 0.87, 0.83], or = [0.95, 0.3, 0.06]; let sd = 911; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, u = 0.125, v = 0.875;
    const rect = (x0, y0, x1, y1, h, col) => kit.quad([x0, h, y0, u, v], [x1, h, y0, u, v], [x1, h, y1, u, v], [x0, h, y1, u, v], UP, col), line = (ax, ay, bx, by, w, h, col) => { const l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l * w / 2, ny = (bx - ax) / l * w / 2; kit.quad([ax + nx, h, ay + ny, u, v], [bx + nx, h, by + ny, u, v], [bx - nx, h, by - ny, u, v], [ax - nx, h, ay - ny, u, v], UP, col); };
    // concrete all around, then paint that's been in the sun since it went down. every square's a little different, and some of it's worn through
    for (let i = -9; i < 9; i++) for (let j = -16; j < 16; j++) {
      const a = x + i, b = y + j, mx = i + 0.5, my = Math.abs(j + 0.5), k = 0.9 + R() * 0.16, on = Math.abs(mx) < W && my < L, key = Math.abs(mx) < 2.5 && my > L - 5.8, worn = on && R() < 0.07 + (key ? 0.1 : 0) + (my < 1.5 ? 0.06 : 0);
      const col = !on ? [0.5, 0.47, 0.41] : worn ? [0.42, 0.43, 0.38] : key ? [0.5, 0.17, 0.11] : [0.13, 0.34, 0.3]; rect(a, b, a + 1, b + 1, 0.05, col.map(q => q * k));
    }
    { const walk = (...p) => line(...p, 2.4, 0.045, [0.52, 0.49, 0.43]); walk(x + 6, y - 16, x + 6, -412.5); walk(x + 9, y - 11, ...Object.values(onBed(-1, -RY - 2.5))); }      // the walks, up to dela-what and over to the letters
    for (const [ax, ay, n] of [[-6, -13, 9], [4, 2, 8], [-3, 11, 7], [7, -6, 6]]) { let px = x + ax, py = y + ay, a = R() * TAU; for (let i = 0; i < n; i++) { const l = 0.6 + R() * 0.9; a += (R() - 0.5) * 1.3; const qx = clamp(px + Math.cos(a) * l, x - 8.8, x + 8.8), qy = clamp(py + Math.sin(a) * l, y - 15.8, y + 15.8); line(px, py, qx, qy, 0.05 + R() * 0.04, 0.066, [0.09, 0.09, 0.08]); px = qx; py = qy; } }
    const ln = (ax, ay, bx, by) => { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 1.4); for (let i = 0; i < n; i++) { const k = 0.72 + R() * 0.3; if (R() > 0.04) line(x + lerp(ax, bx, i / n), y + lerp(ay, by, i / n), x + lerp(ax, bx, (i + 1) / n), y + lerp(ay, by, (i + 1) / n), 0.1, 0.075, wt.map(q => q * k)); } };
    const arc = (cx, cy, r, a0, a1, n) => { for (let i = 0; i < n; i++) { const p = k => [cx + Math.cos(lerp(a0, a1, k / n)) * r, cy + Math.sin(lerp(a0, a1, k / n)) * r]; ln(...p(i), ...p(i + 1)); } };
    ln(-W, -L, W, -L); ln(-W, L, W, L); ln(-W, -L, -W, L); ln(W, -L, W, L); ln(-W, 0, W, 0); arc(0, 0, 1.8, 0, TAU, 28);
    for (const e of [-1, 1]) { ln(-2.5, e * L, -2.5, e * (L - 5.8)); ln(2.5, e * L, 2.5, e * (L - 5.8)); ln(-2.5, e * (L - 5.8), 2.5, e * (L - 5.8)); arc(0, e * (L - 5.8), 1.8, 0, TAU, 24); arc(0, e * 12.3, 6.3, e < 0 ? -0.26 : 0.26, e < 0 ? Math.PI + 0.26 : -Math.PI - 0.26, 34); }
    // a hoop: pole, arm, board, rim. the net moves, so it's drawn with the ball
    for (const [h, e] of [[HOOP_, -1], [FAR_, 1]]) { const py = y + e * (L + 1), by = h.y + e * 0.62; loose("hoop", x, py, 0, 0.14, 0.14, 4, () => {
      box(x, 0, py, 0.22, 3.6, 0.22, 0, "kit", [0.2, 0.26, 0.28]); box(x, 0, py, 0.7, 0.12, 0.7, 0, "kit", st); for (const d of [2.75, 3.5]) box(x, d, (py + by) / 2, 0.12, 0.12, Math.abs(py - by), 0, "kit", [0.2, 0.26, 0.28]); box(x, 2.9, by + e * 0.05, 1.84, 1.1, 0.07, 0, "kit", wt);
      for (const [a, b, w, q] of [[0, 2.9, 1.84, 0.06], [0, 3.94, 1.84, 0.06], [-0.89, 2.9, 0.06, 1.1], [0.89, 2.9, 0.06, 1.1], [0, 3.1, 0.62, 0.05], [0, 3.52, 0.62, 0.05], [-0.29, 3.1, 0.05, 0.45], [0.29, 3.1, 0.05, 0.45]]) box(x + a, b, by - e * 0.01, w, q, 0.07, 0, "kit", or);
      for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU; box(h.x + Math.cos(a) * 0.29, RIM - 0.02, h.y + Math.sin(a) * 0.29, 0.045, 0.045, 0.125, a, "kit", or); } box(x, RIM - 0.05, h.y + e * 0.45, 0.16, 0.08, 0.3, 0, "kit", or);
    }, { keep: 0.55, hard: 7, col: [0.9, 0.9, 0.86] }); }
    // two benches, a table with the clipboard on it, and the signs
    for (const by of [-5.5, 0.5]) { const bx = x + 10.2, q = y + by; loose("bench", bx, q, 0, 0.25, 1.1, 0.8, () => { for (const k of [-0.16, 0, 0.16]) box(bx + k, 0.44, q, 0.13, 0.05, 2.2, 0, "kit", wd); for (const k of [0.62, 0.8]) box(bx + 0.27, k, q, 0.05, 0.13, 2.2, 0, "kit", wd); for (const k of [-0.9, 0.9]) { box(bx, 0, q + k, 0.4, 0.44, 0.08, 0, "kit", st); box(bx + 0.24, 0.4, q + k, 0.06, 0.52, 0.08, 0, "kit", st); } }, { keep: 0.9, hard: 2, col: wd }); }
    { const tx = x - 10.4, ty = y - 5; loose("hoatable", tx, ty, 0, 0.4, 0.9, 1, () => { box(tx, 0.72, ty, 0.75, 0.05, 1.8, 0, "kit", wt); for (const i of [-1, 1]) for (const j of [-1, 1]) box(tx + i * 0.3, 0, ty + j * 0.8, 0.05, 0.72, 0.05, 0, "kit", st); box(tx, 0.77, ty - 0.4, 0.24, 0.02, 0.33, 0, "kit", wd); box(tx, 0.79, ty - 0.4, 0.2, 0.01, 0.28, 0, "kit", [0.95, 0.95, 0.9]); box(tx - 0.05, 0.77, ty + 0.35, 0.3, 0.22, 0.4, 0, "kit", [0.18, 0.4, 0.4]); }, { keep: 0.95, hard: 1, col: wt }); }
    const sign = (k, cx, cy, a, w, h0) => { if (!home) return; const [X, Y, sw, sh] = CELL[k], e = 0.8, [hx, hy, s] = home, u0 = hx + (X + e) * s, u1 = hx + (X + sw - e) * s, v1 = 1 - hy - (Y + e) * s, v0 = 1 - hy - (Y + sh - e) * s, nx = Math.sin(a), ny = -Math.cos(a), rx = -Math.cos(a), ry = -Math.sin(a), h = w * sh / sw, P = (i, z, p, q) => [cx + rx * i * w / 2 + nx * 0.05, z, cy + ry * i * w / 2 + ny * 0.05, p, q]; bucket("sign2").quad(P(-1, h0, u0, v0), P(1, h0, u1, v0), P(1, h0 + h, u1, v1), P(-1, h0 + h, u0, v1), [nx, 0, ny], [0.95, 0.95, 0.95]); };
    for (const [k, sx, sy, a, w, h0] of [["rules", x - 10.3, y + 2.6, -Math.PI / 2, 2.1, 0.9], ["paid", x - 10.3, y - 8.2, -Math.PI / 2, 1.4, 0.8]]) { const h = w * CELL[k][3] / CELL[k][2], ca = Math.cos(a), sa = Math.sin(a); loose("sign", sx, sy, a, w / 2, 0.08, h0 + h, () => { box(sx, h0 - 0.05, sy, w + 0.1, h + 0.1, 0.06, a, "kit", wd); for (const e of [-1, 1]) box(sx + ca * e * (w / 2 + 0.08), 0, sy + sa * e * (w / 2 + 0.08), 0.1, h0 + h + 0.12, 0.1, a, "kit", wd); sign(k, sx, sy, a, w, h0); sign(k, sx, sy, a + Math.PI, w, h0); }, { keep: 0.9, hard: 1.5, col: wd }); }
    letters(c, { loose, bucket }, sign);
  }

  // ---------------------------------------------------------------- what moves: the ball, the nets, the hoa
  let ballM = null, netM = null, mob = [], g = null, me = null, spin = 0, swish = [0, 0], mad = false, still = 0, quit = 0, streak = 0, told = 0, up = 0, taught = 0;
  const b = { x: C.x, y: C.y - 2, z: BALL, vx: 0, vy: 0, vz: 0, own: null, fly: null, rest: true, last: null, no: 0, dt: 0.016, how: "", ph: 0, top: 1, side: -1, want: -1, mix: 1, from: null };
  function make() {
    const patchy = o => patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, ...o }), { fade: 1 });
    { const q = new THREE.SphereGeometry(BALL, 28, 20).toNonIndexed(), p = q.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 3) { const m = k => (p[k](i) + p[k](i + 1) + p[k](i + 2)) / 3 / BALL, X = m("getX"), Y = m("getY"), Z = m("getZ"), dark = Math.abs(Y) < 0.07 || Math.abs(X) < 0.07 || Math.abs(Math.hypot(X - 1.05, Y) - 0.72) < 0.06 || Math.abs(Math.hypot(X + 1.05, Y) - 0.72) < 0.06; for (let e = 0; e < 3; e++) c.set(dark ? [0.05, 0.035, 0.03] : [0.86, 0.26, 0.05], (i + e) * 3); } q.setAttribute("color", new THREE.BufferAttribute(c, 3)); ballM = R3.inst(q, patchy({}), 1, []); }
    { const P = [], N = [], K = [], n = 10, r = t => 0.28 - 0.12 * Math.sqrt(t), pt = (a, t) => [Math.cos(a) * r(t), -0.46 * t, Math.sin(a) * r(t)], str = (A, B) => { const m = [(A[0] + B[0]) / 2, 0, (A[2] + B[2]) / 2], l = Math.hypot(m[0], m[2]) || 1, o = [-m[2] / l * 0.011, 0, m[0] / l * 0.011], q = [[-1, A], [1, A], [1, B], [-1, B]].map(([s, v]) => [v[0] + o[0] * s, v[1], v[2] + o[2] * s]); for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...q[i]); N.push(m[0] / l, 0, m[2] / l); K.push(0.9, 0.89, 0.84); } };
      for (let i = 0; i < n; i++) for (const e of [-1, 1]) for (let j = 0; j < 4; j++) str(pt((i + e * j * 0.5) / n * TAU, j / 4), pt((i + e * (j + 1) * 0.5) / n * TAU, (j + 1) / 4));
      const q = new THREE.BufferGeometry(); for (const [k, a] of [["position", P], ["normal", N], ["color", K]]) q.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); netM = R3.inst(q, patchy({}), 2, [], false); }
  }
  const upright = h => BUMP.near(h.x, h.y + (h === H ? -2.7 : 2.7), 0.6).some(e => e.k === "hoop");      // somebody might have run it over
  const spot = i => ({ x: C.x + K.side[0] + (i === 1 ? 0.5 : 0), y: C.y + K.side[1] + i * 1.5 });      // where they stand when it isn't their turn
  function gather() { for (const p of mob) { const k = people.indexOf(p); if (k >= 0) people.splice(k, 1); } mob = CREW.map((k, i) => { const s = spot(i), p = makePerson(s.x, s.y, { who: k.who, shirt: k.shirt, pants: k.pants, tall: k.tall, wide: k.wide, hp: 60, hoa: i, bend: arms, a: Math.PI / 2 }); people.push(p); return p; }); mad = false; }
  function scatter() { for (const p of mob) { const k = people.indexOf(p); if (k >= 0) people.splice(k, 1); } mob = []; mad = false; }
  function court(k) { if (K === k) return; if (g) stop(true); scatter(); K = k; CREW = k.crew; SAID = k.said; ARC = k.arc; shut = 0; Object.assign(C, { x: k.x, y: k.y }); Object.assign(H, { x: k.x, y: k.y - k.rim }); Object.assign(FAR, { x: k.x, y: k.y + k.rim }); Object.assign(b, { x: C.x, y: C.y - 2, z: BALL, vx: 0, vy: 0, vz: 0, own: null, fly: null, rest: true }); }
  // they're done. off they go, and somebody else has the court in a minute
  let shut = 0; function run_(x, y) { if (!mob.length || MISSIONS.cur) return; if (g) stop(true); const l = mob; mob = []; mad = false; shut = 45; for (const p of l) { p.hoa = p.bend = undefined; p.hop = p.pose = p.wind = p.shot = 0; p.rel = p.hang = null; if (b.own === p) free(0, 0, 0); if (p.down) continue; NPC.joinWalk(p); const a = Math.atan2(p.y - y, p.x - x) + rand(-0.4, 0.4); p.flee = rand(4, 8); p.fx = Math.cos(a); p.fy = Math.sin(a); if (Math.random() < 0.3) SFX.scream(p); } }
  const scare = (x, y, rad) => { if (mob.some(p => Math.hypot(p.x - x, p.y - y) < rad + 4)) run_(x, y); };
  // you hit one. the hoa takes a vote and comes after you, everybody else runs
  function hit(p, dx, dy) { if (MISSIONS.cur || mad) return; if (K !== COURTS[0]) return run_(p.x - dx, p.y - dy); if (g) stop(true); mad = true; HUD.toast("the hoa: all in favor of beating them up?", 3); for (const q of mob) { q.hitT = 0.6; q.chat = 0; } }

  // ---------------------------------------------------------------- what everybody's doing right now. ballin.js turns it into arms and legs
  function arms(p, a, setQ, aim, K) { BALLIN.pose(p, a, K, doing(p)); }
  function doing(p) {
    const M = BALLIN.move, B = () => BALLIN.into(p, b), it = p === player, in_ = g && (it || p === g.foe), o = in_ && (it ? g.foe : player); if (!in_ && b.own !== p && !(p.shot > 0) && !p.hang) return null;
    if (p.hang) { const e = p.hang.h === H ? 1 : -1; return M.hang(BALLIN.into(p, { x: p.hang.h.x, y: p.hang.h.y + e * 0.28, z: RIM }), p.hang.t, p.hang.k); } if (it && me.dunk && b.own === p) return M.dunk(B(), me.dunk.t, me.dunk.k);
    if (b.own === p) { if (p.wind > 0) return M.shoot(B(), p.wind, p.rel ? p.rel.t : 0); return M.dribble(B(), b.side > 0 ? 1 : -1, Math.hypot(p.vx || 0, p.vy || 0), o && D(p, o) < 2.4); }
    if (p.shot > 0) return M.follow(1 - p.shot / 0.6); if (!in_) return null;
    if (g.phase === "check") { const k = g.t / 1.25; return g.next !== p ? k < 0.78 ? k > 0.24 ? M.carry(B(), 0) : M.ready() : M.carry([0, 1.12, 0.55], 1) : k > 0.6 ? M.ready() : null; }
    if (g.phase === "dead" || g.phase === "over") return p.hop > 0.04 ? M.follow(0) : g.t < 0.15 ? null : p === g.next ? M.lost() : M.got();
    if (p.pose >= 3) return M.swipe(B(), p.pose - 3, B()[0] > 0 ? 1 : -1); if (p.hop > 0.04) return M.jump(b.own !== o && !(b.fly && b.fly.p === o && b.fly.t < 0.4));
    if (b.own === o) return o.wind > 0 && D(p, o) < 2.6 ? M.contest() : D(p, o) < 4.5 ? M.guard(D(p, o) < 1.8, U.uT.value + (it ? 0 : 2)) : null; if (!b.own && D(p, b) < 1.6 && b.z < 2.6) return M.ready(); return null;
  }

  // ---------------------------------------------------------------- the ball
  const reach = p => 2.05 * (p.tall || 1) + (p.hop || 0);
  function give(p) { b.own = p; b.fly = null; b.vx = b.vy = b.vz = 0; b.rest = false; b.last = p; b.how = ""; if (p) p.wind = 0; }
  function free(vx, vy, vz) { Object.assign(b, { own: null, fly: null, rest: false, vx, vy, vz }); }
  // the ball's in somebody's hands, or on its way down and back up to one. going from one thing to the next it gets there in a sixth of a second and doesn't pop
  function put(p) {
    const dk = p === player && me && me.dunk, how = dk ? "dunk" : p.wind > 0 ? "shot" : "drib", dt = b.dt; if (b.how !== how) { b.how = how; b.mix = 0; b.from = { x: b.x, y: b.y, z: b.z }; if (how === "drib") { b.ph = b.z > 0.6 ? 0 : 0.55; b.top = 1; } } b.vx = p.vx || 0; b.vy = p.vy || 0; let q;
    if (dk) q = BALLIN.out(p, BALLIN.dunk(dk.t, dk.k)); else if (how === "shot") q = BALLIN.out(p, BALLIN.shot(p.wind, p.rel ? p.rel.t : 0)); else {
      // keeps it on the side you're not on. it goes across in front, low
      const o = g && (p === player ? g.foe : player), v = Math.hypot(b.vx, b.vy), L = o && !o.down && D(p, o) < 2.6 ? BALLIN.into(p, { x: o.x, y: o.y, z: 1 })[0] : 0; if ((b.sw = (b.sw || 0) - dt) < 0 && L * b.want > 0.12) { b.want *= -1; b.sw = 1.1; } if (b.ph > 0.1 && b.ph < 0.9) b.side += clamp(b.want - b.side, -dt * 6, dt * 6);
      const low = Math.abs(b.side) < 0.9 ? 0.72 : 1, was = b.ph; b.top += (low - b.top) * Math.min(1, dt * 8); b.ph = (b.ph + dt / (v > 2 ? 0.46 : 0.54)) % 1; if (was < 0.5 && b.ph >= 0.5) SFX.bounce(b.x, b.y, 0.7); spin += dt * 9;
      const s = BALLIN.size(p)[0], c = 1 - Math.abs(b.ph * 2 - 1), h = 1 - Math.pow(c, 1.7), top = 0.76 * s * b.top; q = BALLIN.out(p, [b.side * 0.33, 0, 0.36 + Math.min(0.24, v * 0.05) + (1 - Math.abs(b.side)) * 0.1]); q.z = (p.z || 0) + BALL + Math.max(0, top - BALL) * h;
    }
    b.mix = Math.min(1, b.mix + dt / 0.17); const k = b.mix * b.mix * (3 - 2 * b.mix); if (k < 1) { b.from.x += b.vx * dt; b.from.y += b.vy * dt; } b.x = lerp(b.from.x, q.x, k); b.y = lerp(b.from.y, q.y, k); b.z = lerp(b.from.z, q.z, k);
  }
  // off the hand and up. in is decided when you let go, the flight just shows you. a miss aims for the iron
  function throwIt(p, h, goes, two) {
    const d = Math.max(0.4, D(b, h)), T = 0.62 + d * 0.058, a = Math.random() * TAU, off = goes ? 0 : 0.3, tx = h.x + Math.cos(a) * off, ty = h.y + Math.sin(a) * off, tz = goes ? RIM : RIM + BALL; b.own = null; b.rest = false; b.last = p; p.wind = 0; p.rel = null; p.shot = 0.6;
    b.fly = { t: 0, T, x: b.x, y: b.y, z: b.z, vx: (tx - b.x) / T, vy: (ty - b.y) / T, vz: (tz - b.z + G * T * T / 2) / T, goes, h, p, two, a }; SFX.swing();
  }
  function flyBall(dt) {
    const f = b.fly; f.t += dt; const t = Math.min(f.t, f.T); b.x = f.x + f.vx * t; b.y = f.y + f.vy * t; b.z = f.z + f.vz * t - G * t * t / 2;
    // somebody gets a hand on it. only on the way up
    if (g && g.on && f.t < 0.4) { const o = f.p === player ? g.foe : player; if (!o.down && Math.hypot(o.x - b.x, o.y - b.y) < 0.95 && o.hop > 0.2 && b.z < reach(o) + 0.45) { const a = Math.random() * TAU; free(Math.cos(a) * 3.4, Math.sin(a) * 3.4 + 1.5, 1.5); b.last = o; SFX.slap(b.x, b.y, 14); HUD.toast(o === player ? pick(["get that out of here.", "blocked. put it in the minutes."]) : pick(SAID.block), 2); return; } }
    if (f.t < f.T) return; const i = f.h === H ? 0 : 1; b.fly = null;
    if (f.goes) { swish[i] = 1; SFX.swish(b.x, b.y); free(0, (i ? -1 : 1) * 0.3, -2.4); bucketOf(f); return; }
    SFX.clank(b.x, b.y); swish[i] = 0.25; const v = rand(1.2, 3.1); free(Math.cos(f.a) * v, Math.sin(f.a) * v + (i ? -1.4 : 1.4), rand(2.2, 4)); if (!g && f.p === player) { streak = 0; }
  }
  function loose(dt) {
    if (b.rest) return; b.vz -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const h = b.y < C.y ? H : FAR, e = h === H ? -1 : 1, bd = h.y + e * 0.55;
    if (b.z > 2.8 && b.z < 4.1 && Math.abs(b.x - h.x) < 0.95 && (b.y - bd) * e > -BALL && (b.y - bd) * e < 0.4) { b.y = bd - e * BALL; b.vy = -e * Math.abs(b.vy) * 0.6; }      // the board
    if (b.z < BALL) { b.z = BALL; if (b.vz < -1) { SFX.bounce(b.x, b.y, Math.min(1, -b.vz / 6)); b.vz *= -0.68; } else b.vz = 0; const k = Math.exp(-(b.vz ? 0.6 : 1.1) * dt * 3); b.vx *= k; b.vy *= k; } if (buildingAt(b.x, b.y)) { b.vx *= -1; b.vy *= -1; }
    if (!b.vz && Math.hypot(b.vx, b.vy) < 0.08) b.rest = !g; const v = Math.hypot(car.vx, car.vy); if (car !== player && D(b, car) < 1.8 && b.z < 1.4 && v > 3) { b.vx = car.vx * 1.2; b.vy = car.vy * 1.2; b.vz = 3; b.rest = false; SFX.bounce(b.x, b.y, 1); }
  }

  // ---------------------------------------------------------------- a game. who is 0, 1 or 2, done gets 1 if you won and -1 if you didn't
  const no = () => { const S = GAME.S; return S.stars ? "not with the cops here." : S.mount ? "no pets on the court. it's in the bylaws." : !upright(H) ? "somebody ran over the hoop." : ""; };
  function start(who, done) {
    if (!mob.length || mob.some(p => p.down)) gather(); const k = CREW[who], foe = mob[who]; stop(true); COUNT.game(K === COURTS[1] ? "basketball" : "hoops", "go"); player.bend = arms; g = { on: 1, who, k, foe, me: 0, it: 0, done, first: who, seenX: player.x, seenY: player.y, think: 0, stealT: 0, slow: 0 }; mad = false; GAME.S.gun = "fist"; HUD.toast(`${k.n}: ${SAID.hi[who]}`, 4); check(player); return true;
  }
  // check it up top. whoever's got the ball is out past the line, the other one's in front of them
  function check(p) { g.phase = "check"; g.t = 0; g.pass = null; g.shot = g.dunk = null; g.hold = 0; g.armed = false; g.clear = true; g.next = p; b.own = null; b.fly = null; b.rest = true; player.wind = g.foe.wind = 0; player.rel = g.foe.rel = null; g.held = 0; g.from = [player, g.foe].map(q => ({ x: q.x, y: q.y })); g.b0 = { x: b.x, y: b.y, z: b.z }; label(); }
  function stop(quiet) {
    player.wind = player.shot = 0; player.rel = player.hang = null; if (g && g.dunk) GAME.S.hopV = -1; if (g || b.own === player) label(true); if (g) { const s = g; if (!s.foe.down) s.foe.wind = s.foe.hop = s.foe.shot = 0; s.foe.rel = null; g = null; if (!quiet) { COUNT.game(K === COURTS[1] ? "basketball" : "hoops", "quit"); if (s.done) s.done(-1); } } if (b.own) free(0, 0, 0); show(0);
  }
  function bucketOf(f) {
    const mine = f.p === player, n = f.two ? 2 : 1; if (!g) { if (mine) { streak++; HUD.toast(streak > 2 ? `${streak} in a row` : f.two ? "from downtown boomont" : pick(["good", "all net", "still got it"]), 1.6); } return; } if (!g.on) return;
    if (mine) g.me += n; else g.it += n; const w = g.who, top = mine ? g.me : g.it; g.phase = "dead"; g.t = 0; g.next = mine ? g.foe : player; if (mine) SFX.pickup();
    if (top >= g.k.to) { g.phase = "over"; HUD.toast(`${g.k.n}: ${mine ? SAID.out[w] : "game. pay up."}`, 3.5); if (mine) SFX.clear(); return; } HUD.toast(`${g.k.n}: ${pick(mine ? SAID.got[w] : SAID.score[w])}`, 2.4);
  }
  function over() { const s = g, won = s.me > s.it ? 1 : -1; COUNT.game(K === COURTS[1] ? "basketball" : "hoops", won > 0 ? "won" : "lost"); stop(true); if (s.done) s.done(won); }

  // ---------------------------------------------------------------- your half of it
  const Btn = () => { const S = SAVE.crime && mouse.down; return { act: !!(keys.fire || keys.punch || S || touch.fire || touch.punch || pad.punch || pad.gas > 0.5), hop: !!(keys.hb || touch.jp || pad.hb) }; };
  // how good it was when you let go. the green part's wider up close
  const green = d => ({ at: 0.74, w: clamp(0.17 - d * 0.0095, 0.07, 0.15) });
  function crowd(h, o) { if (!g || !g.on || o.down) return 0; const d = D(player, o); return clamp(1 - (d - 0.8) / 1.5, 0, 1) * (o.hop > 0.2 ? 1 : 0.55); }
  function mine(dt, btn) {
    const h = g ? H : D(player, H) < D(player, FAR) ? H : FAR, d = D(player, h), any = btn.act || btn.hop, s = me; if (!any) s.armed = true;
    if (s.dunk) { const q = s.dunk, t = q.t = Math.min(1, q.t + dt / 0.86), e = h === H ? 1 : -1, s1 = BALLIN.size(player)[0], up = Math.max(0, (t - 0.24) / 0.76), tall_ = RIM + 0.02 - 0.07 - 1.98 * s1, k = t * (1.55 - 0.55 * t);      // a step and a half, then up. how high comes from how tall you are
      player.x = lerp(q.x, h.x, k); player.y = lerp(q.y, h.y + e * 0.55, k); player.hop = Math.max(q.z * (1 - up), Math.sin(up * Math.PI * 0.56) / Math.sin(Math.PI * 0.56) * tall_); player.a += angDiff(face(player, h), player.a) * Math.min(1, dt * 18); if (t > 0.24 && !q.up) { q.up = 1; SFX.swing(); } player.vx = player.vy = 0; GAME.S.hopV = 0; put(player);
      if (t >= 1) { const o = g && g.foe, stuffed = o && !o.down && o.hop > 0.3 && D(o, player) < 1.8 && Math.random() < 0.7; s.dunk = null; if (g) g.dunk = null; GAME.S.hopV = -0.5; if (!stuffed) player.hang = { t: 0, h, k: q.k, x: player.x, y: player.y, z: player.hop }; if (stuffed) { const a = Math.random() * TAU; free(Math.cos(a) * 4, Math.sin(a) * 4, 2); b.last = o; HUD.toast(pick(SAID.block), 2); SFX.slap(b.x, b.y, 18); } else { b.x = h.x; b.y = h.y; b.z = RIM; free(0, 0, -5); swish[h === H ? 0 : 1] = 1.6; shake = Math.max(shake, 5); if (K !== COURTS[0] && !g) HUD.toast("the sign says you can't do that.", 2); SFX.clank(h.x, h.y); SFX.swish(h.x, h.y); bucketOf({ p: player, two: 0 }); } } return; }
    if (g && !g.clear) { if (d > ARC + 0.2) { g.clear = true; HUD.toast("ok. now score.", 1.4); } }
    if (player.rel) { const r = player.rel; r.t = Math.min(1, r.t + dt / 0.13); put(player); if (r.t >= 1) { s.hold = 0; throwIt(player, r.h, r.goes, r.two); } return; }      // it leaves your hands a hair after you let go, once your arms are up
    if (s.hold > 0) {
      player.wind = Math.min(1, s.hold); player.a += angDiff(face(player, h), player.a) * Math.min(1, dt * 16); s.hold += dt / 0.72; const z = green(d); show(s.hold, z);
      if (!any || s.hold > 1.12) { const off = Math.abs(s.hold - z.at), good = off < z.w, q = good ? 1 : clamp(1 - (off - z.w) / 0.34, 0, 1), c = crowd(h, g && g.foe), p = (good ? 0.98 : 0.6 * q) - c * (good ? 0.3 : 0.4) - Math.max(0, d - 8.5) * 0.09; s.armed = false; player.rel = { t: 0, h, goes: Math.random() < p, two: d > ARC }; if (!player.hop) GAME.S.hopV = 3.6; show(0); }
      return;
    }
    if (!any || !s.armed) return; if (g && !g.clear) { if (!(s.nag > 0)) HUD.toast("take it out past the line first", 1.6); s.nag = 1.5; return; }
    if (d < 2.9) { s.armed = false; s.dunk = { t: 0, x: player.x, y: player.y, z: player.hop || 0, k: Math.random() < 0.55 ? "one" : "two" }; if (g) g.dunk = 1; return; } if (d > 15) return; s.armed = false; s.hold = 0.001;
  }
  function guard(dt, btn) {
    const s = me; if (!btn.act) s.armed = true; else if (s.armed && !(s.reachT > 0)) { s.armed = false; s.reachT = 0.85; player.pose = 3; SFX.swing(); const o = g.foe; if (b.own === o && D(player, o) < 1.75) { if (Math.random() < (o.wind > 0 ? 0.2 : 0.3)) { SFX.slap(b.x, b.y, 12); give(player); g.clear = false; g.slow = 0; HUD.toast("got it. take it back out past the line.", 2.2); label(); } else g.slow = 0.7; } }
  }

  // ---------------------------------------------------------------- theirs
  const step = (p, x, y, v, dt, look_) => { const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d < 0.05) { p.vx = p.vy = 0; return true; } const q = Math.min(v, d * 7), k = Math.min(1, dt * 11); p.vx = (p.vx || 0) + (dx / d * q - (p.vx || 0)) * k; p.vy = (p.vy || 0) + (dy / d * q - (p.vy || 0)) * k; p.x += p.vx * dt; p.y += p.vy * dt; if (!look_) p.a += angDiff(Math.atan2(dx, -dy), p.a) * Math.min(1, dt * 10); p.phase += dt * v * 2.5; p.amp = v > 3 ? 1 : 0.6; return d < 0.3; };
  function guardMe(dt) {      // stays between you and the hoop, a third of a second late
    const o = g.foe, k = g.k; g.seenX += (player.x - g.seenX) * Math.min(1, dt * 3.4); g.seenY += (player.y - g.seenY) * Math.min(1, dt * 3.4); const s = { x: g.seenX, y: g.seenY }, d = D(s, H) || 1, gap = Math.min(d * 0.5, me.hold > 0 ? 0.9 : 1.5), tx = s.x + (H.x - s.x) / d * gap, ty = s.y + (H.y - s.y) / d * gap; const shut = D(o, player) < 5; step(o, tx, ty, k.run, dt, shut); if (shut) o.a += angDiff(face(o, player), o.a) * Math.min(1, dt * 12);
    if (me.hold > 0 && !g.saw && D(o, player) < 2.2) { g.saw = 1; g.leap = Math.random() < k.up ? rand(0.3, 0.85) : 0; } if (!(me.hold > 0) && !me.dunk) g.saw = 0; if (me.dunk && !g.saw) { g.saw = 1; g.leap = (D(o, H) < 2.4 || D(o, player) < 1.5) && Math.random() < k.up ? 0.4 : 0; } if (g.leap > 0 && (g.leap -= dt) <= 0 && !o.hop) o.hv = 5;
    if (D(o, player) < 1.35 && !(me.hold > 0) && !me.dunk && (g.stealT -= dt) < 0) { g.stealT = 0.5; if (Math.random() < k.hands * (Math.hypot(player.vx, player.vy) < 1 ? 1 : 0.4)) { o.pose = 3; SFX.slap(b.x, b.y, 12); give(o); g.clear = false; g.think = 0; HUD.toast(`${k.n} took it`, 1.6); label(); } }
  }
  function attack(dt) {
    const o = g.foe, k = g.k, d = D(o, H), near_ = D(o, player);
    if (o.rel) { o.vx = o.vy = 0; if ((o.rel.t += dt / 0.13) >= 1) { put(o); throwIt(o, H, o.rel.goes, o.rel.two); } return; }
    if (o.wind > 0) { o.vx = o.vy = 0; o.a += angDiff(face(o, H), o.a) * Math.min(1, dt * 14); g.wind -= dt; o.wind = clamp(1 - g.wind / g.windT, 0.01, 1) * 0.95; if (g.wind <= 0) { const c = clamp(1 - (near_ - 0.8) / 1.5, 0, 1) * (player.hop > 0.2 ? 1 : 0.5), p = (d < 2.6 ? 0.88 : k.aim - Math.max(0, d - 4) * 0.02) - c * 0.42; o.hv = d < 2.6 ? 4.6 : 3.4; o.rel = { t: 0, goes: Math.random() < p, two: d > ARC }; } return; }
    if (!g.clear) { const a = Math.atan2(o.y - H.y, o.x - H.x), q = clamp(a, 0.5, Math.PI - 0.5); step(o, H.x + Math.cos(q) * (ARC + 0.8), H.y + Math.sin(q) * (ARC + 0.8), k.drive, dt); if (d > ARC + 0.2) { g.clear = true; g.think = 0; } return; }
    // pick a side, go around you, pull up when there's room
    if (g.think <= 0) { g.think = rand(0.7, 1.3); g.plan = (g.plan || 0) + 1; const side = o.x > player.x ? 1 : -1, go = Math.random() < 0.68 || g.plan > 3; g.goX = go ? H.x + side * rand(0.4, 1.6) : clamp(o.x + (Math.random() < 0.5 ? -1 : 1) * rand(1.5, 3), C.x - 6.5, C.x + 6.5); g.goY = go ? H.y + rand(1, 1.8) : clamp(o.y + rand(-2, 1), H.y + 2, H.y + 9); } g.think -= dt;
    let tx = g.goX, ty = g.goY; const dx = tx - o.x, dy = ty - o.y, l = Math.hypot(dx, dy) || 1, ax = player.x - o.x, ay = player.y - o.y, on = (ax * dx + ay * dy) / l; if (near_ < 1.7 && on > 0) { const s = Math.sign(dx * ay - dy * ax) || 1; tx = o.x + (dx / l * 0.45 + dy / l * s) * 2; ty = o.y + (dy / l * 0.45 - dx / l * s) * 2; } step(o, clamp(tx, C.x - 7, C.x + 7), clamp(ty, H.y + 0.8, C.y - 0.5), k.drive * (g.slow > 0 ? 1.25 : near_ < 1.3 ? 0.72 : 1), dt);
    g.had += dt; if (d < 2.4 || g.had > 1.2 && near_ > 2.2 && d < 7.4 && Math.random() < dt * 1.6 || g.had > 5.5) { o.wind = 0.01; g.wind = g.windT = d < 2.4 ? 0.38 : 0.54; g.had = 0; g.plan = 0; if (taught < 2) { taught++; HUD.toast(touch.on && !pad.on ? "block. now." : pad.on ? "a to block. now." : "space to block. now.", 1); } }
  }
  function chase(dt) {
    const run = Math.hypot(car.vx, car.vy); mob.forEach((o, i) => { if (o.down) return; const d = D(o, car); o.hitT = (o.hitT || 0) - dt; if (o.pose >= 3 && (o.pose += dt * 3) >= 4) o.pose = 0; if (D(o, C) > 75) { o.vx = o.vy = 0; o.amp = 0; o.pose = 2; return; }
      if (d > (car === player ? 0.95 : 2.4)) { const a = i * 2.1; step(o, car.x + Math.cos(a) * 0.6, car.y + Math.sin(a) * 0.6, 5 + i * 0.25, dt); BUMP.around(o, car.x, car.y, 4, dt); } else o.a = face(o, car);
      if (d < (car === player ? 1.3 : 2.8) && o.hitT <= 0 && !GAME.S.dead) { o.hitT = 1.25; o.pose = 3; SFX.swing(); if (car === player) { GAME.hurt(player, 7, 0, 0, o); SFX.thud(o.x, o.y); } else if (run < 6) { SFX.thud(o.x, o.y); GAME.hurtCar(car, 2, o, null); } } });
  }

  // ---------------------------------------------------------------- on the glass: the score, and the bar next to you while you hold it
  const el = n => document.getElementById(n); let barOn = false, wrote = "";
  function show(k, z) { const e = el("shot"); if (!e) return; if (!k) { if (barOn) { e.hidden = true; barOn = false; } return; } if (!barOn) { e.hidden = false; barOn = true; } const [x, y] = R3.project(player.x, player.y, (player.z || 0) + 1.4); e.style.transform = `translate(${Math.round(x + 34)}px, ${Math.round(y - 46)}px)`; e.children[0].style.cssText = `bottom:${(z.at - z.w) * 100}%;height:${z.w * 200}%`; e.children[1].style.height = Math.min(100, k * 100) + "%"; }
  function tally() { const t = g && g.phase !== "gone" ? `you ${g.me}  ·  ${g.k.n.replace("the ", "")} ${g.it}  ·  first to ${g.k.to}` : ""; if (t === wrote) return; wrote = t; const e = el("score"); e.hidden = !t; e.textContent = t; }
  // the two big buttons say what they do right now
  let lab = ""; function label(off) {
    if (!touch.on) return; const has = !off && (b.own === player || g && g.phase === "check" && g.next === player), k = off ? "" : g ? has ? "shoot,shoot" : "steal,block" : has ? "shoot,shoot" : ""; if (k === lab && (!k || el("t-hb").textContent === k.split(",")[1])) return; lab = k; el("t-door").hidden = !!k; if (!k) { touch.was = touch.armed = null; return; } const [a, c] = k.split(","); el("t-gas").hidden = false; el("t-gas").textContent = a; el("t-hb").textContent = c;
  }

  // ---------------------------------------------------------------- each step
  const idle = { armed: true, hold: 0 };
  function run(dt) {
    const S = GAME.S, foot = car === player; { const k = D(car, COURTS[1]) < 240 ? COURTS[1] : D(car, COURTS[0]) < 400 || MISSIONS.cur ? COURTS[0] : K; if (k !== K) { court(k); } } const near_ = D(car, C); b.dt = dt; me = me || idle;
    if (DEMO.on || STRESS.on) { if (g) stop(true); if (mob.length) scatter(); return; }
    if (near_ > 90 && mad && !MISSIONS.cur) { mad = false; for (const p of mob) p.pose = 0; } if (shut > 0) shut -= dt; if (mob.some(p => !people.includes(p)) && !g) scatter();
    { const p = mob.find(p => p.flee > 0); if (p) run_(car.x, car.y); }
    if (near_ > 260) { shut = 0; if (g) stop(); if (mob.length && !mad) scatter(); if (b.own) free(0, 0, 0); Object.assign(b, { x: C.x, y: C.y - 2, z: BALL, rest: true, own: null, fly: null }); return; } if (!mob.length && near_ < 220 && !MISSIONS.cur && !(shut > 0) && (shut === 0 || near_ > 70 || [0, 2].every(i => { const s = spot(i); return !NPC.seen(s.x, s.y, 2); }))) { gather(); shut = 0; }
    if (me.reachT > 0) me.reachT -= dt; if (me.nag > 0) me.nag -= dt; if (player.shot > 0) player.shot -= dt; for (let i = 0; i < 2; i++) swish[i] *= Math.exp(-dt * 5);
    const bad = !foot || S.dead || S.busted || S.mount || S.enter || S.swim; for (const p of mob) if (p.down) { p.downT = (p.downT || 0) + dt; p.hop = 0; }
    if ((g || b.own === player) && bad) { if (g) stop(); else { stop(true); } }
    if (g && g.foe.down) { const s = g; HUD.toast("that's one way to win. it doesn't count.", 3); stop(true); if (s.done) s.done(-1); }
    if (g && (Math.abs(player.x - C.x) > W + 9 || Math.abs(player.y - C.y) > L + 9)) { HUD.toast("you walked off. that's a forfeit.", 3); stop(); }
    for (const p of mob) { const k = CREW[p.hoa]; p.shirt = k.shirt; p.pants = k.pants; if (p.body) p.body.hair = k.hair; }      // same clothes every time. it's a dress code
    if (mad) chase(dt); else mob.forEach((p, i) => { if (p.down || g && p === g.foe) return; const s = spot(i); if (D(p, s) > 0.4) step(p, s.x, s.y, 2.2, dt); else { p.vx = p.vy = 0; p.amp = 0; p.chat = near_ > 20 || (U.uT.value + i * 3) % 9 < 3 ? 1 : 0; p.a += angDiff(g ? face(p, g.foe) : near_ < 14 ? face(p, player) : Math.PI / 2 + (i - 1) * 0.5, p.a) * Math.min(1, dt * 3); } });
    for (const p of mob) if (!p.down && (p.hop > 0 || p.hv)) { p.hv = (p.hv || 0) - 15 * dt; p.hop = Math.max(0, (p.hop || 0) + p.hv * dt); if (!p.hop) p.hv = 0; } for (const p of mob) { if (p.shot > 0) p.shot -= dt; if (!mad && p.pose >= 3 && (p.pose += dt * 3) >= 4) p.pose = 0; }
    if (g) game(dt); else shootaround(dt, foot && !bad);
    if (b.own) put(b.own); else if (b.fly) flyBall(dt); else loose(dt); label(!g && b.own !== player); tally();
    if (!(me.hold > 0)) show(0);
    if (player.hang) { const h = player.hang, S_ = GAME.S; if ((h.t += dt / 0.42) >= 1 || !foot) { player.hang = null; S_.hopV = -0.5; } else { player.x = h.x; player.y = h.y; player.vx = player.vy = 0; player.hop = h.z - 0.1 * Math.min(1, h.t * 4); S_.hopV = 0; } }      // hold on a second. you earned it
    if (player.bend === arms && !g && b.own !== player && !(player.shot > 0) && !player.hang && !(player.mv && player.mv.all > 0.02)) player.bend = undefined;
    // stay square to who's got it, and to the hoop when you're standing there with it
    if (foot && g && g.phase === "live" && b.own === g.foe && D(player, g.foe) < 5) { GAME.S.aimT = Math.max(GAME.S.aimT || 0, 0.1); player.a += angDiff(face(player, g.foe), player.a) * Math.min(1, dt * 11); } else if (foot && b.own === player && !me.dunk && Math.hypot(player.vx, player.vy) < 0.6) player.a += angDiff(face(player, g || D(player, H) < D(player, FAR) ? H : FAR), player.a) * Math.min(1, dt * 7);
    // from behind, the camera stays on the hoop unless you're looking around yourself. strafing used to swing it
    { const to = env.camMode >= 2 && foot && g ? 0.34 : 0, d = clamp(to - up, -dt * 0.6, dt * 0.6); up += d; look.p += d; }      // and it's up a little higher, so you can see who's in front of you
    if (env.camMode >= 2 && foot && g && look.t > 0.6) { const t = D(player, H) > 2 ? clamp(angDiff(face(player, H), 0), -0.7, 0.7) : camBase; camBase += angDiff(t, camBase) * Math.min(1, dt * 4); }
  }
  function game(dt) {
    const o = g.foe, S = GAME.S, btn = Btn(); g.t += dt; if (g.slow > 0) g.slow -= dt; player.gun = 0; if (player.pose >= 3) { if ((player.pose += dt * 3) >= 4) player.pose = 0; } else player.pose = 0;
    if (g.phase === "check") {
      const off = g.next === player, T = 1.25, k = Math.min(1, g.t / T), e = k * k * (3 - 2 * k), A = [{ x: H.x, y: H.y + 7.6 }, { x: H.x, y: H.y + 5.7 }], to = off ? A : [A[1], A[0]];
      [player, o].forEach((p, i) => { const f = g.from[i]; p.x = lerp(f.x, to[i].x, e); p.y = lerp(f.y, to[i].y, e); p.vx = p.vy = 0; const d = Math.hypot(to[i].x - f.x, to[i].y - f.y); p.a += angDiff(k < 0.8 && d > 1 ? Math.atan2(to[i].x - f.x, f.y - to[i].y) : face(p, i ? player : o), p.a) * Math.min(1, dt * 10); p.amp = d > 1 && k < 0.95 ? 1 : 0; p.phase += dt * 12; });
      // whoever's not getting it picks it up, and bounces it over
      const q = g.next, c = q === player ? o : player, hand = BALLIN.out(c, [0, 1.12, 0.36]); if (k < 0.24) { const m = k / 0.24; b.x = lerp(g.b0.x, hand.x, m); b.y = lerp(g.b0.y, hand.y, m); b.z = lerp(g.b0.z, hand.z, m) + Math.sin(m * Math.PI) * 0.7; } else if (k < 0.76) Object.assign(b, hand); else { const m = (k - 0.76) / 0.24, to_ = BALLIN.out(q, [0, 1.1, 0.4]); if (!g.pass) g.pass = { ...hand }; b.x = lerp(g.pass.x, to_.x, m); b.y = lerp(g.pass.y, to_.y, m); b.z = m < 0.55 ? lerp(g.pass.z, BALL, m / 0.55) : lerp(BALL, to_.z, 1 - Math.max(0, 1 - (m - 0.55) / 0.45) ** 1.6); if (m > 0.55 && !g.pass.hit) { g.pass.hit = 1; SFX.bounce(b.x, b.y, 0.8); } } spin += dt * 3; if (k >= 1) { give(q); me = { armed: false, hold: 0 }; g.phase = "live"; g.had = 0; g.think = 0; g.seenX = player.x; g.seenY = player.y; g.stealT = 1; label(); if (g.who === g.first && !g.me && !g.it && !told) { told = 1; HUD.toast(touch.on && !pad.on ? "hold shoot and let go in the green. run in close to dunk." : pad.on ? "hold x, let go in the green. get in close to dunk." : "hold space, let go in the green. get in close to dunk.", 5); } }
      return;
    }
    if (g.phase === "dead" || g.phase === "over") { o.vx = o.vy = 0; o.amp = 0; if (g.t > (g.phase === "over" ? 1.9 : 1.25) && !(player.hop > 0) && !player.hang) return g.phase === "over" ? over() : check(g.next); return; }
    if (b.own === player) { mine(dt, btn); if (g && g.phase === "live" && !o.down) guardMe(dt); } else { me.hold = 0; me.dunk = null; if (g.dunk) g.dunk = null; guard(dt, btn); if (b.own === o) attack(dt); else if (b.fly) { if (b.fly.p === o) { o.vx = o.vy = 0; } else step(o, H.x + (b.fly.goes ? 0 : 1), H.y + 1.6, g.k.run, dt); } }
    if (g && !b.own && !b.fly && g.phase === "live") {      // it's anybody's
      step(o, b.x, b.y, g.k.run * 0.92, dt); if (!o.hop && D(o, b) < 1.4 && b.z > 2.2 && b.z < 3.2 && b.vz < 0) o.hv = 4.6; const l = b.last; b.no = Math.max(0, b.no - dt); const get = p => D(p, b) < (p === player ? 1.05 : 0.8) && b.z < reach(p) + 0.25, mineIs = get(player), itsIs = get(o);
      if (mineIs || itsIs) { const p = mineIs && itsIs ? (D(player, b) - 0.15 < D(o, b) ? player : o) : mineIs ? player : o; g.clear = p === g.off; give(p); g.had = 0; g.think = 0; me = { armed: false, hold: 0 }; if (p === player && !g.clear) HUD.toast("your ball. take it out past the line.", 1.8); label(); }
      else if (Math.abs(b.x - C.x) > W + 2.5 || b.y < C.y - L - 2.5 || b.y > C.y + 4) { HUD.toast(l === player ? "out. their ball." : "out. your ball.", 1.6); check(l === player ? o : player); return; }
    }
    if (b.own) g.off = b.own;
    if (b.own && !me.dunk && g.phase === "live" && (Math.abs(b.own.x - C.x) > W + 1.6 || b.own.y < C.y - L - 1.6)) { const p = b.own; HUD.toast(p === player ? "you stepped out. their ball." : "out. your ball.", 1.6); return check(p === player ? o : player); }
    const d = D(player, o); if (d < 0.8 && !me.dunk && d > 0.01) { const k = (0.8 - d) / d; player.x += (player.x - o.x) * k; player.y += (player.y - o.y) * k; }      // you can't walk through them. go around
  }
  function shootaround(dt, ok) {
    if (b.own === player) { player.gun = 0; player.bend = arms; mine(dt, Btn()); if (b.own === player && D(player, C) > 32) { stop(true); HUD.toast("the ball stays here", 2); } } else { me.hold = 0; if (b.no > 0) b.no -= dt; if (ok && !b.fly && b.no <= 0 && !GAME.S.stars && !mad && D(player, b) < 1 && b.z < 2.2) { give(player); me = { armed: false, hold: 0 }; if (!taught) HUD.toast(touch.on && !pad.on ? "hold shoot, let go in the green" : pad.on ? "hold x, let go in the green" : "hold space, let go in the green", 3); } if (b.fly) b.no = 0.35; }
  }

  // ---------------------------------------------------------------- the spot in the middle. stand on it and you've got next
  function next(who) { start(who, won => { if (won < 0) { HUD.big(K.fined, "#ff5a3c", K.lose(who), 3.5); return; } if (who < 2) { HUD.big(CREW[who + 1].n, "#ffb03a", `that's ${who + 1} down. you're up again.`, 2); next(who + 1); } else { SFX.win(); HUD.big(K.won[0], "#8fd672", K.won[1], 5); } }); }
  function go(q) { if (q && D(q, C) > 5) return ""; if (!mob.length && shut) return "they ran off. give it a minute"; if (g || mad || car !== player || MISSIONS.cur || GAME.S.dead || GAME.S.busted) return ""; const why = no(); if (why) return why; if (Math.hypot(player.vx, player.vy) > 0.6) { still = 0; return K.ask; } if ((still += 1 / 60) > 0.7) { still = 0; next(0); } return K.ask; }
  hooks.ready.push(() => { Object.assign(COURTS[1], SPORTS.at(SPORTS.HOOP[1], SPORTS.HY)); GAME.places.push({ kind: "hoops", n: NAME, ...HOME, z: 0, r: 1.7, go }, { kind: "hoops", n: "center court", x: COURTS[1].x, y: COURTS[1].y, z: 0, r: 1.7, go }); });
  hooks.step.push(run);
  hooks.frame.push(dt => {
    const c = R3.camera.position, far = Math.hypot(c.x - C.x, c.z - C.y) > 380; if (far) { if (ballM && ballM.count) { ballM.count = netM.count = 0; R3.done(ballM); R3.done(netM); } return; } if (!ballM) make();
    ballM.count = 1; const r = b.own ? spin : (b.x + b.y) / BALL; R3.place(ballM, 0, b.x, b.y, b.z + 0.05, b.own ? b.own.a : Math.atan2(b.vx, -b.vy), b.rest ? 0.4 : -r, 0, 1); R3.done(ballM);
    let n = 0; [H, FAR].forEach((h, i) => { if (!upright(h)) return; const w = swish[i], t = U.uT.value * 22; R3.place(netM, n, h.x, h.y, RIM, 0, Math.sin(t) * w * 0.22, Math.cos(t * 0.8) * w * 0.16, 1 + w * 0.08); n++; }); netM.count = n; R3.done(netM);
  });
  hooks.ready.push(() => FOLK.lend("hoa", "suit", () => HOME));
  return { NAME, C: HOME, H, CREW: HOA, COURTS, court, hit, scare, build, place, raise, spare, start, stop, gather, no, get on() { return !!g || b.own === player; }, get game() { return g; }, get ball() { return b; }, get hold() { return me ? me.hold : 0; }, green, get mob() { return mob; }, angry(k) { mad = k; if (k) for (const p of mob) { p.hitT = 0.6; p.chat = 0; } }, get mad() { return mad; },
    get pace() { return g ? (g.slow > 0 ? 0.35 : me && me.hold > 0 ? 0.22 : b.own === player ? 0.8 : 0.88) : me && me.hold > 0 ? 0.22 : 1; },
    hop: () => !!g && (b.own === player || g.phase !== "live") || b.own === player };
})();
