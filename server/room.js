// three things live here: playing with friends (Room), moving a save to another device (Saves), and what the weather's doing (at the bottom).
// the people folks make up and send in are next door in folks.js, and the local bands' songs are in songs.js, and the local art's in art.js.
//
// playing with friends. this passes messages between the people on the same link, and that's all it does.
// it keeps nothing, knows nothing about the game, and doesn't trust anybody: it says who a message is from, and drops anything too big or too often.
// web/net.js is the other half. the game itself is still plain files, cloudflare only runs this for /room/, /save/, /folk/, /song/, /localart/ and /weather, plus /count and /numbers/ (count.js) and /make, /watch, /friend and /play (cards.js).
import { DurableObject } from "cloudflare:workers";
import { Count, count } from "./count.js";
import { CARDS, card } from "./cards.js";
export { Count };
export { Folks } from "./folks.js";
import { song } from "./songs.js";
import { art } from "./art.js";

const MOST = 8, WORDS = 700, BYTES = 120, RATE = 45, QUIET = 25000;      // people in a room, longest text, longest position, messages a second, and how long till we figure they're gone
const KINDS = new Set(["me", "hit", "honk", "sky", "pool"]);                       // what people can say to each other

export default {
  async fetch(req, env) {
    if (Object.hasOwn(CARDS, new URL(req.url).pathname) || new URL(req.url).pathname === "/play") return card(req, env);
    if (new URL(req.url).pathname === "/weather") return weather(req);
    if (new URL(req.url).pathname === "/numbers/") return new Response(null, { status: 302, headers: { location: "/numbers" } });
    if (/^\/(count$|numbers\/)/.test(new URL(req.url).pathname)) return count(req, env);
    if (new URL(req.url).pathname.startsWith("/save/")) return env.SAVES.getByName("all").fetch(req);
    if (new URL(req.url).pathname.startsWith("/folk/")) return env.FOLKS.getByName("all").fetch(req);
    if (new URL(req.url).pathname.startsWith("/song/")) return song(req, env);
    if (new URL(req.url).pathname.startsWith("/localart/")) return art(req, env);
    const m = /^\/room\/([a-z0-9]{6,16})$/.exec(new URL(req.url).pathname);
    if (!m) return new Response("nothing here", { status: 404 });
    if (req.headers.get("Upgrade") !== "websocket") return new Response("this is where the game connects. there's nothing to look at.", { status: 426 });
    return env.ROOM.getByName(m[1]).fetch(req);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.rate = new Map();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));      // answered without waking anything up
  }
  all() { return this.ctx.getWebSockets().map(ws => ({ ws, a: ws.deserializeAttachment() })).filter(q => q.a && !q.a.gone); }
  send(ws, m) { try { ws.send(m); } catch (e) {} }
  tell(from, m) { for (const { ws } of this.all()) if (ws !== from) this.send(ws, m); }
  bye(ws, code = 1000, why = "") {
    const a = ws.deserializeAttachment(); if (a && !a.gone) { ws.serializeAttachment({ ...a, gone: 1 }); if (a.me) this.tell(ws, JSON.stringify({ t: "bye", id: a.id })); }
    this.rate.delete(ws); try { ws.close(code, why); } catch (e) {}
  }

  async fetch(req) {
    const key = (new URL(req.url).searchParams.get("k") || "").slice(0, 24), [mine, theirs] = Object.values(new WebSocketPair()), now = Date.now();
    // the same person coming back after their phone dropped, or somebody who left without saying so. they don't get to hold a seat
    for (const { ws, a } of this.all()) { const heard = this.ctx.getWebSocketAutoResponseTimestamp(ws); if (key && a.key === key || now - Math.max(a.at, heard ? +heard : 0) > QUIET) this.bye(ws, 4000, "came back"); }
    const l = this.all(); if (l.length >= MOST) { theirs.accept(); theirs.send('{"t":"full"}'); theirs.close(4001, "full"); return new Response(null, { status: 101, webSocket: mine }); }
    this.ctx.acceptWebSocket(theirs);
    let id = 1; while (l.some(q => q.a.id === id)) id++;
    theirs.serializeAttachment({ id, key, at: now, me: null }); this.send(theirs, JSON.stringify({ t: "hi", id, all: l.filter(q => q.a.me).map(q => ({ ...q.a.me, id: q.a.id })) }));
    return new Response(null, { status: 101, webSocket: mine });
  }

  webSocketMessage(ws, m) {
    const a = ws.deserializeAttachment(); if (!a || a.gone) return;
    const now = Date.now(); let r = this.rate.get(ws); if (!r || now - r.t > 1000) this.rate.set(ws, r = { t: now, n: 0 }); if (++r.n > RATE) return;
    if (typeof m !== "string") { if (!a.me || m.byteLength > BYTES) return; const b = new Uint8Array(m.byteLength + 1); b[0] = a.id; b.set(new Uint8Array(m), 1); return this.tell(ws, b); }
    if (m.length > WORDS) return; let q; try { q = JSON.parse(m); } catch (e) { return; } if (!q || typeof q !== "object" || !KINDS.has(q.t)) return;
    q.id = a.id; if (q.t === "me") ws.serializeAttachment({ ...a, me: q }); else if (!a.me) return;
    if (q.to) { for (const o of this.all()) if (o.a.id === q.to && o.ws !== ws) this.send(o.ws, JSON.stringify(q)); } else this.tell(ws, JSON.stringify(q));
  }
  webSocketClose(ws) { this.bye(ws); }
  webSocketError(ws) { this.bye(ws, 1011); }
}

// moving a save (web/move.js). you hand it one and get a short code back, and whoever types that code in the next week gets a copy.
// it doesn't know whose it is. it keeps the code, the save and when to throw it out, nothing else. addresses only get counted, in memory, to slow down anybody guessing.
const LETTERS = "cdfhjkmnpqrtvwxy34679", WEEK = 7 * 864e5, BIG = 16000, FULL = 20000;      // no letters that look like numbers, and no vowels so it can't spell anything
const LIMIT = { POST: [30, 3600e3], GET: [30, 600e3] };                                     // how many from one place, and how long till it forgets
export class Saves extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.sql = ctx.storage.sql; this.seen = new Map(); this.sql.exec("CREATE TABLE IF NOT EXISTS saves (code TEXT PRIMARY KEY, save TEXT NOT NULL, till INTEGER NOT NULL)"); }
  often(req) {
    const now = Date.now(), [most, time] = LIMIT[req.method], k = req.method + (req.headers.get("CF-Connecting-IP") || ""); if (this.seen.size > 5000) for (const [q, v] of this.seen) if (v.till < now) this.seen.delete(q);
    let r = this.seen.get(k); if (!r || r.till < now) this.seen.set(k, r = { n: 0, till: now + time }); return ++r.n > most;
  }
  async fetch(req) {
    const say = (t, status = 200) => new Response(t, { status, headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff" } }), no = s => say("{}", s), code = new URL(req.url).pathname.slice(6).toLowerCase();
    if (!LIMIT[req.method]) return no(405); if (this.often(req)) return no(429);
    if (req.method === "GET") { const r = /^[a-z0-9]{6}$/.test(code) && this.sql.exec("SELECT save FROM saves WHERE code = ? AND till > ?", code, Date.now()).toArray()[0]; return r ? say(r.save) : no(404); }
    if (code) return no(404); if (+req.headers.get("content-length") > BIG) return no(413);
    const t = await req.text(); if (t.length > BIG) return no(413); try { const o = JSON.parse(t); if (!o || typeof o !== "object" || Array.isArray(o)) return no(400); } catch (e) { return no(400); }
    if (this.sql.exec("SELECT COUNT(*) AS n FROM saves").one().n >= FULL) return no(503);
    let c; do c = [...crypto.getRandomValues(new Uint32Array(6))].map(v => LETTERS[v % LETTERS.length]).join(""); while (this.sql.exec("SELECT 1 FROM saves WHERE code = ?", c).toArray().length);
    this.sql.exec("INSERT INTO saves VALUES (?, ?, ?)", c, t, Date.now() + WEEK); if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(Date.now() + 864e5); return say(JSON.stringify({ code: c }));
  }
  // once a day while there's anything in here, out with the old ones
  async alarm() { this.sql.exec("DELETE FROM saves WHERE till < ?", Date.now()); if (this.sql.exec("SELECT COUNT(*) AS n FROM saves").one().n) await this.ctx.storage.setAlarm(Date.now() + 864e5); }
}

// what it's doing in beaumont right now, for web/sky.js. the national weather service gives this away, no key. the airport first, and the little one in town if that's quiet.
// it says nothing about who asked. everybody gets the same answer for about five minutes, so it's a handful of questions an hour no matter how many people are playing.
const STATIONS = ["KBPT", "KBMT"], KEEP = 300, STALE = 2 * 3600e3; let last = null, lastAt = 0;
const CLOUDS = { SKC: 0, CLR: 0, FEW: 0.1, SCT: 0.3, BKN: 0.65, OVC: 1, VV: 1 }, WET = { drizzle: 0.2, rain: 0.6, rain_showers: 0.6, thunderstorms: 0.6, hail: 0.6, ice_pellets: 0.35, squalls: 0.9 };
// their report in, five numbers out: clouds, rain, fog, wind and thunder. plus a few words for the pause menu.
// a hurricane or a tornado comes out as hard rain and wind and that's it. nobody makes a joke out of the real one
export function boil(p) {
  const v = q => q && Number.isFinite(q.value) ? q.value : null, now = (p.presentWeather || []).filter(w => w && w.weather && !w.inVicinity), is = (...l) => now.some(w => l.includes(w.weather)), words = String(p.textDescription || "").toLowerCase();
  let cloud = Math.max(0, ...(p.cloudLayers || []).map(c => CLOUDS[c && c.amount] ?? 0)), rain = 0;
  for (const w of now) if (WET[w.weather]) rain = Math.max(rain, w.intensity === "heavy" ? 0.9 : w.intensity === "light" ? Math.min(0.35, WET[w.weather]) : WET[w.weather]);
  if (!now.length && /rain|drizzle|storm|shower/.test(words) && !/vicinity/.test(words)) rain = /heavy/.test(words) ? 0.9 : /light|drizzle/.test(words) ? 0.35 : 0.6;
  const thunder = is("thunderstorms") || !now.length && /thunder/.test(words) && !/vicinity/.test(words) ? 1 : 0; if (thunder) rain = Math.max(rain, 0.65);
  const see = v(p.visibility), murk = see === null ? 0 : Math.min(1, Math.max(0, 1 - (see - 400) / 7600)); let fog = is("fog", "fog_mist", "haze", "smoke") || /fog|mist|haze/.test(words) ? Math.max(0.15, murk) : 0;
  if (rain) { cloud = Math.max(cloud, 0.85); fog = Math.min(fog, 0.4); } else if (fog > 0.5) cloud = Math.max(cloud, 0.8);
  const blow = Math.max(v(p.windSpeed) || 0, (v(p.windGust) || 0) * 0.8), wind = Math.min(2.4, Math.max(0.5, 0.5 + blow / 22)), c = v(p.temperature), r2 = n => Math.round(n * 100) / 100;
  const say = rain ? (thunder ? "storming" : rain > 0.8 ? "pouring" : rain > 0.4 ? "raining" : "raining a little") : fog > 0.5 ? "foggy" : cloud > 0.9 ? "cloudy" : cloud > 0.5 ? "mostly cloudy" : cloud > 0.2 ? "some clouds" : "clear";
  return { at: Date.parse(p.timestamp), sky: [cloud, rain, r2(fog), r2(wind), thunder], say: (c === null ? "" : Math.round(c * 1.8 + 32) + " and ") + say + (blow > 40 ? ", windy" : "") };
}
async function weather(req) {
  if (req.method !== "GET") return new Response("{}", { status: 405 });
  const now = Date.now();
  if (now - lastAt > KEEP * 1000) {      // cloudflare holds on to it too, so a fresh copy of this doesn't have to ask again
    lastAt = now; let got = null;
    for (const s of STATIONS) try {
      const r = await fetch(`https://api.weather.gov/stations/${s}/observations?limit=8`, { headers: { "user-agent": "boomont (https://boomont.com)", accept: "application/geo+json" }, signal: AbortSignal.timeout(5000), cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": KEEP, "400-599": 30 } } });
      if (!r.ok) continue; const p = ((await r.json()).features || []).map(f => f.properties).find(p => p && now - Date.parse(p.timestamp) < STALE && (p.textDescription || (p.presentWeather || []).length || (p.cloudLayers || []).length));      // about one report in five comes in blank
      if (p) { got = boil(p); break; }
    } catch (e) {}
    if (got) last = got; else lastAt = now - (KEEP - 60) * 1000;      // nobody's answering. try again in a minute
  }
  const ok = last && now - last.at < STALE;
  return new Response(ok ? JSON.stringify(last) : "{}", { status: ok ? 200 : 503, headers: { "content-type": "application/json", "cache-control": ok ? "public, max-age=240" : "no-store", "x-content-type-options": "nosniff" } });
}
