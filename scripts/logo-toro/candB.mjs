import { prepRhyton, details, eyeMask, paint, newImg, save, S, BONE, INK, BG, PAPER, dilate, dtIn } from './logo.mjs';
const { M, G, box } = await prepRhyton('toro-src3/rhyton-stone.jpg', (r, g, b) => (g - r) < 30, 0.84, 0.015);
const det = await details(M, G, { T: 16, blur: 22, sm: 2.2, edge: 12, minArea: 180 });
const cx = 512, cy = 512;
const circ = (r, ccy = cy) => { const o = new Uint8Array(S*S); for (let y=0;y<S;y++) for (let x=0;x<S;x++) if ((x-cx)**2+(y-ccy)**2<=r*r) o[y*S+x]=1; return o; };
const roundel = circ(500), gap = circ(468), inner = circ(452);
const ecy = box.y + box.h * 0.505;
const ell = (rx, ry, ccy) => { const o = new Uint8Array(S*S); for (let y=0;y<S;y++) for (let x=0;x<S;x++) if (((x-cx)/rx)**2+((y-ccy)/ry)**2<=1) o[y*S+x]=1; return o; };
const outer = ell(146, 108, ecy), disc = ell(130, 93, ecy);
const eye = await eyeMask(cx + 3, ecy + 5, 222); const eyeM = dilate(eye.m, 4);
for (const [bg, name] of [[BG, 'noche'], [PAPER, 'dia']]) {
  const night = name === 'noche'; const fg = night ? BONE : INK, bk = night ? INK : BONE;
  const img = newImg(bg);
  paint(img, roundel, fg); paint(img, gap, bk); paint(img, inner, fg);
  paint(img, M, bk);              // toro en tinta sobre el sello
  paint(img, det, fg);            // rasgos en claro
  paint(img, outer, fg); paint(img, disc, bk); paint(img, eyeM, fg);
  await save(img, `candB-${name}.png`);
}
