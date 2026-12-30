# the guy playing guitar in the median on downleaux. python3 picker.py     needs numpy, scipy and pillow
# he's the work shirt guy (polo in people.json) with a work jacket built over the shirt, a ball cap, and a beard. made up face, nobody real. redo polo and this has to run again.
# meters, standing in a t. everything gets painted by where it is on him, like fans.py, and the new pieces (cap, collar, cuffs) are painted in the extra strip on the right
import base64, json, os, numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter
from kin import CREW, KIND, bake, step, unpack
from fans import WEB, WIDE, X0, SHIRT, PLAIN, PANTS, HAIR, CLOTH, FLAT, More, arm, bump, lum, norm, normals, on, only, strays, weld
DUCK, CORD, CAP, TEE = np.array([146, 110, 70.]), np.array([74, 48, 30.]), np.array([52, 62, 74.]), np.array([196, 194, 188.])
C, R = np.array([-.007, 1.646, -.002]), np.array([.107, .117, .116])      # his head, and the cap goes right over it
BAND = (1064, 700, 1272, 780)
low = lambda az: 1.74 - .34 * np.clip(np.cos(az), 0, 1) ** .6
SLEEVE = ([-.05, .04, .12, .22, .30, .38, .440, .452, .474], [.096, .093, .086, .080, .071, .062, .055, .046, .043])
FAT = ([.84, .885, .895, .94, 1.0, 1.15, 1.30, 1.38, 1.43], [.004, .007, .016, .021, .019, .016, .013, .009, .003])      # how far the jacket stands off the shirt, by how high up. it pulls in at the waistband

def cap(m):
    a, b = (15, 6) if m.far else (37, 13); az = np.linspace(-np.pi, np.pi, a)[None]; e = np.linspace(0, 1, b)[:, None] * low(az); f = np.clip(np.cos(az), 0, 1); k = 1 + .035 * f * np.sin(e) ** 2      # the front stands up a little
    P = C + np.stack([np.sin(e) * np.sin(az) * k, np.cos(e) * (1 + .02 * f), np.sin(e) * np.cos(az) * k], -1) * R; m.grid(P, on(HAIR, (az / np.pi + 1) / 2, .04 + .92 * e / 1.74), only(b5=1))
    n, r = (9, 3) if m.far else (21, 6); t = np.linspace(-1, 1, n)[None]; o = np.linspace(0, 1, r)[:, None]; e = low(t) - .03; reach = .088 * np.cos(t * 1.3) ** .5
    q = np.stack([C[0] + np.sin(e) * np.sin(t) * R[0] * (1.02 + .06 * o), C[1] + np.cos(e) * R[1] + .004 - .012 * o * np.cos(t) - .022 * np.abs(np.sin(t)) ** 1.6 * o ** .8, C[2] + np.sin(e) * np.cos(t) * R[2] * 1.03 + reach * o], -1)
    uv = on(CLOTH, .06 + .88 * (t + 1) / 2, .04 + .40 * o); m.grid(q, uv, only(b5=1)); m.grid(q - [0, .005, 0], on(CLOTH, .06 + .88 * (t + 1) / 2, .56 + .40 * o), only(b5=1), True); edge = np.stack([q[-1], q[-1] - [0, .005, 0]]); m.grid(edge, on(CLOTH, .5, .42), only(b5=1))
    if not m.far: c = C + [0, R[1], 0]; m.tube([c + [0, -.002, 0], c + [0, .004, 0], c + [0, .006, 0]], [.010, .009, .002], m.flat(tuple(CAP * 1.05)), only(b5=1), 8, 1, [1, 0, 0])
def band(m):      # the waistband. the shirt under it has a wavy bottom, so this goes around the outside
    n = 13 if m.far else 41; a = np.linspace(-np.pi, np.pi, n)[None]; prof = np.array([[.848, .000], [.850, .016], [.858, .021], [.905, .022], [.920, .020], [.926, .006]])[:, :, None]; sq = lambda v: np.sign(v) * np.abs(v) ** .82
    P = np.stack([-.002 + sq(np.sin(a)) * (.210 + prof[:, 1]), prof[:, 0] + 0 * a, -.007 + sq(np.cos(a)) * (.158 + prof[:, 1])], -1); m.grid(P, on(BAND, (a / np.pi + 1) / 2, np.linspace(.03, .97, 6)[:, None]), only(b0=.7, b1=.3), True)

def body(m, J):
    P, N, b = m["pos"][:, :3] / 12000., m["nor"][:, :3] / 127., m["bone"][np.arange(len(m["pos"])), m["wt"].argmax(1)]; own = m["pos"][:, 3] == 0; w = weld(P); S = np.zeros((w.max() + 1, 3)); np.add.at(S, w, N); N = norm(S)[w]; Q = P.copy()
    T = arms(P, b, J); sleeve = np.zeros(len(P), bool)
    k = own & np.isin(b, [0, 1, 2, 3, 4, 6, 11, 7, 12]) & (P[:, 1] > .84); Q[k] += N[k] * [1, .4, 1] * np.interp(P[k][:, 1], *FAT)[:, None]
    for s, (t, L) in T.items():      # sleeves all the way down. the elbow keeps some of its own shape
        k = own & np.isin(b, [s, s + 1, s + 2]) & (t < L - .006) & (t > .05); a, e, h = J[s], J[s + 1], J[s + 2]; L1 = np.linalg.norm(e - a); up = t[k] < L1; d = np.where(up[:, None], norm(e - a), norm(h - e)); c = np.where(up[:, None], a + d * t[k][:, None], e + d * (t[k] - L1)[:, None])
        o = P[k] - c; o -= (o * d).sum(1)[:, None] * d; r = np.linalg.norm(o, axis=1); th = np.arctan2(o[:, 2], (o * np.cross(d, [0, 0, 1.])).sum(1)); want = np.interp(t[k], *SLEEVE) * (1 + .035 * np.sin(t[k] * 62 + 1.4 * np.sin(th)) * step(.06, .16, t[k]) * step(.45, .42, t[k])); f = step(.05, .13, t[k])[:, None]; Q[k] = Q[k] * (1 - f) + (c + o / np.maximum(r, 1e-4)[:, None] * (want * .78 + np.maximum(r, want * .8) * .22)[:, None]) * f; sleeve |= k
    k = own & (b == 5) & (P[:, 1] > 1.60); q = (P[k] - C) / (R * .965); l = np.linalg.norm(q, axis=1); under = np.interp(P[k][:, 1], [1.640, 1.665], [0, 1])[:, None]; Q[k] = P[k] * (1 - under) + (C + q * np.minimum(1, 1 / np.maximum(l, 1e-4))[:, None] * R * .965) * under      # hair lies down under the cap
    return P, Q, N
def arms(P, b, J): return {s: arm(P, J, s) for s in (7, 12)}

def paint(m, A, J, colors):
    H, W = A.shape[:2]; pos, nor, bone, got = bake(m, W, H); T, al = A[..., :3].astype(float), A[..., 3].astype(int); L = lum(T); x, y, z = pos[..., 0], pos[..., 1], pos[..., 2]; g = np.random.default_rng(5); n = g.normal(0, 1, (H, W)); weave = 1 + .035 * n + .035 * gaussian_filter(n, 9) * 9
    top = got & (al == SHIRT) & (np.isin(bone, [0, 1, 2, 3, 4, 6, 7, 8, 11, 12, 13]) | (bone == 5) & (y < 1.52)) & (y > .80); cloth = np.clip(L / np.median(L[top]), .42, 1.18) ** .9; wear = gaussian_filter(g.normal(0, 1, (H, W)), 14) * 14
    q = pos.reshape(-1, 3); t = np.zeros((H, W)); cuff = np.zeros((H, W), bool); jacket = top.copy()
    for s in (7, 12):
        d, LL = arm(q, J, s); d = d.reshape(H, W); k = got & np.isin(bone, [s, s + 1, s + 2]) & (d < LL - .006) & (d > .05); jacket |= k; t[k] = d[k]; cuff |= k & (d > .446); cloth[k & (d > .20)] = 1; back = k & (d > .17) & (d < .27) & (nor[..., 2] < 0); wear[back] += 1.0
    front, ax = nor[..., 2] > .05, np.abs(x - .002); trunk = jacket & (t == 0)
    fold = 1 - .13 * np.clip(np.sin(t * 62 + 2.2 * nor[..., 2]), 0, 1) * (t > .1); base = DUCK * (weave * cloth * fold)[..., None] * (1 + np.clip(wear, -1.5, 2.2) * .055)[..., None]
    def line(k, c, a=1.): nonlocal base; base = base * (1 - (k * a)[..., None]) + np.array(c, float) * (k * a)[..., None]
    seam = lambda d, w=.0016: np.exp(-(d / w) ** 2)
    line(trunk * seam(y - .918, .0022) + jacket * (t > 0) * seam(t - .446, .0022), (70, 42, 20), .75); line(trunk * seam(y - .925, .001) * (np.sin(np.arctan2(x, z) * 190) > -.2), (222, 178, 118), .55)      # waistband and cuffs, and the thread
    line(trunk * (nor[..., 2] < -.1) * seam(y - 1.335, .0018), (84, 52, 26), .7); line(trunk * (nor[..., 2] < -.1) * seam(y - 1.341, .001) * (np.sin(x * 900) > -.2), (222, 178, 118), .5)      # across the back
    for s in (1, -1):      # hand pockets, slanted. a flap of its own shade and a dark slot
        u, v = (s * x - .098), y - 1.02; d = u + v * .42; k = trunk & front & (np.abs(v) < .070); line(k * seam(d, .0030), (54, 32, 16), .85); line(k * seam(np.abs(d - .010), .0011), (222, 178, 118), .45)
    k = trunk & front & (x > .058) & (x < .142) & (y > 1.195) & (y < 1.300); e = np.minimum(np.minimum(x - .058, .142 - x), np.minimum(y - 1.195, 1.300 - y)); line(k * seam(e - .001, .0016), (70, 42, 20), .8); line(k * seam(e - .006, .001) * (np.sin((x + y) * 900) > -.2), (222, 178, 118), .5); line(k * seam(y - 1.272, .0018), (70, 42, 20), .7)      # chest pocket, and nothing sewn on it
    line(trunk * front * step(.0125, .0110, ax) * (y < 1.40), (96, 62, 32), .8); teeth = .72 + .28 * (np.sin(y * 2100) > 0); line(trunk * front * (ax < .0034) * (y < 1.40), (150, 128, 84), 1.); base = np.where((trunk & front & (ax < .0034) & (y < 1.40))[..., None], base * teeth[..., None], base)      # brass zipper
    collar = trunk & (y > 1.372) & (np.hypot(x * .92, z + .012) < .128) & (y > 1.372 + .5 * np.maximum(0, .055 - np.hypot(x, z + .012))); wale = .80 + .34 * (np.sin(np.arctan2(x, z + .03) * 120) > 0); base = np.where(collar[..., None], CORD * (wale * cloth * weave)[..., None], base)
    base = np.where(cuff[..., None], base * .9, base); T = np.where(jacket[..., None], base, T); al[jacket] = PLAIN
    skin = got & ~jacket & (A[..., 3] == PLAIN) & (T[..., 0] - T[..., 2] > 24); chest = skin & np.isin(bone, [2, 3, 4, 6, 11]) & (y < 1.425) & (z > -.02); T[chest] = (TEE * (weave * np.clip(L / np.median(L[chest]), .6, 1.12))[..., None] * (1 - .25 * seam(y - 1.414, .003))[..., None])[chest]      # a t-shirt where there was chest
    jeans = got & (al == PANTS); al[jeans] = PLAIN; fade = .82 + .42 * np.clip(nor[..., 2], 0, 1) * (bump(y, .62, .15) + .7 * bump(y, .44, .06)); T[jeans] = (np.array([68, 88, 122]) * (np.clip(L / np.median(L[jeans]), .35, 1.5) * fade * weave)[..., None])[jeans]
    k = trunk & (y < .864); T[k] = (np.array([60, 78, 108]) * weave[..., None])[k]      # the bottom of the old shirt hangs out under the waistband, so it's jeans now
    # beard, short and going gray. down the jaw, around the mouth, and not on his lips or his neck
    head = got & (bone == 5); cx = np.abs(x - C[0]); j = head & (z > -.015); side = step(.050, .068, cx); up = 1.552 + .050 * side; k = step(up + .004, up - .008, y) * step(1.478, 1.492, y); must = np.exp(-((cx / .036) ** 2 + ((y - 1.560) / .0085) ** 2) ** 2) * (z > .06); lips = np.exp(-((cx / .025) ** 2 + ((y - 1.5405) / .0072) ** 2) ** 2) * (z > .06)
    k = np.clip(np.maximum(k, must) * (1 - lips), 0, 1) * j; s = gaussian_filter(g.normal(0, 1, (H, W)), .7); s = np.clip(.5 + s * .9, 0, 1); gray = .35 + .45 * bump(cx, 0, .03) * step(1.53, 1.50, y); hair = np.array([46, 38, 33]) * (1 - (s * gray)[..., None]) + np.array([186, 180, 172]) * (s * gray)[..., None]; k = gaussian_filter(k, .8) * j * .86; T = T * (1 - k[..., None]) + hair * k[..., None]
    crown = head & (y > 1.668); T[crown] = CAP * .55
    ix = distance_transform_edt(~got, return_indices=True)[1]; out = np.zeros((1024, WIDE, 3)); alpha = np.full((1024, WIDE), PLAIN); T, al = T[tuple(ix)], al[tuple(ix)]; out[:, :W], alpha[:, :W] = T, al; out[:, W:] = out[:, W - 1:W]
    def box(B, f): h, w = B[3] - B[1] + 8, B[2] - B[0] + 8; v, u = np.meshgrid((np.arange(h) - 7) / (h - 14), (np.arange(w) - 7) / (w - 14), indexing="ij"); out[B[1] - 4:B[3] + 4, B[0] - 4:B[2] + 4] = f(u, v, gaussian_filter(g.normal(0, 1, (h, w)), .6))
    def crown_(u, v, n): p = u * 6; d = np.abs(p - np.round(p)); s = 1 - .42 * np.exp(-(d / .022) ** 2) + .16 * np.exp(-((d - .06) / .014) ** 2) * (np.sin(v * 230) > -.2); eye = np.exp(-(((p % 1) - .5) / .055) ** 4 - ((v - .42) / .013) ** 4); band = 1 - .3 * np.exp(-((v - .955) / .008) ** 2); fade = 1 + .22 * np.exp(-(v / .35) ** 2); return CAP * (s * band * fade * (1 + .06 * n) * (1 - .6 * eye))[..., None]
    def bill(u, v, n): r = v / .44; s = 1 - .20 * np.exp(-(((r * 5) % 1 - .5) / .09) ** 2); s = np.where(v < .47, s * (1 + .30 * step(.75, 1.0, r)), .55); return CAP * (s * (1 + .06 * n))[..., None]
    box(HAIR, crown_); box(CLOTH, bill); box(BAND, lambda u, v, n: (DUCK * (1 - .22 * np.exp(-((v - .86) / .03) ** 2) + .22 * np.exp(-((v - .80) / .02) ** 2) * (np.sin(u * 900) > -.2) - .5 * np.exp(-((u - .5) / .006) ** 2) + .05 * n)[..., None]))
    for i, (c, dye) in enumerate(colors): X, Y = X0 + 8 + (i % 6) * 36, FLAT + i // 6 * 36; out[Y:Y + 34, X:X + 34] = c; alpha[Y:Y + 34, X:X + 34] = dye
    return np.dstack([out.clip(0, 255), alpha]).astype(np.uint8)

if __name__ == "__main__":
    p = next(json.loads(json.dumps(q)) for q in json.load(open(f"{WEB}/people.json"))["people"] if q["name"] == "polo"); A = np.asarray(Image.open(f"{WEB}/p/people-polo.webp").convert("RGBA")); J = np.array(p["J"]).reshape(-1, 3); pic = None
    for far, l in enumerate(p["lod"]):
        m = unpack(l); more = More(far); cap(more); band(more); P, Q, N = body(m, J); F = m["idx"].astype(int); wd = weld(P)
        if not far: colors = more.colors; pic = paint(m, A, J, colors)
        w0 = np.zeros((len(P), 24)); np.add.at(w0, (np.repeat(np.arange(len(P)), 4), m["bone"].ravel()), m["wt"].ravel() / 255); N = norm(N + normals(Q, F, wd) - normals(P, F, wd))
        F, old, new, count = strays(m, P, m["nor"][:, :3] / 127., F, A, pic, np.zeros(len(P), bool)); G = np.r_[m["pos"][:, 3], m["pos"][old, 3]]; ouv = np.r_[m["uv"].astype(float), new]; P, Q, N, w0 = (np.r_[v, v[old]] for v in (P, Q, N, w0))
        V, B, f = np.concatenate(more.P), np.concatenate(more.B), np.concatenate(more.F); f = f[np.linalg.norm(np.cross(V[f[:, 1]] - V[f[:, 0]], V[f[:, 2]] - V[f[:, 0]]), axis=1) > 1e-9]; M = normals(V, f, weld(V)); a = len(P); uv = np.r_[ouv / 65535 * [A.shape[1] / WIDE, 1], np.concatenate(more.uv)]
        P, N, w, F, G = np.r_[Q, V], np.r_[N, M], np.r_[w0, B], np.r_[F, f + a], np.r_[G, np.zeros(len(V), int)]; top = np.argsort(-w, axis=1)[:, :4]; v = np.take_along_axis(w, top, 1); v = np.round(v / v.sum(1, keepdims=True) * 255).astype(int); v[:, 0] += 255 - v.sum(1); keep = np.unique(F); at = np.zeros(len(P), int); at[keep] = np.arange(len(keep)); F = at[F]
        new = dict(pos=np.c_[np.round(P * 12000), G], nor=np.c_[np.round(N * 127), 0 * G], uv=np.round(uv * 65535), bone=top, wt=v); l.update({k: base64.b64encode(c[keep].astype(KIND[k][0]).tobytes()).decode() for k, c in new.items()}, idx=base64.b64encode(F.astype("<u2").tobytes()).decode(), n=len(keep), t=len(F)); print("far" if far else "near", len(F), "tris", len(keep), "corners", count, "strays")
    p["name"] = "picker"; p["dye"] = 1; p.pop("sex", 0); json.dump(p, open(f"{CREW}/picker.json", "w"), separators=(",", ":")); Image.fromarray(pic).save(f"{CREW}/picker.webp", quality=86, method=6, exact=True, alpha_quality=100); print(*(os.path.getsize(f"{CREW}/picker.{e}") // 1024 for e in ("json", "webp")), "KB")
