// fits the game to whatever it's running on. main.js (`watchPace`) does the turning down while you play. this remembers where it ended up, so a slow
// phone doesn't have to find out all over again every time, and it handles memory, which no browser will tell you about till it's too late.
// it loads before anything that makes a picture. README, "any phone".
"use strict";
const FIT = (() => {
  // an ipad says it's a mac, and one with a keyboard case can say it has a mouse. macs don't have touch screens, so that's how you tell. everything else in the game asks
  // "(pointer: coarse)" to find out if it's on a phone, so on an ipad the answer's always yes
  const UA = navigator.userAgent, ipad = /iPad/.test(UA) || /^Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1, ios = ipad || /iPhone|iPod/.test(UA), apple = ios || /^Mac/.test(navigator.platform);
  if (ipad && !matchMedia("(pointer: coarse)").matches) { const was = window.matchMedia; window.matchMedia = q => q === "(pointer: coarse)" ? { matches: true, media: q, addEventListener() {}, removeEventListener() {} } : was.call(window, q); }
  // a handheld like the powkiddy x55: a 720 screen, 2 gb, and a chip about 30 times slower than a new phone's. it asks for this itself (?tiny). README, "on a handheld"
  const tiny = /[?&]tiny\b/.test(location.search);
  const KEY = "gtb-fit", phone = matchMedia("(pointer: coarse)").matches, test = /[?&]stress\b/.test(location.search), GOOD = 600;
  let me = {}; try { me = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {} const put = () => { if (test) return; try { localStorage.setItem(KEY, JSON.stringify(me)); } catch (e) {} };
  // the page dying is the only way a phone says it's out of room. so there's a note that says "in the middle of a game" (loading counts, that's when it needs the most), and it gets torn up when you leave, switch
  // apps or lock the screen. if it's still there the next time, the last one didn't end on purpose. three good long games in a row take one back
  if (me.up) { me.up = 0; me.died = Math.min(4, (me.died || 0) + 1); me.good = 0; put(); }
  let played = 0; const mark = v => { if (me.up !== v) { me.up = v; put(); } };
  document.addEventListener("visibilitychange", () => mark(document.hidden ? 0 : 1)); addEventListener("pagehide", () => mark(0));
  mark(document.hidden ? 0 : 1);
  // safari can also take the graphics away and leave the page up. same reason, so it counts the same
  function lost() { if (document.hidden) return; me.died = Math.min(4, (me.died || 0) + 1); me.good = 0; put(); }
  function tick(dt) { if (played < 0 || !me.died || (played += dt) < GOOD) return; played = -1; me.good = (me.good || 0) + 1; if (me.good > 2) { me.good = 0; me.died--; } put(); }
  // how tight it is: 0 fine, 1 pictures over 1024 get cut in half and blocks behind you go sooner, 2 is half again. a computer has to die twice, that's usually something else.
  // chrome says how much memory a phone has. safari won't, so go by the screen. the plain ipads up to the 9th one (768 or 810 across) have 2 or 3 gb and an old chip.
  // other ipads and the older iphones have 3 or 4, mostly. the newer iphones start at 0 and find out
  const gb = navigator.deviceMemory || 8, wide = Math.min(screen.width, screen.height), old = ipad && wide >= 768 && wide <= 810;
  const guess = tiny || old ? 2 : ios ? ipad || wide === 375 || wide === 414 || wide === 320 ? 1 : 0 : phone ? gb <= 2 ? 2 : gb <= 4 ? 1 : 0 : gb <= 2 ? 1 : 0, died = test ? 0 : phone ? me.died || 0 : (me.died || 0) >> 1, small = Math.min(2, guess + died);
  // three.js already shrinks a picture that's too big for the graphics chip. so the chip just says it can't take as much as it can
  const BIG = [0, 1024, 512][small]; if (BIG) { const P = WebGL2RenderingContext.prototype, was = P.getParameter; P.getParameter = function (k) { return k === 3379 ? BIG : was.call(this, k); }; }
  // the newest snapdragons (adreno 8 something, the galaxy s25 and s26) mix up which picture they're reading when a shader's long. shaders.js goes easier on those
  // powervr is what's in ryan's phone. smoothing edges the normal way is a quarter of its whole frame, so render3d.js does it the cheap way there
  let odd = false, power = false; if (phone || /Android/.test(navigator.userAgent)) try { const g = document.createElement("canvas").getContext("webgl2"), d = g.getExtension("WEBGL_debug_renderer_info"); const chip = g.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : g.RENDERER); odd = /adreno\D*8\d\d\b/i.test(chip); power = /powervr/i.test(chip); g.getExtension("WEBGL_lose_context").loseContext(); } catch (e) {}
  // where the graphics settled last time. an old ipad that's never played starts near the bottom and works its way up. every fourth time it tries one better, in case it was just a hot day.
  // if it's been a couple hours it tries two better, because a hot phone or a dying battery drags it all the way down and that's over by now. it used to be stuck like that for days
  const n = me.n = (me.n || 0) + 1; put(); const first = old ? 3 : tiny ? 2 : 0, rested = me.level !== undefined && !me.died && !(Date.now() - me.at < 2 * 3600e3), level = low => test ? Math.max(low, first) : Math.min(4, Math.max(low, small, (me.level ?? first) - (rested ? 2 : n % 4 ? 0 : 1)));
  function settled(l) { if (me.level === l && Date.now() - me.at < 600e3) return; me.level = l; me.at = Date.now(); put(); }
  // the most dots a level gets to draw, in millions. phones never get near it. an ipad has three or four times the screen of a phone and the same kind of chip
  const most = l => phone ? [2.6, 2, 1.3, 0.75, 0.55][l] : Infinity;
  // how many extra looks a picture gets when you see it at a slant, which is all of the street. it's most of what the ground costs an old ipad. noise and stains don't need any, you can't see the difference
  const slant = small ? 2 : 8, plain = phone ? 1 : 8;
  return { tiny, ipad, small, apple, odd, power, slant, plain, ios, was: me.level, level, settled, most, lost, tick, keep: tiny ? 60 : [350, 180, 120][small], come: tiny ? 700 : [2000, 1500, 1200][small], go: tiny ? 1000 : [2700, 2000, 1600][small] };
})();
