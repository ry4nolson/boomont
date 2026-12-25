# tattoos, and the map of where the shirt and shorts are, for somebody who can change clothes (web/wear.js). run it after pack.mjs:
#   python3 ink.py <web/crew> <name> <that person's .json>       needs numpy and pillow
# the .json says what's what:
#   colors: { "shirt": [[r,g,b], ...], "shorts": [...], "other": [...] }  colors to go by. each spot on the picture goes with the closest one
#   shirt, shorts: { "bones": [...], "y": [low, high] }  a spot only counts as clothes if one of these bones moves it, between these heights
#   front, back: { "at": [x, y], "size": [w, h] }  where a print goes, in meters. it's flat, like a transfer
#   ink: [{ "png", "from", "to", "t", "turn", "w", "flip", "shade" }]  a tattoo wraps around the limb between two joints. t is how far down it the middle goes,
#         turn is which way it faces in degrees (0 ahead, 90 their left, 180 back), w is how wide in meters, flip puts the top of it at the hand end
import json, sys, base64, os, numpy as np
from PIL import Image, ImageFilter
crew, name, cfgf = sys.argv[1:4]; cfg = json.load(open(cfgf)); here = os.path.dirname(os.path.abspath(cfgf))
BONES = ["hips", "spine1", "spine2", "spine3", "neck", "head", "shoulderL", "upperL", "foreL", "handL", "fingersL", "shoulderR", "upperR", "foreR", "handR", "fingersR", "thighL", "shinL", "footL", "toeL", "thighR", "shinR", "footR", "toeR"]
d = json.load(open(f"{crew}/{name}.json")); J = np.array(d["J"]).reshape(-1, 3); pic = Image.open(f"{crew}/{name}.webp").convert("RGB"); T = np.asarray(pic).astype(np.float32); H, W = T.shape[:2]
get = lambda l, k, t, n: np.frombuffer(base64.b64decode(l[k]), t).reshape(-1, n)
# every spot on the picture: where on the body it is, which way it faces, which bones move it
POS = np.zeros((H, W, 3), np.float32); NOR = np.zeros((H, W, 3), np.float32); BON = np.zeros((H, W), np.int8); GOT = np.zeros((H, W), bool)
for l in reversed(d["lod"]):      # the far away one first, so the close one wins
    P4 = get(l, "pos", "<i2", 4); P = P4[:, :3] / 12000; N = get(l, "nor", "i1", 4)[:, :3] / 127; uv = get(l, "uv", "<u2", 2) / 65535 * [W, H]; bi = get(l, "bone", "u1", 4); I = get(l, "idx", "<u2", 3)
    for t in I:
        if P4[t[0], 3] > 4: continue      # the old gun boxes
        q = uv[t]; x0, y0 = np.maximum(0, np.floor(q.min(0)).astype(int) - 1); x1, y1 = np.minimum([W - 1, H - 1], np.ceil(q.max(0)).astype(int) + 1); D = (q[1, 0] - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (q[1, 1] - q[0, 1])
        if abs(D) < 1e-6 or x1 < x0 or y1 < y0: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); b = ((gx - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (gy - q[0, 1])) / D; c = ((q[1, 0] - q[0, 0]) * (gy - q[0, 1]) - (gx - q[0, 0]) * (q[1, 1] - q[0, 1])) / D; a = 1 - b - c
        e = 0.7 * np.linalg.norm(q[[1, 2, 0]] - q, axis=1).max() / abs(D); m = np.minimum(np.minimum(a, b), c) >= -e
        w = np.stack([a, b, c], -1)[m]; ys, xs = np.nonzero(m); ys += y0; xs += x0
        POS[ys, xs] = w @ P[t]; NOR[ys, xs] = w @ N[t]; BON[ys, xs] = bi[t[np.argmax(w, 1)], 0]; GOT[ys, xs] = True
print(f"{GOT.mean() * 100:.0f}% of the picture is used")

kinds = list(cfg["colors"]); near = np.stack([np.min([np.linalg.norm(T - np.array(c, np.float32), axis=-1) for c in cfg["colors"][k]], 0) for k in kinds]).argmin(0)
out = np.zeros((H, W, 3), np.uint8); mask = {}; grow = lambda m, n: np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(n))) > 127; shrink = lambda m, n: ~grow(~m, n)
for k in ("shirt", "shorts"):
    q = cfg[k]; m = GOT & (near == kinds.index(k)) & np.isin(BON, [BONES.index(b) for b in q["bones"]]) & (POS[..., 1] > q["y"][0]) & (POS[..., 1] < q["y"][1]); core = grow(shrink(m, 5), 5); m = m & grow(core, 7)      # specks don't count, edges do
    if k == "shirt": m |= GOT & grow(m, 11) & (T.min(-1) > 150) & (T.max(-1) - T.min(-1) < 26)      # where a white hem blurs into whatever's next to it
    mask[k] = shrink(grow(m, 5), 5) ; print(k, f"{mask[k].mean() * 100:.1f}%")
mask["shorts"] &= ~mask["shirt"]
# hems and edges the painter left white. anything that light touching the cloth is cloth
pale = (T.min(-1) > 115) & (T.max(-1) - T.min(-1) < 32)
for n in range(16):
    for k in ("shirt", "shorts"): mask[k] |= grow(mask[k], 3) & pale & ~mask["shirt"] & ~mask["shorts"]
# past the edge of each piece the picture's blank, and blurring from far away drags that in as a light seam. so the cloth runs on a few spots into the blank
for n in range(5):
    taken = GOT | mask["shirt"] | mask["shorts"]
    for k in ("shirt", "shorts"):
        g = grow(mask[k], 3) & ~taken; ys, xs = np.nonzero(g)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            y2, x2 = np.clip(ys + dy, 0, H - 1), np.clip(xs + dx, 0, W - 1); ok = mask[k][y2, x2]; POS[ys[ok], xs[ok]] = POS[y2[ok], x2[ok]]; NOR[ys[ok], xs[ok]] = NOR[y2[ok], x2[ok]]; BON[ys[ok], xs[ok]] = BON[y2[ok], x2[ok]]; T[ys[ok], xs[ok]] = T[y2[ok], x2[ok]]
        mask[k] = mask[k] | g; taken |= g
out[mask["shorts"], 0] = 200; s = mask["shirt"]; out[s, 0] = 50
for code, k, sg in ((100, "front", 1), (150, "back", -1)):
    q = cfg[k]; u = sg * (POS[..., 0] - q["at"][0]) / q["size"][0] + .5; v = (q["at"][1] - POS[..., 1]) / q["size"][1] + .5; m = s & (NOR[..., 2] * sg > .15) & (u > 0) & (u < 1) & (v > 0) & (v < 1) & ~np.isin(BON, [7, 8, 12, 13]); out[m] = np.stack([np.full(m.sum(), code), u[m] * 255, v[m] * 255], -1).astype(np.uint8)
Image.fromarray(out).save(f"{crew}/{name}-wear.webp", lossless=True, quality=100, method=6); d["wear"] = 1; json.dump(d, open(f"{crew}/{name}.json", "w"), separators=(",", ":"))

for q in cfg.get("ink", []):
    im = Image.open(os.path.join(here, q["png"])).convert("RGBA"); a, b = J[BONES.index(q["from"])], J[BONES.index(q["to"])]; L = np.linalg.norm(b - a); up = (a - b) / L * (-1 if q.get("flip") else 1); limb = [BONES.index(x) for x in q.get("bones", [q["from"], q["to"]])]
    rel = POS - (a + (b - a) * q["t"]); y = rel @ up; rad = rel - y[..., None] * up; m = GOT & np.isin(BON, limb) & ~mask["shirt"] & ~mask["shorts"]
    f = np.array([0, 0, 1.]); f -= up * (f @ up); f /= np.linalg.norm(f); left = np.array([1., 0, 0]); left -= up * (left @ up) + f * (left @ f); left /= np.linalg.norm(left); th = np.radians(q["turn"]); mid = f * np.cos(th) + left * np.sin(th); side = np.cross(up, mid)
    h = q["w"] * im.height / im.width; band = m & (np.abs(y) < h / 2); r = np.median(np.linalg.norm(rad[band], axis=-1)); ang = np.arctan2(rad @ side, rad @ mid); u = ang * r / q["w"] + .5; v = .5 - y / h; m &= (u > 0) & (u < 1) & (v > 0) & (v < 1)
    # shrink the art to about the size it'll be first, or thin lines turn to dots
    im = im.convert("RGBa").resize((max(8, round(q["w"] * q.get("px", 900))), max(8, round(h * q.get("px", 900)))), Image.LANCZOS).convert("RGBA"); A = np.asarray(im).astype(np.float32); c = A[np.clip((v[m] * im.height).astype(int), 0, im.height - 1), np.clip((u[m] * im.width).astype(int), 0, im.width - 1)]
    k = c[:, 3:] / 255 * q.get("shade", .88); T[m] = T[m] * (1 - k) + c[:, :3] * k; print(q["png"], f"{m.sum()} spots, limb {r * 100:.1f} cm around the middle")
if cfg.get("ink"): Image.fromarray(T.clip(0, 255).astype(np.uint8)).save(f"{crew}/{name}.webp", quality=88, method=6)
