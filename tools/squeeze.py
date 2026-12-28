#!/usr/bin/env python3
"""packs map.json and real.json tighter without changing anything in them. everybody downloads both before they can play.
python3 tools/squeeze.py, after any script that touches them. needs `pip install zopfli`. takes about five seconds."""
import base64, json, os, zlib
import zopfli.zlib

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../web")


def short(o):      # 1950.0 is 1950
    if isinstance(o, float) and o == int(o): return int(o)
    if isinstance(o, list): return [short(v) for v in o]
    if isinstance(o, dict): return {k: short(v) for k, v in o.items()}
    return o


for name in ("map", "real"):
    path = f"{WEB}/{name}.json"; was = os.path.getsize(path); m = json.load(open(path))
    for k in ("pave", "trees"):
        if k in m:
            raw = zlib.decompress(base64.b64decode(m[k]["d"])); d = zopfli.zlib.compress(raw, numiterations=15); assert zlib.decompress(d) == raw; m[k]["d"] = base64.b64encode(d).decode()
    m = short(m); json.dump(m, open(path, "w"), separators=(",", ":"), ensure_ascii=False); print(name, was, "to", os.path.getsize(path))
