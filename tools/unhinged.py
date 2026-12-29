"""the streets for boomont unhinged high af. the real school's on fannett, right where it comes off 4th by washington, and that whole corner was an empty field.
fannett leaves 4th on a slant, goes down past the front of the school, turns at the parking lot, and it's tardy slip road from there around the back to 4th again.
what stands there is web/unhinged.js. O and D in there have to match these. run it on web/map.json after fraud.py, then ties.py and squeeze.py: python3 tools/unhinged.py
running it twice changes nothing. no installs. meters, x east, y south."""
import json, math, os, sys

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web/map.json")
m = json.load(open(F)); R, N = m["roads"], m["names"]
if "Tardy Slip Road" in N: sys.exit("already done")
r1 = lambda v: round(v * 10) / 10 + 0.0
O, D = (-838.5, 1433.5), (.8, -.6); V = (-D[1], D[0])      # the corner at 4th. u goes up fannett toward town, v goes away from it, so the school's all in minus u
P = lambda u, v: (r1(O[0] + D[0] * u + V[0] * v), r1(O[1] + D[1] * u + V[1] * v))
BACK = (-689.1, 1824.1)                                    # where it comes back out on 4th
for q in (O, BACK): assert any(q in zip(r["p"][::2], r["p"][1::2]) for r in R if r.get("n") is not None and N[r["n"]] == "South 4th Street"), "4th moved"
def num(n):
    if n not in N: N.append(n)
    return N.index(n)
def street(n, c, w, line, at=()):                          # no piece longer than 90 meters
    o = [line[0]]
    for a, b in zip(line, line[1:]):
        k = math.ceil(math.dist(a, b) / 90); o += [(r1(a[0] + (b[0] - a[0]) * t / k), r1(a[1] + (b[1] - a[1]) * t / k)) for t in range(1, k)] + [b]
    R.append({"c": c, "w": w, "k": 14408406, "x": "place", **({"n": num(n)} if n else {}), "p": [v for q in o for v in q]})
turn = lambda u, v, r, a, b, n=6: [P(u + r * math.cos(math.radians(a + (b - a) * i / n)), v + r * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]

LOT, BEND, SIDE = P(-306, 0), P(-332, 0), P(-372, 164)
street("Fannett Road", 3, 10, [O, P(-118, 0), P(-212, 0), LOT, BEND])
end = turn(-332, 318, 40, 180, 116)
street("Tardy Slip Road", 6, 8.5, turn(-332, 40, 40, 270, 180) + [SIDE] + end + [BACK])
street(None, 7, 6, [P(-118, 0)] + turn(-124, 11, 6, 0, 90, 3) + turn(-206, 11, 6, 90, 180, 3) + [P(-212, 0)])      # where you get dropped off
street(None, 7, 8, [LOT, P(-306, 60), P(-306, 110), P(-306, 156)] + turn(-314, 156, 8, 0, 90, 3)[1:] + [SIDE])        # through the parking lot
json.dump(m, open(F, "w"), separators=(",", ":"), ensure_ascii=False); print("the school's got streets")
