"""Step 2: make the blank jersey from the cutout, pixel-aligned with the print.
Usage: python jersey_blank.py <out_dir>   (reads print_full.png from out_dir)"""
import sys, numpy as np, cv2
from PIL import Image

out = sys.argv[1]
RGBA = np.array(Image.open(f'{out}/print_full.png').convert('RGBA'))
rgb, alpha = RGBA[..., :3].copy(), RGBA[..., 3]
H, W = alpha.shape
k = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*r+1, 2*r+1))

# --- print: remove background colour bleeding into the soft edge ---
solid = (alpha >= 250).astype(np.uint8)
fix = cv2.dilate(1 - solid, k(1))                      # pixels whose colour can't be trusted
print_rgb = cv2.inpaint(rgb, fix * 255, 3, cv2.INPAINT_TELEA)
rgb_f = print_rgb.astype(np.float32) / 255
L = rgb_f @ np.array([0.299, 0.587, 0.114], np.float32)
mx, mn = rgb_f.max(2), rgb_f.min(2)
sat = (mx - mn) / np.maximum(mx, 1e-4)

# --- shape: distance to edge, edge-of-garment shading ---
inside = (alpha > 127).astype(np.uint8)
dist = cv2.distanceTransform(inside, cv2.DIST_L2, 5)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
cx = W / 2
shade = 1.0 - 0.17 * np.exp(-dist / 20.0)                          # rounds the silhouette
shade *= 1.0 - 0.07 * (np.abs(xx - cx) / (W / 2)) ** 2             # side falloff
shade *= 1.0 + 0.035 * (1 - yy / H)                                # lit from above
shade *= 1.0 - 0.05 * np.clip((yy - H * 0.82) / (H * 0.18), 0, 1) # hem sits in shadow

# --- neck interior (white back panel + label strip): keep, they're already plain ---
def grow(seed, cond):
    n, lab = cv2.connectedComponents(cond.astype(np.uint8))
    return lab == lab[seed[1], seed[0]] if lab[seed[1], seed[0]] else np.zeros_like(cond, bool)
light = (L > 0.45) & (sat < 0.2) & (inside > 0)
top = np.zeros((H, W), bool); top[:260, 150:500] = True
neck = np.zeros((H, W), bool)
for seed in [(W // 2 - 4, 120), (W // 2 - 4, 66)]:                 # lower panel, upper back-neck strip
    neck |= grow(seed, light & top)
neck = cv2.morphologyEx(neck.astype(np.uint8), cv2.MORPH_CLOSE, k(6)).astype(bool)
neck_d = cv2.distanceTransform((~neck).astype(np.uint8), cv2.DIST_L2, 5)

# --- plain gold jersey: the collar/armhole binding becomes stitched seams, only the white back-neck panel stays ---
def line(d, c, w):
    return np.exp(-((d - c) / w) ** 2)
top_zone = (yy < 345).astype(np.float32)
seam = line(dist, 11.0, 1.1) * top_zone                              # armhole + back-neck binding edge
seam = np.maximum(seam, line(neck_d, 33.0, 1.1) * (yy < 300))        # outer edge of the V binding
inner = line(neck_d, 2.5, 1.6) * (yy < 300)                          # dark lip where the V meets the back panel
seam = cv2.GaussianBlur(np.clip(seam * (inside > 0), 0, 1).astype(np.float32), (0, 0), 0.5)

hsv = cv2.cvtColor(print_rgb, cv2.COLOR_RGB2HSV).astype(np.float32)
yellow = (hsv[..., 0] > 12) & (hsv[..., 0] < 40) & (hsv[..., 1] > 110) & (hsv[..., 2] > 110)
BASE = np.median(rgb_f[yellow & (inside > 0) & (dist > 30)], 0)      # the jersey's own gold
body = BASE[None, None, :] * shade[..., None]
body = body * (1 - 0.45 * seam[..., None]) + (BASE * 0.62)[None, None, :] * 0.45 * seam[..., None]
body = body * (1 - 0.28 * inner[..., None])
nm = cv2.GaussianBlur(neck.astype(np.float32), (0, 0), 0.7)[..., None]
body = body * (1 - nm) + rgb_f * nm                                  # the white back-neck panel, as photographed
groove = seam

# fabric grain, only where there is garment
rng = np.random.default_rng(7)
g = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 0.7) * 0.012
body = np.clip(body + g[..., None], 0, 1)

blank = np.dstack([(body * 255).astype(np.uint8), alpha])
Image.fromarray(blank).save(f'{out}/blank_full.png')
pr = np.dstack([print_rgb, alpha])
Image.fromarray(pr).save(f'{out}/print_clean.png')

# preview: print | blank on onyx, and blank on gold
def over(img, col):
    a = img[..., 3:4] / 255.0
    bg = np.zeros((H, W, 3), np.float32); bg[:] = col
    return (img[..., :3] * a + bg * (1 - a)).astype(np.uint8)
sheet = np.concatenate([over(pr, (20, 17, 11)), over(blank, (20, 17, 11)), over(blank, (237, 178, 12))], 1)
Image.fromarray(sheet).save(f'{out}/preview.png')
print('neck px', int(neck.sum()), 'groove px', int((groove > .3).sum()))
