import test from 'node:test';
import assert from 'node:assert/strict';
import { apply, build } from '../src/mes/domain/reducer.js';
import { sampleEvents } from '../src/mes/domain/seed.js';
import { baseState } from '../src/mes/domain/state.js';
import { left, loadOptions, urgentWithoutMaterial, where } from '../src/mes/domain/queries.js';
import { sortIds } from '../src/mes/domain/sort.js';
import { clockTime, lastHour, timeTree } from '../src/mes/domain/times.js';
import { toCsv } from '../src/mes/domain/csv.js';

import { cycleMinutes, laserMinutes, planMinutes, STEPS } from '../src/mes/tour/steps.js';
import { CUT, sum, TOTAL } from '../src/mes/tour/cycle.js';
import { LESSONS } from '../src/mes/tour/lessons.js';

const NOW = new Date(2026, 11, 26, 10, 42).getTime();
const min = (n) => n * 60000;

function day() {
  const s = baseState('vacia');
  let t = NOW;
  const tap = (type, data = {}, after = 1) => { t += min(after); return apply(s, { type, t, ...data }); };
  return { s, tap, now: () => t };
}
// Deja material de un trabajo listo para cargar
function ready(d, job, pallet, to) {
  d.tap('queueAdd', { job });
  assert.ok(d.tap('material', { job, pallet, to }));
  assert.ok(d.tap('arrived', { station: to }));
}

test('el turno de ejemplo se aplica entero', () => {
  const s = baseState('ejemplo');
  const bad = sampleEvents(NOW).filter((e) => !apply(s, e));
  assert.deepEqual(bad, []);
  assert.equal(s.cars.A.st, 'corte');
  assert.equal(s.cars.B.st, 'descarga');
  assert.equal(s.jobs.CNC_00270.done, true);
  assert.equal(s.jobs.CNC_00275.val, 1);
  assert.equal(s.stations['EST-01'].qty, 14);
  assert.equal(s.stations.Manual, null);
});

test('el mismo CNC puede estar en los dos carros y las chapas se cuentan', () => {
  const d = day();
  ready(d, 'CNC_00275', 'P5', 'EST-01');
  assert.ok(d.tap('load', { car: 'A', job: 'CNC_00275' }));
  assert.ok(d.tap('load', { car: 'B', job: 'CNC_00275' }));
  assert.equal(d.s.cars.B.n, 2);
  assert.equal(left(d.s, d.s.jobs.CNC_00275), 8);
  d.tap('cutStart', { car: 'A' }, 5);
  assert.equal(d.tap('cutStart', { car: 'B' }), false, 'la máquina ya está cortando');
  d.tap('cutEnd', { car: 'A' }, 10);
  assert.equal(d.s.cars.B.st, 'corte', 'el otro carro entra solo');
  d.tap('unloadStart', { car: 'A' });
  d.tap('unloadEnd', { car: 'A' }, 6);
  d.tap('validate', { car: 'A', ok: 1 });
  assert.equal(d.s.jobs.CNC_00275.val, 1);
  assert.ok(d.s.queue.includes('CNC_00275'), 'el CNC sigue en cola: quedan chapas');
});

test('el CNC solo sale de la cola cuando están todas las chapas', () => {
  const d = day();
  ready(d, 'CNC_00283', 'P1', 'EST-01');
  for (let i = 0; i < 2; i++) {
    d.tap('load', { car: 'A', job: 'CNC_00283' });
    d.tap('cutStart', { car: 'A' }); d.tap('cutEnd', { car: 'A' }); d.tap('unloadStart', { car: 'A' }); d.tap('unloadEnd', { car: 'A' });
    d.tap('validate', { car: 'A', ok: 1 });
  }
  assert.equal(d.s.jobs.CNC_00283.done, true);
  assert.deepEqual(d.s.queue, []);
});

test('una parada necesita causa y queda registrada', () => {
  const d = day();
  ready(d, 'CNC_00275', 'P5', 'EST-01');
  d.tap('load', { car: 'A', job: 'CNC_00275' });
  d.tap('cutStart', { car: 'A' });
  d.tap('stop', { car: 'A' });
  assert.equal(d.tap('cutEnd', { car: 'A' }), false);
  assert.equal(d.tap('resume', { car: 'A', cause: '   ' }), false);
  assert.ok(d.tap('resume', { car: 'A', cause: 'Boquilla dañada' }, 4));
  const stop = d.s.segments.find((g) => g.lane === 'A' && g.kind === 'parada');
  assert.equal(stop.why, 'Boquilla dañada');
});

test('sin «Carga terminada», la carga se marca como aproximada', () => {
  const d = day();
  ready(d, 'CNC_00275', 'P5', 'EST-01');
  d.tap('load', { car: 'A', job: 'CNC_00275' }); d.tap('cutStart', { car: 'A' });
  d.tap('load', { car: 'B', job: 'CNC_00275' });
  d.tap('cutEnd', { car: 'A' }, 8);
  assert.equal(d.s.segments.find((g) => g.lane === 'B').kind, 'cargaesp');
});

test('la máquina vacía 10 minutos o más pide motivo', () => {
  const d = day();
  ready(d, 'CNC_00275', 'P5', 'EST-01');
  d.tap('load', { car: 'A', job: 'CNC_00275' }); d.tap('cutStart', { car: 'A' }); d.tap('cutEnd', { car: 'A' });
  d.tap('load', { car: 'B', job: 'CNC_00275' });
  d.tap('cutStart', { car: 'B' }, 12);
  assert.ok(d.s.ask);
  d.tap('gapReason', { reason: 'Descanso' });
  assert.equal(d.s.segments.find((g) => g.lane === 'M' && g.kind === 'vacia').why, 'Descanso');
});

test('la noche no cuenta: cerrar y empezar turno congela los tiempos', () => {
  const d = day();
  ready(d, 'CNC_00275', 'P5', 'EST-01');
  d.tap('load', { car: 'A', job: 'CNC_00275' });
  d.tap('shiftEnd', {}, 5);
  assert.equal(d.tap('cutStart', { car: 'A' }), false, 'con el turno cerrado no se toca nada');
  d.tap('shiftStart', {}, 600);
  d.tap('loaded', { car: 'A' }, 2);
  const carga = d.s.segments.filter((g) => g.kind === 'carga');
  assert.equal(carga.reduce((a, g) => a + g.end - g.start, 0), min(7));
});

test('urgente: sube en la cola, se ofrece para cargar y avisa si no tiene material', () => {
  const d = day();
  ['CNC_00275', 'CNC_00280', 'CNC_00277', 'CNC_00285', 'CNC_00281'].forEach((job) => d.tap('queueAdd', { job, index: d.s.queue.length }));
  assert.deepEqual(urgentWithoutMaterial(d.s).map((j) => j.id), ['CNC_00281']);
  d.tap('material', { job: 'CNC_00275', pallet: 'P5', to: 'EST-01' }); d.tap('arrived', { station: 'EST-01' });
  d.tap('priority', { job: 'CNC_00285', by: 'el jefe de taller' });
  assert.equal(d.s.queue[0], 'CNC_00285');
  // El operario tiene la última palabra: puede volver a bajarlo y aun así se sigue ofreciendo
  d.tap('reorder', { list: 'q', by: 'man', ids: ['CNC_00275', 'CNC_00280', 'CNC_00277', 'CNC_00281', 'CNC_00285'] });
  const options = loadOptions(d.s).map((o) => o.job.id);
  assert.deepEqual(options, ['CNC_00275', 'CNC_00280', 'CNC_00277', 'CNC_00285']);
});

test('el material correcto va al puesto correcto', () => {
  const d = day();
  assert.equal(d.tap('material', { job: 'CNC_00276', pallet: 'P4', to: 'EST-01' }), false, 'fuera del STOPA es carga manual');
  assert.equal(d.tap('material', { job: 'CNC_00276', pallet: 'P1', to: 'EST-01' }), false, 'material equivocado');
  assert.ok(d.tap('material', { job: 'CNC_00276', pallet: 'P4', to: 'Manual' }));
  assert.equal(where(d.s, d.s.jobs.CNC_00276, 'viene'), 'Manual');
});

test('ordenar pone primero lo urgente y no pierde trabajos', () => {
  const s = baseState('vacia');
  const out = sortIds(s, s.order, 'rec');
  assert.equal(out.length, s.order.length);
  assert.ok(s.jobs[out[0]].prio && s.jobs[out[1]].prio);
  assert.equal(apply(s, { type: 'reorder', t: NOW, list: 'j', by: 'man', ids: out.slice(1) }), false);
});

test('el tiempo total es de reloj: los solapes cuentan una vez', () => {
  assert.equal(clockTime([{ start: 0, end: 10 }, { start: 5, end: 12 }, { start: 20, end: null }], 25), 17);
});

test('tiempos por pedido y última hora del turno de ejemplo', () => {
  const s = build('ejemplo', sampleEvents(NOW));
  const tree = timeTree(s, NOW);
  assert.deepEqual(tree.map((p) => p.ped), ['PED-1001', 'PED-0998']);
  const c = tree[0].cncs[0];
  assert.equal(c.chapas.length, 3);
  assert.equal(c.total, min(75)); // de 9:24 a 10:42, menos 3 min sin ninguna fase abierta
  const hour = lastHour(s, NOW);
  assert.equal(hour.cutPct, 82); // 49 de los últimos 60 min
  assert.equal(Math.round(hour.emptyMs / 60000), 11);
});

test('las piezas perdidas quedan anotadas y salen en el CSV', () => {
  const s = build('ejemplo', sampleEvents(NOW));
  apply(s, { type: 'unloadEnd', t: NOW, car: 'B' });
  apply(s, { type: 'validate', t: NOW, car: 'B', ok: 1, lost: [{ ref: '1001-01 Escuadra', qty: 2, why: '=rara; con "comillas"' }] });
  const csv = toCsv(s, NOW);
  assert.ok(csv.startsWith('\uFEFFTipo;Fecha'));
  assert.ok(csv.includes('Pieza perdida;26/12/2026;10:42'));
  assert.ok(csv.includes('"\'=rara; con ""comillas"""'));
  assert.equal(timeTree(s, NOW)[0].cncs[0].perdidas, 2);
});

test('el guion del tutorial se puede recorrer entero con la lógica real', () => {
  const s = build('vacia', []);
  assert.deepEqual(s.queue, [], 'la práctica empieza planificando');
  const queued = ['CNC_00281', 'CNC_00275'];
  const payload = {
    reorder: { list: 'j', by: 'rec', ids: sortIds(s, s.order, 'rec') },
    material: { job: 'CNC_00281', pallet: 'P1', to: 'EST-01' }, arrived: { station: 'EST-01' },
    load: { car: 'A', job: 'CNC_00281' }, cutStart: { car: 'A' }, stop: { car: 'A' }, resume: { car: 'A', cause: 'Máquina' },
    cutEnd: { car: 'A' }, unloadStart: { car: 'A' }, unloadEnd: { car: 'A' }, validate: { car: 'A', ok: 1 }
  };
  let t = NOW;
  STEPS.filter((x) => x.event).forEach((step) => {
    t += (step.minutes ?? 0) * 60000;
    const data = step.event === 'queueAdd' ? { job: queued.shift() } : payload[step.event];
    assert.ok(apply(s, { type: step.event, t, ...data }), step.id);
  });
  assert.equal(s.jobs.CNC_00281.val, 1);
  const cnc = timeTree(s, t)[0].cncs[0];
  assert.deepEqual([cnc.material, cnc.carga, cnc.corte, cnc.parada, cnc.espera, cnc.descarga].map((x) => x / 60000), [4, 3, 13, 2, 1, 8]);
  assert.deepEqual(cnc.motivos, ['Máquina']);
  // La portada cuenta esta misma chapa
  assert.deepEqual(['material', 'carga', 'corte', 'parada', 'espera', 'descarga'].map((id) => sum(id) * 60000), [cnc.material, cnc.carga, cnc.corte, cnc.parada, cnc.espera, cnc.descarga]);
  assert.equal(cnc.total / 60000, TOTAL);
  // y el marcador de la guía llega a los mismos minutos
  assert.deepEqual([cycleMinutes(STEPS.length - 1), laserMinutes(STEPS.length - 1), planMinutes(STEPS.length - 1)], [TOTAL, CUT, 3]);
  assert.equal(STEPS[STEPS.length - 1].title, `${TOTAL} minutos, y el láser solo cortó ${CUT}`);
});

test('la planificación sale en el CSV y no suma al ciclo', () => {
  const s = baseState('vacia');
  const csv = toCsv(s, NOW, [{ start: NOW, end: NOW + min(3) }]);
  assert.ok(csv.includes('Planificación;26/12/2026;10:42;10:45;3,0;'));
  assert.deepEqual(timeTree(s, NOW), []);
});

test('cada tema de «Seguir aprendiendo» arranca con su preparación completa', () => {
  LESSONS.forEach((lesson) => {
    const s = baseState('vacia');
    lesson.setup.forEach((e, n) => assert.ok(apply(s, { ...e, t: NOW + min(n) }), `${lesson.id}: ${e.type}`));
  });
});
