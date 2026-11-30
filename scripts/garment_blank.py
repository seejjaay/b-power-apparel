"""Cut a garment out of a studio product photo and build its blank (the same garment, print removed,
in its own base colours). Both outputs share one alpha mask, so the hero's reveal lines up exactly.

Usage: python scripts/garment_blank.py <images_dir> <scratch_dir> [garment ...]
Writes public/hero/<id>-print.webp and <id>-blank.webp, plus <scratch>/<id>-preview.png.

All coordinates are in the source photo's own pixels.
  outer      loose polygon round the garment (GrabCut finds the real edge inside it)
  bg         polygons forced to background (the mannequin neck)
  regions    painted in order; 'keep' copies the photo, 'fill' recolours to the colour found at `seed`.
             The last region has poly=None and takes whatever is left (the body).
Fill shading: pixels that already match the base colour give the fold shading directly; it is spread
into the printed areas by normalised convolution at a fine and a coarse scale."""
import sys, os, numpy as np, cv2
from PIL import Image

GARMENTS = {
    'polo': dict(
        src='5.webp', smooth_outline=9, color_seed=(1060, 770),    # navy
        outer=[(482,447),(535,402),(745,387),(760,462),(970,530),(1150,845),(1120,875),(1030,942),(895,927),
               (880,1542),(377,1542),(362,920),(265,935),(122,860),(145,815),(295,530)],
        bg=[[(540,370),(735,370),(735,420),(715,470),(690,505),(640,522),(595,505),(565,470),(545,420)]],
        bg_color=[((285,740,378,912),(330,1000))],   # wedge under the left sleeve
        regions=[
            dict(name='collar', mode='keep', poly=[(464,462),(505,395),(545,382),(735,382),(778,440),(778,462),
                 (732,594),(712,600),(658,540),(658,738),(612,738),(612,545),(592,592),(575,596)]),
            dict(name='sleeve_l', mode='fill', seed=(235,770), tol_ab=9, tol_L=14, fine=3, clamp=(0.6, 1.5),
                 poly=[(60,850),(250,515),(302,532),(352,915),(270,945),(80,890)]),
            dict(name='sleeve_r', mode='fill', seed=(1060,770), tol_ab=9, tol_L=14, fine=3, clamp=(0.6, 1.5),
                 poly=[(950,520),(1010,515),(1190,830),(1160,890),(1030,960),(893,925)]),
            dict(name='body', mode='fill', seed=(670,770), tol_ab=3.5, tol_L=14, fine=4, deg=2, clamp=(0.88, 1.06), poly=None),
        ],
        max_h=1000,
    ),
    'tee': dict(
        src='6.webp', smooth_outline=5, color_seed=(528, 380),     # Coca-Cola red
        outer=[(249,256),(408,252),(528,300),(581,436),(577,448),(480,476),(466,500),(468,831),(212,831),
               (200,500),(189,476),(85,456),(89,436),(145,304)],
        bg=[[(255,226),(400,226),(400,262),(388,290),(360,305),(330,310),(300,305),(272,290),(258,262)]],
        regions=[
            dict(name='collar', mode='keep', poly=[(240,255),(268,246),(272,266),(292,294),(330,308),(372,299),
                 (392,270),(396,246),(416,255),(411,286),(386,316),(330,329),(274,319),(247,289)]),
            dict(name='sleeve_l', mode='fill', seed=(169,388), tol_ab=14, tol_L=22, fine=None, smooth=7, clamp=(0.9, 1.1), min_island=150,
                 poly=[(60,465),(130,288),(152,296),(205,478),(150,492),(60,480)]),
            dict(name='sleeve_r', mode='fill', seed=(528,380), tol_ab=14, tol_L=22, fine=None, smooth=7, clamp=(0.9, 1.1), min_island=150,
                 poly=[(497,292),(540,285),(612,420),(602,472),(520,487),(472,480)]),
            dict(name='body', mode='fill', seed=(289,380), base_rgb=(22, 22, 24), tol_ab=5, tol_L=8, fine=None, deg=2, smooth=9, clamp=(0.9, 1.08), min_island=150, poly=None),
        ],
        max_h=1000,
    ),
    'longsleeve': dict(
        src='7.webp', smooth_outline=11, color_seed=(600, 398),     # the print's dark green
        outer=[(420,372),(768,372),(955,455),(985,700),(1030,1310),(910,1335),(902,1460),(898,1490),(270,1510),
               (270,1355),(165,1320),(175,950),(220,460)],
        bg=[[(480,320),(720,320),(718,372),(690,385),(600,394),(510,385),(482,372)]],
        bg_color=[((855,900,910,1345),(1030,1100)), ((225,1260,275,1330),(150,1400))],  # gaps beside the sleeves
        regions=[
            dict(name='collar', mode='keep', poly=[(436,388),(470,370),(500,372),(540,388),(600,394),(660,388),
                 (705,372),(740,370),(765,385),(745,398),(680,414),(600,422),(520,414),(455,398)]),
            dict(name='body', mode='fill', seed=(880,700), tol_ab=3, tol_L=12, fine=4, poly=None),
        ],
        max_h=1000,
    ),
}

K = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
G = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)


def poly(shape, pts, off):
    m = np.zeros(shape, np.uint8)
    cv2.fillPoly(m, [np.array([(x - off[0], y - off[1]) for x, y in pts], np.int32)], 255)
    return m


def cut(rgb, cfg, off):
    H, W = rgb.shape[:2]
    outer = poly((H, W), cfg['outer'], off)
    m = np.full((H, W), cv2.GC_BGD, np.uint8)
    m[cv2.dilate(outer, K(12)) > 0] = cv2.GC_PR_BGD
    m[outer > 0] = cv2.GC_PR_FGD
    m[cv2.erode(outer, K(40)) > 0] = cv2.GC_FGD
    for b in cfg['bg']:
        m[poly((H, W), b, off) > 0] = cv2.GC_BGD
    bgd, fgd = np.zeros((1, 65)), np.zeros((1, 65))
    cv2.grabCut(cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), m, None, bgd, fgd, 8, cv2.GC_INIT_WITH_MASK)
    a = np.where((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    # pockets of backdrop enclosed by the garment: drop pixels in the box that match the backdrop colour
    lab = to_lab(rgb)
    for (bx0, by0, bx1, by1), (sx, sy) in cfg.get('bg_color', []):
        bx0, bx1, by0, by1 = bx0 - off[0], bx1 - off[0], by0 - off[1], by1 - off[1]
        ref = np.median(lab[sy - off[1] - 5:sy - off[1] + 6, sx - off[0] - 5:sx - off[0] + 6].reshape(-1, 3), 0)
        box = lab[by0:by1, bx0:bx1]
        d = np.sqrt(0.5 * (box[..., 0] - ref[0]) ** 2 + (box[..., 1] - ref[1]) ** 2 + (box[..., 2] - ref[2]) ** 2)
        a[by0:by1, bx0:bx1][d < 9] = 0
    n, lab, st, _ = cv2.connectedComponentsWithStats(a)
    a = np.where(lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]), 255, 0).astype(np.uint8)
    # fill pinholes, smooth the contour a little, anti-alias
    inv = cv2.bitwise_not(a)
    n, lab, st, _ = cv2.connectedComponentsWithStats(inv)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] < 1500 and st[i, cv2.CC_STAT_LEFT] > 0 and st[i, cv2.CC_STAT_TOP] > 0:
            a[lab == i] = 255
    a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, K(4))
    a = cv2.morphologyEx(a, cv2.MORPH_OPEN, K(3))
    a = np.where(G(a, 2.0) > 127, 255, 0).astype(np.uint8)
    a = cv2.erode(a, K(1))
    return smooth_outline(a, cfg.get('smooth_outline', 8))


def smooth_outline(binary, sigma, ss=4):
    """Re-trace the garment outline: low-pass the contour along its length (removes the pixel-level ripple
    GrabCut leaves where the fabric meets the shaded backdrop), then render it anti-aliased at ss x."""
    H, W = binary.shape
    cs, _ = cv2.findContours((binary > 127).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cs, key=cv2.contourArea)[:, 0, :].astype(np.float64)
    n = len(c)
    half = int(sigma * 4)
    k = np.exp(-0.5 * (np.arange(-half, half + 1) / sigma) ** 2); k /= k.sum()
    pad = lambda v: np.concatenate([v[-half:], v, v[:half]])
    xs = np.convolve(pad(c[:, 0]), k, 'valid'); ys = np.convolve(pad(c[:, 1]), k, 'valid')
    pts = (np.stack([xs, ys], 1) * ss + ss / 2).astype(np.int32)
    big = np.zeros((H * ss, W * ss), np.uint8)
    cv2.fillPoly(big, [pts], 255)
    return cv2.resize(big, (W, H), interpolation=cv2.INTER_AREA)


def to_lab(rgb):
    return cv2.cvtColor(rgb.astype(np.float32) / 255, cv2.COLOR_RGB2LAB)


def fill_region(lab, region, seed, r):
    """Recolour `region` to the base colour sampled at `seed`, keeping only light and shadow.
    r: tol_ab (hue/chroma match), tol_L (lightness range that still counts as the same fabric),
       fine (sigma for fold detail, None = broad shading only), clamp (min, max shading)."""
    L, A, B = lab[..., 0], lab[..., 1], lab[..., 2]
    if r.get('base_rgb'):
        Ls, As, Bs = to_lab(np.array([[r['base_rgb']]], np.uint8))[0, 0]
    else:
        sx, sy = seed
        Ls, As, Bs = np.median(lab[sy - 4:sy + 5, sx - 4:sx + 5].reshape(-1, 3), 0)
    dab = np.sqrt((A - As) ** 2 + (B - Bs) ** 2)
    known = ((dab < r.get('tol_ab', 6)) & (np.abs(L - Ls) < r.get('tol_L', 18)) & region).astype(np.uint8)
    known = cv2.erode(known, K(r.get('erode', 4)))
    # drop specks: halos round stars and logos pass the colour test but aren't plain fabric
    n, lab_, st, _ = cv2.connectedComponentsWithStats(known)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] < r.get('min_island', 400):
            known[lab_ == i] = 0
    known = known.astype(np.float32)
    if known.sum() < 50:
        known = region.astype(np.float32)
    bl = float(np.median(L[known > 0])); ba = float(np.median(A[known > 0])); bb = float(np.median(B[known > 0]))
    ratio = np.clip(L / max(bl, 1e-3), 0.4, 1.6)

    def nc(sig):
        num, den = G(ratio * known, sig), G(known, sig)
        return num / np.maximum(den, 1e-4), den
    # Lighting: a smooth polynomial surface fitted to the plain fabric (robust to stray halo pixels).
    # Folds: the real detail, added back only where fabric is visible and faded out toward the print,
    # so printed areas get clean lighting and no ghost of the design.
    H, W = L.shape
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    xn, yn = xx / W * 2 - 1, yy / H * 2 - 1
    deg = r.get('deg', 4)
    terms = [(i, j) for i in range(deg + 1) for j in range(deg + 1 - i)]
    pts = np.flatnonzero(known.ravel() > 0)
    if len(pts) > 40000:
        pts = np.random.default_rng(1).choice(pts, 40000, replace=False)
    X = np.stack([xn.ravel()[pts] ** i * yn.ravel()[pts] ** j for i, j in terms], 1)
    yv = ratio.ravel()[pts]
    keep = np.ones(len(pts), bool)
    for _ in range(3):
        coef, *_ = np.linalg.lstsq(X[keep], yv[keep], rcond=None)
        res = yv - X @ coef
        keep = np.abs(res) < 2.0 * res[keep].std() + 1e-3
    P = sum(c * xn ** i * yn ** j for c, (i, j) in zip(coef, terms)).astype(np.float32)
    detail = nc(r['fine'])[0] if r.get('fine') else G(nc(3)[0], 4)
    w = np.clip(G(cv2.erode(known, K(2)), 5) * 1.6, 0, 1)
    sh = P + w * np.clip(detail - P, -0.18, 0.18)
    lo, hi = r.get('clamp', (0.75, 1.18))
    sh = np.clip(sh, lo, hi)
    if r.get('smooth'):
        sh = G(sh, r['smooth'])
    tl, ta, tb = r['target'] if r.get('target') is not None else (bl, ba, bb)   # plain-colour override
    out = np.dstack([np.clip(tl * sh, 0, 100), np.full_like(L, ta), np.full_like(L, tb)])
    rgb = np.clip(cv2.cvtColor(out.astype(np.float32), cv2.COLOR_LAB2RGB), 0, 1)
    return rgb, (bl, ba, bb)


def build(gid, cfg, images, scratch):
    im = np.array(Image.open(os.path.join(images, cfg['src'])).convert('RGB'))
    xs = [p[0] for p in cfg['outer']]; ys = [p[1] for p in cfg['outer']]
    x0, y0 = max(min(xs) - 40, 0), max(min(ys) - 60, 0)
    x1, y1 = min(max(xs) + 40, im.shape[1]), min(max(ys) + 40, im.shape[0])
    off = (x0, y0)
    rgb = im[y0:y1, x0:x1].copy()
    H, W = rgb.shape[:2]
    alpha = cut(rgb, cfg, off)
    inside = alpha > 127

    # print: replace edge colours contaminated by the backdrop
    solid = (alpha >= 250).astype(np.uint8)
    rgb_clean = cv2.inpaint(rgb, cv2.dilate(1 - solid, K(1)) * 255, 4, cv2.INPAINT_TELEA)
    lab = to_lab(rgb_clean)
    orig = rgb_clean.astype(np.float32) / 255

    # one plain colour for the whole garment, sampled from the photo at cfg['color_seed']
    target = None
    if cfg.get('color_seed'):
        cx, cy = cfg['color_seed'][0] - off[0], cfg['color_seed'][1] - off[1]
        target = np.median(lab[cy - 15:cy + 16, cx - 15:cx + 16].reshape(-1, 3), 0)

    taken = np.zeros((H, W), bool)
    blank = orig.copy()
    report = []
    for r in cfg['regions']:
        reg = (poly((H, W), r['poly'], off) > 0) if r['poly'] else np.ones((H, W), bool)
        reg = reg & inside & ~taken
        taken |= reg
        if r['mode'] == 'keep' and target is None:
            continue
        if r['mode'] == 'keep':      # trim/collar: keep its own detail (ribbing, buttons), swap the colour
            Lr = lab[..., 0]
            ratio = np.clip(Lr / max(float(np.median(Lr[reg])), 1e-3), 0.78, 1.04)
            ratio = G(ratio.astype(np.float32), 1.6)   # soften print specks (tipping, stitch lines) in the trim
            out = np.dstack([np.clip(target[0] * ratio, 0, 100), np.full_like(Lr, target[1]), np.full_like(Lr, target[2])])
            filled = np.clip(cv2.cvtColor(out.astype(np.float32), cv2.COLOR_LAB2RGB), 0, 1)
            soft = G(reg.astype(np.float32), 0.8)[..., None]
            blank = blank * (1 - soft) + filled * soft
            continue
        seed = (r['seed'][0] - off[0], r['seed'][1] - off[1])
        filled, base = fill_region(lab, reg, seed, dict(r, target=target))
        soft = G(reg.astype(np.float32), 0.8)[..., None]
        blank = blank * (1 - soft) + filled * soft
        report.append((r['name'], [round(v, 1) for v in base]))

    # volume: the fabric darkens toward the outline, as it turns away from the light
    dist = cv2.distanceTransform((alpha > 127).astype(np.uint8), cv2.DIST_L2, 5)
    blank = blank * (1 - 0.20 * np.exp(-dist / (0.018 * W)))[..., None]

    blank8 = (np.clip(blank, 0, 1) * 255).astype(np.uint8)
    ys_, xs_ = np.where(alpha > 8)
    bx0, by0, bx1, by1 = max(xs_.min() - 14, 0), max(ys_.min() - 14, 0), min(xs_.max() + 15, W), min(ys_.max() + 15, H)
    pr = np.dstack([rgb_clean, alpha])[by0:by1, bx0:bx1]
    bk = np.dstack([blank8, alpha])[by0:by1, bx0:bx1]
    h, w = pr.shape[:2]
    s = min(1.0, cfg['max_h'] / h)
    size = (round(w * s), round(h * s))
    os.makedirs('public/hero', exist_ok=True)
    P = Image.fromarray(pr).resize(size, Image.LANCZOS)
    B = Image.fromarray(bk).resize(size, Image.LANCZOS)
    P.save(f'public/hero/{gid}-print.webp', 'WEBP', quality=90, method=6)
    B.save(f'public/hero/{gid}-blank.webp', 'WEBP', quality=90, method=6)

    def over(img, col):
        a = np.array(img)[..., 3:4] / 255.0
        return (np.array(img)[..., :3] * a + np.array(col) * (1 - a)).astype(np.uint8)
    prev = np.concatenate([over(P, (120, 120, 120)), over(B, (120, 120, 120))], 1)
    Image.fromarray(prev).save(os.path.join(scratch, f'{gid}-preview.png'))
    print(gid, 'size', size, 'ratio', round(size[0] / size[1], 4), report)


if __name__ == '__main__':
    images, scratch = sys.argv[1], sys.argv[2]
    for gid in (sys.argv[3:] or GARMENTS):
        build(gid, GARMENTS[gid], images, scratch)
