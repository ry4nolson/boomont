// people somebody made up and wants in the game (web/make.js), and the ones ryan said yes to. room.js sends /folk/ here.
// each browser gets one. it makes up a long secret key the first time, we keep a scrambled copy of that (never the key), and whoever's got the key can change theirs or take it out.
// what's kept: eleven letters for the look, a first name or a handle, up to three lines, and when. no emails, no pictures, no addresses. nobody but ryan sees any of it till he says yes.
//
//   GET    /folk/live   everybody ryan said yes to, or eighty of them if there's more. anybody can ask
//   GET    /folk/all    the same people for boomont.com/folks: all of them, newest first, just the look, the name and the lines. any website can read it
//   GET    /folk/pic/look   the picture ryan's page took of somebody when he said yes. only for a look that's in right now, the rest is a 404
//   PUT    /folk/pic/look   put one up. his key goes in x-door, same as the door
//   GET    /folk/me     yours, waiting and in. your key goes in x-key
//   POST   /folk/me     put yours in line: { look, name, lines }. it takes the place of the one you had waiting, and the one that's already in town stays till this one's looked at
//   DELETE /folk/me     take yours out, all of it
//   GET    /folk/door   ryan's page (web/door.js): who's waiting, who's in. his key goes in x-door
//   POST   /folk/door   { id, rev, say } and say is yes, no or pull. a yes can bring its own name and lines, for when he fixed something first. same rules as everybody else's
import { DurableObject } from "cloudflare:workers";

// his key, scrambled. songs.js uses the same one. it's 200 random bits, so this doesn't help anybody. for a new one: put the sha-256 of it here and send him play.boomont.com/#door=thekey
// a DOOR in the environment beats it, that's how tools/makecheck.js gets in
export const DOOR = "fb4142b237fcf315e455d221f22ac941d12f93c17dd582e719e78b22be661a8a";
const SIZES = [27, 10, 26, 15, 4, 5, 18, 5, 18, 18, 4, 8, 6, 3, 3, 7];      // how many of everything there is to pick from, in the same order as FIELDS in web/looks.js. add something there, count it here (tools/makecheck.js looks). bodies that say hidden count too, people are still wearing them
const LINES = 3, LONG = 70, SHOWN = 80, FULL = 1500, BIG = 2000, WALL = 1000, PIC = 300000;
const LIMIT = { live: [120, 600e3], all: [120, 600e3], pic: [1500, 600e3], me: [60, 600e3], send: [8, 3600e3], door: [400, 600e3], wrong: [10, 3600e3] };      // how many from one place, and how long till it forgets

export const looks = s => typeof s === "string" && /^[0-9a-z]{10,16}$/.test(s) && [...s].every((c, i) => parseInt(c, 36) < SIZES[i]);
// one word, letters somewhere in it. no spaces means no last names, and nothing that looks like a website or a phone number
export function named(s) {
  s = String(s ?? "").normalize("NFC").trim().replace(/^@/, ""); if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N}_.'-]{1,19}$/u.test(s) || !/\p{L}/u.test(s) || link(s) || /\d{7}/.test(s)) return null; return s.toLowerCase();
}
const link = s => /https?:|www\.|[\p{L}\p{N}]\.(com|net|org|io|co|gg|me|tv|us|app|dev|info|biz|xyz|link|shop|site|online|ly|be)\b/iu.test(s);
export function lined(l) {
  if (!Array.isArray(l) || l.length > LINES) return null; const out = [];
  for (const v of l) {
    if (typeof v !== "string") return null; const s = v.normalize("NFC").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, " ").trim(); if (!s) continue;
    if (s.length > LONG || !/^[\p{L}\p{M}\p{N} .,!?'"$%&()+:;/*#=-]+$/u.test(s) || link(s) || /(\d[\s().-]*){7}/.test(s)) return null; out.push(s);
  }
  return out;
}
export const hash = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(v => v.toString(16).padStart(2, "0")).join("");
const mix = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;

export class Folks extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.seen = new Map();
    // one row a person. wait is the one in line, live is the one in town, rev goes up every time they send, no is 1 if ryan passed on the last one
    this.sql.exec("CREATE TABLE IF NOT EXISTS folks (key TEXT PRIMARY KEY, id TEXT UNIQUE NOT NULL, wait TEXT, live TEXT, rev INTEGER NOT NULL, no INTEGER NOT NULL, at INTEGER NOT NULL)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS pics (look TEXT PRIMARY KEY, pic BLOB NOT NULL)");
  }
  often(req, what) {
    const now = Date.now(), [most, time] = LIMIT[what], k = what + (req.headers.get("CF-Connecting-IP") || ""); if (this.seen.size > 5000) for (const [q, v] of this.seen) if (v.till < now) this.seen.delete(q);
    let r = this.seen.get(k); if (!r || r.till < now) this.seen.set(k, r = { n: 0, till: now + time }); return ++r.n > most;
  }
  // somebody left, or changed. their picture goes too
  sweep() { this.sql.exec("DELETE FROM pics WHERE look NOT IN (SELECT json_extract(live, '$.look') FROM folks WHERE live IS NOT NULL)"); }
  async his(req) { return await hash(req.headers.get("x-door") || "") === (this.env.DOOR || DOOR); }
  row(key) { return this.sql.exec("SELECT * FROM folks WHERE key = ?", key).toArray()[0]; }
  async fetch(req) {
    const say = (o, status = 200, cache = "no-store") => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": cache, "x-content-type-options": "nosniff" } }), no = (s, why = "") => say(why ? { why } : {}, s), at = new URL(req.url).pathname.slice(6), get = req.method === "GET";
    const body = async () => { if (+req.headers.get("content-length") > BIG) return null; const t = await req.text(); if (t.length > BIG) return null; try { const o = JSON.parse(t); return o && typeof o === "object" ? o : null; } catch (e) { return null; } };
    if (at === "live") {
      if (!get) return no(405); if (this.often(req, "live")) return no(429); const l = this.sql.exec("SELECT id, live FROM folks WHERE live IS NOT NULL").toArray();
      for (let i = l.length - 1; i > 0; i--) { const j = mix(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return say(l.slice(0, SHOWN).map(r => ({ id: r.id, ...JSON.parse(r.live) })), 200, "public, max-age=120");
    }
    if (at === "all") {
      if (!get) return no(405); if (this.often(req, "all")) return no(429); const r = say(this.sql.exec("SELECT live FROM folks WHERE live IS NOT NULL ORDER BY rowid DESC LIMIT ?", WALL).toArray().map(r => { const { look, name, lines } = JSON.parse(r.live); return { look, name, lines }; }), 200, "public, max-age=120"); r.headers.set("access-control-allow-origin", "*"); return r;
    }
    if (at.startsWith("pic/")) {
      const look = at.slice(4); if (!looks(look)) return no(404); const isin = () => this.sql.exec("SELECT 1 FROM folks WHERE json_extract(live, '$.look') = ? LIMIT 1", look).toArray().length;
      if (get) { if (this.often(req, "pic")) return no(429); const r = isin() && this.sql.exec("SELECT pic FROM pics WHERE look = ?", look).toArray()[0]; if (!r) return no(404); return new Response(r.pic, { headers: { "content-type": new Uint8Array(r.pic)[0] === 0xff ? "image/jpeg" : "image/webp", "cache-control": "public, max-age=300", "x-content-type-options": "nosniff" } }); }
      if (req.method !== "PUT") return no(405); if (this.often(req, "door")) return no(429); if (!await this.his(req)) return no(this.often(req, "wrong") ? 429 : 403); if (+req.headers.get("content-length") > PIC) return no(413);
      const b = await req.arrayBuffer(), u = new Uint8Array(b), word = i => String.fromCharCode(...u.subarray(i, i + 4)); if (b.byteLength > PIC) return no(413); if (!(word(0) === "RIFF" && word(8) === "WEBP" || u[0] === 0xff && u[1] === 0xd8 && u[2] === 0xff)) return no(400, "picture"); if (!isin()) return no(404);
      this.sql.exec("INSERT OR REPLACE INTO pics VALUES (?, ?)", look, b); return say({});
    }
    if (at === "me") {
      const k = req.headers.get("x-key") || ""; if (!/^[a-z0-9]{32}$/.test(k)) return no(400); if (this.often(req, req.method === "POST" ? "send" : "me")) return no(429); const key = await hash(k), mine = r => ({ wait: r && r.wait ? JSON.parse(r.wait) : null, live: r && r.live ? JSON.parse(r.live) : null, no: r ? r.no : 0 });
      if (get) return say(mine(this.row(key))); if (req.method === "DELETE") { this.sql.exec("DELETE FROM folks WHERE key = ?", key); this.sweep(); return say({}); } if (req.method !== "POST") return no(405);
      const o = await body(); if (!o) return no(400); if (!looks(o.look)) return no(400, "look"); const name = named(o.name), lines = lined(o.lines); if (!name) return no(400, "name"); if (!lines) return no(400, "lines");
      const r = this.row(key), w = JSON.stringify({ look: o.look, name, lines }), now = Date.now();
      if (r) { if (r.live === w) this.sql.exec("UPDATE folks SET wait = NULL, no = 0, rev = rev + 1 WHERE key = ?", key); else this.sql.exec("UPDATE folks SET wait = ?, no = 0, rev = rev + 1, at = ? WHERE key = ?", w, now, key); }
      else { if (this.sql.exec("SELECT COUNT(*) AS n FROM folks WHERE wait IS NOT NULL").one().n >= FULL) return no(503); this.sql.exec("INSERT INTO folks VALUES (?, ?, ?, NULL, 1, 0, ?)", key, crypto.randomUUID().slice(0, 13), w, now); }
      return say(mine(this.row(key)));
    }
    if (at === "door") {
      if (this.often(req, "door")) return no(429); if (!await this.his(req)) return no(this.often(req, "wrong") ? 429 : 403);
      if (!get) {
        if (req.method !== "POST") return no(405); const o = await body(); if (!o || typeof o.id !== "string") return no(400); const r = this.sql.exec("SELECT * FROM folks WHERE id = ?", o.id).toArray()[0]; if (!r) return no(404);
        if (o.say === "pull") this.sql.exec("UPDATE folks SET live = NULL, no = 1 WHERE id = ?", r.id);
        else { if (!r.wait || r.rev !== o.rev) return no(409); if (o.say === "yes") { const w = JSON.parse(r.wait); if (o.name !== undefined && !(w.name = named(o.name))) return no(400, "name"); if (o.lines !== undefined && !(w.lines = lined(o.lines))) return no(400, "lines"); this.sql.exec("UPDATE folks SET live = ?, wait = NULL, no = 0 WHERE id = ?", JSON.stringify(w), r.id); } else if (o.say === "no") this.sql.exec("UPDATE folks SET wait = NULL, no = 1 WHERE id = ?", r.id); else return no(400); }      // they changed it while he was looking at the old one, so he's got to look again
        this.sweep();
      }
      const l = this.sql.exec("SELECT id, wait, live, rev, at FROM folks WHERE wait IS NOT NULL OR live IS NOT NULL ORDER BY at").toArray(), q = (r, k) => ({ id: r.id, rev: r.rev, at: r.at, ...JSON.parse(r[k]) }); return say({ wait: l.filter(r => r.wait).slice(0, 200).map(r => ({ ...q(r, "wait"), again: r.live ? 1 : 0 })), live: l.filter(r => r.live).map(r => q(r, "live")) });
    }
    return no(404);
  }
}
