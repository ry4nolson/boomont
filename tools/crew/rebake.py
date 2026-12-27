"""somebody whose picture is cut into a thousand pieces. thinning one of those out drags every piece into the next one, and their face comes out cracked.
this forgets the old pieces: glue the model back into one skin, thin that out, cut it into a few big ones and paint them off the full size model.
goes in between pull.js and pack.mjs, and only for somebody who's already in the game, because it keeps the bones they have:
python3 rebake.py <pull.js out dir> <out dir> <web/crew> name=triangles[:how much bigger the face is on the picture] ...
needs numpy, scipy, pillow, xatlas and meshoptimizer"""
import base64, ctypes as C, json, re, sys
import meshoptimizer as mo
import numpy as np
import xatlas
from PIL import Image
from scipy.spatial import cKDTree

SRC, OUT, GAME = sys.argv[1:4]
mo.simplifier.lib.meshopt_simplifyWithAttributes.argtypes = [C.c_void_p, C.c_void_p, C.c_size_t, C.c_void_p, C.c_size_t, C.c_size_t, C.c_void_p, C.c_size_t, C.c_void_p, C.c_size_t, C.c_void_p, C.c_size_t, C.c_float, C.c_uint, C.c_void_p]      # the python side forgot to say


def look(img, uv):      # what color's there. blends the four pixels around it
    h, w = img.shape[:2]; x, y = np.clip(uv[:, 0] * w - 0.5, 0, w - 1.001), np.clip(uv[:, 1] * h - 0.5, 0, h - 1.001); i, j = x.astype(int), y.astype(int); a, b = (x - i)[:, None], (y - j)[:, None]
    return (img[j, i] * (1 - a) + img[j, i + 1] * a) * (1 - b) + (img[j + 1, i] * (1 - a) + img[j + 1, i + 1] * a) * b


def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def dots(P, F, per):      # points all over a model, evenly, about `per` to a square meter times how much each face matters
    e = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); area = np.linalg.norm(e, axis=1) / 2; rng = np.random.default_rng(1); n = np.maximum(3, rng.poisson(area * per)); t = np.repeat(np.arange(len(F)), n); r = rng.random((len(t), 2)); s = np.sqrt(r[:, 0]); return t, np.stack([1 - s, s * (1 - r[:, 1]), s * r[:, 1]], 1), unit(e)


for arg in sys.argv[4:]:
    name, spec = arg.split("="); want, big = (spec.split(":") + ["2.2"])[:2]; want, big = int(want), float(big); d = json.load(open(f"{SRC}/{name}.json")); img = np.asarray(Image.open(f"{SRC}/{name}.webp").convert("RGB"), np.float32)
    names = []; P, N, UV, B, K, F = [], [], [], [], [], []; at = 0
    for m in d["meshes"]:
        p = np.array(m["pos"], np.float32).reshape(-1, 3); w = np.array(m["wt"], np.float32).reshape(-1, 4); ids = [names.index(x) if x in names else (names.append(x), len(names) - 1)[1] for x in m["names"]]
        P.append(p); N.append(np.array(m["nor"], np.float32).reshape(-1, 3)); UV.append(np.array(m["uv"], np.float32).reshape(-1, 2)); B.append(np.array(ids)[np.array(m["bone"], int)].reshape(-1, 4)); K.append(w); F.append(np.array(m["idx"], np.int64).reshape(-1, 3) + at); at += len(p)
    P, N, UV, B, K, F = map(np.concatenate, (P, N, UV, B, K, F)); hd = [i for i, x in enumerate(names) if re.search("head(_end|front)?$", x, re.I)]; full = np.zeros((len(P), len(names)), np.float32)
    for k in range(4): np.add.at(full, (np.arange(len(P)), B[:, k]), K[:, k])
    # one point per place. the two sides of a sheet stay two
    key = np.concatenate([np.round(P * 20000).astype(np.int64), np.round(N * 0.51).astype(np.int64)], 1); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); n = len(first); cnt = np.bincount(inv, minlength=n)[:, None]
    mean = lambda v: np.stack([np.bincount(inv, v[:, i], n) for i in range(v.shape[1])], 1) / cnt
    p, nr, w, col = P[first], unit(mean(N)), mean(full), mean(look(img, UV) / 255); f = inv[F]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; face = w[:, hd].sum(1)
    old = json.load(open(f"{GAME}/{name}.json")); l = old["lod"][0]; raw = lambda k, t: np.frombuffer(base64.b64decode(l[k]), t).reshape(l["n"], -1); real = raw("pos", np.int16)[:, 3] != 5; op, on, ob, ow = raw("pos", np.int16)[real, :3] / 12000, unit(raw("nor", np.int8)[real, :3].astype(np.float32)), raw("bone", np.uint8)[real], raw("wt", np.uint8)[real] / 255.0
    ds, nb = cKDTree(np.concatenate([op, on * 0.02], 1)).query(np.concatenate([p, nr * 0.02], 1), k=4); w = np.zeros((n, 24)); nk = 1 / (ds + 0.001) ** 2; nk /= nk.sum(1)[:, None]
    for a in range(4):
        for b in range(4): np.add.at(w, (np.arange(n), ob[nb[:, a], b]), ow[nb[:, a], b] * nk[:, a])
    names = [str(i) for i in range(24)]
    att = np.concatenate([nr * 0.3, col * 0.35], 1).astype(np.float32) * (1 + face[:, None] * 1.6).astype(np.float32); flat = f.astype(np.uint32).ravel(); dst = np.zeros(len(flat), np.uint32); got = mo.simplify_with_attributes(dst, flat, p.astype(np.float32), att, np.ones(6, np.float32), target_index_count=want * 3, target_error=1.0, options=0); f = dst[:got].reshape(-1, 3).astype(np.int64)
    # new pieces. the face gets more of the picture than its share
    part = face[f].mean(1) > 0.6; own = [(np.unique(f[sel], return_inverse=True), k) for sel, k in ((part, big), (~part, 1)) if sel.any()]; size = np.sqrt(sum(np.linalg.norm(np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]), axis=1).sum() / 2 * k * k for t, k in ((f[part], big), (f[~part], 1)))); fit = 0.9
    while True:
        atlas = xatlas.Atlas(); c, o = xatlas.ChartOptions(), xatlas.PackOptions(); c.max_iterations = 3; c.max_cost = 10; c.normal_deviation_weight = 1; o.padding = 3; o.bilinear = True; o.create_image = False; o.resolution = 1280; o.texels_per_unit = float(1280 / size * fit)
        for (ids, g), k in own: atlas.add_mesh((p[ids] * k).astype(np.float32), g.reshape(-1, 3).astype(np.uint32), nr[ids].astype(np.float32))
        atlas.generate(c, o)
        if atlas.atlas_count == 1: break
        fit *= 0.97
    print(name, len(f), "triangles,", atlas.chart_count, "pieces, picture", atlas.width, atlas.height, round(fit, 2))
    vm, nf, nu, b = [], [], [], 0
    for i, ((ids, _), _) in enumerate(own): v, g, u = atlas[i]; vm.append(ids[v]); nf.append(g.astype(np.int64) + b); nu.append(u); b += len(v)
    vm, nf, nu = map(np.concatenate, (vm, nf, nu)); side = np.ceil(np.array([atlas.width, atlas.height]) / 4).astype(int) * 4
    # paint it. every pixel finds the closest spots on the real one that face the same way
    t, bc, fn = dots(P, F, 1.6e6); q = (P[F[t]] * bc[:, :, None]).sum(1); qn = unit((N[F[t]] * bc[:, :, None]).sum(1)); qc = look(img, (UV[F[t]] * bc[:, :, None]).sum(1)); tree = cKDTree(np.concatenate([q, qn * 0.012], 1)); w_, h_ = side; pic = np.zeros((h_, w_, 3), np.float32); have = np.zeros((h_, w_), bool); S, X, Y, Q, M = 1, [], [], [], []
    px = nu * [w_, h_] if nu.max() <= 1.001 else nu
    for tri in nf:
        a, bb, cc = px[tri]; x0, y0 = np.floor(np.minimum(np.minimum(a, bb), cc)).astype(int) - 1; x1, y1 = np.ceil(np.maximum(np.maximum(a, bb), cc)).astype(int) + 1; gx, gy = np.meshgrid(np.arange(max(0, x0), min(w_, x1)), np.arange(max(0, y0), min(h_, y1))); gx, gy = gx.ravel(), gy.ravel(); D = (bb[0] - a[0]) * (cc[1] - a[1]) - (bb[1] - a[1]) * (cc[0] - a[0])
        if abs(D) < 1e-9: continue
        x, y = gx + 0.5 - a[0], gy + 0.5 - a[1]; v = (x * (cc[1] - a[1]) - y * (cc[0] - a[0])) / D; z = (y * (bb[0] - a[0]) - x * (bb[1] - a[1])) / D; ok = (v > -0.02) & (z > -0.02) & (v + z < 1.02)
        if not ok.any(): continue
        l = np.stack([1 - v - z, v, z], 1)[ok]; X.append(gx[ok]); Y.append(gy[ok]); Q.append(l @ p[vm[tri]]); M.append(l @ nr[vm[tri]])
    X, Y, Q, M = map(np.concatenate, (X, Y, Q, M)); dist, near = tree.query(np.concatenate([Q, unit(M) * 0.012], 1), k=6, workers=-1); k = 1 / (dist + 0.0004) ** 2; pic[Y, X] = (qc[near] * k[:, :, None]).sum(1) / k.sum(1)[:, None]; have[Y, X] = True
    from scipy.ndimage import distance_transform_edt      # bleed the edges out so nothing in between shows
    ij = distance_transform_edt(~have, return_distances=False, return_indices=True); pic = pic[ij[0], ij[1]]
    Image.fromarray(np.clip(pic + 0.5, 0, 255).astype(np.uint8)).save(f"{OUT}/{name}.webp", quality=int(90), method=6)
    ws = w[vm]; top = np.argsort(-ws, 1)[:, :4]; tw = np.take_along_axis(ws, top, 1); tw /= tw.sum(1, keepdims=True); uv = px / [w_, h_]; dark = np.unravel_index(np.argmin(pic.sum(2) + (~have) * 999), have.shape)
    out = {"rig": {"J": old["J"], "A": old["A"]}, "dark": [float((dark[1] + 0.5) / w_), float((dark[0] + 0.5) / h_)], "meshes": [{"name": name, "names": names, "pos": p[vm].round(6).ravel().tolist(), "nor": nr[vm].round(4).ravel().tolist(), "uv": uv.round(6).ravel().tolist(), "bone": top.ravel().tolist(), "wt": tw.round(4).ravel().tolist(), "idx": nf.ravel().tolist()}]}
    for k_ in ("tail", "dye"):
        if k_ in d: out[k_] = d[k_]
    json.dump(out, open(f"{OUT}/{name}.json", "w")); print("  ", w_, h_, round(have.mean(), 2), "full")
