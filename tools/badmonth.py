"""the exit off i-10 for the badmonth plant, and the roads around it. what stands there is web/badmonth.js, and O and D in there have to say the same thing.
the real plant's out past town on the way to houston, long side to the interstate, one exit after the last one in town. ours is the first straight piece of i-10 past the stack.
a street goes under i-10 with a ramp on every corner of it, so you can get off and back on from either way. south of that it runs into a road that goes all the way around the plant, and one through the middle.
run it on web/map.json after ends.py, and dip.py after this: python3 tools/badmonth.py. running it twice changes nothing. meters, x east, y south.
the two ramps off work like the one in hook.py: `aux`, x is "hook", and a line each in HOOKS in web/gantry.js."""
import base64, json, math, os, sys, zlib

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web")
M = json.load(open(f"{WEB}/map.json")); REAL = json.load(open(f"{WEB}/real.json")); R, N = M["roads"], M["names"]
if "Long Month Road" in N: sys.exit("already done")
r1 = lambda v: round(float(v) * 10) / 10 + 0.0
pts = lambda r: list(zip(r["p"][::2], r["p"][1::2]))
ease = lambda t: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, t)))

O, D = (-2074.5, 3004.3), (0.9247, -0.3808)      # where the street crosses the northbound side, and which way i-10 runs there, pointed at town. u is along that, v is to the south
P = lambda u, v: (O[0] + D[0] * u - D[1] * v, O[1] + D[1] * u + D[0] * v)
uv = lambda q: ((q[0] - O[0]) * D[0] + (q[1] - O[1]) * D[1], -(q[0] - O[0]) * D[1] + (q[1] - O[1]) * D[0])
I10 = [r for r in R if r["c"] == 0 and r.get("n") is not None and N[r["n"]] == "I 10" and r.get("x") == "stack" and len(r["p"]) > 150]
south = next(r for r in I10 if pts(r)[0][1] < pts(r)[-1][1]); north = next(r for r in I10 if r is not south)
BESIDE, TAPER, SPLIT, OUT, STEP = 10.6, 60, 130, 36.0, 10      # out is how far from the middle of its side of i-10 a ramp is when it gets to the street
def num(n):
    if n not in N: N.append(n)
    return N.index(n)
def ramp(own, start, off):                # beside i-10, on the right, from one of its corners to the street. on ramps are the same thing drawn backwards
    p = pts(own); i = min(range(len(p)), key=lambda i: math.dist(p[i], start)); p = p[i:] if off else p[:i + 1][::-1]; side = 1 if off else -1; s = [0.0]
    for a, b in zip(p, p[1:]): s.append(s[-1] + math.dist(a, b))
    def on(u): i = next(i for i in range(len(p) - 1) if u <= s[i + 1]); t = (u - s[i]) / (s[i + 1] - s[i]); return tuple(p[i][k] + (p[i + 1][k] - p[i][k]) * t for k in (0, 1))
    def at(u, o): q, a, b = on(u), on(max(0, u - 10)), on(u + 10); d = math.dist(a, b) * side; return q[0] - o * (b[1] - a[1]) / d, q[1] + o * (b[0] - a[0]) / d
    cross = next(u / 2 for u in range(2, 1200) if (uv(on(u / 2))[0] > 0) != (uv(on(0))[0] > 0)); n = round(cross / STEP)
    line = [p[0]] + [at(cross * k / n, BESIDE * ease(cross * k / n / TAPER) + (OUT - BESIDE) * ease((cross * k / n - SPLIT) / (cross - 30 - SPLIT))) for k in range(1, n + 1)]
    end = P(0, uv(line[-1])[1]); line[-1] = end; l = [tuple(map(r1, q)) for q in line]; l[0] = p[0]; aux = [round(TAPER * 0.45), SPLIT]
    if not off: l = l[::-1]; L = sum(math.dist(a, b) for a, b in zip(l, l[1:])); aux = [round(L - SPLIT), round(L - TAPER * 0.45)]
    R.append({"c": 5, "w": 7, "k": 14737632, "o": 1, "x": "hook", "aux": aux, "p": [v for q in l for v in q]}); print("off" if off else "on", p[0], "to", l[-1] if off else l[0], round(cross), "m"); return l[-1] if off else l[0]

W = ramp(south, (-1835.2, 2874.1), True); W2 = ramp(south, (-2333.8, 3090.8), False); E = ramp(north, (-2334.3, 3110.0), True); E2 = ramp(north, (-1839.3, 2899.4), False)
print(W, W2, E, E2)
def snap(a, b):                           # both ramps on one side come to the same corner
    if a == b: return
    for r in R:
        if r.get("x") == "hook":
            q = [a if v == b else v for v in pts(r)]; r["p"] = [v for t in q for v in t]
assert math.dist(W, W2) < 2 and math.dist(E, E2) < 2; snap(W, W2); snap(E, E2)

# ---------------------------------------------------------------- the streets. pieces no longer than 90 meters, and round corners
def street(nm, line, w=9, c=6, stop=()):
    o = [line[0]]
    for a, b in zip(line, line[1:]): n = math.ceil(math.dist(a, b) / 90); o += [(a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n) for t in range(1, n + 1)]
    R.append({"c": c, "w": w, "k": 14408406, "x": "place", "n": num(nm), "p": [r1(v) for q in o for v in q]})
    for q in stop: M["stops"].append([r1(q[0]), r1(q[1])])
def turn(u, v, r, k):                     # a round corner. u, v is the middle of it, k is how many quarter turns in, going west along the front, around and back
    return [P(u - r * math.sin((k + i / 6) * math.pi / 2), v - r * math.cos((k + i / 6) * math.pi / 2)) for i in range(7)]
FRONT, BACK, FAR, MID = 76, 334, -432, -204; F = P(0, FRONT); r = 26
street("Long Month Road", [W, P(0, -10), E, F], 10, 4)
street("Bad Day Drive", [F, P(MID, FRONT)] + turn(FAR + r, FRONT + r, r, 0) + turn(FAR + r, BACK - r, r, 1) + [P(MID, BACK)] + turn(-r, BACK - r, r, 2) + [F])
street("No Refund Road", [P(MID, FRONT), P(MID, (FRONT + BACK) / 2), P(MID, BACK)], 8, 6, (P(MID, FRONT), P(MID, BACK)))
M["stops"].append(list(map(r1, W))); M["stops"].append(list(map(r1, E)))

# ---------------------------------------------------------------- nothing growing in the way
def gone(q):
    u, v = uv(q); return FAR - 14 < u < 60 and -130 < v < BACK + 14 or -330 < u < 300 and -90 < v < 60
CH = 250; T = REAL["trees"]; raw = zlib.decompress(base64.b64decode(T["d"])); lst, buf, o = [], bytearray(), 0
for key, k in T["i"]:
    i, j = map(int, key.split(",")); keep = [raw[e:e + 3] for e in range(o, o + 3 * k, 3) if not gone(((i + (raw[e] + 0.5) / 256) * CH, (j + (raw[e + 1] + 0.5) / 256) * CH))]; o += 3 * k
    if keep: lst.append([key, len(keep)]); buf += b"".join(keep)
print("trees", len(raw) // 3, "to", len(buf) // 3)
if len(buf) != len(raw): REAL["trees"] = {"i": lst, "d": base64.b64encode(zlib.compress(bytes(buf), 9)).decode()}; json.dump(REAL, open(f"{WEB}/real.json", "w"), separators=(",", ":"))
used = {r["n"] for r in R if "n" in r}; M["names"] = [n if i in used else "" for i, n in enumerate(N)]      # 1700 names of streets that aren't in the small city. they're blank and not gone, so everybody keeps their number. that's 9 kb nobody has to download
json.dump(M, open(f"{WEB}/map.json", "w"), separators=(",", ":"), ensure_ascii=False)
