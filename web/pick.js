// who do you want to be. everybody you can be, lined up in the lot across from where you start, and you walk down the line.
// it comes up by itself the first time you hit start, and after that it's behind a button on the title and "playing as" in the pause menu.
// crew/list.json is where the ones with names come from (crew.js). add somebody there and they're in the line, nothing to do here.
"use strict";
const PICK = (() => {
  const S = GAME.S, START = "ryan", GAP = 1.4, STEP = 1.1;
  // the regulars. the names are bodies in people.json, "" is whoever you were before you were anybody. shirt, pants, hair and hat are dye, skin is your hands on the wheel
  const TOWN = {
    "": { n: "nobody special", say: "white shirt, blue shorts. no priors, that you know of.", shirt: "#e8e4d8", pants: "#26324a", hair: "#6e4e2c", skin: "#c98f62" },
    overall: { n: "the overalls", say: "can fix anything. give it a week or nine.", shirt: "#d3611c", pants: "#26324a", hair: "#9a9690", skin: "#d09070" },
    skirt: { n: "the grandma", say: "bingo's at seven. it's 6:58.", shirt: "#2f6b6a", pants: "#26324a", hair: "#c4c0b8", skin: "#d2a07c" },
    plant: { n: "the plant guy", say: "off the clock since friday. still has the vest on.", shirt: "#4a5a78", pants: "#3b352c", hair: "#120e0c", skin: "#99623a" },
    track: { n: "the sweatpants", say: "nine pairs. hasn't found the gym yet.", shirt: "#a3231f", pants: "#17181a", hair: "#4a3220", skin: "#cf9a72" },
    suit: { n: "the suit", say: "says he's a lawyer. there's a billboard with a 409 number and everything.", shirt: "#1c2333", pants: "#1c2333", hair: "#120e0c", skin: "#8a5a3c" },
    shorts: { n: "the jogger", say: "five miles a day. four if there's a dog.", shirt: "#7d2f4a", pants: "#2b3850", hair: "#120e0c", skin: "#5b3a29" },
    sunday: { n: "the nice dress", say: "overdressed for the grocery store. doesn't care.", shirt: "#7d2f4a", pants: "#26324a", hair: "#6f6b66", skin: "#b47a4c" },
    gym: { n: "the gym shorts", say: "leg day was tuesday. he'll tell you about it.", shirt: "#e4e0d6", pants: "#17181a", hair: "#120e0c", skin: "#7d4a2b" },
    polo: { n: "the work shirt", say: "knows a shortcut. it's never shorter.", shirt: "#26324a", pants: "#5a4030", hair: "#120e0c", skin: "#b47a4c" },
    stripes: { n: "the granddad", say: "had this shirt since '84. it's back in style.", shirt: "#e8e4d8", pants: "#26324a", hair: "#9a9690", skin: "#6b4530" },
    tank: { n: "the ponytail", say: "she's outside. you're not even dressed yet.", shirt: "#c9a23f", pants: "#17181a", hair: "#120e0c", skin: "#7d4a2b" },
    // these ones are put together the way you'd make one yourself (looks.js), so there's nothing extra to download but a face. the names in here are the ones on the make page
    sparky: { n: "the electrician", say: "it's the breaker. it's always the breaker.", look: { body: "oldtee", race: "black", skin: 7, hair: "dreads", dye: 0, face: "goatee", shirt: 9, pants: 1 } },
    nurse: { n: "the nurse", say: "just got off a double. drives like it.", look: { body: "jeans", race: "black", skin: 7, hair: "buns", dye: 0, shirt: 10, pants: 10 } },
    pies: { n: "the pie judge", say: "judges the pie contest. has enemies.", look: { body: "skirt", race: "black", skin: 6, hair: "small afro", dye: 9, eyes: "square", shirt: 14, pants: 0 } },
    books: { n: "the accountant", say: "it's a write-off if you say it with confidence.", look: { body: "oldlong", race: "hispanic", skin: 4, hair: "slick", dye: 0, face: "beard", shirt: 1, pants: 11 } },
    prof: { n: "the professor", say: "grading papers at red lights.", look: { body: "oldtrack", race: "hispanic", skin: 3, hair: "long", dye: 1, shirt: 5, pants: 0 } },
    realtor: { n: "the realtor", say: "it's not on the bayou. it's bayou adjacent.", look: { body: "oldsunday", race: "asian", skin: 2, hair: "bangs", dye: 0, eyes: "round", shirt: 12, pants: 11 } },
    cones: { n: "the cone guy", say: "puts the cones out. nobody's ever told him where.", look: { body: "oldoverall", race: "asian", skin: 3, hair: "part", dye: 0, shirt: 6, pants: 1 } },
    deejay: { n: "the wedding dj", say: "takes requests. ignores them.", look: { body: "polo", race: "south asian", skin: 5, hair: "short", dye: 0, face: "beard", eyes: "square", shirt: 13, pants: 0 } },
  };
  // "mine" is the one you made (make.js). look is what somebody put together that way looks like, and nothing for everybody else
  const own = () => LOOKS.read(SAVE.look), codes = {}, spell = n => codes[n] || (codes[n] = LOOKS.code(Object.fromEntries(Object.entries(LOOKS.LISTS).map(([f, l]) => { const v = TOWN[n].look[f] || 0; return [f, typeof v === "string" ? l.findIndex(q => q.n === v || q.say === v) : v]; })))), look = n => n === "mine" ? own() : is(n) && TOWN[n].look ? LOOKS.read(spell(n)) : null;
  const is = n => typeof n === "string" && n !== "" && Object.hasOwn(TOWN, n), friend = n => CREW.folks.find(f => f.n === n && !f.town), name = n => n === "mine" ? "the one you made" : TOWN[n] ? TOWN[n].n : friend(n) || n && !CREW.done ? n : TOWN[""].n;
  // the same clothes in the line, in the game and on your friend's phone. n is who they are, crew come as they are
  function dress(p, n) { const o = look(n) || n === "mine" && LOOKS.read(LOOKS.START); if (o) return LOOKS.dress(p, o); if (p.mk) p.tall = 1; p.mk = null; const l = is(n) ? TOWN[n] : TOWN[""]; p.shirt = l.shirt; p.pants = l.pants; p.skin = l.skin; if (p.body) { p.body.hair = l.hair; if (l.hat) p.body.hat = l.hat; } }

  // what your friends get told. a made up look goes over like one you made, so somebody with an older copy of the game still sees the right person
  const wire = () => { const l = look(SAVE.me); return { me: l ? "mine" : String(SAVE.me || ""), look: l ? l.code : "" }; };

  // nobody's picked yet, so it starts on ryan
  let held = null, on = false, want = START, line = [], at = null, x = 0, was = null, t = 0, stickT = 0, stickD = 0, loose = false, down = null; const box = $("pick"), show = (id, y) => { $(id).hidden = !y; };
  // the first half second doesn't count. opening this can hang a phone for a moment, so people tap again, and that tap landed on whoever was standing under it (ryan got adam).
  // t only moves when there's a picture, so taps that piled up during the hang are still too early. a stick that's already pushed has to let go first
  const awake = () => on && t > 0.5;
  const spot = () => TOWNS.start ? { x: TOWNS.start.x, y: TOWNS.start.y } : { x: 78, y: 288.2 };
  // ryan's in the middle and sara's on his left on the screen (he asked). everybody else gets shuffled every time this opens, half on each side.
  // the crew's spots are saved while they load, so nobody has to scoot over
  let spots = {}; const PAIR = [START, "sara"], crew = () => CREW.list.map(f => f.name);
  function deal(l) { l = l.filter(n => !PAIR.includes(n) && !(n in spots)); for (let i = l.length; i-- > 1;) { const k = Math.floor(Math.random() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; } let a = Math.max(0, ...Object.values(spots)), b = Math.min(-1, ...Object.values(spots)); for (const n of l) spots[n] = a + b < 0 ? ++a : --b; }
  function add(n, slot) {
    const o = spot(), px = o.x + slot * GAP, p = makePerson(px, o.y, { z: groundAt(px, o.y).z, a: Math.PI, who: n || "tee", you: n ? 1 : 2, tall: 1, wide: 1, crew: 1 }), q = { n, slot, p, b: document.createElement("button") };
    if (n === "mine" || look(n)) { p.you = 0; p.plain = n !== "mine"; p.hidden = p.plain ? 1 : 0; dress(p, n); } q.b.textContent = name(n); q.b.onclick = e => { e.stopPropagation(); q.b.blur(); if (awake()) choose(q); }; line.push(q); line.sort((a, b) => a.slot - b.slot); people.push(p); $("p-line").insertBefore(q.b, (line[line.indexOf(q) + 1] || {}).b || null); return q;
  }
  function late() {
    if (CREW.list.length) deal(crew()); (CREW.list.length ? crew() : CREW.done ? [] : [START]).map(name => ({ name })).forEach(f => { const here = !!friend(f.name) && FOLK.has(f.name); let q = line.find(q => q.n === f.name); if (!q && (here || !CREW.done)) { q = add(f.name, spots[f.name]); if (at) { if (q.n === want && !at.moved) choose(q, true); else show_(); } } if (q) q.p.hidden = here ? 0 : 1; });
    if (CREW.done) for (const q of line.filter(q => q.n && q.n !== "mine" && !is(q.n) && !friend(q.n))) { line.splice(line.indexOf(q), 1); people.splice(people.indexOf(q.p), 1); q.b.remove(); if (at === q) choose(line.find(o => o.n === ""), true); }      // never made it. bad signal, most likely
  }
  // the ones off the make page get put together on your phone, and all of them at once hung it for seconds. so it's one piece at a time while the line's standing still, closest first, and nobody walks out half done.
  // if you go right to somebody who isn't ready, they get done now
  let sewT = 0; const sewn = new Set();
  function sew(dt) {
    let l = line.filter(q => q.p.plain && q.p.hidden); if (!l.length) return; if (l.some(q => FOLK.find(look(q.n).who))) l = l.filter(q => FOLK.find(look(q.n).who)); for (const q of l) FACES.get(look(q.n)); const q = l.reduce((a, b) => Math.abs(b.slot - at.slot) < Math.abs(a.slot - at.slot) ? b : a); if (!FOLK.find(look(q.n).who)) return; if ((sewT -= dt) > 0 && q !== at || q !== at && Math.abs(x - at.slot * GAP) > 0.05) return; sewT = 0.25;
    const k = look(q.n); if (FACES.get(k) && !sewn.has(q.n)) { sewn.add(q.n); FACES.fit(k); return; } if (PARTS.ready(k)) q.p.hidden = 0;
  }
  // most people playing don't know any of these folks, so it says who's real and who isn't
  const tag = n => n === "mine" ? "nobody else has this one." : TOWN[n] ? TOWN[n].look ? "made up. nobody else in town looks like this one." : "made up. there's a few of them around town." : n === "spade" ? "" : n === START ? "real person. made this game." : "real person. said yes to this.";
  function show_() { const f = !TOWN[at.n] && at.n !== "mine" && (CREW.list.find(f => f.name === at.n) || {}); $("p-name").textContent = name(at.n); $("p-say").textContent = at.n === "mine" ? "looks just like you. or it doesn't. your call." : f ? f.say || "new in town." : TOWN[at.n].say; $("p-make").textContent = at.n === "mine" ? "change it" : own() ? "make a different one" : "make your own"; $("p-tag").textContent = tag(at.n); for (const q of line) q.b.setAttribute("aria-pressed", q === at); $("p-line").scrollTo({ left: at.b.offsetLeft - ($("p-line").clientWidth - at.b.offsetWidth) / 2, behavior: "smooth" }); }
  function choose(q, quiet) { if (!q) return; if (!quiet) { q.moved = 1; if (q !== at) SFX.tick(); } at = q; if (quiet) x = q.slot * GAP; show_(); }
  const step = d => { const n = line.length; choose(line[(line.indexOf(at) + d + n) % n]); };

  // clears the lot so somebody can stand in it, and puts everything back after. make.js and door.js use it too
  function empty() {
    const env_ = {}; for (const k of ["hour", "cloudy", "rain", "wet", "flood", "flash", "grey", "cine"]) env_[k] = env[k];
    const w = { env: env_, people: people.slice(), cars: cars.slice(), from: S.state }, o = spot();
    people.length = 0; for (let i = cars.length - 1; i >= 0; i--) if (Math.hypot(cars[i].x - o.x, cars[i].y - o.y) < 26) cars.splice(i, 1);
    show("title", false); show("pause", false); show("hud", false); $("b-full").style.visibility = "hidden"; HUD.fade(); held = w; return w;
  }
  function open() {
    if (on) return; on = true; t = 0; loose = false; was = empty(); const o = spot();
    line = []; at = null; $("p-line").textContent = ""; want = first() ? START : SAVE.me; const all = Object.keys(TOWN).concat(own() ? "mine" : []); spots = { [START]: 0, sara: -1 }; deal(all.concat(crew())); for (const n of all) add(n, spots[n]); late(); at = line.find(q => q.n === want) || line.find(q => q.n === ""); x = at.slot * GAP; at.p.y += STEP;
    box.hidden = false; show("p-note", first()); $("p-go").textContent = was.from === "title" ? "play" : "switch"; choose(at, true); if (document.activeElement) document.activeElement.blur();
  }
  // anybody a friend's phone added while the line was up stays
  const back = (l, old, mine) => { const more = l.filter(e => !old.includes(e) && !mine(e)); l.length = 0; l.push(...old, ...more); };
  function refill(was, mine) {
    held = null; back(people, was.people, mine); back(cars, was.cars, () => false); Object.assign(env, was.env); if (!env.cine) GLIDE.go(); $("b-full").style.visibility = ""; if (was.from === "title") show("title", true); else { show("hud", true); show("pause", true); $("o-me").focus({ preventScroll: true }); } HUD.fade(); HUD.dirty();
  }
  function close() { if (!on) return; on = false; refill(was, p => line.some(q => q.p === p)); line = []; down = null; box.hidden = true; }
  function be(n) { if (S.state === "title" && fresh()) S.rookie = 1; SAVE.me = n; SAVE.picked = 2; save(); dress(player, n); player.wear = null; CREW.ui(); WEAR.look(); WEAR.ui(); NET.hello(); ui(); }
  function go() { if (!awake()) return; const title = was.from === "title"; const n = at.moved || CREW.done ? at.n : want; if (at.moved) COUNT.picked(n); be(n); close(); if (title) MAIN.play(); }
  function key(c, e) {
    if (/^(Escape|KeyP|PadB|PadMenu)$/.test(c)) return close(); if (!awake()) return;
    if (/^(ArrowLeft|KeyA|PadLeft)$/.test(c)) step(-1); else if (/^(ArrowRight|KeyD|PadRight)$/.test(c)) step(1);
    else if (/^(Enter|Space|PadA)$/.test(c) && !(e && e.code && box.contains(document.activeElement))) go();      // on a button, the browser presses it
  }

  // ---------------------------------------------------------------- the picture
  function frame(dt) {      // the camera's 5 m off on a tall phone too. any further back and it's standing in the weeds across the lot
    t += dt; late(); sew(dt); const o = spot(), push = Math.abs(pad.x) > 0.5 ? Math.sign(pad.x) : 0; if (!push && awake()) loose = true; const d = loose ? push : 0; if (d !== stickD) { stickD = d; stickT = 0.4; if (d) step(d); } else if (d && (stickT -= dt) <= 0) { stickT = 0.16; step(d); }
    // whoever you're looking at walks out to meet you. everybody else goes and gets back in line
    for (const { p, slot, n } of line) { const me = at.n === n, y = o.y + (me ? STEP : 0), go = y - p.y, s = clamp(go, -dt * 1.5, dt * 1.5), far = Math.abs(go) > 0.12; p.y += s; p.vy = dt ? s / dt : 0; p.amp = Math.abs(go) > 0.01 ? 0.5 : 0; p.x = o.x + slot * GAP; p.a += angDiff(far && go < 0 ? 0 : Math.PI + Math.sin(slot * 7) * 0.06, p.a) * Math.min(1, dt * 7); p.chat = me && !far; }
    x += (at.slot * GAP - x) * Math.min(1, dt * 7); const wide = innerWidth / innerHeight, side = wide > 1.15, r = 5, fov = side ? 34 : 51.3, half = Math.tan(fov * Math.PI / 360) * r, z = groundAt(o.x + x, o.y).z, dx = side ? -half * wide * 0.4 : 0, h = side ? z + 0.98 : z + 0.96 - half * 0.42;
    Object.assign(env, { hour: 16, cloudy: 0, rain: 0, wet: 0, flood: 0, flash: 0, grey: 0, cine: { pos: [o.x + x + dx, h + 0.35, o.y + STEP + r], look: [o.x + x + dx, h, o.y + STEP], fov } }); R3.frame(dt, { x: o.x + x, y: o.y + STEP, z, vx: 0, vy: 0, len: 4 });
  }

  // ---------------------------------------------------------------- the rest of the page
  function ui() { $("b-who").textContent = first() ? "" : `playing as ${name(SAVE.me)}. switch`; show("b-who", !first()); }
  const tap = (id, f) => $(id).addEventListener("click", e => { e.stopPropagation(); $(id).blur(); f(); }); tap("p-prev", () => awake() && step(-1)); tap("p-next", () => awake() && step(1)); tap("p-go", go); tap("p-back", close); tap("p-make", () => { if (awake()) { close(); MAKE.open(); } }); tap("b-who", open); tap("o-me", open); tap("o-make", () => MAKE.open());
  // swipe the picture, or tap on somebody in it
  box.addEventListener("pointerdown", e => { down = !awake() || e.target.closest("button, #p-line") ? null : [e.clientX, e.clientY]; });
  box.addEventListener("pointerup", e => {
    if (!down || !on) return; const dx = e.clientX - down[0]; down = null; if (Math.abs(dx) > 36) return step(dx < 0 ? 1 : -1); let b = null, bd = innerHeight * 0.13;
    for (const q of line) { const [px, py, front] = R3.project(q.p.x, q.p.y, q.p.z + 1), d = Math.abs(px - e.clientX); if (front && d < bd && Math.abs(py - e.clientY) < innerHeight * 0.4) { bd = d; b = q; } } if (b) choose(b);
  });
  hooks.ready.push(() => { dress(player, SAVE.me); ui(); });
  // the first time, start means pick, no matter how you got here: an old save, an update, a friend's link. 2 is somebody who's been asked since the lineup quit
  // picking for people. a 1 is from before that, and it might not be who they meant, so they get asked once more
  const first = () => !(SAVE.picked >= 2);
  // never played at all. a save shows up as soon as the title does, so having one doesn't mean anything. S.rookie is this, once you're in: they start behind the car (main.js), somebody calls sooner (nudge.js) and there's the saucer (aliens.js)
  const fresh = () => !SAVE.picked && !SAVE.cash && !SAVE.crime && !Object.keys(SAVE.done || {}).length;
  // whose files to get first: whoever's about to be on the screen
  return { be, own, look, wire, spot, empty, refill, get up() { return !!held; }, get soon() { return first() ? START : SAVE.me === "mine" || look(SAVE.me) ? "" : SAVE.me; }, open, close, go, key, frame, dress, is, name, first, fresh, step, ui, choose: n => choose(line.find(q => q.n === n)), TOWN, get on() { return on; }, get at() { return at && at.n; }, get line() { return line.map(q => q.n); } };
})();
