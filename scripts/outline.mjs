// Foto de objeto -> grabado de LINEA a dos tintas (noche: hueso; dia: tinta negra).
// Contorno exterior grueso y continuo (silueta suavizada) + lineas interiores solo en bordes reales
// (umbral adaptativo, limpiado de motas) + hachuras paralelas en las sombras. Sin trama de puntos.
// Se trabaja a tamano "de pantalla" (work = 2 x low) y se escala con bordes nitidos al tamano de salida.
// Uso: SRC_DIR=<carpeta con las fotos> node scripts/outline.mjs <nombre> <variante: a|b> [salida_dir] [--final]
//   Con salida_dir escribe <nombre>-<variante>.png (noche) y <nombre>-<variante>-ink.png (dia).
//   Con --final escribe .webp en salida_dir y salida_dir/ink (public/objetos).
// Nombres: dagger-h key-a key-b key-ring
import sharp from 'sharp';
import fs from 'fs';
sharp.cache(false);

const SRC = process.env.SRC_DIR || '.';
const BONE = [0xe9, 0xdf, 0xc8], INK = [0x1a, 0x16, 0x11];

// file, crop, rot, bg, thr (distancia al fondo), work [w,h] (px de trabajo), out [w,h] (px finales)
// ol: grosor del contorno; lt: umbral de lineas interiores; lw: radio de engrosado; hatch: umbral de sombra (0..255)
const CFG = {
  'dagger-h': { file: 'turk.jpg', crop: { left: 430, top: 110, width: 300, height: 1470 }, rot: -90, bg: 'black', thr: 26, work: [840, 164], out: [1000, 194], ol: 5, lt: 9, lw: 1.1, hatch: 70, hp: 6, sig: 1.2 },
  'key-a': { file: 'rk2301.jpg', rot: -90, bg: 'light', thr: 90, work: [240, 444], out: [486, 900], ol: 5, lt: 10, lw: 1.1, hatch: 80, hp: 6, sig: 1.0, dayAdd: 1.8, nightAdd: 1.8, fillDay: 1 },
  'key-b': { file: 'rk16959.jpg', rot: -90, bg: 'light', thr: 90, work: [176, 444], out: [360, 900], ol: 5, lt: 10, lw: 1.1, hatch: 80, hp: 6, sig: 1.0, dayAdd: 1.8, nightAdd: 1.8, fillDay: 1 },
  'key-ring': { file: 'rk2001.jpg', crop: { left: 3560, top: 1150, width: 1800, height: 1820 }, bg: 'light', thr: 90, work: [300, 356], out: [507, 600], ol: 5, lt: 11, lw: 1.1, hatch: 60, hramp: 0.6, hp: 6, sig: 1.8, minL: 20, minL2: 70, dayAdd: 1.8, nightAdd: 1.8, fillDay: 1 },
};
// variantes: a = solo lineas; b = lineas gruesas + cuerpo plano (noche: hueso relleno con trazo tallado)
const VAR = { a: { body: false, olMul: 1, ltMul: 1, lwAdd: 0 }, b: { body: true, olMul: 1.2, ltMul: 1.3, lwAdd: 0.5 } };

const gray1 = async (pipe) => { const { data, info } = await pipe.toColourspace('b-w').raw().toBuffer({ resolveWithObject: true }); if (info.channels === 1) return new Uint8Array(data); const o = new Uint8Array(info.width * info.height); for (let i = 0; i < o.length; i++) o[i] = data[i * info.channels]; return o; };
const blurF = async (f, w, h, s) => { // f: Float32/Uint8 0..255 -> Float32 desenfocada
  const b = await gray1(sharp(Buffer.from(Uint8Array.from(f, (v) => Math.max(0, Math.min(255, v)))), { raw: { width: w, height: h, channels: 1 } }).blur(s)); return Float32Array.from(b);
};
// distancia (chamfer 3-4) al pixel 0 mas cercano para los pixeles a 1
const dt = (bin, w, h) => {
  const d = new Float32Array(w * h); const BIG = 1e6;
  for (let i = 0; i < d.length; i++) d[i] = bin[i] ? BIG : 0;
  const rel = (i, j, c) => { if (d[j] + c < d[i]) d[i] = d[j] + c; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!d[i]) continue; if (x > 0) rel(i, i - 1, 1); if (y > 0) { rel(i, i - w, 1); if (x > 0) rel(i, i - w - 1, 1.414); if (x < w - 1) rel(i, i - w + 1, 1.414); } }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!d[i]) continue; if (x < w - 1) rel(i, i + 1, 1); if (y < h - 1) { rel(i, i + w, 1); if (x < w - 1) rel(i, i + w + 1, 1.414); if (x > 0) rel(i, i + w - 1, 1.414); } }
  for (let i = 0; i < d.length; i++) if (d[i] >= BIG) d[i] = 1e4; // sin ceros: muy lejos
  return d;
};
const dilate = (bin, w, h, r) => { const inv = Uint8Array.from(bin, (v) => (v ? 0 : 1)); const d = dt(inv, w, h); return Uint8Array.from(d, (v) => (v <= r ? 1 : 0)); };
const erode = (bin, w, h, r) => { const d = dt(bin, w, h); return Uint8Array.from(d, (v) => (v > r ? 1 : 0)); };
// elimina componentes (conexion 8) del valor `val` con area < minA
const dropSmall = (bin, w, h, minA, val = 1) => {
  const out = Uint8Array.from(bin); const seen = new Uint8Array(w * h); const st = [];
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || out[s] !== val) continue; const comp = [s]; seen[s] = 1; st.push(s);
    while (st.length) { const i = st.pop(); const x = i % w, y = (i / w) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const j = ny * w + nx; if (!seen[j] && out[j] === val) { seen[j] = 1; st.push(j); comp.push(j); } } }
    if (comp.length < minA) for (const i of comp) out[i] = 1 - val;
  }
  return out;
};

export async function build(name, vname) {
  const c = CFG[name], v = VAR[vname]; if (!c || !v) throw new Error('nombre/variante desconocidos');
  const [W, H] = c.work;
  let img = sharp(SRC + '/' + c.file).rotate();
  if (c.crop) img = img.extract(c.crop);
  if (c.rot) img = sharp(await img.rotate(c.rot).toBuffer());
  // fondo: color medio de las esquinas
  const pre = await img.resize({ width: 1200, height: 1200, fit: 'inside' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { data: pd, info: pi } = pre; const ch = pi.channels;
  const px = (x, y) => [0, 1, 2].map((k) => pd[(y * pi.width + x) * ch + k]);
  const cs = [px(3, 3), px(pi.width - 4, 3), px(3, pi.height - 4), px(pi.width - 4, pi.height - 4)];
  const bg = [0, 1, 2].map((k) => Math.round(cs.reduce((a, p) => a + p[k], 0) / 4));
  const distMask = (data, w, h, k) => { const m = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) { const d = Math.abs(data[i * k] - bg[0]) + Math.abs(data[i * k + 1] - bg[1]) + Math.abs(data[i * k + 2] - bg[2]); m[i] = d > c.thr * 1.5 ? 1 : 0; } return m; };
  // bbox del objeto a 1200 px
  let m0 = distMask(pd, pi.width, pi.height, ch);
  m0 = dropSmall(m0, pi.width, pi.height, 400);
  let x0 = pi.width, y0 = pi.height, x1 = 0, y1 = 0;
  for (let y = 0; y < pi.height; y++) for (let x = 0; x < pi.width; x++) if (m0[y * pi.width + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const pad = 6; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(pi.width - 1, x1 + pad); y1 = Math.min(pi.height - 1, y1 + pad);
  const base = await sharp(pd, { raw: { width: pi.width, height: pi.height, channels: ch } }).extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 }).png().toBuffer();
  // caja de trabajo (conserva proporcion, centra, rellena con el color de fondo); dejamos margen para el trazo
  const mg = Math.round(c.ol * 1.2);
  const fit = sharp(base).resize({ width: W - 2 * mg, height: H - 2 * mg, fit: 'contain', background: { r: bg[0], g: bg[1], b: bg[2] } }).extend({ top: mg, bottom: mg, left: mg, right: mg, background: { r: bg[0], g: bg[1], b: bg[2] } });
  const lo = await fit.removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = lo.info.width, h = lo.info.height, k = lo.info.channels;

  // silueta limpia y suave
  let M = distMask(lo.data, w, h, k);
  M = dropSmall(M, w, h, 60); M = dropSmall(M, w, h, 25, 0); // motas y agujeritos
  const sm = await blurF(Float32Array.from(M, (x) => x * 255), w, h, 1.6);
  M = Uint8Array.from(sm, (x) => (x > 127 ? 1 : 0));
  M = dropSmall(M, w, h, 60); M = dropSmall(M, w, h, 25, 0);
  // gris (luminancia) y contraste local
  const g = new Float32Array(w * h); for (let i = 0; i < w * h; i++) g[i] = 0.3 * lo.data[i * k] + 0.59 * lo.data[i * k + 1] + 0.11 * lo.data[i * k + 2];
  const gm = Float32Array.from(g); // dentro de la silueta: rellena fuera con la media para que el borde no cree lineas
  let sum = 0, n = 0; for (let i = 0; i < w * h; i++) if (M[i]) { sum += g[i]; n++; } const mean = sum / n;
  for (let i = 0; i < w * h; i++) if (!M[i]) gm[i] = mean;
  const gs = await blurF(gm, w, h, c.sig), gl = await blurF(gm, w, h, 5.5);
  // contorno exterior: anillo interior de la silueta
  const dOut = dt(M, w, h);
  const olw = c.ol * v.olMul;
  const outline = Uint8Array.from(dOut, (d, i) => (M[i] && d <= olw ? 1 : 0));
  // lineas interiores: pixeles claramente mas oscuros que su entorno (grietas, bordes de relieve)
  const inner = Uint8Array.from(dOut, (d) => (d > olw * 0.6 ? 1 : 0));
  let L = new Uint8Array(w * h); const T = c.lt * v.ltMul;
  for (let i = 0; i < w * h; i++) L[i] = inner[i] && gl[i] - gs[i] > T ? 1 : 0;
  // aclarados de borde: si el objeto es muy oscuro respecto al fondo claro tambien cuenta
  L = dropSmall(L, w, h, c.minL || 7);
  L = dilate(L, w, h, c.lw + v.lwAdd);
  L = dropSmall(L, w, h, c.minL2 || 18); // fuera motas tras engrosar
  // hachuras diagonales en sombras
  const sh = await blurF(gm, w, h, 2.2);
  const Hh = new Uint8Array(w * h); const P = c.hp;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!inner[i] || !M[i]) continue; const t = (x / w + y / h) / 2; const dark = c.hramp ? t + 0.05 * Math.sin(x / 7) + dOut[i] * 0.004 > c.hramp + 0.05 : sh[i] < c.hatch; if (!dark) continue; const deep = c.hramp ? false : sh[i] < c.hatch * 0.6; const a = (x + y) % P, b = (x - y + 4 * P) % P; if (a < 2 || (deep && b < 2)) Hh[i] = 1; }
  let Hd = dropSmall(Hh, w, h, 14);
  // sombras muy profundas: relleno plano (tinta)
  const deepFill = Uint8Array.from(sh, (s, i) => (!c.hramp && inner[i] && M[i] && s < c.hatch * 0.35 ? 1 : 0));
  const dfc = dropSmall(deepFill, w, h, 40);

  // alfa de lineas (dia)
  const line = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) line[i] = outline[i] || L[i] || Hd[i] || dfc[i] ? 1 : 0;
  // alfa noche
  const night = new Uint8Array(w * h);
  if (v.body) { const carve = c.nightAdd ? dilate(Uint8Array.from(L, (x, i) => (x || Hd[i] || dfc[i] ? 1 : 0)), w, h, c.nightAdd) : null; for (let i = 0; i < w * h; i++) night[i] = M[i] && !(carve ? carve[i] : (L[i] || Hd[i] || dfc[i])) && dOut[i] > 1.5 ? 1 : outline[i] && dOut[i] <= 1.5 ? 1 : 0; /* cuerpo hueso con trazo tallado y borde fino */
    // filete tallado justo dentro del borde para que el contorno se lea
    const gap = Uint8Array.from(dOut, (d, i) => (M[i] && d > 2.2 && d <= 2.2 + 2.2 ? 1 : 0));
    for (let i = 0; i < w * h; i++) if (gap[i]) night[i] = 0; for (let i = 0; i < w * h; i++) if (M[i] && dOut[i] <= 2.2) night[i] = 1; }
  else for (let i = 0; i < w * h; i++) night[i] = line[i];
  // el dia de la variante b: lineas
  const day = c.dayAdd ? dilate(line, w, h, c.dayAdd) : line;

  const toPng = async (bin, col, ow, oh) => {
    // escala con interpolacion y afila el borde (curva suave) para un trazo nitido pero no dentado
    const up = await gray1(sharp(Buffer.from(Uint8Array.from(bin, (x) => x * 255)), { raw: { width: w, height: h, channels: 1 } }).blur(0.6).resize(ow, oh, { kernel: 'cubic', fit: 'fill' }));
    const a = Buffer.alloc(ow * oh * 4);
    for (let i = 0; i < ow * oh; i++) { const t = Math.max(0, Math.min(1, (up[i] / 255 - 0.4) / 0.2)); const s = t * t * (3 - 2 * t); a[i * 4] = col[0]; a[i * 4 + 1] = col[1]; a[i * 4 + 2] = col[2]; a[i * 4 + 3] = Math.round(s * 255); }
    return sharp(a, { raw: { width: ow, height: oh, channels: 4 } });
  };
  const [ow, oh] = c.out;
  let dayImg = await toPng(day, INK, ow, oh);
  if (c.fillDay) { // dia: el interior de la silueta se rellena con el papel (opaco), para que las piezas no se vean a traves unas de otras
    const PAPER = [0xda, 0xce, 0xb8]; // color medio de la pagina en modo dia (papel con textura + velo)
    const fillBin = erode(dilate(M, w, h, 1), w, h, 1);
    const fill = await (await toPng(fillBin, PAPER, ow, oh)).raw().toBuffer();
    const ln = await dayImg.raw().toBuffer();
    const o = Buffer.alloc(ow * oh * 4);
    for (let i = 0; i < ow * oh; i++) { const la = ln[i * 4 + 3] / 255, fa = fill[i * 4 + 3] / 255; for (let k = 0; k < 3; k++) o[i * 4 + k] = Math.round(INK[k] * la + PAPER[k] * (1 - la)); o[i * 4 + 3] = Math.round(Math.max(la, fa) * 255); }
    dayImg = sharp(o, { raw: { width: ow, height: oh, channels: 4 } });
  }
  return { night: await toPng(night, BONE, ow, oh), day: dayImg };
}

if (process.argv[1] && process.argv[1].endsWith('outline.mjs')) {
  const [name, vname = 'a', dir = 'public/objetos'] = process.argv.slice(2).filter((s) => !s.startsWith('--'));
  const final = process.argv.includes('--final');
  const r = await build(name, vname);
  fs.mkdirSync(dir, { recursive: true });
  if (final) { fs.mkdirSync(dir + '/ink', { recursive: true }); await r.night.webp({ quality: 95, alphaQuality: 100 }).toFile(`${dir}/${name}.webp`); await r.day.webp({ quality: 95, alphaQuality: 100 }).toFile(`${dir}/ink/${name}.webp`); }
  else { await r.night.png().toFile(`${dir}/${name}-${vname}.png`); await r.day.png().toFile(`${dir}/${name}-${vname}-ink.png`); }
  console.log('ok', name, vname);
}
