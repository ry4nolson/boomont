"""downleaux all the way to i-10. it used to quit at college. ryan passed on that somebody wanted it to keep going, agreed, and drew the line: across washyursister, through the empty country, to where i-10 and the loop meet.
"it's needed in IRL but the city just ignores us".
it stays two halves with two lanes each, past a light at washyursister and one where the ramp off i-10 south comes down, and goes under the loop. then it's one road along the west side of i-10, down to the street under
i-10 by fraud park, because that's the one with a ramp on every corner. there's also a ramp straight onto i-10 south right after the loop. waldon't comes out on downleaux now, it used to come out in the middle of that ramp.
the softball fields were in the way. web/sports.js has them on the other side of washyursister.
run it on web/map.json after everything else, then ties.py and squeeze.py: python3 tools/alltheway.py. running it twice changes nothing. needs numpy and shapely. meters, x east, y south."""
import json, math, os, sys
import numpy as np
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web")
M = json.load(open(f"{WEB}/map.json")); R, N = M["roads"], M["names"]
if any(r.get("x") == "alltheway" for r in R): sys.exit("already done")
r1 = lambda v: round(float(v) * 10) / 10 + 0.0
pts = lambda r: list(zip(r["p"][::2], r["p"][1::2])); flat = lambda l: [r1(v) for q in l for v in q]; name = lambda r: N[r["n"]] if "n" in r else None
HALF = 6                                  # same as downleaux.py
SB, NB = (-2147.4, 1244.4), (-2135.4, 1244.1)                                           # where the two halves get to college
LINE = [(-2141.4, 1244.2), (-2141, 1300), (-2137, 1378), (-2105, 1510), (-2045, 1690), (-1965, 1880), (-1880, 2060), (-1815, 2200), (-1781, 2290), (-1762, 2365), (-1757, 2425), (-1762, 2480)]      # down the middle, to where the halves come together
GATE, UNDER = (-2111.6, 2914.2), (-2095.8, 2952.6)                                      # the top of the street that goes under i-10, where the butch llamas' lot comes out, and its corner with the ramps
REST = [LINE[-1], (-1782, 2560), (-1850, 2675), (-1950, 2765), (-2035, 2828), (-2086, 2880), (-2099, 2916), UNDER]
GETON = [LINE[-1], (-1752, 2545), (-1741, 2610), (-1724, 2680)]                                        # and then it's on the ramp off the loop, which is about to get on i-10
WALDEN = (-1826, 2176)                    # about where waldon't comes out

def smooth(p, step=18.0):                 # a soft line through all of them, same as college.py
    p = np.array(p, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]):
        t = [0, *np.cumsum([math.dist(a, b) ** 0.5, math.dist(b, c) ** 0.5, math.dist(c, d) ** 0.5])]; n = max(1, round(math.dist(b, c) / step))
        for u in np.linspace(t[1], t[2], n, endpoint=False):
            A = [(t[i + 1] - u) / (t[i + 1] - t[i]) * v + (u - t[i]) / (t[i + 1] - t[i]) * w for i, (v, w) in enumerate(((a, b), (b, c), (c, d)))]
            C = [(t[2] - u) / (t[2] - t[0]) * A[0] + (u - t[0]) / (t[2] - t[0]) * A[1], (t[3] - u) / (t[3] - t[1]) * A[1] + (u - t[1]) / (t[3] - t[1]) * A[2]]
            z = (t[2] - u) / (t[2] - t[1]) * C[0] + (u - t[1]) / (t[2] - t[1]) * C[1]; out.append((r1(z[0]), r1(z[1])))
    return out + [(r1(p[-1][0]), r1(p[-1][1]))]
def put(l, q, room=7):                    # a corner on this line. any other point right next to it goes, unless it's an end
    i = min(range(len(l) - 1), key=lambda i: LineString(l[i:i + 2]).distance(Point(q))); l.insert(i + 1, q); l[:] = [v for k, v in enumerate(l) if v == q or k in (0, len(l) - 1) or math.dist(v, q) > room]
def cross(l, r):                          # both of them get a corner where they cross
    x = LineString(l).intersection(LineString(pts(r))); assert x.geom_type == "Point", (name(r), x); q = (r1(x.x), r1(x.y)); put(l, q); p = pts(r); put(p, q, 5); r["p"] = flat(p); return q

mid = np.array(smooth(LINE), float); d = np.gradient(mid, axis=0); d /= np.hypot(*d.T)[:, None]; side = lambda k: [(r1(x), r1(y)) for x, y in mid + np.stack([-d[:, 1], d[:, 0]], 1) * HALF * k]
S, U = side(1), side(-1); S[0], U[0] = SB, NB; END = (r1(mid[-1][0]), r1(mid[-1][1])); S[-2:] = [END]; U[-2:] = [END]      # S goes south, U is the other one, still written down going south
like = {k: v for k, v in next(r for r in R if r.get("x") == "span").items() if k in ("c", "w", "n", "k", "s")}
wash = next(r for r in R if name(r) == "Washington Boulevard" and not r.get("b") and pts(r)[0][0] < -2140 < pts(r)[-1][0])
ramp = min((r for r in R if r.get("x") == "stack" and r["c"] == 5), key=lambda r: math.dist(pts(r)[0], (-1279.3, 1756.1)))      # i-10 south to the loop going west
down = min((r for r in R if r.get("x") == "stack" and r["c"] == 5), key=lambda r: math.dist(pts(r)[-1], (-1794.2, 2849.6)))      # the loop to i-10 south

def light(r):                             # one light for both halves
    a, b = cross(S, r), cross(U, r); i = len(M["ctrls"]); M["signals"] += [[*a, i], [*b, i]]; x, y = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; j = min(range(1, len(mid) - 1), key=lambda j: math.dist(mid[j], (x, y)))
    M["ctrls"].append({"x": r1(x), "y": r1(y), "a": round(math.atan2(d[j][1], d[j][0]), 3)}); print("light at", a, b)
old = next(r for r in R if name(r) == "Walden Road"); p = pts(old); was = p[-1]; assert was in pts(ramp)
light(wash); light(ramp)
ramp["p"] = flat([q for q in pts(ramp) if q != was])
# waldon't. it turns in square, over the one half and on to the other, so you can go both ways
i = min(range(1, len(S) - 1), key=lambda i: math.dist(S[i], WALDEN)); j = min(range(1, len(U) - 1), key=lambda j: math.dist(U[j], S[i])); a, b = S[i], U[j]; w = np.subtract(b, a) / math.dist(a, b); keep = [q for q in p if q[1] < 2000]
old["p"] = flat(keep[:-1] + smooth([keep[-1], tuple(np.add(b, w * 45 + np.array([4, -14]))), tuple(np.add(b, w * 16)), b], 14) + [a]); M["stops"] += [list(a), list(b)]; print("waldon't comes out at", b)

new = [{**like, "o": 1, "p": flat(S)}, {**like, "o": 1, "p": flat(U[::-1])}, {**like, "p": flat(smooth(REST))}]
q = min((v for v in pts(down) if v[1] > 2600), key=lambda v: abs(v[1] - 2752)); new.append({"c": 5, "w": 7, "k": 14737632, "o": 1, "p": flat(smooth(GETON + [q], 12))}); print("gets on at", q)
# that street used to just stop at the lot. now it's downleaux that keeps going, and the lot hooks on to it
fee = next(r for r in R if name(r) == "Convenience Fee Road"); p = pts(fee); assert p[:2] == [GATE, UNDER]; fee["p"] = flat(p[1:]); l = pts(new[2]); v = min(l, key=lambda v: abs(v[1] - 2922)); M["stops"].append(list(GATE)); R.append({"c": 7, "w": 8, "k": 14408406, "x": "alltheway", "p": flat([GATE, v])})
for r in new: R.append({**r, "x": "alltheway"})

L = [LineString(pts(r)) for r in new]; print("meters", [round(l.length) for l in L])
for r in R:
    for o, l in zip(new, L):
        if r.get("x") != "alltheway" and r["c"] < 9 and LineString(pts(r)).intersects(l) and not set(pts(r)) & set(pts(o)): print("crosses", name(r), r.get("x"), {k: r[k] for k in ("b", "up", "d") if k in r})
way = unary_union([l.buffer(r["w"] / 2 + 4.5) for l, r in zip(L, new)] + [LineString(pts(old)).buffer(8.5)])
for b in M["buildings"]:
    if len(b["p"]) >= 6 and Polygon(pts(b)).buffer(0).intersects(way): print("LOOK a building's in the way", b["p"][:2], b.get("lm"))
# nothing in real.json's standing in it, no trees or pavement out there, so that one stays how it is
json.dump(M, open(f"{WEB}/map.json", "w"), separators=(",", ":"), ensure_ascii=False)
