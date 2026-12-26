# jessica and mary, made out of sara's finished model. python3 kin.py [name ...]     needs numpy, scipy and pillow
# same bones, same triangles, so they move like she does and there's no glb to keep around. LOOK is what's different: hair, clothes, and a little of the shape.
# everything gets painted by where it is on the body, not where it is in the picture. redo sara and this has to run again.
import base64, json, os, sys, numpy as np
from PIL import Image
from scipy.ndimage import binary_erosion, distance_transform_edt, gaussian_filter, median_filter
from scipy.sparse import coo_matrix
from scipy.spatial import cKDTree
CREW = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../web/crew")
KIND = dict(pos=("<i2", 4), nor=("i1", 4), uv=("<u2", 2), bone=("u1", 4), wt=("u1", 4), idx=("<u2", 3))
# hair, top: dark end and light end. pants: a color, and how high off the ground they stop. chest: how much of it stays. shades: she keeps the sunglasses. size: how tall next to sara. everybody's in real meters, so .954 is 5 foot 2
LOOK = {
    "jessica": dict(hair=[(26, 22, 21), (116, 103, 95)], brow=.8, top=[(52, 18, 28), (140, 62, 76)], pants=((30, 32, 38), .125), chest=.45, shades=1, size=1),
    "mary": dict(hair=[(92, 88, 87), (226, 222, 217)], brow=1.1, top=[(62, 60, 96), (150, 146, 190)], pants=((66, 86, 120), .27), chest=.7, shades=0, size=.954, lines=1),
}
unpack = lambda l: {k: np.frombuffer(base64.b64decode(l[k]), t).reshape(-1, n).copy() for k, (t, n) in KIND.items()}
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def bake(m, W, H):      # where every dot in the picture is on her: place, normal and which bone
    P, N, uv = m["pos"][:, :3] / 12000., m["nor"][:, :3] / 127., m["uv"] / 65535 * [W, H]; own = m["bone"][np.arange(len(P)), m["wt"].argmax(1)]
    pos, nor, bone, got = np.zeros((H, W, 3)), np.zeros((H, W, 3)), np.zeros((H, W), int), np.zeros((H, W), bool)
    for t in m["idx"][m["pos"][m["idx"][:, 0], 3] == 0]:
        q = uv[t]; x0, y0 = np.maximum(0, np.floor(q.min(0)).astype(int) - 1); x1, y1 = np.minimum([W - 1, H - 1], np.ceil(q.max(0)).astype(int) + 1); D = (q[1, 0] - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (q[1, 1] - q[0, 1])
        if abs(D) < 1e-6: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); b = ((gx - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (gy - q[0, 1])) / D; c = ((q[1, 0] - q[0, 0]) * (gy - q[0, 1]) - (gx - q[0, 0]) * (q[1, 1] - q[0, 1])) / D
        w = np.stack([1 - b - c, b, c], -1); k = w.min(-1) >= -.02; ys, xs = np.nonzero(k); w = w[k]; ys += y0; xs += x0; pos[ys, xs] = w @ P[t]; nor[ys, xs] = w @ N[t]; bone[ys, xs] = own[t[w.argmax(1)]]; got[ys, xs] = True
    return pos, nor / np.maximum(np.linalg.norm(nor, axis=-1, keepdims=True), 1e-6), bone, got

def paint(o, T, pos, nor, bone, got):
    r, g, b = T[..., 0], T[..., 1], T[..., 2]; L = T @ [.3, .59, .11]; x, y, z = np.abs(pos[..., 0]), pos[..., 1], pos[..., 2]; hue = (g - b) / np.maximum(r - b, 1); out = T.copy()
    ramp = lambda c, t: np.array(c[0]) + (np.array(c[1]) - np.array(c[0])) * np.clip(t, 0, 1)[..., None]
    arm = np.isin(bone, [7, 8, 9, 10, 12, 13, 14, 15]); leg = np.isin(bone, range(16, 24)) | (bone == 0)
    top = got & (g > r + 3) & (y > .85) & (y < 1.45); top |= got & (y > .9) & (y < 1.43) & (L > 150) & (g >= r - 2) & (g > b + 6); top |= got & np.isin(bone, [2, 3, 6, 11]) & (x > .075) & (y > 1.25) & (y < 1.43) & (hue > .4) & (L > 120) & (r - b > 12); top = median_filter(top.astype(np.uint8), 5) > 0
    shades = got & (y > 1.565) & (L < 66) & (np.ptp(T, axis=-1) < 24) & (np.linalg.norm(pos - [0, 1.52, 0], axis=-1) > .1); shades = median_filter(shades.astype(np.uint8), 5) > 0
    face = (x < .064) & (y > 1.43) & (y < 1.605) & (z > .045)
    hair = got & ~top & ~shades & (y > 1.3) & (r - b > np.maximum(6, .13 * L)) & np.where(face, (hue > .43) & ((x > .036) | (y > 1.585)) & (y > 1.5), (hue > .4) | (L < 118)) & ~arm & ~((x < .05) & (y < 1.447) & (z > -.01)) & ~((x < .085) & (y < 1.418) & (z > -.02))
    hair = median_filter(hair.astype(np.uint8), 5) > 0
    if not o["shades"]: hair |= shades
    t = (L - 40) / 175; t[shades] = .35 + .3 * np.sin(np.arctan2(pos[..., 0], pos[..., 2])[shades] * 60) * .4; out[hair] = ramp(o["hair"], t)[hair]
    out[top] = ramp(o["top"], (L - 70) / 130)[top]
    brow = got & (x < .062) & (np.abs(y - 1.568) < .011) & (z > .06) & (L < 130) & ~hair; out[brow] *= o["brow"]
    c, stop = o["pants"]; pants = got & leg & (y > stop) & (y < 1.03) & ((y < .97) | (L < 70)) & ~arm & ~top & (T.min(-1) < 190); n = np.random.default_rng(4).normal(0, 1, L.shape); weave = 1 + .045 * n + .06 * gaussian_filter(n, 6) * 6
    sh = .78 + .22 * step(-.2, .5, nor[..., 2] * .6 + .35) ; seam = 1 - .28 * np.exp(-((pos[..., 2] + .01) / .0035) ** 2) * (np.abs(nor[..., 0]) > .75); knee = 1 - .12 * np.sin(y * 190 + 3 * np.sin(x * 40)) * np.exp(-((y - .5) / .05) ** 2); hem = 1 - .3 * np.exp(-((y - stop - .018) / .0025) ** 2)
    out[pants] = (np.array(c) * (weave * sh * seam * knee * hem)[..., None])[pants]
    if o.get("lines"):      # smile lines, the corners of her eyes, and a couple across the forehead. light ones
        d = np.zeros_like(L); f = face & ~hair & (nor[..., 2] > -.2)
        for a, e, w, k in [((.0185, 1.515), (.030, 1.488), .0021, .24), ((.046, 1.553), (.057, 1.558), .0011, .2), ((.046, 1.549), (.057, 1.546), .0011, .2), ((.020, 1.5405), (.040, 1.539), .0017, .16), ((0, 1.580), (.034, 1.581), .0012, .13), ((0, 1.587), (.028, 1.588), .0012, .1)]:
            a, e = np.array(a), np.array(e); q = np.stack([x, y], -1); u = np.clip(((q - a) @ (e - a)) / ((e - a) @ (e - a)), 0, 1); d = np.maximum(d, k * np.exp(-(np.linalg.norm(q - a - u[..., None] * (e - a), axis=-1) / w) ** 2) * (1 - .5 * np.abs(2 * u - 1) ** 3))
        out[f] *= (1 - d[f])[..., None] ** np.array([.8, 1.1, 1.15])
    # the pieces leak into each other at the edges. so an edge asks what's right next to it on her, and if it's way off it copies that
    core = binary_erosion(got, iterations=3); rim = got & ~core; near = cKDTree(pos[core]).query(pos[rim], 9)[1]; c = out[core][near]; mid = np.median(c, 1); v = out[rim]; off = (np.abs(v - mid).max(1) > 26) & ((hair | top | pants)[core][near].mean(1) > .6) & ~(face & ~hair)[rim]; v[off] = mid[off]; out[rim] = v
    for a, k in ((hair, .5), (top, .5)):      # and the odd speck in the middle of something
        q = (gaussian_filter(a.astype(float), 2.5) > .72) & got & ~a & ~face; j = distance_transform_edt(~a, return_indices=True)[1]; out[q] = out[tuple(j)][q]
    ix = distance_transform_edt(~got, return_indices=True)[1]; return out[tuple(ix)].clip(0, 255).astype(np.uint8), shades

def cap(o, m, T, shades):      # no sunglasses: out they come, and hair goes over the hole they leave. it's painted in the blank strip on the right side of the picture
    H, W = T.shape[:2]; X0, X1 = 1034, W - 4; n = np.random.default_rng(9); s = gaussian_filter(n.normal(0, 1, X1 - X0 + 8), 1)[4:-4]; s = (s - s.min()) / np.ptp(s); T[0:240, X0 - 6:] = np.array(o["hair"][0]) * .8; T[4:236, X0:X1] = (np.array(o["hair"][0]) + (np.array(o["hair"][1]) - np.array(o["hair"][0])) * (.12 + .5 * s)[None, :, None]).astype(np.uint8)
    uv = (m["uv"] / 65535 * [W, H]).astype(int).clip(0, [W - 1, H - 1]); P = m["pos"][:, :3] / 12000.; gone = (m["pos"][:, 3] == 0) & (P[:, 1] > 1.55) & (distance_transform_edt(~shades)[uv[:, 1], uv[:, 0]] < 3); F = m["idx"]; F = F[~gone[F].any(1)]
    U, V = 24, 9; new = {k: [] for k in KIND}; c, R = np.array([0, 1.552, -.004]), np.array([.094, .098, .111])
    for i in range(V + 1):
        for j in range(U + 1):
            a = j / U * 2 * np.pi; e = np.pi / 2 - i / V * (1.05 - .3 * np.cos(a)); q = np.array([np.cos(e) * np.sin(a), np.sin(e), np.cos(e) * np.cos(a)]); p = c + q * R; t = 4 * j / U % 2; t = t if t < 1 else 2 - t
            new["pos"].append([*np.round(p * 12000), 0]); new["nor"].append([*np.round(q * 127), 0]); new["uv"].append([(X0 + 1 + t * (X1 - X0 - 2)) / W * 65535, (6 + i / V * 226) / H * 65535]); new["bone"].append([5, 0, 0, 0]); new["wt"].append([255, 0, 0, 0])
    q = (P - c) / R; l = np.linalg.norm(q, axis=1); k = (m["pos"][:, 3] == 0) * (l > 1.012) * step(1.585, 1.625, P[:, 1]) * step(.1, .06, P[:, 2]); P = P + (c + q * (1.012 / np.maximum(l, .1))[:, None] * R - P) * k[:, None]; m["pos"][:, :3] = np.round(P * 12000)      # the hair that was riding up on them lies back down
    b = len(P); f = [[b + i * (U + 1) + j + k for k in t] for i in range(V) for j in range(U) for t in ((0, U + 1, 1), (1, U + 1, U + 2))]
    for k in ("pos", "nor", "uv", "bone", "wt"): m[k] = np.r_[m[k], np.array(new[k]).astype(m[k].dtype)]
    F = np.r_[F, f]; keep = np.unique(F); at = np.zeros(len(m["pos"]), int); at[keep] = np.arange(len(keep)); m["idx"] = at[F].astype("<u2")
    for k in ("pos", "nor", "uv", "bone", "wt"): m[k] = m[k][keep]

def shape(o, m):
    P, N = m["pos"][:, :3] / 12000., m["nor"][:, :3] / 127.; was = P.copy(); b = m["bone"][np.arange(len(P)), m["wt"].argmax(1)]; x, y, z = np.abs(P[:, 0]), P[:, 1].copy(), P[:, 2]; body = m["pos"][:, 3] == 0; trunk = body & np.isin(b, [0, 1, 2, 3, 6, 11])
    # the front of her, if it went straight from collarbone to waist. what sticks out past that shrinks
    flat = np.interp(y, [1.08, 1.17, 1.27, 1.34, 1.38], [.122, .122, .112, .082, .045]) - 1.6 * np.maximum(0, x - .05) ** 2 / .1; k = trunk & (z > flat) & (y > 1.08) & (y < 1.38) & (x < .17); P[k, 2] = flat[k] + (z[k] - flat[k]) * (1 - (1 - o["chest"]) * step(1.08, 1.15, y[k]) * (1 - step(1.33, 1.38, y[k])))
    leg = body & np.isin(b, [0, 16, 17, 18, 20, 21, 22]) & (y > o["pants"][1] - .004) & (y < .84); P[leg] += N[leg] * [1, .1, 1] * (.009 * step(.84, .76, y[leg]) + .004)[:, None]      # cloth isn't skin tight
    # her shorts flare out at the bottom. ironed flat, since they're the top of the pants now
    _, w = np.unique(m["pos"][:, :3], axis=0, return_inverse=True); w = w.ravel(); F = m["idx"]; n = w.max() + 1; E = w[np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]]; A = coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; deg = np.maximum(A.sum(1).A1 if hasattr(A.sum(1), "A1") else np.asarray(A.sum(1)).ravel(), 1)[:, None]
    Q = np.zeros((n, 3)); Q[w] = P; Y = np.zeros(n); Y[w] = y; ok = np.zeros(n); ok[w] = leg; k = (ok * step(.76, .80, Y) * (1 - step(.93, .97, Y)))[:, None] * .6
    for _ in range(40): Q += (A @ Q / deg - Q) * k
    P[leg] = Q[w][leg]
    P *= o["size"]
    # new normals only where something moved out of line
    side = lambda P: (lambda S: S / np.maximum(np.linalg.norm(S, axis=1, keepdims=True), 1e-12))((lambda S, n: [np.add.at(S, w[F[:, i]], n) for i in range(3)] and S)(np.zeros((w.max() + 1, 3)), np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])))[w]
    N = N + (side(P) - side(was)); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); m["pos"][:, :3] = np.round(P * 12000); m["nor"][:, :3] = np.round(N * 127)

if __name__ == "__main__":
    for n in sys.argv[1:] or LOOK:
        o = LOOK[n]; d = json.load(open(f"{CREW}/sara.json")); im = Image.open(f"{CREW}/sara.webp").convert("RGB"); W, H = im.size; lod = [unpack(l) for l in d["lod"]]
        T, shades = paint(o, np.asarray(im).astype(float), *bake(lod[0], W, H)); d["name"] = n; d["J"] = [round(v * o["size"], 4) for v in d["J"]]
        for l, m in zip(d["lod"], lod):
            if not o["shades"]: cap(o, m, T, shades)
            shape(o, m); l.update({k: base64.b64encode(m[k].tobytes()).decode() for k in KIND}, n=len(m["pos"]), t=len(m["idx"]))
        json.dump(d, open(f"{CREW}/{n}.json", "w"), separators=(",", ":")); Image.fromarray(T).save(f"{CREW}/{n}.webp", quality=84, method=6); print(n, os.path.getsize(f"{CREW}/{n}.json") // 1024, os.path.getsize(f"{CREW}/{n}.webp") // 1024, "KB")
