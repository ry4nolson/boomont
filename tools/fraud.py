"""fraud park was up in the corner of the map on a leftover piece of i-10. ryan: "this entire section of the map is in the wrong place". now it's where it goes, on the real i-10 southwest of town.
going out from town it's the big sign, fraud park, then badmonth, same order as the real ones. the football center's across the interstate from fraud park.
- the parking lots, the buildings, the trees, the pavement and the ground under them get picked up, turned to line up with i-10, and set down (`here`). web/fraud.js does the same math, so ROT in there has to match.
- badmonth scoots down the interstate and gets its own exit. fraud park takes over the old one. O and D in web/badmonth.js have to match BO and BD.
- the leftover i-10 up in the corner is gone, with its feeders and ramps. south minor goes straight through, and end of the world road comes down to the street behind where fraud park was. grass goes over the rest.
run it on web/map.json last, then ties.py and squeeze.py: python3 tools/fraud.py. running it twice changes nothing. needs numpy, scipy, shapely and pillow. meters, x east, y south."""
import base64, json, math, os, sys, zlib
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from shapely import contains_xy
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web")
M = json.load(open(f"{WEB}/map.json")); REAL = json.load(open(f"{WEB}/real.json")); R, N = M["roads"], M["names"]
if "Convenience Fee Road" in N: sys.exit("already done")
r1 = lambda v: round(float(v) * 10) / 10 + 0.0
pts = lambda r: list(zip(r["p"][::2], r["p"][1::2])); flat = lambda l: [r1(v) for q in l for v in q]
name = lambda r: N[r["n"]] if "n" in r else None
def num(n):
    if n not in N: N.append(n)
    return N.index(n)

# ---------------------------------------------------------------- where it was and where it goes
WO, WA, WB = (-3363.7, -2412.9), (.6691, -.7432), (.7432, .6691)      # the old spot: a runs up the old feeder, b runs away from it
O, D = (-2074.5, 3004.3), (.9247, -.3808); V = (-D[1], D[0])          # i-10 where the exit is: u toward town, v away from the interstate
SU, SV = -205, 140                                                   # a and b start here
was = lambda x, y: ((x - WO[0]) * WA[0] + (y - WO[1]) * WA[1], (x - WO[0]) * WB[0] + (y - WO[1]) * WB[1])
P = lambda u, v: (O[0] + D[0] * u + V[0] * v, O[1] + D[1] * u + V[1] * v)
uv = lambda x, y: ((x - O[0]) * D[0] + (y - O[1]) * D[1], (x - O[0]) * V[0] + (y - O[1]) * V[1])
def here(x, y): a, b = was(x, y); return P(a + SU, b + SV)
def back(x, y): u, v = uv(x, y); a, b = u - SU, v - SV; return WO[0] + WA[0] * a + WB[0] * b, WO[1] + WA[1] * a + WB[1] * b
FRONT, FAR, BACK = 76, -605, 565; FB = FRONT - SV                      # the street out front, the far side and the back, in u and v
BO, BD = (-2818.1, 3277.6), (.8075, -.5899); BV = (-BD[1], BD[0]); BP = lambda u, v: (BO[0] + BD[0] * u + BV[0] * v, BO[1] + BD[1] * u + BV[1] * v); buv = lambda q: ((q[0] - BO[0]) * BD[0] + (q[1] - BO[1]) * BD[1], (q[0] - BO[0]) * BV[0] + (q[1] - BO[1]) * BV[1])
GRID = Polygon([P(u, v) for u, v in ((FAR + 6, FRONT + 5), (-6, FRONT + 5), (-6, BACK - 6), (FAR + 6, BACK - 6))])

# ---------------------------------------------------------------- out with the leftover i-10
corner = lambda q: q[0] < -3100 and q[1] < -1200
def scrap(r):
    p = pts(r)
    if not all(corner(q) for q in p) or r.get("x") == "loop": return False
    return r["c"] in (0, 5) or name(r) == "Interstate Highway 10 South" or r["c"] == 3 and r.get("o") and name(r) == "South Major Drive" or name(r) == "End of the World Road" and p[0] == (-3239.2, -2891)
inlot = lambda q: -400 < was(*q)[0] < 175 and -170 < was(*q)[1] < 142
gone = [r for r in R if scrap(r)]; lots = [r for r in R if r["c"] == 7 and all(inlot(q) for q in pts(r)) and not scrap(r)]
park = next(r for r in R if pts(r)[0] == (-3512.6, -2039.1)); edge = next(r for r in R if pts(r)[-1] == (-3386.9, -2626.0))
print(len(gone), "pieces of i-10 out,", len(lots), "parking lot roads moving"); drop = {id(r) for r in gone + lots}; R[:] = [r for r in R if id(r) not in drop]
i = pts(park).index((-3511.3, -1990.5)); park["p"] = flat(pts(park)[i:]); i = pts(edge).index((-3224.1, -2516.0)); edge["p"] = flat(pts(edge)[:i + 1])
def soft(L, n=5):
    q = np.array(L, float); q = np.vstack([2 * q[0] - q[1], q, 2 * q[-1] - q[-2]]); o = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]): o += [tuple(map(r1, .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))) for t in np.linspace(0, 1, n, endpoint=False)]
    return o + [tuple(map(r1, L[-1]))]
minor = next(r for r in R if pts(r)[-1] == (-4113.1, -2371.1)); R.append({**{k: v for k, v in minor.items() if k != "p"}, "x": "fraud", "p": flat(soft([(-4066, -2175.2), (-4026, -2075), (-3981, -1990), (-3931.8, -1901.7)]))})
world = next(r for r in R if name(r) == "End of the World Road"); like = {k: v for k, v in world.items() if k not in ("p", "b")}
for l, b in (([(-3239.2, -2891), (-3218, -2866), (-3206, -2834.1), (-3200, -2790), (-3200, -2765)], 0), ([(-3200, -2765), (-3203, -2690)], 1), ([(-3203, -2690), (-3207, -2620), (-3214, -2565), (-3224.1, -2516)], 0)): R.append({**like, "x": "fraud", **({"b": 1} if b else {}), "p": flat(l if b else soft(l))})
M["stops"] = [q for q in M["stops"] if tuple(q) not in ((-3239.2, -2891), (-3155.8, -2891), (-2234.2, 3152.3), (-2136, 3390.8))]

# ---------------------------------------------------------------- badmonth, down the road a ways, with a new exit. this is badmonth.py's ramp. none of them start on the bend, a corner somebody turns at doesn't get smoothed out
R[:] = [r for r in R if name(r) not in ("Long Month Road", "Bad Day Drive", "No Refund Road")]
ease = lambda t: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, t))); BESIDE, TAPER, SPLIT, OUT, STEP = 10.6, 60, 130, 36.0, 10
I10 = [r for r in R if r["c"] == 0 and name(r) == "I 10" and r.get("x") == "stack" and len(r["p"]) > 150]; south = next(r for r in I10 if pts(r)[0][1] < pts(r)[-1][1]); north = next(r for r in I10 if r is not south)
for r in (south, north):                  # that bend was tight enough to throw you off it at 100, and there's an exit on both ends of it now
    p = pts(r); on = [i for i, q in enumerate(p) if -2760 < q[0] < -2380]
    for _ in range(8): p = [tuple((a + 2 * b + c) / 4 for a, b, c in zip(p[i - 1], p[i], p[i + 1])) if i in on else q for i, q in enumerate(p)]
    r["p"] = flat(p)
def ramp(own, start, off):
    p = pts(own); i = min(range(len(p)), key=lambda i: math.dist(p[i], start)); p = p[i:] if off else p[:i + 1][::-1]; side = 1 if off else -1; s = [0.0]
    for a, b in zip(p, p[1:]): s.append(s[-1] + math.dist(a, b))
    def on(u): i = next(i for i in range(len(p) - 1) if u <= s[i + 1]); t = (u - s[i]) / (s[i + 1] - s[i]); return tuple(p[i][k] + (p[i + 1][k] - p[i][k]) * t for k in (0, 1))
    def at(u, o): q, a, b = on(u), on(max(0, u - 10)), on(u + 10); d = math.dist(a, b) * side; return q[0] - o * (b[1] - a[1]) / d, q[1] + o * (b[0] - a[0]) / d
    cross = next(u / 2 for u in range(2, 1200) if (buv(on(u / 2))[0] > 0) != (buv(on(0))[0] > 0)); n = round(cross / STEP)
    line = [p[0]] + [at(cross * k / n, BESIDE * ease(cross * k / n / TAPER) + (OUT - BESIDE) * ease((cross * k / n - SPLIT) / (cross - 30 - SPLIT))) for k in range(1, n + 1)]
    line[-1] = BP(0, buv(line[-1])[1]); l = [tuple(map(r1, q)) for q in line]; l[0] = p[0]; aux = [round(TAPER * 0.45), SPLIT]
    if not off: l = l[::-1]; L = sum(math.dist(a, b) for a, b in zip(l, l[1:])); aux = [round(L - SPLIT), round(L - TAPER * 0.45)]
    r = {"c": 5, "w": 7, "k": 14737632, "o": 1, "x": "hook", "aux": aux, "p": flat(l)}; R.append(r); print("off" if off else "on", p[0], "to the street,", round(cross), "m"); return r, l[-1] if off else l[0]
def pair(a, b):                           # both ramps on one side come to the same corner
    (_, p), (r, q) = a, b; assert math.dist(p, q) < 2.5, (p, q); r["p"] = flat([p if v == q else v for v in pts(r)]); return p
BW = pair(ramp(south, (-2630.8, 3110.6), True), ramp(south, (-3092.9, 3444.1), False)); BE = pair(ramp(north, (-3069.7, 3461.0), True), ramp(north, (-2605.6, 3126.3), False)); print("badmonth's corners", BW, BE)
def street(nm, line, w=9, c=6, at=(), x="place", **k):      # pieces no longer than 90 meters, with a corner at everything in `at` that's on it
    o = [line[0]]
    for a, b in zip(line, line[1:]):
        L = math.dist(a, b); on = sorted((math.dist(a, q), q) for q in at if LineString([a, b]).distance(Point(q)) < 0.5 and 1 < math.dist(a, q) < L - 1); stop = [a] + [q for _, q in on] + [b]
        for e, f in zip(stop, stop[1:]): n = math.ceil(math.dist(e, f) / 90); o += [(e[0] + (f[0] - e[0]) * t / n, e[1] + (f[1] - e[1]) * t / n) for t in range(1, n)] + [f]
    R.append({"c": c, "w": w, "k": 14408406, "x": x, **({"n": num(nm)} if nm else {}), **k, "p": flat(o)})
def turn(P, u, v, r, k): return [P(u - r * math.sin((k + i / 6) * math.pi / 2), v - r * math.cos((k + i / 6) * math.pi / 2)) for i in range(7)]
def block(P, F, far, end, r, mid=()): return [F, *mid] + turn(P, far + r, FRONT + r, r, 0) + turn(P, far + r, end - r, r, 1) + turn(P, -r, end - r, r, 2) + [F]
F, MID, r = BP(0, FRONT), -204, 26; m0, m1 = BP(MID, FRONT), BP(MID, 334)
street("Long Month Road", [BW, BP(0, -10), BE, F], 10, 4); street("Bad Day Drive", block(BP, F, -432, 334, r), at=(m0, m1)); street("No Refund Road", [m0, BP(MID, 205), m1], 8)
M["stops"] += [flat([q]) for q in (BW, BE, m0, m1)]

# ---------------------------------------------------------------- fraud park's streets. the lots tie into them
W, E = (-2095.8, 2952.6), (-2060.8, 3037.6); assert any(W in pts(r) for r in R) and any(E in pts(r) for r in R)
GATE = tuple(map(r1, P(0, -97.4))); F = P(0, FRONT); ties = []
def tie(a, b): q = tuple(map(r1, P(a + SU, b + SV))); ties.append(q); return q
for r in lots:
    p = pts(r); q = [was(*v) for v in p]
    if min(b for _, b in q) < -120 and max(b for _, b in q) < -58: continue      # the little loop by the feeder. there's no room for it
    if all(b > FB for _, b in q): R.append({**r, "p": flat([here(*v) for v in p])}); continue
    l = [here(*v) for v, (_, b) in zip(p, q) if b > FB]; j = next(i for i in range(len(q) - 1) if (q[i][1] > FB) != (q[i + 1][1] > FB)); (a0, b0), (a1, b1) = q[j], q[j + 1]; e = tie(a0 + (a1 - a0) * (FB - b0) / (b1 - b0), FB); R.append({**r, "p": flat([e] + l if q[0][1] < FB else l + [e])})
lane = lambda *l: R.append({"c": 7, "w": 6, "k": 14408406, "x": "fraud", "p": flat(l)})
for r in [r for r in R if r["c"] == 7 and any(math.dist(q, here(*v)) < 0.2 for q in (pts(r)[0], pts(r)[-1]) for v in ((-3246.2, -2495.5), (-3308.0, -2552.7))) and len(r["p"]) == 4]:      # two of them went out to the street on the town side
    q = min(pts(r), key=lambda q: uv(*q)[0]) ; r["p"] = flat([q, tie(-SU, uv(*q)[1] - SV)])
q = min((v for r in lots for v in pts(r)), key=lambda v: math.dist(was(*v), (-377, 139))); lane(here(*q), tie(FAR - SU, was(*q)[1]))
lane(tie(-SU, 245), P(108 + SU, 245 + SV), P(96 + SU, 257 + SV), tie(96, BACK - SV))      # by the barns
STAGE = tie(-305, BACK - SV); lane(STAGE, P(-305 + SU, 380 + SV))
street("Convenience Fee Road", [GATE, W, P(0, -10), E, F], 10, 4, x="fraud"); street("Sold Out Drive", block(P, F, FAR, BACK, 16), at=ties, x="fraud")
for q in ties: assert any(q in pts(r) for r in R if name(r) == "Sold Out Drive"), q

n = 0                                     # the buildings. the barn by the tracks and everything on wespark stay, and the ticket shack that was by the feeder is gone
for b in list(M["buildings"]):
    q = [was(*v) for v in pts(b)]; a0, a1, b0, b1 = min(v[0] for v in q), max(v[0] for v in q), min(v[1] for v in q), max(v[1] for v in q)
    if a0 > -310 and a1 < 0 and b0 > -140 and b1 < -90: M["buildings"].remove(b)
    elif a0 > -395 and a1 < 195 and b0 > 90 and b1 < 392: b["p"] = flat([here(*v) for v in pts(b)]); n += 1
print(n, "buildings moved. first corners:", {k: tuple(map(r1, here(*q))) for k, q in {"pavilion": (-3282.8, -1989.1), "bull": (-2994.5, -2242.7), "more bull": (-3042.8, -2367.1), "fan": (-3396.6, -2368.9)}.items()})
M["bounds"][3] = 3850; M["boundary"] = [[v if v != 3700 else 3850 for v in l] for l in M["boundary"]]
used = {r["n"] for r in R if "n" in r}; M["names"] = [s if i in used else "" for i, s in enumerate(N)]
json.dump(M, open(f"{WEB}/map.json", "w"), separators=(",", ":"), ensure_ascii=False)
if len(sys.argv) > 1: print("just the map"); sys.exit()

# ---------------------------------------------------------------- the ground. it's one picture, so read all of it once and always copy out of the old one
S, PXM = 2048, 0.75; X0, Y0 = REAL["x"], REAL["y"]; path = lambda i, j: f"{WEB}/p/{i}_{j}.webp"; NI, NJ = 6, 5
OLD = np.zeros((NJ * S, NI * S, 3), np.uint8)
for i in range(NI):
    for j in range(NJ): OLD[j * S:j * S + S, i * S:i * S + S] = np.asarray(Image.open(path(i, j)).convert("RGB"))
NEW = OLD.copy(); touched = set(); rng = np.random.default_rng(409); PV = REAL["pave"]; BITS = np.unpackbits(np.frombuffer(zlib.decompress(base64.b64decode(PV["d"])), np.uint8))[:PV["w"] * PV["h"]].reshape(PV["h"], PV["w"]); BN = BITS.copy()
T = REAL["trees"]; raw = np.frombuffer(zlib.decompress(base64.b64decode(T["d"])), np.uint8).reshape(-1, 3); TX = np.empty(len(raw)); TY = np.empty(len(raw)); o = 0
for key, n in T["i"]: i, j = map(int, key.split(",")); TX[o:o + n] = (i + (raw[o:o + n, 0] + .5) / 256) * 250; TY[o:o + n] = (j + (raw[o:o + n, 1] + .5) / 256) * 250; o += n
keep = np.ones(len(raw), bool); more = []
def lift(area, src, dst=None, soft=9, trees=True, shade=None):      # inside `area` the ground's whatever used to be at src(x, y). dst goes the other way, and the trees ride along on it
    x0, y0, x1, y1 = area.buffer(soft * 2).bounds; c0, r0, c1, r1_ = max(0, int((x0 - X0) / PXM)), max(0, int((y0 - Y0) / PXM)), min(NI * S, int((x1 - X0) / PXM)), min(NJ * S, int((y1 - Y0) / PXM)); xs, ys = np.meshgrid(X0 + (np.arange(c0, c1) + .5) * PXM, Y0 + (np.arange(r0, r1_) + .5) * PXM)
    a = contains_xy(area, xs, ys).astype(np.float32); a = np.clip((gaussian_filter(a, soft / PXM / 2) + gaussian_filter(rng.standard_normal(a.shape).astype(np.float32), 5) * 1.4 * (soft > 3) - 0.5) * 3 + 0.5, 0, 1); sx, sy = src(xs, ys); co = [(sy - Y0) / PXM - .5, (sx - X0) / PXM - .5]
    b0, b1, d0, d1 = max(0, int(co[0].min()) - 2), int(co[0].max()) + 3, max(0, int(co[1].min()) - 2), int(co[1].max()) + 3; cut = NEW if shade == "new" else OLD; cut = cut[b0:b1, d0:d1].astype(np.float32); co = [co[0] - b0, co[1] - d0]
    px = np.stack([map_coordinates(cut[..., k], co, order=3, mode="reflect") for k in range(3)], -1).clip(0, 255); k = a[..., None]; q = NEW[r0:r1_, c0:c1]; q[:] = (q * (1 - k) + px * k + .5).astype(np.uint8)
    for i in range(c0 // S, (c1 - 1) // S + 1):
        for j in range(r0 // S, (r1_ - 1) // S + 1): touched.add((i, j))
    C = PV["c"]; gc, gr = np.arange(max(0, int((x0 - PV["x"]) / C)), min(PV["w"], int((x1 - PV["x"]) / C))), np.arange(max(0, int((y0 - PV["y"]) / C)), min(PV["h"], int((y1 - PV["y"]) / C))); gx, gy = np.meshgrid(PV["x"] + (gc + .5) * C, PV["y"] + (gr + .5) * C); on = contains_xy(area, gx, gy); sx, sy = src(gx, gy); si, sj = ((sx - PV["x"]) / C).astype(int).clip(0, PV["w"] - 1), ((sy - PV["y"]) / C).astype(int).clip(0, PV["h"] - 1); sub = BN[gr[0]:gr[-1] + 1, gc[0]:gc[-1] + 1]; sub[on] = BITS[sj, si][on]
    keep[contains_xy(area, TX, TY)] = False
    if dst: tx, ty = dst(TX, TY); on = contains_xy(area, tx, ty); more.extend(zip(tx[on], ty[on], raw[on, 2]))
Q = lambda *l: Polygon([P(*q) for q in l]); A = lambda *l: Polygon([(WO[0] + WA[0] * a + WB[0] * b, WO[1] + WA[1] * a + WB[1] * b) for a, b in l])
slide = lambda dx, dy: (lambda x, y: (x + dx, y + dy), lambda x, y: (x - dx, y - dy))
FIELD = -3685, -3075, 2675, 2990            # plain grass, for covering things up
def grass(a0, a1, b0, flip): return lambda x, y: (lambda a, b: (np.clip(FIELD[1] - (a - a0) if flip else FIELD[0] + (a - a0), FIELD[0] - 20, FIELD[1] + 20), np.clip(FIELD[2] + b - b0, FIELD[2] - 20, FIELD[3] + 20)))(*was(x, y))
def over(q, dx, dy, soft=4): f, g = slide(dx, dy); lift(q, f, None, soft)
box = lambda x0, y0, x1, y1: Polygon([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
over(LineString([(-3562, 3567), (-3400, 3567), (-3250, 3560), (-2350, 3521), (-1772, 3497)]).buffer(9), 0, -30)          # a dirt road that goes right through where all this is
over(box(-2205, 2925, -2078, 3030), 80, -170)                                                                                         # somebody's house by the ramp
# up in the corner: a field where the park was, then the interstate, in pieces, with the woods next to it grown over some
lift(A((-396, -62), (194, -62), (194, 392), (45, 392), (45, 430), (-396, 430)), lambda x, y: here(x, y), None, shade="new")
def mirror(e): f = lambda x, y: (lambda a, b: (WO[0] + WA[0] * a + WB[0] * (2 * e - b), WO[1] + WA[1] * a + WB[1] * (2 * e - b)))(*was(x, y)); return f, f
WEST, EAST, IN, MIDDLE = -272, -58, -114, -190
for a0, a1 in ((-1700, -640), (-400, 215), (345, 600)):          # what's next to it on each side grows in to the middle
    e = EAST if a0 == -400 else IN; lift(A((a0, WEST + 2), (a1, WEST + 2), (a1, MIDDLE + 14), (a0, MIDDLE + 14)), *mirror(WEST), 5, shade="new"); lift(A((a0, MIDDLE), (a1, MIDDLE), (a1, e - 2), (a0, e - 2)), *mirror(e), 5, shade="new")
for a0, a1, b1 in ((-680, -370, -100), (195, 365, EAST)): lift(A((a0, WEST), (a1, WEST), (a1, b1), (a0, b1)), grass(a0, a1, WEST, 0), None, 22)      # but not a second south minor or a second creek
lift(Q((FAR - 4, FRONT - 6), (5, FRONT - 6), (5, BACK + 4), (FAR - 4, BACK + 4)), back, here, 6)                                       # and the park goes down
def lot(da, db): return lambda x, y: (lambda q: back(*P(uv(*q)[0] + da, uv(*q)[1] + db)))((x, y))
B_ = lambda a0, a1, b0, b1: Q(*((a + SU, b + SV) for a, b in ((a0, b0), (a1, b0), (a1, b1), (a0, b1))))
lift(B_(8, 122, 36, 142), lot(-86, 244), None, 3); lift(B_(8, 128, 140, 262), lot(-86, 140), None, 3); lift(B_(52, 118, 394, 432), lot(-80, -30), None, 3)                                   # the real roofs were in the picture. ours stands on top of that, so it's just pavement
print(len(touched), "ground pictures changed")

busy = unary_union([LineString(pts(r)).buffer(r["w"] / 2 + (9 if r["c"] in (0, 5) else 3)) for r in R if r["c"] <= 7] + [Polygon(pts(b)).buffer(3) for b in M["buildings"] if len(b["p"]) >= 6]); K = Polygon([BP(u, v) for u, v in ((-446, 60), (8, 60), (8, 348), (-446, 348))])
I = np.nonzero(keep)[0]; near = ((TX[I] < -2700) & (TY[I] < -1200)) | ((TX[I] < -1700) & (TY[I] > 2500)); bad = near & (contains_xy(busy, TX[I], TY[I]) | contains_xy(K, TX[I], TY[I])); I = I[~bad]
more = [q for q in more if not busy.contains(Point(q[0], q[1]))]; X = np.append(TX[I], [q[0] for q in more]); Y = np.append(TY[I], [q[1] for q in more]); Z = np.append(raw[I, 2], [q[2] for q in more]); print("trees", len(raw), "to", len(X))
ci, cj = np.floor(X / 250).astype(int), np.floor(Y / 250).astype(int); lst, buf, prev = [], bytearray(), None
for i in np.lexsort((cj, ci)):
    key = f"{ci[i]},{cj[i]}"
    if key != prev: lst.append([key, 0]); prev = key
    lst[-1][1] += 1; buf += bytes((min(255, int((X[i] / 250 - ci[i]) * 256)), min(255, int((Y[i] / 250 - cj[i]) * 256)), int(Z[i])))
REAL["trees"] = {"i": lst, "d": base64.b64encode(zlib.compress(bytes(buf), 9)).decode()}; PV["d"] = base64.b64encode(zlib.compress(np.packbits(BN.reshape(-1)).tobytes(), 9)).decode(); json.dump(REAL, open(f"{WEB}/real.json", "w"), separators=(",", ":"))
far = Image.open(f"{WEB}/far.webp").convert("RGB")
for i, j in sorted(touched):
    q = NEW[j * S:j * S + S, i * S:i * S + S]; Image.fromarray(q).save(path(i, j), quality=66, method=5); d = np.abs(q.astype(np.int16) - OLD[j * S:j * S + S, i * S:i * S + S]).max(-1) > 0; small = Image.fromarray(q).resize((S // 8, S // 8), Image.BOX); far.paste(small, (i * S // 8, j * S // 8), Image.fromarray((d * 255).astype(np.uint8)).resize((S // 8, S // 8), Image.BOX))
far.save(f"{WEB}/far.webp", quality=75, method=6); print("far.webp", os.path.getsize(f"{WEB}/far.webp"))
