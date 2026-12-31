// road work. real spots, closed lanes, barrels, signs, machines, and one guy digging while the rest look at the hole.
// HOW_MUCH says how much. traffic.js asks which lanes are shut and gets over, guide.js keeps the gps line out of them, and everything standing in one falls over
// like anything else in town. nothing here ever closes a whole road, and nothing's ever finished.
"use strict";
const WORKS = (() => {
  // nobody picks the spots by hand. every road gets cut into the stretches between its corners, and this is how much of that gets torn up:
  // big: share of the interstate stretches. street and block: closest together two of them can be, in meters, on the big streets and in the neighborhoods
  const HOW_MUCH = { big: 1, street: 120, block: 80 };
  // spots tools/workcheck.js said no to. the number it prints, and why
  const SKIP = { "-1874,3491b": "gps line goes over a cone", "-1928,-2096": "ramp comes in too close, barrels get clipped", "587,669b": "same, on a bend", "-2795,-366": "gps line cuts the bend over a cone", "-2501,1084b": "same", "3102,-2186": "same", "-2526,-373": "same", "617,1288b": "two cars got into each other", "384,-385": "same", "-1430,-750": "too tight, everybody hits the barrels", "-822,-109": "gps line goes over a cone", "-2704,-370": "same", "-2699,196": "same", "-2095,-3827b": "same", "-448,3049": "same", "2713,1282": "same", "-724,2266b": "same", "2669,1442b": "too tight, everybody hits the barrels" };
  const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647, ORANGE = 0xff6a12, list = [], heading = (x, y) => Math.atan2(x, -y);

  // ---------------------------------------------------------------- where the barrels go
  // u is meters along the road the way you're driving, off is meters to the right of the middle of it
  function measure(r) { if (r._wu) return r._wu; const n = r.p.length / 2, D = [0]; for (let i = 1; i < n; i++) D.push(D[i - 1] + Math.hypot(r.p[2 * i] - r.p[2 * i - 2], r.p[2 * i + 1] - r.p[2 * i - 1])); return r._wu = D; }
  function along(r, d, x, y) { const D = measure(r); let b = 1e18, u = 0; for (let i = 0; i + 1 < D.length; i++) { const q = [r.p[2 * i], r.p[2 * i + 1], r.p[2 * i + 2], r.p[2 * i + 3]], e = segDist2(x, y, ...q); if (e < b) { b = e; u = lerp(D[i], D[i + 1], segT(x, y, ...q)); } } return d > 0 ? u : D[D.length - 1] - u; }
  function at(z, u, off) {
    const r = z.r, D = measure(r), n = D.length, s = clamp(z.d > 0 ? u : D[n - 1] - u, 0, D[n - 1]); let i = 0; while (i < n - 2 && D[i + 1] < s) i++; const t = (s - D[i]) / (D[i + 1] - D[i] || 1), o = r._wo || (r._wo = offsets(r.p)), v = (k, j) => lerp(r.p[2 * i + j] + o[2 * i + j] * k, r.p[2 * i + 2 + j] + o[2 * i + 2 + j] * k, t), k = z.flip * off;
    return { x: v(k, 0), y: v(k, 1), z: r.z ? lerp(r.z[i], r.z[i + 1], t) : 0, a: heading((r.p[2 * i + 2] - r.p[2 * i]) * z.d, (r.p[2 * i + 3] - r.p[2 * i + 1]) * z.d) };
  }
  // stretches of a road with nobody pulling out into the middle of them, as [from, to] in meters
  function stretches(r, meet) { const D = measure(r), out = []; let u = 0; for (let i = 1; i < D.length; i++) if (i === D.length - 1 || meet.get(r.p[2 * i] + "," + r.p[2 * i + 1]) > 1) { out.push([u, D[i]]); u = D[i]; } return out; }
  const perfect = r => /martin luther king/i.test(MAP.names[r.n] || "");      // mlk's done. it's the only one
  function* dig_up(m) {      // m is boomont, or a town that just showed up. they've got road work too
    const big = [], street = [], block = [], meet = new Map();      // how many roads touch each spot
    for (const r of m.roads) if (r.c <= 9 && r.c !== 8) for (let i = 0; i < r.p.length; i += 2) { const k = r.p[i] + "," + r.p[i + 1]; meet.set(k, (meet.get(k) || 0) + 1); }
    let tick = 0; for (const r of m.roads) { if (!(++tick % 150)) yield;
      if (r.c > 6 || r.dip || perfect(r) || r.x === "place" || r.x === "stack" && r.b) continue; const L = NPC.lanes(r), n = L.length, len = measure(r)[r.p.length / 2 - 1];
      for (const [s0, s1] of stretches(r, meet)) for (const d of r.o ? [1] : [1, -1]) {
        const u0 = d > 0 ? s0 : len - s1, u1 = d > 0 ? s1 : len - s0, l = u1 - u0, q = at({ r, d, flip: 1 }, (u0 + u1) / 2, 0), R = rng(1 + Math.abs(Math.round(q.x * 7 + q.y * 13 + d * 31))); for (let i = 0; i < 3; i++) R();
        const z = { r, d, w: L, x: q.x, y: q.y, u0, u1, R, luck: R() }; if (r.c <= 1) { z.n = n > 3 && R() < 0.65 ? 2 : 1; if (n > 2 && l > 230 + z.n * 45) big.push(z); } else if (n > 1) { z.n = 1; if (l > (r.o ? 165 : 135)) street.push(z); } else if (!r.o && r.w >= 7 && l > 75 && q.z < 0.3) { z.n = 0; block.push(z); }
      }
    }
    const got = [], pick = (l, gap) => { for (const z of l.sort((a, b) => a.luck - b.luck)) if (![...got, ...there].some(o => Math.hypot(o.x - z.x, o.y - z.y) < gap)) got.push(z); }, there = m === MAP ? [] : list.slice();
    yield; const miles = big.filter(z => z.luck < HOW_MUCH.big); pick(street, HOW_MUCH.street); pick(block, HOW_MUCH.block);
    const mine = [...(typeof HOMES === "undefined" ? [] : Object.values(HOMES.AT).map(q => ({ x: q[0], y: q[1] }))), ...(typeof YARD === "undefined" ? [] : [YARD.AT]), ...(typeof DRAG === "undefined" ? [] : [DRAG.AT])];      // the houses somebody built by hand stay clear, and so does the car show
    for (const z of [...miles, ...got]) if (!mine.some(q => Math.hypot(q.x - z.x, q.y - z.y) < (q.r || 170))) dig(z);
  }
  hooks.ready.push(() => { for (const _ of dig_up(MAP)); }); hooks.arrive.push(dig_up);
  hooks.leave.push(m => { const gone = new Set(m.roads); for (let i = list.length - 1; i >= 0; i--) if (gone.has(list[i].r)) list.splice(i, 1); });
  // side is which lanes are shut, 1 is the right and -1 is the left. n is how many of them. none means it's one lane each way, so there's just a hole by the curb and you squeeze by
  // an exit or an on ramp with its own lane (aux in map.json), or one of the stack's, somewhere beside it. then it's the left lanes that get torn up, so there's always a way over to it
  const exit = z => { for (let u = z.u0; u <= z.u1; u += 20) { const q = at(z, u, z.r.w / 2 + 3); if (query(q.x, q.y, q.x, q.y, "segs").some(s => (s.r.aux || s.r.x === "stack" && s.r.b) && segDist2(q.x, q.y, s.ax, s.ay, s.bx, s.by) < 9)) return true; } return false; };
  function dig(z) {
    const { r, d, w: L, n: N, u0, u1, R } = z, n = L.length, l = u1 - u0, o = offsets(r.p), ux = r.p[2] - r.p[0], uy = r.p[3] - r.p[1]; z.flip = (o[0] * -uy + o[1] * ux > 0 ? 1 : -1) * d;      // which way the road's own sideways points
    z.fast = r.c <= 1; const luck = z.fast || r.o ? R() : 1, S = z.side = z.fast ? luck < 0.4 && !exit(z) ? 1 : -1 : luck < 0.35 && !r.aux ? -1 : 1; z.edge = S * r.w / 2;
    if (N) {
      z.first = S > 0 ? n - N : 0; z.last = S > 0 ? n - 1 : N - 1; z.to = S > 0 ? z.first - 1 : N; z.keep = L[z.to]; z.line = (L[z.to] + L[S > 0 ? z.first : z.last]) / 2 + S * 0.5; z.taper = z.fast ? 45 * N : r.o ? 35 : 24; const lead = z.fast ? 90 : 55, tail = z.fast ? 40 : 25;
      const most = l - lead - tail - z.taper, long = z.fast ? most : Math.min(most, 60 + R() * 130), slack = most - long; z.a = u0 + lead + slack * R();
      z.c = z.a + z.taper + long; z.pace = z.fast ? 17 : 9.5;
    } else { z.first = 0; z.last = -1; z.to = 0; z.keep = Math.max(1.1, L[0] - 1.2); z.line = z.keep + 1.65; z.taper = 10; const long = Math.min(l - 52, 22 + R() * 26); z.a = u0 + 24 + (l - 52 - long) * R(); z.c = z.a + z.taper + long; z.pace = 6.5; }
    z.b = z.a + z.taper; z.id = Math.round(z.x) + "," + Math.round(z.y) + (d > 0 ? "" : "b"); if (SKIP[z.id]) return;
    // how far along the angled row gets in each lane's way
    z.neck = L.map((l, k) => k < z.first || k > z.last ? null : z.a + z.taper * clamp((l + S * 1.3 - z.edge) / (z.line - z.edge), 0, 1)); z.wide = Math.abs(z.edge - z.line);
    lay(z); if (z.items.some(q => q.z < 1 && TRAINS.over(q.x, q.y, 5))) return;      // not on the train tracks. even they know better
    z.bb = [1e9, 1e9, -1e9, -1e9]; for (const q of z.items) { z.bb[0] = Math.min(z.bb[0], q.x); z.bb[1] = Math.min(z.bb[1], q.y); z.bb[2] = Math.max(z.bb[2], q.x); z.bb[3] = Math.max(z.bb[3], q.y); }
    (r._wk = r._wk || []).push(z); list.push(z); NPC.dug(r, z);
  }

  // ---------------------------------------------------------------- what drivers want to know
  // the closest thing to off that isn't behind a barrel. for lines that get laid down a lane
  function open(r, d, x, y, off, pad = 25) { if (!r._wk) return off; const u = along(r, d, x, y); for (const z of r._wk) if (z.d === d && u > z.a - pad && u < z.c + 8) { const k = z.keep; if (z.side > 0 ? off > k : off < k) return k; } return off; }
  // spots along one piece of road where the answer to that changes
  const cuts = (r, d) => (r._wk || []).filter(z => z.d === d).flatMap(z => [z.a - 25, z.c + 8]);

  // ---------------------------------------------------------------- what's in one
  let count = 0; const TALK = ["wboard", "wdelay", "wsoon"];
  function lay(z) {
    const S = z.side, R = z.R, out = z.items = [], len = measure(z.r)[z.r.p.length / 2 - 1], mid = (z.line + z.edge) / 2 + S * 0.3, face = Math.PI, i = count++; z.sites = []; z.spots = [];
    const put = (k, u, off, turn = 0, o = {}) => { if (u < 1 || u > len - 1) return; const q = at(z, u, off); out.push({ k, x: q.x, y: q.y, z: q.z, a: q.a + turn, col: 0xffffff, ...o }); };
    const drum = (u, off) => put("wbarrel", u, off, R() * 7, { col: ORANGE }), cone = (u, off) => put("cone", u, off, 0, { col: ORANGE }), post = z.edge + S * (z.fast ? 0.75 : 1.1), john = (u, off) => put("wjohn", u, off, S > 0 ? -Math.PI / 2 : Math.PI / 2, { col: 0x2c6ea8 }), tower = (u, off) => put("wtower", u, off, Math.PI / 2 * S, { lamp: 1 });
    const crew = (h, w, l, dig = 1) => { const C = l.map(([du, dv]) => at(z, h + du, mid + dv * w)), q = at(z, h, mid); z.sites.push({ x: q.x, y: q.y, h, crew: C.map((c, i) => ({ ...c, dig: dig && !i, look: i || !dig ? heading(q.x - c.x, q.y - c.y) : c.a + 0.3 })) }); };
    if (!z.n) {      // a hole by the curb
      put(["wsahead", "wsmaybe", "wshole"][i % 3], z.a - 9, post, face); for (let u = z.a; u < z.b; u += 2.5) cone(u, lerp(z.edge, z.line, (u - z.a) / z.taper)); for (let u = z.b; u < z.c; u += 4.5) (R() < 0.6 ? cone : drum)(u, z.line + (R() - 0.5) * 0.12); cone(z.c + 1.5, (z.line + z.edge) / 2);
      const h = z.h = (z.b + z.c) / 2; put("wgate", z.b + 1.5, z.edge + S * 0.1, face, { col: ORANGE, s: 0.8 }); put("wdirt", h + 3.4, z.edge + S * 0.5, R() * 7, { s: 0.6 }); if (i % 3) put("wmini", h - 5.2, z.edge + S * 0.25, 0.05, {}); else put("wpipes", h - 4.5, z.edge + S * 0.3, 0, { s: 0.6 }); if (i % 4 === 1) john(z.c - 1.5, z.edge + S * 1.2);
      if (i % 5 < 4) crew(h, 1, [[0, 0], [1.8, 0.3], [-1.7, 0.6], [1.1, 1.2]].slice(0, 2 + i % 3)); else z.sites.push({ ...at(z, h, mid), h, crew: [] }); return;
    }
    // the warnings, and nobody reads them
    put(z.fast && i % 3 === 1 ? "wsmiles" : "wsahead", z.a - (z.fast ? 95 : 48), post, face); put(z.fast ? S > 0 ? "wsright" : "wsleft" : "wsmaybe", z.a - (z.fast ? 50 : 24), post, face); put("wsend", z.c + 9, post, face);
    if (z.fast || z.r.o) put(TALK[i % 3], z.a - 14, z.edge - S * 0.3, face, { col: ORANGE, blink: 3 }); if (z.fast && i % 3 === 0) put("wboss", z.a - 35, post, face);
    // the row that angles in, then the long one
    for (let u = z.a, st = z.taper / Math.round(z.taper / (z.fast ? 8 : 4)); u < z.b - 0.1; u += st) drum(u, lerp(z.edge - S * 0.3, z.line, (u - z.a) / z.taper)); for (let u = z.b; u < z.c; u += z.fast ? 11 : 7) if (R() < 0.95) (z.fast || R() < 0.7 ? drum : cone)(u, z.line + (R() - 0.5) * 0.16); for (let i = 1; i < 4; i++) drum(z.c + i * 2, lerp(z.line, z.edge, i / 4));
    put(S > 0 ? "warrowl" : "warrowr", z.a + z.taper * 0.82, (z.edge + lerp(z.edge, z.line, 0.82)) / 2, face, { col: ORANGE, blink: 0.8 });
    // a long one's got a few jobs in it, and nobody's at half of them
    const jobs = Math.max(1, Math.floor((z.c - z.b) / 190)), step = (z.c - z.b) / jobs, w = Math.min(2, z.wide / 2 - 0.5), wide = Math.max(1, Math.floor(z.wide / 2.7));
    for (let j = 0; j < jobs; j++) {
      const b = z.b + j * step, c = Math.min(b + 190, b + step), h = (b + c) / 2; for (let k = 0; k < wide; k++) put("wgate", b + 3, z.line + S * (z.wide * (k + 0.5) / wide + 0.2), face, { col: ORANGE });
      if (jobs > 1 && (i + j) % 2) { put((i + j) % 4 === 1 ? "wroller" : "wdigger", h, mid, 0.1); put("wdirt", h + 20, mid, R() * 7, { s: 0.8 }); john(h - 14, z.edge - S * 0.9); z.sites.push({ ...at(z, h, mid), h: h - 8, crew: [] }); continue; }
      if (z.n > 1 && c - b > 110) {
        put("wdigger", h - 9, mid, 0.12 * S); put("wpipes", b + 22, mid + S * 1.4); put("wroller", c - 24, mid - S, 0.05); tower(h + 8, z.edge - S * 0.9); john(h + 17, z.edge - S * 0.9); put("wrebar", h + 24, mid); put("wdirt", h - 2, z.edge - S * 1.7, 1); put("wdirt", c - 40, mid + S, 2.2); put("wdirt", c - 36, mid + S * 1.5, 0.4, { s: 0.8 });
        for (let i = 0; i < 9; i++) put("wwall", b + 34 + i * 2.05, z.line + S * 0.95, 0, { col: i % 2 ? 0xe9e6dc : 0xff8c3a }); if ((i + j) % 4 === 0) put("wcrane", c - 58, mid + S, 0.4, { col: 0xc8451c });
        z.spots.push(["truck", c - 12, mid, 0], ["pickup", b + 12, z.edge - S * 1.4, 0.04]); crew(h, w * 0.7, [[0, 0], [2, 0.6], [1.6, -1], [-1.9, 0.9], [0.3, 1.9], [2.7, -0.4]]);
      } else {
        const l = c - b; tower(h + 11, z.edge - S * 0.9); put("wdirt", h - 5, mid + S * 0.3, 1, { s: 0.75 }); john(h + 15, z.edge - S * 0.8); put(l > 95 ? "wdigger" : "wroller", l > 95 ? h - 13 : c - 14, mid + S * 0.1, 0.03); put("wpipes", b + 11, mid + S * 0.2); z.spots.push(["pickup", c - 24, mid, 0]); crew(h, w * 0.7, [[0, 0], [1.9, 0.5], [1.4, -0.8], [2.8, 0.2]]);
      }
    }
    z.h = z.sites[0].h;
  }
  // one block's share of it. top is how high a road's surface gets drawn
  const here = (c, CH) => [q => Math.floor(q.x / CH) === c.i && Math.floor(q.y / CH) === c.j, list.filter(z => z.bb[0] < (c.i + 1) * CH + 9 && z.bb[2] > c.i * CH - 9 && z.bb[1] < (c.j + 1) * CH + 9 && z.bb[3] > c.j * CH - 9)];
  function place(c, CH, top) {
    const [mine, zs] = here(c, CH); for (const z of zs) {
      const T = top(z.r);
      for (const q of z.items) { if (!mine(q) || q.out && DIGGER.out(q)) continue; const h = q.z + T, p = { k: q.k, x: q.x, y: q.y, z: h, low: h, a: q.a, col: q.col, s: q.s, hit: 0, wk: 1, blink: q.blink, it: q }; c.props.push(p); if (q.lamp) c.lamps.push({ x: q.x - Math.sin(q.a) * -3, y: q.y - Math.cos(q.a) * 3, z: q.z + 6.4, wall: 30, lot: 1, rgb: [2.5, 2.5, 2.3] }); }
      for (const [t, u, off, turn] of z.spots) { const q = at(z, u, off); if (mine(q)) (c.autoSpots = c.autoSpots || []).unshift({ x: q.x, y: q.y, a: q.a + turn, t, own: 1, used: false, as: { z: q.z, color: "#e9e7e0" } }); }
    }
  }
  // the street's torn up: ground down first, then dirt where the hole is. quad draws a flat patch
  function pave(c, CH, top, quad) {
    const [mine, zs] = here(c, CH); for (const z of zs) {
      const T = top(z.r), S = z.side;
      const strip = (u0, u1, o0, o1, col, up) => { for (let u = u0; u < u1 - 0.01; u += 6) { const v = Math.min(u1, u + 6), m = at(z, (u + v) / 2, (o0 + o1) / 2); if (mine(m)) quad([[u, o0], [u, o1], [v, o1], [v, o0]].map(([a, b]) => { const q = at(z, a, b); return [q.x, q.z + T + up, q.y]; }), col); } };
      const i0 = z.line + S * (z.n ? 0.75 : 0.3), i1 = z.edge - S * 0.1; strip(z.b + (z.n ? 6 : 1), z.c - (z.n ? 5 : 1), i0, i1, [0.98, 0.93, 0.85], 0.036); for (const { h } of z.sites) { const w = z.n ? 1 : 0.45; strip(h - 7 * w, h + 4 * w, i0 + S * 0.25 * w, i1 - S * 0.25 * w, [0.6, 0.47, 0.34], 0.042); strip(h - 1.3 * w, h + 0.5, (i0 + i1) / 2 - 0.8 * w, (i0 + i1) / 2 + 0.8 * w, [0.05, 0.04, 0.035], 0.048); }
    }
  }

  // ---------------------------------------------------------------- the crew
  // one body, all different skin, and always the same guy in the same spot. some of them are the way he came.
  // the hard hat and buzz cut get made once, a piece at a time, right when you start playing. till then they're all him
  const TONE = [7, 0, 5, 8, 4, 6, 0, 7, 3, 8], tones = []; let warm = 0; const hand = (z, i) => { const k = TONE[Math.abs(Math.round(z.x * 3 + z.y * 7) + i) % TONE.length]; return k && (warm || i < 0) ? tones[k] || (tones[k] = LOOKS.read(LOOKS.code({ ...LOOKS.read(LOOKS.START), body: LOOKS.BODY.findIndex(b => b.n === "plant"), skin: k, dye: 0, hair: 1, hat: 2, hatc: 7 }))) : null; };
  let lookT = 0, lx = 0, ly = 0; const day = () => env.rain < 0.35;
  hooks.step.push(dt => {
    if ((lookT -= dt) > 0) return; lookT = 0.4; if (!warm && FOLK.on) warm = PARTS.ready(hand({ x: 0, y: 0 }, -10)) ? 1 : 0; const jump = Math.hypot(camX - lx, camY - ly) > 80; lx = camX; ly = camY;
    for (const o of list) for (const z of o.sites) {
      const m = Math.hypot(z.x - camX, z.y - camY); if (m > 260) { z.out = null; continue; } if (m > 190 || !day()) continue; const up = z.out || (z.out = []);
      z.crew.forEach((q, i) => { if (up[i] || !jump && m < 150 && !NPC.hiddenSpot(q.x, q.y, 3)) return; up[i] = 1; people.push(makePerson(q.x, q.y, { z: q.z, job: "stand", look: q.look, a: q.look, who: "plant", mk: hand(z, i), tall: 1, wide: 1, crew: q, dig: q.dig, speed: 1.4 + i * 0.1 })); });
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
  // a track: the belt goes around a big wheel on both ends, with ribs all the way around it and rollers along the bottom
  const track = (m, x, l, h, w) => {
    const r = h / 2, e = l / 2 - r, N = 5, o = [], at = u => { const c = Math.PI * r, L = 4 * e + 2 * c; u = ((u % 1) + 1) % 1 * L; if (u < 2 * e) return [h, -e + u, 0]; u -= 2 * e; if (u < c) { const a = u / r; return [r + Math.cos(a) * r, e + Math.sin(a) * r, a]; } u -= c; if (u < 2 * e) return [0, e - u, Math.PI]; u -= 2 * e; const a = Math.PI + u / r; return [r + Math.cos(a) * r, -e + Math.sin(a) * r, a]; };
    for (const k of [1, -1]) for (let i = 0; i <= N; i++) { const a = i / N * Math.PI + (k > 0 ? 0 : Math.PI); o.push([r + Math.cos(a) * r, k * e + Math.sin(a) * r]); }
    m.loft([-1, 1].map(k => o.map(([y, z]) => [x + k * w / 2, y, z])), P.rubber); const n = Math.round((4 * e + 2 * Math.PI * r) / 0.26);
    for (let i = 0; i < n; i++) { const [y, z, a] = at(i / n), c = Math.cos(a), d = Math.sin(a), q = (u, v) => [y + c * v - d * u, z + d * v + c * u]; m.loft([-1, 1].map(k => [[-0.045, -0.01], [0.045, -0.01], [0.03, 0.035], [-0.03, 0.035]].map(([u, v]) => { const g = q(u, v); return [x + k * w * 0.5, Math.max(0.005, g[0]), g[1]]; })), P.black); }
    const f = x + Math.sign(x) * w * 0.5; for (const k of [-1, 1]) { m.cyl(f, r, k * e, r * 0.72, 0.05, "x", STEEL, 12); m.cyl(f + Math.sign(x) * 0.03, r, k * e, r * 0.3, 0.05, "x", P.black, 8); } for (let i = 0; i < 4; i++) m.cyl(f, h * 0.2, -e + (i + 1) * e * 0.4, h * 0.13, 0.04, "x", STEEL, 8); m.box(f, h * 0.38, 0, 0.03, h * 0.26, e * 1.3, P.black);
  };
  // sheet metal with the top corners rolled over. x and z are the middle, `soft` is how round
  const hood = (m, x, y, z, w, h, l, t, soft = 0.14) => { const s = [[0, 0], [0, h - soft], [soft * 0.3, h - soft * 0.3], [soft, h]], ring = (e, k) => [...s.map(([a, b]) => [x - w / 2 + a + k, y + b - (b > 0 ? k : 0), e]), ...[...s].reverse().map(([a, b]) => [x + w / 2 - a - k, y + b - (b > 0 ? k : 0), e])]; m.loft([ring(z - l / 2, soft * 0.35), ring(z - l / 2 + soft * 0.5, 0), ring(z + l / 2 - soft * 0.5, 0), ring(z + l / 2, soft * 0.35)], t); };
  const BUILD = {
    wbarrel(m) { ring(m, 0, 0.09, 0.37, 0.35, P.black); lid(m, 0.09, 0.35, P.black); for (let i = 0; i < 4; i++) ring(m, 0.05 + i * 0.24, 0.29 + i * 0.24, 0.29 - i * 0.012, 0.28 - i * 0.012, i % 2 ? CREAM : OR); lid(m, 1.01, 0.24, OR); m.box(0, 1.01, 0, 0.2, 0.06, 0.05, P.black); },
    wgate(m) { for (const k of [-0.95, 0.95]) { m.box(k, 0, 0, 0.07, 1.6, 0.07, CREAM); m.box(k, 0, 0, 0.09, 0.07, 1.3, CREAM); } for (const y of [0.45, 0.9, 1.35]) { m.box(0, y, -0.05, 2.5, 0.22, 0.035, CREAM); for (let i = 0; i < 4; i++) { const x = -1.12 + i * 0.6, z = -0.072; m.quad([x, y, z], [x + 0.28, y, z], [x + 0.42, y + 0.22, z], [x + 0.14, y + 0.22, z], P.paint, [0, y, 1]); } } },
    wwall(m) { m.loft([-1, 1].map(z => [[-0.3, 0, z], [0.3, 0, z], [0.28, 0.2, z], [0.12, 0.45, z], [0.09, 0.95, z], [-0.09, 0.95, z], [-0.12, 0.45, z], [-0.28, 0.2, z]]), P.paint); },
    wsahead: m => diamond(m, ["ROAD", "WORK", "AHEAD"]), wsmiles: m => diamond(m, ["ROAD WORK", "NEXT", "409 MILES"], 0.15), wshole: m => diamond(m, ["THIS", "IS A", "HOLE"]), wsright: m => diamond(m, ["RIGHT", "LANES", "GONE"]), wsleft: m => diamond(m, ["LEFT", "LANE", "GONE"]), wsmaybe: m => diamond(m, ["DONE", "WHEN IT'S", "DONE"], 0.15),
    wsend(m) { for (const k of [-0.5, 0.5]) m.box(k, 0, 0.05, 0.05, 1.3, 0.05, STEEL); board(m, 1.2, 1.5, 0.95, OR); say(m, ["END WORK", "FOR NOW"], 1.68, -0.05, 0.2, P.black); },
    wboss(m) { for (const k of [-1.2, 1.2]) m.box(k, 0, 0.05, 0.1, 1.3, 0.1, P.wood); board(m, 1.2, 3.3, 1.7, GREEN); say(m, ["YOUR TAXES", "TAKING THEIR TIME", "TXDON'T"], 2.05, -0.05, 0.24, CREAM, 1.8); },
    wboard: words(["OPEN IN", "2030"]), wboard2: words(["NOT", "A TYPO"]), wdelay: words(["EXPECT", "DELAYS"]), wdelay2: words(["ALWAYS"]), wsoon: words(["ALMOST", "DONE"]), wsoon2: words(["LOL"]), warrowl: arrow(1)(1), warrowl2: arrow(0)(1), warrowr: arrow(1)(-1), warrowr2: arrow(0)(-1),
    wtower(m) { trailer(m, 1.6); m.box(0, 0.76, 0.1, 0.8, 0.5, 1.2, P.yellow); m.cyl(0, 3.6, -0.4, 0.06, 5.8, "y", STEEL, 6, 0.045); m.box(0, 6.3, -0.4, 1.5, 0.07, 0.07, STEEL); for (const k of [-0.55, 0.55]) for (const y of [6.38, 5.95]) { m.box(k, y, -0.45, 0.42, 0.32, 0.12, P.black); m.box(k, y + 0.03, -0.52, 0.36, 0.26, 0.02, P.head); } },
    wjohn(m) { m.box(0, 0, 0, 1.15, 2.1, 1.15, P.paint); m.box(0, 0.12, -0.585, 0.75, 1.75, 0.03, CREAM); m.box(0.27, 1, -0.61, 0.06, 0.12, 0.03, P.black); m.box(0, 2.1, 0, 1.2, 0.16, 1.2, CREAM, 0.82); m.cyl(0.42, 2.3, 0.42, 0.05, 0.4, "y", P.black, 6); },
    wpipes(m) { for (const [i, y] of [[-1, 0], [0, 0], [1, 0], [-0.5, 1], [0.5, 1]]) { const x = i * 0.64, h = 0.32 + y * 0.55; m.cyl(x, h, 0, 0.31, 4.4, "z", PIPE, 9, 0.31, P.black); } for (const z of [-1.4, 1.4]) m.box(0, 0, z, 2.3, 0.06, 0.12, P.wood); },
    wrebar(m) { for (let i = 0; i < 9; i++) m.box(-1.4 + i * 0.35, 0.1, 0, 0.03, 0.03, 5, CLAY); for (let i = 0; i < 12; i++) m.box(0, 0.13, -2.4 + i * 0.436, 3, 0.03, 0.03, CLAY); },
    wdirt(m) { const n = 11, f = (k, r, y) => { const a = k / n * TAU, q = r * (0.85 + 0.2 * Math.sin((k % n) * 2.4)); return [Math.cos(a) * q, y, Math.sin(a) * q * 1.25]; }; for (const [r0, y0, r1, y1, t] of [[1.6, 0, 1.15, 0.5, MUD], [1.15, 0.5, 0.5, 1.05, CLAY], [0.5, 1.05, 0, 1.22, CLAY]]) for (let i = 0; i < n; i++) m.quad(f(i, r0, y0), f(i + 1, r0, y0), f(i + 1, r1, y1), f(i, r1, y1), (i * 7 + (y0 * 10 | 0)) % 3 ? t : MUD, [0, -1, 0]); },
    wroller(m) { m.cyl(0, 0.68, -1.45, 0.68, 1.75, "x", STEEL, 16); for (const k of [-0.98, 0.98]) { m.box(k, 0.55, -1.35, 0.1, 0.28, 1.5, CAT); m.cyl(k * 0.72, 0.62, 1.3, 0.62, 0.42, "x", P.rubber, 12); } m.box(0, 0.6, -0.55, 2.05, 0.3, 0.14, CAT); m.box(0, 0.72, 1.25, 1.1, 0.95, 1.8, CAT, 0.9); m.box(0, 0.7, -0.05, 1.3, 0.3, 1, P.black); m.box(0, 1, 0.1, 0.5, 0.5, 0.45, P.black); for (const x of [-0.6, 0.6]) for (const z of [-0.45, 0.6]) m.box(x, 1, z, 0.06, 1.55, 0.06, P.black); m.box(0, 2.55, 0.08, 1.45, 0.08, 1.35, CAT); },
    wcrane(m) {
      for (const k of [-1.25, 1.25]) track(m, k, 4.8, 1, 0.7); m.box(0, 0.7, 0, 2, 0.4, 2.4, P.black); hood(m, 0, 1.1, 0.6, 2.7, 1.5, 3.6, P.paint, 0.2); m.box(0, 1.1, 2.7, 2.6, 1.2, 0.7, P.black); m.box(-0.9, 1.1, -1.7, 0.9, 1.7, 1.2, P.glass, 0.92); m.box(-0.9, 2.8, -1.7, 0.92, 0.08, 1.2, P.paint);
      const A = [0, 1.6, -1], B = [0, 16.5, -6.5], S = (t, i, j) => { const w = 0.45 * Math.min(1, Math.min(t, 1 - t) * 8 + 0.3); return [i * w, lerp(A[1], B[1], t) + j * w * 0.35, lerp(A[2], B[2], t) + j * w * 0.94]; }, rod = (a, b) => { const w = 0.045; m.quad([a[0] - w, a[1], a[2]], [a[0] + w, a[1], a[2]], [b[0] + w, b[1], b[2]], [b[0] - w, b[1], b[2]], P.paint, [0, a[1], 99]); m.quad([a[0], a[1], a[2] - w], [a[0], a[1], a[2] + w], [b[0], b[1], b[2] + w], [b[0], b[1], b[2] - w], P.paint, [a[0] > 0 ? -9 : 9, a[1], a[2]]); };
      const n = 14; for (let q = 0; q < n; q++) { const t = q / n, u = (q + 1) / n; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) rod(S(t, i, j), S(u, i, j)); const k = q % 2 ? 1 : -1; rod(S(t, -k, -1), S(u, k, -1)); rod(S(t, -1, -k), S(u, -1, k)); rod(S(t, 1, k), S(u, 1, -k)); } m.box(0, 5.2, -6.6, 0.05, 11.2, 0.05, P.black); m.box(0, 4.6, -6.6, 0.35, 0.6, 0.3, P.yellow);
    },
  };
  Object.assign(window.YARD_BUILD || {}, BUILD);
  return { TOOLS: { C, STEEL, CAT, beam, track, hood }, ZONES: list, KINDS: Object.keys(BUILD), MANY: "wbarrel", open, cuts, along, at, place, pave, work };
})();
