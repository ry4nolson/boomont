# makes web/m/leaves.webp (four pictures: two bunches of oak, a pine limb end, a palm frond), web/m/bark.webp and web/m/turf.webp
# out of poly haven's scans. cc0, listed in CREDITS.md.
# python3 tools/plants/sheet.py <folder to keep the downloads in>          needs pillow, numpy, scipy
import json, math, os, random, sys, urllib.request
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

KEEP = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../web/m"); os.makedirs(KEEP, exist_ok=True)
rnd = random.Random(409)

def get(asset, part):
    at = os.path.join(KEEP, f"{asset}-{part}.png")
    if not os.path.exists(at):
        ask = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "game-build"})).read()
        f = json.loads(ask(f"https://api.polyhaven.com/files/{asset}"))[part]["1k"]
        open(at, "wb").write(ask((f.get("png") or f["jpg"])["url"]))
    return Image.open(at)
def gray(im):
    a = np.asarray(im); return (a >> 8 if a.dtype == np.uint16 else a[..., 0] if a.ndim == 3 else a).astype(np.uint8)
def cutouts(asset, col, alpha, box, least):
    """every separate thing in a scan, as its own little picture"""
    c, a = np.asarray(get(asset, col).convert("RGB")), gray(get(asset, alpha)); x0, y0, x1, y1 = [int(v * 1024) for v in box]; c, a = c[y0:y1, x0:x1], a[y0:y1, x0:x1]
    lab, n = ndimage.label(ndimage.binary_opening(a > 110)); l = []
    for i, s in enumerate(ndimage.find_objects(lab)):
        m = lab[s] == i + 1
        if m.sum() < least: continue
        l.append(Image.fromarray(np.dstack([c[s], np.where(ndimage.binary_dilation(m), a[s], 0)]).astype(np.uint8), "RGBA"))
    return l
def stand(im):
    """turn it so it's longest up and down"""
    y, x = np.nonzero(np.asarray(im)[..., 3] > 128); w, v = np.linalg.eigh(np.cov(np.stack([x, y]))); d = v[:, 1]
    r = im.rotate(-math.degrees(math.atan2(d[0], d[1])), Image.BICUBIC, expand=True); return r.crop(r.getbbox())
def dim(im, k):
    a = np.asarray(im).astype(np.float32); a[..., :3] *= k; return Image.fromarray(a.clip(0, 255).astype(np.uint8), "RGBA")
def put(sheet, im, x, y, long, ang, k):
    """x, y is where the stem end goes"""
    s = long / im.height; q = im.resize((max(2, round(im.width * s)), max(2, round(long))), Image.LANCZOS); pad = Image.new("RGBA", (q.width, q.height * 2)); pad.paste(q, (0, 0)); q = dim(pad.rotate(ang, Image.BICUBIC, expand=True), k)
    sheet.alpha_composite(q, (max(0, round(x - q.width / 2)), max(0, round(y - q.height / 2)))) if 0 <= x - q.width / 2 and 0 <= y - q.height / 2 and x + q.width / 2 < sheet.width and y + q.height / 2 < sheet.height else None
def bleed(im, fill):
    """the clear parts get the color of whatever's next to them, or shrinking it puts a dark edge on every leaf"""
    a = np.asarray(im).astype(np.float32); c, al = a[..., :3] * (a[..., 3:] / 255), a[..., 3:] / 255; o, w = c.copy(), al.copy()
    for s in (1, 3, 9, 30): b, k = ndimage.gaussian_filter(c, (s, s, 0)), ndimage.gaussian_filter(al, (s, s, 0)); miss = np.clip(1 - w, 0, 1); o += b * miss; w += k * miss
    o = np.where(w > .02, o / np.maximum(w, .02), fill); return np.dstack([np.where(al > .9, a[..., :3], o), a[..., 3:]]).clip(0, 255).astype(np.uint8)

S, B = 512, 1024                                     # drawn twice as big and shrunk
leaves = [stand(q) for q in cutouts("island_tree_01", "leaves_diff", "leaves_alpha", (0, 0, .85, 1), 3000)]
print(len(leaves), "leaves")
def oak(seed):
    r = random.Random(seed); im = Image.new("RGBA", (B, B)); d = ImageDraw.Draw(im); tips = []
    for i in range(12):                               # twigs out from the middle, forked, some longer than others so the edge isn't round
        a = i / 12 * math.tau + r.random() * .4; L = B * (.24 + .23 * r.random()); x = y = B / 2; pts = [(x, y)]
        for k in range(5): a += (r.random() - .5) * .5; x += math.cos(a) * L / 5; y += math.sin(a) * L / 5; pts.append((x, y)); tips.append((x, y, a, k))
        d.line(pts, fill=(70, 56, 44, 255), width=7); 
        for k in (1, 2, 3, 4):
            b = a + r.choice((-1, 1)) * (.5 + r.random() * .5); l = L * .34; e = (pts[k][0] + math.cos(b) * l, pts[k][1] + math.sin(b) * l); d.line([pts[k], e], fill=(78, 62, 48, 255), width=4)
            for t in (.4, .7, 1): tips.append((pts[k][0] + math.cos(b) * l * t, pts[k][1] + math.sin(b) * l * t, b, 4))
    tips += [(B / 2 + math.cos(i) * 16 * (i % 4), B / 2 + math.sin(i) * 16 * (i % 4), i, 0) for i in range(14)]
    for layer, (n, k) in enumerate(((5, .4), (6, .68), (6, 1.0))):
        for x, y, a, q in r.sample(tips, len(tips)):
            for i in range(n):
                f = a + (r.random() - .5) * 3; j = 40; put(im, r.choice(leaves), x + (r.random() - .5) * j, y + (r.random() - .5) * j, 34 + r.random() * 21, -math.degrees(f) - 90, k * (.85 + r.random() * .35))
    return im.resize((S, S), Image.LANCZOS)
def pine():
    """tufts of long needles on the ends of twigs, with a few scanned ones on top so it isn't all straight lines"""
    warm = lambda q: (lambda a: (a[a[..., 3] > 128][:, 1].mean() - a[a[..., 3] > 128][:, 2].mean()))(np.asarray(q).astype(float))
    tw = [q for q in (stand(q) for q in cutouts("pine_tree_01", "twig_diff", "twig_alpha", (.02, .03, .23, .45), 1500) + cutouts("pine_tree_01", "twig_diff", "twig_alpha", (.64, .33, .96, .53), 1500)) if warm(q) > 14]
    r = random.Random(5); im = Image.new("RGBA", (B, B)); d = ImageDraw.Draw(im); sp = [(B / 2, B / 2, 0)]
    for i in range(9):
        a = i / 9 * math.tau + r.random() * .5; L = B * (.13 + .17 * r.random()); e = (B / 2 + math.cos(a) * L, B / 2 + math.sin(a) * L); d.line([(B / 2, B / 2), e], fill=(96, 72, 52, 255), width=9); sp.append((*e, a))
    for k in (.45, .75, 1.05):
        for x, y, a in r.sample(sp, len(sp)):
            for i in range(46):
                f = a + r.gauss(0, 1.1) if (x, y) != (B / 2, B / 2) else r.random() * math.tau; l = B * (.11 + r.random() * .07); v = k * (.7 + r.random() * .5); g = (92, 112, 50) if r.random() > .07 else (140, 104, 56); m = (x + math.cos(f) * l * .55, y + math.sin(f) * l * .55 + 3); e = (x + math.cos(f) * l, y + math.sin(f) * l + 14)
                d.line([(x, y), m, e], fill=(*[int(q * v) for q in g], 255), width=5)
    for x, y, a in sp[1:]: put(im, r.choice(tw), x, y, 170, -math.degrees(a) - 90, 1.3)
    return im.resize((S, S), Image.LANCZOS)
def palm():
    im = Image.new("RGBA", (B, B)); d = ImageDraw.Draw(im); r = random.Random(3); x0 = B / 2
    for lay in (.55, 1):
        for i in range(32):
            t = i / 32; y = 10 + t * (B - 190); w = B * .44 * math.sin(math.pi * (.16 + t * .78)) * (.82 + r.random() * .25)
            for k in (-1, 1):
                v = lay * (.7 + r.random() * .5); drop = (30 + w * .55) * (.75 + r.random() * .5); at = lambda q: (x0 + k * w * q, y + drop * q ** 1.5); g = tuple(int(q * v) for q in ((104, 122, 52) if r.random() > .06 else (150, 128, 70))); n = 8
                up, dn = [(at(j / n)[0], at(j / n)[1] - 7 * math.sin(math.pi * (.12 + .88 * j / n))) for j in range(n + 1)], [(at(j / n)[0], at(j / n)[1] + 7 * math.sin(math.pi * (.12 + .88 * j / n))) for j in range(n + 1)]
                d.polygon(up + dn[::-1], fill=(*g, 255)); d.line([at(j / n) for j in range(n)], fill=(*[min(255, int(q * 1.3)) for q in g], 255), width=3)
    d.line([(x0, 10), (x0, B)], fill=(150, 146, 84, 255), width=14); return im.resize((S, S), Image.LANCZOS)
sheet = Image.new("RGBA", (S * 2, S * 2))
for i, q in enumerate((oak(1), oak(2), pine(), palm())): sheet.paste(q, (i % 2 * S, i // 2 * S))
a = bleed(sheet, (80, 90, 50)); print("filled", [(a[y:y + S, x:x + S, 3] > 128).mean().round(2) for y in (0, S) for x in (0, S)])
Image.fromarray(a, "RGBA").save(os.path.join(OUT, "leaves.webp"), quality=82, alpha_quality=80, method=6, exact=True)
Image.fromarray(a, "RGBA").save(os.path.join(KEEP, "leaves.png"))

# bark, gray, so the tree's own color goes through. it already repeats
b = get("bark_brown_02", "Diffuse").convert("L").resize((512, 512), Image.LANCZOS); v = np.asarray(b).astype(np.float32); v = 128 + (v - v.mean()) * (44 / v.std()); Image.fromarray(v.clip(0, 255).astype(np.uint8)).save(os.path.join(OUT, "bark.webp"), quality=78, method=6)

# grass, side on. eight tufts of lawn on top, eight of what grows where nobody mows underneath
def turf():
    C = 256; im = Image.new("RGBA", (C * 8, C * 2)); r = random.Random(8); one = [q for q in cutouts("grass_bermuda_01", "Diffuse", "Alpha", (0, 0, .87, 1), 900) if (lambda a: a[..., 1][a[..., 3] > 128].mean() > a[..., 0][a[..., 3] > 128].mean() + 6)(np.asarray(q).astype(float))]; blade = [stand(q) for q in cutouts("grass_medium_02", "Diffuse", "Alpha", (0, 0, 1, .9), 3000)]; blade = [q for q in blade if q.height > q.width * 5]; print(len(one), len(blade), "grass bits")
    for c in range(16):
        row, x0 = c // 8, c % 8 * C; cell = Image.new("RGBA", (C, C))
        for k in (.7, .85, 1.0):
            for i in range(9 if row else 11):
                a = r.gauss(0, 20 if row else 27); h = C * (.5 + r.random() * .42) * (1 - abs(a) / 130) * (1 if row else .92); q = r.choice(blade); q = q if r.random() < .5 else q.transpose(Image.FLIP_LEFT_RIGHT); w = max(9, C * (.05 if row else .062) * (.7 + r.random() * .6))
                q = q.resize((round(w), round(h)), Image.LANCZOS); pad = Image.new("RGBA", (q.width, q.height * 2)); pad.paste(q, (0, 0)); g = np.asarray(pad).astype(np.float32); g[..., :3] = g[..., :3] * .35 + np.array([92, 104, 46]) * (.65 + .1 * r.random()) if r.random() > .1 else g[..., :3]; q = dim(Image.fromarray(g.clip(0, 255).astype(np.uint8), "RGBA").rotate(-a, Image.BICUBIC, expand=True), k * (.85 + r.random() * .4))
                x, y = C / 2 + (r.random() - .5) * C * (.3 if row else .5) - q.width / 2, C - 2 - q.height / 2; X, Y = round(x), round(y); l, t = max(0, 4 - X), max(0, 4 - Y); e, f = min(q.width, C - 4 - X), min(q.height, C - Y)
                if e > l and f > t: cell.alpha_composite(q.crop((l, t, e, f)), (X + l, Y + t))
            if not row:
                for i in range(2): q = r.choice(one); h = C * (.35 + r.random() * .25); q = dim(q.resize((round(q.width * h / q.height), round(h)), Image.LANCZOS), k * 1.1); X = round(C / 2 + (r.random() - .5) * C * .4 - q.width / 2); l, e = max(0, 4 - X), min(q.width, C - 4 - X); cell.alpha_composite(q.crop((l, 0, e, q.height)), (X + l, C - q.height))
        im.paste(cell, (x0, row * C))
    return im.resize((1024, 256), Image.LANCZOS)
t = bleed(turf(), (90, 100, 50)); print("turf filled", (t[:128, :, 3] > 128).mean().round(2), (t[128:, :, 3] > 128).mean().round(2)); Image.fromarray(t, "RGBA").save(os.path.join(OUT, "turf.webp"), quality=80, alpha_quality=80, method=6, exact=True); Image.fromarray(t, "RGBA").save(os.path.join(KEEP, "turf.png"))
for f in ("leaves", "bark", "turf"): print(f, os.path.getsize(os.path.join(OUT, f + ".webp")) // 1024, "kb")
for n, c in (("leaves", a), ("turf", t)): m = c[..., 3] > 128; print(n, "average", c[m][:, :3].mean(0).round())
