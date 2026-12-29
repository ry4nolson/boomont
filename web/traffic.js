// how traffic drives. every car plans a route a few blocks ahead, turns it into one smooth line down real lanes, and then
// steers along it like a car: front wheels turn, back wheels follow. it can't slide sideways or spin in place, because
// nothing here ever sets where a car is or which way it points, only how hard it steers and how hard it brakes.
// npc.js spawns them and hands over what this needs to know about the road graph.
"use strict";
const TRAFFIC = K => {
  const { near, options, junction, key, segDir, carOK, CAR_SPEED, control, light, seen, rejoin } = K;
  const REAR = 0.28, AHEAD = 120;                        // back axle, as a share of length behind the middle. how far ahead a route gets planned
  let clock = 0;

  // ---------------------------------------------------------------- lanes and corners
  // lanes match the paint in world.js. 0 is the one by the middle line (or the far left on a one way)
  function lanes(r) {
    if (r._ln) return r._ln; const half = r.w / 2; if (r.five) return r._ln = [r.w * 0.2, r.w * 0.4];
    if (!r.o && half < 5.25) return r._ln = [Math.max(half / 2, half - 1.6)];      // one lane each way. stay over by the curb, not in the middle of your half
    const n = Math.max(1, Math.round((r.o ? r.w : half) / 3.5)), W = (r.o ? r.w : half) / n; let l = Array.from({ length: n }, (_, k) => (r.o ? -half : 0) + (k + 0.5) * W + (r.med && !k ? 0.6 : 0));
    // the two halves of a divided road get drawn over each other when the map has them too close. stay on our side of the middle
    if (r.o && n > 1 && r.c > 1) { let d = 99; for (let i = 0; i + 3 < r.p.length; i += 2) { const dx = r.p[i + 2] - r.p[i], dy = r.p[i + 3] - r.p[i + 1], L = Math.hypot(dx, dy); if (L < 12) continue; const x = r.p[i] + dx / 2, y = r.p[i + 1] + dy / 2; for (const s of query(x - 12, y - 12, x + 12, y + 12, "segs")) { if (s.r === r || !s.r.o || s.r.c > 6) continue; const ex = s.bx - s.ax, ey = s.by - s.ay, E = Math.hypot(ex, ey) || 1; if ((ex * dx + ey * dy) / E / L > -0.9 || segT(x, y, s.ax, s.ay, s.bx, s.by) % 1 === 0) continue; d = Math.min(d, Math.sqrt(segDist2(x, y, s.ax, s.ay, s.bx, s.by))); } } const ok = l.filter(o => -o < d / 2 - 1.1); l = ok.length ? ok : l.slice(-1); }
    return r._ln = l;
  }
  const nodes = new Map();                               // arms, widest road and biggest road at a point
  function node(k) {
    let q = nodes.get(k); if (q) return q; q = { n: 0, w: 0, c: 9, arms: [] };
    for (const { r, i } of junction.get(k) || []) if (carOK(r)) { q.w = Math.max(q.w, r.w); q.c = Math.min(q.c, r.c); for (const d of [1, -1]) if (i + d >= 0 && i + d < r.p.length / 2) { q.n++; const [x, y] = segDir(r, i, d); q.arms.push([x, y, r]); } } nodes.set(k, q); return q;
  }
  // a road that just stops. nobody drives down one unless they live there
  function deadEnd(r, d) { const f = d > 0 ? "_e1" : "_e0"; if (r[f] !== undefined) return r[f]; const n = r.p.length / 2 - 1, i = d > 0 ? n : 0, [x, y] = segDir(r, i, -d); return r[f] = !options(r, i, -x, -y, carOK, true).length; }

  function leg(r, i, d, lane) { const [fx, fy, L] = segDir(r, i, d), ax = r.p[2 * i], ay = r.p[2 * i + 1], e = i + d, x = r.p[2 * e], y = r.p[2 * e + 1]; return { r, i, d, fx, fy, L, ax, ay, x, y, za: r.z ? r.z[i] : 0, zb: r.z ? r.z[e] : 0, k: key(x, y), lane: Math.min(lane, lanes(r).length - 1), turn: 0, want: -1 }; }
  const off = l => l.back ? lanes(l.r)[0] : lanes(l.r)[l.lane];
  // how the road bends from one leg to the next, and which lane you have to be in for it
  function meet(a, b) {
    a.th = Math.atan2(a.fx * b.fy - a.fy * b.fx, a.fx * b.fx + a.fy * b.fy); a.turn = Math.abs(a.th) > 0.6 ? Math.sign(a.th) : 0; const n = lanes(a.r).length, m = lanes(b.r).length; a.want = -1;
    if (a.turn) { a.want = a.turn > 0 ? n - 1 : 0; b.lane = a.turn > 0 ? m - 1 : 0; return; }
    if (a.r !== b.r && a.r.o && b.r.o && node(a.k).n > 2) {     // freeway forks and merges: which side is the other road on?
      const o = junction.get(a.k), other = b.r.c > a.r.c ? o.find(q => q.r !== b.r && q.r !== a.r && q.r.o && q.i === 0) || o.find(q => q.r === a.r && q.i < a.r.p.length / 2 - 1) : null;
      if (other && n > 1) { const [ox, oy] = segDir(other.r, other.i, 1), s = ox * b.fy - oy * b.fx; if (Math.abs(s) > 0.01) a.want = s > 0 ? n - 1 : 0; }
      if (b.r.c < a.r.c && m > 1) { b.lane = a.fx * b.fy - a.fy * b.fx < 0 ? m - 1 : 0; return; }
    }
    const at = off(a); let best = 0; lanes(b.r).forEach((o, k) => { if (Math.abs(o - at) < Math.abs(lanes(b.r)[best] - at)) best = k; }); b.lane = best;
  }
  function choose(l, straight, wild, slow, way) {
    let o = options(l.r, l.i + l.d, l.fx, l.fy, carOK, true); if (way && !straight && o.length) { const q = way(o, l); if (q) return q; }      // somebody with somewhere to be (rescue.js)
    if (straight) o = o.filter(q => q.dx * l.fx + q.dy * l.fy > 0.83); if (!o.length) return null; if (wild) { const q = o.filter(q => q.r.c > 1); if (q.length) o = q; o = o.map(q => (q.dx * (car.x - l.x) + q.dy * (car.y - l.y) > 0 ? { ...q, w: q.w * 4 } : q)); }      // dirt bikes stay off the interstate, and mostly somewhere you can hear them
    if (slow) { const q = o.filter(q => q.r.c > 1 && q.r.c !== 5); if (q.length) o = q; o = o.map(q => q.r.c < 4 && l.r.c >= q.r.c + 1 ? { ...q, w: q.w * 0.3 } : q); }      // a golf cart's got no business on a ramp
    for (const q of o) if (!q.r.o && o.length > 1 && deadEnd(q.r, q.d)) q.w *= 0.08; let t = Math.random() * o.reduce((s, q) => s + q.w, 0); for (const q of o) if ((t -= q.w) <= 0) return q; return o[o.length - 1];
  }
  // plan more road. true if there isn't any more. legs are never changed in place, so whoever kept the old list still has a good one
  function extend(a, from) {
    let legs = a.legs; const cur = a.cur || 0, drop = Math.max(0, cur - 5); if (drop) legs = legs.slice(drop); else legs = legs.slice(); a.cur = cur - drop;
    let have = 0; for (let j = from ?? a.cur; j < legs.length; j++) have += legs[j].L; const want = AHEAD + CAR_SPEED[a.r.c] * 4; let end = false;
    while (have < want && legs.length < 90) {
      const j = legs.length - 1, l = legs[j] = { ...legs[j] }, q = l.pick || choose(l, false, a.wild, a.spec.slow, a.way); let b;
      if (q) { b = leg(q.r, q.i, q.d, 0); meet(l, b); } else if (!l.r.o) { b = leg(l.r, l.i + l.d, -l.d, 0); l.th = -Math.PI; l.turn = -1; l.want = 0; l.uturn = 1; } else { end = true; break; }
      legs.push(b); have += b.L;
    }
    a.legs = legs; build(a, drop); return end;
  }
  function relane(a, lane) {                             // move over: same route, different lane, and the car eases across
    const legs = a.legs.slice(); legs[a.cur] = { ...legs[a.cur], lane }; for (let j = a.cur; j + 1 < legs.length && !legs[j].turn; j++) { legs[j + 1] = { ...legs[j + 1] }; meet(legs[j], legs[j + 1]); }
    a.legs = legs; build(a, 0); settle(a);
  }

  // find ourselves on a new line: how far along, and how far off to the side
  function settle(a) { const rx = a.x - Math.sin(a.a) * a.len * REAR, ry = a.y + Math.cos(a.a) * a.len * REAR; for (let k = 0; k < 2; k++) { const q = loc(a.path, a.s, a.pi); a.pi = q.i; a.s = clamp(a.s + (rx - q.x) * q.hx + (ry - q.y) * q.hy, 0, a.path.len); } const q = loc(a.path, a.s, a.pi); a.pi = q.i; a.sh = clamp(-(rx - q.x) * q.hy + (ry - q.y) * q.hx, -12, 12); }

  // ---------------------------------------------------------------- the line it drives
  // straight down the lane, with a real curve through every corner. each point knows how fast you can be going there and still make what's next
  function build(a, drop) {
    const L = a.legs, old = a.path, X = [], Y = [], Z = [], start = [0], P = { X, Y, Z, S: [0], V: [], start, marks: [] };
    const add = (x, y, z) => { const n = X.length; if (n) { const d = Math.hypot(x - X[n - 1], y - Y[n - 1]); if (d < 0.05) return; P.S[n] = P.S[n - 1] + d; } X.push(x); Y.push(y); Z.push(z); };
    const on = (l, t) => { const o = off(l); return [l.ax + l.fx * t - l.fy * o, l.ay + l.fy * t + l.fx * o, lerp(l.za, l.zb, clamp(t / l.L, 0, 1))]; }, curve = (p, q, l, m, h, g) => { const n = Math.max(3, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.9)); for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, b0 = u * u * u, b1 = 3 * u * u * t, b2 = 3 * u * t * t, b3 = t * t * t; if (i === n >> 1) start.push((P.S[P.S.length - 1] || 0)); add(b0 * p[0] + b1 * (p[0] + l.fx * h) + b2 * (q[0] - m.fx * g) + b3 * q[0], b0 * p[1] + b1 * (p[1] + l.fy * h) + b2 * (q[1] - m.fy * g) + b3 * q[1], lerp(p[2], q[2], t)); } };
    // a stretch gets split between the corners at its two ends. the sharper one gets more of it
    const share = (p, l) => { const u = p ? Math.abs(p.th) : 0, w = Math.abs(l.th || 0); return u > 0.6 && w < 0.3 ? 0.15 : w > 0.6 && u < 0.3 ? 0.85 : 0.5; };
    // where a road bends its way into a corner the last few pieces are too short to turn in. then the turn starts further back and ends further on, right over them
    const wide = new Map(), soft = e => !L[e].turn && !L[e].uturn && Math.abs(L[e].th || 0) < 0.35 && L[e].r === L[e + 1].r && L[e].lane === L[e + 1].lane;
    for (let j = 0, from = 0; j + 1 < L.length; j++) {
      const l = L[j]; if (!l.turn || l.uturn) continue; const at = Math.abs(l.th), s = Math.sin(l.th), c = Math.cos(l.th), oa = off(l), ob = off(L[j + 1]), R = Math.min(16, (l.turn > 0 ? 7 : 11) * Math.tan(Math.min(at, 2.2) / 2)), need = [R - (oa * c - ob) / s, R + (oa - ob * c) / s].map(v => Math.abs(s) < 0.3 ? 8 : clamp(v, 2, 20));
      let e = j, g = j, [ta, tb] = need; while (ta > L[e].L * 0.5 && e > from && soft(e - 1)) ta -= L[e--].L; while (tb > L[g + 1].L * 0.5 && g + 2 < L.length && soft(g + 1)) tb -= L[++g].L;
      if (e === j && g === j) { from = j + 1; continue; } wide.set(e, { j, g, ta: clamp(ta, 0.3, L[e].L * (e > from ? 0.6 : 0.5)), tb: clamp(tb, 0.3, L[g + 1].L * 0.5) }); j = g; from = g + 1;
    }
    add(...on(L[0], 0)); const cut = [];                 // cut: where the corner starts, and how far short of the junction that is
    for (let j = 0; j + 1 < L.length; j++) {
      const w = wide.get(j); if (w) {
        const l = L[j], m = L[w.g + 1], p = on(l, l.L - w.ta), q = on(m, w.tb), D = Math.hypot(q[0] - p[0], q[1] - p[1]), f = Math.min(2.6, Math.abs(Math.atan2(l.fx * m.fy - l.fy * m.fx, l.fx * m.fx + l.fy * m.fy))), h = D * (f > 0.1 ? 4 / 3 * Math.tan(f / 4) / (2 * Math.sin(f / 2)) : 0.35); add(...p); const s0 = P.S[X.length - 1], at = [w.ta]; for (let e = j + 1; e <= w.g; e++) at.push(at[at.length - 1] + L[e].L);
        const n0 = start.length; curve(p, q, l, m, h, h); start.length = n0; const s1 = P.S[X.length - 1], all = at[at.length - 1] + w.tb; for (const t of at) { start.push(s0 + (s1 - s0) * t / all); cut.push([s0, t]); } j = w.g; continue;
      }
      const l = L[j], m = L[j + 1], A = l.L * share(j && L[j - 1], l), B = m.L * (1 - share(l, m)), th = l.th, oa = off(l), ob = off(m), at = Math.abs(th);
      if (l.uturn) {                                     // end of the road. swing wide and come back
        const k = Math.min(1, l.L / 31), R = 4.6, pt = (f, s) => [l.x + l.fx * f * k - l.fy * s, l.y + l.fy * f * k + l.fx * s, l.zb], q = [pt(-15, oa), pt(-9, oa + 0.8), pt(-5.5, R - 0.4)]; for (let i = 0; i <= 12; i++) { const g = i / 12 * Math.PI; q.push(pt(-3.2 + Math.sin(g) * R, Math.cos(g) * R)); } q.push(pt(-5.5, 0.4 - R), pt(-9, -ob - 0.8), pt(-15, -ob));
        cut.push([0, 0]); add(...q[0]); cut[j][0] = P.S[X.length - 1]; for (let i = 0; i + 1 < q.length; i++) { const c = q[Math.max(0, i - 1)], d = q[i], e = q[i + 1], f = q[Math.min(q.length - 1, i + 2)]; if (i === 9) start.push(P.S[X.length - 1]); for (let s = 1; s <= 3; s++) { const t = s / 3, w = [0, 1].map(o => 0.5 * (2 * d[o] + (e[o] - c[o]) * t + (2 * c[o] - 5 * d[o] + 4 * e[o] - f[o]) * t * t + (3 * d[o] - c[o] - 3 * e[o] + f[o]) * t * t * t)); add(w[0], w[1], d[2]); } } cut[j][1] = 15 * k; continue;
      }
      let ta = 0, tb = 0, h = 0, g = 0;                         // how far before and after the junction the curve runs
      if (at > 0.12) { const s = Math.sin(th), c = Math.cos(th), ia = (oa * c - ob) / s, ib = (oa - ob * c) / s, R = l.turn > 0 ? 7 : l.turn < 0 ? 11 : 400, tan = Math.tan(at / 2), W = 4 / 3 * Math.tan(at / 4) / tan, p = Math.min(R * tan, A + ia), q = Math.min(R * tan, B - ib); if (Math.min(p, q) > 0.8) { const T = l.turn ? 0 : Math.min(p, q); ta = (T || p) - ia; tb = (T || q) + ib; h = W * (T || p); g = W * (T || q); } }
      if (!h) { const H = Math.max(1, 8 * Math.abs(oa - ob), l.turn ? 6 : 3); ta = Math.min(A, H); tb = Math.min(B, H); }
      const p = on(l, l.L - ta), q = on(m, tb); if (!h) h = g = Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.38; add(...p); cut.push([P.S[X.length - 1], ta]); curve(p, q, l, m, h, g);
    }
    add(...on(L[L.length - 1], L[L.length - 1].L)); const slow = roadwork(L, P), n = X.length, S = P.S; start.push(S[n - 1]); P.len = S[n - 1];
    // speed for the bend, looked at over the length of a car so a kink in the map isn't a hairpin. then work backwards so there's room to slow down
    const H = []; for (let i = 0; i + 1 < n; i++) { let h = Math.atan2(Y[i + 1] - Y[i], X[i + 1] - X[i]); if (i) h = H[i - 1] + angDiff(h, H[i - 1]); H.push(h); } H.push(H[n - 2] || 0);
    const heavy = a.spec.mass > 3, rush = a.nuts === "late" || !!a.call, pace = a.wild ? a.gait || 1.15 : rush ? a.type === "badidea" ? 1.75 : a.call ? 1.4 : 1.5 : a.nuts === "lost" ? 0.7 : 1, side = (heavy ? 1.9 : a.spec.slow ? 1.5 : 2.6) + a.temper * 1.2 + (a.wild || rush ? 2 : 0), wet = env.rain > 0.4 ? 0.85 : 1, V = P.V; let lo = 0, hi = 0, j = 0;
    for (let i = 0; i < n; i++) { while (S[lo] < S[i] - 6) lo++; while (hi + 1 < n && S[hi + 1] < S[i] + 6) hi++; while (j + 1 < L.length && S[i] > start[j + 1]) j++; const c = Math.abs(H[hi] - H[Math.max(0, lo - 1)]) / 12; V[i] = Math.min(CAR_SPEED[L[j].r.c] * (0.88 + a.temper * 0.24) * wet * pace, a.spec.cruise ? a.spec.cruise * (0.88 + a.temper * 0.24) : 99, Math.sqrt(side / Math.max(c, 1e-4)) * wet, L[j].r.c >= 6 && L[j].uturn ? 8 : 99); for (const q of slow) if (S[i] > q[0] - 1 && S[i] < q[1] + 1) V[i] = Math.min(V[i], q[2] * (0.9 + a.temper * 0.25)); }
    for (let i = n - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * (heavy ? 1.5 : rush ? 3.2 : 2.1) * (S[i + 1] - S[i])));
    marks(a, L, P, cut); P.rail = TRAINS.marks(P); a.path = P; if (old) { a.s = clamp(a.s - old.start[a.cur + drop] + start[a.cur], 0, P.len); a.stopS = undefined; a.lead = null; } a.pi = 0; a.cfT = 0; a.tk = 0;
  }
  // work zones on the way, as [from, to, how fast]. straight road has no points on it to hang a speed on, so this puts some there
  function roadwork(L, P) {
    const out = []; for (let j = 0; j < L.length; j++) { const l = L[j]; if (!l.r._wk) continue; const q = WORKS.ahead([l], 0, [0], 0, 1e4), s0 = P.start[j]; if (q && s0 !== undefined) { const to = s0 + q.z.c - WORKS.from(l), a = s0 + q.z.a - WORKS.from(l); if (!out.length || out[out.length - 1][3] !== q.z) out.push([a, to, q.z.pace, q.z]); else out[out.length - 1][1] = to; } }
    const { X, Y, Z, S } = P; for (const [a, b, , z] of out) for (const s of z.n ? [a, b] : [a - 8, a + 6, b, b + 12]) { let i = 0; while (i + 1 < S.length && S[i + 1] < s) i++; if (s <= S[0] || i + 1 >= S.length || s - S[i] < 1 || S[i + 1] - s < 1) continue; const t = (s - S[i]) / (S[i + 1] - S[i]); X.splice(i + 1, 0, lerp(X[i], X[i + 1], t)); Y.splice(i + 1, 0, lerp(Y[i], Y[i + 1], t)); Z.splice(i + 1, 0, lerp(Z[i], Z[i + 1], t)); S.splice(i + 1, 0, s); }
    // one lane each way and a hole by the curb. lean over toward the middle till you're past it
    for (const [a, b, , z] of out) if (!z.n) { const by = z.keep - z.w[0], n = X.length, mv = []; for (let i = 0; i < n; i++) { const k = Math.min(clamp((S[i] - a + 8.5) / 14, 0, 1), clamp((b + 12.5 - S[i]) / 12, 0, 1)); if (k <= 0.05) continue; const p = Math.max(0, i - 1), q = Math.min(n - 1, i + 1), dx = X[q] - X[p], dy = Y[q] - Y[p], l = Math.hypot(dx, dy) || 1; mv.push([i, -dy / l * by * k, dx / l * by * k]); } for (const [i, x, y] of mv) { X[i] += x; Y[i] += y; } }
    return out;
  }
  // every place on the way with a rule: lights, stop signs, bigger roads. line is where your front bumper goes
  function marks(a, L, P, cut) {
    let lastSig = -1, sigS = -99, app = null;
    for (let j = 0; j + 1 < L.length; j++) {
      const l = L[j], q = node(l.k), c = control.get(l.k), real = q.n >= 3, [cs, ta] = cut[j], at = d => d >= ta ? cs - (d - ta) : cs + Math.min(1, ta - d), jn = P.start[j + 1], w = q.w / 2; if (!real && (!c || c.cross)) { if (Math.abs(l.th) > 1) P.marks.push({ line: cs - 4.5, jn, w: 3, k: l.k, x: l.x, y: l.y, fx: l.fx, fy: l.fy, turn: l.turn, real: true, kind: "bend", c: l.r.c, leg: j }); continue; }      // a blind corner. the outside lane gives the inside one room
      let ahead = 0, behind = l.L; if (!real) { for (let e = j + 1; e < L.length; e++) { ahead += L[e].L; if (node(L[e].k).n >= 3) break; if (e === L.length - 1) ahead = 999; } for (let e = j - 1; ; e--) { if (e < 0) { behind = 998; break; } if (node(L[e].k).n >= 3) break; behind += L[e].L; } if (behind < 45 && behind < ahead) continue; }      // that sign was for the folks going the other way
      const m = { line: at(real ? w + (c && c.sig !== undefined ? 6.8 : 3) : 1), jn, w, k: l.k, x: l.x, y: l.y, fx: l.fx, fy: l.fy, turn: l.turn, real, kind: "", c: l.r.c, leg: j };
      if (c && c.sig !== undefined) { if (c.sig === lastSig && jn - sigS < 60) m.kind = "in"; else { m.kind = "sig"; m.sig = c.sig; } lastSig = c.sig; sigS = jn; if (!real) app = { m, jn }; }
      else if (c && c.stop) { m.kind = "stop"; if (!real) app = { m, jn }; }
      else if (app && jn - app.jn < 45) { m.kind = "in"; m.from = app.m.kind; app = null; if (m.from === "sig" && !m.turn) for (const e of P.marks) if (e.sig !== undefined && jn - e.jn < 45) e.turn = m.turn; }
      else {                                             // no sign. the bigger road goes first, and the one that ends gives way to the one that doesn't
        const nx = L[j + 1], big = Math.min(...q.arms.filter(e => e[2] !== l.r).map(e => e[2].c), 9), thru = q.arms.some(e => e[0] * l.fx + e[1] * l.fy > 0.8); if (l.r.c === 5 && nx.r.c < 5 && !l.turn || l.r.c <= 1) m.kind = "merge"; else m.kind = l.r.c > big || !thru && q.n === 3 ? "yield" : l.r.c < big || q.n === 3 ? "main" : "even";
      }
      // two junctions nearly on top of each other are one junction. there's nowhere to wait in between
      const p = P.marks[P.marks.length - 1]; if (real && p && p.real && m.kind !== "merge" && p.kind !== "merge" && p.kind !== "bend" && m.line < p.jn + p.w + a.len * 0.5) { if (m.kind === "sig" && !(p.sig !== undefined || p.from === "sig")) m.line = Math.min(jn - 4, p.jn + 2); else if (m.kind !== "in" || m.from === undefined) { m.from = p.kind === "in" ? p.from : p.kind; m.kind = "in"; } }
      P.marks.push(m);
    }
  }
  const Q = { x: 0, y: 0, z: 0, hx: 0, hy: 0, i: 0 };    // where loc() leaves its answer
  function loc(P, s, i = 0) { const S = P.S, n = S.length; while (i > 0 && S[i] > s) i--; while (i < n - 2 && S[i + 1] < s) i++; const d = S[i + 1] - S[i] || 1, t = (s - S[i]) / d, dx = (P.X[i + 1] - P.X[i]) / d, dy = (P.Y[i + 1] - P.Y[i]) / d; Q.x = P.X[i] + dx * d * t; Q.y = P.Y[i] + dy * d * t; Q.z = lerp(P.Z[i], P.Z[i + 1], clamp(t, 0, 1)); Q.hx = dx; Q.hy = dy; Q.i = i; return Q; }
  const vmax = (P, i, s) => { const d = P.S[i + 1] - P.S[i] || 1, t = clamp((s - P.S[i]) / d, 0, 1); return Math.sqrt(lerp(P.V[i] ** 2, P.V[i + 1] ** 2, t)); };
  const front = a => a.s + (REAR + 0.5) * a.len;

  // ---------------------------------------------------------------- who's in the way
  // spots along the way, every meter and a half, from the back bumper to as far as it matters
  function swath(a, far) { const P = a.path, s0 = a.s - (0.5 - REAR) * a.len, n = Math.max(2, Math.min(70, Math.ceil(far / 1.5))), W = { s0, n, x: [], y: [], hx: [], hy: [] }; let i = a.pi || 0; const l = a.legs[a.cur], mid = a.call && !a.around && a.mid || 0, to = mid ? P.start[a.cur + 1] - (l.turn > 0 ? 20 : l.turn ? 4 : -40) : 0; for (let k = 0; k < n; k++) { const s = s0 + k * 1.5; if (s > P.len + 3) { W.n = k; break; } const q = loc(P, s, i); i = q.i; const d = Math.max(0, s - a.s), sh = mid && s < to ? mid + (a.sh - mid) * Math.exp(-d / 10) : a.sh * Math.exp(-d / 14); W.x.push(q.x - q.hy * sh); W.y.push(q.y + q.hx * sh); W.hx.push(q.hx); W.hy.push(q.hy); } return W; }
  // the closest thing sitting on our line
  function leader(a, W, sf) {
    let gap = Infinity, who = null, vel = 0; const far = W.n * 1.5;
    for (const o of NPC.quick.knows(a) ? NPC.quick.ahead(a, W, Math.min(80, far)) : near(a.x, a.y, Math.min(80, far))) {
      if (o === a || o.down || o.hidden || o === a.around || Math.abs((o.z || 0) - a.z) > 3 || a.skipT > 0 && (o === a.skip || !a.skip && o.mode === "lane" && o.v < 0.5 && Math.cos(o.a - a.a) < 0.7)) continue; const dx = o.x - a.x, dy = o.y - a.y; if (dx * Math.sin(a.a) - dy * Math.cos(a.a) < -a.len * 0.4 && dx * dx + dy * dy > 200) continue;
      let b = 1e9, k = 0; for (let i = 0; i < W.n; i++) { const q = (W.x[i] - o.x) ** 2 + (W.y[i] - o.y) ** 2; if (q < b) { b = q; k = i; } } if (b > 60 || !k) continue;
      const hx = W.hx[k], hy = W.hy[k], ex = o.x - W.x[k], ey = o.y - W.y[k], al = ex * hx + ey * hy, lat = Math.abs(-ex * hy + ey * hx); let hl = 0.4, hw = 0.4, c = 1;
      if (!o.isPed) { const ox = Math.sin(o.a), oy = -Math.cos(o.a), s = Math.abs(ox * hy - oy * hx); c = ox * hx + oy * hy; hl = Math.abs(c) * o.len / 2 + s * o.wid / 2; hw = s * o.len / 2 + Math.abs(c) * o.wid / 2; }
      const s = W.s0 + k * 1.5 + al; if (s < sf - a.len * 0.35 || lat > a.wid / 2 + hw + (o.isPed ? 0.75 : a.call ? 0.05 : 0.2)) continue; if (s - hl < sf - 1 && !o.isPed && c > 0.5 && o.mode === "lane" && o.id < a.id && s < sf) continue;
      const g = s - hl - sf; if (g < gap) { gap = g; who = o; vel = o.mode === "lane" ? Math.max(0, o.v * c) : Math.max(0, (o.vx || 0) * hx + (o.vy || 0) * hy); }
    }
    return who ? { s: sf + gap, who, vel, t: clock } : null;
  }

  // ---------------------------------------------------------------- junctions
  // who goes first. bigger number wins
  function rank(a) { const m = a.at; if (!m) return a.call ? 20 : 6; if (a.call) return 20 + (a.inside ? 1 : 0); const t = m.turn; let r; const k = m.kind === "in" ? m.from || "sig" : m.kind; if (k === "sig") r = m.red ? 1 : t < 0 ? 4 : t > 0 ? 5.5 : 6; else if (k === "stop") r = t ? 1.5 : 2; else if (k === "yield") r = t ? 2 : 2.5; else if (k === "even") r = 3; else r = t < 0 ? 4 : 6; return r + (a.inside ? 1 : 0) + (a.waitT > 5 + a.temper * 2 ? 5 + a.waitT * 0.2 : 0); }
  const T = (d, v) => d <= 0 ? 0 : (-v + Math.sqrt(v * v + 4 * d)) / 2;      // seconds to cover d meters pulling away from v
  function conflict(a, sf) {
    const P = a.path, m = a.at; let end = m.jn + m.w + 7; for (const q of P.marks) if (q.kind === "in" && q.real && q.jn > m.jn && q.jn < end + 18) end = q.jn + q.w + 7; const W = swath(a, end - a.s + a.len), i0 = Math.max(1, Math.floor((sf - W.s0) / 1.5)), rA = rank(a); let hold = Infinity, zip = null; const cx = m.x, cy = m.y;
    for (const o of near(cx, cy, 50)) {
      if (o === a || o.isPed || o.parked || o.dead || Math.abs((o.z || 0) - a.z) > 3 || a.skipT > 0 && (o === a.skip || !a.skip && o.mode === "lane" && o.v < 0.5 && Math.cos(o.a - a.a) < 0.7)) continue; let U, of, stop = Infinity; const lane = o.mode === "lane" && o.path;
      if (lane) { of = front(o); stop = o.stopS !== undefined && o.stopS > of - 1 && (o.v < 0.3 || o.v * o.v / 8 < o.stopS - of) ? o.stopS + 0.4 : Infinity; const far = Math.min(o.len + 12 + o.v * 4.2, stop - o.s + o.len * (0.5 - REAR)); if (o.swT !== clock) { o.sw = swath(o, o.len + 12 + o.v * 4.2); o.swT = clock; } U = o.sw; U.m = Math.min(U.n, Math.max(1, Math.floor(far / 1.5))); }
      else { const v = Math.hypot(o.vx, o.vy); if (v < 2) continue; const ux = o.vx / v, uy = o.vy / v, n = Math.min(40, Math.ceil((o.len + v * 2.2) / 1.5)); U = { s0: 0, n, m: n, x: [], y: [], hx: [], hy: [] }; for (let k = 0; k < n; k++) { const d = k * 1.5 - o.len / 2; U.x.push(o.x + ux * d); U.y.push(o.y + uy * d); U.hx.push(ux); U.hy.push(uy); } of = o.len; }
      const lim = ((a.wid + o.wid) / 2 + 0.45) ** 2; let I = -1, J = 0; for (let i = i0; i < W.n && I < 0; i++) for (let j = 0; j < U.m; j++) if ((W.x[i] - U.x[j]) ** 2 + (W.y[i] - U.y[j]) ** 2 < lim) { I = i; J = j; break; } if (I < 0) continue;
      const cos = W.hx[I] * U.hx[J] + W.hy[I] * U.hy[J], dA = W.s0 + I * 1.5 - sf, dO = U.s0 + J * 1.5 - of, vO = lane ? o.v : Math.hypot(o.vx, o.vy); if (cos > 0.9 && (I <= i0 + 1 || dO <= 0)) continue;      // one of us is already behind the other
      if (a.call && (vO < 1.5 || dO > vO * vO / 9)) continue;      // they're stopped, or they've got room to
      const rO = lane ? rank(o) : 20;
      if (cos > 0.7 && (m.kind === "merge" || a.inside && rO <= rA + 1)) { if (dO < dA && (!zip || dA - dO < zip.gap)) zip = { gap: Math.max(0.5, dA - dO - o.len), who: o, vel: vO }; continue; }      // zipper
      const tO = dO <= 0 ? 0 : dO / Math.max(vO, 3), outO = (dO + o.len + 3) / Math.max(vO, 2.5), tA = dA / Math.max(a.v, 3), outA = T(dA + a.len + 3, a.v); if (dA < a.v * a.v / 13 && a.v > 2 && !(dO <= 0)) continue;
      let go; if (dO <= 0) go = vO > 1 && outO < tA - 0.2; else if (dO < vO * vO / 9 && vO > 2) go = outA < tO - 0.6 || outO < tA; else if (rA > rO) go = true; else if (rA < rO) go = outA < tO - 0.8 || outO < tA; else go = (a.arr || 1e9) < (o.arr || 1e9) || (a.arr || 1e9) === (o.arr || 1e9) && a.id < o.id;
      if (!go) hold = Math.min(hold, sf + dA);
    }
    a.zip = zip; if (hold === Infinity) return hold; let at = Math.max(sf, hold - 1.4); for (const q of P.marks) if (q.real && q.line > sf - 0.7 && q.line < at) at = q.line; return at;
  }
  // the line we have to stop at, if there is one
  function rules(a, sf, dt) {
    const v = a.v, look = Math.max(16, v * v / 3.4 + 12), P = a.path; let stop = Infinity; a.at = null; a.inside = false; for (const m of P.marks) if (m.kind === "sig" && sf > m.line + 0.8 && a.s - a.len < m.jn + m.w) { a.passSig = m.sig; a.passT = clock + 15; }      // been through this one. the far half of the same light doesn't count
    a.slowS = Infinity; for (const m of P.marks) {
      if (a.s - a.len * 0.3 > m.jn + m.w || m.line > sf + look && m.jn > sf + look) { if (m.line > sf + look) break; continue; }
      if (!a.at && m.real) { a.at = m; a.inside = sf > m.line + 0.8; } if (sf > m.line + 0.8 || m.line > stop) continue; const d = m.line - sf;
      if (a.call && (m.kind === "stop" || m.kind === "sig" && light(m.sig, m.fx, m.fy) !== "g")) { a.slowS = Math.min(a.slowS, m.line); continue; }      // siren's on. slow down, look, go
      if (m.kind === "sig") {
        if (m.sig === a.passSig && clock < a.passT) continue;
        const st = light(m.sig, m.fx, m.fy); m.red = false; if (st === "g") { a.yel = 0; continue; } if (a.yel !== m.k + st[0] && st === "y") { a.yel = m.k + "y"; a.yelGo = v > 2 && (v * v / 6 > d || a.nuts === "late" && d < v * 3.8); } if (a.yelGo && a.yel === m.k + "y") continue;      // make up your mind once
        if (a.lineK !== m.k) { a.lineK = m.k; a.lineT = 0; } if (d < 2 && v < 0.3) a.lineT = (a.lineT || 0) + dt; if (st === "r" && (m.turn > 0 || a.wild || a.pulled) && a.lineT > (a.pulled ? 0.4 : 1.2 + a.temper)) { m.red = true; continue; } stop = m.line;      // right on red, after a stop
      } else if (m.kind === "stop" && a.stopDone !== m.k) { if (a.lineK !== m.k) { a.lineK = m.k; a.lineT = 0; } if (d < 1.6 && v < 0.35) { a.lineT = (a.lineT || 0) + dt; a.arr = a.arr || clock; if (a.lineT > (a.wild || a.nuts === "late" ? 0.05 : 0.7 + a.temper * 0.8)) { a.stopDone = m.k; a.lineT = 0; } } stop = m.line; }
    }
    if (!a.at && !(a.at = P.marks.find(m => m.real && m.jn > sf && m.jn < sf + look) || null)) a.arr = 0; if (a.at && a.at.kind === "even" && !a.arr && a.at.line - sf < 8) a.arr = clock; if (v > 3 && !a.inside && a.at && a.at.line - sf > 10) { a.arr = 0; a.lineT = 0; }
    return stop;
  }

  // ---------------------------------------------------------------- changing lanes
  function clear(a, sh) {                                // room beside us, sh meters to the right?
    const fx = Math.sin(a.a), fy = -Math.cos(a.a); for (const o of near(a.x, a.y, 45)) { if (o === a || o.isPed || Math.abs((o.z || 0) - a.z) > 3) continue; const dx = o.x - a.x, dy = o.y - a.y, al = dx * fx + dy * fy, lat = -dx * fy + dy * fx, v = (o.vx || 0) * fx + (o.vy || 0) * fy - a.v, reach = (a.len + o.len) / 2 + 1.5; if (Math.abs(lat - sh) < (a.wid + o.wid) / 2 + 0.3 && al > -reach - Math.max(0, v) * 3 && al < reach + Math.max(0, -v) * 3) return false; } return true;
  }
  function lanework(a, sf, L, lead, dt) {
    if (a.call) { a.clearL = clear(a, lanes(L[a.cur].r)[0] - off(L[a.cur]) - a.sh); }
    const l = L[a.cur], n = lanes(l.r).length; if ((a.laneT = (a.laneT || 0) - dt) > 0 || a.into) return; a.laneT = 0.25; let want = -1, room = 0, due = false; const P = a.path, rush = a.nuts === "late";
    for (let j = a.cur; j < L.length; j++) { room = P.start[j + 1] - sf; if (room > 60 + a.v * 7) break; if (L[j].want >= 0) { due = true; want = lanes(L[j].r).length === n ? L[j].want : L[j].want ? n - 1 : 0; if (L[j].lane === L[j].want) want = -1; else if (room < 26 && room > 14 && !L[j].uturn) { const q = choose(L[j], true, 0, a.spec.slow); if (q && !a.way) { const legs = L.slice(0, j + 1); legs[j] = { ...legs[j], pick: q }; a.legs = legs; extend(a); return; } } break; } }      // missed it. go straight, turn somewhere else
    if (n < 2 || a.v < 2 || Math.abs(a.sh) > 0.6 && !a.call) return; if (a.call && want < 0) return;
    if (want < 0 && lead && (lead.who.mode === "lane" || rush && lead.who === car) && lead.vel < vmax(P, a.pi, a.s) * (rush ? 0.9 : 0.65) && lead.s - sf < (rush ? 40 : 25)) { if ((a.slowT = (a.slowT || 0) + 0.25) > (rush ? 0.3 : 2) && !P.marks.some(m => m.line > sf && m.line < sf + (rush ? 25 : 70))) want = l.lane ? l.lane - 1 : 1; } else a.slowT = 0;
    // the left lane's for getting by somebody or turning left. done with that, get back over
    if (want < 0 && !due && l.lane < n - 1) { if ((a.leftT = (a.leftT || 0) + 0.25) > 3 + a.temper * 5 && !slowRight(a, lanes(l.r)[l.lane + 1] - off(l))) want = l.lane + 1; } else a.leftT = 0;
    if (want < 0 || want === l.lane) return; const to = l.lane + Math.sign(want - l.lane), sh = lanes(l.r)[to] - off(l), wz = a.work && WORKS.ahead(L.map(q => lanes(q.r).length === n ? { ...q, lane: to } : q), a.cur, P.start, sf, 250); if (wz && wz.shut) return; a.blink = Math.sign(sh); if (!clear(a, a.call ? sh - a.sh : sh)) return; relane(a, to); a.slowT = a.leftT = 0; a.laneT = rush ? 1.2 : 2.5;
  }
  // the lane ends up ahead. get over when there's room. no room, wait at the barrels till somebody's nice. returns where to stop, or nothing
  function closing(a, sf, dt) {
    const w = a.work = WORKS.ahead(a.legs, a.cur, a.path.start, sf - 2, 70 + a.v * (5 + (1 - a.temper) * 5)); if (!w) return Infinity; const l = a.legs[a.cur], z = w.z;
    if (w.shut) {
      const to = l.lane + Math.sign(z.to - l.lane), R = lanes(l.r); a.wkT = (a.wkT || 0) - dt; if (l.r === z.r && a.wkT <= 0 && (Math.abs(a.sh) < 0.6 || a.v < 1)) { a.wkT = 0.2; const sh = R[to] - off(l) - a.sh; a.blink = Math.sign(sh); if ((w.at - sf > a.v * Math.abs(sh) / 1.5 || w.at < sf) && clear(a, sh)) { relane(a, to); a.wkT = 1; a.laneT = 2.5; return Infinity; } }
      return w.at - 18 > sf - 2 ? w.at - 18 : Infinity;      // already past the barrels? then just get out of there
    }
    // the zipper. whoever's got the open lane lets one in, then goes
    a.letC = (a.letC || 0) - dt; if (a.letT > 0) { a.letT -= dt; const o = a.letO; if (o.work && o.work.shut && !o.gone && o.mode === "lane") { const f = (o.x - a.x) * Math.sin(a.a) - (o.y - a.y) * Math.cos(a.a) - (a.len + o.len) / 2 - 2.2; if (f > -1.5) return sf + Math.max(0, f); } a.letT = 0; a.letC = 5; return Infinity; }
    if (a.letC <= 0 && w.at - sf < 60 && w.at - sf > -4) { const fx = Math.sin(a.a), fy = -Math.cos(a.a); let b = 30, who = null; for (const o of near(a.x, a.y, 32)) { if (o === a || o.mode !== "lane" || !o.work || !o.work.shut || o.work.z !== z || o.v > 5) continue; const dx = o.x - a.x, dy = o.y - a.y, f = dx * fx + dy * fy, g = f - (a.len + o.len) / 2; if (Math.abs(-dx * fy + dy * fx) < 5 && g > 2 + a.v * a.v / 6 && f < b) { b = f; who = o; } } if (who) { a.letO = who; a.letT = 5; } }
    return Infinity;
  }
  // no sense getting over if you'd just be stuck behind somebody
  function slowRight(a, sh) { const fx = Math.sin(a.a), fy = -Math.cos(a.a); return near(a.x, a.y, 45).some(o => { if (o === a || o.isPed || Math.abs((o.z || 0) - a.z) > 3) return false; const dx = o.x - a.x, dy = o.y - a.y; return dx * fx + dy * fy > 0 && Math.abs(-dx * fy + dy * fx - sh) < 1.8 && (o.vx || 0) * fx + (o.vy || 0) * fy < a.v * 0.85; }); }
  // is somebody with a siren coming up on us? anybody close, and anybody further back if we're on the same road. loud is everybody making noise right now, there's never many
  let loud = [], loudT = 0;
  function siren(a) {
    if (a.call) return false; for (const o of loud) { if (o === a || Math.abs((o.z || 0) - a.z) > 3) continue; const dx = a.x - o.x, dy = a.y - o.y, d = Math.hypot(dx, dy); if (d > 75) continue; const fx = Math.sin(o.a), fy = -Math.cos(o.a), al = dx * fx + dy * fy; if (al > 0 && (d < 38 || Math.abs(-dx * fy + dy * fx) < 9)) return true; } return false;
  }
  // over to the curb. if there's somebody in the next lane, keep rolling till there's a hole
  const curb = (a, l) => Math.max(0, l.r.w / 2 - a.wid / 2 - 0.1 - off(l));
  // where somebody with a siren drives: down the middle on a two lane, the fast lane on anything bigger, back in line to turn right
  function middle(a, l, sf) {
    const R = lanes(l.r), o = off(l), P = a.path; if (a.work || a.around || l.r.z) return 0; if (l.turn > 0 && P.start[a.cur + 1] - sf < 26 || a.cur && a.legs[a.cur - 1].turn && a.s - P.start[a.cur] < 9) return 0;
    if (!l.r.o && R.length < 2 && !l.r.med) return clamp(o - 2.3, -0.5, 0.1) - o; const e = R[0] - o; return Math.abs(a.sh - e) < 0.4 || a.clearL ? e : a.sh;
  }

  // ---------------------------------------------------------------- the bad ones
  // most people drive fine. BAD is the share that doesn't, and a.nuts is what's wrong with them:
  // late: half again too fast, on your bumper, on the horn, through the yellow, around you on a two lane
  // phone: wanders in the lane and looks down for a few seconds at a time. usually looks up before it hits something
  // lost: slow, brakes for nothing, blinker's been on since tuesday
  // nobody texts on a motorcycle, so those are only ever late, and the fast ones nearly always are. the slow stuff can only be lost
  const BAD = 0.14;
  function oddball(a) { if (a.spec.sway || a.spec.mass > 3 || Math.random() > (a.type === "badidea" ? 0.8 : a.type === "possum" ? 0.05 : BAD)) return; const t = a.spec.slow ? 1 : a.spec.bike ? 0 : Math.random(); a.nuts = t < 0.5 ? "late" : t < 0.8 ? "phone" : "lost"; a.temper = a.nuts === "late" ? 1 : a.nuts === "lost" ? 0 : a.temper; a.oddT = rand(2, 7); a.wrong = Math.random() < 0.5 ? 1 : -1; }
  const honk = (a, d) => { if ((a.hornT || 0) > clock) return; a.hornT = clock + rand(3, 7); SFX.horn(a, d); };
  // they looked down. what they'd have stopped for doesn't count till they look up. most look up just in time and stand on it. people on foot always get seen
  function eyes(a, sf, stop) {
    const o = a.lead, v = a.v, far = Math.min(stop - sf, o ? o.s - sf - o.vel * 1.2 : Infinity); if (o && o.who.isPed || !a.blind && far < v * v / 11 + 3) { a.text = 0; return stop; } a.lead = null; a.zip = null; return Infinity;
  }
  // around somebody slow, on the wrong side of the road, if there's a gap in what's coming
  function swing(a, sf) {
    const o = a.lead, l = a.legs[a.cur], P = a.path, R = lanes(l.r); if (!o || a.around || a.work || l.lane || l.r.o || l.r.med || l.r.z || R.length > 1 || a.v < 5 || o.vel < 3 || o.vel > a.v + 1 || o.s - sf > 14 || o.who.nuts === "late" || Math.abs(a.sh) > 0.8) return;
    const fx = Math.sin(a.a), fy = -Math.cos(a.a), need = 40 + a.v * 4; if (P.marks.some(m => m.line > sf - 5 && m.line < sf + need) || P.len < a.s + need) return; for (let s = 10; s < need; s += 10) { const q = loc(P, a.s + s, a.pi); if (q.hx * fx + q.hy * fy < 0.97) return; }
    for (const q of near(a.x + fx * 70, a.y + fy * 70, 90)) { if (q === a || q === o.who) continue; const dx = q.x - a.x, dy = q.y - a.y, al = dx * fx + dy * fy, la = -dx * fy + dy * fx; if (Math.abs(la) < l.r.w && al > -8 && al < (Math.sin(q.a) * fx - Math.cos(q.a) * fy < 0 && !q.parked ? 150 : (o.s - sf) + 40)) return; }
    const e = o.who, to = -(e.x - a.x) * fy + (e.y - a.y) * fx + a.sh - (a.wid + e.wid) / 2 - 0.9; if (off(l) + to < a.wid / 2 - l.r.w / 2) return; a.around = e; a.to = to; a.swing = clock + 7; honk(a, 0.5);
  }
  // swangin. a slab with nobody in front of it drifts from one side of its lane to the other, nice and slow
  const swang = a => Math.sin(clock * 1.15 + a.id) * a.spec.sway;
  const wander = a => { const s = Math.sin(clock * 0.8 + a.id * 1.7) * 0.6 + Math.sin(clock * 0.31 + a.id) * 0.5; return s * (a.text > 0 ? 1.1 : 0.55); };
  // what they feel like doing right now. runs when they look around, not every step
  function whim(a, sf, stop, t) {
    a.oddT -= t; const o = a.lead;
    if (a.nuts === "late") { swing(a, sf); if (a.lead && o.s - sf < 7 && (a.v > 2 || o.who === car && !(stop < sf + 12)) && o.vel < 14) honk(a, rand(0.3, 1)); }
    else if (a.nuts === "phone") {
      if (a.text > 0) { a.text -= t; stop = eyes(a, sf, stop); if (!(a.text > 0)) a.oddT = rand(3, 9); }
      else if (a.v > 5 && a.oddT < 0) { a.text = rand(1.5, 3.5); a.blind = Math.random() < 0.22; }
      // light's been green a while
      if (a.v < 0.2 && a.at && a.at.kind === "sig" && stop < sf + 3) a.nap = rand(2, 4.5); else if (a.nap > 0 && a.v < 0.5) { a.nap -= t; if (!o || o.s - sf > 6) { stop = Math.min(stop, sf + 0.3); for (const q of near(a.x, a.y, 14)) if (q.lead && q.lead.who === a && a.nap < 2) honk(q, 0.6); } } else a.nap = 0;
    } else if (a.oddT < 0) { a.tap = clock + rand(0.6, 1.6); a.oddT = rand(5, 13); if (Math.random() < 0.3) a.wrong = -a.wrong; }
    return stop;
  }

  // ---------------------------------------------------------------- behind the wheel
  function drive(a, n, dt) {
    if (!a.path) return false; if (a.rest > 0) a.rest -= dt; if (a.flip) return maneuver(a, dt); let P = a.path; const v = a.v; while (a.cur + 1 < a.legs.length && a.s > P.start[a.cur + 1]) a.cur++; const l = a.legs[a.cur]; a.r = l.r; a.i = l.i; a.d = l.d;
    if (P.len - a.s < AHEAD * 0.75 && !P.last) { const end = extend(a); P = a.path; if (end) P.last = 1; } if (P.last && (P.len - a.s < 4 || !seen(a.x, a.y, 6, 1.5))) return cars.splice(n, 1);      // the road leaves the map. go as soon as nobody's looking
    const sf = front(a), panic = a.panic > 0, heavy = a.spec.mass > 3; if (panic) a.panic -= dt; if (a.skipT > 0) a.skipT -= dt;
    // look around about 25 times a second, and at crossing traffic about 7. the hands and feet run every step
    let stop = a.stopS ?? Infinity; a.tk = (a.tk || 0) - dt; a.td = (a.td || 0) + dt;
    if (a.tk <= 0) {
      const t = a.td; a.td = 0; stop = panic ? Infinity : rules(a, sf, t); a.cfT = (a.cfT || 0) - t; if (a.at && !panic && stop > a.at.line) { if (a.cfT <= 0) { a.cfT = 0.12 + Math.random() * 0.06; a.cf = conflict(a, sf); } stop = Math.min(stop, a.cf ?? Infinity); } else { a.cf = Infinity; a.zip = null; }
      if (a.at && a.at.kind === "yield" && !a.inside && !panic && v > 5) stop = Math.min(stop, a.at.line + 5);
      const o = a.lead = leader(a, swath(a, a.len + 16 + v * 2.6), sf); if (o && a.at && !a.call && a.at.kind !== "merge" && a.at.kind !== "bend" && !a.inside && o.who.mode === "lane" && o.vel < 1.5 && o.s > a.at.line && o.s < a.at.jn + a.at.w + a.len + 3) stop = Math.min(stop, a.at.line);      // don't block the box
      if (!panic) stop = Math.min(stop, TRAINS.hold(a, sf, Math.max(20, v * v / 3.4 + 14), a.at && a.at.kind === "sig" ? stop : Infinity)); a.stopS = stop === Infinity ? undefined : stop; if (a.halt && !panic) { const h = pull_over(a, sf); if (h < stop) stop = h; a.stopS = stop === Infinity ? undefined : stop; } a.pulled = siren(a) && (a.shut = curb(a, l) > 0.5 && !clear(a, curb(a, l) - a.sh), true); a.tk = 0.03 + Math.random() * 0.02; if (a.legs.some(q => q.r._wk) && !panic) { stop = Math.min(stop, closing(a, sf, t)); a.stopS = stop === Infinity ? undefined : stop; } else a.work = null; if (!(a.work && a.work.shut)) lanework(a, sf, a.legs, a.lead, t); P = a.path; if (a.nuts && !panic) { stop = whim(a, sf, stop, t); a.stopS = stop === Infinity ? undefined : stop; }
    }
    const lead = a.lead, rush = a.nuts === "late" || !!a.call, gap = lead ? Math.max(0.01, lead.s + lead.vel * (clock - lead.t) - sf) : Infinity;

    if ((a.call ? v < 7 : a.shove > clock + 0.5) && lead && lead.who.mode === "lane" && gap < 22 && lead.who.pulled) lead.who.shove = a.call ? clock + 3 : a.shove - 0.02;      // no room to get by. they move up till there is
    // gas and brakes. ease off toward whatever's ahead, harder the closer it gets
    const pull = ((heavy ? 1.1 : 1.8) + a.temper * 0.8) * (a.wild || rush ? 1.6 : 1), b = rush ? 4 : 2.3, top = vmax(P, a.pi, a.s) * (panic ? 1.4 : 1); let v0 = top; if (a.swing && (!a.around || clock > a.swing)) a.swing = a.around = a.to = 0; if (a.around && !a.swing || a.back) v0 = Math.min(v0, 4); if (a.tap > clock) v0 = Math.min(v0, Math.max(3, top * 0.35)); if (a.back && Math.abs(a.sh) < 1) a.back = 0; if (a.lost > 1.4) v0 = Math.min(v0, 3); if (a.into) v0 = Math.min(v0, PARK.slow(a));
    const pulled = a.pulled; if (pulled) v0 = Math.min(v0, a.shove > clock ? 13 : a.shut ? 9 : 3); if (a.call && a.slowS < Infinity) { const d = a.slowS - sf; v0 = Math.min(v0, d > 0 ? Math.sqrt(72 + 3.6 * d) : 8.5); } let acc = v > v0 ? Math.max(-4.5, (v0 - v) * 2.5) : pull * (1 - (v / Math.max(v0, 0.5)) ** 4);
    const ease = (g, vo, s0, hw) => { const s = s0 + Math.max(0, v * hw + v * (v - vo) / (2 * Math.sqrt(pull * b))); acc = Math.min(acc, pull * (1 - (v / Math.max(v0, 0.5)) ** 4 - (s / Math.max(0.1, g)) ** 2)); };
    if (stop < Infinity) { const g = stop - sf; if (g < 0.35 && v < 1.2) acc = Math.min(acc, -3); else ease(g + 0.6, 0, 0.6, 0.15); }
    if (lead && !(panic && lead.who.isPed)) { const o = lead.who, still = !o.isPed && o.mode !== "lane" && o !== car && lead.vel < 0.5; ease(gap, lead.vel, o.isPed ? 2 : still ? 5.5 : a.call ? 4 : 1.9, o.isPed ? 0.5 : rush ? 0.35 : 1.25 - a.temper * 0.5); if (gap < 0.6) acc = Math.min(acc, -6); }
    if (a.zip && !panic) ease(a.zip.gap, a.zip.vel, 1.5, 0.8);
    acc = clamp(acc, -8.5, panic ? 5 : pull); a.acc = (a.acc || 0) + (acc - (a.acc || 0)) * Math.min(1, dt * (acc < -4 ? 20 : 7)); a.v = Math.max(0, v + a.acc * dt); if (a.v < 0.04 && a.acc < 0.05) a.v = 0;
    a.brake = a.acc < -0.7 || a.v < 0.15; if (a.v < 0.3 && stop < Infinity && a.at && stop > sf - 1 && a.cf < Infinity) a.waitT = (a.waitT || 0) + dt; else if (a.v > 2) a.waitT = 0; if (a.waitT > 14) { a.waitT = 6; a.skip = null; a.skipT = a.ghost = 3; }

    // stuck behind something that isn't moving: lean on the horn, then go around. if there's a person in it (you), they might just be waiting on a light
    if (a.v < (a.call && lead && lead.vel < 4 ? 6 : 0.4) && lead && gap < (a.call ? 16 : 8) && !(a.stopS < sf + gap)) {
      const o = lead.who; a.stuck = (a.stuck || 0) + dt; if (a.stuck > 1.8 && !a.honked) { a.honked = 1; if (o === car || o.isPed) SFX.horn(a, 0.3 + a.temper * 0.5); }
      if (o.isPed) { if (a.call && a.stuck > 0.3 && o.walk && !o.away) { const k = (o.x - a.x) * Math.cos(a.a) + (o.y - a.y) * Math.sin(a.a) < 0 ? -1 : 1; Object.assign(o, { flee: 1.2, fx: k * Math.cos(a.a), fy: k * Math.sin(a.a) }); a.stuck = 0; } if (a.stuck > 12) a.honked = a.stuck = 0; } else if (o.mode !== "lane") { a.jam = 1; const you = o === car || o.away, first = a.call ? 0.3 : you ? 3.2 : o.mode === "lot" ? 9 : 1.6; if (a.stuck > first) { a.stuck = first - 1; a.fails = pass(a, o, a.call || a.fails > 1) ? 0 : (a.fails || 0) + 1; if (a.fails > (you ? 22 : a.call ? 8 : 1 + (1 - a.temper) * 2)) turnBack(a); } } else if (a.call) { if (a.stuck > 0.8) { a.stuck = 0; if (!pass(a, o, 1) && (a.fails = (a.fails || 0) + 1) > 4) { a.fails = 0; a.skip = o; a.skipT = a.ghost = 3; } } } else if (o.jam && (o.v < 0.3 || o.flip)) {      // the siren goes around, wherever there's room
        a.jam = 1; if (o.flip && o.flip.g < 0 && gap < 4 && a.stuck > 0.5) giveRoom(a); else if (a.stuck > 2.5 + (1 - a.temper) * 2) { a.stuck = 2; turnBack(a); } } else if (a.stuck > 9 && Math.sin(a.a) * Math.sin(o.a) + Math.cos(a.a) * Math.cos(o.a) < 0.9) { a.skip = o; a.skipT = a.ghost = 3; a.stuck = 0; }      // two cars nosed into each other. somebody has to blink. ghost tells bump.js to let it
    } else if (a.v > 2) a.stuck = a.honked = a.jam = a.fails = 0; else if (!lead) a.jam = 0;
    if (a.around) { const o = a.around, dx = o.x - a.x, dy = o.y - a.y, al = dx * Math.sin(a.a) - dy * Math.cos(a.a); if (al < -(a.len + o.len) / 2 - 0.5 || Math.hypot(dx, dy) > 24 || o.gone) { a.around = null; a.to = 0; } }

    // the wheel. aim at a spot down the line and turn the front tires toward it
    const want = pulled ? a.shut ? a.sh : curb(a, l) : a.call && !a.around ? a.mid = middle(a, l, sf) : a.around ? a.to : a.nuts === "phone" && !a.work && a.v > 4 ? wander(a) : a.spec.sway && !a.work && !lead && a.v > 5 ? swang(a) : 0, most = a.back ? a.v * 0.7 : a.swing ? 3 : a.around ? a.v * 0.45 : a.call ? Math.min(3, 0.7 + a.v * 0.3) : Math.min(1.8, a.v * 0.24), rate = clamp((want - a.sh) * 1.1, -most, most); a.shv = (a.shv || 0) + (rate - (a.shv || 0)) * Math.min(1, dt * 4); a.sh += a.shv * dt;
    const fx = Math.sin(a.a), fy = -Math.cos(a.a), wb = a.len * 0.58; let rx = a.x - fx * a.len * REAR, ry = a.y - fy * a.len * REAR; const ld = clamp(a.v * 0.42 + wb * 0.7, wb * 0.9, 16), q = loc(P, a.s + ld, a.pi), sh = a.sh + a.shv * ld / Math.max(3, a.v), tx = q.x - q.hy * sh - rx, ty = q.y + q.hx * sh - ry;
    // something this short could whip around on its own nose, so it doesn't get all the wheel it's got
    const al = angDiff(Math.atan2(tx, -ty), a.a), full = Math.min(0.66, Math.atan(wb * 7.5 / Math.max(1, a.v * a.v)), a.len < 3 ? Math.atan(wb * 1.6 / Math.max(1, a.v)) : 1), aim = Math.abs(al) > 1.5 ? full * Math.sign(al) : clamp(Math.atan2(2 * wb * Math.sin(al), Math.max(1, Math.hypot(tx, ty))), -full, full); a.wheel = (a.wheel || 0) + clamp(aim - (a.wheel || 0), -dt * 2.6, dt * 2.6) * Math.min(1, 0.25 + a.v * 0.5);
    const yaw = a.v * Math.tan(a.wheel) / wb, step = a.v * dt; a.a += yaw * dt; const gx = Math.sin(a.a), gy = -Math.cos(a.a); rx += (fx + gx) / 2 * step; ry += (fy + gy) / 2 * step; const ox = a.x, oy = a.y; a.x = rx + gx * a.len * REAR; a.y = ry + gy * a.len * REAR; a.av = yaw;
    // where that put the back axle along the line
    { const c = loc(P, a.s + step, a.pi), e = (rx - c.x) * c.hx + (ry - c.y) * c.hy; a.s = clamp(a.s + step + clamp(e, -step * 0.6, step * 0.6 + 0.02), 0, P.len); const u = loc(P, a.s, c.i); a.pi = u.i; a.lost = Math.abs(-(rx - u.x) * u.hy + (ry - u.y) * u.hx - a.sh); }
    // height, and leaning on the springs
    // both axles sit on the road, so the car tips with an overpass instead of pushing its tires through it. k is only there for the odd step in the map
    const e = a.len * 0.32, zr = loc(P, Math.max(0, a.s + a.len * REAR - e), a.pi).z, zf = loc(P, Math.min(P.len, a.s + a.len * REAR + e), a.pi).z, rise = (zf - zr) / (2 * e), k = Math.min(1, dt * 14); a.z += rise * step; a.z += ((zf + zr) / 2 - a.z) * k; a.nose = (a.nose || 0) + (Math.atan(rise) - (a.nose || 0)) * k;
    a.pitch += (clamp(a.acc * 0.0035, -0.026, 0.018) - a.pitch) * Math.min(1, dt * 5); a.roll += (clamp(yaw * a.v * 0.007, -0.035, 0.035) * (a.spec.two ? 0 : 1) - a.roll) * Math.min(1, dt * 5); a.bob = 0;
    a.vx = (a.x - ox) / dt; a.vy = (a.y - oy) / dt;
    // blinkers, a few seconds before the turn. about one in seven down here doesn't bother
    let sig = 0; if (a.temper < 0.85) { const T = a.cur && a.legs[a.cur - 1].turn, l = a.legs[a.cur]; if (T && a.s - P.start[a.cur] < 25 && Math.abs(angDiff(Math.atan2(l.fx, -l.fy), a.a)) > 0.14) sig = T;      // finish this one before you say anything about the next one
      if (!sig) for (let j = a.cur; j < a.legs.length; j++) { if (P.start[j + 1] - sf > 14 + a.v * 3) break; if (a.legs[j].turn) { sig = a.legs[j].turn; break; } } if (!sig && (a.blink || a.around)) sig = a.around ? Math.sign(a.to) : a.blink; } if (a.laneT < 0.1 && Math.abs(a.sh) < 0.5) a.blink = 0; a.sig = rush ? 0 : a.nuts === "lost" ? a.wrong : sig;
    return true;
  }
  // stop short of whoever they came for. the closest the road gets to them, less a.halt.back
  function pull_over(a, sf) {
    const h = a.halt; if (Math.hypot(h.x - a.x, h.y - a.y) > 70) return Infinity; const W = swath(a, 85); let b = 1e9, k = 0; for (let i = 0; i < W.n; i++) { const d = Math.hypot(W.x[i] - h.x, W.y[i] - h.y); if (d < b) { b = d; k = i; } }
    return k < W.n - 1 && b < (h.r || 28) ? Math.max(sf - 0.5, W.s0 + k * 1.5 - h.back) : Infinity;
  }
  // around a wreck, or somebody parked in the road. never into a car coming the other way
  function pass(a, o, wide) {
    const l = a.legs[a.cur], fx = Math.sin(a.a), fy = -Math.cos(a.a), dx = o.x - a.x, dy = o.y - a.y, lat = -dx * fy + dy * fx + a.sh, s = Math.abs(Math.sin(o.a - a.a)), hw = s * o.len / 2 + (1 - s) * o.wid / 2, need = hw + a.wid / 2 + (a.call ? 0.3 : 0.7), edge = l.r.w / 2 - a.wid / 2 + (wide ? 2.8 : 0), ahead = dx * fx + dy * fy, me = off(l), L = lat - need, R = lat + need;
    const opts = [[L, me + L >= -edge], [R, me + R <= edge + 0.6]].filter(q => q[1]).sort((p, q) => Math.abs(p[0]) - Math.abs(q[0]));
    for (const [to] of opts) { if (!l.r.o && me + to < a.wid / 2 && near(a.x + fx * 25, a.y + fy * 25, 40).some(q => q !== a && q !== o && !q.isPed && q.spec && Math.hypot(q.vx, q.vy) > 1 && Math.sin(q.a) * fx - Math.cos(q.a) * fy < -0.5 && (q.x - a.x) * fx + (q.y - a.y) * fy > 0)) continue; if (near(o.x - fy * (to - lat), o.y + fx * (to - lat), 3).some(q => q !== o && q !== a && !q.isPed)) continue; if (wide && [-3, 0, 3, 6].some(d => BUMP.hits(a, a.x + fx * (ahead + d) - fy * (to - a.sh), a.y + fy * (ahead + d) + fx * (to - a.sh), a.a, 0.1))) continue; a.around = o; a.to = to; return true; }
    return false;
  }
  // no way by. work it back and forth like anybody would till it's pointed home. on a one way it only backs up, to get a run at going around.
  // it's still only steering and rolling, and it never rolls into anything. nobody gets to drive through what's in the way
  function turnBack(a) {
    if (a.flip) return true; if (a.rest > 0) return false; const l = a.legs[a.cur], p = a.cur && a.legs[a.cur - 1], S = a.path.start, out = p && p.uturn && a.s - S[a.cur] < 16 ? 1 : -1;      // halfway around the end of a dead end, home is the way it was going
    return begin(a, { one: l.r.o, back: 7, to: Math.atan2(l.fx * out, -l.fy * out), wait: 0.2 });
  }
  // the one in front needs to back up and we're on their bumper
  function giveRoom(a) { return !a.flip && !(a.rest > 0) && begin(a, { one: 1, back: 4, to: 0, wait: 0.2 }); }
  function begin(a, f) { a.flip = Object.assign(f, { g: -1, w: 0, go: 0, far: 0, t: 0, dud: 0 }); Object.assign(a, { v: 0, acc: 0, stopS: undefined, lead: null, zip: null, at: null, inside: false, around: null, to: 0, blink: 0, sig: 0, stuck: 0, waitT: 0 }); return true; }
  // roll it d meters with the wheel at w. d under zero is backing up
  function roll(a, p, w, d) { const h = p[2] + d * Math.tan(w) / (a.len * 0.58), k = a.len * REAR, fx = Math.sin(p[2]), fy = -Math.cos(p[2]), gx = Math.sin(h), gy = -Math.cos(h); return [p[0] - fx * k + (fx + gx) / 2 * d + gx * k, p[1] - fy * k + (fy + gy) / 2 * d + gy * k, h]; }
  // how far off the pavement the worst corner is. looks the streets up once
  function pavement(a) { const segs = query(a.x - 22, a.y - 22, a.x + 22, a.y + 22, "segs").filter(s => carOK(s.r)), ends = []; for (const r of new Set(segs.map(s => s.r))) for (const d of [1, -1]) if (!r.o && deadEnd(r, d)) { const n = d > 0 ? r.p.length - 2 : 0; ends.push([r.p[n], r.p[n + 1]]); }      // a dead end's round, there's more room there than the street says
    return ([x, y, h]) => { let m = 0; for (const [cx, cy] of BUMP.corners(BUMP.carBox(a, x, y, h))) { let b = 99; for (const s of segs) b = Math.min(b, Math.sqrt(segDist2(cx, cy, s.ax, s.ay, s.bx, s.by)) - s.r.w / 2); for (const [ex, ey] of ends) b = Math.min(b, Math.hypot(cx - ex, cy - ey) - 8.5); m = Math.max(m, b); } return m; }; }
  const WHEEL = [-0.62, -0.3, 0, 0.3, 0.62], LONG = 6, BIT = 0.5;
  // looks two moves ahead: every way to turn the wheel, forward and back, how far each one goes before it's in something, and which leaves it best off.
  // it thinks a little at a time, one slice a step, so it never costs a frame
  // the longer they're stuck the less they care about the grass
  function* plan(a, f) {
    const hit = BUMP.scene(a, LONG * 2 + 4), off = pavement(a), here = [a.x, a.y, a.a], o0 = Math.max(1.6 + clamp((f.t - 6) * 0.2, 0, 3.5), off(here)), bad = p => hit(...p) || off(p) > o0 + 0.01;
    const open = p => { let n = 0; for (; n < 5; n++) if (hit(p[0] + Math.sin(p[2]) * (n + 1), p[1] - Math.cos(p[2]) * (n + 1), p[2])) break; return n; };      // no good being pointed home with your nose on somebody's door
    const worth = p => { const e = Math.abs(angDiff(f.to, p[2])); return -e * 3 + (e < 0.9 ? open(p) * 0.5 : 0); };
    const moves = (from, g0) => { const l = []; for (const g of [1, -1]) if (g !== g0) for (const w of WHEEL) { if (from === here && f.no && f.no.has(g + "," + w)) continue; let p = from; for (let d = BIT; d <= LONG; d += BIT) { const q = roll(a, p, w, g * BIT); if (bad(q)) break; p = q; if (d === 1 || d === 2.5 || d === 4 || d === LONG) l.push({ g, w, go: d, p }); } } return l; };
    yield; const one = []; for (const g of [1, -1]) { one.push(...moves(here, -g)); yield; } for (const m of one) m.v = worth(m.p) - m.go * 0.04 - (m.g === f.g ? 0 : 0.1); one.sort((p, q) => q.v - p.v); let best = one[0] || null; yield;
    const pool = [...one.slice(0, 4), ...WHEEL.map(w => one.filter(m => m.g < 0 && m.w === w).sort((p, q) => q.go - p.go)[0]).filter(Boolean)]; for (const m of pool) { for (const q of moves(m.p, m.g)) { const v = worth(q.p) - (m.go + q.go) * 0.04 - 0.4; if (v > best.v) best = { ...m, v }; } yield; } return best;
  }
  function maneuver(a, dt) {
    const f = a.flip; f.t += dt; a.wheel = (a.wheel || 0) + clamp(f.w - (a.wheel || 0), -dt * 2.4, dt * 2.4); a.pitch *= 1 - Math.min(1, dt * 5); a.roll *= 1 - Math.min(1, dt * 5); a.brake = f.wait > 0; const stop = t => { a.v = a.vx = a.vy = a.av = 0; f.wait = t; f.go = f.far = 0; }, home = r => { a.flip = null; a.v = 0; a.stuck = a.waitT = 0; a.rest = r; return true; };
    if (f.wait > 0) { f.wait -= dt; a.v = a.vx = a.vy = a.av = 0; return true; }
    const back = () => { settle(a); while (a.cur && a.s < a.path.start[a.cur]) a.cur--; a.fails = 2; };
    if (!f.go) {                                         // stopped. what now?
      if (f.one) { if (f.did) { back(); return home(1.5); } f.did = 1; f.g = -1; f.w = 0; f.go = f.back; }
      else {
        if (!f.think && Math.abs(angDiff(f.to, a.a)) < 0.45 && !BUMP.blocked(a, a.x + Math.sin(a.a) * 2.5, a.y - Math.cos(a.a) * 2.5, a.a)) { a.flip = null; if (rejoin(a)) { a.jam = a.fails = a.stuck = 0; a.rest = 2; return true; } a.flip = f; }
        if (f.t < 45) { f.think = f.think || plan(a, f); const r = f.think.next(); if (!r.done) return true; f.think = null; f.pick = r.value; } else f.pick = null;
        const m = f.pick; if (!m) { a.jam = 1; f.no = null; if (f.t >= 45) { back(); return home(2); } if (f.dud++ % 3 === 0) SFX.horn(a, 0.3 + a.temper * 0.6); stop(0.5 + Math.random() * 0.6); return true; }      // boxed in. lean on the horn and look again
        f.dud = 0; f.g = m.g; f.w = m.w; f.go = m.go; f.far = 0; a.sig = Math.sign(m.g * m.w); f.wait = 0.12 + Math.abs(m.w - a.wheel) / 2.4; return true;      // turn the wheel, then go
      }
    }
    const left = f.go - f.far, top = Math.min(3.2, Math.sqrt(2 * 3 * Math.max(0.02, left))); a.v = Math.min(top, a.v + 2.6 * dt); const step = Math.min(left, a.v * dt), p = roll(a, [a.x, a.y, a.a], a.wheel, f.g * step);
    if (left < 0.005 || BUMP.blocked(a, ...p)) { if (f.far < 0.1) (f.no = f.no || new Set()).add(f.g + "," + f.w); stop(0.2 + (1 - a.temper) * 0.3); return true; }      // somebody pulled up while we were rolling
    a.vx = (p[0] - a.x) / dt; a.vy = (p[1] - a.y) / dt; a.av = (p[2] - a.a) / dt; a.x = p[0]; a.y = p[1]; a.a = p[2]; a.z += (groundAt(a.x, a.y, a.z).z - a.z) * Math.min(1, dt * 12); f.far += step; if (f.no && f.far > 0.5) f.no = null; if (f.go - f.far < 0.01) stop(0.15 + (1 - a.temper) * 0.25); return true;
  }

  // ---------------------------------------------------------------- getting on the road
  function start(a, r, i, d, t, v, lane) {               // t meters along that stretch
    const n = lanes(r).length; Object.assign(a, { r, i, d, legs: [leg(r, i, d, lane ?? (Math.random() < 0.6 ? n - 1 : Math.floor(Math.random() * n)))], cur: 0, path: null, s: 0, sh: 0, shv: 0, pi: 0, v: 0, acc: 0, wheel: 0, at: null, around: null, zip: null, stopS: undefined, stuck: 0, waitT: 0, arr: 0, lineT: 0, skipT: 0, blink: 0, flip: null }); extend(a);
    // stuff that's already on the road starts in the lane it's going to need
    a.s = clamp(t, 0, a.path.len); let j = 0; while (j + 1 < a.legs.length && a.legs[j].want < 0) j++; if (a.legs[j].want >= 0 && a.legs[j].lane !== a.legs[j].want && v === undefined && a.path.start[j + 1] < 90) { relane(a, Math.min(n - 1, a.legs[j].want)); a.sh = 0; }
    { const w = v === undefined && r._wk && WORKS.ahead(a.legs, a.cur, a.path.start, a.s - 4, 90); if (w && w.shut) { relane(a, w.z.to); a.sh = 0; } }      // nobody starts out behind the barrels
    const q = loc(a.path, a.s); if (v === undefined) { a.a = Math.atan2(q.hx, -q.hy); a.x = q.x + q.hx * a.len * REAR; a.y = q.y + q.hy * a.len * REAR; a.z = q.z; const m = a.path.marks.find(m => m.line > front(a) && m.kind !== "merge" && m.kind !== "main"); a.v = Math.min(vmax(a.path, q.i, a.s) * 0.85, m ? Math.sqrt(3 * (m.line - front(a))) : 99); } return a;
  }
  // a car that got knocked around eases back into its lane from wherever it ended up
  function resume(a, r, i, d, t, lane) { start(a, r, i, d, t, 1, lane); settle(a); a.v = clamp(a.vx * Math.sin(a.a) - a.vy * Math.cos(a.a), 0, 40); }
  // somebody just told them where to go. keep the piece they're on and the next one, forget the rest
  function reroute(a) { if (!a.path || a.flip) return; a.legs = a.legs.slice(0, a.cur + 2); a.legs[a.legs.length - 1] = { ...a.legs[a.legs.length - 1], pick: null }; extend(a); }
  return { oddball, drive, start, resume, reroute, turnBack, lanes, tick(dt) { clock += dt; if ((loudT -= dt) < 0) { loudT = 0.2; loud = cars.filter(c => c.siren && !c.hush && !c.dead); } } };
};
