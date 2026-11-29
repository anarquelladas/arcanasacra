import { prepRhyton, details, eyeMask, paint, newImg, save, S, BONE, INK, BG, PAPER, dilate, dtIn } from './logo.mjs';
const { M, G, box } = await prepRhyton('toro-src3/rhyton-stone.jpg', (r, g, b) => (g - r) < 30, 0.96);
const det = await details(M, G, { T: 16, blur: 22, sm: 2.2, edge: 14, minArea: 220 });
const dd = dtIn(M, S, S); const inset = new Uint8Array(S * S); for (let i = 0; i < inset.length; i++) inset[i] = M[i] && dd[i] > 22 && dd[i] < 31 ? 1 : 0;
const cx = box.x + box.w / 2, cy = 508;
const ell = (rx, ry) => { const o = new Uint8Array(S*S); for (let y=0;y<S;y++) for (let x=0;x<S;x++) if (((x-cx)/rx)**2+((y-cy)/ry)**2<=1) o[y*S+x]=1; return o; };
const outer = ell(158, 118), disc = ell(142, 103);
const eye = await eyeMask(cx + 4, cy + 6, 236);
const out = {};
for (const [bg, name] of [[BG, 'noche'], [PAPER, 'dia']]) {
  const night = name === 'noche'; const fg = night ? BONE : INK, bk = night ? INK : BONE;
  const img = newImg(bg);
  paint(img, M, fg);
  paint(img, det, bk); paint(img, inset, bk);
  paint(img, outer, fg);       // aro del ojo
  paint(img, disc, bk);        // fondo del ojo
  paint(img, eye.m, fg);       // ojo
  await save(img, `candA-${name}.png`);
}
