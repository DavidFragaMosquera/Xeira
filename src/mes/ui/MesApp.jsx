import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { GAP_REASONS, OPERATOR } from '../domain/data.js';
import { hm } from '../domain/util.js';
import { useShift, usePrefs, useDrafts } from './store.js';
import { useDrag } from './drag.js';
import { Modal } from './common.jsx';
import Queue from './Queue.jsx';
import Jobs from './Jobs.jsx';
import Station from './Station.jsx';
import Times from './Times.jsx';
import Sheet, { LossSheet } from './Sheet.jsx';
import Picker from './Picker.jsx';
import { introSeen, useTour } from '../tour/useTour.js';
import TourBar from '../tour/TourBar.jsx';
import TourFx from '../tour/TourFx.jsx';
import Topics from '../tour/Topics.jsx';
import Landing from '../tour/Landing.jsx';
import Logo from '../tour/Logo.jsx';
import CalculadoraModal from '../../calculadora/CalculadoraModal.jsx';
import './mes.css';
import '../tour/tour.css';

const TABS = [['jobs', 'Trabajos'], ['work', 'Puesto'], ['times', 'Tiempos']];
const ZOOM = { Pequeño: 0.84, Normal: 1, Grande: 1.16 };

export default function MesApp() {
  const real = useShift();
  // Portada, wiki y puesto tienen su dirección, para que funcione el botón «atrás» del navegador
  const { hash } = useLocation();
  const navigate = useNavigate();
  const [firstVisit] = useState(() => !introSeen() && real.mode !== 'vacia');
  const view = { '#portada': 'home', '#wiki': 'more', '#puesto': 'app' }[hash] ?? (firstVisit ? 'home' : 'app');
  const tour = useTour(view === 'app');
  // Durante el tutorial las pantallas trabajan sobre el turno de práctica
  const shift = tour.on ? tour.practice.shift : real;
  const { state: s, now, send } = shift;
  const [prefs, setPrefs] = usePrefs();
  const [ownTab, setTab] = useState('work');
  const [ownSee, setOwnSee] = useState(null);
  const [ownPick, setOwnPick] = useState(null);
  const [ownLosing, setOwnLosing] = useState(null);
  const [ownDrafts, setDrafts] = useDrafts();
  const [fixing, setFixing] = useState(false);
  // En el tutorial, lo que se ve lo marca el paso, no lo que hubiera abierto
  const tab = tour.on ? tour.step.tab ?? 'work' : ownTab;
  const pick = tour.on ? tour.step.pick ?? null : ownPick;
  const see = tour.on ? tour.step.see ?? null : ownSee;
  const losing = tour.on ? tour.step.losing ?? null : ownLosing;
  // Lo que se toca practicando no deja ventanas abiertas para después
  const setSee = (x) => { if (!tour.on) setOwnSee(x); };
  const setPick = (x) => { if (!tour.on) setOwnPick(x); };
  const setLosing = (x) => { if (!tour.on) setOwnLosing(x); };
  const drafts = tour.on ? { A: tour.step.draft ?? {}, B: {} } : ownDrafts;
  const dnd = useDrag(s, send);
  const { planning } = real;
  const inJobs = view === 'app' && !tour.on && ownTab === 'jobs';
  useEffect(() => { planning(inJobs); return () => planning(false); }, [inJobs, planning]);

  useEffect(() => {
    document.body.classList.add('mes-body');
    return () => document.body.classList.remove('mes-body');
  }, []);
  useEffect(() => { document.documentElement.lang = 'es'; document.title = 'Xeira'; }, []);

  const setDraft = (k, value) => { if (!tour.on) setDrafts((d) => ({ ...d, [k]: value })); };
  // Deshacer o reiniciar descarta lo que estuviera a medio escribir
  const clear = () => { setDrafts({ A: {}, B: {} }); setSee(null); setPick(null); setLosing(null); setFixing(false); };
  const undo = () => { clear(); shift.undo(); };
  const reset = (mode) => { clear(); shift.reset(mode); setTab('work'); };

  if (view !== 'app') {
    const enter = (guided) => () => { if (guided) tour.start(true); else tour.skip(); navigate('#puesto'); };
    const practise = (topic) => { tour.open(topic); navigate('#puesto'); };
    return (
      <div className="mes landing" data-theme={prefs.theme} style={{ '--z': ZOOM[prefs.size] }}>
        <Landing more={view === 'more'} blank={real.mode === 'vacia'} onTour={enter(true)} onDemo={enter(false)} onPractise={practise}
          onMore={() => navigate('#wiki')} onHome={() => navigate('#portada')} />
      </div>
    );
  }

  return (
    <div className="mes" ref={tour.root} {...tour.guard} data-tour-active={tour.on || undefined} data-theme={prefs.theme} style={{ '--z': ZOOM[prefs.size] }}>
      <header>
        <h1><button type="button" className="brand" data-tour-free title="Ir a la portada" onClick={() => navigate('#portada')}><Logo size={30} />Xeira <span>TL-5030</span></button></h1>
        <nav aria-label="Secciones">
          {TABS.map(([id, label]) => <button type="button" key={id} data-tour={`tab:${id}`} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>{label}</button>)}
        </nav>
        <div className="grow" />
        {shift.mode === 'ejemplo' && <span className="tag"><span className="tag-full">Turno de ejemplo</span><span className="tag-short">Ejemplo</span></span>}
        {tour.on && <span className="tag">Práctica</span>}
        <div className="operator">Operario {OPERATOR}</div>
        <b>{hm(now)}</b>
        <div data-tour-free><Menu prefs={prefs} setPrefs={setPrefs} mode={shift.mode} onReset={reset} onShiftEnd={() => send('shiftEnd')} /></div>
        <CalculadoraModal theme={prefs.theme} />
        <button type="button" className="help" data-tour-free aria-label="Ver la guía" title="Ver la guía" onClick={tour.help}>?</button>
      </header>

      {!shift.saved && <div className="banner" role="alert">No se pueden guardar los datos en este dispositivo. Si recargas, se perderán. Exporta los tiempos en CSV.</div>}

      {tour.on && (
        <TourBar ref={tour.bar} script={tour.script} i={tour.practice.i} onTopics={tour.topics} onNext={tour.next} onBack={tour.practice.back} onAuto={tour.auto} onExit={tour.exit}
          onRestart={tour.practice.restart} />
      )}

      <div className="body" data-tab={tab}>
        {tab !== 'times' && <Queue state={s} send={send} dnd={dnd} onSee={setSee} onBring={setPick} inJobs={tab === 'jobs'} onAddJob={() => setTab('jobs')} />}
        <main className="scroll">
          {tab === 'jobs' && <Jobs key={tour.on ? 'practica' : 'real'} state={s} send={send} dnd={dnd} onSee={setSee} menu={tour.on ? !!tour.step.menu : undefined} />}
          {tab === 'work' && <Station key={tour.on ? 'practica' : 'real'} state={s} send={send} onSee={setSee} onMarkLost={setLosing} drafts={drafts} setDraft={setDraft} />}
          {tab === 'times' && <Times state={s} now={now} planMs={shift.planMs} plans={shift.plans} mode={shift.mode} speed={shift.speed} setSpeed={shift.setSpeed} />}
        </main>
      </div>

      {tab !== 'times' && !tour.on && (
        <footer aria-label="Último toque">
          {s.ask ? (
            <>
              <b className="grow">La máquina ha estado vacía {Math.round(s.ask.ms / 60000)} min. ¿Por qué?</b>
              {[...GAP_REASONS, 'Saltar'].map((x) => <button type="button" key={x} className="btn ghost" onClick={() => send('gapReason', { reason: x === 'Saltar' ? null : x })}>{x}</button>)}
              <button type="button" className="btn quiet" disabled={!shift.canUndo} onClick={undo}>Deshacer</button>
            </>
          ) : (
            <>
              <div className="grow sub">{s.last ? `${hm(s.last.t)}, ${s.last.text}` : 'Sin toques todavía'}</div>
              {fixing && shift.canShift && [2, 5, 10].map((n) => <button type="button" key={n} className="btn solid" onClick={() => { shift.shiftLast(n); setFixing(false); }}>Hace {n} min</button>)}
              <button type="button" className="btn quiet" aria-expanded={fixing} disabled={!shift.canShift} onClick={() => setFixing(!fixing)}>{fixing ? 'Cerrar' : 'Fue antes'}</button>
              <button type="button" className="btn quiet" disabled={!shift.canUndo} onClick={undo}>Deshacer</button>
            </>
          )}
        </footer>
      )}

      {see && <Sheet key={tour.on ? tour.step.id : see} state={s} send={send} id={see} initial={tour.on ? tour.step : undefined} onClose={() => setSee(null)} />}
      {pick && <Picker key={tour.on ? 'practica' : 'real'} state={s} send={send} id={pick} onClose={() => setPick(null)} onDone={() => { setPick(null); setTab('work'); }} />}
      {losing && s.cars[losing].job && (
        <LossSheet key={tour.on ? tour.step.id : losing} state={s} car={losing} initial={tour.on ? tour.step : undefined} onClose={() => setLosing(null)} onSave={(add) => { setDraft(losing, { ...drafts[losing], lost: [...(drafts[losing].lost ?? []), ...add] }); setLosing(null); }} />
      )}
      {tour.on && <TourFx open={tour.card} onGo={tour.calm} onMore={tour.topics} />}
      {tour.menu && !tour.on && <Topics done={tour.done} onPick={tour.open} onClose={tour.closeTopics} />}
      {!s.shiftOpen && (
        <Modal label="Turno cerrado" onClose={() => {}}>
          <h2>Turno cerrado</h2>
          <div>Los tiempos están en pausa. Lo que estaba a medias sigue donde lo dejaste.</div>
          <button type="button" className="btn solid big" onClick={() => send('shiftStart')}>Empezar turno</button>
        </Modal>
      )}
    </div>
  );
}

function Menu({ prefs, setPrefs, mode, onReset, onShiftEnd }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const close = () => { setOpen(false); setConfirm(null); };
  const group = (label, key, options) => (
    <>
      <div className="sub">{label}</div>
      <div className="row">
        {options.map(([value, text]) => <button type="button" key={value} className="btn chip grow" aria-pressed={prefs[key] === value} onClick={() => setPrefs({ [key]: value })}>{text}</button>)}
      </div>
    </>
  );
  return (
    <div className="pop-anchor">
      <button type="button" className="btn soft-border" aria-expanded={open} onClick={() => (open ? close() : setOpen(true))}>Vista</button>
      {open && (
        <>
          <div className="pop-back" onClick={close} />
          <div className="pop right menu">
            {group('Tamaño', 'size', Object.keys(ZOOM).map((x) => [x, x]))}
            {group('Aspecto', 'theme', [['claro', 'Claro'], ['oscuro', 'Oscuro']])}
            {mode !== 'practica' && <div className="sub">Turno</div>}
            {mode === 'practica' ? null : confirm ? (
              <>
                <div className="warn">Se borrará lo registrado en este dispositivo. Si lo quieres guardar, antes usa «Exportar CSV» en Tiempos.</div>
                <div className="row">
                  <button type="button" className="btn solid grow" onClick={() => { onReset(confirm); close(); }}>Borrar y empezar</button>
                  <button type="button" className="btn ghost grow" onClick={() => setConfirm(null)}>Volver</button>
                </div>
              </>
            ) : (
              <>
                <button type="button" className="btn ghost" onClick={() => { onShiftEnd(); close(); }}>Cerrar turno</button>
                <button type="button" className="btn ghost" onClick={() => setConfirm('vacia')}>Jornada en blanco</button>
                <button type="button" className="btn ghost" onClick={() => setConfirm('ejemplo')}>{mode === 'ejemplo' ? 'Reiniciar el ejemplo' : 'Turno de ejemplo'}</button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
