"""some of the newest people's shirts end in teeth and little white dashes, because that line's only painted on. finds where the shirt quits all the way around, smooths that out, slices everybody's middle along it,
and anything on the wrong side of the cut gets pointed at a plain bit of the right cloth.
python3 hemline.py <web> name ...   after dyed.py and gutter.py. needs numpy, scipy and pillow"""
import base64, json, sys
import numpy as np
from PIL import Image
from scipy.ndimage import minimum_filter, uniform_filter
from scipy.spatial import cKDTree

web = sys.argv[1]; whole = json.load(open(f"{web}/people.json")); town = {p["name"]: p for p in whole["people"]}; TYPE = dict(pos=(np.int16, 4), nor=(np.int8, 4), uv=(np.uint16, 2), bone=(np.uint8, 4), wt=(np.uint8, 4)); BINS = 32
G = np.array([(i / 10, j / 10, 1 - i / 10 - j / 10) for i in range(11) for j in range(11 - i)]) * .98 + .0067
for n in sys.argv[2:]:
    p = town[n]; a = np.asarray(Image.open(f"{web}/p/people-{n}.webp").convert("RGBA")).astype(float); h, w = a.shape[:2]; J = np.array(p["J"]).reshape(-1, 3)[0]; J = J / (12000 if abs(J[1]) > 10 else 1); line = None; kind = np.where(a[..., 3] > 235, 1, np.where(a[..., 3] < 173, -1, 0)); tone = a[..., :3].sum(2)
    calm = {k: minimum_filter((kind == k).astype(np.uint8), 5) & (np.abs(tone - uniform_filter(tone, 5)) < 24) for k in (1, -1)}
    pure = {k: minimum_filter((kind == k).astype(np.uint8), 3).astype(bool) for k in (1, -1)}
    for L, l in enumerate(p["lod"]):
        A = {k: np.frombuffer(base64.b64decode(l[k]), t).reshape(-1, c).astype(float) for k, (t, c) in TYPE.items()}; F = np.frombuffer(base64.b64decode(l["idx"]), np.uint16).reshape(-1, 3).astype(int); P = A["pos"][:, :3] / 12000
        arm = (((A["bone"] > 6) & (A["bone"] < 16) & (A["bone"] != 11)) * A["wt"]).sum(1) > 60; ix = lambda q: (np.clip((q[..., 1] * h).astype(int), 0, h - 1), np.clip((q[..., 0] * w).astype(int), 0, w - 1)); ang = lambda q: np.arctan2(q[..., 0] - J[0], q[..., 2] - J[2])
        mine = np.nonzero(~arm[F].any(1) & (P[F][..., 1].max(1) > J[1] - .2) & (P[F][..., 1].min(1) < J[1] + .2))[0]; S = np.einsum("sk,tkd->tsd", G, P[F[mine]]); Q = np.einsum("sk,tkd->tsd", G, A["uv"][F[mine]] / 65535); K = kind[ix(Q)]; area = np.linalg.norm(np.cross(P[F[mine]][:, 1] - P[F[mine]][:, 0], P[F[mine]][:, 2] - P[F[mine]][:, 0]), axis=1)
        if line is None:
            s, k, b, v = S.reshape(-1, 3), K.ravel(), None, np.repeat(area, len(G)); b = ((ang(s) / (2 * np.pi) % 1) * BINS).astype(int); tries = np.arange(J[1] - .14, J[1] + .14, .002)
            cost = np.array([[(v * ((s[:, 1] > y) & (k == -1) | (s[:, 1] <= y) & (k == 1)))[b == i].sum() for y in tries] for i in range(BINS)]); y = tries[cost.argmin(1)]; y = np.array([np.median(np.roll(y, 2 - i)[:5]) for i in range(BINS)]); f = np.fft.rfft(y); f[4:] = 0; line = np.fft.irfft(f, BINS); print(n, "hem", np.round(line - J[1], 3).min(), np.round(line - J[1], 3).max())
        hem = lambda q: np.interp((ang(q) / (2 * np.pi) % 1) * BINS - .5, np.arange(-1, BINS + 1), np.concatenate([line[-1:], line, line[:1]])); over = P[:, 1] - hem(P); over[np.abs(over) < .003] = 0
        V = {k: [*x] for k, x in A.items()}; cut = {}; out = []; fixed = 0
        def mid(i, j):
            k = (min(i, j), max(i, j))
            if k not in cut:
                t = over[i] / (over[i] - over[j]); W = {}
                for q, e in ((i, 1 - t), (j, t)):
                    for b, x in zip(A["bone"][q], A["wt"][q]): W[b] = W.get(b, 0) + x * e
                W = sorted(W.items(), key=lambda q: -q[1])[:4]; W += [(0, 0)] * (4 - len(W)); x = np.rint(np.array([q[1] for q in W]) / max(1, sum(q[1] for q in W)) * 255); x[0] += 255 - x.sum(); cut[k] = len(V["pos"])
                for c in ("pos", "nor", "uv"): V[c].append(A[c][i] * (1 - t) + A[c][j] * t)
                V["bone"].append(np.array([q[0] for q in W])); V["wt"].append(x)
            return cut[k]
        good = {k: calm[k][ix(Q)].astype(bool) & (K == k) for k in (1, -1)}; tree = {k: cKDTree(S[good[k]]) for k in good}; where = {k: Q[good[k]] for k in good}; near = set(mine[(np.abs(S[..., 1] - hem(S)) < .05).any(1)])
        for t, f in enumerate(F):
            if t not in near: out.append((*f, 0)); continue
            o = over[f]; parts = []
            if (o >= 0).all() or (o <= 0).all(): parts = [(tuple(f), 1 if o.sum() > 0 else -1)]
            elif (o == 0).any(): z = int(np.nonzero(o == 0)[0][0]); i, j, k = f[z], f[(z + 1) % 3], f[(z + 2) % 3]; m = mid(j, k); parts = [((i, j, m), np.sign(over[j])), ((i, m, k), np.sign(over[k]))]
            else: z = [e for e in range(3) if (np.sign(o) == np.sign(o[e])).sum() == 1][0]; i, j, k = f[z], f[(z + 1) % 3], f[(z + 2) % 3]; x, y = mid(i, j), mid(i, k); parts = [((i, x, y), np.sign(o[z])), ((x, j, k), -np.sign(o[z])), ((x, k, y), -np.sign(o[z]))]
            for q, k in parts:
                q = [int(e) for e in q]; k = int(k); px = np.einsum("sk,kd->sd", G, np.array([V["uv"][e] for e in q]) / 65535)
                if pure[k][ix(px)].all(): out.append((*q, 0)); continue
                c = np.mean([V["pos"][e][:3] for e in q], 0) / 12000; u = where[k][tree[k].query(c + [0, k * .012, 0])[1]] * 65535; base = len(V["pos"]); fixed += 1
                for e, d in zip(q, ((0, 0), (60, 0), (0, 60))):
                    for m in V: V[m].append(V[m][e] if m != "uv" else u + d)
                out.append((base, base + 1, base + 2, 0))
        F = np.array([o[:3] for o in out]); used, F = np.unique(F, return_inverse=True); F = F.reshape(-1, 3); print(n, "far" if L else "near", "moved", fixed, "of", len(F))
        for k, x in V.items(): x = np.rint(np.array(x))[used]; i = np.iinfo(TYPE[k][0]); l[k] = base64.b64encode(np.clip(x, i.min, i.max).astype(TYPE[k][0]).tobytes()).decode()
        l["idx"] = base64.b64encode(F.reshape(-1).astype(np.uint16).tobytes()).decode(); l["n"] = len(used)
json.dump(whole, open(f"{web}/people.json", "w"), separators=(",", ":"))
