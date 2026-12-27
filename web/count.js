// counts how many people play, for how long, and which jobs they take. it never says who.
// what goes out is a tally ("one more person", "five more minutes") with no name or number on it that could tie two of them together. the phone remembers the last day it played, so the server doesn't have to know it's the same phone.
// server/count.js adds them up. only the live game counts. README "counting" has the list.
"use strict";
const COUNT = (() => {
  const S = GAME.S, q = new URLSearchParams(location.search), get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const old = !!get("gtb-save"), local = /^(localhost|127\.)/.test(location.hostname), on = (location.hostname === "play.boomont.com" && !navigator.webdriver || local && q.has("count")) && !STRESS.on && !q.has("demo") && !get("gtb-nocount");      // gtb-nocount is the "don't count this one" button on the numbers page
  const EVERY = 300, IDLE = 180, MARKS = [1, 5, 15, 30, 60]; let bag = {}, sec = 0, sent = 0, played = false, last = 0, still = 0, was = "";
  const add = (k, n = 1) => { if (on) bag[k] = (bag[k] || 0) + n; };
  function send() { const s = Math.round(sec - sent); if (s > 0) { add("sec", Math.min(900, s)); sent = sec; } if (!Object.keys(bag).length) return; const t = JSON.stringify(bag); bag = {}; try { navigator.sendBeacon("/count", t); } catch (e) {} }
  // somebody pressed start. once per load, so the demo stopping or an unpause isn't another one
  function play() {
    if (!on || played) return; played = true; const d = new Date(), day = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`, had = get("gtb-day");
    add("play"); add(!matchMedia("(pointer: coarse)").matches ? "computer" : Math.min(screen.width, screen.height) >= 700 ? "tablet" : "phone"); if (had !== day) { add("people"); if (!had && !old) add("new"); put("gtb-day", day); } send();
  }
  function job(d, how) { if (!played) return; add(`j.${d.id}.${how}`); }
  // time only counts while you're really playing. paused, in another app, or parked for three minutes with nobody touching it doesn't
  if (on) {
    let opened = false; const poke = () => { still = 0; }; for (const e of ["keydown", "pointerdown", "pointermove"]) addEventListener(e, poke, { passive: true });
    setInterval(() => {
      if (!opened && S.state !== "load") { opened = true; add("open"); send(); } if (S.state === "play" && !DEMO.on) play();
      const now = performance.now(), dt = Math.min(6, (now - last) / 1000); last = now; if (!played || S.state !== "play" || DEMO.on || document.hidden) return;
      const at = `${car.x.toFixed(1)} ${car.y.toFixed(1)}`; still = at === was ? still + dt : 0; was = at; if (still > IDLE) return;
      const a = sec; sec += dt; for (const m of MARKS) if (a < m * 60 && sec >= m * 60) { add("m" + m); if (m === 1) send(); } if (sec - sent >= EVERY) send();
    }, 2000);
    document.addEventListener("visibilitychange", () => { if (document.hidden) send(); }); addEventListener("pagehide", send);
  }
  return { on, job, send, get sec() { return sec; } };
})();
