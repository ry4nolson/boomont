// the dancing guy on college dropout. he's made up, he isn't anybody real, and he's having the best day of anybody in town. so the jokes are his, they're never about him.
// this is his moves, his song, his boombox and the furniture store he's out front of. the santa suit is santa.js. where he stands and what he says is in fans.js (`groove` in ALL).
"use strict";
const GROOVE = (() => {
  const S = GAME.S, P = PART, RGB = (r, g, b) => 100 + r * 1024 + g * 32 + b, SPOT = { x: -485.5, y: 1176, a: Math.PI }, BOX = { x: -487.6, y: 1175.6, a: Math.PI + 0.15 }, BPM = 112, KINDS = ["boombox", "sofa", "recliner"];
  // the furniture store behind him. the real guy dances out front of one, so ours does too. it's a store like any other on the map, with a sign and a lot, and a few things out front nobody's buying
  const STORE = { x: -492, y: 1148, w: 15, d: 5.5, h: 5.6 }, LOT = [-512, 1153.5, -464, 1169], OUT = [["sofa", -502.5, 0.05, 0x8a3b2c], ["sofa", -498.2, -0.08, 0x5a6b3a], ["recliner", -484.6, 0.2, 0x3a5a86], ["recliner", -482.6, -0.15, 0x7a5a34], ["sofa", -479.8, 0.04, 0xb09468]];
  const sin = Math.sin, PI = Math.PI, ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, ab = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

  // ---------------------------------------------------------------- the moves. b is the beat. same numbers as the skater's (LOOK in skates.js):
  // middle: left, how much the knees give, ahead. back: lean, turn, tip over. head: chin down, look left. each foot: left, up, ahead, which way it points, toes down. arms, left then right: upper half, then lower, out is +
  const put = (hip, back, head, fl, fr, al, ar) => [...hip, ...back, ...head, ...fl, ...fr, ...al, ...ar], dip = b => 0.075 + 0.035 * Math.cos(b * TAU), sway = b => { const s = sin(b * PI); return Math.sign(s) * Math.abs(s) ** 0.6; };
  const HIP = [0.72, -0.62, -0.32, -0.72, -0.5, 0.42];      // a hand on his hip
  const LOOK = {
    // side to side, and he snaps on the way
    step(b) { const s = sway(b), arm = v => [0.42, -0.8, 0.1 + v * 0.35, 0.12, 0.35 + v * 0.45, 0.85]; return put([s * 0.1, dip(b), 0], [0.05, s * 0.28, -s * 0.09], [0.04 * Math.cos(b * TAU), s * 0.2], [0.15, Math.max(0, -s) * 0.07, 0.02, 0.25, Math.max(0, -s) * 0.4], [-0.15, Math.max(0, s) * 0.07, 0.02, -0.25, Math.max(0, s) * 0.4], arm(-s), arm(s)); },
    // up there, down here. you know the one
    disco(b) { const k = ease(0.5 + 0.75 * Math.cos(b * PI / 2)), s = k * 2 - 1; return put([-s * 0.09, dip(b), 0], [0.03, lerp(0.35, -0.2, k), s * 0.1], [lerp(0.18, -0.3, k), lerp(0.4, -0.55, k)], [0.17, 0, 0.03, 0.35, 0], [-0.17, 0, -0.02, -0.3, k * 0.12], HIP, [...ab([-0.3, -0.62, 0.7], [0.85, 0.42, 0.12], k), ...ab([-0.62, -0.62, 0.45], [0.18, 1, 0.1], k)]); },
    // both arms up, like there's a band
    wave(b) { const s = sway(b), up = v => [0.42 + v * 0.42, 0.86, 0.1, 0.12 + v * 0.62, 0.95, 0.08]; return put([s * 0.08, dip(b), 0], [-0.04, s * 0.12, -s * 0.14], [-0.2, s * 0.15], [0.15, 0, 0, 0.25, Math.max(0, -s) * 0.25], [-0.15, 0, 0, -0.25, Math.max(0, s) * 0.25], up(s), up(-s)); },
    // running, and not going anywhere
    run(b) { const s = sin(b * PI), l = Math.max(0, s), r = Math.max(0, -s), arm = v => [0.22, -0.85, v * 0.55, 0, 0.35 + v * 0.35, 0.95]; return put([-s * 0.04, 0.06 + 0.03 * Math.cos(b * TAU), 0], [0.12, s * 0.2, 0], [-0.06, 0], [0.1, l * 0.3, 0.04 + l * 0.16 - r * 0.12, 0.08, l * 0.45], [-0.1, r * 0.3, 0.04 + r * 0.16 - l * 0.12, -0.08, r * 0.45], arm(-s), arm(s)); },
    // one hand on his head, and the other one waters the yard
    sprinkler(b) { const q = b % 4, k = q < 3 ? (Math.floor(q * 2) + ease((q * 2) % 1 * 2.2)) / 6 : 1 - ease(q - 3), t = lerp(-0.75, 0.6, k); return put([0, dip(b * 2), 0], [0.05, t, 0], [0.02, t * 0.5], [0.15, 0, 0.02, 0.3, 0], [-0.15, 0, 0, -0.3, 0], [0.86, 0.5, 0.05, -0.72, 0.62, -0.12], [0.3 - t * 0.6, 0.12, 1, 0.12 - t * 0.7, 0.14, 1]); },
    twist(b) { const s = sin(b * PI), arm = v => [0.5, -0.72, v * 0.3, -0.12, 0.1 + v * 0.2, 0.95]; return put([s * 0.05, 0.17 + 0.06 * sin(b * PI / 4), -0.02], [0.14, -s * 0.5, 0], [-0.12, s * 0.35], [0.12, 0, 0.03, 0.15 + s * 0.6, 0.12], [-0.12, 0, 0.03, -0.15 + s * 0.6, 0.12], arm(s), arm(-s)); },
    // two pulls to get it started, then he does the yard
    mower(b) {
      const q = b % 8; if (q < 4) { const u = q % 2, k = u < 1 ? ease(u * 1.3) : 1 - ease((u - 1) * 3.2); return put([0, 0.09 + k * 0.1, 0], [0.18 + k * 0.42, -0.3 + k * 0.65, 0], [0.1, 0], [0.16, 0, 0.16, 0.2, 0], [-0.16, 0, -0.12, -0.4, 0], [0.3, -0.7, 0.6, -0.1, -0.7, 0.6], [...ab([0.62, -0.35, -0.7], [0, -0.72, 0.7], k), ...ab([0.1, -0.1, 1], [-0.05, -0.85, 0.6], k)]); }
      const s = sin(b * PI), l = Math.max(0, s), r = Math.max(0, -s), arm = [0.12, -0.72, 0.62, 0.02, -0.1, 1]; return put([-s * 0.05, 0.07, 0], [0.24, s * 0.08, 0], [-0.12, sin(b * PI / 4) * 0.4], [0.1, l * 0.16, 0.06 + l * 0.1, 0.08, l * 0.3], [-0.1, r * 0.16, 0.06 + r * 0.1, -0.08, r * 0.3], arm, arm);
    },
    // all the way around
    spin(b, T) { const k = sin(clamp(T / 4, 0, 1) * PI), arm = [lerp(0.9, 0.35, k), lerp(-0.2, -0.6, k), lerp(0.2, 0.6, k), lerp(0.85, -0.6, k), lerp(0.2, 0.4, k), lerp(0.3, 0.7, k)]; return put([0, 0.06 + (1 - k) * 0.05, 0], [0.03, 0.1, 0], [-0.05, 0.2], [0.075, 0, 0.03, 0.1, 0.3 * k], [-0.075, 0, -0.05, -0.1, 0.3 * k], arm, arm); },
    // you honked. this one's yours
    you(b) { const s = sway(b), arm = v => { const k = ease(0.5 + v * 0.6); return [...ab([0.55, -0.6, -0.45], [0.28, -0.45, 0.85], k), ...ab([-0.05, 0.3, 1], [-0.02, 0.12, 1], k)]; }; return put([s * 0.08, dip(b), 0.02], [0.08, -s * 0.3, -s * 0.06], [-0.05, 0], [0.18, 0, 0.05, 0.3, Math.max(0, -s) * 0.3], [-0.18, 0, 0.02, -0.3, Math.max(0, s) * 0.3], arm(s), arm(-s)); },
  };
  const ROUTINE = ["step", "disco", "run", "spin", "wave", "twist", "mower", "step", "sprinkler", "spin", "disco", "wave"], LONG = { spin: 4 };      // eight beats each, but the spin's four

  let beat = 0, at = 0, yell = 0, fix = 0, him = null;      // fix: he's new here, so he needs a boombox that works, once the block's there to put it on
  const g = { looks: Object.fromEntries(Object.keys(LOOK).map(k => [k, (t, w) => LOOK[k](w, t)])), w: 0, in: 0, a: 0 };
  const say = ["THAT'S the one!", "i see you!", "this one's for you!", "one more time!", "you've got rhythm. in your horn."];
  // his whole body, on the beat. it's the skater's bones with no skates on
  function bend(p, a, setQ, aim, K) { if (p.off || p.down || !p.groove) { g.in = 0; return; } SKATES.bend(p, a, setQ, aim, K);
    const q = g.looks[g.now.n](g.now.t, g.w); for (const [b, i, k] of [[10, 18, 1], [15, 24, -1]]) { const l = Math.hypot(q[i + 3], q[i + 4], q[i + 5]), [x, y, z] = [q[i + 3] / l, q[i + 4] / l, q[i + 5] / l], u = y / Math.max(0.2, 1 + x), n = [u * (1 + x), u * y - 1, u * z]; aim(b, k, 1, [x * 0.35 + n[0] * 0.94, y * 0.35 + n[1] * 0.94, z * 0.35 + n[2] * 0.94]); }      // fingers closed. flat hands look like he's directing planes
    g.in = Math.min(1, g.in + K.dt * 2.5); a.mix = g.in; }
  function next(n) { SKATES.go(g, n, {}); at = beat; }
  // every frame he's out there. p is him, s is where he stands
  function step(p, s, dt) {
    if (p !== him) { him = p; g.now = g.was = null; g.i = -1; g.in = 0; yell = 0; fix = 1; } if (fix) fix = !again(); p.groove = g; g.w = beat; if (p.off || p.down) return;
    if (!g.now) next("step"); g.now.t = beat - at; g.mix = Math.min(1, g.mix + dt * 4.2);
    if (yell > 0) { yell -= dt; if (g.now.n === "spin" ? g.now.t >= 4 : g.now.n !== "you") next(g.now.n === "spin" ? "you" : "spin"); if (yell <= 0) next("step"); }
    else if (g.now.t >= (LONG[g.now.n] || 8)) { g.i = (g.i + 1) % ROUTINE.length; next(ROUTINE[g.i]); }
    const to = yell > 0 && g.now.n === "you" ? Math.atan2(car.x - p.x, p.y - car.y) : s.a; p.look = to; g.a += angDiff(to, g.a) * Math.min(1, dt * 6); p.a = g.a + (g.now.n === "spin" ? ease(g.now.t / 4) * TAU : 0);
  }
  // honk at him and he does one for you
  function honk() { if (!him || !people.includes(him) || him.down || him.off || car === player || yell > 0 || Math.hypot(car.x - him.x, car.y - him.y) > 34) return; yell = 6.5; next("spin"); if (!S.stars && !MISSIONS.cur) HUD.chat(`"${pick(say)}"`, 2.4); }

  // ---------------------------------------------------------------- the boombox. run it over and it quits. he doesn't
  Object.assign(window.YARD_BUILD, { boombox(m) {
    const R = RGB(27, 5, 4), K = RGB(3, 3, 4), G = RGB(9, 9, 10), Y = RGB(30, 23, 5), F = 0.115;
    m.box(0, 0.03, 0, 0.74, 0.35, 0.2, R); m.box(0, 0.045, -0.103, 0.7, 0.32, 0.008, K); for (const x of [-0.24, 0.24]) { m.cyl(x, 0.17, -F, 0.112, 0.02, "z", P.chrome, 24); m.cyl(x, 0.17, -F - 0.006, 0.1, 0.02, "z", K, 24); m.cyl(x, 0.17, -F - 0.012, 0.07, 0.02, "z", G, 20); m.cyl(x, 0.17, -F - 0.017, 0.032, 0.02, "z", P.chrome, 14); m.cyl(x, 0.322, -0.11, 0.024, 0.014, "z", P.chrome, 12); }
    m.box(0, 0.075, -0.112, 0.2, 0.125, 0.012, G); m.box(0, 0.095, -0.12, 0.15, 0.07, 0.004, Y); for (const x of [-0.035, 0.035]) m.cyl(x, 0.13, -0.124, 0.014, 0.006, "z", K, 10); for (let i = 0; i < 6; i++) m.box(-0.0875 + i * 0.035, 0.212, -0.114, 0.028, 0.02, 0.018, P.chrome); m.box(0, 0.262, -0.11, 0.34, 0.05, 0.006, Y); m.box(0.05, 0.264, -0.114, 0.006, 0.046, 0.006, R);
    for (const x of [-0.31, 0.31]) m.box(x, 0.38, 0, 0.03, 0.085, 0.03, P.chrome); m.cyl(0, 0.47, 0, 0.017, 0.65, "x", K, 10); m.cyl(0.3, 0.62, 0.07, 0.004, 0.5, "y", P.chrome, 6); m.cyl(0.3, 0.875, 0.07, 0.008, 0.012, "y", P.chrome, 6); for (const x of [-0.28, 0.28]) m.box(x, 0, 0, 0.06, 0.03, 0.16, K);
  },
  // front's the same way as the boombox's. the color's whatever it's handed
  sofa(m) { couch(m, 2.1, 3); }, recliner(m) { couch(m, 0.98, 1); m.loft([[-0.5, 0.42], [-0.78, 0.36], [-0.8, 0.3], [-0.5, 0.3]].map(([z, y]) => [[-0.27, y, z], [0.27, y, z], [0.27, y - 0.09, z + 0.01], [-0.27, y - 0.09, z + 0.01]]), P.paint); } });
  function couch(m, w, n) {
    const T = RGB(7, 4, 2), C = P.paint, h = w / 2, s = (w - 0.4) / n; for (const x of [-h + 0.1, h - 0.1]) for (const z of [-0.36, 0.36]) m.box(x, 0, z, 0.06, 0.1, 0.06, T); m.box(0, 0.1, 0.02, w - 0.1, 0.24, 0.84, C);
    for (const x of [-h + 0.11, h - 0.11]) { m.box(x, 0.1, -0.02, 0.2, 0.42, 0.88, C); m.cyl(x, 0.54, -0.02, 0.12, 0.89, "z", C, 14); } for (let i = 0; i < n; i++) { const x = -h + 0.2 + s * (i + 0.5); m.box(x, 0.34, -0.1, s - 0.02, 0.15, 0.68, C); m.box(x, 0.47, 0.27, s - 0.02, 0.44, 0.2, C); m.cyl(x, 0.9, 0.28, 0.1, s - 0.03, "x", C, 12); }
  }
  // before the map gets indexed: the store, its lot, and a way in off college. roads only connect where they share a corner, so college gets one there
  function build(map) {
    const { x, y, w, d, h } = STORE, rect = (a, b, c, e) => [a, b, c, b, c, e, a, e]; map.buildings.push({ p: rect(x - w, y - d, x + w, y + d), h, t: 1, c: 0xd8cbb0 }); map.areas.push({ k: "pad", own: 1, p: rect(...LOT) }, { k: "clear", own: 1, p: rect(LOT[0] - 2, y - d - 3, LOT[2] + 2, LOT[3] + 3) });
    const X = LOT[2] - 6; for (const r of map.roads) { if (r.x !== "college") continue; for (let j = 0; j + 3 < r.p.length; j += 2) { const [ax, ay, bx, by] = r.p.slice(j, j + 4); if ((ax - X) * (bx - X) >= 0) continue; const Y = Math.round((ay + (by - ay) * (X - ax) / (bx - ax)) * 10) / 10; if (Math.abs(Y - LOT[3]) > 40) continue; r.p.splice(j + 2, 0, X, Y); map.roads.push({ c: 7, w: 7, k: 14408406, x: "place", p: [X, Y, X, LOT[3] - 9] }); return; } }
  }
  const in_ = (x, y) => x > LOT[0] && x < LOT[2] && y > STORE.y - STORE.d && y < LOT[3];
  function place(c, prop) { const y = STORE.y + STORE.d + 1.3; if (c.j === Math.floor(y / 250)) for (const [k, x, a, col] of OUT) if (c.i === Math.floor(x / 250)) prop(k, x, y, 0, Math.PI + a, col); drop(c, prop); }
  function drop(c, prop) { if (c.i === Math.floor(BOX.x / 250) && c.j === Math.floor(BOX.y / 250)) prop("boombox", BOX.x, BOX.y, 0, BOX.a, 0xffffff); }
  // somebody ran it over, and that was a while ago. he's got another one
  function again() { for (const c of WORLD.near(BOX.x, BOX.y, 2)) { const i = (c.props || []).findIndex(p => p.k === "boombox"); if (i < 0) continue; if (c.props[i].hit) { c.props.splice(i, 1); drop(c, (k, x, y, z, a, col) => c.props.push({ k, x, y, z: kerbAt(x, y) ? groundAt(x, y, 0).z : z, a, col, hit: 0 })); if (c.bumps) BUMP.index(c); WORLD.version++; } return true; } return false; }
  // is it still standing there
  const plays = () => WORLD.near(BOX.x, BOX.y, 2).some(c => (c.props || []).some(p => p.k === "boombox" && !p.hit && !p.gone));

  // ---------------------------------------------------------------- his song. there's just the one, and it's ours: a kick, a clap, a bass that won't sit still
  let bus = null, nth = -1, hushed = false, okT = 0, ok = false; const hz = n => 440 * 2 ** ((n - 69) / 12), ROOT = [40, 40, 45, 45, 40, 40, 47, 45], BASS = [0, -1, 12, -1, -1, 0, 12, -1, 0, -1, 10, 12, -1, 7, 10, -1], HOOK = [[0, 24], [3, 27], [6, 29], [8, 31], [11, 29], [14, 27]], TURN = [[0, 31], [2, 34], [4, 36], [7, 34], [10, 31], [12, 29], [14, 27]];
  function wire({ ac, fx }) { if (bus) return bus; const g = ac.createGain(), f = ac.createBiquadFilter(), h = ac.createBiquadFilter(), p = ac.createStereoPanner(); g.gain.value = 0; f.type = "lowpass"; h.type = "highpass"; h.frequency.value = 75; g.connect(h).connect(f).connect(p).connect(fx); return bus = { g, f, p }; }      // a little speaker, so there's no real bottom to it
  function note({ tone, burst }, s, t, q) {
    const g = bus.g, k = s % 16, bar = s >> 4, root = ROOT[bar % 8]; if (k % 4 === 0) { tone(g, t, 0.2, "sine", 150, 48, 0.8); burst(g, t, 0.015, "highpass", 2000, 2000, 0.12); } if (k % 8 === 4) for (const d of [0, 0.012]) burst(g, t + d, 0.13, "bandpass", 1700, 1300, 0.42, 0.8); burst(g, t, k % 4 === 2 ? 0.09 : 0.03, "highpass", 8000, 8000, k % 4 === 2 ? 0.16 : 0.06);
    if (BASS[k] >= 0) tone(g, t, q * 1.5, "sawtooth", hz(root + BASS[k]), hz(root + BASS[k]), 0.2, 0.006); if (k === 3 || k === 6 || k === 11) for (const n of [24, 27, 31, 34]) tone(g, t, q * 0.8, "square", hz(root + n), hz(root + n), 0.035, 0.004);
    if (bar % 4 > 1) for (const [w, n] of bar % 4 === 3 ? TURN : HOOK) if (w === k) { tone(g, t, q * 2.2, "triangle", hz(52 + n) * 0.985, hz(52 + n), 0.15, 0.012); tone(g, t, q * 2, "square", hz(52 + n), hz(52 + n), 0.022, 0.012); }
  }
  // the santa suit's its own file, and it comes down a little after you start playing. he stays home till it's here
  let dressed = false, asked = false; function dress() { if (asked) return; asked = true; const s = document.createElement("script"); s.src = "santa.js"; s.onload = () => { dressed = true; FANS.now(); }; s.onerror = () => { s.remove(); setTimeout(() => { asked = false; }, 20000); }; document.head.append(s); }
  hooks.step.push(dt => { beat += dt * BPM / 60; if (!asked && S.state === "play") dress(); });
  hooks.frame.push(dt => {
    const A = SFX.kit, d = Math.hypot(car.x - BOX.x, car.y - BOX.y); if ((okT -= dt) < 0) { okT = 0.2; ok = !!him && people.includes(him) && d < 120 && plays(); } const on = ok && S.state === "play" && !DEMO.on && !STRESS.on, slow = on && d < 15 && car !== player && Math.hypot(car.vx, car.vy) < 5;
    if (A && slow !== hushed) { hushed = slow; if (slow) SFX.radio(-1); else if (car !== player && !car.spec.bike && SFX.station < SFX.names.length) SFX.radio(SFX.station); }      // pull up next to him and your radio gives up
    if (!A || !on && !bus) return; const b = wire(A), t = A.now(), w = A.at(BOX.x, BOX.y, 11); b.g.gain.setTargetAtTime(on ? w.v * 0.34 * clamp((115 - d) / 40, 0, 1) : 0, t, 0.08); b.f.frequency.setTargetAtTime(700 + 9000 / (1 + (d / 30) ** 2), t, 0.1); b.p.pan.setTargetAtTime(w.p * 0.8, t, 0.1); if (!on) { nth = -1; return; }
    // the notes go by his beat, so his feet land when the kick does
    const q = 60 / BPM / 4; if (nth < beat * 4 - 2) nth = Math.ceil(beat * 4); while (nth < beat * 4 + 1.3) { note(A, nth, t + Math.max(0, (nth - beat * 4) * q), q); nth++; }
  });
  return { SPOT, BOX, STORE, build, under: in_, BPM, KINDS, LOOK, ROUTINE, SAY: say, g, bend, step, honk, place, plays, next, get beat() { return beat; }, get dressed() { return dressed; }, get him() { return him; } };
})();
