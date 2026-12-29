// runs each version through the same steps, writes down the numbers, goes on to the next one
import { load, crowd, apple } from "./core.js";
const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search), KEY = "boomont-fair", quick = +Q.get("quick") || 0, sleep = ms => new Promise(r => setTimeout(r, ms)), say = t => { $("say").textContent = t; };
const ARMS = { piece: "1. webgl, how the game does it now", bunch: "2. webgl, our code throws out everything it can", swap: "3. webgpu, straight swap", chip: "4. webgpu, the chip decides", hidden: "5. webgpu, the chip decides, and skips what's behind buildings", again: "1 again, to see if the heat slowed it down" }, ORDER = ["piece", "bunch", "swap", "chip", "hidden", "again"];
const STEPS = [{ n: "behind the car", c: [80, 60] }, { n: "driver's seat, with the mirror", c: [80, 60], o: { mirror: 1 } }, { n: "only one pixel drawn", c: [80, 60], o: { cut: 1 } }, { n: "no smooth edges", c: [80, 60], s: 1 }, { n: "2 step smooth edges, webgl only", c: [80, 60], s: 2, only: "piece" }, { n: "400 cars, 300 people", c: [400, 300] }];
const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, save = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { } };
const mid = l => { const s = [...l].sort((a, b) => a - b); return s[s.length >> 1] || 0; }, mean = l => l.reduce((a, b) => a + b, 0) / (l.length || 1), r1 = v => Math.round(v * 10) / 10;
function trip(S, t) { const q = S.cam.q, yaw0 = Math.atan2(2 * (q[3] * q[1] + q[0] * q[2]), 1 - 2 * (q[0] * q[0] + q[1] * q[1])), pitch = Math.asin(2 * (q[3] * q[0] - q[1] * q[2])), d = 12 * Math.sin(t * 0.5); return { p: [S.cam.p[0] - Math.sin(yaw0) * d, S.cam.p[1], S.cam.p[2] - Math.cos(yaw0) * d], yaw: yaw0 + 0.4 * Math.sin(t * 0.37), pitch }; }

async function run(id, all) {
  const how = id === "again" ? "piece" : id, canvas = document.createElement("canvas"); canvas.id = "gl"; document.body.prepend(canvas); const out = { steps: [] }; const keep = () => { const o = saved(); o[id] = out; save(o); }; globalThis.NOTE = (t, took) => { out.at = t; out.took = took; keep(); }; $("stop").hidden = false; $("stop").onclick = () => { location.href = location.pathname + "?done=1"; }; let lock = null; try { lock = await navigator.wakeLock.request("screen"); } catch { }
  try {
    globalThis.SALT = String(1000 + Math.random() * 8999 | 0); say("getting the blocks..."); const D = await load(); say(`starting ${ARMS[id].slice(3)}...`); const t0 = performance.now(), A = await (await import(how === "piece" || how === "bunch" ? "./gl.js" : "./gpu.js")).make(D, canvas, how, say), k = Math.min(devicePixelRatio || 1, 2) * 0.8, w = Math.round(innerWidth * k), h = Math.round(innerHeight * k); D.drop(); canvas.width = w; canvas.height = h; out.px = [w, h];
    const crowds = {}, put = async c => { let K = crowds[c]; if (!K) { K = crowds[c] = crowd(D, ...c); for (let i = 0; i < 60; i++) K.step(1 / 30); K.held = [K.src.slice(), K.th.bones.slice()]; } await A.crowd(K); return K; }; await A.size(w, h, 4); let C = await put(STEPS[0].c); C.step(1 / 60); A.frame(trip(D.J, 0)); await A.fence(); out.start = Math.round(performance.now() - t0); out.built = Math.round(A.built); out.took = A.took; out.multi = A.multi; out.small = A.small;
    let away = false, smooth = 4, now = STEPS[0].c; document.addEventListener("visibilitychange", () => { if (document.hidden) away = true; });
    const once = async s => {
      say(`${ARMS[id]}\n${s.n}`); let t = 0; const gaps = [], code = [], mind = [], warm = quick ? 200 : 1000, long = quick ? 500 : 3000;
      await new Promise((ok, no) => { let last = 0, from = 0; const owed = [], go = n => { try { from ||= n; while (owed.length && owed[0].done) owed.shift(); if (owed.length > 2) { requestAnimationFrame(go); return; }      // the chip's behind, so wait. piling frames up locked an ipad once
        const dt = Math.min(0.05, Math.max(0.004, (n - last) / 1000 || 0.016)); t += dt; const z = performance.now(); C.step(dt); const a = performance.now(); A.frame(trip(D.J, t), s.o); const b = performance.now(); owed.push(A.mark()); if (n > from + warm && last) { gaps.push(n - last); code.push(b - a); mind.push(a - z); } last = n; n < from + warm + long || gaps.length < 3 ? requestAnimationFrame(go) : ok(); } catch (e) { no(e); } }; requestAnimationFrame(go); });
      // then nonstop, never more than four frames going at once, off screen. the chip's busy the whole time, so this is what a frame really costs. the same 40 spots for everybody
      C.src.set(C.held[0]); C.th.bones.set(C.held[1]);      // everybody stands in the same place for this part
      const jobs = [], go = async (n, ms) => { const a = performance.now(); let i = 0; for (; i < n && performance.now() - a < ms; i++) { A.frame(trip(D.J, i * 17 % 40 * 0.6), { ...s.o, off: 1 }); jobs.push(A.fence()); if (jobs.length > 3) await jobs.shift(); } await Promise.all(jobs.splice(0)); return (performance.now() - a) / i; };
      await go(quick ? 2 : 20, 1000); const parts = []; for (let i = 0; i < (quick ? 1 : 3); i++) parts.push(await go(quick ? 4 : 40, 1500)); A.frame(trip(D.J, 0), s.o); const inf = await A.info();
      return { n: s.n, fps: r1(1000 / mean(gaps)), code: r1(mid(code)), mind: r1(mid(mind)), busy: r1(mid(parts)), from: r1(Math.min(...parts)), to: r1(Math.max(...parts)), calls: inf.calls, tris: Math.round(inf.tris / 1e4) / 100 };
    };
    for (const s of id === "again" ? STEPS.slice(0, 1) : STEPS) { if (s.only && s.only !== id) continue; if (`${s.c}` !== `${now}`) { C = await put(s.c); now = s.c; } if ((s.s || 4) !== smooth) { smooth = s.s || 4; await A.size(w, h, how === "piece" || how === "bunch" ? smooth === 1 ? 0 : smooth : smooth); }
      for (; ;) { while (document.hidden) await sleep(300); away = false; const r = await once(s); if (away) continue; out.steps.push(r); keep(); console.log("step " + JSON.stringify(r)); break; } }
    if (A.errs && A.errs.length) out.error = A.errs[0].slice(0, 400);
  } catch (e) { console.error(e); out.error = String(e.message || e).slice(0, 600); }
  delete out.at;  if (lock) lock.release().catch(() => { }); const o = saved(); o[id] = out; save(o); window.done = out; if (Q.has("stay")) return;
  const next = all && ORDER[ORDER.indexOf(id) + 1]; location.replace(location.pathname + (next ? `?arm=${next}&all=1${quick ? "&quick=1" : ""}` : "?done=1"));
}

function chip() { try { const g = document.createElement("canvas").getContext("webgl2"), e = g.getExtension("WEBGL_debug_renderer_info"), n = g.getParameter(e.UNMASKED_RENDERER_WEBGL); g.getExtension("WEBGL_lose_context").loseContext(); return n; } catch { return "no webgl"; } }
function text(o) {
  const l = ["boomont webgpu, round two", navigator.userAgent.replace(/^.*?\(([^)]*)\).*?(Chrome\/\d+|Version\/\S+|Firefox\/\d+).*$/, "$1, $2"), `${innerWidth}x${innerHeight} at ${devicePixelRatio}, ${navigator.hardwareConcurrency} cores`, chip(), "", ...answer(o)], s = o.start; if (s) l.push("", `round one's webgpu starting up: ${s.error || ""} ${s.total} ms, ${s.pipes} shaders (${s.salted} made new), ${s.text}k of text, ${s.pics} pictures`, `asked for at ${(s.asked || []).join(" ")}, ready at ${(s.ready || []).join(" ")}`);
  for (const id of ORDER) { const r = o[id]; if (!r) continue; l.push("", `${ARMS[id]}. ${r.start ? `up in ${r.start} ms, shaders ${r.built}, ` : "never got going. "}${(r.px || []).join("x")}${r.multi === false ? ", no multi draw" : ""}${r.small === false ? ", no small colors" : ""}`); if (r.took) l.push("shaders: " + Object.entries(r.took).map(([k, v]) => `${k} ${v}`).join(", ")); if (r.error) l.push("broke: " + r.error); if (r.at) l.push("never finished. last thing: " + r.at); for (const s of r.steps) l.push(`${s.n}: ${s.fps} fps, nonstop ${s.busy} ms (${s.from} to ${s.to}), our code ${s.code}, traffic ${s.mind}, ${s.calls} draws, ${s.tris}m`); } return l.join("\n");
}
// the one that matters: webgpu at its best against webgl at its best, same picture
function answer(o) {
  const ms = (k, n) => o[k]?.steps.find(s => s.n === n)?.busy, best = (l, n) => l.map(k => [ms(k, n), k]).filter(v => v[0]).sort((a, b) => a[0] - b[0])[0], out = [];
  for (const s of STEPS.filter(s => /^(behind|driver|400)/.test(s.n))) { const a = best(["piece", "bunch"], s.n), b = best(["chip", "hidden"], s.n); if (!a || !b) continue; const p = Math.round((1 - b[0] / a[0]) * 100); out.push(`${s.n}: webgl's best ${a[0]} ms a frame, webgpu's best ${b[0]}. webgpu takes ${Math.abs(p)}% ${p < 0 ? "more" : "less"} time.`); } return out;
}
function table(o) {
  for (const l of answer(o)) { const p = document.createElement("p"); p.textContent = l; $("answer").append(p); }
  const ids = ORDER.filter(k => o[k]), T = $("table"), row = (l, h) => { const r = T.insertRow(); l.forEach((v, i) => { const d = document.createElement(h || !i ? "th" : "td"); d.textContent = v; r.append(d); }); }, find = (k, n) => o[k].steps.find(s => s.n === n);
  for (const [t, f] of [["ms a frame, running nonstop. lower's better", s => s.busy], ["frames a second", s => s.fps], ["our code, ms a frame", s => s.code], ["triangles, millions", s => s.tris]]) { row([t, ...ids.map(k => ARMS[k])], 1); for (const s of STEPS) if (ids.some(k => find(k, s.n))) row([s.n, ...ids.map(k => { const r = find(k, s.n); return r ? `${f(r)}` : "-"; })]); }
  for (const k of ids) if (o[k].error) { const p = document.createElement("p"); p.textContent = `${ARMS[k]} broke: ${o[k].error}`; $("results").append(p); }
}
if (apple()) { $("home").hidden = false; $("all").hidden = $("each").hidden = true; const p = document.createElement("p"); p.textContent = "not on an iphone or ipad. this test made an old ipad reboot, so it won't start here."; $("home").prepend(p); }
else if (ORDER.includes(Q.get("arm"))) run(Q.get("arm"), Q.has("all"));
else {
  const o = saved(); $("home").hidden = false; $("all").onclick = () => { save({}); location.href = navigator.gpu ? "start.html?all=1" + (quick ? "&quick2=1" : "") : "?arm=piece&all=1"; };
  const left = ORDER.find(k => !(o[k] && o[k].steps.length)); if (o.piece && o.piece.steps.length && left) { const b = $("more"); b.hidden = false; b.onclick = () => { location.href = `?arm=${left}&all=1`; }; }
  for (const id of ORDER.slice(0, 5)) { const b = document.createElement("button"); b.textContent = ARMS[id]; b.className = "small"; b.onclick = () => { location.href = `?arm=${id}`; }; $("each").append(b); }
  if (Object.keys(o).length) { $("results").hidden = false; table(o); const s = text(o); $("raw").value = s; $("copy").onclick = async () => { try { await navigator.clipboard.writeText(s); $("copy").textContent = "copied"; } catch { $("raw").focus(); $("raw").select(); $("copy").textContent = "hold down on the numbers to copy them"; } }; }
}
