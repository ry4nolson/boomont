// the green thing. a big fuzzy costume with lips, eyes that don't agree and a mane, and a comb that's way too big. you get it for doing "bad hair day" (missions.js).
// it goes over whoever you're playing as, so that's your own face in the mouth. it's built from numbers right here, to fit that person's bones, the first time somebody puts it on.
// people.js draws it: the person's bones go in one row, minus everything the costume covers, and the costume gets a row of its own right after.
// p.suit = 1 puts it on anybody. photo it's from: ryan's, and it stays with him.
"use strict";
const SUIT = (() => {
  const lin = h => [16, 8, 0].map(s => Math.pow((h >> s & 255) / 255, 2.2)), GREEN = lin(0xb0b886), PINK = lin(0xefa6bd), WHITE = lin(0xeceae4), BLACK = lin(0x0c0c0e), ROOT = lin(0x3b2115), TIP = lin(0x80502f);
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // how high over somebody's own head the hood goes, for car roofs (people.js)
  const OVER = 0.1;

  // ---------------------------------------------------------------- the shape. x is their left, y is up, z is ahead, in meters, standing how their model stands
  function sew(P, far) {
    let seed = 409; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, J = b => [P.J[b * 3], P.J[b * 3 + 1], P.J[b * 3 + 2]], V = [], idx = [];
    // one corner: where, color, which way it faces (or nothing, then it's worked out), how much fleece (0 is smooth), and up to four bones
    const put = (p, c, w, n = null, uv = null) => { w = w.filter(q => q[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4); const t = w.reduce((s, q) => s + q[1], 0) || 1; V.push({ p, c, n, uv: uv || [0.5, 0.5], w: w.map(q => [q[0], q[1] / t]) }); return V.length - 1; };
    // a sheet of corners, joined up. f(i / nu, j / nv) makes one. out of it comes smooth shading, and the two ends of a tube match
    function sheet(nu, nv, f, wrap) {
      const g = []; for (let i = 0; i <= nu; i++) { g.push([]); for (let j = 0; j <= nv; j++) g[i].push(f(i / nu, j / nv)); }
      const at = (i, j) => V[g[i][j]].p, sub = (a, b) => a.map((v, k) => v - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], given = !!V[g[0][0]].n, tri = []; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) tri.push([g[i][j], g[i + 1][j], g[i + 1][j + 1]], [g[i][j], g[i + 1][j + 1], g[i][j + 1]]);
      // which side is out. smooth pieces know already. a tube holds something, so its volume says. a patch faces ahead
      const mid = [0, 1, 2].map(k => at(0, 0)[k] / 2 + at(nu >> 1, nv)[k] / 2), flat = t => cross(sub(V[t[1]].p, V[t[0]].p), sub(V[t[2]].p, V[t[0]].p)); let out = 0; for (const t of tri) out += given ? dot(flat(t), V[t[0]].n) : wrap ? dot(flat(t), sub(V[t[0]].p, mid)) : flat(t)[2];
      for (const t of tri) out < 0 ? idx.push(t[0], t[2], t[1]) : idx.push(...t);
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const l = wrap ? (i - 1 + nu) % nu : Math.max(0, i - 1), r = wrap ? (i + 1) % nu : Math.min(nu, i + 1), v = V[g[i][j]]; if (!v.n) v.n = unit(cross(sub(at(r, j), at(l, j)), sub(at(i, Math.min(nv, j + 1)), at(i, Math.max(0, j - 1))))).map(q => out < 0 ? -q : q); }
    }
    const shade = (c, k) => c.map(v => v * k), joint = { hip: J(0), neck: J(4), head: J(5), knee: J(17), ankle: J(18), arm: J(7) }, B = P.m[0].geometry.attributes;
    // their head: where it stops and starts, and where the front of the face is. everybody's model has its neck in a different spot, so that's no help
    const skull = []; { const p = B.position.array, G = B.grp.array, I = B.skI.array, W = B.skW.array; for (let i = 0; i < G.length; i++) { if (G[i] > 4) continue; let w = 0; for (let k = 0; k < 4; k++) if (I[i * 4 + k] === 5) w += W[i * 4 + k] / 255; if (w > 0.8) skull.push([p[i * 3] / 12000, p[i * 3 + 1] / 12000, p[i * 3 + 2] / 12000]); } }
    const far_ = (k, s) => skull.reduce((m, p) => Math.max(m, p[k] * s), -9), top = far_(1, 1), hx = joint.head[0], hy = Math.max(top - 0.255, -far_(1, -1)), tall = clamp(top - hy, 0.15, 0.255), fz = skull.reduce((m, p) => p[1] > hy + tall * 0.2 && p[1] < hy + tall * 0.7 && Math.abs(p[0] - hx) < 0.05 ? Math.max(m, p[2]) : m, joint.neck[2] + 0.06);
    // louis is three people in a coat, so his hips are down by the floor
    joint.hip[1] = Math.max(joint.hip[1], joint.neck[1] * 0.6); joint.knee[1] = Math.max(joint.knee[1], joint.neck[1] * 0.28);

    // the robe. rings from the neck down: how high, how wide, how deep, how far ahead the middle is
    let side = 0.14, belly = 0.12; { const p = B.position.array, G = B.grp.array, I = B.skI.array; for (let i = 0; i < G.length; i++) { if (G[i] > 4 || I[i * 4] > 3) continue; const y = p[i * 3 + 1] / 12000; if (y < joint.hip[1] - 0.05 || y > J(3)[1] + 0.05) continue; side = Math.max(side, Math.abs(p[i * 3] / 12000)); belly = Math.max(belly, p[i * 3 + 2] / 12000); } }
    const sx = Math.abs(joint.arm[0]), W = Math.min(0.36, Math.max(sx + 0.075, side + 0.05)), D = Math.min(0.32, Math.max(0.2, belly + 0.05)), cz = joint.neck[2] * 0.4, hem = mix(joint.ankle[1], joint.knee[1], 0.2), low = J(0)[1] - 0.04;
    const RING = [[hy - 0.005, 0.125, 0.125, (joint.neck[2] + fz - 0.1) / 2], [joint.neck[1] + 0.02, 0.145, 0.135, joint.neck[2]], [joint.arm[1] + 0.075, sx - 0.005, 0.135, joint.neck[2] * 0.8], [joint.arm[1] - 0.01, sx + 0.06, 0.165, cz], [J(3)[1] - 0.06, W * 0.96, D * 0.92, cz * 0.5], [J(1)[1], W, D, 0], [joint.hip[1] - 0.05, W * 1.02, D, 0], [joint.knee[1], W * 1.03, D * 0.94, 0], [hem - 0.05, W * 0.98, D * 0.92, 0]];
    const ring = y => { let i = 0; while (i < RING.length - 2 && y < RING[i + 1][0]) i++; const a = RING[i], b = RING[i + 1], t = ss(0, 1, (a[0] - y) / (a[0] - b[0])) * 0.35 + clamp((a[0] - y) / (a[0] - b[0]), 0, 1) * 0.65; return [1, 2, 3].map(k => mix(a[k], b[k], t)); };
    // boxy, like a blanket with sleeves. a goes around from the front
    const around = (a, y, o = 0) => { const [w, d, z] = ring(y), s = Math.sin(a), c = Math.cos(a), q = 0.82, e = v => Math.sign(v) * Math.pow(Math.abs(v), q); return [e(s) * (w + o), y, z + e(c) * (d + o)]; };
    const spine = [0, 1, 2, 3, 4, 5], robeW = (p, extra = 0) => {
      const [x, y] = p, w = []; if (y >= low) { let i = 0; while (i < 4 && y > J(spine[i + 1])[1]) i++; const t = clamp((y - J(i)[1]) / (J(i + 1)[1] - J(i)[1]), 0, 1); w.push([i, 1 - t], [i + 1, t]); return w; }
      // below the hips each side goes with its own leg, and the middle hangs between them
      const l = ss(-W * 0.6, W * 0.6, x), leg = ss(low, low - 0.22, y) * 0.92, shin = ss(joint.knee[1] + 0.12, joint.knee[1] - 0.16, y) * 0.75; w.push([0, 1 - leg]); for (const [b, k] of [[16, l], [20, 1 - l]]) w.push([b, leg * k * (1 - shin)], [b + 1, leg * k * shin]); return w;
    };
    { const nu = far ? 16 : 44, nv = far ? 12 : 34, y0 = RING[0][0]; sheet(nu, nv, (u, v) => {
      const a = u * TAU, x0 = Math.sin(a) * W, front = Math.max(0, Math.cos(a)), slit = front > 0.3 && Math.abs(x0) < 0.1 ? Math.sqrt(1 - (x0 / 0.1) ** 2) * (joint.knee[1] + 0.05 - hem) : 0, y = mix(y0, hem - Math.max(0, -Math.cos(a)) * 0.05 + slit, v), fold = y < joint.hip[1] + 0.3 ? Math.sin(a * 7 + Math.sin(y * 5) * 1.3) * 0.007 : 0, p = around(a, y, fold + (R() - 0.5) * 0.004);
      return put(p, shade(GREEN, (0.93 + R() * 0.1) * (0.82 + 0.18 * ss(hem, hem + 0.35, y))), robeW(p), null, [u * 7, y * 4]);
    }, true); }
    // the sleeves. too long and too wide, that's the look. the end turns back in, down to the wrist, so you can't see up it
    for (const [b, k] of [[7, 1], [12, -1]]) {
      const a = J(b), e = J(b + 1), h = J(b + 2), f = J(b + 3), end = h.map((v, i) => mix(v, f[i], k > 0 ? 0.9 : 0.25)), nu = far ? 9 : 18, nv = far ? 7 : 19, d0 = unit(e.map((v, i) => v - a[i])), from = a.map((v, i) => v - d0[i] * 0.09), path = [from, a, e, h, end], L = path.map((q, i) => i ? Math.hypot(...q.map((v, j) => v - path[i - 1][j])) : 0), all = L.reduce((x, y) => x + y);
      sheet(nu, nv, (u, v_) => {
        const v = Math.min(1, v_ / 0.88), tuck = Math.max(0, v_ - 0.88) / 0.12; let s = v * all - tuck * 0.02, i = 1; while (i < 4 && s > L[i]) s -= L[i++]; const t = L[i] ? s / L[i] : 0, c = path[i - 1].map((q, j) => mix(q, path[i][j], t)), d = unit(path[Math.min(4, i + (t > 0.5 ? 1 : 0))].map((q, j) => q - path[Math.max(0, i - 1 - (t > 0.5 ? 0 : 1) + (t > 0.5 ? 0 : 1))][j])), x = unit(cross(d, [0, 0, 1])), z = cross(x, d), r = mix(mix(mix(0.05, 0.118, Math.sqrt(clamp(v / 0.16, 0, 1))), 0.102, ss(0.16, 0.5, v)), 0.122, ss(0.55, 0.9, v)) - ss(0.8, 1, v) * 0.05 - tuck * 0.036, w = u * TAU * k, wr = 1 + Math.sin(v * 34 + Math.sin(w) * 2) * 0.03 * ss(0.2, 0.5, v);
        const p = c.map((q, j) => q + (x[j] * Math.cos(w) * 1.05 + z[j] * Math.sin(w)) * r * wr), pre = v * all, A = L[1], E_ = A + L[2], H = E_ + L[3], w1 = ss(A - 0.07, A + 0.06, pre), w2 = ss(E_ - 0.07, E_ + 0.07, pre), w3 = ss(H - 0.02, H + 0.08, pre) * 0.6;
        return put(p, shade(GREEN, (0.93 + R() * 0.1) * (1 - tuck * 0.45)), [[b - 1, 1 - w1], [b, w1 * (1 - w2)], [b + 1, w2 * (1 - w3)], [b + 2, w3]], null, [u * 3, pre * 4]);
      }, true);
    }
    // the hood. an egg around their head with a hole in the front where the mouth is
    const C = [hx, hy + tall * 0.6, fz - 0.1], E = [0.165, 0.225, 0.185], roomy = (() => { const l = skull.filter(p => p[1] > hy).map(p => Math.hypot((p[0] - C[0]) / E[0], (p[1] - C[1]) / E[1], Math.min(0, p[2] - C[2]) / E[2])).sort((a, b) => a - b); return clamp((l[Math.floor(l.length * 0.97)] || 0) / 0.93, 1, 1.25); })(), M = [hx, hy + tall * 0.42], Z = Math.max(0.07, fz + 0.03 - C[2]), hole = q => { const s = Math.sin(q), c = Math.cos(q); return [c * 0.106, s * (s > 0 ? 0.084 : 0.098)]; }, headW = p => { const t = ss(hy - 0.05, hy + 0.06, p[1]); return [[5, t], [4, 1 - t]]; };
    E[0] *= mix(1, roomy, 0.8); E[1] *= roomy; E[2] *= roomy; const skin = d => { const l = 1 / Math.hypot(d[0] / E[0], d[1] / (d[1] < 0 ? E[1] * 1.05 : E[1]), d[2] / (d[2] > 0 ? Z : E[2])); return C.map((v, i) => v + d[i] * l); }, front = (x, y) => { const X = (x - C[0]) / E[0], Y = (y - C[1]) / (y < C[1] ? E[1] * 1.05 : E[1]); return [x, y, C[2] + Z * Math.sqrt(Math.max(0.03, 1 - X * X - Y * Y))]; };
    const line = d => 0.1 + Math.max(0, d[1]) * 0.36 - Math.max(0, -d[1]) * 0.5, rim = q => { const [x, y] = hole(q); return front(M[0] + x, M[1] + y); };
    { const nu = far ? 16 : 40, nv = far ? 8 : 18, back = unit([0, 0.12, -1]); sheet(nu, nv, (u, v) => { const q = -u * TAU, d0 = unit(rim(q).map((k, i) => k - C[i])), an = Math.acos(clamp(d0[0] * back[0] + d0[1] * back[1] + d0[2] * back[2], -1, 1)), s = Math.sin(an) || 1, d = d0.map((k, i) => (k * Math.sin((1 - v) * an) + back[i] * Math.sin(v * an)) / s), p = skin(d); return put(p, d[2] < line(d) - 0.12 ? shade(ROOT, 1.3) : shade(GREEN, 0.95 + R() * 0.1), headW(p), v > 0.99 ? back : null, [u * 5, v * 2.2]); }, true); }
    // the lips. the top one's most of it
    { const nu = far ? 16 : 40, nv = far ? 6 : 12; sheet(nu, nv, (u, v) => { const q = -u * TAU, s = Math.sin(q), t = v * TAU, up = ss(-0.5, 0.75, s), r = mix(0.024, 0.043, up), o = rim(q), [x, y] = unit(hole(q)), k = r * 0.55, a = Math.cos(t) * r, b = Math.sin(t) * mix(0.026, 0.045, up); const p = [o[0] + x * (k + a), o[1] + y * (k + a), o[2] - k * 0.5 - a * 0.45 + 0.012 + up * 0.012 + b]; return put(p, shade(PINK, (0.95 + R() * 0.06) * (Math.cos(t) < -0.6 ? 0.75 : 1)), headW(p), null, [u * 4, v * 0.6]); }, true); }
    // half a ball stuck on something. o is where, n is which way it faces
    const dome = (o, n, r, deep, col, w, nu, nv) => { const x = unit(cross([0, 1, 0.01], n)), y = cross(n, x); sheet(nu, nv, (u, v) => { const a = u * TAU, e = v * Math.PI / 2, m = [0, 1, 2].map(i => x[i] * Math.cos(a) * Math.cos(e) + y[i] * Math.sin(a) * Math.cos(e)); return put(o.map((q, i) => q + m[i] * r + n[i] * Math.sin(e) * deep), col, w, unit(m.map((q, i) => q * 0.8 + n[i] * (0.35 + Math.sin(e))))); }, true); };
    // the eyes. one's bigger, and they're not looking at the same thing
    for (const [x, y, r, px, py] of [[0.044, 0.222, 0.045, 0.006, -0.002], [-0.056, 0.206, 0.037, -0.007, -0.004]]) { const o = front(hx + x, Math.min(M[1] + y, C[1] + E[1] * 0.78)), n = unit([(o[0] - C[0]) / E[0] ** 2, (o[1] - C[1]) / E[1] ** 2 * 0.5, (o[2] - C[2]) / Z ** 2]), w = [[5, 1]], q = o.map((v, i) => v + n[i] * 0.001); dome(q, n, r, 0.017, WHITE, w, far ? 8 : 20, far ? 2 : 5); const s = unit(cross([0, 1, 0], n)); dome(q.map((v, i) => v + n[i] * 0.0115 + s[i] * px + (i === 1 ? py : 0)), n, r * 0.52, 0.0085, BLACK, w, far ? 7 : 16, far ? 1 : 4); }
    // the pocket, on their right. it's got a face too, and it's happier
    { const y0 = joint.hip[1] - 0.12, y1 = joint.hip[1] + 0.13, a0 = -1.08, a1 = -0.42, on = (u, v, o) => around(mix(a0, a1, u), mix(y0, y1, v), o), nrm = (u, v) => { const a = on(u - 0.05, v, 0), b = on(u + 0.05, v, 0); return unit(cross(b.map((q, i) => q - a[i]), [0, 1, 0])).map(q => -q); }, fix = n => n[2] < 0 ? n.map(q => -q) : n;
      sheet(far ? 3 : 9, far ? 3 : 9, (u, v) => { const e = Math.min(u, 1 - u, v) * 9, p = on(u, v, 0.004 + 0.016 * Math.min(1, e) + (v > 0.86 ? 0.014 : 0)); return put(p, shade(GREEN, (e < 0.5 ? 0.72 : 1.02) + R() * 0.06), robeW(p), null, [u * 0.8, v]); });
      for (const [u, v, r] of [[0.33, 0.74, 0.024], [0.68, 0.76, 0.029]]) { const n = fix(nrm(u, v)), o = on(u, v, 0.024), w = robeW(o); dome(o, n, r, 0.012, WHITE, w, far ? 6 : 14, far ? 1 : 4); dome([o[0] + n[0] * 0.008, o[1] - 0.005, o[2] + n[2] * 0.008], n, r * 0.55, 0.007, BLACK, w, far ? 5 : 12, far ? 1 : 3); }
      sheet(far ? 5 : 14, far ? 3 : 7, (u, v) => { const t = v * TAU, r = 0.024 * Math.pow(Math.sin(mix(0.08, 0.92, u) * Math.PI), 0.7), U = mix(0.06, 0.94, u), y = 0.5 - Math.sin(u * Math.PI) * 0.13, n = fix(nrm(U, y)), o = on(U, y, 0.02), p = [o[0] + n[0] * Math.sin(t) * r, o[1] + Math.cos(t) * r, o[2] + n[2] * Math.sin(t) * r]; return put(p, shade(PINK, 0.95 + R() * 0.06), robeW(o), unit([n[0] * Math.sin(t), Math.cos(t), n[2] * Math.sin(t)]), [u, v * 0.3]); }); }
    // the mane, ear to ear over the top and down the back. every tuft's a few flat blades that bend
    { const N = far ? 420 : 2300; let n = 0; while (n < N) {
      const a = R() * TAU, h = mix(-0.75, 1, Math.pow(R(), 0.8)), q = Math.sqrt(1 - Math.min(1, h * h)), d = [Math.cos(a) * q, h, Math.sin(a) * q], at = line(d); if (d[2] > at - R() * 0.12) continue; const edge = ss(at - 0.35, at - 0.02, d[2]);      // the front edge stands up the most
      const o = skin(d).map((v, i) => v - d[i] * 0.004), g = unit([d[0] + (R() - 0.5) * 0.75, d[1] * 0.9 + 0.25 * edge - 0.7 * Math.max(0, -d[2]) * (1 - edge) + (R() - 0.5) * 0.6, d[2] - 0.25 + edge * 0.3 + (R() - 0.5) * 0.6]), len = (0.055 + R() * 0.06 + edge * 0.022) * (h < -0.3 ? 0.75 : 1), w = (far ? 0.013 : 0.0036 + R() * 0.0034), s = unit(cross(g, unit([R() - 0.5, R() - 0.5, R() - 0.5]))), sag = len * (0.12 + R() * 0.3), P_ = (t, e) => o.map((v, i) => v + g[i] * len * t + s[i] * w * e - (i === 1 ? sag * t * t : 0)), nn = unit(d.map((v, i) => v + g[i] * 0.35 + (i === 1 ? 0.15 : 0))), k = 0.75 + R() * 0.5, c0 = shade(ROOT, k), c1 = shade(ROOT.map((v, i) => mix(v, TIP[i], 0.55)), k), c2 = shade(TIP, k * 1.1), W_ = headW(o), add = (t, e, c) => put(P_(t, e), c, W_, nn);
      const i0 = add(0, -1, c0), i1 = add(0, 1, c0), i4 = add(1, 0, c2); if (far) idx.push(i0, i1, i4); else { const i2 = add(0.55, -0.75, c1), i3 = add(0.55, 0.75, c1); idx.push(i0, i1, i3, i0, i3, i2, i2, i3, i4); } n++;
    } }

    const n = V.length, g = new THREE.BufferGeometry(), pos = new Int16Array(n * 3), nor = new Int8Array(n * 4), col = new Float32Array(n * 3), uv = new Float32Array(n * 2), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
    V.forEach((v, i) => { for (let e = 0; e < 3; e++) { pos[i * 3 + e] = Math.round(v.p[e] * 12000); nor[i * 4 + e] = Math.round(v.n[e] * 127); col[i * 3 + e] = v.c[e]; } uv.set(v.uv, i * 2); let left = 255; v.w.forEach((q, k) => { si[i * 4 + k] = q[0]; const b = k === v.w.length - 1 ? left : Math.round(q[1] * 255); sw[i * 4 + k] = b; left -= b; }); });
    const at = (k, a, s, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, s, norm)); at("position", pos, 3); at("normal", nor, 4, true); at("aCol", col, 3); at("uv", uv, 2); at("skI", si, 4); at("skW", sw, 4, true); at("grp", new Uint8Array(n), 1); g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(idx) : new Uint32Array(idx), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3); g.mouth = [...M, C[2]]; P.mouth = [...M, C[2], front(M[0], M[1] - 0.1)[2] + 0.05, around(0, M[1] - 0.24)[2], around(0, M[1] - 0.17)[2]]; return g;
  }

  // ---------------------------------------------------------------- what it's made of. one small picture of fleece, for the color and the bumps
  let inst = null, bones = null, shadow = null, mat = null; const made = new Map();
  function init(i, dress, depth) { inst = i; bones = dress; shadow = depth; }
  function fleece() {
    const c = document.createElement("canvas"), N = 256; c.width = c.height = N; const g = c.getContext("2d"); g.fillStyle = "#b4b4b4"; g.fillRect(0, 0, N, N); let s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) { const x = R() * N, y = R() * N, r = 3 + R() * 5, a = R() * TAU, k = 120 + Math.round(R() * 135); for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { const X = x + dx, Y = y + dy; if (X < -12 || Y < -12 || X > N + 12 || Y > N + 12) continue; g.strokeStyle = `rgba(${k},${k},${k},.42)`; g.lineWidth = 1.6 + r * 0.22; g.beginPath(); g.arc(X, Y, r, a, a + 2.4); g.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function stuff() {
    const map = fleece(); mat = patch(new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: 0.95, side: THREE.DoubleSide }), { folk: 1, suit: 1 }); const was = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => { was(sh, r); bones(sh); sh.vertexShader = sh.vertexShader.replace("attribute vec3 iShirt, iPants, iHair, iHat;", "attribute vec3 aCol;").replace(/vTint = grp[^;]*;/, "vTint = aCol * 1.9;"); sh.fragmentShader = sh.fragmentShader.replace("#include <roughnessmap_fragment>", "if (!gl_FrontFacing && vTint.g > vTint.r) diffuseColor.rgb *= 0.3;\n#include <roughnessmap_fragment>"); };
  }
  function meshOf(P, far) {
    let m = made.get(P); if (!m) made.set(P, m = []); if (m[far] && m[far].parent) return m[far]; if (!mat) stuff();
    const q = m[far] = inst(sew(P, far), mat, 9, [["iRow", 2]]); q.customDepthMaterial = shadow; q.whole = true; return q;
  }
  // what's left of them in there: a face, hands, shins and feet. the rest gets left out, so nobody's cape or belly comes through
  function body(P, far) {
    let m = made.get(P); if (!m) made.set(P, m = []); const at = 2 + far; if (m[at] && m[at].parent) return m[at];
    const was = P.m[far], G = was.geometry, A = G.attributes, p = A.position.array, I = A.skI.array, K = A.skW.array, J = (b, k) => P.J[b * 3 + k], n = A.grp.count, keep = new Uint8Array(n), ix = [], HANDS = P.tail ? [9, 14, 15] : [9, 10, 14, 15], knee = Math.max(J(17, 1), J(4, 1) * 0.28) + 0.2, [mx, my, mz] = meshOf(P, far).geometry.mouth;
    for (let i = 0; i < n; i++) { let hand = 0, big = 0, b = 0; const x = p[i * 3] / 12000, y = p[i * 3 + 1] / 12000, z = p[i * 3 + 2] / 12000; for (let k = 0; k < 4; k++) { const w = K[i * 4 + k]; if (HANDS.includes(I[i * 4 + k])) hand += w; if (w > big) { big = w; b = I[i * 4 + k]; } }
      if (hand > 76) keep[i] = 1; else if (b === 5 || b === 4) keep[i] = Math.abs(x - mx) < 0.14 && y > my - 0.15 && y < my + 0.14 && z > mz - 0.03 ? 1 : 0;
      else if (b > 15 && y < knee) { const o = b < 20 ? 16 : 20, t = clamp((J(o + 1, 1) - y) / (J(o + 1, 1) - J(o + 2, 1) || 1), 0, 1); keep[i] = b === o + 3 || Math.hypot(x - J(o + 1, 0) - (J(o + 2, 0) - J(o + 1, 0)) * t, z - J(o + 1, 2) - (J(o + 2, 2) - J(o + 1, 2)) * t) < 0.13 || b === o + 2 ? 1 : 0; } }
    const X = G.index.array; for (let i = 0; i < X.length; i += 3) if (keep[X[i]] && keep[X[i + 1]] && keep[X[i + 2]]) ix.push(X[i], X[i + 1], X[i + 2]);
    const g = new THREE.BufferGeometry(); for (const k in A) if (!A[k].isInstancedBufferAttribute) g.setAttribute(k, A[k]); g.setIndex(new THREE.BufferAttribute(new Uint16Array(ix), 1)); g.boundingSphere = G.boundingSphere; const q = m[at] = inst(g, was.material, 9, [["iRow", 4], ["iShirt", 3], ["iPants", 3], ["iHair", 3], ["iHat", 3]]); q.customDepthMaterial = shadow; return q;
  }
  // somebody's model went away (they're only around when they're close), so theirs goes too
  function drop(P) { const l = made.get(P); if (l) for (const m of l) if (m) { m.parent.remove(m); m.geometry.dispose(); m.dispose(); } made.delete(P); }

  // ---------------------------------------------------------------- wearing it
  let loan = 0; const won = () => !!SAVE.done.hair, on = () => (loan || won() && SAVE.suit) && !INK.on, worn = p => p.isPlayer ? on() : p.suit;
  function clear() { for (const l of made.values()) for (const m of l) if (m) m.count = 0; }
  const M = new THREE.Matrix4();
  // from is the mesh their body just went in, n which one, row is their bones. cutoff is the car's floor and door. gives back how many rows it used
  function wear(P, from, n, row, buf, far, cutoff = 0, squash = 0) {
    const W = 300, m = meshOf(P, far ? 1 : 0), o = row * W, to = o + W; if (m.count >= m.max) return 0; buf.copyWithin(to, o, to); const i = m.count++; from.getMatrixAt(n, M); m.setMatrixAt(i, M); m.A.iRow.setXY(i, row + 1, cutoff);
    // under a roof the hood gets mashed down
    if (squash) { const q = to + 60, y = P.J[16]; for (let r = q; r < q + 12; r += 4) { buf[r + 3] += buf[r + 1] * y * (1 - squash); buf[r + 1] *= squash; } }
    return 1;
  }
  const finish = done => { for (const l of made.values()) for (const m of l) if (m && (m.count || m.src)) done(m); };

  // ---------------------------------------------------------------- combing. somebody stood still in this thing gets bored and does their beard
  const fat = P => !!P.mouth && P.mouth[4] - P.mouth[3] > 0.05, lost = (p, P) => !p.bend && worn(p) && fat(P);      // with his arms down the comb's inside there with him
  // the elbow's out, the back of the hand's up, and the comb goes straight across in front of the bottom lip, teeth down
  function comb(p, a, setQ, aim, { P, two }) {
    const J = P.J, s = Math.sin(U.uT.value * 3.4), d = (a, b) => Math.hypot(J[a * 3] - J[b * 3], J[a * 3 + 1] - J[b * 3 + 1], J[a * 3 + 2] - J[b * 3 + 2]), [mx, my, , lip, , neck = 0] = P.mouth || [J[15], J[16] + 0.1, 0, J[17] + 0.18], L1 = d(12, 13), L2 = d(13, 14);
    const w = [mx - 0.175, my - (fat(P) ? 0.095 : 0.155) + s * 0.04, (fat(P) ? lip : Math.max(lip, neck + 0.055)) + 0.005 - s * 0.01];      // louis is wider than his arms are long, so his goes up over the top of him
    const h = unit([0.35, -0.12 + s * 0.1, 1]), c = unit([1, (fat(P) ? 0.32 : 0.06) + s * 0.08, -0.12]); two(12, [J[36], J[37], J[38]], w, L1, L2, [-1, 0.1, -0.15], -1);
    const X = h.map(v => -v), Y = unit(cross(c, X)), Z = cross(X, Y); BQ.setFromRotationMatrix(BM.makeBasis(BV[0].set(...X), BV[1].set(...Y), BV[2].set(...Z))); for (const b of [14, 15]) setQ(b, BQ.x, BQ.y, BQ.z, BQ.w); setQ(5, 0.05 + s * 0.03, 0.04, 0.03, 1); aim(7, 1, 1, [0.42, -1, 0.06]); aim(8, 1, 1, [0.16, -1, 0.16]); aim(9, 1, 1, [0.02, -1, 0.14]); aim(10, 1, 1, [-0.05, -1, 0.2]);      // the other arm stays out of the blanket
  }
  const BQ = new THREE.Quaternion(), BM = new THREE.Matrix4(), BV = [0, 1, 2].map(() => new THREE.Vector3());
  // arms can't hang straight down past that much blanket
  function wide(T) { for (const [b, t] of [[7, 0.2], [12, -0.2]]) { const o = b * 4, c = Math.cos(t), s = Math.sin(t), [x, y, z, w] = T.subarray(o, o + 4); T[o] = c * x - s * y; T[o + 1] = c * y + s * x; T[o + 2] = c * z + s * w; T[o + 3] = c * w - s * z; } }
  // ---------------------------------------------------------------- combing somebody else (missions.js). every press is one good pull, and it knots back up if you quit
  let job = null; const press = () => !!(keys.fire || keys.punch || mouse.down || touch.fire || touch.punch || pad.punch || pad.gas > 0.5);
  const tag = on => { if (!touch.on) return; $("t-door").hidden = !!on; if (on) { $("t-gas").hidden = false; $("t-gas").textContent = $("t-hb").textContent = "comb"; } else touch.was = touch.armed = null; };
  const SNAG = ["there's a french fry in here", "that's not his hair. whose hair is that", "found a pen", "it's coming loose. don't stop"];
  function groom(p, fluff) { if (!p) { if (job) { job = null; tag(0); HUD.meter("", null); player.bend = null; player.prop = 0; } return; } job = { p, fluff, k: 0, was: true, pull: 0, n: 0 }; tag(1); player.prop = "comb"; player.bend = tug; HUD.toast(touch.on && !pad.on ? "tap comb, over and over" : pad.on ? "tap x, over and over" : "tap space, over and over", 4); }
  function tug(p, a, setQ, aim) { const s = job ? job.pull : 0; aim(12, -1, 1, [-0.25, 0.1 - s * 0.35, 1]); aim(13, -1, 1, [-0.1, 0.55 - s * 0.7, 1]); aim(14, -1, 1, [0.3, 0.5 - s * 0.5, 1]); }
  hooks.step.push(dt => {
    if (!job) return; if (car !== player || GAME.S.dead || GAME.S.busted) return groom(null); GAME.S.gun = "fist"; player.prop = "comb"; const b = press(); job.pull = Math.max(0, job.pull - dt * 5); job.k = Math.max(0, job.k - dt * 0.05);
    if (b && !job.was) { job.k = Math.min(1, job.k + 0.072); job.pull = 1; job.n++; job.fluff(7); SFX.thud(job.p.x, job.p.y); if (job.n % 4 === 0) HUD.toast(SNAG[(job.n / 4 - 1) % SNAG.length], 2); } job.was = b; HUD.meter("combed", job.k * 100);
  });
  let still = 0, seen = false; hooks.step.push(dt => {
    const you = on(), foot = car === player; if (you !== seen) { seen = you; NET.hello(); HUD.dirty(); } if (job) return; if (player.prop === "comb" && (!you || player.gun || !foot)) player.prop = 0; else if (you && foot && !player.gun && !player.prop) player.prop = "comb";
    const s = GAME.S, busy = !you || !foot || player.gun || player.down || s.carry || s.mount || s.enter || player.pose || player.amp > 0.05 || Math.hypot(player.vx, player.vy) > 0.2 || player.hop || player.bend && player.bend !== comb; still = busy ? 0 : still + dt; const want = still > 2.5 && (still - 2.5) % 11 < 6; if (want) player.bend = comb; else if (player.bend === comb) player.bend = null;
    if (was !== won() + "|" + SAVE.suit) ui();
  });
  let was = ""; const row = $("suit-row"), but = $("o-suit");
  function ui() { was = won() + "|" + SAVE.suit; row.hidden = !won(); but.textContent = SAVE.suit ? "the green thing" : "none"; }
  but.onclick = () => { SAVE.suit = SAVE.suit ? 0 : 1; save(); ui(); };
  return { init, cloth() { if (!mat) stuff(); return mat; }, body, wear, worn, clear, finish, drop, comb, lost, wide, OVER, ui, groom, get job() { return job; }, lend(v) { if (!v) groom(null); loan = v ? 1 : 0; if (!v && player.bend === comb) player.bend = null; }, get on() { return !!on(); }, get sleeve() { return on() ? "#a9b07c" : null; } };
})();
