// records everything said on the 911 radio with elevenlabs and puts it in web/voices. the game only ever plays the files, it never talks to elevenlabs.
// node tools/voices.js                    what's missing and how many characters it'd cost. free, no key needed
// node tools/voices.js --go               record what's missing. it spends real credits, and only redoes a line if the words, the acting or the voice changed
//   --only monica                         just one person. add --match "gator" for just some lines
//   --test folder                         put the takes in a folder to listen to, and leave the game alone
//   --skip "monica: on "                leave some lines out
//   --spend 5000                      stop after about this many credits, going by what elevenlabs reports, which has run low. street names go last
//   --voice id                            try somebody else for --only, to hear them read the real lines. only with --test
//   --takes 3                             a few reads of each, for picking. only with --test
//   --keep folder/name.mp3                use that take in the game
// node tools/voices.js --find "southern woman"      look through the voice library for ids to put in tools/voices/cast.json
// what gets said is web/lines.js, how it's read is tools/voices/acting.txt, who reads it is tools/voices/cast.json.
// "sung" in cast.json is a real person's own recording. this never makes, changes or deletes those.
// needs: ffmpeg, and ELEVENLABS_API_KEY in your shell. never put the key in a file in here. behind a proxy, NODE_USE_ENV_PROXY=1.
const fs = require("fs"), path = require("path"), vm = require("vm"), { createHash } = require("crypto"), { execFileSync } = require("child_process");
const WEB = path.join(__dirname, "../web"), OUT = path.join(WEB, "voices"), LIST = path.join(OUT, "list.json"), RAW = path.join(__dirname, "../data/raw/voices"), API = "https://api.elevenlabs.io";
const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i < 0 ? d : process.argv[i + 1]; }, has = n => process.argv.includes("--" + n), read = f => fs.readFileSync(path.join(WEB, f), "utf8"), die = m => { console.error(m); process.exit(1); };
const CAST = JSON.parse(fs.readFileSync(path.join(__dirname, "voices/cast.json"), "utf8")), KEY = process.env.ELEVENLABS_API_KEY || ""; if (arg("voice")) { if (!has("test") || !arg("only")) die("--voice only goes with --test and --only"); Object.assign(CAST.voices[arg("only")], { id: arg("voice"), lead: "" }); }

// ---------------------------------------------------------------- everything that can get said
const box = vm.createContext({ TOWNS: { streets: {} } }); vm.runInContext(read("lines.js") + read("names.js") + read("streets.js") + ";this.LINES = LINES; this.streetName = streetName;", box); const { LINES, streetName } = box, M = LINES.M;
const map = JSON.parse(read("map.json")), cars = [...read("models.js").matchAll(/\bname: "([^"]+)", len/g)].map(m => m[1]), far = {}; for (const r of map.roads) if (r.n !== undefined) { const n = streetName(map.names[r.n], "short"); for (let i = 2; i < r.p.length; i += 2) far[n] = (far[n] || 0) + Math.hypot(r.p[i] - r.p[i - 2], r.p[i + 1] - r.p[i - 1]); } const streets = Object.keys(far).sort((a, b) => far[b] - far[a]); if (cars.length < 10) die("couldn't find the car names in web/models.js");
const VALUES = { st: [LINES.LOSTST, ...streets], car: [LINES.foot, ...cars.map(LINES.a)], way: LINES.WAYS, mph: [] }; for (let v = LINES.MPH[0]; v <= LINES.MPH[1]; v += 10) VALUES.mph.push(v);
// same words? caps, commas, [directions] and numbers written out don't count
const NUM = { "nine one one": "911", "ten-four": "10-4", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", twelve: "12" }, plain = t => { t = t.replace(/\[[^\]]*\]/g, " ").toLowerCase(); for (const k in NUM) t = t.replace(new RegExp(`\\b${k}\\b`, "g"), NUM[k]); return t.replace(/[^a-z0-9{}']+/g, " ").trim(); };
const acting = new Map(fs.readFileSync(path.join(__dirname, "voices/acting.txt"), "utf8").split("\n").filter(l => l.trim() && l[0] !== "#").map(l => [plain(l), l.trim()])), used = new Set();
// spelled how it sounds. a street all by itself has to be said like you're reading it off a sign
const sound = t => t.replace(/\bi-10\b/gi, "I-10").replace(/\bus 69\b/i, "U.S. sixty-nine").replace(/\bfm 364\b/i, "F.M. three sixty-four").replace(/\bmlk\b/i, "M.L.K.").replace(/\bk c so-so\b/i, "K.C. so-so").replace(/\bpd\b/i, "P.D.").replace(/\bv8\b/i, "V8").replace(/\bgt\b/i, "G.T.").replace(/\b4x4\b/, "four by four").replace(/\b1500\b/, "fifteen hundred").replace(/\bf409\b/, "F four oh nine").replace(/\b409\b/, "four oh nine").replace(/\b1800\b/, "eighteen hundred").replace(/\b(idea|jumper) (6|8)00\b/, (_, n, d) => `${n} ${d === "6" ? "six" : "eight"} hundred`).replace(/\bnoodle 50\b/, "noodle fifty").replace(/\bstart 212\b/, "start two twelve")
  .replace(/^90 to nothin$/, "ninety to nothin'").replace(/^hang 10th$/, "hang tenth").replace(/^23rd and me$/, "twenty-third and me").replace(/^9th inning$/, "ninth inning").replace(/^kief$/, "keef").replace(/^llano$/, "lanno").replace(/^waldon't$/, "wall-don't").replace(/^san ja-stinko$/, "san juh-stinko");
// some things are letters, never a word, in every line and every name (ryan asked, hoa)
const letters = t => t.replace(/\bhoa\b/gi, "H.O.A.");
const say = new Map(), fill = (t, k, v) => t.split(`{${k}}`).join(v);
for (const [who, line] of LINES.all) for (const piece of line.split("|").map(p => p.trim())) {
  if (CAST.sung[`${who}: ${piece}`]) continue; const k = plain(piece), how = acting.get(k) || piece; used.add(k); let l = [[piece, how]];
  for (const slot of ["st", "car", "way", "mph", "road"]) if (piece.includes(`{${slot}}`)) l = l.flatMap(([p, h]) => (slot === "road" ? LINES.roads.get(line) : VALUES[slot]).map(v => [fill(p, slot, v), fill(h, slot, sound(String(v)))]));
  const as = who === LINES.C ? CAST.callers[piece] : who; if (!CAST.voices[as]) die(`nobody's cast for ${who}: ${piece}`);
  for (const [p, h] of l) say.set(`${who}: ${p}`, { as, how: `${CAST.voices[as].lead || ""} ${letters(h[0].toUpperCase() + h.slice(1))}`.trim(), piece });
}
for (const l of acting.values()) if (/\[[^\]]*(whisper|soft|quiet|hush|gentl|tender|sooth|breath)/i.test(l)) die(`that comes out as whispering, and nobody can hear it over the car:\n  ${l}`);
for (const [k, l] of acting) if (!used.has(k)) die(`this line in tools/voices/acting.txt doesn't match anything in web/lines.js:\n  ${l}`);
// street and car names keep the settings they were recorded with. everything else gets the steadier ones
const how = s => /\{(st|car|way)\}/.test(s.piece) ? CAST.settings : CAST.talk;
const file = s => createHash("sha1").update(JSON.stringify([CAST.model, how(s), CAST.voices[s.as].id, s.how])).digest("hex").slice(0, 10) + ".mp3";

// ---------------------------------------------------------------- elevenlabs
async function ask(url, body) {
  for (let i = 0; ; i++) {
    const r = await fetch(API + url, { method: body ? "POST" : "GET", headers: { "xi-api-key": KEY, "content-type": "application/json" }, body: body && JSON.stringify(body) }); if (r.ok) return r;
    if ((r.status === 429 || r.status >= 500) && i < 5) { await new Promise(f => setTimeout(f, 1500 * 2 ** i)); continue; } throw new Error(`elevenlabs said ${r.status}: ${(await r.text()).slice(0, 300)}`);
  }
}
async function record(s, to, seed) { const r = await ask(`/v1/text-to-speech/${CAST.voices[s.as].id}?output_format=mp3_44100_128`, { text: s.how, model_id: CAST.model, voice_settings: how(s), ...seed ? { seed } : {} }); fs.writeFileSync(to, Buffer.from(await r.arrayBuffer())); return +r.headers.get("character-cost") || 0; }
// dead air off both ends, everybody the same loudness, small enough for a phone
const pack = (from, to) => { const cut = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03"; execFileSync("ffmpeg", ["-v", "error", "-y", "-i", from, "-af", `${cut},areverse,${cut},areverse,loudnorm=I=-17:TP=-2:LRA=9`, "-ac", "1", "-ar", "24000", "-b:a", "48k", "-map_metadata", "-1", to]); };

(async () => {
  if (has("find")) { const r = await (await ask(`/v1/shared-voices?page_size=30&language=en&search=${encodeURIComponent(arg("find"))}`)).json(); for (const v of r.voices) console.log(`${v.voice_id}  ${v.name}  (${[v.gender, v.age, v.accent, v.descriptive].filter(Boolean).join(", ")})  ${v.preview_url}`); return; }
  const list = fs.existsSync(LIST) ? JSON.parse(fs.readFileSync(LIST, "utf8")) : {}, there = f => f && fs.existsSync(path.join(OUT, f));
  if (has("keep")) { const f = path.basename(arg("keep")).replace(/-\d+(?=\.mp3$)/, ""), k = [...say].find(([, s]) => file(s) === f); if (!k) die("that take doesn't go with any line the way it's written now"); fs.mkdirSync(OUT, { recursive: true }); pack(arg("keep"), path.join(OUT, f)); list[k[0]] = f; fs.writeFileSync(LIST, JSON.stringify(list, null, 0).replace(/","/g, '",\n"')); return console.log("kept: " + k[0]); }
  const test = arg("test"), takes = test ? +arg("takes", 1) : 1, only = arg("only"), match = arg("match"), skip = arg("skip"), want = [...say].filter(([k, s]) => (!only || s.as === only) && (!match || k.includes(match)) && (!skip || !k.includes(skip)) && (test || !there(file(s)))).sort((a, b) => a[1].piece.includes("{st}") - b[1].piece.includes("{st}"));      // street names last, longest street first, so running out of credits costs the least
  const per = {}; for (const [, s] of want) { const p = per[s.as] = per[s.as] || [0, 0]; p[0]++; p[1] += s.how.length * takes; } for (const n in per) console.log(`${n.padEnd(8)} ${String(per[n][0]).padStart(4)} recordings ${String(per[n][1]).padStart(6)} characters`);
  console.log(`${want.length} to record out of ${say.size}, ${Object.values(per).reduce((t, p) => t + p[1], 0)} characters`); if (!has("go")) return;
  if (!KEY) die("no ELEVENLABS_API_KEY"); const none = Object.keys(per).filter(n => !CAST.voices[n].id); if (none.length) die("no voice picked in tools/voices/cast.json for " + none.join(", "));
  for (const d of [RAW, OUT, ...test ? [test] : []]) fs.mkdirSync(d, { recursive: true }); let n = 0; const todo = want.flatMap(w => Array.from({ length: takes }, (_, i) => [...w, i + 1])), bad = [], cap = +arg("spend", Infinity); let spent = 0;
  const hand = async () => { for (let w; (w = todo.shift());) { const [k, s, take] = w, f = file(s); try { if (test) { const to = path.join(test, f.replace(".mp3", `-${take}.mp3`)); await record(s, to, take); console.log(`${to}  ${k}`); } else { const raw = path.join(RAW, f); if (!fs.existsSync(raw)) { if (spent >= cap) { todo.length = 0; return; } spent += await record(s, raw); } pack(raw, path.join(OUT, f)); } if (++n % 25 === 0) console.log(n + " done"); } catch (e) { bad.push(k); console.error(`${k}\n  ${e.message}`); if (/said 40[13]/.test(e.message)) todo.length = 0; } } };
  await Promise.all([1, 2].map(hand)); if (test) return;
  // the list is every line that has a file, and files nobody asks for anymore go away
  const now = {}; for (const [k, f] of [...[...say].map(([k, s]) => [k, file(s)]), ...Object.entries(CAST.sung)].sort((a, b) => a[0] < b[0] ? -1 : 1)) if (there(f)) now[k] = f; fs.writeFileSync(LIST, JSON.stringify(now, null, 0).replace(/","/g, '",\n"')); const keep = new Set(Object.values(now)); for (const f of fs.readdirSync(OUT)) if (f.endsWith(".mp3") && !keep.has(f)) fs.unlinkSync(path.join(OUT, f));
  console.log(`${keep.size} files in web/voices, ${spent} credits. ${[...say.values()].filter(s => !there(file(s))).length} lines still have no voice`); if (bad.length) process.exit(1);
})().catch(e => die(e.message));
