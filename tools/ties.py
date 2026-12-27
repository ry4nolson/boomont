"""every spot where a town's streets meet a road that's already on boomont's map, or another town's, written in that town's near.json.
the game bends boomont's roads smooth before the town shows up, and it needs to know which points can't move. if one does, the two roads still
touch but nobody can turn there, and the directions send you all the way around the loop. tools/town.py runs this by itself.
run it after anything that moves roads on web/map.json: python3 tools/ties.py. no installs."""
import json, os

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "web")
load = lambda f: json.load(open(os.path.join(WEB, f)))
spots = lambda m: {v for r in m["roads"] if r["c"] <= 8 for v in zip(r["p"][::2], r["p"][1::2])}
towns = load("towns/list.json"); at = {t: spots(load(f"towns/{t}/map.json")) for t in towns}; main = spots(load("map.json"))
for t in towns:
    ties = sorted(at[t] & (main | set().union(*(at[o] for o in towns if o != t)))); f = os.path.join(WEB, "towns", t, "near.json"); near = json.load(open(f))
    json.dump({**near, "ties": ties}, open(f, "w"), separators=(",", ":")); print(t, len(ties))
