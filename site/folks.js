// everybody folks made that's in the game. the list comes straight from the game's server, so a new one shows up by itself and one that got pulled is gone.
// the pictures come from github (netlify.toml, tools/portraits.js). somebody brand new has the one ryan's page took when he said yes, till github gets to them. README "the folks page"
"use strict";
{
  const wall = document.getElementById("wall"), say = document.getElementById("say"), make = (tag, text, to) => { const e = document.createElement(tag); if (text) e.textContent = text; to.append(e); return e; };      // names and lines come from strangers, so they only ever go in as plain text
  function card(q) {
    const li = make("li", "", wall), box = make("div", "", li), img = new Image(600, 800); box.className = "pic"; img.loading = "lazy"; img.alt = `${q.name}, standing in a parking lot`; img.onerror = () => { img.onerror = () => { box.textContent = "still getting their picture taken"; }; img.src = `https://play.boomont.com/folk/pic/${q.look}`; }; img.src = `/folks/pic/${q.look}.webp`; box.append(img);
    make("h2", q.name, li); for (const s of q.lines) make("p", `"${s}"`, li);
  }
  (async () => {
    try {
      const r = await fetch("https://play.boomont.com/folk/all", { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error("folks " + r.status);
      const l = (await r.json()).filter(q => /^[0-9a-z]{10,16}$/.test(q.look)); l.forEach(card); say.textContent = l.length > 1 ? `${l.length} of them so far. newest ones first.` : l.length ? "" : "nobody's in there yet. you'd be the first.";
    } catch (e) { console.warn(e); say.textContent = "can't get the list right now. give it a minute and try again."; }
  })();
}
