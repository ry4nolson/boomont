#!/usr/bin/env python3
"""replace the guesses in map.json with measured data.

usage: python3 tools/enrich.py WORKDIR web

WORKDIR holds what tools/fetch_real.md describes:
  lT/lL/lI/lQ.npy   usgs 2016 lidar on a 1.5 m grid: top height, ground height, ground brightness, ground hits
  building.parquet  overture buildings (openstreetmap + microsoft footprints)
  tci.tif b8.tif    a cloud free sentinel-2 scene, true color and near infrared
writes web/map.json, web/trees.json, web/sat.jpg and web/pave/*.png
"""
import base64, json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import maximum_filter, median_filter, gaussian_filter, zoom, minimum_filter
from shapely import wkb
from shapely.geometry import Polygon
from shapely.strtree import STRtree
import pyarrow.parquet as pq

WORK, WEB = sys.argv[1], sys.argv[2]
sys.path.insert(0, WORK)
from s2w import sample
LAT0, LON0 = 30.0860, -94.1018
MLAT, MLON = 111132.0, 111320.0 * math.cos(math.radians(LAT0))
C, X0, Y0 = 1.5, -15100, -15700
T, L, I, Q = [np.load(f"{WORK}/l{k}.npy", mmap_mode="r") for k in "TLIQ"]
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
added = 0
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
print("buildings", len(m["buildings"]), "added", added, "measured", measured, flush=True)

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

# ---------------------------------------------------------------- pavement, 2 m grid
P = 2.0
nx, ny = 11 * 1024, 14 * 1024
xs = X0 + (np.arange(nx) + 0.5) * P; ys = Y0 + (np.arange(ny) + 0.5) * P
nd = np.zeros((ny // 4, nx // 4), np.float32)
gx, gy = np.meshgrid(X0 + (np.arange(nx // 4) + 0.5) * 8, Y0 + (np.arange(ny // 4) + 0.5) * 8)
red = sample(f"{WORK}/tci.tif", gx, gy)
nir = sample(f"{WORK}/b8.tif", gx, gy)[..., 0]
r10 = red[..., 0] / 255 * 3558          # the preview jpeg is a linear stretch of reflectance
nd = (nir - 1000 - r10) / np.maximum(1, nir - 1000 + r10) if np.median(nir) > 2500 else (nir - r10) / np.maximum(1, nir + r10)
print("ndvi", np.percentile(nd, [2, 25, 50, 75, 98]), flush=True)
ii = np.clip(((ys - Y0) / C).astype(int), 0, H - 1); jj = np.clip(((xs - X0) / C).astype(int), 0, W - 1)
inside = (ys < Y0 + H * C)[:, None] & (xs < X0 + W * C)[None, :]
inten = np.asarray(I)[ii][:, jj].astype(np.float32); hit = np.asarray(Q)[ii][:, jj] > 0
np.save(f"{WORK}/nd.npy", nd)
np.save(f"{WORK}/inten.npy", inten.astype(np.uint16)); np.save(f"{WORK}/hit.npy", hit)
json.dump(m, open(f"{WORK}/map1.json", "w"))
json.dump({"P": P, "nx": nx, "ny": ny}, open(f"{WORK}/grid.json", "w"))
print("intensity", np.percentile(inten[hit][::50], [2, 10, 25, 50, 75, 90, 98]), flush=True)
