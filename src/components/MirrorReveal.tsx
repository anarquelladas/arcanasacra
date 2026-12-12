import { useEffect, useRef, useState, type ReactNode } from 'react';
import './mirror-reveal.css';

// Espejo antiguo de About. El texto esta escrito en la luna, casi invisible, como vaho:
// al pasar el cursor (o al arrastrar el dedo) la luna se "limpia" y las letras aparecen donde pasa,
// y el vaho vuelve poco a poco. El texto vive siempre en el HTML (SEO / lectores de pantalla).
// Sin cursor (tactil), con poco ancho o con prefers-reduced-motion el texto se muestra entero y legible.

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function MirrorReveal({ children, links }: { children: ReactNode; links: { href: string; label: string }[] }) {
  const glass = useRef<HTMLDivElement>(null);
  const writing = useRef<HTMLDivElement>(null); // el gradiente vive aqui: las coordenadas son relativas a este bloque
  const cur = useRef({ x: 0, y: 0, r: 0 });
  const tgt = useRef({ x: 0, y: 0, r: 0, rate: 0.16 });
  const raf = useRef(0);
  const lure = useRef<HTMLDivElement>(null); // brillo-guia que se mueve solo hasta que el visitante toca el espejo
  const auto = useRef(false);
  const [open, setOpen] = useState(false); // solo cuenta en movil/tactil: toque = luna iluminada y texto visible
  useEffect(() => { if (reduced()) setOpen(true); }, []);

  const paint = () => {
    const el = writing.current;
    if (!el) return;
    const c = cur.current;
    el.style.setProperty('--mx', `${c.x.toFixed(1)}px`);
    el.style.setProperty('--my', `${c.y.toFixed(1)}px`);
    el.style.setProperty('--r', `${Math.max(c.r, 0.5).toFixed(1)}px`);
  };

  const tick = () => {
    const c = cur.current, t = tgt.current;
    c.x += (t.x - c.x) * 0.16;
    c.y += (t.y - c.y) * 0.16;
    c.r += (t.r - c.r) * t.rate;
    paint();
    const done = Math.abs(t.x - c.x) < 0.3 && Math.abs(t.y - c.y) < 0.3 && Math.abs(t.r - c.r) < 0.3;
    raf.current = done ? 0 : requestAnimationFrame(tick);
  };
  const kick = () => { if (!raf.current) raf.current = requestAnimationFrame(tick); };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  // primera carga en escritorio: el espejo (mas alto que la pantalla) queda centrado en vertical
  useEffect(() => {
    if (innerWidth <= 760 || scrollY > 0 || location.hash || !glass.current) return;
    const m = glass.current.parentElement!.getBoundingClientRect();
    const y = m.top + scrollY + m.height / 2 - innerHeight / 2;
    if (y > 0) scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
  }, []);

  // cursor fantasma: solo con raton, sin movimiento reducido y con la luna de tamano completo
  useEffect(() => {
    if (reduced() || !matchMedia('(hover: hover)').matches || innerWidth <= 760) return;
    let id = 0;
    const start = setTimeout(() => {
      auto.current = true;
      lure.current?.classList.add('on');
      const t0 = performance.now();
      const loop = (now: number) => {
        if (!auto.current || !glass.current) return;
        const g = glass.current.getBoundingClientRect();
        // recorrido por la parte de la luna que se ve en pantalla
        const y0 = Math.max(g.height * 0.14, 110 - g.top);
        let y1 = Math.min(g.height * 0.86, innerHeight - g.top - 70);
        if (y1 < y0 + 60) y1 = y0 + 60;
        const t = (now - t0) / 1000;
        const x = g.width * (0.5 + 0.24 * Math.sin(t * 0.8));
        const y = (y0 + y1) / 2 + ((y1 - y0) / 2) * Math.sin(t * 0.55 + 1.2);
        const tg = tgt.current;
        tg.x = x; tg.y = y; tg.r = g.width * 0.34; tg.rate = 0.07;
        if (cur.current.r < 1) { cur.current.x = x; cur.current.y = y; }
        lure.current?.style.setProperty('--lx', `${x.toFixed(1)}px`);
        lure.current?.style.setProperty('--ly', `${y.toFixed(1)}px`);
        kick();
        id = requestAnimationFrame(loop);
      };
      id = requestAnimationFrame(loop);
    }, 1100);
    return () => { clearTimeout(start); cancelAnimationFrame(id); auto.current = false; };
  }, []);
  const stopLure = () => {
    if (!auto.current) return;
    auto.current = false;
    lure.current?.classList.remove('on');
    lure.current?.classList.add('gone');
  };

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced()) return;
    stopLure();
    const b = writing.current!.getBoundingClientRect();
    const t = tgt.current;
    const first = t.r === 0 && cur.current.r < 1;
    t.x = e.clientX - b.left;
    t.y = e.clientY - b.top;
    t.r = glass.current!.getBoundingClientRect().width * 0.75; // radio de la zona limpia
    t.rate = 0.12;
    if (first) { cur.current.x = t.x; cur.current.y = t.y; }
    kick();
  };
  const leave = () => {
    // el vaho vuelve despacio
    tgt.current.r = 0;
    tgt.current.rate = 0.018;
    kick();
  };
  // teclado: foco en la luna = limpia entera
  const focusIn = () => {
    stopLure();
    const b = writing.current!.getBoundingClientRect();
    const t = tgt.current;
    t.x = b.width / 2; t.y = b.height / 2; t.r = Math.hypot(b.width, b.height); t.rate = 0.06;
    kick();
  };

  return (
    <section className="mirror-reveal">
      <div className={`mirror${open ? ' open' : ''}`} onPointerMove={move} onPointerLeave={leave} onPointerDown={move}>
        <img className="mirror-img mirror-dark" src="/objetos/mirror-gold.webp" alt="" width={900} height={1234} decoding="async" />
        <img className="mirror-img mirror-light" src="/objetos/mirror-light.webp" alt="" width={900} height={1227} decoding="async" />
        <div className="glass" ref={glass} tabIndex={0} onFocus={focusIn} onBlur={leave} onClick={() => setOpen((o) => !o)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen((o) => !o); } }} aria-label="About me, written on the mirror">
          <div className="writing" ref={writing}>{children}</div>
          <span className="tap-hint" aria-hidden="true"><span className="tap-orb" />tap the mirror</span>
          <div className="lure" ref={lure} aria-hidden="true"><span className="orb" /><span className="lure-tip">move your cursor</span></div>
        </div>
      </div>
      <p className="mirror-hint" aria-hidden="true">breathe on the glass &mdash; move your cursor over the mirror</p>
      {links.length > 0 && <nav className="mirror-paths" aria-label="Continue">
        {links.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
      </nav>}
    </section>
  );
}
