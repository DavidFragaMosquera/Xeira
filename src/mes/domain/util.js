// Utilidades puras compartidas por la lógica y las pantallas
export const CARS = ['A', 'B'];
export const STATIONS = ['EST-01', 'EST-02', 'Manual'];
export const other = (k) => (k === 'A' ? 'B' : 'A');
export const fits = (p, j) => p.mat === j.mat && p.esp === j.esp && p.dim === j.dim;
export const two = (n) => String(n).padStart(2, '0');
export const hm = (ms) => { const d = new Date(ms); return `${two(d.getHours())}:${two(d.getMinutes())}`; };
export const day = (ms) => { const d = new Date(ms); return `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()}`; };
export const mins = (ms) => {
  const m = Math.round(ms / 60000);
  if (m >= 60) return `${Math.floor(m / 60)} h ${two(m % 60)} min`;
  return ms > 0 && m < 1 ? '<1 min' : `${m} min`;
};
export const stationName = (x) => (x === 'Manual' ? 'carga manual' : x);
