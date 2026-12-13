# The New Year's party glasses, cut out of the owner's own photographs (13 Dec 2026: "like it is in the pic I
# sent, don't draw your own"): tools/season/ref/glasses-2027.webp (two lenses, "20" and "27") and
# glasses-2027-three.webp (three, "2", "0" and "27"). The glasses' front is taken from the grey backdrop as it
# is (the frame, its rivets, the lenses and the hand-written figures, their pixels untouched); the arms, which
# rise behind it, are cut off along the front's top edge. Each is saved with its backdrop gone as
# assets/season/<name>.webp, and assets/season/<name>.json gives its size, the lenses' middles (in its pixels)
# and its outline (the 3D glasses' front is that shape, src/scene/partyGlasses.js; the photos' glasses are
# that picture, tools/season/bake-glasses.mjs).
# Run: python tools/season/cut-glasses.py [--check out-dir] (the cut-outs over a coloured ground, to look at).
import json, os, sys
import cv2
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(ROOT, 'assets', 'season')
WIDTH = 1200  # the cut-out's width, in pixels
os.makedirs(OUT, exist_ok=True)
check = sys.argv[sys.argv.index('--check') + 1] if '--check' in sys.argv else None


def cut(src, name, lenses, corners):
    im = cv2.imread(os.path.join(ROOT, 'tools', 'season', 'ref', src), cv2.IMREAD_COLOR)
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.int32)
    h, w = g.shape
    # the glasses: what is well darker than the backdrop (about 205 to 220; their shadow on it, 140 and up)
    # (the frame's shine along its top is lighter, so above the lenses' middle a lighter cut; below it a
    # darker one, so the shadow at its foot, darkest where it meets it, stays out)
    def fill(cutoff):
        d = cv2.morphologyEx((g < cutoff).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
        f = d.copy() * 255
        cv2.floodFill(f, np.zeros((h + 2, w + 2), np.uint8), (0, 0), 128)
        return (f != 128).astype(np.uint8)
    mid = int(round(np.mean([y for _, y in lenses])))
    filled = fill(115)
    filled[mid:] = fill(70)[mid:]
    # the front's top edge, column by column: from the lenses' middle height up to where the backdrop shows
    # (the gap between the front and the arm rising behind it); then smoothed, and carried out level to
    # the corners, where the arms' hinges meet the front with no gap
    top = np.full(w, -1)
    for x in range(w):
        if filled[mid, x]:
            y = mid
        else:
            # (the bridge's foot, open below: from just above it)
            ys = np.where(filled[:mid, x])[0]
            if not len(ys):
                continue
            y = ys[-1]
        while y > 0 and filled[y - 1, x]:
            y -= 1
        top[x] = y
    # across the middle (between the arms) the top found so is the front's; out at the corners the arms meet
    # it with no gap, and there the edge is traced by hand from the photograph's rows (`corners`: x, y)
    a, b = corners[0][-1][0], corners[1][0][0]
    xs = np.array([x for x, _ in corners[0]] + list(range(a + 1, b)) + [x for x, _ in corners[1]])
    ys = np.array([y for _, y in corners[0]] + [top[x] for x in range(a + 1, b)] + [y for _, y in corners[1]], float)
    edge = np.interp(np.arange(w), xs, ys)
    k = 9
    edge = np.convolve(np.pad(edge, k // 2, mode='edge'), np.ones(k) / k, mode='valid')
    # the front: inside the outline, below its top edge (the largest piece of it)
    keep = filled.copy()
    for x in range(w):
        keep[: max(0, int(round(edge[x])) - 1), x] = 0
    n, lab, stats, _ = cv2.connectedComponentsWithStats(keep, 8)
    big = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    front = (lab == big).astype(np.uint8)
    # (below the lenses, the slivers of shadow still clinging to the frame's foot taken off: thinner than it)
    opened = cv2.morphologyEx(front, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    front[mid + 60:] = opened[mid + 60:]
    # its outline, and a soft edge a pixel wide
    cs, _ = cv2.findContours(front, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cs, key=cv2.contourArea)
    bx, by, bw, bh = cv2.boundingRect(c)
    pad = 6
    bx, by = max(0, bx - pad), max(0, by - pad)
    bw, bh = min(w - bx, bw + 2 * pad), min(h - by, bh + 2 * pad)
    alpha = cv2.GaussianBlur(front.astype(np.float32), (0, 0), 0.9)
    alpha = np.clip((alpha - 0.15) / 0.7, 0, 1)
    rgba = np.dstack([im, (alpha * 255).astype(np.uint8)])[by:by + bh, bx:bx + bw]
    s = WIDTH / bw
    rgba = cv2.resize(rgba, (WIDTH, int(round(bh * s))), interpolation=cv2.INTER_AREA)
    H = rgba.shape[0]
    cv2.imwrite(os.path.join(OUT, name + '.webp'), rgba, [cv2.IMWRITE_WEBP_QUALITY, 92])
    # the outline, simplified, in the cut-out's pixels
    simple = cv2.approxPolyDP(c, 1.2, True)[:, 0, :]
    outline = [[round((x - bx) * s), round((y - by) * s)] for x, y in simple]
    # the lenses' middles: given in the photo's pixels, by eye (the middle of each lens's opening)
    mids = [[round((x - bx) * s, 1), round((y - by) * s, 1)] for x, y in lenses]
    json.dump({'about': f'Cut out of tools/season/ref/{src} by tools/season/cut-glasses.py: its size, the lenses\' middles and its outline, in its pixels.',
               'w': WIDTH, 'h': H, 'lenses': mids, 'outline': outline}, open(os.path.join(OUT, name + '.json'), 'w'), separators=(',', ':'))
    print(name, WIDTH, H, 'outline points', len(outline), 'lenses', mids)
    if check:
        ground = np.zeros((H + 40, WIDTH + 40, 3), np.uint8)
        ground[:] = (60, 30, 120)
        a = rgba[:, :, 3:4].astype(np.float32) / 255
        ground[20:20 + H, 20:20 + WIDTH] = (rgba[:, :, :3] * a + ground[20:20 + H, 20:20 + WIDTH] * (1 - a)).astype(np.uint8)
        for (x, y) in mids:
            cv2.circle(ground, (int(x) + 20, int(y) + 20), 6, (0, 0, 255), -1)
        cv2.imwrite(os.path.join(check, name + '-check.png'), ground)


# (the lenses' middles, by eye, and the top edge's corners, traced: in the photographs' own pixels)
cut('glasses-2027.webp', 'glasses-2027', [(445, 510), (1232, 510)],
    [[(20, 300), (30, 289), (45, 278), (60, 277), (100, 274), (200, 271), (250, 266), (300, 266), (400, 268)],
     [(1250, 268), (1350, 270), (1450, 271), (1540, 268), (1580, 271), (1610, 276), (1630, 289), (1645, 304), (1660, 320)]])
cut('glasses-2027-three.webp', 'glasses-2027-three', [(375, 495), (836, 500), (1300, 495)],
    [[(20, 318), (30, 308), (45, 296), (60, 291), (100, 291), (160, 291), (250, 288), (300, 287), (400, 288)],
     [(1250, 289), (1400, 288), (1450, 290), (1500, 292), (1540, 294), (1580, 297), (1610, 299), (1630, 300), (1645, 313), (1660, 325)]])
