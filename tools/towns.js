// the map the checks drive on: boomont, plus every town in web/towns/list.json, plus any you name with --town
const fs = require("fs"), path = require("path"), vm = require("vm");
module.exports = (web, box, args = process.argv) => {
  const read = f => JSON.parse(fs.readFileSync(path.join(web, f), "utf8")), map = read("map.json"), i = args.indexOf("--town");
  if (fs.existsSync(path.join(web, "trains.js"))) { if (!vm.runInContext("typeof TRAINS === 'object'", box)) vm.runInContext(fs.readFileSync(path.join(web, "trains.js"), "utf8"), box, { filename: "trains.js" }); box.__tr = map; vm.runInContext("TRAINS.build(__tr)", box); }      // the tracks go in before anything else, same as the game
  if (!fs.existsSync(path.join(web, "towns.js"))) return map;
  const ids = read("towns/list.json"); if (i > 0) for (const t of args[i + 1].split(",")) if (!ids.includes(t)) ids.push(t);
  vm.runInContext(fs.readFileSync(path.join(web, "towns.js"), "utf8"), box, { filename: "towns.js" });
  // hooked on to boomont the way the game does it, and then all of it's one map, so the checks go down every road there is
  box.__t = ids.map(id => [id, read(`towns/${id}/town.json`), read(`towns/${id}/near.json`), read(`towns/${id}/map.json`)]);
  if (ids.length) vm.runInContext(`{ const list = __t.map(([id, t, near, m]) => [TOWNS.know(id, t, near), m]), boomont = prepare;
    prepare = map => { boomont(map); for (const [w, m] of list) { const T = TOWNS.make(w, m); for (const _ of settle(T)); for (const k of ["roads", "buildings", "water", "rivers", "areas", "rails", "signals", "stops", "crossings", "pois"]) MAP[k].push(...T[k]); } }; }`, box);
  if (ids.length) console.log("with", ids.join(", "));
  return map;
};
