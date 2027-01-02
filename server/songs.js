// songs from local bands, for the carport 88.1. people send ryan a file, he puts it on from his page, play.boomont.com/songs (web/songs.html), and it's on the radio with no update. room.js sends /song/ here.
// the songs are never in the repo. they sit in a cloudflare bucket, boomont-songs, one mp3 each, with the title and who it's by stuck to it.
//
//   GET    /song/live         what's on, newest first
//   GET    /song/now          what the carport's playing this second and what's after it. everybody gets the same answer, so everybody hears the same thing
//   GET    /song/play/id.mp3  one of those. skipping around in it works
//   GET    /song/mine         same as live but right this second. his key goes in x-door, the same one as the people page
//   POST   /song/mine         put one on: the mp3 is the body, and x-song is { title, by }, json with encodeURIComponent on it. his key only
//   DELETE /song/mine/id      take it off. his key only
//   GET    /song/talk/id.mp3  what darlene says before that one
//   POST   /song/talk/id      give her something to say: the mp3 is the body, and x-song is { say }, the words. his key only
//   DELETE /song/talk/id      she doesn't say anything before that one. his key only
// darlene's the dj. what she says sits in the same bucket, dj- and then the song's id. a song without one just plays.
import { DOOR, hash } from "./folks.js";

const MOST = 20e6, KEEP = 60e3, ALL = 9e9, TALK = 1e6, DJ = "dj-";      // the biggest song, how long we remember the list, everything together (cloudflare's free up to 10 gb), and the longest darlene gets, about a minute
const HEAD = { "x-content-type-options": "nosniff" }, say = (o, status = 200, cache = "no-store") => new Response(JSON.stringify(o), { status, headers: { ...HEAD, "content-type": "application/json", "cache-control": cache } }), no = (s, why = "") => say(why ? { why } : {}, s);
const words = (s, most = 60) => { s = typeof s === "string" ? s.normalize("NFC").replace(/\s+/g, " ").trim() : ""; return s && s.length <= most && !/[<>\p{C}]/u.test(s) ? s : null; }, mp3 = u => u[0] === 0xff && (u[1] & 0xe6) === 0xe2;
let last = null, lastAt = 0;

async function list(env) {
  const l = []; let cursor; do { const r = await env.SONGS.list({ include: ["customMetadata"], cursor }); l.push(...r.objects); cursor = r.truncated ? r.cursor : undefined; } while (cursor);
  const dj = new Map(l.filter(o => o.key.startsWith(DJ)).map(o => [o.key.slice(DJ.length), o]));
  last = l.filter(o => !o.key.startsWith(DJ)).sort((a, b) => b.uploaded - a.uploaded).map(o => { const d = dj.get(o.key); return { id: o.key, title: decodeURIComponent(o.customMetadata.title), by: decodeURIComponent(o.customMetadata.by), size: o.size, at: +o.uploaded, ...d ? { talk: +(d.size / 16000).toFixed(2), say: decodeURIComponent(d.customMetadata.say) } : {} }; }); lastAt = Date.now(); return last;
}
export const heard = async env => last && Date.now() - lastAt < KEEP ? last : list(env);
// the station. there's no stream running anywhere, just a clock: the songs go around forever in an order that only depends on what time it is, so anybody who asks gets the same spot in the same song.
// every lap is shuffled different, and the last song of one is never the first of the next. `in` is how many seconds into it we are, less than zero is how long till it starts. if darlene's got something to say first, `talk` is how long she goes, and it's part of the song's turn
export const GAP = 0.4, AHEAD = 12, seconds = q => q.size / 16000, lead = q => q.talk ? q.talk + GAP : 0;      // they're all 128k, songs.html makes them that way
export function rota(songs, t) {
  const l = [...songs].sort((a, b) => a.id < b.id ? -1 : 1), lap = l.reduce((s, q) => s + lead(q) + seconds(q) + GAP, 0), out = []; if (!l.length) return out;
  const mix = n => { const o = [...l]; let x = Math.imul(n + 409, 2654435761) >>> 0; for (let i = o.length - 1; i > 0; i--) { x = Math.imul(x ^ x >>> 15, 2246822519) + 88 >>> 0; x = (x ^ x >>> 13) >>> 0; const j = x % (i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; };
  const order = n => { const o = mix(n); if (o.length > 2 && o[0].id === mix(n - 1).at(-1).id) [o[0], o[1]] = [o[1], o[0]]; return o; };
  for (let n = Math.floor(t / lap), at = n * lap; out.length < AHEAD; n++) for (const q of order(n)) { const long = seconds(q); at += lead(q); if (at + long + GAP > t && out.length < AHEAD) out.push({ id: q.id, title: q.title, by: q.by, in: +(t - at).toFixed(2), long: +long.toFixed(2), ...q.talk ? { talk: q.talk } : {} }); at += long + GAP; }
  return out;
}
async function play(id, req, env) {
  if (req.method !== "GET") return no(405); const ranged = req.headers.has("range"), o = await env.SONGS.get(id, ranged ? { range: req.headers } : {}).catch(() => null); if (!o) return no(404);
  const r = ranged && o.range, from = r ? r.suffix !== undefined ? Math.max(0, o.size - r.suffix) : r.offset || 0 : 0, n = r ? Math.min(r.length ?? r.suffix ?? o.size, o.size - from) : o.size;
  return new Response(o.body, { status: r ? 206 : 200, headers: { ...HEAD, "content-type": "audio/mpeg", "accept-ranges": "bytes", "cache-control": "public, max-age=86400", etag: o.httpEtag, "content-length": String(n), ...r ? { "content-range": `bytes ${from}-${from + n - 1}/${o.size}` } : {} } });
}
export async function song(req, env) {
  const at = new URL(req.url).pathname.slice(6), id = (/^(?:play|mine|talk)\/([0-9a-f]{16})(?:\.mp3)?$/.exec(at) || [])[1];
  if (at === "live") return req.method === "GET" ? say((await heard(env)).map(({ id, title, by }) => ({ id, title, by })), 200, "public, max-age=60") : no(405);
  if (at === "now") return req.method === "GET" ? say(rota(await heard(env), Date.now() / 1000)) : no(405);
  const talk = at.startsWith("talk/"); if (id && at.startsWith("play/")) return play(id, req, env); if (id && talk && req.method === "GET") return play(DJ + id, req, env);
  if (at !== "mine" && !(id && (talk || at.startsWith("mine/")))) return no(404);
  if (await hash(req.headers.get("x-door") || "") !== (env.DOOR || DOOR)) return no(403);
  if (talk && req.method === "POST") {
    let o; try { o = JSON.parse(decodeURIComponent(req.headers.get("x-song") || "")); } catch (e) {} const say_ = words(o && o.say, 400); if (!say_) return no(400, "say"); if (!await env.SONGS.head(id)) return no(404);
    const b = await req.arrayBuffer(); if (b.byteLength > TALK) return no(413); if (b.byteLength < 4 || !mp3(new Uint8Array(b, 0, 4))) return no(400, "song"); await env.SONGS.put(DJ + id, b, { httpMetadata: { contentType: "audio/mpeg" }, customMetadata: { say: encodeURIComponent(say_) } }); return say(await list(env));
  }
  if (id) { if (req.method !== "DELETE") return no(405); await env.SONGS.delete(talk ? DJ + id : [id, DJ + id]); return say(await list(env)); }
  if (req.method === "GET") return say(await list(env)); if (req.method !== "POST") return no(405);
  let o; try { o = JSON.parse(decodeURIComponent(req.headers.get("x-song") || "")); } catch (e) {} const title = words(o && o.title), by = words(o && o.by); if (!title) return no(400, "title"); if (!by) return no(400, "by");
  if (+req.headers.get("content-length") > MOST) return no(413); const b = await req.arrayBuffer(); if (b.byteLength > MOST) return no(413); if (b.byteLength < 4 || !mp3(new Uint8Array(b, 0, 4))) return no(400, "song");
  if ((await list(env)).reduce((s, q) => s + q.size, b.byteLength) > ALL) return no(507, "full");
  // the title goes along as plain letters, because what's stuck to a file can't have accents in it
  await env.SONGS.put(crypto.randomUUID().replace(/-/g, "").slice(0, 16), b, { httpMetadata: { contentType: "audio/mpeg" }, customMetadata: { title: encodeURIComponent(title), by: encodeURIComponent(by) } }); return say(await list(env));
}
