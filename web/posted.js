// fireworks are illegal in the city limits, and there's a cop parked by the road to tell you so. he's leaning out the window. they're going off right behind him and he hasn't noticed.
// he's whichever cop's always here, he's made up, and the joke's on him missing it, never on anybody real. it's only words on the screen, no recordings.
// he goes by beaumont's calendar. DAYS is when he's out there. put "7/4" on the list and he's back for the fourth, fireworks and all. main.js gets this once the title's up, after fireworks.js.
"use strict";
window.POSTED = (() => {
  const S = GAME.S, NAME = "boomont pd", D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), DAYS = ["12/31", "1/1"], PREVIEW = /[?&]fireworks\b/.test(location.search);
  const cal = new Intl.DateTimeFormat("en-US", { month: "numeric", day: "numeric", timeZone: "America/Chicago" }); let dayAt = -1, day = false;
  const open = () => { const m = Math.floor(Date.now() / 60000); if (m !== dayAt) { dayAt = m; day = PREVIEW || DAYS.includes(cal.format(Date.now())); } return day; };
  // where he parks: up on the curb, out of the lane, pointed the way traffic goes on that side. his window's on the street side, so you see him coming or going, and on a phone he's not under the buttons
  const SPOTS = [[373.3, 332.9, -0.725, "pearl clutcher"], [-1.4, -23.2, -1.593, "colder"], [-695.3, 496.8, 2.402, "mlk"], [-969.5, 904.8, -0.021, "11th hour"], [-860.9, 1180.6, -1.594, "college dropout"], [-1968.2, 230.3, 1.112, "felon"], [-2314.1, -460.9, 3.12, "downleaux"], [-3059.6, 978.6, 3.137, "minor"]].map(([x, y, a, n]) => ({ n, x, y, a, used: true }));
  const BITS = [
    ["hey. no fireworks in the city limits.", "it's been real quiet. i think it's working."],
    ["it's a $500 fine.", "haven't had to write one yet. not ONE."],
    ["if you hear any, you come get me.", "i'll be right here."],
    ["they said sit here and watch for fireworks.", "so i'm watching. this way."],
    ["whole shift and i haven't seen a single one.", "you're welcome."],
    ["that? that's thunder.", "not a cloud up there, either. weird."],
    ["that's a truck backfiring.", "that's a lot of trucks."],
    ["my ears have been ringing since yesterday.", "couldn't tell you why."],
    ["everybody keeps waving at me and pointing.", "real friendly town."],
    ["nobody in this town would break the law.", "i'd have seen it."],
    ["you don't have any in the car, do you?", "good. tell your friends."],
    ["you smell that?", "somebody's grilling."],
  ];

  // ---------------------------------------------------------------- how he hangs out the window. x is out his side, y's up, z is ahead. w is how he'd sit if he was normal (seats.js)
  let v = null, spot = null, talk = null, rest = 0, lookT = 0, jump = 0, lx = 0, ly = 0, next = 0, bag = [], eye = 1.2; const q = new Float32Array(96);
  function lean(w) {
    const t = U.uT.value, say = talk ? 1 : 0, sway = Math.sin(t * 1.3) * 0.02, put = (b, x, y, z, k) => { const l = 1 / Math.hypot(x, y, z, k); q[b * 4] = x * l; q[b * 4 + 1] = y * l; q[b * 4 + 2] = z * l; q[b * 4 + 3] = k * l; }; q.set(w.q.subarray(0, 96));
    const body = (b, out, yaw, nod = 0) => { const a = Math.sin(-out / 2), c = Math.cos(out / 2), s = Math.sin(yaw / 2), e = Math.cos(yaw / 2), X = -a * s, Y = c * s, Z = a * e, K = c * e, n = Math.sin(nod / 2), m = Math.cos(nod / 2); put(b, X * m + K * n, Y * m + Z * n, Z * m - Y * n, K * m - X * n); };      // over to his side, then turned, then the chin
    body(0, 0.35, 0.15); body(1, 0.6, 0.3); body(2, 0.8 + sway, 0.5); for (const b of [3, 6, 11]) body(b, 0.85 + sway, 0.7); body(4, 0.5, 0.9); body(5, 0.2 + sway, eye, say * Math.sin(t * 5.3) * 0.07);
    const aim = (b, k, x, y, z) => { const l = Math.hypot(x, y, z); x *= k / l; y *= k / l; z *= k / l; put(b, 0, -z, y, 1 + x); }, s = Math.sin(t * 3.1) * say, c = Math.sin(t * 4.3 + 1) * say;      // aim turns an arm from straight out to wherever. k is which arm
    aim(7, 1, 0.35, -0.6, 0.6); if (talk) { aim(8, 1, 0.75 + s * 0.15, 0.35 + c * 0.25, 0.6); for (const b of [9, 10]) aim(b, 1, 0.8 + s * 0.2, 0.5 + c * 0.3, 0.35); } else { aim(8, 1, -0.05, 0.12, 1); for (const b of [9, 10]) aim(b, 1, -0.05, -0.1, 1); }
    aim(12, -1, 0.3, -0.45, 0.8); aim(13, -1, 0.95, 0.1, 0.2); for (const b of [14, 15]) aim(b, -1, 0.9, -0.25, 0.2);
    return { ...w, q, hip: [w.hip[0] - 0.24, w.hip[1] + 0.2, w.hip[2]], door: w.door + 1 };
  }

  // ---------------------------------------------------------------- him being there
  const scrap = () => { const i = cars.indexOf(v); if (i >= 0 && v !== car) cars.splice(i, 1); v = spot = talk = null; };
  function park(s) {
    for (let i = cars.length - 1; i >= 0; i--) if (D(cars[i], s) < 6) { if (cars[i] === car || cars[i].keep) return; cars.splice(i, 1); }
    const who = Object.assign(makePerson(s.x, s.y), { who: "cop", cop: 1, tall: 1.03, wide: 1, out: lean }), c = makeVehicle("cop", s.x, s.y, s.a, { parked: s, driver: 1, sat: 1, lock: 0, siren: 1, hush: 1, posted: 1, who }); if (BUMP.hits(c, c.x, c.y, c.a)) return; cars.push(c); v = c; spot = s; rest = talk = 0; next = 0.3;
  }
  // on the other side of him from you, where you can't miss it
  function behind(kind) {
    const l = D(v, car) || 1, rx = Math.cos(v.a), ry = Math.sin(v.a), ux = (v.x - car.x) / l, uy = (v.y - car.y) / l; for (let i = 0; i < 8; i++) { const near = kind !== "rocket" && kind !== "box", f = near ? rand(8, 14) : rand(13, 30), r = near ? rand(1, 7) : rand(0, 13), x = v.x + ux * f + rx * (r + 2), y = v.y + uy * f + ry * (r + 2); if (buildingAt(x, y) || inWater(x, y) || Math.hypot(x - car.x, y - car.y) < 9) continue; FIREWORKS.light(kind, [x, y, groundAt(x, y, 0).z]); return true; } return false;
  }
  hooks.step.push(dt => {
    jump = Math.hypot(camX - lx, camY - ly) > 80 ? 0.5 : jump - dt; lx = camX; ly = camY; if (DEMO.on || STRESS.on) { if (v) scrap(); return; }
    if (v && (v === car || !v.driver || v.dead)) { v.posted = v.hush = 0; v = spot = talk = null; rest = 90; } else if (v && !cars.includes(v)) v = spot = talk = null;      // you took his car, or worse. or you left, and it got cleaned up
    if ((lookT -= dt) < 0 || jump > 0) {
      lookT = 0.5; const me = { x: camX, y: camY }, s = SPOTS.reduce((a, b) => D(b, me) < D(a, me) ? b : a), ok = p => jump > 0 || NPC.farSpot(p.x, p.y, 4), out = open() && !(env.flood > 0.15);
      if (v && ((!out || MISSIONS.cur) && ok(v) || spot !== s && D(v, me) > 150 || D(v, me) > 300)) scrap(); if (!v && out && !MISSIONS.cur && !(rest > 20) && D(s, me) < 260 && ok(s)) park(s);
    }
    rest -= dt; if (!v) return; const d = D(v, car), busy = S.stars || S.dead || S.busted || MISSIONS.cur || env.cine || GAME.shop || S.state !== "play";
    { const a = Math.atan2(car.x - v.x, v.y - car.y), to = clamp(-angDiff(a, v.a), 0.2, 2.3); eye += ((d < 45 ? to : 1.2) - eye) * Math.min(1, dt * 4); }      // he looks at you, and only at you
    if (d < 120 && !env.cine && (next -= dt) < 0) { next = d < 60 ? rand(0.9, 2) : rand(2, 4); behind(pick(["rocket", "rocket", "rocket", "box", "candle", "fountain", "crackers"])); }
    if (busy) { talk = null; return; }
    if (!talk) { if (d < 34 && rest <= 0 && !POPS.few()) { if (!bag.length) { bag = BITS.slice(1).map(b => [Math.random(), b]).sort((a, b) => a[0] - b[0]).map(b => b[1]); if (!park.met) bag.push(BITS[0]); park.met = 1; } talk = { l: bag.pop(), i: 0, t: 0 }; } else return; }
    if (d > 48) { talk = null; rest = 6; return; } if (HUD.cut && talk.i && talk.t > 0) { talk.i--; talk.t = 0; } if ((talk.t -= dt) > 0) return; if (talk.i >= talk.l.length) { talk = null; rest = 9; return; }
    const w = talk.l[talk.i], long = 1.7 + w.length * 0.045; if (HUD.chat(talk.i ? `"${w}"` : `${NAME}: "${w}"`, long + 0.3)) { talk.i++; talk.t = long; if (talk.i === 1) behind("box"); }
  });
  return { NAME, DAYS, SPOTS, BITS, open, get car() { return v; }, get spot() { return spot; }, get talk() { return talk; } };
})();
