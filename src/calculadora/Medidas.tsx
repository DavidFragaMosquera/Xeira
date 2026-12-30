import type { KeyboardEvent } from 'react'
import { MAX_TRAMOS, decimales, longitudValida, numero, pliegueValido, type Cota, type Entrada, type ModoAngulo, type Resultado, type TipoPliegue } from './tipos'
import { FORMAS, aNumero, pliegue, tramo, type Pieza, type PliegueEditado } from './pieza'

interface Props {
  pieza: Pieza
  entrada: Entrada
  resultado?: Resultado
  /** El resultado corresponde a lo que hay escrito */
  alDia: boolean
  cambiar: (c: Partial<Pieza>) => void
  enfocar: (id: string | null) => void
}

const MODOS: [ModoAngulo, string][] = [['interior', 'Interior'], ['plegado', 'De plegado']]
const COTAS: [Cota, string][] = [['vertice', 'Vértice'], ['tangente', 'Tangente']]

const siguienteCampo = (ev: KeyboardEvent<HTMLInputElement>) => {
  if (ev.key !== 'Enter') return
  const campos = Array.from(ev.currentTarget.closest('.filas')?.querySelectorAll('input') ?? [])
  const siguiente = campos[(campos.indexOf(ev.currentTarget) + 1) % campos.length]
  siguiente?.focus()
  siguiente?.select()
}

const Medidas = ({ pieza, entrada, resultado: r, alDia, cambiar, enfocar }: Props) => {
  const { tramos, pliegues, modo, cota } = pieza
  const lleno = tramos.length >= MAX_TRAMOS

  const ponerPliegue = (i: number, c: Partial<PliegueEditado>) =>
    cambiar({ pliegues: pliegues.map((p, j) => (j === i ? { ...p, ...c } : p)) })

  const cambiarTipo = (i: number, tipo: TipoPliegue) => {
    const antes = pliegues[i].tipo
    const valor = tipo === 'aplastado' ? '0' : antes === 'aplastado' ? '90' : pliegues[i].valor
    ponerPliegue(i, { tipo, valor })
  }

  const anadir = (tipo: TipoPliegue) => cambiar({
    tramos: [...tramos, tramo(tipo === 'aplastado' ? '10' : '50')],
    pliegues: [...pliegues, pliegue(tipo === 'aplastado' ? '0' : '90', 1, tipo)],
  })

  const quitar = (i: number) => {
    const sobra = Math.min(i, pliegues.length - 1)
    cambiar({ tramos: tramos.filter((_, j) => j !== i), pliegues: pliegues.filter((_, j) => j !== sobra) })
  }

  // Los ángulos escritos se convierten para que la pieza no cambie
  const cambiarModo = (nuevo: ModoAngulo) => {
    if (nuevo === modo) return
    cambiar({
      modo: nuevo,
      pliegues: pliegues.map((p) => {
        const v = aNumero(p.valor)
        return p.tipo !== 'aplastado' && v !== null && v > 0 && v < 180 ? { ...p, valor: numero(180 - v) } : p
      }),
    })
  }

  const hayAgudo = entrada.pliegues.some((p) => p.tipo === 'plegado' && pliegueValido(p) && (modo === 'interior' ? (p.valor ?? 0) < 90 : (p.valor ?? 0) > 90))

  return (
    <section className="tarjeta medidas" aria-label="Medidas">
      <div className="titulo">
        <h2>Medidas exteriores</h2>
        <div className="grupo">
          {Object.keys(FORMAS).map((f) => (
            <button key={f} type="button" className="boton" aria-label={`Empezar con perfil en ${f}`} onClick={() => cambiar(FORMAS[f]())}>{f}</button>
          ))}
        </div>
      </div>

      <div className="filas">
        {tramos.map((t, i) => {
          const p = pliegues[i]
          const calculado = alDia ? r?.pliegues[i] : undefined
          const mal = !longitudValida(entrada.tramos[i]) || !!(alDia && r?.tramosCortos.includes(i))
          return (
            <div className="fila" key={t.id}>
              <div className="celda">
                <label htmlFor={`L${i}`}>L{i + 1}</label>
                <div className={mal ? 'campo mal' : 'campo'}>
                  <input id={`L${i}`} value={t.valor} inputMode="decimal" autoComplete="off" aria-invalid={mal}
                    onChange={(ev) => cambiar({ tramos: tramos.map((x, j) => (j === i ? { ...x, valor: ev.target.value } : x)) })}
                    onFocus={() => enfocar(`L${i}`)} onBlur={() => enfocar(null)} onKeyDown={siguienteCampo} />
                  <span>mm</span>
                </div>
                <button type="button" className="quitar" disabled={tramos.length <= 2} aria-label={`Quitar tramo L${i + 1}`} title={`Quitar tramo L${i + 1}`} onClick={() => quitar(i)}>
                  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                </button>
              </div>
              {p && (
                <div className="celda pliegue">
                  <label htmlFor={`A${i}`} title={p.tipo === 'aplastado' ? 'Luz interior del aplastado' : 'Ángulo'}>A{i + 1}</label>
                  <div className={pliegueValido(entrada.pliegues[i]) ? 'campo' : 'campo mal'}>
                    <input id={`A${i}`} value={p.valor} inputMode="decimal" autoComplete="off" aria-invalid={!pliegueValido(entrada.pliegues[i])}
                      onChange={(ev) => ponerPliegue(i, { valor: ev.target.value })}
                      onFocus={() => enfocar(`A${i}`)} onBlur={() => enfocar(null)} onKeyDown={siguienteCampo} />
                    <span>{p.tipo === 'aplastado' ? 'mm' : '°'}</span>
                  </div>
                  <select value={p.tipo} aria-label={`Tipo de pliegue A${i + 1}`} onChange={(ev) => cambiarTipo(i, ev.target.value as TipoPliegue)}>
                    <option value="plegado">Plegado</option>
                    <option value="fresado">Fresado</option>
                    <option value="aplastado">Aplastado</option>
                  </select>
                  <div className="nota">
                    {calculado && pliegueValido(entrada.pliegues[i]) && (
                      <>
                        <div>−{decimales(calculado.descuento, 2)}</div>
                        {calculado.k !== null && <div className="k">K {numero(calculado.k)}</div>}
                      </>
                    )}
                  </div>
                  <button type="button" className="sentido"
                    aria-label={`A${i + 1} pliega hacia ${p.sentido > 0 ? 'arriba' : 'abajo'}. Cambiar sentido`} title="Cambiar sentido"
                    onClick={() => ponerPliegue(i, { sentido: p.sentido > 0 ? -1 : 1 })}>
                    <svg className={p.sentido > 0 ? '' : 'abajo'} width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14V3M3 8l5-5 5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="grupo anadir">
        <button type="button" className="boton suave" disabled={lleno} onClick={() => anadir('plegado')}>+ Plegado</button>
        <button type="button" className="boton suave" disabled={lleno} onClick={() => anadir('fresado')}>+ Fresado</button>
        <button type="button" className="boton suave" disabled={lleno} onClick={() => anadir('aplastado')}>+ Aplastado</button>
      </div>

      <div className="ajustes">
        <div className="grupo">
          <span>Ángulo</span>
          {MODOS.map(([v, texto]) => (
            <button key={v} type="button" className="boton opcion" aria-pressed={v === modo} onClick={() => cambiarModo(v)}>{texto}</button>
          ))}
        </div>
        {hayAgudo && (
          <div className="grupo">
            <span>Cota a</span>
            {COTAS.map(([v, texto]) => (
              <button key={v} type="button" className="boton opcion" aria-pressed={v === cota} onClick={() => cambiar({ cota: v })}>{texto}</button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default Medidas
