"""the bridge on downleaux. ryan: "there's no dowlen bridge!! the railroad tracks go under the dowlen bridge". the map had it down as a bridge the whole time, but the squeeze left it flat with
crossing arms on it. now it goes up and over like the real one. and: "it's split 4 lane all the way to college. and shouldn't connect to washyursister", so the two halves run
side by side down to a light at college and quit there, and the piece of washyursister that came up to meet it is gone. marceline used to hook onto the middle of it, so it goes under now.
python3 tools/downleaux.py, on web/map.json after everything else, then ties.py and squeeze.py. running it again only redoes the height. needs numpy and shapely. meters, x east, y south."""
import base64, json, os, sys, zlib
import numpy as np
from shapely import contains_xy, prepare
from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web")
m = json.load(open(f"{WEB}/map.json")); R, N = m["roads"], m["names"]
pts = lambda r: list(zip(r["p"][::2], r["p"][1::2])); flat = lambda l: [v for q in l for v in q]
def at(*q): return next(r for r in R if all(v in pts(r) for v in q))
HALF = 6                                  # each half is 10 wide, so there's two meters between them
r1 = lambda v: round(float(v) * 10) / 10 + 0.0
def road(line, **k): r = {**k, "x": "span", "p": flat(line)}; R.append(r); return r

# ---------------------------------------------------------------- how high it is and how steep. this part runs every time, so change a number and run it again
HIGH, STEEP, TOP = 13.2, 0.165, (1040, 1064)      # meters up, how steep the ramps are (everything else in town is 0.06), and the level part over the tracks, in y
def height():                             # ryan: "about double the height you made it and 75% of the length". it was 6.6 up and 335 long
    halves = []
    for r in [r for r in R if r.get("x") == "span"]:
        R.remove(r); h = next((h for h in halves if h[1][-1] == pts(r)[0]), None)
        if h: h[1].extend(pts(r)[1:])
        else: halves.append(({k: v for k, v in r.items() if k not in ("p", "b", "up", "steep", "x")}, pts(r)))
    for base, l in halves:
        l = [q for q in l if q[1] not in TOP]; cut = []
        for y in TOP:
            i = next(i for i in range(len(l) - 1) if (l[i][1] - y) * (l[i + 1][1] - y) < 0); (x0, y0), (x1, y1) = l[i], l[i + 1]; q = (r1(x0 + (x1 - x0) * (y - y0) / (y1 - y0)), y); l.insert(i + 1, q); cut.append(q)
        i, j = sorted(l.index(q) for q in cut); road(l[:i + 1], **base, steep=STEEP); road(l[i:j + 1], **base, b=1, up=HIGH, steep=STEEP); road(l[j:], **base, steep=STEEP)
STORES = [(-2233.3, 915.9), (-2249.6, 1016.5), (-2290.4, 1015.5), (-2302.6, 901.8)]      # first corner of each one. ryan: "there are storefronts right on the side of the bridge too lol fix those"
def stores():                             # for real they're storage units. the skinny one was up against the ramp, so it's gone. the rest get roll up doors, not pho and boots
    B = m["buildings"]; m["buildings"] = [b for b in B if tuple(b["p"][:2]) != STORES[0]]
    for b in m["buildings"]:
        if tuple(b["p"][:2]) in STORES: b["t"] = 3; b["h"] = max(b["h"], 3.6); b.pop("f", None)
def done():
    json.dump(m, open(f"{WEB}/map.json", "w"), separators=(",", ":"), ensure_ascii=False)
if any(r.get("x") == "span" for r in R): height(); stores(); done(); sys.exit("changed the height")

A, SEAM = (-2199.1, 1023), (-2191.7, 1060)
SPLIT, LIGHT, W23 = (-2213.7, 867.7), (-2122, 1243.8), (-1950, 1370)      # where the two halves used to turn into one road, the old light at college, and 23rd and me
top, stub, wash, side = at(SEAM, A), at((-2213.1, 904.9), SPLIT), at(SEAM, LIGHT), at((-2132.7, 1009.7), A); sb, nb = at((-2220.9, 750), SPLIT), at(SPLIT, (-2207.5, 793.1)); col = at(LIGHT, (-2092, 1243))
p = pts(wash); mid = pts(stub)[::-1] + pts(top)[::-1][1:] + p[1:p.index((-2154.2, 1182.2)) + 1] + [(-2148.6, 1196.2), (-2144.4, 1210.4), (-2141.8, 1226), (-2141, 1262)]
wash["p"] = flat(p[p.index(W23):])                                       # it doesn't go to washyursister, and washyursister doesn't come up to college
for r in (top, stub, sb, nb): R.remove(r)
def half(k):                              # one side of it, HALF meters off the middle
    q = np.array(mid, float); d = np.gradient(q, axis=0); d /= np.hypot(*d.T)[:, None]; return [(r1(x), r1(y)) for x, y in q + np.stack([d[:, 1], -d[:, 0]], 1) * HALF * k]
c = pts(col); new = []; i = c.index(LIGHT)
def ends(l):                              # it stops right on college
    x = LineString(l[-2:]).intersection(LineString(c)); q = (r1(x.x), r1(x.y)); new.append(q); return l[:-1] + [q]
S, NN = [*pts(sb)[:-2], *ends(half(-1))], [*ends(half(1))[::-1], *pts(nb)[2:]]
col["p"] = flat([q for q in c if not -2160 < q[0] < -2118] + new); q = pts(col); col["p"] = flat(sorted(q, key=lambda q: q[0]))
for l in (S, NN): road(l, c=3, w=10, n=top["n"], k=14540252, o=1, s=0)
i = next(s for s in m["signals"] if tuple(s[:2]) == LIGHT)[2]; m["signals"] = [s for s in m["signals"] if s[2] != i] + [[*q, i] for q in new]; m["ctrls"][i] = {**m["ctrls"][i], "x": r1(sum(q[0] for q in new) / 2), "y": r1(sum(q[1] for q in new) / 2)}

# ---------------------------------------------------------------- marceline goes under, next to the tracks, and comes out in the lot on the other side
LOT = (-2236.4, 1020.3); at(LOT); side["p"] = flat([(-2132.7, 1009.7), (-2150, 1013.6), (-2166, 1020.4), (-2181, 1027), (-2197, 1030.6), (-2214, 1031), (-2227, 1029.6), (-2234, 1026), LOT])
m["stops"] = [s for s in m["stops"] if tuple(s) != A]

# ---------------------------------------------------------------- the other two tracks quit right before the bridge. they go under it too and get on the main one
main, spur = (next(t for t in m["rails"] if tuple(t[:2]) == q) for q in ((-2176.8, 1060), (-2132.6, 1060)))
main[:0] = [-2300, 1043.4, -2262, 1051.5, -2230, 1057.6, -2200, 1060.4]; spur[:0] = [-2205, 1060.2, -2185, 1062.4, -2160, 1062.8]

way = unary_union([LineString(pts(r)).buffer(r["w"] / 2 + 4.5) for r in R if r.get("x") == "span" or r is side]); prepare(way)
for b in m["buildings"]:
    if len(b["p"]) >= 6 and Polygon(pts(b)).buffer(0).intersects(way.buffer(-2.5)): print("LOOK a building's in the way", b["p"][:2], b.get("lm"))
height(); stores(); done()

# ---------------------------------------------------------------- trees that'd be standing in it come out
RL = json.load(open(f"{WEB}/real.json")); CH = 250; raw = np.frombuffer(zlib.decompress(base64.b64decode(RL["trees"]["d"])), np.uint8).reshape(-1, 3); o, lst, buf = 0, [], bytearray()
for key, n in RL["trees"]["i"]:
    i, j = map(int, key.split(",")); t = raw[o:o + n]; o += n; t = t[~contains_xy(way, (i + (t[:, 0] + .5) / 256) * CH, (j + (t[:, 1] + .5) / 256) * CH)]
    if len(t): lst.append([key, len(t)]); buf += t.tobytes()
print("trees out of the road", len(raw) - len(buf) // 3); RL["trees"] = {"i": lst, "d": base64.b64encode(zlib.compress(bytes(buf), 9)).decode()}; json.dump(RL, open(f"{WEB}/real.json", "w"), separators=(",", ":"))
