// the tamale truck. a beat up pickup with way too many flags, and no two of them agree. he sells tamales out of the back.
// it's a real pickup (carkinds.js) with a mesh bolted on that goes where it goes, so you can take it, wreck it, and it still flies all of them.
// the joke's on the guy with the flags. not on tamales, not on whoever makes them. every flag's made up: nothing off a real one, no army, no police.
// a town parks it with a line in its town.json: "tamales": [[x, y, which way the road goes]]. there's only one, so the last town to load has it.
"use strict";
const TAMALE = (() => {
  const S = GAME.S, NAME = "the tamale truck", PAINT = 0x7c7566, OPEN = 7, CLOSE = 21, HALF = 2.85, NEARBY = 250;      // the paint's his and nobody else's. that's how a friend's game knows which truck it is
  const mine = v => v.type === "pickup" && (v.tamale || v.color === PAINT);

  // ---------------------------------------------------------------- the flags. one picture, 512 by 256 on a phone, twice that on a computer. each one's 128 by 64
  const PX = matchMedia("(pointer: coarse)").matches ? 1 : 2, W = 512, H = 256, INK = "#17181c", WHITE = "#f3efe2", RED = "#b3202a", BLUE = "#1d3f8a", GOLD = "#e8b41c", GREEN = "#2c6a3c";
  const line = (g, t, x, y, f, max, col) => { const F = k => `800 ${k}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, x, y); };
  const two = (g, bg, a, b, ca, cb = ca) => { g.fillStyle = bg; g.fillRect(0, 0, 128, 64); line(g, a, 64, 20, 32, 118, ca); line(g, b, 64, 47, 32, 118, cb); };
  const ART = {
    // a coiled up garden hose
    hose(g) { g.fillStyle = GOLD; g.fillRect(0, 0, 128, 64); g.strokeStyle = GREEN; g.lineWidth = 4.5; g.lineCap = "round"; for (const [y, r] of [[36, 19], [30, 16], [24, 12]]) { g.beginPath(); g.ellipse(34, y, r, 5, 0, 0, TAU); g.stroke(); } g.beginPath(); g.moveTo(44, 21); g.quadraticCurveTo(58, 16, 50, 9); g.stroke(); g.fillStyle = RED; g.fillRect(43, 4, 9, 6); line(g, "DON'T STEP", 90, 16, 20, 66, INK); line(g, "ON THE HOSE", 90, 34, 20, 66, INK); line(g, "i just coiled it", 64, 54, 14, 118, INK); },
    alone(g) { two(g, INK, "LEAVE ME", "ALONE", WHITE); }, welcome(g) { two(g, "#e7f0d8", "COME ON IN", "everybody's welcome", GREEN); },
    norules(g) { two(g, RED, "NO RULES", "", WHITE); g.save(); g.translate(0, 0); line(g, "(see rules)", 64, 47, 24, 110, GOLD); g.restore(); }, rules(g) { two(g, WHITE, "RULES", "ARE RULES", BLUE); g.fillStyle = BLUE; g.fillRect(0, 0, 128, 3); g.fillRect(0, 61, 128, 3); },
    // a flag about flags
    noflags(g) { g.fillStyle = WHITE; g.fillRect(0, 0, 128, 64); g.fillStyle = INK; g.fillRect(24, 14, 3, 38); g.fillRect(27, 15, 20, 13); g.strokeStyle = RED; g.lineWidth = 5; g.beginPath(); g.arc(34, 32, 24, 0, TAU); g.moveTo(17, 15); g.lineTo(51, 49); g.stroke(); line(g, "NO", 93, 19, 34, 60, INK); line(g, "FLAGS", 93, 46, 30, 60, INK); },
    honk(g) { two(g, "#f28a1c", "HONK IF YOU", "AGREE", INK); }, nohonk(g) { two(g, BLUE, "NO HONKING", "i'm trying to think", GOLD, WHITE); },
    second(g) { for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? INK : WHITE; g.fillRect(i * 8, j * 8, 8, 8); } g.fillStyle = GOLD; g.fillRect(14, 18, 100, 28); line(g, "2ND PLACE", 64, 33, 28, 92, INK); },
    // it's a fish, and it's disappointed
    fish(g) { g.fillStyle = "#1f6f8a"; g.fillRect(0, 0, 128, 64); g.fillStyle = "#8fb04a"; g.beginPath(); g.ellipse(34, 26, 21, 11, 0, 0, TAU); g.moveTo(50, 26); g.lineTo(63, 14); g.lineTo(60, 26); g.lineTo(63, 38); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(20, 33, 5, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.fillStyle = WHITE; g.beginPath(); g.arc(22, 22, 3.4, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(22, 23, 1.7, 0, TAU); g.fill(); line(g, "I'D RATHER", 95, 17, 21, 60, WHITE); line(g, "BE HERE", 95, 36, 21, 60, WHITE); line(g, "i am here", 64, 54, 14, 118, GOLD); },
    four(g) { for (let i = 0; i < 3; i++) { g.fillStyle = [GREEN, GOLD, GREEN][i]; g.fillRect(0, i * 21.4, 128, 22); } line(g, "FREE 409", 64, 33, 36, 116, INK); line(g, "limit one", 64, 55, 14, 118, WHITE); },
    white(g) { g.fillStyle = "#fbfaf5"; g.fillRect(0, 0, 128, 64); line(g, "THIS ISN'T A", 64, 22, 24, 104, INK); line(g, "SURRENDER FLAG", 64, 44, 24, 108, INK); },
  };
  const FLAG = Object.keys(ART), CELL = Object.fromEntries(FLAG.map((k, i) => [k, [i % 4 * 128, (i / 4 | 0) * 64, 128, 64]]));
  Object.assign(CELL, { sign: [0, 192, 256, 64], board: [256, 192, 128, 64], bump: [384, 192, 96, 64], plain: [480, 192, 32, 64] });
  // the sign's house paint on plywood. he started too big
  Object.assign(ART, {
    sign(g) { g.fillStyle = "#efe9d8"; g.fillRect(0, 0, 256, 64); g.fillStyle = "rgba(110,80,40,.13)"; for (let i = 0; i < 64; i += 7) g.fillRect(0, i, 256, 1 + i * 5 % 3); [[4, 44, 66], [46, 44, 62], [90, 50, 64], [140, 36, 58], [174, 28, 52], [201, 27, 48], [228, 24, 40]].forEach(([x, w, f], i) => { g.save(); g.translate(x + w / 2, 33 + i % 2 * 3 - 1); g.rotate((i % 2 ? 1 : -1) * 0.05); g.font = `800 ${f}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.scale(w * 0.94 / g.measureText("TAMALES"[i]).width, 1); g.fillStyle = i < 5 ? INK : RED; g.fillText("TAMALES"[i], 0, 0); g.restore(); }); },
    board(g) { g.fillStyle = "#efe9d8"; g.fillRect(0, 0, 128, 64); line(g, "HALF DOZ. $12", 64, 14, 24, 118, RED); line(g, "pork. beef. ask.", 64, 35, 20, 118, INK); line(g, "opinions free", 64, 53, 16, 118, BLUE); },
    bump(g) { for (const [y, bg, col, t] of [[0, GOLD, INK, "my other flag's a truck"], [21, WHITE, RED, "i brake for salsa"], [42, INK, WHITE, "ask me about the hose"]]) { g.fillStyle = bg; g.fillRect(0, y, 96, 21); line(g, t, 48, y + 11, 15, 90, col); } },
    plain(g) { g.fillStyle = "#fff"; g.fillRect(0, 0, 32, 64); },
  });
  const sheet = () => TEX.canvas(W * PX, H * PX, g => { g.scale(PX, PX); g.textAlign = "center"; g.textBaseline = "middle"; for (const k in CELL) { const [x, y, w, h] = CELL[k]; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); ART[k](g); g.restore(); } });
  const uv = (k, a, b) => { const [x, y, w, h] = CELL[k], e = 0.75; return [(x + e + (w - 2 * e) * a) / W, 1 - (y + e + (h - 2 * e) * b) / H]; }, BLANK = uv("plain", 0.5, 0.5);

  // ---------------------------------------------------------------- what's bolted to it. x is right, y is up, z is minus at the nose, same as the cars
  // the poles. x, z, how high, and what's on it from the top down with which way it blows. kept to 5.2 m so it still fits under everything
  const POLES = [[-0.8, 0.85, 4.5, ["norules", 0.35], ["rules", 0.05]], [0.8, 0.85, 4.1, ["honk", -0.3], ["nohonk", 0.05]], [-0.8, 2.62, 5.2, ["hose", -0.15], ["welcome", 0.25], ["alone", -0.05]], [0.8, 2.62, 4.8, ["noflags", 0.2], ["white", -0.2], ["four", 0.1]], [0, 2.66, 3.5, ["second", 0]]];
  let mesh = null;
  function make() {
    const pos = [], nor = [], tex = [], col = [];
    const quad = (p, n, c) => { const u = p[1].map((v, i) => v - p[0][i]), w = p[2].map((v, i) => v - p[0][i]), d = (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2]; for (const i of d < 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { pos.push(p[i][0], p[i][1], p[i][2]); nor.push(...n); tex.push(p[i][3], p[i][4]); col.push(...(c[0].length ? c[i] : c)); } }, neg = n => n.map(v => -v);
    // both sides of a grid of points, and you can read it from either one. the back of a real flag's backwards, but then you'd miss half the jokes. c is what flags.js calls a color: over 1.5 means it moves
    const cloth = (k, G, nr, c, way = 1) => { const m = G.length - 1, n = G[0].length - 1; for (const s of [1, -1]) for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; quad(q.map(([a, b]) => [...G[a][b], ...uv(k, s * way > 0 ? a / m : 1 - a / m, b / n)]), s > 0 ? nr : neg(nr), q.map(([a, b]) => c(a / m, b / n, s))); } };
    const fly = (k, x, y, z, a, w) => { const d = [Math.sin(a), Math.cos(a)], e = [d[1], -d[0]], h = w * 0.55, lean = 0.42 * h, G = Array.from({ length: 9 }, (_, i) => Array.from({ length: 3 }, (_, j) => { const u = i / 8, o = lean * j / 2 * (0.3 + 0.7 * u); return [x + d[0] * (u * w + 0.04) + e[0] * o, y - j * h / 2 - w * 0.13 * u * u, z + d[1] * (u * w + 0.04) + e[1] * o]; })), l = Math.hypot(1, 0.35); cloth(k, G, [e[0] / l, 0.35 / l, e[1] / l], (u, v, s) => [2 + s * 0.13 * Math.sqrt(u), x * 3 + y * 2 + u * 6.5, 0], -1); };
    // everything that isn't a flag gets made with the car tools. T is what color each number is
    const m = new CARS.Car(true), T = [], C = (r, g, b) => T.push([r, g, b]) - 1, st = C(0.5, 0.51, 0.53), gold = C(0.8, 0.55, 0.1), wood = C(0.44, 0.3, 0.17), red = C(0.5, 0.05, 0.03), blue = C(0.05, 0.16, 0.42), wt = C(0.85, 0.85, 0.8), pot = C(0.62, 0.64, 0.67), bk = C(0.05, 0.05, 0.055), husk = C(0.8, 0.66, 0.36), grn = C(0.12, 0.42, 0.16), org = C(0.9, 0.25, 0.03), rust = C(0.28, 0.12, 0.055);
    for (const [x, z, top, ...l] of POLES) { m.cyl(x, (0.74 + top) / 2, z, 0.028, top - 0.74, "y", st, 8, 0.018); m.egg(x, top + 0.02, z, 0.05, 0.05, 0.05, gold); let y = top - 0.06; for (const [k, a] of l) { fly(k, x, y, z, a, 1.55); y -= 1.02; } }
    // both signs lean on each other over the cab, so you can read it from the side and from straight above
    { const y0 = 1.86, y1 = 2.42, z0 = -1.02, z1 = 0.92; for (const s of [1, -1]) { const p = [[s * 0.6, y0, z0], [s * 0.6, y0, z1], [s * 0.1, y1, z1], [s * 0.1, y1, z0]], n = [s * 0.74, 0.67, 0], a = s > 0 ? [1, 0, 0, 1] : [0, 1, 1, 0], b = [1, 1, 0, 0]; quad(p.map((q, i) => [...q, ...uv("sign", a[i], b[i])]), n, [1, 1, 1]); quad(p.map(q => [...q.map((v, i) => v - n[i] * 0.025), ...BLANK]), neg(n), T[wood]); }
      for (const z of [z0 + 0.12, z1 - 0.12]) m.tube([[-0.62, 1.79, z], [-0.62, 1.87, z], [0.62, 1.87, z], [0.62, 1.79, z]], 0.02, bk, 6); m.box(0, y1 - 0.06, (z0 + z1) / 2, 0.24, 0.05, z1 - z0, wood); }
    // hung over the sides. held on with whatever was in the glove box
    for (const s of [1, -1]) for (const [k, z, w] of s > 0 ? [["fish", 0.02, 1.5], ["rules", 1.62, 1.2]] : [["alone", 0.02, 1.5], ["honk", 1.62, 1.2]]) { const n = 9, G = Array.from({ length: n }, (_, i) => [0, 1, 2, 3].map(j => { const u = i / (n - 1), v = j / 3; return [s * (1.045 + 0.018 * Math.sin(u * 17 + z) * v + 0.012 * v), 1.2 - v * 0.68 - 0.03 * Math.sin(u * Math.PI) * (1 - v), z + s * (0.5 - u) * w]; })); cloth(k, G, [s, 0.06, 0], (u, v, q) => [2 + q * 0.012 * v, u * 9 + z, 0]); for (const e of [-1, 0, 1]) m.box(s * 1.045, 1.17, z + e * w * 0.47, 0.03, 0.05, 0.035, e ? org : grn); }
    // the back: price board, stickers
    { const z = 2.86, B = (k, x0, x1, y0, y1, zz) => quad([[x0, y0, zz, ...uv(k, 0, 1)], [x1, y0, zz, ...uv(k, 1, 1)], [x1, y1, zz, ...uv(k, 1, 0)], [x0, y1, zz, ...uv(k, 0, 0)]], [0, 0, 1], [1, 1, 1]); m.box(-0.36, 0.72, z - 0.01, 0.92, 0.48, 0.02, wood); B("board", -0.81, 0.09, 0.74, 1.18, z + 0.004); B("bump", 0.2, 0.72, 0.8, 1.14, z - 0.012); }
    // the bed. the pot, two ice chests, a chair and a spare that goes to something else
    { const y = 0.73; m.cyl(0.32, y + 0.2, 1.72, 0.27, 0.4, "y", pot, 20); m.cyl(0.32, y + 0.42, 1.72, 0.29, 0.03, "y", pot, 20); m.egg(0.32, y + 0.45, 1.72, 0.24, 0.06, 0.24, husk); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.06 + i * 0.017; m.cyl(0.32 + Math.cos(a) * r, y + 0.5, 1.72 + Math.sin(a) * r, 0.032, 0.15, i % 2 ? "x" : "z", husk, 7); }
      for (const [x, z, a, b] of [[-0.42, 1.55, red, wt], [-0.42, 2.12, blue, wt]]) { m.box(x, y, z, 0.68, 0.4, 0.42, a); m.box(x, y + 0.4, z, 0.71, 0.08, 0.45, b); m.box(x + 0.35, y + 0.22, z, 0.03, 0.05, 0.16, b); }
      m.cyl(0.4, y + 0.1, 2.3, 0.33, 0.2, "y", bk, 18); m.cyl(0.4, y + 0.11, 2.3, 0.2, 0.2, "y", rust, 14);
      m.box(-0.1, 1.42, 1.12, 0.5, 0.03, 0.42, grn); m.box(-0.1, 1.44, 0.92, 0.5, 0.42, 0.03, grn); for (const e of [-0.27, 0.07 + 0.01]) { m.tube([[e, 1.22, 1.32], [e, 1.42, 1.32], [e, 1.42, 0.92], [e, 1.88, 0.9]], 0.014, pot, 5); m.tube([[e, 1.22, 0.92], [e, 1.42, 1.3]], 0.012, pot, 5); }      // the chair's on top of the tool box, which is where he keeps the other flags
      for (const e of [-0.72, 0.72]) { m.box(e, 1.16, 1.36, 0.22, 0.02, 0.22, org); m.cyl(e, 1.34, 1.36, 0.085, 0.34, "y", org, 10, 0.02); m.cyl(e, 1.34, 1.36, 0.068, 0.07, "y", wt, 10, 0.055); } }
    for (let i = 0; i < m.p.length; i += 9) { const p = [0, 3, 6].map(e => [m.p[i + e], m.p[i + e + 1], m.p[i + e + 2]]), u = p[1].map((v, k) => v - p[0][k]), w = p[2].map((v, k) => v - p[0][k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; for (const q of p) { pos.push(...q); nor.push(n[0] / l, n[1] / l, n[2] / l); tex.push(...BLANK); col.push(...T[m.a[i / 3]]); } }
    const g = new THREE.BufferGeometry(); for (const [k, a, s] of [["position", pos, 3], ["normal", nor, 3], ["uv", tex, 2], ["color", col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.computeBoundingSphere();
    const t = new THREE.CanvasTexture(sheet()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const mat = patch(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.8 }), { fade: 1, flag: 1 }); return R3.inst(g, mat, 4, []);
  }
  function draw() {
    let l = null; for (const v of cars) if (mine(v) && !v.gone && Math.hypot(v.x - camX, v.y - camY) < 260 && !(v === car && COCKPIT.on)) (l = l || []).push(v);      // from the driver's seat you can't see out as it is
    if (!l) { if (mesh && mesh.count) { mesh.count = 0; R3.done(mesh); } return; } if (!mesh) mesh = make(); mesh.count = 0;
    for (const v of l.slice(0, 4)) R3.place(mesh, mesh.count++, v.x, v.y, (v.z || 0) + (v.bob || 0) + (v.lift || 0.1) - (v.sinking || 0) * 1.1 - (v.squash || 0), v.a, (v.pitch || 0) + (v.nose || 0), (v.roll || 0) + (v.tip || 0), Math.max(0.01, v.vis ?? 1)); R3.done(mesh);
  }
  hooks.frame.push(draw);

  // ---------------------------------------------------------------- where it parks, and him
  let spot = null, truck = null, guy = null, t = 0, talk = 4, puff = 0, honk = 14, n = Math.floor(Math.random() * 99), far = 1e9;
  const at = (x, z) => ({ x: spot.x + Math.cos(spot.a) * x - Math.sin(spot.a) * z, y: spot.y + Math.sin(spot.a) * x + Math.cos(spot.a) * z });      // off the truck's middle, when it's in its spot
  const gone = p => { const i = people.indexOf(p); if (i >= 0 && !p.down) people.splice(i, 1); }, scrap = v => { const i = cars.indexOf(v); if (i >= 0) cars.splice(i, 1); }, home = () => truck && cars.includes(truck) && !truck.dead && truck !== car && Math.hypot(truck.x - spot.x, truck.y - spot.y) < 6, working = () => guy && people.includes(guy) && !guy.down && !guy.off, isOpen = () => env.hour > OPEN && env.hour < CLOSE && !DEMO.on && !STRESS.on;
  const ATE = ["half a dozen, gone. you feel fast and you've got opinions.", "best tamales in the county. you saluted something.", "you ate one with the husk on. he watched. he didn't say anything."];
  const TALK = ["\"which one's my favorite? depends who's asking.\"", "\"that one says leave me alone. that one says come on in. you gotta read the whole truck.\"", "\"i don't do politics.\" there's fifteen flags.", "\"that one's a no flags flag. somebody had to say it.\"", "\"the flags are free speech. the tamales are twelve dollars.\"", "\"i had one flag. it looked lonely.\"", "\"gas mileage? four. three if it's windy.\"", "\"no rules. there's a line though. get in it.\" there's no line.", "\"you agree with that one? then you're gonna hate that one.\""];
  const DRIVE = ["somebody honked. you don't know which flag it was for.", "a guy gave you a thumbs up. then he read the other side.", "you can't see out the back. neither could he.", "somebody honked. there's a flag against that."];
  function buy(p, now) {
    if (!spot || !home()) { if (p.used > now || !working()) return ""; p.used = now + 5; return "\"somebody took my truck. which way? look for the flags.\""; }
    if (!working()) { if (p.used > now || !isOpen()) return ""; p.used = now + 4; return "nobody's selling. the flags are still going."; } return PERKS.eat(p, now);
  }
  function park(x, y, road, town) {
    if (spot) leave(spot.town); const q = snapToRoad(x, y, 60, 7), a = road + Math.PI / 2, dx = q.x - x, dy = q.y - y, side = dx * Math.cos(a) + dy * Math.sin(a) > 0 ? 1 : -1, d = Math.hypot(dx, dy) || 1, k = Math.min(1, 4.5 / d);
    spot = { x, y, a, town, side }; const g = at(side * 1.75, 2.1); spot.gx = g.x; spot.gy = g.y; spot.look = a + side * Math.PI / 2;      // he stands on the street side, back by the pot
    GAME.places.push({ kind: "food", n: NAME, x: x + dx * k, y: y + dy * k, z: 0, r: 7, go: buy, what: "the tamales", said: ATE, town });
  }
  function leave(town) { if (!spot || spot.town !== town) return; if (guy) gone(guy); if (truck && truck !== car) scrap(truck); for (let i = GAME.places.length - 1; i >= 0; i--) if (GAME.places[i].go === buy) GAME.places.splice(i, 1); guy = truck = spot = null; }
  hooks.arrive.push(T => { for (const [x, y, a] of T.tamales || []) park(x, y, a, T.id); }); hooks.leave.push(T => leave(T.id));
  // the truck comes back like the golf cart does: once you've left it somewhere and gone off
  function keep() {
    truck = cars.find(v => mine(v) && !v.away && !v.gone) || null; if (truck) { truck.tamale = 1; truck.keep = 1; if (truck === car || truck.mission || home()) return; } if (!spot) return;
    const off = q => Math.hypot(q.x - player.x, q.y - player.y), out = q => far > 60 || NPC.hiddenSpot(q.x, q.y, 6); if (off(spot) > 700 || truck && (off(truck) < (truck.dead ? 60 : NEARBY) || !out(truck)) || !out(spot) || off(spot) < 6 || cars.some(c => c !== truck && Math.hypot(c.x - spot.x, c.y - spot.y) < 4.6)) return;
    if (truck) scrap(truck); truck = makeVehicle("pickup", spot.x, spot.y, spot.a, { color: PAINT, tamale: 1, keep: 1, lock: 0, hp: VEH.pickup.hp * 0.55, bent: [0.55, 0.15, 0.4, 0.3], gone_: 1 }); cars.push(truck);
  }
  let wasX = 0, wasY = 0;
  hooks.step.push(dt => {
    far = Math.max(far > 60 ? far - dt * 300 : 0, Math.hypot(player.x - wasX, player.y - wasY)); wasX = player.x; wasY = player.y;      // you got put somewhere, so nothing's on screen yet
    if ((t -= dt) < 0 || far > 60) {
      t = 0.5; if (!S.enter && !DEMO.on) keep(); if (!spot) return; const d = Math.hypot(camX - spot.x, camY - spot.y), unseen = far > 60 || d > 60 || NPC.hiddenSpot(spot.gx, spot.gy, 3);
      if (guy && (d > 260 || (!people.includes(guy) || !isOpen()) && unseen)) { gone(guy); guy = null; }
      if (!guy && isOpen() && d < 200 && unseen) { guy = makePerson(spot.gx, spot.gy, { who: "dad", job: "stand", look: spot.look, a: spot.look, oils: "tamale" }); guy.home = [spot.gx, spot.gy]; guy.was = guy.hp; people.push(guy); }      // oils.js knows how to stand somewhere, run from a car and walk back
    }
    const sp = Math.hypot(car.vx, car.vy), quiet = !S.stars && !S.dead && !S.busted && !MISSIONS.cur;
    if (truck && truck === car && quiet && sp > 9 && (honk -= dt) < 0) { honk = rand(22, 40); SFX.horn({ x: car.x + 8, y: car.y, id: n }, 0.5); HUD.toast(DRIVE[n++ % DRIVE.length], 3.5); }
    if (!spot || !home() || Math.hypot(camX - spot.x, camY - spot.y) > 70) return;
    if ((puff -= dt) < 0) { puff = 0.2; const q = at(0.32, 1.72); R3.puff({ x: q.x + rand(-0.1, 0.1), y: q.y + rand(-0.1, 0.1), z: truck.z + 1.4, vx: rand(0, 0.25), vy: rand(-0.05, 0.15), vz: rand(0.4, 0.8), life: rand(1, 1.7), size: 0.16, grow: 0.4, r: 0.85, g: 0.84, b: 0.82, a: 0.2 }); }
    talk -= dt; if (talk < 0 && quiet && working() && sp < 9 && Math.hypot(car.x - spot.gx, car.y - spot.gy) < 13) { talk = 18; HUD.toast(TALK[n++ % TALK.length], 4.2); }
  });
  GAME.on.enter.push(v => { if (!mine(v) || v.away) return; HUD.carName(NAME); honk = 6; if (working() && Math.hypot(v.x - guy.x, v.y - guy.y) < 14) { SFX.scream(guy); HUD.toast(pick(["\"HEY! that's my whole personality!\"", "\"you can't take that! it says so right on the- hang on, other side!\""]), 4); } });
  return { NAME, PAINT, FLAG, CELL, ART, sheet, park, leave, mine, draw, get spot() { return spot; }, get truck() { return truck; }, get guy() { return guy; }, get mesh() { return mesh; } };
})();
