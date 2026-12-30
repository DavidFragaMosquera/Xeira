// La célula en marcha: empieza vacía, una chapa hace su ciclo en el carro A y el operario prepara el B mientras corta.
// Todo sale del minuto `t`, así que se puede parar o dibujar en cualquier instante.
import { useEffect, useRef, useState } from 'react';
import { CUT, CYCLE, phaseAt, TOTAL } from './cycle.js';
import Worker from './Worker.jsx';

const PRE = 5; // antes del minuto 0 elige qué cortar; no cuenta en el ciclo
const QUEUE = ['CNC_00281', 'CNC_00282', 'CNC_00283'];
const LOOP = TOTAL + 5; // unos segundos con el resultado a la vista antes de repetir
const PER_MIN = 760; // milisegundos por minuto simulado

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x) => { const c = clamp(x); return c * c * (3 - 2 * c); };
const mix = (a, b, x) => a + (b - a) * x;
const during = (t, a, b) => clamp((t - a) / (b - a));

// Proyección: x a la derecha, y hacia el fondo, z hacia arriba
const P = (x, y, z = 0) => [x + y * 0.42, 352 - y * 0.52 - z];
const pts = (list) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

function Box({ x, y, z = 0, w, d, h, className = 'metal' }) {
  return (
    <g className={className}>
      <polygon className="top" points={pts([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)])} />
      <polygon className="side" points={pts([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)])} />
      <polygon className="front" points={pts([P(x, y, z), P(x + w, y, z), P(x + w, y, z + h), P(x, y, z + h)])} />
    </g>
  );
}

const W = 190, D = 130, H = 40; // carro
const SHEET = { x: 9, y: 9, w: 172, d: 112 };
// Los dos carros entran y salen por el mismo lado, en dos niveles: A arriba y B abajo
const X = { A: 22, M: 266 };
const LEVEL = 36; // altura del nivel de arriba sobre el de la máquina

const circle = (cx, cy, r) => Array.from({ length: 29 }, (_, i) => [cx + r * Math.cos((i / 28) * 2 * Math.PI), cy + r * Math.sin((i / 28) * 2 * Math.PI)]);
const shape = (...p) => [...p, p[0]];
const PIECES = [
  [circle(33, 32, 9), circle(33, 32, 23)],
  [circle(33, 84, 7), circle(33, 84, 19)],
  [shape([66, 10], [116, 10], [116, 28], [86, 28], [86, 58], [66, 58])],
  [circle(106, 48, 4), circle(150, 48, 4), shape([96, 38], [162, 38], [162, 58], [96, 58])],
  [shape([126, 10], [162, 10], [162, 28], [126, 28])],
  [circle(85, 84, 9), shape([64, 68], [106, 68], [106, 100], [64, 100])],
  [shape([118, 68], [162, 68], [162, 100], [146, 100])]
];
const PATHS = PIECES.flatMap((loops, piece) => loops.map((points) => {
  const steps = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  return { piece, points, steps, length: steps.reduce((a, b) => a + b, 0) };
}));
const LENGTH = PATHS.reduce((a, p) => a + p.length, 0);

// Qué se ha cortado y dónde está el cabezal con un avance de 0 a 1
function cutState(progress) {
  let left = clamp(progress) * LENGTH;
  let head = PATHS[0].points[0];
  const done = PATHS.map((p) => {
    if (left <= 0) return [];
    const line = [p.points[0]];
    for (let i = 0; i < p.steps.length && left > 0; i += 1) {
      const k = Math.min(1, left / p.steps[i]);
      line.push([mix(p.points[i][0], p.points[i + 1][0], k), mix(p.points[i][1], p.points[i + 1][1], k)]);
      left -= p.steps[i];
    }
    head = line[line.length - 1];
    return line;
  });
  return { done, head };
}

const onSheet = ([u, v]) => P(SHEET.x + u, SHEET.y + v, H + 3);
const outline = (loops) => loops.map((l) => `M${pts(l.map(onSheet)).replaceAll(' ', 'L')}Z`).join('');
const OUTLINES = PIECES.map(outline);
// Posición de cada pieza al salir hacia su palé: del carro al suelo de delante
const OUT = (k) => { const y = mix(0, -112, k), z = mix(0, -26 - LEVEL, k) + Math.sin(k * Math.PI) * 46; return [y * 0.42, -y * 0.52 - z]; };

function Sheet({ progress, unload = 0, lift = [0, 0], opacity = 1 }) {
  const { done } = cutState(progress);
  const { x, y, w, d } = SHEET;
  const gone = (i) => clamp(unload * PIECES.length - i);
  return (
    <g transform={`translate(${lift[0]} ${lift[1]})`} opacity={opacity}>
      <Box x={x} y={y} z={H} w={w} d={d} h={3} className="steel" />
      {OUTLINES.map((o, i) => gone(i) > 0 && <path key={i} className="hole" fillRule="evenodd" d={o} />)}
      {PATHS.map((p, i) => gone(p.piece) === 0 && (
        <g key={i}>
          <polyline className="nest" points={pts(p.points.map(onSheet))} />
          {done[i].length > 1 && <polyline className="kerf" points={pts(done[i].map(onSheet))} />}
        </g>
      ))}
    </g>
  );
}

function Flying({ unload }) {
  return OUTLINES.map((o, i) => {
    const k = clamp(unload * PIECES.length - i);
    if (k <= 0 || k >= 1) return null;
    const [dx, dy] = OUT(ease(clamp((k - 0.25) / 0.75)));
    return <path key={i} className="part" fillRule="evenodd" d={o} transform={`translate(${dx} ${dy})`} opacity={k > 0.93 ? (1 - k) / 0.07 : 1} />;
  });
}

function Car({ name, x, z = 0, tone, children }) {
  const [lx, ly] = P(W / 2, 0, H - 14);
  return (
    <g transform={`translate(${x} ${-z})`} data-tone={tone}>
      <Box x={0} y={0} z={H - 18} w={W} d={D} h={18} className="car-body" />
      <rect className="car-tone" x={P(0, 0, H - 18)[0]} y={P(0, 0, H - 18)[1] - 3} width={W} height={3} />
      <text className="car-name" x={lx} y={ly} textAnchor="middle">{name}</text>
      {children}
    </g>
  );
}

function Pallet({ x, pieces, opacity = 1 }) {
  return (
    <g>
      <Box x={x + 40} y={-96} w={110} d={52} h={7} className="wood" />
      <g opacity={opacity}>
        {Array.from({ length: pieces }, (_, i) => <Box key={i} x={x + 50 + (i % 2) * 4} y={-90} z={7 + i * 4} w={84} d={38} h={3} className="stacked" />)}
      </g>
    </g>
  );
}

// Lo que el operario toca en la pantalla, y cuándo
const TAPS = [
  [0.4, 'Traer material'], [4, 'Ha llegado'], [7, 'Empezar corte'], [13, 'Parar'], [15, 'Seguir cortando'],
  [22, 'Corte terminado'], [23, 'Empezar descarga'], [TOTAL, 'Descarga terminada']
];
const SIDE_A = 226, FRONT = 428; // sitios donde se pone
const WALK = [[0, SIDE_A], [12.2, SIDE_A], [12.9, FRONT], [19.2, FRONT], [21.6, SIDE_A], [23.3, SIDE_A]];
const DEPTH = -28; // entre el carro y el palé de piezas
const UNLOAD = [23.7, 30.7];
const from = (y, z) => [y * 0.42, -y * 0.52 - z];
const CENTERS = PIECES.map((loops) => {
  const l = loops[loops.length - 1], xs = l.map((q) => q[0]), ys = l.map((q) => q[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
});

function operator(t) {
  const [fx, fy] = P(0, DEPTH);
  const tap = TAPS.find(([at]) => t >= at - 0.15 && t < at + 0.75);
  const press = tap ? Math.sin(during(t, tap[0] - 0.15, tap[0] + 0.45) * Math.PI) : 0;
  // Punto visto desde el operario; las manos quedan siempre por delante, sin taparle la cara
  const local = (x, dir, [hx, hy]) => [Math.max(19, (hx - (x + fx)) * dir), Math.max(-80, hy - fy)];

  if (t >= UNLOAD[0]) {
    // Va pieza a pieza: se acerca, la coge, la gira y la deja en el palé
    const k = during(t, ...UNLOAD) * PIECES.length, i = Math.min(PIECES.length - 1, Math.floor(k)), f = clamp(k - i);
    const spot = (n) => X.A + 96 + (CENTERS[n][0] - 86) * 0.5;
    const x = mix(i ? spot(i - 1) : SIDE_A, spot(i), ease(f / 0.3));
    if (t < UNLOAD[1] - 0.05) {
      const [px, py] = onSheet(CENTERS[i]), [dx, dy] = OUT(ease(clamp((f - 0.25) / 0.75)));
      const hx = X.A + px + dx, hy = py - LEVEL + dy, dir = hx >= x + fx ? 1 : -1;
      const h = local(x, dir, [hx, hy]);
      return { x: x + fx, y: fy, dir, hands: [[h[0] - 5, h[1]], [h[0] + 6, h[1] - 3]], look: 14 };
    }
    return { x: x + fx, y: fy, dir: 1, press, look: tap ? 12 : 0 };
  }

  let x = SIDE_A, dir = 1, stride = null;
  for (let i = 1; i < WALK.length; i += 1) {
    const [t0, x0] = WALK[i - 1], [t1, x1] = WALK[i];
    if (t >= t0 && t < t1) {
      const k = during(t, t0, t1);
      x = mix(x0, x1, x0 === x1 ? 0 : mix(k, ease(k), 0.6));
      if (x0 !== x1) { dir = x1 > x0 ? 1 : -1; stride = Math.abs(x - x0) / 13; }
      break;
    }
  }
  const at = { x: x + fx, y: fy };
  if (stride !== null) return { ...at, dir, stride, tablet: false };
  if (tap) return { ...at, dir: -1, press, look: 12 };
  if (t < 0.25) return { ...at, dir: -1, press: Math.sin(during(t, -2, -1.3) * Math.PI), look: 12 };
  if (t > 4.7 && t < 6.7) { // acompaña la chapa hasta el carro A
    const [y, z] = pathA(t), [cx, cy] = onSheet([SHEET.w, 6]), o = from(y, z);
    const h = local(x, -1, [X.A + cx + o[0], cy + o[1] - LEVEL]);
    return { ...at, dir: -1, hands: [[h[0], h[1]], [h[0] + 7, h[1] - 6]], look: -10 };
  }
  if (t > 9.85 && t < 12.1) { // y al carro B
    const [ox, oy] = pathB(t), [cx, cy] = onSheet([SHEET.w, 6]);
    const h = local(x, -1, [X.A + cx + ox, cy + oy]);
    return { ...at, dir: -1, hands: [[h[0], h[1]], [h[0] + 7, h[1] - 6]], look: -10 };
  }
  if (t > 13.8 && t < 14.9) { // arregla la avería
    const w = Math.sin(t * 34) * 3;
    return { ...at, dir: -1, hands: [[24 + w, -66], [22, -58 - w]], look: 4 };
  }
  return { ...at, dir: t > 8 && t < 15 ? 1 : -1, look: t < 4 ? -14 : 0 };
}

// Trayecto de cada chapa desde el almacén hasta su carro: [y, z] medidos desde el carro
function pathA(t) {
  const bring = ease(during(t, 1, 3.8)), load = ease(during(t, 4.7, 6.6));
  return [mix(mix(196, 150, bring), 0, load), mix(mix(74, 44, bring) - LEVEL, 0, load) + Math.sin(load * Math.PI) * 26];
}
function pathB(t) {
  const go = ease(during(t, 7.9, 10.2)), load = ease(during(t, 10.2, 12));
  const y = mix(mix(196, 150, go), 0, load), z = mix(mix(74, 60, go) + Math.sin(go * Math.PI) * 34, 0, load);
  const o = from(y, z);
  return [o[0], o[1], y];
}

function Crane({ x, dy, opacity }) {
  return (
    <g className="crane" transform={`translate(${x} ${dy})`} opacity={opacity}>
      {[[34, 30], [138, 30], [34, 84], [138, 84]].map((c) => { const [a, b] = onSheet(c); return <path key={c.join()} d={`M${a} ${b}v-14`} />; })}
      <path className="bar" d={`M${pts([[34, 30], [138, 30], [138, 84], [34, 84]].map(onSheet).map(([a, b]) => [a, b - 14])).replaceAll(' ', 'L')}Z`} />
    </g>
  );
}

const shadow = (x, w, d) => <polygon className="shade" points={pts([P(x - 5, -9), P(x + w + 9, -9), P(x + w + 9, d + 4), P(x - 5, d + 4)])} />;

function Scene({ t, small }) {
  const p = phaseAt(t);
  const over = t >= TOTAL;
  // El A entra a cortar; al terminar, sale y entra el B
  const inA = ease(during(t, 7.1, 7.9)) - ease(during(t, 22.2, 23)), inB = ease(during(t, 22.1, 22.9));
  const ax = mix(X.A, X.M, inA), bx = mix(X.A, X.M, inB);
  // El A baja al llegar a la máquina y sube para salir por encima del B
  const az0 = LEVEL * (1 - ease(during(t, 7.4, 7.9)) + ease(during(t, 22, 22.4)));

  const cutA = 0.46 * during(t, 7.9, 13) + 0.54 * during(t, 15, 22);
  const unloadA = during(t, ...UNLOAD);
  const cutB = 0.62 * during(t, 23, LOOP);
  const beam = (t > 7.9 && t < 13) || (t > 15 && t < 22) || t > 23;
  const toneA = over ? 'done' : t < 0.4 ? 'wait' : p.tone;
  const toneB = t < 9.6 ? 'wait' : t < 12 ? 'load' : t < 22.9 ? 'wait' : 'cut';

  const a = cutState(cutA).head, b = cutState(cutB).head, k = ease(during(t, 22, 22.9));
  const gx = X.M + SHEET.x + mix(a[0], b[0], k), gy = SHEET.y + mix(a[1], b[1], k);
  const [hx, hy] = P(gx, gy, H + 3);

  const [ay, az] = pathA(t), oa = from(ay, az), ob = pathB(t);
  const sheetA = t > 0.6 && <Sheet progress={cutA} unload={unloadA} lift={oa} opacity={during(t, 0.6, 1)} />;
  const sheetB = t > 7.7 && <Sheet progress={cutB} lift={ob} opacity={during(t, 7.7, 8)} />;
  const live = Math.min(during(t, -PRE, 0.5 - PRE), 1 - during(t, LOOP - 0.7, LOOP));

  const man = operator(t);
  const label = TAPS.find(([at]) => t >= at && t < at + 1.4);
  const size = small ? 1.75 : 1;
  const width = label ? (label[1].length * 8.4 + 26) * size : 0;

  return (
    <svg className="scene" viewBox="-46 40 650 376" role="img" aria-label="Dibujo animado: el operario elige un CNC de la cola, trae su chapa del almacén, la carga en el carro A, la corta, resuelve una parada y descarga las piezas. Mientras corta, prepara el carro B. Los dos carros entran y salen por el mismo lado.">
      <defs>
        <radialGradient id="cell-glow"><stop offset="0" stopColor="#ffe9a8" stopOpacity=".75" /><stop offset=".35" stopColor="#ffc94d" stopOpacity=".28" /><stop offset="1" stopColor="#ffc94d" stopOpacity="0" /></radialGradient>
      </defs>
      <polygon className="floor" points={pts([P(4, -112), P(476, -112), P(476, 262), P(4, 262)])} />
      <polygon className="zone" points={pts([P(X.A - 8, -8), P(X.A + W + 8, -8), P(X.A + W + 8, D + 8), P(X.A - 8, D + 8)])} />

      {/* Almacén */}
      {[0, 48, 96, 144].map((z) => (
        <g key={z}>
          <Box x={X.A} y={192} z={z} w={W} d={58} h={5} />
          {z < 144 && <Box x={X.A + 14} y={198} z={z + 5} w={W - 28} d={44} h={z === 48 ? 12 : 22} className="steel" />}
        </g>
      ))}
      {[X.A, X.A + W - 6].map((x) => <Box key={x} x={x} y={190} w={6} d={4} h={150} />)}

      {/* Máquina: armario, baliza y bancada */}
      <Box x={X.M - 6} y={172} w={W + 12} d={44} h={104} />
      <rect className="screen" x={P(X.M + 22, 172, 84)[0]} y={P(0, 172, 84)[1]} width="58" height="34" rx="3" />
      <rect className="progress" x={P(X.M + 22, 172, 84)[0] + 7} y={P(0, 172, 84)[1] + 21} width={44 * (t < 22.5 ? cutA : cutB)} height="5" rx="1" />
      <g className="lamp" data-tone={p.id === 'parada' && !over ? 'stop' : beam ? 'cut' : 'wait'}>
        <rect x={P(X.M + 160, 190, 128)[0]} y={P(0, 190, 128)[1]} width="12" height="25" rx="3" />
      </g>
      <Box x={X.M - 6} y={-6} w={W + 12} d={D + 12} h={4} className="bed" />
      <Box x={X.M - 6} y={D + 6} w={W + 12} d={8} h={34} />
      <Box x={gx - 6} y={D + 5} z={34} w={12} d={9} h={58} className="gantry" />

      <g opacity={live}>
        {ay > 135 && <g transform={`translate(${X.A} ${-LEVEL})`}>{sheetA}</g>}
        {ob[2] > 135 && <g transform={`translate(${X.A} 0)`}>{sheetB}</g>}
      </g>
      {shadow(bx, W, D)}{bx !== ax && shadow(ax, W, D)}
      {/* Guías del cambiador: sostienen el nivel de arriba */}
      {[[X.A - 9, D - 8], [X.A + W + 3, D - 8]].map(([x, y]) => <Box key={x} x={x} y={y} w={6} d={6} h={H + LEVEL} />)}
      <Car name="B" x={bx} tone={toneB}><g opacity={live}>{ob[2] <= 135 && sheetB}</g></Car>
      <Car name="A" x={ax} z={az0} tone={toneA}><g opacity={live}>{ay <= 135 && sheetA}</g></Car>
      {[[X.A - 9, 0], [X.A + W + 3, 0]].map(([x, y]) => <Box key={x} x={x} y={y} w={6} d={6} h={H + LEVEL} />)}
      {t > 0.8 && t < 7 && <Crane x={X.A + oa[0]} dy={oa[1] - LEVEL} opacity={Math.min(during(t, 0.8, 1.1), 1 - during(t, 6.6, 7))} />}
      {t > 7.8 && t < 12.5 && <Crane x={X.A + ob[0]} dy={ob[1]} opacity={Math.min(during(t, 7.8, 8.1), 1 - during(t, 12, 12.5))} />}

      {/* Puente, cabezal y haz */}
      <Box x={gx - 6} y={-14} z={84} w={12} d={D + 28} h={9} className="gantry" />
      {beam && (
        <g className="spark" opacity={live}>
          <circle r="74" cx={hx} cy={hy} fill="url(#cell-glow)" className="halo" />
          <line className="ray" x1={hx} y1={hy} x2={hx} y2={hy - 26} />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => { const g = i * 1.3 + Math.floor(t * 40 + i * 3) * 2.4, r = 8 + ((t * 60 + i * 5) % 17); return <line key={i} x1={hx + Math.cos(g) * r * 0.4} y1={hy - Math.abs(Math.sin(g)) * r * 0.32} x2={hx + Math.cos(g) * r} y2={hy - Math.abs(Math.sin(g)) * r * 0.8} />; })}
          <circle r="3" cx={hx} cy={hy} />
        </g>
      )}
      <Box x={gx - 9} y={gy - 7} z={68} w={18} d={14} h={30} className="head" />
      <Box x={X.M - 6} y={-14} w={W + 12} d={8} h={7} />
      <Box x={gx - 6} y={-15} z={7} w={12} d={9} h={85} className="gantry" />

      <g opacity={live}><Worker {...man} /></g>
      <Pallet x={X.A} pieces={Math.floor(unloadA * PIECES.length + 0.01)} opacity={live} />
      <g transform={`translate(${ax} ${-az0})`}><Flying unload={unloadA} /></g>

      {t < 0.2 && (
        <g className="pick" opacity={Math.min(ease(during(t, 0.4 - PRE, 0.9 - PRE)), 1 - during(t, -0.2, 0.2))}
          transform={`translate(${man.x} ${man.y - 106}) scale(${small ? 1.35 : 1})`}>
          <path className="sheet" d="M-110 -150h220a8 8 0 0 1 8 8v126a8 8 0 0 1 -8 8h-104l-6 7l-6 -7h-104a8 8 0 0 1 -8 -8v-126a8 8 0 0 1 8 -8z" />
          <text className="title" x="-106" y="-130">Cola de programas</text>
          {QUEUE.map((id, i) => (
            <g key={id} data-on={i === 0 && t > -1.7}>
              <rect className="line" x="-110" y={-120 + i * 35} width="220" height="31" rx="5" />
              <text x="-100" y={-99 + i * 35}>{id}</text>
              {i === 0 && <rect className="flag" x="32" y="-115" width="72" height="21" rx="4" />}
              {i === 0 && <text x="68" y="-100" textAnchor="middle">Urgente</text>}
            </g>
          ))}
        </g>
      )}

      {label && (
        <g className="tap" opacity={Math.min(ease(during(t, label[0], label[0] + 0.2)), 1 - during(t, label[0] + 1.15, label[0] + 1.4))}
          transform={`translate(${clamp(man.x, -40 + width / 2, 598 - width / 2)} ${man.y - 98 - 8 * ease(during(t, label[0], label[0] + 0.25))}) scale(${size})`}>
          <path d={`M${-width / size / 2 + 8} -30h${width / size - 16}a8 8 0 0 1 8 8v14a8 8 0 0 1 -8 8h${-(width / size / 2) + 14}l-6 7l-6 -7h${-(width / size / 2) + 14}a8 8 0 0 1 -8 -8v-14a8 8 0 0 1 8 -8z`} />
          <text y="-9.5" textAnchor="middle">{label[1]}</text>
        </g>
      )}
    </svg>
  );
}

const narrow = () => window.matchMedia?.('(max-width: 620px)').matches;
const still = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function Cell() {
  // Sin movimiento, se enseña el resultado
  const [t, setT] = useState(() => (still() ? TOTAL : -PRE));
  const [playing, setPlaying] = useState(() => !still());
  const at = useRef(t);
  const [small, setSmall] = useState(narrow);
  useEffect(() => {
    const check = () => setSmall(narrow());
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    if (!playing) return undefined;
    let id, last;
    const frame = (time) => {
      // Al volver de otra pestaña sigue donde estaba, sin saltos
      if (last) at.current = ((at.current + PRE + Math.min(time - last, 60) / PER_MIN) % (LOOP + PRE)) - PRE;
      last = time;
      setT(at.current);
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [playing]);

  const toggle = () => {
    // Si estaba parada en el resultado, vuelve a empezar
    if (!playing && at.current >= TOTAL) at.current = -PRE;
    setPlaying(!playing);
  };

  const seek = (value) => { at.current = value; setPlaying(false); setT(value); };

  const clock = Math.min(t, TOTAL);
  const over = t >= TOTAL;
  const phase = phaseAt(clock);
  let from = 0, cut = 0;
  const bars = CYCLE.map((p, i) => {
    const k = during(clock, from, from + p.min);
    from += p.min;
    if (p.id === 'corte') cut += k * p.min;
    return <span key={i} style={{ flexGrow: p.min }} data-tone={p.tone}><i style={{ width: `${k * 100}%` }} /></span>;
  });
  const shown = Math.max(0, Math.floor(clock + 0.001)), shownCut = Math.floor(cut + 0.001);

  return (
    <figure className="cell" data-over={over || undefined}>
      <Scene t={t} small={small} />
      <figcaption>
        <div className="cell-now" data-tone={over ? 'done' : phase.tone}>
          <b>{over ? 'Chapa terminada' : t < 0 ? 'Eligiendo CNC' : phase.now}</b>
          <span>{t < 0 ? 'de la cola' : 'carro A'}</span>
          <button type="button" onClick={toggle}>{playing ? 'Pausar' : 'Reproducir'}</button>
        </div>
        <div className="cell-time">
          <div className="cell-bar" aria-hidden="true">
            <span className="pre" style={{ flexGrow: PRE }} data-tone="wait"><i style={{ width: `${during(t, -PRE, 0) * 100}%` }} /></span>
            {bars}
          </div>
          <input type="range" min={-PRE} max={TOTAL} step="0.1" value={clock} onChange={(e) => seek(Number(e.target.value))}
            aria-label="Línea de tiempo de la animación" aria-valuetext={t < 0 ? 'Eligiendo CNC' : `Minuto ${Math.floor(clock)}: ${over ? 'Chapa terminada' : phase.now}`} />
        </div>
        <dl aria-hidden="true">
          <div data-tone="cut"><dt>Cortando</dt><dd>{shownCut} min</dd></div>
          <div><dt>Todo lo demás</dt><dd>{shown - shownCut} min</dd></div>
          <div><dt>Total</dt><dd>{shown} min</dd></div>
        </dl>
        <p className="sr-text">De {TOTAL} minutos, {CUT} son de corte y {TOTAL - CUT} de todo lo demás.</p>
      </figcaption>
    </figure>
  );
}
