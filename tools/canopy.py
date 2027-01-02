#!/usr/bin/env python3
"""finds every tree the laser scan missed. it counted one tree for a whole clump and never looked at most of the woods,
but from the air trees are easy: dark, green and lumpy. so this goes over web/p and marks every 13 m square that's mostly leaves.
world.js plants one tree in each of those, unless there's a real measured one close by.

python3 tools/canopy.py         run it last, after any script that touches real.json or the photo
python3 tools/canopy.py open    puts the tree list back in the plain order the map scripts read. do this before you run one of those

it also packs the tree list tighter (sorted, and all the x's, then all the y's, then all the heights), which pays for the squares.
needs: pip install numpy scipy pillow zopfli
"""
import base64, json, os, sys, zlib
import numpy as np

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web"); F = f"{WEB}/real.json"; R = json.load(open(F)); T = R["trees"]
S, M, CELL = 2048, 0.75, 13      # pixels across one photo, meters per pixel, meters across one square


def pack(b):
    try: import zopfli.zlib as z; return base64.b64encode(z.compress(b)).decode()
    except ImportError: print("no zopfli, so it'll come out a little bigger"); return base64.b64encode(zlib.compress(b, 9)).decode()


def rows():
    """the tree list, three numbers each, in the plain order"""
    raw = np.frombuffer(zlib.decompress(base64.b64decode(T["d"])), np.uint8)
    if not T.get("p"): return raw.reshape(-1, 3)
    a = raw.reshape(3, -1).T.copy(); o = 0
    for _, n in T["i"]: a[o:o + n, 0] = np.cumsum(a[o:o + n, 0]); o += n
    return a


def save(): json.dump(R, open(F, "w"), separators=(",", ":"))


a = rows()
if sys.argv[1:] == ["open"]:
    R["trees"] = {"i": T["i"], "d": pack(a.tobytes())}; save(); sys.exit(print(len(a), "trees, plain order"))

from PIL import Image
from scipy.ndimage import gaussian_filter, uniform_filter

nx, ny = int(R["pave"]["w"] * R["pave"]["c"] / CELL), int(R["pave"]["h"] * R["pave"]["c"] / CELL)
W, H = (max(int(k.split("_")[n]) for k in R["packs"]) + 1 for n in (0, 1)); A = np.zeros((H * S, W * S, 3), np.float32)
for k in R["packs"]:
    i, j = map(int, k.split("_")); A[j * S:j * S + S, i * S:i * S + S] = np.asarray(Image.open(f"{WEB}/p/{k}.webp").convert("RGB"))
r, g, b = A[..., 0], A[..., 1], A[..., 2]; L = A.mean(2)
lump = np.sqrt(np.maximum(uniform_filter(L * L, 9) - uniform_filter(L, 9) ** 2, 0))      # a lawn's smooth, the top of a tree isn't
leaf = (gaussian_filter(L, 1.5) < 100) & (gaussian_filter(2 * g - r - b, 1.5) > 12) & (g > r * .98) & (g > b) & (lump > 6)
leaf = gaussian_filter(leaf.astype(np.float32), 1.5) > .5
I = np.pad(leaf.astype(np.int32).cumsum(0).cumsum(1), ((1, 0), (1, 0))); w = int(CELL / M); y, x = (np.arange(ny) * CELL / M).astype(int), (np.arange(nx) * CELL / M).astype(int)
full = (I[np.ix_(y + w, x + w)] - I[np.ix_(y, x + w)] - I[np.ix_(y + w, x)] + I[np.ix_(y, x)]) > .45 * w * w
# same thing, packed smaller: 1 where a square isn't what the three before it would make you guess
q = np.pad(full, ((1, 0), (1, 0))).astype(int); guess = q[:-1, 1:] + q[1:, :-1] + q[:-1, :-1] >= 2
R["canopy"] = {"c": CELL, "w": nx, "h": ny, "d": pack(np.packbits(full ^ guess).tobytes())}
o, X, Y, Z = 0, [], [], []
for _, n in T["i"]:
    v = a[o:o + n]; o += n; v = v[np.lexsort((v[:, 1], v[:, 0]))]; X.append(np.diff(v[:, 0], prepend=np.uint8(0))); Y.append(v[:, 1]); Z.append(v[:, 2])
R["trees"] = {"i": T["i"], "p": 1, "d": pack(np.concatenate(X + Y + Z).astype(np.uint8).tobytes())}; save()
print(len(a), "measured trees,", int(full.sum()), "squares of leaves,", os.path.getsize(F), "bytes")
