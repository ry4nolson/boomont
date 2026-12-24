// playing with friends. this passes messages between the people on the same link, and that's all it does.
// it keeps nothing, knows nothing about the game, and doesn't trust anybody: it says who a message is from, and drops anything too big or too often.
// web/net.js is the other half. the game itself is still plain files, cloudflare only runs this for /room/ addresses.
import { DurableObject } from "cloudflare:workers";

const MOST = 8, WORDS = 700, BYTES = 120, RATE = 45, QUIET = 25000;      // people in a room, longest text, longest position, messages a second, and how long till we figure they're gone
const KINDS = new Set(["me", "hit", "honk", "sky"]);                       // what people can say to each other

export default {
  async fetch(req, env) {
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
