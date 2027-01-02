// she can't believe they're sold out of essential oils. she stands out front of whichever store you're closest to and lets the stock guy
// have it. he doesn't know. he just does the carts. pull up or walk up and you hear it. the quote's ryan's, off the tv. the rest is ours.
"use strict";
const OILS = (() => {
  const S = GAME.S, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), QUOTE = "i can't believe you're sold out of essential oils!";
  // where the two of them stand: the middle, and which way the store is
  const SPOTS = [
    { n: "HELL", x: -2435.5, y: -603, a: -Math.PI / 2, shirt: "#a02318", bit: ["her:this whole place is on fire and there's not one drop of lavender.", "him:it's HELL, ma'am.", "her:i KNOW where i am."] },
    { n: "marked casket", x: -3031, y: 300, a: Math.PI / 2, shirt: "#5b2330", bit: ["her:a whole store full of caskets and no tea tree oil.", "him:it's just the name, ma'am.", "her:well it's about to be a coincidence."] },
    { n: "wahblues", x: -2183.4, y: 654, a: Math.PI / 2, shirt: "#23395c", bit: ["her:it's a drugstore. how are you out of medicine?", "him:we've got medicine.", "her:not THAT kind."] },
    { n: "one open register", x: -2462, y: -1330, a: 0, shirt: "#23395c", bit: ["her:i stood in line forty minutes to hear this.", "him:we've only got the one register.", "her:i've SEEN the sign."] },
  ];
  const BITS = [
    ["her:what am i supposed to put on it now?", "him:on what?", "her:ALL of it."],
    ["him:some guy with a beard bought all of it.", "her:ALL of it?", "him:he brought a truck."],
    ["him:we've got vegetable oil.", "her:for my temples?", "him:for, like, fries."],
    ["him:we've got motor oil.", "her:is it organic?", "him:it's 10w-30."],
    ["her:do you know how many people i've got under me?", "him:no ma'am.", "her:nine. it was eleven."],
    ["her:i need peppermint. i need it now.", "him:we've got gum.", "her:...what kind of gum?"],
    ["her:my diffuser is at home running on WATER.", "him:isn't that a humidifier?", "her:you take that back."],
    ["her:check the back.", "him:this is the back. they put me out here.", "her:then check the front."],
    ["her:i want to talk to somebody who knows about oil.", "him:the refinery's right down the road.", "her:do they do frankincense?"],
    ["her:what's your name?", "him:i just do the carts.", "her:i'm writing down \"carts.\""],
  ];
  FOLK.lend("oils", "track", () => SPOTS.reduce((a, b) => Math.hypot(b.x - camX, b.y - camY) < Math.hypot(a.x - camX, a.y - camY) ? b : a));
  let pair = null, bag = [], play = null, rest = 0, lookT = 0, lx = 0, ly = 0, jump = 0, met = new Set();
  const here = p => people.includes(p) && !p.down, drop = () => { if (pair) for (const p of [pair.her, pair.him]) { const i = people.indexOf(p); if (i >= 0 && !p.down) people.splice(i, 1); } pair = null; play = null; };
  function put(s) {
    const cx = Math.cos(s.a), cy = Math.sin(s.a), one = (k, o) => { const p = makePerson(s.x + cx * k * 0.7, s.y + cy * k * 0.7, { job: "stand", look: s.a - k * Math.PI / 2, a: s.a - k * Math.PI / 2, ...o }); p.home = [p.x, p.y]; p.was = p.hp; people.push(p); return p; };
    rest = 0; pair = { s, her: one(-1, { who: "oils", oils: "her", pants: "#2a2530" }), him: one(1, { who: "polo", oils: "him", shirt: s.shirt, pants: "#5a4a38" }) };
  }
  // standing there going at it. a car, a gun or a fist and they run for it, then they walk back and pick it up again
  function work(p, dt, turn) {
    const dx = p.x - car.x, dy = p.y - car.y, d = Math.hypot(dx, dy) || 1;
    if (!(p.spook > 1)) for (const c of NPC.near(p.x, p.y, 20)) {      // anybody's car, not just yours
      const v = Math.hypot(c.vx, c.vy), x = p.x - c.x, y = p.y - c.y, l = Math.hypot(x, y) || 1; if (c.isPed || v < 5 || l > (p.calm ? 3 + v * 0.4 : 5 + v * 0.7) || x * c.vx + y * c.vy < 0 || Math.abs(x * c.vy - y * c.vx) / v > c.wid / 2 + (p.calm ? 0.4 : 1.2)) continue;      // calm is somebody who stands next to traffic all day
      const k = x * -c.vy + y * c.vx > 0 ? 1 : -1; p.spook = 2.5; p.fx = -c.vy / v * k; p.fy = c.vx / v * k; if (Math.random() < 0.4) SFX.scream(p); break;
    }
    if (p.hp < p.was) { p.was = p.hp; p.spook = 5; p.fx = dx / d; p.fy = dy / d; SFX.scream(p); }
    const run = p.spook > 0, hx = p.home[0] - p.x, hy = p.home[1] - p.y, h = Math.hypot(hx, hy); p.off = run || h > 0.4; p.job = p.off ? "back" : p.hush ? "wait" : "stand";
    if (run) { p.spook -= dt; const sp = 4.6, nx = p.x + p.fx * sp * dt, ny = p.y + p.fy * sp * dt; if (buildingAt(nx + p.fx * 0.4, ny + p.fy * 0.4) || sinksAt(nx, ny, 0)) { const t = p.fx; p.fx = -p.fy; p.fy = t; } else { p.x = nx; p.y = ny; } BUMP.around(p, p.x + p.fx * 6, p.y + p.fy * 6, sp, dt); p.phase += dt * 13; p.amp = 1; turn(p, p.fx, p.fy, 0.3); }
    else if (h > 0.1) { const sp = Math.min(p.pace || 1.6, h / dt); p.x += hx / h * sp * dt; p.y += hy / h * sp * dt; if (h > 0.4) { if (!p.slip) BUMP.around(p, ...p.home, sp, dt); p.phase += dt * sp * 4.6; p.amp = 0.5; turn(p, hx / h, hy / h, Math.min(1, dt * 6)); } }
    else { p.amp = 0; p.a += angDiff(p.look + Math.sin(NPC.clock * 0.5 + p.speed * 9) * 0.2, p.a) * Math.min(1, dt * 3); }
  }
  function script(s) { if (!met.has(s)) { met.add(s); return s.bit; } if (!bag.length) bag = BITS.map(b => [Math.random(), b]).sort((a, b) => a[0] - b[0]).map(b => b[1]); return bag.pop(); }
  hooks.step.push(dt => {
    rest -= dt; jump = Math.hypot(camX - lx, camY - ly) > 80 ? 0.5 : jump - dt; lx = camX; ly = camY; if (DEMO.on || STRESS.on) return drop();
    if ((lookT -= dt) < 0 || jump > 0) {
      lookT = 0.5; const open = env.hour > 6 && env.hour < 22.5, me = { x: camX, y: camY }, s = SPOTS.reduce((a, b) => D(b, me) < D(a, me) ? b : a), ok = p => jump > 0 || NPC.farSpot(p.x, p.y, 3);
      if (pair && (pair.s !== s || !open || !here(pair.her) || !here(pair.him)) && ok(pair.s)) { if (D(pair.s, me) > 60 || !open) drop(); }      // somebody got hurt. they're back once you've been gone a bit
      if (!pair && open && D(s, me) < 200 && ok(s)) put(s);
    }
    if (!pair) return; const { her, him, s } = pair; if (her.body) her.shirt = "#7a4a8a";      // people.js picks a shirt for everybody. she's only got the one
    if (!here(her) || !here(him)) { play = null; return; }
    if (her.off || him.off) { play = null; rest = 3; if (!pair.ran && her.spook > 0 && D(her, car) < 30) { pair.ran = 1; HUD.toast("\"see? lavender would've fixed this!\"", 3); } return; } pair.ran = 0;
    const near = D(s, car) < (car === player ? 9 : 14) && Math.hypot(car.vx, car.vy) < 7, busy = S.stars || S.dead || S.busted || MISSIONS.cur || BOOTH.on;
    if (!play) { if (near && !busy && rest <= 0 && !POPS.few()) play = { l: ["her:" + QUOTE, "him:what?", ...script(s)], i: 0, t: 0 }; return; }
    if (busy || D(s, car) > 26) { play = null; rest = 8; return; } if (HUD.cut && play.i && play.t > 0) { play.i--; play.t = 0; } if ((play.t -= dt) > 0) return;
    if (play.i >= play.l.length) { play = null; rest = 14; return; }
    const q = play.l[play.i], mad = q.startsWith("her:"), t = q.slice(4), long = 1.5 + t.length * 0.045; if (!HUD.chat(mad ? `"${t}"` : `the cart guy: "${t}"`, long + 0.3)) return; play.t = long; if (play.i++ === 0) SFX.scream(her);
  });
  return { work, SPOTS, BITS, QUOTE, get pair() { return pair; } };
})();
