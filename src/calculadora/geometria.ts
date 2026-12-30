import { decimales, numero, type Entrada, type Resultado } from './tipos'

export const ANCHO = 760
export const ALTO = 320

type Punto = [number, number]
interface Parte { id: string, puntos: Punto[], normal: Punto, texto: string, esTramo: boolean }

export interface Etiqueta { id: string, texto: string, esTramo: boolean, izquierda: number, arriba: number, dx: number, dy: number }
export interface Marca { texto: string, izquierda: number, segundaFila: boolean }
export interface Dibujo {
  trazo: string
  trazos: Record<string, string>
  grosor: number
  etiquetas: Etiqueta[]
  marcas: Marca[]
  acortado: boolean
}

/** Sección del perfil a escala y posición de los pliegues en la chapa. Solo con un resultado válido */
export const dibujar = (e: Entrada, r: Resultado): Dibujo => {
  const T = r.espesor
  const tramos = e.tramos.map((l) => l ?? 0)
  const rectos = tramos.map((l, i) => l - (r.pliegues[i - 1]?.retroceso ?? 0) - (r.pliegues[i]?.retroceso ?? 0))

  // Los tramos muy largos se acortan solo en el dibujo, y el más largo va en horizontal
  const tope = Math.max(4 * Math.min(...tramos), 40, 12 * T)
  const vistos = rectos.map((l) => (l > tope ? tope * (1 + 0.3 * Math.log(l / tope)) : l))
  const base = tramos.indexOf(Math.max(...tramos))
  let x = 0
  let y = 0
  let rumbo = 0
  for (let i = 0; i < base; i++) rumbo -= (e.pliegues[i].sentido * r.pliegues[i].angulo * Math.PI) / 180

  const partes: Parte[] = []
  tramos.forEach((l, i) => {
    const inicio: Punto = [x, y]
    x += vistos[i] * Math.cos(rumbo)
    y -= vistos[i] * Math.sin(rumbo)
    partes.push({ id: `L${i}`, puntos: [inicio, [x, y]], normal: [Math.sin(rumbo), Math.cos(rumbo)], texto: numero(l), esTramo: true })
    const p = r.pliegues[i]
    if (!p) return
    const { sentido, valor } = e.pliegues[i]
    const angulo = (p.angulo * Math.PI) / 180
    const radio = p.radio + T / 2
    const puntos: Punto[] = [[x, y]]
    const medio = rumbo + (sentido * angulo) / 2
    for (let j = 1; j <= 24; j++) {
      const sig = rumbo + (sentido * angulo) / 24
      x += radio * sentido * (Math.sin(sig) - Math.sin(rumbo))
      y += radio * sentido * (Math.cos(sig) - Math.cos(rumbo))
      rumbo = sig
      puntos.push([x, y])
    }
    const grados = `${numero(valor ?? 0)}°`
    partes.push({
      id: `A${i}`, puntos, normal: [sentido * Math.sin(medio), sentido * Math.cos(medio)], esTramo: false,
      texto: p.tipo === 'aplastado' ? 'aplastado' : p.tipo === 'fresado' ? `${grados} fresado` : grados,
    })
  })

  const todos = partes.flatMap((p) => p.puntos)
  const xs = todos.map((p) => p[0])
  const ys = todos.map((p) => p[1])
  const x0 = Math.min(...xs)
  const x1 = Math.max(...xs)
  const y0 = Math.min(...ys)
  const y1 = Math.max(...ys)
  const escala = Math.min(560 / Math.max(x1 - x0, 1), 200 / Math.max(y1 - y0, 1), 14)
  const X = (v: number) => ANCHO / 2 + (v - (x0 + x1) / 2) * escala
  const Y = (v: number) => ALTO / 2 + (v - (y0 + y1) / 2) * escala
  const grosor = Math.max(3, T * escala)
  const camino = (puntos: Punto[]) => puntos.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join(' ')

  const etiquetas = partes.map((p, j): Etiqueta => {
    const [a, b] = p.puntos
    const centro: Punto = p.esTramo ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : p.puntos[12]
    let [nx, ny] = p.normal
    const px = X(centro[0])
    const py = Y(centro[1])
    if (p.esTramo) {
      // Junto a un aplastado, la cota va por fuera; si no, por el lado más alejado del centro
      const i = j / 2
      const vecino = [i - 1, i].find((k) => r.pliegues[k]?.tipo === 'aplastado')
      if (vecino !== undefined) {
        nx *= e.pliegues[vecino].sentido
        ny *= e.pliegues[vecino].sentido
      } else if (nx * (px - ANCHO / 2) + ny * (py - ALTO / 2) < -1) {
        nx = -nx
        ny = -ny
      }
    }
    const largo = !p.esTramo && r.pliegues[(j - 1) / 2].tipo !== 'plegado'
    return {
      id: p.id, texto: p.texto, esTramo: p.esTramo,
      izquierda: ((px + (nx * grosor) / 2) / ANCHO) * 100,
      arriba: ((py + (ny * grosor) / 2) / ALTO) * 100,
      dx: nx * (15 + (largo ? 34 : 13) * Math.abs(nx)),
      dy: ny * 15,
    }
  })

  let recorrido = 0
  let anterior = -99
  let segundaFila = false
  const marcas = r.pliegues.map((p, i): Marca => {
    recorrido += rectos[i]
    const centro = recorrido + p.desarrollo / 2
    recorrido += p.desarrollo
    const izquierda = (centro / r.total) * 100
    segundaFila = izquierda - anterior < 7 ? !segundaFila : false
    anterior = izquierda
    return { texto: decimales(centro, 1), izquierda, segundaFila }
  })

  return {
    trazo: camino(todos),
    trazos: Object.fromEntries(partes.map((p) => [p.id, camino(p.puntos)])),
    grosor, etiquetas, marcas, acortado: rectos.some((l) => l > tope),
  }
}
