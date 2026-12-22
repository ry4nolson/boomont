#!/usr/bin/env python3
"""turn raw overpass json for beaumont into one compact map.json the game loads.

usage: python3 tools/build_map.py data/raw web/map.json

coords come out in meters, x east, y south (screen space), origin at downtown.
"""
import json, math, os, sys

RAW, OUT = sys.argv[1], sys.argv[2]

# downtown beaumont, roughly orleans st and calder ave
LAT0, LON0 = 30.0860, -94.1018
MLAT = 111132.0
MLON = 111320.0 * math.cos(math.radians(LAT0))


def proj(lat, lon):
    return (round((lon - LON0) * MLON, 1), round(-(lat - LAT0) * MLAT, 1))


def load(name):
    p = os.path.join(RAW, name)
    if not os.path.exists(p):
        print("missing", name)
        return []
    try:
        with open(p) as f:
            return json.load(f).get("elements", [])
    except ValueError:
        print("bad json, skipping", name)
        return []


def flat(geom):
    out = []
    for g in geom:
        x, y = proj(g["lat"], g["lon"])
        out += [x, y]
    return out


def simplify(pts, tol, force=None):
    """douglas peucker on a flat [x,y,...] list."""
    n = len(pts) // 2
    if n < 3:
        return pts
    keep = [False] * n
    keep[0] = keep[-1] = True
    anchors = sorted({0, n - 1} | set(force or ()))
    for i in anchors:
        keep[i] = True
    stack = list(zip(anchors, anchors[1:]))
    while stack:
        a, b = stack.pop()
        ax, ay, bx, by = pts[2 * a], pts[2 * a + 1], pts[2 * b], pts[2 * b + 1]
        dx, dy = bx - ax, by - ay
        L = math.hypot(dx, dy)
        best, bi = -1, -1
        for i in range(a + 1, b):
            px, py = pts[2 * i], pts[2 * i + 1]
            if L < 1e-6:  # closed ring, endpoints coincide
                d = math.hypot(px - ax, py - ay)
            else:
                d = abs(dy * px - dx * py + bx * ay - by * ax) / L
            if d > best:
                best, bi = d, i
        if best > tol:
            keep[bi] = True
            stack += [(a, bi), (bi, b)]
    out = []
    for i in range(n):
        if keep[i]:
            out += [pts[2 * i], pts[2 * i + 1]]
    return out


def stitch(ways):
    """join member way geometries into closed rings by matching endpoints."""
    segs = [list(w) for w in ways if len(w) >= 2]
    rings = []
    while segs:
        cur = segs.pop()
        changed = True
        while changed and cur[0] != cur[-1]:
            changed = False
            for i, s in enumerate(segs):
                if s[0] == cur[-1]:
                    cur += s[1:]
                elif s[-1] == cur[-1]:
                    cur += s[::-1][1:]
                elif s[-1] == cur[0]:
                    cur = s + cur[1:]
                elif s[0] == cur[0]:
                    cur = s[::-1] + cur[1:]
                else:
                    continue
                segs.pop(i)
                changed = True
                break
        rings.append(cur)
    return rings


def rel_rings(el):
    outer, inner = [], []
    for m in el.get("members", []):
        if m.get("type") != "way" or "geometry" not in m:
            continue
        g = [(p["lat"], p["lon"]) for p in m["geometry"] if p]
        (inner if m.get("role") == "inner" else outer).append(g)
    def conv(rs):
        out = []
        for r in stitch(rs):
            f = []
            for lat, lon in r:
                f += list(proj(lat, lon))
            out.append(f)
        return out
    return conv(outer), conv(inner)


# ---------------------------------------------------------------- roads
ROAD = {  # class code, width in meters
    "motorway": (0, 15), "trunk": (1, 13), "primary": (2, 11), "secondary": (3, 10),
    "tertiary": (4, 9), "motorway_link": (5, 7), "trunk_link": (5, 7), "primary_link": (5, 7),
    "secondary_link": (5, 7), "tertiary_link": (5, 7), "residential": (6, 7.5),
    "unclassified": (6, 7), "living_street": (6, 6), "road": (6, 7), "service": (7, 4.5),
    "track": (8, 3.5), "footway": (9, 2), "path": (9, 2), "cycleway": (9, 2), "pedestrian": (9, 4),
    "steps": (9, 2),
}
roads = []
# count how many drivable/walkable ways touch each osm node, so junctions survive simplification
node_use = {}
# signals, stop signs and crosswalks are nodes on the road ways, so keep those vertices too
ctrl_nodes = {}
for el in load("nodes.json"):
    if el.get("type") == "node":
        ctrl_nodes[el["id"]] = (el["tags"].get("highway"), el["lat"], el["lon"])
for nd in ctrl_nodes:
    node_use[nd] = 2
for el in load("roads.json"):
    if el.get("type") == "way" and el.get("tags", {}).get("highway") in ROAD:
        for nd in set(el.get("nodes", [])):
            node_use[nd] = node_use.get(nd, 0) + 1
names = {}
for el in load("roads.json"):
    if el.get("type") != "way" or "geometry" not in el:
        continue
    t = el.get("tags", {})
    hw = t.get("highway")
    if hw not in ROAD:
        continue
    cls, w = ROAD[hw]
    try:
        lanes = int(t.get("lanes", "0"))
        if lanes and cls <= 6:
            w = max(w, lanes * 3.4)
    except ValueError:
        pass
    nds = el.get("nodes", [])
    force = [i for i, nd in enumerate(nds) if node_use.get(nd, 0) > 1] if len(nds) == len(el["geometry"]) else []
    pts = simplify(flat(el["geometry"]), 0.6, force)
    r = {"c": cls, "w": round(w, 1), "p": pts}
    nm = t.get("name") or t.get("ref")
    if nm:
        if nm not in names:
            names[nm] = len(names)
        r["n"] = names[nm]
    if t.get("bridge") == "yes":
        r["b"] = 1
    if t.get("oneway") == "yes":
        r["o"] = 1
    roads.append(r)

# ---------------------------------------------------------------- buildings
def guess_height(t, area):
    """returns (meters, was_guess). beaumont is mostly 1 story, so guesses stay low."""
    h = t.get("height") or t.get("building:height")
    if h:
        try:
            return float(h.replace("m", "").split(";")[0].strip()), False
        except ValueError:
            pass
    lv = t.get("building:levels")
    if lv:
        try:
            return max(1.0, float(lv.split(";")[0])) * 3.2 + 0.8, False
        except ValueError:
            pass
    b = t.get("building", "yes")
    if b in ("garage", "shed", "carport", "garages", "hut", "roof", "kiosk", "service"):
        return 3.0, True
    if b in ("house", "detached", "residential", "bungalow", "semidetached_house", "terrace",
             "cabin", "static_caravan"):
        return 4.0, True
    if b in ("church", "cathedral", "chapel"):
        return 9.0, True
    if b in ("industrial", "warehouse", "manufacture", "hangar"):
        return 7.0, True
    if b in ("apartments", "dormitory"):
        return 7.0, True   # most beaumont complexes are 2 story walkups
    if b in ("hotel", "office", "hospital"):
        return 10.0, True
    if b in ("retail", "commercial", "supermarket", "school"):
        return 5.0, True
    if b in ("tank", "silo", "storage_tank"):
        return 12.0, True
    # untagged "yes" is 90% of the city: assume a house unless the footprint is big
    if area < 400:
        return 4.0, True
    if area < 3000:
        return 5.0, True
    return 6.5, True


# texture style for the renderer: 0 house, 1 shop/commercial, 2 office/tower, 3 industrial,
# 4 church, 5 apartments, 6 shed/garage
def style(t, area, h):
    b = t.get("building", "yes")
    if b in ("garage", "shed", "carport", "garages", "hut", "roof", "kiosk", "service"):
        return 6
    if b in ("house", "detached", "residential", "bungalow", "semidetached_house", "terrace", "cabin"):
        return 0
    if b in ("church", "cathedral", "chapel", "mosque", "temple"):
        return 4
    if b in ("apartments", "dormitory", "hotel"):
        return 5 if h < 14 else 2
    if b in ("industrial", "warehouse", "manufacture", "hangar", "tank", "silo", "storage_tank"):
        return 3
    if b in ("office", "hospital", "university", "government", "civic") or h >= 14:
        return 2
    if b in ("retail", "commercial", "supermarket", "school") or t.get("shop") or t.get("amenity"):
        return 1
    if area < 400:
        return 0
    return 1 if area < 6000 else 3


def ring_area(p):
    a = 0.0
    n = len(p) // 2
    for i in range(n):
        j = (i + 1) % n
        a += p[2 * i] * p[2 * j + 1] - p[2 * j] * p[2 * i + 1]
    return a / 2


buildings = []
guessed = 0
for el in load("buildings.json"):
    t = el.get("tags", {})
    rings = []
    if el["type"] == "way" and "geometry" in el:
        rings = [flat(el["geometry"])]
    elif el["type"] == "relation":
        rings, _ = rel_rings(el)
    for p in rings:
        if len(p) >= 8 and p[:2] == p[-2:]:
            p = p[:-2]
        if len(p) < 6:
            continue
        p = simplify(p + p[:2], 0.3)[:-2] if len(p) > 8 else p
        if len(p) < 6:
            continue
        a = ring_area(p)
        if a < 0:  # make every footprint clockwise in screen space
            n = len(p) // 2
            p = [c for i in range(n - 1, -1, -1) for c in (p[2 * i], p[2 * i + 1])]
        h, g = guess_height(t, abs(a))
        guessed += g
        b = {"p": p, "h": round(h, 1), "t": style(t, abs(a), h)}
        if t.get("name"):
            b["n"] = t["name"]
        buildings.append(b)

# ---------------------------------------------------------------- water
water_polys, rivers = [], []
for el in load("water.json"):
    t = el.get("tags", {})
    if t.get("waterway") and el["type"] == "way" and "geometry" in el:
        ww = t["waterway"]
        if ww in ("riverbank",):
            water_polys.append({"o": [flat(el["geometry"])], "i": []})
            continue
        w = {"river": 40, "canal": 14, "stream": 4, "ditch": 2.5, "drain": 3}.get(ww)
        if w:
            try:
                w = float(t.get("width", w))
            except ValueError:
                pass
            rv = {"w": w, "p": simplify(flat(el["geometry"]), 1.5)}
            if t.get("name"):
                rv["n"] = t["name"]
            rivers.append(rv)
        continue
    kind = "wet" if t.get("natural") == "wetland" else "water"
    if el["type"] == "way" and "geometry" in el:
        water_polys.append({"o": [simplify(flat(el["geometry"]), 1.0)], "i": [], "k": kind})
    elif el["type"] == "relation" and (t.get("natural") == "water" or t.get("type") == "multipolygon"):
        o, i = rel_rings(el)
        if o:
            water_polys.append({"o": [simplify(r, 1.0) for r in o],
                                "i": [simplify(r, 1.0) for r in i], "k": kind})

# ---------------------------------------------------------------- areas
AREA = {
    "park": "park", "golf_course": "park", "pitch": "pitch", "stadium": "pitch",
    "grass": "park", "recreation_ground": "park", "cemetery": "cem", "forest": "wood",
    "meadow": "park", "farmland": "farm", "industrial": "ind", "commercial": "com",
    "retail": "com", "residential": "res", "railway": "ind", "parking": "lot",
}
areas, rails = [], []
for el in load("areas.json"):
    if el.get("type") != "way" or "geometry" not in el:
        continue
    t = el.get("tags", {})
    if t.get("railway") in ("rail", "siding", "spur", "yard", "industrial"):
        rails.append(simplify(flat(el["geometry"]), 1.0))
        continue
    k = AREA.get(t.get("leisure")) or AREA.get(t.get("landuse")) or (
        "lot" if t.get("amenity") == "parking" else None)
    if not k:
        continue
    p = flat(el["geometry"])
    if len(p) < 8 or p[:2] != p[-2:]:
        continue
    areas.append({"k": k, "p": simplify(p, 1.0)})

# ---------------------------------------------------------------- pois
pois = []
for el in load("pois.json"):
    t = el.get("tags", {})
    if el["type"] == "node":
        lat, lon = el["lat"], el["lon"]
    elif "center" in el:
        lat, lon = el["center"]["lat"], el["center"]["lon"]
    else:
        continue
    kind = next((f"{k}:{t[k]}" for k in ("tourism", "historic", "amenity", "leisure", "shop", "man_made") if k in t), "")
    x, y = proj(lat, lon)
    pois.append({"x": x, "y": y, "n": t["name"], "k": kind})

# ---------------------------------------------------------------- signals, stops, crossings
sig_pts = [(proj(la, lo), nd) for nd, (k, la, lo) in ctrl_nodes.items() if k == "traffic_signals"]
ctrls, signals = [], []
for (x, y), nd in sig_pts:   # cluster signal nodes into intersections
    for i, c in enumerate(ctrls):
        if math.hypot(c["x"] - x, c["y"] - y) < 40:
            c["m"].append((x, y)); break
    else:
        ctrls.append({"x": x, "y": y, "m": [(x, y)]})
    i = next(i for i, c in enumerate(ctrls) if (x, y) in c["m"])
    signals.append([x, y, i])
for c in ctrls:
    c["x"] = round(sum(m[0] for m in c["m"]) / len(c["m"]), 1)
    c["y"] = round(sum(m[1] for m in c["m"]) / len(c["m"]), 1)
    # main axis: direction of the biggest road passing near the center
    best = None
    for r in roads:
        if r["c"] > 6:
            continue
        p = r["p"]
        for i in range(0, len(p) - 2, 2):
            ax, ay, bx, by = p[i], p[i + 1], p[i + 2], p[i + 3]
            dx, dy = bx - ax, by - ay
            L2 = dx * dx + dy * dy or 1
            t = max(0, min(1, ((c["x"] - ax) * dx + (c["y"] - ay) * dy) / L2))
            d = math.hypot(ax + dx * t - c["x"], ay + dy * t - c["y"])
            if d < 25 and (best is None or (r["c"], d) < best[0]):
                best = ((r["c"], d), math.atan2(dy, dx))
    c["a"] = round(best[1], 3) if best else 0.0
    del c["m"]
stops = [list(proj(la, lo)) for nd, (k, la, lo) in ctrl_nodes.items() if k in ("stop", "give_way")]
crossings = [list(proj(la, lo)) for nd, (k, la, lo) in ctrl_nodes.items() if k == "crossing"]

# ---------------------------------------------------------------- boundary
boundary = []
for el in load("boundary.json"):
    if el["type"] == "relation":
        o, _ = rel_rings(el)
        boundary = [simplify(r, 5) for r in o]

allx = [p for r in roads for p in r["p"][0::2]]
ally = [p for r in roads for p in r["p"][1::2]]
out = {
    "origin": [LAT0, LON0],
    "bounds": [min(allx), min(ally), max(allx), max(ally)] if allx else [0, 0, 0, 0],
    "names": sorted(names, key=names.get),
    "roads": roads, "buildings": buildings, "water": water_polys, "rivers": rivers,
    "areas": areas, "rails": rails, "pois": pois, "boundary": boundary,
    "ctrls": ctrls, "signals": signals, "stops": stops, "crossings": crossings,
}
with open(OUT, "w") as f:
    json.dump(out, f, separators=(",", ":"))
print(f"signals {len(signals)} in {len(ctrls)} intersections  stops {len(stops)}  crossings {len(crossings)}")
print(f"roads {len(roads)}  buildings {len(buildings)} ({guessed} guessed heights)  water {len(water_polys)}"
      f"  rivers {len(rivers)}  areas {len(areas)}  rails {len(rails)}  pois {len(pois)}")
print(f"wrote {OUT} {os.path.getsize(OUT)/1e6:.1f} MB")
