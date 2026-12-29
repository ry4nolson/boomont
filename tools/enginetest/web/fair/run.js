// runs each version through the same steps, writes down the numbers, goes on to the next one
import { load, crowd, apple } from "./core.js";
const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search), KEY = "boomont-fair-2", quick = +Q.get("quick") || 0, sleep = ms => new Promise(r => setTimeout(r, ms)), say = t => { $("say").textContent = t; };
// there and back again, so a phone that's heating up is as unfair to one as it is to the other
const HOW = {
  now: { t: "webgl, how the game does it now", how: "piece", s: 2 }, pre: { t: "webgl at its best, shapes first and paint after", how: "pre", s: 0 }, soft: { t: "webgl at its best, edges smoothed in the finished picture", how: "soft", s: 0 }, canvas: { t: "webgl at its best, edges smoothed by the browser", how: "canvas", s: 4 }, swap: { t: "webgpu", how: "swap", s: 4 }
}, ORDER = ["now", "soft", "pre", "canvas", "swap", "swap2", "canvas2", "pre2", "soft2", "now2"], base = id => id.replace("2", ""), name = id => HOW[base(id)].t + (id.endsWith("2") ? ", second go" : ""), isGL = id => base(id) !== "swap";
const STEPS = [{ n: "light paint" }, { n: "paint as heavy as the real game's", heavy: 1 }], GOAL = 40;
const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, save = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { } };
const mid = l => { const s = [...l].sort((a, b) => a - b); return s[s.length >> 1] || 0; }, mean = l => l.reduce((a, b) => a + b, 0) / (l.length || 1), r1 = v => Math.round(v * 10) / 10;
function trip(S, t) { const q = S.cam.q, yaw0 = Math.atan2(2 * (q[3] * q[1] + q[0] * q[2]), 1 - 2 * (q[0] * q[0] + q[1] * q[1])), pitch = Math.asin(2 * (q[3] * q[0] - q[1] * q[2])), d = 12 * Math.sin(t * 0.5); return { p: [S.cam.p[0] - Math.sin(yaw0) * d, S.cam.p[1], S.cam.p[2] - Math.cos(yaw0) * d], yaw: yaw0 + 0.4 * Math.sin(t * 0.37), pitch }; }

async function run(id, all) {
  const { how, s: smooth } = HOW[base(id)], canvas = document.createElement("canvas"); canvas.id = "gl"; document.body.prepend(canvas); const out = { steps: [] }; const keep = () => { const o = saved(); o[id] = out; save(o); }; globalThis.NOTE = (t, took) => { out.at = t; out.took = took; keep(); }; $("stop").hidden = false; $("stop").onclick = () => { location.href = location.pathname + "?done=1"; }; let lock = null; try { lock = await navigator.wakeLock.request("screen"); } catch { }
  try {
    // the first one picks the size and everybody after draws that size. turn the phone and it waits
    const first = saved(); let [w, h] = first.px || []; if (!w) { const k = Math.min(devicePixelRatio || 1, 2) * 0.8; w = Math.round(innerWidth * k); h = Math.round(innerHeight * k); first.px = [w, h]; save(first); } const turned = () => (innerWidth > innerHeight) !== (w > h), ready = async () => { while (document.hidden || turned()) { if (turned()) say("turn it back how it was, so everything gets drawn the same size"); await sleep(300); } }; await ready();
    globalThis.SALT = String(1000 + Math.random() * 8999 | 0); say("getting the blocks..."); const D = await load(); say(`starting ${name(id)}...`); const t0 = performance.now(), A = await (await import(isGL(id) ? "./gl.js" : "./gpu.js")).make(D, canvas, how, say); D.drop(); canvas.width = w; canvas.height = h; out.px = [w, h];
    const C = crowd(D, 80, 60); for (let i = 0; i < 60; i++) C.step(1 / 30); const held = [C.src.slice(), C.th.bones.slice()], hold = () => { C.src.set(held[0]); C.th.bones.set(held[1]); }; await A.crowd(C); await A.size(w, h, smooth); C.step(1 / 60); A.frame(trip(D.J, 0)); await A.fence(); out.start = Math.round(performance.now() - t0); out.built = Math.round(A.built); out.steps4 = A.steps;
    let away = false; document.addEventListener("visibilitychange", () => { if (document.hidden) away = true; }); addEventListener("resize", () => { if (turned()) away = true; });
    // nonstop, never more than four frames going at once, off screen. the chip's busy the whole time, so this is what a frame really costs. the same spots and the same crowd for everybody
    const jobs = [], go = async (n, o) => { const a = performance.now(); for (let i = 0; i < n; i++) { A.frame(trip(D.J, i * 17 % 40 * 0.6), { ...o, off: 1 }); jobs.push(A.fence()); if (jobs.length > 3) await jobs.shift(); } await Promise.all(jobs.splice(0)); return (performance.now() - a) / n; };
    // how much extra paint makes this phone sweat like the real game does. worked out once, on the first one, then it's the same for everybody
    let heavy = quick ? 3 : saved().heavy; if (heavy === undefined) { for (; ;) { await ready(); away = false; say("seeing how much paint it takes..."); hold(); await go(20, {}); const a = await go(40, {}), b = await go(40, { heavy: 24 }); if (away) continue; heavy = Math.max(1, Math.min(600, Math.round((GOAL - a) / Math.max(0.01, b - a) * 24))); break; } const o = saved(); o.heavy = heavy; save(o); }
    const once = async s => {
      say(`${name(id)}\n${s.n}`); let t = 0; const o = { heavy: s.heavy ? heavy : 0 }, gaps = [], code = [], warm = quick ? 200 : 700, long = quick ? 400 : 2000;
      await new Promise((ok, no) => { let last = 0, from = 0; const owed = [], tick = n => { try { from ||= n; while (owed.length && owed[0].done) owed.shift(); if (owed.length > 2) { requestAnimationFrame(tick); return; }      // the chip's behind, so wait. piling frames up locked an ipad once
        const dt = Math.min(0.05, Math.max(0.004, (n - last) / 1000 || 0.016)); t += dt; C.step(dt); const a = performance.now(); A.frame(trip(D.J, t), o); const b = performance.now(); owed.push(A.mark()); if (n > from + warm && last) { gaps.push(n - last); code.push(b - a); } last = n; n < from + warm + long || gaps.length < 3 ? requestAnimationFrame(tick) : ok(); } catch (e) { no(e); } }; requestAnimationFrame(tick); });
      hold(); await go(quick ? 2 : 12, o); const parts = []; for (let i = 0; i < (quick ? 1 : 3); i++) parts.push(await go(quick ? 4 : 40, o)); A.frame(trip(D.J, 0), o); const inf = await A.info();
      return { n: s.n, fps: r1(1000 / mean(gaps)), code: r1(mid(code)), busy: r1(mid(parts)), from: r1(Math.min(...parts)), to: r1(Math.max(...parts)), calls: inf.calls, tris: Math.round(inf.tris / 1e4) / 100 };
    };
    for (const s of STEPS) for (; ;) { await ready(); away = false; const r = await once(s); if (away) continue; out.steps.push(r); keep(); console.log("step " + JSON.stringify(r)); break; }
    if (A.errs && A.errs.length) out.error = A.errs[0].slice(0, 400); if (A.gl && A.gl.getError()) out.error = "webgl complained"; if (A.gl && A.gl.isContextLost()) out.error = "webgl quit on us";
  } catch (e) { console.error(e); out.error = String(e.message || e).slice(0, 600); }
  delete out.at; delete out.took; if (lock) lock.release().catch(() => { }); const o = saved(); o[id] = out; save(o); window.done = out; if (Q.has("stay")) return;
  const next = all && ORDER[ORDER.indexOf(id) + 1]; location.replace(next ? `${location.pathname}?arm=${next}&all=1${quick ? "&quick=1" : ""}` : all && navigator.gpu ? "start.html" : location.pathname + "?done=1");
}

function chip() { try { const g = document.createElement("canvas").getContext("webgl2"), e = g.getExtension("WEBGL_debug_renderer_info"), n = g.getParameter(e.UNMASKED_RENDERER_WEBGL); g.getExtension("WEBGL_lose_context").loseContext(); return n; } catch { return "no webgl"; } }
function text(o) {
  const l = ["boomont webgpu, round three", navigator.userAgent.replace(/^.*?\(([^)]*)\).*?(Chrome\/\d+|Version\/\S+|Firefox\/\d+).*$/, "$1, $2"), `everything drawn ${(o.px || []).join("x")}, extra paint ${o.heavy ?? "none yet"}`, chip(), "", ...answer(o)], s = o.start; if (s) l.push("", `three.js's webgpu starting up: ${s.error || ""} ${s.total} ms`, ...(s.marks || []));
  for (const id of ORDER) { const r = o[id]; if (!r) continue; l.push("", `${name(id)}. ${r.start ? `up in ${r.start} ms, shaders ${r.built}` : "never got going"}${r.steps4 ? `, ${r.steps4} step edges` : ""}`); if (r.error) l.push("broke: " + r.error); if (r.at) l.push("never finished. last thing: " + r.at); for (const s of r.steps) l.push(`${s.n}: nonstop ${s.busy} ms (${s.from} to ${s.to}), ${s.fps} fps, our code ${s.code}, ${s.calls} draws, ${s.tris}m`); } return l.join("\n");
}
// both goes of each one, averaged. everybody drew the same size, or they wouldn't be in here
function answer(o) {
  const out = []; for (const s of STEPS) { const both = k => [k, k + "2"].map(q => o[q] && !o[q].error && `${o[q].px}` === `${o.px}` && o[q].steps.find(v => v.n === s.n)?.busy).filter(Boolean), A = {}; for (const k in HOW) { const b = both(k); if (b.length) A[k] = r1(mean(b)); } if (!A.swap || !A.now) continue;
    const less = (a, b) => { const p = Math.round((1 - a / b) * 100); return `${Math.abs(p)}% ${p < 0 ? "more" : "less"}`; }, gl = ["soft", "pre", "canvas"].filter(k => A[k]).sort((a, b) => A[a] - A[b])[0]; out.push(`${s.n}: the game now ${A.now} ms a frame, webgpu ${A.swap}, that's ${less(A.swap, A.now)}.${gl ? ` webgl's best ${A[gl]}, so webgpu's ${less(A.swap, A[gl])} than that.` : ""}`); } return out;
}
function table(o) {
  for (const l of answer(o)) { const p = document.createElement("p"); p.textContent = l; $("answer").append(p); }
  const T = $("table"), row = (l, h) => { const r = T.insertRow(); l.forEach((v, i) => { const d = document.createElement(h || !i ? "th" : "td"); d.textContent = v; r.append(d); }); };
  for (const s of STEPS) { row([`${s.n}, ms a frame. lower's better`, "first go", "second go"], 1); for (const k in HOW) row([HOW[k].t, ...[k, k + "2"].map(q => o[q]?.steps.find(v => v.n === s.n)?.busy ?? "-")]); }
  for (const k of ORDER) if (o[k]?.error) { const p = document.createElement("p"); p.textContent = `${name(k)} broke: ${o[k].error}`; $("results").append(p); }
}
if (apple()) { $("home").hidden = false; $("all").hidden = true; const p = document.createElement("p"); p.textContent = "not on an iphone or ipad. this test made an old ipad reboot, so it won't start here."; $("home").prepend(p); }
else if (ORDER.includes(Q.get("arm"))) run(Q.get("arm"), Q.has("all"));
else {
  const o = saved(); $("home").hidden = false; $("all").onclick = () => { save({}); location.href = "?arm=now&all=1" + (quick ? "&quick=1" : ""); };
  const left = ORDER.find(k => !(o[k] && o[k].steps.length)); if (o.now && o.now.steps.length && left) { const b = $("more"); b.hidden = false; b.onclick = () => { location.href = `?arm=${left}&all=1`; }; }
  if (Object.keys(o).length) { $("results").hidden = false; table(o); const s = text(o); $("raw").value = s; $("copy").onclick = async () => { try { await navigator.clipboard.writeText(s); $("copy").textContent = "copied"; } catch { $("raw").focus(); $("raw").select(); $("copy").textContent = "hold down on the numbers to copy them"; } }; }
}
