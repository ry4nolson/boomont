# gets the roller skater ready:  python3 skater.py <pulled .json>     goes between pull.js and locals.py. needs numpy
# her feet come off just above the ankle, the skates in web/skates.js cover all of that. meshy gave her ponytail five bones, and here they turn into the one that swings (`tail` in people.js).
import json, sys, numpy as np
f = sys.argv[1]; d = json.load(open(f)); m = d["meshes"][0]; P = np.array(m["pos"]).reshape(-1, 3); F = np.array(m["idx"]).reshape(-1, 3); B = np.array(m["bone"]).reshape(-1, 4); W = np.array(m["wt"]).reshape(-1, 4); names = m["names"]
hair = np.isin(B, [i for i, n in enumerate(names) if n.startswith("Bone_")]); head = names.index("mixamorigHead"); tie = np.array(d["bones"]["Bone_022"])
s = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
k = (W * hair).sum(1) * s(-.075, -.115, P[:, 2]); own = hair.any(1) & (W * hair).sum(1).__gt__(0); names.append("Tail"); rest = np.where(hair, 0, W); keep = rest.sum(1) + (W * hair).sum(1) - k
top = np.argsort(-rest, 1)[:, :2]; r = np.take_along_axis(rest, top, 1); b = np.take_along_axis(B, top, 1); lost = (W * hair).sum(1) - k      # what's too close to her head to swing goes with her head
B[own] = np.c_[np.full(len(P), len(names) - 1), np.full(len(P), head), b][own]; W[own] = np.c_[k, lost, r][own]
ankle = d["bones"]["mixamorigLeftFoot"][1]; 
for q in ("Left", "Right"):      # and her socks get skinny inside the boot, or they poke out when her foot turns
    c = np.array(d["bones"][f"mixamorig{q}Foot"]); u = np.array(d["bones"][f"mixamorig{q}Leg"]) - c; k2 = (P[:, 0] * c[0] > 0) & (P[:, 1] < .3); t = (P[:, 1] - c[1]) / u[1]; mid = c + t[:, None] * u; z = 1 - .55 * (1 - s(ankle + .03, ankle + .115, P[:, 1])); P[k2] = np.c_[mid[:, 0] + (P[:, 0] - mid[:, 0]) * z, P[:, 1], mid[:, 2] + (P[:, 2] - mid[:, 2]) * z][k2]
m["pos"] = P.ravel().round(5).tolist()
F = F[P[F][:, :, 1].min(1) > ankle + .03]
for n in [n for n in d["bones"] if n.startswith("Bone_")]: del d["bones"][n]
m["bone"], m["wt"], m["idx"] = B.ravel().tolist(), W.ravel().round(4).tolist(), F.ravel().tolist(); d["tail"] = tie.round(4).tolist(); json.dump(d, open(f, "w")); print("tail", d["tail"], int((k > .5).sum()), "spots,", len(F), "triangles left")
