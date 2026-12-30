// counts how many people play, for how long, and which jobs they take. it never says who.
// what goes out is a tally ("one more person", "five more minutes") with no name or number on it that could tie two of them together. the phone remembers the last day it played, so the server doesn't have to know it's the same phone.
// server/count.js adds them up. only the live game counts. README "counting" has the list.
"use strict";
const COUNT = (() => {
  const S = GAME.S, q = new URLSearchParams(location.search), get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const old = !!get("gtb-save"), local = /^(localhost|127\.)/.test(location.hostname), on = (location.hostname === "play.boomont.com" && !navigator.webdriver || local && q.has("count")) && !STRESS.on && !q.has("demo") && !q.has("snap") && !get("gtb-nocount");      // gtb-nocount is the "don't count this one" button on the numbers page
  const EVERY = 300, IDLE = 180, MARKS = [1, 5, 15, 30, 60]; let bag = {}, sec = 0, sent = 0, played = false, last = 0, still = 0, was = "", pressed = false, from = null; const seen = new Set();
  const add = (k, n = 1) => { if (on) bag[k] = (bag[k] || 0) + n; };
  function send() { const s = Math.round(sec - sent); if (s > 0) { add("sec", Math.min(900, s)); sent = sec; } if (!Object.keys(bag).length) return; const t = JSON.stringify(bag); bag = {}; try { navigator.sendBeacon("/count", t); } catch (e) {} }
  // somebody pressed start. once per load, so the demo stopping or an unpause isn't another one
  function play() {
    if (!on || played) return; played = true; const d = new Date(), day = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`, had = get("gtb-day");
    add("play"); add(!matchMedia("(pointer: coarse)").matches ? "computer" : Math.min(screen.width, screen.height) >= 700 ? "tablet" : "phone"); if (had !== day) { add("people"); if (!had && !old) add("new"); put("gtb-day", day); } send();
  }
  // the title's play button, or whatever they hit instead. first timers still have to pick somebody after this
  function start() { if (pressed) return; pressed = true; add("start"); send(); }
  // how far somebody brand new gets, once each: in the game, moved, got a call, took the job, got the gator, changed the view
  function mark(k) { if (!S.rookie || seen.has(k)) return; seen.add(k); add("n." + k); }
  // how long they looked at the loading screen, in buckets. index.html writes down when they got here, before the trip to the old address and back
  function waited() { let t0 = 0; try { t0 = +sessionStorage.getItem("gtb-came"); sessionStorage.removeItem("gtb-came"); } catch (e) {} const s = (t0 ? Date.now() - t0 : performance.now()) / 1000; add("w" + ([5, 15, 30, 60].find(m => s < m) || 99)); }
  // the little games, and what the numbers page calls them. a new one needs a line here, COUNT.game("its id", "go") when a round starts, and "won", "lost" or "quit" when it ends if it's got an end. that's all of it.
  // `who` goes up once a day on each phone, so one guy playing pool all night is one person. in a mission it's the mission that counts, not the game in it
  const GAMES = {
    pool: "pool", hoops: "hoops", golf: "golf", basketball: "basketball", pickleball: "pickleball", softball: "softball", range: "gun range", fights: "bar fights", burnouts: "burnouts", carshow: "car show", booth: "photo booth", rings: "ring toss", football: "touchdowns",
  };
  function game(id, how = "go") {
    if (!on || !played || !Object.hasOwn(GAMES, id) || MISSIONS.cur || DEMO.on) return; add(`g.${id}.${how}`); if (how !== "go") return;
    const d = new Date(), day = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`, [was, ...ids] = (get("gtb-games") || "").split(" "), l = was === day ? ids : []; if (!l.includes(id)) { add(`g.${id}.who`); put("gtb-games", [day, ...l, id].join(" ")); }
  }
  function job(d, how) { if (how === "go") mark("job"); if (!played) return; add(`j.${d.id}.${how}`); }
  // time only counts while you're really playing. paused, in another app, or parked for three minutes with nobody touching it doesn't
  if (on) {
    let opened = false; const poke = () => { still = 0; }; for (const e of ["keydown", "pointerdown", "pointermove"]) addEventListener(e, poke, { passive: true });
    setInterval(() => {
      if (!opened && S.state !== "load") { opened = true; add("open"); waited(); send(); } if (S.state === "play" && !DEMO.on) { play(); if (S.rookie) { mark("play"); from ??= [car.x, car.y]; if (Math.hypot(car.x - from[0], car.y - from[1]) > 8) mark("move"); const m = MISSIONS.cur; if (m && m.d.id === "gator" && m.i > 2) mark("gator"); } }
      const now = performance.now(), dt = Math.min(6, (now - last) / 1000); last = now; if (!played || S.state !== "play" || DEMO.on || document.hidden) return;
      const at = `${car.x.toFixed(1)} ${car.y.toFixed(1)}`; still = at === was ? still + dt : 0; was = at; if (still > IDLE) return;
      const a = sec; sec += dt; for (const m of MARKS) if (a < m * 60 && sec >= m * 60) { add("m" + m); if (m === 1) send(); } if (sec - sent >= EVERY) send();
    }, 2000);
    document.addEventListener("visibilitychange", () => { if (document.hidden) send(); }); addEventListener("pagehide", send);
  }
  return { on, start, mark, job, game, GAMES, send, get sec() { return sec; } };
})();
