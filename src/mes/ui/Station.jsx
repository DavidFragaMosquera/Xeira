import { useState } from 'react';
import { loadOptions, urgentWithoutMaterial } from '../domain/queries.js';
import { STOP_CAUSES } from '../domain/data.js';
import { CARS, STATIONS, other, stationName } from '../domain/util.js';
import { Urgent } from './common.jsx';
import Nesting from './Nesting.jsx';

export default function Station({ state: s, send, onSee, onMarkLost, drafts, setDraft }) {
  return (
    <>
      <section aria-label="Material" className="stations">
        {STATIONS.map((name) => <Place key={name} state={s} send={send} name={name} />)}
      </section>
      <div className="cars">
        {CARS.map((k) => <Car key={k} k={k} state={s} send={send} onSee={onSee} onMarkLost={onMarkLost} draft={drafts[k]} setDraft={(d) => setDraft(k, d)} />)}
      </div>
    </>
  );
}

function Place({ state: s, send, name }) {
  const p = s.stations[name];
  const title = name === 'Manual' ? 'Carga manual' : name;
  return (
    <div className="place" data-status={p?.status ?? 'libre'}>
      <div className="grow">
        <div className="sub">{!p ? title : p.status === 'viene' ? `${title}, en camino` : `${title}, lote ${p.lot}`}</div>
        <b>{p ? `${p.mat}, ${p.esp}` : 'Libre'}</b>
      </div>
      {p?.status === 'listo' && <button type="button" className="btn quiet" onClick={() => send('returnPallet', { station: name })}>Devolver</button>}
      {p?.status === 'viene' && <button type="button" className="btn solid" data-tour={`arrived:${name}`} onClick={() => send('arrived', { station: name })}>Ha llegado</button>}
    </div>
  );
}

// Fase visible de un carro y color que le toca
export function phaseOf(s, k) {
  const c = s.cars[k];
  if (c.st === 'libre') return ['Libre', 'rest'];
  if (c.st === 'corte') return s.machine.st === 'parada' && s.machine.car === k ? ['Parado', 'stop'] : ['Cortando', 'cut'];
  return { carga: ['Cargando', 'load'], esperac: ['Listo para cortar', 'load'], esperad: ['Por descargar', 'unload'], descarga: ['Descargando', 'unload'], validar: ['Confirma', 'unload'] }[c.st];
}

function Car({ k, state: s, send, onSee, onMarkLost, draft, setDraft }) {
  const c = s.cars[k];
  const j = c.job ? s.jobs[c.job] : null;
  const [phase, tone] = phaseOf(s, k);
  const stopped = tone === 'stop';
  const empty = s.machine.st === 'vacia';
  const o = other(k);

  return (
    <section aria-label={`Carro ${k}`} className="car" data-tone={tone}>
      <div className="car-head">
        <div className="car-mark" aria-hidden="true">{k}</div>
        <h2>{phase}</h2>
        {j && <div className="sheet-no">Chapa {c.n} de {j.total}</div>}
      </div>

      {!j && <Free k={k} state={s} send={send} onSee={onSee} />}

      {j && (
        <>
          <div>
            <div className="cnc">{j.id} {j.prio && <Urgent />}</div>
            <div className="sub">{j.ped}, {j.mat}, {j.esp}, lote {c.lot}</div>
            {j.av && <div className="car-note">{j.av}</div>}
          </div>

          {!stopped && c.st !== 'validar' && (
            <button type="button" className="nest-thumb" data-tour={`nest:${k}`} aria-label="Ampliar nesting y piezas" onClick={() => onSee(j.id)}>
              <Nesting />
              <span>Ampliar</span>
            </button>
          )}

          {stopped && <Stopped k={k} draft={draft} setDraft={setDraft} />}
          {c.st === 'validar' && <Confirm k={k} state={s} send={send} draft={draft} setDraft={setDraft} onMarkLost={onMarkLost} />}

          <div className="actions">
            {c.st === 'carga' && !empty && <Big onClick={() => send('loaded', { car: k })}>Carga terminada</Big>}
            {(c.st === 'carga' || c.st === 'esperac') && empty && <Big tour={`cutStart:${k}`} onClick={() => send('cutStart', { car: k })}>Empezar corte</Big>}
            {c.st === 'esperac' && !empty && <div className="hint">Entra cuando termine {o}.</div>}
            {c.st === 'corte' && !stopped && (
              <>
                <button type="button" className="btn ghost tall" data-tour={`stop:${k}`} onClick={() => send('stop', { car: k })}>Parar</button>
                <Big tour={`cutEnd:${k}`} onClick={() => send('cutEnd', { car: k })}>{['carga', 'esperac'].includes(s.cars[o].st) ? `Corte terminado, entra ${o}` : 'Corte terminado'}</Big>
              </>
            )}
            {stopped && (draft.cause?.trim()
              ? (
                <>
                  <button type="button" className="btn ghost tall" onClick={() => send('cutEnd', { car: k, cause: draft.cause }) && setDraft({})}>Sacar carro</button>
                  <Big tour={`resume:${k}`} onClick={() => send('resume', { car: k, cause: draft.cause }) && setDraft({})}>Seguir cortando</Big>
                </>
              )
              : <div className="hint">Elige la causa para seguir.</div>)}
            {c.st === 'esperad' && <Big tour={`unloadStart:${k}`} onClick={() => send('unloadStart', { car: k })}>Empezar descarga</Big>}
            {c.st === 'descarga' && <Big tour={`unloadEnd:${k}`} onClick={() => send('unloadEnd', { car: k })}>Descarga terminada</Big>}
            {c.st === 'validar' && <Big tour={`validate:${k}`} onClick={() => send('validate', { car: k, ok: draft.ok ?? 1, lost: draft.lost ?? [] }) && setDraft({})}>Validar</Big>}
          </div>
        </>
      )}
    </section>
  );
}

const Big = ({ onClick, tour, children }) => <button type="button" className="btn solid big" data-tour={tour} onClick={onClick}>{children}</button>;

// Carro libre: «¿Qué cargas?», con los urgentes bien señalados
function Free({ k, state: s, send, onSee }) {
  const options = loadOptions(s);
  const missing = urgentWithoutMaterial(s);
  const ask = options.length ? '¿Qué cargas?' : s.queue.length ? 'Trae material para un CNC de tu cola.' : 'Añade un trabajo a tu cola.';
  return (
    <div className="free">
      <div className="ask">{ask}</div>
      {options.map(({ job: j, station }) => (
        <button type="button" key={j.id} className="option" data-urgent={j.prio} data-tour={`load:${k}:${j.id}`} onClick={() => send('load', { car: k, job: j.id })}>
          <span className="option-title"><b>Cargar {j.id}</b>{j.prio && <Urgent />}</span>
          <span className="sub">{j.ped}. {j.mat}, {j.esp}, desde {stationName(station)}</span>
          {j.prio && j.av && <span className="option-note">{j.av}</span>}
        </button>
      ))}
      {missing.map((j) => (
        <button type="button" key={j.id} className="missing" onClick={() => onSee(j.id)}>
          <Urgent /> <b>{j.id}</b> no tiene material en estación.
        </button>
      ))}
    </div>
  );
}

function Stopped({ k, draft, setDraft }) {
  const [text, setText] = useState(STOP_CAUSES.includes(draft.cause) ? '' : draft.cause ?? '');
  return (
    <div className="grow">
      <div className="ask">¿Por qué se ha parado?</div>
      <div className="causes">
        {STOP_CAUSES.map((label) => (
          <button type="button" key={label} className="btn chip" data-tour={`cause:${k}:${label}`} aria-pressed={draft.cause === label} onClick={() => { setText(''); setDraft({ cause: label }); }}>{label}</button>
        ))}
      </div>
      <input className="input wide" value={text} onChange={(e) => { setText(e.target.value); setDraft({ cause: e.target.value }); }} aria-label={`Otro motivo, carro ${k}`} placeholder="Otro motivo: escríbelo aquí" />
    </div>
  );
}

function Confirm({ k, state: s, draft, setDraft, onMarkLost }) {
  const j = s.jobs[s.cars[k].job];
  const max = j.total - j.val;
  const ok = draft.ok ?? Math.min(1, max);
  const lost = draft.lost ?? [];
  const bad = lost.reduce((a, x) => a + x.qty, 0);
  const total = j.val + ok;
  return (
    <div className="confirm">
      <div className="row">
        <span className="grow ask">Chapas cortadas</span>
        <button type="button" className="step" aria-label="Quitar una chapa" onClick={() => setDraft({ ...draft, ok: Math.max(0, ok - 1) })}>−</button>
        <b className="count">{ok}</b>
        <button type="button" className="step" aria-label="Añadir una chapa" onClick={() => setDraft({ ...draft, ok: Math.min(max, ok + 1) })}>+</button>
      </div>
      <div className="row ruled">
        <span className="grow ask">{bad ? `Piezas perdidas: ${bad}` : 'Sin piezas perdidas'}</span>
        <button type="button" className="btn ghost" data-tour={`lose:${k}`} onClick={() => onMarkLost(k)}>Marcar perdidas</button>
      </div>
      {lost.map((x, i) => (
        <div className="row" key={`${x.ref}-${i}`}>
          <span className="grow"><b>{x.qty} de {x.ref}</b>, {x.why}</span>
          <button type="button" className="linklike" onClick={() => setDraft({ ...draft, lost: lost.filter((_, n) => n !== i) })}>Quitar</button>
        </div>
      ))}
      <b>{total >= j.total ? 'CNC terminado.' : `Quedan ${j.total - total} de ${j.total}.`}</b>
    </div>
  );
}
