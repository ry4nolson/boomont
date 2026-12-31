// what shows up when somebody pastes a link to the game: facebook, texts, discord. the regular one is in web/index.html, these are the addresses that get their own.
// whoever's asking never runs the game, they read the tags at the top and leave. so this hands out the same game with those tags swapped. the top of index.html turns the address into the ?make=1 kind.
// the pictures are 1200x630 in site/img. facebook hangs on to old ones, so a new picture gets a new file name.
const IMG = "https://boomont.com/img/";
export const CARDS = {
  "/make": { title: "make yourself in boomont", say: "pick a body, the hair, the clothes and a hat. then go drive around as them. free, in your browser.", img: "share-make.jpg", alt: "five made up people in the street, from tiny to giant, under the words make yourself" },
  "/watch": { title: "watch boomont play itself", say: "two minutes of it driving around by itself. tap when you want the wheel.", img: "share-watch.jpg", alt: "a black rat rod flying over an interchange, under the words it plays itself" },
  // no og:url on this one. facebook sends people to that instead of the link they tapped, and the code would be gone
  "/friend": { title: "get in here", say: "somebody wants you in boomont with them. open it and you land right next to their car.", img: "share-friend.jpg", alt: "a black rat rod and an orange muscle car side by side, under the words get in here", own: 1 },
};
export async function card(req, env) {
  const { origin, pathname, searchParams } = new URL(req.url), c = pathname === "/play" ? searchParams.has("with") && CARDS["/friend"] : CARDS[pathname]; if (req.method !== "GET" && req.method !== "HEAD") return new Response("nope", { status: 405 });
  const r = await env.ASSETS.fetch(new Request(origin + "/", { method: req.method })), h = new Headers(r.headers); h.delete("etag"); h.set("cache-control", "public, max-age=0, must-revalidate, no-transform");
  if (!c) return new Response(r.body, { status: r.status, headers: h });      // plain /play is just the game
  const set = v => ({ element(e) { e.setAttribute("content", v); } }), out = new HTMLRewriter().on("title", { element(e) { e.setInnerContent(c.title); } }).on('meta[name="description"]', set(c.say)).on('meta[property="og:title"]', set(c.title)).on('meta[property="og:description"]', set(c.say)).on('meta[property="og:image"]', set(IMG + c.img)).on('meta[property="og:image:alt"]', set(c.alt));
  if (!c.own) out.on('meta[property="og:type"]', { element(e) { e.after(`\n<meta property="og:url" content="https://play.boomont.com${pathname}">`, { html: true }); } });
  return out.transform(new Response(r.body, { status: r.status, headers: h }));
}
