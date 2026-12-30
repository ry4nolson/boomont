"""white slivers in a shirt that's been dyed. the picture's alpha says what's shirt, what's pants and what's neither, and some skinny triangles along the seams land on neither. you can't tell till somebody makes the shirt purple.
finds the ones with nothing but shirt (or pants) all around them and points them at one plain spot of it close by. skin, belts and the edge of a collar have other stuff around them, so those get left alone.
python3 dyed.py <web> [name ...], everybody in the crowd that gets dyed if you don't say.. needs numpy, scipy and pillow"""
import base64, json, sys
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, minimum_filter, uniform_filter
from scipy.spatial import cKDTree

web, names = sys.argv[1], sys.argv[2:]; whole = json.load(open(f"{web}/people.json")); hit = 0
G = np.array([(i / 10, j / 10, 1 - i / 10 - j / 10) for i in range(11) for j in range(11 - i)])
for p in whole["people"]:
    if names and p["name"] not in names: continue
    try: im = Image.open(f"{web}/p/people-{p['name']}.webp")
    except FileNotFoundError: continue
    if im.mode != "RGBA": continue
    a = np.asarray(im).astype(np.float32); h, w = a.shape[:2]; kind = np.rint((a[..., 3] - 204) / 51).astype(int)
    if {-1, 0, 1} - set(np.unique(kind)): continue
    for L, l in enumerate(p["lod"]):
        size = dict(pos=(np.int16, 4), nor=(np.int8, 4), uv=(np.uint16, 2), bone=(np.uint8, 4), wt=(np.uint8, 4)); A = {k: np.frombuffer(base64.b64decode(l[k]), t).reshape(-1, c) for k, (t, c) in size.items()}; F = np.frombuffer(base64.b64decode(l["idx"]), np.uint16).reshape(-1, 3).astype(int)
        P = A["pos"][:, :3] / 120; N = A["nor"][:, :3] / 127; at = np.einsum("sk,tkd->tsd", G, A["uv"][F] / 65535 * [w, h]) - .5; al = map_coordinates(a[..., 3], [at[..., 1], at[..., 0]], order=1, mode="nearest"); rgb = np.stack([map_coordinates(a[..., c], [at[..., 1], at[..., 0]], order=1, mode="nearest") for c in range(3)], -1)
        S = np.einsum("sk,tkd->tsd", G, P[F]); Nt = np.repeat(np.einsum("tkd->td", N[F])[:, None], len(G), 1); area = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1) / 2
        moved = 0; new = []
        for K in (1, -1):
            off = (al - 204) * K < 46; bad = np.nonzero((off.mean(1) > .012) & (area < (75 if L == 0 else 200)))[0]; own = np.repeat(np.arange(len(F)), len(G)); tree = cKDTree(S.reshape(-1, 3)); weight = np.repeat(area, len(G))
            flat = minimum_filter((kind == K).astype(np.uint8), 7) & (np.abs(a[..., :3].sum(2) - uniform_filter(a[..., :3].sum(2), 7)) < 18); ix = np.clip(np.rint(at).astype(int), 0, [w - 1, h - 1]); calm = flat[ix[..., 1], ix[..., 0]].astype(bool)
            for t in bad:
                c = S[t].mean(0); near = np.array(tree.query_ball_point(c, max(2.6 if L == 0 else 6, np.linalg.norm(S[t] - c, axis=1).max() * .8))); o = own[near]; near = near[(o != t) & ((Nt.reshape(-1, 3)[near] * Nt[t, 0]).sum(1) > -.3)]
                if len(near) < 20: continue
                # how much of what's around it is shirt, by how big it is
                v = weight[near]; yes = (v * ~off.reshape(-1)[near]).sum() / v.sum(); flesh = rgb[t][off[t]].mean(0) if off[t].any() else np.zeros(3)
                if yes < (.55 if flesh[0] / max(1, flesh.sum()) < .385 else .93): continue
                good = near[calm.reshape(-1)[near]]
                if not len(good): good = near[(al.reshape(-1)[near] - 204) * K > 48]
                if not len(good): continue
                mine = rgb[t][~off[t]].sum(1); tone = np.median(mine if len(mine) > 12 else rgb.reshape(-1, 3)[good].sum(1)); d = np.linalg.norm(S.reshape(-1, 3)[good] - c, axis=1) + np.abs(rgb.reshape(-1, 3)[good].sum(1) - tone) / 4; new.append((t, ix.reshape(-1, 2)[good[d.argmin()]])); moved += 1
        print(p["name"], "far" if L else "near", moved, "of", len(F))
        if not new: continue
        hit = 1; new = list({t: s for t, s in new}.items()); T = np.array([t for t, _ in new]); v = F[T].ravel(); F[T] = len(P) + np.arange(len(v)).reshape(-1, 3); A = {k: np.concatenate([x, x[v]]) for k, x in A.items()}; A["uv"][len(P):] = np.repeat(np.array([[(s[0] + .5) / w, (s[1] + .5) / h] for _, s in new]) * 65535, 3, 0).round().astype(np.uint16); used, F = np.unique(F, return_inverse=True)
        for k, x in A.items(): l[k] = base64.b64encode(x[used].tobytes()).decode()
        l["idx"] = base64.b64encode(F.reshape(-1).astype(np.uint16).tobytes()).decode(); l["n"] = len(used)
if hit: json.dump(whole, open(f"{web}/people.json", "w"), separators=(",", ":"))
