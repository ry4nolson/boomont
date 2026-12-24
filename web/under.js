// going under something. from straight up all you'd see is the bridge, so the camera drops down behind the car, goes under
// with you, and climbs back out on the other side. render3d.js asks for the shot, the bridges come from the road heights
"use strict";
const UNDER = (() => {
  // every bridge gets the numbers in SHOT. a place that needs its own goes in here: where it is, how far that reaches, and only
  // what's different. off: true leaves the camera alone there. map spots are in meters, same as everything else
  const PLACES = [];
  // back and up are how far behind and above the car it sits, ahead is how far past the car it looks, lead is how many seconds early it starts
  const SHOT = { back: 10.5, up: 3.5, ahead: 7, lead: 0.8, off: false }, FOOT = { back: 6, up: 2.7, ahead: 3 };
  const ROOM = 3.2, SLAB = 1.1, SWING = 0.55, SOFT = 11;             // how high counts as overhead, how thick a bridge is, seconds to swing down, how rounded off the ends of that are
  const st = { k: 0, v: 0, go: 0, on: false, yaw: 0, want: 0, shot: SHOT, lid: 0 }, hit = { h: Infinity, s: null };
  // the lowest road over your head at this spot
  function over(x, y, z) {
    hit.h = Infinity; hit.s = null;
    for (const s of query(x, y, x, y, "segs")) {
      if (s.r.c > 7 || !s.r.z || Math.max(s.az, s.bz) < z + ROOM) continue; const t = segT(x, y, s.ax, s.ay, s.bx, s.by), h = lerp(s.az, s.bz, t); if (h < z + ROOM || h >= hit.h) continue;
      const w = s.r.w / 2 + walkW(s.r) + 0.4; if (segDist2(x, y, s.ax, s.ay, s.bx, s.by) < w * w) { hit.h = h; hit.s = s; }
    }
    return hit.s;
  }
  // anything overhead between here and d meters that way
  function along(x, y, z, dx, dy, d) { for (let t = 0; ; t = Math.min(d, t + 3)) { if (over(x + dx * t, y + dy * t, z)) return t; if (t >= d) return -1; } }
  function shotAt(x, y, foot) { const p = PLACES.find(p => Math.hypot(p.x - x, p.y - y) < p.r); return foot || p ? { ...SHOT, ...foot ? FOOT : null, ...p } : SHOT; }
  // which way to look: down the road that goes under, or straight across the bridge if you aren't on one
  function aim(x, y, z, a) {
    const deck = hit.s, g = groundAt(x, y, z).seg; let b = g ? Math.atan2(g.bx - g.ax, -(g.by - g.ay)) : NaN; const turn = () => { if (Math.abs(angDiff(b, a)) > Math.PI / 2) b += Math.PI; return Math.abs(angDiff(b, a)); };
    if (!(turn() < 0.8)) { b = Math.atan2(deck.by - deck.ay, deck.bx - deck.ax); turn(); } return angDiff(b, 0);
  }
  // tilted: a bridge just south of you is in the way too, even though you aren't under it
  const behind = (f, z) => env.camMode === 1 && !!over(f.x, f.y + 3.5, z);
  let lx = 0, ly = 0;
  function step(dt, f) {
    if (Math.hypot(f.x - lx, f.y - ly) > 60) reset(); lx = f.x; ly = f.y;
    const z = f.z || 0, sp = Math.hypot(f.vx || 0, f.vy || 0);
    // the view's slid off somewhere. leave it alone while you're dragging it or parked, but if you're driving under a bridge the car wins
    const away = env.camMode < 2 && Math.hypot(look.px, look.py) > 3 && (sp < 2 || !st.on && (look.held || look.t < 0.3)), a = sp > 1.5 ? Math.atan2(f.vx, -f.vy) : f.a, fx = Math.sin(a), fy = -Math.cos(a);
    if (!st.on) {
      const s = shotAt(f.x, f.y, f.isPed); let t = s.off || away ? -1 : along(f.x, f.y, z, fx, fy, f.isPed ? 1 : 3 + sp * (s.lead + 0.4)); if (t < 0 && !s.off && !away && behind(f, z)) t = 0;
      if (t >= 0) { const y = aim(f.x + fx * t, f.y + fy * t, z, a); if (f.isPed || t <= 3 + sp * (s.lead + 0.4 * Math.abs(y) / Math.PI)) { st.on = true; st.shot = s; st.want = st.yaw + angDiff(y, st.yaw); if (st.k < 0.03) st.yaw = st.want = y; } }      // coming down the screen it has to turn all the way around, so it gets a head start
    } else {                                             // stays down till the car and the camera are both out from under
      const s = st.shot, bx = -Math.sin(st.yaw), by = Math.cos(st.yaw); if (away || !behind(f, z) && along(f.x, f.y, z, fx, fy, f.isPed ? 2 : Math.max(9, 5 + sp * s.lead)) < 0 && along(f.x, f.y, z, bx, by, s.back + 3) < 0) st.on = false;
    }
    // walks from one shot to the other at a steady pace with a spring on the end, so it can change its mind halfway without a jerk
    const pace = dt / (SWING * (1 + 0.6 * Math.abs(st.yaw) / Math.PI)); st.go = clamp(st.go + (st.on ? pace : -pace), 0, 1); st.yaw += (st.want - st.yaw) * Math.min(1, dt * 4);
    for (let n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n; n > 0; n--) { st.v += ((st.go - st.k) * SOFT * SOFT - 2 * SOFT * st.v) * h; st.k += st.v * h; }
    if (!st.on && !st.go && st.k < 0.002) reset(); return st.k;
  }
  function reset() { st.k = st.v = st.go = 0; st.on = false; st.yaw = st.want = 0; }
  // is there a bridge coming up? the blocks past it start loading early, since you're about to see farther than from up top
  let cx = 1e9, cy = 1e9, soon = false; function close(x, y) { if (Math.hypot(x - cx, y - cy) > 20) { cx = x; cy = y; soon = MAP.under.some(c => Math.hypot(c.x - x, c.y - y) < 170); } return soon; }
  // takes the shot you'd have had (looking at x, z, y from r away, e up from flat, facing north) and hands back the one to use
  const out = { x: 0, y: 0, z: 0, r: 0, e: 0, yaw: 0 };
  function shot(f, x, y, z, r, e) {
    const s = st.shot, k = clamp(st.k, 0, 1), g = s.back * clamp(1 / zoomMul, 0.75, 1.5) + s.ahead, up = s.up - 1.2, c = Math.sin(st.yaw), n = -Math.cos(st.yaw);
    out.x = lerp(x, f.x + c * s.ahead, k); out.y = lerp(y, f.y + n * s.ahead, k); out.z = lerp(z, z + 1.2, k); out.r = r * Math.pow(Math.hypot(g, up) / r, k); out.e = lerp(e, Math.atan2(up, g), k); out.yaw = st.yaw * k; return out;
  }
  // behind the car already: just keep its head down. gives back how high the camera can go
  function lid(dt, f, x, y, top) {
    const z = f.z || 0, d = Math.hypot(x - f.x, y - f.y) || 1, low = along(f.x, f.y, z, (x - f.x) / d, (y - f.y) / d, d) >= 0 || over(f.x + (f.vx || 0) * 0.4, f.y + (f.vy || 0) * 0.4, z);
    st.lid += ((low ? 1 : 0) - st.lid) * Math.min(1, dt * 7); if (st.lid < 0.004) st.lid = 0; return lerp(top, Math.min(top, z + DECK - SLAB - 1.7), st.lid);
  }
  // walking, and pointing where to drive, go by what's up on the screen. if you're already holding a direction when the camera
  // swings, it keeps meaning what it meant till you let go or push a different way
  let held = 0, heldA = 0; function up(x, y) { const a = Math.atan2(x, -y); if (Math.hypot(x, y) < 0.05 || Math.abs(angDiff(a, heldA)) > 0.5) { held = st.yaw * clamp(st.k, 0, 1); heldA = a; } return held; }
  return { PLACES, step, shot, lid, reset, over, up, close, st, get k() { return st.k; }, get yaw() { return st.yaw * clamp(st.k, 0, 1); } };
})();
