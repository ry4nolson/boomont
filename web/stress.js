// the stress test. open the game with ?stress on the end, or hit "stress test" in the pause menu.
// it plays a movie: the car drives itself around town (movie.js), then a traffic jam piles up till the frame rate breaks. then it prints what it found.
// ?stress=lab is the boring one. it sits on a corner and goes through every graphics level, then piles on draw calls and triangles too.
// ?stress=flip turns things on and off right after each other and says what each one costs. about two minutes.
// ?stress=rust does the same with the rust in near.js, in normal traffic and in a jam. about a minute and a half.
// ?stress=chip is what the graphics chip spends its time on. it holds everything still and leaves one thing out at a time. about three minutes, works on anything.
// ?stress=room finds out how much memory the phone's got. it keeps piling up pictures till the browser gives up, so a crash is the answer, not a bug.
// this file isn't even downloaded in the normal game. index.html only asks for it with ?stress on the end, and hooks up the menu button.
"use strict";
const STRESS = (() => {
  const on = /[?&]stress\b/.test(location.search), lab = /[?&]stress=lab\b/.test(location.search), roomy = /[?&]stress=room\b/.test(location.search), rusty = /[?&]stress=rust\b/.test(location.search), parts = /[?&]stress=things\b/.test(location.search), chippy = parts || /[?&]stress=chip\b/.test(location.search), drawy = /[?&]stress=draws\b/.test(location.search), flips = rusty || chippy || drawy || /[?&]stress=flip\b/.test(location.search);
  const pub = { on, paced: false };                       // paced is for the drives. everything else runs flat out, or there'd be nothing to measure
  window.save = () => {};                                // whatever it does to your settings, it doesn't keep
  const S = GAME.S, wait = s => new Promise(r => setTimeout(r, s * 1000)), avg = l => l.reduce((a, b) => a + b, 0) / (l.length || 1), r1 = v => Math.round(v * 10) / 10;
  const TOP = 0, BACK = 2, SEAT = 4, VIEWS = typeof COCKPIT === "undefined" ? [TOP, BACK] : [TOP, BACK, SEAT], NAME = { [TOP]: "straight down", [BACK]: "behind the car", [SEAT]: "driver's seat" }, LEVELS = ["high", "high, fewer pixels", "medium", "medium, fewer pixels", "low"];
  const SPOT = { [TOP]: [171, 280], [BACK]: [-1959, 756], [SEAT]: [-1959, 756] };      // the heaviest corners in town for each camera, says tools/budget.js
  // moving cars, people. the first one is as busy as the game gets on its own
  const CROWD = [[46, 34], [80, 50], [120, 75], [180, 100], [270, 130], [400, 160], [600, 160]], CALLS = [250, 500, 1000, 2000, 4000, 8000], TRIS = [1, 2, 4, 8, 16, 32];
  const SMOOTH = 55, BROKE = 28, MEASURE = 2, SETTLE = 0.8;
  let log = null, before = null, reel = null;

  // ---------------------------------------------------------------- timing
  // every frame goes through here. code is our javascript, gpu is the graphics chip, if the browser will say
  let gl, ext, open = [], drawn_ = 0; const seen_ = []; const raf = window.requestAnimationFrame.bind(window); let still = 0, poke = null; const dot = new Uint8Array(4); let was = 0, wasAny = 0; let froze = null, last = null; const made = () => { const i = R3.renderer.info; return [i.programs.length, i.memory.textures, i.memory.geometries]; };
  window.requestAnimationFrame = f => raf(t => {
    if (out.done) return;      // it used to keep drawing behind the results, flat out
    if (before) try { before(Math.min(0.05, (t - wasAny) / 1000)); } catch (e) { stop_("the test broke, not your phone. send me this: " + e.message, e); } wasAny = t;      // it used to just go black
    if (reel) log = MOVIE.shot && MOVIE.shot.t > 0.7 ? reel(MOVIE.shot) : null; const gap = t - was, row = log, drawn = R3.renderer && R3.renderer.info.render.frame; let q = null;
    if (row && ext && open.length < 8) { q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); }
    const a = performance.now(); f(still ? still += 0.01 : t); const code = performance.now() - a;      // still: nothing moves, but it all still gets drawn
    if (froze) { if (last && t - last.t > 250) froze.push([t - last.t, last.code, ...last.new]); const n = made(); last = { t, code, new: n.map((v, i) => Math.max(0, v - (froze.had || n)[i])) }; froze.had = n; }      // a frame that hung, and what got made in it
    if (poke) { const b = performance.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); poke.push([performance.now() - b, code]); }      // asking for one pixel back makes the browser wait till the chip is completely done
    if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); open.push([q, row]); }
    const drew = !drawn || R3.renderer.info.render.frame !== drawn; if (drew) { was = t; drawn_++; }      // when it's holding a steady 30 it sits some of these out
    if (row && drew && gap < 400) { if (MAIN.soft > 0) row.soft = (row.soft || 0) + 1; if (MAIN.soft < 0) row.sharp = (row.sharp || 0) - MAIN.soft; const i = R3.renderer.info.render; row.gap.push(gap); row.code.push(code); row.calls = Math.max(row.calls, i.calls); row.tris = Math.max(row.tris, i.triangles); }
    while (open.length && gl.getQueryParameter(open[0][0], gl.QUERY_RESULT_AVAILABLE)) { const [o, r] = open.shift(); if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) r.gpu.push(gl.getQueryParameter(o, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(o); }
  });
  async function measure(secs = MEASURE, settle = SETTLE) {
    await wait(settle); const l = blank(); log = l; await wait(secs); log = null; await wait(0.1);
    if (S.state !== "play") throw new Error("it got paused or the screen went off, so the numbers are no good. run it again.");
    l.gap.shift(); return tally(l);
  }
  const blank = () => ({ gap: [], code: [], gpu: [], calls: 0, tris: 0 });
  function tally(l) {
    const g = l.gap.slice().sort((a, b) => a - b), at = k => g[Math.min(g.length - 1, g.length * k | 0)] || 0;
    return { fps: r1(1000 / avg(g)), slow: r1(at(0.95)), worst: r1(at(1)), long: g.filter(v => v > 50).length, code: r1(avg(l.code)), gpu: l.gpu.length ? r1(avg(l.gpu)) : null, calls: l.calls, tris: Math.round(l.tris / 1e4) / 100, soft: Math.round((l.soft || 0) / g.length * 100), sharp: Math.round((l.sharp || 0) / g.length * 10), cars: cars.length, people: people.length, mid: at(0.5), late: Math.round(g.filter(v => v > (MAIN.pace === 30 ? 38 : 21)).length / g.length * 100) };
  }

  // ---------------------------------------------------------------- setting up a scene
  let hold = null, wantCars = 0, wantPeople = 0, slots = [], drive = null;
  function go(cam, at = SPOT[cam]) {
    if (car === player) inCar(); drive = null; cars.length = people.length = 0; const [x, y] = at, q = snapToRoad(x, y, 300, 6); cars.push(car); hold = { x: q.x, y: q.y, z: q.z || 0, a: q.a + (cam === TOP ? 0 : Math.PI) }; MAIN.warp(x, y);      // the heavy view back there is the other way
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
  // the lights stay green for the way you're headed, so the drive doesn't turn into waiting at a red
  const light = window.signalState; window.signalState = (c, axis) => { const m = drive && MAP.ctrls[c]; if (!m || Math.hypot(m.x - hold.x, m.y - hold.y) > 130) return light(c, axis); const q = Math.abs(((drive.h - Math.PI / 2 - m.a) % Math.PI + Math.PI) % Math.PI); return axis === (q < Math.PI / 4 || q > Math.PI * 3 / 4 ? 0 : 1) ? "g" : "r"; };
  // how fast it can go without running into the car in front. if that one won't move, swing around it. nothing gets deleted, you'd see it
  function room(d, dt) {
    const fx = Math.sin(d.h), fy = -Math.cos(d.h); let v = 25, who = null;
    for (const o of NPC.near(hold.x + fx * 35, hold.y + fy * 35, 45)) {
      if (o === car || o === player || o.isPed || o.dead || o === d.past || Math.abs((o.z || 0) - hold.z) > 3) continue; const dx = o.x - hold.x, dy = o.y - hold.y, at = dx * fx + dy * fy, side = dx * -fy + dy * fx; if (at < 0 || Math.abs(side) > (car.wid + o.wid) / 2 + 0.5) continue;
      const gap = at - (car.len + o.len) / 2 - 3, theirs = Math.max(0, (o.vx || 0) * fx + (o.vy || 0) * fy), q = gap < 0 ? Math.min(theirs, 3) * 0.5 : Math.sqrt(theirs * theirs + 12 * gap); if (q < v) { v = q; who = o; }
    }
    d.slow = who && d.v < 4 ? (d.slow || 0) + dt : 0; if (d.slow > 1.5) { d.past = who; d.slow = 0; d.side = NPC.near(hold.x - fy * -3.4 + fx * 5, hold.y + fx * -3.4 + fy * 5, 4).some(o => o !== car && !o.isPed) ? 3.4 : -3.4; }
    if (d.past && ((d.past.x - hold.x) * fx + (d.past.y - hold.y) * fy < -7 || !cars.includes(d.past))) d.past = null;
    d.v = clamp(v, d.v - 9 * dt, d.v + 5 * dt); d.out += clamp((d.past ? d.side : 0) - d.out, -3 * dt, 3 * dt); return d.v;
  }
  // stands still, or gets driven down the biggest road ahead at about 55
  before = dt => {
    if (!hold || S.state !== "play") return; if (car === player) { inCar(); if (car === player) return; }      // somebody hit the exit button. get back in
    if (drive) {
      const d = drive, go = room(d, dt); d.s += go * dt; let [fx, fy, L] = NPC.segDir(d.r, d.i, d.d);
      while (d.s > L) { d.s -= L; const o = NPC.options(d.r, d.i + d.d, fx, fy, NPC.carOK, true).sort((a, b) => (b.dx * fx + b.dy * fy - b.r.c * 0.15) - (a.dx * fx + a.dy * fy - a.r.c * 0.15))[0]; if (o) Object.assign(d, { r: o.r, i: o.i, d: o.d }); else { d.i += d.d; d.d = -d.d; } [fx, fy, L] = NPC.segDir(d.r, d.i, d.d); }
      const k = d.s / L, off = (d.r.o ? 0 : d.r.w * 0.24) + d.out, x = lerp(d.r.p[2 * d.i], d.r.p[2 * (d.i + d.d)], k) - fy * off, y = lerp(d.r.p[2 * d.i + 1], d.r.p[2 * (d.i + d.d) + 1], k) + fx * off;
      Object.assign(hold, { x, y, z: d.r.z ? lerp(d.r.z[d.i], d.r.z[d.i + d.d], k) : 0, a: hold.a + angDiff(Math.atan2(fx, -fy), hold.a) * Math.min(1, dt * 6), vx: fx * go, vy: fy * go }); d.h = Math.atan2(fx, -fy);
    }
    Object.assign(car, { vx: 0, vy: 0, av: 0, knock: 0, hp: car.spec.hp }, hold);
  };
  // more things to draw, that aren't cars. a draw call is one thing the browser has to ask the chip for
  let extra = null; function clear() { if (!extra) return; R3.scene.remove(extra); extra.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); if (o.dispose) o.dispose(); }); extra = null; }
  const around = m => { const a = camYaw + (Math.random() - 0.5) * 0.9, d = 25 + Math.random() * 90; m.position.set(car.x + Math.sin(a) * d, 0.5 + Math.random() * 14, car.y - Math.cos(a) * d); m.updateMatrix(); return m; };
  const paint = i => new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(i / 8, 0.6, 0.5), roughness: 0.6 });
  function addCalls(n) { clear(); extra = new THREE.Group(); const g = new THREE.BoxGeometry(0.4, 0.4, 0.4), ms = [0, 1, 2, 3, 4, 5, 6, 7].map(paint); for (let i = 0; i < n; i++) { const m = around(new THREE.Mesh(g, ms[i % 8])); m.frustumCulled = m.matrixAutoUpdate = false; extra.add(m); } R3.scene.add(extra); }
  function addTris(millions) { clear(); extra = new THREE.Group(); const g = new THREE.SphereGeometry(0.25, 50, 51), one = g.index.count / 3, n = Math.round(millions * 1e6 / one), m = new THREE.InstancedMesh(g, paint(0), n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) m.setMatrixAt(i, around(o).matrix); m.frustumCulled = false; extra.add(m); R3.scene.add(extra); }

  // how fast the phone is by itself, with a job that never changes and has nothing to do with the game. if this moved since last time, so did everything else, and it's not the game's fault
  function phone() {
    const R = R3.renderer, T = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false }), sc = new THREE.Scene(), px = new Uint8Array(4), ms = [], js = [], was = R.getRenderTarget(), au = R.shadowMap.autoUpdate; let sink = 0;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, vertexShader: "varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: "varying vec2 u; void main() { vec3 a = vec3(u, 1.); for (int i = 0; i < 160; i++) a = fract(a.yzx * 1.7 + a * a.zxy + .13); gl_FragColor = vec4(a, 1.); }" })); q.frustumCulled = false; sc.add(q); R.shadowMap.autoUpdate = false;
    const go_ = () => { R.setRenderTarget(T); R.render(sc, new THREE.Camera()); R.readRenderTargetPixels(T, 0, 0, 1, 1, px); }; go_();
    for (let i = 0; i < 12; i++) { let t = performance.now(); go_(); ms.push(performance.now() - t); t = performance.now(); for (let k = 0; k < 1.5e6; k++) sink = (sink * 16807 + k) % 2147483647; js.push(performance.now() - t); }
    R.setRenderTarget(was); R.shadowMap.autoUpdate = au; T.dispose(); q.geometry.dispose(); q.material.dispose(); const mid = l => r1(l.sort((a, b) => a - b)[6]); return { chip: mid(ms), js: mid(js), sink };
  }

  // looks to try, over the top of whatever level it's on. most is the cap on dots, and it's off here or a big phone wouldn't really get the sharper one
  let force = null; const setQ = R3.setQuality; R3.setQuality = q => setQ(force ? { ...q, ...force } : q); const look_ = (l, q) => { force = q; MAIN.setLevel(l); };
  const NICER = [["80% sharp, what phones get", { px: 0.8, most: Infinity }], ["90% sharp", { px: 0.9, most: Infinity }], ["100% sharp", { px: 1, most: Infinity }], ["finer shadows", { shadow: 4096, nigh: 2048 }], ["contact shadows", { occ: true }]];

  // ---------------------------------------------------------------- the run
  const out = { rows: [] }; let bar;
  const say = (t, k) => { bar.firstChild.textContent = t; if (k !== undefined) bar.lastChild.style.width = k * 100 + "%"; };
  // with cops and missions on, the game starts you on your feet, and everything in here is about the car. nothing gets saved during a test, so your settings are safe
  function inCar() {
    const v = cars.find(c => c.keep && c.type === "ratrod") || makeVehicle("ratrod", player.x, player.y, player.a, { keep: 1 }); if (!cars.includes(v)) cars.push(v); Object.assign(v, { away: 0, driver: 0 }); player.x = v.x; player.y = v.y; GAME.enterNow(v);
  }
  function warmUp() {
    const c = R3.renderer.getContext(); gl = c; ext = c.getExtension("EXT_disjoint_timer_query_webgl2"); asked = SAVE.quality; SAVE.quality = "fixed"; SAVE.crime = false; R3.allCars(); $("help").hidden = true; DEF = FIT.level(touch.on ? 1 : 0); MAIN.setLevel(DEF);
    R3.renderer.domElement.addEventListener("webglcontextlost", () => notes_ ? told(notes_, "the graphics chip quit, the browser didn't") : flips || lab || !out.rows.length ? stop_("the graphics chip gave up and quit. that's worth knowing, so tell me what was on the screen when it happened.") : cutShort());
  }
  // how often the screen refreshes. timed before the game's drawing anything heavy, or a slow frame looks like a slow screen
  let hz_ = 99; const framed = window.top !== window; (function clock() { const l = []; let a = 0; const f = t => { if (a) l.push(t - a); a = t; if (l.length < 90) return raf(f); l.sort((x, y) => x - y); if (l[9] < hz_) hz_ = l[9]; }; raf(f); })();
  async function models() { for (let n = -1, same = 0, i = 0; i < 20 && same < 3; i++) { const m = CREW.folks.length + CREW.pets.length; same = m === n && m ? same + 1 : 0; n = m; await wait(1); } }
  let asked = "auto"; let DEF = 0; const drops = [];      // the level this screen starts on. warmUp works it out, because nobody knows it's a phone until the title's up
  // frames are coming steadily. the first look through a camera can stall a phone for seconds while it builds its shaders
  async function steady(most = 8) { const t0 = performance.now(); let n = drawn_, good = 0; while (good < 3 && performance.now() - t0 < most * 1000) { await wait(0.3); good = drawn_ - n > 3 ? good + 1 : 0; n = drawn_; } }
  // next to nothing for three seconds. go down a level instead of sitting there
  let stuckAt = 0, showing = false; function unstick() {
    const now = performance.now(); if (!stuckAt || !showing || document.hidden || S.state !== "play") { stuckAt = now; unstick.n = drawn_; return; } if (now - stuckAt < 3000) return;
    const few = drawn_ - unstick.n < 6; stuckAt = now; unstick.n = drawn_; if (few && DEF < 4) { MAIN.setLevel(++DEF); drops.push(LEVELS[DEF]); }
  }

  // ---------------------------------------------------------------- the movie
  const MOV = "movie", JAM = [171, 280], RUSH = [[24, 24], ...CROWD.slice(0, 4)];      // downtown packs a lot more road into the picture than the lab's corner does, so it starts with fewer cars. and it stops at 180, nobody ever sees that many. a good phone kept going to 270 and its graphics quit
  async function show_() {
    const css = document.createElement("style"); css.textContent = `#hud { visibility: hidden; } .mv { position: fixed; z-index: 8; pointer-events: none; } .mvb { left: 0; right: 0; height: 7vh; background: #000; }
      #mvt { left: 5vw; bottom: calc(7vh + 18px); text-shadow: 0 2px 14px rgba(0,0,0,.7); opacity: 0; transition: opacity .8s; } #mvt b { display: block; font-size: clamp(34px, 7vw, 68px); line-height: 1; font-style: italic; font-weight: 800; } #mvt span { font-size: clamp(17px, 2.6vw, 25px); }
      #mvf { right: 5vw; bottom: 0; height: 7vh; display: grid; align-items: center; font-size: 17px; color: var(--dim); } #mvk { inset: 0; background: #000; opacity: 1; transition: opacity .45s; } #mvp { left: 0; bottom: 0; height: 3px; width: 0; background: var(--sodium); }`; document.head.append(css);
    const add = (id, html = "", cls = "") => { const e = document.createElement("div"); e.id = id; e.className = "mv " + cls; e.innerHTML = html; document.body.append(e); return e; };
    const black = add("mvk"), title = add("mvt", "<b></b><span></span>"); add("mv1", "", "mvb").style.top = 0; add("mv2", "", "mvb").style.bottom = 0; const count = add("mvf"), prog = add("mvp");
    const dark = async on => { showing = !on; stuckAt = 0; black.style.opacity = on ? 1 : 0; await wait(0.5); }, card = (a, b) => { title.children[0].textContent = a; title.children[1].textContent = b; title.style.opacity = a ? 1 : 0; };
    const tick = setInterval(() => { seen_.push([performance.now(), drawn_]); if (seen_.length > 3) seen_.shift(); const [a, b] = [seen_[0], seen_[seen_.length - 1]]; if (b[0] > a[0]) count.textContent = `${Math.round((b[1] - a[1]) / (b[0] - a[0]) * 1000)} fps`; unstick(); }, 500);
    warmUp(); card("hang on", "warming up the cameras"); await models(); for (const cam of VIEWS) { env.camMode = cam; await steady(); } card(""); const L = MOVIE.SCENES, secs = L.map(q => q.shots.reduce((a, b) => a + b[1], 0)), all = secs.reduce((a, b) => a + b, 0) + 70; let gone = 0; const far = s => { prog.style.transition = `width ${s}s linear`; prog.style.width = Math.min(100, (gone += s) / all * 100) + "%"; };
    const rnd = Math.random; let sd = 409; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;      // the same dice every time, so two runs are the same drive
    pub.paced = true; who = about();
    for (const [i, q] of L.entries()) {
      doing = q.name; const rows = new Map(); sd = 409 + i * 1000; try { MOVIE.set(q, () => {}); } catch (e) { console.warn(e.message); (out.lost = out.lost || []).push(q.name); far(secs[i]); continue; } await wait(0.8); await steady(8);
      reel = sh => { const k = VIEWS.find(v => v === { down: TOP, behind: BACK, seat: SEAT }[sh.name]) ?? MOV; if (!rows.has(k)) rows.set(k, blank()); return rows.get(k); };
      const end = MOVIE.roll(); far(secs[i]); dark(false); card(q.name, q.say); setTimeout(() => card(""), 4200); await end; reel = null; log = null; for (const [cam, l] of rows) out.rows.push(Object.assign({ what: "drive", cam, scene: q.name, pace: MAIN.pace }, tally(l))); await dark(true);
    }
    // the jam. nothing's held to 30 in here, it goes as fast as it can, so this is the part that finds the limit
    MOVIE.stop(); pub.paced = false; MAIN.setLevel(DEF); sd = 409; go(BACK, JAM); Object.assign(env, { hour: 19.7, forced: "clear", cloudy: 0, rain: 0, wet: 0 }); let t = 0, ring = false; const drift = before; before = dt => { drift(dt); if (ring) MOVIE.circle(t += dt, 17 + t * 0.12, 6 + t * 0.1); else env.cine = null; };
    const view = cam => { ring = cam === MOV; env.camMode = ring ? BACK : cam; camYaw = camBase = car.a; camX = car.x; camY = car.y; };
    view(MOV); await crowd(...RUSH[0]); await wait(0.8); await steady(6); dark(false); let broke = false;
    for (const [c, p] of RUSH) {
      doing = `the jam with ${c} cars`;
      card(c === RUSH[0][0] ? "rush hour" : `${c} cars`, `${p} people, and ${c === RUSH[0][0] ? "it's about to get worse" : "nobody's moving"}`); far(9); view(MOV); await crowd(c, p); const see = async cam => { view(cam); topUp(); const r = await measure(2, cam === MOV ? 0.6 : 0.4); out.rows.push(Object.assign({ what: "crowd", cam, c, p }, r)); return r; };
      await see(MOV); card(""); let low = 99; for (const cam of VIEWS.slice().reverse()) low = Math.min(low, (await see(cam)).fps); if (low < BROKE) { broke = true; break; }
    }
    view(MOV); far(6); card(broke ? "that's all it's got" : "never broke", ""); await wait(5); await dark(true); clearInterval(tick); Math.random = rnd; for (const e of [...document.querySelectorAll(".mv")]) e.remove(); finishMovie();
  }
  // the graphics quit partway. what it got up to then is still worth having, and a dead chip won't say its name, so that gets asked at the start
  let doing = "", who = null; function cutShort() { if (out.done) return; hold = null; before = reel = null; MOVIE.stop(); out.quit = `the graphics quit during ${doing}. everything up to there is good`; for (const m of [...document.querySelectorAll(".mv")]) m.remove(); finishMovie(); }
  function finishMovie() {
    if (out.done) return;
    const R = out.rows, dr = R.filter(r => r.what === "drive"), cr = R.filter(r => r.what === "crowd"), T = [], nm = c => c === MOV ? "movie camera" : NAME[c];
    const head = [...VIEWS].map(cam => { const l = cr.filter(r => r.cam === cam), ok = l.filter(r => r.fps >= 30).pop(), bad = l.find(r => r.fps < BROKE), d = dr.filter(r => r.cam === cam), late = Math.round(d.reduce((a, r) => a + r.late, 0) / (d.length || 1)); return `${nm(cam)}: ${late}% of frames late on the drive. ${bad ? `dropped under ${BROKE} at ${bad.c} cars` : ok ? `still over 30 with ${ok.c} cars` : "right around 30 in traffic"}.`; });
    const ln = r => `${r.fps} fps, slow ones ${r.slow} ms, code ${r.code}, gpu ${r.gpu ?? "?"}, ${r.calls} calls, ${r.tris}m tris`;
    T.push("boomont stress test, version 8", ...(who || about()), ...(out.quit ? [out.quit] : []), ...(drops.length ? [`got stuck, so it went down to: ${drops.join(", then ")}`] : []), "", ...head, "", "THE DRIVE, held to an even 30 or 60"); if (out.lost) T.push(`skipped, couldn't find the way: ${out.lost.join(", ")}`); let was = ""; for (const r of dr) { if (r.scene !== was) T.push("", was = r.scene); T.push(`${nm(r.cam)}: ${ln(r)}, ${r.late}% late, worst ${r.worst} ms, ${r.long} hiccups${r.soft ? `, a notch softer for ${r.soft}% of it` : ""}${r.sharp ? `, ${r.sharp}% sharper than usual` : ""}`); }
    T.push("", "THE JAM, as fast as it'll go"); for (const cam of [...VIEWS, MOV]) { T.push("", nm(cam)); for (const r of cr.filter(q => q.cam === cam)) T.push(`${r.c} cars ${r.p} people: ${ln(r)}`); }
    out.text = T.join("\n"); out.done = true; panel(out.quit ? [out.quit, ...head] : head, out.text);
  }

  // ---------------------------------------------------------------- the lab
  async function run() {
    warmUp(); SFX.setVol(0); const def = DEF, keep = (what, cam, r, o = {}) => { out.rows.push(Object.assign({ what, cam }, o, r)); return r; };
    Object.assign(env, { frozen: true, forced: "clear", hour: 15, cloudy: 0, rain: 0, wet: 0 }); say("waiting on the last few models", 0.02); await models(); out.phone = [phone()];
    let k = 0.05; const tick = (t, d) => say(t, k += d);
    // 1. as busy as the game gets, at every graphics level
    for (const cam of VIEWS) {
      go(cam); await crowd(...CROWD[0]); await wait(1.5);
      for (let l = 0; l < 5; l++) { tick(`${NAME[cam]}, graphics on ${LEVELS[l]}`, 0.015); MAIN.setLevel(l); topUp(); keep("level", cam, await measure(), { level: l }); }
      if (cam === BACK) for (const [n, q] of [["contact shadows on", { occ: true }], ["no glow", { bloom: false }], ["half the pixels", { px: 0.566 }], ["no grass", {}], ["no simple versions far away", {}], ["full detail far away", { keen: 1e6 }], ["neither one", { keen: 1e6 }], ["the way it is, again", {}]]) { MAIN.setLevel(def); R3.setQuality(q); GRASS.off = n === "no grass"; LOD.on = !/no simple|neither/.test(n); tick(`${NAME[cam]}, ${n}`, 0.01); topUp(); keep("part", cam, await measure(/far|neither|the way/.test(n) ? 4 : MEASURE), { n }); GRASS.off = false; LOD.on = true; }
      // traffic moves around, so the same view can be 8 ms apart a minute later. anything that costs less than that has to go on and off back to back, nothing else touched
      if (cam === BACK) { MAIN.setLevel(def); topUp(); const l = { on: [], off: [] }; for (let i = 0; i < 10; i++) { const n = i % 4 === 1 || i % 4 === 2 ? "off" : "on"; tick(`${NAME[cam]}, sharp shadows ${n}`, 0.004); R3.setQuality({ nigh: n === "on" ? 1024 : 0 }); l[n].push(await measure(1.2, 0.5)); } out.flip = Object.fromEntries(Object.entries(l).map(([n, r]) => [n, r.map(q => r1(1000 / q.fps))])); }
      // what a better looking phone would cost. there and back again, so heat and traffic even out
      if (cam === BACK) { const l = NICER.map(() => []); for (const order of [[0, 1, 2, 3, 4], [4, 3, 2, 1, 0], [0, 1, 2, 3, 4], [4, 3, 2, 1, 0]]) for (const i of order) { tick(`${NAME[cam]}, ${NICER[i][0]}`, 0.002); look_(1, NICER[i][1]); topUp(); l[i].push(r1(1000 / (await measure(1.2, 0.5)).fps)); } look_(def, null); out.nicer = NICER.map(([n], i) => [n, l[i]]); }
      MAIN.setLevel(def); Object.assign(env, { hour: 21.5, forced: "storm", cloudy: 1, rain: 0.9, wet: 1 }); tick(`${NAME[cam]}, wet night`, 0.02); topUp(); keep("wet night", cam, await measure()); Object.assign(env, { hour: 15, forced: "clear", cloudy: 0, rain: 0, wet: 0 });
    }
    // 2. cars and people till it breaks
    for (const cam of [TOP, BACK]) { go(cam); for (const [c, p] of CROWD) { tick(`${NAME[cam]}, ${c} cars, ${p} people`, 0.025); await crowd(c, p); const r = keep("crowd", cam, await measure(), { c, p }); if (r.fps < BROKE) break; } }
    // 3. draw calls, then triangles, till it breaks
    go(BACK); await crowd(...CROWD[0]);
    for (const [what, l, add] of [["draw calls", CALLS, addCalls], ["million triangles", TRIS, addTris]]) { for (const n of l) { tick(`${n} more ${what}`, 0.02); add(n); topUp(); const r = keep(what, BACK, await measure(), { n }); if (r.fps < BROKE) break; } clear(); await wait(0.5); }
    // 4. a drive, for the hiccups when new blocks load
    for (const cam of VIEWS) { tick(`driving, ${NAME[cam]}`, 0.03); go(cam); const q = snapToRoad(...SPOT[cam], 300, 3); drive = { r: q.r, i: 0, d: 1, s: 0, v: 25, out: 0, h: hold.a }; env.trafficMul = 1; pub.paced = true; keep("drive", cam, await measure(9, 9), { pace: MAIN.pace }); pub.paced = false; }
    // the same drive behind the car, sharper. held to 30 like the game does it, so late frames are the answer
    for (const [n, q] of NICER.slice(1, 3)) { tick(`driving, ${n}`, 0.02); look_(1, q); go(BACK); const t = snapToRoad(...SPOT[BACK], 300, 3); drive = { r: t.r, i: 0, d: 1, s: 0, v: 25, out: 0, h: hold.a }; env.trafficMul = 1; pub.paced = true; keep("nicer drive", BACK, await measure(9, 6), { pace: MAIN.pace, n }); pub.paced = false; look_(def, null); }
    // 5. the same thing as the start of 2. if it's slower now, that's heat
    tick("one more look, to see if it got hot", 0.02); go(BACK); await crowd(...CROWD[0]); keep("again", BACK, await measure(MEASURE, 2)); out.phone.push(phone()); say("done", 1); finish();
  }

  // ---------------------------------------------------------------- on and off
  // the lab goes through things one at a time, and traffic and heat move the numbers more than most of what it's looking for. this one only flips things on and off, right after each other, and says the difference
  const verdict = r => { const mid = l => { const q = l.slice().sort((x, y) => x - y); return (q[q.length / 2 - 1] + q[q.length / 2]) / 2; }, a = mid(r.on), b = mid(r.off), d = Math.abs(a - b), sure = d > 0.3 && (Math.min(...r.on) > b || Math.max(...r.on) < b) && (Math.min(...r.off) > a || Math.max(...r.off) < a); return `${NAME[r.cam]}, ${r.n}: ${sure ? "" : "too close to call. "}${a > b ? "costs" : "saves"} ${r1(d)} ms. on ${r.on.join(" ")}, off ${r.off.join(" ")}`; };
  // the rust in near.js only saves our own code time, so this one goes by that and not the whole frame. at 60 the screen would hide it
  async function rustAll() {
    warmUp(); Object.assign(env, { frozen: true, forced: "clear", hour: 15, cloudy: 0, rain: 0, wet: 0 }); say("waiting on the last few models", 0.02); await models();
    const slow = { ...NEAR, knows: () => false }, N = 12, L = [[46, 34], [180, 200]]; out.phone = [phone()]; out.flips = [];
    for (const [c, p] of L) { go(BACK); await crowd(c, p); await wait(1.5); await steady(); const r = { cam: BACK, on: [], off: [], fps: { on: [], off: [] } };
      for (let i = 0; i < N; i++) { const on = i % 4 === 0 || i % 4 === 3, k = on ? "on" : "off"; say(`${c} more cars, ${p} more people, rust ${k}`, (out.flips.length + i / N) / L.length); NPC.quick = on ? NEAR : slow; topUp(); const m = await measure(2, 0.5); r[k].push(m.code); r.fps[k].push(m.fps); r.n = `rust with ${m.cars} cars and ${m.people} people, our code a frame`; }
      NPC.quick = NEAR; out.flips.push(r); }
    out.phone.push(phone()); say("done", 1); const P = out.phone;
    out.text = ["boomont stress test, rust on and off", ...about(), `the phone by itself: chip ${P[0].chip} ms at the start, ${P[1].chip} at the end. code ${P[0].js} ms at the start, ${P[1].js} at the end`, "", ...out.flips.flatMap(r => [verdict(r), `  fps on ${r1(avg(r.fps.on))}, off ${r1(avg(r.fps.off))}`])].join("\n"); out.done = true; panel(["got it"], out.text);
  }
  async function flipAll() {
    warmUp(); const def = DEF; Object.assign(env, { frozen: true, forced: "clear", hour: 15, cloudy: 0, rain: 0, wet: 0 }); say("waiting on the last few models", 0.02); await models(); out.phone = [phone()]; out.flips = [];
    // the shaders with a piece left out get made once and kept, so flipping them doesn't mean making them again
    const L = [["sharp shadow code in every shader", on => cut("nigh", !on), VIEWS], ["the black square check", on => cut("bad", !on), VIEWS.slice(0, 1)], ["sharp shadows", on => R3.setQuality({ nigh: on ? 1024 : 0 })], ["grass", on => { GRASS.off = !on; }]], all = L.reduce((n, l) => n + (l[2] || [BACK]).length, 0); let k = 0;
    for (const cam of VIEWS) { go(cam); await crowd(...CROWD[0]); await wait(1.5); await steady();
      for (const [n, set, where = [BACK]] of L) { if (!where.includes(cam)) continue; MAIN.setLevel(def); const r = { n, cam, on: [], off: [] }; k++;
        for (let i = 0; i < 8; i++) { const on = i % 4 === 0 || i % 4 === 3; say(`${NAME[cam]}, ${n}, ${on ? "on" : "off"}`, (k - 1 + i / 8) / all); await set(on); r[on ? "on" : "off"].push(r1(1000 / (await measure(1.2, 0.5)).fps)); }
        await set(true); out.flips.push(r); } }
    MAIN.setLevel(def); out.phone.push(phone()); say("done", 1);
    const T = out.flips.map(verdict), P = out.phone;
    out.text = ["boomont stress test, on and off", ...about(), `the phone by itself: chip ${P[0].chip} ms at the start, ${P[1].chip} at the end. code ${P[0].js} ms at the start, ${P[1].js} at the end`, "", ...T].join("\n"); out.done = true; panel(["got it"], out.text);
  }

  // ---------------------------------------------------------------- what the chip spends its time on
  // nothing moves, one thing gets left out, and it asks for a pixel back every frame, so the wait is the chip and only the chip. it starts on the front of a frame before our code's done with
  // the end of it, so the real number's a bit higher. fine for comparing
  async function chipAll() {
    warmUp(); const def = DEF, R = R3.renderer, T = R3.thrift; Object.assign(env, { frozen: true, forced: "clear", hour: 15, cloudy: 0, rain: 0, wet: 0 }); say("waiting on the last few models", 0.02); await models(); out.phone = [phone()]; out.chip = [];
    const mats = () => { const s = new Set(); R3.scene.traverse(o => { for (const m of [o.material].flat()) if (m && m.isMaterial) s.add(m); }); return s; };
    const cut = async (k, v) => { CUT[k] = v; for (const m of mats()) if (m.isMeshStandardMaterial) m.needsUpdate = true; await shown(2); for (const p of R.info.programs) if (!p.kept) { p.kept = 1; p.usedTimes++; } };
    const shown = async n => { const a = drawn_, t = performance.now(); while (drawn_ - a < n && performance.now() - t < 2e4) await wait(0.02); };      // by the frame and not the clock, or a slow ipad would be here all night
    const plain = k => [() => cut("plain", k), () => cut("plain", null)], swap = (k, v, go) => { let had; return [() => { had = T[k]; T[k] = v; go(); }, () => { T[k] = had; go(); }]; }, sort = f => [() => R.setOpaqueSort(f), () => R.setOpaqueSort(null)], nop = () => {};
    const by = (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder, near = (a, b) => by(a, b) || a.z - b.z || a.id - b.id, thin = m => m.holes || m.alphaTest > 0 || m.alphaToCoverage ? 1 : 0, solid = (a, b) => by(a, b) || thin(a.material) - thin(b.material) || a.material.id - b.material.id || a.z - b.z || a.id - b.id;
    const leaves = v => { for (const t in R3.low || {}) R3.low[t].far.material.visible = v; }, one = v => { R3.hdr.scissorTest = v; R3.hdr.scissor.set(0, 0, v ? 1 : R3.hdr.width, v ? 1 : R3.hdr.height); };
    const gone = k => { let l = []; return [() => { l = [...mats()].filter(m => m.what === k && m.visible); for (const m of l) m.visible = false; }, () => { for (const m of l) m.visible = true; }]; }, both = (...l) => [async () => { for (const q of l) await q[0](); }, async () => { for (const q of l) await q[1](); }], leave = k => [() => cut(k, true), () => cut(k, false)], PX = LOD.PX;
    const carry = both([() => { CUT.carry = true; }, () => { CUT.carry = false; }], plain("things")), cheap = T.edges, jag = cheap ? swap("edges", false, R3.resize) : swap("smooth", false, R3.resize), soft = both(swap("edges", true, () => {}), swap("smooth", false, R3.resize)), msaa = both(swap("edges", false, () => {}), swap("smooth", true, R3.resize)), full = [() => R3.setQuality({ px: 0.99 }), () => MAIN.setLevel(def)];      // not quite 1, that turns on more grass
    const folk = () => (FOLK.data ? FOLK.data.people : []).flatMap(p => p.m).map(m => m.material), had = new Map(), put = f => async () => { for (const m of folk()) { if (!had.has(m)) had.set(m, m.alphaTest); f(m); m.needsUpdate = true; } await cut("folk", false); }, holey = [put(m => { m.alphaTest = 0.4; }), put(m => { m.alphaTest = had.get(m); })];
    // the second round. cars, people and props turned out to be over a third of it on ryan's phone, and smooth edges another quarter, so this one splits those up
    const PARTS = [
      ["shadows not redrawn", ...swap("rest", true, nop)], ["roads plain gray", ...plain("roads")], ["grass and dirt plain gray", ...plain("dirt")],
      ["cars plain gray", ...plain("cars")], ["people plain gray", ...plain("people")], ["props plain gray", ...plain("props")], ["all three plain gray", ...plain("things")], ["all three gray, but every corner still carries everything", ...carry],
      ["no cars at all", ...gone("cars")], ["no people at all", ...gone("people")], ["no props at all", ...gone("props")], ["simpler versions a lot sooner", () => { LOD.PX = PX * 3; }, () => { LOD.PX = PX; }],
      ["every car in the beat up paint", ...swap("calm", false, nop)], ["cars that can't get dented", ...leave("whole")], ["no night or rain in any of it", ...leave("day")], ["no night or rain, but brake lights and sirens still light things up", ...leave("sun")], ["people with holes in their paint, like before", ...holey], ["nothing with holes in it", ...leave("holes")],
      ["jagged edges", ...jag], ...cheap ? [["edges smoothed the old way, msaa", ...msaa], ["100% sharp", ...full]] : [["edges smoothed the cheap way", ...soft], ["the cheap way, all three plain gray too", ...both(soft, plain("things"))], ["the cheap way, 100% sharp", ...both(soft, full)]],
    ];
    const ALL = parts ? PARTS : [
      ["all but one pixel left out", () => one(true), () => one(false), VIEWS], ["shadows not redrawn", ...swap("rest", true, nop), VIEWS], ["street and ground plain gray", ...plain("street"), VIEWS], ["buildings plain gray", ...plain("walls"), VIEWS], ["cars, people and props plain gray", ...plain("things"), VIEWS],
      ["no trees", () => leaves(false), () => leaves(true)], ["no grass", () => { GRASS.off = true; }, () => { GRASS.off = false; }], ["no glow", () => R3.setQuality({ bloom: false }), () => R3.setQuality({ bloom: true })], ["no light map", ...swap("dark", true, nop)], ["jagged edges", ...jag], ...cheap ? [["edges smoothed the old way, msaa", ...msaa]] : [],
      ["copying the depth out, like it used to", ...swap("depth", false, R3.resize), VIEWS], ["the old fat shadow picture", ...swap("thin", false, R3.reshade)], ["smaller colors", ...swap("small", true, R3.resize)], ["nothing fades out of your way", () => cut("fade", true), () => cut("fade", false)], ["closest things drawn first", ...sort(near)], ["solid things drawn first", ...sort(solid)],
    ], all = ALL.reduce((n, l) => n + (l[3] || [BACK]).length, 0); let k = 0; const mid = l => { const q = l.slice().sort((a, b) => a - b); return q.length ? (q[q.length >> 1] + q[q.length - 1 >> 1]) / 2 : 0; };
    const look = async secs => { await shown(2); poke = []; await wait(secs); if (poke.length < 6) await shown(6 - poke.length); const l = poke.slice(2); poke = null; if (S.state !== "play") throw new Error("it got paused or the screen went off, so the numbers are no good. run it again."); return [mid(l.map(q => q[0])), mid(l.map(q => q[1]))]; };
    for (const cam of parts ? [BACK] : [BACK, ...VIEWS.filter(v => v !== BACK)]) {
      MAIN.setLevel(def); say(NAME[cam], k / all); froze = []; last = null; const hung = froze; go(cam); await crowd(...CROWD[0]); await wait(1.5); await steady(); const free = await measure(1.5, 0.3), cam_ = { cam, fps: free.fps, cars: free.cars, people: free.people, hung, rows: [], base: [] }; out.chip.push(cam_); froze = null; still = performance.now();
      for (const [n, off, back, where = [BACK]] of ALL) { if (!where.includes(cam)) continue; const r = { n, on: [], off: [] }; k++;
        for (let i = 0; i < 6; i++) { const gone = i % 4 === 1 || i % 4 === 2; say(`${NAME[cam]}, ${n}`, (k - 1 + i / 6) / all); if (gone && i % 4 === 1) await off(); if (!gone && i % 4 === 3) await back(); const m = await look(0.5); r[gone ? "off" : "on"].push(m[0]); if (!gone) cam_.base.push(m); }
        await back(); cam_.rows.push(r); }
      still = 0; }
    const stuck = l => { const sum = i => l.reduce((n, q) => n + q[i], 0); return l.length ? `getting going, it froze for a quarter second or more ${l.length} times, ${r1(sum(0) / 1000)} s in all, the worst ${r1(Math.max(...l.map(q => q[0])) / 1000)} s. ${r1(sum(1) / 1000)} s of that was our code. in those it made ${sum(2)} shaders, ${sum(3)} pictures and ${sum(4)} shapes` : "getting going, it never froze"; };
    out.phone.push(phone()); say("done", 1); const P = out.phone, line = r => { const a = mid(r.on), b = mid(r.off), d = a - b, sure = Math.abs(d) > 0.2 && (Math.min(...r.on) > Math.max(...r.off) || Math.max(...r.on) < Math.min(...r.off)); return `  ${r.n}: ${sure ? "" : "about the same. "}${r1(a)} to ${r1(b)}, ${d >= 0 ? "saves" : "costs"} ${r1(Math.abs(d))}`; };
    out.text = [`boomont stress test, ${parts ? "cars people and props" : "the chip"}`, ...about(), `${R3.hdr.width}x${R3.hdr.height} dots, the phone by itself: chip ${P[0].chip} ms at the start, ${P[1].chip} at the end. code ${P[0].js} ms at the start, ${P[1].js} at the end`, ...out.chip.flatMap(c => ["", `${NAME[c.cam]}, ${c.cars} cars, ${c.people} people: ${isFinite(c.fps) ? c.fps : "under 1"} fps. holding still, the chip takes ${r1(mid(c.base.map(m => m[0])))} ms a frame and our code ${r1(mid(c.base.map(m => m[1])))}`, stuck(c.hung), ...c.rows.map(line)])].join("\n"); out.done = true; panel(["got it. send ryan the numbers"], out.text);
  }

  // ---------------------------------------------------------------- how many things get drawn
  // for ipads. nothing we left out of the picture made ryan's any faster, so maybe it's not the picture. this goes by how long a frame really takes, since the wait for a pixel read the same no matter what.
  // under a minute and it hardly adds anything, because that ipad's been through enough
  async function drawsAll() {
    warmUp(); const def = DEF; Object.assign(env, { frozen: true, forced: "clear", hour: 15, cloudy: 0, rain: 0, wet: 0 }); say("waiting on the last few models", 0.02); await models();
    // an ipad only shows a frame every 16.7 ms, so anything that saves less than that hides. so this draws the town four times every frame and not once. a millisecond turns into four, and what one more draw
    // costs is (four times minus once) / 3. it only lets one frame wait on the chip at a time, or the whole ipad locks up.
    // painting the ground was what ryan's spent the most on, 12 of the 32 ms the town took, and 9 of that was the check for broken pixels (`BAD` in shaders.js). with that gone the town's 7, and a frame's still about 45. so this is everything that only happens once a frame. those don't turn into four, but four draws is enough work that the screen can't hide them
    const R = R3.renderer, T = R3.thrift, owe = T.owe, brakes = T.brakes; let k = 0;
    const none = () => {};
    const mute = (...names) => { const c = R.getContext(); return [() => { for (const n of names) c[n] = none; }, () => { for (const n of names) delete c[n]; }]; }, DRAWS = ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"], hud = $("hud");
    const LIST = [["once, the way you play it", () => { T.again = 0; T.owe = owe; }, () => { T.again = 3; T.owe = 1; }], ["four times", none, none], ["no shadows redrawn", () => { T.rest = true; }, () => { T.rest = false; }], ["with brake lights on the street, like before", () => { T.brakes = true; }, () => { T.brakes = brakes; }],
      ["no smaller copies made of pictures", ...mute("generateMipmap")], ["no pictures sent", ...mute("texSubImage2D")], ["no shapes sent", ...mute("bufferSubData")], ["nothing sent at all", ...mute("texSubImage2D", "bufferSubData", "generateMipmap")], ["no buttons or map on top", () => { hud.style.display = "none"; }, () => { hud.style.display = ""; }], ["nothing drawn", ...mute(...DRAWS)]];
    MAIN.setLevel(def); go(BACK); await crowd(...CROWD[0]); await wait(1.5); await steady(); const rows = LIST.map(([n]) => ({ n, l: [] })), steps = LIST.length * 2 + 2; still = performance.now();
    const look = async r => { say(r.n, k++ / steps); await wait(0.3); const l = log = blank(), n = drawn_, t = performance.now(); while (performance.now() - t < 1200 || drawn_ - n < 8 && performance.now() - t < 5000) await wait(0.02); const d = performance.now() - t; log = null; if (S.state !== "play") throw new Error("it got paused or the screen went off, so the numbers are no good. run it again."); r.l.push([d / Math.max(1, drawn_ - n), avg(l.code)]); };
    try {
      T.owe = 1; T.again = 3; await look({ n: "getting going", l: [] });
      for (const l of [[...LIST.keys()], [...LIST.keys()].reverse()]) for (const i of l) { say(LIST[i][0], k / steps); await LIST[i][1](); try { await look(rows[i]); } finally { await LIST[i][2](); } }
    } finally { T.owe = owe; T.again = 0; T.brakes = brakes; still = 0; }
    say("done", 1); const av = (l, i) => avg(l.map(q => q[i])), [one, four] = rows.map(r => av(r.l, 0)), each = r => (av(r.l, 0) - one) / 3, code = r => (av(r.l, 1) - av(rows[0].l, 1)) / 3;
    out.draws = rows; out.text = ["boomont stress test, four at a time", ...about(), `${R3.hdr.width}x${R3.hdr.height} dots, ${cars.length} cars, ${people.length} people`, "", `once, the way you play it: ${r1(one)} ms a frame, code ${r1(av(rows[0].l, 1))}`, `four times: ${r1(four)} ms, so one draw is ${r1(each(rows[1]))}, and ${r1(code(rows[1]))} of that's code`,
      ...rows.slice(2).map(r => `${r.n}: ${r1(av(r.l, 0))} ms (${r.l.map(q => r1(q[0])).join(", ")}), saves ${r1(four - av(r.l, 0))}, ${r1(av(rows[1].l, 1) - av(r.l, 1))} of that's code`)].join("\n"); out.done = true; panel(["got it. send ryan the numbers"], out.text);
  }

  // ---------------------------------------------------------------- how much room there is
  // 64 mb of pictures at a time, on top of the game. it writes down every step before it takes it, because the browser might not live through it. come back after a crash and it reads that
  const ROOM = "gtb-room", STEP = 64, MOST = 3072, notes = () => { try { return JSON.parse(localStorage.getItem(ROOM)); } catch (e) { return null; } }, note = o => { try { o ? localStorage.setItem(ROOM, JSON.stringify(o)) : localStorage.removeItem(ROOM); } catch (e) {} };
  const heap = () => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null;
  async function fill() {
    warmUp(); SFX.setVol(0); Object.assign(env, { frozen: true, forced: "clear", hour: 15, cloudy: 0, rain: 0, wet: 0 }); say("waiting on the last few models", 0.01); await models(); go(BACK); await steady();
    const N = 2048, static_ = new Uint32Array(N * N); let sd = 409; for (let i = 0; i < static_.length; i++) static_[i] = (sd = Math.imul(sd, 1664525) + 1013904223 | 0) | 0xff000000; const px = new Uint8Array(static_.buffer);      // tv static, so the chip can't squeeze it smaller
    const g = new THREE.PlaneGeometry(0.4, 0.4), o = notes_ = { mb: 0, fps: [], heap: heap(), about: about() }; clear(); extra = new THREE.Group(); R3.scene.add(extra);
    for (let mb = STEP; mb <= MOST; mb += STEP) {
      o.next = mb; note(o); say(`${mb} mb extra`, mb / MOST);
      for (let i = 0; i < 4; i++) { const t = new THREE.DataTexture(px, N, N); t.needsUpdate = true; const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t })), k = extra.children.length; m.position.set(car.x + (k % 16 - 8) * 0.45, 0.4 + (k >> 4) * 0.45, car.y); m.position.x += Math.sin(hold.a) * 14; m.position.z -= Math.cos(hold.a) * 14; m.rotation.y = -hold.a; m.frustumCulled = false; extra.add(m); }      // all of them get drawn every frame, or the phone could quietly put them away
      const f = (await measure(0.7, 0.4)).fps; if (gl.isContextLost()) return; o.mb = mb; if (mb % 256 === 0) o.fps.push([mb, f]); note(o);
    }
    o.next = 0; told(o, "it took all of it");
  }
  let notes_ = null;
  function told(o, how) {
    note(null); const head = [o.next ? `held ${o.mb} mb extra, quit at ${o.next}` : `held all ${o.mb} mb and never quit`];
    out.text = ["boomont stress test, the room one", ...o.about, "", ...head, how, `our own code was using ${o.heap ?? "?"} mb`, "", ...o.fps.map(([m, f]) => `+${m} mb: ${isFinite(f) ? f : "under 2"} fps`)].join("\n"); out.done = true; panel(head, out.text);
  }

  // ---------------------------------------------------------------- what to send back
  function about() {
    const dbg = gl.getExtension("WEBGL_debug_renderer_info"), chip = gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER), ua = navigator.userAgent, os = FIT.ios ? "ios" : /Android/.test(ua) ? "android" : /iPhone|iPad/.test(ua) ? "ios" : /Mac/.test(ua) ? "mac" : /Windows/.test(ua) ? "windows" : "something else", name = /; wv\)|Version\/4\.0 Chrome/.test(ua) ? "the browser inside another app, chrome " + (ua.match(/Chrome\/(\d+)/) || [])[1] : /Firefox\/(\d+)/.test(ua) ? "firefox " + RegExp.$1 : /Edg\w*\/(\d+)/.test(ua) ? "edge " + RegExp.$1 : /SamsungBrowser\/(\d+)/.test(ua) ? "samsung's browser " + RegExp.$1 : /Chrome\/(\d+)/.test(ua) ? "chrome " + RegExp.$1 : /Safari/.test(ua) ? "safari" : "no idea which browser";
    const hz = hz_ < 99 ? Math.round(1000 / hz_) : 0;
    return [`${os}, ${name}${framed ? ", inside a page" : ""}`, chip, `${innerWidth}x${innerHeight}, pixel ratio ${r1(devicePixelRatio)}, ${hz ? `screen about ${hz} hz` : "couldn't tell how fast the screen is"}, graphics on ${LEVELS[DEF]}, and when you're just playing it's on ${asked !== "auto" ? LEVELS[{ high: 1, medium: 2, low: 4 }[asked]] : FIT.was === undefined ? "nothing yet" : LEVELS[FIT.was]}${FIT.small ? `, memory's tight (${FIT.small})` : ""}, settings say ${asked}${typeof AWAKE === "undefined" ? "" : `, keep awake: ${AWAKE.how}`}`];
  }
  function finish() {
    const R = out.rows, ln = r => `${r.fps} fps, slow ones ${r.slow} ms, code ${r.code}, gpu ${r.gpu ?? "?"}, ${r.calls} calls, ${r.tris}m tris`, of = (w, cam) => R.filter(r => r.what === w && r.cam === cam), T = [];
    const head = [TOP, BACK].map(cam => { const l = of("crowd", cam), ok = l.filter(r => r.fps >= SMOOTH).pop(), bad = l.find(r => r.fps < BROKE), first = l[0]; return `${NAME[cam]}: ${ok ? `smooth up to ${ok.c} cars and ${ok.p} people` : `${Math.round(first.fps)} fps with normal traffic, so never quite smooth`}. ${bad ? `broke at ${bad.c} cars and ${bad.p} people` : "never broke"}.`; });
    T.push("boomont stress test, the lab one", ...about(), `the phone by itself: chip ${out.phone.map(p => p.chip).join(" ms at the start, ")} at the end. code ${out.phone.map(p => p.js).join(" ms at the start, ")} at the end`, "", ...head);
    if (out.flip) { const m = l => r1(avg(l)); T.push("", `sharp shadows, on and off back to back: ${m(out.flip.on)} ms a frame on, ${m(out.flip.off)} off. on ${out.flip.on.join(" ")}, off ${out.flip.off.join(" ")}`); }
    if (out.nicer) { T.push("", "WHAT A NICER PICTURE COSTS, behind the car"); for (const [n, l] of out.nicer) T.push(`${n}: ${r1(avg(l))} ms a frame. ${l.join(" ")}`); for (const r of of("nicer drive", BACK)) T.push(`driving at ${r.n}, holding ${r.pace}: ${ln(r)}, ${r.late}% late, worst ${r.worst} ms, ${r.long} hiccups`); }
    for (const cam of VIEWS) { T.push("", NAME[cam].toUpperCase()); for (const r of of("level", cam)) T.push(`${LEVELS[r.level]}: ${ln(r)}`); for (const r of of("part", cam)) T.push(`${r.n}: ${ln(r)}`); for (const r of of("wet night", cam)) T.push(`wet night: ${ln(r)}`); for (const r of of("crowd", cam)) T.push(`${r.c} cars ${r.p} people: ${ln(r)}`); for (const r of of("draw calls", cam)) T.push(`+${r.n} calls: ${ln(r)}`); for (const r of of("million triangles", cam)) T.push(`+${r.n}m tris: ${ln(r)}`); for (const r of of("drive", cam)) T.push(`driving, holding ${r.pace}: ${ln(r)}, ${r.late}% late, worst ${r.worst} ms, ${r.long} hiccups${r.soft ? `, a notch softer for ${r.soft}% of it` : ""}${r.sharp ? `, ${r.sharp}% sharper than usual` : ""}`); for (const r of of("again", cam)) T.push(`same as the start, hot: ${ln(r)}`); }
    out.text = T.join("\n"); out.done = true; panel(head, out.text);
  }
  const el = (tag, css, text) => { const e = document.createElement(tag); e.style.cssText = css; if (text) e.textContent = text; return e; };
  const COVER = "position:fixed;inset:0;z-index:9;overflow:auto;background:#09090c;padding:24px 6vw;user-select:text;-webkit-user-select:text;", BTN = "display:inline-block;background:var(--sodium);color:#15130f;border-radius:8px;font-size:24px;font-weight:800;padding:10px 22px;margin:16px 12px 16px 0;";
  function panel(head, text) {
    const p = el("div", COVER), pre = el("pre", "font:14px/1.45 monospace;white-space:pre-wrap;color:var(--dim);margin:0;", text), big = el("div", ""); for (const h of head) big.append(el("div", "font-size:26px;line-height:1.2;margin:6px 0;", h));
    const copy = el("button", BTN, "copy it"), share = el("button", BTN, "share it"), back = el("button", BTN + "background:none;color:var(--ink);", "back to the game");
    copy.onclick = async () => { try { await navigator.clipboard.writeText(text); copy.textContent = "copied. paste it in the chat"; } catch (e) { getSelection().selectAllChildren(pre); copy.textContent = "couldn't. it's highlighted, copy it yourself"; } }; share.onclick = () => navigator.share({ text }).catch(() => {}); back.onclick = () => { location.search = ""; };
    p.append(el("div", "font-size:44px;font-weight:800;font-style:italic;", "done"), big, copy); if (navigator.share) p.append(share); p.append(back, pre); document.body.append(p); hold = null; before = null; wantCars = wantPeople = 0; bar.remove(); S.state = "stress over";
  }
  function stop_(why, err) {
    const e = err || new Error(why); if (out.done) return; if (notes_) note(null); console.error(e); out.error = e.message; out.done = true; hold = null; before = reel = null; for (const m of [...document.querySelectorAll(".mv")]) m.remove(); const w = el("div", COVER); const again = el("button", BTN, "run it again"); again.onclick = () => { again.textContent = "hang on"; location.reload(); }; w.append(el("div", "font-size:30px;max-width:26em;", e.message), again); document.body.append(w);
  }
  hooks.ready.push(() => {
    const p = el("div", COVER + "display:grid;place-content:center;justify-items:start;"), b = el("button", BTN, "start"); p.append(el("div", "font-size:clamp(40px,8vw,72px);font-weight:800;font-style:italic;line-height:1;", "stress test"), el("div", "font-size:22px;line-height:1.3;max-width:30em;margin-top:14px;", roomy ? "this one finds out how much your phone can hold. it keeps piling up pictures till something gives, so the page is supposed to crash. when it does, open this same link again and it'll tell you how far it got. close your other apps first. takes about a minute." : drawy ? "this one leaves out one piece of a frame at a time to see what's slow. the picture freezes and it might go blank for a bit, that's supposed to happen. about a minute. close your other apps, turn off low power mode, and leave this on the screen the whole time. then hit share or copy at the end." : chippy ? `this one finds out what the graphics chip is busy with. the picture freezes and parts of it go gray or disappear, that's supposed to happen. ${parts ? "about two and a half minutes" : "three or four minutes"}. close your other apps, turn off battery saver (low power mode on an iphone), and leave this on the screen the whole time. then hit share or copy at the end.` : flips ? "this one turns one thing off and back on over and over, so it can tell what each one costs. looks like nothing's happening. about two minutes. turn off battery saver and leave this on the screen the whole time." : lab ? "the boring one. it tries sharper pictures, then piles on cars and people till the game breaks. about six minutes. turn off battery saver and leave this on the screen the whole time." : "sit back. the car drives itself around town for about four minutes while the game gets measured. hold a phone sideways, turn off battery saver, turn the sound up. there's a traffic jam at the end that's supposed to get ugly."), b); document.body.append(p);
    bar = el("div", "position:fixed;left:0;right:0;top:0;z-index:9;background:rgba(9,9,12,.8);padding:8px 6vw 10px;font-size:20px;"); bar.append(el("div", "margin-bottom:6px;"), el("div", "height:4px;width:0;background:var(--sodium);"));
    if (roomy && notes()) { p.remove(); pub.waiting = false; document.body.append(bar); return told(notes(), "the whole page died"); }      // it crashed last time
    const start = () => { if (start.did) return; start.did = 1; pub.waiting = false; window.save = () => {}; SAVE.crime = false; document.body.classList.add("calm"); MAIN.play(); p.remove(); document.body.append(el("div", "position:fixed;inset:0;z-index:7;touch-action:none;")); if (car === player) inCar();      // that's a clear sheet over the buttons, so a thumb can't get you out of the car halfway through
      if (lab || roomy || flips) { document.body.append(bar); say("getting ready", 0); } (roomy ? fill : rusty ? rustAll : drawy ? drawsAll : chippy ? chipAll : flips ? flipAll : lab ? run : show_)().catch(e => stop_(e.message, e)); };
    // this page is up before the game's done loading, and a tap in there just sat in line till it was. so the button says so, and it doesn't say start till the game's drawn a couple times and the
    // graphics chip's caught up. after that nothing gets drawn behind this page (main.js), so nothing's in the way of your tap. sound and staying awake have to happen right in the tap
    const off = (t, o) => { b.disabled = true; b.textContent = t; b.style.opacity = o; }, T = R3.thrift, owe = T.owe; off("loading, hang on", 0.45); T.owe = 1; pub.waiting = true; let seen = 0, was = 0;
    b.onclick = () => { if (b.disabled) return; off("got it, starting", 0.6); SFX.start(); requestAnimationFrame(() => setTimeout(start, 30)); }; b.onpointerdown = () => { b.style.opacity = 0.6; }; b.onpointerup = b.onpointercancel = b.onpointerleave = () => { if (!b.disabled) b.style.opacity = 1; };
    const t = setInterval(() => {
      if (pub.ready) { pollPad(); if (S.state === "play") { clearInterval(t); start(); } return; }      // a key or a controller button starts the game underneath, so go with it
      if (S.state === "load" || !S.state) return; const n = R3.renderer.info.render.frame; if (n !== was) { was = n; seen++; }
      if (S.state === "play" || seen > 2 && !R3.behind()) { pub.ready = true; T.owe = owe; b.disabled = false; b.textContent = "start"; b.style.opacity = 1; }
    }, 50);
  });
  return Object.assign(pub, { out, lab });
})();
