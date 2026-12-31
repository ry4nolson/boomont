# builds web/people.bin + web/p/people-*.webp out of makehuman bodies and clothes and quaternius animations. all cc0, see CREDITS.md
# python3 -I bake.py <makehuman data> <wardrobe> <vrm-avatar-maker> <AnimationLibrary gltf> <scratch dir> <web dir>
import sys, os, re, json, glob, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from cast import CAST
import light
MH, WD, VM, ANIM, TMP, WEB = sys.argv[1:7]; ONLY = sys.argv[7:]
os.makedirs(TMP, exist_ok=True)
lin = lambda s: np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4)
srgb = lambda l: np.where(l <= .0031308, l * 12.92, 1.055 * np.clip(l, 0, None) ** (1 / 2.4) - .055)

# ------------------------------------------------------------------ files
def obj(path, group=None):
    v, vt, f, ft, on = [], [], [], [], group is None
    for l in open(path):
        p = l.split()
        if not p: continue
        if p[0] == "v": v.append([float(x) for x in p[1:4]])
        elif p[0] == "vt": vt.append([float(x) for x in p[1:3]])
        elif p[0] == "g" and group: on = p[1] == group
        elif p[0] == "f" and on:
            c = [q.split("/") for q in p[1:]]; a = [int(q[0]) - 1 for q in c]; b = [int(q[1]) - 1 if len(q) > 1 and q[1] else 0 for q in c]
            for i in range(1, len(a) - 1): f.append([a[0], a[i], a[i + 1]]); ft.append([b[0], b[i], b[i + 1]])
    return np.array(v), np.array(vt or [[0, 0]]), np.array(f), np.array(ft)
def target(name):
    p = f"{MH}/targets/{name}.target"; d = np.zeros((len(BV), 3))
    for l in open(p):
        q = l.split()
        if len(q) == 4 and q[0][0] != "#": d[int(q[0])] = [float(x) for x in q[1:]]
    return d
def mhclo(path):
    r = dict(scale={}, delete=set(), refs=[], z=0); mode = None
    for l in open(path):
        q = l.split()
        if not q or q[0][0] == "#": continue
        if q[0] in ("x_scale", "y_scale", "z_scale"): r["scale"][q[0][0]] = (int(q[1]), int(q[2]), float(q[3])); mode = None
        elif q[0] == "z_depth": r["z"] = int(q[1])
        elif q[0] == "verts": mode = "v"
        elif q[0] == "delete_verts": mode = "d"
        elif mode == "v" and re.match(r"^\d+$", q[0]):
            r["refs"].append([int(q[0]), 0, 0, 1, 0, 0, 0, 0, 0] if len(q) == 1 else [int(x) for x in q[:3]] + [float(x) for x in q[3:9]] + [0.] * (9 - len(q)))
        elif mode == "d":
            t = l.replace("-", " - ").split(); i = 0
            while i < len(t):
                if i + 2 < len(t) and t[i + 1] == "-": r["delete"].update(range(int(t[i]), int(t[i + 2]) + 1)); i += 3
                else: r["delete"].add(int(t[i])); i += 1
    r["refs"] = np.array(r["refs"], float); return r
BV, BT, BF, BFT = obj(f"{MH}/3dobjs/base.obj", "body")

# ------------------------------------------------------------------ bones. makehuman has 163, the game gets 24
BONES = ["hips", "spine1", "spine2", "spine3", "neck", "head"] + [b + s for s in "LR" for b in ["shoulder", "upper", "fore", "hand", "fingers"]] + [b + s for s in "LR" for b in ["thigh", "shin", "foot", "toe"]]
PAR = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 9, 3, 11, 12, 13, 14, 0, 16, 17, 18, 0, 20, 21, 22]
HEAD = dict(hips="root", spine1="spine05", spine2="spine03", spine3="spine02", neck="neck01", head="head", shoulder="clavicle", upper="upperarm01", fore="lowerarm01", hand="wrist", fingers="finger3-1", thigh="upperleg01", shin="lowerleg01", foot="foot", toe="toe2-1")
SRC = dict(hips="DEF-hips", spine1="DEF-spine.001", spine2="DEF-spine.002", spine3="DEF-spine.003", neck="DEF-neck", head="DEF-head", shoulder="DEF-shoulder", upper="DEF-upper_arm", fore="DEF-forearm", hand="DEF-hand", fingers="DEF-f_middle.01", thigh="DEF-thigh", shin="DEF-shin", foot="DEF-foot", toe="DEF-toe")
side = lambda b: (b[:-1], "." + b[-1]) if b[-1] in "LR" else (b, "")
SK = json.load(open(f"{MH}/rigs/default.mhskel")); WT = json.load(open(f"{MH}/rigs/default_weights.mhw"))["weights"]
def mine(b):
    n, _, s = b.partition("."); s = s[:1]; i = lambda x: BONES.index(x + s if x + s in BONES else x)
    if b in ("root",) or n == "pelvis": return 0
    for k, t in (("spine05", "spine1"), ("spine04", "spine1"), ("spine03", "spine2"), ("spine0", "spine3"), ("breast", "spine3"), ("neck", "neck"), ("clavicle", "shoulder"), ("shoulder", "shoulder"), ("upperarm", "upper"), ("lowerarm", "fore"), ("wrist", "hand"), ("metacarpal", "hand"), ("finger1", "hand"), ("finger", "fingers"), ("upperleg", "thigh"), ("lowerleg", "shin"), ("foot", "foot"), ("toe", "toe")):
        if n.startswith(k): return i(t)
    return 5
BW = np.zeros((len(BV), 24))
for b, l in WT.items():
    for i, w in l: BW[i, mine(b)] += w
BW /= np.maximum(BW.sum(1, keepdims=True), 1e-9)
def joints(V):
    r = []
    for b in BONES: n, s = side(b); r.append(V[SK["joints"][SK["bones"][HEAD[n] + s]["head"]]].mean(0))
    return np.array(r)

# ------------------------------------------------------------------ the moves
def qmul(a, b): x, y, z, w = np.moveaxis(a, -1, 0); X, Y, Z, W = np.moveaxis(b, -1, 0); return np.stack([w * X + x * W + y * Z - z * Y, w * Y - x * Z + y * W + z * X, w * Z + x * Y - y * X + z * W, w * W - x * X - y * Y - z * Z], -1)
qinv = lambda q: q * np.array([-1, -1, -1, 1])
def qrot(q, v): u = q[..., :3]; t = 2 * np.cross(u, v); return v + q[..., 3:] * t + np.cross(u, t)
def between(a, b): a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); q = np.append(np.cross(a, b), 1 + a @ b); return q / np.linalg.norm(q)
G = json.load(open(ANIM)); GB = open(os.path.join(os.path.dirname(ANIM), G["buffers"][0]["uri"]), "rb").read()
def acc(i):
    a = G["accessors"][i]; b = G["bufferViews"][a["bufferView"]]; n = {"SCALAR": 1, "VEC3": 3, "VEC4": 4, "MAT4": 16}[a["type"]]
    assert a["componentType"] == 5126 and "byteStride" not in b; return np.frombuffer(GB, "<f4", a["count"] * n, b.get("byteOffset", 0) + a.get("byteOffset", 0)).reshape(-1, n).astype(float)
N = G["nodes"]; par = {c: i for i, n in enumerate(N) for c in n.get("children", [])}; ID = {n.get("name"): i for i, n in enumerate(N)}
def world(local):
    memo = {}
    def go(i):
        if i not in memo:
            t, r, s = local(i); p = par.get(i)
            if p is None: memo[i] = (t, r, s)
            else: P, R, S = go(p); memo[i] = (P + qrot(R, t * S), qmul(R, r), S * s)
        return memo[i]
    return go
rest = lambda i: (np.array(N[i].get("translation", [0, 0, 0]), float), np.array(N[i].get("rotation", [0, 0, 0, 1]), float), np.array(N[i].get("scale", [1, 1, 1]), float))
ids = [ID[SRC[side(b)[0]] + side(b)[1]] for b in BONES]; W0 = world(rest)
# the bind pose is what the mesh was skinned in, so read it from there
skin = G["skins"][0]; ib = acc(skin["inverseBindMatrices"]).reshape(-1, 4, 4).transpose(0, 2, 1); bind = {j: np.linalg.inv(m) for j, m in zip(skin["joints"], ib)}
def mq(m):
    m = m[:3, :3] / np.linalg.norm(m[:3, :3], axis=0); w = np.sqrt(max(0, 1 + m[0, 0] + m[1, 1] + m[2, 2])) / 2
    if w > .01: q = np.array([(m[2, 1] - m[1, 2]) / 4 / w, (m[0, 2] - m[2, 0]) / 4 / w, (m[1, 0] - m[0, 1]) / 4 / w, w])
    else:
        i = np.argmax(np.diag(m)); j, k = (i + 1) % 3, (i + 2) % 3; s = np.sqrt(max(1e-9, 1 + m[i, i] - m[j, j] - m[k, k])) * 2; q = np.zeros(4); q[i] = s / 4; q[j] = (m[j, i] + m[i, j]) / s; q[k] = (m[k, i] + m[i, k]) / s; q[3] = (m[k, j] - m[j, k]) / s
    return q / np.linalg.norm(q)
RP = np.array([bind[i][:3, 3] for i in ids]); RQ = np.array([mq(bind[i]) for i in ids])
CLIPS = dict(idle="Idle_Loop", talk="Idle_Talking_Loop", walk="Walk_Loop", stroll="Walk_Formal_Loop", jog="Jog_Fwd_Loop", sprint="Sprint_Loop", sit="Sitting_Idle_Loop", sittalk="Sitting_Talking_Loop", drive="Driving_Loop", push="Push_Loop", aim="Pistol_Aim_Neutral", shoot="Pistol_Shoot", hold="Pistol_Idle_Loop", punch="Punch_Cross", jab="Punch_Jab", hit="Hit_Chest", die="Death01", dance="Dance_Loop", fix="Fixing_Kneeling", use="Interact")
def clip(name):
    a = next(x for x in G["animations"] if x["name"] == name); ch = {}
    for c in a["channels"]: s = a["samplers"][c["sampler"]]; ch[(c["target"]["node"], c["target"]["path"])] = (acc(s["input"])[:, 0], acc(s["output"]), s.get("interpolation"))
    dur = max(k[0][-1] for k in ch.values()); n = max(2, round(dur * 20) + 1); Q, H = [], []
    for t in np.linspace(0, dur, n):
        def local(i):
            r = list(rest(i))
            for j, p in enumerate(("translation", "rotation", "scale")):
                if (i, p) in ch:
                    T, O, m = ch[(i, p)]; k = int(np.clip(np.searchsorted(T, t) - 1, 0, max(0, len(T) - 2))); 
                    if len(T) < 2: r[j] = O[0]; continue
                    u = np.clip((t - T[k]) / (T[k + 1] - T[k]), 0, 1); u = 0 if m == "STEP" else u; x, y = O[k], O[k + 1]
                    if p == "rotation" and x @ y < 0: y = -y
                    r[j] = x + (y - x) * u
                    if p == "rotation": r[j] = r[j] / np.linalg.norm(r[j])
            return r
        w = world(local); Q.append([qmul(w(i)[1], qinv(q)) for i, q in zip(ids, RQ)]); H.append(w(ids[0])[0] - RP[0])
    return dur, np.array(Q), np.array(H)
MOVES = {k: clip(v) for k, v in CLIPS.items()}
print("rest pose arm", (RP[7] - RP[6]).round(2), (RP[8] - RP[7]).round(2), "hips", RP[0].round(3), {k: (round(v[0], 2), len(v[1])) for k, v in MOVES.items()})
HIPS = RP[0][1]
def palm(w, i, l): n = np.cross(i - w, l - w); return n / np.linalg.norm(n)
def align(J, V):
    A = np.tile([0., 0, 0, 1], (24, 1))
    for s in (6, 11):
        for b in (s + 1, s + 2, s + 3):
            p = A[b - 1] if b > s + 1 else np.array([0., 0, 0, 1]); A[b] = qmul(between(qrot(p, J[b + 1] - J[b]), RP[b + 1] - RP[b]), p)
        t = "." + BONES[s][-1]; at = lambda n: V[SK["joints"][SK["bones"][n + t]["head"]]].mean(0); bp = lambda n: bind[ID[n + t]][:3, 3]
        ax = RP[s + 4] - RP[s + 3]; ax = ax / np.linalg.norm(ax); a = qrot(A[s + 3], palm(at("wrist"), at("finger2-1"), at("finger5-1"))); b_ = palm(bp("DEF-hand"), bp("DEF-f_index.01"), bp("DEF-f_pinky.01")); a -= ax * (a @ ax); b_ = b_ - ax * (b_ @ ax); th = np.arctan2(np.cross(a, b_) @ ax, a @ b_)
        tw = lambda f: np.append(ax * np.sin(th * f / 2), np.cos(th * f / 2)); A[s + 2] = qmul(tw(.5), A[s + 2]); A[s + 3] = qmul(tw(1), A[s + 3]); A[s + 4] = A[s + 3]
    for s in (16, 20):
        for b in (s, s + 1): p = A[b - 1] if b > s else np.array([0., 0, 0, 1]); A[b] = qmul(between(qrot(p, J[b + 1] - J[b]), RP[b + 1] - RP[b]), p)
    return A
def solve(J, A, q):          # world rotation and place of every bone
    R = qmul(q, A); P = np.zeros((24, 3))
    for b in range(24): P[b] = J[b] if PAR[b] < 0 else P[PAR[b]] + qrot(R[PAR[b]], J[b] - J[PAR[b]])
    return R, P

# ------------------------------------------------------------------ pictures
AT = 1024
SLOT = dict(top=(0, 0, 512, 512), bottom=(512, 0, 512, 512), skin=(0, 512, 384, 512), head=(384, 512, 352, 512), hair=(736, 512, 288, 256), shoes=(736, 768, 192, 192), eye=(928, 768, 96, 96), beard=(928, 864, 96, 96), flat=(736, 960, 288, 64))
CLAD0 = dict(SLOT); BARE = dict(SLOT, top=(0, 0, 512, 512), head=(512, 0, 512, 512), skin=(0, 512, 736, 512))      # that much skin needs the room
HB = (.63, .17, 1., .86)       # where the head sits on the skin picture
def tex(folder, item):
    d = f"{WD}/{folder}/{item}/"; pick = lambda k: next(iter(glob.glob(d + f"*{k}*.webp")), None)
    p = f"{VM}/assets/plain/{item}.png"; f = p if os.path.exists(p) else pick("diffuse")
    if not f:
        f = next((x for x in sorted(glob.glob(d + "*.webp")) if not re.search("normal|_nm|norm|_ao|spec|bump|rough|disp|nrm|nmap|_n\\.", x.lower())), None)
    im = Image.open(f).convert("RGBA").resize((1024, 1024), Image.LANCZOS) if f else Image.new("RGBA", (1024, 1024), "#b8b8b8")
    a = np.asarray(im).astype(np.float32) / 255; n = pick("normal"); o = pick("_ao")
    if o: a[..., :3] *= (.35 + .65 * np.asarray(Image.open(o).convert("L").resize((1024, 1024))).astype(np.float32) / 255)[..., None]
    if n:      # the folds get drawn into the color, that's cheaper than a second picture for everybody
        m = np.asarray(Image.open(n).convert("RGB").resize((1024, 1024), Image.LANCZOS)).astype(np.float32) / 127.5 - 1; g = np.asarray(Image.fromarray(((m[..., 1] * .5 + .5) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1))).astype(np.float32) / 127.5 - 1
        a[..., :3] *= np.clip(1 + g * .38 - (1 - np.clip(m[..., 2], 0, 1)) * .5, .45, 1.35)[..., None]
    return np.clip(a, 0, 1)
def raster(img, uv, val, fn):      # walk triangles in picture space, fn(pixels, interpolated values) paints
    h, w = img.shape[:2]; P = np.stack([uv[..., 0] * w, (1 - uv[..., 1]) * h], -1)
    for t in range(len(P)):
        a, b, c = P[t]; x0, y0 = np.floor(P[t].min(0) - 1).astype(int); x1, y1 = np.ceil(P[t].max(0) + 1).astype(int); x0, y0 = max(0, x0), max(0, y0); x1, y1 = min(w, x1), min(h, y1)
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if x1 <= x0 or y1 <= y0 or abs(d) < 1e-6: continue
        X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); u = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; v = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d
        e = 1.2 / np.sqrt(abs(d)); m = (u > -e) & (v > -e) & (u + v < 1 + e)
        if m.any(): fn(img, (Y[m].astype(int), X[m].astype(int)), val[t][0] * (1 - u[m] - v[m])[:, None] + val[t][1] * u[m][:, None] + val[t][2] * v[m][:, None], t)
def gray(a, mask):                 # clothes that get a color per person: keep the weave and folds, drop the color
    l = lin(a[..., :3]) @ np.array([.3, .55, .15]); m = l[mask].mean() if mask.any() else .3; g = np.clip(.5 * (l / max(m, .02)) ** .85, 0, 1); a[mask, :3] = srgb(g[mask])[:, None]

# which part of a one piece outfit is pants: (faces' middle on the picture, y down) -> group
def group(item, c, ft, tall):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
    n = ft.max() + 1; e = np.concatenate([ft[:, [0, 1]], ft[:, [1, 2]]]); _, lab = cc(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False); lab = lab[ft[:, 0]]; m = np.array([np.bincount(lab, q) for q in (c[:, 0], c[:, 1], tall)]) / np.maximum(np.bincount(lab), 1); c = m.T[lab]      # judge whole pieces of cloth, not single faces
    x, y = c[:, 0], c[:, 1]; S, P = np.ones(len(c), int), np.full(len(c), 2)
    if item in ("male_casualsuit04", "male_casualsuit02", "male_casualsuit06", "female_casualsuit01", "female_casualsuit02", "female_sportsuit01"): return np.where((y > .5) & (x < .745), 2, 1)
    if item == "male_casualsuit03": return np.where(c[:, 2] < 0, 2, 1)
    if item == "male_worksuit01": return np.where((y < .42) & (x > .28) & (x < .74), 1, 0)
    if item in ("toigo_wool_pants", "crude_leggings"): return P
    if item in ("namuhekam_male_polo_shirt", "bth_shirtwhite", "toigo_basic_tucked_t-shirt", "toigo_fisherman_sweater", "shift_dress", "crude_female_tshirt", "camisole_dress_with_full_skirt", "kneelength_halter_dress"): return S
    return S * 0

# the band's logo: roots, spikes, and maybe a letter in there somewhere
def logo():
    im = Image.new("L", (512, 512)); d = ImageDraw.Draw(im); R = np.random.default_rng(409)
    def root(x, y, a, l, w):
        while l > 0 and w > .6:
            x1, y1 = x + np.cos(a) * 9, y + np.sin(a) * 9; d.line([x, y, x1, y1], 255, max(1, round(w))); x, y = x1, y1; a += R.normal(0, .22); w *= .92; l -= 9
            if R.random() < .16: root(x, y, a + R.choice([-.9, .9]), l * .6, w * .7)
    for i in range(7):
        x = 82 + i * 58; h = 62 + abs(i - 3) * 26
        for s in (-1, 1): d.polygon([(x - 13, 220), (x + 13, 220), (x + (i - 3) * 9, 220 + s * h * 1.25)], 255); root(x + (i - 3) * 5, 220 + s * h * .6, s * np.pi / 2 - s * (i - 3) * .16, 120, 7)
        d.ellipse([x - 17, 196, x + 17, 244], 0 if i in (1, 2, 4) else 255, 255, 7)
    d.polygon([(20, 226), (256, 208), (492, 226), (256, 234)], 255)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(1.2)).resize((256, 256), Image.LANCZOS)).astype(np.float32) / 255
LOGO = logo()

# a bikini, as a number for every spot on them: over 0 is cloth. in tenths of a meter, y up, z ahead
def bikini(J, peak):
    j = lambda b: J[BONES.index(b)]; crotch = j("thighL")[1]; hip = j("hips")[1]; arm = j("upperL"); bx, by = peak; mid = j("spine2")[2]
    waist = hip + .25
    def F(p):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2] - mid; zh = p[:, 2] - j("hips")[2]; front = 1 / (1 + np.exp(-z / .12)); out = abs(arm[0])
        cup = np.minimum(np.minimum(.92 - np.sqrt((x - bx * .76) ** 2 + ((y - by + .05) * np.where(y > by, 1.12, 1)) ** 2), y - by + .78), z + .05)      # over each side
        band = np.minimum(.17 - np.abs(y - (by - .62) - (1 - front) * .22), out * 1.15 - x)
        strap = np.minimum(np.minimum(.13 - np.abs(x - bx * .74 - .16 * np.clip((y - by) / 1.6, 0, 1)), y - by + np.where(z > 0, .1, .45)), y - by + .6)
        top = np.maximum(np.maximum(cup, band), strap)
        low = crotch - .75; fb = 1 / (1 + np.exp(-zh / .1)); leg = fb * (low + np.clip(x - .4, 0, 9) * 1.05) + (1 - fb) * (low - .1 + np.clip(x - .7, 0, 9) * .95); bot = np.minimum(waist + .32 * (1 - fb) - .16 * np.clip(1 - x / 1.2, 0, 1) * front - y, np.minimum(y + np.log(np.exp(-leg * 6) + np.exp((.5 - waist) * 6)) / 6, y - low + .6))
        return np.where((y < arm[1] + .4) | (x > .58) & (y < arm[1] + 1.7), top, -9), bot
    return F

def build(k, c):
    SLOT.update(BARE if c.get("swim") else CLAD0)
    num = k; race, sex, age, mu, wt, ht = c["body"]; V = BV.copy(); o = (max(0, age - .5) * 2) if age > .5 else 0      # .25 is a young adult, 1 is old
    mix = lambda x: [(n, w) for n, w in (("min", max(0, -x)), ("average", 1 - abs(x)), ("max", max(0, x))) if w > 0]
    for a, w in (("young", 1 - o), ("old", o)):
        if w <= 0: continue
        V += target(f"macrodetails/{race}-{sex}-{a}") * w
        for m, mw in mix(mu):
            for q, qw in mix(wt):
                V += target(f"macrodetails/universal-{sex}-{a}-{m}muscle-{q}weight") * w * mw * qw
                if ht: V += target(f"macrodetails/height/{sex}-{a}-{m}muscle-{q}weight-{'max' if ht > 0 else 'min'}height") * w * mw * qw * abs(ht) * .4
    for t, w in c.get("shape", {}).items():      # bellies, chins, noses. a name with l- in it does both sides
        for n in ([t, t.replace("/l-", "/r-")] if "/l-" in t else [t]): V += target(n) * w
    parts, gone, atlas = [], set(), np.zeros((AT, AT, 4), np.float32)
    def put(slot, a):
        x, y, w, h = SLOT[slot]; im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS); atlas[y:y + h, x:x + w] = np.asarray(im).astype(np.float32) / 255
    def fit(m):
        r = m["refs"]; i = r[:, :3].astype(int); s = [abs(V[m["scale"][a][0]][n] - V[m["scale"][a][1]][n]) / m["scale"][a][2] if a in m["scale"] else 1 for n, a in enumerate("xyz")]
        p = (V[i] * r[:, 3:6, None]).sum(1) + r[:, 6:9] * s; w = (BW[i] * np.clip(r[:, 3:6, None], 0, None)).sum(1); return p, w / np.maximum(w.sum(1, keepdims=True), 1e-9)
    def norms(p, f): n = np.zeros_like(p); fn = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); [np.add.at(n, f[:, j], fn) for j in range(3)]; return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    def add(p, w, vt, f, ft, slot, grp, tris, uvbox=None):
        x, y, sw, sh = SLOT[slot]; b = uvbox or (0, 0, 1, 1); q = 1.5; uv = vt.copy(); uv[:, 1] = 1 - uv[:, 1]; uv = (uv - b[:2]) / (np.array(b[2:]) - b[:2]); uv = np.clip(uv, 0, 1); uv = (np.array([x + q, y + q]) + uv * [sw - 2 * q, sh - 2 * q]) / AT
        parts.append(dict(p=p * .1, n=norms(p, f), w=w, uv=uv, f=f, ft=ft, g=grp, tris=tris, slot=slot))
    def load(folder, item): b = next(iter(glob.glob(f"{WD}/{folder}/{item}/*.mhclo"))); m = mhclo(b); return m, *obj(glob.glob(f"{WD}/{folder}/{item}/*.obj")[0])
    where = lambda item: next(f for f in ("outfit", "top", "bottom", "dress") if os.path.isdir(f"{WD}/{f}/{item}"))
    # clothes
    CL = []; J0 = joints(V); floor = V[BF].reshape(-1, 3)[:, 1].min()
    for n, item in enumerate(c["wear"]):
        m, _, vt, f, ft = load(where(item), item); p, w = fit(m); gone |= m["delete"]; a = tex(where(item), item); a[..., 3] = 1; mid = vt[ft].mean(1); mid[:, 1] = 1 - mid[:, 1]; g = group(item, mid, ft, p[f][:, :, 1].mean(1) - J0[0][1])
        if c.get("short") and (g == 2).any():      # shorts are pants cut off at the knee, let out a little
            cut = J0[BONES.index("shinL")][1] + c["short"]; leg = np.zeros(len(p), bool); leg[f[g == 2].ravel()] = True; keep = ~((p[f][:, :, 1] < cut).all(1) & (g == 2)); f, ft, g = f[keep], ft[keep], g[keep]; top_ = J0[BONES.index("thighL")][1]; out_ = norms(p, f) * [1, 0, 1]; k_ = np.clip((top_ - p[:, 1]) / (top_ - cut), 0, 1); p = np.where(leg[:, None], p + out_ * (k_ * c.get("flare", .2))[:, None], p); p[:, 1] = np.where(leg, np.maximum(p[:, 1], cut), p[:, 1]); gone = {i for i in gone if i >= len(V) or V[i, 1] > cut + .5}
        for gi in (1, 2):
            if (g == gi).any(): mk = np.zeros((1024, 1024), bool); raster(mk, vt[ft[g == gi]], np.zeros((int((g == gi).sum()), 3, 1)), lambda im, px, _, t: im.__setitem__(px, True)); gray(a, mk)
        look = c.get("paint") if c.get("paint") != "goth" or n == 0 else None
        if look:
            nr = norms(p, f); vals = np.concatenate([p[f], nr[f]], -1); Y = lambda b: J0[BONES.index(b)][1]; wai, che = Y("spine1"), Y("upperL"); tor = w[f].mean(1)[:, [1, 2, 3, 0]].sum(1) > .55
            seen = np.zeros((1024, 1024), bool)
            def ink(im, px, q, t):
                new = ~seen[px]; seen[px] = True; px = (px[0][new], px[1][new]); q = q[new]
                if not len(q): return
                y = q[:, 1]; X = q[:, 0]; fr = q[:, 5]; col = im[px][:, :3].copy()
                if look == "hivis" and g[t] == 1:      # a vest over a t-shirt. the armholes and the neck are drawn on
                    z_ = q[:, 2]; arm = abs(J0[BONES.index("upperL")][0]); vest = (abs(X) < arm * .8 + arm * .4 * np.clip((che - .5 - y) / 1.1, 0, 1)) & ((fr < 0) | (abs(X) > (y - (che - 1.9)) * .36)) ; dark_ = srgb(lin(col) * np.array([.16, .2, .3])); col = srgb(lin(col) * 2 * np.array([.95, .22, .02])); band = (abs(y - (wai + .55)) < .28) | (abs(y - (wai + 1.75)) < .28) | ((abs(abs(X) - .95) < .24) & (y > wai + .55)); col[band] = [.86, .87, .8]; col[~vest] = dark_[~vest]
                if look == "cop" and g[t] == 1: col = srgb(lin(col) * 2 * np.array([.021, .032, .066]))
                if look in ("cop", "swat") and tor[t]: band = abs(y - (wai - .15)) < .32; col[band] = [.05, .05, .055]; bk = band & (abs(X) < .3) & (fr > .5); col[bk] = [.6, .55, .4]
                if look == "cop" and g[t] == 1 and tor[t]:
                    bd = (fr > .3) & (((X - .75) / .2) ** 2 + ((y - (che - 1.0)) / .26) ** 2 < 1); col[bd] = [.95, .8, .4]; tp = (fr > .3) & (abs(X + .75) < .28) & (abs(y - (che - .85)) < .07); col[tp] = [.95, .8, .4]
                    pk = (fr > .3) & (abs(abs(X) - .75) < .34) & (abs(y - (che - 1.45)) < .3) & (abs(y - (che - 1.45)) > .25); col[pk] *= .55; pl = (fr > .4) & (abs(X) < .06); col[pl] *= .6
                if look == "goth" and g[t] == 1:      # a band shirt. nobody can read the name, that's how you know they're good
                    col = srgb(lin(col) * 2 * np.array([.012, .012, .014])); u_, v_ = (X / 1.0 + 1) / 2, (che - .55 - y) / 2.0; on = (fr > .25) & (u_ > 0) & (u_ < 1) & (v_ > 0) & (v_ < 1); k_ = np.zeros(len(X)); k_[on] = LOGO[(v_[on] * 255).astype(int), (u_[on] * 255).astype(int)]; col = col * (1 - k_[:, None]) + np.array([.8, .79, .76]) * k_[:, None]
                im[px[0], px[1], :3] = col
            raster(a, vt[ft], vals, ink)
            if look in ("hivis", "cop") and n == 0: a[~seen, :3] = [.13, .17, .26] if look == "cop" else [.32, .35, .43]
            if look == "goth": a[~seen, :3] = [.03, .03, .035]
            if look in ("hivis", "cop", "goth"): g = np.where(g == 1, 0, g)
        if c.get("fade") and n == c["fade"][0]: a[..., :3] = a[..., :3] * (1 - c["fade"][1]) + np.array(c["fade"][2]) * c["fade"][1]      # a loud print, washed a few hundred times
        if n == 1 and not c.get("tuck"):      # the shirt hangs over the waistband, so the waistband gets out of the way
            q = CL[0][0]; hem = np.percentile(q[(abs(q[:, 0]) < abs(J0[BONES.index("upperL")][0]) * .7), 1], 2); p = p - norms(p, f) * (.32 * np.clip((p[:, 1] - hem - .05) / .35, 0, 1))[:, None]
            from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
            e_ = np.concatenate([f[:, [0, 1]], f[:, [1, 2]]]); _, lab = cc(coo_matrix((np.ones(len(e_)), (e_[:, 0], e_[:, 1])), (len(p), len(p))), False); keep = (p[f][:, :, 1].min(1) < hem + .35) & ((np.bincount(lab[f[:, 0]], minlength=len(p))[lab[f[:, 0]]] > 300) | (p[f][:, :, 1].min(1) < hem - 1.2)); f, ft, g = f[keep], ft[keep], g[keep]      # what's all the way under there is gone, and so's the button
        put("top" if n == 0 else "bottom", a); p = p + norms(p, f) * (.05 if n == 0 else .02); CL.append((p, f)); add(p, w, vt, f, ft, "top" if n == 0 else "bottom", g, 1900 if len(c["wear"]) == 1 else 950)
        if look == "swat":         # a plate carrier: the shirt's middle again, blown up a little
            keep = (w[f].mean(1)[:, [2, 3]].sum(1) > .8) & (p[f][:, :, 1].mean(1) < che + .35); nr = norms(p, f); flat = np.zeros_like(vt); flat[:] = [.1, .5]; add(p + nr * .38, w, flat, f[keep], ft[keep], "flat", np.zeros(int(keep.sum()), int), 260)
    # shoes
    if c.get("swim"):
        # rounded off first, a swimsuit's lined. the middle gets pulled flat like a drum, then the edge of that gets blended in
        used = np.zeros(len(V), bool); used[BF.ravel()] = True; on_ = np.nonzero(used & (np.abs(V[:, 0]) > .6) & (np.abs(V[:, 0]) < 1.4) & (V[:, 1] > J0[2][1]) & (V[:, 1] < J0[7][1]) & (V[:, 2] > J0[2][2]))[0]; t_ = V[on_][np.argmax(V[on_][:, 2])].copy(); PEAK = np.abs(t_[:2]); t_[0] = np.sign(t_[0]) * min(abs(t_[0]), .95)
        e = np.concatenate([BF[:, [0, 1]], BF[:, [1, 2]], BF[:, [2, 0]]]); e = np.unique(np.concatenate([e, e[:, ::-1]]), axis=0); deg = np.maximum(np.bincount(e[:, 0], minlength=len(V)), 1)[:, None]; r_ = np.linalg.norm(np.abs(V) * [1, 0, 0] + V * [0, 1, 1] - np.abs(t_), axis=1); arm_ = BW[:, [8, 13]].sum(1) < .2
        for far_, times in ((.75, 500), (1., 40)):
            m_ = (used & arm_ & (r_ < far_))[:, None] * .5
            for _ in range(times): S_ = np.zeros_like(V); np.add.at(S_, e[:, 0], V[e[:, 1]]); V = V + (S_ / deg - V) * m_
        hp = J0[0]; low_ = J0[BONES.index("thighL")][1] - .9; m_ = (used & (V[:, 2] < hp[2]) & (V[:, 1] > low_) & (V[:, 1] < hp[1] + 1))[:, None] * np.clip(1 - (np.abs(V[:, :1]) - .35) / .4, 0, 1) * .5      # the seat's one piece of cloth
        for _ in range(30): S_ = np.zeros_like(V); np.add.at(S_, e[:, 0], V[e[:, 1]]); V = V + (S_ / deg - V) * m_
        F = bikini(J0, PEAK); vp, vw, vu, f, ft = V.copy(), BW.copy(), BT.copy(), BF.copy(), BFT.copy(); vn = norms(vp, f); near_ = np.maximum(*F(vp)) > -1.2; pick_ = near_[f].any(1) & (BW[f].mean(1)[:, [8, 9, 10, 13, 14, 15]].sum(1) < .3); f, ft = f[pick_], ft[pick_]
        def halve(f, arrs):      # every triangle into four, so the edges come out round
            e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); u, inv = np.unique(e, axis=0, return_inverse=True); inv = inv.ravel(); n0 = len(arrs[0]); arrs = [np.concatenate([a, (a[u[:, 0]] + a[u[:, 1]]) / 2]) for a in arrs]; a, b, d = (n0 + inv.reshape(3, -1)); return np.concatenate([np.stack(q, 1) for q in ((f[:, 0], a, d), (a, f[:, 1], b), (d, b, f[:, 2]), (a, b, d))]), arrs
        for _ in range(2): f, (vp, vw, vn) = halve(f, [vp, vw, vn]); ft, (vu,) = halve(ft, [vu])
        for g_, field in ((1, 0), (2, 1)):
            h = F(vp)[field]; P_, W_, N_, T_, H_, tri, new = [], [], [], [], [], [], {}
            def corner(v, u):
                if (v, u) not in new: new[v, u] = len(P_); P_.append(vp[v]); W_.append(vw[v]); N_.append(vn[v]); T_.append(vu[u]); H_.append(h[v])
                return new[v, u]
            def cross(v, u, v1, u1):      # where the edge of the cloth cuts a side
                if v > v1: v, u, v1, u1 = v1, u1, v, u
                if (v, u, v1, u1) not in new:
                    a_, b_ = 0., 1.; s0 = h[v] > 0
                    for _ in range(12): m_ = (a_ + b_) / 2; a_, b_ = (m_, b_) if (F((vp[v] + (vp[v1] - vp[v]) * m_)[None])[field][0] > 0) == s0 else (a_, m_)
                    q = lambda A, i, j: A[i] + (A[j] - A[i]) * a_; new[v, u, v1, u1] = len(P_); P_.append(q(vp, v, v1)); W_.append(q(vw, v, v1)); N_.append(q(vn, v, v1)); T_.append(q(vu, u, u1)); H_.append(0)
                return new[v, u, v1, u1]
            for t in np.nonzero((h[f] > 0).any(1))[0]:
                loop = []
                for e in range(3):
                    v, u, v1, u1 = f[t][e], ft[t][e], f[t][(e + 1) % 3], ft[t][(e + 1) % 3]
                    if h[v] > 0: loop.append(corner(v, u))
                    if (h[v] > 0) != (h[v1] > 0): loop.append(cross(v, u, v1, u1))
                tri += [[loop[0], loop[i], loop[i + 1]] for i in range(1, len(loop) - 1)]
            P_, W_, N_, T_, H_, tri = (np.array(q) for q in (P_, W_, N_, T_, H_, tri)); N_ /= np.linalg.norm(N_, axis=1, keepdims=True)
            _, one = np.unique(P_.round(5), axis=0, return_inverse=True); one = one.ravel(); n1 = one.max() + 1; first = np.zeros(n1, int); first[one] = np.arange(len(P_)); Q = P_[first] + N_[first] * .055; T1 = one[tri]; e = np.concatenate([T1[:, [0, 1]], T1[:, [1, 2]], T1[:, [2, 0]]]); e = np.unique(np.concatenate([e, e[:, ::-1]]), axis=0); deg = np.bincount(e[:, 0], minlength=n1)[:, None]; free = np.clip(H_[first] / .2, 0, 1)[:, None]
            for _ in range(200 if g_ == 1 else 60): S_ = np.zeros((n1, 3)); np.add.at(S_, e[:, 0], Q[e[:, 1]]); Q = Q + (S_ / np.maximum(deg, 1) - Q) * .5 * free      # it's cloth, so it goes straight across things
            # not back through the skin at the edges. there's no body under the rest of it
            out_ = ((Q - P_[first]) * N_[first]).sum(1, keepdims=True); Q = Q + N_[first] * np.maximum(.045 - out_, 0) * (1 - np.clip((H_[first] - (.28 if g_ == 1 else .4)) / .25, 0, 1))[:, None]; Q = Q[one]
            # a hem that turns under
            ed = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]); key = {tuple(q) for q in one[ed]}; rim = [q for q in ed if (one[q[1]], one[q[0]]) not in key]; b0 = len(Q); Q2, W2, T2, F2 = [Q], [W_], [T_], [tri]; r = np.array(rim); under = P_ - N_ * .02
            Q2.append(under); W2.append(W_); T2.append(T_); F2.append(np.concatenate([np.stack([r[:, 0], r[:, 0] + b0, r[:, 1]], 1), np.stack([r[:, 1], r[:, 0] + b0, r[:, 1] + b0], 1)])); Q, W_, T_, tri = map(np.concatenate, (Q2, W2, T2, F2))
            c.setdefault("_swim", []).append((g_, Q, W_, T_, tri))
        S = c.pop("_swim"); box = np.concatenate([q[3][q[4]].reshape(-1, 2) for q in S]); box[:, 1] = 1 - box[:, 1]; box = (*(box.min(0) - .004), *(box.max(0) + .004)); a = np.ones((512, 512, 4), np.float32); R_ = np.random.default_rng(9); a[..., :3] = srgb(np.clip(.5 + R_.normal(0, .012, (512, 512)), 0, 1))[..., None]; put("top", a)
        for g_, p, w, vt, f_ in S: CL.append((p, f_)); add(p, w, vt, f_, f_, "top", np.full(len(f_), g_), 1000, box)
        low_ = np.stack(F(V), 1).max(1); gone |= {int(i) for i in np.nonzero(low_ > .03)[0]}
    m, _, vt, f, ft = load("shoes", c["shoes"]); p, w = fit(m); a = tex("shoes", c["shoes"]); a[..., 3] = 1
    if c["shoes"] == "toigo_mj_cloth_shoes": a[..., :3] *= .16
    if c["n"] in ("cop", "swat"): a[..., :3] = a[..., :3] * .5 + .02
    if c.get("platform"): p = p + norms(p, f) * .1
    gone |= m["delete"]; CL.append((p, f)); put("shoes", a); add(p, w, vt, f, ft, "shoes", np.zeros(len(f), int), 420); lowest = min(p[:, 1].min(), floor)
    if c.get("platform"):      # a slab under each boot, and straps with a buckle
        from scipy.spatial import ConvexHull
        P_, F_, T_ = [], [], []; y0 = p[:, 1].min(); an, kn = J0[BONES.index("footL")], J0[BONES.index("shinL")]
        def tube(rings, col):      # a stack of loops, closed on both ends
            b = len(P_); n = len(rings[0]); [P_.extend(r) for r in rings]
            for k_ in range(len(rings) - 1):
                for i in range(n): j = (i + 1) % n; u, v = b + k_ * n, b + (k_ + 1) * n; F_.extend([[u + i, v + j, u + j], [u + i, v + i, v + j]]); T_.extend([col] * 2)
            for i in range(1, n - 1): F_.extend([[b, b + i, b + i + 1], [b + (len(rings) - 1) * n, b + (len(rings) - 1) * n + i + 1, b + (len(rings) - 1) * n + i]]); T_.extend([col] * 2)
        for sd in (1, -1):
            q = p[(p[:, 0] * sd > 0) & (p[:, 1] < y0 + .5)][:, [0, 2]]; hl = q[ConvexHull(q).vertices]; mid = hl.mean(0); loop = lambda k_, y: [[*(mid + (h_ - mid) * k_)][0:1] + [y] + [(mid + (h_ - mid) * k_)[1]] for h_ in hl]
            tube([loop(1.1, y0 - c["platform"]), loop(1.13, y0 - c["platform"] * .5), loop(1.08, y0 + .1)], 5)
            for k_ in (.18, .4, .62):
                yy = an[1] + (kn[1] - an[1]) * k_; q = p[(p[:, 0] * sd > 0) & (np.abs(p[:, 1] - yy) < .3)][:, [0, 2]]
                if len(q) < 6: continue
                hl = q[ConvexHull(q).vertices]; mid = hl.mean(0); tube([loop(1.05, yy - .1), loop(1.05, yy + .1)], 0); fz = q[:, 1].max(); e_ = [mid[0] + sd * .12, fz - .02]; tube([[[e_[0] - .13, y_, e_[1]], [e_[0] - .13, y_, e_[1] + .09], [e_[0] + .13, y_, e_[1] + .09], [e_[0] + .13, y_, e_[1]]] for y_ in (yy - .13, yy + .13)], 7)
        P_, F_ = np.array(P_), np.array(F_); fw = np.zeros((len(P_), 24)); lo_ = P_[:, 1] < y0 + .2; toe = lo_ & (P_[:, 2] > J0[BONES.index("toeL")][2])
        for sd, f_ in ((1, 16), (-1, 20)): m_ = P_[:, 0] * sd > 0; fw[m_ & ~lo_, f_ + 1] = 1; fw[m_ & lo_ & ~toe, f_ + 2] = 1; fw[m_ & toe, f_ + 3] = 1
        add(P_, fw, np.array([[(i + .5) / 8, .5] for i in range(8)]), F_, np.repeat(np.array(T_)[:, None], 3, 1), "flat", np.zeros(len(F_), int), 0); lowest = y0 - c["platform"]
    # skin, with the eyebrows painted straight on
    s = np.asarray(Image.open(f"{VM}/web/assets/textures/skin_{c['skin']}.jpg").convert("RGBA")).astype(np.float32) / 255
    refuv = np.zeros((len(BV), 2)); refuv[BF.ravel()] = BT[BFT.ravel()]
    bi = f"eyebrow{c['brow']}"; bm, _, bt, bf, bft = load("eyebrows", bi); bw = np.asarray(Image.open(f"{VM}/web/assets/textures/{bi}.webp").convert("RGBA")).astype(np.float32) / 255; bh, bwid = bw.shape[:2]; r = bm["refs"]; ref = (refuv[r[:, :3].astype(int)] * r[:, 3:6, None]).sum(1); ref = ref + 0
    def brow(im, px, q, t): z = bw[np.clip(((1 - q[:, 1]) * bh).astype(int), 0, bh - 1), np.clip((q[:, 0] * bwid).astype(int), 0, bwid - 1)]; k = z[:, 3:] * .9; im[px[0], px[1], :3] = im[px][:, :3] * (1 - k) + z[:, :3] * .7 * k
    raster(s, ref[bf], bt[bft], brow)
    if c.get("swim"):      # it's the color of cloth under there too, there's nobody undressed in this picture
        wet_ = (np.maximum(*F(V)) > 0)[BF].any(1)
        def under_(im, px, q, t): on = (np.maximum(*F(q)) > .04) & wet_[t]; im[px[0][on], px[1][on], :3] = .3
        raster(s, BT[BFT], V[BF], under_)
    if c.get("tights"):      # painted on, up past the waistband. black, and a little see through where the leg faces you. striped sleeves too
        top_ = J0[BONES.index("hips")][1] + 1.3; vn_ = norms(V, BF); w_ = np.stack([BW[:, [0, 1, *range(16, 24)]].sum(1), BW[:, 7] + BW[:, 8] + BW[:, 12] + BW[:, 13]], 1)
        def tight(im, px, q, t):
            on = (q[:, 1] < top_) & (np.abs(q[:, 0]) < 4) & (q[:, 6] > .5); a_ = (px[0][on], px[1][on]); q_ = q[on]; im[a_[0], a_[1], :3] = im[a_][:, :3] * .16 * np.clip(.55 + .6 * q_[:, 5:6], .4, 1.1) + .02
            el, wr = J0[8], J0[9]; e_, r_ = np.where(q[:, :1] > 0, el, el * [-1, 1, 1]), np.where(q[:, :1] > 0, wr, wr * [-1, 1, 1]); l_ = ((q[:, :3] - e_) * (r_ - e_)).sum(1) / ((wr - el) ** 2).sum(); on = (l_ > .12) & (l_ < 1.12) & (q[:, 7] + (l_ > .9) > .5); im[px[0][on], px[1][on], :3] = np.where((l_[on] * 6.5 % 1 < .5)[:, None], [.05, .05, .055], [.36, .2, .44])
        raster(s, BT[BFT], np.concatenate([V[BF], vn_[BF], w_[BF]], -1), tight)
    hatted = c.get("hat"); hx, hy = s.shape[1], s.shape[0]; h = s[int(HB[1] * hy):int(HB[3] * hy), int(HB[0] * hx):int(HB[2] * hx)].copy()
    if c["hair"] and "african" not in c["skin"]:      # scalp under the hair goes dark along the real hairline
        L = np.asarray(Image.fromarray((h[..., :3] @ np.array([.3, .55, .15]) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14))).astype(np.float32) / 255; ch = np.median(L[int(L.shape[0] * .42):int(L.shape[0] * .58), int(L.shape[1] * .7):int(L.shape[1] * .9)]); k = np.clip((.86 - L / ch) * 5, 0, 1); k[:, int(k.shape[1] * .56):] = 0; h[..., :3] *= (1 - (.35 if hatted else .55) * k)[..., None]
    if c.get("paint") == "goth":      # lipstick and eyeliner. she did her face before she came out
        yy, xx = np.mgrid[0:h.shape[0], 0:h.shape[1]]; yy = yy / h.shape[0]; xx = xx / h.shape[1]; red = np.clip((h[..., 0] - h[..., 1] - .27) * 9, 0, 1) * (((xx - .757) / .06) ** 2 + ((yy - .504) / .07) ** 2 < 1); red = np.asarray(Image.fromarray((red * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))) / 255; h[..., :3] = h[..., :3] * (1 - red[..., None]) + h[..., :3] * [.2, .12, .22] * red[..., None]
        for y_ in (.446, .564): k = np.exp(-((((xx - .556) / .026) ** 2 + ((yy - y_) / .042) ** 2) ** 2)); h[..., :3] *= (1 - .72 * k)[..., None]
    h[..., :3] = np.clip((h[..., :3] - .5) * 1.12 + .5, 0, 1); s[..., :3] *= .88; h[..., :3] *= .88; put("skin", s[:, :int(hx * .76)] if c.get("swim") else s); put("head", h)
    from scipy.spatial import cKDTree
    pts = np.concatenate([np.concatenate([p_[f_].mean(1), p_[np.unique(f_)], (p_[f_[:, 0]] + p_[f_[:, 1]]) / 2, (p_[f_[:, 1]] + p_[f_[:, 2]]) / 2]) for p_, f_ in CL]); vn = norms(V, BF); hid = np.zeros(len(BV), bool); tree = cKDTree(pts)
    for reach in (.14, .3, .5): dd, ii = tree.query(V + vn * reach); hid |= (dd < .13 + reach * .15) & (((pts[ii] - V) * vn).sum(1) > .0)
    edge = np.zeros(len(BV), bool); ex = BF[~hid[BF].all(1)]; edge[ex.ravel()] = True; hid &= ~edge      # keep one ring of skin inside every collar and sleeve
    hid &= BW[:, [5, 9, 10, 14, 15]].sum(1) < .5; for_edge = hid[BF].all(1)
    bad = np.zeros(len(BV), bool); bad[list(x for x in gone if x < len(BV))] = True; keep = ~bad[BF].all(1) & ~for_edge; f, ft = BF[keep], BFT[keep]; uvm = BT[ft]; ishead = (uvm[..., 0] > HB[0] + .001).all(1) & (1 - uvm[..., 1] > HB[1]).all(1) & (1 - uvm[..., 1] < HB[3]).all(1)
    ishead &= BW[f].mean(1)[:, 4:6].sum(1) > .3
    if c.get("swim"): k_ = ishead | (uvm[..., 0] < .755).all(1); f, ft, ishead = f[k_], ft[k_], ishead[k_]      # the inside of a mouth nobody's going to look in
    add(V, BW, BT, f[ishead], ft[ishead], "head", np.zeros(int(ishead.sum()), int), 900, HB); add(V, BW, BT, f[~ishead], ft[~ishead], "skin", np.zeros(int((~ishead).sum()), int), 2600 if c.get("swim") else 700, (0, 0, .76, 1) if c.get("swim") else None)
    # eyes
    ep = f"{MH}/eyes/low-poly/low-poly"; m = mhclo(ep + ".mhclo"); _, vt, f, ft = obj(ep + ".obj"); p, w = fit(m); put("eye", np.asarray(Image.open(f"{VM}/web/assets/textures/eye_{'brown' if race != 'caucasian' or num % 2 else 'blue'}.jpg").convert("RGBA")).astype(np.float32) / 255); w = w * 0; w[:, 5] = 1; add(p, w, vt, f, ft, "eye", np.zeros(len(f), int), 60)
    # hat line: sits on the brow, a little higher in front
    hv = V[BF[(BW[BF].mean(1)[:, 5] > .9)].ravel()]; top = hv[:, 1].max(); eye = p[:, 1].mean(); cut = eye + (top - eye) * (.3 if hatted == "cap" else .36); sk = hv[hv[:, 1] > cut]; cx, cz = 0, (sk[:, 2].max() + sk[:, 2].min()) / 2; rx, rz = abs(sk[:, 0]).max(), (sk[:, 2].max() - sk[:, 2].min()) / 2
    def hairy(folder, item, slot, tris):
        m, _, vt, f, ft = load(folder, item); p, w = fit(m); im = next(x for x in (f"{VM}/web/assets/textures/{item}.webp", next(iter(sorted(glob.glob(f"{WD}/{folder}/{item}/*.webp"))), "")) if os.path.exists(x)); a = np.asarray(Image.open(im).convert("RGBA").resize((1024, 1024), Image.LANCZOS)).astype(np.float32) / 255; al = a[..., 3]; gray(a, al > .3)
        if c.get("hang") and folder == "hair": ch_ = J0[5][1] + .1; p[:, 1] = np.where(p[:, 1] < ch_, ch_ + (p[:, 1] - ch_) * c["hang"], p[:, 1])
        base = np.median(a[al > .5][:, :3], 0); a[..., :3] = np.where(al[..., None] < .3, base, a[..., :3])
        if hatted: line = cut - .1 + (top - cut) * .05; kp = (p[f][:, :, 1] < line).all(1); f, ft = f[kp], ft[kp]
        if len(f): put(slot, a); add(p, w, vt, f, ft, slot, np.full(len(f), 3), tris)
    if c["hair"]: hairy("hair", c["hair"], "hair", 900)
    if c.get("beard"):
        im = f"{VM}/web/assets/textures/{c['beard']}.webp"; bd = f"{VM}/assets/parts/{c['beard']}/{c['beard']}"
        if os.path.exists(bd + ".mhclo"):
            m = mhclo(bd + ".mhclo"); _, vt, f, ft = obj(bd + ".obj"); p2, w2 = fit(m); a = np.asarray(Image.open(im).convert("RGBA").resize((512, 512))).astype(np.float32) / 255; gray(a, a[..., 3] > .3); put("beard", a); add(p2, w2, vt, f, ft, "beard", np.full(len(f), 3), 200)
    # flat colors for hats and gear: 8 swatches
    sw = np.ones((64, 288, 4), np.float32)
    for i, col in enumerate(([.055, .058, .065], [.5, .5, .5], [.93, .9, .82], [.035, .04, .06], [.75, .6, .25], [.02, .02, .02], [.95, .72, .06], [.3, .3, .3])): sw[:, i * 36:(i + 1) * 36, :3] = col
    put("flat", sw); SW = lambda i: [(i + .5) / 8, .5]
    if hatted:
        kind = hatted; BE = []; H, R, rows = top - cut, 24, 7; o_ = dict(cap=.16, hard=.42, cop=.2, helmet=.42)[kind]; P_, U_, F_, Gq = [], [], [], []
        def ring(rr, y, zoff=0, sx=1, sz=1): b = len(P_); [P_.append([cx + np.sin(t) * (rx + rr) * sx, y, cz + zoff + np.cos(t) * (rz + rr) * sz]) for t in np.linspace(0, 2 * np.pi, R, False)]; return b
        def band(a, b, s_, g_):
            for i in range(R): j = (i + 1) % R; F_.extend([[a + i, a + j, b + j], [a + i, b + j, b + i]]); Gq.extend([(s_, g_)] * 2)
        ms, mg = dict(cap=(1, 4), hard=(6, 0), cop=(3, 0), helmet=(0, 0))[kind]
        if kind == "cap":      # tall in front, seams, a button, and a bill that's been bent
            rows = 8; back = lambda th: .5 - .5 * np.cos(th); prev = None; tt = np.linspace(0, 2 * np.pi, R, False)
            for i in range(rows + 1):
                t = 1 - (1 - i / rows) ** 2; b = len(P_); q = (1 - t ** 2.6) ** .5 if i < rows else .04
                for th in tt: lean_ = .1 * (1 - back(th)) * np.sin(t * np.pi); P_.append([cx + np.sin(th) * (rx + .13) * q, cut - .12 * back(th) + t * (H + .34) - .1 * back(th) * np.sin(t * np.pi), cz + np.cos(th) * (rz + .14 + lean_) * q])
                if prev is not None:
                    for i_ in range(R): j_ = (i_ + 1) % R; pan = (2, 0) if hatted == "cap" and i < rows - 1 and min(i_, R - 1 - i_) < 3 else (ms, mg); F_.extend([[prev + i_, prev + j_, b + j_], [prev + i_, b + j_, b + i_]]); Gq.extend([pan] * 2)      # trucker hats: the front's white
                prev = b
        elif kind != "cop":
            low = cut - (1.0 if kind == "helmet" else .05); prev = ring(o_, low)
            for i in range(0 if kind != "helmet" else 0, rows + 1):
                t = i / rows * np.pi / 2 * .97; e = .85; b = len(P_); q = np.cos(t) ** e
                ring(0, cut + np.sin(t) ** 1.0 * (H + o_ * .8), 0, q * (rx + o_) / rx, q * (rz + o_) / rz); band(prev, b, ms, mg); prev = b
        else:
            a1 = ring(.14, cut - .1); a2 = ring(.16, cut + .35); band(a1, a2, 5, 0); a3 = ring(.44, cut + .85, -.05); band(a2, a3, ms, mg); a4 = ring(.3, cut + 1.05, -.1); band(a3, a4, ms, mg); a5 = ring(0, cut + 1.0, -.1, .02, .02); band(a4, a5, ms, mg)
            b = len(P_); [P_.append(q) for q in ([-.16, cut + .1, cz + rz + .2], [.16, cut + .1, cz + rz + .2], [.2, cut + .6, cz + rz + .55], [-.2, cut + .6, cz + rz + .55])]; F_.extend([[b, b + 1, b + 2], [b, b + 2, b + 3]]); Gq.extend([(4, 0)] * 2)
        if kind == "cap":
            n, m_ = 12, 4; b = len(P_)
            for z_ in range(m_ + 1):
                for i in range(n + 1): t = i / n * 2 - 1; th = t * .98; l = z_ / m_ * .92 * (1 - abs(t) ** 3.2) ** .5; x_ = np.sin(th) * (rx + .12) * (1 - .05 * z_ / m_); P_.append([x_, cut + .1 - (abs(t) ** 2) * (.16 + .1 * z_ / m_) - .1 * z_ / m_, cz + np.cos(th) * (rz + .16) + l])
            for z_ in range(m_):
                for i in range(n): u_ = b + z_ * (n + 1) + i; v_ = u_ + n + 1; F_.extend([[u_, v_, v_ + 1], [u_, v_ + 1, u_ + 1]]); Gq.extend([(ms, mg)] * 2)
        if kind in ("cop", "hard"):       # the bill
            n = 12; L_ = dict(cap=.95, cop=.5, hard=.32)[kind]; wide = dict(cap=.95, cop=1.0, hard=1.45)[kind]; base = cut - (.1 if kind == "cop" else 0); b = len(P_)
            for z_ in (0, 1):
                for i in range(n + 1): t = (i / n * 2 - 1) * wide; l = z_ * L_ * np.cos(t / wide * np.pi / 2) ** .6; P_.append([np.sin(t) * (rx + o_ + l * .35), base - z_ * (.3 if kind == "cap" else .16) * np.cos(t), cz + np.cos(t) * (rz + o_) + l])
            for i in range(n): F_.extend([[b + i, b + n + 1 + i, b + n + 2 + i], [b + i, b + n + 2 + i, b + i + 1]]); Gq.extend([(5 if kind == "cop" else ms, 0 if kind == "cop" else mg)] * 2)
        P_, F_ = np.array(P_), np.array(F_); w = np.zeros((len(P_), 24)); w[:, 5] = 1; vt = np.array([SW(i) for i in range(8)]); ft = np.repeat(np.array([q[0] for q in Gq])[:, None], 3, 1); add(P_, w, vt, F_, ft, "flat", np.array([q[1] for q in Gq]), 0)
    if c.get("glasses"): m, _, vt, f, ft = load("glasses", c["glasses"]); p, w = fit(m); w = w * 0; w[:, 5] = 1; add(p, w, np.tile([5.5 / 8, .5], (len(vt), 1)), f, ft, "flat", np.zeros(len(f), int), 260)
    J = (joints(V) - [0, lowest, 0]) * .1; A = align(J, V)
    for q in parts: q["p"] = q["p"] - [0, lowest * .1, 0]
    # light and wrinkles, in one go over the whole picture
    solid = np.concatenate([q["p"][q["f"]] for q in parts if q["slot"] not in ("hair", "beard", "eye")] + [np.array([[[-3, 0, -3], [3, 0, 3], [3, 0, -3]], [[-3, 0, -3], [-3, 0, 3], [3, 0, 3]]], float)]); at, Pt, Nt, gt, st = [], [], [], [], []
    for q in parts:
        if q["slot"] in ("flat", "hair", "beard"): continue
        nm = np.full((AT, AT), -1, np.int32); buf_ = np.zeros((AT, AT, 6), np.float32); uv = q["uv"][q["ft"]].copy(); uv[..., 1] = 1 - uv[..., 1]
        def hit(im, px, v, t): im[px] = v; nm[px] = q["g"][t]
        raster(buf_, uv, np.concatenate([q["p"][q["f"]], q["n"][q["f"]]], -1), hit); ys, xs = np.nonzero(nm >= 0); at.append((ys, xs)); Pt.append(buf_[ys, xs, :3]); Nt.append(buf_[ys, xs, 3:]); gt.append(nm[ys, xs]); st.append(np.full(len(ys), q["slot"]))
    at = tuple(np.concatenate([q[i] for q in at]) for i in (0, 1)); Nt = np.concatenate(Nt).astype(float); Nt /= np.maximum(np.linalg.norm(Nt, axis=1, keepdims=True), 1e-9); rgb = atlas[..., :3].copy(); bd = [q["p"][np.unique(q["f"])] for q in parts if q["slot"] == "beard"]
    light.paint(rgb, at, np.concatenate(Pt).astype(float), Nt, np.concatenate(gt), np.concatenate(st), solid, J, BONES, dict(c.get("light", {}), eye=np.array([0, eye * .1 - lowest * .1, 0]), dark="african" in c["skin"], stubble=0 if sex == "female" else c.get("stubble", .35), beard=bd[0] if bd else [])); atlas[..., :3] = rgb
    # something to hold. laid out so it points straight ahead once the arm is up
    R, _ = solve(J, A, MOVES["aim"][1][0]); hq = R[14]; g, gf = [], []
    for x0, x1, y0, y1, z0, z1 in ((-.014, .014, .02, .055, -.03, .17), (-.013, .013, -.075, .02, -.03, .015)):
        b = len(g); g += [[x, y, z] for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]; gf += [[b + i for i in t] for t in ((0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (0, 4, 5), (0, 5, 1), (2, 3, 7), (2, 7, 6), (0, 2, 6), (0, 6, 4), (1, 5, 7), (1, 7, 3))]
    g = qrot(qinv(hq), np.array(g)) + J[14] + (J[15] - J[14]) * .75 + qrot(qinv(hq), np.array([0, -.0, .0])); w = np.zeros((len(g), 24)); w[:, 14] = 1; x, y, sw_, sh_ = SLOT["flat"]
    parts.append(dict(p=g, n=norms(g, np.array(gf)), w=w, uv=np.array([[(x + 18) / AT, (y + 32) / AT]]), f=np.array(gf), ft=np.zeros((24, 3), int), g=np.full(24, 5), tris=0))
    return parts, J, A, atlas

out = []
for k, c in enumerate(CAST):
    if ONLY and c["n"] not in ONLY: continue
    parts, J, A, atlas = build(k, c); meshes = []
    for q in parts:       # one vertex per place + picture spot + color group
        key = np.stack([q["f"].ravel(), q["ft"].ravel(), np.repeat(q["g"], 3)], 1); u, inv = np.unique(key, axis=0, return_inverse=True); w = q["w"][u[:, 0]]; top = np.argsort(-w, 1)[:, :4]; tw = np.take_along_axis(w, top, 1); tw /= tw.sum(1, keepdims=True)
        meshes.append(dict(pos=q["p"][u[:, 0]].ravel().tolist(), nor=q["n"][u[:, 0]].ravel().tolist(), uv=q["uv"][u[:, 1]].ravel().tolist(), grp=u[:, 2].tolist(), bone=top.ravel().tolist(), wt=tw.round(4).ravel().tolist(), idx=inv.ravel().tolist(), tris=q["tris"]))
    json.dump(dict(name=c["n"], many=c.get("many"), sex=c["body"][1], meshes=meshes, J=J.ravel().tolist(), A=A.ravel().tolist()), open(f"{TMP}/{c['n']}.json", "w"))
    rgb = Image.fromarray((atlas * 255).astype(np.uint8)); rgb.save(f"{TMP}/{c['n']}.png"); print(c["n"], "tall", round(max(q["p"][:, 1].max() for q in parts), 2), "tris", [len(q["f"]) for q in parts], flush=True)
json.dump(dict(par=PAR, hips=HIPS, clips={k: dict(dur=d, n=len(q), q=q.ravel().round(5).tolist(), h=h.ravel().round(4).tolist()) for k, (d, q, h) in MOVES.items()}), open(f"{TMP}/moves.json", "w"))
