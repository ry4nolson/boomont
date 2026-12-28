// the ambulance and the fire truck. there's always one running around somewhere near you with the siren on. somebody goes down, the ambulance shows up, gets them back
// on their feet and bills them. a car burns up, engine 409 comes and hoses it. what they look like is in carkinds.js, how they get through traffic is `call` in traffic.js.
// nobody needs one while the game's loading, so main.js gets this file once the title's up. ask for window.RESCUE?. from anywhere else.
// a vehicle's `call` is 1 when it's in a hurry, `way` picks its turns, `halt` is what it's stopping for, and `hush` is lights with no noise
"use strict";
window.RESCUE = (() => {
  const KINDS = ["ambulance", "firetruck"], REACH = 95, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // where they sit when nobody needs them: the hospital, and next to the old fire station
  const HOME = [["ambulance", -983.5, -197, 0], ["ambulance", -987.5, -197, 0], ["firetruck", 342.5, 2, 0]];
  const BILL = ["back on their feet. the bill's in the mail.", "good news, they're fine. bad news, out of network.", "they fixed 'em up and ran a card.", "walked it off. still $3,800.", "they'd rather have taken an uber.", "a band-aid. $1,140.", "they asked for insurance first."],
    WET = ["the fire's out. so's everything that was in it.", "they put it out. it's not gonna buff out.", "that's one way to wash a car.", "it's out. that car's still got 48 payments."], BACK = ["\"stand back. it's $200 to watch.\"", "\"you a doctor? then back up.\""], HOSE = ["\"back up. that's hot.\"", "\"don't stand on the hose.\""], MINE = ["\"HEY. somebody needs that!\"", "\"that's not a rental!\""];
  let wait = 4, think = 0, now = 0, n = Math.floor(Math.random() * 99), turn = Math.random() < 0.5 ? 0 : 1, told = 0, hint = 0; const rigs = [], S = () => GAME.S;
  const quiet = () => DEMO.on || STRESS.on || S().state !== "play" || S().stars || S().dead || S().busted || MISSIONS.cur, off = () => DEMO.on || STRESS.on || env.frozen || !(env.trafficMul ?? 1), say = l => { if (!quiet()) HUD.chat(l[n++ % l.length], 4); }, scrap = (l, o) => { const i = l.indexOf(o); if (i >= 0) l.splice(i, 1); };
  function place(c, lists = ["autoSpots", "lotSpots"]) {
    const mine = HOME.filter(([, x, y]) => Math.floor(x / 250) === c.i && Math.floor(y / 250) === c.j); if (!mine.length) return; for (const k of lists) if (c[k]) c[k] = c[k].filter(s => !mine.some(([, x, y]) => Math.hypot(s.x - x, s.y - y) < 5.5));
    const k = lists[0]; c[k] = c[k] || []; for (const [t, x, y, a] of mine) c[k].unshift({ x, y, a, t, as: { lock: 1 }, used: false });
  }
  for (const [, x, y] of HOME.slice(1)) for (const c of WORLD.near(x, y, 5)) if (c.spots) place(c, ["spots"]);      // the game starts downtown, so that block was up before this file was

  // ---------------------------------------------------------------- finding the way there
  // once they've been by there, `way` quits caring and they just drive.
  // how far every corner around here is from that spot, worked out backwards from it. then at each corner they take whichever way's shortest
  function route(x, y, far = 520) {
    const q = nearestRoad(x, y, 45, false, 6); if (!q || !NPC.carOK(q.s.r)) return null; const s = q.s, r = s.r, T = segT(x, y, s.ax, s.ay, s.bx, s.by), L = Math.hypot(s.bx - s.ax, s.by - s.ay), cost = new Map(), piles = [], put = (k, d) => { if (d > far || (cost.get(k) ?? 1e9) <= d) return; cost.set(k, d); (piles[d >> 3] = piles[d >> 3] || []).push([k, d]); };
    put(NPC.key(s.ax, s.ay), T * L); if (!r.o) put(NPC.key(s.bx, s.by), (1 - T) * L);
    for (let i = 0; i < piles.length; i++) for (let j = 0; piles[i] && j < piles[i].length; j++) {
      const [k, d] = piles[i][j]; if (cost.get(k) < d) continue;
      for (const { r, i: e } of NPC.junction.get(k) || []) if (NPC.carOK(r)) for (const f of [e - 1, e + 1]) { if (f < 0 || f >= r.p.length / 2 || r.o && f > e) continue; const x = r.p[2 * f], y = r.p[2 * f + 1]; put(NPC.key(x, y), d + Math.hypot(x - r.p[2 * e], y - r.p[2 * e + 1])); }
    }
    const from = (r2, i, d) => { const e = i + d, x = r2.p[2 * e], y = r2.p[2 * e + 1]; if (r2 === r && Math.min(i, e) === s.i) return (d > 0 ? T : 1 - T) * L; const c = cost.get(NPC.key(x, y)); return c === undefined ? 1e9 : c + Math.hypot(x - r2.p[2 * i], y - r2.p[2 * i + 1]); };
    let past = 0; return { from, get past() { return past; }, x: lerp(s.ax, s.bx, T), y: lerp(s.ay, s.by, T), way: (o, l) => { if (past || l.r === r && l.i + Math.min(l.d, 0) === s.i) { past = 1; return null; } let b = null, bd = 1e8; for (const q of o) { const d = from(q.r, q.i, q.d); if (d < bd) { bd = d; b = q; } } return b; } };
  }

  // ---------------------------------------------------------------- who works on it
  const CREW = { ambulance: { body: 3, hat: 0, hatc: 0, shirt: 11, pants: 0 }, firetruck: { body: 4, hat: 2, hatc: 4, shirt: 17, pants: 17 } };
  function hand(kind) { const r = k => Math.floor(Math.random() * k), mk = LOOKS.read(LOOKS.code({ ...LOOKS.read(LOOKS.START), build: 2 + r(3), skin: r(10), hair: 0, dye: r(5), eyes: 0, face: Math.random() < 0.3 ? 3 : 0, top: 0, ...CREW[kind] })); return makePerson(0, 0, { mk, who: mk.who, cap: 0, speed: 2.6, hp: 60, tall: 1, wide: 1 }); }

  // whoever's driving. you only ever see a sleeve, and a dressed up one costs a bunch of draw calls
  const plain = kind => makePerson(0, 0, { shirt: kind === "ambulance" ? "#26324a" : "#b59a6c" });

  // ---------------------------------------------------------------- sending one out
  // somewhere you can't see, already on its way. to is a route() from above
  function send(kind, to, near = 80, most = 230, soon = 0) {
    const at = [], b = most; for (const r of query(car.x - b, car.y - b, car.x + b, car.y + b, "roads")) if (r.c > 1 && r.c < 7 && r.c !== 5 && !r.z) for (let i = 0; i + 3 < r.p.length; i += 2) {
      const x = (r.p[i] + r.p[i + 2]) / 2, y = (r.p[i + 1] + r.p[i + 3]) / 2, L = Math.hypot(r.p[i + 2] - r.p[i], r.p[i + 3] - r.p[i + 1]), far = Math.hypot(x - car.x, y - car.y); if (far < near || far > most || L < 9) continue; const u = to.from(r, i / 2, 1), v = r.o ? 1e9 : to.from(r, i / 2 + 1, -1), left = Math.min(u, v) - L / 2; if (left > 60 && left < 480) at.push({ left, r, i: u <= v ? i / 2 : i / 2 + 1, d: u <= v ? 1 : -1, x, y, L });
    }
    if (soon) at.sort((a, b) => a.left - b.left); for (let t = 0; t < 30 && at.length; t++) {
      const [q] = at.splice(Math.floor(Math.random() * (soon ? Math.min(4, at.length) : at.length)), 1); if (!NPC.hiddenSpot(q.x, q.y, 10) || NPC.near(q.x, q.y, 14).some(o => !o.isPed && o.mode === "lane")) continue;
      const a = makeVehicle(kind, 0, 0, 0, { mode: "lane", driver: 1, temper: 0.6, siren: 1, call: 1, lock: 0, way: to.way, who: plain(kind) }); NPC.send(a, q.r, q.i, q.d, q.L / 2); if (NPC.near(a.x, a.y, 14).some(o => !o.isPed && (o.mode === "lane" ? D(o, a) < 12 : BUMP.gap ? BUMP.gap(a, o) < 0.3 : D(o, a) < 5))) continue; cars.push(a); const g = { v: a, kind, state: "roll", to, t: 0 }; rigs.push(g); return g;
    }
    return null;
  }
  const near = (l, f) => { let b = null, bd = REACH; for (const o of l) { const d = D(o, car); if (d < bd && (o.z || 0) < 1 && f(o) && nearestRoad(o.x, o.y, 24, false, 6)) { b = o; bd = d; } } return b; };
  // somebody regular, laid out in the street. people with a spot of their own in town come back by themselves
  const hurt = p => p.down && !p.billed && (p.downT || 0) > 1.5 && (p.walk || ["shop", "mow", "stand"].includes(p.job)) && !(p.cop || p.brawl || p.oils || p.crew || p.away || p.mission || p.gig || p.alien || p.sunk > 0.3);
  const burnt = v => v.dead && !v.hosed && !v.away && !v.sinking && !v.spec.bike && !v.gone && v.smolder > 1;
  function answer(kind, who) {
    const to = route(who.x, who.y); if (!to) { who.billed = who.hosed = 1; return; } let g = rigs.find(g => g.kind === kind && g.state === "roll" && g.v.mode === "lane" && D(g.v, who) < 220 && D(g.v, who) > 35);
    if (g) { g.v.way = to.way; g.to = to; NPC.reroute(g.v); } else g = send(kind, to, 70, 230, 1); if (!g) { who.tries = (who.tries || 0) + 1; if (who.tries > 14) who.billed = who.hosed = 1; return; }
    g.state = "go"; g.who = who; g.t = 0; g.v.halt = { x: who.x, y: who.y, back: kind === "ambulance" ? 6.5 : 11 }; g.v.siren = g.v.call = 1;
  }
  function look() {
    if (off()) return; const busy = k => rigs.some(g => g.kind === k && g.state !== "roll");
    if (!busy("ambulance")) { const p = near(people, hurt); if (p) return answer("ambulance", p); } if (!busy("firetruck")) { const v = near(cars, burnt); if (v) return answer("firetruck", v); }
    // nobody needs anything. one goes by anyway, right past you, then off to wherever
    if (quiet() || rigs.length > 2 || rigs.some(g => D(g.v, car) < (g.to.past ? 40 : 260))) { wait = Math.max(wait, 5); return; } if (wait > 0) return; const a = Math.hypot(car.vx, car.vy) > 6 ? 3 : 0, to = route(car.x + car.vx * a, car.y + car.vy * a); if (to && send(KINDS[turn], to, 90)) { turn = 1 - turn; wait = rand(3, 12); } else wait = 1.5;
  }

  // ---------------------------------------------------------------- when they get there
  const by = (v, f, s) => { const x = Math.sin(v.a), y = -Math.cos(v.a); return { x: v.x + x * f - y * s, y: v.y + y * f + x * s }; }, door = (g, k) => by(g.v, g.v.len * (g.kind === "ambulance" ? 0.22 : 0.33), (g.v.wid / 2 + 0.45) * k);
  // one step of walking. true when they're there
  function go(p, q, dt, sp = 2.6) {
    const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d < 0.2) { p.amp = 0; return true; } const s = Math.min(d, sp * dt); p.x += dx / d * s; p.y += dy / d * s; p.a += angDiff(Math.atan2(dx, -dy), p.a) * Math.min(1, dt * 8); p.phase += dt * sp * 4.6; p.amp = 0.6; p.z = groundAt(p.x, p.y, p.z || 0).z || 0;
    if (BUMP.around(p, q.x, q.y, sp, dt)) p.jam = (p.jam || 0) + dt; if (p.jam > 5) { p.jam = 0; p.amp = 0; return true; } return false;
  }
  const face = (p, q, dt) => { p.amp = 0; p.a += angDiff(Math.atan2(q.x - p.x, -(q.y - p.y)), p.a) * Math.min(1, dt * 8); };
  // both hands out in front, on the hose
  const holding = (p, a, setQ, aim) => { if (!p.spray) return; for (const [b, k] of [[6, 1], [11, -1]]) { aim(b + 1, k, 1, [0.3, -0.8, 0.45]); aim(b + 2, k, 1, [k > 0 ? -0.1 : -0.35, 0.05, 1]); aim(b + 3, k, 1, [-0.12, 0.05, 1]); } };
  function arrive(g) {
    const v = g.v; Object.assign(v, { mode: "free", vx: 0, vy: 0, v: 0, av: 0, keep: 1, hush: 1, halt: null, way: null, call: 0, driver: 0, brake: 0, sig: 0, wheel: 0 }); g.state = "work"; g.step = "walk"; g.t = 0; g.told = 0; SFX.door(v.x, v.y); g.crew = [hand(g.kind), hand(g.kind)]; v.who = null;
    g.crew.forEach((p, i) => { Object.assign(p, door(g, i ? 1 : -1), { z: v.z || 0, a: v.a, hidden: 0, down: 0, rig: 1, bend: g.kind === "firetruck" ? holding : null, spray: 0, dug: 0, jam: 0, home: 0 }); people.push(p); });
    const w = g.who, l = D(v, w) || 1, ux = (v.x - w.x) / l, uy = (v.y - w.y) / l; g.at = g.kind === "ambulance" ? [{ x: w.x + Math.cos(w.a) * 0.75, y: w.y + Math.sin(w.a) * 0.75 }, { x: w.x - Math.cos(w.a) * 0.75, y: w.y - Math.sin(w.a) * 0.75 }] : [{ x: w.x + ux * 5.6, y: w.y + uy * 5.6 }, { x: w.x + ux * 6.9 - uy * 0.5, y: w.y + uy * 6.9 + ux * 0.5 }];
  }
  // the water, and what comes off a hot car when it lands
  function water(p, w, dt) {
    const l = D(p, w) || 1, ux = (w.x - p.x) / l, uy = (w.y - p.y) / l; for (let k = dt * 110; k > Math.random(); k--) { const t = 0.42, s = (l - 0.9) / t; R3.puff({ x: p.x + ux * 0.8, y: p.y + uy * 0.8, z: (p.z || 0) + 1.2, vx: ux * s + rand(-0.7, 0.7), vy: uy * s + rand(-0.7, 0.7), vz: rand(-0.6, 0.9), life: t, size: 0.12, grow: 0.6, r: 0.8, g: 0.88, b: 0.96, a: 0.65 }); }
    if (Math.random() < dt * 16) R3.puff({ x: w.x + rand(-1.2, 1.2), y: w.y + rand(-1.2, 1.2), z: (w.z || 0) + 1, vx: rand(-0.3, 0.6), vy: rand(-0.3, 0.3), vz: rand(1.2, 2.2), life: rand(1.2, 2.2), size: 0.5, grow: 1.1, r: 0.86, g: 0.87, b: 0.88, a: 0.3 });
  }
  function up(p) {      // and they're fine
    Object.assign(p, { down: 0, downT: 0, hp: 25, billed: 1, job: 0, push: null, woozy: 0, flee: 0, v: null }); p.walk = 0; people.includes(p) && NPC.joinWalk(p); if (!p.walk) p.walk = 0; p.walk && (p.wait = 0);
  }
  function work(g, dt) {
    const w = g.who, [a, b] = g.crew; g.t += dt; if (g.crew.some(p => p.down) || !cars.includes(g.v) || g.v.dead || g.v === car) return scatter(g);
    if (D(g.v, player) < 14 && !g.told && g.step !== "back" && car === player && D(player, w) < 5) { g.told = 1; say(g.kind === "ambulance" ? BACK : HOSE); }
    if (g.step === "walk") { const ok = g.crew.map((p, i) => go(p, g.at[i], dt) && (face(p, w, dt), true)); if (ok[0] && ok[1] || g.t > 14) { g.step = "do"; g.t = 0; } }
    else if (g.step === "do") {
      for (const p of g.crew) { face(p, w, dt); if (g.kind === "ambulance") p.dug = 1; else p.spray = 1; } if (g.kind === "firetruck") water(a, w, dt); if (g.t < (g.kind === "ambulance" ? 5 : 8)) return;
      for (const p of g.crew) p.dug = p.spray = 0; if (g.kind === "ambulance") { if (people.includes(w) && w.down) { up(w); if (D(w, car) < 60) say(BILL); } } else { w.hosed = 1; w.smolder = 0; if (D(w, car) < 60) say(WET); } g.step = "back"; g.t = 0;
    } else {
      for (const [i, p] of g.crew.entries()) if (!p.home && (go(p, door(g, i ? 1 : -1), dt, g.run ? 4.6 : 2.6) || g.t > 16)) { p.home = 1; p.rig = 0; p.bend = null; scrap(people, p); SFX.door(g.v.x, g.v.y); } if (!a.home || !b.home) return;
      Object.assign(g.v, { keep: 0, hush: 0, driver: 1, who: plain(g.kind), siren: g.kind === "ambulance" ? 1 : 0, call: g.kind === "ambulance" ? 1 : 0 }); g.state = "roll"; g.who = g.crew = null; if (!NPC.rejoin(g.v)) g.v.mode = "free"; wait = rand(10, 20);
    }
  }
  // it's gone wrong. somebody took their ride, or shot one of them
  function scatter(g) { for (const p of g.crew || []) { p.rig = p.dug = p.spray = 0; p.bend = null; if (p.down || p.home) { p.walk = 1; p.billed = 1; const q = nearestRoad(p.x, p.y, 60); if (q) Object.assign(p, { r: q.s.r, i: q.s.i, d: 1, s: 0, side: 1 }); continue; } NPC.joinWalk(p); const k = Math.atan2(p.y - car.y, p.x - car.x); Object.assign(p, { flee: rand(3, 6), fx: Math.cos(k), fy: Math.sin(k) }); } g.crew = null; drop(g); }
  function drop(g) { scrap(rigs, g); const v = g.v; v.call = 0; v.way = v.halt = null; v.hush = 0; if (v !== car && !v.driver && cars.includes(v)) { v.keep = 0; v.siren = 0; } if (v.dead || !cars.includes(v)) v.siren = 0; }
  function scare(x, y, r) { for (const g of rigs) if (g.state === "work" && g.step !== "back" && Math.hypot(g.v.x - x, g.v.y - y) < r + 6) { for (const p of g.crew) p.dug = p.spray = 0; g.step = "back"; g.run = 1; g.t = 0; g.who.billed = g.who.hosed = 1; } }

  hooks.step.push(dt => {
    now += dt; wait -= dt; for (const g of [...rigs]) {
      const v = g.v; if (g.state === "work") { work(g, dt); continue; } if (!cars.includes(v) || v.dead || v === car || !v.driver) { drop(g); continue; } g.t += dt;
      if (g.state === "go") {
        const w = g.who, d = D(v, w), gone = g.kind === "ambulance" ? !w.down || !people.includes(w) : !cars.includes(w); if (gone || g.t > 110) { w.billed = w.hosed = 1; g.state = "roll"; g.who = null; v.halt = v.way = null; continue; } if (g.kind === "firetruck") w.smolder = Math.max(w.smolder, 15);
        g.still = v.mode === "lane" && v.v < 0.3 && d < 30 ? (g.still || 0) + dt : 0; if (g.still > 0.7) { g.still = 0; arrive(g); }
      }
    }
    if ((think -= dt) < 0) { think = 0.5; look(); }
  });
  GAME.on.enter.push(v => {
    if (!KINDS.includes(v.type) || v.away) return; const g = rigs.find(g => g.v === v); if (g) { if (g.crew) { GAME.crime(1.1); say(MINE); } g.crew ? scatter(g) : drop(g); } v.call = 0; v.way = v.halt = null; v.hush = 0; v.keep = 0;
    if (v.type === "ambulance" && !v.used && player.hp < 100) { v.used = 1; player.hp = Math.min(100, player.hp + 40); HUD.toast("there's stuff in the back. you feel better.", 3); }
    else if (hint < 2 && !quiet()) { hint++; HUD.chat(`${touch.on ? "the horn button" : pad.on ? "the horn" : "h"} runs the siren. people move.`, 4); }
  });
  return { KINDS, HOME, place, route, send, scare, look, rigs, answer, get wait() { return wait; }, set wait(t) { wait = t; } };
})();
