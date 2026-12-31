"""the bikini body's belly button. makehuman paints one, but it's about gone by the time it's on a phone. this darkens it, once, after a new bake.
python3 tools/crew/navel.py web"""
import sys, os
import numpy as np
from PIL import Image

f = os.path.join(sys.argv[1], "crew/bikini.webp"); im = np.array(Image.open(f).convert("RGB")).astype(float)
X, Y = 370, 734      # where it is in the picture
y, x = np.mgrid[0:im.shape[0], 0:im.shape[1]]
if im[Y, X].sum() < 330: sys.exit("already did it")
hole = np.exp(-(((x - X) / 2.9) ** 2 + ((y - Y) / 3.5) ** 2) ** 1.5); soft = np.exp(-(((x - X) / 7) ** 2 + ((y - Y - 1) / 8) ** 2)); lip = np.exp(-(((x - X) / 4) ** 2 + ((y - Y - 6) / 1.8) ** 2))
line = np.exp(-((x - X) / 3.5) ** 2) * np.clip((Y - y) / 6, 0, 1) * np.clip((y - 697) / 8, 0, 1)      # up the middle
k = (1 - 0.72 * hole) * (1 - 0.13 * soft) * (1 + 0.08 * lip) * (1 - 0.05 * line)
im *= np.stack([k ** 0.85, k, k ** 1.08], 2)
Image.fromarray(im.clip(0, 255).round().astype(np.uint8)).save(f, quality=86, method=6); print(os.path.getsize(f))
