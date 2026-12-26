# maloo's collar is orange. his picture had it so dark it came out red in the game, this brightens it and leaves the rest of him alone.
# once, right after pack.mjs: python3 tools/crew/collar.py source/maloo.webp web/crew/maloo.webp
import sys
import numpy as np
from PIL import Image
im = Image.open(sys.argv[1]); a = np.asarray(im.convert("RGB")).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
ramp = lambda lo, hi, x: np.clip((x - lo) / (hi - lo), 0, 1)
k = ramp(0.68, 0.84, 1 - b / np.maximum(r, 1)) * ramp(90, 130, r) * ramp(0.62, 0.5, g / np.maximum(r, 1))      # way more orange than any fur he's got
light = np.clip(r / 205, 0, 1.12)[..., None]
out = a + (np.minimum(light * [246, 112, 14], 255) - a) * k[..., None]
Image.fromarray(out.round().astype(np.uint8)).save(sys.argv[2], quality=90, method=6, icc_profile=im.info.get("icc_profile"))
print(int((k > 0.5).sum()), "dots of collar")
