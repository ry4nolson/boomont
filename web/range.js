// the gun ranges the city put in the parks. somebody online said we forgot them. there's three, and each one's right next to somebody who was there first.
// stand on the yellow line and it's 30 seconds with the city's pistol. it works with missions off, and it's never a crime. bullseyes and junk only: never a person, or a picture of one.
// the name, the signs and the neighbors are all made up. where they are is SITES, what's worth what is KIND, what the neighbors say is SAID.
"use strict";
const RANGE = (() => {
  let S = null; const NAME = "family fun range", D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), SECS = 30, MAG = 12, GOAL = 409;
  // x and y are where you stand, a is which way you shoot (0 is north). u is meters to the right of there, v is meters ahead
  const SITES = [{ x: -2597, y: -1669, a: 0, by: "bday" }, { x: -212, y: 557, a: Math.PI, by: "yoga" }, { x: -2645, y: 685, a: 0, by: "birds" }];
  for (const s of SITES) { s.r = [Math.cos(s.a), Math.sin(s.a)]; s.f = [Math.sin(s.a), -Math.cos(s.a)]; s.party = at(s, 12, -3); }
  function at(s, u, v) { return { x: s.x + s.r[0] * u + s.f[0] * v, y: s.y + s.r[1] * u + s.f[1] * v }; }
  const into = (s, p) => { const x = p.x - s.x, y = p.y - s.y; return [x * s.r[0] + y * s.r[1], x * s.f[0] + y * s.f[1]]; }, rect = (s, a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]].flatMap(([u, v]) => { const q = at(s, u, v); return [q.x, q.y]; });
  const EDGE = [-9, 19, -8, 34], under = (x, y) => SITES.some(s => { const [u, v] = into(s, { x, y }); return u > EDGE[0] && u < EDGE[1] && v > EDGE[2] && v < EDGE[3]; });      // no trees in here

  // ---------------------------------------------------------------- the signs. one 512 by 256 picture
  const W = 512, H = 256, CELL = { name: [0, 0, 512, 112], rules: [0, 112, 256, 144], bday: [256, 112, 256, 48], yoga: [256, 160, 256, 48], birds: [256, 208, 256, 48] };
  function sheet() {
    return TEX.canvas(W, H, g => {
      const F = k => `800 ${k}px "Barlow Condensed", "Arial Narrow", sans-serif`, line = (t, x, y, f, max, col) => { g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, x, y); };
      const card = (k, bg, edge) => { const [x, y, w, h] = CELL[k]; g.fillStyle = bg; g.fillRect(x, y, w, h); g.strokeStyle = edge; g.lineWidth = 3; g.strokeRect(x + 4, y + 4, w - 8, h - 8); return [x + w / 2, y]; }; g.textAlign = "center"; g.textBaseline = "middle";
      { const [x, y] = card("name", "#1f4a2c", "#f0dfae"); line("boomont parks & wreck presents", x, y + 21, 24, 470, "#f0dfae"); line("family fun range", x, y + 60, 60, 470, "#ffffff"); line("yes, here. we voted on it.", x, y + 95, 24, 470, "#ffd23f"); }
      { const [x, y] = card("rules", "#f4f1e6", "#b3261e"); line("range rules", x, y + 25, 34, 230, "#b3261e"); ["shoot that way.", "not the other way.", "the gun's on a chain.", "no running."].forEach((t, i) => line(t, x, y + 55 + i * 23, 23, 230, "#23262c")); }
      { const [x, y] = card("bday", "#ff6fa8", "#ffffff"); line("happy 40.9th birthday", x, y + 25, 32, 232, "#ffffff"); } { const [x, y] = card("yoga", "#6a4a8c", "#e6d8f4"); line("yoga in the park. find peace", x, y + 25, 30, 232, "#ffffff"); } { const [x, y] = card("birds", "#3a5a2c", "#f0dfae"); line("bird watching club. shhh", x, y + 25, 30, 232, "#f0dfae"); }
    });
  }

  // ---------------------------------------------------------------- what's standing there
  // before the map gets indexed: a dirt lane, and nothing else gets put there
  function build(map) { for (const s of SITES) map.areas.push({ k: "farm", own: 1, p: rect(s, -5.6, 5.6, 1.4, 28) }, { k: "clear", own: 1, p: rect(s, ...EDGE) }); }
  const mine = (c, p) => c.i === Math.floor(p.x / 250) && c.j === Math.floor(p.y / 250);
  function place(c) { for (const s of SITES) if (mine(c, s)) for (const [u, v, k] of [[-5, 2, 1], [5, 13, 1], [-5, 22, 1], [12, -2, 0.8]]) c.lamps.push({ ...at(s, u, v), z: 4, wall: 15, lot: 1, rgb: [2.6 * k, 2.3 * k, 1.7 * k] }); }
  function raise(c, { loose, box, bucket }) {
    for (const s of SITES) {
      if (!mine(c, s)) continue; const A = s.a, kit = bucket("kit"), { blob, limb, quad, P, V } = CROWBAR.shaper(kit, (u, v) => at(s, u, v), s.r, s.f), WD = [0.44, 0.3, 0.17], WT = [0.92, 0.9, 0.84], ST = [0.5, 0.52, 0.55], YL = [0.95, 0.68, 0.06], BK = [0.05, 0.05, 0.06]; let sd = 409; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const B = (u, h, v, w, t, l, col, turn = 0) => { const q = at(s, u, v); box(q.x, h, q.y, w, t, l, A + turn, "kit", col); }, put = (k, u, v, hw, hl, ht, draw, o) => { const q = at(s, u, v); loose(k, q.x, q.y, A, hw, hl, ht, draw, o); };
      // a sign you read walking up to it, so it looks back at you
      const sign = (k, u, v, w, h0) => { const [x, y, cw, ch] = CELL[k], e = 1, h = w * ch / cw, U0 = (x + e) / W, U1 = (x + cw - e) / W, V1 = 1 - (y + e) / H, V0 = 1 - (y + ch - e) / H, Q = (i, z, a, b) => { const q = at(s, u + i * w / 2, v); return [q.x, z, q.y, a, b]; }; bucket("range").quad(Q(-1, h0, U0, V0), Q(1, h0, U1, V0), Q(1, h0 + h, U1, V1), Q(-1, h0 + h, U0, V1), [-s.f[0], 0, -s.f[1]], [0.98, 0.98, 0.98]); };
      const board = (k, u, v, w, h0) => { const h = w * CELL[k][3] / CELL[k][2]; put("sign", u, v, w / 2, 0.08, h0 + h, () => { for (const e of [-1, 1]) B(u + e * w * 0.42, 0, v + 0.06, 0.1, h0 + h, 0.1, WD); B(u, h0 - 0.05, v, w + 0.1, h + 0.1, 0.06, WD); sign(k, u, v - 0.04, w, h0); }, { keep: 0.93, hard: 1.5, col: WD }); };
      board("name", -5.4, -0.6, 4.4, 1.15); board("rules", -6.4, -4, 1.7, 0.75); board(s.by, 12.4, 1.6, 4.6, 1.75);
      // the line you stand on, and three tables with a wall between each one
      B(0, 0.02, 0, 8.4, 0.03, 0.12, YL); for (const u of [-2.8, 0, 2.8]) put("table", u, 0.95, 1.3, 0.3, 0.95, () => { B(u, 0.86, 0.95, 2.6, 0.07, 0.6, WD); for (const e of [-1.15, 1.15]) for (const f of [-0.2, 0.2]) B(u + e, 0, 0.95 + f, 0.08, 0.86, 0.08, WD); B(u + 0.75, 0.93, 0.95, 0.3, 0.13, 0.2, [0.7, 0.12, 0.08]); B(u + 0.4, 0.93, 1.02, 0.18, 0.08, 0.13, YL); }, { keep: 0.93, hard: 1.2, col: WD });
      // the shelf the little junk sits on, and rails for the paper ones
      put("shelf", 0, 12, 4.2, 0.2, 0.85, () => { B(0, 0.78, 12, 8.4, 0.07, 0.42, WD); for (const u of [-3.9, -1.3, 1.3, 3.9]) B(u, 0, 12, 0.12, 0.78, 0.3, WD); }, { keep: 0.93, hard: 1.2, col: WD }); for (const v of [21.9, 23.9]) B(0, 0.03, v, 10, 0.07, 0.1, ST);
      // the pile of dirt that stops it all. three pieces, lumpy, and you can drive through it if you mean it
      for (const m of [-1, 0, 1]) put("berm", m * 4.4, 29.6, 2.2, 2, 2.6, () => {
        const lump = (u, v) => (Math.sin(u * 1.7 + s.x) * 0.2 + Math.sin(u * 0.63 + 1) * 0.28 + Math.sin(v * 2.1 + u) * 0.1), tall = (u, k) => Math.max(0.02, Math.sin(k * Math.PI) ** 0.75 * (2.5 + lump(u, k * 4)) * Math.min(1, (7.2 - Math.abs(u)) / 1.6)), pt = (i, j) => { const u = (m - 0.5) * 4.4 + i * 0.55, k = j / 8, uu = u; return [uu, tall(u, k), 27.4 + k * 4.6]; }, nrm = (i, j) => { const a = pt(i - 1, j), b = pt(i + 1, j), d = pt(i, Math.max(0, j - 1)), e = pt(i, Math.min(8, j + 1)); return V(-(b[1] - a[1]) / 1.1, 1, -(e[1] - d[1]) / (e[2] - d[2])); };
        for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], k = 0.95 + R() * 0.08; quad(q.map(e => P(...pt(...e))), q.map(e => nrm(...e)), [0.3 * k, 0.19 * k, 0.1 * k]); }
      }, { keep: 0.5, hard: 5, col: [0.32, 0.2, 0.11] });
      // between you and the neighbors: a rope of caution tape. that's all of it
      for (const v of [-3.4, 0, 3.4]) put("tape", 6.6, v, 0.1, 1.7, 1.05, () => { B(6.6, 0, v - 1.7, 0.07, 1.05, 0.07, ST); for (let i = 0; i < 9; i++) B(6.6, 0.82, v - 1.5 + i * 0.378, 0.015, 0.09, 0.378, i % 2 ? BK : YL); }, { keep: 0.98, hard: 0.5, col: YL });
      // whoever was here first
      if (s.by === "bday") {
        put("table", 12, -3, 1.3, 0.6, 1.1, () => { B(12, 0.72, -3, 2.6, 0.06, 1.1, [1, 0.42, 0.62]); B(12, 0.5, -3.55, 2.6, 0.24, 0.02, [1, 0.5, 0.68]); B(12, 0.5, -2.45, 2.6, 0.24, 0.02, [1, 0.5, 0.68]); for (const e of [-1.1, 1.1]) B(12 + e, 0, -3, 0.1, 0.72, 0.8, WD); limb([12, 0.78, -3], [12, 0.95, -3], 0.26, 0.26, WT, 16); limb([12, 0.94, -3], [12, 0.955, -3], 0.27, 0.01, [1, 0.6, 0.75], 16); limb([12, 0.95, -3], [12, 1.07, -3], 0.16, 0.16, [1, 0.75, 0.84], 14); limb([12, 1.06, -3], [12, 1.075, -3], 0.165, 0.01, WT, 14); for (let i = 0; i < 4; i++) { const a = i * 1.57, x = 12 + Math.cos(a) * 0.09, z = -3 + Math.sin(a) * 0.09; limb([x, 1.07, z], [x, 1.17, z], 0.01, 0.01, [0.2, 0.5, 0.9], 5); blob(x, 1.19, z, 0.012, 0.022, 0.012, [3, 1.7, 0.4], 6, 4); }
          for (const [u, v, w, h, col, rib] of [[11.05, -3.1, 0.36, 0.26, [0.2, 0.45, 0.85], YL], [12.95, -2.85, 0.3, 0.34, [0.25, 0.65, 0.3], WT], [12.75, -3.3, 0.24, 0.18, YL, [0.85, 0.1, 0.1]]]) { B(u, 0.78, v, w, h, w, col); B(u, 0.775, v, w + 0.012, h + 0.012, 0.05, rib); B(u, 0.775, v, 0.05, h + 0.012, w + 0.012, rib); } }, { keep: 0.92, hard: 1.2, col: [1, 0.45, 0.65] });
        [[16.2, -4.4], [15.6, 1.2], [9.2, 1.3]].forEach(([u, v], n) => put("balloons", u, v, 0.15, 0.15, 2.4, () => { B(u, 0, v, 0.18, 0.12, 0.18, ST); for (let i = 0; i < 4; i++) { const a = i * 1.6 + n, x = u + Math.cos(a) * 0.24, z = v + Math.sin(a) * 0.24, y = 1.95 + (i * 37 % 5) * 0.11; limb([u, 0.1, v], [x, y - 0.24, z], 0.006, 0.006, WT, 3); blob(x, y, z, 0.18, 0.23, 0.18, [[0.9, 0.1, 0.12], [0.1, 0.35, 0.85], [1, 0.72, 0.06], [0.95, 0.25, 0.55]][(i + n) % 4], 12, 8); } }, { keep: 0.99, hard: 0.4, col: [0.95, 0.3, 0.5] }));
      } else if (s.by === "yoga") { for (const [i, [u, v]] of SPOT.yoga.entries()) B(u, 0.03, v, i ? 0.7 : 0.8, 0.025, 1.9, [[0.42, 0.2, 0.55], [0.1, 0.45, 0.5], [0.85, 0.32, 0.2], [0.2, 0.42, 0.75]][i]); put("cooler", 9.2, -0.6, 0.3, 0.2, 0.4, () => { B(9.2, 0, -0.6, 0.6, 0.32, 0.38, [0.12, 0.35, 0.7]); B(9.2, 0.32, -0.6, 0.63, 0.07, 0.41, WT); }, { keep: 0.97, hard: 0.8, col: WT });
      } else {
        for (const [u, v] of [[10.2, -1], [14.2, -1.4]]) put("scope", u, v, 0.35, 0.35, 1.6, () => { for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5; limb([u + Math.cos(a) * 0.42, 0, v + Math.sin(a) * 0.42], [u, 1.28, v], 0.018, 0.022, BK, 6); } limb([u, 1.25, v - 0.28], [u, 1.5, v + 0.34], 0.045, 0.075, [0.12, 0.2, 0.14], 12); limb([u, 1.5, v + 0.34], [u, 1.502, v + 0.345], 0.07, 0.01, [0.25, 0.4, 0.6], 12); }, { keep: 0.97, hard: 0.8, col: BK });
        put("birdhouse", 16.4, 0.6, 0.2, 0.2, 2.2, () => { B(16.4, 0, 0.6, 0.09, 1.7, 0.09, WD); B(16.4, 1.7, 0.6, 0.34, 0.36, 0.34, [0.75, 0.18, 0.14]); B(16.4, 2.06, 0.6, 0.46, 0.05, 0.46, WT); limb([16.4, 1.9, 0.42], [16.4, 1.9, 0.425], 0.06, 0.06, BK, 10); limb([16.4, 1.9, 0.43], [16.4, 1.9, 0.419], 0.06, 0.001, BK, 10); }, { keep: 0.97, hard: 0.8, col: WD });
      }
    }
  }

  // ---------------------------------------------------------------- things to shoot at. h is how high the middle is, w and t are half its size, pts is what it's worth
  const RING = [[0.07, 25], [0.16, 15], [0.27, 10], [0.4, 5]];      // the paper one pays by where you hit it
  const KIND = {
    paper: { w: 0.4, t: 0.4, h: 1.5, make({ box, pile }) {
      const N = 28, disc = (r0, r1, col) => { for (let i = 0; i < N; i++) { const p = (r, k) => [Math.cos(k / N * TAU) * r, 1.5 + Math.sin(k / N * TAU) * r, -0.026]; if (r0) pile.quad(p(r0, i), p(r1, i), p(r1, i + 1), p(r0, i + 1), [0, 0, -1], col); else pile.tri([0, 1.5, -0.026], p(r1, i), p(r1, i + 1), [0, 0, -1], col); } };
      box(0, 0.98, 0, 1, 1.04, 0.04, [0.9, 0.87, 0.78]); disc(0, RING[0][0], [0.95, 0.72, 0.05]); disc(RING[0][0], RING[1][0], [0.75, 0.04, 0.04]); disc(RING[1][0], RING[2][0], [0.95, 0.95, 0.92]); disc(RING[2][0], RING[3][0], [0.05, 0.12, 0.35]); for (const e of [-0.46, 0.46]) box(e, 0.05, 0.05, 0.07, 1.98, 0.05, [0.42, 0.29, 0.17]); box(0, 0.05, 0.05, 1.1, 0.08, 0.3, [0.42, 0.29, 0.17]);
    } },
    pin: { w: 0.11, t: 0.24, h: 0.24, pts: 20, make({ limb }) { const l = [[0, 0.05], [0.05, 0.07], [0.15, 0.095], [0.24, 0.075], [0.32, 0.042], [0.38, 0.05], [0.43, 0.052], [0.48, 0.02]]; for (let i = 0; i + 1 < l.length; i++) limb([0, l[i][0] * 1.05, 0], [0, l[i + 1][0] * 1.05, 0], l[i][1], l[i + 1][1], l[i][0] === 0.32 ? [0.8, 0.05, 0.05] : [0.93, 0.92, 0.88], 14); } },
    melon: { w: 0.24, t: 0.2, h: 0.2, pts: 15, make({ blob, limb }) { blob(0, 0.2, 0, 0.25, 0.2, 0.2, [0.1, 0.32, 0.08], 18, 12); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, p = k => { const t = k * Math.PI; return [-Math.cos(t) * 0.253, 0.2 + Math.sin(t) * Math.sin(a) * 0.203, Math.sin(t) * Math.cos(a) * 0.203]; }; for (let k = 1; k < 7; k++) limb(p(k / 8), p((k + 1) / 8), 0.014, 0.014, [0.42, 0.62, 0.2], 4); } }, puff: [0.8, 0.06, 0.08] },
    tv: { w: 0.36, t: 0.29, h: 0.3, pts: 10, make({ box, limb }) { box(0, 0.02, 0.05, 0.72, 0.56, 0.42, [0.2, 0.13, 0.08]); box(-0.07, 0.09, -0.17, 0.5, 0.41, 0.04, [0.13, 0.17, 0.17]); box(0.27, 0.06, -0.17, 0.13, 0.47, 0.03, [0.45, 0.42, 0.36]); for (const y of [0.4, 0.27]) limb([0.27, y, -0.18], [0.27, y, -0.23], 0.04, 0.035, [0.06, 0.06, 0.06], 10); for (const e of [-1, 1]) limb([0, 0.58, 0.05], [e * 0.26, 0.95, 0.05], 0.01, 0.007, [0.7, 0.72, 0.75], 5); } },
    toilet: { w: 0.32, t: 0.45, h: 0.45, pts: 10, make({ box, blob, limb }) { const w = [0.93, 0.93, 0.9]; limb([0, 0, -0.02], [0, 0.3, -0.05], 0.15, 0.14, w, 16); limb([0, 0.24, -0.08], [0, 0.42, -0.1], 0.13, 0.25, w, 20); limb([0, 0.42, -0.1], [0, 0.45, -0.1], 0.265, 0.265, [0.8, 0.78, 0.72], 20); limb([0, 0.45, -0.1], [0, 0.452, -0.1], 0.265, 0.01, [0.8, 0.78, 0.72], 20); box(0, 0.4, 0.24, 0.5, 0.42, 0.22, w); box(0, 0.82, 0.24, 0.54, 0.05, 0.26, w); limb([-0.18, 0.74, 0.12], [-0.08, 0.74, 0.12], 0.016, 0.016, [0.7, 0.72, 0.75], 6); } },
    washer: { w: 0.42, t: 0.5, h: 0.5, pts: 5, make({ box, limb }) { const w = [0.88, 0.89, 0.88]; box(0, 0.02, 0, 0.78, 0.9, 0.7, w); box(0, 0.92, 0.28, 0.78, 0.18, 0.12, [0.25, 0.27, 0.3]); limb([0, 0.48, -0.34], [0, 0.48, -0.39], 0.27, 0.25, [0.55, 0.57, 0.6], 22); limb([0, 0.48, -0.385], [0, 0.48, -0.395], 0.2, 0.001, [0.05, 0.08, 0.12], 20); for (const x of [-0.25, 0.1, 0.25]) limb([x, 1.01, 0.23], [x, 1.01, 0.19], 0.035, 0.03, w, 10); } },
    clay: { w: 0.2, t: 0.12, h: 0, pts: 49, make({ limb }) { const c = [1, 0.3, 0.03]; limb([0, -0.05, 0], [0, 0.0, 0], 0.17, 0.15, c, 18); limb([0, 0, 0], [0, 0.05, 0], 0.15, 0.09, c, 18); limb([0, 0.05, 0], [0, 0.052, 0], 0.09, 0.001, [0.1, 0.1, 0.1], 18); limb([0, -0.05, 0], [0, -0.052, 0], 0.17, 0.001, c, 18); }, puff: [1, 0.35, 0.06] },
  };
  // where they come up: the shelf, the ground behind it, and the rails in back
  const SLOT = [...[-3.2, -1.1, 1.1, 3.2].map(u => ({ u, v: 12, z: 0.86, k: ["pin", "melon", "tv", "pin"] })), ...[-3.6, 0, 3.6].map(u => ({ u, v: 17, z: 0.03, k: ["toilet", "washer"] })), ...[-1, 1].map(e => ({ u: e * 2.3, v: 22.9 + e, z: 0.06, k: ["paper"], slide: 2 }))];
  let site = null, up = [], bits = [], T = 0, piles = null, wait = 0, clayT = 6;
  const spot = t => t.slide ? t.u + Math.sin(T * t.go + t.ph) * t.slide : t.u;
  function pop(i) { const s = SLOT[i], k = pick(s.k); up.push({ i, k, u: s.u, v: s.v, z: s.z, slide: s.slide || 0, go: rand(0.7, 1.1), ph: rand(0, 6), t: 0 }); }
  function fill(n) { while (up.filter(t => t.i >= 0).length < n) { const l = SLOT.map((_, i) => i).filter(i => !up.some(t => t.i === i) && i !== fill.last); if (!l.length) return; pop(pick(l)); } }
  const mid = t => ({ ...at(site, spot(t), t.v), z: t.z + KIND[t.k].h });
  function broke(t, x = 0, y = 0) {
    up.splice(up.indexOf(t), 1); fill.last = t.i; const c = mid(t), K = KIND[t.k], col = K.puff || (t.k === "paper" ? [0.9, 0.87, 0.78] : [0.8, 0.8, 0.78]); if (t.k === "melon" || t.k === "clay") SFX.thud(c.x, c.y); else if (t.k === "paper") SFX.slap(c.x, c.y, 6); else SFX.clank(c.x, c.y);
    for (let i = 0; i < 10; i++) R3.puff({ x: c.x, y: c.y, z: c.z, vx: rand(-2.4, 2.4) + site.f[0], vy: rand(-2.4, 2.4) + site.f[1], vz: rand(0.5, 3.5), life: rand(0.25, 0.6), size: rand(0.05, 0.14), grow: 0.2, r: col[0], g: col[1], b: col[2], a: 0.9 });
    if (t.k !== "melon" && t.k !== "clay") bits.push({ k: t.k, u: spot(t), v: t.v, z: t.z, t: 0, vu: rand(-1.5, 1.5), vv: rand(2, 4), vz: t.k === "paper" ? 1.5 : rand(3, 5), p: 0, w: rand(4, 8) });
  }

  // ---------------------------------------------------------------- a round. you stay put, and the whole screen is for aiming
  let g = null, still = 0, armed = true, paid = -1e9, blew = null; const el = n => document.getElementById(n), coarse = () => touch.on && !pad.on;
  const no = () => S.stars ? "not with the cops here. they'd want a turn." : S.mount ? "no pets on the line." : "";
  function start(s) {
    if (g || S.dead || S.busted || S.enter || MISSIONS.cur || DEMO.on || STRESS.on) return false; site = s; g = { s, t: SECS, ready: 1.6, pts: 0, shots: 0, hits: 0, ax: 0.5, ay: 0.45, cool: 0, left: MAG, load: 0, kick: 0, held: true, over: 0 }; COUNT.game("range", "go");
    fingers.clear(); for (const v of cars) { const [u, w] = into(s, v); if (Math.abs(u) < 4 && w > -7 && w < 4) { const q = at(s, u, -9.5); Object.assign(v, { x: q.x, y: q.y, vx: 0, vy: 0 }); } }      // whatever you drove up in gets out of the way of the camera
    up = []; bits = []; clayT = rand(5, 8); fill(5); document.body.classList.add("range"); el("sight").hidden = false; el("score").hidden = false; label(); HUD.toast(coarse() ? "drag to aim, or just tap what you want to shoot" : pad.on ? "aim with either stick. rt shoots" : "aim with the mouse, click to shoot", 4); return true;
  }
  function label() { if (!touch.on) return; for (const [n, t] of [["t-gas", "shoot"], ["t-door", "leave"]]) { el(n).hidden = false; el(n).textContent = t; } }
  function stop() {
    if (window.GOLF?.on) return GOLF.stop(); if (window.PLAYBALL?.on) return PLAYBALL.stop(); if (!g) return; if (!g.over) COUNT.game("range", "quit"); g = null; armed = false; still = 0; fingers.clear(); env.cine = null; GLIDE.go(); player.pose = 0; player.gun = 0; document.body.classList.remove("range"); el("sight").hidden = true; el("score").hidden = true; touch.fire = false; touch.was = touch.armed = null;
  }
  // one shot, at a spot on the screen. whatever's drawn there is what gets hit, so what you see is what you get
  function near(px, py) {
    const pad_ = coarse() ? 0.2 : pad.on ? 0.17 : 0.04; let b = null; for (const t of up) { const c = mid(t), K = KIND[t.k], [x, y, on] = R3.project(c.x, c.y, c.z), [x1, y1] = R3.project(c.x + site.r[0], c.y + site.r[1], c.z), m = Math.hypot(x1 - x, y1 - y) || 1; if (!on) continue; const du = (px - x) / m, dv = (py - y) / m, far = Math.hypot(du / (K.w + pad_), dv / (K.t + pad_)); if (far < 1 && (!b || far < b.far)) b = { t, far, off: Math.hypot(du, dv) }; } return b;
  }
  function shoot() {
    if (!g || g.over || g.ready > 0 || g.cool > 0 || g.load > 0) return; const px = g.ax * innerWidth, py = g.ay * innerHeight, h = near(px, py), hand = BALLIN.out(player, [-0.1, 1.42, 0.75]); g.cool = 0.24; g.kick = 1; g.shots++; SFX.shot("pistol", player.x, player.y); if (--g.left <= 0) { g.load = 1.1; g.left = MAG; setTimeout(() => SFX.tick(), 400); }
    const to = h ? mid(h.t) : (() => { const a = site.a + (g.ax - 0.5) * 0.7, q = { x: player.x + Math.sin(a) * 28, y: player.y - Math.cos(a) * 28, z: clamp(1.4 + (0.45 - g.ay) * 12, 0.2, 6) }; for (let i = 0; i < 4; i++) R3.puff({ ...q, vx: rand(-1, 1), vy: rand(-1, 1), vz: rand(1, 3), life: 0.5, size: 0.12, grow: 0.5, r: 0.34, g: 0.22, b: 0.12, a: 0.7 }); return q; })();
    R3.puff({ ...hand, vx: 0, vy: 0, vz: 0, life: 0.06, size: 0.28, grow: 0, r: 7, g: 4.6, b: 1.6, a: 1, add: 1 }); for (let k = 0; k < 7; k++) { const t = (k + Math.random()) / 7; R3.puff({ x: lerp(hand.x, to.x, t), y: lerp(hand.y, to.y, t), z: lerp(hand.z, to.z, t), vx: (to.x - hand.x) * 1.5, vy: (to.y - hand.y) * 1.5, vz: 0, life: 0.05, size: 0.06, grow: 0, r: 5, g: 3.6, b: 1.6, a: 1, add: 1 }); }
    jumpy(); if (!h) return; const n = h.t.k === "paper" ? RING.find(r => h.off < r[0] + 0.02 || r === RING[3])[1] : KIND[h.t.k].pts; g.hits++; g.pts += n; const c = mid(h.t), [x, y] = R3.project(c.x, c.y, c.z + 0.4); broke(h.t); say(n, x, y);
  }
  function say(n, x, y) { const e = document.createElement("b"); e.textContent = "+" + n; e.className = n > 20 ? "hot" : ""; e.style.left = x + "px"; e.style.top = y + "px"; el("pts").appendChild(e); setTimeout(() => e.remove(), 700); }
  const TALK = [[0, "the park's fine. everything else is too."], [60, "the dirt never stood a chance."], [160, "somebody's uncle gave you a nod."], [290, "that toilet had it coming."], [GOAL, "409 or better. they're naming a bench after you."]];
  const again = () => { if (!g || !(g.over > 1.2)) return false; const q = g.s; stop(); return start(q); };
  function finish() {
    const n = g.pts, best = SAVE.range || 0, first = n > best; g.over = 0.01; COUNT.game("range", n >= GOAL ? "won" : "lost"); if (first) SAVE.range = n; const cash = n >= GOAL && SAVE.crime && performance.now() - paid > 300e3; if (cash) { paid = performance.now(); GAME.pay(49); SFX.cash(); } save(); if (n >= GOAL) SFX.win(); else SFX.pickup();
    HUD.big(n + (n === GOAL ? ". on the nose" : ""), n >= GOAL ? "#8fd672" : "#ffb03a", (TALK.findLast(l => n >= l[0]))[1] + (cash ? " here's $49." : first && best ? " that's your best." : ""), 4.5);
  }
  function round(dt) {
    const s = g.s; if (S.dead || S.busted || S.stars || car !== player || MISSIONS.cur || S.enter || S.mount) return stop(); const o = innerWidth / innerHeight;
    Object.assign(player, { x: s.x, y: s.y, vx: 0, vy: 0, amp: 0, hop: 0, pose: 1, gun: "pistol" }); S.hopV = 0; player.a += angDiff(s.a + (g.ax - 0.5) * 0.7, player.a) * Math.min(1, dt * 14);
    { const p = at(s, 0.95, -2.7), q = at(s, 0.1, 14), z = player.z || 0; env.cine = { pos: [p.x, z + 2.15, p.y], look: [q.x, z + 1.35, q.y], fov: clamp(2 * Math.atan(0.36 / o) * 180 / Math.PI, 27, 68) }; }
    // either stick, or the arrows. it slows down when it's on something, so a thumb can stop there
    const c = v => v * (0.35 + 0.65 * Math.abs(v)), sx = c(pad.on ? clamp((pad.rx || 0) + (pad.x || 0), -1, 1) : 0) + (keys.right ? 0.7 : 0) - (keys.left ? 0.7 : 0), sy = c(pad.on ? clamp((pad.ry || 0) + (pad.y || 0), -1, 1) : 0) + (keys.down ? 0.7 : 0) - (keys.up ? 0.7 : 0);
    if (sx || sy) { const k = innerHeight * 0.95 * dt * (near(g.ax * innerWidth, g.ay * innerHeight) ? 0.5 : 1); aim(g.ax + sx * k / innerWidth, g.ay + sy * k / innerHeight); }
    g.cool -= dt; g.load -= dt; g.kick = Math.max(0, g.kick - dt * 6); const btn = !!(keys.fire || keys.punch || touch.fire || mouse.on && g.click || pad.on && (pad.gas > 0.5 || pad.punch));
    if (g.over) { g.over += dt; if (g.over > 1.2 && !g.told) { g.told = 1; HUD.toast(coarse() ? "shoot to go again, or leave" : pad.on ? "rt to go again, y to leave" : "click to go again, e to leave", 6); } if (btn && !g.held && again()) return; g.held = btn; if (g.over > 9) stop(); return; }
    if (g.ready > 0) { g.ready -= dt; if (g.ready <= 0) SFX.beep && SFX.beep(player.x, player.y); } else { g.t -= dt; if (btn) shoot(); clayT -= dt; if (clayT < 0) { clayT = rand(7, 10); const e = Math.random() < 0.5 ? 1 : -1; up.push({ i: -1, k: "clay", u: -e * 7, v: 19, z: 1.6, slide: 0, vu: e * 5.4, vz: 6.4, t: 0 }); SFX.swing(); } fill(5); if (g.t <= 0) finish(); }
  }
  const aim = (x, y) => { g.ax = clamp(x, 0.03, 0.97); g.ay = clamp(y, 0.05, 0.95); };
  // while you're on the line, a finger or the mouse on the picture is yours to aim with. the camera doesn't get it
  const fingers = new Map(), live = () => g && S.state === "play" && !HUD.mapOpen, eat = e => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); };
  addEventListener("pointerdown", e => { if (!live() || !e.target.closest || !e.target.closest("#gl")) return; eat(e); mouse.on = e.pointerType === "mouse"; if (e.pointerType === "mouse") { aim(e.clientX / innerWidth, e.clientY / innerHeight); g.click = true; if (g.over) again(); else shoot(); return; } fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, far: 0, t: performance.now() }); }, true);
  addEventListener("pointermove", e => {
    if (!live()) return; if (e.pointerType === "mouse") { mouse.x = e.clientX; mouse.y = e.clientY; aim(e.clientX / innerWidth, e.clientY / innerHeight); e.stopPropagation(); return; }
    const f = fingers.get(e.pointerId); if (!f) return; eat(e); const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; f.far += Math.hypot(dx, dy); if (f.far > 9) aim(g.ax + dx * 1.35 / innerWidth, g.ay + dy * 1.35 / innerHeight);
  }, true);
  for (const k of ["pointerup", "pointercancel"]) addEventListener(k, e => {
    if (e.pointerType === "mouse") { if (g) g.click = false; return; } const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (!live()) return; if (k === "pointerup" && f.far <= 9 && performance.now() - f.t < 350) { if (g.over) return again(); aim(f.x / innerWidth, f.y / innerHeight); shoot(); }
  }, true);
  function go(p) {
    if (g || !armed || car !== player || MISSIONS.cur || S.dead || S.busted) return g ? "" : car !== player ? NAME + ". get out and stand on the yellow line." : ""; const why = no(); if (why) return why; if (Math.hypot(player.vx, player.vy) > 0.6) { still = 0; return "stand on the line to shoot. it's free"; } if ((still += 1 / 60) > 0.7) { still = 0; start(p.site); } return "stand on the line to shoot. it's free";
  }

  // your own gun works here too. nobody calls it in if you're on the line and it's pointed the right way
  function fine(p, a) { for (const s of SITES) { const [u, v] = into(s, p); if (Math.abs(u) < 5 && v > -4 && v < 12 && Math.abs(angDiff(a, s.a)) < 0.5) return true; } return false; }
  function bullet(x, y, a, d) { if (!site || g) return; let b = null; for (const t of up) { const c = mid(t), dx = c.x - x, dy = c.y - y, f = dx * Math.sin(a) - dy * Math.cos(a), o = Math.abs(dx * Math.cos(a) + dy * Math.sin(a)); if (f > 0 && f < d + 1 && o < KIND[t.k].w + 0.3 && (!b || f < b.f)) b = { t, f }; } if (b) { broke(b.t); wait = 2; } }

  // ---------------------------------------------------------------- the neighbors. nobody can hurt them, they run and then they come back
  const SPOT = { bday: [[10.6, -2.3], [13.4, -2.4], [12.2, -4.3], [10.9, -4.1]], yoga: [[12, 0.1], [10, -3.2], [12.2, -3.4], [14.4, -3.2]], birds: [[10.2, -1.75], [14.2, -2.15], [12.2, -0.9]] };
  const WHO = { bday: ["polo", "stripes", "dad", "skirt"], yoga: ["track", "tank", "shorts", "long"], birds: ["overall", "dress", "stripes"] };
  const SAID = {
    bday: [["we booked this table in march."], ["ok, make a wish.", "ok, make another one."], ["whose idea were the balloons?", "every time one goes i lose a year."], ["the website said picnic area. with activities."], ["she asked for something quiet.", "she's forty point nine, she's earned it."], ["is that part of the song?", "it is now."]],
    yoga: [["breathe in. hold it. hold it.", "he's reloading. breathe out."], ["let the sound pass through you.", "the SOUND. just the sound."], ["find your center.", "that one's his. find a different one."], ["everybody down to the mat.", "no, this is still yoga."], ["the class is free.", "you can see why."]],
    birds: [["not one bird.", "four years."], ["we had a heron in 2019.", "he left a note."], ["it says here they like it quiet."], ["i got one! no. that's a clay.", "write it down anyway."], ["the city said there'd be ducks.", "they said DUCK. we heard it wrong."]],
  };
  let crew = [], play = null, rest = 3, hopT = 0, bag = [];
  function clear() { for (const p of crew) { const i = people.indexOf(p); if (i >= 0) people.splice(i, 1); } crew = []; play = null; }
  function gather(s) {
    clear(); crew = SPOT[s.by].map(([u, v], i) => { const q = at(s, u, v), look = s.by === "bday" ? (() => { const m = at(s, 12, -3); return Math.atan2(m.x - q.x, q.y - m.y); })() : s.by === "yoga" ? s.a + (i ? 0 : Math.PI) : s.a + [0, 0, -1.9][i]; const p = makePerson(q.x, q.y, { who: WHO[s.by][i], safe: 1, oils: "range", job: "stand", look, a: look, hp: 100 }); p.home = [q.x, q.y]; p.was = p.hp; p.hush = s.by !== "bday"; if (s.by !== "bday") p.bend = s.by === "yoga" ? stretch : i < 2 ? peek : wing; if (s.by === "bday") p.gear = ["cone", ...[["#ffd23f", -0.03], ["#3a86e8", -0.03], ["#e8413a", -0.1], ["#4fb85a", -0.21]][i]]; people.push(p); return p; });
  }
  const off = p => p.off || p.down;
  // warrior pose, more or less, and the arms go up now and then
  function stretch(p, a, set, aim_, K) { const w = Math.sin(U.uT.value * 0.45), k = clamp(w * 2.5, -1, 1) * 0.5 + 0.5; BALLIN.pose(p, a, K, off(p) ? null : { clip: 0, q: 4, hq: 4, drop: lerp(0.04, 0.2, k), wide: lerp(0.35, 1, k), stag: 0, L: { p: [lerp(0.09, 0.66, k), lerp(1.95, 1.4, k), 0.06], n: [-(1 - k), -k, 0.05], f: [k, 1 - k, 0.05] }, R: { p: [-lerp(0.09, 0.66, k), lerp(1.95, 1.4, k), 0.06], n: [1 - k, -k, 0.05], f: [-k, 1 - k, 0.05] } }); }
  // bent over the scope, and one with binoculars, looking at nothing
  function peek(p, a, set, aim_, K) { BALLIN.pose(p, a, K, off(p) ? null : { clip: 0, q: 8, drop: 0.1, lean: 0.34, wide: 0.4, stag: 0.25, R: { p: [-0.05, 1.22, 0.5], n: [1, 0, 0], f: [0, 0.3, 1], curl: 0.9 }, L: { p: [0.16, 0.93, 0.32], n: [-0.2, -1, 0], f: [-0.3, -0.5, 0.8] } }); }
  function wing(p, a, set, aim_, K) { const t = Math.sin(U.uT.value * 0.3) * 0.03; BALLIN.pose(p, a, K, off(p) ? null : { clip: 0, q: 8, lean: -0.08, wide: 0.35, L: { p: [0.09, 1.55 + t, 0.21], n: [-1, 0, 0], f: [-0.1, 0.9, 0.5], curl: 1 }, R: { p: [-0.09, 1.55 + t, 0.21], n: [1, 0, 0], f: [0.1, 0.9, 0.5], curl: 1 } }); }
  const jumpy = () => { if (hopT <= 0) hopT = 0.3; };
  function neighbors(dt) {
    hopT -= dt; for (const [i, p] of crew.entries()) if (!off(p)) { p.hop = hopT > 0 ? Math.sin(clamp((0.3 - hopT) / 0.24 - i * 0.08, 0, 1) * Math.PI) * 0.09 : 0; p.z = 0; } else p.hop = 0; rest -= dt; const s = site, d = D(s.party, car), lead = crew[0]; if (!lead) return;
    const busy = S.stars || S.dead || S.busted || MISSIONS.cur || BOOTH.on || GAME.shop || crew.some(off); if (busy || d > 30) { play = null; if (busy) rest = 5; return; }
    if (!play) { if (rest > 0 || POPS.few() || Math.hypot(car.vx, car.vy) > 7 || d > (g ? 30 : 13)) return; if (!bag.length || bag.by !== s.by) { bag = SAID[s.by].map(l => [Math.random(), l]).sort((a, b) => a[0] - b[0]).map(l => l[1]); bag.by = s.by; } play = { l: bag.pop(), i: 0, t: 0 }; }
    if (HUD.cut && play.i && play.t > 0) { play.i--; play.t = 0; } if ((play.t -= dt) > 0) return; if (play.i >= play.l.length) { play = null; rest = g ? 6 : 13; return; } const q = play.l[play.i], long = 1.7 + q.length * 0.045; if (HUD.chat(`"${q}"`, long + 0.3)) { play.i++; play.t = long; }
  }

  // ---------------------------------------------------------------- each step, each frame
  hooks.ready.push(() => { S = GAME.S; for (const s of SITES) GAME.places.push({ kind: "range", n: NAME, x: s.x, y: s.y, z: 0, r: 2.2, go, site: s }); });
  hooks.step.push(dt => {
    if (DEMO.on || STRESS.on || S.state !== "play") { if (g) stop(); if (crew.length) clear(); up = []; site = null; return; } T += dt;
    if (!g) { const s = SITES.find(q => D(q, car) < 150) || null; if (s !== site) { site = s; up = []; bits = []; clear(); if (s) gather(s); } } if (!site) return; if (D(site, player) > 2.8) armed = true;
    if (g) round(dt); else if ((wait -= dt) < 0) { wait = 2; fill(5); }
    for (const t of [...up]) { t.t += dt; if (t.k === "clay") { t.vz -= 6 * dt; t.u += t.vu * dt; t.z += t.vz * dt; if (t.z < 0.05) up.splice(up.indexOf(t), 1); } }
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; b.vz -= 12 * dt; b.u += b.vu * dt; b.v += b.vv * dt; b.z += b.vz * dt; b.p += b.w * dt; if (b.z < 0.05) { b.z = 0.05; b.vz = 0; b.vu = b.vv = 0; b.w = 0; } if (b.t > 1.3) bits.splice(i, 1); } neighbors(dt);
  });
  const ringUp = k => k < 1 ? 0.2 + 0.8 * Math.sin(k * 1.9) / Math.sin(1.9) : 1;
  let wrote = "";
  hooks.frame.push(() => {
    if (g) { const e = el("sight"), t = g.over ? `${g.pts}  ·  best ${SAVE.range || 0}` : g.ready > 0 ? "get ready" : `${Math.ceil(g.t)}s  ·  ${g.pts}  ·  ${g.load > 0 ? "reloading" : g.left + " left"}`; e.style.transform = `translate(${Math.round(g.ax * innerWidth)}px, ${Math.round(g.ay * innerHeight - g.kick * 12)}px) scale(${1 + g.kick * 0.35})`; e.classList.toggle("on", !g.over && !!near(g.ax * innerWidth, g.ay * innerHeight)); e.style.opacity = g.over ? 0 : g.load > 0 ? 0.4 : 1; if (t !== wrote || el("score").textContent !== t) el("score").textContent = wrote = t; }
    if (!site) { if (piles && piles.on) { piles.on = 0; for (const k in KIND) { piles[k].count = 0; R3.done(piles[k]); } } return; }
    if (!piles) { piles = {}; for (const k in KIND) piles[k] = R3.inst(LETTERING.mold(KIND[k].make), patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }), { fade: 1 }), 10, []); }
    piles.on = 1; for (const k in KIND) piles[k].count = 0; const put = (k, u, v, z, p, roll, s) => { const m = piles[k], q = at(site, u, v); if (m.count < m.max) R3.place(m, m.count++, q.x, q.y, z, site.a + Math.PI, p, roll, s); };
    for (const t of up) put(t.k, spot(t), t.v, t.z, t.k === "clay" ? 0.35 : 0, 0, t.k === "clay" ? 1.25 : ringUp(t.t / 0.22)); for (const b of bits) put(b.k, b.u, b.v, b.z, b.p, 0, b.t > 1 ? (1.3 - b.t) / 0.3 : 1); for (const k in KIND) R3.done(piles[k]);
  });
  return { NAME, SITES, KIND, SAID, GOAL, LABELS: SITES.map(s => [NAME, s.x, s.y]), at, sheet, build, under, place, raise, start, stop, fine, bullet, mid, near, get on() { return !!g || !!window.GOLF?.on || !!window.PLAYBALL?.on; }, get game() { return g; }, get up() { return up; }, get crew() { return crew; }, get site() { return site; } };
})();
