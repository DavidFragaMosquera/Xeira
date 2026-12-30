// Portada. Engancha y deja elegir; toda la explicación vive en la wiki.
import { useEffect, useRef } from 'react';
import Cell from './Cell.jsx';
import { CUT, TOTAL } from './cycle.js';
import Logo from './Logo.jsx';
import Wiki from './Wiki.jsx';

export default function Landing({ more, blank, onTour, onDemo, onMore, onHome, onPractise }) {
  const title = useRef(null);
  const first = useRef(true);
  // Al cambiar de vista se empieza desde arriba, también para lectores de pantalla
  useEffect(() => {
    title.current?.closest('.mes').scrollTo(0, 0);
    window.scrollTo(0, 0);
    if (!first.current) title.current?.focus({ preventScroll: true });
    first.current = false;
  }, [more]);

  if (more) return <Wiki title={title} blank={blank} onTour={onTour} onDemo={onDemo} onHome={onHome} onPractise={onPractise} />;

  return (
    <main className="home">
      <div className="home-brand">
        <Logo size={48} />
        <p><b>Xeira</b> <span><span className="nowrap">[ˈ<span className="tall-sh">sh</span>ejɾa]</span> En gallego, el trabajo de una jornada.</span></p>
      </div>
      <div className="home-text">
        <h1 ref={title} tabIndex={-1}>El láser cortó <span className="nowrap">{CUT} minutos.</span> <em>¿Y los otros <span className="nowrap">{TOTAL - CUT}?</span></em></h1>
        <p className="pitch">
          Traer la chapa, cargarla, resolver una parada, descargarla. Ese trabajo casi nunca queda apuntado. Xeira mide
          cada fase del ciclo, no solo el inicio y el fin del corte.
        </p>
      </div>
      <Cell />
      <div className="choices">
        <button type="button" className="choice main" onClick={onTour}>
          <b>Corta tu primera chapa</b><span>Aprende a usar Xeira paso a paso.</span>
        </button>
        <button type="button" className="choice" onClick={onDemo}>
          <b>{blank ? 'Volver' : 'Probar la demo'}</b><span>{blank ? 'Sigue donde lo dejaste' : 'Hay un turno a medias. Coge el relevo.'}</span>
        </button>
        <button type="button" className="choice" onClick={onMore}>
          <b>Wiki</b><span>Qué mide, para quién y por qué existe</span>
        </button>
      </div>
    </main>
  );
}
