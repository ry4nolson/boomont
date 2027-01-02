"""the second HELL, on the corner of college dropout and 11th hour. ryan: "irl there is an heb on college and 11th." it's on the northeast corner like the real one,
with the parking on the college side. the small city had nothing there but grass, and there's only room between the tracks and the street, so it's smaller than the real one.
what it looks like is HELL in web/landmarks.js. run it on web/map.json after everything else, then ties.py and squeeze.py: python3 tools/hell2.py
running it twice changes nothing. meters, x east, y south."""
import json, os, sys

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web/map.json")
m = json.load(open(F)); R, N = m["roads"], m["names"]; pts = lambda p: list(zip(p[::2], p[1::2])); flat = lambda l: [float(v) for q in l for v in q]
if any(b.get("n") == "H-E-B" for b in m["buildings"]): sys.exit("already there")
def corner(name, q):                      # roads only connect where they share a corner, so 11th gets one where the driveway comes out
    for r in R:
        if "n" not in r or N[r["n"]] != name: continue
        p = pts(r["p"])
        if q in p: return q
        for i, (a, b) in enumerate(zip(p, p[1:])):
            if a[0] == b[0] == q[0] and min(a[1], b[1]) < q[1] < max(a[1], b[1]): r["p"][2 * i + 2:2 * i + 2] = q; return q
    sys.exit(f"{name} moved")
# in off 11th, past the front doors, out to college. both far enough from the light and the tracks
R.append({"c": 7, "w": 6, "k": 14408406, "x": "place", "p": flat([corner("South 11th Street", (-975.0, 1145.5)), (-918, 1145.5), (-914.2, 1147), (-912.6, 1151), corner("College Street", (-912.6, 1190.0))])})
# the front's in pieces so each way in has its own wall: glass, the mouth, glass, the other doors
m["buildings"].append({"p": flat([(-880, 1135.5), (-902, 1135.5), (-902, 1134), (-924, 1134), (-924, 1135.5), (-942, 1135.5), (-942, 1134), (-959, 1134), (-959, 1107), (-880, 1107)]), "h": 7.7, "t": 1, "n": "H-E-B", "c": 16777215})
m["pois"].append({"x": -933.0, "y": 1128.0, "n": "H-E-B", "k": "shop:supermarket"})      # this is where the sign gets its name
# parking toward the street. by the doors and around the side it's only concrete, so nobody parks in front of the mouth
m["areas"].append({"k": "lot", "own": 1, "p": flat([(-965, 1148.5), (-864.5, 1148.5), (-891, 1180.5), (-965, 1180.5)])})
m["areas"].append({"k": "pad", "own": 1, "p": flat([(-965, 1133.5), (-880, 1133.5), (-880, 1106), (-862, 1106), (-862, 1145.5), (-864.5, 1148.5), (-965, 1148.5)])})
json.dump(m, open(F, "w"), separators=(",", ":"), ensure_ascii=False); print("HELL number two: in")
