import { useEffect, useState } from 'react';
import { playSound } from '../lib/sound';
import './envelope.css';

// Un sobre antiguo con lacre de cera: al romper el lacre se levanta la solapa, el sobre baja
// y la carta con los datos de contacto sube hasta ocupar el sitio donde estaba el sobre.
// Cerrar es la animacion inversa. Fotos: public/objetos/env-*.webp y seal-*.webp.
// El lacre se puede cambiar con ?seal=rose (A rococo por defecto) mientras se decide.

interface Props {
  email: string;
  github: string;
  instagram?: string;
  linkedin?: string;
}

export default function Letter({ email, github, instagram, linkedin }: Props) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [seal, setSeal] = useState('seal-a');
  useEffect(() => {
    if (new URLSearchParams(location.search).get('seal') === 'rose') setSeal('seal-rose');
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      playSound('tick');
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      location.href = `mailto:${email}`;
    }
  };

  const openLetter = () => {
    playSound('seal-break');
    setOpen(true);
    setTimeout(() => playSound('envelope-open'), 150);
    setTimeout(() => playSound('paper'), 1300);
  };
  const closeLetter = () => {
    playSound('paper');
    setOpen(false);
  };

  const tab = open ? 0 : -1;
  const sealSrc = `/objetos/${seal}.webp`;

  return (
    <div className={`mail ${open ? 'open' : ''}`}>
      <div className="group">
        {/* trasera: cuerpo del sobre con el interior oscuro */}
        <img className="back" src="/objetos/env-open.webp" alt="" aria-hidden="true" />
        {/* solapa que se levanta */}
        <img className="flapup" src="/objetos/env-open.webp" alt="" aria-hidden="true" />

        <div className="letterclip">
          <div className="letter" aria-hidden={!open} inert={!open}>
            <p className="dear">Dear visitor,</p>
            <p className="lead">For commissions, bookings or a job offer, this is where to find me.</p>
            <dl>
              <dt>email</dt>
              <dd>
                <a href={`mailto:${email}`} tabIndex={tab}>{email}</a>
                <button className="copy" onClick={copy} tabIndex={tab}>{copied ? 'copied ✓' : 'copy'}</button>
              </dd>
              <dt>github</dt>
              <dd><a href={`https://github.com/${github}`} target="_blank" rel="noreferrer" tabIndex={tab}>@{github}</a></dd>
              {instagram && (<><dt>instagram</dt><dd><a href={`https://instagram.com/${instagram}`} target="_blank" rel="noreferrer" tabIndex={tab}>@{instagram}</a></dd></>)}
              {linkedin && (<><dt>linkedin</dt><dd><a href={linkedin} target="_blank" rel="noreferrer" tabIndex={tab}>profile ↗</a></dd></>)}
            </dl>
            <p className="ps">P.S. If it's a tattoo, tell me the idea, the placement, the rough size and whether you want it black or in colour.</p>
          </div>
        </div>

        {/* delantera: los paneles del sobre, por encima de la carta */}
        <img className="front" src="/objetos/env-open.webp" alt="" aria-hidden="true" />
        {/* sobre cerrado */}
        <img className="closed" src="/objetos/env-closed.webp" alt="" aria-hidden="true" />

        <button className="seal-btn" onClick={openLetter} disabled={open} aria-label="Break the seal and open the letter">
          <img className="half l" src={sealSrc} alt="" />
          <img className="half r" src={sealSrc} alt="" />
        </button>
      </div>

      <p className="hint" aria-hidden={open}>break the seal</p>
      {open && <button className="reseal" onClick={closeLetter}>seal it again</button>}
    </div>
  );
}
