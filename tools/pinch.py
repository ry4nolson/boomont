"""puts in pinchback road ("pinch-my-ass"), from calder over the tracks to washington, with the little stub of wall street off the side of it.
the small city cut it out. the buildings are the real ones, slid over to where the road is now. run it on web/map.json after gators.py:
python3 tools/pinch.py FULL/map.json, where FULL is what's in full-size-city/. running it twice changes nothing. meters, x east, y south."""
import json, math, os, sys

F = os.path.join(os.path.dirname(__file__), "../web/map.json")
m = json.load(open(F)); R = m["roads"]; N = m["names"]
if any("n" in r and N[r["n"]] == "Pinchback Road" for r in R): sys.exit("already done")
full = json.load(open(sys.argv[1]))
r1 = lambda v: round(v * 10) / 10 + 0.0
flat = lambda l: [r1(v) for q in l for v in q]
pairs = lambda p: list(zip(p[::2], p[1::2]))
def num(n):
    if n not in N: N.append(n)
    return N.index(n)
def road(c, w, line, **k): R.append({"c": c, "w": w, "k": 13948115, "x": "place", **k, "p": flat(line)})
def seg(p, a, b):                         # how far from a wall to a line
    L = math.dist(a, b) ** 2 or 1; t = max(0, min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L)); return math.dist(p, (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))

# both ends land on corners those streets already have, so they don't have to move
TOP, END, BALLS = (-2439.9, 739.4), (-2454.1, 1420.4), (-2453, 1084)
for q, n in ((TOP, "Calder Avenue"), (END, "Washington Boulevard")): assert any("n" in r and N[r["n"]] == n and q in pairs(r["p"]) for r in R), n + " moved"
LINE = [TOP, (-2446.5, 749), (-2451.5, 761), (-2454.5, 775), (-2456, 792), (-2457, 850), (-2457, 910), (-2456.5, 966), (-2455, 1025), BALLS, (-2452.6, 1145), (-2452, 1205), (-2451.4, 1280), (-2451, 1350), (-2451.6, 1385), END]
STUB = [BALLS, (-2500, 1084), (-2550, 1084)]
road(6, 7.5, LINE, n=num("Pinchback Road")); road(6, 7.5, STUB, n=num("Wall Street"))

# what's really on it, wherever there's room
DX, DY = 4646, -840
have = [(min(b["p"][::2]), min(b["p"][1::2]), max(b["p"][::2]), max(b["p"][1::2])) for b in m["buildings"]]; k = 0
for b in full["buildings"]:
    p = [(x + DX, y + DY) for x, y in pairs(b["p"])]; x0, y0, x1, y1 = min(q[0] for q in p), min(q[1] for q in p), max(q[0] for q in p), max(q[1] for q in p)
    if x0 < -2530 or x1 > -2384 or y0 < 885 or y1 > 1395: continue
    if any(x0 < a[2] + 4 and x1 > a[0] - 4 and y0 < a[3] + 4 and y1 > a[1] - 4 for a in have): continue
    if min(seg(q, a, c) for q in p for l in (LINE, STUB) for a, c in zip(l, l[1:])) < 7.5: continue
    if any(x0 - 8 < x < x1 + 8 and y0 - 8 < y < y1 + 8 for l in m["rails"] for x, y in pairs(l)): continue      # not on the tracks
    o = {**b, "p": flat(p)}
    if "d" in b: o["d"] = [r1(b["d"][0] + DX), r1(b["d"][1] + DY), b["d"][2]]
    m["buildings"].append(o); k += 1
json.dump(m, open(F, "w"), separators=(",", ":")); print("pinch-my-ass: in, with", k, "buildings")
