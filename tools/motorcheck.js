// does every engine play right? drives each one through a stop light: start it, idle, floor it through the gears, hold it, let off, stop. nobody has to listen.
// node tools/motorcheck.js [name ...] [--wav folder]      --wav saves what it heard, so somebody can
// needs: npm install --no-save playwright
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web");
const av = process.argv.slice(2), w = av.indexOf("--wav"), OUT = w < 0 ? null : av.splice(w, 2)[1], SR = 48000;
async function run([type, SR]) {
  const FPS = 50, SECS = 26, ac = new OfflineAudioContext(1, SR * SECS, SR), name = MOTORS.of(type)[0]; let e; for (let i = 0; i < 200 && !(e = MOTORS.get(ac, name)); i++) await new Promise(r => setTimeout(r, 50)); if (!e) return { type, name, gone: 1 };
  const m = new MOTORS.Motor(ac, e, ac.destination, MOTORS.of(type)[1]), box = new MOTORS.Box(type), log = [], G = [0, 7.5, 13, 20, 28, 37, 80]; let s = 0, gear = 0, most = 0, seeks = 0; const head = m.head.bind(m); m.head = (k, ...a) => { if (k !== "loop") seeks++; return head(k, ...a); }; const top = VEH_TOP[type];
  const frame = i => {
    const t = i / FPS, d = 1 / FPS, gas = t < 5.5 ? 0 : t < 16 ? 1 : t < 19 ? 0.35 : 0; if (gas === 1) s += Math.max(0.4, 9 * (1 - s / top)) * d * (box.cut ? 0.3 : 1); else if (!gas && t > 6) s = Math.max(0, s - 7 * d); s = Math.min(s, top);
    if (s > G[gear + 1] * (0.62 + 0.38 * gas) && gear < 5) gear++; else if (gear && s < G[gear] * (0.5 + 0.38 * gas) - 0.8) gear--;
    if (!i) m.start(); if (!m.go(gas)) return;
    box.tick(d, 0.16 + 0.84 * Math.min(1, s / G[gear + 1]), gear, gas, s / top); m.step(box.rpm(e), box.gas, box.shift > 0.21 && box.cut > 0); log.push([m.t, m.R, gear, box.gas, m.pull, m.fall]); most = Math.max(most, m.h.length);
  };
  for (let i = 1; i < SECS * FPS; i++) ac.suspend(i / FPS).then(() => { frame(i); ac.resume(); }); frame(0);
  const x = (await ac.startRendering()).getChannelData(0), b = new Uint8Array(x.buffer); let str = ""; for (let i = 0; i < b.length; i += 32768) str += String.fromCharCode(...b.subarray(i, i + 32768)); return { type, name, log, most, seeks, x: btoa(str) };
}
// the same lap of the engine twice in a row should look the same. says how much alike they are when you shift by one lap at the speed it's supposed to be turning
function look(q) {
  const u = Buffer.from(q.x, "base64"), x = new Float32Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)), win = 2400, db = []; for (let i = SR * 0.5; i + win < SR * 25; i += win) { let a = 0; for (let k = 0; k < win; k++) a += x[i + k] ** 2; db.push(10 * Math.log10(a / win + 1e-12)); }
  let tall = 0; for (const v of x) tall = Math.max(tall, Math.abs(v)); let quiet = 0; const gaps = []; db.forEach((v, i) => { if (v < -45) { quiet++; gaps.push((0.5 + i * 0.05).toFixed(2)); } }); const same = [];
  for (let i = 0; i < q.log.length - 6; i += 5) { const [t, R, , , pull, fall] = q.log[i], lap = 120 / R * SR, n = Math.max(1500, Math.round(lap)), at = Math.round(t * SR); if (at + n + 2 * lap > x.length || Math.abs(q.log[i + 5][1] / R - 1) > 0.05) continue; let ab = 0, aa = 0, bb = 0; for (let k = 0; k < n; k++) { const p = at + k + lap, f = Math.floor(p), y = x[f] + (x[f + 1] - x[f]) * (p - f), a = x[at + k]; ab += a * y; aa += a * a; bb += y * y; } same.push([ab / Math.sqrt(aa * bb + 1e-12), t, R, pull, fall]); }
  const l = same.map(s => s[0]).sort((a, b) => a - b); return { x, tall, quiet, gaps, same: l[l.length >> 1], low: l[l.length * 0.1 | 0], n: l.length };
}
(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") { r.writeHead(200, { "content-type": "text/html" }); return r.end("<script src=motors.js></script>"); } fs.readFile(path.join(WEB, p), (e, b) => { r.writeHead(e ? 404 : 200); r.end(b); }); }).listen(0);
  const top = {}, src = fs.readFileSync(path.join(WEB, "models.js"), "utf8"); for (const m of src.matchAll(/^\s*(?:VEH\.)?(\w+)(?: =|:)\s*\{ name: "[^"]*".*?\btop: (\d+)/gm)) top[m[1]] = +m[2]; top.yourex = top.stepvan;
  const b = await chromium.launch(), p = await b.newPage(); p.on("pageerror", e => { console.log("BAD   " + e.message); process.exitCode = 1; }); await p.goto(`http://localhost:${srv.address().port}/`); await p.evaluate(t => { window.VEH_TOP = t; }, top);
  const under = await p.evaluate(() => Object.keys(MOTORS.UNDER)), none = Object.keys(top).filter(t => !under.includes(t)); if (none.length) { console.log("BAD   no engine picked for " + none.join(", ")); process.exitCode = 1; }
  const list = av.length ? av : under; let i = 0; if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const work = async () => { const p = await b.newPage(); await p.goto(`http://localhost:${srv.address().port}/`); await p.evaluate(t => { window.VEH_TOP = t; }, top); while (i < list.length) {
    const q = await p.evaluate(run, [list[i++], SR]); if (q.gone) { console.log(`BAD   ${q.type}: ${q.name} won't load`); process.exitCode = 1; continue; } const r = look(q), rough = /diesel|semi|van/.test(q.name), ok = !r.quiet && r.tall < 1.5 && r.same > (rough ? 0.3 : 0.6) && q.most < 14; if (!ok) process.exitCode = 1;
    console.log(`${ok ? "ok   " : "BAD  "} ${q.type.padEnd(11)} ${q.name.padEnd(8)} on pitch ${r.same.toFixed(2)} (worst tenth ${r.low.toFixed(2)}, ${r.n} looks), tallest ${r.tall.toFixed(2)}, ${r.quiet} dropouts${r.quiet ? " at " + r.gaps.slice(0, 6).join(", ") + " s" : ""}, ${q.most} recordings at once, ${q.seeks} hand offs`);
    if (OUT) { const h = Buffer.alloc(44), d = Buffer.alloc(r.x.length * 2); r.x.forEach((v, i) => d.writeInt16LE(Math.max(-1, Math.min(1, v * 0.7)) * 32767 | 0, i * 2)); h.write("RIFF"); h.writeUInt32LE(36 + d.length, 4); h.write("WAVEfmt ", 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(d.length, 40); fs.writeFileSync(path.join(OUT, q.type + ".wav"), Buffer.concat([h, d])); fs.writeFileSync(path.join(OUT, q.type + ".json"), JSON.stringify(q.log)); }
  } }; await Promise.all([1, 2, 3, 4].map(work)); await b.close(); srv.close();
})();
