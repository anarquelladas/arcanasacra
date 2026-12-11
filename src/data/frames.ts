// Marcos recortados de Gemini (public/marcos). `hole` = abertura interior en fracciones del marco (l,t,r,b); `round` = la abertura es ovalada/redonda.
// Generado con el script de recorte + medicion de alfa; si cambias un marco, vuelve a medirlo.
export type FrameId = 'rococo' | 'leopardo' | 'terciopelo' | 'hierro' | 'peltre' | 'plumas' | 'calaveras' | 'madera';
export interface FrameDef { id: FrameId; w: number; h: number; hole: [number, number, number, number]; round?: boolean }
export const frames: Record<FrameId, FrameDef> = {
  rococo: { id: 'rococo', w: 900, h: 1091, hole: [0.2144, 0.1842, 0.7844, 0.8176], round: true },
  leopardo: { id: 'leopardo', w: 900, h: 686, hole: [0.1811, 0.2332, 0.8178, 0.7682] },
  terciopelo: { id: 'terciopelo', w: 900, h: 1231, hole: [0.1756, 0.1308, 0.8233, 0.8676] },
  hierro: { id: 'hierro', w: 900, h: 900, hole: [0.1756, 0.1767, 0.8244, 0.8244], round: true },
  peltre: { id: 'peltre', w: 900, h: 1751, hole: [0.2089, 0.1354, 0.7911, 0.8926] },
  plumas: { id: 'plumas', w: 900, h: 1099, hole: [0.2711, 0.2247, 0.7589, 0.7853], round: true },
  calaveras: { id: 'calaveras', w: 900, h: 786, hole: [0.1833, 0.1832, 0.8167, 0.8181] },
  madera: { id: 'madera', w: 900, h: 900, hole: [0.1378, 0.1378, 0.8611, 0.8622] },
};
