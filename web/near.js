// the javascript side of the rust (rust/logic). it hands over where everybody is, and asks who's near who. traffic.js is the driving half of it.
// for bump.js and npc.js, rust only answers "is anybody even there", and most of the time the answer's nobody. their real code runs when somebody is.
"use strict";
const NEAR = window.NEAR = (() => {
  const SIZE = 11, RIDE = 35, PERSON = 1, GONE = 2, POKES = 4, OUT = 8, MOVING = 16, LANE = 32, LOT = 64, DEAD = 128, PARKED = 256, WALKS = 512, AWAY = 1024, WILD = 2048, INTO = 4096, WAY = 8192, CALL = 16384, HALT = 32768, TOWED = 65536, NUTS = [0, "late", "phone", "lost", "max", "gta"];
  let x = null, most = 0, body, ride, list, found, things, spot, pad, on = false, step = 0, next = 0;
  const calls = {}, who = [], seen = [], free = [], turn = [], mine = new WeakMap();
  // rust asked for more room, and that throws out everything that was looking at the old room
  function look() { const at = [x.bodies(), x.rides(), x.list(), x.found(), x.things(), x.spot()], m = x.memory.buffer; body = new Float64Array(m, at[0], most * SIZE); ride = new Float64Array(m, at[1], most * RIDE); list = new Uint32Array(m, at[2], most); found = new Uint32Array(m, at[3], most); things = new Float64Array(m, at[4], 32 * 6); spot = new Float64Array(m, at[5], 6); }
  const wants = () => ({ m: { sin: Math.sin, cos: Math.cos, tan: Math.tan, atan: Math.atan, exp: Math.exp, atan2: Math.atan2, pow: Math.pow, random: () => Math.random() }, g: calls }), woke = i => { x = i.exports; most = x.most(); look(); };
  // the game can't drive without it, so it comes down with everything else before the title. no file, no game
  async function load() { woke((await WebAssembly.instantiate(await (await LOAD.get("logic.wasm")).arrayBuffer(), wants())).instance); }
  const wake = bytes => woke(new WebAssembly.Instance(new WebAssembly.Module(bytes), wants()));      // for the checks in tools/
  // room for n numbers that both sides can write on
  function paper(n) { const at = x.paper(n); if (!pad || pad.buffer !== x.memory.buffer || pad.byteOffset !== at || pad.length < n) pad = new Float64Array(x.memory.buffer, at, Math.max(n, 512)); return pad; }

  // everybody gets a number the first time they show up. it's theirs till we run out, and then it comes from whoever's been gone the longest. turn is how many people have had it
  function number(a) {
    let n = a._n; if (n !== undefined && who[n] === a) return n; const m = mine.get(a); if (m && turn[m[0]] === m[1]) n = m[0]; else { n = free.length ? free.shift() : next < most ? next++ : reuse(); mine.set(a, [n, turn[n] = turn[n] || 0]); } who[n] = a; seen[n] = step; return a._n = n;
  }
  function release(n) { who[n] = undefined; turn[n]++; x.forget(n); free.push(n); }
  function reuse() { const l = []; for (let n = 0; n < most; n++) if (seen[n] !== step) l.push(n); l.sort((a, b) => seen[a] - seen[b]); l.slice(0, 1024).forEach(release); return free.shift(); }
  // they never made it into the game. there's a lot of those, traffic tries a few spots before it finds one
  function never(a) { if (who[a._n] === a) release(a._n); }
  // where somebody is now, and what they're up to. npc.js calls it right after it moves them. all: even if they're not driving yet
  function moved(a, all) {
    if (!x) return; if (!body.length) look(); const n = number(a), o = n * SIZE, r = n * RIDE; body[o] = a.x; body[o + 1] = a.y; body[o + 2] = a.z || 0; ride[r + 1] = a.vx || 0; ride[r + 2] = a.vy || 0; ride[r + 34] = a.rig && !a.isPed ? number(a.rig) : -1;
    ride[r] = a.a; if (a.isPed) { const d = a.dog; body[o + 7] = a.wide || 1; body[o + 8] = d && d.x !== undefined ? d.x : NaN; body[o + 9] = d && d.x !== undefined ? d.y : NaN; body[o + 10] = PERSON | (a.gone ? GONE : 0) | (a.down || a.hidden ? OUT : 0) | (a.walk ? WALKS : 0) | (a.away ? AWAY : 0); return; }
    const lane = a.mode === "lane"; body[o + 3] = Math.cos(a.a); body[o + 4] = Math.sin(a.a); body[o + 5] = a.wid / 2; body[o + 6] = a.len / 2;
    body[o + 10] = (a.gone ? GONE : 0) | (a.spec.poke ? POKES : 0) | (Math.hypot(a.vx, a.vy) > 1 ? MOVING : 0) | (a.hidden || a.down ? OUT : 0) | (lane ? LANE : a.mode === "lot" ? LOT : 0) | (a.dead ? DEAD : 0) | (a.parked ? PARKED : 0) | (a.away ? AWAY : 0) | (a.wild ? WILD : 0) | (a.into ? INTO : 0) | (a.way ? WAY : 0) | (a.call ? CALL : 0) | (a.halt ? HALT : 0) | (a.rig && a.spec.tow ? TOWED : 0);
    ride[r + 19] = a.id; ride[r + 20] = a.nuts ? NUTS.indexOf(a.nuts) : 0; if (!lane && !all) return;
    ride[r + 3] = a.v || 0; ride[r + 4] = a.av || 0; ride[r + 5] = a.wheel || 0; ride[r + 6] = a.pitch || 0; ride[r + 7] = a.roll || 0; ride[r + 8] = a.nose || 0; ride[r + 9] = a.sig || 0; ride[r + 10] = a.blink || 0; ride[r + 11] = a.brake ? 1 : 0; ride[r + 12] = a.stuck || 0; ride[r + 13] = a.jam || 0; ride[r + 14] = a.panic || 0; ride[r + 15] = a.ghost || 0; ride[r + 16] = a.back || 0; ride[r + 17] = a.laneT || 0; ride[r + 18] = a.temper || 0; ride[r + 21] = a.gait || 0;
    ride[r + 22] = a.into ? PARK.slow(a) : Infinity; const h = a.halt; if (h) { ride[r + 23] = h.x; ride[r + 24] = h.y; ride[r + 25] = h.back; ride[r + 26] = h.r || 28; }
  }
  // and the other way, after rust drove it somewhere
  function back(a) {
    if (!body.length) look(); const n = a._n, o = n * SIZE, r = n * RIDE; a.x = body[o]; a.y = body[o + 1]; a.z = body[o + 2]; a.a = ride[r]; a.vx = ride[r + 1]; a.vy = ride[r + 2]; a.v = ride[r + 3]; a.av = ride[r + 4]; a.wheel = ride[r + 5]; a.pitch = ride[r + 6]; a.roll = ride[r + 7]; a.nose = ride[r + 8]; a.sig = ride[r + 9]; a.blink = ride[r + 10]; a.brake = ride[r + 11]; a.stuck = ride[r + 12]; a.jam = ride[r + 13]; a.panic = ride[r + 14]; a.ghost = ride[r + 15]; a.back = ride[r + 16]; a.laneT = ride[r + 17];
    const k = ride[r + 27]; a.around = k < 0 ? null : who[k] || null; a.flip = ride[r + 28]; a.swing = ride[r + 29]; a.inside = ride[r + 31]; a.d = ride[r + 32]; a.pulled = ride[r + 33]; a.bob = 0; return ride[r + 30];
  }
  const quirk = a => (body.length || look(), { nuts: NUTS[ride[a._n * RIDE + 20]], temper: ride[a._n * RIDE + 18] });      // what's wrong with them, if anything
  // the start of a step in npc.js, the same time it sorts everybody into its own squares. knows() is only right during that step, so stop() at the end of it
  function start() {
    on = false; if (!x) return; if (!body.length) look(); step++; let n = 0; if (!car.isPed || car.hidden) moved(car);
    for (const l of [cars, people]) for (const a of l) if (!a.hidden && n < most) { moved(a); seen[a._n] = step; list[n++] = a._n; } x.sort(n); on = true;
    if (step % 256 === 0) for (let i = 0; i < next; i++) if (who[i] && step - seen[i] > 600) who[i] = undefined;      // let go of whoever left, so the browser can throw them out
    x.now(env.rain || 0, number(car), car.x, car.y);
  }
  const knows = a => on && who[a._n] === a && seen[a._n] === step;      // somebody who just showed up isn't in there till the next step
  // these say false only when it's really nobody
  const company = a => x.company(a._n, a.x, a.y, a.z || 0) === 1, crowded = (p, r) => x.crowded(p._n, p.x, p.y, p.z || 0, r) === 1;
  const clash = a => x.clash(a._n, a.x, a.y, a.z, Math.cos(a.a), Math.sin(a.a)) === 1;
  // people within this far of touching them, or with a dog that is. rad is how far near() in npc.js would've looked
  const folks = (p, rad, far) => { const out = [], n = x.folks(p._n, p.x, p.y, p.z || 0, rad, far); for (let i = 0; i < n; i++) out.push(who[found[i]]); return out; };
  // pushes somebody out of whoever and whatever they're in. bump.js says which props are by them, once the people are out of the way.
  // comes back with what they hit first, null if it was nothing, or undefined if the javascript has to do it
  function shove(p, r, fast, props) {
    const n = p._n, X = p.x, Y = p.y, z = p.z || 0; x.elbow(n, X, Y, z); p.x = spot[0]; p.y = spot[1]; const l = props(); if (l.length > 32) { p.x = X; p.y = Y; return undefined; }
    for (let i = 0, k = 0; i < l.length; i++) { const e = l[i]; things[k++] = e.x; things[k++] = e.y; things[k++] = e.c; things[k++] = e.s; things[k++] = e.hw; things[k++] = e.hl; }
    const did = x.shove(n, X, Y, z, p.x, p.y, r, fast, l.length); if (did === 2) { p.x = X; p.y = Y; return undefined; } p.x = spot[0]; p.y = spot[1]; if (!did) return null;
    const i = spot[5], o = i < most ? who[i] : l[i - most]; return { o, h: [spot[2], spot[3], spot[4]], b: i < most ? BUMP.carBox(o) : o };
  }
  // bump.js takes a step back if it put a car in another one. keep before, undo after
  const keep = a => { if (a._n !== undefined) x.keep(a._n); }, undo = a => { if (a._n !== undefined) x.undo(a._n); }, behind = (a, b) => x.behind(number(a), number(b)) === 1;
  return { load, wake, calls, who, number, never, paper, start, stop() { on = false; }, moved, back, quirk, knows, company, crowded, folks, shove, clash, keep, undo, behind, get rust() { return x; }, get on() { return !!x; } };
})();
