// CSV pensado para Excel en español: separador «;», coma decimal y BOM.
import { day, hm, stationName } from './util.js';
import { OPERATOR } from './data.js';

const HEAD = ['Tipo', 'Fecha', 'Inicio', 'Fin', 'Minutos', 'Pedido', 'CNC', 'Chapa', 'Lote', 'Puesto', 'Fase o pieza', 'Motivo', 'Unidades', 'Operario'];
const NAMES = { material: 'Traer material', carga: 'Carga', cargaesp: 'Carga y espera', esperac: 'Espera para cortar', corte: 'Corte', parada: 'Parada', esperad: 'Espera de descarga', descarga: 'Descarga', vacia: 'Máquina vacía' };

const cell = (v) => {
  let t = String(v ?? '');
  if (/^[=+\-@]/.test(t)) t = "'" + t; // que Excel no lo tome como fórmula
  return /[";\n\r]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
};

export function toCsv(s, now, plans = []) {
  const rows = [HEAD];
  s.segments
    // De la máquina solo interesan los huecos: el resto ya sale por carro
    .filter((g) => g.lane !== 'M' || g.kind === 'vacia')
    .forEach((g) => {
      const end = g.end ?? now;
      rows.push(['Tiempo', day(g.start), hm(g.start), g.end === null ? 'en curso' : hm(g.end), ((end - g.start) / 60000).toFixed(1).replace('.', ','),
        g.job ? s.jobs[g.job].ped : '', g.job, g.n || '', g.lot, g.lane === 'M' ? 'Máquina' : g.lane.length === 1 ? `Carro ${g.lane}` : stationName(g.lane), NAMES[g.kind], g.why, '', g.op]);
    });
  s.losses.forEach((x) => rows.push(['Pieza perdida', day(x.t), hm(x.t), '', '', s.jobs[x.job].ped, x.job, x.n, x.lot, '', x.ref, x.why, x.qty, x.op]));
  plans.forEach((p) => rows.push(['Planificación', day(p.start), hm(p.start), hm(p.end), ((p.end - p.start) / 60000).toFixed(1).replace('.', ','), '', '', '', '', '', 'Planificación', '', '', OPERATOR]));
  return '\uFEFF' + rows.map((r) => r.map(cell).join(';')).join('\r\n');
}
