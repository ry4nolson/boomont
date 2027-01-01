// art by people from around here, for the billboards, walls and traffic boxes in the game. people send ryan a picture, he puts it up from his page, play.boomont.com/localart (web/localart.html), and it's up with no update. room.js sends /localart/ here.
// same deal as the songs next door (songs.js): none of it's in the repo. it sits in its own cloudflare bucket, boomont-art, with the title, who made it and where it goes stuck to it. where it can go is web/artspots.js.
//
//   GET    /localart/live     what's up, oldest first
//   GET    /localart/pic/id   one of those
//   GET    /localart/mine     same as live but right this second. his key goes in x-door, the same one as the people page
//   POST   /localart/mine     put one up: the picture is the body, jpeg or webp, and x-art is { title, by, spot, w, h }, json with encodeURIComponent on it. his key only
//   DELETE /localart/mine/id  take it down. his key only
import { DOOR, hash } from "./folks.js";

const MOST = 3e6, KEEP = 60e3, ALL = 9e8;      // the biggest picture, how long we remember the list, and everything together. the songs quit at 9 gb, so this stays under what's left of the free 10
const HEAD = { "x-content-type-options": "nosniff" }, say = (o, status = 200, cache = "no-store") => new Response(JSON.stringify(o), { status, headers: { ...HEAD, "content-type": "application/json", "cache-control": cache } }), no = (s, why = "") => say(why ? { why } : {}, s);
const words = s => { s = typeof s === "string" ? s.normalize("NFC").replace(/\s+/g, " ").trim() : ""; return s && s.length <= 60 && !/[<>\p{C}]/u.test(s) ? s : null; }, size = v => Number.isInteger(v) && v > 0 && v <= 4096, kind = u => u[0] === 0xff && u[1] === 0xd8 && u[2] === 0xff ? "image/jpeg" : String.fromCharCode(...u.slice(0, 4), ...u.slice(8, 12)) === "RIFFWEBP" ? "image/webp" : null;
let last = null, lastAt = 0;

async function list(env) {
  const l = []; let cursor; do { const r = await env.ART.list({ include: ["customMetadata"], cursor }); l.push(...r.objects); cursor = r.truncated ? r.cursor : undefined; } while (cursor);
  last = l.sort((a, b) => a.uploaded - b.uploaded).map(o => { const m = o.customMetadata; return { id: o.key, title: decodeURIComponent(m.title), by: decodeURIComponent(m.by), spot: m.spot, w: +m.w, h: +m.h, size: o.size }; }); lastAt = Date.now(); return last;
}
export async function art(req, env) {
  const at = new URL(req.url).pathname.slice(10), id = (/^(?:pic|mine)\/([0-9a-f]{16})$/.exec(at) || [])[1];
  if (at === "live") return req.method === "GET" ? say((last && Date.now() - lastAt < KEEP ? last : await list(env)).map(({ size, ...q }) => q), 200, "public, max-age=60") : no(405);
  if (id && at.startsWith("pic/")) { if (req.method !== "GET") return no(405); const o = await env.ART.get(id); return o ? new Response(o.body, { headers: { ...HEAD, "content-type": o.httpMetadata.contentType, "cache-control": "public, max-age=86400", etag: o.httpEtag } }) : no(404); }
  if (at !== "mine" && !(id && at.startsWith("mine/"))) return no(404);
  if (await hash(req.headers.get("x-door") || "") !== (env.DOOR || DOOR)) return no(403);
  if (id) { if (req.method !== "DELETE") return no(405); await env.ART.delete(id); return say(await list(env)); }
  if (req.method === "GET") return say(await list(env)); if (req.method !== "POST") return no(405);
  let o; try { o = JSON.parse(decodeURIComponent(req.headers.get("x-art") || "")); } catch (e) {} const title = words(o && o.title), by = words(o && o.by); if (!title) return no(400, "title"); if (!by) return no(400, "by"); if (!/^(board|mural|box)-\d{1,3}[ab]?$/.test(o.spot)) return no(400, "spot"); if (!size(o.w) || !size(o.h)) return no(400, "size");
  if (+req.headers.get("content-length") > MOST) return no(413); const b = await req.arrayBuffer(); if (b.byteLength > MOST) return no(413); const type = b.byteLength > 12 && kind(new Uint8Array(b, 0, 12)); if (!type) return no(400, "open");
  if ((await list(env)).reduce((s, q) => s + q.size, b.byteLength) > ALL) return no(507, "full");
  await env.ART.put(crypto.randomUUID().replace(/-/g, "").slice(0, 16), b, { httpMetadata: { contentType: type }, customMetadata: { title: encodeURIComponent(title), by: encodeURIComponent(by), spot: o.spot, w: String(o.w), h: String(o.h) } }); return say(await list(env));
}
