"""puts in big brutus, the pizza place in the corner of the strip dudd's and dr. lockedup are in. it gets the store that was left in the
middle, and a hole in the front of it big enough to drive into. run it on web/map.json after lockedup.py: python3 tools/brutus.py
what it looks like is in web/brutus.js. running it twice changes nothing. meters, x east, y south."""
import json, math, os

F = os.path.join(os.path.dirname(__file__), "../web/map.json")
HOLE = [11.2, 15.0, 5.0]      # where it starts and stops, in meters along the front from the east end, and how far in it goes. same as HOLE in brutus.js
m = json.load(open(F))
b = next((b for b in m["buildings"] if b.get("lm") == "dudds strip"), None)
assert b, "dudds.py hasn't run"
if len(b["p"]) == 14:
    ax, ay, bx, by = b["p"][-4:]; assert [ax, ay, bx, by] == [-2466.9, 389.6, -2489.2, 390.0], "the strip moved"
    L = math.hypot(bx - ax, by - ay); ux, uy = (bx - ax) / L, (by - ay) / L
    at = lambda u, d: [round(ax + ux * u - uy * d, 2), round(ay + uy * u + ux * d, 2)]      # d is how far in
    a, c, deep = HOLE; b["p"][-2:-2] = at(a, 0) + at(a, deep) + at(c, deep) + at(c, 0)
json.dump(m, open(F, "w"), separators=(",", ":")); print("big brutus: in")
