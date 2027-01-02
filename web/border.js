// the quarantine. ryan: "at the west and east end of i10 there should be signs like HOUSTON/LOUISIANA IS CLOSED DUE TO ACTIVE QUARANTINE", a tall chain link fence with barbwire
// around all of southeast texas, and "maybe some soldiers posted up on towers lol". nobody says what it's for. that's the joke, so don't ever say.
// nobody can see any of it from downtown, so main.js gets this file once the title's up. ask for window.BORDER?. from anywhere else.
// the fence is EDGE, corner to corner. every panel is its own loose(), so it breaks where you hit it. GATES are the two ends of i-10, and the towers are spaced out by themselves.
"use strict";
window.BORDER = (() => {
  // where the fence goes. everything in the game has to be inside of it, tools/bordercheck.js makes sure. a gate's in the middle of its side, so those two sides don't move
  const EDGE = [[-3481, 3624], [-3348, 3800], [-3180, 3930], [-1780, 3930], [-1740, 3570], [-620, 3480], [690, 3440], [740, 3880], [2200, 3880], [2960, 2100], [2990, 300], [3000, -560], [3446.5, -816], [3365, -1020], [2990, -1260], [3230, -1950], [3230, -2330], [2860, -2720], [2380, -2720], [1700, -3060], [-1500, -3060], [-1930, -3300], [-1930, -4240], [-1830, -4420], [-1830, -5770], [-3310, -5770], [-3310, -4300], [-3180, -4240], [-3180, -3160], [-3310, -3010], [-4240, -3010], [-4240, -2100], [-4780, -480], [-4720, 1440], [-3700, 1560]];
  const GATES = [{ side: 0, name: "houston (closed)", who: "HOUSTON", more: "TRAFFIC WAS BAD ANYWAY", pin: [-3378, 3684] }, { side: 12, name: "louisiana (closed)", who: "LOUISIANA", more: "YES. THE CASINOS TOO", pin: [3363, -901] }];
  const CH = 250, PANEL = 10, TALL = 5, HALF = 15, EVERY = 420, FLOOR = 7.6, ck = (x, y) => Math.floor(x / CH) + "," + Math.floor(y / CH), UP = [0, 1, 0];
  const GREEN = [0.13, 0.17, 0.08], WOOD = [0.3, 0.21, 0.12], TIN = [0.42, 0.44, 0.45], POST = [0.5, 0.52, 0.54], WIRE = [0.62, 0.64, 0.66], INK = [0.03, 0.03, 0.035], WHITE = [0.92, 0.91, 0.86], RED = [0.62, 0.03, 0.02], YELLOW = [0.9, 0.58, 0.03], CRETE = [0.6, 0.58, 0.54], SAND = [0.56, 0.47, 0.32], TAR = [0.72, 0.67, 0.58];
  const flat = EDGE.flat(), inside = (x, y) => inPoly(x, y, flat);

  // ---------------------------------------------------------------- where everything goes. u runs along the fence, n points in at town
  const by = new Map(), put = (k, o) => { const id = ck(o.x, o.y); if (!by.has(id)) by.set(id, []); by.get(id).push({ k, ...o }); }, towers = [];
  const frame = (x, y, u, way) => { const n = way || (inside(x - u[1] * 3, y + u[0] * 3) ? [-u[1], u[0]] : [u[1], -u[0]]); return { x, y, u, n, at: (a, b) => ({ x: x + u[0] * a + n[0] * b, y: y + u[1] * a + n[1] * b }) }; };
  { let run = EVERY / 2, num = 0; EDGE.forEach(([x, y], i) => {
    const [X, Y] = EDGE[(i + 1) % EDGE.length], L = Math.hypot(X - x, Y - y), u = [(X - x) / L, (Y - y) / L], gate = GATES.find(g => g.side === i), cut = (a, b) => { const n = Math.max(1, Math.round((b - a) / PANEL)), w = (b - a) / n; for (let k = 0; k < n; k++) { const m = a + (k + 0.5) * w, f = frame(x + u[0] * m, y + u[1] * m, u); if (!inWater(f.x, f.y)) put("panel", { f, x: f.x, y: f.y, w, say: num++ % 7 === 3 ? num : 0 }); } };
    if (gate) { Object.assign(gate, frame(x + u[0] * L / 2, y + u[1] * L / 2, u)); gate.f = frame(gate.x, gate.y, u); put("gate", { g: gate, x: gate.x, y: gate.y }); cut(0, L / 2 - HALF); cut(L / 2 + HALF, L); for (const e of [-1, 1]) { const q = gate.at(e * (HALF + 7), 5.5); towers.push({ ...frame(q.x, q.y, u, gate.n), gate }); } run = EVERY / 2 - L / 2; return; }
    cut(0, L); for (run += L; run > EVERY; run -= EVERY) { const m = L - run + EVERY; if (m < 12 || m > L - 12) continue; const p = frame(x + u[0] * m, y + u[1] * m, u), q = p.at(0, 5.5); if (inWater(q.x, q.y) || GATES.some(g => g.x && Math.hypot(g.x - q.x, g.y - q.y) < 200)) continue; towers.push(frame(q.x, q.y, u, p.n)); }
  }); }
  towers.forEach((t, i) => { t.id = i; put("tower", { t, x: t.x, y: t.y }); });
  // the last thing they tell you before you get there. how far back down i-10
  const AHEAD = []; for (const g of GATES) for (const r of MAP.roads) { const e = r.p.slice(-2); if (r.c !== 0 || Math.hypot(e[0] - g.x, e[1] - g.y) > 260) continue; let d = 0, i = r.p.length - 2, far = 0; for (const back of [170, 600, 700, 800, 900, 1000, 1100, 1200]) { if (far) break; while (i > 1) { const l = Math.hypot(r.p[i] - r.p[i - 2], r.p[i + 1] - r.p[i - 1]); if (d + l >= back) break; d += l; i -= 2; } if (i < 2) break; const a = [r.p[i] - r.p[i - 2], r.p[i + 1] - r.p[i - 1]], l = Math.hypot(...a), u = [-a[1] / l, a[0] / l], x = r.p[i] + u[0] * 14, y = r.p[i + 1] + u[1] * 14; if (query(x - 5, y - 5, x + 5, y + 5, "segs").some(s => segDist2(x, y, s.ax, s.ay, s.bx, s.by) < (s.r.w / 2 + 4) ** 2) || (nearestRoad(r.p[i], r.p[i + 1], 6, false, 6)?.s.az || 0) > 0.3) continue; if (back > 400) far = 1; const f = { x, y, u, n: [-a[0] / l, -a[1] / l] }; f.at = (p, q) => ({ x: x + f.u[0] * p + f.n[0] * q, y: y + f.u[1] * p + f.n[1] * q }); AHEAD.push(f); put("ahead", { f, g, back, x, y }); } }

  // ---------------------------------------------------------------- the fence itself. chain link and razor wire are two tiny pictures, so from far off they thin out and don't sparkle
  // the chain link's made in world.js, plumber's crack supply has some too
  const M = WORLD.mats; M.razor = patch(new THREE.MeshStandardMaterial({ map: TEX.wire(128, 64, (x, y) => { let k = 0; for (let i = -2; i < 6; i++) { const dx = (x - i * 32) / 34, dy = (y - 32) / 27, r = Math.hypot(dx, dy); k = Math.max(k, 1.7 - Math.abs(r - 1) * 24 + (Math.cos(Math.atan2(dy, dx) * 14) > 0.75 ? 0.9 : 0)); } return k; }), vertexColors: true, roughness: 0.55, metalness: 0.2, transparent: true, depthWrite: false, side: THREE.DoubleSide }), {});
  const SAYS = ["KEEP IN", "DAY 409", "WE MEAN IT", "GO HOME"];

  function panel({ f, w, say }, { loose, bucket }) {
    const a = Math.atan2(f.u[1], f.u[0]); loose("qfence", f.x, f.y, a, w / 2, 0.12, TALL + 0.8, () => {
      const S = CROWBAR.shaper(bucket("kit"), f.at, f.u, f.n), P = (u, h, n, s, t) => { const q = f.at(u, n); return [q.x, h, q.y, s, t]; }, N = [f.n[0], 0, f.n[1]], c = bucket("chain"), z = bucket("razor"), e = w / 2;
      for (const u of [-e, 0]) { S.limb([u, 0, 0], [u, TALL, 0], 0.07, 0.07, POST, 6); for (const k of [-1, 1]) S.limb([u, TALL, 0], [u, TALL + 0.55, k * 0.45], 0.035, 0.03, POST, 4); }
      for (const h of [0.12, TALL * 0.5, TALL]) S.limb([-e, h, 0], [e, h, 0], 0.035, 0.035, POST, 4); for (const k of [-1, 1]) for (const q of [0.5, 1]) S.limb([-e, TALL + 0.55 * q, k * 0.45 * q], [e, TALL + 0.55 * q, k * 0.45 * q], 0.013, 0.013, WIRE, 3);
      const g = 0.22; c.quad(P(-e, 0.1, 0, 0, 0), P(e, 0.1, 0, w / g, 0), P(e, TALL, 0, w / g, TALL / g), P(-e, TALL, 0, 0, TALL / g), N, WIRE);
      // the coil's flat both ways, one standing up and one lying down, so there's something to see from straight over it too
      const r = 0.42, y = TALL + 0.5; z.quad(P(-e, y - r, 0, 0, 0), P(e, y - r, 0, w / 1.6, 0), P(e, y + r, 0, w / 1.6, 1), P(-e, y + r, 0, 0, 1), N, WIRE); z.quad(P(-e, y, -r, 0, 0), P(e, y, -r, w / 1.6, 0), P(e, y, r, w / 1.6, 1), P(-e, y, r, 0, 1), UP, WIRE);
      if (say) { const t = SAYS[say % SAYS.length], k = bucket("kit"), W = 1.1, m = -e / 2; const q = (x0, x1, y0, y1, n, col) => k.quad(P(x0, y0, n, 0.125, 0.875), P(x1, y0, n, 0.125, 0.875), P(x1, y1, n, 0.125, 0.875), P(x0, y1, n, 0.125, 0.875), n > 0 ? N : N.map(v => -v), col); q(m - W, m + W, 1.55, 2.55, 0.1, WHITE); q(m - W, m + W, 1.55, 2.55, -0.1, TIN); word(k, f, t, m, 2.05, 0.11, 1.9, 0.6, RED); }
    }, { keep: 0.8, hard: 5, col: WIRE, away: (x, y) => { broke(f); return [x, y]; } });
  }
  // words standing up, facing town. m and h are the middle, wide and tall are the most room it gets
  function word(b, f, t, m, h, n, wide, tall, col, w = 0.5) { const s = Math.min(wide / LETTERING.wide(t), tall / 6), k = Math.sign(f.u[1] * f.n[0] - f.u[0] * f.n[1]); LETTERING.write(b, t, (x, y) => { const q = f.at(m - x * s * k, n); return [q.x, h + y * s, q.y]; }, [f.n[0], 0, f.n[1]], col, w); }
  const blocks = (f, box) => (u, n, h, w, t, d, col) => { const q = f.at(u, n); box(q.x, h, q.y, w, t, d, Math.atan2(f.u[1], f.u[0]), "kit", col); };

  // ---------------------------------------------------------------- a tower. four legs, sandbags, a tin roof and one guy
  function tower({ t: f }, { loose, box, bucket }) {
    const LEG = 1.75, legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; loose("guardtower", f.x, f.y, Math.atan2(f.u[1], f.u[0]), 2.1, 2.1, FLOOR + 3.4, () => {
      const B = blocks(f, box), { limb } = CROWBAR.shaper(bucket("kit"), f.at, f.u, f.n), F = FLOOR, foot = LEG + 0.35, at = (i, h) => { const r = lerp(foot, LEG - 0.15, h / F), [a, b] = legs[i % 4]; return [a * r, h, b * r]; };
      for (let i = 0; i < 4; i++) { limb(at(i, 0), at(i, F), 0.15, 0.13, WOOD, 6); for (const [a, b] of [[0.3, F / 2], [F / 2, F - 0.2]]) { limb(at(i, a), at(i + 1, b), 0.06, 0.06, WOOD, 4); limb(at(i + 1, a), at(i, b), 0.06, 0.06, WOOD, 4); } limb(at(i, F / 2), at(i + 1, F / 2), 0.07, 0.07, WOOD, 4); const [a, b] = legs[i]; limb([a * 1.7, F, b * 1.7], [a * 1.7, F + 2.7, b * 1.7], 0.07, 0.07, WOOD, 5); }
      B(0, 0, F - 0.2, 4, 0.2, 4, WOOD); for (const e of [-1, 1]) { for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const s = (i - 2) * 0.76 + (j % 2 ? 0.18 : -0.18), k = 0.9 + (i * 7 + j * 3) % 5 * 0.045, c = SAND.map(v => v * k), h = F + 0.12 + j * 0.2; for (const [a, b] of [[-0.35, -0.2], [-0.2, 0.2], [0.2, 0.35]]) { const r0 = a < -0.3 ? 0.08 : 0.15, r1 = b > 0.3 ? 0.08 : 0.15; limb([s + a, h, e * 1.8], [s + b, h, e * 1.8], r0, r1, c, 6); limb([e * 1.8, h, s + a], [e * 1.8, h, s + b], r0, r1, c, 6); } } }
      for (const e of [-1, 1]) { const P = (u, h, n) => { const q = f.at(u, n); return [q.x, h, q.y, 0.125, 0.875]; }, k = bucket("kit"), lo = F + 2.55, hi = F + 3.3, N = [f.n[0] * e * 0.3, 0.95, f.n[1] * e * 0.3]; k.quad(P(-2.4, lo, e * 2.4), P(2.4, lo, e * 2.4), P(2.4, hi, 0), P(-2.4, hi, 0), N, TIN); k.quad(P(-2.4, lo - 0.05, e * 2.4), P(2.4, lo - 0.05, e * 2.4), P(2.4, hi - 0.05, 0), P(-2.4, hi - 0.05, 0), N.map(v => -v), TIN.map(v => v * 0.5)); }
      for (const u of [-0.25, 0.25]) limb([u, 0, 2.5], [u, F + 0.6, 2.1], 0.035, 0.035, TIN, 4); for (let h = 0.4; h < F; h += 0.42) limb([-0.25, h, 2.5 - h * 0.048], [0.25, h, 2.5 - h * 0.048], 0.022, 0.022, TIN, 4);      // how he gets up there
      limb([1.35, F + 0.95, 1.95], [1.35, F + 1.35, 1.95], 0.05, 0.05, INK, 5); limb([1.35, F + 1.5, 1.8], [1.35, F + 1.42, 2.25], 0.2, 0.27, INK, 12); limb([1.35, F + 1.42, 2.25], [1.35, F + 1.417, 2.27], 0.24, 0.24, WHITE, 12);
      limb([-1.7, F + 2.2, 1.7], [-1.7, F + 2.2, 1.95], 0.06, 0.08, GREEN, 6); limb([-1.7, F + 2.2, 1.95], [-1.7, F + 2.2, 2.4], 0.08, 0.26, GREEN, 10);      // the speaker he yells through
    }, { keep: 0.4, hard: 9, col: WOOD, legs: legs.map(([a, b]) => [a * (LEG + 0.35), b * (LEG + 0.35), 0.17, 0.17]), away: (x, y) => { fell(f); return [x, y]; } });
  }

  // ---------------------------------------------------------------- the end of i-10
  function board(f, n, w, y0, h, rows, B, k) {      // rows are [words, how tall, ink, what's behind it]. it's thick
    B(0, n, y0, w, h, 0.3, WHITE); B(0, n - 0.02, y0 - 0.15, w + 0.3, h + 0.3, 0.24, INK); const all = rows.reduce((s, r) => s + r[1], 0); let y = y0 + h; for (const [t, tall, ink, back] of rows) { const H = h * tall / all; if (back) B(0, n + 0.02, y - H, w - 0.3, H, 0.3, back); word(k, f, t, 0, y - H / 2, n + (back ? 0.2 : 0.18), w * 0.92, H * 0.68, ink, 0.55); y -= H; }
  }
  function gate({ g }, { loose, box, bucket }) {
    const f = g.f, B = blocks(f, box), k = bucket("kit"), { limb } = CROWBAR.shaper(k, f.at, f.u, f.n), A = Math.atan2(f.u[1], f.u[0]), P = (u, h, n, s = 0.125, t = 0.875) => { const q = f.at(u, n); return [q.x, h, q.y, s, t]; }, N = [f.n[0], 0, f.n[1]], fall = (kind, u, n, hw, hl, ht, draw, o) => { const q = f.at(u, n); loose(kind, q.x, q.y, A, hw, hl, ht, draw, o); };
    // the road keeps going for a ways. you don't
    { const b = bucket("concrete"), E = HALF - 1; for (let n = 24; n > -112; n -= 8) { const c = TAR.map(v => v * (0.94 + (n * 7 & 7) * 0.015)); b.quad(P(-E, 0.05, n, -E / 11, n / 11), P(E, 0.05, n, E / 11, n / 11), P(E, 0.05, n - 7.9, E / 11, (n - 7.9) / 11), P(-E, 0.05, n - 7.9, -E / 11, (n - 7.9) / 11), UP, c); }
      // painted on the ground for anybody looking straight down
      const s = 22 / LETTERING.wide(g.who), q = Math.sign(f.u[1] * f.n[0] - f.u[0] * f.n[1]), lay = (t, n, s) => LETTERING.write(k, t, (x, y) => { const p = f.at(-x * s * q, n - y * s); return [p.x, 0.09, p.y]; }, UP, WHITE, 0.6); lay(g.who, -14, s); lay("CLOSED", -14 - s * 3 - 7, 22 / LETTERING.wide("CLOSED")); }
    // two big gates, chained, and a bar across for good luck
    for (const e of [-1, 1]) fall("qgate", e * HALF / 2, 0, HALF / 2, 0.12, TALL + 0.8, () => {
      const c = bucket("chain"), z = bucket("razor"), a = e > 0 ? 0.15 : -HALF, b = e > 0 ? HALF : -0.15, W = b - a; for (const u of [a, (a + b) / 2, b]) limb([u, 0.15, 0], [u, TALL, 0], 0.09, 0.09, POST, 6); for (const h of [0.2, TALL / 2, TALL]) limb([a, h, 0], [b, h, 0], 0.07, 0.07, POST, 5); limb([a, 0.2, 0], [b, TALL, 0], 0.045, 0.045, POST, 4);
      c.quad(P(a, 0.1, 0, 0, 0), P(b, 0.1, 0, W / 0.22, 0), P(b, TALL, 0, W / 0.22, TALL / 0.22), P(a, TALL, 0, 0, TALL / 0.22), N, WIRE); const y = TALL + 0.4; z.quad(P(a, y - 0.42, 0, 0, 0), P(b, y - 0.42, 0, W / 1.6, 0), P(b, y + 0.42, 0, W / 1.6, 1), P(a, y + 0.42, 0, 0, 1), N, WIRE); z.quad(P(a, y, -0.42, 0, 0), P(b, y, -0.42, W / 1.6, 0), P(b, y, 0.42, W / 1.6, 1), P(a, y, 0.42, 0, 1), UP, WIRE);
      const m = (a + b) / 2; B(m, 0.12, 1.7, 5, 1.7, 0.06, RED); word(k, f, "NOPE", m, 2.55, 0.17, 4.4, 1.15, WHITE, 0.6);
      if (e > 0) for (let i = 0; i < 9; i++) limb([-0.2 + i * 0.05, 2.3 + (i % 2) * 0.1 - i * 0.02, 0.14], [-0.15 + i * 0.05, 2.36 - (i % 2) * 0.1 - i * 0.02, 0.16], 0.03, 0.03, YELLOW, 4);
    }, { keep: 0.7, hard: 8, col: POST, away: (x, y) => { broke(f); return [x, y]; } });
    // the sign, up over all of it
    fall("qsign", 0, -5, HALF + 1, 0.5, 17.5, () => { for (const u of [-HALF - 0.5, HALF + 0.5]) for (const n of [-5.9, -5.1]) limb([u, 0, n], [u, 16.4, n], 0.22, 0.2, TIN, 7); for (const u of [-HALF - 0.5, HALF + 0.5]) for (let h = 0.6; h < 15; h += 1.6) limb([u, h, -5.9], [u, h + 1.6, -5.1], 0.07, 0.07, TIN, 4); for (const u of [-10, 0, 10]) for (const h of [6.8, 17]) limb([u, h, -5], [u, h, -2.4], 0.05, 0.05, TIN, 4); for (const h of [7.6, 15.6]) limb([-HALF - 0.5, h, -5.5], [HALF + 0.5, h, -5.5], 0.16, 0.16, TIN, 6);
      board(f, -4.7, 30, 7, 9.8, [[g.who + " IS", 2.4, INK], ["CLOSED", 3.7, WHITE, RED], ["DUE TO ACTIVE QUARANTINE", 1.7, INK], [g.more, 1.1, INK, YELLOW]], B, k);
      const back = frame(f.x, f.y, f.u.map(v => -v), f.n.map(v => -v)); for (const [t, y, tall, ink] of [["BOOMONT IS", 14.6, 1.9, INK], ["OPEN", 11.7, 3.1, [0.03, 0.3, 0.1]], ["SORRY", 8.4, 1.2, INK]]) word(k, back, t, 0, y, 4.9, 27, tall, ink, 0.55); }, { keep: 0.3, hard: 12, col: WHITE, legs: [-1, 1].map(e => [e * (HALF + 0.5), 0, 0.3, 0.6]) });
    // concrete walls in front of it, not lined up very good
    for (let i = 0; i < 7; i++) { const u = (i - 3) * 3.9, n = 7.5 + (i * 5 % 3) * 0.35, w = 1.75; fall("qwall", u, n, w, 0.32, 1, () => { B(u, n, 0, w * 2, 0.28, 0.64, CRETE); B(u, n, 0.28, w * 2, 0.72, 0.3, CRETE); for (let j = 0; j < 4; j++) B(u - 1.3 + j * 0.87, n, 0.42, 0.42, 0.4, 0.33, j % 2 ? WHITE : RED); }, { keep: 0.55, hard: 7, col: CRETE }); }
    // where the paperwork gets done
    fall("qshack", -HALF - 1.5, 13, 1.5, 1.5, 3, () => { const u = -HALF - 1.5; B(u, 13, 0, 3, 1.1, 3, GREEN); for (const [a, b] of [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]]) B(u + a, 13 + b, 1.1, 0.2, 1.3, 0.2, GREEN); B(u, 13, 1.12, 2.7, 1.25, 2.7, [0.04, 0.06, 0.07]); B(u, 13, 2.4, 3.6, 0.18, 3.6, TIN); B(u, 14.65, 2.6, 5.4, 1.7, 0.1, YELLOW); word(k, f, "DAYS SINCE ANYBODY LEFT", u, 3.95, 14.72, 5, 0.4, INK); word(k, f, "409", u, 3.2, 14.72, 4, 0.9, RED, 0.6); }, { keep: 0.5, hard: 6, col: GREEN });
    // two tents off to the side, and what they ran out of room for
    for (const [u, n] of [[HALF + 16, 8], [HALF + 25, 8]]) fall("qtent", u, n, 3.5, 2.6, 3, () => { const b = bucket("kit"), hi = 3, lo = 1.3; for (const e of [-1, 1]) { b.quad(P(u - 3.5, lo, n + e * 2.6), P(u + 3.5, lo, n + e * 2.6), P(u + 3.5, hi, n), P(u - 3.5, hi, n), [f.n[0] * e * 0.55, 0.83, f.n[1] * e * 0.55], GREEN); b.quad(P(u - 3.5, 0, n + e * 2.6), P(u + 3.5, 0, n + e * 2.6), P(u + 3.5, lo, n + e * 2.6), P(u - 3.5, lo, n + e * 2.6), [f.n[0] * e, 0, f.n[1] * e], GREEN.map(v => v * 0.85));
      const w = [f.u[0] * e, 0, f.u[1] * e], x = u + e * 3.5, c = GREEN.map(v => v * 0.7); b.quad(P(x, 0, n - 2.6), P(x, 0, n + 2.6), P(x, lo, n + 2.6), P(x, lo, n - 2.6), w, c); b.tri(P(x, lo, n - 2.6), P(x, lo, n + 2.6), P(x, hi, n), w, c); } }, { keep: 0.75, hard: 3, col: GREEN });
    for (const [u, n] of [[HALF + 17, 12.5], [HALF + 18.7, 12.7], [HALF + 15.3, 13]]) fall("qcrate", u, n, 0.6, 0.6, 1.4, () => { for (const y of u === HALF + 17 ? [0, 0.7] : [0]) { B(u, n, y, 1.15, 0.66, 1.15, WOOD); B(u, n, y + 0.2, 1.18, 0.22, 1.18, GREEN); } }, { keep: 0.9, hard: 2, col: WOOD });
  }
  function ahead({ f, g, back }, { loose, box, bucket }) {
    loose("bigsign", f.x, f.y, Math.atan2(f.u[1], f.u[0]), 3.6, 0.15, 6.6, () => { const B = blocks(f, box), k = bucket("kit"); for (const u of [-2.4, 2.4]) B(u, -0.25, 0, 0.25, 6.4, 0.25, TIN); B(0, 0, 2.6, 8, 3.9, 0.12, YELLOW); B(0, -0.02, 2.45, 8.25, 4.2, 0.1, INK); word(k, f, g.who, 0, 5.6, 0.09, 7.2, 1.05, INK, 0.55); word(k, f, "CLOSED AHEAD", 0, 4.4, 0.09, 7.2, 0.85, RED, 0.6); word(k, f, back > 400 ? "YOU CAN STILL TURN AROUND" : "TOLD YOU", 0, 3.3, 0.09, 7.2, 0.62, INK); }, { keep: 0.65, hard: 4, col: YELLOW, legs: [[-2.4, 0, 0.15, 0.15], [2.4, 0, 0.15, 0.15]] });
  }
  const DRAW = { panel, tower, gate, ahead };
  function raise(c, tools) { for (const o of by.get(c.i + "," + c.j) || []) DRAW[o.k](o, tools); window.ROAM?.raise(c, tools); }

  // ---------------------------------------------------------------- what grows there. nobody lets trees get close to a fence like that, and the end of the road's all cleared off
  const off = (x, y, r = 9) => { for (let i = 0; i < EDGE.length; i++) { const [a, b] = EDGE[i], [d, e] = EDGE[(i + 1) % EDGE.length]; if (segDist2(x, y, a, b, d, e) < r * r) return true; } for (const g of GATES) { const dx = x - g.x, dy = y - g.y, u = dx * g.u[0] + dy * g.u[1], n = dx * g.n[0] + dy * g.n[1]; if (Math.abs(u) < 46 && n > -8 && n < 80 || Math.abs(u) < HALF + 3 && n > -124 && n < 20) return true; } return !!window.ROAM?.gap(x, y); };
  const busy = new Set(); for (const [k, l] of by) for (const o of l) for (const a of [-12, 0, 12]) for (const b of [-12, 0, 12]) busy.add(ck(o.x + a, o.y + b)); for (const g of GATES) for (let u = -40; u <= 40; u += 40) for (let n = -130; n <= 90; n += 40) { const p = g.at(u, n); busy.add(ck(p.x, p.y)); }
  function place(c) {
    if (!busy.has(c.k ?? c.i + "," + c.j)) return; c.trees = c.trees.filter(t => !off(t.x, t.y)); const mine = p => ck(p.x, p.y) === c.i + "," + c.j, lamp = (p, z, wall, rgb) => { if (mine(p)) c.lamps.push({ ...p, z, wall, lot: 1, rgb }); };
    for (const g of GATES) { for (const u of [-10, 0, 10]) for (const z of [6.7, 17.2]) lamp(g.at(u, -2.5), z, 30, [9, 8.5, 7.7]); lamp(g.at(-HALF - 1.5, 16), 2.4, 12, [2.4, 2.1, 1.6]); }
  }

  // ---------------------------------------------------------------- the soldiers. bored, polite, and nobody told them anything either. there's one up there when you're close enough to see him
  const S = GAME.S, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), REACH = 230, quiet = () => DEMO.on || STRESS.on || S.state !== "play" || S.dead || S.busted || MISSIONS.cur;
  const HI = ["\"turn around, please.\"", "\"nobody gets out. i've been trying.\"", "\"they didn't tell us what it's for either.\"", "\"it was supposed to be two weeks.\"", "\"you got any tacos on you?\"", "\"i'm from nebraska. is it always like this?\"", "\"sir. ma'am. truck. that's far enough.\"", "\"we're not keeping you in. we're keeping you here.\""],
    EXIT = { HOUSTON: ["\"houston's closed. try dallas. that's closed too.\"", "\"if it helps, you'd still be in katy.\""], LOUISIANA: ["\"louisiana's closed. no, we can't get you a daiquiri.\"", "\"lake charles will be there when we're done. probably.\""] }, BUST = ["\"HEY. that fence was brand new.\"", "\"uh. sarge? they just drove through it.\"", "\"that's coming out of somebody's check.\"", "\"you can't... okay. you can.\""], OUT = ["you got out. it's just more trees.", "you're outside. nobody's ever made it this far, mostly because there's nothing here."], DOWN = ["\"i was up there.\"", "\"that's the third one this month.\""];
  const BACK = ["\"uh. sarge? they broke back in.\"", "\"who breaks INTO boomont?\"", "\"we would've opened it.\""];      // that's not a crime. nobody's ever thought to make it one
  let think = 0, n = Math.floor(Math.random() * 99), hush = 0, told = -1e9, clock = 0, gone = 0; const say = l => { if (!quiet() && !POPS.few() && HUD.chat(l[n % l.length], 3.6) !== false) { n++; hush = 14; return true; } return false; };
  function hire(t) {
    const r = k => Math.floor(Math.random() * k), mk = LOOKS.read(LOOKS.code({ ...LOOKS.read(LOOKS.START), body: 3, build: 2 + r(2), skin: r(10), hair: 0, dye: r(3), eyes: r(3) ? 0 : 3, face: r(4) ? 0 : 3, hat: 2, hatc: 8, shirt: 17, pants: 17, top: 0 }));
    return makePerson(t.x, t.y, { mk, who: mk.who, shirt: "#8a7a55", pants: "#8a7a55", hair: "#3c4429", cap: 0, hp: 60, tall: 1, wide: 1, gun: "smg", z: FLOOR, a: Math.atan2(t.n[0], -t.n[1]), guard: t, speed: 0 });
  }
  const drop = t => { const i = people.indexOf(t.who); if (i >= 0) people.splice(i, 1); t.who = null; };
  // somebody ran into the fence. it only counts if it was you
  function broke(f) { if (D(f, car) > 14 || quiet()) return; if (clock - told < 45) return; told = clock; hush = 0; if (gone || window.ROAM?.deep) { say(BACK); return; } if (towers.some(t => !t.down && D(t, f) < 260)) { say(BUST); GAME.crime(1.1); } }
  function fell(t) { t.down = 1; if (t.who && !t.who.down) t.who.fall = 0.01; if (D(t, car) < 14 && !quiet()) { hush = 0; say(DOWN); GAME.crime(1.1); } }
  hooks.step.push(dt => {
    clock += dt; hush -= dt; for (const t of towers) {
      const p = t.who; if (!p) continue; if (p.fall && p.z > 0) { p.fall += 9 * dt; p.z = Math.max(0, p.z - p.fall * dt); if (!p.z) p.gun = 0; }      // he rides it down and he's fine
      if (p.down) continue; const d = D(p, car), want = d < 60 ? Math.atan2(car.x - p.x, -(car.y - p.y)) : Math.atan2(t.n[0], -t.n[1]) + Math.sin(clock * 0.23 + t.id) * 1.1; p.a += angDiff(want, p.a) * Math.min(1, dt * 3); p.pose = S.stars && d < 40 && p.z > 1 ? 1 : 0;
    }
    if ((think -= dt) > 0) return; think = 0.4; if (DEMO.on || STRESS.on) return; let near = null, best = 42;
    for (const t of towers) { const d = D(t, car); if (t.who && !people.includes(t.who)) t.who = null; if (t.who) { if (d > REACH + 50) { drop(t); t.off = 0; } } else if (d < REACH && !t.off && !t.down) { t.who = hire(t); people.push(t.who); } if (t.who && t.who.down) t.off = 1; if (d < best && t.who && !t.who.down && !t.down) { best = d; near = t; } }
    if (near && hush <= 0 && !S.stars && !gone) say(near.gate && n % 2 ? EXIT[near.gate.who] : HI); const out = !inside(car.x, car.y) && off(car.x, car.y, 25) === false; if (out && !gone) { hush = 0; gone = say(OUT) ? 1 : 0; } else if (!out && inside(car.x, car.y)) gone = 0;
  });
  // after dark they shine a light around. it finds you, eventually
  hooks.frame.push((dt, night) => { if (night < 0.05) return; for (const t of towers) { if (t.down || D(t, car) > REACH) continue; const d = D(t, car), a = clock * 0.35 + t.id * 1.7, mark = d < 38 ? { x: car.x, y: car.y } : t.at(Math.sin(a) * 26, 17 + Math.cos(a * 1.3) * 9), q = t.at(1.35, 2.1), k = night; t.spot = t.spot || mark; const s = Math.min(1, dt * 1.6); t.spot = { x: lerp(t.spot.x, mark.x, s), y: lerp(t.spot.y, mark.y, s) }; R3.light(t.spot.x, t.spot.y, 9, 2.2 * k, 2.2 * k, 2 * k); R3.glow(q.x, q.y, FLOOR + 1.45, 1.5, 2.6 * k, 2.6 * k, 2.3 * k); } });

  // ---------------------------------------------------------------- on the maps: a dashed red line, and the two gates are places you can go
  function trace(g, X, Y, d) { g.save(); g.lineJoin = "round"; g.strokeStyle = "#e0402c"; g.lineWidth = 2.6 * d; g.setLineDash([9 * d, 6 * d]); g.beginPath(); EDGE.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.closePath(); g.stroke(); g.restore(); }
  for (const g of GATES) { const q = snapToRoad(g.pin[0], g.pin[1], 220, 8); WORLD.landmarks.push({ n: g.name, x: g.pin[0], y: g.pin[1], gx: q.x, gy: q.y, k: 8, look: ["#c22f26", "#ffffff", "#ffd23f"], late: 1 }); }
  // any of these blocks that were already up before this file got here
  for (const k of busy) { const [i, j] = k.split(",").map(Number), x = i * CH + 1, y = j * CH + 1; for (const c of WORLD.near(x, y, 1)) if (c.trees) place(c); WORLD.mend(x, y); }
  return { EDGE, GATES, AHEAD, towers, raise, place, trace, inside, by, off, word, blocks, HALF, tell(l) { hush = 0; return say(l); } };
})();
// what's past the fence. it needs all of this, so it goes second
{ const e = document.createElement("script"); e.src = "roam.js"; document.head.append(e); }
