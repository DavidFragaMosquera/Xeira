import { useState } from 'react';
import { lastHour, show, timeTree } from '../domain/times.js';
import { toCsv } from '../domain/csv.js';
import { day, hm, mins } from '../domain/util.js';

const KINDS = { corte: 'Corte', vacia: 'Vacía', parada: 'Parada' };

export default function Times({ state: s, now, planMs, plans, mode, speed, setSpeed }) {
  const tree = timeTree(s, now);
  const [open, setOpen] = useState(null);
  // Al entrar, los pedidos salen desplegados
  const expanded = open ?? new Set(tree.map((p) => p.ped));
  const toggle = (key) => { const next = new Set(expanded); next.has(key) ? next.delete(key) : next.add(key); setOpen(next); };
  const hour = lastHour(s, now);

  const download = () => {
    const url = URL.createObjectURL(new Blob([toCsv(s, now, plans)], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `tiempos ${day(now).replaceAll('/', '-')}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section aria-label="Tiempos" className="panel">
      <div className="row wrap">
        <p className="grow lead">Última hora: la máquina ha cortado el <b>{hour.cutPct} %</b> y ha estado vacía <b>{Math.round(hour.emptyMs / 60000)} min</b>.</p>
        {mode === 'ejemplo' && <button type="button" className="linklike" aria-pressed={speed > 1} onClick={() => setSpeed(speed > 1 ? 1 : 30)}>{speed > 1 ? 'Demo: volver a tiempo real' : 'Demo: acelerar ×30'}</button>}
        <button type="button" className="btn ghost" onClick={download}>Exportar CSV</button>
      </div>
      {planMs > 0 && <p className="plan-time">Planificación: <b>{mins(planMs)}</b>, apuntada aparte del tiempo de ciclo.</p>}
      <div className="timeline" role="img" aria-label="Máquina en la última hora">
        {hour.parts.map((p, i) => <div key={i} data-kind={p.kind} title={`${KINDS[p.kind]} ${p.job ?? ''}, ${mins(p.ms)}`} style={{ left: `${p.left}%`, width: `${p.width}%` }} />)}
      </div>
      <div className="table-wrap" data-tour="times">
        <table className="table times">
          <thead><tr><th>Pedido y CNC</th><th>Traer material</th><th>Carga</th><th>Esperas</th><th>Corte</th><th>Paradas</th><th>Descarga</th><th>Total ciclo</th></tr></thead>
          <tbody>
            {tree.flatMap((p) => {
              const rows = [<Row key={p.ped} level={0} data={p} name={p.ped} sub={p.hechos === p.cuantos ? `${p.cuantos} CNC, terminado` : `${p.hechos} de ${p.cuantos} CNC terminados`} on={expanded.has(p.ped)} onToggle={() => toggle(p.ped)} />];
              if (!expanded.has(p.ped)) return rows;
              p.cncs.forEach((c) => {
                const lost = c.perdidas ? `, ${c.perdidas} ${c.perdidas === 1 ? 'perdida' : 'perdidas'}` : '';
                rows.push(<Row key={c.id} level={1} data={c} name={c.id} sub={(c.job.done ? 'terminado' : `${c.job.val} de ${c.job.total} chapas`) + lost} on={expanded.has(c.id)} onToggle={() => toggle(c.id)} />);
                if (expanded.has(c.id)) c.chapas.forEach((h) => rows.push(<Row key={`${c.id}-${h.uid}`} level={2} data={h} name={`Chapa ${h.n}`} sub={`Carro ${h.car}, ${day(h.start) === day(now) ? '' : `${day(h.start)} `}${hm(h.start)}`} />));
              });
              return rows;
            })}
          </tbody>
        </table>
      </div>
      {!tree.length && <div className="sub pad">Aún no hay tiempos. Aparecen al traer material o empezar una carga.</div>}
      <p className="sub">El total es el tiempo de reloj del ciclo. Puede ser menor que la suma de fases, porque dos chapas avanzan a la vez. ≈ incluye espera.</p>
    </section>
  );
}

function Row({ level, data: d, name, sub, on, onToggle }) {
  const title = <><span className="name">{onToggle ? (on ? '− ' : '+ ') : ''}{name}</span><br /><span className="sub">{sub}</span></>;
  return (
    <tr data-level={level}>
      <th scope="row">{onToggle ? <button type="button" aria-expanded={on} onClick={onToggle}>{title}</button> : <div>{title}</div>}</th>
      <td>{show(d.material)}</td>
      <td>{d.cargaAprox ? '≈ ' : ''}{show(d.carga)}</td>
      <td>{show(d.espera)}</td>
      <td>{show(d.corte)}<div className="sub">{d.corte ? `estimado ${mins(d.estimado)}` : ''}</div></td>
      <td>{show(d.parada)}<div className="sub">{d.motivos.join(', ')}</div></td>
      <td>{show(d.descarga)}</td>
      <td className="total">{mins(d.total)}</td>
    </tr>
  );
}
