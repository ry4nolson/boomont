// food trucks. six trailers parked around town, and the green van the taco one used to be.
// all six are the same trailer with different paint: `KIND` says whose it is and where, `trailer` builds it, and every sign's on one picture.
// the taco one's off a photo ryan sent, the new trailer next to the old truck. the name's made up and so are the others. the one at tempted'ish is the other brother in law's (ryan: there really is one there). it's got the same signs as the first one, `cell` says whose, because the picture's full. the jokes are on the menus, never on who's cooking.
// eating works like the tacos do (perks.js). hit one hard enough and it goes over like anything else (`loose` in world.js).
"use strict";
const TRUCKS = (() => {
  const S = GAME.S, PAINT = 0x5aa51f, FLOOR = 0.62, TOP = 3.0, HL = 3.1, HW = 1.15, INK = "#17181c", CREAM = "#fff6df";      // the van's green is on no other car. that's how a friend's game knows which one it is
  // x and y are the middle of the trailer, n is which way the window looks. open and shut are hours, and shut can be past midnight
  const KIND = [
    { n: "tacos el cuñado", x: -238.3, y: -725.6, N: [1, 0], open: 10, shut: 26, who: "polo", col: [0.92, 0.47, 0.03], trim: [0.05, 0.3, 0.09], bg: "#f0a21a", edge: "#12602a", van: 1, what: "the tacos",
      top: ["TACOS", "EL CUÑADO"], tint: [CREAM, "#ffd21f"], sub: "somebody's brother in law", menu: ["tacos", "bigger tacos", "burrito", "burrito (2 people)", "torta", "quesadilla", "409 combo: 4 for $9"],
      ate: ["four tacos. you'd do anything for this family.", "you got the two person burrito. alone. nobody can hurt you. much.", "extra green sauce. you're running, and you don't know where."], talk: ["\"it's my sister's husband's truck. so it's my truck.\"", "\"the green one's retired. it earned it.\"", "\"green sauce or red? wrong. both.\"", "\"family discount? everybody says they're family.\""] },
    { n: "boil advisory", x: -2113.4, y: -876, N: [0, -1], open: 10, shut: 22, who: "overall", col: [0.05, 0.22, 0.42], trim: [0.75, 0.08, 0.04], bg: "#163a63", edge: "#c8281a", what: "the gumbo",
      top: ["BOIL", "ADVISORY"], tint: [CREAM, "#ffb52e"], sub: "gumbo. the city said to", menu: ["gumbo", "gumbo, no okra", "leave, then", "boudin", "etouffee", "rice", "water (boiled)"],
      ate: ["a quart of gumbo in this heat. you feel fast and damp.", "you asked for no okra. they gave you extra. you feel great.", "boudin on a stick. nothing can stop you."], talk: ["\"the city said boil it. so i put a roux in it.\"", "\"is it lifted? the notice? no ma'am. never.\"", "\"it's not spicy.\" he's crying.", "\"potato salad goes IN it. don't argue with me.\""] },
    { n: "meat sweats", x: -1036.1, y: 1346.1, N: [0.722, 0.692], open: 10, shut: 21, who: "dad", col: [0.13, 0.05, 0.035], trim: [0.85, 0.3, 0.03], bg: "#2a120c", edge: "#e0651a", smoke: 1, what: "the brisket",
      top: ["MEAT", "SWEATS"], tint: ["#ff8a2a", CREAM], sub: "towels are a dollar", menu: ["brisket", "ribs", "sausage", "all of it", "white bread (free)", "salad: no", "nap (out back)"],
      ate: ["a pound of brisket. you're sweating. that's how you know.", "you got all of it. you feel fast. you shouldn't.", "ribs. there's sauce on your elbows. nobody can hurt you."], talk: ["\"been up since three. on tuesday.\"", "\"sauce is on the side. so i can watch you.\"", "\"we're out of burnt ends.\" it's always that.", "\"that's not a fire. that's lunch.\""] },
    { n: "cold front", x: -2376, y: -405.4, N: [0, -1], open: 11, shut: 21, who: "stripes", col: [0.42, 0.74, 0.9], trim: [0.9, 0.12, 0.35], bg: "#7cc8ec", edge: "#e0326a", cold: 1, what: "the snow cone",
      top: ["COLD", "FRONT"], tint: ["#ffffff", "#bfeaff"], sub: "the only one this year", menu: ["red", "blue", "other blue", "refinery sunset", "mosquito", "january (1 day)", "brain freeze: free"],
      ate: ["other blue. it's nothing like blue. you feel fast.", "brain freeze. you can't feel anything. that's the good part.", "a refinery sunset. your tongue's a color nobody's named."], talk: ["\"it's 97 out. in december. you want a big one.\"", "\"what flavor's blue? it's blue.\"", "\"we had a real cold front once. it was a wednesday.\"", "\"it's ice and sugar. i went to school for this.\""] },
    { n: "the wurst idea", x: 355.4, y: 175.3, N: [0.742, -0.67], open: 11, shut: 27, who: "jeans", col: [0.75, 0.09, 0.05], trim: [0.95, 0.68, 0.05], bg: "#c4281a", edge: "#f5b81c", what: "the sausage",
      top: ["THE WURST", "IDEA"], tint: ["#ffd23f", CREAM], sub: "you've had some to drink", menu: ["sausage on a bun", "on a stick", "in your hand", "two of them", "kraut", "onions: bold", "regret (tomorrow)"],
      ate: ["it's two in the morning somewhere. you feel fast.", "you had it in your hand. just a sausage. you feel powerful.", "onions, kraut, all of it. nobody'll come near you."], talk: ["\"everybody's sorry in the morning. come back anyway.\"", "\"mustard's free. ketchup's a conversation.\"", "\"you're not my worst idea tonight.\"", "\"no you can't sleep in here.\""] },
    { n: "the other cuñado", x: -2101, y: 1216, N: [0, 1], open: 11, shut: 27, who: "polo", cell: 0, lot: 1, col: [0.92, 0.47, 0.03], trim: [0.05, 0.3, 0.09], bg: "#f0a21a", edge: "#12602a", what: "the tacos",
      ate: ["two tacos in a strip club parking lot. no notes.", "you smell like onions. nobody inside's going to mind.", "best thing you'll put in your mouth out here. you feel fast."], talk: ["\"you came for the tacos. sure. so did everybody.\"", "\"my brother in law's got one too. we don't speak.\"", "\"change in ones? i've got ones. i've only got ones.\"", "\"your wife called. i told her it was just tacos.\""] },
  ];
  for (const k of KIND) { const l = Math.hypot(...k.N); k.N = k.N.map(v => v / l); k.U = [k.N[1], -k.N[0]]; k.out = Math.atan2(k.N[0], -k.N[1]); k.along = Math.atan2(k.U[1], k.U[0]); k.at = (u, n) => ({ x: k.x + k.U[0] * u + k.N[0] * n, y: k.y + k.U[1] * u + k.N[1] * n }); k.stop = k.at(-0.9, 5); }      // u is to your right when you're reading the menu, n is out toward the street
  const TACO = KIND[0], VAN = { ...TACO.at(-9.6, 0.1), a: Math.atan2(TACO.U[0], -TACO.U[1]) };      // nose toward the trailer

  // ---------------------------------------------------------------- the picture. 1024 by 512, two across and three down: five trailers and the van. a phone gets it that size, a computer twice that
  const PX = matchMedia("(pointer: coarse)").matches ? 1 : 2, W = 1024, H = 512, CW = 512, CH = 170, PART_ = { name: [0, 0, 380, 100], sub: [0, 100, 306, 34], tip: [0, 134, 306, 36], badge: [308, 100, 70, 70], menu: [382, 0, 130, 170], side: [0, 0, 340, 130], back: [342, 0, 130, 130], note: [0, 132, 340, 38], white: [474, 0, 38, 38] };
  const line = (g, t, x, y, f, max, col, rim) => { const F = k => `800 ${k}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); if (rim) { g.lineJoin = "round"; g.lineWidth = rim[1]; g.strokeStyle = rim[0]; g.strokeText(t, x, y); } g.fillStyle = col; g.fillText(t, x, y); };
  const dot = (g, x, y, a, b, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); };
  // what's in the round one. a taco with a mustache, a pot, a hot steak, a cold sun and a sausage that knows
  const eyes = (g, x, y, d, r = 3) => { for (const k of [-1, 1]) { dot(g, x + k * d, y, r, r, "#fff"); dot(g, x + k * d, y + 0.6, r * 0.5, r * 0.5, INK); } };
  const FACE = [
    g => { for (const [x, c] of [[-15, "#3f9a3a"], [-6, "#c8281a"], [4, "#3f9a3a"], [14, "#c8281a"]]) dot(g, x, -9, 7, 6, c); g.fillStyle = "#f2c14a"; g.beginPath(); g.arc(0, 14, 24, Math.PI, 0); g.fill(); eyes(g, 0, 0, 7); g.strokeStyle = INK; g.lineWidth = 4; g.lineCap = "round"; g.beginPath(); g.moveTo(-11, 9); g.quadraticCurveTo(-4, 4, 0, 7); g.quadraticCurveTo(4, 4, 11, 9); g.stroke(); },
    g => { dot(g, 0, -4, 21, 6, "#8a4a1c"); g.fillStyle = "#9aa2aa"; g.fillRect(-21, -3, 42, 22); g.fillRect(-27, 1, 6, 4); g.fillRect(21, 1, 6, 4); eyes(g, 0, 7, 7); g.strokeStyle = "#fff"; g.lineWidth = 3; for (const x of [-10, 0, 10]) { g.beginPath(); g.moveTo(x, -11); g.quadraticCurveTo(x + 5, -16, x, -21); g.stroke(); } },
    g => { dot(g, 0, 2, 23, 16, "#7a2a18", -0.2); dot(g, 0, 1, 18, 12, "#b8472c", -0.2); dot(g, 13, -4, 4, 3, CREAM); eyes(g, -3, 0, 6); for (const [x, y] of [[-20, -14], [-6, -19], [10, -18], [22, 14]]) dot(g, x, y, 2.4, 4, "#7cc8ec"); },
    g => { g.fillStyle = CREAM; g.beginPath(); g.moveTo(-15, 2); g.lineTo(15, 2); g.lineTo(0, 27); g.fill(); for (const [x, c] of [[-9, "#e0326a"], [0, "#2f7fe0"], [9, "#ffb52e"]]) dot(g, x, -5, 10, 12, c); eyes(g, 0, -4, 6); },
    g => { dot(g, 0, 6, 26, 11, "#e2a552", -0.25); dot(g, 0, 1, 28, 7, "#a8381c", -0.25); eyes(g, 2, -1, 6); g.strokeStyle = "#ffd23f"; g.lineWidth = 3; g.beginPath(); for (let i = -20; i <= 20; i += 5) g.lineTo(i, 8 - i * 0.25 + (i / 5 & 1 ? 3 : -3)); g.stroke(); },
  ];
  function stall(g, k, i) {
    const cut = (p, f) => { const [x, y, w, h] = PART_[p]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); }, fill = (c, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
    cut("name", (w, h) => { fill(k.edge, w, h); g.strokeStyle = CREAM; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); g.font = `800 60px "Barlow Condensed", "Arial Narrow", sans-serif`; const [a, b] = k.top, A = g.measureText(a).width, B = g.measureText(b).width, s = (w - 50) / (A + B); line(g, a, 17 + A * s / 2, h / 2 + 3, 70, A * s, k.tint[0], [INK, 7]); line(g, b, w - 17 - B * s / 2, h / 2 + 3, 70, B * s, k.tint[1], [INK, 7]); });
    cut("sub", (w, h) => { fill(k.bg, w, h); line(g, k.sub, w / 2, h / 2 + 1, 27, w - 14, CREAM, [INK, 3]); }); cut("tip", (w, h) => { fill(CREAM, w, h); line(g, k.cold ? "order here. drip there" : "order here. wait there", w / 2, h / 2 + 1, 27, w - 12, INK); });
    cut("badge", (w, h) => { fill(k.edge, w, h); dot(g, 35, 35, 34, 34, k.edge); dot(g, 35, 35, 31, 31, CREAM); dot(g, 35, 35, 28.5, 28.5, i === 3 ? "#d9eef8" : i === 2 ? "#ffcf8a" : "#cfe3b8"); g.translate(35, 34); g.scale(0.88, 0.88); FACE[i](g); });
    cut("menu", (w, h) => { fill(INK, w, h); g.fillStyle = k.edge; g.fillRect(0, 0, w, 27); line(g, i ? "MENU" : "MENÚ", w / 2, 15, 25, w - 10, "#fff"); k.menu.forEach((t, j) => { const y = 38 + j * 16; g.fillStyle = ["#c8281a", "#e8b41c", "#3f9a3a"][j % 3]; dot(g, 10, y, 4.4, 4.4, g.fillStyle); g.textAlign = "left"; line(g, t, 19, y + 1, 16, w - 24, CREAM); g.textAlign = "center"; }); g.fillStyle = "#ffd23f"; g.fillRect(0, h - 20, w, 20); line(g, "it all comes to $12", w / 2, h - 9, 17, w - 8, INK); });
  }
  // the old green one. they shut the window, and somebody taped up a note
  function old(g) {
    const G = "#5aa51f"; g.fillStyle = G; g.fillRect(0, 0, CW, CH); g.fillStyle = "#fff"; g.fillRect(474, 0, 38, 38);
    g.fillStyle = "#c9b48a"; g.fillRect(14, 16, 176, 72); g.strokeStyle = "#8d7a55"; g.lineWidth = 1.5; g.save(); g.beginPath(); g.rect(14, 16, 176, 72); g.clip(); for (let i = -80; i < 190; i += 12) { g.beginPath(); g.moveTo(i, 16); g.lineTo(i + 72, 88); g.moveTo(i + 72, 16); g.lineTo(i, 88); g.stroke(); } g.restore(); g.strokeStyle = "#e8ebee"; g.lineWidth = 4; g.strokeRect(14, 16, 176, 72);
    g.save(); g.translate(102, 52); g.rotate(-0.05); g.fillStyle = "#d9a866"; g.fillRect(-58, -23, 116, 46); line(g, "WE MOVED", 0, -8, 25, 106, INK); line(g, "about eight feet", 0, 12, 18, 106, INK); g.restore();
    ["TACOS", "EL", "CUÑADO"].forEach((t, i) => line(g, t, 264, 24 + i * 33, 38, 130, "#fff", [INK, 4])); g.fillStyle = "#5b2a7a"; g.fillRect(200, 104, 128, 24); dot(g, 224, 116, 14, 8, "#f2c14a"); dot(g, 224, 113, 11, 4, "#3f9a3a"); dot(g, 262, 116, 16, 7, "#e2a552"); dot(g, 304, 116, 14, 8, "#c8281a"); dot(g, 304, 115, 9, 5, "#f2c14a");
    g.save(); g.translate(342, 0); g.strokeStyle = "#3d7a12"; g.lineWidth = 3; g.strokeRect(8, 8, 114, 114); g.beginPath(); g.moveTo(65, 8); g.lineTo(65, 122); g.stroke(); g.fillStyle = CREAM; g.fillRect(16, 34, 98, 52); line(g, "how's my driving?", 65, 48, 17, 92, INK); line(g, "i'm parked", 65, 70, 24, 92, "#c8281a"); g.restore();
    g.fillStyle = "#12602a"; g.fillRect(0, 132, 340, 38); line(g, "TACOS EL CUÑADO", 170, 152, 36, 326, "#fff");
  }
  const cell = i => [i % 2 * CW, (i / 2 | 0) * (CH + 0)], sheet = () => TEX.canvas(W * PX, H * PX, g => { g.scale(PX, PX); g.textAlign = "center"; g.textBaseline = "middle"; for (let i = 0; i < 6; i++) { g.save(); g.translate(...cell(i)); g.beginPath(); g.rect(0, 0, CW, CH); g.clip(); if (i < 5) stall(g, KIND[i], i); else old(g); g.restore(); } });
  const uvOf = (i, p) => { const [X, Y] = cell(i), [x, y, w, h] = PART_[p], e = 0.8; return [(X + x + e) / W, 1 - (Y + y + h - e) / H, (X + x + w - e) / W, 1 - (Y + y + e) / H]; }, ratio = p => PART_[p][3] / PART_[p][2];

  // ---------------------------------------------------------------- the trailer
  const mine = (c, q) => c.i === Math.floor(q.x / 250) && c.j === Math.floor(q.y / 250), WIN = [[-2.75, -1.55], [-1.3, -0.1]], SILL = 1.52, HEAD = 2.52, POST = -2.15;      // the two windows, how high they start and stop, and where whoever's working stands
  const ST = [0.62, 0.64, 0.67], BK = [0.05, 0.05, 0.055], WT = [0.88, 0.88, 0.85], TIRE = [0.03, 0.03, 0.033];
  function trailer(k, i, { loose, box, bucket }) {
    const kit = bucket("kit"), { P, limb } = CROWBAR.shaper(kit, k.at, k.U, k.N), C = k.col, B = (u, n, h, w, t, d, col) => { const q = k.at(u, n); box(q.x, h, q.y, w, t, d, k.along, "kit", col); };
    // a picture standing up on the front, or lying on the roof
    const sign = (p, u, n, h0, w, ht = w * ratio(p)) => { const [u0, v0, u1, v1] = uvOf(i, p), V = (e, z, a, b) => { const q = P(u + e * w / 2, z, n); return [q[0], q[1], q[2], a, b]; }; bucket("trucks").quad(V(-1, h0, u0, v0), V(1, h0, u1, v0), V(1, h0 + ht, u1, v1), V(-1, h0 + ht, u0, v1), [k.N[0], 0, k.N[1]], [1.02, 1.02, 1.02]); };
    const lay = (p, u, n, h, w) => { const l = w * ratio(p), [u0, v0, u1, v1] = uvOf(i, p), V = (e, f, a, b) => { const q = P(u + e * w / 2, h, n + f * l / 2); return [q[0], q[1], q[2], a, b]; }; bucket("trucks").quad(V(-1, 1, u0, v0), V(1, 1, u1, v0), V(1, -1, u1, v1), V(-1, -1, u0, v1), [0, 1, 0], [0.92, 0.92, 0.92]); };
    const round = (u, h, n, r) => { const [u0, v0, u1, v1] = uvOf(i, "badge"), V = t => { const a = Math.cos(t), b = Math.sin(t), q = P(u + a * r, h + b * r, n); return [q[0], q[1], q[2], lerp(u0, u1, 0.5 + a * 0.485), lerp(v0, v1, 0.5 + b * 0.485)]; }, mid = P(u, h, n); mid[3] = (u0 + u1) / 2; mid[4] = (v0 + v1) / 2; for (let j = 0; j < 20; j++) bucket("trucks").tri(mid, V(j / 20 * TAU), V((j + 1) / 20 * TAU), [k.N[0], 0, k.N[1]], [1.02, 1.02, 1.02]); limb([u, h, n - 0.09], [u, h, n - 0.01], r * 1.05, r * 1.05, k.trim, 20); };
    loose("foodtrailer", k.x, k.y, k.along, HL, HW, TOP, () => {
      const F = HW - 0.04, mid = (SILL + HEAD) / 2;
      B(0, 0, FLOOR - 0.12, HL * 2, 0.12, HW * 2, BK); B(0, -F, FLOOR, HL * 2, TOP - FLOOR, 0.08, C); for (const e of [-1, 1]) B(e * (HL - 0.04), 0, FLOOR, 0.08, TOP - FLOOR, HW * 2 - 0.16, C); B(0, 0, TOP, HL * 2 + 0.06, 0.07, HW * 2 + 0.06, WT);
      B(0, F, FLOOR, HL * 2, SILL - FLOOR, 0.08, C); B(0, F, HEAD, HL * 2, TOP - HEAD, 0.08, C); for (const [a, b] of [[-HL, WIN[0][0]], [WIN[0][1], WIN[1][0]], [WIN[1][1], HL]]) B((a + b) / 2, F, SILL, b - a, HEAD - SILL, 0.08, C);
      B(0, F + 0.05, FLOOR - 0.02, HL * 2 + 0.04, 0.1, 0.06, ST); for (const e of [-1, 1]) B(e * (HL - 0.03), F + 0.03, FLOOR, 0.1, TOP - FLOOR, 0.08, ST);
      // what you see through the windows: steel, a hood, a shelf with too much on it
      B(-1.45, -F + 0.07, FLOOR, 3, TOP - FLOOR - 0.05, 0.03, [0.5, 0.52, 0.55]); B(0.05, 0, FLOOR, 0.05, TOP - FLOOR - 0.02, HW * 2 - 0.2, [0.45, 0.47, 0.5]); B(-1.45, -0.75, FLOOR, 2.7, 0.92, 0.6, ST); B(-1.45, -0.72, 2.35, 2.5, 0.5, 0.7, [0.42, 0.44, 0.47]); for (const [u, h, c] of [[-2.5, 0.22, k.trim], [-2.2, 0.3, WT], [-1.1, 0.26, [0.7, 0.1, 0.05]], [-0.8, 0.18, C], [-0.45, 0.3, WT]]) B(u, -0.75, FLOOR + 0.92, 0.2, h, 0.2, c); B(-1.45, 0.25, TOP - 0.06, 2.2, 0.05, 0.14, [2.6, 2.5, 2.2]);
      for (const [a, b] of WIN) {      // a frame, a shelf, and a flap that's held open with two sticks
        const u = (a + b) / 2, w = b - a; for (const h of [SILL - 0.03, HEAD - 0.03]) B(u, F + 0.05, h, w + 0.1, 0.06, 0.05, ST); for (const e of [a, b, u]) B(e, F + 0.05, SILL, 0.05, HEAD - SILL, 0.05, ST); B(u, F + 0.24, SILL - 0.07, w + 0.2, 0.04, 0.4, ST);
        const z0 = F + 0.05, z1 = F + 0.95, q = [P(a - 0.05, HEAD + 0.04, z0), P(b + 0.05, HEAD + 0.04, z0), P(b + 0.05, HEAD + 0.32, z1), P(a - 0.05, HEAD + 0.32, z1)]; kit.quad(...q, [0, 1, 0], C); kit.quad(...q.map(v => [v[0], v[1] - 0.03, v[2], v[3], v[4]]), [0, -1, 0], ST); for (const e of [a, b]) limb([e, SILL + 0.3, z0], [e, HEAD + 0.27, z1 - 0.15], 0.012, 0.012, BK, 4);
      }
      B(-0.35, F + 0.25, SILL - 0.03, 0.12, 0.2, 0.1, [0.75, 0.06, 0.03]); B(-0.55, F + 0.25, SILL - 0.03, 0.1, 0.16, 0.1, [0.9, 0.65, 0.05]); B(-2.6, F + 0.25, SILL - 0.03, 0.22, 0.13, 0.13, ST);
      sign("menu", 0.72, HW + 0.02, 0.98, 1.36, 1.78); B(0.72, HW - 0.01, 0.94, 1.44, 1.86, 0.03, BK); sign("tip", -1.42, HW + 0.02, 1.06, 2.5); sign("sub", 2.23, HW + 0.02, 0.74, 1.6); round(2.23, 1.52, HW + 0.03, 0.54); B(2.23, F + 0.05, 2.18, 1.3, 0.62, 0.05, ST); B(2.23, F + 0.08, 2.23, 1.18, 0.52, 0.03, [0.06, 0.09, 0.12]);
      // the big one up top, and the same again for whoever's looking straight down
      B(-0.62, HW - 0.1, TOP + 0.05, 4.6, 1.2, 0.1, k.trim); sign("name", -0.62, HW - 0.035, TOP + 0.09, 4.4, 1.14); round(2.25, TOP + 0.72, HW - 0.03, 0.66); for (const u of [-2.4, 1.2, 2.25]) B(u, HW - 0.4, TOP + 0.05, 0.05, 0.6, 0.5, BK); lay("name", -0.1, -0.22, TOP + 0.09, 5.4);
      { const u = 2.55, n = -0.72; limb([u, TOP + 0.05, n], [u, TOP + 0.35, n], 0.2, 0.2, ST, 10); limb([u, TOP + 0.35, n], [u, TOP + 0.62, n], 0.34, 0.3, ST, 12); limb([u, TOP + 0.62, n], [u, TOP + 0.64, n], 0.3, 0.01, BK, 12); }
      for (const e of [-1, 1]) { for (const u of [-0.78, 0.02]) { limb([u, 0.34, e * (HW - 0.27)], [u, 0.34, e * (HW - 0.03)], 0.34, 0.34, TIRE, 14); limb([u, 0.34, e * (HW - 0.03)], [u, 0.34, e * (HW - 0.025)], 0.34, 0.2, TIRE, 14); limb([u, 0.34, e * (HW - 0.02)], [u, 0.34, e * (HW - 0.015)], 0.2, 0.005, WT, 10); } B(-0.38, e * (HW - 0.1), 0.7, 1.7, 0.05, 0.26, BK); }
      // the pointy end: a hitch, two gas bottles, and an a/c unit that never had a chance
      for (const e of [-1, 1]) limb([HL, FLOOR - 0.1, e * 0.75], [HL + 1.35, FLOOR - 0.1, 0], 0.05, 0.05, BK, 5); limb([HL + 1.1, 0.02, 0], [HL + 1.1, 0.85, 0], 0.04, 0.04, ST, 6); for (const e of [-0.32, 0.32]) { limb([HL + 0.35, FLOOR - 0.05, e], [HL + 0.35, 1.3, e], 0.17, 0.17, WT, 10); limb([HL + 0.35, 1.3, e], [HL + 0.35, 1.4, e], 0.17, 0.05, WT, 10); } B(HL + 0.34, 0, 1.75, 0.55, 0.65, 0.9, [0.75, 0.76, 0.76]); B(HL + 0.63, 0, 1.82, 0.03, 0.5, 0.7, BK);
      for (const u of [-2.9, 2.9]) for (const n of [-0.95, 0.95]) B(u, n, 0, 0.09, FLOOR - 0.1, 0.09, ST);
    }, { keep: 0.35, hard: 8, col: C, low: 0.06 });
  }
  function raise(c, T) { KIND.forEach((k, i) => { if (mine(c, k)) trailer(k, k.cell ?? i, T); }); }

  // ---------------------------------------------------------------- the ground, the lights, and somewhere to sit
  const TABLE = [3.6, 4.1], BIN = [-3.7, 1.9], reach = k => k.van ? -14.2 : -5.4;
  function build(map) { for (const k of KIND) { const r = (a, b, n0, n1) => [[a, n0], [b, n0], [b, n1], [a, n1]].flatMap(([u, n]) => { const p = k.at(u, n); return [p.x, p.y]; }), a = reach(k); map.areas.push({ k: "clear", own: 1, p: r(a - 1, 6.4, -3.2, 7) }); if (!k.lot) map.areas.push({ k: "pad", own: 1, p: r(a, 5.6, -2, 7) }); } }
  const bare = s => KIND.some(k => { const x = s.x - k.x, y = s.y - k.y, u = x * k.U[0] + y * k.U[1], n = x * k.N[0] + y * k.N[1]; return u > reach(k) - 2 && u < 7.6 && n > -4 && n < 7.6; });
  function place(c, prop) {
    for (const l of ["autoSpots", "lotSpots", "lotLamps"]) if (c[l]) c[l] = c[l].filter(s => !bare(Array.isArray(s) ? { x: s[0], y: s[1] } : s));
    for (const k of KIND) if (mine(c, k)) {
      const t = k.at(...TABLE), b = k.at(...BIN), hex = new THREE.Color(...k.col).getHex(); prop("table", t.x, t.y, 0, k.along, 0xffffff); prop("umbrella", t.x, t.y, 0, k.along, hex); prop("bin", b.x, b.y, 0, k.along, 0x33383d);
      c.lamps.push({ ...k.at(-1.4, 1.3), z: 2.8, wall: 11, lot: 1, rgb: [1.9, 1.5, 0.95] }); const L = c.strings = c.strings || []; for (let i = 0; i < 12; i++) L.push({ ...k.at(-2.9 + i * 0.53, HW + 0.12), z: TOP + 0.02, size: 0.07, c: [1, 0.72, 0.34], spill: 0, i, get p() { return shut(k) ? { hit: 1 } : null; } });
    }
  }
  // knocked over, or on its way
  const shut = k => { const t = k.thing && k.thing.c.meshes ? k.thing.t : (k.thing = null); if (t) return !!t.hit; for (const c of WORLD.near(k.x, k.y, 5, 1)) for (const t of c.things || []) if (t.k === "foodtrailer" && Math.hypot(t.x0 - k.x, t.y0 - k.y) < 1) { k.thing = { c, t }; return !!t.hit; } return false; };

  // ---------------------------------------------------------------- the old van. a real one you can take, with a window bolted over the delivery company's paint
  const isVan = v => v.type === "stepvan" && (v.taco || v.color === PAINT); let mesh = null;
  function make() {
    const pos = [], nor = [], tex = [], col = [], m = new CARS.Car(true), T = [], C = (r, g, b) => T.push([r, g, b]) - 1, st = C(0.62, 0.64, 0.67), gr = C(0.105, 0.38, 0.014), bk = C(0.05, 0.05, 0.055), lt = C(0.8, 0.1, 0.05), wu = uvOf(5, "white"), BLANK = [(wu[0] + wu[2]) / 2, (wu[1] + wu[3]) / 2];
    const put = (p, n, c) => { pos.push(p[0], p[1], p[2]); nor.push(...n); tex.push(p[3], p[4]); col.push(...c); }, quad = (p, n) => { const a = p[1].map((v, i) => v - p[0][i]), b = p[2].map((v, i) => v - p[0][i]), d = (a[1] * b[2] - a[2] * b[1]) * n[0] + (a[2] * b[0] - a[0] * b[2]) * n[1] + (a[0] * b[1] - a[1] * b[0]) * n[2]; for (const i of d < 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) put(p[i], n, [1, 1, 1]); };
    const X = 1.085, z0 = -0.92, z1 = 2.98, y0 = 1.0, y1 = 2.5;
    for (const s of [1, -1]) { m.box(s * (X - 0.03), y0, (z0 + z1) / 2, 0.05, y1 - y0, z1 - z0, gr); const [u0, v0, u1, v1] = uvOf(5, "side"), a = s > 0 ? z1 : z0, b = s > 0 ? z0 : z1; quad([[s * X, y0, a, u0, v0], [s * X, y0, b, u1, v0], [s * X, y1, b, u1, v1], [s * X, y1, a, u0, v1]], [s, 0, 0]); m.box(s * (X + 0.13), y0 + 0.36, a + (b - a) * 0.3, 0.28, 0.035, 2.1, st); for (const e of [-0.9, 0.9]) m.box(s * (X + 0.08), y0 + 0.2, a + (b - a) * 0.3 + e, 0.16, 0.17, 0.03, st); }
    { const [u0, v0, u1, v1] = uvOf(5, "back"), z = 3.14; m.box(0, 0.72, z - 0.03, 1.68, 1.8, 0.05, gr); quad([[-0.82, 0.74, z, u0, v0], [0.82, 0.74, z, u1, v0], [0.82, 2.5, z, u1, v1], [-0.82, 2.5, z, u0, v1]], [0, 0, 1]); }
    { const [u0, v0, u1, v1] = uvOf(5, "note"), y = 2.9; m.box(0, 2.8, 1.0, 0.62, 0.09, 4.1, gr); quad([[0.29, y, 3.0, u0, v0], [0.29, y, -1.0, u1, v0], [-0.29, y, -1.0, u1, v1], [-0.29, y, 3.0, u0, v1]], [0, 1, 0]); }      // on the roof, for looking straight down
    m.cyl(0.62, 2.95, 2.3, 0.2, 0.3, "y", st, 12); m.cyl(0.62, 3.2, 2.3, 0.34, 0.24, "y", st, 14, 0.3); m.cyl(0.62, 3.33, 2.3, 0.26, 0.02, "y", bk, 12); m.box(-0.62, 2.8, 1.9, 0.55, 0.3, 0.7, st); m.box(-0.62, 2.8, -0.2, 0.4, 0.14, 0.4, st); for (const s of [-1, 1]) m.box(s * 0.95, 2.62, 3.09, 0.1, 0.08, 0.05, lt);
    for (let i = 0; i < m.p.length; i += 9) { const p = [0, 3, 6].map(e => [m.p[i + e], m.p[i + e + 1], m.p[i + e + 2], ...BLANK]), u = p[1].map((v, k) => v - p[0][k]), w = p[2].map((v, k) => v - p[0][k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; for (const q of p) put(q, n.map(v => v / l), T[m.a[i / 3]]); }
    const g = new THREE.BufferGeometry(); for (const [k, a, s] of [["position", pos, 3], ["normal", nor, 3], ["uv", tex, 2], ["color", col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.computeBoundingSphere();
    return R3.inst(g, patch(new THREE.MeshStandardMaterial({ map: WORLD.mats.trucks.map, vertexColors: true, roughness: 0.7 }), { fade: 1 }), 4, []);
  }
  function draw() {
    let l = null; for (const v of cars) if (isVan(v) && !v.gone && Math.hypot(v.x - camX, v.y - camY) < 260 && !(v === car && COCKPIT.on)) (l = l || []).push(v);
    if (!l) { if (mesh && mesh.count) { mesh.count = 0; R3.done(mesh); } return; } if (!mesh) mesh = make(); mesh.count = 0;
    for (const v of l.slice(0, 4)) R3.place(mesh, mesh.count++, v.x, v.y, (v.z || 0) + (v.bob || 0) + (v.lift || 0) - (v.sinking || 0) * 1.1 - (v.squash || 0), v.a, (v.pitch || 0) + (v.nose || 0), (v.roll || 0) + (v.tip || 0), Math.max(0.01, v.vis ?? 1)); R3.done(mesh);
  }
  hooks.frame.push(draw);
  // it comes back once you've left it somewhere and gone off, same as the tamale truck
  let van = null; const scrap = (l, v) => { const i = l.indexOf(v); if (i >= 0) l.splice(i, 1); };
  function keep(far) {
    van = cars.find(v => isVan(v) && !v.away && !v.gone) || null; const off = q => Math.hypot(q.x - player.x, q.y - player.y), home = van && !van.dead && Math.hypot(van.x - VAN.x, van.y - VAN.y) < 6; if (van) { van.taco = van.keep = 1; if (van === car || van.mission || home) return; }
    const out = q => far || NPC.hiddenSpot(q.x, q.y, 6); if (off(VAN) > 700 && !van || van && (off(van) < (van.dead ? 60 : 250) || !out(van)) || !out(VAN) || off(VAN) < 6 || cars.some(c => c !== van && Math.hypot(c.x - VAN.x, c.y - VAN.y) < 4.8)) return;
    if (van) scrap(cars, van); van = makeVehicle("stepvan", VAN.x, VAN.y, VAN.a, { color: PAINT, taco: 1, keep: 1, lock: 0 }); cars.push(van);
  }

  // ---------------------------------------------------------------- whoever's working, and whoever's waiting. one trailer's worth at a time
  const FANS = ["jeans", "tank", "dress", "shorts", "skirt", "track", "gym", "dad"], LINE = [[-0.75, 2.15, 0], [-0.55, 3.1, 0.15], [1.85, 3.3, 1.9]];      // two in line, one by the table. the last number's how far they've turned
  let crew = null, t = 0, talk = 5, puff = 0, n = Math.floor(Math.random() * 99), wasX = 0, wasY = 0, jump = 0, quiet = 0;
  const isOpen = k => { const h = env.hour; return h >= k.open && h < k.shut || h + 24 < k.shut; }, off = () => DEMO.on || STRESS.on, says = k => `${k.n}. opens at ${k.open}.`;
  const clear = () => { if (crew) for (const p of crew.all) if (!p.down) scrap(people, p); crew = null; };
  function staff(k) {
    const one = (u, n, a, z, o) => { const q = k.at(u, n), p = makePerson(q.x, q.y, { a, ...o }); p.stall = { x: q.x, y: q.y, z, a }; p.z = z; people.push(p); return p; };
    const cook = one(POST, 0.35, k.out, 0.45, { who: k.who }), o = Math.floor(Math.random() * FANS.length); crew = { k, cook, all: [cook, ...LINE.slice(0, env.rain > 0.5 ? 1 : 3).map(([u, n, a], i) => one(u, n, k.out + Math.PI + a, 0.06, { who: FANS[(o + i * 3) % FANS.length] }))] };
  }
  // everybody runs. the cook goes out the back
  function scatter(why) {
    if (!crew) return; const { k, cook, all } = crew; crew = null; quiet = 60;
    for (const p of all) { p.stall = null; if (p.down) continue; if (p === cook) { const q = k.at(POST, -2.4); p.x = q.x; p.y = q.y; } p.z = 0; NPC.joinWalk(p); if (!p.walk) { scrap(people, p); continue; } const a = Math.atan2(p.y - car.y, p.x - car.x) + rand(-0.4, 0.4); Object.assign(p, { flee: rand(4, 8), fx: Math.cos(a), fy: Math.sin(a) }); if (Math.random() < 0.5) SFX.scream(p); }
    if (why && Math.hypot(k.x - car.x, k.y - car.y) < 80) HUD.toast(why, 3.2);
  }
  function scare(x, y, r) { if (crew && Math.hypot(crew.k.x - x, crew.k.y - y) < r + 4) scatter("everybody ran. nobody paid."); }
  function buy(k) { return (p, now) => { if (shut(k)) return "it's on its side. nobody's selling."; if (S.stars) return "they saw the lights. lose 'em first."; if (!isOpen(k)) return says(k); if (quiet > 0 && !crew) return "they ran off. give 'em a minute."; return PERKS.eat(p, now); }; }
  hooks.ready.push(() => { for (const k of KIND) GAME.places.push({ kind: "food", n: k.n, x: k.stop.x, y: k.stop.y, z: 0, r: 5.5, go: buy(k), what: k.what, said: k.ate }); });
  hooks.step.push(dt => {
    jump = Math.hypot(player.x - wasX, player.y - wasY) > 60 ? 0.8 : jump - dt; wasX = player.x; wasY = player.y; if (quiet > 0) quiet -= dt; if (off()) return clear();
    if ((t -= dt) < 0 || jump > 0) {
      t = 0.5; if (!S.enter) keep(jump > 0); const k = KIND.reduce((a, b) => Math.hypot(b.x - camX, b.y - camY) < Math.hypot(a.x - camX, a.y - camY) ? b : a), d = Math.hypot(k.x - camX, k.y - camY), unseen = jump > 0 || d > 70 || NPC.hiddenSpot(k.x, k.y, 4);
      if (crew && (crew.k !== k || d > 220 || !isOpen(k) && unseen)) clear(); if (!crew && d < 180 && quiet <= 0 && isOpen(k) && !shut(k) && unseen) staff(k);
    }
    if (!crew) return; const { k, all } = crew; if (shut(k)) return scatter("that was somebody's lunch.");
    for (const p of all) { if (p.down) return scatter("the line's gone."); const g = p.stall; p.x = g.x; p.y = g.y; p.z = g.z; p.vx = p.vy = p.amp = 0; p.a = g.a + Math.sin(NPC.clock * 0.6 + p.speed * 9) * 0.25; }
    const v = Math.hypot(car.vx, car.vy); if (car !== player && v > 5) for (const p of all.slice(1)) if (Math.hypot(p.x - car.x, p.y - car.y) < 3.2 + v * 0.15) return scatter("you cut the line.");
    const d = Math.hypot(car.x - k.x, car.y - k.y); if (d > 70) return;
    if ((puff -= dt) < 0 && !k.cold) { puff = k.smoke ? 0.12 : 0.3; const q = k.at(2.55, -0.72), g = k.smoke ? 0.62 : 0.85; R3.puff({ x: q.x, y: q.y, z: TOP + 0.7, vx: rand(0, 0.35), vy: rand(-0.1, 0.15), vz: rand(0.6, 1.1), life: rand(1.2, 2.2), size: 0.2, grow: 0.6, r: g, g, b: g, a: k.smoke ? 0.3 : 0.16 }); }
    talk -= dt; if (talk < 0 && d < 13 && v < 9 && !S.stars && !S.dead && !S.busted && !MISSIONS.cur) { talk = 18; HUD.chat(k.talk[n++ % k.talk.length], 4); }
  });
  GAME.on.enter.push(v => { if (!isVan(v) || v.away) return; HUD.carName("the old taco truck"); if (crew && crew.k === TACO && Math.hypot(v.x - VAN.x, v.y - VAN.y) < 6) HUD.toast(pick(["\"HEY! that one's retired!\"", "\"it doesn't have a radio! it has a grill!\""]), 3.5); });
  return { KIND, VAN, PAINT, TABLE, build, place, raise, sheet, bare, scare, shut, isOpen, isVan, draw, get crew() { return crew; }, get van() { return van; }, get mesh() { return mesh; } };
})();
