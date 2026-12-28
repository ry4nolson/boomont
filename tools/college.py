"""college dropout, all the way across. it's the main road through town, east to west, and when the city got squeezed the whole thing got cut off right
past downtown and bent back around into a loop. this puts it back: out of downtown on the diagonal like the real one, over mlk, past 4th and 11th hour,
under i-10 (with real exits, it never had any), over downleaux and minor, under the loop and out the west side of town.
the stores along it are the real ones, four stretches of them with their trees, lots and photo, cut out of the full size map and slid over (SLOTS).
the plantation house goes with it, out to the far west end. that's where it belongs, there just wasn't any college out there before.
python3 tools/college.py FULL PACKS   FULL has the full size map.json and real.json (full-size-city.tar.gz, in web/), PACKS has its photo squares (p/).
run it on web/map.json last, after exits.py, then ties.py. running it twice changes nothing. needs numpy, scipy, pillow and shapely. meters, x east, y south."""
import base64, collections, json, math, os, sys, zlib
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter
from shapely import contains_xy, prepare
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web"); FULL, PACKS = sys.argv[1:3]
m = json.load(open(f"{WEB}/map.json")); R = m["roads"]; N = m["names"]; B = m["buildings"]
if any(r.get("x") == "college" for r in R): sys.exit("already done")
fm = json.load(open(f"{FULL}/map.json")); FN = fm["names"]
r1 = lambda v: round(float(v) * 10) / 10 + 0.0
pairs = lambda p: list(zip(p[::2], p[1::2])); flat = lambda l: [r1(v) for q in l for v in q]
def name(r): return N[r["n"]] if "n" in r else None
def num(n):
    if n not in N: N.append(n)
    return N.index(n)
def at(*q): return next(r for r in R if all(v in pairs(r["p"]) for v in q))      # the road that goes through all of these

# the road, west to east. the part east of FORK is two one way halves, same as it is downtown
FORK, SBF, NBF = (-200.0, 1211.0), (-1311.0, 1213.0), (-1226.0, 1206.5)
LINE = [(-4600, 1300), (-4200, 1291), (-3700, 1277), (-3300, 1267), (-3020, 1262), (-2453, 1252.6), (-2130, 1244), (-1950, 1239.6), (-1475, 1230.4), (-1390, 1223), SBF, NBF, (-1185, 1199.6), (-1050, 1192.6), (-975, 1191.4),
        (-800, 1187.6), (-494, 1184), (-450.5, 1183.6), (-362, 1190), (-260, 1202), FORK]
WIDE = [(-3200, 13.6, 0), (-1390, 23.8, 1), (-975, 17.0, 1), (0, 13.6, 1)]      # up to this x: how wide, and has it got sidewalks
EAST = [FORK, (-160, 1220.5), (-118, 1229), (-71.2, 1230.0), (-52.4, 1230.0), (-30, 1219), (0, 1194), (50, 1150.5), (107.4, 1100.0)]
BACK = [(-58.9, 1100.0), (-84, 1121), (-112.5, 1141.1), (-141.1, 1163.7), (-168, 1188), FORK]
# what comes over from the full size map: how far it slides, and what part (in full size meters). every slide lands on a whole photo pixel
SLOTS = [((5440.25, -806.0), [(-8415, 2028), (-8200, 2001), (-8000, 1972), (-7905, 1958), (-7905, 2190), (-8200, 2190), (-8330, 2130), (-8415, 2080)]),
         ((2025.5, -752.0), [(-4195, 1818), (-3480, 1818), (-3480, 2105), (-4010, 2105), (-4060, 2075), (-4130, 2012)]),
         ((1775.0, -775.25), [(-2982, 1900), (-2768, 1900), (-2768, 1982), (-2836, 1982), (-2836, 2095), (-2982, 2095)]),
         ((520.25, -753.5), [(-1296, 1900), (-1014, 1900), (-1014, 1968), (-1072, 1968), (-1072, 2076), (-1296, 2076)])]
S_, PXM, CH = 2048, 0.75, 250
RL = json.load(open(f"{WEB}/real.json")); FR = json.load(open(f"{FULL}/real.json"))
SLOTS = [((RL["x"] - FR["x"] - round((RL["x"] - FR["x"] - s[0]) / PXM) * PXM, RL["y"] - FR["y"] - round((RL["y"] - FR["y"] - s[1]) / PXM) * PXM), g) for s, g in SLOTS]

def smooth(p, step=18.0):                 # a soft line through all of them
    p = np.array(p, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]):
        t = [0, *np.cumsum([math.dist(a, b) ** 0.5, math.dist(b, c) ** 0.5, math.dist(c, d) ** 0.5])]; n = max(1, round(math.dist(b, c) / step))
        for u in np.linspace(t[1], t[2], n, endpoint=False):
            A = [(t[i + 1] - u) / (t[i + 1] - t[i]) * v + (u - t[i]) / (t[i + 1] - t[i]) * w for i, (v, w) in enumerate(((a, b), (b, c), (c, d)))]
            C = [(t[2] - u) / (t[2] - t[0]) * A[0] + (u - t[0]) / (t[2] - t[0]) * A[1], (t[3] - u) / (t[3] - t[1]) * A[1] + (u - t[1]) / (t[3] - t[1]) * A[2]]
            q_ = (t[2] - u) / (t[2] - t[1]) * C[0] + (u - t[1]) / (t[2] - t[1]) * C[1]; out.append((r1(q_[0]), r1(q_[1])))
    return out + [(r1(p[-1][0]), r1(p[-1][1]))]

# ---------------------------------------------------------------- what goes
R.remove(at((-58.9, 1100.0), (107.4, 1100.0)))                                  # the loop
R.remove(at((-119.7, 1182.7), (-121.3, 1230.0)))                                # a driveway that came out on mlk. now it comes out on college
for a in ((-1315.2, 1100.0), (-1262.4, 1100.0)): R.remove(next(r for r in R if r["c"] == 5 and a in pairs(r["p"]) and len(r["p"]) > 12))      # two ramps that went from i-10 to i-10
for a in ((-1340.3, 1100.0), (-1236.0, 1100.0)): R.remove(next(r for r in R if r["c"] == 5 and a in pairs(r["p"])))
c = at((-865.9, 1087.8), (-811.0, 1235.9))                                      # avenue c stops at college now, it was about to hit 4th anyway

def road(c_, w, line, **k): r = {"c": c_, "w": w, "k": 14803420, "x": "college", **k, "p": flat(line)}; R.append(r); return r
COL = num("College Street"); full = smooth(LINE); mine = []; i = 0
for x, w, walk in WIDE:                   # one road for each width, all sharing their ends
    j = max(k for k, q in enumerate(full) if q[0] <= x); mine.append(road(2, w, full[i:j + 1], n=COL, **({} if walk else {"s": 0}))); i = j
mine += [road(2, 11, smooth(EAST), n=COL, o=1), road(2, 11, smooth(BACK), n=COL, o=1)]

# ---------------------------------------------------------------- i-10 gets on and off here
SB, NB = [[q for q in pairs(next(r for r in R if r["c"] == 0 and a in pairs(r["p"]) and len(r["p"]) > 100)["p"])] for a in ((-1296.7, 1100.0), (-1281.1, 1100.0))]
def bez(a, b, ha, hb, k=0.38, n=14):
    a, b, ha, hb = (np.array(v, float) for v in (a, b, ha, hb)); ha, hb = ha / np.hypot(*ha), hb / np.hypot(*hb); d = np.hypot(*(b - a)); t = np.linspace(0, 1, n)[:, None]; p = (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * (a + ha * d * k) + 3 * (1 - t) * t * t * (b - hb * d * k) + t ** 3 * b
    return [tuple(map(r1, a))] + [(r1(x), r1(y)) for x, y in p[1:-1]] + [tuple(map(r1, b))]
def on(l, y): i = min(range(1, len(l) - 1), key=lambda i: abs(l[i][1] - y)); return l[i], (l[i + 1][0] - l[i - 1][0], l[i + 1][1] - l[i - 1][1])
S10, N10 = num("Interstate Highway 10 South"), num("Interstate Highway 10 North")
road(3, 10, bez((-1340.3, 1100.0), SBF, (9.7, 57.9), (0.16, 1)), n=S10, o=1, s=0)
q, h = on(SB, 1345); road(5, 8, bez(SBF, q, (0.16, 1), h, 0.45), o=1, s=0)
road(5, 8, bez((-1315.2, 1100.0), (-1317.4, 1178.0), (9.6, 65.4), (0.1, 1), n=8), o=1, s=0)      # i-10 south, exit here
q, h = on(NB, 1352); road(5, 8, bez(q, NBF, h, (0.02, -1), 0.45), o=1, s=0)
nbf = road(3, 10, bez(NBF, (-1236.0, 1100.0), (0.02, -1), (-14.5, -97.8)), n=S10, o=1, s=0)
road(5, 8, bez((-1227.4, 1172.0), (-1262.4, 1100.0), (-0.1, -1), (-8.8, -55.7), 0.45, n=8), o=1, s=0)      # and on to i-10 north

def corner(q, only=None):                 # everything that runs through q gets a corner there. roads only connect where they share one
    n = 0
    for r in R:
        if r["c"] in (0, 1) or r["c"] > 8 or (only and not only(r)): continue
        p = pairs(r["p"])
        if q in p: n += 1; continue
        d = [(LineString([a, b]).distance(Point(q)), i) for i, (a, b) in enumerate(zip(p, p[1:]))]; d, i = min(d)
        if d < 0.8: p.insert(i + 1, q); r["p"] = flat(p); n += 1
    return n
fr = next(r for r in R if r.get("x") == "college" and pairs(r["p"])[0] == (-1340.3, 1100.0))
def snap(r, end, to):                     # the end of a ramp lands right on the feeder
    q = LineString(pairs(to["p"])).interpolate(LineString(pairs(to["p"])).project(Point(pairs(r["p"])[end]))); q = (r1(q.x), r1(q.y)); p = pairs(r["p"]); p[end] = q; r["p"] = flat(p); assert corner(q, lambda o: o is to or o is r) == 2, q
snap(next(r for r in R if r.get("x") == "college" and pairs(r["p"])[0] == (-1315.2, 1100.0)), -1, fr); snap(next(r for r in R if r.get("x") == "college" and pairs(r["p"])[-1] == (-1262.4, 1100.0)), 0, nbf)

# ---------------------------------------------------------------- the stores. the real ones
slide = lambda p, d: [r1(v + d[i % 2]) for i, v in enumerate(p)]
def G_(s, g): return Polygon([(x + s[0], y + s[1]) for x, y in g])
AREA = [G_(s, g) for s, g in SLOTS]; axis = LineString(full)
SKIP = ("place_of_worship", "money_lender", "pawnbroker", "erotic")      # the game's got enough places to buy a gun, and four of them on one block's too many
def cross_all(r, o):                      # corners everywhere these two cross
    x = LineString(pairs(r["p"])).intersection(LineString(pairs(o["p"])))
    return [(r1(q.x), r1(q.y)) for q in getattr(x, "geoms", [x]) if q.geom_type == "Point"]
solid = unary_union([LineString(pairs(r["p"])).buffer(r["w"] / 2 + 3) for r in R if r["c"] <= 6 and len(r["p"]) >= 4 and LineString(pairs(r["p"])).intersects(unary_union(AREA).buffer(40)) and r.get("n") != COL])
there = unary_union([Polygon(pairs(b["p"])).buffer(2) for b in B if len(b["p"]) >= 6 and any(a.buffer(60).contains(Point(b["p"][:2])) for a in AREA)])
got = []
for (s, _), A in zip(SLOTS, AREA):
    cand = []
    for r in fm["roads"]:
        if r["c"] not in (6, 7) or len(r["p"]) < 4: continue
        p = pairs(slide(r["p"], s)); g = LineString(p)
        if not g.intersects(A): continue
        g = g.intersection(A.buffer(-1))      # what's outside gets cut off, and if that leaves it hanging it goes below
        for q in getattr(g, "geoms", [g]):
            if q.geom_type != "LineString" or q.length < 3 or q.intersects(solid) or q.intersects(there): continue
            cand.append({**{k: v for k, v in r.items() if k != "p"}, "p": [(r1(x), r1(y)) for x, y in q.coords]})
            if "n" in r: cand[-1]["n"] = num(FN[r["n"]])
    for r in cand:                        # the end that's on college lands right on it, wherever ours runs
        for e in (0, -1):
            if axis.distance(Point(r["p"][e])) < 13:
                q = axis.interpolate(axis.project(Point(r["p"][e]))); r["p"][e] = (r1(q.x), r1(q.y))
    for r in cand: r["p"] = [q for i, q in enumerate(r["p"]) if i in (0, len(r["p"]) - 1) or axis.distance(Point(q)) > 13]
    while True:                           # nothing that just stops
        n = collections.Counter(q for r in cand for i, q in enumerate(r["p"])); hang = lambda q: n[q] < 2 and axis.distance(Point(q)) > 0.3
        bad = [r for r in cand if hang(r["p"][0]) or hang(r["p"][-1])]
        if not bad: break
        for r in bad:                     # back to the last corner, or all of it
            p = r["p"]
            while len(p) > 1 and hang(p[-1]): p.pop()
            while len(p) > 1 and hang(p[0]): p.pop(0)
        cand = [r for r in cand if len(r["p"]) > 1]
    hub = [r for r in cand if any(axis.distance(Point(r["p"][e])) < 0.3 for e in (0, -1))]; seen = {id(r) for r in hub}; todo = list(hub)      # and nothing you can't get to
    while todo:
        r = todo.pop()
        for o in cand:
            if id(o) not in seen and set(o["p"]) & set(r["p"]): seen.add(id(o)); todo.append(o)
    cand = [r for r in cand if id(r) in seen]; print("slot", [round(v) for v in A.bounds], "roads", len(cand), sorted({N[r["n"]] for r in cand if "n" in r}))
    for r in cand: got.append(r); R.append({**r, "x": "college", "p": flat(r["p"])})
# a few of the real side streets, run down to washington so they go somewhere
SIDES = [("Avalon Street", [(-2805.0, None), (-2804, 1330), (-2803, 1500)]), ("Glendale Avenue", [(-2602.0, None), (-2601, 1340), (-2600, 1500)]), ("San Jacinto Street", [(-713.8, None), (-712, 1310), (-711, 1420)]), ("Goliad Street", [(-603.8, None), (-602, 1309), (-600, 1420)])]
WASH = [r for r in R if name(r) == "Washington Boulevard"]
def down(p):                              # stops where it hits washington
    hit = [q for r in WASH for q in cross_all({"p": flat(p)}, r)]; q = min(hit, key=lambda q: math.dist(q, p[0])); assert corner(q, lambda o: o in WASH) >= 1, q
    return [v for v in p if v[1] < q[1] - 3] + [q]
for nm, p in SIDES:
    x = p[0][0]; y = LineString([(x, 1000), (x, 1400)]).intersection(axis).y; p = down([(x, r1(y))] + p[1:]); r = {"c": 6, "w": 7.5, "k": 14408406, "n": num(nm), "p": p}; got.append(r); R.append({**r, "x": "college", "p": flat(p)}); m["stops"].append(list(p[-1]))
for nm, to in (("South 23rd Street", (-1950.0, 1370.0)), ("Denton Drive", (-1513.7, 1402.9))):      # these two only have to reach a corner that's already there
    a = max((v for r in got if "n" in r and N[r["n"]] == nm for v in r["p"]), key=lambda v: v[1]); assert corner(to, lambda o: o in WASH) >= 1; R.append({"c": 6, "w": 7.5, "k": 14408406, "x": "college", "n": num(nm), "p": flat([a, to])}); m["stops"].append(list(to))
for r in got:
    for e in (0, -1):
        if axis.distance(Point(r["p"][e])) < 0.3: assert corner(r["p"][e], lambda o: o in mine) >= 1, r["p"][e]

# ---------------------------------------------------------------- everything else it crosses
drive = at((-237.2, 1314.2), (-121.3, 1230.0)); p = pairs(drive["p"]); q = min((q for q in smooth(EAST)), key=lambda q: math.dist(q, (-121.3, 1230))); p[p.index((-121.3, 1230.0))] = q; drive["p"] = flat(p)
x = LineString(pairs(c["p"])).intersection(axis); q = (r1(x.x), r1(x.y)); c["p"] = flat([(-865.9, 1087.8), q]); axis_at = q
kc = next(r for r in R if name(r) == "K C South Street" and (-11.2, 1230.0) in pairs(r["p"])); p = pairs(kc["p"]); p = p if p[-1] == (-11.2, 1230.0) else p[::-1]; e = LineString(smooth(EAST))
x = LineString(p).intersection(e); print("k c crosses at", x); q = max(getattr(x, "geoms", [x]), key=lambda q: q.x); q = (r1(q.x), r1(q.y)); kc["p"] = flat([v for v in p if v[0] > q[0] + 12] + [q])
f = at((-11.2, 1244.1), (-11.2, 1230.0)); fs = [r for r in R if len(r["p"]) == 4 and set(pairs(r["p"])) == {(-11.2, 1244.1), (-11.2, 1230.0)}]
for r in fs[1:]: R.remove(r)
t = e.interpolate(e.project(Point(-24, 1216))); t = (r1(t.x), r1(t.y)); fs[0]["p"] = flat([(-11.2, 1244.1), (-15.5, 1232.0), t]); fs[0]["c"] = 4; fs[0]["w"] = 9; fs[0]["o"] = 1; fs[0]["s"] = 0      # the mlk feeder comes out on college
corner(t); corner(q); assert corner(axis_at) == 2
cs = []
for r in list(R):
    if r in mine or r["c"] in (0, 1, 5) or r["c"] > 8 or r.get("n") == COL: continue
    for o in mine:
        for q in cross_all(r, o):
            near = [v for v in pairs(o["p"]) if math.dist(v, q) < 2.5 and (v in pairs(r["p"]) or v not in (FORK,))]; both = [v for v in near if v in pairs(r["p"])]
            if both: continue
            corner(q, lambda z: z is r or z is o); cs.append((name(r), r["c"], q))
for v in cs: print("  crosses", v)
def light(q, a, *more):
    m["ctrls"].append({"x": q[0], "y": q[1], "a": a})
    for v in (q, *more): m["signals"].append([v[0], v[1], len(m["ctrls"]) - 1])
def spot(n, lo=-1e9, hi=1e9): return next(q for nm, _, q in cs if nm == n and lo < q[0] < hi)
for q in (spot("Washington Boulevard", hi=-2900), spot("Washington Boulevard", -2300, -2000), SBF, NBF, spot("South 11th Street"), spot("South 4th Street"), spot("University Drive")): light(q, -1.571)
light((-71.2, 1230.0), 0.85, (-52.4, 1230.0)); light((-141.1, 1163.7), 0.85, (-112.5, 1141.1))
m["stops"] += [list(spot(n)) for n in ("Pinchback Road", "Long Road", "Hartel Street")] + [list(q) for q in {r["p"][e] for r in got if r["c"] == 6 for e in (0, -1) if axis.distance(Point(r["p"][e])) < 0.3}] + [list(pairs(c["p"])[-1])]

# ---------------------------------------------------------------- the plantation house moves out here
HX, HY = -3720.0, 1475.0; DX, DY = HX + 2560, HY - 1622      # AT.plantation in web/homes.js has to say the same thing
for b in B:
    if b.get("lm") == "plantation" or (b.get("lm") == "wing" and b["p"][0] < -2500): b["p"] = slide(b["p"], (DX, DY))
gone = [r for r in R if r["c"] == 8 and all(-2580 < x < -2540 and 1420 < y < 1600 for x, y in pairs(r["p"]))]; assert len(gone) == 2, len(gone)
for r in gone: r["p"] = slide(r["p"], (DX, DY))
lane = next(r for r in gone if (HX, 1424.5 + DY) in pairs(r["p"]))
y = r1(np.interp(HX, [q[0] for q in full], [q[1] for q in full])); p = pairs(lane["p"]); p[p.index((HX, 1424.5 + DY))] = (HX, y); lane["p"] = flat(p); assert corner((HX, y), lambda o: o in mine) == 1
w = next(a for a in m["areas"] if a["k"] == "clear" and a["p"][:2] == [-2640, 1400]); w["p"] = [HX - 80, y + 14, HX + 70, y + 14, HX + 70, HY + 38, HX - 80, HY + 38]

# ---------------------------------------------------------------- the buildings
way = unary_union([LineString(pairs(r["p"])).buffer(r["w"] / 2 + (4.5 if r["c"] < 6 else 2.5 if r["c"] == 6 else 0.3)) for r in R if r["c"] <= 7 and len(r["p"]) >= 4 and LineString(pairs(r["p"])).intersects(unary_union(AREA).buffer(40))])
kept, ghosts = [], []                     # ghosts: roofs in the photo with no building on them
for (s, _), A in zip(SLOTS, AREA):
    mine_ = []
    for b in fm["buildings"]:
        if len(b["p"]) < 6: continue
        p = slide(b["p"], s); g = Polygon(pairs(p)).buffer(0)
        if not g.intersects(A) or g.area < 12: continue
        if not A.contains(g) or g.intersection(way).area > min(15, g.area * 0.1) or g.intersects(there):
            if g.area > 60: ghosts.append(g.buffer(5))
            if g.area > 300: print("  no room:", [round(v) for v in g.bounds])
            continue
        b = {**b, "p": p}; b.pop("n", None)
        if "d" in b: b["d"] = [r1(b["d"][0] + s[0]), r1(b["d"][1] + s[1]), b["d"][2]]
        B.append(b); mine_.append(g)
    for q in fm["pois"]:
        x, y = r1(q["x"] + s[0]), r1(q["y"] + s[1])
        if any(k.contains(Point(x, y)) for k in mine_) and not any(k in q["k"] for k in SKIP): m["pois"].append({**q, "x": x, "y": y}); print("  place:", q["n"], q["k"], x, y)
    kept += mine_
hit = [b for b in B if len(b["p"]) >= 6 and any(Polygon(pairs(b["p"])).buffer(0).intersects(LineString(pairs(r["p"])).buffer(r["w"] / 2 + 1)) for r in R if r.get("x") == "college" and r["c"] < 6)]
for b in hit: print("LOOK a building's in the way", b["p"][:2], b.get("lm"))

for r in R:                               # a straight piece longer than a block goes missing when you're at one end of it
    if r.get("x") != "college": continue
    p = pairs(r["p"]); o = [p[0]]
    for a, b in zip(p, p[1:]): k_ = math.ceil(math.dist(a, b) / 110); o += [(a[0] + (b[0] - a[0]) * i / k_, a[1] + (b[1] - a[1]) * i / k_) for i in range(1, k_)] + [b]
    r["p"] = flat(o)
json.dump(m, open(f"{WEB}/map.json", "w"), separators=(",", ":"), ensure_ascii=False); print("buildings", len(kept))
if "map" in sys.argv: sys.exit()

# ---------------------------------------------------------------- the ground: the real photo, trees and pavement that go with them
polys = lambda g: [q for q in getattr(g, "geoms", [g]) if q.geom_type == "Polygon"]; src = {}
def full_(c, r, w, h):                    # a rectangle out of the full size photo, by pixel
    out = np.zeros((h, w, 3), np.uint8)
    for i in range(c // S_, (c + w - 1) // S_ + 1):
        for j in range(r // S_, (r + h - 1) // S_ + 1):
            if (i, j) not in src: src[i, j] = np.asarray(Image.open(f"{PACKS}/{i}_{j}.webp").convert("RGB"))
            a, b, d, e = max(c, i * S_), max(r, j * S_), min(c + w, (i + 1) * S_), min(r + h, (j + 1) * S_); out[b - r:e - r, a - c:d - c] = src[i, j][b - j * S_:e - j * S_, a - i * S_:d - i * S_]
    return out
far = Image.open(f"{WEB}/far.webp").convert("RGB"); rng = np.random.default_rng(11); tiles = {}; GS = []
for (s, _), A in zip(SLOTS, AREA):
    G = A.difference(unary_union(ghosts)).difference(there.buffer(4)).buffer(0); GS.append(G); ox, oy = (RL["x"] - s[0] - FR["x"]) / PXM, (RL["y"] - s[1] - FR["y"]) / PXM; assert ox % 1 == 0 and oy % 1 == 0, (ox, oy)
    i0, i1, j0, j1 = [int((v - RL[k]) // (S_ * PXM)) for v, k in zip((G.bounds[0] - 24, G.bounds[2] + 24, G.bounds[1] - 24, G.bounds[3] + 24), "xxyy")]
    for i in range(i0, i1 + 1):
        for j in range(j0, j1 + 1):
            tx, ty = RL["x"] + i * S_ * PXM, RL["y"] + j * S_ * PXM; a, b, d, e = [int(v) for v in ((max(G.bounds[0] - 24, tx) - tx) / PXM, (max(G.bounds[1] - 24, ty) - ty) / PXM, (min(G.bounds[2] + 24, tx + S_ * PXM) - tx) / PXM, (min(G.bounds[3] + 24, ty + S_ * PXM) - ty) / PXM)]
            if d <= a or e <= b: continue
            assert f"{i}_{j}" in RL["packs"], (i, j); w, h = d - a, e - b; im = Image.new("L", (w, h)); dr = ImageDraw.Draw(im)
            for q in polys(G.buffer(-5)):
                for l, v in [(q.exterior, 255)] + [(l, 0) for l in q.interiors]: dr.polygon([((x - tx) / PXM - a, (y - ty) / PXM - b) for x, y in l.coords], fill=v)
            k = np.asarray(im, np.float32) / 255; g = gaussian_filter(k, 9); k = (np.clip(gaussian_filter(k, 7) * 2 - 0.5 + gaussian_filter(rng.standard_normal(k.shape).astype(np.float32), 6) * 3 * (g > 0.03), 0, 1) * (g > 0.03))[..., None]
            if (i, j) not in tiles: tiles[i, j] = np.asarray(Image.open(f"{WEB}/p/{i}_{j}.webp").convert("RGB")).copy()
            q = tiles[i, j]; q[b:e, a:d] = (q[b:e, a:d] * (1 - k) + full_(int(i * S_ + ox + a), int(j * S_ + oy + b), w, h) * k).clip(0, 255).astype(np.uint8)
for (i, j), q in tiles.items(): im = Image.fromarray(q); im.save(f"{WEB}/p/{i}_{j}.webp", quality=66, method=5); far.paste(im.resize((S_ // 8, S_ // 8), Image.BOX), (i * S_ // 8, j * S_ // 8)); print("photo", i, j)
far.save(f"{WEB}/far.webp", quality=76, method=6)

def trees(r):
    raw = np.frombuffer(zlib.decompress(base64.b64decode(r["trees"]["d"])), np.uint8).reshape(-1, 3); X, Y, o = np.empty(len(raw)), np.empty(len(raw)), 0
    for key, n in r["trees"]["i"]:
        i, j = map(int, key.split(",")); X[o:o + n] = (i + (raw[o:o + n, 0] + 0.5) / 256) * CH; Y[o:o + n] = (j + (raw[o:o + n, 1] + 0.5) / 256) * CH; o += n
    return X, Y, raw[:, 2].copy()
new = unary_union([LineString(pairs(r["p"])).buffer(r["w"] / 2 + (4.5 if r["c"] < 7 else 2)) for r in R if r.get("x") == "college"]); hard = unary_union([new, way] + [k.buffer(1.5) for k in kept] + [box(HX - 80, y + 14, HX + 70, HY + 38)]); prepare(hard)
X, Y, T = trees(RL); X2, Y2, T2 = trees(FR); mid = (Y > 1000) & (Y < 1560); out = np.zeros(len(X), bool); ins = np.zeros(len(X), bool)
for G in GS: prepare(G); ins[mid] |= contains_xy(G, X[mid], Y[mid])
out[mid] = contains_xy(hard, X[mid], Y[mid]) | ins[mid]; X, Y, T = X[~out], Y[~out], T[~out]; added = 0
P, Q = RL["pave"], FR["pave"]; un = lambda p: np.unpackbits(np.frombuffer(zlib.decompress(base64.b64decode(p["d"])), np.uint8))[: p["w"] * p["h"]].reshape(p["h"], p["w"]).copy(); bits, fb, C = un(P), un(Q), P["c"]
for (s, g0), G in zip(SLOTS, GS):
    b = Polygon(g0).bounds; k = (X2 > b[0]) & (X2 < b[2]) & (Y2 > b[1]) & (Y2 < b[3]); x, y_, t_ = X2[k] + s[0], Y2[k] + s[1], T2[k]; k = contains_xy(G, x, y_) & ~contains_xy(hard, x, y_); X, Y, T = np.append(X, x[k]), np.append(Y, y_[k]), np.append(T, t_[k]); added += int(k.sum())
    c, r = np.meshgrid(np.arange(int((G.bounds[0] - P["x"]) / C), int((G.bounds[2] - P["x"]) / C) + 1), np.arange(int((G.bounds[1] - P["y"]) / C), int((G.bounds[3] - P["y"]) / C) + 1)); x, y_ = P["x"] + (c + 0.5) * C, P["y"] + (r + 0.5) * C; k = contains_xy(G, x, y_)
    bits[r[k], c[k]] = fb[((y_[k] - s[1] - Q["y"]) / Q["c"]).astype(int), ((x[k] - s[0] - Q["x"]) / Q["c"]).astype(int)]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from layout import CUTS                    # out in the country the photo's got pale fields and dirt in it, and next to a road the game thinks that's a parking lot
town = unary_union([box(b[0] + o[0], b[1] + o[1], b[2] + o[0], b[3] + o[1]) for b, o in CUTS.values()] + GS + [there.buffer(25)])
field = unary_union([LineString(pairs(r["p"])).buffer(95) for r in R if r.get("x") == "college" and r["c"] < 7]).difference(town); prepare(field)
c, r = np.meshgrid(np.arange(int((-4600 - P["x"]) / C), int((200 - P["x"]) / C)), np.arange(int((1000 - P["y"]) / C), int((1450 - P["y"]) / C))); k = contains_xy(field, P["x"] + (c + 0.5) * C, P["y"] + (r + 0.5) * C); print("fields that aren't parking lots", int(bits[r[k], c[k]].sum())); bits[r[k], c[k]] = 0
P["d"] = base64.b64encode(zlib.compress(np.packbits(bits.reshape(-1)).tobytes(), 9)).decode(); print("trees", int(out.sum()), "out,", added, "in")
ci, cj = np.floor(X / CH).astype(int), np.floor(Y / CH).astype(int); lst, buf, prev = [], bytearray(), None
for i in np.lexsort((cj, ci)):
    key = f"{ci[i]},{cj[i]}"
    if key != prev: lst.append([key, 0]); prev = key
    lst[-1][1] += 1; buf += bytes((min(255, int((X[i] / CH - ci[i]) * 256)), min(255, int((Y[i] / CH - cj[i]) * 256)), int(T[i])))
RL["trees"] = {"i": lst, "d": base64.b64encode(zlib.compress(bytes(buf), 9)).decode()}; json.dump(RL, open(f"{WEB}/real.json", "w"), separators=(",", ":"))
