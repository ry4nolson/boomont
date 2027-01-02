// the salon. hair, beards, faces and cut up shirts for people somebody made (looks.js) get made in here, on a core the game isn't using. it used to happen while you were driving, one person after another, every one of
// them stopped the game, and that was most of the freezing in the first 15 seconds on a phone. same file on both sides, like shop.js. if the browser won't do it, everybody gets done in the game like before, just slower about it.
// README, "the first ten seconds"
"use strict";
const SALON = (() => {
  const NEEDS = ["lib/three.min.js", "names.js", "core.js", "looks.js", "locks.js", "grow.js", "crop.js", "faces.js"];
  // ---------------------------------------------------------------- in the back
  const back = typeof document === "undefined"; if (back) {
    self.window = self; self.document = { getElementById: () => null, addEventListener() {}, createElement: () => new OffscreenCanvas(1, 1) }; const folk = new Map(); let line = null, art = false;
    self.FOLK = { find: n => folk.get(n) }; self.LOAD = { get: async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + " " + r.status); return r; } };
    const pack = g => { const a = {}; for (const k in g.attributes) { const b = g.attributes[k]; a[k] = [b.array, b.itemSize, b.normalized]; } return { a, ix: g.index && [g.index.array, 1, false], r: g.boundingSphere && g.boundingSphere.radius }; };
    const JOB = {
      // somebody's body, and which parts of it are skin and hair if nobody's worked that out yet
      body(d) { const P = { ...d.P, m: d.m.map((q, i) => ({ geometry: thaw(q), material: { map: { image: i ? null : d.img } } })) }; folk.set(P.name, P); if (P.sorted) return {}; LOOKS.sort(P); return { gk: P.m.map(m => m.geometry.attributes.gk.array), tones: Object.fromEntries(Object.entries(P.tones).map(([k, v]) => [k, v.value.toArray()])) }; },
      async face({ look }) { await FACES.load(); return { l: FACES.fit(look).map(pack) }; },
      async hair({ look, who, n, far, hat }) { if (look.race) await FACES.load(); LOOKS.wearing(look); const [g, t] = GROW.grow(who, n, far, hat), q = { l: [pack(g)] }; if (!art) { art = true; q.art = t.image.data; } return q; },
      crop({ who, top }) { return { l: [pack(CROP.cut(folk.get(who), top))] }; }
    };
    onmessage = ({ data: d }) => {
      if (d.phone !== undefined) { self.matchMedia = () => ({ matches: d.phone }); importScripts(...NEEDS); return; }
      line = (line || Promise.resolve()).then(async () => { let q = null; try { q = await JOB[d.kind](d); } catch (e) { console.warn("salon: " + d.id + " " + e.message); } postMessage({ id: d.id, ...q, ok: !!q }); });
    };
  }
  function thaw(q) { const g = new THREE.BufferGeometry(), at = ([a, n, s]) => new THREE.BufferAttribute(a, n, s); for (const k in q.a) g.setAttribute(k, at(q.a[k])); if (q.ix) g.setIndex(at(q.ix)); if (q.r) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), q.r); return g; }
  if (back) return {};
  // ---------------------------------------------------------------- up front
  const out = new Map(), lost = new Set();  let crew = null, no = false, idle = 0, fed = new WeakSet();      // out is what's being worked on, lost is what didn't come out right, so that gets made here
  function shut(why) { if (why) { no = true; console.warn("salon: " + why); } clearTimeout(idle); if (crew) crew.terminate(); crew = null; out.clear(); fed = new WeakSet(); }
  function open() {
    if (crew || no) return !no; try { crew = new Worker("salon.js"); crew.onerror = e => shut(e.message || "it broke"); crew.onmessage = ({ data: d }) => { const f = out.get(d.id); out.delete(d.id); if (f) { if (d.ok) f(d); else lost.add(d.id); } rest(); }; crew.postMessage({ phone: matchMedia("(pointer: coarse)").matches }); } catch (e) { shut(e.message); } return !no;
  }
  // nobody's asked for anything in a while, so give the phone its memory back
  function rest() { clearTimeout(idle); if (!out.size) idle = setTimeout(() => shut(), 20000); }
  function ask(id, d, f) { if (out.has(id)) return; clearTimeout(idle); out.set(id, f); crew.postMessage({ ...d, id }); }
  // the body goes over first. its picture has to get copied, and that takes a second
  function body(P) {
    const id = "body " + P.name; if (fed.has(P) || out.has(id)) return; const ours = crew; out.set(id, d => { fed.add(P); if (!d.gk || P.sorted) return; LOOKS.tones(P); for (const k in d.tones) P.tones[k].value.fromArray(d.tones[k]); P.m.forEach((m, i) => { const K = m.geometry.attributes.gk; K.array.set(d.gk[i]); K.needsUpdate = true; }); P.sorted = 1; });
    createImageBitmap(P.m[0].material.map.image, { premultiplyAlpha: "none", colorSpaceConversion: "none" }).then(img => { if (crew !== ours || !crew) return; const { name, J, dye, sex, tail, sorted } = P, m = P.m.map(({ geometry: g }) => { const a = {}; for (const k in g.attributes) { const b = g.attributes[k]; a[k] = [b.array, b.itemSize, b.normalized]; } return { a, ix: [g.index.array, 1, false] }; }); crew.postMessage({ kind: "body", id, P: { name, J, dye, sex, tail, sorted }, m, img }, [img]); }).catch(e => { if (crew === ours) shut(e.message); });
  }
  // is everything this one wears made? ask and it starts. people.js and guests.js, before somebody comes to town
  function ready(l) {
    const P = FOLK.find(l.who); if (!P || !P.m) return false; if (!open()) return CROP.ready(l) && PARTS.ready(l); const q = PARTS.need(l); if (!q) return false; const crop = CROP.need(l), face = q.look.race && !FACES.fitted(q.look), mine = []; if (P.sorted && !crop && !face && !q.length) return true;
    if (!P.sorted || !fed.has(P)) { body(P); return false; }
    const job = (id, d, f, here) => { if (lost.has(id)) mine.push(here); else ask(id, d, f); };
    if (crop) job("crop " + crop, { kind: "crop", who: l.who, top: l.top }, d => CROP.take(l, thaw(d.l[0])), () => CROP.ready(l)); if (face) job("face " + LOOKS.wearing(q.look).n, { kind: "face", look: q.look }, d => FACES.take(q.look, d.l.map(thaw)), () => FACES.fit(q.look));
    for (const [kind, n, hat, far, who] of q) { if (!GROW.has(n)) { mine.push(() => PARTS.get(kind, n, hat, far, who)); continue; } job([kind, n, hat, far, who].join(), { kind: "hair", look: q.look, who, n, hat, far }, d => { if (d.art) LOCKS.framed(d.art); PARTS.get(kind, n, hat, far, who, [thaw(d.l[0]), LOCKS.picture()]); }, () => PARTS.get(kind, n, hat, far, who)); }
    if (mine.length) mine[0](); return false;
  }
  return { ready, get open() { return !!crew; }, get busy() { return out.size; }, get lost() { return lost; } };
})();
