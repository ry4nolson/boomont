// real songs for the stages. what the carport's got on the radio (server/songs.js) is what the band plays at the tornado and on crockpot street, and the name that comes up is theirs.
// the people on the stage are still made up, they're just standing in. no songs, no server or no internet and the made up bands play like they always did.
// a stage needs GIGS.play(its name, where it is, what to plug into, what to do when it's over), GIGS.stop(its name) when it's done, and GIGS.on(its name) says what's playing.
"use strict";
const GIGS = (() => {
  const EVERY = 300e3, BLIP = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==", HEAR = 100;      // how often to look for new songs, and how close counts as hearing it
  let list = [], line = [], last = "", asked = -EVERY, el = null, amp = null, cur = null, mark = 0;
  const tag = () => { if (!el) { el = new Audio(); el.crossOrigin = "anonymous"; el.onended = () => over(true); el.onerror = () => { if (cur) over(false); }; el.ontimeupdate = () => heard(); } return el; };
  // an iphone only lets a tag play if it played once off a tap, and a show starts on its own. so the first tap plays a blip of nothing on it, same as the radio's
  const TAPS = ["touchend", "click", "keydown"], tap = () => { if (!cur) { tag().src = BLIP; const q = el.play(); if (q) q.then(() => { for (const e of TAPS) removeEventListener(e, tap, true); }).catch(() => {}); } }; for (const e of TAPS) addEventListener(e, tap, true);
  async function look() {
    if (performance.now() - asked < EVERY) return; asked = performance.now();
    try { const r = await fetch("/song/live", { signal: AbortSignal.timeout(15000) }); if (r.ok) list = (await r.json()).filter(q => q && /^[0-9a-f]{16}$/.test(q.id) && typeof q.title === "string" && typeof q.by === "string"); } catch (e) {}
  }
  // everybody gets a turn before anybody goes twice, and never the same one back to back
  function next() {
    line = line.filter(q => list.some(o => o.id === q.id)); if (!line.length) { line = [...list]; for (let i = line.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [line[i], line[j]] = [line[j], line[i]]; } if (line.length > 1 && line[0].id === last) line.push(line.shift()); }
    return line.shift();
  }
  // true if there's a song. done(true) when it ends, done(false) if it wouldn't play
  function play(who, spot, into, done) {
    stop(); const A = SFX.kit, q = A && next(); if (!q) return false; last = q.id; const me = cur = { who, spot, q, done, got: 0, was: 0 }; tag(); mark = 0;
    if (!amp) { amp = A.ac.createGain(); amp.gain.value = 1.5; A.ac.createMediaElementSource(el).connect(amp); } amp.disconnect(); amp.connect(into); el.src = `/song/play/${q.id}.mp3`; go(me); return true;
  }
  function go(me) { const q = el.play(); if (q) q.catch(e => { if (cur === me && e.name !== "AbortError") over(false); }); }      // abort is us pausing it before it got going
  function over(ok) { if (!cur) return; if (ok) heard(true); const me = cur; cur = null; me.done(ok); }
  function stop(who) { if (!cur || who && cur.who !== who) return; cur = null; el.pause(); }
  // it's a listen on the numbers page, same rules as the radio (audio.js)
  function heard(end) {
    const c = el.currentTime, d = c - mark; mark = c; if (!cur) return; const long = end ? c : el.duration || 1e9; if (d > 0 && d < 2 && SAVE.vol > 0 && Math.hypot(car.x - cur.spot.x, car.y - cur.spot.y) < HEAR) cur.got += d;
    if (!cur.was && cur.got >= Math.min(30, long / 2)) { cur.was = 1; COUNT.song(cur.q.id, "go"); } if (end && cur.got > long * 0.9) COUNT.song(cur.q.id, "all");
  }
  hooks.frame.push(() => { if (!SFX.kit) return; look(); if (cur && el.paused && !el.ended && el.readyState > 2 && GAME.S.state === "play" && !document.hidden) go(cur); });
  // paused, or you left the tab: it would keep right on going
  setInterval(() => { if (cur && !el.paused && (document.hidden || GAME.S.state !== "play")) el.pause(); }, 300);
  return { play, stop, on: who => cur && cur.who === who ? cur.q : null, name: q => `${q.by}, "${q.title}"`, get el() { return el; }, get list() { return list; }, set list(l) { list = l; line = []; asked = performance.now() + 1e9; } };
})();
