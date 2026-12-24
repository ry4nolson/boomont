"""puts in book 'em stan, the comic shop on felon, about where the real one is: the strip between phelan and calder. the small city
had nothing there but grass. run it on web/map.json after pinch.py: python3 tools/bookem.py
the building's the real size. what stands on it is in web/homes.js. running it twice changes nothing. meters, x east, y south."""
import json, os, sys

F = os.path.join(os.path.dirname(__file__), "../web/map.json")
m = json.load(open(F)); R = m["roads"]; N = m["names"]
if any(b.get("lm") == "bookem" for b in m["buildings"]): sys.exit("already done")
pairs = lambda p: list(zip(p[::2], p[1::2]))
flat = lambda l: [float(v) for q in l for v in q]
box = lambda x0, y0, x1, y1: flat([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])

# in one driveway and out the other. both ends land on corners phelan already has, so it doesn't have to move
IN, OUT = (-1615.4, 95.0), (-1630.4, 93.7)
assert any("n" in r and N[r["n"]] == "Phelan Boulevard" and IN in pairs(r["p"]) and OUT in pairs(r["p"]) for r in R), "phelan moved"
R.append({"c": 7, "w": 5.4, "k": 14408406, "x": "place", "p": flat([IN, (-1615.4, 112), (-1615.4, 156), (-1618, 160.4), (-1622.9, 162), (-1627.8, 160.4), (-1630.4, 156), (-1630.4, 112), OUT])})
m["buildings"].append({"p": box(-1602, 124, -1586, 161.5), "h": 5.4, "t": 1, "m": "corrugated", "mc": [0.78, 0.86, 0.9], "lm": "bookem"})
m["areas"].append({"k": "lot", "p": box(-1636.4, 110, -1605.2, 166), "own": 1})
m["areas"].append({"k": "clear", "p": box(-1690, 100, -1540, 228)})      # it's grass, so nobody else parks there
json.dump(m, open(F, "w"), separators=(",", ":")); print("book 'em stan: in")
