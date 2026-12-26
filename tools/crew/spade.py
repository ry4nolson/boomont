# spade. python3 spade.py     needs numpy, scipy and pillow
# he starts out as "tee" from people.json (makehuman, cc0), who's grown. so: smaller, a rounder face, no stubble, a mop of hair, a baggy hoodie with a spade on it,
# basketball shorts and headphones. nobody real, nothing here came from a picture. rebake people.json and this has to run again.
import base64, json, os, numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter
from kin import CREW, KIND, bake, step, unpack
WEB = f"{CREW}/.."; SIZE = .87; rnd = np.random.default_rng(13)
HOODIE, SHORTS, INK, HAIR = (158, 160, 166), (27, 29, 34), (20, 20, 23), [(46, 30, 20), (142, 100, 64)]
# where things are in the empty corner of tee's picture
CLOTH, RIB, LOCK, BLACK, RED = (520, 8, 1016, 200), (520, 208, 1016, 244), (520, 256, 760, 500), (776, 256, 880, 360), (896, 256, 1016, 360)
norm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def spade(u, v):      # inside a spade that's 2 tall
    t = np.clip((v + .15) / 1.15, 0, 1); w = np.minimum(1, np.abs(u) * 1.0)
    return ((np.hypot(np.abs(u) - .44, v + .2) < .46) | ((v >= -.2) & (v < 1) & (w < .88 * (1 - t ** 1.25))) | ((v < -.15) & (v > -.95) & (np.abs(u) < .07 + .3 * np.clip((-v - .3) / .65, 0, 1) ** 2.4)))

class More:      # new pieces, glued on the end
    def __init__(s): s.P, s.uv, s.B, s.F = [], [], [], []
    def grid(s, P, uv, B, flip=False):
        a, b = P.shape[:2]; o = sum(len(p) for p in s.P); s.P.append(P.reshape(-1, 3)); s.uv.append(uv.reshape(-1, 2)); s.B.append(B.reshape(-1, 24))
        i, j = np.meshgrid(np.arange(a - 1), np.arange(b - 1), indexing="ij"); q = o + i * b + j; f = np.concatenate([np.stack([q, q + b, q + 1], -1).reshape(-1, 3), np.stack([q + 1, q + b, q + b + 1], -1).reshape(-1, 3)]); s.F.append(f[:, ::-1] if flip else f)
def on(box, u, v): return np.stack([(box[0] + 2 + np.clip(u, 0, 1) * (box[2] - box[0] - 4)) / 1024, (box[1] + 2 + np.clip(v, 0, 1) * (box[3] - box[1] - 4)) / 1024], -1)
def only(shape, **w):
    B = np.zeros((*shape, 24)); 
    for k, v in w.items(): B[..., int(k[1:])] = v
    return B

HC, HR = np.array([0, 1.694, .052]), np.array([.083, .114, .112])
def extras(J, far):
    m = More(); n = 7 if far else 12; out = []
    for s in (7, 12):      # sleeves
        a, e, w = J[s], J[s + 1], J[s + 2]; L1, L2 = np.linalg.norm(e - a), np.linalg.norm(w - e); L = L1 + L2; at = np.r_[.025, .06, .11, .17, L1 - .03, L1 + .02, L1 + .07, L1 + .13, L - .075, L - .045, L - .02, L - .008, L + .012]; rad = np.r_[.05, .067, .074, .073, .067, .066, .066, .064, .064, .062, .053, .042, .040]
        if far: at, rad = at[[0, 2, 4, 6, 8, 11, 12]], rad[[0, 2, 4, 6, 8, 11, 12]]
        c = np.where((at < L1)[:, None], a + (e - a) * (at / L1)[:, None], e + (w - e) * ((at - L1) / L2)[:, None]); d = norm(np.where((at < L1)[:, None], e - a, w - e) * 1. + 0); d = norm(d + norm(np.gradient(c, axis=0))); u = norm(np.cross(d, [0, 0, 1.])); v = np.cross(d, u); th = np.linspace(0, 2 * np.pi, n + 1)
        bump = 1 + (0 if far else .035) * np.sin(th[None] * 2 + at[:, None] * 60) * (at < L - .02)[:, None]; P = c[:, None] + (u[:, None] * np.cos(th)[None, :, None] + v[:, None] * np.sin(th)[None, :, None]) * (rad[:, None] * bump)[..., None]; P[..., 1] -= .006
        k = step(L1 - .06, L1 + .06, at)[:, None] * np.ones(n + 1); B = np.zeros((*k.shape, 24)); B[..., s], B[..., s + 1] = 1 - k, k; uv = on(CLOTH, np.broadcast_to(th / 2 / np.pi, k.shape), np.broadcast_to((at / L)[:, None], k.shape)); cuff = at > L - .012; uv[cuff] = on(RIB, np.broadcast_to(th / 2 / np.pi, k.shape), np.broadcast_to(((at - L + .012) / .03)[:, None], k.shape))[cuff]
        m.grid(P, uv, B); out.append((s, a, norm(e - a), rad[1]))
    # the hood, down behind his neck
    a, b = (13, 6) if far else (25, 9); th = np.linspace(-2.2, 2.2, a)[:, None]; ph = np.linspace(-.35, np.pi * 1.25, b)[None]; fat = .016 + .046 * np.cos(th / 2) ** 2; back = np.cos(th / 2) ** 2; r = .078 + fat * (1 - np.cos(ph)); y = 1.505 + .028 * back + fat * 1.15 * np.sin(ph) - .035 * back * (1 - np.cos(ph)) - .055 * (1 - back) ** 2
    P = np.stack([np.sin(th) * r * 1.08, y, .025 - np.cos(th) * r], -1); m.grid(P, on(CLOTH, (th + 2.2) / 4.4 + 0 * ph, .1 + ph / 5 + 0 * th), only(P.shape[:2], b3=.8, b4=.2), True)
    # hair: a cap, then a mess on top of it. it all starts at the crown and goes out, and the front falls over his forehead
    a, b = (12, 5) if far else (24, 9); az = np.linspace(0, 2 * np.pi, a + 1); deep = 1.62 - .5 * np.clip(np.cos(az), 0, 1) ** .6; e = np.linspace(0, 1, b)[:, None] * deep; q = np.stack([np.sin(e) * np.sin(az), np.cos(e), np.sin(e) * np.cos(az)], -1)
    m.grid(HC + q * HR, on(LOCK, np.abs((az * 3 / np.pi) % 2 - 1) + 0 * e, .15 + e / 2.4), only(q.shape[:2], b5=1), False)
    N = 60 if far else 150; g = np.random.default_rng(5)
    for i in range(N):
        t = (i + .5) / N; az = i * 2.39996; lim = 1.5 - .42 * max(0, np.cos(az)) ** .6; e0 = .12 + lim * t ** .6 * .92; long = g.uniform(.05, .075) * (1.25 if far else 1); curl = g.uniform(-1, 1); wide = g.uniform(.011, .016) * (1.7 if far else 1); ring = []
        for k in range(3 if far else 4):
            f = k / (2 if far else 3); e1 = e0 + f * long / .1; a1 = az + curl * .55 * f * f; lift = 1.03 + .16 * np.sin(np.pi * min(1, f * .85)) + .05 * f; q = np.array([np.sin(e1) * np.sin(a1), np.cos(e1), np.sin(e1) * np.cos(a1)]); c = HC + q * HR * lift; side = norm(np.array([np.cos(a1), 0, -np.sin(a1)])); r = wide * [.9, 1.1, .85, .12][k if not far else [0, 1, 3][k]]
            ring.append([c + side * r, c + q * r * .75, c - side * r, c - q * r * .4, c + side * r])
        R = np.array(ring); x0 = g.uniform(0, .8); u = x0 + np.array([0, .06, .12, .18, .2]); m.grid(R, on(LOCK, np.broadcast_to(u, R.shape[:2]), np.broadcast_to(np.linspace(.1, .95, len(R))[:, None], R.shape[:2])), only(R.shape[:2], b5=1), True)
    # headphones
    a = 9 if far else 17; t = np.linspace(0, np.pi, a)[:, None]; sq = np.array([[0, -.016], [.012, -.014], [.012, .014], [0, .016], [0, -.016]]); P = np.stack([np.cos(t) * (.108 + sq[None, :, 0]), 1.672 + np.sin(t) * (.166 + sq[None, :, 0]), .042 + sq[None, :, 1] + 0 * t], -1); m.grid(P, on(BLACK, .5 + 0 * P[..., 0], .5 + 0 * P[..., 0]), only(P.shape[:2], b5=1))
    c = 8 if far else 18; th = np.linspace(0, 2 * np.pi, c + 1)[None]
    for s in (1, -1):
        for prof, box in (([(.080, 0), (.080, .036), (.098, .041), (.104, .036)], BLACK), ([(.104, .036), (.118, .031), (.122, .022), (.122, 0)], RED)):
            q = np.array(prof); P = np.stack([s * q[:, :1] + 0 * th, 1.665 + q[:, 1:] * np.cos(th) * 1.12, .042 + q[:, 1:] * np.sin(th)], -1); m.grid(P, on(box, .5 + 0 * P[..., 0], .5 + 0 * P[..., 0]), only(P.shape[:2], b5=1), s > 0)
    return m, out

def fit(m, J, far):      # hoodie and head shape, on the grown up size. gives back the pieces that go away
    P, N, G, b = m["pos"][:, :3] / 12000., m["nor"][:, :3] / 127., m["pos"][:, 3].copy(), m["bone"][np.arange(len(m["pos"])), m["wt"].argmax(1)]; was = P.copy(); F = m["idx"]; more, arms = extras(J, far)
    shirt, pants, skin = G == 1, G == 2, G == 0; y = P[:, 1].copy(); P[shirt] += N[shirt] * [1, .2, 1] * .013 * step(1.56, 1.50, y[shirt])[:, None]; low = shirt & (y < 1.3); P[low, 0] *= 1 + .07 * step(1.3, 1.08, y[low]) - .05 * step(1.03, .985, y[low]); P[low, 2] = .02 + (P[low, 2] - .02) * (1 + .06 * step(1.3, 1.08, y[low])); hem = shirt & (y < 1.1); P[hem, 1] -= .05 * step(1.1, .98, y[hem])
    for s, a, d, r in arms:      # his t-shirt sleeves tuck up inside the long ones
        k = shirt & (((P - a) @ d) > .035) & (((m["bone"] == s) * m["wt"]).sum(1) > 150); q = P[k] - a; t = q @ d; off = q - t[:, None] * d; l = np.linalg.norm(off, axis=1); lim = np.interp(t, [.035, .085, .2], [.12, .062, .055]); P[k] = a + t[:, None] * d + off * np.minimum(1, lim / np.maximum(l, 1e-6))[:, None]
    P[pants] += N[pants] * [1, 0, 1] * (.010 * step(.95, .75, y[pants]))[:, None]
    face = skin & np.isin(b, [4, 5]) & (y > 1.55); x, Y, z = P[face].T; eye = 1.6985 - .014
    r = np.hypot(np.abs(x) - .036, Y - eye); k = 1 + .13 * np.exp(-(r / .017) ** 2) * (z > .1); x2 = np.sign(x) * (.036 + (np.abs(x) - .036) * k); Y2 = eye + (Y - eye) * k      # bigger eyes, smaller nose, a shorter softer chin
    nose = (np.abs(x) < .024) * step(1.625, 1.638, Y) * step(1.69, 1.67, Y) * step(.135, .15, z); z2 = z - (z - .142) * .38 * nose; x2 *= 1 - .12 * nose; jaw = step(1.64, 1.575, Y) * step(-.01, .06, z); x2 *= 1 - .10 * jaw; Y2 += np.where((Y < 1.655) & (z > 0), (1.655 - Y) * .16 * step(0, .07, z), 0); z2 -= .010 * jaw * step(.08, .13, z); P[face] = np.stack([x2, Y2, z2], -1)
    drop = np.zeros(len(P), bool); drop[skin & np.isin(b, [7, 8, 12, 13])] = 1; gone = (G[F[:, 0]] == 3) | drop[F].all(1)
    return P, N, was, more, gone

def small(P, w, J):      # everything about him gets shorter, his head less than the rest
    S = np.array([.9, 1, .93]); c = J[5]; h = (w[:, 5] + .5 * w[:, 4])[:, None]; body = P * np.where(np.abs(P[:, :1]) > 0, S, S); arm = w[:, 7:11].sum(1) + w[:, 12:16].sum(1); body[:, 0] += np.sign(P[:, 0]) * 0 * arm
    head = c * [1, 1, .93] + (P - c) * 1.10; return (body * (1 - h) + head * h) * SIZE

def paint(T, L0, tris):
    H, W = T.shape[:2]; pos, nor, bone, got = bake(L0, W, H); L = T @ [.3, .59, .11]; yy, xx = np.mgrid[:H, :W]; x, y, z = pos[..., 0], pos[..., 1], pos[..., 2]; out = T.copy(); n = rnd.normal(0, 1, (H, W)); heather = 1 + .05 * n + .035 * gaussian_filter(n, 1.2) * 3
    shirt = got & (xx < 512) & (yy < 204); pants = got & (xx < 512) & (yy >= 204) & (yy < 512); skin = got & (yy >= 512) & (xx < 736); hd = skin & (xx >= 384)
    l = gaussian_filter(np.clip(L, 60, 205), 1.5); f = .62 + .38 * np.clip(l / 178, 0, 1.08); rib = (y < 1.035) & shirt; f = np.where(rib, f * (.86 + .1 * np.sin(np.arctan2(x, z) * 130)), f)
    line = lambda d, w=.003: 1 - .38 * np.exp(-(d / w) ** 2); front = (z > .05) & shirt; side = np.interp(y, [1.05, 1.10, 1.185], [.125, .125, .082]); f = np.where(front & (y > 1.045) & (y < 1.19), f * line(np.abs(x) - side), f); f = np.where(front & (np.abs(x) < .085), f * line(y - 1.185), f)      # the pocket
    out[shirt] = (np.array(HOODIE) * (f * heather)[..., None])[shirt]
    string = front & (np.abs(np.abs(x) - .03 - .004 * np.sin(y * 60)) < .0032) & (y > 1.40) & (y < 1.52); out[string] = (232, 232, 228); tip = string & (y < 1.412); out[tip] = (60, 60, 64)
    for k, cy, s in ((front, 1.305, .066), ((z < 0) & shirt, 1.29, .098)): q = gaussian_filter((spade(x / s, (y - cy) / s) & k).astype(float), .8)[..., None] * .93 * k[..., None]; out = out * (1 - q) + np.array(INK) * q
    l = gaussian_filter(np.clip(L, 70, 200), 3); f = .7 + .3 * l / 150; out[pants] = (np.array(SHORTS) * (f * (1 + .05 * n))[..., None])[pants]; stripe = pants & (np.abs(nor[..., 0]) > .8) & (np.abs(z - .02) < .016); out[stripe] = (np.array([205, 206, 210]) * f[..., None])[stripe]
    # skin: the stubble and the red nose go, the brows lighten up, and he gets some color in his cheeks
    clean = np.median(T[hd & (np.abs(x) < .05) & (y > 1.72) & (y < 1.75) & (z > .1)], 0); wide = np.dstack([gaussian_filter(np.where(hd, T[..., c], clean[c]), 14) for c in range(3)]); lips = np.exp(-((x / .03) ** 2 + ((y - 1.612) / .013) ** 2) ** 2) * (z > .1); eyes = np.exp(-(((np.abs(x) - .037) / .024) ** 2 + ((y - 1.686) / .013) ** 2) ** 2) * (z > .08); face = hd & (z > .02)
    k = np.where(hd, .85 * step(1.74, 1.70, y) * (1 - .8 * lips) * (1 - eyes), 0)[..., None]; out = np.where(hd[..., None], out + (clean * (.80 + .20 * step(1.56, 1.64, y))[..., None] - wide) * k, out)
    brow = face & (np.abs(y - 1.708) < .013) & (np.abs(x) < .066) & (out @ [.3, .59, .11] < 135); out[brow] = out[brow] * .5 + np.array([128, 92, 66]) * .5
    q = (.2 * np.exp(-(((np.abs(x) - .044) / .016) ** 2 + ((y - 1.645) / .014) ** 2)) * face)[..., None]; out = out * (1 - q) + np.array([222, 128, 108]) * q; tone = 1.0 + 0 * L; out[skin] = out[skin] * 1.03 + 2
    shin = skin & (y < .6) & (out @ [.3, .59, .11] < 142); out[shin] = clean * .9      # the dark ring where his socks used to throw a shadow
    shoe = got & (xx >= 736) & (yy >= 768) & (xx < 928); g = L[shoe]; out[shoe] = np.clip(g * 1.5 + 60, 0, 214)[:, None] * [1, 1, 1.01]
    ix = distance_transform_edt(~got, return_indices=True)[1]; out = out[tuple(ix)]      # this also covers up everything of tee's that isn't used
    def box(b, a): out[b[1] - 3:b[3] + 3, b[0] - 3:b[2] + 3] = np.array(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((b[2] - b[0] + 6, b[3] - b[1] + 6), Image.BICUBIC))
    a = rnd.normal(0, 1, (192, 496)); fold = gaussian_filter(rnd.normal(0, 1, (192, 496)), (4, 26)) * 9; box(CLOTH, np.array(HOODIE) * (.93 + .05 * a + .16 * np.tanh(fold))[..., None])
    a = np.sin(np.arange(496) / 496 * 2 * np.pi * 40); box(RIB, np.array(HOODIE) * np.broadcast_to(.80 + .11 * a, (36, 496))[..., None])
    s = gaussian_filter(rnd.normal(0, 1, (244, 240)), (24, .9)); s = (s - s.min()) / np.ptp(s); v = np.linspace(0, 1, 244)[:, None]; t = np.clip(.12 + .55 * v + .9 * (s - .5), 0, 1)[..., None]; box(LOCK, np.array(HAIR[0]) * (1 - t) + np.array(HAIR[1]) * t); box(BLACK, np.full((8, 8, 3), 34.)); box(RED, np.full((8, 8, 3), (178, 40, 38)) * 1.)
    return out.clip(0, 255).astype(np.uint8)

def normals(P, F, w): S = np.zeros((w.max() + 1, 3)); n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); [np.add.at(S, w[F[:, i]], n) for i in range(3)]; return norm(S)[w]
def weld(P): w = np.unique(np.round(P * 6000).astype(int), axis=0, return_inverse=True)[1]; return w.ravel()

p = next(q for q in json.load(open(f"{WEB}/people.json"))["people"] if q["name"] == "tee"); T = np.asarray(Image.open(f"{WEB}/p/people-tee.webp").convert("RGB")).astype(float); J = np.array(p["J"]).reshape(-1, 3); lods = [unpack(l) for l in p["lod"]]; pic = None
for far, (l, m) in enumerate(zip(p["lod"], lods)):
    P, N, was, more, gone = fit(m, J, far); F = m["idx"][~gone]
    if not far: k = dict(m, idx=F, pos=np.c_[np.round(P * 12000), np.where(m["pos"][:, 3] == 5, 5, 0)]); pic = paint(T, k, F)
    w0 = np.zeros((len(P), 24)); np.add.at(w0, (np.repeat(np.arange(len(P)), 4), m["bone"].ravel()), m["wt"].ravel() / 255); wd = weld(was); N = norm(N + normals(P, m["idx"], wd) - normals(was, m["idx"], wd)); Q, B = np.concatenate(more.P), np.concatenate(more.B); f = np.concatenate(more.F); M = normals(Q, f, weld(Q)); o = len(P)
    P, N, w, uv, F = np.r_[P, Q], np.r_[N, M], np.r_[w0, B], np.r_[m["uv"] / 65535, np.concatenate(more.uv)], np.r_[F, f + o]; G = np.r_[np.where(m["pos"][:, 3] == 5, 5, 0), np.zeros(len(Q), int)]; P = small(P, w, J)
    top = np.argsort(-w, axis=1)[:, :4]; v = np.take_along_axis(w, top, 1); v = np.round(v / v.sum(1, keepdims=True) * 255).astype(int); v[:, 0] += 255 - v.sum(1); keep = np.unique(F); at = np.zeros(len(P), int); at[keep] = np.arange(len(keep)); F = at[F]
    new = dict(pos=np.c_[np.round(P * 12000), G], nor=np.c_[np.round(N * 127), 0 * G], uv=np.round(uv * 65535), bone=top, wt=v); l.update({k: base64.b64encode(a[keep].astype(KIND[k][0]).tobytes()).decode() for k, a in new.items()}, idx=base64.b64encode(F.astype("<u2").tobytes()).decode(), n=len(keep), t=len(F)); print(len(F), "tris", len(keep), "verts")
p["J"] = [round(float(v), 4) for v in small(J, np.eye(24), J).ravel()]; p["name"] = "spade"; p.pop("sex", 0)
json.dump(p, open(f"{CREW}/spade.json", "w"), separators=(",", ":")); Image.fromarray(pic).save(f"{CREW}/spade.webp", quality=86, method=6)
