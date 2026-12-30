"""puts in the places ryan asked for that the small city didn't have a spot for: 11th street where 13th was, the high school out on phelan,
the family houses, the plantation house and the moving company. run it on web/map.json after interchange.py: python3 tools/places.py
the spots are ours, not the real ones. the buildings themselves are in web/homes.js. meters, x east, y south. running it twice changes nothing."""
import json, math, os, sys

F = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "../web/map.json")
m = json.load(open(F)); R = m["roads"]; N = m["names"]
if any(r.get("x") == "place" for r in R): sys.exit("already done")
r1 = lambda v: round(v * 10) / 10 + 0.0
pts = lambda r: list(zip(r["p"][::2], r["p"][1::2]))
name = lambda i: N[i] if i is not None else ""
def put(r, p): r["p"] = [r1(v) for q in p for v in q]
def seg(p, a, b):                         # how far from a wall to a line
    L = math.dist(a, b) ** 2 or 1; t = max(0, min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L)); return math.dist(p, (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
def hit(a, b, c, d):                      # where two lines cross
    x1, y1, x2, y2, x3, y3, x4, y4 = *a, *b, *c, *d; D = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3)
    if abs(D) < 1e-9: return None
    t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / D; u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / D
    return (r1(x1 + t * (x2 - x1)), r1(y1 + t * (y2 - y1))) if 0 <= t <= 1 and 0 <= u <= 1 else None
def corner(p, q):                         # give a line a corner here, or use the one it already has
    for v in p:
        if math.dist(v, q) < 3: return v
    i = min(range(len(p) - 1), key=lambda i: seg(q, p[i], p[i + 1])); p.insert(i + 1, q); return q
def street(n, c, w, line, like=None, over=8, **k):
    """a new road. it gets a shared corner with everything it crosses, and its ends get tied to what they touch"""
    if n is not None and n not in N: N.append(n)
    line = [tuple(map(float, q)) for q in line]; met = []
    for r in R:
        if r["c"] in (0, 1, 5) or r["c"] > 7: continue
        p = pts(r); change = False
        for i in range(len(p) - 1):
            for j in range(len(line) - 1):
                q = hit(p[i], p[i + 1], line[j], line[j + 1])
                if q: met.append((r, q))
        for v in (p[0], p[-1]):            # it stops right at the new one
            j = min(range(len(line) - 1), key=lambda j: seg(v, line[j], line[j + 1]))
            if seg(v, line[j], line[j + 1]) < 3 and all(o is not r or math.dist(q, v) > 3 for o, q in met): met.append((r, v))
    r0 = {"c": c, "w": w, **({"n": N.index(n)} if n is not None else {}), "k": like or 14408406, **k, "x": "place"}
    held = []
    for k_, (r, q) in enumerate(met):
        near = [h for h in held if math.dist(h, q) < 3]; p = pts(r); v = corner(p, near[0] if near else q); put(r, p); met[k_] = (r, v)
        if v in line: held.append(v); continue
        e = min(range(len(line)), key=lambda i: math.dist(line[i], v)); held.append(v)
        if math.dist(line[e], v) < 6 and line[e] not in held: line[e] = v
        else: line.insert(min(range(len(line) - 1), key=lambda i: seg(v, line[i], line[i + 1])) + 1, v)
    for e in (0, -1):                     # ends that stop just short, or just past
        best = min(((math.dist(line[e], v), v) for _, v in met), default=(99, 0))
        if 0 < best[0] < over:
            i = line.index(best[1]); line = line[i:] if e == 0 else line[: i + 1]
    put(r0, line); R.append(r0); return r0, [(v, r) for r, v in met if v in line]
def house(x, y, w, d, a=0, h=3.4, t=0, **k):  # a box, turned a degrees
    c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); m["buildings"].append({"p": [r1(v) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1)) for v in (x + i * w / 2 * c - j * d / 2 * s, y + i * w / 2 * s + j * d / 2 * c)], "h": h, "t": t, **k})
def area(k, *p, **o): m["areas"].append({"k": k, "p": [float(v) for v in p], "own": 1, **o})
def clear(line, d):                       # knock down what's in the way
    out = []
    for b in m["buildings"]:
        p = list(zip(b["p"][::2], b["p"][1::2])); p += [((p[i][0] + p[i - 1][0]) / 2, (p[i][1] + p[i - 1][1]) / 2) for i in range(len(p))]
        if min(seg(q, line[i], line[i + 1]) for q in p for i in range(len(line) - 1)) < d: out.append(b)
    for b in out: m["buildings"].remove(b); print("  gone:", [round(sum(b["p"][k::2]) * 2 / len(b["p"])) for k in (0, 1)], b["t"])
def light(q, a):
    m["ctrls"].append({"x": q[0], "y": q[1], "a": a}); m["signals"].append([q[0], q[1], len(m["ctrls"]) - 1])

# ---------------------------------------------------------------- 11th, from i-10 down past washington
for r in [r for r in R if name(r.get("n")) in ("North 13th Street", "South 13th Street")]: R.remove(r)
n11 = [(-960, -548), (-957, -440), (-957, -318), (-955, -225), (-955, -110), (-960, 0), (-966.1, 46.7), (-964.8, 109.2), (-963.3, 176.3), (-962, 241.2), (-968, 290), (-984, 335), (-989.6, 361.6), (-987.6, 454), (-984.7, 585.1), (-982.2, 695.6), (-979.9, 801.3)]
s11 = [(-979.9, 801.3), (-977.1, 932.6), (-975.8, 995.9), (-975, 1100), (-975, 1250), (-975, 1369), (-975, 1470)]
clear(n11 + s11, 10.2); met = []
for n, l in (("North 11th Street", n11), ("South 11th Street", s11)):
    r, x = street(n, 3, 13.6, l, over=36); met += x; print(n, len(x), "corners")
done = []
for q, r in sorted(met, key=lambda v: v[1]["c"]):
    nm = name(r.get("n")); big = r["c"] in (2, 3, 4, 5) or nm in ("North Street", "West Cedar Street")
    if big and "11th" not in nm and all(math.dist(q, v) > 60 for v in done): done.append(q); light(q, -1.571); print("  light:", nm, q)

# ---------------------------------------------------------------- the moving company, at the end of the street that isn't going anywhere
street("No Outlet Street", 6, 7.5, [(-975, 1470), (-1040, 1476), (-1118, 1478)])
house(-1150, 1508, 62, 15, 0, 6.2, 3, m="corrugated"); area("gravel", -1190, 1462, -1112, 1462, -1108, 1536, -1190, 1536)

# ---------------------------------------------------------------- the school, out where phelan runs out of town
street(None, 7, 7, [(-4000, 377), (-4000, 318), (-4010, 306), (-4150, 306), (-4160, 318), (-4160, 368)], over=12)
house(-4080, 262, 124, 30, 0, 5.2, 2, m="brick"); house(-3992, 240, 40, 40, 0, 9.5, 2, m="brick", lm="gym")
area("lot", -4148, 314, -4010, 314, -4010, 352, -4148, 352); area("turf", -4252, 128, -4196, 128, -4196, 240, -4252, 240)
# the district office, a few doors down from washington. tools/spots.py moves it to where the real one is, by i-10
house(-1008, 1240, 26, 44, 0, 5, 2, m="brick"); area("lot", -1050, 1216, -1024, 1216, -1024, 1264, -1050, 1264); street(None, 7, 6, [(-975, 1274), (-1058, 1274), (-1058, 1210), (-975, 1210)])

# ---------------------------------------------------------------- three streets for the family
def row(x, ys, side, seed, a=90, back=17.5):          # regular houses down one side
    for i, y in enumerate(ys): k = (seed * 37 + i * 53) % 7; house(x + side * (back + k * 0.4), y, 15 + k * 0.7, 10.5 + k * 0.35, a, 3.2 + k * 0.08)
street("Overgrown Lane", 6, 7.5, [(-1760, -480), (-1757, -400), (-1762, -330), (-1760, -270)], over=20)
row(-1759, (-452, -424, -340, -312), -1, 1); row(-1759, (-450, -421, -392, -364, -335, -308), 1, 2); house(-1783, -382, 13, 17, 0, 3.6, lm="mama")
street("Breaking Bend", 6, 7.5, [(-1840, -893), (-1838, -830), (-1846, -770), (-1840, -712)], over=14)
row(-1840, (-862, -834, -806), -1, 3); row(-1840, (-862, -834, -806, -778), 1, 4); house(-1842, -676, 19, 12, 0, 3, lm="methica"); house(-1812, -700, 14, 11, 62, 3.3); house(-1872, -746, 14, 11, 90, 3.3)
r = next(r for r in R if name(r.get("n")) == "Long Road"); p = pts(r); R.remove(r)      # long road stopped short. now it's long
clear([(-2318.7, 865), (-2331, 910), (-2334, 1040), (-2326, 1180), (-2318, 1300), (-2318, 1418)], 7)
street("Long Road", 6, 7.5, p + [(-2331, 910), (-2334, 1040), (-2326, 1180), (-2318, 1300), (-2318, 1418)], over=16)
row(-2331, (1066, 1096, 1126, 1156), -1, 5); row(-2329, (1066, 1095, 1190, 1220), 1, 6); house(-2290, 1142, 17, 15, 90, 6.4, lm="fortress")
for x, y, w, d in ((-2314, 1129, 0.6, 21), (-2314, 1156, 0.6, 19), (-2293, 1118.8, 42.6, 0.6), (-2293, 1165.2, 42.6, 0.6), (-2272, 1142, 0.6, 47)): house(x, y, w, d, 0, 2.9, 6, lm="wall")
house(-2314, 1143, 0.4, 7, 0, 2.7, 6, lm="gate")
# the big white columns, way back off washington
street(None, 8, 4.6, [(-2560, 1424), (-2561, 1470), (-2556, 1530), (-2560, 1566)], over=14)
street(None, 8, 4.6, [(-2560, 1566)] + [(-2560 + 14 * math.sin(i / 14 * math.tau), 1580 - 14 * math.cos(i / 14 * math.tau)) for i in range(1, 14)] + [(-2560, 1566)], over=0)
house(-2560, 1622, 26, 14, 0, 7.2, lm="plantation"); house(-2590, 1623, 34, 10, 0, 3.4, lm="wing"); 

# the road around the mall is two real lanes
for a, b in (((-1865.4, -1904.4), (-2084.4, -1401)), ((-2132.4, -2000), (-2084.4, -1401)), ((-2084.4, -1401), (-1553.8, -1608.3)), ((-1553.8, -1608.3), (-1817.4, -1898.4))):
    l = [r for r in R if r["c"] == 7 and math.dist(pts(r)[0], a) < 1 and math.dist(pts(r)[-1], b) < 1]; assert l, a; l[0]["w"] = 9
MOVE = {(-1673.1, -1593.3): (-1671.4, -1595.2), (-1670.1, -1588.6): (-1667.0, -1592.2), (-1659.8, -1580.1): (-1656.8, -1583.6), (-1618.4, -1509.5): (-1614.8, -1508.6), (-1623.3, -1504.1): (-1620.6, -1500.4)}      # off the corners of the mall
for r in R: put(r, [MOVE.get(q, q) for q in pts(r)])

# a corner on the west side that doubled back on itself in four meters. now it's a corner
for r in R:
    p = pts(r)
    if len(p) == 3 and p[1:] == [(-1958.4, 835.3), (-1959.9, 831)]: put(r, [p[0], p[2]])
# major, folsom and the cut through met in a little triangle with nobody in charge. now it's one corner with one light,
# and the cut through picks back up a block down folsom
Q, T = (-3096.9, -902.2), (-3044.7, -891.5); fol = next(r for r in R if name(r.get("n")) == "Folsom Drive" and pts(r)[0] == (-3096.6, -890)); put(fol, [Q, (-3078.6, -896.6)] + pts(fol)[4:])
cut = next(r for r in R if Q in pts(r)[1:-1] and (-3081.6, -888.7) in pts(r)); p = pts(cut); i = p.index(Q); put(cut, p[: i + 1]); R.append({**cut, "p": []}); put(R[-1], [T, (-3034, -878)] + p[i + 3:])
back = next(r for r in R if r["c"] == 7 and (-3081.6, -888.7) in pts(r)); p = pts(back); i = p.index((-3080.4, -890.5)); put(back, p[:i] + [(-3078.6, -896.6)]); R.append({**back, "p": []}); put(R[-1], p[i + 2:])      # it picks back up on the other side of major
light(Q, -1.571)

# the game draws a road a block at a time, going by the middle of each straight piece. a piece longer than a block goes missing
# when you're standing at one end, so nothing gets to be that long
for r in R:
    p = pts(r); o = [p[0]]
    for a, b in zip(p, p[1:]):
        k_ = math.ceil(math.dist(a, b) / 110); o += [(a[0] + (b[0] - a[0]) * i / k_, a[1] + (b[1] - a[1]) * i / k_) for i in range(1, k_)] + [b]
    if len(o) > len(p): put(r, o)

# the aerial photo still has the old parking lots here. nobody parks on a lawn that isn't theirs
for x0, y0, x1, y1 in ((-1830, -500, -1690, -260), (-1910, -900, -1770, -640), (-2380, 880, -2255, 1440), (-2640, 1400, -2490, 1660), (-4280, 100, -3940, 380), (-1200, 1200, -960, 1560)): m["areas"].append({"k": "clear", "p": [x0, y0, x1, y0, x1, y1, x0, y1]})
json.dump(m, open(F, "w"), separators=(",", ":")); print("buildings", len(m["buildings"]), "roads", len(R), "signals", len(m["signals"]))
