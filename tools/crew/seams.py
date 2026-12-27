"""specks and lines along the seams. a model's picture is a pile of pieces, and thinning the model drags the edges off of their piece and onto the next one.
this goes over every pixel, looks at what's within half a centimeter of it on the actual body, and if it doesn't match any of that it gets painted to match. what's in between the pieces gets filled with
whatever's closest, so nothing leaks in. faces are left alone. python3 seams.py <web> name ...      (the crowd all in one go, they share people.json)
--far leaves the picture alone and only does the far away version
what they're dyed (the picture's alpha) goes along with it. needs numpy, scipy and pillow"""
import base64, json, os, sys, warnings
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, map_coordinates
from scipy.spatial import cKDTree
from eyes import where

far = "--far" in sys.argv; web, names = sys.argv[1], [a for a in sys.argv[2:] if a != "--far"]; whole = json.load(open(f"{web}/people.json")); town = {p["name"]: p for p in whole["people"]}
for n in names:
    crew = f"{web}/crew/{n}.json"; own = os.path.exists(crew); d = json.load(open(crew)) if own else town[n]; f = f"{web}/crew/{n}.webp" if own else f"{web}/p/people-{n}.webp"; im = Image.open(f); mode = im.mode; px = np.asarray(im.convert("RGBA")).copy(); h, w = px.shape[:2]; l = d["lod"][0]
    g = lambda k, t, c: np.frombuffer(base64.b64decode(l[k]), t).reshape(-1, c); pos, nor, F = g("pos", np.int16, 4).astype(float), g("nor", np.int8, 4)[:, :3] / 127, g("idx", np.uint16, 3).astype(int); F = F[pos[F[:, 0], 3] < 4.5]; head = ((g("bone", np.uint8, 4) == 5) * g("wt", np.uint8, 4)).sum(1) > 100
    T, B = where(g("uv", np.uint16, 2) / 65535, F, w, h); inside = B.min(2) >= -1e-3; FH = F[head[F].any(1)]; TH, BH = where(g("uv", np.uint16, 2) / 65535, FH, w, h); hers = (TH >= 0) & (BH.min(2) >= -1e-3); near = distance_transform_edt(~hers); have = (T >= 0) & (near > np.where(inside, 1.1, 2)) & ~head[F[T]].any(2); Y, X = np.nonzero(have); f3 = F[T[Y, X]]; b = B[Y, X][:, :, None]; q = np.concatenate([(pos[f3][:, :, :3] / 120 * b).sum(1), (nor[f3] * b).sum(1) * 0.8], 1); col = px[Y, X].astype(np.float32); at = np.arange(len(Y))
    new = col.copy(); ref = np.nonzero(inside[Y, X])[0]; tree = cKDTree(q[ref])
    for i in range(0, 0 if far else len(at), 60000):
        s = at[i:i + 60000]; dist, nb = tree.query(q[s], k=32, distance_upper_bound=0.55, workers=-1); ok = nb < len(ref); nb[~ok] = 0; c = col[ref][nb]; kinds = [153, 204, 255]; votes = np.stack([((np.abs(c[:, :, 3] - k) < 20) & ok).sum(1) for k in kinds], 1); best = np.array(kinds)[votes.argmax(1)] if mode == "RGBA" else col[s, 3]
        same = ok & (np.abs(c[:, :, 3] - best[:, None]) < 20); m = np.where(same[:, :, None], c[:, :, :3], np.nan)
        with np.errstate(all="ignore"), warnings.catch_warnings(): warnings.simplefilter("ignore"); mid = np.nanmedian(m, 1)
        like = (np.abs(c[:, :, :3] - col[s][:, None, :3]).max(2) < 40) & same; odd = (np.abs(col[s, :3] - mid).max(1) > 45) & (like.sum(1) < same.sum(1) * 0.3); fix = (odd | (np.abs(col[s, 3] - best) > 20)) & np.isfinite(mid[:, 0]) & (ok.sum(1) > 7); new[s[fix], :3] = mid[fix]; new[s[fix], 3] = best[fix]
    n_ = int((np.abs(new - col).max(1) > 1).sum()); px[Y, X] = np.clip(new + 0.5, 0, 255).astype(np.uint8); out = distance_transform_edt(~have, return_distances=False, return_indices=True); leave = ~have & (near < 3.7); px = np.where(leave[:, :, None], px, px[out[0], out[1]]); was = os.path.getsize(f); (None if far else Image.fromarray(px).convert(mode).save(f, quality=84, method=6, exact=True)); print(n, mode, n_, "of", len(at), "pixels didn't match,", was // 1024, "to", os.path.getsize(f) // 1024, "KB")
    # some triangles got thinned so hard they reach across somebody else's piece. nothing to paint there, so those get one plain spot of the right color instead
    img = np.asarray(Image.open(f).convert("RGBA")).astype(np.float32); good = np.nonzero(inside[Y, X])[0]; gy, gx = Y[good], X[good]; flat = np.ones(len(good), bool)
    for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)): flat &= np.abs(img[np.clip(gy + dy, 0, h - 1), np.clip(gx + dx, 0, w - 1)] - img[gy, gx]).max(1) < 24
    high = 120 * (d["J"][13] * 100 - 4)      # not the collar, there's skin right next to it
    warnings.simplefilter("ignore"); all_, calm = cKDTree(q[good]), cKDTree(q[good][flat]); moved = []
    for l in d["lod"][1:] if far else d["lod"]:
        g = lambda k, t, c: np.frombuffer(base64.b64decode(l[k]), t).reshape(-1, c); A = {k: g(k, t, c) for k, t, c in (("pos", np.int16, 4), ("nor", np.int8, 4), ("uv", np.uint16, 2), ("bone", np.uint8, 4), ("wt", np.uint8, 4))}; F = g("idx", np.uint16, 3).astype(int); hd = ((A["bone"] == 5) * A["wt"].astype(int)).sum(1) > 100
        W = np.array([[1, 1, 1], [8, 1, 1], [1, 8, 1], [1, 1, 8], [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 2, 0], [2, 1, 0], [1, 0, 2], [2, 0, 1], [0, 1, 2], [0, 2, 1], [1, 9, 0], [9, 1, 0], [1, 0, 9], [9, 0, 1], [0, 1, 9], [0, 9, 1], [1, 5, 0], [5, 1, 0], [1, 0, 5], [5, 0, 1], [0, 1, 5], [0, 5, 1]], float); W /= W.sum(1)[:, None]; Q = np.concatenate([A["pos"][:, :3] / 120, A["nor"][:, :3] / 127 * 0.8], 1); at3 = np.einsum("sk,tkd->tsd", W, Q[F]); uv = np.einsum("sk,tkd->tsd", W, A["uv"][F] / 65535 * [w, h]) - 0.5
        got = np.stack([map_coordinates(img[:, :, c], [uv[:, :, 1], uv[:, :, 0]], order=1, mode="nearest") for c in range(4)], -1); dist, nb = all_.query(at3.reshape(-1, 6), k=24, distance_upper_bound=1.6 if l is d["lod"][0] else 6, workers=-1); ok = nb < len(good); nb[~ok] = 0; c = img[gy, gx][nb]; g4 = got.reshape(-1, 1, 4)
        bad = (~((np.abs(c[:, :, :3] - g4[:, :, :3]).max(2) < 40) & (np.abs(c[:, :, 3] - g4[:, :, 3]) < 14) & ok).any(1) & (ok.sum(1) > 5)).reshape(-1, len(W)).sum(1); mean = np.nanmean(np.where(ok, c[:, :, 3], np.nan), 1); spread = np.nanmax(np.abs(np.where(ok, c[:, :, 3], np.nan) - mean[:, None]), 1).reshape(-1, len(W)); plain = (np.nanmax(spread, 1) < 14) if mode == "RGBA" else np.zeros(len(F), bool); size = np.linalg.norm(np.cross(Q[F[:, 1], :3] - Q[F[:, 0], :3], Q[F[:, 2], :3] - Q[F[:, 0], :3]), axis=1) / 2; t = np.nonzero((bad > np.where(plain, 0, 1)) & ~hd[F].any(1) & ((A["pos"][F, 1].max(1) < high) | (l is not d["lod"][0])) & (A["pos"][F[:, 0], 3] < 4.5) & (size < np.where(plain, 30, 12) * (1 if l is d["lod"][0] else 40)))[0]; _, to = calm.query(at3[t, 0]); to = np.nonzero(flat)[0][to]
        n0 = len(Q); spot = np.stack([(gx[to] + 0.5) / w, (gy[to] + 0.5) / h], 1) * 65535; v = F[t].ravel(); F[t] = n0 + np.arange(len(v)).reshape(-1, 3); A = {k: np.concatenate([a, a[v]]) for k, a in A.items()}; A["uv"][n0:] = np.repeat(np.round(spot), 3, 0).astype(np.uint16); used, F = np.unique(F, return_inverse=True); moved.append(f"{len(t)} of {len(size)}, {n0} to {len(used)} corners")
        for k, a in A.items(): l[k] = base64.b64encode(a[used].tobytes()).decode()
        l["idx"] = base64.b64encode(F.reshape(-1).astype(np.uint16).tobytes()).decode(); l["n"] = len(used)
    warnings.simplefilter("ignore"); print("  ", n, "triangles moved:", *moved, sep="  ")
    if own: json.dump(d, open(crew, "w"), separators=(",", ":"))
    else: town["changed"] = 1
if town.pop("changed", 0): json.dump(whole, open(f"{web}/people.json", "w"), separators=(",", ":"))
