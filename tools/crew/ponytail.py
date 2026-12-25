# ties somebody's hair back. gathers what's hanging at the back of the neck and hangs a ponytail off of it, on a bone of its own so it swings (people.js).
# run it between pull.js and pack.mjs:  python3 ponytail.py <pulled .json> <pulled .webp> x y z [length in meters]      x y z is where the hair tie goes. needs numpy and pillow
import json, sys, numpy as np
from PIL import Image, ImageFilter
jf, wf = sys.argv[1:3]; X, Y, Z = map(float, sys.argv[3:6]); LEN = float(sys.argv[6]) if len(sys.argv) > 6 else .27; rng = np.random.default_rng(3)
d = json.load(open(jf)); m = d["meshes"][0]; P = np.array(m["pos"]).reshape(-1, 3); uv = np.array(m["uv"]).reshape(-1, 2); im = Image.open(wf).convert("RGB"); T = np.asarray(im).copy(); H, W = T.shape[:2]
c = T[np.clip((uv[:, 1] * H).astype(int), 0, H - 1), np.clip((uv[:, 0] * W).astype(int), 0, W - 1)].astype(int); hair = (c[:, 0] < 165) & (c[:, 0] > c[:, 2] + 8)
s = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
# pull it in toward the tie, more the lower and farther back it is
k = hair * (1 - s(Y, Y + .15, P[:, 1])) * (1 - s(-.10, -.04, P[:, 2])) * (P[:, 1] > Y - .08); P[:, 0] += (X - P[:, 0]) * k * .74; low = hair & (P[:, 2] < -.05) & (P[:, 1] < Y + .01) & (P[:, 1] > Y - .08); P[low, 1] = Y + .01 - (Y + .01 - P[low, 1]) * .2
# hair for it, painted on the blank strip down the side of the picture: strands run top to bottom, the tie's under that, the very bottom stays dark for whatever else uses it
x0 = W - 64; back = c[hair & (P[:, 2] < -.08)]; lo, mid, hi = np.percentile(back, [12, 50, 88], axis=0); n = 900
strand = np.interp(np.linspace(0, 1, 64), np.linspace(0, 1, 26), rng.random(26)); a = np.repeat(strand[None], n, 0) + rng.normal(0, .16, (1, 64)) + .1 * np.sin(np.linspace(0, 40, n))[:, None] * (strand - .5); a = np.clip(a - .25 * np.linspace(1, 0, n)[:, None] ** 8, 0, 1)[..., None]
T[:n, x0:] = np.where(a < .5, lo + (mid - lo) * a * 2, mid + (hi - mid) * (a - .5) * 2).clip(0, 255); T[n:n + 40, x0:] = 24
pos, nor, tuv, idx, wt = [], [], [], [], []
def tube(off, r, length, rings, sides, v0, v1, wave=0, head=0.0):
    b = len(pos)
    for i in range(rings + 1):
        t = i / rings; y = Y - t * length; cx = X + off[0] * t + wave * np.sin(t * 5); cz = Z + off[1] * t - .012 * np.sin(t * np.pi); R = r(t)
        for j in range(sides + 1):
            an = j / sides * 2 * np.pi; q = R * (1 + .08 * np.sin(an * 5 + off[0] * 90)); pos.append([cx + np.sin(an) * q, y, cz + np.cos(an) * q * .72]); nor.append([np.sin(an), .12, np.cos(an)])
            u = (j / sides * 2) % 2; u = 2 - u if u > 1 else u; tuv.append([(x0 + 2 + u * 60) / W, (v0 + (v1 - v0) * t) / H]); h = head or max(0, 1 - t * 5); wt.append(h)
    for i in range(rings):
        for j in range(sides): p = b + i * (sides + 1) + j; q = p + sides + 1; idx.extend([p, q, p + 1, p + 1, q, q + 1])
fat = lambda t: .021 + .024 * np.sin(np.pi * min(1, t * 1.25 + .05)) ** .8 if t < .55 else max(.003, .0455 * (1 - ((t - .55) / .45) ** 1.7))
tube((0, .0), fat, LEN, 12, 10, 6, 880)
for o, l, r in (((-.022, -.004), .94, .017), ((.024, .002), .9, .016), ((.006, -.014), 1.09, .015)): tube(o, lambda t, r=r: max(.002, r * (.7 + 1.1 * t) * (1 - t ** 3)), LEN * l, 9, 6, 40, 860, .004)
Y += .012; tube((0, 0), lambda t: .0265 if 0 < t < 1 else .02, .024, 4, 10, n + 4, n + 34, head=1.0)
b = len(P); names = m["names"]; hb = next(i for i, q in enumerate(names) if q.replace("mixamorig", "") in ("Head",)); names.append("Tail"); tb = len(names) - 1
m["pos"] = P.flatten().tolist() + np.array(pos).flatten().tolist(); nn = np.array(nor); m["nor"] += (nn / np.linalg.norm(nn, axis=1, keepdims=True)).flatten().tolist(); m["uv"] += np.array(tuv).flatten().tolist(); m["idx"] += [i + b for i in idx]
for h in wt: m["bone"] += [tb, hb, 0, 0]; m["wt"] += [1 - h, h, 0, 0]
d["dark"] = [(x0 + 32) / W, .985]; d["tail"] = [X, Y - .012, Z]; json.dump(d, open(jf, "w")); Image.fromarray(T).save(wf, quality=92); print(len(idx) // 3, "triangles of ponytail,", int((k > .05).sum()), "spots pulled back")
