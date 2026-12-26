"""the rest of the dogass dealerships. the small city only kept one car lot, and it's no joke that one company owns them all if there's only one.
these go in stores by the freeway that didn't have a name. run it on web/map.json, any time after stack.py: python3 tools/dogass.py
the name's in web/names.js (BY_KIND, "shop:car") and the pennants out front are DEAL in web/flags.js. running it twice changes nothing."""
import json, os

F = os.path.join(os.path.dirname(__file__), "../web/map.json")
m = json.load(open(F)); P = m["pois"]
AT = [(-3726, -1655), (-1211, 969)]       # the middle of each store. x east, y south, meters
new = [{"x": x, "y": y, "n": "car lot", "k": "shop:car"} for x, y in AT if not any(p["k"] == "shop:car" and p["x"] == x and p["y"] == y for p in P)]
P.extend(new)
json.dump(m, open(F, "w"), separators=(",", ":"), ensure_ascii=False); print("dogass:", len(new), "more")
