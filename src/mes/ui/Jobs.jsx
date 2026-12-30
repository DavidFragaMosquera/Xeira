import { useState } from 'react';
import { visibleJobs } from '../domain/queries.js';
import { sortIds } from '../domain/sort.js';
import { mins } from '../domain/util.js';
import { Grip, SortMenu, Urgent } from './common.jsx';

const MATERIALS = ['Todos', 'S275JR', 'S355J2', 'AISI 304'];

export default function Jobs({ state: s, send, dnd, onSee, menu }) {
  const [filter, setFilter] = useState('Todos');
  const [search, setSearch] = useState('');
  const { drag, handlers } = dnd;
  const base = drag?.list === 'j' ? { ...s, order: drag.order } : s;
  const jobs = visibleJobs(base, filter, search);
  const visible = jobs.map((j) => j.id);
  const sort = (by, label) => send('reorder', {
    list: 'j', by, ids: sortIds(s, s.order, by), label: `Ordenar trabajos: ${label.toLowerCase()}`
  });

  return (
    <section aria-label="Trabajos" className="panel jobs-panel">
      <div className="filters" data-tour="jobs">
        {MATERIALS.map((m) => <button type="button" key={m} className="btn chip" aria-pressed={filter === m} onClick={() => setFilter(m)}>{m}</button>)}
        <SortMenu by={s.by.j} onPick={sort} align="left" tour="sort" forced={menu} />
        <input className="input search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Buscar" placeholder="Buscar CNC, pedido o chapa" />
      </div>
      <div className="table-wrap">
        {/* Los «role» conservan la tabla para lectores de pantalla cuando se ve como tarjetas */}
        <table className="table jobs" role="table">
          <thead role="rowgroup">
            <tr role="row">
              {['Mover', 'CNC', 'Pedido', 'Material', 'Ref. chapa', 'Chapas', 'T. estimado', 'Avisos', 'Acciones'].map((x) => (
                <th key={x} role="columnheader" scope="col">{['Mover', 'Acciones'].includes(x) ? <span className="sr-text">{x}</span> : x}</th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {jobs.map((j) => {
              const pending = j.total - j.val;
              return (
                <tr key={j.id} role="row" data-drop={`j:${j.id}`} data-lifted={drag?.id === j.id}>
                  <td role="cell" className="j-grip"><Grip aria-label={`Mover ${j.id}: arrastra o usa las flechas`} {...handlers('j', j.id, visible)} /></td>
                  <th scope="row" role="rowheader" className="j-id"><button type="button" className="linklike" data-tour={`open:${j.id}`} onClick={() => onSee(j.id)}>{j.id}</button></th>
                  <td role="cell" className="nowrap j-ped">{j.ped}</td>
                  <td role="cell" className="nowrap j-mat"><b>{j.mat}, {j.esp}</b><div className="sub">{j.dim}</div></td>
                  <td role="cell" className="nowrap j-plate">{j.plate}</td>
                  <td role="cell" className="j-qty" data-unit={pending === 1 ? 'chapa' : 'chapas'}>{pending}</td>
                  <td role="cell" className="j-time">{mins(j.t * pending * 60000)}<div className="sub nowrap">{pending > 1 ? `${j.t} min/chapa` : ''}</div></td>
                  <td role="cell" className="j-note">{j.prio && <Urgent />} <b>{j.av}</b></td>
                  <td role="cell" className="j-add"><button type="button" className="btn ghost full" aria-label={`Mandar ${j.id} a la cola`} data-tour={`add:${j.id}`} onClick={() => send('queueAdd', { job: j.id })}>A la cola</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!jobs.length && <div className="sub pad">No queda ningún trabajo con ese filtro.</div>}
    </section>
  );
}
