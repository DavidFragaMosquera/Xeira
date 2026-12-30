// Copia de calculadora-plegado (nucleo/tipos.ts). El cálculo y la tabla viven en su servidor.
// Aquí no puede haber ningún dato de la tabla de plegado.

export const MATERIALES = ['Hierro', 'Inoxidable', 'Aluminio', 'S700MC', 'Latón', 'Estriada'] as const
export type Material = (typeof MATERIALES)[number]

export const MAX_TRAMOS = 10

export type TipoPliegue = 'plegado' | 'fresado' | 'aplastado'
export type ModoAngulo = 'interior' | 'plegado'
export type Cota = 'vertice' | 'tangente'

export interface Pliegue {
  tipo: TipoPliegue
  /** Ángulo en grados o, en un aplastado, luz interior en mm. null si está vacío o no es un número */
  valor: number | null
  sentido: 1 | -1
}

export interface Entrada {
  material: Material
  espesor: number
  /** Posición de la matriz en la lista; null para que se elija la primera que valga */
  matriz: number | null
  tramos: (number | null)[]
  pliegues: Pliegue[]
  modo: ModoAngulo
  cota: Cota
}

export interface PliegueCalculado {
  tipo: TipoPliegue
  /** Ángulo de plegado en grados (180 - interior) */
  angulo: number
  radio: number
  /** Lo que el pliegue quita a cada tramo contiguo, medido por fuera */
  retroceso: number
  desarrollo: number
  descuento: number
  k: number | null
}

export interface MatrizCalculada {
  nombre: string
  v: number
  pestana: number
  saltoZ: number
  angMin: number
  largoMax: number | null
  /** Longitud de corte con esta matriz; null si las medidas no son válidas */
  corte: number | null
  /** Motivos por los que no vale para la pieza */
  problemas: string[]
}

export interface Resultado {
  espesores: number[]
  espesor: number
  matriz: number
  matrices: MatrizCalculada[]
  /** Hay longitud de corte: medidas correctas y tramos más largos que el pliegue */
  valido: boolean
  suma: number
  descuento: number
  total: number
  pliegues: PliegueCalculado[]
  /** Tramos por debajo del mínimo de la matriz elegida */
  tramosCortos: number[]
  avisos: string[]
  /** Otra matriz que sí vale cuando la elegida no; null si no hay */
  alternativa: number | null
}

export const longitudValida = (v: number | null): v is number => v !== null && Number.isFinite(v) && v > 0

export const pliegueValido = (p: Pliegue): boolean =>
  p.valor !== null && Number.isFinite(p.valor) && (p.tipo === 'aplastado' ? p.valor >= 0 : p.valor > 0 && p.valor < 180)

export const decimales = (v: number, n: number): string => v.toFixed(n).replace('.', ',')
export const numero = (v: number): string => String(Math.round(v * 1000) / 1000).replace('.', ',')
