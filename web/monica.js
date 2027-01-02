// monica's radio. what gets said is in web/lines.js, this is when and how. she's on the scanner station all the time, in a car or on foot (you carry one, it's on if that's what your radio's on), and on
// every radio in town when you're being chased. the voices are recordings in web/voices, made by tools/voices.js.
"use strict";
const MONICA = (() => {
  const { M, C, CALLS, NIGHT, RAIN, FAST, WRECK, CHASE, LOST, GOT, DOWN, SON } = LINES;
  let q = [], wait = 6, gap = 0, stars = 0, fastT = 0, cool = 0, hit = 0, was = false, deck = [], talking = false, calm = 0; const his = new Set(Object.values(SON).flat(2)), any = l => l[Math.random() * l.length | 0];
  const next = () => { if (!deck.length) deck = CALLS.map((c, i) => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map(v => v[1]); return deck.pop(); };
  const clean = n => streetName(n, "short");
  // the line in pieces, one for each recording
  function fill(t) {
    if (!t.includes("{")) return [t]; const n = nearestRoad(car.x, car.y, 60, true), st = n ? clean(MAP.names[n.s.r.n]) : LINES.LOSTST;
    const a = Math.atan2(car.vx, -car.vy), [lo, hi] = LINES.MPH, is = { st, road: any(LINES.roads.get(t) || [st]), way: LINES.WAYS[Math.round(a / (Math.PI / 2) + 4) % 4], car: car === player ? LINES.foot : LINES.a(car.spec.name), mph: clamp(Math.round(Math.hypot(car.vx, car.vy) * MPS2MPH / 10) * 10, lo, hi) };
    return t.split("|").filter(p => !clips || !p.includes("{st}") || clips[`${M}: on ${st}.`]).map(p => p.trim().replace(/\{(\w+)\}/g, (_, k) => is[k]));
  }
  // no recording for it, and you still get the captions
  let clips = null, turn = 0, more = {}, asks = []; const load = () => GAME.S.state === "load" ? setTimeout(load, 300) : fetch("voices/list.json").then(r => r.ok ? r.json() : null).then(l => { clips = l && Object.assign(l, more); }, () => {}); load();      // nobody needs it before the title's up
  // holidays.js and showtalk.js show up later with more recordings, and something to ask before the regular calls
  const learn = (l, f) => { Object.assign(more, l); asks.push(f); if (clips) Object.assign(clips, l); }, pick = () => { for (const f of asks) { const c = f(); if (c) return c; } return null; };
  function speak(who, parts) {
    const files = clips && SFX.on ? parts.map(p => clips[`${who}: ${p}`]) : [null], me = ++turn; if (!files.every(Boolean)) return; talking = true;
    SFX.speak(files.map(f => "voices/" + f), who === C).then(d => { if (me !== turn) return; talking = false; if (d) { gap = d + (q.length ? 0.4 : 1.4); HUD.scanTime(d); } });
  }
  function hush() { if (q.some(l => his.has(l))) calm = 0; q = []; gap = 0; talking = false; turn++; if (!window.SPOKEN?.on) SFX.quiet(); HUD.scan(null); }
  const say = (call, now) => { if (now) hush(); q.push(...call); };
  // is that her son? only if you're him or nobody in particular, about one call in five, more in a car she knows, and then she lets it go for a while. if a new call cuts her off first it doesn't count
  const son = k => { const rod = car.type === "ratrod"; if (calm > 0 || SAVE.me && SAVE.me !== "ryan" || Math.random() > (rod ? 0.35 : 0.2)) return []; calm = 300; return any(rod && (k === "fast" || k === "chase") ? SON.car : SON[k]); };
  function step(dt) {
    const S = GAME.S, foot = car === player, on = SFX.scanner && !S.dead && !env.cine; cool -= dt; calm -= dt; hit = Math.max(0, hit - dt);
    // chases go out to everybody
    if (S.stars !== stars && !S.dead && !S.busted) { const up = S.stars > stars; if (up) say([...any(CHASE[Math.min(5, S.stars)]), ...son(S.stars > 3 ? "hot" : "chase")], true); else if (!S.stars && !S.dead && !S.busted) say([...any(LOST), ...son("lost")], true); stars = S.stars; wait = 14; }
    if (was && !on && !stars && !q.fromChase && !S.dead && !S.busted && cool < 0) hush(); if (on && !was) wait = Math.min(wait, 2.5); was = on;
    if (on && !stars) {
      const sp = Math.hypot(car.vx, car.vy); fastT = !foot && sp > 42 ? fastT + dt : 0; if (cool < 0 && !q.length && gap <= 0) { if (hit && !foot) { cool = 75; hit = 0; say([...any(WRECK), ...son("wreck")]); wait = 16; } else if (fastT > 3) { cool = 60; say([...any(FAST), ...son("fast")]); wait = 16; } }
      if (!q.length && gap <= 0 && (wait -= dt) < 0) { wait = 9 + Math.random() * 12; say(pick() || (env.rain > 0.5 && Math.random() < 0.35 ? any(RAIN) : (env.hour > 21 || env.hour < 5) && Math.random() < 0.2 ? any(NIGHT) : next())); }
    }
    if (gap > 0) { gap -= dt; if (talking && gap < 0.6) gap = 0.6; if (gap <= 0) HUD.scan(null); }
    if (gap <= 0 && q.length && !window.SPOKEN?.on) { const [who, raw] = q.shift(), parts = fill(raw), t = parts.join(" "); gap = 1.5 + t.length * 0.055; HUD.scan(who, t, gap - 0.6); SFX.squelch(); speak(who, parts); }
  }
  hooks.step.push(step); GAME.on.crash.push(n => { if (n > 13) hit = 4; }); GAME.on.death.push(how => { cool = 8; stars = 0; say(how === "busted" ? [...any(GOT), ...son("got")] : any(DOWN), true); });
  return { say, hush, learn, CALLS, son, get queue() { return q; }, get busy() { return q.length > 0 || gap > 0; }, get talking() { return talking; } };
})();
