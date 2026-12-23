#!/usr/bin/env python3
"""make the small city out of the full size one.

usage: python3 tools/shrink.py FULL WORK web

FULL has the full size map.json and real.json (full-size-city.tar.gz), WORK has photo.npy and lut.npy.
writes web/map.json, web/real.json, web/p/*.webp and web/far.webp. what goes where is in layout.py.
"""
import base64, collections, glob, json, math, os, sys, zlib
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom
from shapely.geometry import LineString, Point, Polygon, box
from shapely.affinity import translate
from shapely.ops import unary_union
from shapely.strtree import STRtree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from layout import BASE, BOUNDS, CLEAR, CUTS, LATE, LINKS, RIVER

FULL, WORK, WEB = sys.argv[1:4]
m = json.load(open(f"{FULL}/map.json")); R = json.load(open(f"{FULL}/real.json"))
NAMES = m["names"]; KEYS = list(CUTS)
BX = [box(*CUTS[k][0]) for k in KEYS]; OFF = [CUTS[k][1] for k in KEYS]
r1 = lambda v: round(float(v), 1)
pts = lambda p: list(zip(p[::2], p[1::2]))
flat = lambda c: [r1(v) for q in c for v in q]
AT = [box(b[0] + o[0], b[1] + o[1], b[2] + o[0], b[3] + o[1]) for b, o in ((CUTS[k][0], CUTS[k][1]) for k in KEYS)]
MINE = []                                 # what each cutout really owns once the ones before it are taken out
for i, a in enumerate(AT):
    MINE.append(a.difference(unary_union(AT[:i])) if i else a)
CITY = unary_union(AT); WORLD = box(*BOUNDS); BASEBOX = box(BOUNDS[0] - BASE[0], BOUNDS[1] - BASE[1], BOUNDS[2] - BASE[0], BOUNDS[3] - BASE[1])
SRC = [Polygon([(x - o[0], y - o[1]) for x, y in g.exterior.coords]) for g, o in zip(MINE, OFF)]

# ---------------------------------------------------------------- roads: clip, then hook the cut ends back up
roads, ends = [], []                      # ends: dicts for every place a road got cut
for k, (s, o) in enumerate(zip(SRC, OFF)):
    edge = s.exterior
    for r in m["roads"]:
        if len(r["p"]) < 4: continue
        L = LineString(pts(r["p"]))
        if not L.intersects(s): continue
        g = L.intersection(s)
        for q in getattr(g, "geoms", [g]):
            if q.geom_type != "LineString" or (q.length < 4 and q.length < L.length - .1): continue      # a crumb of a longer street, not a short one
            n = {a: v for a, v in r.items() if a != "p"}; n["p"] = [(r1(x + o[0]), r1(y + o[1])) for x, y in q.coords]; n["k_"] = k
            roads.append(n)
            c = list(q.coords)
            for e in (0, -1):
                if edge.distance(Point(c[e])) < 0.02:
                    a, b = c[e], c[1 if e == 0 else -2]; l = math.hypot(a[0] - b[0], a[1] - b[1]) or 1
                    ends.append({"r": n, "e": e, "k": k, "h": ((a[0] - b[0]) / l, (a[1] - b[1]) / l), "flow": ("out" if e else "in") if r.get("o") else "both", "used": False})
P = lambda e: e["r"]["p"][e["e"]]
new = []


def bez(a, b, ha, hb, k=0.42, n=None):
    """curve from a to b. leaves along ha, arrives along hb."""
    a, b, ha, hb = (np.array(v, float) for v in (a, b, ha, hb)); d = np.hypot(*(b - a)); n = n or max(3, min(60, int(d / 14)))
    c, e = a + ha * d * k, b - hb * d * k; t = np.linspace(0, 1, n)[:, None]
    q = (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * c + 3 * (1 - t) * t * t * e + t ** 3 * b
    q = [(r1(x), r1(y)) for x, y in q]; q[0] = (float(a[0]), float(a[1])); q[-1] = (float(b[0]), float(b[1]))
    return q


def lay(p, like, one=False, bridge=False, c=None, w=None, tag=None):
    n = {a: like[a] for a in ("c", "w", "n", "k") if a in like}
    if c is not None: n["c"] = c
    if w is not None: n["w"] = w
    if one: n["o"] = 1
    if bridge: n["b"] = 1
    n["p"] = p; n["new"] = tag or 1; new.append(n); return n


def link(a, b, **kw):
    """cut end to cut end, in the direction traffic goes."""
    if a["flow"] == "in" or b["flow"] == "out": a, b = b, a
    one = a["flow"] == "out" and b["flow"] == "in"
    a["used"] = b["used"] = True
    return lay(bez(P(a), P(b), a["h"], (-b["h"][0], -b["h"][1])), a["r"] if a["r"]["c"] <= b["r"]["c"] and a["r"]["c"] != 5 else b["r"], one=one, w=max(a["r"]["w"], b["r"]["w"]) if not one else min(a["r"]["w"], b["r"]["w"]), **kw)


# by themselves: same street on both sides of a seam, or anything close enough to be
cand = []
for i, a in enumerate(ends):
    for b in ends[i + 1:]:
        if a["k"] == b["k"] or a["flow"] == b["flow"] != "both": continue
        ca, cb = a["r"]["c"], b["r"]["c"]
        if (ca == 0) != (cb == 0) or ca > 7 or cb > 7 or (abs(ca - cb) > 1 and 5 not in (ca, cb)): continue
        d = math.dist(P(a), P(b)); hh = -(a["h"][0] * b["h"][0] + a["h"][1] * b["h"][1])
        v = (P(b)[0] - P(a)[0], P(b)[1] - P(a)[1]); ahead = a["h"][0] * v[0] + a["h"][1] * v[1]
        gap = AT[a["k"]].distance(AT[b["k"]]); same = a["r"].get("n") is not None and NAMES[a["r"]["n"]].split()[-2:] == NAMES[b["r"].get("n", 0)].split()[-2:]
        if ahead < -8 or gap > 180: continue
        side = math.sqrt(max(0, d * d - ahead * ahead)); lim = 190 if same and ca <= 4 else 100 if max(ca, cb) <= 3 or ca == 0 else 26 if gap < 1 else 45
        if side > lim or (hh < 0.35 and not same): continue
        cand.append((side + 25 * abs(ca - cb) + (0 if same else 30) + (1 - hh) * 30 + (0 if (a["flow"] == "both") == (b["flow"] == "both") else 60), i, id(b), a, b))
for *_, a, b in sorted(cand, key=lambda t: t[:3]):
    if a["used"] or b["used"]: continue
    if math.dist(P(a), P(b)) < 0.2: a["used"] = b["used"] = True; continue
    if math.dist(P(a), P(b)) > 9 and AT[a["k"]].distance(AT[b["k"]]) < 1:           # touching, but offset: back both off so it bends instead of jogging
        for e, o in ((a, b), (b, a)):
            nodes = collections.Counter(q for r in roads for q in r["p"] if r is not e["r"]); p = e["r"]["p"]; back = 0; want = 1.4 * math.dist(P(a), P(b)) + 12
            while len(p) > 2 and p[e["e"]] not in nodes:
                j, l = e["e"], 1 if e["e"] == 0 else -2; s = math.dist(p[j], p[l])
                if back + s > want or p[l] in nodes:
                    t = min(s * 0.8, want - back) / s; p[j] = (r1(p[j][0] + (p[l][0] - p[j][0]) * t), r1(p[j][1] + (p[l][1] - p[j][1]) * t)); break
                p.pop(j); back += s
    link(a, b)

# by hand: the roads that cross the country, from layout.py
near = lambda x, y, flow=None, c=None: min((e for e in ends if (flow is None or e["flow"] == flow) and (c is None or e["r"]["c"] in c)), key=lambda e: math.dist(P(e), (x, y)))
named = {}
unit = lambda x, y: (x / math.hypot(x, y), y / math.hypot(x, y))


def node(x, y, on=None, c=7):
    """the closest spot on something that's already there."""
    L = [named[on]] if on else [r for r in roads + new if r["c"] <= c]
    return min((q for r in L for q in r["p"]), key=lambda q: math.dist(q, (x, y)))


def tangent(r, q):
    p = r["p"]; i = p.index(q); a, b = p[max(0, i - 1)], p[min(len(p) - 1, i + 1)]; return unit(b[0] - a[0], b[1] - a[1])


def pair(x, y, out=26):
    """two one way halves become one two way road. gives back the spot where they meet, and which way it's headed."""
    a = min((e for e in ends if e["flow"] == "out"), key=lambda e: math.dist(P(e), (x, y))); b = min((e for e in ends if e["flow"] == "in"), key=lambda e: math.dist(P(e), (x, y)))
    h = unit(a["h"][0] + b["h"][0], a["h"][1] + b["h"][1]); q = (r1((P(a)[0] + P(b)[0]) / 2 + h[0] * out), r1((P(a)[1] + P(b)[1]) / 2 + h[1] * out)); a["used"] = b["used"] = True
    lay(bez(P(a), q, a["h"], h, n=4), a["r"], one=True); lay(bez(q, P(b), (-h[0], -h[1]), (-b["h"][0], -b["h"][1]), n=4), b["r"], one=True)
    return q, h, a["r"]


def lay_link(L):
    kind = L[0]
    if kind == "drop":                    # drop, one corner, another one: that much of a street goes away
        for r in list(roads):
            if L[1] in r["p"] and L[2] in r["p"]:
                i, j = sorted((r["p"].index(L[1]), r["p"].index(L[2]))); a, b = r["p"][:i + 1], r["p"][j:]; r["p"] = a if len(a) > 1 else b
                if len(r["p"]) < 2: roads.remove(r)
                elif len(a) > 1 and len(b) > 1: roads.append({**r, "p": b})
    if kind == "point":                   # point, one corner, the next one, a new one in between
        for r in roads + new:
            for i, ab in enumerate(zip(r["p"], r["p"][1:])):
                if set(ab) == {L[1], L[2]}: r["p"].insert(i + 1, L[3]); break
    if kind == "move":                    # move, one end of a street, its other end, where the first end goes: the closest spot on the last road made
        for r in roads + new:
            for e in (0, -1):
                if math.dist(r["p"][e], L[1]) < 1 and math.dist(r["p"][-1 - e], L[2]) < 1: r["p"][e] = min(new[-1]["p"], key=lambda q: math.dist(q, L[3]))
    if kind == "ends":                    # ends, name, (x,y,flow,classes), (x,y,flow,classes)
        a, b = near(*L[2]), near(*L[3]); named[L[1]] = link(a, b)
    elif kind == "road":                  # road, name, from, to, how it arrives, width. from/to: ("end",x,y) ("pair",x,y) ("node",x,y[,on]) ("spot",x,y)
        def get(s, arriving):
            if s[0] == "end": e = near(s[1], s[2]); e["used"] = True; return P(e), e["h"], e["r"]
            if s[0] == "pair": return pair(s[1], s[2])
            q = node(*s[1:]) if s[0] == "node" else (s[1], s[2]); return q, None, None
        a, ha, ra = get(L[2], 0); b, hb, rb = get(L[3], 1); via = L[4] or []; like = ra or rb or {"c": 4, "w": 10}
        chain = [a] + [tuple(map(float, v)) for v in via] + [b]; hs = []
        for i in range(len(chain)):
            if i == 0: hs.append(ha or unit(chain[1][0] - a[0], chain[1][1] - a[1]))
            elif i == len(chain) - 1: hs.append((-hb[0], -hb[1]) if hb else unit(b[0] - chain[-2][0], b[1] - chain[-2][1]))
            else: hs.append(unit(chain[i + 1][0] - chain[i - 1][0], chain[i + 1][1] - chain[i - 1][1]))
        p = [a]
        for i in range(len(chain) - 1): p += bez(chain[i], chain[i + 1], hs[i], hs[i + 1], 0.36)[1:]
        n = lay(p, like, c=min(4, max(3, like["c"])), w=10.2); named[L[1]] = n
        if len(L) > 5: n["n"] = NAMES.index(L[5]) if L[5] in NAMES else (NAMES.append(L[5]) or len(NAMES) - 1)
        if "k" not in n and "n" in n: n["k"] = next((r["k"] for r in m["roads"] if r.get("n") == n["n"] and "k" in r), 0x8a8882)
    elif kind == "free":                  # one freeway side. free, name, start, end, via, bridge, lane name
        def at(s): 
            if s[0] == "end": e = near(s[1], s[2], s[3], (0,)); e["used"] = True; return P(e), (e["h"] if s[3] == "out" else (-e["h"][0], -e["h"][1])), e["r"]
            if s[0] == "on": q = node(s[1], s[2], s[3]); return q, tangent(named[s[3]], q), named[s[3]]
            return (float(s[1]), float(s[2])), None, None
        a, ha, ra = at(L[2]); b, hb, rb = at(L[3]); chain = [a] + [tuple(map(float, v)) for v in (L[4] or [])] + [b]; p = [a]; hs = []
        for i in range(len(chain)):
            if i == 0: hs.append(ha or unit(chain[1][0] - a[0], chain[1][1] - a[1]))
            elif i == len(chain) - 1: hs.append(hb or unit(b[0] - chain[-2][0], b[1] - chain[-2][1]))
            else: hs.append(unit(chain[i + 1][0] - chain[i - 1][0], chain[i + 1][1] - chain[i - 1][1]))
        for i in range(len(chain) - 1): p += bez(chain[i], chain[i + 1], hs[i], hs[i + 1], 0.36)[1:]
        named[L[1]] = lay(p, ra or rb, one=True, c=0, w=15, bridge=bool(L[5]))
    elif kind == "ramp":                  # a frontage end onto a freeway, or off it. ramp, (x,y,flow), on, how far along in meters
        e = near(*L[1]); e["used"] = True; f = named[L[2]]; p = f["p"]; acc = 0; tot = [0]
        for a, b in zip(p, p[1:]): tot.append(tot[-1] + math.dist(a, b))
        i = min(range(len(p)), key=lambda i: abs(tot[i] - (L[3] if L[3] > 0 else tot[-1] + L[3]))); q = p[i]; t = tangent(f, q)
        if e["flow"] == "out": lay(bez(P(e), q, e["h"], t), e["r"], one=True, c=5, w=8)
        else: lay(bez(q, P(e), t, (-e["h"][0], -e["h"][1])), e["r"], one=True, c=5, w=8)


for L in LINKS: lay_link(L)

# streets that end at a cut: trim the ramps back to the last junction, leave the rest as dead ends
count = collections.Counter(q for r in roads + new for q in r["p"])
for e in ends:
    r = e["r"]
    if e["used"] or not (r["c"] == 5 or (r.get("o") and r["c"] <= 4)): continue
    p = r["p"]
    while len(p) >= 2 and count[p[e["e"]]] <= 1: p.pop(e["e"])
roads = [r for r in roads if len(r["p"]) >= 2]


# the country roads that go with the country underneath. the new roads cross them, so that's how you get out there
OUT = BASEBOX.difference(translate(CITY.buffer(12), -BASE[0], -BASE[1]))
for r in m["roads"]:
    if r["c"] > 7 or len(r["p"]) < 4: continue
    L = LineString(pts(r["p"]))
    if not L.intersects(OUT): continue
    g = L.intersection(OUT)
    for q in getattr(g, "geoms", [g]):
        if q.geom_type != "LineString" or (q.length < 25 and q.length < L.length - .1): continue
        c = [(x + BASE[0], y + BASE[1]) for x, y in q.coords]; hit = [CITY.distance(Point(c[e])) < 14 for e in (0, -1)]
        if all(hit) and q.length < 700: continue
        for e in (0, -1):                 # runs into town: tie it to the closest street
            if hit[e] and r["c"] <= 6:
                z = min((v for w in roads if w["k_"] >= 0 and 1 < w["c"] <= 7 and not w.get("o") for v in w["p"]), key=lambda v: math.dist(v, c[e]))
                if math.dist(z, c[e]) < 110: lay([(r1(c[e][0]), r1(c[e][1])), z] if e else [z, (r1(c[e][0]), r1(c[e][1]))], r, one=r.get("o"))
        roads.append({**{a: v for a, v in r.items() if a != "p"}, "p": [(r1(x + BASE[0]), r1(y + BASE[1])) for x, y in q.coords], "k_": -1})

# ---------------------------------------------------------------- water
def polys(g): return [q for q in getattr(g, "geoms", [g]) if q.geom_type == "Polygon" and q.area > 30]


wet = []
for w in m["water"]:
    G = unary_union([Polygon(pts(o)).buffer(0) for o in w["o"] if len(o) >= 6]).difference(unary_union([Polygon(pts(o)).buffer(0) for o in w["i"] if len(o) >= 6]) if w["i"] else Polygon())
    for s, o in zip(SRC, OFF):
        if G.intersects(s): wet += [(w["k"], translate(q, *o)) for q in polys(G.intersection(s)) if q.area > 1500]
    if G.intersects(BASEBOX): wet += [(w["k"], q) for q in polys(translate(G.intersection(BASEBOX), *BASE).difference(CITY.buffer(2)))]


def ribbon(c):
    c = np.array(c, float); t = np.linspace(0, len(c) - 1, 40 * (len(c) - 1)); g = []
    for v in t:                           # catmull rom, a circle at every step
        i = min(int(v), len(c) - 2); u = v - i; a, b, d, e = c[max(i - 1, 0)], c[i], c[i + 1], c[min(i + 2, len(c) - 1)]
        q = 0.5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u ** 3); g.append(Point(q[0], q[1]).buffer(q[2] / 2, 12))
    return unary_union([unary_union([x, y]).convex_hull for x, y in zip(g, g[1:])])


river = unary_union([ribbon(c) for c in RIVER]).simplify(1.5)
GAP = CITY.buffer(-1)
land = unary_union([g for k, g in wet if k == "water"] + [river.difference(GAP)]).buffer(6).buffer(-6)
water = [{"o": [flat(q.exterior.coords[:-1])], "i": [flat(i.coords[:-1]) for i in q.interiors], "k": "water"} for q in polys(land)] + [{"o": [flat(q.exterior.coords[:-1])], "i": [], "k": "wet"} for k, g in wet if k == "wet" for q in polys(g)]


# ---------------------------------------------------------------- where the new roads meet something
def split_at(r, q, i):
    r["p"].insert(i + 1, q)


def crossings(a, b):
    out = []
    for i in range(len(a["p"]) - 1):
        for j in range(len(b["p"]) - 1):
            A, B, C, D = a["p"][i], a["p"][i + 1], b["p"][j], b["p"][j + 1]
            if A in (C, D) or B in (C, D): continue
            d = (B[0] - A[0]) * (D[1] - C[1]) - (B[1] - A[1]) * (D[0] - C[0])
            if abs(d) < 1e-9: continue
            t = ((C[0] - A[0]) * (D[1] - C[1]) - (C[1] - A[1]) * (D[0] - C[0])) / d; u = ((C[0] - A[0]) * (B[1] - A[1]) - (C[1] - A[1]) * (B[0] - A[0])) / d
            if 0 <= t <= 1 and 0 <= u <= 1: out.append((i, j, (r1(A[0] + (B[0] - A[0]) * t), r1(A[1] + (B[1] - A[1]) * t))))
    return out


# ---------------------------------------------------------------- no street just stops
# every loose end gets, in this order: the street it's pointing at, a street along the edge of the neighborhood that ties
# it to the ends next to it, or cut back to the last corner. real cul-de-sacs stay and get marked so they're drawn round
def loose_ends():
    n = collections.Counter(); at = {}
    for r in roads + new:
        if r["c"] > 7 or len(r["p"]) < 2: continue
        for i, q in enumerate(r["p"]): n[q] += 1 if i in (0, len(r["p"]) - 1) else 2; at.setdefault(q, r)
    for q, r in at.items():
        if n[q] == 1 and r["c"] not in (0, 5) and q[0] - BOUNDS[0] > 40 and q[1] - BOUNDS[1] > 40 and BOUNDS[2] - q[0] > 40 and BOUNDS[3] - q[1] > 40: yield q, r


RINGS = [a.exterior for a in AT]; isc = lambda q: min(g.distance(Point(q)) for g in RINGS) < 15
near_cut = lambda q: min(g.distance(Point(q)) for g in RINGS) < 30
houses = []
for b in m["buildings"]:
    q = pts(b["p"]); c = Point(np.mean(q, 0)); houses += [translate(Polygon(q).buffer(0), *o) for s, o in zip(SRC, OFF) if s.contains(c)]
HT = STRtree(houses); stat = collections.Counter()


def chain(q, r):                          # everything from a loose end back to the first real corner: [(road, points to drop)], and how long
    n = collections.Counter(); at = collections.defaultdict(list)
    for w in roads + new:
        if w["c"] > 7 or len(w["p"]) < 2: continue
        for i, v in enumerate(w["p"]): n[v] += 1 if i in (0, len(w["p"]) - 1) else 2
        at[w["p"][0]].append(w); at[w["p"][-1]].append(w)
    out, tot, seen = [], 0, set()
    while id(r) not in seen:
        seen.add(id(r)); p = r["p"] if r["p"][-1] == q else r["p"][::-1]; i = len(p) - 2
        while i > 0 and n[p[i]] <= 2: i -= 1
        tot += LineString(p[i:]).length; out.append((r, p[:i + 1])); q = p[i]
        if i > 0 or n[q] != 2: break
        o = [w for w in at[q] if w is not r]
        if not o or o[0]["c"] != r["c"]: break
        r = o[0]
    return out, tot, n[q]


def clear(p, w=8):                        # nothing in the way: no house, no water, no freeway
    g = LineString(p); f = g.buffer(w / 2 + 1)
    return not any(houses[i].intersects(f) for i in HT.query(f)) and not g.intersects(land) and not any(r["c"] in (0, 5) and g.intersects(LineString(r["p"])) for r in roads + new)


def away(q, r):                           # which way a loose end points
    p = r["p"] if r["p"][-1] == q else r["p"][::-1]; b = next((v for v in p[-2::-1] if math.dist(v, q) > 6), p[0]); return unit(q[0] - b[0], q[1] - b[1])


def meet(q, r, far, turns=(0, 12, -12, 25, -25, 40, -40)):
    h = away(q, r); best = None
    for t in turns:
        c, s = math.cos(math.radians(t)), math.sin(math.radians(t)); v = (h[0] * c - h[1] * s, h[0] * s + h[1] * c); ray = LineString([(q[0] + v[0] * .3, q[1] + v[1] * .3), (q[0] + v[0] * far, q[1] + v[1] * far)])
        for o in roads + new:
            if o is r or o["c"] > 7 or o["c"] in (0, 5) or (o["c"] == 7 and r["c"] < 7): continue
            for i, (a, b) in enumerate(zip(o["p"], o["p"][1:])):
                if min(a[0], b[0]) > q[0] + far or max(a[0], b[0]) < q[0] - far or min(a[1], b[1]) > q[1] + far or max(a[1], b[1]) < q[1] - far: continue
                x = ray.intersection(LineString([a, b]))
                if x.is_empty or x.geom_type != "Point": continue
                d = math.dist(q, x.coords[0]) * (1 + abs(t) / 45)
                if best is None or d < best[0]: best = (d, o, i, (r1(x.x), r1(x.y)))
    return best


def doubled(p):                           # running right alongside a street that's already there
    g = LineString(p); z = [LineString(r["p"]).buffer(24) for r in roads + new if len(r["p"]) > 1 and r["c"] <= 7 and g.distance(LineString(r["p"])) < 24]
    return bool(z) and g.intersection(unary_union(z)).length > max(.45 * g.length, 0 if g.length > 120 else 60)


def join(q, r, z, o=None, i=None):
    if o is not None and z not in o["p"]:
        for e in (i, i + 1):
            if math.dist(o["p"][e], z) < 5: z = o["p"][e]; break
        else: o["p"].insert(i + 1, z)
    if z != q: lay([q, z], r, one=r.get("o"), c=min(r["c"], 7), tag=2)


REAL = {q for q, r in loose_ends() if not (isc(q) or r["c"] == 7 and near_cut(q)) and q[0] % 10 and q[1] % 10}      # a cut leaves round numbers. these stopped here before anybody cut anything
for q, r in sorted(loose_ends(), key=lambda e: e[1]["c"]):      # straight ahead
    if r["c"] == 7 and chain(q, r)[1] < 60: continue
    b = meet(q, r, (170 if r["c"] < 7 else 70) if isc(q) else 45)
    if b and clear([q, b[3]]): join(q, r, *b[3:], *b[1:3]); stat["met the next street"] += 1
for k, off_ in [(k, o) for o in (15, 7, 26) for k in range(len(AT))]:                # a street around the edge
    a = AT[k]; ring = a.buffer(off_, join_style=2).exterior; there = [(q, r) for q, r in loose_ends() if a.exterior.distance(Point(q)) < 15 and (r["c"] < 7 or chain(q, r)[1] > 110)]
    if len(there) < 2: continue
    stop = sorted((ring.project(Point(q)), q, r) for q, r in there); corners = sorted(ring.project(Point(c)) for c in ring.coords[:-1]); T = ring.length
    for (u, q, r), (v, z, o) in zip(stop, stop[1:] + stop[:1]):
        l = (v - u) % T
        if l > 800 or math.dist(q, z) < 1: continue
        at_ = lambda d: tuple(map(r1, ring.interpolate(d % T).coords[0])); A, Z = at_(u), at_(v); mid = []
        for c in sorted((c - u) % T for c in corners):       # round the corners off
            if 0 < c < l:
                R_ = min(35, c * .45, (l - c) * .45); P0, P1, P2 = at_(u + c - R_), at_(u + c), at_(u + c + R_); mid += [tuple(r1((1 - t) ** 2 * P0[e] + 2 * t * (1 - t) * P1[e] + t * t * P2[e]) for e in (0, 1)) for t in (0, .25, .5, .75, 1)]
        path = [A] + mid + [Z]; path = [p for i, p in enumerate(path) if i == 0 or p != path[i - 1]]
        if len(path) < 2 or not clear(path) or doubled(path) or any(MINE[j].buffer(-6).intersects(LineString(path)) for j in range(len(AT)) if j != k): stat["edge street blocked"] += 1; continue
        used = {p for w in new for p in w["p"]}
        for e, E, w in ((q, A, r), (z, Z, o)):
            if E not in used and e != E: lay([e, E], w, one=False, c=w["c"], tag=2)
        lay(path, r if r["c"] <= o["c"] else o, one=False, c=6 if min(r["c"], o["c"]) < 7 else 7, w=max(8, min(10, r["w"], o["w"])), tag=2).pop("n", None); stat["edge street"] += 1
for again in range(12):
    n_ = 0
    for q, r in sorted(loose_ends(), key=lambda e: e[1]["c"]):      # whatever's left
        if not (isc(q) or r["c"] == 7 and near_cut(q)) or q not in r["p"] or len(r["p"]) < 2: continue
        b = meet(q, r, 260 if r["c"] < 7 else 60)
        if b and clear([q, b[3]]): join(q, r, *b[3:], *b[1:3]); stat["met the next street"] += 1; n_ += 1; continue
        cut, l, deg = chain(q, r)
        if deg < 2 or l < (130 if r["c"] < 7 else 400):
            for w, keep in cut: w["p"] = keep if len(keep) > 1 else keep[:1]
            stat["cut back to the corner"] += 1; n_ += 1
        elif not r.get("cul"): r["cul"] = 1; stat["left as a cul-de-sac"] += 1
    if not n_: break
# the stubborn ones: nothing straight ahead, but there's a street within a long block some other way
for q, r in sorted(loose_ends(), key=lambda e: e[1]["c"]):
    if q in REAL or q not in r["p"] or q not in (r["p"][0], r["p"][-1]) or not any(q == e for e, _ in loose_ends()): continue
    cut, l, _ = chain(q, r); mine = {id(w) for w, _ in cut}; h = away(q, r); best = None
    if r["c"] < 7:
        for o in roads + new:
            if id(o) in mine or o["c"] in (0, 1, 5) or o["c"] > 7: continue
            g = LineString(o["p"]) if len(o["p"]) > 1 else None
            if g is None or g.distance(Point(q)) > 330: continue
            for z in [g.interpolate(g.project(Point(q)))] + [g.interpolate(d) for d in np.arange(0, g.length, 12)] + [Point(o["p"][0]), Point(o["p"][-1])]:
                z = (r1(z.x), r1(z.y)); d = math.dist(q, z)
                if d < 8 or d > 330: continue
                v = unit(z[0] - q[0], z[1] - q[1]); turn = math.degrees(math.acos(max(-1, min(1, v[0] * h[0] + v[1] * h[1]))))
                if turn > 95: continue
                cost = d * (1.5 if o["c"] == 7 else 1) + turn * 1.6
                if best and cost >= best[0] or not clear([q, z]) or doubled([q, z]): continue
                x = LineString([q, z])
                if any(id(w) != id(o) and w["c"] <= 7 and len(w["p"]) > 1 and z not in w["p"] and q not in w["p"] and x.intersects(LineString(w["p"])) for w in roads + new): continue
                best = (cost, o, z)
    if best:
        o, z = best[1:]; i = min(range(len(o["p"]) - 1), key=lambda i: LineString(o["p"][i:i + 2]).distance(Point(z))); join(q, r, z, o, i); stat["took the long way"] += 1
        continue
    if r["c"] < 7:                            # one bend in it
        for L in range(16, 260, 8):
            e = (r1(q[0] + h[0] * L), r1(q[1] + h[1] * L))
            if not clear([q, e]) or any(LineString([(q[0] + h[0], q[1] + h[1]), e]).intersects(LineString(w["p"])) for w in roads + new if w["c"] <= 7 and len(w["p"]) > 1): break
            for v in ((-h[1], h[0]), (h[1], -h[0])):
                ray = LineString([e, (e[0] + v[0] * 260, e[1] + v[1] * 260)]); hit = []
                for o in roads + new:
                    if id(o) in mine or o["c"] > 7 or len(o["p"]) < 2 or not ray.intersects(LineString(o["p"])): continue
                    for i, ab in enumerate(zip(o["p"], o["p"][1:])):
                        x = ray.intersection(LineString(ab))
                        if x.geom_type == "Point": hit.append((math.dist(e, x.coords[0]), i, (r1(x.x), r1(x.y)), o))
                if not hit: continue
                d, i, z, o = min(hit, key=lambda t: t[0])
                if o["c"] in (0, 1, 5) or d < 12 or not clear([e, z]) or doubled([e, z]): continue
                if best is None or L + d < best[0]: best = (L + d, o, z, i, e)
    if best:
        _, o, z, i, e = best; join(q, r, e); join(e, r, z, o, i); stat["took the long way, with a bend"] += 1
    elif r["c"] == 7 or l < 140:
        for w, keep in cut: w["p"] = keep if len(keep) > 1 else keep[:1]
        stat["cut back to the corner"] += 1
    else: stat["stuck"] += 1; print("stuck", q, round(l))
# islands nobody can drive to
adj = collections.defaultdict(set)
for r in roads + new:
    if r["c"] <= 7:
        for a, b in zip(r["p"], r["p"][1:]): adj[a].add(b); adj[b].add(a)
ok_ = set(); todo = [min((q for r in roads for q in r["p"] if r["c"] == 6 and r["k_"] == 0), key=lambda q: math.dist(q, (300, 500)))] + [q for q in adj if min(q[0] - BOUNDS[0], q[1] - BOUNDS[1], BOUNDS[2] - q[0], BOUNDS[3] - q[1]) < 40]
while todo:
    q = todo.pop()
    if q not in ok_: ok_.add(q); todo += adj[q] - ok_
for r in roads + new:
    if r["c"] <= 7 and len(r["p"]) > 1 and r["p"][0] not in ok_: r["p"] = r["p"][:1]; stat["islands gone"] += 1
for r in roads + new: r.pop("cul", None)
roads = [r for r in roads if len(r["p"]) > 1]; new = [r for r in new if len(r["p"]) > 1]
print("loose ends:", dict(stat))
for L in LATE: lay_link(L)
fw = lambda r: r["c"] == 0 or (r["c"] == 5)
LS = lambda r: LineString(r["p"])
made = list(new); bridges = 0
for a in made:
    la = LS(a)
    for b in made + [r for r in roads if r["c"] <= 7]:
        if a is b or (b.get("new") and id(b) < id(a)) or not la.intersects(LS(b)): continue
        x = crossings(a, b)
        if not x: continue
        if fw(a) or fw(b):                # over it. the smaller road gets the bridge
            up = b if fw(a) and not fw(b) else a
            if a.get("b") or b.get("b"): continue
            up.setdefault("over", []).append(x[0][2]); bridges += 1
        else:
            for i, j, q in sorted(x, reverse=True):
                if q not in a["p"]: split_at(a, q, i)
                if q not in b["p"]: split_at(b, q, min(range(len(b["p"]) - 1), key=lambda z: LineString(b["p"][z:z + 2]).distance(LineString([q, (q[0] + 0.01, q[1])]))))
for r in new:                             # and over the river
    if r.get("b"): continue
    for g in getattr(LS(r).intersection(land), "geoms", [LS(r).intersection(land)]):
        if g.geom_type == "LineString" and g.length > 3: r.setdefault("over", []).extend([g.interpolate(v).coords[0] for v in np.arange(0, g.length, 40)])
# one way streets that run out, or that nobody can get onto: a short turnaround to the closest road. orphan ramps go
def graph():
    out, back, near_ = collections.defaultdict(set), collections.defaultdict(set), collections.defaultdict(set)
    for r in roads + new:
        if r["c"] > 6: continue
        for a, b in zip(r["p"], r["p"][1:]):
            out[a].add(b); back[b].add(a); near_[a].add(b); near_[b].add(a)
            if not r.get("o"): out[b].add(a); back[a].add(b)
    return out, back, near_


def flood(g, s):
    seen, q = {s}, [s]
    while q:
        for v in g[q.pop()]:
            if v not in seen: seen.add(v); q.append(v)
    return seen


hub = min((q for r in roads for q in r["p"] if r["c"] == 6 and r["k_"] == 0), key=lambda q: math.dist(q, (300, 500)))
out, back, touch = graph(); town = flood(touch, hub)
roads = [r for r in roads if not (4 <= r["c"] <= 5 and r["p"][0] not in town and r["k_"] >= 0)]; new = [r for r in new if r["c"] in (0, 7) or r["p"][0] in town]
edge_ = lambda q: min(q[0] - BOUNDS[0], q[1] - BOUNDS[1], BOUNDS[2] - q[0], BOUNDS[3] - q[1]) < 60
for again in range(4):
    out, back, touch = graph(); F, K = flood(out, hub), flood(back, hub); both = F & K; n = 0
    loose = [q for q in F - K if not out[q] and not edge_(q)]; ins = [q for q in K - F if not back[q] and not edge_(q)]
    for a, b in ((a, b) for a in loose for b in ins if math.dist(a, b) < 25): lay([a, b], next(r for r in roads + new if a in r["p"]), one=True, c=5, w=7); n += 1
    if n: continue
    for q in list(F ^ K):
        trap = q in F and not out[q]; lost = q in K and not back[q]
        if not (trap or lost) or edge_(q): continue
        r = next(r for r in roads + new if r["c"] <= 6 and q in (r["p"][0], r["p"][-1]))
        z = min((v for v in both), key=lambda v: math.dist(v, q))
        if math.dist(z, q) > 120 or r["c"] == 0: print("still stuck", q, round(math.dist(z, q)), r["c"]); continue
        lay([q, z] if trap else [z, q], r, one=True, c=5, w=7); n += 1
    if not n: break

deg = collections.Counter(q for r in roads + new if r["c"] <= 7 for q in r["p"])
for r in list(roads + new):               # a ramp that stops one car length short
    if r["c"] != 5: continue
    for e in (0, -1):
        q = r["p"][e]
        if deg[q] > 1: continue
        z = min((v for w in roads + new if w is not r and w["c"] <= 5 for v in w["p"]), key=lambda v: math.dist(v, q))
        if 0 < math.dist(z, q) < 20: lay([q, z] if e else [z, q], r, one=True, c=5, w=r["w"])
for again in range(6):                    # scraps the cuts left out in the country
    scrap = [(q, r) for q, r in loose_ends() if r["c"] in (6, 7) and (q[0] % 10 == 0 or q[1] % 10 == 0) and chain(q, r)[1] < 140]
    for q, r in scrap:
        if len(r["p"]) < 2 or q not in (r["p"][0], r["p"][-1]): continue
        for w, keep in chain(q, r)[0]: w["p"] = keep if len(keep) > 1 else keep[:1]
    roads = [r for r in roads if len(r["p"]) > 1]; new = [r for r in new if len(r["p"]) > 1]
    if not scrap: break
extra = []
for r in new + roads:                     # the bridge part becomes its own road, like osm does it
    if "over" not in r: continue
    ov = r.pop("over"); p = r["p"]; keep = [any(math.dist(q, o) < 62 for o in ov) for q in p]
    if not any(keep):
        i = min(range(len(p) - 1), key=lambda i: LineString(p[i:i + 2]).distance(LineString([ov[0], (ov[0][0] + .01, ov[0][1])]))); keep[i] = keep[i + 1] = True
    i0 = max(0, keep.index(True) - 1); i1 = min(len(p) - 1, len(p) - keep[::-1].index(True))
    base = {k: v for k, v in r.items() if k != "p"}
    parts = [p[:i0 + 1], p[i0:i1 + 1], p[i1:]]; r["p"] = parts[1]; r["b"] = 1
    for q in (parts[0], parts[2]):
        if len(q) > 1: extra.append({**base, "p": q})
new += extra
allr = roads + new
dead = [e for e in ends if not e["used"] and e["r"]["c"] <= 4 and len(e["r"]["p"]) >= 2]
print("roads kept", len(roads), "new", len(new), "bridges over", bridges, "main roads that just stop", [(NAMES[e["r"]["n"]] if "n" in e["r"] else "?", KEYS[e["k"]], P(e)) for e in dead])

# ---------------------------------------------------------------- everything else
corr = STRtree([LS(r).buffer(r["w"] / 2 + 2.5) for r in new]); cg = corr.geometries
which = lambda x, y: [(k, x + OFF[k][0], y + OFF[k][1]) for k in range(len(KEYS)) if SRC[k].contains(Point(x, y))]
blds = []
for b in m["buildings"]:
    q = pts(b["p"]); cx, cy = np.mean(q, 0)
    hit = which(cx, cy)
    if not hit and BASEBOX.contains(Point(cx, cy)):
        g = Polygon([(x + BASE[0], y + BASE[1]) for x, y in q])
        if g.distance(CITY) > 60: hit = [(-1, 0, 0)]
    for k, *_ in hit:
        o = OFF[k] if k >= 0 else BASE; g = [(r1(x + o[0]), r1(y + o[1])) for x, y in q]; G = Polygon(g).buffer(0)
        if k >= 0 and G.difference(MINE[k]).area > 0.12 * G.area and unary_union([a for i, a in enumerate(MINE) if i != k]).intersects(G): continue
        if any(cg[i].intersects(G) for i in corr.query(G)): continue
        n = dict(b); n["p"] = flat(g)
        if "d" in n and isinstance(n["d"], list) and len(n["d"]) >= 2: n["d"] = [r1(n["d"][0] + o[0]), r1(n["d"][1] + o[1])] + n["d"][2:]
        blds.append(n)


def move(p):
    x, y = p; h = which(x, y); return h[0][1:] if h else None


lines = lambda g: [q for q in getattr(g, "geoms", [g]) if q.geom_type == "LineString" and q.length > 5]
rails, rivers, areas = [], [], []
for s, o in zip(SRC, OFF):
    rails += [flat([(x + o[0], y + o[1]) for x, y in q.coords]) for p in m["rails"] if len(p) >= 4 for q in lines(LineString(pts(p)).intersection(s))]
    rivers += [{**r, "p": flat([(x + o[0], y + o[1]) for x, y in q.coords])} for r in m["rivers"] if len(r["p"]) >= 4 for q in lines(LineString(pts(r["p"])).intersection(s))]
    for a in m["areas"]:
        if len(a["p"]) >= 6: areas += [{**a, "p": flat([(x + o[0], y + o[1]) for x, y in q.exterior.coords[:-1]])} for q in polys(Polygon(pts(a["p"])).buffer(0).intersection(s))]
for r in m["rivers"]:
    if len(r["p"]) >= 4: rivers += [{**r, "p": flat(q.coords)} for q in lines(translate(LineString(pts(r["p"])).intersection(BASEBOX), *BASE).difference(CITY))]
pois = []
for p in m["pois"]:
    q = move((p["x"], p["y"]))
    if q: pois.append({**p, "x": r1(q[0]), "y": r1(q[1])})
ctr, idx = [], {}
for i, c in enumerate(m["ctrls"]):
    q = move((c["x"], c["y"]))
    if q: idx[i] = len(ctr); ctr.append({**c, "x": r1(q[0]), "y": r1(q[1])})
sig = [[r1(q[0]), r1(q[1]), idx[s[2]]] + s[3:] for s in m["signals"] if s[2] in idx for q in [move(s[:2])] if q]
spot = lambda l: [[r1(q[0]), r1(q[1])] + s[2:] for s in l for q in [move(s[:2])] if q]
TOWN = CITY.buffer(35)
for r in allr:
    if r["c"] >= 2 and LS(r).difference(TOWN).length > 0.6 * LS(r).length: r["s"] = 0
BARE = unary_union([LS(r).buffer(r["w"] / 2 + 2.5) for r in new] + [river] + [box(*c) for c in CLEAR])      # nothing grows here
for r in allr: r["p"] = flat(r["p"]); r.pop("k_", None); r.pop("new", None)
B = list(BOUNDS)
out = {"origin": m["origin"], "bounds": B, "names": NAMES, "roads": allr, "buildings": blds, "water": water, "rivers": rivers, "areas": areas, "rails": rails, "pois": pois, "boundary": [[B[0], B[1], B[2], B[1], B[2], B[3], B[0], B[3]]], "ctrls": ctr, "signals": sig, "stops": spot(m["stops"]), "crossings": spot(m["crossings"])}
json.dump(out, open(f"{WEB}/map.json", "w"), separators=(",", ":"))
print("buildings", len(blds), "pois", len(pois), "signals", len(sig), "water", len(water), "map", os.path.getsize(f"{WEB}/map.json") / 1e6, "MB", flush=True)
if "map" in sys.argv: sys.exit()

# ---------------------------------------------------------------- trees and pavement
CH = 250; TB = zlib.decompress(base64.b64decode(R["trees"]["d"])); T = np.frombuffer(TB, np.uint8).reshape(-1, 3); X = np.empty(len(T)); Y = np.empty(len(T)); o = 0
for key, n in R["trees"]["i"]:
    i, j = map(int, key.split(",")); X[o:o + n] = (i + (T[o:o + n, 0] + 0.5) / 256) * CH; Y[o:o + n] = (j + (T[o:o + n, 1] + 0.5) / 256) * CH; o += n
inside = lambda x, y, g: (x >= g.bounds[0]) & (x < g.bounds[2]) & (y >= g.bounds[1]) & (y < g.bounds[3])


def owner(x, y):
    """which cutout a spot in the small city belongs to. -1 is country."""
    k = np.full(np.shape(x), -1, np.int8)
    for i in reversed(range(len(AT))): k[inside(x, y, AT[i])] = i
    return k


tx, ty, th = [], [], []
for k in range(-1, len(AT)):
    o = OFF[k] if k >= 0 else BASE; x, y = X + o[0], Y + o[1]; ok = inside(x, y, WORLD); x, y, h = x[ok], y[ok], T[ok, 2]; ok = owner(x, y) == k; tx.append(x[ok]); ty.append(y[ok]); th.append(h[ok])
tx, ty, th = map(np.concatenate, (tx, ty, th))
from shapely import contains_xy, prepare
prepare(BARE); ok = ~contains_xy(BARE, tx, ty); tx, ty, th = tx[ok], ty[ok], th[ok]
pv = R["pave"]; bits = np.unpackbits(np.frombuffer(zlib.decompress(base64.b64decode(pv["d"])), np.uint8))[: pv["w"] * pv["h"]].reshape(pv["h"], pv["w"])
W3, H3 = int((B[2] - B[0]) / 3), int((B[3] - B[1]) / 3); gx, gy = np.meshgrid(B[0] + (np.arange(W3) + 0.5) * 3, B[1] + (np.arange(H3) + 0.5) * 3); own = owner(gx, gy); pave = np.zeros((H3, W3), np.uint8)
for k in range(-1, len(AT)):
    o = OFF[k] if k >= 0 else BASE; q = own == k; c = np.clip(((gx[q] - o[0] - pv["x"]) / 3).astype(int), 0, pv["w"] - 1); r = np.clip(((gy[q] - o[1] - pv["y"]) / 3).astype(int), 0, pv["h"] - 1); pave[q] = bits[r, c]
for c in CLEAR: pave[(gx > c[0]) & (gx < c[2]) & (gy > c[1]) & (gy < c[3])] = 1
ci, cj = np.floor(tx / CH).astype(int), np.floor(ty / CH).astype(int); order = np.lexsort((cj, ci)); lst, buf = [], bytearray(); prev = None
for i in order:
    key = f"{ci[i]},{cj[i]}"
    if key != prev: lst.append([key, 0]); prev = key
    lst[-1][1] += 1; buf += bytes((min(255, int((tx[i] / CH - ci[i]) * 256)), min(255, int((ty[i] / CH - cj[i]) * 256)), int(th[i])))

# ---------------------------------------------------------------- the photo, cross faded along the seams
PH = np.load(f"{WORK}/photo.npy", mmap_mode="r"); lut = np.load(f"{WORK}/lut.npy"); C, PX, PY, S = 0.75, -15100, -15700, 2048
NX, NY = math.ceil((B[2] - B[0]) / C / S), math.ceil((B[3] - B[1]) / C / S)
rng = np.random.default_rng(4); W8, H8 = NX * S // 8, NY * S // 8
nz = sum(gaussian_filter(rng.standard_normal((H8, W8)).astype(np.float32), s) * s * 3.5 * a for s, a in ((2, 5), (6, 9)))
for f in glob.glob(f"{WEB}/p/*.webp"): os.remove(f)


def grade(a):
    o = np.stack([lut[b][a[..., b]] for b in range(3)], -1).astype(np.float32); g = o.mean(-1, keepdims=True); return g + (o - g) * 1.12


def fetch(ox, oy, x0, y0):
    r, c = round((y0 - oy - PY) / C), round((x0 - ox - PX) / C); a = np.zeros((S, S, 3), np.uint8); r0, c0, r2, c2 = max(r, 0), max(c, 0), min(r + S, PH.shape[0]), min(c + S, PH.shape[1])
    if r2 > r0 and c2 > c0: a[r0 - r:r2 - r, c0 - c:c2 - c] = PH[r0:r2, c0:c2, :3]
    return grade(a)


far = Image.new("RGB", (NX * S // 8, NY * S // 8)); packs = []; size = 0
for j in range(NY):
    for i in range(NX):
        x0, y0 = B[0] + i * S * C, B[1] + j * S * C; xs, ys = np.meshgrid(x0 + (np.arange(S) + 0.5) * C, y0 + (np.arange(S) + 0.5) * C)
        n = zoom(nz[j * 256:(j + 1) * 256, i * 256:(i + 1) * 256], 8, order=1); tile = fetch(*BASE, x0, y0); here = box(x0, y0, x0 + S * C, y0 + S * C)
        for k in reversed(range(len(AT))):
            g = AT[k]
            if g.distance(here) > 40: continue
            b = g.bounds; d = np.minimum(np.minimum(xs - b[0], b[2] - xs), np.minimum(ys - b[1], b[3] - ys)).astype(np.float32); a = np.clip((d + 14 + np.clip(n, -14, 14)) / 14, 0, 1)[..., None]
            if a.max() > 0: tile = tile * (1 - a) + fetch(*OFF[k], x0, y0) * a
        for c in CLEAR:                   # oyster shell and gravel
            if box(*c).intersects(here): d = np.minimum(np.minimum(xs - c[0], c[2] - xs), np.minimum(ys - c[1], c[3] - ys)); a = np.clip((d + n * 0.12) / 2.5, 0, 1)[..., None]; tile = tile * (1 - a) + (np.array([168, 160, 146], np.float32) + n[..., None] * 0.9 + rng.normal(0, 7, n.shape)[..., None]) * a
        im = Image.fromarray(np.clip(tile, 0, 255).astype(np.uint8)); f = f"{WEB}/p/{i}_{j}.webp"; im.save(f, quality=62, method=4); size += os.path.getsize(f); packs.append(f"{i}_{j}")
        sm = im.resize((S // 8, S // 8), Image.BOX); far.paste(sm, (i * S // 8, j * S // 8))
far.save(f"{WEB}/far.webp", quality=74, method=6)
json.dump({"x": B[0], "y": B[1], "packs": packs, "far": {"x": B[0], "y": B[1], "w": NX * S * C, "h": NY * S * C}, "pave": {"x": B[0], "y": B[1], "c": 3.0, "w": W3, "h": H3, "d": base64.b64encode(zlib.compress(np.packbits(pave).tobytes(), 9)).decode()}, "trees": {"i": lst, "d": base64.b64encode(zlib.compress(bytes(buf), 9)).decode()}}, open(f"{WEB}/real.json", "w"), separators=(",", ":"))
print("trees", len(tx), "photo", len(packs), "files", size / 1e6, "MB, real.json", os.path.getsize(f"{WEB}/real.json") / 1e6)
