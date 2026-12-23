# builds web/hands.json + web/p/hand.webp, the hands on the wheel in cockpit.js. a makehuman arm, curled until it touches the rim. cc0, see CREDITS.md
# python3 -I hands.py <makehuman data> <vrm-avatar-maker> <web dir>
import sys, json, base64
import numpy as np
from PIL import Image, ImageFilter
MH, VM, WEB = sys.argv[1:4]
RIM = .0155                        # how fat the wheel is, same number as cockpit.js
TURN, TILT = np.radians(24), np.radians(18)      # how much of the back of the hand you see, and how far the fingers point up
norm = lambda a: a / np.linalg.norm(a)
def rot(ax, t): x, y, z = norm(ax); c, s = np.cos(t), np.sin(t); C = 1 - c; return np.array([[c + x*x*C, x*y*C - z*s, x*z*C + y*s], [y*x*C + z*s, c + y*y*C, y*z*C - x*s], [z*x*C - y*s, z*y*C + x*s, c + z*z*C]])

# ---------------------------------------------- the left arm out of the body
V, T, Q, g = [], [], [], None
for l in open(f"{MH}/3dobjs/base.obj"):
    p = l.split()
    if not p: continue
    if p[0] == "v": V.append([float(x) for x in p[1:4]])
    elif p[0] == "vt": T.append([float(x) for x in p[1:3]])
    elif p[0] == "g": g = p[1]
    elif p[0] == "f" and g == "body": Q.append([tuple(int(y) - 1 for y in q.split("/")[:2]) for q in p[1:]])
V, T = np.array(V), np.array(T)
for l in open(f"{MH}/targets/macrodetails/caucasian-male-young.target"):
    q = l.split()
    if len(q) == 4 and q[0][0] != "#": V[int(q[0])] += [float(x) for x in q[1:]]
SK = json.load(open(f"{MH}/rigs/default.mhskel")); WT = json.load(open(f"{MH}/rigs/default_weights.mhw"))["weights"]
V *= .1                            # decimeters to meters
at = lambda b, e="head": V[SK["joints"][SK["bones"][b + ".L"][e]]].mean(0)
F = [f"finger{i}-{j}" for i in range(1, 6) for j in range(1, 4)]
B = ["hand"] + F + ["arm"]; W = np.zeros((len(V), len(B))); arm = np.zeros(len(V))
for b, l in WT.items():
    n, _, s = b.partition(".")
    if s != "L": continue
    k = B.index(n) if n in F else 0 if n.startswith(("wrist", "metacarpal")) else len(B) - 1 if n.startswith("lowerarm") else None
    if k is None: continue
    for i, w in l: W[i, k] += w
keep = W.sum(1) > .5; Q = [q for q in Q if all(keep[a] for a, _ in q)]; W /= np.maximum(W.sum(1, keepdims=True), 1e-9)

# ---------------------------------------------- turn it so x is out from the hub, y is along the rim, z is at the driver
wrist = at("wrist"); mc = [at(f"finger{i}-1") for i in range(2, 6)]
f = norm((mc[1] + mc[2]) / 2 - wrist); s = mc[0] - mc[3]; s = norm(s - f * (s @ f)); n = np.cross(f, s)
if n @ (at("finger3-3", "tail") - at("finger3-1")) < 0: n = -n          # n comes out of the palm
c, d = np.cos(TURN), np.sin(TURN); N2 = np.array([-c, 0, -d]); F2 = np.array([d, 0, -c]); S2 = np.array([0., 1, 0])
R = np.stack([F2, S2, N2], 1) @ np.stack([f, s, n]); Q = [q[::-1] for q in Q] if np.linalg.det(R) < 0 else Q      # out from the hub makes it a right hand. cockpit.js flips it for the left
k = 1 if (rot(N2, .1) @ F2)[1] > 0 else -1; R = rot(N2, k * TILT) @ R; J0 = {b: R @ (at(b) - wrist) for b in ["wrist"] + F}; E = {b: R @ (at(b, "tail") - wrist) for b in F}; P0 = (V - wrist) @ R.T; elbow = R @ (at("lowerarm01") - wrist)

# ---------------------------------------------- curl
used = np.array(sorted({a for q in Q for a, _ in q})); m = np.full(len(P0), -1); m[used] = range(len(used)); Q = [[(m[a], t) for a, t in q] for q in Q]; P0, W, keep = P0[used], W[used], keep[used]; used = np.arange(len(used))
def pose(ang):
    M = {}
    for i in range(1, 6):
        G = np.eye(3); o = np.zeros(3)
        for j in range(1, 4):
            b = f"finger{i}-{j}"; h = G @ J0[b] + o; d0 = norm(E[b] - J0[b]); L = rot(np.array([0, 1., 0]) + .5 * norm(np.cross(d0, N2)) if i > 1 else TH[j - 1], ang[i - 1][j - 1])
            if j == 1 and i > 1: L = L @ rot(N2, FAN[i - 2])
            G2 = G @ L; o = h - G2 @ J0[b]; G = G2; M[b] = (G, o)
    r = np.zeros_like(P0)
    for k, b in enumerate(B): G, o = M.get(b, (np.eye(3), np.zeros(3))); r += W[:, k:k + 1] * (P0 @ G.T + o)
    return r
climb = lambda i: np.arctan2((E[f'finger{i}-1'] - J0[f'finger{i}-1'])[1], (E[f'finger{i}-1'] - J0[f'finger{i}-1']) @ F2)      # how far a finger points up the rim. close them up so they're near side by side
FAN = [k * (np.radians(a) - climb(i)) for i, a in zip(range(2, 6), (15, 8, 2, -3))]
flex = lambda a: np.cross(norm(E[a] - J0[a]), N2)
td = norm(E["finger1-3"] - J0["finger1-1"]); to = norm(np.array([.55, .45, -.7])); TH = [np.cross(td, to), flex("finger1-2"), flex("finger1-3")]
ang = [[0, 0, 0] for _ in range(5)]
# the palm rests on the rim just behind the knuckles
palm = (W[:, 0] > .8) & keep; mid = (J0["finger3-1"] + J0["finger4-1"]) / 2 * .93
near = palm & (abs(((P0 - mid) @ F2)) < .012); depth = (P0[near] @ N2).max(); C = mid + F2 * .011 + N2 * (depth - mid @ N2 + RIM - .003); C = C * [1, 0, 1]
dist = lambda P: np.hypot(P[:, 0] - C[0], P[:, 2] - C[2])
# close each joint until the skin gets to the rim, or the joint runs out
for i in range(2, 6):
    for j, lim in enumerate((78, 100, 62)):
        w = W[:, B.index(f"finger{i}-{j + 1}")] > .6
        for a in range(0, lim + 1, 2):
            ang[i - 1][j] = np.radians(a)
            if dist(pose(ang)[w]).min() < RIM - .0015: ang[i - 1][j] = np.radians(max(0, a - 2)); break
for q in ang[1:]: q[2] = max(q[2], q[1] * .3)      # nobody's fingertip stays straight in a fist
full = np.degrees(np.arccos(td @ to))      # the thumb lies down along the rim on your side of it
for j, lim in enumerate((full, 12, 26)):
    w = W[:, 1 + j:4].sum(1) > .6
    for a in np.arange(0, lim + 1, 2):
        ang[0][j] = np.radians(a)
        if dist(pose(ang)[w]).min() < RIM - .001: ang[0][j] = np.radians(max(0, a - 2)); break
print([[round(float(np.degrees(a))) for a in q] for q in ang])
P = pose(ang) - C; joint = -C; elbow = elbow - C
print("wrist", joint.round(3), "elbow", elbow.round(3), "thumb gap", round(float(dist(P[W[:, 1:4].sum(1) > .6] + C).min() - RIM), 4), "deepest", round(float(dist(P[used] + C).min() - RIM), 4))

# ---------------------------------------------- normals, and how closed in every spot is
tri = np.array([[q[0][0], q[i][0], q[i + 1][0]] for q in Q for i in range(1, len(q) - 1)]); fn = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]); NN = np.zeros_like(P)
for k in range(3): np.add.at(NN, tri[:, k], fn)
NN /= np.maximum(np.linalg.norm(NN, axis=1, keepdims=True), 1e-12)
rng = np.random.default_rng(4); D = rng.normal(size=(int(sys.argv[4]) if len(sys.argv) > 4 else 64, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); A, e1, e2 = P[tri[:, 0]], P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]; ao = np.ones(len(P)); hit = np.zeros(len(P)); tot = np.zeros(len(P))
for d in D:
    pv = np.cross(d, e2); det = (e1 * pv).sum(1); inv = 1 / np.where(abs(det) < 1e-14, 1e-14, det); o = P[used] + NN[used] * .0012; cs = NN[used] @ d; ok = cs > 0
    tv = o[:, None] - A[None]; u = (tv * pv).sum(2) * inv; qv = np.cross(tv, e1); v = (qv @ d) * inv; t = (qv * e2).sum(2) * inv; h = ((u > 0) & (v > 0) & (u + v < 1) & (t > 0) & (t < .035)).any(1)
    a = d[0]**2 + d[2]**2; b = o[:, 0] * d[0] + o[:, 2] * d[2]; q = o[:, 0]**2 + o[:, 2]**2 - RIM**2; ds = b * b - a * q; h |= (ds > 0) & (-b - np.sqrt(np.maximum(ds, 0)) > 0) & (-b < .035 * a)
    hit[used] += np.where(ok, cs * h, 0); tot[used] += np.where(ok, cs, 0)
ao = 1 - hit / np.maximum(tot, 1e-6)

# ---------------------------------------------- the skin picture: hand on top, forearm under it, with the average color taken out so any skin color can go on
HX, HY, AX, AY = (.566, .770), (.796, .996), (.635, .765), (.115, .240); im = Image.open(f"{VM}/web/assets/textures/skin_middleage_caucasian_male.jpg").convert("RGB"); w, h = im.size; cut = lambda x, y, s: np.asarray(im.crop((int(x[0] * w), int(y[0] * h), int(x[1] * w), int(y[1] * h))).resize(s, 3)).astype(float) / 255
a, b = cut(HX, HY, (512, 384)) ** 2.2, cut(AX, AY, (512, 128)) ** 2.2
def flat(a, m): return a / m * .5
uvs = np.array([(T[t][0], 1 - T[t][1]) for q in Q for _, t in q]); hs = uvs[uvs[:, 1] > .5]; px = ((hs - [HX[0], HY[0]]) / [HX[1] - HX[0], HY[1] - HY[0]] * [511, 383]).astype(int); mh = a[px[:, 1], px[:, 0]].mean(0)
out = np.concatenate([flat(a, mh), flat(b, b.reshape(-1, 3).mean(0))]); Image.fromarray((np.clip(out, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save(f"{WEB}/p/hand.webp", quality=88)
def uv(t):
    x, y = T[t][0], 1 - T[t][1]
    return ((x - HX[0]) / (HX[1] - HX[0]), (y - HY[0]) / (HY[1] - HY[0]) * .75) if y > .5 else ((x - AX[0]) / (AX[1] - AX[0]), .75 + (y - AY[0]) / (AY[1] - AY[0]) * .25)

ids, rows, ix = {}, [], []
for q in Q:
    k = [ids.setdefault(c, len(ids)) for c in q]
    for i in range(1, len(k) - 1): ix += [k[0], k[i], k[i + 1]]
for (a, t) in ids: u = uv(t); rows.append([*(P[a] * 1e5), *(NN[a] * 3e4), u[0] * 3e4, u[1] * 3e4, ao[a] * 3e4, W[a, -1] * 3e4])
rows = np.array(rows).round().clip(-32767, 32767).astype("<i2"); b64 = lambda a: base64.b64encode(a.tobytes()).decode()
json.dump(dict(v=b64(rows), i=b64(np.array(ix, "<u2")), wrist=[round(float(x), 5) for x in joint], elbow=[round(float(x), 5) for x in elbow]), open(f"{WEB}/hands.json", "w"))
print(len(rows), "points", len(ix) // 3, "triangles")
