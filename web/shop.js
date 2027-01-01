// the body shop. the close up cars and ryan's yard take seconds of math to make, and a phone used to do it while you were already playing. so they get made in here, on a
// core the game isn't using, and render3d.js picks them up when they're done. same file on both sides, like lod.js. if the browser won't do it, everything gets made the old way, just slower about it.
// README, "the first ten seconds"
"use strict";
const SHOP = (() => {
  const NEEDS = ["lib/three.min.js", "names.js", "core.js", "wreck.js", "models.js", "things.js", "cars.js", "ratrod.js", "sxs.js", "cart.js", "bikes.js", "slab.js", "carkinds.js", "bones.js", "colossus.js", "yard.js", "homes.js", "danile.js", "works.js", "digger.js"];
  // ---------------------------------------------------------------- in the back
  if (typeof document === "undefined") {
    self.window = self; self.document = { getElementById: () => null, addEventListener() {} };
    const pack = g => { const a = {}, own = new Set(), put = b => { own.add(b.array.buffer); return [b.array, b.itemSize, b.normalized]; }; for (const k in g.attributes) a[k] = put(g.attributes[k]); const ix = g.index && put(g.index), { own: o, mir, cuts } = g.userData; return [{ a, ix, bare: g.bare, user: { own: o, mir, cuts } }, [...own]]; };
    onmessage = ({ data: { cars, yard, phone } }) => {
      self.matchMedia = () => ({ matches: phone }); importScripts(...NEEDS);
      const send = (kind, k, make) => { let m = null, l = []; try { [m, l] = make(); } catch (e) { console.warn("shop: " + k + " " + e.message); } postMessage({ kind, k, ...m }, l); };
      for (const t of cars) send("car", t, () => { const g = carGeometry(t); WRECK.cut(g, t); const [m, l] = pack(g); return [{ ...m, cut: [WRECK.MID[t], WRECK.HALF[t]] }, l]; });
      for (const k of yard) send("yard", k, () => pack(YARD.sculpt(k))); postMessage({ kind: "done" }); close();
    };
    return;
  }
  // ---------------------------------------------------------------- up front
  const made = new Map(), had = new Set(), ID = (kind, k) => kind + " " + k; let crew = null, open = false;      // a null in made means the shop couldn't, so make it here
  function shut() { open = false; if (crew) crew.terminate(); crew = null; }
  function start(cars, yard) {
    try { crew = new Worker("shop.js"); open = true; crew.onerror = e => { console.warn("shop: " + e.message); shut(); }; crew.onmessage = ({ data: d }) => { if (d.kind === "done") return shut(); if (!had.has(ID(d.kind, d.k))) made.set(ID(d.kind, d.k), d.a ? d : null); }; crew.postMessage({ cars, yard, phone: matchMedia("(pointer: coarse)").matches }); } catch (e) { shut(); }
  }
  // nothing to wait for anymore: it's here, or it's never coming
  const ready = (kind, k) => !open || made.has(ID(kind, k));
  function take(kind, k) {
    const d = made.get(ID(kind, k)); made.delete(ID(kind, k)); had.add(ID(kind, k));      // somebody couldn't wait and made their own, so if it still shows up it goes in the trash
    if (!d) return null; const g = new THREE.BufferGeometry(), at = ([a, n, s]) => new THREE.BufferAttribute(a, n, s);
    for (const n in d.a) g.setAttribute(n, at(d.a[n])); if (d.ix) g.setIndex(at(d.ix)); if (d.bare !== undefined) g.bare = d.bare; for (const n in d.user) if (d.user[n] !== undefined) g.userData[n] = d.user[n]; if (d.cut) [WRECK.MID[k], WRECK.HALF[k]] = d.cut; return g;
  }
  // a close up car. cab is the plain version's notes on its windows and roof (cars.js). those are functions, and functions can't come through the door. where the glass is comes out the same
  // either way, and the fine print is only for sitting in the driver's seat, so that gets worked out if you ever do
  function car(t, cab) {
    const g = take("car", t); if (!g || !cab) return g || carGeometry(t); let all = null; const c = g.userData.cab = { sh: cab.sh, g0: cab.g0, g1: cab.g1 };
    for (const k of ["cols", "lv", "gR", "F", "W0", "half"]) Object.defineProperty(c, k, { get: () => (all || (all = carGeometry(t).userData.cab))[k] }); return g;
  }
  return { start, ready, take, car, get open() { return open; } };
})();
