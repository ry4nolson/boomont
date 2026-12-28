# the faces you can pick on the make page: six kinds, men and women, for any body. comes out as web/faces.json (every shape in one file) and a picture each, web/p/face-*.webp
# python3 -I faces.py <makehuman data> <wardrobe> <vrm-avatar-maker> <scratch dir> <web dir>, then node faces.mjs <scratch dir> <meshopt_simplifier.module.js> <web dir>
# same sources as bake.py, all cc0. they've all got the same corners in the same order, so only where those corners are is different. measured from between the eyes, in meters
import sys, os, re, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image, ImageFilter
import light
MH, WD, VM, TMP, WEB = sys.argv[1:6]; os.makedirs(TMP, exist_ok=True)
lin = lambda s: np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4)
srgb = lambda l: np.where(l <= .0031308, l * 12.92, 1.055 * np.clip(l, 0, None) ** (1 / 2.4) - .055)
b = lambda name, k, both=True: {f"{name.split('/')[0]}/{'l-' if both else ''}{name.split('/')[1]}": k}
W, H = 704, 1024; HB = (.63, .17, 1., .86); EYE = 88; NECK = 224      # the eyes go in a corner of the picture nothing else uses, and the neck gets a strip along the bottom

# mix: how much of each makehuman face. shape: makehuman targets on top (l- does both sides). skin, brow, eye: which picture
FACES = [
  dict(n="white-m", mix=dict(caucasian=1), sex="male", skin="young_caucasian", brow="001", eye="blue", stubble=.3, shape={"nose/nose-scale-vert-incr": .3, "chin/chin-width-incr": .2}),
  dict(n="black-m", mix=dict(african=1), sex="male", skin="young_african", brow="002", eye="brown", stubble=.3, shape={"nose/nose-width3-incr": .25, "mouth/mouth-upperlip-volume-incr": .3, "mouth/mouth-lowerlip-volume-incr": .3, "eyes/l-eye-scale-incr": .15}),
  dict(n="hispanic-m", mix=dict(caucasian=.5, asian=.25, african=.25), sex="male", skin="middleage_caucasian", brow="002", eye="brown", stubble=.6, shape={"nose/nose-width2-incr": .3, "cheek/l-cheek-bones-incr": .3, "head/head-square": .3}),
  dict(n="asian-m", mix=dict(asian=1), sex="male", skin="young_asian", brow="002", eye="brown", stubble=.1, shape={"cheek/l-cheek-bones-incr": .3}),
  dict(n="southasian-m", mix=dict(caucasian=.68, african=.32), sex="male", skin="middleage_caucasian", brow="006", eye="brown", stubble=.75, shape={"nose/nose-hump-incr": .35, "nose/nose-scale-vert-incr": .25, "eyes/l-eye-scale-incr": .35, "eyes/l-eye-bag-incr": .4, "mouth/mouth-lowerlip-volume-incr": .3, "head/head-oval": .4}),
  dict(n="mideast-m", mix=dict(caucasian=1), sex="male", skin="middleage_caucasian", brow="006", eye="brownlight", stubble=.9, shape={"nose/nose-hump-incr": .7, "nose/nose-scale-vert-incr": .5, "nose/nose-scale-depth-incr": .3, "nose/nose-point-down": .3, "head/head-rectangular": .3, "eyes/l-eye-corner2-down": .3}),
  dict(n="white-f", mix=dict(caucasian=1), sex="female", skin="young_caucasian", brow="007", eye="green", shape={"nose/nose-scale-vert-decr": .3, "nose/nose-point-up": .25}),
  dict(n="black-f", mix=dict(african=1), sex="female", skin="young_african", brow="010", eye="brown", shape={"mouth/mouth-upperlip-volume-incr": .35, "mouth/mouth-lowerlip-volume-incr": .3, "cheek/l-cheek-bones-incr": .25}),
  dict(n="hispanic-f", mix=dict(caucasian=.55, asian=.25, african=.2), sex="female", skin="young_caucasian", brow="010", eye="brown", shape={"mouth/mouth-lowerlip-volume-incr": .3, "cheek/l-cheek-volume-incr": .25}),
  dict(n="asian-f", mix=dict(asian=1), sex="female", skin="young_asian", brow="010", eye="brown", shape={"head/head-oval": .2}),
  dict(n="southasian-f", mix=dict(caucasian=.7, african=.3), sex="female", skin="young_caucasian", brow="010", eye="brown", shape={"nose/nose-hump-incr": .2, "eyes/l-eye-scale-incr": .35, "mouth/mouth-lowerlip-volume-incr": .35, "head/head-oval": .4}),
  dict(n="mideast-f", mix=dict(caucasian=1), sex="female", skin="young_caucasian", brow="006", eye="brownlight", shape={"nose/nose-hump-incr": .45, "nose/nose-scale-vert-incr": .25, "eyes/l-eye-scale-incr": .25, "mouth/mouth-lowerlip-volume-incr": .2}),
]
# on every woman's face: a smaller jaw, fuller lips and bigger eyes. makehuman's are hard to tell apart from the men without any hair on
HERS = {"chin/chin-width-decr": .35, "mouth/mouth-upperlip-height-incr": .2, "mouth/mouth-lowerlip-height-incr": .2, "eyes/l-eye-scale-incr": .25, "mouth/mouth-angles-up": .2}; HIS = {"mouth/mouth-angles-up": .1}

def obj(path, group=None):
    v, vt, f, ft, on = [], [], [], [], group is None
    for l in open(path):
        p = l.split()
        if not p: continue
        if p[0] == "v": v.append([float(x) for x in p[1:4]])
        elif p[0] == "vt": vt.append([float(x) for x in p[1:3]])
        elif p[0] == "g" and group: on = p[1] == group
        elif p[0] == "f" and on:
            c = [q.split("/") for q in p[1:]]; a = [int(q[0]) - 1 for q in c]; t = [int(q[1]) - 1 if len(q) > 1 and q[1] else 0 for q in c]
            for i in range(1, len(a) - 1): f.append([a[0], a[i], a[i + 1]]); ft.append([t[0], t[i], t[i + 1]])
    return np.array(v), np.array(vt), np.array(f), np.array(ft)
BV, BT, BF, BFT = obj(f"{MH}/3dobjs/base.obj", "body")
def target(name):
    d = np.zeros((len(BV), 3))
    for l in open(f"{MH}/targets/{name}.target"):
        q = l.split()
        if len(q) == 4 and q[0][0] != "#": d[int(q[0])] = [float(x) for x in q[1:]]
    return d
def refs(path):      # which spots on the body a piece hangs on
    r, on, sc = [], False, {}
    for l in open(path):
        q = l.split()
        if not q or q[0][0] == "#": continue
        if q[0] in ("x_scale", "y_scale", "z_scale"): sc["xyz".index(q[0][0])] = (int(q[1]), int(q[2]), float(q[3]))
        elif q[0] == "verts": on = True
        elif on and re.match(r"^\d+$", q[0]): r.append([int(q[0]), 0, 0, 1, 0, 0, 0, 0, 0] if len(q) == 1 else [int(x) for x in q[:3]] + [float(x) for x in q[3:9]])
        elif q[0] == "delete_verts": on = False
    return np.array(r, float), sc
def fit(m, V): r, sc = m; i = r[:, :3].astype(int); s = [abs(V[sc[n][0]][n] - V[sc[n][1]][n]) / sc[n][2] if n in sc else 1 for n in range(3)]; return (V[i] * r[:, 3:6, None]).sum(1) + r[:, 6:9] * s
WT = json.load(open(f"{MH}/rigs/default_weights.mhw"))["weights"]; HW, NW, ALL = np.zeros(len(BV)), np.zeros(len(BV)), np.zeros(len(BV))
for k, l in WT.items():
    n = k.split(".")[0]; to = NW if n.startswith("neck") else None if re.match("spine|breast|clavicle|shoulder|upperarm|lowerarm|wrist|metacarpal|finger|upperleg|lowerleg|foot|toe|root|pelvis", n) else HW
    for i, w in l:
        ALL[i] += w
        if to is not None: to[i] += w
HW /= np.maximum(ALL, 1e-9); NW /= np.maximum(ALL, 1e-9)
def raster(img, uv, val, fn):
    h, w = img.shape[:2]; P = np.stack([uv[..., 0] * w, (1 - uv[..., 1]) * h], -1)
    for t in range(len(P)):
        a, b_, c = P[t]; x0, y0 = np.maximum(0, np.floor(P[t].min(0) - 1).astype(int)); x1, y1 = np.minimum([w, h], np.ceil(P[t].max(0) + 1).astype(int)); d = (b_[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b_[1] - a[1])
        if x1 <= x0 or y1 <= y0 or abs(d) < 1e-6: continue
        X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); u = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; v = ((b_[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b_[1] - a[1])) / d; e = 1.2 / np.sqrt(abs(d)); m = (u > -e) & (v > -e) & (u + v < 1 + e)
        if m.any(): fn(img, (Y[m].astype(int), X[m].astype(int)), val[t][0] * (1 - u[m] - v[m])[:, None] + val[t][1] * u[m][:, None] + val[t][2] * v[m][:, None])
tex = lambda n: Image.open(f"{VM}/web/assets/textures/{n}")
EV, ET, EF, EFT = obj(f"{MH}/eyes/low-poly/low-poly.obj"); EM = refs(f"{MH}/eyes/low-poly/low-poly.mhclo")
refuv = np.zeros((len(BV), 2)); refuv[BF.ravel()] = BT[BFT.ravel()]
# the head and enough neck to tuck into anybody's collar
hu = BT[BFT]; ishead = (hu[..., 0] > HB[0] + .001).all(1) & (1 - hu[..., 1] > HB[1]).all(1) & (1 - hu[..., 1] < HB[3]).all(1) & ((HW + NW)[BF].mean(1) > .3); F, FT = BF[ishead], BFT[ishead]; isneck = ~ishead & ((HW + NW)[BF].mean(1) > .12) & (HW + NW > .02)[BF].all(1)
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components      # the biggest piece is the neck, the rest is the inside of the mouth
e_ = np.concatenate([BFT[isneck][:, [0, 1]], BFT[isneck][:, [1, 2]]]); _, lab = connected_components(coo_matrix((np.ones(len(e_)), (e_[:, 0], e_[:, 1])), (len(BT), len(BT))), False); lab = lab[BFT[:, 0]]; isneck &= lab == np.bincount(lab[isneck]).argmax(); NF, NFT = BF[isneck], BFT[isneck]
key = np.stack([F.ravel(), FT.ravel()], 1); U_, inv = np.unique(key, axis=0, return_inverse=True); idx = inv.reshape(-1, 3); ek, einv = np.unique(np.stack([EF.ravel(), EFT.ravel()], 1), axis=0, return_inverse=True); eidx = einv.reshape(-1, 3)
nk, ni = np.unique(np.stack([NF.ravel(), NFT.ravel()], 1), axis=0, return_inverse=True); nidx = ni.reshape(-1, 3); nb = BT[NFT].reshape(-1, 2); nlo, nhi = nb.min(0), nb.max(0)
uv = BT[U_[:, 1]]; uv = np.stack([(uv[:, 0] - HB[0]) / (HB[2] - HB[0]), (1 - uv[:, 1] - HB[1]) / (HB[3] - HB[1])], 1); eu = ET[ek[:, 1]]; eu = np.stack([(2 + eu[:, 0] * (EYE - 4)) / W, (H - EYE + 2 + (1 - eu[:, 1]) * (EYE - 4)) / H], 1)
nu = (BT[nk[:, 1]] - nlo) / (nhi - nlo); nu = np.stack([(4 + nu[:, 0] * (W - 8)) / W, (H + 4 + (1 - nu[:, 1]) * (NECK - 8)) / H], 1); uv = np.concatenate([uv, nu]); idx = np.concatenate([idx, nidx + len(U_)]); U_ = np.concatenate([U_, nk[:, :2]]); full = lambda u: u * [1, H / (H + NECK)]
out = dict(uv=full(np.concatenate([uv, eu])).round(5).ravel().tolist(), head=np.concatenate([HW[U_[:, 0]], np.ones(len(ek))]).round(3).tolist(), neck=np.concatenate([NW[U_[:, 0]], np.zeros(len(ek))]).round(3).tolist(), eye=len(uv), flat=[.97, (H + 3) / (H + NECK)], idx=idx.ravel().tolist(), eidx=(eidx + len(uv)).ravel().tolist(), faces={})
print(len(idx), "triangles", len(uv), "corners", len(eidx), "in the eyes")
for c in FACES:
    if len(sys.argv) > 6 and c["n"] not in sys.argv[6:]: continue
    V = BV.copy(); s = c["sex"]
    for r, k in c["mix"].items(): V += target(f"macrodetails/{r}-{s}-young") * k
    V += target(f"macrodetails/universal-{s}-young-averagemuscle-averageweight")
    for t, k in [*c.get("shape", {}).items(), *(HERS if s == "female" else HIS).items()]:
        for n in ([t, t.replace("/l-", "/r-")] if "/l-" in t else [t]): V += target(n) * k
    ev = fit(EM, V); mid = ev.mean(0); mid[0] = 0; front = ev[:, 2].max()      # between the eyes, right at the front of them, the same spot looks.js measures from
    o = np.array([0, mid[1], front]); P = np.concatenate([V[U_[:, 0]], ev[ek[:, 0]]]); P = (P - o) * .1; out["faces"][c["n"]] = P.round(6).ravel().tolist()
    # the picture. brows go straight on, then everybody gets evened out to the same middle tone, so the slider does the same thing to all of them
    im = np.asarray(tex(f"skin_{c['skin']}_{s}.jpg").convert("RGB")).astype(np.float32) / 255; dark = "african" in c["skin"]
    bn = f"eyebrow{c['brow']}"; bd = f"{WD}/eyebrows/{bn}/{bn}"; _, bt, bf, bft = obj(bd + ".obj"); br = refs(bd + ".mhclo")[0]; bw = np.asarray(tex(bn + ".webp").convert("RGBA")).astype(np.float32) / 255; bh, bwd = bw.shape[:2]; at = (refuv[br[:, :3].astype(int)] * br[:, 3:6, None]).sum(1)
    im = im.copy(); BR = np.zeros(im.shape[:2] + (4,), np.float32)
    def brow(g, px, q): BR[px] = bw[np.clip(((1 - q[:, 1]) * bh).astype(int), 0, bh - 1), np.clip((q[:, 0] * bwd).astype(int), 0, bwd - 1)]
    raster(im, at[bf], bt[bft], brow)
    x0, x1, y0, y1 = int(HB[0] * im.shape[1]), im.shape[1], int(HB[1] * im.shape[0]), int(HB[3] * im.shape[0]); crop = lambda a: np.stack([np.asarray(Image.fromarray(a[y0:y1, x0:x1, i]).resize((W, H), Image.LANCZOS)) for i in range(a.shape[2])], -1)
    h, bro = lin(np.clip(crop(im), 0, 1)), np.clip(crop(BR), 0, 1)
    strip = np.zeros((NECK, W, 3)); on = np.zeros((NECK, W), bool); q = np.stack([uv[nidx + len(uv) - len(nk)][..., 0], 1 - (uv[nidx + len(uv) - len(nk)][..., 1] * H - H) / NECK], -1)
    def paste(g, px, v): g[px] = im[np.clip(((1 - v[:, 1]) * im.shape[0]).astype(int), 0, im.shape[0] - 1), np.clip((v[:, 0] * im.shape[1]).astype(int), 0, im.shape[1] - 1)]; on[px] = True
    raster(strip, q, BT[nk[:, 1]][nidx], paste); strip = lin(strip); strip[~on] = np.median(strip[on], 0); h = np.concatenate([h, strip]); bro = np.concatenate([bro, np.zeros((NECK, W, 4))]); HH = H + NECK
    yy, xx = np.mgrid[0:HH, 0:W]; yy = yy / H; xx = xx / W; face = (((xx - .62) / .13) ** 2 + ((yy - .5) / .14) ** 2 < 1); was = np.median(h[face], 0); want = np.array([.50, .285, .19]); h = h * (want / was); lum = h @ np.array([.3, .55, .15]); calm = .6 if dark else .2; lip = np.exp(-((xx - .757) / .04) ** 2 - ((yy - .504) / .06) ** 2)[..., None]; h = h + (lum[..., None] * want / (want @ np.array([.3, .55, .15])) - h) * calm * (1 - lip * .6)
    # painted light: under the chin, in the ears, beside the nose
    N = np.zeros_like(P); T = np.concatenate([idx, eidx + len(uv)]); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); [np.add.at(N, T[:, j], fn) for j in range(3)]
    hit, buf = np.zeros((HH, W), bool), np.zeros((HH, W, 6)); N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
    def spot(g, px, v): g[px] = v; hit[px] = True
    q = full(uv[idx]); q[..., 1] = 1 - q[..., 1]; raster(buf, q, np.concatenate([P[idx], N[idx]], -1), spot); ys, xs = np.nonzero(hit); p, n = buf[ys, xs, :3], buf[ys, xs, 3:]; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    ao = np.ones((HH, W), np.float32); ao[ys, xs] = light.sky(p, n, P[idx], .12); m_ = np.asarray(Image.fromarray((hit * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))) / 255; ao = np.asarray(Image.fromarray((ao * hit * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))) / 255 / np.maximum(m_, .05); h *= np.where(hit, np.clip(.42 + .66 * ao, 0, 1.04), 1)[..., None]
    pos = np.zeros((HH, W, 3)); pos[ys, xs] = p; X, Y, Z = np.moveaxis(pos, -1, 0); S = light.soft; tip = p[(np.abs(p[:, 0]) < .02) & (p[:, 1] < 0) & (p[:, 1] > -.06), 2].max(); near = lambda q, w: np.exp(-(((X - q[0]) ** 2 + (Y - q[1]) ** 2 + (Z - q[2]) ** 2) / w ** 2)) * hit
    if dark:      # the hair on their scalp was painted on speckled. up close that's lint, so it fades in smooth instead
        d = (1 - S(.12, .8, lum / (want @ np.array([.3, .55, .15])))) * (hit & ((Y > .025) | (Z < -.055)) & ~((np.abs(X) > .07) & (Y < .02) & (Y > -.05) & (Z > -.11))); d = np.asarray(Image.fromarray((d * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))) / 255; d = S(.08, .8, d)[..., None]; h = h * (1 - np.clip(d * 3, 0, 1)) + (want * .9 * (1 - d) + np.array([.022, .019, .018]) * d) * np.clip(d * 3, 0, 1) * (.75 + .5 * np.clip(lum[..., None] / .2, 0, 1))
    red = near((0, -.04, tip), .02) * .5 + sum(near((k * .04, -.037, tip - .035), .026) for k in (-1, 1)) * (.7 if s == "female" else .4); h *= 1 + red[..., None] * np.array([.05, -.10, -.08])
    if c.get("stubble"): jaw = hit * S(-.05, -.078, Y) * S(-.16, -.13, Y) * S(tip - .135, tip - .09, Z) * (1 - near((0, -.073, tip - .02), .021) * .95); h *= 1 - (jaw * c["stubble"])[..., None] * np.array([.42, .38, .32])
    if s == "female":      # lashes, and a little color on the lips
        lid = np.zeros((HH, W)); e = P[len(uv):]
        for k in (-1, 1): g = e[e[:, 0] * k > 0]; cx, cy = g[:, 0].mean(), g[:, 1].mean(); d = np.hypot((X - cx) / .0165, (Y - cy - .001) / .0078); lid = np.maximum(lid, hit * (Z > tip - .06) * np.exp(-((d - 1) / .28) ** 2) * (.35 + .65 * S(-.004, .004, Y - cy)))
        h *= 1 - .62 * lid[..., None]; r = h[..., 0] / np.maximum(h[..., 1], 1e-4); base = want[0] / want[1]; lips = np.clip((r / base - 1.12) * 3, 0, 1) * near((0, -.072, tip - .014), .024); h *= 1 + lips[..., None] * np.array([-.04, -.22, -.12])
    k = np.clip(bro[..., 3:], 0, 1) ** .7 * .95; h = h * (1 - k) + (np.array([.055, .036, .026]) if c["n"][:5] != "white" else np.array([.12, .075, .045])) * k * (.6 + .8 * bro[..., :1])
    # down at the collar it's one plain color, so it matches whatever neck it lands on
    low = np.where(hit, S(*((-.082, -.104) if s == 'male' else (-.066, -.086)), Y + .4 * (Z + .1)), 0)[..., None]; h = h * (1 - low) + want * .82 * low
    from scipy.ndimage import binary_erosion, distance_transform_edt; ok = binary_erosion(hit, iterations=2); _, (iy, ix) = distance_transform_edt(~ok, return_indices=True); h = h[iy, ix]      # past the edge it's whatever the edge was, or it shows up as a light line down the jaw
    a = srgb(np.clip(h, 0, 1)); a[H - 12:H + 16, W - 40:] = srgb(want * .82); a[H - EYE:H, :EYE] = np.asarray(tex(f"eye_{c['eye']}.jpg").convert("RGB").resize((EYE, EYE), Image.LANCZOS)) / 255
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(f"{TMP}/{c['n']}.png"); Image.open(f"{TMP}/{c['n']}.png").save(f"{WEB}/p/face-{c['n']}.webp", quality=84, method=6); print(c["n"], "chin", round(P[:len(uv)][(np.abs(P[:len(uv), 0]) < .01) & (P[:len(uv), 2] > -.03), 1].min(), 3), "back", round(P[:, 2].min(), 3), "low", round(P[:, 1].min(), 3), "top", round(P[:, 1].max(), 3), "wide", round(P[:, 0].max(), 3), "tip", round(tip, 3), flush=True)
json.dump(out, open(f"{TMP}/faces.json", "w"))
