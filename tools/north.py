"""takes 11th hour under i-10 and up to fine print, and puts what's north of the interstate north of the interstate: the whispering overpass
apartments, famished hamish's and the tornado's spot, in that order going up. the streets, buildings, trees and photo between them are the real
ones from up there, cut out of the full size map and slid over by SHIFT, so the order's right and it isn't one road in a field.
11th bends off to the northwest in real life. eastex is in the way here, so ours goes straight up instead.
the corner south of i-10 where hamish's and the apartments used to be gets its old stores back.
python3 tools/north.py FULL PACKS   FULL has the full size map.json and real.json (full-size-city.tar.gz, in web/), PACKS has its photo squares (p/).
run it on web/map.json last, after stack.py. what the places look like is in web/eleventh.js and web/tornado.js, and
if you change HOME or BAR here the numbers in eleventh.js have to move with them. running it twice changes nothing. needs numpy, scipy, pillow and shapely. meters, x east, y south."""
import base64, json, math, os, sys, zlib
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter
from shapely import contains_xy, prepare
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web"); FULL, PACKS = sys.argv[1:3]
m = json.load(open(f"{WEB}/map.json")); R = m["roads"]; N = m["names"]; B = m["buildings"]
if any(r.get("x") == "north" for r in R): sys.exit("already done")
fm = json.load(open(f"{FULL}/map.json")); FN = fm["names"]
SHIFT = (1767.0, 540.5)                   # full size map to here. lands on a whole photo pixel both ways
HOME, BAR = (0.0, -365.0), (67.0, -492.0)      # how far the apartments and the bar move. the numbers in eleventh.js already have it in them
r1 = lambda v: round(v * 10) / 10 + 0.0
pairs = lambda p: list(zip(p[::2], p[1::2])); flat = lambda l: [r1(v) for q in l for v in q]
slide = lambda p, d: [r1(v + d[i % 2]) for i, v in enumerate(p)]
def name(r): return N[r["n"]] if "n" in r else None
def num(n):
    if n not in N: N.append(n)
    return N.index(n)
def find(n, *q): return next(r for r in R if name(r) == n and all(v in pairs(r["p"]) for v in q))
def corner(q, only=None):                 # everything that runs through q gets a corner there. roads only connect where they share one
    n = 0
    for r in R:
        if r["c"] in (0, 1, 5) or r["c"] > 7 or (only and not only(r)): continue
        p = pairs(r["p"])
        if q in p: n += 1; continue
        for i, (a, b) in enumerate(zip(p, p[1:])):
            if LineString([a, b]).distance(Point(q)) < 0.3: p.insert(i + 1, q); r["p"] = flat(p); n += 1; break
    return n
def road(c, w, line, **k): R.append({"c": c, "w": w, "k": 14408406, "x": "north", **k, "p": flat(line)})

# ---------------------------------------------------------------- the old corner goes back to how it was before eleventh.py
FEEDER = "Interstate Highway 10 East"
drives = [r for r in R if r.get("x") == "place" and r["c"] == 7 and pairs(r["p"])[0] in ((-957.2, -460.0), (-956.4, -290.0))]; assert len(drives) == 2
for r in drives: R.remove(r)
la = find("Louisiana Avenue", (-1074.1, -405.1), (-1000.5, -406.1)); la["p"] = flat([q for q in pairs(la["p"]) if q not in ((-1008.0, -406.0), (-1023.0, -405.8))])
g = find("Gladys Avenue", (-957.0, -337.7)); p = pairs(g["p"]); assert p[-1] == (-957.0, -337.7); g["p"] = flat(p + [(-970.8, -330.1), (-991.6, -318.6)])
R.append({"c": 7, "w": 4.5, "k": 14606042, "p": [-1000.5, -406.1, -1000.1, -394.9, -1005.3, -387.3, -1003.7, -322.0, -1002.0, -318.5, -991.6, -318.6]})
moved = [b for b in B if b.get("lm") in ("famished hamish's", "overpass a", "overpass b", "overpass c", "overpass office")]; assert len(moved) == 5
for b in moved: b["p"] = slide(b["p"], BAR if b["lm"].startswith("famished") else HOME)
B += [{"p": [-993.2, -389.3, -980.3, -389.2, -980.6, -357.5, -993.5, -357.6], "h": 5.0, "t": 1, "c": 10720656},
      {"p": [-1010.9, -480.1, -1010.9, -493.6, -979.8, -493.9, -979.5, -453.9, -1007.1, -453.6, -1007.2, -480.2], "h": 5.0, "t": 1, "c": 16777215}]
n = 0
for a in m["areas"]:
    x, y = a["p"][:2]
    if -1031 < x < -960 and -505 < y < -269 and a["k"] in ("lot", "gravel", "clear"): a["p"] = slide(a["p"], BAR if y < -447 else HOME); n += 1
assert n == 7, n
for q in m["pois"]:
    if q.get("as") == "famished hamish's": q["x"] += BAR[0]; q["y"] += BAR[1]

# ---------------------------------------------------------------- what the cut left up there: a couple of lots and the end of isla, hanging off the feeder
def old(r): return r["c"] in (6, 7) and all(-1180 < x < -879 and -731 < y < -624 for x, y in pairs(r["p"]))
gone = [r for r in R if old(r)]; assert 15 < len(gone) < 30, len(gone)
for r in gone: R.remove(r)
for b in [b for b in B if -1100 < b["p"][0] < -885 and -735 < b["p"][1] < -630 and "lm" not in b]: B.remove(b); print("  gone:", b["p"][:2])

# ---------------------------------------------------------------- 11th
def real(i, n):                           # one road off the full size map, slid over
    r = fm["roads"][i]; assert (FN[r["n"]] if "n" in r else None) == n, (i, n); return pairs(slide(r["p"], SHIFT))
TOP = (-998.0, -1379.4); S, F = (-957.4, -523.8), (-957.0, -625.8)      # fine print, and the two feeders
line = [S, (-957.2, -560.0), (-957.1, -595.0), F, (-956.9, -655.0)] + [q for q in real(7543, "North 11th Street")[::-1] if q[1] < -674] + [q for q in real(6029, "North 11th Street")[::-1] if -1116 < q[1] < -837]
line += [(-997.0, -1150.0), (-998.0, -1190.0), (-998.0, -1255.0), (-998.0, -1320.0), TOP]
for q in (F, TOP): assert corner(q, lambda r: name(r) in (FEEDER, "Frint Road")) == 1, q
eleven = num("North 11th Street"); road(3, 13.6, line, n=eleven)

# ---------------------------------------------------------------- the side streets, south to north. the real ones, with the ends tied to something
def onto(a, b, what):                     # where the line from a through b runs into a road, with a corner put there
    ray = LineString([b, (b[0] + (b[0] - a[0]) * 60, b[1] + (b[1] - a[1]) * 60)]); hit = []
    for r in R:
        if name(r) not in what: continue
        x = ray.intersection(LineString(pairs(r["p"])))
        for q in getattr(x, "geoms", [x]):
            if q.geom_type == "Point": hit.append((Point(b).distance(q), (r1(q.x), r1(q.y))))
    q = min(hit)[1]; assert corner(q, lambda r: name(r) in what) >= 1; return q
def street(line, nm, w=7.5, c=6, **k): road(c, w, line, **({"n": num(nm)} if nm else {}), **k)
at = lambda y: next(((r1(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])), y) for a, b in zip(line, line[1:]) if a[1] >= y > b[1]))      # 11th at this y
OCONE = -770.8; HALF = at(OCONE); WEST = (FEEDER, "Eastex Freeway Frontage Road")
sweet = real(5732, "Sweetgum Lane")[::-1]; tee = (-876.5, -720.1); assert tee in sweet
street(sweet, "Sweetgum Lane"); street([(-879.1, -671.6), (-878.0, -700.0), tee], None, 8)      # mlk's last piece used to turn into isla. now it gets to sweetgum too
line_o = [HALF, (-1023.0, OCONE), (-1060.0, OCONE), (-1128.2, OCONE)]; street(line_o + [onto(line_o[-2], line_o[-1], WEST)], "West Ocone Street")
t13 = real(5796, "North 13th Street"); up = (-1128.6, -669.8); assert corner(up) >= 1; street([up, (-1128.4, -720.0), (-1128.2, OCONE)] + t13[3:], None, 7)
toc = real(5540, "Toccoa Road")[::-1]; toc = [q for q in toc if q[0] > -1131]; street(toc + [onto(toc[-2], toc[-1], WEST)], "Toccoa Road")
sq = real(5690, "Spindletop Square"); sq = [q for q in sq if q[0] > -1070]; street(sq + [onto(sq[0], sq[-1], WEST)], "Spindletop Square")
hoo = real(5229, "Hoover Street"); street(hoo, "Hoover Street"); ten = real(5744, "North 10th Street"); street([(-497.3, -725.0)] + ten[1:], "North 10th Street")
E10, E9 = (-760.0, -1200.0), (-642.0, -1200.0); street([(-758.1, -1132.8), E10], "North 10th Street"); street([(-640.9, -1136.1), E9], "North 9th Street"); street([E10, (-701.0, -1200.0), E9], None)
for q in (sweet[0], sq[0], toc[0], hoo[-1]): assert q in line, q
# lots and drives that go somewhere on both ends
for i in (7837, 7842, 8037, 8038, 8039, 8040, 8041, 8042, 8043, 8044, 8049, 8050, 10307, 10308, 11012, 11013, 11014, 6914, 6913, 9980, 7436, 9767, 9015, 9016):
    r = fm["roads"][i]; road(7, 4.5, real(i, None), **({"o": 1} if r.get("o") else {}))
road(7, 4.5, [(-965.7, -960.4), (-996.3, -960.3)]); road(7, 4.5, [(-992.5, -893.3), (-962.2, -891.8)])      # the motel. the real one drives under its own front door, ours doesn't
road(7, 5.4, [(-956.9, -655.0), (-1019.0, -655.0), (-1023.0, -659.0), (-1023.0, -715.0), (-1023.0, OCONE)])      # the apartments, same drive as before
Y0, Y1 = -952.0, -1002.0
IN, BACK = at(Y0), at(Y1); road(7, 5.4, [IN, (-937.0, Y0), (-899.0, Y0), (-895.0, Y0 - 4), (-895.0, Y1 + 4), (-899.0, Y1), BACK])      # around hamish's
for q in (IN, BACK, HALF): assert corner(q) >= 2, q
m["areas"].append({"k": "lot", "own": 1, "bare": 1, "p": flat([(-958.0, -962.0), (-937.0, -962.0), (-937.0, -942.0), (-958.0, -942.0)])})
def light(q): m["ctrls"].append({"x": q[0], "y": q[1], "a": -1.571}); m["signals"].append([q[0], q[1], len(m["ctrls"]) - 1])
light(F); light(hoo[-1])
def stop(q): m["stops"].append(list(q))
for q in (sweet[0], toc[0], sq[0], TOP): stop(q)

# ---------------------------------------------------------------- the buildings, and the names that go with them
OWN = unary_union([box(-1030, -770, -962, -635), box(-946, -996, -888, -940), box(-1001, -1206, -940, -1144)])      # the apartments, the bar, and the tornado's lot (tornado.js builds that one itself)
way = [LineString(pairs(r["p"])).buffer(r["w"] / 2 + (4.5 if r["c"] < 6 else 2.5 if r["c"] == 6 else 0.5)) for r in R if r["c"] <= 7 and len(r["p"]) >= 4]
wedge = Polygon([(-1118, -676), (-1190, -715), (-1196, -800), (-1170, -900), (-1128, -1040), (-1095, -1125), (-988, -1135), (-930, -1240), (-625, -1240), (-600, -1190), (-625, -1010), (-500, -735), (-795, -738), (-872, -716), (-880, -640), (-1010, -642)])
ways = unary_union([w for w in way if w.intersects(wedge)]); wet = unary_union([LineString(pairs(r["p"])).buffer(r["w"] / 2 + 8) for r in m["rivers"] if len(r["p"]) >= 4])
there = unary_union([Polygon(pairs(b["p"])).buffer(1) for b in B if len(b["p"]) >= 6 and wedge.buffer(60).contains(Point(b["p"][:2]))]); kept = []; ghosts = []      # ghosts: roofs in the photo with no building on them
for b in fm["buildings"]:
    p = slide(b["p"], SHIFT); g = Polygon(pairs(p)).buffer(0)
    if g.contains(Point(-1088.7, -1008.5)): g = g.intersection(box(-1100, -1100, -1071, -900)); p = flat(g.exterior.coords[:-1]); b = {k: v for k, v in b.items() if k != "d"}      # the market's too close to eastex, so it loses its back room
    if g.contains(Point(-858.9, -970.7)): ghosts.append(g.buffer(5)); continue      # hamish's is where this one goes
    if wedge.contains(g) and g.area > 700 and (g.intersects(ways) or g.intersects(OWN)): print("  no room:", [round(v) for v in g.bounds], round(g.intersection(ways).area))
    if not wedge.contains(g) or g.area < 12 or g.intersection(ways).area > (15 if g.area > 700 else 0) or g.intersects(OWN) or g.intersects(there) or g.intersects(wet):
        if g.area > 60 and g.intersects(wedge): ghosts.append(g.buffer(5))
        continue
    b = {**b, "p": p}; b.pop("n", None)
    if "d" in b: b["d"] = [r1(b["d"][0] + SHIFT[0]), r1(b["d"][1] + SHIFT[1]), b["d"][2]]
    B.append(b); kept.append(g)
SKIP = ("place_of_worship", "supermarket")      # the marked casket in the game is the other one, across town
for q in fm["pois"]:
    x, y = r1(q["x"] + SHIFT[0]), r1(q["y"] + SHIFT[1])
    if any(k.contains(Point(x, y)) for k in kept) and not any(s in q["k"] for s in SKIP): m["pois"].append({**q, "x": x, "y": y}); print("  place:", q["k"], x, y)
for k in ("clear",): m["areas"].append({"k": k, "own": 1, "p": flat(list(LineString(line[1:4]).buffer(9, cap_style=2).exterior.coords)[:-1])})
json.dump(m, open(f"{WEB}/map.json", "w"), separators=(",", ":"), ensure_ascii=False); print("roads", len([r for r in R if r.get("x") == "north"]), "buildings", len(kept))

# ---------------------------------------------------------------- the ground: the real photo, trees and pavement that go with those streets
RL = json.load(open(f"{WEB}/real.json")); FR = json.load(open(f"{FULL}/real.json")); S_, PXM, CH = 2048, 0.75, 250
G = wedge.intersection(box(-1300, -1135, -885, -600).union(box(-960, -1240, -400, -600))).difference(Polygon([(-990, -1112), (-960, -1112), (-940, -1240), (-990, -1240)])).difference(unary_union(ghosts)).difference(LineString([(-822, -1140), (-801, -1120), (-708, -1042), (-618, -980)]).buffer(15)).buffer(0)      # that last one's an old rail line with no rails on it
i0, i1, j0, j1 = [int((v - RL[k]) // (S_ * PXM)) for v, k in zip((G.bounds[0] - 30, G.bounds[2] + 30, G.bounds[1] - 30, G.bounds[3] + 30), "xxyy")]
offx, offy = (RL["x"] - SHIFT[0] - FR["x"]) / PXM, (RL["y"] - SHIFT[1] - FR["y"]) / PXM; assert offx % 1 == 0 and offy % 1 == 0, (offx, offy)
src = {}
def full(c, r, w, h):                     # a rectangle out of the full size photo, by pixel
    out = np.zeros((h, w, 3), np.uint8)
    for i in range(c // S_, (c + w - 1) // S_ + 1):
        for j in range(r // S_, (r + h - 1) // S_ + 1):
            if (i, j) not in src: src[i, j] = np.asarray(Image.open(f"{PACKS}/{i}_{j}.webp").convert("RGB")) if os.path.exists(f"{PACKS}/{i}_{j}.webp") else np.zeros((S_, S_, 3), np.uint8)
            a, b, d, e = max(c, i * S_), max(r, j * S_), min(c + w, (i + 1) * S_), min(r + h, (j + 1) * S_); out[b - r:e - r, a - c:d - c] = src[i, j][b - j * S_:e - j * S_, a - i * S_:d - i * S_]
    return out
far = Image.open(f"{WEB}/far.webp").convert("RGB"); rng = np.random.default_rng(11)
polys = lambda g: [q for q in getattr(g, "geoms", [g]) if q.geom_type == "Polygon"]
for i in range(i0, i1 + 1):
    for j in range(j0, j1 + 1):
        tx, ty = RL["x"] + i * S_ * PXM, RL["y"] + j * S_ * PXM; a, b, d, e = [int(v) for v in ((max(G.bounds[0] - 24, tx) - tx) / PXM, (max(G.bounds[1] - 24, ty) - ty) / PXM, (min(G.bounds[2] + 24, tx + S_ * PXM) - tx) / PXM, (min(G.bounds[3] + 24, ty + S_ * PXM) - ty) / PXM)]
        if d <= a or e <= b: continue
        assert f"{i}_{j}" in RL["packs"]; w, h = d - a, e - b; im = Image.new("L", (w, h)); dr = ImageDraw.Draw(im)
        for q in polys(G.buffer(-5)): 
            for l, v in [(q.exterior, 255)] + [(l, 0) for l in q.interiors]: dr.polygon([((x - tx) / PXM - a, (y - ty) / PXM - b) for x, y in l.coords], fill=v)
        k = np.asarray(im, np.float32) / 255; k = np.clip(gaussian_filter(k, 7) * 2 - 0.5 + gaussian_filter(rng.standard_normal(k.shape).astype(np.float32), 6) * 3 * (gaussian_filter(k, 9) > 0.03), 0, 1)[..., None] * (gaussian_filter(k, 9) > 0.03)[..., None]
        f = f"{WEB}/p/{i}_{j}.webp"; q = np.asarray(Image.open(f).convert("RGB")).astype(np.float32).copy(); q[b:e, a:d] = q[b:e, a:d] * (1 - k) + full(int(i * S_ + offx + a), int(j * S_ + offy + b), w, h) * k
        im = Image.fromarray(q.clip(0, 255).astype(np.uint8)); im.save(f, quality=66, method=5); far.paste(im.resize((S_ // 8, S_ // 8), Image.BOX), (i * S_ // 8, j * S_ // 8)); print("photo", i, j)
far.save(f"{WEB}/far.webp", quality=76, method=6)

def trees(r):
    raw = np.frombuffer(zlib.decompress(base64.b64decode(r["trees"]["d"])), np.uint8).reshape(-1, 3); X, Y, o = np.empty(len(raw)), np.empty(len(raw)), 0
    for key, n in r["trees"]["i"]:
        i, j = map(int, key.split(",")); X[o:o + n] = (i + (raw[o:o + n, 0] + 0.5) / 256) * CH; Y[o:o + n] = (j + (raw[o:o + n, 1] + 0.5) / 256) * CH; o += n
    return X, Y, raw[:, 2].copy()
prepare(G); hard = unary_union([ways] + [k.buffer(1.5) for k in kept] + [OWN]); prepare(hard)
X, Y, T = trees(RL); X2, Y2, T2 = trees(FR); X2 += SHIFT[0]; Y2 += SHIFT[1]; near = (X > -1250) & (X < -450) & (Y > -1400) & (Y < -600); out = np.zeros(len(X), bool); out[near] = contains_xy(G, X[near], Y[near]) | contains_xy(hard, X[near], Y[near])
add = (X2 > -1250) & (X2 < -450) & (Y2 > -1400) & (Y2 < -600); X2, Y2, T2 = X2[add], Y2[add], T2[add]; add = contains_xy(G, X2, Y2) & ~contains_xy(hard, X2, Y2); print("trees", int(out.sum()), "out,", int(add.sum()), "in")
X, Y, T = np.append(X[~out], X2[add]), np.append(Y[~out], Y2[add]), np.append(T[~out], T2[add])
P, Q = RL["pave"], FR["pave"]; un = lambda p: np.unpackbits(np.frombuffer(zlib.decompress(base64.b64decode(p["d"])), np.uint8))[: p["w"] * p["h"]].reshape(p["h"], p["w"]).copy()
bits, fb = un(P), un(Q); C = P["c"]; c, r = np.meshgrid(np.arange(int((G.bounds[0] - P["x"]) / C), int((G.bounds[2] - P["x"]) / C) + 1), np.arange(int((G.bounds[1] - P["y"]) / C), int((G.bounds[3] - P["y"]) / C) + 1))
x, y = P["x"] + (c + 0.5) * C, P["y"] + (r + 0.5) * C; k = contains_xy(G, x, y); bits[r[k], c[k]] = fb[((y[k] - SHIFT[1] - Q["y"]) / Q["c"]).astype(int), ((x[k] - SHIFT[0] - Q["x"]) / Q["c"]).astype(int)]; P["d"] = base64.b64encode(zlib.compress(np.packbits(bits.reshape(-1)).tobytes(), 9)).decode()
ci, cj = np.floor(X / CH).astype(int), np.floor(Y / CH).astype(int); lst, buf, prev = [], bytearray(), None
for i in np.lexsort((cj, ci)):
    key = f"{ci[i]},{cj[i]}"
    if key != prev: lst.append([key, 0]); prev = key
    lst[-1][1] += 1; buf += bytes((min(255, int((X[i] / CH - ci[i]) * 256)), min(255, int((Y[i] / CH - cj[i]) * 256)), int(T[i])))
RL["trees"] = {"i": lst, "d": base64.b64encode(zlib.compress(bytes(buf), 9)).decode()}; json.dump(RL, open(f"{WEB}/real.json", "w"), separators=(",", ":"))
