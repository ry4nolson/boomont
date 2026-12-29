// the delivery trucks at work, danile's and yourex's. they pull over at somebody's house, the driver hops out, throws your stuff in the yard, takes a picture of it and leaves.
// all the thinking is in rust (rust/logic/src/drop.rs): which house, where to stop, when to let go, and every box in the air. this is who gets out, how they stand, what it sounds like and what gets said.
// the jokes are on the companies, never on whoever's driving. nobody needs any of this while the game's loading, so main.js gets it once the title's up. ask for window.DROPS?. from anywhere else.
"use strict";
window.DROPS = (() => {
  const { who, number, paper } = NEAR, x = () => NEAR.rust, WIDE = 11, FAR = 150;
  // cloth is colors out of LOOKS.CLOTH and HAT. plain is the same uniform on somebody you only see through a windshield
  const FIRMS = {
    stepvan: { look: 0, cloth: { hat: 1, hatc: 12, shirt: 11, pants: 0 }, plain: { shirt: "#26324a", pants: "#17181a", hair: "#2f58a8" }, said: ["your package was delivered. they've got a picture.", "your package was handed directly to a bush.", "delivered. the picture's of somebody else's house.", "your package was left in a safe place. it's the yard.", "your package was delivered. at speed.", "we tried to deliver your package. we really didn't."] },
    yourex: { look: 1, cloth: { hat: 1, hatc: 7, shirt: 4, pants: 0 }, plain: { shirt: "#7a1f1c", pants: "#17181a", hair: "#e0a92a" }, said: ["yourex says it's on the porch. it isn't.", "signed for by \"grass\".", "sorry we missed you. we didn't miss the house.", "it's over. your stuff's in the yard.", "yourex left your things outside. you know why.", "delivered by yourex. they'd like their hoodie back."] },
  }, TYPES = Object.keys(FIRMS), COL = [0xb98a56, 0xa87a48, 0xc49a68, 0xeeece4, 0xf4f2ec, 0xc49a68];
  const BROKE = ["that was somebody's blender.", "that was one shoe.", "that was a box with a smaller box in it.", "that was somebody's anniversary.", "that said fragile.", "that was 400 straws. they ordered one."], GOT = ["you've got mail.", "delivered. to your face.", "signed for.", "it says fragile. so are you.", "that one had your name on it."], DENT = ["your car just signed for a package.", "delivered. to your hood.", "that's one way to hand it over."], MINE = ["\"HEY. that's got packages in it!\"", "\"i've got 190 more stops!\""], HEY = ["\"i don't get paid enough for this.\"", "\"leave a note. everybody else does.\""];
  const out = new Map(), names = new WeakMap(), boxes = [], pool = []; let count = 0, now = 0, late = 5, told = 0, moaned = 0, hurt = 0, n = 0, turn = Math.random() < 0.5 ? 0 : 1, reel = 0;
  const S = () => GAME.S, quiet = () => DEMO.on || STRESS.on || S().state !== "play" || S().stars || S().dead || S().busted || MISSIONS.cur, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), say = (l, s = 4) => { if (!quiet()) HUD.chat(l[n++ % l.length], s); };
  const works = v => FIRMS[v.type] && v.color === v.spec.paint && v.mode === "lane" && !v.dead && v !== car && !v.away && (v.driver || out.has(v)), scrap = p => { const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); };

  // ---------------------------------------------------------------- whoever's driving
  function hand(type) { const r = k => Math.floor(Math.random() * k), mk = LOOKS.read(LOOKS.code({ ...LOOKS.read(LOOKS.START), body: r(2) ? 3 : 1, build: 1 + r(4), skin: r(10), hair: 0, dye: r(5), eyes: 0, face: 0, top: 0, ...FIRMS[type].cloth })); return makePerson(0, 0, { mk, who: mk.who, cap: 0, speed: 2.6, hp: 40, tall: 1, wide: 1, bend: arms, carry: -1 }); }
  const plain = type => makePerson(0, 0, { ...FIRMS[type].plain, courier: 1 });
  // where both arms point, upper then lower: out to the side, up, and forward. it goes from holding a box, to back over their head, to letting go, to all the way through. the last one's taking a picture
  const POSES = [[0, [0.3, -0.8, 0.45], [-0.25, 0.12, 1]], [1, [0.28, 1, -0.2], [-0.12, 0.6, -0.8]], [1.4, [0.22, 0.45, 1], [-0.1, 0.35, 1]], [2, [0.2, -0.4, 1], [0, -0.55, 1]]], PHONE = [0, [0.12, -0.25, 1], [-0.22, 0.5, 1]];
  function arms(p, a, setQ, aim) {
    const u = p.carry; if (u === undefined || u === -1) return; let up = PHONE[1], low = PHONE[2]; if (u >= 0) { let i = 0; while (i < 2 && u > POSES[i + 1][0]) i++; const [a0, a1, a2] = POSES[i], [b0, b1, b2] = POSES[i + 1], t = clamp((u - a0) / (b0 - a0), 0, 1); up = a1.map((v, e) => lerp(v, b1[e], t)); low = a2.map((v, e) => lerp(v, b2[e], t)); }
    for (const [b, k] of [[6, 1], [11, -1]]) { aim(b + 1, k, 1, up); aim(b + 2, k, 1, low); aim(b + 3, k, 1, low); }
  }
  // the one in their hands. up is how far back it is
  function held(p) { const u = p.carry, f = lerp(0.5, -0.12, u), z = lerp(0.92, 1.98, u); return { k: "parcel", x: p.x + Math.sin(p.a) * f, y: p.y - Math.cos(p.a) * f, z: (p.z || 0) + z, a: p.a, px: 0, pr: 0, s: 0.9, col: p.box }; }

  // it's gone wrong. somebody took the truck, or hit them. they leave
  function scatter(v, why) {
    const p = out.get(v); out.delete(v); if (NEAR.who[v._n] === v) x().quit(v._n); if (!p) return; if (p.climb) DOORS.finish(p); p.bend = null; p.carry = -1; if (!people.includes(p)) return;
    if (p.down) { p.walk = 1; const q = nearestRoad(p.x, p.y, 60); if (q) Object.assign(p, { r: q.s.r, i: q.s.i, d: 1, s: 0, side: 1 }); return; } NPC.joinWalk(p); const k = Math.atan2(p.y - car.y, p.x - car.x); Object.assign(p, { flee: rand(3, 6), fx: Math.cos(k), fy: Math.sin(k) }); if (why && D(p, car) < 45) say(why);
  }
  // back behind the wheel
  function seat(v) { const p = out.get(v); out.delete(v); if (p) { scrap(p); p.climb = null; } v.driver = 1; v.who = plain(v.type); }
  // somebody bumped the truck out of the road while they were working. they get back in and find the street again
  function home(v) { const p = out.get(v); x().quit(v._n); if (p.climb || D(p, v) > 9) return p.climb && p.climb.dir > 0 ? 0 : scatter(v, HEY); p.carry = -1; DOORS.into(p, v, 1, 0.9, () => { if (out.get(v) !== p) return; seat(v); if (!NPC.rejoin(v)) v.mode = "free"; }); }
  // loud noises. they quit throwing and get back in
  function scare(X, Y, r) { for (const [v, p] of out) if (Math.hypot(p.x - X, p.y - Y) < r + 6) x().bail(v._n); }

  // ---------------------------------------------------------------- what rust asks for
  const rust = {
    houses(X, Y, far) { const l = query(X - far, Y - far, X + far, Y + far, "buildings").filter(b => b.t === 0); let k = 0; for (const b of l) k += 2 + b.p.length; const q = paper(k); k = 0; for (const b of l) { if (!names.has(b)) names.set(b, ++count); q[k] = b.p.length; q[k + 1] = names.get(b); q.set(b.p, k + 2); k += 2 + b.p.length; } return l.length; },
    tall(X, Y) { const b = buildingAt(X, Y); return b ? b.h || 4 : 0; }, floor: (X, Y, z) => Math.max(groundAt(X, Y, z).z || 0, floorAt(X, Y)),
    open(x0, y0, x1, y1) { const l = Math.hypot(x1 - x0, y1 - y0), k = Math.ceil(l); for (let i = 1; i < k; i++) if (buildingAt(lerp(x0, x1, i / k), lerp(y0, y1, i / k))) return 0; return 1; },
    hop(i, secs) {
      const v = who[i]; if (!v || out.has(v) || DOORS.tight(v, 1)) return 0; const p = hand(v.type), [X, Y] = DOORS.spot(v, 1), q = paper(4); q[0] = X; q[1] = Y; Object.assign(p, { x: X, y: Y, z: v.z || 0, a: v.a, box: COL[FIRMS[v.type].look * 3 + (n++ % 3)] });
      people.push(p); out.set(v, p); v.who = null; v.driver = 0; p.wasHp = p.hp; DOORS.out(p, v, 1, secs); return 1;
    },
    climb(i, secs) { const v = who[i], p = out.get(v); if (!p) return; p.carry = -1; DOORS.into(p, v, 1, secs, () => { if (out.get(v) === p) seat(v); }); },
    stand(i, X, Y, a, go, carry) { const p = out.get(who[i]); if (!p || p.climb) return; Object.assign(p, { x: X, y: Y, a, carry, amp: go ? 0.6 : 0, z: groundAt(X, Y, p.z || 0).z || 0 }); p.phase += tick * go * 4.6; },
    threw(i, X, Y) { SFX.swing(X, Y); const p = out.get(who[i]); if (p) p.box = COL[FIRMS[who[i].type].look * 3 + (n++ % 3)]; },
    landed(i, X, Y, first) { SFX.thud(X, Y); const v = i >= 0 && who[i]; if (first && v && FIRMS[v.type] && now > told && !quiet() && Math.hypot(X - car.x, Y - car.y) < 45) { told = now + 40; say(FIRMS[v.type].said); } },
    // proof of delivery
    picture(i) { const p = out.get(who[i]); if (!p) return; const X = p.x + Math.sin(p.a) * 0.6, Y = p.y - Math.cos(p.a) * 0.6; R3.puff({ x: X, y: Y, z: (p.z || 0) + 1.6, vx: 0, vy: 0, vz: 0, life: 0.12, size: 0.8, grow: 2, r: 4, g: 4, b: 4.4, a: 0.9 }); flash = { x: X + Math.sin(p.a) * 2, y: Y - Math.cos(p.a) * 2, t: 0.1 }; SFX.tick(); },
    smash(X, Y, i) { const v = who[i]; burst(X, Y, 0.3, (v ? v.vx : 0) * 0.4, (v ? v.vy : 0) * 0.4); SFX.bump(X, Y, 2); if (v === car && now > moaned) { moaned = now + 9; say(BROKE, 3); } },
    bonk(X, Y, z, vx, vy) {
      SFX.thud(X, Y); if (car !== player) { burst(X, Y, z, vx * 0.2, vy * 0.2); shake = Math.max(shake, 4); if (now > moaned) { moaned = now + 6; say(DENT, 3); } return; }
      GAME.hurt(player, Math.min(4, Math.max(0, player.hp - 1)), vx, vy); shake = Math.max(shake, 5); if (player.jolt === undefined && !player.brawl) { player.took = 1; player.jolt = 0; reel = 1; } if (now > moaned) { moaned = now + 6; say(GOT, 3); }
    },
  };
  let flash = null, tick = 0; const burst = (X, Y, z, vx, vy) => { for (let i = 0; i < 9; i++) { const c = i % 3 ? [0.62, 0.45, 0.28] : [0.92, 0.92, 0.9]; R3.puff({ x: X, y: Y, z, vx: vx + rand(-3, 3), vy: vy + rand(-3, 3), vz: rand(1, 4), life: rand(0.5, 1.1), size: 0.16, grow: 0.1, r: c[0], g: c[1], b: c[2], a: 0.9 }); } };

  // at every corner they go wherever there's houses, and they don't wander too far off from you
  function lined(r, i, d) { let k = 0, far = 0, X = r.p[2 * i], Y = r.p[2 * i + 1]; for (let j = i + d; j >= 0 && j < r.p.length / 2 && far < 90; j += d) { const nx = r.p[2 * j], ny = r.p[2 * j + 1], l = Math.hypot(nx - X, ny - Y), mx = (X + nx) / 2, my = (Y + ny) / 2, h = Math.max(l / 2, 10) + 24; if (l > 3) for (const b of query(mx - h, my - h, mx + h, my + h, "buildings")) if (b.t === 0 && Math.hypot(b.p[0] - mx, b.p[1] - my) < h) k++; far += l; X = nx; Y = ny; } return [k / Math.max(1, far / 30), X, Y]; }
  const rounds = o => { let best = null, most = -1e9; for (const q of o) { const small = q.r.c > 2 && q.r.c < 7 && q.r.c !== 5 && !q.r.z, [k, X, Y] = lined(q.r, q.i, q.d), v = (small ? Math.min(4, k) : -2) - Math.max(0, Math.hypot(X - car.x, Y - car.y) - 40) / 18 + Math.random() * 1.5; if (v > most) { most = v; best = q; } } return best; };
  // there's always two working whatever neighborhood you're in, one of them close, and the companies take turns. they come around a corner like any other car
  function another() {
    const fast = Math.hypot(car.vx, car.vy) > 4, ahead = (X, Y) => !fast || (X - car.x) * car.vx + (Y - car.y) * car.vy > 0, l = cars.filter(works); if (env.frozen || !(env.trafficMul ?? 1) || l.length > 5 || l.some(v => D(v, car) < 80 && ahead(v.x, v.y)) && l.filter(v => D(v, car) < 130).length > 1) return;
    const homes = query(car.x - 170, car.y - 170, car.x + 170, car.y + 170, "buildings").filter(b => b.t === 0); if (homes.filter(b => Math.hypot(b.p[0] - car.x, b.p[1] - car.y) < 130).length < 4) return; const near = query(car.x - 150, car.y - 150, car.x + 150, car.y + 150, "roads").filter(r => r.c > 2 && r.c < 7 && r.c !== 5 && !r.z); if (!near.length) return;
    for (let i = 0; i < 40; i++) {      // somewhere you can't see with houses on it, pointed your way
      const r = pick(near), at = Math.floor(Math.random() * (r.p.length / 2 - 1)), ax = r.p[2 * at], ay = r.p[2 * at + 1], bx = r.p[2 * at + 2], by = r.p[2 * at + 3], X = (ax + bx) / 2, Y = (ay + by) / 2, far = Math.hypot(X - car.x, Y - car.y);
      if (far < 50 || far > 150 || !ahead(X, Y) || !homes.some(b => Math.hypot(b.p[0] - X, b.p[1] - Y) < 32) || !NPC.hiddenSpot(X, Y, 8) || NPC.near(X, Y, 14).some(o => !o.isPed)) continue; const d = r.o || (bx - ax) * (car.x - X) + (by - ay) * (car.y - Y) > 0 ? 1 : -1, v = makeVehicle(TYPES[turn], 0, 0, 0, { mode: "lane", driver: 1, temper: Math.random() });
      NPC.send(v, r, d > 0 ? at : at + 1, d, Math.hypot(bx - ax, by - ay) / 2); if (cars.some(o => D(o, v) < 9)) { NEAR.never(v); continue; } cars.push(v); turn = 1 - turn; return v;
    }
  }

  function fetch(k) { const q = new Float64Array(x().memory.buffer, x().parcels(), k * WIDE); boxes.length = 0; for (let i = 0; i < k; i++) { const o = i * WIDE, b = pool[i] || (pool[i] = { k: "parcel", px: 0 }); b.x = q[o]; b.y = q[o + 1]; b.z = q[o + 2]; b.a = q[o + 3]; b.pr = q[o + 4]; b.s = q[o + 5]; b.col = COL[q[o + 6]]; b.vx = q[o + 7]; b.vy = q[o + 8]; b.vz = q[o + 9]; b.still = q[o + 10]; boxes.push(b); } }
  hooks.step.push(dt => {
    now += dt; tick = Math.min(dt, 0.05); if ((late -= dt) < 0) { late = 4; another(); } if (reel) { player.jolt += dt / 0.3; if (!(player.jolt < 1)) { player.jolt = undefined; reel = 0; } }
    for (const [v, p] of [...out]) {
      if (!cars.includes(v) || !people.includes(p)) { out.delete(v); scrap(p); if (cars.includes(v)) { if (NEAR.who[v._n] === v) x().quit(v._n); v.mode = v.mode === "lane" ? "free" : v.mode; } continue; } if (p.down || p.hp < p.wasHp || v === car || v.dead) { if (v.mode === "lane") { v.mode = "free"; v.sig = 0; } scatter(v, v === car ? MINE : HEY); continue; } if (v.mode !== "lane") home(v);
    }
    const l = []; for (const v of cars) if (works(v)) { if (v.driver && !(v.who && v.who.courier)) v.who = plain(v.type); if (!v.way && v.route) { v.way = rounds; NPC.reroute(v); } if (D(v, car) < FAR && v._n !== undefined && v.route) l.push(v._n, FIRMS[v.type].look); }
    paper(l.length).set(l); fetch(x().deliver(l.length / 2, Math.min(dt, 0.05), quiet() ? 0 : 1, car === player ? 1.85 : car.spec.ht)); for (const b of boxes) env.loose.push(b); for (const p of out.values()) if (p.carry >= 0 && p.carry <= 1 && !p.climb) env.loose.push(held(p));
    if (flash && (flash.t -= dt) < 0) flash = null;
  });
  hooks.frame.push(() => { if (flash) R3.light(flash.x, flash.y, 9, 3, 3, 3.4); });
  GAME.on.enter.push(v => { if (out.has(v)) { GAME.crime(0.5); scatter(v, MINE); } });
  return { FIRMS, rust, out, boxes, scare, another, scatter, works, errand: v => x().errand(v._n), hurry: v => x().hurry(v._n), sweep: () => x().sweep() };
})();
