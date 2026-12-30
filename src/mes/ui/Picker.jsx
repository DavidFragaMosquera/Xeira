// Elegir palé (y con él, el lote) para un trabajo
import { fits } from '../domain/util.js';
import { Modal, Urgent } from './common.jsx';

export default function Picker({ state: s, send, id, onClose, onDone }) {
  const j = s.jobs[id];
  const pallets = s.stock.filter((p) => p.qty > 0 && fits(p, j));
  const freeStation = ['EST-01', 'EST-02'].find((x) => s.stations[x] === null);
  return (
    <Modal label="Elegir material" onClose={onClose}>
      <h2>{pallets.length > 1 ? 'Elige el lote' : 'Traer material'}</h2>
      <div>{id} {j.prio && <Urgent />} necesita <b>{j.mat}, {j.esp}, {j.dim}</b></div>
      {pallets.map((p, index) => {
        const manual = p.where !== 'STOPA';
        const to = manual ? (s.stations.Manual === null ? 'Manual' : null) : freeStation;
        return (
          <div className="pallet" key={p.id}>
            <div className="grow"><b>Lote {p.lot}</b><div className="sub">{p.qty} chapas, {manual ? 'fuera del STOPA' : 'en STOPA'}</div></div>
            {to
              ? <button type="button" className="btn solid" data-tour={index === 0 ? 'pick' : undefined} onClick={() => send('material', { job: id, pallet: p.id, to }) && onDone()}>{manual ? 'Ir con el toro' : `Traer a ${to}`}</button>
              : <div className="warn">{manual ? 'La carga manual está ocupada.' : 'Las dos estaciones están ocupadas. Devuelve un palé.'}</div>}
          </div>
        );
      })}
      {!pallets.length && <div className="pad">No queda ese material. Avisa a oficina o elige otro CNC.</div>}
      <button type="button" className="btn ghost start" onClick={onClose}>Volver</button>
    </Modal>
  );
}
