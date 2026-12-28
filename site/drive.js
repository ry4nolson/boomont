// the car in the lane follows your scrolling, the video at the top stops when it should, monica's calls play, and the friend button makes a link.
"use strict";
{
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  const v = document.getElementById("drive"), hold = document.getElementById("hold"); let off = calm.matches;
  const word = () => { hold.textContent = off ? "play the video" : "stop the video"; };
  const go = () => { if (off) v.pause(); else v.play().catch(() => { off = true; word(); }); };
  if (off) v.removeAttribute("autoplay");
  hold.hidden = false; word(); go(); hold.onclick = () => { off = !off; word(); go(); };
  new IntersectionObserver(([e]) => { if (e.isIntersecting) go(); else v.pause(); }).observe(v);

  // down the page is forward. change your mind and it does half a donut: the nose stays about where it is, the tail swings out over the yellow line, and then it drives back to its spot.
  // with a lane it swings to the right, because the left is off the screen. on a phone there's no lane, it drives down the right side on top of everything (style.css), so it swings to the left. NOSE is how far ahead of the middle it turns around, any bigger and the tail gets into the words
  const car = document.getElementById("car"), lane = car.closest(".lane"), roomy = matchMedia("(min-width: 860px)"), rad = Math.PI / 180;
  const top = () => Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight)); // safari bounces past both ends, that's not turning around
  let big = roomy.matches, NOSE = 0; const size = () => { NOSE = 36 * (car.parentNode.offsetWidth || 88) / 88; }; size();
  addEventListener("resize", () => { size(); if (big !== roomy.matches) { big = !big; at = 360 - at; spin = -spin; ox = -ox; if (!on && !calm.matches) { on = true; then = performance.now() - 16; requestAnimationFrame(step); } } });
  let last = top(), down = true, back = 0, at = 180, spin = 0, lean = 0, ox = 0, oy = 0, on = false, then = 0, marks = null, puffed = 0;
  function burn(now) { // black marks and smoke off the back tires. they're stuck to the road, so they scroll away with it
    const r = car.parentNode.getBoundingClientRect(), l = lane.getBoundingClientRect(); if (!r.width) return;
    const x = r.left - l.left + r.width / 2 + ox, y = r.top - l.top + r.height / 2 + oy, k = r.width / 88, s = Math.sin(at * rad) * k, c = Math.cos(at * rad) * k;
    const tires = [-34, 34].map(w => [x + w * c - 46 * s, y + w * s + 46 * c].map(n => n.toFixed(1)));
    if (!marks) {
      const g = document.createElementNS("http://www.w3.org/2000/svg", "svg"); g.setAttribute("class", "marks"); g.onanimationend = () => g.remove();
      g.style.strokeWidth = 9 * k; marks = tires.map(() => { const p = document.createElementNS(g.namespaceURI, "polyline"); p.setAttribute("points", ""); g.append(p); return p; }); lane.prepend(g);
    }
    tires.forEach((t, i) => marks[i].setAttribute("points", `${marks[i].getAttribute("points")} ${t}`));
    if (now - puffed < 45) return; puffed = now;
    for (const [a, b] of tires) { const p = document.createElement("i"); p.className = "puff"; p.style.left = `${a}px`; p.style.top = `${b}px`; p.onanimationend = () => p.remove(); lane.append(p); }
  }
  function step(now) {
    const dt = Math.max(.001, Math.min(.034, (now - then) / 1000)), y = top(), d = y - last, v = d / dt / 60; then = now; last = y;
    back = d && d > 0 !== down ? back + Math.abs(d) : d ? 0 : back; if (back > 20) { down = !down; back = 0; } // a finger wobbles, that's not turning around either
    const was = at, to = down ? 180 : big ? 360 : 0; spin += ((to - at) * 34 - spin * 7.6) * dt; at += spin * dt;
    ox -= NOSE * (Math.sin(at * rad) - Math.sin(was * rad)); oy += NOSE * (Math.cos(at * rad) - Math.cos(was * rad));
    const home = Math.exp(-dt * 4 * Math.max(0, 1 - Math.abs(spin) / 300)); ox *= home; oy *= home;
    lean += (Math.max(-9, Math.min(9, v * .25)) * Math.sin(y / 170) - lean) * (1 - Math.exp(-dt * 10));
    if (Math.abs(spin) > 110) burn(now); else marks = null;
    car.style.transform = `translate(${(Math.sin(y / 420) * 9 + ox).toFixed(1)}px, ${oy.toFixed(1)}px) rotate(${(at + lean).toFixed(2)}deg)`;
    on = Math.abs(d) > .5 || Math.abs(to - at) > .2 || Math.abs(spin) > 1 || Math.abs(lean) > .1 || Math.abs(ox) + Math.abs(oy) > .3; if (on) requestAnimationFrame(step);
  }
  addEventListener("scroll", () => { if (!on && !calm.matches) { on = true; then = performance.now() - 16; requestAnimationFrame(step); } }, { passive: true });

  // one call at a time. hit it again to stop it
  const au = new Audio(); let cur = null; const quiet = () => { if (cur) { cur.classList.remove("on"); cur.setAttribute("aria-pressed", "false"); } cur = null; };
  au.onended = quiet;
  for (const b of document.querySelectorAll("[data-call]")) {
    b.setAttribute("aria-pressed", "false");
    b.onclick = () => { const same = cur === b; au.pause(); quiet(); if (same) return; cur = b; b.classList.add("on"); b.setAttribute("aria-pressed", "true"); au.src = `sound/${b.dataset.call}.mp3`; au.play().catch(e => { if (e.name !== "AbortError") quiet(); }); };
  }

  // same kind of link the game makes (code in web/net.js): 6 to 16 letters and numbers. whoever opens it is in that room
  const $ = id => document.getElementById(id); let url = "";
  $("link").onclick = async () => {
    if (!url) { const a = "abcdefghjkmnpqrstuvwxyz23456789", c = [...crypto.getRandomValues(new Uint8Array(10))].map(v => a[v % a.length]).join(""); url = `${location.origin}/play?with=${c}`; $("url").textContent = url.replace(/^https?:\/\//, ""); $("in").href = `/play?with=${c}`; $("made").hidden = false; $("link").textContent = "send it"; }
    if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ title: "boomont", text: "come drive around boomont with me", url }); $("said").textContent = ""; return; } catch (e) { if (e.name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(url); $("said").textContent = "copied. go paste it to somebody."; } catch (e) { $("said").textContent = "copy that and send it to somebody."; }
  };

  // the little play button shows up when no big one's on the screen
  const seen = new Set(), stick = $("stick"), look = new IntersectionObserver(l => { for (const e of l) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target); stick.hidden = !!seen.size; });
  for (const e of document.querySelectorAll(".hero, #friend .go, .last .go, footer")) look.observe(e);
}
