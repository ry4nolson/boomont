"""the older bodies' hair is strips with black around the edges where it used to be see through, so it left black straps by their ears and a black fringe.
this fills the black in with whatever hair's next to it. python3 fringe.py <web> name ...      needs numpy, scipy and pillow"""
import base64, json, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
from eyes import where

web, names = sys.argv[1], sys.argv[2:]; town = {p["name"]: p for p in json.load(open(f"{web}/people.json"))["people"]}
for n in names:
    crew = f"{web}/crew/{n}.json"; own = os.path.exists(crew); d = json.load(open(crew)) if own else town[n]; path = f"{web}/crew/{n}.webp" if own else f"{web}/p/people-{n}.webp"
    im = Image.open(path); mode = im.mode; px = np.asarray(im.convert("RGBA")).copy(); h, w = px.shape[:2]; l = d["lod"][0]; g = lambda k, t, c: np.frombuffer(base64.b64decode(l[k]), t).reshape(-1, c)
    F = g("idx", np.uint16, 3).astype(int); uv = g("uv", np.uint16, 2) / 65535; grp = g("pos", np.int16, 4)[:, 3]; F = F[(g("bone", np.uint8, 4)[np.arange(len(uv)), g("wt", np.uint8, 4).argmax(1)] == 5)[F].all(1)]
    did = 0
    for k in np.unique(grp[F]):      # every kind of thing on their head is its own number. hair's the gray one, the shader dyes it
        T, B = where(uv, F[(grp[F] == k).all(1)], w, h); on = T >= 0; c = px[:, :, :3].astype(int); lum, gray = c.max(2), c.max(2) - c.min(2) < 14; q = on & (B.min(2) >= 0); share = (gray & (lum > 90))[q].mean() if q.any() else 0; dark = (lum < 60)[q].mean() if q.any() else 0
        print(n, "kind", k, "pixels", int(q.sum()), "hair %.2f black %.2f" % (share, dark), end="")
        if share < 0.45 or dark < 0.01 or gray[q].mean() < 0.97: print(); continue
        good = on & gray & (lum > 95); bad = on & (lum <= 95); i = distance_transform_edt(~good, return_distances=False, return_indices=True); px[bad] = px[i[0][bad], i[1][bad]]; did = 1; print("   filled", int(bad.sum()))
    if did: Image.fromarray(px).convert(mode).save(path, quality=84, method=6, exact=True, alpha_quality=100)
