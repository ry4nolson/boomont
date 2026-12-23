"""redraws the places where freeways meet. run it on web/map.json after shrink.py: python3 tools/interchange.py
shrink.py hooks the cut up freeway back together one end at a time, and it can't see that a ramp ends up on the wrong side of the road.
these are drawn by hand instead. meters, x east, y south. running it twice changes nothing."""
import json, math, os, sys

F = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "../web/map.json")
m = json.load(open(F)); R = m["roads"]; N = m["names"]
if any(r.get("x") == "fork" for r in R): sys.exit("already done")
r1 = lambda v: round(v * 10) / 10 + 0.0
pts = lambda r: list(zip(r["p"][::2], r["p"][1::2]))
def put(r, p): r["p"] = [v for q in p for v in q]
def at(x, y, e=None, c=None):             # the road with a corner here (e 0 it starts here, -1 it ends here)
    l = [r for r in R if (c is None or r["c"] in c) and any(math.dist(q, (x, y)) < 0.8 for q in (pts(r) if e is None else [pts(r)[e]]))]
    assert l, (x, y, e, c); return l[0]
def cut(x0, y0, x1, y1, c=None):          # take out the road that starts here and ends there
    l = [r for r in R if math.dist(pts(r)[0], (x0, y0)) < 1 and math.dist(pts(r)[-1], (x1, y1)) < 1]; assert l, ("cut", x0, y0, x1, y1); R.remove(l[0]); return l[0]
def curve(q, step=22):                    # a smooth line through all of these
    out = [q[0]]
    for i in range(len(q) - 1):
        a, b = q[i], q[i + 1]; p, n = q[i - 1] if i else (2 * a[0] - b[0], 2 * a[1] - b[1]), q[i + 2] if i + 2 < len(q) else (2 * b[0] - a[0], 2 * b[1] - a[1]); k = max(1, round(math.dist(a, b) / step)); d = math.dist(a, b)
        ta = [(b[j] - p[j]) / (math.dist(a, p) + d) * d for j in (0, 1)]; tb = [(n[j] - a[j]) / (math.dist(b, n) + d) * d for j in (0, 1)]
        for s in range(1, k + 1):
            t = s / k; h = (2 * t**3 - 3 * t**2 + 1, t**3 - 2 * t**2 + t, -2 * t**3 + 3 * t**2, t**3 - t**2)
            out.append(b if s == k else tuple(r1(h[0] * a[j] + h[1] * ta[j] + h[2] * b[j] + h[3] * tb[j]) for j in (0, 1)))
    return out
def side(p, d):                           # the same line, d meters to the right of it
    o = []
    for i in range(len(p)):
        a, b = p[max(0, i - 1)], p[min(len(p) - 1, i + 1)]; l = math.dist(a, b); o.append((r1(p[i][0] - (b[1] - a[1]) / l * d), r1(p[i][1] + (b[0] - a[0]) / l * d)))
    return o
def new(like, p, **k): r = {**{a: v for a, v in like.items() if a not in ("p", "b", "d")}, **k, "x": "fork"}; put(r, p); R.append(r); return r
def join(road, x, y):                     # give a road a corner at the closest spot to here, and say where it is
    p = pts(road); best = None
    for i in range(len(p) - 1):
        a, b = p[i], p[i + 1]; L = math.dist(a, b) ** 2 or 1; t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / L)); q = (r1(a[0] + (b[0] - a[0]) * t), r1(a[1] + (b[1] - a[1]) * t)); d = math.dist(q, (x, y))
        if not best or d < best[0]: best = (d, i, q)
    _, i, q = best
    for c in (p[i], p[i + 1]):
        if math.dist(c, q) < 2: return c
    p.insert(i + 1, q); put(road, p); return q

# ---------------------------------------------------------------- i-10 by mlk: one bend instead of two kinks
eb, wb = at(-1299.5, -310, 0, (0,)), at(-1313.4, -310, -1, (0,))
cut(-977.2, -561.5, -950, -577.6); cut(-950, -577.6, -842.4, -579.1); cut(-950, -590.6, -980.2, -572.3); cut(-840.4, -592.2, -950, -590.6)
p = pts(eb); put(eb, p[:p.index((-1186.7, -460.7)) + 1] + curve([(-1186.7, -460.7), (-1118, -504), (-1050, -534.5), (-980, -555.5), (-910, -570), (-842.4, -579.1)])[1:])
p = pts(wb); put(wb, curve([(-840.4, -592.2), (-910, -584.5), (-985, -570), (-1060, -547.5), (-1137.9, -508.5)]) + p[p.index((-1137.9, -508.5)) + 1:])

# ---------------------------------------------------------------- eastex: both sides next to each other all the way, leaving i-10 on the left
cut(-977.2, -561.5, -1300, -1721.4); cut(-1328.4, -306.6, -1299.5, -310); cut(-1300, -1707.5, -1328.4, -306.6); cut(-1176.9, -481.8, -1319.4, -333.9); cut(-1319.4, -333.9, -1311.1, -315)
sb = at(-1354.1, -250, 0, (0,)); nb = at(-1338.8, -250, -1, (0,)); f = at(-1340.1, -1743.5, None, (0,))
mid = curve([(-1345, -300), (-1341, -370), (-1322, -470), (-1290, -590), (-1248, -720), (-1200, -890), (-1163, -1050), (-1135, -1210), (-1122, -1380), (-1138, -1530), (-1196, -1645), (-1300, -1714.4)])
L = side(mid, 11); new(f, curve([(-1338.8, -250), L[0]])[:1] + L[:-2] + [(-1300, -1721.4)])
L = side(mid, -11); new(f, [(-1300, -1707.5)] + L[:-2][::-1] + [(-1354.1, -250)])

# the frontage road going north stays on its own side now
old = cut(-1192.8, -710, -1184.1, -1444.3); cut(-1184.1, -1444.3, -1222.6, -1705.8); cut(-1222.6, -1705.8, -1300, -1770.1)
fr = new(old, curve([(-1192.8, -710), (-1206, -735), (-1204, -775), (-1186, -840), (-1150, -960), (-1115, -1090), (-1087, -1230), (-1077, -1379.3), (-1090, -1520), (-1122, -1625), (-1180, -1710), (-1240, -1752), (-1300, -1770.1)]))
for r in [r for r in R if r["c"] == 7 and any(math.dist(q, (-1288.9, -1763.2)) < 1 for q in pts(r))]:
    q = join(fr, -1288.9, -1763.2); put(r, [q if math.dist(v, (-1288.9, -1763.2)) < 1 else v for v in pts(r)])

# what used to hook to it
sf = at(-1402.4, -710, -1, (3,))
for x0, y0, x1, y1 in ((-1315.7, -1006.8, -1315.7, -1000), (-1315.7, -1006.8, -1304.9, -1019.6), (-1315.7, -1000, -1309, -992)): cut(x0, y0, x1, y1)
for x, y in ((-1190.5, -1416.1), (-1261.2, -1186.9), (-1247, -1230.5)):
    r = at(x, y, -1, (6, 7)); q = join(sf, x, y); p = pts(r); p[-1] = q; put(r, p)
fri = at(-889, -1379.4, 0, (4,)); p = [q for q in pts(fri) if q != (-1200.1, -1379.2)]; q = join(fr, -1077, -1379.3); p.insert(next(i for i, v in enumerate(p) if v[0] < q[0]), q); put(fri, p)

# mlk and its side streets stay on the ground, i-10 goes over
for r in R:
    if "b" in r and r["c"] > 1 and any(-960 < x < -760 and -740 < y < -540 for x, y in pts(r)) or r is fri: del r["b"]

# ---------------------------------------------------------------- cardinal: leaves on the right, then over both sides of i-10
s10 = at(-1296.4, 1100, 0, (0,)); old = cut(-1253.8, 1561.2, -540, 2676.5); p = pts(old); i = min(range(len(p)), key=lambda i: math.dist(p[i], (-1238, 2110))); s = join(s10, -1257, 1410)
new(old, curve([s, (-1262, 1480), (-1277, 1560), (-1283, 1640), (-1277, 1730), (-1265, 1830), (-1254, 1930), (-1247, 2020), p[i]]) + p[i + 1:])

# ---------------------------------------------------------------- pine street: two ramps doing the same job, one through the other
cut(715.9, -423.1, 227.4, -447.9); cut(227.4, -447.9, 223, -456)

# two farm roads that ran into the freeway at the edge of the map
cut(-2540.8, -2867.3, -2576.7, -2900); cut(-2604.4, -2900, -2565.1, -2864.7)

# ---------------------------------------------------------------- the two sides of a freeway were cut close enough to share a lane. spread them until there's room for a wall
WANT = 15.4
for _ in range(6):
    F0 = [(r, pts(r)) for r in R if r["c"] == 0]; mv = {}; end = {}
    for r, p in F0:
        for i, q in enumerate(p):
            if abs(q[0] + 600) > 3985 or q[1] < -2895 or q[1] > 3695: continue
            a, b = p[max(0, i - 1)], p[min(len(p) - 1, i + 1)]; l = math.dist(a, b); hx, hy = (b[0] - a[0]) / l, (b[1] - a[1]) / l
            for o, w in F0:
                if o is r: continue
                for c, d in zip(w, w[1:]):
                    if abs(c[0] - q[0]) > 500 or abs(c[1] - q[1]) > 500: continue
                    L = math.dist(c, d)
                    if ((d[0] - c[0]) * hx + (d[1] - c[1]) * hy) / L > -0.93: continue
                    t = ((q[0] - c[0]) * (d[0] - c[0]) + (q[1] - c[1]) * (d[1] - c[1])) / L / L
                    if not -0.02 <= t <= 1.02: continue
                    e = (c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t); D = math.dist(e, q); left = hx * (e[1] - q[1]) - hy * (e[0] - q[0])
                    if left > 0 or not 8 < D < WANT: continue                                   # the other side is on your left
                    k = (WANT - D) / 2; n = (-hy * k, hx * k)
                    if q not in mv or math.hypot(*n) > math.hypot(*mv[q]): mv[q] = n
    if not mv: break
    for r in R:
        if r["c"] <= 7 and any(q in mv for q in pts(r)): put(r, [(r1(q[0] + mv[q][0]), r1(q[1] + mv[q][1])) if q in mv else q for q in pts(r)])

json.dump(m, open(F, "w"), separators=(",", ":"), ensure_ascii=False)
