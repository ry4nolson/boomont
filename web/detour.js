// the gps has a thing for pinch-my-ass. pick any spot where it's even close to on the way and it'll send you down it, and it knows it's doing it.
// drive past it and it asks again. the third time it gives up and gives you the real way. missions never get this, they're on a clock
"use strict";
const DETOUR = (() => {
  const REAL = "Pinchback Road", FAR = [0.8, 700];        // how much longer it can be: this share of the real way, plus this many meters
  const AGAIN = ["rerouting. to pinch-my-ass.", "you missed pinch-my-ass. it's still there.", "fine. we'll do it your way."];
  let line = null, to = null, rest = {}, no = 0, done = false, say = null;
  const same = (a, b) => a[0] === b[0] && a[1] === b[1], long = l => { let d = 0; for (let i = 1; i < l.length; i++) d += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return d; };
  function road() { if (line) return line; line = []; const r = MAP.roads.find(r => MAP.names[r.n] === REAL); if (r) for (let i = 0; i < r.p.length; i += 2) line.push([r.p[i], r.p[i + 1]]); return line; }
  // there, all the way down it, and on from the other end. null if it'd have you doubling back over the same street
  function through(ax, ay, bx, by, l, find) {
    const A = l[0], Z = l[l.length - 1]; let u = find(ax, ay, ...A), v = rest[Z] === undefined ? rest[Z] = find(...Z, bx, by) : rest[Z]; if (!u || !v) return null;      // the way on from there doesn't change, so it only gets worked out once
    let i = u.findIndex(q => same(q, A)); u = u.slice(0, i); i = v.map(q => same(q, Z)).lastIndexOf(true); v = v.slice(i + 1);
    const all = [...u, ...l, ...v].filter((q, i, s) => !i || !same(q, s[i - 1])), seen = new Set(all.map(String)); return seen.size === all.length ? all : null;
  }
  // same thing findRoute gives back, with a stop in the middle
  function route(ax, ay, bx, by, find, off) {
    const best = find(ax, ay, bx, by); if (!to || Math.hypot(to[0] - bx, to[1] - by) > 1) { to = [bx, by]; rest = {}; no = 0; done = false; say = null; } else if (off && !done) { say = AGAIN[no++]; done = no >= AGAIN.length; }
    if (!best || done || !road().length) return best; const l = road(), d = long(best);
    if (l.slice(1, -1).some(q => best.some(p => same(p, q)))) { done = true; say = "gps says take pinch-my-ass. for once it's right."; return best; }
    const way = [l, [...l].reverse()].map(l => through(ax, ay, bx, by, l, find)).filter(Boolean).sort((a, b) => long(a) - long(b))[0], more = way ? long(way) - d : 1e9;
    if (more > d * FAR[0] + FAR[1]) { if (no) { done = true; say = null; } return best; }
    if (!no) say = more > 80 ? `gps says take pinch-my-ass. it's ${(more / 1609.34).toFixed(1)} miles longer. it always says that.` : "gps says take pinch-my-ass. it always says that.";
    way.detour = 1; return way;
  }
  // once you're on it the gps got what it wanted, so it never sends you back
  function tell(r, x, y) { if (r && r.detour && !done) { const l = road(); for (let i = 1; i + 2 < l.length; i++) if (segDist2(x, y, ...l[i], ...l[i + 1]) < 36) { done = true; say = "you took pinch-my-ass. the gps is so proud of you."; break; } } const s = say; say = null; return s; }
  return { route, tell, forget() { to = say = null; } };
})();
