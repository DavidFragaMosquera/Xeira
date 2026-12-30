import { ALTO, ANCHO, type Dibujo } from './geometria'

interface Props { dibujo: Dibujo | null, foco: string | null, hayResultado: boolean }

const Perfil = ({ dibujo: d, foco, hayResultado }: Props) => (
  <>
    <section className="tarjeta perfil" aria-label="Perfil plegado">
      <div className="titulo-nota">
        <h2>Perfil</h2>
        {d?.acortado && <span>Tramos largos acortados en el dibujo</span>}
      </div>
      <div className="dibujo">
        {!d && hayResultado && <p>Corrige las medidas para ver el dibujo</p>}
        {d && (
          <div className="lienzo">
            <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} role="img" aria-label="Sección del perfil a escala">
              <path d={d.trazo} fill="none" stroke="var(--chapa)" strokeWidth={d.grosor} />
              {foco && d.trazos[foco] && <path d={d.trazos[foco]} fill="none" stroke="var(--azul)" strokeWidth={d.grosor} />}
            </svg>
            {d.etiquetas.map((e) => (
              <div key={e.id} className={`etiqueta${e.esTramo ? '' : ' angulo'}${e.id === foco ? ' activa' : ''}`}
                style={{ left: `${e.izquierda}%`, top: `${e.arriba}%`, transform: `translate(calc(-50% + ${e.dx}px), calc(-50% + ${e.dy}px))` }}>
                {e.texto}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>

    <section className="tarjeta desplegada" aria-label="Chapa desplegada">
      <div className="titulo-nota">
        <h2>Chapa desplegada</h2>
        <span>Centro de cada pliegue desde el borde de L1, en mm</span>
      </div>
      <div className="chapa">
        {d?.marcas.map((m, i) => <div key={i} style={{ left: `${m.izquierda}%` }} />)}
      </div>
      <div className="distancias">
        {d?.marcas.map((m, i) => <div key={i} className={m.segundaFila ? 'baja' : ''} style={{ left: `${m.izquierda}%` }}>{m.texto}</div>)}
      </div>
    </section>
  </>
)

export default Perfil
