import sharp from 'sharp';
import fs from 'fs';
const R = 'C:/Users/Ana Arquelladas/Documents/GitHub/arcanasacra/public';
const src = 'candB-noche.png'; // ya lleva fondo #0e0d0b
const BG = { r: 0x0e, g: 0x0d, b: 0x0b };
const sq = (s) => sharp(src).resize(s, s, { kernel: 'lanczos3' }).png().toBuffer();
// iconos con un margen pequeno (4 %) para que el aro no toque el borde
const pad = async (s, m = 0.04) => { const inner = Math.round(s * (1 - 2 * m)); const b = await sharp(src).resize(inner, inner, { kernel: 'lanczos3' }).toBuffer(); return sharp({ create: { width: s, height: s, channels: 3, background: BG } }).composite([{ input: b, left: Math.round((s - inner) / 2), top: Math.round((s - inner) / 2) }]).png().toBuffer(); };
fs.writeFileSync(R + '/apple-touch-icon.png', await pad(180, 0.06));
fs.writeFileSync(R + '/icon-192.png', await pad(192, 0.06));
fs.writeFileSync(R + '/icon-512.png', await pad(512, 0.06));
// og-logo 1200x630: roundel centrado sobre #0e0d0b
const og = await sharp(src).resize(590, 590, { kernel: 'lanczos3' }).toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 3, background: BG } }).composite([{ input: og, left: 305, top: 20 }]).png().toFile(R + '/og-logo.png');
// favicon.ico con PNG incrustados 16/32/48
const sizes = [16, 32, 48]; const pngs = []; for (const s of sizes) pngs.push(await sharp(src).resize(s, s, { kernel: 'lanczos3' }).sharpen({ sigma: 0.6 }).png().toBuffer());
const head = Buffer.alloc(6); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let off = 6 + 16 * sizes.length; const dir = []; 
sizes.forEach((s, i) => { const e = Buffer.alloc(16); e[0] = s; e[1] = s; e[2] = 0; e[3] = 0; e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(pngs[i].length, 8); e.writeUInt32LE(off, 12); off += pngs[i].length; dir.push(e); });
fs.writeFileSync(R + '/favicon.ico', Buffer.concat([head, ...dir, ...pngs]));
console.log('ok');
