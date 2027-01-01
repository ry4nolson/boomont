// ?first. play like normal for half a minute, and it writes down every frame that took too long and what was going on. then it gives you something to copy and paste.
// a container can't tell how long a real phone takes to put a shader together, so this is how we find out (README, "the first ten seconds")
"use strict";
const FIRST = (() => {
  const LONG = 30, log = [], R = requestAnimationFrame.bind(window), why = []; let last = 0, t0 = 0, done = false, was = null, loaded = 0;
  const now = () => { const r = R3.renderer.info; return { prog: r.programs ? r.programs.length : 0, tex: r.memory.textures, geo: r.memory.geometries, calls: r.render.calls, tri: r.render.triangles }; };
  // ms is how long since the last one, js is how much of that was our code. a big gap with hardly any of our code in it means the chip or the browser was busy
  window.requestAnimationFrame = f => R(t => {
    const a = performance.now(); f(t); const js = performance.now() - a; if (done || typeof GAME === "undefined" || typeof R3 === "undefined" || !R3.renderer) return; if (GAME.S.state === "title") { if (!loaded) loaded = a; was = now(); last = a; return; } if (GAME.S.state !== "play") return;
    if (!t0) t0 = last || a; if (js < 1 && a - last < 12) return;      // it skipped this one on purpose
    const q = now(); log.push({ at: a - t0, ms: a - last, js, prog: q.prog - was.prog, tex: q.tex - was.tex, geo: q.geo - was.geo, lv: MAIN.level, soft: MAIN.soft, mph: car === player ? -1 : Math.round(Math.hypot(car.vx, car.vy) * 2.237), town: TOWNS.all.some(w => w.busy) ? 1 : 0, shop: SHOP.open ? 1 : 0 }); was = q; last = a; if (a - t0 > LONG * 1000) { done = true; tell(); }
  });
  function tell() {
    const g = R3.renderer.getContext(), x = g.getExtension("WEBGL_debug_renderer_info"), T = ["boomont, the first " + LONG + " seconds", (x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : "?") + (g.getExtension("KHR_parallel_shader_compile") ? ", makes shaders on the side" : ", makes shaders in line"), `${innerWidth}x${innerHeight} at ${devicePixelRatio}, title was up after ${(loaded / 1000).toFixed(1)} s, played ${((t0 - loaded) / 1000).toFixed(1)} s later`, "", "second: frames, average ms, ours, worst, mph, level"];
    for (let s = 0; s < LONG; s++) { const l = log.filter(q => q.at >= s * 1000 && q.at < s * 1000 + 1000); if (!l.length) { T.push(`${s}: nothing`); continue; } const av = k => l.reduce((a, q) => a + q[k], 0) / l.length; T.push(`${s}: ${l.length}, ${av("ms").toFixed(0)}, ${av("js").toFixed(0)}, ${Math.max(...l.map(q => q.ms)).toFixed(0)}, ${l[l.length - 1].mph < 0 ? "on foot" : l[l.length - 1].mph}, ${l[l.length - 1].lv}/${l[l.length - 1].soft}`); }
    T.push("", "the longest ones"); for (const q of [...log].sort((a, b) => b.ms - a.ms).slice(0, 20).sort((a, b) => a.at - b.at)) { const i = log.indexOf(q), p = log[i - 1]; T.push(`${(q.at / 1000).toFixed(2)} s: ${q.ms.toFixed(0)} ms. ours ${p ? p.js.toFixed(0) : "?"} then ${q.js.toFixed(0)}. new shaders ${(p ? p.prog : 0) + q.prog}, pictures ${(p ? p.tex : 0) + q.tex}, shapes ${(p ? p.geo : 0) + q.geo}${q.town ? ", a town's going up" : ""}${q.shop ? ", shop's open" : ""}`); }
    const text = T.join("\n"), p = document.createElement("div"), pre = document.createElement("pre"), b = document.createElement("button"); p.style.cssText = "position:fixed;inset:0;z-index:99;overflow:auto;background:#09090c;padding:60px 6vw;user-select:text;-webkit-user-select:text;"; pre.style.cssText = "font:14px/1.45 monospace;white-space:pre-wrap;color:#ddd;"; b.style.cssText = "background:#ffb03a;color:#15130f;border-radius:8px;font-size:24px;font-weight:800;padding:10px 22px;"; b.textContent = "copy it"; pre.textContent = text;
    b.onclick = async () => { try { await navigator.clipboard.writeText(text); b.textContent = "copied. paste it in the chat"; } catch (e) { getSelection().selectAllChildren(pre); b.textContent = "couldn't. it's highlighted, copy it yourself"; } }; p.append(b, pre); document.body.append(p); FIRST.text = text;
  }
  return { text: "" };
})();
