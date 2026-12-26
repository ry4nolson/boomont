"""the freeways that change for the towns. 69 used to run off the east side of the map to nowhere, now it ends in port anger (the last bit
of it's a hook in that town). i-10 goes up on stilts through ernge so the streets go under it.
run it on web/map.json after loop.py: python3 tools/tie.py. running it twice changes nothing. meters, x east, y south."""
import json, math, os, sys

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web"); M = json.load(open(f"{WEB}/map.json")); R, N = M["roads"], M["names"]
IN, OUT = (1271.8, 2565.2), (1291.4, 2543.8)      # where 69 stops being boomont's, headed in to port anger and headed back out. town.json has these too
ERNGE = (2230, 3340)
if any(r.get("x") == "tied" for r in R): sys.exit("already done")
pts = lambda r: list(zip(r["p"][::2], r["p"][1::2])); flat = lambda l: [v for q in l for v in q]; name = lambda r: N[r["n"]] if "n" in r else ""

east = [r for r in R if r["c"] == 0 and name(r).startswith("US 69") and max(r["p"][::2]) > 1900 and min(r["p"][1::2]) > 2300]; ends = {q for r in east for q in pts(r)}
for r in R:                               # nothing else can be hanging off the part that goes
    if r not in east and any(q in ends and q[0] > 1300 for q in pts(r)): sys.exit(f"{name(r)} ties on at {pts(r)[0]}")
for r in east:
    p = pts(r)
    if IN in p: r["p"] = flat(p[: p.index(IN) + 1]); r["x"] = "tied"
    elif OUT in p: r["p"] = flat(p[p.index(OUT):]); r["x"] = "tied"
    else: R.remove(r)
n = 0
for r in list(R):
    p = pts(r)
    if r["c"] != 0 or max(x for x, _ in p) < ERNGE[0] or max(y for _, y in p) > 0 or r.get("up"): continue
    k = [i for i, (x, y) in enumerate(p) if ERNGE[0] < x < ERNGE[1]]
    if len(k) < 2: continue
    a, b = k[0], k[-1]; at = R.index(r); new = [{**r, "p": flat(q), **({"up": 1, "x": "tied"} if u else {})} for q, u in ((p[: a + 1], 0), (p[a:b + 1], 1), (p[b:], 0)) if len(q) > 1]; R[at:at + 1] = new; n += 1
json.dump(M, open(f"{WEB}/map.json", "w"), separators=(",", ":"), ensure_ascii=False); print(f"69 ends in port anger, {len(east)} pieces down to {sum(r in R for r in east)}. {n} pieces of i-10 up")
