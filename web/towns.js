// the towns around boomont. each one lives in its own folder, web/towns/<town>/, and gets added to the map before anything looks at it.
// town.json is written by hand, map.json comes out of tools/town.py. how to make one is in CONTRIBUTING.md.
// list.json says which ones are in the game. ?town=lumberton on the address loads one that isn't in there yet, commas for more than one.
"use strict";
const TOWNS = (() => {
  const streets = {}, all = [];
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
  async function load(map) {
    const get = async f => { const r = await fetch("towns/" + f); if (!r.ok) throw new Error(f + " " + r.status); return r.json(); };
    let ids = []; try { ids = await get("list.json"); } catch (e) { console.warn("no towns", e); }
    for (const x of (new URLSearchParams(location.search).get("town") || "").split(",")) if (/^[a-z0-9-]+$/.test(x) && !ids.includes(x)) ids.push(x);
    const got = await Promise.all(ids.map(async id => { try { return [id, ...await Promise.all([get(id + "/town.json"), get(id + "/map.json")])]; } catch (e) { console.warn("skipped a town", e); return null; } }));
    for (const g of got) if (g) add(map, ...g);
  }
  return { add, load, streets, all };
})();
