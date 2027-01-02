// keeps the popups off the road. on a phone only one's up at a time and it goes wherever there's room for it:
// not on the car, not on the road in front of you, not on a button. what's up is still #low in index.html, this is just when and where.
// tap one and it's gone. "popups" in the pause menu turns off the ones that are only people talking.
"use strict";
const POPS = (() => {
  const $e = n => document.getElementById(n), low = $e("low"), IDS = ["toast", "post", "scan", "again", "hint", "obj"], E = Object.fromEntries(IDS.map(n => [n, $e(n)]));
  const AHEAD = 95, SIDE = 5.5, PAD = 6;      // how much road counts as in front of you, meters, and half of how wide
  const few = () => SAVE.pops === "few", up = n => n === "toast" ? E.toast.classList.contains("on") : !E[n].hidden, full = e => !!e.textContent.trim();
  let on = false, key = "", at = null, checkT = 0, badT = 0, fresh = 0, turn = 0, job = "", shut = 0, show = [];

  // ---------------------------------------------------------------- which one
  // whatever you just did beats a post, and a post beats the radio. a new instruction gets read before anybody else talks
  function choose() {
    const l = IDS.filter(n => up(n) && full(E[n]) && !(n === "scan" && (few() || shut > 0))); if (!l.length) return []; const miss = E.again.classList.contains("miss"); if (miss && l.includes("again") && l.some(n => /toast|post|hint|obj/.test(n))) l.splice(l.indexOf("again"), 1);      // a missed call waits for everything but the radio
    if (l.includes("again") && l[0] === "toast" && window.EX && EX.on) return ["toast", "again"];      // they're asking, and that's how you answer. one without the other doesn't make any sense
    if (l.includes("again") && (miss || window.EX && EX.on || MISSIONS.here || NUDGE.line || MISSIONS.again()) && l[0] !== "toast") return ["again"];      // parked on a job or somebody's calling, or you just blew it, so the question beats the radio. it used to sit behind it till the call ran out
   
    if (l.includes("obj") && fresh > 0 && l[0] !== "toast") return ["obj"]; if (MISSIONS.cur && l[0] !== "obj" && l.includes("obj")) return [l[0], "obj"]; return [l[0]];
  }
  // how much faster they go away. nobody's reading at 100. on a job the words matter, so those take their time
  const rush = () => turn > 0 ? 0.4 : !on || MISSIONS.cur ? 1 : 1 + clamp((Math.hypot(car.vx, car.vy) - 10) / 30, 0, 1) * 0.7;
  const seen = n => !touch.on || show.includes(n);

  // ---------------------------------------------------------------- where
  // everything that can't be covered, as [left, top, right, bottom, how bad]
  function walls(skip) {
    const out = [], W = innerWidth, H = innerHeight, box = (e, k) => { const b = e.getBoundingClientRect(); if (b.width && b.height && getComputedStyle(e).visibility !== "hidden") out.push([b.left - 4, b.top - 4, b.right + 4, b.bottom + 4, k]); };
    for (const n of ["radar", "vitals", "street", "song", "exit", "speedo", "timer", "held", "meter", "score", "stars", "cash", "gun", "clock", "fps", "b-full", "stick", "dingus"]) { const e = $e(n); if (n !== skip && e && (full(e) || /radar|vitals|stick|stars|b-full/.test(n))) box(e, 60); } for (const b of $e("tc").querySelectorAll("button")) box(b, 60);
    if (show.includes("again") && !E.again.classList.contains("roll")) box($e("tzone"), 60);      // one that's a button stays out from under your steering thumb
    const S = GAME.S, s = Math.sin(car.a), c = -Math.cos(car.a), z = car.z || 0, L = car.isPed ? 1.2 : car.len / 2, B = (car.isPed ? 1 : car.wid / 2) + 0.2, spot = (f, r, h) => R3.project(car.x + s * f - c * r, car.y + c * f + s * r, z + h);
    const around = (l, k) => { let a = 1e9, b = 1e9, x = -1e9, y = -1e9; for (const q of l) { if (!q[2]) return; a = Math.min(a, q[0]); b = Math.min(b, q[1]); x = Math.max(x, q[0]); y = Math.max(y, q[1]); } if (x > 0 && y > 0 && a < W && b < H) out.push([a, b, x, y, k]); };
    if (env.camMode !== 4 || car === player) { const l = [], [w, t] = S.mount ? [1.3, 2.9] : car.isPed ? [B, 1.9] : [B, window.PIZZA?.top(car) || 1.3]; for (const f of [-L, L]) for (const r of [-w, w]) for (const h of [0, t]) l.push(spot(f, r, h)); around(l, 40); }
    for (let f = L; f < AHEAD;) { const g = f + Math.max(1.5, f * 0.1); around([spot(f, -SIDE, 0), spot(f, SIDE, 0), spot(g, -SIDE, 0), spot(g, SIDE, 0)], car === player ? 1 : f < 40 ? 25 : 15); f = g; }      // short bits up close and long ones far off, about even on the screen. walking or riding you can take the grass, so it barely counts
    return out;
  }
  const over = (b, l) => { let n = 0, hit = 0; for (const o of l) { const w = Math.min(b[2], o[2]) - Math.max(b[0], o[0]), h = Math.min(b[3], o[3]) - Math.max(b[1], o[1]); if (w > 0 && h > 0) { n += w * h * o[4]; if (o[4] > 50 && w > 4 && h > 4) hit += 40; } } return hit + n / ((b[2] - b[0]) * (b[3] - b[1])); };      // even a corner of one on a button, the clock or your money is worse than being on you, for when the camera's so close there's no room. the first 4 pixels are only the gap around it
  const boxAt = (x, y, w, h) => [x - w / 2, y, x + w / 2, y + h];
  function size(w) { low.style.maxWidth = w + "px"; return [Math.min(w, Math.ceil(low.offsetWidth)), low.offsetHeight]; }
  // tries every spot at a few widths. close to the middle and close to the last one wins a tie, so they don't jump around
  function find(l) {
    const S = getComputedStyle(document.documentElement), [sl, sr, st, sb] = ["--sl", "--sr", "--st", "--sb"].map(n => parseFloat(S.getPropertyValue(n)) || 0), W = innerWidth, H = innerHeight; let best = null;
    for (const m of [Math.min(420, W - sl - sr - 2 * PAD), 290, 215, 160]) {
      const [w, h] = size(m), x0 = sl + PAD + w / 2, x1 = W - sr - PAD - w / 2; if (x1 < x0) continue;
      for (let y = st + PAD; y + h <= H - sb - PAD; y += 6) for (let i = 0; i <= 12; i++) { const x = x0 + (x1 - x0) * i / 12, n = over(boxAt(x, y, w, h), l) + Math.abs(x - W / 2) / W * 0.5 + (at ? Math.min(0.4, Math.hypot(x - at.x, y - at.y) / H) : 0) + (420 - m) / 420 * 0.35 + h / 150; if (!best || n < best.n) best = { n, x, y, m, h }; }
    }
    return best;
  }
  function put(q) { at = q; low.style.maxWidth = q.m + "px"; low.style.left = q.x.toFixed(1) + "px"; low.style.top = q.y.toFixed(1) + "px"; }
  const cost = l => { const w = low.offsetWidth, h = low.offsetHeight; return at.y + h > innerHeight || at.x - w / 2 < 0 || at.x + w / 2 > innerWidth ? 99 : over(boxAt(at.x, at.y, w, h), l); };
  function drop() { for (const n of IDS) E[n].classList.remove("wait", "part"); turn = 0; for (const k of ["left", "top", "maxWidth"]) low.style[k] = ""; at = null; key = ""; }

  function step(dt) {
    const S = GAME.S, now = touch.on && S.state === "play" && !S.dead && !S.busted && !GAME.shop && !DEMO.on && !HOOPS.on && !RANGE.on && !CROWBAR.job && !SUIT.job && !BOOTH.on && !PICK.on && !INK.on && !POOL.on; shut -= dt; fresh -= dt; if (E.obj.textContent !== job) { job = E.obj.textContent; fresh = 4; }
    if (now !== on) { on = now; document.body.classList.toggle("drive", on); if (!on) drop(); }
    show = choose(); const hush = few() || shut > 0; if (E.scan._w !== hush) { E.scan._w = hush; E.scan.classList.toggle("shut", hush); }
    if (!on) { if (touch.on) for (const n of ["toast", "post", "scan"]) E[n].classList.toggle("wait", !show.includes(n) && show.some(q => /toast|post|scan/.test(q))); return; }
    const set = () => { for (const n of IDS) E[n].classList.toggle("wait", !show.includes(n)); }, k = show.map(n => n + E[n].textContent).join("|") + innerWidth; checkT -= dt; if (turn > 0 && (turn -= dt) <= 0) E[show[0] || "toast"].scrollTop = 999; if (!show.length) { turn = 0; if (key) { key = ""; set(); } return; }
    if (k !== key) {      // something new
      key = k; set(); checkT = 0.25; badT = 0; for (const n of ["toast", "post"]) E[n].classList.remove("part"); const l = walls(); let q = find(l); if (q.n > 6 && show.length > 1) { show = show.includes("again") ? ["again"] : [show[0]]; if (fresh > 0 && show[0] !== "again") show = ["obj"]; set(); q = find(l); }
      // too long for a short screen. three lines, then it slides up to the rest
      const e = E[show[0]]; turn = 0; if (q.n > 2 && (show[0] === "toast" || show[0] === "post")) { e.classList.add("part"); q = find(l); put(q); e.scrollTop = 0; if (e.scrollHeight > e.clientHeight + 6) turn = 2.4; } put(q);
    } else if (checkT < 0) { checkT = 0.25; set(); badT = cost(walls()) > 2 ? badT + 0.25 : 0; if (badT > 0.4) { badT = -1.5; put(find(walls())); } }      // you turned and now it's in the way
  }

  // ---------------------------------------------------------------- tap it and it's gone
  // it only counts if your finger goes down and right back up, and nothing's eaten, so steering or looking around from on top of one still works
  let tap = null; const hit = (x, y) => IDS.find(n => { if (n === "again" || n === "hint" || !up(n) || !full(E[n])) return false; const b = E[n].getBoundingClientRect(); return b.width && x > b.left - 10 && x < b.right + 10 && y > b.top - 10 && y < b.bottom + 10; });
  function clear(n) { if (n === "toast") HUD.hush(); else if (n === "post") CORKY.skip(); else if (n === "scan") shut = 12; else if (n === "obj") HUD.gotIt(); }
  addEventListener("pointerdown", e => { const ok = GAME.S.state === "play" && !HUD.mapOpen && !(e.target.closest && e.target.closest("button, #gun")); tap = ok ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, n: hit(e.clientX, e.clientY) } : tap; }, true);
  addEventListener("pointerup", e => { const q = tap; if (!q || q.id !== e.pointerId) return; tap = null; if (q.n && up(q.n) && e.timeStamp - q.t < 350 && Math.hypot(e.clientX - q.x, e.clientY - q.y) < 12) clear(q.n); }, true);

  const NAMES = { all: "all of them", few: "just what matters" };
  function label() { $e("o-pops").textContent = NAMES[SAVE.pops] || NAMES.all; }
  hooks.ready.push(() => { label(); $e("o-pops").onclick = () => { SAVE.pops = few() ? "all" : "few"; save(); label(); if (few()) CORKY.skip(); }; });
  return { step, rush, seen, few, clear, walls, over, get on() { return on; }, get show() { return show; }, get at() { return at; } };
})();
