// procedural textures, drawn into canvases at load. no image files to host, and every one tiles.
// each entry is { c: color canvas, n: normal map canvas or null, m: window mask canvas or null }.
"use strict";
const TEX = (() => {
  let seed = 1234567;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  // a tiny see through picture that repeats. on(x, y) is how solid that dot is, 0 to 1. fences, mostly
  function wire(w, h, on) { const d = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = (j * w + i) * 4; d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = 255 * clamp(on(i + 0.5, j + 0.5), 0, 1); } const t = new THREE.DataTexture(d, w, h); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; }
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
  add("siding", W, H, (g, w, h) => {
    g.fillStyle = "#ded8ca"; g.fillRect(0, 0, w, h); noise(g, w, h, 12);
    for (let y = 0; y < h; y += 12) { g.fillStyle = "rgba(0,0,0,.24)"; g.fillRect(0, y, w, 2); g.fillStyle = "rgba(255,255,255,.2)"; g.fillRect(0, y + 2, w, 2); }
    g.fillStyle = "rgba(70,60,46,.45)"; g.fillRect(0, h - 16, w, 16);
  }, 1.4);
  T.clad = T.siding;
  add("brick", W, H, (g, w, h) => {
    g.fillStyle = "#94877a"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 10) for (let x = -32; x < w; x += 28) {
      const v = rnd() * 44 - 22; g.fillStyle = `rgb(${134 + v},${72 + v * 0.6},${54 + v * 0.5})`;
      g.fillRect(x + (y / 10 % 2) * 14, y, 26, 8);
    }
    noise(g, w, h, 14);
  }, 1.8);
  add("stucco", W, H, (g, w, h) => { g.fillStyle = "#cbbd9f"; g.fillRect(0, 0, w, h); noise(g, w, h, 22); }, 1);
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
  }, 1.4);
  add("apartment", W, H, (g, w, h) => {
    g.fillStyle = "#bba685"; g.fillRect(0, 0, w, h); noise(g, w, h, 20);
  }, 1.2);

  // ------------------------------------------------------------ the kit: every door, window and painted board in town, 16 squares on one picture. builds.js cuts them out
  {
    const S = 256, lit = [], open = [], R = (a, b) => a + rnd() * (b - a);
    const Z = typeof FIT !== "undefined" && FIT.small ? 1 : 1.5, c = canvas(S * 4 * Z, S * 4 * Z, (G, w, h) => {      // drawn for 256 a square, blown up to 384 where there's room for it
      G.scale(Z, Z); let k = 0, g = G; const cell = f => { G.save(); G.translate((k & 3) * S, (k >> 2) * S); G.beginPath(); G.rect(0, 0, S, S); G.clip(); f(); G.restore(); k++; };
      const base = (col, n = 0) => { g.fillStyle = col; g.fillRect(0, 0, S, S); for (let i = 0; i < n; i++) { g.fillStyle = `rgba(60,52,40,${R(0.01, 0.06)})`; g.fillRect(R(-20, S), R(-20, S), R(4, 60), R(2, 30)); } };
      const glass = (x, y, W, H, o = {}) => {                // sky on top, dark room under it, blinds pulled some of the way
        const q = g.createLinearGradient(x, y, x + W * 0.35, y + H); q.addColorStop(0, "#a3bac6"); q.addColorStop(0.3, "#5b727e"); q.addColorStop(0.58, o.shop ? "#3d4b50" : "#1b262d"); q.addColorStop(1, o.shop ? "#554f45" : "#2a353b"); g.fillStyle = q; g.fillRect(x, y, W, H);
        if (o.blind) { g.fillStyle = "rgba(216,208,190,.82)"; g.fillRect(x, y, W, H * o.blind); g.fillStyle = "rgba(70,64,54,.42)"; for (let i = 0; i < H * o.blind; i += 7) g.fillRect(x, y + i, W, 1.6); }
        if (o.cur) { g.fillStyle = "rgba(206,196,176,.7)"; for (const s of [0, 1]) { g.beginPath(); const X = x + (s ? W : 0), d = s ? -1 : 1; g.moveTo(X, y); g.lineTo(X + d * W * 0.34, y); g.quadraticCurveTo(X + d * W * 0.26, y + H * 0.6, X + d * W * 0.12, y + H); g.lineTo(X, y + H); g.fill(); } }
        g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(x, y, W, 7); g.fillRect(x, y, 5, H); g.fillStyle = "rgba(215,228,236,.13)"; g.beginPath(); g.moveTo(x + W * 0.5, y); g.lineTo(x + W * 0.72, y); g.lineTo(x + W * 0.3, y + H); g.lineTo(x + W * 0.08, y + H); g.fill();
        if (!o.off) { const X = (k & 3) * S + x, Y = (k >> 2) * S + y, b = (o.blind || 0) * H; lit.push([X, Y, W, H]); if (b < H) open.push([X, Y + b, W, H - b, o.cur, o.shop]); }
      };
      const bev = (x, y, W, H, d = 4) => { g.fillStyle = "rgba(255,255,255,.4)"; g.fillRect(x, y, W, d); g.fillRect(x, y, d, H); g.fillStyle = "rgba(0,0,0,.34)"; g.fillRect(x, y + H - d, W, d); g.fillRect(x + W - d, y, d, H); };
      const sunk = (x, y, W, H, d = 4) => { g.fillStyle = "rgba(0,0,0,.36)"; g.fillRect(x, y, W, d); g.fillRect(x, y, d, H); g.fillStyle = "rgba(255,255,255,.42)"; g.fillRect(x, y + H - d, W, d); g.fillRect(x + W - d, y, d, H); };
      const F = "#efebe1", frame = (x, y, W, H, t = 14) => { g.fillStyle = F; g.fillRect(x, y, W, t); g.fillRect(x, y + H - t, W, t); g.fillRect(x, y, t, H); g.fillRect(x + W - t, y, t, H); bev(x, y, W, H, 3); };
      cell(() => base("#d2cfc8", 0));
      cell(() => { base(F); glass(20, 18, 216, 104, { blind: 0.55 }); glass(20, 134, 216, 104, { cur: 0 }); frame(0, 0, S, S, 18); g.fillStyle = F; g.fillRect(14, 120, 228, 15); bev(14, 120, 228, 15, 3); });
      cell(() => { base(F); glass(14, 16, 110, 224, { cur: 1 }); glass(132, 16, 110, 224, { cur: 1 }); frame(0, 0, S, S, 13); g.fillStyle = F; g.fillRect(122, 10, 12, 236); bev(122, 10, 12, 236, 3); });
      cell(() => {                                          // shop window, with the shelves in it
        base("#3e3d3b"); glass(8, 8, 240, 52); glass(8, 68, 240, 180, { shop: 1 }); g.fillStyle = "#6f7274"; g.fillRect(0, 58, S, 9); bev(0, 0, S, S, 5);
      });
      cell(() => { base("#dcd9d2"); for (const [x, y, W, H] of [[34, 96, 80, 62], [142, 96, 80, 62], [34, 176, 80, 62], [142, 176, 80, 62]]) sunk(x, y, W, H, 5); glass(44, 22, 168, 52); sunk(40, 18, 176, 60, 5); g.fillStyle = "#c9a24a"; g.beginPath(); g.arc(230, 146, 9, 0, 7); g.fill(); g.fillStyle = "rgba(0,0,0,.3)"; g.fillRect(0, 0, S, 5); });
      cell(() => { base("#77797a"); glass(12, 14, 112, 230, { shop: 1 }); glass(132, 14, 112, 230, { shop: 1 }); g.fillStyle = "#8e9091"; g.fillRect(12, 150, 112, 12); g.fillRect(132, 150, 112, 12); g.fillStyle = "#d8d8d4"; g.fillRect(108, 108, 8, 64); g.fillRect(140, 108, 8, 64); g.fillStyle = "rgba(240,236,220,.7)"; g.fillRect(34, 86, 34, 24); bev(0, 0, S, S, 5); });
      cell(() => { base("#dedbd3"); for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) { const x = 8 + i * 61, y = 6 + r * 63; if (r === 0) { glass(x + 5, y + 8, 48, 38); sunk(x + 3, y + 6, 52, 42, 3); } else { g.fillStyle = "rgba(0,0,0,.05)"; g.fillRect(x + 4, y + 7, 50, 44); sunk(x + 4, y + 7, 50, 44, 4); } } for (const y of [63, 126, 189]) { g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(0, y, S, 4); } g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(0, 0, S, 8); });
      cell(() => { base("#b6b8b6"); for (let y = 0; y < S; y += 12) { g.fillStyle = "rgba(0,0,0,.32)"; g.fillRect(0, y, S, 3); g.fillStyle = "rgba(255,255,255,.3)"; g.fillRect(0, y + 4, S, 3); } g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(0, 0, S, 12); g.fillRect(0, 0, 6, S); g.fillRect(250, 0, 6, S); for (let i = 0; i < 20; i++) { g.fillStyle = `rgba(110,74,44,${R(0.03, 0.12)})`; g.fillRect(R(0, S), R(120, S), R(4, 40), R(10, 90)); } });
      cell(() => { base("#bab9b4", 14); sunk(0, 0, S, S, 9); glass(150, 38, 62, 74); g.fillStyle = "#4a4a48"; g.fillRect(216, 140, 22, 8); g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(20, 206, 216, 32); });
      cell(() => { base("#d6d2c8"); g.fillStyle = "#4b4842"; g.fillRect(16, 16, 224, 224); for (let y = 16; y < 240; y += 16) { g.fillStyle = "#dbd7cd"; g.fillRect(16, y, 224, 10); g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(16, y + 8, 224, 2); } bev(0, 0, S, S, 5); });
      cell(() => { base("#a98c66"); for (let x = 0; x < S; x += 32) { const v = R(-18, 18); g.fillStyle = `rgb(${168 + v},${138 + v},${98 + v})`; g.fillRect(x, 0, 30, S); g.fillStyle = "rgba(40,26,14,.6)"; g.fillRect(x + 30, 0, 2, S); for (let i = 0; i < 5; i++) { g.fillStyle = "rgba(70,46,24,.18)"; g.fillRect(x + R(2, 26), R(0, S), 1.5, R(30, 120)); } } });
      cell(() => {                                          // church glass
        base("#c6bca6", 20); sunk(8, 2, 240, 252, 3); g.save(); g.beginPath(); g.moveTo(22, 246); g.lineTo(22, 110); g.quadraticCurveTo(22, 40, 128, 8); g.quadraticCurveTo(234, 40, 234, 110); g.lineTo(234, 246); g.closePath(); g.fillStyle = "#2b2823"; g.fill(); g.clip(); const C = ["#7c2f45", "#33508c", "#a87a2c", "#3d7050", "#5a3f86", "#a6492c"]; for (let y = 4; y < 250; y += 30) for (let x = 24; x < 236; x += 30) { g.fillStyle = C[rnd() * 6 | 0]; g.fillRect(x, y, 26, 26); g.fillStyle = "rgba(255,255,255,.13)"; g.fillRect(x, y, 26, 8); } g.fillStyle = "#cfc6ae"; g.fillRect(122, 0, 12, 256); g.fillRect(22, 128, 214, 9); g.restore(); lit.push([(k & 3) * S + 40, (k >> 2) * S + 60, 176, 180]);
      });
      cell(() => { base("#565c60"); for (let i = 0; i < 4; i++) glass(5 + i * 63, 6, 57, 244, { blind: i % 2 ? 0.3 : 0 }); });
      cell(() => { base("#c3c5c4"); g.fillStyle = "#1b1c1d"; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.fillStyle = "#4c4f50"; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 100, i * 1.257, i * 1.257 + 0.7); g.fill(); } g.strokeStyle = "#8b8e8e"; g.lineWidth = 3; for (const r of [28, 52, 76, 100]) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } g.fillStyle = "#77797a"; g.beginPath(); g.arc(128, 128, 16, 0, 7); g.fill(); });
      cell(() => { base("#6b6a64"); for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) glass(8 + x * 61, 8 + y * 82, 55, 76, { blind: (x * 3 + y) % 5 === 0 ? 1 : 0 }); });
      cell(() => { base("#cfd8da", 8); bev(0, 0, S, S, 10); });
    });
    // bumps for the panels, slats and trim. the glass gets left flat
    const small = canvas(S * 4, S * 4, g => { g.drawImage(c, 0, 0, S * 4, S * 4); g.fillStyle = "#8a8a8a"; for (const l of lit) g.fillRect(...l); });
    T.kit = { c, n: normals(small, 1.6), m: canvas(S * 4, S * 4, (g, w, h) => { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.fillStyle = "#f00"; for (const l of lit) g.fillRect(...l); for (const [x, y, W, H, cur, shop] of open) { g.fillStyle = shop ? "#fff" : "#ff0"; g.beginPath(); if (cur) { g.moveTo(x + W * 0.34, y); g.lineTo(x + W * 0.66, y); g.quadraticCurveTo(x + W * 0.74, y + H * 0.6, x + W * 0.88, y + H); g.lineTo(x + W * 0.12, y + H); g.quadraticCurveTo(x + W * 0.26, y + H * 0.6, x + W * 0.34, y); } else g.rect(x, y, W, H); g.fill(); } }) };
  }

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

  // what holds a boomont street together, 16 m a tile. red is the black tar the city pours in the cracks, green is a slab that gave up, blue is pebbles
  T.tar = { c: canvas(1024, 1024, (g, w, h) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "lighter"; g.lineCap = "round";
    const im = g.getImageData(0, 0, w, h); for (let i = 0; i < w * h; i++) im.data[i * 4 + 2] = 60 + rnd() * 135 | 0; g.putImageData(im, 0, 0);
    const seg = (a, b, col, lw) => wrap(w, h, (ox, oy) => { if (Math.max(a[0], b[0]) + ox < -20 || Math.min(a[0], b[0]) + ox > w + 20 || Math.max(a[1], b[1]) + oy < -20 || Math.min(a[1], b[1]) + oy > h + 20) return; g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(a[0] + ox, a[1] + oy); g.lineTo(b[0] + ox, b[1] + oy); g.stroke(); });
    // it wanders, it forks, and whoever ran the tar wand didn't have a steady hand
    const go = (x, y, a, n, d) => { const a0 = a; let lw = 3.6 + rnd() * 2.4; for (let k = 0; k < n; k++) { a += (rnd() - 0.5) * 1.5 + (a0 - a) * 0.3; const l = 7 + rnd() * 9, q = [x + Math.cos(a) * l, y + Math.sin(a) * l]; lw = clamp(lw + (rnd() - 0.5) * 2.2, 2.2, 7); if (rnd() > 0.03) seg([x, y], q, "rgb(255,0,0)", lw); [x, y] = q; if (d && k > 5 && rnd() < 0.055) go(x, y, a0 + (rnd() < 0.5 ? -1 : 1) * (0.8 + rnd() * 0.7), n * 0.6 | 0, d - 1); } };
    for (let i = 0; i < 11; i++) go((i % 4 + rnd()) * w / 4, ((i >> 2) + rnd()) * h / 4, rnd() * 7, 22 + rnd() * 22 | 0, 2);
    // shattered: a crooked grid of chunks
    const N = 17, pt = Array.from({ length: N * N }, () => [rnd() * 0.85, rnd() * 0.85]), at = (i, j) => { const q = pt[(j + N) % N * N + (i + N) % N]; return [(i + q[0]) * w / N, (j + q[1]) * h / N]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (const [u, v] of [[1, 0], [0, 1], [1, 1]]) { if (rnd() < (u && v ? 0.7 : 0.12)) continue; let a = at(i, j); const b = at(i + u, j + v), lw = 1.4 + rnd() * 2.4; for (let k = 1; k <= 5; k++) { const t = k / 5, e = k < 5 ? 9 : 0, q = [lerp(a[0], b[0], 1 / (6 - k)) + (rnd() - 0.5) * e, lerp(a[1], b[1], 1 / (6 - k)) + (rnd() - 0.5) * e]; seg(a, q, "rgb(0,230,0)", lw); a = q; } }
    g.globalCompositeOperation = "source-over";
  }), n: null, m: null };

  // ------------------------------------------------------------ photos of real stuff
  // scans from poly haven (cc0, list in CREDITS.md) go under the windows and paint lines drawn here. if they don't load, the drawn ones above stay
  T.scans = async () => {
    const im = {}; await Promise.all("asphalt grass grass2 concrete shingle tar brick brick2 brick3 brick4 clad plaster iron".split(" ").map(async n => { try { im[n] = await createImageBitmap(await (await LOAD.get("m/" + n + ".webp")).blob()); } catch (e) { console.warn("no scan", n, e); } }));
    const lay = (g, n, w, h, nx, ny) => { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) g.drawImage(im[n], i * w / nx, j * h / ny, w / nx, h / ny); };
    const put = (name, need, w, h, draw, bump, mask) => { if (need.every(n => im[n])) add(name, w, h, draw, bump, mask); };
    put("asphalt", ["asphalt"], 1024, 1024, (g, w, h) => lay(g, "asphalt", w, h, 3, 3), 1.8);
    put("grass", ["grass", "grass2"], 1024, 1024, (g, w, h) => { lay(g, "grass", w, h, 6, 6); g.globalAlpha = 0.45; lay(g, "grass2", w, h, 5, 5); g.globalAlpha = 1; }, 2);
    put("concrete", ["concrete"], 512, 512, (g, w, h) => { lay(g, "concrete", w, h, 1, 1); g.strokeStyle = "rgba(48,44,38,.75)"; g.lineWidth = 5; g.strokeRect(0, 0, w, h); g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); }, 2.2);
    put("shingle", ["shingle"], 1024, 1024, (g, w, h) => lay(g, "shingle", w, h, 1, 1), 1.6);
    put("gravel", ["tar"], 512, 512, (g, w, h) => { lay(g, "tar", w, h, 3, 3); g.strokeStyle = "rgba(40,38,34,.3)"; g.lineWidth = 3; for (let x = 0; x < w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }, 1.4);
    put("metal", ["iron"], 512, 512, (g, w, h) => { lay(g, "iron", w, h, 1, 1); blotches(g, w, h, 12, "rgba(120,72,40,.16)", 30, 120); for (let x = 0; x < w; x += 64) { g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x, 0, 5, h); g.fillStyle = "rgba(0,0,0,.42)"; g.fillRect(x + 6, 0, 7, h); } }, 2);
    // walls: twice the size of the drawn ones, still 4 m wide and a floor tall
    const X = W * 2, Y = H * 2, up = f => (g, w, h) => { g.save(); g.scale(2, 2); f(g, W, H); g.restore(); };
    put("clad", ["clad"], X, Y, (g, w, h) => { lay(g, "clad", w, h, 2, 2); }, 1.6);      // the old siding. ryan's and the family's houses still wear it
    // lap siding: boards 8 inches tall. each one leans out at the bottom and drops a shadow on the one under it. the bumps come from their own picture, or the shadows would turn into dents
    if (im.plaster) {
      const N = 16, B = Y / N, seams = Array.from({ length: N }, (_, i) => i % 5 < 3 ? [rnd() * X] : []), each = f => { for (let i = 0; i < N; i++) f(i * B, i); }, tone = Array.from({ length: N }, () => (rnd() - 0.5) * 9);
      T.siding = { m: null, c: canvas(X, Y, g => {
        each((y, i) => { const t = tone[i], q = g.createLinearGradient(0, y, 0, y + B); for (const [k, v] of [[0, 128], [0.1, 170], [0.24, 214], [0.5, 226], [0.86, 234], [0.93, 244], [0.94, 150], [1, 112]]) q.addColorStop(k, `rgb(${v + t | 0},${v + t - 6 | 0},${v + t - 16 | 0})`); g.fillStyle = q; g.fillRect(0, y, X, B); for (const x of seams[i]) { g.fillStyle = "rgba(60,54,44,.55)"; g.fillRect(x, y + 4, 1.5, B - 6); } });
        g.globalAlpha = 0.16; lay(g, "plaster", X, Y, 1, 1); g.globalAlpha = 1; noise(g, X, Y, 9); for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(96,84,62,${0.02 + rnd() * 0.05})`; g.fillRect(rnd() * X, rnd() * Y, 2 + rnd() * 9, 20 + rnd() * 90); }
      }), n: normals(canvas(X, Y, g => each((y, i) => { const q = g.createLinearGradient(0, y, 0, y + B); q.addColorStop(0, "#404040"); q.addColorStop(0.92, "#c8c8c8"); q.addColorStop(1, "#404040"); g.fillStyle = q; g.fillRect(0, y, X, B); for (const x of seams[i]) { g.fillStyle = "#404040"; g.fillRect(x, y, 1.5, B * 0.92); } })), 1.5) };
    }
    // cut stone, every block its own color and rounded off at the edges
    put("stone", ["plaster"], X, Y, (g, w, h) => {
      lay(g, "plaster", w, h, 1, 1); g.fillStyle = "rgba(112,104,90,.6)"; g.fillRect(0, 0, w, h); const bh = h / 8;
      for (let r = 0; r < 8; r++) { let x = r % 2 ? -w / 8 : 0; const cuts = [0.27, 0.2, 0.31, 0.22]; for (let k = 0; k < 4; k++) { const bw = cuts[(k + r) % 4] * w, v = 176 + rnd() * 44, warm = 10 + rnd() * 18; for (const ox of [0, w]) { const L = x + ox + 2, T_ = r * bh + 2, WW = bw - 4, HH = bh - 4; g.fillStyle = `rgba(${v},${v - warm * 0.45},${v - warm * 1.5},.8)`; g.beginPath(); g.roundRect(L, T_, WW, HH, 5); g.fill(); g.fillStyle = "rgba(255,250,236,.3)"; g.fillRect(L + 4, T_, WW - 8, 3); g.fillRect(L, T_ + 4, 2, HH - 8); g.fillStyle = "rgba(48,40,28,.3)"; g.fillRect(L + 4, T_ + HH - 3, WW - 8, 3); g.fillRect(L + WW - 3, T_ + 4, 3, HH - 8); } x += bw; } }
      blotches(g, w, h, 40, "rgba(80,70,50,.13)", 10, 46); noise(g, w, h, 26); }, 1.5);
    // office glass: sky fading down every pane, metal between them, a ceiling with the lights off
    { const pane = f => { for (let x = 12; x < X; x += 128) f(x, 68, 104, 304); }; put("office", ["iron"], X, Y, (g, w, h) => {
      lay(g, "iron", w, h, 1, 1); g.fillStyle = "rgba(120,130,138,.5)"; g.fillRect(0, 0, w, h);
      pane((x, y, W, H) => { const q = g.createLinearGradient(x, y, x + W * 0.7, y + H); q.addColorStop(0, "#8fb2c8"); q.addColorStop(0.28, "#4d7086"); q.addColorStop(0.6, "#243a49"); q.addColorStop(1, "#4a6a7e"); g.fillStyle = q; g.fillRect(x, y, W, H); g.fillStyle = "rgba(6,12,18,.55)"; g.fillRect(x, y, W, 9); g.fillRect(x, y, 5, H); g.fillStyle = "rgba(220,232,240,.1)"; g.beginPath(); g.moveTo(x + W * 0.55, y); g.lineTo(x + W * 0.8, y); g.lineTo(x + W * 0.3, y + H); g.lineTo(x + W * 0.05, y + H); g.fill(); g.strokeStyle = "rgba(26,30,33,.9)"; g.lineWidth = 3; g.strokeRect(x - 1.5, y - 1.5, W + 3, H + 3); g.strokeStyle = "rgba(255,255,255,.4)"; g.lineWidth = 2; g.strokeRect(x - 5, y - 5, W + 10, H + 10); });
      g.fillStyle = "rgba(0,0,0,.34)"; g.fillRect(0, Y - 44, w, 9); g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(0, Y - 35, w, 3); g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(0, 48, w, 4);
    }, 0.7, g => pane((x, y, W, H) => g.fillRect(x, y, W, H))); }
    put("brick", ["brick"], X, Y, (g, w, h) => { lay(g, "brick", w, h, 2, 2); }, 1.8);
    put("apartment", ["brick4"], X, Y, (g, w, h) => { lay(g, "brick4", w, h, 2, 2); }, 1.5);
    put("corrugated", ["iron"], X, Y, (g, w, h) => { lay(g, "iron", w, h, 2, 1); blotches(g, w, h, 16, "rgba(122,70,40,.11)", 20, 100); }, 2.6);
    put("stucco", ["plaster"], X, Y, (g, w, h) => { lay(g, "plaster", w, h, 2, 2); }, 1);
    put("awning", ["brick3"], X, Y, (g, w, h) => lay(g, "brick3", w, h, 1, 1), 1.8);
// painted cinder block. every one a shade off from the next, and the lines between them are dug in
    put("block", ["plaster"], X, Y, (g, w, h) => {
      lay(g, "plaster", w, h, 2, 2); const bw = w / 10, bh = h / 16; for (let r = 0; r < 16; r++) for (let k = -1; k < 10; k++) { const x = (k + r % 2 / 2) * bw, y = r * bh; if (k < 0 && !(r % 2)) continue; const v = k < 0 ? 0.5 : rnd(); if (k >= 0 && !(r % 2 && k === 9)) { g.fillStyle = v < 0.5 ? `rgba(70,60,44,${(0.5 - v) * 0.3})` : `rgba(255,248,230,${(v - 0.5) * 0.3})`; g.fillRect(x, y, bw, bh); } }
      for (let r = 0; r < 16; r++) { g.fillStyle = "rgba(74,66,54,.5)"; g.fillRect(0, r * bh, w, 2); g.fillStyle = "rgba(255,250,238,.3)"; g.fillRect(0, r * bh + 2, w, 1.5); for (let k = 0; k < 10; k++) { const x = (k + r % 2 / 2) * bw; g.fillStyle = "rgba(74,66,54,.46)"; g.fillRect(x, r * bh, 2, bh); g.fillStyle = "rgba(255,250,238,.24)"; g.fillRect(x + 2, r * bh, 1.5, bh); } }
      blotches(g, w, h, 18, "rgba(90,78,56,.1)", 16, 70); }, 1.7);
  };
  // HELL, with the two Ls stacked where a third letter would go. blocks instead of a font, so the little Ls come out nearly as heavy as the big letters.
  // centered on x, y. h is how tall, w is how wide one letter is, gap goes between them. hellWide is how wide the whole thing comes out
  T.hellWide = (w, gap) => w * 3 + gap * 2;
  T.hell = (g, x, y, h, w, gap, col) => {
    const s = w * 0.3, t = h * 0.19, f = h * 0.155, X = x - T.hellWide(w, gap) / 2, Y = y - h / 2, E = X + w + gap, L = E + w + gap, r = (x, y, w, h) => g.fillRect(x, y, w, h), l = h * 0.435; g.fillStyle = col;
    r(X, Y, s, h); r(X + w - s, Y, s, h); r(X + s - 1, Y + (h - t) / 2, w - s * 2 + 2, t);
    r(E, Y, s, h); r(E + s - 1, Y, w - s + 1, t); r(E + s - 1, Y + (h - t) / 2, w * 0.9 - s + 1, t); r(E + s - 1, Y + h - t, w - s + 1, t);
    for (const [y, k] of [[Y, 0.93], [Y + h - l, 1]]) { r(L, y, s, l); r(L + s - 1, y + l - f, w * k - s + 1, f); }
  };
  // a name in whatever font is set, f px tall and centered like fillText. if it starts with HELL that word gets the stacked Ls, so the car wash matches the store
  T.wire = wire;
  const HL = /^HELL\b/; T.nameWide = (g, n, f) => HL.test(n) ? T.hellWide(f * 0.5, f * 0.1) + g.measureText(n.slice(4)).width : g.measureText(n).width;
  T.name = (g, n, x, y, f) => { if (!HL.test(n)) return g.fillText(n, x, y); const w = T.hellWide(f * 0.5, f * 0.1), W = T.nameWide(g, n, f), was = g.textAlign; T.hell(g, x - W / 2 + w / 2, y - f * 0.01, f * 0.71, f * 0.5, f * 0.1, g.fillStyle); g.textAlign = "left"; g.fillText(n.slice(4), x - W / 2 + w, y); g.textAlign = was; };
  return T;
})();
