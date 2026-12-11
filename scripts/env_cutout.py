"""Recorta objetos fotografiados (sobre, lacre) de un fondo oscuro liso y los guarda como webp con alfa.
Uso: python scripts/env_cutout.py seal in.jpg out.webp --width 600
     python scripts/env_cutout.py env in.jpg out.webp --width 1400
"""
import argparse
import numpy as np, cv2
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('kind', choices=['seal', 'env'])
ap.add_argument('src'); ap.add_argument('dst')
ap.add_argument('--width', type=int, default=800)
ap.add_argument('--pad', type=int, default=6)
ap.add_argument('--sat', type=float, default=1.0, help='saturacion (<1 menos color)')
ap.add_argument('--val', type=float, default=1.0, help='brillo (<1 mas oscuro)')
ap.add_argument('--contrast', type=float, default=1.0)
ap.add_argument('--cool', type=float, default=0.0, help='0..1 enfria (quita calidez)')
ap.add_argument('--bbox', help='x0,y0,x1,y1 en la foto original (para alinear dos fotos)')
a = ap.parse_args()

im = cv2.imread(a.src)
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
gray = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
if a.kind == 'seal':
    m = ((hsv[..., 1] > 70) & (hsv[..., 2] > 28)).astype(np.uint8)
else:
    m = (gray > 70).astype(np.uint8)
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
n, lab, st, _ = cv2.connectedComponentsWithStats(m)
m = (lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
cnts, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
filled = np.zeros_like(m); cv2.drawContours(filled, cnts, -1, 1, -1)
m = cv2.erode(filled, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
alpha = cv2.GaussianBlur(m.astype(np.float32) * 255, (0, 0), 1.6)
x, y, w, h = cv2.boundingRect(m)
p = a.pad
x0, y0, x1, y1 = max(x - p, 0), max(y - p, 0), min(x + w + p, im.shape[1]), min(y + h + p, im.shape[0])
if a.bbox:
    x0, y0, x1, y1 = [int(v) for v in a.bbox.split(',')]
rgba = np.dstack([cv2.cvtColor(im, cv2.COLOR_BGR2RGB), alpha.astype(np.uint8)])[y0:y1, x0:x1]
out = Image.fromarray(rgba)
if (a.sat, a.val, a.contrast, a.cool) != (1.0, 1.0, 1.0, 0.0):
    from PIL import ImageEnhance
    rgb, al = out.convert('RGB'), out.getchannel('A')
    rgb = ImageEnhance.Color(rgb).enhance(a.sat)
    rgb = ImageEnhance.Contrast(rgb).enhance(a.contrast)
    rgb = ImageEnhance.Brightness(rgb).enhance(a.val)
    if a.cool:
        arr = np.asarray(rgb).astype(np.float32)
        arr[..., 0] *= 1 - .10 * a.cool; arr[..., 2] *= 1 + .08 * a.cool
        rgb = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
    out = rgb.convert('RGBA'); out.putalpha(al)
sc = a.width / out.width
out = out.resize((a.width, round(out.height * sc)), Image.LANCZOS)
out.save(a.dst, 'WEBP', quality=88, method=6)
print(a.dst, out.size, 'bbox', (x0, y0, x1, y1), 'body-mask bbox', (x, y, w, h))
