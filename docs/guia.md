# Guía de Xeira

Cómo funciona por dentro y por fuera. Para una vista rápida está el [README](../README.md).

1. [Probar una jornada real](#probar-una-jornada-real)
2. [El tutorial para quien visita](#el-tutorial-para-quien-visita)
3. [Las pantallas](#las-pantallas)
4. [El ciclo de una chapa](#el-ciclo-de-una-chapa)
5. [Reglas de negocio](#reglas-de-negocio)
6. [Cómo se miden los tiempos](#cómo-se-miden-los-tiempos)
7. [Exportar a Excel](#exportar-a-excel)
8. [Cómo está hecha](#cómo-está-hecha)
9. [Calculadora de plegado](#calculadora-de-plegado)
10. [Límites y siguientes pasos](#límites-y-siguientes-pasos)

## Probar una jornada real

En **Vista → Jornada en blanco** se borra el turno de ejemplo y se empieza de cero.

- Al acabar el día, **Vista → Cerrar turno**: los tiempos se paran y la noche no cuenta.
- Al volver, **Empezar turno**: lo que estaba a medias sigue donde estaba.
- Antes de reiniciar, **Tiempos → Exportar CSV** si quieres conservar los registros.

## El tutorial para quien visita

En la primera visita se abre una portada con la célula en marcha y tres caminos: **Corta tu primera chapa**
(el tutorial), **Probar la demo** y **Wiki** (qué mide, para quién y por qué existe). Tocando «Xeira» arriba a la izquierda se vuelve a ella.
En una **Jornada en blanco** no aparece sola, para no interrumpir a quien está trabajando.

Cada vista tiene su dirección, así que funciona el botón «atrás» y se puede enlazar: `/#portada`, `/#wiki` y
`/#puesto`.

En la animación, el operario elige un CNC de la cola con los dos carros vacíos, trae la chapa, la carga en el carro A,
la corta, resuelve una parada y la descarga. Mientras corta el A, prepara el B. Elegir el CNC no cuenta en el ciclo.
Los dos carros entran y salen por el mismo lado, en dos niveles. La línea de tiempo se puede parar y arrastrar.

La chapa de la portada (31 minutos, 13 de corte) es la misma que se corta en el tutorial. Sus tiempos están en
`cycle.js` y una prueba comprueba que coinciden con los que calcula la aplicación.

El tutorial empieza en **Trabajos** y sigue una chapa urgente completa, con una avería por el medio. Son cuatro partes
cortas (el plan, la chapa, el corte y las piezas) y un resultado: se toca el botón marcado y la guía explica para qué
sirve. Al final, **Tiempos** enseña lo que han dejado esos toques, con la planificación aparte.

- El botón **?** lo abre en cualquier momento. No cierra la guía: para eso está **Salir del tutorial**.
  Con el recorrido ya hecho, **?** abre la lista de temas.
- El contador empieza de nuevo en cada parte.
- **Atrás** repite un paso y **Hazlo por mí** lo da solo.
- Es una simulación: ocurre en memoria, **no toca los registros del turno** y los minutos que pasan son inventados.

Al terminar, **Seguir aprendiendo** ofrece temas cortos: urgencias y avisos, el nesting y sus piezas, y piezas perdidas.
También se abren desde la sección Tutoriales de la wiki. Cada tema empieza con la pantalla ya preparada. En el de piezas
perdidas, el aviso a oficina técnica y el CNC de recuperación forman parte de la práctica: la aplicación aún no los envía.

Está en `src/mes/tour/`: `Landing.jsx` es la portada, `Wiki.jsx` la wiki, `Cell.jsx` y `Worker.jsx`
el dibujo animado, y `steps.js` tiene los textos, el orden de los pasos y las fases. Los temas están en `lessons.js`.
Usa la misma lógica que el turno real; los componentes solo llevan una marca `data-tour` en los botones que la
guía señala. Una prueba recorre el guion entero, y otra la preparación de cada tema, para que no se rompan al cambiar la lógica.

## Las pantallas

### Puesto

La pantalla de trabajo.

- **Material**: las dos estaciones (EST-01, EST-02) y la carga manual. «Ha llegado» cuando entra el palé;
  «Devolver» para mandarlo de vuelta.
- **Carros A y B**: un solo botón principal con lo siguiente que hay que hacer.
- **Carro libre**: pregunta «¿Qué cargas?» con los CNC de la cola que tienen material. Los **urgentes** salen
  marcados en rojo con su aviso, y si un urgente no tiene material en estación también se avisa.
- **Tu cola** (izquierda): orden de trabajo. Se reordena arrastrando los puntitos (o con las flechas del teclado)
  y con «Ordenar». Si un CNC está en un carro, una etiqueta dice en cuál y qué está haciendo.

El color dice el estado del carro:

| Color | Estado |
|---|---|
| Verde | Cortando |
| Azul | Por descargar, descargando, confirmar |
| Rojo | Parado |
| Naranja | Cargando o listo para cortar |
| Gris | Libre |

### Trabajos

Lista de CNC pendientes: pedido, material, referencia de chapa, chapas que faltan, tiempo estimado y avisos.
Filtro por material, búsqueda y «Ordenar». Un trabajo se manda a la cola con «A la cola» o arrastrándolo.
Cuando falta sitio (tablet, móvil o letra grande), la tabla se convierte en tarjetas y el botón sigue a la vista.

### Ficha del CNC

Se abre tocando un CNC. Muestra el nesting con las piezas y sus referencias y permite:

- cambiar el **aviso** (viene de oficina técnica; queda indicado si lo cambió el operario);
- marcarlo como **urgente**, indicando quién lo ordena (jefe de taller, oficina técnica o el operario);
- quitarlo de la cola.

### Tiempos

Resumen de la última hora (cuánto ha cortado la máquina y cuánto ha estado vacía) y una tabla desplegable
**pedido → CNC → chapa**.

### Vista

Tamaño de letra, modo claro u oscuro y gestión del turno.

## El ciclo de una chapa

1. **Traer material** — se elige el palé (y con él, el lote). Termina con «Ha llegado».
2. **Carga** — «Cargar CNC_x». Termina con «Carga terminada» (opcional) o al empezar a cortar.
3. **Corte** — «Empezar corte» si la máquina está vacía; si el otro carro está cortando, entra solo cuando
   aquel termina.
4. **Parada** (si ocurre) — «Parar», elegir o escribir la causa y «Seguir cortando» o «Sacar carro».
5. **Espera de descarga** — automática desde «Corte terminado».
6. **Descarga** — «Empezar descarga» y «Descarga terminada» (todas las piezas descargadas y paletizadas).
7. **Confirmar** — chapas cortadas, piezas perdidas y «Validar». No cuenta como tiempo aparte.

## Reglas de negocio

- **Lote obligatorio.** Viene con el palé; no se escribe. Un palé tiene un único lote y no se mezclan.
- Si hay dos palés válidos, **el operario elige el lote**.
- El material que no está en el STOPA va por **carga manual** (toro y ventosas) y su tiempo se mide igual.
- Un CNC con varias chapas **sigue en la cola** hasta validar la última (por ejemplo, 2/10).
- El mismo CNC puede estar en los dos carros a la vez.
- Un urgente **sube el primero**, pero el operario puede volver a ordenarlo.
- Una parada **no se puede cerrar sin causa**.
- Si la máquina ha estado vacía **10 minutos o más**, se pregunta el motivo (se puede saltar).
- **No hay botón de descanso**: el tiempo muerto se registra solo.
- Lo que queda a medias lo termina el compañero o se queda en pausa.
- Las **piezas perdidas** se anotan con cantidad, pieza y motivo, para que oficina técnica pueda reprogramarlas.

## Cómo se miden los tiempos

| Fase | Desde | Hasta |
|---|---|---|
| Traer material | pedirlo | «Ha llegado» |
| Carga | «Cargar» | «Carga terminada» o empezar el corte |
| Esperas | carga terminada / corte terminado | empezar corte / empezar descarga |
| Corte | entra en máquina | «Corte terminado» |
| Paradas | «Parar» | «Seguir cortando» o «Sacar carro» |
| Descarga | «Empezar descarga» | «Descarga terminada» |

- **≈ en Carga**: no se pulsó «Carga terminada», así que ese tiempo incluye también la espera.
- **Total ciclo**: tiempo de reloj desde que se trae el material hasta que se descarga. Si dos chapas avanzan a la
  vez, el solape cuenta una sola vez, así que puede ser menor que la suma de las fases.
- Los ratos entre fases en los que no hay nada abierto (por ejemplo, palé ya en estación pero sin cargar) no
  cuentan en el total del CNC.
- **Estimado**: minutos por chapa del CNC multiplicados por las chapas que han entrado a cortar.

**Planificación:** desde que se abre Trabajos hasta el último cambio hecho allí (cola, orden, urgencia o aviso). Se
guarda aparte de los eventos, así que no suma al ciclo y «Deshacer» no la borra.

## Exportar a Excel

**Tiempos → Exportar CSV** genera un archivo con separador `;` y coma decimal, listo para Excel en español.
Cada fila es un tramo de tiempo (o un hueco de máquina vacía, o una pieza perdida) con fecha, hora de inicio y
fin, minutos, pedido, CNC, chapa, lote, puesto, fase, motivo y operario.

## Cómo está hecha

React 18, Vite 4 y React Router, con CSS propio. Sin servidor: funciona entera en el navegador.

### Eventos

Cada toque se guarda como un evento, por ejemplo:

```js
{ type: 'load', car: 'A', job: 'CNC_00275', t: 1766750000000 }
```

El estado (colas, carros, estaciones, tiempos) **no se guarda**: se calcula aplicando los eventos en orden. Gracias
a eso:

- **Deshacer** es quitar el último evento;
- **Fue antes** es corregir su hora (se conserva la original);
- al recargar no se pierde nada;
- el día que haya servidor, basta con enviarle los eventos.

Un evento que no tiene sentido (cortar con la máquina ocupada, cargar un carro lleno) se rechaza.

| Evento | Qué registra |
|---|---|
| `material`, `arrived`, `returnPallet` | pedir, recibir y devolver un palé |
| `load`, `loaded` | carga |
| `cutStart`, `stop`, `resume`, `cutEnd` | corte y paradas |
| `unloadStart`, `unloadEnd`, `validate` | descarga y confirmación |
| `queueAdd`, `queueRemove`, `reorder` | cola y orden |
| `aviso`, `priority` | cambios en un CNC |
| `gapReason` | motivo de máquina vacía |
| `shiftEnd`, `shiftStart` | cerrar y empezar turno |

### Carpetas

```
src/
  App.jsx                rutas
  index.css              punto de partida común de estilos
  mes/
    domain/              lógica sin pantalla (se prueba sola)
      reducer.js         aplica cada evento
      state.js           estado de partida
      queries.js         preguntas sobre el estado
      sort.js            «Ordenar»
      times.js           cálculo de tiempos
      csv.js             exportación
      data.js            datos ficticios
      seed.js            turno de ejemplo
    ui/                  pantallas y estilos (mes.css)
      store.js           guarda los eventos en el navegador
    tour/                tutorial guiado
  calculadora/           calculadora de plegado (solo la interfaz)
tests/mes.test.js        pruebas
```

## Calculadora de plegado

El icono de calculadora de la cabecera abre una ventana para comprobar el desarrollo de una pieza antes de cortarla.
`src/calculadora/` es la interfaz de mi proyecto [calculadora-plegado](https://calculadora-plegado.vercel.app/), con los colores de Xeira.
El cálculo y la tabla de plegado no están en este repositorio: se piden a `/api/calcular`, que `vercel.json`
(en producción) y `vite.config.js` (en local) reenvían a ese proyecto. **Necesita conexión a internet**; el resto de la
aplicación no.

## Límites y siguientes pasos

- Datos, nesting y piezas **de ejemplo**; no hay importación desde Lantek.
- Los registros viven **en el navegador de cada dispositivo**: borrar los datos del navegador los borra.
  No hay copia en servidor ni se comparten entre equipos.
- Operario fijo (`OP-001`), sin acceso con usuario.
- Todas las fases se marcan a mano.
- No hay gestión de retales.
- No se pueden crear trabajos desde la aplicación.
- Sin probar todavía en un iPad o una tablet físicos.

### Siguientes pasos

1. Probar una jornada completa y ajustar lo que estorbe.
2. Servidor y base de datos (propuesta: Supabase) con acceso por código de operario, sin nombres reales.
3. Importar trabajos desde Lantek (Excel o CSV) y mostrar el nesting real.
4. Incidencias de piezas perdidas para oficina técnica.
5. Retales con su identificador de Lantek.
6. Registrar fases automáticamente desde la máquina.
