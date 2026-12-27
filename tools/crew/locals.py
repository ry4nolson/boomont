# cleans up the picture of a made up local after pull.js and before pack.mjs:  python3 locals.py <pull.js out dir> name name ...     needs numpy, scipy, pillow and embreex
# paints over real logos (meshy loves putting them on shoes), shades it like tools/people/light.py does, and fills the blank between the pieces so seams don't show.
# somebody in DYE wears a white shirt and gray pants so the game can color them. which is which goes in the picture's alpha: 255 shirt, 204 leave it alone, 153 pants.
# it changes the files in place, so start from a fresh pull every time.
import json, os, sys, numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import binary_erosion, distance_transform_edt, gaussian_filter, map_coordinates, median_filter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../people")); import light
DYE = {"skater", "big", "work", "young", "aunt", "girl", "grandma"}
SHOES = {"hoa": .42, "oils": .17, "young": .3, "girl": .1, "aunt": .14}      # everything white below here gets wiped clean, socks too
PATCH = {"crawdad": [([-.062, 1.677, .03], [.028, 1.722, .4], [206, 192, 160]), ([-.004, 1.062, 0], [.054, 1.094, .4], [200, 178, 158])], "aaron": [([-.45, -.01, -.3], [.45, .014, .4], [58, 45, 38])]}      # the patch on crawdad's hat and the tag on the bib, and the label meshy put on the bottom of aaron's boots. from, to, color
# what's on the front of a shirt, since meshy can't spell. picture, from, to, middle height. a gray picture goes on white, one that's see through goes on in its own colors
PRINT = {"monica": [("monica/christmas.png", -.15, .15, 1.155)], "hunter": [("hunter/curse.png", -.125, .125, 1.17)], "traci": [("traci/trees.png", -.145, .145, 1.08)]}
SOFT = {"traci", "hunter", "aaron", "cop", "cop2", "cop3", "cop4"}      # bright parts ease off instead of all stopping at the same white, so blond hair and a tie dye shirt keep their stripes. and nothing fixes up their edges, those came clean
SUN = {"aaron": .8}      # a pale face goes white in the sun. how bright to leave it. gray hair loses the blue too, and the bags under his eyes ease up so they don't look like black eyes
SCRAPS = {"monica"}      # has a few loose triangles floating next to the body that need to go
src, names = sys.argv[1], sys.argv[2:]
def one(n):
    d = json.load(open(f"{src}/{n}.json")); m = d["meshes"][0]; im = Image.open(f"{src}/{n}.webp").convert("RGB"); big = np.asarray(im); im = im.resize((im.width * 1024 // im.height, 1024), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 60, 2)); T = np.asarray(im).astype(np.float32); H, W = T.shape[:2]
    P, N, uv, F = [np.array(m[k]).reshape(-1, c) for k, c in (("pos", 3), ("nor", 3), ("uv", 2), ("idx", 3))]; uv = uv * [W, H]; bone = np.array(m["bone"]).reshape(-1, 4); wt = np.array(m["wt"]).reshape(-1, 4); own = bone[np.arange(len(P)), wt.argmax(1)]
    if n in SCRAPS:
        w = np.unique(P.round(5), axis=0, return_inverse=True)[1].ravel()[F]; piece = connected_components(coo_matrix((np.ones(len(F) * 2), (np.r_[w[:, 0], w[:, 1]], np.r_[w[:, 1], w[:, 2]])), (w.max() + 1,) * 2), directed=False)[1][w[:, 0]]; F = F[np.bincount(piece)[piece] > len(F) * .01]; m["idx"] = F.ravel().tolist(); json.dump(d, open(f"{src}/{n}.json", "w"))
    pos = np.zeros((H, W, 3)); nor = np.zeros((H, W, 3)); bon = np.zeros((H, W), int); got = np.zeros((H, W), bool)
    for t in F:
        q = uv[t]; x0, y0 = np.maximum(0, np.floor(q.min(0)).astype(int) - 1); x1, y1 = np.minimum([W - 1, H - 1], np.ceil(q.max(0)).astype(int) + 1); D = (q[1, 0] - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (q[1, 1] - q[0, 1])
        if abs(D) < 1e-6 or x1 < x0 or y1 < y0: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); b = ((gx - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (gy - q[0, 1])) / D; c = ((q[1, 0] - q[0, 0]) * (gy - q[0, 1]) - (gx - q[0, 0]) * (q[1, 1] - q[0, 1])) / D
        w = np.stack([1 - b - c, b, c], -1); k = w.min(-1) >= -.001; ys, xs = np.nonzero(k); w = w[k]; ys += y0; xs += x0; pos[ys, xs] = w @ P[t]; nor[ys, xs] = w @ N[t]; bon[ys, xs] = own[t[w.argmax(1)]]; got[ys, xs] = True
    J = {k.replace("mixamorig", ""): np.array(v) for k, v in d["bones"].items()}; nm = np.array([b.replace("mixamorig", "") for b in m["names"]]); on = lambda *w: got & np.isin(bon, [i for i, b in enumerate(nm) if any(b.startswith(q) for q in w)]); y = pos[..., 1]; lo, hi = T.min(-1), T.max(-1); gray = hi - lo < 30
    near = lambda k, r: np.asarray(Image.fromarray(k).filter(ImageFilter.MaxFilter(r)))
    if n in SHOES:
        s = got & (y < SHOES[n]) & gray & (nor[..., 1] > -.75); base = np.median(T[s & (lo > 200)], 0); dark = near(s & (lo < 212), 5) & s; T[dark] = base
    for a, b, color in PATCH.get(n, []):
        k = got & (pos > a).all(-1) & (pos < b).all(-1); T[k] = color; print(n, "patch", k.sum())
    if n in SOFT:      # shrinking the picture smeared whatever's next door over the edges of every piece, and that's little scars all over a face. so the edges come straight out of the big one
        # and a sliver can fall between the dots and miss all of them. it used to end up whatever color was closest, black hoodie on a cheek
        g = np.array([(a, b) for a in np.linspace(0, 1, 9) for b in np.linspace(0, 1, 9) if a + b <= 1]); g = np.c_[1 - g.sum(1), g]; at = np.einsum("gk,fkc->fgc", g, uv[F]); xs, ys = np.floor(at[..., 0]).astype(int).clip(0, W - 1).ravel(), np.floor(at[..., 1]).astype(int).clip(0, H - 1).ravel(); k = ~got[ys, xs]; xs, ys = xs[k], ys[k]
        for v, a in ((pos, P), (nor, N)): v[ys, xs] = np.einsum("gk,fkc->fgc", g, a[F]).reshape(-1, 3)[k]
        q = at.reshape(-1, 2)[k] * [big.shape[1] / W, big.shape[0] / H]; T[ys, xs] = big[q[:, 1].astype(int).clip(0, big.shape[0] - 1), q[:, 0].astype(int).clip(0, big.shape[1] - 1)]; bon[ys, xs] = np.repeat(own[F[:, 0]], len(g))[k]; thin = np.zeros_like(got); thin[ys, xs] = True; got |= thin
        edge = np.argwhere(~thin & got & ~binary_erosion(got, iterations=4)); k = np.minimum(((edge + .5) * [big.shape[0] / H, big.shape[1] / W]).astype(int), [big.shape[0] - 1, big.shape[1] - 1]); T[tuple(edge.T)] = big[tuple(k.T)]
    chest = got & (nor[..., 2] > .1) & np.isin(bon, [i for i, b in enumerate(nm) if b.startswith("Spine")]) if n not in SOFT else got & (nor[..., 2] > .1) & (np.abs(pos[..., 0]) < .17) & ~np.isin(bon, [i for i, b in enumerate(nm) if b.endswith("Head") or "Hand" in b])
    for f, x0, x1, mid in PRINT.get(n, []):      # straight on from the front, like it was ironed on
        q = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), f)); color = q.mode != "L"; q = np.asarray(q.convert("RGBA") if color else q.convert("L")).astype(np.float32); q = q if color else np.dstack([np.full_like(q, 232), np.full_like(q, 234), np.full_like(q, 230), q])
        w = (x1 - x0) / q.shape[1]; u, v = (pos[..., 0] - x0) / w, (mid - pos[..., 1]) / w + q.shape[0] / 2; a = q[..., 3] / 255; soft = 1.5 if not color else max(.01, .4 * q.shape[1] / max(1, np.ptp(np.nonzero(chest & (u > 0) & (u < q.shape[1]))[1])))
        at = lambda c: map_coordinates(gaussian_filter(c, soft), [v, u], order=1, mode="constant"); k = np.where(chest, at(a), 0); ink = np.dstack([at(q[..., i] * a) for i in range(3)]) / np.maximum(at(a), .02)[..., None]; fold = (T.mean(-1) / max(1, np.median(T[chest].mean(-1)))).clip(.8, 1.15) if color else 1
        T = T * (1 - k[..., None]) + ink * (k * fold)[..., None]; print(n, f, "%.0f dots" % k.sum())
    # meshy lets the next piece over leak into the edge of this one. so the edges ask whatever's right next to them on the body, and if it's way off, they copy it
    core = binary_erosion(got, iterations=3); rim = got & ~core; tree = cKDTree(pos[core]); dd, ii = tree.query(pos[rim], 7); cc = T[core]; mid = np.median(cc[ii], 1); off = np.abs(T[rim] - mid).max(1) > (60 if n in ("crawdad", "boss") else 999 if n in ("hoa", "monica", *SOFT) else 34); off &= ~(on("Head")[rim] & (n == "skater")); c = T[rim]; c[off] = cc[ii[:, 0]][off]; T[rim] = c; lo, hi = T.min(-1), T.max(-1); gray = hi - lo < 30
    A = np.full((H, W), 204, np.float32)
    if n in DYE:
        hip, knee, neck = J["Hips"][1], J["LeftLeg"][1], J["Neck"][1]; head = on("Head", "Tail"); feet = on("LeftFoot", "RightFoot", "LeftToe", "RightToe") & (y < J["LeftFoot"][1] - .03); head &= (y > neck + .11) | (lo < 205); cloth = got & gray & ~head & ~feet
        base = np.median(lo[cloth & (y < hip - (0 if n == "skater" else .15)) & (y > knee) & (lo < 235)]); cut = (base + 250) / 2 + 8; shirt = cloth & (y > hip - .2) & (y < neck + .11) & (lo > cut); pants = cloth & (y < hip + .13) & (lo <= cut) & (lo > 40)
        shirt |= cloth & ~pants & (lo > 60) & (y > hip + .06) & (y < neck + .02)      # folds and buttons
        kind = median_filter(np.where(shirt, 1, np.where(pants, 2, 0)), 5); kind[~got] = 0; v = kind[core][ii]; v = np.where((v == 1).sum(1) > 3, 1, np.where((v == 2).sum(1) > 3, 2, 0)); q = gray[rim]; r = kind[rim]; r[q] = v[q]; q = lo[rim] > 185; r[q & (kind[core][ii] == 1).any(1)] = 1; r[gray[rim] & (kind[core][ii] == 2).any(1) & (y[rim] < hip) & (y[rim] > J["LeftFoot"][1]) & (r == 0)] = 2; kind[rim] = r; near2 = np.argmax(kind[core][ii] == 2, 1); q = (r == 2) & (lo[rim] > base + 25); c = T[rim]; c[q] = cc[ii[np.arange(len(ii)), near2]][q]; T[rim] = c; A[kind == 1] = 255; A[kind == 2] = 153; print(n, "pants gray", base, "shirt %.1f%% pants %.1f%%" % (100 * (kind == 1).mean(), 100 * (kind == 2).mean()))
        for k, to in ((1, .5), (2, .42)):      # tint times two times the picture is the color you asked for
            q = kind == k; L = (T[q] / 255) ** 2.2; T[q] = (L * to / np.median(L)).clip(0, 1) ** (1 / 2.2) * 255
    at = np.nonzero(got); ao = np.ones((H, W), np.float32); ao[at] = light.sky(pos[at], nor[at] / np.maximum(np.linalg.norm(nor[at], axis=1, keepdims=True), 1e-9), P[F]); hd = on("Head"); face = np.clip((pos[..., 1] - J["Neck"][1] + .03) / .08, 0, 1); k = .55 + .5 * ao; k = k + (.93 + .09 * ao - k) * face if n in SOFT else np.where(hd, .8 + .22 * ao, k); blur = lambda q: gaussian_filter(q.astype(np.float32), 1.6)
    k = blur(np.where(got, k, 0)) / np.maximum(blur(got), .02); T *= np.clip(k, .4, 1.05)[..., None]; q = A == 204; top = np.maximum(1, T[q].max(-1, keepdims=True)); T[q] *= np.where(top > 130, 130 + (top - 130) * (.6 + .25 * face[q])[..., None], top) / top if n in SOFT else np.minimum(1, 205 / top); T += 26 * (1 - T / 255) ** 3 * (n in SOFT)      # pure white shoes glow in the sun
    if n in SUN:
        soft = lambda r: np.dstack([gaussian_filter(np.where(hd, T[..., i], 0), r) for i in range(3)]) / np.maximum(gaussian_filter(hd.astype(np.float32), r), .02)[..., None]; m, low = soft(9), soft(5); f = (face * hd)[..., None]
        band = np.exp(-((pos[..., 1] - J["Head"][1] - .1) / .032) ** 4) * hd * (nor[..., 2] > .1) * (low[..., 0] - low[..., 1] > 14); T += (T - m) * .3 * f * (1 - band[..., None]) + ((T - low) * .5 + np.maximum(0, np.percentile(low[band > .5], 80, axis=0) - low) * .7) * band[..., None]; T *= 1 - (1 - SUN[n]) * f; q = (gaussian_filter(np.where(hd, T[..., 2] - T[..., 0], -40), 1.5) / 16 + 1).clip(0, 1)[..., None] * hd[..., None]; T += (T.mean(-1, keepdims=True) * [1.06, 1, .93] - T) * q
    ix = distance_transform_edt(~got, return_indices=True)[1]; T, A = T[tuple(ix)], A[tuple(ix)]      # the blank gets whatever's closest
    out = np.dstack([T, A]) if n in DYE else T; Image.fromarray(out.clip(0, 255).astype(np.uint8)).save(f"{src}/{n}.webp", quality=84, alpha_quality=90, exact=True, method=6)
    if n in DYE: d["dye"] = 1; json.dump(d, open(f"{src}/{n}.json", "w"))
if __name__ == "__main__":
    from multiprocessing import Pool
    Pool(4).map(one, names)
