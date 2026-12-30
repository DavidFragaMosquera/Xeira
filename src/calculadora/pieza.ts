import type { Cota, Material, ModoAngulo, TipoPliegue } from './tipos'

// Los valores se guardan como texto para respetar lo que se está escribiendo ("12," o vacío)
export interface TramoEditado { id: number, valor: string }
export interface PliegueEditado { id: number, tipo: TipoPliegue, valor: string, sentido: 1 | -1 }

export interface Pieza {
  material: Material
  espesor: number
  matriz: number | null
  tramos: TramoEditado[]
  pliegues: PliegueEditado[]
  modo: ModoAngulo
  cota: Cota
}

let ultimoId = 0
export const tramo = (valor: string): TramoEditado => ({ id: ++ultimoId, valor })
export const pliegue = (valor: string, sentido: 1 | -1 = 1, tipo: TipoPliegue = 'plegado'): PliegueEditado => ({ id: ++ultimoId, tipo, valor, sentido })

export const aNumero = (texto: string): number | null => {
  const t = texto.trim().replace(',', '.')
  const v = Number(t)
  return t === '' || !Number.isFinite(v) ? null : v
}

export const FORMAS: Record<string, () => Pick<Pieza, 'tramos' | 'pliegues'>> = {
  L: () => ({ tramos: ['50', '50'].map(tramo), pliegues: [pliegue('90')] }),
  U: () => ({ tramos: ['50', '50', '50'].map(tramo), pliegues: [pliegue('90'), pliegue('90')] }),
  Z: () => ({ tramos: ['50', '50', '50'].map(tramo), pliegues: [pliegue('90'), pliegue('90', -1)] }),
  Omega: () => ({
    tramos: ['25', '50', '60', '50', '25'].map(tramo),
    pliegues: [pliegue('90'), pliegue('90', -1), pliegue('90', -1), pliegue('90')],
  }),
}

export const PIEZA_INICIAL: Pieza = { material: 'Aluminio', espesor: 1.5, matriz: 0, ...FORMAS.U(), modo: 'interior', cota: 'vertice' }
