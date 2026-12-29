"""fuhgett about it was up in the northwest corner of the map. ryan: "in the wrong spot on the map". the real one starts by washington and 4th, runs southwest under the freeways and keeps going out past the town
it's named for, so that's what this one does: under the loop and the stack, behind the big sign and fraud park, to the bottom of the map. a piece of edge of town road ties it to the street behind fraud park.
the road that was up in the corner stays, a lot of places hang off of it. it just carries on from edge of town road now, so that's its name.
tools/unhinged.py made the first piece of it, past the front of the school. this picks up where that stops.
run it on web/map.json after unhinged.py, then ties.py and squeeze.py: python3 tools/fannett.py. running it twice changes nothing. needs numpy and shapely. meters, x east, y south."""
import base64, json, math, os, sys, zlib
import numpy as np
from shapely import contains_xy
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web")
M = json.load(open(f"{WEB}/map.json")); R, N = M["roads"], M["names"]
if any(r.get("x") == "fannett" for r in R): sys.exit("already done")
r1 = lambda v: round(float(v) * 10) / 10 + 0.0
pts = lambda r: list(zip(r["p"][::2], r["p"][1::2])); flat = lambda l: [r1(v) for q in l for v in q]; name = lambda r: N[r["n"]] if "n" in r else None
FAN, EDGE = N.index("Fannett Road"), N.index("Edge of Town Road")
old = [r for r in R if r.get("n") == FAN and pts(r)[0][1] < 0]; new = [r for r in R if r.get("n") == FAN and pts(r)[0][1] > 0]; assert len(old) == 4 and new
for r in old: r["n"] = EDGE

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
TOP = max((e for r in new for e in (pts(r)[0], pts(r)[-1])), key=lambda e: e[1])      # the far end of the school's piece
TEE = (-1136.1, 1656.7); tardy = next(r for r in R if name(r) == "Tardy Slip Road"); p = pts(tardy); assert p[0] == TOP; tardy["p"] = flat([TEE] + p[p.index((-1112.1, 1688.7)):])      # it was the bend at the end of the road. now the road keeps going, so it's a real corner
M["stops"] += [list(TEE)]
O, D = (-2074.5, 3004.3), (.9247, -.3808); P = lambda u, v: (r1(O[0] + D[0] * u - D[1] * v), r1(O[1] + D[1] * u + D[0] * v))      # fraud park's directions, out of fraud.py
BOT, BACK = (-1925.0, 3841.0), P(-400, 565); assert corner(BACK, "Sold Out Drive") == 1
like = {"c": 3, "w": 10, "k": 11513003, "s": 0, "x": "fannett"}
LINE = smooth([TOP, TEE, (-1166, 1690), (-1181, 1745), (-1184, 1900), (-1187, 2100), (-1207, 2300), (-1255, 2500), (-1350, 2745), (-1525, 3040), (-1715, 3370), (-1835, 3630), BOT])
R.append({**like, "n": FAN, "p": flat(LINE)}); R.append({**like, "n": EDGE, "p": flat(smooth([BOT, (-1985, 3840), (-2090, 3832), (-2190, 3785), BACK]))})
M["stops"] += [list(BACK)]
g = LineString(LINE)
for r in R:
    if r.get("x") != "fannett" and len(r["p"]) > 3 and LineString(pts(r)).intersects(g): print("crosses", name(r), r["c"], {k: r[k] for k in ("b", "up", "d") if k in r}, [round(v) for v in LineString(pts(r)).intersection(g).coords[0]])
way = unary_union([LineString(pts(r)) for r in R if r.get("x") == "fannett"])
hit = [b for b in M["buildings"] if len(b["p"]) >= 6 and Polygon(pts(b)).distance(way) < 9]; assert not hit, hit
json.dump(M, open(f"{WEB}/map.json", "w"), separators=(",", ":"), ensure_ascii=False)

# the trees that were standing in it
REAL = json.load(open(f"{WEB}/real.json")); T = REAL["trees"]; raw = zlib.decompress(base64.b64decode(T["d"])); lst, buf, o, cut = [], bytearray(), 0, 0; a = np.frombuffer(raw, np.uint8).reshape(-1, 3); near = way.buffer(5 + 4.5)
for key, n in T["i"]:
    i, j = map(int, key.split(",")); q = a[o:o + n]; o += n; bad = contains_xy(near, (i + (q[:, 0] + .5) / 256) * 250, (j + (q[:, 1] + .5) / 256) * 250); cut += int(bad.sum()); q = q[~bad]
    if len(q): lst.append([key, len(q)]); buf += q.tobytes()
REAL["trees"] = {"i": lst, "d": base64.b64encode(zlib.compress(bytes(buf), 9)).decode()}; json.dump(REAL, open(f"{WEB}/real.json", "w"), separators=(",", ":")); print("starts at", TOP, "comes out behind fraud park at", BACK, "trees out:", cut)
