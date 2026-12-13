# The New Year's glasses for the years after 2027: the 2027 cut-outs (tools/season/cut-glasses.py) kept
# exactly as they are, the frame, its outline and every pixel of it, with only the last figure changed to
# the one in the owner's photo of that year (13 Dec 2026: "you can use the same trace, just change the last
# number to as is in my pics"): tools/season/ref/glasses-<year>.webp (two lenses) and
# glasses-<year>-three.webp (three).
# Each year's photo is laid over 2027's by the right lens alone (its rim, rivet and the "2" before the last
# figure, matched by their features: the shots differ a little in their perspective, so a fit of the whole
# frame does not hold at that end); then, inside that lens, the last figure of both (2027's, to go, and the
# year's, to come) is taken from the year's photo, softly edged, and the result is cut out just as 2027's
# was, its alpha 2027's own. Writes assets/season/glasses-<year>(-three).webp; the outline and the lenses'
# middles stay those of assets/season/glasses-2027(-three).json, which every year uses.
# Run: python tools/season/year-glasses.py [--check out-dir]
import json, os, sys
import cv2
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
REF = os.path.join(ROOT, 'tools', 'season', 'ref')
OUT = os.path.join(ROOT, 'assets', 'season')
YEARS = [2028, 2029]
check = sys.argv[sys.argv.index('--check') + 1] if '--check' in sys.argv else None

# per kind: the lenses' middles in the 2027 photo (as tools/season/cut-glasses.py gives them), and where to
# look for the right lens's features (from this x on)
KINDS = {'': {'lenses': [(445, 510), (1232, 510)], 'from': 900},
         '-three': {'lenses': [(375, 495), (836, 500), (1300, 495)], 'from': 1020}}


def lay_over(src, dst, x0):
    """The year's photo, turned and scaled onto 2027's by the features of its right lens."""
    ga, gb = (cv2.cvtColor(i, cv2.COLOR_BGR2GRAY) for i in (src, dst))
    ma, mb = np.zeros_like(ga), np.zeros_like(gb)
    ma[150:800, x0 - 80:] = 255
    mb[150:800, x0:] = 255
    orb = cv2.ORB_create(5000)
    ka, da = orb.detectAndCompute(ga, ma)
    kb, db = orb.detectAndCompute(gb, mb)
    m = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True).match(da, db)
    pa = np.float32([ka[x.queryIdx].pt for x in m])
    pb = np.float32([kb[x.trainIdx].pt for x in m])
    A, inl = cv2.estimateAffinePartial2D(pa, pb, method=cv2.RANSAC, ransacReprojThreshold=2.5, maxIters=5000)
    print('  laid over by', int(inl.sum()), 'of', len(m), 'matches')
    return cv2.warpAffine(src, A, (dst.shape[1], dst.shape[0]), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def last_figure(g, lens):
    """The white strokes of the right lens's second figure (right of its middle), as a mask."""
    cx, cy = lens
    box = np.zeros(g.shape, np.uint8)
    box[cy - 230:cy + 230, cx - 330:cx + 330] = 1
    white = ((g > 140) & (box > 0)).astype(np.uint8)
    white = cv2.morphologyEx(white, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, lab, stats, cents = cv2.connectedComponentsWithStats(white)
    out = np.zeros(g.shape, np.uint8)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] > 80 and cents[i][0] > cx:
            out[lab == i] = 1
    return out


for year in YEARS:
    for kind, k in KINDS.items():
        name = f'glasses-{year}{kind}'
        print(name)
        base = cv2.imread(os.path.join(REF, f'glasses-2027{kind}.webp'), cv2.IMREAD_COLOR)
        theirs = lay_over(cv2.imread(os.path.join(REF, f'{name}.webp'), cv2.IMREAD_COLOR), base, k['from'])
        lens = k['lenses'][-1]
        gone = last_figure(cv2.cvtColor(base, cv2.COLOR_BGR2GRAY), lens)
        come = last_figure(cv2.cvtColor(theirs, cv2.COLOR_BGR2GRAY), lens)
        mask = cv2.dilate(np.maximum(gone, come), np.ones((19, 19), np.uint8)).astype(np.float32)
        mask = cv2.GaussianBlur(mask, (0, 0), 4)[:, :, None]
        # cut out as 2027's was: the same crop and scale (from its lenses' middles), and its alpha
        meta = json.load(open(os.path.join(OUT, f'glasses-2027{kind}.json')))
        cut = cv2.imread(os.path.join(OUT, f'glasses-2027{kind}.webp'), cv2.IMREAD_UNCHANGED)
        (p0, p1), (m0, m1) = (k['lenses'][0], k['lenses'][-1]), (meta['lenses'][0], meta['lenses'][-1])
        s = (m1[0] - m0[0]) / (p1[0] - p0[0])
        bw = round(meta['w'] / s)
        s = meta['w'] / bw
        bx, by = round(p0[0] - m0[0] / s), round(p0[1] - m0[1] / s)
        bh = round(meta['h'] / s)
        while round(bh * s) > meta['h']: bh -= 1
        while round(bh * s) < meta['h']: bh += 1
        # (the crop, to the pixel: the one that makes 2027's own cut-out again from its photo, near the estimate)
        held = cut[:, :, 3] > 0
        def remade(x, y, w, h):
            return cv2.resize(base[y:y + h, x:x + w], (meta['w'], meta['h']), interpolation=cv2.INTER_AREA)
        tries = [(x, y, w, h) for x in range(bx - 3, bx + 4) for y in range(by - 3, by + 4) for w in range(bw - 2, bw + 3) for h in range(bh - 2, bh + 3) if round(h * meta['w'] / w) == meta['h']]
        off = lambda c: float(np.abs(remade(*c).astype(np.int16) - cut[:, :, :3])[held].mean())
        bx, by, bw, bh = min(tries, key=off)
        same = remade(bx, by, bw, bh)
        # (in the cut-out's pixels: the year's figure, kept well inside 2027's outline, so none of the year
        # photo's backdrop comes in at the frame's edge, which its shot does not quite share)
        k_ = cv2.resize(mask[by:by + bh, bx:bx + bw, 0], (meta['w'], meta['h']), interpolation=cv2.INTER_AREA)
        inside = cv2.erode((cut[:, :, 3] > 127).astype(np.uint8), np.ones((31, 31), np.uint8)).astype(np.float32)
        k_ = (k_ * cv2.GaussianBlur(inside, (0, 0), 3))[:, :, None]
        yr = cv2.resize(theirs[by:by + bh, bx:bx + bw], (meta['w'], meta['h']), interpolation=cv2.INTER_AREA)
        rgb = (yr * k_ + cut[:, :, :3] * (1 - k_)).astype(np.uint8)
        print('  crop', bx, by, bw, bh, '2027 made again: largest difference', int(np.abs(same.astype(int) - cut[:, :, :3].astype(int))[held].max()))
        rgba = np.dstack([rgb, cut[:, :, 3]])
        cv2.imwrite(os.path.join(OUT, name + '.webp'), rgba, [cv2.IMWRITE_WEBP_QUALITY, 92])
        if check:
            ground = np.zeros((cut.shape[0] + 40, cut.shape[1] + 40, 3), np.uint8)
            ground[:] = (60, 30, 120)
            a = rgba[:, :, 3:4].astype(np.float32) / 255
            ground[20:-20, 20:-20] = (rgba[:, :, :3] * a + ground[20:-20, 20:-20] * (1 - a)).astype(np.uint8)
            cv2.imwrite(os.path.join(check, name + '-check.png'), ground)
