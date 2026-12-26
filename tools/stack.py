"""the stack: i-10, 69 and loop 409 all meet in one place, with a ramp from any of them to any other. run it on web/map.json after danile.py:
python3 tools/stack.py. i-10 swings over so it meets the loop close to square, 69 rides with i-10 down to there and gets on the loop there, and the old exits
between them go away. running it twice changes nothing. needs numpy and shapely. meters, x east, y south."""
import json, math, os, sys
import numpy as np
from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web")
M = json.load(open(f"{WEB}/map.json")); R, N = M["roads"], M["names"]
if any(r.get("x") == "stack" for r in R): sys.exit("already done")

# down the middle of i-10, from where it's still the old road to where it is again
I10 = [(-1251, 1610), (-1262, 1720), (-1300, 1870), (-1366, 2030), (-1430, 2180), (-1477, 2335), (-1512, 2490), (-1572, 2640), (-1690, 2785), (-1870, 2905), (-2090, 3000), (-2330, 3100)]
TOP, BOTTOM = 1500, -2560                 # the old road stops at this y on the north end and this x on the south one
HALF = 10.0                               # from the middle of i-10 to a side

r1 = lambda v: round(float(v) * 10) / 10 + 0.0
pts = lambda r: list(zip(r["p"][::2], r["p"][1::2]))
flat = lambda l: [r1(v) for q in l for v in q]
name = lambda n: N.index(n) if n in N else (N.append(n), len(N) - 1)[1]
ease = lambda t: t * t * (3 - 2 * t)
def spline(p, step=16.0):
    p = np.array(p, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]):
        t = [0, *np.cumsum([math.dist(a, b) ** 0.5, math.dist(b, c) ** 0.5, math.dist(c, d) ** 0.5])]; n = max(2, int(math.dist(b, c) / step))
        for u in np.linspace(t[1], t[2], n, endpoint=False):
            A = [(t[i + 1] - u) / (t[i + 1] - t[i]) * v + (u - t[i]) / (t[i + 1] - t[i]) * w for i, (v, w) in enumerate(((a, b), (b, c), (c, d)))]
            B = [(t[2] - u) / (t[2] - t[0]) * A[0] + (u - t[0]) / (t[2] - t[0]) * A[1], (t[3] - u) / (t[3] - t[1]) * A[1] + (u - t[1]) / (t[3] - t[1]) * A[2]]
            out.append((t[2] - u) / (t[2] - t[1]) * B[0] + (u - t[1]) / (t[2] - t[1]) * B[1])
    return np.array(out + [p[-1]])


class Line:                               # a line you can walk along by the meter. it can be more than one road, end to end
    def __init__(s, p): s.p = np.array(p, float); s.s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(s.p, axis=0).T))]); s.L = s.s[-1]
    def at(s, u, off=0.0):                # u meters along it, off meters to the right
        f = lambda v: np.array([np.interp(v, s.s, s.p[:, k]) for k in (0, 1)]); q = f(u); d = s.way(u); return q + off * np.array([-d[1], d[0]])
    def way(s, u): f = lambda v: np.array([np.interp(v, s.s, s.p[:, k]) for k in (0, 1)]); a, b = f(u - 8), f(u + 8); return (b - a) / math.dist(a, b)
    def near(s, q): return s.s[int(np.argmin(np.hypot(s.p[:, 0] - q[0], s.p[:, 1] - q[1])))]
def corner(roads, q, tol=3.0):            # a corner on one of these at the closest spot to here. says where it is
    best = (1e9,)
    for r in roads:
        p = pts(r)
        for i, (a, b) in enumerate(zip(p, p[1:])):
            L = math.dist(a, b) ** 2 or 1; t = max(0, min(1, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / L)); v = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); d = math.dist(v, q)
            if d < best[0]: best = (d, r, i, v)
    d, r, i, v = best; assert d < 4, (q, d); p = pts(r)
    for w in (p[i], p[i + 1]):
        if math.dist(w, v) < tol: return w
    v = (r1(v[0]), r1(v[1])); p.insert(i + 1, v); r["p"] = flat(p); return v

# ---------------------------------------------------------------- what goes: 69's old way over to the loop, and the exits where i-10 used to cross it
ends = lambda r: (pts(r)[0], pts(r)[-1])
def take(a, b): l = [r for r in R if r["c"] == 0 and math.dist(ends(r)[0], a) < 2 and math.dist(ends(r)[1], b) < 2]; assert len(l) == 1, (a, b, len(l)); return l[0]
sb, nb = take((-1296.7, 1100), (-3420, 3700)), take((-3398, 3718), (-1281.1, 1100)); gone = [take((-1257.2, 1410), (-904.8, 2458.3)), take((-1068.3, 2381.6), (-1233.6, 1498.2))]
old = [r for r in R if r.get("x") == "loop" and r["c"] in (3, 5) and all(-2280 < x < -1200 and 2030 < y < 2640 for x, y in pts(r))]; assert len(old) == 12, len(old)
gone += old
for r in gone: R.remove(r)
loose = {q for r in gone for q in pts(r)}
for r in R:
    for q in ends(r):
        if q in loose and r["c"] > 0 and not any(q in pts(o) for o in R if o is not r): print("used to hook on here:", N[r["n"]] if "n" in r else r["c"], q)

# ---------------------------------------------------------------- i-10 on its new line
mid = Line(spline(I10)); us = np.linspace(0, mid.L, round(mid.L / 16) + 1); SOUTH, OLD = name("I 10"), []
def swing(r, side, north_first):
    p = pts(r); OLD.append(p); p = p if north_first else p[::-1]; top = [q for q in p if q[1] < TOP]; low = [q for q in p if q[0] < BOTTOM]; new = [tuple(mid.at(u, side)) for u in us]
    a = [tuple(v) for v in spline([top[-2], top[-1], new[0], new[1]])]; a = a[next(i for i, v in enumerate(a) if math.dist(v, top[-1]) < 0.01):]; b = [tuple(v) for v in spline([new[-2], new[-1], low[0], low[1]])]; i = next(i for i, v in enumerate(b) if math.dist(v, new[-1]) < 0.01); j = next(i for i, v in enumerate(b) if math.dist(v, low[0]) < 0.01)
    a = a[: next(i for i, v in enumerate(a) if math.dist(v, new[0]) < 0.01)]; c = min(range(len(new)), key=lambda i: math.dist(new[i], (-1477, 2335)))
    upper, lower = top[:-1] + a + new[: c + 1], new[c:-1] + b[i:j] + low
    if not north_first: upper, lower = upper[::-1], lower[::-1]
    r["p"] = flat(upper); s = {**r, "p": flat(lower), "n": SOUTH, "x": "stack"}; R.append(s); return [r, s] if north_first else [s, r]      # it's only 69 too down to the loop
S10, N10 = swing(sb, HALF, True), swing(nb, -HALF, False)

# ---------------------------------------------------------------- the ramps
loop = [r for r in R if r["c"] == 0 and r.get("n") is not None and N[r["n"]] == "Loop 409"]
def around(q):                            # one side of the loop, the stretch that goes by here
    r = min(loop, key=lambda r: min(math.dist(v, q) for v in pts(r))); out = [r]
    for _ in range(3): out.insert(0, next(o for o in loop if ends(o)[1] == ends(out[0])[0])); out.append(next(o for o in loop if ends(o)[0] == ends(out[-1])[1]))
    return out
IN, EX = around((-1477, 2332)), around((-1477, 2349))
walk = lambda l: Line([q for i, r in enumerate(l) for q in pts(r)[1 if i else 0:]])
W = {id(l): walk(l) for l in (S10, N10, IN, EX)}
def meet(a, b):                           # how far down each one they cross
    a, b = W[id(a)], W[id(b)]; q = LineString(a.p).intersection(LineString(b.p)); assert q.geom_type == "Point", q; return a.near((q.x, q.y)), b.near((q.x, q.y))
OUT = []
def ramp(a, b, off, on, turn_a, turn_b, side, hold, c=5, w=7, d=0, n=None):
    """from a to b. it gets off this far before they cross, starts its turn at turn_a, is done turning at turn_b past it, and is on b at on. side is how far over it rides while it's next to one, hold how hard it holds its line in the turn"""
    A, B = W[id(a)], W[id(b)]; ua, ub = meet(a, b); u0, u1, v0, v1 = ua - off, ua - turn_a, ub + turn_b, ub + on; out = 50 + 3.5 * w + 3 * max(0, side - 7.5 - w / 2)
    lane = lambda k: side * ease(min(1, k / out))
    p = [A.at(u0 + k, lane(k)) for k in np.arange(0, u1 - u0, 12)]; e = [B.at(v1 - k, lane(k)) for k in np.arange(0, v1 - v0, 12)][::-1]
    s, t = A.at(u1, lane(u1 - u0)), B.at(v0, lane(v1 - v0)); g = math.dist(s, t) * hold; c1, c2 = s + g * A.way(u1), t - g * B.way(v0); m = max(6, round(math.dist(s, t) / 12))
    curve = [(1 - k) ** 3 * s + 3 * (1 - k) ** 2 * k * c1 + 3 * (1 - k) * k * k * c2 + k ** 3 * t for k in np.linspace(0, 1, m + 1)]; line = p + curve + e[0 if e and math.dist(e[0], t) > 1 else 1:]
    # the ends have to land right on a corner of the road it's leaving
    line[0], line[-1] = corner(a, line[0]), corner(b, line[-1]); r = {"c": c, "w": w, "k": 14737632, "o": 1, "b": 1, "d": d, "x": "stack", "p": flat(line)}
    if n: r["n"] = name(n)
    OUT.append(r); return r
SIX9 = "US 69;US 96;US 287"
# going right, on the outside of everything
ramp(S10, IN, 620, 560, 200, 200, 38, 0.5)                                    # i-10 south to the loop going west
ramp(EX, S10, 560, 600, 200, 200, 38, 0.5)                                    # loop coming from the west, to i-10 south
ramp(N10, EX, 600, 410, 200, 200, 38, 0.5)                                    # i-10 north to the loop going east
ramp(IN, N10, 470, 660, 200, 200, 46, 0.5, 0, 15, 5, SIX9)                    # 69 north
# going left, over the top. the first two are a level up from the loop, the other two are a level up from those
ramp(S10, EX, 480, 330, 165, 165, 25, 0.5, 0, 15, 20, SIX9)                   # 69 south
ramp(N10, IN, 480, 400, 165, 165, 21, 0.5, d=20)                            # i-10 north to the loop going west
ramp(EX, N10, 420, 500, 165, 165, 21, 0.5, d=30)                            # loop coming from the west, to i-10 and 69 north
ramp(IN, S10, 370, 500, 165, 165, 21, 0.5, d=30)                            # loop coming from the east, to i-10 south
R += OUT

# ---------------------------------------------------------------- walden used to come out on the loop's feeder. now it comes out on the ramp to the loop going west, before that one leaves the ground
wal = next(r for r in R if "n" in r and N[r["n"]] == "Walden Road"); p = pts(wal); assert p[-1] in loose, p[-1]
cut = LineString(p[:-1] + [(p[-1][0], p[-1][1] + 60)]).intersection(LineString(pts(OUT[0]))); assert cut.geom_type == "Point", cut
v = corner([OUT[0]], (cut.x, cut.y), 6); p = [q for q in p if q[1] < v[1] - 12] + [v]; wal["p"] = flat(p); print("walden ends at", v)

# ---------------------------------------------------------------- what was in the way
mine = [LineString(pts(r)).buffer(r["w"] / 2 + 7) for r in OUT] + [LineString([q for q in pts(r) if q[1] > TOP]).buffer(16) for r in S10 + N10]; wide = unary_union(mine)
hit = [b for b in M["buildings"] if len(b["p"]) >= 6 and Polygon(pts(b)).buffer(0).intersects(wide)]; print("buildings in the way:", [[round(v) for v in b["p"][:2]] + [b.get("lm")] for b in hit]); assert not any(b.get("lm") for b in hit)
M["buildings"] = [b for b in M["buildings"] if b not in hit]
for r in R:
    if r["c"] > 0 and r not in OUT and LineString(pts(r)).intersects(wide): print("LOOK it runs by", N[r["n"]] if "n" in r else r["c"], pts(r)[0])
json.dump(M, open(f"{WEB}/map.json", "w"), separators=(",", ":"), ensure_ascii=False)
print(f"the stack: {len(gone)} roads out, {len(OUT)} ramps in")
