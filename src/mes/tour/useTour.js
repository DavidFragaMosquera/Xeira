// Une el turno de práctica con la pantalla: qué se resalta, qué se puede tocar y el cierre.
import { useCallback, useEffect, useRef, useState } from 'react';
import { MAIN, readDone, saveDone } from './lessons.js';
import { PHASES } from './steps.js';
import { usePractice } from './usePractice.js';

const SEEN = 'xeira.intro';
export const introSeen = () => { try { return !!localStorage.getItem(SEEN); } catch { return false; } };
const markSeen = () => { try { localStorage.setItem(SEEN, '1'); } catch { /* volverá a salir */ } };

export function useTour(visible) {
  const practice = usePractice();
  const [on, setOn] = useState(false);
  const [card, setCard] = useState(false);
  const [menu, setMenu] = useState(false);
  const [done, setDone] = useState(readDone);
  const root = useRef(null);
  const bar = useRef(null);
  const { script } = practice;
  const step = on ? script.steps[practice.i] : null;
  const last = practice.i === script.steps.length - 1;

  const find = useCallback((s) => root.current?.querySelector(`[data-tour="${s.target}"]`), []);

  const calm = useCallback(() => setCard(false), []);

  const next = useCallback(() => {
    practice.next(practice.i);
    // Al validar la chapa (fin de la última parte de trabajo) sale la ventana de cierre
    setCard(script === MAIN && practice.i === PHASES[PHASES.length - 2].to);
  }, [practice, script]);

  // Un tema queda hecho al llegar a su último paso
  useEffect(() => {
    if (on && last && !done.includes(script.id)) {
      const ids = [...done, script.id];
      setDone(ids);
      saveDone(ids);
    }
  }, [on, last, script, done]);

  // Al ir a la portada (también con «atrás») el tutorial se cierra
  const shown = useRef(visible);
  useEffect(() => {
    if (shown.current && !visible) { setOn(false); setMenu(false); calm(); }
    shown.current = visible;
  }, [visible, calm]);

  // Hasta dónde llega la guía en pantalla, para que ventanas y avisos empiecen debajo
  const measure = useCallback(() => {
    const zoom = Number(root.current?.style.getPropertyValue('--z')) || 1;
    root.current?.style.setProperty('--tour-h', `${Math.max(0, (bar.current?.getBoundingClientRect().bottom ?? 0) / zoom)}px`);
  }, []);

  // Resalta el objetivo después de cada pintado
  useEffect(() => {
    root.current?.querySelectorAll('[data-tour-on]').forEach((el) => el.removeAttribute('data-tour-on'));
    if (!step) return;
    find(step)?.setAttribute('data-tour-on', step.info ? 'look' : 'tap');
    measure();
  });
  // Al cambiar de paso, lo trae a la vista (importante en el móvil). Se repite cuando la página se ha
  // asentado, porque al moverse cambia el hueco de las ventanas
  useEffect(() => {
    if (!step || (step.info && !step.scroll)) return undefined;
    const show = () => find(step)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    show();
    const again = setTimeout(() => { measure(); show(); }, 450);
    return () => clearTimeout(again);
  }, [step, find, measure]);

  const flash = () => {
    const el = bar.current;
    if (!el) return;
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
  };

  // Durante el tutorial solo responden el objetivo, la propia guía y el menú Vista
  const guard = {
    onClickCapture: (e) => {
      if (!on || e.target.closest('.tour, [data-tour-free]')) return;
      if (!step.info && e.target.closest(`[data-tour="${step.target}"]`)) {
        const from = practice.i;
        setTimeout(() => { if (from === practice.i) next(); }, 0);
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      flash();
    },
    onPointerDownCapture: (e) => { if (on && e.target.closest('.grip')) { e.preventDefault(); e.stopPropagation(); } }
  };

  const stop = () => { setOn(false); calm(); };
  // Empieza un tema desde cero
  const open = (topic) => { markSeen(); setMenu(false); calm(); practice.load(topic); setOn(true); };

  return {
    on, card, step, script, menu, done, root, bar, guard, next, calm, open,
    practice: { ...practice, back: () => { calm(); practice.back(); }, restart: () => { calm(); practice.restart(); } },
    // Sirve también para las piezas del dibujo, que no tienen click()
    auto: () => find(step)?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })),
    exit: stop,
    topics: () => { stop(); setMenu(true); },
    closeTopics: () => setMenu(false),
    start: (fromZero) => {
      markSeen();
      if (script !== MAIN) practice.load(MAIN);
      else if (fromZero || last) practice.restart();
      setOn(true);
    },
    skip: () => { markSeen(); setOn(false); },
    // El «?» siempre enseña la guía; nunca la quita. Con el recorrido hecho, deja elegir tema
    help: () => {
      if (on) flash();
      else if (done.includes(MAIN.id)) setMenu(true);
      else { if (script !== MAIN) practice.load(MAIN); setOn(true); }
    }
  };
}
