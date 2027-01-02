// every line the town and the characters people made need a recording for: [file, voice id, words]. web/gripes.js, tools/voices/folks.json and the live list off the server.
// node tools/voices/jobs.js > jobs.json    add -- all for the ones that are already recorded too
const fs = require("fs"), path = require("path"), WEB = path.join(__dirname, "../../web"), F = require("./folks.json"), ALL = process.argv.includes("all");
global.window = {}; global.hooks = { step: [] }; require(path.join(WEB, "gripes.js")); const G = window.GRIPES;
const TOWN = { girl: "bianca", lady: "natasha", guy: "jon paul", pops: "jarnathan", blonde: "ivanna 2", bubba: "jay wayne", granny: "DLsHlh26Ugcm6ELvS0qi", gramps: "spuds", chica: "tatiana", dude: "DwwuoY7Uz8AP8zrY5TAo" };      // the two that are ids are ms. walker and sean
(async () => {
  const l = [], put = (f, v, t) => { if (ALL || !fs.existsSync(path.join(WEB, f))) l.push([f, F.voices[v] || v, t]); };
  for (const v in G.SAY) { G.SAY[v].forEach(([, t], i) => put(G.file(v, i), TOWN[v], t)); G.HIT[v].forEach((t, i) => put(G.file(v, "h" + (i + 1)), TOWN[v], t)); }
  for (const q of await (await fetch("https://play.boomont.com/folk/live")).json()) { if (!F.who[q.id]) { if (q.lines.length) console.error(`nobody reads for ${q.name} (${q.id}) yet`); continue; } for (const t of q.lines) { let s = F.fix[t] || t; for (const k in F.fix) if (/^M M M/.test(k)) s = s.replace(k, F.fix[k]); put(`voices/folks/${G.name(q.id, t)}.mp3`, F.who[q.id], s); } }
  console.log(JSON.stringify(l)); console.error(l.length + " lines, " + l.reduce((n, q) => n + q[2].length, 0) + " letters");
})();
