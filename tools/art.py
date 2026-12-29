# cuts the loading screen art down to size and puts it in web/art/. three shapes of each: wide for a phone on its side, full for a computer, tall for a phone held up.
# python3 tools/art.py folder-of-pngs
# needs: pip install pillow. the full size ones stay out of the repo.
# to swap a picture, put the new one in the folder under the same name and run it again. a new scene is a line here and a line in ART in web/index.html.
import os, sys
from PIL import Image
SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web/art")
PAD = 0.06      # extra sky on top, so there's something in the corners when it tilts. ART's css counts on this number
# name: the 16 by 9 one, the wide one if there is one, where the middle of the tall cut goes (0 is left, 1 is right), how much of the width it keeps, and how much to cut off each side
SCENES = {
    "ryan": ("loading-1-ryan.png", None, 0.505, 0.46, 0.032),      # there's little mountains at the edges. beaumont doesn't have any
    "delivery": ("loading-3-delivery-maroon-gold.png", None, 0.59, 0.60),
    "truck": ("loading-2-lifted-truck_1.png", "texas-crime-loading-screen_1.png", 0.50, 0.50),
    "pets": ("loading-4-maloo-and-moon_1.png", "cat-driving-dog-passenger_1.png", 0.49, 0.56),
    "gator": ("loading-5-gator_1.png", "texas-alligator-flooded-underp_1.png", 0.52, 0.46),
    "tower": ("loading-6-guard-tower_1.png", "bored-soldier-guard-tower_1.png", 0.48, 0.50),
    "crowbar": ("loading-7-church-lady_1.png", "texas-church-lady-crowbar_1.png", 0.50, 0.46),
}
def find(n):      # whatever got stuck on the front of the name doesn't matter
    return Image.open(os.path.join(SRC, next(f for f in sorted(os.listdir(SRC)) if f.endswith(n)))).convert("RGB")
def out(im, name, w, q):
    im = im.resize((w, round(w * im.height / im.width)), Image.LANCZOS); p = round(im.height * PAD); big = Image.new("RGB", (w, im.height + p))
    big.paste(im.crop((0, 0, w, 1)).resize((w, p)), (0, 0)); big.paste(im, (0, p)); f = os.path.join(OUT, name + ".webp"); big.save(f, quality=q, method=6); print(name, big.size, os.path.getsize(f) // 1000, "kb")
os.makedirs(OUT, exist_ok=True)
for name, (full, wide, x, keep, *trim) in SCENES.items():
    a = find(full); W, H = a.size; e = round(W * trim[0]) if trim else 0; a = a.crop((e, 0, W - e, H)); W -= e * 2; out(a, name + "-full", 1600, 62)
    out(find(wide) if wide else a.crop((0, 0, W, round(W * 0.45))), name + "-wide", 1440, 58)
    l = round(min(max(x - keep / 2, 0), 1 - keep) * W); out(a.crop((l, 0, l + round(W * keep), H)), name + "-tall", round(1800 * keep), 58)
