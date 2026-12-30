import { useState } from 'react';
import { SORTS } from '../domain/sort.js';

export const Grip = (props) => (
  <button type="button" className="grip" {...props}>
    <svg width="14" height="22" viewBox="0 0 14 22" fill="currentColor" aria-hidden="true">
      {[4, 11, 18].flatMap((y) => [3, 11].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" />))}
    </svg>
  </button>
);

// «tour» marca el menú para el tutorial y «forced» lo abre cuando el paso lo pide
export function SortMenu({ by, onPick, align = 'right', tour, forced }) {
  const [own, setOpen] = useState(false);
  const open = forced ?? own;
  return (
    <div className="pop-anchor">
      <button type="button" className="btn soft-border" data-tour={tour} aria-expanded={open} onClick={() => setOpen(!own)}>Ordenar</button>
      {open && (
        <>
          <div className="pop-back" onClick={() => setOpen(false)} />
          <div className={`pop ${align}`}>
            {SORTS.map(([key, label, sub]) => (
              <button type="button" key={key} className="pop-item" data-tour={tour && `${tour}:${key}`} aria-pressed={by === key} onClick={() => { onPick(key, label); setOpen(false); }}>
                <b>{label}</b><span>{sub}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function Modal({ label, wide, onClose, children }) {
  return (
    <div className="modal-back" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className={`modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={(el) => el && !el.contains(document.activeElement) && el.focus()}>
        {children}
      </div>
    </div>
  );
}

export const Urgent = () => <span className="urgent">Urgente</span>;
