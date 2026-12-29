// what happens when a phone's graphics chip hands back garbage? about two and a half minutes.
// node tools/glitchcheck.js [--shots folder]
// it breaks a square of the street on purpose, the way the galaxy s26 does, and makes sure it doesn't turn into a black hole with a white glow around it.
// it does that on a regular phone and on one that says it's an adreno 840, which gets its own shadow code (FIT.odd). then it checks both draw the same picture when nothing's broken, day and wet night.
// the patch has to match all day, at night and in fog, because the sun, the sky and the lamps all move.
// and one on an ipad, where pow() of anything under zero is garbage (black stripes down every lane).
// needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright"), WEB = path.join(__dirname, "../web"), SHOTS = process.argv.includes("--shots") && process.argv[process.argv.indexOf("--shots") + 1];
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp" }, srv = http.createServer((q, r) => fs.readFile(path.join(WEB, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")), (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": TYPES[path.extname(q.url.split("?")[0]) || ".html"] || "application/octet-stream" }); r.end(b); })).listen(0);
const out = [], say = (what, ok, more = "") => out.push([what, !!ok, more]);
function setup([odd, bad, apple]) {      // a phone, frames stepped by hand, dice that always land the same
  const mm = window.matchMedia; window.matchMedia = q => /coarse/.test(q) ? { matches: true, addEventListener() {} } : mm.call(window, q); let sd = 409; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__k = n => { for (let i = 0; i < n; i++) { t += 1000 / 30; for (const f of Q.splice(0)) f(t); } };
  const P = WebGL2RenderingContext.prototype; window.__draw = true; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) { const f = P[n]; P[n] = function (...a) { if (window.__draw) f.apply(this, a); }; }
  if (odd) { const g = P.getParameter; P.getParameter = function (k) { return k === 37446 ? "ANGLE (Qualcomm, Adreno (TM) 840, OpenGL ES 3.2)" : g.call(this, k); }; }
  // an ipad: pow() of anything under zero is garbage, even squared. everybody else's chip lets it slide, so it never shows up here unless we make it
  const POW = "float apow(float a, float b) { return a < 0. ? sqrt(-1. - a * a) : pow(a, b); } vec2 apow(vec2 a, vec2 b) { return vec2(apow(a.x, b.x), apow(a.y, b.y)); } vec3 apow(vec3 a, vec3 b) { return vec3(apow(a.x, b.x), apow(a.y, b.y), apow(a.z, b.z)); } vec4 apow(vec4 a, vec4 b) { return vec4(apow(a.xyz, b.xyz), apow(a.w, b.w)); }\n";
  window.__pow = 0; if (apple) { Object.defineProperty(navigator, "platform", { get: () => "MacIntel" });      // so it leaves the check for broken pixels out too, like a real one
    const s0 = P.shaderSource; P.shaderSource = function (s, src) { const at = src.indexOf("precision highp int;"); if (at > 0) { const i = at + 20, rest = src.slice(i).replace(/\bpow\s*\(/g, () => { window.__pow++; return "apow("; }); src = src.slice(0, i) + "\n" + POW + rest; } return s0.call(this, s, src); }; }
  window.__loops = []; { const s0 = P.shaderSource; P.shaderSource = function (s, src) { for (const l of src.match(/\b(for|while)\s*\([^;{]*[;{][^;{]*/g) || []) if (!/^for\s*\(\s*int (\w+) = -?\w+;\s*\1 <=? [\dA-Z_]+\s*$/.test(l) && !/int i = 1; i < n$/.test(l) && !window.__loops.includes(l)) window.__loops.push(l); return s0.call(this, s, src); }; }      // the i < n one's three.js blurring the sky, once, while it loads
  window.__hit = 0; const ss = P.shaderSource, k = "float d = length(vWP.xz - uCam.xz); float fg"; P.shaderSource = function (s, src) { if (bad && src.includes("vec2 vRd") && src.includes(k)) { window.__hit++; src = src.replace(k, "{ vec2 q = gl_FragCoord.xy; if (q.x > 190. && q.x < 350. && q.y > 560. && q.y < 850.) outgoingLight = vec3(sqrt(-1. - uFogD)); }\n" + k); } return ss.call(this, s, src); };
}
(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), url = `http://localhost:${srv.address().port}/?day=2026-12-27`, errs = [];      // always the same day, or the sun's somewhere else next month
  const DAYS = [["day", 16.2, 0], ["early", 8.2, 0], ["noon", 12, 0], ["sunset", 17.1, 0], ["night", 20, 0], ["fog", 10, 0, 0.95], ["foggy night", 20, 0, 0.95]];
  // the middle of the screen: how dark and how blown out it is, in a grid of little squares
  const run = async (name, odd, bad, apple) => {
    const p = await (await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2 })).newPage(); p.setDefaultTimeout(120000); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error" || /THREE|shadow code/.test(m.text()) && !/deprecated/.test(m.text())) errs.push(m.text().slice(0, 300)); });
    await p.addInitScript(setup, [odd, bad, apple]); await p.goto(url); await p.waitForFunction(() => typeof MAIN !== "undefined" && !document.getElementById("title").hidden, null, { polling: 200 });
    const res = { odd: await p.evaluate(() => FIT.odd) };
    for (const [when, h, wet, fog = 0] of bad ? DAYS : apple ? [DAYS[0], ["wet night", 23, 1]] : [...DAYS, ["wet night", 23, 1]]) {
      res[when] = await p.evaluate(async ([h, wet, fog]) => {
        const go = () => { env.hour = h; env.wet = wet; env.rain = 0; env.fog = fog; env.cloudy = fog ? 1 : 0; NPC.density = 0; }; env.frozen = true; if (!window.__there) { window.__there = 1; document.getElementById("title").hidden = true; __draw = false; MAIN.play(); MAIN.warp(57, -60); MAIN.setCam(2); car.a = 0; go(); __k(60); await new Promise(f => setTimeout(f, 1500)); }
        go(); for (const c of cars) if (c !== car && Math.hypot(c.x - car.x, c.y - car.y) < 200) c.y += 5000; __draw = true; __k(3); const c = document.createElement("canvas"); c.width = 36; c.height = 78; const g = c.getContext("2d"); g.drawImage(R3.renderer.domElement, 0, 0, 36, 78); return [...g.getImageData(0, 26, 36, 40).data].filter((v, i) => i % 4 < 3);
      }, [h, wet, fog]);
      if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${name} ${when}.png`) });
    }
    [res.hit, res.pow, res.loops] = await p.evaluate(() => [__hit, __pow, __loops]); await p.close(); return res;
  };
  const [a, b, c, d, e] = await Promise.all([run("regular", false, false), run("adreno 840", true, false), run("regular, broken", false, true), run("adreno 840, broken", true, true), run("ipad", false, false, true)]);
  const off = (x, y) => x.reduce((s, v, i) => s + Math.abs(v - y[i]), 0) / x.length, wrong = (x, y) => x.filter((v, i) => Math.abs(v - y[i]) > 70).length / x.length;
  const square = x => { const s = [0, 0, 0]; let n = 0; for (let r = 11; r < 23; r++) for (let k = 11; k < 17; k++) { n++; for (let i = 0; i < 3; i++) s[i] += x[(r * 36 + k) * 3 + i]; } return s.map(v => Math.round(v / n)).join(" "); };      // the average color in the middle of where it's broken
  say("it can tell which chip it's on", !a.odd && b.odd && d.odd); say("the street really got broken", c.hit && d.hit, `${c.hit} and ${d.hit} shaders`);
  for (const w of ["day", "wet night"]) say(`both kinds of shadow look the same, ${w}`, off(a[w], b[w]) < 3, off(a[w], b[w]).toFixed(1) + " of 255 apart");
  for (const [w] of DAYS) for (const [n, x, y] of [["a regular phone", a[w], c[w]], ["the 840", b[w], d[w]]]) say(`a broken square on ${n} doesn't show, ${w}`, wrong(x, y) < 0.01 && off(x, y) < 6, `${off(x, y).toFixed(1)} apart, ${(wrong(x, y) * 100).toFixed(1)}% way off, the square's ${square(x)} and got patched with ${square(y)}`);
  for (const w of ["day", "wet night"]) say(`an ipad that can't square a minus sees the same picture, ${w}`, e.pow > 100 && wrong(a[w], e[w]) < 0.01 && off(a[w], e[w]) < 3, `${off(a[w], e[w]).toFixed(1)} apart, ${(wrong(a[w], e[w]) * 100).toFixed(1)}% way off, ${e.pow} swapped`); say("every loop in a shader counts to a plain number", !d.loops.length, d.loops[0]); say("no errors", !errs.length, errs[0]);
  await browser.close(); srv.close(); for (const [what, ok, more] of out) console.log(`${ok ? "ok  " : "BAD "}  ${what}${more ? "  (" + more + ")" : ""}`); process.exit(out.every(r => r[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
