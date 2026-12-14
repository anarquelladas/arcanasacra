// Tipografia propia "Arcana Hairline": alfabeto caligrafico original (generado con Gemini a partir de una descripcion, no copia de
// ninguna fuente) vectorizado con potrace y empaquetado con opentype.js.
// Uso: node tools/make_font.mjs <mayusculas.jpeg> <minusculas.jpeg> [salida.otf]
import sharp from 'sharp';
import fs from 'fs';
import opentype from 'opentype.js';
import potrace from 'potrace';

const [UP, LOW, OUT = 'public/fonts/arcana-hairline.otf'] = process.argv.slice(2);
const UPM = 1000;

async function extract(src, letters, thr = 195) {
  const { data, info } = await sharp(src).greyscale().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, N = W * H;
  const ink = new Uint8Array(N);
  for (let p = 0; p < N; p++) ink[p] = data[p] < thr ? 1 : 0;
  // componentes: se unen trazos y manchas cercanas (celdas de 10 px)
  const R = 8, gw = Math.ceil(W / R), gh = Math.ceil(H / R), cell = new Uint8Array(gw * gh);
  for (let p = 0; p < N; p++) if (ink[p]) cell[((((p / W) | 0) / R) | 0) * gw + (((p % W) / R) | 0)] = 1;
  const lab = new Int32Array(gw * gh); let n = 0; const comps = [];
  for (let s = 0; s < gw * gh; s++) {
    if (!cell[s] || lab[s]) continue; n++; const st = [s]; lab[s] = n; const c = { id: n, x0: W, y0: H, x1: 0, y1: 0, cnt: 0 };
    while (st.length) { const q = st.pop(), cx = q % gw, cy = (q / gw) | 0; c.cnt++;
      c.x0 = Math.min(c.x0, cx * R); c.y0 = Math.min(c.y0, cy * R); c.x1 = Math.max(c.x1, cx * R + R - 1); c.y1 = Math.max(c.y1, cy * R + R - 1);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue; const k = ny * gw + nx; if (cell[k] && !lab[k]) { lab[k] = n; st.push(k); } } }
    comps.push(c);
  }
  // se descartan motas sueltas
  const big = comps.filter(c => c.cnt > 25).sort((a, b) => a.y0 - b.y0);
  // 4 filas por centro vertical
  const cyOf = c => (c.y0 + c.y1) / 2;
  const rows = []; for (const c of big) { const r = rows.find(r => Math.abs(r.cy - cyOf(c)) < 150); if (r) { r.items.push(c); r.cy = r.items.reduce((s, i) => s + cyOf(i), 0) / r.items.length; } else rows.push({ cy: cyOf(c), items: [c] }); }
  rows.sort((a, b) => a.cy - b.cy);
  const ordered = rows.flatMap(r => r.items.sort((a, b) => a.x0 - b.x0));
  console.log(src, 'filas', rows.map(r => r.items.length).join('/'), 'glifos', ordered.length);
  const out = [];
  for (let i = 0; i < Math.min(letters.length, ordered.length); i++) {
    const c = ordered[i];
    // píxeles de tinta que pertenecen a esta componente
    const w = c.x1 - c.x0 + 1, h = c.y1 - c.y0 + 1, buf = Buffer.alloc(w * h, 255);
    for (let y = c.y0; y <= c.y1; y++) for (let x = c.x0; x <= c.x1; x++) { const p = y * W + x; if (ink[p] && lab[(((y / R) | 0) * gw) + ((x / R) | 0)] === c.id) buf[(y - c.y0) * w + (x - c.x0)] = 0; }
    wear(buf, w, h, i * 7.13 + letters.length);
    const png = await sharp(buf, { raw: { width: w, height: h, channels: 1 } }).extend({ top: 4, bottom: 4, left: 4, right: 4, background: '#ffffff' }).png().toBuffer();
    out.push({ ch: letters[i], c, png, row: rows.findIndex(r => r.items.includes(c)) });
  }
  return out;
}

// Imperfecciones de pluma real: el trazo se entrecorta donde es mas fino, pequenos mordiscos en el borde y salpicaduras diminutas.
const hash = (x, y, s) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
const vn = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
function wear(buf, w, h, seed) {
  const INF = 1e9, d = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = buf[i] === 0 ? INF : 0;
  // distancia al fondo (chamfer en dos pasadas): d ~ semianchura local del trazo
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!d[i]) continue; let m = d[i]; if (x) m = Math.min(m, d[i - 1] + 1); if (y) m = Math.min(m, d[i - w] + 1); if (x && y) m = Math.min(m, d[i - w - 1] + 1.4); if (y && x < w - 1) m = Math.min(m, d[i - w + 1] + 1.4); d[i] = m; }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!d[i]) continue; let m = d[i]; if (x < w - 1) m = Math.min(m, d[i + 1] + 1); if (y < h - 1) m = Math.min(m, d[i + w] + 1); if (x < w - 1 && y < h - 1) m = Math.min(m, d[i + w + 1] + 1.4); if (y < h - 1 && x) m = Math.min(m, d[i + w - 1] + 1.4); d[i] = m; }
  const out = Buffer.from(buf);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (buf[i] !== 0) continue;
    const di = d[i];
    if (di <= 2.4 && vn(x / 22, y / 22, seed) > 0.74) out[i] = 255;          // huecos en los pelos
    else if (di <= 4 && vn(x / 5, y / 5, seed + 3) > 0.9) out[i] = 255;       // mordiscos en el borde
  }
  // salpicaduras diminutas junto al trazo
  const ink = []; for (let i = 0; i < w * h; i += 37) if (buf[i] === 0) ink.push(i);
  const n = Math.min(6, Math.round(ink.length / 900));
  for (let k = 0; k < n; k++) { const p = ink[(hash(k, seed, 1) * ink.length) | 0], px = p % w, py = (p / w) | 0, a = hash(k, seed, 2) * 6.283, r = 10 + hash(k, seed, 3) * 30, rad = 1.2 + hash(k, seed, 4) * 2.2;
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

const upper = await extract(UP, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));
const lower = await extract(LOW, 'abcdefghijklmnopqrstuvwxyz'.split(''));
const med = a => { const s = [...a].sort((x, y) => x - y); return s[(s.length / 2) | 0]; };
// escala: altura mediana de las mayusculas = 700; x-height de las minusculas = 330
const capH = med(upper.map(g => g.c.y1 - g.c.y0));
const xs = 'acemnorsuvwxz'.split('');
const xH = med(lower.filter(g => xs.includes(g.ch)).map(g => g.c.y1 - g.c.y0));
const sUp = 700 / capH, sLow = 330 / xH;
console.log('escala may', sUp.toFixed(3), 'min', sLow.toFixed(3));
const glyphs = [new opentype.Glyph({ name: '.notdef', advanceWidth: 500, path: new opentype.Path() }), new opentype.Glyph({ name: 'space', unicode: 32, advanceWidth: 260, path: new opentype.Path() })];
for (const [set, s] of [[upper, sUp], [lower, sLow]]) {
  // linea base por fila = mediana de la base de las letras de la fila
  const rowsBase = {}; for (const g of set) (rowsBase[g.row] ||= []).push(g.c.y1);
  for (const g of set) {
    const base = med(rowsBase[g.row]);
    const svg = await trace(g.png);
    const lsb = 2, w = (g.c.x1 - g.c.x0 + 1) * s * 0.84;
    // origen: esquina sup-izq de la componente (+4 de margen del extend), baseline en y = base - c.y0 (+4)
    const path = svgToPath(svg, 4, 4 + (base - g.c.y0), s, s, lsb, 0);
    glyphs.push(new opentype.Glyph({ name: g.ch, unicode: g.ch.charCodeAt(0), advanceWidth: Math.round(w + lsb * 2), path }));
  }
}
const font = new opentype.Font({ familyName: 'Arcana Hairline', styleName: 'Regular', unitsPerEm: UPM, ascender: 950, descender: -450, glyphs });
fs.writeFileSync(OUT, Buffer.from(font.toArrayBuffer()));
console.log('ok', glyphs.length, OUT, fs.statSync(OUT).size);
