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
// forma redonda/oval (rococo, hierro, plumas) lo mas separados posible. El orden de la lista es tambien el del movil.
const WALL = { w: 1180, h: 1070 };
// Grandes: rococo, terciopelo, madera y plumas. Pequenos: peltre, leopardo, hierro y calaveras. Tres columnas escalonadas.
const HANG: { f: FrameId; x: number; y: number; w: number; r: number }[] = [
  { f: 'leopardo', x: 60, y: 40, w: 300, r: 1.2 },
  { f: 'hierro', x: 500, y: 10, w: 170, r: 2.5 },
  { f: 'plumas', x: 800, y: 60, w: 330, r: -1.5 },
  { f: 'madera', x: 430, y: 240, w: 290, r: -2.2 },
  { f: 'rococo', x: 20, y: 330, w: 370, r: 1.5 },
  { f: 'peltre', x: 900, y: 520, w: 150, r: -2 },
  { f: 'terciopelo', x: 450, y: 590, w: 290, r: 2 },
  { f: 'calaveras', x: 90, y: 840, w: 250, r: -1 },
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
