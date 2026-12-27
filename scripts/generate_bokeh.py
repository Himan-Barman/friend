"""Generate the bouquet's original, deterministic textures with Pillow.

Run from the project with: python scripts/generate_bokeh.py
Requires Pillow. No source media is used.
"""

from math import atan2, cos, exp, hypot, pi, sin, sqrt
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw, ImageFilter

OUTPUT = Path(__file__).resolve().parents[1] / "src" / "assets" / "bokeh"


def overlay_glow(detail, radius, tint):
    alpha = detail.getchannel("A")
    light = Image.new("RGB", detail.size, tint)
    wide = alpha.filter(ImageFilter.GaussianBlur(radius * 1.8)).point(lambda value: value * .42)
    soft = alpha.filter(ImageFilter.GaussianBlur(radius * .58)).point(lambda value: value * .63)
    broad_glow = light.copy()
    broad_glow.putalpha(wide)
    light.putalpha(soft)
    return Image.alpha_composite(Image.alpha_composite(broad_glow, light), detail)


def cubic(a, b, c, d, t):
    u = 1 - t
    return tuple(u**3 * p + 3 * u*u*t * q + 3 * u*t*t * r + t**3 * s
                 for p, q, r, s in zip(a, b, c, d))


def petal():
    # Two rounded shoulders separated by the notch of a cherry blossom.
    segments = [
        ((0, 0), (.22, -.13), (.55, -.39), (.84, -.33)),
        ((.84, -.33), (1.07, -.28), (1.04, -.13), (.86, 0)),
        ((.86, 0), (1.04, .13), (1.07, .28), (.84, .33)),
        ((.84, .33), (.55, .39), (.22, .13), (0, 0)),
    ]
    return [cubic(*segment, i / 16) for segment in segments for i in range(16)] + [(0, 0)]


def flower(size, seed, rose):
    rng = Random(seed)
    center = size / 2
    radius = size * .412
    shape = petal()
    base = Image.new("RGBA", (size, size))
    outlines = Image.new("RGBA", base.size)
    edges = ImageDraw.Draw(outlines)
    sparks = Image.new("RGBA", base.size)
    grains = ImageDraw.Draw(sparks)
    phase = rng.uniform(-.22, .22)

    for ring, (reach, offset) in enumerate(((1, 0), (.64, .53))):
        for petal_index in range(5):
            angle = (petal_index + offset) * 2 * pi / 5 + phase
            ca, sa = cos(angle), sin(angle)
            length = radius * reach * rng.uniform(.93, 1.045)

            def transform(x, y):
                return (center + length * (x * ca - y * sa),
                        center + length * (x * sa + y * ca))

            outline = [transform(*point) for point in shape]
            mask = Image.new("L", base.size)
            ImageDraw.Draw(mask).polygon(outline, fill=255)
            shaded = Image.new("RGBA", base.size)
            pixels = shaded.load()
            crop = mask.getbbox()
            for y in range(crop[1], crop[3]):
                for x in range(crop[0], crop[2]):
                    if not mask.getpixel((x, y)):
                        continue
                    along = ((x - center) * ca + (y - center) * sa) / length
                    vein = .5 + .5 * cos(31 * atan2((y - center) * ca - (x - center) * sa,
                                                    max(2, along * length)))
                    whiten = min(1, max(0, along)) ** (1.6 if ring else .72)
                    if rose:
                        tone = (247, round(57 + 146 * whiten), round(111 + 116 * whiten))
                        alpha = (135 if ring else 87) + round(vein * 32)
                    else:
                        tone = (255, round(87 + 157 * whiten), round(152 + 101 * whiten))
                        alpha = (127 if ring else 46) + round(vein * 26)
                    pixels[x, y] = (*tone, alpha)
            base = Image.alpha_composite(base, shaded)
            edges.line(outline, fill=(255, 230 if ring or rose else 245, 249, 136 if ring else 205),
                       width=2 if ring else 3, joint="curve")
            for _ in range(int((740 if rose else 1420) * reach)):
                x, y = transform(rng.random(), rng.uniform(-.37, .37))
                if not mask.getpixel((int(x), int(y))):
                    continue
                dot = rng.choices((.35, .55, .8, 1.15, 1.65), (15, 36, 31, 14, 4))[0]
                grains.ellipse((x - dot, y - dot, x + dot, y + dot),
                               fill=(255, rng.randint(198, 255), rng.randint(221, 255),
                                     rng.randint(30, 153 if rose else 204)))

    drawing = Image.alpha_composite(base, outlines)
    drawing = Image.alpha_composite(drawing, sparks)
    core = ImageDraw.Draw(drawing)
    core_radius = size * .058
    core.ellipse((center - core_radius, center - core_radius, center + core_radius, center + core_radius),
                 fill=(104, 19, 54, 239) if rose else (107, 30, 68, 224))
    for i in range(103):
        angle = i * 2.39996
        distance = core_radius * .95 * sqrt(i / 103)
        x, y = center + distance * cos(angle), center + distance * sin(angle)
        r = rng.uniform(.5, 1.3)
        core.ellipse((x - r, y - r, x + r, y + r), fill=(255, rng.randint(170, 243), 224, 216))
    return overlay_glow(drawing, size * .031, (238, 90, 157) if rose else (255, 169, 208))


def moon(size):
    rng = Random(782)
    rock = Image.new("L", (size, size))
    for scale, alpha in ((5, 1), (11, .5), (23, .27), (48, .16), (100, .085)):
        noise = Image.new("L", (scale, scale))
        noise.putdata([rng.randrange(256) for _ in range(scale * scale)])
        rock = Image.blend(rock, noise.resize((size, size), Image.Resampling.BICUBIC), alpha)
    craters = [(rng.uniform(-.85, .85), rng.uniform(-.85, .85), rng.uniform(.025, .24))
               for _ in range(22)]
    image = Image.new("RGBA", (size, size))
    pixels = image.load()
    for y in range(size):
        for x in range(size):
            nx, ny = (x + .5) * 2 / size - 1, (y + .5) * 2 / size - 1
            rr = hypot(nx, ny)
            if rr >= 1:
                continue
            nz = sqrt(1 - rr * rr)
            light = max(.12, -.55 * nx - .25 * ny + .80 * nz)
            albedo = .55 + rock.getpixel((x, y)) / 255 * .7
            for cx, cy, width in craters:
                if abs(nx - cx) < width * 2 and abs(ny - cy) < width * 2:
                    d = hypot(nx - cx, ny - cy) / width
                    albedo += .05 * exp(-((d - 1) * 5)**2) - .15 * exp(-2.6 * d*d)
            value = min(255, round(255 * light**.47 * albedo))
            pixels[x, y] = (value, round(value * .9), round(value * .86),
                            round(255 * min(1, (1 - rr) * size / 1.5)))
    return image


def falling_petal():
    size = 120
    rng = Random(93)
    image = Image.new("RGBA", (size, size))
    draw = ImageDraw.Draw(image)
    points = [(29 + 66*x, 59 + 69*y) for x, y in petal()]
    draw.polygon(points, fill=(213, 96, 148, 103))
    draw.line(points, fill=(255, 227, 242, 226), width=2, joint="curve")
    for _ in range(215):
        x, y = rng.randrange(28, 96), rng.randrange(34, 86)
        if image.getpixel((x, y))[3]:
            draw.point((x, y), fill=(255, 222, 237, rng.randrange(84, 233)))
    return overlay_glow(image, 5, (255, 143, 195))


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for name, image in {
        "ivory": flower(480, 347, rose=False),
        "rose": flower(360, 128, rose=True),
        "moon": moon(256),
        "petal": falling_petal(),
    }.items():
        temporary = OUTPUT / f"{name}.tmp"
        image.save(temporary, format="WEBP", quality=88, method=6)
        temporary.replace(OUTPUT / f"{name}.webp")


if __name__ == "__main__":
    main()
