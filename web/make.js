// make yourself. pick a body, then skin, hair, glasses, hat, beard and colors (looks.js), and you're in the game as that person right then.
// "put them in the game" sends it to ryan with a first name and a few lines (server/folks.js). if he says yes they walk around in everybody's town (guests.js).
// it's in the same lot as the "who are you?" lineup. boomont.com/make comes here, that's ?make=1.
"use strict";
const MAKE = (() => {
  const box = $("make"), form = $("k-form"), TABS = [["sex", "body"], ["body", "clothes"], ["skin", "skin"], ["hair", "hair"], ["dye", "hair color"], ["face", "beard"], ["eyes", "glasses"], ["hat", "hat"], ["hatc", "hat color"], ["top", "top"], ["shirt", "shirt color"], ["pants", "pants color"]], CLOSE = ["skin", "hair", "dye", "face", "eyes", "hat", "hatc"];
  // the body page is a few rows, all at once
  const ROWS = new Map([["sex", "body"], ["build", "build"], ["race", "race"], ["tall", "height"], ["bust", "boobs"], ["seat", "butt"]]), ORDER = { sex: [0, 1], race: [1, 2, 3, 4, 5, 6], build: [5, 1, 2, 3, 6, 4, 7], tall: [4, 1, 2, 3, 5], bust: [1, 0, 2], seat: [1, 0, 2] };
  const PANTS = ["oldsuit", "olddress", "oldsunday", "suit", "dress", "sunday"], SHIRT = ["oldsuit", "oldplant", "suit"];      // what's painted on and won't take a color. a dress is all shirt
  let on = false, p = null, l = null, tab = "sex", was = null, t = 0, spin = 0, drag = null, near = 0, sent = null, busy = false;
  const S = GAME.S, body = () => LOOKS.BODY[l.body], awake = () => on && t > 0.4, asks = () => !form.hidden;
  // a tab that wouldn't do anything on this body isn't there
  const fits = f => LOOKS.can(LOOKS.free(l), f) && !(f === "hatc" && !(l.hat && LOOKS.can(l, "hat"))) && !(f === "pants" && PANTS.includes(body().n)) && !(f === "shirt" && SHIRT.includes(body().n));
  // the camera for one person in the lot. close is 0 for all of them, 1 for just their head. the picture's in whatever part of the screen the buttons aren't in
  function shoot(dt, p, close, cine) {
    const o = PICK.spot(), wide = innerWidth / innerHeight, side = wide > 1.15, f = side ? 1 : 0.52, g = groundAt(o.x, o.y).z, eye = (p.mk ? LOOKS.BODY[p.mk.body].head[0] * LOOKS.height(p.mk) : 1.6) * 1.08 + 0.07, k = close * close * (3 - 2 * close), all = Math.max(2.25, eye + 0.5), see = Math.max(lerp(all, 0.62, k) / f, lerp(1, 0.55, k) / (side ? wide * 0.55 : wide)), mid = lerp(all / 2 - 0.125, eye - 0.02, k), r = Math.min(5, see / 2 / Math.tan((side ? 26 : 34) * Math.PI / 360)), fov = Math.atan(see / 2 / r) * 360 / Math.PI, h = g + mid - see * (0.5 - f / 2), dx = side ? -see * wide * 0.2 : 0;
    Object.assign(env, { hour: 16, cloudy: 0, rain: 0, wet: 0, flood: 0, flash: 0, grey: 0, cine: cine || { pos: [o.x + dx, Math.max(g + 0.5, h + see * 0.1), o.y + r], look: [o.x + dx, h, o.y], fov } }); R3.frame(dt, { x: o.x, y: o.y, z: g, vx: 0, vy: 0, len: 4 });
  }
  function stand() { const o = PICK.spot(), q = makePerson(o.x, o.y, { z: groundAt(o.x, o.y).z, a: Math.PI, who: "tee", tall: 1, wide: 1, crew: 1 }); people.push(q); return q; }
  const wear = (q, look) => { LOOKS.dress(q, look); q.wear = null; };

  // ---------------------------------------------------------------- picking
  // a hairdo or a top the new body can't have goes back to what it came with
  const tidy = q => { for (const f of ["hair", "top"]) if (!LOOKS.fits(LOOKS.free(q), f, q[f])) q[f] = 0; if (!LOOKS.fits(q, "tall", q.tall)) q.tall = 1; return LOOKS.settle(q); }, last = {}, girl = () => +(body().sex === "f");
  // what's picked, and what there is to pick, in order. somebody nobody's changed yet still has a size, it's whatever their clothes came with
  const spot = i => LOOKS.HAIR[i].n === "smallafro" ? 3.5 : /^(big|huge)afro/.test(LOOKS.HAIR[i].n) ? 4 + i / 99 : i;      // all the afros go together
  const cur = f => f === "sex" ? girl() : LOOKS.sized(l)[f], order = f => ORDER[f] && ORDER[f].filter(i => f !== "tall" || LOOKS.fits(l, f, i)) || LOOKS.LISTS[f].map((v, i) => i).sort((a, b) => f === "hair" ? spot(a) - spot(b) : 0).filter(i => f === "body" ? LOOKS.BODY[i].sex === body().sex && (!LOOKS.BODY[i].hidden || i === l.body) : LOOKS.fits(LOOKS.free(l), f, i));
  function set(f, v) {
    if (f === "sex") { if (v === girl()) return ui(); last[body().sex] = l.body; f = "body"; v = last[v ? "f" : "m"] ?? body().kin; }
    // new clothes go on the same size person
    // a face brings its own skin and hair color along, and you can change those after. the face their clothes came with is still the best one for that body, so that's 0
    const q = { ...(f === "body" ? LOOKS.sized(l) : l), [f]: v }, r = LOOKS.RACE[f === "race" ? v : 0]; if (f === "race") { if (v === cur("race")) return ui(); q.skin = r.skin; q.dye = r.dye; } l = tidy(tidy(q));
    wear(p, LOOKS.read(LOOKS.code(l))); SFX.tick(); ui();
  }
  function choices() {
    const d = $("k-opts"), rows = ROWS.has(tab); d.textContent = ""; d.className = rows ? "rows" : typeof LOOKS.LISTS[tab][0] === "string" ? "dots" : "";
    for (const f of rows ? [...ROWS.keys()].filter(fits) : [tab]) {
      let to = d; if (rows) { to = document.createElement("div"); to.setAttribute("role", "group"); to.setAttribute("aria-label", ROWS.get(f)); const s = document.createElement("span"); s.textContent = ROWS.get(f); s.dataset.r = f; d.append(s, to); }
      for (const i of order(f)) { const v = f === "sex" ? { n: ["male", "female"][i] } : LOOKS.LISTS[f][i], b = document.createElement("button"); if (typeof v === "string") { b.style.background = v; b.setAttribute("aria-label", `${TABS.find(q => q[0] === f)[1]} ${i + 1}`); } else b.textContent = v.say || (f === "hair" && !i && !body().cut && !LOOKS.NAPE[body().n] ? "none" : v.n); Object.assign(b.dataset, { o: f, i }); b.onclick = e => { e.stopPropagation(); b.blur(); if (awake()) { tab = f; set(f, i); } }; to.append(b); }
    }
  }
  const picked = f => $("k-opts").querySelector(`[data-o=${f}][data-i="${cur(f)}"]`);
  let drew = "";
  function ui() {
    if (!fits(tab)) tab = "sex"; const top = ROWS.has(tab) ? "sex" : tab, k = top + (top === "sex" || top === "body" ? girl() + (top === "body" && body().hidden ? body().n : "") : top === "hair" || top === "top" ? l.body : "") + (body().grown || ""), fresh = drew !== k; if (fresh) { drew = k; choices(); }
    for (const b of $("k-opts").querySelectorAll("button")) b.setAttribute("aria-pressed", +b.dataset.i === cur(b.dataset.o)); for (const s of $("k-opts").querySelectorAll("span")) s.classList.toggle("on", s.dataset.r === tab);
    if (top === "sex") for (const f of ROWS.keys()) { const b = picked(f), r = b && b.parentNode; if (b) r.scrollTo({ left: b.offsetLeft - r.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: fresh ? "auto" : "smooth" }); }
    for (const b of $("k-tabs").children) { b.hidden = !fits(b.dataset.f); b.setAttribute("aria-pressed", b.dataset.f === top); if (b.dataset.f === top) $("k-tabs").scrollTo({ left: b.offsetLeft - ($("k-tabs").clientWidth - b.offsetWidth) / 2, behavior: "smooth" }); }
    $("k-send").textContent = sent && (sent.wait || sent.live) ? "yours in the game" : "put them in the game";
  }
  function go(f) { if (!fits(f)) return; tab = f; ui(); }
  const show = () => { const b = picked(tab); if (b) b.scrollIntoView({ block: "nearest", inline: "center" }); }, hop = d => { const a = [...ROWS.keys(), ...TABS.slice(1).map(q => q[0])].filter(fits); go(a[(a.indexOf(tab) + d + a.length) % a.length]); SFX.tick(); show(); }, step = d => { const a = order(tab); set(tab, a[(a.indexOf(cur(tab)) + d + a.length) % a.length]); show(); };
  function mix() {
    const r = n => Math.floor(Math.random() * n), some = (n, k) => Math.random() < k ? 1 + r(n - 1) : 0, L = LOOKS.LISTS, sex = "mf"[r(2)], who = L.body.map((b, i) => i).filter(i => L.body[i].sex === sex && !L.body[i].hidden);
    l = tidy({ body: who[r(who.length)], skin: r(L.skin.length), hair: some(L.hair.length, 0.6), dye: r(Math.random() < 0.8 ? 11 : L.dye.length), eyes: some(L.eyes.length, 0.35), hat: some(L.hat.length, 0.35), hatc: r(L.hatc.length), face: some(L.face.length, 0.25), shirt: r(L.shirt.length), pants: r(L.pants.length), top: some(L.top.length, 0.3), build: Math.random() < 0.65 ? 1 + r(4) : 5 + r(3), tall: Math.random() < 0.75 ? 1 + r(3) : 4 + r(2), bust: r(3), seat: r(3), race: 1 + r(6) }); l = tidy(l); if (Math.random() < 0.8) { const c = LOOKS.RACE[cur("race")]; l.skin = clamp(c.skin + r(3) - 1, 0, 9); l = tidy(l); } tab = "sex"; wear(p, LOOKS.read(LOOKS.code(l))); SFX.tick(); ui();
  }

  // while you're in here the address says /make, so if you copy it or share it, that's what people get (server/cards.js)
  const sign = (a, b) => { if (location.pathname === a) try { history.replaceState(null, "", b + location.search + location.hash); } catch (e) {} };
  function open() {
    if (on || PICK.up) return; on = true; SHAPE.want(); t = 0; spin = 0; near = 0; drag = null; was = PICK.empty(); l = { ...(PICK.own() || LOOKS.read(LOOKS.START)) }; p = stand(); wear(p, LOOKS.read(LOOKS.code(l))); tab = "sex"; drew = ""; box.hidden = false; form.hidden = true; $("k-pick").hidden = false; $("k-go").textContent = was.from === "title" ? "play as them" : "be them"; ui(); if (document.activeElement) document.activeElement.blur(); MAIN.pose(true); mine(); sign("/", "/make");
  }
  function close() { if (!on) return; on = false; sign("/make", "/"); MAIN.pose(false); const me = p; PICK.refill(was, q => q === me); p = null; box.hidden = true; }
  const keep = () => { SAVE.look = LOOKS.code(l); save(); };
  function done() { if (!awake()) return; const title = was.from === "title"; keep(); if (SAVE.me !== "mine") COUNT.picked("mine"); PICK.be("mine"); close(); if (title) MAIN.play(); }
  function frame(dt) { t += dt; const o = PICK.spot(); near += ((asks() || CLOSE.includes(tab) ? 1 : 0) - near) * Math.min(1, dt * 6); if (Math.abs(pad.rx) > 0.3) spin += pad.rx * dt * 3; Object.assign(p, { x: o.x, y: o.y, vx: 0, vy: 0, amp: 0, down: 0 }); p.a = Math.PI + spin + (drag ? 0 : Math.sin(t * 0.5) * 0.3); shoot(dt, p, near); }
  function key(c, e) {
    if (asks()) { if (/^(Escape|PadB|PadMenu)$/.test(c)) asking(false); return; } if (/^(Escape|KeyP|PadB|PadMenu)$/.test(c)) return close(); if (!awake()) return;
    if (/^(ArrowLeft|KeyA|PadLeft)$/.test(c)) step(-1); else if (/^(ArrowRight|KeyD|PadRight)$/.test(c)) step(1); else if (/^(ArrowUp|KeyW|PadUp)$/.test(c)) hop(-1); else if (/^(ArrowDown|KeyS|PadDown)$/.test(c)) hop(1); else if (c === "KeyR" || c === "PadY") mix();
    else if (/^(Enter|Space|PadA)$/.test(c) && !(e && e.code && box.contains(document.activeElement))) done();
  }

  // ---------------------------------------------------------------- sending one in
  const NO = { name: "that name won't work. one word, a first name or a handle, 2 to 20 letters.", lines: "one of those lines won't work. plain words only: no links, no @s, no phone numbers.", look: "something's off with how they look. change something and try again." };
  const secret = () => { if (!SAVE.folk || !/^[a-z0-9]{32}$/.test(SAVE.folk.key)) { const a = "abcdefghjkmnpqrstuvwxyz23456789"; SAVE.folk = { key: [...crypto.getRandomValues(new Uint8Array(32))].map(v => a[v % a.length]).join("") }; save(); } return SAVE.folk.key; };
  async function ask(method, body) { const r = await fetch("/folk/me", { method, body, cache: "no-store", headers: { "x-key": secret() }, signal: AbortSignal.timeout(12000) }), o = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error("folk " + r.status), { status: r.status, why: o.why }); return o; }
  const word = e => e.why && NO[e.why] || (e.status === 429 ? "that's a lot of tries. give it an hour." : e.status === 503 ? "the line's too long right now. try tomorrow." : "can't get through right now. check your internet and try again.");
  async function mine() { if (!SAVE.folk) return; try { sent = await ask("GET"); if (on) { ui(); state(); } } catch (e) {} }
  function state() { const q = sent || {}; $("k-out").hidden = !(q.wait || q.live); $("k-is").textContent = q.wait && q.live ? `${q.live.name} is in the game. the new version's waiting on ryan.` : q.live ? `${q.live.name} is in the game. go find them.` : q.wait ? `${q.wait.name} is waiting on ryan. sending again takes their place.` : q.no ? "ryan passed on that one. change something and try again if you want." : ""; $("k-put").textContent = q.wait || q.live ? "send this one instead" : "send it to ryan"; }
  const lines = () => [1, 2, 3].map(i => $("k-l" + i));
  function asking(y) { form.hidden = !y; $("k-pick").hidden = y; $("k-said").textContent = ""; if (!y) return ui(); keep(); const q = sent && (sent.wait || sent.live); if (q && !$("k-name").value) { $("k-name").value = q.name; lines().forEach((e, i) => { e.value = q.lines[i] || ""; }); } state(); form.scrollTop = 0; if (!touch.on) $("k-name").focus({ preventScroll: true }); }
  async function doing(b, w, f) { if (busy) return; busy = true; const s = b.textContent; b.textContent = w; $("k-said").textContent = ""; try { await f(); } catch (e) { if (!e.status) console.warn("make", e); b.textContent = s; $("k-said").textContent = word(e); } busy = false; }
  const put = () => { if (!$("k-name").value.trim()) { $("k-said").textContent = "they need a name."; return; } return doing($("k-put"), "sending", async () => { sent = await ask("POST", JSON.stringify({ look: LOOKS.code(l), name: $("k-name").value, lines: lines().map(e => e.value) })); state(); $("k-said").textContent = sent.wait ? "sent. ryan looks at every one. you can play as them right now." : "that's the one that's already in there."; }); };
  const out = () => doing($("k-out"), "taking them out", async () => { await ask("DELETE"); sent = null; state(); $("k-out").textContent = "take them out"; $("k-said").textContent = "gone. it can take a few minutes for everybody's game to notice."; });

  for (const [f, n] of TABS) { const b = document.createElement("button"); b.textContent = n; b.dataset.f = f; b.onclick = e => { e.stopPropagation(); b.blur(); if (awake()) { SFX.tick(); go(f); } }; $("k-tabs").append(b); }
  const tap = (id, f) => $(id).addEventListener("click", e => { e.stopPropagation(); e.preventDefault(); if (id !== "k-put") $(id).blur(); f(); }); tap("k-back", () => asks() ? asking(false) : close()); tap("k-mix", () => awake() && mix()); tap("k-go", done); tap("k-send", () => awake() && asking(true)); tap("k-put", put); tap("k-out", out); tap("k-no", () => asking(false));
  // the game's listening for keys too, so typing stays in the box. esc and enter still mean something
  form.addEventListener("keydown", e => { if (e.key === "Escape") return; e.stopPropagation(); if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); if (!e.repeat) put(); } }); form.addEventListener("submit", e => e.preventDefault());
  // drag the picture to turn them around
  box.addEventListener("pointerdown", e => { drag = e.target.closest("button, #k-box") ? null : { x: e.clientX, s: spin + Math.sin(t * 0.5) * 0.3 }; if (drag) spin = drag.s; }); box.addEventListener("pointermove", e => { if (drag) spin = drag.s + (e.clientX - drag.x) * 0.012; }); for (const k of ["pointerup", "pointercancel"]) box.addEventListener(k, () => { if (drag) { drag = null; spin -= Math.sin(t * 0.5) * 0.3; } });
  // boomont.com/make
  hooks.ready.push(() => { if (!/[?&]make\b/.test(location.search)) return; try { const u = new URL(location.href); u.searchParams.delete("make"); history.replaceState(null, "", u); } catch (e) {} const w = setInterval(() => { if (S.state === "title") { clearInterval(w); if (!DOOR.on) open(); } }, 100); });
  return { open, close, frame, key, shoot, stand, wear, set, go, get look() { return l && LOOKS.code(l); }, get on() { return on; } };
})();
