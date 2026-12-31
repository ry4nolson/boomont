// how traffic drives. the driving's in rust (rust/logic, drive.rs is where to start). this hands it the streets, and does the few things it can't:
// blow a horn, look for walls, ask the trains and the lights. npc.js spawns the cars.
"use strict";
const TRAFFIC = K => {
  const { seen, rejoin, light } = K, { who, calls, paper } = NEAR, roads = [], tracks = [];      // roads and tracks are by number, the way rust knows them
  const back = a => { const r = roads[NEAR.back(a)]; if (r) a.r = r; }, x = () => NEAR.rust;

  // ---------------------------------------------------------------- the streets
  function road(r) {
    if (r._id !== undefined) return r._id; const n = r.p.length / 2, q = paper(3 + 3 * n); q[0] = r.w; q[1] = r.c; q[2] = (r.o ? 1 : 0) | (r.med ? 2 : 0) | (r.five ? 4 : 0) | (r.z ? 8 : 0); q.set(r.p, 3); if (r.z) q.set(r.z, 3 + 2 * n); r._id = x().road(n); roads[r._id] = r; return r._id;
  }
  const connect = r => x().connect(road(r)), control = (X, Y, c) => x().control(X, Y, !c ? 0 : c.sig !== undefined ? 1 : c.stop ? 2 : 3, c && c.sig || 0);
  function forget(l) { for (const r of l) if (r._id !== undefined) { x().unroad(r._id); roads[r._id] = undefined; r._id = undefined; } }
  // works.js tore it up
  function dug(r, z) { const id = road(r), q = paper(8 + z.neck.length); q.set([z.d, z.a, z.c, z.pace, z.keep, z.to, z.n, z.w[0]]); z.neck.forEach((v, i) => { q[8 + i] = v === null ? NaN : v; }); x().dug(id, z.neck.length); }
  // how far each lane is from the middle of the road. 0 is the one by the middle line (or the far left on a one way)
  function lanes(r) { if (r._ln) return r._ln; const n = x().lanes(road(r)); return r._ln = [...paper(n).subarray(0, n)]; }

  // ---------------------------------------------------------------- what rust asks for
  const scenes = new WeakMap(); Object.assign(calls, {
    segs(x0, y0, x1, y1) { const l = query(x0, y0, x1, y1, "segs").filter(s => s.r.c <= 6), ids = l.map(s => road(s.r)), q = paper(l.length * 5); l.forEach((s, i) => { q[i * 5] = s.ax; q[i * 5 + 1] = s.ay; q[i * 5 + 2] = s.bx; q[i * 5 + 3] = s.by; q[i * 5 + 4] = ids[i]; }); return l.length; },
    // somebody with somewhere to be (rescue.js)
    way(n, many) { const q = paper(3 + many * 3), at = k => ({ r: roads[q[k]], i: q[k + 1], d: q[k + 2] }), l = at(0), o = []; for (let k = 0; k < many; k++) o.push(at(3 + k * 3)); return o.every(e => e.r) ? o.indexOf(who[n].way(o, l)) : -1; },
    rails(X, Y, Z, S, n) {
      const m = x().memory.buffer, of = p => new Float64Array(m, p, n), l = TRAINS.marks({ X: of(X), Y: of(Y), Z: of(Z), S: of(S) }), q = paper(l.length * 4);
      l.forEach((e, i) => { let k = tracks.indexOf(e.c); if (k < 0) k = tracks.push(e.c) - 1; q[i * 4] = k; q[i * 4 + 1] = e.line; q[i * 4 + 2] = e.end; q[i * 4 + 3] = e.dumb; }); return l.length;
    },
    shut: k => TRAINS.shut(tracks[k]) ? 1 : 0, signal: (c, dx, dy) => "gyr".indexOf(light(c, dx, dy)), horn(n, d) { SFX.horn(who[n], d); }, seen: (X, Y, m, h) => seen(X, Y, m, h) ? 1 : 0, ground: (X, Y, z) => groundAt(X, Y, z).z,
    flee(n, fx, fy) { Object.assign(who[n], { flee: 1.2, fx, fy }); }, wall: (n, X, Y, a) => BUMP.wall(who[n], X, Y, a) ? 1 : 0, blocked: (n, X, Y, a) => BUMP.blocked(who[n], X, Y, a) ? 1 : 0,
    scene(n, reach) { scenes.set(who[n], BUMP.scene(who[n], reach)); }, touches: (n, X, Y, a) => scenes.get(who[n])(X, Y, a) ? 1 : 0, rejoin(n) { const a = who[n]; back(a); return rejoin(a) ? 1 : 0; },
  });

  // what the delivery trucks ask for. that's drops.js, and it isn't here till the title's up. till then nobody's home
  for (const [k, none] of Object.entries({ houses: 0, tall: 0, floor: 0, open: 0, hop: 0, climb: 0, stand: 0, threw: 0, landed: 0, picture: 0, smash: 0, bonk: 0 })) calls[k] = (...a) => globalThis.DROPS ? globalThis.DROPS.rust[k](...a) : none;

  // ---------------------------------------------------------------- driving
  function ready(a) { NEAR.moved(a, true); const s = a.spec; x().now(env.rain || 0, NEAR.number(car), car.x, car.y); x().spec(a._n, s.mass || 0, s.cruise || 0, s.sway || 0, (s.slow ? 1 : 0) | (s.bike ? 2 : 0) | (s.two ? 4 : 0) | (a.type === "badidea" ? 8 : 0) | (a.type === "possum" ? 16 : 0)); }
  function drive(a, n, dt) { if (!a.route) return false; const k = x().step(a._n, dt); if (k === 2) return cars.splice(n, 1); if (k) back(a); else { a.mode = "free"; a.idle = a.route = 0; } return !!k; }      // it's been gone so long rust forgot about it. it'll find its way back to a lane
  // t meters along that stretch. no v, and that's where it starts out. with one it's already rolling
  function start(a, r, i, d, t, v, lane) { ready(a); a.route = 1; x().start(a._n, road(r), i, d, t, v ?? NaN, lane ?? -1); back(a); return a; }
  // a car that got knocked around eases back into its lane from wherever it ended up
  function resume(a, r, i, d, t, lane) { ready(a); a.route = 1; x().resume(a._n, road(r), i, d, t, lane ?? -1); back(a); }
  // somebody just told them where to go
  function reroute(a) { if (!a.route) return; ready(a); x().reroute(a._n); back(a); }
  function turnBack(a) { if (!a.route) return false; NEAR.moved(a, true); const k = x().turn_back(a._n); back(a); return !!k; }
  function backOff(a) { if (a.route) x().back_off(a._n); }
  const LOUD = [0xff2fa0, 0x7dff1f, 0x8a2be2, 0xff7a00, 0x19e0d8];      // actual gta players. you can see them coming
  function oddball(a) { ready(a); x().oddball(a._n); const o = NEAR.quirk(a); if (o.nuts) Object.assign(a, o); if (o.nuts === "gta" && !a.spec.paint) a.color = pick(LOUD); }
  // where it's headed: how far along it is, and every piece of road from a little ways back to a few blocks up. start is where each one starts, in the same meters
  function route(a) { if (!a.route) return null; const n = x().route(a._n); if (!n) return null; const q = paper(2 + n * 6), legs = []; for (let k = 2; k < 2 + n * 6; k += 6) legs.push({ r: roads[q[k]], i: q[k + 1], d: q[k + 2], lane: q[k + 3], turn: q[k + 4], start: q[k + 5] }); return { s: q[0], cur: q[1], legs }; }
  let loudT = 0; function tick(dt) { x().tick(dt); if ((loudT -= dt) < 0) { loudT = 0.2; const l = cars.filter(c => c.siren && !c.hush && !c.dead), q = paper(l.length); l.forEach((c, i) => { q[i] = NEAR.number(c); }); x().sirens(l.length); } }
  return { oddball, drive, start, resume, reroute, turnBack, backOff, lanes, route, connect, control, forget, dug, tick };
};
