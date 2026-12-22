// procedural textures, drawn into canvases at load. no image files to host, and every one tiles.
"use strict";
const TEX = (() => {
  let seed = 1234567;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function canvas(w, h, draw) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    return c;
  }
  function noise(g, w, h, n, alpha, light, dark, size = 1) {
    for (let i = 0; i < n; i++) {
      g.fillStyle = rnd() < 0.5 ? `rgba(255,255,255,${alpha * rnd() * light})` : `rgba(0,0,0,${alpha * rnd() * dark})`;
      g.fillRect(rnd() * w, rnd() * h, size, size);
    }
  }
  function blotches(g, w, h, n, col, rmin, rmax) {
    for (let i = 0; i < n; i++) {
      const x = rnd() * w, y = rnd() * h, r = rmin + rnd() * (rmax - rmin);
      for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {   // wrap so it tiles
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
  }

  const src = {
    // ground, 1 tile = 16 m
    grass: canvas(256, 256, (g, w, h) => {
      g.fillStyle = "#6f8a4a"; g.fillRect(0, 0, w, h);
      blotches(g, w, h, 26, "rgba(60,80,30,.35)", 14, 40);
      blotches(g, w, h, 18, "rgba(150,160,90,.25)", 10, 30);
      noise(g, w, h, 9000, 0.35, 0.6, 1, 1);
    }),
    // asphalt, 1 tile = 8 m
    asphalt: canvas(256, 256, (g, w, h) => {
      g.fillStyle = "#4a4b4e"; g.fillRect(0, 0, w, h);
      blotches(g, w, h, 14, "rgba(30,30,32,.35)", 10, 40);
      noise(g, w, h, 14000, 0.5, 0.8, 1, 1);
      g.strokeStyle = "rgba(25,25,25,.45)"; g.lineWidth = 1;
      for (let i = 0; i < 5; i++) {                                         // cracks
        let x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 8; k++) { x += (rnd() - 0.5) * 24; y += (rnd() - 0.5) * 24; g.lineTo(x, y); }
        g.stroke();
      }
    }),
    // sidewalk, 1 tile = 3 m
    concrete: canvas(128, 128, (g, w, h) => {
      g.fillStyle = "#b9b5aa"; g.fillRect(0, 0, w, h);
      noise(g, w, h, 3000, 0.3, 0.8, 0.8, 1);
      g.strokeStyle = "rgba(90,85,78,.6)"; g.lineWidth = 2;
      g.strokeRect(0, 0, w, h); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    }),
    water: canvas(256, 256, (g, w, h) => {
      g.fillStyle = "#35627e"; g.fillRect(0, 0, w, h);
      blotches(g, w, h, 20, "rgba(80,130,160,.3)", 10, 40);
      g.strokeStyle = "rgba(180,215,230,.18)"; g.lineWidth = 1.5;
      for (let i = 0; i < 40; i++) { const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6, y - 3, x + 12, y); g.stroke(); }
    }),
    dirt: canvas(128, 128, (g, w, h) => { g.fillStyle = "#8a7a5c"; g.fillRect(0, 0, w, h); noise(g, w, h, 4000, 0.4, 0.7, 1, 2); }),
    lot: canvas(128, 128, (g, w, h) => {                                    // parking lot, 1 tile = 6 m
      g.fillStyle = "#5a5b5d"; g.fillRect(0, 0, w, h); noise(g, w, h, 4000, 0.4, 0.8, 1, 1);
      g.fillStyle = "rgba(235,235,225,.7)"; g.fillRect(0, 0, 3, h * 0.55); g.fillRect(w / 2, 0, 3, h * 0.55);
    }),

    // roofs, 1 tile = 6 m
    shingle: canvas(128, 128, (g, w, h) => {
      g.fillStyle = "#6b625a"; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 8) for (let x = -8; x < w; x += 12) {
        const v = 80 + rnd() * 50 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 12})`;
        g.fillRect(x + (y / 8 % 2) * 6, y, 11, 7);
      }
      noise(g, w, h, 1500, 0.4, 0.5, 1, 1);
    }),
    gravel: canvas(128, 128, (g, w, h) => {
      g.fillStyle = "#a4a29d"; g.fillRect(0, 0, w, h); noise(g, w, h, 5000, 0.18, 0.8, 1, 1);
      blotches(g, w, h, 6, "rgba(60,60,55,.12)", 10, 30);
      g.strokeStyle = "rgba(0,0,0,.08)"; g.lineWidth = 1; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    }),
    metal: canvas(128, 128, (g, w, h) => {
      g.fillStyle = "#9aa0a3"; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 8) { g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(x, 0, 2, h); g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(x + 4, 0, 2, h); }
      noise(g, w, h, 1500, 0.3, 0.5, 1, 1);
    }),

    // walls. one tile = 4 m wide, 1 floor (3.2 m) tall, so windows line up with floors
    siding: canvas(128, 102, (g, w, h) => {
      g.fillStyle = "#e6dfcf"; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 6) { g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(0, y, w, 1); }
      window_(g, 40, 26, 46, 40, "#2c3a44", "#f4f1e8");
    }),
    brick: canvas(128, 102, (g, w, h) => {
      g.fillStyle = "#8d4a36"; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 6) for (let x = -8; x < w; x += 16) {
        const v = rnd() * 30 - 15; g.fillStyle = `rgb(${150 + v},${78 + v / 2},${58 + v / 2})`;
        g.fillRect(x + (y / 6 % 2) * 8, y, 15, 5);
      }
      window_(g, 36, 24, 56, 44, "#26323a", "#d8d2c4");
    }),
    stucco: canvas(128, 102, (g, w, h) => {                                // shopfront
      g.fillStyle = "#d9cdb4"; g.fillRect(0, 0, w, h); noise(g, w, h, 2500, 0.3, 0.6, 0.8, 1);
      g.fillStyle = "#2a3a46"; g.fillRect(6, 30, w - 12, 64);
      g.fillStyle = "rgba(255,255,255,.18)"; g.beginPath(); g.moveTo(10, 94); g.lineTo(50, 30); g.lineTo(64, 30); g.lineTo(24, 94); g.fill();
      g.fillStyle = "#8a3b2b"; g.fillRect(0, 18, w, 10);
    }),
    office: canvas(128, 102, (g, w, h) => {
      g.fillStyle = "#7f8b92"; g.fillRect(0, 0, w, h);
      for (let x = 4; x < w; x += 31) {
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#5d7f99"); gr.addColorStop(1, "#2b4458");
        g.fillStyle = gr; g.fillRect(x, 14, 27, 80);
        g.fillStyle = "rgba(255,255,255,.15)"; g.fillRect(x, 14, 8, 80);
      }
    }),
    corrugated: canvas(128, 102, (g, w, h) => {
      g.fillStyle = "#a9aaa4"; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 6) { g.fillStyle = "rgba(255,255,255,.2)"; g.fillRect(x, 0, 2, h); g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(x + 3, 0, 2, h); }
      g.fillStyle = "rgba(120,60,40,.25)"; g.fillRect(0, h - 8, w, 8);                       // rust line
    }),
    stone: canvas(128, 102, (g, w, h) => {                                 // churches
      g.fillStyle = "#cfc6b3"; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 12) for (let x = -12; x < w; x += 24) { g.strokeStyle = "rgba(0,0,0,.15)"; g.strokeRect(x + (y / 12 % 2) * 12, y, 24, 12); }
      g.fillStyle = "#3b4a6b"; g.beginPath(); g.moveTo(52, 90); g.lineTo(52, 40); g.arc(64, 40, 12, Math.PI, 0); g.lineTo(76, 90); g.fill();
    }),
    apartment: canvas(128, 102, (g, w, h) => {
      g.fillStyle = "#cbb79a"; g.fillRect(0, 0, w, h); noise(g, w, h, 2000, 0.3, 0.6, 0.8, 1);
      window_(g, 12, 24, 40, 42, "#2c3a44", "#efe9da"); window_(g, 76, 24, 40, 42, "#2c3a44", "#efe9da");
      g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, h - 4, w, 4);
    }),
  };
  function window_(g, x, y, w, h, glass, frame) {
    g.fillStyle = frame; g.fillRect(x - 3, y - 3, w + 6, h + 6);
    g.fillStyle = glass; g.fillRect(x, y, w, h);
    g.fillStyle = "rgba(255,255,255,.2)"; g.fillRect(x, y, w * 0.35, h);
    g.fillStyle = frame; g.fillRect(x + w / 2 - 1, y, 2, h);
  }

  // top down car sprite used on the roof of every car box. white body so instance colors tint it
  src.carTop = canvas(64, 128, (g, w, h) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#1c252c"; g.fillRect(8, 30, w - 16, 18);                 // windshield
    g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(9, 50, w - 18, 36);         // roof shade
    g.fillStyle = "#1c252c"; g.fillRect(10, 90, w - 20, 12);                // rear glass
    g.fillStyle = "#fff6c0"; g.fillRect(6, 0, 14, 5); g.fillRect(w - 20, 0, 14, 5);
    g.fillStyle = "#b02018"; g.fillRect(6, h - 4, 14, 4); g.fillRect(w - 20, h - 4, 14, 4);
  });
  src.truckTop = canvas(64, 128, (g, w, h) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#3d5a80"; g.fillRect(0, 0, w, 30);
    g.fillStyle = "#1c252c"; g.fillRect(6, 6, w - 12, 10);
    g.strokeStyle = "rgba(0,0,0,.2)"; g.lineWidth = 2; g.strokeRect(2, 32, w - 4, h - 34);
  });
  src.carSide = canvas(64, 32, (g, w, h) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#1c252c"; g.fillRect(14, 3, 36, 11);
    g.fillStyle = "#111"; g.beginPath(); g.arc(13, h, 7, 0, 7); g.arc(51, h, 7, 0, 7); g.fill();
  });

  return src;
})();
