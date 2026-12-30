// El corazón de la aplicación: cada toque es un evento y el estado sale de aplicarlos en orden.
// Cada manejador comprueba primero si el evento tiene sentido; si no, devuelve false y no cambia nada.
import { baseState, GAP_ASK_MS } from './state.js';
import { CARS, fits, other, stationName } from './util.js';
import { left, where } from './queries.js';
import { OPERATOR } from './data.js';

const openSeg = (s, lane) => s.segments.find((g) => g.lane === lane && g.end === null);
function close(s, lane, t, why) {
  const g = openSeg(s, lane);
  if (!g) return null;
  g.end = t;
  if (why) g.why = why;
  return g;
}
function open(s, lane, kind, t, info = {}) {
  s.segments.push({ lane, kind, start: t, end: null, job: null, uid: 0, n: 0, lot: null, why: null, op: OPERATOR, ...info });
}
// Cambia la fase de un carro: cierra el tramo anterior y abre el nuevo
function carPhase(s, k, kind, t, why) {
  close(s, k, t, why);
  const c = s.cars[k];
  if (kind) open(s, k, kind, t, { job: c.job, uid: c.uid, n: c.n, lot: c.lot });
}
function machine(s, kind, t, car) {
  close(s, 'M', t);
  const c = car ? s.cars[car] : {};
  open(s, 'M', kind, t, { job: c.job ?? null, uid: c.uid ?? 0, n: c.n ?? 0, lot: c.lot ?? null });
}
function startCut(s, k, t) {
  s.cars[k].st = 'corte';
  s.machine = { st: 'corte', car: k, since: t, why: null };
  carPhase(s, k, 'corte', t);
  machine(s, 'corte', t, k);
}
const isCutting = (s, k) => s.machine.st === 'corte' && s.machine.car === k;
const isStopped = (s, k) => s.machine.st === 'parada' && s.machine.car === k;
const place = (ids, id, to) => { const out = ids.filter((x) => x !== id); out.splice(to, 0, id); return out; };

const handlers = {
  material(s, e) {
    const j = s.jobs[e.job], i = s.stock.findIndex((p) => p.id === e.pallet);
    const p = s.stock[i];
    if (!j || !p || p.qty <= 0 || !fits(p, j) || s.stations[e.to] !== null) return false;
    if ((p.where === 'STOPA') === (e.to === 'Manual')) return false;
    s.stock.splice(i, 1);
    s.stations[e.to] = { ...p, status: 'viene' };
    open(s, e.to, 'material', e.t, { job: j.id, lot: p.lot });
    return p.where === 'STOPA' ? `Pedir material a ${e.to}` : 'Ir a por material con el toro';
  },
  arrived(s, e) {
    const p = s.stations[e.station];
    if (!p || p.status !== 'viene') return false;
    p.status = 'listo';
    close(s, e.station, e.t);
    return `Material en ${stationName(e.station)}`;
  },
  returnPallet(s, e) {
    const p = s.stations[e.station];
    if (!p || p.status !== 'listo') return false;
    const { status, ...rest } = p;
    s.stock.push(rest);
    s.stations[e.station] = null;
    return `Devolver material de ${stationName(e.station)}`;
  },
  load(s, e) {
    const j = s.jobs[e.job], c = s.cars[e.car];
    if (!j || !c || c.st !== 'libre' || left(s, j) <= 0) return false;
    const station = where(s, j, 'listo');
    if (!station) return false;
    const p = s.stations[station];
    const n = j.total - left(s, j) + 1;
    const uid = (s.loads[j.id] ?? 0) + 1;
    s.loads[j.id] = uid;
    p.qty -= 1;
    s.cars[e.car] = { st: 'carga', job: j.id, lot: p.lot, n, uid };
    if (p.qty <= 0) s.stations[station] = null;
    carPhase(s, e.car, 'carga', e.t);
    return `Empezar carga de ${j.id}, carro ${e.car}`;
  },
  loaded(s, e) {
    if (s.cars[e.car]?.st !== 'carga') return false;
    s.cars[e.car].st = 'esperac';
    carPhase(s, e.car, 'esperac', e.t);
    return `Carga terminada, carro ${e.car}`;
  },
  cutStart(s, e) {
    const c = s.cars[e.car];
    if (!c || !['carga', 'esperac'].includes(c.st) || s.machine.st !== 'vacia') return false;
    const gap = s.machine.since === null ? 0 : e.t - s.machine.since;
    if (gap >= GAP_ASK_MS) s.ask = { ms: gap, at: s.segments.indexOf(openSeg(s, 'M')) };
    startCut(s, e.car, e.t);
    return `Empezar corte, carro ${e.car}`;
  },
  stop(s, e) {
    if (!isCutting(s, e.car)) return false;
    s.machine = { st: 'parada', car: e.car, since: e.t, why: null };
    carPhase(s, e.car, 'parada', e.t);
    machine(s, 'parada', e.t, e.car);
    return `Parar, carro ${e.car}`;
  },
  resume(s, e) {
    const why = e.cause?.trim();
    if (!isStopped(s, e.car) || !why) return false;
    openSeg(s, 'M').why = why;
    openSeg(s, e.car).why = why;
    startCut(s, e.car, e.t);
    return `Seguir cortando, carro ${e.car}`;
  },
  // Sirve para «Corte terminado» y para «Sacar carro» tras una parada
  cutEnd(s, e) {
    const k = e.car, stopped = isStopped(s, k), why = e.cause?.trim();
    if (!(isCutting(s, k) || (stopped && why))) return false;
    if (stopped) openSeg(s, 'M').why = why;
    s.cars[k].st = 'esperad';
    carPhase(s, k, null, e.t, stopped ? why : null);
    carPhase(s, k, 'esperad', e.t);
    const o = other(k), next = s.cars[o];
    if (next.st === 'carga' || next.st === 'esperac') {
      // Sin «Carga terminada» no se sabe cuánto fue carga y cuánto espera: se marca aparte
      if (next.st === 'carga') openSeg(s, o).kind = 'cargaesp';
      startCut(s, o, e.t);
    } else {
      s.machine = { st: 'vacia', car: null, since: e.t, why: null };
      machine(s, 'vacia', e.t, null);
    }
    return stopped ? `Sacar carro ${k}` : `Corte terminado, carro ${k}`;
  },
  unloadStart(s, e) {
    if (s.cars[e.car]?.st !== 'esperad') return false;
    s.cars[e.car].st = 'descarga';
    carPhase(s, e.car, 'descarga', e.t);
    return `Empezar descarga, carro ${e.car}`;
  },
  // Aquí acaba el tiempo de descarga. Validar es su consecuencia y no cuenta como fase.
  unloadEnd(s, e) {
    if (s.cars[e.car]?.st !== 'descarga') return false;
    s.cars[e.car].st = 'validar';
    carPhase(s, e.car, null, e.t);
    return `Descarga terminada, carro ${e.car}`;
  },
  validate(s, e) {
    const c = s.cars[e.car];
    if (c?.st !== 'validar') return false;
    const j = s.jobs[c.job];
    const ok = Math.max(0, Math.min(j.total - j.val, e.ok));
    j.val += ok;
    (e.lost ?? []).forEach((x) => s.losses.push({ ...x, job: j.id, uid: c.uid, n: c.n, lot: c.lot, t: e.t, op: OPERATOR }));
    if (j.val >= j.total) {
      j.done = true;
      s.queue = s.queue.filter((id) => id !== j.id);
    }
    s.cars[e.car] = { st: 'libre' };
    return `Validar ${j.id}, carro ${e.car}`;
  },
  queueAdd(s, e) {
    const j = s.jobs[e.job];
    if (!j || j.done || s.queue.includes(j.id)) return false;
    const to = e.index ?? (j.prio ? 0 : s.queue.length);
    s.queue = place(s.queue, j.id, to);
    if (e.index !== undefined) s.by.q = 'man';
    return `${j.id} a la cola`;
  },
  queueRemove(s, e) {
    if (!s.queue.includes(e.job) || CARS.some((k) => s.cars[k].job === e.job)) return false;
    s.queue = s.queue.filter((id) => id !== e.job);
    return `Quitar ${e.job} de la cola`;
  },
  // Nuevo orden de una lista (a mano o con «Ordenar»). Solo se aceptan permutaciones.
  reorder(s, e) {
    const now = e.list === 'q' ? s.queue : s.order;
    if (e.ids.length !== now.length || new Set(e.ids).size !== now.length || !e.ids.every((id) => now.includes(id))) return false;
    if (e.list === 'q') s.queue = [...e.ids]; else s.order = [...e.ids];
    s.by[e.list] = e.by;
    return e.label ?? 'Cambiar el orden';
  },
  aviso(s, e) {
    const j = s.jobs[e.job];
    if (!j || j.av === e.text.trim()) return false;
    j.av = e.text.trim();
    j.avBy = true;
    return `Aviso de ${j.id}`;
  },
  priority(s, e) {
    const j = s.jobs[e.job];
    if (!j || j.done) return false;
    j.prio = !!e.by;
    j.prioBy = e.by ?? null;
    j.prioAt = e.by ? e.t : null;
    if (!e.by) return `Quitar urgencia a ${j.id}`;
    if (s.queue.includes(j.id)) s.queue = place(s.queue, j.id, 0);
    s.order = place(s.order, j.id, 0);
    return `${j.id} urgente, lo ordena ${e.by}`;
  },
  gapReason(s, e) {
    if (!s.ask) return false;
    if (e.reason) s.segments[s.ask.at].why = e.reason;
    s.ask = null;
    return e.reason ? `Máquina vacía: ${e.reason.toLowerCase()}` : 'Máquina vacía: sin motivo';
  },
  // Fin de turno: se congelan los tramos abiertos para que la noche no cuente
  shiftEnd(s, e) {
    if (!s.shiftOpen) return false;
    s.paused = s.segments.filter((g) => g.end === null).map((g) => { g.end = e.t; return { ...g }; });
    s.shiftOpen = false;
    return 'Cerrar turno';
  },
  shiftStart(s, e) {
    if (s.shiftOpen) return false;
    s.paused.forEach((g) => s.segments.push({ ...g, start: e.t, end: null }));
    s.paused = [];
    if (s.machine.since !== null) s.machine.since = e.t;
    s.ask = null;
    s.shiftOpen = true;
    return 'Empezar turno';
  }
};

// Eventos cuya hora se puede corregir con «Fue antes»
export const TIMED = ['material', 'arrived', 'load', 'loaded', 'cutStart', 'stop', 'resume', 'cutEnd', 'unloadStart', 'unloadEnd'];

// Modifica el estado recibido. Devuelve true si el evento se ha aplicado.
export function apply(s, e) {
  if (!s.shiftOpen && e.type !== 'shiftStart') return false;
  const text = handlers[e.type]?.(s, e);
  if (!text) return false;
  s.last = { text, t: e.t, type: e.type };
  return true;
}

export function build(mode, events) {
  const s = baseState(mode);
  events.forEach((e) => apply(s, e));
  return s;
}
