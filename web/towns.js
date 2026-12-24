// the towns around boomont. each one lives in its own folder, web/towns/<town>/, and gets added to the map before anything looks at it.
// town.json is written by hand, map.json comes out of tools/town.py. how to make one is in CONTRIBUTING.md.
// list.json says which ones are in the game. ?town=lumberton on the address loads one that isn't in there yet, commas for more than one, and starts you in the last one.
"use strict";
const TOWNS = (() => {
  const streets = {}, all = [];
  let start = null, note = "";      // where ?town= puts you, and what the screen says about it
  // map is boomont's, t is town.json, m is the town's map.json. the checks in tools/ call this too
  function add(map, id, t, m) {
    const N = map.names.length, C = map.ctrls.length;
    streets[id] = t.streets || {}; all.push({ id, box: m.box });
    for (const n of m.names) map.names.push(n + "@" + id);        // the @ keeps their main street from being our main street
    for (const r of m.roads) { if (r.n !== undefined) r.n += N; map.roads.push(r); }
    for (const s of m.signals) map.signals.push([s[0], s[1], s[2] + C]);
    for (const k of ["buildings", "water", "rivers", "areas", "rails", "ctrls", "stops", "crossings"]) for (const v of m[k]) map[k].push(v);
    const signs = (t.signs || []).map(([re, to]) => [new RegExp(re, "i"), to]);
    for (const p of m.pois) { const s = signs.find(([re]) => re.test(p.n || "")); if (s) p.as = s[1]; map.pois.push(p); }
    const B = map.bounds, b = m.bounds; map.bounds = [Math.min(B[0], b[0]), Math.min(B[1], b[1]), Math.max(B[2], b[2]), Math.max(B[3], b[3])];
    for (const z of t.zones || []) ZONES.push(z); ZONES.push([t.name, ...m.box]);
    if (typeof SPOTS !== "undefined") for (const p of t.places || []) SPOTS.SIGNS.push(p);
  }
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
  async function load(map) {
    const get = async f => { const r = await fetch("towns/" + f); if (!r.ok) throw new Error(f + " " + r.status); return r.json(); };
    let ids = []; try { ids = await get("list.json"); } catch (e) { console.warn("no towns", e); }
    const done = ids.slice(), asked = (new URLSearchParams(location.search).get("town") || "").toLowerCase().split(",").map(x => x.trim()).filter(x => /^[a-z0-9-]+$/.test(x));
    for (const x of asked) if (!ids.includes(x)) ids.push(x);
    const got = await Promise.all(ids.map(async id => { try { return [id, ...await Promise.all([get(id + "/town.json"), get(id + "/map.json")])]; } catch (e) { console.warn("skipped a town", e); return null; } }));
    for (const x of asked) { const g = got.find(g => g && g[0] === x); if (g) start = best(g[1], g[2]) || start; }
    for (const g of got) if (g) add(map, ...g);
    const lost = asked.filter(x => !got.some(g => g && g[0] === x)), early = got.filter(g => g && asked.includes(g[0]) && !done.includes(g[0])).map(g => g[1].name);
    note = lost.length ? `couldn't load ${lost.join(" or ")}. check the link` : early.length ? `${early.join(" and ")} preview. not in the game yet` : "";
  }
  return { add, load, streets, all, get start() { return start; }, get note() { return note; } };
})();
