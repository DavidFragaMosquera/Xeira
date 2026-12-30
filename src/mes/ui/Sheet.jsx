// Ficha del CNC (nesting, aviso, urgencia) y marcado de piezas perdidas
import { useState } from 'react';
import { LOSS_CAUSES, PIECES, PRIO_BY, REFS } from '../domain/data.js';
import { CARS, hm } from '../domain/util.js';
import { Modal } from './common.jsx';
import Nesting from './Nesting.jsx';

const refName = (j, g) => `${j.ped.slice(-4)}-${String(g + 1).padStart(2, '0')} ${REFS[g]}`;
const indexes = (g) => PIECES.map((p, i) => (p.g === g ? i : -1)).filter((i) => i >= 0);

// «initial» solo lo usa el tutorial, para que cada paso se vea como debe
export default function Sheet({ state: s, send, id, onClose, initial = {} }) {
  const j = s.jobs[id];
  const [ref, setRef] = useState(initial.ref ?? null);
  const [aviso, setAviso] = useState(initial.note ?? j.av);
  const inCar = CARS.some((k) => s.cars[k].job === id);

  return (
    <Modal label={id} wide onClose={onClose}>
      <Head title={id} sub={`${j.ped}, ${j.cli}. ${j.mat}, ${j.esp}, ${j.dim}, chapa ${j.plate}`} onClose={onClose} />
      <div className="split">
        <Nesting onPiece={(i) => setRef(ref === PIECES[i].g ? null : PIECES[i].g)} tone={(i) => (PIECES[i].g === ref ? 'pick' : null)} />
        <div>
          {REFS.map((_, g) => (
            <div className="ref" key={g}>
              <button type="button" data-tour={`ref:${g}`} aria-pressed={ref === g} onClick={() => setRef(ref === g ? null : g)}><b>{g + 1}</b>&nbsp; {refName(j, g)} <span>{indexes(g).length} ud.</span></button>
            </div>
          ))}
        </div>
      </div>
      <div className="row wrap end">
        <label className="grow wide-label">
          <span className="sub">Aviso{j.avBy ? ', cambiado por el operario' : j.av ? ', de oficina técnica' : ''}</span>
          <input className="input wide" value={aviso} onChange={(e) => setAviso(e.target.value)} placeholder="Sin avisos" />
        </label>
        <button type="button" className="btn solid" data-tour="aviso-save" disabled={aviso.trim() === j.av} onClick={() => send('aviso', { job: id, text: aviso }) && onClose()}>Guardar aviso</button>
      </div>
      {!j.done && (
        <div className="row wrap ruled">
          <div className="grow prio">
            <b data-urgent={j.prio}>{j.prio ? 'Urgente' : 'Prioridad normal'}</b>
            <div className="sub">{j.prio ? (j.prioBy ? `Lo ordena ${j.prioBy}, ${hm(j.prioAt)}` : 'Viene así de oficina técnica') : '¿Hay que adelantarlo? Indica quién lo ordena'}</div>
          </div>
          {j.prio
            ? <button type="button" className="btn ghost" onClick={() => send('priority', { job: id, by: null })}>Quitar urgencia</button>
            : PRIO_BY.map(([label, by]) => <button type="button" key={label} className="btn ghost" data-tour={`prio:${label}`} onClick={() => send('priority', { job: id, by })}>{label}</button>)}
        </div>
      )}
      {s.queue.includes(id) && !inCar && <button type="button" className="linklike start" onClick={() => send('queueRemove', { job: id }) && onClose()}>Quitar de la cola</button>}
    </Modal>
  );
}

export function LossSheet({ state: s, car, onSave, onClose, initial = {} }) {
  const j = s.jobs[s.cars[car].job];
  const [sel, setSel] = useState(initial.sel ?? []);
  const [why, setWhy] = useState(initial.why ?? '');
  const [other, setOther] = useState('');
  const flip = (i) => setSel(sel.includes(i) ? sel.filter((x) => x !== i) : [...sel, i]);
  const label = !sel.length ? 'Marca al menos una pieza' : !why.trim() ? 'Elige el motivo' : `Guardar ${sel.length} ${sel.length === 1 ? 'pieza perdida' : 'piezas perdidas'}`;
  const save = () => onSave(REFS.map((_, g) => ({ ref: refName(j, g), qty: sel.filter((i) => PIECES[i].g === g).length, why: why.trim() })).filter((x) => x.qty));

  return (
    <Modal label="Marca las piezas perdidas" wide onClose={onClose}>
      <Head title="Marca las piezas perdidas" sub={`${j.id}, toca las piezas en el dibujo o usa la lista`} onClose={onClose} />
      <div className="split">
        <Nesting onPiece={flip} tone={(i) => (sel.includes(i) ? 'lost' : null)} />
        <div>
          {REFS.map((_, g) => {
            const all = indexes(g);
            const marked = sel.filter((i) => all.includes(i));
            return (
              <div className="ref" key={g}>
                <span className="grow"><b>{g + 1}</b>&nbsp; {refName(j, g)} <span className="sub">{all.length} ud.</span></span>
                <button type="button" className="step small" aria-label={`Quitar una ${refName(j, g)}`} onClick={() => setSel(sel.filter((i) => i !== marked[marked.length - 1]))}>−</button>
                <b className="count">{marked.length}</b>
                <button type="button" className="step small" aria-label={`Añadir una ${refName(j, g)}`} onClick={() => { const free = all.find((i) => !sel.includes(i)); if (free !== undefined) setSel([...sel, free]); }}>+</button>
              </div>
            );
          })}
        </div>
      </div>
      <div>
        <div className="ask">¿Por qué se han perdido?</div>
        <div className="row wrap">
          {LOSS_CAUSES.map((x) => <button type="button" key={x} className="btn chip" data-tour={`why:${x}`} aria-pressed={why === x} onClick={() => { setOther(''); setWhy(x); }}>{x}</button>)}
          <input className="input grow" value={other} onChange={(e) => { setOther(e.target.value); setWhy(e.target.value); }} aria-label="Otro motivo" placeholder="Otro motivo: escríbelo aquí" />
        </div>
      </div>
      <button type="button" className="btn solid big" data-tour="loss-save" disabled={!sel.length || !why.trim()} onClick={save}>{label}</button>
    </Modal>
  );
}

const Head = ({ title, sub, onClose }) => (
  <div className="modal-head" data-tour="sheet-head">
    <div className="grow"><h2>{title}</h2><div className="sub">{sub}</div></div>
    <button type="button" className="btn ghost" data-tour="sheet-close" onClick={onClose}>Cerrar</button>
  </div>
);
