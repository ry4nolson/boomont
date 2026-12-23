#!/usr/bin/env python3
"""cut the aerial photo into the files the game streams.

usage: python3 tools/photo.py WORKDIR web

reads WORKDIR/photo.npy (naip 2022, red green blue nir, 0.75 m, made by tools/naip.py) and web/map.json
writes web/p/<i>_<j>.webp, each 2048 px and 1536 m across, only where there are streets, and web/far.webp for everything else
"""
import json, os, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

WORK, WEB = sys.argv[1], sys.argv[2]
P = np.load(f"{WORK}/photo.npy", mmap_mode="r"); H, W = P.shape[:2]
C, X0, Y0, S = 0.75, -15100, -15700, 2048

# take the haze out and give it some contrast. one curve for the whole city so tiles match
s = np.asarray(P[::16, ::16, :3]).reshape(-1, 3).astype(float); s = s[s.max(1) > 0]
lo, hi = np.percentile(s, 0.4, axis=0), np.percentile(s, 99.7, axis=0)
print("haze", lo, "white", hi)
lut = np.zeros((3, 256), np.uint8)
for b in range(3):
    v = np.clip((np.arange(256) - lo[b]) / (hi[b] - lo[b]), 0, 1)
    v = 0.035 + 0.965 * v ** 0.92
    lut[b] = np.round(255 * v)
np.save(f"{WORK}/lut.npy", lut)


def grade(a):
    o = np.stack([lut[b][a[..., b]] for b in range(3)], -1).astype(np.float32)
    g = o.mean(-1, keepdims=True)
    o = np.clip(g + (o - g) * 1.12, 0, 255).astype(np.uint8)
    o[a.max(-1) == 0] = (84, 98, 62)       # past the edge of the photo
    return o


m = json.load(open(f"{WEB}/map.json"))
nx, ny = -(-W // S), -(-H // S)
want = np.zeros((ny, nx), int)
for r in m["roads"]:
    if r["c"] > 7:
        continue
    q = np.asarray(r["p"]).reshape(-1, 2)
    for a, b in zip(q[:-1], q[1:]):
        for t in np.linspace(0, 1, max(2, int(np.hypot(*(b - a)) / 200) + 1)):
            i, j = ((a + (b - a) * t - (X0, Y0)) / (C * S)).astype(int)
            if 0 <= i < nx and 0 <= j < ny:
                want[j, i] += 1
for b in m["buildings"]:
    i, j = int((b["p"][0] - X0) / C / S), int((b["p"][1] - Y0) / C / S)
    if 0 <= i < nx and 0 <= j < ny:
        want[j, i] += 1
os.makedirs(f"{WEB}/p", exist_ok=True)


def cut(k):
    i, j = k
    a = np.zeros((S, S, 3), np.uint8); t = grade(np.asarray(P[j * S:(j + 1) * S, i * S:(i + 1) * S, :3]))
    a[:t.shape[0], :t.shape[1]] = t
    f = f"{WEB}/p/{i}_{j}.webp"; Image.fromarray(a).save(f, quality=int(os.environ.get("Q", 58)), method=4)
    return os.path.getsize(f)


keys = [(i, j) for j in range(ny) for i in range(nx) if want[j, i] >= 25]
with ThreadPoolExecutor(3) as ex:
    n = list(ex.map(cut, keys))
print(len(keys), "of", nx * ny, "packs,", sum(n) / 1e6, "MB, biggest", max(n) / 1e6)
k = 14
h2, w2 = H // k, W // k
small = np.concatenate([np.asarray(P[r * k:(r + 40) * k, :w2 * k, :3][: (min(h2, r + 40) - r) * k]).reshape(min(h2, r + 40) - r, k, w2, k, 3).mean((1, 3)) for r in range(0, h2, 40)])
Image.fromarray(grade(small.astype(np.uint8))).save(f"{WEB}/far.webp", quality=72, method=6)
json.dump({"x": X0, "y": Y0, "packs": [f"{i}_{j}" for i, j in keys], "far": {"x": X0, "y": Y0, "w": w2 * k * C, "h": h2 * k * C}}, open(f"{WORK}/packs.json", "w"))
print("far", w2, h2, os.path.getsize(f"{WEB}/far.webp") / 1e6)
