// the rules: driving, walking, stealing cars, guns, damage, the law, and dying.
"use strict";
const player = makePerson(0, 0, { isPlayer: 1, hp: 100, shirt: "#e8e4d8", pants: "#26324a", skin: "#c98f62", hair: "#2a1a10" });
let car = player;                                        // whatever you control right now: a vehicle, or yourself on foot
people.push(player);

const GUNS = {
  fist:    { name: "fists", dmg: 14, rate: 0.38, range: 1.9, ammo: Infinity },
  pistol:  { name: "pistol", dmg: 17, rate: 0.26, range: 42, spread: 0.035, ammo: 34 },
  smg:     { name: "smg", dmg: 11, rate: 0.085, range: 38, spread: 0.09, ammo: 90, auto: 1 },
  shotgun: { name: "shotgun", dmg: 12, rate: 0.8, range: 22, spread: 0.17, pellets: 8, ammo: 14 },
};

const GAME = (() => {
  const S = { state: "load", armor: 0, heat: 0, stars: 0, unseen: 0, guns: { fist: Infinity }, gun: "fist", cool: 0, dead: 0, busted: 0, slow: 1, enter: null, bustT: 0, stats: { hit: 0, wrecked: 0 }, lastSafe: [0, 0] };
  const on = { broke: [], death: [], hurtCar: [], crash: [], bump: [], killed: [], enter: [], exit: [] };
  const fire = (k, ...a) => { for (const f of on[k]) f(...a); };
  const fwd = a => [Math.sin(a), -Math.cos(a)];
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // ---------------------------------------------------------------- effects
  const smoke = (x, y, z, k, dark = 0.3, size = 0.5) => R3.puff({ x, y, z, vx: rand(-0.6, 0.6), vy: rand(-0.6, 0.6), vz: rand(0.8, 2), life: 1 + Math.random(), size, grow: 1.4, r: dark, g: dark, b: dark, a: k, drag: 0.7 });
  function sparks(x, y, z, n) { for (let i = 0; i < n; i++) R3.puff({ x, y, z, vx: rand(-7, 7), vy: rand(-7, 7), vz: rand(1, 6), life: rand(0.2, 0.55), size: 0.09, grow: 0, r: 5, g: 2.6, b: 0.8, a: 1, grav: 14, add: 1 }); }
  function blood(x, y, z, n, vx = 0, vy = 0) { for (let i = 0; i < n; i++) R3.puff({ x, y, z: z + 1, vx: rand(-2, 2) + vx * 0.2, vy: rand(-2, 2) + vy * 0.2, vz: rand(0.5, 3), life: 0.6, size: 0.12, grow: 0.3, r: 0.32, g: 0.01, b: 0.01, a: 0.9, grav: 11 }); }
  function thrown(p, x, y, n, by) { const q = Math.hypot(p.x - x, p.y - y), a = q > 0.1 ? Math.atan2(p.y - y, p.x - x) : Math.random() * TAU, k = clamp(1 - q / 9, 0, 1); hurt(p, n, Math.cos(a) * (2 + 8 * k), Math.sin(a) * (2 + 8 * k), by, 1.5 + 6.5 * k); }
  function boom(x, y, z = 0, by = null, size = 1) {
    for (let i = 0; i < 34 * size; i++) { const a = Math.random() * TAU, s = rand(1, 11); R3.puff({ x, y, z: z + rand(0.3, 1.6), vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rand(1, 8), life: rand(0.35, 0.9), size: rand(0.7, 1.7), grow: 2.6, r: 5.5, g: rand(1.4, 2.6), b: 0.35, a: 1, drag: 2.6, add: 1 }); }
    for (let i = 0; i < 20 * size; i++) { const a = Math.random() * TAU, s = rand(0.5, 5); R3.puff({ x, y, z: z + 1, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rand(2, 6), life: rand(1.8, 3.6), size: rand(1.1, 2), grow: 1.7, r: 0.05, g: 0.045, b: 0.04, a: 0.75, drag: 1.1 }); }
    sparks(x, y, z + 1, 26); R3.splat(x, y, 4.2, z, 0.008, 0.007, 0.006, 0.85); flashes.push({ x, y, t: 0.5, r: 38, c: [9, 4.6, 1.6] });
    const d = dist(car, { x, y }); shake = Math.max(shake, clamp(26 - d * 0.4, 0, 24)); SFX.boom(x, y);
    for (const c of [...cars]) { const q = Math.hypot(c.x - x, c.y - y); if (q < 9 && q > 0.1 && !c.dead) { if (c.mode === "lane") loosen(c); const k = (9 - q) / 9; c.vx += (c.x - x) / q * k * 13 / c.spec.mass; c.vy += (c.y - y) / q * k * 13 / c.spec.mass; c.av += rand(-2, 2) * k; hurtCar(c, 95 * k, by); } }
    for (const p of [...people]) { const q = Math.hypot(p.x - x, p.y - y); if (q < 7.5 && !p.down && !p.hidden) thrown(p, x, y, 130 * (1 - q / 8), by); }
    NPC.scare(x, y, 60, 8); if (by === player) crime(0.9);
  }
  const flashes = [], fountains = [];
  hooks.frame.push((dt, night) => {
    for (let i = flashes.length - 1; i >= 0; i--) { const f = flashes[i]; f.t -= dt; if (f.t <= 0) { flashes.splice(i, 1); continue; } const k = Math.min(1, f.t * 4); R3.light(f.x, f.y, f.r, f.c[0] * k, f.c[1] * k, f.c[2] * k); }
    for (let i = fountains.length - 1; i >= 0; i--) { const f = fountains[i]; if ((f.t -= dt) <= 0 || dist(f, car) > 160) { fountains.splice(i, 1); continue; } for (let k = 0; k < 3; k++) R3.puff({ x: f.x, y: f.y, z: 0.5, vx: rand(-1.4, 1.4), vy: rand(-1.4, 1.4), vz: rand(9, 12), life: 1.5, size: 0.22, grow: 0.5, r: 0.75, g: 0.85, b: 0.95, a: 0.5, grav: 13 }); }
  });

  // ---------------------------------------------------------------- driving
  // curbs. each wheel finds out how high the ground is and stays on it, and the body rides over them on springs. hit one fast and the wheels go up into the fenders, the body comes up a little late and settles.
  // it doesn't leave the ground. that's what ramps are for (v.air). a curb costs a little speed and nothing else: no damage, no tug on the wheel.
  // v.hop is how far up the body is because of it, v.kn and v.kt are the lean, v.ride is how far each wheel is from where it'd be sitting still (up is plus), for the drawing. true if it's up on a walk
  const TIRES = [[0.32, 0.42], [0.32, -0.42], [-0.32, 0.42], [-0.32, -0.42]], TRAVEL = 0.1;
  function curbs(v, vf, dt) {
    const w = v.kw || (v.kw = [0, 0, 0, 0]), g = v.kg || (v.kg = [0, 0, 0, 0]), [fx, fy] = fwd(v.a), high = v.z > 0.5 || v.sinking, s = Math.abs(vf); let m = 0, up = 0;
    for (let i = 0; i < 4; i++) {
      const [f, r] = TIRES[i], x = v.x + fx * f * v.len - fy * r * v.wid, y = v.y + fy * f * v.len + fx * r * v.wid, h = high ? 0 : kerbAt(x, y) * CURB, d = h - w[i]; if (h - g[i] > 0.06) up++; g[i] = h;
      w[i] += d > 0 ? Math.min(d, (1.5 + s * 0.7) * dt) : Math.max(d, -3 * dt); m += w[i] / 4;      // a round tire rolls up the lip, and it takes a second to fall off one
    }
    // the springs. two wheels have hardly any, there's nothing drawn separate on those
    const K = v.spec.bike ? 26 : 15, n = Math.ceil(dt / 0.01), h = dt / n; let b = v.hop || 0, u = v.hv || 0; for (let i = 0; i < n; i++) { u += ((m - b) * K * K - u * K * 1.15) * h; b += u * h; }
    if (Math.abs(b - m) < 0.001 && Math.abs(u) < 0.02) { b = m; u = 0; } v.hop = b; v.hv = u;
    if (up && !v.air && v === car && s > 1.5) { shake = Math.max(shake, Math.min(1.4, 0.4 + s * 0.04)); SFX.bump(v.x, v.y, 0.8 + s * 0.09); }
    v.kn = v.air ? 0 : Math.atan((w[0] + w[1] - w[2] - w[3]) / 2 / (0.64 * v.len)); v.kt = v.air ? 0 : Math.atan((w[0] + w[2] - w[1] - w[3]) / 2 / (0.84 * v.wid));
    v.ks = up && s > 2 && !v.air ? 0.985 ** up : 1; return m > CURB * 0.4;
  }
  // where that leaves each wheel. the body's already leaning some, so that comes off first. in the air they hang, and when it lands hard the body comes down on them
  function springs(v, k, over) {
    if (v.spec.bike) return; const R = v.ride || (v.ride = [0, 0, 0, 0]), hang = v.air ? Math.min(0.07, Math.max(0, over)) : 0; v.leanN = (v.leanN || 0) + (v.kn - (v.leanN || 0)) * k; v.leanT = (v.leanT || 0) + (v.kt - (v.leanT || 0)) * k;
    for (let i = 0; i < 4; i++) { const [f, r] = TIRES[i]; R[i] = clamp(v.kw[i] - v.hop - v.leanN * f * v.len - v.leanT * r * v.wid + (v.squash || 0) - hang, -TRAVEL, TRAVEL); }
  }
  // how high the road is under the middle of the two axles, and which way that points the nose. where two roads overlap one can sit a foot higher, so an axle only counts another road if it lines up with this one
  function axles(v, z0, rise) {
    const [fx, fy] = fwd(v.a), e = v.len * 0.32, at = k => { const z = z0 + rise * e * k, q = groundAt(v.x + fx * e * k, v.y + fy * e * k, z); return q.bank || Math.abs(q.z - z) > 0.12 ? z : q.z; }, a = at(1), b = at(-1);
    return [(a + b) / 2, (a - b) / (2 * e)];
  }
  function drive(v, gas, steer, hb, dt) {
    if (v.pit) return SINK.hold(v, gas, dt);      // down a sinkhole
    const sp = v.spec, [fx, fy] = fwd(v.a), rx = -fy, ry = fx, g = groundAt(v.x, v.y, v.z); let vf = v.vx * fx + v.vy * fy, vr = v.vx * rx + v.vy * ry; if (sp.bike) { v.vx0 = v.vx; v.vy0 = v.vy; }
    const walkUp = curbs(v, vf, dt); vf *= v.ks; const road = g.road, seg = g.seg, off = !road && !walkUp && WORLD.urbanAt(v.x, v.y) < 0.5, mud = off && sp !== VEH.lifted && sp !== VEH.pickup && sp !== VEH.f409 && !sp.dirt ? 1 : 0, wet = env.wet * 0.24, tall = v.type === "lifted" || sp.dirt, pool = DIP.deep(v.x, v.y, v.z), flood = pool > 0.12 ? tall ? lerp(0.9, 0.5, clamp(pool / 1.3, 0, 1)) : 0.42 : (env.flood || 0) > 0.05 && v.z < 0.5 ? tall ? 0.9 : 0.42 : 1; if (pool > (tall ? 1.35 : 0.85)) gas *= 0.35;      // it's in the intake
   
    v.road = road; v.sinking = v.sinking || 0;
    // up a bank and off the top: the grass rounds off, and once it drops away a good bit faster than you'd fall, you're flying. whatever climb you had, you keep
    const climb = v.vx * g.gx + v.vy * g.gy, bank = g.bank, tipG = Math.atan(g.gx * rx + g.gy * ry), noseG = Math.atan(g.gx * fx + g.gy * fy); let grip = 1, lift = null;
    if (!v.air && !v.sinking && ((v.climb || 0) > 1.1 && v.climb - climb > Math.min(0.8, 18 * dt) || v.z > g.z + 0.2)) { v.air = 0.001; v.vz = Math.min(8.5, (v.climb || 0) * 0.86); if (v.vz > 1) v.z = Math.max(v.z, g.z); }
    if (v.air) {
      v.air += dt; v.vz -= 9.81 * dt; v.z += v.vz * dt; grip = 0;
      if (v.z <= g.z && v.vz > climb) v.z = g.z; else if (v.z <= g.z) { const hit = climb - v.vz; v.z = g.z; v.air = v.vz = 0; grip = 1; if (hit > 2.5) { v.squash = Math.min(0.16, hit * 0.018); if (v === car) { shake = Math.max(shake, Math.min(11, hit)); SFX.crash(v.x, v.y, Math.min(5, hit * 0.45)); } for (let i = 0; i < 8; i++) smoke(v.x + rand(-1, 1), v.y + rand(-1, 1), v.z + 0.1, 0.25, 0.5, 0.5); if (hit > 6) sparks(v.x, v.y, v.z + 0.15, 10); } if (hit > 9) hurtCar(v, (hit - 9) * 4, null); }
    } else {
      // it rides on both axles, so going up or down an overpass, or over the top of one, the tires stay on the road. the slope it's already on gets added first, or it trails behind and sinks in on the way up
      if (!bank && (g.z > 0.02 || v.z > 0.02 || g.road && g.road.z)) { const f = axles(v, g.z, Math.tan(noseG)); v.z += clamp(climb, -6, 6) * dt; v.z += (f[0] - v.z) * Math.min(1, dt * 14); lift = Math.atan(f[1]); } else v.z += (g.z - v.z) * (bank ? 1 : Math.min(1, dt * 14)); v.vz = 0;
    }
    v.climb = v.air || !bank ? 0 : climb; v.squash = (v.squash || 0) * Math.exp(-dt * 7);
    { const up = v.air ? Math.atan2(v.vz, Math.max(8, Math.abs(vf))) * 0.7 : lift === null ? noseG : lift, tip = v.air ? 0 : tipG, k = Math.min(1, dt * (v.air ? 3 : 14)); v.nose = (v.nose || 0) + (up + v.kn - (v.nose || 0)) * k; v.tip = (v.tip || 0) + ((sp.bike ? 0.15 : 1) * (tip + v.kt) - (v.tip || 0)) * k; springs(v, k, v.z - g.z); }
    if (!grip || sp.tracks) hb = false; if (!grip) gas = 0;
    if (!v.sinking && !v.air && sinksAt(v.x, v.y, v.z)) { v.sinking = 0.01; SFX.splash(v.x, v.y); for (let i = 0; i < 14; i++) R3.puff({ x: v.x, y: v.y, z: 0.2, vx: rand(-4, 4), vy: rand(-4, 4), vz: rand(2, 7), life: 0.9, size: 0.4, grow: 1, r: 0.7, g: 0.78, b: 0.82, a: 0.6, grav: 12 }); }
    const top = (mud ? 25 : off ? 34 : road && road.c <= 1 ? sp.top * 1.08 : sp.top) * flood * (v.boost || 1), most = sp.tracks ? Math.min(top, sp.top) : top;
    if (v.sinking) { v.sinking += dt; const k = Math.exp(-3 * dt); vf *= k; vr *= k; gas = 0; }
    // a go kart. the tires stick about four times as well as real ones, turning doesn't cost you gas or brakes, and it only slides when you ask it to
    const mu = sp.mu * (mud ? 0.72 : off && !sp.dirt ? 0.8 : 1) * (1 - wet * 0.5), MG = mu * 11.5 * grip + 0.001, s = Math.abs(vf), push = 1 + (sp.press || 0) * (s / 100) ** 2, LAT = (0.35 + 0.65 * mu) * 37 * grip * push + 0.001, base = sp.len * 0.58, P = sp.pw * (v.boost || 1);
    const BR = (0.5 + 0.5 * mu) * 30 * grip * push + 0.001;                      // brakes, about 3 g. grass and rain barely take any off. push is a big wing holding the car down, more the faster it goes
    // drifting, your car only. a tap of the handbrake, or a stomp on the brake while you're turning, kicks the back out. gas and steering keep it out for a second after you let go.
    // keep holding it off the gas and it quits drifting and stops you. going straight there's nothing to drift, so that comes right away
    const mine = v === car, turning = Math.abs(steer) > 0.35; v.hbT = hb ? (v.hbT || 0) + dt : 0; v.brT = mine && v.stomp && !hb ? (v.brT || 0) + dt : 0;
    // a burnout: sitting about still, on the gas and holding slide. the front stays put, the back tires cook, and the wheel swings the tail around it. let go of slide and you leave
    const burn = hb && gas > 0.5 && grip && !sp.tracks && !sp.bike && !v.sinking && !(v.knock > 0) && s < (v.roast > 0 ? 7 : 4); v.roast = clamp((v.roast || 0) + dt * (burn ? 2 : -3), 0, 1);
    const kick = v.brT > 0 && v.brT < 0.25 && turning && s > 9 && grip, slick = !mine && v.slick > 0 && grip, loose = (hb || kick) && s > 5 && !slick, hard = mine && gas <= 0 ? clamp((v.hbT - (turning || Math.abs(vr) > 3 ? 0.45 : 0.08)) * 4, 0, 1) : 0;
    v.drift = loose ? 1 : mine && grip && s > 5 ? Math.max(0, (v.drift || 0) - dt / (gas > 0 && turning && !v.brT ? 1.1 : 0.2)) : 0; const D = v.drift;
    let af = 0; if (v.shift > 0) v.shift -= dt;
    if (gas > 0) { if (vf < -0.3) af = BR * gas; else { af = Math.min(sp.pull * MG, P / Math.max(3, vf)) * gas * (v.shift > 0 ? 0.7 : 1); if (vf > most) af = 0; } }
    else if (gas < 0) af = vf > 0.4 ? BR * gas * (kick ? 0.4 : 1) : vf > (sp.tracks ? -sp.top * 0.8 : -9) ? 3 * gas : 0;
    if (hb && s > 0.3) af = gas > 0 && s > 5 ? MG * (mine ? 0.45 * gas : -0.2) : -Math.sign(vf) * MG * lerp(0.45, 1.4, hard);      // stay on the gas and the slide keeps going
    if (burn) af = (Math.abs(steer) * 0.9 - vf) * 6; const was = vf; vf += af * dt; vf -= Math.sign(vf) * Math.min(s, ((grip ? lerp(2.6, 0.15, Math.min(1, Math.abs(gas) * 4)) : 0.55) + (off && !sp.dirt ? 0.9 : 0) + P / sp.top ** 3 * vf * vf * (flood < 1 ? (v.type === "lifted" || sp.dirt ? 5 : 14) : 1)) * dt); if (vf > most * 1.02 && flood === 1) vf -= (vf - most) * dt * (sp.tracks ? 3 : 1); if (!gas && s < 0.25 || (gas < 0 && was > 0.4 && vf < 0)) vf = 0;
    // full lock when parking, less as you speed up, never more than the tires can hold. your car calms down on top of that past 30 mph or so, half as sharp by 80. drifting gets all of it
    const calm = mine ? lerp(1, 0.5, clamp((s - 12) / 24, 0, 1) * (1 - D) * (v.rub > 0 ? 0 : 1)) : 1, lock = Math.min(0.6, Math.atan(base * LAT * calm / Math.max(4, vf * vf))), yaw = burn ? steer * 2.3 * v.roast : sp.tracks ? steer * sp.tracks * (vf < -0.4 ? -1 : 1) : vf * Math.tan(steer * lock) / base * lerp(1, mine ? 1.8 * clamp(1.05 - Math.abs(vr) / Math.max(5, s), 0, 1) : 1.25 * clamp(1.5 - Math.abs(vr) / Math.max(5, s), 0, 1), D);
    // it turns around the back axle, so the nose goes where you point it and the tail follows. turning around the middle swings the tail out like a boat
    const tail = burn ? -v.av * sp.len * 0.36 : grip && !slick && !sp.tracks ? v.av * sp.len * 0.27 * (1 - D) : 0, slip = Math.abs(vr - tail);
    v.av += ((grip ? yaw : v.av * 0.9) - v.av) * Math.min(1, dt * (burn ? 5 : slick ? lerp(6, 0.8, Math.min(1, (s + Math.abs(vr)) / 9)) : v.knock > 0 ? 3 : D > 0 || slip > 2.6 ? 12 : 24)); if (v.knock > 0) v.knock -= dt; v.a += v.av * dt;
    if (v.slick > 0) { v.slick -= dt; if (slick && slip > 2) v.slick = Math.max(v.slick, 0.1); }      // somebody hit them and the tires let go. they don't grab again till it's done sliding
    const hold = slick ? MG * 0.6 : LAT * 1.6 * (MG * (mine && gas > 0 ? 1.1 : lerp(0.55, 1.4, hard)) / (LAT * 1.6)) ** D, side = vr; vr -= clamp((vr - tail) * Math.min(40, 0.9 / dt), -hold, hold) * dt; if (!burn) vf -= tail * v.av * dt;      // that last bit keeps turning from adding speed
    if (mine && gas > 0 && D > 0 && vf > 0) vf = Math.sqrt(vf * vf + 0.8 * Math.max(0, side * side - vr * vr));      // on the gas, the speed you scrub off sideways goes out the front
    const slide = burn || grip && slip > 2.6 || (hb && s > 4) || (gas > 0.95 && s < 6 && s > 0.8 && sp.rwd && P > 130) || (grip && gas < -0.95 && s > 13); v.slide = burn ? Math.max(0.35, v.roast) : slide ? Math.min(1, slip / 7 + 0.3) : 0; v.speedF = vf;
    const GR = [0, 7.5, 13, 20, 28, 37, 80], gs = s / (sp.geared || 1); let ge = v.gear || 0; if (gas >= 0 && gs > GR[ge + 1] * (0.62 + 0.38 * Math.max(0, gas)) && ge < 5) { ge++; if (gas > 0.5) { v.shift = 0.16; if (sp.fire && s > 8) flames(v, 5); } } else if (ge > 0 && gs < GR[ge] * (0.5 + 0.38 * Math.max(0, gas)) - 0.8) ge--; v.gear = ge; v.rpm = 0.16 + 0.84 * clamp(gs / GR[ge + 1], 0, 1); if (burn) { v.gear = 0; v.rpm = 0.3 + v.roast * (0.62 + 0.06 * Math.sin(clockT * 23 + v.id)); }
    if (sp.fire && sp.geared && grip && s > 12) { if (gas > 0.9 && Math.random() < dt * 14) flames(v, 1); if (v.wasGas > 0.7 && gas < 0.3) { flames(v, 6); v.wasGas = 0; } } if (gas > 0.7) v.wasGas = gas;      // it spits a little the whole time your foot's down, and pops when you lift
    v.vx = fx * vf + rx * vr; v.vy = fy * vf + ry * vr; const ox = v.x, oy = v.y; v.x += v.vx * dt; v.y += v.vy * dt;
    if (v.sinking && !sinksAt(v.x, v.y, v.z)) { v.x = ox; v.y = oy; v.vx = v.vy = 0; }      // it goes down in the water, not through the bank on the other side
    if (g.wall || !v.air && groundAt(v.x, v.y, v.z).wall) { const n = Math.hypot(v.vx, v.vy); v.x = ox - v.vx * dt; v.y = oy - v.vy * dt; v.vx *= -0.25; v.vy *= -0.25; if (n > 3) { sparks(v.x, v.y, v.z + 0.6, 6); impact(v, n); } }      // the walls under an overpass are holding up dirt
    if (v.z > 1.2 && seg && !seg.bank && !v.air) {                              // guard rails: slide along them instead of flying off
      const q = groundAt(v.x, v.y, v.z); if (q.z < v.z - 0.9) { const dx = seg.bx - seg.ax, dy = seg.by - seg.ay, L = Math.hypot(dx, dy) || 1, al = (v.vx * dx + v.vy * dy) / L, im = Math.sqrt(Math.max(0, v.vx ** 2 + v.vy ** 2 - al * al)); v.vx = dx / L * al * 0.985; v.vy = dy / L * al * 0.985; v.x = ox + v.vx * dt; v.y = oy + v.vy * dt; if (groundAt(v.x, v.y, v.z).z < v.z - 0.9) {
          // the rail bends away from you on the inside of a curve, so straight along it is off the edge. scoot in off the rail and keep going. it used to cut your speed in half every step till you'd about stopped
          const t = segT(v.x, v.y, seg.ax, seg.ay, seg.bx, seg.by), cx = lerp(seg.ax, seg.bx, t), cy = lerp(seg.ay, seg.by, t), d = Math.hypot(v.x - cx, v.y - cy) || 1, k = Math.min(1, (seg.r.w / 2 - 0.2) / d); v.x = cx + (v.x - cx) * k; v.y = cy + (v.y - cy) * k;
          if (groundAt(v.x, v.y, v.z).z < v.z - 0.9) { v.x = ox; v.y = oy; v.vx *= 0.5; v.vy *= 0.5; }
        } if (im > 3) { sparks(v.x, v.y, v.z + 0.6, 5); impact(v, im * 0.6); } }
    }
    trail(v, dt, fx, fy, s, vr, off, mud || off && sp.dirt);
    const ax = clamp((vf - (v.pf || 0)) / Math.max(dt, 0.001), -14, 9); v.pf = vf; v.pitch += (clamp(ax * 0.0024, -0.026, 0.018) - v.pitch) * Math.min(1, dt * 14);
    // the body leans a little to the outside of the turn, two degrees at most. plus is right side up
    v.roll += (clamp(v.av * vf * 0.001, -0.035, 0.035) * (sp.two ? 0 : sp.ht > 1.7 ? 1.35 : 1) - v.roll) * Math.min(1, dt * 14);
    v.wheel = (v.wheel || 0) + (steer * Math.max(0.26, lock) - (v.wheel || 0)) * Math.min(1, dt * 20); v.bob = (off && s > 3 ? Math.sin(v.x * 0.5 + v.y * 0.35) * 0.012 : 0) + v.hop;      // grass rolls a little. a road's smooth, any faster wiggle than this reads as the car shaking
    v.brake = (gas < 0 && vf > 0.5) || hb; hitRails(v, ox, oy, dt); hitWalls(v); hitProps(v);
  }
  // out both pipes. spec.fire says where they are
  function flames(v, n) {
    const [fx, fy] = fwd(v.a), rx = -fy, ry = fx, [b, o, h, size] = v.spec.fire;
    for (const k of [-1, 1]) for (let i = 0; i < n; i++) R3.puff({ x: v.x - fx * b + rx * k * o, y: v.y - fy * b + ry * k * o, z: v.z + h, vx: v.vx * 0.8 - fx * rand(1, 4), vy: v.vy * 0.8 - fy * rand(1, 4), vz: rand(0, 0.6), life: rand(0.07, 0.2), size, grow: 1.4, r: 6, g: rand(1.6, 3), b: 0.4, a: 0.8 });
  }
  // tire marks and smoke, dirt off the road. on its own because a friend's car leaves them too, and nobody drives that one here
  function trail(v, dt, fx, fy, s, vr, off, mud) {
    const rx = -fy, ry = fx, slide = v.slide > 0;
    if (!v.sinking && (slide || mud) && (s + Math.abs(vr) > 3 || v.roast > 0)) {
      const b = -v.len * 0.3; for (const k of [-1, 1]) { const x = v.x + fx * b + rx * k * v.wid * 0.4, y = v.y + fy * b + ry * k * v.wid * 0.4, key = k < 0 ? "sk0" : "sk1", o = v[key]; if (o && slide) { if (Math.hypot(o[0] - x, o[1] - y) > 0.45) { R3.skid(o[0], o[1], x, y, 0.24, v.z + kerbAt(x, y) * CURB, off ? 0.35 : 0.6 * v.slide); v[key] = [x, y]; } } else v[key] = [x, y];
        if (!(v.roast > 0) && Math.random() < dt * 26 && (v === car || Math.random() < 0.4)) { if (off) R3.puff({ x, y, z: v.z + 0.2, vx: rand(-1, 1), vy: rand(-1, 1), vz: 1, life: 0.9, size: 0.4, grow: 1.6, r: 0.36, g: 0.3, b: 0.2, a: 0.4, drag: 1 }); else if (env.wet < 0.4) R3.puff({ x, y, z: v.z + 0.2, vx: v.vx * 0.1, vy: v.vy * 0.1, vz: 0.7, life: 1.3, size: 0.45, grow: 1.9, r: 0.72, g: 0.72, b: 0.74, a: 0.34 * v.slide, drag: 1 }); } }
    } else v.sk0 = v.sk1 = null;
    // a burnout makes its own weather. it piles up behind the car, then it goes wherever the wind does
    if (v.roast > 0.15 && slide && !off && env.wet < 0.4 && Math.random() < dt * 40 * v.roast) { const n = U.uNight.value, k = Math.random() < 0.5 ? -1 : 1, b = -v.len * 0.34, q = rand(1.5, 5); R3.puff({ x: v.x + fx * b + rx * k * v.wid * 0.4, y: v.y + fy * b + ry * k * v.wid * 0.4, z: v.z + 0.25, vx: -fx * q + rx * k * rand(0, 3.4), vy: -fy * q + ry * k * rand(0, 3.4), vz: rand(0.5, 1.3), life: rand(1.8, 3), size: rand(0.6, 0.95), grow: 2.1, r: 0.86 + n * 0.9, g: 0.85 + n * 0.55, b: 0.85, a: v === car ? 0.19 : 0.27, drag: 1.5 }); }
    if (env.wet > 0.4 && s > 9 && Math.random() < dt * 30) R3.puff({ x: v.x - fx * v.len / 2 + rand(-0.8, 0.8), y: v.y - fy * v.len / 2 + rand(-0.8, 0.8), z: v.z + 0.2, vx: v.vx * 0.3, vy: v.vy * 0.3, vz: 1, life: 0.6, size: 0.4, grow: 2.4, r: 0.6, g: 0.66, b: 0.72, a: 0.2, drag: 1 });
  }
  function corners(v) { const [fx, fy] = fwd(v.a), rx = -fy, ry = fx, hl = v.len / 2, hw = v.wid / 2; return [[hl, hw], [hl, -hw], [-hl, hw], [-hl, -hw], [hl, 0], [-hl, 0], [0, hw], [0, -hw]].map(([f, r]) => [v.x + fx * f + rx * r, v.y + fy * f + ry * r]); }
  function pushOut(x, y, p) {                            // way out of a footprint through its closest wall
    let bd = Infinity, bx = 0, by = 0, ex = 0, ey = 1; for (let i = 0, n = p.length, j = n - 2; i < n; j = i, i += 2) { const t = segT(x, y, p[j], p[j + 1], p[i], p[i + 1]), cx = lerp(p[j], p[i], t), cy = lerp(p[j + 1], p[i + 1], t), d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; bx = cx; by = cy; ex = p[i] - p[j]; ey = p[i + 1] - p[j + 1]; } }
    const D = Math.sqrt(bd), pen = D + 0.02; if (D > 0.01) return [(bx - x) / D, (by - y) / D, pen];      // straight at the closest spot on the wall. square off the wall is wrong next to a corner, that sent you through the building
    const L = Math.hypot(ex, ey) || 1, nx = ey / L, ny = -ex / L; return inPoly(x + nx * pen, y + ny * pen, p) ? [-nx, -ny, pen] : [nx, ny, pen];
  }
  // the walls along anything raised, the whole car and not just the middle of it. in the air you go over one if you're above it. (ox, oy) is where the car was, so nobody's too fast to get stopped.
  // the point where a ramp splits off kicks you over to whichever road you're mostly on. it only stops you dead if you were headed for the hole in between
  // come down on top of one and it slides you off whichever side most of you is on
  function hitRails(v, ox, oy, dt) {
    const near = query(v.x, v.y, v.x, v.y, "segs"), R = Math.hypot(v.len, v.wid) / 2, fast = Math.hypot(v.vx, v.vy); let most = fast * dt + 5 * dt, hard = 0, hx = 0, hy = 0, px = 0, py = 0, wide = 0;
    for (let it = 0; it < 3; it++) {
      let hit = false; const [fx, fy] = fwd(v.a), hl = v.len / 2, hw = v.wid / 2;
      for (const s of near) { if (!s.r.z) continue; for (const w of railWalls(s)) {
        const dx = v.x - w.x, dy = v.y - w.y, u = dx * w.dx + dy * w.dy, n = dx * w.nx + dy * w.ny, on = Math.abs(fx * w.dx + fy * w.dy), sq = Math.abs(fx * w.nx + fy * w.ny); if (Math.abs(u) > w.hl + R || Math.abs(n) > R + fast * dt + w.hw) continue;
        const k = clamp((u / w.hl + 1) / 2, 0, 1); if (v.z + 0.25 > lerp(w.t0, w.t1, k) || v.z + v.ht < lerp(w.b0, w.b1, k)) continue;
        const pu = on * hl + sq * hw + w.hl - Math.abs(u); if (pu <= 0) continue; const was = (ox - w.x) * w.nx + (oy - w.y) * w.ny, side = was < 0 ? -1 : 1, pn = sq * hl + on * hw + w.hw - n * side; if (pn <= 0) continue;
        const thru = was * n < 0; if (!thru && !BUMP.over(BUMP.carBox(v), w)) continue; if (thru && Math.abs(u) > w.hl) continue;
        const e = u < 0 ? -1 : 1, tip = (u < 0 ? w.e0 : w.e1) && Math.abs(u) > w.hl && pu < pn && pn > 0.5 && !carriesOn(w, e, near), end = tip && n < 0 && !groundAt(v.x, v.y, v.z).road; if (tip && !end && (n < 0 || px * w.nx + py * w.ny < -0.5)) continue; const nx = end ? w.dx * e : w.nx * side, ny = end ? w.dy * e : w.ny * side, pen = Math.min(end ? pu : pn, Math.max(0, most)); hit = true;
        if (px * nx + py * ny < -0.5) wide = w; px = nx; py = ny; v.x += nx * pen; v.y += ny * pen; const vn = v.vx * nx + v.vy * ny; if (vn >= 0) continue; v.vx -= vn * nx * 1.1; v.vy -= vn * ny * 1.1; if (-vn > hard) { hard = -vn; hx = v.x - nx * hw; hy = v.y - ny * hw; }
        if (!end && fast > 2) { let d = angDiff(Math.atan2(w.dx, -w.dy), v.a); if (Math.abs(d) > Math.PI / 2) d -= Math.sign(d) * Math.PI; if (Math.abs(d) < 0.9) v.a += d * Math.min(1, dt * 9); }      // it turns the nose down the road, so you slide along it
      } }
      if (!hit) break;
    }
    if (wide) { let d = angDiff(Math.atan2(wide.dx, -wide.dy), v.a); if (Math.abs(d) > Math.PI / 2) d -= Math.sign(d) * Math.PI; v.a += clamp(d, -dt * 2, dt * 2); }      // came down sideways on a ramp skinnier than the car is long. both walls push, so it swings around till it fits
    if (hard > 3) { sparks(hx, hy, v.z + 0.6, 5); impact(v, hard * 0.6); }
  }
  // does somebody else's wall pick up where this one quits? then that's a bend and not an end. e is which end, 1 or -1
  function carriesOn(w, e, near) {
    const x = w.x + w.dx * w.hl * e, y = w.y + w.dy * w.hl * e; return near.some(s => s.r.z && railWalls(s).some(o => o !== w && Math.abs((x - o.x) * o.nx + (y - o.y) * o.ny) < 0.6 && Math.abs((x - o.x) * o.dx + (y - o.y) * o.dy) < o.hl + 0.6 && ((o.x - x) * w.dx + (o.y - y) * w.dy) * e > 0));
  }
  function hitWalls(v) {
    if (v.z > 3.5) return; const near = query(v.x - 6, v.y - 6, v.x + 6, v.y + 6, "buildings").filter(b => !b.gas && !b.thin); if (!near.length) return;
    const off = (x, y, nx, ny, pen) => { v.x += nx * pen; v.y += ny * pen; const vn = v.vx * nx + v.vy * ny; if (vn >= 0) return; v.vx -= vn * nx * 1.32; v.vy -= vn * ny * 1.32; v.vx *= 0.86; v.vy *= 0.86; v.av += clamp(((x - v.x) * ny - (y - v.y) * nx) * -vn * 0.05, -2, 2); if (vn < -3) { sparks(x, y, v.z + 0.6, 6); impact(v, -vn); } if (vn < -6) v.knock = 0.3; };
    for (let it = 0; it < 3; it++) {
      let hit = false;
      for (const [x, y] of corners(v)) for (const b of near) { if (x < b.bb[0] || x > b.bb[2] || y < b.bb[1] || y > b.bb[3] || !inPoly(x, y, b.p)) continue; off(x, y, ...pushOut(x, y, b.p)); hit = true; break; }
      // and the other way around: the corner of the building in the side of the car
      for (const b of near) for (let i = 0; i < b.p.length; i += 2) { const x = b.p[i], y = b.p[i + 1]; if (Math.abs(x - v.x) + Math.abs(y - v.y) > v.len) continue; const h = BUMP.round(x, y, 0, BUMP.carBox(v)); if (h && h[2] > 0.001) { off(x, y, -h[0], -h[1], h[2]); hit = true; } }
      if (!hit) break;
    }
  }
  const dent = n => Math.max(0, n - 4);      // little bumps are free. everything in town breaks, so you'd lose a car just going down the street
  function impact(v, n) { if (v.spec.bike) RIDERS.spill(v, n); hurtCar(v, dent(Math.max(0, n - 4) * 1.9 / Math.sqrt(v.spec.mass)), null); if ((v.hitT || 0) < performance.now()) { v.hitT = performance.now() + 250; SFX.crash(v.x, v.y, n); if (v === car) { shake = Math.max(shake, Math.min(16, n * 0.6)); fire("crash", n); } } }
  // it's coming down. e is what got hit, bump.js handles how it falls
  const LIGHT = new Set(["stick", "cone", "wbarrel", "wgate"]);      // plastic. it slaps instead of crunching, and it doesn't hurt the car
  function smash(e, vx, vy) {
    const p = e.o, sp = Math.hypot(vx, vy); BUMP.knock(e, vx, vy); if (e.soft) return; if (LIGHT.has(e.k)) { BUMP.bits(e.x, e.y, (e.z0 || 0) + 0.3, 3, BUMP.tint(p), 3); return sp; } sparks(e.x, e.y, (e.z0 || 0) + 0.6, e.tree || e.k === "fence" ? 0 : e.ht > 3 ? 12 : 4); if (e.k === "fence" || e.tree) BUMP.bits(e.x, e.y, 0.5, e.tree ? 8 : 6, e.tree ? [0.3, 0.2, 0.12] : BUMP.tint(p));
    if (e.k === "hydrant" || e.k === "bighydrant" || e.k === "bigtoilet") for (let i = e.k === "hydrant" ? 1 : 2; i--;) fountains.push({ x: e.x, y: e.y, t: 40 });
    if (e.k === "lamp" || e.k === "finelamp" || e.k === "lotlamp" || e.k === "lantern" || e.k === "wtower") for (const c of WORLD.near(e.x, e.y, 4)) for (const l of c.lamps) if (l.off !== 1 && (l.lot || !l.wall) && Math.hypot(l.x - e.x, l.y - e.y) < (e.k === "wtower" ? 4 : 2.6)) { l.off = 1; flashes.push({ x: l.x, y: l.y, t: 0.15, r: 12, c: [3, 3, 4] }); }
    return sp;
  }
  // everything that isn't a building or a car. what breaks costs you some speed. what doesn't pushes back
  function hitProps(v) {
    const dt = BUMP.dt; let lean = false;
    for (const e of BUMP.near(v.x, v.y, v.len / 2 + 0.3)) {
      if (e.z1 < v.z + 0.15 || e.z0 > v.z + v.ht) continue; const h = BUMP.over(BUMP.carBox(v), e); if (!h) continue; const [nx, ny, pen, cx, cy] = h, sp = Math.hypot(v.vx, v.vy);
      if (e.soft) { if (sp > 1) smash(e, v.vx, v.vy); continue; }
      const vn = (v.vx - v.av * (cy - v.y)) * nx + (v.vy + v.av * (cx - v.x)) * ny, m = Math.sqrt(v.spec.mass || 1), gas = v === car && Math.abs(S.pedal || 0) > 0.3; let go = !e.solid && vn > e.hard / m;
      if (!e.solid && !go && gas) { lean = true; v.leanT = (v.leanT || 0) + dt; if (v.leanT > 0.45) { go = true; v.leanT = 0; } }      // too slow to snap it off, so you push till it gives
      if (go) { const k = clamp(1 - (1 - e.keep) / m, 0.25, 1), lost = sp * (1 - k); smash(e, v.vx + nx * 0.5, v.vy + ny * 0.5); if (v === car) fire("broke", e.k); v.vx *= k; v.vy *= k; hurtCar(v, dent(lost * 0.55), null, cx, cy); if (LIGHT.has(e.k)) SFX.slap(cx, cy, sp); else SFX.crash(cx, cy, 3 + lost); if (e.keep < 0.8 && sp > 8) v.av += clamp(((cx - v.x) * ny - (cy - v.y) * nx) * -lost * 0.06, -1.2, 1.2); if (v === car) { shake = Math.max(shake, Math.min(14, lost * 0.8)); fire("crash", lost); } continue; }
      v.x -= nx * pen; v.y -= ny * pen; const n = v.vx * nx + v.vy * ny; if (n > 0) { v.vx -= nx * n * 1.25; v.vy -= ny * n * 1.25; if (n > 3) { impact(v, n); sparks(cx, cy, v.z + 0.7, 4); } if (n > 6) v.knock = 0.3; }
    }
    if (!lean) v.leanT = Math.max(0, (v.leanT || 0) - dt * 0.5); BUMP.trample(v);
  }
  // still stuck inside something after all that? then you get set down next to it
  let wedge = 0, boxed = 0, ways = 0; const wedgeAt = [0, 0], boxAt = [0, 0];
  function unstick(dt) {
    if (car === player || S.dead || car.pit || car.sinking || car.roast > 0 || car.air && car.air < 5) { wedge = boxed = ways = 0; return; } const gas = Math.abs(S.pedal || 0) > 0.4;
    if (Math.hypot(car.x - wedgeAt[0], car.y - wedgeAt[1]) > 0.8) { wedge = 0; wedgeAt[0] = car.x; wedgeAt[1] = car.y; }
    if (Math.hypot(car.x - boxAt[0], car.y - boxAt[1]) > 3.5) { boxed = ways = 0; boxAt[0] = car.x; boxAt[1] = car.y; }
    if (!gas) return; wedge += dt; boxed += dt; ways |= S.pedal > 0 ? 1 : 2; const box = boxed > 6 && ways === 3;      // gas and reverse both tried for six seconds and you're still in the same spot
    if (wedge < 1.6 && !box) return; wedge = 0; if (!box && !BUMP.hits(car, car.x, car.y, car.a, -0.12)) return; const q = BUMP.open(car, box ? 5 : 1); if (!q) return;
    boxed = ways = 0; car.x = q[0]; car.y = q[1]; car.vx = car.vy = car.av = 0; BUMP.stats.freed++; HUD.toast("popped you loose");
  }
  const rolls = a => a.mode === "lane" || a.mode === "lot";      // somebody's driving it down a line we drew: a street, or the way out of a parking lot
  const onLine = a => rolls(a.spec.tow && a.rig || a);      // a trailer goes by whoever's pulling it
  function loosen(a, t = 0.6) { if (!rolls(a)) return; if (a.lot) PARK.drop(a); if (a.into) PARK.miss(a); a.mode = "free"; a.idle = 0; a.stuck = 0; a.slick = Math.max(a.slick || 0, t); a.jerk = 0; }
  // b just got hit, and it's not you. the tires let go for a bit, so a shove keeps shoving and a tap on the back corner brings the tail around.
  // k is how much a counts against b, so a hatchback doesn't do much to a bus
  function bump(a, b, nx, ny, rel, cx, cy) {
    const [fx, fy] = fwd(b.a), k = clamp(1.3 * a.spec.mass / b.spec.mass, 0, 1), across = nx * -fy + ny * fx, along = ((cx - b.x) * fx + (cy - b.y) * fy) / (b.len / 2), sp = Math.hypot(b.vx, b.vy); if (rel < 0.4) return;
    b.slick = Math.max(b.slick || 0, (0.6 + Math.min(rel, 8) * 0.14) * k); if (Math.abs(across) < 0.6 || k < 0.5) return;
    if (along < -0.35 && sp > 6) { const w = -Math.sign(across), want = Math.min(3.4, 2 + rel * 0.3) * k; if (b.av * w < want) b.av = w * want; b.slick = Math.max(b.slick, 1.5 * k); b.jerk = 0; }      // pit
    else if (b.driver) { const j = Math.min(0.38, 0.08 + rel * 0.08) * k; if (j > Math.abs(b.jerk || 0)) b.jerk = Math.sign(across) * j; }                               // they yank the wheel away from you
  }
  // a traffic car that's been hit. once it quits sliding it goes back to its lane if it's still pointed down the road, and stops if it isn't
  function shaken(v, dt) {
    if (!v.driver || v.dead || v.mission || v.burn || v.sinking || v.air || S.enter && S.enter.v === v) return drive(v, 0, 0, v.dead || !v.driver, dt); if (v.trip && RIDERS.go(v, dt)) return; if (v.slick > 0) return drive(v, v.jerk ? 0.15 : 0, v.jerk || 0, false, dt);
    v.jerk = 0; const sp = v.speedF || 0; if (sp > 3 && v.road && v.hp > v.spec.hp * 0.45 && NPC.rejoin(v, true)) return; drive(v, sp > 0.5 ? -0.35 : 0, 0, false, dt);
  }
  // one of them's a friend's car (net.js). their phone is what moves it, so all we ever change is our own side. their phone does the same with theirs
  function friendly(a, b, [nx, ny, best, cx, cy]) {
    if (a.away && b.away) return; if (a.away) { [a, b] = [b, a]; nx = -nx; ny = -ny; } b = b.spec.tow && b.rig || b;      // now a is ours, b is theirs, n points at them
    const you = a === car, ma = a.spec.mass, mb = b.spec.mass, t = ma + mb, rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rolls(a)) { if (rel < 1.2) return; loosen(a); }
    const k = you ? 0.5 : 1; a.x -= nx * best * k; a.y -= ny * best * k; hitWalls(a); if (you) a.rub = 0.6; if (a.parked) a.parked = null; if (rel <= 0.2 || you && !NET.fresh(b, rel)) return;
    knockBack(a, -nx * rel * 1.28 * mb / t, -ny * rel * 1.28 * mb / t, clamp(-((cx - a.x) * ny - (cy - a.y) * nx) * rel * 0.06 * mb / t, -2.4, 2.4), rel, cx, cy);
    if (you) NET.hit(b, nx * rel * 1.28 * ma / t, ny * rel * 1.28 * ma / t, clamp(((cx - b.x) * ny - (cy - b.y) * nx) * rel * 0.06 * ma / t, -2.4, 2.4), rel, cx - b.x, cy - b.y); else bump(b, a, -nx, -ny, rel, cx, cy);
  }
  // your side of a hit with a friend. it's fun and not a fight, so it hardly costs any health
  function knockBack(v, jx, jy, spin, rel, cx, cy) {
    v.vx += jx; v.vy += jy; v.av += spin; if (rel > 4) v.knock = clamp(rel * 0.04, 0.3, 0.6); if (rel <= 3) return;
    sparks(cx, cy, v.z + 0.6, Math.min(16, rel)); SFX.crash(cx, cy, rel); hurtCar(v, dent((rel - 2.5) * 0.8), null, cx, cy); if (v === car) { shake = Math.max(shake, Math.min(16, rel * 0.7)); fire("crash", rel); }
  }
  // a friend's car knocks down the same things here that it does on their screen
  function plow(v) { const sp = Math.hypot(v.vx, v.vy); if (sp < 1 || v.dead) return; for (const e of BUMP.near(v.x, v.y, v.len / 2 + 0.3)) if (!e.solid && e.z1 > v.z + 0.15 && e.z0 < v.z + v.ht && (e.soft || sp > e.hard / Math.sqrt(v.spec.mass || 1)) && BUMP.over(BUMP.carBox(v), e)) smash(e, v.vx, v.vy); BUMP.trample(v); }
  // the whole box, corners included
  function carsCollide(dt) {
    for (const a of cars) {
      const act = a === car || a.cop || (!onLine(a) && Math.abs(a.vx) + Math.abs(a.vy) > 0.4); if (!act) continue;
      for (const b of NPC.near(a.x, a.y, 9)) {
        if (b === a || b === a.rig || b.isPed || b.spec === undefined || Math.abs(a.z - b.z) > 2 || (b.id < a.id && (b === car || b.cop || (!onLine(b) && Math.abs(b.vx) + Math.abs(b.vy) > 0.4)))) continue;
        const N = BUMP.over(BUMP.carBox(a), BUMP.carBox(b)); if (!N) continue; if (a === car || b === car) car.rub = 0.6;      // leaning on somebody: you get all your steering back
        if (a.away || b.away) { friendly(a, b, N); continue; }
        const [nx, ny, best, cx, cy] = N, ma = a.spec.mass, mb = b.spec.mass * (b.dead ? 1.3 : 1), t = ma + mb, give = onLine(b) ? 1 : mb / t; a.x -= nx * best * give; a.y -= ny * best * give; if (give < 1) { b.x += nx * best * ma / t; b.y += ny * best * ma / t; hitWalls(b); }
        const av = a.vx * nx + a.vy * ny, bv = b.vx * nx + b.vy * ny, rel = av - bv; if (rel <= 0.2) continue; if (onLine(b)) { if (rel < 1.2 && a !== car) { a.vx *= 0.8; a.vy *= 0.8; continue; } loosen(b.spec.tow ? b.rig : b); } if (b.parked) b.parked = null;
        const J = rel * 1.28 / t; a.vx -= nx * J * mb; a.vy -= ny * J * mb; b.vx += nx * J * ma; b.vy += ny * J * ma; const sa = (cx - a.x) * ny - (cy - a.y) * nx, sb = (cx - b.x) * ny - (cy - b.y) * nx; a.av -= clamp(sa * rel * 0.06 * mb / t, -2.4, 2.4); b.av += clamp(sb * rel * 0.09 * ma / t, -3, 3);
        if (b !== car && !(a.cop && b.cop)) { if (a.vx * nx + a.vy * ny > 0 || a === car) bump(a, b, nx, ny, rel, cx, cy); } if (a !== car && b === car) bump(b, a, -nx, -ny, rel, cx, cy);
        if (a === car || b === car) { const o = a === car ? b : a; if (o.driver) fire("bump", o, rel, (a === car ? av : -bv) > rel * 0.4); }
        if (rel > 4) a.knock = b.knock = clamp(rel * 0.04, 0.3, 0.6);
        if (rel > 3) {
          sparks(cx, cy, a.z + 0.6, Math.min(16, rel)); SFX.crash(cx, cy, rel); const mine = a === car || b === car, push = (a === car ? av : -bv) > rel * 0.3, by_ = mine && push ? player : null; hurtCar(a, dent((rel - 2.5) * 1.9 * mb / t) * (a === car && b.cop ? 0.3 : 1), b === car && push ? player : null, cx, cy); hurtCar(b, dent((rel - 2.5) * 2.4 * ma / t) * (b === car && a.cop ? 0.3 : 1), by_, cx, cy); if (a.spec.bike) RIDERS.spill(a, rel); if (b.spec.bike) RIDERS.spill(b, a === car && !a.spec.bike ? rel * 1.6 : rel);
          if (mine) { const o = a === car ? b : a; if (o.cop && S.stars < 5) o.ease = S.stars < 3 ? 5 : 3; shake = Math.max(shake, Math.min(16, rel * 0.7)); fire("crash", rel); if (o.driver && !o.ex && rel > 5 && (a === car ? av : -bv) > rel * 0.5) crime(o.cop ? 0.18 : 0.06, 1); if (o.driver && !o.cop && o.temper < 0.25) o.panic = 5; }
        }
      }
    }
  }
  function hurtCar(v, n, by, hx, hy) {
    if (n <= 0 || v.dead || v.away) return; if (v.spec.tow) return TOW.hurt(v, n); if (v === car) n *= (v.armorK || 1) * 0.62;      // your car takes a little less than everyone else's. it's more fun
    v.hp -= n; if (v === car && !SAVE.crime) v.hp = Math.max(v.hp, v.spec.hp * 0.3); if (v === car) fire("hurtCar", n); if (hx !== null) WRECK.hit(v, n, hx, hy);
    if (v.hp <= 0 && !v.burn) { v.burn = v.driver && v !== car ? 2 + Math.random() * 2 : 4; v.by = by; if (v === car) HUD.toast("it's on fire. get out."); }
  }
  function wreck(v) { if (v.spec.bike && v.driver && v !== car) RIDERS.spill(v, 19, true); v.dead = 1; v.hp = 0; v.burn = 0; v.siren = 0; v.mode = "free"; v.cop = 0; S.stats.wrecked++; if (v === car) { leave(true); thrown(player, v.x, v.y, 200, null); } v.driver = 0; if (!v.spec.tow) WRECK.burst(v); boom(v.x, v.y, v.z, v.by || null, v.type === "ttank" ? 2.2 : 1); v.vz = 5; v.av += rand(-3, 3); }
  function carUpkeep(v, dt) {
    if (v.spec.tow && !v.dead && !v.burn && !v.sinking) return;
    if (v.dead) { if ((v.smolder = (v.smolder ?? 26) - dt) > 0 && Math.random() < dt * 7) smoke(v.x, v.y, v.z + 1, 0.5, 0.04, 0.7); if (v.smolder > 14 && Math.random() < dt * 14) R3.puff({ x: v.x + rand(-0.8, 0.8), y: v.y + rand(-0.8, 0.8), z: v.z + 0.8, vx: 0, vy: 0, vz: 2, life: 0.5, size: 0.5, grow: 0.5, r: 4, g: 1.4, b: 0.2, a: 0.9, add: 1 }); if (v.smolder > 14) R3light.push([v.x, v.y, 13, 2.2, 0.9, 0.2]); return; }
    const k = v.hp / v.spec.hp, [fx, fy] = fwd(v.a); if (k < 0.5 && Math.random() < dt * (k < 0.25 ? 16 : 6)) smoke(v.x + fx * v.len * (v.spec.rear ? -0.36 : 0.36), v.y + fy * v.len * (v.spec.rear ? -0.36 : 0.36), v.z + 1, 0.4, k < 0.25 ? 0.06 : 0.4);
    if (v.burn) { if (Math.random() < dt * 34) R3.puff({ x: v.x + fx * v.len * 0.3 + rand(-0.6, 0.6), y: v.y + fy * v.len * 0.3 + rand(-0.6, 0.6), z: v.z + 1, vx: v.vx * 0.6, vy: v.vy * 0.6, vz: 2.6, life: 0.55, size: 0.55, grow: 0.7, r: 4.5, g: 1.6, b: 0.25, a: 1, add: 1 }); R3light.push([v.x, v.y, 14, 2.6, 1.1, 0.25]); if ((v.burn -= dt) <= 0) wreck(v); else if (v.burn < 2.5 && v.driver && v !== car && Math.hypot(v.vx, v.vy) < 3) eject(v); }
    if (v.sinking > 1.3 && v === car) swimOut(v); else if (v.sinking > 1.3 && v.driver && !v.away && !v.mission && !v.cop && v.type !== "cop" && v.type !== "swat") eject(v, true);
    if (v.sinking > 2.4 && v.type === "ratrod") { const q = snapToRoad(...(v.shore || [v.x, v.y])); v.shore = null; dryOff(v, q.x, q.y, q.z || 0, q.a); return; }
    if (v.sinking > 2.4) v.gone = 1;
  }
  const R3light = []; hooks.frame.push(() => { for (const l of R3light) R3.light(...l); R3light.length = 0; });

  // ---------------------------------------------------------------- people getting hurt
  // (dx, dy) is which way it pushed them, `up` is an explosion. flop.js does the falling. it shows up right after the title does, till then they just lie down
  const flops = () => typeof FLOP !== "undefined";
  function hurt(p, n, dx = 0, dy = 0, by = null, up = 0) { flops() ? FLOP.hurt(harm, p, n, dx, dy, by, up) : harm(p, n, dx, dy, by); }
  function harm(p, n, dx, dy, by) {
    if (p.down || p.away || S.dead && p === player) return;
    if (p === player) { if (S.god) return; if (S.fed > 0) n *= 0.6; const a = Math.min(S.armor, n * 0.75); S.armor -= a; p.hp -= n - a; env.hurt = Math.min(0.8, env.hurt + n * 0.012); if (p.hp <= 0) die("wasted"); return; }
    if (p.alien) return ALIENS.hurt(p, n, dx, dy); if (p.safe) { const l = Math.hypot(dx, dy) || 1; p.spook = 5; p.fx = dx / l || 1; p.fy = dy / l; return SFX.scream(p); }      // some people you can't hurt. they just run
    if (p.picket) CROWBAR.scatter("that's not how a protest works. everybody left.");
    if (p.hoa !== undefined) HOOPS.hit(p, dx, dy);
    if (p.league) LEAGUE.quit(p.league, p.x - dx, p.y - dy);
    if (p.brawl) BRAWL.scatter(p.brawl.b, "that's not how this works. everybody left.");      // a gun or a car. fists go through BRAWL.punch
    p.hp -= n; blood(p.x, p.y, p.z, Math.min(9, 3 + n / 10), dx, dy); if (p.cop && by === player) crime(0.5);
    if (p.hp <= 0) { p.down = 1; p.downT = 0; const l = Math.hypot(dx, dy); if (l > 0.5) p.a = Math.atan2(-dx, dy); p.x += dx * 0.07; p.y += dy * 0.07; R3.splat(p.x, p.y, rand(0.7, 1.2), p.z, 0.13, 0.006, 0.006, 0.8); fire("killed", p, by); if (by === player) { S.stats.hit++; crime(p.cop ? 1 : 0.55); if (Math.random() < 0.45) drop("cash", p.x + rand(-1, 1), p.y + rand(-1, 1), p.z, { n: 5 + Math.random() * 60 | 0 }); if (p.cop && Math.random() < 0.6) drop("gun", p.x + 0.8, p.y, p.z, { gun: "pistol" }); } }
    else if (p.walk || p.job === "shop" || p.job === "mow") { p.flee = 6; const l = Math.hypot(dx, dy) || 1; p.fx = dx / l || 1; p.fy = dy / l; SFX.scream(p); }
  }
  // something with wheels hits somebody. true if it took them off their feet
  function ram(p, v, n, by = null) { if (flops()) return FLOP.ram(harm, p, v, n, by); harm(p, n, v.vx, v.vy, by); SFX.thud(p.x, p.y); return false; }
  function carsVsPeople() {
    for (const v of cars) {
      const sp = Math.hypot(v.vx, v.vy); if (sp < 2.2) continue; const [fx, fy] = fwd(v.a);
      const lane = (onLine(v) || v.away || v.trip) && !v.panic, mean = lane && (v.call || v.nuts === "gta"), see = lane && !mean ? sp * 0.45 : 0;
      for (const p of NPC.near(v.x, v.y, Math.max(5, v.len / 2 + 0.5) + see)) { if (!p.isPed || p.down || p.hidden || p.aboard || p.climb && p.climb.v === v || Math.abs((p.z || 0) - v.z) > 1.8 || p === player && p.z + (p.hop || 0) > v.z + v.ht * 0.5 || (v.cop && p.cop)) continue; const dx = p.x - v.x, dy = p.y - v.y, ahead = dx * fx + dy * fy; if (ahead > v.len / 2 + 0.25 + (p === player ? 0 : see) || ahead < -v.len / 2 - 0.25 || Math.abs(dx * -fy + dy * fx) > v.wid / 2 + 0.2) continue;
        // a siren, or an actual gta player. they don't even slow down. missions and your own people get missed
        if (mean && p !== player) { if (p.mission || p.gig || p.rig || p.crew) { const k = Math.sign(dx * -fy + dy * fx) || 1; p.spook = 2; p.fx = -fy * k; p.fy = fx * k; continue; } ram(p, v, Math.max(40, sp * 5.2)); continue; }
        if (lane && p !== player) { if (p.walk || p.job === "shop") { const k = Math.sign(dx * -fy + dy * fx) || 1; p.flee = 0.5; p.fx = -fy * k; p.fy = fx * k; } continue; }      // regular traffic doesn't run people over. they jump back
        if (v.ex && p !== player) continue;      // the ex only has eyes for you
        const n = sp < 4 ? 4 : sp * 5.2; if (p === player && (S.ouch || 0) > performance.now()) continue; if (p === player) S.ouch = performance.now() + 500; ram(p, v, p === player ? sp * 2.6 : n, v === car || v === car.rig ? player : null); if (v === car) { v.vx *= 0.97; v.vy *= 0.97; fire("crash", 2); } if (!p.down) { p.x += v.vx * 0.09; p.y += v.vy * 0.09; } }
    }
  }
  // put the driver out on the street. side is which door, -1 is theirs, 1 is the passenger's. if you don't say, it's whichever one opens
  function eject(v, fast, side) {
    if (!v.driver) return null; const D = window.DOORS; loosen(v, 0); v.driver = 0; if (v.mode === "cop") v.mode = "free"; const k = side || (D && D.tight(v, -1) && !D.tight(v, 1) ? 1 : -1), [fx, fy] = fwd(v.a), x = v.x - fy * k * (v.wid / 2 + 0.7), y = v.y + fx * k * (v.wid / 2 + 0.7), p = makePerson(x, y, v.who ? Object.assign(v.who, { z: v.z, a: v.a, x, y }) : { z: v.z, a: v.a }); v.who = null; people.push(p); if (v.type === "cop" || v.type === "swat") { v.cop = 0; makeCop(p, v.type === "swat"); } else { NPC.joinWalk(p); p.flee = fast ? 5 : 2.5; const l = Math.hypot(p.x - v.x, p.y - v.y) || 1; p.fx = (p.x - v.x) / l; p.fy = (p.y - v.y) / l; } if (D && D.can(v) && Math.hypot(v.vx, v.vy) < 5) D.out(p, v, k, fast ? 0.5 : 0.8); return p;
  }

  // ---------------------------------------------------------------- getting in and out
  // the rat rod always comes back: out of the water by itself, from wherever it is with the button in the pause menu, or back in its spot once you've left it somewhere (keepCars)
  function dryOff(v, x, y, z, a) { Object.assign(v, { x, y, z, a, vx: 0, vy: 0, vz: 0, av: 0, sinking: 0, dead: 0, burn: 0, hp: v.spec.hp, gone: 0, pitch: 0, roll: 0, nose: 0, tip: 0, air: 0, climb: 0, bob: 0, pit: null, smolder: undefined, parked: null, mode: v === car ? "player" : "free" }); }
  function bringCar(type = "ratrod") {
    let v = cars.find(c => c.type === type && !c.gone && !c.away && !c.half); if (v && v === car) return "you're in it"; if (S.stars) return "lose the cops first"; if (S.dead || S.busted || S.enter) return "hang on a second"; if (v && v.driver) v.driver = 0;
    const s = snapToRoad(player.x, player.y), spot = curb({ x: player.x, y: player.y }, -1.1); if (!v) { v = makeVehicle(type, 0, 0, 0, { lock: 0, keep: 1 }); cars.push(v); } v.keep = 1; let [x, y] = [spot.x, spot.y];
    for (let k = 0; k < 6; k++) { const o = k * 5.5, tx = spot.x + Math.sin(s.a) * o, ty = spot.y - Math.cos(s.a) * o; if (!cars.some(c => c !== v && Math.hypot(c.x - tx, c.y - ty) < 4.6) && Math.hypot(player.x - tx, player.y - ty) > 1.7) { x = tx; y = ty; break; } }
    dryOff(v, x, y, spot.z || 0, s.a); return "";
  }
  // cars that always come back. one of each, and when it isn't with you it's in its spot, fixed. to add one, add a line: what it is, its color (0 for the usual), and where it waits
  const KEPT = [["ratrod", 0, { x: -2559.2, y: 765.5, a: Math.PI }], ["sxs", 0, { x: -2556.8, y: 765.5, a: Math.PI }], ["cart", 0, { x: -1843.4, y: -694, a: 0 }], ["getter", 0, { x: -2581, y: 753.9, a: -Math.PI / 2 }], ["dreamsicle", 0, { x: -2581.4, y: 757.1, a: -Math.PI / 2 }], ["whale", 0, { x: -2555, y: 782.5, a: -Math.PI / 2 }], ["heeler", 0, { x: -2439.6, y: -646, a: 0 }]], NEARBY = 250; let keptT = 0, wasX = null, wasY = 0;
  function keepCars(dt) {
    const hop = wasX !== null && Math.hypot(player.x - wasX, player.y - wasY) > 60; wasX = player.x; wasY = player.y;      // you jumped across town or woke up somewhere, so nothing's on screen yet
    if ((keptT -= dt) > 0 && !hop || S.dead || S.busted || S.enter) return; keptT = 0.5;
    for (const [type, color, at] of KEPT) {
      let v = cars.find(c => c.type === type && !c.away && !c.gone && !c.half); if (v && (v === car || v.mission)) continue;
      const off = q => Math.hypot(q.x - player.x, q.y - player.y), out = q => hop || NPC.hiddenSpot(q.x, q.y, 6);
      if (v && (!v.dead && (off(v) < NEARBY || v.hp >= v.spec.hp && !v.sinking && Math.hypot(v.x - at.x, v.y - at.y) < 7) || off(v) < 60 || !out(v)) || !out(at)) continue;      // leave it where you parked it till you're gone. a wreck goes sooner, 60 meters and out of sight
      const [fx, fy] = fwd(at.a), to = [0, -5, 5].map(o => ({ x: at.x + fx * o, y: at.y + fy * o })).find(q => off(q) > 4 && !cars.some(c => c !== v && Math.hypot(c.x - q.x, c.y - q.y) < (Math.abs((c.x - at.x) * fy - (c.y - at.y) * fx) > 1.9 ? 2.2 : 4.6))); if (!to) continue;      // somebody's in the spot, so a length up or back from it
      if (!v) { v = makeVehicle(type, to.x, to.y, at.a, { lock: 0, ...(color ? { color } : {}) }); cars.push(v); } v.keep = 1; v.driver = 0; dryOff(v, to.x, to.y, 0, at.a);
    }
  }
  function nearestCar() { let b = null, bd = 3.4; const low = high() ? HOP.ground : player.z; for (const v of cars) { if (v.dead || v.away || v.sinking || v.spec.tow || Math.abs(v.z - low) > 2) continue; const [fx, fy] = fwd(v.a), dx = player.x - v.x, dy = player.y - v.y, f = clamp(dx * fx + dy * fy, -v.len / 2, v.len / 2), d = Math.hypot(dx - fx * f, dy - fy * f) - v.wid / 2, k = v.mission ? d - 2 : d; if (d < 3.4 && k < bd) { bd = k; b = v; } } return b || DIGGER.near(player); }   // the mission's car wins a close call
  function useDoor() {
    if (S.dead || S.enter || S.up || S.out || player.climb) return; if (RANGE.on) return RANGE.stop();
    if (car.sinking) return swimOut(car);
    if (car !== player) { if (car.noExit) return HUD.toast(car.noExit); const v = car, sp = Math.hypot(v.vx, v.vy); leave(); if (sp > 7) { hurt(player, (sp - 5) * 1.6, 0, 0, null); player.vx = v.vx * 0.5; player.vy = v.vy * 0.5; } return; }
    if (S.mount) return CREW.off(); const v = nearestCar(); if (!v) return MISSIONS.reach() || CREW.on(); if (v.noEnter) return HUD.toast(v.noEnter);
    if (v.driver && Math.hypot(v.vx, v.vy) > 9) { if (HOP.on) HUD.toast("going too fast to climb in. wait till they slow down.", 3); return; } const k = (player.x - v.x) * Math.cos(v.a) + (player.y - v.y) * Math.sin(v.a) < 0 ? -1 : 1, door = !v.prop && DOORS.can(v) && !DOORS.tight(v, k); S.enter = { v, t: v.driver ? 0.55 : 0.3, k: door ? k : 0, run: 0 }; if (rolls(v)) { loosen(v, 0); v.vx *= 0.3; v.vy *= 0.3; } if (!v.spec.bike && !door) SFX.door(v.x, v.y);
  }
  // the car goes down, you don't. it lets you out by itself, or sooner with the get out button. the rat rod turns up back on the road you left
  function swimOut(v) {
    v.shore = S.lastSafe; leave(true); player.vx = v.vx * 0.5; player.vy = v.vy * 0.5; if (sinksAt(player.x, player.y, player.z)) player.sunk = 1.3; S.swim = 0.01; fire("exit", v);
    HUD.toast(v.type === "ratrod" ? "you can swim. the rat rod can't. it'll be back up on the road." : "the car lives there now. swim for it.", 4);
  }
  // over to the door you're closest to, pull it open, climb in. if somebody's in there they go out the other side
  function getIn(dt, m) {
    const e = S.enter, v = e.v; if (v.gone || v.dead || !cars.includes(v) || dist(v, player) > 7) { S.enter = null; return; } player.vx = player.vy = 0; if (player.climb) return;
    const [x, y] = DOORS.spot(v, e.k), dx = x - player.x, dy = y - player.y, d = Math.hypot(dx, dy); if (m < 0.2) e.let = 1; else if (e.let && m > 0.5) { S.enter = null; return; }      // you were already pushing the stick when you hit the button. let go and push it again and you've changed your mind
    if (d > 0.12 && (e.run += dt) < 1.3) { const s = Math.min(d, 6.6 * dt); player.x += dx / d * s; player.y += dy / d * s; player.a += angDiff(Math.atan2(dx, -dy), player.a) * Math.min(1, dt * 14); BUMP.around(player, x, y, 5, dt, 0.24); player.phase += dt * 14; player.amp = 1; player.z += (groundAt(player.x, player.y, player.z).z - player.z) * Math.min(1, dt * 12); return; }
    const had = v.driver; if (had) { e.had = v.cop || v.type === "cop" ? 2 : 1; const k = DOORS.tight(v, -e.k) ? e.k : -e.k; eject(v, true, k); } DOORS.into(player, v, e.k, (had ? 0.72 : 0.62) + (e.k > 0 ? 0.12 : 0), () => { if (S.enter === e) finishEnter(); });
  }
  function finishEnter() {
    const v = S.enter.v, far = S.enter.far, had = S.enter.had || v.driver && (v.cop || v.type === "cop" ? 2 : 1); S.enter = null; if (player.climb) DOORS.finish(player); if (v.dead || !far && dist(v, player) > 7 || v.prop && v.prop.o.hit) return; if (v.prop) DIGGER.wake(v);
    if (had) { eject(v, true); if (!v.ron && !v.ex) { crime(had > 1 ? 1.3 : 0.4); SFX.scream(v); } } else if (v.type === "cop" && !v.mission) crime(0.8); else if (v.lock && v.parked && !v.mission) { SFX.alarm(v); crime(0.15); }
    const cold = !had && !v.driver && v.mode !== "lane" && !v.hush && Math.hypot(v.vx, v.vy) < 2;      // nobody was in it, so you have to start it. somebody else's is already running, and so's one they only hopped out of for a second
    if (v.parked) v.parked = null; loosen(v, 0); v.driver = 1; v.mode = "player"; v.trip = v.way = v.plan = null; v.wild = v.halt = v.nuts = 0; v.idle = 0; v.cop = 0; player.hidden = 1; v.sig = 0; S.run = S.swim = S.hopV = player.hop = 0; car = v; S.last = v; HUD.carName(v.spec.name); SFX.engineOn(v, cold); fire("enter", v);
  }
  // lights, blinkers and a hop. gta 6 has buttons for all three
  function lights() { if (car !== player) { car.lamp = car.lit ? 0 : 1; SFX.tick(); } }
  // only the rat rod's comes down
  function roof() { if (car === player || S.dead || S.busted) return; if (!RATROD.flip(car) && !car.dead) HUD.toast("this one doesn't have a top that comes down. the rat rod does", 2.5); }
  function blink(k) { if (car === player) return; car.sig = car.sig === k ? 0 : k; S.sigA = car.a; SFX.tick(); }
  const high = () => typeof HOP === "undefined" ? null : HOP;      // hop.js shows up right after the title does. till then a jump's just up
  function jump() { if (HOOPS.hop() || RANGE.on || CROWBAR.job || SUIT.job) return; if (car !== player || player.hop || S.hopV || S.enter || S.up || S.out || S.dead || S.busted || S.swim || S.carry) return; if (!high() || HOOPS.on) S.hopV = S.mount ? 6.4 : 5; else HOP.leap(S.ix || 0, S.iy || 0, Math.hypot(S.ix || 0, S.iy || 0), S.pace || 0); }
  function leave(force) {
    const v = car; if (v === player) return; const [fx, fy] = fwd(v.a); let x = v.x, y = v.y, k = 0; for (const [s, f] of [[-1, 0.3], [1, 0.3], [0, -1], [0, 1]]) { const d = s ? v.wid / 2 + 0.6 : v.len / 2 + 0.7; x = v.x + (s ? -fy * s * d : fx * f * d) + (s ? fx * f : 0); y = v.y + (s ? fx * s * d : fy * f * d) + (s ? fy * f : 0); k = s; if (!buildingAt(x, y) && Math.abs(groundAt(x, y, v.z).z - v.z) < 1 && !(s && !force && DOORS.can(v) && DOORS.tight(v, s))) break; }
    player.x = x; player.y = y; player.z = v.z; player.a = v.a; player.hidden = 0; player.vx = player.vy = 0; v.driver = 0; v.mode = "free"; v.siren = 0; v.sig = 0; v.lamp = undefined; car = player; SFX.engineOff(); if (!force) { const slow = k && DOORS.can(v) && Math.hypot(v.vx, v.vy) < 3; if (slow) DOORS.out(player, v, k, 0.55); else if (!v.spec.bike) SFX.door(v.x, v.y); fire("exit", v); }
  }

  // ---------------------------------------------------------------- walking
  function walk(dt) {
    const H = high(); if (H) H.carry(); if (H && S.enter && (H.on || S.leap)) { H.off(); S.leap = S.hopV = 0; } if (S.enter) player.hop = Math.max(0, (player.hop || 0) - dt * 6);
    let ix = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + pad.x, iy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0) + pad.y + touch.y; ix += touch.x; const m = Math.hypot(ix, iy);
    if (player.climb && !S.enter) { player.vx = player.vy = 0; return; } if (S.enter && S.enter.k) return getIn(dt, m);
    if (S.enter) { S.enter.t -= dt; const v = S.enter.v, dx = v.x - player.x, dy = v.y - player.y; player.a = Math.atan2(dx, -dy); player.vx = player.vy = 0; player.amp *= 0.8; if (m > 0.3 && S.enter.t > 0.35) S.enter = null; else if (S.enter.t <= 0) finishEnter(); return; }
    if (m > 1) { ix /= m; iy /= m; } { const up = env.camMode >= 2 ? camBase : 0, c = Math.cos(up), s = Math.sin(up); [ix, iy] = [ix * c - iy * s, ix * s + iy * c]; }
    S.shiftT = keys.run || Math.hypot(touch.x, touch.y) > 0.97 ? (S.shiftT || 0) + dt : 0;      // shift runs, keep holding it to sprint, same as the left stick click. on a phone it's the stick pushed all the way
    const up = S.leap || H && H.on, gz = H ? H.ground : player.z, pool = up ? 0 : DIP.deep(player.x, player.y, gz), wet = !up && !player.hop && (pool > DIP.OVER || sinksAt(player.x, player.y, gz)), M = S.mount, run = keys.run || S.run || Math.hypot(touch.x, touch.y) > 0.1 || M && pad.gas > 0.3, sp = wet ? (M ? (run ? 7 : 4.5) : S.run > 1 || S.shiftT > 0.35 ? 5 : run ? 3.8 : 2.3) : (M ? (run ? 20 : 9) : (S.run > 1 || S.shiftT > 0.35 ? 8 : run ? 6.4 : 3.6) * (S.fed > 0 ? 1.45 : 1)) * ((env.flood || 0) > 0.05 || pool > 0.15 ? 0.7 : 1) * (S.carry ? 0.78 : 1) * HOOPS.pace, k = S.leap ? Math.min(1, dt * (m > 0.1 ? 3 : S.leap > 1 ? 4 : 0)) : Math.min(1, dt * (M ? (m > 0.1 ? 3.4 : 6) : 11)), pad_ = M ? 0.9 : 0.3;
    S.ix = ix; S.iy = iy; S.pace = sp; player.vx += (ix * sp - player.vx) * k; player.vy += (iy * sp - player.vy) * k; const v = Math.hypot(player.vx, player.vy); let x = player.x + player.vx * dt, y = player.y + player.vy * dt;
    if (M && gz < 3) for (const [ox, oy] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) { const b = buildingAt(x + ox, y + oy); if (b) { const [nx, ny, pen] = pushOut(x + ox, y + oy, b.p); if (pen < 2) { x += nx * pen; y += ny * pen; } } }
    for (let i = 0; i < 2; i++) { const b = buildingAt(x, y); if (b && gz < 3) { const [nx, ny, pen] = pushOut(x, y, b.p); x += nx * (pen + 0.3); y += ny * (pen + 0.3); } }
    if (M && v > 6) for (const e of BUMP.near(x, y, 1)) if (!e.solid && v > e.hard + 3 && e.z1 > player.z + (player.hop || 0) + 0.2 && BUMP.round(x, y, pad_, e)) { smash(e, player.vx, player.vy); if (!e.soft) { player.vx *= e.keep; player.vy *= e.keep; SFX.crash(x, y, 4); } }      // a dog that size goes through fences
    if (up) { const q = HOP.slide(x, y, pad_); if (gz >= 3 || !buildingAt(...q)) [x, y] = q; } else { const ox = player.x, oy = player.y; player.x = x; player.y = y; BUMP.around(player, x, y, 0, 0, pad_); x = player.x; y = player.y; player.x = ox; player.y = oy; }
    const g = { ...groundAt(x, y, gz) }; if (up) HOP.settle(x, y, g.z, dt, z => sinksAt(x, y, z)); else { if (pool > DIP.OVER) g.z = Math.max(g.z, DIP.top()); if (g.z < player.z - 1.3 || g.z > player.z + 0.7 && pool <= DIP.OVER && DIP.inside(player.x, player.y)) { x = player.x; y = player.y; } else player.z += (g.z - player.z) * Math.min(1, dt * 12); player.x = x; player.y = y; }
    if (v > 0.5) { const da = angDiff(Math.atan2(player.vx, -player.vy), player.a); if (!(S.aimT > 0)) player.a += da * Math.min(1, dt * 12); player.phase += dt * v * (wet ? 1.2 : 2.5); const st = Math.floor(player.phase / Math.PI); if (st !== S.stepN) { S.stepN = st; if (!S.leap) SFX.step(wet); } } player.amp += ((v > 5 ? 1 : v > 0.5 ? 0.6 : 0) - player.amp) * Math.min(1, dt * 10);
    if (S.run && (S.runT = Math.hypot(pad.x, pad.y) > 0.2 ? 0 : (S.runT || 0) + dt) > 0.4) S.run = 0; if (!S.leap && (player.hop || S.hopV)) { S.hopV -= 15 * dt; player.hop = Math.max(0, (player.hop || 0) + S.hopV * dt); if (!player.hop) { S.hopV = 0; SFX.step(wet); } }
    if (wet) { if (!S.swim) { SFX.splash(player.x, player.y); for (let i = 0; i < 10; i++) spray(0, 3, 4); } S.swim = (S.swim || 0) + dt; if (Math.random() < dt * (3 + v * 5)) spray(M ? 0 : v > 1 ? -0.9 : 0, 1, 2); } else { S.swim = 0; if (g.road) S.lastSafe = [player.x, player.y, g.z]; }
  }

  // water kicked up, back meters ahead of you (minus is behind, where your feet are)
  function spray(back, wide, up) { const [fx, fy] = fwd(player.a); R3.puff({ x: player.x + fx * back + rand(-0.3, 0.3), y: player.y + fy * back + rand(-0.3, 0.3), z: 0.1, vx: rand(-wide, wide), vy: rand(-wide, wide), vz: rand(up / 2, up), life: 0.5, size: 0.1, grow: 0.35, r: 0.7, g: 0.78, b: 0.8, a: 0.45, grav: 9 }); }

  // ---------------------------------------------------------------- guns
  // cops miss a lot, so what they hit by accident only gets scared (people) or scratched (cars)
  // first thing a bullet meets: a wall, a car or a person
  function ray(x, y, z, a, range, self, selfCar) {
    const [dx, dy] = fwd(a); let best = range, what = null;
    if (z < 5) for (let t = 0.6; t < best; t += 0.7) if (buildingAt(x + dx * t, y + dy * t)) { best = t; what = "wall"; break; }
    const see = o => { const t = (o.x - x) * dx + (o.y - y) * dy; if (t < 0 || t > best + 3 || Math.abs((o.z || 0) - z) > 2.4) return; const l = Math.abs((o.x - x) * -dy + (o.y - y) * dx), r = o.isPed ? 0.62 : Math.abs(Math.cos(o.a - a)) * o.wid / 2 + Math.abs(Math.sin(o.a - a)) * o.len / 2; if (l < r) { const q = Math.max(0.2, t - (o.isPed ? 0.2 : r * 0.7)); if (q < best) { best = q; what = o; } } };
    for (const p of people) if (p !== self && !p.down && !p.hidden) see(p); for (const v of cars) if (v !== selfCar) see(v); return [best, what, x + dx * best, y + dy * best];
  }
  function shoot(who, a, gun, dmgK = 1) {
    const g = GUNS[gun], inCar = who === player && car !== player ? car : who.inCar || null, src = inCar || who, z = (src.z || 0) + (who.h || 0), [fx, fy] = fwd(a), o = inCar ? inCar.wid * 0.6 + 0.4 : 0.8, x = src.x + fx * o, y = src.y + fy * o;
    SFX.shot(gun, x, y); flashes.push({ x: x + fx, y: y + fy, t: 0.07, r: 9, c: [6, 4.2, 1.8] }); R3.puff({ x: x + fx * 0.3, y: y + fy * 0.3, z: z + 1.3, vx: fx * 3, vy: fy * 3, vz: 0, life: 0.07, size: 0.42, grow: 0, r: 7, g: 4.6, b: 1.6, a: 1, add: 1 });
    for (let i = 0; i < (g.pellets || 1); i++) {
      const b = a + (Math.random() - 0.5) * 2 * g.spread * (who.aimK || 1), [d, hit, hx, hy] = ray(x, y, z, b, g.range, who, inCar), n = Math.min(9, Math.ceil(d / 3)); for (let k = 0; k < n; k++) { const t = (k + Math.random()) / n; R3.puff({ x: lerp(x, hx, t), y: lerp(y, hy, t), z: z + 1.3, vx: (hx - x) * 1.5, vy: (hy - y) * 1.5, vz: 0, life: 0.06, size: 0.1, grow: 0, r: 5, g: 3.6, b: 1.6, a: 1, add: 1 }); }
      if (who === player) RANGE.bullet(x, y, b, d); if (!hit) continue; if (hit === "wall") { sparks(hx, hy, z + 1.2, 3); continue; } const dm = g.dmg * dmgK * (0.8 + Math.random() * 0.4), bfx = Math.sin(b), bfy = -Math.cos(b);
      if (hit.isPed && who.cop && hit !== player) NPC.scare(hx, hy, 8, 4); else if (hit.isPed) { const k = gun === "shotgun" ? 14 : 7; hurt(hit, dm, bfx * k, bfy * k, who); } else { sparks(hx, hy, z + 0.9, 3); SFX.ping(hx, hy); hurtCar(hit, dm * (hit === car ? 0.38 : who.cop ? 0.2 : 0.7), who, null); if (hit === car && who !== player) { if (Math.random() < 0.35) hurt(player, dm * 0.35, 0, 0, who); } else if (who === player) { if (hit.cop) crime(0.2); if (hit.driver && hit !== car && hit.mode === "lane") { hit.panic = 7; if (Math.random() < 0.16) { loosen(hit); eject(hit, true); } } } }
    }
    if (who === player && RANGE.fine(who, a)) shake = Math.max(shake, 2); else if (who === player) { NPC.scare(x, y, 32, 5); let w = 0; for (const p of people) if (!p.down && p !== player && dist(p, src) < 45) w++; crime(w ? 0.07 : 0.015); shake = Math.max(shake, gun === "shotgun" ? 5 : 2); }
  }
  function autoAim(a, range, cone) { let b = null, bs = 1e9; for (const p of people) { if (p === player || p.away || p.down || p.hidden || p.oils === "range") continue; const d = dist(p, car), da = Math.abs(angDiff(Math.atan2(p.x - car.x, -(p.y - car.y)), a)); if (d < range && da < cone) { const s = d * (1 + da * 2) * (p.cop ? 0.5 : 1); if (s < bs) { bs = s; b = p; } } } return b; }
  function attack(dt) {
    if (LUMBER.on) return LUMBERWAR.shoot(dt);
    if (car === player && S.swim && !S.mount) { S.cool -= dt; S.aimT = 0; S.held = true; player.pose = player.gun = 0; return; }      // hands are busy
    if (car === player && (pad.on && pad.brake > 0.3 || (mouse.on || touch.on && S.gun !== "fist") && look.held && env.camMode >= 2) && !S.enter && !S.carry) { S.aimT = Math.max(S.aimT || 0, 0.15); if (env.camMode >= 2) player.a += angDiff(camYaw, player.a) * Math.min(1, dt * 14); }      // left trigger, the right mouse button or (with a gun out) a finger dragging the view aims where the camera looks
    S.cool -= dt; S.aimT = Math.max(0, (S.aimT || 0) - dt); if (player.pose >= 3) { player.pose += dt * (player.stance ? 2.7 : 3); if (player.pose >= 4) player.pose = 0; } else player.pose = S.aimT > 0 && S.gun !== "fist" ? 1 : S.carry ? 1 : 0; player.gun = S.gun !== "fist" && !S.carry ? S.gun : 0;
    const punch = car === player && (keys.punch || touch.punch || pad.on && pad.punch), key = punch || keys.fire || touch.fire || pad.on && (car === player ? pad.gas > 0.5 : pad.shoot), want = mouse.down || key; if (!want) { S.held = false; return; } if (S.cool > 0 || S.enter || S.carry) return; const fist = S.gun === "fist" || punch, bag = fist && PURSE.mine(), g = bag ? PURSE.HIT : GUNS[fist ? "fist" : S.gun]; if (car !== player && fist) return; if (S.held && !g.auto && !fist && !key) return; S.held = true;
    let a; if (mouse.down && !(look.held && env.camMode >= 2)) { const [mx, my] = R3.ground(mouse.x, mouse.y, (car.z || 0) + 1.1); a = Math.atan2(mx - car.x, -(my - car.y)); } else { a = env.camMode >= 2 ? camYaw : car.a; const f = fist && BRAWL.foe, t = f && dist(f, player) < 4 ? f : autoAim(a, g.range, fist ? 1.6 : 1.1); if (t) a = Math.atan2(t.x - car.x, -(t.y - car.y)); }
    S.cool = g.rate; S.aimT = 0.7; if (car === player) player.a = a;
    if (fist) { player.pose = 3; SFX.swing(); const f = BRAWL.foe; player.jab = !player.jab; player.blow = f ? [0, 1, 2, 3][S.combo = ((S.combo || 0) + 1) % 4] : player.jab ? 0 : 1; for (const p of f && !f.down && dist(f, player) < g.range ? [f] : people) if (p !== player && (SAVE.crime || p.brawl) && !p.down && !p.hidden && dist(p, player) < g.range && Math.abs(angDiff(Math.atan2(p.x - player.x, -(p.y - player.y)), a)) < 1) { if (p.brawl) { BRAWL.punch(p, a); break; } const [fx, fy] = fwd(a); const k = bag ? 10 : 5; hurt(p, g.dmg, fx * k, fy * k, player); SFX.thud(p.x, p.y); crime(0.1); if (!bag) break; } return; }
    shoot(player, a, S.gun); if (--S.guns[S.gun] <= 0) { delete S.guns[S.gun]; S.gun = "fist"; HUD.toast("out of ammo"); }
  }
  function giveGun(g, n) { S.guns[g] = Math.min(400, (S.guns[g] || 0) + (n || GUNS[g].ammo)); S.gun = g; HUD.toast(GUNS[g].name); SFX.pickup(); }
  function holster() { const g = S.gun; S.gun = g !== "fist" ? "fist" : S.guns[S.drawn] ? S.drawn : Object.keys(GUNS).find(k => k !== "fist" && S.guns[k]) || "fist"; if (g !== "fist") S.drawn = g; SFX.tick(); }
  function cycleGun(d = 1) { if (LUMBER.on) return LUMBERWAR.swap(d); const l = Object.keys(GUNS).filter(g => S.guns[g]); S.gun = l[(l.indexOf(S.gun) + d + l.length) % l.length]; SFX.tick(); }

  // ---------------------------------------------------------------- things to pick up
  const items = env.items = [];
  function drop(k, x, y, z, o = {}) { const it = Object.assign({ k, x, y, z, bz: z, a: Math.random() * 6, s: 1.5, col: { gun: 0xffffff, cash: 0x2f8a4a, vest: 0x2b4f86, heart: 0xffffff }[k] || 0xffffff, t: 45 }, o); items.push(it); return it; }
  function stepItems(dt) {
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i]; if (it.fixed) { if (it.off > 0) { it.off -= dt; it.z = it.off > 0 ? -9 : it.bz; continue; } } else if (it.t < 1e8 && (it.t -= dt) <= 0) { items.splice(i, 1); continue; } if (it.still) continue; it.a += dt * 2; it.z = it.bz + 0.15 + Math.sin(it.a * 1.6) * 0.1; if (Math.abs(it.x - car.x) > 60 || Math.abs(it.y - car.y) > 60) continue; const c = { gun: [1.2, 1, 0.5], cash: [0.2, 1.3, 0.4], vest: [0.3, 0.6, 1.6], heart: [1.6, 0.4, 0.4] }[it.k]; if (c) R3light.push([it.x, it.y, 4, ...c]);
      if (car !== player || dist(it, player) > 1.5 || Math.abs(it.bz - player.z) > 1.5) continue;
      if (it.k === "cash") { pay(it.n); SFX.cash(); } else if (it.k === "gun") giveGun(it.gun); else if (it.k === "vest") { if (S.armor >= 100) continue; S.armor = 100; SFX.pickup(); HUD.toast("vest"); } else if (it.k === "heart") { if (player.hp >= 100) continue; player.hp = 100; SFX.pickup(); HUD.toast("patched up"); } else continue;
      if (it.fixed) it.off = 90; else items.splice(i, 1);
    }
  }
  function pay(n) { SAVE.cash = Math.max(0, SAVE.cash + n); HUD.cash(n); save(); }

  // ---------------------------------------------------------------- the law
  // little is a fender bender: it can't take you past 2 stars, and it doesn't tell them where you are. the rest takes more to add up the more stars you've got
  function crime(n, little) { if (S.dead || S.immune || !SAVE.crime) return; const was = S.stars; n *= [n < 1 ? 0.7 : 1, 0.45, 0.35, 0.25, 0.25, 0.25][was]; S.heat = Math.max(S.heat, Math.min(little ? 2.9 : 9, (S.cap || 5) + 0.95, S.heat + n)); if (!little) { S.unseen = 0; spotted(); } S.stars = Math.floor(S.heat); if (S.stars > was) { HUD.stars(S.stars); if (!was) copT = Math.max(copT, 4); } }
  function setStars(n) { S.heat = n ? n + 0.4 : 0; S.stars = n; S.unseen = 0; spotted(); HUD.stars(n); }
  function makeCop(p, swat) { Object.assign(p, { cop: 1, walk: 0, hp: swat ? 75 : 45, shirt: swat ? "#15171b" : "#1b2a4a", pants: swat ? "#15171b" : "#141c2e", hair: "#10131c", gun: swat ? "smg" : "pistol", swat, cool: 1 }); return p; }
  // where a cop points the gun. the faster you're going the wider they miss, and they take turns: GAP is the least time between any two police shots, by stars
  const GAP = [1, 1, 1, 0.7, 0.42, 0.28]; let gapT = 0;
  function sights(o) { const d = dist(o, car), off = (0.95 + Math.hypot(car.vx, car.vy) * (car === player ? 0.2 : 0.1)) * clamp(d / 14, 0.5, 1.3); return Math.atan2(car.x - o.x, -(car.y - o.y)) + rand(-off, off) / Math.max(d, 3); }
  // how hard they come at you, by stars. COPS is how many, MORE the seconds between new ones, PUSH how many get right up on you (the rest hang back), TOP how fast they'll go (m/s), LOSE how long you stay out of sight to drop a star, TAIL how long one cop stays on you before it falls back for a while
  const COPS = [0, 1, 2, 3, 5, 7], MORE = [9, 7, 6, 5, 3.5, 2.5], PUSH = [0, 1, 1, 2, 3, 4], TOP = [0, 25, 29, 33, 37, 40], LOSE = [0, 5, 6, 7, 8, 9], TAIL = [0, 12, 22, 32, 45, 60]; let copT = 0, blockT = 20, heli = null;
  // where they think you are: the last place one of them saw you. they drive there and look around, they don't just know. a job that locks the heat on tells them
  const last = { x: 0, y: 0 }; function spotted() { last.x = car.x; last.y = car.y; } function think(v, dt) { if (S.lockHeat || S.unseen < 0.6) return car; if (!v.look || dist(v, v.look) < 16 || (v.lookT = (v.lookT || 0) - dt) < 0) { const a = Math.random() * TAU, d = v.look ? rand(40, 110) : 0; v.look = { x: last.x + Math.cos(a) * d, y: last.y + Math.sin(a) * d }; v.lookT = 12; v.nav = null; } return v.look; }
  function spawnCop() {
    for (let i = 0; i < 12; i++) {
      const sp = Math.hypot(car.vx, car.vy), a = sp > 6 && Math.random() < 0.6 ? Math.atan2(car.vy, car.vx) + (S.stars < 3 ? Math.PI : 0) + rand(-1, 1) : Math.random() * TAU, d = rand(105, 190), o = S.lockHeat || S.unseen < 0.6 ? car : last, n = nearestRoad(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d, 50, false, 6); if (!n) continue; const s = n.s, x = (s.ax + s.bx) / 2, y = (s.ay + s.by) / 2; if (!NPC.hiddenSpot(x, y, 8) || dist({ x, y }, car) > 260) continue;
      let h = Math.atan2(s.bx - s.ax, -(s.by - s.ay)); if (Math.sin(h) * (car.x - x) - Math.cos(h) * (car.y - y) < 0) h += Math.PI; const v = makeVehicle(S.stars >= 4 && Math.random() < 0.4 ? "swat" : "cop", x, y, h, { mode: "cop", cop: 1, driver: 1, crew: 2, siren: 1, z: (s.az + s.bz) / 2 }); const [fx, fy] = fwd(h); v.vx = fx * 14; v.vy = fy * 14; cars.push(v); return v;
    }
  }
  function roadblock() {
    const sp = Math.hypot(car.vx, car.vy); if (sp < 14) return false; const q = snapToRoad(car.x + car.vx / sp * 170, car.y + car.vy / sp * 170, 60, 4); if (!q.r || q.z > 0.5 || !NPC.hiddenSpot(q.x, q.y, 10) || dist(q, car) > 260) return false; const sx = Math.cos(q.a), sy = Math.sin(q.a), n = q.r.w > 12 ? 3 : 2;
    for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 5.2, v = makeVehicle("cop", q.x + sx * o, q.y + sy * o, q.a + Math.PI / 2 + rand(-0.25, 0.25), { mode: "free", cop: 1, siren: 1, block: 1, t: 60, driver: 0 }); cars.push(v); const p = makeCop(makePerson(v.x - sx, v.y - sy, { z: 0 }), 0); p.hold = 30; people.push(p); } return true;
  }
  function canSee(o, r) { return dist(o, car) < r && clearLine(o.x, o.y, car.x, car.y); }
  function navigate(v, dt) {                               // next road vertex on the way to you
    const J = NPC.junction, to = think(v, dt), tx = to.x, ty = to.y; let nav = v.nav;
    if (!nav || Math.hypot(nav.x - v.x, nav.y - v.y) > 120) { const n = nearestRoad(v.x, v.y, 60, false, 6); if (!n) return [tx, ty]; const s = n.s, da = Math.hypot(s.ax - tx, s.ay - ty), db = Math.hypot(s.bx - tx, s.by - ty); nav = v.nav = da < db ? { x: s.ax, y: s.ay } : { x: s.bx, y: s.by }; nav.seen = []; }
    if (Math.hypot(nav.x - v.x, nav.y - v.y) < 9) {
      let best = null, bs = 1e9; const k0 = nav.x + "," + nav.y; for (const { r, i } of J.get(k0) || []) { if (r.c > 6) continue; for (const d of [1, -1]) { const j = i + d; if (j < 0 || j >= r.p.length / 2) continue; const x = r.p[2 * j], y = r.p[2 * j + 1], k = x + "," + y, sc = Math.hypot(x - tx, y - ty) + (nav.seen.includes(k) ? 90 : 0) - Math.min(60, Math.hypot(x - nav.x, y - nav.y)) * 0.1; if (sc < bs) { bs = sc; best = { x, y, k }; } } } if (best) { nav.seen.push(k0); if (nav.seen.length > 14) nav.seen.shift(); nav.x = best.x; nav.y = best.y; }
    }
    return [nav.x, nav.y];
  }
  function copCar(v, dt) {
    if (v.dead || v.block) { drive(v, 0, 0, true, dt); return; } const d = dist(v, car), los = d < 50 && Math.abs(v.z - car.z) < 3 && clearLine(v.x, v.y, car.x, car.y), ps = Math.hypot(car.vx, car.vy), sp = v.speedF || 0; let tx, ty, want;
    if (!S.stars) { v.siren = 0; v.quiet = (v.quiet || 0) + dt; if (v.driver) { v.cop = 0; v.mode = "free"; v.temper = 0; if (!NPC.rejoin(v)) v.nav = null; } return drive(v, 0, 0, false, dt); }
    if (!v.driver) { drive(v, 0, 0, true, dt); return; }
    if (los) { const lead = clamp(d / 30, 0, 1.1); tx = car.x + car.vx * lead; ty = car.y + car.vy * lead; v.look = v.nav = null; if (ps > 8 && !S.lockHeat && !(v.tired > 0) && (v.tail = (v.tail || 0) + dt) > TAIL[S.stars]) { v.tired = 14; v.tail = 0; } const back = v.ease > 0 ? 24 : v.pack >= PUSH[S.stars] ? 20 + v.pack * 5 : S.stars === 1 ? 10 : S.stars === 2 ? 5 : 0; want = Math.min(TOP[S.stars], ps + clamp((d - back) * 0.6, -6, 3 + S.stars * 2)); if (v.tired > 0 && ps > 5) want = Math.min(want, ps * 0.4); if (S.stars < 3 && ps > 8 && Math.cos(v.a - car.a) < -0.4) { tx += Math.cos(v.a) * 4.5; ty += Math.sin(v.a) * 4.5; want = Math.min(want, 16); } } else { [tx, ty] = navigate(v, dt); want = S.unseen > 2 && !S.lockHeat ? 15 : 24; }   // under 3 stars they come up behind you, and one coming at you goes by and turns around
    if (v.ease > 0) v.ease -= dt; if (v.tired > 0) v.tired -= dt; const da = angDiff(Math.atan2(tx - v.x, -(ty - v.y)), v.a), ad = Math.abs(da); if (ad > 0.5) want = Math.min(want, 13); if (ad > 1.2) want = Math.min(want, 8); if (!los) want = Math.min(want, 9 + Math.hypot(tx - v.x, ty - v.y) * 0.75);
    if (car === player || ps < 2.5) { if (los && (d < 15 || d < 28 && Math.abs(sp) < 1.5)) { if (d < 15) want = 0; if (Math.abs(sp) < 3 && v.crew > 0) { v.outT = (v.outT || 0) + dt; if (v.outT > 0.9) deploy(v); } } }
    if (Math.abs(sp) < 1.2 && want > 5) v.stuckT = (v.stuckT || 0) + dt; else v.stuckT = Math.max(0, (v.stuckT || 0) - dt); if (v.stuckT > 1.1) { v.rev = 1.1; v.stuckT = 0; }
    let gas = clamp((want - sp) * 0.4, -1, 1), st = clamp(da * 2.3, -1, 1), hb = ad > 0.9 && sp > 13; if (v.rev > 0) { v.rev -= dt; gas = -1; st = -st; hb = false; } drive(v, gas, st, hb, dt);
    if (S.stars >= 3 && los && d < 34 && (v.cool = (v.cool || 1) - dt) < 0 && gapT <= 0) { gapT = GAP[S.stars]; v.cool = (v.type === "swat" ? 0.45 : 1) * (S.stars === 3 ? 3 : S.stars === 4 ? 2 : 1.2); const s = { x: v.x, y: v.y, z: v.z, inCar: v, cop: 1 }; shoot(s, sights(v), "pistol", 0.55); }
  }
  function deploy(v) { v.outT = 0; const [fx, fy] = fwd(v.a); for (let i = 0; i < v.crew; i++) { const k = i ? 1 : -1, p = makeCop(makePerson(v.x - fy * k * (v.wid / 2 + 0.6), v.y + fx * k * (v.wid / 2 + 0.6), { z: v.z, a: v.a }), v.type === "swat"); p.car = v; if (!i && v.who && v.who.cop) p.who = v.who.who; people.push(p); } v.crew = 0; v.driver = 0; SFX.door(v.x, v.y); if (S.stars <= 2) SFX.shout(v); }
  function officer(p, dt) {
    if (p.down) { p.downT = (p.downT || 0) + dt; return; } if (p.limp) return; const d = dist(p, car), los = d < 40 && clearLine(p.x, p.y, car.x, car.y); p.cool -= dt; let mx = 0, my = 0, sp = 5.1;
    const go = (x, y) => { const l = Math.hypot(x - p.x, y - p.y) || 1; mx = (x - p.x) / l; my = (y - p.y) / l; };
    if (S.busted && d < 14) { p.pose = 1; p.a += angDiff(Math.atan2(car.x - p.x, -(car.y - p.y)), p.a) * Math.min(1, dt * 9); if (car === player && d < 1.3) { go(car.x, car.y); mx = -mx; my = -my; sp = 2; } }      // got you. they hold it there till the screen fades
    else if (!S.stars || S.dead || S.busted) { p.pose = 0; const v = p.car; if (v && !v.dead && v !== car && dist(p, v) < 60 && !v.driver) { go(v.x, v.y); sp = 2.4; if (dist(p, v) < 2.6) { p.gone = 1; v.crew = (v.crew || 0) + 1; v.driver = 1; v.cop = 0; v.mode = "free"; } } }
    else {
      const v = p.car, away = car !== player && Math.hypot(car.vx, car.vy) > 7 && d > 18; if (away && v && !v.dead && v !== car && dist(p, v) < 40 && (!v.driver || v.crew)) { go(v.x, v.y); if (dist(p, v) < 2.6) { p.gone = 1; v.crew = (v.crew || 0) + 1; v.driver = 1; v.cop = 1; v.mode = "cop"; v.siren = 1; } }
      else if (p.hold > 0) { p.hold -= dt; if (d < 14) p.hold = 0; } else if (S.stars <= 2 || d > 13 || !los) { if (car !== player || d > 1.3) go(car.x, car.y); } else if (d < 5) { go(car.x, car.y); mx = -mx; my = -my; sp = 2; }
      const a = Math.atan2(car.x - p.x, -(car.y - p.y)); if (los && d < 24) { p.a += angDiff(a, p.a) * Math.min(1, dt * 9); p.pose = 1; if (p.cool <= 0 && gapT <= 0 && S.stars >= 3) { p.cool = p.swat ? 0.28 : 0.8 + Math.random() * 0.5; gapT = GAP[S.stars]; shoot(p, sights(p), p.swat ? "smg" : "pistol", 0.55); } } else p.pose = 0;
      if (d < (car === player ? 1.5 : car.wid / 2 + 2.1) && Math.hypot(car.vx, car.vy) < (car === player ? 4.2 : 1.6) && S.stars <= 3) S.bustNow = 1;
    }
    const l = Math.hypot(mx, my); if (l > 0.1) { let x = p.x + mx * sp * dt, y = p.y + my * sp * dt; const b = buildingAt(x, y); if (b && p.z < 3) { const [nx, ny, pen] = pushOut(x, y, b.p); x += nx * (pen + 0.3) - ny * sp * dt; y += ny * (pen + 0.3) + nx * sp * dt; } p.x = x; p.y = y; BUMP.around(p, x + mx * 6, y + my * 6, sp, dt); const g = groundAt(p.x, p.y, p.z); p.z += (g.z - p.z) * Math.min(1, dt * 10); p.phase += dt * sp * 2.6; p.amp = sp > 3 ? 1 : 0.55; if (!p.pose) p.a += angDiff(Math.atan2(mx, -my), p.a) * Math.min(1, dt * 9); } else p.amp *= 0.85;
  }
  function law(dt) {
    let near = 0, seen = false; gapT -= dt; if (S.stars) { const l = cars.filter(v => v.cop && v !== car && v.driver && !v.dead).sort((a, b) => dist(a, car) - dist(b, car)); for (let i = 0; i < l.length; i++) l[i].pack = i; } for (let i = cars.length - 1; i >= 0; i--) { const v = cars[i]; if (!v.cop || v === car) continue; copCar(v, dt); const d = dist(v, car); if (v.block && (v.t -= dt) < 0 && NPC.hiddenSpot(v.x, v.y, 8)) v.gone = 1; if (d > 300 || (!v.driver && d > 130 && NPC.hiddenSpot(v.x, v.y, 8))) { v.gone = 1; continue; } if (v.driver && !v.dead) near++; if (S.stars && !seen && !(v.tired > 0 && Math.hypot(car.vx, car.vy) > 5) && canSee(v, 50)) seen = true; }
    S.bustNow = 0; for (let i = people.length - 1; i >= 0; i--) { const p = people[i]; if (!p.cop || p.climb) continue; officer(p, dt); if (p.gone || (dist(p, car) > 120 && NPC.hiddenSpot(p.x, p.y, 5))) { people.splice(i, 1); continue; } if (!p.down) { near += 0.4; if (S.stars && !seen && canSee(p, 30)) seen = true; } }
    if (S.stars && !S.dead && !S.busted) {
      if ((copT -= dt) < 0 && near < COPS[S.stars] * (S.copK ?? 1)) { copT = MORE[S.stars]; spawnCop(); } if (S.stars >= 3 && (blockT -= dt) < 0) blockT = roadblock() ? 45 : 4;
      if (S.stars >= 4 || S.forceHeli) { if (!heli) heli = { x: car.x + 190, y: car.y - 150, z: 34, a: 0, vx: 0, vy: 0, sx: car.x, sy: car.y, cool: 3 }; } else if (heli) heli.leave = 1;
      if (seen || (heli && !heli.leave && Math.hypot(heli.sx - car.x, heli.sy - car.y) < 9)) { S.unseen = 0; spotted(); } else S.unseen += dt; if (S.unseen > LOSE[S.stars] && !S.lockHeat) { S.unseen = 2; const n = S.stars - 1; S.heat = n ? n + 0.5 : 0; S.stars = n; HUD.stars(n); if (!n) { HUD.toast("lost 'em"); SFX.clear(); } }
      if (S.bustNow) { S.bustT += dt; if (S.bustT > (car === player ? 1.8 : 3.2 * (S.slip || 1))) die("busted"); } else S.bustT = Math.max(0, S.bustT - dt * 2);
    } else { S.heat = Math.max(0, S.heat - dt * 0.03); if (heli) heli.leave = 1; }
    if (heli) flyHeli(dt);
  }
  function flyHeli(dt) {
    const h = heli, tx = h.leave ? h.x + 300 : car.x - car.vx * 0.2 + Math.cos(clockT * 0.35) * 17, ty = h.leave ? h.y - 300 : car.y + Math.sin(clockT * 0.35) * 17; h.vx += clamp((tx - h.x) * 0.9 - h.vx * 1.15, -24, 24) * dt; h.vy += clamp((ty - h.y) * 0.9 - h.vy * 1.15, -24, 24) * dt; const s = Math.hypot(h.vx, h.vy); if (s > 46) { h.vx *= 46 / s; h.vy *= 46 / s; } h.x += h.vx * dt; h.y += h.vy * dt; const face = s > 5 ? Math.atan2(h.vx, -h.vy) : Math.atan2(car.x - h.x, -(car.y - h.y)); h.a += angDiff(face, h.a) * Math.min(1, dt * 2); h.tilt = -Math.min(0.35, s * 0.009); h.z += ((env.camMode >= 2 ? 30 : 24) + (car.z || 0) - h.z) * dt;
    const k = Math.min(1, dt * (S.forceHeli ? 1.9 : 1.4)); h.sx += (car.x + car.vx * 0.25 - h.sx) * k; h.sy += (car.y + car.vy * 0.25 - h.sy) * k; if (S.stars >= 4 && !h.leave && (h.cool -= dt) < 0 && Math.hypot(h.sx - car.x, h.sy - car.y) < 7) { h.cool = 0.42; const s2 = { x: h.x, y: h.y, z: car.z || 0, h: 0 }, a = Math.atan2(car.x - h.x, -(car.y - h.y)); SFX.shot("pistol", h.x, h.y); if (Math.random() < 0.4 / (1 + Math.hypot(car.vx, car.vy) * 0.12)) car === player ? hurt(player, 6, 0, 0, s2) : hurtCar(car, 5, null); sparks(car.x + rand(-2, 2), car.y + rand(-2, 2), (car.z || 0) + 0.3, 4); }
    if (h.leave && dist(h, car) > 330) heli = null;
  }
  hooks.frame.push((dt, night) => { R3.drawHeli(heli); if (heli && !heli.leave) { const k = 0.5 + night * 1.5; R3.light(heli.sx, heli.sy, 11, 3 * k, 3.2 * k, 3.6 * k); R3.glow(heli.x + Math.sin(heli.a), heli.y - Math.cos(heli.a), heli.z + 0.5, 1.8, 3, 3.2, 3.8); if (night > 0.3) for (let i = 1; i < 14; i++) { const t = i / 14; R3.haze(lerp(heli.x, heli.sx, t), lerp(heli.y, heli.sy, t), lerp(heli.z, car.z || 0, t), 0.9 + t * 5, 0.035, 0.038, 0.045); } } });

  // ---------------------------------------------------------------- dying, jail, and starting over
  function die(how) {
    if (S.dead || S.busted) return; S.dead = how === "wasted" ? 4 : 0; S.busted = how === "busted" ? 4 : 0; S.enter = null; S.slow = 0.3; HUD.big(how, how === "wasted" ? "#d8402f" : "#5fa0ff"); SFX.fail(); if (how === "wasted") { if (car !== player) leave(true); player.down = 1; player.downT = 0; R3.splat(player.x, player.y, 1.2, player.z, 0.13, 0.006, 0.006, 0.85); } else player.pose = 2; fire("death", how);
  }
  let hosp = [], jail = [];
  function restart() {
    const was = S.dead ? "wasted" : "busted", list = was === "wasted" ? hosp : jail; let b = list[0], bd = 1e9; for (const h of list) { const d = Math.hypot(h.x - car.x, h.y - car.y); if (d < bd) { bd = d; b = h; } } if (car !== player) leave(true); for (let i = cars.length - 1; i >= 0; i--) if (cars[i].cop) cars.splice(i, 1); for (let i = people.length - 1; i >= 0; i--) if (people[i].cop) people.splice(i, 1);
    Object.assign(player, { x: b.x, y: b.y, z: 0, hp: 100, down: 0, hidden: 0, pose: 0, vx: 0, vy: 0 }); S.dead = S.busted = 0; S.slow = 1; S.armor = 0; S.guns = { fist: Infinity }; S.gun = "fist"; S.carry = null; S.bustT = 0; setStars(0); heli = null; env.grey = 0; env.hurt = 0; const fee = Math.min(SAVE.cash, was === "wasted" ? 150 : 250); pay(-fee); camX = b.x; camY = b.y; NPC.warm(); HUD.toast(was === "wasted" ? `hospital bill: $${fee}` : `bail: $${fee}. they kept the guns.`); const v = makeVehicle(pick(["compact", "sedan", "pickup"]), b.x + Math.cos(b.a) * 0 + Math.sin(b.a) * 9, b.y - Math.cos(b.a) * 9, b.a, { mission: 0, lock: 0 }); cars.push(v);
  }

  // ---------------------------------------------------------------- places
  const places = [];                                     // {kind, x, y}: spray shops and pawn shops
  function curb(p, off = 1.6) { const q = snapToRoad(p.x, p.y, 200, 6), s = Math.sin(q.a), c = Math.cos(q.a), w = (q.r ? q.r.w / 2 : 3) + off, k = (p.x - q.x) * c + (p.y - q.y) * s > 0 ? 1 : -1; return { x: q.x + c * w * k, y: q.y + s * w * k, a: q.a, z: q.z }; }
  hooks.ready.push(() => {
    const [x, y] = SPOTS.AT.garage, q = snapToRoad(x, y, 200, 7); places.push({ kind: "spray", n: PLACES.garage, x: q.x, y: q.y, z: q.z });
    stock(MAP); if (!hosp.length) hosp = [curb({ x: 0, y: 0 })]; if (!jail.length) jail = hosp;
  });
  hooks.arrive.push(stock);
  hooks.leave.push(m => { for (const l of [places, hosp, jail, items]) for (let i = l.length - 1; i >= 0; i--) if (l[i].town === m.id) l.splice(i, 1); });
  // everything in boomont, or in a town, that you can walk up to
  function stock(m) {
    const town = m.id, poi = re => m.pois.filter(p => re.test(p.k)), door = p => Object.assign(curb(p), { town }); hosp.push(...town ? poi(/amenity:hospital/).map(door) : [{ ...HOSPITAL.WAKE }]); jail.push(...poi(/amenity:police/).map(door));
    for (const p of poi(/shop:car_repair/)) { let q = snapToRoad(p.x, p.y, 200, 7); if (buildingAt(q.x, q.y)) q = snapToRoad(p.x, p.y, 200, 6); if (!buildingAt(q.x, q.y)) places.push({ kind: "spray", x: q.x, y: q.y, z: q.z, town }); } for (const p of poi(/shop:(money_lender|pawnbroker)/)) { const q = curb(p); places.push({ kind: "pawn", n: p.sign || parody(p), x: q.x, y: q.y, z: q.z, town }); }
    const put = (re, k, o, n = 99) => poi(re).slice(0, n).forEach(p => { const q = curb(p, 2.2); drop(k, q.x, q.y, q.z, Object.assign({ fixed: 1, town }, o)); });
    put(/amenity:bar/, "gun", { gun: "pistol" }); put(/man_made:works|shop:storage_rental/, "gun", { gun: "smg" }, 12); put(/shop:hardware|leisure:park/, "gun", { gun: "shotgun" }, 9); put(/amenity:(clinic|pharmacy|doctors)/, "heart", {}); put(/amenity:(police|fire_station)/, "vest", {});
  }
  const WARES = [["pistol", 200], ["shotgun", 600], ["smg", 900], ["vest", 300]]; let atPlace = null, shop = null;
  function stepPlaces() {
    atPlace = shop = null; for (const p of places) { if (!SAVE.crime && !p.n) continue; const d = dist(p, car); if (d > (p.r || 5)) continue;
      if (p.go) { atPlace = p.go(p, clockT) || atPlace; continue; }      // tacos and car washes, perks.js
      if (p.kind === "spray" && car !== player && d < 4.2 && Math.hypot(car.vx, car.vy) < 2.5) { if (p.used > clockT) continue; const free = !SAVE.crime, nm = p.n || "spray & pray", need = car.hp < car.spec.hp * 0.98 || S.stars || p.n; if (!need) { atPlace = "spray & pray. come back when it's worse."; continue; } if (!free && SAVE.cash < 100) { atPlace = nm + " is $100. you don't have $100."; continue; } if (S.lockSpray) { atPlace = S.lockSpray; continue; } p.used = clockT + (p.n ? 25 : 6); if (!free) pay(-100); car.hp = car.spec.hp; car.burn = 0; if (car.type !== "cop" && car.type !== "swat" && car.type !== "taxi") car.color = pick(PAINTS); setStars(0); fire("exit", { spray: 1 }); HUD.fade(); SFX.spray(); HUD.toast(p.n ? p.n + ". fixed it. painted it. don't ask." : "new paint. new you."); car.painted = 1; }
      if (p.kind === "pawn" && Math.hypot(car.vx, car.vy) < 2.5) {
        if (!SAVE.crime) atPlace = p.n + `. they sell guns. turn on "cops and missions" in the menu first.`;
        else if (car !== player) atPlace = p.n + ". they sell guns. get out and stand in the blue circle.";
        else if (d < 2.6) shop = { name: p.n, wares: WARES };
      } }
  }
  function buy(i) { if (!shop || S.dead || S.busted || !WARES[i]) return false; const [n, c] = WARES[i]; if (SAVE.cash < c) { HUD.toast("can't afford it"); return true; } if (n === "vest" && S.armor >= 100) { HUD.toast("you've already got one on"); return true; } pay(-c); SFX.cash(); if (n === "vest") { S.armor = 100; HUD.toast("vest's on"); } else giveGun(n); return true; }

  // hands off the wheel and pointed nearly down the road already: the car straightens out to match it. any real steering turns this off
  function follow(v, turn, dt) {
    const g = groundAt(v.x, v.y, v.z).seg, s = v.speedF || 0; if (!g || !v.road || v.air || v.drift > 0 || v.rub > 0 || s < 9 || touch.taking) return; const hand = Math.abs(turn) > 0.12; if (hand && !(v.spec.press && s > 80)) return;
    let d = angDiff(Math.atan2(g.bx - g.ax, g.ay - g.by), v.a); if (Math.abs(d) > Math.PI / 2) d -= Math.sign(d) * Math.PI; if (Math.abs(d) < 0.3 && !hand) v.a += d * Math.min(1, dt * 3);
    if (!v.spec.press || s < 40) return;      // way too fast to steer by hand the whole time. it looks up the road, and it eases you back in before you're on the rail
    const l = s * 0.16, sx = Math.sin(v.a), sy = -Math.cos(v.a), o = (v.x - g.ax) * -(g.by - g.ay) + (v.y - g.ay) * (g.bx - g.ax), L = Math.hypot(g.bx - g.ax, g.by - g.ay) || 1, up = ((g.bx - g.ax) * sx + (g.by - g.ay) * sy) < 0 ? -1 : 1, side = o / L * up, room = Math.max(0.5, g.r.w / 2 - 3), q = groundAt(v.x + sx * l, v.y + sy * l, v.z).seg;
    let e = -clamp(side - clamp(side, -room, room), -3, 3) * 0.02; if (q) { let n = angDiff(Math.atan2(q.bx - q.ax, q.ay - q.by), v.a); if (Math.abs(n) > Math.PI / 2) n -= Math.sign(n) * Math.PI; if (Math.abs(n) < 0.35) e += n; } if (hand && e * turn < 0) return;      // past 180 it helps you turn too, if you're already turning that way. a wide line there used to be fine because you'd go right through the point where a ramp splits off
    v.a += e * Math.min(1, dt * 5) * clamp((s - 40) / 25, 0, 1);
  }

  // ---------------------------------------------------------------- one tick
  let clockT = 0;
  // not while a cop can see you, or one cop could never get you on a fast pet.
  // leave him alone for a bit and he gets about half of it back. the rest takes food, a heart or the hospital
  const HALF = 50, REST = 8, HEAL = 4; let hpWas = 100, calm = 0;
  function heal(dt) { if (player.hp < hpWas || S.stars && S.unseen < 1) calm = 0; else calm += dt; if (calm > REST && player.hp < HALF && !S.dead && !S.busted && !S.out) player.hp = Math.min(HALF, player.hp + HEAL * dt); hpWas = player.hp; }
  function tick(dt) {
    clockT += dt; NPC.step(dt); heal(dt);
    if (S.up || S.out) { S.gas = S.st = 0; } else if (car === player) walk(dt); else { const v = car, turn = clamp((keys.right ? 1 : 0) - (keys.left ? 1 : 0) + pad.x + touch.x, -1, 1), fast = v.rub > 0 ? 0 : clamp((Math.abs(v.speedF || 0) - 11) / 20, 0, 1), st = turn * lerp(1, Math.abs(turn), lerp(0.4, 0.75, fast)), gas = clamp((keys.up ? 1 : 0) - (keys.down ? 1 : 0) + pad.gas - pad.brake + touch.gas, -1, 1), stop = S.dead || S.busted; const to = stop ? 0 : st, was = S.st || 0, rate = dt * (Math.abs(to) < Math.abs(was) || to * was < 0 ? 16 : lerp(13, 4.5, fast)); S.st = was + clamp(to - was, -rate, rate); S.pedal = (S.pedal || 0) + clamp((stop ? 0 : gas) - (S.pedal || 0), -dt * 14, dt * 10); if (S.pedal * gas < 0) S.pedal = 0; v.stomp = !!(keys.down || pad.brake > 0.6 || touch.b); if (v.rub > 0) v.rub -= dt; follow(v, turn, dt); drive(v, S.pedal, S.st, stop || keys.hb || pad.hb || touch.hb, dt); S.gas = gas; if (v.road && !v.sinking) S.lastSafe = [v.x, v.y, v.z]; player.x = v.x; player.y = v.y; player.z = v.z; }
    if (car.sig && Math.abs(angDiff(car.a, S.sigA)) > 1 && Math.abs(S.st) < 0.2) car.sig = 0;      // the blinker shuts off after the turn
    for (const v of cars) if (v.mode === "free" && v !== car && v.pit) SINK.hold(v, 0, dt); else if (v.mode === "free" && v !== car && !v.cop && (v.sinking || v.trip || v.vx || v.vy || v.vz || v.av || v.hv)) { shaken(v, dt); if (v.mode === "lane" || v.trip) continue; if (Math.hypot(v.vx, v.vy) < 0.25 && !v.air) { v.vx = v.vy = 0; v.av *= 0.8; if (Math.abs(v.av) < 0.02) v.av = 0; } }
    carsCollide(dt); unstick(dt); carsVsPeople(); law(dt); if (!S.dead && !S.busted && !S.mount && !S.out && !CROWBAR.job && !RANGE.on && !SUIT.job && !NUDGE.on && (SAVE.crime && !HOOPS.on || BRAWL.near || LUMBER.on)) attack(dt); if (SAVE.crime) stepItems(dt); stepPlaces();
    for (let i = cars.length - 1; i >= 0; i--) { const v = cars[i]; carUpkeep(v, dt); if (v.gone && v !== car) cars.splice(i, 1); }
    keepCars(dt);
    if (S.dead > 0 && (S.dead -= dt / S.slow) <= 0.01) { S.dead = 0.01; restart(); } else if (S.busted > 0 && (S.busted -= dt / S.slow) <= 0.01) { S.busted = 0.01; restart(); }
    env.hurt = Math.max(player.hp < 30 && !S.dead ? 0.22 + Math.sin(clockT * 5) * 0.08 : 0, env.hurt - dt * 0.8); if (S.dead) env.grey = Math.min(0.9, env.grey + dt * 1.5);
    for (const f of hooks.step) f(dt);
  }
  return { S, player, on, tick, drive, lights, roof, blink, jump, hurt, ram, hurtCar, crime, setStars, useDoor, leave, giveGun, cycleGun, holster, buy, pay, drop, boom, eject, curb, pushOut, makeCop, rolls, spawnCop, bringCar, KEPT, trail, plow, knockBack, smash, loosen, hitWalls, hitProps, hitRails, fire, items, places, nearestCar, dist, smoke, sparks, get hint() { return atPlace; }, get shop() { return shop; }, get heli() { return heli; }, enterNow(v) { S.enter = { v, t: 0, far: 1 }; finishEnter(); }, clearHeli() { heli = null; } };
})();
const touch = { x: 0, y: 0, gas: 0, hb: false, fire: false, on: false };
