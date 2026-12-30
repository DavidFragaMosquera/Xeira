// Guarda los eventos en este dispositivo y calcula el estado a partir de ellos.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apply, build, TIMED } from '../domain/reducer.js';
import { sampleEvents } from '../domain/seed.js';

const KEY = 'xeira.eventos';
const PREFS = 'xeira.vista';
const DRAFTS = 'xeira.borrador';
// Un turno de ejemplo que nadie ha tocado se vuelve a generar pasada una hora
const STALE_MS = 3600000;
// Toques que cuentan como planificar cuando se hacen en Trabajos
const PLANNING = ['queueAdd', 'queueRemove', 'reorder', 'priority', 'aviso'];

const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };

function fresh(mode) {
  const events = mode === 'ejemplo' ? sampleEvents(Date.now()) : [];
  return { version: 1, mode, events, seed: events.length, offset: 0 };
}
function load() {
  const saved = read(KEY);
  if (saved?.version === 1 && Array.isArray(saved.events)) {
    const untouched = saved.mode === 'ejemplo' && saved.events.length === saved.seed;
    const age = Date.now() - (saved.events.at(-1)?.t ?? 0);
    return untouched && age > STALE_MS ? fresh('ejemplo') : saved;
  }
  // Si hay algo que no se entiende, se guarda aparte antes de empezar de cero
  try { const raw = localStorage.getItem(KEY); if (raw) localStorage.setItem(KEY + '.copia', raw); } catch { /* sin almacenamiento */ }
  return fresh('ejemplo');
}

export function useShift() {
  const [data, setData] = useState(load);
  const [saved, setSaved] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [, setTick] = useState(0);
  const ref = useRef(data);
  ref.current = data;
  const visit = useRef(null);

  const commit = useCallback((next) => { ref.current = next; setData(next); setSaved(write(KEY, next)); }, []);

  // Si la aplicación está abierta en otra pestaña, se sigue lo último guardado
  useEffect(() => {
    const onStorage = (e) => { if (e.key === KEY && e.newValue) { const next = read(KEY); if (next) { ref.current = next; setData(next); } } };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      if (speed > 1) commit({ ...ref.current, offset: ref.current.offset + (speed - 1) * 1000 });
      else setTick((n) => n + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [speed, commit]);

  const state = useMemo(() => build(data.mode, data.events), [data.mode, data.events]);
  const lastT = data.events.length ? data.events[data.events.length - 1].t : 0;
  const now = Math.max(Date.now() + data.offset, lastT);

  // Devuelve false si el toque no tiene sentido en el estado actual
  const send = useCallback((type, payload = {}) => {
    const d = ref.current;
    const prev = d.events.length ? d.events[d.events.length - 1].t : 0;
    const event = { ...payload, type, t: Math.max(Date.now() + d.offset, prev) };
    if (!apply(build(d.mode, d.events), event)) return false;
    const next = { ...d, events: [...d.events, event] };
    // La planificación va desde que se abre Trabajos hasta el último cambio hecho allí.
    // Se guarda fuera de los eventos: no suma al ciclo y «Deshacer» no la borra.
    if (visit.current !== null && PLANNING.includes(type)) {
      const start = visit.current;
      next.plans = [...(d.plans ?? []).filter((p) => p.start !== start), { start, end: event.t }];
    }
    commit(next);
    return true;
  }, [commit]);

  const planning = useCallback((on) => { visit.current = on ? Date.now() + ref.current.offset : null; }, []);
  const plans = data.plans ?? [];
  const planMs = plans.reduce((a, p) => a + p.end - p.start, 0);

  const canUndo = data.events.length > data.seed;
  const undo = () => { const d = ref.current; if (d.events.length > d.seed) commit({ ...d, events: d.events.slice(0, -1) }); };

  const last = data.events[data.events.length - 1];
  const canShift = canUndo && !!last && TIMED.includes(last.type);
  // «Fue antes»: atrasa la hora del último toque, sin pasar del anterior
  const shiftLast = (minutes) => {
    const d = ref.current;
    const e = d.events[d.events.length - 1];
    const floor = d.events.length > 1 ? d.events[d.events.length - 2].t : e.t - minutes * 60000;
    const t = Math.max(floor, e.t - minutes * 60000);
    commit({ ...d, events: [...d.events.slice(0, -1), { ...e, t, tapped: e.tapped ?? e.t }] });
  };

  const reset = (mode) => { setSpeed(1); commit(fresh(mode)); };

  return { state, now, mode: data.mode, saved, plans, planMs, planning, send, undo, canUndo, shiftLast, canShift, reset, speed, setSpeed };
}

// Lo marcado en un carro antes de validar (chapas, piezas perdidas, causa de parada)
export function useDrafts() {
  const [drafts, setDrafts] = useState(() => ({ A: {}, B: {}, ...read(DRAFTS) }));
  useEffect(() => { write(DRAFTS, drafts); }, [drafts]);
  return [drafts, setDrafts];
}

export function usePrefs() {
  const [prefs, setPrefs] = useState(() => ({ size: 'Normal', theme: 'claro', ...read(PREFS) }));
  const set = (patch) => setPrefs((p) => { const next = { ...p, ...patch }; write(PREFS, next); return next; });
  return [prefs, set];
}
