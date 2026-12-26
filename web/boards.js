// the message boards over the interstate, the orange light kind. somebody at the state thinks they're funny. RHYMES is what they say, three lines each,
// 16 letters at most. the spots come off the map when the game starts: never on the loop, the stack or a bridge, and never close to one of the green signs (gantry.js).
// every light's a little square, so there's no picture to load. corky posts about them (corky.js).
"use strict";
const BOARDS = (() => {
  const RHYMES = [
    ["use your blinker", "don't be", "a stinker"], ["buckle up tight", "or you'll", "take flight"], ["slow down bubba", "you only got", "so much rubber"], ["eyes on the road", "not on", "that toad"], ["riding my tail", "won't beat", "the mail"],
    ["phone in lap", "car in", "the gap"], ["merge like a pal", "you too", "big al"], ["cones ahead", "should've stayed", "in bed"], ["drive like nana", "not like", "a banana"], ["too much queso?", "drive slow", "just say so"],
    ["let them in", "it's not", "a win"], ["speeding ticket?", "tell it", "to a cricket"], ["both hands", "on the wheel", "y'all for real"], ["gator in the lane", "he also", "can't explain"], ["this sign rhymes", "most", "of the times"], ["got a flat?", "we", "don't do that"],
  ].filter(l => l.every(t => t.length <= 16));
  // five wide, seven tall, a row at a time
  const FONT = { a: "0e11111f111111", b: "1e11111e11111e", c: "0e11101010110e", d: "1e11111111111e", e: "1f10101e10101f", f: "1f10101e101010", g: "0e11101711110f", h: "1111111f111111", i: "0e04040404040e", j: "0702020202120c", k: "11121418141211", l: "1010101010101f", m: "111b1515111111", n: "11191513111111", o: "0e11111111110e", p: "1e11111e101010", q: "0e11111115120d", r: "1e11111e141211", s: "0f10100e01011e", t: "1f040404040404", u: "1111111111110e", v: "11111111110a04", w: "1111111515150a", x: "11110a040a1111", y: "1111110a040404", z: "1f01020408101f", "'": "0c040800000000", ".": "00000000000c0c", ",": "00000000000c08", "?": "0e110102040004", "4": "02060a121f0202", "0": "0e11131519110e", "9": "0e11110f01020c" };
  const SEE = 750, ROAD = 15.6, DOT = 0.235, UP = 6.4, OVER = 3.5, EVERY = 1150, BLACK = [0.012, 0.012, 0.013], STEEL = [0.36, 0.37, 0.38], OFF = [0.03, 0.024, 0.02], LIT = [1, 0.3, 0.03];
  let list = [], scene = null, mat = null, last = null, said = "", fresh = 0;
  function build(s) {
    const pos = [], nor = [], col = [], ind = [], c = Math.cos(s.a), n = Math.sin(s.a);      // x is to the right of the way you're headed, z is back toward you
    const quad = (p, N, k) => { const i = pos.length / 3; for (const [x, y, z] of p) pos.push(s.x - n * x - c * z, s.z + y, s.y + c * x - n * z); for (let j = 0; j < 4; j++) { nor.push(-n * N[0] - c * N[2], N[1], c * N[0] - n * N[2]); col.push(...k); } ind.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const box = (a, b, d, e, z0, z1, k) => { quad([[a, d, z1], [b, d, z1], [b, e, z1], [a, e, z1]], [0, 0, 1], k); quad([[b, d, z0], [a, d, z0], [a, e, z0], [b, e, z0]], [0, 0, -1], k); quad([[a, e, z1], [b, e, z1], [b, e, z0], [a, e, z0]], [0, 1, 0], k); quad([[a, d, z0], [b, d, z0], [b, d, z1], [a, d, z1]], [0, -1, 0], k); quad([[a, d, z0], [a, d, z1], [a, e, z1], [a, e, z0]], [-1, 0, 0], k); quad([[b, d, z1], [b, d, z0], [b, e, z0], [b, e, z1]], [1, 0, 0], k); };
    const half = (Math.max(...s.say.map(t => t.length)) * 6 + 5) * DOT / 2, H = 31 * DOT, post = ROAD / 2 + 1.1; box(OVER - half, OVER + half, UP, UP + H, -0.7, 0, BLACK); for (const e of [-1, 1]) { box(OVER - half - 0.12, OVER + half + 0.12, UP + (e > 0 ? H : -0.12), UP + (e > 0 ? H + 0.12 : 0), -0.72, 0.1, STEEL); box(OVER + e * (half - 0.9) - 0.3, OVER + e * (half - 0.9) + 0.3, UP + H + 0.12, UP + H + 0.8, -0.6, -0.1, BLACK); }
    box(post - 0.45, post + 0.45, -1.2, UP + H * 0.75, -1.8, -0.9, STEEL); for (const y of [0.25, 0.7]) box(OVER - half + 1, Math.max(post + 0.4, OVER + half - 1), UP + H * y - 0.2, UP + H * y + 0.2, -1.4, -0.7, STEEL);      // one leg, off to the right
    s.say.forEach((t, j) => { let x = OVER - (t.length * 6 - 1) * DOT / 2; const y = UP + H - (2.5 + j * 9.4) * DOT; for (const k of t) { const f = FONT[k]; if (f) for (let r = 0; r < 7; r++) { const row = parseInt(f.slice(r * 2, r * 2 + 2), 16); for (let i = 0; i < 5; i++) if (row >> 4 - i & 1) { const X = x + i * DOT, Y = y - r * DOT, w = DOT * 0.41; quad([[X - w, Y - w, 0.04], [X + w, Y - w, 0.04], [X + w, Y + w, 0.04], [X - w, Y + w, 0.04]], [0, 0, 1], LIT); } } x += 6 * DOT; } });
    const g = new THREE.BufferGeometry(); for (const [k, a] of [["position", pos], ["normal", nor], ["color", col]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); g.setIndex(ind); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.receiveShadow = true; scene.add(m); return m;
  }
  function plan() {
    const out = [], spots = []; for (const r of MAP.roads) { if (r.c !== 0 || r.b || r.x || !r.o || MAP.names[r.n] === "Loop 409") continue; for (let i = 0; i + 3 < r.p.length; i += 2) { const [x, y, X, Y] = r.p.slice(i, i + 4), L = Math.hypot(X - x, Y - y); for (let d = Math.min(20, L / 2); d < L; d += 40) spots.push({ x: lerp(x, X, d / L), y: lerp(y, Y, d / L), a: Math.atan2(Y - y, X - x), r }); } }
    for (const q of spots) {
      const far = (l, d) => l.every(s => Math.hypot(s.x - q.x, s.y - q.y) > d || Math.cos(s.a - q.a) < 0), c = Math.cos(q.a), n = Math.sin(q.a); if (!far(out, EVERY) || out.some(s => Math.hypot(s.x - q.x, s.y - q.y) < 200) || GANTRY.list.some(s => Math.hypot(s.x - q.x, s.y - q.y) < 260)) continue; const z = GANTRY.top(q);
      if ([-40, 0, 40, 80].some(d => groundAt(q.x - c * d, q.y - n * d, 40).z > z + 3)) continue; const px = q.x - n * (ROAD / 2 + 1.1) - c * 1.3, py = q.y + c * (ROAD / 2 + 1.1) - n * 1.3; if (buildingAt(px, py) || MAP.roads.length && onRoad(px, py, q.r)) continue;      // nothing in front of it, and its leg's not in anybody's way
      out.push({ x: q.x, y: q.y, a: q.a, z, say: RHYMES[out.length % RHYMES.length] });
    }
    return out;
  }
  const onRoad = (x, y, r) => query(x, y, x, y, "segs").some(s => { if (s.r === r) return false; const t = segT(x, y, s.ax, s.ay, s.bx, s.by); return Math.hypot(lerp(s.ax, s.bx, t) - x, lerp(s.ay, s.by, t) - y) < (s.r.w || 8) / 2 + 0.6; });
  function init(sc) {
    scene = sc; mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), { fade: 1, gantry: 1 }); const was = mat.onBeforeCompile;
    mat.onBeforeCompile = s => { was(s); s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nif (vColor.r > .9) totalEmissiveRadiance += vColor * mix(1.5, 1.9, uNight);"); }; list = plan();
  }
  function draw(x, y) { if (!scene) return; for (const s of list) { const on = Math.abs(s.x - x) < SEE && Math.abs(s.y - y) < SEE; if (on && !s.m) s.m = build(s); if (s.m) s.m.visible = on; } }
  // you went under one. on the feeder down below doesn't count
  let t = 0; hooks.step.push(dt => {
    if ((t -= dt) > 0) return; t = 0.2; for (const s of list) { const dx = car.x - s.x, dy = car.y - s.y; if (Math.abs(dx) > 40 || Math.abs(dy) > 40) continue; const c = Math.cos(s.a), n = Math.sin(s.a), on = dx * c + dy * n; if (s === last || on < 0 || on > 25 || Math.abs(dy * c - dx * n) > ROAD / 2 || Math.abs((car.z || 0) - s.z) > 3 || car.vx * c + car.vy * n < 5) continue; last = s; said = (s.say[0] + (/[?]$/.test(s.say[0]) ? " " : ", ") + s.say[1] + " " + s.say[2]); fresh = 1; }
    if (last && Math.hypot(car.x - last.x, car.y - last.y) > 400) last = null;
  });
  return { init, draw, RHYMES, FONT, get list() { return list; }, get said() { return said; }, get fresh() { return fresh; }, set fresh(v) { fresh = v; } };
})();
