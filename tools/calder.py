"""makes calder skinny. one lane each way, no curb, no sidewalk, grass right up to the pavement. the piece by the light stays wide, and the
curb ends right after it, like the real one. it also says which buildings get redone by hand. run it on web/map.json after eleventh.py:
python3 tools/calder.py
the trees, brush and fences along it are in web/calder.js. running it twice changes nothing. meters, x east, y south."""
import json, math, os, sys

F = os.path.join(os.path.dirname(__file__), "../web/map.json")
m = json.load(open(F)); R = m["roads"]; N = m["names"]; B = m["buildings"]
if any("back" in r for r in R): sys.exit("already done")
pairs = lambda p: list(zip(p[::2], p[1::2])); name = lambda r: N[r["n"]] if "n" in r else ""
# where it changes, from the east end to the west end
STOPS = [(-1550.0, 257.0), (-1680.0, 234.4), (-2161.4, 587.8), (-2206.2, 617.2), (-2225.5, 629.3), (-2294.3, 675.3), (-2425.8, 748.1), (-2430.0, 587.4), (-2445.3, 586.2), (-2672.6, 511.0), (-2688.6, 507.8)]
WIDE = {(-2161.4, 587.8), (-2206.2, 617.2), (-2225.5, 629.3)}      # these three pieces are at the light
d = 0.0
for a, b in zip(STOPS, STOPS[1:]):
    same = [r for r in R if r["c"] == 4 and name(r) in ("Calder Avenue", "Liberty Avenue") and {pairs(r["p"])[0], pairs(r["p"])[-1]} == {a, b}]; same.sort(key=name); assert same and name(same[0]) == "Calder Avenue", (a, b); q = pairs(same[0]["p"]); e = d + sum(math.dist(*s) for s in zip(q, q[1:]))
    if a not in WIDE:
        for r in same:                     # the east end's in there twice, once as liberty, right on top of each other. the wider one gets the paint
            r["w"] = 6.8 if r is same[0] else 6.6; r["s"] = 0; r["k"] = 0x9A8C7E; r["back"] = [round(v, 1) for v in ((d, e) if pairs(r["p"])[0] == a else (e, d))]      # how far down calder each end is
    d = e
def fix(x, y, lm, **k):
    b = [b for b in B if min(b["p"][::2]) < x < max(b["p"][::2]) and min(b["p"][1::2]) < y < max(b["p"][1::2])]; assert len(b) == 1, (x, y); b[0].update(lm=lm, **k)
fix(-1944, 369, "calder shops", h=3.9); fix(-1971, 399, "calder shops", h=3.9); fix(-2599, 501, "calder shops", h=3.7)      # the low brick ones with the shingles
fix(-1774, 300, "calder porches", h=6.1)
B.append({"p": [-1825.0, -673.0, -1811.0, -673.0, -1811.0, -661.0, -1825.0, -661.0], "h": 3.1, "t": 0, "lm": "tan house"})      # not on calder. it goes next to the science fair
json.dump(m, open(F, "w"), separators=(",", ":"), ensure_ascii=False)
print("calder's", round(d), "meters")
