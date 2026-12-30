// Guion del tutorial. Los textos se cambian aquí.
// target: elemento (data-tour) que se resalta. event: evento que produce ese toque.
// minutes: cuánto «tarda» en la simulación. pick / draft / tab: cómo se ve la pantalla en ese paso.
const JOB = 'CNC_00281';

export const STEPS = [
  { id: 'trabajos', target: 'jobs', info: true, tab: 'jobs',
    title: 'Empieza tu turno',
    text: 'Antes de tocar una chapa, mira qué te espera. Cada CNC es un programa de corte.' },
  { id: 'ordenar', target: 'sort', tab: 'jobs',
    title: 'Doce trabajos. ¿Por cuál?',
    text: 'Toca «Ordenar». También puedes filtrar por material o buscar un pedido.' },
  { id: 'recomendado', target: 'sort:rec', tab: 'jobs', menu: true, event: 'reorder', minutes: 1,
    title: 'Que la lista te ayude',
    text: 'Toca «Recomendado»: urgentes y menos cambios. También por material, tiempo o pedido.' },
  { id: 'urgente', target: `add:${JOB}`, tab: 'jobs', event: 'queueAdd', minutes: 1,
    title: 'Hay prisa',
    text: `${JOB} es urgente. Toca «A la cola».` },
  { id: 'siguiente', target: 'add:CNC_00275', tab: 'jobs', event: 'queueAdd', minutes: 1,
    title: 'Piensa en el siguiente',
    text: 'Prepara el siguiente y la máquina no te esperará. Manda CNC_00275.' },
  { id: 'puesto', target: 'tab:work', tab: 'jobs',
    title: 'Ya tienes un plan',
    text: 'Planificar queda apuntado, aparte del ciclo. Toca «Puesto».' },
  { id: 'traer', target: `bring:${JOB}`,
    title: 'Sin chapa no hay corte',
    text: 'La chapa sigue en el almacén. Toca «Traer material».' },
  { id: 'lote', target: 'pick', pick: JOB, event: 'material',
    title: 'Cada chapa, con su origen',
    text: 'Si el cliente pregunta, sabrás de qué lote salió. Toca «Traer a EST-01».' },
  { id: 'llega', target: 'arrived:EST-01', event: 'arrived', minutes: 4,
    title: 'Ya viene',
    text: 'Esperar también es trabajo. Toca «Ha llegado».' },
  { id: 'cargar', target: `load:A:${JOB}`, event: 'load', minutes: 1,
    title: 'Al carro A',
    text: 'El rojo marca lo urgente. Toca tu CNC en el carro A.' },
  { id: 'cortar', target: 'cutStart:A', event: 'cutStart', minutes: 3,
    title: 'Luz verde',
    text: 'La chapa está en el carro. Toca «Empezar corte».' },
  { id: 'parar', target: 'stop:A', event: 'stop', minutes: 6,
    title: '¡Algo va mal!',
    text: 'La máquina da un problema a mitad de corte. Toca «Parar».' },
  { id: 'causa', target: 'cause:A:Máquina',
    title: '¿Qué ha pasado?',
    text: 'Ahora lo sabes; esta tarde, no. Toca «Máquina».' },
  { id: 'seguir', target: 'resume:A', event: 'resume', minutes: 2, draft: { cause: 'Máquina' },
    title: 'De vuelta',
    text: 'Resuelto. Toca «Seguir cortando».' },
  { id: 'fin', target: 'cutEnd:A', event: 'cutEnd', minutes: 7,
    title: 'Pieza a pieza, hecha',
    text: 'Última pieza cortada. Toca «Corte terminado».' },
  { id: 'descargar', target: 'unloadStart:A', event: 'unloadStart', minutes: 1,
    title: 'Tu turno otra vez',
    text: 'El láser ya no te necesita; las piezas sí. Toca «Empezar descarga».' },
  { id: 'descargado', target: 'unloadEnd:A', event: 'unloadEnd', minutes: 8,
    title: 'El trabajo que nadie ve',
    text: 'Separa y paletiza. Cuando esté todo, toca «Descarga terminada».' },
  { id: 'validar', target: 'validate:A', event: 'validate', minutes: 1,
    title: 'Cierra la chapa',
    text: '¿Ha salido todo? Toca «Validar».' },
  { id: 'tiempos', target: 'times', info: true, tab: 'times',
    title: '31 minutos, y el láser solo cortó 13',
    text: 'Aquí queda cada fase, sin apuntar nada. Con muchas chapas verás dónde se va el día.' }
];

// Fases de la guía (posiciones de STEPS) y lo que se consigue al acabar cada una
export const PHASES = [
  { name: 'Planificar', title: 'El plan', from: 0, to: 5, won: 'Cola lista' },
  { name: 'Preparar', title: 'La chapa', from: 6, to: 9, won: 'Chapa cargada' },
  { name: 'Cortar', title: 'El corte', from: 10, to: 14, won: 'Chapa cortada' },
  { name: 'Descargar', title: 'Las piezas', from: 15, to: 17, won: 'Chapa terminada' },
  { name: 'Resultado', title: 'Tu resultado', from: 18, to: 18 }
];

// Minutos acumulados antes del paso i. Mismo criterio que la tabla de Tiempos.
const minutes = (i, ids) => STEPS.slice(0, i).reduce((n, s) => n + (ids.includes(s.id) ? s.minutes : 0), 0);
export const planMinutes = (i) => minutes(i, ['recomendado', 'urgente', 'siguiente']);
export const cycleMinutes = (i) => minutes(i, ['llega', 'cortar', 'parar', 'seguir', 'fin', 'descargar', 'descargado']);
export const laserMinutes = (i) => minutes(i, ['parar', 'fin']);

// La ventana de cierre, al validar la chapa
export const FINAL = { done: '31 minutos, 13 de láser', fact: '¿Y los otros 18? Aquí los tienes.', go: 'Verlo en Tiempos' };
