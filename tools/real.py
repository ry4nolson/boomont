#!/usr/bin/env python3
"""replace the guesses in map.json with things somebody measured.

usage: python3 tools/real.py WORKDIR web

WORKDIR holds (see tools/fetch_real.md):
  map0.json         what build_map.py makes
  building.parquet  overture buildings (openstreetmap + microsoft footprints)
  lT/lL.npy         usgs 2016 lidar on a 1.5 m grid: top height, ground height, both in 5 cm steps
  photo.npy lut.npy packs.json   the 2022 aerial photo and what photo.py made of it
  wB04.tif wB08.tif a february sentinel-2 scene, to tell pines from everything that drops its leaves
writes web/map.json (measured heights, roof colors, road color, sidewalks, driveway spots) and web/real.json (pavement grid, trees)
"""
import base64, json, math, sys, zlib
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import maximum_filter, median_filter, gaussian_filter, binary_dilation
from shapely import wkb
from shapely.geometry import LineString, Polygon
from shapely.strtree import STRtree
import pyarrow.parquet as pq

WORK, WEB = sys.argv[1], sys.argv[2]
sys.path.insert(0, WORK)
from s2w import sample
LAT0, LON0 = 30.0860, -94.1018
MLAT, MLON = 111132.0, 111320.0 * math.cos(math.radians(LAT0))
C, X0, Y0 = 1.5, -15100, -15700
T, L = [np.load(f"{WORK}/m{k}.npy", mmap_mode="r") for k in "TL"]
PH, PC = np.load(f"{WORK}/photo.npy", mmap_mode="r"), 0.75
lut = np.load(f"{WORK}/lut.npy")
H, W = T.shape
src = f"{WORK}/map0.json"
m = json.load(open(src))

# ground height on a 12 m grid with the holes filled from the neighbors
f = 8
h8, w8 = H // f, W // f
g = np.asarray(L[:h8 * f, :w8 * f]).reshape(h8, f, w8, f).min(axis=(1, 3)).astype(np.float32) / 20
g[g > 1000] = np.nan
while np.isnan(g).any():
    p = np.pad(g, 1, constant_values=np.nan)
    st = np.stack([p[1:-1, :-2], p[1:-1, 2:], p[:-2, 1:-1], p[2:, 1:-1]])
    with np.errstate(all="ignore"):
        import warnings; warnings.simplefilter("ignore")
        fill = np.nanmean(st, axis=0)
    n = np.isnan(g)
    if not (n & ~np.isnan(fill)).any():
        g[n] = 4; break
    g = np.where(n, fill, g)
g = median_filter(g, 5)
ground = lambda x, y: g[np.clip(((np.asarray(y) - Y0) / C / f).astype(int), 0, h8 - 1), np.clip(((np.asarray(x) - X0) / C / f).astype(int), 0, w8 - 1)]


def poly_vals(p):
    """top heights above ground for every cell inside a footprint."""
    a = (np.asarray(p, float).reshape(-1, 2) - (X0, Y0)) / C
    x0, y0 = np.floor(a.min(0)).astype(int); x1, y1 = np.ceil(a.max(0)).astype(int) + 1
    if x0 < 0 or y0 < 0 or x1 > W or y1 > H or (x1 - x0) * (y1 - y0) > 4e6:
        return None
    im = Image.new("1", (x1 - x0, y1 - y0)); ImageDraw.Draw(im).polygon([tuple(v) for v in a - (x0, y0) - 0.5], fill=1)
    t = np.asarray(T[y0:y1, x0:x1])[np.asarray(im)]
    t = t[t > -30000]
    if len(t) < 6:
        return None
    c = a.mean(0) * C + (X0, Y0)
    return t / 20.0 - float(ground(c[0], c[1]))


# ---------------------------------------------------------------- buildings
O = [Polygon(np.array(b["p"]).reshape(-1, 2)).buffer(0) for b in m["buildings"]]
tree = STRtree(O)
B = m["bounds"]
added = skipped = 0
seg, segw = [], []
for r in m["roads"]:
    if r["c"] <= 7:
        q = np.asarray(r["p"]).reshape(-1, 2)
        for a, b in zip(q[:-1], q[1:]):
            seg.append(LineString([a, b])); segw.append(r["w"] / 2)
stree = STRtree(seg)
for b in pq.read_table(f"{WORK}/building.parquet", columns=["sources", "geometry", "height"]).to_pylist():
    if b["sources"][0]["dataset"] == "OpenStreetMap":
        continue
    q = wkb.loads(b["geometry"])
    if q.geom_type != "Polygon":
        continue
    c = np.array(q.exterior.coords)[:-1, :2]
    p = Polygon(np.c_[(c[:, 0] - LON0) * MLON, -(c[:, 1] - LAT0) * MLAT]).simplify(0.35)
    if not (B[0] < p.centroid.x < B[2] and B[1] < p.centroid.y < B[3]) or p.area < 22 or any(O[i].intersects(p) for i in tree.query(p)):
        continue
    if any(seg[i].distance(p.centroid) < segw[i] + 0.5 for i in stree.query(p.buffer(12))):
        skipped += 1
        continue
    pts = np.array(p.exterior.coords)[:-1]
    if p.exterior.is_ccw is False:
        pts = pts[::-1]
    A = p.area
    m["buildings"].append({"p": [round(float(v), 1) for v in pts.ravel()], "h": round(b["height"] or (4 if A < 400 else 5), 1), "t": 6 if A < 55 else 0 if A < 520 else 1 if A < 5000 else 3})
    added += 1


def ring_area(p):
    a = np.asarray(p).reshape(-1, 2); n = np.roll(a, -1, 0)
    return float((a[:, 0] * n[:, 1] - n[:, 0] * a[:, 1]).sum() / 2)


measured = 0
for b in m["buildings"]:
    p = b["p"]; A = ring_area(p)
    if A < 0:
        a = np.asarray(p).reshape(-1, 2)[::-1]; b["p"] = p = [float(v) for v in a.ravel()]; A = -A
    v = poly_vals(p)
    if v is None:
        continue
    lo, md, hi = np.percentile(v, [20, 50, 93])
    if hi < 2.0 or md < 1.2:           # built after 2016, or gone: keep the guess
        continue
    a = np.asarray(p).reshape(-1, 2); hw = min(6.5, math.sqrt(A) * 0.42)
    if b["t"] in (0, 6) and md > 8.5 and A < 450:      # a tree over the roof, not a tower
        continue
    pitched = b["t"] in (0, 4) or (b["t"] in (5, 6) and hi < 12)
    if A > 300 and np.percentile(v, 80) - np.percentile(v, 35) < 0.45:
        pitched = False; b["f"] = 1
    b["h"] = round(float(max(2.5, min(hi, md + 2.2) - hw * 0.42)) if pitched else float(np.percentile(v, 60)), 1)
    if b["t"] in (0, 1, 3) and b["h"] > 15 and A > 250:
        b["t"] = 2
    measured += 1
print("buildings", len(m["buildings"]), "added", added, "in the road", skipped, "measured", measured, flush=True)

# ---------------------------------------------------------------- bridges: how high is the deck really
decks = 0
for r in m["roads"]:
    if not r.get("b") or r["c"] > 6:
        continue
    q = np.asarray(r["p"]).reshape(-1, 2); xs, ys = [], []
    for a, b in zip(q[:-1], q[1:]):
        n = max(2, int(np.hypot(*(b - a)) / 3)); xs += list(np.linspace(a[0], b[0], n)); ys += list(np.linspace(a[1], b[1], n))
    ix = ((np.array(xs) - X0) / C).astype(int); iy = ((np.array(ys) - Y0) / C).astype(int)
    ok = (ix >= 0) & (iy >= 0) & (ix < W) & (iy < H)
    if ok.sum() < 2:
        continue
    t = T[iy[ok], ix[ok]] / 20.0
    d = float(np.median(t[t > -100])) - float(np.median(ground(np.array(xs)[ok], np.array(ys)[ok]))) if (t > -100).any() else 0
    if 1 < d < 45:
        r["d"] = round(d, 1); decks += 1
print("bridge decks", decks, flush=True)


# ---------------------------------------------------------------- what's green and what isn't, from the photo's infrared
PHH, PHW = PH.shape[:2]
s = np.asarray(PH[::20, ::20]).astype(np.float32); s = s[s.max(-1) > 0]
nd = (s[:, 3] - s[:, 0]) / (s[:, 3] + s[:, 0] + 1)
hist, edge = np.histogram(nd, 200, (-0.6, 0.8)); mid = (edge[1:] + edge[:-1]) / 2
w0 = np.cumsum(hist); w1 = w0[-1] - w0; s0 = np.cumsum(hist * mid); m0 = s0 / np.maximum(w0, 1); m1 = (s0[-1] - s0) / np.maximum(w1, 1)
THR = float(mid[np.argmax(w0 * w1 * (m0 - m1) ** 2.0)])
print("green cutoff", round(THR, 3), "photo ndvi", np.percentile(nd, [5, 25, 50, 75, 95]).round(2), flush=True)


def px(x, y):
    """photo values at map points, nearest pixel. zeros outside."""
    c = ((np.asarray(x) - X0) / PC).astype(int); r = ((np.asarray(y) - Y0) / PC).astype(int)
    ok = (c >= 0) & (r >= 0) & (c < PHW) & (r < PHH)
    v = np.zeros(c.shape + (4,), np.float32); v[ok] = PH[r[ok], c[ok]]
    return v


# bare = not green, one byte per photo pixel; low = nothing tall standing over it
bare = np.zeros((PHH, PHW), bool)
for r in range(0, PHH, 1200):
    a = np.asarray(PH[r:r + 1200]).astype(np.int16)
    bare[r:r + 1200] = ((a[..., 3] - a[..., 0]) < THR * (a[..., 3] + a[..., 0] + 1)) & (a.max(-1) > 0)
gfull = lambda r0, r1: np.repeat(np.repeat(g[np.minimum(np.arange(r0 // f, -(-r1 // f)), g.shape[0] - 1)], f, 0), f, 1)[: r1 - r0, :W]
bld = Image.new("1", (W, H)); dr = ImageDraw.Draw(bld)
for b in m["buildings"]:
    dr.polygon([((b["p"][k] - X0) / C, (b["p"][k + 1] - Y0) / C) for k in range(0, len(b["p"]), 2)], fill=1)
bld = np.asarray(bld).copy()
grab = lambda A, c, x, y: A[np.clip(((np.asarray(y) - Y0) / c).astype(int), 0, A.shape[0] - 1), np.clip(((np.asarray(x) - X0) / c).astype(int), 0, A.shape[1] - 1)]


def tall(x, y):
    t = grab(T, C, x, y) / 20.0
    return np.where(t < -100, 0, t - ground(x, y))


hexed = lambda v: int(lut[0][int(v[0])]) << 16 | int(lut[1][int(v[1])]) << 8 | int(lut[2][int(v[2])])

# ---------------------------------------------------------------- roof colors
painted = 0
for b in m["buildings"]:
    a = np.asarray(b["p"]).reshape(-1, 2); lo, hi = a.min(0), a.max(0); st = max(PC, float((hi - lo).max()) / 60)
    gx, gy = np.meshgrid(np.arange(lo[0] + 0.4, hi[0], st), np.arange(lo[1] + 0.4, hi[1], st))
    im = Image.new("1", (gx.shape[1], gx.shape[0])); ImageDraw.Draw(im).polygon([tuple(v) for v in (a - lo - 0.4) / st], fill=1)
    k = np.asarray(im)
    if k.sum() < 4:
        continue
    v = px(gx[k], gy[k]); v = v[(v[:, 3] - v[:, 0]) < THR * (v[:, 3] + v[:, 0] + 1)]
    if len(v) < 4 or len(v) < 0.12 * k.sum():
        continue
    o = v[:, :3].sum(1); v = v[(o >= np.percentile(o, 45)) & (o <= np.percentile(o, 92))]     # skip the shady side and the shiny bits
    if len(v):
        b["c"] = hexed(np.median(v[:, :3], 0)); painted += 1
print("roofs with a real color", painted, flush=True)

# ---------------------------------------------------------------- roads: color, sidewalks
tone = walk = nowalk = 0
for r in m["roads"]:
    if r["c"] > 8:
        continue
    q = np.asarray(r["p"]).reshape(-1, 2); X, Y, NX, NY = [], [], [], []
    for a, b in zip(q[:-1], q[1:]):
        d = b - a; l = float(np.hypot(*d))
        if l < 0.5:
            continue
        t = np.linspace(0, 1, max(2, int(l / 5) + 1), endpoint=False)
        X += list(a[0] + d[0] * t); Y += list(a[1] + d[1] * t); NX += [-d[1] / l] * len(t); NY += [d[0] / l] * len(t)
    X, Y, NX, NY = map(np.array, (X, Y, NX, NY))
    if not len(X):
        continue
    v = np.concatenate([px(X + NX * o, Y + NY * o) for o in (-1.6, 0, 1.6)])
    v = v[((v[:, 3] - v[:, 0]) < THR * (v[:, 3] + v[:, 0] + 1)) & (v[:, 0] > 0)]
    if len(v) >= 5:
        o = v[:, :3].sum(1); v = v[(o >= np.percentile(o, 40)) & (o <= np.percentile(o, 90))]
        c = np.median(v[:, :3], 0); c = c * 0.6 + c.mean() * 0.4; r["k"] = hexed(c); tone += 1
    if 2 <= r["c"] <= 6 and r["c"] != 5:
        hit = tot = 0
        for side in (-1, 1):
            for o in (1.4, 2.0):
                x, y = X + NX * side * (r["w"] / 2 + o), Y + NY * side * (r["w"] / 2 + o); k = tall(x, y) < 2.5
                hit += int(grab(bare, PC, x[k], y[k]).sum()); tot += int(k.sum())
        if tot < 6 or hit / tot < 0.5:
            r["s"] = 0; nowalk += 1
        else:
            walk += 1
print("roads with a real color", tone, "paved beside", walk, "grass beside", nowalk, flush=True)

# ---------------------------------------------------------------- driveways: is there pavement next to the house a car fits on
rp = [(np.asarray(r["p"]).reshape(-1, 2), r) for r in m["roads"] if 3 <= r["c"] <= 7]
S2, SW = [], []
for q, r in rp:
    for a, b in zip(q[:-1], q[1:]):
        S2.append(LineString([a, b])); SW.append(r["w"] / 2)
st2 = STRtree(S2)
uu, vv = np.meshgrid(np.linspace(-1.1, 1.1, 4), np.linspace(-2.5, 2.5, 7)); uu, vv = uu.ravel(), vv.ravel()
spots = 0
from shapely.geometry import Point
for b in m["buildings"]:
    if b["t"] != 0:
        continue
    a = np.asarray(b["p"]).reshape(-1, 2); c = (a.min(0) + a.max(0)) / 2; e = (a.max(0) - a.min(0)) / 2
    if e[0] * e[1] * 4 < 70:
        continue
    p = Point(*c); best = None
    for i in st2.query(p.buffer(55)):
        d = S2[i].distance(p)
        if best is None or d < best[0]:
            best = (d, i)
    if not best or best[0] > 55:
        continue
    l = S2[best[1]]; o = l.interpolate(l.project(p)); dx, dy = c[0] - o.x, c[1] - o.y; d = math.hypot(dx, dy) or 1; fx, fy = dx / d, dy / d
    gx, gy = np.meshgrid(np.arange(-e[0] - 8, e[0] + 8.1, 1.0), np.arange(-e[1] - 8, e[1] + 8.1, 1.0)); gx, gy = gx.ravel() + c[0], gy.ravel() + c[1]
    far = (gx - o.x) * fx + (gy - o.y) * fy > SW[best[1]] + 3.4
    gx, gy = gx[far], gy[far]
    if not len(gx):
        continue
    x = gx[:, None] + uu * -fy + vv * fx; y = gy[:, None] + uu * fx + vv * fy
    free = ~grab(bld, C, x, y).any(1)
    if not free.any():
        continue
    k = grab(bare, PC, x[free], y[free]).mean(1); j = int(np.argmax(k - 0.004 * np.hypot(gx[free] - c[0], gy[free] - c[1])))
    if k[j] < 0.86:
        continue
    b["d"] = [round(float(gx[free][j]), 1), round(float(gy[free][j]), 1), round(math.atan2(fx, -fy), 2)]; spots += 1
print("driveway spots", spots, flush=True)

# ---------------------------------------------------------------- pavement grid, 3 m
ph, pw = PHH // 4, PHW // 4
pv = gaussian_filter(bare[:ph * 4, :pw * 4].reshape(ph, 4, pw, 4).mean((1, 3)).astype(np.float32), 0.8) >= 0.55
pave = {"x": X0, "y": Y0, "c": 3.0, "w": pw, "h": ph, "d": base64.b64encode(zlib.compress(np.packbits(pv.ravel()).tobytes(), 9)).decode()}
print("paved", round(float(pv.mean()), 3), "MB", len(pave["d"]) / 1e6, flush=True)

# ---------------------------------------------------------------- trees: bumps in the laser scan that are still green in the photo
CH = 250
near = np.zeros((int(33500 // CH) + 2, int(22500 // CH) + 2), int); ox, oy = math.floor(X0 / CH), math.floor(Y0 / CH)
for r in m["roads"]:
    if r["c"] <= 7:
        for k in range(0, len(r["p"]), 2):
            i, j = int(r["p"][k] // CH) - ox, int(r["p"][k + 1] // CH) - oy
            if 0 <= i < near.shape[1] and 0 <= j < near.shape[0]:
                near[j, i] = 1
near = binary_dilation(near, iterations=2)
yy, xx = np.meshgrid(np.arange(Y0, Y0 + H * C, 20) + 10, np.arange(X0, X0 + W * C, 20) + 10, indexing="ij")
w4, w8b = [sample(f"{WORK}/{n}.tif", xx, yy)[..., 0] for n in ("wB04", "wB08")]
w4, w8b = np.maximum(w4 - 1000, 60), np.maximum(w8b - 1000, 60)
wn = (w8b - w4) / (w8b + w4); ever = np.percentile(wn, 60)
print("winter green", np.percentile(wn, [10, 50, 60, 90]).round(2), flush=True)
found, BLK = {}, 1500
for r0 in range(0, H, BLK):
    a0, a1 = max(0, r0 - 16), min(H, r0 + BLK + 16); a0 -= a0 % f
    t = np.asarray(T[a0:a1]).astype(np.float32) / 20; h = np.where(t < -100, 0, t - gfull(a0, a1)[: a1 - a0]); h[bld[a0:a1]] = 0; h = np.clip(h, 0, 38)
    sm = gaussian_filter(h, 1.0)
    top = ((sm == maximum_filter(sm, 5)) & (sm > 2.6)) & ((sm < 11) | (sm == maximum_filter(sm, 7)))
    R, K = np.nonzero(top); keep = (R + a0 >= r0) & (R + a0 < r0 + BLK); R, K = R[keep], K[keep]
    x = X0 + (K + 0.5) * C; y = Y0 + (R + a0 + 0.5) * C; hh = np.maximum(h[R, K], sm[R, K])
    ok = ~grab(bare, PC, x, y); x, y, hh = x[ok], y[ok], hh[ok]
    pine = (grab(wn, 20, x, y) > ever) & (hh > 13)
    for X1, Y1, h1, p1 in zip(x, y, hh, pine):
        found.setdefault((int(X1 // CH), int(Y1 // CH)), []).append((X1, Y1, h1, p1))
idx, raw, total = [], bytearray(), 0
rng = np.random.default_rng(4)
for (i, j), l in sorted(found.items()):
    total += len(l)
    if not (0 <= j - oy < near.shape[0] and 0 <= i - ox < near.shape[1] and near[j - oy, i - ox]):
        continue
    if len(l) > 230:
        l = [l[k] for k in rng.choice(len(l), 230, replace=False)]
    idx.append([f"{i},{j}", len(l)])
    for X1, Y1, h1, p1 in l:
        raw += bytes([min(255, int((X1 / CH - i) * 256)), min(255, int((Y1 / CH - j) * 256)), min(127, int(max(0, h1 - 2.5) / 0.3)) << 1 | int(p1)])
print("trees seen", total, "kept", len(raw) // 3, "pines", sum(raw[2::3][k] & 1 for k in range(len(raw) // 3)), flush=True)
out = json.load(open(f"{WORK}/packs.json"))
out.update(pave=pave, trees={"i": idx, "d": base64.b64encode(zlib.compress(bytes(raw), 9)).decode()})
json.dump(out, open(f"{WEB}/real.json", "w"), separators=(",", ":"))
json.dump(m, open(f"{WEB}/map.json", "w"), separators=(",", ":"))
import os
print("real.json", os.path.getsize(f"{WEB}/real.json") / 1e6, "map.json", os.path.getsize(f"{WEB}/map.json") / 1e6)
