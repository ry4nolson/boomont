"""somebody's leg sticks out through their pants, or a shirt comes through their overalls. finds whatever's supposed to be under a layer and isn't, and pushes it back in.
python3 tuck.py <web> name:under>over ...   under 0 is skin and socks, over 0 is clothes that don't get dyed, 1 is the shirt, 2 is the pants. like track:0>2. safe to run twice.   needs numpy and scipy"""
import base64, json, sys
import numpy as np
from scipy.spatial import cKDTree

web = sys.argv[1]; whole = json.load(open(f"{web}/people.json")); town = {p["name"]: p for p in whole["people"]}; GAP = .008
S = np.array([(i / 6, j / 6, 1 - i / 6 - j / 6) for i in range(7) for j in range(7 - i)])
for a in sys.argv[2:]:
    n, lay = a.split(":"); under, over = (int(v) for v in lay.split(">"))
    for L, l in enumerate(town[n]["lod"]):
        g = lambda k, t, c: np.frombuffer(base64.b64decode(l[k]), t).reshape(-1, c); X = g("pos", np.int16, 4).copy(); F = g("idx", np.uint16, 3).astype(int); pos = X[:, :3] / 12000; grp = X[:, 3]; nor = g("nor", np.int8, 4)[:, :3] / 127; bone = g("bone", np.uint8, 4)[np.arange(len(X)), g("wt", np.uint8, 4).argmax(1)]
        uv = g("uv", np.uint16, 2) / 65535; flesh = (uv[:, 0] < .719) & (uv[:, 1] > .5); kind = lambda k: (grp == k) & (~flesh if k == 0 else True)      # skin has its own corner of the picture
        O = F[kind(over)[F].all(1)]; I = F[(grp == under)[F].all(1)]
        if not len(O) or not len(I): print(n, lay, "nothing there"); continue
        weld = np.unique(np.round(pos * 2000).astype(int), axis=0, return_inverse=True)[1].reshape(-1); W = weld[O]; e = np.sort(np.concatenate([W[:, [1, 2]], W[:, [2, 0]], W[:, [0, 1]]]), 1); _, at, c = np.unique(e, axis=0, return_inverse=True, return_counts=True); rim = (c[at.reshape(-1)] == 1).reshape(3, -1).T      # the edge across from each corner, is it the end of the cloth
        P = np.einsum("sk,tkx->tsx", S, pos[O]); N = np.einsum("sk,tkx->tsx", S, nor[O]); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9; end = ((S[None] < .01) & rim[:, None]).any(2); P, N, end = P.reshape(-1, 3), N.reshape(-1, 3), end.reshape(-1); T = cKDTree(P); moved = 0
        for _ in range(3):
            use = np.zeros(len(X), bool); use[np.unique(I)] = 1; use &= ~np.isin(bone, [5, 9, 10, 11, 14, 15, 16]) if under == 0 else True
            i = np.nonzero(use)[0]; d, j = T.query(pos[i], k=1); out = ((pos[i] - P[j]) * N[j]).sum(1); go = (d < (.07 if under == 2 else .03)) & (~end[j] | (under == 2) & (pos[i][:, 1] > P[j][:, 1])) & (out > -GAP) & (((nor[i] * N[j]).sum(1) > .2) | (under == 2)); i, j, out = i[go], j[go], out[go]; push = N[j] * (out + GAP * 1.05)[:, None]; push[:, 1] = 0; pos[i] -= push; moved = max(moved, len(i))
        print(n, "near" if not L else "far", lay, "pushed", moved, "of", int(use.sum()), "furthest %.3f" % np.abs(pos - X[:, :3] / 12000).max()); X[:, :3] = np.round(pos * 12000); l["pos"] = base64.b64encode(X.tobytes()).decode()
json.dump(whole, open(f"{web}/people.json", "w"), separators=(",", ":"))
