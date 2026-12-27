# puts a boomont pd uniform on somebody who's already in the game: python3 cop.py <web> [name ...]
# or takes one of ryan's cops out of meshy, who came dressed, and swaps the badge and the patches meshy made up for ours: python3 cop.py <web> cop=<pack.mjs out dir> ...     needs numpy, scipy, pillow, trimesh, embreex and meshoptimizer
# reads the packed people (people.json and crew/), writes cop and swat into people.json and cop2, cop3, cop4 into crew/. the cloth gets painted by where it is on the body,
# and the collar, belt, badge and the rest are little shapes laid on whatever the body does there, so it works on anybody.
import base64, json, os, sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.ndimage import binary_erosion, distance_transform_edt, gaussian_filter
from scipy.spatial import cKDTree
import meshoptimizer, trimesh
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../people")); import light
WEB = sys.argv[1]
B = ["hips", "spine1", "spine2", "spine3", "neck", "head"] + [b + s for s in "LR" for b in ["shoulder", "upper", "fore", "hand", "fingers"]] + [b + s for s in "LR" for b in ["thigh", "shin", "foot", "toe"]]
# base: whose body. belt: how high it sits, front and back. neck: where cloth stops, front and back. sleeve: how far down the upper arm it goes (1 is the elbow). shoe: ankle height
CAST = {
    "swat": dict(base="gym", sex="male", belt=(.935, .955), neck=(1.45, 1.52), shoe=.10, trouser=1, swat=1, shades=1, eye=1.625, off=.010),
}
# out of meshy, already in uniform. badge and name: where on the chest, x and y in meters. old: how far around those to paint over what was there. patch: how far down the upper arm the patch sits, and how much of the arm to clean off
CAST |= {
    "cop":  dict(dressed=1, sex="male", badge=(.120, 1.422), name=(-.120, 1.420), old=.045, patch=(.27, .6)),
    "cop2": dict(dressed=1, sex="female", badge=(.104, 1.345), name=(-.104, 1.319), old=.045, patch=(.31, .66)),
    "cop3": dict(dressed=1, sex="male", badge=(.117, 1.354), name=(-.110, 1.313), old=.045, patch=(.27, .62)),
    "cop4": dict(dressed=1, sex="male", badge=(.141, 1.412), name=(-.141, 1.408), old=.045, patch=(.30, .6)),
}
SHIRT, PANTS, BLACK = np.array([52, 56, 78.]), np.array([47, 50, 67.]), np.array([44, 46, 50.]); STRIP = 64      # the badge and the leather get their own strip down the right side of the picture
import ctypes as C; _f = meshoptimizer.simplifier.lib.meshopt_simplifyWithAttributes; _z = C.c_size_t; _f.argtypes = [C.POINTER(C.c_uint), C.POINTER(C.c_uint), _z, C.POINTER(C.c_float), _z, _z, C.POINTER(C.c_float), _z, C.POINTER(C.c_float), _z, C.POINTER(C.c_ubyte), _z, C.c_float, C.c_uint, C.POINTER(C.c_float)]; _f.restype = _z      # the python package has this list one short
un = lambda s, t, k: np.frombuffer(base64.b64decode(s), t).reshape(-1, k)
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
soft = light.soft

def unpack(l):
    p = un(l["pos"], "<i2", 4); g = p[:, 3]; F = un(l["idx"], "<u2", 3).astype(int); F = F[(g[F] < 5).all(1)]; use = np.unique(F); to = np.zeros(len(p), int); to[use] = np.arange(len(use))
    return dict(p=p[use, :3] / 12000., n=un(l["nor"], "i1", 4)[use, :3] / 127., uv=un(l["uv"], "<u2", 2)[use] / 65535., b=un(l["bone"], "u1", 4)[use].astype(int), w=un(l["wt"], "u1", 4)[use] / 255., f=to[F])
def thin(m, want):
    if len(m["f"]) <= want: return m
    f = np.where((m["b"] == 5).any(1), 2., 1.)[:, None]; at = np.hstack([m["n"] * f, m["uv"] * 32 * f]).astype(np.float32); out = np.zeros(m["f"].size, np.uint32)
    k = meshoptimizer.simplify_with_attributes(out, m["f"].astype(np.uint32).ravel().copy(), m["p"].astype(np.float32).copy(), at.copy(), np.array([.25, .25, .25, .5, .5], np.float32), target_index_count=want * 3, target_error=.3)
    F = out[:k].reshape(-1, 3).astype(int); use = np.unique(F); to = np.zeros(len(m["p"]), int); to[use] = np.arange(len(use)); return {**{q: m[q][use] for q in "p n uv b w".split()}, "f": to[F]}
def pack(m):
    n = len(m["p"]); w = np.round(m["w"] * 255).astype(int); w[:, 0] += 255 - w.sum(1); assert n < 65536
    return dict(n=n, t=len(m["f"]), pos=b64(np.hstack([np.round(m["p"] * 12000), np.zeros((n, 1))]).astype("<i2")), nor=b64(np.hstack([np.round(m["n"] * 127), np.zeros((n, 1))]).astype("i1")), uv=b64(np.round(np.clip(m["uv"], 0, 1) * 65535).astype("<u2")), bone=b64(m["b"].astype("u1")), wt=b64(w.astype("u1")), idx=b64(m["f"].astype("<u2")))

# ---------------------------------------------------------------- the strip. x, y, w, h on it
AT = dict(badge=(2, 2, 60, 68), patch=(2, 74, 60, 68), name=(2, 146, 60, 20), leather=(2, 170, 60, 24), black=(2, 198, 60, 20), steel=(2, 222, 60, 20), gold=(2, 246, 60, 20), lens=(2, 270, 60, 40), yellow=(2, 314, 60, 20), cloth=(2, 338, 60, 60), mic=(2, 402, 60, 40), swat=(2, 446, 60, 24), vest=(2, 474, 60, 60), helmet=(2, 538, 60, 40))
def strip(H):
    k = 8; im = Image.new("RGB", (STRIP * k, H * k), (20, 20, 23)); d = ImageDraw.Draw(im); box = lambda n: [v * k for v in (AT[n][0], AT[n][1], AT[n][0] + AT[n][2], AT[n][1] + AT[n][3])]
    font = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", s)
    for n, c in dict(leather=(24, 23, 24), black=(17, 18, 20), steel=(168, 170, 172), gold=(196, 152, 62), lens=(16, 18, 20), yellow=(206, 168, 34), cloth=tuple(int(v) for v in SHIRT), mic=(22, 23, 25), swat=(26, 27, 30), vest=(29, 30, 33), helmet=(38, 40, 44)).items(): x0, y0, x1, y1 = box(n); d.rectangle([x0 - 2 * k, y0 - 2 * k, x1 + 2 * k, y1 + 2 * k], fill=c)
    x0, y0, x1, y1 = box("badge"); d.rectangle([0, 0, x1 + 16, y1 + 16], fill=(176, 132, 50)); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2 - 6      # a plain gold shield. nobody's real one
    for i in range(48): a = i / 48 * 6.2832; d.line([cx, cy, cx + np.cos(a) * 330, cy + np.sin(a) * 330], fill=(214, 172, 84) if i % 2 else (150, 108, 36), width=14)
    d.ellipse([cx - 150, cy - 150, cx + 150, cy + 150], fill=(232, 196, 112), outline=(120, 84, 26), width=10); d.ellipse([cx - 112, cy - 112, cx + 112, cy + 112], fill=(34, 46, 84)); d.text((cx, cy), "409", font=font(104), fill=(244, 214, 136), anchor="mm")
    d.text((cx, y0 + 62), "BOOMONT", font=font(64), fill=(60, 38, 8), anchor="mm"); d.text((cx, y1 - 92), "POLICE", font=font(50), fill=(60, 38, 8), anchor="mm")
    x0, y0, x1, y1 = box("patch"); d.rectangle([0, y0 - 16, x1 + 16, y1 + 16], fill=(202, 162, 74)); d.rectangle([x0 + 26, y0 + 26, x1 - 26, y1 - 26], fill=(24, 30, 52)); cx = (x0 + x1) / 2; d.text((cx, y0 + 96), "BOOMONT", font=font(62), fill=(238, 214, 150), anchor="mm"); d.text((cx, y1 - 90), "P D", font=font(100), fill=(238, 214, 150), anchor="mm")
    for q, wd in ((210, 130), (262, 170), (314, 210)): d.polygon([(cx, y0 + q - 80), (cx - wd / 2, y0 + q + 14), (cx + wd / 2, y0 + q + 14)], fill=(70, 128, 74))      # a pine tree
    x0, y0, x1, y1 = box("name"); d.rectangle([0, y0 - 16, x1 + 16, y1 + 16], fill=(206, 164, 78)); d.text(((x0 + x1) / 2, (y0 + y1) / 2), "UNIT 409", font=font(88), fill=(40, 26, 8), anchor="mm")
    x0, y0, x1, y1 = box("swat"); d.text(((x0 + x1) / 2, (y0 + y1) / 2), "SWAT", font=font(146), fill=(222, 222, 214), anchor="mm")
    x0, y0, x1, y1 = box("lens"); [d.line([0, y, x1 + 16, y], fill=tuple(int(a + (b - a) * ((y - y0) / (y1 - y0))) for a, b in zip((14, 17, 22), (74, 66, 54)))) for y in range(y0, y1)]
    x0, y0, x1, y1 = box("mic"); [d.line([x0 + 90, y0 + 60 + i * 36, x1 - 90, y0 + 60 + i * 36], fill=(62, 64, 68), width=14) for i in range(6)]
    return np.asarray(im.resize((STRIP, H), Image.LANCZOS)).astype(np.float32)

# ---------------------------------------------------------------- what they carry
class Gear:
    def __init__(s, m, J, W, H):
        s.J, s.W, s.H, s.parts = J, W, H, []; own = m["b"][np.arange(len(m["p"])), m["w"].argmax(1)]; arm = np.isin(own, [B.index(b + q) for b in ("upper", "fore", "hand", "fingers") for q in "LR"]); s.m = m; s.tree = cKDTree(m["p"])
        s.body = trimesh.Trimesh(m["p"], m["f"][~arm[m["f"]].any(1)], process=False); s.all = trimesh.Trimesh(m["p"], m["f"], process=False)
    def uv(s, n, u, v): x, y, w, h = AT[n]; u, v = (u, v) if n in ("badge", "patch", "name", "mic", "swat") else (.25 + np.asarray(u, float) * .5, .25 + np.asarray(v, float) * .5); u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float)); return np.stack([(s.W - STRIP + x + .5 + u * (w - 1)) / s.W, (y + .5 + v * (h - 1)) / s.H], -1)
    # farthest thing a line from o going out d touches
    def out(s, o, d, mesh=None):
        o, d = np.atleast_2d(o).astype(float), np.atleast_2d(d).astype(float); d = d / np.linalg.norm(d, axis=1, keepdims=True); p, r, t = (mesh or s.body).ray.intersects_location(o + d * 1.0, -d, multiple_hits=False); q = np.full((len(o), 3), np.nan); q[r] = p; return q
    def add(s, p, n, uv, f, bone=None):
        p = np.asarray(p, float); n = np.asarray(n, float); n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); f = np.asarray(f, int); c = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); bad = (c * n[f].mean(1)).sum(1) < 0; f[bad] = f[bad][:, ::-1]
        if bone is None: i = s.tree.query(p)[1]; b, w = s.m["b"][i], s.m["w"][i]
        elif bone == "mid": i = np.full(len(p), s.tree.query(p.mean(0))[1]); b, w = s.m["b"][i], s.m["w"][i]      # stiff, all of it goes where the middle goes
        else: b = np.tile([B.index(bone), 0, 0, 0], (len(p), 1)); w = np.tile([1., 0, 0, 0], (len(p), 1))
        s.parts.append(dict(p=p, n=n, uv=np.asarray(uv), b=b, w=w, f=f))
    # a box. c: middle, size, ax: which way is right, up and out
    def box(s, c, size, ax, tex, bone, face=None):
        P, N, T, F = [], [], [], []; ax = np.array(ax, float); h = np.array(size) / 2
        for a in range(3):
            for sg in (1, -1):
                if a == 2 and sg < 0: continue
                u, v = [(2, 1), (0, 2), (0, 1)][a]; k = len(P)
                for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)): l = np.zeros(3); l[a] = sg * h[a]; l[u] = x * h[u]; l[v] = y * h[v]; tp = .86 if a != 2 and l[2] > 0 or a == 2 else 1; l[:2] *= tp; P.append(np.array(c) + l @ ax); N.append(ax[a] * sg + ax[2] * .25); T.append(s.uv(face if face and a == 2 else tex, x * .5 + .5, .5 - y * .5))
                F += [[k, k + 1, k + 2], [k, k + 2, k + 3]]
        s.add(P, N, T, F, bone)
    def frame(s, d): d = np.array(d, float); d /= np.linalg.norm(d); up = np.array([0, 1., 0]); r = np.cross(up, d); r /= np.linalg.norm(r); return [r, np.cross(d, r), d]
    # a flat thing laid on the cloth: nx by ny squares around c, seen from way
    def decal(s, c, w, h, way, tex, off, nx=2, ny=2, bone=None, shape=None, mesh=None, dome=0):
        if bone and mesh is None:      # find out how the body slopes there first
            r, u, d = s.frame(way); q = s.out([np.array(c) + r * x * w * .5 + u * y * h * .5 for x in (-1, 0, 1) for y in (-1, 0, 1)], [d] * 9); q = q[~np.isnan(q[:, 0])]
            if len(q) > 5: q = q[np.abs((q - np.median(q, 0)) @ d) < .03]; c = q.mean(0); v = np.linalg.svd(q - c)[2][2]; way = v * np.sign(v @ d); c = c - way * .05
        r, u, d = s.frame(way); g = [(x / nx, y / ny) for y in range(ny + 1) for x in range(nx + 1)]; o = np.array([np.array(c) + r * (x - .5) * w + u * (.5 - y) * h for x, y in g]); q = s.out(o - d * .0, np.tile(d, (len(o), 1)), mesh); bad = np.isnan(q[:, 0]); q[bad] = o[bad]
        if bone: q = o + d * np.nanmax((q - o) @ d)      # stiff: rides on the highest spot
        q = q + d * off
        if shape: q = np.array([q[i] + r * (shape(x, y) - x) * w for i, (x, y) in enumerate(g)])
        if dome: q += d * np.array([dome * (1 - (2 * x - 1) ** 2) for x, y in g])[:, None]
        n = np.array([d + r * (x - .5) * (1.2 if dome else .3) for x, y in g]); f = [t for y in range(ny) for x in range(nx) for a in [y * (nx + 1) + x] for t in ([a, a + 1, a + nx + 2], [a, a + nx + 2, a + nx + 1])]; s.add(q, n, s.uv(tex, [x for x, _ in g], [y for _, y in g]), f, bone)

    # the one on the shoulder. down: how far down the upper arm, 1 is the elbow
    def patch(s, sd, down):
        k = 1 if sd == "L" else -1; u, e = s.J[B.index("upper" + sd)], s.J[B.index("fore" + sd)]; ax = (e - u) / np.linalg.norm(e - u); d = np.array([k, 0, 0]) - ax * ax[0] * k; G_c = u + (e - u) * down
        r = -ax; d = d / np.linalg.norm(d); fr = [np.cross(-ax, d), -ax, d]; K = 2 if len(s.m["f"]) < 3000 else 5; g = [(x / K, y / K) for y in range(K + 1) for x in range(K + 1)]; o = np.array([G_c + fr[0] * (x - .5) * .066 + fr[1] * (.5 - y) * .074 for x, y in g]); q = s.out(o, np.tile(d, (len(g), 1)), s.all); ok = ~np.isnan(q[:, 0]); q[~ok] = q[ok].mean(0); q += d * (.008 if K == 2 else .004); s.add(q, [d + fr[0] * (x - .5) for x, y in g], s.uv("patch", [x for x, y in g], [y for x, y in g]), [t for y in range(K) for x in range(K) for a in [y * (K + 1) + x] for t in ([a, a + 1, a + K + 2], [a, a + K + 2, a + K + 1])])
    def done(s):
        m = s.m; out = {q: np.concatenate([m[q]] + [x[q] for x in s.parts]) for q in "p n uv b w".split()}; at, F = len(m["p"]), [m["f"]]
        for x in s.parts: F.append(x["f"] + at); at += len(x["p"])
        out["f"] = np.concatenate(F); return out

def dress(name, c, m, J, W, H, far):
    G = Gear(m, J, W, H); j = lambda b: J[B.index(b)]; N = 16 if far else 30; bf, bb = c["belt"]
    # the belt
    th = np.arange(N + 1) / N * 2 * np.pi; way = np.stack([np.sin(th), th * 0, np.cos(th)], 1); y = (bf + bb) / 2 + (bf - bb) / 2 * np.cos(th); mid = np.array([0, 0, G.body.vertices[np.abs(G.body.vertices[:, 1] - (bf + bb) / 2) < .05][:, 2].mean()]); R = np.zeros(N + 1)
    for dy in (-.02, 0, .02): o = np.tile(mid, (N + 1, 1)); o[:, 1] = y + dy; q = G.out(o, way); R = np.fmax(R, np.linalg.norm((q - o)[:, [0, 2]], axis=1))
    R[-1] = R[0]; r2 = np.maximum(R, (np.roll(R[:-1], 1)[np.arange(N + 1) % N] + np.roll(R[:-1], -1)[np.arange(N + 1) % N]) / 2); R = r2 + .002; r_at = lambda a: np.interp(a % (2 * np.pi), th, R); y_at = lambda a: (bf + bb) / 2 + (bf - bb) / 2 * np.cos(a)
    P, Nn, T, F = [], [], [], []; rows = [(-.012, .024, .5), (.009, .022, .1), (.009, -.022, -.1), (-.012, -.024, -.5)]
    for o, dy, ny in rows: P += list(np.stack([way[:, 0] * (R + o), y + dy, way[:, 2] * (R + o) + mid[2]], 1)); Nn += list(way + [0, ny * 2, 0]); T += list(G.uv("leather", (th * 4 / np.pi) % 1, .5 - dy * 18))
    for r in range(3):
        for i in range(N): a = r * (N + 1) + i; F += [[a, a + 1, a + N + 2], [a, a + N + 2, a + N + 1]]
    G.add(P, Nn, T, F, "hips")
    def hang(deg, size, tex, drop=0, off=0, face=None): a = np.radians(deg); d = np.array([np.sin(a), 0, np.cos(a)]); G.box(np.array([0, y_at(a) + drop, mid[2]]) + d * (r_at(a) + .009 + size[2] / 2 + off), size, G.frame(d), tex, "hips", face)
    hang(0, (.058, .040, .008), "steel" if c["base"] != "dad" else "gold")
    hang(-88, (.046, .150, .034), "leather", -.070); hang(-86, (.028, .060, .030), "black", .034, .002); hang(92, (.050, .092, .030), "black", -.018)      # holster, what's in it, radio
    if not far: hang(92, (.009, .100, .009), "black", .074, .006); hang(27, (.030, .064, .020), "leather", -.004); hang(40, (.030, .064, .020), "leather", -.004); hang(-34, (.050, .052, .020), "leather"); hang(62, (.034, .090, .024), "black", -.022); hang(62, (.028, .026, .028), "yellow", .030); hang(150, (.060, .050, .022), "leather"); hang(-140, (.040, .070, .024), "leather", -.006)
    # badge, name, patches, the mic on the shoulder
    top = j("upperL")[1]; ux = abs(j("upperL")[0]); back = np.array([0, 0, -.05]); F_ = [0, .08, 1]; hi = top - .035 if c["sex"] == "male" else top - .02
    if c.get("swat"):
        rows = [bf + .055, bf + .10, bf + .17, bf + .24, bf + .31, top - .075, top - .02]; K = 14 if far else 26; a = np.arange(K + 1) / K * 2 * np.pi; w = np.stack([np.sin(a), a * 0, np.cos(a)], 1); g = []
        for y_ in rows: o = np.tile([0, y_, mid[2]], (K + 1, 1)); q = G.out(o, w); r = np.linalg.norm((q - o)[:, [0, 2]], axis=1); r = np.where(np.isnan(r), np.nanmedian(r), r); r = np.minimum(r, ux * 1.02); r[-1] = r[0]; g.append(r)
        g = np.maximum(np.array(g), gaussian_filter(np.array(g), (.6, 0))); P, Nn, T, F = [], [], [], []; ring = [(0, -.004, -1)] + [(i, .024, .2 * (i - 3) / 3) for i in range(7)] + [(6, -.03, 1.5)]
        for i, o_, ny in ring: P += list(np.stack([w[:, 0] * (g[i] + o_), a * 0 + rows[i], w[:, 2] * (g[i] + o_) + mid[2]], 1)); Nn += list(w + [0, ny, 0]); T += list(G.uv("vest", a / 6.3, i / 6 + a * 0))
        for q_ in range(len(ring) - 1):
            for i in range(K): x = q_ * (K + 1) + i; F += [[x, x + 1, x + K + 2], [x, x + K + 2, x + K + 1]]
        G.add(P, Nn, T, F)
        for sg in (1, -1):      # straps over the shoulders
            M = 5 if far else 9; P, Nn, T, F = [], [], [], []; e0, e1 = (np.interp(top - .035, rows, g[:, i_]) + .018 for i_ in (0, K // 2)); x = sg * ux * .62
            for i in range(M + 1):
                t = i / M * np.pi; d = np.array([0, np.sin(t), np.cos(t)]); o = np.array([[x + v, top - .035, mid[2]] for v in (-.026, .026)]); q = G.out(o, [d, d]); q = np.where(np.isnan(q), o + d * .09, q) + d * .014
                if i in (0, M): q[:, 2] = mid[2] + (e0 if i == 0 else -e1)
                P += list(q); Nn += [d, d]; T += list(G.uv("vest", [0, 1], t / 3.2))
            for i in range(M): a_ = i * 2; F += [[a_, a_ + 1, a_ + 3], [a_, a_ + 3, a_ + 2]]
            G.add(P, Nn, T, F)
        for sg in (1, -1): y_ = top - .10; k = np.interp(y_, rows, g[:, 0 if sg > 0 else K // 2]) + .027; G.add([[x * sg, y_ + v, mid[2] + sg * k] for x, v in ((-.075, .030), (.075, .030), (.075, -.030), (-.075, -.030))], [[0, 0, sg]] * 4, G.uv("swat", [0, 1, 1, 0], [0, 0, 1, 1]), [[0, 1, 2], [0, 2, 3]], "mid")
        for x in (-.075, 0, .075): G.box([x, bf + .125, mid[2] + np.interp(bf + .125, rows, g[:, 0]) + .032], (.062, .095, .024), G.frame([x * 3, 0, 1]), "leather", "mid")
        hd = m["p"][(m["b"][:, 0] == 5) & (m["w"][:, 0] > .8)]; hc = np.array([hd[:, 0].mean(), hd[:, 1].max() - .125, (hd[:, 2].min() + hd[:, 2].max()) / 2 - .008]); rx, rz = np.abs(hd[hd[:, 1] > hc[1] + .02][:, 0]).max() + .026, (hd[hd[:, 1] > hc[1] + .02][:, 2].max() - hd[hd[:, 1] > hc[1] + .02][:, 2].min()) / 2 + .026; ry = .125 + .028
        K = 12 if far else 22; L = 4 if far else 7; P, Nn, T, F = [], [], [], []; a = np.arange(K + 1) / K * 2 * np.pi
        for i in range(L + 2): e = np.clip(i, 0, L) / L; low = .18 - .50 * (.5 - .5 * np.cos(a)) - .12 * np.sin(a) ** 2; ph = low + (np.pi / 2 - low) * e; sh_ = 1.05 if i <= 1 else 1.0; sh_ = .93 if i == L + 1 else sh_; ph = low if i == L + 1 else ph; d = np.stack([np.sin(a) * np.cos(ph) ** .8, np.sin(ph), np.cos(a) * np.cos(ph) ** .8], 1); P += list(hc + d * [rx * sh_, ry, rz * sh_]); Nn += list(d); T += list(G.uv("helmet", a / 6.3, e + a * 0))
        order = [L + 1] + list(range(L + 1))
        for u_, v_ in zip(order[:-1], order[1:]):
            for i in range(K): x, y_ = u_ * (K + 1) + i, v_ * (K + 1) + i; F += [[x, x + 1, y_ + 1], [x, y_ + 1, y_]]
        G.add(P, Nn, T, F, "head")
    if not c.get("swat"): G.decal([ux * .50, hi, mid[2]], .058, .066, [.12, .10, 1], "badge", .006, 4 if not far else 2, 4 if not far else 2, "mid", lambda x, y: .5 + (x - .5) * (1 if y < .6 else 1 - (y - .6) * 1.55), dome=.006)
    if not c.get("swat"): G.decal([-ux * .50, hi - .012, mid[2]], .062, .018, [-.12, .10, 1], "name", .006, 1, 1, "mid")
    for sd in "LR": G.patch(sd, .23)
    sh = G.out([[-ux * c.get("mic", .76), top + .02, mid[2]]], [[-.1, .35, 1]])[0]
    if c.get("swat"): sh = sh * np.nan
    if not np.isnan(sh[0]): fr = G.frame([-.1, .35, 1]); G.box(sh + fr[2] * .012, (.044, .062, .030), fr, "black", "mid", "mic")
    if not far and not np.isnan(sh[0]):      # the cord, down their back pocket side to the radio
        P, Nn, T, F = [], [], [], []; M = 14
        for i in range(M + 1): t = i / M; o = np.array([-ux * c.get("mic", .76) - .012 * np.sin(t * 3.1) - t * .01, top + (bf + .03 - top) * t, mid[2]]); q = G.out([o], [[0, 0, 1]])[0]; q = o if np.isnan(q[0]) else q + [0, 0, .004]; P += [q - [.004, 0, 0], q + [0, 0, .005], q + [.004, 0, 0]]; Nn += [[-1, 0, .3], [0, 0, 1], [1, 0, .3]]; T += [G.uv("black", .5, .5)] * 3
        for i in range(M): a = i * 3; F += [[a, a + 1, a + 4], [a, a + 4, a + 3], [a + 1, a + 2, a + 5], [a + 1, a + 5, a + 4]]
        G.add(P, Nn, T, F)
    if c.get("collar"):      # stands up off the neck, folds over and comes to two points
        nf, nb = c["neck"]; M = 10 if far else 20; a = np.linspace(.20, 2 * np.pi - .20, M + 1); w = np.stack([np.sin(a), a * 0, np.cos(a)], 1); f = .5 + .5 * np.cos(a); y0 = nb + (nf - nb) * f ** 1.5; o = np.tile(np.array([0, 0, j("neck")[2]]), (M + 1, 1)); o[:, 1] = y0 + .012; q = G.out(o, w); r = np.linalg.norm((q - o)[:, [0, 2]], axis=1); r = np.where(np.isnan(r), np.nanmedian(r), r); r = np.minimum(r, np.nanmedian(r) * 1.35)
        e = np.exp(-((np.minimum(a, 2 * np.pi - a) - .2) / .40) ** 2); P, Nn, T, F = [], [], [], []
        for dr, dy, ny, vv in ((.003, .000, 0, .9), (.005, .019, .4, .7), (.010, .021, 1.2, .5), (.026, .004, .6, .2)): P += list(o + w * (r + dr)[:, None] + np.stack([a * 0, dy - .012 + a * 0, a * 0], 1)); Nn += list(w + [0, ny, 0]); T += list(G.uv("cloth", a / 6.3, vv + a * 0))
        # the bottom edge lies on the shirt, wherever that is
        low = o + w * (r + .040 + .012 * e)[:, None]; down = np.array([0, 1., 0]); l = G.out(low - down * .3, np.tile(down, (M + 1, 1))); ly = np.where(np.isnan(l[:, 1]) | (l[:, 1] > y0 + .03) | (l[:, 1] < y0 - .07), y0 - .035, l[:, 1]) + .006 - .022 * e; P2 = low.copy(); P2[:, 1] = np.minimum(ly, y0 + .004)
        fq = G.out(np.stack([P2[:, 0], P2[:, 1], o[:, 2]], 1), np.stack([w[:, 0] * .3, w[:, 0] * 0, np.sign(w[:, 2]) + 1e-3], 1)); fr_ = (f > .8) & ~np.isnan(fq[:, 0]); P2[fr_, 2] = fq[fr_, 2] + .007; P += list(P2); Nn += list(w + [0, .5, 0]); T += list(G.uv("cloth", a / 6.3, .02 + a * 0))
        for r_ in range(4):
            for i in range(M): x = r_ * (M + 1) + i; F += [[x, x + 1, x + M + 2], [x, x + M + 2, x + M + 1]]
        G.add(P, Nn, T, F)
    hd = m["p"][(m["b"][:, 0] == 5) & (m["w"][:, 0] > .8)]
    if c.get("cap"): G.decal([0, hd[:, 1].max() - .045, 0], .034, .038, [0, .3, 1], "badge", .004, 2, 2, "head", lambda x, y: .5 + (x - .5) * (1 if y < .6 else 1 - (y - .6) * 1.5), dome=.003)
    if c.get("shades"):
        rim = "black" if c.get("swat") else "gold"; ey = c.get("eye", 1.583); z = max(G.out([[x, ey, 0] for x in (-.03, .03)], [[0, 0, 1]] * 2)[:, 2]) + c.get("off", .013)
        for k in (1, -1):
            P, Nn, T, F = [[k * .034, ey - .004, z + .003]], [[0, 0, 1]], [G.uv("lens", .5, .5)], []; M = 14
            for i in range(M): t = i / M * 2 * np.pi; x, y = np.cos(t) * .029, np.sin(t) * .021 - .006 * max(0, -np.sin(t)) - .004; x *= 1 + .10 * np.sin(t); P.append([k * (.034 + x), ey + y, z - .010 * (x / .029 > 0) * (x / .029) ** 2]); Nn.append([k * x * 14, y * 14, 1]); T.append(G.uv("lens", .5 + x * 14, .5 - y * 20)); F.append([0, 1 + i, 1 + (i + 1) % M])
            b = len(P)      # gold rim
            for i in range(M): p = np.array(P[1 + i]); o = np.array([k * .034, ey - .004, p[2]]); P.append(o + (p - o) * 1.13 + [0, 0, .001]); Nn.append([0, .4, 1]); T.append(G.uv(rim, .5, .5)); P.append(p + [0, 0, .001]); Nn.append([0, .4, 1]); T.append(G.uv(rim, .5, .5))
            for i in range(M): a, d = b + i * 2, b + (i + 1) % M * 2; F += [[a, d, d + 1], [a, d + 1, a + 1]]
            G.add(P, Nn, T, F, "head"); ear = np.abs(G.out([[0, ey + .004, z - .035], [0, ey + .004, z - .085]], [[k, 0, 0]] * 2)[:, 0]); ear = np.where(np.isnan(ear), .08, ear) + .002; ex, e2 = max(ear[0], .066), ear[1]; tm = np.array([[k * .064, ey + .010, z - .009], [k * .064, ey + .005, z - .009], [k * ex, ey + .010, z - .035], [k * ex, ey + .005, z - .035], [k * e2, ey + .008, z - .090], [k * e2, ey + .003, z - .090]]); G.add(tm, [[k, 0, .3]] * 6, [G.uv(rim, .5, .5)] * 6, [[0, 1, 3], [0, 3, 2], [2, 3, 5], [2, 5, 4]], "head")
        G.add([[-.010, ey + .008, z + .003], [.010, ey + .008, z + .003], [.010, ey + .004, z + .003], [-.010, ey + .004, z + .003]], [[0, 0, 1]] * 4, [G.uv(rim, .5, .5)] * 4, [[0, 1, 2], [0, 2, 3]], "head")
    return G.done()

# ---------------------------------------------------------------- the paint
# where every dot of the picture is on the body
def spread(m, H, W):
    P, N, F = m["p"], m["n"], m["f"]; uv = m["uv"] * [W, H]; own = m["b"][np.arange(len(P)), m["w"].argmax(1)]; pos = np.zeros((H, W, 3)); nor = np.zeros((H, W, 3)); bon = np.zeros((H, W), int); got = np.zeros((H, W), bool)
    for t in F:
        q = uv[t]; x0, y0 = np.maximum(0, np.floor(q.min(0)).astype(int) - 1); x1, y1 = np.minimum([W - 1, H - 1], np.ceil(q.max(0)).astype(int) + 1); D = (q[1, 0] - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (q[1, 1] - q[0, 1])
        if abs(D) < 1e-6 or x1 < x0 or y1 < y0: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); b = ((gx - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (gy - q[0, 1])) / D; d = ((q[1, 0] - q[0, 0]) * (gy - q[0, 1]) - (gx - q[0, 0]) * (q[1, 1] - q[0, 1])) / D
        w = np.stack([1 - b - d, b, d], -1); k = w.min(-1) >= -.02; ys, xs = np.nonzero(k); w = w[k]; ys += y0; xs += x0; pos[ys, xs] = w @ P[t]; nor[ys, xs] = w @ N[t]; bon[ys, xs] = own[t[w.argmax(1)]]; got[ys, xs] = True
    return pos, nor, bon, got

def paint(c, m, J, T, A):
    H, W = T.shape[:2]; P, N, F = m["p"], m["n"], m["f"]; pos, nor, bon, got = spread(m, H, W)
    at = np.nonzero(got); p = pos[at]; n = nor[at] / np.maximum(np.linalg.norm(nor[at], axis=1, keepdims=True), 1e-9); bn = bon[at]; x, y, z = p.T; col = T[at].copy(); j = lambda b: J[B.index(b)]; isin = lambda *q: np.isin(bn, [B.index(b) for b in q])
    orig, lo, hi = col.copy(), col.min(1), col.max(1)
    if "hair" in c:
        k = (isin("head") & (y < 1.565) & (z > .02)) * soft(150, 95, hi); f = c["hair"]; col = col + (col * (np.array(f[:3]) - 1) + f[3] * 1) * k[:, None]
    zc = j("neck")[2]; nf, nb = c["neck"]; edge = nb + (nf - nb) * soft(-.03, .10, z - zc); bf, bb = c["belt"]; beltz = np.where(z > j("hips")[2], bf, bb); arm = np.zeros(len(p)); hand = np.zeros(len(p), bool)
    for s in "LR":
        u, e = j("upper" + s), j("fore" + s); a = (e - u) / np.linalg.norm(e - u); k = isin("upper" + s, "fore" + s, "hand" + s, "fingers" + s); arm[k] = ((p[k] - u) @ a) / np.linalg.norm(e - u); hand |= k
    al = A[at] if A is not None else None; white = np.abs(al - 255) < 20 if al is not None else (lo > 150) | (orig[:, 0] - orig[:, 1] > 60) & (hi < 175); up = isin("upperL", "upperR", "foreL", "foreR") & (arm > .3) & (arm < 1.3) & white; end = np.percentile(arm[up], 97) + .015      # the sleeves stop where they already did
    skin = (y > edge) & ~hand | hand & (arm > end)
    shoe = ~hand & ((y < c["shoe"]) | isin("footL", "footR", "toeL", "toeR") & (y < c["shoe"] + .012)); cloth = ~skin & ~shoe; shirt = cloth & (hand | (y > beltz - .005)); pants = cloth & ~shirt
    tris = P[F]; ao = light.sky(p, n, tris); M = lambda q: gaussian_filter(q.astype(np.float32), 1.4); buf = np.zeros((H, W), np.float32); buf[at] = ao; ao = (M(buf) / np.maximum(M(got), .02))[at]
    if c.get("trouser"): ao = np.where(~hand & (y < .74), np.maximum(ao, .8), ao)
    lum = col @ [.3, .55, .15]; h = np.ones(len(p))
    for k, kind, hem in ((shirt, 1, bf), (pants, 2, c["shoe"])):
        q = p[k]; h0 = light.cloth(q, J, B, kind, .32 if kind == 1 else .45, hem); h1 = light.cloth(q + [0, .006, .002], J, B, kind, .32 if kind == 1 else .45, hem); f = np.clip(1 + (h0 - h1) * 1.2, .72, 1.3)
        if A is not None: a = A[at][k]; was = np.abs(a - (255 if kind == 1 else 153)) < 20; l = np.clip(lum[k] / np.median(lum[k][was]), .75, 1.15); f *= np.where(was, l, 1)      # their own seams and folds, where it was cloth before
        h[k] = f * np.clip(.42 + .66 * ao[k], 0, 1.05) * (.95 + .07 * n[k, 1])
    weave = np.random.default_rng(1).normal(0, .035, len(p)); base = np.where(shirt[:, None], BLACK if c.get("swat") else SHIRT, BLACK * .9 if c.get("swat") else PANTS)
    # what's sewn on: the button strip, pockets, a crease down each leg, a stripe down the side
    sew = np.ones(len(p)); front = shirt & (n[:, 2] > .15) & ~hand; line = lambda d, w: np.clip(1 - np.abs(d) / w, 0, 1); sew -= front * .38 * (line(np.abs(x) - .017, .0035)); top = j("upperL")[1]; ux = abs(j("upperL")[0])
    px = np.abs(np.abs(x) - ux * .50); ph = top - .085; inp = front & (px < .055); flap = ph - .030 + px * .28; sew -= inp * (.45 * line(y - flap, .004) + .22 * line(y - ph, .003)); sew -= front * .35 * line(px - .055, .003) * ((y < ph) & (y > ph - .125)); sew -= inp * .35 * line(y - (ph - .125), .003)
    yoke = shirt & ~hand & (n[:, 2] < 0); sew -= yoke * .3 * line(y - (top - .02), .0035)
    for b in np.arange(bf + .06, nf - .03, .088): dot = front & (np.hypot(x, y - b) < .0062); base = np.where(dot[:, None], np.array([96, 104, 128.]), base) if not c.get("swat") else base
    for s in "LR": k_ = j("shin" + s); t = np.clip((y - j("foot" + s)[1]) / (j("thigh" + s)[1] - j("foot" + s)[1]), 0, 1); cx = j("foot" + s)[0] + (j("thigh" + s)[0] - j("foot" + s)[0]) * t; g = pants & ((x > 0) == (k_[0] > 0)); sew += g * (n[:, 2] > .3) * (y < bf - .10) * .28 * line(x - cx, .007); fz = j("foot" + s)[2] + .01 + (j("thigh" + s)[2] - j("foot" + s)[2] - .01) * t; side = g & (np.sign(k_[0]) * (x - cx) > 0) & (np.sign(k_[0]) * n[:, 0] > .2) & (np.abs(z - fz) < .011); base = np.where(side[:, None], np.array([64, 72, 104.]), base) if not c.get("swat") else base
    col[cloth] = (base * (h * sew * (1 + weave))[:, None])[cloth]
    col[shoe] = np.array([22, 22, 24.]) * (np.clip(lum[shoe] / 150, .55, 1.35) * np.clip(.5 + .55 * ao[shoe], 0, 1))[:, None] + 34 * soft(.55, 1, n[shoe, 1])[:, None] * soft(.02, .05, y[shoe])[:, None]
    if c.get("collar"): v = cloth & ~hand & (z > zc) & (np.abs(x) < (y - nf + .075) * .55); col[v] = np.array([19, 20, 23.]) * np.clip(.45 + .7 * ao[v], 0, 1.1)[:, None]
    if c.get("cap"): k = isin("head") & (y > np.where(z > .03, 1.60, 1.53)) & (hi - lo < 22) & (hi > 60); col[k] = SHIRT * .82 * (lum[k] / np.median(lum[k]))[:, None]
    T = T.copy(); T[at] = col; ix = distance_transform_edt(~got, return_indices=True)[1]; return T[tuple(ix)]

def save(name, c, J, A, out, pic, b):
    p = dict(name=name, sex=c["sex"], J=J, A=A, lod=[pack(m) for m in out]); im = Image.fromarray(pic.clip(0, 255).astype(np.uint8)).resize((1024 if name == "cop" else 960, pic.shape[0]), Image.LANCZOS); print(name, "from", b, [(l["n"], l["t"]) for l in p["lod"]], im.size)
    if name in ("cop", "swat"): i = next(i for i, q in enumerate(PEOPLE["people"]) if q["name"] == name); PEOPLE["people"][i] = p; im.save(f"{WEB}/p/people-{name}.webp", quality=84, method=6); json.dump(PEOPLE, open(f"{WEB}/people.json", "w"), separators=(",", ":"))
    else: p["many"] = 24; im.save(f"{WEB}/crew/{name}.webp", quality=84, method=6); json.dump(p, open(f"{WEB}/crew/{name}.json", "w"), separators=(",", ":"))

# plain cloth over the badge, the name tag and the patches they came with
def clean(c, m, J, T):
    H, W = T.shape[:2]; pos, nor, bon, got = spread(m, H, W); at = np.nonzero(got); p, n, bn, col = pos[at], nor[at], bon[at], T[at].copy(); old = np.zeros(len(p), bool); hi, lo = col.max(1), col.min(1)
    for x, y in (c["badge"], c["name"]): old |= (n[:, 2] > .2) & (np.hypot(p[:, 0] - x, p[:, 1] - y) < c["old"]) & (bn < 14)
    for s in "LR": u, e = J[B.index("upper" + s)], J[B.index("fore" + s)]; ax = e - u; t = (p - u) @ ax / (ax @ ax); old |= np.isin(bn, [B.index("upper" + s), B.index("shoulder" + s)]) & (t > -.12) & (t < c["patch"][1]) & (np.sign(u[0]) * n[:, 0] > .25)
    navy = np.median(col[(bn > 0) & (bn < 4)], 0); odd = old & (np.abs(col - navy).max(1) > 14); tree = cKDTree(p[odd]); old &= tree.query(p)[0] < .007; good = ~old & (bn < 14) & (np.abs(col - navy).max(1) < 22); i = cKDTree(np.hstack([p, n * .03])[good]).query(np.hstack([p, n * .03])[old], 24)[1]; col[old] = np.median(col[good][i], 1); print("cleaned off", old.sum(), "dots. cloth is", navy)
    # meshy smears skin and undershirt onto the edge of the collar and the sleeves. a dot that's nothing like what's around it goes along with everybody else
    k = np.isin(bn, [B.index(q + s) for q in ("upper", "fore") for s in "LR"]) | (p[:, 1] > c["badge"][1] + .03) & (p[:, 1] < J[4][1] + .10) & (bn != 5); pink = (bn < 4) & (col[:, 0] - col[:, 2] > 12); near = k | (bn < 4); q = np.hstack([p, n * .012])
    for _ in range(2): i = cKDTree(q[near]).query(q[k | pink], 45)[1]; was = col[k | pink]; mid = np.median(col[near][i], 1); off = np.abs(was - mid).max(1) > np.where(pink[k | pink], 16, 34); col[np.nonzero(k | pink)[0][off]] = mid[off]
    T = T.copy(); T[at] = col; ix = distance_transform_edt(~got, return_indices=True)[1]; return T[tuple(ix)]

def dressed(name, c, src):
    p = json.load(open(f"{src}/{name}.json")); T = np.asarray(Image.open(f"{src}/{name}.webp").convert("RGB")).astype(np.float32); J = np.array(p["J"]).reshape(-1, 3); lods = [unpack(l) for l in p["lod"]]; H, W = T.shape[:2]; pic = np.hstack([clean(c, lods[0], J, T), strip(H)]); nW = W + STRIP; out = []
    for i, m in enumerate(lods):
        m["uv"] = m["uv"] * [W / nW, 1]; G = Gear(m, J, nW, H); q = 2 if i else 4; G.decal([*c["badge"], J[3][2]], .062, .071, [.12, .10, 1], "badge", .005, q, q, "mid", lambda x, y: .5 + (x - .5) * (1 if y < .6 else 1 - (y - .6) * 1.55), dome=.005); G.decal([*c["name"], J[3][2]], .066, .019, [-.12, .10, 1], "name", .004, 1, 1, "mid")
        for sd in "LR": G.patch(sd, c["patch"][0])
        out.append(G.done())
    return save(name, c, J.ravel().tolist(), p["A"], out, pic, "meshy")

def one(name):
    c = CAST[name]; b = c["base"]; src = next(p for p in PEOPLE["people"] if p["name"] == b); im = np.asarray(Image.open(f"{WEB}/p/people-{b}.webp")).astype(np.float32)
    J = np.array(src["J"]).reshape(-1, 3); lods = [unpack(l) for l in src["lod"]]
    for m in lods:      # bare legs and skinny cuffs get let out into pants
        if c.get("trouser"):      # he came in shorts. everything below them moves out or in till it's one straight leg
            own = m["b"][np.arange(len(m["p"])), m["w"].argmax(1)]
            for s in "LR":
                a, k_, z_ = (J[B.index(q + s)] for q in ("thigh", "shin", "foot")); on = (own > 15) & ((m["p"][:, 0] > 0) == (s == "L")); y = m["p"][:, 1]; ax = np.stack([np.interp(y, [z_[1], k_[1], a[1]], [z_[e], k_[e], a[e]]) for e in (0, 2)], 1); d = m["p"][:, [0, 2]] - ax; r = np.linalg.norm(d, axis=1); want = np.interp(y, [.08, .30, .50, .76], [.074, .074, .082, .102]); f = on * soft(.76, .62, y) * soft(c["shoe"] - .01, c["shoe"] + .01, y) * .92; k = 1 + (want / np.maximum(r, .01) - 1) * f; m["p"][:, [0, 2]] = ax + d * k[:, None]; rad = np.stack([d[:, 0], r * 0, d[:, 1]], 1) / np.maximum(r, .01)[:, None]; g = np.clip(f * 1.6, 0, 1)[:, None]; m["n"] = m["n"] * (1 - g) + rad * g
            q, f_ = m["p"], m["f"]; g = np.cross(q[f_[:, 1]] - q[f_[:, 0]], q[f_[:, 2]] - q[f_[:, 0]]); m["f"] = f_[~(((g * m["n"][f_].mean(1)).sum(1) < 0) & (q[f_][:, :, 1].max(1) < .76))]      # the underside of the hem ended up inside out
        bf, bb = c["belt"]; y = m["p"][:, 1]; own = m["b"][np.arange(len(y)), m["w"].argmax(1)]; body = own < 4; bz = np.where(m["p"][:, 2] > J[0][2], bf, bb); m["p"] = m["p"] - m["n"] * [1, 0, 1] * (body * soft(bz + .06, bz, y) * soft(bz - .16, bz - .06, y) * .012)[:, None]      # the shirt's tucked in
    H, W = im.shape[:2]; T = paint(c, lods[0], J, im[..., :3], im[..., 3] if im.shape[2] == 4 else None); S = strip(H); pic = np.hstack([T, S]); nW = W + STRIP
    out = []
    for i, m in enumerate(lods): m["uv"] = m["uv"] * [W / nW, 1]; m = thin(m, 5000 if i == 0 else 1500); out.append(dress(name, c, m, J, nW, H, i == 1))
    save(name, c, src["J"], src["A"], out, pic, b)
PEOPLE = json.load(open(f"{WEB}/people.json"))
for a in sys.argv[2:] or [n for n in CAST if "base" in CAST[n]]:
    n, _, src = a.partition("="); dressed(n, CAST[n], src) if src else one(n)
