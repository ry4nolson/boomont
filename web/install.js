// the home screen icon. android and computers have a real install prompt, iphones only have the share menu, so those get told where to tap.
// there's no service worker on purpose: it still loads from the site every time, so an installed copy updates like any other (update.js).
// iphones keep the icon's saves apart from safari's. while the steps are up, the save rides on the address (?home=) and the icon remembers it. the top of index.html takes it from there.
"use strict";
const INSTALL = (() => {
  const mode = m => matchMedia(`(display-mode: ${m})`).matches, full = mode("fullscreen") && !document.fullscreenElement, on = full || mode("standalone") || mode("minimal-ui") || navigator.standalone === true;      // on: this is the icon's copy, not a browser tab
  const UA = navigator.userAgent, IOS = "standalone" in navigator, PHONE = IOS || /Android/.test(UA), INAPP = IOS ? !/Safari\//.test(UA) : /; wv\)/.test(UA);      // facebook and the like open links in a browser of their own that can't do it
  const box = $("home"); let ask = null, done = false, from = null, back = "";
  const can = () => !on && !done && (PHONE || !!ask);
  function ui() { $("b-home").hidden = !can() || !PHONE || !!SAVE.icon; $("b-home2").hidden = !can(); $("h-go").hidden = !ask; $("h-steps").hidden = !!ask; }
  const STEPS = INAPP ? [`this app can't do it. open <b>play.boomont.com</b> in ${IOS ? "safari" : "chrome"} and hit install there.`]
    : IOS ? ["tap <b>share</b>, the box with an arrow pointing up. don't see it? tap the three dots first.", "tap <b>add to home screen</b>. you might have to scroll, or tap view more.", "leave <b>open as web app</b> on and tap <b>add</b>."]
    : ["open your browser's menu, usually the three dots.", "tap <b>add to home screen</b> or <b>install app</b>."];
  $("h-steps").innerHTML = STEPS.map(t => `<li>${t}</li>`).join(""); $("h-steps").classList.toggle("one", STEPS.length < 2);
  $("h-say").textContent = INAPP ? "" : IOS ? "your money and missions go with it. after that the icon keeps its own save, so play from there." : "it opens full screen, with the same save you've got now.";

  // the save, small enough to go on an address
  function pack() { save(); const s = localStorage.getItem("gtb-save") || ""; let b = ""; for (const v of new TextEncoder().encode(s)) b += String.fromCharCode(v); return btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  const url = u => { try { history.replaceState(history.state, "", u); } catch (e) { console.error(e); } };
  function open() { from = document.activeElement; back = location.href; box.hidden = false; ui(); box.focus({ preventScroll: true }); if (IOS && !INAPP) try { url(`${location.pathname}?home=${pack()}`); } catch (e) { console.error(e); } }
  // seen it once, so it's off the title screen. the one in the menu stays
  function close() { if (box.hidden) return; box.hidden = true; if (IOS && !INAPP) url(back); seen(); if (from && from.offsetParent) from.focus({ preventScroll: true }); }
  function seen() { SAVE.icon = 1; save(); ui(); }
  // a prompt only works once, and only from a real tap. a controller button isn't one, so that gets the steps
  async function go() { if (!ask) return open(); const q = ask; try { await q.prompt(); } catch (e) { ask = null; return open(); } ask = null; const r = await q.userChoice.catch(() => null); if (r && r.outcome === "accepted") done = true; if (box.hidden) seen(); else close(); }
  function key(c) { if (/^(Escape|KeyP|PadB|PadMenu)$/.test(c)) close(); else if (/^(Enter|Space|PadA)$/.test(c) && document.activeElement === box) $("h-go").hidden ? close() : go(); else if (c === "PadA") document.activeElement.click(); }

  // chrome wants a tap and about half a minute before it hands one over, so it can show up while the steps are open
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); ask = e; ui(); });
  addEventListener("appinstalled", () => { done = true; ask = null; if (box.hidden) seen(); else close(); });
  for (const [id, f] of [["b-home", go], ["b-home2", go], ["h-go", go], ["h-x", close]]) $(id).addEventListener("click", e => { e.stopPropagation(); f(); });      // the whole title screen is a start button. these aren't
  ui();
  return { on, full, can, key, close, get open() { return !box.hidden; } };
})();
