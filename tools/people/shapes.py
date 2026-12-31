"""real bodies for the "build" row on the make page: how a thin, strong, big, jacked or huge person's skin sits next to an average one's.
python3 -I tools/people/shapes.py <makehuman data> <web dir>      writes web/shapes.json
it starts from makehuman's own weight and muscle shapes, cc0. those stop at a little chubby and don't hang, so FAT is the rest: bellies, love handles, hips. the body gets cut into tubes (trunk, neck, upper arm, forearm, thigh, shin), and every tube is a map: how far along it, which way around it,
and how far the skin moves there. a map like that fits any outfit, because everybody's got the same tubes. web/shape.js puts it on them. same order as BUILD in web/looks.js"""
import sys, json, base64, zlib
import numpy as np
MH, OUT = sys.argv[1:3]
# muscle and weight, -1 to 1, then how far past that (makehuman stops at pretty big)
BUILDS = {"m": {1: (-.25, -.7, 1.2), 3: (.8, .05, 1), 4: (-.15, .8, 1.1), 5: (-.8, -1, 1.4), 6: (1, .45, 1.45), 7: (-.2, 1, 1.8)}, "f": {1: (-.2, -.7, 1.2), 3: (.8, .05, 1), 4: (-.1, .85, 1), 5: (-.7, -1, 1.7), 6: (1, .3, 1.35), 7: (-.2, 1, 1.7)}}
# more fat on top, in meters: which tube, how much, where along it, how far that reaches down and up, which way around (0 is the front, 3.14 the back, both sides get it), how wide, and how much of it hangs
FAT = {
  "m4": [("upper", .008, .4, .35, .35, 0, 9, 0), ("fore", .004, .3, .3, .3, 0, 9, 0), ("thigh", .012, .25, .4, .4, 0, 9, 0), ("trunk", .08, .27, .2, .33, 0, 1.0, .25), ("trunk", .03, .16, .13, .2, 1.55, .75, .25), ("trunk", .012, .78, .1, .12, .45, .4, .4), ("neck", .008, .5, .5, .5, .3, 1, 0)],
  "m7": [("trunk", .18, .25, .22, .36, 0, 1.15, .3), ("trunk", .08, .16, .17, .26, 1.6, .85, .3), ("trunk", .045, .77, .13, .13, .5, .5, .45), ("trunk", .035, .6, .3, .25, 2.6, .8, .15), ("trunk", .03, 0, .2, .2, 2.7, .7, .2), ("neck", .022, .5, .6, .6, 0, 1.2, .2), ("upper", .02, .4, .35, .35, 0, 9, 0), ("fore", .009, .3, .3, .3, 0, 9, 0), ("thigh", .035, .25, .4, .4, 0, 9, 0), ("shin", .012, .3, .3, .3, 0, 9, 0)],
  "f4": [("trunk", .05, .22, .18, .3, 0, 1.0, .3), ("trunk", .036, .07, .16, .2, 1.6, .75, .2), ("trunk", .016, -.05, .13, .2, 2.7, .6, .2), ("upper", .012, .4, .3, .3, 0, 9, 0), ("fore", .004, .3, .3, .3, 0, 9, 0), ("thigh", .022, .2, .3, .35, 0, 9, 0)],
  # and jacked gets more of what you'd notice: chest, lats, shoulders, arms, thighs, calves
  "m6": [("trunk", .022, .8, .1, .1, .5, .42, 0), ("trunk", .03, .72, .22, .16, 1.75, .5, 0), ("trunk", .02, .95, .14, .1, 2.6, .5, 0), ("neck", .014, .2, .5, .5, 1.6, .9, 0), ("upper", .02, .12, .15, .2, 1.2, 1.2, 0), ("upper", .014, .5, .2, .2, 0, .8, 0), ("upper", .014, .45, .2, .25, 3.14, .8, 0), ("fore", .01, .22, .2, .25, 0, 9, 0), ("thigh", .02, .4, .3, .3, 0, 1.4, 0), ("shin", .014, .25, .14, .2, 3.14, 1, 0)],
  "f6": [("trunk", .016, .72, .22, .16, 1.75, .5, 0), ("trunk", .01, .95, .14, .1, 2.6, .5, 0), ("neck", .005, .2, .5, .5, 1.6, .9, 0), ("upper", .014, .12, .15, .2, 1.2, 1.2, 0), ("upper", .009, .5, .2, .2, 0, .8, 0), ("upper", .008, .45, .2, .25, 3.14, .8, 0), ("fore", .005, .22, .2, .25, 0, 9, 0), ("thigh", .016, .4, .3, .3, 0, 1.4, 0), ("shin", .009, .25, .14, .2, 3.14, 1, 0)],
  "f7": [("trunk", .145, .23, .2, .33, 0, 1.05, .3), ("trunk", .085, .08, .18, .24, 1.6, .8, .25), ("trunk", .045, -.03, .16, .22, 2.65, .65, .2), ("trunk", .04, .7, .14, .15, .5, .5, .4), ("trunk", .03, .6, .3, .25, 2.6, .8, .15), ("neck", .012, .5, .6, .6, 0, 1.2, .2), ("upper", .023, .4, .35, .35, 0, 9, 0), ("fore", .01, .3, .3, .3, 0, 9, 0), ("thigh", .045, .22, .4, .45, 0, 9, 0), ("shin", .014, .3, .3, .3, 0, 9, 0)]}
UP = {1: 0, 3: .05, 4: .09, 5: 0, 6: .2, 7: .3}; LEG = {"m7": .028, "f7": .036, "f4": .008, "m5": -.008, "f5": -.012, "m1": -.004}; ARM = {"m5": -.014, "f5": -.01, "m7": .012, "f7": .01}      # arms held out this far (radians), and how much further out the legs and arms go
T, A, STEP = 28, 32, 0.0025      # along, around, meters per notch
def verts():
    v = []; f = []; on = False
    for l in open(f"{MH}/3dobjs/base.obj"):
        p = l.split()
        if not p: continue
        if p[0] == "v": v.append([float(x) for x in p[1:4]])
        elif p[0] == "g": on = p[1] == "body"
        elif p[0] == "f" and on: f.append([int(q.split("/")[0]) - 1 for q in p[1:]])
    return np.array(v), np.unique(np.concatenate(f))
V, BODY = verts()
def target(n):
    d = np.zeros_like(V)
    for l in open(f"{MH}/targets/macrodetails/{n}.target"):
        q = l.split()
        if len(q) == 4 and q[0][0] != "#": d[int(q[0])] = [float(x) for x in q[1:]]
    return d
SK = json.load(open(f"{MH}/rigs/default.mhskel")); WT = json.load(open(f"{MH}/rigs/default_weights.mhw"))["weights"]
joint = lambda v, b, e="head": v[SK["joints"][SK["bones"][b][e]]].mean(0)
def tube(b):
    n = b.split(".")[0]
    for k, t in (("neck", "neck"), ("upperarm", "upper"), ("lowerarm", "fore"), ("wrist", "hand"), ("metacarpal", "hand"), ("finger", "hand"), ("upperleg", "thigh"), ("lowerleg", "shin"), ("foot", "foot"), ("toe", "foot"), ("spine", "trunk"), ("breast", "trunk"), ("clavicle", "trunk"), ("shoulder", "trunk"), ("pelvis", "trunk"), ("root", "trunk")):
        if n.startswith(k): return t
    return "head"
TUBES = ["trunk", "neck", "upper", "fore", "thigh", "shin"]; W = {t: np.zeros(len(V)) for t in TUBES + ["hand", "foot", "head"]}
for b, l in WT.items():
    for i, w in l: W[tube(b)][i] += w
SIDE = V[:, 0] >= 0      # one side's enough for arms and legs
unit = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
def shape(sex, mus, wei):
    v = V + target(f"caucasian-{sex}-young")
    for m, k in (("min", max(-mus, 0)), ("average", 1 - abs(mus)), ("max", max(mus, 0))):
        for q, h in (("min", max(-wei, 0)), ("average", 1 - abs(wei)), ("max", max(wei, 0))):
            if k * h: v = v + target(f"universal-{sex}-young-{m}muscle-{q}weight") * k * h
    return v
def bones(v):
    j = {k: joint(v, b) for k, b in dict(hip="upperleg01.L", knee="lowerleg01.L", foot="foot.L", arm="upperarm01.L", elbow="lowerarm01.L", hand="wrist.L", neck="neck01", head="head").items()}
    mid = lambda p: np.array([0, p[1], p[2]]); return {"trunk": (mid(j["hip"]), mid(j["arm"])), "neck": (j["neck"], j["head"]), "upper": (j["arm"], j["elbow"]), "fore": (j["elbow"], j["hand"]), "thigh": (j["hip"], j["knee"]), "shin": (j["knee"], j["foot"])}, j
def frame(a, b):      # along it, out the front, out the side
    y = unit(b - a); z = np.array([0, 0, 1.]); z = unit(z - y * (z @ y)); return y, z, np.cross(y, z)
# where every corner is on a tube: how far along (0 to 1 from joint to joint), which way around, and what's left over
def local(v, a, b, up=False):
    y, z, x = (np.array([0, 1., 0]), np.array([0, 0, 1.]), np.array([1., 0, 0])) if up else frame(a, b); L = (b - a) @ y; t = ((v - a) @ y) / L; c = a + (b - a) * t[:, None] if up else a + y * (t * L)[:, None]; q = v - c
    return t, np.arctan2(q @ x, q @ z), np.stack([q @ x, (v - a) @ y, q @ z], 1), L
LO, HI = {"trunk": (-.3, 1.3), "neck": (-.6, 1.3)}, 1.12; out = {"t": T, "a": A, "step": STEP, "tubes": {k: list(LO.get(k, (-.12, HI))) for k in TUBES}, "m": {}, "f": {}, "arm": {"m": {}, "f": {}}}
for s, sex in (("m", "male"), ("f", "female")):
    v0 = shape(sex, 0, 0) / 10; B0, J0 = bones(v0); out["arm"][s + "0"] = float((B0["trunk"][1] - B0["trunk"][0])[1])
    for n, (m, w, k) in BUILDS[s].items():
        v1 = v0 + (shape(sex, m, w) / 10 - v0) * k; B1, J1 = bones(v1); maps = []
        for name in TUBES:
            up = name in ("trunk", "neck"); t, a, q0, L0 = local(v0, *B0[name], up); _, _, q1, L1 = local(v1, *B1[name], up); d = q1 - q0
            # up and down: only what isn't the bone itself getting longer
            d[:, 1] -= t * (L1 - L0); near = np.zeros(len(V), bool); near[BODY] = True; near &= W[name] > .02
            if not up: near &= SIDE
            i = np.nonzero(near)[0]; r = np.hypot(q0[i, 0], q0[i, 2]).clip(.02, .2); lo, hi = out["tubes"][name]; g = np.zeros((T, A, 3))
            for y in range(T):
                for x in range(A):
                    dt = (t[i] - (lo + (hi - lo) * y / (T - 1))) * L0; da = (a[i] - x / A * 2 * np.pi + np.pi) % (2 * np.pi) - np.pi; e = (dt / .014) ** 2 + (da * r / .014) ** 2
                    e -= e.min(); z = np.exp(-e / 2) * W[name][i]; g[y, x] = (d[i] * z[:, None]).sum(0) / z.sum()
            for tube_, much, at, dn, upw, way, wide, hang in FAT.get(f"{s}{n}", []):
                if tube_ != name: continue
                t_ = (lo + (hi - lo) * np.arange(T) / (T - 1) - at)[:, None]; a_ = np.arange(A)[None] / A * 2 * np.pi; k_ = np.ones((T, A)) * much * np.exp(-(t_ / np.where(t_ < 0, dn, upw)) ** 2) * (1 if wide > 6 else np.minimum(1, sum(np.exp(-np.abs(((a_ - w_ + np.pi) % (2 * np.pi) - np.pi) / wide) ** 2.4) for w_ in {way, -way})))
                g += np.stack([k_ * np.sin(a_), -k_ * hang * np.clip(1 - t_ / .5, 0, 1) * np.ones((T, A)), k_ * np.cos(a_)], 2)
            maps.append(g)
        # the arm and the leg as a whole move over, and that goes on the bones so the hands and feet come along
        g = np.stack(maps); go = []
        for a_, b_ in ((2, 3), (4, 5)): k_ = float(g[a_, 8:18, :, 0].mean()); g[[a_, b_], :, :, 0] -= k_; go.append(round(k_ + (LEG if a_ == 4 else ARM).get(f"{s}{n}", 0), 4))
        print(sex, n, "out by", [round(float(np.abs(q).max()), 3) for q in g], "scoot", go, flush=True)
        out[s][n] = base64.b64encode(np.clip(np.round(g / STEP), -127, 127).astype(np.int8).tobytes()).decode(); out["arm"][s][n] = [*go, UP[n]]
# boobs and butts. those are too small and round for the map of the trunk, so they get their own: a picture of the front (or the back), as wide and tall as BOX says, in trunk lengths out from the hips.
# the shapes come from makehuman's targets.npz (the 1.1.1 one ubuntu ships, same numbers as the cc0 text files), third argument.
# c is the same thing with clothes over it. cloth goes straight across the middle and hangs off the bottom, it doesn't tuck in
NP = np.load(sys.argv[3], allow_pickle=False); BOX = {"b": (0, .52, .3, 1.02), "s": (0, .62, -.45, .5)}; H, WD = 24, 18; CUP = "breast/female-young-averagemuscle-averageweight-"
def packed(n):
    d = np.zeros_like(V); d[NP[f"targets/{n}.index"]] = NP[f"targets/{n}.vector"] * 1e-4; return d
PIECES = {"f": {"b1": [(CUP + "mincup-averagefirmness", 1.15)], "b2": [(CUP + "maxcup-averagefirmness", .8), (CUP + "maxcup-minfirmness", .2)], "s1": [("buttocks/buttocks-volume-decr", 1)], "s2": [("buttocks/buttocks-volume-incr", 1.7)]}, "m": {"s1": [("buttocks/buttocks-volume-decr", 1)], "s2": [("buttocks/buttocks-volume-incr", 1.5)]}}
out["box"] = {k: list(v) for k, v in BOX.items()}; out["h"] = H; out["w"] = WD
for s, sex in (("m", "male"), ("f", "female")):
    v0 = shape(sex, 0, 0) / 10; B0, J0 = bones(v0); a, b = B0["trunk"]; L = (b - a)[1]; mid = (a[2] + b[2]) / 2
    for n, l in PIECES[s].items():
        d = sum(packed(q) * k for q, k in l); x0, x1, y0, y1 = BOX[n[0]]; back = n[0] == "s"; on = np.zeros(len(V), bool); on[BODY] = True; on &= SIDE & (W["trunk"] + W["thigh"] > .3) & ((v0[:, 2] < mid) if back else (v0[:, 2] > mid)); i = np.nonzero(on)[0]; X = v0[i, 0] / L; Y = (v0[i, 1] - a[1]) / L; g = np.zeros((H, WD, 3))
        for y in range(H):
            for x in range(WD):
                e = ((X - x0 - (x1 - x0) * x / (WD - 1)) ** 2 + (Y - y0 - (y1 - y0) * y / (H - 1)) ** 2) / .018 ** 2; m = e.min(); z = np.exp(-(e - m) / 2); g[y, x] = (d[i] * z[:, None]).sum(0) / z.sum() * np.exp(-max(0, m - 4) / 8)
        g[:, 0, 0] = 0; edge = np.minimum(1, np.minimum(np.arange(H), np.arange(H)[::-1]) / 3)[:, None, None] * np.minimum(1, np.arange(WD)[::-1] / 3)[None, :, None]; g *= edge; c = g.copy()
        if n[-1] == "2":
            for y in range(H):
                top = np.abs(g[y, :, 2]).argmax(); c[y, :top, 2] = g[y, :top, 2] * .35 + g[y, top, 2] * .65; c[y, :top, 0] *= .5
            if not back:
                for y in range(H - 2, -1, -1): c[y, :, 2] = np.maximum(c[y, :, 2], c[y + 1, :, 2] * .86)      # hangs off
            c[:, :, 1] *= .45; g[:, :, 1] *= .6; K = np.array([.06, .24, .4, .24, .06])      # and it doesn't have hard edges
            for _ in range(2):
                w = np.pad(c, ((2, 2), (2, 2), (0, 0)), "reflect"); w = sum(K[i] * w[i:i + H] for i in range(5)); c = sum(K[i] * w[:, i:i + WD] for i in range(5))
            c *= edge * 1.12
        print(sex, n, "out by", np.abs(g).max((0, 1)).round(3)); out[s][n] = [base64.b64encode(np.clip(np.round(q / STEP), -127, 127).astype(np.int8).tobytes()).decode() for q in (g, c)]
json.dump(out, open(f"{OUT}/shapes.json", "w"), separators=(",", ":")); b = open(f"{OUT}/shapes.json", "rb").read(); print(len(b), "gz", len(zlib.compress(b, 9)))
