# paints what the light would do right into the picture: dark where cloth meets skin and under the arms, wrinkles, red noses. bake.py calls it once a person.
# needs embreex (pip install embreex). p is meters, y up, z the way they face
import numpy as np
from embreex import rtcore_scene as rtcs
from embreex.mesh_construction import TriangleMesh
RNG = np.random.default_rng(4); U = RNG.random((48, 2)); R_, T_ = np.sqrt(U[:, 0]), U[:, 1] * 2 * np.pi; HEMI = np.stack([R_ * np.cos(T_), R_ * np.sin(T_), np.sqrt(1 - U[:, 0])], 1)
soft = lambda e0, e1, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - e0) / (e1 - e0), 0, 1))
W = RNG.normal(size=(3, 7, 3)); PH = RNG.random((3, 7)) * 6.28
def noise(p, f, k=0): return sum(np.sin((p * f) @ W[k, i] + PH[k, i] + 1.3 * np.sin((p * f * .5) @ W[k, i - 1] + PH[k, i - 1])) for i in range(4)) / 4
ridge = lambda x: (1 - np.abs(np.sin(x))) ** 1.6

# how much of the sky each spot can see, out to about a foot
def sky(P, N, tris, reach=.32):
    sc = rtcs.EmbreeScene(); TriangleMesh(sc, tris.astype(np.float32)); a = np.where(np.abs(N[:, 1:2]) < .9, [[0., 1, 0]], [[1., 0, 0]]); t = np.cross(a, N); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9); b = np.cross(N, t); o = np.zeros(len(P))
    for h in HEMI:
        d = (t * h[0] + b * h[1] + N * h[2]).astype(np.float32); hit = sc.run((P + N * .003).astype(np.float32), d, dists=np.full(len(P), reach, np.float32), query="OCCLUDED"); o += hit < 0
    return o / len(HEMI)

# how high the cloth sits, 0 to about 1. top: a shirt. folds hang off the chest, pull at the armpits, pile up at the hem and the elbows
def cloth(P, J, B, kind, loose, hem):
    j = lambda b: J[B.index(b)]; h = np.zeros(len(P)); n = noise(P, 3.2); n2 = noise(P, 7, 1) * .5; x, y, z = P.T
    if kind == 1:
        mid, che = j("spine2"), j("upperL")[1]; wai = j("spine1")[1]; body = 1 - soft(abs(j("upperL")[0]) * .98, abs(j("upperL")[0]) * 1.12, abs(x)); th = np.arctan2(x, z - mid[2])
        h += body * soft(che - .05, wai, y) * .55 * loose * ridge(th * 4.2 + n * 1.1 + (y - wai) * 3)                                 # drapes
        h += body * np.exp(-np.maximum(0, y - hem - .02) / .075) * .8 * loose * ridge((y - hem) * 46 + n * 1.5 + np.sin(th * 2) * .8)      # piles up at the bottom
        for s in "LR":
            a = j("upper" + s) + [0, -.075, 0]; d = np.linalg.norm((P - a) * [1, 1, .6], axis=1); an = np.arctan2(y - a[1], (x - a[0])); h += np.exp(-(d / .13) ** 2) * .8 * ridge(an * 4.5 + n * 1.4)
            e, u, w = j("fore" + s), j("upper" + s), j("hand" + s); ax = (e - u) / np.linalg.norm(e - u); t = (P - e) @ ax; near = np.linalg.norm(P - e - t[:, None] * ax, axis=1) < .14; h += near * np.exp(-(t / .07) ** 2) * .9 * ridge(t * 52 + n * 2.2 + n2) + near * soft(.03, .2, t) * .5 * ridge(t * 34 + n * 1.6)
    else:
        kn, an_, cr = j("shinL")[1], j("footL")[1], j("thighL")[1] - .06
        for s in "LR":
            k = j("shin" + s); on = (x > 0) == (k[0] > 0); th = np.arctan2(x - k[0], z - k[2]); back = .5 - .5 * np.cos(th)
            h += on * (np.exp(-((y - kn) / .085) ** 2) * (.45 + .55 * back) * ridge((y - kn) * 44 + n * 2.4) + np.exp(-np.maximum(0, y - an_ - .02) / .1) * .95 * loose * ridge((y - an_) * 42 + n * 2.5 + np.sin(th) * 1.2) * (hem < an_ + .15))
            h += on * soft(kn + .02, cr, y) * (1 - soft(cr, cr + .12, y)) * .3 * ridge(th * 2.6 + n * .9 + y * 5)
        c = np.array([0, cr, z.max() * .5]); d = np.hypot(x, y - c[1]); h += (z > 0) * np.exp(-(d / .12) ** 2) * .75 * ridge(np.arctan2(y - c[1] + .04, np.abs(x) + .01) * 5 + n)      # the ones that fan out from the zipper
    return h + n2 * .05

# rgb is 0 to 1 and gets changed in place. at: which pixels, g: 0 nothing dyes it, 1 shirt, 2 pants. slot: which part of the outfit it came from
def paint(rgb, at, P, N, g, slot, tris, J, B, o):
    ao = sky(P, N, tris); A = np.ones(rgb.shape[:2], np.float32); A[at] = ao; M = np.zeros_like(A); M[at] = 1
    from PIL import Image, ImageFilter
    bl = lambda q: np.asarray(Image.fromarray((np.clip(q, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6))).astype(np.float32) / 255
    ao = (bl(A * M) / np.maximum(bl(M), .02))[at]; k = np.clip(.40 + .68 * ao, 0, 1.05) * (.95 + .07 * N[:, 1]); c = rgb[at]
    for kind in (1, 2):
        m = (g == kind) & np.isin(slot, ["top", "bottom"])
        if not m.any() or o.get("loose", 1) == 0: continue      # a bikini doesn't wrinkle
        hem = np.percentile(P[m, 1], .5); lo = o.get("loose", 1); q = P[m]; h0 = cloth(q, J, B, kind, lo, hem); h1 = cloth(q + [0, .006, .002], J, B, kind, lo, hem); f = np.clip(1 + (h0 - h1) * 1.15, .72, 1.3) * (1 - .2 * np.clip(.55 - h0, 0, 1) * soft(0, .35, h0)); k[m] *= f * (1.06 if kind == 1 else 1.04)
    skin = np.isin(slot, ["head", "skin"])
    if skin.any():
        q = P[skin]; s = c[skin]; hd = slot[skin] == "head"; eye = o["eye"]; tip = q[hd][np.argmax(np.where((np.abs(q[hd][:, 0]) < .02) & (q[hd][:, 1] < eye[1]) & (q[hd][:, 1] > eye[1] - .06), q[hd][:, 2], -9))]
        r = np.zeros(len(q)); near = lambda c_, w: np.exp(-(np.linalg.norm(q - c_, axis=1) / w) ** 2)
        r += hd * (near(tip, .022) * .9 + sum(near([x_ * .037, eye[1] - .035, tip[2] - .035], .028) for x_ in (-1, 1)) * .7 + (np.abs(q[:, 0]) > .066) * (np.abs(q[:, 1] - eye[1] + .02) < .05) * .7)
        for sd in "LR": r += near(J[B.index("fore" + sd)], .06) * .5 + near(J[B.index("fingers" + sd)], .035) * .7 + near(J[B.index("shin" + sd)], .09) * .4
        r += noise(q, 24, 2) * .16; r = np.clip(r, -.2, 1)[:, None] * o.get("ruddy", .5)
        if o["dark"]: s = np.clip(s, 0, 1) ** .74; s = s * .8 + (s @ np.array([.3, .55, .15]))[:, None] * [.216, .196, .178]; s = s * (1 + r * [.10, -.03, -.03])
        else: s = s * (1 + r * [.06, -.20, -.17])
        if o.get("stubble"): jaw = hd * soft(eye[1] - .055, eye[1] - .075, q[:, 1]) * soft(eye[1] - .15, eye[1] - .125, q[:, 1]) * (q[:, 2] > tip[2] - .115) * (1 - near([0, eye[1] - .083, tip[2] - .02], .02) * .8); s = s * (1 - (jaw * o["stubble"])[:, None] * [.36, .31, .26])
        if len(o["beard"]):      # whatever's under a beard is in its shade
            from scipy.spatial import cKDTree
            d, _ = cKDTree(o["beard"]).query(q); s = s * (1 - (o.get("shade", .5) * (1 - soft(.004, .016, d)) * hd)[:, None])
        c[skin] = s
    rgb[at] = np.clip(c * k[:, None], 0, 1)
