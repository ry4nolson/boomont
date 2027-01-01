// the tornado. a little music place on 11th hour, north of i-10 and a ways past hamish's, with a stage out in the lot and a band that's too loud for it, 8 at night till 2.
// you hear it before you see it. pull in and your ears ring for two minutes, and so does your horn: it shoves whatever's in front of you out of the way.
// nobody in here is real, and neither are the bands. SONGS is where real local music goes: { file: "/song/play/id.mp3", by, name }, a song that's already on the carport. never a file in the repo, and nothing goes in till whoever made it said yes.
// to move the place, change C. `build` puts it on the map when the game loads, there's no map tool to run.
"use strict";
const TORNADO = (() => {
  const NAME = "the tornado", C = { x: -963.5, y: -1195 }, U_ = [0, -1], N = [-1, 0], W = 5.2, D = 15, H = 4.6, OPEN = 20, CLOSE = 2, LOUD = 120;      // u is up the street, n is out toward it. half as wide and half as deep as it is, and how tall
  const at = (u, n) => ({ x: C.x + U_[0] * u + N[0] * n, y: C.y + U_[1] * u + N[1] * n }), OUT = Math.atan2(N[0], -N[1]), ALONG = Math.atan2(U_[1], U_[0]), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const LOT = [-42, W, -D, 22], WAY = -33, STAGE = { u: -18, n: -9.6, w: 9.6, d: 6.4, h: 1 }, MID = at(STAGE.u, STAGE.n), SPOT = at(-27, 12.5), POLE = { u: 4.5, n: 20.5, z: 6.6 }, STALLS = [-11, -8, -5, -2, 1, 4];

  // ---------------------------------------------------------------- the music
  // a real song is one line: { file: "songs/whatever.mp3", by: "who", name: "what it's called" }. with any in here the made up bands stay home and these play in order.
  // put who made it in CREDITS.md too
  const SONGS = [];
  // four bands, one a night. bpm, the lowest note, how the chords move, and how much the guy on lead has to say
  const BANDS = [
    { n: "the teacup ride", bpm: 168, root: 40, go: [0, 0, 5, 3, 0, 0, 7, 5], feel: "fast", lead: 0.35 }, { n: "mildred's inner ear", bpm: 74, root: 36, go: [0, 0, 0, 1, 0, 0, -2, 1], feel: "slow", lead: 0.2 },
    { n: "three guys and a box fan", bpm: 124, root: 43, go: [0, 5, 7, 5, 0, 5, 7, 7], feel: "swing", lead: 0.6 }, { n: "ceiling fan on high", bpm: 142, root: 38, go: [0, 0, 3, 5, 0, 0, 3, -2], feel: "fast", lead: 0.5 },
  ];
  const SAYS = ["this one's about a ceiling fan.", "we've got shirts. we've got one shirt.", "can we get less of everything in the monitor?", "this next one's new. so were the last six.", "whoever's truck is idling, it's in tune with us. leave it.", "is my mom still here?", "this is our last song. we've got nine more."];
  let bus = null, tape = null, night = Math.floor(Math.random() * 4), band = BANDS[0], playing = false, left = 0, nth = 0, step = 0, nextT = 0, pulse = 0;
  const hz = n => 440 * 2 ** ((n - 69) / 12), chance = n => { const x = Math.sin(n * 91.7 + night * 37.3 + nth * 11.9) * 43758.5453; return x - Math.floor(x); };
  // everything goes through here. close up you get all of it, down the street it's mostly bass coming through a wall
  function wire(A) {
    if (bus) return bus; const { ac, fx } = A, g = ac.createGain(), f = ac.createBiquadFilter(), p = ac.createStereoPanner(), dirt = ac.createWaveShaper(), cab = ac.createBiquadFilter(), amp = ac.createGain(), c = new Float32Array(257); for (let i = 0; i < 257; i++) c[i] = Math.tanh((i / 128 - 1) * 5);
    dirt.curve = c; cab.type = "lowpass"; cab.frequency.value = 2900; amp.gain.value = 0.2; dirt.connect(cab).connect(amp).connect(g); f.type = "lowpass"; g.gain.value = 0; g.connect(f).connect(p).connect(fx); return bus = { g, f, p, dirt };
  }
  function mix(A, on) { const b = wire(A), q = A.at(MID.x, MID.y, 30), t = A.now(), d = dist(car, MID); b.g.gain.setTargetAtTime(on ? q.v * 0.42 * clamp((190 - d) / 60, 0, 1) : 0, t, 0.12); b.f.frequency.setTargetAtTime(320 + 11000 / (1 + (d / 34) ** 2.2), t, 0.1); b.p.pan.setTargetAtTime(q.p * 0.8, t, 0.1); }
  // one sixteenth note of whatever the band's playing
  function note(A, s, t, q) {
    const { tone, burst } = A, { g, dirt } = bus, k = s % 16, bar = s >> 4, B = band, root = B.root + B.go[bar % 8], fill = bar % 8 === 7 && k > 11, slow = B.feel === "slow", swing = B.feel === "swing";
    const kick = v => { tone(g, t, 0.24, "sine", 150, 42, 0.95 * v); burst(g, t, 0.02, "highpass", 1800, 1800, 0.18 * v); }, snare = v => { burst(g, t, 0.17, "bandpass", 1900, 1100, 0.75 * v, 0.6); tone(g, t, 0.09, "triangle", 210, 140, 0.4 * v); }, hat = (v, d = 0.04) => burst(g, t, d, "highpass", 7600, 7600, 0.2 * v);
    if (slow ? k === 0 || k === 7 : B.feel === "fast" ? k === 0 || k === 6 || k === 10 : k % 8 === 0 || k === 7) kick(1); if (fill ? k % 2 === 0 || chance(k) < 0.4 : k === 4 || k === 12) snare(fill ? 0.7 : 1); if (swing ? k % 4 === 0 || k % 4 === 3 : k % 2 === 0) hat(k % 4 ? 0.5 : 0.9); if (k === 0 && bar % 4 === 0) burst(g, t, 0.9, "highpass", 4200, 5200, 0.3);
    if (swing ? k % 4 === 0 : k % 2 === 0) tone(g, t, q * (swing ? 3.2 : 1.8), "sawtooth", hz(root - (k === 14 ? 2 : 0)), hz(root), 0.24, 0.008);
    const hit = slow ? k === 0 || k === 10 : swing ? k === 2 || k === 6 || k === 10 || k === 14 : k % 2 === 0; if (hit) for (const n of [12, 19, 24]) tone(dirt, t, q * (slow ? (k ? 5 : 9) : swing ? 1.1 : k % 8 ? 1.3 : 2.2), "sawtooth", hz(root + n), hz(root + n), 0.2, 0.004);
    if (bar % 8 > 3 && k % 2 === 0 && chance(s % 32 + 50) < B.lead) { const sc = [0, 3, 5, 7, 10, 12, 15], n = root + 36 + sc[chance(s % 32) * 7 | 0]; tone(dirt, t, q * 2.6, "square", hz(n) * 0.97, hz(n), 0.13, 0.01); }
    if (bar % 8 < 4 && k % 4 === 0 && chance(s % 64 + 9) < 0.75) { const n = root + 24 + [0, 3, 5, 7][chance(s % 64) * 4 | 0]; tone(g, t, q * 3, "sawtooth", hz(n) * 0.94, hz(n), 0.07, 0.03); tone(g, t, q * 3, "triangle", hz(n), hz(n) * 0.99, 0.12, 0.03); }      // that's him singing
  }
  function stopTape() { if (!tape) return; tape.el.pause(); tape.el.removeAttribute("src"); try { tape.src.disconnect(); } catch (e) {} tape = null; }
  function song() {
    playing = true; nth++; step = 0; nextT = 0; left = 46; const A = SFX.kit, s = SONGS.length && SONGS[(nth - 1) % SONGS.length]; stopTape(); if (!s || !A) return;
    const el = new Audio(s.file), me = tape = { el, s, src: null }; me.src = A.ac.createMediaElementSource(el); me.src.connect(wire(A).g); left = 900; el.onended = () => { if (tape === me) left = 0; }; el.onerror = () => { if (tape === me) { stopTape(); left = 46; } }; el.play().catch(() => el.onerror && el.onerror());
  }
  const now = () => tape ? `${tape.s.by}, "${tape.s.name}"` : band.n;

  // ---------------------------------------------------------------- the signs. a small picture of their own, 512 by 256
  const CELL = { name: [0, 0, 512, 128], live: [0, 128, 256, 64], cover: [256, 128, 256, 64], hours: [0, 192, 256, 64], ears: [256, 192, 256, 64] };
  function panel(g) {
    const line = (t, x, y, f, max, col) => { const F = k => `800 ${k}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, x, y); }, card = (k, bg) => { const [x, y, w, h] = CELL[k]; g.fillStyle = bg; g.fillRect(x, y, w, h); }, BK = "#0e1216", AQ = "#5fe0ee", WT = "#f3f1e6";
    card("name", BK); g.lineCap = "round"; for (let a = 0; a < 3; a++) { g.strokeStyle = a ? AQ : WT; g.lineWidth = 6; g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, r = 7 + t * 47, w = a * TAU / 3 + t * 5.2; g.lineTo(66 + Math.cos(w) * r, 64 + Math.sin(w) * r); } g.stroke(); } line("THE TORNADO", 316, 72, 124, 366, WT);
    card("live", AQ); line("live music. mostly", 128, 162, 40, 240, BK); card("cover", "#b3261e"); line("everybody leaves dizzy", 384, 162, 40, 240, WT); card("hours", WT); line("doors at 8. band at some point", 128, 226, 40, 240, BK); card("ears", "#ffd23f"); line("earplugs $1. what? $1", 384, 226, 40, 240, BK);
  }
  const sheet = () => TEX.canvas(512, 256, g => { g.textAlign = "center"; g.textBaseline = "middle"; panel(g); });

  // ---------------------------------------------------------------- before the map gets indexed: the building, the lot, and a way in off 11th
  function build(map) {
    const R = (u0, u1, n0, n1) => [[u0, n0], [u1, n0], [u1, n1], [u0, n1]].flatMap(([u, n]) => { const p = at(u, n); return [p.x, p.y]; });
    map.buildings.push({ p: R(W, -W, -D, D), h: H, t: 1, lm: NAME }); map.areas.push({ k: "pad", own: 1, p: R(LOT[0], -W, LOT[2], LOT[3]) }, { k: "pad", own: 1, p: R(-W, W, D, LOT[3]) }, { k: "clear", own: 1, p: R(LOT[0] - 2, W + 3, -D - 3, LOT[3] + 2) });
    // roads only connect where they share a corner, so 11th gets one where the driveway meets it
    const o = at(WAY, 0); let hit = null; for (const r of map.roads) { if (r.c > 4) continue; for (let j = 0; j + 3 < r.p.length; j += 2) { const [ax, ay, bx, by] = r.p.slice(j, j + 4); if ((ay - o.y) * (by - o.y) >= 0) continue; const t = (o.y - ay) / (by - ay), x = ax + (bx - ax) * t; if (x < o.x && o.x - x < 60 && (!hit || x > hit.x)) hit = { r, j, x }; } }
    if (hit) { const x = Math.round(hit.x * 10) / 10, e = at(WAY, 13); hit.r.p.splice(hit.j + 2, 0, x, o.y); map.roads.push({ c: 7, w: 6, k: 14408406, x: "place", p: [x, o.y, e.x, e.y] }); }
  }
  const mine = c => c.i === Math.floor(C.x / 250) && c.j === Math.floor(C.y / 250), bare = s => { const n = C.x - s.x, u = C.y - s.y; return u > LOT[0] - 3 && u < W + 4 && n > -D - 4 && n < LOT[3] + 3; };
  let rig = [];      // the stage lights. they're the same kind of bulb as everybody's string lights, only these get told what to do
  function place(c) {
    for (const k of ["autoSpots", "lotSpots"]) if (c[k]) c[k] = c[k].filter(s => !bare(s)); if (!mine(c)) return;
    c.lotSpots = c.lotSpots || []; STALLS.forEach((n, i) => { if (i !== 3) c.lotSpots.push({ ...at(-38.6, n), a: 0 }); });
    const L = c.strings = c.strings || [], { u, n, w, d } = STAGE; rig = []; for (let i = 0; i < 8; i++) { const s = { ...at(u + (i % 4 - 1.5) * w / 3.6, n + (i < 4 ? d / 2 : -d / 2) * 0.94), z: 5.05, size: 0.17, c: [0, 0, 0], spill: i < 4 ? 8 : 5, i, k: i }; rig.push(s); L.push(s); }
    for (let i = 0; i < 22; i++) { const t = (i + 0.5) / 22, e = i % 2, q = at(-6 - t * 27, e ? 5.4 : -3.6); L.push({ ...q, z: 3.9 - Math.sin(t * 3 % 1 * Math.PI) * 0.4, size: 0.09, c: [1, 0.72, 0.34], spill: i % 6 === 2 ? 3 : 0, i }); }
    for (const [a, b, z, l, rgb] of [[0, D + 2, 3.2, 12, [0.5, 1.7, 2]], [-28, 9, 7, 17, [1.4, 1.15, 0.7]], [STAGE.u, STAGE.n + 2.2, 5, 9, [1.7, 1.35, 1.5]]]) c.lamps.push({ ...at(a, b), z, wall: l, lot: 1, rgb });
  }

  // ---------------------------------------------------------------- what it looks like
  const UP = [0, 1, 0], BK = [0.05, 0.055, 0.065], ST = [0.55, 0.57, 0.6], WD = [0.42, 0.29, 0.18], WT = [0.92, 0.92, 0.88], AQ = [0.12, 0.62, 0.72];
  const kitOf = (bucket, box) => { const kit = bucket("kit"), { P, blob, limb } = CROWBAR.shaper(kit, at, U_, N), B = (u, n, h, w, t, d, col, a = 0) => { const q = at(u, n); box(q.x, h, q.y, w, t, d, ALONG + a, "kit", col); };
    // a sign that faces the street, or the other way with side -1. turn 1 has it facing up the street and -1 down it
    const sign = (k, u, n, h0, w, side = 1, turn = 0) => { const [x, y, cw, ch] = CELL[k], e = 0.8, u0 = (x + e) / 512, u1 = (x + cw - e) / 512, v0 = 1 - (y + ch - e) / 256, v1 = 1 - (y + e) / 256, h = w * ch / cw, V = (i, z, a, b) => { const q = turn ? at(u, n + i * turn * w / 2) : at(u - i * side * w / 2, n); return [q.x, z, q.y, a, b]; }; bucket("tornado").quad(V(-1, h0, u0, v0), V(1, h0, u1, v0), V(1, h0 + h, u1, v1), V(-1, h0 + h, u0, v1), turn ? [U_[0] * turn, 0, U_[1] * turn] : [N[0] * side, 0, N[1] * side], [1.02, 1.02, 1.02]); }; return { kit, P, blob, limb, B, sign }; };
  // the building. long, narrow, end to the street, white roof, a little box of a front door. the big spiral on the roof's ours
  function shapes({ walls, deck, bump, backs, bucket, box, CELL: K, kit: decal }) {
    return { [NAME](b, S) {
      const { kit, P, limb, B, sign } = kitOf(bucket, box), wall = [0.2, 0.23, 0.27], F = S.Es.find(e => e.nx * N[0] + e.ny * N[1] > 0.9); b.ownSign = 1; b.signY = H; S.wall = "siding"; S.wc = wall; S.pm = "kit"; walls(b.p, 0, H, "siding", wall, 3.2, 3, false); deck(b, b.p, H, 0.3, "kit", [0.88, 0.88, 0.85], BK, S.R, { units: 0 }); for (const E of S.Es) if (E !== F) backs(b, S, E, 3, { pier: BK });
      B(0, 0, H + 0.02, W * 2 - 0.6, 0.03, D * 2 - 0.6, [0.86, 0.86, 0.83]); for (let i = -9; i <= 9; i++) if (Math.abs(i * 1.55 + 1) > 4.9) B(0, i * 1.55, H + 0.05, W * 2 - 0.7, 0.05, 0.07, [0.7, 0.71, 0.7]);
      // the front door, in its own little box, and the name over it
      B(0, D + 1.3, 0, 4.4, 3.1, 2.6, BK); B(0, D + 1.3, 3.1, 4.8, 0.14, 3, AQ); B(0, D + 2.62, 0.06, 1.9, 2.35, 0.06, [0.3, 0.05, 0.05]); B(0, D + 2.66, 0.06, 0.05, 2.35, 0.05, BK); for (const e of [-0.14, 0.14]) B(e, D + 2.7, 0.95, 0.04, 0.42, 0.05, ST); B(0, D + 3.3, 0.06, 2.2, 0.03, 1.1, [0.1, 0.09, 0.08]);
      sign("name", 0, D + 0.12, 3.35, 7.2); B(0, D + 0.05, 3.27, 7.4, 1.96, 0.1, BK); sign("ears", -3.75, D + 0.06, 1.5, 2.4); sign("hours", 3.75, D + 0.06, 1.5, 2.4);
      // up top: a big round board, for whoever's looking down. the spiral on it is `swirl`, because that part turns
      const y = H + 0.34, R = 4.5, k = 40, p = (i, h) => P(Math.cos(i / k * TAU) * R, h, 1 + Math.sin(i / k * TAU) * R), q = (i, h) => [Math.cos(i / k * TAU) * R, h, 1 + Math.sin(i / k * TAU) * R];
      for (let i = 0; i < k; i++) { kit.quad(P(0, y + 0.08, 1), p(i + 1, y + 0.08), p(i, y + 0.08), P(0, y + 0.08, 1), UP, [0.03, 0.05, 0.075]); limb(q(i, y + 0.2), q(i + 1, y + 0.2), 0.17, 0.17, ST, 6); }
    } };
  }
  // every time the block gets built: the stage and what's on it, the sign by the road, and some junk
  function raise(c, { loose, box, bucket, solid }) {
    if (!mine(c)) return; const { kit, P, blob, limb, B, sign } = kitOf(bucket, box), { u, n, w, d, h } = STAGE;
    B(u, n, 0, w, h - 0.06, d, BK); for (let i = 0; i < 12; i++) B(u, n - d / 2 + (i + 0.5) * d / 12, h - 0.06, w, 0.06, d / 12 - 0.03, i % 2 ? WD : WD.map(v => v * 0.86)); sign("cover", u - 2.4, n + d / 2 + 0.02, 0.18, 2.6); sign("live", u + 2.4, n + d / 2 + 0.02, 0.18, 2.6); solid(MID.x, MID.y, w / 2, d / 2, ALONG, 0, h);
    B(u - w / 2 - 0.6, n - 1, 0, 1.1, 0.34, 1, BK); B(u - w / 2 - 0.35, n - 1, 0, 0.6, 0.68, 1, BK);
    // four posts, a truss around the top, a sheet across the back. no roof on it, so you can see them from straight above
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const X_ = u + a * w / 2, N_ = n + b * d / 2; for (const [i, j] of [[-0.12, -0.12], [0.12, 0.12]]) limb([X_ + i, 0, N_ + j], [X_ + i, 5.3, N_ + j], 0.035, 0.035, ST, 5); for (let k = 0; k < 7; k++) limb([X_ - 0.12, k * 0.74, N_ - 0.12], [X_ + 0.12, k * 0.74 + 0.6, N_ + 0.12], 0.02, 0.02, ST, 4); }
    for (const z of [5.05, 5.32]) { for (const b of [-1, 1]) limb([u - w / 2, z, n + b * d / 2], [u + w / 2, z, n + b * d / 2], 0.04, 0.04, ST, 5); for (const a of [-1, 1]) limb([u + a * w / 2, z, n - d / 2], [u + a * w / 2, z, n + d / 2], 0.04, 0.04, ST, 5); }
    B(u, n - d / 2 + 0.02, h, w - 0.5, 3.9, 0.05, BK); sign("name", u, n - d / 2 + 0.07, h + 1.95, 7.4);
    // two stacks of speakers, amps, the drums, and the singer's mic
    for (const e of [-1, 1]) { const q = at(u + e * (w / 2 + 0.95), n + d / 2 - 0.7); loose("speakers", q.x, q.y, ALONG, 0.65, 0.5, 3.2, () => { for (const [z, t] of [[0, 1.25], [1.27, 1], [2.29, 0.85]]) { const a = u + e * (w / 2 + 0.95); B(a, n + d / 2 - 0.7, z, 1.25, t, 0.95, BK); for (const o of z ? [-0.3, 0.3] : [0]) { const r = z ? 0.24 : 0.46; limb([a + o, z + t / 2, n + d / 2 - 0.23], [a + o, z + t / 2, n + d / 2 - 0.2], r, r * 0.92, [0.16, 0.16, 0.17], 14); } } }, { keep: 0.6, hard: 4, col: BK }); }
    for (const [a, t] of [[-3.5, 1.5], [3.5, 1.5], [2.35, 0.8]]) { B(u + a, n - d / 2 + 0.75, h, 1, t, 0.5, [0.09, 0.09, 0.1]); B(u + a, n - d / 2 + 1.01, h + 0.08, 0.88, t - 0.32, 0.03, [0.2, 0.19, 0.17]); B(u + a, n - d / 2 + 1.01, h + t - 0.18, 0.88, 0.1, 0.03, [0.7, 0.55, 0.25]); }
    const dr = (a, z, b, r, t, col) => { limb([u + a, h + z, n + b], [u + a, h + z + t, n + b], r, r, col, 14); limb([u + a, h + z + t, n + b], [u + a, h + z + t + 0.015, n + b], r, 0.01, WT, 14); }, cym = (a, z, b, r) => { limb([u + a, h, n + b], [u + a, h + z, n + b], 0.014, 0.014, ST, 4); limb([u + a, h + z, n + b], [u + a, h + z + 0.04, n + b], r, 0.03, [0.85, 0.62, 0.2], 14); }, k0 = -0.95;
    limb([u, h + 0.32, n + k0 + 0.1], [u, h + 0.32, n + k0 + 0.62], 0.31, 0.31, AQ, 18); limb([u, h + 0.32, n + k0 + 0.62], [u, h + 0.32, n + k0 + 0.64], 0.31, 0.01, WT, 18); dr(-0.2, 0.68, k0 + 0.28, 0.15, 0.2, AQ); dr(0.2, 0.68, k0 + 0.28, 0.17, 0.22, AQ); dr(0.62, 0.36, k0 - 0.2, 0.23, 0.34, AQ); dr(-0.46, 0.6, k0 - 0.18, 0.18, 0.14, ST); cym(-0.8, 0.95, k0 + 0.05, 0.2); cym(-0.55, 1.22, k0 + 0.5, 0.26); cym(0.66, 1.28, k0 + 0.45, 0.29); limb([u, h, n + k0 - 0.75], [u, h + 0.5, n + k0 - 0.75], 0.05, 0.17, BK, 10);
    limb([u, h, n + 2.35], [u, h + 0.03, n + 2.35], 0.16, 0.16, BK, 12); limb([u, h, n + 2.35], [u, h + 1.6, n + 2.35], 0.013, 0.013, ST, 5); limb([u, h + 1.6, n + 2.35], [u, h + 1.68, n + 2.22], 0.02, 0.035, BK, 7); for (const a of [-1.4, 1.5]) { B(u + a, n + d / 2 - 0.5, h, 0.7, 0.26, 0.45, BK); }
    // by the road: the name on a pole. what's spinning on top is `cone`
    { const q = at(POLE.u, POLE.n), a = POLE.u, b = POLE.n; loose("bigsign", q.x, q.y, ALONG, 0.5, 0.5, POLE.z, () => { limb([a, 0, b], [a, POLE.z, b], 0.24, 0.2, ST, 12); limb([a, 0, b], [a, 0.5, b], 0.55, 0.5, [0.6, 0.59, 0.56], 12); limb([a, POLE.z - 0.12, b], [a, POLE.z, b], 0.5, 0.5, BK, 14);
      B(a, b, 4.62, 0.7, 1.75, 6.5, BK); for (const e of [-1, 1]) { sign("name", a + e * 0.37, b, 4.7, 6.3, 1, e); sign("live", a + e * 0.27, b, 3.62, 3.7, 1, e); } B(a, b, 3.57, 0.5, 1.02, 3.8, BK); }, { keep: 0.55, hard: 6, col: ST }); }
    // parking blocks and lines, two tables, and a trash can that's never been emptied
    for (const s of STALLS) { const q = at(-41, s); loose("wheelstop", q.x, q.y, ALONG + Math.PI / 2, 0.85, 0.09, 0.14, () => B(-41, s, 0.05, 0.18, 0.13, 1.7, [0.7, 0.69, 0.65]), { keep: 0.98, hard: 0.6 }); for (const e of [-1.5, 1.5]) kit.quad(P(-40.6, 0.075, s + e - 0.05), P(-40.6, 0.075, s + e + 0.05), P(-35.9, 0.075, s + e + 0.05), P(-35.9, 0.075, s + e - 0.05), UP, [0.84, 0.82, 0.76]); }
    for (const [a, b] of [[-8.2, 7.2], [-8.4, 10.6]]) { const q = at(a, b); loose("spool", q.x, q.y, 0, 0.6, 0.6, 0.85, () => { limb([a, 0, b], [a, 0.08, b], 0.55, 0.55, WD, 16); limb([a, 0.08, b], [a, 0.76, b], 0.24, 0.24, WD.map(v => v * 0.8), 12); limb([a, 0.76, b], [a, 0.84, b], 0.62, 0.62, WD, 18); limb([a, 0.84, b], [a, 0.845, b], 0.62, 0.01, WD.map(v => v * 1.15), 18); for (const [i, j] of [[0.2, 0.1], [-0.25, 0.2], [0, -0.3]]) limb([a + i, 0.84, b + j], [a + i, 1.04, b + j], 0.035, 0.03, [0.35, 0.18, 0.05], 7); }, { keep: 0.85, hard: 1, col: WD }); }
    { const q = at(-3.4, D + 1); loose("bin", q.x, q.y, ALONG, 0.3, 0.3, 1, () => { limb([-3.4, 0, D + 1], [-3.4, 0.9, D + 1], 0.28, 0.32, [0.25, 0.27, 0.28], 12); blob(-3.4, 0.95, D + 1, 0.3, 0.16, 0.3, BK, 10, 6); }, { keep: 0.85, hard: 0.8, col: ST }); }
  }

  // ---------------------------------------------------------------- the ones that move: the spiral on the roof, the one on the sign, and the guitars
  let swirl = null, cone = null, axe = null, stix = null, post = null, fell = null;
  function make() {
    const G = () => { const V = [], M = [], K = [], put = (g, col) => { g = g.index ? g.toNonIndexed() : g; V.push(...g.attributes.position.array); M.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) K.push(...col); g.dispose(); }; return { V, M, K, put, geo() { const g = new THREE.BufferGeometry(); for (const [k, a] of [["position", V], ["normal", M], ["color", K]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g; } }; }, mat = r => patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r, side: THREE.DoubleSide }), { fade: 1 });
    { const g = G(), arms = 6, n = 22; for (let a = 0; a < arms; a++) { const p = (i, e) => { const t = i / n, r = 0.25 + t * 4, w = a / arms * TAU + 1.9 * Math.log(r + 0.5) + e * 0.26; return [Math.cos(w) * r, 0.03 + t * 0.12, Math.sin(w) * r]; }, col = a % 2 ? [0.5, 0.86, 0.92] : [0.92, 0.92, 0.88]; for (let i = 0; i < n; i++) for (const q of [[p(i, -1), p(i + 1, 1), p(i + 1, -1)], [p(i, -1), p(i, 1), p(i + 1, 1)]]) for (const v of q) { g.V.push(...v); g.M.push(0, 1, 0); g.K.push(...col); } } swirl = R3.inst(g.geo(), mat(0.25), 1, [], false); }
    // rings that get wider going up and don't quite line up, so it wobbles when it turns
    { const g = G(), rows = 14, seg = 18, p = (i, j) => { const t = i / rows, r = 0.16 + 2 * t ** 1.5, w = j / seg * TAU, o = 0.34 * Math.sin(t * 5); return [o + Math.cos(w) * r, t * 4.3 + 0.14 * t * Math.cos(w), 0.2 * Math.sin(t * 7) + Math.sin(w) * r]; }; for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = p(i, j), b = p(i, j + 1), c = p(i + 1, j + 1), d = p(i + 1, j), w = (j + 0.5) / seg * TAU, col = (j + i * 1.5) % 6 < 3 ? [0.5, 0.86, 0.92] : [0.92, 0.92, 0.88]; for (const v of [a, d, c, a, c, b]) { g.V.push(...v); g.M.push(Math.cos(w) * 0.92, -0.38, Math.sin(w) * 0.92); g.K.push(...col); } if (i === rows - 1) for (const v of [d, [p(rows, 0)[0] - 2.1, 3.7, 0], c]) { g.V.push(...v); g.M.push(0, 1, 0); g.K.push(...(j % 6 < 3 ? [0.07, 0.4, 0.52] : [0.5, 0.86, 0.92])); } } cone = R3.inst(g.geo(), mat(0.4), 1, []); }
    // built the way it hangs on you. x is your right, y is up from your feet, -z is out in front
    { const g = G(), put = (q, col) => g.put(q.rotateZ(-0.27).translate(0.1, 0.98, -0.25), col); for (const [x, r] of [[0.1, 0.19], [-0.12, 0.15]]) put(new THREE.CylinderGeometry(r, r, 0.055, 16).rotateX(Math.PI / 2).translate(x, 0, 0), [0.62, 0.05, 0.04]); put(new THREE.BoxGeometry(0.72, 0.05, 0.03).translate(-0.56, 0, -0.03), [0.32, 0.18, 0.09]); put(new THREE.BoxGeometry(0.17, 0.09, 0.03).translate(-0.98, 0.01, -0.02), [0.05, 0.05, 0.05]); put(new THREE.BoxGeometry(0.2, 0.12, 0.02).translate(0, 0, -0.035), [0.05, 0.05, 0.05]); axe = R3.inst(g.geo(), mat(0.35), 3, []); }
    { const g = G(); g.put(new THREE.CylinderGeometry(0.007, 0.011, 0.4, 6).rotateX(-Math.PI / 2).translate(0, 0, -0.12), [0.62, 0.42, 0.2]); stix = R3.inst(g.geo(), mat(0.6), 2, []); }
  }

  // ---------------------------------------------------------------- the band and whoever showed up
  const PLAY = [{ who: "tank", u: 0, n: 1.85, part: "sing" }, { who: "tee", u: -2.6, n: 1.1, part: "axe" }, { who: "long", u: 2.6, n: 1, part: "axe" }, { who: "gym", u: 0, n: -1.62, part: "drums" }], FANS = ["jeans", "dress", "tee", "polo", "tank", "skirt", "shorts", "stripes", "dad", "long", "suit", "gym"];
  let crew = [], fans = [], shut = 0, t = 0, talk = 0, wasX = null, wasY = 0, hushed = false, horn = 0, fresh = true;
  let S = null; const late = () => (env.hour >= OPEN || env.hour < CLOSE) && (env.rain || 0) < 0.7, quiet = () => DEMO.on || STRESS.on || S.state !== "play", all = () => [...crew, ...fans], drop = p => { p.gig = null; p.bend = null; p.party = p.pose = 0; }, take = p => { const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); };
  const arms = (p, a, setQ, aim, K) => strum(p, a, K, playing, band.bpm);
  // how anybody in a band stands: part is axe, drums or sing. the one on crockpot street uses this too
  function strum(p, a, K, on, bpm) {
    const T = U.uT.value, k = on && !p.down ? 1 : 0, b = Math.sin(T * Math.PI * bpm / 60), g = p.gig; let w = null; if (!g || p.down) return;
    if (g.part === "axe") w = { q: 14, drop: 0.06 + 0.04 * k * Math.abs(b), lean: 0.1 + 0.1 * k * b, wide: 0.5, stag: 0.2, look: 0.15 * k * b, L: { p: [0.5 + 0.08 * Math.sin(T * 1.7 + g.u), 1.07 + 0.022 * Math.sin(T * 1.7 + g.u), 0.2], n: [0, -0.1, 1], f: [-0.2, 1, 0.1], q: 30, curl: 1.5 }, R: { p: [-0.12, 1.0 + 0.09 * k * b, 0.33], n: [0.1, 0, -1], f: [0.9, -0.3, 0.1], q: 40, curl: 0.8 } };
    else if (g.part === "drums") { const h = e => ({ p: [e * 0.24 + (e > 0 ? 0.1 : 0), 0.98 + 0.13 * k * Math.sin(T * Math.PI * bpm / 30 + e), 0.42], n: [0, -1, 0.1], f: [-e * 0.2, -0.1, 1], q: 45, curl: 1.7 }); w = { q: 14, drop: 0.3, lean: 0.14 + 0.05 * k * b, wide: 0.6, look: 0.1 * b * k, L: h(1), R: h(-1) }; g.hit = [h(1).p, h(-1).p]; }
    else { const up = k && Math.sin(T * 0.7) > 0.55; w = { q: 10, drop: 0.05, lean: 0.12 + 0.08 * k * b, wide: 0.42, stag: 0.22, turn: 0.15 * Math.sin(T * 0.9), L: { p: [0.06, 1.42, 0.36], n: [-1, 0, 0], f: [-0.3, 0.6, 0.7], q: 20, curl: 1.4 }, R: up ? { p: [-0.3, 1.95 + 0.06 * b, 0.15], n: [0, 0, 1], f: [0, 1, 0.1], q: 16 } : { p: [-0.34, 1.0, 0.24], n: [0.6, 0, 0.5], f: [0, -0.2, 1], q: 12, curl: 0.5 } }; }
    BALLIN.pose(p, a, K, w);
  }
  // a stick in each hand, wherever the hands are
  function sticks(m, crew) {
    let n = 0; for (const p of crew) if (p.gig.hit && !p.down) p.gig.hit.forEach((h, i) => { const s = FOLK.hips(p) / 0.983, c = Math.cos(p.a), d = Math.sin(p.a), x = h[0], z = h[2] + 0.07; R3.place(m, n++, p.x + (d * z - c * x) * s, p.y - (c * z + d * x) * s, p.z + (h[1] - 0.03) * s, p.a + (i ? 0.3 : -0.3), 0.12 + (0.98 - h[1]) * 1.5, 0, 1); }); m.count = n; R3.done(m);
  }
  function gather() {
    clear(); if (fresh) { fresh = false; night++; band = BANDS[night % BANDS.length]; nth = 0; } left = 1.5; for (const g of PLAY) { const p = makePerson(0, 0, { who: g.who, hp: 40, tall: 1, wide: 1, a: OUT }); p.gig = g; p.bend = arms; Object.assign(p, at(STAGE.u + g.u, STAGE.n + g.n), { z: STAGE.h }); people.push(p); crew.push(p); }
    const off = Math.floor(Math.random() * FANS.length); for (let i = 0; i < 15; i++) { const row = i / 5 | 0, q = at(STAGE.u + (i % 5 - 2) * 1.75 + (row % 2 ? 0.8 : 0) + rand(-0.25, 0.25), STAGE.n + STAGE.d / 2 + 1.5 + row * 1.5 + rand(-0.2, 0.2)), p = makePerson(q.x, q.y, { who: FANS[(off + i) % FANS.length], hp: 40, a: OUT + Math.PI }); p.gig = { home: [q.x, q.y], fun: rand(0, 3) }; people.push(p); fans.push(p); }
  }
  function clear() { for (const p of all()) { take(p); drop(p); } crew = []; fans = []; playing = false; stopTape(); }
  // everybody runs, the band too. they leave the drums
  function scatter(why) {
    if (!crew.length) return; const l = all(); crew = []; fans = []; shut = 75; playing = false; stopTape(); for (const p of l) { drop(p); if (p.down) continue; p.z = 0; NPC.joinWalk(p); if (!p.walk) { take(p); continue; } const a = Math.atan2(p.y - MID.y, p.x - MID.x) + rand(-0.4, 0.4); Object.assign(p, { flee: rand(4, 8), fx: Math.cos(a), fy: Math.sin(a) }); if (Math.random() < 0.3) SFX.scream(p); }
    SFX.clank(MID.x, MID.y); if (why && dist(MID, car) < 80) HUD.toast(why, 3.2);
  }
  function scare(x, y, rad) { if (crew.length && Math.hypot(MID.x - x, MID.y - y) < rad + 7) scatter("the band stopped. first time all night anybody clapped."); }
  function crowd(dt) {
    for (const p of crew) { if (p.down) return scatter("you hit the band. show's off."); Object.assign(p, at(STAGE.u + p.gig.u, STAGE.n + p.gig.n), { z: STAGE.h, a: OUT, vx: 0, vy: 0, amp: 0 }); }
    for (const p of fans) {
      if (p.down) return scatter("show's over."); const g = p.gig, me = car === player ? player : null; let [x, y] = g.home; if (me) { const dx = x - me.x, dy = y - me.y, d = Math.hypot(dx, dy) || 1; if (d < 1.1) { x = me.x + dx / d * 1.1; y = me.y + dy / d * 1.1; } }      // they'll let you through
      const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d > 0.08) { const v = Math.min(1.6 * dt, d); p.x += dx / d * v; p.y += dy / d * v; } p.vx = p.vy = p.amp = 0; p.a += angDiff(Math.atan2(MID.x - p.x, p.y - MID.y), p.a) * Math.min(1, dt * 5);
      if ((g.fun -= dt) < 0) { g.fun = rand(2, 6); g.how = Math.random(); } p.party = playing && g.how < 0.7 ? 1 : 0; p.pose = playing && g.how > 0.82 ? 2 : 0;
    }
  }

  // ---------------------------------------------------------------- what it does for you
  const HI = ["you're dizzy and you can't hear anything. your horn sounds amazing.", "the sound guy wired something into your horn. he didn't say what.", "your ears are ringing. so's your horn."];
  function go(p, clock) {
    if (S.dead || S.busted || S.enter || MISSIONS.cur || p.used > clock || Math.hypot(car.vx, car.vy) > 2.5) return ""; if (CREW.no()) return "the guy at the door says come back when you're 21."; if (!crew.length) return shut > 0 ? "everybody ran off. give 'em a minute." : (env.rain || 0) >= 0.7 ? "rained out. it's a lot of extension cords." : "nobody's here till 8. that's when they start setting up.";
    if (S.loud > LOUD - 40) return ""; const cost = SAVE.crime ? 10 : 0; if (cost > SAVE.cash) return "it's $10 to get in. you don't have $10. you can hear it fine from here."; p.used = clock + 6; if (cost) GAME.pay(-cost); S.loud = LOUD; SFX.pickup(); SFX.cheer(MID.x, MID.y, 0.9); HUD.toast(`${pick(HI)} ${touch.on ? "lean on it" : pad.on ? "try it" : "h"} and people move.`, 4.5); return "";
  }
  // whatever's in front of you goes to the side. it shoves, it doesn't hurt anybody
  function honk() {
    if (!(S.loud > 0) || car === player || horn > 0 || quiet()) return; horn = 1.1; const fx = Math.sin(car.a), fy = -Math.cos(car.a), A = SFX.kit; shake = Math.max(shake, 4); if (A) A.play(car.x, car.y, 30, (o, q) => { if ([0.42, 0.53, 0.63].map(f => A.hit(o, q, "horn", 0.9, f, 0.9)).includes(false)) for (const f of [58, 87, 116, 174]) A.tone(o, q, 0.75, "sawtooth", f, f * 0.96, 0.22, 0.01); A.tone(o, q, 1.3, "sine", 78, 31, 1.3, 0.02); A.tone(o, q, 0.9, "triangle", 156, 62, 0.35, 0.02); });
    for (let i = 0; i < 16; i++) { const a = car.a + (i / 15 - 0.5) * 1.5, s = Math.sin(a), c = -Math.cos(a); R3.puff({ x: car.x + s * 3, y: car.y + c * 3, z: (car.z || 0) + 0.8, vx: car.vx + s * 24, vy: car.vy + c * 24, vz: 0.4, life: 0.5, size: 0.5, grow: 3.4, r: 0.75, g: 0.92, b: 1, a: 0.26 }); }
    for (const v of cars) { if (v === car || v.dead || v.away || v.rail) continue; const dx = v.x - car.x, dy = v.y - car.y, d = Math.hypot(dx, dy) || 1, f = (dx * fx + dy * fy) / d; if (d > 27 || f < 0.55 || Math.abs((v.z || 0) - (car.z || 0)) > 2.5) continue; const side = -dx * fy + dy * fx >= 0 ? 1 : -1, k = (1 - d / 34) * 21 / Math.max(1, v.spec.mass || 1); v.vx += (fx * 0.55 - fy * side * 0.95) * k; v.vy += (fy * 0.55 + fx * side * 0.95) * k; v.av += side * 0.6; v.knock = 0.9; }
    for (const p of people) { if (p.down || !p.walk || p.hidden) continue; const dx = p.x - car.x, dy = p.y - car.y, d = Math.hypot(dx, dy) || 1; if (d < 24 && (dx * fx + dy * fy) / d > 0.4) { p.flee = 2.5; p.fx = dx / d; p.fy = dy / d; } }
  }

  hooks.ready.push(() => { S = GAME.S; GAME.places.push({ kind: "show", n: NAME, x: SPOT.x, y: SPOT.y, z: 0, r: 6, go }); });
  hooks.step.push(dt => {
    if (!S) return; horn -= dt; if (!late()) fresh = true; if (S.dead || S.busted) S.loud = 0; if (S.loud > 0 && (S.loud -= dt) <= 0) HUD.toast("you can hear again. your horn's just a horn.", 3);
    if (quiet()) { if (crew.length) clear(); return; } const d = dist(MID, car), jump = wasX === null || Math.hypot(car.x - wasX, car.y - wasY) > 60; wasX = car.x; wasY = car.y; if (shut > 0) shut -= dt;
    if (crew.length ? d > 235 || !late() && d > 90 : false) clear(); else if (!crew.length && d < 215 && shut <= 0 && late() && (jump || d > 60 || NPC.hiddenSpot(MID.x, MID.y, 5))) gather();
    if (!crew.length) return;
    crowd(dt); if (!crew.length) return; if ((left -= dt) < 0) { if (playing) { playing = false; stopTape(); left = 7; SFX.cheer(MID.x, MID.y, 1); if (d < 45 && !S.stars && !MISSIONS.cur) HUD.toast(`"${SAYS[nth % SAYS.length]}"`, 3.4); } else { song(); if (d < 60 && !S.stars && !MISSIONS.cur && (nth === 1 || tape)) HUD.toast(`tonight at ${NAME}: ${now()}`, 3.6); } }
    const sp = Math.hypot(car.vx, car.vy); if (car !== player && sp > 5) { const m = at(STAGE.u, STAGE.n + 5.5), k = clamp(((m.x - car.x) * car.vx + (m.y - car.y) * car.vy) / sp / sp, 0, 0.9); if (Math.hypot(car.x + car.vx * k - m.x, car.y + car.vy * k - m.y) < 6) return scatter("you drove into the show. the drummer saw it coming, he was looking for a way out."); }
  });
  // sound and lights
  hooks.frame.push(dt => {
    if (!S) return; const T = U.uT.value, A = SFX.kit, d = dist(MID, car), near = Math.hypot(R3.camera.position.x - C.x, R3.camera.position.z - C.y) < 420, live = crew.length && playing && !quiet();
    if (A && (live || bus)) mix(A, live); if (tape && A && S.state === "play") { if (tape.el.paused && !tape.el.ended && tape.el.readyState > 2) tape.el.play().catch(() => {}); }
    if (A && live && !tape) { const q = 60 / band.bpm / 4, n = A.now(); if (nextT < n - 0.3) nextT = n + 0.05; while (nextT < n + 0.18) { if (d < 190) note(A, step, nextT + (band.feel === "swing" && step % 2 ? q * 0.25 : 0), q); step++; nextT += q; } }
    // their speakers are louder than your radio
    const hush = !!(live && d < 48 && car !== player); if (A && hush !== hushed) { hushed = hush; if (hush) SFX.radio(-1); else if (car !== player && !car.spec.bike && SFX.station < SFX.names.length) SFX.radio(SFX.station); }
    if (rig.length && near) { const beat = T * band.bpm / 60, hot = Math.exp(-(beat % 1) * 3), k = Math.floor(beat), COL = [[1, 0.12, 0.5], [0.1, 0.75, 1], [1, 0.55, 0.08], [0.55, 0.2, 1]]; for (const s of rig) { const c = COL[(s.k + (k >> 2)) % 4], v = live ? (s.k + k) % 2 ? 0.5 + hot * 1.7 : 0.55 : late() && crew.length ? 0.45 : 0.05; for (let i = 0; i < 3; i++) s.c[i] = c[i] * v; } }
    const off = m => { if (m && m.n) { m.count = 0; R3.done(m); } }; if (!near) { off(swirl); off(cone); off(axe); off(stix); post = null; return; } if (!swirl) make();
    { const q = at(0, 1); swirl.count = 1; R3.place(swirl, 0, q.x, q.y, H + 0.45, T * -0.9, 0, 0, 1); R3.done(swirl); }
    // knock the sign down and the top comes off and keeps going, like tops do
    { const q = at(POLE.u, POLE.n); let up = null; for (const c of WORLD.near(q.x, q.y, 2)) for (const o of c.things || []) if (o.k === "bigsign" && Math.hypot(o.x0 - q.x, o.y0 - q.y) < 0.2) up = o; const ok = up && !up.hit && !up.gone;
      if (post && !ok && up) { const w = Math.hypot(car.vx, car.vy) || 1; fell = { ...q, z: POLE.z, vx: car.vx / w * 7, vy: car.vy / w * 7, vz: 3, t: 9, a: T * -2.2 }; } if (ok) fell = null; post = ok; let n = 0;
      if (ok) R3.place(cone, n++, q.x, q.y, POLE.z, T * -2.2, 0, 0, 1);
      else if (fell && (fell.t -= dt) > 0) { const f = fell, k = Math.min(1, f.t / 5); f.vz -= 14 * dt; f.z += f.vz * dt; if (f.z < 0.05) { f.z = 0.05; f.vz = Math.abs(f.vz) > 2 ? -f.vz * 0.35 : 0; } f.x += (f.vx * k + Math.cos(f.t * 2.4) * 3 * k) * dt; f.y += (f.vy * k + Math.sin(f.t * 2.4) * 3 * k) * dt; f.a -= dt * 9 * k; R3.place(cone, n++, f.x, f.y, f.z, f.a, 0, (1 - k) * 0.12 * Math.sin(f.t * 9), Math.min(1, f.t)); }
      cone.count = n; R3.done(cone); }
    let n = 0; for (const p of crew) if (p.gig.part === "axe" && !p.down) R3.place(axe, n++, p.x, p.y, p.z, p.a, 0, 0, FOLK.hips(p) * 1.058); axe.count = n; R3.done(axe); sticks(stix, crew);
  });
  // paused, or you left the tab: a real song would keep right on going
  setInterval(() => { if (tape && !tape.el.paused && (!SFX.kit || document.hidden || S.state !== "play")) tape.el.pause(); }, 300);
  return { NAME, C, MID, SPOT, STAGE, SONGS, BANDS, build, place, raise, shapes, sheet, scare, scatter, honk, strum, sticks, get axe() { if (!axe) make(); return axe; }, get stix() { if (!axe) make(); return stix; }, bare, at, OUT, get crew() { return crew; }, get fans() { return fans; }, get playing() { return playing; }, get tape() { return tape; }, get now() { return now(); }, end() { left = 0; } };
})();
