// people somebody made (make.js) and ryan said yes to, out walking around. they take the place of regular folks on the sidewalk, so they don't cost a phone anything.
// get close and they'll say one of their lines. the list comes off the server when you start and every ten minutes after. no server, no list, and it's the same town as ever.
"use strict";
const GUESTS = (() => {
  // a copy running on somebody's own machine only asks with ?guests in the address, same as the weather (sky.js)
  const OURS = /(^|\.)boomont\.com$|^boomont\..*workers\.dev$/.test(location.hostname) || /[?&]guests\b/.test(location.search), SHARE = 0.17, MOST = 5, OFTEN = 600; let list = [], t = 2, talk = 6, quick = 0, asking = false; const said = new Map();
  // it came off the internet, so it gets checked again. it only ever goes on the screen as plain text
  const good = q => q && typeof q.id === "string" && typeof q.name === "string" && q.name.length <= 20 && Array.isArray(q.lines) && LOOKS.read(q.look) ? { id: q.id, name: q.name, look: LOOKS.read(q.look), lines: q.lines.filter(s => typeof s === "string" && s.length <= 70).slice(0, 3) } : null;
  function take(l) { list = (Array.isArray(l) ? l : []).slice(0, 100).map(good).filter(Boolean); for (const p of people) if (p.guest && !list.some(q => q.id === p.guest.id)) { p.guest = null; p.tall = 1; p.mk = null; p.who = null; p.wear = null; } }      // ryan pulled that one
  async function get() { if (asking || !OURS) return; asking = true; try { const r = await fetch("/folk/live", { signal: AbortSignal.timeout(12000) }); if (r.status === 404) t = Infinity; if (r.ok) take(await r.json()); } catch (e) {} asking = false; }
  // npc.js, for every new person on the sidewalk. about one in six is somebody's, never the same one twice at once, and never more than five
  function cast(p) { if (!list.length || Math.random() > SHARE) return p; const here = new Set(people.filter(q => q.guest).map(q => q.guest.id)), l = list.filter(q => q.ok && !here.has(q.id)); if (!l.length || here.size >= MOST) return p; p.guest = pick(l); p.tall = 1; p.wide = 1; LOOKS.dress(p, p.guest.look); return p; }
  // some of what they've got on gets made on your phone. a little every frame, in the order they came, and nobody walks out half dressed
  function sew() { for (const q of list) if (LOOKS.BODY[q.look.body].sub) FOLK.want(q.look.who); const q = list.find(q => !q.ok && FOLK.find(q.look.who)); const P = q && FOLK.find(q.look.who); if (P && P.m) q.ok = CROP.ready(q.look) && PARTS.ready(q.look); }
  const line = (f, k = 1) => { const n = said.get(f.id) || 0; said.set(f.id, n + k); return f.lines[n % f.lines.length]; };
  hooks.step.push(dt => {
    sew();     if ((t -= dt) <= 0) { t = OFTEN; get(); } talk -= dt; if ((quick -= dt) > 0 || talk > 0 || !list.length) return; quick = 0.3; const S = GAME.S; if (S.stars || S.dead || S.busted || MISSIONS.cur || DEMO.on || STRESS.on || Math.hypot(car.vx, car.vy) > 9) return;
    let f = null, near = car === player ? 5 : 8; for (const p of people) if (p.guest && p.guest.lines.length && !p.loiter && !p.down && !p.hidden) { const d = Math.hypot(p.x - car.x, p.y - car.y); if (d < near) { near = d; f = p; } } if (!f) return;
    const n = said.get(f.guest.id) || 0, s = line(f.guest); if (HUD.chat(`${f.guest.name}: "${s}"`, 2 + s.length * 0.05)) talk = 14; else { said.set(f.guest.id, n); talk = 1; }
  });
  return { cast, line, sew, take, get, get list() { return list; } };
})();
