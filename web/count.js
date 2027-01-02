// counts how many people play, for how long, and which jobs they take. it never says who.
// what goes out is a tally ("one more person", "five more minutes") with no name or number on it that could tie two of them together. the phone remembers the last day it played, so the server doesn't have to know it's the same phone.
// server/count.js adds them up. only the live game counts. README "counting" has the list.
"use strict";
const COUNT = (() => {
  const S = GAME.S, q = new URLSearchParams(location.search), get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const old = !!get("gtb-save"), local = /^(localhost|127\.)/.test(location.hostname), on = (location.hostname === "play.boomont.com" && !navigator.webdriver || local && q.has("count")) && !STRESS.on && !q.has("demo") && !q.has("snap") && !get("gtb-nocount");      // gtb-nocount is the "don't count this one" button on the numbers page
  const EVERY = 300, IDLE = 180, MARKS = [1, 5, 15, 30, 60]; let bag = {}, sec = 0, sent = 0, played = false, last = 0, still = 0, was = "", pressed = false, from = null, both = 0, told = 0, most = 1; const seen = new Set();
  const add = (k, n = 1) => { if (on) bag[k] = (bag[k] || 0) + n; };
  function send() {
    const s = Math.round(sec - sent), w = Math.round(both - told); if (s > 0) { add("sec", Math.min(900, s)); sent = sec; } if (w > 0) { add("f.sec", Math.min(900, w)); told = both; }
    if (!Object.keys(bag).length) return; const t = JSON.stringify(bag); bag = {}; try { navigator.sendBeacon("/count", t); } catch (e) {}
  }
  // somebody pressed start. once per load, so the demo stopping or an unpause isn't another one
  function play() {
    if (!on || played) return; played = true; const d = new Date(), day = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`, had = get("gtb-day");
    add("play"); side("play"); add(!matchMedia("(pointer: coarse)").matches ? "computer" : Math.min(screen.width, screen.height) >= 700 ? "tablet" : "phone"); if (had !== day) { add("people"); if (!had && !old) add("new"); put("gtb-day", day); } been(); send();
  }
  // who comes back, and how many times somebody's played. this browser keeps its own first day, how many times, when it was last in the game and if it's come back yet. what goes out is "somebody new", "somebody's back 3 days after their first" (only the first time they're back) and "somebody just hit their 6th time"
  // going away for half an hour makes it another time, so a reload or an update doesn't. anybody who played before this went in is "old" and stays out of it, there's no telling when they started
  const AWAY = 30 * 60e3, TIMES = [1, 2, 3, 6, 11, 26], bmt = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" });
  if (on && !get("gtb-been")) put("gtb-been", old || get("gtb-day") ? "old" : "open");
  function been() {
    const s = get("gtb-been"), now = Date.now(), today = bmt.format(now); if (!on || !s || s === "old") return; if (s === "open") { add("b.0"); add("t.1"); put("gtb-been", `${today} 1 ${now} 0`); return; }
    let [first, n, seen, back] = s.split(" "); n = +n; if (now - seen > AWAY) { if (TIMES.includes(++n)) add("t." + n); const d = Math.round((Date.parse(today) - Date.parse(first)) / 864e5); if (d > 0 && back === "0") { back = "1"; if (d <= 30) add("b." + d); } } put("gtb-been", `${first} ${n} ${now} ${back}`);
  }
  // what they're really playing with, not what's plugged in. ten seconds of it and that game counts, once for each. switch in the middle and it's both.
  // a controller says what it is, and all that goes out is playstation, xbox or something else
  const WITH = 5, used = {}, fingers = new Set(); let finger = false, typed = false;
  const brand = id => /054c|dualsense|dualshock|playstation/i.test(id) ? "ps" : /045e|xbox|xinput/i.test(id) ? "xbox" : "pad";
  function hands() {
    const l = [(finger || fingers.size) && "touch", (typed || keys.up || keys.down || keys.left || keys.right) && "keys", pad.on && padSeen && performance.now() - padSeen < 2100 && brand(pad.name)]; finger = typed = false;
    for (const k of l) if (k && (used[k] = (used[k] || 0) + 1) === WITH) { add("c." + k); if (!used.any) { used.any = 1; add("c.any"); } }
  }
  // playing with friends. making a link, opening one somebody sent, and then really being in there with them: once when it gets to two people, once at three, four and five or more, and how long.
  // the link sits in your address bar, so a reload looks like opening it again. the browser remembers the last one so it isn't. the link itself never gets sent
  function friend(how, room) { if (!on || how === "open" && get("gtb-with") === room) return; put("gtb-with", room); add("f." + how); send(); }
  function company(dt) { const n = NET.friends.length + 1; if (n < 2) return; both += dt; while (most < Math.min(n, 5)) add("f." + ++most); }
  // what they're on, once a load: what kind of thing, which browser, or which app they opened it inside of. `in.` and `out.` follow the ones inside an app and everybody else from showing up to a minute in
  const UA = navigator.userAgent, APP = inApp(UA, navigator.standalone), side = k => add((APP ? "in." : "out.") + k);
  const kindOf = (ua, ipad) => ipad ? "ipad" : /iPhone|iPod/.test(ua) ? "iphone" : /Android/.test(ua) ? "android" : /Windows/.test(ua) ? "windows" : /Macintosh/.test(ua) ? "mac" : "other", KIND = kindOf(UA, FIT.ipad);
  const browser = ua => /Edg(e|A|iOS)?\//.test(ua) ? "edge" : /SamsungBrowser/.test(ua) ? "samsung" : /OPR\/|OPT\/|OPiOS|DuckDuckGo|YaBrowser|UCBrowser/.test(ua) ? "other" : /Firefox|FxiOS/.test(ua) ? "firefox" : /CriOS|Chrome\//.test(ua) ? "chrome" : /Safari\/|iPhone|iPad/.test(ua) ? "safari" : "other";
  const what = () => { side("open"); add("o." + KIND); add(APP ? "a." + APP : "u." + browser(UA)); };
  // how smooth it runs: the first minute of playing, one number a game. somebody who quits before that sends what they've got, if it's ten seconds or more, or the slow ones would never show up. under 25 is slow, the game holds itself to 30 when it can't do 60
  let frames = 0, ran = 0, told_ = false;
  function frame(raw) { if (!on || told_ || !played || S.state !== "play" || DEMO.on || document.hidden || raw >= 1) return; frames++; if ((ran += raw) >= 60) smooth(); }
  function smooth() { if (told_ || ran < 10) return; told_ = true; const f = Math.min(240, Math.max(1, Math.round(frames / ran))); for (const k of APP ? [KIND, "app"] : [KIND]) { add(`v.${k}.n`); add(`v.${k}.fps`, f); if (f < 25) add(`v.${k}.slow`); } }
  // the title's play button, or whatever they hit instead. first timers still have to pick somebody after this
  function start() { if (pressed) return; pressed = true; add("start"); send(); }
  // how far somebody brand new gets, once each: in the game, moved, got a call, took the job, got the gator, changed the view
  function mark(k) { if (!S.rookie || seen.has(k)) return; seen.add(k); add("n." + k); }
  // how long they looked at the loading screen, in buckets. index.html writes down when they got here, before the trip to the old address and back
  function waited() { let t0 = 0; try { t0 = +sessionStorage.getItem("gtb-came"); sessionStorage.removeItem("gtb-came"); } catch (e) {} const s = (t0 ? Date.now() - t0 : performance.now()) / 1000; add("w" + ([5, 15, 30, 60].find(m => s < m) || 99)); }
  // is this the first one of these today on this phone? the phone keeps the list, and starts a new one every day
  function today1(k, id) { const day = bmt.format(Date.now()), [was, ...ids] = (get(k) || "").split(" "), l = was === day ? ids : []; if (l.includes(id)) return false; put(k, [day, ...l, id].join(" ")); return true; }
  // who they're playing as. ten seconds of it and that game counts for them, once for each, so somebody who switches is in two. `who` is once a day on each phone.
  // `pick` is somebody going over to them in the line on purpose. the line starts on ryan, so that's how you tell who wanted him from who only hit play.
  // everybody's homemade ones are all "mine". what it looks like and what it's called never get sent
  const been_ = {}, whoIs = n => n === "mine" ? n : !n ? "nobody" : PICK.is(n) || CREW.list.some(f => f.name === n && !f.town) ? n : null;
  function as() { const n = whoIs(SAVE.me); if (!n || (been_[n] = (been_[n] || 0) + 1) !== WITH) return; add(`p.${n}.go`); if (today1("gtb-as", n)) add(`p.${n}.who`); }
  function picked(n) { if ((n = whoIs(n))) add(`p.${n}.pick`); }
  // the little games, and what the numbers page calls them. a new one needs a line here, COUNT.game("its id", "go") when a round starts, and "won", "lost" or "quit" when it ends if it's got an end. that's all of it.
  // `who` goes up once a day on each phone, so one guy playing pool all night is one person. in a mission it's the mission that counts, not the game in it
  const GAMES = {
    pool: "pool", hoops: "hoops", golf: "golf", basketball: "basketball", pickleball: "pickleball", softball: "softball", range: "gun range", fights: "bar fights", burnouts: "burnouts", carshow: "car show", booth: "photo booth", rings: "ring toss", football: "touchdowns", fireworks: "fireworks (won is they saw it all)", pizza: "pizza shifts",
  };
  function game(id, how = "go") {
    if (!on || !played || !Object.hasOwn(GAMES, id) || MISSIONS.cur || DEMO.on) return; add(`g.${id}.${how}`); if (how === "go" && today1("gtb-games", id)) add(`g.${id}.who`);
  }
  // a song from a local band (the carport, audio.js): "go" is a listen, "all" is they heard the whole thing. `who` is once a day on each phone, same as the games. a car left parked with the radio on doesn't count
  function song(id, how) {
    if (!on || !played || DEMO.on || still > IDLE) return; add(`s.${id}.${how}`); if (how === "go" && today1("gtb-songs", id)) add(`s.${id}.who`);
  }
  function job(d, how) { if (how === "go") mark("job"); if (!played) return; add(`j.${d.id}.${how}`); }
  // time only counts while you're really playing. paused, in another app, or parked for three minutes with nobody touching it doesn't
  if (on) {
    let opened = false; const poke = () => { still = 0; }; for (const e of ["keydown", "pointerdown", "pointermove"]) addEventListener(e, poke, { passive: true });
    addEventListener("pointerdown", e => { if (e.pointerType === "touch") { fingers.add(e.pointerId); finger = true; } }, true); for (const k of ["pointerup", "pointercancel"]) addEventListener(k, e => { fingers.delete(e.pointerId); }, true); addEventListener("keydown", e => { if (KEYMAP[e.code]) typed = true; }, true);
    setInterval(() => {
      if (!opened && S.state !== "load") { opened = true; add("open"); what(); waited(); send(); } if (S.state === "play" && !DEMO.on) { play(); if (!document.hidden) been(); if (S.rookie) { mark("play"); from ??= [car.x, car.y]; if (Math.hypot(car.x - from[0], car.y - from[1]) > 8) mark("move"); const m = MISSIONS.cur; if (m && m.d.id === "gator" && m.i > 2) mark("gator"); } }
      const now = performance.now(), dt = Math.min(6, (now - last) / 1000); last = now; if (!played || S.state !== "play" || DEMO.on || document.hidden) { finger = typed = false; return; } hands(); as();
      const at = `${car.x.toFixed(1)} ${car.y.toFixed(1)}`; still = at === was ? still + dt : 0; was = at; if (still > IDLE) return;
      const a = sec; sec += dt; company(dt); for (const m of MARKS) if (a < m * 60 && sec >= m * 60) { add("m" + m); if (m === 1) { side("m1"); send(); } } if (sec - sent >= EVERY) send();
    }, 2000);
    document.addEventListener("visibilitychange", () => { if (document.hidden) { smooth(); send(); } }); addEventListener("pagehide", () => { smooth(); send(); });
  }
  return { on, picked, frame, kindOf, browser, start, mark, job, game, song, friend, GAMES, send, get sec() { return sec; } };
})();
