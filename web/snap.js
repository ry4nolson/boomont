// takes a picture of each person somebody made, for the numbers page. that page opens the game in a little window nobody sees, with ?snap on the end, and hands it a list of looks.
// it's the same lot and the same bodies as make.js, so nobody has to keep a second way to draw them. nothing gets saved or counted in here.
"use strict";
window.SNAP = (() => {
  window.save = () => {}; SAVE.quality = "low"; SAVE.look = ""; const ask = parent.snaps, W = 360, H = 480, left = ask ? ask.want.slice() : []; let p = null, look = null, code = "", still = 0, t = 0, over = false;
  const out = document.createElement("canvas"); out.width = W; out.height = H; const g = out.getContext("2d");
  const ready = l => { const P = FOLK.find(l.who); return !!(P && P.m) && (!l.race || !!FACES.get(l, true) || FACES.lost(l)) && CROP.ready(l) && PARTS.ready(l); };
  function next() { look = null; while (left.length && !look) look = LOOKS.read(code = left.shift()); still = t = 0; if (!look) { over = true; ask.done(); return; } MAKE.wear(p, look); }
  // the whole person, turned a little, with a bit of room over their hair
  function shoot(dt) {
    const o = PICK.spot(), z = groundAt(o.x, o.y).z, tall = (LOOKS.BODY[look.body].head[0] * LOOKS.height(look)) * 1.08 + 0.42, r = 5, see = tall + 0.16, mid = z + see / 2 - 0.12, fov = Math.atan(see / 2 / r) * 360 / Math.PI;
    Object.assign(p, { x: o.x, y: o.y, vx: 0, vy: 0, amp: 0, down: 0, a: Math.PI + 0.3 }); Object.assign(env, { hour: 16, cloudy: 0, rain: 0, wet: 0, flood: 0, flash: 0, grey: 0, cine: { pos: [o.x, mid + 0.15, o.y + r], look: [o.x, mid, o.y], fov } }); R3.frame(dt, { x: o.x, y: o.y, z, vx: 0, vy: 0, len: 4 });
  }
  function frame(dt) {
    if (over || !ask) return; if (!p) { PICK.empty(); MAIN.pose(true); p = MAKE.stand(); next(); if (over) return; }
    shoot(dt); t += dt; if (ready(look)) still++; if (still < 14 && t < 25) return;      // the first few after they've got everything on, their hair and shirt are still settling
    const c = R3.renderer.domElement, k = Math.min(c.width / W, c.height / H), w = W * k, h = H * k, me = code; g.drawImage(c, (c.width - w) / 2, (c.height - h) / 2, w, h, 0, 0, W, H); if (still) out.toBlob(b => { if (b) ask.got(me, b); }, "image/webp", 0.85); next();
  }
  return { frame };
})();
