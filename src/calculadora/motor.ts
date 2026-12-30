// /api/calcular se reenvía a calculadora-plegado.vercel.app (vercel.json y vite.config.js).
// Pide el cálculo al servidor para que la tabla no llegue al navegador.
import type { Entrada, Resultado } from './tipos'

export const calcular = async (entrada: Entrada, signal: AbortSignal): Promise<Resultado> => {
  const r = await fetch('/api/calcular', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entrada),
    signal,
  })
  if (!r.ok) throw new Error(`El cálculo ha respondido ${r.status}`)
  return r.json()
}
