"""roads that just end. ryan: "do another pass on roads that just end. like mlk". every street that quit for no reason goes somewhere now: mlk runs on down to
cardinal with an interchange, and goes both ways up north. downtown streets cross the tracks. stubs meet the next street over. where the map stops, there's a road along the edge that ties
the ends together, and the interstate has a turnaround. a real dead end with houses around it stays, and so does the one that's a joke.
run it on web/map.json last, after college.py, then ties.py: python3 tools/ends.py. it says what still ends. running it twice changes nothing. needs numpy and shapely. meters, x east, y south."""
import base64, collections, json, math, os, sys, zlib
import numpy as np
from shapely import contains_xy, prepare
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web")
m = json.load(open(f"{WEB}/map.json")); R, N, B = m["roads"], m["names"], m["buildings"]
if any(r.get("x") == "ends" for r in R): sys.exit("already done")
r1 = lambda v: round(float(v) * 10) / 10 + 0.0
pts = lambda r: list(zip(r["p"][::2], r["p"][1::2])); flat = lambda l: [r1(v) for q in l for v in q]
def name(r): return N[r["n"]] if "n" in r else None
def num(n):
    if n not in N: N.append(n)
    return N.index(n)
def road(c, w, line, nm=None, **k): r = {"c": c, "w": w, "k": 14408406, "x": "ends", **k, "p": flat(line)}; r.update({"n": num(nm)} if nm else {}); R.append(r); return r
def ending(q, d=1.5):                     # the road that quits here, turned around so this is its last point
    r = min((r for r in R if r["c"] <= 6), key=lambda r: min(math.dist(pts(r)[0], q), math.dist(pts(r)[-1], q))); p = pts(r); e = 0 if math.dist(p[0], q) < math.dist(p[-1], q) else -1; assert math.dist(p[e], q) < d, (q, p[e]); return r, p[e]
def corner(q, only):                      # everything here gets a corner at q
    n = 0
    for r in R:
        if r["c"] in (0, 1) or r["c"] > 8 or not only(r): continue
        p = pts(r)
        if q in p: n += 1; continue
        d, i = min((LineString([a, b]).distance(Point(q)), i) for i, (a, b) in enumerate(zip(p, p[1:])))
        if d < 0.3: p.insert(i + 1, q); r["p"] = flat(p); n += 1
    return n
def hit(a, b, far=60):                    # the first street on the way from a through b, with a corner put there
    L = math.dist(a, b); ray = LineString([(a[0] + (b[0] - a[0]) * 2 / L, a[1] + (b[1] - a[1]) * 2 / L), (a[0] + (b[0] - a[0]) * (1 + far / L), a[1] + (b[1] - a[1]) * (1 + far / L))]); got = []
    for r in R:
        if r["c"] > 7 or r["c"] in (0, 1, 5): continue
        x = ray.intersection(LineString(pts(r))); got += [(Point(a).distance(q), (r1(q.x), r1(q.y)), r) for q in getattr(x, "geoms", [x]) if q.geom_type == "Point"]
    d, q, r = min(got, key=lambda g: g[0]); near = min(pts(r), key=lambda v: math.dist(v, q)); q = near if math.dist(near, q) < 5 else q; assert corner(q, lambda o: True) >= 1, q; return q
TOWNS = sorted(t for t in os.listdir(f"{WEB}/towns") if os.path.isdir(f"{WEB}/towns/{t}"))
solid = [(Polygon(list(zip(b["p"][::2], b["p"][1::2]))).buffer(0), b) for b in B + [b for t in TOWNS for b in json.load(open(f"{WEB}/towns/{t}/map.json"))["buildings"]] if len(b["p"]) >= 6]
def clear(line, w, what):
    g = LineString(line).buffer(w / 2 + 1); l = [b for q, b in solid if q.intersects(g)]
    for b in l: print("LOOK a building's in the way of", what, b["p"][:2], b.get("lm"))
def on(q, *via, to=None, far=60, c=None, w=None):      # carry a street on from where it quit, through via, till it runs into something (or to one spot)
    r, q = ending(q); line = [q, *via[:-1]] if to is None else [q, *via]; end = to if to else hit(line[-1], via[-1], far)
    if to: assert corner(to, lambda o: True) >= 1, to
    line.append(end); clear(line, w or r["w"], name(r)); road(c or r["c"], w or r["w"], line, **({"nm": name(r)} if name(r) else {})); m["stops"].append(list(end)); print(name(r) or "a street", q, "to", end)
def trim(q):                              # a few meters past the last corner and nothing there. back to the corner
    r, q = ending(q); p = pts(r); n = collections.Counter(v for o in R if o["c"] <= 7 for v in pts(o)); p = p if p[-1] == q else p[::-1]
    while len(p) > 1 and n[p[-1]] < 2: p.pop()
    if len(p) > 1: r["p"] = flat(p)
    else: R.remove(r)
    print("trimmed", name(r), q)
def cut_x(r, x, keep):                    # stop a road at this x and keep one side of it
    p = pts(r); i = next(i for i, (a, b) in enumerate(zip(p, p[1:])) if (a[0] - x) * (b[0] - x) <= 0); a, b = p[i], p[i + 1]; t = (x - a[0]) / (b[0] - a[0]); q = (r1(x), r1(a[1] + (b[1] - a[1]) * t)); r["p"] = flat([q] + p[i + 1:] if keep(p[-1][0]) else p[:i + 1] + [q]); return q

# ---------------------------------------------------------------- mlk
# up north it was one way from gladys on, because the other half got cut out with the street it was on. now it's both ways, over i-10 to sweetgum
up = [r for r in R if name(r) == "Martin Luther King Junior Parkway" and r.get("o") and min(r["p"][1::2]) < -310]; assert len(up) == 6, len(up)
for r in up: r.pop("o"); r["c"], r["w"] = 2, 13.6; r.pop("s", None)
for r in [r for r in R if len(r["p"]) == 4 and set(pts(r)) == {(-879.1, -671.6), (-878.0, -700.0)}] + [r for r in R if (-878.0, -700.0) in pts(r) and r not in up]: r["w"] = 10.2
# down south it turned into a two lane and quit by the refinery fence. now it's mlk all the way to cardinal
OLD = next(r for r in R if name(r) == "Refinery Road"); p = pts(OLD); p = p if p[0][1] < p[-1][1] else p[::-1]; TOP, END = p[0], p[-1]; AL = (615.0, 2066.0); al = min(p, key=lambda q: math.dist(q, AL)); J = num("South Martin Luther King Junior Parkway")
def line_(L, n=8):                        # soft through all of them
    q = np.array(L, float); q = np.vstack([2 * q[0] - q[1], q, 2 * q[-1] - q[-2]]); o = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]): o += [tuple(map(r1, .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))) for t in np.linspace(0, 1, n, endpoint=False)]
    return o + [tuple(map(r1, L[-1]))]
i = p.index(next(q for q in p if abs(q[1] - 2170.9) < 1)); WBR, EBR = (654.7, 2352.0), (654.1, 2436.0)      # corners on the two ramps, so you can get on and off here
M_ = p[:i + 1] + line_([p[i], (668.5, 2205), (668, 2250), (661, 2310), WBR])[1:] + line_([WBR, (653.5, 2394), EBR], 4)[1:]; R.remove(OLD); road(2, 23.8, M_, "South Martin Luther King Junior Parkway"); clear(M_, 23.8, "mlk")
for q in (WBR, EBR): assert corner(q, lambda r: r.get("x") != "ends") == 1, q; m["ctrls"].append({"x": q[0], "y": q[1], "a": 0.0}); m["signals"].append([*q, len(m["ctrls"]) - 1])
a = min(M_, key=lambda q: abs(q[1] - 2215)); road(3, 10.2, line_([a, (683, 2229), (693, 2246), END], 4), "Refinery Road"); m["stops"].append(list(a))

# ---------------------------------------------------------------- downtown, over the tracks
def join(a, b, **k): ra, a = ending(a); rb, b = ending(b); assert ra is not rb; n = math.ceil(math.dist(a, b) / 110); l = [tuple(r1(a[i] + (b[i] - a[i]) * t / n) for i in (0, 1)) for t in range(n + 1)]; clear(l, ra["w"], name(ra)); road(ra["c"], ra["w"], l, **({"nm": name(ra)} if name(ra) else {}), **k)
for a, b in (((362.9, 998.8), (379.2, 1017.6)), ((530.4, 856.0), (539.9, 866.5)), ((615.2, 781.3), (627.0, 794.1)), ((769.0, 626.0), (793.8, 655.1))): join(a, b)

# ---------------------------------------------------------------- streets that quit a little short of the next one
on((-3477.1, -1630.5), (-3427, -1586)); on((-3136.9, 1021.0), (-3135, 970)); on((-2550.0, 1084.0), (-2581, 1040), to=(-2594, 994)); on((-2132.7, 1009.7), (-2199, 1023), far=30)
on((-2594.0, -722.4), (-2554, -722)); on((-2593.1, -634.9), (-2553, -635)); join((-1998.0, 830.2), (-1993.6, 770.1))
on((-737.4, 524.0), (-691, 523)); on((-612.1, 1058.8), (-606, 1115), (-604, 1160)); on((-453.5, 1582.4), (-454, 1522)); on((-140.2, 1021.4), (-179, 1056)); on((50.2, -663.8), (64, -650), (108, -648), (131, -648))
r, a = ending((-1057.3, 695.5)); BK = -1091.0; road(6, 7.5, [a, (BK, 695.5)], "Angelina Street"); r, b = ending((-1090.2, 588.0)); road(6, 7.5, [b, (BK, 588.0)], "Pecos Street"); r, c = ending((-1089.2, 477.3)); road(6, 7.5, [c, (BK, 477.3)], "South Street")
for l in ([(BK, 695.5), (BK, 588.0)], [(BK, 588.0), (BK, 530.0), (BK, 477.3)]): clear(l, 7.5, "back side"); road(6, 7.5, l, "Back Side Street")
for q in ((-2796.6, -578.7), (-1563.1, -1023.5), (706.4, 719.9)): trim(q)

# ---------------------------------------------------------------- the edge of the map
for q in ((-4600.0, -936.8), ): R.remove(ending(q)[0])      # a piece of road in a field that nothing went to
def edge(nm, line, c=4, w=9, wet=()):      # cut to 100 meter pieces, a bridge where it's wet
    o = [line[0]]
    for a, b in zip(line, line[1:]): n = math.ceil(math.dist(a, b) / 100); o += [tuple(r1(a[i] + (b[i] - a[i]) * t / n) for i in (0, 1)) for t in range(1, n)] + [b]
    clear(o, w, nm)
    for a, b in zip(o, o[1:]): road(c, w, [a, b], nm, s=0, **({"b": 1} if any(min(a[0], b[0]) < x < max(a[0], b[0]) for x in wet) else {}))
def across(q, i, v):                      # the road that runs off the map at q quits at this line now (i 0: x = v, 1: y = v)
    r, q = ending(q); p = pts(r); p = p if p[-1] == q else p[::-1]
    while len(p) > 1 and abs(p[-2][i]) > abs(v): p.pop()
    a, b = p[-2], p[-1]; t = (v - a[i]) / (b[i] - a[i]); e = [0, 0]; e[i] = r1(v); e[1 - i] = r1(a[1 - i] + (b[1 - i] - a[1 - i]) * t); p[-1] = tuple(e); r["p"] = flat(p if pts(r)[-1] == q else p[::-1]); m["stops"].append(e); return tuple(e)
W_ = [across(q, 0, -4585.0) for q in ((-4600.0, 1300.0), (-4600.0, 330.0), (-4600.0, -246.8))]; edge("Edge of Town Road", W_)
N_ = [across(q, 1, -2891.0) for q in ((-4122, -2900.0), (-3231.3, -2900.0), (-3147.9, -2900.0))]; edge("End of the World Road", N_, wet=(-3481.7, -3539.1, -3510))
b = next(b for b in B if b["p"][:2] == [-570.8, -2872.6]); b["p"] = [r1(v + 2.5 * (i % 2)) for i, v in enumerate(b["p"])]      # scoot over
E_ = [across(q, 1, -2891.0) for q in ((-2272, -2900.0), (-961, -2900.0), (-550, -2900.0), (-366, -2900.0), (153, -2900.0))]; edge("End of the World Road", [E_[0], (-1355.0, -2889.0), (-1285.0, -2860.0), (-1130.0, -2862.0), (-1040.0, -2891.0), *E_[1:]], wet=(-230, -140, -47, 38))

# ---------------------------------------------------------------- where the interstate runs off the map
def lane(q, d=2): r, q = ending(q, d); p = pts(r); return r, p if p[-1] == q else p[::-1]
def bulb(out, back, u, rad=28):           # one side comes in, swings wide, and goes back out the other side. u meters back from the edge
    ro, po = lane(out); rb, pb = lane(back); e = np.array(po[-1]); d = e - np.array(po[-2]); d /= np.hypot(*d); mid = (np.array(po[-1]) + np.array(pb[-1])) / 2; s = np.array([-d[1], d[0]]); s = s if (e - mid) @ s > 0 else -s
    def back_to(r, p): 
        while (np.array(p[-2]) - mid) @ d > -u - 12: p.pop()
        a, b = np.array(p[-2]), np.array(p[-1]); t = (-u - (a - mid) @ d) / ((b - a) @ d); q = tuple(map(r1, a + (b - a) * t)) if t < 1 else p[-1]; p[-1] = q; r["p"] = flat(p if r is ro else p[::-1]); return q
    A, B_ = back_to(ro, po), back_to(rb, pb); at = lambda x, y: tuple(map(r1, mid + d * (x - u) + s * y)); C = u - rad - 12
    ring = [at(C + rad * math.sin(t), rad * math.cos(t)) for t in np.linspace(-.25, math.pi + .25, 15)]; g = abs((np.array(A) - mid) @ s); L = [A, at(C * .45, g + 4), *ring, at(C * .45, -g - 4), B_]
    clear(L, 9, "a turnaround"); road(5, 9, line_(L, 3), o=1, s=0); print("turnaround", A, B_)
r = next(r for r in R if pts(r) == [(-4600.0, -1278.1), (-4600.0, -1274.4)]); R.remove(r); r = next(r for r in R if r["c"] == 5 and pts(r)[0] == (-4600.0, -1274.4)); r["p"] = flat([(-4474.2, -1422.0), (-4428.0, -1454.0), pts(r)[-1]])
R.remove(next(r for r in R if r["c"] == 7 and (-4511.0, -1347.0) in pts(r)))      # a dirt lane off that ramp that quit in the weeds
bulb((-4600.0, -1308.8), (-4600.0, -1278.1), 137, 24); bulb((-3420.0, 3700.0), (-3398.0, 3718.0), 182)
for q in ((3400.0, -900.0), (3400.0, -930.0)):      # the big bridge comes down past the last street in ernge and turns around on the ground
    r, p = lane(q); r.pop("b", None); o = next(o for o in R if o.get("up") and p[0] in pts(o)); l = pts(o); f = l[-1] == p[0]; l = l if f else l[::-1]; k = next(i for i, v in enumerate(l) if v[0] > 2960); o["p"] = flat(l[:k + 1] if f else l[:k + 1][::-1]); p = l[k:] + p[1:]; r["p"] = flat(p if f else p[::-1])
bulb(*[q for q in ((3400.0, -900.0), (3400.0, -930.0)) if pts(lane(q)[0])[-1] == q], *[q for q in ((3400.0, -900.0), (3400.0, -930.0)) if pts(lane(q)[0])[0] == q], 105)
def cutend(q, to): r, p = lane(q); f = pts(r)[-1] == p[-1]; p = p[:p.index(to) + 1]; r["p"] = flat(p if f else p[::-1])
cutend((-3176.1, -2900.0), (-3235.4, -2832.8)); cutend((-3204.2, -2900.0), (-3258.2, -2838.4))      # north, it lets you off on the feeder and picks you up from the other one
def spot(a, b, t): return tuple(r1(a[i] + (b[i] - a[i]) * t) for i in (0, 1))
q = spot((-3206.0, -2834.1), N_[2], .72); assert corner(q, lambda r: r["c"] == 4) == 1; road(5, 8, line_([(-3235.4, -2832.8), (-3207, -2862), q], 5), o=1, s=0)
q = spot(N_[1], (-3280.4, -2844.4), .25); assert corner(q, lambda r: r["c"] == 4) == 1; road(5, 8, [q, (-3258.2, -2838.4)], o=1, s=0)

# ---------------------------------------------------------------- the towns
T = {}
def town(t, q=None):
    d = T.setdefault(t, json.load(open(f"{WEB}/towns/{t}/map.json"))); assert q is None or any(q in pts(r) for r in d["roads"]), (t, q); return q if q else d
def link(a, *l, c, w, nm): edge(nm, line_([a, *l], 4), c, w)
link(town("noperland", (-596.9, 2231.8)), (-579, 2270), (-581, 2345), town("noperland", (-625.6, 2410.0)), c=2, w=13.6, nm="North Twin City Highway")
q = (-507.0, 2760.0); assert corner(q, lambda r: True) == 1; edge("South 14th Street", line_([town("noperland", (-577.4, 2736.4)), (-552, 2757), (-528, 2762), q], 4)); m["stops"].append(list(q))
q = min((v for r in R if name(r) == "East Cardinal Drive" for v in pts(r)), key=lambda v: math.dist(v, (194.8, 2472.5))); edge("Llano Street", line_([town("portnachos", (128.0, 2703.5)), (150, 2610), (180, 2530), q], 4)); m["stops"].append(list(q))
edge("North Main Street", line_([town("avoider-south", (1953.5, -82.3)), (1985, -40), (2060, -34), (2140, -66), town("ernge", (2189.9, -78.8))], 4), 3, 10)
r = next(r for r in R if (2744.1, -1878.0) in pts(r)); p = pts(r); k = p.index((2744.1, -1878.0)); r["p"] = flat(p[k:]); road(6, 7.5, p[:k + 1], "Erie Street", s=0); edge("Erie Street", [p[k], town("ernge", (2732.7, -1146.9))], 6, 7.5); trim((2719.1, -2900.0))      # a neighborhood out past ernge that nothing went to
def short(t, end, to):                    # a town's road that stuck out past its last corner
    d = town(t); r = next(r for r in d["roads"] if end in pts(r)); p = pts(r); f = p[-1] == end; p = p if f else p[::-1]; g = LineString(p); k = min(range(len(p)), key=lambda i: math.dist(p[i], to)); assert math.dist(p[k], to) < 1, (p, to); p = p[:k + 1]; r["p"] = flat(p if f else p[::-1])
short("lumberton", (-3021.7, -4112.2), (-2954.1, -4098.2)); short("portanger", (793.5, 3474.3), (834.4, 3507.5))
for t in ("lumberton", "portanger"): json.dump(T[t], open(f"{WEB}/towns/{t}/map.json", "w"), separators=(",", ":"), ensure_ascii=False)
json.dump(m, open(f"{WEB}/map.json", "w"), separators=(",", ":"), ensure_ascii=False)

# ---------------------------------------------------------------- the ground. trees that'd be standing in a new road come out, and out in the country the photo's got pale dirt the game takes for a parking lot
RL = json.load(open(f"{WEB}/real.json")); CH, P = 250, RL["pave"]; mine = [r for r in R if r.get("x") == "ends"]; way = unary_union([LineString(pts(r)).buffer(r["w"] / 2 + 4.5) for r in mine]); prepare(way)
raw = np.frombuffer(zlib.decompress(base64.b64decode(RL["trees"]["d"])), np.uint8).reshape(-1, 3); o, lst, buf = 0, [], bytearray()
for key, n in RL["trees"]["i"]:
    i, j = map(int, key.split(",")); t = raw[o:o + n]; o += n; t = t[~contains_xy(way, (i + (t[:, 0] + .5) / 256) * CH, (j + (t[:, 1] + .5) / 256) * CH)]
    if len(t): lst.append([key, len(t)]); buf += t.tobytes()
print("trees out of the road", len(raw) - len(buf) // 3); RL["trees"] = {"i": lst, "d": base64.b64encode(zlib.compress(bytes(buf), 9)).decode()}
bits = np.unpackbits(np.frombuffer(zlib.decompress(base64.b64decode(P["d"])), np.uint8))[:P["w"] * P["h"]].reshape(P["h"], P["w"]).copy()
for r in mine:
    if r["c"] != 5 and name(r) not in ("Edge of Town Road", "End of the World Road", "Erie Street", "Llano Street"): continue
    g = LineString(pts(r)).buffer(95).difference(unary_union([q for q, b in solid if q.distance(LineString(pts(r))) < 120]).buffer(20)); x0, y0, x1, y1 = g.bounds
    c, w = np.meshgrid(np.arange(max(0, int((x0 - P["x"]) / P["c"])), min(P["w"], int((x1 - P["x"]) / P["c"]) + 1)), np.arange(max(0, int((y0 - P["y"]) / P["c"])), min(P["h"], int((y1 - P["y"]) / P["c"]) + 1)))
    if c.size: k = contains_xy(g, P["x"] + (c + .5) * P["c"], P["y"] + (w + .5) * P["c"]); bits[w[k], c[k]] = 0
P["d"] = base64.b64encode(zlib.compress(np.packbits(bits.reshape(-1)).tobytes(), 9)).decode(); json.dump(RL, open(f"{WEB}/real.json", "w"), separators=(",", ":"))

# ---------------------------------------------------------------- what still ends
n = collections.Counter(); every = [(r, "") for r in R]
for t in TOWNS: every += [(r, t) for r in json.load(open(f"{WEB}/towns/{t}/map.json"))["roads"]]
for r, t in every:
    if r["c"] <= 8:
        for i, q in enumerate(pts(r)): n[q] += 1 if i in (0, len(r["p"]) // 2 - 1) else 2
left = [(r["c"], q, t or name(r)) for r, t in every if r["c"] <= 6 for q in (pts(r)[0], pts(r)[-1]) if n[q] == 1]
print("still ends:", *(l for l in sorted(left, key=str) if l[0] < 6 or not any(l[2] == t for _, t in every if t)), sep="\n  "); print(len(left), "with the towns' little streets")
