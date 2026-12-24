// going under something. from straight up all you'd see is the bridge, so the camera drops down on a slant, moves in, and
// the piece of bridge over you goes see through till you're out. render3d.js asks for the shot, the bridges come from the road heights
"use strict";
const UNDER = (() => {
  // every bridge gets the numbers in SHOT. a place that needs its own goes in here: where it is, how far that reaches, and only
  // what's different. off: true leaves the camera alone there. map spots are in meters, same as everything else
  const PLACES = [];
  // back is how far off the camera sits, tilt is how high (90 is straight down), ahead is how far past the car it looks, hole is how wide
  // the see through part is, lead is how many seconds early it starts
  const SHOT = { back: 36, tilt: 44, ahead: 9, hole: 19, lead: 0.7, off: false }, FOOT = { back: 15, ahead: 2, hole: 9 };
  const ROOM = 3.2, SLAB = 1.1, SWING = 0.55, SOFT = 11;             // how high counts as overhead, how thick a bridge is, seconds to swing down, how rounded off the ends of that are
  const st = { k: 0, v: 0, go: 0, on: false, dx: 0, dy: 0, back: 0, tilt: 0, hole: 0, lid: 0 }, hit = { h: Infinity, s: null };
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
  // the camera sits south of you, so a bridge just that way is in the way too, even though you aren't under it
  const behind = (f, z) => (env.camMode === 1 || st.on) && !!over(f.x, f.y + 5, z);
  let lx = 0, ly = 0;
  function step(dt, f) {
    if (Math.hypot(f.x - lx, f.y - ly) > 60) reset(); lx = f.x; ly = f.y;
    const z = f.z || 0, sp = Math.hypot(f.vx || 0, f.vy || 0);
    // the view's slid off somewhere. leave it alone while you're dragging it or parked, but if you're driving under a bridge the car wins
    const away = env.camMode < 2 && Math.hypot(look.px, look.py) > 3 && (sp < 2 || !st.on && (look.held || look.t < 0.3)), a = sp > 1.5 ? Math.atan2(f.vx, -f.vy) : f.a, fx = Math.sin(a), fy = -Math.cos(a);
    const s = shotAt(f.x, f.y, f.isPed), far = f.isPed ? 1 : 3 + sp * s.lead;
    st.on = !s.off && !away && (behind(f, z) || along(f.x, f.y, z, fx, fy, st.on ? Math.max(f.isPed ? 2 : 7, far + 2) : far) >= 0);
    // walks from one shot to the other at a steady pace with a spring on the end, so it can change its mind halfway without a jerk
    const pace = dt / SWING, d = s.ahead * Math.min(1, 0.4 + sp / 25), g = st.k ? Math.min(1, dt * 4) : 1; st.go = clamp(st.go + (st.on ? pace : -pace), 0, 1); st.dx += (fx * d - st.dx) * g; st.dy += (fy * d - st.dy) * g; for (const n of ["back", "tilt", "hole"]) st[n] += (s[n] - st[n]) * g;      // eased, so getting out under a bridge doesn't jump
    for (let n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n; n > 0; n--) { st.v += ((st.go - st.k) * SOFT * SOFT - 2 * SOFT * st.v) * h; st.k += st.v * h; }
    if (!st.on && !st.go && st.k < 0.002) reset(); return st.k;
  }
  function reset() { st.k = st.v = st.go = 0; st.on = false; }
  // takes the shot you'd have had (looking at x, z, y from r away, e up from flat) and hands back the one to use. it never turns, north
  // stays up, because the stick goes by the screen and a push has to mean the same thing before, under and after
  const out = { x: 0, y: 0, z: 0, r: 0, e: 0 };
  function shot(f, x, y, z, r, e) {
    const k = clamp(st.k, 0, 1); out.x = lerp(x, f.x + st.dx, k); out.y = lerp(y, f.y + st.dy, k); out.z = z; out.r = r * Math.pow(st.back * clamp(1 / zoomMul, 0.75, 1.5) / r, k); out.e = lerp(e, st.tilt * Math.PI / 180, k); return out;
  }
  // the hole in the bridge: a circle on the ground around you, and anything overhead that covers it up on the screen goes away
  function hole(f, u) { u.set(f.x + st.dx * 0.6, f.y + st.dy * 0.6, env.camMode < 2 && !env.cine ? st.hole * clamp(st.k * 1.6, 0, 1) : 0); }
  function gone(cam, u, z, x, y, h) { if (!u.z || h < z + 2.6 || cam.y <= h) return false; const t = (cam.y - z) / (cam.y - h); return Math.hypot(cam.x + (x - cam.x) * t - u.x, cam.z + (y - cam.z) * t - u.y) < u.z; }
  // behind the car already: just keep its head down. gives back how high the camera can go
  function lid(dt, f, x, y, top) {
    const z = f.z || 0, d = Math.hypot(x - f.x, y - f.y) || 1, low = along(f.x, f.y, z, (x - f.x) / d, (y - f.y) / d, d) >= 0 || over(f.x + (f.vx || 0) * 0.4, f.y + (f.vy || 0) * 0.4, z);
    st.lid += ((low ? 1 : 0) - st.lid) * Math.min(1, dt * 7); if (st.lid < 0.004) st.lid = 0; return lerp(top, Math.min(top, z + DECK - SLAB - 1.7), st.lid);
  }
  return { PLACES, step, shot, lid, reset, over, hole, gone, get k() { return st.k; } };
})();
