// the boomont crowbar club. a picket line across from the courthouse, going around a gold statue the refinery put up of its own boss.
// they're out there from 7 to 8:30 every day with missions on or off. honk and they love you. the mission "leverage" is in missions.js and uses pull(), toss() and the rest of what's at the bottom.
// the club, the statue and everything on the signs are made up. they're the good guys, so the jokes are on the refinery, the county and the roads, never on them.
"use strict";
const CROWBAR = (() => {
  const NAME = "boomont crowbar club", C = { x: 715, y: 753 }, U_ = [0.672, 0.7405], N = [0.7405, -0.672], RING = 6.3, HEADS = 12, OPEN = 7, CLOSE = 20.5;      // the middle of the statue, along the street, toward the street, and how big a circle they walk
  const at = (u, n) => ({ x: C.x + U_[0] * u + N[0] * n, y: C.y + U_[1] * u + N[1] * n }), OUT = Math.atan2(N[0], -N[1]), ALONG = Math.atan2(U_[1], U_[0]), TENT = [-11, 1.5], HOST = at(-10.2, 3.9), DECK = 2.9, LADDER = at(1.9, -2), PERCH = at(0, -1.75), HOLE = { x: 229, y: 101 };
  const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), GOLD = [1, 0.62, 0.12], RED = [0.72, 0.05, 0.03], UV = [0.125, 0.875];

  // ---------------------------------------------------------------- everything with words on it. one 512 by 256 picture in the big picture of tall signs (world.js), so it costs no picture memory
  const SIGNS = [["fix the", "potholes"], ["no kings.", "not even gas kings"], ["my axle", "had a family"], ["pay your", "taxes, effoff"], ["we've got", "leverage"], ["honk if your", "car's broke"], ["this sign was", "a pizza box"], ["i took off", "work for this"]];
  const CARD = [["#fffdf2", "#16181a"], ["#ffd23f", "#16181a"], ["#fffdf2", "#b3261e"], ["#b3261e", "#ffffff"], ["#16181a", "#ffd23f"], ["#bfe6f2", "#16181a"], ["#c79a63", "#2a1a0c"], ["#fffdf2", "#1c4a8c"]];
  const CELL = { banner: [0, 0, 352, 64], plaque: [352, 0, 160, 54], blank: [356, 57, 150, 5] }; SIGNS.forEach((s, i) => { CELL[i] = [i % 4 * 128, 64 + (i >> 2) * 96, 128, 96]; }); let home = null;
  function panel(g) {
    const line = (t, x, y, f, max, col) => { const F = k => `800 ${k}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, x, y); };
    g.fillStyle = "#b3261e"; g.fillRect(0, 0, 352, 64); line("BOOMONT CROWBAR CLUB", 176, 26, 44, 336, "#ffffff"); line("we've got leverage", 176, 52, 22, 336, "#ffd23f");
    g.fillStyle = "#f4f1e6"; g.fillRect(352, 0, 160, 64); g.fillStyle = "#3a2a10"; g.fillRect(352, 0, 160, 54); line("KING OF BOOMONT", 432, 17, 26, 150, "#f2c14e"); line("a gift from effoff. you paid for it", 432, 40, 17, 150, "#f2c14e");
    SIGNS.forEach(([a, b], i) => { const [x, y, w, h] = CELL[i], [bg, ink] = CARD[i]; g.fillStyle = bg; g.fillRect(x, y, w, h); line(a, x + w / 2, y + 29, 42, w - 12, ink); line(b, x + w / 2, y + 68, 42, w - 12, ink); });
  }
  function spare(g, nm, x, y, w, S) { if (nm !== NAME) return false; g.save(); g.translate(x, y); g.scale(w / 512, w / 512); g.textAlign = "center"; g.textBaseline = "middle"; panel(g); g.restore(); home = [x / S, y / S, w / 512 / S]; return true; }
  const uvOf = k => { const [x, y, w, h] = CELL[k], e = 0.8, [hx, hy, s] = home; return [hx + (x + e) * s, 1 - hy - (y + h - e) * s, hx + (x + w - e) * s, 1 - hy - (y + e) * s]; };

  // ---------------------------------------------------------------- what's standing there
  // before the map gets indexed: a patch of concrete in the parking lot
  function build(map) { const q = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]].flatMap(([u, n]) => { const p = at(u, n); return [p.x, p.y]; }); map.areas.push({ k: "pad", own: 1, p: q(-14, -8, 9, 9.2) }, { k: "clear", own: 1, p: q(-16, -10, 11, 9.6) }); }
  const here = c => c.i === Math.floor(C.x / 250) && c.j === Math.floor(C.y / 250);
  const bare = s => { const dx = s.x - C.x, dy = s.y - C.y, u = dx * U_[0] + dy * U_[1], n = dx * N[0] + dy * N[1]; return u > -16.5 && u < 11.5 && n > -10.5 && n < 11; };
  function place(c) {
    for (const k of ["autoSpots", "lotSpots"]) if (c[k]) c[k] = c[k].filter(s => !bare(s)); if (!here(c)) return;
    for (const [u, n, z, rgb] of [[0, 3.6, 0.5, [2.6, 1.9, 0.9]], [TENT[0], TENT[1], 2.5, [1.7, 1.4, 1]]]) c.lamps.push({ ...at(u, n), z, wall: 9, lot: 1, rgb });      // he's lit up all night. guess who gets the bill
  }
  // round things. all of it's in his own corner of the world: u across, h up, n out toward the street
  function shaper(b, to = at, U = U_, M = N) {
    const P = (u, h, n) => { const q = to(u, n); return [q.x, h, q.y, ...UV]; }, V = (u, h, n) => { const l = Math.hypot(u, h, n) || 1; return [(U[0] * u + M[0] * n) / l, h / l, (U[1] * u + M[1] * n) / l]; };
    const quad = (p, n, col) => { const m = [0, 1, 2].map(e => n[0][e] + n[1][e] + n[2][e] + n[3][e]); b.quad(...p, m, col, n); };
    const blob = (u, h, n, a, e, d, col, K = 14, J = 9) => { const f = (i, j) => { const t = i / K * TAU, s = j / J * Math.PI, x = Math.sin(s) * Math.cos(t), y = Math.cos(s), z = Math.sin(s) * Math.sin(t); return [P(u + x * a, h + y * e, n + z * d), V(x / a, y / e, z / d)]; }; for (let i = 0; i < K; i++) for (let j = 0; j < J; j++) { const q = [f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)]; if (j === 0) b.tri(q[0][0], q[2][0], q[3][0], q[2][1], col, [q[0][1], q[2][1], q[3][1]]); else if (j === J - 1) b.tri(q[0][0], q[1][0], q[3][0], q[1][1], col, [q[0][1], q[1][1], q[3][1]]); else quad(q.map(r => r[0]), q.map(r => r[1]), col); } };
    const limb = (p, q, r0, r1, col, K = 10) => { const d = q.map((v, i) => v - p[i]), l = Math.hypot(...d), t = d.map(v => v / l), a = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = cross(t, a), k = Math.hypot(...x), e = x.map(v => v / k), f = cross(t, e), R = (i, o, r) => { const w = i / K * TAU, n = e.map((v, j) => v * Math.cos(w) + f[j] * Math.sin(w)); return [P(...o.map((v, j) => v + n[j] * r)), V(...n)]; }; for (let i = 0; i < K; i++) { const s = [R(i, p, r0), R(i + 1, p, r0), R(i + 1, q, r1), R(i, q, r1)]; quad(s.map(v => v[0]), s.map(v => v[1]), col); } };
    return { P, V, quad, blob, limb };
  }
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // every time the block gets built. all of it falls over
  function raise(c, { loose, box, bucket }) {
    if (!here(c)) return; const kit = bucket("kit"), { P, quad, blob, limb } = shaper(kit), st = [0.55, 0.57, 0.6], wd = [0.46, 0.31, 0.17], wt = [0.93, 0.92, 0.88], bk = [0.05, 0.05, 0.06], stone = [0.74, 0.71, 0.65], dim = [0.78, 0.42, 0.06], B = (u, n, h, w, t, d, col, a = 0) => { const q = at(u, n); box(q.x, h, q.y, w, t, d, ALONG + a, "kit", col); };
    // a sign on something flat. (u, n) is its middle, side 1 faces the street
    const sign = (k, u, n, h0, w, side = 1) => { if (!home) return; const [u0, v0, u1, v1] = uvOf(k), h = w * CELL[k][3] / CELL[k][2], e = (i, z, a, b) => { const q = at(u - i * side * w / 2, n); return [q.x, z, q.y, a, b]; }; bucket("sign2").quad(e(1, h0, u1, v0), e(-1, h0, u0, v0), e(-1, h0 + h, u0, v1), e(1, h0 + h, u1, v1), [N[0] * side, 0, N[1] * side], [0.95, 0.95, 0.95]); };
    loose("king", C.x, C.y, ALONG, 1.3, 1.3, 4.4, () => {
      B(0, 0, 0, 3, 0.22, 3, stone); B(0, 0, 0.22, 2.4, 1, 2.4, stone); B(0, 0, 1.22, 2.66, 0.13, 2.66, stone); sign("plaque", 0, 1.215, 0.42, 1.9);
      const g = GOLD, y = 1.35, su = [0.74, 0.37, 0.045];      // solid gold suit
      for (const s of [-1, 1]) { limb([s * 0.31, y + 0.12, 0], [s * 0.25, y + 1.2, 0], 0.19, 0.28, su); blob(s * 0.33, y + 0.1, 0.14, 0.17, 0.12, 0.33, dim); blob(s * 0.29, y + 2.72, 0, 0.05, 0.09, 0.07, g, 8, 6); blob(s * 0.11, y + 2.79, 0.275, 0.04, 0.045, 0.03, bk, 8, 6); }
      blob(0, y + 1.55, 0.1, 0.62, 0.58, 0.56, su, 18, 12); blob(0, y + 2.05, 0, 0.56, 0.42, 0.38, su, 18, 10); blob(0, y + 1.62, 0.13, 0.27, 0.5, 0.56, g, 14, 10); blob(0, y + 2.08, 0.05, 0.2, 0.34, 0.37, g, 14, 8); for (const s of [-1, 1]) limb([s * 0.12, y + 2.42, 0.22], [s * 0.3, y + 1.9, 0.52], 0.05, 0.09, su, 8); limb([-0.3, y + 1.2, 0.5], [0.3, y + 1.2, 0.5], 0.05, 0.05, bk, 8); blob(0, y + 1.2, 0.56, 0.1, 0.08, 0.04, g, 10, 6); limb([0, y + 2.3, 0], [0, y + 2.6, 0], 0.2, 0.18, g); blob(0, y + 2.76, 0.02, 0.28, 0.33, 0.29, g, 16, 12); blob(0, y + 2.6, 0.07, 0.29, 0.16, 0.26, g, 14, 8); blob(0, y + 2.72, 0.33, 0.06, 0.07, 0.08, g, 8, 6); limb([-0.12, y + 2.6, 0.32], [0.12, y + 2.6, 0.32], 0.02, 0.02, bk, 6);
      limb([0, y + 2.3, 0.35], [0, y + 1.75, 0.66], 0.05, 0.1, RED, 8); blob(0, y + 1.72, 0.67, 0.1, 0.1, 0.05, RED, 8, 6);
      limb([-0.5, y + 2.2, 0], [-0.98, y + 2.2, 0.1], 0.17, 0.14, su); limb([-0.98, y + 2.2, 0.1], [-1.05, y + 2.78, 0.2], 0.14, 0.11, su); blob(-0.98, y + 2.2, 0.1, 0.14, 0.14, 0.14, su, 10, 6); blob(-1.05, y + 2.86, 0.2, 0.11, 0.12, 0.12, g, 10, 6);      // holding up a gas nozzle like it's a torch
      limb([-1.05, y + 2.85, 0.12], [-1.05, y + 3.2, 0.22], 0.08, 0.09, RED, 8); limb([-1.05, y + 3.18, 0.2], [-1.05, y + 3.24, 0.66], 0.05, 0.045, st, 8); limb([-1.05, y + 3.24, 0.66], [-1.05, y + 3.1, 0.84], 0.045, 0.04, st, 8);
      limb([0.5, y + 2.16, 0], [0.98, y + 1.76, -0.04], 0.17, 0.14, su); limb([0.98, y + 1.76, -0.04], [0.58, y + 1.42, 0.26], 0.14, 0.11, su); blob(0.98, y + 1.76, -0.04, 0.14, 0.14, 0.14, su, 10, 6); blob(0.56, y + 1.4, 0.28, 0.12, 0.11, 0.12, g, 10, 6);
      blob(0.82, y + 0.3, 0.55, 0.3, 0.3, 0.28, dim); limb([0.82, y + 0.52, 0.55], [0.82, y + 0.72, 0.55], 0.09, 0.17, dim);      // a sack of somebody's money
      for (let i = 0; i < 12; i++) for (const s of [1, -1]) { const e = (k, h, r) => { const a = Math.PI * (1.02 + 0.96 * (i + k) / 12), w = r + (h < 1 ? Math.sin((i + k) * 2.1) * 0.06 : 0); return [P(Math.cos(a) * w, y + h, Math.sin(a) * w * 0.85), [0, 0, 0]]; }, q = [e(0, 0.04, 1.02), e(1, 0.04, 1.02), e(1, 2.32, 0.5), e(0, 2.32, 0.5)], a = Math.PI * (1.02 + 0.96 * (i + 0.5) / 12), m = at(Math.cos(a) * s, Math.sin(a) * s); kit.quad(...q.map(r => r[0]), [m.x - C.x, 0.2 * s, m.y - C.y], RED); }
    }, { keep: 0.45, hard: 8, col: GOLD, low: 0.08 });
    // a scaffold behind him. the road crew wasn't using it
    { const q = at(0, -1.95); loose("scaffold", q.x, q.y, ALONG, 1, 0.65, 3, () => {
      for (const u of [-0.95, 0.95]) { for (const n of [-1.4, -2.5]) limb([u, 0, n], [u, DECK + 0.95, n], 0.035, 0.035, [0.95, 0.62, 0.06], 6); for (const h of [0.5, 1.5, DECK - 0.1, DECK + 0.9]) limb([u, h, -1.4], [u, h, -2.5], 0.025, 0.025, st, 6); }
      limb([-0.95, 0.4, -2.5], [0.95, DECK - 0.2, -2.5], 0.022, 0.022, st, 6); limb([0.95, 0.4, -2.5], [-0.95, DECK - 0.2, -2.5], 0.022, 0.022, st, 6); limb([-0.95, DECK + 0.9, -2.5], [0.95, DECK + 0.9, -2.5], 0.025, 0.025, st, 6); for (let i = 0; i < 4; i++) B(0, -1.54 - i * 0.275, DECK - 0.06, 2, 0.05, 0.26, i % 2 ? wd : [0.55, 0.38, 0.21]);
      for (const n of [-1.75, -2.15]) limb([1.5, 0, n], [1, DECK, n], 0.025, 0.025, st, 6); for (let i = 1; i < 9; i++) { const u = 1.5 - i / 9 * 0.5; limb([u, i / 9 * DECK, -1.75], [u, i / 9 * DECK, -2.15], 0.018, 0.018, st, 5); }
    }, { keep: 0.8, hard: 2.5, col: [0.9, 0.6, 0.1], low: 0.08 }); }
    // the tent, with the crowbar on top so you can find them from straight above
    { const [tu, tn] = TENT, q = at(tu, tn), T = 1.9; loose("clubtent", q.x, q.y, ALONG, 1.8, 1.8, 3.2, () => {
      for (const a of [-1, 1]) for (const b of [-1, 1]) limb([tu + a * 1.8, 0, tn + b * 1.8], [tu + a * 1.8, 2.25, tn + b * 1.8], 0.03, 0.03, st, 6);
      const top = P(tu, 2.95, tn), k = [[-T, -T], [T, -T], [T, T], [-T, T]]; k.forEach(([a, b], i) => { const [e, f] = k[(i + 1) % 4], m = at(tu + (a + e) / 2, tn + (b + f) / 2), o = at(tu, tn), n = [(m.x - o.x) / T, 2.4, (m.y - o.y) / T], l = Math.hypot(...n), z = n.map(v => v / l), p0 = P(tu + a, 2.25, tn + b), p1 = P(tu + e, 2.25, tn + f); kit.tri(p0, p1, top, z, wt); kit.tri(p0, p1, top, z.map(v => -v), [0.6, 0.59, 0.56]); for (const s of [1, -1]) kit.quad(p0, p1, P(tu + e, 2, tn + f), P(tu + a, 2, tn + b), [z[0] * s, 0, z[2] * s], i === 2 ? wt : RED); });
      const h = 3.06; limb([tu - 1.5, h, tn - 0.35], [tu + 1.3, h, tn + 0.35], 0.11, 0.11, RED, 8); limb([tu + 1.3, h, tn + 0.35], [tu + 1.66, h, tn + 0.2], 0.11, 0.11, RED, 8); limb([tu + 1.66, h, tn + 0.2], [tu + 1.7, h, tn - 0.24], 0.11, 0.05, RED, 8); limb([tu - 1.5, h, tn - 0.35], [tu - 1.95, h, tn - 0.6], 0.11, 0.05, RED, 8); blob(tu + 1.3, h, tn + 0.35, 0.11, 0.11, 0.11, RED, 8, 6);
      sign("banner", tu, tn + T + 0.02, 1.62, 3.5);
      B(tu, tn + 1.1, 0.72, 2.5, 0.05, 0.75, wt); B(tu, tn + 1.46, 0.1, 2.5, 0.62, 0.02, RED); for (const a of [-1.1, 1.1]) for (const b of [0.8, 1.4]) B(tu + a, tn + b, 0, 0.05, 0.72, 0.05, st); for (let i = 0; i < 5; i++) limb([tu - 0.9 + i * 0.2, 0.8, tn + 0.85], [tu - 0.85 + i * 0.2, 0.8, tn + 1.35], 0.022, 0.022, RED, 6); B(tu + 0.7, tn + 1.1, 0.77, 0.4, 0.26, 0.28, wt); B(tu + 0.7, tn + 1.1, 1.03, 0.42, 0.05, 0.3, [0.1, 0.3, 0.6]);      // five loaners and a cooler
      B(tu - 1.2, tn - 0.9, 0, 0.8, 0.45, 0.5, [0.1, 0.3, 0.6]); B(tu - 1.2, tn - 0.9, 0.45, 0.82, 0.07, 0.52, wt);
    }, { keep: 0.86, hard: 1.6, col: wt, low: 0.08, legs: [[-1.8, -1.8, 0.1, 0.1], [1.8, -1.8, 0.1, 0.1], [-1.8, 1.8, 0.1, 0.1], [1.8, 1.8, 0.1, 0.1], [0, 1.1, 1.25, 0.4]] }); }
  }
  // is it still up? somebody might have run it over
  const up = k => WORLD.near(C.x, C.y, 5, 1).some(c => (c.things || []).some(t => t.k === k && !t.hit)), mend = () => { if (!up("king") || !up("scaffold") || !up("clubtent")) WORLD.mend(C.x, C.y); };

  // ---------------------------------------------------------------- the picket line
  const WHO = ["sunday", "tee", "skirt", "overall", "jeans", "polo", "dress", "dad", "track", "plant", "tank", "stripes"], CHANT = ["what do we want? roads! when do we want it? 2030 at the latest!", "hey hey! ho ho! that pothole ate my camaro!", "tell me what a road looks like! not this!", "whose streets? the county's! that's the problem!"], THANKS = ["they love you. you're the whole movement.", "honk! somebody's crying. it's going great.", "they heard that at the courthouse", "that's one honk. they write those down."];
  let line = [], guests = [], host = null, turn = 0, shut = 0, cheer = 0, chant = 3, wasX = null, wasY = 0, thanked = 0;
  const all = () => [...line, ...guests, ...host ? [host] : []], mission = () => MISSIONS.cur && MISSIONS.cur.d.id === "lever", open = () => env.hour >= OPEN && env.hour < CLOSE && (env.rain || 0) < 0.6;
  const sit = p => { p.bend = arms; p.up = 0; p.upT = 0; return p; };
  function gather() { clear(); line = Array.from({ length: HEADS }, (_, i) => { const a = i / HEADS * TAU, p = sit(makePerson(C.x + Math.cos(a) * RING, C.y + Math.sin(a) * RING, { who: WHO[i], picket: 1, card: i % SIGNS.length, slot: a, hp: 40 })); people.push(p); return p; }); host = sit(makePerson(HOST.x, HOST.y, { who: "jeans", picket: 1, card: 4, a: OUT, hp: 40 })); people.push(host); }
  const drop = p => { p.picket = 0; p.bend = null; p.card = undefined; p.pose = p.party = p.chat = 0; }, pull_ = p => { const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); };
  function clear() { for (const p of [...line, ...host ? [host] : []]) { pull_(p); drop(p); } line = []; host = null; }
  // everybody runs. nobody gets hit out here, they're gone before you get to them
  function scatter(why) {
    const l = all(); if (!l.length) return; line = []; guests = []; host = null; shut = 60; for (const p of l) { if (p.down || p.aboard) continue; drop(p); NPC.joinWalk(p); const a = Math.atan2(p.y - C.y, p.x - C.x) + rand(-0.4, 0.4); if (!p.walk) { pull_(p); continue; } Object.assign(p, { flee: rand(4, 8), fx: Math.cos(a), fy: Math.sin(a) }); if (Math.random() < 0.25) SFX.scream(p); }
    if (why && D(C, car) < 70) HUD.toast(why, 3.4); if (mission() && !MISSIONS.cur.off) MISSIONS.fail("you scared off your own protest. that's what the other side's for.");
  }
  function scare(x, y, rad) { if (line.length && Math.hypot(C.x - x, C.y - y) < rad + RING) scatter("and that's the end of the picket line"); }
  function loud(k) { cheer = Math.max(cheer, k); SFX.cheer(C.x, C.y, 0.9); for (const p of all()) p.upT = rand(0.6, 1) * k; }
  function honk() { if (!line.length || car === player || D(car, C) > 48) return; loud(2.6); if (thanked <= 0) { thanked = 9; HUD.chat(pick(THANKS), 3); } }
  // six people standing up in the bed of a truck, two across
  function haul(dt) { for (const p of guests) { const b = p.aboard; if (!b || !b.v) continue; const v = b.v, c = Math.cos(v.a), s = Math.sin(v.a), f = -v.len * 0.15 - (b.slot >> 1) * 0.72, w = b.slot & 1 ? 0.38 : -0.38, k = b.t = Math.min(1, b.t + dt / 0.6); Object.assign(p, { x: lerp(b.x, v.x + s * f + c * w, k), y: lerp(b.y, v.y - c * f + s * w, k), z: (v.z || 0) + 0.66 * k + Math.sin(k * Math.PI) * 1.5, a: v.a + (b.slot & 1 ? 0.5 : -0.5), vx: 0, vy: 0, amp: 0 }); } }
  const face = (p, t, k) => { p.a += angDiff(Math.atan2(t.x - p.x, p.y - t.y), p.a) * Math.min(1, k); };
  function go(p, x, y, sp, dt) { const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d < 0.1) { p.amp = 0; return true; } const s = Math.min(d, sp * dt); p.x += dx / d * s; p.y += dy / d * s; p.a += angDiff(Math.atan2(dx, -dy), p.a) * Math.min(1, dt * 7); p.phase += dt * sp * 4.6; p.amp = 0.5; return false; }
  function march(dt) {
    const stopIt = !!job, R = RING, near_ = car === player ? player : null; if (!stopIt) turn += dt * 0.85 / R; const n = line.length + guests.length;
    [...line, ...guests].forEach((p, i) => {
      if (p.down || p.aboard) return; const a = turn + i / n * TAU; let r = R + (i % 3) * 0.35; if (near_) { const b = Math.atan2(player.y - C.y, player.x - C.x), l = D(player, C); if (Math.abs(angDiff(b, a)) < 0.3 && Math.abs(l - r) < 1.1) r = l + (l > r ? -1.1 : 1.1); }      // they'll go around you
      const x = C.x + Math.cos(a) * r, y = C.y + Math.sin(a) * r, far = Math.hypot(x - p.x, y - p.y); if (stopIt && far < 1.4) { p.amp = 0; face(p, C, dt * 5); } else go(p, x, y, far > 1.5 ? 2.4 : far > 0.4 ? 1.35 : 0.85, dt);
    });
    if (host && !host.down) { host.amp = 0; face(host, D(host, car) < 9 ? car : at(-10.2, 12), dt * 4); if (!host.talk) host.chat = 0; }
    for (const p of all()) { p.upT -= dt; p.up += ((p.upT > 0 ? 1 : 0) - p.up) * Math.min(1, dt * 9); p.vx = p.vy = 0; }
  }
  // both hands on the stick. up is how far over their head it is
  const stick = p => 1.12 + p.up * 0.4 + (p.up > 0.3 ? Math.sin(U.uT.value * 9 + (p.slot || 0) * 5) * 0.07 : 0);
  function arms(p, a, setQ, aim, K) {
    if (p === player) { const h = bar().h; return BALLIN.pose(p, a, K, job ? { clip: 0, drop: 0.12, lean: 0.2 + job.hold * 0.1, wide: 0.5, stag: 0.3, q: 20, L: { p: [0.13, h, 0.46], n: [-1, 0.1, 0.2], f: [0, 0.2, 1], q: 40, curl: 1.4 }, R: { p: [-0.13, h + 0.03, 0.22], n: [1, 0.1, 0.2], f: [0, 0.2, 1], q: 40, curl: 1.4 } } : null); }
    if (p.card === undefined || p.down) return; const h = stick(p); BALLIN.pose(p, a, K, { q: 12, L: { p: [0.1, h - 0.14, 0.34], n: [-1, 0, 0.1], f: [-0.1, 0.35, 0.9], q: 30, curl: 1.4 }, R: { p: [-0.1, h + 0.12, 0.34], n: [1, 0, 0.1], f: [0.1, 0.35, 0.9], q: 30, curl: 1.4 } });
  }

  // ---------------------------------------------------------------- prying it off. hold to lean on it, let go in the green, five times
  let job = null; const PULLS = 5, green = () => ({ at: 0.6 + (job ? job.n : 0) * 0.05, w: 0.14 - (job ? job.n : 0) * 0.012 }), el = n => document.getElementById(n);
  const HO = ["HO! it moved. everybody saw it move.", "HO! something in there just gave up.", "HO! that's not gold. that's spray paint.", "HO! one more. it's hanging on by a bolt and a tax break."], SLIP = ["it slipped. that was your shin.", "too early. the county works like that too.", "nothing. he looks smug about it."];
  const btn = () => !!(keys.fire || keys.punch || SAVE.crime && mouse.down || touch.fire || touch.punch || pad.punch || pad.gas > 0.5);
  function label(on) { if (!touch.on) return; el("t-door").hidden = !!on; if (on) { el("t-gas").hidden = false; el("t-gas").textContent = "pull"; el("t-hb").textContent = "pull"; } else touch.was = touch.armed = null; }
  let shown = false; function gauge(on) { const e = el("shot"); if (!on) { if (shown) e.hidden = true; shown = false; return; } shown = true; e.hidden = false; const z = green(), [x, y] = R3.project(player.x, player.y, (player.z || 0) + (player.hop || 0) + 1.5); e.style.transform = `translate(${Math.round(x - 70)}px, ${Math.round(Math.max(y - 46, el("low").getBoundingClientRect().bottom + 6))}px)`; e.children[0].style.cssText = `bottom:${(z.at - z.w) * 100}%;height:${z.w * 200}%`; e.children[1].style.height = Math.min(100, job.hold * 100) + "%"; }
  function pull(done) { job = { n: 0, hold: 0, armed: false, t: 0, kick: 0, done, bend: player.bend }; player.bend = arms; GAME.S.gun = "fist"; label(true); HUD.toast(touch.on && !pad.on ? "hold pull, let go in the green" : pad.on ? "hold x, let go in the green" : "hold space, let go in the green", 4); }
  function quit() { if (!job) return; player.bend = job.bend || null; job = null; env.cine = null; GLIDE.go(); { const p = at(3.6, 1.6); Object.assign(player, p, { a: OUT }); } GAME.S.hopV = -0.5; gauge(false); label(false); }
  function pry(dt) {
    const S = GAME.S; if (car !== player || S.dead || S.busted) return quit(); const j = job, b = btn(); j.t += dt; j.kick = Math.max(0, j.kick - dt * 3);
    Object.assign(player, { x: PERCH.x, y: PERCH.y, vx: 0, vy: 0, amp: 0, a: OUT, hop: DECK }); S.hopV = 0; { const k = Math.min(1, j.t / 6), p = at(lerp(4.6, 3.9, k), lerp(3.9, 3.5, k)), q = at(0.2, -0.8); env.cine = { pos: [p.x, 4.5, p.y], look: [q.x, 4.05, q.y], fov: 52 }; }
    if (!b && !j.hold && !j.kick) j.armed = true; if (b && j.armed) { if (!j.hold) SFX.thud(C.x, C.y); j.hold = Math.min(1.2, j.hold + dt / 1.3); }
    if (j.hold > 0 && (!b || j.hold >= 1.15)) {
      const z = green(), good = Math.abs(j.hold - z.at) < z.w; j.hold = 0; j.armed = false; j.kick = 1; SFX.clank(C.x, C.y); shake = Math.max(shake, good ? 4 : 1);
      if (good) { j.n++; loud(1); if (j.n >= PULLS) { const f = j.done; quit(); if (f) f(); return; } HUD.toast(HO[j.n - 1], 2.6); } else HUD.toast(pick(SLIP), 2);
    }
    HUD.meter("crown", 100 - j.n / PULLS * 100); gauge(true);
  }
  // where the crowbar is while you're on it: how high your hands are and which way it points
  const bar = () => { const h = job ? job.hold : 0; return { h: 1.42 - h * 0.34 - (job ? job.kick * 0.05 : 0), pitch: -0.12 + h * 0.3 }; };

  // ---------------------------------------------------------------- the crown. on his head, in the air, in the truck, or in the road
  let crown = null, crownM = null, coneM = null, barM = null, holeM = null, cards = null; const HEAD = { ...C, z: 4.2 };
  function toss(to, secs, high, done) { const q = where(); crown = { x: q.x, y: q.y, z: q.z, to, t: 0, secs, high, done }; SFX.clank(q.x, q.y); }
  const load = v => { crown = { on: v }; };
  const bed = v => ({ x: v.x - Math.sin(v.a) * v.len * 0.3, y: v.y + Math.cos(v.a) * v.len * 0.3, z: (v.z || 0) + 0.7 }), sunk = () => ({ ...HOLE, z: groundAt(HOLE.x, HOLE.y, 0).z - 0.16 });
  function where() {
    if (crown && crown.on) return { ...bed(crown.on), a: crown.on.a, s: 1.25 };
    if (crown && crown.to) { const k = clamp(crown.t, 0, 1), e = crown.to.spec ? bed(crown.to) : sunk(); return { x: lerp(crown.x, e.x, k), y: lerp(crown.y, e.y, k), z: lerp(crown.z, e.z, k) + Math.sin(k * Math.PI) * crown.high, a: k * 9, p: Math.sin(k * Math.PI) * 2.5, s: crown.to.spec ? lerp(1.5, 1.25, k) : lerp(1.25, 1.7, k) }; }
    if (SAVE.done.lever && !mission()) return { ...sunk(), a: 0.4, s: 1.7 };
    const w = job ? job.n * 0.07 + job.hold * 0.1 : 0; return { ...HEAD, z: HEAD.z + w * 0.3, a: OUT, p: -w, s: 1 };
  }
  function make() {
    const G = () => { const P = [], N_ = [], K = [], put = (g, col) => { g = g.index ? g.toNonIndexed() : g; P.push(...g.attributes.position.array); N_.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) K.push(...col); g.dispose(); }; return { put, geo() { const g = new THREE.BufferGeometry(); for (const [k, a] of [["position", P], ["normal", N_], ["color", K]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g; } }; }, mat = o => patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide, ...o }), { fade: 1 });
    { const g = G(), n = 8; g.put(new THREE.CylinderGeometry(0.42, 0.38, 0.24, 24, 1, true).translate(0, 0.12, 0), GOLD); g.put(new THREE.TorusGeometry(0.385, 0.045, 8, 24).rotateX(Math.PI / 2).translate(0, 0.03, 0), GOLD); g.put(new THREE.SphereGeometry(0.36, 16, 8, 0, TAU, 0, Math.PI / 2).translate(0, 0.08, 0), RED);
      for (let i = 0; i < n; i++) { const a = i / n * TAU; g.put(new THREE.ConeGeometry(0.15, 0.32, 4).scale(1, 1, 0.3).translate(0, 0.38, 0.44).rotateY(a), GOLD); g.put(new THREE.SphereGeometry(0.055, 10, 8).translate(0, 0.56, 0.44).rotateY(a), GOLD); g.put(new THREE.SphereGeometry(0.05, 8, 6).translate(0, 0.13, 0.41).rotateY(a + 0.39), i % 2 ? [0.05, 0.3, 0.8] : [0.8, 0.04, 0.05]); } crownM = R3.inst(g.geo(), mat({}), 1, []); }
    { const g = G(), or = [1, 0.22, 0.02]; g.put(new THREE.BoxGeometry(0.62, 0.05, 0.62).translate(0, 0.02, 0), or); for (const [a, b, r, s, col] of [[0, 0.3, 0.24, 0.17, or], [0.3, 0.46, 0.17, 0.135, [0.95, 0.95, 0.92]], [0.46, 0.82, 0.135, 0.05, or]]) g.put(new THREE.CylinderGeometry(s, r, b - a, 18, 1, true).translate(0, (a + b) / 2 + 0.04, 0), col); coneM = R3.inst(g.geo(), mat({ roughness: 0.7 }), 1, []); }
    { const g = G(); g.put(new THREE.CylinderGeometry(0.035, 0.035, 1.75, 8).rotateX(Math.PI / 2).translate(0, 0, -0.55), RED); g.put(new THREE.ConeGeometry(0.045, 0.22, 6).rotateX(-Math.PI / 2 - 0.3).translate(0, 0.03, -1.5), RED); g.put(new THREE.TorusGeometry(0.1, 0.034, 6, 10, Math.PI).rotateY(Math.PI / 2).translate(0, 0.1, 0.33), RED); barM = R3.inst(g.geo(), mat({}), 1, []); }
    {      // the pothole. a ragged edge, broken rock, and a dark spot nobody's found the bottom of
      const P = [], N_ = [], K = [], n = 26, z = groundAt(HOLE.x, HOLE.y, 0).z, r = (i, k) => k * (1 + Math.sin(i * 2.4) * 0.09 + Math.sin(i * 5.1 + 1) * 0.07), pt = (i, k) => { const a = i % n / n * TAU, q = r(i % n, k), x = HOLE.x + Math.cos(a) * q * 1.25, y = HOLE.y + Math.sin(a) * q; return [x, groundAt(x, y, z).z + 0.05, y]; }, ring = [[1.5, [0.2, 0.17, 0.13]], [1.24, [0.07, 0.06, 0.05]], [0.95, [0.025, 0.02, 0.018]], [0, [0.004, 0.004, 0.004]]];
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const [a, c] = ring[k], [b, d] = ring[k + 1], q = [[pt(i, a), c], [pt(i + 1, a), c], [pt(i + 1, b), d], [pt(i, b), d]]; for (const e of [2, 1, 0, 3, 2, 0]) { P.push(...q[e][0]); N_.push(0, 1, 0); K.push(...q[e][1]); } }
      const g = new THREE.BufferGeometry(); for (const [k, a] of [["position", P], ["normal", N_], ["color", K]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); holeM = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), { fade: 1 })); holeM.receiveShadow = true; crownM.parent.add(holeM);
    }
    // the signs people carry. one mesh, put together again every frame, 12 triangles a sign
    { const g = new THREE.BufferGeometry(), n = 24 * 36; for (const [k, s] of [["position", 3], ["normal", 3], ["uv", 2], ["color", 3]]) { const b = new THREE.BufferAttribute(new Float32Array(n * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); } cards = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ map: WORLD.mats.sign2.map, vertexColors: true, roughness: 0.8 }), { fade: 1 })); cards.frustumCulled = false; cards.castShadow = cards.receiveShadow = true; crownM.parent.add(cards); }
  }
  function wave() {
    const g = cards.geometry, { position: P, normal: M, uv: T, color: K } = g.attributes; let i = 0; const bl = uvOf("blank"), v = (p, n, a, b, c) => { P.setXYZ(i, ...p); M.setXYZ(i, ...n); T.setXY(i, a, b); K.setXYZ(i, ...c); i++; };
    const quad = (q, n, t, c) => { for (const e of [0, 2, 1, 0, 3, 2]) v(q[e], n, t[e][0], t[e][1], c); }, WD = [0.42, 0.29, 0.16], WT = [0.95, 0.95, 0.95], bt = [0, 1, 2, 3].map(() => [(bl[0] + bl[2]) / 2, (bl[1] + bl[3]) / 2]);
    for (const p of [...line, ...guests]) {
      if (p.card === undefined || p.down || p.hidden || i > 23 * 36) continue; const h = stick(p), o = BALLIN.out(p, [0, h, 0.42]), c = Math.cos(p.a), s = Math.sin(p.a), R = (x, y, f) => [o.x + c * x + s * f, o.z + y, o.y + s * x - c * f], u = uvOf(p.card), W = 0.5, H = 0.375, y0 = 0.62;
      const F = [s, 0, -c], B = [-s, 0, c], f = [[u[2], u[1]], [u[0], u[1]], [u[0], u[3]], [u[2], u[3]]];
      quad([R(-W, y0, 0.03), R(W, y0, 0.03), R(W, y0 + H * 2, 0.03), R(-W, y0 + H * 2, 0.03)], F, f, WT); quad([R(W, y0, -0.03), R(-W, y0, -0.03), R(-W, y0 + H * 2, -0.03), R(W, y0 + H * 2, -0.03)], B, f, WT);
      const w = 0.02; quad([R(-w, -0.5, w), R(w, -0.5, w), R(w, y0, w), R(-w, y0, w)], F, bt, WD); quad([R(w, -0.5, -w), R(-w, -0.5, -w), R(-w, y0, -w), R(w, y0, -w)], B, bt, WD); quad([R(w, -0.5, w), R(w, -0.5, -w), R(w, y0, -w), R(w, y0, w)], [c, 0, s], bt, WD); quad([R(-w, -0.5, -w), R(-w, -0.5, w), R(-w, y0, w), R(-w, y0, -w)], [-c, 0, -s], bt, WD);
    }
    g.setDrawRange(0, i); cards.visible = i > 0; for (const a of [P, M, T, K]) a.needsUpdate = true;
  }

  // ---------------------------------------------------------------- each step, each frame
  let bumped = 0;
  hooks.step.push(dt => {
    if (DEMO.on || STRESS.on || GAME.S.state !== "play") { if (line.length) clear(); quit(); return; }
    if (crown && crown.to && (crown.t += dt / crown.secs) >= 1) { const f = crown.done, v = crown.to; crown = v.spec ? { on: v } : { to: v, t: 1, secs: 1, high: 0 }; if (f) { SFX.crash(v.x, v.y, 5); shake = Math.max(shake, 6); f(); } }
    const jump = wasX === null || Math.hypot(car.x - wasX, car.y - wasY) > 60, d = D(C, car), sp = Math.hypot(car.vx, car.vy); wasX = car.x; wasY = car.y; thanked -= dt; if (shut > 0) shut -= dt;
    if ((bumped -= dt) < 0 && car !== player && sp > 6 && D(car, HOLE) < 1.7 && Math.abs(car.z || 0) < 1) { bumped = 2; shake = Math.max(shake, 7); SFX.thud(car.x, car.y); if (!SAVE.done.lever) { car.vx *= 0.88; car.vy *= 0.88; SFX.clank(car.x, car.y); } if (!MISSIONS.cur) HUD.toast(SAVE.done.lever ? "smoothest part of the whole street" : "there it is. the big one.", 2.4); }
    if (d > 210) { if (line.length) clear(); } else if (!line.length) { if (mission() ? !MISSIONS.cur.off : shut <= 0 && open() && !GAME.S.stars && (jump || d > 80)) gather(); } else if (!open() && !mission() && d > 90) clear();
    if (job) pry(dt); if (!line.length && !guests.length) return; march(dt); haul(dt);
    if (sp > 6 && car !== player && d < 60) { const k = clamp(((C.x - car.x) * car.vx + (C.y - car.y) * car.vy) / sp / sp, 0, 1.3), x = car.x + car.vx * k - C.x, y = car.y + car.vy * k - C.y; if (line.length && Math.hypot(x, y) < RING + 1.4) return scatter(mission() && MISSIONS.cur.off ? "everybody ran. that's also part of the plan." : "you drove at them. everybody left, and they all got your plate."); }
    if (line.length && d < 40 && !mission() && (chant -= dt) < 0) { chant = rand(11, 19); HUD.chat(pick(CHANT), 3.6); loud(1.6); } else if (line.length && d < 60 && Math.random() < dt * 0.35) SFX.crowd(C.x, C.y, 0.5);
  });
  hooks.frame.push(() => {
    const p = R3.camera.position, a = Math.hypot(p.x - C.x, p.z - C.y) < 420, b = Math.hypot(p.x - HOLE.x, p.z - HOLE.y) < 420, off = m => { if (m && m.n) { m.count = 0; R3.done(m); } }; if (!a && !b && !crown && !guests.length) { if (crownM) { off(crownM); off(coneM); off(barM); holeM.visible = cards.visible = false; } return; } if (!home) return; if (!crownM) make();
    const q = where(), head = q.x === C.x && q.y === C.y, ok = up("king"); if (head && !ok) off(crownM); else { crownM.count = 1; R3.place(crownM, 0, q.x, q.y, q.z, q.a, q.p || 0, 0, q.s); R3.done(crownM); }
    if (!head && ok && a && SAVE.done.lever && !mission()) { coneM.count = 1; R3.place(coneM, 0, C.x, C.y, HEAD.z - 0.06, OUT, 0.06, 0.1, 1); R3.done(coneM); } else off(coneM);      // it's a tradition somewhere
    if (job) { const r = bar(), h = BALLIN.out(player, [0, r.h, 0.38]); barM.count = 1; R3.place(barM, 0, h.x, h.y, h.z, OUT, r.pitch, 0, 1); R3.done(barM); } else off(barM); holeM.visible = b; wave();
  });
  return { NAME, C, shaper, HOST, HOLE, LADDER, CHANT, at, OUT, build, place, raise, spare, bare, scare, scatter, honk, loud, mend, pull, green, toss, load, up, where,
    // the mission's people. ride puts one in the back of a truck, join puts them in the picket line
    ride(p, v, slot) { if (!guests.includes(p)) guests.push(sit(p)); p.card = (slot * 3 + 1) % SIGNS.length; p.aboard = { v, slot, t: 0, x: p.x, y: p.y }; }, wait(p, slot) { this.ride(p, null, slot); }, join(p, x, y) { if (!guests.includes(p)) guests.push(sit(p)); p.card = p.card ?? 0; p.picket = 1; p.aboard = null; p.x = x; p.y = y; p.z = 0; },
    stop() { quit(); crown = null; for (const p of guests) { p.aboard = null; drop(p); } guests = []; if (host) host.talk = 0; }, talk(k) { if (host) host.talk = host.chat = k ? 1 : 0; }, get job() { return job; }, get line() { return line; }, get host() { return host; } };
})();
