import { prepRhyton, details, eyeMask, paint, newImg, save, S, BONE, INK, BG, PAPER, dilate, dtIn } from './logo.mjs';
const { M, G, box } = await prepRhyton('toro-src3/bucranium.jpg', (r, g, b) => (r - b) > 14, 0.97, 0.03, 24);
const det = await details(M, G, { T: 13, blur: 24, sm: 2.4, edge: 12, minArea: 200 });
const dd = dtIn(M, S, S); const inset = new Uint8Array(S * S); for (let i = 0; i < inset.length; i++) inset[i] = M[i] && dd[i] > 14 && dd[i] < 21 ? 1 : 0;
const cx = 512, cy = box.y + box.h * 0.43;
const ell = (rx, ry) => { const o = new Uint8Array(S*S); for (let y=0;y<S;y++) for (let x=0;x<S;x++) if (((x-cx)/rx)**2+((y-cy)/ry)**2<=1) o[y*S+x]=1; return o; };
const outer = ell(176, 128), disc = ell(158, 111);
const eye = await eyeMask(cx + 4, cy + 8, 262);
for (const [bg, name] of [[BG, 'noche'], [PAPER, 'dia']]) {
  const night = name === 'noche'; const fg = night ? BONE : INK, bk = night ? INK : BONE;
  const img = newImg(bg);
  paint(img, M, fg); paint(img, det, bk); paint(img, inset, bk);
  paint(img, outer, fg); paint(img, disc, bk); paint(img, eye.m, fg);
  await save(img, `candC-${name}.png`);
}
