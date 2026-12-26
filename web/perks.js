// tacos, hamish's and car washes. eating makes you faster and harder to hurt, and a clean car's a faster car.
// olson's garage is still the only place that fixes one, a wash won't touch the dents.
"use strict";
const PERKS = (() => {
  const S = GAME.S, FED = 120, SHINE = 120, FOOD = ["hyena's", "taco smells", ELEVENTH.NAME, AWFUL.NAME], ATE = ["tacos. you could run through a wall.", "chips, salsa, three tacos. you feel fast.", "you ate the whole thing. nobody can hurt you. much."], PLATE = ["you cleaned the plate. hamish looked proud, then scared.", "ribs, wings, and something in a basket. you feel fast.", "all you can eat. it turns out that's a lot."];
  let foamT = 0, glint = 0, ate = "the tacos";
  const cost = n => SAVE.crime ? n : 0, broke = (p, n) => cost(n) > SAVE.cash ? `${p.n} is $${n}. you don't have $${n}.` : "", stopped = () => Math.hypot(car.vx, car.vy) < 2.5;
  // on foot or in the car, they'll bring it out
  function eat(p, now) {
    if (S.dead || S.busted || S.enter || !stopped() || p.used > now) return ""; if (player.hp >= 100 && S.fed > FED - 40) return "you're stuffed. give it a minute."; const no = broke(p, 12); if (no) return no;
    p.used = now + 6; if (cost(12)) GAME.pay(-12); player.hp = 100; S.fed = FED; ate = p.what || (p.n === ELEVENTH.NAME ? "that plate" : "the tacos"); SFX.pickup(); HUD.toast(`${p.n}. ${pick(p.said || (p.n === ELEVENTH.NAME ? PLATE : ATE))}`, 3.5); return "";
  }
  // the drive through one goes off while you roll. at the other one you stop and somebody hoses it down
  function wash(p, now) {
    if (car === player || car.dead || car.burn || p.used > now) return ""; const v = Math.hypot(car.vx, car.vy); if (p.thru ? v > 9 : v > 2.5) return p.thru ? "slow down. it's a car wash." : ""; if (car.shine > SHINE - 20) return ""; const no = broke(p, 10); if (no) return no;
    p.used = now + 6; if (cost(10)) GAME.pay(-10); car.shine = SHINE; car.boost = 1.18; foamT = 2.6; SFX.hiss(car.x, car.y); SFX.spray(); HUD.toast(`${p.n}. clean cars go faster. everybody knows that.`, 3.5); return "";
  }
  function open(m) {
    for (const p of m.pois) {
      const n = p.sign || parody(p), food = FOOD.includes(n), tub = p.k === "amenity:car_wash" && n; if (!food && !tub) continue;
      const thru = m.buildings.find(b => b.wash && Math.hypot(b.cx - p.x, b.cy - p.y) < 20); let q = thru ? { x: thru.cx, y: thru.cy, z: 0 } : snapToRoad(p.x, p.y, 200, 7); if (!thru && buildingAt(q.x, q.y)) q = snapToRoad(p.x, p.y, 200, 6);
      GAME.places.push({ kind: food ? "food" : "wash", n, x: q.x, y: q.y, z: q.z || 0, r: 4.2, thru: !!thru, go: food ? eat : wash, town: m.id, ...n === AWFUL.NAME ? { go: AWFUL.FOOD.go, what: AWFUL.FOOD.what } : {} });
    }
  }
  hooks.ready.push(() => open(MAP)); hooks.arrive.push(open);      // game.js closes them when you leave
  hooks.step.push(dt => {
    if (S.dead || S.busted) S.fed = 0; if (S.fed > 0 && (S.fed -= dt) <= 0) HUD.toast(ate + " wore off");
    for (const v of cars) if (v.shine > 0 && !v.away) { v.shine -= dt * (!v.road && Math.hypot(v.vx, v.vy) > 3 ? 4 : 1); if (v.shine > 0 && !v.dead) continue; v.shine = 0; v.boost = 1; if (v === car) HUD.toast("car's dirty again"); }      // grass and mud get it dirty four times as fast
    if (car === player) { foamT = 0; return; } const [fx, fy] = [Math.sin(car.a), -Math.cos(car.a)], spot = () => { const u = rand(-0.5, 0.5) * car.len, w = rand(-0.5, 0.5) * car.wid; return { x: car.x + fx * u - fy * w, y: car.y + fy * u + fx * w }; };
    if (foamT > 0) { foamT -= dt; for (let i = 0; i < 3; i++) if (Math.random() < dt * 30) R3.puff({ ...spot(), z: car.z + rand(0.5, car.ht), vx: car.vx * 0.7 + rand(-1, 1), vy: car.vy * 0.7 + rand(-1, 1), vz: rand(0.2, 1.4), life: rand(0.6, 1.3), size: rand(0.16, 0.4), grow: 0.25, r: 0.9, g: 0.94, b: 1, a: 0.75, grav: 2.5 }); }
    else if (car.shine > 0 && (glint -= dt) < 0) { glint = rand(0.15, 0.5); R3.puff({ ...spot(), z: car.z + car.ht * rand(0.6, 1), vx: car.vx, vy: car.vy, vz: 0, life: 0.22, size: 0.16, grow: 0, r: 3, g: 3, b: 2.6, a: 1, add: 1 }); }
  });
  return { FED, SHINE, eat };
})();
