// where the names go on the big map. every name finds a spot by its dot that isn't on another name, a line, a marker, a button or the edge.
// all in screen pixels, no drawing in here. hud.js draws it, tools/mapcheck.js checks it.
"use strict";
const TAGS = (() => {
  // how far off the dot a name can go before it gives up. close is cheap, far is a last resort
  const GAPS = [3, 9, 18, 30, 46, 66, 90, 115], FAR = 160, TRIES = 6, SIDES = [[1, 0], [0, -1], [-1, 0], [0, 1], [0.5, -1], [-0.5, -1], [0.5, 1], [-0.5, 1], [1, -1], [-1, -1], [1, 1], [-1, 1], [1, -0.5], [1, 0.5], [-1, -0.5], [-1, 0.5], [0.25, -1], [-0.25, -1], [0.25, 1], [-0.25, 1]];
  const hit = (a, b, m = 0) => a[0] < b[0] + b[2] + m && a[0] + a[2] + m > b[0] && a[1] < b[1] + b[3] + m && a[1] + a[3] + m > b[1];
  const box = (p, m = 0) => [p.x - p.r - m, p.y - p.r - m, 2 * (p.r + m), 2 * (p.r + m)];
  // does the line cut through the box
  function cuts(l, b) {
    if (Math.min(l[0], l[2]) > b[0] + b[2] || Math.max(l[0], l[2]) < b[0] || Math.min(l[1], l[3]) > b[1] + b[3] || Math.max(l[1], l[3]) < b[1]) return false; let t0 = 0, t1 = 1; for (const i of [0, 1]) { const d = l[i + 2] - l[i], lo = b[i] - l[i], hi = b[i] + b[i + 2] - l[i]; if (Math.abs(d) < 1e-9) { if (lo > 0 || hi < 0) return false; continue; } t0 = Math.max(t0, Math.min(lo / d, hi / d)); t1 = Math.min(t1, Math.max(lo / d, hi / d)); } return t0 < t1;
  }
  const side = (a, b, c, d, e, f) => (c - a) * (f - b) - (d - b) * (e - a), cross = (l, m) => side(...l, m[0], m[1]) * side(...l, m[2], m[3]) < 0 && side(...m, l[0], l[1]) * side(...m, l[2], l[3]) < 0;
  // markers that land on each other get nudged apart. pin: true stays put. the real spot is kept in ox, oy
  function spread(marks, most = 30) {
    for (const p of marks) { p.ox = p.x; p.oy = p.y; }
    for (let n = 0; n < 40; n++) {
      let moved = false; for (let i = 0; i < marks.length; i++) for (let j = i + 1; j < marks.length; j++) { const a = marks[i], b = marks[j]; if ((a.pin && b.pin) || a.top || b.top) continue; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); const need = a.r + b.r + 2 - d; if (need < 0.1) continue; if (d < 0.01) { dx = Math.cos(i + j); dy = Math.sin(i + j); d = 1; } const k = need / d / (a.pin || b.pin ? 1 : 2); if (!a.pin) { a.x -= dx * k; a.y -= dy * k; } if (!b.pin) { b.x += dx * k; b.y += dy * k; } moved = true; }
      for (const p of marks) { const d = Math.hypot(p.x - p.ox, p.y - p.oy); if (d > most) { p.x = p.ox + (p.x - p.ox) * most / d; p.y = p.oy + (p.y - p.oy) * most / d; } } if (!moved) break;
    }
  }
  // names: { id, at: its marker, w, h, rank: 2 is a job, 1 is a place that matters, nothing is a small shop. a higher one gets its name before a lower one, and a shop can't take a big place's spot }. walls: boxes nothing can go under. was: id to spot from last time, so names hold still while you drag. quick: a finger's moving, don't think too hard.
  // gives back { box, line } on each name, or no box if there's no room for it
  function lay(names, marks, walls, W, H, was, quick) {
    const pool = marks.map(p => [p, box(p, 1)]); for (const l of names) {
      l.box = l.line = null; l.slot = -1; l.try = []; const p = l.at; if (p.x < 0 || p.y < 0 || p.x > W || p.y > H) continue; const reach = [p.x - l.w - 135, p.y - l.h - 135, 2 * l.w + 270, 2 * l.h + 270], by = pool.filter(m => hit(reach, m[1]));
      GAPS.forEach((g, gi) => SIDES.forEach(([a, b], si) => {
        const x = clamp(p.x + a * (l.w / 2 + (Math.abs(a) === 1 ? p.r + g : 0)), 0, W), y = p.y + b * (l.h / 2 + (Math.abs(b) === 1 ? p.r + g : 0)), q = [x - l.w / 2, y - l.h / 2, l.w, l.h]; if (q[0] < 4 || q[1] < 4 || q[0] + l.w > W - 4 || q[1] + l.h > H - 4 || walls.some(w => hit(q, w, 3)) || by.some(m => hit(q, m[1]))) return;
        const ex = clamp(p.x, q[0], q[0] + l.w), ey = clamp(p.y, q[1], q[1] + l.h), line = [p.x, p.y, ex, ey], slot = gi * SIDES.length + si; let c = Math.hypot(ex - p.x, ey - p.y) - p.r + si * 0.15; for (const [m, b2] of by) if (m !== p && cuts(line, b2)) c += 45; if (was.get(l.id) === slot) c -= 7; l.try.push({ box: q, line, slot, c });
      })); l.try.sort((a, b) => a.c - b.c);
    }
    const all = names.filter(l => l.try.length).sort((a, b) => (b.rank || 0) - (a.rank || 0) || a.try.length - b.try.length); let list = [], held = new Set();
    // what a spot costs with everybody else where they are now. over 1000 means it's on another name, or a line runs through one
    const price = (l, t, stop) => { let c = t.c; for (const o of list) { if (o === l || !o.box) continue; if (hit(t.box, o.box, 3)) c += 1000; else { if (cuts(o.line, t.box) || cuts(t.line, o.box)) c += 1000; if (cross(t.line, o.line)) c += 40; } if (c >= stop) break; } return c; };
    const put = (l, t, c) => { l.box = t ? t.box : null; l.line = t && t.line; l.slot = t ? t.slot : -1; l.cost = c; }, pick = l => { let best = null, low = 1e9; for (const t of l.try) { if (t.c >= low) break; const c = price(l, t, low); if (c < low) { low = c; best = t; } } put(l, best, low); };
    const settle = () => { for (let n = 0; n < 6; n++) { let same = true; for (const l of list) { if (l.slot === -2 || held.has(l)) continue; const s = l.slot; pick(l); if (s !== l.slot) same = false; } if (same) break; } };
    // one go at it. anybody stuck comes off, then tries to get back in, moving a neighbor or two over if that's what it takes. no luck means it keeps the dot and loses the name till you zoom in
    const go = () => {
      settle(); for (const l of [...list].reverse()) if (l.box && !held.has(l) && price(l, { box: l.box, line: l.line, c: 0 }, 1e9) > FAR) l.box = null;
      if (!quick) for (const l of list) {
        if (l.box) continue; pick(l); if (l.cost <= FAR) continue; l.box = null;
        for (const t of l.try) {
          if (t.c > FAR) break; const o = []; for (const q of list) if (q.box && (hit(t.box, q.box, 3) || cuts(q.line, t.box) || cuts(t.line, q.box)) && o.push(q) > 2) break; if (!o.length || o.length > 2) continue; const old = o.map(q => [q, { box: q.box, line: q.line, slot: q.slot }, q.cost]); for (const q of o) q.box = null;
          const c = price(l, t, FAR); if (c < FAR) { put(l, t, c); for (const q of o) { pick(q); if (q.cost > FAR) q.box = null; } if (o.every(q => q.box)) break; l.box = null; } for (const q of old) put(...q);
        }
      }
      for (const l of list) if (!l.box) l.slot = -2; settle(); return list.reduce((a, l) => a + (l.box ? l.cost : l.rank ? 900 * l.rank : 500), 0);
    };
    // still somebody without a spot: they take the best one anyway, whoever's on it has to go find another, and everybody who gets kicked off is harder to kick off next time. it goes around till they all fit or time's up
    const chase = until => {
      const heat = new Map(), hot = q => heat.get(q) || 1, on = (l, t) => list.filter(q => q !== l && q.box && (hit(t.box, q.box, 3) || cuts(q.line, t.box) || cuts(t.line, q.box))); for (const l of list) if (l.slot === -2) l.slot = -1;
      for (let n = 0; n < 400 && performance.now() < until; n++) {
        const l = list.find(l => !l.box); if (!l) return true; let best = null, low = 1e9, off = null;
        for (const t of l.try) { if (t.c > FAR || t.c >= low) break; let c = t.c; const o = on(l, t); for (const q of o) c += held.has(q) ? 1e9 : 60 * hot(q); if (c < low) { low = c; best = t; off = o; } }
        if (!best) return false; for (const q of off) { q.box = null; heat.set(q, hot(q) + 1); } heat.set(l, hot(l) + 1); put(l, best, best.c);
      }
      return list.every(l => l.box);
    };
    // true if that worked. if it didn't, everybody's back where they were
    const squeeze = () => { if (list.every(l => l.box)) return false; const old = list.map(l => [l, l.box && { box: l.box, line: l.line, slot: l.slot }, l.cost]); if (chase(performance.now() + 60)) { settle(); return true; } for (const q of old) put(...q); return false; };
    // the places that matter go first, like the small shops aren't there. then the shops fit in around them. one of those can still talk a big name into scooting over, it just can't take its spot
    const from = performance.now();
    for (const now of [all.filter(l => l.rank), all.filter(l => !l.rank)]) {
      for (const l of now) { const t = l.try.find(t => t.slot === was.get(l.id)); if (t) put(l, t, t.c); } held = new Set(list); list = [...list, ...now];
      let low = go(); if (!quick && squeeze()) continue;
      if (!quick && low > 150) {      // tight. shuffle who goes first a few times and keep the best one. same shuffle every time, so the same view looks the same. a slow phone gets fewer
        let seed = 409, best = list.map(l => [l, l.box && { box: l.box, line: l.line, slot: l.slot }, l.cost]); const dice = () => (seed = seed * 16807 % 2147483647) / 2147483647;
        for (let n = 0; n < TRIES && performance.now() - from < 120; n++) { for (const l of list) { if (held.has(l)) { l.dice = -9; continue; } put(l, null, 0); l.dice = dice() - (l.rank || 0) * 0.3; } list = [...list].sort((a, b) => a.dice - b.dice); const c = go(); if (c < low) { low = c; best = list.map(l => [l, l.box && { box: l.box, line: l.line, slot: l.slot }, l.cost]); } } for (const q of best) put(...q); squeeze();
      }
    }
    was.clear(); for (const l of names) { delete l.try; if (l.box) was.set(l.id, l.slot); } return names;
  }
  return { lay, spread, hit, cuts };
})();
