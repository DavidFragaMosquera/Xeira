// El cierre del tutorial: una sola ventana, al validar la chapa.
import { CYCLE } from './cycle.js';
import { FINAL } from './steps.js';

// Lo que no es láser, sumado por fase
const REST = CYCLE.filter((p) => p.id !== 'corte');

export default function TourFx({ open, onGo, onMore }) {
  if (!open) return null;
  return (
    <div className="tour-card-back" data-tour-free>
      <div className="tour-card" role="dialog" aria-modal="true" aria-label={FINAL.done}>
        <span className="tour-check-big" aria-hidden="true">✓</span>
        <span className="tour-kicker">Chapa terminada</span>
        <h2>{FINAL.done}</h2>
        <p>{FINAL.fact}</p>
        <ul className="tour-rest">
          {REST.map((p, i) => (
            <li key={p.id} data-tone={p.tone} style={{ animationDelay: `${0.25 + i * 0.18}s` }}>
              <span>{p.label}</span><i style={{ width: `${p.min * 11}%` }} /><b>{p.min} min</b>
            </li>
          ))}
        </ul>
        <button type="button" className="btn solid big" ref={(el) => el?.focus({ preventScroll: true })} onClick={onGo}>{FINAL.go}</button>
        <button type="button" className="btn ghost big" onClick={onMore}>Seguir aprendiendo</button>
      </div>
    </div>
  );
}
