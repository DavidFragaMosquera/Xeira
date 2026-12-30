// Turno de práctica del tutorial: la misma lógica que el puesto, pero solo en memoria.
// Nunca lee ni escribe los registros guardados.
import { useCallback, useMemo, useRef, useState } from 'react';
import { apply, build } from '../domain/reducer.js';
import { MAIN, RECOVERY } from './lessons.js';
import { planMinutes } from './steps.js';

// Como «build», más la llegada del CNC de recuperación, que solo existe aquí
function replay(events) {
  const s = build('vacia', []);
  events.forEach((e) => {
    if (e.type !== 'recovery') { apply(s, e); return; }
    s.jobs[RECOVERY.id] = { ...RECOVERY };
    s.order.unshift(RECOVERY.id);
  });
  return s;
}

// El recorrido completo empieza con la cola vacía; cada tema, con sus toques ya dados
const fresh = (script = MAIN) => {
  const t0 = Date.now();
  const events = script.setup.map((e, n) => ({ ...e, t: t0 - (script.setup.length - n) * 60000 }));
  return { script, i: 0, t0, events, marks: [events.length] };
};

export function usePractice() {
  const [data, setData] = useState(() => fresh());
  const ref = useRef(data);
  const commit = useCallback((next) => { ref.current = next; setData(next); }, []);

  const state = useMemo(() => replay(data.events), [data.events]);
  const now = data.events.at(-1)?.t ?? data.t0;

  // Solo se acepta el toque que pide el paso actual
  const send = useCallback((type, payload = {}) => {
    const d = ref.current;
    const step = d.script.steps[d.i];
    if (type !== step.event) return false;
    const last = d.events.at(-1)?.t ?? d.t0;
    const event = { ...payload, type, t: last + (step.minutes ?? 0) * 60000 };
    if (!apply(replay(d.events), event)) return false;
    commit({ ...d, events: [...d.events, event] });
    return true;
  }, [commit]);

  const next = useCallback((from) => {
    const d = ref.current;
    const { steps } = d.script;
    if (d.i !== from || from >= steps.length - 1) return;
    // Si el paso pedía un evento y no se ha producido, no se avanza
    if (steps[from].event && d.events.length === d.marks[from]) return;
    const events = steps[from].inject ? [...d.events, { type: steps[from].inject, t: d.events.at(-1)?.t ?? d.t0 }] : d.events;
    const marks = [...d.marks];
    marks[from + 1] = events.length;
    commit({ ...d, i: from + 1, events, marks });
  }, [commit]);

  const back = useCallback(() => {
    const d = ref.current;
    if (d.i > 0) commit({ ...d, i: d.i - 1, events: d.events.slice(0, d.marks[d.i - 1]) });
  }, [commit]);

  const restart = useCallback(() => commit(fresh(ref.current.script)), [commit]);
  const load = useCallback((script) => commit(fresh(script)), [commit]);

  const none = () => {};
  return {
    i: data.i, script: data.script, next, back, restart, load,
    // Misma forma que useShift, para que las pantallas no noten la diferencia
    shift: { state, now, planMs: data.script === MAIN ? planMinutes(data.i) * 60000 : 0, mode: 'practica', saved: true, send, undo: none, canUndo: false, shiftLast: none, canShift: false, reset: none, speed: 1, setSpeed: none }
  };
}
