"""the stupid light at 11th and washington. the two streets that run beside the tracks, and the second red light on each side of them.
in real life it's a line that cuts the corner at 45 degrees, so it goes over washington and then over 11th, and there's a light before the tracks and another
one after. ours is pulled in closer to the corner, so it only takes a few cars at the red light to have somebody parked on the rails.
the track itself is SPUR in web/trains.js, and what the gates do to people is web/stupid.js.
run it on web/map.json last: python3 tools/stupid.py
meters, x east, y south. running it twice changes nothing."""
import json, os, sys

F = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "../web/map.json")
m = json.load(open(F)); R = m["roads"]; N = m["names"]
if "Westport Drive" in N: sys.exit("already done")
WASH, ELEV, COLL = "Washington Boulevard", "South 11th Street", "College Street"
CORNER = (-975, 1367.3)

def corner(name, x, y):
    """a corner on that street at x or y (the other one's None), a new one if there isn't one yet"""
    for r in R:
        if N[r["n"]] != name if r.get("n") is not None else True: continue
        p = r["p"]
        for i in range(0, len(p) - 2, 2):
            a, b, c, d = p[i:i + 4]; k = (x - a) / (c - a) if x is not None and a != c else (y - b) / (d - b) if y is not None and b != d else -1
            if not 0 <= k <= 1: continue
            q = (round(a + (c - a) * k, 1), round(b + (d - b) * k, 1))
            if x is not None and abs(q[1] - 1280) > 120 or y is not None and abs(q[0] + 975) > 5: continue
            if q not in ((a, b), (c, d)): p[i + 2:i + 2] = q
            return q
    sys.exit(f"{name} moved")

def road(name, w, line, **more):
    if name not in N: N.append(name)
    R.append({"c": 6, "w": w, "n": N.index(name), "k": 14408406, "x": "place", "p": [round(v * 10) / 10 for q in line for v in q], **more})

W, E = corner(WASH, -1051.1, None), corner(ELEV, None, 1294)      # westport, on the northwest side. one way, because people turning onto it off washington got stuck nose to nose and nobody made it to the rails
road("Westport Drive", 7, [E, (-986, 1304), (-997, 1316.5), (-1018, 1339.5), (-1041, 1363.5), W], o=1)
A, B = corner(ELEV, None, 1344), corner(COLL, -858, None)         # delta, on the other side, up to college
road("Delta Street", 7, [A, (-962, 1331), (-940, 1305.5), (-916, 1274), (-893, 1243), (-872, 1212), B])

# the first light on each street. vs is the corner it's never green at the same time as. that's what makes it stupid
i = next(c for x, y, c in m["signals"] if (x, y) == CORNER)
for x, y in (W, E):
    m["signals"].append([x, y, len(m["ctrls"])]); m["ctrls"].append({"x": x, "y": y, "a": m["ctrls"][i]["a"], "vs": i})
m["stops"] += [list(A), list(B)]
json.dump(m, open(F, "w"), separators=(",", ":"))
print("the stupid light: in", W, E, A, B)
