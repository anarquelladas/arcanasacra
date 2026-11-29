import sharp from 'sharp';
import fs from 'fs';
import { rgb, largest, fillHoles, smoothBin, removeSmall } from './lib2.mjs';
const BONE = [0xe9, 0xdf, 0xc8], INK = [0x1a, 0x16, 0x11], BG = [0x0e, 0x0d, 0x0b], PAPER = [0xe7, 0xdc, 0xc4];
const S = 1024;
const gaussGray = async (arr, w, h, s) => new Uint8Array(await sharp(Buffer.from(arr), { raw: { width: w, height: h, channels: 1 } }).blur(s).toColourspace('b-w').raw().toBuffer());
// distancia chamfer al fondo (para filetes interiores)
const dtIn = (bin, w, h) => { const d = new Float32Array(w * h); for (let i = 0; i < d.length; i++) d[i] = bin[i] ? 1e5 : 0;
  const r = (i, j, c) => { if (d[j] + c < d[i]) d[i] = d[j] + c; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!d[i]) continue; if (x) r(i, i - 1, 1); if (y) { r(i, i - w, 1); if (x) r(i, i - w - 1, 1.41); if (x < w - 1) r(i, i - w + 1, 1.41); } }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!d[i]) continue; if (x < w - 1) r(i, i + 1, 1); if (y < h - 1) { r(i, i + w, 1); if (x < w - 1) r(i, i + w + 1, 1.41); if (x) r(i, i + w - 1, 1.41); } }
  return d; };

// Prepara: mascara + gris del toro, recortados por bbox y colocados en un lienzo S x S (escala s sobre el lado mayor)
export async function prepRhyton(file, maskFn, fit, dy = 0, close = 0) {
  const { d, w, h } = await rgb(file, 1400);
  const m = new Uint8Array(w * h), gr = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) { m[i] = maskFn(d[i*3], d[i*3+1], d[i*3+2]) ? 1 : 0; gr[i] = Math.round(0.3 * d[i*3] + 0.59 * d[i*3+1] + 0.11 * d[i*3+2]); }
  let k = fillHoles(largest(await smoothBin(close ? await smoothBin(m, w, h, close, 70) : m, w, h, 3), w, h), w, h);
  let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (k[y*w+x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, sc = fit * S / Math.max(bw, bh);
  const ox = Math.round((S - bw * sc) / 2), oy = Math.round((S - bh * sc) / 2 + dy * S);
  const place = async (arr, ch, interp) => { const b = await sharp(Buffer.from(arr), { raw: { width: w, height: h, channels: ch } }).extract({ left: x0, top: y0, width: bw, height: bh }).resize(Math.round(bw * sc), Math.round(bh * sc), { kernel: interp }).toColourspace('b-w').raw().toBuffer(); return b; };
  const mm = await place(k.map(v => v ? 255 : 0), 1, 'lanczos3');
  const gg = await place(gr, 1, 'lanczos3');
  const M = new Uint8Array(S * S), G = new Uint8Array(S * S).fill(128); const pw = Math.round(bw * sc), ph = Math.round(bh * sc);
  for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) { const X = x + ox, Y = y + oy; if (X < 0 || Y < 0 || X >= S || Y >= S) continue; M[Y*S+X] = mm[y*pw+x] > 127 ? 1 : 0; G[Y*S+X] = gg[y*pw+x]; }
  return { M, G, box: { x: ox, y: oy, w: pw, h: ph } };
}
// rasgos interiores: oscuros respecto a su entorno, dentro de la silueta (y alejados del borde)
export async function details(M, G, { T = 14, blur = 26, sm = 2.4, edge = 0, minArea = 260, light = false } = {}) {
  const bl = await gaussGray(G, S, S, blur), s = await gaussGray(G, S, S, sm); const dd = dtIn(M, S, S);
  let o = new Uint8Array(S * S);
  for (let i = 0; i < o.length; i++) if (M[i] && dd[i] > edge) { const df = light ? s[i] - bl[i] : bl[i] - s[i]; o[i] = df > T ? 1 : 0; }
  o = removeSmall(o, S, S, minArea); return o;
}
// pone una capa binaria (valor 1) con color en un buffer RGBA
export const paint = (img, bin, col, alphaScale = 1) => { for (let i = 0; i < bin.length; i++) if (bin[i]) { img[i*4] = col[0]; img[i*4+1] = col[1]; img[i*4+2] = col[2]; img[i*4+3] = 255; } };
export const newImg = (bg) => { const a = new Uint8Array(S * S * 4); for (let i = 0; i < S * S; i++) { a[i*4] = bg[0]; a[i*4+1] = bg[1]; a[i*4+2] = bg[2]; a[i*4+3] = 255; } return a; };
export const save = (img, f) => sharp(Buffer.from(img), { raw: { width: S, height: S, channels: 4 } }).png().toFile(f);

// eye-ink.png (tinta sobre transparente) -> mascara binaria colocada: centro (cx,cy), ancho ew; flip opcional
export async function eyeMask(cx, cy, ew, { invert = false } = {}) {
  const meta = await sharp('eye-ink.png').metadata(); const eh = Math.round(ew * meta.height / meta.width);
  const b = await sharp('eye-ink.png').ensureAlpha().extractChannel('alpha').resize(ew, eh, { kernel: 'lanczos3' }).toColourspace('b-w').raw().toBuffer();
  const o = new Uint8Array(S * S); const x0 = Math.round(cx - ew / 2), y0 = Math.round(cy - eh / 2);
  for (let y = 0; y < eh; y++) for (let x = 0; x < ew; x++) { const X = x + x0, Y = y + y0; if (X >= 0 && Y >= 0 && X < S && Y < S && b[y*ew+x] > 127) o[Y*S+X] = 1; }
  return { m: o, eh, x0, y0 };
}
export const dilate = (bin, r) => { const o = new Uint8Array(bin.length); const d = dtIn(bin.map(v => v ? 0 : 1), S, S); for (let i = 0; i < o.length; i++) o[i] = d[i] <= r ? 1 : 0; return o; };
export { S, BONE, INK, BG, PAPER, dtIn };
