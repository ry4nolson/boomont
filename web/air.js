// what the carport 88.1 is playing right now. the server's got the clock (/song/now, server/songs.js), this keeps a copy of what it said and counts from there, so the page (carport.html) and the car radio (audio.js) are always on the same song at the same second.
"use strict";
const AIR = (() => {
  const LATE = 8, STALE = 1200; let q = [], at = -1e15;      // how far off is close enough to let the next song start at the start, and how long an answer's good for. that's longer than any song
  const ago = () => (Date.now() - at) / 1000, fine = s => s && /^[0-9a-f]{16}$/.test(s.id) && typeof s.title === "string" && typeof s.by === "string" && Number.isFinite(s.in) && s.long > 0;
  // the answer's from somewhere between when we asked and when we heard back. a busy phone can take seconds to get around to reading it, so if it took a while it asks again and goes with the quickest one
  async function ask() {
    let best = 1e9; for (let i = 0; i < 3 && best > 600; i++) { const t = Date.now(); let l; try { const r = await fetch("/song/now", { cache: "no-store", signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error("air " + r.status); l = (await r.json()).filter(fine); } catch (e) { if (best < 1e9) break; throw e; } const took = Date.now() - t; if (took < best) { best = took; q = l; at = t + took / 2; } } return q;
  }
  // the song and how many seconds into it. after one ends, skip what's left of it on the clock (we can be a hair ahead), and a few seconds late still gets the whole next one
  function now(after) {
    const t = ago(); if (t > STALE || t < -5) return null; const i = q.findIndex(s => s.long - s.in - t > (after && s.id === after.id ? 12 : after ? 3 : 0.5)); if (i < 0) return null;
    const song = q[i], x = song.in + t; return { song, from: after && x < LATE ? 0 : Math.max(0, x), next: q.slice(i + 1) };
  }
  async function tune(after) { let e = now(after); if (!e) { try { await ask(); } catch (x) { return null; } return now(after); } if (ago() > 60) ask().catch(() => {}); return e; }
  return { ask, now, tune, forget() { at = -1e15; }, off(song, t) { const e = now(); return !e || e.song.id !== song?.id || Math.abs(e.from - t) > 3; } };
})();
