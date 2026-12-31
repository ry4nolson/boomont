// takes everybody's picture for boomont.com/folks: all the people folks made that ryan said yes to, one picture each, standing in the same lot you make them in.
// node tools/portraits.js [--from https://play.boomont.com/folk/all | file.json] [--out folder] [--web folder]
// github runs this by itself (.github/workflows/folks.yml), so nobody has to. README "the folks page" has the rest.
// a picture's named after the look, those sixteen letters, and nothing else. no names in here. pictures already in the folder for the same game don't get taken again, and ones nobody's wearing anymore get thrown out.
// --count only says how many need one and cleans up the old ones, so github doesn't have to install a browser just to find out nothing's new.
// it writes need= and changed= for github if it's asking. needs: npm install --no-save playwright three@0.158.0
const fs = require("fs"), http = require("http"), path = require("path"), crypto = require("crypto");
const args = process.argv.slice(2), arg = (n, d) => { const i = args.indexOf("--" + n); return i < 0 ? d : args[i + 1]; }, WEB = path.resolve(arg("web", path.join(__dirname, "../web"))), OUT = path.resolve(arg("out", "folks")), FROM = arg("from", "https://play.boomont.com/folk/all");
const TYPES = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp", ".woff2": "font/woff2" }, W = 600, H = 800;
// what a person's made of. if any of it changes, everybody gets a new picture
const PARTS = ["looks", "faces", "grow", "locks", "crop", "fine", "parts", "shape", "people", "suit"].map(n => path.join(WEB, n + ".js")).concat(["people", "faces", "shapes"].map(n => path.join(WEB, n + ".json")), __filename);
// nothing really gets drawn while it's quiet, that's the slow part without a graphics card
function setup() { let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const Q = []; let t = 0; window.requestAnimationFrame = f => Q.push(f); window.__step = n => { for (let i = 0; i < n; i++) { t += 1000 / 60; for (const f of Q.splice(0)) f(t); } }; window.__quiet = false; const G = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) { const real = G[n]; G[n] = function (...a) { if (!__quiet) real.apply(this, a); }; } localStorage.setItem("gtb-save", JSON.stringify({ me: "ryan", picked: 2 })); }
// in the game's own page. it's the same camera in the same spot for everybody and only backs up for the tall ones, so tiny comes out tiny
async function snap(code) {
  const l = LOOKS.read(code), nap = ms => new Promise(r => setTimeout(r, ms)); if (!l) return "";
  const p = people.find(q => q === __me) || __me, sub = LOOKS.BODY[l.body].sub; MAKE.wear(p, l); __quiet = true;
  for (let i = 0; i < 400; i++) { __step(1); if ((!l.race || FACES.get(l)) && (!sub || p.mk && FOLK.has(l.who)) && (!LOOKS.girth(l) && !l.bust && !l.seat || SHAPE.has(l))) break; await nap(50); if (i === 399) return "never showed up"; }
  __step(6); await nap(150);
  // they look around while they stand there (stand in people.js). wait till they're looking about this way
  for (let i = 0; i < 900; i++) { const t = U.uT.value + p.body.seed * 50; if (Math.abs(Math.sin(t * 0.31) * Math.sin(t * 0.83 + 1)) < 0.12) break; __step(1); }
  __quiet = false; __step(3); return document.querySelector("canvas#c, canvas").toDataURL("image/webp", 0.82);
}
(async () => {
  const SOON = process.env.GITHUB_EVENT_NAME === "schedule", tell = (k, v) => { if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`); };
  let folks; try { folks = /^https?:/.test(FROM) ? await fetch(FROM, { signal: AbortSignal.timeout(20000) }).then(r => { if (!r.ok) throw new Error("the list said " + r.status); return r.json(); }) : JSON.parse(fs.readFileSync(FROM, "utf8")); if (!Array.isArray(folks)) throw new Error("that's not a list"); }
  catch (e) { if (!SOON) throw e; console.log("::warning::can't get the list, trying again later. " + e.message); return; }      // it runs all day. github emails ryan every time one of these fails
  const looks = [...new Set(folks.map(q => q.look))].filter(s => /^[0-9a-z]{10,16}$/.test(s)).sort(), v = crypto.createHash("sha256"); for (const f of PARTS) v.update(fs.readFileSync(f)); const now = v.digest("hex").slice(0, 12); fs.mkdirSync(OUT, { recursive: true });
  const mark = path.join(OUT, "version"), same = fs.existsSync(mark) && fs.readFileSync(mark, "utf8").trim() === now; let changed = 0;
  for (const f of fs.readdirSync(OUT)) if (/\.webp$/.test(f) && !looks.includes(f.slice(0, -5))) { fs.unlinkSync(path.join(OUT, f)); changed++; }
  const need = looks.filter(s => !same || !fs.existsSync(path.join(OUT, s + ".webp"))); console.log(`${looks.length} people, ${need.length} need a picture`); tell("need", need.length);
  if (need.length && !args.includes("--count")) {
    const { chromium } = require("playwright"), THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js");
    const srv = http.createServer((r, s) => { const u = path.normalize(decodeURIComponent(r.url.split("?")[0])).replace(/\/$/, "/index.html"); fs.readFile(path.join(WEB, u), (e, b) => { s.writeHead(e ? 404 : 200, { "content-type": TYPES[path.extname(u)] || "application/octet-stream" }); s.end(b); }); }).listen(0), b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
    const p = await b.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(300000); p.on("pageerror", e => console.error("game: " + e.message)); await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" })); await p.addInitScript(setup);
    await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => typeof GAME !== "undefined" && GAME.S.state === "title", null, { polling: 200 });
    await p.evaluate(() => {
      __quiet = true;      // not till now, the light off the sky gets drawn while it loads
      const real = R3.frame; R3.frame = (dt, f) => { if (window.__me) { const o = PICK.spot(), g = groundAt(o.x, o.y).z, l = __me.mk, b = l && LOOKS.BODY[l.body], up = l ? b.head[0] * LOOKS.height(l) * 1.07 + ({ hugeafro: 0.42, bigafro: 0.26, mohawk: 0.2 }[LOOKS.HAIR[l.hair].n] || 0.16) : 1.9, tall = Math.max(2.2, up + 0.22); __me.a = Math.PI + 0.22; Object.assign(env, { cine: { pos: [o.x, g + tall / 2 + 0.2, o.y + 6], look: [o.x, g + tall / 2 - 0.1, o.y], fov: Math.atan(tall / 2 / 6) * 360 / Math.PI } }); } real(dt, f); };
      MAKE.open(); window.__me = people[people.length - 1]; __step(30);
    });
    let bad = 0; for (const s of need) { const u = await p.evaluate(snap, s); if (!u.startsWith("data:image/webp")) { console.error(s + ": " + (u || "not a look")); bad++; continue; } fs.writeFileSync(path.join(OUT, s + ".webp"), Buffer.from(u.slice(23), "base64")); changed++; }
    await b.close(); srv.close(); if (bad === need.length) { if (!SOON) throw new Error("nobody's picture came out"); console.log("::warning::nobody's picture came out"); }
  }
  if (!args.includes("--count")) fs.writeFileSync(mark, now + "\n"); tell("changed", changed ? 1 : ""); console.log(changed ? changed + " changed" : "nothing changed");
})().catch(e => { console.error("not doing it. " + e.message); process.exit(1); });
