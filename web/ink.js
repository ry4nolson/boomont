// tattoo shops. four of them, and what you get stays on whoever you're being. walk up to the door and it asks what and where.
// the shops, the names and everything on the wall are made up. it's three parts: the drawings, the buildings, and putting it on somebody.
// a tattoo is a thin piece of that person's own skin with the drawing on it, so it works on every body and nobody's picture gets touched.
"use strict";
const INK = (() => {
  const SPELL = "spell chek tatoos", STILL = "hold still tattoo", PERM = "that's permanent", REGRET = "regretomania", F = f => `800 ${f}px "Barlow Condensed", "Arial Narrow", sans-serif`, K = "#17181c", RED = "#c22a22", CREAM = "#f4ecd8", GREEN = "#2f6b3c", YEL = "#e8b42c", ORANGE = "#e8661a", COST = 60, OFF = 40;
  // at is a spot inside the building, face is which way its front looks
  const SHOPS = [
    { n: SPELL, at: [-1979, 177], face: [0, 1], what: ["boomton", "mow", "strenth", "loyaly", "loose", "nien"], board: "no refunds. no erasers.", done: ["looks right to me.", "i sounded it out.", "i before e. every time.", "that's how my cousin spells it."] },
    { n: STILL, at: [-663, 197], face: [1, 0], what: ["mama", "gusher", "mudbug", "skeeter"], board: "walk ins welcome. limp outs too", done: ["you flinched. it's got character now.", "all done. you can quit crying.", "don't scratch it. don't look at it either."] },
    { n: PERM, at: [834, 994], face: [-0.74, 0.67], what: ["barcode", "cone", "engine", "adhere"], board: "we told you. it's on the sign", done: ["no, it doesn't wash off. people ask.", "you signed the thing. it's done.", "that's gonna be there at your funeral."] },
    // somebody asked for a shop back on this corner. it's the first door on the odd side of park past fannin
    { n: REGRET, at: [277, 540], face: [-0.74, 0.67], what: ["exes", "barbed", "goodboy", "butterfly"], board: "ask about our cover ups", done: ["everybody loves it today.", "see you in about six months.", "we do cover ups on tuesdays.", "that's the best it's ever gonna look."] },
  ];

  // ---------------------------------------------------------------- the drawings. 100 tall, and 100 or 300 wide
  const path = (g, d, fill, stroke, w = 4) => { const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(p); } };
  const line = (g, t, x, y, f, max, col, it = "") => { g.font = it + F(f); const w = g.measureText(t).width; if (w > max) g.font = it + F(f * max / w); g.fillStyle = col; g.fillText(t, x, y); };
  const HEART = "M50 88C12 60 4 40 12 24C22 6 44 10 50 28C56 10 78 6 88 24C96 40 88 60 50 88Z", GAS = (g, t) => { g.lineJoin = g.lineCap = "round"; t(); };
  const ART = {
    boomton: { n: "boomton", w: 3, say: "hometown pride. they got most of it.", draw(g) { line(g, "BOOMTON", 150, 42, 82, 280, K); path(g, "M20 82H88M212 82H280", null, K, 4); line(g, "TEXAS", 150, 84, 32, 110, RED); } },
    mow: { n: "i love mow", w: 3, say: "for your mother. she'll know what it meant.", draw(g) { line(g, "I", 32, 54, 100, 60, K); g.save(); g.translate(70, 2); path(g, HEART, RED, K, 5); g.restore(); line(g, "MOW", 232, 54, 92, 118, K); } },
    strenth: { n: "strenth", w: 3, say: "get it where people can see you flex.", draw(g) { line(g, "STRENTH", 150, 52, 88, 284, K); path(g, "M12 8H288M12 95H288", null, K, 5); } },
    loyaly: { n: "loyaly", w: 3, say: "it means forever. so does the typo.", draw(g) { line(g, "loyaly", 150, 46, 96, 250, K, "italic "); path(g, "M30 84Q150 100 276 74Q220 96 262 92", null, RED, 4); } },
    loose: { n: "born to loose", w: 3, say: "one o too many. story of your life.", draw(g) { path(g, "M8 26L34 14V72L8 86L20 56ZM292 26L266 14V72L292 86L280 56Z", RED, K, 4); g.fillStyle = CREAM; g.fillRect(28, 12, 244, 66); g.strokeStyle = K; g.lineWidth = 4; g.strokeRect(28, 12, 244, 66); line(g, "BORN TO LOOSE", 150, 48, 58, 226, K); } },
    nien: { n: "four oh nien", w: 3, say: "the area code, the way it sounds.", draw(g) { line(g, "FOUR OH NIEN", 150, 52, 70, 284, "#1d4f9e"); path(g, "M12 14H288M12 90H288", null, K, 5); } },
    mama: { n: "mama", w: 1, say: "a classic. she's still gonna be mad.", draw(g) { path(g, HEART, RED, K, 5); path(g, "M22 26Q28 18 36 22", null, "#f2a49a", 4); path(g, "M2 40L14 36V60L2 66L7 52ZM98 40L86 36V60L98 66L93 52Z", YEL, K, 3); g.fillStyle = CREAM; g.fillRect(12, 34, 76, 27); g.strokeStyle = K; g.lineWidth = 3.5; g.strokeRect(12, 34, 76, 27); line(g, "MAMA", 50, 49, 30, 66, K); } },
    gusher: { n: "the gusher", w: 1, say: "swindletop, 1901. last time anything happened.", draw(g) { path(g, "M50 40C44 22 26 8 10 20C20 18 28 26 30 34C24 28 14 32 14 40C24 34 38 40 46 50H54C62 40 76 34 86 40C86 32 76 28 70 34C72 26 80 18 90 20C74 8 56 22 50 40Z", K); path(g, "M42 38L24 96M58 38L76 96M40 46H60M36 60H64M31 76H69M40 46L64 60M60 46L36 60M36 60L69 76M64 60L31 76M31 76L76 96M69 76L24 96", null, K, 4); path(g, "M14 96H86", null, GREEN, 6); } },
    mudbug: { n: "the crawfish", w: 1, say: "it's looking at you. the eyes are extra.", draw(g) { path(g, "M40 40L22 34L18 22M60 40L78 34L82 22M40 50L20 52M60 50L80 52M41 57L22 64M59 57L78 64M43 64L27 76M57 64L73 76", null, K, 4); path(g, "M18 24C4 18 6 2 18 2L17 12L25 5C32 12 28 24 18 24ZM82 24C96 18 94 2 82 2L83 12L75 5C68 12 72 24 82 24Z", RED, K, 3.5); path(g, "M50 24C62 24 64 40 62 54C61 68 58 76 58 82L70 92L58 92L50 98L42 92L30 92L42 82C42 76 39 68 38 54C36 40 38 24 50 24Z", RED, K, 4); path(g, "M39 56H61M40 65H60M42 74H58M44 82H56", null, K, 3); path(g, "M44 26L34 4M56 26L66 4", null, K, 2.5); g.fillStyle = K; for (const x of [44, 56]) { g.beginPath(); g.arc(x, 32, 3.6, 0, 7); g.fill(); } } },
    skeeter: { n: "life size mosquito", w: 1, say: "drawn from the one in here right now.", draw(g) { path(g, "M46 36C30 6 8 4 4 14C4 28 28 40 46 42ZM54 36C70 6 92 4 96 14C96 28 72 40 54 42Z", "#b9c6cf", K, 3); path(g, "M44 42L22 50L8 86M44 48L28 62L22 94M56 42L78 50L92 86M56 48L72 62L78 94", null, K, 3.5); path(g, "M50 34C58 34 60 46 57 56C56 70 53 84 50 92C47 84 44 70 43 56C40 46 42 34 50 34Z", K); path(g, "M45 60H55M46 69H54M47 78H53", null, RED, 4); g.fillStyle = K; g.beginPath(); g.arc(50, 27, 8, 0, 7); g.fill(); path(g, "M50 22V2", null, K, 3); g.fillStyle = RED; for (const x of [46, 54]) { g.beginPath(); g.arc(x, 26, 2.4, 0, 7); g.fill(); } } },
    barcode: { n: "barcode", w: 1, say: "scans at HELL. rings up as produce.", draw(g) { g.fillStyle = CREAM; g.fillRect(4, 10, 92, 80); g.fillStyle = K; let x = 10; for (const w of [4, 2, 6, 2, 2, 5, 3, 2, 6, 2, 4, 2, 3]) { g.fillRect(x, 16, w, 48); x += w + 3.1; } line(g, "$4.09", 50, 78, 26, 70, K); } },
    cone: { n: "a traffic cone", w: 1, say: "says done in 2030. it won't be.", draw(g) { path(g, "M42 6H58L80 80H20Z", ORANGE, K, 4); path(g, "M36 28H64L69 44H31ZM27 58H73L78 72H22Z", CREAM); path(g, "M8 80H92V94H8Z", ORANGE, K, 4); path(g, "M42 6H58L80 80H20Z", null, K, 4); } },
    engine: { n: "check engine", w: 1, say: "it's been on since march. now it matches.", draw(g) { GAS(g, () => { path(g, "M22 38H34V28H44V20H32V12H68V20H56V28H70L80 38V46H86V38H96V74H86V66H80V78H40L30 68H22V56H14V70H6V34H14V48H22Z", YEL, K, 4); line(g, "CHECK", 53, 54, 26, 46, K); }); } },
    adhere: { n: "your ad here", w: 1, say: "somebody's gonna call. don't pick up.", draw(g) { g.fillStyle = CREAM; g.fillRect(5, 12, 90, 76); g.setLineDash([9, 6]); g.strokeStyle = RED; g.lineWidth = 5; g.strokeRect(8, 15, 84, 70); g.setLineDash([]); line(g, "YOUR AD", 50, 40, 32, 72, K); line(g, "HERE", 50, 67, 34, 72, RED); } },
    exes: { n: "the exes", w: 3, say: "there's room for one more. there always is.", draw(g) { g.fillStyle = CREAM; g.fillRect(4, 10, 292, 80); g.strokeStyle = K; g.lineWidth = 4; g.strokeRect(4, 10, 292, 80); line(g, "TAMMY", 58, 52, 44, 88, K); line(g, "TAMMI", 154, 52, 44, 84, K); path(g, "M12 60L104 40M110 42L198 60", null, RED, 7); line(g, "TAMMIE", 246, 52, 44, 88, K); } },
    barbed: { n: "barbed wire", w: 3, say: "it's 1998 and you bench 185.", draw(g) { path(g, "M4 42Q40 66 77 42T150 42T223 42T296 42M4 60Q40 36 77 60T150 60T223 60T296 60", null, K, 6); for (const x of [40, 113, 187, 260]) path(g, `M${x - 14} 26L${x + 14} 76M${x + 14} 26L${x - 14} 76`, null, K, 6); } },
    goodboy: { n: "your dog", w: 1, say: "it says dog so nobody has to ask.", draw(g) { path(g, "M26 20C6 14 2 44 14 54L26 44ZM74 20C94 14 98 44 86 54L74 44Z", "#7a4a24", K, 4); path(g, "M50 8C74 8 80 28 76 46C73 62 62 70 50 70C38 70 27 62 24 46C20 28 26 8 50 8Z", "#c98f4e", K, 4); path(g, "M42 44H58L50 54Z", K); path(g, "M50 54V60M40 62Q50 68 60 62", null, K, 3); g.fillStyle = K; for (const [x, y, q] of [[37, 30, 6], [64, 36, 4]]) { g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); } line(g, "DOG", 50, 85, 30, 70, K); } },
    butterfly: { n: "a butterfly", w: 1, say: "number nine on the wall. forty of these a week.", draw(g) { path(g, "M47 46C36 10 4 4 6 28C7 46 26 52 47 50ZM53 46C64 10 96 4 94 28C93 46 74 52 53 50Z", "#8a3f9e", K, 4); path(g, "M47 52C24 52 12 66 20 80C30 94 46 76 48 58ZM53 52C76 52 88 66 80 80C70 94 54 76 52 58Z", "#e86aa8", K, 4); path(g, "M50 34V82", null, K, 7); path(g, "M50 36Q44 18 36 14M50 36Q56 18 64 14", null, K, 3); } },
  };
  const put = (g, k, x, y, h) => { g.save(); g.translate(x, y); g.scale(h / 100, h / 100); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineCap = "round"; ART[k].draw(g); g.restore(); };

  // ---------------------------------------------------------------- the signs. the name over the door is in the picture with everybody's wall signs (world.js). the rest is on a small one of our own, because that one ran out of room
  const LOOK = { [SPELL]: ["#1d4f9e", "#fff4d6", "#f4ecd8"], [STILL]: ["#14110f", "#f2a43a", "#c22a22"], [PERM]: ["#f4ecd8", "#17181c", "#17181c"], [REGRET]: ["#5a1a3c", "#ffe2b8", "#f0a030"] }, ROWS = { "ink roof": 1, "ink names": 1 }; SHOPS.forEach((s, i) => { ROWS["ink board " + i] = s; ROWS["ink wall " + i] = s; }); const KEYS = Object.keys(ROWS), SW = 1024, SH = 512; let rows = null;
  function paint(g, nm, x, y) {
    const q = ROWS[nm]; if (!q) return false; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, 512, 85); g.clip();
    if (nm === "ink roof") { g.fillStyle = "#e9e4d6"; g.fillRect(0, 0, 512, 85); line(g, "TAT OO", 250, 49, 88, 400, "#1d4f9e"); g.save(); g.translate(258, 40); g.rotate(-0.16); line(g, "T", 0, 0, 62, 60, RED); g.restore(); path(g, "M240 82L257 68L274 82", null, RED, 6); }      // somebody fixed it
    // three names side by side, squeezed, because they get pulled wide on the roof
    else if (nm === "ink names") ["RHONDA", "DARLENE", "YOUR NAME"].forEach((t, i) => { g.save(); g.translate(i * 512 / 3, 0); g.fillStyle = K; g.fillRect(0, 0, 171, 85); g.fillStyle = CREAM; g.fillRect(3, 6, 165, 73); g.save(); g.translate(85, 47); g.scale(0.62, 1); line(g, t, 0, 0, 74, 236, K); g.restore(); if (i < 2) path(g, "M10 60L160 26", null, RED, 11); g.restore(); });
    else if (/wall/.test(nm)) { g.fillStyle = "#3a2b20"; g.fillRect(0, 0, 512, 85); let u = 5; for (const k of [...q.what, ...q.what, ...q.what]) { const w = ART[k].w > 1 ? 162 : 78; if (u + w > 512) break; g.fillStyle = "#efe6cf"; g.fillRect(u, 4, w, 77); if (w > 100) put(g, k, u + 6, 18, 50); else put(g, k, u + 5, 9, 68); u += w + 6; } }
    else { const L = LOOK[q.n]; g.fillStyle = L[1]; g.fillRect(0, 0, 512, 85); g.fillStyle = L[0]; g.fillRect(5, 5, 502, 75); line(g, q.board, 256, 46, 62, 476, L[1]); }
    g.restore(); return true;
  }
  // on a phone there's no picture memory to spare, so they go in half size, four to a row, in whatever's left at the bottom of the big picture. if that ever fills up they get a small one of their own
  const PACK = matchMedia("(pointer: coarse)").matches ? ["ink spare 0", "ink spare 1", "ink spare 2"] : [], packed = () => PACK.length > 0 && !!rows && PACK.every(k => rows.has(k));
  function spare(g, nm, x, y) { const n = PACK.indexOf(nm); if (n < 0) return false; if (packed()) KEYS.slice(n * 4, n * 4 + 4).forEach((k, i) => { g.save(); g.translate(x + (i % 2) * 256, y + (i >> 1) * 42.5); g.scale(0.5, 0.5); g.lineJoin = g.lineCap = "round"; paint(g, k, 0, 0); g.restore(); }); return true; }
  const signs = () => { if (packed()) return TEX.canvas(4, 4, () => {}); const Z = PACK.length ? 0.5 : 1; return TEX.canvas(SW * Z, SH * Z, g => { g.scale(Z, Z); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = g.lineCap = "round"; KEYS.forEach((k, i) => paint(g, k, (i % 2) * 512, (i >> 1) * 85)); }); };
  const uv = (nm, a = 0, b = 1) => {
    const own = KEYS.indexOf(nm), box = (X, Y, w, h, e, W, H) => [(X + e + a * (w - 2 * e)) / W, 1 - (Y + h - e) / H, (X + e + b * (w - 2 * e)) / W, 1 - (Y + e) / H];
    if (own >= 0 && packed()) { const i = rows.get(PACK[own >> 2]), n = own & 3; return box((i % 4) * 512 + (n % 2) * 256, Math.floor(i / 4) * 85 + (n >> 1) * 42.5, 256, 42.5, 1, 2048, 2048); }
    if (own >= 0) return box((own % 2) * 512, (own >> 1) * 85, 512, 85, 1.5, SW, SH);
    const i = rows && rows.get(nm); return i === undefined || i === null ? null : box((i % 4) * 512, Math.floor(i / 4) * 85, 512, 85, 1.5, 2048, 2048);
  }, sheetOf = nm => nm in ROWS && !packed() ? "inked" : "sign";

  // ---------------------------------------------------------------- the buildings. all four were already on the map with nobody's name on them
  const mine = (c, q) => c.i === Math.floor(q.x / 250) && c.j === Math.floor(q.y / 250);
  // the front wall, off the raw map: the longest one looking the right way. x, y is the middle of it
  function front(s) {
    const b = buildingAt(...s.at); if (!b) return null; const p = b.p, n = p.length / 2; let best = null;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = p[2 * j] - p[2 * i], dy = p[2 * j + 1] - p[2 * i + 1], l = Math.hypot(dx, dy); if (l < 3) continue; let nx = dy / l, ny = -dx / l; const x = p[2 * i] + dx / 2, y = p[2 * i + 1] + dy / 2; if (inPoly(x + nx * 0.3, y + ny * 0.3, p)) { nx = -nx; ny = -ny; } if (nx * s.face[0] + ny * s.face[1] > 0.9 && (!best || l > best.l)) best = { x, y, nx, ny, l }; }
    return best;
  }
  // before the map gets indexed: no parking and no trees by the door
  function build(map) { for (const s of SHOPS) { const b = map.buildings.find(q => inPoly(...s.at, q.p)); if (!b) continue; const p = b.p, [fx, fy] = s.face; let far = -1e9; for (let i = 0; i < p.length; i += 2) far = Math.max(far, (p[i] - s.at[0]) * fx + (p[i + 1] - s.at[1]) * fy); const x = s.at[0] + fx * (far + 3), y = s.at[1] + fy * (far + 3), r = 4.5; map.areas.push({ k: "clear", own: 1, p: [x - r, y - r, x + r, y - r, x + r, y + r, x - r, y + r] }); } }
  function place(c) {
    for (const s of SHOPS) { const d = s.door; if (!d) continue; for (const k of ["autoSpots", "lotSpots"]) if (c[k]) c[k] = c[k].filter(q => Math.hypot(q.x - d.x, q.y - d.y) > 6); if (mine(c, d)) c.lamps.push({ x: d.x, y: d.y, z: 2.9, wall: 12, lot: 1, rgb: s.n === SPELL ? [1.1, 1.5, 2.3] : s.n === STILL ? [2.4, 1.1, 0.5] : s.n === REGRET ? [2.3, 1, 1.7] : [1.9, 1.7, 1.3] }); }
  }
  const NEON = { blue: [0.6, 2.2, 6], red: [6, 0.5, 0.3], amber: [6, 3.6, 0.9], pink: [6, 0.7, 2.6] };
  function shapes(T) {
    const { loose, bump, walls, deck, shopfront, backs, band, awning, kit, at, pt, box, beam, tube, bucket, CELL, plain } = T;
    const face = (S, s) => S.Es.filter(e => e.nx * s.face[0] + e.ny * s.face[1] > 0.9).sort((a, b) => b.l - a.l)[0];
    // a row off the sign picture on a wall. u is its middle, a to b is how much of the row
    function sign(E, nm, u, y0, w, d, h = w * 85 / 512, a = 0, b = 1) { const q = uv(nm, a, b); if (!q) return; const P = (i, j, x, y) => { const v = at(E, u - i * w / 2, d); return [v[0], y0 + j * h, v[1], x, y]; }; bucket(sheetOf(nm)).quad(P(-1, 0, q[0], q[1]), P(1, 0, q[2], q[1]), P(1, 1, q[2], q[3]), P(-1, 1, q[0], q[3]), [E.nx, 0, E.ny], [0.95, 0.95, 0.95]); }
    // a pipe with round ends, for arms and fingers and needles
    function limb(p, q, r0, r1, col, k = 12) { const d = q.map((v, i) => v - p[i]), L = Math.hypot(...d) || 1, t = d.map(v => v / L), a = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], X = (m, n) => [m[1] * n[2] - m[2] * n[1], m[2] * n[0] - m[0] * n[2], m[0] * n[1] - m[1] * n[0]], e0 = X(t, a), l = Math.hypot(...e0), e = e0.map(v => v / l), f = X(t, e), kt = bucket("kit"), R = (i, o, r, s, z) => { const w = i / k * TAU, n = e.map((v, j) => v * Math.cos(w) + f[j] * Math.sin(w)); return [[...o.map((v, j) => v + n[j] * r + t[j] * z), ...plain], n.map((v, j) => v * s + t[j] * Math.sign(z || 0) * (1 - s))]; };
      const rings = [[p, r0 * 0.5, 0.5, -r0 * 0.8], [p, r0, 1, 0], [q, r1, 1, 0], [q, r1 * 0.5, 0.5, r1 * 0.8]]; for (let j = 0; j < 3; j++) for (let i = 0; i < k; i++) { const s = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([m, n]) => R(m, ...rings[n])), m = [0, 1, 2].map(v => s.reduce((z, o) => z + o[1][v], 0)); kt.quad(...s.map(o => o[0]), m, col, s.map(o => o[1])); }
      for (const g of [0, 3]) for (let i = 0; i < k; i++) { const z = R(i, ...rings[g]), y = R(i + 1, ...rings[g]), c = [...rings[g][0].map((v, j) => v + t[j] * rings[g][3]), ...plain], n = t.map(v => v * (g ? 1 : -1)); kt.tri(c, z[0], y[0], n, col); } }
    // what every one of them has: a door in the middle, the drawings in the windows, a bench, and a board out front
    function shop(b, S, i, o) {
      const s = SHOPS[i], E = face(S, s) || S.Es[0], l = E.l, c = l / 2, h = b.h; S.wall = o.wall; S.wc = o.wc; S.pm = o.wall === "brick" ? "brick" : "kit"; walls(b.p, 0, h, o.wall, o.wc, 3.2, 3, false); deck(b, b.p, h, 0.5, o.wall, o.wc, o.trim, S.R, { units: 0 }); b.ownSign = 1;
      const wide = Math.min(l - 0.8, 19), u0 = c - wide / 2; shopfront(b, E, u0, u0 + wide, 2.8, 7, { pier: o.trim, bay: 3, doors: 1 }); bump(E, c - 1.35, c + 1.35, 0, 2.85, 0, 0.16, o.trim); kit(E, c - 0.98, c + 0.98, 0.06, 2.45, 0.19, CELL.shopdoor, [1, 1, 1], 4); for (const [a, e, y0, y1] of [[-1.2, -1.04, 0.06, 2.6], [1.04, 1.2, 0.06, 2.6], [-1.2, 1.2, 2.48, 2.62]]) bump(E, c + a, c + e, y0, y1, 0.16, 0.25, o.neon); E.res.push([u0, u0 + wide]);
      const side = wide / 2 - 1.7; for (const k of [-1, 1]) { const w = Math.min(side, 6.4), h2 = w * 85 / 512, u = c + k * (1.6 + w / 2); bump(E, u - w / 2 - 0.05, u + w / 2 + 0.05, 1.35, 1.45 + h2, 0.02, 0.1, o.trim); sign(E, "ink wall " + i, u, 1.4, w, 0.12); }
      const W = Math.min(l * 0.86, 10.5), H = W * 85 / 512, y = 3.15; bump(E, c - W / 2 - 0.12, c + W / 2 + 0.12, y - 0.1, y + H + 0.1, 0, 0.34, o.trim); sign(E, s.n, c, y, W, 0.36); bump(E, c - W / 2 - 0.12, c + W / 2 + 0.12, y - 0.22, y - 0.12, 0, 0.4, o.neon);
      for (const e of S.Es) if (e !== E) backs(b, S, e, 3, { pier: o.trim });
      { const u = c + 3.1, [x, z] = at(E, u, 1.9); loose("aframe", x, z, E.a, 0.95, 0.3, 0.8, () => { for (const k of [-1, 1]) bump(E, u + k * 0.9 - 0.04, u + k * 0.9 + 0.04, 0, 0.8, 1.7, 2.02, [0.2, 0.15, 0.1]); bump(E, u - 0.95, u + 0.95, 0.3, 0.76, 1.95, 2, [0.2, 0.15, 0.1]); sign(E, "ink board " + i, u, 0.37, 1.86, 2.02); }, { keep: 0.95, hard: 0.5, col: [0.6, 0.45, 0.3] }); }
      { const u = c - 3, [x, z] = at(E, u, 0.7); loose("bench", x, z, E.a, 0.9, 0.3, 0.85, () => { bump(E, u - 0.9, u + 0.9, 0.42, 0.5, 0.45, 0.95, [0.5, 0.32, 0.18]); bump(E, u - 0.9, u + 0.9, 0.6, 0.88, 0.4, 0.46, [0.5, 0.32, 0.18]); for (const k of [-0.75, 0.75]) bump(E, u + k - 0.05, u + k + 0.05, 0, 0.88, 0.42, 0.9, [0.1, 0.1, 0.11]); }, { keep: 0.9, hard: 1.2, col: [0.5, 0.32, 0.18] }); }
      return { E, l, c, h };
    }
    return {
      // the sign on the roof's spelled wrong too. somebody got up there with a can of red
      [SPELL](b, S) {
        const { h } = shop(b, S, 0, { wall: "brick", wc: [1.1, 1.05, 0.98], trim: [0.14, 0.28, 0.55], neon: NEON.blue }), q = uv("ink roof"); if (!q) return; const E = [...S.Es].filter(e => e.nx > 0.9).sort((a, z) => z.l - a.l)[0]; if (!E) return;
        const L = E.l * 0.86, w = Math.min(L * 85 / 512, 5), m = E.l / 2, y = h + 0.16, P = (u, d, a, e) => { const v = at(E, m + u * L / 2, d); return [v[0], y, v[1], a, e]; }, d0 = -2.1, k = P(1, 0)[2] < P(-1, 0)[2] ? 1 : -1; bucket(sheetOf("ink roof")).quad(P(-k, d0, q[0], q[1]), P(k, d0, q[2], q[1]), P(k, d0 - w, q[2], q[3]), P(-k, d0 - w, q[0], q[3]), [0, 1, 0], [0.9, 0.9, 0.9]);
      },
      // a tattoo machine the size of a truck, and it's going in
      [STILL](b, S) {
        const { E, c, h } = shop(b, S, 1, { wall: "brick", wc: [0.5, 0.42, 0.4], trim: [0.1, 0.085, 0.08], neon: NEON.red }), st = [0.62, 0.64, 0.68], br = [1, 0.62, 0.16], bk = [0.07, 0.07, 0.08], P = (u, y, d) => pt(E, c + u, d - 5.4, h + y);
        limb(P(0, 0.2, 0), P(0, 1.7, 0), 0.07, 0.12, st, 8); limb(P(0, 1.6, 0), P(0, 2.5, 0), 0.3, 0.42, st); limb(P(0, 2.5, 0), P(0, 4, 0), 0.55, 0.55, bk); for (let i = 0; i < 4; i++) limb(P(0, 2.7 + i * 0.36, 0), P(0, 2.76 + i * 0.36, 0), 0.6, 0.6, [0.2, 0.2, 0.22]);
        const bl = (u0, u1, y0, y1, d0, d1, col) => bump(E, c + u0, c + u1, h + y0, h + y1, d0 - 5.4, d1 - 5.4, col); bl(-0.5, 3.5, 4.1, 4.5, -0.55, 0.55, br); bl(3.1, 3.5, 4.5, 7.6, -0.55, 0.55, br); bl(-0.6, 3.5, 7.2, 7.5, -0.3, 0.3, st); for (const u of [1.05, 2.3]) { limb(P(u, 4.7, 0), P(u, 6.8, 0), 0.52, 0.52, [0.75, 0.1, 0.06]); for (const y of [4.6, 6.9]) limb(P(u, y, 0), P(u, y + 0.06, 0), 0.62, 0.62, bk); } limb(P(-0.2, 4.3, 0), P(-0.2, 7.3, 0), 0.09, 0.09, st, 8); limb(P(3.4, 5, 0), P(5.2, 0.4, -1.4), 0.1, 0.1, bk, 6); limb(P(5.2, 0.4, -1.4), P(9, 0.25, -3), 0.1, 0.1, bk, 6);
        const k = bucket("kit"); for (const [u, d, r] of [[0, 0, 1.5], [1.5, 0.9, 0.55], [-1.6, -0.8, 0.7], [-0.7, 1.7, 0.4]]) for (let i = 0; i < 14; i++) { const f = j => { const a = (i + j) / 14 * TAU, w = r * (1 + Math.sin(a * 3 + u) * 0.14); return [...P(u + Math.cos(a) * w, 0.17, d + Math.sin(a) * w), ...plain]; }, m = [...P(u, 0.17, d), ...plain]; k.tri(m, f(0), f(1), [0, 1, 0], [0.02, 0.02, 0.035]); }
      },
      // the heart everybody gets, with everybody they got it for. it leans back, so it reads from the street and from straight up
      [REGRET](b, S) {
        const { E, c, h } = shop(b, S, 3, { wall: "brick", wc: [0.82, 0.62, 0.66], trim: [0.2, 0.06, 0.14], neon: NEON.pink }), LEAN = 0.8, up = Math.cos(LEAN), back = Math.sin(LEAN), kt = bucket("kit"), post = [0.16, 0.14, 0.15];
        awning(E, 0.3, E.l * 0.5 - 10, 2.9, 1.2, [0.35, 0.1, 0.24], 1); awning(E, E.l * 0.5 + 10, E.l - 0.3, 2.9, 1.2, [0.35, 0.1, 0.24], 1);
        const P = (u, v, t = 0) => pt(E, c + u, -2.6 - v * back + t * up, h + 0.7 + v * up + t * back), N = [E.nx * up, back, E.ny * up], M = 40, R = j => { const a = j / M * TAU, s = Math.sin(a); return [s * s * s * 5.2, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 17) * 0.31]; };
        for (let j = 0; j < M; j++) { const a = R(j), e = R(j + 1), grow = (q, k) => [q[0] * k, 4.9 + (q[1] - 4.9) * k], f = (q, t) => [...P(q[0], q[1], t), ...plain], mid = [0, 4.9], x = e[0] - a[0], y = e[1] - a[1], l = Math.hypot(x, y) || 1, w = [-y / l, x / l], n = [0, 1, 2].map(i => P(w[0], w[1])[i] - P(0, 0)[i]);
          const A = grow(a, 1.07), Z = grow(e, 1.07); kt.tri(f(mid, 0.3), f(e, 0.3), f(a, 0.3), N, [0.72, 0.07, 0.07]); kt.tri(f(mid, 0.2), f(Z, 0.2), f(A, 0.2), N, [0.06, 0.05, 0.06]); kt.tri(f(mid, 0), f(A, 0), f(Z, 0), N.map(v => -v), [0.12, 0.1, 0.11]); kt.quad(f(A, 0), f(Z, 0), f(Z, 0.2), f(A, 0.2), n, [0.06, 0.05, 0.06]); }
        for (const u of [-2.6, 2.6]) for (const v of [3.2, 7]) { const q = P(u, v); limb([q[0], h, q[2]], q, 0.1, 0.1, post, 6); } limb([P(0, 0.1)[0], h, P(0, 0.1)[2]], P(0, 0.1), 0.16, 0.16, post, 6);
        for (let i = 0; i < 3; i++) { const q = uv("ink names", i / 3, (i + 1) / 3); if (!q) break; const v = 6.35 - i * 1.75, w = [3.9, 3.9, 3.1][i], f = (x, y, m, n) => [...P(-x * w, v + y * 0.78, 0.42), m, n]; bucket(sheetOf("ink names")).quad(f(-1, -1, q[0], q[1]), f(1, -1, q[2], q[1]), f(1, 1, q[2], q[3]), f(-1, 1, q[0], q[3]), N, [0.95, 0.95, 0.95]); }
      },
      // an arm on the roof, giving everybody a thumbs up it's gonna regret
      [PERM](b, S) {
        const { E, c, h } = shop(b, S, 2, { wall: "stucco", wc: [0.95, 0.9, 0.8], trim: [0.09, 0.09, 0.1], neon: NEON.amber }), sk = [0.86, 0.52, 0.34], P = (u, y, d) => pt(E, c + u, d - 5.6, h + y); awning(E, 0.3, E.l * 0.5 - 6, 2.9, 1.2, [0.1, 0.1, 0.11], 1); awning(E, E.l * 0.5 + 6, E.l - 0.3, 2.9, 1.2, [0.1, 0.1, 0.11], 1);
        limb(P(-10, 1.75, 0), P(-6.6, 1.75, 0), 1.72, 1.66, [0.75, 0.12, 0.09], 16); limb(P(-6.6, 1.65, 0), P(-1.4, 1.7, 0), 1.36, 1.5, sk, 16); limb(P(-1.4, 1.7, 0), P(4.6, 1.5, 0), 1.5, 0.92, sk, 16); limb(P(4.9, 1.6, 0), P(7.3, 1.75, 0), 1.25, 1.35, sk, 14);
        for (let i = 0; i < 4; i++) { const d = -1.15 + i * 0.77; limb(P(7.7, 2.5, d), P(8.6, 1.9, d), 0.46, 0.46, sk, 10); limb(P(8.6, 1.9, d), P(7.9, 1.05, d), 0.44, 0.42, sk, 10); } limb(P(6.3, 2.6, -0.9), P(6.6, 3.9, -1.1), 0.52, 0.48, sk, 10); limb(P(6.6, 3.9, -1.1), P(6.3, 5.1, -1.1), 0.47, 0.44, sk, 10);
        // what's on it. it curves over the top, so it reads from the street and from straight up
        const q = uv("ink roof"), kt = bucket("kit"), N = 7, D = (u, a) => { const r = 1.5 - Math.max(0, u + 1.4) * 0.0967 + 0.05; return [...P(u, 1.7 - Math.max(0, u + 1.4) * 0.033 + Math.sin(a) * r, Math.cos(a) * r), ...plain]; }, stripe = (u0, u1, a0, a1, col) => { for (let i = 0; i < N; i++) { const a = lerp(a0, a1, i / N), e = lerp(a0, a1, (i + 1) / N), m = (a + e) / 2; kt.quad(D(u0, a), D(u1, a), D(u1, e), D(u0, e), [E.nx * Math.cos(m), Math.sin(m), E.ny * Math.cos(m)], col); } };
        const INKED = [0.03, 0.035, 0.06], w = [0.34, 0.16, 0.46, 0.16, 0.16, 0.4, 0.24, 0.16, 0.46, 0.16, 0.34]; let u = -1.9; for (const x of w) { stripe(u, u + x, 0.35, 2.3, INKED); u += x + 0.2; }      // a barcode. it scans, if you've got a crane
      },
    };
  }

  // ---------------------------------------------------------------- where it goes on a person
  // from and to are the joints it sits between, t is how far down, face is which way that side looks when they're stood up (x is their left, z is ahead), w and h are the most room there is, in meters: around and along
  const BONE = { neck: 4, head: 5, upperL: 7, foreL: 8, handL: 9, fingersL: 10, upperR: 12, foreR: 13, handR: 14, fingersR: 15, shinL: 17, footL: 18, shinR: 21, footR: 22 };
  const SITES = {
    armL: { n: "left forearm", from: "foreL", to: "handL", t: 0.45, face: [0.45, 1, 0], w: 0.075, h: 0.17 }, armR: { n: "right forearm", from: "foreR", to: "handR", t: 0.45, face: [-0.45, 1, 0], w: 0.075, h: 0.17 },
    upL: { n: "left shoulder", from: "upperL", to: "foreL", t: 0.42, face: [0.6, 1, 0], w: 0.1, h: 0.15 }, upR: { n: "right shoulder", from: "upperR", to: "foreR", t: 0.42, face: [-0.6, 1, 0], w: 0.1, h: 0.15 },
    calfL: { n: "left calf", from: "shinL", to: "footL", t: 0.32, face: [0.35, 0, -1], w: 0.1, h: 0.19 }, calfR: { n: "right calf", from: "shinR", to: "footR", t: 0.32, face: [-0.35, 0, -1], w: 0.1, h: 0.19 },
    shinL: { n: "left shin", from: "shinL", to: "footL", t: 0.42, face: [0.25, 0, 1], w: 0.085, h: 0.19 }, shinR: { n: "right shin", from: "shinR", to: "footR", t: 0.42, face: [-0.25, 0, 1], w: 0.085, h: 0.19 },
    handL: { n: "left hand", from: "handL", to: "fingersL", t: 0.55, face: [0.45, 1, 0], w: 0.065, h: 0.065 }, handR: { n: "right hand", from: "handR", to: "fingersR", t: 0.55, face: [-0.45, 1, 0], w: 0.065, h: 0.065 },
    neck: { n: "neck", head: 0, face: [1, 0, 0], w: 0.08, h: 0.055 }, face: { n: "face", head: 0.36, face: [0.66, 0, 0.75], w: 0.05, h: 0.05 }, brow: { n: "forehead", head: 0.72, face: [0, 0, 1], w: 0.095, h: 0.04 },
  };
  // the middle of their face. what color they are, for telling skin from hair and sleeves
  const NOSE = { head: 0.42, face: [0, 0, 1], w: 0.06, h: 0.06 };
  // ryan's got real ones on him already. nobody inks over those
  const TAKEN = { ryan: ["armL", "armR", "upL", "calfL", "calfR"] };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const joint = (P, b) => [P.J[b * 3], P.J[b * 3 + 1], P.J[b * 3 + 2]];
  function skull(P) { if (P.inkHead) return P.inkHead; const g = P.m[0].geometry.attributes, p = g.position.array, I = g.skI.array, W = g.skW.array, lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < g.grp.count; i++) { if (g.grp.array[i] !== 0) continue; let w = 0; for (let k = 0; k < 4; k++) if (I[i * 4 + k] === 5) w += W[i * 4 + k] / 255; if (w > 0.9 && Math.abs(p[i * 3] / 12000 - P.J[15]) < 0.11) for (let e = 0; e < 3; e++) { const v = p[i * 3 + e] / 12000; lo[e] = Math.min(lo[e], v); hi[e] = Math.max(hi[e], v); } } return P.inkHead = { lo, hi }; }
  // the piece of skin. every corner of it knows how far around and how far along it is, in meters. lod is which model, the close one or the simple one
  function cut(P, k, lod = 0, base = null) {
    const s = SITES[k] || NOSE, g = P.m[lod].geometry, A = g.attributes, p = A.position.array, N = A.normal.array, G = A.grp.array, I = A.skI.array, W = A.skW.array, uvs = A.uv.array, idx = g.index.array; let o, up, on;
    if (s.head !== undefined) { const { hi } = skull(P), j = joint(P, 5), n = joint(P, 4); up = [0, 1, 0]; o = [j[0], k === "neck" ? (j[1] + n[1]) / 2 : j[1] + (hi[1] - j[1]) * s.head, k === "neck" ? (j[2] + n[2]) / 2 : (skull(P).lo[2] + hi[2]) / 2]; on = k === "neck" ? [3, 4, 5] : [5]; }
    else { const a = joint(P, BONE[s.from]), b = joint(P, BONE[s.to]); up = unit(sub(a, b)); o = a.map((v, i) => v + (b[i] - v) * s.t); on = [BONE[s.from], BONE[s.to]]; if (/hand/.test(k)) on.push(BONE[s.from] - 1); }
    const f = dot(s.face, up), mid = unit(s.face.map((v, i) => v - up[i] * f)), side = cross(up, mid), V = [], R = [], rad = i => { const r = sub([p[i * 3] / 12000, p[i * 3 + 1] / 12000, p[i * 3 + 2] / 12000], o), y = dot(r, up); return [dot(r, side), dot(r, mid), y]; };
    // how thick they are there, so it doesn't stretch
    for (let i = 0; i < G.length; i++) if (G[i] === 0 && on.includes(I[i * 4])) { const [x, z, y] = rad(i); if (Math.abs(y) < Math.max(0.04, s.h / 2) && z > 0 && Math.abs(x) < z) R.push(Math.hypot(x, z)); } if (!base && R.length < 3) return null; R.sort((a, b) => a - b); const r0 = base ? base.r0 : R[s.head === undefined ? R.length >> 1 : R.length >> 2], fit = Math.min(1, r0 * 2.3 / s.w), w = s.w * fit, h = s.h * (s.h > s.w * 1.4 ? 1 : fit);
    const pos = [], nor = [], at = [], si = [], sw = [], tx = []; let over = 0;
    for (let i = 0; i < idx.length; i += 3) {
      const t = [idx[i], idx[i + 1], idx[i + 2]]; if (t.some(v => G[v] > 4)) continue; const q = t.map(v => { const [x, z, y] = rad(v); return [Math.atan2(x, z), y, z]; }); if (q.some(v => Math.abs(v[0]) > 2.2)) continue; if (t.some(v => dot([N[v * 4], N[v * 4 + 1], N[v * 4 + 2]], mid) < -20)) continue;
      const u = q.map(v => v[0] * r0), y = q.map(v => v[1]); if (Math.min(...u) > w / 2 || Math.max(...u) < -w / 2 || Math.min(...y) > h / 2 || Math.max(...y) < -h / 2) continue;
      const mine = t.some(v => on.includes(I[v * 4])) && !t.some(v => G[v] !== 0), out = q.reduce((l, v, j) => l + Math.hypot(rad(t[j])[0], v[2]), 0) / 3; if (out > r0 * (base ? 1.8 : s.head === undefined ? 1.45 : 1.25)) { if (out < r0 * 1.25 + 0.14) over += Math.abs((u[1] - u[0]) * (y[2] - y[0]) - (u[2] - u[0]) * (y[1] - y[0])) / 2; continue; } if (!mine) continue;      // hair or a skirt hanging over it
      t.forEach((v, j) => { const n = [N[v * 4], N[v * 4 + 1], N[v * 4 + 2]]; for (let e = 0; e < 3; e++) pos.push(p[v * 3 + e] + n[e] / 127 * 20); nor.push(n[0], n[1], n[2], 0); at.push(u[j], y[j]); for (let e = 0; e < 4; e++) { si.push(I[v * 4 + e]); sw.push(W[v * 4 + e]); } tx.push(uvs[v * 2] / 65535, uvs[v * 2 + 1] / 65535); });
    }
    if (!pos.length) return null; return { pos, nor, at, si, sw, tx, w, h, r0, over: over / (w * h), o: o.map((v, i) => v + mid[i] * r0), mid, up, bone: on[0] === 3 ? 4 : on[0] };
  }
  // the color of somebody's skin at a few spots on a piece, off their own picture. it's how it knows a sleeve from an arm
  const pics = new Map();
  function look(P) { const img = P.m[0].material.map.image; let q = pics.get(P); if (q && q.img === img) return q; const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, 256, 256); pics.set(P, q = { img, d: g.getImageData(0, 0, 256, 256).data }); return q; }
  function shades(P, c) { const d = look(P).d, l = []; for (let i = 0; i < c.at.length; i += 6) { const m = j => (c.at[i + j] + c.at[i + 2 + j] + c.at[i + 4 + j]) / 3; if (Math.abs(m(0)) > c.w / 2 || Math.abs(m(1)) > c.h / 2) continue; const u = (c.tx[i] + c.tx[i + 2] + c.tx[i + 4]) / 3, v = (c.tx[i + 1] + c.tx[i + 3] + c.tx[i + 5]) / 3, o = (Math.min(255, v * 256 | 0) * 256 + Math.min(255, u * 256 | 0)) * 4, x = c.at, a = Math.abs((x[i + 2] - x[i]) * (x[i + 5] - x[i + 1]) - (x[i + 4] - x[i]) * (x[i + 3] - x[i + 1])) / 2; l.push([d[o], d[o + 1], d[o + 2], a]); } return l; }
  const skinny = ([r, g, b]) => { const m = r + g + b; return m > 60 && r / m > 0.375 && r / m < 0.62 && g / m > 0.24 && g / m < 0.36 && g >= b * 0.98; };
  const pieces = new Map();
  function piece(P, name, k, lod = 0) { const id = name + "|" + k + "|" + lod; if (!pieces.has(id)) { const c = P.m[0].geometry ? cut(P, k, lod, lod ? piece(P, name, k) : null) : null; if (c) { let ok = 0, all = 0, sum = [0, 0, 0]; const ref = k === "nose" ? null : piece(P, name, "nose"), lum = ref && ref.lum || 0; for (const q of shades(P, c)) { all += q[3]; const m = q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11; if (skinny(q) && (!lum || m > lum * 0.62 && m < lum * 1.7)) ok += q[3]; for (let e = 0; e < 3; e++) sum[e] += q[e] * q[3]; } c.bare = all ? ok / all : 0; c.full = all / (c.w * c.h); c.lum = all ? (sum[0] * 0.3 + sum[1] * 0.59 + sum[2] * 0.11) / all : 0; c.dark = clamp((100 - c.lum) / 45, 0, 1); } pieces.set(id, c); } return pieces.get(id); }
  // everywhere that's skin and not clothes on whoever this is
  function bare(name) { const P = FOLK.data && FOLK.data.people.find(q => q.name === name); if (!P) return []; const l = Object.keys(SITES).filter(k => { if ((TAKEN[name] || []).includes(k)) return false; const c = piece(P, name, k); return c && c.over < (/face|brow/.test(k) ? 0.7 : /neck|calf/.test(k) ? 0.25 : 0.45) && c.bare > (k === "face" ? 0.6 : 0.8) && c.full > 0.55; }); return l.length ? l : ["face"]; }

  // ---------------------------------------------------------------- drawing it
  const CELL = {}, meshes = new Map(); let mat = null, inst = null, U_ = null; Object.keys(ART).filter(k => ART[k].w === 1).forEach((k, i) => { CELL[k] = [i % 4 * 128, (i >> 2) * 128, 128, 128]; }); Object.keys(ART).filter(k => ART[k].w > 1).forEach((k, i) => { CELL[k] = [i % 2 * 256, 384 + (i >> 1) * 85, 255, 85]; });
  function sheet() { const c = document.createElement("canvas"); c.width = 512; c.height = 768; const g = c.getContext("2d"); for (const k in CELL) { const [x, y, w, h] = CELL[k], m = 4; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); put(g, k, x + m, y + m, h - 2 * m); g.restore(); } return c; }
  // people.js gives us the way it makes meshes and the part of the shader that bends people
  function init(i, dress) { inst = i; U_ = dress; }
  function material() {
    const t = new THREE.CanvasTexture(sheet()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.75, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { folk: 1, ink: 1 }); const was = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => { was(sh, r); U_(sh); sh.uniforms.uInk = { value: t };
      sh.vertexShader = sh.vertexShader.replace("attribute vec3 iShirt, iPants, iHair, iHat;", "").replace(/vTint = grp[^;]*;/, "vTint = vec3(1.);").replace("#include <common>", "#include <common>\nattribute vec2 at; attribute vec4 iCell; attribute vec4 iFit; varying vec2 vI; varying vec4 vCell; varying vec2 vOn;").replace("#include <project_vertex>", "vI = (iFit.x < 0. ? vec2(-at.y / -iFit.x, -at.x / iFit.y) : vec2(at.x / iFit.x, -at.y / iFit.y)) + .5; vCell = iCell; vOn = iFit.zw;\n#include <project_vertex>");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uInk; varying vec2 vI; varying vec4 vCell; varying vec2 vOn;").replace("#include <map_fragment>", "vec2 q_ = clamp(vI, 0., 1.); vec4 k_ = texture2D(uInk, vec2(vCell.x + q_.x * vCell.z, vCell.y - q_.y * vCell.w)); if (max(abs(vI.x - .5), abs(vI.y - .5)) > .5) k_.a = 0.; vec3 c_ = k_.rgb / max(k_.a, .01) ; c_ = k_.rgb; c_ = mix(c_, max(c_, vec3(.72, .66, .56) * (1. - 2. * max(c_.r, max(c_.g, c_.b)))), vOn.y); float s_ = step(vI.y, vOn.x); diffuseColor = vec4(mix(vec3(.12, .1, .42), c_, s_), k_.a * mix(.12 + .5 * (1. - dot(k_.rgb, vec3(.3, .6, .1))), .88, s_)); if (diffuseColor.a < .02) discard;");      // on dark skin the black goes light. the part that isn't done yet is purple, like the paper they trace it off of
    };
  }
  function mesh(P, name, k, lod, l) {
    const id = name + "|" + k + "|" + lod + (l ? "|" + SHAPE.key(l) : ""); if (meshes.has(id)) return meshes.get(id); const c = piece(P, name, k, lod); if (!c) { meshes.set(id, null); return null; } if (!mat) material();
    const g = new THREE.BufferGeometry(), a = (n, v, s, norm) => g.setAttribute(n, new THREE.BufferAttribute(v, s, norm)), n = c.pos.length / 3; a("position", Float32Array.from(c.pos), 3); a("normal", Int8Array.from(c.nor), 4, true); a("at", Float32Array.from(c.at), 2); a("skI", Uint8Array.from(c.si), 4); a("skW", Uint8Array.from(c.sw), 4, true); a("grp", new Uint8Array(n), 1); a("uv", new Float32Array(n * 2), 2); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3);
    const m = inst(l ? SHAPE.geo(g, P, l) : g, mat, 4, [["iRow", 2], ["iCell", 4], ["iFit", 4]], false); m.renderOrder = 2; meshes.set(id, m); m.piece = c; return m;
  }
  const good = (s, name) => { const o = {}; if (name !== "spade" && s && typeof s === "object") for (const k in SITES) if (Object.hasOwn(s, k) && typeof s[k] === "string" && Object.hasOwn(ART, s[k]) && !(TAKEN[name] || []).includes(k)) o[k] = s[k]; return o; };      // it might come from a friend or an old save
  const key = () => SAVE.me || "nobody", own = () => good(SAVE.ink && SAVE.ink[key()], SAVE.me);
  let mineKey = "", mineIs = {}; const on_ = () => { const s = key() + JSON.stringify(SAVE.ink && SAVE.ink[key()] || 0); if (s !== mineKey) { mineKey = s; mineIs = own(); } return mineIs; };
  function clear() { for (const m of meshes.values()) if (m) m.count = 0; }
  // people.js calls this for everybody it draws. from is the mesh their body just went in, n which one of them, row is their row of bones
  const M_ = new THREE.Matrix4(), B_ = new THREE.Matrix4(); let shot = null;
  function wear(p, P, name, from, n, row, buf, lod) {
    const l = p.isPlayer ? on_() : p.ink; if (!l && !(p.isPlayer && open_)) return; const see = p.isPlayer && open_ ? open_ : null, all = see && see.k ? { ...l, [see.k]: see.d } : l;
    for (const k in all) {
      const d = all[k]; if (!d) continue; const m = mesh(P, name, k, lod, SHAPE.has(p.mk) ? p.mk : null); if (!m || m.count >= m.max) continue; const i = m.count++, c = m.piece, [x, y, w, h] = CELL[d], a = ART[d].w, turn = a > 1 && c.h > c.w * 1.4, long = turn ? Math.min(c.h, c.w * a) : Math.min(c.w, c.h * a), tall = long / a; from.getMatrixAt(n, M_); m.setMatrixAt(i, M_); m.A.iRow.setXY(i, row, 0);
      m.A.iCell.setXYZW(i, x / 512, 1 - y / 768, w / 512, h / 768); m.A.iFit.setXYZW(i, turn ? -long : long, tall, see && see.k === k ? see.done : 2, p.mk ? clamp((p.mk.skin - 3.5) / 3, 0, 1) : c.dark);
    }
    if (see) { const c = piece(P, name, see.at, lod); if (c) { from.getMatrixAt(n, M_); const o = row * 300 + c.bone * 12; B_.set(...buf.subarray(o, o + 12), 0, 0, 0, 1); M_.multiply(B_); const v = new THREE.Vector3(...c.o).applyMatrix4(M_), w = new THREE.Vector3(...c.mid).transformDirection(M_); shot = { p: [v.x, v.y, v.z], n: [w.x, w.y, w.z], at: see.at }; } }
  }
  const finish = done => { for (const m of meshes.values()) if (m && (m.count || m.src)) done(m); };

  // ---------------------------------------------------------------- in the chair
  const S = () => GAME.S, body = () => player.mk ? player.mk.who : SAVE.me && FOLK.data && FOLK.data.people.some(p => p.name === SAVE.me) ? SAVE.me : "tee", price = n => SAVE.crime ? n : 0, el = id => document.getElementById(id);
  let open_ = null, armed = true, last = null, was = null, cam = null, t = 0, stickD = 0, buzz = 0, said = "";
  function go(p) {
    if (CREW.no()) return Math.hypot(p.x - car.x, p.y - car.y) < 3 ? "they shake their head and point at the door." : "";
    const d = Math.hypot(p.x - car.x, p.y - car.y), s = p.shop; if (open_ || S().dead || S().busted || S().enter || DEMO.on || STRESS.on) return ""; if (car !== player) return Math.hypot(car.vx, car.vy) < 3 ? "they can't do it through the window. get out." : "";
    if (S().mount) return "no pets on the table. hop off."; if (d > 1.9 || !armed) return ""; if (S().stars) return "not with the cops outside. lose them first."; if (MISSIONS.cur) return "you're on the clock. finish the job first."; if (S().carry || Math.hypot(player.vx, player.vy) > 6) return ""; start(s); return "";
  }
  hooks.step.push(() => { if (!armed && !open_ && (!last || Math.hypot(last.x - player.x, last.y - player.y) > 2.6)) armed = true; });      // you have to step away from the door before it asks again
  const sites = () => open_.sites, list = () => [...open_.shop.what, ...(own()[open_.at] ? [""] : [])];
  function start(shop) {
    armed = false; last = shop.door; const l = bare(body()); open_ = { shop, sites: l, at: l[0], i: 0, d: shop.what[0], k: l[0], done: 0, busy: 0 }; t = 0; cam = null; shot = null; said = ""; stickD = 9; was = {}; for (const k of ["hour", "cloudy", "rain", "wet", "flood", "flash", "grey", "cine"]) was[k] = env[k];
    was.hid = people.filter(p => p !== player && !p.hidden && Math.hypot(p.x - player.x, p.y - player.y) < 6); for (const p of was.hid) p.hidden = 1; was.pets = CREW.pets.filter(p => !p.hidden); for (const p of was.pets) p.hidden = 1; player.vx = player.vy = 0; player.pose = 0; player.a = shop.door.a; player.x = shop.door.x; player.y = shop.door.y;
    el("ink").hidden = false; el("hud").hidden = true; el("i-line").textContent = ""; for (const k of l) { const b = document.createElement("button"); b.textContent = SITES[k].n; b.dataset.k = k; b.onclick = e => { e.stopPropagation(); b.blur(); spot(k); }; el("i-line").appendChild(b); } HUD.fade(); show(); if (document.activeElement) document.activeElement.blur();
  }
  function close() { if (!open_) return; open_ = null; Object.assign(env, { hour: was.hour, cloudy: was.cloudy, rain: was.rain, wet: was.wet, flood: was.flood, flash: was.flash, grey: was.grey, cine: null }); for (const p of was.hid) p.hidden = 0; for (const p of was.pets) p.hidden = 0; el("ink").hidden = true; el("hud").hidden = false; GLIDE.go(); HUD.fade(); HUD.dirty(); }
  function show() {
    const o = open_, a = o.d && ART[o.d], has = own()[o.at], same = has && has === o.d; el("i-shop").textContent = o.shop.n; el("i-name").textContent = a ? a.n : "nothing"; el("i-say").textContent = said || (a ? a.say : "the laser. it hurts worse than the needle did.");
    const c = price(a ? COST : OFF); el("i-go").textContent = o.busy ? "hold still" : same ? "already got it" : (a ? "ink it" : "take it off") + (c ? ` $${c}` : ""); el("i-go").disabled = !!(o.busy || same); for (const b of el("i-line").children) { b.setAttribute("aria-pressed", b.dataset.k === o.at); b.textContent = SITES[b.dataset.k].n + (own()[b.dataset.k] ? " *" : ""); if (b.dataset.k === o.at) el("i-line").scrollTo({ left: b.offsetLeft - (el("i-line").clientWidth - b.offsetWidth) / 2, behavior: "smooth" }); }
  }
  function pickD(i) { const o = open_, l = list(); o.i = (i + l.length) % l.length; o.d = l[o.i]; o.k = o.at; o.done = own()[o.at] === o.d ? 2 : 0; said = ""; show(); }
  const awake = () => open_ && t > 0.4 && !open_.busy, step = d => { if (!awake()) return; SFX.tick(); pickD(open_.i + d); };
  function spot(k) { if (!awake() || !sites().includes(k)) return; SFX.tick(); open_.at = k; pickD(Math.min(open_.i, list().length - 1)); }
  const move = d => { const l = sites(); spot(l[(l.indexOf(open_.at) + d + l.length) % l.length]); };
  function buy() {
    if (!awake()) return; const o = open_, has = own()[o.at]; if (has === o.d) return; const c = price(o.d ? COST : OFF); if (c > SAVE.cash) { said = `it's $${c}. you've got $${SAVE.cash}. they take cash, not promises.`; return show(); }
    if (c) GAME.pay(-c); o.busy = 0.001; o.done = 0; said = o.d ? pick(["hold still.", "don't breathe. okay, breathe a little.", "this is the easy part."]) : "this is gonna smell weird."; show();
  }
  function finishUp() { const o = open_, l = { ...own() }; if (o.d) l[o.at] = o.d; else delete l[o.at]; if (!SAVE.ink || typeof SAVE.ink !== "object") SAVE.ink = {}; SAVE.ink[key()] = l; save(); NET.hello(); o.busy = 0; o.done = 2; said = o.d ? pick(o.shop.done) : "gone. mostly. it's a shadow now. you've got a shadow."; if (!o.d) { o.i = 0; o.d = o.shop.what[0]; o.done = 0; } SFX.pickup(); show(); }
  function press_(c, e) {
    if (/^(Escape|KeyP|PadB|PadMenu)$/.test(c)) return open_.busy ? 0 : close(); if (!awake()) return; if (/^(ArrowLeft|KeyA|PadLeft)$/.test(c)) step(-1); else if (/^(ArrowRight|KeyD|PadRight)$/.test(c)) step(1); else if (/^(ArrowUp|KeyW|PadUp)$/.test(c)) move(-1); else if (/^(ArrowDown|KeyS|PadDown)$/.test(c)) move(1);
    else if (/^(Enter|Space|PadA)$/.test(c) && !(e && e.code && el("ink").contains(document.activeElement))) buy();
  }
  // the world waits outside. the camera goes to wherever the needle's going
  function frame(dt) {
    const o = open_, SPAN = 2.6; t += dt; const push = Math.abs(pad.x) > 0.5 ? Math.sign(pad.x) : 0; if (stickD === 9) { if (!push && t > 0.4) stickD = 0; } else if (push !== stickD) { stickD = push; if (push) step(push); }
    if (o.busy) { o.busy += dt; o.done = o.d ? o.busy / SPAN : 2; if ((buzz -= dt) < 0) { buzz = 0.2; SFX.needle(); } if (o.busy > SPAN) finishUp(); } Object.assign(env, { hour: 16, cloudy: 0, rain: 0, wet: 0, flood: 0, flash: 0, grey: 0 });
    const wide = innerWidth / innerHeight, side = wide > 1.15, s = SITES[o.at], far = 2.3, half = s.h > 0.1 ? 0.29 : 0.21, fov = Math.atan(half / far) * 360 / Math.PI, z = player.z + 1.2; player.a += angDiff(o.shop.door.a + (/^(arm|up|hand)/.test(o.at) ? Math.sign(s.face[0]) * 0.7 : Math.atan2(s.face[0], s.face[2])), player.a) * Math.min(1, dt * 6);      // any closer and the camera cuts them open. they turn so it never ends up inside the shop
    if (shot && shot.at === o.at) { const n = unit([shot.n[0], clamp(shot.n[1], -0.15, 0.45), shot.n[2]]), rx = -n[2], rz = n[0], rl = Math.hypot(rx, rz) || 1, dx = side ? half * wide * 0.42 : 0, dy = side ? 0 : -half * 0.42, L = [shot.p[0] - rx / rl * -dx, shot.p[1] + dy, shot.p[2] - rz / rl * -dx], C = [L[0] + n[0] * far, L[1] + n[1] * far, L[2] + n[2] * far], k = cam ? 1 - Math.exp(-dt * 7) : 1; cam = cam || { L, C }; for (const [a, b] of [[cam.L, L], [cam.C, C]]) for (let i = 0; i < 3; i++) a[i] += (b[i] - a[i]) * k; env.cine = { pos: [...cam.C], look: [...cam.L], fov }; }
    else if (!cam) env.cine = { pos: [player.x + Math.sin(player.a) * 2.6, z + 0.3, player.y - Math.cos(player.a) * 2.6], look: [player.x, z, player.y], fov: 40 };
    R3.frame(dt, { x: player.x, y: player.y, z: player.z, vx: 0, vy: 0, len: 1 }); SFX.update(dt);
  }
  for (const [id, f] of [["i-prev", () => step(-1)], ["i-next", () => step(1)], ["i-go", buy], ["i-back", () => open_ && !open_.busy && close()]]) el(id).addEventListener("click", e => { e.stopPropagation(); el(id).blur(); f(); });
  // where the door is comes off the map, and it has to be ready before the blocks get built
  function doors() { for (const s of SHOPS) { const f = front(s); if (f) s.door = { x: f.x + f.nx * 1.5, y: f.y + f.ny * 1.5, a: Math.atan2(f.nx, -f.ny) }; } }
  hooks.ready.push(() => { for (const s of SHOPS) if (s.door) GAME.places.push({ kind: "ink", n: s.n, x: s.door.x, y: s.door.y, z: groundAt(s.door.x, s.door.y, 0).z, r: 7, go, shop: s }); });
  return { SHOPS, PACK, signs, spare, LOOK, ART, SITES, build, place, shapes, doors, init, clear, wear, finish, bare, good, own, any: () => Object.keys(own()).length > 0, frame, key: press_, start, close, spot, step, buy, door: (x, y) => SHOPS.some(s => s.door && Math.hypot(x - s.door.x, y - s.door.y) < 14), shop: n => SHOPS.some(s => s.n === n), get on() { return !!open_; }, get at() { return open_; }, piece, get meshes() { return meshes; }, set rows(m) { rows = m; } };
})();
