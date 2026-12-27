"""an exit off i-10 south to washyursister. there used to be no way off between calder and loop 409, so the directions went four miles around.
it gets its own lane right after the bridge, then hooks around behind twinkletoe flix and comes up to washyursister
from the south, past where that one's back on the ground. the theater isn't in map.json, web/flicks.js puts it up when the game loads, so nothing in here can see it (LOT is its lot).
run it on web/map.json: python3 tools/hook.py. it goes after exits.py, and it doesn't touch anything exits.py does. running it twice changes nothing. meters, x east, y south.
`aux` means the same thing it does in exits.py."""
import base64, json, math, os, sys, zlib

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web")
M = json.load(open(f"{WEB}/map.json")); REAL = json.load(open(f"{WEB}/real.json")); R, N = M["roads"], M["names"]
if any(r.get("x") == "hook" for r in R): sys.exit("already done")

OFF, SPLIT = (-1262, 1407), 205           # where the lane starts, and how far down it leaves for good
BESIDE, TAPER = 10.6, 60                  # from the middle of the southbound side to the lane, and how long it takes to open up
TURN, END = 72, (-1513.7, 1402.9)         # how big the turns are, and the corner on washyursister
LOT = (-1480, 1507, -1336, 1631)
r1 = lambda v: round(float(v) * 10) / 10 + 0.0
pts = lambda r: list(zip(r["p"][::2], r["p"][1::2]))
ease = lambda t: t * t * (3 - 2 * t)
name = lambda r: N[r["n"]] if r.get("n") is not None else ""

i10 = min((r for r in R if r["c"] == 0 and r.get("o") and pts(r)[0][1] < pts(r)[-1][1]), key=lambda r: min(math.dist(q, OFF) for q in pts(r)))
p = pts(i10); i = min(range(len(p)), key=lambda i: math.dist(p[i], OFF)); p = p[i:]; s = [0.0]
assert any(END in pts(r) for r in R if name(r) == "Washington Boulevard"), "washyursister moved"
for a, b in zip(p, p[1:]): s.append(s[-1] + math.dist(a, b))
def at(u, off=0.0):                       # u meters down i-10 from there, off meters to the right
    f = lambda u: next((a[0] + (b[0] - a[0]) * (u - s[i]) / (s[i + 1] - s[i]), a[1] + (b[1] - a[1]) * (u - s[i]) / (s[i + 1] - s[i])) for i, (a, b) in enumerate(zip(p, p[1:])) if u <= s[i + 1])
    q, a, b = f(u), f(max(0, u - 10)), f(u + 10); d = math.dist(a, b); return q[0] - off * (b[1] - a[1]) / d, q[1] + off * (b[0] - a[0]) / d
line = [p[0]] + [at(u, BESIDE * ease(min(1, u / TAPER))) for u in range(10, SPLIT - 20, 10)]
def turn(q, way, to, r):                  # around to the right till it's pointed at `to`, easing in and out of it
    l, done, want = [], 0.0, to - way
    while done < want: k = min(1, 0.2 + done * 2.5, 0.2 + (want - done) * 2.5); way += 3 / r * k; done += 3 / r * k; q = (q[0] + 3 * math.cos(way), q[1] + 3 * math.sin(way)); l.append(q)
    return l
q, b = line[-1], line[-2]; line += turn(q, math.atan2(q[1] - b[1], q[0] - b[0]), math.pi, TURN); q = line[-1]      # west, along the back of the movie theater
side = turn((0, 0), math.pi, math.pi * 1.5, TURN)[-1][0]; run = q[0] + side - END[0]; assert run > 0, run; q = (q[0] - run, q[1]); line += [(q[0] + run - d, q[1]) for d in range(12, int(run), 12)] + turn(q, math.pi, math.pi * 1.5, TURN); q = line[-1]
n = int((q[1] - END[1]) / 12); line += [(q[0] + (END[0] - q[0]) * i / n, q[1] + (END[1] - q[1]) * i / n) for i in range(1, n + 1)]      # and straight up to the corner
out = [p[0]]
for v in line[1:-1]:
    if math.dist(v, out[-1]) > 8.5 and math.dist(v, END) > 6: out.append((r1(v[0]), r1(v[1])))
out.append(END); L = sum(math.dist(a, b) for a, b in zip(out, out[1:]))
R.append({"c": 5, "w": 7, "k": 14737632, "o": 1, "x": "hook", "aux": [round(TAPER * 0.45), SPLIT], "p": [v for q in out for v in q]}); print(len(out), "points,", round(L), "m, off at", p[0])

def near(q):                              # how far from the middle of it
    best = 1e9
    for a, b in zip(out, out[1:]): d = math.dist(a, b) ** 2 or 1; t = max(0, min(1, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / d)); best = min(best, math.dist((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), q))
    return best
for b in M["buildings"]:
    if min(near(v) for v in pts(b)) < 12: print("LOOK a building's in the way", b["p"][:2], b.get("lm"))
if any(LOT[0] - 8 < x < LOT[2] + 8 and LOT[1] - 8 < y < LOT[3] + 8 for x, y in out): print("LOOK it's on the theater's lot")
CH = 250; T = REAL["trees"]; raw = zlib.decompress(base64.b64decode(T["d"])); lst, buf, o = [], bytearray(), 0      # no trees coming up through it
for key, k in T["i"]:
    i, j = map(int, key.split(",")); keep = [raw[e:e + 3] for e in range(o, o + 3 * k, 3) if near(((i + (raw[e] + 0.5) / 256) * CH, (j + (raw[e + 1] + 0.5) / 256) * CH)) > 9]; o += 3 * k
    if keep: lst.append([key, len(keep)]); buf += b"".join(keep)
print("trees", len(raw) // 3, "to", len(buf) // 3); REAL["trees"] = {"i": lst, "d": base64.b64encode(zlib.compress(bytes(buf), 9)).decode()}
json.dump(REAL, open(f"{WEB}/real.json", "w"), separators=(",", ":")); json.dump(M, open(f"{WEB}/map.json", "w"), separators=(",", ":"), ensure_ascii=False)
