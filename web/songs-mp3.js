// for songs.html. turns whatever file a band sent into what the radio plays: a 128k mp3, about as loud as every other song. runs off to the side so the page doesn't freeze.
// the encoder's lame, lib/mp3-encoder.js. nothing that was written in the file (names, emails, the cover) comes along, just the music.
"use strict";
importScripts("/lib/mp3-encoder.js");
const RATE = 44100, WANT = -16, TOP = 10 ** (-1.5 / 20);      // same loudness tools/sounds aims for, and how close to the ceiling it can get

// how loud it sounds, the way broadcasters measure it (itu bs.1770): turn up what ears notice, take it in 0.4 second bites, skip the quiet ones
function loud(chans) {
  const S = [[1.5308412300503478, -2.650979995154729, 1.1690790799215869, -1.6636551132560204, 0.7125954280732254], [1, -2, 1, -1.9891696736297957, 0.9891990357870394]], hop = RATE / 10, n = Math.floor(chans[0].length / hop), e = new Float64Array(n);      // b0 b1 b2 a1 a2, for 44100
  for (const c of chans) { let a1 = 0, a2 = 0, b1 = 0, b2 = 0; const [p, q] = S; for (let i = 0; i < n; i++) { let s = 0; for (let k = i * hop, z = k + hop; k < z; k++) { const x = c[k], y = p[0] * x + a1; a1 = p[1] * x - p[3] * y + a2; a2 = p[2] * x - p[4] * y; const v = q[0] * y + b1; b1 = q[1] * y - q[3] * v + b2; b2 = q[2] * y - q[4] * v; s += v * v; } e[i] += s / hop; } }
  const bites = []; for (let i = 0; i + 4 <= n; i++) bites.push((e[i] + e[i + 1] + e[i + 2] + e[i + 3]) / 4); const db = v => -0.691 + 10 * Math.log10(v), mean = l => l.reduce((s, v) => s + v, 0) / l.length; let l = bites.filter(v => db(v) > -70); if (!l.length) return -Infinity; const g = db(mean(l)) - 10; l = l.filter(v => db(v) > g); return db(mean(l));
}
onmessage = async ({ data: { l, r } }) => {
  try {
    const was = loud([l, r]); if (was === -Infinity) throw new Error("it's silent"); let peak = 0; for (const c of [l, r]) for (let i = 0; i < c.length; i++) peak = Math.max(peak, Math.abs(c[i]));
    const by = Math.min(10 ** ((WANT - was) / 20), TOP / peak); for (const c of [l, r]) for (let i = 0; i < c.length; i++) c[i] *= by;
    const enc = await WasmMediaEncoder.createEncoder("audio/mpeg", "/lib/mp3.wasm"); enc.configure({ sampleRate: RATE, channels: 2, bitrate: 128 }); const out = [], step = 1152 * 200;
    for (let i = 0; i < l.length; i += step) { out.push(enc.encode([l.subarray(i, i + step), r.subarray(i, i + step)]).slice()); if (i / step % 5 === 0) postMessage({ at: i / l.length }); } out.push(enc.finalize().slice());
    postMessage({ mp3: new Blob(out, { type: "audio/mpeg" }) });
  } catch (e) { postMessage({ bad: String(e && e.message || e) }); }
};
