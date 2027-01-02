// the towns around boomont. each one lives in its own folder, web/towns/<town>/, and only gets loaded when you're close to it.
// town.json is written by hand, map.json and near.json come out of tools/town.py. how to make one is in CONTRIBUTING.md.
// list.json says which ones are in the game. ?town=lumberton on the address loads one that isn't in there yet, commas for more than one, and starts you in the last one.
// a town never goes into MAP, that's boomont and only boomont. it's got its own roads, buildings, signals and so on in the same shape, and everybody who builds something out of
// a map does it for a town too (hooks.arrive) and puts it all back when you leave (hooks.leave)
"use strict";
const TOWNS = (() => {
  // FIT.come and FIT.go: 2000 and 2700, less on a phone that's short on room. how close you get before it's loaded, and how far off you are when it's let go. meters from its edge. the gap's there so you can't sit on the line and load it over and over
  const streets = {}, all = [], here = new Map();      // every town there is, and the ones that are standing
  let start = null, note = "";      // where ?town= puts you, and what the screen says about it
  const get = async f => { return (await LOAD.get("towns/" + f)).json(); };

  // what the game knows about a town that isn't loaded: where it is, what it's called, and what roads it hooks on to
  function know(id, t, near) {
    const w = { id, t, near, k: all.length, N: -1, C: 0, busy: null, wait: 0 }; all.push(w); streets[id] = t.streets || {};
    for (const z of t.zones || []) ZONES.push(z); ZONES.push([t.name, ...near.box]);
    for (const h of t.hooks || []) for (const q of [h.p[0], h.p[h.p.length - 1]]) if (q[0] !== "town") HOLD.add(q[0] + "," + q[1]);
    for (const q of near.ties || []) HOLD.add(q[0] + "," + q[1]);      // and every corner their streets already have on a road that's here
    return w;
  }
  // a town's map.json in the same shape as MAP, with its numbers moved up so they don't land on boomont's. street names and lights keep their numbers after it's gone, they're tiny
  function make(w, m) {
    if (w.N < 0) { w.N = MAP.names.length; w.C = MAP.ctrls.length; for (const n of m.names) MAP.names.push(n + "@" + w.id); MAP.ctrls.push(...m.ctrls); }      // the @ keeps their main street from being our main street
    for (const r of m.roads) if (r.n !== undefined) r.n += w.N; const signs = (w.t.signs || []).map(([re, to]) => [new RegExp(re, "i"), to]); for (const p of m.pois) { const s = signs.find(([re]) => re.test(p.n || "")); if (s) p.as = s[1]; }
    return { id: w.id, first: 1e5 * (w.k + 1), bounds: m.bounds, box: m.box, signs: w.t.places || [], tamales: w.t.tamales || [], towers: w.t.towers || [], signals: m.signals.map(s => [s[0], s[1], s[2] + w.C]), ...Object.fromEntries(["roads", "buildings", "water", "rivers", "areas", "rails", "stops", "crossings", "pois"].map(k => [k, m[k]])) };
  }
  // all of it, a piece at a time
  function* arrive(w, m) { const T = make(w, m); if (typeof BUMS !== "undefined") BUMS.build(T); yield; yield* settle(T); for (const f of hooks.arrive) { yield; const g = f(T); if (g && g.next) yield* g; } here.set(w.id, T); }
  function leave(w) { const T = here.get(w.id); if (!T) return; here.delete(w.id); unsettle(T); for (const f of hooks.leave) f(T); }
  const far = (w, x, y) => { const [x0, y0, x1, y1] = w.near.bounds; return Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1)); };

  // ---------------------------------------------------------------- coming and going
  let job = null, line = Promise.resolve(), lookT = 0;      // one town at a time
  function load1(w) {
    if (here.has(w.id)) return Promise.resolve(); if (w.busy) return w.busy;
    return w.busy = line = line.catch(() => {}).then(() => w.first || get(w.id + "/map.json")).then(m => { w.first = null; return new Promise((ok, no) => { job = { w, g: arrive(w, m), ok, no }; }); }).then(() => { w.busy = null; }, e => { w.busy = null; w.wait = performance.now() + 15000; console.warn("couldn't load " + w.id, e); });
  }
  // wait means come back next frame. asking again right away used up all its patience in one go
  function work(ms) { const t = performance.now(); while (job) { const j = job; try { const r = j.g.next(); if (r.done) { job = null; j.ok(); } else if (r.value === "wait" && !hurry) break; } catch (e) { job = null; j.no(e); } if (performance.now() - t > ms) break; } }
  hooks.frame.push(() => {      // a few milliseconds a frame, more if you're about to run out of road
    if (job) return work(hurry ? 200 : far(job.w, car.x, car.y) < 900 || WORLD.ahead ? 12 : 3); const now = performance.now(); if (now < lookT) return; lookT = now + 500;
    for (const w of all) { const d = Math.min(far(w, car.x, car.y), far(w, camX, camY), WORLD.ahead ? far(w, ...WORLD.ahead[0]) : 1e9); if (d < FIT.come) { if (!here.has(w.id) && !w.busy && now > w.wait) load1(w); } else if (d > FIT.go && here.has(w.id) && !hurry) leave(w); }
  });
  // for getting put somewhere all at once. gets whatever's around there up first, or says there's nothing to wait for
  let hurry = 0;
  function bring(x, y) { const l = all.filter(w => !here.has(w.id) && far(w, x, y) < 400 && performance.now() > w.wait); if (!l.length) return null; hurry++; return Promise.all(l.map(load1)).finally(() => hurry--); }

  // the best looking spot on the biggest road in town: the one with the most buildings in front of you. in the right lane, going the right way
  function best(t, m) {
    const at = m.buildings.map(b => { let x = 0, y = 0; for (let i = 0; i < b.p.length; i += 2) { x += b.p[i]; y += b.p[i + 1]; } return [x * 2 / b.p.length, y * 2 / b.p.length]; });
    const [x0, y0, x1, y1] = m.box, roads = m.roads.filter(r => r.c >= 2 && r.c <= 6), big = Math.min(...roads.map(r => r.c)); let top = null;
    for (const r of roads) if (r.c === big) for (let i = 0; i + 3 < r.p.length; i += 2) for (const way of r.o ? [1] : [1, -1]) {
      const [ax, ay, bx, by] = r.p.slice(i, i + 4), d = Math.hypot(bx - ax, by - ay) || 1, dx = (bx - ax) / d * way, dy = (by - ay) / d * way, x = (ax + bx) / 2, y = (ay + by) / 2;
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      let n = 0; for (const [u, v] of at) { const f = (u - x) * dx + (v - y) * dy, s = Math.abs((v - y) * dx - (u - x) * dy); if (f > 10 && f < 220 && s < 90) n++; }
      const lane = r.o ? 0 : r.w / 4; if (!top || n > top.n) top = { n, x: x - dy * lane, y: y + dx * lane, a: Math.atan2(dx, -dy), name: t.name };
    }
    return top;
  }
  // before the map's ready: who's out there, and how big the world is with all of them in it
  async function load(map) {
    let ids = []; try { ids = await get("list.json"); } catch (e) { console.warn("no towns", e); }
    const done = ids.slice(), asked = (new URLSearchParams(location.search).get("town") || "").toLowerCase().split(",").map(x => x.trim()).filter(x => /^[a-z0-9-]+$/.test(x));
    for (const x of asked) if (!ids.includes(x)) ids.push(x);
    const got = await Promise.all(ids.map(async id => { try { return [id, ...await Promise.all([get(id + "/town.json"), get(id + "/near.json"), asked.includes(id) ? get(id + "/map.json") : null])]; } catch (e) { console.warn("skipped a town", e); return null; } }));
    for (const g of got) if (g) { const [id, t, near, m] = g, w = know(id, t, near), B = map.bounds, b = near.bounds; w.first = m; map.bounds = [Math.min(B[0], b[0]), Math.min(B[1], b[1]), Math.max(B[2], b[2]), Math.max(B[3], b[3])]; }
    for (const x of asked) { const g = got.find(g => g && g[0] === x); if (g) start = best(g[1], g[3]) || start; }
    const lost = asked.filter(x => !got.some(g => g && g[0] === x)), early = got.filter(g => g && asked.includes(g[0]) && !done.includes(g[0])).map(g => g[1].name);
    note = lost.length ? `couldn't load ${lost.join(" or ")}. check the link` : early.length ? `${early.join(" and ")} preview. not in the game yet` : "";
  }
  // once boomont's up, still on the loading screen: anything you asked for, and anything around the spots you might start at
  async function first(spots) { const l = all.filter(w => w.first || spots.some(([x, y]) => far(w, x, y) < FIT.come)); for (const w of l) { const p = load1(w); let on = true; p.finally(() => on = false); while (on) { work(1e4); await new Promise(r => setTimeout(r, 0)); } } }
  // the game's stopped while the map's open, and so is everything in `hooks.frame`. so main.js calls this, or a town you picked on the map never shows up
  const wait = () => { if (job && hurry) work(100); };
  // is everything around there up? one that wouldn't download doesn't count
  const there = (x, y) => all.every(w => here.has(w.id) || far(w, x, y) > 400 || performance.now() < w.wait);
  return { there, know, make, arrive, load, first, bring, wait, streets, all, here, get start() { return start; }, get note() { return note; } };
})();
