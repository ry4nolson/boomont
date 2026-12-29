// loads the pack, runs one version through the steps, writes down the numbers, goes on to the next one
import { make } from "./draw-three.js";
const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search), KEY = "boomont-engine-test", say = t => { $("say").textContent = t; };
export const ARMS = {
  gl: { name: "1. three.js, how the game is now", lib: ["three-158.min.js"], logic: "js" }, rust: { name: "2. three.js, npc and traffic logic in rust", lib: ["three-158.min.js", "sim.wasm"], logic: "rust" },
  gpu: { name: "3. newest three.js on webgpu", lib: ["three-188-webgpu.min.js"], logic: "js" }, bevy: { name: "4. bevy, rust, webgpu", lib: ["bevy.js", "bevy.wasm.bin"], logic: "rust" },
  again: { name: "1 again, to see if the heat slowed it down", lib: ["three-158.min.js"], logic: "js", extra: 1, short: 1 },
  gl188: { name: "extra: newest three.js, still webgl", lib: ["three-188-webgl.min.js"], logic: "js", extra: 1 }, tidy: { name: "extra: how it is now, logic tidied up but still javascript", lib: ["three-158.min.js"], logic: "tidy", extra: 1 },
};
const ORDER = ["gl", "rust", "gpu", "bevy", "again"], CROWDS = [[24, 24], [80, 60], [200, 150], [400, 300], [800, 600], [1600, 1200]], sleep = ms => new Promise(r => setTimeout(r, ms));
const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, save = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { } }; const memory = {};
const get = async (f, what) => { const r = await fetch(f); if (!r.ok) throw new Error(`couldn't get ${f}, ${r.status}`); return r[what || "arrayBuffer"](); };
// the big files are squeezed ahead of time, so the size is the same no matter who's serving them. some places unsqueeze them on the way, so look first
const unzip = async f => { const b = await get(f), h = new Uint8Array(b, 0, 2); return h[0] === 31 && h[1] === 139 ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : b; };
const pic = async f => createImageBitmap(await (await fetch(f)).blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }), script = f => new Promise((ok, no) => { const s = document.createElement("script"); s.src = f; s.onload = ok; s.onerror = () => no(new Error("couldn't get " + f)); document.head.append(s); });

// down the street and back, looking around a little. the same trip in every version
export function trip(S, t) { const q = S.cam.q, yaw0 = Math.atan2(2 * (q[3] * q[1] + q[0] * q[2]), 1 - 2 * (q[0] * q[0] + q[1] * q[1])), pitch = Math.asin(Math.max(-1, Math.min(1, 2 * (q[3] * q[0] - q[1] * q[2])))), d = 12 * Math.sin(t * 0.5), yaw = yaw0 + 0.4 * Math.sin(t * 0.37); return { p: [S.cam.p[0] - Math.sin(yaw0) * d, S.cam.p[1], S.cam.p[2] - Math.cos(yaw0) * d], yaw, pitch }; }

let device = null; if (navigator.gpu) { const P = GPUAdapter.prototype, go = P.requestDevice; P.requestDevice = async function (...a) { return device = await go.apply(this, a); }; }

export async function build(id, canvas) {
  const A = ARMS[id]; say("getting the blocks...");
  const [S, bin, folk] = await Promise.all([get("pack/scene.json", "json"), unzip("pack/scene.bin"), unzip("pack/folk.bin")]); const [pics, faces, leaves] = await Promise.all([Promise.all(S.tex.map((_, i) => pic(`pack/t${i}.webp`))), Promise.all(S.folk.kinds.map(k => pic(`pack/people-${k.name}.webp`))), pic("pack/leaves.webp")]), W = WORLD(S, bin, folk);
  say("starting " + A.name.slice(3) + "..."); const t0 = performance.now(); let arm;
  if (id === "bevy") arm = await (await import("./arm-bevy.js")).make({ canvas, S, bin, folk, pics, faces, leaves, W, unzip });
  else {
    const gpu = id === "gpu"; let T, tsl; if (gpu) { T = await import("./three-188-webgpu.min.js"); tsl = T.tsl; } else if (id === "gl188") T = await import("./three-188-webgl.min.js"); else { await script("three-158.min.js"); T = window.THREE; }
    const mod = A.logic === "rust" ? await WebAssembly.compile(await get("sim.wasm")) : null, D = await make({ T, tsl, gpu, canvas, S, bin, folk, pics, faces, leaves }); let th;
    arm = { think: 0, D, size: D.size, twice: D.twice, info: D.info, async crowd(c, p) { th = mod ? await THINK_WASM(mod, W, c, p) : (A.logic === "tidy" ? THINK_TIDY : THINK_JS)(W, c, p); D.crowd(th); }, frame(dt, c) { D.look(c); const a = performance.now(); th.step(dt / 2); th.step(dt / 2); th.pose(dt); th.place(); th.sift(D.E, D.F); this.think = performance.now() - a; D.draw(); } };
    if (!gpu) { const gl = D.renderer.getContext(), px = new Uint8Array(4); arm.wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
  }
  if (!arm.wait) arm.wait = () => device.queue.onSubmittedWorkDone(); arm.S = S; window.WORLD_ = W; arm.t0 = t0; return arm;
}

const mid = l => { const s = [...l].sort((a, b) => a - b); return s[s.length >> 1] || 0; }, high = l => { const s = [...l].sort((a, b) => a - b); return s[Math.floor(s.length * 0.95)] || 0; }, mean = l => l.reduce((a, b) => a + b, 0) / l.length, r1 = v => Math.round(v * 10) / 10;
const phone = matchMedia("(pointer: coarse)").matches, SHARP = 0.8; let W_ = 0, H_ = 0;
function sizeTo(arm, canvas, k) { const d = Math.min(devicePixelRatio || 1, 2) * k; W_ = Math.round(innerWidth * d); H_ = Math.round(innerHeight * d); canvas.width = W_; canvas.height = H_; arm.size(W_, H_); }

async function run(id, all) {
  const canvas = document.createElement("canvas"); canvas.id = "gl"; document.body.prepend(canvas); document.body.className = "going"; const out = { id, steps: [] }, quick = +Q.get("quick") || 0; let lock = null; try { lock = await navigator.wakeLock.request("screen"); } catch { }
  try {
    if ((id === "gpu" || id === "bevy") && !navigator.gpu) throw new Error("this browser doesn't have webgpu");
    const arm = await build(id, canvas); window.arm = arm; let t = 0, errs = 0; sizeTo(arm, canvas, SHARP); const list = ARMS[id].short ? [CROWDS[1]] : CROWDS; await arm.crowd(...list[0]); { let had = -9, same = 0; while (same < 3 && performance.now() - arm.t0 < 30000) { arm.frame(1 / 240, trip(arm.S, 0)); await arm.wait(); const n = arm.info().calls; same = Math.abs(n - had) < 3 ? same + 1 : 0; had = n; if (id === "bevy") await sleep(5); } }      // up means everything's showing. bevy leaves things out till their shaders are ready
    out.start = Math.round(performance.now() - arm.t0); out.px = [W_, H_];
    let away = document.hidden; document.addEventListener("visibilitychange", () => { if (document.hidden) away = true; });
    // if somebody looked away the browser quit drawing and the numbers are junk, so wait for them and do that step over
    const step = async (...a) => { for (; ;) { while (document.hidden) await sleep(300); away = false; const s = await once(...a); if (away) continue; out.steps.push(s); console.log("step " + JSON.stringify(s)); return s; } };
    const once = async (name, c, p) => {
      say(`${ARMS[id].name}\n${name}`); t = 0; const gaps = [], think = [], code = []; let last = 0, end = 0, from = 0; const warm = quick ? 200 : 1500, long = quick ? 600 : 5000;
      await new Promise((ok, no) => { const go = now => { try { if (!from) { from = now; end = now + warm + long; } const a = performance.now(), dt = Math.min(0.05, Math.max(0.004, (now - last) / 1000 || 0.016)); t += dt; arm.frame(dt, trip(arm.S, t)); const b = performance.now(); if (now > from + warm && last) { gaps.push(now - last); think.push(arm.think); code.push(b - a); } last = now; now < end || gaps.length < 3 ? requestAnimationFrame(go) : ok(); } catch (e) { no(e); } }; requestAnimationFrame(go); });
      // then as fast as it'll go, from the same 40 spots every time, waiting on the graphics chip after each. screens stop at 60, this doesn't
      const flat = [], calls = [], tris = [], n = quick ? 3 : 40, till = performance.now() + 5000, at = i => trip(arm.S, i * 17 % 40 * 0.6); for (let i = 0; i < n && performance.now() < till; i++) { const a = performance.now(); arm.frame(1 / 60, at(i)); await arm.wait(); flat.push(performance.now() - a); if (id !== "bevy") { const c = arm.info(); calls.push(c.calls); tris.push(c.tris); } }
      if (id === "bevy") for (let i = 0; i < (quick ? 1 : 12); i++) { arm.last = at(i); const c = arm.info(); calls.push(c.calls); tris.push(c.tris); await arm.wait(); }
      const s = { name, cars: c, people: p, fps: r1(1000 / mean(gaps)), slow: r1(high(gaps)), think: r1(mid(think)), draw: r1(mid(code) - mid(think)), flat: r1(mid(flat)), calls: Math.round(mean(calls)), tris: r1(mean(tris) / 1e6) }; return s;
    };
    let first = 1; for (const [c, p] of list) { if (!first) await arm.crowd(c, p); first = 0; const s = await step(`${c} cars, ${p} people`, c, p); if (s.fps < 15 && !quick) break; if (quick === 2) break; }
    if (!ARMS[id].short) { await arm.crowd(80, 60); if (quick !== 2) { sizeTo(arm, canvas, 1); await step("sharper, 80 cars", 80, 60); sizeTo(arm, canvas, SHARP); } arm.twice(true); await step("every building twice, 80 cars", 80, 60); arm.twice(false); }
  } catch (e) { console.error(e); out.error = String(e.message || e); }
  if (lock) lock.release().catch(() => { }); const o = saved(); o[id] = out; save(o); memory[id] = out; window.done = out; if (Q.has("stay")) return;
  const next = all && ORDER[ORDER.indexOf(id) + 1]; location.replace(location.pathname + (next ? `?arm=${next}&all=1` : "?done=1") + (quick ? "&quick=" + quick : ""));
}

function text(o) {
  const L = [`boomont engine test`, navigator.userAgent.replace(/^.*?\(([^)]*)\).*?(Chrome\/\d+|Version\/\S+|Firefox\/\d+).*$/, "$1, $2"), `${innerWidth}x${innerHeight} at ${devicePixelRatio}, ${navigator.hardwareConcurrency} cores`, chip()];
  for (const id in ARMS) { const r = o[id]; if (!r) continue; L.push("", `${ARMS[id].name}. ${kb(id)} of code, up in ${((r.start || 0) / 1000).toFixed(1)} s, ${(r.px || []).join("x")}`); if (r.error) L.push("broke: " + r.error); for (const s of r.steps) L.push(`${s.name}: ${s.fps} fps, slow ${s.slow}, thinking ${s.think}, drawing ${s.draw}, flat out ${s.flat} ms, ${s.calls} draws, ${s.tris}m`); }
  return L.join("\n");
}
const kb = id => { const n = ARMS[id].lib.reduce((a, f) => a + (SIZES[f] || 0), 0) / 1024; return n > 1000 ? (n / 1024).toFixed(1) + " mb" : Math.round(n) + " kb"; };
function chip() { try { const g = document.createElement("canvas").getContext("webgl2"), e = g.getExtension("WEBGL_debug_renderer_info"), n = g.getParameter(e.UNMASKED_RENDERER_WEBGL); g.getExtension("WEBGL_lose_context").loseContext(); return n; } catch { return "no webgl"; } }

function table(o) {
  const ids = Object.keys(ARMS).filter(k => o[k]); if (!ids.length) return; const names = []; for (const k of ids) for (const s of o[k].steps) if (!names.includes(s.name)) names.push(s.name); const T = $("table"), row = (c, l) => { const r = T.insertRow(); l.forEach((v, i) => { const d = document.createElement(i && c !== "h" ? "td" : "th"); d.textContent = v; r.append(d); }); };
  row("h", ["frames a second", ...ids.map(k => ARMS[k].name)]); const find = (k, n) => o[k].steps.find(s => s.name === n); for (const n of names) row("", [n, ...ids.map(k => { const s = find(k, n); return s ? `${s.fps}` : "-"; })]);
  row("h", ["our code, ms a frame (thinking + drawing)", ...ids.map(() => "")]); for (const n of names) row("", [n, ...ids.map(k => { const s = find(k, n); return s ? `${s.think} + ${s.draw}` : "-"; })]);
  row("h", ["flat out, ms a frame, code and chip", ...ids.map(() => "")]); for (const n of names) row("", [n, ...ids.map(k => { const s = find(k, n); return s ? `${s.flat}` : "-"; })]); row("h", ["code to download", ...ids.map(kb)]); for (const k of ids) if (o[k].error) { const p = document.createElement("p"); p.textContent = `${ARMS[k].name} broke: ${o[k].error}`; $("results").append(p); }
}
const SIZES = await get("sizes.json", "json").catch(() => ({}));
if (Q.get("arm") in ARMS) run(Q.get("arm"), Q.has("all"));
else {
  const o = saved(); $("home").hidden = false; const go = (a, all) => { location.href = `${location.pathname}?arm=${a}${all ? "&all=1" : ""}`; }; $("all").onclick = () => { save({}); go("gl", 1); };
  for (const id in ARMS) { if (ARMS[id].short) continue; const b = document.createElement("button"); b.textContent = ARMS[id].name; b.className = "small"; b.onclick = () => go(id); $("each").append(b); }
  if (Object.keys(o).length) { $("results").hidden = false; table(o); const s = text(o); $("raw").value = s; $("copy").onclick = async () => { try { await navigator.clipboard.writeText(s); $("copy").textContent = "copied"; } catch { $("raw").focus(); $("raw").select(); $("copy").textContent = "hold down on the numbers to copy them"; } }; }
}
