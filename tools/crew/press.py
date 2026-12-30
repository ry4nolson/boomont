"""irons the older bodies' clothes. their pictures came with every fold painted in, dark and bright, and a white stripe down the sleeves, so a plain shirt looked like it'd been slept in.
the part that gets dyed is gray in the picture. keeps the weave, turns the big folds down, and fills in the black bits along the seams. python3 press.py <web> name[:shirt|pants|arms] ... (arms is for a sunburn that quits in a straight line at the sleeve, it evens the red out)   once each, it takes a little more out every time.   needs numpy, scipy and pillow"""
import base64, json, sys
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, distance_transform_edt, gaussian_filter
from eyes import where

web = sys.argv[1]; whole = json.load(open(f"{web}/people.json")); town = {p["name"]: p for p in whole["people"]}; hit = 0
for a in sys.argv[2:]:
    n, _, only = a.partition(":"); path = f"{web}/p/people-{n}.webp"; im = Image.open(path); mode = im.mode; px = np.asarray(im.convert("RGBA")).astype(np.float32).copy(); h, w = px.shape[:2]
    for l in town[n]["lod"]:      # her shorts came with a button that thinks it's a shirt
        if n != "shorts": break
        P = np.frombuffer(base64.b64decode(l["pos"]), np.int16).reshape(-1, 4).copy(); uv = np.frombuffer(base64.b64decode(l["uv"]), np.uint16).reshape(-1, 2) / 65535; b = (P[:, 3] == 1) & (np.hypot(uv[:, 0] - .3927, uv[:, 1] - .2145) < .02) & (P[:, 1] < 12000); P[b, 3] = 2; hit |= bool(b.any()); l["pos"] = base64.b64encode(P.tobytes()).decode(); print("button", int(b.sum()))
    l = town[n]["lod"][0]; g = lambda k, t, c: np.frombuffer(base64.b64decode(l[k]), t).reshape(-1, c); F = g("idx", np.uint16, 3).astype(int); uv = g("uv", np.uint16, 2) / 65535; grp = g("pos", np.int16, 4)[:, 3]
    if only == "arms":
        b, wt = g("bone", np.uint8, 4), g("wt", np.uint8, 4); arm = (np.isin(b, [7, 8, 9, 12, 13, 14]) * wt.astype(int)).sum(1) > 128; T, _ = where(uv, F[arm[F].all(1)], w, h); c = px[..., :3]; s = c.sum(2) + 1; on = (T >= 0) & (px[..., 3] > 185) & (px[..., 3] < 225) & (s > 120) & (c[..., 0] / s > .37)
        share = c / s[..., None]; want = np.percentile(share[on], 25, 0); want[1] = np.percentile(share[on][:, 1], 75); want /= want.sum(); k = np.clip(gaussian_filter(on.astype(np.float32), 1.5), 0, 1)[..., None] * .8 * on[..., None]; lum = c @ np.array([.3, .55, .15]); new = share + (want - share) * k; new *= (lum / np.maximum(new @ np.array([.3, .55, .15]), 1e-3))[..., None]; c[on] = np.clip(new[on], 0, 255); print(n, "arms", int(on.sum()), "red was %.3f to %.3f, now %.3f" % (np.percentile(share[on][:, 0], 25), np.percentile(share[on][:, 0], 95), want[0]))
    for k in (1, 2):
        if only and only != ("", "shirt", "pants")[k]: continue
        T, _ = where(uv, F[(grp[F] == k).all(1)], w, h); on = T >= 0
        if not on.any(): continue
        lum = px[..., :3].mean(2); mid = np.median(lum[on]); ok = on & (lum > mid * .42); lum = np.clip(lum, mid * .62, mid * 1.2) if k == 1 else lum; blur = lambda x, s: gaussian_filter(np.where(ok, x, 0), s) / np.maximum(gaussian_filter(ok.astype(np.float32), s), 1e-3)
        fold, fine = blur(lum, 26), blur(lum, 2.2); flat = mid + (fold - mid) * .55 + (fine - fold) * (.24 if k == 1 else .4) + (lum - fine) * .9; near = distance_transform_edt(~ok, return_distances=False, return_indices=True); flat = flat[near[0], near[1]]
        put = binary_dilation(on, iterations=3); px[put, :3] = np.clip(flat[put], 0, 255)[:, None]; print(n, "shirt" if k == 1 else "pants", int(on.sum()), "middle %d, folds %.1f to %.1f" % (mid, np.std((fine - fold)[ok]), np.std((fine - fold)[ok]) * (.24 if k == 1 else .4)))
    Image.fromarray(px.round().astype(np.uint8)).convert(mode).save(path, quality=84, method=6, exact=True, alpha_quality=100)
if hit: json.dump(whole, open(f"{web}/people.json", "w"), separators=(",", ":"))
