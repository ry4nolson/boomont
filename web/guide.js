// the gps on the road itself. hud.js picks the route, this lays it down in the lane you should be in and floats the next turn over it.
// the whole line gets built once per route. driving along it only moves a window over it, so a frame costs next to nothing.
// it never touches the route, so anything can change how that gets picked
"use strict";
const GUIDE = (() => {
  const WIDE = 1.15, GLOW = 2.4, ORANGE = "#ff8a1f", STEP = 2, SOFT = 5, UP = 0.21;       // half the width, how far out the glow gets (times that), the color of the sign, meters between points, how round the corners are, how far off the pavement (tires sit at 0.12)
  const SEE = [230, 175], CALL = 260;                     // how far ahead it's drawn, from up top and from down low. how far out a turn gets called, more if you're flying
  let from = null, P = null, mesh, geo, mat, tag, arrow, words, s0 = 0, lost = 0, said = "", spin = "", turned = 0;
  const MAX = 5000, at = (l, i) => l[clamp(i, 0, l.length - 1)];

  // ---------------------------------------------------------------- the route, as pieces of real road
  // which road runs between two points of the route. d is which way we're going on it
  function between(a, b) {
    const J = NPC.junction, k = b[0] + "," + b[1]; let best = null;
    for (const { r, i } of J.get(a[0] + "," + a[1]) || []) if (r.c <= 8) for (const d of [1, -1]) if (i + d >= 0 && i + d < r.p.length / 2 && r.p[2 * (i + d)] + "," + r.p[2 * (i + d) + 1] === k && (!best || r.c < best.r.c)) best = { r, i, d, za: r.z ? r.z[i] : 0, zb: r.z ? r.z[i + d] : 0 };
    return best;
  }
  function pieces(route) {
    const L = [], add = (a, b, q) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 0.05) L.push({ ax: a[0], ay: a[1], bx: b[0], by: b[1], fx: (b[0] - a[0]) / l, fy: (b[1] - a[1]) / l, l, ...q }); }, n = route.length - 1;
    // part of one road piece, from t to u
    const part = (s, t, u) => { const p = t => [lerp(s.ax, s.bx, t), lerp(s.ay, s.by, t)], z = t => lerp(s.az, s.bz, t); add(p(t), p(u), { r: s.r, d: u > t ? 1 : -1, i: s.i, za: z(t), zb: z(u) }); }, end = (s, q) => q[0] === s.ax && q[1] === s.ay ? 0 : q[0] === s.bx && q[1] === s.by ? 1 : -1;
    // the route starts at the first corner, so the bit from the car to there is ours. the last point is wherever you tapped, and the line stays on the road next to it
    const a = nearestRoad(car.x, car.y, 90, false, 6), b = [HUD.lastRoad(...route[n]), nearestRoad(...route[n], 420, false, 6)].find(q => q && n > 0 && end(q.s, route[n - 1]) >= 0);
    if (a) { const e = end(a.s, route[0]), t = segT(car.x, car.y, a.s.ax, a.s.ay, a.s.bx, a.s.by), next = n > 1 ? end(a.s, route[1]) : -1; if (e >= 0 && next < 0) part(a.s, t, e); }
    for (let i = 0; i + 1 < n; i++) { const q = between(route[i], route[i + 1]); if (q) add(route[i], route[i + 1], q); }
    if (b && n > 0) { const e = end(b.s, route[n - 1]); if (e >= 0) part(b.s, e, segT(...route[n], b.s.ax, b.s.ay, b.s.bx, b.s.by)); }
    return L;
  }
  const name = r => r.n === undefined ? "" : streetName(MAP.names[r.n]);
  // is the end of this piece somewhere you'd need telling? 1 is right, -1 is left, 0 is just keep going
  function turnAt(L, i) {
    const a = L[i], b = L[i + 1], x = a.bx, y = a.by, arms = []; for (const { r, i: j } of NPC.junction.get(x + "," + y) || []) if (r.c <= 6 || r === a.r || r === b.r) for (const d of [1, -1]) { const u = r.p[2 * (j + d)], v = r.p[2 * (j + d) + 1]; if (u === undefined || j + d < 0) continue; const l = Math.hypot(u - x, v - y) || 1; arms.push([(u - x) / l, (v - y) / l, r, d]); }
    if (arms.length < 3) return 0; const th = Math.atan2(a.fx * b.fy - a.fy * b.fx, a.fx * b.fx + a.fy * b.fy), t = Math.abs(th), way = Math.sign(th);
    if (t > 0.6) return way; if (a.r.c <= 1 && b.r.c > 1) { const o = arms.find(q => q[2].c <= 1 && q[2] !== a.r && q[0] * a.fx + q[1] * a.fy > 0) || arms.find(q => q[2].c <= 1 && q[0] * a.fx + q[1] * a.fy > 0); return o ? Math.sign(o[0] * b.fy - o[1] * b.fx) || 1 : 1; }      // getting off the freeway hardly bends at all
    return t > 0.25 && arms.some(q => (!q[2].o || q[3] > 0) && q[0] * a.fx + q[1] * a.fy > Math.cos(t) + 0.03) ? way : 0;      // a fork, and we're not taking the straight one
  }

  // a piece with road work on it gets cut where the work starts and stops, so the line can move over
  function split(q) {
    if (!q.r._wk) return [q]; const u = WORKS.along(q.r, q.d, q.ax, q.ay), at = [0, ...WORKS.cuts(q.r, q.d).map(c => c - u).filter(t => t > 1 && t < q.l - 1).sort((a, b) => a - b), q.l];
    return at.slice(1).map((t, i) => { const p = t => [q.ax + q.fx * t, q.ay + q.fy * t, lerp(q.za, q.zb, t / q.l)], [ax, ay, za] = p(at[i]), [bx, by, zb] = p(t); return { ...q, ax, ay, bx, by, za, zb, l: t - at[i] }; });
  }

  // ---------------------------------------------------------------- one smooth line down the right lane
  function build(route) {
    const L = pieces(route).flatMap(split); if (!L.length) return null; const turns = [], n = L.length;
    for (let i = 0; i + 1 < n; i++) L[i].turn = turnAt(L, i);
    // the lane: whichever one the next turn wants, the right one if there isn't one coming
    let want = 0; for (let i = n - 1; i >= 0; i--) { const q = L[i], l = NPC.lanes(q.r); if (q.turn) want = q.turn; q.o = q.r.o && q.d < 0 ? 0 : want < 0 ? l[0] : l[l.length - 1]; if (q.r._wk) q.o = WORKS.open(q.r, q.d, (q.ax + q.bx) / 2, (q.ay + q.by) / 2, q.o); }      // not through the barrels
    // on the inside of a corner the lanes cross before the street does, so points on either side of it can end up behind each other. those get dropped, or the line doubles back on itself
    const X = [], Y = [], Z = [], hold = [], mark = [], put = (x, y, z, f, corner) => {
      const ahead = k => (x - X[k]) * f.fx + (y - Y[k]) * f.fy > 0.5; if (corner) while (X.length > 1 && !hold[X.length - 1] && !ahead(X.length - 1)) { X.pop(); Y.pop(); Z.pop(); hold.pop(); } else if (X.length && !ahead(X.length - 1)) return; X.push(x); Y.push(y); Z.push(z); hold.push(corner);
    };
    for (let i = 0; i < n; i++) {
      const q = L[i], p = L[i - 1], e = Math.min(12, q.l * 0.4), side = (d, o) => put(q.ax + q.fx * d - q.fy * o, q.ay + q.fy * d + q.fx * o, lerp(q.za, q.zb, d / q.l), q);
      if (!p) side(0, q.o); else {
        const s = p.fx * q.fy - p.fy * q.fx, c = p.fx * q.fx + p.fy * q.fy; if (c < -0.6) { put(q.ax - p.fy * p.o, q.ay + p.fx * p.o, q.za, p, true); if (p.turn) mark.push([X.length - 1, p.turn, i]); put(q.ax - q.fy * q.o, q.ay + q.fx * q.o, q.za, { fx: -p.fy * Math.sign(s), fy: p.fx * Math.sign(s) }); }      // nearly a u-turn. straight across from one lane to the other
        else if (Math.abs(s) > 0.3) { const k = clamp((q.o * -1 + p.o * c) / s, -14, 14); put(q.ax - p.fy * p.o + p.fx * k, q.ay + p.fx * p.o + p.fy * k, q.za, p, true); if (p.turn) mark.push([X.length - 1, p.turn, i]); }      // where the two lanes cross
        else { const o = (p.o + q.o) / 2; let nx = -p.fy - q.fy, ny = p.fx + q.fx; const l = Math.hypot(nx, ny) || 1; put(q.ax + nx / l * o, q.ay + ny / l * o, q.za, p, !!p.turn); if (p.turn) mark.push([X.length - 1, p.turn, i]); }
      }
      if (q.l > 5) { side(e, q.o); side(q.l - e, q.o); } if (i === n - 1) side(q.l, q.o);
    }
    // even steps, then every point becomes the average of what's around it. that rounds the corners and the lane changes
    const D = [0]; for (let i = 1; i < X.length; i++) D.push(D[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1])); const T = D[D.length - 1]; if (T < 4) return null;
    const m = Math.min(MAX, Math.ceil(T / STEP) + 1), x = [], y = [], z = []; for (let i = 0, j = 1; i < m; i++) { const d = Math.min(T, i * STEP); while (j < D.length - 1 && D[j] < d) j++; const t = clamp((d - D[j - 1]) / (D[j] - D[j - 1] || 1), 0, 1); x.push(lerp(X[j - 1], X[j], t)); y.push(lerp(Y[j - 1], Y[j], t)); z.push(lerp(Z[j - 1], Z[j], t)); }
    const R = Math.round(SOFT / STEP), soft = l => l.map((v, i) => { const k = Math.min(R, i, l.length - 1 - i); let s = 0, w = 0; for (let j = -k; j <= k; j++) { const g = R + 1 - Math.abs(j); s += l[i + j] * g; w += g; } return s / w; }), x2 = soft(soft(x)), y2 = soft(soft(y)), z2 = soft(z);
    for (const [k, way, i] of mark) {
      const s = D[k], was = turns[turns.length - 1]; let to = ""; for (let j = i; j < n && j < i + 60; j++) { to = name(L[j].r); if (to) break; if (L[j].turn) break; }
      const on = name(L[i - 1].r); if (was && s - was.s < 36 && was.way === way) { was.to = to || was.to; if (way < 0 && was.on && was.on === was.to) was.way = 0; continue; }      // two halves of one corner. around the median and back is a u-turn
      const exit = typeof GANTRY === "undefined" ? "" : GANTRY.called(L[i].ax, L[i].ay); turns.push({ s, way, to: exit || to, on, exit });
    }
    return { x: x2, y: y2, z: z2, n: m, T: (m - 1) * STEP, turns };
  }

  // ---------------------------------------------------------------- drawing it
  function init() {
    geo = new THREE.BufferGeometry(); for (const [k, s] of [["position", 3], ["uv", 2]]) { const b = new THREE.BufferAttribute(new Float32Array(MAX * 2 * s), s); b.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, b); }
    const I = new Uint16Array((MAX - 1) * 6); for (let i = 0; i < MAX - 1; i++) I.set([2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3], i * 6); geo.setIndex(new THREE.BufferAttribute(I, 1));
    mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uW: { value: new THREE.Vector4() }, uT: { value: 0 }, uK: { value: 1 }, uY: { value: 0 } },
      vertexShader: "uniform float uY; varying vec2 u; void main() { u = uv; vec3 p = position; p.y = max(p.y, uY); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }",
      // a see through band with bright edges, and arrows running up it. uv.y is meters left to go, so the arrows don't jump when the line gets shorter
      fragmentShader: `uniform vec4 uW; uniform float uT, uK; varying vec2 u; void main() { float s = uW.w - u.y, a = smoothstep(uW.x, uW.x + 5., s) * smoothstep(uW.y, uW.y * .6 + uW.x * .4, s) * smoothstep(0., 3., u.y); if (a < .01) discard;
        float e = abs(u.x), w = fwidth(u.x) + .001, g = u.y / 7. - min(e, 1.) * .22, f = fwidth(g), t = fract(g + uT), v = mix(smoothstep(0., f + .02, t) * smoothstep(.34 + f, .34, t), .34, smoothstep(.25, .6, f)) * smoothstep(.8 + w, .8, e), rim = smoothstep(.84 - w, .84, e) * smoothstep(1. + w, 1., e), in_ = smoothstep(1. + w, 1., e), out_ = clamp((${GLOW.toFixed(1)} - e) / ${(GLOW - 1).toFixed(1)}, 0., 1.);
        // the arrows and the edges are hot enough for the bloom to catch. past the edges it's only light, it doesn't cover the street
        vec3 c = mix(mix(vec3(1., .16, .004) * .85, vec3(1., .22, .008) * 2.2, rim), vec3(1., .4, .07) * 2.6, v); float o = max(.7, max(v, rim));
        gl_FragColor = vec4((c * o * in_ + vec3(1., .22, .01) * out_ * out_ * .42 * (1. - in_)) * uK * a, o * in_ * a); }` });
    mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 3.7; mesh.visible = false; R3.scene.add(mesh);
    tag = document.createElement("div"); tag.id = "turn"; tag.hidden = true; tag.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg><b></b><i></i><small></small>'; $("hud").insertBefore(tag, $("tags")); arrow = tag.querySelector("path"); words = [...tag.children].slice(1);
  }
  function load(p) {
    const A = geo.attributes.position, B = geo.attributes.uv, a = A.array, b = B.array;
    for (let i = 0; i < p.n; i++) { const j = Math.max(0, i - 1), k = Math.min(p.n - 1, i + 1), dx = p.x[k] - p.x[j], dy = p.y[k] - p.y[j], l = Math.hypot(dx, dy) || 1; for (const e of [0, 1]) { const o = (e ? 1 : -1) * WIDE * GLOW, q = 2 * i + e; a[3 * q] = p.x[i] - dy / l * o; a[3 * q + 1] = p.z[i] + UP; a[3 * q + 2] = p.y[i] + dx / l * o; b[2 * q] = e ? GLOW : -GLOW; b[2 * q + 1] = p.T - i * STEP; } }
    A.updateRange.count = p.n * 6; B.updateRange.count = p.n * 4; A.needsUpdate = B.needsUpdate = true;
  }
  // how far along we are. it looks close to where we just were, so a route that goes over itself doesn't get mixed up
  function track() {
    const find = (lo, hi) => { let b = 0, bd = 1e12; for (let i = Math.max(0, lo); i < Math.min(P.n - 1, hi); i++) { const d = segDist2(car.x, car.y, P.x[i], P.y[i], P.x[i + 1], P.y[i + 1]); if (d < bd) { bd = d; b = i; } } return [b, bd]; };
    const c = Math.round(s0 / STEP); let [b, d] = find(c - 12, c + 35); if (d > 400) { const q = find(0, P.n); if (q[1] < d * 0.5) [b, d] = q; } s0 = (b + segT(car.x, car.y, P.x[b], P.y[b], P.x[b + 1], P.y[b + 1])) * STEP;
  }
  const spot = s => { const i = clamp(s / STEP, 0, P.n - 1), j = Math.min(P.n - 2, Math.floor(i)), t = i - j; return [lerp(P.x[j], P.x[j + 1], t), lerp(P.y[j], P.y[j + 1], t), lerp(P.z[j], P.z[j + 1], t)]; };
  const show = on => { if (mesh.visible !== on) mesh.visible = on; };
  hooks.frame.push(dt => {
    if (!mesh) init(); const route = HUD.route; if (route !== from) { from = route; P = route && route.length > 1 ? build(route) : null; s0 = lost = 0; if (P) load(P); } if (!P || env.cine) return show(false);
    track(); const lo = GLIDE.low, far = lerp(SEE[0], SEE[1], lo), u = mat.uniforms, a = Math.max(0, Math.floor(s0 / STEP)), b = Math.min(P.n - 1, Math.ceil((s0 + far) / STEP)); if (b <= a) return show(false);
    show(true); geo.setDrawRange(a * 6, (b - a) * 6); u.uW.value.set(s0 + (car.isPed ? 0.5 : car.len / 2), s0 + far, 0, P.T); u.uT.value = (u.uT.value + dt * 1.1) % 1; u.uY.value = FLOOD.y ? FLOOD.y + 0.06 : -9;
    u.uK.value = 1.25 / R3.dayAt(SKY.hour)[8];      // the same brightness on the glass, day or night
  });

  // ---------------------------------------------------------------- the next turn, floating over the line
  const TURN = { 1: "M4 22V12a4 4 0 0 1 4-4h7V2l8 8-8 8v-6H9v10z", "-1": "M20 22V12a4 4 0 0 0-4-4H9V2l-8 8 8 8v-6h6v10z", 0: "M18 22V9A6 6 0 0 0 6 9v4H1l7 8 7-8h-5V9a2 2 0 0 1 4 0v13z" };
  function say(way, a, b) { const to = HUD.going, k = way + a + "|" + b + "|" + to; if (k === said) return; said = k; words[2].textContent = to && "to " + to; arrow.setAttribute("d", TURN[way]); words[0].textContent = a; words[1].textContent = b;
    const h = tag.hidden; tag.hidden = false; tw = tag.offsetWidth || tw; th = tag.offsetHeight || th; tag.hidden = h; }      // how big it is now, even when it's not up. it used to go by the last one that was, so after one long street name nothing fit anymore
  // monica, the map, the clock and the touch buttons share the screen with it. where they are right now, checked a few times a second
  let boxes = [], boxT = 0, slid = 0, over = 0, tw = 150, th = 30; const crowd = dt => { if ((boxT -= dt) > 0) return; boxT = 0.15; boxes = [...$("low").children].filter(e => e.id !== "toast" || e.classList.contains("on")).concat($("timer"), $("meter"), $("tr"), $("radar"), $("street"), $("exit"), $("gun"), $("speedo"), touch.on ? [...$("tc").querySelectorAll("button")] : []).map(e => e.getBoundingClientRect()).filter(b => b.width && b.height); };
  // your own car's in the way too, when the camera's behind it. where it is on the screen this frame
  function me() {
    if (env.camMode === 4 && car !== player) return null; const s = Math.sin(car.a), c = Math.cos(car.a), L = car.isPed ? 0.7 : car.len / 2, B = car.isPed ? 0.6 : car.wid / 2, T = car.isPed ? 1.9 : car.spec.ht || 1.5, b = { left: 1e9, top: 1e9, right: -1e9, bottom: -1e9 };
    for (const f of [-L, L]) for (const r of [-B, B]) for (const h of [0, T]) { const [x, y, front] = R3.project(car.x + s * f + c * r, car.y - c * f + s * r, (car.z || 0) + h); if (!front) return null; b.left = Math.min(b.left, x); b.right = Math.max(b.right, x); b.top = Math.min(b.top, y); b.bottom = Math.max(b.bottom, y); } return b;
  }
  // the closest spot nothing else is using. straight up or down from the turn is best, and if that's a long way off it slides sideways past whatever's in the way, like the buttons on a phone held upright.
  // [x, y], or null if there isn't one, then it stays off the screen. was is how far over it is now, so it doesn't hop back and forth
  function room(x, y, w, h, own, was) {
    const all = own ? boxes.concat(own) : boxes, xs = [x], lo = w, hi = innerWidth - w; for (const b of all) if (b.top < y + 60 && b.bottom > y - h - 60) xs.push(b.left - w - 3, b.right + w + 3); let best = null, d = 1e9;
    for (const X of xs) {
      if (X !== x && (X < lo || X > hi)) continue; const near = all.filter(b => X + w > b.left && X - w < b.right), free = y => y > h + 4 && y < innerHeight - 4 && !near.some(b => y > b.top - 3 && y - h < b.bottom + 3);
      for (const q of free(y) ? [y] : near.flatMap(b => [b.top - 6, b.bottom + h + 6])) { const n = Math.abs(q - y) + Math.abs(X - x) * 0.8 + Math.abs(X - x - was) * 0.25 + (own && q > own.top ? 40 : 0); if (n < d && free(q)) { d = n; best = [X, q]; } }
    }
    return best;
  }
  // runs after the picture's drawn, same as the names over people's heads
  function sign(dt) {
    if (!tag) return; crowd(dt); let on = !!P && mesh.visible && GAME.S.state === "play" && !HUD.mapOpen && !document.body.classList.contains("cine");
    if (on) {
      const [x1, y1] = spot(s0), [x2, y2] = spot(s0 + 6), sp = Math.hypot(car.vx, car.vy), low = GLIDE.low > 0.5, head = Math.atan2(x2 - x1, y1 - y2), back = car !== player && Math.hypot(x1 - car.x, y1 - car.y) < 20 && s0 + 6 < P.T && Math.cos(head - car.a) < -0.4; lost = back ? lost + dt : 0; let q = null;
      const ahead = low ? 45 : Math.min(innerWidth, innerHeight) * 0.3 / scale;
      if (lost > 0.5) { q = [car.x + Math.sin(car.a) * Math.min(ahead, 26), car.y - Math.cos(car.a) * Math.min(ahead, 26), car.z || 0]; say(0, "turn around", ""); }
      else { const t = P.turns.find(t => t.s > s0 - 2), d = t && t.s - s0; if (t && d < Math.max(t.exit ? 800 : CALL, sp * 11)) { const ft = d * 3.281; q = spot(Math.min(t.s, s0 + ahead)); say(t.way, t.way ? t.to || (t.way > 0 ? "right" : "left") : "u-turn", ft < 90 ? "" : ft < 1000 ? Math.round(ft / 50) * 50 + " ft" : (ft / 5280).toFixed(1) + " mi"); } }
      on = !!q; if (on) { const [x, y, front] = R3.project(q[0], q[1], q[2] + (low ? 3.2 : 0)), w = (tw = tag.offsetWidth || tw) / 2 + 8; on = front && x > -40 && x < innerWidth + 40 && y > 0 && y < innerHeight; if (on) { const X = clamp(x, w, innerWidth - w), H = th = tag.offsetHeight || th, y0 = Math.max(H + 6, y), at = room(X, y0, w, H, low ? me() : null, tag.hidden ? 0 : over), [tx, ty] = at ? [at[0] - X, at[1] - y0] : [over, slid], k = tag.hidden ? 1 : Math.min(1, dt * 10); on = !!at; slid += (ty - slid) * k; over += (tx - over) * k; const Y = y0 + slid;
        tag.style.transform = `translate(${(X + over).toFixed(1)}px, ${Y.toFixed(1)}px) translate(-50%, -100%)`; const r = low ? 0 : Math.round((lost > 0.5 ? car.a : head) * 180 / Math.PI / 5) * 5; if (r !== turned) { turned = r; arrow.parentNode.style.transform = r ? `rotate(${r}deg)` : ""; }      // up top north is always up, so the arrow turns to match the line
        if (!spin) tag.style.color = spin = ORANGE; } }
    }
    if (tag.hidden === on) tag.hidden = !on;
  }
  return { sign, me, get path() { return P; }, get at() { return s0; }, build };
})();
