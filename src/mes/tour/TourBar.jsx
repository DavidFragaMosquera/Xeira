import { forwardRef } from 'react';
import { MAIN } from './lessons.js';
import { PHASES } from './steps.js';

const TourBar = forwardRef(function TourBar({ script, i, onNext, onBack, onAuto, onExit, onRestart, onTopics }, ref) {
  const step = script.steps[i];
  const end = i === script.steps.length - 1;
  // Un tema es una sola parte; el recorrido completo, varias
  const main = script === MAIN;
  const phases = main ? PHASES : [{ name: script.title, title: script.title, from: 0, to: script.steps.length - 1 }];
  // Se cuenta por partes: cada una es corta aunque el recorrido completo no lo sea
  const part = phases.findIndex((p) => i >= p.from && i <= p.to);
  const { from, to, title } = phases[part];
  const parts = phases.length - 1;
  const where = !main ? `Tema: ${title.toLowerCase()}` : end ? title : `Parte ${part + 1} de ${parts}: ${title.toLowerCase()}`;
  return (
    <section ref={ref} className="tour" aria-label="Tutorial">
      <span className="tour-count" data-step={i + 1} aria-label={end ? 'Final' : `Paso ${i - from + 1} de ${to - from + 1}`}>
        {end ? <b>✓</b> : <><b>{i - from + 1}</b>/{to - from + 1}</>}
      </span>
      <div className="tour-text" aria-live="polite" key={i}>
        <span className="tour-part">{where}</span>
        <strong>{step.title}</strong>
        <p>{step.text}</p>
      </div>
      <div className="tour-actions">
        {i > 0 && <button type="button" className="btn ghost" onClick={onBack}>Atrás</button>}
        {end && (
          <>
            <button type="button" className="btn solid" onClick={main ? onExit : onTopics}>{main ? 'Explorar la demo' : 'Otro tema'}</button>
            <button type="button" className="btn ghost" onClick={main ? onTopics : onExit}>{main ? 'Seguir aprendiendo' : 'Salir'}</button>
            <button type="button" className="btn ghost" onClick={onRestart}>Repetir</button>
          </>
        )}
        {!end && step.info && <button type="button" className="btn solid" onClick={onNext}>Siguiente</button>}
        {!end && !step.info && <button type="button" className="btn ghost" onClick={onAuto}>Hazlo por mí</button>}
        {!end && <button type="button" className="linklike" onClick={onExit}>{main ? 'Salir del tutorial' : 'Salir'}</button>}
      </div>
      <div className="tour-track">
        <div className="tour-phases" aria-hidden="true">
          {phases.map((p) => {
            const state = end || i > p.to ? 'done' : i >= p.from ? 'now' : 'next';
            return (
              <div key={p.name} className="tour-phase" data-s={state} style={{ flexGrow: p.to - p.from + 1 }}>
                {state === 'done' && <span className="tour-check">✓ </span>}{p.name}
                <div>
                  {Array.from({ length: p.to - p.from + 1 }, (_, n) => (
                    <i key={n} data-s={end || p.from + n < i ? 'done' : p.from + n === i ? 'now' : 'next'} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
});

export default TourBar;
