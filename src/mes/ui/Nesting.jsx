import { PIECES } from '../domain/data.js';

// Nesting de ejemplo. Con «onPiece» las piezas se numeran y se pueden tocar.
export default function Nesting({ onPiece, tone }) {
  return (
    <svg viewBox="0 0 300 132" className="nesting" role="img" aria-label="Nesting de ejemplo">
      <rect x="1" y="1" width="298" height="130" className="plate" />
      {PIECES.map((p, i) => {
        const on = tone?.(i);
        return (
          <g key={i} data-tour={onPiece && `piece:${i}`} onClick={onPiece && (() => onPiece(i))} data-on={on ?? undefined} className={onPiece ? 'piece tappable' : 'piece'}>
            <path d={p.d} fillRule="evenodd" />
            {onPiece && <text x={p.x} y={p.y} textAnchor="middle">{p.g + 1}</text>}
          </g>
        );
      })}
    </svg>
  );
}
