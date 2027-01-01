"""a light sliver down the middle of a dark shirt. every picture's a bunch of pieces with gaps between them, and from a few steps back the color in the gap bleeds in at the edges.
fills every gap with whatever piece is closest, the alpha too (that's what says shirt, pants or neither).
the same goes for a thin line of neither between a shirt and some pants, when it's the color of cloth and not skin: it goes to whichever one is closer.
python3 gutter.py <web> name ... needs numpy, scipy and pillow"""
import base64, json, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, distance_transform_edt

web, names = sys.argv[1], sys.argv[2:]
for p in json.load(open(f"{web}/people.json"))["people"]:
    if p["name"] not in names: continue
    path = f"{web}/p/people-{p['name']}.webp"; im = Image.open(path).convert("RGBA"); a = np.asarray(im).copy(); h, w = a.shape[:2]; m = Image.new("L", (w * 2, h * 2)); d = ImageDraw.Draw(m)
    for l in p["lod"]:
        U = np.frombuffer(base64.b64decode(l["uv"]), np.uint16).reshape(-1, 2) / 65535 * [w * 2, h * 2]; F = np.frombuffer(base64.b64decode(l["idx"]), np.uint16).reshape(-1, 3)
        for t in F: d.polygon([tuple(U[i]) for i in t], fill=255, outline=255)
    used = np.asarray(m).reshape(h, 2, w, 2).max((1, 3)) > 0; i = distance_transform_edt(~used, return_distances=False, return_indices=True); b = a[i[0], i[1]]; al = b[..., 3].astype(int); s = b[..., :3].astype(int).sum(2); thin = (al > 172) & (al < 236) & (b[..., 0] / np.maximum(s, 1) < .365) & (s > 260) & binary_dilation(al > 235, iterations=7) & binary_dilation(al < 173, iterations=7); k = distance_transform_edt((al > 172) & (al < 236), return_distances=False, return_indices=True); b[..., 3] = np.where(thin, b[..., 3][k[0], k[1]], b[..., 3])
    off = (np.abs(b[..., 3].astype(int) - a[..., 3]) > 20).sum()
    print(p["name"], "gaps", round(1 - used.mean(), 2), "changed", int(off), "thin", int(thin.sum())); Image.fromarray(b, "RGBA").save(path, quality=84, method=6, exact=True)
