"""puts in the corner of 11th and i-10: famished hamish's, the bar and grill, and the whispering overpass apartments behind it.
hamish gets the spot of the plain store that was on the corner. the apartments get the field south of there, and the store and the little
loop road in front of that field go away. run it on web/map.json after brutus.py: python3 tools/eleventh.py
what it all looks like is in web/eleventh.js. running it twice changes nothing. meters, x east, y south."""
import json, os, sys

F = os.path.join(os.path.dirname(__file__), "../web/map.json")
m = json.load(open(F)); R = m["roads"]; N = m["names"]; B = m["buildings"]
if any(b.get("lm") == "overpass a" for b in B): sys.exit("already done")
pairs = lambda p: list(zip(p[::2], p[1::2]))
flat = lambda l: [float(v) for q in l for v in q]
box = lambda x0, y0, x1, y1: flat([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
road = lambda n, *q: next(r for r in R if (N[r["n"]] if "n" in r else None) == n and all(v in pairs(r["p"]) for v in q))
def corner(r, a, b, q):                   # a new corner on a road, between two it already has
    p = pairs(r["p"]); i = p.index(a); assert p[i + 1] == b, (a, b); p.insert(i + 1, q); r["p"] = flat(p)
def out(x, y):
    b = [b for b in B if min(b["p"][::2]) < x < max(b["p"][::2]) and min(b["p"][1::2]) < y < max(b["p"][1::2])]; assert len(b) == 1, (x, y); B.remove(b[0])

out(-995, -485); out(-987, -375)          # the two stores
R.remove(road(None, (-1000.5, -406.1), (-991.6, -318.6)))      # the loop
g = road("Gladys Avenue", (-957.0, -337.7), (-991.6, -318.6)); p = pairs(g["p"]); g["p"] = flat(p[: p.index((-957.0, -337.7)) + 1])      # gladys only went to the loop. now it stops at 11th

n11 = road("North 11th Street", (-957.1, -444.5), (-957.0, -318.0)); la = road("Louisiana Avenue", (-1074.1, -405.1), (-1000.5, -406.1))
corner(n11, (-957.4, -523.8), (-957.1, -444.5), (-957.2, -460.0)); corner(n11, (-957.0, -318.0), (-955.9, -265.0), (-956.4, -290.0))
corner(la, (-1074.1, -405.1), (-1000.5, -406.1), (-1008.0, -406.0)); corner(la, (-1074.1, -405.1), (-1008.0, -406.0), (-1023.0, -405.8))
drive = lambda *l: R.append({"c": 7, "w": 5.4, "k": 14408406, "x": "place", "p": flat(l)})
drive((-957.2, -460.0), (-1004.0, -460.0), (-1008.0, -456.0), (-1008.0, -406.0))
drive((-956.4, -290.0), (-1019.0, -290.0), (-1023.0, -294.0), (-1023.0, -350.0), (-1023.0, -405.8))

build = lambda lm, h, t, *q: B.append({"p": box(*q), "h": h, "t": t, "lm": lm})
build("famished hamish's", 4.2, 1, -1006, -492, -980, -474)
build("overpass a", 6.1, 5, -1010, -388, -973, -378); build("overpass b", 6.1, 5, -1013, -372, -1003, -319); build("overpass c", 6.1, 5, -1010, -313, -973, -303)
build("overpass office", 3.2, 1, -980, -331, -971, -322)
area = lambda k, *q, **o: m["areas"].append({"k": k, "p": box(*q), "own": 1, **o})
area("lot", -1004, -470, -967, -450, bare=1); area("gravel", -1012, -500, -967, -470)
area("lot", -1020.2, -396, -1014, -293, bare=1); area("lot", -1012, -298.6, -973, -292.8, bare=1); area("lot", -1012, -287.2, -973, -281.4, bare=1)
m["areas"].append({"k": "clear", "p": box(-1030, -404, -962, -270)}); m["areas"].append({"k": "clear", "p": box(-1012, -504, -962, -448)})
m["pois"].append({"x": -993.0, "y": -483.0, "as": "famished hamish's", "k": "amenity:bar"})
json.dump(m, open(F, "w"), separators=(",", ":")); print("11th and i-10: in")
