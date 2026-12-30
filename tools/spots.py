"""moves two things on the map to where the real ones are. the school district's office was down on 11th, made up. the real one's off i-10 by longfellow, on the
west side, so its building, lot and driveway go there. and the diner on downleaux by calder comes off, because web/awful.js builds an awful house on that spot.
and the leftover south major up in the northwest corner gets its own name. it's from the country south of town, and it sat north of north major. ryan picked the name.
and the road along the west side of the map is keith road, and college west of major is highway 90, like for real.
the gravel lot the far left had out on felon turns back into grass. everything else that moved (the far left, poor decisions, tempted'ish) is only code, no map tool.
run it on web/map.json after downleaux.py, then ties.py and squeeze.py: python3 tools/spots.py. running it twice changes nothing. meters, x east, y south."""
import base64, json, math, os, sys, zlib

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web/map.json")
m = json.load(open(F)); R, B, A = m["roads"], m["buildings"], m["areas"]
pts = lambda p: list(zip(p[::2], p[1::2])); flat = lambda l: [round(v, 1) + 0.0 for q in l for v in q]
OLD, NEW = (-1008, 1240), (-1488, -279)      # NEW is HOMES.AT.district in web/homes.js
def block(q): x, y = q; return flat([(x - 13, y - 22), (x + 13, y - 22), (x + 13, y + 22), (x - 13, y + 22)])
mid = lambda b: (sum(b["p"][::2]) / len(b["p"]) * 2, sum(b["p"][1::2]) / len(b["p"]) * 2)
o = [b for b in B if math.dist(mid(b), OLD) < 1]
if not o: sys.exit("already moved")

# the old one. 11th keeps its corners, there's just nothing on them
B.remove(o[0]); A.remove(next(a for a in A if a["k"] == "lot" and a["p"][:2] == [-1050, 1216])); R.remove(next(r for r in R if r["p"][:4] == [-975, 1274, -1058, 1274]))
# the new one. the driveway comes in off the street on the south side, goes around the back and out to longfellow
B.append({**o[0], "p": block(NEW)}); A.append({"k": "lot", "p": [-1535.5, -303, -1504, -303, -1504, -255, -1535.5, -255], "own": 1})
def corner(q):                            # roads only connect where they share a corner, so the street gets one at the closest spot
    best = None
    for r in R:
        if r["c"] > 7: continue
        for i, (a, b) in enumerate(zip(pts(r["p"]), pts(r["p"])[1:])):
            L = math.dist(a, b) ** 2 or 1; t = max(0, min(1, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / L)); c = (round(a[0] + (b[0] - a[0]) * t, 1), round(a[1] + (b[1] - a[1]) * t, 1)); d = math.dist(q, c)
            if best is None or d < best[0]: best = (d, r, i, c)
    d, r, i, c = best; assert d < 3, q
    if c not in pts(r["p"]): r["p"][2 * i + 2:2 * i + 2] = c
    return c
R.append({"c": 7, "w": 6, "k": 14408406, "x": "place", "p": flat([corner((-1538.5, -240.4)), (-1538.5, -300), (-1536.5, -305), (-1532, -307), corner((-1450.6, -307))])})
# the diner
d = next(b for b in B if b.get("n") == "Waffle House" and math.dist(b["p"][:2], (-2162.9, 707)) < 1); B.remove(d)
P = [p for p in m["pois"] if p.get("n") == "Waffle House" and math.dist((p["x"], p["y"]), (-2177.3, 714.3)) < 5]; assert len(P) == 1; m["pois"].remove(P[0])
# not the major you're thinking of
N = m["names"]; N.append("Not That Major Drive"); l = [r for r in R if N[r.get("n", 0)] == "South Major Drive" and max(r["p"][1::2]) < -650]; assert len(l) == 9, len(l)
for r in l: r["n"] = len(N) - 1
# the road along the west edge is keith road for real, and college west of major is highway 90. ryan's names for them are in web/names.js
N[N.index("Edge of Town Road")] = "Keith Road"; N.append("Highway 90"); L = (-3007.2, 1261.7)      # the light where major comes down to college
c = next(r for r in R if N[r.get("n", 0)] == "College Street" and L in pts(r["p"])[1:-1]); p = pts(c["p"]); i = p.index(L); west = {**c, "p": flat(p[:i + 1]), "n": len(N) - 1}; c["p"] = flat(p[i:]); R.insert(R.index(c), west); assert p[0][0] < p[-1][0]
for r in R:
    if r["n" if "n" in r else "c"] == c["n"] and r["c"] == 2 and "n" in r and max(r["p"][::2]) < L[0]: r["n"] = len(N) - 1
# the old gravel. it's not on map.json, it's in the picture of what's paved, a bit for every 3 meters
G = os.path.join(os.path.dirname(F), "real.json"); real = json.load(open(G)); V = real["pave"]; bits = bytearray(zlib.decompress(base64.b64decode(V["d"]))); k = 0
for j in range((352 - V["y"]) // V["c"], (399 - V["y"]) // V["c"]):
    for i in range((-3734 - V["x"]) // V["c"], (-3660 - V["x"]) // V["c"]): n = j * V["w"] + i; k += bits[n >> 3] >> (7 - (n & 7)) & 1; bits[n >> 3] &= ~(128 >> (n & 7)) & 255
assert k; V["d"] = base64.b64encode(zlib.compress(bytes(bits), 9)).decode(); json.dump(real, open(G, "w"), separators=(",", ":")); print("gravel out:", k, "squares")
json.dump(m, open(F, "w"), separators=(",", ":"), ensure_ascii=False); print("moved")
