// taking your save to another phone or computer. the one you've been playing on makes a short code, you type it on the other one, and that's it.
// the save sits on the server (Saves in server/room.js) for a week under that code. it's a copy: the first one keeps its own, and they don't keep up with each other after.
// it never replaces a save that's got anything in it without asking.
"use strict";
const MOVE = (() => {
  const box = $("move"), inp = $("v-code"), said = $("v-said"), TOLD = "gtb-got", LONG = 6;
  const STAYS = ["vol", "cam", "view", "zoom", "quality", "touch", "fps", "pops", "icon"];      // how this one's set up, not how far you got. a phone's graphics don't belong on a computer. anything new in SAVE goes along unless it's in here
  let from = null, busy = false, got = null;
  const obj = v => !!v && typeof v === "object" && !Array.isArray(v), some = v => obj(v) && Object.keys(v).length > 0;
  const any = s => s.cash > 0 || some(s.done) || some(s.ink) || (s.spots || []).length > 0;
  const sum = s => { const n = Object.keys(s.done || {}).length; return `$${(s.cash || 0).toLocaleString("en-US")} and ${n === 1 ? "1 job" : `${n || "no"} jobs`} done`; };

  // what goes, and what's let in. whoever made the code could've put anything in there, so it has to look like a save
  const pack = () => JSON.stringify(Object.fromEntries(Object.entries(SAVE).filter(([k]) => !STAYS.includes(k))));
  function read(t) {
    const o = JSON.parse(t), s = {}; if (!obj(o)) throw new Error("not a save");
    for (const k of Object.keys(o)) { const v = o[k], d = Object.hasOwn(SAVE, k) ? SAVE[k] : null; if (STAYS.includes(k) || !/^[a-z]\w*$/i.test(k) || d != null && (typeof v !== typeof d || Array.isArray(v) !== Array.isArray(d))) continue; s[k] = v; }
    if (!Number.isFinite(s.cash)) s.cash = 0; if (!obj(s.done)) s.done = {}; if (!obj(s.ink)) s.ink = {}; if (!obj(s.fit)) s.fit = null;
    s.spots = (s.spots || []).filter(q => obj(q) && typeof q.n === "string" && Number.isFinite(q.x) && Number.isFinite(q.y)).slice(0, 6); return s;
  }

  async function ask(path, o) { const r = await fetch("/save/" + path, { cache: "no-store", signal: AbortSignal.timeout(12000), ...o }), t = await r.text(); if (!r.ok) throw r.status; return t; }
  const why = e => e === 404 ? "no save under that code. check the letters. they quit working after a week, so you might need a new one." : e === 429 ? "that's a lot of tries. give it a few minutes." : "can't get through right now. check your internet and try again.";
  async function doing(b, w, f) { if (busy) return; busy = true; const was = b.textContent; b.textContent = w; said.textContent = ""; try { await f(); } catch (e) { if (typeof e !== "number") console.warn("move", e); said.textContent = why(e); said.scrollIntoView({ block: "nearest" }); } b.textContent = was; busy = false; }

  const make = () => doing($("v-make"), "hang on", async () => {
    save(); const c = JSON.parse(await ask("", { method: "POST", body: pack() })).code; if (!/^[a-z0-9]{6}$/.test(c)) throw new Error("odd code");
    $("v-is").textContent = c.slice(0, 3) + " " + c.slice(3); $("v-made").hidden = false; $("v-make").hidden = true; $("v-made").scrollIntoView({ block: "nearest" });
  });
  const get = () => {
    const c = inp.value.toLowerCase().replace(/[^a-z0-9]/g, ""); if (c.length !== LONG) { said.textContent = `it's ${LONG} letters and numbers.`; return; }
    return doing($("v-get"), "hang on", async () => { const s = read(await ask(c)); if (box.hidden) return; if (!any(SAVE)) return take(s); got = s; $("v-ask").textContent = `there's already a save on here, with ${sum(SAVE)}. the one coming over has ${sum(s)}. you only get to keep one.`; ui(); $("v-no").focus({ preventScroll: true }); });
  };
  function take(s) {
    const mine = Object.fromEntries(STAYS.filter(k => SAVE[k] !== undefined).map(k => [k, SAVE[k]]));
    try { localStorage.setItem("gtb-save", JSON.stringify({ ...s, ...mine })); localStorage.removeItem("gtb-back"); sessionStorage.setItem(TOLD, sum(s)); } catch (e) { said.textContent = "this browser won't save anything. a private window does that."; return; }
    window.save = () => {}; location.reload();      // nothing gets to write the old one back on the way out
  }

  // on the title with nothing saved, you're the one typing the code, so that's all there is
  // in the menu you've been playing, so you can always take it with you, even with no money and no jobs
  function ui() { const a = any(SAVE), out = a || GAME.S.state === "pause"; $("v-out").hidden = !out || !!got; $("v-in").hidden = !!got; $("v-both").hidden = !got; $("b-got").hidden = a; }
  function open() { from = document.activeElement; got = null; inp.value = said.textContent = ""; $("v-made").hidden = true; $("v-make").hidden = false; ui(); box.hidden = false; box.scrollTop = 0; (!$("v-out").hidden || touch.on ? box : inp).focus({ preventScroll: true }); }
  function close() { if (box.hidden) return; box.hidden = true; got = null; if (from && from.offsetParent) from.focus({ preventScroll: true }); }
  function key(c) {
    if (/^(Escape|PadB|PadMenu)$/.test(c)) return close(); const l = [...box.querySelectorAll("button, input")].filter(e => e.offsetParent), i = l.indexOf(document.activeElement);
    if (/^(PadUp|PadDown|ArrowUp|ArrowDown)$/.test(c)) l[i < 0 ? 0 : (i + (/Down/.test(c) ? 1 : -1) + l.length) % l.length].focus(); else if (c === "PadA" && i >= 0) l[i].click();
  }
  // the game's listening for keys too. it only gets the ones that mean something here
  inp.addEventListener("keydown", e => { if (/^(ArrowUp|ArrowDown|Escape)$/.test(e.code)) return; e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); if (!e.repeat) get(); } });
  for (const [id, f] of [["b-got", open], ["b-move", open], ["v-make", make], ["v-get", get], ["v-yes", () => got && take(got)], ["v-no", close], ["v-x", close]]) $(id).addEventListener("click", e => { e.stopPropagation(); f(); });      // the whole title screen is a start button. these aren't
  ui();
  hooks.ready.push(() => { let t = ""; try { t = sessionStorage.getItem(TOLD); sessionStorage.removeItem(TOLD); } catch (e) {} if (t) $("t-say").textContent = `got your save. ${t}.`; });
  return { key, close, ui, get open() { return !box.hidden; } };
})();
