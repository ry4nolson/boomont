// 409. it's the area code, and the game was named that for a while. big ones painted on roofs, and what happens at 4:09. the small ones are all over, README has a list.
"use strict";
const FOUR = (() => {
  // the middle of each roof, map meters, and what color the paint was
  const ROOFS = [[160, 484, "y"], [159, -221, "w"], [29, -175, "y"], [496, -68, "w"], [-597, -29, "y"], [-1109, -41, "w"], [-1709, -1016, "y"], [-1490, -1313, "w"], [-2286, 819, "y"], [-2622, -460, "w"]], PAINT = { w: [0.8, 0.78, 0.71], y: [0.9, 0.56, 0.09] };
  // block numbers, [left, top, right, bottom] in a box 3 wide and 5 tall
  const B = 0.92, NUM = { 4: [[0, 0, B, 3.1], [B, 2.2, 3 - B, 3.1], [3 - B, 0, 3, 5]], 0: [[0, 0, B, 5], [3 - B, 0, 3, 5], [B, 0, 3 - B, B], [B, 5 - B, 3 - B, 5]], 9: [[0, 0, B, 3.1], [B, 0, 3 - B, B], [B, 2.2, 3 - B, 3.1], [3 - B, 0, 3, 5], [0, 5 - B, 3 - B, 5]] }, WIDE = 10.4;
  // world.js calls this for every flat roof. painted along a wall, whichever way reads best with north up
  function roof(b, bucket) {
    const q = ROOFS.find(r => r[0] > b.bb[0] && r[0] < b.bb[2] && r[1] > b.bb[1] && r[1] < b.bb[3] && inPoly(r[0], r[1], b.p)); if (!q) return false;
    let a = Math.atan2(b.p[3] - b.p[1], b.p[2] - b.p[0]); a -= Math.round(a / (Math.PI / 2)) * Math.PI / 2; const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [q[0] + u * c - v * s, q[1] + u * s + v * c];
    let k = 2.8; const fits = () => [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([i, j]) => inPoly(...at(i * (WIDE / 2 * k + 1.5), j * (2.5 * k + 1.5)), b.p)); while (k > 0.8 && !fits()) k -= 0.2;
    const m = bucket("kit"); [4, 0, 9].forEach((d, i) => { for (const [x0, y0, x1, y1] of NUM[d]) m.quad(...[[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => { const [X, Z] = at((x + i * 3.7 - WIDE / 2) * k, (y - 2.5) * k); return [X, b.flatY + 0.06, Z, 0.125, 0.875]; }), [0, 1, 0], PAINT[q[2]]); });
    return true;
  }
  // 4:09, morning and afternoon. everybody close leans on the horn. the first one pays
  const T = 4 + 9 / 60; let was = null, left = 0, wait = 0, paid = false;
  hooks.step.push(dt => {
    const h = env.hour % 12, hit = was !== null && was < T && h >= T && h - was < 0.1; was = h; if (DEMO.on || STRESS.on || GAME.S.state !== "play") { left = 0; return; }
    if (hit) { left = 14; wait = 0; if (paid) HUD.toast("it's 4:09.", 3); else { paid = true; GAME.pay(409); HUD.toast("it's 4:09. here's $409.", 4); } }
    if (left > 0 && (wait -= dt) <= 0) { wait = 0.28 + Math.random() * 0.2; left--; const l = cars.filter(v => v !== car && v.driver && Math.hypot(v.x - car.x, v.y - car.y) < 45); if (l.length) SFX.horn(pick(l), 0.25 + Math.random() * 0.7); }
  });
  return { ROOFS, roof };
})();
