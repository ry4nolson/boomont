// the crawfish guy. a tarp, a pot and a folding table on the side of 11th hour, with a crawfish on top you can see from straight above.
// pull up and he sells you a couple pounds, same deal as the tacos (perks.js). nobody knows his name and he's not saying. he's made up.
"use strict";
const CRAWDAD = (() => {
  const NAME = "the crawfish guy", C = { x: -963.6, y: 816 }, U_ = [0, 1], N = [-1, 0], OPEN = 8, CLOSE = 21.5;      // the middle of the tarp, along the street, toward the street
  const at = (u, n) => ({ x: C.x + U_[0] * u + N[0] * n, y: C.y + U_[1] * u + N[1] * n }), OUT = Math.atan2(N[0], -N[1]), ALONG = Math.atan2(U_[1], U_[0]), SPOT = at(-0.35, -0.55), POT = [1.55, -0.2], CURB = at(0, 6.6), RED = [0.62, 0.05, 0.025], UV = [0.125, 0.875];

  // ---------------------------------------------------------------- his signs. one 512 by 256 picture in the big picture of tall signs (world.js), so it costs no picture memory
  const CELL = { big: [0, 0, 512, 128], board: [0, 128, 170, 128], tape: [170, 128, 342, 60], price: [170, 188, 342, 68] }; let home = null;
  function panel(g) {
    const line = (t, x, y, f, max, col, tilt = 0) => { const F = k => `800 ${k}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.save(); g.translate(x, y); g.rotate(tilt); g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, 0, 0); g.restore(); };
    // paint on plywood. every letter gets squashed into its own spot, and he ran out of room for the h
    const ply = (x, y, w, h) => { g.fillStyle = "#c9a26a"; g.fillRect(x, y, w, h); g.fillStyle = "rgba(90,55,20,.16)"; for (let i = 0; i < h; i += 7) g.fillRect(x, y + i, w, 1 + i * 5 % 3); };
    ply(0, 0, 512, 128); [[20, 66, 112], [89, 66, 110], [156, 66, 116], [221, 84, 96], [309, 58, 112], [371, 26, 116], [402, 54, 104], [461, 34, 62]].forEach(([u, w, f], i) => { g.font = `800 ${f}px "Barlow Condensed", "Arial Narrow", sans-serif`; const c = "CRAWFISH"[i]; g.save(); g.translate(u + w / 2, 54 + i % 3 * 5); g.rotate((i % 2 ? 1 : -1) * 0.04); g.scale(w / g.measureText(c).width, 1); g.fillStyle = "#b3140c"; g.fillText(c, 0, 0); g.restore(); }); line("hot. mostly dead.", 250, 113, 26, 400, "#2a1408");
    ply(0, 128, 170, 128); line("LIVE", 85, 158, 50, 150, "#b3140c", -0.05); line("and they", 85, 194, 32, 150, "#2a1408"); line("know it", 85, 224, 40, 150, "#2a1408", 0.03);
    g.fillStyle = "#f3efe2"; g.fillRect(170, 128, 342, 60); line("no we don't have shrimp", 341, 159, 38, 326, "#1c3a6a");
    g.fillStyle = "#ffd23f"; g.fillRect(170, 188, 342, 68); line("2 LB $12. don't ask what month it is", 341, 223, 40, 326, "#16181a");
  }
  function spare(g, nm, x, y, w, W) { if (nm !== NAME) return false; g.save(); g.translate(x, y); g.scale(w / 512, w / 512); g.textAlign = "center"; g.textBaseline = "middle"; panel(g); g.restore(); home = [x / W, y / W, w / 512 / W]; return true; }
  const uvOf = k => { const [x, y, w, h] = CELL[k], e = 0.8, [hx, hy, s] = home; return [hx + (x + e) * s, 1 - hy - (y + h - e) * s, hx + (x + w - e) * s, 1 - hy - (y + e) * s]; };

  // ---------------------------------------------------------------- what's standing there
  function build(map) { map.areas.push({ k: "clear", own: 1, p: [[-6, -5], [6, -5], [6, 6], [-6, 6]].flatMap(([u, n]) => { const p = at(u, n); return [p.x, p.y]; }) }); }
  const here = c => c.i === Math.floor(C.x / 250) && c.j === Math.floor(C.y / 250);
  function place(c) { if (here(c)) c.lamps.push({ ...at(0, 0.6), z: 2.1, wall: 9, lot: 1, rgb: [1.8, 1.35, 0.8] }); }      // one work light on an extension cord. where it's plugged in is between him and the church
  function raise(c, { loose, box, bucket }) {
    if (!here(c)) return; const kit = bucket("kit"), { P, blob, limb } = CROWBAR.shaper(kit, at, U_, N), st = [0.55, 0.57, 0.6], wt = [0.9, 0.9, 0.86], bk = [0.05, 0.05, 0.06], tarp = [0.05, 0.2, 0.5], wood = [0.46, 0.31, 0.17], B = (u, n, h, w, t, d, col, a = 0) => { const q = at(u, n); box(q.x, h, q.y, w, t, d, ALONG + a, "kit", col); };
    const sign = (k, u, n, h0, w, back = 0) => { if (!home) return; const [u0, v0, u1, v1] = uvOf(k), h = w * CELL[k][3] / CELL[k][2], e = (i, z, a, b) => { const q = at(u + i * w / 2, n - (z - h0) * back); return [q.x, z, q.y, a, b]; }; bucket("sign2").quad(e(-1, h0, u0, v0), e(1, h0, u1, v0), e(1, h0 + h, u1, v1), e(-1, h0 + h, u0, v1), [N[0], back, N[1]], [1.02, 1.02, 1.02]); };
    // a crawfish. s is how big, everything else is how one's put together: tail, body, two claws, too many legs
    const bug = (u, h, n, s, a, col, K = 10) => {
      const k = Math.cos(a), m = Math.sin(a), T = (x, y, z) => [u + (x * k - z * m) * s, h + y * s, n + (x * m + z * k) * s], ball = (x, y, z, r, e, d, q = col) => { const p = T(x, y, z); blob(p[0], p[1], p[2], r * s, e * s, d * s, q, K, 6); }, arm = (p, q, r0, r1) => limb(T(...p), T(...q), r0 * s, r1 * s, col, 6), dk = col.map(v => v * 0.7);
      ball(0, 0.12, 0.12, 0.17, 0.14, 0.3); ball(0, 0.12, 0.38, 0.09, 0.08, 0.14); for (let i = 0; i < 5; i++) ball(0, 0.11 - i * 0.008, -0.2 - i * 0.12, 0.155 - i * 0.014, 0.11 - i * 0.012, 0.085, i % 2 ? dk : col); for (const x of [-0.13, 0, 0.13]) ball(x, 0.05, -0.86 + Math.abs(x) * 0.5, 0.07, 0.025, 0.12, dk);
      for (const e of [-1, 1]) { arm([e * 0.13, 0.1, 0.28], [e * 0.36, 0.13, 0.46], 0.035, 0.045); arm([e * 0.36, 0.13, 0.46], [e * 0.3, 0.13, 0.72], 0.045, 0.06); ball(e * 0.29, 0.13, 0.84, 0.09, 0.06, 0.17); arm([e * 0.25, 0.13, 0.94], [e * 0.2, 0.13, 1.16], 0.045, 0.012); arm([e * 0.34, 0.13, 0.94], [e * 0.33, 0.13, 1.18], 0.05, 0.012); ball(e * 0.07, 0.2, 0.45, 0.03, 0.03, 0.03, bk); arm([e * 0.04, 0.14, 0.5], [e * 0.16, 0.2, 1.05], 0.01, 0.004); if (K > 8) for (let i = 0; i < 4; i++) { const z = 0.22 - i * 0.11; arm([e * 0.14, 0.08, z], [e * 0.32, 0.14, z - 0.03], 0.018, 0.016); arm([e * 0.32, 0.14, z - 0.03], [e * 0.42, 0, z - 0.09], 0.016, 0.008); } }
    };
    // the tarp, and the crawfish he's proud of
    loose("crawtent", C.x, C.y, ALONG, 1.9, 1.6, 2.7, () => {
      const W = 2.05, D = 1.7, hi = 2.55, lo = 2.2; for (const a of [-1, 1]) for (const b of [-1, 1]) limb([a * 1.95, 0, b * 1.6], [a * 1.95, b > 0 ? hi : lo, b * 1.6], 0.03, 0.03, st, 6);
      const f = (a, b) => P(a * W, lerp(lo, hi, (b + 1) / 2) - (1 - a * a) * 0.1, b * D), n = [N[0] * -0.1, 1, N[1] * -0.1]; for (let i = -2; i < 2; i++) for (let j = -1; j < 1; j++) { const q = [f(i / 2, j), f(i / 2 + 0.5, j), f(i / 2 + 0.5, j + 1), f(i / 2, j + 1)]; kit.quad(...q, n, tarp); kit.quad(...q.map(p => [p[0], p[1] - 0.02, p[2], p[3], p[4]]), n.map(v => -v), tarp.map(v => v * 0.6)); }
      bug(0, 2.42, -0.15, 1.75, 0.35, RED, 12); sign("big", 0, D + 0.03, 1.98, 2.9); B(0, D, 1.98, 2.9, 0.725, 0.03, wood);
      limb([0, 2.38, 0.5], [0, 2.12, 0.5], 0.008, 0.008, bk, 4); blob(0, 2.08, 0.5, 0.05, 0.07, 0.05, [1, 0.9, 0.6], 8, 6);
    }, { keep: 0.88, hard: 1.4, col: tarp, low: 0.08, legs: [[-1.95, -1.6, 0.1, 0.1], [1.95, -1.6, 0.1, 0.1], [-1.95, 1.6, 0.1, 0.1], [1.95, 1.6, 0.1, 0.1]] });
    // the folding table, yesterday's paper, and lunch
    { const q = at(-0.35, 0.75); loose("crawtable", q.x, q.y, ALONG, 0.95, 0.38, 0.95, () => {
      const u = -0.35, n = 0.75; B(u, n, 0.74, 1.9, 0.04, 0.76, wt); for (const a of [-0.8, 0.8]) for (const b of [-0.3, 0.3]) B(u + a, n + b, 0, 0.035, 0.74, 0.035, st); B(u + 0.25, n, 0.782, 1.05, 0.006, 0.66, [0.72, 0.7, 0.64], 0.08); sign("tape", u, n + 0.39, 0.42, 1.8);
      let sd = 409; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647; blob(u + 0.25, 0.78, n, 0.36, 0.13, 0.25, RED, 12, 6); for (let i = 0; i < 9; i++) { const a = R() * TAU, r = Math.sqrt(R()); bug(u + 0.25 + Math.cos(a) * r * 0.36, 0.79 + (1 - r) * 0.12, n + Math.sin(a) * r * 0.24, 0.16, R() * TAU, i % 3 ? RED : [0.75, 0.1, 0.03], 5); }
      for (const [a, b] of [[-0.12, 0.2], [0.62, -0.16]]) limb([u + a, 0.79, n + b], [u + a + 0.13, 0.8, n + b], 0.035, 0.03, [0.85, 0.6, 0.12], 7); for (const a of [-0.2, 0.68]) blob(u + a, 0.8, n + 0.05, 0.04, 0.035, 0.04, [0.6, 0.35, 0.2], 7, 5);      // corn and potatoes
      B(u - 0.62, n, 0.78, 0.3, 0.22, 0.24, wt); limb([u - 0.62, 1, n], [u - 0.62, 1.03, n], 0.1, 0.1, [0.1, 0.3, 0.6], 8); limb([u - 0.88, 0.78, n + 0.2], [u - 0.88, 0.96, n + 0.2], 0.035, 0.03, [0.7, 0.08, 0.04], 7); limb([u - 0.88, 0.96, n + 0.2], [u - 0.88, 1.03, n + 0.2], 0.014, 0.01, wt, 6);      // money box, hot sauce
    }, { keep: 0.8, hard: 0.9, col: wt }); }
    // the pot. a burner made for heating a whole house, and a paddle that used to go with a boat
    { const [u, n] = POT, q = at(u, n); loose("crawpot", q.x, q.y, ALONG, 0.42, 0.42, 1.2, () => {
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.4; limb([u + Math.cos(a) * 0.4, 0, n + Math.sin(a) * 0.4], [u + Math.cos(a) * 0.3, 0.42, n + Math.sin(a) * 0.3], 0.022, 0.022, bk, 5); } limb([u, 0.38, n], [u, 0.43, n], 0.36, 0.36, bk, 14); limb([u, 0.2, n], [u, 0.34, n], 0.1, 0.16, [0.12, 0.3, 0.9], 8);
      const m = [0.62, 0.64, 0.67]; limb([u, 0.43, n], [u, 1.02, n], 0.36, 0.36, m, 18); limb([u, 1.01, n], [u, 1.04, n], 0.39, 0.39, m, 18); blob(u, 1.03, n, 0.35, 0.05, 0.35, [0.34, 0.07, 0.02], 16, 6); for (const e of [-1, 1]) limb([u + e * 0.4, 0.86, n - 0.08], [u + e * 0.4, 0.86, n + 0.08], 0.02, 0.02, m, 6);
      for (let i = 0; i < 4; i++) bug(u + Math.cos(i * 1.7) * 0.17, 1.05, n + Math.sin(i * 1.7) * 0.17, 0.17, i * 2.1, RED, 5); limb([u + 0.1, 1, n - 0.1], [u + 0.42, 1.75, n - 0.42], 0.018, 0.02, wood, 6);
    }, { keep: 0.85, hard: 1.2, col: [0.6, 0.62, 0.65] }); }
    { const q = at(2.45, -0.5); loose("gasbottle", q.x, q.y, 0, 0.16, 0.16, 0.5, () => { limb([2.45, 0.03, -0.5], [2.45, 0.4, -0.5], 0.155, 0.155, wt, 12); blob(2.45, 0.4, -0.5, 0.155, 0.07, 0.155, wt, 12, 6); limb([2.45, 0.44, -0.5], [2.45, 0.54, -0.5], 0.05, 0.05, st, 6); limb([2.4, 0.5, -0.5], [1.75, 0.3, -0.25], 0.012, 0.012, bk, 5); }, { keep: 0.9, hard: 0.6, col: wt }); }
    // the ones that aren't lunch yet
    for (const [i, u, n, col] of [[0, -1.75, -0.9, [0.42, 0.08, 0.3]], [1, -1.3, -1.2, [0.6, 0.1, 0.05]], [2, -2.35, 0.35, [0.42, 0.08, 0.3]]]) { const q = at(u, n); loose("sack" + i, q.x, q.y, 0, 0.26, 0.2, 0.45, () => { blob(u, 0.2, n, 0.3, 0.21, 0.23, col, 12, 7); blob(u + 0.05, 0.34, n, 0.17, 0.13, 0.14, col, 10, 6); limb([u + 0.05, 0.44, n], [u + 0.1, 0.56, n], 0.03, 0.07, col, 7); }, { keep: 0.6, hard: 0.7, col }); }
    { const q = at(1.4, 1.05); loose("icechest", q.x, q.y, ALONG, 0.4, 0.24, 0.5, () => { B(1.4, 1.05, 0.02, 0.78, 0.38, 0.45, [0.62, 0.05, 0.03]); B(1.4, 1.05, 0.4, 0.81, 0.07, 0.48, wt); }, { keep: 0.8, hard: 0.8, col: RED }); }
    // out by the sidewalk
    for (const [k, u, n, w, h] of [["board", -3.4, 4.3, 0.95, 0.72], ["price", 3.2, 4.1, 1.9, 0.38]]) { const q = at(u, n); loose("craw" + k, q.x, q.y, ALONG, w / 2, 0.2, h + 0.35, () => { sign(k, u, n + 0.02, 0.3, w, 0.18); for (const e of [-1, 1]) { limb([u + e * w * 0.42, 0, n + 0.06], [u + e * w * 0.42, 0.34 + h, n - 0.14], 0.02, 0.02, wood, 5); limb([u + e * w * 0.42, 0, n - 0.4], [u + e * w * 0.42, 0.34 + h, n - 0.14], 0.02, 0.02, wood, 5); } }, { keep: 0.7, hard: 0.5, col: wood }); }
  }
  const up = k => WORLD.near(C.x, C.y, 5, 1).some(c => (c.things || []).some(t => t.k === k && !t.hit));

  // ---------------------------------------------------------------- him
  const ATE = ["two pounds, gone. your lips are numb. you could run through a wall.", "you sucked the heads. everybody in the parking lot's proud of you.", "that's not red from the boil, that's a warning. you feel fast."];
  const TALK = ["\"they're small this year.\" they're small every year.", "\"it's not the season.\" he looks both ways. \"it's always the season.\"", "\"caught 'em myself.\" where? \"a ditch.\" which ditch? \"a good one.\"", "\"you want mild?\" he laughs for a while.", "\"one of 'em got out this morning. took the truck.\"", "\"don't touch your eyes.\" too late.", "\"the health inspector's a customer. was.\""];
  let guy = null, t = 0, talk = 0, n = Math.floor(Math.random() * TALK.length), puff = 0;
  const isOpen = () => env.hour > OPEN && env.hour < CLOSE && !DEMO.on && !STRESS.on, near = () => Math.hypot(camX - C.x, camY - C.y), working = () => guy && people.includes(guy) && !guy.down && !guy.off;
  function gone() { const i = people.indexOf(guy); if (i >= 0 && !guy.down) people.splice(i, 1); guy = null; }
  function buy(p, now) {
    if (!working()) { if (p.used > now || !guy && isOpen()) return ""; p.used = now + 4; return guy && guy.down ? "he can't sell you anything like that." : guy ? "he'll be back. he left the pot." : "he's closed. it still smells amazing."; }
    return PERKS.eat(p, now);
  }
  hooks.ready.push(() => { FOLK.lend("crawdad", "overall", () => C); GAME.places.push({ kind: "food", n: NAME, x: CURB.x, y: CURB.y, z: 0, r: 6.5, go: buy, what: "the crawfish", said: ATE }); });
  hooks.step.push(dt => {
    if ((t -= dt) < 0) {
      t = 0.5; const d = near(), open = isOpen(), unseen = d > 60 || NPC.hiddenSpot(SPOT.x, SPOT.y, 3);
      if (guy && (d > 260 || !people.includes(guy) && unseen && d > 60 || !open && unseen)) gone();
      if (!guy && open && d < 200) { guy = makePerson(SPOT.x, SPOT.y, { who: "crawdad", job: "stand", look: OUT, a: OUT, oils: "pot" }); guy.home = [SPOT.x, SPOT.y]; guy.was = guy.hp; people.push(guy); }      // oils.js knows how to stand somewhere, run from a car and walk back
    }
    if (!guy || near() > 70) return;
    if ((puff -= dt) < 0 && up("crawpot")) { puff = 0.16; const q = at(...POT); R3.puff({ x: q.x + rand(-0.2, 0.2), y: q.y + rand(-0.2, 0.2), z: 1.1, vx: rand(-0.1, 0.2), vy: rand(-0.1, 0.1), vz: rand(0.5, 0.9), life: rand(1.2, 2), size: 0.22, grow: 0.45, r: 0.85, g: 0.84, b: 0.82, a: 0.22 }); }
    talk -= dt; const S = GAME.S, me = Math.hypot(car.x - CURB.x, car.y - CURB.y); if (talk < 0 && me < 13 && me > 6.5 && working() && Math.hypot(car.vx, car.vy) < 9 && !S.stars && !S.dead && !S.busted && !MISSIONS.cur) { talk = 25; HUD.toast(TALK[n++ % TALK.length], 4); }
  });
  return { NAME, C, CURB, build, place, raise, spare, get guy() { return guy; } };
})();
