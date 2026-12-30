// Wiki: qué mide Xeira, para quién, con qué reglas y por qué existe.
import { useEffect, useRef, useState } from 'react';
import { Github, Linkedin } from 'lucide-react';
import { CUT } from './cycle.js';
import { TOPICS } from './lessons.js';

// Cada pareja de toques y lo que se sabe gracias a ella, con la chapa de la portada
const TOUCHES = [
  ['Traer material', 'Ha llegado', '4 min', 'esperando la chapa del almacén'],
  ['Cargar', 'Empezar corte', '3 min', 'cargando el carro'],
  ['Empezar corte', 'Corte terminado', `${CUT} min`, 'de corte real; se habían estimado 12'],
  ['Parar', 'Seguir cortando', '2 min', 'de parada, por un problema de máquina'],
  ['Corte terminado', 'Empezar descarga', '1 min', 'con la chapa cortada, sin descargar'],
  ['Empezar descarga', 'Descarga terminada', '8 min', 'separando y paletizando piezas']
];

const RULES = [
  ['Decide el operario', 'La cola propone un orden y sube lo urgente, pero él puede cambiarlo.'],
  ['Cada chapa, con su lote', 'El lote viene con el palé y no se escribe. En un palé no se mezclan lotes.'],
  ['Ninguna parada sin motivo', 'Para seguir cortando hay que decir qué ha pasado. Se elige de una lista o se escribe.'],
  ['La máquina vacía también cuenta', 'Si pasa 10 minutos o más sin cortar, Xeira pregunta por qué. Se puede saltar.'],
  ['Un trabajo acaba con su última chapa', 'Si faltan 8 de 10, sigue en la cola con las que quedan.'],
  ['Equivocarse no rompe nada', 'Un toque se deshace. Si se pulsó tarde, se corrige la hora.']
];

const WORDS = [
  ['CNC', 'El programa con el que se corta una chapa.'],
  ['Carro', 'La mesa donde va la chapa. Hay dos, A y B: mientras uno corta, el otro se carga o se descarga.'],
  ['Estación', 'El sitio donde el almacén deja el palé, junto a la máquina.'],
  ['Lote', 'El número que identifica de qué partida viene el material.'],
  ['Nesting', 'Cómo van colocadas las piezas en la chapa.'],
  ['Pedido', 'Lo que ha encargado el cliente. Puede tener varios CNC.']
];

// Lo que no tiene práctica propia
const HOWTO = [
  ['La máquina se para', 'Toca «Parar», elige o escribe la causa y decide: «Seguir cortando» o «Sacar carro».'],
  ['Has pedido la chapa equivocada', 'Cuando llegue a la estación, toca «Devolver».'],
  ['La máquina ha estado parada sin chapa', 'Si pasan 10 minutos o más, al volver a cortar Xeira pregunta por qué. Se puede saltar.'],
  ['Te has equivocado de botón', '«Deshacer», abajo, quita el último toque. Si lo pulsaste tarde, «Fue antes» corrige la hora.'],
  ['Se acaba el turno', 'En «Vista», «Cerrar turno». Los tiempos se paran y lo que está a medias sigue donde estaba.'],
  ['Necesitan los datos', 'En «Tiempos», «Exportar CSV» y se abren en Excel.'],
  ['Comprobar un desarrollo antes de cortar', 'El icono de calculadora de la cabecera abre la calculadora de plegado. Necesita conexión.']
];

const LINKS = [
  ['LinkedIn', Linkedin, 'https://www.linkedin.com/in/david-fraga-mosquera/'],
  ['GitHub', Github, 'https://github.com/DavidFragaMosquera']
];

const INDEX = [
  ['que-es', 'Qué es'], ['ciclo', 'Qué mide'], ['tutoriales', 'Tutoriales'], ['para-quien', 'Para quién'], ['reglas', 'Reglas del puesto'],
  ['palabras', 'Palabras del taller'], ['por-que', 'Por qué existe'], ['por-dentro', 'Por dentro'], ['creditos', 'Créditos']
];

// Parte que se está leyendo. La línea de lectura baja a medida que se avanza, para que
// también se marquen las últimas partes, que nunca llegan arriba del todo.
function useReading() {
  const [at, setAt] = useState(INDEX[0][0]);
  const held = useRef(false);
  useEffect(() => {
    const update = () => {
      if (held.current) return;
      const mes = document.querySelector('.mes');
      const box = mes.scrollHeight > mes.clientHeight + 1 ? mes : document.documentElement;
      const room = box.scrollHeight - box.clientHeight;
      const line = 120 + (room > 0 ? box.scrollTop / room : 0) * (window.innerHeight - 120);
      const passed = INDEX.filter(([id]) => document.getElementById(id).getBoundingClientRect().top <= line);
      setAt((passed.at(-1) ?? INDEX[0])[0]);
    };
    // Lo elegido en el índice se mantiene hasta que quien lee vuelve a moverse
    const release = () => { held.current = false; };
    const moves = ['wheel', 'touchmove', 'keydown', 'pointerdown'];
    document.addEventListener('scroll', update, { capture: true, passive: true });
    window.addEventListener('resize', update);
    moves.forEach((x) => window.addEventListener(x, release, { passive: true }));
    update();
    return () => {
      document.removeEventListener('scroll', update, { capture: true });
      window.removeEventListener('resize', update);
      moves.forEach((x) => window.removeEventListener(x, release));
    };
  }, []);
  return [at, (id) => { held.current = true; setAt(id); }];
}

export default function Wiki({ title, blank, onTour, onDemo, onHome, onPractise }) {
  const [at, choose] = useReading();
  // En pantallas estrechas el índice es una fila: la parte actual se mantiene a la vista
  const list = useRef(null);
  useEffect(() => {
    const ul = list.current, now = ul.querySelector('[aria-current]');
    if (ul.scrollWidth > ul.clientWidth) ul.scrollTo({ left: now.parentElement.offsetLeft - ul.offsetLeft - (ul.clientWidth - now.offsetWidth) / 2, behavior: 'smooth' });
  }, [at]);
  const go = (id) => () => {
    choose(id);
    const h = document.getElementById(id);
    h.scrollIntoView({ block: 'start', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    h.focus({ preventScroll: true });
  };
  const H = ({ id }) => <h2 id={id} tabIndex={-1}>{INDEX.find(([k]) => k === id)[1]}</h2>;

  return (
    <main className="wiki">
      <nav aria-label="Contenido de la wiki">
        <button type="button" className="linklike" aria-label="Volver a la portada" onClick={onHome}><span className="long">Volver a la portada</span><span className="short">Portada</span></button>
        <ul ref={list}>{INDEX.map(([id, name]) => <li key={id}><button type="button" aria-current={at === id ? 'location' : undefined} onClick={go(id)}>{name}</button></li>)}</ul>
      </nav>

      <article>
        <h1 ref={title} tabIndex={-1}>Lo que pasa antes y después del corte también es trabajo</h1>

        <section>
          {H({ id: 'que-es' })}
          <p>
            Xeira es una pantalla para el puesto de corte láser. El operario marca cada fase con un toque y así queda
            registrado todo el ciclo: traer y cargar la chapa, cortarla, resolver posibles paradas, descargar y validar.
          </p>
          <p>Es para una célula con una máquina, dos carros, un almacén automático y también carga manual.</p>
        </section>

        <section>
          {H({ id: 'ciclo' })}
          <p>Dos toques, un tiempo. No hay partes que rellenar. Esto dejó la chapa de la portada:</p>
          <ul className="touches">
            {TOUCHES.map(([a, b, time, what]) => (
              <li key={a + b}><span className="keys"><kbd>{a}</kbd><kbd>{b}</kbd></span><span><b>{time}</b> {what}</span></li>
            ))}
          </ul>
          <p>
            Al final, el operario confirma cuántas chapas han salido y marca en el dibujo las piezas perdidas, con su
            motivo.
          </p>
        </section>

        <section>
          {H({ id: 'tutoriales' })}
          <p>Cada tema se practica en un turno aparte, sin tocar tus datos.</p>
          <ul className="howto">
            {TOPICS.map((t) => (
              <li key={t.id}>
                <div className="grow"><h3>{t.title}</h3><p>{t.blurb}</p></div>
                <button type="button" className="btn ghost" data-topic={t.id} aria-label={`Practicar: ${t.title}`} onClick={() => onPractise(t)}>Practicar</button>
              </li>
            ))}
          </ul>
          <dl className="terms">{HOWTO.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
        </section>

        <section>
          {H({ id: 'para-quien' })}
          <div className="pair">
            <div>
              <h3>Quien está en la máquina</h3>
              <p>Ve qué viene, qué corre prisa y qué material falta por pedir. Le ayuda a organizarse el turno.</p>
            </div>
            <div>
              <h3>Quien planifica</h3>
              <p>
                Ve el tiempo real de cada pedido, cada programa y cada chapa, junto al estimado. Sabe por qué se paró la
                máquina y cuánto estuvo vacía, y puede llevárselo a Excel.
              </p>
            </div>
          </div>
        </section>

        <section>
          {H({ id: 'reglas' })}
          <dl className="terms">{RULES.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
        </section>

        <section>
          {H({ id: 'palabras' })}
          <dl className="terms">{WORDS.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
        </section>

        <section>
          {H({ id: 'por-que' })}
          <blockquote>
            <p>
              Es la herramienta que me gustaría tener. Medir solo cuándo empieza y cuándo acaba el corte se queda corto.
              Yo quiero conocer cada parte del proceso, y que para el operario sea una herramienta, no un trámite.
            </p>
            <cite>Un operario de corte láser</cite>
          </blockquote>
        </section>

        <section>
          {H({ id: 'por-dentro' })}
          <p>
            Cada toque se guarda como un hecho con su hora. Las colas, los carros y los tiempos se calculan a partir de
            esos hechos; por eso se puede deshacer un toque o corregir una hora y todo vuelve a cuadrar.
          </p>
          <p>
            Hoy funciona entera en el navegador y lo que registras se queda en tu dispositivo. Todavía no está conectada
            a la máquina ni al almacén, y los pedidos, clientes y lotes son inventados.
          </p>
        </section>

        <div className="row wrap">
          <button type="button" className="btn solid tall" onClick={onTour}>Cortar mi primera chapa</button>
          <button type="button" className="btn ghost tall" onClick={onDemo}>{blank ? 'Volver al puesto' : 'Probar la demo'}</button>
        </div>

        <section className="credits">
          {H({ id: 'creditos' })}
          <div className="row wrap">
            <b>David Fraga Mosquera</b>
            {LINKS.map(([name, Icon, url]) => (
              <a key={name} href={url} target="_blank" rel="noreferrer" title={name} aria-label={`${name} de David Fraga Mosquera, se abre en otra pestaña`}><Icon size={24} aria-hidden="true" /></a>
            ))}
          </div>
        </section>
      </article>
    </main>
  );
}
