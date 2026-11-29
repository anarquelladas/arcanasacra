// Aclara las zonas claras (punteadas) de una imagen de modo dia: adelgaza los puntos de tinta donde la densidad es media,
// y deja intactas las zonas negras macizas y el contorno.
// Uso: node scripts/lighten-ink.mjs <entrada.webp> <salida.webp> [fuerza=1.5]   (entrada = version ink; hace falta el original de git)
import sharp from 'sharp';
const [src, dst, str = '1.5'] = process.argv.slice(2);
const S = parseFloat(str); const G = parseFloat(process.argv[5] || '2.2');
const { data, info } = await sharp(src).raw().toBuffer({ resolveWithObject: true });
const w = info.width, h = info.height, n = w * h;
const A = new Float32Array(n); for (let i = 0; i < n; i++) A[i] = data[i * 4 + 3] / 255;
const blur = async (arr, s) => { const { data: b, info: bi } = await sharp(Buffer.from(Uint8Array.from(arr, (v) => Math.round(v * 255))), { raw: { width: w, height: h, channels: 1 } }).blur(s).toColourspace('b-w').raw().toBuffer({ resolveWithObject: true }); const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = b[i * bi.channels] / 255; return o; };
const ersn = (arr, r) => { const out = new Float32Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 1; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const yy = y + dy, xx = x + dx; if (yy < 0 || yy >= h || xx < 0 || xx >= w) continue; const v = arr[yy * w + xx]; if (v < m) m = v; } out[y * w + x] = m; } return out; };
const dens = await blur(A, 5);           // densidad local de tinta
const E = await blur(ersn(A, Math.max(1, Math.round(S))), 0.7); // puntos adelgazados
const o = Buffer.from(data);
for (let i = 0; i < n; i++) {
  // zona punteada = densidad entre 0.12 y 0.88 (fuera: fondo o negro macizo)
  const t = Math.max(0, Math.min(1, (0.9 - dens[i]) / 0.35)) * (dens[i] > 0.08 ? 1 : 0);
  const a0 = A[i] * (1 - t) + E[i] * t; const a = Math.pow(a0, G); // G>1 aclara los grises (medios tonos)
  o[i * 4 + 3] = Math.round(Math.max(0, Math.min(1, a)) * 255);
}
await sharp(o, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 92, alphaQuality: 100 }).toFile(dst);
console.log('ok', dst);
