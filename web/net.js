// playing with friends. everybody on the same link shows up in each other's town. server/room.js passes the messages, and that's all it does.
// your phone runs your car and nobody else's. it tells the others where you are 15 times a second, and they draw a stand in for you.
// traffic, people on the street, cops and missions are still each person's own.
// if the server's gone, or you never asked for any of this, none of it does anything and the game's the same as ever.
"use strict";
const NET = (() => {
  const LIVE = "play.boomont.com", V = 1, S = GAME.S, now = () => performance.now(), local = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname);
  const COLS = ["#7fd4ff", "#ff9ad5", "#a6f07a", "#ffd257", "#c9a6ff", "#ff9d6b", "#6ff0d0", "#f3eee0"], TYPES = Object.keys(VEH), MOUNTS = ["", "maloo", "moon"];
  const host = () => new URLSearchParams(location.search).get("server") && local ? new URLSearchParams(location.search).get("server") : local ? location.host : LIVE, all = new Map(), uid = code(16);
  let room = "", ws = null, me = 0, up = false, heard = 0, pinged = 0, rtt = 0.08, tries = 0, again = 0, sendT = 0, skyT = 0, last = null, trips = [], asked = false, still = 0, meet = false, told = 0, wait = "", here = false, hall = 0;
  function code(n) { const a = "abcdefghjkmnpqrstuvwxyz23456789", r = crypto.getRandomValues(new Uint8Array(n)); return [...r].map(v => a[v % a.length]).join(""); }
  const good = c => /^[a-z0-9]{6,16}$/.test(c || ""), clean = s => String(s || "").replace(/[^\p{L}\p{N} '.-]/gu, "").trim().slice(0, 12), num = (v, a, b) => Number.isFinite(v) ? clamp(v, a, b) : 0;
  const link = () => (local ? location.origin + location.pathname : `https://${LIVE}/friend`) + "?with=" + room;

  // ---------------------------------------------------------------- the connection
  function join(c) { if (!good(c)) return; if (room) leave(); room = c; tries = 0; meet = true; told = 0; try { const u = new URL(location.href); u.searchParams.set("with", c); history.replaceState(null, "", u); } catch (e) {} open(); ui(); }
  function leave() { room = ""; up = false; clearTimeout(again); if (ws) { const w = ws; ws = null; w.close(1000); } for (const f of [...all.values()]) drop(f); try { const u = new URL(location.href); u.searchParams.delete("with"); history.replaceState(null, "", u); } catch (e) {} ui(); }
  function open() {
    clearTimeout(again); let w; try { w = ws = new WebSocket(`${local ? "ws" : "wss"}://${host()}/room/${room}?k=${uid}`); } catch (e) { return lost(null); }
    w.binaryType = "arraybuffer"; heard = now(); w.onopen = () => { if (w === ws) { heard = now(); pinged = 0; trips = []; asked = false; } }; w.onclose = e => lost(w, e.code); w.onerror = () => {};
    w.onmessage = e => { if (w !== ws) return; heard = now(); try { typeof e.data === "string" ? words(e.data) : where(new DataView(e.data)); } catch (x) { console.warn("net", x); } };
  }
  // it dropped, or never picked up. keep trying, a little slower each time. you can drive the whole while
  function lost(w, why) {
    if (w !== ws) return; ws = null; const was = up; up = false; if (!room) return; if (why === 4001) { HUD.toast("that one's full", 4); return leave(); }
    if (was) HUD.toast("lost the connection. trying again", 3); else if (tries === 2) HUD.toast("can't get through. you're on your own for now", 4);
    again = setTimeout(open, Math.min(20000, 700 * 1.8 ** tries++) * (0.8 + Math.random() * 0.4)); ui();
  }
  const say = o => { if (up && ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
  const hello = () => ({ t: "me", v: V, u: uid, name: clean(SAVE.name), ...PICK.wire(), fit: SAVE.fit, ink: INK.own(), suit: SUIT.on ? 1 : 0, ...(hall ? { hall } : {}) });      // hall is 13 break. 1 is standing around, 2 is in the middle of a game
  function words(m) {
    if (m === "pong") { asked = false; trips.push(clamp((now() - pinged) / 1000, 0, 2)); if (trips.length > 8) trips.shift(); rtt = Math.min(...trips); return; }      // the quickest of the last few. a slow one is mostly the phone being busy, not the wire
    const q = JSON.parse(m), f = all.get(q.id);
    if (q.t === "full") { HUD.toast("that one's full", 4); return leave(); }
    if (q.t === "hi") {
      const back = me && tries; me = q.id; up = true; tries = 0; last = null; ws.send(JSON.stringify(hello())); const l = q.all.slice(0, 7); for (const o of [...all.values()]) if (!l.some(p => p.u === o.u)) drop(o); for (const p of l) greet(p, true);
      if (!l.length) meet = false; HUD.toast(back ? "you're back" : l.length ? `you're in with ${l.map(p => clean(p.name) || "a friend").join(", ")}` : "you're in. send them the link", 3); ui();
    }
    else if (q.t === "me") { greet(q); skyT = Math.min(skyT, 0.5); }
    else if (q.t === "bye") { if (f) { HUD.toast(f.name + " left", 3); drop(f); ui(); } }
    else if (!f) return;
    else if (q.t === "honk") { const p = f.pet; if (p) p.k.say(p); else if (f.v && f.on) SFX.horn(f.v, 0.5); }
    else if (q.t === "sky") { if (q.ask) { if (boss() === me && !MISSIONS.cur) { MAIN.sky({ ...MAIN.sky(), hour: num(q.hour, 0, 23.999) }, true); skyT = 0; } } else if (f.id === boss() && !MISSIONS.cur) { MAIN.sky({ hour: num(q.hour, 0, 23.999), storm: q.storm ? 1 : 0, left: num(q.left, 0, 400), real: SKY.clean(q.real) }, true); NPC.clock = num(q.clock, 0, 1e7); } }
    else if (q.t === "hit") ouch(f, q);
    else if (q.t === "pool") POOL.heard(f, q);
  }
  // somebody's here, or changed their name
  function greet(q, old) {
    let f = all.get(q.id); if (f && f.u !== q.u) { drop(f); f = null; } for (const o of [...all.values()]) if (o.u === q.u && o.id !== q.id) drop(o);
    if (!f) { const id = num(q.id, 1, 8) | 0; f = { id, u: String(q.u).slice(0, 24), col: COLS[id - 1], x: 0, y: 0, n: 0, off: null, v: null, left: null, body: null, pet: null, tag: document.createElement("span") }; f.tag.style.color = f.col; f.tag.hidden = true; $("tags").append(f.tag); all.set(id, f); if (!old) f.fresh = true; }
    if (q.v !== V && !told) { told = 1; if (q.v > V) UPDATE.look(); HUD.toast(q.v > V ? "you've got an old copy of the game. get the update in the menu" : "they've got an old copy of the game. tell them to get the update in the menu", 6); }
    f.v_ = q.v; f.name = clean(q.name) || (all.size > 1 ? "friend " + f.id : "your friend"); f.me = String(q.me); f.mk = f.me === "mine" ? LOOKS.read(q.look) : null; f.fit = q.fit; f.ink = INK.good(q.ink, f.me); f.suit = q.suit === 1 ? 1 : 0; f.tag.textContent = f.name; if (f.fresh) { f.fresh = false; HUD.toast(f.name + " showed up", 3); }
    const h = q.v === V && (q.hall === 1 || q.hall === 2) ? q.hall : 0; if (h && !f.hall && !POOL.on && !MISSIONS.cur && S.state === "play" && now() - (f.hallT || -1e9) > 60000) { f.hallT = now(); HUD.chat(`${f.name} just walked into ${POOL.NAME}`, 4); } f.hall = h; POOL.seen(f); ui();
  }
  // you skipped ahead in the menu. if it's your clock everybody follows it, and if it isn't, ask whoever's it is
  const skip = () => { if (boss() === me) skyT = 0; else say({ t: "sky", ask: 1, ...MAIN.sky() }); };
  const boss = () => Math.min(me, ...all.keys());      // whoever's been here longest, more or less. their weather and their clock
  function away(f) { for (const k of ["v", "left"]) if (f[k]) { const i = cars.indexOf(f[k]); if (i >= 0) cars.splice(i, 1); f[k] = null; } if (f.body) { const i = people.indexOf(f.body); if (i >= 0) people.splice(i, 1); f.body = null; } unpet(f); f.tag.hidden = true; f.n = 0; f.off = null; }
  function unpet(f) { if (!f.pet) return; const l = CREW.pets, i = l.indexOf(f.pet); if (i >= 0) l.splice(i, 1); f.pet = null; }
  function drop(f) { away(f); f.tag.remove(); all.delete(f.id); POOL.seen(null); }

  // ---------------------------------------------------------------- where everybody is
  // one position, packed small. 1 is the car they're in, 2 is the one they left at the curb, 3 is them on foot
  const i8 = (d, o, v, k) => d.setInt8(o, clamp(Math.round(v * k) || 0, -127, 127)), u8 = (d, o, v, k = 1) => d.setUint8(o, clamp(Math.round(v * k) || 0, 0, 255)), i16 = (d, o, v, k) => d.setInt16(o, clamp(Math.round(v * k) || 0, -32767, 32767));
  function pack(kind, v) {
    const d = new DataView(new ArrayBuffer(kind === 3 ? 44 : 56)), foot = kind === 3; u8(d, 0, kind); u8(d, 1, rtt * 500); d.setUint32(2, now()); d.setFloat32(6, v.x); d.setFloat32(10, v.y); d.setFloat32(14, v.z || 0); d.setFloat32(18, angDiff(v.a, 0)); const go = S.state === "play" && !HUD.mapOpen; i16(d, 22, go ? v.vx : 0, 200); i16(d, 24, go ? v.vy : 0, 200);
    if (foot) { u8(d, 26, v.pose, 50); u8(d, 27, v.amp, 200); d.setFloat32(28, v.phase % (TAU * 64)); u8(d, 32, v.hop || 0, 80); u8(d, 33, (v.gun ? 1 : 0) | (v.down ? 2 : 0) | Math.max(0, HELD.KINDS.indexOf(v.gun)) << 2); u8(d, 34, S.mount ? MOUNTS.indexOf(S.mount.n) : 0); return d; }
    i16(d, 26, go ? v.av : 0, 2000); u8(d, 28, TYPES.indexOf(v.type)); d.setUint32(29, new THREE.Color(v.color).getHex()); u8(d, 33, v.hp / v.spec.hp, 250); d.setUint16(34, (v.driver ? 1 : 0) | (v.brake ? 2 : 0) | (v.lit ? 4 : 0) | (v.siren ? 8 : 0) | (v.dead ? 16 : 0) | (v.burn ? 32 : 0) | (v.air ? 64 : 0) | (v.sig === -1 ? 128 : v.sig === 1 ? 256 : 0) | (v.down ? 512 : 0) | (window.TOW ? TOW.kind(v) : 0) << 10);
    i8(d, 36, v.wheel || 0, 150); i8(d, 37, v.pitch, 2000); i8(d, 38, v.roll, 2000); i16(d, 39, v.nose || 0, 5000); i16(d, 41, v.tip || 0, 5000); u8(d, 43, v.slide || 0, 250); u8(d, 44, v.sinking || 0, 50); d.setUint32(45, WRECK.pack(v)); i8(d, 49, v.bob || 0, 200); i16(d, 50, v.air ? v.vz : 0, 200); return d;
  }
  // this is somebody else's phone talking, so nothing in it gets believed until it's been checked
  function where(d) {
    const f = all.get(d.getUint8(0)); if (!f || f.v_ !== V) return; const o = 1, kind = d.getUint8(o), t = now(), sent = d.getUint32(o + 2) / 1000, [x, y] = window.ROAM ? ROAM.seen(f, d.getFloat32(o + 6), d.getFloat32(o + 10)) : [d.getFloat32(o + 6), d.getFloat32(o + 10)], z = d.getFloat32(o + 14), a = d.getFloat32(o + 18); if (![x, y, z, a].every(Number.isFinite) || Math.abs(x) > 5e4 || Math.abs(y) > 5e4 || Math.abs(z) > 200) return;
    // their clock isn't ours. the fastest message we've seen says how far apart they are, and anything slower than that was just late
    const gap = t / 1000 - sent; f.off = f.off === null || gap < f.off || gap > f.off + 3 ? gap : f.off + 0.0004; f.seen = t; const trip = Math.min(0.4, d.getUint8(o + 1) / 1000 + rtt / 2), s = { at: sent + f.off - trip, x, y, z, a, vx: d.getInt16(o + 22) / 200, vy: d.getInt16(o + 24) / 200, av: 0, vz: 0 };
    let e; if (kind === 3) {
      if (f.on) f.on = 0; e = f.body; if (!e) { e = f.body = makePerson(x, y, { away: 1, crew: 1, z, a, hp: 100, wear: "" }); } const named = CREW.folks.some(q => q.n === f.me && !q.town) && f.me !== SAVE.me && ![...all.values()].some(q => q !== f && q.me === f.me && q.id < f.id); const reg = PICK.is(f.me); if (named || reg) e.who = f.me; else if (e.you || CREW.folks.some(q => q.n === e.who)) e.who = null; e.you = reg ? 1 : 0; made(e, f); e.tall = named ? 1 : e.tall; e.ink = f.ink; e.suit = f.suit; e.prop = f.suit && !(d.getUint8(o + 33) & 1) ? "comb" : 0;
      e.pose = d.getUint8(o + 26) / 50; e.amp = d.getUint8(o + 27) / 200; const ph = d.getFloat32(o + 28); if (Number.isFinite(ph)) e.phase = ph; e.hop = d.getUint8(o + 32) / 80; const b = d.getUint8(o + 33); e.gun = b & 1 ? HELD.KINDS[b >> 2 & 3] || "pistol" : 0; const down = b & 2 ? 1 : 0; if (down && !e.down) e.downT = 0; e.down = down;
      const n = MOUNTS[d.getUint8(o + 34)] || ""; if (n !== (f.pet ? f.pet.n : "")) { unpet(f); e.perch = e.seat = 0; e.steed = null; const p = n && CREW.lend(n); if (p) { f.pet = e.steed = p; CREW.pets.push(p); } }
      if (f.v) { const i = cars.indexOf(f.v); if (f.left) take(f.left); f.left = f.v; f.v = null; if (i < 0) f.left = null; } }
    else if (kind === 1 || kind === 2) {
      const type = TYPES[d.getUint8(o + 28)]; if (!type) return; const k = kind === 1 ? "v" : "left"; if (kind === 1) { f.on = 1; if (f.body) { gone(people, f.body); f.body.steed = null; f.who = f.body; f.body = null; } unpet(f); if (!f.v && f.left && f.left.type === type && Math.hypot(f.left.x - x, f.left.y - y) < 12) { f.v = f.left; f.left = null; } }
      e = f[k]; if (e && e.type !== type) { take(e); e = null; } if (!e) { e = f[k] = makeVehicle(type, x, y, a, { away: 1, keep: 1, mode: "away", lock: 1, temper: 1 }); }
      const b = d.getUint16(o + 34), dead = b & 16 ? 1 : 0; s.av = d.getInt16(o + 26) / 2000; s.air = b & 64; s.vz = d.getInt16(o + 50) / 200; e.color = d.getUint32(o + 29) & 0xffffff; e.hp = Math.max(dead ? 0 : 1, d.getUint8(o + 33) / 250 * e.spec.hp); e.driver = b & 1; e.brake = b & 2 ? 1 : 0; e.lamp = b & 4 ? 1 : 0; e.siren = b & 8 ? 1 : 0; e.burn = b & 32 && !dead ? 9 : 0; e.sig = b & 128 ? -1 : b & 256 ? 1 : 0; e.pulls = b >> 10 & 15; if (type === "ratrod") { e.down = b & 512 ? 1 : 0; e.top ??= e.down; }
      if (dead && !e.dead) { e.dead = 1; if (e.net) { WRECK.burst(e); GAME.boom(e.x, e.y, e.z); } } else if (!dead && e.dead) { e.dead = 0; e.smolder = undefined; }
      e.steer_ = d.getInt8(o + 36) / 150; e.pitch = d.getInt8(o + 37) / 2000; e.roll = d.getInt8(o + 38) / 2000; e.nose_ = d.getInt16(o + 39) / 5000; e.tip_ = d.getInt16(o + 41) / 5000; e.slide = d.getUint8(o + 43) / 250; e.sinking = Math.min(2.4, d.getUint8(o + 44) / 50); const g = d.getUint32(o + 45); if (!dead) { e.gone_ = g & 511; let q = g >> 9; e.bent = q ? [q & 7, q >> 3 & 7, q >> 6 & 7, q >> 9 & 7].map(v => v / 7) : null; } e.bob = d.getInt8(o + 49) / 200;
      if (kind === 1) { if (!e.who) e.who = f.who || makePerson(x, y, { away: 1 }); e.who.suit = f.suit; made(e.who, f); } }
    else return;
    if (e.net && s.at < e.net.at - 0.001) return; const was = e.net; e.net = s; const q = ahead(s, t / 1000); if (!was || Math.hypot(e.x - q.x, e.y - q.y) > 14) { e.x = q.x; e.y = q.y; e.z = q.z; e.a = q.a; e.ex = e.ey = e.ez = e.ea = 0; } else if (!(e.free > t)) { e.ex = e.x - q.x; e.ey = e.y - q.y; e.ez = e.z - q.z; e.ea = angDiff(e.a, q.a); }
    const list = kind === 3 ? people : cars; if (!list.includes(e)) list.push(e); if (kind !== 2) { f.n++; if (meet) { meet = false; pullUp(f); } }
  }
  // somebody they made up themselves. you see what it looks like right away, but what they called it and what it says stays with them till ryan's read it
  const made = (e, f) => { if ((e.mk || null) === f.mk) return; if (f.mk) LOOKS.dress(e, f.mk); else { e.tall = 1; e.mk = null; e.who = null; } e.wear = null; };
  const gone = (l, e) => { const i = l.indexOf(e); if (i >= 0) l.splice(i, 1); }, take = v => gone(cars, v);
  // the message is already old when it gets here. so work out where they'd be by now: same speed, same turn. past half a second we don't know, so they coast to a stop
  function ahead(s, t) {
    const old = Math.max(0, t - s.at), h = Math.min(old, 0.35) + (old > 0.35 ? 0.25 * (1 - Math.exp(-(old - 0.35) / 0.25)) : 0), w = s.av * h, c = Math.cos(w / 2), n = Math.sin(w / 2), k = old > 0.35 ? Math.exp(-(old - 0.35) / 0.25) : 1, C = Math.cos(w), N = Math.sin(w);
    return { x: s.x + (s.vx * c - s.vy * n) * h, y: s.y + (s.vx * n + s.vy * c) * h, z: s.z + (s.air ? s.vz * h - 4.9 * h * h : 0), a: s.a + w, vx: (s.vx * C - s.vy * N) * k, vy: (s.vx * N + s.vy * C) * k, av: s.av * k };
  }
  function move(e, dt, t) {
    const q = ahead(e.net, t / 1000);
    if (e.free > t) { e.x += e.vx * dt; e.y += e.vy * dt; e.a += e.av * dt; e.ex = e.x - q.x; e.ey = e.y - q.y; e.ez = e.z - q.z; e.ea = angDiff(e.a, q.a); return; }      // we just hit them. it goes flying now, and their phone's side of it gets here in a moment
    const k = Math.exp(-dt * (t - (e.free || 0) < 900 ? 5 : 9)); e.ex *= k; e.ey *= k; e.ez *= k; e.ea *= k; e.x = q.x + e.ex; e.y = q.y + e.ey; e.z = Math.max(q.z + e.ez, e.net.air ? groundAt(e.x, e.y, e.z).z : -99); e.a = q.a + e.ea; e.vx = q.vx; e.vy = q.vy; e.av = q.av;
  }

  // ---------------------------------------------------------------- hitting each other
  // both phones see it, a hair apart, and each one works out its own car. if only one of them saw it, it tells the other
  const fresh = (v, rel) => { const t = now(); if (rel < 3 && !(v.free > t)) return true; return !(t - (v.hitAt || 0) < 250); };
  function hit(v, jx, jy, spin, rel, ox, oy) {
    if (rel < 3) return; const t = now(); v.hitAt = t; v.free = t + clamp(rtt * 1000 + 90, 120, 350); v.vx += jx; v.vy += jy; v.av += spin; const f = [...all.values()].find(q => q.v === v || q.left === v); if (f) say({ t: "hit", to: f.id, w: f.v === v ? 1 : 2, j: [jx, jy, spin, rel, ox, oy].map(n => Math.round(n * 1000) / 1000) });
  }
  function ouch(f, q) {
    const v = q.w === 1 ? (car === player ? null : car) : S.last, o = f.v, t = now(); if (!v || v.away || v.dead || !cars.includes(v) || !Array.isArray(q.j) || q.w === 2 && v === car) return; if (o && t - (o.hitAt || 0) < 350 + rtt * 1000) return; if (o) { o.hitAt = t; if (Math.hypot(o.x - v.x, o.y - v.y) > 25) return; }
    const [jx, jy, s, rel, ox, oy] = q.j.map((n, i) => num(n, i < 2 || i === 3 ? -45 : -4, i < 2 || i === 3 ? 45 : 4)); v.parked = null; GAME.knockBack(v, jx, jy, s, Math.abs(rel), v.x + ox, v.y + oy);
  }

  // ---------------------------------------------------------------- every frame
  let lx = 0, ly = 0, la = 0;
  function frame(dt) {
    if (!room) { if (wait && S.state === "play" && !DEMO.on) { const c = wait; wait = ""; join(c); COUNT.friend("open", c); if (here) meet = false; } return; } const t = now(); dt = Math.min(dt, 0.1);
    beat(t); if (!all.size && !up) return;
    for (const f of all.values()) {
      if (f.n && t - f.seen > 8000) { away(f); ui(); } if (!f.n) continue; const e = f.on && f.v || f.body || f.v;
      for (const v of [f.v, f.left]) if (v) { move(v, dt, t); const k = Math.min(1, dt * 14), fx = Math.sin(v.a), fy = -Math.cos(v.a); v.speedF = v.vx * fx + v.vy * fy; v.wheel = lerp(v.wheel || 0, v.steer_, k); v.nose = lerp(v.nose || 0, v.nose_, k); v.tip = lerp(v.tip || 0, v.tip_, k);
        if (S.state === "play" && !HUD.mapOpen && Math.hypot(v.x - camX, v.y - camY) < 260) { GAME.plow(v); if (!v.dead) { const road = groundAt(v.x, v.y, v.z).road, off = !road && WORLD.urbanAt(v.x, v.y) < 0.5; v.roast = v.slide > 0.3 && Math.hypot(v.vx, v.vy) < 5 ? 0.8 : 0; GAME.trail(v, dt, fx, fy, Math.abs(v.speedF), v.vx * -fy + v.vy * fx, off, off && v.type !== "lifted" && v.type !== "pickup" ? 1 : 0); } } if (!cars.includes(v)) cars.push(v); }
      if (f.body) { const b = f.body; move(b, dt, t); if (b.amp > 0.05) b.phase += dt * Math.hypot(b.vx, b.vy) * 2.5; if (!people.includes(b)) people.push(b); const p = f.pet; if (p) { p.x = b.x; p.y = b.y; p.z = b.z; p.a = b.a; p.v = Math.hypot(b.vx, b.vy); p.hop = b.hop || 0; b.perch = CREW.sit(p); b.seat = CREW.seat(p); } }
      if (e) { f.x = e.x; f.y = e.y; f.z = e.z; f.ht = e.isPed ? f.pet ? 3.4 : 2.3 : e.ht + 0.8; f.speed = Math.hypot(e.vx, e.vy); }
    }
  }
  // names, over their heads. runs after the picture's drawn so they don't trail behind
  function tags() {
    for (const f of all.values()) { let show = f.n > 0 && S.state === "play" && !HUD.mapOpen; if (show) { const [x, y, front] = R3.project(f.x, f.y, (f.z || 0) + f.ht); show = front && x > -60 && y > -20 && x < innerWidth + 60 && y < innerHeight + 20 && Math.hypot(f.x - camX, f.y - camY) < 320; if (show) f.tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`; } if (f.tag.hidden === show) f.tag.hidden = !show; }
  }
  // tell them where we are. 15 times a second while anything's changing, twice a second parked. nobody here, nothing sent
  function beat(t) {
    if (!ws) return; if (t - heard > 12000) { const w = ws; lost(w); w.close(); return; } if (ws.readyState !== 1) return; if (!asked && t - pinged > (trips.length < 8 ? 600 : 4000)) { pinged = t; asked = true; ws.send("ping"); } if (!up || !all.size) return;
    const dt = Math.min(1, (t - (beat.t || t)) / 1000); beat.t = t; if ((skyT -= dt) <= 0) { skyT = 15; if (boss() === me && !MISSIONS.cur) say({ t: "sky", ...MAIN.sky(), clock: NPC.clock }); }
    if (ws.bufferedAmount > 3000) return; const moving = S.state === "play" && (Math.hypot(car.vx, car.vy) > 0.05 || Math.abs(car.av || 0) > 0.02 || Math.hypot(car.x - lx, car.y - ly) > 0.02 || Math.abs(angDiff(car.a, la)) > 0.01 || last !== car || car.isPed && (car.pose || car.hop || car.down)); still = moving ? 0 : still + dt; if (t - sendT < (still < 0.4 ? 62 : 480)) return;
    sendT = t - sendT > 130 ? t : sendT + 62; lx = car.x; ly = car.y; la = car.a; last = car; const l = S.last; if (S.dead > 0 || !player.hidden || car === player) ws.send(pack(3, player)); else ws.send(pack(1, car));
    if (l && l !== car && cars.includes(l) && !l.gone && (Math.hypot(l.vx, l.vy) > 0.05 || t - (beat.l || 0) > 1500)) { beat.l = t; ws.send(pack(2, l)); } }
  setInterval(() => { if (room && now() - sendT > 900) beat(now()); }, 1000);      // the game stops in the menu. this doesn't, so you don't vanish on them

  // ---------------------------------------------------------------- finding each other
  function pullUp(f) {
    if (S.state !== "play") return "hang on a second"; if (MISSIONS.cur) return "finish the job first"; const e = f.on && f.v || f.body; if (!e) return f.name + " isn't around right now"; const far = TOWNS.bring(e.x, e.y); if (far) { far.then(() => pullUp(f)); return "hang on. they're out of town"; } const d = 9 + me * 6; let q = null; for (const [k, s] of [[d, 1], [d, -1], [d + 14, 1], [6, 1]]) { const p = snapToRoad(e.x - Math.sin(e.a) * k * s, e.y + Math.cos(e.a) * k * s, 120, 6); if (Math.hypot(p.x - e.x, p.y - e.y) > 7) { q = p; break; } } if (!q) q = snapToRoad(e.x, e.y); if (!MAIN.jump(q.x, q.y)) return "no"; if (Math.cos(car.a - e.a) < 0) { car.a += Math.PI; MAIN.setCam(env.camMode); } return ""; }
  function ui() {
    $("with").hidden = !room; $("b-with").hidden = !!room; if (!room) return; const n = all.size; $("w-say").textContent = !up ? "getting you connected. you can keep driving." : n ? "same town. everybody's got their own traffic for now." : "nobody else here yet. whoever opens this link lands next to you: " + link(); const box = $("w-who"), at = [...all.values()].map(f => f.id + f.name + (f.n > 0)).join(); if (box.dataset.at === at) return; box.dataset.at = at; box.textContent = "";
    for (const f of all.values()) { const b = document.createElement("button"); b.textContent = "go to " + f.name; b.style.color = f.col; b.onclick = () => { MAIN.pause(false); const no = pullUp(f); if (no && no !== "no") HUD.toast(no); }; box.append(b); }
  }
  async function send() {
    const url = link(); try { if (navigator.share && matchMedia("(pointer: coarse)").matches) { await navigator.share({ title: "boomont", text: "come drive around boomont with me", url }); return; } } catch (e) { if (e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(url); $("b-send").textContent = "copied. paste it to them"; } catch (e) { $("w-say").textContent = "send them this: " + url; $("b-send").textContent = "couldn't copy it. it's right up there"; } setTimeout(() => { $("b-send").textContent = "send them the link"; }, 4000);
  }
  $("b-with").onclick = () => { join(code(10)); COUNT.friend("link", room); send(); }; $("b-send").onclick = send; $("b-alone").onclick = () => { leave(); HUD.toast("just you now", 2); };
  { const i = $("o-name"); i.value = SAVE.name || ""; i.onchange = () => { i.value = SAVE.name = clean(i.value); save(); say(hello()); }; i.onkeydown = e => { if (/^Arrow(Up|Down)$/.test(e.code)) return; e.stopPropagation(); if (/^(Enter|Escape)$/.test(e.key)) i.blur(); }; }      // enter and esc get you out of the box, up and down go on to the next thing
  hooks.ready.push(() => { const c = new URLSearchParams(location.search).get("with"); if (!good(c)) return; wait = c; $("tnote").previousElementSibling.textContent = "a friend's waiting on you in boomont. go find them."; });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && room && !ws) { tries = 0; open(); } }); addEventListener("pagehide", () => { if (ws) ws.close(1000); });
  return { skip, stay() { here = true; }, frame, tags, join, leave, hit, fresh, honk: () => say({ t: "honk" }), is: n => [...all.values()].some(f => f.me === n && n !== SAVE.me), hello: () => say(hello()), hall(v) { hall = v; say(hello()); }, tell: (id, o) => say({ ...o, to: id }), by: u => [...all.values()].find(f => f.u === u), get all() { return [...all.values()]; }, get friends() { return [...all.values()].filter(f => f.n > 0); }, get room() { return room; }, get up() { return up; }, get rtt() { return rtt; }, get id() { return me; }, link };
})();
