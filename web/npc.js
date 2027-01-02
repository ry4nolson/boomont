// traffic and pedestrians on the real road graph. how the cars drive is in traffic.js. people walk the sidewalks, cross with the light, run when it goes bad, and drive the
// cars you take from them. nobody pops in or out while you can see it.
"use strict";
const cars = [], people = [];                             // every vehicle and every person, the player included
window.cars = cars; env.people = people;
let vehId = 0;
const SHIRTS = ["#8a4238", "#3f5676", "#a98f4e", "#4a6353", "#d8d6d0", "#1f2022", "#5d5068", "#9c6b46", "#6d8b9c", "#8f8f8f", "#5b2330", "#e9e2cf", "#d8d6d0", "#2a3038", "#6b6a62"];
const PANTS = ["#1f2633", "#2c2a28", "#3b4a63", "#5a4a38", "#7c7466", "#17181a", "#4a5240"];
const SKINS = ["#e3b592", "#b97f52", "#7d4a22", "#d19a62", "#4f3120", "#f0cdb0"], HAIRS = ["#17120e", "#2f2015", "#5a3a1e", "#8a6a3a", "#6f6f6f", "#a3401f", "#1d3a5c"];

function makeVehicle(type, x, y, a, o = {}) {
  const spec = VEH[type], r = Math.random;
  return Object.assign({ id: ++vehId, type, spec, x, y, z: 0, a, vx: 0, vy: 0, av: 0, len: spec.len, wid: spec.wid, ht: spec.ht, hp: spec.hp, color: spec.paint || pick(spec.paints || (spec.bike ? BIKE_PAINTS : PAINTS)), mode: "free", driver: 0, steer: 0, brake: 0, roll: 0, pitch: 0, lock: r() < 0.3 }, o);
}
function makePerson(x, y, o = {}) {
  const cap = Math.random() < 0.28 ? pick(["#a8322a", "#23395c", "#d9d4c4", "#c9b27c", "#2c2f33", "#c56a24"]) : null, big = Math.random();
  return Object.assign({ tall: 0.93 + Math.random() * 0.15, wide: big < 0.35 ? 1.18 + Math.random() * 0.25 : 0.94 + Math.random() * 0.16, isPed: true, x, y, z: 0, a: 0, vx: 0, vy: 0, len: 0.5, hp: 30, phase: Math.random() * 6, amp: 0, pose: 0, gun: 0, shirt: pick(SHIRTS), pants: pick(PANTS), skin: pick(SKINS), hair: cap || pick(HAIRS), speed: 1.2 + Math.random() * 0.6, wait: 0 }, o);
}

const NPC = (() => {
  const GREEN = 14, YELLOW = 3, ALLRED = 1.5, CYCLE = 2 * (GREEN + YELLOW + ALLRED);
  const TYPES = Object.keys(VEH).filter(t => VEH[t].w), TW = TYPES.reduce((s, t) => s + VEH[t].w, 0);
  const pickType = () => { let t = Math.random() * TW; for (const k of TYPES) if ((t -= VEH[k].w) <= 0) return k; return "sedan"; };
  // everything that isn't a car, by what kind of road it is: how much of traffic is a motorcycle, then how much is something small and slow. the small stuff's mostly in the neighborhoods, never on the highway
  const ODD = [[0.2, 0], [0.24, 0], [0.24, 0.05], [0.24, 0.08], [0.24, 0.13], [0.12, 0], [0.16, 0.24]], SMALL = ["scooter", "scooter", "scooter", "minibike", "minibike", "earlybird", "earlybird", "creek", "creek"];
  const oddOne = r => { const t = Math.random(), [m, s] = ODD[r.c] || [0, 0]; return t < m ? Math.random() < 0.5 ? "possum" : "badidea" : t < m + s && !r.z ? pick(SMALL) : null; };
  // slabs. the main streets and the bigger neighborhood ones, never the highway
  const SLABS = 0.045, cruiser = r => !r.z && r.c >= 2 && r.c <= 4 && Math.random() < SLABS ? "slab" : null;
  let trafficMax = 46, pedMax = 34, busy = 0.5;

  // ---------------------------------------------------------------- road graph and controls
  const junction = new Map(), control = new Map(), minClass = new Map();   // all keyed "x,y"
  const key = (x, y) => x + "," + y;
  const px = (r, i) => r.p[2 * i], py = (r, i) => r.p[2 * i + 1], lastIdx = r => r.p.length / 2 - 1;
  const carOK = r => r.c <= 6 && !r.dirt, pedOK = r => !r.dirt && r.c >= 2 && r.c <= 9 && r.c !== 5 && r.c !== 8 && !r.z;
  let clock = 0, ctrls = [];
  function learn(m) {      // m is boomont, or a town that just showed up
    for (const r of m.roads) { if (r.c > 9) continue; for (let i = 0; i < r.p.length; i += 2) { const k = key(r.p[i], r.p[i + 1]); let a = junction.get(k); if (!a) junction.set(k, a = []); a.push({ r, i: i / 2 }); if (r.c <= 6) minClass.set(k, Math.min(minClass.get(k) ?? 9, r.c)); } DRIVE.connect(r); }
    ctrls = MAP.ctrls || []; ctrls.forEach((c, i) => { c.off = (i * 7.3) % CYCLE; }); for (const c of ctrls) if (c.vs !== undefined) { c.off = ctrls[c.vs].off + CYCLE / 2; c.dumb = ctrls[c.vs].dumb = 1; c.main = axisOf(ctrls.indexOf(c), ctrls[c.vs].x - c.x, ctrls[c.vs].y - c.y); }      // the stupid one. green here means red up there
    const put = (x, y, c) => { control.set(key(x, y), c); DRIVE.control(x, y, c); }; for (const [x, y, c] of m.signals || []) put(x, y, { sig: c });
    for (const [x, y] of m.stops || []) if (!control.has(key(x, y))) put(x, y, { stop: 1 });
    for (const [x, y] of m.crossings || []) if (!control.has(key(x, y))) put(x, y, { cross: 1 });
  }
  hooks.ready.push(() => learn(MAP)); hooks.arrive.push(learn);
  hooks.leave.push(m => {
    const gone = new Set(m.roads); for (const l of [m.signals, m.stops, m.crossings]) for (const [x, y] of l) { control.delete(key(x, y)); DRIVE.control(x, y); } DRIVE.forget(m.roads);
    for (const r of m.roads) for (let i = 0; i < r.p.length; i += 2) { const k = key(r.p[i], r.p[i + 1]), l = (junction.get(k) || []).filter(q => !gone.has(q.r)); minClass.delete(k); if (!l.length) { junction.delete(k); continue; } junction.set(k, l); for (const { r } of l) if (r.c <= 6) minClass.set(k, Math.min(minClass.get(k) ?? 9, r.c)); }
  });
  function axisOf(c, dx, dy) { const d = Math.abs(((Math.atan2(dy, dx) - ctrls[c].a) % Math.PI + Math.PI) % Math.PI); return d < Math.PI / 4 || d > Math.PI * 3 / 4 ? 0 : 1; }
  window.signalState = (c, axis) => { if (ctrls[c].dumb && TRAINS.soon) return ctrls[c].main === axis ? "g" : "r";      // there's a train coming? then the first light's green, the second one's red, and good luck
    let t = (clock + ctrls[c].off) % CYCLE; if (axis) t = (t + CYCLE / 2) % CYCLE; return t < GREEN ? "g" : t < GREEN + YELLOW ? "y" : "r"; };
  function segDir(r, i, dir) { const dx = px(r, i + dir) - px(r, i), dy = py(r, i + dir) - py(r, i), L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L, L]; }
  // where to go from vertex i of road r, arriving with heading (hx, hy)
  function options(r, i, hx, hy, ok, car) {
    const opts = [];
    for (const { r: r2, i: i2 } of junction.get(key(px(r, i), py(r, i))) || [{ r, i }]) {
      if (!ok(r2)) continue;
      for (const d of [1, -1]) {
        if (d === 1 && i2 >= lastIdx(r2)) continue; if (d === -1 && (i2 <= 0 || (r2.o && car))) continue;
        const [dx, dy] = segDir(r2, i2, d), dot = dx * hx + dy * hy; if (dot < -0.9) continue;       // no u-turns
        let w = car ? Math.pow(dot + 1.15, 3) : (dot > 0.5 ? 2 : 1); if (car && r2.c > r.c + 1) w *= 0.3;
        opts.push({ r: r2, i: i2, d, w, dx, dy });
      }
    }
    return opts;
  }
  function nextStep(r, i, hx, hy, ok, car) { const o = options(r, i, hx, hy, ok, car); if (!o.length) return null; let t = Math.random() * o.reduce((a, q) => a + q.w, 0); for (const q of o) if ((t -= q.w) <= 0) return q; return o[o.length - 1]; }

  // ---------------------------------------------------------------- what can be seen
  // can the camera really see this spot? m is how many meters outside the picture still count, h is how high off the ground to look.
  // buildings in the way count. the checks in tools/ have no camera, so they go by the box below
  let eyeN = -1; const sides = [], EYE = [0, 0, 0];
  function aimEye() {
    const c = R3.camera, n = R3.renderer.info.render.frame; if (n === eyeN) return; eyeN = n; const e = c.matrixWorld.elements, p = c.projectionMatrix.elements; EYE[0] = c.position.x; EYE[1] = c.position.y; EYE[2] = c.position.z;
    [[0, p[0], p[8], 1], [0, p[0], p[8], -1], [4, p[5], p[9], 1], [4, p[5], p[9], -1]].forEach(([i, f, o, s], k) => { const q = [0, 1, 2].map(j => s * f * e[i + j] + (s * o - 1) * e[8 + j]), L = Math.hypot(...q); sides[k] = q.map(v => v / L); });      // the four sides of the picture, pointing in
  }
  function seen(x, y, m, h = 1) {
    if (R3.camera.isCamera !== true) return inView(x, y, m); aimEye(); const dx = x - EYE[0], dh = h - EYE[1], dy = y - EYE[2]; for (const p of sides) if (dx * p[0] + dh * p[1] + dy * p[2] < -m) return false;
    const n = Math.ceil(Math.hypot(dx, dy) / 4); for (let i = 1; i < n; i++) { const t = i / n, b = buildingAt(EYE[0] + dx * t, EYE[2] + dy * t); if (b && (b.h || 5) > EYE[1] + dh * t + 1) return false; } return true;
  }
  const viewHalf = () => { if (env.camMode >= 2 || UNDER.k > 0.02) return [150, 150]; const k = env.camMode === 1 ? 1.35 : 1; return [innerWidth / 2 / scale * k, innerHeight / 2 / scale * k + (env.camMode === 1 ? 14 : 0)]; };
  function inView(x, y, m) { const [hw, hh] = viewHalf(); return Math.abs(x - camX) < hw + m && Math.abs(y - camY) < hh + m; }
  // fine to put something here, or take it away. never right next to you from down low, since you could turn around any second
  const hiddenSpot = (x, y, m) => (env.camMode >= 2 ? Math.hypot(x - camX, y - camY) > 45 : !inView(x, y, m)) && !seen(x, y, m);
  // same, for somebody who always stands in the same place. from behind the car the road ahead is always in view, so they'd wait till you'd driven past them. this far off they're a few dots tall, so nobody sees them turn up
  const farSpot = (x, y, m) => Math.hypot(x - camX, y - camY) > 120 || hiddenSpot(x, y, m);
  const ahash = new Map(), AC = 16;
  function rehash() { ahash.clear(); for (const list of [cars, people]) for (const a of list) { if (a.hidden) continue; const k = Math.floor(a.x / AC) * 7919 + Math.floor(a.y / AC); let c = ahash.get(k); if (!c) ahash.set(k, c = []); c.push(a); } }
  // near.js, the rust that says when there's nobody around, so the checks below don't have to look
  let quick = NEAR;
  function near(x, y, rad) { const out = []; for (let i = Math.floor((x - rad) / AC); i <= Math.floor((x + rad) / AC); i++) for (let j = Math.floor((y - rad) / AC); j <= Math.floor((y + rad) / AC); j++) { const c = ahash.get(i * 7919 + j); if (c) out.push(...c); } return out; }

  function trackPoint(a) {                               // sidewalk position for a person. lane is where on the walk they like to be, plus is to their right, so people coming at each other keep to their own half. a dog walks on their right, so they leave it room
    const [fx, fy, L] = segDir(a.r, a.i, a.d), t = Math.min(a.s, L), off = a.side * (a.r.w / 2 + (a.r.c >= 9 ? 0 : 1.3)) + (a.lane ??= (a.dog ? -0.35 : 0.08) + Math.random() * 0.44) * (a.r.c >= 9 ? 0.4 : 1) + (a.shift || 0);
    return [px(a.r, a.i) + fx * t - fy * off, py(a.r, a.i) + fy * t + fx * off, fx, fy, L];
  }
  const turnToward = (a, fx, fy, k) => { const da = angDiff(Math.atan2(fx, -fy), a.a); a.a += da * k; return da; };

  // ---------------------------------------------------------------- spawning
  function spawnPoint(warm, ring, close) {
    const [hw, hh] = viewHalf(), diag = close && !warm && env.camMode >= 2 ? close : Math.hypot(hw, hh), sp = Math.hypot(car.vx, car.vy); let ang = Math.random() * TAU;
    if (!warm && sp > 5 && Math.random() < 0.65) ang = Math.atan2(car.vy, car.vx) + (Math.random() - 0.5) * 1.8;
    const dist = warm ? Math.random() * (diag + ring) : diag + 12 + Math.random() * ring; return [camX + Math.cos(ang) * dist, camY + Math.sin(ang) * dist];
  }
  const CLASS_W = [6, 5, 4, 3.2, 2.6, 1.5, 1];
  function spawnCar(warm, type) {
    const most = Math.min(420, Math.hypot(...viewHalf()) + 150); let looks = 3; for (let tries = 0; tries < 8; tries++) {
      const [x0, y0] = spawnPoint(warm, env.camMode >= 2 ? 210 : 130, 120);      // from down low, a side street behind some houses is close enough
      const cand = query(x0 - 40, y0 - 40, x0 + 40, y0 + 40, "roads").filter(carOK); if (!cand.length) continue;
      let t = Math.random() * cand.reduce((s, r) => s + CLASS_W[r.c], 0), r = cand[0]; for (const c of cand) if ((t -= CLASS_W[c.c]) <= 0) { r = c; break; }
      const n = lastIdx(r); if (n < 1) continue;
      const i = Math.floor(Math.random() * n), d = r.o || Math.random() < 0.5 ? 1 : -1, a = makeVehicle(type || oddOne(r) || cruiser(r) || window.TOW?.pick(r) || pickType(), 0, 0, 0, { mode: "lane", driver: 1, temper: Math.random() }), at = d === 1 ? i : i + 1;
      if (!type && !env.frozen) DRIVE.oddball(a); DRIVE.start(a, r, at, d, Math.random() * segDir(r, at, d)[2]); const { x, y } = a;
      if ((!warm && (env.camMode < 2 ? inView(x, y, 8) : Math.hypot(x - camX, y - camY) < 100)) || Math.hypot(x - camX, y - camY) > most || near(x, y, 13).some(o => !o.isPed) || cars.some(o => Math.hypot(o.x - x, o.y - y) < (o.mode === "lane" || o.spec.tow ? 13 : 8)) || (warm && Math.hypot(x - car.x, y - car.y) < 14)) { NEAR.never(a); continue; }
      if (!warm && !hiddenSpot(x, y, 8)) { NEAR.never(a); if (--looks) continue; return; }      // looking takes a while, so only a few a turn
      const w = type ? null : window.TOW?.fit(a); if (w === false || w && !warm && !hiddenSpot(w.x, w.y, 9) || !w && a.spec.big && !type) { a.rig = null; NEAR.never(a); if (w) NEAR.never(w); if (--looks) continue; return; }
      cars.push(a); if (w) cars.push(w); return a;
    }
  }
  function spawnPed(warm) {
    let looks = 3; for (let tries = 0; tries < 8; tries++) {
      const [x0, y0] = spawnPoint(warm, 60);
      const cand = query(x0 - 30, y0 - 30, x0 + 30, y0 + 30, "roads").filter(r => pedOK(r) && r.c !== 7); if (!cand.length) continue;
      const r = pick(cand), n = lastIdx(r); if (n < 1 || (r.c > 6 && Math.random() * 60 > (r.bb ? r.bb[2] - r.bb[0] + r.bb[3] - r.bb[1] : 30))) continue;      // a ten foot path up to somebody's door doesn't need a crowd
      const i = Math.floor(Math.random() * n), d = Math.random() < 0.5 ? 1 : -1, a = makePerson(0, 0, { walk: 1, r, i: d === 1 ? i : i + 1, d, s: 0, side: Math.random() < 0.5 ? 1 : -1 }); if (env.hour > 6 && env.hour < 21 && Math.random() < 0.13) a.dog = { roll: Math.random() };      // the rest is in dogs.js
      a.s = Math.random() * segDir(r, a.i, a.d)[2]; const [x, y, fx, fy] = trackPoint(a); if ((!warm && inView(x, y, 6)) || Math.hypot(x - camX, y - camY) > 260 || people.some(q => Math.abs(q.x - x) < 3 && Math.abs(q.y - y) < 3)) continue;
      if (!warm && !hiddenSpot(x, y, 6)) { if (--looks) continue; return; }
      a.x = x; a.y = y; a.a = Math.atan2(fx, -fy); people.push(GUESTS.cast(a)); return;
    }
  }
  // parked cars come from the driveways and stalls the world builder laid out
  let parkT = 0, lotMax = 46;
  function spawnParked(warm) {
    const fresh = []; let n = 0; for (const c of cars) if (c.parked) n++;
    const open = []; for (const ch of WORLD.near(camX, camY, 190)) for (const s of ch.spots) { const d = Math.hypot(s.x - camX, s.y - camY); if (s.used) { if (d > 330) s.used = false; } else if (d <= 185) open.push([d, s]); }
    open.sort((a, b) => (b[1].own ? 1 : 0) - (a[1].own ? 1 : 0) || a[0] - b[0]);      // closest first, or the lot you're in sits empty while one two blocks over fills up
    for (const [d, s] of open) {
      if (n > (s.own ? 90 : s.t ? lotMax + 14 : lotMax)) continue; if (Math.hypot(s.x - car.x, s.y - car.y) < 6) continue; const hid = warm || hiddenSpot(s.x, s.y, 7); if (!hid && (env.camMode < 2 || d < 150)) continue;
      const t = s.t || (Math.random() < 0.14 ? pick(WORLD.urbanAt(s.x, s.y) < 0.9 ? ["possum", "possum", "badidea", "badidea", "scooter", "minibike", "dirtbike", "quad", "earlybird", "creek"] : ["possum", "badidea", "scooter"]) : pickType()); s.used = true; if (!s.t && (t === "truck" || t === "taxi" || t === "bus" || t === "stepvan" || VEH[t].long)) continue; const v = makeVehicle(t, s.x, s.y, s.a + (Math.random() - 0.5) * 0.07, { parked: s, lean: 0.17, ...s.as }), B = BUMP.carBox(v); if (BUMP.hits(v, v.x, v.y, v.a) || fresh.some(o => BUMP.over(B, BUMP.carBox(o)))) continue; if (!hid) v.show = 0; cars.push(v); fresh.push(v); n++;
    }
  }

  // ---------------------------------------------------------------- cars
  // how they drive is in traffic.js
  const DRIVE = TRAFFIC({ seen, rejoin: a => rejoin(a), light: (c, dx, dy) => signalState(c, axisOf(c, dx, dy)) });
  function laneCar(a, n, dt) { DRIVE.drive(a, n, dt); }
  // off a parking lot, right where parking.js says it is
  function merge(a, r, i, d, t) { DRIVE.resume(a, r, i, d, t, DRIVE.lanes(r).length - 1); a.mode = "lane"; a.hop = undefined; a.back = 0; quick.moved(a); }
  // a car that got knocked around goes back to its lane if it still can
  // going: still rolling. then it only counts if it's on the road and pointed the right way. from a stop, there has to be a clear way back to the street
  function rejoin(a, going) {
    const n = nearestRoad(a.x, a.y, going ? 14 : 24, false, 6); if (!n || !carOK(n.s.r)) return false; const s = n.s, r = s.r, dx = s.bx - s.ax, dy = s.by - s.ay, along = (Math.sin(a.a) * dx - Math.cos(a.a) * dy) / (Math.hypot(dx, dy) || 1), T = segT(a.x, a.y, s.ax, s.ay, s.bx, s.by), d = r.o || along > 0 ? 1 : -1, px = lerp(s.ax, s.bx, T), py = lerp(s.ay, s.by, T), out = Math.hypot(a.x - px, a.y - py);
    if (going ? (r.o ? along : Math.abs(along)) < 0.85 || out > r.w / 2 - a.wid / 2 : out > r.w / 2 && !clearLine([a.x, a.y], [px, py])) return false;
    a.temper ??= 0.3; const i = d === 1 ? s.i : s.i + 1, L = segDir(r, i, d)[2], t = T * L; DRIVE.resume(a, r, i, d, Math.max(0, (d < 0 ? L - t : t) - a.len * 0.28)); a.mode = "lane"; a.hop = undefined; a.back = out > r.w / 2 ? 1 : 0; quick.moved(a); return true;
  }

  // ---------------------------------------------------------------- people
  function canCross(a, dx, dy) {
    for (let c = 0; c < ctrls.length; c++) { const C = ctrls[c]; if (Math.abs(C.x - a.x) > 35 || Math.abs(C.y - a.y) > 35) continue; if (signalState(c, axisOf(c, dx, dy)) !== "g") return false; break; }
    const mx = a.x + dx / 2, my = a.y + dy / 2;
    for (const o of near(mx, my, 18)) { if (o.isPed) continue; const v = Math.hypot(o.vx, o.vy); if (v < 1) continue; const tx = mx - o.x, ty = my - o.y; if (Math.hypot(tx, ty) < 18 && (tx * o.vx + ty * o.vy) / v > -3) return false; } return true;
  }
  function scare(x, y, rad, t = 5) { BRAWL.scare(x, y, rad); CROWBAR.scare(x, y, rad); TORNADO.scare(x, y, rad); CROCKPOT.scare(x, y, rad); DRAG.scare(x, y, rad); BADISONS.scare(x, y, rad); BUTTSKIN.scare(x, y, rad); TRUCKS.scare(x, y, rad); window.RESCUE?.scare(x, y, rad); window.LINEMEN?.scare(x, y, rad); window.DROPS?.scare(x, y, rad); window.LEAGUE?.scare(x, y, rad); window.LOITER?.scare(x, y, rad); window.LUMBERWAR?.scare(x, y, rad); HOOPS.scare(x, y, rad); for (const p of people) { if ((p.crew || p.oils || p.roll) && Math.hypot(p.x - x, p.y - y) < rad) { const k = Math.atan2(p.y - y, p.x - x); p.spook = t + 1; p.fx = Math.cos(k); p.fy = Math.sin(k); } if (!p.walk || p.down) continue; const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy); if (d < rad) { const k = Math.atan2(dy, dx) + (Math.random() - 0.5); p.flee = t * (0.6 + Math.random() * 0.6); p.fx = Math.cos(k); p.fy = Math.sin(k); if (Math.random() < 0.3) SFX.scream(p); } } for (const a of cars) if (a.mode === "lane" && !a.cop && Math.hypot(a.x - x, a.y - y) < rad) { a.panic = 6; quick.moved(a); } }
  // ---- not walking through each other
  // how close two people's middles get. somebody big takes up more room
  const room = (p, o) => 0.26 * ((p.wide || 1) + (o.wide || 1)), solid = (p, o) => o !== p && o.isPed && !o.down && !o.hidden && !o.gone && !o.aboard && !o.float && Math.abs((o.z || 0) - (p.z || 0)) < 1;
  // on their way somewhere, so they're the one who moves over. everybody else is standing where somebody put them
  const loose_ = p => !p.climb && (p.walk || p.job === "shop" || p.job === "mow") && !p.down && !p.hidden && !p.float && !p.aboard && !p.thru && !(p.in > 0);
  // who's in front of them, heading (ux, uy)? sets veer, which way to step (1 is right), and slow, how much of their speed is left
  function lookOut(a, ux, uy) {
    let best = 2.8; a.veer = 0; a.slow = 1;
    const see = (x, y, r, o, dog) => {
      const dx = x - a.x, dy = y - a.y, f = dx * ux + dy * uy, l = -dx * uy + dy * ux; if (f < 0.05 || f > best || Math.abs(l) > r + 0.1) return;
      const v = o.standing || !o.walk ? 0 : (o.speed || 1.3) * (o.slow ?? 1), way = Math.sin(o.a) * ux - Math.cos(o.a) * uy, with_ = v * way; if (with_ > a.speed * 0.97 && f > r) return; best = f;      // they're pulling away
      if (way < -0.3 && v) a.veer = l < -0.25 || l < 0.25 ? 1 : -1; else if (dog || o.dog) a.veer = -1; else a.veer = Math.abs(l) > 0.12 ? (l > 0 ? -1 : 1) : (a.shift || 0) > 0.1 ? 1 : -1;      // coming at each other, both go right. from behind, whichever side's open, and never the side the dog's on
      const at = a.lane + (a.shift || 0), far = a.dog ? 0.25 : 0.95; if (!a.crossing && (a.veer > 0 ? far - at < r + l : at + 1 < r - l)) { const other = a.veer > 0 ? at + 1 > r - l : far - at > r + l; if (other) a.veer = -a.veer; }      // not enough walk left on that side, and there is on the other
      if (f < r + 0.35 && way > -0.3 && Math.abs(l) < r * 0.95) a.slow = clamp(with_ / a.speed, 0.35, 1);
    };
    for (const o of quick.knows(a) ? quick.folks(a, 3, 2.9) : near(a.x, a.y, 3)) { if (!solid(a, o)) continue; see(o.x, o.y, room(a, o), o); if (o.dog && o.dog.x !== undefined) see(o.dog.x, o.dog.y, 0.45, o, 1); }
  }
  // waiting on a light or a train. they hold their spot, and come back to it if somebody squeezes by
  function stand(a, fx, fy, dt) {
    a.stuckT = 0; if (!a.standing) a.standing = [a.x, a.y]; const dx = a.standing[0] - a.x, dy = a.standing[1] - a.y, d = Math.hypot(dx, dy); if (d > 1.5) a.standing = [a.x, a.y]; else if (d > 0.2 && !(a.crowd > 0)) { a.x += dx / d * 0.5 * dt; a.y += dy / d * 0.5 * dt; }
    a.amp *= 0.8; turnToward(a, fx, fy, 0.1);
  }
  // last thing every step, after everybody's moved: whoever's still inside somebody gets eased back out
  function apart(dt) {
    for (const p of people) {
      if (p.crowd > 0) p.crowd -= dt; if (p.squeeze > 0) p.squeeze -= dt; if (p === player || !loose_(p)) continue; let mx = 0, my = 0;
      const push = (x, y, r, share) => { let dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy); if (d >= r) return; if (d < 0.02) { const k = p.phase * 7; dx = Math.cos(k); dy = Math.sin(k); d = 1; mx += dx * r * share; my += dy * r * share; return; } const k = (r - d) * share / d; mx += dx * k; my += dy * k; };
      for (const o of quick.knows(p) ? quick.folks(p, 2.5, 0) : near(p.x, p.y, 2.5)) { if (!solid(p, o)) continue; push(o.x, o.y, room(p, o), !loose_(o) ? 1 : p.standing && !o.standing ? 0.15 : o.standing && !p.standing ? 0.85 : 0.5); if (o.dog && o.dog.x !== undefined) push(o.dog.x, o.dog.y, 0.4, 1); }
      const m = Math.hypot(mx, my); if (m < 1e-4) continue; p.crowd = 0.2; const k = Math.min(1, 2.4 * dt / m), x = p.x + mx * k, y = p.y + my * k; if (buildingAt(x, y) && !buildingAt(p.x, p.y)) continue; p.x = x; p.y = y; quick.moved(p);
    }
  }
  function run(a, dt) {
    a.flee -= dt; const sp = 4.6, nx = a.x + a.fx * sp * dt, ny = a.y + a.fy * sp * dt;
    if (buildingAt(nx, ny) || sinksAt(nx, ny, a.z || 0)) { const t = a.fx; a.fx = -a.fy; a.fy = t; } else { a.x = nx; a.y = ny; } BUMP.around(a, a.x + a.fx * 6, a.y + a.fy * 6, sp, dt); a.phase += dt * 13; a.amp = 1; a.pose = a.hands ? 2 : 0; turnToward(a, a.fx, a.fy, 0.3);
  }
  // you're about to run them over. jump out of the way, to whichever side is closer
  function dodge(a) {
    const dx = a.x - car.x, dy = a.y - car.y, d = Math.hypot(dx, dy), v = Math.hypot(car.vx, car.vy); if (car.isPed || d > 15 || v < 8 || (car.vx * dx + car.vy * dy) / (d * v) < 0.75) return false;
    const sx = -car.vy / v, sy = car.vx / v, k = sx * dx + sy * dy > 0 ? 1 : -1; a.flee = 1 + Math.random(); a.fx = sx * k; a.fy = sy * k; if (Math.random() < 0.25) SFX.scream(a); return true;
  }
  // four seconds of walking and they're still where they were. going back and forth in the same spot counts. stuckN is how many times in a row
  function stuck(a, dt) { if (a.wx === undefined || Math.hypot(a.x - a.wx, a.y - a.wy) > 1.2) { a.wx = a.x; a.wy = a.y; if (a.stuckT < 3) a.stuckN = 0; a.stuckT = 0; } if ((a.stuckT = (a.stuckT || 0) + dt) < 4) return false; a.stuckT = 0; a.stuckN = (a.stuckN || 0) + 1; return true; }
  function walker(a, dt) {
    if (a.flee > 0) { a.standing = 0; return run(a, dt); } a.pose = 0; if (dodge(a)) return;
    let [tx, ty, fx, fy, L] = trackPoint(a); if (a.rest > 0) { a.rest -= dt; stand(a, fx, fy, dt); BUMP.around(a, a.x, a.y, 0, 0); return; } const dx = tx - a.x, dy = ty - a.y, dd = Math.hypot(dx, dy), hx = dd > 0.6 ? dx / dd : fx, hy = dd > 0.6 ? dy / dd : fy; if (TRAINS.waits(a, hx, hy)) { a.wait = 0; return stand(a, hx, hy, dt); }      // the way they're really headed. cutting across a street isn't the way the sidewalk goes
    // once they've stepped off the curb they finish. it used to let go halfway, and then they'd stand in the street waiting on the next light
    if (dd > 3.5 && !(a.goT > 0) || a.crossing && dd > 1) { if (!a.crossing && !canCross(a, dx, dy)) { a.wait += dt; if (a.wait > 30) { a.side = -a.side; a.wait = 0; } return stand(a, dx / dd, dy / dd, dt); } a.crossing = 1; } else a.crossing = 0;
    a.wait = 0; a.standing = 0; const ux = a.crossing ? dx / dd : fx, uy = a.crossing ? dy / dd : fy; if ((a.eyes = (a.eyes ?? Math.random() * 0.12) - dt) < 0) { a.eyes = 0.12; lookOut(a, ux, uy); if (!a.crossing && buildingAt(tx, ty)) a.lane = clamp(a.lane - a.side * 0.2, -0.9, 0.9); }      // a wall right up on the walk. scoot over toward the curb
    const sp = (a.crossing ? a.speed * 1.35 : a.speed) * (a.slow ?? 1); a.shift = clamp((a.shift || 0) + clamp(a.veer ? a.veer * 9 : -(a.shift || 0) * 0.5, -0.9, 0.9) * dt, -1 - a.lane, (a.dog ? 0.25 : 0.95) - a.lane);
    // squeezing by a car with somebody in front of them. go wide instead of hugging it, or two lines meet halfway down the side and nobody gets anywhere
    if (a.goT > 0 && a.veer && !a.crossing) { a.x += (ux * sp - uy * a.veer * 0.9) * dt; a.y += (uy * sp + ux * a.veer * 0.9) * dt; }
    else if (dd > 0.01) { const k = Math.min(dd, sp * dt * (dd > 1.5 ? 1 : 1.3)) / dd; a.x += dx * k; a.y += dy * k; } if (a.crossing && a.veer) { a.x -= uy * a.veer * 0.8 * dt; a.y += ux * a.veer * 0.8 * dt; }
    if (dd > 0.6) turnToward(a, dx / dd, dy / dd, 0.2); else turnToward(a, fx, fy, 0.2);
    if (dd < 1.5) a.s += sp * dt; else if (a.goT > 0) a.s += sp * dt * 0.8;
    // something's in the way. go around it, and if that takes too long, forget it and turn back
    BUMP.around(a, tx + fx * 4, ty + fy * 4, sp, dt); const xing = a.crossing; if (stuck(a, dt)) { a.goK = -(a.goK || 1); a.goT = 1.2; a.veer = 0; if (xing) { if (a.stuckN % 2 === 0) a.side = -a.side; } else { a.i += a.d; a.d = -a.d; a.side = -a.side; a.shift = 0; a.s = Math.max(0, L - a.s); L = 1e9; } if (a.stuckN > 1) { if (near(a.x, a.y, 5).some(o => !o.isPed && BUMP.round(a.x, a.y, 0.6, BUMP.carBox(o)))) a.rest = 3; else a.squeeze = 1.5; } }      // turning back didn't do it either. wedged in good, so they squeeze by it. out in the street it's a car, so go around the other end of it, then try the curb across from there. boxed in by traffic, they stand there and wait on it like anybody would
    a.phase += dt * sp * 4.6; a.amp = 0.55;
    if (a.s >= L) {
      const c = control.get(key(px(a.r, a.i + a.d), py(a.r, a.i + a.d))), nxt = nextStep(a.r, a.i + a.d, fx, fy, pedOK, false);
      if (!nxt) { a.i += a.d; a.d = -a.d; a.side = -a.side; a.shift = 0; a.s = 0; } else { a.s = 0; a.r = nxt.r; a.i = nxt.i; a.d = nxt.d; } if (c && (c.cross || c.sig !== undefined) && Math.random() < 0.4) a.side = -a.side;
    }
  }
  // someone thrown out on the street picks up the nearest sidewalk
  function joinWalk(p) { const n = nearestRoad(p.x, p.y, 60, false, 6); let s = n && pedOK(n.s.r) ? n.s : null;
    if (!s) { let bd = 90; for (const q of query(p.x - 90, p.y - 90, p.x + 90, p.y + 90, "segs")) if (pedOK(q.r)) { const d = Math.sqrt(segDist2(p.x, p.y, q.ax, q.ay, q.bx, q.by)); if (d < bd) { bd = d; s = q; } } }      // the closest road's a highway or something. the closest one you can walk on, then
    if (!s) { p.flee = 6; return; } Object.assign(p, { walk: 1, r: s.r, i: s.i, d: 1, side: (p.x - s.ax) * -(s.by - s.ay) + (p.y - s.ay) * (s.bx - s.ax) > 0 ? 1 : -1 }); p.s = segT(p.x, p.y, s.ax, s.ay, s.bx, s.by) * segDir(s.r, s.i, 1)[2]; }

  // ---------------------------------------------------------------- folks with something to do
  // in and out of stores with the buggy, mowing, standing over a grill, two neighbors who've been talking a while
  let jobT = 0; const loose = env.loose = [];
  function door(b, x, y) { const n = b.p.length / 2; let best = null, bd = 1e9; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = b.p[2 * i], ay = b.p[2 * i + 1], dx = b.p[2 * j] - ax, dy = b.p[2 * j + 1] - ay, l = Math.hypot(dx, dy); if (l < 4 || b.ways && !b.ways[i]) continue; const o = b.ways ? b.ways[i] : 0.7, mx = ax + dx / 2 + dy / l * o, my = ay + dy / 2 - dx / l * o, d = Math.hypot(mx - x, my - y); if (d < bd) { bd = d; best = [mx, my, mx - dy / l * (o + 0.8), my + dx / l * (o + 0.8), b.lm]; } } return best; }
  const clearLine = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d); for (let i = 1; i < n; i++) if (buildingAt(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n))) return false; return true; };
  // could you walk it straight? fences, umbrellas, planters. somebody who can't get to the store shouldn't head for it
  const clearWalk = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 0.5); for (let i = 1; i <= n; i++) { const x = lerp(a[0], b[0], i / n), y = lerp(a[1], b[1], i / n); if (BUMP.near(x, y, 0.6).some(e => !e.soft && e.z1 > 0.25 && e.z0 < 1.5 && BUMP.round(x, y, 0.35, e))) return false; } return true; };
  function giveJob(warm) {
    const day = env.hour > 7.5 && env.hour < 19, open = env.hour > 6 && env.hour < 22.5, dry = env.rain < 0.2, hide = (x, y) => warm || hiddenSpot(x, y, 3), n = people.reduce((s, p) => s + (p.job ? 1 : 0), 0); if (n > 16) return;
    const add = (x, y, o) => { const p = makePerson(x, y, o); people.push(p); return p; };
    if (open && Math.random() < 0.7) {      // the ones walking out to their car come from parking.js, it knows which cars can leave
      const l = cars.filter(c => c.parked && !c.parked.own && !c.driver && !c.plan && !c.dead && !c.spec.bike && !c.buggy && Math.hypot(c.x - camX, c.y - camY) < 130); if (!l.length) return; const v = pick(l), e = errand(v); if (!e) return; const { d, side } = e;
      if (!warm && !hiddenSpot(side[0], side[1], 3)) return; const t = warm ? Math.random() : 0; add(lerp(side[0], d[0], t), lerp(side[1], d[1], t), { job: "shop", v, d, out: false });      // appearing next to a truck isn't fine to see
    } else if (day && dry) {
      const ys = WORLD.near(camX, camY, 120).flatMap(c => c.yards || []).filter(y => !y.used || clock > y.used); if (!ys.length) return; const y = pick(ys), [px0, py0] = y.at(y.L, y.v0), t = Math.random(); if (!hide(px0, py0) || Math.hypot(px0 - camX, py0 - camY) > 190) return; y.used = clock + 240;
      if (t < 0.45) add(px0, py0, { job: "mow", lawn: y, row: 0, dir: 1, push: { k: "mower", x: px0, y: py0, a: 0, col: 0xb3261e, z: 0 } });
      else if (t < 0.7) { const [gx, gy] = y.at((y.L + y.R) / 2, y.v0 + 1); add(gx, gy + 0.9, { job: "stand", look: 0, push: { k: "grill", x: gx, y: gy, a: 0, col: 0x222222, z: 0, still: 1 }, smoke: 1 }); }
      else { const [gx, gy] = y.at(y.L, y.v0); for (const k of [-1, 1]) add(gx + k * 0.55, gy, { job: "stand", look: k < 0 ? Math.PI / 2 : -Math.PI / 2 }); }
    }
  }
  // the store this car's parked for, and its front door
  function errand(v) {
    const b = query(v.x - 45, v.y - 45, v.x + 45, v.y + 45, "buildings").filter(q => q.t === 1 && !BRAWL.own(q.lm)).sort((p, q) => Math.hypot(p.cx - v.x, p.cy - v.y) - Math.hypot(q.cx - v.x, q.cy - v.y))[0]; if (!b) return null;
    const side = [v.x + Math.cos(v.a) * 1.4, v.y + Math.sin(v.a) * 1.4], d = door(b, v.x, v.y); return d && clearLine(side, d) && clearWalk(side, d) ? { d, side } : null;
  }
  // somebody comes out to get their car
  function fetch(v, { d }) { if (people.reduce((s, p) => s + (p.job ? 1 : 0), 0) > 24 || buildingAt(d[0], d[1])) return false; const p = makePerson(d[2], d[3], { job: "shop", v, d, out: true, thru: true }); if (Math.random() < 0.4) p.push = { k: "cart", x: p.x, y: p.y, a: 0, col: 0xc02a1e, z: 0 }; people.push(p); return true; }
  // just parked, going in
  const visit = (p, v, { d }) => Object.assign(p, { job: "shop", v, d, out: false, thru: 0, in: 0, push: null, jam: 0 });
  // can't get there. forget the store and go for a walk instead
  function giveUp(a) { a.jam = a.goT = 0; joinWalk(a); if (!a.walk) { a.flee = 0; a.out = !a.out; return; } a.job = a.push = null; }
  // from the door to the truck, or the truck to the door. true once they're inside something and gone
  function shop(a, n, dt, go) {
    const v = a.v, d = a.d;
    if (a.thru) { const [x, y] = a.out ? d : [d[2], d[3]], dx = x - a.x, dy = y - a.y, l = Math.hypot(dx, dy), s = Math.min(l, a.speed * dt); if (l < 0.05) { a.thru = 0; if (!a.out) { people.splice(n, 1); return true; } return false; } a.x += dx / l * s; a.y += dy / l * s; a.phase += dt * a.speed * 4.6; a.amp = 0.5; turnToward(a, dx / l, dy / l, 1); return false; }      // through the door itself. the wall hides the rest
    if (a.out && (v === car || v.driver || v.dead || !v.parked || !cars.includes(v) || window.PARK && !v.plan)) { a.out = false; if (v.plan && !v.driver) v.plan = null; }      // somebody took their truck. back inside to complain
    if (!a.out) { if (go(d[0], d[1], a.speed)) a.thru = 1; return false; }
    const fx = Math.sin(v.a), fy = -Math.cos(v.a), k = (a.x - v.x) * -fy + (a.y - v.y) * fx > 0 ? 1 : -1, w = v.wid / 2 + 0.45, D = window.DOORS;
    if (a.push) { const b = v.len / 2 + 1.2; if (go(v.x - fx * b, v.y - fy * b, a.speed)) { v.buggy = a.push; a.push = null; } return false; }      // the buggy stays behind the truck. they always do
    if (D && D.can(v)) {      // the driver's side if there's room to open it. around the back to get there
      const e = a.k || (a.k = D.tight(v, -1) && !D.tight(v, 1) ? 1 : -1); if (k !== e && !a.near) { const b = v.len / 2 + 0.8, q = (a.x - v.x) * fx + (a.y - v.y) * fy > 0 && !D.tight(v, 0) ? 1 : -1; if (!go(v.x + fx * b * q + -fy * e * 0.4, v.y + fy * b * q + fx * e * 0.4, a.speed)) return false; } a.near = 1;
      const [x, y] = D.spot(v, e); if (!go(x, y, a.speed)) return false; const p = a; D.into(p, v, e, 0.8, () => { v.who = Object.assign(p, { job: null, v: null, d: null, out: false, k: 0, near: 0 }); const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); PARK.leave(v); }); return false;
    }
    if (!(a.in > 0)) { if (go(v.x - fy * k * w, v.y + fx * k * w, a.speed)) { a.in = 0.45; SFX.door(v.x, v.y); } return false; }
    { const q = Math.min(1, dt / a.in), x = v.x - fy * k * v.wid * 0.25, y = v.y + fx * k * v.wid * 0.25; a.x += (x - a.x) * q; a.y += (y - a.y) * q; } a.amp = 0; turnToward(a, v.x - a.x, v.y - a.y, Math.min(1, dt * 10)); if ((a.in -= dt) > 0) return false; v.driver = 1; people.splice(n, 1); window.PARK?.leave(v); return true;      // and off they go
  }
  const ahead = p => p.k === "mower" ? 1.6 : 0.95;      // how far out front whatever they're pushing goes. a mower's got a long handle
  function work(a, n, dt) {
    if (a.roll) return SKATES.work(a, dt); if (a.crew) return WORKS.work(a, dt, turnToward); if (a.oils && typeof OILS !== "undefined") return OILS.work(a, dt, turnToward); if (a.fry) return AWFUL.work(a, dt, turnToward);
    const go = (x, y, sp) => { const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy); if (d < 0.25) return true; const s = Math.min(d, sp * dt); a.x += dx / d * s; a.y += dy / d * s; a.phase += dt * sp * 4.6; a.amp = 0.5; turnToward(a, dx / d, dy / d, Math.min(1, dt * 6)); if (BUMP.around(a, x, y, sp, dt) || a.crowd > 0 && d < 0.8) { a.jam = (a.jam || 0) + dt; if (d < 1.6 || a.jam > 9 && (a.job !== "shop" || !inView(a.x, a.y, 3))) { a.jam = 0; return true; } } if (a.job === "shop" && stuck(a, dt)) giveUp(a); return false; };
    // out of the way first. then back to the buggy, the mower or wherever they were standing. nobody disappears
    if (!(a.flee > 0) && !a.thru) { const was = [a.x, a.y]; if (dodge(a) && !a.left) a.left = was; } if (a.flee > 0) { a.left = a.left || [a.x, a.y]; run(a, dt); if (a.push) loose.push(a.push); return; } a.pose = 0;
    if (a.left) { const q = a.push && !a.push.still ? [a.push.x - Math.sin(a.push.a) * ahead(a.push), a.push.y + Math.cos(a.push.a) * ahead(a.push)] : a.job === "shop" ? null : a.left; if (a.push) loose.push(a.push); if (q && !go(q[0], q[1], a.speed)) return; a.left = 0; return; }
    if (a.job === "shop") { if (shop(a, n, dt, go)) return; }
    else if (a.job === "mow") { const w = a.lawn, v = w.v0 + a.row * 0.6, u = a.dir > 0 ? w.R : w.L, [tx, ty] = w.at(u, Math.min(v, w.v1)); if (go(tx, ty, 1.15)) { a.row++; a.dir = -a.dir; if (w.v0 + a.row * 0.6 > w.v1) a.row = 0; } }
    else { a.amp = 0; a.phase = 0; a.a += angDiff(a.look + Math.sin(clock * 0.5 + a.speed * 9) * 0.35, a.a) * Math.min(1, dt * 2); if (a.smoke && Math.random() < dt * 5) R3.puff({ x: a.push.x + 0.3, y: a.push.y, z: 1.6, vx: 0.4, vy: -0.2, vz: 0.9, life: 3, size: 0.25, grow: 0.5, r: 0.62, g: 0.62, b: 0.64, a: 0.16 }); }
    if (a.push) { if (!a.push.still) { a.push.x = a.x + Math.sin(a.a) * ahead(a.push); a.push.y = a.y - Math.cos(a.a) * ahead(a.push); a.push.a = a.a; } loose.push(a.push); }
  }

  // ---------------------------------------------------------------- step
  let warmT = 0, lx = 0, ly = 0;
  function step(dt) {
    clock += dt; DRIVE.tick(dt); if (Math.hypot(car.x - lx, car.y - ly) > 80) warmT = 0.5; lx = car.x; ly = car.y; const warm = warmT > 0; warmT -= dt;
    let nl = 0, np = 0; for (const c of cars) if (c.mode === "lane" && !c.wild) nl++; for (const p of people) if (p.walk) np++;
    const quiet = env.hour < 5 || env.hour > 23 ? 0.5 : 1; rehash(); quick.start();
    for (let k = 0; k < (warm ? 8 : 1); k++) { if (nl++ < trafficMax * quiet * (env.trafficMul ?? 1)) spawnCar(warm); if (np++ < pedMax * busy * quiet * (env.rain > 0.4 ? 0.4 : 1) * (env.trafficMul ?? 1)) spawnPed(warm); }
    if (warm || (parkT -= dt) < 0) { parkT = 0.3; spawnParked(warm); }
    if (warm || (jobT -= dt) < 0) { jobT = 0.5; giveJob(warm); const sh = query(camX - 90, camY - 90, camX + 90, camY + 90, "buildings"); busy = clamp(0.2 + sh.reduce((s, b) => s + (b.t === 1 ? 0.05 : b.t === 2 ? 0.12 : 0), 0), 0.2, 1); }      // nobody walks in the neighborhoods. downtown, a few do
    loose.length = 0;
    const [hw, hh] = viewHalf(), diag = Math.hypot(hw, hh), gone = (a, m) => Math.hypot(a.x - camX, a.y - camY) > diag + m;
    for (let n = cars.length - 1; n >= 0; n--) {
      const a = cars[n]; if (a === car || a.keep || a.cop || a.rig && a.spec.tow) continue;
      if (gone(a, a.wild || a.call ? 330 : a.parked ? 190 : 160) && !(a.rig && !gone(a.rig, 160))) { cars.splice(n, 1); continue; }
      if (a.buggy) loose.push(a.buggy); if (a.mode === "lane") { const go = () => laneCar(a, n, dt); if (a.rig) TOW.lane(a, dt, () => BUMP.hold(a, go)); else BUMP.hold(a, go); if (a.into) PARK.arrive(a); quick.moved(a); } else if (a.mode === "lot") { PARK.drive(a, dt); quick.moved(a); }
      else if (a.driver && !(a.sat && a.parked) && !a.dead && !a.trip && !a.float && !a.pit && Math.hypot(a.vx, a.vy) < 0.5) { a.idle = (a.idle || 0) + dt; if (a.idle > 2.2) { a.idle = 0; if (a.hp < a.spec.hp * 0.45 || !rejoin(a)) GAME.eject(a); else if (a.temper > 0.6) SFX.horn(a, 0.8); } }
    }
    for (let n = people.length - 1; n >= 0; n--) { const a = people[n]; if (a.climb || a.limp) { if (a.push) loose.push(a.push); continue; } const far = gone(a, 90) && (gone(a, 170) || !seen(a.x, a.y, 3)); if (a.job && !a.down) { if (far) people.splice(n, 1); else { work(a, n, dt); quick.moved(a); } continue; } if (!a.walk) { if (a.job && far) people.splice(n, 1); else if (a.job && a.push) loose.push(a.push); continue; } if (far) { people.splice(n, 1); continue; } if (a.down) { a.downT = (a.downT || 0) + dt; continue; } walker(a, dt); quick.moved(a); }
    apart(dt); quick.stop();
  }
  return { pickType, get quick() { return quick; }, set quick(q) { quick = q; }, lanes: DRIVE.lanes, dug: DRIVE.dug, route: DRIVE.route, send: DRIVE.start, reroute: DRIVE.reroute, turnBack: DRIVE.turnBack, backOff: DRIVE.backOff, get clock() { return clock; }, set clock(t) { clock = t; }, step, near, inView, seen, hiddenSpot, farSpot, scare, rejoin, merge, errand, fetch, visit, joinWalk, options, junction, key, segDir, spawnCar, carOK, warm() { warmT = 0.5; }, set density(k) { trafficMax = 46 * k; pedMax = 34 * k; }, set lot(k) { lotMax = k; } };
})();
