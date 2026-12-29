// who's near who, in rust (rust/near). cars and people ask that thousands of times a frame, and most of the time the answer's nobody.
// so rust answers that part, and the real code in bump.js, npc.js and traffic.js only runs when somebody's actually there. nobody drives or walks any different.
// this file and near.wasm come down once the title's up (main.js), so nobody waits on them. till they're here, or if they never show up, those three just do all of it themselves like they used to.
"use strict";
const NEAR = window.NEAR = (() => {
  const SIZE = 11, PERSON = 1, GONE = 2, POKES = 4; let x = null, body, line, found, who = [], on = false;
  async function load() {
    try {
      const { instance } = await WebAssembly.instantiate(await (await LOAD.get("near.wasm")).arrayBuffer()), e = instance.exports, m = e.memory.buffer;
      body = new Float64Array(m, e.bodies(), e.most() * SIZE); line = new Float64Array(m, e.line(), 144); found = new Uint32Array(m, e.found(), e.most()); x = e; NPC.quick = NEAR;
    } catch (e) { console.warn("no near.wasm, doing it the slow way", e); }
  }
  // where somebody is now. npc.js calls it right after it moves them
  function moved(a) {
    const n = a._n; if (!on || who[n] !== a) return; const o = n * SIZE, d = a.dog; body[o] = a.x; body[o + 1] = a.y; body[o + 2] = a.z || 0;
    if (a.isPed) { body[o + 7] = a.wide || 1; body[o + 8] = d && d.x !== undefined ? d.x : NaN; body[o + 9] = d && d.x !== undefined ? d.y : NaN; body[o + 10] = PERSON; return; }
    body[o + 3] = Math.cos(a.a); body[o + 4] = Math.sin(a.a); body[o + 5] = a.wid / 2; body[o + 6] = a.len / 2; body[o + 10] = (a.gone ? GONE : 0) | (a.spec.poke ? POKES : 0);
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
  // who's close to the way a car's headed. W is from swath() in traffic.js
  function ahead(a, W, rad) { for (let i = 0; i < W.n; i++) { line[i * 2] = W.x[i]; line[i * 2 + 1] = W.y[i]; } return list(x.ahead(a._n, a.x, a.y, a.z, Math.sin(a.a), -Math.cos(a.a), a.len, rad, W.n)); }
  load();
  return { load, start, stop() { on = false; }, moved, knows, company, crowded, folks, clash, ahead, get on() { return !!x; } };
})();
