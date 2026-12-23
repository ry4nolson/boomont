// procedural textures, drawn into canvases at load. no image files to host, and every one tiles.
// each entry is { c: color canvas, n: normal map canvas or null, m: window mask canvas or null }.
"use strict";
const TEX = (() => {
  let seed = 1234567;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function canvas(w, h, draw) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d", { willReadFrequently: true }), w, h);
    return c;
  }
  function noise(g, w, h, amt, tint = [1, 1, 1]) {
    const d = g.getImageData(0, 0, w, h), a = d.data;
    for (let i = 0; i < a.length; i += 4) { const n = (rnd() - 0.5) * amt; a[i] += n * tint[0]; a[i + 1] += n * tint[1]; a[i + 2] += n * tint[2]; }
    g.putImageData(d, 0, 0);
  }
  const wrap = (w, h, f) => { for (const ox of [0, w, -w]) for (const oy of [0, h, -h]) f(ox, oy); };
  function blotches(g, w, h, n, col, rmin, rmax) {
    for (let i = 0; i < n; i++) {
      const x = rnd() * w, y = rnd() * h, r = rmin + rnd() * (rmax - rmin);
      wrap(w, h, (ox, oy) => {
        if (x + ox + r < 0 || x + ox - r > w || y + oy + r < 0 || y + oy - r > h) return;
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, "0)"));
        g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      });
    }
  }
  // height from brightness, then sobel into a normal map
  function normals(src, strength) {
    const w = src.width, h = src.height, s = src.getContext("2d").getImageData(0, 0, w, h).data;
    const H = new Float32Array(w * h); for (let i = 0; i < w * h; i++) H[i] = (s[i * 4] + s[i * 4 + 1] + s[i * 4 + 2]) / 765;
    return canvas(w, h, g => {
      const o = g.createImageData(w, h), a = o.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const l = H[y * w + (x + w - 1) % w], r = H[y * w + (x + 1) % w], u = H[((y + h - 1) % h) * w + x], d = H[((y + 1) % h) * w + x];
        let nx = (l - r) * strength, ny = (d - u) * strength; const k = 1 / Math.hypot(nx, ny, 1), i = (y * w + x) * 4;
        a[i] = (nx * k * 0.5 + 0.5) * 255; a[i + 1] = (ny * k * 0.5 + 0.5) * 255; a[i + 2] = (k * 0.5 + 0.5) * 255; a[i + 3] = 255;
      }
      g.putImageData(o, 0, 0);
    });
  }
  function cracks(g, w, h, n, col) {
    g.strokeStyle = col; g.lineWidth = 1.2;
    for (let i = 0; i < n; i++) {
      let x = rnd() * w, y = rnd() * h, a = rnd() * 7; const pts = [[x, y]];
      for (let k = 0; k < 14; k++) { a += (rnd() - 0.5) * 1.5; x += Math.cos(a) * 11; y += Math.sin(a) * 11; pts.push([x, y]); }
      wrap(w, h, (ox, oy) => { g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(p[0] + ox, p[1] + oy) : g.moveTo(p[0] + ox, p[1] + oy)); g.stroke(); });
    }
  }
  const T = {};
  const add = (name, w, h, draw, bump = 0, mask = null) => { const c = canvas(w, h, draw); T[name] = { c, n: bump ? normals(c, bump) : null, m: mask ? canvas(w, h, (g, W, H) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.fillStyle = "#fff"; mask(g, W, H); }) : null }; };

  // ------------------------------------------------------------ ground
  add("grass", 512, 512, (g, w, h) => {                      // 14 m
    g.fillStyle = "#56693a"; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 90, "rgba(44,60,26,.2)", 10, 34); blotches(g, w, h, 80, "rgba(134,138,78,.16)", 8, 30);
    for (let i = 0; i < 15000; i++) {
      const x = rnd() * w, y = rnd() * h, v = rnd();
      g.strokeStyle = v < 0.5 ? "rgba(38,52,22,.4)" : v < 0.9 ? "rgba(128,146,78,.36)" : "rgba(176,166,104,.4)";
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 5, y - 2 - rnd() * 5); g.stroke();
    }
  }, 2.2);
  add("asphalt", 512, 512, (g, w, h) => {                    // 10 m
    g.fillStyle = "#5e5d5c"; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 60, "rgba(48,48,50,.12)", 14, 50);
    noise(g, w, h, 46);
    cracks(g, w, h, 7, "rgba(30,30,32,.55)");
  }, 1.6);
  add("concrete", 256, 256, (g, w, h) => {                   // 3 m, four slabs
    g.fillStyle = "#a29c90"; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 16, "rgba(80,74,64,.22)", 10, 50); noise(g, w, h, 26);
    g.strokeStyle = "rgba(58,54,48,.85)"; g.lineWidth = 3;
    g.strokeRect(0, 0, w, h); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  }, 2);
  add("dirt", 256, 256, (g, w, h) => { g.fillStyle = "#7d6d51"; g.fillRect(0, 0, w, h); blotches(g, w, h, 24, "rgba(60,48,32,.35)", 8, 40); noise(g, w, h, 50); }, 2.4);
  add("lot", 192, 512, (g, w, h) => {                        // 6 x 16 m: two rows of stalls and an aisle
    g.fillStyle = "#63625f"; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 16, "rgba(26,26,28,.35)", 8, 40); noise(g, w, h, 40);
    for (const x of [0, 96]) for (const y of [80, 240]) {
      const gr = g.createRadialGradient(x + 48, y, 2, x + 48, y, 26); gr.addColorStop(0, "rgba(14,12,10,.5)"); gr.addColorStop(1, "rgba(14,12,10,0)");   // oil drips
      g.fillStyle = gr; g.fillRect(x, y - 30, 96, 60);
    }
    g.fillStyle = "rgba(214,212,200,.8)";
    for (const x of [0, 96, 189]) g.fillRect(x, 0, 3, 320);
    g.fillRect(0, 158, w, 4);
  }, 1.2);
  add("water", 256, 256, (g, w, h) => {
    g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 90, "rgba(255,255,255,.22)", 8, 34); blotches(g, w, h, 90, "rgba(0,0,0,.22)", 8, 34);
  }, 5);

  // ------------------------------------------------------------ roofs
  add("shingle", 512, 512, (g, w, h) => {                    // 5 m
    g.fillStyle = "#837d76"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) { for (let x = -32; x < w; x += 16) { const v = 116 + rnd() * 48 | 0; g.fillStyle = `rgb(${v},${v - 5},${v - 11})`; g.fillRect(x + (rnd() * 8 | 0), y, 15, 15); } g.fillStyle = "rgba(0,0,0,.34)"; g.fillRect(0, y + 13, w, 3); }
    noise(g, w, h, 34);
  }, 1.1);
  add("gravel", 256, 256, (g, w, h) => {                     // 10 m
    g.fillStyle = "#9b9891"; g.fillRect(0, 0, w, h);
    noise(g, w, h, 40);
    g.strokeStyle = "rgba(40,38,34,.35)"; g.lineWidth = 2; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  }, 1.2);
  add("metal", 128, 128, (g, w, h) => {                      // 4 m, standing seam
    g.fillStyle = "#a4a9ab"; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 10, "rgba(120,72,40,.22)", 8, 34);
    for (let x = 0; x < w; x += 16) { g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(x, 0, 2, h); g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(x + 3, 0, 2, h); }
    noise(g, w, h, 18);
  }, 2.4);

  // ------------------------------------------------------------ walls. one tile is 4 m wide and one floor tall
  const W = 256, H = 208;
  const win = (g, x, y, w, h, frame, glass = "#1d2a33") => {
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x - 6, y - 4, w + 14, h + 12);
    g.fillStyle = frame; g.fillRect(x - 6, y - 6, w + 12, h + 12);
    const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, "#5a7688"); gr.addColorStop(0.45, glass); gr.addColorStop(1, "#33454f");
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.fillStyle = frame; g.fillRect(x + w / 2 - 2, y, 4, h); g.fillRect(x, y + h / 2 - 2, w, 4);
  };
  add("siding", W, H, (g, w, h) => {
    g.fillStyle = "#ded8ca"; g.fillRect(0, 0, w, h); noise(g, w, h, 12);
    for (let y = 0; y < h; y += 12) { g.fillStyle = "rgba(0,0,0,.24)"; g.fillRect(0, y, w, 2); g.fillStyle = "rgba(255,255,255,.2)"; g.fillRect(0, y + 2, w, 2); }
    win(g, 84, 52, 88, 84, "#f0ece2");
    g.fillStyle = "rgba(70,60,46,.45)"; g.fillRect(0, h - 16, w, 16);
  }, 1.4, g => g.fillRect(84, 52, 88, 84));
  add("brick", W, H, (g, w, h) => {
    g.fillStyle = "#94877a"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 10) for (let x = -32; x < w; x += 28) {
      const v = rnd() * 44 - 22; g.fillStyle = `rgb(${134 + v},${72 + v * 0.6},${54 + v * 0.5})`;
      g.fillRect(x + (y / 10 % 2) * 14, y, 26, 8);
    }
    noise(g, w, h, 14); win(g, 78, 48, 100, 90, "#cfc8b9");
  }, 1.8, g => g.fillRect(78, 48, 100, 90));
  add("stucco", W, H, (g, w, h) => {                         // shopfront
    g.fillStyle = "#cbbd9f"; g.fillRect(0, 0, w, h); noise(g, w, h, 22);
    g.fillStyle = "#3a3630"; g.fillRect(8, 66, w - 16, 134);
    for (const x of [14, 96, 178]) { const gr = g.createLinearGradient(x, 70, x + 70, 196); gr.addColorStop(0, "#6b8796"); gr.addColorStop(0.5, "#22313a"); gr.addColorStop(1, "#3d525d"); g.fillStyle = gr; g.fillRect(x, 72, 64, 122); }
    for (let x = 0; x < w; x += 32) { g.fillStyle = x / 32 % 2 ? "#e9e1cf" : "#8d3527"; g.fillRect(x, 34, 32, 26); }
    g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(0, 60, w, 6);
  }, 1, g => { for (const x of [14, 96, 178]) g.fillRect(x, 72, 64, 122); });
  T.awning = T.block = null;
  add("office", W, H, (g, w, h) => {
    g.fillStyle = "#7d858a"; g.fillRect(0, 0, w, h); noise(g, w, h, 12);
    for (let x = 6; x < w; x += 64) {
      const gr = g.createLinearGradient(x, 0, x + 40, h); gr.addColorStop(0, "#7fa3bb"); gr.addColorStop(0.5, "#2c4759"); gr.addColorStop(1, "#4a6a7e");
      g.fillStyle = gr; g.fillRect(x, 34, 52, 152);
    }
    g.fillStyle = "rgba(0,0,0,.3)"; g.fillRect(0, 186, w, 6);
  }, 0.8, g => { for (let x = 6; x < W; x += 64) g.fillRect(x, 34, 52, 152); });
  add("corrugated", W, H, (g, w, h) => {
    g.fillStyle = "#a5a7a2"; g.fillRect(0, 0, w, h); blotches(g, w, h, 14, "rgba(122,70,40,.3)", 10, 50);
    for (let x = 0; x < w; x += 12) { g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x, 0, 3, h); g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x + 6, 0, 4, h); }
    g.fillStyle = "rgba(110,58,34,.4)"; g.fillRect(0, h - 18, w, 18);
  }, 2.4);
  add("stone", W, H, (g, w, h) => {                          // churches
    g.fillStyle = "#b9b09c"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 26) for (let x = -52; x < w; x += 52) { const v = 168 + rnd() * 34 | 0; g.fillStyle = `rgb(${v},${v - 8},${v - 24})`; g.fillRect(x + (y / 26 % 2) * 26 + 1, y + 1, 50, 24); }
    noise(g, w, h, 16);
    const gr = g.createLinearGradient(100, 70, 150, 190); gr.addColorStop(0, "#5a4f9c"); gr.addColorStop(0.5, "#a83c4c"); gr.addColorStop(1, "#c9983c");
    g.fillStyle = "#6d6656"; g.beginPath(); g.moveTo(96, 192); g.lineTo(96, 80); g.arc(128, 80, 32, Math.PI, 0); g.lineTo(160, 192); g.fill();
    g.fillStyle = gr; g.beginPath(); g.moveTo(102, 188); g.lineTo(102, 80); g.arc(128, 80, 26, Math.PI, 0); g.lineTo(154, 188); g.fill();
  }, 1.4, g => g.fillRect(102, 60, 52, 128));
  add("apartment", W, H, (g, w, h) => {
    g.fillStyle = "#bba685"; g.fillRect(0, 0, w, h); noise(g, w, h, 20);
    win(g, 24, 46, 78, 86, "#e6dfcd"); win(g, 152, 46, 78, 86, "#e6dfcd");
    g.fillStyle = "#5e5140"; g.fillRect(0, h - 14, w, 14); g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(0, h - 16, w, 3);
  }, 1.2, g => { g.fillRect(24, 46, 78, 86); g.fillRect(152, 46, 78, 86); });

  // ------------------------------------------------------------ other bits
  // what years do to pavement, 24 m a tile. red is stains, green is cracks and the tar they put in them, blue is grit and scuffs
  T.wear = { c: canvas(1024, 1024, (g, w, h) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "lighter";
    blotches(g, w, h, 26, "rgba(255,0,0,.2)", 40, 130); blotches(g, w, h, 90, "rgba(255,0,0,.28)", 6, 26); blotches(g, w, h, 60, "rgba(255,0,0,.6)", 3, 9);
    blotches(g, w, h, 40, "rgba(0,0,255,.25)", 20, 90); for (let i = 0; i < 4200; i++) { g.fillStyle = `rgba(0,0,255,${0.2 + rnd() * 0.5})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); }
    for (let i = 0; i < 9; i++) { const x = rnd() * w, y = rnd() * h, a = rnd() * 7, R = 160 + rnd() * 300; for (const o of [0, 66]) wrap(w, h, (ox, oy) => { g.strokeStyle = "rgba(180,0,0,.3)"; g.lineWidth = 9; g.beginPath(); g.arc(x + ox, y + oy, R + o, a, a + 0.5 + R / 700); g.stroke(); }); }
    const walk = (n, len, step, turn, lw, al, fork) => { for (let i = 0; i < n; i++) { const go = (x, y, a, L, d) => { const pts = [[x, y]]; const a0 = a; for (let k = 0; k < L; k++) { a += (rnd() - 0.5) * turn + (a0 - a) * 0.15; x += Math.cos(a) * step; y += Math.sin(a) * step; pts.push([x, y]); if (d && rnd() < fork) go(x, y, a + (rnd() < 0.5 ? -1 : 1) * (0.7 + rnd()), L * 0.4 | 0, d - 1); } wrap(w, h, (ox, oy) => { g.strokeStyle = `rgba(0,255,0,${al})`; g.lineWidth = lw; g.lineJoin = g.lineCap = "round"; g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(p[0] + ox, p[1] + oy) : g.moveTo(p[0] + ox, p[1] + oy)); g.stroke(); }); }; go(rnd() * w, rnd() * h, rnd() * 7, len, 2); } };
    walk(5, 34, 13, 0.9, 5.5, 0.85, 0.05); walk(11, 26, 9, 1.4, 2, 0.6, 0.12);
    for (let k = 0; k < 3; k++) { const cx = rnd() * w, cy = rnd() * h; for (let i = 0; i < 26; i++) { const x = cx + (rnd() - 0.5) * 120, y = cy + (rnd() - 0.5) * 190; const n = 4 + rnd() * 3 | 0, rr = 9 + rnd() * 8; wrap(w, h, (ox, oy) => { g.strokeStyle = "rgba(0,170,0,.55)"; g.lineWidth = 1.6; g.beginPath(); for (let q = 0; q <= n; q++) g.lineTo(x + ox + Math.cos(q / n * 6.283 + i) * rr, y + oy + Math.sin(q / n * 6.283 + i) * rr); g.stroke(); }); } }
    g.globalCompositeOperation = "source-over";
  }), n: null, m: null };
  // leaves, four pictures on one sheet: two bunches of oak, one pine limb end, one palm frond. red is how bright, alpha is where
  T.leaf = { c: canvas(1024, 1024, g => {
    const S = 512, one = (x, y, len, wid, a, v) => { g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(x, y, len, wid, a, 0, 7); g.fill(); };
    for (const k of [0, 1]) { const cx = S * k + S / 2, cy = S / 2; g.save(); g.beginPath(); g.rect(S * k + 4, 4, S - 8, S - 8); g.clip();
      const twigs = Array.from({ length: 11 }, (_, i) => { const a = i / 11 * 6.283 + rnd() * 0.5; return [a, S * (0.27 + rnd() * 0.18)]; });
      for (let pass = 0; pass < 3; pass++) for (const [a, L] of twigs) for (let i = 0; i < 26; i++) { const t = Math.sqrt(rnd()), w = (1 - t * 0.6) * 62, x = cx + Math.cos(a) * L * t + (rnd() - 0.5) * w * 1.6, y = cy + Math.sin(a) * L * t + (rnd() - 0.5) * w * 1.6; one(x, y, 13 + rnd() * 9, 6 + rnd() * 4, a + (rnd() - 0.5) * 2.4, 46 + pass * 46 + rnd() * 90 | 0); }
      g.restore(); }
    { const cx = S / 2, cy = S * 1.5; g.lineCap = "round"; for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + rnd() * 0.4, L = k ? S * (0.14 + rnd() * 0.12) : 0, x = cx + Math.cos(a) * L, y = cy + Math.sin(a) * L; for (let i = 0; i < 120; i++) { const b = rnd() * 6.283, l = S * (0.1 + rnd() * 0.12), v = 50 + i * 1.1 + rnd() * 60 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 4 + rnd() * 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); g.stroke(); } } }
    { const x0 = S * 1.5, y0 = S + 8; g.lineCap = "round"; for (let i = 0; i < 70; i++) { const t = i / 70, y = y0 + t * (S - 30), w = S * 0.44 * Math.sin(Math.PI * (0.12 + t * 0.84)); for (const k of [-1, 1]) { const v = 90 + rnd() * 120 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 6; g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo(x0 + k * w * 0.5, y + 6, x0 + k * w, Math.min(S * 2 - 6, y + 46)); g.stroke(); } } g.strokeStyle = "#b8b8b8"; g.lineWidth = 8; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0, S * 2 - 40); g.stroke(); }
  }), n: null, m: null };
  // soft value noise used for clouds, puddles, ground variety. r = big, g = medium, b = fine
  T.noise = { c: canvas(256, 256, (g, w, h) => {
    const layer = (cells, oct) => {
      const out = new Float32Array(w * h); let amp = 1, tot = 0;
      for (let o = 0; o < oct; o++, cells *= 2, amp *= 0.5) {
        const v = Array.from({ length: cells * cells }, rnd); tot += amp;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const fx = x / w * cells, fy = y / h * cells, ix = fx | 0, iy = fy | 0; let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
          const at = (i, j) => v[(j % cells) * cells + i % cells];
          out[y * w + x] += amp * lerp(lerp(at(ix, iy), at(ix + 1, iy), tx), lerp(at(ix, iy + 1), at(ix + 1, iy + 1), tx), ty);
        }
      }
      return out.map(q => q / tot);
    };
    const A = layer(4, 4), B = layer(12, 3), C = layer(40, 2), im = g.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { im.data[i * 4] = A[i] * 255; im.data[i * 4 + 1] = B[i] * 255; im.data[i * 4 + 2] = C[i] * 255; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0);
  }), n: null, m: null };
  // one row per sign. filled in by the renderer once the map says which names it needs
  T.canvas = canvas;

  // ------------------------------------------------------------ flat junk, 16 to a sheet: things that lie on the ground or a roof
  // 0 manhole, 1 storm grate, 2 leaves, 3 trash, 4 cardboard, 5 weeds, 6 weeds in a line, 7 patch, 8 tire marks, 9 spill,
  // 10 arrow, 11 turn arrow, 12 roof patch, 13 roof drain, 14 dirt wash, 15 paint marks from the gas company
  T.litter = { c: canvas(1024, 1024, g => {
    const cell = (i, f) => { g.save(); g.translate(i % 4 * 256, (i >> 2) * 256); g.beginPath(); g.rect(3, 3, 250, 250); g.clip(); f(); g.restore(); }, R = (a, b) => a + rnd() * (b - a), pick = l => l[rnd() * l.length | 0];
    const spot = (x, y, r, col, sx = 1) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, col); q.addColorStop(1, col.replace(/[\d.]+\)$/, "0)")); g.save(); g.translate(x, y); g.scale(sx, 1); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); };
    const leaf = (x, y, s, col) => { g.save(); g.translate(x, y); g.rotate(R(0, 7)); g.fillStyle = "rgba(20,14,8,.4)"; g.beginPath(); g.ellipse(1.5, 1.5, s, s * 0.45, 0, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, s, s * 0.45, 0, 0, 7); g.fill(); g.restore(); };
    const blade = (x, y, l, col) => { const a = R(0, 7); g.strokeStyle = col; g.lineWidth = R(1.6, 3.4); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.6, x + Math.cos(a + 0.4) * l, y + Math.sin(a + 0.4) * l); g.stroke(); };
    const GR = ["#5d7436", "#4a622b", "#7c8a48", "#8d9156", "#39501f"], BR = ["#7a5630", "#8f6b3c", "#5f4226", "#a58450", "#6d4a22", "#94703f"];
    cell(0, () => { spot(128, 128, 120, "rgba(20,18,16,.55)"); g.fillStyle = "#4d4a46"; g.beginPath(); g.arc(128, 128, 92, 0, 7); g.fill(); g.fillStyle = "#2f2d2b"; g.beginPath(); g.arc(128, 128, 82, 0, 7); g.fill(); g.fillStyle = "#56524d"; g.beginPath(); g.arc(128, 128, 77, 0, 7); g.fill(); g.fillStyle = "rgba(20,18,16,.65)"; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (i * i + j * j < 19) g.fillRect(128 + i * 16 - 5, 128 + j * 16 - 5, 10, 10); });
    cell(1, () => { spot(128, 128, 126, "rgba(30,24,18,.6)"); g.fillStyle = "#6d6a64"; g.fillRect(22, 70, 212, 116); g.fillStyle = "#0b0a09"; g.fillRect(32, 80, 192, 96); g.fillStyle = "#4f4b46"; for (let i = 0; i < 12; i++) g.fillRect(38 + i * 16, 80, 7, 96); g.fillRect(32, 124, 192, 8); for (let i = 0; i < 14; i++) leaf(R(20, 236), R(66, 192), R(5, 9), pick(BR)); });
    cell(2, () => { for (let i = 0; i < 210; i++) { const a = R(0, 7), r = Math.pow(rnd(), 0.62) * 116; leaf(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, R(3, 6), pick(BR)); } });
    cell(3, () => { for (let i = 0; i < 9; i++) { const x = R(24, 232), y = R(24, 232); g.save(); g.translate(x, y); g.rotate(R(0, 7)); const k = rnd(); g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(-9, -6, 24, 17); if (k < 0.35) { g.fillStyle = "#e9e6dd"; g.fillRect(-12, -9, 24, 17); g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(-2, -9, 3, 17); } else if (k < 0.6) { g.fillStyle = pick(["#c7c9cb", "#a42a20", "#2b4f94"]); g.fillRect(-9, -4, 18, 9); g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(-9, -3, 18, 2); } else if (k < 0.8) { g.fillStyle = "#f3f1ea"; g.beginPath(); g.moveTo(-10, -6); g.lineTo(12, -8); g.lineTo(12, 8); g.lineTo(-10, 6); g.fill(); g.fillStyle = "#b5281e"; g.fillRect(0, -6, 5, 13); } else { g.fillStyle = pick(["#d9c49a", "#23262a"]); g.beginPath(); for (let j = 0; j < 7; j++) g.lineTo(Math.cos(j) * R(8, 15), Math.sin(j) * R(7, 13)); g.fill(); } g.restore(); } });
    cell(4, () => { g.save(); g.translate(128, 128); g.rotate(0.3); g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(-74, -48, 160, 108); g.fillStyle = "#b08f62"; g.fillRect(-80, -54, 160, 108); g.fillStyle = "rgba(70,50,28,.5)"; g.fillRect(-28, -54, 3, 108); g.fillRect(26, -54, 3, 108); g.fillStyle = "rgba(255,240,210,.25)"; g.fillRect(-80, -4, 160, 9); g.restore(); });
    cell(5, () => { spot(128, 128, 60, "rgba(70,60,36,.55)"); for (let i = 0; i < 130; i++) { const a = R(0, 7), r = Math.pow(rnd(), 0.8) * 62; blade(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, R(14, 46), pick(GR)); } });
    cell(6, () => { for (let i = 0; i < 46; i++) spot(R(10, 246), 128 + R(-9, 9), R(8, 26), "rgba(74,62,40,.4)"); for (let i = 0; i < 190; i++) { const x = R(8, 248), k = 0.35 + 0.65 * Math.pow(Math.abs(Math.sin(x * 0.045 + 1)), 2); if (rnd() > k) continue; blade(x, 128 + R(-9, 9), R(8, 40) * k, pick(GR)); } });
    cell(7, () => {                                      // a square somebody dug up and filled back in. ragged edge, tar mostly worn off, nothing that reads as glass
      const side = (x0, y0, x1, y1) => { for (let i = 1; i <= 14; i++) g.lineTo(x0 + (x1 - x0) * i / 14 + R(-3, 3), y0 + (y1 - y0) * i / 14 + R(-3, 3)); }, edge = () => { g.beginPath(); g.moveTo(16, 18); side(16, 18, 238, 14); side(238, 14, 242, 236); side(242, 236, 20, 240); side(20, 240, 16, 18); g.closePath(); };
      edge(); g.fillStyle = "rgba(58,56,53,.34)"; g.fill(); for (let i = 0; i < 26; i++) spot(R(40, 216), R(40, 216), R(18, 60), rnd() < 0.5 ? "rgba(120,114,104,.2)" : "rgba(30,28,26,.2)");
      for (let i = 0; i < 1500; i++) { g.fillStyle = rnd() < 0.5 ? "rgba(140,134,124,.3)" : "rgba(20,19,18,.28)"; g.fillRect(R(18, 236), R(18, 236), 2, 2); }
      edge(); g.setLineDash([46, 9, 70, 22, 18, 12]); g.strokeStyle = "rgba(20,19,18,.42)"; g.lineWidth = 4; g.stroke(); g.setLineDash([]); });
    cell(8, () => { g.lineCap = "round"; for (const o of [0, 34]) { g.strokeStyle = "rgba(14,13,13,.34)"; g.lineWidth = 12; g.beginPath(); g.arc(-60 - o * 0.2, 128, 200 - o, -0.75, 0.75); g.stroke(); g.strokeStyle = "rgba(14,13,13,.16)"; g.lineWidth = 18; g.beginPath(); g.arc(-60 - o * 0.2, 128, 200 - o, -0.5, 0.7); g.stroke(); } });
    cell(9, () => { for (let i = 0; i < 22; i++) { const a = R(0, 7), r = R(0, 50); spot(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, R(20, 60), "rgba(16,14,12,.3)"); } for (let i = 0; i < 26; i++) { const a = R(0, 7), r = R(40, 112); g.fillStyle = "rgba(14,12,10,.45)"; g.beginPath(); g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, R(1, 6), 0, 7); g.fill(); } });
    const worn = () => { g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${R(0.2, 0.9)})`; g.fillRect(R(0, 256), R(0, 256), R(2, 11), R(2, 7)); } g.globalCompositeOperation = "source-over"; };
    cell(10, () => { g.fillStyle = "#dedbd2"; g.beginPath(); [[128, 14], [172, 104], [140, 104], [140, 242], [116, 242], [116, 104], [84, 104]].forEach(q => g.lineTo(...q)); g.fill(); worn(); });
    cell(11, () => { g.fillStyle = "#dedbd2"; g.beginPath(); [[30, 84], [110, 36], [110, 70], [168, 70], [168, 242], [142, 242], [142, 98], [110, 98], [110, 132]].forEach(q => g.lineTo(...q)); g.fill(); worn(); });
    cell(12, () => { g.fillStyle = "rgba(60,58,55,.42)"; g.fillRect(10, 14, 236, 228); g.strokeStyle = "rgba(24,23,22,.3)"; g.lineWidth = 2; g.strokeRect(11, 15, 234, 226); for (let i = 0; i < 8; i++) spot(R(30, 226), R(30, 226), R(20, 60), "rgba(20,19,18,.3)"); });
    cell(13, () => { for (let i = 0; i < 14; i++) { const a = R(0, 7), r = R(10, 70); spot(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, R(24, 56), "rgba(48,42,32,.3)"); } g.fillStyle = "#2a2927"; g.beginPath(); g.arc(128, 128, 15, 0, 7); g.fill(); g.fillStyle = "#77736c"; g.beginPath(); g.arc(128, 128, 9, 0, 7); g.fill(); });
    cell(14, () => { for (let i = 0; i < 60; i++) { const t = rnd(), x = 128 + R(-1, 1) * (20 + t * 90), y = 12 + t * 226; spot(x, y, R(10, 40), `rgba(120,98,66,${0.34 * (1 - t * 0.7)})`); } });
    cell(15, () => { g.lineCap = "round"; g.lineWidth = 9; const l = (c, ...p) => { g.strokeStyle = c; g.beginPath(); p.forEach(q => g.lineTo(...q)); g.stroke(); }; l("rgba(226,120,24,.8)", [20, 70], [236, 78]); l("rgba(226,120,24,.8)", [60, 44], [60, 104]); l("rgba(226,120,24,.8)", [160, 48], [190, 76], [160, 106]); l("rgba(40,110,200,.75)", [30, 190], [220, 176]); l("rgba(40,110,200,.75)", [90, 160], [90, 214]); });
  }), n: null, m: null };

  // ------------------------------------------------------------ photos of real stuff
  // scans from poly haven (cc0, list in CREDITS.md) go under the windows and paint lines drawn here. if they don't load, the drawn ones above stay
  T.scans = async () => {
    const im = {}; await Promise.all("asphalt grass grass2 concrete shingle tar brick brick2 clad plaster iron".split(" ").map(async n => { try { const r = await fetch("m/" + n + ".webp"); if (!r.ok) throw r.status; im[n] = await createImageBitmap(await r.blob()); } catch (e) { console.warn("no scan", n, e); } }));
    const lay = (g, n, w, h, nx, ny) => { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) g.drawImage(im[n], i * w / nx, j * h / ny, w / nx, h / ny); };
    const put = (name, need, w, h, draw, bump, mask) => { if (need.every(n => im[n])) add(name, w, h, draw, bump, mask); };
    put("asphalt", ["asphalt"], 1024, 1024, (g, w, h) => lay(g, "asphalt", w, h, 3, 3), 1.8);
    put("grass", ["grass", "grass2"], 1024, 1024, (g, w, h) => { lay(g, "grass", w, h, 6, 6); g.globalAlpha = 0.45; lay(g, "grass2", w, h, 5, 5); g.globalAlpha = 1; }, 2);
    put("concrete", ["concrete"], 512, 512, (g, w, h) => { lay(g, "concrete", w, h, 1, 1); g.strokeStyle = "rgba(48,44,38,.75)"; g.lineWidth = 5; g.strokeRect(0, 0, w, h); g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); }, 2.2);
    put("shingle", ["shingle"], 1024, 1024, (g, w, h) => lay(g, "shingle", w, h, 1, 1), 1.6);
    put("gravel", ["tar"], 512, 512, (g, w, h) => { lay(g, "tar", w, h, 3, 3); g.strokeStyle = "rgba(40,38,34,.3)"; g.lineWidth = 3; for (let x = 0; x < w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }, 1.4);
    put("metal", ["iron"], 512, 512, (g, w, h) => { lay(g, "iron", w, h, 1, 1); blotches(g, w, h, 12, "rgba(120,72,40,.16)", 30, 120); for (let x = 0; x < w; x += 64) { g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x, 0, 5, h); g.fillStyle = "rgba(0,0,0,.42)"; g.fillRect(x + 6, 0, 7, h); } }, 2);
    // walls: twice the size of the drawn ones, still 4 m wide and a floor tall
    const X = W * 2, Y = H * 2, up = f => (g, w, h) => { g.save(); g.scale(2, 2); f(g, W, H); g.restore(); }, grime = (g, k = 0.3) => { const q = g.createLinearGradient(0, H, 0, H - 40); q.addColorStop(0, `rgba(52,44,34,${k})`); q.addColorStop(1, "rgba(52,44,34,0)"); g.fillStyle = q; g.fillRect(0, H - 40, W, 40); };
    // a real window: it sits back in the wall, has a sill, blinds pulled some of the way, and the sky in the top half
    const pane = (g, x, y, w, h, fr, bars = 1, blind = 0) => {
      g.fillStyle = "rgba(0,0,0,.42)"; g.fillRect(x - 5, y - 8, w + 12, h + 12); g.fillStyle = fr; g.fillRect(x - 4, y - 4, w + 8, h + 8);
      const q = g.createLinearGradient(x, y, x + w * 0.35, y + h); q.addColorStop(0, "#8ba3b0"); q.addColorStop(0.3, "#4a5f6b"); q.addColorStop(0.55, "#18222a"); q.addColorStop(1, "#232e34"); g.fillStyle = q; g.fillRect(x, y, w, h);
      if (blind) { g.fillStyle = "rgba(214,206,188,.8)"; g.fillRect(x, y, w, h * blind); g.fillStyle = "rgba(70,64,54,.45)"; for (let i = 0; i < h * blind; i += 3.5) g.fillRect(x, y + i, w, 0.9); }
      g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(x, y, w, 4); g.fillRect(x, y, 3, h); g.fillStyle = fr; for (let i = 1; i <= bars; i++) g.fillRect(x + w * i / (bars + 1) - 1.5, y, 3, h); g.fillRect(x, y + h * 0.5 - 1.5, w, 3); g.fillStyle = "rgba(230,224,210,.9)"; g.fillRect(x - 9, y + h + 4, w + 18, 6); g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(x - 9, y + h + 10, w + 18, 4);
    };
    put("siding", ["clad"], X, Y, (g, w, h) => { lay(g, "clad", w, h, 2, 2); up(g => { pane(g, 90, 50, 70, 88, "#ece7dc", 0, 0.45); g.fillStyle = "rgba(60,54,48,.85)"; for (const x of [62, 168]) { g.fillRect(x, 46, 20, 98); g.fillStyle = "rgba(20,18,16,.5)"; for (let i = 0; i < 96; i += 5) g.fillRect(x + 2, 48 + i, 16, 1.6); g.fillStyle = "rgba(60,54,48,.85)"; } grime(g, 0.5); g.fillStyle = "#8f887a"; g.fillRect(0, H - 14, W, 14); })(g); }, 1.6, up(g => g.fillRect(90, 50, 70, 88)));
    put("brick", ["brick"], X, Y, (g, w, h) => { lay(g, "brick", w, h, 2, 2); up(g => { pane(g, 80, 48, 96, 90, "#d6d0c3", 1, 0.3); g.fillStyle = "rgba(120,62,46,.85)"; g.fillRect(70, 36, 116, 8); grime(g); })(g); }, 1.8, up(g => g.fillRect(80, 48, 96, 90)));
    put("apartment", ["brick2"], X, Y, (g, w, h) => { lay(g, "brick2", w, h, 3, 2); up(g => { pane(g, 24, 46, 78, 86, "#d8d2c4", 1, 0.6); pane(g, 152, 46, 78, 86, "#d8d2c4", 1, 0.2); g.fillStyle = "#6b6052"; g.fillRect(0, H - 13, W, 13); })(g); }, 1.6, up(g => { g.fillRect(24, 46, 78, 86); g.fillRect(152, 46, 78, 86); }));
    put("corrugated", ["iron"], X, Y, (g, w, h) => { lay(g, "iron", w, h, 2, 1); blotches(g, w, h, 16, "rgba(122,70,40,.2)", 20, 100); up(g => { grime(g, 0.5); g.fillStyle = "rgba(110,58,34,.3)"; g.fillRect(0, H - 12, W, 12); })(g); }, 2.6);
    // store fronts: big glass with the shelves lit behind it, a plain band on top. one with a canvas awning, one block wall with a roll up door
    const front = (g, base, fascia) => { g.fillStyle = "#3c3a37"; g.fillRect(0, 62, W, 138); for (const [x, w] of [[5, 78], [89, 78], [173, 78]]) { const q = g.createLinearGradient(x, 66, x + 40, 196); q.addColorStop(0, "#93a9b5"); q.addColorStop(0.28, "#51636c"); q.addColorStop(0.6, "#1a2226"); q.addColorStop(1, "#2b3336"); g.fillStyle = q; g.fillRect(x, 67, w, 127); g.fillStyle = "rgba(190,170,130,.13)"; for (let i = 0; i < 4; i++) g.fillRect(x + 4, 112 + i * 20, w - 8, 9); g.fillStyle = "rgba(200,215,225,.12)"; g.beginPath(); g.moveTo(x + 10, 67); g.lineTo(x + 30, 67); g.lineTo(x + 6, 194); g.lineTo(x, 194); g.lineTo(x, 110); g.fill(); g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(x, 67, w, 5); }
      g.fillStyle = "#8d8f90"; g.fillRect(108, 96, 2, 98); g.fillRect(126, 130, 3, 26); g.fillStyle = fascia; g.fillRect(0, 26, W, 34); g.fillStyle = "rgba(255,255,255,.2)"; g.fillRect(0, 26, W, 2); g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(0, 58, W, 7); g.fillStyle = base; g.fillRect(0, H - 9, W, 9); };
    const glass = up(g => { for (const x of [5, 89, 173]) g.fillRect(x, 67, 78, 127); });
    put("stucco", ["plaster"], X, Y, (g, w, h) => { lay(g, "plaster", w, h, 2, 2); up(g => front(g, "#7d766a", "#5f5a52"))(g); }, 1, glass);
    put("awning", ["brick2"], X, Y, (g, w, h) => { lay(g, "brick2", w, h, 3, 2); up(g => { front(g, "#6b5a4c", "#6b2e28"); g.fillStyle = "#74332c"; g.fillRect(0, 40, W, 32); g.fillStyle = "rgba(0,0,0,.16)"; for (let x = 0; x < W; x += 32) g.fillRect(x, 40, 2, 32); g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(0, 40, W, 6); g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(0, 72, W, 9); })(g); }, 1.4, glass);
    put("block", ["plaster"], X, Y, (g, w, h) => { lay(g, "plaster", w, h, 2, 2); up(g => { g.strokeStyle = "rgba(70,64,54,.3)"; g.lineWidth = 1; for (let y = 0, k = 0; y < H; y += 13, k++) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); for (let x = (k % 2) * 13; x < W; x += 26) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 13); g.stroke(); } } g.fillStyle = "#4d5356"; g.fillRect(168, 76, 58, H - 76); g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(168, 76, 58, 5); pane(g, 40, 70, 60, 46, "#55595a", 1); grime(g, 0.45); })(g); }, 1.3, up(g => g.fillRect(40, 70, 60, 46)));
  };
  return T;
})();
