import { useCallback, useEffect, useRef, useState } from 'react'
import { calcular } from './motor'
import type { Entrada, Resultado } from './tipos'

export interface Calculo { entrada: Entrada, resultado: Resultado }

/**
 * Calcula cada vez que cambian las medidas. Mientras llega la respuesta conserva el resultado
 * anterior con alDia = false, para que nadie copie una medida que ya no corresponde.
 */
export const useCalculo = (entrada: Entrada, alResolver: (c: Calculo) => void) => {
  const clave = JSON.stringify(entrada)
  const [calculo, setCalculo] = useState<(Calculo & { clave: string }) | null>(null)
  const [error, setError] = useState(false)
  const [intento, setIntento] = useState(0)
  const avisar = useRef(alResolver)
  avisar.current = alResolver
  const resuelta = useRef('')

  useEffect(() => {
    if (resuelta.current === clave) return // ya calculada al resolver espesor y matriz
    const control = new AbortController()
    const pedida: Entrada = JSON.parse(clave)
    calcular(pedida, control.signal).then((resultado) => {
      if (control.signal.aborted) return
      // El servidor puede ajustar espesor y matriz: la clave es la de la entrada ya resuelta
      const completa = { ...pedida, espesor: resultado.espesor, matriz: resultado.matriz }
      resuelta.current = JSON.stringify(completa)
      setCalculo({ clave: resuelta.current, entrada: completa, resultado })
      setError(false)
      avisar.current({ entrada: completa, resultado })
    }).catch(() => {
      if (!control.signal.aborted) setError(true)
    })
    return () => control.abort()
  }, [clave, intento])

  const reintentar = useCallback(() => setIntento((n) => n + 1), [])
  return { calculo, alDia: calculo?.clave === clave, error, reintentar }
}
