import { useMemo, useState } from 'react'
import Medidas from './Medidas'
import Perfil from './Perfil'
import Seleccion from './Seleccion'
import { decimales, longitudValida, numero, type Entrada } from './tipos'
import { dibujar } from './geometria'
import { PIEZA_INICIAL, aNumero, type Pieza } from './pieza'
import { useCalculo } from './useCalculo'

interface Props { tema: 'claro' | 'oscuro', cerrar: () => void }

const Calculadora = ({ tema, cerrar }: Props) => {
  const [pieza, setPieza] = useState<Pieza>(PIEZA_INICIAL)
  const [foco, setFoco] = useState<string | null>(null)
  const [copiado, setCopiado] = useState<string | null>(null)

  const entrada = useMemo<Entrada>(() => ({
    material: pieza.material,
    espesor: pieza.espesor,
    matriz: pieza.matriz,
    tramos: pieza.tramos.map((t) => aNumero(t.valor)),
    pliegues: pieza.pliegues.map((p) => ({ tipo: p.tipo, valor: aNumero(p.valor), sentido: p.sentido })),
    modo: pieza.modo,
    cota: pieza.cota,
  }), [pieza])

  // Al cambiar de material o espesor, el cálculo elige la matriz y aquí se queda fijada
  const { calculo, alDia, error, reintentar } = useCalculo(entrada, ({ resultado }) => {
    setPieza((p) => (p.espesor === resultado.espesor && p.matriz === resultado.matriz
      ? p : { ...p, espesor: resultado.espesor, matriz: resultado.matriz }))
  })

  const cambiar = (cambios: Partial<Pieza>) => {
    setCopiado(null)
    setPieza((p) => ({ ...p, ...cambios }))
  }

  const r = calculo?.resultado
  const medidasIncompletas = entrada.tramos.some((l) => !longitudValida(l))
  const dibujo = useMemo(() => (calculo?.resultado.valido ? dibujar(calculo.entrada, calculo.resultado) : null), [calculo])
  const longitud = r?.valido && !medidasIncompletas ? decimales(r.total, 2) : '–'
  const sePuedeCopiar = alDia && !error && !!r?.valido

  const copiar = async (que: string, texto: string) => {
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(que)
    } catch {
      setCopiado(null)
    }
  }

  const ficha = () => {
    if (!r || !dibujo) return ''
    const m = r.matrices[r.matriz]
    const medidas = pieza.tramos.map((t, i) => {
      const p = pieza.pliegues[i]
      if (!p) return t.valor
      if (p.tipo === 'aplastado') return `${t.valor} / aplastado luz ${p.valor} ${p.sentido > 0 ? 'arriba' : 'abajo'} / `
      return `${t.valor} / ${p.valor}°${p.tipo === 'fresado' ? ' fresado' : ''} ${p.sentido > 0 ? 'arriba' : 'abajo'} / `
    }).join('')
    return [
      `${pieza.material} ${numero(r.espesor)} mm, matriz ${m.nombre} (V ${m.v})`,
      `Medidas exteriores: ${medidas} (${pieza.modo === 'interior' ? 'ángulos interiores' : 'ángulos de plegado'})`,
      `Longitud de corte: ${longitud} mm`,
      `Centro de pliegues desde L1: ${dibujo.marcas.map((k) => k.texto).join(' / ')} mm`,
    ].join('\n')
  }

  const avisos = r?.avisos ?? []

  return (
    <div className="app" data-tema={tema}>
      <header className="cabecera">
        <h1>Calculadora de plegado</h1>
        <div className="grupo">
          <button type="button" className="boton panel" onClick={() => {
            setFoco(null)
            cambiar({ tramos: PIEZA_INICIAL.tramos, pliegues: PIEZA_INICIAL.pliegues })
          }}>Pieza nueva</button>
          <button type="button" className="boton panel icono" aria-label="Cerrar la calculadora" title="Cerrar" onClick={cerrar}>
            <svg width="16" height="16" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
        </div>
      </header>

      <Seleccion pieza={pieza} resultado={r} cambiar={cambiar} />

      <div className="cuerpo">
        <Medidas pieza={pieza} entrada={entrada} resultado={r} alDia={alDia} cambiar={cambiar} enfocar={setFoco} />

        <div className="derecha">
          <section className="resultado" aria-label="Resultado">
            <div aria-live="polite">
              <h2>Longitud de corte</h2>
              <div className={alDia ? 'longitud' : 'longitud pendiente'}>{longitud} <span>mm</span></div>
            </div>
            <div className="acciones">
              <div className="desglose">
                {r?.valido ? `${numero(r.suma)} de medidas, menos ${decimales(r.descuento, 2)} de pliegues` : r ? 'Revisa las medidas' : 'Calculando'}
              </div>
              <div className="grupo">
                <button type="button" className="boton" disabled={!sePuedeCopiar} onClick={() => copiar('medida', longitud)}>
                  {copiado === 'medida' ? 'Copiado' : 'Copiar medida'}
                </button>
                <button type="button" className="boton solo-pc" disabled={!sePuedeCopiar} onClick={() => copiar('ficha', ficha())}>
                  {copiado === 'ficha' ? 'Copiado' : 'Copiar ficha'}
                </button>
              </div>
            </div>
          </section>

          {error ? (
            <div className="aviso" role="alert">
              <div>No se ha podido calcular. Comprueba la conexión y vuelve a intentarlo.</div>
              <button type="button" className="boton" onClick={reintentar}>Reintentar</button>
            </div>
          ) : avisos.length > 0 && (
            <div className="aviso" role="status">
              <div>{avisos.slice(0, 2).join(' ')}{avisos.length > 2 && ` Hay ${avisos.length - 2} avisos más.`}</div>
              {r && r.alternativa !== null && (
                <button type="button" className="boton" onClick={() => cambiar({ matriz: r.alternativa })}>
                  Usar {r.matrices[r.alternativa].nombre}
                </button>
              )}
            </div>
          )}

          <Perfil dibujo={dibujo} foco={foco} hayResultado={!!r} />
        </div>
      </div>
    </div>
  )
}

export default Calculadora
