"""the plain dress had her hair's shadow, and some of her hair, baked onto the back of it. nobody could see till somebody picked her dress with shorter hair.
finds the dress up top (it's its own piece, the locs are theirs), and paints whatever's dark on it back to plain cloth that can be dyed.
python3 back.py <web>. needs numpy, scipy and pillow"""
import base64, json, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, gaussian_filter

web = sys.argv[1]; p = next(p for p in json.load(open(f"{web}/people.json"))["people"] if p["name"] == "dress"); l = p["lod"][0]
get = lambda k, t, c: np.frombuffer(base64.b64decode(l[k]), t).reshape(-1, c).astype(float); P = get("pos", np.int16, 4)[:, :3]; U = get("uv", np.uint16, 2) / 65535; F = np.frombuffer(base64.b64decode(l["idx"]), np.uint16).reshape(-1, 3).astype(int)
_, at = np.unique(P, axis=0, return_inverse=True); at = at.ravel(); up = list(range(at.max() + 1))
def of(i):
    while up[i] != i: up[i] = up[up[i]]; i = up[i]
    return i
for t in at[F]: up[of(t[1])] = of(t[0]); up[of(t[2])] = of(t[0])
own = np.array([of(i) for i in at]); y = P[:, 1] / P[:, 1].max(); top = {r: y[own == r].max() for r in np.unique(own)}; low = {r: y[own == r].min() for r in top}
mine = [r for r in top if .8 < top[r] < .93 and (own == r).sum() > 80]; print({r: (round(low[r], 2), round(top[r], 2), int((own == r).sum())) for r in mine})
path = f"{web}/p/people-dress.webp"; a = np.asarray(Image.open(path).convert("RGBA")).astype(float).copy(); h, w = a.shape[:2]; m = Image.new("L", (w, h)); d = ImageDraw.Draw(m)
for t in F:
    if own[t[0]] in mine and y[t].mean() > .68: d.polygon([tuple(U[i] * [w, h]) for i in t], fill=255)
def paint(m, dark, clean, al):
    on = binary_dilation(np.asarray(m) > 0, iterations=2); s = a[..., :3].sum(2); tone = np.median(a[on & clean(s)][:, :3], 0); bad = on & dark(s); k = np.clip(gaussian_filter(binary_dilation(bad, iterations=3).astype(float), 1.5) * 1.6, 0, 1)[..., None] * on[..., None]
    print("painted", int(bad.sum()), "of", int(on.sum()), tone); a[..., :3] = a[..., :3] * (1 - k) + tone * k; a[..., 3] = np.where(k[..., 0] > .5, al, a[..., 3])
paint(m, lambda s: (s < 560) | (a[..., 3] < 235), lambda s: (s > 600) & (a[..., 3] > 235), 255)
# the back of her neck's got hair on it too
face = own[np.argmax(P[:, 2] * (np.abs(P[:, 1] / 12000 - 1.52) < .03))]; m = Image.new("L", (w, h)); d = ImageDraw.Draw(m)
for t in F:
    if own[t[0]] == face and 1.3 < P[t, 1].mean() / 12000 < 1.5 and np.abs(P[t, 0]).max() < 1100 and P[t, 2].mean() / 12000 < .1: d.polygon([tuple(U[i] * [w, h]) for i in t], fill=255)
red = a[..., 0] / np.maximum(1, a[..., :3].sum(2)); paint(m, lambda s: (s < 235) | (red < .42), lambda s: (s > 260) & (s < 420) & (red > .44), 204)
Image.fromarray(np.rint(a).astype(np.uint8), "RGBA").save(path, quality=92, method=6, exact=True)
