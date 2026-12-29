// who's near who, in rust (rust/near). cars and people ask that thousands of times a frame, and most of the time the answer's nobody.
// so rust answers that part, and the real code in bump.js, npc.js and traffic.js only runs when somebody's actually there. nobody drives or walks any different.
// this file and near.wasm come down once the title's up (main.js), so nobody waits on them. till they're here, or if they never show up, those three just do all of it themselves like they used to.
"use strict";
const NEAR = window.NEAR = (() => {
  const SIZE = 11, PERSON = 1, GONE = 2, POKES = 4, OUT = 8, MOVING = 16; let x = null, body, line, found, things, spot, who = [], on = false;
  async function load() {
    try {
      const { instance } = await WebAssembly.instantiate(await (await LOAD.get("near.wasm")).arrayBuffer()), e = instance.exports, m = e.memory.buffer;
      body = new Float64Array(m, e.bodies(), e.most() * SIZE); line = new Float64Array(m, e.line(), 144); found = new Uint32Array(m, e.found(), e.most()); things = new Float64Array(m, e.things(), 32 * 6); spot = new Float64Array(m, e.spot(), 6); x = e; NPC.quick = NEAR;
    } catch (e) { console.warn("no near.wasm, doing it the slow way", e); }
  }
  // where somebody is now. npc.js calls it right after it moves them
  function moved(a) {
    const n = a._n; if (!on || who[n] !== a) return; const o = n * SIZE, d = a.dog; body[o] = a.x; body[o + 1] = a.y; body[o + 2] = a.z || 0;
    if (a.isPed) { body[o + 7] = a.wide || 1; body[o + 8] = d && d.x !== undefined ? d.x : NaN; body[o + 9] = d && d.x !== undefined ? d.y : NaN; body[o + 10] = PERSON | (a.gone ? GONE : 0) | (a.down || a.hidden ? OUT : 0); return; }
    body[o + 3] = Math.cos(a.a); body[o + 4] = Math.sin(a.a); body[o + 5] = a.wid / 2; body[o + 6] = a.len / 2; body[o + 10] = (a.gone ? GONE : 0) | (a.spec.poke ? POKES : 0) | (Math.hypot(a.vx, a.vy) > 1 ? MOVING : 0);
  }
  // the start of a step in npc.js, the same time it sorts everybody into its own squares. it only knows where people are during that step, so stop() at the end of it
  function start() {
    on = false; if (!x) return; let n = 0; const most = body.length / SIZE; if (cars.length + people.length > most) return; on = true;
    for (const list of [cars, people]) for (const a of list) if (!a.hidden) { who[a._n = n++] = a; moved(a); } who.length = n; x.sort(n);
  }
  const knows = a => on && who[a._n] === a;      // somebody who just showed up isn't in there till the next step
  // these say false only when it's really nobody
  const company = a => x.company(a._n, a.x, a.y, a.z || 0) === 1, crowded = (p, r) => x.crowded(p._n, p.x, p.y, p.z || 0, r) === 1;
  const clash = a => x.clash(a._n, a.x, a.y, a.z, Math.cos(a.a), Math.sin(a.a)) === 1;
  const list = n => { const out = []; for (let i = 0; i < n; i++) out.push(who[found[i]]); return out; };
  // people within this far of touching them, or with a dog that is. rad is how far near() in npc.js would've looked
  const folks = (p, rad, far) => list(x.folks(p._n, p.x, p.y, p.z || 0, rad, far));
  // pushes somebody out of whoever and whatever they're in. bump.js says which props are by them, once the people are out of the way.
  // comes back with what they hit first, null if it was nothing, or undefined if the javascript has to do it
  function shove(p, r, fast, props) {
    const n = p._n, X = p.x, Y = p.y, z = p.z || 0; x.elbow(n, X, Y, z); p.x = spot[0]; p.y = spot[1]; const l = props(); if (l.length > 32) { p.x = X; p.y = Y; return undefined; }
    for (let i = 0, k = 0; i < l.length; i++) { const e = l[i]; things[k++] = e.x; things[k++] = e.y; things[k++] = e.c; things[k++] = e.s; things[k++] = e.hw; things[k++] = e.hl; }
    const did = x.shove(n, X, Y, z, p.x, p.y, r, fast, l.length); if (did === 2) { p.x = X; p.y = Y; return undefined; } p.x = spot[0]; p.y = spot[1]; if (!did) return null;
    const i = spot[5], most = body.length / SIZE, o = i < most ? who[i] : l[i - most]; return { o, h: [spot[2], spot[3], spot[4]], b: i < most ? BUMP.carBox(o) : o };
  }
  // who's close to the way a car's headed. W is from swath() in traffic.js
  function ahead(a, W, rad) { for (let i = 0; i < W.n; i++) { line[i * 2] = W.x[i]; line[i * 2 + 1] = W.y[i]; } return list(x.ahead(a._n, a.x, a.y, a.z, Math.sin(a.a), -Math.cos(a.a), a.len, rad, W.n)); }
  load();
  return { load, start, stop() { on = false; }, moved, knows, company, crowded, folks, shove, clash, ahead, get on() { return !!x; } };
})();
