"""Recorta un objeto fotografiado sobre fondo oscuro liso y lo guarda en webp con transparencia.

uso: python3 scripts/photo_cutout.py foto.jpg salida.webp [--width 900] [--rect x0,y0,x1,y1]
     (--rect en fracciones 0-1; por defecto casi toda la imagen)
Con --debug guarda salida.debug.png (sobre fondo claro) y imprime el recuadro del objeto.
"""
import argparse
import cv2
import numpy as np
from scipy import ndimage as ndi

ap = argparse.ArgumentParser()
ap.add_argument('src')
ap.add_argument('dst')
ap.add_argument('--width', type=int, default=900)
ap.add_argument('--rect', default='0.04,0.02,0.96,0.98')
ap.add_argument('--debug', action='store_true')
ap.add_argument('--oval', default='', help='cx,cy,rx,ry (fracciones del recorte final) del interior opaco; fuera de el la transparencia sale tambien de la luminosidad (quita sombra y fondo en los calados)')
ap.add_argument('--thr', default='26,58', help='luma minima,maxima para la rampa de alpha fuera del oval')
a = ap.parse_args()

img = cv2.imread(a.src)
h, w = img.shape[:2]
# trabajo a menor resolución para GrabCut
s = 900 / max(h, w)
small = cv2.resize(img, (int(w * s), int(h * s)), interpolation=cv2.INTER_AREA)
sh, sw = small.shape[:2]
x0, y0, x1, y1 = [float(v) for v in a.rect.split(',')]
rect = (int(x0 * sw), int(y0 * sh), int((x1 - x0) * sw), int((y1 - y0) * sh))
mask = np.zeros((sh, sw), np.uint8)
bgd = np.zeros((1, 65), np.float64)
fgd = np.zeros((1, 65), np.float64)
cv2.grabCut(small, mask, rect, bgd, fgd, 8, cv2.GC_INIT_WITH_RECT)
fg = ((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)).astype(np.uint8)

# quedarse con el mayor componente y rellenar huecos (la luna debe ser opaca)
lab, n = ndi.label(fg)
if n > 1:
    sizes = ndi.sum(fg, lab, range(1, n + 1))
    fg = (lab == (1 + int(np.argmax(sizes)))).astype(np.uint8)
fg = ndi.binary_fill_holes(fg).astype(np.uint8)
fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
fg = ndi.binary_fill_holes(fg).astype(np.uint8)

# a resolución completa, borde suave
big = cv2.resize(fg * 255, (w, h), interpolation=cv2.INTER_LINEAR)
big = cv2.GaussianBlur(big, (0, 0), 2.2)
big = np.clip((big.astype(np.float32) - 40) * (255 / 175), 0, 255).astype(np.uint8)

ys, xs = np.where(big > 8)
bx0, bx1, by0, by1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
pad = 6
bx0, by0 = max(0, bx0 - pad), max(0, by0 - pad)
bx1, by1 = min(w, bx1 + pad), min(h, by1 + pad)
rgba = np.dstack([img, big])[by0:by1, bx0:bx1]
scale = a.width / rgba.shape[1]
rgba = cv2.resize(rgba, (a.width, int(rgba.shape[0] * scale)), interpolation=cv2.INTER_AREA)
if a.oval:
    cx, cy, rx, ry = [float(v) for v in a.oval.split(',')]
    H, W = rgba.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W]
    inside = (((xx / W - cx) / rx) ** 2 + ((yy / H - cy) / ry) ** 2) <= 1
    inside = cv2.GaussianBlur(inside.astype(np.float32), (0, 0), 2)
    luma = cv2.cvtColor(rgba[..., :3], cv2.COLOR_BGR2GRAY).astype(np.float32)
    lo, hi = [float(v) for v in a.thr.split(',')]
    # el calado oscuro: mira el maximo local de luma para no agujerear zonas de sombra interna del marco
    lum = cv2.GaussianBlur(luma, (0, 0), 1.2)
    ramp = np.clip((lum - lo) / (hi - lo), 0, 1)
    # los grises neutros (sombra proyectada) se quitan con mas fuerza que el marco, que es pardo/oxidado
    hsv = cv2.cvtColor(rgba[..., :3], cv2.COLOR_BGR2HSV)
    sat = cv2.GaussianBlur(hsv[..., 1].astype(np.float32), (0, 0), 1.5)
    gray = np.clip((lum - (lo + 14)) / (hi - lo + 10), 0, 1)
    ramp = np.where(sat < 38, np.minimum(ramp, gray), ramp)
    al = rgba[..., 3].astype(np.float32) / 255 * np.maximum(ramp, inside)
    rgba[..., 3] = (al * 255).astype(np.uint8)
cv2.imwrite(a.dst, rgba, [cv2.IMWRITE_WEBP_QUALITY, 90])
print('salida', rgba.shape[1], 'x', rgba.shape[0])

if a.debug:
    for name, col in (('light', 235), ('dark', 20)):
        bg = np.full(rgba.shape[:2] + (3,), col, np.uint8)
        al = rgba[..., 3:] / 255.0
        out = (rgba[..., :3] * al + bg * (1 - al)).astype(np.uint8)
        cv2.imwrite(a.dst.replace('.webp', f'.debug-{name}.png'), out)
