"""puts in dudd's, the liquor store on felon just past downleaux. the strip it's in was already on the map, so this only cuts the end store
off of it to get its own building. run it on web/map.json after bookem.py: python3 tools/dudds.py
what it looks like is in web/dudds.js. running it twice changes nothing. meters, x east, y south."""
import json, os, sys

F = os.path.join(os.path.dirname(__file__), "../web/map.json")
m = json.load(open(F)); B = m["buildings"]
if any(b.get("lm") == "dudds strip" for b in B): sys.exit("already done")
WHOLE = [-2518.6, 367.7, -2495.2, 367.3, -2495.2, 361.5, -2479.2, 361.3, -2479.1, 367.7, -2461.6, 367.4, -2462.3, 316.1, -2448.3, 315.9, -2447.3, 384.5, -2467.0, 384.8, -2466.9, 389.6, -2489.2, 390.0, -2489.1, 396.4, -2518.1, 396.9]
i = next((i for i, b in enumerate(B) if b["p"] == WHOLE), None)
assert i is not None, "the strip moved"
rest, CUT = B[i], [-2489.2, 361.4]
end = {**rest, "p": WHOLE[:6] + CUT + WHOLE[-4:]}            # the end store, the one that sticks out closest to the road
rest["p"] = CUT + WHOLE[6:-4]; rest["lm"] = "dudds strip"    # everybody else. same roof, no sign
B.append(end)
# the pavement out front, painted over the photo. the photo has trees over it, and the game took those for grass
m["areas"].append({"k": "lot", "own": 1, "p": [-2522, 398, -2489.2, 398, -2489.2, 390, -2467, 389.6, -2467, 384.8, -2446, 384.5, -2446, 404.6, -2522, 404.6]})
json.dump(m, open(F, "w"), separators=(",", ":")); print("dudd's: in")
