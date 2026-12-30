"""the meshy people's pants start out shirt colored right under the shirt, so there's little teeth hanging out below it. finds shirt that's inside of the hem and below it, and points it at a plain bit of the pants.
python3 hems.py <web> name ...   after dyed.py. safe to run twice.   needs numpy and pillow"""
import base64, json, sys
import numpy as np
from PIL import Image

web = sys.argv[1]; whole = json.load(open(f"{web}/people.json")); town = {p["name"]: p for p in whole["people"]}; TYPE = dict(pos=(np.int16, 4), nor=(np.int8, 4), uv=(np.uint16, 2), bone=(np.uint8, 4), wt=(np.uint8, 4)); BINS = 40
for n in sys.argv[2:]:
    p = town[n]; a = np.asarray(Image.open(f"{web}/p/people-{n}.webp")).astype(np.float32); h, w = a.shape[:2]; hip = np.array(p["J"][:3])
    for L, l in enumerate(p["lod"]):
        A = {k: np.frombuffer(base64.b64decode(l[k]), t).reshape(-1, c) for k, (t, c) in TYPE.items()}; F = np.frombuffer(base64.b64decode(l["idx"]), np.uint16).reshape(-1, 3).astype(int); P = A["pos"][:, :3] / 12000; uv = A["uv"] / 65535; at = lambda q: a[np.clip((q[:, 1] * h).astype(int), 0, h - 1), np.clip((q[:, 0] * w).astype(int), 0, w - 1)]
        arm = ((A["bone"] > 6) & (A["bone"] < 16) & (A["bone"] != 11)) * A["wt"].astype(int); arm = arm.sum(1) > 60; mid = uv[F].mean(1); px = at(mid); c = P[F].mean(1); body = ~arm[F].any(1) & (c[:, 1] < hip[1] + .12) & (c[:, 1] > hip[1] - .3)
        # a tooth can be half and half, so ask in seven places
        S = np.array([[1, 1, 1], [4, 1, 1], [1, 4, 1], [1, 1, 4], [3, 3, .5], [.5, 3, 3], [3, .5, 3]], float); S /= S.sum(1, keepdims=True); most = np.max([at(np.einsum("k,tkx->tx", s, uv[F]))[:, 3] for s in S], 0) > 235; shirt = body & (px[:, 3] > 235); some = body & most; leg = body & (px[:, 3] > 135) & (px[:, 3] < 172)
        near = lambda q: ((np.arctan2(q[:, 0], q[:, 2] - hip[2]) / (2 * np.pi) % 1) * BINS).astype(int) % BINS; v = P[F[shirt]].reshape(-1, 3); r, b = np.hypot(v[:, 0], v[:, 2] - hip[2]), near(v); low = v[:, 1].min(); R, Y = np.full(BINS, np.nan), np.full(BINS, np.nan)
        for i in range(BINS):
            k = np.isin(b, [(i + d) % BINS for d in (-1, 0, 1)]) & (v[:, 1] < low + .1)
            if k.any(): R[i] = np.percentile(r[k], 92); Y[i] = np.percentile(v[k & (r > R[i] - .012), 1], 8)
        rc, bc = np.hypot(c[:, 0], c[:, 2] - hip[2]), near(c); far = np.hypot(P[F][..., 0], P[F][..., 2] - hip[2]).max(1); bad = np.nonzero(some & (far < R[bc] - .004) & (rc < R[bc] - .009) & (P[F][..., 1].min(1) < Y[bc] - .003) & (c[:, 1] < Y[bc] + .006))[0]; print(n, "far" if L else "near", len(bad), "of", len(F))
        if not len(bad): continue
        # which bit of the pants: the closest triangle that's a plain one
        plain = np.nonzero(leg & ~some)[0]; go = plain[((c[bad][:, None] - c[plain][None]) ** 2).sum(2).argmin(1)]; v = F[bad].ravel(); F[bad] = len(P) + np.arange(len(v)).reshape(-1, 3); A = {k: np.concatenate([x, x[v]]) for k, x in A.items()}; A["uv"][len(P):] = np.repeat(mid[go] * 65535, 3, 0).round().astype(np.uint16)
        used, F = np.unique(F, return_inverse=True)
        for k, x in A.items(): l[k] = base64.b64encode(x[used].tobytes()).decode()
        l["idx"] = base64.b64encode(F.reshape(-1).astype(np.uint16).tobytes()).decode(); l["n"] = len(used)
json.dump(whole, open(f"{web}/people.json", "w"), separators=(",", ":"))
