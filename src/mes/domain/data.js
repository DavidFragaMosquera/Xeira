// Datos ficticios. Más adelante vendrán de Lantek.
const D1 = '3000 × 1500';
const D2 = '2500 × 1250';
const job = (id, ped, cli, mat, esp, dim, total, t, av = '', prio = false) => ({
  id, ped, cli, mat, esp, dim, total, t, av, prio, val: 0, done: false,
  plate: 'CH-' + (226 + Number(id.slice(-3)))
});

export const JOBS = [
  job('CNC_00283', 'PED-1009', 'Cliente A', 'AISI 304', '2 mm', D2, 2, 9, 'Recogen a las 13:00', true),
  job('CNC_00281', 'PED-1007', 'Cliente B', 'AISI 304', '2 mm', D2, 4, 12, 'Proteger piezas', true),
  job('CNC_00275', 'PED-1001', 'Cliente C', 'S275JR', '4 mm', D1, 10, 18),
  job('CNC_00280', 'PED-1001', 'Cliente C', 'S275JR', '4 mm', D1, 1, 21),
  job('CNC_00276', 'PED-1002', 'Cliente A', 'S355J2', '6 mm', D1, 3, 26, 'Piezas pesadas, usar polipasto'),
  job('CNC_00277', 'PED-1003', 'Cliente D', 'S275JR', '4 mm', D1, 4, 16, 'Separar por referencia'),
  job('CNC_00279', 'PED-1005', 'Cliente D', 'S355J2', '6 mm', D1, 1, 34),
  job('CNC_00284', 'PED-1009', 'Cliente A', 'AISI 304', '2 mm', D2, 1, 14),
  job('CNC_00285', 'PED-1011', 'Cliente B', 'S275JR', '4 mm', D1, 2, 19),
  job('CNC_00286', 'PED-1011', 'Cliente B', 'S275JR', '4 mm', D1, 6, 11, 'Marcar referencia en pieza'),
  job('CNC_00287', 'PED-1012', 'Cliente E', 'S355J2', '6 mm', D1, 2, 29),
  job('CNC_00288', 'PED-1013', 'Cliente C', 'AISI 304', '2 mm', D2, 3, 8, 'Film hacia arriba')
];

// Trabajos que solo existen en el turno de ejemplo (ya estarán terminados)
export const SAMPLE_JOBS = [
  job('CNC_00270', 'PED-0998', 'Cliente E', 'S355J2', '6 mm', D1, 2, 24),
  job('CNC_00271', 'PED-0998', 'Cliente E', 'AISI 304', '2 mm', D2, 1, 25)
];

// Cada palé ya trae su lote
const pallet = (id, where, mat, esp, dim, lot, qty) => ({ id, where, mat, esp, dim, lot, qty });
export const STOCK = [
  pallet('P1', 'STOPA', 'AISI 304', '2 mm', D2, '90117', 16),
  pallet('P2', 'STOPA', 'AISI 304', '2 mm', D2, '90152', 7),
  pallet('P3', 'STOPA', 'S275JR', '4 mm', D1, '84220', 40),
  pallet('P4', 'Fuera', 'S355J2', '6 mm', D1, '77031', 12),
  pallet('P5', 'STOPA', 'S275JR', '4 mm', D1, '84213', 17)
];
export const SAMPLE_STOCK = [
  pallet('S1', 'Fuera', 'S355J2', '6 mm', D1, '76988', 2),
  pallet('S2', 'STOPA', 'AISI 304', '2 mm', D2, '90090', 1)
];

// Piezas de ejemplo del nesting: contorno, referencia y punto de la etiqueta
export const REFS = ['Escuadra', 'Placa', 'Arandela', 'Panel', 'Pletina'];
export const PIECES = (() => {
  const out = [];
  const ring = (x, y, q) => `M${x - q} ${y}a${q} ${q} 0 1 0 ${2 * q} 0a${q} ${q} 0 1 0 ${-2 * q} 0z`;
  for (let i = 0; i < 4; i++) out.push({ g: 0, d: `M${10 + i * 46} 10h38v14h-22v36h-16z`, x: 18 + i * 46, y: 20 });
  for (let i = 0; i < 4; i++) out.push({ g: 1, d: `M${32 + i * 46} 30h16v30h-16z`, x: 40 + i * 46, y: 48 });
  for (let i = 0; i < 2; i++) out.push({ g: 2, d: ring(226 + i * 36, 27, 15) + ring(226 + i * 36, 24, 5), x: 226 + i * 36, y: 40.5 });
  for (let i = 0; i < 3; i++) out.push({ g: 3, d: `M${10 + i * 62} 70h54v50h-54zM${20 + i * 62} 80h34v14h-34z`, x: 37 + i * 62, y: 110 });
  for (let i = 0; i < 3; i++) out.push({ g: 4, d: `M${200 + i * 30} 56h22v64h-22z`, x: 211 + i * 30, y: 91 });
  return out;
})();

export const STOP_CAUSES = ['Falta material', 'Máquina', 'Programa', 'Urgencia', 'Descanso'];
export const LOSS_CAUSES = ['Corte incompleto', 'Se levantó la pieza', 'Rebaba', 'Material defectuoso', 'Golpe al descargar'];
export const GAP_REASONS = ['Sin material', 'Descarga larga', 'Descanso', 'Avería'];
export const OPERATOR = 'OP-001';
export const PRIO_BY = [['Jefe de taller', 'el jefe de taller'], ['Oficina técnica', 'oficina técnica'], ['Lo decido yo', 'el operario']];
