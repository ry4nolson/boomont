#!/usr/bin/env python3
"""build one town around boomont. nothing to install, plain python 3.

usage: python3 tools/town.py lumberton [--fetch]

reads web/towns/<town>/town.json, writes web/towns/<town>/map.json and near.json. it never touches web/map.json.
the openstreetmap data gets downloaded once, into data/towns/<town>/. --fetch gets it again.
"""
import concurrent.futures, json, math, os, subprocess, sys, tempfile, time, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__)); TOP = os.path.dirname(HERE)
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
if len(ARGS) != 1: sys.exit(__doc__)
ID = ARGS[0]; DIR = f"{TOP}/web/towns/{ID}"; RAW = f"{TOP}/data/towns/{ID}"
T = json.load(open(f"{DIR}/town.json")); S, W, N, E = T["real"]
BM = json.load(open(f"{TOP}/web/map.json"))
HOUSES = f"{RAW}/houses.geojson"
LONG = 110                                # the game draws a road by the middle of each straight piece, so none can be long
r1 = lambda v: round(v * 10) / 10 + 0.0

# ---------------------------------------------------------------- get the data
SERVERS = ["https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass-api.de/api/interpreter"]
bb = f"({S},{W},{N},{E})"
ASK = {
    "roads": f'way["highway"]{bb};out geom;',
    "buildings": f'(way["building"]{bb};relation["building"]{bb};);out geom;',
    "water": f'(way["natural"~"^(water|wetland)$"]{bb};relation["natural"~"^(water|wetland)$"]{bb};way["waterway"]{bb};);out geom;',
    "areas": f'(way["leisure"]{bb};way["landuse"]{bb};way["amenity"="parking"]{bb};way["railway"]{bb};);out geom;',
    "pois": "(" + "".join(f'node["name"]["{k}"]{bb};way["name"]["{k}"]{bb};' for k in ("shop", "amenity", "tourism", "leisure", "historic")) + ");out center;",
    "nodes": f'node["highway"~"^(traffic_signals|stop|crossing|give_way)$"]{bb};out;',
}
def fetch(q):
    err = None
    for go in range(3):
        for s in SERVERS:
            try:
                r = urllib.request.Request(s, urllib.parse.urlencode({"data": "[out:json][timeout:90];" + q}).encode(), {"User-Agent": "osm-town-builder"})
                return json.load(urllib.request.urlopen(r, timeout=120))
            except Exception as e: err = e
        time.sleep(5 * (go + 1))
    sys.exit(f"openstreetmap isn't answering ({err}). wait a few minutes and run it again, it keeps what it already got.")
os.makedirs(RAW, exist_ok=True)
stamp = f"{RAW}/box.json"                 # move the box and it downloads again
if "--fetch" in sys.argv or not os.path.exists(stamp) or json.load(open(stamp)) != T["real"]:
    for k in ASK:
        if os.path.exists(f"{RAW}/{k}.json"): os.remove(f"{RAW}/{k}.json")
    json.dump(T["real"], open(stamp, "w"))
def grab(k):
    if os.path.exists(f"{RAW}/{k}.json"): return
    d = fetch(ASK[k]); json.dump(d, open(f"{RAW}/{k}.json", "w")); print("got the", k)
with concurrent.futures.ThreadPoolExecutor(2) as ex: list(ex.map(grab, ASK))      # two at a time, it's a free server

# ---------------------------------------------------------------- same converter boomont uses
with tempfile.TemporaryDirectory() as tmp:
    for k in ASK:
        d = json.load(open(f"{RAW}/{k}.json"))
        if k == "roads":                  # osm calls a small town's main street a trunk road, and the game would put that up on a bank like the interstate
            for e in d["elements"]:
                h = e.get("tags", {}).get("highway", "")
                if h.startswith("trunk") and not T.get("trunk"): e["tags"]["highway"] = h.replace("trunk", "primary")
        if k == "buildings" and os.path.exists(HOUSES):          # osm only has a few buildings out here. microsoft drew the rest from the air
            for h in json.load(open(HOUSES))["features"]:
                g, q = h["geometry"], h["properties"]; src = q.get("sources") or []; src = json.loads(src) if isinstance(src, str) else src
                if any(s.get("dataset") == "OpenStreetMap" for s in src): continue      # already got that one
                for ring in [g["coordinates"][0]] if g["type"] == "Polygon" else [c[0] for c in g["coordinates"]]:
                    d["elements"].append({"type": "way", "tags": {"building": q.get("class") or "yes", **({"height": str(q["height"])} if q.get("height") else {})}, "geometry": [{"lat": la, "lon": lo} for lo, la, *_ in ring]})
        json.dump(d, open(f"{tmp}/{k}.json", "w"))
    json.dump({"elements": []}, open(f"{tmp}/boundary.json", "w"))
    subprocess.run([sys.executable, f"{HERE}/build_map.py", tmp, f"{tmp}/out.json"], check=True, stdout=subprocess.DEVNULL)
    m = json.load(open(f"{tmp}/out.json"))

# ---------------------------------------------------------------- cut it out and slide it over
LAT0, LON0 = BM["origin"]; ML = 111320.0 * math.cos(math.radians(LAT0))
real = lambda lat, lon: ((lon - LON0) * ML, -(lat - LAT0) * 111132.0)
X0, Y0 = real(N, W); X1, Y1 = real(S, E); DX, DY = r1(T["at"][0] - X0), r1(T["at"][1] - Y0)
BOX = [r1(X0 + DX), r1(Y0 + DY), r1(X1 + DX), r1(Y1 + DY)]
move = lambda x, y: (r1(x + DX), r1(y + DY))
pts = lambda p: [move(x, y) for x, y in zip(p[::2], p[1::2])]
flat = lambda l: [v for q in l for v in q]
inside = lambda q: BOX[0] <= q[0] <= BOX[2] and BOX[1] <= q[1] <= BOX[3]
def cut(a, b):                            # the part of a straight piece that's in the box, 0 to 1
    t0, t1 = 0.0, 1.0
    for k in (0, 1):
        d = b[k] - a[k]
        for lim, s in ((BOX[k], 1), (BOX[k + 2], -1)):
            p, q = -d * s, (a[k] - lim) * s
            if abs(p) < 1e-9:
                if q < 0: return None
            elif p < 0: t0 = max(t0, q / p)
            else: t1 = min(t1, q / p)
    return (t0, t1) if t0 < t1 else None
def line(p):                              # a line, clipped. gives back pieces, and whether each end got cut
    out, cur, was = [], [], False
    for a, b in zip(p, p[1:]):
        c = cut(a, b)
        if not c:
            if cur: out.append((cur, was, True)); cur = []
            continue
        at = lambda t: a if t == 0 else b if t == 1 else (r1(a[0] + (b[0] - a[0]) * t), r1(a[1] + (b[1] - a[1]) * t))
        if not cur: cur = [at(c[0])]; was = c[0] > 0
        if at(c[1]) != cur[-1]: cur.append(at(c[1]))
        if c[1] < 1: out.append((cur, was, True)); cur = []
    if cur: out.append((cur, was, False))
    return [o for o in out if len(o[0]) > 1]
def poly(p):                              # a shape, clipped
    for k, s in ((0, 0), (0, 2), (1, 1), (1, 3)):
        lim = BOX[s]; ok = (lambda q: q[k] >= lim) if s < 2 else (lambda q: q[k] <= lim); o = []
        for a, b in zip(p[-1:] + p[:-1], p):
            if ok(a) != ok(b):
                t = (lim - a[k]) / (b[k] - a[k]); o.append((r1(a[0] + (b[0] - a[0]) * t), r1(a[1] + (b[1] - a[1]) * t)))
            if ok(b): o.append(b)
        p = o
        if len(p) < 3: return None
    return p

R = []
for r in m["roads"]:
    for p, a, b in line(pts(r["p"])): R.append({**{k: v for k, v in r.items() if k != "p"}, "p": p, "cut": (a, b)})

# ---------------------------------------------------------------- boomont's roads that run through town, mostly the loop
# streets go under the raised parts ("up"), tie onto the feeders at a corner the feeder's already got, and stay off everything else
near_box = lambda r: any(BOX[0] - 60 < x < BOX[2] + 60 and BOX[1] - 60 < y < BOX[3] + 60 for x, y in zip(r["p"][::2], r["p"][1::2]))
two = lambda p: list(zip(p[::2], p[1::2]))
OURS = [{**r, "p": two(r["p"])} for r in BM["roads"] if r["c"] <= 8 and near_box(r)]
LOW = [r for r in OURS if not r.get("up")]; UP = [r for r in OURS if r.get("up")]
def to_seg(q, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy or 1)))
    return math.hypot(a[0] + dx * t - q[0], a[1] + dy * t - q[1])
CELL = 60; grid = {}
for r in OURS:
    for a, b in zip(r["p"], r["p"][1:]):
        for i in range(math.floor((min(a[0], b[0]) - 50) / CELL), math.floor((max(a[0], b[0]) + 50) / CELL) + 1):
            for j in range(math.floor((min(a[1], b[1]) - 50) / CELL), math.floor((max(a[1], b[1]) + 50) / CELL) + 1): grid.setdefault((i, j), []).append((r, a, b))
def gap(q, up=None):                      # how far to the edge of the closest one. up picks just the raised ones, or just the rest
    return min(((to_seg(q, a, b) - r["w"] / 2, r) for r, a, b in grid.get((math.floor(q[0] / CELL), math.floor(q[1] / CELL)), []) if up is None or bool(r.get("up")) == up), key=lambda v: v[0], default=(99, None))
TIES = [v for r in LOW if r["c"] in (3, 4, 6) for v in r["p"]]
UNDER = T.get("under"); crossed = []
street = lambda r: r.get("name") or (m["names"][r["n"]] if "n" in r else "")
def weave(r):
    hw = r["w"] / 2; q = [r["p"][0]]
    for a, b in zip(r["p"], r["p"][1:]):
        k = max(1, math.ceil(math.dist(a, b) / 3)); q += [(a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k) for i in range(1, k)] + [b]
    corner = set(r["p"]); state = []
    for v in q: d = gap(v, False)[0]; state.append(2 if d < hw + 5 else 1 if gap(v, True)[0] < 21 else 0)      # 2 is on a feeder or a ramp, 1 is next to the raised part or under it, 0 is clear
    if not any(v == 2 for v in state): return [r]
    runs = []
    for i, v in enumerate(state):
        if runs and runs[-1][0] == v: runs[-1][2] = i
        else: runs.append([v, i, i])
    for i, (v, a, b) in enumerate(runs):  # the strip between two feeders isn't a place to have a street, unless it's going all the way through
        if v == 1 and (i == 0 or runs[i - 1][0] == 2) and (i == len(runs) - 1 or runs[i + 1][0] == 2): runs[i][0] = 3
        elif v == 1: runs[i][0] = 0
    merged = []
    for v, a, b in runs:
        if merged and v == 0 and merged[-1][0] == 0: merged[-1][2] = b
        else: merged.append([v, a, b])
    runs = merged; clear = [i for i, x in enumerate(runs) if x[0] == 0]; out = []; tied = {}
    def tie(i, v):
        t = min(TIES, key=lambda w: math.dist(w, v), default=None)
        return t if t and math.dist(t, v) < 26 else None
    for i in clear:
        _, a, b = runs[i]; p = [(r1(v[0]), r1(v[1])) for j, v in enumerate(q[a:b + 1], a) if v in corner or j in (a, b)]; ends = [r["cut"][0], r["cut"][1]]
        for e, k in ((0, i - 1), (1, i + 1)):
            if not 0 <= k < len(runs): continue
            t = tie(i, p[-e])
            if t is None: ends[e] = True; continue
            if len(p) > 1 and (math.dist(p[-e], p[-2 if e else 1]) < 8 and len(p) > 2 or street(r) in T.get("straight", [])): p.pop(-e)      # a kink right at the feeder makes traffic slide through it
            p = [t] + p if e == 0 else p + [t]; ends[e] = False; tied[(i, e)] = t
        if sum(math.dist(a, b) for a, b in zip(p, p[1:])) > 25: out.append({**r, "p": p, "cut": tuple(ends)})
    for i, k in zip(clear, clear[1:]):    # through to the other side
        A, B = tied.get((i, 1)), tied.get((k, 0))
        if not A or not B or A == B or not any(x[0] == 3 for x in runs[i:k]): continue
        n = street(r)
        if (n in UNDER) if UNDER is not None else r["c"] <= 4: out.append({**r, "p": [A, B], "cut": (False, False)}); crossed.append((A, B, n))
    return out
if LOW: R = [p for r in R for p in weave(r)]

# ---------------------------------------------------------------- the roads that hook it on
ends_of = lambda m: {(x, y) for r in m["roads"] for x, y in zip(r["p"][::2], r["p"][1::2])}
OTHERS = {o: json.load(open(f"{TOP}/web/towns/{o}/map.json")) for o in sorted(os.listdir(f"{TOP}/web/towns")) if o != ID and os.path.exists(f"{TOP}/web/towns/{o}/map.json")}
bad = []; theirs = ends_of(BM); towns = {o: ends_of(v) for o, v in OTHERS.items()}; need = set(); hooked = {v for r in R for v in (r["p"][0], r["p"][-1]) if v in set(TIES)}; H = []
for h in T["hooks"]:
    p = []
    for q in h["p"]:
        if q[0] == "town":                # the closest corner or bend on a town street, or right where it got cut
            w = real(q[1], q[2]); w = (w[0] + DX, w[1] + DY)
            v = min((v for r in R if r["c"] <= 6 for v in r["p"]), key=lambda v: math.dist(v, w), default=None)
            if not v or math.dist(v, w) > 60: bad.append(f"hook: no town street within 60 m of {q[1:]}"); continue
            hooked.add(v); q = v
        p.append((float(q[0]), float(q[1])))
    if len(p) < 2: continue
    if not h.get("exit") and p[0] not in theirs and p[-1] not in theirs:
        o = next((o for o, v in towns.items() if p[0] in v or p[-1] in v), None)
        if o: need.add(o)
        else: bad.append(f"hook: neither end of {h['n']} is a point on a road that's already there. it has to match to the decimal")
    o = {"c": h["c"], "w": h["w"], "name": h["n"], **{k: h[k] for k in ("o", "b", "tar") if h.get(k)}}; u = h.get("up")
    for a, b in ((0, u[0]), (u[0], u[1]), (u[1], len(p) - 1)) if u and len(p) == len(h["p"]) else ((0, len(p) - 1),):      # "up" is which points stay at bridge height, first and last. the ramps work themselves out
        if b > a: H.append({**o, "p": p[a:b + 1], **({"up": 1} if u and (a, b) == tuple(u) else {})})
if not H and not hooked: bad.append("no hooks, so there's no way to drive there")

# no street just stops. anything the box cut off gets trimmed back to its last corner
use = {}
for r in R:
    for v in r["p"]: use[v] = use.get(v, 0) + 1
gone = 0
for r in list(R):
    p = r["p"]
    for e in (0, 1):
        if not r["cut"][e]: continue
        if e == 0: p.reverse()
        while p and use[p[-1]] < 2 and p[-1] not in hooked: use[p.pop()] -= 1
        if e == 0: p.reverse()
    if len(p) < 2:
        for v in p: use[v] -= 1
        R.remove(r); gone += 1
def split(p, d):                          # the first d meters of a line, and what's left
    for i, (a, b) in enumerate(zip(p, p[1:])):
        l = math.dist(a, b)
        if l > d + 1: q = (r1(a[0] + (b[0] - a[0]) * d / l), r1(a[1] + (b[1] - a[1]) * d / l)); return p[:i + 1] + [q], [q] + p[i + 1:]
        d = max(0, d - l)
    return p, []
for h in H:                               # a freeway can't just turn into main street. the last bit of it is a regular street
    if h["c"] <= 1:
        for e in (0, 1):
            if h["p"][-e] not in hooked: continue
            p = h["p"][::-1] if e else h["p"]; far = min(130, sum(map(math.dist, p, p[1:])) - 25); a, b = split(p, far)
            if len(b) < 2: continue
            h["p"] = b[::-1] if e else b; steps = max(1, math.ceil((h["w"] - 8) / 1.2))      # and it narrows a little at a time, or the round ends stick out
            for i in range(steps):
                q, a = split(a, far / steps) if i < steps - 1 else (a, [])
                R.append({**h, "c": 2, "w": round(8 + (h["w"] - 8) * i / steps, 1), "p": q[::-1] if e else q, "cut": (0, 0)})
                if len(a) < 2: break
    R.append({**h, "cut": (0, 0)})

# only what you can drive to
near = {}
for r in R:
    if r["c"] > 8: continue
    for a, b in zip(r["p"], r["p"][1:]): near.setdefault(a, []).append((b, 1)); near.setdefault(b, []).append((a, 0 if r.get("o") else 1))
def reach(start, way):                    # way 1 follows one way streets, -1 follows them backwards, 0 doesn't care
    seen, todo = set(start), list(start)
    back = {}
    if way == -1:
        for a, l in near.items():
            for b, ok in l:
                if ok: back.setdefault(b, []).append(a)
    while todo:
        a = todo.pop()
        for b in back.get(a, []) if way == -1 else [b for b, ok in near.get(a, []) if ok or way == 0]:
            if b not in seen: seen.add(b); todo.append(b)
    return seen
got = reach(hooked, 0); lost = [r for r in R if r["c"] <= 8 and r["p"][0] not in got]; R = [r for r in R if r not in lost]
out, back = reach(hooked, 1), reach(hooked, -1)
trap = [r for r in R if r["c"] <= 6 and any(v not in out or v not in back for v in r["p"]) and not r.get("name")]

names, roads = {}, []
for r in R:
    n = r.get("name") or (m["names"][r["n"]] if "n" in r else None); p = [r["p"][0]]
    for a, b in zip(r["p"], r["p"][1:]):
        k = math.ceil(math.dist(a, b) / LONG); p += [(r1(a[0] + (b[0] - a[0]) * i / k), r1(a[1] + (b[1] - a[1]) * i / k)) for i in range(1, k)] + [b]
    o = {"c": r["c"], "w": r["w"], **{k: r[k] for k in ("o", "b", "tar", "up") if r.get(k)}, "p": flat(p)}
    if n in T.get("tar", {}): o["tar"] = T["tar"][n]
    if n: o["n"] = names.setdefault(n, len(names))
    if not T.get("sidewalks"): o["s"] = 0
    roads.append(o)

# ---------------------------------------------------------------- everything else
spot = lambda l: [q for q in (list(move(*q[:2])) + q[2:] for q in l) if inside(q)]
ctrls = [{**c, "x": x, "y": y} for c in m["ctrls"] for x, y in [move(c["x"], c["y"])]]
keep = [i for i, c in enumerate(ctrls) if inside((c["x"], c["y"]))]; at = {(x, y) for r in roads for x, y in zip(r["p"][::2], r["p"][1::2])}
signals = [[x, y, keep.index(i)] for x, y, i in spot(m["signals"]) if i in keep and (x, y) in at]
for a, b, _ in crossed:                   # a light at both feeders, and they go together
    signals += [[*a, len(keep)], [*b, len(keep)]]; keep.append(len(ctrls)); ctrls.append({"x": r1((a[0] + b[0]) / 2), "y": r1((a[1] + b[1]) / 2), "a": round(math.atan2(b[1] - a[1], b[0] - a[0]), 3)})
# nothing gets built on a road or under one, or where boomont already has a building
theirs_b = [two(b["p"]) for b in BM["buildings"] if BOX[0] < b["p"][0] < BOX[2] and BOX[1] < b["p"][1] < BOX[3]]
around = lambda p: [v for a, b in zip(p, p[1:] + p[:1]) for k in [max(1, math.ceil(math.dist(a, b) / 5))] for v in [(a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k) for i in range(k)]]
def within(q, p):
    n = False
    for (ax, ay), (bx, by) in zip(p, p[1:] + p[:1]):
        if (ay > q[1]) != (by > q[1]) and q[0] < (bx - ax) * (q[1] - ay) / (by - ay) + ax: n = not n
    return n
made = [(a, b, h["w"]) for h in H for a, b in zip(h["p"], h["p"][1:])] + [(a, b, 10) for a, b, _ in crossed]
fits = lambda p: all(gap(v)[0] > 4 and all(to_seg(v, a, b) > w / 2 + 3 for a, b, w in made) for v in around(p)) and not any(within(v, o) for o in theirs_b for v in p) and not any(within(v, p) for o in theirs_b for v in o)
house = [{**b, "p": flat(p)} for b in m["buildings"] for p in [pts(b["p"])] if all(map(inside, p)) and fits(p)]
# the houses microsoft drew aren't in the repo. so somebody who only came to fix a town that's already here keeps the ones it's got
WAS = json.load(open(f"{DIR}/map.json")) if os.path.exists(f"{DIR}/map.json") else {}
kept = not os.path.exists(HOUSES) and WAS.get("box") == BOX and len(WAS["buildings"]) > len(house)
if kept: house = [b for b in WAS["buildings"] if not b.get("mine") and fits(two(b["p"]))]
# the ones in town.json, made by hand. anything in the way goes
mine = [{"t": 1, **b, "mine": 1} for b in T.get("buildings", [])]
for b in mine:
    if "round" in b: x, y, r = b.pop("round"); b["p"] = [r1(v) for i in range(16) for v in (x + r * math.cos(i * math.pi / 8), y + r * math.sin(i * math.pi / 8))]
    o = [min(b["p"][::2]) - 3, min(b["p"][1::2]) - 3, max(b["p"][::2]) + 3, max(b["p"][1::2]) + 3]; house = [h for h in house if not (min(h["p"][::2]) < o[2] and max(h["p"][::2]) > o[0] and min(h["p"][1::2]) < o[3] and max(h["p"][1::2]) > o[1])]
house += mine
rings = lambda l: [flat(p) for p in (poly(pts(q)) for q in l) if p]
water = [w for w in ({**w, "o": rings(w["o"]), "i": rings(w["i"])} for w in m["water"]) if w["o"]]
rivers = [{**r, "p": flat(p)} for r in m["rivers"] for p, *_ in line(pts(r["p"]))]
rails = [flat(p) for r in m["rails"] for p, *_ in line(pts(r))] + T.get("rails", [])
areas = [{**a, "p": flat(p)} for a in m["areas"] for p in [poly(pts(a["p"]))] if p] + T.get("areas", [])
pois = [{**p, "x": x, "y": y} for p in m["pois"] if not p["k"].startswith("historic")       # markers, mostly families and their houses. nobody needs those in here
        for x, y in [move(p["x"], p["y"])] if inside((x, y))]
xs, ys = [v for r in roads for v in r["p"][::2]], [v for r in roads for v in r["p"][1::2]]
bounds = [min(BOX[0], *xs), min(BOX[1], *ys), max(BOX[2], *xs), max(BOX[3], *ys)]

hits = lambda a, b: a[0] < b[2] and a[2] > b[0] and a[1] < b[3] and a[3] > b[1]
def over():                               # boomont's roads can run through a town, but its buildings can't be all over one
    if len(theirs_b) > 12: bad.append(f"the town sits on top of {len(theirs_b)} of boomont's buildings. change \"at\"")
over()
for o, v in OTHERS.items():
    if hits(BOX, v["box"]): bad.append(f"the town sits on top of {o}. change \"at\"")
if bad: sys.exit("\n".join(["didn't write anything:"] + bad))
res = {"box": BOX, "bounds": bounds, "names": list(names), "roads": roads, "buildings": house, "water": water, "rivers": rivers, "areas": areas, "rails": rails, "pois": pois,
       "ctrls": [ctrls[i] for i in keep], "signals": signals, "stops": [q for q in spot(m["stops"]) if tuple(q) in at], "crossings": spot(m["crossings"])}
f = f"{DIR}/map.json"; json.dump(res, open(f, "w"), separators=(",", ":"))
json.dump({"box": BOX, "bounds": bounds}, open(f"{DIR}/near.json", "w"), separators=(",", ":"))      # all the game knows about it till you're close
print(f"{T['name']}: {len(roads)} roads, {len(house)} buildings, {len(signals)} signals, {len(pois)} places, {os.path.getsize(f) / 1e3:.0f} kb")
if kept: print("kept the houses it already had")
elif not os.path.exists(HOUSES) and len(house) < 200: print("not many buildings. see \"the houses\" in CONTRIBUTING.md for how to get the rest")
print(f"it covers {BOX} in the game. {gone} scraps at the edge and {len(lost)} streets you couldn't get to were left out")
for o in sorted(need): print(f"it hangs off {o}, so {o} has to be in the game too. to look at it: ?town={o},{ID}")
for r in trap: print("  one way trouble:", r.get("name") or (m["names"][r["n"]] if "n" in r else "no name"), r["p"][0])
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "ties.py")], check=True)      # near.json, the spots that have to stay put
