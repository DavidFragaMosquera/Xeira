# Xeira

**El láser cortó 13 minutos. ¿Y los otros 18?**

Xeira ([ˈʃejɾa]) es, en gallego, el trabajo de una jornada. También es el puesto digital de un operario de corte láser:
con un toque por fase, mide todo el ciclo de una chapa, no solo el inicio y el fin del corte.

![Portada: la célula en marcha y el reparto de los 31 minutos de una chapa](docs/img/portada.png)

**[Probar la demo](https://xeira-one.vercel.app/)**: no hace falta registrarse y puedes tocarlo todo.

## Qué resuelve

Traer la chapa, cargarla, resolver una parada, descargarla: ese trabajo casi nunca queda apuntado. Xeira lo registra
mientras se hace y lo convierte en tiempos reales por pedido, programa y chapa.

- **El operario decide.** La cola propone un orden y sube lo urgente, pero él puede cambiarlo.
- **Un solo botón principal por carro**, con lo siguiente que toca hacer.
- **Cada chapa, con su lote**, y ninguna parada sin motivo.
- **Equivocarse no rompe nada:** un toque se deshace y una hora se corrige.

| El puesto | Los tiempos |
|---|---|
| ![Puesto con los dos carros, la cola y el material](docs/img/puesto.png) | ![Tabla de tiempos por pedido, CNC y fase](docs/img/tiempos.png) |

La primera vez, un tutorial guiado enseña a cortar una chapa completa; después hay temas cortos sobre urgencias,
nesting y piezas perdidas. Funciona en ordenador, tablet y móvil, con modo claro y oscuro.

## Probarla

Hace falta Node.js 20 o superior.

```bash
npm install
npm run dev     # normalmente en http://localhost:5173
```

`npm test` pasa las pruebas y `npm run build` prepara la versión para publicar. Para abrirla en una tablet de la misma
red: `npm run dev -- --host`.

## Cómo está hecha

React y Vite, sin servidor. Cada toque se guarda como un **evento** con su hora, y las colas, los carros y los tiempos se
calculan aplicando esos eventos en orden:

```js
{ type: 'load', car: 'A', job: 'CNC_00275', t: 1766750000000 }
```

Por eso se puede deshacer un toque o corregir una hora y todo vuelve a cuadrar. La lógica está separada de las pantallas
(`src/mes/domain/`) y tiene sus propias pruebas.

Las pantallas, las reglas, cómo se mide cada fase y la estructura del código están en la **[guía completa](docs/guia.md)**.

## Estado

Es un proyecto personal y un piloto para probar en planta. **Todos los datos (CNC, pedidos, clientes, lotes y nesting)
son ficticios.** Los registros se quedan en el navegador de cada dispositivo y todavía no se conecta a la máquina, al
almacén ni a Lantek.

La calculadora de plegado incluida es la interfaz de otro proyecto mío,
[calculadora-plegado](https://calculadora-plegado.vercel.app/), y necesita conexión.

## Autor y licencia

**David Fraga Mosquera** · [LinkedIn](https://www.linkedin.com/in/david-fraga-mosquera/) · [GitHub](https://github.com/DavidFragaMosquera)

© 2026. El código está a la vista como muestra de trabajo; no es software libre. Condiciones en [LICENSE](LICENSE).
