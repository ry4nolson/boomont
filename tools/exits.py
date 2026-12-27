"""room to get on and off loop 409. every exit gets a lane of its own beside the loop before it splits off, every on ramp gets one to speed up in, and the ramps
bend slow enough to take fast. run it on web/map.json, last: python3 tools/exits.py. running it twice changes nothing. meters, x east, y south.
it only moves the loop end of a ramp, the bottom stays put, so a town never notices. `aux` on a ramp is the part that's one more lane of the loop, from and to in meters down the ramp."""
import base64, json, math, os, sys, zlib

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web")
M = json.load(open(f"{WEB}/map.json")); REAL = json.load(open(f"{WEB}/real.json")); R, N = M["roads"], M["names"]
if any("aux" in r for r in R): sys.exit("already done")

BESIDE, FEED = 10.4, 23.0                 # from the middle of one side of the loop to the lane, close enough that the game takes it for the same pavement. and to the feeder
TAPER, SPLIT = 60, 57                     # how long the lane takes to open up, and how far past the old exit it splits off
OFF, ON = 230, 160                        # how much sooner a lane starts, how much longer one goes on. less if there's another ramp close
TOWER = [(1869.4, 3009.6), (1904.7, 3050.4)]      # the grudge bridge stands right by the bottom of two of them. those keep their old tight bend down there
r1 = lambda v: round(float(v) * 10) / 10 + 0.0
pts = lambda r: list(zip(r["p"][::2], r["p"][1::2]))
flat = lambda l: [v for q in l for v in q]
ease = lambda t: t * t * (3 - 2 * t)
LOOP = [r for r in R if r["c"] == 0 and r.get("n") is not None and N[r["n"]] == "Loop 409"]


class Ring:                               # one side of the loop, all the way around
    def __init__(s, r0):
        by = {pts(r)[0]: r for r in LOOP}; s.roads, s.p, r = [], [], r0
        while r not in s.roads: s.roads.append(r); s.p += pts(r)[:-1]; r = by[pts(r)[-1]]
        s.p.append(s.p[0]); s.s = [0.0]
        for a, b in zip(s.p, s.p[1:]): s.s.append(s.s[-1] + math.dist(a, b))
        s.L = s.s[-1]
    def on(s, u):
        u %= s.L; i = max(0, min(len(s.s) - 2, next((i for i, v in enumerate(s.s) if v > u), len(s.s)) - 1)); t = (u - s.s[i]) / (s.s[i + 1] - s.s[i]); a, b = s.p[i], s.p[i + 1]; return a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
    def at(s, u, off):                    # u meters along, off meters to the right
        q, a, b = s.on(u), s.on(u - 12), s.on(u + 12); d = math.dist(a, b); return q[0] - off * (b[1] - a[1]) / d, q[1] + off * (b[0] - a[0]) / d
    def corner(s, u):                     # a corner on the loop right there, or the one that's already close
        q = s.on(u); v = min(s.p, key=lambda v: math.dist(v, q))
        if math.dist(v, q) < 4: return v
        v = (r1(q[0]), r1(q[1])); best = (1e9,)
        for r in s.roads:
            p = pts(r)
            for i, (a, b) in enumerate(zip(p, p[1:])): e = math.dist(a, q) + math.dist(q, b) - math.dist(a, b); best = min(best, (e, id(r), i, r), key=lambda k: k[0])
        _, _, i, r = best; p = pts(r); p.insert(i + 1, v); r["p"] = flat(p); return v

rings = [Ring(LOOP[0])]; rings.append(Ring(next(r for r in LOOP if r not in rings[0].roads))); new = []
for g in rings:
    where = dict(zip(g.p[:-1], g.s)); ev = []
    for r in R:
        if r in LOOP or r["c"] not in (0, 5): continue
        p = pts(r)
        if p[0] in where: ev.append((where[p[0]], "off", r))
        if p[-1] in where: ev.append((where[p[-1]], "on", r))
    ev.sort(key=lambda e: e[0]); plan = []
    for i, (u, way, r) in enumerate(ev):
        if r["c"] == 0: continue          # 69 is four lanes wide where it leaves, it doesn't need one
        if way == "off":
            v, was, o = ev[i - 1]; gap = (u - v) % g.L; more = min(OFF, gap * 0.6 - 20 if was == "on" else gap - (55 if o["c"] == 0 else 90))      # right behind another exit it can't start till that one's ramp is out of the way
        else:
            v, nxt, _ = ev[(i + 1) % len(ev)]; gap = (v - u) % g.L
            if nxt == "on" and gap < 400: continue
            more = min(ON, gap * 0.4 - 20 if nxt == "off" else gap - 200)
        if more > 40: plan.append((u, way, r, more))
    for u, way, r, more in plan:
        k = 1 if way == "off" else -1; p = pts(r)[::k]; far = r["x"] == "stack"      # everything's worked out going away from the loop
        total = 200 if far else 250; to = 38.0 if far else FEED; steps = lambda a, b, n: [a + (b - a) * i / n for i in range(n + 1)]
        off = lambda d: BESIDE * ease(max(0, min(1, (d + more) / TAPER))) + (to - BESIDE) * ease(max(0, min(1, (d - SPLIT) / (total - SPLIT))))
        if any(math.dist(q, t) < 14 for q in p for t in TOWER): off = lambda d: BESIDE * ease(max(0, min(1, (d + more) / TAPER))) + 1.1 * ease(max(0, min(1, (d - SPLIT) / 40))) + (FEED - 11.5) * ease(max(0, min(1, (d - 195) / 55))); print("  goes around the bridge")
        line = [g.at(u + k * d, off(d)) for d in steps(-more, total, round((total + more) / 10))]; line[0] = g.corner(u - k * more)
        if far:                           # the stack's ramps keep going the way they were from there
            end = line[-1]; j = next(j for j, q in enumerate(p) if math.dist(q, g.p[0]) >= 0 and (sum(math.dist(a, b) for a, b in zip(p[:j], p[1:j + 1])) > total + 12)); print("  joins the old ramp", round(min(math.dist(end, q) for q in p), 1), "m from one of its corners"); line += p[j:]
        else: print("  bottom moved", round(math.dist(line[-1], p[-1]), 2)); line[-1] = p[-1]
        q = []
        for v in line:
            v = (r1(v[0]), r1(v[1]))
            if not q or math.dist(v, q[-1]) > 0.5: q.append(v)
        q[-1] = p[-1]; L = sum(math.dist(a, b) for a, b in zip(q, q[1:])); a, b = TAPER * 0.45, more + SPLIT; r["aux"] = [round(v) for v in ((a, b) if k > 0 else (L - b, L - a))]; r["p"] = flat(q[::k]); new.append(r); print(way, [round(v) for v in g.on(u)], "lane", round(b - a), "m")

# ---------------------------------------------------------------- what's in the way
def near(q, lines):                       # how far from the middle of the closest ramp
    best = 1e9
    for box, p in lines:
        if not (box[0] < q[0] < box[2] and box[1] < q[1] < box[3]): continue
        for a, b in zip(p, p[1:]):
            L = math.dist(a, b) ** 2 or 1; t = max(0, min(1, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / L)); best = min(best, math.dist((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), q))
    return best
lines = [((min(x for x, _ in p) - 15, min(y for _, y in p) - 15, max(x for x, _ in p) + 15, max(y for _, y in p) + 15), p) for p in map(pts, new)]
def hits(b):
    p = pts(b); return any(near((a[0] + (c[0] - a[0]) * t / 4, a[1] + (c[1] - a[1]) * t / 4), lines) < 6 for a, c in zip(p, p[1:] + p[:1]) for t in range(4))
for where, m in [("boomont", M)] + [(t, json.load(open(f"{WEB}/towns/{t}/map.json"))) for t in sorted(os.listdir(f"{WEB}/towns")) if os.path.isdir(f"{WEB}/towns/{t}")]:
    l = [b for b in m.get("buildings", []) if len(b.get("p", [])) >= 6 and hits(b)]
    if l: print("LOOK a building's in the way in", where, [(b["p"][:2], b.get("lm")) for b in l])
CH = 250
def clear(T):                             # no trees coming up through it
    raw = zlib.decompress(base64.b64decode(T["d"])); lst, buf, o = [], bytearray(), 0
    for key, k in T["i"]:
        i, j = map(int, key.split(",")); keep = [raw[e:e + 3] for e in range(o, o + 3 * k, 3) if near(((i + (raw[e] + 0.5) / 256) * CH, (j + (raw[e + 1] + 0.5) / 256) * CH), lines) > 9]; o += 3 * k
        if keep: lst.append([key, len(keep)]); buf += b"".join(keep)
    print("trees", len(raw) // 3, "to", len(buf) // 3); return {"i": lst, "d": base64.b64encode(zlib.compress(bytes(buf), 9)).decode()} if len(buf) != len(raw) else T
REAL["trees"] = clear(REAL["trees"])
json.dump(REAL, open(f"{WEB}/real.json", "w"), separators=(",", ":")); json.dump(M, open(f"{WEB}/map.json", "w"), separators=(",", ":"), ensure_ascii=False)
print(len(new), "ramps")
