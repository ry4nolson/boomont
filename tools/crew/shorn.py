"""somebody whose ponytail came as part of the body: cut it loose so the game can hide it for another haircut, and patch the holes it leaves in their head and shirt.
the ponytail's triangles get kind 6 (people.js hides those when LOOKS.shorn says so). python3 shorn.py <web>      needs numpy and pillow. run it once, right after a new tank goes in"""
import base64, json, sys
import numpy as np
from collections import defaultdict
from PIL import Image

web = sys.argv[1]; path = f"{web}/people.json"; d = json.load(open(path)); p = next(q for q in d["people"] if q["name"] == "tank"); EY, EZ = 1.564, 0.12      # her eyes, same as LOOKS.BODY
im = np.asarray(Image.open(f"{web}/p/people-tank.webp").convert("RGBA")).astype(int); H, W = im.shape[:2]
TYPE = dict(pos=(np.int16, 4), nor=(np.int8, 4), uv=(np.uint16, 2), bone=(np.uint8, 4), wt=(np.uint8, 4))
for L, l in enumerate(p["lod"]):
    A = {k: np.frombuffer(base64.b64decode(l[k]), t).reshape(-1, c).copy() for k, (t, c) in TYPE.items()}; F = np.frombuffer(base64.b64decode(l["idx"]), np.uint16).reshape(-1, 3).astype(int)
    if (A["pos"][:, 3] == 6).any(): sys.exit("already done")
    X = A["pos"][:, :3] / 12000 - [0, EY, EZ]; mid = X[F].mean(1); u = A["uv"][F].mean(1) / 65535; px = im[np.clip((u[:, 1] * H).astype(int), 0, H - 1), np.clip((u[:, 0] * W).astype(int), 0, W - 1)]; cloth = px[:, 3] > 235
    dim = np.min([im[np.clip((v[:, 1] * H).astype(int), 0, H - 1), np.clip((v[:, 0] * W).astype(int), 0, W - 1), :3].mean(1) for v in [u] + [u * 0.2 + A["uv"][F[:, e]] / 65535 * 0.8 for e in range(3)]], 0)
    x, up, z = abs(mid[:, 0]), mid[:, 1], mid[:, 2]; tail = (x < 0.14) & (up < 0.012) & (up > -0.31) & ((z < -0.235) | ~cloth & (z < np.where(up > -0.04, -0.205, -0.17)))
    _, weld = np.unique(A["pos"][:, :3], axis=0, return_inverse=True); weld = weld.ravel()
    # crumbs: a triangle with most of its neighbors on the other side goes with them
    near = defaultdict(list); [near[tuple(sorted((weld[f[e]], weld[f[(e + 1) % 3]])))].append(i) for i, f in enumerate(F) for e in range(3)]
    side = [[j for e in range(3) for j in near[tuple(sorted((weld[f[e]], weld[f[(e + 1) % 3]])))] if j != i] for i, f in enumerate(F)]
    for _ in range(6): tail = np.array([sum(tail[j] for j in s) * 2 > len(s) if len(s) > 1 and sum(tail[j] != tail[i] for j in s) > 1 else tail[i] for i, s in enumerate(side)])
    # the shirt's bunched up where the ponytail lay on it, so that goes too, and the patch covers it
    gone = np.zeros(len(F), bool)
    for _ in range(1 if L else 3): lip = np.array([any(tail[j] or gone[j] for j in s) for s in side]); gone |= lip & ~tail & (mid[:, 1] < -0.1)
    gone |= ~tail & (dim < 150) & (x < 0.15) & (up < np.where(cloth, -0.1, -0.13)) & (up > -0.42) & (z < -0.14)      # its shadow's painted on there
    keep, out = F[~tail & ~gone], F[tail]; both = np.intersect1d(keep, out); n = len(X); copy = {v: n + i for i, v in enumerate(both)}
    for k in A: A[k] = np.concatenate([A[k], A[k][both]])
    out = np.vectorize(lambda v: copy.get(v, v))(out); A["pos"][np.unique(out), 3] = 6
    # the edges only the ponytail (or that) was on the other side of, in order
    edge = {}
    for i in np.where(~tail & ~gone)[0]:
        for e in range(3):
            a, b = F[i][e], F[i][(e + 1) % 3]; q = near[tuple(sorted((weld[a], weld[b])))]
            if any(tail[j] or gone[j] for j in q) and sum(not (tail[j] or gone[j]) for j in q) == 1: edge.setdefault(weld[b], []).append((weld[a], a, i))
    loops = []
    while edge:
        s = v = next(iter(edge)); ring = []
        while v in edge: w, a, i = edge[v].pop(); edge[v] or edge.pop(v); ring.append((a, i)); v = w
        loops.append(ring); print(L, "hole", len(ring), "closed" if v == s else "open", X[[a for a, _ in ring]].mean(0).round(3), X[[a for a, _ in ring]].min(0).round(3), X[[a for a, _ in ring]].max(0).round(3))
    spot = lambda m, at: A["uv"][F[np.where(m)[0][np.argmin(np.linalg.norm(mid[m] - at, axis=1))]]].mean(0)
    look = dict(shirt=spot(cloth & ~tail, [0, -0.36, -0.2]), hair=spot(~cloth & ~tail & (px[:, :3].sum(1) < 200), [0.03, 0.05, -0.2]))
    more = {k: [] for k in A}; new, count = [], len(A["pos"]); R = 1 if L else 3
    for ring in loops:
        if len(ring) < 3: continue
        P = X[[a for a, _ in ring]]; c = P.mean(0); m = len(ring); turn = A["nor"][[a for a, _ in ring]][:, :3] / 127; turn = [turn] + [np.repeat(turn.mean(0)[None], m, 0)] * (R + 1); rows = [P + (c - P) * j / (R + 1) for j in range(R + 1)] + [np.repeat(c[None], m, 0)]
        for _ in range(12):
            for j in range(1, R + 1):
                for q in (rows, turn): q[j] = (q[j - 1] + q[j + 1] + np.roll(q[j], 1, 0) + np.roll(q[j], -1, 0)) / 4
        G = np.array(rows); N = np.zeros_like(G); T = []
        for j in range(R + 1):
            for i in range(m):
                k = (i + 1) % m
                for t in [((j, i), (j, k), (j + 1, i)), ((j, k), (j + 1, k), (j + 1, i))][: 1 if j == R else 2]: a, b, e = (G[q] for q in t); f = np.cross(b - a, e - a); T.append((t, f)); [N.__setitem__(q, N[q] + f) for q in t]
        N[-1] = N[-1].sum(0); flip = (N.sum((0, 1))[2] > 0); made = {}
        for t, f in T:
            kind = "hair" if c[1] > -0.08 else "shirt"; tri = []
            for q in t:
                if (q, kind) not in made:
                    made[q, kind] = count; count += 1; j, i = q; v = ring[i][0]; g = turn[j][i] / (np.linalg.norm(turn[j][i]) or 1)
                    more["pos"].append([*np.round((G[q] + [0, EY, EZ]) * 12000), A["pos"][v][3]]); more["nor"].append([*np.round(g * 127), 0]); more["uv"].append(np.round(look[kind])); w = v if j < R + 1 else ring[0][0]; more["bone"].append(A["bone"][w]); more["wt"].append(A["wt"][w])
                tri.append(made[q, kind])
            new.append(tri[::-1] if flip else tri)
    for k, (t, c) in TYPE.items(): A[k] = np.concatenate([A[k], np.array(more[k]).reshape(-1, c).astype(t)])
    F = np.concatenate([keep, out, np.array(new, int).reshape(-1, 3)]); print(L, "ponytail", len(out), "patch", len(new), "corners", l["n"], "to", count); l["n"], l["t"] = count, len(F)
    for k in A: l[k] = base64.b64encode(A[k].tobytes()).decode()
    l["idx"] = base64.b64encode(F.astype(np.uint16).tobytes()).decode()
json.dump(d, open(path, "w"), separators=(",", ":"))
