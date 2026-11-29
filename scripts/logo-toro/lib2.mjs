import sharp from 'sharp';
export const rgb = async (p, w) => { let s = sharp(p); if (w) s = s.resize({ width: w }); const { data, info } = await s.removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: new Uint8Array(data), w: info.width, h: info.height }; };
export const toPng = async (arr, w, h, ch, file) => sharp(Buffer.from(arr), { raw: { width: w, height: h, channels: ch } }).png().toFile(file);
// connected components (4-neigh) keep largest of bin
export const largest = (bin, w, h) => {
  const lab = new Int32Array(w * h); let best = 0, bestN = 0, n = 0; const st = new Int32Array(w * h);
  for (let i = 0; i < w * h; i++) { if (!bin[i] || lab[i]) continue; n++; let sp = 0, cnt = 0; st[sp++] = i; lab[i] = n;
    while (sp) { const j = st[--sp]; cnt++; const x = j % w, y = (j / w) | 0;
      if (x > 0 && bin[j - 1] && !lab[j - 1]) { lab[j - 1] = n; st[sp++] = j - 1; }
      if (x < w - 1 && bin[j + 1] && !lab[j + 1]) { lab[j + 1] = n; st[sp++] = j + 1; }
      if (y > 0 && bin[j - w] && !lab[j - w]) { lab[j - w] = n; st[sp++] = j - w; }
      if (y < h - 1 && bin[j + w] && !lab[j + w]) { lab[j + w] = n; st[sp++] = j + w; } }
    if (cnt > bestN) { bestN = cnt; best = n; } }
  const o = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) o[i] = lab[i] === best ? 1 : 0; return o;
};
export const fillHoles = (bin, w, h) => { // flood bg from border
  const seen = new Uint8Array(w * h), st = []; const push = (i) => { if (!bin[i] && !seen[i]) { seen[i] = 1; st.push(i); } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); } for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (st.length) { const j = st.pop(); const x = j % w, y = (j / w) | 0; if (x > 0) push(j - 1); if (x < w - 1) push(j + 1); if (y > 0) push(j - w); if (y < h - 1) push(j + w); }
  const o = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) o[i] = seen[i] ? 0 : 1; return o;
};
export const blurMask = async (m, w, h, s) => { const { data } = await sharp(Buffer.from(m.map(v => v ? 255 : 0)), { raw: { width: w, height: h, channels: 1 } }).blur(s).toColourspace('b-w').raw().toBuffer({ resolveWithObject: true }); return new Uint8Array(data); };
export const smoothBin = async (m, w, h, s, t = 128) => { const b = await blurMask(m, w, h, s); return Uint8Array.from(b, v => v >= t ? 1 : 0); };
export const removeSmall = (bin, w, h, min) => {
  const lab = new Uint8Array(w * h); const o = new Uint8Array(bin); const st = new Int32Array(w * h);
  for (let i = 0; i < w * h; i++) { if (!bin[i] || lab[i]) continue; let sp = 0, cnt = 0; const mem = []; st[sp++] = i; lab[i] = 1;
    while (sp) { const j = st[--sp]; cnt++; mem.push(j); const x = j % w, y = (j / w) | 0;
      if (x > 0 && bin[j - 1] && !lab[j - 1]) { lab[j - 1] = 1; st[sp++] = j - 1; }
      if (x < w - 1 && bin[j + 1] && !lab[j + 1]) { lab[j + 1] = 1; st[sp++] = j + 1; }
      if (y > 0 && bin[j - w] && !lab[j - w]) { lab[j - w] = 1; st[sp++] = j - w; }
      if (y < h - 1 && bin[j + w] && !lab[j + w]) { lab[j + w] = 1; st[sp++] = j + w; } }
    if (cnt < min) for (const j of mem) o[j] = 0; }
  return o;
};
