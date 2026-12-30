import { where } from './queries.js';

export const SORTS = [
  ['rec', 'Recomendado', 'Urgentes y menos cambios'],
  ['mat', 'Material', 'Junta el mismo material'],
  ['time', 'Tiempo', 'Los más cortos primero'],
  ['ped', 'Pedido', 'Junta el mismo pedido']
];

// Orden lógico. Recomendado: urgentes, material ya en estación, mismo material que la cola.
export function sortIds(s, ids, by) {
  const mat = (id) => { const j = s.jobs[id]; return `${j.mat} ${j.esp} ${j.dim}`; };
  const first = {};
  ids.forEach((id, i) => { if (!(mat(id) in first)) first[mat(id)] = i; });
  const key = {
    rec: (id) => [s.jobs[id].prio ? 0 : 1, where(s, s.jobs[id], 'listo') ? 0 : 1, s.queue.some((q) => mat(q) === mat(id)) ? 0 : 1, first[mat(id)]],
    mat: (id) => [mat(id)],
    time: (id) => [s.jobs[id].t * (s.jobs[id].total - s.jobs[id].val)],
    ped: (id) => [s.jobs[id].ped, id]
  }[by];
  return [...ids].sort((a, b) => {
    const x = key(a), y = key(b);
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
    return ids.indexOf(a) - ids.indexOf(b);
  });
}
