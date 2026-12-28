"""college goes under mlk. ryan, off a tiktok: "we need to make college go under mlk like this". mlk goes up and over on one wide bridge, the feeders meet college at a light on each side,
and college drops down under it. that low spot is where the water sits when it rains (web/dip.js). it used to be two corners in the middle of mlk.
python3 tools/dip.py, on web/map.json after ends.py, then ties.py. running it twice changes nothing. needs numpy and shapely. meters, x east, y south.
the train line moved over a little to go with it, that's WAY in web/trains.js."""
import base64, json, math, os, sys, zlib
import numpy as np
from shapely import contains_xy, prepare
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web")
m = json.load(open(f"{WEB}/map.json")); R, N = m["roads"], m["names"]
if any(r.get("x") == "dip" for r in R): sys.exit("already done")
r1 = lambda v: round(float(v) * 10) / 10 + 0.0
pts = lambda r: list(zip(r["p"][::2], r["p"][1::2])); flat = lambda l: [r1(v) for q in l for v in q]
def name(r): return N[r["n"]] if "n" in r else None
def at(*q): return next(r for r in R if all(v in pts(r) for v in q))
def soft(L, n=4):                         # a soft line through all of them
    q = np.array(L, float); q = np.vstack([2 * q[0] - q[1], q, 2 * q[-1] - q[-2]]); o = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]): o += [tuple(map(r1, .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))) for t in np.linspace(0, 1, n, endpoint=False)]
    return o + [tuple(map(r1, L[-1]))]
def road(c, w, line, nm=None, **k): r = {"c": c, "w": w, "k": 14803420, "x": "dip", **k, "p": flat(line)}; r.update({"n": N.index(nm)} if nm else {}); R.append(r); return r
def corner(q, r):                         # r gets a corner at q
    p = pts(r)
    if q not in p: d, i = min((LineString([a, b]).distance(Point(q)), i) for i, (a, b) in enumerate(zip(p, p[1:]))); assert d < 0.6, (q, d); p.insert(i + 1, q); r["p"] = flat(p)
def cross(a, b): x = LineString(pts(a)).intersection(LineString(pts(b))); x = max(getattr(x, "geoms", [x]), key=lambda q: q.y); q = (r1(x.x), r1(x.y)); corner(q, a); corner(q, b); return q

MLK, FEED, COL = "South Martin Luther King Junior Parkway", "South Martin Luther King Junior Parkway Frontage Road", "College Street"
MID, U = (-135.5, 1158.0), (.755, -.656)  # the middle of the low spot, and which way college runs through it
FLAT, RAMP, DEEP, UP = 13, 42, 2.6, 5.2   # half of the flat part, how long each ramp is, how far down it goes, how high mlk is
s_ = lambda d: (r1(MID[0] + U[0] * d), r1(MID[1] + U[1] * d)); END = FLAT + RAMP + 1
W, E = (-219.4, 1208.0), (-84.0, 1113.5)  # the two lights

# ---------------------------------------------------------------- mlk
a, b1, b2, ex = at((-190.8, 1100.0), (-71.2, 1230.0)), at((-52.4, 1230.0), (-142.5, 1100.0)), at((-142.5, 1100.0), (-257.4, 980.1)), at((-4.2, 1280.8), (-52.4, 1230.0)); south = at((-71.2, 1230.0), (70.7, 1381.2)); west = next(r for r in R if name(r) == COL and pts(r)[-1] == (-200.0, 1211.0) and "o" not in r)
halves = [r for r in R if name(r) == COL and r.get("o") and (-200.0, 1211.0) in pts(r)]; assert len(halves) == 2
p = pts(a); i, j = p.index((-151.3, 1153.7)), p.index((-84.2, 1215.9)); k = a["k"]; R.remove(a)
for l, up in ((p[:i + 1], 0), (p[i:j + 1], UP), (p[j:], 0)): road(2, 11, l, MLK, o=1, k=k, **({"up": up} if up else {}))
F = (-190.5, 1066.0); B = [(-52.4, 1230.0), (-62.5, 1217.4), (-72.8, 1204.7), (-84.6, 1193.0), (-97.0, 1181.5), (-108.6, 1171.1), (-119.9, 1161.3), (-130.0, 1152.4), (-139.5, 1143.0), (-149.6, 1132.0), (-158.7, 1120.6), (-170.5, 1103.5), (-181.0, 1085.0), F, (-205.0, 1041.0), (-229.0, 1008.0), (-257.4, 980.1)]      # the other side comes over next to it, so it's one bridge
i, j = B.index((-139.5, 1143.0)), B.index((-72.8, 1204.7)); k = b1["k"]; R.remove(b1); R.remove(b2)
for l, up in ((B[:j + 1], 0), (B[j:i + 1], UP), (B[i:], 0)): road(2, 11, l, MLK, o=1, k=k, **({"up": up} if up else {}))
f = at((-140.2, 1021.4), (-179.2, 1056.0)); p = pts(f); p[p.index((-179.2, 1056.0))] = F; f["p"] = flat(p)

# ---------------------------------------------------------------- college
for r in halves: R.remove(r)
p = pts(west); west["p"] = flat(p[:p.index(W) + 1])
low = road(2, 17, [W, (-205.0, 1208.8), (-192.0, 1204.4), s_(-END), *[s_(d) for d in (-30, 0, 30)], s_(END), E], COL, s=0); low["dip"] = [*MID, *U, FLAT, RAMP, DEEP]
wall = road(2, 11, [(-58.9, 1100.0), (-70.0, 1106.6), E], COL, o=1); east = road(2, 11, soft([E, (-55.0, 1111.0), (-20.0, 1117.0), (20.0, 1125.5), (55.0, 1127.5), (82.0, 1119.5), (107.4, 1100.0)]), COL, o=1)
kc = next(r for r in R if name(r) == "K C South Street" and (40.1, 1159.1) in pts(r)); lane = at((39.1, 1160.0), (61.9, 1230.0)); q = cross(lane, east); p = pts(lane); i, j = p.index(q), p.index((39.1, 1160.0)); lane["p"] = flat(p[:i + 1]); R.append({**lane, "p": flat(p[j:])})
k = pts(kc); k = k if k[-1] == (40.1, 1159.1) else k[::-1]; kc["p"] = flat(k[:-1] + p[i:j + 1][::-1]); m["stops"].append(list(q))      # k c takes over the top of that lane

# ---------------------------------------------------------------- the feeders
M1 = (-12.0, 1293.5); corner(M1, south); on = road(4, 9, [W, *soft([(-200.0, 1218.0), (-160.0, 1225.5), (-118.0, 1229.0), (-92.0, 1236.5), (-70.0, 1252.0), (-46.0, 1273.0), M1])], FEED, o=1, s=0)
off = road(4, 9, [*soft([(-224.1, 1040.0), (-214.5, 1063.0), (-210.5, 1095.0), (-212.0, 1135.0), (-216.5, 1175.0), W])], FEED, o=1, s=0)
R.remove(at((-11.2, 1244.1), (-24.8, 1214.9))); nb = road(4, 9, soft([(-11.2, 1244.1), (-19.0, 1226.0), (-36.0, 1203.0), (-54.0, 1177.0), (-70.0, 1146.0), E]), FEED, o=1, s=0)
road(5, 7, soft([(-4.2, 1280.8), (-10.6, 1264.0), (-11.2, 1244.1)]), o=1, s=0)
T = LineString([(-140.2, 1021.4), F]).interpolate(.2, normalized=True); T = (r1(T.x), r1(T.y)); corner(T, f); road(4, 9, soft([E, (-94.0, 1092.0), (-118.0, 1062.0), T]), FEED, o=1, s=0)
drive = at((-118.0, 1229.0), (-66.8, 1293.8)); corner((-118.0, 1229.0), on)
m["stops"] = [q for q in m["stops"] if q != [-179.2, 1056.0]] + [list(F), list(T), [-118.0, 1229.0]]
c1, c2 = (next(i for i, c in enumerate(m["ctrls"]) if (c["x"], c["y"]) == q) for q in ((-71.2, 1230.0), (-141.1, 1163.7)))
m["signals"] = [s for s in m["signals"] if s[2] not in (c1, c2)] + [[*W, c1], [*E, c2]]
m["ctrls"][c1] = {"x": W[0], "y": W[1], "a": 1.571}; m["ctrls"][c2] = {"x": E[0], "y": E[1], "a": 0.85}

mine = [r for r in R if r.get("x") == "dip"]; way = unary_union([LineString(pts(r)).buffer(r["w"] / 2 + 4.5) for r in mine] + [LineString([s_(-END), s_(END)]).buffer(17)]); prepare(way)
for b in m["buildings"]:
    if len(b["p"]) >= 6 and Polygon(pts(b)).buffer(0).intersects(way.buffer(-3)): print("LOOK a building's in the way", b["p"][:2], b.get("lm"))
json.dump(m, open(f"{WEB}/map.json", "w"), separators=(",", ":"), ensure_ascii=False)

# ---------------------------------------------------------------- trees that'd be standing in it come out
RL = json.load(open(f"{WEB}/real.json")); CH = 250; raw = np.frombuffer(zlib.decompress(base64.b64decode(RL["trees"]["d"])), np.uint8).reshape(-1, 3); o, lst, buf = 0, [], bytearray()
for key, n in RL["trees"]["i"]:
    i, j = map(int, key.split(",")); t = raw[o:o + n]; o += n; t = t[~contains_xy(way, (i + (t[:, 0] + .5) / 256) * CH, (j + (t[:, 1] + .5) / 256) * CH)]
    if len(t): lst.append([key, len(t)]); buf += t.tobytes()
print("trees out of the road", len(raw) - len(buf) // 3); RL["trees"] = {"i": lst, "d": base64.b64encode(zlib.compress(bytes(buf), 9)).decode()}; json.dump(RL, open(f"{WEB}/real.json", "w"), separators=(",", ":"))
