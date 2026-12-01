"""Crop the gallery photos out of the client's posters / social images and export them for the web.
Usage: python scripts/gallery_prep.py <images_dir>
Posters (2000x2000) carry a gold frame, a QR code and contact pills, so each is cropped to the photo itself,
above the QR code. The Kulturun photo keeps its full width and is cropped above the university banner."""
import sys, os
from PIL import Image

POSTER = (90, 208, 1928, 1345)   # the photo inside a B-Power poster, minus the QR code at its bottom-right
SHOTS = {
    # id: (source image number, crop box or None for the full frame)
    'cbaa-black':  (23, POSTER),
    'nin':         (24, POSTER),
    'sta-lucia':   (25, None),
    'barkadas':    (26, None),
    'kulturun':    (27, (0, 0, 1800, 790)),   # full width, stopping above the university banner
    'street':      (28, None),
    'phoenixes':   (29, POSTER),
}
MAX_W = 1400

images = sys.argv[1]
os.makedirs('public/gallery', exist_ok=True)
for gid, (num, box) in SHOTS.items():
    im = Image.open(os.path.join(images, f'{num}.webp')).convert('RGB')
    if box:
        im = im.crop(box)
    if im.width > MAX_W:
        im = im.resize((MAX_W, round(im.height * MAX_W / im.width)), Image.LANCZOS)
    out = f'public/gallery/{gid}.webp'
    im.save(out, 'WEBP', quality=80, method=6)
    print(gid, im.size, os.path.getsize(out) // 1024, 'KB')
