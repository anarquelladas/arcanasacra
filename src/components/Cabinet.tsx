import { useCallback, useEffect, useState, type ReactNode } from 'react';
import type { ArtKind, ArtPiece } from '../data/art';
import { frames, type FrameId } from '../data/frames';
import { playSound } from '../lib/sound';
import { CandelabrumStamp, DaggerStamp, MothStamp, Stamp } from './Stamp';
import './cabinet.css';

// Gabinete de curiosidades: cada hueco guarda una pieza.
// Los filtros corren una cortina sobre lo que no toca; al pulsar, la pieza se
// abre en un medallón ovalado.

const FILTERS: { id: '' | ArtKind; label: string }[] = [
  { id: '', label: 'All' },
  { id: 'tattoo', label: 'Tattoos' },
  { id: 'drawing', label: 'Drawings' },
  { id: 'flash', label: 'Flash' },
];

// Pared de marcos: cada hueco (x, y, ancho) esta en unidades de un lienzo de 1180 x 830; las piezas se reparten por orden
// y cada 8 empieza otra pared. Para cambiar la composicion basta con mover estos numeros.
// Reglas de la composicion: tamanos distintos, alturas escalonadas y NUNCA juntos (ni en la pared ni en el orden del movil)
// dos marcos de la misma familia: metal (peltre, hierro, calaveras), blandos (leopardo, plumas, terciopelo), y los de
// forma redonda/oval (rococo, hierro, plumas, corona, sol), espinas (espinas, corona) y metal tambien plata y calado lo mas separados posible. El orden de la lista es tambien el del movil.
const WALL = { w: 1180, h: 3513 };
// Grandes: rococo, terciopelo, madera y plumas. Pequenos: peltre, leopardo, hierro, calaveras... Colocados de forma irregular
// (ni columnas ni filas), con al menos ~50 unidades de aire entre cualquier par de marcos y colgantes.
const HANG: { f: FrameId; x: number; y: number; w: number; r: number }[] = [
  { f: 'leopardo', x: 920, y: 1981, w: 230, r: 1.2 },
  { f: 'hierro', x: 425, y: 596, w: 205, r: 2.5 },
  { f: 'plumas', x: 30, y: 643, w: 340, r: -1.5 },
  { f: 'madera', x: 487, y: 857, w: 350, r: -2.2 },
  { f: 'rococo', x: 755, y: 40, w: 340, r: 1.5 },
  { f: 'peltre', x: 921, y: 2658, w: 180, r: -2 },
  { f: 'terciopelo', x: 414, y: 1263, w: 350, r: 2 },
  { f: 'calaveras', x: 40, y: 2018, w: 300, r: -1 },
  { f: 'espinas', x: 800, y: 565, w: 180, r: 1.5 },
  { f: 'calado', x: 800, y: 3064, w: 350, r: -1.5 },
  { f: 'corona', x: 819, y: 1325, w: 290, r: 2 },
  { f: 'octogono', x: 30, y: 2693, w: 230, r: -1.5 },
  { f: 'plata', x: 100, y: 40, w: 250, r: -2 },
  { f: 'sol', x: 505, y: 1799, w: 360, r: 0.5 },
];

// Cosas colgadas entre los marcos (public/pared), a un tamano parecido al de los marcos. x, y = esquina superior (clavo),
// w = ancho, r = giro; no reciben clics y se balancean muy poco. En movil no se ven (alli los marcos van en lista).
// Solo rosas (pocos ramos), velas, objetos witchy y craneos de toro/ciervo; nada de otras flores.
const DANGLE: { src: string; x: number; y: number; w: number; r: number; d: number }[] = [
  { src: 'roja-l2', x: 470, y: 71, w: 190, r: -1.5, d: 1.9 },
  { src: 'blanca-l2', x: 360, y: 2960, w: 190, r: -2, d: 1.1 },
  { src: 'pentagrama', x: 490, y: 2530, w: 210, r: 4, d: 0.4 },
  { src: 'atrapasuenos', x: 148, y: 1522, w: 200, r: 2, d: 0 },
  { src: 'vela-blanca', x: 950, y: 1705, w: 85, r: 0, d: 0 },
  { src: 'mascara', x: 40, y: 447, w: 220, r: -3, d: 0.6 },
  { src: 'rosas-negras', x: 220, y: 2335, w: 180, r: 3, d: 0.9 },
  { src: 'vela-negra', x: 1000, y: 980, w: 100, r: 0, d: 0 },
  { src: 'craneo-ciervo', x: 59, y: 1115, w: 300, r: 1.5, d: 0.3 },
  { src: 'craneo-toro', x: 780, y: 2213, w: 290, r: -2, d: 1.2 },
];

function Framed({ p, slot }: { p: ArtPiece; slot: (typeof HANG)[number] }) {
  const fr = frames[slot.f];
  const [l, t, r, b] = fr.hole;
  const pct = (v: number) => `${(v * 100).toFixed(2)}%`;
  return (
    <>
      <span
        className={`opening ${fr.round ? 'round' : ''}`}
        style={{ left: pct(l - 0.006), top: pct(t - 0.006), width: pct(r - l + 0.012), height: pct(b - t + 0.012) }}
      >
        <Piece p={p} />
      </span>
      <img className="frame-img" src={`/marcos/${slot.f}.webp`} alt="" width={fr.w} height={fr.h} loading="lazy" decoding="async" />
    </>
  );
}

function Piece({ p, big = false }: { p: ArtPiece; big?: boolean }) {
  if (p.src) return <img src={p.src} alt={p.title} loading={big ? 'eager' : 'lazy'} className="piece-img" />;
  return <span className="piece-blank" role="img" aria-label={`${p.kind} placeholder: artwork coming soon`}><span className="caps">your {p.kind === 'drawing' ? 'drawing' : p.kind} here</span></span>;
}

export default function Cabinet({ items }: { items: ArtPiece[] }) {
  const [kind, setKind] = useState<'' | ArtKind>('');
  const [sel, setSel] = useState<number | null>(null);

  const visible = items.map((p, i) => ({ p, i })).filter(({ p }) => !kind || p.kind === kind);
  const closeViewer = useCallback(() => { playSound('pick'); setSel(null); }, []);
  const go = useCallback(
    (dir: number) => {
      if (sel === null) return;
      const idx = visible.findIndex((v) => v.i === sel);
      const n = visible[(idx + dir + visible.length) % visible.length];
      setSel(n.i);
      playSound('turn-page');
    },
    [sel, visible],
  );

  useEffect(() => {
    if (sel === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeViewer();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    addEventListener('keydown', onKey);
    document.documentElement.style.overflow = 'hidden';
    return () => {
      removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = '';
    };
  }, [sel, go, closeViewer]);

  const cur = sel !== null ? items[sel] : null;

  return (
    <section className="gabinete">
      <div className="drawers" role="group" aria-label="Filter pieces">
        {FILTERS.map((f) => (
          <button key={f.id} className="drawer plaque" onClick={() => { if (kind !== f.id) playSound('tick'); setKind(f.id); }} aria-pressed={kind === f.id}>
            <span className="knob" aria-hidden="true" />
            {f.label}
          </button>
        ))}
      </div>

      {Array.from({ length: Math.ceil(items.length / HANG.length) }, (_, wall) => (
        <div className="wall" key={wall} style={{ aspectRatio: `${WALL.w} / ${WALL.h}` }}>
          {DANGLE.map((o) => (
            <img
              key={o.src}
              className="dangle"
              src={`/pared/${o.src}.webp`}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              style={{ left: `${(o.x / WALL.w) * 100}%`, top: `${(o.y / WALL.h) * 100}%`, width: `${(o.w / WALL.w) * 100}%`, ['--rot' as string]: `${o.r}deg`, ['--sd' as string]: `${o.d}s` }}
            />
          ))}
          {items.slice(wall * HANG.length, (wall + 1) * HANG.length).map((p, k) => {
            const i = wall * HANG.length + k;
            const slot = HANG[k];
            const fr = frames[slot.f];
            const hidden = !!kind && p.kind !== kind;
            return (
              <button
                key={i}
                className={`hung f-${slot.f} ${hidden ? 'veiled' : ''}`}
                onClick={() => { if (!hidden) { playSound('drawer'); setSel(i); } }}
                tabIndex={hidden ? -1 : 0}
                aria-hidden={hidden}
                aria-label={`${p.title} (${p.kind})`}
                style={{
                  left: `${(slot.x / WALL.w) * 100}%`, top: `${(slot.y / WALL.h) * 100}%`, width: `${(slot.w / WALL.w) * 100}%`,
                  aspectRatio: `${fr.w} / ${fr.h}`, ['--rot' as string]: `${slot.r}deg`, ['--d' as string]: `${(i % 5) * 60}ms`,
                }}
              >
                <Framed p={p} slot={slot} />
                <span className="label">{p.title}</span>
              </button>
            );
          })}
        </div>
      ))}

      {cur && (
        <div className="vitrine" role="dialog" aria-modal="true" aria-label={cur.title} onClick={closeViewer}>
          <figure className="medallion" onClick={(e) => e.stopPropagation()}>
            <div className="oval">
              <Piece p={cur} big />
            </div>
            <figcaption>
              <span className="kind caps">{cur.kind}{cur.year ? ` · ${cur.year}` : ''}</span>
              <strong>{cur.title}</strong>
              {cur.note && <em>{cur.note}</em>}
              {import.meta.env.DEV && !cur.src && <small>Dev only - sample piece: replace it with your image in src/data/art.ts</small>}
            </figcaption>
            <button className="nav prev" onClick={() => go(-1)} aria-label="Previous"><span>← previous</span></button>
            <button className="nav next" onClick={() => go(1)} aria-label="Next"><span>next →</span></button>
            <button className="close caps" onClick={closeViewer}>close</button>
          </figure>
        </div>
      )}
    </section>
  );
}
