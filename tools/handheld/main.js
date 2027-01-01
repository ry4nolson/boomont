// the game in its own window, for a handheld with no browser (README, "on a handheld"). this is the whole program. boomont.sh starts it, and if the graphics chip isn't
// the one drawing, it quits with a 42 so boomont.sh can try another way in
"use strict";
const { app, BrowserWindow, powerSaveBlocker } = require("electron"), http = require("http"), fs = require("fs"), path = require("path");
const HERE = process.env.BOOMONT_DIR || path.dirname(process.execPath), WEB = process.env.BOOMONT_WEB || path.join(HERE, "web"), LOG = path.join(HERE, "log.txt"), LIVE = "https://play.boomont.com", stuck = process.argv.includes("--stuck");
const note = s => { const l = `${new Date().toISOString().slice(11, 19)} ${s}\n`; process.stdout.write(l); try { fs.appendFileSync(LOG, l); } catch (e) {} };
const bye = (code, why) => { note(why); app.exit(code); };

// 2 gb for everything, and by default the game would only get 512 mb of it. it needs about 600
app.commandLine.appendSwitch("js-flags", "--max-old-space-size=1100"); app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required"); app.commandLine.appendSwitch("ignore-gpu-blocklist");
app.commandLine.appendSwitch("disable-component-update"); app.commandLine.appendSwitch("disable-features", "CalculateNativeWinOcclusion,MediaRouter,Translate"); if (stuck) app.disableHardwareAcceleration();
// not on the sd card. chrome keeps links in here and sd cards can't hold those
app.setPath("userData", process.env.BOOMONT_SAVE || path.join(app.getPath("home"), ".config", "boomont"));

const TYPES = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".ogg": "audio/ogg", ".wav": "audio/wav", ".woff2": "font/woff2", ".glb": "model/gltf-binary", ".md": "text/plain" };
// the three things the game looks up that aren't in the folder. no wifi, no problem, it does without
const ASK = /^\/(weather$|song\/|folk\/live$)/;
async function answer(q, r) {
  const u = new URL(q.url, "http://x"), p = decodeURIComponent(u.pathname);
  if (q.method !== "GET") { r.writeHead(404); return r.end(); }
  if (ASK.test(p)) try { const a = await fetch(LIVE + u.pathname, { signal: AbortSignal.timeout(8000) }); r.writeHead(a.status, { "content-type": a.headers.get("content-type") || "application/octet-stream" }); return r.end(Buffer.from(await a.arrayBuffer())); } catch (e) { r.writeHead(503); return r.end(); }
  if (p === "/stuck") { r.writeHead(200, { "content-type": "text/html;charset=utf-8" }); return r.end(STUCK); }
  if (p === "/probe") { r.writeHead(200, { "content-type": "text/html" }); return r.end("<body style='background:#000'>"); }
  const f = path.join(WEB, p.endsWith("/") ? p + "index.html" : p); if (f !== WEB && !f.startsWith(WEB + path.sep)) { r.writeHead(404); return r.end(); }
  fs.stat(f, (e, s) => {
    if (e || !s.isFile()) { r.writeHead(404); return r.end(); }
    const h = { "content-type": TYPES[path.extname(f)] || "application/octet-stream", "accept-ranges": "bytes", "cache-control": "no-cache" }, m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || ""); let a = 0, b = s.size - 1;
    if (m) { a = +m[1]; if (m[2]) b = Math.min(b, +m[2]); if (a > b) { r.writeHead(416, { "content-range": `bytes */${s.size}` }); return r.end(); } h["content-range"] = `bytes ${a}-${b}/${s.size}`; }
    h["content-length"] = b - a + 1; r.writeHead(m ? 206 : 200, h); if (!s.size) return r.end(); fs.createReadStream(f, { start: a, end: b }).on("error", () => r.destroy()).pipe(r);
  });
}

const CHIP = `(() => { const g = document.createElement("canvas").getContext("webgl2"); if (!g) return ""; const d = g.getExtension("WEBGL_debug_renderer_info"), s = String(g.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension("WEBGL_lose_context").loseContext(); return s; })()`;
// hold select and start for two seconds to get out. it works even if the game's stuck on something
const OUT = `(() => { let old = -1, t0 = performance.now(), n = 0; const count = () => { requestAnimationFrame(count); const f = typeof R3 !== "undefined" && R3.renderer ? R3.renderer.info.render.frame : -1; if (f !== old) { old = f; n++; } }; count(); window.boomontFps = () => { const t = performance.now(), v = n * 1000 / (t - t0); t0 = t; n = 0; return v.toFixed(1); };
  let held = 0, seen = ""; setInterval(() => { const l = [...navigator.getGamepads()].filter(Boolean), s = l.map(g => g.id + " (" + (g.mapping || "no") + " mapping, " + g.buttons.length + " buttons)").join(", "); if (s !== seen) console.log("boomont: pad " + ((seen = s) || "gone"));
  held = l.some(g => g.buttons[8] && g.buttons[8].pressed && g.buttons[9] && g.buttons[9].pressed) ? held + 1 : 0; if (held > 8) console.log("boomont: out"); }, 250); })()`;
const STUCK = `<body style="margin:0;background:#15181a;color:#eee;font:28px/1.5 sans-serif;display:grid;place-items:center;height:100vh"><div style="max-width:900px"><b>the graphics chip won't talk to us</b><p>go to the main menu, system settings, find the gpu driver, switch it to <b>panfrost</b> and restart. then open this again.</p><p>it wrote down what happened in ports/boomont/log.txt</p><p>hold select and start to get out.</p></div>`;

process.on("uncaughtException", e => bye(1, "broke: " + (e.stack || e)));
app.on("child-process-gone", (e, d) => { note(`lost the ${d.type} part: ${d.reason} ${d.exitCode}`); if (d.type === "GPU" && !good && !stuck && d.reason !== "clean-exit") bye(42, "the chip gave up, trying another way"); });
app.on("window-all-closed", () => app.exit(0));
let up = false, good = false; setTimeout(() => { if (!up && !stuck) bye(42, "nothing after 40 seconds, trying another way"); }, process.env.BOOMONT_SLOW ? 400000 : 40000);
app.whenReady().then(async () => {
  const srv = http.createServer((q, r) => answer(q, r).catch(() => { try { r.writeHead(404); r.end(); } catch (e) {} }));
  // the same port every time, because saves go with the address
  await new Promise((y, n) => srv.once("error", n).listen(40990, "127.0.0.1", y)).catch(e => bye(44, "already running? " + e.message));
  const at = "http://127.0.0.1:40990", w = new BrowserWindow({ width: 1280, height: 720, frame: false, fullscreen: !process.env.BOOMONT_WINDOW, backgroundColor: "#000000", title: "boomont", webPreferences: { sandbox: false, backgroundThrottling: false, spellcheck: false, nodeIntegration: false, contextIsolation: true } });
  w.removeMenu(); powerSaveBlocker.start("prevent-display-sleep");
  w.webContents.setWindowOpenHandler(() => ({ action: "deny" })); w.webContents.on("will-navigate", (e, u) => { if (!u.startsWith(at)) e.preventDefault(); });
  // 43 before it ever got to the title screen means try another way. out of memory is out of memory every way, so that's a 45 and it stops there
  w.webContents.on("render-process-gone", (e, d) => bye(/oom|killed/.test(d.reason) ? 45 : 43, `the game died: ${d.reason} ${d.exitCode}`));
  w.webContents.on("console-message", (e, lv, text) => { if (e.message !== undefined) { text = e.message; lv = e.level; } if (text === "boomont: out") return bye(0, "you quit"); if (text.startsWith("boomont: ") || lv === "error" || lv === 3) note(text.slice(0, 400)); });
  w.webContents.on("did-finish-load", () => { w.webContents.insertCSS("* { cursor: none !important } #b-full { display: none !important }"); w.webContents.executeJavaScript(OUT).catch(() => {}); });
  if (stuck) return w.loadURL(at + "/stuck");
  await w.loadURL(at + "/probe"); const chip = await w.webContents.executeJavaScript(CHIP); note("chip: " + (chip || "none"));
  if ((!chip || /swiftshader|llvmpipe|softpipe|software/i.test(chip)) && !process.env.BOOMONT_SLOW) return bye(42, "that's not the real chip, trying another way");
  up = true; await w.loadURL(at + "/?tiny");
  // what we need to know from a real one: how fast, how full
  let n = 0; setInterval(async () => {
    if (w.isDestroyed() || ++n > 30 && n % 6) return; const s = await w.webContents.executeJavaScript(`typeof MAIN === "undefined" ? null : [GAME.S.state, boomontFps() + " fps", "graphics " + MAIN.level, "view " + env.camMode, Math.round(performance.memory.usedJSHeapSize / 1e6) + " mb"].join(", ")`).catch(() => null);
    if (s && !good && !s.startsWith("load")) { good = true; fs.writeFileSync(process.env.BOOMONT_OK || path.join(app.getPath("userData"), "works"), process.env.BOOMONT_WAY || ""); }
    let free = ""; try { free = Math.round(+/MemAvailable:\s+(\d+)/.exec(fs.readFileSync("/proc/meminfo", "utf8"))[1] / 1024) + " mb free"; } catch (e) {} note(`${s}, ${free}`); }, 10000);
}).catch(e => bye(1, "broke: " + (e.stack || e)));
