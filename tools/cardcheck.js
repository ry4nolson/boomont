// what facebook and texts see when somebody pastes a link: does every page have its own words and a picture that's really there? and do those links still open the game the right way?
// node tools/cardcheck.js
// needs: npm install --no-save playwright wrangler three@0.158.0. under a minute.
const fs = require("fs"), path = require("path"), { spawn } = require("child_process"), { chromium } = require("playwright");
const ROOT = path.join(__dirname, ".."), PORT = 8796, AT = `http://127.0.0.1:${PORT}`, THREE_JS = path.join(path.dirname(require.resolve("three")), "three.min.js"), nap = ms => new Promise(r => setTimeout(r, ms));
let bad = 0; const ok = (y, what, more = "") => { if (!y) bad++; console.log((y ? "ok   " : "BAD  ") + what + (more !== "" ? `  (${more})` : "")); };
const tags = t => Object.fromEntries([...t.slice(0, t.indexOf("</head>")).matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]*)"/g)].map(m => [m[1], m[2]]));
const size = f => { const b = fs.readFileSync(f); for (let i = 2; i < b.length;) { const m = b[i + 1], n = b.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc2) return b.readUInt16BE(i + 7) + "x" + b.readUInt16BE(i + 5); i += n + 2; } };
function look(name, html, url) {
  const t = tags(html), no = [], img = (t["og:image"] || "").replace("https://boomont.com/img/", ""), file = path.join(ROOT, "site/img", img);
  for (const k of ["description", "og:title", "og:description", "og:type", "og:image", "og:image:width", "og:image:height", "og:image:alt"]) if (!t[k]) no.push("no " + k);
  if (t["twitter:card"] !== "summary_large_image") no.push("small picture"); if (!img || !fs.existsSync(file)) no.push("the picture isn't there"); else if (size(file) !== "1200x630") no.push("picture's " + size(file)); if (t["og:url"] !== url) no.push("og:url is " + t["og:url"]);
  ok(!no.length, `${name}: "${t["og:title"]}"`, no.join(", ") || img); return t;
}
(async () => {
  const srv = spawn("npx", ["wrangler", "dev", "--port", String(PORT), "--ip", "127.0.0.1", "--inspector-port", "0", "--persist-to", fs.mkdtempSync(path.join(require("os").tmpdir(), "card-"))], { cwd: ROOT, detached: true, env: { ...process.env, WRANGLER_SEND_METRICS: "false" } }); process.on("exit", () => { try { process.kill(-srv.pid, "SIGKILL"); } catch (e) {} });
  for (let i = 0; i < 120; i++) { try { if ((await fetch(AT + "/")).ok) break; } catch (e) {} await nap(500); }
  const file = f => fs.readFileSync(path.join(ROOT, f), "utf8"), get = async p => { const r = await fetch(AT + p, { headers: { "user-agent": "facebookexternalhit/1.1", "if-none-match": plain } }); if (r.status !== 200) ok(false, p + " answers", r.status); return r; }; let plain = "x";
  const seen = [look("boomont.com", file("site/index.html"), "https://boomont.com/"), look("the map", file("site/map/index.html"), "https://boomont.com/map/")], home = await fetch(AT + "/"); plain = home.headers.get("etag") || "x"; const body = await home.text(); look("the game", body); look("numbers", file("web/numbers.html"));
  for (const [p, url] of [["/make", "https://play.boomont.com/make"], ["/watch", "https://play.boomont.com/watch"], ["/friend?with=abcdef2345"]]) { const r = await get(p), t = await r.text(); seen.push(look(p, t, url)); ok(t.slice(t.indexOf("</head>")) === body.slice(body.indexOf("</head>")) && /no-transform/.test(r.headers.get("cache-control")) && r.headers.get("etag") !== plain, p + " is the same game underneath"); }
  for (const [n, i, to] of [["make", 2], ["watch", 3], ["friend", 4], ["play", 0, ""]]) { const h = file(`site/${n}.html`), t = look(`boomont.com/${n}`, h, i > 1 && i < 4 ? "https://boomont.com/" + n : undefined); ok(["og:title", "og:description", "og:image", "og:image:alt"].every(k => t[k] === seen[i][k]) && h.includes(`location.replace("https://play.boomont.com/${to ?? n}" + location.search + location.hash)`), `  says the same as the game's, and goes there`); }
  // both addresses answer to the same pages. carry is only for moving saves, nobody types that
  { const html = d => fs.readdirSync(path.join(ROOT, d)).filter(f => f.endsWith(".html")).map(f => f.slice(0, -5)), toml = file("netlify.toml"), site = [...html("site"), ...fs.readdirSync(path.join(ROOT, "site")).filter(d => fs.existsSync(path.join(ROOT, "site", d, "index.html")))].filter(n => n !== "index");
    const game = [...new Set([...html("web"), ...[...file("server/cards.js").matchAll(/^ {2}"\/(\w+)": \{/gm)].map(m => m[1])])].filter(n => n !== "index" && n !== "carry"), not = [];
    for (const n of site) for (const end of ["", "/"]) { const r = await fetch(`${AT}/${n}${end}?at=1,2`); if (!r.ok || !r.url.endsWith("?at=1,2")) not.push(`play.boomont.com/${n}${end} ${r.status}`); }
    for (const n of game) if (!site.includes(n) && !toml.includes(`from = "/${n}"`)) not.push("boomont.com/" + n);
    ok(!not.length, "every page works on both addresses", not.join(", ") || [...new Set([...site, ...game])].join(" ")); }
  { const h = await (await get("/map")).text(), t = look("play.boomont.com/map", h, "https://boomont.com/map/"); ok(t["og:image"] === seen[1]["og:image"] && h.includes('location.replace("https://boomont.com/map/"'), "  says the same as the map, and goes there"); }
  { const t = tags(await (await get("/play?with=abcdef2345")).text()), n = tags(await (await get("/play")).text()); ok(t["og:title"] === seen[4]["og:title"] && n["og:title"] === tags(body)["og:title"], "play.boomont.com/play is the game, with a code it's the friend one"); }
  { const t = look("boomont.com/folks", file("site/folks.html"), "https://boomont.com/folks"), h = await (await get("/folks")).text(), g = look("play.boomont.com/folks", h, "https://boomont.com/folks"); seen.push(t); ok(["og:title", "og:description", "og:image", "og:image:alt"].every(k => t[k] === g[k]) && h.includes('location.replace("https://boomont.com/folks"'), "  says the same thing, and goes there"); }
  for (const k of ["og:title", "og:description", "og:image"]) ok(new Set(seen.map(t => t[k])).size === seen.length, "no two pages share " + k);
  ok((await fetch(AT + "/make", { method: "HEAD" })).status === 200 && (await fetch(AT + "/make", { method: "POST" })).status === 405 && (await fetch(AT + "/room/nope")).status === 404 && (await fetch(AT + "/numbers/")).url === AT + "/numbers", "the odd ones get the right answer");

  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), broke = [];
  const visit = async q => { const c = await b.newContext({ viewport: { width: 412, height: 892 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.setDefaultTimeout(80000); p.on("pageerror", e => broke.push(q + " " + e.message)); await p.route(/three\.min\.js/, r => r.fulfill({ path: THREE_JS, contentType: "text/javascript" }));
    await p.addInitScript(() => { localStorage.setItem("gtb-save", JSON.stringify({ quality: "low", picked: 99, vol: 0 })); const P = WebGL2RenderingContext.prototype; for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "clear", "blitFramebuffer", "generateMipmap"]) P[n] = () => {}; }); await p.goto(AT + q, { waitUntil: "commit" }); return p; };
  const where = p => p.evaluate(() => decodeURIComponent(location.pathname + location.search));
  await Promise.all([
    (async () => { const p = await visit("/make?at=10,20"); await p.waitForFunction(() => typeof MAKE !== "undefined" && MAKE.on); ok(await where(p) === "/make?at=10,20", "/make opens the character maker, and the address still says so", await where(p)); await p.evaluate(() => MAKE.close()); ok(await where(p) === "/?at=10,20", "and goes back to the plain one when you leave", await where(p)); await p.evaluate(() => { PICK.close(); MAKE.open(); }); ok(await where(p) === "/make?at=10,20", "from inside the game too"); })(),
    (async () => { const p = await visit("/watch"); await p.waitForFunction(() => typeof DEMO !== "undefined" && DEMO.on); ok(await where(p) === "/?demo=1", "/watch plays itself", await where(p)); })(),
    (async () => { const p = await visit("/friend?with=abcdef2345"); await p.waitForFunction(() => typeof NET !== "undefined" && /friend's waiting/.test(document.getElementById("title").textContent)); ok(await where(p) === "/?with=abcdef2345", "/friend keeps the code", await where(p)); })(),
    (async () => { const p = await visit("/play?at=10,20"); await p.waitForFunction(() => typeof MAIN !== "undefined"); ok(await where(p) === "/?at=10,20", "/play is the game", await where(p)); })(),
  ]);
  ok(!broke.length, "nothing broke", broke.join(" | ")); await b.close(); console.log(bad ? `${bad} BAD` : "all good"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error("the check itself broke: " + e.message); process.exit(2); });
