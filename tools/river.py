"""shrinks the big water east of downtown back down to a river. cutting the city up left a lake there that isn't real, and the towns on
the east side need the room. the bends by downtown and the port stay where they are, that part's real. the old channel and the
creek out east get woods where they were: on the photo, and real trees standing on it.
run it after eleventh.py: python3 tools/river.py. running it twice changes nothing. needs numpy, scipy, pillow and shapely. meters, x east, y south."""
import base64, io, json, os, sys, zlib
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates
from shapely import contains_xy, prepare
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web")
M = json.load(open(f"{WEB}/map.json")); R = json.load(open(f"{WEB}/real.json"))
if any(r.get("k") == "shrunk" for r in M["rivers"]): sys.exit("already done")
pairs = lambda p: list(zip(p[::2], p[1::2]))
flat = lambda l: [round(float(v), 1) for q in l for v in q]
polys = lambda g: [q for q in getattr(g, "geoms", [g]) if q.geom_type == "Polygon" and q.area > 40]
lines = lambda g: [q for q in getattr(g, "geoms", [g]) if q.geom_type == "LineString" and q.length > 5]

# down the middle of the river: x, y, how wide. north to south
RIVER = [(1455, -1300, 100), (1480, -1190, 110), (1440, -1040, 130), (1320, -880, 150), (1190, -745, 165), (1095, -640, 180), (1050, -540, 185), (1020, -440, 190),
         (950, -320, 200), (860, -210, 210), (765, -90, 220), (722, 40, 170), (724, 130, 165), (760, 230, 165), (830, 320, 165), (930, 405, 160), (1030, 465, 150),
         (1180, 508, 140), (1340, 550, 140), (1500, 595, 140), (1620, 690, 135), (1700, 830, 130), (1760, 1000, 125), (1830, 1200, 120), (1875, 1400, 115), (1895, 1800, 110),
         (1915, 2200, 110), (1935, 2600, 110), (1960, 3000, 115), (1985, 3350, 120), (2010, 3710, 130)]
# the parts of the old water that are really there: up north, the bayou, the port, along downtown, the slip by the docks
KEEP = [(331, -2900, 1700, -1200), (331, -715, 690, -100), (660, -690, 1160, -300), (560, -110, 1000, 560), (900, 745, 1760, 1110)]
WOODS = (2490, -1650, 3190, -1140)        # where the new woods get copied from


def curve(p, step=12.0):                  # catmull rom through the points, widths too
    p = np.array(p, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]):
        for t in np.arange(0, 1, step / np.hypot(*(c - b)[:2])): out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out + [p[-1]])


C = curve(RIVER); mid = LineString(C[:, :2]); bed = unary_union([unary_union([Point(*a[:2]).buffer(a[2] / 2), Point(*b[:2]).buffer(b[2] / 2)]).convex_hull for a, b in zip(C, C[1:])])
WORLD = box(*M["bounds"]); PORT = box(500, -480, 1350, -60); big = M["water"][0]; assert len(big["o"]) == 1 and big["o"][0], "that's not the lake"
old = Polygon(pairs(big["o"][0]), [pairs(i) for i in big["i"]]).buffer(0)
built = unary_union([Polygon(pairs(b["p"])).buffer(3) for b in M["buildings"] if len(b["p"]) >= 6])
new = unary_union([bed.intersection(WORLD).difference(PORT.difference(old)).difference(built.difference(old))] + [old.intersection(box(*k)).intersection(mid.buffer(125) if k[1] == -110 else WORLD) for k in KEEP]).buffer(5).buffer(-5).buffer(-9).buffer(9).simplify(0.8)
new = max(polys(new), key=lambda q: q.area)
for b in M["buildings"]:                  # nothing that was dry gets wet
    g = Polygon(pairs(b["p"])).buffer(0)
    if g.intersection(new).area > g.intersection(old).area + 1: print("in the water:", b["p"][:2], round(g.intersection(new).area))
gone = [r for r in M["rivers"][:9] + M["rivers"][28:30] + M["rivers"][32:34]]; dry = unary_union([LineString(pairs(r["p"])).buffer(26) for r in gone if len(r["p"]) >= 4])
M["water"][0] = {**big, "o": [flat(new.exterior.coords[:-1])], "i": [flat(i.coords[:-1]) for i in new.interiors]}
M["rivers"] = [r for r in M["rivers"] if r not in gone] + [{**r, "p": flat(q.coords)} for r in gone[:1] + gone[8:9] for q in lines(LineString(pairs(r["p"])).intersection(new))]
M["rivers"].append({**gone[1], "w": 40.0, "p": flat(mid.intersection(WORLD).simplify(3).coords), "k": "shrunk"})

# ---------------------------------------------------------------- woods where the water was
fill = unary_union([old.difference(new).buffer(16), dry, box(790, -262, 1362, 0)]).difference(new.buffer(-6)).intersection(WORLD)
solid = unary_union([Polygon(pairs(b["p"])).buffer(6) for b in M["buildings"] if len(b["p"]) >= 6] + [Polygon(pairs(a["p"])).buffer(0) for a in M["areas"] if a["k"] in ("park", "lot", "gravel") and len(a["p"]) >= 6]
                    + [LineString(pairs(r["p"])).buffer(r["w"] / 2 + 5) for r in M["roads"] if r["c"] <= 7])
fill = fill.difference(solid).buffer(-3).buffer(3); prepare(fill); x0, y0, x1, y1 = WOODS; W, H = x1 - x0, y1 - y0
fold = lambda v, n: n - np.abs(np.mod(v, 2 * n) - n)      # back and forth over the same woods, so there's never a seam
src = lambda x, y: (x0 + fold(x - 137.0, W), y0 + fold(y - 61.0, H))
S, PXM = 2048, 0.75; path = lambda i, j: f"{WEB}/p/{i}_{j}.webp"; orig = {}
def tile(i, j):
    if (i, j) not in orig: orig[i, j] = np.asarray(Image.open(path(i, j)).convert("RGB"))
    return orig[i, j]
i0, j0, i1, j1 = [int((v - o) // (S * PXM)) for v, o in zip(WOODS, (R["x"], R["y"]) * 2)]
woods = np.vstack([np.hstack([tile(i, j) for i in range(i0, i1 + 1)]) for j in range(j0, j1 + 1)]); ox, oy = R["x"] + i0 * S * PXM, R["y"] + j0 * S * PXM
far = Image.open(f"{WEB}/far.webp").convert("RGB"); rng = np.random.default_rng(3)
for key in R["packs"]:
    i, j = map(int, key.split("_")); tx, ty = R["x"] + i * S * PXM, R["y"] + j * S * PXM; here = fill.intersection(box(tx - 40, ty - 40, tx + S * PXM + 40, ty + S * PXM + 40))
    if here.is_empty: continue
    im = Image.new("L", (S // 2 + 80, S // 2 + 80)); d = ImageDraw.Draw(im); to = lambda c: [((x - tx) / PXM / 2 + 40, (y - ty) / PXM / 2 + 40) for x, y in c]
    for q in polys(here):
        d.polygon(to(q.exterior.coords), fill=255)
        for h in q.interiors: d.polygon(to(h.coords), fill=0)
    a = np.asarray(im, np.float32) / 255; n = gaussian_filter(rng.standard_normal(a.shape).astype(np.float32), 3); a = np.clip(gaussian_filter(a, 2.6) * 1.5 - 0.25 + n * 2, 0, 1) * (a.max() > 0); a[gaussian_filter(np.asarray(im, np.float32), 2.6) < 8] = 0
    a = np.asarray(Image.fromarray((a[40:-40, 40:-40] * 255).astype(np.uint8)).resize((S, S), Image.BILINEAR), np.float32)[..., None] / 255
    if a.max() == 0: continue
    xs, ys = np.meshgrid(tx + (np.arange(S) + 0.5) * PXM, ty + (np.arange(S) + 0.5) * PXM); sx, sy = src(xs, ys); rgb = woods[np.clip(((sy - oy) / PXM).astype(int), 0, woods.shape[0] - 1), np.clip(((sx - ox) / PXM).astype(int), 0, woods.shape[1] - 1)]
    out = Image.fromarray(np.clip(tile(i, j) * (1 - a) + rgb * a, 0, 255).astype(np.uint8)); out.save(path(i, j), quality=66, method=5); far.paste(out.resize((S // 8, S // 8), Image.BOX), (i * S // 8, j * S // 8)); print("photo", key)
far.save(f"{WEB}/far.webp", quality=76, method=6)

CH = 250; raw = np.frombuffer(zlib.decompress(base64.b64decode(R["trees"]["d"])), np.uint8).reshape(-1, 3); X, Y, o = np.empty(len(raw)), np.empty(len(raw)), 0
for key, n in R["trees"]["i"]:
    i, j = map(int, key.split(",")); X[o:o + n] = (i + (raw[o:o + n, 0] + 0.5) / 256) * CH; Y[o:o + n] = (j + (raw[o:o + n, 1] + 0.5) / 256) * CH; o += n
T = raw[:, 2]; k = (X > x0) & (X < x1) & (Y > y0) & (Y < y1); gx, gy, gt = X[k], Y[k], T[k]; dry_ = ~contains_xy(new.buffer(3), X, Y) & ~contains_xy(fill, X, Y); ax, ay, at = [X[dry_]], [Y[dry_]], [T[dry_]]; b = fill.bounds
for m in range(int((b[0] - 137) // W) - 1, int((b[2] - 137) // W) + 2):      # the same trees the photo has, folded the same way
    for n in range(int((b[1] - 61) // H) - 1, int((b[3] - 61) // H) + 2):
        u, v = gx - x0, gy - y0; px = 137 + m * W + (W - u if m % 2 else u); py = 61 + n * H + (H - v if n % 2 else v); q = contains_xy(fill.buffer(-4), px, py); ax.append(px[q]); ay.append(py[q]); at.append(gt[q])
X, Y, T = map(np.concatenate, (ax, ay, at)); ci, cj = np.floor(X / CH).astype(int), np.floor(Y / CH).astype(int); lst, buf, prev = [], bytearray(), None
for i in np.lexsort((cj, ci)):
    key = f"{ci[i]},{cj[i]}"
    if key != prev: lst.append([key, 0]); prev = key
    lst[-1][1] += 1; buf += bytes((min(255, int((X[i] / CH - ci[i]) * 256)), min(255, int((Y[i] / CH - cj[i]) * 256)), int(T[i])))
print("trees", len(raw), "to", len(X)); R["trees"] = {"i": lst, "d": base64.b64encode(zlib.compress(bytes(buf), 9)).decode()}
json.dump(R, open(f"{WEB}/real.json", "w"), separators=(",", ":")); json.dump(M, open(f"{WEB}/map.json", "w"), separators=(",", ":"))
print(f"water {old.area / 1e6:.2f} to {new.area / 1e6:.2f} square km")
