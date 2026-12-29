// all the sound. real recordings from web/sounds (made by tools/sounds/make.py, credits in CREDITS.md), three radio stations and a police scanner.
// every one of them also has a made up version in here from before, and that's what you hear until the recording's loaded, or if it never does.
"use strict";
const SFX = (() => {
  let ac = null, master, fx, music, duck, noiseBuf, eng = null, ufo_ = null, bees_ = null, loops = {}, sirens = [], muted = false;
  const now = () => ac.currentTime;
  function start() {
    if (ac) { if (ac.state === "suspended") ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(ac.destination); master = ac.createGain(); master.gain.value = SAVE.vol; master.connect(comp); fx = ac.createGain(); fx.connect(master); music = ac.createGain(); music.gain.value = 0; duck = ac.createGain(); music.connect(duck).connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, f, q) => { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(b).connect(g).connect(fx); s.start(); return { g, b, real(k, vol) { when(k, () => { s.stop(); b.disconnect(); this.r = run(k, g, vol).s; }); return this; } }; };
    loops = { skid: loop("bandpass", 1500, 3.5).real("skid", 1.1), dirt: loop("lowpass", 380, 0.5).real("gravel", 0.9), wind: loop("bandpass", 500, 0.4).real("wind", 2), rain: loop("highpass", 1700, 0.3).real("rain", 3.4), city: loop("lowpass", 170, 0.6), heli: loop("lowpass", 260, 1.2), fire: loop("bandpass", 700, 0.5).real("fire", 1) };
    const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.type = "square"; lfo.frequency.value = 13; lg.gain.value = 0; lfo.connect(lg).connect(loops.heli.g.gain); lfo.start(); loops.heliL = lg;
    for (let i = 0; i < 2; i++) { const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(); o.type = "sawtooth"; o2.type = "square"; f.type = "bandpass"; f.frequency.value = 1100; f.Q.value = 0.8; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g).connect(p).connect(fx); o.start(); o2.start(); const q = { o, o2, g, p }; sirens.push(q); when("siren", () => when("yelp", () => { o.stop(); o2.stop(); f.disconnect(); q.far = run("siren", g, 5); q.near = run("yelp", g, 0); })); }
    bikes(); deck(); fill();
// night bugs. band limited noise that swells, because a pure tone up here is just a beep that never stops
    const bugs = [[3600, 5, 0.23], [5200, 4, 0.37]].map(([f, q, r]) => { const l = loop("bandpass", f, q), o = ac.createOscillator(), a = ac.createGain(); o.frequency.value = r; a.gain.value = 0; o.connect(a).connect(l.g.gain); o.start(); return { g: l.g, a }; }); loops.bugs = bugs;
    if (car !== player) engineOn(car);
  }
  // how loud and which side, from where it happens
  function at(x, y, ref = 14) { const dx = x - car.x, dy = y - car.y, d = Math.hypot(dx, dy), yaw = env.camMode >= 2 ? camYaw : 0; return { v: d > 220 ? 0 : 1 / (1 + (d / ref) ** 1.6), p: clamp((dx * Math.cos(yaw) + dy * Math.sin(yaw)) / (d + 14), -0.9, 0.9) }; }
  function out(x, y, ref) { const g = ac.createGain(), p = ac.createStereoPanner(), q = x === undefined ? { v: 1, p: 0 } : at(x, y, ref); g.gain.value = q.v; p.pan.value = q.p; g.connect(p).connect(fx); return { g, v: q.v }; }
  function burst(dst, t, dur, type, f0, f1, vol, q = 0.8) { const s = ac.createBufferSource(); s.buffer = noiseBuf; const b = ac.createBiquadFilter(), g = ac.createGain(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); s.connect(b).connect(g).connect(dst); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
  function tone(dst, t, dur, type, f0, f1, vol, att = 0.004) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(18, f1), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); o.connect(g).connect(dst); o.start(t); o.stop(t + dur + 0.02); return o; }
  // the recordings. bank.skid is { l: [the sound, or a few to pick from], loop: [start, end], rpm }
  const bank = {}, waiting = {}; let asked = false;
  async function fill() {
    if (asked) return; asked = true; let list; try { const r = await fetch("sounds/list.json", { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error(r.status); list = await r.json(); } catch (e) { return void (asked = false); }
    await Promise.all(Object.entries(list).map(async ([k, e]) => { try { const l = await Promise.all(Array.from({ length: e.n }, async (_, i) => { const r = await fetch(`sounds/${k}-${i}.mp3`, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(r.status); return ac.decodeAudioData(await r.arrayBuffer()); })); bank[k] = { l, loop: e.loop, rpm: e.rpm, was: -1 }; for (const f of waiting[k] || []) f(); delete waiting[k]; } catch (e) { } }));
  }
  const when = (k, f) => { if (bank[k]) f(); else (waiting[k] = waiting[k] || []).push(f); };
  // plays one, never the same one twice in a row. says false if it isn't here, so the caller can make one up. dur and from are for a piece of a long one
  function hit(dst, t, k, vol = 1, rate = 1, dur, from) {
    const b = bank[k]; if (!b) return false; let i = Math.random() * b.l.length | 0; if (i === b.was && b.l.length > 1) i = (i + 1) % b.l.length; b.was = i;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b.l[i]; s.playbackRate.value = rate * (0.96 + Math.random() * 0.08); g.gain.value = vol; s.connect(g).connect(dst); if (b.loop) spin(s, b);
    if (dur) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.12, dur * 0.1)); g.gain.setValueAtTime(vol, t + dur * 0.6); g.gain.linearRampToValueAtTime(0, t + dur); }
    s.start(t, from || (b.loop ? b.loop[0] : 0)); if (dur) s.stop(t + dur + 0.02); return true;
  }
  const spin = (s, b) => { s.loop = true; s.loopStart = b.loop[0]; s.loopEnd = b.loop[1]; };
  // one that never stops, into a gain that starts at vol
  function run(k, dst, vol = 1) { const b = bank[k], s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b.l[0]; spin(s, b); g.gain.value = vol; s.connect(g).connect(dst); s.start(0, b.loop[0] + Math.random() * (b.loop[1] - b.loop[0])); return { s, g }; }
  const play = (x, y, ref, f) => { if (!ac) return; const o = out(x, y, ref); if (o.v > 0.012) f(o.g, now()); };
  const last = {}; const limit = (k, ms) => { const t = performance.now(); if ((last[k] || 0) > t) return true; last[k] = t + ms; return false; };

  const api = {
    get kit() { return ac && ac.state === "running" ? { ac, fx, now, play, tone, burst, at, noise: noiseBuf } : null; },      // for things that make their own noise. trains.js
    bump(x, y, n) { if (limit("bp", 70)) return; const k = clamp(n / 3, 0.2, 1); play(x, y, 14, (o, t) => { tone(o, t, 0.16, "sine", 95, 38, 0.75 * k); burst(o, t, 0.07, "lowpass", 700, 140, 0.5 * k); }); },      // tires over a curb
    crash(x, y, n) { if (limit("cr", 60)) return; const k = clamp(n / 16, 0.12, 1); play(x, y, 22, (o, t) => { if (hit(o, t, "crash", 0.08 + k * 0.9, 1.15 - k * 0.4)) { hit(o, t, "hard", 0.6 * k, 0.6); tone(o, t, 0.25, "sine", 110, 38, 0.6 * k); if (k > 0.35) { hit(o, t + 0.02, "clang", 0.25 * k, 0.8); hit(o, t + 0.05 + Math.random() * 0.06, "glass", 0.45 * k); } return; } burst(o, t, 0.12 + k * 0.4, "lowpass", 1400 + k * 3000, 160, 0.9 * k); tone(o, t, 0.25, "sine", 130, 42, 0.8 * k); if (k > 0.35) for (let i = 0; i < 5; i++) burst(o, t + 0.03 + Math.random() * 0.35, 0.09, "highpass", 3500 + Math.random() * 3000, 5000, 0.22 * k); tone(o, t, 0.18, "square", 380 + Math.random() * 300, 210, 0.07 * k); }); },
    boom(x, y) { play(x, y, 60, (o, t) => { if (hit(o, t, "boom", 1.15, 0.85)) return tone(o, t, 1.1, "sine", 80, 24, 1); burst(o, t, 2.2, "lowpass", 1700, 50, 1.6); tone(o, t, 1.1, "sine", 95, 24, 1.5); burst(o, t + 0.1, 1.4, "bandpass", 900, 220, 0.4); }); },
    shot(g, x, y) { play(x, y, 45, (o, t) => { if (hit(o, t, g === "shotgun" ? "shotgun" : "pistol", g === "shotgun" ? 0.7 : 0.6)) { if (g === "shotgun") hit(o, t + 0.42, "pump", 0.25); return; } const s = g === "shotgun"; burst(o, t, s ? 0.42 : 0.2, "lowpass", s ? 3400 : 5200, 240, s ? 1.1 : 0.62); tone(o, t, s ? 0.2 : 0.09, "square", s ? 160 : 240, 48, s ? 0.5 : 0.28); if (s) burst(o, t + 0.36, 0.05, "highpass", 3000, 3000, 0.16); }); },
    ping(x, y) { play(x, y, 16, (o, t) => hit(o, t, "ping", 0.18) || tone(o, t, 0.12, "triangle", 2300 + Math.random() * 1600, 900, 0.14)); },
    slap(x, y, v) { if (limit("sl", 35)) return; const k = clamp(v / 25, 0.25, 1); play(x, y, 18, (o, t) => { if (hit(o, t, "hard", 0.9 * k, 1.5)) return; burst(o, t, 0.05, "bandpass", 1500 + Math.random() * 900, 700, 0.9 * k); tone(o, t, 0.09, "triangle", 300 + Math.random() * 130, 120, 0.5 * k); }); },      // a plastic post on a bumper
    thud(x, y) { play(x, y, 14, (o, t) => { if (hit(o, t, "punch", 0.9)) return void hit(o, t, "body", 0.6, 0.8); tone(o, t, 0.16, "sine", 150, 45, 0.9); burst(o, t, 0.1, "lowpass", 900, 200, 0.5); }); },
    bounce(x, y, k = 1) { if (limit("bb", 60)) return; play(x, y, 14, (o, t) => { if (hit(o, t, "bounce", 0.45 * k, 0.6)) return tone(o, t, 0.13, "sine", 150, 75, 0.45 * k); tone(o, t, 0.13, "sine", 190, 85, 0.6 * k); burst(o, t, 0.03, "lowpass", 1400, 400, 0.3 * k); }); },      // a basketball
    swish(x, y) { play(x, y, 18, (o, t) => { burst(o, t, 0.26, "bandpass", 2600, 5200, 0.42); }); },
    clank(x, y) { play(x, y, 18, (o, t) => { if (hit(o, t, "clang", 0.6, 1, 0.9)) return; tone(o, t, 0.34, "triangle", 410, 395, 0.32); tone(o, t, 0.2, "triangle", 1130, 1100, 0.14); burst(o, t, 0.04, "bandpass", 1800, 900, 0.4); }); },
    // a crowd that's had a few. the low one never stops, the cheer is for when somebody lands one
    crowd(x, y, k) { play(x, y, 12, (o, t) => { if (hit(o, t, "talk", 0.45 * k, 1, 2.6, 0.2 + Math.random() * 6)) return; for (let i = 0; i < 5; i++) { const f = 120 + Math.random() * 110, s = t + i * 0.3 + Math.random() * 0.25; tone(o, s, 0.16 + Math.random() * 0.2, "sawtooth", f, f * (0.8 + Math.random() * 0.4), 0.035 * k, 0.04); burst(o, s, 0.24, "bandpass", 500 + Math.random() * 700, 450, 0.09 * k, 2.5); } }); },
    cheer(x, y, k) { if (limit("ch", 260)) return; play(x, y, 18, (o, t) => { if (hit(o, t, "cheer", 0.15 + k * 0.25, 1, k > 0.5 ? 3 : 1.3)) { if (k > 0.5) hit(o, t + 0.2, "clap", 0.25, 1, 2.4); return; } const n = k > 0.5 ? 9 : 4, l = k > 0.5 ? 1.3 : 0.5; burst(o, t, l * 1.2, "bandpass", 900, 1300, 0.3 * Math.min(1, k + 0.25), 0.9); for (let i = 0; i < n; i++) { const f = 190 + Math.random() * 230, s = t + Math.random() * 0.2; tone(o, s, l * (0.5 + Math.random() * 0.6), "sawtooth", f, f * (1.2 + Math.random() * 0.4), 0.045 * Math.min(1, k + 0.3), 0.07); } }); },
    swing() { play(undefined, 0, 0, (o, t) => burst(o, t, 0.13, "bandpass", 500, 1500, 0.22)); },
    step(wet) { play(undefined, 0, 0, (o, t) => hit(o, t, wet ? "wade" : "step", wet ? 0.14 : 0.07) || burst(o, t, wet ? 0.12 : 0.045, wet ? "bandpass" : "lowpass", wet ? 900 : 700, 260, wet ? 0.16 : 0.12)); },
    door(x, y) { play(x, y, 14, (o, t) => { if (hit(o, t, "open", 0.4)) return void hit(o, t + 0.3, "shut", 0.8, 0.8); burst(o, t, 0.05, "bandpass", 1800, 900, 0.3); tone(o, t + 0.17, 0.12, "sine", 120, 55, 0.7); burst(o, t + 0.17, 0.08, "lowpass", 1000, 200, 0.5); }); },
    roof(v) { play(v.x, v.y, 14, (o, t) => { const d = v.down ? 0 : 1; tone(o, t, 0.05, "triangle", 900, 300, 0.3); burst(o, t, 0.04, "bandpass", 2400, 900, 0.3); for (const [k, g] of [[1, 0.05], [2.01, 0.025]]) tone(o, t + 0.12, 2.3, "sawtooth", (d ? 104 : 118) * k, (d ? 118 : 100) * k, g, 0.15); for (let i = 0; i < 3; i++) burst(o, t + 0.6 + i * 0.55, 0.3, "bandpass", 700 + i * 250, 400, 0.12, 0.8); tone(o, t + 2.45, 0.12, "sine", 130, 55, 0.6); burst(o, t + 2.45, 0.07, "lowpass", 1100, 200, 0.45); }); },      // a latch, a little motor, cloth folding, and a clunk
    horn(v, dur = 0.4) { if (limit("hn", 240)) return; play(v.x, v.y, 26, (o, t) => { if (hit(o, t, "horn", 1, 0.8 + (v.id % 7) * 0.055, dur)) return; const f = 330 + (v.id % 7) * 22, g = ac.createGain(); g.gain.value = 0.16; g.connect(o); for (const k of [1, 1.26]) { const q = ac.createOscillator(), l = ac.createBiquadFilter(); q.type = "sawtooth"; q.frequency.value = f * k; l.frequency.value = 1900; q.connect(l).connect(g); q.start(t); q.stop(t + dur); } }); },
    alarm(v) { play(v.x, v.y, 26, (o, t) => { for (let i = 0; i < 12; i++) tone(o, t + i * 0.3, 0.2, "square", i % 2 ? 950 : 720, i % 2 ? 950 : 720, 0.09); }); },
    bark(p) { if (limit("bk", 300)) return; play(p.x, p.y, 24, (o, t0) => { if (hit(o, t0, "bark", 0.45)) return; for (const [d, k] of [[0, 1], [0.24, 0.92]]) { const t = t0 + d, q = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(); q.type = "sawtooth"; q.frequency.setValueAtTime(210 * k, t); q.frequency.linearRampToValueAtTime(330 * k, t + 0.04); q.frequency.exponentialRampToValueAtTime(120 * k, t + 0.16); b.type = "bandpass"; b.frequency.value = 820; b.Q.value = 1.3; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.6, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); q.connect(b).connect(g).connect(o); q.start(t); q.stop(t + 0.2); } }); },
    // maloo. a low buzz that flaps slower and slower and slides around on its way out. p.big is how deep, 0 to 1
    fart(p) { if (limit("ft", 900)) return; play(p.x, p.y, 22, (o, t) => { if (hit(o, t, "fart", 1.15, 1.6 - 0.6 * (p.big || 0))) return; const L = 0.35 + Math.random() * 0.75, f = (1 - 0.35 * (p.big || 0)) * (85 + Math.random() * 45), q = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(), flap = ac.createOscillator(), am = ac.createGain(), deep = ac.createGain(); q.type = "sawtooth"; q.frequency.setValueAtTime(f, t); for (let i = 1; i < 6; i++) q.frequency.linearRampToValueAtTime(f * (0.75 + Math.random() * 0.6), t + L * i / 5); b.type = "lowpass"; b.Q.value = 5; b.frequency.setValueAtTime(700, t); b.frequency.linearRampToValueAtTime(330, t + L); flap.type = "square"; flap.frequency.setValueAtTime(38, t); flap.frequency.linearRampToValueAtTime(15, t + L); deep.gain.value = 0.42; am.gain.value = 0.58; flap.connect(deep).connect(am.gain); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.03); g.gain.setValueAtTime(0.5, t + L * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + L); q.connect(b).connect(am).connect(g).connect(o); q.start(t); flap.start(t); q.stop(t + L + 0.02); flap.stop(t + L + 0.02); }); },
    // a cow. starts with its mouth shut, opens up, and sags at the end. p.big is how big a cow, p.mad is one that just got hit
    moo(p) { if (limit("moo", 500)) return; play(p.x, p.y, 34, (o, t) => { if (hit(o, t, "moo", 0.2, (p.mad ? 1.2 : 1) / (p.big || 1))) return; const L = p.mad ? 0.8 : 1.2 + Math.random() * 0.7, f = (p.mad ? 150 : 104) / (p.big || 1) * (0.94 + Math.random() * 0.12), g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.16); g.gain.setValueAtTime(0.5, t + L * 0.65); g.gain.exponentialRampToValueAtTime(0.001, t + L); g.connect(o); const mix = ac.createGain(), rough = ac.createOscillator(), rg = ac.createGain(); mix.gain.value = 0.8; rough.frequency.value = 27; rg.gain.value = 0.2; rough.connect(rg).connect(mix.gain); rough.start(t); rough.stop(t + L);
      for (const [k, v] of [[1, 0.6], [1.006, 0.4]]) { const q = ac.createOscillator(); q.type = "sawtooth"; q.frequency.setValueAtTime(f * 0.82 * k, t); q.frequency.linearRampToValueAtTime(f * 1.12 * k, t + L * 0.35); q.frequency.linearRampToValueAtTime(f * 1.06 * k, t + L * 0.7); q.frequency.linearRampToValueAtTime(f * 0.76 * k, t + L); const h = ac.createGain(); h.gain.value = v; q.connect(h).connect(mix); q.start(t); q.stop(t + L); }
      for (const [a, b, Q, v] of [[230, 520, 3, 1], [650, 980, 5, 0.5], [2100, 2400, 5, 0.1]]) { const w = ac.createBiquadFilter(), h = ac.createGain(); w.type = "bandpass"; w.Q.value = Q; w.frequency.setValueAtTime(a, t); w.frequency.linearRampToValueAtTime(b, t + L * 0.4); w.frequency.linearRampToValueAtTime(a * 1.2, t + L); h.gain.value = v; mix.connect(w).connect(h).connect(g); } }); },
    meow(p) { if (limit("mw", 600)) return; play(p.x, p.y, 20, (o, t) => { if (hit(o, t, "meow", 0.15, p.hi)) return; const q = ac.createOscillator(), hi = p.hi || 1, b = ac.createBiquadFilter(), g = ac.createGain(); q.type = "sawtooth"; q.frequency.setValueAtTime(420 * hi, t); q.frequency.linearRampToValueAtTime(700 * hi, t + 0.18); q.frequency.linearRampToValueAtTime(380 * hi, t + 0.62); b.type = "bandpass"; b.Q.value = 3; b.frequency.setValueAtTime(700 * hi, t); b.frequency.linearRampToValueAtTime(1700 * hi, t + 0.2); b.frequency.linearRampToValueAtTime(650 * hi, t + 0.62); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.4, t + 0.08); g.gain.exponentialRampToValueAtTime(0.001, t + 0.66); q.connect(b).connect(g).connect(o); q.start(t); q.stop(t + 0.7); }); },
    scream(p) { if (limit("sc", 420)) return; play(p.x, p.y, 20, (o, t) => { if (hit(o, t, (p.her === undefined ? Math.random() < 0.5 : p.her) ? "shriek" : "yell", 0.3)) return; const f = 480 + ((p.speed || 1) * 700) % 420, q = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(); q.type = "sawtooth"; q.frequency.setValueAtTime(f, t); q.frequency.linearRampToValueAtTime(f * 1.5, t + 0.08); q.frequency.linearRampToValueAtTime(f * 0.8, t + 0.5); b.type = "bandpass"; b.frequency.value = 1250; b.Q.value = 2.4; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.2, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + 0.52); q.connect(b).connect(g).connect(o); q.start(t); q.stop(t + 0.55); }); },
    shout(p) { play(p.x, p.y, 24, (o, t) => { if (hit(o, t, "hey", 0.35)) return; for (let i = 0; i < 3; i++) { const f = 150 + Math.random() * 40; tone(o, t + i * 0.17, 0.13, "sawtooth", f * 1.3, f, 0.12, 0.02); burst(o, t + i * 0.17, 0.1, "bandpass", 900 + i * 300, 700, 0.12, 3); } }); },
    splash(x, y) { play(x, y, 22, (o, t) => { for (let i = 0; i < 3; i++) hit(o, t + i * 0.07, "wade", 0.8, 0.55); burst(o, t, 0.9, "bandpass", 1600, 300, 0.9); tone(o, t, 0.3, "sine", 110, 40, 0.5); }); },
    chime(x, y, n, low) { play(x, y, 16, (o, t) => { const f = 440 * 2 ** ((n - 69) / 12) * (low ? 2 : 1), v = low ? 0.1 : 0.16; tone(o, t, 1.3, "sine", f, f, v); tone(o, t, 0.35, "sine", f * 3.01, f * 3.01, v * 0.3); if (!low) tone(o, t, 0.12, "triangle", f * 5.4, f * 5.4, v * 0.12); }); },      // a music box
    hiss(x, y) { if (limit("hs", 250)) return; play(x, y, 18, (o, t) => { if (hit(o, t, "hiss", 0.5)) return; burst(o, t, 0.9, "bandpass", 2600, 1500, 0.4, 0.7); tone(o, t, 0.8, "sawtooth", 58, 42, 0.22, 0.12); }); },
    snap(x, y) { play(x, y, 18, (o, t) => { burst(o, t, 0.05, "bandpass", 1300, 500, 1.1); tone(o, t, 0.09, "square", 190, 70, 0.35); }); },
    pickup() { play(undefined, 0, 0, (o, t) => { tone(o, t, 0.09, "triangle", 660, 660, 0.22); tone(o, t + 0.08, 0.16, "triangle", 990, 990, 0.22); }); },
    cash() { play(undefined, 0, 0, (o, t) => { for (const [i, f] of [1320, 1760, 2090].entries()) tone(o, t + i * 0.055, 0.16, "sine", f, f, 0.16); }); },
    beep(x, y) { play(x, y, 20, (o, t) => tone(o, t, 0.38, "square", 1180, 1180, 0.05)); },      // it's backing up. everybody knows
    whine(x, y) { if (limit("wh", 500)) return; play(x, y, 18, (o, t) => { tone(o, t, 0.9, "sawtooth", 210, 330, 0.05, 0.12); burst(o, t, 0.8, "bandpass", 1400, 2100, 0.12, 0.7); }); },      // hydraulics
    tick() { play(undefined, 0, 0, (o, t) => tone(o, t, 0.04, "square", 900, 700, 0.07)); },
    clear() { play(undefined, 0, 0, (o, t) => { for (const [i, f] of [392, 494, 587].entries()) tone(o, t + i * 0.1, 0.3, "triangle", f, f, 0.16); }); },
    fail() { play(undefined, 0, 0, (o, t) => { tone(o, t, 1.8, "sawtooth", 110, 38, 0.3); tone(o, t, 2, "sine", 73, 30, 0.7); burst(o, t, 1.4, "lowpass", 900, 60, 0.4); }); },
    win() { play(undefined, 0, 0, (o, t) => { const ch = [[261, 330, 392], [349, 440, 523], [392, 494, 587, 784]]; ch.forEach((c, i) => c.forEach(f => { tone(o, t + i * 0.24, i === 2 ? 1.6 : 0.3, "sawtooth", f, f, 0.075, 0.02); tone(o, t + i * 0.24, i === 2 ? 1.6 : 0.3, "triangle", f / 2, f / 2, 0.12, 0.02); })); }); },
    needle() { play(undefined, 0, 0, (o, t) => { tone(o, t, 0.24, "sawtooth", 118 + Math.random() * 10, 112, 0.09, 0.02); tone(o, t, 0.24, "square", 236, 228, 0.035, 0.02); burst(o, t, 0.22, "bandpass", 2600, 2300, 0.05); }); },      // the tattoo machine
    spray() { play(undefined, 0, 0, (o, t) => { burst(o, t, 0.5, "highpass", 4000, 6000, 0.3); burst(o, t + 0.6, 0.5, "highpass", 4000, 6000, 0.3); }); },
    thunder(d) { if (!ac) return; const o = out(); if (hit(o.g, now() + d, "thunder", 0.55, 0.75)) return; burst(o.g, now() + d, 3.2, "lowpass", 420, 40, 0.9); burst(o.g, now() + d, 0.5, "lowpass", 1500, 200, 0.4); },
    engineOn(v) { engineOn(v); }, engineOff() { if (!eng) return; const e = eng; eng = null; e.g.gain.setTargetAtTime(0, now(), 0.12); setTimeout(() => { if (e.y) e.y.stop(); for (const o of e.o) o.stop(); }, 700); api.radio(-1); },
    speak, quiet,
    squelch() { if (!ac) return; const t = now(); burst(fx, t, 0.09, "bandpass", 2600, 1800, 0.16, 1.2); tone(fx, t + 0.02, 0.05, "square", 1180, 1180, 0.018); },
    // the saucer. a low hum you feel first, and once the beam's on, something like a theremin that can't pick a note
    ufo(k, x, y, beam) {
      if (!ac) return; if (!ufo_) { if (k < 0.01) return; const g = ac.createGain(), b = ac.createGain(), p = ac.createStereoPanner(), o = [["sine", 52], ["sine", 78.6], ["triangle", 104.8]].map(([w, f], i) => { const q = ac.createOscillator(), h = ac.createGain(); q.type = w; q.frequency.value = f; h.gain.value = [0.5, 0.3, 0.12][i]; q.connect(h).connect(g); q.start(); return q; }), s = ac.createOscillator(); s.type = "sine"; g.gain.value = b.gain.value = 0; s.connect(b).connect(p); g.connect(p).connect(fx); s.start(); ufo_ = { g, b, p, o, s }; }
      const t = now(), q = at(x, y, 34), w = U.uT.value; ufo_.g.gain.setTargetAtTime(k * q.v * (0.5 + 0.12 * Math.sin(w * 5.2)), t, 0.08); ufo_.b.gain.setTargetAtTime(k * q.v * beam * 0.1, t, 0.12); ufo_.p.pan.setTargetAtTime(q.p, t, 0.1); ufo_.s.frequency.setTargetAtTime(520 + 150 * Math.sin(w * 1.3) + 60 * Math.sin(w * 3.1) + 14 * Math.sin(w * 36), t, 0.03);
      if (k < 0.01 && ufo_.g.gain.value < 0.002) { for (const o of [...ufo_.o, ufo_.s]) o.stop(); ufo_ = null; }
    },
    // bees. a lot of small motors that don't agree, and it goes up when they're mad. k is how loud, 0 turns it off
    bees(k, x, y) {
      if (!ac) return; if (!bees_) { if (k < 0.01) return; const g = ac.createGain(), b = ac.createBiquadFilter(), p = ac.createStereoPanner(), o = [186, 211, 229, 252].map(f => { const q = ac.createOscillator(), h = ac.createGain(); q.type = "sawtooth"; q.frequency.value = q.f = f; h.gain.value = 0.25; q.connect(h).connect(b); q.start(); return q; }); b.type = "bandpass"; b.frequency.value = 620; b.Q.value = 0.8; g.gain.value = 0; b.connect(g).connect(p).connect(fx); bees_ = { g, p, o }; }
      const t = now(), q = k < 0.01 ? { v: 0, p: 0 } : at(x, y, 20), w = U.uT.value; bees_.g.gain.setTargetAtTime(k * q.v * 0.2, t, 0.1); bees_.p.pan.setTargetAtTime(q.p, t, 0.1); bees_.o.forEach((o, i) => o.frequency.setTargetAtTime(o.f * (0.92 + k * 0.22) + 9 * Math.sin(w * (5.3 + i * 1.7) + i * 2), t, 0.04));
      if (k < 0.01 && bees_.g.gain.value < 0.002) { for (const o of bees_.o) o.stop(); bees_ = null; }
    },
    // one of them talking. clicks and a little wet warble
    grey(p) { if (limit("gy", 350)) return; play(p.x, p.y, 13, (o, t) => { const n = 3 + Math.random() * 5 | 0; for (let i = 0; i < n; i++) { const f = 700 + Math.random() * 900, d = t + i * (0.05 + Math.random() * 0.05); tone(o, d, 0.05, "sine", f, f * (Math.random() < 0.5 ? 1.7 : 0.6), 0.16); burst(o, d, 0.025, "bandpass", 2200 + f, 1500, 0.22, 5); } }); },
    get scanner() { return !!ac && !!STATIONS[cur] && !!STATIONS[cur].scan; },
    start, update, nextStation, get station() { return cur; }, get names() { return STATIONS.map(s => s.name); }, setVol(v) { SAVE.vol = v; if (ac) master.gain.setTargetAtTime(v, now(), 0.05); save(); }, get on() { return !!ac; },
    radio(i) { play_ = i; if (ac) music.gain.setTargetAtTime(i < 0 ? 0 : 0.36, now(), 0.25); }, pause(p) { if (!ac) return; p ? ac.suspend() : ac.resume(); if (tape && real() && on === play_) p ? tape.pause() : go(); },
  };

  // recorded voices, one or more pieces back to back, through a cheap radio (or a phone line). gives back how long it runs, 0 if it couldn't
  const heard = new Map(); let said = [], ask = 0;
  const load = u => { let p = heard.get(u); if (!p) { p = fetch(u, { signal: AbortSignal.timeout(6000) }).then(r => { if (!r.ok) throw new Error(u); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)); p.catch(() => heard.delete(u)); heard.set(u, p); if (heard.size > 60) heard.delete(heard.keys().next().value); } return p; };
  async function speak(urls, phone) {
    if (!ac) return 0; const me = ++ask; let l; try { l = await Promise.all(urls.map(load)); } catch (e) { return 0; } if (me !== ask) return 0;
    const hp = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), g = ac.createGain(); hp.type = "highpass"; hp.frequency.value = phone ? 420 : 260; lp.type = "lowpass"; lp.frequency.value = phone ? 3000 : 4600; g.gain.value = 0.95; hp.connect(lp).connect(g).connect(master);
    let t = now() + 0.1; const t0 = t; said = l.map(b => { const s = ac.createBufferSource(); s.buffer = b; s.connect(hp); s.start(t); t += b.duration + 0.05; return s; }); duck.gain.setTargetAtTime(0.3, now(), 0.08); duck.gain.setTargetAtTime(1, t, 0.3); return t - t0 + 0.1;
  }
  function quiet() { ask++; if (!said.length) return; for (const s of said) try { s.stop(); } catch (e) {} said = []; duck.gain.cancelScheduledValues(now()); duck.gain.setTargetAtTime(1, now(), 0.2); }

  // real motors: the same engine recorded holding still at a few speeds. they all run at once, and the closest two get faded together and sped up or slowed
  // down to match, so nothing gets stretched far enough to sound like a cartoon. idle and top are what it turns, in rpm
  // big is the same recordings turning slower, till there's a real v8. nothing's called two-a yet, so bikes and carts keep the made up motor
  const MOTORS = { four: { idle: 950, top: 7400, k: ["four-a", "four-b", "four-c"] }, big: { idle: 850, top: 5000, k: ["four-a", "four-b", "four-c"] }, two: { idle: 1500, top: 8200, k: ["two-a", "two-b", "two-c"] } };
  const PITCH = { quad: 0.72, sxs: 0.66, creek: 0.66, cart: 0.8, earlybird: 0.8, possum: 0.42, badidea: 1.25, scooter: 1.15, minibike: 0.8, van: 0.95, truck: 0.82, bus: 0.78, swat: 0.85, ambulance: 0.92, firetruck: 0.76, digger: 0.55, minidigger: 0.75, sports: 1.1, getter: 1.12, whale: 0.9, slab: 0.8, junebug: 0.88, jacked: 0.8, f409: 0.84 };      // same motor, bigger or smaller
  const motor = v => MOTORS[v.spec.bike || ["sxs", "cart", "creek", "earlybird"].includes(v.type) ? "two" : v.type === "muscle" || v.type === "cop" || v.spec.mass > 1.5 ? "big" : "four"];
  const ready = m => m.k.every(k => bank[k]);
  function layers(m, dst) { const l = m.k.map(k => ({ ...run(k, dst, 0), rpm: bank[k].rpm })); return { m, l, stop() { for (const q of l) q.s.stop(); } }; }
  // r is 0 at idle and 1 flat out
  function turn(y, r, t, dop = 1) {
    const { m, l } = y, R = m.idle * (m.top / m.idle) ** clamp(r, -0.1, 1.08); let i = 0; while (i < l.length - 2 && R > l[i + 1].rpm) i++; const a = l[i], b = l[i + 1], k = clamp(Math.log(R / a.rpm) / Math.log(b.rpm / a.rpm), 0, 1);
    l.forEach((q, j) => { q.g.gain.setTargetAtTime(j === i ? Math.cos(k * Math.PI / 2) : j === i + 1 ? Math.sin(k * Math.PI / 2) : 0, t, 0.03); q.s.playbackRate.setTargetAtTime(clamp(R / q.rpm, 0.33, 2.6) * dop, t, 0.03); });
  }
  function motorUp(v) {
    const g = ac.createGain(), lp = ac.createBiquadFilter(), sh = ac.createWaveShaper(), c = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * 2.6); } sh.curve = c; lp.type = "lowpass"; lp.frequency.value = 500; g.gain.value = 0;
    const m = motor(v), y = ready(m) ? layers(m, lp) : null, o = y ? [] : [["sawtooth", 1, 0.5], ["sawtooth", 0.5, 0.55], ["square", 0.252, 0.4], ["triangle", 2.01, 0.16]].map(([t, k, a]) => { const q = ac.createOscillator(), h = ac.createGain(); q.type = t; h.gain.value = a; q.connect(h).connect(sh); q.start(); q.k = k; return q; }); sh.connect(lp).connect(g).connect(fx); eng = { o, y, g, lp, v, gear: 0, rpm: 0.2 };
  }
  function engineOn(v) {
    if (!ac) return; if (eng) { if (eng.y) eng.y.stop(); for (const o of eng.o) o.stop(); eng = null; } motorUp(v);
    if (v.spec.bike) api.radio(-1); else if (cur < STATIONS.length) { api.radio(cur); if (typeof HUD !== "undefined") HUD.station(STATIONS[cur].name); }
  }
  // dirt bikes and quads, the four loudest. you hear these from a quarter mile off, way before you see one. close up it's all the high end, far away it's just the note
  let buzz = []; const HEAR = 460;
  function bikes() {
    const c = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * 3.4 + 0.5) - 0.46; }
    for (let i = 0; i < 4; i++) { const sh = ac.createWaveShaper(), body = ac.createBiquadFilter(), far = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(), n = ac.createBufferSource(), ng = ac.createGain(); sh.curve = c; body.type = "peaking"; body.gain.value = 11; body.Q.value = 1.1; far.type = "lowpass"; g.gain.value = 0; n.buffer = noiseBuf; n.loop = true; ng.gain.value = 0.12; n.connect(ng).connect(sh);
      const o = [["sawtooth", 1, 0.6], ["square", 0.5, 0.34], ["sawtooth", 2.01, 0.16]].map(([w, k, a]) => { const q = ac.createOscillator(), h = ac.createGain(); q.type = w; h.gain.value = a; q.connect(h).connect(sh); q.start(); q.k = k; return q; }); n.start(0, Math.random()); sh.connect(body).connect(far).connect(g).connect(p).connect(fx); const b = { o, body, far, g, p, v: null, r: 0.2, gear: 0 }; buzz.push(b); const M = MOTORS.two; when(M.k[0], () => when(M.k[1], () => when(M.k[2], () => { for (const q of o) q.stop(); n.stop(); body.disconnect(); b.y = layers(M, far); }))); }
  }
  // who gets a voice. whoever has one keeps it till they're gone or a lot quieter than somebody waiting, so it doesn't skip around
  // how low, how far up it goes, the same for the box it rattles in, how loud, and how far off you hear it
  const VOICE = { dirtbike: [62, 250, 620, 1500, 0.075, HEAR], quad: [38, 128, 240, 620, 0.085, HEAR], possum: [25, 78, 170, 430, 0.13, 330], badidea: [56, 390, 520, 2000, 0.085, 420], scooter: [70, 200, 700, 1300, 0.03, 110], minibike: [40, 130, 380, 800, 0.05, 170] };
  function hear(dt, t, set) {
    const l = []; for (const c of cars) if (c.spec.bike && c !== car && c.driver && !c.dead && !c.sinking) { const d = Math.hypot(c.x - car.x, c.y - car.y); if (d < VOICE[c.type][5]) l.push([d - (buzz.some(b => b.v === c) ? 15 : 0), c]); } l.sort((a, b) => a[0] - b[0]); const top = l.slice(0, buzz.length).map(q => q[1]);
    for (const b of buzz) if (b.v && !top.includes(b.v)) { b.v = null; set(b.g.gain, 0, 0.15); b.off = t + 0.4; }
    for (const c of top) if (!buzz.some(b => b.v === c)) { const b = buzz.find(b => !b.v && !(b.off > t)); if (b) { b.v = c; b.r = 0.2; b.gear = 0; } }
    for (const b of buzz) {
      const c = b.v; if (!c) continue; const [lo, up, box, rise, loud, reach] = VOICE[c.type], d = Math.hypot(c.x - car.x, c.y - car.y), s = Math.hypot(c.vx, c.vy), G = [0, 6, 10, 15, 21, 29, 60]; if (s > G[b.gear + 1] * 0.96 && b.gear < 5) { b.gear++; b.cut = 0.13; } else if (b.gear > 0 && s < G[b.gear] * 0.72) b.gear--; b.cut = Math.max(0, (b.cut || 0) - dt);
      const acc = c.accS || 0, gas = clamp(0.45 + acc * 0.2 + (c.pop > 0 ? 0.3 : 0), 0.08, 1), on = b.cut > 0 ? 0.15 : gas, want = s < 1.5 ? 0.13 + (c.rev > 0 ? 0.65 : 0) : 0.18 + 0.72 * clamp(s / G[b.gear + 1], 0, 1) + gas * 0.1; b.r += (want - b.r) * Math.min(1, dt * (want > b.r ? 8 : 6)); const flut = 1 + 0.025 * Math.sin(t * 31 + c.id) * (1 - gas) + 0.012 * Math.sin(t * 7.3 + c.id * 2);
      // coming at you it's higher, going away it's lower
      const dop = d > 3 ? clamp(1 - ((c.vx - (car.vx || 0)) * (c.x - car.x) + (c.vy - (car.vy || 0)) * (c.y - car.y)) / d / 343, 0.88, 1.14) : 1, f = (lo + b.r * up) * flut * dop, q = at(c.x, c.y), k = 1 / (1 + (d / 60) ** 1.1) * clamp((reach - d) / 90, 0, 1), night = 1 + 0.9 * U.uNight.value;
      if (b.y) turn(b.y, (b.r - 0.13) / 0.92 + (flut - 1), t, dop * (PITCH[c.type] || 1)); for (const o of b.o) set(o.frequency, f * o.k, 0.025); set(b.body.frequency, box + b.r * rise, 0.04); set(b.far.frequency, (340 + 5200 / (1 + (d / 85) ** 1.25)) * (0.55 + on * 0.45), 0.05); set(b.g.gain, k * (0.35 + 0.65 * on) * loud * (b.y ? 2.6 : 1) * night, 0.05); set(b.p.pan, q.p, 0.08);
    }
  }
  let thunderT = 8;
  function update(dt) {
    if (!ac || ac.state !== "running") return; const t = now(), set = (p, v, k = 0.06) => p.setTargetAtTime(v, t, k), S = GAME.S;
    let skid = 0, dirt = 0, wind = 0;
    if (eng && !eng.y && ready(motor(eng.v))) { const { v, rpm } = eng; eng.g.disconnect(); for (const o of eng.o) o.stop(); eng = null; motorUp(v); eng.rpm = rpm; }      // the recordings showed up after you were already driving
    if (eng) {
      const v = eng.v, gas = Math.abs(S.gas || 0), f = v.rpm || 0.16;
      const want = 0.04 + clamp(f, 0, 1.1) * 0.74 + gas * 0.14 + (v.slide > 0.3 && gas ? 0.2 : 0) + (v.roast || 0) * 0.1; eng.rpm += (want - eng.rpm) * Math.min(1, dt * 7); const big = v.spec.mass > 1.5 ? 0.72 : v.type === "sports" ? 1.4 : v.type === "muscle" ? 0.82 : v.type === "ratrod" ? 0.76 : v.type === "sxs" ? 1.12 : v.type === "cart" ? 1.45 : v.type === "dirtbike" ? 2.3 : v.type === "quad" ? 1.3 : v.type === "possum" ? 0.55 : v.type === "badidea" ? 2 : v.type === "creek" ? 1.12 : v.type === "earlybird" ? 1.5 : 1; for (const o of eng.o) set(o.frequency, (48 + eng.rpm * 190) * o.k * big, 0.03); if (eng.y) turn(eng.y, (eng.rpm - 0.15) / 0.85, t, PITCH[v.type] || 1); set(eng.lp.frequency, eng.y ? 900 + eng.rpm * 3500 + gas * 6000 : 260 + eng.rpm * 1500 + gas * 900); set(eng.g.gain, v.sinking ? 0 : (0.045 + eng.rpm * 0.06 + gas * 0.04) * (eng.y ? 2.6 : 1) * (v.spec.loud || 1));
      const spd = Math.hypot(v.vx, v.vy); skid = v.slide && v.road ? v.slide * Math.max(v.roast || 0, Math.min(1, spd / 9)) * (1 - env.wet * 0.6) : 0; dirt = !v.road && spd > 2 ? Math.min(1, spd / 14) : 0; wind = clamp((spd - 14) / 40, 0, 1);
    }
    wind = Math.max(wind, clamp((U.uWind.value - 1.4) / 2.5, 0, 0.4));
    for (const c of cars) if (c !== car && c.slide > 0.4 && (c.cop || c.away || c.roast > 0)) { const q = at(c.x, c.y, 16); skid = Math.max(skid, q.v * 0.6); }
    set(loops.skid.g.gain, skid * 0.2); set(loops.skid.b.frequency, 1200 + skid * 700); if (loops.skid.r) set(loops.skid.r.playbackRate, 0.86 + skid * 0.2); set(loops.dirt.g.gain, dirt * 0.5); set(loops.wind.g.gain, wind * 0.16); set(loops.rain.g.gain, env.rain * 0.13, 0.4); set(loops.city.g.gain, 0.2, 0.5); { let green = 0; for (let i = 0; i < 9; i++) green += 1 - WORLD.urbanAt(car.x + (i % 3 - 1) * 30, car.y + ((i / 3 | 0) - 1) * 30); const b = clamp(U.uNight.value - env.rain, 0, 1) * green / 9 * 0.011; for (const q of loops.bugs) { set(q.g.gain, b, 1.5); set(q.a.gain, b * 0.5, 1.5); } }
    const fires = cars.reduce((m, c) => c.burn || (c.dead && c.smolder > 14) ? Math.max(m, at(c.x, c.y).v) : m, 0); set(loops.fire.g.gain, fires * 0.3);
    const h = GAME.heli, hv = h ? at(h.x, h.y, 40).v : 0; set(loops.heli.g.gain, hv * 0.55); set(loops.heliL.gain, hv * 0.5);
    const near = cars.filter(c => c.siren && !c.hush && !c.dead).map(c => [Math.hypot(c.x - car.x, c.y - car.y), c]).sort((a, b) => a[0] - b[0]);
    sirens.forEach((s, i) => { const c = near[i] && near[i][1]; if (!c) return set(s.g.gain, 0, 0.2); const q = at(c.x, c.y, 34), yelp = near[i][0] < 45, w = yelp ? (Math.sin(t * 19 + i) + 1) / 2 : (Math.sin(t * 1.5 + i * 2) + 1) / 2, f = 620 + w * 780; if (s.far) { set(s.far.g.gain, yelp ? 0 : 5, 0.2); set(s.near.g.gain, yelp ? 5 : 0, 0.2); for (const w of [s.far, s.near]) set(w.s.playbackRate, 1 + i * 0.03); } s.o.frequency.setTargetAtTime(f, t, 0.02); s.o2.frequency.setTargetAtTime(f * 1.005, t, 0.02); set(s.g.gain, Math.min(q.v, 0.75) * 0.085); set(s.p.pan, q.p); });
    hear(dt, t, set);
    if ((env.thunder ?? env.rain > 0.6) && (thunderT -= dt) < 0) { thunderT = 7 + Math.random() * 16; env.flash = 1; setTimeout(() => { env.flash = 0.6; }, 110); api.thunder(0.4 + Math.random() * 1.6); }
    band();
  }

  // ---------------------------------------------------------------- radio
  const mt = n => 440 * Math.pow(2, (n - 69) / 12); let cur = 0, play_ = -1, step = 0, nextT = 0, songSeed = 1;
  const kick = (t, v = 1) => { tone(music, t, 0.3, "sine", 145, 38, 0.95 * v); burst(music, t, 0.02, "highpass", 2000, 2000, 0.16 * v); }, snare = (t, v = 1) => { burst(music, t, 0.19, "bandpass", 2000, 1200, 0.62 * v, 0.6); tone(music, t, 0.1, "triangle", 215, 130, 0.35 * v); }, hat = (t, v = 1, d = 0.045) => burst(music, t, d, "highpass", 8200, 8200, 0.2 * v);
  function voice(t, f, dur, type, vol, cut, det = 0, att = 0.01) { const g = ac.createGain(), l = ac.createBiquadFilter(); l.type = "lowpass"; l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.4), t + dur); l.Q.value = 2; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.setValueAtTime(vol * 0.8, t + dur * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + dur); l.connect(g).connect(music); for (const d of det ? [-det, det] : [0]) { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = d; o.connect(l); o.start(t); o.stop(t + dur + 0.03); } }
  const rs = n => { const x = Math.sin(n * 127.1 + songSeed * 311.7) * 43758.5453; return x - Math.floor(x); };      // repeatable "random" so riffs repeat
  // songs are the real ones, in web/sounds/radio (credits in CREDITS.md). play() is the made up one, for when a song won't load
  // songs from local bands: { file, title, by }. tools/sounds/song.py makes the file and the line. nobody's on here till everybody on the song said yes in
  // writing, README has how. while it's empty the station isn't on the dial
  const LOCALS = [
  ];
  const STATIONS = [
    { name: "k-gator 94.1  ·  swamp pop", songs: ["river-valley", "whiskey", "bama"], bpm: 148, play(s, t, q) {
      const bar = s >> 4, c = [0, 0, 5, 5, 0, 0, 7, 7, 5, 5, 0, 0, 7, 7, 0, 7][bar % 16], k = s % 16, root = 43 + c; if (k % 8 === 0) kick(t); if (k % 8 === 4) snare(t, 0.7); hat(t, k % 4 === 2 ? 1 : 0.4); if (k % 4 === 3) burst(music, t, 0.05, "bandpass", 4200, 4200, 0.16, 3);
      if (k % 4 === 0) voice(t, mt(root - 12 + [0, 7, 4, 7][k / 4]), q * 3.4, "triangle", 0.42, 900); if (k % 8 === 2 || k % 8 === 6) for (const n of [12, 16, 19]) voice(t, mt(root + n), q * 1.7, "square", 0.05, 2600, 9);
      if (bar % 4 < 3 && rs((s % 64) + (bar >> 3) * 7) < 0.62 && k % 2 === 0) { const sc = [0, 2, 4, 7, 9, 12, 14, 16]; voice(t, mt(root + 24 + sc[rs(s % 64 + 9) * 8 | 0]), q * (rs(s) < 0.3 ? 3.6 : 1.8), "sawtooth", 0.07, 3400, 12, 0.02); } } },
    { name: "slab 97.9  ·  slow, loud and banging", songs: ["lewis", "slow-jam", "griphop"], bpm: 66, play(s, t, q) {
      const bar = s >> 4, k = s % 16, c = [0, 0, -4, -2][bar % 4], root = 36 + c; if ([0, 6, 10].includes(k) || (bar % 4 === 3 && k === 13)) { kick(t, 1.1); tone(music, t, q * 5, "sine", mt(root) * 1.6, mt(root), 0.75, 0.008); } if (k === 4 || k === 12) { snare(t, 1); burst(music, t + 0.012, 0.13, "bandpass", 1500, 1500, 0.36, 1); } if (k % 2 === 0) hat(t, 0.6); if (rs(bar % 4) < 0.6 && k > 12) { hat(t, 0.5); hat(t + q / 3, 0.4); hat(t + q * 2 / 3, 0.4); } if (k === 14 && bar % 2) hat(t, 0.9, 0.3);
      if (k === 0) for (const n of [24, 27, 31, 34]) voice(t, mt(root + n), q * 15, "sawtooth", 0.03, 700, 14, 0.4); const m = [0, -1, 7, -1, 3, -1, -1, 10, -1, 7, -1, 3, -1, 2, -1, -1][k]; if (m >= 0 && bar % 8 < 6) voice(t, mt(root + 36 + m), q * 2.6, "triangle", 0.15, 2400, 5); } },
    { name: "neon refinery 102.5  ·  night drive", songs: ["newer-wave", "laser", "voltaic"], bpm: 104, play(s, t, q) {
      const bar = s >> 4, k = s % 16, c = [0, -4, 3, -2][(bar >> 1) % 4], root = 45 + c; if (k % 4 === 0 && bar % 16 > 1) kick(t); if (k % 8 === 4 && bar % 16 > 1) { snare(t, 0.9); burst(music, t, 0.4, "bandpass", 1800, 900, 0.16, 0.5); } if (k % 2 === 0) hat(t, k % 4 === 2 ? 0.9 : 0.4); voice(t, mt(root - 12 + (k % 4 === 3 ? 12 : 0)), q * 0.9, "sawtooth", 0.2, 620 + Math.sin(s / 40) * 260);
      const mi = [0, 3, 7, 12, 15, 12, 7, 3], ma = [0, 4, 7, 12, 16, 12, 7, 4]; voice(t, mt(root + 24 + (c === 0 || c === 3 && false ? mi : ma)[k % 8]), q * 1.3, "square", 0.045, 1500 + 900 * Math.sin(s / 64), 6); if (k === 0 && bar % 2 === 0) for (const n of c === 0 ? [12, 15, 19] : [12, 16, 19]) voice(t, mt(root + n), q * 31, "sawtooth", 0.034, 1300, 16, 0.5);
      if (bar % 16 > 7 && k % 4 === 0 && rs(s % 128 + 3) < 0.7) voice(t, mt(69 + [0, 3, 5, 7, 10, 12][rs(s % 128) * 6 | 0]), q * 3.6, "sawtooth", 0.08, 2800, 10, 0.03); } },
    { name: "boomont 911 scanner  ·  monica's shift", bpm: 60, scan: 1, play(s, t, q) { if (s % 8 === 0) burst(music, t, q * 8, "bandpass", 1900, 1700, 0.006, 0.7); } },
  ];
  // saved as 5, because 4's been "radio off" in everybody's save since before this was here
  const local = LOCALS.length ? STATIONS.push({ name: "the carport 88.1  ·  nobody but locals", songs: LOCALS.map(l => l.file), who: LOCALS, bpm: 60, play() {} }) - 1 : -1; cur = SAVE.radio === 5 && local > 0 ? local : (SAVE.radio ?? 3) > 3 ? STATIONS.length : Math.max(0, SAVE.radio ?? 3);
  // a song streams off one audio tag instead of loading whole, because three minutes of music is 60 mb once it's unpacked. a station keeps your place while
  // you're out of the car or on another one
  let tape = null, tapeG = null, on = -1, told = -1; const spot = STATIONS.map(s => ({ n: s.songs ? Math.random() * s.songs.length | 0 : 0, t: 0, bad: 0 }));
  function tune(i) {
    if (i === on) return; if (tape && on >= 0 && STATIONS[on].songs) { spot[on].t = tape.currentTime || 0; tape.pause(); } on = i; if (i < 0 || !STATIONS[i].songs || spot[i].bad > 2) return;
    put();
  }
  // made when you press start, because an iphone only lets a tag play if it got played once from a tap. so it plays a blip of nothing first
  function deck() {
    tape = new Audio(); tape.crossOrigin = "anonymous"; tapeG = ac.createGain(); tapeG.gain.value = 1.5; ac.createMediaElementSource(tape).connect(tapeG).connect(music); tape.src = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA=="; go();
    tape.onended = () => { if (on >= 0) { spot[on].n++; spot[on].t = 0; put(); } }; tape.onplaying = () => { if (on < 0) return; const p = spot[on], s = STATIONS[on], l = s.who; p.bad = 0; if (l && told !== p.n && typeof HUD !== "undefined") { told = p.n; const n = `${l[p.n % l.length].title}  ·  ${l[p.n % l.length].by}`; HUD.station(n); if (touch.on) HUD.toast(n, 3); } };
    tape.onerror = () => { if (on < 0) return; const p = spot[on]; p.n++; p.t = 0; if (++p.bad <= 2) put(); };
  }
  function put() { const p = spot[on], l = STATIONS[on].songs; if (!l) return; tape.src = `sounds/radio/${l[p.n % l.length]}.mp3`; if (p.t) tape.currentTime = p.t; go(); }
  function go() { const q = tape.play(); if (q) q.catch(() => {}); }
  const real = () => play_ >= 0 && STATIONS[play_].songs && spot[play_].bad <= 2;
  function band() { tune(play_); if (play_ < 0 || real()) return; const s = STATIONS[play_], q = 60 / s.bpm / 4; if (nextT < now()) nextT = now() + 0.05; while (nextT < now() + 0.22) { s.play(step, nextT + (step % 2 ? q * 0.08 : 0), q); step++; nextT += q; } }
  function nextStation() { cur = (cur + 1) % (STATIONS.length + 1); told = -1; SAVE.radio = cur === local ? 5 : cur === STATIONS.length ? 4 : cur; save(); step = 0; songSeed = Math.random() * 90 | 0; const off = cur === STATIONS.length; api.radio(off || !eng || eng.v.spec.bike ? -1 : cur); api.tick(); if (touch.on) HUD.toast(off ? "radio off" : STATIONS[cur].name, 1.8); HUD.station(off ? "radio off" : STATIONS[cur].name); }
  return api;
})();
