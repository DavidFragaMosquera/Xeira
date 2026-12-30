import { JOBS, SAMPLE_JOBS, STOCK, SAMPLE_STOCK } from './data.js';

export const GAP_ASK_MS = 10 * 60000;

// Estado de partida. El turno de ejemplo añade dos trabajos y dos palés ya consumidos.
export function baseState(mode) {
  const sample = mode === 'ejemplo';
  const jobs = [...JOBS, ...(sample ? SAMPLE_JOBS : [])];
  return structuredClone({
    jobs: Object.fromEntries(jobs.map((j) => [j.id, j])),
    order: jobs.map((j) => j.id),
    queue: [],
    by: { q: 'man', j: 'rec' },
    stock: [...STOCK, ...(sample ? SAMPLE_STOCK : [])],
    stations: { 'EST-01': null, 'EST-02': null, Manual: null },
    cars: { A: { st: 'libre' }, B: { st: 'libre' } },
    machine: { st: 'vacia', car: null, since: null, why: null },
    segments: [],
    losses: [],
    loads: {},
    ask: null,
    shiftOpen: true,
    paused: [],
    last: null
  });
}
