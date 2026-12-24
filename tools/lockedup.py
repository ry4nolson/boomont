"""puts in dr. lockedup, on the other end of the strip dudd's is in. the building was already on the map, so this only cuts the east store
and the long wing behind it loose from the rest. run it on web/map.json after dudds.py: python3 tools/lockedup.py
what it looks like is in web/lockedup.js. running it twice changes nothing. meters, x east, y south."""
import json, os, sys

F = os.path.join(os.path.dirname(__file__), "../web/map.json")
m = json.load(open(F)); B = m["buildings"]
MINE = [-2466.9, 367.5, -2461.6, 367.4, -2462.3, 316.1, -2448.3, 315.9, -2447.3, 384.5, -2467.0, 384.8]
if any(b["p"] == MINE for b in B): sys.exit("already done")
rest = next((b for b in B if b.get("lm") == "dudds strip"), None)
assert rest and rest["p"][-14:-2] == MINE[2:] + [-2466.9, 389.6], "the strip moved, or dudds.py hasn't run"
B.append({**{k: v for k, v in rest.items() if k != "lm"}, "p": MINE})
rest["p"] = rest["p"][:-14] + MINE[:2] + MINE[-2:] + rest["p"][-4:]      # the one store left in the middle
json.dump(m, open(F, "w"), separators=(",", ":")); print("dr. lockedup: in")
