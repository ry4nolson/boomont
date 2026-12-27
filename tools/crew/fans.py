# four people off the internet who asked to be in the game. python3 fans.py [temp bangs shag locs]     needs numpy, scipy and pillow
# no new models: they're made out of three we already had (gym and tank from people.json, and the skater), with the old hair taken off, new hair grown on, clothes changed and faces painted.
# only a look, nobody's name or picture is in here. everything gets painted by where it is on the body. redo one of those three and this has to run again.
import base64, json, os, sys, numpy as np
from PIL import Image
from scipy.ndimage import binary_erosion, distance_transform_edt, gaussian_filter
from scipy.spatial import cKDTree
from kin import CREW, KIND, bake, step, unpack
WEB = f"{CREW}/.."; X0, WIDE = 1056, 1280      # the picture gets wider, and the new stuff's painted in the extra
SHIRT, PLAIN, PANTS = 255, 204, 153      # what the game may dye, same numbers as locals.py
HAIR, CLOTH, FLAT = (1064, 8, 1272, 392), (1064, 408, 1272, 600), 616      # boxes in the extra. FLAT is where the plain colors start, one square each
norm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
bump = lambda x, m, w: np.exp(-((x - m) / w) ** 2)
lum = lambda c: c @ [.3, .59, .11]

class More:      # new pieces, glued on the end
    def __init__(s, far): s.far, s.P, s.uv, s.B, s.F, s.colors = far, [], [], [], [], []
    def grid(s, P, uv, B, flip=False):
        a, b = P.shape[:2]; o = sum(len(p) for p in s.P); s.P.append(P.reshape(-1, 3)); s.uv.append(np.broadcast_to(uv, (a, b, 2)).reshape(-1, 2)); s.B.append(np.broadcast_to(B, (a, b, 24)).reshape(-1, 24))
        i, j = np.meshgrid(np.arange(a - 1), np.arange(b - 1), indexing="ij"); q = o + i * b + j; f = np.concatenate([np.stack([q, q + b, q + 1], -1).reshape(-1, 3), np.stack([q + 1, q + b, q + b + 1], -1).reshape(-1, 3)]); s.F.append(f[:, ::-1] if flip else f)
    def flat(s, c, dye=PLAIN):      # a square of one color
        if (c, dye) not in s.colors: s.colors.append((c, dye))
        i = s.colors.index((c, dye)); return np.array([X0 + 24 + (i % 6) * 36, FLAT + 16 + i // 6 * 36]) / [WIDE, 1024]
    def tube(s, at, r, uv, B, n=6, flat=1.0, side=None, close=True):      # along some points, r fat at each one. flat squashes it across `side`
        at = np.asarray(at, float); r = np.broadcast_to(r, len(at)); d = norm(np.gradient(at, axis=0)); u = norm(np.cross(d, [0, 0, 1.] if side is None else side) + 1e-6); v = np.cross(d, u); th = np.linspace(0, 2 * np.pi, n + 1)
        P = at[:, None] + (u[:, None] * np.cos(th)[None, :, None] + v[:, None] * np.sin(th)[None, :, None] * flat) * r[:, None, None]
        if close: P = np.concatenate([np.repeat(at[None, :1], n + 1, 1).reshape(1, n + 1, 3), P, np.repeat(at[None, -1:], n + 1, 1).reshape(1, n + 1, 3)])
        if np.ndim(uv) == 3 and close: uv = np.concatenate([uv[:1], uv, uv[-1:]])
        if np.ndim(B) == 3 and close: B = np.concatenate([B[:1], B, B[-1:]])
        s.grid(P, uv, B, True)
def on(box, u, v): return np.stack(np.broadcast_arrays((box[0] + 3 + np.clip(u, 0, 1) * (box[2] - box[0] - 6)) / WIDE, (box[1] + 3 + np.clip(v, 0, 1) * (box[3] - box[1] - 6)) / 1024), -1)
def only(**w):
    B = np.zeros(24)
    for k, v in w.items(): B[int(k[1:])] = v
    return B

# ---------------------------------------------------------------- hair
class Head:
    def __init__(s, c, r): s.c, s.r = np.array(c), np.array(r)
    def at(s, az, e, k=1.): return s.c + np.stack(np.broadcast_arrays(np.sin(e) * np.sin(az), np.cos(e), np.sin(e) * np.cos(az)), -1) * s.r * np.asarray(k)[..., None]
def shell(m, H, low, k=1.02, rough=0., seed=1, n=(26, 10)):      # the cap everything else sits on. low(az) is how far down from the top it comes, in radians
    a, b = (13, 6) if m.far else n; az = np.linspace(0, 2 * np.pi, a + 1)[None]; e = np.linspace(0, 1, b)[:, None] * low(az); g = np.random.default_rng(seed); q = g.uniform(-1, 1, (b, a + 1)); q[:, -1] = q[:, 0]; q[0] = 0
    m.grid(H.at(az, e, k + rough * q), on(HAIR, np.abs((az * 5 / np.pi) % 2 - 1), .1 + e / 3), only(b5=1))
def lock(m, H, az, e0, e1, tail, r, g, lift=1.06, wave=0., turns=2., out=0., n=None, chest=None, sides=4, curl=0.):
    """one clump. it runs over the head from e0 to e1 radians off the top, then `tail` meters straight down from there. it waves on the way"""
    n = n or (5 if m.far else 9); arc = (e1 - e0) * H.r.mean(); L = arc + tail; t = np.linspace(0, 1, n) * L; e = e0 + np.minimum(t, arc) / H.r.mean(); down = np.maximum(0, t - arc); ph = g.uniform(0, 6.28)
    P = H.at(az + curl * (t / L) ** 2, e, lift + .04 * np.sin(np.pi * np.minimum(1, t / L * 1.4))); o = np.array([np.sin(az), 0, np.cos(az)]); side = np.array([np.cos(az), 0, -np.sin(az)]); P[:, 1] -= down
    w = wave * np.clip(t / L * 2 - .35, 0, 1); f = t / L * turns * 2 * np.pi + ph; P += o * (out * (down / max(tail, 1e-3)) ** 2 if tail else 0 * down)[:, None] + side * (np.sin(f) * w)[:, None] + o * (np.cos(f) * w * .6)[:, None]
    if chest: P = chest(P)
    fat = r * np.interp(t / L, [0, .15, .7, .92, 1], [.7, 1, 1, .6, .12]); x = g.uniform(0, .8); u = x + np.array([0, .07, .14, .07, 0, .07])[:sides + 1]; B = np.zeros((n, sides + 1, 24)); low = step(H.c[1] - .10, H.c[1] - .20, P[:, 1])[:, None]; B[..., 5] = 1 - low; B[..., 3] = low * .75; B[..., 4] = low * .25
    m.tube(P, fat, on(HAIR, np.broadcast_to(u, (n, sides + 1)), np.broadcast_to((.05 + .9 * t / L)[:, None], (n, sides + 1))), B, sides, .5, o)
def around(N, g):      # evenly all over the top of a head, and how far down that is, 0 to 1
    for i in range(N): yield (i * 2.39996) % (2 * np.pi), (i + .5) / N, g
front = lambda az: np.clip(np.cos(az), 0, 1)

def straw(box, dark, light, g, thin=.8, long=22, up=0.):      # a picture of hair: streaks, darker by the roots
    h, w = box[3] - box[1], box[2] - box[0]; s = gaussian_filter(g.normal(0, 1, (h, w)), (long, thin)); s = (s - s.min()) / np.ptp(s); v = np.linspace(0, 1, h)[:, None]; t = np.clip(.05 + (.35 + up) * v + 1.0 * (s - .45), 0, 1)[..., None]; return np.array(dark) * (1 - t) + np.array(light) * t

# ---------------------------------------------------------------- bodies
def off_axis(P, J, l):      # how far along a leg and how far out from the middle of it
    a, k, f = J[l], J[l + 1], J[l + 2]; y = np.clip(P[:, 1], f[1], a[1]); c = np.where((y > k[1])[:, None], k + (a - k) * ((y - k[1]) / (a[1] - k[1]))[:, None], f + (k - f) * ((y - f[1]) / (k[1] - f[1]))[:, None]); c[:, 1] = P[:, 1]; return c, P - c
def legs(P, N, b, J, prof, top, low, keep=.06):      # everything between top and low turns into a pants leg this fat (prof: heights, sizes). keep is how much of the old shape's left
    for l, s in ((16, 1), (20, -1)):
        k = np.isin(b, [0, 1, l, l + 1, l + 2]) & (P[:, 0] * s > 0) & (P[:, 1] < top) & (P[:, 1] > low); c, o = off_axis(P[k], J, l); r = np.linalg.norm(o, axis=1); y = P[k][:, 1]; want = np.interp(y, *prof) * (1 + .025 * np.sin(y * 75 + 2 * np.arctan2(o[:, 0], o[:, 2]))); w = step(top, top - .10, y)[:, None]; q = c + o / np.maximum(r, 1e-4)[:, None] * (want * (1 - keep) + r * keep)[:, None]; q[:, 0] = np.where(q[:, 0] * s < .004, .004 * s, q[:, 0]); P[k] = P[k] * (1 - w) + q * w; N[k] = norm(N[k] * (1 - w) + norm(o * [1, 0, 1]) * w)
def arm(P, J, s):      # how far down an arm, in meters, and how long it is to the wrist
    a, e, w = J[s], J[s + 1], J[s + 2]; L1, L2 = np.linalg.norm(e - a), np.linalg.norm(w - e); d1, d2 = (e - a) / L1, (w - e) / L2; t1, t2 = (P - a) @ d1, (P - e) @ d2; return np.where(t2 > 0, L1 + t2, np.minimum(t1, L1)), L1 + L2
def bald(m, T, P, b, H, out=1.0):      # the old hair lies down flat on the skull, and whatever hung off of it goes
    h, w = T.shape[:2]; xy = (m["uv"] / 65535 * [w, h]).astype(int).clip(0, [w - 1, h - 1]); c = T[xy[:, 1], xy[:, 0]]; hair = (lum(c[:, :3]) < 80) & (m["pos"][:, 3] == 0) & ((P[:, 1] > H.c[1] - .09) | (P[:, 2] < H.c[2] - .045) & (P[:, 1] > H.c[1] - .62)); q = (P - H.c) / H.r; l = np.linalg.norm(q, axis=1); face = (P[:, 2] > H.c[2] + .55 * H.r[2]) & (P[:, 1] < H.c[1] + .35 * H.r[1])
    k = hair & ~face; m["bone"][k] = [5, 0, 0, 0]; m["wt"][k] = [255, 0, 0, 0]      # some of it was hanging on to her arms
    gone = hair & ~face & ((P[:, 1] < H.c[1] - 1.05 * H.r[1]) | (l > 1.42)); k = ~face & (l > out) & (P[:, 1] > H.c[1] - .35 * H.r[1]) & (np.isin(b, [4, 5]) | hair); P[k] = H.c + q[k] / l[k][:, None] * H.r * out; return gone
def ring(m, c, rx, rz, r, col, B, tilt=0., n=22, flat=1.): a = np.linspace(0, 2 * np.pi, (n // 2 if m.far else n) + 1); at = np.stack([c[0] + np.sin(a) * rx, c[1] + np.cos(a) * tilt, c[2] + np.cos(a) * rz], -1); m.tube(at, r, m.flat(col) if np.ndim(col) == 1 or isinstance(col, tuple) else col, B, 4 if m.far else 6, flat, [0, 1, 0], False)

# ---------------------------------------------------------------- who they are
def temp(m, J, P=None):      # every job in town, one guy
    H = Head([0, 1.655, -.012], [.094, .107, .108]); g = np.random.default_rng(3)
    if P is None:
        low = lambda az: 1.72 - .66 * front(az) ** .7; shell(m, H, low, 1.05, .012, 4, (30, 12))
        for az, t, _ in around(70 if m.far else 230, g):
            e = .05 + (low(az) - .06) * t ** .6; c = H.at(az, e, 1.085 - .085 * step(.8, 1.7, e) + g.uniform(-.008, .012)); r = g.uniform(.0115, .0145) * (1.8 if m.far else 1); q = norm(c - H.c); up = np.cross(q, [.3, .5, .8]); m.tube([c - norm(up) * r * .9 - q * r * .3, c + q * r * .15, c + norm(up) * r * .9 - q * r * .3], [r * .75, r, r * .75], on(HAIR, g.uniform(0, 1), g.uniform(.2, 1)), only(b5=1), 5)
        glasses(m, 1.6235, .0365, .0245, .0155, .098, .086, (92, 74, 60))
        return
def glasses(m, y, x, w, h, z, ear, col):      # thin wire ones, square with the corners knocked off
    a = np.linspace(0, 2 * np.pi, 9 if m.far else 21); sq = lambda v: np.sign(v) * np.abs(v) ** .45; B = only(b5=1); c = m.flat(col); r = .0013 if not m.far else .002
    for s in (1, -1):
        X = s * x + sq(np.cos(a)) * w; m.tube(np.stack([X, y + sq(np.sin(a)) * h, z - .9 * X ** 2 * 3.2], -1), r, c, B, 4, 1, [0, 0, 1], False); e = np.abs(x + w)
        m.tube([[s * e, y + h * .55, z - 2.9 * e * e], [s * (e + .012), y + h * .55, z - .035], [s * ear, y + h * .5, z - .075], [s * ear, y + .003, z - .11]], r, c, B, 4)
    m.tube([[-.0125, y + .004, z + .001], [0, y + .0075, z + .004], [.0125, y + .004, z + .001]], r, c, B, 4)

def bangs(m, J, P=None):      # long brown waves, bangs, red top
    H = Head([0, 1.585, .006], [.089, .106, .121]); g = np.random.default_rng(8)
    if P is None:
        low = lambda az: 1.85 - .87 * front(az) ** .8; shell(m, H, low, 1.05)
        def lay(q):      # down over the shoulders, in front of them or behind them, never through them
            y = q[:, 1]; k = step(1.44, 1.36, y); f = q[:, 2] > -.02; z = np.interp(y, [1.12, 1.25, 1.34, 1.42], [.135, .125, .085, .055]); zb = np.interp(y, [1.10, 1.25, 1.36, 1.44], [-.145, -.15, -.115, -.09]); q[:, 2] = np.where(f, q[:, 2] * (1 - k) + np.maximum(q[:, 2], z) * k, q[:, 2] * (1 - k) + np.minimum(q[:, 2], zb) * k); q[:, 0] = np.clip(q[:, 0], -.17, .17); return q
        for az, t, _ in around(34 if m.far else 92, g):
            if np.cos(az) > .60: continue      # that's where the bangs are
            lock(m, H, az, .10 + .75 * t, 1.62, g.uniform(.24, .36) if np.cos(az) > -.1 else g.uniform(.27, .38), g.uniform(.018, .025) * (1.6 if m.far else 1), g, 1.07 + .06 * t, .027, g.uniform(1.5, 2.0), .03, 8 if m.far else 14, lay)
        for i in range(9 if m.far else 24):      # the bangs
            a = np.linspace(-1.02, 1.02, 9 if m.far else 24)[i]; lock(m, H, a * .93, .12 + .10 * (i % 3), 1.50 - .10 * abs(a) + g.uniform(-.03, .03) + .30 * max(0, abs(a) - .7), .0, .0135 * (1.9 if m.far else 1), g, 1.17, .002, 1, 0, 4 if m.far else 7)
        c = m.flat((255, 255, 255), SHIRT)
        for y, rx, rz, r, t in ((1.408, .083, .074, .014, .010), (1.390, .098, .089, .015, .018), (1.367, .112, .100, .014, .024)): a = np.linspace(0, 2 * np.pi, (11 if m.far else 25)); at = np.stack([np.sin(a) * rx, y - np.cos(a) * t, .004 + np.cos(a) * rz], -1); m.tube(at, r, on(CLOTH, (a / 6.283)[:, None], .5 + 0 * a[:, None] + np.linspace(-.1, .1, 7 if not m.far else 5)[None]), only(b3=1), 6 if not m.far else 4, .8, [0, 1, 0], False)      # the loose neck on it

def shag(m, J, P=None):      # black shag, spiked choker, plaid pants, big boots
    H = Head([0, 1.578, -.004], [.083, .103, .102]); g = np.random.default_rng(21)
    if P is None:
        low = lambda az: 1.80 - .86 * front(az) ** .8; shell(m, H, low, 1.06)
        for az, t, _ in around(40 if m.far else 125, g):
            f = np.cos(az)
            if f > .55: continue
            lock(m, H, az, .08 + 1.15 * t, 1.60, g.uniform(.03, .085) + (.075 if f < -.2 else .0) - .03 * (1 - t), g.uniform(.011, .017) * (1.7 if m.far else 1), g, 1.09 + .10 * (1 - t), .008, 1, g.uniform(.022, .055), None, None, 4, g.uniform(-.25, .25))
        for i in range(9 if m.far else 22): a = np.linspace(-1, 1, 9 if m.far else 22)[i]; lock(m, H, a * .95, .12 + .1 * (i % 3), 1.19 + g.uniform(-.045, .03), 0, .013 * (1.9 if m.far else 1), g, 1.12, .0, 1, 0, 4 if m.far else 6)      # short, straight bangs
        n = only(b4=1); ring(m, [0, 1.418, .000], .056, .058, .0075, (20, 18, 20), n, -.004)
        if not m.far:
            for i in range(11): a = (i - 5) * .42; d = np.array([np.sin(a), -.05, np.cos(a)]); c = np.array([0, 1.418 - .004 * np.cos(a), 0]) + d * [.062, .062, .064]; m.tube([c, c + d * .008, c + d * .016], [.0042, .0026, .0004], m.flat((205, 206, 212)), n, 5)
            for k in (-1, 1): b = H.at(.80, .92, 1.2) + np.array([.0, 0, 0]); d = np.array([.62, -.12, -.72]); u = np.array([0, 1, 0]); w = m.flat((236, 232, 222)); m.tube([b - d * .021, b + d * .021], .0036, w, only(b5=1), 6); [m.tube([b + k * d * .021 + e * u * .0045 - d * .004, b + k * d * .021 + e * u * .0045 + d * .004], .0056, w, only(b5=1), 6) for e in (-1, 1)]      # a bone, holding her hair back
        for s, l in ((1, 18), (-1, 22)): boot(m, J[l], J[l + 1], s, l)
def boot(m, a, t, s, l):
    n = 9 if m.far else 15; th = np.linspace(0, 2 * np.pi, n); d = norm((t - a) * [1, 0, 1]); x = np.array([d[2], 0, -d[0]]); sq = lambda v: np.sign(v) * np.abs(v) ** .7; heel = a * [1, 0, 1] - d * .055; B = only(**{f"b{l}": 1})
    def sweep(prof, col): m.grid(np.array([heel + d * z + x * w * sq(np.cos(q)) + np.array([0, 1, 0]) * (lo + (hi - lo) * (.5 + .5 * sq(np.sin(q)))) for z, w, lo, hi in prof for q in th]).reshape(len(prof), n, 3), m.flat(col), B, False)
    sweep([(-.004, .001, .03, .05), (-.004, .034, .028, .10), (.03, .043, .028, .135), (.08, .045, .028, .125), (.13, .049, .028, .10), (.18, .052, .028, .09), (.215, .046, .028, .078), (.236, .026, .03, .058), (.238, .001, .04, .05)], (30, 28, 31)); sweep([(-.012, .001, 0, .034), (-.012, .038, 0, .034), (.08, .049, 0, .034), (.16, .056, 0, .034), (.215, .051, 0, .034), (.246, .030, .004, .034), (.247, .001, .004, .034)], (56, 52, 56))
    m.tube([a + [0, .02, -.004], a + [0, .06, -.006], a + [0, .13, -.008]], [.050, .052, .056], m.flat((30, 28, 31)), B, n - 1, 1.1, [1, 0, 0])
    if not m.far: [m.tube([heel + d * (.075 + i * .02) + x * .028 + [0, .131 - i * .008, 0], heel + d * (.075 + i * .02) - x * .028 + [0, .131 - i * .008, 0]], .0032, m.flat((214, 210, 204)), B, 4) for i in range(4)]

def locs(m, J, P=None):      # locs in his face, black tee, counting his money
    H = Head([0, 1.655, -.010], [.088, .099, .104]); g = np.random.default_rng(30)
    if P is None:
        shell(m, H, lambda az: 1.75 - .62 * front(az), 1.05)
        for az, t, _ in around(44 if m.far else 118, g):
            f = np.cos(az); e0 = .05 + 1.25 * t; n = 6 if m.far else 9; L = g.uniform(.15, .19) - .035 * t + (.012 if f > .3 else 0); k = np.linspace(0, 1, n); e = e0 + np.minimum(k * L / .10, max(.15, 1.42 - e0)); q = H.at(az + g.uniform(-.25, .25) * k, e, 1.09 + (.30 - .15 * t) * np.sin(np.pi * np.minimum(1, k * .72)) ** 1.2 + .06 * k); arc = max(.15, 1.42 - e0) * .10; q[:, 1] -= np.maximum(0, k * L - arc); r = g.uniform(.0072, .0095) * (1.75 if m.far else 1)
            m.tube(q, r * np.r_[.8, 1 + .16 * np.cos(np.arange(n - 2) * 2.4), .7], on(HAIR, g.uniform(0, .8) + np.linspace(0, .15, 5 if m.far else 6)[None] + 0 * k[:, None], (k * .95)[:, None] + np.zeros(5 if m.far else 6)[None]), only(b5=1), 4 if m.far else 5)
        a, b = J[8], J[9]; d = norm(b - a); c = b - d * .022; u = norm(np.cross(d, [0, 0, 1.])); v = np.cross(d, u); th = np.linspace(0, 2 * np.pi, 9 if m.far else 17); rr = lambda off, r: np.array([c + d * off + (u * np.cos(q) + v * np.sin(q) * .86) * r for q in th]); w = m.flat((238, 238, 236)); m.grid(np.array([rr(o, r) for o, r in ((-.011, .029), (-.011, .0345), (.011, .0345), (.011, .029))]), w, only(b8=.4, b9=.6))      # his watch
        o = c + np.array([.6, .15, .8]) * .036; m.tube([o, o + np.array([.6, .15, .8]) * .009], [.019, .017], w, only(b8=.4, b9=.6), 10, 1); m.tube([o + np.array([.6, .15, .8]) * .009, o + np.array([.6, .15, .8]) * .0105], [.013, .013], m.flat((40, 44, 50)), only(b8=.4, b9=.6), 10, 1)

BODY = {"temp": "gym", "bangs": "tank", "shag": "skater", "locs": "gym"}
def fit(n, m, T, J):      # the body itself: hair off, pants on, sleeves down
    P, b = m["pos"][:, :3] / 12000., m["bone"][np.arange(len(m["pos"])), m["wt"].argmax(1)]; N = m["nor"][:, :3] / 127.; gone = np.zeros(len(P), bool); N = N.copy(); own = m["pos"][:, 3] == 0; Q = P.copy()
    if n in ("temp", "locs"): q, u = Q[own], N[own]; legs(q, u, b[own], J, ([.05, .12, .3, .5, .7, .85], [.060, .066, .074, .080, .092, .10]) if n == "temp" else ([.05, .12, .3, .5, .7, .85], [.052, .056, .066, .074, .088, .098]), .80, .075); Q[own], N[own] = q, u
    if n == "temp": k = own & (b == 5) & (P[:, 1] < 1.545) & (P[:, 2] > .05); Q[k] += np.array([0, -.35, .55]) * .020 * (bump(P[k][:, 0], 0, .030) * bump(P[k][:, 1], 1.515, .024))[:, None]      # the goatee
    if n == "locs":
        k = own & np.isin(b, [0, 1, 2, 3]) & (P[:, 1] < 1.30) & (P[:, 1] > .84); Q[k] += N[k] * [1, 0, 1] * (.016 * step(1.30, 1.05, P[k][:, 1]))[:, None]
        q = own & (b == 5) & (P[:, 1] > 1.655); c = np.array([0, 1.655, -.010]); d = (P[q] - c) / [.088, .099, .104]; l = np.linalg.norm(d, axis=1)[:, None]; Q[q] = c + d * np.minimum(1, 1.0 / l) * [.088, .099, .104]
    if n == "temp": q = own & (b == 5) & (P[:, 1] > 1.665); c = np.array([0, 1.655, -.012]); d = (P[q] - c) / [.094, .107, .108]; l = np.linalg.norm(d, axis=1)[:, None]; Q[q] = c + d * np.minimum(1, 1.0 / l) * [.094, .107, .108]
    if n == "bangs": gone = bald(m, T, Q, b, Head([0, 1.585, .006], [.089, .106, .121]))
    if n == "shag":
        gone = bald(m, T, Q, b, Head([0, 1.578, -.004], [.083, .103, .102])) | own & (P[:, 2] < -.115) & (P[:, 1] > 1.2) | own & (np.abs(P[:, 0]) < .075) & np.isin(b, [8, 9, 10, 13, 14, 15]) & (P[:, 1] > 1.2); q, u = Q[own], N[own]; legs(q, u, b[own], J, ([.05, .10, .25, .5, .7, .85], [.088, .092, .088, .088, .094, .098]), .84, 0); Q[own], N[own] = q, u; low = own & np.isin(b, [17, 18, 19, 21, 22, 23]) & (P[:, 1] < .17); Q[low, 1] = .055 + (Q[low, 1] - .10) * .9
        k = own & (P[:, 1] > 1.54); m["bone"][k] = [5, 0, 0, 0]; m["wt"][k] = [255, 0, 0, 0]      # one corner of the old hair was still tied to an arm
        k = own & np.isin(b, [1, 2, 3, 0]) & (P[:, 1] < 1.25) & (P[:, 1] > .85); Q[k] += N[k] * [1, 0, 1] * (.016 * step(1.27, 1.08, P[k][:, 1]))[:, None]
    if n == "bangs":      # her sleeves are one piece, so the short ones get pulled in
        for s in (7, 12): t, L = arm(P, J, s); k = own & np.isin(b, [s, s + 1]) & (t > .06) & (t < .24); a = J[s]; d = norm(J[s + 1] - a); o = Q[k] - a; f = (o @ d)[:, None] * d; o = o - f; l = np.linalg.norm(o, axis=1); Q[k] = a + f + o * np.minimum(1, np.interp(t[k], [.06, .11, .24], [.075, .050, .044]) / np.maximum(l, 1e-4))[:, None]
    if n in ("bangs", "shag"):
        for s in (7, 12): t, L = arm(P, J, s); k = own & np.isin(b, [s, s + 1, s + 2]) & (t < L - .012) & (t > .09); Q[k] += N[k] * (.0065 * step(L - .012, L - .03, t[k]) * step(.09, .15, t[k]))[:, None]
    return P, Q, N, gone

def paint(n, m, A, J, colors):
    H, W = A.shape[:2]; pos, nor, bone, got = bake(m, W, H); T, al = A[..., :3].astype(float), A[..., 3].astype(int); L = lum(T); x, y, z = pos[..., 0], pos[..., 1], pos[..., 2]; ax = np.abs(x); g = np.random.default_rng(7); noise = g.normal(0, 1, (H, W)); weave = 1 + .03 * noise + .05 * gaussian_filter(noise, 5) * 5
    out = np.zeros((1024, WIDE, 3)); alpha = np.full((1024, WIDE), PLAIN); skin = got & (al > 178) & (al < 230) & (T[..., 0] - T[..., 2] > 24) & (L > 38); head = got & (bone == 5) & (y > J[5][1] - .05); mix = lambda k, c: np.where(got[..., None], T * (1 - k[..., None]) + np.array(c, float) * k[..., None], T)
    med = np.median(T[skin & head & (z > .05)], 0); trunk = got & np.isin(bone, [0, 1, 2, 3, 6, 11, 7, 12])
    al[trunk & (al == PLAIN) & (np.ptp(T, axis=-1) < 22) & (L > 120) & (y > .86) & (y < J[5][1] - .02)] = SHIRT      # white crumbs around the collar
    neck = {"temp": 1.385, "locs": 1.385, "bangs": 1.33, "shag": 1.27}[n]; k = trunk & (y > 1.0) & (y < neck) & np.isin(bone, [1, 2, 3]) & (al != SHIRT); T[k] = 212; al[k] = SHIRT      # odd triangles that are somebody's hair or pants
    skin &= al == PLAIN; k = got & np.isin(bone, range(16, 24)) & (y < .78) & (al == SHIRT); al[k] = PANTS
    def leg(top, low, cut): return got & np.isin(bone, [0, 1, 16, 17, 18, 19, 20, 21, 22, 23]) & (y < top) & (y > low) & cut
    if n in ("temp", "locs"):
        shoe = leg(.8, -.1, y < .078); p = leg(.86, .078, (al != SHIRT) | (y < .78)); fold = 1 - .10 * np.clip(np.sin(y * 85 + 3 * np.sin(np.arctan2(x, z) * 2)), 0, 1) * (bump(y, .5, .07) + bump(y, .12, .06)); hem = 1 - .25 * bump(y, .092, .003); T[p] = (np.array([176, 176, 178]) * (weave * fold * hem)[..., None])[p]; al[p] = PANTS; al[shoe] = PLAIN; T[shoe] = np.clip(T[shoe], 120, 235) if n == "locs" else (np.array([58, 56, 58]) * (.6 + .5 * lum(T[shoe]) / 220)[..., None])
        beard = head & (y < 1.60) & (y > 1.49); cheek = np.median(T[head & (z > .06) & (ax < .062) & (ax > .03) & (np.abs(y - 1.60) < .010)], 0); shade = (.80 + .20 * step(1.49, 1.56, y)) * (.82 + .18 * np.clip(nor[..., 2] + .5, 0, 1)); lips = np.exp(-((x / .027) ** 2 + ((y - 1.5535) / .0085) ** 2) ** 2) * (z > .06)
        keep = lips if n == "locs" else np.maximum(np.maximum(lips, bump(ax, 0, .029) * step(1.562, 1.550, y) + 0), np.exp(-((ax / .034) ** 2 + ((y - 1.571) / .008) ** 2) ** 2)); k = beard * np.clip(1 - keep, 0, 1) * step(1.602, 1.588, y) * (L < lum(cheek) * 1.05); T = mix(gaussian_filter(k.astype(float), .8) * beard, 0) + (cheek * shade[..., None]) * (gaussian_filter(k.astype(float), .8) * beard)[..., None]
        if n == "temp":
            chin = head & (z > .04) & (y < 1.541); k = np.exp(-((x / .030) ** 2 + ((y - 1.517) / .025) ** 2) ** 2) * chin; T = mix(k * .92, (22, 17, 15)); T *= np.where(((skin & (al == PLAIN)) | beard)[..., None], np.array([.76, .73, .72]), 1)
            e = np.hypot((ax - .0355), (y - 1.6235)); f = head & (z > .05); T = mix(f * np.exp(-(e / .0072) ** 4) * .97, (232, 16, 14)); T = mix(f * np.exp(-(e / .0026) ** 4), (26, 2, 2))      # the red eyes
        else: T *= np.where(((skin & (al == PLAIN)) | beard)[..., None], np.array([1.08, 1.06, 1.04]), 1)
        crown = head & (y > 1.665) & (L < 80); T[crown] = (24, 19, 17)
    if n == "bangs":      # everybody gets the same skin they came with, except here
        k = skin & (T[..., 0] - T[..., 2] > 24); l = L / lum(med); T[k] = (np.array([212, 168, 148]) * np.clip(l, .12, 1.4)[..., None] ** np.array([.48, .60, .66]))[k]
        old = head & ~skin & (L < 70) & ((np.hypot(ax / .07, (y - 1.555) / .075) > 1) | (z < .05)); T[old] = (58, 36, 25)      # what's left of the hair she came with
    if n in ("bangs", "shag"):
        for s in (7, 12):
            t, LL = arm(pos.reshape(-1, 3), J, s); t = t.reshape(H, W); k = got & np.isin(bone, [s, s + 1, s + 2, s - 1]) & (al < 230) & (al > 178) & (t > 0) & (t < LL - .012); s_ = .86 + .14 * np.clip(nor[..., 1] + .6, 0, 1); f = weave * s_ * (1 - .08 * np.clip(np.sin(t * 70), 0, 1)) * (1 - .3 * bump(t, LL - .024, .003))
            if n == "bangs": T[k] = (np.array([214, 214, 214]) * f[..., None])[k]; al[k] = SHIRT
            else: T[k] = np.where((np.sin(t * 2 * np.pi / .046) > 0)[..., None], (30, 28, 32), (150, 146, 152))[k] * f[k][:, None]; al[k] = PLAIN
            tip = got & np.isin(bone, [s + 3]); nail = tip & (t > np.quantile(t[tip], .93)); T[nail] = (150, 20, 34) if n == "bangs" else (24, 20, 26)
    if n == "shag":
        p = leg(.93, -.1, (al != SHIRT) | (y < .78)); a = np.arctan2(x - np.sign(x) * .12, z) * .09; s = lambda v, w, o=0: (np.abs(((v + o) / .052) % 1 - .5) < w); c = np.full((H, W, 3), (112, 28, 38.)); c[s(a, .22)] *= .55; c[s(y, .22)] *= .55; c[s(a, .035, .026) | s(y, .035, .026)] = (136, 108, 92); T[p] = (c * weave[..., None] * (1 - .2 * np.clip(np.sin(y * 60 + ax * 30), 0, 1) * (y < .35))[..., None])[p]; al[p] = PLAIN
        for u, v, r in ((0, 1.215, .052),):      # a spider on her shirt
            X, Y = x / r, (y - v) / r; q = np.minimum(np.hypot(X / .20, (Y + .22) / .30), np.hypot(X / .14, (Y - .16) / .15)) < 1
            for i, (ex, ey, kx, ky) in enumerate([(.62, .95, .55, .45), (.92, .42, .55, .30), (.92, -.45, .60, .05), (.60, -1.05, .52, -.25)]):
                for A0, B0 in (((.08, .08 - .06 * i), (kx, ky)), ((kx, ky), (ex, ey))): A0, B0 = np.array(A0), np.array(B0); d = B0 - A0; h = np.clip(((np.abs(X) - A0[0]) * d[0] + (Y - A0[1]) * d[1]) / (d @ d), 0, 1); q |= np.hypot(np.abs(X) - A0[0] - h * d[0], Y - A0[1] - h * d[1]) < .045
            k = q & trunk & (nor[..., 2] > .1); T[k] = (28, 26, 30); al[k] = PLAIN
    if n in ("bangs", "shag"):      # makeup
        ey, ex, ly = (1.564, .0365, 1.4985) if n == "bangs" else (1.5435, .0335, 1.4805); f = head & (z > .045); e = np.hypot((ax - ex - .002) / 1.75, (y - ey - .002) * (1.15 if n == "bangs" else 1.0)); T = mix(f * np.exp(-(e / .0100) ** 4) * step(.0035, .0065, e) * (.62 if n == "bangs" else .72), (44, 26, 30)); wing = np.abs((y - ey - .001) - (ax - ex - .012) * .42) < .0016; T = mix((f & wing & (ax > ex + .008) & (ax < ex + .024)) * .85, (24, 18, 22)); lp = np.exp(-((x / (.0235 if n == "bangs" else .021)) ** 2 + ((y - ly) / .0085) ** 2) ** 2) * f; l = np.clip(L / max(1, np.median(L[lp > .5])), .5, 1.25); T = T * (1 - .82 * lp[..., None]) + np.array((186, 22, 40) if n == "bangs" else (104, 44, 58)) * (l * .82 * lp)[..., None]
    if n == "locs":      # three little stars where a logo would go
        for u, v, c in ((.070, 1.315, (70, 150, 200)), (.090, 1.329, (232, 150, 140)), (.102, 1.309, (206, 62, 48))): X, Y = (x - u) / .0125, (y - v) / .0125; r, a = np.hypot(X, Y), np.arctan2(X, Y); k = trunk & (nor[..., 2] > .1) & (r < .62 + .38 * np.cos(a * 5)); T[k] = c; al[k] = PLAIN
    if n == "temp":      # his cloud. same one on every shirt he owns, on his back
        X, Y = -x / .135, (y - 1.255) / .135; blob = lambda c: np.min([np.hypot((X - a) / r, (Y - b) / q) for a, b, r, q in c], 0); puffs = [(-.62, -.10, .40, .36), (-.12, .22, .50, .50), (.46, .02, .44, .42), (.86, -.18, .28, .26), (-.95, -.24, .24, .20)]; q = np.minimum(blob(puffs), blob([(-.55, -.34, .42, .17), (.0, -.38, .5, .2), (.55, -.33, .42, .17)])); back = trunk & (nor[..., 2] < -.05)
        d = lambda k: back & (q < k); edge = d(1.13); fill = d(1.0); swirl = np.zeros((H, W), bool)
        for a, b, r in ((-.12, .20, .27), (.48, .0, .22), (-.62, -.10, .19)): R = np.hypot(X - a, Y - b); th = (np.arctan2(Y - b, X - a) + np.pi) / (2 * np.pi); swirl |= np.abs(R - r * (.35 + .75 * th)) < .034
        for k, c in ((edge, (244, 238, 226)), (fill, (196, 18, 22)), (fill & swirl, (244, 238, 226))): T[k] = c; al[k] = PLAIN
    ix = distance_transform_edt(~got, return_indices=True)[1]; T, al = T[tuple(ix)], al[tuple(ix)]; out[:, :W], alpha[:, :W] = T, al; out[:, W:] = out[:, W - 1:W]
    def box(b, a): out[b[1] - 4:b[3] + 4, b[0] - 4:b[2] + 4] = np.array(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((b[2] - b[0] + 8, b[3] - b[1] + 8), Image.BICUBIC))
    dark, light, kw = dict(temp=((13, 10, 9), (52, 41, 35), dict(thin=1.3, long=1.3)), bangs=((44, 27, 19), (150, 104, 72), dict(up=.15)), shag=((11, 10, 13), (62, 58, 68), {}), locs=((14, 11, 10), (78, 66, 58), dict(thin=1.2, long=2.0, up=.05)))[n]; box(HAIR, straw(HAIR, dark, light, g, **kw)); a = g.normal(0, 1, (192, 208)); box(CLOTH, np.array([212, 212, 212]) * (.96 + .03 * a + .10 * np.tanh(gaussian_filter(a, (4, 26)) * 9))[..., None]); alpha[CLOTH[1] - 4:CLOTH[3] + 4, CLOTH[0] - 4:] = SHIRT
    for i, (c, dye) in enumerate(colors): X, Y = X0 + 8 + (i % 6) * 36, FLAT + i // 6 * 36; out[Y:Y + 34, X:X + 34] = c; alpha[Y:Y + 34, X:X + 34] = dye
    return np.dstack([out.clip(0, 255), alpha]).astype(np.uint8)

def strays(m, P, N, F, A, pic, skip):
    """some of the triangles these bodies came with point at the wrong piece of the picture, so there's a black chip on a red shirt. it never showed when everybody wore white.
    a triangle whose spot in the picture belongs to some other part of the body gets one color, off the closest spot that's really its own"""
    H, W = A.shape[:2]; pos, nor, _, got = bake(dict(m, pos=np.c_[np.round(P * 12000), m["pos"][:, 3]]), W, H); S = np.array([[1, 1, 1], [4, 1, 1], [1, 4, 1], [1, 1, 4], [2, 2, 1], [1, 2, 2], [2, 1, 2]], float); S /= S.sum(1, keepdims=True); uv = m["uv"] / 65535 * [W, H]
    i = np.einsum("sk,fkc->fsc", S, uv[F]).astype(int).clip(0, [W - 1, H - 1]); want = np.einsum("sk,fkc->fsc", S, P[F]); off = np.linalg.norm(pos[i[..., 1], i[..., 0]] - want, axis=-1) > .02; bad = np.flatnonzero((off.mean(1) > .25) & (m["pos"][F[:, 0], 3] == 0) & ~skip[F].any(1)); area = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1); bad = bad[area[bad] < .004]
    core = binary_erosion(got, iterations=2); ys, xs = np.nonzero(core); tree = cKDTree(np.c_[pos[core], nor[core] * .02]); c = P[F[bad]].mean(1); n = norm(N[F[bad]].mean(1)); q = tree.query(np.c_[c, n * .02], 40)[1]; lab = pic[ys[q], xs[q]].astype(int); mid = np.median(lab, 1)[:, None]; best = q[np.arange(len(q)), np.abs(lab - mid).sum(-1).argmin(1)]      # the most ordinary one of the closest forty
    a = len(P); new = np.repeat(np.c_[xs[best] + .5, ys[best] + .5] / [W, H] * 65535, 3, 0); old = F[bad].ravel(); F = F.copy(); F[bad] = a + np.arange(len(old)).reshape(-1, 3); return F, old, new, len(bad)

weld = lambda P: np.unique(np.round(P * 6000).astype(int), axis=0, return_inverse=True)[1].ravel()
def normals(P, F, w): S = np.zeros((w.max() + 1, 3)); n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); [np.add.at(S, w[F[:, i]], n) for i in range(3)]; return norm(S)[w]
if __name__ == "__main__":
    town = {p["name"]: p for p in json.load(open(f"{WEB}/people.json"))["people"]}
    for n in sys.argv[1:] or BODY:
        o = BODY[n]; p = json.loads(json.dumps(town[o])) if o in town else json.load(open(f"{CREW}/{o}.json")); A = np.asarray(Image.open(f"{WEB}/p/people-{o}.webp" if o in town else f"{CREW}/{o}.webp").convert("RGBA")); J = np.array(p["J"]).reshape(-1, 3); pic = None
        for far, l in enumerate(p["lod"]):
            m = unpack(l); more = More(far); globals()[n](more, J); P, Q, N, gone = fit(n, m, A.astype(float), J); F = m["idx"].astype(int); F = F[~gone[F].any(1)]
            if n != "bangs": c = Q[F].mean(1); k = (c[:, 1] < .74) & (c[:, 1] > .10) & np.isin(m["bone"][F[:, 0], m["wt"][F[:, 0]].argmax(1)], [16, 17, 18, 20, 21, 22]); F = F[~(k & ((np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]]) * N[F].sum(1)).sum(1) < 0))]      # the inside of a pants leg
            if not far: colors = more.colors; pic = paint(n, m, A, J, colors)      # painted by where things were, not where they went
            more.colors = colors if far else more.colors; w0 = np.zeros((len(P), 24)); np.add.at(w0, (np.repeat(np.arange(len(P)), 4), m["bone"].ravel()), m["wt"].ravel() / 255); wd = weld(P); h = (m["bone"][:, 0] >= 0) & (w0[:, 4:6].sum(1) > .6); S = np.zeros((wd.max() + 1, 3)); np.add.at(S, wd, N); N[h] = norm(S)[wd][h]; leg = (Q[:, 1] < .74) & np.isin(m["bone"][np.arange(len(P)), m["wt"].argmax(1)], range(16, 24)) & (Q[:, 1] > .10) & (n != "bangs"); N = np.where(leg[:, None], N, norm(N + normals(Q, m["idx"], wd) - normals(P, m["idx"], wd)))
            F, old, new, count = strays(m, P, m["nor"][:, :3] / 127., F, A, pic, np.zeros(len(P), bool)); print("  ", count, "strays"); m = {k: v if k == "idx" else np.r_[v, v[old]] for k, v in m.items()}; m["uv"] = m["uv"].astype(float); m["uv"][len(P):] = new; P, Q, N, w0 = (np.r_[v, v[old]] for v in (P, Q, N, w0))
            R, B, f = np.concatenate(more.P), np.concatenate(more.B), np.concatenate(more.F); f = f[np.linalg.norm(np.cross(R[f[:, 1]] - R[f[:, 0]], R[f[:, 2]] - R[f[:, 0]]), axis=1) > 1e-9]; M = normals(R, f, weld(R)); a = len(P); uv = np.r_[m["uv"] / 65535 * [A.shape[1] / WIDE, 1], np.concatenate(more.uv)]
            P, N, w, F, G = np.r_[Q, R], np.r_[N, M], np.r_[w0, B], np.r_[F, f + a], np.r_[m["pos"][:, 3], np.zeros(len(R), int)]; top = np.argsort(-w, axis=1)[:, :4]; v = np.take_along_axis(w, top, 1); v = np.round(v / v.sum(1, keepdims=True) * 255).astype(int); v[:, 0] += 255 - v.sum(1); keep = np.unique(F); at = np.zeros(len(P), int); at[keep] = np.arange(len(keep)); F = at[F]
            new = dict(pos=np.c_[np.round(P * 12000), G], nor=np.c_[np.round(N * 127), 0 * G], uv=np.round(uv * 65535), bone=top, wt=v); l.update({k: base64.b64encode(c[keep].astype(KIND[k][0]).tobytes()).decode() for k, c in new.items()}, idx=base64.b64encode(F.astype("<u2").tobytes()).decode(), n=len(keep), t=len(F)); print(n, "far" if far else "near", len(F), "tris", len(keep), "corners")
        p["name"] = n; p["dye"] = 1; [p.pop(k, 0) for k in ("sex", "tail")]; json.dump(p, open(f"{CREW}/{n}.json", "w"), separators=(",", ":")); Image.fromarray(pic).save(f"{CREW}/{n}.webp", quality=86, method=6, exact=True, alpha_quality=100); print("  ", *(os.path.getsize(f"{CREW}/{n}.{e}") // 1024 for e in ("json", "webp")), "KB")
