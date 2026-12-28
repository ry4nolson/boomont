# builds web/hands.json + web/p/hand.webp, the arms on the wheel in cockpit.js. one whole makehuman arm, shoulder to fingertips, with the hand curled until it touches the rim. cc0, see CREDITS.md
# python3 -I hands.py <makehuman data> <vrm-avatar-maker> <web dir>
import sys, json, base64
import numpy as np
from PIL import Image, ImageFilter
MH, VM, WEB = sys.argv[1:4]
SEAT = (-.004, -.0025)               # where the rim sits in the hand: how far past the knuckles, how far off the palm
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
    k = B.index(n) if n in F else 0 if n.startswith(("wrist", "metacarpal")) else len(B) - 1 if n.startswith(("lowerarm", "upperarm")) else None
    if k is None: continue
    for i, w in l: W[i, k] += w
keep = W.sum(1) > .5; Q = [q for q in Q if all(keep[a] for a, _ in q)]; W /= np.maximum(W.sum(1, keepdims=True), 1e-9)

# ---------------------------------------------- turn it so x is out from the hub, y is along the rim, z is at the driver
wrist = at("wrist"); mc = [at(f"finger{i}-1") for i in range(2, 6)]
f = norm((mc[1] + mc[2]) / 2 - wrist); s = mc[0] - mc[3]; s = norm(s - f * (s @ f)); n = np.cross(f, s)
if n @ (at("finger3-3", "tail") - at("finger3-1")) < 0: n = -n          # n comes out of the palm
c, d = np.cos(TURN), np.sin(TURN); N2 = np.array([-c, 0, -d]); F2 = np.array([d, 0, -c]); S2 = np.array([0., 1, 0])
R = np.stack([F2, S2, N2], 1) @ np.stack([f, s, n]); Q = [q[::-1] for q in Q] if np.linalg.det(R) < 0 else Q      # out from the hub makes it a right hand. cockpit.js flips it for the left
k = 1 if (rot(N2, .1) @ F2)[1] > 0 else -1; R = rot(N2, k * TILT) @ R; J0 = {b: R @ (at(b) - wrist) for b in ["wrist"] + F}; E = {b: R @ (at(b, "tail") - wrist) for b in F}; P0 = (V - wrist) @ R.T; elbow, shoulder = R @ (at("lowerarm01") - wrist), R @ (at("upperarm01") - wrist)

# ---------------------------------------------- curl
used = np.array(sorted({a for q in Q for a, _ in q})); m = np.full(len(P0), -1); m[used] = range(len(used)); Q = [[(m[a], t) for a, t in q] for q in Q]; P0, W, keep = P0[used], W[used], keep[used]; used = np.arange(len(used)); SKIN = P0, W
def pose(ang, on=slice(None)):
    P0, W = SKIN[0][on], SKIN[1][on]; M = {}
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
td = norm(E["finger1-3"] - J0["finger1-1"]); TH = [flex("finger1-1"), flex("finger1-2"), flex("finger1-3")]
ang = [[0, 0, 0] for _ in range(5)]
# the palm rests on the rim just behind the knuckles
palm = (W[:, 0] > .8) & keep; mid = (J0["finger3-1"] + J0["finger4-1"]) / 2 * .93
near = palm & (abs(((P0 - mid) @ F2)) < .012); depth = (P0[near] @ N2).max(); C = mid + F2 * SEAT[0] + N2 * (depth - mid @ N2 + RIM + SEAT[1]); C = C * [1, 0, 1]
dist = lambda P: np.hypot(P[:, 0] - C[0], P[:, 2] - C[2])
# close every finger so all three parts of it land on the rim. one at a time to the first touch left some of them sticking straight out
def close(i, lo, hi, like):
    on = np.where(W[:, B.index(f"finger{i}-1"):B.index(f"finger{i}-3") + 1].sum(1) > .5)[0]; part = [W[on, B.index(f"finger{i}-{j}")] > .6 for j in (1, 2, 3)]
    def off(q): ang[i - 1] = list(np.radians(q)); P = pose(ang, on); d = dist(P); return [d[m].min() - RIM for m in part] + [min(0, (P[part[1]].mean(0) - C) @ F2 - RIM)]      # how far each part is off the rim, minus is inside it. the last one says if it's going around the near side
    def cost(q): return sum((d / .001) ** 2 * (6 if d < 0 else 1) for d in np.add(off(q), .0006)) + sum(((a - b) / 12) ** 2 for a, b in zip(q, like))
    q = min(((a, b, c) for a in range(lo[0], hi[0] + 1, 12) for b in range(lo[1], hi[1] + 1, 12) for c in range(lo[2], hi[2] + 1, 12)), key=cost)
    for step in (6, 3, 1): q = min(((q[0] + a, q[1] + b, q[2] + c) for a in (-step, 0, step) for b in (-step, 0, step) for c in (-step, 0, step)), key=cost)
    print("finger", i, q, "off the rim, mm", [round(float(d) * 1000, 1) for d in off(q)])
for i in range(2, 6): close(i, (0, 24, 12), (84, 96, 72), (35, 70, 50))
# the thumb: swing the whole thing till the pad of it lies across the front of the rim, bent a little
on = np.where(W[:, 1:4].sum(1) > .5)[0]; tip = W[on, 3] > .6; body = W[on, 2:4].sum(1) > .6
def thumb(t):
    to = np.array([np.sin(t[0]), np.cos(t[0]) * np.cos(t[1]), np.cos(t[0]) * np.sin(t[1])]); TH[0] = np.cross(td, to); ang[0] = [np.arccos(np.clip(td @ to, -1, 1)), np.radians(t[2]), np.radians(t[3])]; P = pose(ang, on); c = P[tip].mean(0) - C
    return (abs(dist(P[tip]).min() - RIM + .0008) / .001) ** 2 + (max(0, RIM - .0015 - dist(P[body]).min()) / .0004) ** 2 + ((c[0] + .009) / .003) ** 2 + (min(0, c[2] - .012) / .002) ** 2 + ((t[2] - 14) / 12) ** 2 + ((t[3] - 18) / 12) ** 2 + (np.degrees(ang[0][0]) / 22) ** 2
t = min(((a, b, 14, 18) for a in np.arange(-1.3, 1.3, .1) for b in np.arange(-2.4, 1.2, .1)), key=thumb)
for step in (.08, .04, .02, .01): t = min(((t[0] + a, t[1] + b, t[2] + c * step * 100, t[3] + d * step * 100) for a in (-step, 0, step) for b in (-step, 0, step) for c in (-1, 0, 1) for d in (-1, 0, 1)), key=thumb)
thumb(t); print("thumb", [round(float(x), 2) for x in t], "off the rim, mm", round(float(dist(pose(ang, on)[tip]).min() - RIM) * 1000, 1))
print([[round(float(np.degrees(a))) for a in q] for q in ang])
P = pose(ang) - C; joint = -C; elbow = elbow - C; shoulder = shoulder - C
print("wrist", joint.round(3), "elbow", elbow.round(3), "shoulder", shoulder.round(3), "lengths", round(float(np.linalg.norm(elbow - joint)), 3), round(float(np.linalg.norm(shoulder - elbow)), 3), "thumb gap", round(float(dist(P[W[:, 1:4].sum(1) > .6] + C).min() - RIM), 4), "deepest", round(float(dist(P[used] + C).min() - RIM), 4))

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

# ---------------------------------------------- how far up the arm every spot is: 0 the wrist, 1 the elbow, 2 the shoulder. cockpit.js bends it by that
d1, d2 = elbow - joint, shoulder - elbow
def up_arm(p): a = (p - joint) @ d1 / (d1 @ d1); b = (p - elbow) @ d2 / (d2 @ d2); return np.where((a < 1) & (b < 0), a, 1 + np.maximum(b, 0))
S = up_arm(P)
# the sleeve gets made from how fat the arm is there: rows going up it, spots going around. 0 around is the way the elbow bends
hinge = norm(np.cross(joint - elbow, elbow - shoulder)); ROWS, AROUND, S0, S1 = 40, 20, .02, 2.12; skin = P[(S > -.05) & (W[:, -1] > .3)]; fat = np.zeros((ROWS, AROUND))
def ring(s): d = norm(d1) * (1 - np.clip((s - .85) / .3, 0, 1)) + norm(d2) * np.clip((s - .85) / .3, 0, 1); d = norm(d); u = norm(np.cross(d, hinge)); return (joint + d1 * s if s < 1 else elbow + d2 * (s - 1)), d, u, np.cross(d, u)
for j in range(ROWS):
    o, d, u, v = ring(S0 + (S1 - S0) * j / (ROWS - 1)); q = skin - o; al = q @ d; a, r = np.arctan2(q @ v, q @ u), np.hypot(q @ u, q @ v)
    for i in range(AROUND):
        da = (a - i / AROUND * 2 * np.pi + np.pi) % (2 * np.pi) - np.pi; w = np.exp(-(al / .018)**2 - (da / .3)**2) * (r < .12); fat[j, i] = (w * r).sum() / w.sum() if w.sum() > 1e-3 else 0
for j in range(ROWS):      # up at the shoulder there's nothing to measure, so keep going with the last good row
    for i in range(AROUND):
        if fat[j, i] < .012: fat[j, i] = fat[j - 1, i]
print("around the wrist, elbow, shoulder in cm", [round(float(fat[k].mean() * 100), 1) for k in (0, 18, 36)], "rest bend", round(float(np.degrees(np.arccos(norm(d1) @ norm(d2))))))

ids, rows, ix = {}, [], []
for q in Q:
    k = [ids.setdefault(c, len(ids)) for c in q]
    for i in range(1, len(k) - 1): ix += [k[0], k[i], k[i + 1]]
for (a, t) in ids: u = uv(t); rows.append([*(P[a] * 5e4), *(NN[a] * 3e4), u[0] * 3e4, u[1] * 3e4, ao[a] * 3e4, S[a] * 1e4])
sl = []
for j in range(ROWS):
    o, d, u, v = ring(S0 + (S1 - S0) * j / (ROWS - 1)); sl += [[*((o + (u * np.cos(t) + v * np.sin(t)) * fat[j, i]) * 5e4)] for i, t in enumerate(np.arange(AROUND) / AROUND * 2 * np.pi)]
rows = np.array(rows).round().clip(-32767, 32767).astype("<i2"); b64 = lambda a: base64.b64encode(a.tobytes()).decode()
def near(ix): d = np.diff(np.array(ix, int), prepend=0); z = d << 1 ^ d >> 31; return np.concatenate([z & 255, z >> 8]).astype("u1")      # how far from the last one, low bytes then high bytes. half the size zipped. cockpit.js puts it back
json.dump(dict(v=b64(rows), i=b64(near(ix)), sleeve=b64(np.array(sl).round().astype("<i2")), rows=ROWS, around=AROUND, s0=S0, s1=S1, **{k: [round(float(x), 5) for x in v] for k, v in dict(wrist=joint, elbow=elbow, shoulder=shoulder, hinge=hinge, palm=N2).items()}), open(f"{WEB}/hands.json", "w"))
print(len(rows), "points", len(ix) // 3, "triangles")
