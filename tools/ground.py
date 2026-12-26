"""puts the real aerial photo under the towns that sit inside boomont's edges, with their own trees and pavement. everything out there was
just woods and grass. a town past the edge doesn't need this, the ground's made up out there.
python3 tools/ground.py FOLDER portanger gropes ...   FOLDER has the naip 2022 60 cm quads (.jp2) those towns are in, off the txgio s3 bucket.
run it after loop.py, and after tools/town.py for the same towns. it says which ones it's done and won't do one twice.
needs numpy, scipy, pillow, shapely and rasterio. meters, x east, y south."""
import base64, glob, json, math, os, sys, zlib
import numpy as np, rasterio
from PIL import Image
from rasterio.enums import Resampling
from rasterio.features import rasterize
from rasterio.windows import from_bounds
from scipy.ndimage import gaussian_filter, map_coordinates, maximum_filter
from shapely.geometry import LineString, Polygon, box
from shapely.ops import unary_union

HERE = os.path.dirname(os.path.abspath(__file__)); WEB = f"{HERE}/../web"
SRC, IDS = sys.argv[1], sys.argv[2:]; M = json.load(open(f"{WEB}/map.json")); R = json.load(open(f"{WEB}/real.json")); done = R.setdefault("towns", [])
LAT0, LON0 = M["origin"]; ML = 111320.0 * math.cos(math.radians(LAT0)); S, PXM, CH = 2048, 0.75, 250; pairs = lambda p: list(zip(p[::2], p[1::2]))


def utm(lat, lon):                        # zone 15
    a = 6378137.0; e2 = 0.00669437999014; p = np.radians(lat); n = a / np.sqrt(1 - e2 * np.sin(p) ** 2); t = np.tan(p) ** 2; ep = e2 / (1 - e2); c = ep * np.cos(p) ** 2; A = np.radians(lon + 93) * np.cos(p)
    m = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * np.sin(2 * p) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * np.sin(4 * p) - (35 * e2 ** 3 / 3072) * np.sin(6 * p))
    return 500000 + 0.9996 * n * (A + (1 - t + c) * A ** 3 / 6), 0.9996 * (m + n * np.tan(p) * (A * A / 2 + (5 - t + 9 * c + 4 * c * c) * A ** 4 / 24))


QUADS = [rasterio.open(f) for f in sorted(glob.glob(f"{SRC}/*.jp2"))]
s = np.concatenate([q.read(out_shape=(4, q.height // 32, q.width // 32), resampling=Resampling.nearest)[:3].reshape(3, -1).T for q in QUADS]).astype(float); s = s[s.max(1) > 0]
lo, hi = np.percentile(s, 0.4, axis=0), np.percentile(s, 99.7, axis=0)


def grade(a):                             # same haze and contrast photo.py does
    v = np.clip((a - lo) / (hi - lo), 0, 1); o = 255 * (0.035 + 0.965 * v ** 0.92); g = o.mean(-1, keepdims=True); return np.clip(g + (o - g) * 1.12, 0, 255)


def photo(X, Y):                          # real meters from boomont's middle, to red green blue and infrared
    e, n = utm(LAT0 - Y / 111132.0, LON0 + X / ML); out = np.zeros(X.shape + (4,), np.float32); have = np.zeros(X.shape, bool)
    for q in QUADS:
        b = q.bounds; k = (e > b.left + 2) & (e < b.right - 2) & (n > b.bottom + 2) & (n < b.top - 2) & ~have
        if not k.any(): continue
        w = from_bounds(e[k].min() - 3, n[k].min() - 3, e[k].max() + 3, n[k].max() + 3, q.transform).round_offsets().round_lengths(); a = q.read(window=w, boundless=True).astype(np.float32); c, r = ~q.window_transform(w) * (e[k], n[k])
        v = np.stack([map_coordinates(a[i], [r - 0.5, c - 0.5], order=1, mode="nearest") for i in range(4)], -1); good = v[:, :3].max(1) > 0; at = np.argwhere(k)[good]; out[at[:, 0], at[:, 1]] = v[good]; have[at[:, 0], at[:, 1]] = True
    return out, have


far = Image.open(f"{WEB}/far.webp").convert("RGB"); tiles = {}; path = lambda i, j: f"{WEB}/p/{i}_{j}.webp"
def tile(i, j):
    if (i, j) not in tiles:
        if f"{i}_{j}" in R["packs"]: tiles[i, j] = np.asarray(Image.open(path(i, j)).convert("RGB")).astype(np.float32)
        else: tiles[i, j] = np.asarray(far.crop((i * S // 8, j * S // 8, (i + 1) * S // 8, (j + 1) * S // 8)).resize((S, S), Image.BICUBIC)).astype(np.float32); R["packs"].append(f"{i}_{j}"); print("new photo", i, j)
    return tiles[i, j]


raw = np.frombuffer(zlib.decompress(base64.b64decode(R["trees"]["d"])), np.uint8).reshape(-1, 3); X, Y, o = np.empty(len(raw)), np.empty(len(raw)), 0
for key, n in R["trees"]["i"]:
    i, j = map(int, key.split(",")); X[o:o + n] = (i + (raw[o:o + n, 0] + 0.5) / 256) * CH; Y[o:o + n] = (j + (raw[o:o + n, 1] + 0.5) / 256) * CH; o += n
T = raw[:, 2].copy(); P = R["pave"]; bits = np.unpackbits(np.frombuffer(zlib.decompress(base64.b64decode(P["d"])), np.uint8))[: P["w"] * P["h"]].reshape(P["h"], P["w"]).copy()
ours = unary_union([LineString(pairs(r["p"])).buffer(r["w"] / 2 + (27 if r.get("up") else 7)) for r in M["roads"] if r["c"] <= 7] + [Polygon(pairs(b["p"])).buffer(12) for b in M["buildings"] if len(b["p"]) >= 6] + [Polygon(pairs(o)).buffer(3) for w in M["water"] for o in w["o"] if len(o) >= 6])
rng = np.random.default_rng(9)
for ID in IDS:
    if ID in done: print(ID, "is already done"); continue
    t = json.load(open(f"{WEB}/towns/{ID}/town.json")); m = json.load(open(f"{WEB}/towns/{ID}/map.json")); s_, w_, n_, e_ = t["real"]; x0, y0, x1, y1 = m["box"]
    dx, dy = x0 - (w_ - LON0) * ML, y0 + (n_ - LAT0) * 111132.0; area = box(x0, y0, x1, y1).difference(ours).buffer(-4).buffer(4)      # not under the loop, that ground's already right
    i0, i1, j0, j1 = int((x0 - R["x"]) // (S * PXM)), int((x1 - R["x"]) // (S * PXM)), int((y0 - R["y"]) // (S * PXM)), int((y1 - R["y"]) // (S * PXM)); nx, ny = int((x1 - x0) / PXM), int((y1 - y0) / PXM)
    c0, r0 = round((x0 - R["x"]) / PXM), round((y0 - R["y"]) / PXM); gx, gy = R["x"] + (c0 + np.arange(nx) + 0.5) * PXM, R["y"] + (r0 + np.arange(ny) + 0.5) * PXM; xs, ys = np.meshgrid(gx, gy)
    v, have = photo(xs - dx, ys - dy); rgb = grade(v[..., :3]); nd = (v[..., 3] - v[..., 0]) / np.maximum(1, v[..., 3] + v[..., 0])
    ras = lambda shapes: rasterize(shapes, (ny, nx), transform=rasterio.Affine(PXM, 0, gx[0] - PXM / 2, 0, PXM, gy[0] - PXM / 2), dtype=np.uint8) if shapes else np.zeros((ny, nx), np.uint8)
    inn = ras([area]).astype(np.float32); edge = np.minimum(np.minimum(np.arange(nx), np.arange(nx)[::-1])[None, :], np.minimum(np.arange(ny), np.arange(ny)[::-1])[:, None]) * PXM      # it fades out at the edge of the box
    a = np.clip(gaussian_filter(inn, 4) * 2 - 1, 0, 1) * np.clip((edge - 2 + gaussian_filter(rng.standard_normal(inn.shape).astype(np.float32), 8) * 160) / 14, 0, 1) * have; print(ID, f"{have.mean():.0%} covered")
    for i in range(i0, i1 + 1):
        for j in range(j0, j1 + 1):
            tx, ty = i * S - c0, j * S - r0; a0, a1, b0, b1 = max(0, tx), min(nx, tx + S), max(0, ty), min(ny, ty + S)
            if a1 <= a0 or b1 <= b0 or a[b0:b1, a0:a1].max() < 0.05: continue
            q = tile(i, j); q = tiles[i, j] = q.copy(); k = a[b0:b1, a0:a1, None]; q[b0 - ty:b1 - ty, a0 - tx:a1 - tx] = q[b0 - ty:b1 - ty, a0 - tx:a1 - tx] * (1 - k) + rgb[b0:b1, a0:a1] * k
    hard = ras([Polygon(pairs(b["p"])).buffer(1.5) for b in m["buildings"]] + [LineString(pairs(r["p"])).buffer(r["w"] / 2 + 0.5) for r in m["roads"]])
    # trees: green, darker than the grass around it and rough. the top of each one is the middle of the dark spot
    lum = gaussian_filter(v[..., :3].mean(-1), 1.2); g = gaussian_filter(nd, 1.5); grass = np.median(lum[(nd > 0.12) & have]) if have.any() else 90; tree = gaussian_filter(np.clip((grass * 0.97 - lum) / 22, 0, 1.5) * (g > 0.1), 2.6)
    top = (tree == maximum_filter(tree, 9)) & (tree > 0.33) & (hard == 0) & (a > 0.5); r, c = np.nonzero(top); size = gaussian_filter((tree > 0.25).astype(np.float32), 5)[r, c]
    kc = np.clip(((X - gx[0]) / PXM).round().astype(int), -1, nx); kr = np.clip(((Y - gy[0]) / PXM).round().astype(int), -1, ny); hit = (kc >= 0) & (kc < nx) & (kr >= 0) & (kr < ny); hit[hit] = a[kr[hit], kc[hit]] > 0.5
    pine = rng.random(len(r)) < 0.22; tall = np.clip(5 + size * 6 + rng.random(len(r)) * 3 + pine * 4, 4, 18); kind = (((tall - 2.5) / 0.3).astype(int) << 1 | pine).clip(0, 255).astype(np.uint8)
    was = len(X); X, Y, T = np.append(X[~hit], gx[c]), np.append(Y[~hit], gy[r]), np.append(T[~hit], kind); print("  trees", int(hit.sum()), "out,", len(r), "in")
    # pavement, on its own 3 m grid
    dull = (gaussian_filter(nd, 2) < -0.03) & (gaussian_filter(lum, 1) > grass * 0.8);      # shade isn't pavement
    C = P["c"]; pc, pr = ((gx - P["x"]) / C).astype(int), ((gy - P["y"]) / C).astype(int); ok = (pc >= 0) & (pc < P["w"]); okr = (pr >= 0) & (pr < P["h"]); mid = np.ix_(okr, ok); u = np.broadcast_to(pr[okr][:, None], (okr.sum(), ok.sum())); w = np.broadcast_to(pc[ok][None], u.shape); use = a[mid] > 0.5
    bits[u[use], w[use]] = dull[mid][use]; done.append(ID); print(f"  {dull[a > 0.5].mean():.0%} paved")
for (i, j), q in tiles.items():
    im = Image.fromarray(q.clip(0, 255).astype(np.uint8)); im.save(path(i, j), quality=66, method=5); far.paste(im.resize((S // 8, S // 8), Image.BOX), (i * S // 8, j * S // 8))
far.save(f"{WEB}/far.webp", quality=76, method=6); P["d"] = base64.b64encode(zlib.compress(np.packbits(bits.reshape(-1)).tobytes(), 9)).decode()
ci, cj = np.floor(X / CH).astype(int), np.floor(Y / CH).astype(int); lst, buf, prev = [], bytearray(), None
for i in np.lexsort((cj, ci)):
    key = f"{ci[i]},{cj[i]}"
    if key != prev: lst.append([key, 0]); prev = key
    lst[-1][1] += 1; buf += bytes((min(255, int((X[i] / CH - ci[i]) * 256)), min(255, int((Y[i] / CH - cj[i]) * 256)), int(T[i])))
R["trees"] = {"i": lst, "d": base64.b64encode(zlib.compress(bytes(buf), 9)).decode()}; json.dump(R, open(f"{WEB}/real.json", "w"), separators=(",", ":"))
print("trees", len(raw), "to", len(X))
