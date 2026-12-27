# the skater, after bake.py: her shoes come off (web/skates.js puts skates there), and the ponytail goes on a bone of its own so it swings (`tail` in people.js).
# python3 bake.py ... <scratch dir> <any dir> skater, then python3 skater.py <scratch dir>, then
# node pack.mjs <scratch dir> <meshopt_simplifier.module.js> <scratch dir>/out.json skater, then python3 skater.py <scratch dir> <web dir>. needs numpy and pillow
import json, sys, numpy as np
from PIL import Image
TMP = sys.argv[1]
if len(sys.argv) < 3:
    d = json.load(open(f"{TMP}/skater.json")); J = np.array(d["J"]).reshape(-1, 3); out = []
    for m in d["meshes"]:
        P = np.array(m["pos"]).reshape(-1, 3)
        if P[:, 1].max() < J[17][1] * .7: continue      # shoes
        B, W = np.array(m["bone"]).reshape(-1, 4), np.array(m["wt"]).reshape(-1, 4); B[B == 10] = 9
        if m["grp"][0] == 3:      # hair. what's behind the tie hangs off of it
            cap = P[P[:, 1] > J[5][1]]; back = P[P[:, 2] < np.percentile(P[:, 2], 30)]; y = back[:, 1].max() - .02; z = -.062; k = np.clip((z - P[:, 2]) / .012, 0, 1) * (P[:, 1] < y + .03); low = P[:, 1] < y - .1; k[low & (P[:, 2] < -.02)] = 1
            B, W = np.tile([10, 5, 0, 0], (len(P), 1)), np.stack([k, 1 - k, 0 * k, 0 * k], 1); d["tail"] = [0, round(float(y), 4), z]; print("tail", d["tail"], int((k > .5).sum()), "of", len(P))
        m["bone"], m["wt"] = B.ravel().tolist(), W.ravel().tolist(); out.append(m)
    d["meshes"] = out; json.dump(d, open(f"{TMP}/skater.json", "w"))
else:
    p = json.load(open(f"{TMP}/out.json"))["people"][0]; p["tail"] = json.load(open(f"{TMP}/skater.json"))["tail"]; json.dump(p, open(f"{sys.argv[2]}/crew/skater.json", "w"), separators=(",", ":")); Image.open(f"{TMP}/skater.png").convert("RGBA").save(f"{sys.argv[2]}/crew/skater.webp", quality=86, method=6)
