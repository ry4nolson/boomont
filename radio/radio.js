// the carport 88.1, as real internet radio. one address, /carport.mp3, and it never ends: a 128k mp3 stream, the kind every radio app knows how to open. the car in the game and boomont.com/carport play this same one.
// what's on comes from the same clock as /song/now (rota in server/songs.js), so they always agree. the tower only runs while somebody's listening. nobody on, nothing's running and it costs nothing, and the next person lands right where it would've been.
import { DurableObject } from "cloudflare:workers";
import { DOOR, hash } from "../server/folks.js";
import { GAP, heard, rota } from "../server/songs.js";

const FRAME = 1152 / 44100, BURST = 6, META = 16000, BEHIND = 30 * 16000, MOST = 500;      // how long one piece of an mp3 is, how many seconds you get up front so it starts right away (air.js knows this one too), how often apps that ask get the song's name, how far behind somebody can fall before we hang up, and how many at once
const HUSH = new Uint8Array(417); HUSH.set([0xff, 0xfb, 0x90, 0x04]);      // one piece of nothing, for between songs. it has to be stereo like the songs, or some players trip over the change
const HEAD = { "content-type": "audio/mpeg", "cache-control": "no-store, no-transform", "access-control-allow-origin": "*", "x-content-type-options": "nosniff", "icy-name": "the carport 88.1", "icy-description": "nobody but locals", "icy-genre": "local", "icy-url": "https://boomont.com/carport", "icy-br": "128", "icy-pub": "1" };

export default {
  async fetch(req, env) {
    const { pathname: at, searchParams: q } = new URL(req.url); if (at === "/say") return say(req, env, q.get("voice") || ""); if (at === "/") return Response.redirect("https://boomont.com/carport", 302); if (at !== "/carport.mp3") return new Response("nothing here", { status: 404 });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "icy-metadata, range" } });
    if (req.method === "HEAD") return new Response(null, { headers: HEAD }); if (req.method !== "GET") return new Response("nope", { status: 405 });
    return env.TOWER.getByName("all").fetch(req);
  },
};

// darlene's voice. ryan's songs page (web/songs.html) sends what she says and gets a recording back. his key only. it's cloudflare's own text to speech, free for about 3,600 letters a day
const VOICE = "janus", DOORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "x-door" };
async function say(req, env, voice) {
  const no = (status, why) => new Response(JSON.stringify({ why }), { status, headers: { ...DOORS, "content-type": "application/json" } });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...DOORS, "access-control-allow-methods": "POST", "access-control-max-age": "86400" } }); if (req.method !== "POST") return no(405);
  if (await hash(req.headers.get("x-door") || "") !== (env.DOOR || DOOR)) return no(403); const text = (await req.text()).trim(); if (!text || text.length > 400) return no(400, "say");
  try { const r = await env.AI.run("@cf/deepgram/aura-2-en", { text, speaker: /^[a-z]{3,12}$/.test(voice) ? voice : VOICE, encoding: "mp3" }, { returnRawResponse: true }); if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 300)}`); return new Response(r.body, { headers: { ...DOORS, "content-type": "audio/mpeg", "cache-control": "no-store" } }); } catch (e) { console.error(e); return no(502, "voice"); }
}

// where every piece of a song starts. skips anything stuck on the front, and the piece that only says how long the song is, or players get confused when it goes by in the middle
const RATES = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
export function cut(b) {
  const out = []; let i = 0; if (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) i = 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]);
  while (i + 4 <= b.length) { const kb = RATES[b[i + 2] >> 4]; if (b[i] !== 0xff || (b[i + 1] & 0xfe) !== 0xfa || !kb || b[i + 2] & 12) { i++; continue; } const n = Math.floor(144000 * kb / 44100) + (b[i + 2] >> 1 & 1); if (i + n > b.length) break; out.push(i); i += n; }
  if (out.length) { const t = String.fromCharCode(...b.subarray(out[0], out[0] + 48)); if (/Xing|Info/.test(t)) out.shift(); } out.push(i); return out;
}
const dj = s => ({ id: "dj-" + s.id });
const label = s => { const t = new TextEncoder().encode(`StreamTitle='${s ? `${s.by} - ${s.title}`.replace(/'/g, "\u2019") : "the carport 88.1"}';`), b = new Uint8Array(1 + Math.ceil(t.length / 16) * 16); b[0] = (b.length - 1) / 16; b.set(t, 1); return b; };
const glue = l => { const o = new Uint8Array(l.reduce((s, b) => s + b.length, 0)); let i = 0; for (const b of l) { o.set(b, i); i += b.length; } return o; };

export class Tower extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.ears = new Set(); this.recent = []; this.songs = new Map(); this.at = 0; this.cur = null; this.busy = null; this.timer = 0; }

  async fetch(req) {
    if (this.ears.size >= MOST) return new Response("full", { status: 503, headers: { "access-control-allow-origin": "*", "retry-after": "60" } });
    if (!this.timer) { this.recent = []; this.cur = null; this.at = Date.now() / 1000 - BURST; this.timer = setInterval(() => this.more(), 1000); }
    const ear = { c: null, meta: req.headers.get("icy-metadata") === "1", left: META, said: null }; this.ears.add(ear);      // in before anything's waited on, or the last one leaving could shut it off under us
    const body = new ReadableStream({ start: c => { ear.c = c; }, cancel: () => this.bye(ear) }, { highWaterMark: BEHIND, size: b => b.byteLength });
    ear.wait = true; await this.more(); ear.wait = false; for (const r of this.recent) this.send(ear, r);
    return new Response(body, { headers: ear.meta ? { ...HEAD, "icy-metaint": String(META) } : HEAD });
  }
  bye(ear, hang) { if (!this.ears.delete(ear)) return; if (hang) try { ear.c.close(); } catch (e) {} if (!this.ears.size) { clearInterval(this.timer); this.timer = 0; this.recent = []; this.songs.clear(); this.cur = null; } }

  send(ear, { b, s }) {
    try {
      if (ear.c.desiredSize <= 0) return this.bye(ear, true); if (!ear.meta) return ear.c.enqueue(b);
      const out = []; let i = 0; while (i < b.length) { const n = Math.min(ear.left, b.length - i); out.push(b.subarray(i, i + n)); i += n; if (!(ear.left -= n)) { const id = s ? s.id : ""; out.push(ear.said === id ? new Uint8Array(1) : label(s)); ear.said = id; ear.left = META; } } ear.c.enqueue(glue(out));
    } catch (e) { this.bye(ear); }
  }

  // everything from where we left off up to right now. one at a time
  more() { return this.busy ??= this.fill().catch(e => { console.error(e); this.at = Math.max(this.at, Date.now() / 1000 - BURST); this.cur = null; }).finally(() => { this.busy = null; }); }
  async fill() {
    const end = Date.now() / 1000; if (end - this.at > BURST * 3) { this.at = end - BURST; this.cur = null; }      // it froze for a while. pick it up from now
    while (this.at < end) {
      const c = this.cur && this.at < this.cur.till ? this.cur : await this.next(), out = []; const to = Math.min(end, c.till, this.at + 1);
      while (this.at < to) { const i = c.i++; out.push(c.cuts && i < c.cuts.length - 1 ? c.b.subarray(c.cuts[i], c.cuts[i + 1]) : HUSH); this.at += FRAME; }
      const r = { b: glue(out), s: c.s, at: this.at }; this.recent.push(r); while (this.recent.length > 1 && this.recent[0].at < end - BURST) this.recent.shift(); for (const e of this.ears) if (!e.wait) this.send(e, r);
    }
    const c = this.cur; if (c?.then && c.till - end < 25) for (const n of [c.then, c.then.talk && dj(c.then)]) if (n) this.song(n).catch(() => {});      // get the next one ahead of time
  }
  async next() {
    const [s, n] = rota(await heard(this.env), this.at); if (!s) return this.cur = { till: this.at + 15, i: 0, s: null };
    const wait = -s.in, talks = s.talk && wait > 0.05, q = await this.song(talks ? dj(s) : s).catch(e => { console.error(e); return null; }); for (const k of this.songs.keys()) if (![s.id, n?.id].includes(k.replace("dj-", ""))) this.songs.delete(k);
    if (talks) return this.cur = { ...q, s, i: Math.max(0, Math.round((s.talk + GAP - wait) / FRAME)), till: this.at + wait, then: s };      // darlene first
    return this.cur = { ...q, s: q ? s : null, i: Math.max(0, Math.round(s.in / FRAME)), till: this.at - s.in + s.long + GAP, then: n };
  }
  song({ id }) { let p = this.songs.get(id); if (!p) { p = this.env.SONGS.get(id).then(o => { if (!o) throw new Error("no " + id); return o.arrayBuffer(); }).then(a => { const b = new Uint8Array(a); return { b, cuts: cut(b) }; }); p.catch(() => this.songs.delete(id)); this.songs.set(id, p); } return p; }
}
