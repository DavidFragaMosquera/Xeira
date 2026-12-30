import { left, where } from '../domain/queries.js';
import { sortIds } from '../domain/sort.js';
import { CARS, stationName } from '../domain/util.js';
import { Grip, SortMenu, Urgent } from './common.jsx';
import { phaseOf } from './Station.jsx';

export default function Queue({ state: s, send, dnd, onSee, onBring, onAddJob, inJobs }) {
  const { drag, handlers } = dnd;
  const ids = drag?.list === 'q' ? drag.order : s.queue;
  const sort = (by, label) => send('reorder', { list: 'q', by, ids: sortIds(s, s.queue, by), label: `Ordenar cola: ${label.toLowerCase()}` });

  return (
    <section aria-label="Tu cola" data-tour="queue" className="queue scroll" data-drop="q:" data-over={drag?.into != null}>
      <div className="section-head">
        <h2>Tu cola <span>{s.queue.length || ''}</span></h2>
        <SortMenu by={s.by.q} onPick={sort} />
      </div>
      <div className="stack">
        {ids.map((id) => {
          const j = s.jobs[id];
          const pending = left(s, j);
          const ready = where(s, j, 'listo');
          const coming = where(s, j, 'viene');
          const info = pending <= 0 ? 'Todo cargado' : ready ? `Listo en ${stationName(ready)}` : coming ? `Viene a ${stationName(coming)}` : '';
          const cars = CARS.filter((k) => s.cars[k].job === id);
          return (
            <article key={id} aria-label={id} data-drop={`q:${id}`} className="qcard" data-lifted={drag?.id === id}>
              <Grip aria-label={`Mover ${id}: arrastra o usa las flechas`} {...handlers('q', id, s.queue)} />
              <div className="grow">
                <button type="button" className="qmain" onClick={() => onSee(id)}>
                  <b>{id}</b> <strong>{j.val}/{j.total}</strong><br />
                  <span className="sub">{j.ped}, {j.mat}, {j.esp}</span>
                </button>
                {cars.length > 0 && (
                  <div className="qstates">
                    {cars.map((k) => {
                      const [name, tone] = phaseOf(s, k);
                      return <span key={k} className="qstate" data-tone={tone}>Carro {k}, {s.cars[k].st === 'validar' ? 'por validar' : name.toLowerCase()}</span>;
                    })}
                  </div>
                )}
                {(j.prio || j.av) && <div className="note">{j.prio && <Urgent />} {j.av}</div>}
              </div>
              {pending > 0 && !ready && !coming
                ? <button type="button" className="btn ghost bring" data-tour={`bring:${id}`} onClick={() => onBring(id)}>Traer<br />material</button>
                : <div className="qinfo">{info}</div>}
            </article>
          );
        })}
        {!inJobs && <button type="button" className="btn dashed" onClick={onAddJob}>Añadir trabajo</button>}
        {!s.queue.length && inJobs && <div className="sub">Aquí irán los trabajos que mandes a la cola.</div>}
      </div>
    </section>
  );
}
