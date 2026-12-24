// road work. real spots, closed lanes, barrels, signs, machines, and one guy digging while the rest look at the hole.
// ZONES says where. traffic.js asks which lanes are shut and gets over, guide.js keeps the gps line out of them, and everything standing in one falls over
// like anything else in town. nothing here ever closes a whole road.
"use strict";
const WORKS = (() => {
  // from and to are any two spots along the road, in the direction you'd be driving. side is which lanes are shut, 1 is the right and -1 is the left. n is how many of them.
  // start is how many meters past from the barrels begin to angle in, and long is how much road is torn up. keep it all between two junctions, with 60 m to spare up front
  const ZONES = [
    { id: "i10", from: [-1337.2, 545.5], to: [-1296.7, 1100], side: 1, n: 2, start: 100, long: 190, big: 1, crane: 1 },
    { id: "eastex", from: [-1267, -620], to: [-1299.3, -1723], side: -1, n: 1, start: 330, long: 170 },
    { id: "cardinal", from: [1117.6, 2507], to: [1998.2, 2777.7], side: 1, n: 2, start: 330, long: 200, big: 1 },
    { id: "feeder", from: [-1192.8, -710], to: [-1077, -1379.3], side: 1, n: 1, start: 260, long: 110 },
    { id: "north 11th", from: [-959.4, -13.7], to: [-955, -220.3], side: 1, n: 1, start: 62, long: 84 },
    { id: "major", from: [-3059.2, 223.2], to: [-3060.7, 47], side: 1, n: 1, start: 55, long: 68 },
    { id: "south major", from: [-4113.1, -2371.1], to: [-4120.6, -2640.6], side: 1, n: 1, start: 90, long: 100 },
  ];
  const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647, ORANGE = 0xff6a12, list = [], heading = (x, y) => Math.atan2(x, -y);

  // ---------------------------------------------------------------- where the barrels go
  // u is meters along the road the way you're driving, off is meters to the right of the middle of it
  function measure(r) { if (r._wu) return r._wu; const n = r.p.length / 2, D = [0]; for (let i = 1; i < n; i++) D.push(D[i - 1] + Math.hypot(r.p[2 * i] - r.p[2 * i - 2], r.p[2 * i + 1] - r.p[2 * i - 1])); return r._wu = D; }
  function along(r, d, x, y) { const D = measure(r); let b = 1e18, u = 0; for (let i = 0; i + 1 < D.length; i++) { const q = [r.p[2 * i], r.p[2 * i + 1], r.p[2 * i + 2], r.p[2 * i + 3]], e = segDist2(x, y, ...q); if (e < b) { b = e; u = lerp(D[i], D[i + 1], segT(x, y, ...q)); } } return d > 0 ? u : D[D.length - 1] - u; }
  function at(z, u, off) {
    const r = z.r, D = measure(r), n = D.length, s = clamp(z.d > 0 ? u : D[n - 1] - u, 0, D[n - 1]); let i = 0; while (i < n - 2 && D[i + 1] < s) i++; const t = (s - D[i]) / (D[i + 1] - D[i] || 1), o = r._wo || (r._wo = offsets(r.p)), v = (k, j) => lerp(r.p[2 * i + j] + o[2 * i + j] * k, r.p[2 * i + 2 + j] + o[2 * i + 2 + j] * k, t), k = z.flip * off;
    return { x: v(k, 0), y: v(k, 1), z: r.z ? lerp(r.z[i], r.z[i + 1], t) : 0, a: heading((r.p[2 * i + 2] - r.p[2 * i]) * z.d, (r.p[2 * i + 3] - r.p[2 * i + 1]) * z.d) };
  }
  hooks.ready.push(() => {
    for (const q of ZONES) {
      const hit = nearestRoad(...q.from, 12, false, 6), r = hit && query(q.from[0] - 20, q.from[1] - 20, q.from[0] + 20, q.from[1] + 20, "roads").find(r => near(r, q.from) && near(r, q.to)); if (!r) continue;      // some other town
      const d = r.o || along(r, 1, ...q.to) > along(r, 1, ...q.from) ? 1 : -1, z = { ...q, r, d, flip: 1 }, L = NPC.lanes(r), n = L.length; if (n <= q.n) continue;
      const o = offsets(r.p), ux = r.p[2] - r.p[0], uy = r.p[3] - r.p[1]; z.flip = (o[0] * -uy + o[1] * ux > 0 ? 1 : -1) * d;      // which way the road's own sideways points
      z.first = q.side > 0 ? n - q.n : 0; z.last = q.side > 0 ? n - 1 : q.n - 1; z.to = q.side > 0 ? z.first - 1 : q.n; z.edge = q.side * r.w / 2; const mid = (L[z.to] + L[q.side > 0 ? z.first : z.last]) / 2; z.line = mid + q.side * 0.5;
      z.fast = r.c <= 1; z.taper = z.fast ? 45 * q.n : r.c === 3 && r.o ? 35 : 24; z.a = along(r, d, ...q.from) + q.start; z.b = z.a + z.taper; z.c = z.b + q.long; z.pace = z.fast ? 17 : 9.5;
      // how far along the angled row gets in each lane's way
      z.neck = L.map((l, k) => k < z.first || k > z.last ? null : z.a + z.taper * clamp((l + q.side * 1.3 - z.edge) / (z.line - z.edge), 0, 1)); z.wide = Math.abs(z.edge - z.line); z.w = L; const m = at(z, (z.b + z.c) / 2, (z.edge + z.line) / 2); z.x = m.x; z.y = m.y; z.reach = (z.c - z.a) / 2;
      (r._wk = r._wk || []).push(z); list.push(z); lay(z);
    }
  });
  const near = (r, p) => { for (let i = 0; i + 3 < r.p.length; i += 2) if (segDist2(...p, r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3]) < 9) return true; return false; };

  // ---------------------------------------------------------------- what drivers want to know
  // the next work zone on somebody's route, within look meters of their bumper. shut: they're in a lane that ends. at: how far down their line it ends
  function ahead(L, cur, start, s, look) {
    for (let j = cur; j < L.length && start[j] - s < look; j++) {
      const l = L[j]; if (l.r._wk) { const u0 = from(l); for (const z of l.r._wk) if (z.d === l.d && z.c > u0 && z.a < u0 + l.L) { const k = z.neck[l.lane], s0 = start[j] - u0; if (s0 + z.c > s && s0 + (k ?? z.a) - s < look) return { z, shut: k !== null, at: s0 + (k ?? z.a), end: s0 + z.c }; } }
      if (l.turn) break;
    } return null;
  }
  const from = l => { const D = l.r._wu; return l.d > 0 ? D[l.i] : D[D.length - 1] - D[l.i]; };      // where a leg starts, in the same meters
  // the closest thing to off that isn't behind a barrel. for lines that get laid down a lane
  function open(r, d, x, y, off, pad = 25) { if (!r._wk) return off; const u = along(r, d, x, y); for (const z of r._wk) if (z.d === d && u > z.a - pad && u < z.c + 8) { const k = z.w[z.to]; if (z.side > 0 ? off > k : off < k) return k; } return off; }
  // spots along one piece of road where the answer to that changes
  const cuts = (r, d) => (r._wk || []).filter(z => z.d === d).flatMap(z => [z.a - 25, z.c + 8]);

  // ---------------------------------------------------------------- what's in one
  function lay(z) {
    const S = z.side, R = rng(1 + Math.abs(Math.round(z.x * 3 + z.y * 7))), out = z.items = [], C = [], mid = (z.line + z.edge) / 2 + S * 0.3, face = Math.PI, put = (k, u, off, turn = 0, o = {}) => { const q = at(z, u, off); out.push({ k, x: q.x, y: q.y, z: q.z, a: q.a + turn, col: 0xffffff, ...o }); return q; };
    const drum = (u, off) => put("wbarrel", u, off, R() * 7, { col: ORANGE }), post = z.edge + S * (z.fast ? 0.75 : 1.1);
    // the warnings, and nobody reads them
    put("wsahead", z.a - (z.fast ? 95 : 48), post, face); put(z.fast ? S > 0 ? "wsright" : "wsleft" : "wsmaybe", z.a - (z.fast ? 50 : 24), post, face); put("wsend", z.c + 9, post, face);
    if (z.fast || z.r.o) put("wboard", z.a - 14, z.edge - S * 0.3, face, { col: ORANGE, blink: 3 });
    // the row that angles in, then the long one
    for (let u = z.a, st = z.taper / Math.round(z.taper / (z.fast ? 8 : 4)); u < z.b - 0.1; u += st) drum(u, lerp(z.edge - S * 0.3, z.line, (u - z.a) / z.taper)); for (let u = z.b; u < z.c; u += z.fast ? 10 : 7) if (R() < 0.95) (z.fast || R() < 0.7 ? drum : (u, o) => put("cone", u, o, 0, { col: ORANGE }))(u, z.line + (R() - 0.5) * 0.16); for (let i = 1; i < 4; i++) drum(z.c + i * 2, lerp(z.line, z.edge, i / 4));
    put(S > 0 ? "warrowl" : "warrowr", z.a + z.taper * 0.82, (z.edge + lerp(z.edge, z.line, 0.82)) / 2, face, { col: ORANGE, blink: 0.8 });
    for (let i = 0, n = Math.max(1, Math.floor(z.wide / 2.7)); i < n; i++) put("wgate", z.b + 3, z.line + S * (z.wide * (i + 0.5) / n + 0.2), face, { col: ORANGE });
    // the work. h is where the hole is, everybody ends up there
    const h = z.h = (z.b + z.c) / 2, crew = (u, off, o = {}) => C.push({ ...at(z, u, off), ...o });
    if (z.big) {
      put("wdigger", h - 9, mid, 0.12 * S); put("wpipes", z.b + 22, mid + S * 1.4); put("wroller", z.c - 24, mid - S, 0.05); put("wtower", h + 8, z.edge - S * 0.9, Math.PI / 2 * S, { lamp: 1 }); put("wjohn", h + 17, z.edge - S * 0.9, S > 0 ? -Math.PI / 2 : Math.PI / 2, { col: 0x2c6ea8 }); put("wrebar", h + 24, mid); put("wdirt", h - 2, z.edge - S * 1.7, 1); put("wdirt", z.c - 40, mid + S, 2.2); put("wdirt", z.c - 36, mid + S * 1.5, 0.4, { s: 0.8 }); put("wboss", z.a - 35, post, face);
      for (let i = 0; i < 9; i++) put("wwall", z.b + 34 + i * 2.05, z.line + S * 0.95, 0, { col: i % 2 ? 0xe9e6dc : 0xff8c3a }); if (z.crane) put("wcrane", z.c - 58, mid + S, 0.4, { col: 0xc8451c });
      z.spots = [["truck", z.c - 12, mid, 0], ["pickup", z.b + 12, z.edge - S * 1.4, 0.04]];
    } else {
      put("wtower", h + 11, z.edge - S * 0.9, Math.PI / 2 * S, { lamp: 1 }); put("wdirt", h - 5, mid + S * 0.3, 1, { s: 0.75 }); put("wjohn", h + 15, z.edge - S * 0.8, S > 0 ? -Math.PI / 2 : Math.PI / 2, { col: 0x2c6ea8 }); put(z.long > 95 ? "wdigger" : "wroller", z.long > 95 ? h - 13 : z.c - 14, mid + S * 0.1, 0.03); put("wpipes", z.b + 11, mid + S * 0.2); z.spots = [["pickup", z.c - 24, mid, 0]];
    }
    const w = Math.min(2, z.wide / 2 - 0.5); crew(h, mid, { dig: 1, turn: 0.3 }); for (const [du, dv] of z.big ? [[2, 0.6], [1.6, -1], [-1.9, 0.9], [0.3, 1.9], [2.7, -0.4]] : [[1.9, 0.5], [1.4, -0.8], [2.8, 0.2]]) crew(h + du, mid + dv * w * 0.7);
    z.crew = C.map((q, i) => ({ ...q, look: i ? heading(C[0].x - q.x, C[0].y - q.y) : q.a + q.turn }));
  }
  // one block's share of it. top is how high a road's surface gets drawn
  const here = (c, CH) => [q => Math.floor(q.x / CH) === c.i && Math.floor(q.y / CH) === c.j, list.filter(z => Math.abs(z.x - (c.i + 0.5) * CH) < CH * 1.5 && Math.abs(z.y - (c.j + 0.5) * CH) < CH * 1.5)];
  function place(c, CH, top) {
    const [mine, zs] = here(c, CH); for (const z of zs) {
      const T = top(z.r);
      for (const q of z.items) { if (!mine(q)) continue; const h = q.z + T, p = { k: q.k, x: q.x, y: q.y, z: h, low: h, a: q.a, col: q.col, s: q.s, hit: 0, wk: 1, blink: q.blink }; c.props.push(p); if (q.lamp) c.lamps.push({ x: q.x - Math.sin(q.a) * -3, y: q.y - Math.cos(q.a) * 3, z: q.z + 6.4, wall: 30, lot: 1, rgb: [2.5, 2.5, 2.3] }); }
      for (const [t, u, off, turn] of z.spots) { const q = at(z, u, off); if (mine(q)) (c.autoSpots = c.autoSpots || []).unshift({ x: q.x, y: q.y, a: q.a + turn, t, own: 1, used: false, as: { z: q.z, color: "#e9e7e0" } }); }
    }
  }
  // the street's torn up: ground down first, then dirt where the hole is. quad draws a flat patch
  function pave(c, CH, top, quad) {
    const [mine, zs] = here(c, CH); for (const z of zs) {
      const T = top(z.r), S = z.side;
      const strip = (u0, u1, o0, o1, col, up) => { for (let u = u0; u < u1 - 0.01; u += 6) { const v = Math.min(u1, u + 6), m = at(z, (u + v) / 2, (o0 + o1) / 2); if (mine(m)) quad([[u, o0], [u, o1], [v, o1], [v, o0]].map(([a, b]) => { const q = at(z, a, b); return [q.x, q.z + T + up, q.y]; }), col); } };
      const i0 = z.line + S * 0.75, i1 = z.edge - S * 0.1; strip(z.b + 6, z.c - 5, i0, i1, [0.98, 0.93, 0.85], 0.036); strip(z.h - 7, z.h + 4, i0 + S * 0.25, i1 - S * 0.25, [0.6, 0.47, 0.34], 0.042); strip(z.h - 1.3, z.h + 0.5, (i0 + i1) / 2 - 0.8, (i0 + i1) / 2 + 0.8, [0.05, 0.04, 0.035], 0.048);
    }
  }

  // ---------------------------------------------------------------- the crew
  let lookT = 0, lx = 0, ly = 0; const day = () => env.rain < 0.35;
  hooks.step.push(dt => {
    if ((lookT -= dt) > 0) return; lookT = 0.4; const jump = Math.hypot(camX - lx, camY - ly) > 80; lx = camX; ly = camY;
    for (const z of list) {
      const m = Math.hypot(z.x - camX, z.y - camY); if (m > 260 + z.reach) { z.out = null; continue; } if (m > 190 || !day()) continue; const up = z.out || (z.out = []);
      z.crew.forEach((q, i) => { if (up[i] || !jump && m < 150 && !NPC.hiddenSpot(q.x, q.y, 3)) return; up[i] = 1; people.push(makePerson(q.x, q.y, { z: q.z, job: "stand", look: q.look, a: q.look, who: "plant", crew: q, dig: q.dig, speed: 1.4 + i * 0.1 })); });
    }
  });
  hooks.frame.push(() => { const t = performance.now() / 1000; for (const c of WORLD.near(camX, camY, 200)) for (const p of c.props) if (p.blink) p.k = p.k.replace(/2?$/, !p.hit && t % (p.blink * 2) < p.blink ? "" : "2"); });
  // somebody's coming through the barrels. run for the grass, wait till it's quiet, walk back
  function work(a, dt, turn) {
    const q = a.crew, dx = a.x - car.x, dy = a.y - car.y, d = Math.hypot(dx, dy), v = car.isPed ? 0 : Math.hypot(car.vx, car.vy), at = d && v > 5 && d < 10 + v * 1.1 && Math.abs(car.vx * dy - car.vy * dx) / v < 4.5 && car.vx * dx + car.vy * dy > 0;
    if (at && !(a.spook > 1)) { a.spook = 5 + Math.random() * 2; const k = Math.sign(car.vx * dy - car.vy * dx) || 1; a.fx = -car.vy / v * k; a.fy = car.vx / v * k; if (Math.random() < 0.3) SFX.scream(a); }
    if (a.spook > 0) { a.spook -= dt; a.amp = 0; a.dug = 0; if (a.spook > 3) { const nx = a.x + a.fx * 5 * dt, ny = a.y + a.fy * 5 * dt; if (!buildingAt(nx, ny) && !sinksAt(nx, ny, a.z)) { a.x = nx; a.y = ny; } a.amp = 1; a.phase += dt * 13; turn(a, a.fx, a.fy, 0.3); BUMP.around(a, a.x + a.fx * 6, a.y + a.fy * 6, 5, dt); } }
    else { const ex = q.x - a.x, ey = q.y - a.y, e = Math.hypot(ex, ey); if (e > 0.3) { const s = Math.min(e, a.speed * dt); a.x += ex / e * s; a.y += ey / e * s; a.amp = 0.5; a.phase += dt * a.speed * 4.6; turn(a, ex / e, ey / e, Math.min(1, dt * 6)); if (BUMP.around(a, q.x, q.y, a.speed, dt) && e < 2) a.crew = { ...q, x: a.x, y: a.y }; a.dug = 0; } else { a.amp = a.phase = 0; a.dug = a.dig; a.a += angDiff(a.look + Math.sin(NPC.clock * 0.5 + a.speed * 9) * (a.dig ? 0.05 : 0.3), a.a) * Math.min(1, dt * 2); } }
    a.z = groundAt(a.x, a.y, a.z || 0).z; if (a.dug && Math.random() < dt * 4) R3.puff({ x: a.x + Math.sin(a.a) * 0.6, y: a.y - Math.cos(a.a) * 0.6, z: a.z + 0.15, vx: rand(-0.5, 0.5), vy: rand(-0.5, 0.5), vz: 0.5, life: 1.4, size: 0.2, grow: 0.7, r: 0.56, g: 0.46, b: 0.34, a: 0.3 });
  }

  // ---------------------------------------------------------------- how it's all built. units are meters, y is up, everything faces -z
  const P = PART, code = (r, g, b) => Math.round(r * 31) * 1024 + Math.round(g * 31) * 32 + Math.round(b * 31), C = (r, g, b) => 100 + code(r, g, b), LIT = 40000 + code(1, 0.62, 0.08), OR = C(1, 0.42, 0.07), CREAM = C(0.92, 0.9, 0.84), STEEL = C(0.5, 0.5, 0.5), MUD = C(0.52, 0.38, 0.26), CLAY = C(0.62, 0.43, 0.29), PIPE = C(0.6, 0.62, 0.6), GREEN = C(0.1, 0.42, 0.26), CAT = C(1, 0.7, 0.1);
  const beam = (m, a, b, w, h, t, w2 = w, h2 = h) => { const d = Math.hypot(b[1] - a[1], b[2] - a[2]) || 1, uy = (b[2] - a[2]) / d, uz = -(b[1] - a[1]) / d, s = (p, w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([i, j]) => [p[0] + i, p[1] + uy * j, p[2] + uz * j]); m.loft([s(a, w, h), s(b, w2, h2)], t); };      // leans front to back only
  const ring = (m, y0, y1, r0, r1, t, n = 9) => { for (let i = 0; i < n; i++) { const p = (k, r, y) => [Math.cos(k / n * TAU) * r, y, Math.sin(k / n * TAU) * r]; m.quad(p(i, r0, y0), p(i + 1, r0, y0), p(i + 1, r1, y1), p(i, r1, y1), t, [0, (y0 + y1) / 2, 0]); } }, lid = (m, y, r, t, n = 9) => { for (let i = 0; i < n; i++) { const p = k => [Math.cos(k / n * TAU) * r, y, Math.sin(k / n * TAU) * r]; m.tri([0, y, 0], p(i + 1), p(i), t); } };
  const say = (m, rows, y, z, h, t, gap = 1.45) => rows.forEach((s, i) => letters(m, s, 0, y + ((rows.length - 1) / 2 - i) * h * gap - h / 2, z, h, t));
  // an orange diamond on a stand
  function diamond(m, rows, h = 0.17) { const y = 1.75, r = 0.9; m.box(0, 0.05, 0.04, 0.05, 1.7, 0.05, STEEL); for (const k of [-1, 1]) { m.box(k * 0.35, 0, 0.04, 0.7, 0.05, 0.06, STEEL); m.box(0, 0, k * 0.35 + 0.04, 0.06, 0.05, 0.7, STEEL); } for (const [q, z, t] of [[r, 0, P.black], [r - 0.035, -0.008, OR]]) m.quad([0, y - q, z], [q, y, z], [0, y + q, z], [-q, y, z], t, [0, y, 1]); m.quad([0, y - r, 0.012], [r, y, 0.012], [0, y + r, 0.012], [-r, y, 0.012], STEEL, [0, y, -1]); say(m, rows, y, -0.02, h, P.black); }
  function board(m, y, w, h, t, back = STEEL) { m.box(0, y, 0, w, h, 0.05, back); m.quad([-w / 2, y, -0.03], [w / 2, y, -0.03], [w / 2, y + h, -0.03], [-w / 2, y + h, -0.03], t, [0, y, 1]); }
  function trailer(m, w) { m.box(0, 0.42, 0.1, w * 0.6, 0.34, 1.5, P.paint); m.box(0, 0.4, 1.25, 0.08, 0.08, 1, STEEL); for (const k of [-1, 1]) m.cyl(k * w * 0.36, 0.3, 0.1, 0.3, 0.18, "x", P.rubber, 10); }
  function arrow(on) { return s => m => { trailer(m, 1.6); for (const k of [-0.7, 0.7]) m.box(k, 0.7, 0, 0.07, 1, 0.07, STEEL); board(m, 1.6, 2.4, 1.2, P.black); const t = on ? LIT : C(0.2, 0.15, 0.08), dot = (x, y) => m.quad([x - 0.075, y - 0.075, -0.05], [x + 0.075, y - 0.075, -0.05], [x + 0.075, y + 0.075, -0.05], [x - 0.075, y + 0.075, -0.05], t, [x, y, 1]); for (let i = 0; i < 6; i++) dot(s * (-0.95 + i * 0.3), 2.2); for (const [i, j] of [[0.62, 0.17], [0.42, 0.34], [0.62, -0.17], [0.42, -0.34]]) dot(s * (i - 0.02), 2.2 + j); dot(s * 0.82, 2.2); }; }
  const words = rows => m => { trailer(m, 1.8); m.box(0, 0.7, 0, 0.14, 1.1, 0.14, STEEL); board(m, 1.7, 2.9, 1.6, P.black); say(m, rows, 2.5, -0.05, 0.32, LIT, 1.55); };
  const track = (m, x, l, h, w) => { const st = [[-l / 2, h * 0.3, h * 0.72], [-l / 2 + h * 0.3, 0, h], [l / 2 - h * 0.3, 0, h], [l / 2, h * 0.3, h * 0.72]]; m.loft(st.map(([z, a, b]) => [[x - w / 2, a, z], [x + w / 2, a, z], [x + w / 2, b, z], [x - w / 2, b, z]]), P.rubber); for (let i = 0; i < 4; i++) m.cyl(x + Math.sign(x) * w * 0.5, h * 0.45, -l * 0.33 + i * l * 0.22, h * 0.27, 0.05, "x", STEEL, 8); };
  const BUILD = {
    wbarrel(m) { ring(m, 0, 0.09, 0.37, 0.35, P.black); lid(m, 0.09, 0.35, P.black); for (let i = 0; i < 4; i++) ring(m, 0.05 + i * 0.24, 0.29 + i * 0.24, 0.29 - i * 0.012, 0.28 - i * 0.012, i % 2 ? CREAM : OR); lid(m, 1.01, 0.24, OR); m.box(0, 1.01, 0, 0.2, 0.06, 0.05, P.black); },
    wgate(m) { for (const k of [-0.95, 0.95]) { m.box(k, 0, 0, 0.07, 1.6, 0.07, CREAM); m.box(k, 0, 0, 0.09, 0.07, 1.3, CREAM); } for (const y of [0.45, 0.9, 1.35]) { m.box(0, y, -0.05, 2.5, 0.22, 0.035, CREAM); for (let i = 0; i < 4; i++) { const x = -1.12 + i * 0.6, z = -0.072; m.quad([x, y, z], [x + 0.28, y, z], [x + 0.42, y + 0.22, z], [x + 0.14, y + 0.22, z], P.paint, [0, y, 1]); } } },
    wwall(m) { m.loft([-1, 1].map(z => [[-0.3, 0, z], [0.3, 0, z], [0.28, 0.2, z], [0.12, 0.45, z], [0.09, 0.95, z], [-0.09, 0.95, z], [-0.12, 0.45, z], [-0.28, 0.2, z]]), P.paint); },
    wsahead: m => diamond(m, ["ROAD", "WORK", "AHEAD"]), wsright: m => diamond(m, ["RIGHT", "LANES", "GONE"]), wsleft: m => diamond(m, ["LEFT", "LANE", "GONE"]), wsmaybe: m => diamond(m, ["DONE", "WHEN IT'S", "DONE"], 0.15),
    wsend(m) { for (const k of [-0.5, 0.5]) m.box(k, 0, 0.05, 0.05, 1.3, 0.05, STEEL); board(m, 1.2, 1.5, 0.95, OR); say(m, ["END WORK", "FOR NOW"], 1.68, -0.05, 0.2, P.black); },
    wboss(m) { for (const k of [-1.2, 1.2]) m.box(k, 0, 0.05, 0.1, 1.3, 0.1, P.wood); board(m, 1.2, 3.3, 1.7, GREEN); say(m, ["YOUR TAXES", "TAKING THEIR TIME", "TXDON'T"], 2.05, -0.05, 0.24, CREAM, 1.8); },
    wboard: words(["OPEN IN", "2030"]), wboard2: words(["NOT", "A TYPO"]), warrowl: arrow(1)(1), warrowl2: arrow(0)(1), warrowr: arrow(1)(-1), warrowr2: arrow(0)(-1),
    wtower(m) { trailer(m, 1.6); m.box(0, 0.76, 0.1, 0.8, 0.5, 1.2, P.yellow); m.cyl(0, 3.6, -0.4, 0.06, 5.8, "y", STEEL, 6, 0.045); m.box(0, 6.3, -0.4, 1.5, 0.07, 0.07, STEEL); for (const k of [-0.55, 0.55]) for (const y of [6.38, 5.95]) { m.box(k, y, -0.45, 0.42, 0.32, 0.12, P.black); m.box(k, y + 0.03, -0.52, 0.36, 0.26, 0.02, P.head); } },
    wjohn(m) { m.box(0, 0, 0, 1.15, 2.1, 1.15, P.paint); m.box(0, 0.12, -0.585, 0.75, 1.75, 0.03, CREAM); m.box(0.27, 1, -0.61, 0.06, 0.12, 0.03, P.black); m.box(0, 2.1, 0, 1.2, 0.16, 1.2, CREAM, 0.82); m.cyl(0.42, 2.3, 0.42, 0.05, 0.4, "y", P.black, 6); },
    wpipes(m) { for (const [i, y] of [[-1, 0], [0, 0], [1, 0], [-0.5, 1], [0.5, 1]]) { const x = i * 0.64, h = 0.32 + y * 0.55; m.cyl(x, h, 0, 0.31, 4.4, "z", PIPE, 9, 0.31, P.black); } for (const z of [-1.4, 1.4]) m.box(0, 0, z, 2.3, 0.06, 0.12, P.wood); },
    wrebar(m) { for (let i = 0; i < 9; i++) m.box(-1.4 + i * 0.35, 0.1, 0, 0.03, 0.03, 5, CLAY); for (let i = 0; i < 12; i++) m.box(0, 0.13, -2.4 + i * 0.436, 3, 0.03, 0.03, CLAY); },
    wdirt(m) { const n = 11, f = (k, r, y) => { const a = k / n * TAU, q = r * (0.85 + 0.2 * Math.sin((k % n) * 2.4)); return [Math.cos(a) * q, y, Math.sin(a) * q * 1.25]; }; for (const [r0, y0, r1, y1, t] of [[1.6, 0, 1.15, 0.5, MUD], [1.15, 0.5, 0.5, 1.05, CLAY], [0.5, 1.05, 0, 1.22, CLAY]]) for (let i = 0; i < n; i++) m.quad(f(i, r0, y0), f(i + 1, r0, y0), f(i + 1, r1, y1), f(i, r1, y1), (i * 7 + (y0 * 10 | 0)) % 3 ? t : MUD, [0, -1, 0]); },
    wdigger(m) {
      for (const k of [-0.95, 0.95]) track(m, k, 3.6, 0.85, 0.52); m.box(0, 0.5, 0, 1.5, 0.35, 1.8, P.black); m.box(0, 0.95, 0.35, 2.5, 0.22, 2.9, P.black); m.box(0.55, 1.17, 0.55, 1.35, 0.95, 2.2, CAT, 0.95); m.box(0, 1.17, 1.65, 2.45, 0.85, 0.5, CAT); m.box(0, 1.27, 1.91, 1.9, 0.5, 0.03, P.black); m.cyl(0.8, 2.3, 0.9, 0.05, 0.5, "y", P.black, 6);
      m.box(-0.72, 1.17, -0.3, 0.95, 0.75, 1.5, CAT); m.box(-0.72, 1.92, -0.3, 0.92, 0.85, 1.46, P.glass, 0.9); m.box(-0.72, 2.76, -0.3, 0.95, 0.07, 1.45, CAT); for (const [x, z] of [[-1.16, -1], [-0.28, -1], [-1.16, 0.4], [-0.28, 0.4]]) m.box(x, 1.9, z, 0.07, 0.9, 0.07, CAT, 0.9);
      beam(m, [0.12, 1.35, -0.6], [0.12, 3.75, -2.2], 0.36, 0.5, CAT, 0.34, 0.6); beam(m, [0.12, 3.75, -2.2], [0.12, 3.05, -4.3], 0.34, 0.6, CAT, 0.3, 0.34); beam(m, [0.12, 3.35, -4], [0.12, 0.95, -4.9], 0.26, 0.42, CAT, 0.24, 0.24); beam(m, [0.12, 1.5, -1.2], [0.12, 3, -2.5], 0.12, 0.12, P.chrome); beam(m, [0.12, 4.1, -2.4], [0.12, 3.5, -4], 0.12, 0.12, P.chrome);
      m.loft([[-5.5, 0.55, 0.62], [-5.3, 0.2, 0.95], [-4.75, 0.12, 1.05], [-4.35, 0.45, 0.9]].map(([z, a, b]) => [[-0.35, a, z], [0.59, a, z], [0.59, b, z], [-0.35, b, z]]), STEEL); for (let i = 0; i < 4; i++) m.box(-0.24 + i * 0.24, 0.52, -5.58, 0.08, 0.08, 0.25, P.chrome);
    },
    wroller(m) { m.cyl(0, 0.68, -1.45, 0.68, 1.75, "x", STEEL, 16); for (const k of [-0.98, 0.98]) { m.box(k, 0.55, -1.35, 0.1, 0.28, 1.5, CAT); m.cyl(k * 0.72, 0.62, 1.3, 0.62, 0.42, "x", P.rubber, 12); } m.box(0, 0.6, -0.55, 2.05, 0.3, 0.14, CAT); m.box(0, 0.72, 1.25, 1.1, 0.95, 1.8, CAT, 0.9); m.box(0, 0.7, -0.05, 1.3, 0.3, 1, P.black); m.box(0, 1, 0.1, 0.5, 0.5, 0.45, P.black); for (const x of [-0.6, 0.6]) for (const z of [-0.45, 0.6]) m.box(x, 1, z, 0.06, 1.55, 0.06, P.black); m.box(0, 2.55, 0.08, 1.45, 0.08, 1.35, CAT); },
    wcrane(m) {
      for (const k of [-1.25, 1.25]) track(m, k, 4.8, 1, 0.7); m.box(0, 0.7, 0, 2, 0.4, 2.4, P.black); m.box(0, 1.1, 0.6, 2.7, 1.5, 3.6, P.paint, 0.96); m.box(0, 1.1, 2.7, 2.6, 1.2, 0.7, P.black); m.box(-0.9, 1.1, -1.7, 0.9, 1.7, 1.2, P.glass, 0.92); m.box(-0.9, 2.8, -1.7, 0.92, 0.08, 1.2, P.paint);
      const A = [0, 1.6, -1], B = [0, 16.5, -6.5], S = (t, i, j) => { const w = 0.45 * Math.min(1, Math.min(t, 1 - t) * 8 + 0.3); return [i * w, lerp(A[1], B[1], t) + j * w * 0.35, lerp(A[2], B[2], t) + j * w * 0.94]; }, rod = (a, b) => { const w = 0.045; m.quad([a[0] - w, a[1], a[2]], [a[0] + w, a[1], a[2]], [b[0] + w, b[1], b[2]], [b[0] - w, b[1], b[2]], P.paint, [0, a[1], 99]); m.quad([a[0], a[1], a[2] - w], [a[0], a[1], a[2] + w], [b[0], b[1], b[2] + w], [b[0], b[1], b[2] - w], P.paint, [a[0] > 0 ? -9 : 9, a[1], a[2]]); };
      const n = 14; for (let q = 0; q < n; q++) { const t = q / n, u = (q + 1) / n; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) rod(S(t, i, j), S(u, i, j)); const k = q % 2 ? 1 : -1; rod(S(t, -k, -1), S(u, k, -1)); rod(S(t, -1, -k), S(u, -1, k)); rod(S(t, 1, k), S(u, 1, -k)); } m.box(0, 5.2, -6.6, 0.05, 11.2, 0.05, P.black); m.box(0, 4.6, -6.6, 0.35, 0.6, 0.3, P.yellow);
    },
  };
  Object.assign(window.YARD_BUILD || {}, BUILD);
  return { ZONES: list, KINDS: Object.keys(BUILD), MANY: "wbarrel", ahead, from, open, cuts, along, at, place, pave, work };
})();
