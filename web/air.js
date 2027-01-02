// the carport 88.1, for the car radio (audio.js) and boomont.com/carport (carport.html). both of them play the real stream, radio/radio.js, same as any radio app.
// if the stream's down, or it won't play on this phone, it plays the song files off the same clock instead (/song/now, server/songs.js), and you'd have a hard time telling. a stream can't tell a web page what song it's on, so the names come off the clock too.
"use strict";
const AIR = (() => {
  const local = /^(localhost|127\.)/.test(location.hostname), STREAM = local ? "http://127.0.0.1:8798/carport.mp3" : "https://radio.boomont.com/carport.mp3";
  const LAG = 6, LATE = 8, STALE = 1200e3, SULK = 120e3; let q = [], at = -1e15, mute = false, down = -1e15;      // the stream hands you the last 6 seconds up front so it starts quick, that's how far behind the clock you hear it. then: close enough to start a song at the start, how long an answer's good for (longer than any song), and how long we leave the stream alone after it fails
  const fine = s => s && /^[0-9a-f]{16}$/.test(s.id) && typeof s.title === "string" && typeof s.by === "string" && Number.isFinite(s.in) && s.long > 0 && (s.talk === undefined || s.talk > 0);
  // the answer's from somewhere between when we asked and when we heard back. a busy phone can take seconds to get around to reading it, so if it took a while it asks again and goes with the quickest one
  async function ask() {
    let best = 1e9, l = [], t0 = 0; for (let i = 0; i < 3 && best > 600; i++) { const t = Date.now(); let a; try { const r = await fetch("/song/now", { cache: "no-store", signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error("air " + r.status); a = (await r.json()).filter(fine); } catch (e) { if (best < 1e9) break; throw e; } const took = Date.now() - t; if (took < best) { best = took; l = a; t0 = t + took / 2; } }
    for (const s of l) s.from = t0 - s.in * 1000; const old = l.length ? q.filter(s => s.from < l[0].from - 3000 && s.from + s.long * 1000 > t0 - 600e3) : []; q = [...old, ...l]; at = t0; return l;      // hang on to what just played, the stream's still on it
  }
  const fresh = () => { const t = Date.now() - at; return t < STALE && t > -5000; };
  // the song on at some moment and how many seconds into it. after one ends, skip what's left of it on the clock (we can be a hair ahead), and a few seconds late still gets the whole next one
  // darlene talks before some of them. `talk` is how far into that we are, if that's where we're at
  const lead = s => s.talk ? s.talk + 0.4 : 0;
  function now(after, when = Date.now()) {
    if (!fresh()) return null; const i = q.findIndex(s => s.from + s.long * 1000 - when > 1000 * (after && s.id === after.id ? 12 : after ? 3 : 0.3)); if (i < 0) return null;
    const song = q[i], l = lead(song); let x = (when - song.from) / 1000 + l; if (after && x < LATE) x = 0; return { song, talk: song.talk && x < song.talk - 0.5 ? Math.max(0, x) : null, from: Math.max(0, x - l), next: q.slice(i + 1) };
  }

  // one radio. `el` is the audio tag. song(s) when a new one comes on, lost() when there's nothing at all, count(id, how) for the numbers page, loud() is can they hear it, and dead() is true if nothing's really coming out
  function radio(el, { song, lost, count, loud, dead }) {
    let mode = "", cur = null, got = 0, was = false, mark = 0, base = 0, me = 0, redo = 0, tries = 0, still = 0, last = -1, hush = 0, talking = false, lostIt = false;
    const spot = () => !cur ? 0 : mode === "stream" ? (base + el.currentTime * 1000 - cur.from) / 1000 : talking ? -1 : el.currentTime;      // less than zero is darlene
    const play = () => { const p = el.play(); if (p) p.catch(() => {}); };
    // how many listens a local song gets. thirty seconds of really hearing it is one (half of it, if it's a short one), and the whole thing is another number. leaving and coming back to it is still the same listen
    function hear() { const c = el.currentTime, d = c - mark; mark = c; if (cur && d > 0 && d < 2 && spot() >= 0 && loud()) got += d; if (cur && !was && got >= Math.min(30, cur.long / 2)) { was = true; count(cur.id, "go"); } }
    function put(s) { if (cur && cur.id === s.id && Math.abs(cur.from - s.from) < 3000) return; if (cur && mode && got > cur.long * 0.9) count(cur.id, "all"); got = 0; was = false; cur = s; song(s); }
    function on() {
      if (mode) return; clearTimeout(redo); tries = 0; if (mute || Date.now() - down < SULK) return clock(); stream();
    }
    function stream() { me++; mode = "stream"; talking = lostIt = false; base = 0; still = hush = mark = 0; last = -1; el.src = STREAM + "?" + Date.now().toString(36); play(); if (Date.now() - at > 60e3) ask().catch(() => {}); }
    async function clock(after) {
      const my = ++me; mode = "clock"; let e = now(after); if (!e) try { await ask(); e = now(after); } catch (x) {} else if (Date.now() - at > 60e3) ask().catch(() => {});
      if (my !== me) return; if (!e) return gone(); lostIt = false; put(e.song); talking = e.talk !== null; const from = talking ? e.talk : e.from; el.src = `/song/${talking ? "talk" : "play"}/${e.song.id}.mp3`; if (from) el.currentTime = from; mark = from; play();
    }
    function sing() { talking = false; el.src = `/song/play/${cur.id}.mp3`; mark = 0; play(); }      // she's done, or she wouldn't load
    function gone() { const my = ++me; lostIt = true; lost(); at = -1e15; redo = setTimeout(() => { if (my === me && mode) clock(); }, 6000); }      // no signal at all. keep trying
    function off() { if (!mode) return; hear(); mode = ""; me++; clearTimeout(redo); el.pause(); if (el.src.startsWith(STREAM)) el.removeAttribute("src"), el.load(); }      // or it'd keep downloading
    // it got cut off. try once more, then go to the song files till they turn it off and on
    function cut() { if (++tries < 2) return stream(); down = Date.now(); clock(); }
    el.addEventListener("loadeddata", () => { if (mode === "stream") base = Date.now() - (LAG + el.currentTime) * 1000; });
    el.addEventListener("timeupdate", () => { if (!mode) return; hear(); if (mode === "stream" && base) { const e = now(null, base + el.currentTime * 1000); if (e && base + el.currentTime * 1000 >= e.song.from - lead(e.song) * 1000 - 500) put(e.song); } });
    el.addEventListener("ended", () => { if (mode === "stream") return cut(); if (mode !== "clock") return; if (talking) return sing(); hear(); if (cur && got > el.currentTime * 0.9) count(cur.id, "all"); got = 0; const s = cur; cur = null; clock(s); });      // where it stopped is how long it really was
    el.addEventListener("error", () => { if (mode === "stream") cut(); else if (mode === "clock") talking ? sing() : gone(); });
    setInterval(() => {
      if (mode !== "stream") return; const c = el.currentTime; if (Date.now() - at > 300e3) ask().catch(() => {}); if (el.paused && !el.error) return; still = c === last ? still + 1 : 0; last = c; if (c > 60) tries = 0; if (still > 5) return cut();
      hush = !still && dead && dead() ? hush + 1 : 0; if (hush > 7) { mute = true; clock(); }      // some iphones won't run a live stream through the game's mixer. it plays, and nothing comes out
    }, 1000);
    // what's really coming out right now, for the name on the screen. getting back in starts on the song from before till the stream says where it is, so that one doesn't count
    const live = () => cur && !lostIt && (mode === "clock" || mode === "stream" && base && spot() < cur.long + 10) ? cur : null;
    return { on, off, forget() { cur = null; }, get song() { return cur; }, get live() { return live(); }, get how() { return mode; }, get spot() { return Math.max(0, spot()); } };
  }
  return { ask, now, radio, STREAM };
})();
