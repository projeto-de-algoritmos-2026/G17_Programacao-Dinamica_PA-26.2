import { formatarHora, formatarReais } from '../utils/formatar.js'

const HORAS = [0, 3, 6, 9, 12, 15, 18, 21, 24]

// Os pedidos na ordem em que a programação dinâmica os vê (por hora de término).
// À esquerda, o dia; à direita, quem aceitou cada pedido e as colunas p(j) e OPT(j)
// da recorrência OPT(j) = max(vⱼ + OPT(p(j)), OPT(j − 1)).
export default function CronogramaGPU({ pd, termino, valor, horizonte = 24 }) {
  const ordenadas = pd.reservas_ordenadas
  const aceitas = {
    pd: new Set(pd.reservas_aceitas.map((r) => r.id)),
    termino: new Set(termino.reservas_aceitas.map((r) => r.id)),
    valor: new Set(valor.reservas_aceitas.map((r) => r.id)),
  }
  const pos = (h) => `${(h / horizonte) * 100}%`

  return (
    <figure className="cronograma">
      <div className="cronograma-rolagem">
        <table className="cronograma-tabela">
          <thead>
            <tr>
              <th className="cg-j">j</th>
              <th className="cg-nome">Pedido</th>
              <th className="cg-dia">
                <span className="cg-escala">
                  {HORAS.map((h) => (
                    <span key={h} style={{ left: pos(h) }}>{formatarHora(h)}</span>
                  ))}
                </span>
              </th>
              <th className="cg-marca cor-pd" title="Programação dinâmica">PD</th>
              <th className="cg-marca cor-guloso" title="Guloso: termina primeiro">G1</th>
              <th className="cg-marca cor-guloso" title="Guloso: maior valor">G2</th>
              <th className="cg-num">p(j)</th>
              <th className="cg-num">OPT(j)</th>
            </tr>
          </thead>
          <tbody>
            <tr className="cg-base">
              <td className="cg-j">0</td>
              <td className="cg-nome" colSpan={6}>nenhum pedido</td>
              <td className="cg-num">{formatarReais(pd.vetor_opt[0])}</td>
            </tr>
            {ordenadas.map((r, k) => {
              const j = k + 1
              const naPd = aceitas.pd.has(r.id)
              return (
                <tr key={r.id} className={naPd ? 'cg-aceita' : ''}>
                  <td className="cg-j">{j}</td>
                  <td className="cg-nome">
                    {r.nome}
                    <span className="cg-detalhe">{r.equipe} · {formatarReais(r.valor)}</span>
                  </td>
                  <td className="cg-dia">
                    <span className="cg-trilho">
                      <span
                        className={`cg-bloco ${naPd ? 'cg-bloco-pd' : ''}`}
                        style={{ left: pos(r.inicio), width: pos(r.fim - r.inicio) }}
                        title={`${formatarHora(r.inicio)}–${formatarHora(r.fim)}`}
                      />
                    </span>
                  </td>
                  <td className="cg-marca"><Marca ligada={naPd} tipo="pd" /></td>
                  <td className="cg-marca"><Marca ligada={aceitas.termino.has(r.id)} tipo="guloso" /></td>
                  <td className="cg-marca"><Marca ligada={aceitas.valor.has(r.id)} tipo="guloso" /></td>
                  <td className="cg-num">{pd.predecessores[j]}</td>
                  <td className="cg-num cg-opt">{formatarReais(pd.vetor_opt[j])}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <figcaption>
        Pedidos em azul foram aceitos pela programação dinâmica. <b>p(j)</b> é o último pedido que termina antes de
        <i> j</i> começar; <b>OPT(j)</b> é o melhor valor usando só os pedidos 1 a <i>j</i>. G1 aceita quem termina
        primeiro; G2, o pedido que vale mais.
      </figcaption>
    </figure>
  )
}

function Marca({ ligada, tipo }) {
  return <span className={`marca-ponto ${ligada ? `ligada-${tipo}` : ''}`} aria-label={ligada ? 'aceito' : 'recusado'} />
}
