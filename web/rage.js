// road rage (ryan asked: "if you hit one or cut one off, they go super aggro"). anybody in regular traffic, slowpokes too. they quit wherever they were going and come after you.
// they ram you, back off, line up another one, and after a while they remember they've got somewhere to be. outrun them and it's over sooner.
// nothing needs this while the game's loading, so main.js gets it once the title's up.
"use strict";
window.RAGE = (() => {
  const S = GAME.S, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), speed = v => Math.hypot(v.vx, v.vy);
  const MOST = 3, LOST = 170;      // how many at once, and how far off they give up. one at a time on a job
  const HIT = ["this is a LEASE!", "oh, we're doing this!", "my mama's in this car!", "that's two payments left on that bumper!", "you know who my cousin is?"];
  const CUT = ["i got nowhere to be!", "it's called a BLINKER!", "i had the whole lane!", "oh, you're in a hurry?", "i'll follow you to HELL and get groceries!"];
  const OVER = ["whatever. you're not worth the gas.", "i'm late for work. this ain't over.", "i'm telling facebook about you."];
  const mad = [], was = new WeakMap(); let look = 0, talk = 0, cool = 0, since = 0, told = 0;
  const no = () => S.state !== "play" || S.dead || S.busted || DEMO.on || STRESS.on || CREW.no() || env.cine;
  const say = l => { if (talk > 0) return; if (HUD.chat(pick(l), 2.6)) talk = 4; };
  // the ones who'd never: cops, sirens, buses, anything a job or somebody else is using, and bikes. they'd just fall off
  const could = v => v && v.driver && !v.rage && !v.dead && !v.cop && !v.call && !v.ex && !v.keep && !v.mission && !v.away && !v.trip && !v.ron && !v.into && !v.float && !v.spec.two && v.spec.mass < 4 && (v.mode === "lane" || v.mode === "free");
  function snap(v, hit, talk_) {      // talk_: their own things to yell, { hit, over }
    const old = mad.find(q => q.v === v); if (old) { old.T = Math.max(old.T, 10); return false; } if (no() || !could(v) || mad.length >= (MISSIONS.cur ? 1 : MOST) || MISSIONS.cur && cool > 0) return false;
    GAME.loosen(v, 0); const sp = v.v || 0; if (!hit && sp > speed(v)) { v.vx = Math.sin(v.a) * sp; v.vy = -Math.cos(v.a) * sp; } Object.assign(v, { mode: "rage", rage: 1, keep: 1, panic: 0, heat: hit ? 1 : 0 });
    mad.push({ v, T: rand(14, 24) * (0.8 + (v.temper || 0) * 0.8) * (MISSIONS.cur ? 0.5 : 1), way: null, wayT: 0, honk: 0, lean: 0, talk: talk_ }); SFX.horn(v, 1); say(talk_ ? talk_.hit : hit ? HIT : CUT); return true;
  }
  // back to regular traffic
  function calm(q) { const i = mad.indexOf(q), v = q.v; if (i >= 0) mad.splice(i, 1); cool = 25; v.rage = 0; v.keep = 0; if (v === car || v.dead || !v.driver || !cars.includes(v)) return; v.mode = "free"; v.idle = 0; NPC.rejoin(v); }

  // round the block, when they can't see you. looks up the way again every second
  function round(q, dt) {
    const v = q.v; if (!q.way || (q.wayT -= dt) < 0) { q.way = HUD.findRoute(v.x, v.y, car.x, car.y); q.wayT = 1; } const way = q.way; if (!way || way.length < 2) return [car.x, car.y]; let b = 1e9, at = 0, run = 0; const L = [];
    for (let i = 1; i < way.length; i++) { const [ax, ay] = way[i - 1], [bx, by] = way[i], l = Math.hypot(bx - ax, by - ay) || 1, t = clamp(((v.x - ax) * (bx - ax) + (v.y - ay) * (by - ay)) / l / l, 0, 1), d = Math.hypot(ax + (bx - ax) * t - v.x, ay + (by - ay) * t - v.y); if (d < b - 0.1) { b = d; at = run + t * l; } L.push(l); run += l; }
    let far = at + 9 + Math.abs(v.speedF || 0) * 0.5; for (let i = 0; i < L.length; i++) { if (far <= L[i]) return [lerp(way[i][0], way[i + 1][0], far / L[i]), lerp(way[i][1], way[i + 1][1], far / L[i])]; far -= L[i]; } return [car.x, car.y];
  }
  function chase(q, dt) {
    const v = q.v; if (!cars.includes(v) || v === car || v.dead || !v.driver || v.mode !== "rage") return calm(q); const d = D(v, car); if (no() || d > LOST) return calm(q); if ((q.T -= dt) < 0) { if (d < 60) say(q.talk ? q.talk.over : OVER); return calm(q); }
    v.heat -= dt; q.honk -= dt; const foot = car === player, ps = speed(car), sp = v.speedF || 0, see = d < 60 && Math.abs(v.z - car.z) < 3 && clearLine(v.x, v.y, car.x, car.y); let tx, ty, want;
    if (d < (car.len || 1) / 2 + v.len / 2 + 0.7 && (q.lean += dt) > 0.6) again(q);      // no leaning on you down the whole street. back up and do it right
    if (see) { const k = clamp(d / 32, 0, 1); tx = car.x + car.vx * k; ty = car.y + car.vy * k; want = v.heat > 0 ? Math.max(3, ps - 5) : foot ? 11 : ps + 7 + d * 0.25; q.way = null; } else { [tx, ty] = round(q, dt); want = Math.min(32, 10 + Math.hypot(tx - v.x, ty - v.y) * 0.8); }
    const da = angDiff(Math.atan2(tx - v.x, v.y - ty), v.a), ad = Math.abs(da); if (ad > 0.5) want = Math.min(want, 13); if (ad > 1.2) want = Math.min(want, 8);
    v.stuckT = Math.abs(sp) < 1.2 && want > 4 ? (v.stuckT || 0) + dt : Math.max(0, (v.stuckT || 0) - dt); if (v.stuckT > 1) { v.rev = 1.2; v.stuckT = 0; }
    let gas = clamp((want - sp) * 0.4, -1, 1), st = clamp(da * 2.3, -1, 1), hb = ad > 0.9 && sp > 13; if (v.rev > 0) { v.rev -= dt; gas = -1; st = -st; hb = false; } GAME.drive(v, gas, st, hb, dt);
    if (q.honk < 0 && d < 45) { q.honk = rand(0.8, 2.6); SFX.horn(v, 0.9); }
  }
  function again(q) { q.lean = 0; q.v.heat = 1.6; if (speed(car) < 8) { q.v.rev = 1.2; q.v.stuckT = 0; } }
  // you hit them, or they got you and they're lining up another one. them running into you doesn't make it your fault
  GAME.on.bump.push((o, rel, you) => { const q = mad.find(q => q.v === o); if (q) { if (rel > 2.5 && !(o.heat > 0)) again(q); } else if (you && rel > 1.2) snap(o, 1); });

  // did you just pull out in front of anybody? you're in their lane, close, and a moment ago you weren't. it has to be you who moved over, and there has to be something for them to be mad about
  function cuts() {
    if (car === player || speed(car) < 2 || car.air) return; for (const v of NPC.near(car.x, car.y, 32)) {
      if (v === car || v.isPed || v.mode !== "lane" || !(v.v > 5) || Math.abs(v.z - car.z) > 2) continue; const fx = Math.sin(v.a), fy = -Math.cos(v.a), dx = car.x - v.x, dy = car.y - v.y, gap = dx * fx + dy * fy - (v.len + car.len) / 2, lat = Math.abs(-dx * fy + dy * fx), side = Math.abs(-car.vx * fy + car.vy * fx), wide = (v.wid + car.wid) / 2;
      const w = was.get(v), out = lat > wide + 0.1; if (out) { was.set(v, NPC.clock); continue; } if (lat > wide * 0.75 || w === undefined) continue; was.delete(v);
      if (NPC.clock - w < 1.2 && side > 0.8 && gap > -1 && gap < 3 + v.v * 0.6 && car.vx * fx + car.vy * fy < v.v + 3) { snap(v, 0); }
    }
  }
  // a yell doesn't tell you anything. the first time, say what's going on and what to do about it
  const teach = dt => { if (told) return; since = mad.length ? since + dt : 0; if (since > 2.8 && HUD.chat("they're mad at you. outrun them, or wait it out.", 3.6)) told = 1; };
  hooks.step.push(dt => { talk -= dt; cool -= dt; teach(dt); for (const q of [...mad]) chase(q, dt); if ((look -= dt) < 0) { look = 0.1; if (!no()) cuts(); } });
  return { snap, calm: () => { for (const q of [...mad]) calm(q); }, get mad() { return mad.map(q => q.v); } };
})();
