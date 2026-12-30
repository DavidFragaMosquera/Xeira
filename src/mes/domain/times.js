import { mins } from './util.js';

const endOf = (g, now) => (g.end === null ? now : g.end);

// Tiempo de reloj: si dos tramos se pisan, cuenta una sola vez
export function clockTime(list, now) {
  let total = 0, to = 0;
  [...list].sort((a, b) => a.start - b.start).forEach((g) => {
    const from = Math.max(g.start, to), end = endOf(g, now);
    if (end > from) total += end - from;
    to = Math.max(to, end);
  });
  return total;
}

export function phases(list, now) {
  const sum = (...kinds) => list.filter((g) => kinds.includes(g.kind)).reduce((a, g) => a + endOf(g, now) - g.start, 0);
  return {
    material: sum('material'),
    carga: sum('carga', 'cargaesp'),
    cargaAprox: sum('cargaesp') > 0,
    espera: sum('esperac', 'esperad'),
    corte: sum('corte'),
    parada: sum('parada'),
    descarga: sum('descarga'),
    motivos: [...new Set(list.map((g) => g.why).filter(Boolean))]
  };
}

// Los tramos de los carros y estaciones (la línea M es solo la máquina)
export const jobSegments = (s) => s.segments.filter((g) => g.lane !== 'M' && g.job);

// Árbol pedido → CNC → chapa. El más reciente primero.
export function timeTree(s, now) {
  const own = jobSegments(s);
  const peds = [...new Set(own.map((g) => s.jobs[g.job].ped))].reverse();
  const cuts = (list) => new Set(list.filter((g) => g.kind === 'corte').map((g) => g.uid)).size;
  return peds.map((ped) => {
    const all = own.filter((g) => s.jobs[g.job].ped === ped);
    const ids = [...new Set(all.map((g) => g.job))];
    const cncs = ids.map((id) => {
      const list = all.filter((g) => g.job === id);
      const uids = [...new Set(list.filter((g) => g.uid).map((g) => g.uid))].sort((a, b) => a - b);
      return {
        id,
        job: s.jobs[id],
        ...phases(list, now),
        estimado: s.jobs[id].t * 60000 * cuts(list),
        total: clockTime(list, now),
        perdidas: s.losses.filter((x) => x.job === id).reduce((a, x) => a + x.qty, 0),
        chapas: uids.map((uid) => {
          const g = list.filter((x) => x.uid === uid);
          return { uid, n: g[0].n, car: g[0].lane, lot: g[0].lot, start: g[0].start, ...phases(g, now), estimado: cuts(g) ? s.jobs[id].t * 60000 : 0, total: clockTime(g, now) };
        })
      };
    });
    const every = Object.values(s.jobs).filter((j) => j.ped === ped);
    return {
      ped,
      ...phases(all, now),
      estimado: cncs.reduce((a, c) => a + c.estimado, 0),
      total: cncs.reduce((a, c) => a + c.total, 0),
      hechos: every.filter((j) => j.done).length,
      cuantos: every.length,
      cncs
    };
  });
}

// Qué ha hecho la máquina en la última hora
export function lastHour(s, now) {
  const from = now - 3600000;
  const parts = s.segments.filter((g) => g.lane === 'M' && endOf(g, now) > from).map((g) => {
    const a = Math.max(g.start, from);
    return { kind: g.kind, job: g.job, left: (a - from) / 36000, width: (endOf(g, now) - a) / 36000, ms: endOf(g, now) - g.start };
  });
  const share = (kind) => parts.filter((p) => p.kind === kind).reduce((a, p) => a + p.width, 0);
  return { parts, cutPct: Math.round(share('corte')), emptyMs: share('vacia') * 36000 };
}

export const show = (ms) => (ms ? mins(ms) : '');
