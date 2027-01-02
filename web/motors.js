// what's under each hood, and how it gets played. the recordings are web/sounds/motors, made by tools/sounds/engines.py: every engine steady at a few speeds, on the gas and
// off it, one pull from idle to the redline, and one coast back down. speeding up plays the pull, slowing down plays the coast, holding still plays the steady ones.
// all of it's lined up to the same spot in the engine's cycle, so going from one to another doesn't stutter or phase. README "engines"
"use strict";
const MOTORS = (() => {
  // which engine, how much faster or slower than recorded, how long a shift takes. no shift: it's on a belt, so it doesn't have gears
  const UNDER = {
    ratrod: ["rat", 1, 0.2], muscle: ["blower", 1, 0.24], cop: ["cop", 1, 0.24], whale: ["whale", 1, 0.22], slab: ["slab", 1, 0.4], pickup: ["pickup", 1, 0.32], lifted: ["pickup", 0.9, 0.34],
    sports: ["exotic", 1, 0.1], getter: ["getter", 1, 0.12], dreamsicle: ["dream", 1, 0.13], heeler: ["heeler", 1, 0.26], suv: ["six", 0.96, 0.32], van: ["six", 0.88, 0.36],
    sedan: ["sedan", 1, 0.3], taxi: ["sedan", 0.94, 0.34], compact: ["hatch", 1, 0.26], tantrum: ["tantrum", 1, 0.3], junebug: ["junebug", 1, 0.38],
    jacked: ["diesel", 0.92, 0.4], f409: ["diesel", 1, 0.4], ambulance: ["diesel", 1.06, 0.36], swat: ["diesel", 0.96, 0.4], stepvan: ["van", 1, 0.38], yourex: ["van", 0.94, 0.38],
    truck: ["semi", 1.1, 0.5], hauler: ["semi", 0.88, 0.5], bus: ["semi", 1.04, 0.5], firetruck: ["semi", 0.94, 0.5], bucket: ["diesel", 0.9, 0.42], digger: ["semi", 0.98, 0], minidigger: ["van", 0.8, 0],
    sxs: ["twin", 1, 0.2], creek: ["twin", 0.94, 0.22], dirtbike: ["dirt", 1, 0.12], quad: ["quad", 1, 0.15], possum: ["possum", 1, 0.26], badidea: ["badidea", 1, 0.09],
    scooter: ["scooter", 1, 0], minibike: ["mower", 1.08, 0], cart: ["mower", 1, 0], earlybird: ["mower", 0.9, 0],
  };
  const of = type => UNDER[type] || UNDER.sedan;

  // they come in one at a time, when something with that engine shows up. an engine's about 4 mb unpacked, so the ones nobody's used in a while go away
  const KEEP = 6, got = new Map(), bad = {}; let book = null;
  function fetchBook() { return book || (book = fetch("sounds/motors.json", { signal: AbortSignal.timeout(9000) }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { book = null; throw e; })); }
  // the engine if it's here. if it isn't, this sends for it and says null
  function get(ac, name) {
    const e = got.get(name); if (e) { got.delete(name); got.set(name, e); return e.buf ? e : null; } if (bad[name] > performance.now()) return null;
    const q = {}; got.set(name, q); (async () => { const all = await fetchBook(), r = await fetch(`sounds/motors/${name}.mp3`, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(r.status); const buf = await ac.decodeAudioData(await r.arrayBuffer()); Object.assign(q, all[name], { buf }); for (const [k, v] of got) { if (got.size <= KEEP) break; if (v.buf && v !== q && !v.used) got.delete(k); } })().catch(() => { got.delete(name); bad[name] = performance.now() + 15000; });
    return null;
  }

  const AHEAD = 0.05, FADE = 0.06, near = x => x - Math.round(x), mix = x => x ** 0.7;      // two recordings of the same thing half and half come out a little quiet, so half counts as a bit more than half
  // one engine running. everything's planned a hair ahead on the sound card's own clock, in straight lines, so we know to the sample where every recording is without asking
  class Motor {
    constructor(ac, e, dst, pitch = 1) { this.ac = ac; this.e = e; this.pitch = pitch; this.out = ac.createGain(); this.out.connect(dst); this.on = e.l.filter(q => q[3]); this.off = e.l.filter(q => !q[3]); this.h = []; this.t = 0; this.R = e.idle; this.turn = 0; this.gas = this.pull = this.fall = 0; this.trend = 0; this.lifted = 9; e.used = (e.used || 0) + 1; }
    // starts a recording at the spot that matches where the engine is right now. at is seconds into it
    head(k, q, at, t) {
      const s = this.ac.createBufferSource(), g = this.ac.createGain(), loop = k === "loop"; s.buffer = this.e.buf; if (loop) { s.loop = true; s.loopStart = q[0]; s.loopEnd = q[0] + q[1]; } g.gain.setValueAtTime(0, t); s.connect(g).connect(this.out);
      const h = { k, q, s, g, at, w: 0, want: 0, born: t }; h.r = this.rate(h, this.R); s.playbackRate.setValueAtTime(h.r, t); s.start(t, q[0] + at); this.h.push(h); return h;
    }
    speed(h, at) { return h.k === "loop" ? h.q[2] : h.q[2] + (h.q[3] - h.q[2]) * Math.min(1, Math.max(0, at / h.q[1])); }
    rate(h, R) { return R / this.speed(h, h.at); }
    laps(q, at) { return (q[2] * at + (q[3] - q[2]) * at * at / (2 * q[1])) / 120; }      // how many times the engine's been around by then, in the pull or the coast
    // where in the pull it's turning this fast, nudged to the same spot in the cycle
    find(q, R) {
      const b = (q[3] - q[2]) / (2 * q[1]), lo = Math.min(q[2], q[3]), hi = Math.max(q[2], q[3]), L = this.laps(q, (Math.min(hi, Math.max(lo, R)) - q[2]) / (2 * b)), spot = n => (Math.sqrt(Math.max(0, q[2] * q[2] + 480 * b * n)) - q[2]) / (2 * b);
      let n = L - near(L - this.turn); while (n < 0) n++; while (spot(n) > q[1] - 0.08) n--; return spot(n);
    }
    // R is how fast it's turning, gas is 0 to 1. call it every frame
    step(R, gas, quiet) {
      const now = this.ac.currentTime; R = Math.max(this.e.idle * 0.6, R) * this.pitch;
      if (this.t < now + 0.004) {      // just started, or the game hitched. whatever was playing kept going at the speed it was at
        const t = now + 0.012; if (this.t) { const d = t - this.t; this.turn += this.R / 120 * d; for (const h of this.h) { h.at += h.r * d; h.s.playbackRate.setValueAtTime(h.r, t); h.g.gain.setValueAtTime(h.w, t); } } else this.R = R; this.t = t;
      }
      const t0 = this.t, t1 = Math.max(now + AHEAD, t0 + 0.004), dt = t1 - t0, R0 = this.R; if (t0 > now + AHEAD - 0.004) return;
      const ease = (a, b, s) => a + Math.max(-dt / s, Math.min(dt / s, b - a)), run = Math.log(R / R0) / dt; this.trend += (run - this.trend) * Math.min(1, dt / 0.09);
      this.gas = ease(this.gas, gas, 0.09); const { up, down, idle, top } = this.e, room = (q, R) => R > Math.min(q[2], q[3]) * 1.04 && R < Math.max(q[2], q[3]) * 0.97;
      this.pull = ease(this.pull, this.trend > (this.pull > 0.5 ? 0.08 : 0.15) && gas > 0.35 && room(up, R) ? 1 : 0, 0.1); this.fall = ease(this.fall, this.trend < (this.fall > 0.5 ? -0.08 : -0.15) && gas < 0.2 && room(down, R) ? 1 : 0, 0.1);
      for (const h of this.h) h.want = 0; const steady = Math.max(0, 1 - this.pull - this.fall), sum = this.pull + this.fall > 1 ? this.pull + this.fall : 1;
      // steady: the two closest, on and off the gas
      for (const [l, w] of [[this.on, this.gas], [this.off, 1 - this.gas]]) { let i = 0; while (i < l.length - 2 && R > l[i + 1][2]) i++; const k = Math.min(1, Math.max(0, Math.log(R / l[i][2]) / Math.log(l[i + 1][2] / l[i][2]))); for (const [q, v] of [[l[i], 1 - k], [l[i + 1], k]]) if (v * w * steady > 0.002) { let h = this.h.find(h => h.q === q); if (!h) { const lap = 120 / q[2], n = Math.round(q[1] / lap); h = this.head("loop", q, ((this.turn % n) + n) % n * lap, t0); } h.want = mix(v) * mix(w) * mix(steady); } }
      // moving: the pull or the coast, from wherever matches. it plays at its own speed as long as that's close. when the car's quicker or slower than the recording, a second one takes over from the right spot
      for (const [k, q, w] of [["up", up, this.pull / sum], ["down", down, this.fall / sum]]) {
        if (w < 0.002) continue; let h = this.h.find(h => h.k === k && !h.done); const r = h && R / this.speed(h, h.at);
        if (!h || (r < 0.91 || r > 1.1 || h.at > q[1] - 0.12) && t0 - h.born > FADE) { if (h) h.done = 1; h = this.head(k, q, this.find(q, R0), t0); }
        if (h) h.want = mix(w);
      }
      this.turn += (R0 + R) / 240 * dt;
      for (const h of this.h) {
        let r = h.r; for (let i = 0; i < 3; i++) r = R / this.speed(h, h.at + (h.r + r) / 2 * dt); h.at += (h.r + r) / 2 * dt; h.r = r; h.s.playbackRate.linearRampToValueAtTime(r, t1);
        h.w = ease(h.w, h.want, FADE); h.g.gain.linearRampToValueAtTime(h.w, t1); h.idle = h.w || h.want ? 0 : (h.idle || 0) + dt;
      }
      this.h = this.h.filter(h => { if (h.idle < 0.25 && !(h.done && !h.w && h.idle)) return true; h.s.stop(t1); return false; }); this.R = R; this.t = t1;
      // let off up high and it pops
      if (gas > 0.7) { this.lifted = 0; } else if (gas < 0.25 && this.lifted < 9) { if (this.e.lift && R > top * 0.5 * this.pitch && !quiet) this.pop(t1, 0.5 * Math.min(1, R / top / this.pitch)); this.lifted = 9; }
    }
    pop(t, v) { const s = this.ac.createBufferSource(), g = this.ac.createGain(); s.buffer = this.e.buf; s.playbackRate.value = (0.92 + Math.random() * 0.16) * this.pitch; g.gain.value = v; s.connect(g).connect(this.out); s.start(t, this.e.lift[0], this.e.lift[1]); }
    // turning the key. go() says true once it's over, or once it's caught and you're on the gas, and then step() takes it from there
    start() { const t = this.ac.currentTime + 0.02, s = this.ac.createBufferSource(), g = this.ac.createGain(), [at, long, catches] = this.e.start; s.buffer = this.e.buf; s.playbackRate.value = this.pitch; s.connect(g).connect(this.out); s.start(t, at, long); this.key = { s, g, t, end: t + (long - 0.15) / this.pitch, on: t + (catches + 0.12) / this.pitch }; }
    go(gas) { const k = this.key, t = this.ac.currentTime; if (!k) return true; if (t < k.end && !(gas > 0.1 && t > k.on)) return false; this.key = null; if (t < k.end) { k.g.gain.setValueAtTime(1, t); k.g.gain.linearRampToValueAtTime(0, t + 0.15); k.s.stop(t + 0.16); } return true; }
    stop() { if (this.key) this.key.s.stop(); for (const h of this.h) h.s.stop(); this.h = []; this.out.disconnect(); this.e.used--; }
  }
  // the gearbox. the game says what gear it's in and how far up that gear it is (f, 0.16 to 1), this turns that into what you'd hear: the gas comes off, the revs fall to
  // where the next gear picks up, and it pulls again. going down a gear it gets a blip. gives back how fast the engine's turning, 0 at idle and 1 at the redline
  const TALL = [37, 50, 65, 80];
  class Box {
    constructor(type) { this.shift = of(type)[2]; this.r = 0; this.gear = -1; this.cut = this.blip = this.gas = this.over = 0; this.clunk = false; }
    tick(dt, f, gear, gas, belt) {
      this.clunk = false; if (!this.shift) { const to = Math.min(1, belt * 0.7 + gas * 0.3); this.r += (to - this.r) * (1 - Math.exp(-dt * (to > this.r ? 3.5 : 2.5))); this.gas = gas; return this.r; }
      // the game's last gear goes from 37 all the way to 80 (m/s), which is a long time to hear one note. to your ears it's three
      if (gear === 5) { const s = Math.max(0, (f - 0.16) / 0.84) * 80; while (this.over < 2 && s > TALL[this.over + 1] * (0.8 + 0.18 * gas)) this.over++; while (this.over && s < TALL[this.over] * (0.72 + 0.12 * gas)) this.over--; f = 0.16 + 0.84 * s / TALL[this.over + 1]; gear += this.over; } else this.over = 0;
      if (gear !== this.gear) { if (this.gear >= 0) { if (gear > this.gear) { this.cut = this.shift; this.blip = 0; } else if (gas < 0.3 && gear > 0) this.blip = 0.16; } this.gear = gear; }
      const was = this.cut; this.cut = Math.max(0, was - dt); this.blip = Math.max(0, this.blip - dt); if (was && !this.cut) this.clunk = true;
      const to = Math.min(1.02, Math.max(0, (f - 0.16) / 0.84)); this.r += (to - this.r) * (1 - Math.exp(-dt * (this.cut ? 2.6 / this.shift : this.blip ? 16 : 11))); this.gas = this.cut ? 0 : this.blip ? 0.75 : gas; return this.r;
    }
    rpm(e) { return e.idle + (e.top * 0.985 - e.idle) * Math.max(0, this.r) ** 1.15; }
  }
  return { of, get, Motor, Box, UNDER };
})();
