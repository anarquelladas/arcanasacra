import sharp from 'sharp';
import { removeSmall, smoothBin } from './lib2.mjs';
// recorte del ojo izquierdo de Lover's Eyes (Met, CC0) -> tinta sobre transparente
const k = 1344 / 900;
const box = { left: Math.round(205 * k), top: Math.round(600 * k), width: Math.round(235 * k), height: Math.round(160 * k) };
const W = 800, H = Math.round(W * box.height / box.width);
const base = sharp('eye-src/loverseyes.jpg').extract(box).resize(W, H, { kernel: 'lanczos3' }).greyscale().normalise();
const raw = async (p) => new Uint8Array(await p.toColourspace('b-w').raw().toBuffer());
const bl = await raw(base.clone().blur(30)), sm = await raw(base.clone().blur(2));
const T = +process.argv[2] || 22, I = +process.argv[3] || 60;
let m = new Uint8Array(W * H);
const cx = 385, cy = 262, rx = 312, ry = 192;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; const e = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (e > 1) continue; m[i] = ((bl[i] - sm[i]) > T || sm[i] < I) ? 1 : 0; }
m = removeSmall(m, W, H, 1100);
m = await smoothBin(m, W, H, 2.2, 120);
m = removeSmall(m, W, H, 1100);
const out = new Uint8Array(W * H * 4);
for (let i = 0; i < W * H; i++) { out[i*4]=0x1a; out[i*4+1]=0x16; out[i*4+2]=0x11; out[i*4+3]=m[i]?255:0; }
await sharp(Buffer.from(out), { raw: { width: W, height: H, channels: 4 } }).png().toFile('eye-ink.png');
await sharp({ create: { width: W, height: H, channels: 3, background: '#e9dfc8' } }).composite([{ input: 'eye-ink.png' }]).png().toFile('eye-ink-view.png');
