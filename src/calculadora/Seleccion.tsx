import { MATERIALES, decimales, numero, type Resultado } from './tipos'
import type { Pieza } from './pieza'

interface Props { pieza: Pieza, resultado?: Resultado, cambiar: (c: Partial<Pieza>) => void }

const diferencia = (corte: number, elegida: number): string => {
  const d = (Math.round(corte * 100) - Math.round(elegida * 100)) / 100
  if (d === 0) return 'Igual'
  return `${d > 0 ? '+' : '−'}${decimales(Math.abs(d), 2)}`
}

const Seleccion = ({ pieza, resultado: r, cambiar }: Props) => {
  const corteElegido = r ? r.matrices[r.matriz].corte : null
  return (
    <section className="tarjeta seleccion" aria-label="Material, espesor y matriz">
      <div className="opciones">
        <div className="rotulo">Material</div>
        <div className="grupo">
          {MATERIALES.map((m) => (
            <button key={m} type="button" className="boton opcion" aria-pressed={m === pieza.material} onClick={() => cambiar({ material: m, matriz: null })}>{m}</button>
          ))}
        </div>
      </div>
      <div className="opciones">
        <div className="rotulo">Espesor (mm)</div>
        <div className="grupo">
          {r?.espesores.map((e) => (
            <button key={e} type="button" className="boton opcion corta" aria-pressed={e === pieza.espesor} onClick={() => cambiar({ espesor: e, matriz: null })}>{numero(e)}</button>
          ))}
        </div>
      </div>
      <div className="matrices">
        {r?.matrices.map((m, i) => {
          const elegida = i === r.matriz
          return (
            <button key={i} type="button" className="matriz opcion" aria-pressed={elegida} onClick={() => cambiar({ matriz: i })}>
              <span className="linea">
                <b>{m.nombre}</b> <span>V {m.v}</span>
                <span className={m.problemas.length ? 'estado mal' : 'estado'}>
                  {m.problemas.length ? m.problemas[0] + (m.problemas.length > 1 ? ' y más' : '') : 'Vale'}
                </span>
              </span>
              <span className="detalle">
                Pestaña {numero(m.pestana)}, salto Z {numero(m.saltoZ)}, hasta {m.angMin}°{m.largoMax !== null && `, L < ${m.largoMax}`}
              </span>
              <span className="linea">
                <b>Corte {m.corte === null ? '–' : `${decimales(m.corte, 2)} mm`}</b>
                <span className="diferencia">{!elegida && m.corte !== null && corteElegido !== null && diferencia(m.corte, corteElegido)}</span>
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

export default Seleccion
