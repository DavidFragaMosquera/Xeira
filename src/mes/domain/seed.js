// Turno de ejemplo: una mañana de trabajo que termina «ahora mismo».
// Las horas son minutos respecto a las 10:42 de la historia.
const NOW = 10 * 60 + 42;

export function sampleEvents(now) {
  const events = [];
  const ev = (h, m, type, data = {}) => events.push({ type, t: now - (NOW - (h * 60 + m)) * 60000, ...data });

  ev(7, 0, 'queueAdd', { job: 'CNC_00270' });
  ev(7, 0, 'queueAdd', { job: 'CNC_00271' });
  ev(7, 0, 'queueAdd', { job: 'CNC_00275' });
  ev(7, 6, 'material', { job: 'CNC_00270', pallet: 'S1', to: 'Manual' });
  ev(7, 24, 'arrived', { station: 'Manual' });
  ev(7, 24, 'load', { car: 'A', job: 'CNC_00270' });
  ev(7, 33, 'cutStart', { car: 'A' });
  ev(7, 41, 'load', { car: 'B', job: 'CNC_00270' });
  ev(7, 49, 'stop', { car: 'A' });
  ev(7, 57, 'resume', { car: 'A', cause: 'Máquina' });
  ev(8, 7, 'cutEnd', { car: 'A' });
  ev(8, 11, 'unloadStart', { car: 'A' });
  ev(8, 22, 'material', { job: 'CNC_00271', pallet: 'S2', to: 'EST-01' });
  ev(8, 23, 'unloadEnd', { car: 'A' });
  ev(8, 23, 'validate', { car: 'A', ok: 1 });
  ev(8, 26, 'arrived', { station: 'EST-01' });
  ev(8, 27, 'load', { car: 'A', job: 'CNC_00271' });
  ev(8, 32, 'loaded', { car: 'A' });
  ev(8, 35, 'cutEnd', { car: 'B' });
  ev(8, 37, 'unloadStart', { car: 'B' });
  ev(8, 46, 'unloadEnd', { car: 'B' });
  ev(8, 46, 'validate', { car: 'B', ok: 1 });
  ev(9, 1, 'cutEnd', { car: 'A' });
  ev(9, 3, 'unloadStart', { car: 'A' });
  ev(9, 14, 'unloadEnd', { car: 'A' });
  ev(9, 14, 'validate', { car: 'A', ok: 1 });
  ev(9, 24, 'material', { job: 'CNC_00275', pallet: 'P5', to: 'EST-01' });
  ev(9, 28, 'arrived', { station: 'EST-01' });
  ev(9, 31, 'load', { car: 'A', job: 'CNC_00275' });
  ev(9, 38, 'cutStart', { car: 'A' });
  ev(9, 38, 'gapReason', { reason: 'Sin material' });
  ev(9, 57, 'cutEnd', { car: 'A' });
  ev(9, 59, 'load', { car: 'B', job: 'CNC_00275' });
  ev(10, 8, 'cutStart', { car: 'B' });
  ev(10, 8, 'gapReason', { reason: 'Descarga larga' });
  ev(10, 8, 'unloadStart', { car: 'A' });
  ev(10, 17, 'unloadEnd', { car: 'A' });
  ev(10, 17, 'validate', { car: 'A', ok: 1 });
  ev(10, 17, 'load', { car: 'A', job: 'CNC_00275' });
  ev(10, 22, 'loaded', { car: 'A' });
  ev(10, 25, 'queueAdd', { job: 'CNC_00281' });
  ev(10, 29, 'cutEnd', { car: 'B' });
  ev(10, 36, 'unloadStart', { car: 'B' });
  return events;
}
