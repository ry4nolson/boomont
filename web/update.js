// updates. changelog.md is the only version number there is: update 57 is a list with 57 lines on it.
// the game looks at the live copy every few minutes. if it's got more lines than the one you're playing, there's a button in the pause menu.
// money, missions and settings are always saved (SAVE in core.js). what a reload loses is where you are, so that gets packed up first and put back when you press start.
"use strict";
const UPDATE = (() => {
  const S = GAME.S, KEY = "gtb-back", EVERY = 300, FRESH = 30 * 60e3, OLDHAND = (() => { try { return !!localStorage.getItem("gtb-save"); } catch (e) { return false; } })();      // asked before the game saves anything, so this is whether you've ever played
  let mine = null, live = null, told = 0, looked = 0, asking = null, going = false, steed = null, late = false;      // late: you pressed start before the list got here

  // ---------------------------------------------------------------- the list
  // "## a day" and "- a thing" under it, newest on top. everything else in the file is for people
  function read(t) { const days = []; for (const l of t.split(/\r?\n/)) { if (l.startsWith("## ")) days.push({ day: l.slice(3).trim(), l: [] }); else if (l.startsWith("- ") && days.length) days[days.length - 1].l.push(l.slice(2).trim()); } const all = days.flatMap(d => d.l); return { days, all, n: all.length }; }
  async function get() { const r = await fetch("changelog.md", { cache: "no-cache", signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error("changelog.md " + r.status); const q = read(await r.text()); if (!q.n) throw new Error("changelog.md is empty"); return q; }
  const ready = () => !!(mine && live && live.n > mine.n), many = (n, w) => n === 1 ? "one new thing" : `${n} ${w}`;
  // true means it got an answer. one at a time
  function look() { looked = performance.now(); return asking = asking || get().then(q => { if (!mine) mine = q; live = q; ui(); if (late) seen(); return true; }, () => false).finally(() => { asking = null; }); }
  // a phone that was in your pocket finds out when you take it out
  const maybe = s => { if (!document.hidden && mine && performance.now() - looked > s * 1000) look(); };
  setInterval(() => { maybe(EVERY); if (ready() && told < live.n && S.state === "play" && !DEMO.on && !STRESS.on && !MAIN.busy()) { told = live.n; HUD.toast("there's an update. it's in the menu", 5); } }, 5000);
  document.addEventListener("visibilitychange", () => maybe(60));

  // ---------------------------------------------------------------- where you were
  const NUM = ["x", "y", "z", "a"], four = v => Object.fromEntries(NUM.map(k => [k, Math.round(v[k] * 100) / 100 || 0]));
  function pack() {
    const ride = car !== player ? car : S.last, v = ride && cars.includes(ride) && !ride.dead && !ride.away && !ride.sinking && !ride.gone && (ride === car || !ride.driver && Math.hypot(ride.x - player.x, ride.y - player.y) < 200) ? ride : null, guns = {};
    for (const g in S.guns) if (Number.isFinite(S.guns[g])) guns[g] = S.guns[g];      // fists are infinite, and json doesn't do infinite
    return { t: Date.now(), at: four(car), in: car !== player, pet: S.mount ? S.mount.n : "", v: v && { type: v.type, color: v.color, hp: v.hp, shine: v.shine || 0, ...four(v) }, hp: player.hp, armor: S.armor, fed: S.fed || 0, guns, gun: S.gun, sky: MAIN.sky(), job: MISSIONS.keep() };
  }
  function waiting() { try { const q = JSON.parse(localStorage.getItem(KEY)); return q && Date.now() - q.t < FRESH && NUM.every(k => Number.isFinite(q.at[k])) ? q : null; } catch (e) { return null; } }
  // the new version might've put a building where you were standing. then you're on the closest street
  const spot = (q, k) => { if (buildingAt(q.x, q.y) || inWater(q.x, q.y)) return snapToRoad(q.x, q.y, 300, k); return { ...q, z: groundAt(q.x, q.y, q.z + 0.5).z }; };
  // called once when you press start. says if it put you anywhere
  function resume() {
    const q = waiting(); try { localStorage.removeItem(KEY); } catch (e) {} if (!q) return false;      // gone before anything's tried, so a bad one can't get you twice
    try {
      if (car !== player) GAME.leave(true); let v = null;
      if (q.v && VEH[q.v.type]) {
        const kept = GAME.KEPT.some(k => k[0] === q.v.type); v = kept && cars.find(c => c.type === q.v.type && !c.away); if (!v) { v = makeVehicle(q.v.type, 0, 0, 0, { lock: 0, color: q.v.color, ...(kept ? { keep: 1 } : {}) }); cars.push(v); }
        const p = spot(q.v, 7); for (let i = cars.length - 1; i >= 0; i--) if (cars[i] !== v && !cars[i].keep && !cars[i].away && Math.hypot(cars[i].x - p.x, cars[i].y - p.y) < 7) cars.splice(i, 1);
        Object.assign(v, { x: p.x, y: p.y, z: p.z, a: p.a, hp: clamp(q.v.hp, 1, v.spec.hp), parked: null }); if (q.v.shine > 0) { v.shine = q.v.shine; v.boost = 1.18; } S.last = v;
      }
      const p = q.in && v ? v : spot(q.at, 7); Object.assign(player, { x: p.x, y: p.y, z: p.z, a: p.a, vx: 0, vy: 0, hp: clamp(q.hp, 1, 100) }); S.lastSafe = [p.x, p.y, p.z];
      if (q.in && v) { v.mission = 1; GAME.enterNow(v); v.mission = 0; }      // it's already yours. getting back in a cop car isn't stealing it again
      else if (q.pet) steed = { n: q.pet, x: p.x, y: p.y, till: 20 };
      S.armor = clamp(q.armor || 0, 0, 100); S.fed = q.fed || 0; for (const g in q.guns) if (GUNS[g] && q.guns[g] > 0) S.guns[g] = q.guns[g]; if (S.guns[q.gun]) S.gun = q.gun; MAIN.sky(q.sky); MISSIONS.bring(q.job);
      return true;
    } catch (e) { console.error(e); return false; }
  }

  // maloo and moon show up a few seconds after the title does. you're back on as soon as they're here, unless you've wandered off
  hooks.step.push(dt => {
    if (!steed) return; const b = CREW.pets.find(o => o.n === steed.n && !o.away); if ((steed.till -= dt) < 0 || car !== player || S.mount || Math.hypot(player.x - steed.x, player.y - steed.y) > 8) { steed = null; return; }
    if (b) { Object.assign(b, { x: player.x, y: player.y, z: player.z, a: player.a, hidden: 0 }); steed = null; CREW.on(b); }
  });

  // ---------------------------------------------------------------- getting it
  async function go() {
    if (going) return; const title = S.state === "title", no = title ? "" : MAIN.busy(); if (no) { MAIN.pause(false); return HUD.toast(no); }
    going = true; ui(); const ok = await look(); going = false;      // no signal means a reload that never comes back, so ask first
    if (!ok) { for (const b of [$("b-update"), $("n-get")]) b.textContent = "can't get to it. try again in a minute"; return; }
    keep(); location.reload();
  }
  // nothing to pack on the title. if there's one waiting from the last update, it waits a little longer
  function keep() { try { const q = S.state === "title" || S.state === "load" ? waiting() : pack(); if (q) localStorage.setItem(KEY, JSON.stringify({ ...q, t: Date.now() })); } catch (e) { console.error(e); } save(); }

  // ---------------------------------------------------------------- what it looks like
  function list(box, l, most = 1e9) { box.replaceChildren(...l.slice(0, most).map(t => { const e = document.createElement("li"); e.textContent = t; return e; })); }
  function ui() {
    const on = ready(), n = on ? live.n - mine.n : 0; for (const k of ["b-update", "n-get"]) { $(k).hidden = !on; $(k).textContent = going ? "getting it" : k === "n-get" ? "there's an update. get it" : `update: ${many(n, "new things")}`; }
    $("b-log").textContent = "what's new"; $("ver").textContent = mine ? `update ${mine.n}. ` : ""; news();
  }
  // on the title: what went in since you last played. nothing, if you've never been here
  const since = () => !mine ? 0 : SAVE.seen > 0 ? clamp(mine.n - SAVE.seen, 0, mine.n) : OLDHAND ? Math.min(4, mine.n) : 0;
  function news() { const n = since(), most = innerWidth < 640 ? 2 : innerHeight < 560 ? 3 : 5; $("news").hidden = !n; if (!n) return; list($("n-list"), mine.all.slice(0, n), most); $("n-all").textContent = n > most ? `and ${n - most} more` : "everything so far"; }
  addEventListener("resize", news);
  const log = $("log"); let from = null;
  function open() {
    if (!mine) { look(); $("b-log").textContent = "can't get the list right now"; return; } const l = ready() ? live : mine, box = $("log-l"); let k = ready() ? l.n - mine.n : 0; box.textContent = ""; $("log-t").textContent = k ? `you're on update ${mine.n}. the ones in orange come with ${l.n}.` : `you're on update ${mine.n}, the newest one.`;
    for (const d of l.days) { const h = document.createElement("h3"), u = document.createElement("ul"); h.textContent = d.day; list(u, d.l); for (const e of u.children) if (k-- > 0) e.className = "new"; box.append(h, u); }
    from = document.activeElement; log.hidden = false; log.scrollTop = 0; log.focus({ preventScroll: true });
  }
  function close() { if (log.hidden) return; log.hidden = true; if (from && from.offsetParent) from.focus({ preventScroll: true }); }
  // while it's up it gets every button. up and down read, anything that means back closes it
  function key(c) { const s = /^(PadUp|KeyW)$/.test(c) ? -1 : /^(PadDown|KeyS)$/.test(c) ? 1 : 0; if (s) log.scrollBy(0, s * 120); else if (c === "ArrowUp" || c === "ArrowDown") log.scrollBy(0, c === "ArrowUp" ? -120 : 120); else if (/^(Escape|KeyP|PadA|PadB|PadMenu)$/.test(c)) close(); }
  const tap = (id, f) => $(id).addEventListener("click", e => { e.stopPropagation(); f(); });      // the whole title screen is a start button. these aren't
  tap("n-all", open); tap("n-get", go); tap("b-log", open); tap("b-update", go); tap("log-x", close);
  // you pressed start, so you've seen it
  function seen() { late = !mine; if (mine && SAVE.seen !== mine.n) { SAVE.seen = mine.n; save(); } $("news").hidden = true; }
  hooks.ready.push(() => { if (waiting()) $("go").textContent = matchMedia("(pointer: coarse)").matches ? "updated. tap to keep going" : "updated. press anything to keep going"; });
  return { get spot() { const q = waiting(); return q && [q.at.x, q.at.y]; }, look, maybe, resume, seen, key, go, keep, pack, get open() { return !log.hidden; }, get ready() { return ready(); }, get mine() { return mine; }, get waiting() { return !!waiting(); } };
})();
