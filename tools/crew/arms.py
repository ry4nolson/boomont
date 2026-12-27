# ryan's arm tattoos on one picture, for the arms you see from the driver's seat (web/cockpit.js, `RYANS` says where each one is on here)
#   python3 arms.py <tools/crew/ryan> <web/p/ryan-ink.webp>       needs pillow
import sys
from PIL import Image
src, out = sys.argv[1:3]; K = .62; S = Image.new("RGBA", (int(946 * K), int(800 * K)))
for name, x, y in (("amps", 0, 0), ("pi", 422, 0), ("texas", 0, 380), ("piston", 422, 380), ("moss", 604, 380), ("boom", 750, 380)):
    im = Image.open(f"{src}/{name}.png").convert("RGBa"); w, h = im.size; im = im.resize((round(w * K), round(h * K)), Image.LANCZOS).convert("RGBA"); S.paste(im, (round(x * K), round(y * K))); print(name, [round(x * K), round(y * K), *im.size])
S.save(out, quality=82, method=6)
