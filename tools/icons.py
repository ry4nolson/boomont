# the home screen icons, in web/icons/. the rat rod from above (site/img/car.webp) on road sign yellow, same as the website's.
# python3 tools/icons.py. needs pillow. run it again if the car's looks change.
from pathlib import Path
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "web/icons"
YELLOW = (240, 179, 35)
BIG = 1024
car = Image.open(ROOT / "site/img/car.webp").convert("RGBA")


# long is how much of the icon the car's length takes up
def icon(size, long):
    k = BIG * long / car.height
    c = car.resize((round(car.width * k), round(car.height * k)), Image.LANCZOS).rotate(-28, Image.BICUBIC, expand=True)
    at = ((BIG - c.width) // 2, (BIG - c.height) // 2)
    shade = Image.new("L", (BIG, BIG))
    shade.paste(c.getchannel("A").point(lambda v: v * 0.42), (at[0] + 34, at[1] + 40))
    im = Image.new("RGB", (BIG, BIG), YELLOW)
    im.paste((60, 34, 0), (0, 0), shade.filter(ImageFilter.GaussianBlur(14)))
    im.paste(c, at, c)
    return im.resize((size, size), Image.LANCZOS)


OUT.mkdir(exist_ok=True)
# iphones and plain icons use the whole square. android cuts a circle out of the "mask" one, so the car stays inside it
for name, size, long in (("180", 180, 0.92), ("192", 192, 0.92), ("512", 512, 0.92), ("mask", 512, 0.72)):
    icon(size, long).quantize(256, dither=Image.Dither.FLOYDSTEINBERG).save(OUT / f"{name}.png", optimize=True)
