// mission 1: porch gator. based on the june 2024 story about a young gator on a doormat near the port.
// pick it up, get the fishing hook out at the vet on dowlen, turn it loose in a bayou.
"use strict";
{
  const panel = document.createElement("div");
  panel.id = "mission";
  panel.innerHTML = '<div id="m-title"></div><div id="m-obj"></div><div id="m-meter" hidden><span>gator</span><i><b></b></i></div><div id="m-time"></div>';
  document.body.appendChild(panel);
  const css = document.createElement("style");
  css.textContent = `
    #mission { z-index: 2; position: fixed; left: 50%; top: calc(14px + env(safe-area-inset-top,0px)); transform: translateX(-50%);
      width: min(440px, calc(100vw - 260px)); min-width: 220px; color: #f2efe6; font: 600 14px/1.4 ui-monospace, Menlo, monospace;
      text-shadow: 0 1px 0 #000, 0 0 6px #000; text-align: center; pointer-events: none; }
    #m-title { color: #9be37a; font-size: 13px; text-transform: lowercase; }
    #m-obj { font-size: 16px; margin-top: 2px; }
    #m-meter { display: flex; align-items: center; gap: 8px; justify-content: center; margin-top: 6px; font-size: 12px; }
    #m-meter[hidden] { display: none; }
    #m-meter i { display: block; width: 160px; height: 9px; background: rgba(0,0,0,.55); border: 1px solid rgba(255,255,255,.35); }
    #m-meter b { display: block; height: 100%; width: 0; background: #9be37a; transition: width .2s; }
    #m-time { margin-top: 4px; font-size: 18px; color: #ffcf3f; }
    #cash { z-index: 2; position: fixed; right: 16px; top: calc(200px + env(safe-area-inset-top,0px)); color: #9be37a;
      font: 700 22px ui-monospace, Menlo, monospace; text-shadow: 0 2px 0 #000; pointer-events: none; }
    @media (max-width: 640px) { #mission { top: auto; bottom: 160px; width: calc(100vw - 32px); } }
  `;
  document.head.appendChild(css);
  const cashEl = document.createElement("div"); cashEl.id = "cash"; document.body.appendChild(cashEl);

  let cash = 0;
  try { cash = +localStorage.getItem("gtb-cash") || 0; } catch (e) {}
  const showCash = () => { cashEl.textContent = "$" + cash.toLocaleString(); };
  showCash();

  const M = { stage: 0, target: null, label: "", calm: 0, timer: 0, wait: 0, spots: null, bayou: "" };
  const STAGE_COLOR = ["#ffcf3f", "#9be37a", "#5fc7ff", "#5fc7ff"];

  // snap a point to the nearest drivable road, used for every marker
  function onNearestRoad(x, y, rad = 300) {
    const n = nearestRoad(x, y, rad);
    if (!n) return [x, y];
    const s = n.s, dx = s.bx - s.ax, dy = s.by - s.ay, L2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (y - s.ay) * dy) / L2));
    return [s.ax + dx * t, s.ay + dy * t];
  }

  hooks.ready.push(() => {
    const poi = (re, fx, fy) => MAP.pois.find(p => re.test(p.n) || re.test(p.k)) || { x: fx, y: fy };
    const shelter = poi(/^amenity:animal_shelter$/, 91, -1387);
    const vet = MAP.pois.find(p => /veterinary/.test(p.k) && /dowlen/i.test(p.n)) || { x: -6431, y: -1516 };
    // the porch: a small house southeast of downtown, toward the port
    let porch = null, best = Infinity;
    for (const b of MAP.buildings) {
      if (b.h > 4.5) continue;
      const w = b.bb[2] - b.bb[0], h = b.bb[3] - b.bb[1];
      if (w * h > 400 || w * h < 60) continue;
      const d = Math.hypot(b.cx - 1050, b.cy - 1500);
      if (d < best) { best = d; porch = b; }
    }
    // the release spot: the closest bayou to the vet that a road actually touches
    let rel = null; best = Infinity;
    for (const r of MAP.rivers) {
      if (!r.n || !/bayou/i.test(r.n)) continue;
      for (let i = 0; i < r.p.length; i += 2) {
        const d = Math.hypot(r.p[i] - vet.x, r.p[i + 1] - vet.y);
        if (d < best && d > 900 && nearestRoad(r.p[i], r.p[i + 1], 25)) { best = d; rel = { x: r.p[i], y: r.p[i + 1], n: r.n }; }
      }
    }
    M.spots = {
      job: onNearestRoad(shelter.x, shelter.y),
      porch: onNearestRoad(porch ? porch.cx : 1050, porch ? porch.cy : 1500),
      vet: onNearestRoad(vet.x, vet.y),
      bayou: rel ? onNearestRoad(rel.x, rel.y, 40) : onNearestRoad(-7000, 0),
    };
    M.bayou = rel ? rel.n.toLowerCase() : "the bayou";
    setStage(0);
  });

  function setStage(s) {
    M.stage = s;
    const sp = M.spots;
    const T = { 0: ["odd job", "animal control is short a truck. head over there.", sp.job],
                1: ["porch gator", "someone found a gator on their doormat near the port. go get it.", sp.porch],
                2: ["porch gator", "it's got a fishing hook in its mouth. vet on dowlen. drive nice.", sp.vet],
                3: ["porch gator", "hook's out. turn it loose at " + M.bayou + ".", sp.bayou] }[s];
    $("m-title").textContent = T[0];
    $("m-obj").textContent = T[1];
    M.target = T[2];
    $("m-meter").hidden = s < 2;
    if (s === 2) M.timer = Math.round(Math.hypot(sp.vet[0] - car.x, sp.vet[1] - car.y) / 16 + 30);
    if (s !== 2) $("m-time").textContent = "";
  }

  function fail(why) {
    flash("mission failed", 3);
    $("m-obj").textContent = why;
    $("m-meter").hidden = true; $("m-time").textContent = "";
    M.target = null; M.wait = 5; M.after = 0;
  }

  // anything rough makes the gator angrier
  window.npcEvents.push((type, v) => {
    if (M.stage < 2) return;
    if (type === "crash") M.calm += Math.min(40, v * 3);
    if (type === "ped") M.calm += 30;
  });

  let lastShake = 0;
  hooks.step.push(dt => {
    if (!M.spots) return;
    if (M.wait > 0) {
      if ((M.wait -= dt) <= 0) setStage(M.after);
      return;
    }
    const sp = Math.hypot(car.vx, car.vy);
    if (M.stage >= 2) {
      if (shake > lastShake + 2) M.calm += shake * 2.2;              // hit a wall
      if (sp > 29) M.calm += 5 * dt;                                 // over about 65 mph
      if (keys.hb && sp > 8) M.calm += 9 * dt;                       // sliding around
      M.calm = Math.max(0, M.calm - 2.5 * dt);
      if (M.calm >= 100) return fail("the gator got loose in the cab. you bailed. it's animal control's truck now.");
      if (M.stage === 2 && (M.timer -= dt) <= 0) return fail("too slow. the hook's fine, you're fired.");
    }
    lastShake = shake;
    if (!M.target) return;
    const d = Math.hypot(M.target[0] - car.x, M.target[1] - car.y);
    if (d < 7 && sp < 4) {
      if (M.stage === 0) { flash("porch gator", 2); setStage(1); }
      else if (M.stage === 1) { flash("gator loaded", 1.6); M.calm = 15; setStage(2); }
      else if (M.stage === 2) { flash("hook's out", 1.6); setStage(3); }
      else if (M.stage === 3) {
        const pay = 500 + Math.max(0, Math.round((60 - M.calm) * 10));
        cash += pay; showCash();
        try { localStorage.setItem("gtb-cash", cash); } catch (e) {}
        flash("mission passed\n$" + pay, 3.5);
        $("m-obj").textContent = "gator's home. it didn't say thanks.";
        $("m-meter").hidden = true; $("m-time").textContent = ""; M.target = null; M.wait = 6; M.after = 0;
      }
    }
  });

  hooks.hud.push(() => {
    if (M.stage >= 2 && M.target) {
      const b = $("m-meter").querySelector("b"), c = Math.min(100, M.calm);
      b.style.width = c + "%";
      b.style.background = c > 70 ? "#ff5a3c" : c > 40 ? "#ffcf3f" : "#9be37a";
    }
    if (M.target && M.stage !== 2) {
      const d = Math.hypot(M.target[0] - car.x, M.target[1] - car.y), mi = d / 1609.34;
      $("m-time").textContent = mi >= 0.1 ? mi.toFixed(1) + " mi" : Math.round(d * 3.28) + " ft";
    }
    if (M.stage === 2 && M.target) {
      const t = Math.max(0, Math.ceil(M.timer)), d = Math.hypot(M.target[0] - car.x, M.target[1] - car.y) / 1609.34;
      $("m-time").textContent = Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0") + "  \u00b7  " + d.toFixed(1) + " mi";
    }
  });

  // the marker and the gator are drawn in 3d by render3d.js

  // arrow at the car pointing to the target, blip on the minimap
  hooks.screen.push(() => {
    if (!M.target || bigMap) return;
    const dx = M.target[0] - car.x, dy = M.target[1] - car.y, d = Math.hypot(dx, dy);
    const col = STAGE_COLOR[M.stage];
    if (d > 25) {
      const [cx, cy] = toScreen(car.x, car.y), ang = Math.atan2(dy, dx), r = 7.5 * scale + 16;
      ctx.save(); ctx.translate(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r); ctx.rotate(ang);
      ctx.fillStyle = col; ctx.strokeStyle = "#000"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-7, -8); ctx.lineTo(-3, 0); ctx.lineTo(-7, 8); ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.restore();
    }
    if (miniView) {
      const { R, cx, cy, zoom } = miniView;
      let bx = dx * miniS * zoom, by = dy * miniS * zoom;
      const bl = Math.hypot(bx, by);
      if (bl > R - 7) { bx *= (R - 7) / bl; by *= (R - 7) / bl; }
      ctx.fillStyle = col; ctx.strokeStyle = "#000"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx + bx, cy + by, 5, 0, 7); ctx.stroke(); ctx.fill();
    }
  });
  hooks.bigmap.push((x, y, s) => {
    if (!M.target) return;
    ctx.fillStyle = STAGE_COLOR[M.stage]; ctx.strokeStyle = "#000"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x + (M.target[0] - miniOx) * miniS * s, y + (M.target[1] - miniOy) * miniS * s, 7, 0, 7); ctx.stroke(); ctx.fill();
  });

  window.__mission = M;
}
