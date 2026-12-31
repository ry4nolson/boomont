// what fraud park and the football center share: big letters made of straight lines, for reading off a roof or a ball field from way up, and one small picture with
// every little sign on it. the big letters are shapes and not a picture, so they stay sharp however close you get and don't cost any picture memory.
"use strict";
const LETTERING = (() => {
  const UP = [0, 1, 0], PU = 0.125, PV = 0.875;      // that spot in the kit's picture is plain paint
  // every letter is a few lines on a 4 by 6 grid. x goes right, y goes up
  const L = (...n) => n.flatMap(p => { const o = []; for (let i = 0; i + 3 < p.length; i += 2) o.push(p.slice(i, i + 4)); return o; });
  const ABC = {
    A: L([0, 0, 0, 5, 1, 6, 3, 6, 4, 5, 4, 0], [0, 2.6, 4, 2.6]), B: L([0, 0, 0, 6, 3.4, 6, 3.7, 5.6, 3.7, 3.5, 3.4, 3.1, 0, 3.1], [3.4, 3.1, 4, 2.6, 4, 0.5, 3.6, 0, 0, 0]), C: L([4, 4.6, 4, 5.2, 3.2, 6, 0.8, 6, 0, 5.2, 0, 0.8, 0.8, 0, 3.2, 0, 4, 0.8, 4, 1.4]), D: L([0, 0, 0, 6, 3, 6, 4, 5, 4, 1, 3, 0, 0, 0]),
    E: L([4, 6, 0, 6, 0, 0, 4, 0], [0, 3, 3.2, 3]), F: L([4, 6, 0, 6, 0, 0], [0, 3, 3.2, 3]), H: L([0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]), I: L([2, 0, 2, 6], [0.8, 0, 3.2, 0], [0.8, 6, 3.2, 6]), K: L([0, 0, 0, 6], [4, 6, 0.4, 2.8], [1.5, 3.7, 4, 0]), L: L([0, 6, 0, 0, 4, 0]), M: L([0, 0, 0, 6, 2, 3.2, 4, 6, 4, 0]),
    N: L([0, 0, 0, 6, 4, 0, 4, 6]), O: L([0, 1, 0, 5, 1, 6, 3, 6, 4, 5, 4, 1, 3, 0, 1, 0, 0, 1]), P: L([0, 0, 0, 6, 3.2, 6, 4, 5.2, 4, 3.4, 3.2, 2.6, 0, 2.6]), R: L([0, 0, 0, 6, 3.2, 6, 4, 5.2, 4, 3.6, 3.2, 2.8, 0, 2.8], [2, 2.8, 4, 0]), S: L([4, 5, 3.2, 6, 0.8, 6, 0, 5.2, 0, 3.8, 0.8, 3.1, 3.2, 2.9, 4, 2.2, 4, 0.8, 3.2, 0, 0.8, 0, 0, 1]),
    G: L([4, 4.8, 3.2, 6, 0.8, 6, 0, 5.2, 0, 0.8, 0.8, 0, 3.2, 0, 4, 0.8, 4, 2.8, 2.3, 2.8]), W: L([0, 6, 0.6, 0, 2, 3, 3.4, 0, 4, 6]), T: L([2, 0, 2, 6], [0, 6, 4, 6]), U: L([0, 6, 0, 0.9, 0.9, 0, 3.1, 0, 4, 0.9, 4, 6]), 0: L([0, 1, 0, 5, 1, 6, 3, 6, 4, 5, 4, 1, 3, 0, 1, 0, 0, 1]), 1: L([0.8, 4.8, 2, 6, 2, 0], [0.8, 0, 3.2, 0]), 2: L([0, 5, 1, 6, 3, 6, 4, 5, 4, 3.8, 0, 0, 4, 0]), 3: L([0, 6, 4, 6, 2, 3.6, 3, 3.6, 4, 2.6, 4, 1, 3, 0, 1, 0, 0, 1]), 4: L([3, 0, 3, 6, 0, 2, 4, 2]), 5: L([4, 6, 0, 6, 0, 3.4, 3, 3.4, 4, 2.4, 4, 1, 3, 0, 0, 0]),
    9: L([4, 0, 4, 5, 3, 6, 1, 6, 0, 5, 0, 3.8, 1, 2.8, 4, 2.8]), " ": [],
    6: L([0, 6, 0, 1, 1, 0, 3, 0, 4, 1, 4, 2.2, 3, 3.2, 0, 3.2]), 8: L([0.8, 3.1, 0, 3.8, 0, 5.2, 0.8, 6, 3.2, 6, 4, 5.2, 4, 3.8, 3.2, 3.1, 0.8, 3.1, 0, 2.3, 0, 0.8, 0.8, 0, 3.2, 0, 4, 0.8, 4, 2.3, 3.2, 3.1]),
    Q: L([0, 1, 0, 5, 1, 6, 3, 6, 4, 5, 4, 1, 3, 0, 1, 0, 0, 1], [2.2, 1.8, 4.2, -0.4]), J: L([0.6, 6, 4, 6, 4, 0.8, 3.2, 0, 0.8, 0, 0, 0.8, 0, 1.8]), V: L([0, 6, 2, 0, 4, 6]), X: L([0, 0, 4, 6], [0, 6, 4, 0]), Y: L([0, 6, 2, 3, 4, 6], [2, 3, 2, 0]), Z: L([0, 6, 4, 6, 0, 0, 4, 0]), 7: L([0, 6, 4, 6, 1.4, 0]), $: L([4, 5, 3.2, 5.6, 0.8, 5.6, 0, 4.8, 0, 3.8, 0.8, 3.1, 3.2, 2.9, 4, 2.2, 4, 1.2, 3.2, 0.4, 0.8, 0.4, 0, 1], [2, -0.4, 2, 6.4]),
    "'": L([2, 6, 1.6, 4.4]), ".": L([1.9, 0, 2.1, 0]),
    // the only little ones anybody's needed so far: we, layin' pipe (it said laying for a day, that's the g). g, y and p hang under the line
    a: L([0.3, 3.4, 1, 4, 3.2, 4, 4, 3.2, 4, 0], [4, 2.3, 0.9, 2.3, 0, 1.6, 0, 0.7, 0.8, 0, 3, 0, 4, 0.8]), e: L([0, 2.1, 4, 2.1, 4, 3.1, 3.1, 4, 0.9, 4, 0, 3.1, 0, 0.9, 0.9, 0, 3.6, 0]), g: L([4, 0.9, 3.1, 0, 0.9, 0, 0, 0.9, 0, 3.1, 0.9, 4, 3.1, 4, 4, 3.1], [4, 4, 4, -1.2, 3.2, -2, 0.5, -2]), i: L([2, 0, 2, 4], [2, 5.7, 2, 5.9]), l: L([2, 0, 2, 6]),
    n: L([0, 0, 0, 4], [0, 3, 1, 4, 3.1, 4, 4, 3.1, 4, 0]), p: L([0, -2, 0, 4], [0, 3.1, 0.9, 4, 3.1, 4, 4, 3.1, 4, 0.9, 3.1, 0, 0.9, 0, 0, 0.9]), w: L([0, 4, 0.9, 0, 2, 2.8, 3.1, 0, 4, 4]), y: L([0, 4, 0, 0.9, 0.9, 0, 4, 0], [4, 4, 4, -1.2, 3.2, -2, 0.5, -2]),
  }, PITCH = 5.5;
  const wide = s => s.length * PITCH - 1.5;
  // put(x, y) says where a spot on the grid goes. the word is centered on 0, 0. w is half how thick a line is
  function write(b, word, put, normal, col, w = 0.45) {
    const x0 = -wide(word) / 2; [...word].forEach((c, i) => { const all = ABC[c]; for (const o of all) { const [x1, y1, x2, y2] = o, l = Math.hypot(x2 - x1, y2 - y1), du = (x2 - x1) / l, dv = (y2 - y1) / l, u = du * w, v = dv * w;
      // how far past its end a line runs. a loose end or a square corner gets the whole half width, a shallow bend just enough to close it, or it sticks out like a thorn
      const past = (x, y, s) => { let far = -1; for (const q of all) if (q !== o) for (const [ax, ay, bx, by] of [q, [q[2], q[3], q[0], q[1]]]) if (ax === x && ay === y) { const m = Math.hypot(bx - ax, by - ay), t = Math.max(-1, Math.min(1, s * (du * (bx - ax) + dv * (by - ay)) / m)); far = Math.max(far, Math.min(1, Math.sqrt((1 - t) / (1 + t + 1e-9)))); } return far < 0 ? 1 : far; };
      const p = past(x1, y1, -1), q = past(x2, y2, 1), P = (x, y) => [...put(x0 + i * PITCH + x, y - 3), PU, PV];
      b.quad(P(x1 - u * p + v, y1 - v * p - u), P(x2 + u * q + v, y2 + v * q - u), P(x2 + u * q - v, y2 + v * q + u), P(x1 - u * p - v, y1 - v * p + u), normal, col); } });
  }

  // cuts a thick letter out of its outline. rims is the outside and then any holes, x and y in a row. put(x, y, n, a, d) says where a spot goes: n is out the front, a and d are where it is on the wall's picture, in meters.
  // along is the way you read it, out is the way it faces, half is half how thick, tall is how many meters 1 is.
  // clean tips the light on the front up a hair. walls get streaks where the rain runs off, and on bright paint that looked like broken glass
  function carve(b, rims, put, along, out, half, col, tall, clean) {
    const R = rims.map(p => { const l = []; for (let i = 0; i < p.length; i += 2) l.push(new THREE.Vector2(p[i], p[i + 1])); return l; }), all = R.flat();
    for (const t of THREE.ShapeUtils.triangulateShape(R[0], R.slice(1))) for (const s of [1, -1]) b.tri(...t.map(i => put(all[i].x, all[i].y, s * half, all[i].x * tall, all[i].y * tall)), clean ? [out[0] * s * 0.85, 0.53, out[1] * s * 0.85] : [out[0] * s, 0, out[1] * s], col);
    R.forEach((r, h) => { const turn = Math.sign(THREE.ShapeUtils.area(r)) * (h ? -1 : 1); r.forEach((p, i) => { const e = r[(i + 1) % r.length], dx = e.x - p.x, dy = e.y - p.y, l = Math.hypot(dx, dy) * tall, n = [along[0] * dy * turn, -dx * turn, along[1] * dy * turn], k = n[1] < 0 ? 0.72 : 0.94; b.quad(put(p.x, p.y, half, 0, 0), put(e.x, e.y, half, l, 0), put(e.x, e.y, -half, l, half * 2), put(p.x, p.y, -half, 0, half * 2), n, col.map(q => q * k)); }); });
  }

  // ---------------------------------------------------------------- the little signs. one picture, 1024 by 512, half that on a phone
  const CELL = { road: [0, 0, 512, 192], office: [512, 0, 512, 64], stage: [512, 64, 512, 64], fair: [512, 128, 512, 64], butch: [0, 320, 512, 64], rules: [512, 320, 256, 128], hooves: [768, 320, 256, 64], plaque: [768, 384, 256, 64], eats: [0, 384, 256, 64], back: [256, 384, 256, 64], spit: [0, 448, 512, 64], cattle: [512, 448, 512, 64] };
  // every booth at the fair: the name, the fine print, the sign's color and the ink
  const BOOTHS = [["ring toss", "the rings don't fit", "#b3261e", "#ffe9b0"], ["duck pond", "they're glued down", "#12507a", "#ffffff"], ["guess your weight", "out loud", "#5a2a78", "#ffd23f"], ["milk bottles", "one's full of lead", "#1f6b3a", "#ffffff"], ["fried butter", "diet fried butter, $2 more", "#e0a81c", "#5a140c"], ["turkey leg", "it's an arm", "#7a3414", "#ffe9b0"], ["lemonade $14", "lemon not included", "#f2d43a", "#1f4a22"], ["corn dog", "no corn. no comment", "#c8551c", "#fff4dc"]];
  BOOTHS.forEach((_, i) => { CELL["booth" + i] = [i % 4 * 256, 192 + (i >> 2) * 64, 256, 64]; });
  function panel(g) {
    g.textAlign = "center"; g.textBaseline = "middle"; const F = k => `800 ${k}px "Barlow Condensed", "Arial Narrow", sans-serif`, line = (t, x, y, f, max, col) => { g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, x, y); };
    const card = (k, bg, edge) => { const [x, y, w, h] = CELL[k]; g.fillStyle = bg; g.fillRect(x, y, w, h); if (edge) { g.strokeStyle = edge; g.lineWidth = 3; g.strokeRect(x + 5, y + 5, w - 10, h - 10); } return [x + w / 2, y, w - 28]; }, two = (k, bg, ink, a, b, sub = ink) => { const [x, y, w] = card(k, bg, ink); line(a, x, y + 25, 38, w, ink); line(b, x, y + 49, 19, w, sub); };
    { const [x, y, w] = card("road", "#0f2a1c"); line("FRAUD PARK", x, y + 34, 58, w, "#ffc83a"); g.fillStyle = "#f7f3e2"; g.fillRect(12, 64, 488, 118); ["tonight: sold out", "tomorrow: cancelled", "no refunds either way"].forEach((t, i) => line(t, x, y + 86 + i * 37, 38, w - 10, i === 2 ? "#b3261e" : "#16181a")); }
    two("office", "#0f2a1c", "#ffc83a", "box office", "tickets are $10. fees are $399", "#f7f3e2"); two("stage", "#0f2a1c", "#ffc83a", "the no refund pavilion", "every seat's behind a pole", "#f7f3e2"); two("fair", "#b3261e", "#ffe9b0", "the state unfair", "you must be this tall to get ripped off");
    BOOTHS.forEach(([a, b, bg, ink], i) => two("booth" + i, bg, ink, a, b)); two("cattle", "#f7f3e2", "#5a140c", "livestock only", "you know who you are");
    { const [x, y, w] = card("butch", "#3a1a5c", "#ffd23f"); line("butch llamas football center", x, y + 33, 46, w, "#ffd23f"); } { const [x, y, w] = card("rules", "#f7f3e2", "#3a1a5c"); line("no spitting", x, y + 28, 38, w, "#b3261e"); ["on the turf", "at the ref", "that means you, 14"].forEach((t, i) => line(t, x, y + 58 + i * 24, 25, w, "#16181a")); }
    two("hooves", "#3a1a5c", "#ffd23f", "field house", "wipe your feet. all four", "#f7f3e2"); two("plaque", "#4a3a1c", "#f0dfae", "BUTCH", "never ran a play. just stood there"); two("eats", "#f7f3e2", "#3a1a5c", "snacks", "it's hay. it's $9"); two("back", "#3a1a5c", "#ffd23f", "leaving early?", "the llamas noticed", "#f7f3e2"); two("spit", "#ffd23f", "#3a1a5c", "spit zone", "first ten rows. bring a towel");
  }
  const small = matchMedia("(pointer: coarse)").matches, sheet = () => TEX.canvas(small ? 512 : 1024, small ? 256 : 512, g => { if (small) g.scale(0.5, 0.5); panel(g); });
  // hangs one up. x, y is the middle on the map, h0 the bottom, w how wide, and a is which way it looks (0 is east, a quarter turn is south)
  function sign(bucket, k, x, y, h0, w, a) {
    const [cx, cy, cw, ch] = CELL[k], e = 1.2, u0 = (cx + e) / 1024, u1 = (cx + cw - e) / 1024, v0 = 1 - (cy + ch - e) / 512, v1 = 1 - (cy + e) / 512, h = w * ch / cw, f = [Math.cos(a), Math.sin(a)], P = (i, z, u, v) => [x + f[1] * i * w / 2, z, y - f[0] * i * w / 2, u, v];
    bucket("lettering").quad(P(-1, h0, u0, v0), P(1, h0, u1, v0), P(1, h0 + h, u1, v1), P(-1, h0 + h, u0, v1), [f[0], 0, f[1]], [1.02, 1.02, 1.02]);
  }
  const tall = k => CELL[k][3] / CELL[k][2];

  // a pile of colored triangles that isn't part of any block, for things that move. f gets the same blob and limb everything else is made with, and a box
  function mold(f) {
    const p = [], n = [], c = [], put = (a, b, d, N, col, ns) => { const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], m = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], back = m[0] * N[0] + m[1] * N[1] + m[2] * N[2] < 0; for (const i of back ? [0, 2, 1] : [0, 1, 2]) { p.push(...[a, b, d][i].slice(0, 3)); n.push(...(ns ? ns[i] : N)); c.push(...col); } };
    const pile = { tri: put, quad(a, b, d, e, N, col, ns) { put(a, b, d, N, col, ns && [ns[0], ns[1], ns[2]]); put(a, d, e, N, col, ns && [ns[0], ns[2], ns[3]]); } }, S = CROWBAR.shaper(pile, (u, v) => ({ x: u, y: v }), [1, 0], [0, 1]);
    const box = (x, y, z, w, h, l, col, a = 0) => { const C = Math.cos(a), D = Math.sin(a), P = (i, j, k) => [x + (i * w * C - k * l * D) / 2, y + j * h, z + (i * w * D + k * l * C) / 2], face = (q, m) => pile.quad(...q.map(v => P(...v)), [m[0] * C - m[2] * D, m[1], m[0] * D + m[2] * C], col); face([[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]], [0, 1, 0]); face([[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1]], [0, -1, 0]); for (const s of [-1, 1]) { face([[s, 0, -1], [s, 0, 1], [s, 1, 1], [s, 1, -1]], [s, 0, 0]); face([[-1, 0, s], [1, 0, s], [1, 1, s], [-1, 1, s]], [0, 0, s]); } };
    f({ ...S, box, pile }); const g = new THREE.BufferGeometry(); for (const [k, a] of [["position", p], ["normal", n], ["color", c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); g.computeBoundingSphere(); return g;
  }
  return { UP, write, carve, wide, sheet, sign, tall, mold, CELL, BOOTHS };
})();
