import sharp from 'sharp';
// hoja de contacto: por candidata (fila): noche 512; noche y dia a 128; a 32 y 16 px, reales y ampliados x6 (vecino exacto)
const [out, ...ids] = process.argv.slice(2);
const rowH = 540, W = 1160; const comps = [];
const small = async (f, s) => sharp(f).resize(s, s, { kernel: 'lanczos3' }).png().toBuffer();
const zoom = async (b, z) => { const m = await sharp(b).metadata(); return sharp(b).resize(m.width * z, m.height * z, { kernel: 'nearest' }).png().toBuffer(); };
for (let r = 0; r < ids.length; r++) {
  const id = ids[r], n = `${id}-noche.png`, d = `${id}-dia.png`; const top = r * rowH + 14;
  comps.push({ input: await small(n, 512), left: 14, top });
  comps.push({ input: await small(n, 128), left: 540, top });
  comps.push({ input: await small(d, 128), left: 540, top: top + 140 });
  let x = 700;
  for (const s of [32, 16]) {
    for (const [f, dy] of [[n, 0], [d, 270]]) {
      const b = await small(f, s);
      comps.push({ input: b, left: x, top: top + dy });
      comps.push({ input: await zoom(b, 6), left: x, top: top + dy + 44 });
    }
    x += 230;
  }
}
await sharp({ create: { width: W, height: rowH * ids.length, channels: 3, background: '#555' } }).composite(comps).png().toFile(out);
