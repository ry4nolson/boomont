// one more person looked at the site, or hit play. that's all it says, and it doesn't say who. README "counting"
"use strict";
if (/^(www\.)?boomont\.com$|^boomont\.netlify\.app$/.test(location.hostname) && !navigator.webdriver) {
  const say = k => { try { navigator.sendBeacon("https://play.boomont.com/count", JSON.stringify({ [k]: 1 })); } catch (e) {} };
  say(location.pathname.startsWith("/map") ? "map" : location.pathname.startsWith("/folks") ? "folks" : "site");
  addEventListener("click", e => { const a = e.target.closest && e.target.closest("a[href]"); if (a && /^\/play\b/.test(a.getAttribute("href"))) say("tap"); });
}
