// draws the controller with every button labeled. node tools/padpic.js puts it on the website (between the two pad comments in site/index.html).
// node tools/padpic.js out.png makes the picture for facebook instead. what the buttons do is padPress in web/main.js. if that changes, change B down here and run it again
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "..");
// [id, playstation name, xbox name, what it does, what else]
const B = {
  l2: ["L2", "LT", "brake, back up", "on foot: aim"],
  l1: ["L1", "LB", "put your gun away", "hold it: pick another one"],
  up: ["d-pad up", "", "take the job", "or try it again after you blow it"],
  side: ["d-pad left, right", "", "blinkers", "hold left: radio. hold right: right stick slides the view"],
  down: ["d-pad down", "", "next view", "hold it: right stick zooms"],
  ls: ["left stick", "", "steer, walk", "click it: horn. on foot: run"],
  map: ["share", "view", "map", "jump anywhere on it"],
  menu: ["options", "menu", "pause", ""],
  r2: ["R2", "RT", "gas", "on foot: shoot"],
  r1: ["R1", "RB", "shoot from the car", ""],
  sq: ["square", "X", "punch", "on foot"],
  tri: ["triangle", "Y", "get in, get out", "or take somebody else's car"],
  cir: ["circle", "B", "headlights", "hold it in the rat rod: the top"],
  x: ["X", "A", "handbrake", "on foot: jump"],
  rs: ["right stick", "", "look around", "click it: look behind you"],
};
const COL = { tar: "#1b1917", chalk: "#f6f0e2", paint: "#f0b323" }, name = k => B[k][0] + (B[k][1] ? ` / ${B[k][1]}` : "");
const SHAPE = { sq: '<rect x="-12" y="-12" width="24" height="24"/>', tri: '<path d="M0-15 14 10H-14z"/>', cir: '<circle r="13"/>', x: '<path d="M-11-11 11 11M11-11-11 11"/>' }, TINT = { sq: "#f29ac4", tri: "#7fe0ae", cir: "#ff8f7a", x: "#9fc0ff" };
const face = (k, x, y) => `<g transform="translate(${x} ${y})"><circle r="29" fill="#2f2a26" stroke="${COL.chalk}" stroke-width="3"/><g fill="none" stroke="${TINT[k]}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${SHAPE[k]}</g></g>`;
const stick = (x, y) => `<g transform="translate(${x} ${y})"><circle r="60" fill="#0f0d0c" stroke="${COL.chalk}" stroke-width="4"/><circle r="41" fill="#4a433c" stroke="${COL.chalk}" stroke-width="4"/><circle r="27" fill="none" stroke="#6d645a" stroke-width="3"/></g>`;
const say = (x, y, t, s, f = COL.chalk) => `<text x="${x}" y="${y}" font-size="${s}" fill="${f}" text-anchor="middle">${t}</text>`;
const pad = () => `<g stroke-linejoin="round"><path d="M492 262q4-74 62-74h50q26 0 26 26v48z" fill="#2f2a26" stroke="${COL.chalk}" stroke-width="4"/><path d="M1108 262q-4-74-62-74h-50q-26 0-26 26v48z" fill="#2f2a26" stroke="${COL.chalk}" stroke-width="4"/>${say(565, 236, "L2", 32)}${say(1035, 236, "R2", 32)}
<path d="M478 318q0-46 46-46h108q22 0 22 22v24z" fill="#3a342f" stroke="${COL.chalk}" stroke-width="4"/><path d="M1122 318q0-46-46-46H968q-22 0-22 22v24z" fill="#3a342f" stroke="${COL.chalk}" stroke-width="4"/>${say(570, 306, "L1", 26)}${say(1030, 306, "R1", 26)}
<path d="M520 312h560c62 0 92 46 112 128 26 104 52 262-6 300-52 34-104-18-150-112-14-28-30-40-58-40H622c-28 0-44 12-58 40-46 94-98 146-150 112-58-38-32-196-6-300 20-82 50-128 112-128z" fill="${COL.tar}" stroke="${COL.chalk}" stroke-width="7"/></g>
<rect x="690" y="342" width="220" height="104" rx="16" fill="#2a2522" stroke="${COL.chalk}" stroke-width="3"/>${say(800, 408, "boomont", 46, COL.paint).replace("<text", '<text font-style="italic"')}
<rect x="651" y="352" width="17" height="38" rx="8.500" fill="#6d645a" stroke="${COL.chalk}" stroke-width="3"/><rect x="932" y="352" width="17" height="38" rx="8.500" fill="#6d645a" stroke="${COL.chalk}" stroke-width="3"/>
<path d="M526 364h38v38h38v38h-38v38h-38v-38h-38v-38h38z" fill="#2f2a26" stroke="${COL.chalk}" stroke-width="4" stroke-linejoin="round"/>
${face("tri", 1055, 366)}${face("sq", 1000, 421)}${face("cir", 1110, 421)}${face("x", 1055, 476)}${stick(675, 540)}${stick(925, 540)}`;
// the lines: from the button, around whatever's in the way, out to the words. [side, y of the words, points]
const L = 372, R = 1228, W = {
  l2: ["l", 160, [[510, 214], [456, 160]]], l1: ["l", 262, [[486, 296], [452, 262]]], up: ["l", 364, [[545, 376], [545, 345], [444, 345], [425, 364]]], side: ["l", 470, [[498, 421], [440, 421], [391, 470]]], down: ["l", 588, [[545, 466], [545, 520], [477, 588]]], ls: ["l", 706, [[675, 582], [675, 706]]],
  r2: ["r", 146, [[1090, 214], [1158, 146]]], r1: ["r", 240, [[1114, 296], [1170, 240]]], sq: ["r", 326, [[1000, 400], [1000, 326]]], tri: ["r", 418, [[1078, 366], [1150, 366], [1202, 418]]], cir: ["r", 514, [[1130, 427], [1200, 497], [1205, 514]]], x: ["r", 610, [[1055, 496], [1055, 520], [1145, 610]]], rs: ["r", 706, [[925, 582], [925, 706]]],
  map: ["t", 92, [[659, 362], [659, 150]]], menu: ["t", 92, [[941, 362], [941, 150]]] };
function wide(ink, back) {
  let o = "", t = ""; for (const k in W) {
    const [s, y, p] = W[k], end = s === "l" ? [L + 14, y] : s === "r" ? [R - 14, y] : p[1], d = "M" + [...p, end].map(q => q.join(" ")).join("L"); o += `<path d="${d}" stroke="${back}" stroke-width="13"/><path d="${d}" stroke="${ink}" stroke-width="5"/><circle cx="${p[0][0]}" cy="${p[0][1]}" r="8" fill="${COL.paint}" stroke="${COL.tar}" stroke-width="3"/>`;
    const a = s === "l" ? "end" : s === "r" ? "start" : "middle", x = s === "l" ? L : s === "r" ? R : p[1][0] + (k === "map" ? -90 : 90), [, , big, small] = B[k], top = s === "t" ? 70 : y - 22;
    const lines = small.length > 34 ? small.split(/(?<=\.) /) : small ? [small] : []; t += `<g text-anchor="${a}" fill="${ink}"><text x="${x}" y="${top}" font-size="23" opacity=".8">${name(k)}</text><text x="${x}" y="${top + 34}" font-size="40" font-style="italic">${big}</text>${lines.map((w, i) => `<text x="${x}" y="${top + 60 + i * 25}" font-size="24">${w}</text>`).join("")}</g>`;
  }
  return `<g fill="none" stroke-linejoin="round" stroke-linecap="round">${o}</g>`.replace(/^/, pad()) + t;
}
const STYLE = "font-family=\"'Barlow Condensed','Arial Narrow',sans-serif\" font-weight=\"800\"";
// phones get the bare controller and a list, the words on the big one would be too small to read
const list = () => Object.keys(B).map(k => `<li><b>${B[k][2]}</b><span>${name(k)}${B[k][3] ? `. ${B[k][3]}` : ""}</span></li>`).join("\n        ");
function site() {
  const f = path.join(ROOT, "site/index.html"), s = fs.readFileSync(f, "utf8"), alt = Object.keys(B).map(k => `${name(k)}: ${B[k][2]}${B[k][3] ? `, ${B[k][3]}` : ""}`).join(". ");
  const h = `<!-- pad -->\n      <svg class="padwide" viewBox="0 20 1600 760" ${STYLE} role="img" aria-label="${alt}">${wide(COL.tar, "#c4b7a0")}</svg>\n      <svg class="padbare" viewBox="370 170 860 600" ${STYLE} aria-hidden="true">${pad()}</svg>\n      <ul class="padlist">\n        ${list()}\n      </ul>\n      <!-- /pad -->`;
  const n = s.replace(/<!-- pad -->[\s\S]*<!-- \/pad -->/, () => h); if (n === s && !s.includes(h)) throw Error("no pad comments in site/index.html"); fs.writeFileSync(f, n);
}
async function pic(out) {
  const b64 = f => fs.readFileSync(path.join(ROOT, "site", f)).toString("base64"), { chromium } = require("playwright"), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 1.28 });
  await p.setContent(`<style>${["normal", "italic"].map(s => `@font-face{font-family:'Barlow Condensed';font-weight:800;font-style:${s};src:url(data:font/woff2;base64,${b64(`fonts/barlow-condensed-latin-800-${s}.woff2`)})}`).join("")}
  body{margin:0;width:1600px;height:1200px;background:#c4b7a0 url(data:image/webp;base64,${b64("img/slab.webp")});font:800 40px 'Barlow Condensed';color:${COL.tar};position:relative;overflow:hidden}h1{position:absolute;left:60px;top:44px;margin:0;font:italic 800 112px/.9 'Barlow Condensed'}svg{position:absolute;left:0;top:210px;width:1600px}
  .f{position:absolute;left:0;right:0;bottom:0;height:150px;background:${COL.tar};color:${COL.chalk};display:flex;align-items:center;justify-content:space-between;padding:0 60px;box-sizing:border-box;line-height:1.1}.f b{color:${COL.paint};font-size:84px;font-style:italic}</style>
  <h1>boomont works with a controller</h1><svg viewBox="0 20 1600 800" ${STYLE}>${wide(COL.tar, "#c4b7a0")}</svg><div class="f"><span>playstation name first, xbox name second.<br>guns and punching need cops and missions on, in the pause menu.</span><b>boomont.com</b></div>`);
  await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: out }); await b.close();
}
process.argv[2] ? pic(process.argv[2]) : site();
