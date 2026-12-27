// the real sky. when the sun comes up and goes down in beaumont today, and what the weather's doing there right now.
// render3d.js has one set of tables for how the light looks through a day, painted for june. this stretches them so they line up with
// today's sunrise and sunset. env.hour is what the clock says. SKY.hour is where that lands in the june tables, so ask that one if you mean "is it dark".
"use strict";
const SKY = (() => {
  const LAT = 30.08, LON = -94.13, RAD = Math.PI / 180, JUNE = [5.9, 20.2];      // when the sun crosses the horizon in the tables (arc in render3d.js)
  const ask = new URLSearchParams(location.search).get("day"), noon = d => Date.UTC(d[0], d[1] - 1, d[2], 18);
  // today's date there, wherever you're playing from. ?day=2026-07-04 plays some other day
  const DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }), CLOCK = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "2-digit", hourCycle: "h23" });
  const today = () => (/^\d{4}-\d\d-\d\d$/.test(ask || "") ? ask : DAY.format(new Date())).split("-").map(Number);
  // the usual sunrise math, good to a minute or two. [up, down] in hours on the clock, daylight saving and all
  function sun(d) {
    const t = noon(d), n = Math.round((t - Date.UTC(d[0], 0, 1)) / 864e5), g = TAU / 365 * (n - 0.5);
    const off = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    const tilt = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    const half = Math.acos(Math.cos(90.833 * RAD) / (Math.cos(LAT * RAD) * Math.cos(tilt)) - Math.tan(LAT * RAD) * Math.tan(tilt)) / RAD / 15, mid = 12 - LON / 15 - off / 60 + (+CLOCK.format(new Date(t)) - 18);
    return [mid - half, mid + half];
  }
  // dawn and dusk take as long as they always did, they just slide. noon and the middle of the night stretch to fit. [table, clock]
  let ends = JUNE, marks = [[0, 0], [24, 24]], was = "", check = 0;
  function set(e) { ends = e; const [u, d] = e, [U, D] = JUNE; marks = [[0, 0], [U - 1.5, u - 1.5], [U + 2.1, u + 2.1], [D - 2.2, d - 2.2], [D + 1.8, d + 1.8], [24, 24]]; }
  const along = (h, a, b) => { let i = 0; while (i < marks.length - 2 && marks[i + 1][a] < h) i++; const p = marks[i], q = marks[i + 1]; return p[b] + (h - p[a]) * (q[b] - p[b]) / (q[a] - p[a]); };
  // the demo, the movie, picking somebody and the tattoo chair all light themselves, and they were lit in june
  const staged = () => api.june || DEMO.on || STRESS.on || PICK.up || INK.on || NUDGE.on;
  const at = h => staged() ? h : along(h, 1, 0), back = h => staged() ? h : along(h, 0, 1);

  // the weather, out of server/room.js. nobody's browser talks to the weather service, just ours. no answer means the game makes it up like it used to.
  // a copy running on somebody's own machine only asks with ?weather in the address
  const OURS = /(^|\.)boomont\.com$|^boomont\..*workers\.dev$/.test(location.hostname) || /[?&]weather\b/.test(location.search), EVERY = 6e5, OLD = 2.5 * 36e5; let now = null, next = 0;
  const num = (v, a, b) => Number.isFinite(+v) ? clamp(+v, a, b) : a;
  // [clouds, rain, fog, wind, thunder]. it comes from outside, or from a friend, so nothing gets in without being checked
  const clean = l => Array.isArray(l) && l.length === 5 ? [num(l[0], 0, 1), num(l[1], 0, 0.9), num(l[2], 0, 1), num(l[3], 0.5, 2.4), num(l[4], 0, 1)] : null;
  async function look() {
    next = performance.now() + EVERY;
    try {
      const r = await fetch("/weather", { signal: AbortSignal.timeout(8000) }); if (r.status === 404) { next = Infinity; return; } if (!r.ok) return;
      const q = await r.json(), sky = clean(q.sky); if (sky) now = { sky, at: num(q.at, 0, Date.now()), say: String(q.say || "").slice(0, 40) };
    } catch (e) {}
  }
  function tick() {
    const t = performance.now(); if (t > check) { check = t + 30000; const d = today(), k = d.join(); if (k !== was) { was = k; set(sun(d)); } }
    if (OURS && t > next) look();
  }
  const api = {
    june: false, at, back, sun, clean, tick, today, get hour() { return at(env.hour); }, get staged() { return staged(); }, get ends() { return ends; }, get hot() { return staged() ? 1 : clamp((ends[1] - ends[0] - 11) / 2, 0, 1); },      // the road doesn't shimmer in december
    get real() { return now && Date.now() - now.at < OLD ? now.sky : null; }, get say() { return api.real ? now.say : ""; },
    fake(sky, say = "") { next = Infinity; now = sky && { sky: clean(sky), at: Date.now(), say }; },      // for the tests
  };
  tick(); return api;      // asks right away, so it knows by the time the title's up
})();
