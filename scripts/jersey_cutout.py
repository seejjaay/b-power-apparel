"""Cut the basketball jersey out of the client's banner (step 1 of 2; step 2 makes the blank).
Usage: python jersey_cutout.py <banner.webp> <out_dir>
Works at 2x of a 340x520 crop. The polygon is a hand trace; GrabCut snaps the edge to the pixels."""
import sys, numpy as np, cv2
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
X0, Y0, X1, Y1 = 860, 100, 1200, 620          # crop of the banner holding the jersey
S = 2                                           # working scale
im = Image.open(src).convert('RGB').crop((X0, Y0, X1, Y1))
im = im.resize((im.width * S, im.height * S), Image.LANCZOS)
rgb = np.array(im)
bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
H, W = bgr.shape[:2]

# Hand trace, in 2x crop coords, clockwise from the left collar corner.
P = np.array([
    (222,42),(260,62),(300,76),(346,83),(392,76),(432,62),(478,42),      # back-neck arc
    (520,62),(550,82),(560,104),(550,180),(554,262),(582,322),(632,352),  # right strap + armhole
    (628,400),(622,520),(612,700),(618,800),(626,980),                    # right side
    (500,998),(345,1002),(180,998),(46,980),                              # hem
    (50,800),(55,600),(60,460),(50,380),(40,358),                         # left side
    (72,338),(108,312),(128,280),(136,236),(134,180),(133,130),(136,92),(144,74),             # left armhole + strap
], np.int32)

poly = np.zeros((H, W), np.uint8)
cv2.fillPoly(poly, [P], 255)
k = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*r+1, 2*r+1))
sure_fg = cv2.erode(poly, k(9))
outer   = cv2.dilate(poly, k(9))

m = np.full((H, W), cv2.GC_BGD, np.uint8)
m[outer > 0] = cv2.GC_PR_BGD
m[poly > 0] = cv2.GC_PR_FGD
m[sure_fg > 0] = cv2.GC_FGD
bgd, fgd = np.zeros((1, 65)), np.zeros((1, 65))
cv2.grabCut(bgr, m, None, bgd, fgd, 8, cv2.GC_INIT_WITH_MASK)
alpha = np.where((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)

# keep the largest blob, fill pinholes, then soften the edge by ~1px
n, lab, st, _ = cv2.connectedComponentsWithStats(alpha)
alpha = np.where(lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]), 255, 0).astype(np.uint8)
inv = cv2.bitwise_not(alpha)
n, lab, st, _ = cv2.connectedComponentsWithStats(inv)
for i in range(1, n):
    if st[i, cv2.CC_STAT_AREA] < 400 and not (st[i, cv2.CC_STAT_LEFT] == 0 and st[i, cv2.CC_STAT_TOP] == 0):
        alpha[lab == i] = 255
alpha = cv2.morphologyEx(alpha, cv2.MORPH_CLOSE, k(11))  # fill notches where black fabric met the dark photo
alpha = cv2.morphologyEx(alpha, cv2.MORPH_OPEN, k(9))    # shave off bumps
# A garment outline is smooth: low-pass the contour, re-threshold, then anti-alias by ~1px.
alpha = cv2.GaussianBlur(alpha, (0, 0), 4.5)
alpha = np.where(alpha > 127, 255, 0).astype(np.uint8)
alpha = cv2.erode(alpha, k(1))
alpha = cv2.GaussianBlur(alpha, (0, 0), 1.0)

rgba = np.dstack([rgb, alpha])
ys, xs = np.where(alpha > 8)
box = (xs.min() - 12, ys.min() - 12, xs.max() + 13, ys.max() + 13)
print('bbox', box, 'size', (box[2]-box[0], box[3]-box[1]))
Image.fromarray(rgba).crop(box).save(f'{out}/print_full.png')
bg = np.zeros_like(rgb); bg[:] = (255, 0, 200)
a = (alpha[..., None] / 255.0)
Image.fromarray((rgb * a + bg * (1 - a)).astype(np.uint8)).crop(box).save(f'{out}/check_magenta.png')
# overlay of my trace on the crop, to tune the polygon if needed
ov = rgb.copy(); cv2.polylines(ov, [P], True, (0, 255, 0), 1)
Image.fromarray(ov).save(f'{out}/trace_overlay.png')
