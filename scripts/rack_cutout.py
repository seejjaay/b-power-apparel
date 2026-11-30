"""Cut garments out of the client's studio posters for the hanger rack.
Usage: python scripts/rack_cutout.py <images_dir> <scratch_dir> [id ...]
Writes public/rack/<id>.webp (480x520, garment top-aligned, transparent) and <scratch>/rack_sheet.png.

How: crop the front-view photo; fit the smooth studio backdrop (3rd-order polynomial in Lab, robust to
the garment); everything that differs from it is garment + mannequin; the mannequin is then removed by
region-growing from seed points on its neck/shoulders; GrabCut polishes the edge."""
import sys, os, numpy as np, cv2
from PIL import Image

PANEL = {2000: (57, 329, 1182, 1539), 1080: (30, 178, 638, 830), 1215: (35, 200, 718, 935)}
# id: (image number, mannequin seeds as fractions of the panel, extra)
ITEMS = {
    'pickle':   (8,  [(.50, .07), (.50, .15)], {'tol': 11}),
    'stem':     (9,  [(.50, .07)], {}),
    'vibes':    (10, [(.50, .09), (.23, .25), (.75, .25)], {'tol': 10}),
    'dragon':   (11, [(.50, .07)], {}),
    'phoenix':  (12, [(.50, .045), (.50, .025)], {'tol': 11}),
    'mariano':  (13, [(.50, .06)], {}),
    'hope':     (14, [(.50, .07), (.20, .20), (.80, .20)], {}),
    'alc':      (15, [(.50, .09), (.20, .17), (.81, .17), (.20, .13), (.81, .13)], {'tol': 11}),
    'flores':   (16, [(.50, .07)], {}),
    'kargado':  (17, [(.50, .06)], {}),
    'rusi':     (18, [(.50, .07)], {}),
    'pandi':    (19, [(.50, .09), (.20, .19), (.80, .19)], {}),
    'grind':    (20, [(.50, .06)], {}),
}
OUT_W, OUT_H, FILL_H = 480, 520, 0.80   # garment height = FILL_H of the panel height, then scaled to OUT_H

K = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
G = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)


def lab_of(rgb):
    return cv2.cvtColor(rgb.astype(np.float32) / 255, cv2.COLOR_RGB2LAB)


def fit_backdrop(lab):
    H, W = lab.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    xn, yn = xx / W * 2 - 1, yy / H * 2 - 1
    b = max(6, int(0.035 * min(H, W)))
    band = np.zeros((H, W), bool); band[:b] = band[-b:] = True; band[:, :b] = band[:, -b:] = True
    idx = np.flatnonzero(band.ravel())
    if len(idx) > 30000:
        idx = np.random.default_rng(2).choice(idx, 30000, replace=False)
    terms = [(i, j) for i in range(4) for j in range(4 - i)]
    X = np.stack([xn.ravel()[idx] ** i * yn.ravel()[idx] ** j for i, j in terms], 1)
    full = np.stack([xn ** i * yn ** j for i, j in terms], -1)
    out = np.empty_like(lab)
    for c in range(3):
        y = lab[..., c].ravel()[idx]; keep = np.ones(len(idx), bool)
        for _ in range(4):
            coef, *_ = np.linalg.lstsq(X[keep], y[keep], rcond=None)
            res = y - X @ coef; keep = np.abs(res) < 2.5 * res[keep].std() + 0.5
        out[..., c] = full @ coef
    return out


def cut(rgb, seeds, tol=9):
    H, W = rgb.shape[:2]
    lab = lab_of(rgb)
    bg = fit_backdrop(lab)
    d_bg = np.sqrt(((lab - bg) ** 2).sum(-1))
    fg = (G(d_bg, 1.2) > 9).astype(np.uint8)
    fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, K(5))
    n, lab_, st, _ = cv2.connectedComponentsWithStats(fg)
    fg = (lab_ == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    # fill holes
    inv = 1 - fg; n, l2, st2, _ = cv2.connectedComponentsWithStats(inv)
    for i in range(1, n):
        if st2[i, cv2.CC_STAT_LEFT] > 0 and st2[i, cv2.CC_STAT_TOP] > 0 and st2[i, cv2.CC_STAT_AREA] < 0.02 * H * W:
            fg[l2 == i] = 1
    # mannequin: grow from the seeds on its own colour
    pts = [(int(x * W), int(y * H)) for x, y in seeds]
    cols = np.array([np.median(lab[max(y - 5, 0):y + 6, max(x - 5, 0):x + 6].reshape(-1, 3), 0) for x, y in pts])
    mq = np.zeros((H, W), np.uint8)
    for (x, y), c in zip(pts, cols):
        d = np.sqrt(0.35 * (lab[..., 0] - c[0]) ** 2 + (lab[..., 1] - c[1]) ** 2 + (lab[..., 2] - c[2]) ** 2)
        cand = ((d < tol) & (fg > 0)).astype(np.uint8)
        cand = cv2.morphologyEx(cand, cv2.MORPH_OPEN, K(2))
        n, l3 = cv2.connectedComponents(cand)
        if l3[y, x]:
            mq |= (l3 == l3[y, x]).astype(np.uint8)
    mq = cv2.dilate(mq, K(1))
    garment = (fg > 0) & (mq == 0)
    g = garment.astype(np.uint8)
    n, l4, st4, _ = cv2.connectedComponentsWithStats(g)
    g = (l4 == 1 + np.argmax(st4[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    # GrabCut polish on a band round the edge
    m = np.full((H, W), cv2.GC_BGD, np.uint8)
    m[cv2.dilate(g, K(7)) > 0] = cv2.GC_PR_BGD
    m[g > 0] = cv2.GC_PR_FGD
    m[cv2.erode(g, K(9)) > 0] = cv2.GC_FGD
    m[(mq > 0) & (cv2.erode(g, K(9)) == 0)] = cv2.GC_BGD
    bgd, fgd = np.zeros((1, 65)), np.zeros((1, 65))
    cv2.grabCut(cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), m, None, bgd, fgd, 4, cv2.GC_INIT_WITH_MASK)
    a = np.where((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    n, l5, st5, _ = cv2.connectedComponentsWithStats(a)
    a = np.where(l5 == 1 + np.argmax(st5[1:, cv2.CC_STAT_AREA]), 255, 0).astype(np.uint8)
    a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, K(3))
    a = np.where(G(a, 1.6) > 127, 255, 0).astype(np.uint8)
    a = cv2.erode(a, K(1))
    return G(a, 0.8)


def run(gid, images, out_dir):
    num, seeds, extra = ITEMS[gid]
    im = Image.open(os.path.join(images, f'{num}.webp')).convert('RGB')
    x0, y0, x1, y1 = PANEL[im.width]
    rgb = np.array(im.crop((x0, y0, x1, y1)))
    alpha = cut(rgb, seeds, extra.get('tol', 9))
    solid = (alpha >= 250).astype(np.uint8)
    clean = cv2.inpaint(rgb, cv2.dilate(1 - solid, K(1)) * 255, 4, cv2.INPAINT_TELEA)
    ys, xs = np.where(alpha > 8)
    top, left, right, bottom = ys.min(), xs.min(), xs.max(), ys.max()
    panel_h = y1 - y0
    s = OUT_H / (FILL_H * panel_h)
    crop = np.dstack([clean, alpha])[top:bottom + 1, left:right + 1]
    h, w = crop.shape[:2]
    nw, nh = max(1, round(w * s)), max(1, round(h * s))
    if nw > OUT_W - 8 or nh > OUT_H - 8:      # never clip: shrink to fit
        k = min((OUT_W - 8) / nw, (OUT_H - 8) / nh); nw, nh = round(nw * k), round(nh * k)
    g = Image.fromarray(crop).resize((nw, nh), Image.LANCZOS)
    canvas = Image.new('RGBA', (OUT_W, OUT_H), (0, 0, 0, 0))
    canvas.paste(g, ((OUT_W - nw) // 2, 6), g)
    os.makedirs('public/rack', exist_ok=True)
    canvas.save(f'public/rack/{gid}.webp', 'WEBP', quality=88, method=6)
    return canvas


if __name__ == '__main__':
    images, scratch = sys.argv[1], sys.argv[2]
    ids = sys.argv[3:] or list(ITEMS)
    tiles = []
    for gid in ids:
        c = run(gid, images, scratch)
        bg = Image.new('RGBA', c.size, (255, 0, 200, 255)); bg.alpha_composite(c)
        tiles.append(bg.convert('RGB').resize((c.width * 2 // 3, c.height * 2 // 3)))
        print(gid, 'ok')
    cols = 7; rows = (len(tiles) + cols - 1) // cols
    w, h = tiles[0].size
    sheet = Image.new('RGB', (cols * (w + 6), rows * (h + 6)), (30, 30, 30))
    for i, t in enumerate(tiles):
        sheet.paste(t, ((i % cols) * (w + 6), (i // cols) * (h + 6)))
    sheet.save(os.path.join(scratch, 'rack_sheet.png')); print(sheet.size)
