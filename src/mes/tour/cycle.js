// La chapa que cuenta la portada es la misma que se corta en el tutorial. Una prueba comprueba que coinciden.
export const CYCLE = [
  { id: 'material', label: 'Traer la chapa', now: 'Trayendo la chapa', min: 4, tone: 'wait' },
  { id: 'carga', label: 'Cargar', now: 'Cargando', min: 3, tone: 'load' },
  { id: 'corte', label: 'Cortar', now: 'Cortando', min: 6, tone: 'cut' },
  { id: 'parada', label: 'Parada', now: 'Máquina parada', min: 2, tone: 'stop' },
  { id: 'corte', label: 'Cortar', now: 'Cortando', min: 7, tone: 'cut' },
  { id: 'espera', label: 'Espera', now: 'Esperando descarga', min: 1, tone: 'wait' },
  { id: 'descarga', label: 'Descargar', now: 'Descargando', min: 8, tone: 'unload' }
];
export const sum = (id) => CYCLE.filter((p) => !id || p.id === id).reduce((a, p) => a + p.min, 0);
export const TOTAL = sum();
export const CUT = sum('corte');

// Fase en el minuto t
export function phaseAt(t) {
  let from = 0;
  for (const p of CYCLE) {
    if (t < from + p.min) return p;
    from += p.min;
  }
  return CYCLE[CYCLE.length - 1];
}
