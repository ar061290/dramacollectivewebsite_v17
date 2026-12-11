"""The October cover with snow on its top edge, for the writer statue's book at Christmas (src/scene/writerStatue.js)
and the picture laid over it on the writers' page (src/writers/opening.js, src/season/christmas.js): a soft white
bank along the top, its underside in soft round lumps, shaded as the snow on the page's strips
is (white, then #f3eef0, then #d9d0dc at its foot) and with their soft shadow under it.

    python tools/season/bake-cover-snow.py   (Pillow and NumPy)

reads assets/publication/cover-october-2026.webp and writes public/xmas/cover-october-2026.webp. The same seed
gives the same snow, so making it again changes nothing.
"""
import math, os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
SRC = os.path.join(ROOT, 'assets', 'publication', 'cover-october-2026.webp')
OUT = os.path.join(ROOT, 'public', 'xmas', 'cover-october-2026.webp')
SS = 2  # drawn at twice the size, then shrunk: smooth edges


def main():
    cover = Image.open(SRC).convert('RGB')
    W, H = cover.size
    w, h = W * SS, H * SS
    rnd = random.Random(1225)

    # the bank's underside: a few slow waves and a quicker ripple, 4-7% of the height down
    waves = [(rnd.uniform(1.2, 3.4), rnd.uniform(0, math.tau), rnd.uniform(0.25, 0.5)) for _ in range(4)]
    ripple = [(rnd.uniform(9, 16), rnd.uniform(0, math.tau), rnd.uniform(0.05, 0.1)) for _ in range(3)]

    def depth(x):
        u = x / w
        d = 0.036
        for f, p, a in waves:
            d += 0.012 * a * math.sin(u * f * math.tau + p)
        for f, p, a in ripple:
            d += 0.012 * a * math.sin(u * f * math.tau + p)
        return d * h

    pts = [(0, 0)] + [(x, depth(x)) for x in range(0, w + 1, 4)] + [(w, 0)]
    # its underside pillowed: round lumps along it, as snow settles in clumps
    lumps = []
    x = -0.02 * w
    while x < w * 1.02:
        r = rnd.uniform(0.016, 0.042) * w
        lumps.append((x, depth(x) - r * rnd.uniform(0.45, 1.0), r))
        x += r * rnd.uniform(0.6, 1.5)

    shape = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(shape)
    d.polygon(pts, fill=255)
    for x, y, r in lumps:
        d.ellipse([x - r, y - r, x + r, y + r], fill=255)
    shape = shape.filter(ImageFilter.GaussianBlur(1.5 * SS)).point(lambda v: 255 if v > 127 else 0)

    # its colour: white at the top, then the strips' cream and lilac at its foot (per column, by how far down
    # the bank it is there), with a cool sheen near the bottom edge
    a = np.asarray(shape, dtype=np.float32) / 255
    ys = np.arange(h, dtype=np.float32)[:, None]
    foot = np.array([depth(x) + 0.03 * w for x in range(w)], dtype=np.float32)[None, :]
    t = np.clip(ys / np.maximum(foot, 1), 0, 1.6)
    top, mid, low = np.array([255, 255, 255], np.float32), np.array([0xf3, 0xee, 0xf0], np.float32), np.array([0xd9, 0xd0, 0xdc], np.float32)
    k1 = np.clip(t / 0.7, 0, 1)[..., None]
    k2 = np.clip((t - 0.7) / 0.5, 0, 1)[..., None]
    col = top * (1 - k1) + mid * k1
    col = col * (1 - k2) + low * k2
    # a little grain, as snow has
    grain = np.random.default_rng(7).normal(0, 2.2, (h, w, 1)).astype(np.float32)
    col = np.clip(col + grain, 0, 255)

    # the shadow it casts on the cover: soft, a little below it
    sh = Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5 * SS))
    sh = np.roll(np.asarray(sh, dtype=np.float32) / 255, 3 * SS, axis=0) * 0.32

    base = np.asarray(cover.resize((w, h), Image.LANCZOS), dtype=np.float32)
    base = base * (1 - sh[..., None])
    out = base * (1 - a[..., None]) + col * a[..., None]
    img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).resize((W, H), Image.LANCZOS)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    img.save(OUT, 'WEBP', quality=88, method=6)
    print(OUT, img.size, os.path.getsize(OUT))


if __name__ == '__main__':
    main()
