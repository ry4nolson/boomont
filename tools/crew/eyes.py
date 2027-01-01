"""some of the meshy people have smudges where their eyes go. this paints eyes on, right on their picture.
python3 eyes.py <web> [name ...]      once each. it paints over whatever's there, so running it again on a rebuilt one is fine
the numbers are centimeters from 7 above their head bone, looking straight at them: left eye across and up, right eye across and up, how wide, how open, what color. needs numpy and pillow"""
import base64, json, os, sys
import numpy as np
from PIL import Image

BROWN, HAZEL, BLUE, DARK = (92, 60, 36), (104, 92, 58), (84, 112, 128), (58, 38, 26)
EYES = {
    "dad": (-3.6, 4.6, 3.2, 4.55, 2.9, 0.95, HAZEL), "polo": (-3.6, 3.1, 2.75, 3.3, 2.8, 0.95, DARK), "jeans": (-3.3, 5.45, 3.5, 5.45, 2.8, 1.12, BLUE), "skirt": (-3.1, 4.9, 3.15, 4.95, 2.7, 0.85, DARK),
    "tee": (-3.1, 4.8, 2.8, 4.9, 2.7, 0.95, HAZEL), "shorts": (-3.4, 4.3, 3.0, 4.3, 2.8, 1.05, DARK), "long": (-2.9, 5.6, 2.9, 5.6, 2.7, 0.9, DARK), "dress": (-3.0, 6.3, 3.3, 6.3, 2.8, 1.05, DARK), "stripes": (-2.9, 5.9, 3.2, 5.9, 2.7, 0.9, DARK),
    "overall": (-3.5, 6.05, 3.1, 6.0, 2.7, 0.9, BLUE), "plant": (-2.7, 4.8, 3.2, 4.9, 2.7, 1.0, BROWN), "sunday": (-3.2, 5.5, 2.8, 5.55, 2.7, 0.95, HAZEL), "track": (-3.0, 4.9, 2.7, 4.8, 2.8, 1.05, BLUE), "suit": (-3.2, 5.15, 2.8, 5.1, 2.7, 0.95, DARK),
    "cop": (-4.35, 3.85, 2.5, 4.35, 2.8, 1.0, BROWN), "hoa": (-3.45, 3.05, 3.1, 3.25, 2.8, 0.95, HAZEL), "ron": (-4.0, 3.75, 2.75, 4.1, 2.8, 0.95, BLUE), "corky": (-3.65, 6.1, 3.55, 6.1, 2.8, 0.95, BLUE), "boss": (-4.0, 2.75, 2.65, 3.3, 2.8, 0.95, DARK),
}
ease = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))


def where(uv, F, w, h):      # which triangle is on each pixel of the picture, and what part of it
    T, B = np.full((h, w), -1), np.zeros((h, w, 3)); xy = uv * [w, h]
    for t, f in enumerate(F):
        a, b, c = xy[f]; x0, y0 = np.maximum(np.floor(np.minimum(np.minimum(a, b), c)).astype(int), 0); x1, y1 = np.minimum(np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1, [w, h]); d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if x0 >= x1 or y0 >= y1 or abs(d) < 1e-9: continue
        x, y = np.meshgrid(np.arange(x0, x1) + 0.5 - a[0], np.arange(y0, y1) + 0.5 - a[1]); v = (x * (c[1] - a[1]) - y * (c[0] - a[0])) / d; u = (y * (b[0] - a[0]) - x * (b[1] - a[1])) / d; ok = (v > -0.35) & (u > -0.35) & (u + v < 1.35); inside = (v >= 0) & (u >= 0) & (u + v <= 1); s = T[y0:y1, x0:x1]; ok &= inside | (s < 0); s[ok] = t; B[y0:y1, x0:x1][ok] = np.stack([1 - u - v, v, u], -1)[ok]
    return T, B


def paint(d, path, spec):
    l = d["lod"][0]; g = lambda k, t, n: np.frombuffer(base64.b64decode(l[k]), t).reshape(-1, n).astype(float); P, N, uv, F = g("pos", np.int16, 4)[:, :3] / 120, g("nor", np.int8, 4)[:, :3] / 127, g("uv", np.uint16, 2) / 65535, g("idx", np.uint16, 3).astype(int); im = Image.open(path); mode = im.mode; px = np.asarray(im.convert("RGBA")).copy(); h, w = px.shape[:2]; J = np.array(d["J"][15:18]) * 100
    P = P - [J[0], J[1] + 7, 0]; lx, ly, rx, ry, wide, tall, iris = spec; c = P[F].mean(1); front = (np.abs(c[:, 1] - (ly + ry) / 2) < 5) & (np.abs(c[:, 0]) < 9) & (N[F].mean(1)[:, 2] > 0); F = F[front]; T, B = where(uv, F, w, h); Y, X = np.nonzero(T >= 0); q = (P[F[T[Y, X]]] * B[Y, X][:, :, None]).sum(1); col = px[Y, X, :3].astype(float) / 255; top = np.percentile(q[(np.abs(q[:, 1] - (ly + ry) / 2) < 0.8) & (np.abs(q[:, 0]) < 5), 2], 70) + 1; tilt = np.arctan2(ry - ly, rx - lx); done = 0
    for ex, ey, side in ((lx, ly, -1), (rx, ry, 1)):
        x, y = q[:, 0] - ex, q[:, 1] - ey; x, y = x * np.cos(tilt) + y * np.sin(tilt), y * np.cos(tilt) - x * np.sin(tilt); ok = (np.abs(x) < 3) & (np.abs(y) < 2.4) & (q[:, 2] > top - 5)
        if not ok.any(): continue
        x, y, k = x[ok], y[ok], col[ok].copy(); near = (np.hypot(x / 2.2, (y + 0.1) / 1.3) > 0.95) & (np.hypot(x / 2.2, (y + 0.1) / 1.3) < 1.35) & (y < 0.2); skin = np.median(k[near], 0) if near.sum() > 8 else np.median(k, 0); r = wide / 2; o = x * side      # o is toward the ear
        lay = lambda c_, a: k.__setitem__(slice(None), k * (1 - np.clip(a, 0, 1)[:, None]) + np.asarray(c_) * np.clip(a, 0, 1)[:, None])
        lay(skin * 0.93, 1 - ease(0.8, 1.25, np.hypot(x / (r * 1.25), (y - 0.02) / (tall * 1.05)))); s = np.clip(x / r, -1, 1); up = tall * 0.56 * (1 - s * s) ** 0.75 + o * 0.05; lo = -tall * 0.44 * (1 - s * s) ** 0.85 + o * 0.05; soft = 0.09; inn = ease(-soft, soft, up - y) * ease(-soft, soft, y - lo) * ease(-soft, soft * 2, r - np.abs(x))
        lay(skin * 0.62, 0.55 * np.exp(-(((y - up - 0.42) / 0.16) ** 2)) * (np.abs(x) < r))      # the fold over it
        lay(skin * 0.7, 0.45 * np.exp(-(((y - lo + 0.1) / 0.14) ** 2)) * (np.abs(x) < r)); white = np.array([0.84, 0.8, 0.77]) * (0.72 + 0.28 * min(1, skin.max() * 1.25)); lay(white, inn); ir = np.array(iris) / 255; e = np.hypot(x, y - 0.03)
        lay(ir * 0.45, inn * (1 - ease(0.56, 0.7, e))); lay(ir * 1.05, inn * (1 - ease(0.4, 0.56, e))); lay([0.03, 0.025, 0.025], inn * (1 - ease(0.2, 0.32, e))); lay(skin * 0.3, inn * 0.55 * ease(0.42, 0.0, up - y)); lay([0.95, 0.95, 0.95], 0.9 * inn * (1 - ease(0.07, 0.2, np.hypot(x + 0.2, y - 0.2))))
        lay(skin * 0.2, 0.92 * np.exp(-(((y - up) / 0.13) ** 2)) * (np.abs(x) < r * 1.03)); col[ok] = k; done += int((inn > 0.5).sum())
    px[Y, X, :3] = np.clip(col * 255 + 0.5, 0, 255).astype(np.uint8); Image.fromarray(px).convert(mode).save(path, quality=86, method=6, exact=True); return done


if __name__ == "__main__":
    web, only = sys.argv[1], sys.argv[2:]; town = {p["name"]: p for p in json.load(open(f"{web}/people.json"))["people"]}
    for n, spec in EYES.items():
        if only and n not in only: continue
        crew = f"{web}/crew/{n}.json"; f = f"{web}/crew/{n}.webp" if os.path.exists(crew) else f"{web}/p/people-{n}.webp"; was = os.path.getsize(f); got = paint(json.load(open(crew)) if os.path.exists(crew) else town[n], f, spec); print(n, got, "pixels of eye,", was // 1024, "to", os.path.getsize(f) // 1024, "KB")
