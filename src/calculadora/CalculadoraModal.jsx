import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Calculadora from './Calculadora.tsx';
import './calculadora.css';

// Botón de la cabecera y ventana. Al cerrar, la pieza escrita se conserva.
export default function CalculadoraModal({ theme }) {
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  const dialog = useRef(null);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open, used]);
  return (
    <>
      <button type="button" className="help calc-open" aria-haspopup="dialog" aria-label="Calculadora de plegado" title="Calculadora de plegado" onClick={() => { setUsed(true); setOpen(true); }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <rect x="4" y="2.5" width="16" height="19" rx="2.5" />
          <path d="M8 6.5h8v3H8z" />
          <path d="M8.2 13.5h.01M12 13.5h.01M15.8 13.5h.01M8.2 17.5h.01M12 17.5h.01M15.8 17.5h.01" strokeWidth="2.6" />
        </svg>
      </button>
      {used && createPortal(
        <dialog ref={dialog} className="calc" aria-label="Calculadora de plegado" onClose={() => setOpen(false)}>
          <Calculadora tema={theme} cerrar={() => setOpen(false)} />
        </dialog>,
        document.body,
      )}
    </>
  );
}
