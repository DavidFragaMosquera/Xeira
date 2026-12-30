// Arrastrar con ratón o con el dedo. Un trabajo también se puede soltar en la cola.
import { useState } from 'react';

const place = (ids, id, to) => { const out = ids.filter((x) => x !== id); out.splice(to, 0, id); return out; };

export function useDrag(state, send) {
  const [drag, setDrag] = useState(null);

  const commit = (list, ids, id) => {
    const from = list === 'q' ? state.queue : state.order;
    if (ids.join() !== from.join()) send('reorder', { list, by: 'man', ids, label: `Mover ${id}` });
  };

  const handlers = (list, id, visible) => ({
    onMouseDown: (e) => e.preventDefault(),
    onKeyDown: (e) => {
      const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const to = visible[visible.indexOf(id) + step];
      const ids = list === 'q' ? state.queue : state.order;
      if (to) commit(list, place(ids, id, ids.indexOf(to)), id);
    },
    onPointerDown: (e) => {
      e.preventDefault();
      let current = { list, id, into: null, order: list === 'q' ? state.queue : state.order };
      const update = (patch) => { current = { ...current, ...patch }; setDrag(current); };
      const move = (ev) => {
        const hit = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-drop]');
        const [zone, over] = hit ? hit.getAttribute('data-drop').split(':') : [null, null];
        if (zone === list) update(over && over !== id ? { into: null, order: place(current.order, id, current.order.indexOf(over)) } : { into: null });
        else update({ into: list === 'j' && zone === 'q' ? (over ? state.queue.indexOf(over) : state.queue.length) : null });
      };
      const stop = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', drop);
        window.removeEventListener('pointercancel', cancel);
        setDrag(null);
      };
      const cancel = () => stop();
      const drop = () => {
        stop();
        if (current.into !== null) send('queueAdd', { job: id, index: current.into });
        else commit(list, current.order, id);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', drop);
      window.addEventListener('pointercancel', cancel);
      setDrag(current);
    }
  });

  return { drag, handlers };
}
