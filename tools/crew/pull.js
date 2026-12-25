// glb files in, plain json and one picture each out. node pull.js <node_modules with three 0.170> <out dir> <file.glb> ...   needs playwright
const fs = require("fs"), http = require("http"), path = require("path"), { chromium } = require("playwright");
const [mods, out, ...files] = process.argv.slice(2), TYPE = { ".js": "text/javascript", ".html": "text/html", ".wasm": "application/wasm" };
const srv = http.createServer((q, s) => { const u = decodeURIComponent(q.url), f = u.startsWith("/three/") ? path.join(mods, u) : u.startsWith("/f/") ? files[+u.slice(3)] : path.join(__dirname, "pull.html"); fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { "content-type": TYPE[path.extname(f)] || "application/octet-stream" }); s.end(b); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await b.newPage(); p.on("pageerror", e => console.log(String(e)));
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction("window.ready");
  for (let i = 0; i < files.length; i++) { const n = path.basename(files[i], ".glb"), d = await p.evaluate(([u, s]) => pull(u, s), ["/f/" + i, +process.env.SIZE || 1024]); fs.writeFileSync(`${out}/${n}.webp`, Buffer.from(d.sheet.split(",")[1], "base64")); delete d.sheet; fs.writeFileSync(`${out}/${n}.json`, JSON.stringify(d)); console.log(n, d.meshes.map(m => `${m.name || "?"} ${m.idx.length / 3} tris`).join(", ").slice(0, 300)); }
  await b.close(); srv.close();
});
