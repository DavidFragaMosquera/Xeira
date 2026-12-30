// «Seguir aprendiendo»: elegir qué practicar.
import { Modal } from '../ui/common.jsx';
import { MAIN, TOPICS } from './lessons.js';

export default function Topics({ done, onPick, onClose }) {
  return (
    <Modal label="Seguir aprendiendo" onClose={onClose}>
      <div className="modal-head">
        <div className="grow">
          <h2>Seguir aprendiendo</h2>
          <div className="sub">Elige un tema. Se practica aparte: tus datos no cambian.</div>
        </div>
        <button type="button" className="btn ghost" onClick={onClose}>Cerrar</button>
      </div>
      <ul className="topics">
        {TOPICS.map((t) => {
          const was = done.includes(t.id);
          return (
            <li key={t.id}>
              <button type="button" data-topic={t.id} data-done={was || undefined} onClick={() => onPick(t)}>
                <span className="topic-mark" aria-hidden="true">{was ? '✓' : ''}</span>
                <span className="grow">
                  <b>{t.title}</b>
                  <span className="sub">{t.blurb}</span>
                </span>
                <span className="topic-size">{t === MAIN ? 'Completo' : `${t.steps.filter((s) => !s.info).length} toques`}{was && <span className="sr-text">, hecho</span>}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
