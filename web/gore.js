// blood on the screen when you're hurt. the worse off you are the more there is, and it goes away as you heal.
// you heal to 50 by yourself (HALF in game.js), so that's where it starts. leave those two the same or it never goes away.
// a fresh hit throws extra on that runs off in a second or two. it's a flat picture under the buttons and the map, so it never covers one,
// and it stays out of the middle so you can see the road. it only gets drawn again when it changes, and there's nothing there when you're fine.
"use strict";
const GORE = (() => {
  const c = document.getElementById("gore"), g = c.getContext("2d"), FINE = 50, MOST = 26, TAU_ = Math.PI * 2;      // over FINE you only see fresh hits
  let spots = [], W = 0, H = 0, was = 100, fresh = 0, up = false;

  // its own dice, so the checks that count on Math.random get the same town
  const dice = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  function lay() {
    W = innerWidth; H = innerHeight; const d = Math.min(1.5, devicePixelRatio || 1), r = dice(409), m = Math.min(W, H), tall = H > W; c.width = Math.round(W * d); c.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0); spots = [];
    for (let i = 0; i < MOST; i++) {
      // the first few are in the corners, then down the sides. the top and bottom only near the ends, because the road's in the middle
      const right = i % 2, low = (i >> 1) % 2, end = i < 8 || i % 3 === 0; let x, y; const near = r();
      if (end) { x = near * 0.17 * W; y = (low ? 1 : 0) * H; if (r() < 0.5) { x = 0; y = low ? H - near * 0.22 * H : near * 0.22 * H; } } else { x = 0; y = (0.16 + 0.68 * near) * H; }
      if (right) x = W - x; const at = Math.atan2(H / 2 - y, W / 2 - x), R = m * (tall ? 0.075 : 0.085) * (0.55 + r() * 0.95);
      spots.push({ t: 0.04 + 0.9 * (i / MOST), a: 0, p: blot(x, y, R, at, r), x, y, R });
    }
  }
  // one splat: a ragged middle, a lot of thin fingers thrown toward the middle of the screen, and spray past the ends of them. mostly tiny, a few big
  function blot(x, y, R, at, r) {
    const p = new Path2D(), wet = new Path2D(), arm = [], k = [r() * 9, r() * 9, r() * 9, r() * 9]; for (let i = 0; i < 13; i++) arm.push({ a: at + (r() - 0.5) * 3, l: 0.1 + r() ** 3 * 1.5, w: 0.028 + r() * 0.055 });
    const out = a => { let q = 0.66 + 0.13 * Math.sin(a * 3 + k[0]) + 0.08 * Math.sin(a * 7 + k[1]) + 0.045 * Math.sin(a * 17 + k[2]) + 0.025 * Math.sin(a * 31 + k[3]); for (const f of arm) { const d = Math.abs(Math.atan2(Math.sin(a - f.a), Math.cos(a - f.a))) / f.w; q += f.l * Math.exp(-(d ** 1.3)); } return q * R; }, pts = [];
    for (const f of arm) for (const o of [-3, -1.7, -0.9, -0.4, 0, 0.4, 0.9, 1.7, 3]) pts.push(f.a + o * f.w); for (let i = 0; i < 70; i++) pts.push(at + i / 70 * TAU_); const l = pts.map(a => ((a % TAU_) + TAU_) % TAU_).sort((a, b) => a - b), on = a => [x + Math.cos(a) * out(a), y + Math.sin(a) * out(a)];
    l.forEach((a, i) => { const [px, py] = on(a), [qx, qy] = on(l[(i + 1) % l.length]), mx = (px + qx) / 2, my = (py + qy) / 2; if (!i) p.moveTo(mx, my); else p.quadraticCurveTo(px, py, mx, my); }); p.closePath();
    const drop = (dx, dy, s, a, long) => { p.moveTo(dx + Math.cos(a) * s * long, dy + Math.sin(a) * s * long); p.ellipse(dx, dy, s * long, s, a, 0, TAU_); if (s > 1.8) wet.ellipse(dx - s * 0.2, dy - s * 0.35, s * 0.4, s * 0.16, a, 0, TAU_), wet.closePath(); };
    for (const f of arm) if (f.l > 0.3) { let q = out(f.a) + R * 0.05; for (let i = 0; i < 4; i++) { const s = R * 0.05 * (0.25 + r() * 0.75) * (1 - i * 0.18), a = f.a + (r() - 0.5) * 0.07; drop(x + Math.cos(a) * q, y + Math.sin(a) * q, s, a, 1.2 + r() * 1.6); q += R * (0.09 + r() * 0.24); } }
    for (let i = 0; i < 46; i++) { const a = at + (r() + r() - 1) * 1.7, q = R * (0.75 + r() * r() * 2.1); drop(x + Math.cos(a) * q, y + Math.sin(a) * q, Math.max(0.45, R * (0.007 + r() ** 5 * 0.055)), a, 1 + r() * 0.5); }
    return { p, wet };
  }
  function draw() {
    g.clearRect(0, 0, W, H);
    for (const s of spots) if (s.a > 0.01) {
      const f = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.R * 1.7); f.addColorStop(0, "rgba(44,1,3,.94)"); f.addColorStop(0.4, "rgba(80,3,5,.9)"); f.addColorStop(1, "rgba(116,6,6,.84)");
      g.globalAlpha = s.a; g.fillStyle = f; g.fill(s.p.p); g.fillStyle = "rgba(255,190,180,.22)"; g.fill(s.p.wet);
    }
    g.globalAlpha = 1;
  }

  const bad = () => clamp((FINE - player.hp) / FINE, 0, 1);      // 0 is fine, 1 is dead
  function step(dt) {
    const S = GAME.S, hp = Math.max(0, player.hp); if (S.god || DEMO.on || STRESS.on) { was = hp; if (up) wipe(); return; }
    if (hp < was - 0.5) fresh = Math.min(0.5, fresh + 0.1 + (was - hp) * 0.012); else if (hp > was + 40 && hp >= 100) fresh = 0; was = hp; fresh = Math.max(0, fresh - dt * 0.28);
    const n = Math.min(1, (S.dead ? 1 : bad()) + fresh); if (!up && n <= 0) return;
    let new_ = !up || W !== innerWidth || H !== innerHeight, left = false; if (new_) { const a = spots.map(s => s.a); lay(); spots.forEach((s, i) => s.a = a[i] || 0); }
    for (const s of spots) { const to = n > s.t ? 1 : 0, a = to ? Math.min(1, s.a + dt * 9) : Math.max(0, s.a - dt * 1.1); if (a !== s.a) { s.a = a; new_ = true; } if (a || to) left = true; }
    if (!left && n <= 0) return wipe(); if (new_) draw(); if (!up) { up = true; c.hidden = false; }
  }
  function wipe() { up = false; fresh = 0; c.hidden = true; for (const s of spots) s.a = 0; c.width = c.height = 1; W = 0; }      // hands the memory back too
  return { step, wipe, get on() { return up; }, get much() { return spots.reduce((n, s) => n + s.a, 0) / MOST; } };
})();
