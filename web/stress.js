// the stress test. open the game with ?stress on the end, or hit "stress test" in the pause menu.
// it piles on cars, people, draw calls and triangles until the frame rate breaks, in both cameras, then prints what it found.
// nothing in here runs in the normal game, it only hooks up the menu button.
"use strict";
const STRESS = (() => {
  const on = /[?&]stress\b/.test(location.search);
  addEventListener("DOMContentLoaded", () => { $("b-stress").onclick = () => { location.search = "?stress"; }; });
  if (!on) return { on };
  const pub = { on, paced: false };                       // paced is for the drives. everything else runs flat out, or there'd be nothing to measure
  window.save = () => {};                                // whatever it does to your settings, it doesn't keep
  const S = GAME.S, wait = s => new Promise(r => setTimeout(r, s * 1000)), avg = l => l.reduce((a, b) => a + b, 0) / (l.length || 1), r1 = v => Math.round(v * 10) / 10;
  const TOP = 0, BACK = 2, SEAT = 4, VIEWS = typeof COCKPIT === "undefined" ? [TOP, BACK] : [TOP, BACK, SEAT], NAME = { [TOP]: "straight down", [BACK]: "behind the car", [SEAT]: "driver's seat" }, LEVELS = ["high", "high, fewer pixels", "medium", "medium, fewer pixels", "low"];
  const SPOT = { [TOP]: [171, 280], [BACK]: [-1959, 756], [SEAT]: [-1959, 756] };      // the heaviest corners in town for each camera, says tools/budget.js
  // moving cars, people. the first one is as busy as the game gets on its own
  const CROWD = [[46, 34], [80, 50], [120, 75], [180, 100], [270, 130], [400, 160], [600, 160]], CALLS = [250, 500, 1000, 2000, 4000, 8000], TRIS = [1, 2, 4, 8, 16, 32];
  const SMOOTH = 55, BROKE = 28, MEASURE = 2, SETTLE = 0.8;
  let log = null, before = null;

  // ---------------------------------------------------------------- timing
  // every frame goes through here. code is our javascript, gpu is the graphics chip, if the browser will say
  let gl, ext, open = []; const raf = window.requestAnimationFrame.bind(window); let was = 0, wasAny = 0;
  window.requestAnimationFrame = f => raf(t => {
    if (before) before(Math.min(0.05, (t - wasAny) / 1000)); wasAny = t; const gap = t - was, row = log, drawn = R3.renderer && R3.renderer.info.render.frame; let q = null;
    if (row && ext && open.length < 8) { q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); }
    const a = performance.now(); f(t); const code = performance.now() - a;
    if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); open.push([q, row]); }
    const drew = !drawn || R3.renderer.info.render.frame !== drawn; if (drew) was = t;      // when it's holding a steady 30 it sits some of these out
    if (row && drew) { const i = R3.renderer.info.render; row.gap.push(gap); row.code.push(code); row.calls = Math.max(row.calls, i.calls); row.tris = Math.max(row.tris, i.triangles); }
    while (open.length && gl.getQueryParameter(open[0][0], gl.QUERY_RESULT_AVAILABLE)) { const [o, r] = open.shift(); if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) r.gpu.push(gl.getQueryParameter(o, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(o); }
  });
  async function measure(secs = MEASURE, settle = SETTLE) {
    await wait(settle); const l = { gap: [], code: [], gpu: [], calls: 0, tris: 0 }; log = l; await wait(secs); log = null; await wait(0.1);
    if (S.state !== "play") throw new Error("it got paused or the screen went off, so the numbers are no good. run it again.");
    const g = l.gap.slice(1).sort((a, b) => a - b), at = k => g[Math.min(g.length - 1, g.length * k | 0)] || 0;
    return { fps: r1(1000 / avg(g)), slow: r1(at(0.95)), worst: r1(at(1)), long: g.filter(v => v > 50).length, code: r1(avg(l.code)), gpu: l.gpu.length ? r1(avg(l.gpu)) : null, calls: l.calls, tris: Math.round(l.tris / 1e4) / 100, cars: cars.length, people: people.length, mid: at(0.5), late: Math.round(g.filter(v => v > (MAIN.pace === 30 ? 38 : 21)).length / g.length * 100) };
  }

  // ---------------------------------------------------------------- setting up a scene
  let hold = null, wantCars = 0, wantPeople = 0, slots = [], drive = null;
  function go(cam) {
    drive = null; cars.length = people.length = 0; const [x, y] = SPOT[cam], q = snapToRoad(x, y, 300, 6); cars.push(car); hold = { x: q.x, y: q.y, z: q.z || 0, a: q.a + (cam === TOP ? 0 : Math.PI) }; MAIN.warp(x, y);      // the heavy view back there is the other way
    env.camMode = cam; camYaw = camBase = hold.a; look.yaw = look.p = 0; zoomMul = 1; scale = Math.min(innerWidth, innerHeight * 1.25) / 74; slots = lay(q.x, q.y); wantCars = wantPeople = 0; env.trafficMul = 0;
  }
  // real lanes first, then anywhere that isn't a building
  function lay(x, y) {
    const R = 170, taken = new Set(), l = [], add = (px, py, a, z, lane) => { const d = Math.hypot(px - x, py - y), k = Math.round(px / 4.5) + "," + Math.round(py / 4.5); if (d < 9 || d > R || taken.has(k) || buildingAt(px, py)) return; taken.add(k); l.push({ x: px, y: py, a, z, lane, d: d + (lane ? 0 : 60) }); };
    for (const r of query(x - R, y - R, x + R, y + R, "roads")) if (r.c <= 6) for (let i = 0; i + 3 < r.p.length; i += 2) {
      const ax = r.p[i], ay = r.p[i + 1], dx = r.p[i + 2] - ax, dy = r.p[i + 3] - ay, L = Math.hypot(dx, dy) || 1, fx = dx / L, fy = dy / L;
      for (let s = 4; s < L; s += 9) for (const d of r.o ? [1] : [1, -1]) { const o = r.o ? 0 : r.w * 0.24 * d; add(ax + fx * s - fy * o, ay + fy * s + fx * o, Math.atan2(fx * d, -fy * d), r.z ? lerp(r.z[i / 2], r.z[i / 2 + 1], s / L) : 0, 1); }
    }
    for (let i = -R; i < R; i += 5) for (let j = -R; j < R; j += 6.5) add(x + i, y + j, 0, groundAt(x + i, y + j, 0).z, 0);
    return l.sort((a, b) => a.d - b.d);
  }
  const KINDS = Object.keys(VEH).filter(t => VEH[t].w); let nth = 0;
  function topUp() {
    let c = cars.filter(v => v.extra).length, p = people.filter(v => v.extra).length;
    for (const s of slots) { if (c >= wantCars) break; if (NPC.near(s.x, s.y, 6).some(o => !o.isPed) || cars.some(o => Math.abs(o.x - s.x) < 5 && Math.abs(o.y - s.y) < 5)) continue; const v = makeVehicle(KINDS[nth++ % KINDS.length], s.x, s.y, s.a, { z: s.z, extra: 1, driver: s.lane, temper: Math.random() }); if (s.lane) NPC.rejoin(v); cars.push(v); c++; }
    for (let i = 0; p < wantPeople && i < 600; i++) { const s = slots[Math.random() * Math.min(slots.length, 260) | 0]; if (!s) break; const q = makePerson(s.x + Math.random() * 3, s.y + Math.random() * 3, { extra: 1, z: s.z }); NPC.joinWalk(q); if (!q.r) continue; people.push(q); p++; }
  }
  async function crowd(c, p) { wantCars = c; wantPeople = p; topUp(); await wait(0.4); topUp(); }
  // stands still, or gets driven down the biggest road ahead at about 55
  before = dt => {
    if (!hold || S.state !== "play") return;
    if (drive) {
      const d = drive; d.s += 25 * dt; let [fx, fy, L] = NPC.segDir(d.r, d.i, d.d);
      while (d.s > L) { d.s -= L; const o = NPC.options(d.r, d.i + d.d, fx, fy, NPC.carOK, true).sort((a, b) => (b.dx * fx + b.dy * fy - b.r.c * 0.15) - (a.dx * fx + a.dy * fy - a.r.c * 0.15))[0]; if (o) Object.assign(d, { r: o.r, i: o.i, d: o.d }); else { d.i += d.d; d.d = -d.d; } [fx, fy, L] = NPC.segDir(d.r, d.i, d.d); }
      const k = d.s / L, off = d.r.o ? 0 : d.r.w * 0.24, x = lerp(d.r.p[2 * d.i], d.r.p[2 * (d.i + d.d)], k) - fy * off, y = lerp(d.r.p[2 * d.i + 1], d.r.p[2 * (d.i + d.d) + 1], k) + fx * off;
      Object.assign(hold, { x, y, z: d.r.z ? lerp(d.r.z[d.i], d.r.z[d.i + d.d], k) : 0, a: hold.a + angDiff(Math.atan2(fx, -fy), hold.a) * Math.min(1, dt * 6), vx: fx * 25, vy: fy * 25 });
      for (const o of NPC.near(x, y, 14)) if (o !== car && !o.isPed && cars.includes(o)) cars.splice(cars.indexOf(o), 1);      // nobody in the way
    }
    Object.assign(car, { vx: 0, vy: 0, av: 0, knock: 0, hp: car.spec.hp }, hold);
  };
  // more things to draw, that aren't cars. a draw call is one thing the browser has to ask the chip for
  let extra = null; function clear() { if (!extra) return; R3.scene.remove(extra); extra.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); if (o.dispose) o.dispose(); }); extra = null; }
  const around = m => { const a = camYaw + (Math.random() - 0.5) * 0.9, d = 25 + Math.random() * 90; m.position.set(car.x + Math.sin(a) * d, 0.5 + Math.random() * 14, car.y - Math.cos(a) * d); m.updateMatrix(); return m; };
  const paint = i => new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(i / 8, 0.6, 0.5), roughness: 0.6 });
  function addCalls(n) { clear(); extra = new THREE.Group(); const g = new THREE.BoxGeometry(0.4, 0.4, 0.4), ms = [0, 1, 2, 3, 4, 5, 6, 7].map(paint); for (let i = 0; i < n; i++) { const m = around(new THREE.Mesh(g, ms[i % 8])); m.frustumCulled = m.matrixAutoUpdate = false; extra.add(m); } R3.scene.add(extra); }
  function addTris(millions) { clear(); extra = new THREE.Group(); const g = new THREE.SphereGeometry(0.25, 50, 51), one = g.index.count / 3, n = Math.round(millions * 1e6 / one), m = new THREE.InstancedMesh(g, paint(0), n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) m.setMatrixAt(i, around(o).matrix); m.frustumCulled = false; extra.add(m); R3.scene.add(extra); }

  // ---------------------------------------------------------------- the run
  const out = { rows: [] }; let bar;
  const say = (t, k) => { bar.firstChild.textContent = t; if (k !== undefined) bar.lastChild.style.width = k * 100 + "%"; };
  async function run() {
    const c = R3.renderer.getContext(); gl = c; ext = c.getExtension("EXT_disjoint_timer_query_webgl2"); SFX.setVol(0);
    SAVE.quality = "fixed"; SAVE.crime = false; const def = touch.on ? 1 : 0, keep = (what, cam, r, o = {}) => { out.rows.push(Object.assign({ what, cam }, o, r)); return r; };
    Object.assign(env, { frozen: true, forced: "clear", hour: 15, cloudy: 0, rain: 0, wet: 0 }); R3.allCars(); $("help").hidden = true; MAIN.setLevel(def);
    say("waiting on the last few models", 0.02); for (let n = -1, same = 0, i = 0; i < 20 && same < 3; i++) { const m = CREW.folks.length + CREW.pets.length; same = m === n && m ? same + 1 : 0; n = m; await wait(1); }
    let k = 0.05; const tick = (t, d) => say(t, k += d);
    // 1. as busy as the game gets, at every graphics level
    for (const cam of VIEWS) {
      go(cam); await crowd(...CROWD[0]); await wait(1.5);
      for (let l = 0; l < 5; l++) { tick(`${NAME[cam]}, graphics on ${LEVELS[l]}`, 0.015); MAIN.setLevel(l); topUp(); keep("level", cam, await measure(), { level: l }); }
      if (cam === BACK) for (const [n, q] of [["contact shadows on", { occ: true }], ["no glow", { bloom: false }], ["half the pixels", { px: 0.566 }]]) { MAIN.setLevel(def); R3.setQuality(q); tick(`${NAME[cam]}, ${n}`, 0.01); topUp(); keep("part", cam, await measure(), { n }); }
      MAIN.setLevel(def); Object.assign(env, { hour: 21.5, forced: "storm", cloudy: 1, rain: 0.9, wet: 1 }); tick(`${NAME[cam]}, wet night`, 0.02); topUp(); keep("wet night", cam, await measure()); Object.assign(env, { hour: 15, forced: "clear", cloudy: 0, rain: 0, wet: 0 });
    }
    // 2. cars and people till it breaks
    for (const cam of [TOP, BACK]) { go(cam); for (const [c, p] of CROWD) { tick(`${NAME[cam]}, ${c} cars, ${p} people`, 0.025); await crowd(c, p); const r = keep("crowd", cam, await measure(), { c, p }); if (r.fps < BROKE) break; } }
    // 3. draw calls, then triangles, till it breaks
    go(BACK); await crowd(...CROWD[0]);
    for (const [what, l, add] of [["draw calls", CALLS, addCalls], ["million triangles", TRIS, addTris]]) { for (const n of l) { tick(`${n} more ${what}`, 0.02); add(n); topUp(); const r = keep(what, BACK, await measure(), { n }); if (r.fps < BROKE) break; } clear(); await wait(0.5); }
    // 4. a drive, for the hiccups when new blocks load
    for (const cam of VIEWS) { tick(`driving, ${NAME[cam]}`, 0.03); go(cam); const q = snapToRoad(...SPOT[cam], 300, 3); drive = { r: q.r, i: 0, d: 1, s: 0 }; env.trafficMul = 1; pub.paced = true; keep("drive", cam, await measure(9, 9), { pace: MAIN.pace }); pub.paced = false; }
    // 5. the same thing as the start of 2. if it's slower now, that's heat
    tick("one more look, to see if it got hot", 0.02); go(BACK); await crowd(...CROWD[0]); keep("again", BACK, await measure(MEASURE, 2)); say("done", 1); finish(def);
  }

  // ---------------------------------------------------------------- what to send back
  function finish(def) {
    const dbg = gl.getExtension("WEBGL_debug_renderer_info"), chip = gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER), ua = navigator.userAgent, os = /Android/.test(ua) ? "android" : /iPhone|iPad/.test(ua) ? "ios" : /Mac/.test(ua) ? "mac" : /Windows/.test(ua) ? "windows" : "something else", R = out.rows;
    const ln = r => `${r.fps} fps, slow ones ${r.slow} ms, code ${r.code}, gpu ${r.gpu ?? "?"}, ${r.calls} calls, ${r.tris}m tris`, of = (w, cam) => R.filter(r => r.what === w && r.cam === cam), T = [];
    const hz = Math.round(1000 / Math.min(...R.map(r => r.mid)));
    const head = [TOP, BACK].map(cam => { const l = of("crowd", cam), ok = l.filter(r => r.fps >= SMOOTH).pop(), bad = l.find(r => r.fps < BROKE), first = l[0]; return `${NAME[cam]}: ${ok ? `smooth up to ${ok.c} cars and ${ok.p} people` : `${Math.round(first.fps)} fps with normal traffic, so never quite smooth`}. ${bad ? `broke at ${bad.c} cars and ${bad.p} people` : "never broke"}.`; });
    T.push("409 stress test, version 4", `${os}, ${chip}`, `${innerWidth}x${innerHeight}, pixel ratio ${r1(devicePixelRatio)}, screen about ${hz} hz, graphics on ${LEVELS[def]}${typeof AWAKE === "undefined" ? "" : `, keep awake: ${AWAKE.how}`}`, "", ...head);
    for (const cam of VIEWS) { T.push("", NAME[cam].toUpperCase()); for (const r of of("level", cam)) T.push(`${LEVELS[r.level]}: ${ln(r)}`); for (const r of of("part", cam)) T.push(`${r.n}: ${ln(r)}`); for (const r of of("wet night", cam)) T.push(`wet night: ${ln(r)}`); for (const r of of("crowd", cam)) T.push(`${r.c} cars ${r.p} people: ${ln(r)}`); for (const r of of("draw calls", cam)) T.push(`+${r.n} calls: ${ln(r)}`); for (const r of of("million triangles", cam)) T.push(`+${r.n}m tris: ${ln(r)}`); for (const r of of("drive", cam)) T.push(`driving, holding ${r.pace}: ${ln(r)}, ${r.late}% late, worst ${r.worst} ms, ${r.long} hiccups`); for (const r of of("again", cam)) T.push(`same as the start, hot: ${ln(r)}`); }
    out.text = T.join("\n"); out.done = true; panel(head, out.text);
  }
  const el = (tag, css, text) => { const e = document.createElement(tag); e.style.cssText = css; if (text) e.textContent = text; return e; };
  const COVER = "position:fixed;inset:0;z-index:9;overflow:auto;background:rgba(9,9,12,.93);padding:24px 6vw;user-select:text;-webkit-user-select:text;", BTN = "display:inline-block;background:var(--sodium);color:#15130f;border-radius:8px;font-size:24px;font-weight:800;padding:10px 22px;margin:16px 12px 16px 0;";
  function panel(head, text) {
    const p = el("div", COVER), pre = el("pre", "font:14px/1.45 monospace;white-space:pre-wrap;color:var(--dim);margin:0;", text), big = el("div", ""); for (const h of head) big.append(el("div", "font-size:26px;line-height:1.2;margin:6px 0;", h));
    const copy = el("button", BTN, "copy it"), share = el("button", BTN, "share it"), back = el("button", BTN + "background:none;color:var(--ink);", "back to the game");
    copy.onclick = async () => { try { await navigator.clipboard.writeText(text); copy.textContent = "copied. paste it in the chat"; } catch (e) { getSelection().selectAllChildren(pre); copy.textContent = "couldn't. it's highlighted, copy it yourself"; } }; share.onclick = () => navigator.share({ text }).catch(() => {}); back.onclick = () => { location.search = ""; };
    p.append(el("div", "font-size:44px;font-weight:800;font-style:italic;", "done"), big, copy); if (navigator.share) p.append(share); p.append(back, pre); document.body.append(p); hold = null; wantCars = wantPeople = 0; bar.remove(); S.state = "stress over";
  }
  hooks.ready.push(() => {
    const p = el("div", COVER + "display:grid;place-content:center;justify-items:start;"), b = el("button", BTN, "start"); p.append(el("div", "font-size:clamp(40px,8vw,72px);font-weight:800;font-style:italic;line-height:1;", "stress test"), el("div", "font-size:22px;line-height:1.3;max-width:30em;margin-top:14px;", "it piles on cars and people till the game breaks, about three minutes. hold a phone sideways, turn off battery saver, and leave this on the screen the whole time. it's supposed to get ugly near the end."), b); document.body.append(p);
    bar = el("div", "position:fixed;left:0;right:0;top:0;z-index:9;background:rgba(9,9,12,.8);padding:8px 6vw 10px;font-size:20px;"); bar.append(el("div", "margin-bottom:6px;"), el("div", "height:4px;width:0;background:var(--sodium);"));
    const start = () => { if (start.did) return; start.did = 1; MAIN.play(); p.remove(); document.body.append(bar); say("getting ready", 0); run().catch(e => { console.error(e); out.error = e.message; out.done = true; hold = null; before = null; const w = el("div", COVER); const again = el("button", BTN, "run it again"); again.onclick = () => location.reload(); w.append(el("div", "font-size:30px;max-width:26em;", e.message), again); document.body.append(w); }); };
    b.onclick = start; const t = setInterval(() => { if (S.state === "play") { clearInterval(t); start(); } }, 200);      // a key or a controller button starts the game underneath, so go with it
  });
  return Object.assign(pub, { out });
})();
