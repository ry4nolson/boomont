// songs from local bands, for the carport 88.1. people send ryan a file, he puts it on from his page, play.boomont.com/songs (web/songs.html), and it's on the radio with no update. room.js sends /song/ here.
// the songs are never in the repo. they sit in a cloudflare bucket, boomont-songs, one mp3 each, with the title and who it's by stuck to it.
//
//   GET    /song/live         what's on, newest first
//   GET    /song/play/id.mp3  one of those. skipping around in it works
//   GET    /song/mine         same as live but right this second. his key goes in x-door, the same one as the people page
//   POST   /song/mine         put one on: the mp3 is the body, and x-song is { title, by }, json with encodeURIComponent on it. his key only
//   DELETE /song/mine/id      take it off. his key only
import { DOOR, hash } from "./folks.js";

const MOST = 20e6, KEEP = 60e3, ALL = 9e9;      // the biggest song, how long we remember the list, and everything together. cloudflare's free up to 10 gb
const HEAD = { "x-content-type-options": "nosniff" }, say = (o, status = 200, cache = "no-store") => new Response(JSON.stringify(o), { status, headers: { ...HEAD, "content-type": "application/json", "cache-control": cache } }), no = (s, why = "") => say(why ? { why } : {}, s);
const words = s => { s = typeof s === "string" ? s.normalize("NFC").replace(/\s+/g, " ").trim() : ""; return s && s.length <= 60 && !/[<>\p{C}]/u.test(s) ? s : null; }, mp3 = u => u[0] === 0xff && (u[1] & 0xe6) === 0xe2;
let last = null, lastAt = 0;

async function list(env) {
  const l = []; let cursor; do { const r = await env.SONGS.list({ include: ["customMetadata"], cursor }); l.push(...r.objects); cursor = r.truncated ? r.cursor : undefined; } while (cursor);
  last = l.sort((a, b) => b.uploaded - a.uploaded).map(o => ({ id: o.key, title: decodeURIComponent(o.customMetadata.title), by: decodeURIComponent(o.customMetadata.by), size: o.size, at: +o.uploaded })); lastAt = Date.now(); return last;
}
async function play(id, req, env) {
  if (req.method !== "GET") return no(405); const ranged = req.headers.has("range"), o = await env.SONGS.get(id, ranged ? { range: req.headers } : {}).catch(() => null); if (!o) return no(404);
  const r = ranged && o.range, from = r ? r.suffix !== undefined ? Math.max(0, o.size - r.suffix) : r.offset || 0 : 0, n = r ? Math.min(r.length ?? r.suffix ?? o.size, o.size - from) : o.size;
  return new Response(o.body, { status: r ? 206 : 200, headers: { ...HEAD, "content-type": "audio/mpeg", "accept-ranges": "bytes", "cache-control": "public, max-age=86400", etag: o.httpEtag, "content-length": String(n), ...r ? { "content-range": `bytes ${from}-${from + n - 1}/${o.size}` } : {} } });
}
export async function song(req, env) {
  const at = new URL(req.url).pathname.slice(6), id = (/^(?:play|mine)\/([0-9a-f]{16})(?:\.mp3)?$/.exec(at) || [])[1];
  if (at === "live") return req.method === "GET" ? say((last && Date.now() - lastAt < KEEP ? last : await list(env)).map(({ id, title, by }) => ({ id, title, by })), 200, "public, max-age=60") : no(405);
  if (id && at.startsWith("play/")) return play(id, req, env);
  if (at !== "mine" && !(id && at.startsWith("mine/"))) return no(404);
  if (await hash(req.headers.get("x-door") || "") !== (env.DOOR || DOOR)) return no(403);
  if (id) { if (req.method !== "DELETE") return no(405); await env.SONGS.delete(id); return say(await list(env)); }
  if (req.method === "GET") return say(await list(env)); if (req.method !== "POST") return no(405);
  let o; try { o = JSON.parse(decodeURIComponent(req.headers.get("x-song") || "")); } catch (e) {} const title = words(o && o.title), by = words(o && o.by); if (!title) return no(400, "title"); if (!by) return no(400, "by");
  if (+req.headers.get("content-length") > MOST) return no(413); const b = await req.arrayBuffer(); if (b.byteLength > MOST) return no(413); if (b.byteLength < 4 || !mp3(new Uint8Array(b, 0, 4))) return no(400, "song");
  if ((await list(env)).reduce((s, q) => s + q.size, b.byteLength) > ALL) return no(507, "full");
  // the title goes along as plain letters, because what's stuck to a file can't have accents in it
  await env.SONGS.put(crypto.randomUUID().replace(/-/g, "").slice(0, 16), b, { httpMetadata: { contentType: "audio/mpeg" }, customMetadata: { title: encodeURIComponent(title), by: encodeURIComponent(by) } }); return say(await list(env));
}
