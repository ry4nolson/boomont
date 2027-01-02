// everybody who walks in or out of HELL catches fire at the door. ryan's idea. nobody gets hurt, nobody says a word about it, it's just what it's like shopping there.
// npc.js walks them through (`thru`) and puts the store's name on the door. nothing needs this while the game's loading, so main.js gets it once the title's up
"use strict";
window.BURST = (() => {
  const lit = new Map(), FAR = 90, AFTER = 1.1, MOST = 6, r = (a, b) => a + Math.random() * (b - a); let n = 0, next = 3; const doors = new Map();      // how far off you can still see it, how long they burn once they're outside, how many at once
  const hell = p => p.isPed && p.job === "shop" && p.thru && p.d && p.d[4] === "HELL";
  // how far they are out in front of the glass, and how far out the door starts
  function out(p) { const [x, y, u, v] = p.d, L = Math.hypot(x - u, y - v) || 1; return [((p.x - u) * (x - u) + (p.y - v) * (y - v)) / L - 0.8, L - 0.8]; }
  const flame = (x, y, z, w, up, s, life) => R3.puff({ x: x + r(-w, w), y: y + r(-w, w), z, vx: r(-0.25, 0.25), vy: r(-0.25, 0.25), vz: up, life, size: s, grow: -0.3, r: 3.2, g: r(0.5, 1.4), b: 0.08, a: 0.8, add: 1 });
  const smoke = (x, y, z, k) => { for (let i = 0; i < k; i++) R3.puff({ x: x + r(-0.25, 0.25), y: y + r(-0.25, 0.25), z: z + r(0.3, 1.7), vx: r(-0.3, 0.3), vy: r(-0.3, 0.3), vz: r(0.7, 1.4), life: r(1, 1.8), size: r(0.2, 0.35), grow: 0.7, r: 0.16, g: 0.15, b: 0.15, a: 0.45 }); };
  function whoosh(x, y, z, k) {
    for (let i = 0; i < 24; i++) flame(x, y, z + r(0.1, 1.5), 0.35, r(1.5, 3.6), r(0.45, 0.8), r(0.35, 0.7));
    const A = SFX.kit; if (A) A.play(x, y, 20, (o, t) => { A.burst(o, t, 0.5, "lowpass", 260, 1500, 0.8 * k); A.burst(o, t + 0.12, 0.7, "bandpass", 1100, 300, 0.35 * k); });
  }
  // not enough people come back out on their own. every few seconds somebody does, and then they're just somebody walking around. doors are the ones we've seen used
  function another() {
    const l = [...doors.values()].filter(d => Math.hypot(d[0] - camX, d[1] - camY) < 60); if (!l.length || people.filter(p => p.job).length > 20) return; const d = pick(l), p = makePerson(d[2], d[3], { job: "shop", v: { dead: 1 }, d, out: true, thru: true }); p.a = Math.atan2(d[0] - d[2], d[3] - d[1]); p.z = groundAt(d[0], d[1], 0).z; p.stray = 1; people.push(p);
  }
  hooks.step.push(dt => {
    if ((next -= dt) < 0) { next = r(4, 9); if (GAME.S.state === "play" && env.hour > 6 && env.hour < 22.5) another(); }
    for (const p of people) { if (p.isPed && p.job === "shop" && p.d && p.d[4] === "HELL" && !doors.has(p.d[2])) doors.set(p.d[2], p.d); if (p.stray && !p.thru) { p.stray = 0; p.job = p.v = p.d = null; p.out = false; NPC.joinWalk(p); } }
    if (lit.size < MOST) for (const p of people) if (!lit.has(p) && hell(p) && Math.hypot(p.x - camX, p.y - camY) < FAR) { const [d, D] = out(p); if (p.out ? d > 0.1 : d < D * 0.97 && d > 0) { lit.set(p, { t: AFTER, gap: 0, in: !p.out }); n++; whoosh(p.x, p.y, p.z || 0, 1); if (lit.size >= MOST) break; } }
    for (const [p, f] of lit) {
      const z = p.z || 0; if (!people.includes(p)) { lit.delete(p); if (f.in) { whoosh(p.x + (p.d ? (p.d[0] - p.d[2]) * 0.3 : 0), p.y + (p.d ? (p.d[1] - p.d[3]) * 0.3 : 0), z, 0.5); } continue; }      // they're in. one last lick of it at the glass
      if (!hell(p) && (f.t -= dt) < 0) { lit.delete(p); smoke(p.x, p.y, z, 7); continue; }
      const k = Math.min(1, f.t / 0.6); for (f.gap -= dt; f.gap < 0; f.gap += 0.016) flame(p.x, p.y, z + r(0, 1.6), 0.26, r(1.1, 2.6), r(0.3, 0.6) * k, r(0.3, 0.6)); if (Math.random() < dt * 3) smoke(p.x, p.y, z + 0.6, 1);
    }
  });
  hooks.frame.push(() => { for (const [p, f] of lit) R3.light(p.x, p.y, 5, 1.6 * Math.min(1, f.t / 0.6), 0.65 * Math.min(1, f.t / 0.6), 0.12); });
  return { lit, get n() { return n; } };
})();
