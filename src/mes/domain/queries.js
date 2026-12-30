import { CARS, STATIONS, fits } from './util.js';

export const jobOf = (s, id) => s.jobs[id];
// Chapas que todavía no están ni validadas ni en un carro
export const left = (s, j) => Math.max(0, j.total - j.val - CARS.filter((k) => s.cars[k].job === j.id).length);
// Puesto donde hay (o llega) material válido para un trabajo
export const where = (s, j, status) => STATIONS.find((n) => {
  const p = s.stations[n];
  return p && p.status === status && p.qty > 0 && fits(p, j);
});

// Trabajos que se pueden cargar ahora: los tres primeros de la cola con material,
// más cualquier urgente que quedara más abajo. El orden es el de la cola.
export function loadOptions(s) {
  const ready = s.queue.map((id) => s.jobs[id]).filter((j) => left(s, j) > 0 && where(s, j, 'listo'));
  return ready.filter((j, i) => i < 3 || j.prio).map((j) => ({ job: j, station: where(s, j, 'listo') }));
}
// Urgentes de la cola que no se pueden cargar porque falta su material
export const urgentWithoutMaterial = (s) =>
  s.queue.map((id) => s.jobs[id]).filter((j) => j.prio && left(s, j) > 0 && !where(s, j, 'listo'));

export const visibleJobs = (s, filter, search) => {
  const text = search.trim().toLowerCase();
  return s.order.map((id) => s.jobs[id]).filter((j) => !j.done && !s.queue.includes(j.id)
    && (filter === 'Todos' || j.mat === filter)
    && (!text || `${j.id} ${j.ped} ${j.plate}`.toLowerCase().includes(text)));
};
