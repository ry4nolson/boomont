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

  // down the page is forward. scroll back up and it turns around
  const car = document.getElementById("car"); let last = scrollY, face = 180, at = 180, lean = 0, on = false;
  function step() {
    const d = scrollY - last; last = scrollY; if (Math.abs(d) > 1) face = d > 0 ? 180 : 0;
    lean += (Math.max(-9, Math.min(9, d * .25)) * Math.sin(scrollY / 170) - lean) * .15; at += (face - at) * .13;
    car.style.transform = `translateX(${(Math.sin(scrollY / 420) * 9).toFixed(1)}px) rotate(${(at + lean).toFixed(2)}deg)`;
    on = Math.abs(d) > .5 || Math.abs(face - at) > .2 || Math.abs(lean) > .1; if (on) requestAnimationFrame(step);
  }
  addEventListener("scroll", () => { if (!on && !calm.matches) { on = true; requestAnimationFrame(step); } }, { passive: true });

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
