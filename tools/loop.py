"""loop 409, the freeway that goes around boomont and through the middle of every town. run it on web/map.json after river.py: python3 tools/loop.py
all of it's in boomont's map, even the bits outside the edge, because a town can't put a freeway over somebody else's street. the towns hook their
streets on to the feeders, tools/town.py does that by itself. running it twice changes nothing. needs numpy and shapely. meters, x east, y south."""
import base64, json, math, os, sys, zlib
import numpy as np
from shapely import contains_xy, prepare
from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web")
M = json.load(open(f"{WEB}/map.json")); REAL = json.load(open(f"{WEB}/real.json")); R, N = M["roads"], M["names"]
if any(r.get("x") == "loop" for r in R): sys.exit("already done")

# down the middle of it, starting under port anger and going west first
LOOP = [(1250, 3200), (700, 3040), (180, 2960), (-220, 2890), (-540, 2700), (-860, 2470), (-1250, 2350), (-1790, 2330), (-2500, 1960), (-3040, 1400), (-3300, 750), (-3330, 0), (-3290, -900), (-3230, -1800), (-3120, -2550),
        (-2900, -3060), (-2480, -3270), (-1850, -2990), (-1050, -2420), (-200, -1850), (620, -1560), (1230, -1230), (1620, -800), (1860, -440), (2200, -230), (2440, 120), (2490, 700), (2470, 1250), (2430, 1750), (2280, 2400), (2030, 2880), (1700, 3150)]
# where there are feeders: from, to (the closest spot on the loop to each), and to on the outside if that's different. a ramp at every end, off and on, both ways
FEEDERS = {
    "felon": ((-3330, 440), (-3331, 250)), "i-10 west": ((-1500, 2340), (-1985, 2262)),
}
FEEDERS.update({k: v for k, v in {
    "slumbertown": ((-2790, -3170), (-2120, -3130)),
    "avoider and ernge": ((1500, -950), (2478, 330)), "grudge city": ((2476, 1090), (2390, 1910)),
    "port anger": ((1830, 3065), (-760, 2545), (-640, 2625)),
}.items()})
APART, RAMP, FEED = 8.5, 11.5, 23.0       # from the middle to a side, from a side to its ramp, and to its feeder
LONG = 250                                # how far a ramp takes to get down

r1 = lambda v: round(float(v) * 10) / 10 + 0.0
pts = lambda r: list(zip(r["p"][::2], r["p"][1::2]))
flat = lambda l: [v for q in l for v in q]
def spline(p, closed=False, step=5.0):
    p = np.array(p, float); q = np.vstack([p[-1], p, p[0], p[1]]) if closed else np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]):
        t = [0, *np.cumsum([math.dist(a, b) ** 0.5, math.dist(b, c) ** 0.5, math.dist(c, d) ** 0.5])]; n = max(2, int(math.dist(b, c) / step))
        for u in np.linspace(t[1], t[2], n, endpoint=False):
            A = [(t[i + 1] - u) / (t[i + 1] - t[i]) * v + (u - t[i]) / (t[i + 1] - t[i]) * w for i, (v, w) in enumerate(((a, b), (b, c), (c, d)))]
            B = [(t[2] - u) / (t[2] - t[0]) * A[0] + (u - t[0]) / (t[2] - t[0]) * A[1], (t[3] - u) / (t[3] - t[1]) * A[1] + (u - t[1]) / (t[3] - t[1]) * A[2]]
            out.append((t[2] - u) / (t[2] - t[1]) * B[0] + (u - t[1]) / (t[2] - t[1]) * B[1])
    return np.array(out if closed else out + [p[-1]])


class Line:                               # a smooth line you can walk along by the meter
    def __init__(s, p, closed=False):
        s.p = np.vstack([p, p[:1]]) if closed else np.array(p, float); s.closed = closed; s.s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(s.p, axis=0).T))]); s.L = s.s[-1]
    def at(s, u, off=0.0):                # u meters along it, off meters to the right
        w = (lambda v: v % s.L) if s.closed else (lambda v: min(max(v, 0), s.L)); f = lambda v: np.array([np.interp(w(v), s.s, s.p[:, k]) for k in (0, 1)]); q = f(u)
        if not off: return q
        a, b = f(u - 8), f(u + 8); d = (b - a) / math.dist(a, b); return q + off * np.array([-d[1], d[0]])
    def near(s, x, y): return s.s[int(np.argmin(np.hypot(s.p[:, 0] - x, s.p[:, 1] - y)))]
    def back(s): return Line(s.p[::-1])


name = lambda n: N.index(n) if n in N else (N.append(n), len(N) - 1)[1]
OUT = []
def road(p, c, w, n=None, **k):
    q = []
    for v in p:
        v = (r1(v[0]), r1(v[1]))
        if not q or v != q[-1]: q.append(v)
    r = {"c": c, "w": w, "k": 14737632, **k, "x": "loop", "p": flat(q)}
    if n: r["n"] = name(n)
    OUT.append(r); return r
def corner(r, x, y, tol=3.0):             # a corner on a road at the closest spot to here. says where it is
    p = pts(r); best = (1e9,)
    for i, (a, b) in enumerate(zip(p, p[1:])):
        L = math.dist(a, b) ** 2 or 1; t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / L)); q = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); d = math.dist(q, (x, y))
        if d < best[0]: best = (d, i, q)
    _, i, q = best
    for v in (p[i], p[i + 1]):
        if math.dist(v, q) < tol: return v
    q = (r1(q[0]), r1(q[1])); p.insert(i + 1, q); r["p"] = flat(p); return q
ease = lambda t: t * t * (3 - 2 * t)


# ---------------------------------------------------------------- the two sides of it
mid = Line(spline(LOOP, True), True); area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(mid.p, mid.p[1:]))
assert area > 0, "it has to go clockwise"          # y points south, so clockwise comes out positive
STEP = 20.0; n = round(mid.L / STEP); grid = [i * mid.L / n for i in range(n)]
IN = Line(np.array([mid.at(u, APART) for u in grid]), True)          # clockwise, on the inside
EX = Line(np.array([mid.at(u, -APART) for u in grid])[::-1], True)   # the other way, on the outside


def ramps(line, a, b, nm, w=7, off0=RAMP, off1=FEED):
    """one side of a freeway from a to b (meters along it, with traffic): a ramp down to the feeder, the feeder, and a ramp back up. gives back the feeder and where the ramps leave"""
    g = lambda u0, u1, f: [line.at(u0 + (u1 - u0) * i / 25, f(i / 25)) for i in range(26)]
    def off(t):                           # sideways for a ramp: out, along, and over to the feeder once it's down
        d = t * LONG
        return off0 * ease(min(1, d / 75)) + (off1 - off0) * ease(min(1, max(0, d - (LONG - 55)) / 55))
    down = g(a - LONG, a, off); up = g(b, b + LONG, lambda t: off(1 - t)); k = max(2, round((b - a) / 14)); feed = [line.at(a + (b - a) * i / k, off1) for i in range(k + 1)]
    return down, feed, up


LOOPS = {"in": IN, "ex": EX}; feeders = []
def both(la, lb, a, b, c, nm, hook):      # both sides of a freeway. la and lb are its two sides. la has feeders from a to b, lb from c back to a
    for line, p, q in ((la, a, b), (lb, c, a)):
        s0, s1 = line.near(*p), line.near(*q)
        if line.closed and s1 < s0: s1 += line.L
        assert 0 < s1 - s0 < 5000, (nm, s0, s1)
        down, feed, up = ramps(line, s0, s1, nm); down[0] = hook(line, down[0]); up[-1] = hook(line, up[-1])
        feed[0], feed[-1] = down[-1], up[0]
        road(down, 5, 7, o=1); f = road(feed, 3, 7, nm + " feeder", o=1); f["f"] = 1; road(up, 5, 7, o=1); feeders.append(f)
sides = {}
def hook_loop(line, q): sides.setdefault(id(line), []).append(tuple(q)); return q
for k, (a, b, *c) in FEEDERS.items(): both(IN, EX, a, b, *(c or [b]), "Loop 409", hook_loop)

# ---------------------------------------------------------------- 69 comes in at noperland and they're the same road from there
take = lambda x0, y0, x1, y1: next(r for r in R if r["c"] == 0 and math.dist(pts(r)[0], (x0, y0)) < 2 and math.dist(pts(r)[-1], (x1, y1)) < 2)
sb = take(-1257.2, 1410.0, -540.0, 2676.5); nb = take(-540.0, 2657.0, -1233.6, 1498.2); ce = take(-540, 2676.5, -233.8, 2567.0); cw = take(482.6, 2396.8, -540, 2657)
def upto(p, q): i = min(range(len(p)), key=lambda i: math.dist(p[i], q)); return p[: i + 1]
def meet(line, x, y): q = line.at(line.near(x, y)); q = (r1(q[0]), r1(q[1])); hook_loop(line, q); return q
def tail(line, q, d, off): u = line.near(*q); return tuple(line.at(u + d, off))
# south goes up and over both sides of the loop and comes in on the right. leaving on the right doesn't cross anything, so north is easy
q = meet(EX, -905, 2470); p = upto(pts(sb), (-1250, 1960)); sb["p"] = flat([(r1(x), r1(y)) for x, y in p[:-1] + [tuple(v) for v in spline([p[-1], (-1250, 2110), (-1247, 2240), (-1234, 2355), (-1194, 2450), (-1120, 2500), tail(EX, q, -125, 34), tail(EX, q, -60, 10), q], step=16)]]); sb["d"] = 10
q = meet(IN, -1070, 2385); p = pts(nb); i = min(range(len(p)), key=lambda i: math.dist(p[i], (-1205, 1960))); nb["p"] = flat([(r1(x), r1(y)) for x, y in [tuple(v) for v in spline([q, tail(IN, q, 50, 6), tail(IN, q, 95, 24), (-1196, 2210), (-1206, 2090), p[i]], step=16)] + p[i + 1:]])
# 69 goes to new dark asphalt on the way to slumbertown. past the edge of the map it's the pinkish kind
for r in R:
    if r["c"] == 0 and any(math.dist(v, e) < 1 for v in (pts(r)[0], pts(r)[-1]) for e in ((-2580, -2900), (-2608, -2900))): r["tar"] = 1
# cardinal gets on and off the loop by the feeders
def hop(a, b, bow): return [a, *[(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + bow * math.sin(math.pi * t)) for t in (0.2, 0.4, 0.6, 0.8)], b]
p = pts(cw); i = min(range(len(p)), key=lambda i: math.dist(p[i], (-170, 2540))); cw["p"] = flat(p[: i + 1]); fn = next(r for r in R if r["c"] == 3 and any(math.dist(v, (-540, 2623)) < 2 for v in pts(r))); road(hop(p[i], corner(fn, -420, 2604, 6), 0), 5, 7, o=1)
fr = next(r for r in R if r["c"] == 5 and any(math.dist(pts(r)[e], (-540, 2717)) < 2 for e in (0, -1))); fr2 = next(r for r in R if r["c"] == 3 and r is not fr and math.dist(pts(r)[0], (-540, 2717)) < 2)
p = pts(ce); i = min(range(len(p)), key=lambda i: math.dist(p[i], (-300, 2592))); a = corner(fr2, -470, 2700, 6); ce["p"] = flat(p[i:]); road(hop(a, p[i], -14), 5, 7, o=1)

# ---------------------------------------------------------------- the loop itself, with a corner everywhere something hooks on
for key, line in LOOPS.items():
    c = sorted({round(line.near(*q), 3): tuple(q) for q in sides[id(line)]}.items()); c = [(line.s[0] + u, q) for u, q in c]
    us = []
    for u, q in c: us.append((u, q, 1))
    for u in line.s[:-1]:
        if all(min(abs(u - v), line.L - abs(u - v)) > 9 for v, *_ in c): us.append((u, line.at(u), 0))
    us.sort(key=lambda e: e[0]); us = [(float(r1(q[0])), float(r1(q[1]))) for _, q, _ in us]; us.append(us[0]); k = math.ceil(len(us) / 40)
    for i in range(k):
        a, b = i * (len(us) - 1) // k, (i + 1) * (len(us) - 1) // k; road(us[a:b + 1], 0, 15, "Loop 409", o=1, up=1, d=9)

# ---------------------------------------------------------------- where the loop meets i-10
def i10(x, y, reach, nm):
    pair = [r for r in R if r["c"] == 0 and r.get("n") is not None and min(math.dist(v, (x, y)) for v in pts(r)) < 60 and r not in (sb, nb)]; assert len(pair) == 2, (x, y, len(pair))
    for r in pair:
        l = Line(pts(r)); u = l.near(x, y); down, feed, up = ramps(l, u - reach, u + reach, nm); down[0], up[-1] = corner(r, *down[0], 4), corner(r, *up[-1], 4); feed[0], feed[-1] = down[-1], up[0]
        road(down, 5, 7, o=1); f = road(feed, 3, 7, nm + " feeder", o=1); road(up, 5, 7, o=1); feeders.append(f)
i10(-1675, 2346, 115, "I 10"); i10(1835, -452, 150, "I 10")

# ---------------------------------------------------------------- every street a feeder runs into gets a corner there
def cross(a, b):
    out = []
    for p, q in zip(pts(a), pts(a)[1:]):
        for v, w in zip(pts(b), pts(b)[1:]):
            d = (q[0] - p[0]) * (w[1] - v[1]) - (q[1] - p[1]) * (w[0] - v[0])
            if abs(d) < 1e-9: continue
            t = ((v[0] - p[0]) * (w[1] - v[1]) - (v[1] - p[1]) * (w[0] - v[0])) / d; u = ((v[0] - p[0]) * (q[1] - p[1]) - (v[1] - p[1]) * (q[0] - p[0])) / d
            if 0 <= t <= 1 and 0 <= u <= 1: out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    return out
def weld(a, b, q):                        # the same corner on both. the street moves over to the feeder's if there's one close
    v = corner(a, *q, 5); p = pts(b); best = (1e9,)
    for i, (s, e) in enumerate(zip(p, p[1:])):
        L = math.dist(s, e) ** 2 or 1; t = max(0, min(1, ((v[0] - s[0]) * (e[0] - s[0]) + (v[1] - s[1]) * (e[1] - s[1])) / L)); d = math.dist((s[0] + (e[0] - s[0]) * t, s[1] + (e[1] - s[1]) * t), v)
        if d < best[0]: best = (d, i)
    if v not in p: p.insert(best[1] + 1, v); b["p"] = flat(p)
hits = 0
old = {k: next(r for r in R if r["c"] == 5 and any(math.dist(pts(r)[e], q) < 2 for e in (0, -1))) for k, q in (("n", (-540, 2623)), ("s", (-540, 2717)))}      # cardinal's frontage used to get on 69 here
for f in feeders:
    for r in [r for r in R if 2 <= r["c"] <= 7] + [g for g in feeders if g is not f and feeders.index(g) > feeders.index(f)]:
        for q in cross(f, r): weld(f, r, q); hits += 1; print("feeder meets", N[r["n"]] if "n" in r else "no name", [round(v) for v in q])
for r in OUT:
    if r["c"] == 5:
        for o in R:
            if 2 <= o["c"] <= 7 and cross(r, o): print("LOOK a ramp runs over", N[o["n"]] if "n" in o else o["c"], [round(v) for v in cross(r, o)[0]])
v = next(q for q in pts(old["n"]) if any(q in pts(f) for f in feeders)); p = pts(old["n"]); old["n"]["p"] = flat(p[: p.index(v) + 1])      # now one side runs into the loop's feeder
v = next(q for q in pts(old["s"]) if any(q in pts(f) for f in feeders)); p = pts(old["s"]); old["s"]["p"] = flat(p[p.index(v):])            # and the other one starts there
for r in old.values(): r["c"] = 3
R += OUT

# ---------------------------------------------------------------- what was in the way
strip = [LineString(pts(r)).buffer(r["w"] / 2 + 7) for r in OUT] + [LineString(pts(r)).buffer(12) for r in (sb, nb, ce, cw)]; wide = unary_union(strip); prepare(wide)
for b in M["buildings"]:                  # the billboard on i-10 moves up the road
    if b.get("lm") == "billboard" and math.dist(pts(b)[0], (-1792, 2412)) < 30: b["p"] = flat([(r1(x + 374), r1(y - 512)) for x, y in pts(b)])
gone = [b for b in M["buildings"] if len(b["p"]) >= 6 and Polygon(pts(b)).buffer(0).intersects(wide)]; M["buildings"] = [b for b in M["buildings"] if b not in gone]; print("buildings in the way:", len(gone), [[round(v) for v in b["p"][:2]] + [b.get("lm")] for b in gone])
assert not any(b.get("lm") for b in gone)
CH = 250; raw = np.frombuffer(zlib.decompress(base64.b64decode(REAL["trees"]["d"])), np.uint8).reshape(-1, 3); lst, buf, o = [], bytearray(), 0
for key, k in REAL["trees"]["i"]:
    i, j = map(int, key.split(",")); t = raw[o:o + k]; o += k; ok = ~contains_xy(wide, (i + (t[:, 0] + 0.5) / 256) * CH, (j + (t[:, 1] + 0.5) / 256) * CH)
    if ok.any(): lst.append([key, int(ok.sum())]); buf += t[ok].tobytes()
print("trees", len(raw), "to", len(buf) // 3); REAL["trees"] = {"i": lst, "d": base64.b64encode(zlib.compress(bytes(buf), 9)).decode()}
json.dump(REAL, open(f"{WEB}/real.json", "w"), separators=(",", ":")); json.dump(M, open(f"{WEB}/map.json", "w"), separators=(",", ":"), ensure_ascii=False)
print(f"loop 409: {mid.L / 1609.34:.1f} miles, {len(OUT)} roads, {hits} corners")
