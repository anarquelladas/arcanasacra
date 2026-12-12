// Requires (not in package.json, to keep the Cloudflare build lean): npm i --no-save opentype.js potrace
// "Arcana Smudge": version manchurreada de Billa Mount (Alit Design) con sus mismas formas y finura. OBRA DERIVADA: solo para usar con la
// licencia comercial de Billa Mount que cubra modificar y embeber (web) la fuente. Quita ambos archivos si la licencia no lo permite.
// Cada glifo se rasteriza, se le da borde de tinta irregular, se entrecorta donde el trazo es fino, se le anaden desperfectos y se vectoriza.
// Uso: node tools/make_smudge_billa.mjs [fuente.ttf] [salida.otf]
import sharp from 'sharp';
import fs from 'fs';
import opentype from 'opentype.js';
import potrace from 'potrace';

const SRC = process.argv[2] || 'public/fonts/billa-mount.ttf';
const OUT = process.argv[3] || 'public/fonts/arcana-smudge.otf';
const S = 1.5; // pixeles por unidad de fuente al rasterizar (los glifos tienen floreos enormes)
const k = S / 3; // las constantes de abajo estan pensadas para S = 3
// Imperfecciones de pluma real: el trazo se entrecorta donde es mas fino, pequenos mordiscos en el borde y salpicaduras diminutas.
const hash = (x, y, s) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
const vn = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
function wear(buf, w, h, seed, hair = 3.2) {
  const INF = 1e9, d = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = buf[i] === 0 ? INF : 0;
  // distancia al fondo (chamfer en dos pasadas): d ~ semianchura local del trazo
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!d[i]) continue; let m = d[i]; if (x) m = Math.min(m, d[i - 1] + 1); if (y) m = Math.min(m, d[i - w] + 1); if (x && y) m = Math.min(m, d[i - w - 1] + 1.4); if (y && x < w - 1) m = Math.min(m, d[i - w + 1] + 1.4); d[i] = m; }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!d[i]) continue; let m = d[i]; if (x < w - 1) m = Math.min(m, d[i + 1] + 1); if (y < h - 1) m = Math.min(m, d[i + w] + 1); if (x < w - 1 && y < h - 1) m = Math.min(m, d[i + w + 1] + 1.4); if (y < h - 1 && x) m = Math.min(m, d[i + w - 1] + 1.4); d[i] = m; }
  const R = 10, tmp = new Float32Array(w * h), mx = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let i = Math.max(0, x - R); i <= Math.min(w - 1, x + R); i++) m = Math.max(m, d[y * w + i]); tmp[y * w + x] = m; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let j = Math.max(0, y - R); j <= Math.min(h - 1, y + R); j++) m = Math.max(m, tmp[j * w + x]); mx[y * w + x] = m; }
  const out = Buffer.from(buf);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (buf[i] !== 0) continue;
    const di = d[i];
    if (mx[i] <= 7.5 && vn(x / 120, y / 120, seed) > 0.7) out[i] = 255;          // huecos en los pelos
  }
  // salpicaduras diminutas junto al trazo
  const ink = []; for (let i = 0; i < w * h; i += 37) if (buf[i] === 0) ink.push(i);
  const n = Math.min(9, Math.round(ink.length / 500));
  for (let k = 0; k < n; k++) { const p = ink[(hash(k, seed, 1) * ink.length) | 0], px = p % w, py = (p / w) | 0, a = hash(k, seed, 2) * 6.283, r = 14 + hash(k, seed, 3) * 60, rad = 2.5 + hash(k, seed, 4) * 4.5;
    const cx = px + Math.cos(a) * r, cy = py + Math.sin(a) * r;
    for (let y = Math.floor(cy - rad); y <= cy + rad; y++) for (let x = Math.floor(cx - rad); x <= cx + rad; x++) if (x >= 0 && y >= 0 && x < w && y < h && (x - cx) ** 2 + (y - cy) ** 2 <= rad * rad) out[y * w + x] = 0; }
  out.copy(buf);
}

const trace = (png) => new Promise((res, rej) => { const t = new potrace.Potrace({ turdSize: 3, optTolerance: 0.5, alphaMax: 1, blackOnWhite: true, threshold: 128 }); t.loadImage(png, e => e ? rej(e) : res(t.getSVG())); });
// Lee el path de potrace (M/L/C/Z, absolutos o relativos) como subtrazados y orienta cada uno segun su profundidad de anidamiento
// (exterior en un sentido, huecos en el contrario) para que el relleno de la fuente (no cero) respete los huecos.
function svgToPath(svg, ox, oy, sx, sy, dx, dy) {
  const d = [...svg.matchAll(/ d="([^"]+)"/g)].map(m => m[1]).join(' ');
  const tok = d.match(/[MLCZmlcz]|-?\d*\.?\d+(?:e-?\d+)?/g) || [];
  const subs = []; let cur = null, i = 0, cmd = '', cx = 0, cy = 0; const num = () => parseFloat(tok[i++]);
  while (i < tok.length) {
    if (/[MLCZmlcz]/.test(tok[i])) cmd = tok[i++];
    if (cmd === 'M' || cmd === 'm') { let x = num(), y = num(); if (cmd === 'm') { x += cx; y += cy; } cx = x; cy = y; cur = { p0: [x, y], seg: [] }; subs.push(cur); cmd = cmd === 'm' ? 'l' : 'L'; }
    else if (cmd === 'L' || cmd === 'l') { let x = num(), y = num(); if (cmd === 'l') { x += cx; y += cy; } cur.seg.push([[cx, cy], [x, y]]); cx = x; cy = y; }
    else if (cmd === 'C' || cmd === 'c') { let a = num(), b = num(), c2 = num(), d2 = num(), x = num(), y = num(); if (cmd === 'c') { a += cx; b += cy; c2 += cx; d2 += cy; x += cx; y += cy; } cur.seg.push([[cx, cy], [a, b], [c2, d2], [x, y]]); cx = x; cy = y; }
    else if (cmd === 'Z' || cmd === 'z') { if (cur) { cx = cur.p0[0]; cy = cur.p0[1]; } }
    else i++;
  }
  const poly = s2 => { const pts = [s2.p0]; for (const g of s2.seg) { const n = g.length === 2 ? 1 : 6; for (let k = 1; k <= n; k++) { const t = k / n, m = 1 - t; pts.push(g.length === 2 ? g[1] : [m*m*m*g[0][0] + 3*m*m*t*g[1][0] + 3*m*t*t*g[2][0] + t*t*t*g[3][0], m*m*m*g[0][1] + 3*m*m*t*g[1][1] + 3*m*t*t*g[2][1] + t*t*t*g[3][1]]); } } return pts; };
  const polys = subs.map(poly);
  const area = P => { let s3 = 0; for (let k = 0; k < P.length; k++) { const [x1, y1] = P[k], [x2, y2] = P[(k + 1) % P.length]; s3 += x1 * y2 - x2 * y1; } return s3 / 2; };
  const inside = (pt, P) => { let c = false; for (let k = 0, j = P.length - 1; k < P.length; j = k++) { if ((P[k][1] > pt[1]) !== (P[j][1] > pt[1]) && pt[0] < (P[j][0] - P[k][0]) * (pt[1] - P[k][1]) / (P[j][1] - P[k][1]) + P[k][0]) c = !c; } return c; };
  const path = new opentype.Path();
  const T = (x, y) => [dx + (x - ox) * sx, dy - (y - oy) * sy];
  subs.forEach((sb, idx) => {
    let depth = 0; polys.forEach((P, j) => { if (j !== idx && inside(polys[idx][0], P)) depth++; });
    const wantPositive = depth % 2 === 0; // en coordenadas de imagen (y abajo)
    let segs = sb.seg, start = sb.p0;
    if ((area(polys[idx]) > 0) !== wantPositive) { // invertir el sentido
      segs = [...sb.seg].reverse().map(g => [...g].reverse()); start = sb.seg.length ? sb.seg[sb.seg.length - 1][sb.seg[sb.seg.length - 1].length - 1] : sb.p0;
    }
    path.moveTo(...T(...start));
    for (const g of segs) { if (g.length === 2) path.lineTo(...T(...g[1])); else path.curveTo(...T(...g[1]), ...T(...g[2]), ...T(...g[3])); }
    path.close();
  });
  return path;
}


const buf0 = fs.readFileSync(SRC);
const font = opentype.parse(buf0.buffer.slice(buf0.byteOffset, buf0.byteOffset + buf0.byteLength));
const glyphs = [];
let n = 0;
for (let gi = 0; gi < font.glyphs.length; gi++) {
  const g = font.glyphs.get(gi);
  if (process.env.ONLY && g.unicode !== +process.env.ONLY) continue;
  const p = g.path, bb = p.getBoundingBox();
  const keep = (path) => new opentype.Glyph({ name: g.name, unicode: g.unicode, unicodes: g.unicodes, advanceWidth: g.advanceWidth, path });
  if (!p.commands.length || !isFinite(bb.x1) || bb.x2 - bb.x1 < 1) { glyphs.push(keep(p)); continue; }
  const pad = 30, x0 = bb.x1 - pad, y1 = bb.y2 + pad, w = Math.ceil((bb.x2 - bb.x1 + 2 * pad) * S), h = Math.ceil((bb.y2 - bb.y1 + 2 * pad) * S);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#fff"/><path fill="#000" transform="scale(${S},${-S}) translate(${-x0},${-y1})" d="${p.toPathData(3)}"/></svg>`;
  const { data } = await sharp(Buffer.from(svg)).greyscale().blur(Math.max(0.5, 1.1 * k)).raw().toBuffer({ resolveWithObject: true });
  const seed = gi * 5.37;
  const bin = Buffer.alloc(w * h, 255);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x;
    // cobertura de tinta + ruido (borde irregular, la tinta sangra un poco) -> umbral
    const cov = 255 - data[i] + (vn(x / (2.4 * k), y / (2.4 * k), seed + 2) - 0.5) * 14;
    if (cov > 128) bin[i] = 0; }
  wear(bin, w, h, seed + 1, 2.4);
  const png = await sharp(bin, { raw: { width: w, height: h, channels: 1 } }).png().toBuffer();
  if (process.env.ONLY) { fs.writeFileSync("_dbg.png", png); console.log("hair px", w, h); }
  const tsvg = await trace(png);
  glyphs.push(keep(svgToPath(tsvg, 0, 0, 1 / S, 1 / S, x0, y1)));
  if (++n % 20 === 0) console.log(n, 'glifos...', gi, w + "x" + h);
}
const out = new opentype.Font({ familyName: 'Arcana Smudge', styleName: 'Regular', unitsPerEm: font.unitsPerEm, ascender: font.ascender, descender: font.descender, glyphs });
fs.writeFileSync(OUT, Buffer.from(out.toArrayBuffer()));
console.log('ok', glyphs.length, OUT, fs.statSync(OUT).size);
