// the shameless plugs. ryan opened a real shop (shirts, hats, a mug, stickers) and wanted it in here, his words: "shameless plugs". so there's a giant one on no parkin' street, the kind on an extension cord.
// the rest is two of the message boards over the interstate, a line now and then when you're wasted or busted, and a button on the title and in the menu. none of it gets in the way of playing, and nothing in the game costs real money.
// main.js gets this once the title's up. it doesn't load any pictures, it's all shapes.
"use strict";
window.PLUG = (() => {
  const NAME = "shameless plug", SHOP = "https://shop.boomont.com/?utm_source=game", C = { x: 137, y: 386 }, A = 0.86, U_ = [Math.cos(A), Math.sin(A)], V_ = [-U_[1], U_[0]], at = (u, v) => ({ x: C.x + U_[0] * u + V_[0] * v, y: C.y + U_[1] * u + V_[1] * v }), S = GAME.S, $ = i => document.getElementById(i);      // v goes toward the street
  const mine = c => c.i === Math.floor(C.x / 250) && c.j === Math.floor(C.y / 250), SIGN = [-5.4, 1.5], TALL = 7.2, OR = [1, 0.25, 0.015], DK = [0.62, 0.13, 0.01], ST = [0.62, 0.63, 0.66], INK = [0.05, 0.05, 0.06], WT = [0.93, 0.92, 0.88];
  const go = () => window.open(SHOP, "_blank", "noopener");

  // ---------------------------------------------------------------- the plug, and the sign next to it
  let sign = null, big = null;
  function place(c) {
    if (!mine(c)) return; const by = (x, y) => Math.hypot(x - C.x, y - C.y) < 8; for (const k of ["autoSpots", "lotSpots", "lotLamps", "trees"]) if (c[k]) c[k] = c[k].filter(s => !(Array.isArray(s) ? by(s[0], s[1]) : by(s.x, s.y))); c.props = c.props.filter(q => !by(q.x, q.y));
    c.lamps.push({ ...at(0, 3.4), z: 0.5, wall: 12, lot: 1, rgb: [2.2, 1.5, 0.8], get off() { return big && big.hit; } }, { ...at(SIGN[0], SIGN[1]), z: 5, wall: 8, lot: 1, rgb: [1.5, 1.4, 1.3], get off() { return sign && sign.hit; } });
  }
  function raise(c, { loose, box, bucket }) {
    if (!mine(c)) return; const { B, limb } = PIPEYARD.tools(bucket, box, { at, U_, V_, A }), put = (k, u, v, a, hw, hl, ht, draw, o) => { const q = at(u, v); loose(k, q.x, q.y, a, hw, hl, ht, draw, o); return c.things[c.things.length - 1]; };
    big = put("bigplug", 0, 0, A, 1.5, 1.5, TALL, () => {
      // three times around on the ground, then up the middle
      const P = [], n = 42; for (let i = 0; i <= n; i++) { const t = i / n, a = t * TAU * 2.6 + 0.6, r = 3.1 - t * 1.15; P.push([Math.cos(a) * r, 0.24 + t * 0.55, Math.sin(a) * r]); } const e = P[n]; for (const [k, y] of [[0.72, 0.95], [0.36, 1.2], [0.1, 1.55], [0, 2]]) P.push([e[0] * k, y, e[2] * k]);
      for (let i = 1; i < P.length; i++) limb(P[i - 1], P[i].map((k, j) => k + (k - P[i - 1][j]) * 0.16), 0.24, 0.24, i % 2 ? OR : [0.94, 0.22, 0.012], 7);
      for (let i = 0; i < 4; i++) limb([0, 1.75 + i * 0.22, 0], [0, 1.9 + i * 0.22, 0], 0.42 + i * 0.05, 0.42 + i * 0.05, DK, 12);      // the bendy part
      const Q = [[2.5, 0.62], [2.8, 1.02], [3.3, 1.08], [4.1, 1.05], [4.5, 1.34], [5.1, 1.38], [5.25, 1.3], [5.26, 0.01]]; for (let i = 1; i < Q.length; i++) limb([0, Q[i - 1][0], 0], [0, Q[i][0], 0], Q[i - 1][1], Q[i][1], i === 7 ? DK : OR, 18);
      for (let i = 0; i < 4; i++) limb([0, 3.2 + i * 0.24, 0], [0, 3.3 + i * 0.24, 0], 1.13, 1.13, DK, 18);      // where you grab it
      for (const k of [-1, 1]) { B(k * 0.52, 0.25, 5.25, 0.16, TALL - 5.25, 0.62, ST); for (const s of [-1, 1]) limb([k * 0.52 + s * 0.082, TALL - 0.5, 0.25], [k * 0.52 + s * 0.086, TALL - 0.5, 0.25], 0.13, 0.004, INK, 10); } limb([0, 5.25, -0.62], [0, TALL - 0.2, -0.62], 0.22, 0.22, ST, 10); limb([0, TALL - 0.2, -0.62], [0, TALL, -0.62], 0.22, 0.02, ST, 10);
    }, { keep: 0.6, hard: 5, col: OR });
    // it reads from both ways down the street
    { const [u, v] = SIGN, T = PIPEYARD.tools(bucket, box, { at: (a, b) => at(-b, a), U_: V_, V_: [-U_[0], -U_[1]], A: A + Math.PI / 2 }), W = 4.4; sign = put("plugsign", u, v, A + Math.PI / 2, W / 2, 0.16, 4.5, () => {
      for (const e of [-1.9, 1.9]) T.limb([v + e, 0, -u], [v + e, 4.3, -u], 0.1, 0.1, ST, 7); T.B(v, -u, 1.5, W, 2.8, 0.16, INK); T.B(v, -u, 4.3, W + 0.16, 0.1, 0.24, OR);
      for (const f of [1, -1]) { const d = -u + f * 0.09; T.stand("SHAMELESS PLUG", v, d, 3.62, W - 0.5, f, OR, 0.9); T.stand("SHIRTS. HATS. STICKERS.", v, d, 2.85, W - 0.9, f, WT, 0.75); T.stand("SHOP.BOOMONT.COM", v, d, 2.05, W - 0.5, f, OR, 0.85); }
    }, { keep: 0.75, hard: 3, col: INK }); }
  }

  // ---------------------------------------------------------------- the buttons
  const button = (id, t, f) => { const b = document.createElement("button"); b.id = id; b.textContent = t; b.addEventListener("click", e => { e.stopPropagation(); f(); }); return b; };
  $("t-row").append(button("b-shop", "get a shirt", go)); $("b-log").after(button("b-shop2", "get a shirt. a real one", go));
  const here = button("plug", "get a shirt. a real one", go); here.hidden = true; here.style.cssText = "pointer-events:auto;background:#ff8a1f;color:#17120a;text-shadow:none;padding:9px 18px 11px;min-height:44px;border-radius:4px;font-size:20px;font-weight:800"; for (const k of ["pointerdown", "pointerup"]) here.addEventListener(k, e => e.stopPropagation()); $("low").append(here);

  // ---------------------------------------------------------------- the boards. they get built when you get close, so changing the words before that is enough
  const ADS = [[2, ["this one's an ad", "shop.boomont.com", "it ain't too bad"]], [8, ["need a shirt?", "shop.boomont.com", "it won't hurt"]]];
  for (const [i, say] of ADS) { const s = BOARDS.list[i]; if (!s) continue; s.say = say; if (s.m) { s.m.parent.remove(s.m); s.m.geometry.dispose(); s.m = null; } }

  // ---------------------------------------------------------------- when it goes bad. the first time, then every third one
  const LINES = { wasted: ["the shirt would've made it. shop.boomont.com", "you can't take it with you. you can get a hat though. shop.boomont.com", "they had to cut your shirt off. shop.boomont.com"], busted: ["they took your guns. they can't take your shirt. shop.boomont.com", "court's monday. wear something nice. shop.boomont.com", "you get one call and one shameless plug. shop.boomont.com"] }; let n = 0;
  GAME.on.death.push(how => { if (LINES[how] && n++ % 3 === 0 && !DEMO.on) HUD.big(how, how === "wasted" ? "#d8402f" : "#5fa0ff", LINES[how][(n / 3 | 0) % 3]); });

  // ---------------------------------------------------------------- stop by it and there's a button. and it's live, so it sparks
  let t = 0, was = false, zap = 2, arc = 0;
  hooks.step.push(dt => {
    if ((t -= dt) > 0) return; t = 0.2; const d = Math.hypot(car.x - C.x, car.y - C.y), on = S.state === "play" && !DEMO.on && !STRESS.on && !S.stars && !S.dead && !S.busted && !MISSIONS.cur && d < (here.hidden ? 11 : 14) && Math.hypot(car.vx, car.vy) < 4;
    if (here.hidden === on) here.hidden = !on; if (on && !was) { was = true; HUD.toast("it's a plug. it's got no shame.", 2.8); } if (d > 60) was = false;
  });
  hooks.frame.push((dt, night) => {
    if (Math.hypot(car.x - C.x, car.y - C.y) > 160 || big && big.hit) return; if ((zap -= dt) < 0) { zap = 2 + Math.random() * 4; arc = 0.28; } if ((arc -= dt) < 0) return;
    for (let i = 0; i < 6; i++) { const q = at((i / 5 - 0.5) * 1.04, 0.25 + Math.random() * 0.12), k = (1 + night * 2) * (0.5 + Math.random()); R3.glow(q.x, q.y, TALL + 0.05 + Math.sin(i / 5 * Math.PI) * 0.35 + Math.random() * 0.12, 0.34, 1.1 * k, 1.6 * k, 3 * k); }
  });

  { const q = snapToRoad(C.x, C.y, 60, 8); WORLD.landmarks.push({ n: NAME, x: C.x, y: C.y, gx: q.x, gy: q.y, k: 8, look: ["#17120a", "#ff7a1a", "#ffffff"], late: 2 }); } for (const c of WORLD.near(C.x, C.y, 1)) if (c.trees) { place(c); WORLD.mend(C.x, C.y); }      // that block was already up before this file got here
  return { NAME, SHOP, C, SIGN, TALL, ADS, LINES, at, place, raise, get big() { return big; }, get sign() { return sign; } };
})();
