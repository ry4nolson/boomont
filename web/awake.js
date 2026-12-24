// keeps the screen on while you're playing. a phone only counts touches, so with a controller it thinks nobody's there.
// let go on the pause menu and in the background, so a phone you put down still sleeps.
"use strict";
const AWAKE = (() => {
  let lock = null, asking = false, no = false, vid = null;
  const want = () => GAME.S.state === "play" && !document.hidden && !DEMO.tired;
  // some apps that wrap the game don't allow the real way. browsers also stay awake for a playing video, so play a tiny one nobody sees
  function video(on) {
    if (!on) { if (vid) vid.pause(); return; }
    if (!vid) {
      const c = document.createElement("canvas"); if (!c.captureStream) return; c.width = c.height = 16; const x = c.getContext("2d");
      vid = document.createElement("video"); vid.muted = vid.playsInline = true; vid.setAttribute("aria-hidden", "true"); vid.style.cssText = "position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:0;pointer-events:none;";
      vid.srcObject = c.captureStream(); document.body.append(vid); let n = 0; setInterval(() => { if (!vid.paused) { x.fillStyle = n++ % 2 ? "#000" : "#111"; x.fillRect(0, 0, 16, 16); } }, 1000); x.fillRect(0, 0, 16, 16);
    }
    if (vid.paused) vid.play().catch(() => {});            // tries again on the next check
  }
  async function check() {
    if (!want()) { video(false); if (lock) { const l = lock; lock = null; l.release().catch(() => {}); } return; }
    if (lock || asking) return; if (no || !navigator.wakeLock) return video(true);
    asking = true;
    try { const l = await navigator.wakeLock.request("screen"); lock = l; l.addEventListener("release", () => { if (lock === l) lock = null; }); }      // the browser drops it whenever the page is hidden
    catch (e) { if (want()) no = true; }
    asking = false; if (no || !want()) check();
  }
  document.addEventListener("visibilitychange", check); setInterval(check, 3000);
  return { check, get how() { return lock ? "lock" : vid && !vid.paused ? "video" : "off"; } };
})();
