// the map the checks drive on: boomont, plus every town in web/towns/list.json, plus any you name with --town
const fs = require("fs"), path = require("path"), vm = require("vm");
module.exports = (web, box, args = process.argv) => {
  const read = f => JSON.parse(fs.readFileSync(path.join(web, f), "utf8")), map = read("map.json"), i = args.indexOf("--town");
  if (!fs.existsSync(path.join(web, "towns.js"))) return map;
  const ids = read("towns/list.json"); if (i > 0) for (const t of args[i + 1].split(",")) if (!ids.includes(t)) ids.push(t);
  vm.runInContext(fs.readFileSync(path.join(web, "towns.js"), "utf8"), box, { filename: "towns.js" });
  for (const id of ids) { box.__t = [map, id, read(`towns/${id}/town.json`), read(`towns/${id}/map.json`)]; vm.runInContext("TOWNS.add(...__t)", box); }
  if (ids.length) console.log("with", ids.join(", "));
  return map;
};
