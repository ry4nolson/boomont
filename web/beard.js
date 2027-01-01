// the punchline. the whole game's an ad for texas beard co, and nobody finds out till they've won.
// before that it's only hints: signs that say "itchy?", a two story bottle nobody will explain, cars that grew beards, and a guy who bought all
// the essential oils (oils.js). after, the signs own up to it. it's ryan's real company, so it gets its real name. everything on the last card is off the real site, keep it that way.
// add ?ad to the address to see it without winning.
"use strict";
const BEARD = (() => {
  const S = GAME.S, el = i => document.getElementById(i), ORANGE = "#f39f41", INK = "#0b0b0c", SHOP = "https://www.texasbeardcompany.com/?utm_source=boomont";
  // ---------------------------------------------------------------- the billboards. where, and which way the road goes there
  const AT = [[-451, -551, -0.019], [-2440, 3127, 0.07], [-1344, 966, 1.458], [105, 2471, -0.161], [-1468, -1844, -2.683]], W = 12, H = 6, UP = 7.5;
  let logo = null, art = null, map = null;
  const line = (g, t, x, y, f, max, col = INK) => { const F = k => `800 ${k}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, x, y); };
  // the logo in one color, w wide. top is how much of it, from the top down. a quarter's only the mustache
  function mark(g, x, y, w, col, top = 1) { if (!logo) return; const h = w * 490 / 400 * top, c = TEX.canvas(400, Math.round(490 * top), q => { q.drawImage(logo, 0, 0, 400, 490); q.globalCompositeOperation = "source-in"; q.fillStyle = col; q.fillRect(0, 0, 400, 490); }); g.drawImage(c, x, y, w, h); }
  // two billboards, one over the other. top one's for the way in, bottom one's for the way out. under those, the bottle's label and two yard signs
  const PX = matchMedia("(pointer: coarse)").matches ? 384 : 512;      // a phone's about out of room for pictures
  const SH = 768; function paint(g) {
    const won = SAVE.won > 0 && logo; g.setTransform(PX / 512, 0, 0, PX / 512, 0, 0); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = ORANGE; g.fillRect(0, 0, 512, SH);
    if (!won) { line(g, "itchy?", 256, 122, 210, 470); line(g, "it's not the mosquitoes.", 256, 384, 92, 470); }
    else for (const [y, a, b] of [[0, "told you", "you were itchy"], [256, "it was an ad", "the whole time"]]) { mark(g, 26, y + 18, 180, INK); line(g, a, 356, y + 92, 84, 270); line(g, b, 356, y + 168, 62, 270); }
    g.fillStyle = INK; for (const y of [0, 253, 256, 509]) g.fillRect(0, y, 512, 3);
    g.fillRect(0, 512, 256, 256); if (won) { mark(g, 53, 524, 150, "#fff"); line(g, "beard oil", 128, 738, 50, 230, "#fff"); } else { mark(g, 38, 556, 180, "#fff", 0.255); line(g, "?", 128, 690, 130, 200, "#fff"); }
    for (const [y, a, b] of [[512, "itchy?", "told you."], [640, "ask your face.", "texas beard co."]]) { g.strokeStyle = INK; g.lineWidth = 5; g.strokeRect(261, y + 5, 246, 118); line(g, won ? b : a, 384, y + 68, 92, 222); }
  }
  function sheet() { art = TEX.canvas(PX, PX * SH / 512, paint); return art; }
  const own = t => { map = t; }, repaint = () => { if (!map) return; paint(art.getContext("2d")); map.needsUpdate = true; };
  const mine = (s, c) => s[0] >= c.i * 250 && s[0] < c.i * 250 + 250 && s[1] >= c.j * 250 && s[1] < c.j * 250 + 250;
  // before the map gets indexed: no trees right in front of them. somebody paid for these
  function build(m) { for (const [x, y, r] of [...AT, BIG]) { const c = Math.cos(r), s = Math.sin(r); m.areas.push({ k: "clear", own: 1, p: [[-30, -6], [30, -6], [30, 6], [-30, 6]].flatMap(([a, b]) => [x + c * a - s * b, y + s * a + c * b]) }); } }
  function raise(c, { loose, box, bucket }) {
    for (const s of AT) { if (!mine(s, c)) continue; const [x, y, r] = s, ux = Math.cos(r), uy = Math.sin(r), a = Math.atan2(ux, -uy);
      loose("itchy", x, y, a, W / 2, 0.4, UP + H, () => {
        const b = bucket("beard"); for (const k of [1, -1]) { const nx = ux * k, nz = uy * k, v = k > 0 ? 2 / 3 : 1 / 3, P = (e, h, u, w) => [x + nz * e * W / 2 + nx * 0.3, h, y - nx * e * W / 2 + nz * 0.3, u, w]; b.quad(P(-1, UP, 0, v), P(1, UP, 1, v), P(1, UP + H, 1, v + 1 / 3), P(-1, UP + H, 0, v + 1 / 3), [nx, 0, nz], [1, 1, 1]); }
        box(x, UP - 0.12, y, W + 0.24, H + 0.24, 0.54, a, "metal", [0.3, 0.3, 0.32]); box(x, UP - 0.3, y, W, 0.1, 2, a, "metal", [0.42, 0.42, 0.44]);
        for (const e of [-4, 4]) box(x - uy * e, 0, y + ux * e, 0.5, UP, 0.5, a, "metal", [0.5, 0.5, 0.52]);
      }, { keep: 0.5, hard: 7, legs: [[-4, 0, 0.25, 0.25], [4, 0, 0.25, 0.25]] }); }
    if (mine(BIG, c)) bottle(c, { loose, box, bucket });
    for (const s of yard()) if (mine(s, c)) stake(s, { loose, box, bucket });
  }
  // ---------------------------------------------------------------- the bottle. two stories of it, by the interstate. no plaque, no permit
  const BIG = [-906, -604, 0], TALL = 13;
  function bottle(c, { loose, box, bucket }) {
    const [x, y, r] = BIG, U = [Math.cos(r), Math.sin(r)], N = [-U[1], U[0]], at = (u, n) => ({ x: x + U[0] * u + N[0] * n, y: y + U[1] * u + N[1] * n }), glass = [0.42, 0.13, 0.018], dk = [0.03, 0.03, 0.034];
    loose("bigbottle", x, y, Math.atan2(U[1], U[0]), 2.4, 2.4, TALL, () => {
      const { limb, blob } = CROWBAR.shaper(bucket("kit"), at, U, N), go = (l, col, K = 22) => { for (let i = 1; i < l.length; i++) limb([0, l[i - 1][1], 0], [0, l[i][1], 0], l[i - 1][0], l[i][0], col, K); };
      box(x, 0, y, 6, 0.35, 6, r, "kit", [0.62, 0.6, 0.55]); go([[2.1, 0.35], [2.3, 0.6], [2.3, 6.4], [2.15, 7], [1.7, 7.5], [1.15, 7.8], [1.05, 8.4]], glass); go([[1.5, 8.35], [1.5, 9.7], [0.95, 9.72]], dk); go([[0.95, 9.7], [0.72, 10.3], [0.72, 12]], dk, 16); blob(0, 12, 0, 0.72, 0.95, 0.72, dk, 16, 8);
      for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; limb([Math.cos(a) * 1.5, 8.4, Math.sin(a) * 1.5], [Math.cos(a) * 1.5, 9.65, Math.sin(a) * 1.5], 0.07, 0.07, dk, 4); }
      const b = bucket("beard"), n = 10; for (const s of [0, Math.PI]) for (let i = 0; i < n; i++) { const e = k => { const a = r + s + (k / n - 0.5) * 1.75; return [Math.cos(a), Math.sin(a), (1 - k / n) / 2]; }, p = e(i), q = e(i + 1), P = (o, h, v) => [x + o[0] * 2.34, h, y + o[1] * 2.34, o[2], v], m = e(i + 0.5); b.quad(P(p, 1.5, 0), P(q, 1.5, 0), P(q, 5.6, 1 / 3), P(p, 5.6, 1 / 3), [m[0], 0, m[1]], [1, 1, 1]); }
    }, { keep: 0.6, hard: 7, col: glass, low: 0.35 });
  }
  // ---------------------------------------------------------------- yard signs, like it's an election. next to the big roads, a good ways apart, and never on mlk
  let stakes = null; function yard() {
    if (stakes) return stakes; stakes = []; const far = (x, y) => [...AT, BIG].every(s => Math.hypot(s[0] - x, s[1] - y) > 90) && stakes.every(s => Math.hypot(s[0] - x, s[1] - y) > 380);
    for (const r of MAP.roads) { if (r.c < 3 || r.c > 5 || r.nice || /luther/i.test(MAP.names[r.n] || "")) continue;
      for (let i = 0; i + 3 < r.p.length; i += 2) { const [ax, ay, bx, by] = r.p.slice(i, i + 4), L = Math.hypot(bx - ax, by - ay); if (L < 14 || r.z && (r.z[i / 2] > 0.2 || r.z[i / 2 + 1] > 0.2)) continue; const ux = (bx - ax) / L, uy = (by - ay) / L, d = r.w / 2 + 4.2, x = (ax + bx) / 2 - uy * d, y = (ay + by) / 2 + ux * d;
        if (!far(x, y) || buildingAt(x, y) || sinksAt(x, y, 0) || query(x - 5, y - 5, x + 5, y + 5, "areas").some(q => q.k === "lot" && inPoly(x, y, q.p)) || query(x - 40, y - 40, x + 40, y + 40, "segs").some(s => Math.sqrt(segDist2(x, y, s.ax, s.ay, s.bx, s.by)) - s.r.w / 2 < 2.6)) continue; stakes.push([x, y, Math.atan2(uy, ux), stakes.length % 2]); } }
    return stakes;
  }
  function stake([x, y, r, k], { loose, box, bucket }) {
    const ux = Math.cos(r), uy = Math.sin(r), a = Math.atan2(ux, -uy), w = 1.5, h = 0.75, z = groundAt(x, y, 0).z + 0.55;
    loose("yardsign", x, y, a, w / 2, 0.06, 1.3, () => {
      const b = bucket("beard"), v = k ? 0 : 1 / 6; for (const s of [1, -1]) { const nx = ux * s, nz = uy * s, P = (e, t, u, q) => [x + nz * e * w / 2 + nx * 0.02, t, y - nx * e * w / 2 + nz * 0.02, u, q]; b.quad(P(-1, z, 0.5, v), P(1, z, 1, v), P(1, z + h, 1, v + 1 / 6), P(-1, z + h, 0.5, v + 1 / 6), [nx, 0, nz], [1, 1, 1]); }
      for (const e of [-0.5, 0.5]) box(x - uy * e, z - 0.6, y + ux * e, 0.03, 0.62, 0.03, a, "metal", [0.6, 0.6, 0.6]);
    }, { keep: 0.96, hard: 0.4, col: [0.9, 0.5, 0.1] });
  }

  // ---------------------------------------------------------------- facial hair on cars. about one in seven has a beard, and half the police have a mustache. nobody's explained it
  let beardM = null, stacheM = null; const FACE = { compact: [0.64, 0], sedan: [0.66, 0], taxi: [0.66, 0], sports: [0.56, 0], muscle: [0.62, 0], cop: [0.68, 0.24], pickup: [0.86, 0], suv: [0.84, 0], van: [0.86, 0], stepvan: [0.9, 0], yourex: [0.9, 0], ambulance: [0.86, 0], firetruck: [1.05, 0], truck: [0.95, 0], bucket: [0.95, 0], hauler: [1.3, 0], bus: [1.05, 0], swat: [0.95, 0], lifted: [1.35, 0], jacked: [1.64, 0], f409: [0.93, 0] };
  const hair = v => v.fuzz ?? (v.fuzz = !FACE[v.type] ? 0 : v.type === "cop" || v.type === "swat" ? v.id % 2 * 2 : v.id * 37 % 100 < 14 ? 1 : 0);
  function grow() {
    const P = [], N_ = [], K = [], put = (g, col) => { g = g.index ? g.toNonIndexed() : g; P.push(...g.attributes.position.array); N_.push(...g.attributes.normal.array); for (let j = 0; j < g.attributes.position.count; j++) K.push(...col); g.dispose(); };
    const geo = () => { const g = new THREE.BufferGeometry(); for (const [k, a] of [["position", P], ["normal", N_], ["color", K]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); P.length = N_.length = K.length = 0; return g; }, mat = () => patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), { fade: 1 });
    // half a mustache: fat in the middle, up at the end
    const stache = col => { for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(1, 1, 1, 8, 12), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const t = p.getY(j) + 0.5, R = 0.03 + 0.15 * Math.pow(1 - t, 0.6) * Math.min(1, 0.55 + t * 3), x = 0.03 + t * 0.74, y = 0.1 - Math.sin(t * 2.6) * 0.15 + t * t * 0.22; p.setXYZ(j, s * (x + p.getX(j) * R * 0.2), y + p.getZ(j) * R, -0.09 + x * x * 0.5 + p.getX(j) * R * 0.9); } g.computeVertexNormals(); put(g, col); } };
    const red = [0.3, 0.085, 0.025]; stache(red.map(v => v * 1.25)); let sd = 409; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    for (let row = 0; row < 5; row++) for (let j = 0; j < 9; j++) { const u = (j - 4) / 4, k = 0.75 + R() * 0.5, len = (0.5 - row * 0.02) * (1 - Math.abs(u) * 0.25), y = 0.02 - row * 0.115 - (1 - u * u) * 0.04, w = 0.72 - row * 0.085; if (row > 3 && Math.abs(u) > 0.8) continue; put(new THREE.ConeGeometry(0.115, len, 5, 1, true).rotateX(Math.PI + 0.12 + R() * 0.14).rotateZ(u * -0.22 + (R() - 0.5) * 0.18).translate(u * w, y - len * 0.42, -0.05 - (4 - row) * 0.012 + u * u * w * w * 0.5), red.map(v => v * k)); }
    beardM = R3.inst(geo(), mat(), 20, []); stache([0.3, 0.17, 0.07]); stacheM = R3.inst(geo(), mat(), 8, []);
  }
  hooks.frame.push(() => {
    if (!beardM) grow(); beardM.count = stacheM.count = 0;
    for (const v of cars) { const k = hair(v); if (!k || v.away || v.dead || Math.hypot(v.x - camX, v.y - camY) > 130) continue; const m = k === 1 ? beardM : stacheM; if (m.count >= m.instanceMatrix.count) continue; const p = (v.pitch || 0) + (v.nose || 0), [h, o] = FACE[v.type], f = v.spec.len / 2 - 0.1 + o; R3.place(m, m.count++, v.x + Math.sin(v.a) * f, v.y - Math.cos(v.a) * f, (v.z || 0) + (v.bob || 0) + (v.lift || 0.1) + h + Math.sin(p) * f - (v.sinking || 0) * 1.1 - (v.squash || 0), v.a, p, (v.roll || 0) + (v.tip || 0), Math.max(0.01, v.vis ?? 1) * Math.min(1.25, v.spec.wid / 1.86)); }
    R3.done(beardM); R3.done(stacheM);
  });
  const place = c => { for (const s of [...AT, BIG]) if (mine(s, c)) for (const k of ["autoSpots", "lotSpots"]) if (c[k]) c[k] = c[k].filter(p => Math.hypot(p.x - s[0], p.y - s[1]) > W / 2 + 3); };

  // ---------------------------------------------------------------- the ad. what it says, and how long before it moves on by itself. a tap's faster
  const CARDS = [["one more thing.", 2.6], ["remember the lady who couldn't find any essential oils?", 4.2], ["a guy with a beard bought all of it.", 3.6], ["remember the signs that said itchy?", 3.6], ["same guy.", 2.6], ["this whole game was an ad.", 3.8, "big"]];
  let i = -1, t = 0;
  // the real bottle: amber glass, black dropper, black label
  const BOTTLE = `<svg viewBox="0 0 200 480" aria-hidden="true"><defs><linearGradient id="ad-g"><stop offset="0" stop-color="#5c2404"/><stop offset=".16" stop-color="#c8650f"/><stop offset=".3" stop-color="#8f3f07"/><stop offset=".78" stop-color="#7a3305"/><stop offset=".92" stop-color="#b85a10"/><stop offset="1" stop-color="#4a1c03"/></linearGradient><linearGradient id="ad-k"><stop offset="0" stop-color="#17171a"/><stop offset=".28" stop-color="#5a5a60"/><stop offset=".5" stop-color="#2a2a2e"/><stop offset="1" stop-color="#121214"/></linearGradient>
    <clipPath id="ad-c"><path d="M72 146h56v20c0 14 42 14 42 50v232q0 20-20 20H50q-20 0-20-20V216c0-36 42-36 42-50z"/></clipPath><path id="ad-u" d="M44 306a56 56 0 0 1 112 0"/><path id="ad-d" d="M35 306a65 65 0 0 0 130 0"/></defs>
    <path d="M78 92V34q0-30 22-30t22 30v58z" fill="url(#ad-k)"/><rect x="58" y="88" width="84" height="54" rx="4" fill="url(#ad-k)"/><path d="M66 94v44m9-44v44m9-44v44m9-44v44m9-44v44m9-44v44m9-44v44m9-44v44" stroke="#000" stroke-opacity=".45" stroke-width="2.5"/>
    <g clip-path="url(#ad-c)"><path d="M0 140h200v340H0z" fill="url(#ad-g)"/><path d="M0 436h200v44H0z" fill="#2c1002" opacity=".6"/><circle cx="100" cy="306" r="78" fill="#121214"/><svg x="62" y="258" width="76" height="93" viewBox="0 0 400 490"><g id="ad-b" fill="#fff" fill-rule="evenodd"></g></svg><path d="M44 150v310" stroke="#fff" stroke-opacity=".34" stroke-width="6" stroke-linecap="round"/></g>
    <g fill="#fff" font-size="15" font-weight="800" text-anchor="middle" letter-spacing="1"><text><textPath href="#ad-u" startOffset="50%">MADE IN TEXAS</textPath></text><text><textPath href="#ad-d" startOffset="50%">BEARD OIL</textPath></text></g></svg>`;
  const END = `<div id="ad-end">${BOTTLE}<div><p id="ad-n">Texas Beard Co.</p><p>beard oil, balm and wash. hand‑mixed in beaumont, texas since 2014.</p><p id="ad-r">the city's fake. the oil's real.</p><div id="ad-do"><button id="ad-x">keep driving</button><a id="ad-go" href="${SHOP}" target="_blank" rel="noopener">see the real stuff</a></div></div></div><small>the alligators, the aliens and the potholes are made up. ok, not the potholes. no beard required to play. void where it's shaved.</small>`;
  function show(n) {
    i = n; t = 0; const ad = el("ad"), last = i >= CARDS.length; ad.classList.toggle("end", last);
    if (!last) { const p = document.createElement("p"); p.textContent = CARDS[i][0]; p.className = CARDS[i][2] || ""; ad.replaceChildren(p); return; }
    ad.innerHTML = END; el("ad-b").innerHTML = beard; el("ad-x").onclick = close; el("ad-x").focus({ preventScroll: true });
  }
  let beard = "", asked = null;
  const load = () => asked = asked || fetch("beard.svg").then(r => r.ok ? r.text() : "").then(s => { beard = s.replace(/^[^>]*>|<\/svg>\s*$/g, ""); if (!s) return; const m = new Image(); m.onload = () => { logo = m; repaint(); WEAR.again(); }; m.src = "data:image/svg+xml," + encodeURIComponent(s); }).catch(() => { asked = null; });
  async function play() { if (i >= 0 || S.state !== "play") return; i = 0; await load(); if (S.state !== "play") { i = -1; return; } S.state = "pause"; SFX.pause(true); document.body.classList.add("ad"); el("ad").hidden = false; show(0); }
  function close() { if (i < 0) return; i = -1; el("ad").hidden = true; el("ad").replaceChildren(); document.body.classList.remove("ad"); S.state = "play"; SFX.pause(false); AWAKE.check(); repaint(); }
  const next = () => { if (i >= 0 && i < CARDS.length && t > 0.5) show(i + 1); };
  function frame(dt) { t += dt; if (i < CARDS.length && t > CARDS[i][1]) show(i + 1); }
  // any button moves it along. on the last one, back out or press what's picked
  function key(c, e = {}) {
    if (i < CARDS.length) return /^(Escape|PadB|PadMenu)$/.test(c) ? show(CARDS.length) : next(); if (/^(Escape|KeyP|PadB|PadMenu)$/.test(c)) return close(); const on = document.activeElement;
    if (/^(Arrow|Pad)(Left|Right|Up|Down)$/.test(c)) return el(on === el("ad-x") ? "ad-go" : "ad-x").focus(); if (c === "PadA" && !e.code && on && on.closest("#ad")) on.click();
  }
  (hooks.won = hooks.won || []).push(play);
  hooks.ready.push(() => { el("ad").addEventListener("pointerup", next); load(); });
  if (/[?&]ad\b/.test(location.search)) { let k = 0; hooks.step.push(dt => { if (k >= 0 && (k += dt) > 1.5) { k = -1; play(); } }); }
  return { AT, BIG, yard, hair, mark, SHOP, sheet, own, build, raise, place, play, close, key, frame, next, get on() { return i >= 0 && !el("ad").hidden; }, get card() { return i; } };
})();
