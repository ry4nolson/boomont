"""terrible park road goes where the real one does too: off of fuhgett about it and south. ours was up at the top of the map by the shack, same leftover country fuhgett about it was in.
it leaves right past the loop, runs down between fuhgett about it and port nachos, and hooks back west to fuhgett about it at the bottom, so it doesn't just end. the park didn't come with it, there's no room for all of it inside the fence.
the old road stays, the shack and a lot of houses are on it. it runs into fine print road at the bottom, so it's fine print road the whole way now.
run it on web/map.json after fannett.py, then ties.py and squeeze.py: python3 tools/tyrrell.py. running it twice changes nothing. needs numpy and shapely. meters, x east, y south."""
import base64, json, math, os, sys, zlib
import numpy as np
from shapely import contains_xy
from shapely.geometry import LineString, Point, Polygon

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web")
M = json.load(open(f"{WEB}/map.json")); R, N = M["roads"], M["names"]
if any(r.get("x") == "tyrrell" for r in R): sys.exit("already done")
r1 = lambda v: round(float(v) * 10) / 10 + 0.0
pts = lambda r: list(zip(r["p"][::2], r["p"][1::2])); flat = lambda l: [r1(v) for q in l for v in q]; name = lambda r: N[r["n"]] if "n" in r else None
PARK, FRINT = N.index("Tyrrell Park Road"), N.index("Frint Road")
old = [r for r in R if r.get("n") == PARK]; assert len(old) == 1 and pts(old[0])[0][1] < 0
for r in old: r["n"] = FRINT

def smooth(p, step=18.0):                 # a soft line through all of them, same as college.py
    p = np.array(p, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]):
        t = [0, *np.cumsum([math.dist(a, b) ** 0.5, math.dist(b, c) ** 0.5, math.dist(c, d) ** 0.5])]; n = max(1, round(math.dist(b, c) / step))
        for u in np.linspace(t[1], t[2], n, endpoint=False):
            A = [(t[i + 1] - u) / (t[i + 1] - t[i]) * v + (u - t[i]) / (t[i + 1] - t[i]) * w for i, (v, w) in enumerate(((a, b), (b, c), (c, d)))]
            C = [(t[2] - u) / (t[2] - t[0]) * A[0] + (u - t[0]) / (t[2] - t[0]) * A[1], (t[3] - u) / (t[3] - t[1]) * A[1] + (u - t[1]) / (t[3] - t[1]) * A[2]]
            z = (t[2] - u) / (t[2] - t[1]) * C[0] + (u - t[1]) / (t[2] - t[1]) * C[1]; out.append((r1(z[0]), r1(z[1])))
    return out + [(r1(p[-1][0]), r1(p[-1][1]))]
def corner(q, nm):                        # roads only connect where they share a point
    n = 0
    for r in R:
        if name(r) != nm or r.get("b") or r["c"] in (0, 1): continue
        p = pts(r)
        if q in p: n += 1; continue
        d, i = min((LineString(e).distance(Point(q)), i) for i, e in enumerate(zip(p, p[1:])))
        if d < 0.8: p.insert(i + 1, q); r["p"] = flat(p); n += 1
    return n
fan = LineString(pts(next(r for r in R if r.get("x") == "fannett" and name(r) == "Fannett Road")))
def on(*q): z = fan.interpolate(fan.project(Point(q))); z = r1(z.x), r1(z.y); assert corner(z, "Fannett Road") == 1, z; return z
A, B = on(-1275, 2560), on(-1757, 3470)
LINE = smooth([A, (-1245, 2640), (-1232, 2760), (-1262, 2960), (-1222, 3150), (-1262, 3330), (-1330, 3420), (-1450, 3458), (-1600, 3463), B])
R.append({"c": 4, "w": 9, "k": 11777198, "s": 0, "x": "tyrrell", "n": PARK, "p": flat(LINE)}); M["stops"] += [list(A), list(B)]; g = LineString(LINE)
for r in R:
    if r.get("x") != "tyrrell" and len(r["p"]) > 3 and LineString(pts(r)).intersects(g): print("touches", name(r))
hit = [b for b in M["buildings"] if len(b["p"]) >= 6 and Polygon(pts(b)).distance(g) < 9]; assert not hit, hit
json.dump(M, open(f"{WEB}/map.json", "w"), separators=(",", ":"), ensure_ascii=False)
# the trees that were standing in it
REAL = json.load(open(f"{WEB}/real.json")); T = REAL["trees"]; raw = zlib.decompress(base64.b64decode(T["d"])); lst, buf, o, cut = [], bytearray(), 0, 0; a = np.frombuffer(raw, np.uint8).reshape(-1, 3); near = g.buffer(5 + 4.5)
for key, n in T["i"]:
    i, j = map(int, key.split(",")); q = a[o:o + n]; o += n; bad = contains_xy(near, (i + (q[:, 0] + .5) / 256) * 250, (j + (q[:, 1] + .5) / 256) * 250); cut += int(bad.sum()); q = q[~bad]
    if len(q): lst.append([key, len(q)]); buf += q.tobytes()
REAL["trees"] = {"i": lst, "d": base64.b64encode(zlib.compress(bytes(buf), 9)).decode()}; json.dump(REAL, open(f"{WEB}/real.json", "w"), separators=(",", ":")); print("off of fuhgett about it at", A, "and back at", B, "trees out:", cut)
