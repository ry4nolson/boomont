# cuts the loading screen art down to size and puts it in web/art/. three shapes of each: wide for a phone on its side, full for a computer, tall for a phone held up.
# python3 tools/art.py folder-of-pngs
# needs: pip install pillow numpy. the full size ones stay out of the repo.
# to swap a picture, put the new one in the folder under the same name and run it again. a new scene is a line here and a line in ART in web/index.html.
import os, sys
import numpy as np
from PIL import Image, ImageFilter
SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web/art")
PAD = 0.06      # extra sky on top, so there's something in the corners when it tilts. ART's css counts on this number
TALL = 0.7      # how wide the tall one is next to how high. wider than any phone, so a tablet held up gets sky too
FEET = 0.83      # how far down the tall one the bottom of whatever's standing there goes. the loading bar's under it
# name: the 16 by 9 one, the wide one if there is one, then for the tall cut: where the middle goes (0 is left, 1 is right), how much of the width it keeps, how far down the feet or tires are, and the sky. last is how much to cut off each side
# what's touching the top edge, left to right. HEADS can't go in the sky over it. CUT is clouds, smoke and trees that run off the top, so they have to keep going: how far up, and how much they lean. PUFF is the big orange cloud
HEADS = {"pets": [(.05, .345), (.66, .90)], "gator": [(.46, .52)], "tower": [(.29, .40)], "crowbar": [(.45, .54)], "truck": [(.46, .54)]}
CUT = {"delivery": [(.30, .42, 60, 2), (.68, .82, 150, 4)], "crowbar": [(.19, .38, 60, 2), (.74, .90, 220, 0)], "truck": [(.27, .42, 60, 2)], "pets": [(.345, .46, 50, 2), (.73, .785, 50, 2)], "tower": [(.13, .29, 130, 4), (.77, .90, 70, 2)]}
PUFF = {"pets": [(.09, 130), (.15, 105), (.20, 120), (.25, 80), (.285, 48)]}
SCENES = {
    "ryan": ("loading-1-ryan.png", None, 0.50, 0.62, 0.775, "streaks", 0.032),      # there's little mountains at the edges. beaumont doesn't have any
    "delivery": ("loading-3-delivery-maroon-gold.png", None, 0.565, 0.70, 0.76, "streaks"),
    "truck": ("loading-2-lifted-truck_1.png", "texas-crime-loading-screen_1.png", 0.505, 0.68, 0.78, "streaks"),
    "pets": ("loading-4-maloo-and-moon_1.png", "cat-driving-dog-passenger_1.png", 0.47, 0.74, 0.76, "streaks"),
    "gator": ("loading-5-gator_1.png", "texas-alligator-flooded-underp_1.png", 0.51, 0.66, 0.72, "storm"),
    "tower": ("loading-6-guard-tower_1.png", "bored-soldier-guard-tower_1.png", 0.48, 0.66, 0.78, "haze"),
    "crowbar": ("loading-7-church-lady_1.png", "texas-church-lady-crowbar_1.png", 0.49, 0.62, 0.785, "streaks"),
}
def find(n):      # whatever got stuck on the front of the name doesn't matter
    return Image.open(os.path.join(SRC, next(f for f in sorted(os.listdir(SRC)) if f.endswith(n)))).convert("RGB")
def out(im, name, w, q):
    im = im.resize((w, round(w * im.height / im.width)), Image.LANCZOS); p = round(im.height * PAD); big = Image.new("RGB", (w, im.height + p))
    big.paste(im.crop((0, 0, w, 1)).resize((w, p)), (0, 0)); big.paste(im, (0, p)); f = os.path.join(OUT, name + ".webp"); big.save(f, quality=q, method=6); print(name, big.size, os.path.getsize(f) // 1000, "kb")
# the pictures were drawn wide, so held up there's nothing over anybody's head. this makes more sky out of the sky that's there
def soft(a, r): return np.asarray(Image.fromarray(np.clip(a, 0, 255).astype("uint8")).filter(ImageFilter.GaussianBlur(r)), float)
def step(a, lo, hi): t = np.clip((a - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t)
def streaks():      # the torn up little clouds, cut out of the ryan one. how much of each dot is cloud
    a = np.asarray(find(SCENES["ryan"][0]), float); return [step(a[t:b, l:r, 0] - a[t:b, l:r, 2], 0, 90) for l, t, r, b in ((610, 14, 1180, 162), (1480, 76, 1860, 150), (1430, 190, 1690, 244))]
def more_sky(a, n, kind, heads, cut, puff):
    W = a.shape[1]; y = np.arange(n)[::-1, None, None] + 1.0      # how far over the old top edge
    was = a; a = a.copy(); full = np.ones((1, W, 1)); xs = np.arange(W)
    for l, r in heads + [c[:2] for c in cut]:      # plain sky across the gap, from what's on either side. if one side's off the picture, just the other one
        full[0, :, 0] *= 1 - step(xs, l - 40, l) * (1 - step(xs, r, r + 40)); i, j = max(l, 0), min(r, W); t = np.linspace(0, 1, j - i)[:, None]; L = a[:3, i - 9:i].mean((0, 1)) if i >= 9 else None; R = a[:3, j:j + 9].mean((0, 1)) if j <= W - 9 else None
        a[:3, i:j] = (R if L is None else L) * (1 - t) + (L if R is None else R) * t
    if kind == "storm":      # clouds on top of clouds: the dark ones off to the left, bigger, faded into a mirror of what's there
        big = Image.fromarray(STORM).resize((W, n), Image.LANCZOS).transpose(Image.FLIP_LEFT_RIGHT); m = a[:n][::-1] if n <= 150 else np.concatenate([np.zeros((n - 150, W, 3)), a[:150][::-1]]); k = np.maximum(step(y, 15, 140), (1 - full) * step(y, 0, 12)); return np.asarray(big, float) * k + m * (1 - k)
    row = np.repeat(a[:3].mean(0)[None], 9, 0); flat = np.median(a[:3].reshape(-1, 3), 0); up = np.zeros((n, W, 3)); levels = [row[0]] + [soft(np.pad(row, ((0, 0), (600, 600), (0, 0)), "edge"), r)[4, 600:-600] for r in (6, 20, 60, 160)]; at = [0, 12, 40, 110, 260]
    for i in range(4): k = step(y, at[i], at[i + 1]); here = (y[:, 0, 0] > at[i]) & (y[:, 0, 0] <= at[i + 1]); up[here] = (levels[i] * (1 - k) + levels[i + 1] * k)[here]
    k = step(y, 110, 420); up = np.where(y > 260, levels[4], up) * (1 - k) + flat * k; up *= 1 - 0.34 * step(y, 100, n)      # darker the higher it goes, so the name reads
    up += np.random.default_rng(409).normal(0, 2.2, (n, W, 1)); tone = np.array([240, 166, 78] if kind == "streaks" else [240, 190, 104.]); thick = 0.95 if kind == "streaks" else 0.5
    for c, cx, h, size, flip in ((0, .30, .17, 1.25, 1), (1, .70, .13, 1.3, 0), (2, .60, .36, 1.5, 1), (1, .33, .48, 1.2, 1), (0, .69, .66, 1.2, 0), (2, .30, .80, 1.6, 0)):
        m = CLOUDS[c][:, ::-1] if flip else CLOUDS[c]; m = np.asarray(Image.fromarray((m * 255).astype("uint8")).resize((round(m.shape[1] * size), round(m.shape[0] * size)), Image.LANCZOS), float) / 255 * thick
        x, t = round(cx * W - m.shape[1] / 2), round(n * (1 - h) - m.shape[0] / 2); l, r, b = max(x, 0), min(x + m.shape[1], W), min(t + m.shape[0], n); t0 = max(t, 0); m = m[t0 - t:b - t, l - x:r - x, None]; up[t0:b, l:r] = up[t0:b, l:r] * (1 - m) + tone * (1 - 0.25 * h) * m
    for cx, rad in puff:      # flat orange with a lit edge, same as the rest of it
        d = np.hypot(xs[None, :] - cx, y[:, :, 0] * 1.15)[..., None]; up = np.where(d < rad, np.array([250, 104, 40.]), up)
    for l, r, high, lean in cut:
        high = min(high, n); d = np.arange(high)[::-1, None]; x = xs[None] - d * lean; m = was[d, np.clip(x, 0, W - 1)]; k = (step(x, l - 15, l + 15) * (1 - step(x, r - 15, r + 15)) * (1 - step(d, high * .45, high)))[..., None]; up[-high:] = up[-high:] * (1 - k) + m * k      # a mirror, leaned over so it keeps going the way it was going
    return up
def tall(a, x, keep, feet, kind, name):
    W, H = a.size; w = round(W * keep); l = round(min(max(x - keep / 2, 0), 1 - keep) * W); h = round(w / TALL); a = np.asarray(a.crop((l, 0, l + w, H)), float); top = round(h * FEET - H * feet); low = max(h - top - H, 0)
    return Image.fromarray(np.clip(np.concatenate([more_sky(a, top, kind, *[[(round(q[0] * W) - l, *q[1:]) if what is PUFF else (round(q[0] * W) - l, round(q[1] * W) - l, *q[2:]) for q in what.get(name, [])] for what in (HEADS, CUT, PUFF)]), a[:h - top], np.repeat(a[-1:], low, 0)]), 0, 255).astype("uint8"))
CLOUDS = streaks(); STORM = np.asarray(find(SCENES["gator"][0]).crop((0, 0, 720, 190)))
os.makedirs(OUT, exist_ok=True)
for name, (full, wide, x, keep, feet, sky, *trim) in SCENES.items():
    a = find(full); W, H = a.size; e = round(W * trim[0]) if trim else 0; a = a.crop((e, 0, W - e, H)); W -= e * 2; out(a, name + "-full", 1600, 62)
    out(find(wide) if wide else a.crop((0, 0, W, round(W * 0.45))), name + "-wide", 1440, 58)
    im = tall(a, x, keep, feet, sky, name).resize((1120, round(1120 / TALL)), Image.LANCZOS); f = os.path.join(OUT, name + "-tall.webp"); im.save(f, quality=56, method=6); print(name + "-tall", im.size, os.path.getsize(f) // 1000, "kb")      # no PAD, there's plenty of sky
