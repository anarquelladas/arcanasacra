"""Recorta marcos de Gemini sobre fondo magenta plano -> webp con alfa (fuera y dentro del marco).
Uso: python scripts/frame_cutout.py origen.jpg destino.webp [--width 900]"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

src, dst = sys.argv[1], sys.argv[2]
width = int(sys.argv[sys.argv.index('--width') + 1]) if '--width' in sys.argv else 900
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
R, G, B = im[..., 0], im[..., 1], im[..., 2]
m = np.minimum(R, B) - G                      # "magentez": 255 en magenta puro
alpha = 1 - np.clip((m - 50) / 150, 0, 1)
alpha = ndi.gaussian_filter(alpha, 0.6)
# quitar el magenta mezclado en el borde
a = np.clip(alpha, 0.05, 1)[..., None]
mag = np.array([255, 0, 255], np.float32)
clean = np.clip((im - (1 - a) * mag) / a, 0, 255)
# magenta residual en pixeles casi opacos: R y B no pueden pasar mucho de G
spill = np.clip(np.minimum(clean[..., 0], clean[..., 2]) - clean[..., 1], 0, None) * 0.7
clean[..., 0] -= spill
clean[..., 2] -= spill
out = np.dstack([np.clip(clean, 0, 255), alpha * 255]).astype(np.uint8)
img = Image.fromarray(out, 'RGBA')
bb = img.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
img = img.crop(bb)
if img.width > width:
    img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
img.save(dst, 'WEBP', quality=88, method=6)
print(dst, img.size)
