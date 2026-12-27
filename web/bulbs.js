// where every car's lights really are. nobody types these in, they get measured off the car itself, so a new car in carkinds.js gets it right for free.
// loaded before render3d.js, which puts a glow on each one.
"use strict";
const BULBS = (() => {
  const GAP = 0.02, at = {};      // pieces closer together than this are the same lamp
  // geo: a car after wreck.js cut it up, so each lamp knows which piece it comes off with. gives back every lamp on it: middle, a (how much of it there is, square meters) and zone
  function measure(geo) {
    const p = geo.attributes.position.array, part = geo.attributes.part.array, zone = geo.attributes.zone.array, ix = geo.index.array, K = { head: [], tail: [], amberF: [], amberR: [], red: [], blue: [] };
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, k = Math.round(part[ix[t]]); if (k !== PART.head && k !== PART.tail && k !== PART.amber && k !== PART.sirenR && k !== PART.sirenB) continue;
      const u = [0, 1, 2].map(e => p[b + e] - p[a + e]), v = [0, 1, 2].map(e => p[c + e] - p[a + e]), nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0], l = Math.hypot(nx, ny, nz), f = nz / (l || 1);
      if (l < 1e-9) continue; const s = k === PART.sirenR ? "red" : k === PART.sirenB ? "blue" : Math.abs(f) < 0.25 ? "" : k === PART.head ? f < 0 && "head" : k === PART.tail ? f > 0 && "tail" : f < 0 ? "amberF" : "amberR"; if (!s) continue;      // only the side you look at it from
      const q = { a: l / 2, zone: zone[ix[t]] }; q.lo = [0, 1, 2].map(e => Math.min(p[a + e], p[b + e], p[c + e])); q.hi = [0, 1, 2].map(e => Math.max(p[a + e], p[b + e], p[c + e])); q.m = [0, 1, 2].map(e => (p[a + e] + p[b + e] + p[c + e]) / 3 * q.a); K[s].push(q);
    }
    for (const s in K) K[s] = join(K[s]);
    return K;
  }
  // triangles into lamps
  function join(l) {
    const out = []; for (const q of l) { let g = q; for (let i = out.length - 1; i >= 0; i--) { const o = out[i]; if ([0, 1, 2].some(e => o.lo[e] > g.hi[e] + GAP || o.hi[e] < g.lo[e] - GAP)) continue; out.splice(i, 1); g = { a: g.a + o.a, zone: o.zone, lo: g.lo.map((v, e) => Math.min(v, o.lo[e])), hi: g.hi.map((v, e) => Math.max(v, o.hi[e])), m: g.m.map((v, e) => v + o.m[e]) }; i = out.length; } out.push(g); }
    return out.map(g => ({ x: g.m[0] / g.a, y: g.m[1] / g.a, z: g.m[2] / g.a, a: g.a, zone: g.zone }));
  }
  // the plain far off car gets measured first, then the real one takes over as soon as it's built, for both. which ones get a glow. the rest still light up, they're part of the car, they're just too small to throw any
  function choose(K, L) {
    const two = l => l.filter(q => Math.abs(q.x) > 0.05 && l.some(o => Math.abs(o.x + q.x) < 0.04 && Math.abs(o.y - q.y) < 0.04)), big = (l, k) => { const a = Math.max(0, ...l.map(q => q.a)); return l.filter(q => q.a > a * k).sort((p, q) => q.a - p.a).slice(0, 4); };
    const front = K.head.filter(q => q.z < -L * 0.15), back = K.tail.filter(q => q.z > L * 0.36), pair = two(back), low = l => { const e = big(two(l), 0.25).sort((p, q) => p.y - q.y); return e.length ? e.filter(q => Math.abs(q.y - e[0].y) < 0.04).slice(0, 2) : null; }, top = l => l.sort((p, q) => q.y - p.y).slice(0, 1);
    const head = big(front, 0.35), tail = big(pair.length ? pair : back, 0.35), rear = low(K.amberR.filter(q => q.z > L * 0.15)), nose = low(K.amberF.filter(q => q.z < -L * 0.15)), swap = !nose || head.length > 1 && nose[0].a < head[0].a * 0.3;
    for (const l of [head, tail, K.red, K.blue]) for (const q of l) { q.size = 0.34 + 1.2 * Math.sqrt(q.a); q.k = l.length > 2 ? 0.7 : 1; }
    // sign is the one on a cab's roof. front and rear are what blinks for a turn. both: no yellow ones in back, so the red one on that side goes yellow while it's lit and quits being a brake light till you're done. swap: none in front, or only a sliver you'd never see next to a headlight, so the headlight on that side goes yellow while it's lit
    return { head, tail, red: top(K.red), blue: top(K.blue), sign: top(K.head.filter(q => q.z >= 0)), front: swap ? head.filter(q => Math.abs(q.x) > 0.05) : nose, rear: rear || tail.filter(q => Math.abs(q.x) > 0.3), both: !rear, swap };
  }
  return { at, learn(type, geo) { return at[type] = choose(measure(geo), VEH[type].len); } };
})();
