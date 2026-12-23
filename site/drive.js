// two small things: the car in the lane follows your scrolling, and the video at the top stops when it should.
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
}
