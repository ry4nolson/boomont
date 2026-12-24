"""puts gator dance co in the empty country south of washyursister. the street, the lot, the pit, the boardwalk and the footprints.
what stands on it is web/dance.js. run it on web/map.json after places.py: python3 tools/gators.py
the spot is ours, not the real one. meters, x east, y south. running it twice changes nothing."""
import json, math, os, sys

F = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "../web/map.json")
m = json.load(open(F)); R = m["roads"]; N = m["names"]
if "Tutu Much Lane" in N: sys.exit("already done")
r1 = lambda v: round(v * 10) / 10 + 0.0
flat = lambda l: [r1(v) for q in l for v in q]
oval = lambda x, y, a, b, n, t0=0: [(x + a * math.cos(t0 + i / n * math.tau), y + b * math.sin(t0 + i / n * math.tau)) for i in range(n)]
def road(c, w, line, **k): R.append({"c": c, "w": w, "k": 14408406, "x": "place", **k, "p": flat(line)})
def area(k, line): m["areas"].append({"k": k, "p": flat(line), "own": 1})

# ---------------------------------------------------------------- the street. it starts on a corner washyursister already has
START = (-1950.0, 1370.0)
on = [r for r in R if r["c"] <= 4 and START in zip(r["p"][::2], r["p"][1::2])]
assert on, "washyursister moved"
N.append("Tutu Much Lane")
road(6, 7.5, [START, (-1955, 1405), (-1958, 1440), (-1957, 1500), (-1952, 1555), (-1945, 1606), (-1941, 1650), (-1938, 1690)], n=N.index("Tutu Much Lane"))
road(7, 6.5, [(-1945, 1606), (-1928, 1608), (-1912, 1612)])
road(7, 6.5, [(-1912, 1612), (-1911, 1640), (-1911, 1668)]); road(7, 6.5, [(-1912, 1612), (-1911, 1590), (-1911, 1566)])
area("gravel", [(-1932, 1556), (-1898, 1556), (-1896, 1600), (-1889, 1604), (-1889, 1620), (-1896, 1624), (-1896, 1676), (-1932, 1676)])

# ---------------------------------------------------------------- the pit. sand all the way around, with the pond cut out of it
PX, PY = -1850, 1668
shore = [(PX + (24 + 1.6 * math.sin(3 * t + 1)) * math.cos(t), PY + (16.5 + 1.2 * math.sin(2 * t + 2)) * math.sin(t)) for t in (i / 30 * math.tau for i in range(30))]
m["water"].append({"o": [flat(shore + shore[:1])], "i": [], "k": "water"})
bank = oval(PX, PY, 29.5, 22.5, 36); area("gravel", bank + bank[:1] + shore[:1] + shore[:0:-1] + shore[:1])
kid = oval(-1814, 1638, 5, 5, 14); m["water"].append({"o": [flat(kid + kid[:1])], "i": [], "k": "water"})
# the walk in, the boardwalk over the water, and the way back around the bleachers
WALK = [(-1896, 1634), (-1880, 1635), (-1857, 1637), (-1857, 1652), (-1857, 1668), (-1857, 1684), (-1857, 1699)]
road(9, 2.6, WALK[:3]); road(9, 2.6, WALK[2:]); road(9, 2.6, [WALK[-1], (-1878, 1698), (-1893, 1692), (-1895, 1660), WALK[0]]); road(9, 2.6, [WALK[2], (-1838, 1637), (-1822, 1638)])

# two billboards on i-10, turned to face the traffic
for (x, y), a in (((-1311, 1640), 90), ((-1792, 2412), 40)):
    c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); m["buildings"].append({"p": flat([(x + i * 0.3 * c - j * 0.3 * s, y + i * 0.3 * s + j * 0.3 * c) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]), "h": 9, "t": 6, "lm": "billboard"})

# ---------------------------------------------------------------- the gator you walk into. same numbers as SPINE in dance.js: [meters from the nose, half as wide as it is there]
def spine(s, y0=1612.0, x0=-1888.0):
    x, y, a, d = x0, y0, 0.0, 0.5
    for i in range(int(s / d)): k = i * d; a = 0 if k < 40 else -0.85 * math.sin(min(1, (k - 40) / 30) * math.pi * 1.25); x += math.cos(a) * d; y += math.sin(a) * d
    return x, y, a
ROWS = [(12, 4.4), (15, 4.6), (18, 4.2), (22, 6.0), (24.5, 8.6), (33.5, 8.6), (36, 6.4), (40, 4.8), (46, 3.6), (52, 2.6), (58, 1.8), (64, 1.0), (69, 0.4)]
side = lambda k: [(x - math.sin(a) * w * k, y + math.cos(a) * w * k) for (x, y, a), w in ((spine(s), w) for s, w in ROWS)]
b = lambda line, h, lm: m["buildings"].append({"p": flat(line), "h": h, "t": 2, "lm": lm})
b(side(-1) + side(1)[::-1], 7.5, "gatorhall")
box = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
b(box(-1826, 1657.5, -1821, 1678.5), 7, "recital"); b(box(-1888, 1639, -1882, 1646), 3.2, "snackshack")
json.dump(m, open(F, "w"), separators=(",", ":"))
print("gators: in")
