# puts a packed local in the crowd, in an old body's place. same name as the old one, so saves, missions and the pick your character screen never notice.
# python3 swap.py <pack.mjs out dir> <web> new=old new=old ...      run it after pack.mjs, and again if tools/people/ ever rebakes everybody
import json, shutil, sys
src, web, pairs = sys.argv[1], sys.argv[2], [a.split("=") for a in sys.argv[3:]]; f = f"{web}/people.json"; d = json.load(open(f)); at = {p["name"]: i for i, p in enumerate(d["people"])}
for new, old in pairs:
    p = json.load(open(f"{src}/{new}.json")); was = d["people"][at[old]]; d["people"][at[old]] = {"name": old, "sex": was["sex"], "dye": p["dye"], "J": p["J"], "A": p["A"], "lod": p["lod"]}; shutil.copy(f"{src}/{new}.webp", f"{web}/p/people-{old}.webp"); print(new, "is", old, "now", [l["t"] for l in was["lod"]], "to", [l["t"] for l in p["lod"]], "triangles")
json.dump(d, open(f, "w"), separators=(",", ":"))
