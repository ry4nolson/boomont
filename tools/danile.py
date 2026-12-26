"""puts walden on the map, and the DaNile delivery station on it. the road, the lot, the driveways and the footprint.
the real walden runs off washington by i-10, and there wasn't any of it on our map. ours starts on a corner washyursister already has, goes down
the empty country between gator dance co and the interstate, and ends on the loop's feeder. the spot is ours, not the real one.
what stands on it is web/danile.js. run it on web/map.json last, after loop.py, calder.py and the towns: python3 tools/danile.py
meters, x east, y south. running it twice changes nothing."""
import json, os, sys

F = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "../web/map.json")
m = json.load(open(F)); R = m["roads"]; N = m["names"]
if any(b.get("lm") == "DaNile" for b in m["buildings"]): sys.exit("already done")
r1 = lambda v: round(v * 10) / 10 + 0.0
flat = lambda l: [r1(v) for q in l for v in q]
box = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def road(c, w, line, **k): R.append({"c": c, "w": w, "k": 14408406, "x": "place", **k, "p": flat(line)})
def area(k, line, **o): m["areas"].append({"k": k, "p": flat(line), **o})
def has(q, n): return any(r.get("n") is not None and N[r["n"]] == n and q in zip(r["p"][::2], r["p"][1::2]) for r in R)

# ---------------------------------------------------------------- walden. both ends are corners those roads already have
TOP, END = (-1727.1, 1396.7), (-1822.2, 2288.0)
assert has(TOP, "Washington Boulevard"), "washyursister moved"
assert has(END, "Loop 409 feeder"), "the loop's feeder moved"
IN, TRUCKS = (-1724.0, 1590.0), (-1724.0, 1716.0)
if "Walden Road" not in N: N.append("Walden Road")      # the name's been in there since the big map, with no road to go with it
road(6, 8, [TOP, (-1725.5, 1430), (-1724.4, 1480), (-1724, 1535), IN, (-1724, 1650), TRUCKS, (-1725, 1770), (-1729, 1825), (-1737.5, 1880), (-1750, 1935), (-1764.5, 1990), (-1779, 2045), (-1793, 2100), (-1805, 2155), (-1814, 2205), (-1820, 2250), END], n=N.index("Walden Road"))

# ---------------------------------------------------------------- the lot. one way in for people, one for trucks
road(7, 7, [IN, (-1700, 1590), (-1671, 1590), (-1664, 1597), (-1664, 1650), (-1664, 1709), (-1671, 1716)])
road(7, 7, [TRUCKS, (-1700, 1716), (-1671, 1716), (-1620, 1716), (-1575, 1716)])
area("pad", [(-1698, 1548), (-1638, 1548), (-1638, 1692), (-1566, 1692), (-1566, 1740), (-1698, 1740)], own=1)
area("clear", box(-1740, 1540, -1555, 1750))
m["buildings"].append({"p": flat(box(-1640, 1560, -1574, 1692)), "h": 11, "t": 2, "lm": "DaNile"})
m["pois"].append({"x": -1607.0, "y": 1626.0, "as": "DaNile", "k": "building:warehouse"})
json.dump(m, open(F, "w"), separators=(",", ":"))
print("DaNile: in")
