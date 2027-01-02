// what's solid and what isn't. buildings, bridge legs and whatever's holding a roof up stay put. everything else in town
// falls over, folds up or goes flying when you hit it: poles, signs, fences, trees, the trailers at NotOK.
// all of it is boxes lying flat on the map. a box is {x, y, c, s, hw, hl}: hw runs along (c, s), hl runs across that, same turn as box() in world.js.
"use strict";
const BUMP = (() => {
  const CELL = 16, cells = new Map(), key = (i, j) => i * 7919 + j; let stamp = 1;

  // ---------------------------------------------------------------- boxes
  const carBox = (v, x = v.x, y = v.y, a = v.a, grow = 0) => ({ x, y, c: Math.cos(a), s: Math.sin(a), hw: v.wid / 2 + grow, hl: v.len / 2 + grow });
  // the wheels on a slab stick out past the car. one little box each, for whatever they catch on
  const pokes = v => v.spec.axles.flatMap(z => [-1, 1].map(k => { const c = Math.cos(v.a), s = Math.sin(v.a), u = k * (v.wid + v.spec.poke) / 2; return { x: v.x + c * u - s * z, y: v.y + s * u + c * z, c, s, hw: v.spec.poke / 2, hl: 0.14, k }; }));
  const inside = (b, x, y) => { const dx = x - b.x, dy = y - b.y; return Math.abs(dx * b.c + dy * b.s) < b.hw && Math.abs(-dx * b.s + dy * b.c) < b.hl; };
  const corners = b => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [b.x + b.c * b.hw * i - b.s * b.hl * j, b.y + b.s * b.hw * i + b.c * b.hl * j]);
  // two boxes on top of each other: [nx, ny, how deep, x, y]. n points from A to B. null if they're clear
  function over(A, B) {
    const dx = B.x - A.x, dy = B.y - A.y; let best = Infinity, nx = 0, ny = 0;
    for (const [x, y] of [[A.c, A.s], [-A.s, A.c], [B.c, B.s], [-B.s, B.c]]) {
      const d = dx * x + dy * y, ra = Math.abs(A.c * x + A.s * y) * A.hw + Math.abs(-A.s * x + A.c * y) * A.hl, rb = Math.abs(B.c * x + B.s * y) * B.hw + Math.abs(-B.s * x + B.c * y) * B.hl, pen = ra + rb - Math.abs(d);
      if (pen <= 0) return null; if (pen < best - 1e-6) { best = pen; const k = d < 0 ? -1 : 1; nx = x * k; ny = y * k; }
    }
    let n = 0, cx = 0, cy = 0; for (const [p, q] of [[A, B], [B, A]]) for (const [x, y] of corners(p)) if (inside(q, x, y)) { cx += x; cy += y; n++; }
    return n ? [nx, ny, best, cx / n, cy / n] : [nx, ny, best, (A.x + B.x) / 2, (A.y + B.y) / 2];
  }
  // a round thing (a person) against a box. [nx, ny, how far out], pointing out of the box
  function round(x, y, r, b) {
    const dx = x - b.x, dy = y - b.y, u = dx * b.c + dy * b.s, v = -dx * b.s + dy * b.c, qu = clamp(u, -b.hw, b.hw), qv = clamp(v, -b.hl, b.hl), W = (i, j) => [i * b.c - j * b.s, i * b.s + j * b.c];
    if (qu !== u || qv !== v) { const d = Math.hypot(u - qu, v - qv); if (d >= r) return null; const [nx, ny] = W((u - qu) / d, (v - qv) / d); return [nx, ny, r - d]; }
    const pu = b.hw - Math.abs(u), pv = b.hl - Math.abs(v); return pu < pv ? [...W(Math.sign(u) || 1, 0), pu + r] : [...W(0, Math.sign(v) || 1), pv + r];
  }

  // ---------------------------------------------------------------- how big everything is
  // measured off the models: how wide they are where a bumper would find them, so new props just work
  const DIM = {}, LOW = 0.12, HIGH = 1.3;
  function learn(kind, geo) {
    const p = geo.attributes.position.array, ix = geo.index && geo.index.array, n = ix ? ix.length : p.length / 3; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, top = 0; const see = (x, z) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; };
    for (let t = 0; t < n; t += 3) for (let e = 0; e < 3; e++) {
      const a = (ix ? ix[t + e] : t + e) * 3, b = (ix ? ix[t + (e + 1) % 3] : t + (e + 1) % 3) * 3, ya = p[a + 1], yb = p[b + 1]; top = Math.max(top, ya); if (Math.max(ya, yb) < LOW || Math.min(ya, yb) > HIGH) continue;
      for (const y of [clamp(ya, LOW, HIGH), clamp(yb, LOW, HIGH)]) { const k = ya === yb ? 0 : clamp((y - ya) / (yb - ya), 0, 1); see(lerp(p[a], p[b], k), lerp(p[a + 2], p[b + 2], k)); }
    }
    DIM[kind] = x1 < x0 ? null : { x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: Math.max(0.05, (x1 - x0) / 2), hl: Math.max(0.05, (z1 - z0) / 2), ht: top, geo };
  }
  // plants you drive right through. they lie down and that's it
  const SOFT = new Set(["bush", "fern", "bigleaf", "bamboo", "banana", "creeper", "vinewall", "flamingo", "roundbush", "yucca"]);
  const FOLDS = new Set(["pool", "tramp", "shed", "toys", "umbrella", "wdirt", "wwall"]);                       // comes apart where it stands
  // how much of your speed is left, and how fast you have to be going. slower than that and you have to lean on it a second
  const KEEP = { lamp: 0.72, finelamp: 0.75, lotlamp: 0.6, signal: 0.72, powerpole: 0.5, dumpster: 0.55, hydrant: 0.85, shed: 0.5, pool: 0.5, boat: 0.5, xfmr: 0.5, propane: 0.65, ac: 0.8, tramp: 0.8, swing: 0.85, logs: 0.7, spool: 0.8, orangetree: 0.7, carcover: 0.5, giant: 0.8, pirate: 0.8, windmill: 0.85, trailer: 0.45, xtree: 0.7, planterbox: 0.8, birdbox: 0.85, stick: 0.99, cone: 0.99, wbarrel: 0.985, wgate: 0.95, wwall: 0.85, wjohn: 0.8, wpipes: 0.6, wrebar: 0.97, wdirt: 0.72, wtower: 0.7, warrowl: 0.75, warrowr: 0.75, wboard: 0.75, wdigger: 0.4, wmini: 0.55, wroller: 0.42, wcrane: 0.35, tgate: 0.85, thill: 0.8 };
  const HARD = { lamp: 2.5, finelamp: 2.5, lotlamp: 3, signal: 3, powerpole: 4, dumpster: 2.5, shed: 3, pool: 2.5, boat: 3, xfmr: 3, propane: 2, logs: 2, carcover: 4, trailer: 4, xtree: 2, wwall: 1.5, wjohn: 1.5, wpipes: 3, wtower: 2.5, wdigger: 6, wmini: 4, wroller: 6, wcrane: 7, tgate: 2, thill: 2 };
  const TREE = { oak: [0.66, 6, 0.28, 7.4, 1.25], pear: [0.72, 4, 0.18, 7.6, 1.3], pine: [0.66, 5, 0.26, 12.2, 1.45], palm: [0.7, 4, 0.22, 7, 1.4] };          // keep, hard, trunk, how tall, how far over it goes

  // ---------------------------------------------------------------- where everything is
  function put(e) {
    const r = Math.hypot(e.hw, e.hl); e.r = r; e.at = [];
    for (let i = Math.floor((e.x - r) / CELL); i <= Math.floor((e.x + r) / CELL); i++) for (let j = Math.floor((e.y - r) / CELL); j <= Math.floor((e.y + r) / CELL); j++) { const k = key(i, j); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(e); e.at.push(k); }
    return e;
  }
  function take(e) { for (const k of e.at) { const l = cells.get(k), i = l ? l.indexOf(e) : -1; if (i >= 0) { l.splice(i, 1); if (!l.length) cells.delete(k); } } e.at = []; }
  function near(x, y, rad) {
    stamp++; const out = [];
    for (let i = Math.floor((x - rad) / CELL); i <= Math.floor((x + rad) / CELL); i++) for (let j = Math.floor((y - rad) / CELL); j <= Math.floor((y + rad) / CELL); j++) for (const e of cells.get(key(i, j)) || []) if (e._s !== stamp && !(e.o && e.o.hit)) { e._s = stamp; if (Math.abs(e.x - x) < rad + e.r && Math.abs(e.y - y) < rad + e.r) out.push(e); }
    return out;
  }
  const propBox = (p, d, s = p.s || 1) => { const c = Math.cos(p.a), n = Math.sin(p.a); return { x: p.x + (d.x * c - d.z * n) * s, y: p.y + (d.x * n + d.z * c) * s, c, s: n, hw: d.hw * s, hl: d.hl * s, z0: p.z || 0, z1: (p.z || 0) + d.ht * s }; };
  function addProp(p) { const d = DIM[p.k]; if (!d || p.fix || p.hit || p.px || (p.z || 0) > 1 && !p.wk && p.k !== "lamp" && p.k !== "signal") return null; const e = propBox(p, d); return put(Object.assign(e, { o: p, k: p.k, soft: SOFT.has(p.k), keep: KEEP[p.k] || 0.95, hard: HARD[p.k] || 0.6, ht: d.ht * (p.s || 1) })); }
  function addTree(t) {
    if (t.hit) return null; const T = TREE[t.k], z0 = t.z || 0; if (!T) return put({ x: t.x, y: t.y, c: 1, s: 0, hw: 0.5 * t.s, hl: 0.5 * t.s, z0, z1: z0 + t.s, o: t, k: "bush", soft: 1, tree: 1, keep: 1, hard: 0, ht: t.s });
    return put({ x: t.x, y: t.y, c: 1, s: 0, hw: T[2] * t.s, hl: T[2] * t.s, z0, z1: z0 + T[3] * t.s, o: t, k: t.k, tree: 1, keep: clamp(T[0] + (1 - t.s) * 0.3, 0.45, 0.9), hard: T[1] * clamp(t.s, 0.4, 1.3), ht: T[3] * t.s });
  }
  // a block's worth, once it's done building. dropping the block takes it all back out
  function index(c) {
    clear(c); const l = c.bumps = [], add = e => { if (e) l.push(e); };
    for (const p of c.props) add(addProp(p)); for (const p of c.fences) add(addProp(p)); for (const t of c.trees) add(addTree(t));
    for (const b of c.solids || []) add(put({ ...b, solid: 1 })); for (const t of c.things || []) if (!t.hit && !t.hung) { const C = Math.cos(t.turn), N = Math.sin(t.turn); for (const [u, v, hw, hl] of t.legs || [[0, 0, t.hw, t.hl]]) add(put({ x: t.x + u * C - v * N, y: t.y + u * N + v * C, c: C, s: N, hw, hl, z0: 0, z1: t.ht, o: t, k: t.k, thing: 1, keep: t.keep, hard: t.hard, ht: t.ht })); }
  }
  function clear(c) { for (const e of c.bumps || []) if (e.at.length) take(e); c.bumps = null; }
  // is there something hard sitting where this box wants to go? cars, trees, props, walls
  function hits(v, x, y, a, grow = 0) {
    const b = carBox(v, x, y, a, grow), z = v.z || 0; for (const e of near(x, y, v.len / 2 + 1)) if (!e.soft && e.z1 > z + 0.2 && e.z0 < z + 1.2 && over(b, e)) return e;
    for (const o of NPC.near(x, y, 10)) if (o !== v && o !== v.rig && !o.isPed && Math.abs((o.z || 0) - z) < 2 && over(b, carBox(o))) return o;
    for (const [px, py] of [...corners(b), [x, y]]) { const q = house(px, py); if (q) return q; } return null;
  }
  // same, for going up over the curb. things that fall over (clip) don't count, and rust looks out for traffic
  function wall(v, x, y, a) {
    const b = carBox(v, x, y, a, 0.15), z = v.z || 0; for (const e of near(x, y, v.len / 2 + 1)) if (!e.soft && (e.solid || e.tree || e.hard > 2) && e.z1 > z + 0.2 && e.z0 < z + 1.2 && over(b, e)) return e;
    for (const o of NPC.near(x, y, 10)) if (o !== v && o !== v.rig && !o.isPed && o.mode !== "lane" && Math.abs((o.z || 0) - z) < 2 && over(b, carBox(o))) return o; for (const [px, py] of [...corners(b), [x, y]]) { const q = house(px, py); if (q) return q; } return sinksAt(x, y, z) || null;
  }
  // looks around once and hands back a quick test: would sitting there put it in something, or deeper in something it's already touching? people too
  // boxes are a hair big, and slack is how much of that hair you can use up. planning keeps more of it than rolling does
  function scene(v, reach = 0, slack = 0.03) {
    const r = v.len / 2 + 1 + reach, z = v.z || 0, c = carBox(v, v.x, v.y, v.a, 0.12), w = corners(c), all = near(v.x, v.y, r).filter(e => !e.soft && e.z1 > z + 0.2 && e.z0 < z + 1.2).map(e => ({ b: e, r: Math.hypot(e.hw, e.hl) }));
    for (const o of NPC.near(v.x, v.y, r + 6)) if (o !== v && o !== v.rig && !o.gone && !o.hidden && !(o.isPed && o.down) && Math.abs((o.z || 0) - z) < 2) { const b = o.isPed ? { x: o.x, y: o.y, c: 1, s: 0, hw: 0.45, hl: 0.45 } : carBox(o); all.push({ b, r: Math.hypot(b.hw, b.hl) }); }
    for (const e of all) { const h = over(c, e.b); e.h = h ? h[2] : 0; } const R = Math.hypot(c.hw, c.hl), homes = z > 3.5 ? [] : query(v.x - r, v.y - r, v.x + r, v.y + r, "buildings").filter(b => !b.gas && !b.thin), was = homes.map(b => w.map(q => inPoly(q[0], q[1], b.p)));
    return (x, y, a) => {
      let b = null; for (const e of all) { if (Math.hypot(e.b.x - x, e.b.y - y) > e.r + R) continue; b = b || carBox(v, x, y, a, 0.12); const h = over(b, e.b); if (h && h[2] > Math.max(e.h, slack) + 0.0005) return true; }
      return homes.some((q, k) => corners(b = b || carBox(v, x, y, a, 0.12)).some(([m, n], i) => !was[k][i] && inPoly(m, n, q.p)));
    };
  }
  const blocked = (v, x, y, a) => scene(v, 0, 0.1)(x, y, a);
  // a building you can't go through. gas station roofs you drive under, and garden walls break
  function house(x, y) { for (const b of query(x, y, x, y, "buildings")) if (!b.gas && !b.thin && x > b.bb[0] && x < b.bb[2] && y > b.bb[1] && y < b.bb[3] && inPoly(x, y, b.p)) return b; return null; }

  // ---------------------------------------------------------------- coming down
  const moving = [], downs = [];
  const bits = (x, y, z, n, c, sp = 4) => { for (let i = 0; i < n; i++) R3.puff({ x: x + rand(-0.5, 0.5), y: y + rand(-0.5, 0.5), z: z + rand(0, 0.8), vx: rand(-sp, sp), vy: rand(-sp, sp), vz: rand(1, sp + 1), life: rand(0.6, 1.3), size: rand(0.07, 0.2), grow: 0, r: c[0], g: c[1], b: c[2], a: 1, grav: 12 }); };
  const leaves = (x, y, z, n, r, c) => { for (let i = 0; i < n; i++) R3.puff({ x: x + rand(-r, r), y: y + rand(-r, r), z: z + rand(0, r), vx: rand(-2, 2), vy: rand(-2, 2), vz: rand(0, 3), life: rand(1.4, 3), size: rand(0.09, 0.2), grow: 0, r: c[0] * 1.6, g: c[1] * 1.6, b: c[2] * 1.6, a: 1, grav: 3.5, drag: 1.6 }); };
  const tint = p => { const c = p.col; return Array.isArray(c) ? c : [(c >> 16 & 255) / 380, (c >> 8 & 255) / 380, (c & 255) / 380]; };
  // fa: which way it falls. th: how far over. sq: squashed flat, 1 is not at all. up: keeps the thick ones out of the ground
  function knock(e, vx, vy, hx = 0, hy = 0) {
    const p = e.o, v = Math.hypot(vx, vy); if (p.hit) return; p.hit = 1; take(e); let dx = vx + hx, dy = vy + hy; if (p.away) [dx, dy] = p.away(dx, dy);      // something tall next to a wall gets a say in which way it falls
    // long things tip over sideways. nobody's standing a trailer on its nose
    if (!e.soft && Math.max(e.hw, e.hl) > e.ht * 0.55 && Math.max(e.hw, e.hl) > Math.min(e.hw, e.hl) * 1.5) { const [x, y] = e.hw > e.hl ? [-e.s, e.c] : [e.c, e.s], k = dx * x + dy * y < 0 ? -1 : 1; dx = x * k; dy = y * k; }
    p.fa = Math.atan2(dx, -dy); p.th = 0; p.sq = 1; p.up = 0; p.vz = 0; p.lie = Math.PI / 2; p.ht = e.ht;
    const D = Math.abs(Math.sin(p.fa) * e.c - Math.cos(p.fa) * e.s) * e.hw + Math.abs(-Math.sin(p.fa) * e.s - Math.cos(p.fa) * e.c) * e.hl; p.D = D;
    if (e.tree) { env.treeHit = 1; p.lie = e.soft ? 0 : TREE[e.k][4]; p.D = 0; p.vx = p.vy = 0; p.w = 0.35 + v * 0.03; if (e.soft) p.fold = 0.3; leaves(p.x, p.y, e.soft ? 0.3 : e.ht * 0.55, e.soft ? 6 : 26, e.soft ? 0.5 : 2, p.col); }
    else if (e.soft) { p.fold = 0.25; p.vx = p.vy = 0; p.w = 0; }
    else if (FOLDS.has(e.k)) { p.fold = e.k === "umbrella" ? 0.3 : 0.14; p.vx = vx * 0.12; p.vy = vy * 0.12; p.w = 0; bits(p.x, p.y, (p.z || 0) + 0.6, 14, e.k === "wdirt" ? [0.4, 0.28, 0.18] : tint(p)); if (e.k === "pool" || e.k === "wwall") for (let i = 0; i < (e.k === "pool" ? 40 : 14); i++) { const a = Math.random() * TAU, s = rand(2, 7), q = e.k === "pool" ? 2 : 0.4; R3.puff({ x: p.x + Math.cos(a) * q, y: p.y + Math.sin(a) * q, z: (p.z || 0) + 0.6, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rand(1, 5), life: 0.9, size: 0.35, grow: 1, r: 0.7, g: 0.8, b: 0.86, a: 0.6, grav: 12 }); } }
    else if (e.k === "stick" && Math.random() < 0.4) { p.vx = p.vy = 0; p.w = 3 + v * 0.4; }      // this one's bolted down good. it slaps the street and stays there
    else if (e.ht > 2.4 || e.hw * e.hl > 1) { const k = e.ht > 2.4 && D < 0.6 ? 0.04 : 0.22; p.vx = vx * k; p.vy = vy * k; p.w = 0.5 + v * 0.05; }      // tall or heavy: goes over from the bottom
    else { p.vx = vx * 0.72 + rand(-1, 1); p.vy = vy * 0.72 + rand(-1, 1); p.vz = 1 + Math.min(4.5, v * 0.13); p.w = 2 + v * 0.22; p.spin = e.hw > 1 ? 0 : rand(-3, 3); }      // light enough to fly
    if (e.k === "powerpole") WORLD.snip(p.x, p.y); p.t = 0; moving.push(p); downs.push({ p, e, t: 0 }); if (downs.length > 90) downs.shift();
  }
  function step(dt) {
    for (let i = moving.length - 1; i >= 0; i--) {
      const p = moving[i]; p.t += dt; const f = Math.exp(-dt * (p.air ? 0.3 : 3)); p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= f; p.vy *= f; let busy = Math.abs(p.vx) + Math.abs(p.vy) > 0.15;
      if (p.vz || p.hop) { p.hop = (p.hop || 0) + p.vz * dt; p.vz -= 12 * dt; if (p.hop <= 0) { p.hop = 0; p.vz = p.vz < -3 ? -p.vz * 0.3 : 0; p.vx *= 0.6; p.vy *= 0.6; } p.air = p.hop > 0.02; busy = true; if (p.spin) p.a += p.spin * dt; }
      if (p.fold) { p.sq += (p.fold - p.sq) * Math.min(1, dt * 11); if (p.sq - p.fold > 0.01) busy = true; }
      else if (p.th < p.lie) { p.w += 7 * Math.sin(p.th + 0.06) / Math.sqrt(Math.max(0.5, p.ht * 0.3)) * dt; p.th += p.w * dt; busy = true; if (p.th >= p.lie) { p.th = p.lie; if (p.ht > 2.4) land(p); } }
      if (p.wk && p.z > 0.3 && !p.fold) { const g = groundAt(p.x, p.y, p.z).z + 0.1; if (g < p.z - 0.02) { p.z = Math.max(g, p.z - dt * 7); busy = true; } }      // off the side of the interstate
      if (p.z > 0 && p.z < 0.3) p.z += (Math.max(p.low || 0, kerbAt(p.x, p.y) * CURB) - p.z) * Math.min(1, dt * 8);      // slid off the curb
      p.up = p.D * Math.sin(p.th); if (p.pose) p.pose(p); if (!busy && p.t > 0.3) moving.splice(i, 1);
    }
    if (moving.length) env.treeHit = env.fenceHit = 0.2; for (const d of downs) d.t += dt;
  }
  // the same thing in another spot takes over from here. roam.js
  function pass(p, q) { const i = moving.indexOf(p); if (i >= 0) moving[i] = q; for (const d of downs) if (d.p === p) d.p = q; for (const e of new Set([...cells.values()].flat())) if (e.o === q) take(e); }
  function land(p) { const l = p.ht * 0.6, x = p.x + Math.sin(p.fa) * l, y = p.y - Math.cos(p.fa) * l; SFX.crash(x, y, 7); if (p.lie < 1.5 && Array.isArray(p.col)) leaves(x, y, 0.6, 30, 2.4, p.col); for (let i = 0; i < 8; i++) R3.puff({ x: lerp(p.x, x, i / 6), y: lerp(p.y, y, i / 6), z: 0.2, vx: rand(-1.5, 1.5), vy: rand(-1.5, 1.5), vz: 0.6, life: 1.1, size: 0.5, grow: 1.6, r: 0.5, g: 0.44, b: 0.35, a: 0.35, drag: 1.4 }); }
  // run over something that's already down and there's nothing left of it. flat stuff just stays there under you
  function trample(v) {
    if (Math.abs(v.vx) + Math.abs(v.vy) < 1.5) return; const b = carBox(v);
    for (let i = downs.length - 1; i >= 0; i--) { const { p, e, t } = downs[i]; if (t < 0.6 || Math.abs(p.x - v.x) > 25 || Math.abs(p.y - v.y) > 25 || (p.z || 0) > v.z + 1.5 || (p.z || 0) < v.z - 1.5) continue; const tree = e.tree && !e.soft, fat = tree || !p.fold && p.D > 0.3; if (!fat) continue;
      const k0 = tree ? 0.45 : 0, L = p.ht * (1 - k0) / 2, m = p.ht * (1 + k0) / 2, B = { x: p.x + Math.sin(p.fa) * m, y: p.y - Math.cos(p.fa) * m, c: Math.cos(p.fa), s: Math.sin(p.fa), hw: tree ? 1.6 : Math.max(0.3, e.hw), hl: L }; if (!over(b, B)) continue;
      p.gone = 1; downs.splice(i, 1); env.treeHit = env.fenceHit = 0.2; if (p.pose) p.pose(p); if (tree) { leaves(B.x, B.y, 0.6, 60, 2.5, p.col); bits(B.x, B.y, 0.5, 16, [0.22, 0.15, 0.09]); } else bits(B.x, B.y, 0.5, 26, tint(p), 5); v.vx *= 0.93; v.vy *= 0.93; SFX.crash(B.x, B.y, 4); }
  }
  // how a thing that's been hit sits, as a turn and a stretch. render3d.js and world.js both use it
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Yv = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3();
  function pose(p, M, s = p.s || 1) { q1.setFromAxisAngle(Yv, -p.fa); q1.multiply(q2.setFromAxisAngle(X, -(p.th || 0))); q1.multiply(q2.setFromAxisAngle(Yv, p.fa - p.a)); const k = p.gone ? 0 : s; return M.compose(P.set(p.x, (p.z || 0) + (p.hop || 0) + (p.up || 0), p.y), q1, S.set(k, k * p.sq, k)); }

  // ---------------------------------------------------------------- people
  // no props, trees or walls up against them? same ones around() looks at. it only says so when it's sure
  function bare(p, r) {
    const z = p.z || 0, top = z + (p.hop > 0.2 ? 1.95 : 0.25), i1 = Math.floor((p.x + 1) / CELL), j0 = Math.floor((p.y - 1) / CELL), j1 = Math.floor((p.y + 1) / CELL);
    for (let i = Math.floor((p.x - 1) / CELL); i <= i1; i++) for (let j = j0; j <= j1; j++) { const l = cells.get(key(i, j)); if (l) for (const e of l) { if (e.soft || e.z1 <= top || e.z0 >= z + 1.5) continue; const dx = p.x - e.x, dy = p.y - e.y; if (Math.abs(dx * e.c + dy * e.s) < e.hw + r + 1e-6 && Math.abs(dy * e.c - dx * e.s) < e.hl + r + 1e-6) return false; } }
    return true;
  }
  // keeps a person out of cars, walls, trees and yards. (gx, gy) is where they're headed, so they slide around instead of standing there.
  // returns what's in the way, or null
  function around(p, gx, gy, sp, dt, r = 0.3) {
    if (NPC.quick.knows(p) && !NPC.quick.crowded(p, r) && bare(p, r)) { if (p.goT > 0) p.goT -= dt; return null; }      // nobody and nothing close enough to touch, which is nearly always
    const props = () => near(p.x, p.y, 1).filter(e => !e.soft && !(p.squeeze > 0 && !e.solid) && e.z1 > (p.z || 0) + (p.hop > 0.2 ? 1.95 : 0.25) && e.z0 < (p.z || 0) + 1.5);
    let hit = NPC.quick.knows(p) ? NPC.quick.shove(p, r, (dt || DT) * 9, props) : undefined; if (hit === undefined) { hit = null; const all = NPC.near(p.x, p.y, 7); for (const o of all) if (o.isPed && o !== p && !o.down && !o.hidden && !o.gone) { const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy); if (d < 0.45 && d > 0.01 && Math.abs((o.z || 0) - (p.z || 0)) < 1) { p.x += dx / d * (0.45 - d) * 0.5; p.y += dy / d * (0.45 - d) * 0.5; } }
    const cs = all.filter(o => !o.isPed && !o.gone && Math.abs((o.z || 0) - (p.z || 0)) < 1.6), es = props(); for (const o of cs) if (o.spec.poke) es.push(...pokes(o));
    for (let it = 0; it < 3; it++) { let any = false;
      for (const o of [...cs, ...es]) { const car_ = !!o.spec, b = car_ ? carBox(o) : o; let h = round(p.x, p.y, r, b); if (!h) continue; any = true;
        if (car_ && Math.hypot(o.vx, o.vy) > 1) { const rx = b.c, ry = b.s, k = Math.sign((p.x - o.x) * rx + (p.y - o.y) * ry) || 1, lat = Math.abs((p.x - o.x) * rx + (p.y - o.y) * ry); h = [rx * k, ry * k, Math.min(b.hw + r - lat, (dt || DT) * 9)]; }      // it's moving. get out of its way, not in front of it
        p.x += h[0] * (h[2] + 0.005); p.y += h[1] * (h[2] + 0.005); if (!hit) hit = { o, h, b }; }
      if (!any) break; } }
    if (hit && dt) {                                       // pick a side and stick with it, even when the next thing they touch isn't the same thing. picking again every time had them bouncing between a bench and a hydrant
      const [nx, ny] = hit.h, tx = -ny, ty = nx, dx = gx - p.x, dy = gy - p.y, dot = dx * tx + dy * ty; if (!(p.goT > 0)) { const bias = (p.x - hit.b.x) * tx + (p.y - hit.b.y) * ty; p.goK = Math.abs(dot) > 0.8 ? Math.sign(dot) : Math.sign(bias) || 1; } p.goT = 1.2;
      if (dx * nx + dy * ny < 0.1) { p.x += tx * p.goK * sp * dt; p.y += ty * p.goK * sp * dt; p.a += angDiff(Math.atan2(tx * p.goK, -ty * p.goK), p.a) * Math.min(1, dt * 7); }
    } else if (p.goT > 0) p.goT -= dt; return hit;
  }

  // ---------------------------------------------------------------- traffic
  // room to swing out around something? not with somebody coming the other way
  function room(a) {
    const fx = Math.sin(a.a), fy = -Math.cos(a.a); for (const o of NPC.near(a.x, a.y, 36)) { if (o === a || o.isPed || Math.abs((o.z || 0) - a.z) > 2) continue; const dx = o.x - a.x, dy = o.y - a.y, f = dx * fx + dy * fy, l = dx * -fy + dy * fx; if (l > -1.2 || l < -5.2 || f < -a.len || f > 36) continue; if (f < 14 || Math.sin(o.a) * fx - Math.cos(o.a) * fy < 0) return false; }
    return true;
  }
  const unseen = a => NPC.hiddenSpot(a.x, a.y, 6) || env.camMode >= 2 && !clearLine(camX, camY, a.x, a.y);
  // coming back from somebody's yard. it runs over what it can and gives up at what it can't
  function yard(a, was) {
    const b = carBox(a), z = a.z || 0; for (const e of near(a.x, a.y, a.len / 2 + 0.3)) { if (e.z1 < z + 0.15 || e.z0 > z + a.ht || !over(b, e)) continue; if (!e.solid) { knock(e, a.vx, a.vy); continue; } return quit(a, was); }
    for (const [x, y] of corners(b)) if (house(x, y)) return quit(a, was); return false;
  }
  function quit(a, was) { Object.assign(a, was, { mode: "free", back: 0, v: 0, vx: 0, vy: 0, av: 0 }); NPC.quick.undo(a); GAME.eject(a); return true; }
  // runs a traffic car's own driving, then takes the step back if it ended up inside somebody. cars have so many fields that { ...a } takes over twice as long as the loop, and this is every car, every step.
  // each car keeps one copy to write over. making a new one every time cost more than the driving
  const olds = new WeakMap();
  // is anybody close enough that one step could put them in each other? two meters is way more than a step
  function company(a) { if (NPC.quick.knows(a)) return NPC.quick.company(a); const r = (a.len + a.wid) / 2 + 2; for (const o of NPC.near(a.x, a.y, 11)) if (o !== a && o !== a.rig && !o.isPed && !o.gone && Math.abs((o.z || 0) - (a.z || 0)) < 4) { const d = r + (o.len + o.wid) / 2, x = o.x - a.x, y = o.y - a.y; if (x * x + y * y < d * d) return true; } return false; }
  function clip(a) { if (a.around && a.v > 0.5) { const z = a.z || 0, b = carBox(a); for (const e of near(a.x, a.y, a.len / 2)) if (!e.solid && !e.tree && e.z1 > z + 0.15 && e.z0 < z + a.ht && over(b, e)) knock(e, a.vx, a.vy); } if ((a.posts = (a.posts || 0) + 1) % 8 === 0) for (const e of near(a.x, a.y, a.len / 2)) if ((e.k === "stick" || e.o && e.o.wk && e.keep > 0.9) && over(carBox(a), e)) knock(e, a.vx, a.vy); }      // cut the corner too close
  // sirens and gta players move you. off to the side you're closer to, and up the road some
  function heave(a, by, v, T) {
    if (!a.call && a.nuts !== "gta" || by.keep && (by.hush || by.mode !== "free") || by.mission || by.away || by.cop || by.call || by.spec.mass > a.spec.mass * 2 || a.nuts === "gta" && v > 6) return false; const fx = Math.sin(a.a), fy = -Math.cos(a.a), l = (by.x - a.x) * -fy + (by.y - a.y) * fx; if ((by.x - a.x) * fx + (by.y - a.y) * fy < -a.len * 0.4) return false;
    const k = l < 0 ? -1 : 1, s = Math.min(1.3, Math.sqrt((a.spec.mass || 1) / (by.spec.mass || 1))) * 3.2; if (!(by.heaved > NPC.clock)) SFX.crash(by.x, by.y, 4); by.heaved = NPC.clock + 0.4; by.vx = fx * s * 0.8 - fy * k * s; by.vy = fy * s * 0.8 + fx * k * s; by.av = (by.av || 0) + k * 0.25; if (by.parked) by.parked = null;
    if (by.mode === "lane" || by.mode === "lot") Object.assign(by, { mode: "free", slick: 0.5, idle: 0, stuck: 0, jerk: 0 }); stats.heaved++; a.v = Math.max(1.5, v * 0.8); a.vx = fx * a.v; a.vy = fy * a.v; return true;
  }
  function hold(a, run) {
    // nobody around, so there's nothing to take back and no reason to keep a copy
    if (!a.back && !company(a)) { const d = a.dodge; run(); clip(a); if (a.back) return; if (a.dodge > 0 && !(d > 0) && !room(a)) { a.dodge = 0; a.stuck = 1.5; } if (a.mode !== "lane" || a.gone) return; if (a.ghost > 0) a.ghost -= DT; a.heldT = Math.max(0, (a.heldT || 0) - DT * 0.5); return; }
    let was = olds.get(a); if (!was) olds.set(a, was = {}); for (const k in a) was[k] = a[k]; NPC.quick.keep(a); run(); clip(a);
    if (a.back && a.mode === "lane" && !a.gone && yard(a, was)) return; if (a.dodge > 0 && !(was.dodge > 0) && !room(a)) { a.dodge = 0; a.stuck = 1.5; } if (a.mode !== "lane" || a.gone) return; if (a.ghost > 0) a.ghost -= DT; const now = carBox(a, a.x, a.y, a.a, -0.04), then = carBox(was, was.x, was.y, was.a, -0.04); let by = null;
    if (!NPC.quick.knows(a) || NPC.quick.clash(a)) for (const o of NPC.near(a.x, a.y, 11)) { if (o === a || o === a.rig || o.isPed || o.gone || a.ghost > 0 && o.mode === "lane" || Math.abs((o.z || 0) - a.z) > 2) continue; const b = carBox(o, o.x, o.y, o.a, -0.04), h = over(now, b); if (!h) continue; const h0 = over(then, b); if (!h0 || h[2] > h0[2] + 0.0005) { by = o; break; } }
    if (by && by.spec.tow && by.rig) by = by.rig;      // it's the truck that has to do something about it
    if (!by) { a.heldT = Math.max(0, (a.heldT || 0) - DT * 0.5); return; }
    const v = Math.hypot(was.vx, was.vy), T = (a.heldT || 0) + DT; Object.assign(a, was, { heldT: T, brake: 1 }); NPC.quick.undo(a); if (heave(a, by, v, T)) return;
    if ((by.mode !== "lane" && by.mode !== "lot" || (a.nuts || by.nuts) && Math.hypot(was.vx - by.vx, was.vy - by.vy) > 3) && v > 4) { a.mode = "free"; a.slick = 0.6; a.idle = a.stuck = a.jerk = 0; return; }      // too fast to stop. that's a wreck, let the crash code have it
    a.v = a.vx = a.vy = 0; if (by.mode !== "lane") { if (T > (by.mode === "lot" ? 9 : 1) + (1 - a.temper) * 1.5) { a.heldT = 0; if (by !== car && unseen(a)) a.gone = 1; else NPC.turnBack(a); } return; }      // it's not going to move, so go around or go home. never through
    if (a.around && !a.call && T > 1.5 && T - DT <= 1.5) return NPC.backOff(a);
    if ((T > 4 && (by.heldT > 1 || by.stuck > 2.5) && (a.id > by.id || NPC.quick.behind(by, a)) || T > (a.call ? 3 : 12))) { a.heldT = 0; if (unseen(a)) a.gone = 1; else { a.ghost = 1.5; stats.ghost++; } }      // locked up for good. one of them has to give
  }
  let DT = 1 / 120; const stats = { ghost: 0, freed: 0, heaved: 0 };

  // would it be sitting in the wall of an overpass?
  const railed = (v, x, y) => query(x, y, x, y, "segs").some(s => s.r.z && railWalls(s).some(w => v.z + 0.25 < Math.max(w.t0, w.t1) && v.z + v.ht > Math.min(w.b0, w.b1) && over(carBox(v, x, y), w)));
  // closest spot nearby that's clear, for a car that got itself wedged
  function open(v, r0 = 1) { for (let r = r0; r < 30; r += 1) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, x = v.x + Math.cos(a) * r, y = v.y + Math.sin(a) * r; if (!hits(v, x, y, v.a, 0.1) && !inWater(x, y) && Math.abs(groundAt(x, y, v.z).z - v.z) < 1 && !railed(v, x, y)) return [x, y]; } return null; }

  hooks.step.push(dt => { DT = dt; step(dt); });
  return { carBox, pokes, over, round, corners, inside, learn, near, hits, wall, scene, blocked, house, index, clear, addProp, put, take, knock, pass, trample, pose, around, hold, open, bits, leaves, tint, stats, DIM, SOFT, downs, moving, get dt() { return DT; } };
})();
