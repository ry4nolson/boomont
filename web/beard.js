// the punchline. the whole game's an ad for texas beard co, and nobody finds out till they've won.
// before that it's five billboards that only say "itchy?", and a guy with a beard who bought all the essential oils (oils.js). after, the
// billboards own up to it. it's ryan's real company, so it gets its real name. everything on the last card is off the real site, keep it that way.
// add ?ad to the address to see it without winning.
"use strict";
const BEARD = (() => {
  const S = GAME.S, el = i => document.getElementById(i), ORANGE = "#f39f41", INK = "#0b0b0c", SHOP = "https://www.texasbeardcompany.com/?utm_source=boomont";
  // ---------------------------------------------------------------- the billboards. where, and which way the road goes there
  const AT = [[-451, -551, -0.019], [-3468, -2515, -0.853], [-1344, 966, 1.458], [105, 2471, -0.161], [-1468, -1844, -2.683]], W = 12, H = 6, UP = 7.5;
  let logo = null, art = null, map = null;
  const line = (g, t, x, y, f, max, col = INK) => { const F = k => `800 ${k}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.font = F(f); const w = g.measureText(t).width; if (w > max) g.font = F(f * max / w); g.fillStyle = col; g.fillText(t, x, y); };
  // two boards, one over the other. top one's for the way in, bottom one's for the way out
  const PX = matchMedia("(pointer: coarse)").matches ? 384 : 512;      // a phone's about out of room for pictures
  function paint(g) {
    g.setTransform(PX / 512, 0, 0, PX / 512, 0, 0); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = ORANGE; g.fillRect(0, 0, 512, 512);
    if (!(SAVE.won > 0 && logo)) { line(g, "itchy?", 256, 122, 210, 470); line(g, "it's not the mosquitoes.", 256, 384, 92, 470); }
    else for (const [y, a, b] of [[0, "told you", "you were itchy"], [256, "it was an ad", "the whole time"]]) { g.drawImage(logo, 26, y + 18, 180, 220); line(g, a, 356, y + 92, 84, 270); line(g, b, 356, y + 168, 62, 270); }
    g.fillStyle = INK; for (const y of [0, 253, 256, 509]) g.fillRect(0, y, 512, 3);
  }
  function sheet() { art = TEX.canvas(PX, PX, paint); return art; }
  const own = t => { map = t; }, repaint = () => { if (!map) return; paint(art.getContext("2d")); map.needsUpdate = true; };
  const mine = (s, c) => s[0] >= c.i * 250 && s[0] < c.i * 250 + 250 && s[1] >= c.j * 250 && s[1] < c.j * 250 + 250;
  // before the map gets indexed: no trees right in front of them. somebody paid for these
  function build(m) { for (const [x, y, r] of AT) { const c = Math.cos(r), s = Math.sin(r); m.areas.push({ k: "clear", own: 1, p: [[-30, -6], [30, -6], [30, 6], [-30, 6]].flatMap(([a, b]) => [x + c * a - s * b, y + s * a + c * b]) }); } }
  function raise(c, { loose, box, bucket }) {
    for (const s of AT) { if (!mine(s, c)) continue; const [x, y, r] = s, ux = Math.cos(r), uy = Math.sin(r), a = Math.atan2(ux, -uy);
      loose("itchy", x, y, a, W / 2, 0.4, UP + H, () => {
        const b = bucket("beard"); for (const k of [1, -1]) { const nx = ux * k, nz = uy * k, v = k > 0 ? 0.5 : 0, P = (e, h, u, w) => [x + nz * e * W / 2 + nx * 0.3, h, y - nx * e * W / 2 + nz * 0.3, u, w]; b.quad(P(-1, UP, 0, v), P(1, UP, 1, v), P(1, UP + H, 1, v + 0.5), P(-1, UP + H, 0, v + 0.5), [nx, 0, nz], [1, 1, 1]); }
        box(x, UP - 0.12, y, W + 0.24, H + 0.24, 0.54, a, "metal", [0.3, 0.3, 0.32]); box(x, UP - 0.3, y, W, 0.1, 2, a, "metal", [0.42, 0.42, 0.44]);
        for (const e of [-4, 4]) box(x - uy * e, 0, y + ux * e, 0.5, UP, 0.5, a, "metal", [0.5, 0.5, 0.52]);
      }, { keep: 0.5, hard: 7, legs: [[-4, 0, 0.25, 0.25], [4, 0, 0.25, 0.25]] }); }
  }
  const place = c => { for (const s of AT) if (mine(s, c)) for (const k of ["autoSpots", "lotSpots"]) if (c[k]) c[k] = c[k].filter(p => Math.hypot(p.x - s[0], p.y - s[1]) > W / 2 + 3); };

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
  const load = () => asked = asked || fetch("beard.svg").then(r => r.ok ? r.text() : "").then(s => { beard = s.replace(/^[^>]*>|<\/svg>\s*$/g, ""); if (!s) return; const m = new Image(); m.onload = () => { logo = m; repaint(); }; m.src = "data:image/svg+xml," + encodeURIComponent(s); }).catch(() => { asked = null; });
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
  hooks.ready.push(() => { el("ad").addEventListener("pointerup", next); if (SAVE.won > 0) load(); });
  if (/[?&]ad\b/.test(location.search)) { let k = 0; hooks.step.push(dt => { if (k >= 0 && (k += dt) > 1.5) { k = -1; play(); } }); }
  return { AT, SHOP, sheet, own, build, raise, place, play, close, key, frame, next, get on() { return i >= 0 && !el("ad").hidden; }, get card() { return i; } };
})();
