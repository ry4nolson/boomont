// how many people play. it's a pile of tallies, one page per day, and that's all it is.
// no names, no ids, no cookies, no addresses kept. the game says "one more person today" or "five more minutes" and a number goes up. there's no way to tell who, or that two of them were the same person.
// web/count.js and site/count.js send them, web/numbers.html shows them. README "counting".
import { DurableObject } from "cloudflare:workers";

const OK = /^(page|open|w(5|15|30|60|99)|start|(in|out)\.(page|open|play|m1)|o\.(iphone|ipad|android|mac|windows|other)|u\.(safari|chrome|samsung|firefox|edge|other)|a\.(facebook|instagram|tiktok|other)|v\.(iphone|ipad|android|mac|windows|other|app)\.(n|fps|slow)|f\.(link|open|[2-5]|sec)|c\.(any|touch|keys|ps|xbox|pad)|b\.([0-9]|[12][0-9]|30)|t\.(1|2|3|6|11|26)|n\.(play|move|call|job|gator|cam)|play|people|new|sec|m(1|5|15|30|60)|phone|tablet|computer|site|map|folks|tap|j\.[a-z0-9]{1,12}\.(go|won|lost|quit)|g\.[a-z0-9]{1,12}\.(who|go|won|lost|quit)|p\.[a-z0-9]{1,12}\.(who|go|pick)|s\.[0-9a-f]{16}\.(who|go|all))$/;      // everything that gets counted. the readme says what each one is
const FROM = /^https:\/\/(play\.|www\.)?boomont\.com$|^https:\/\/boomont\.(beard\.workers\.dev|netlify\.app)$/, BIG = 2000, KEYS = 800, SONGS = 300, RATE = 600, SPAN = 600e3;      // a whole phone company can come from one address, so the limit's high
// the numbers page needs a key. this is a scrambled copy, you can't get the key back out of it. to change it: make up a long random one, put its sha-256 here
const LOCK = "18a9d36f083bb2139c2823b119869e06f8f21b9d5cb39e4fe46aad95c17e38ad";

const say = (t, status = 200) => new Response(t, { status, headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
const hex = async t => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map(v => v.toString(16).padStart(2, "0")).join("");
export async function count(req, env) {
  const u = new URL(req.url), there = env.COUNT.getByName("all");
  if (u.pathname === "/count") {
    const from = req.headers.get("origin") || ""; if (req.method !== "POST") return say("{}", 405); if (!FROM.test(from) && from !== u.origin) return say("{}", 403);
    if (+req.headers.get("content-length") > BIG) return say("{}", 413); return there.fetch(req);
  }
  if (req.method !== "GET") return say("{}", 405); if (await hex(req.headers.get("x-key") || "") !== (env.NUMBERS_LOCK || LOCK)) return say("{}", 403);
  return there.fetch(req);
}

// a day is a day in beaumont
const clock = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" });
export function when(t = Date.now()) { const p = Object.fromEntries(clock.formatToParts(t).map(q => [q.type, q.value])); return { day: `${p.year}-${p.month}-${p.day}`, hour: +p.hour }; }

export class Count extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.sql = ctx.storage.sql; this.seen = new Map(); this.sql.exec("CREATE TABLE IF NOT EXISTS days (day TEXT PRIMARY KEY, n TEXT NOT NULL) WITHOUT ROWID"); }
  // addresses only get looked at in here, in memory, to stop one place from running up the numbers. never written down
  often(req) {
    const now = Date.now(), k = req.headers.get("CF-Connecting-IP") || ""; if (this.seen.size > 5000) for (const [q, v] of this.seen) if (v.till < now) this.seen.delete(q);
    let r = this.seen.get(k); if (!r || r.till < now) this.seen.set(k, r = { n: 0, till: now + SPAN }); return ++r.n > RATE;
  }
  async fetch(req) {
    if (req.method === "GET") return say(JSON.stringify({ now: when(), days: this.sql.exec("SELECT day, n FROM days ORDER BY day").toArray().map(r => ({ day: r.day, ...JSON.parse(r.n) })) }));
    if (this.often(req)) return say("{}", 429); const t = await req.text(); if (t.length > BIG) return say("{}", 413);
    let o; try { o = JSON.parse(t); } catch (e) { return say("{}", 400); } if (!o || typeof o !== "object" || Array.isArray(o)) return say("{}", 400);
    // nothing's awaited from here down, so two at once can't lose each other's
    const { day, hour } = when(), row = this.sql.exec("SELECT n FROM days WHERE day = ?", day).toArray()[0], n = row ? JSON.parse(row.n) : {}; const song = k => k.startsWith("s."), songs = Object.keys(n).filter(song).length, left = [KEYS - Object.keys(n).length + songs, SONGS - songs]; let any = 0;      // songs get their own room, so a pile of them can't crowd out the rest
    const add = (k, v) => { if (!(k in n)) { if (left[+song(k)] < 1) return; left[+song(k)]--; n[k] = 0; } n[k] += v; any = 1; };
    for (const k of Object.keys(o).slice(0, 40)) { const v = o[k]; if (!OK.test(k) || !Number.isInteger(v) || v < 1) continue; add(k, Math.min(v, k === "sec" || k === "f.sec" ? 900 : k.endsWith(".fps") ? 240 : /^[jgs]\..*(go|won|lost|quit|all)$/.test(k) ? 20 : 1)); if (k === "play") add("h" + hour, 1); }
    if (any) this.sql.exec("INSERT INTO days VALUES (?, ?) ON CONFLICT (day) DO UPDATE SET n = excluded.n", day, JSON.stringify(n)); return say("{}");
  }
}
