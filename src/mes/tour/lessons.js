// Temas para seguir aprendiendo. Cada uno empieza con la pantalla ya preparada y es independiente.
// Los textos se cambian aquí. «setup» son los toques ya dados antes de empezar.
import { STEPS } from './steps.js';

const WHY = 'Se levantó la pieza';
const LOST = [{ ref: '1005-04 Panel', qty: 1, why: WHY }];
const NOTE = 'Entregar en almacén cuanto antes';
const ready = (job, pallet, to) => [{ type: 'queueAdd', job }, { type: 'material', job, pallet, to }, { type: 'arrived', station: to }];

// El CNC que manda oficina técnica para recuperar la pieza. Solo existe en esta práctica.
export const RECOVERY = {
  id: 'CNC_00289', ped: 'PED-1005', cli: 'Cliente D', mat: 'S355J2', esp: '6 mm', dim: '3000 × 1500', total: 1, t: 6,
  av: 'Piezas perdidas: 1 Panel', prio: false, val: 0, done: false, plate: 'CH-515'
};

export const MAIN = {
  id: 'main', title: 'Tu primera chapa', blurb: 'El ciclo completo: planificar, traer, cortar y descargar.', setup: [], steps: STEPS
};

export const LESSONS = [
  {
    id: 'urgencias', title: 'Urgencias y avisos',
    blurb: 'Adelanta un trabajo y deja escrito lo que no se puede olvidar.',
    setup: [{ type: 'queueAdd', job: 'CNC_00275' }],
    steps: [
      { id: 'u-abrir', tab: 'jobs', target: 'open:CNC_00285',
        title: 'Llaman de oficina', text: 'El pedido de CNC_00285 corre prisa. Toca su nombre para abrir la ficha.' },
      { id: 'u-prio', tab: 'jobs', see: 'CNC_00285', target: 'prio:Jefe de taller', event: 'priority',
        title: '¿Quién lo pide?', text: 'Lo manda el jefe de taller. Tócalo: quedará anotado quién y a qué hora.' },
      { id: 'u-aviso', tab: 'jobs', see: 'CNC_00285', note: NOTE, target: 'aviso-save', event: 'aviso',
        title: 'Que no dependa de tu memoria', text: 'El aviso ya está escrito; también puede ser el tuyo. Toca «Guardar aviso».' },
      { id: 'u-cola', tab: 'jobs', target: 'add:CNC_00285', event: 'queueAdd',
        title: 'Urgente, el primero', text: 'Ha subido al principio de la lista. Toca «A la cola».' },
      { id: 'u-fin', tab: 'jobs', target: 'queue', info: true, scroll: true,
        title: 'Nadie lo pasará por alto', text: 'Va delante de todo y el aviso le acompaña hasta el carro.' }
    ]
  },
  {
    id: 'nesting', title: 'El nesting y sus piezas',
    blurb: 'Saber qué pieza es cada una antes de descargar.',
    setup: [...ready('CNC_00275', 'P5', 'EST-01'), { type: 'load', car: 'A', job: 'CNC_00275' }, { type: 'cutStart', car: 'A' }],
    steps: [
      { id: 'n-ampliar', target: 'nest:A',
        title: 'Mira dentro de la chapa', text: 'Mientras corta, toca «Ampliar» en el carro A.' },
      { id: 'n-ficha', see: 'CNC_00275', target: 'sheet-head', info: true,
        title: 'Todo en una ficha', text: 'Pedido, cliente, material, medidas y referencia de la chapa.' },
      { id: 'n-ref', see: 'CNC_00275', target: 'ref:3',
        title: '¿Dónde están los paneles?', text: 'Toca «Panel» en la lista y se marcarán en el dibujo.' },
      { id: 'n-pieza', see: 'CNC_00275', ref: 3, target: 'piece:14',
        title: 'Y al revés', text: 'Con una pieza en la mano, tócala en el dibujo para saber cuál es.' },
      { id: 'n-cerrar', see: 'CNC_00275', ref: 4, target: 'sheet-close',
        title: 'Es una pletina', text: 'Se marcan todas las de su referencia. Toca «Cerrar».' },
      { id: 'n-fin', target: 'nest:A', info: true, scroll: true,
        title: 'Siempre a mano', text: 'La ficha se abre desde el carro, la cola y la lista de trabajos.' }
    ]
  },
  {
    id: 'perdidas', title: 'Piezas perdidas',
    blurb: 'Falta una pieza: cómo se avisa y cómo se completa el pedido.',
    setup: [...ready('CNC_00279', 'P4', 'Manual'), { type: 'load', car: 'A', job: 'CNC_00279' }, { type: 'cutStart', car: 'A' },
      { type: 'cutEnd', car: 'A' }, { type: 'unloadStart', car: 'A' }, { type: 'unloadEnd', car: 'A' }],
    steps: [
      { id: 'p-marcar', target: 'lose:A',
        title: 'Falta un panel', text: 'La chapa ha salido, pero una pieza no vale. Toca «Marcar perdidas».' },
      { id: 'p-pieza', losing: 'A', target: 'piece:11',
        title: '¿Cuál es?', text: 'Es el panel del medio. Tócalo en el dibujo.' },
      { id: 'p-motivo', losing: 'A', sel: [11], target: `why:${WHY}`,
        title: '¿Por qué?', text: 'Toca «Se levantó la pieza». El motivo ayuda a que no se repita.' },
      { id: 'p-guardar', losing: 'A', sel: [11], why: WHY, target: 'loss-save',
        title: 'Déjalo registrado', text: 'Toca «Guardar 1 pieza perdida».' },
      { id: 'p-validar', draft: { lost: LOST }, target: 'validate:A', event: 'validate',
        title: 'Cierra la chapa', text: 'Queda anotada la pieza que falta. Toca «Validar».' },
      { id: 'p-aviso', target: 'queue', info: true, scroll: true, inject: 'recovery',
        title: 'Oficina técnica avisada', text: 'Sabe qué pieza falta, de qué pedido y por qué. Te mandará un CNC nuevo.' },
      { id: 'p-cola', tab: 'jobs', target: `add:${RECOVERY.id}`, event: 'queueAdd',
        title: 'Ya está aquí', text: 'CNC_00289 llega con la nota «Piezas perdidas». Toca «A la cola».' },
      { id: 'p-fin', tab: 'jobs', target: 'queue', info: true, scroll: true,
        title: 'El pedido se completa', text: 'Córtalo como cualquier otro y PED-1005 saldrá entero.' }
    ]
  }
];

export const TOPICS = [MAIN, ...LESSONS];

// Temas ya terminados en este dispositivo
const DONE = 'xeira.temas';
export const readDone = () => { try { const x = JSON.parse(localStorage.getItem(DONE)); return Array.isArray(x) ? x : []; } catch { return []; } };
export const saveDone = (ids) => { try { localStorage.setItem(DONE, JSON.stringify(ids)); } catch { /* solo esta visita */ } };
