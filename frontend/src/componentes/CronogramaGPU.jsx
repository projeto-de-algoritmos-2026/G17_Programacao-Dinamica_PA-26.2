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
  const perdaG1 = pd.valor_total - termino.valor_total
  const perdaG2 = pd.valor_total - valor.valor_total
  const temIsca = ordenadas.some((r) => !aceitas.pd.has(r.id) && (aceitas.termino.has(r.id) || aceitas.valor.has(r.id)))

  return (
    <figure className="cronograma">
      <div className="tdp-legenda" aria-label="Legenda do cronograma">
        <span><i className="cg-amostra cg-amostra-pd" /> Aceita pela PD</span>
        {temIsca && <span><i className="cg-amostra cg-amostra-guloso" /> Isca gulosa (aceita por G1/G2, recusada pela PD)</span>}
        <span><i className="cg-amostra cg-amostra-recusada" /> Recusada por todos</span>
      </div>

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
              const naG1 = aceitas.termino.has(r.id)
              const naG2 = aceitas.valor.has(r.id)
              const iscaGulosa = !naPd && (naG1 || naG2)
              const perdidas = [!naG1 && 'G1', !naG2 && 'G2'].filter(Boolean)
              const iscas = [naG1 && 'G1', naG2 && 'G2'].filter(Boolean)

              return (
                <tr key={r.id} className={naPd ? 'cg-aceita' : iscaGulosa ? 'cg-isca' : ''}>
                  <td className="cg-j">{j}</td>
                  <td className="cg-nome">
                    {r.nome}
                    <span className="cg-detalhe">
                      {r.equipe} · {formatarHora(r.inicio)}–{formatarHora(r.fim)} · {formatarReais(r.valor)}
                      {iscaGulosa && (
                        <span className="cg-nota cor-guloso"> · isca de {iscas.join(' e ')}</span>
                      )}
                      {naPd && perdidas.length > 0 && (
                        <span className="cg-nota cor-pd"> · perdida por {perdidas.join(' e ')}</span>
                      )}
                    </span>
                  </td>
                  <td className="cg-dia">
                    <span className="cg-trilho">
                      <span
                        className={`cg-bloco ${naPd ? 'cg-bloco-pd' : iscaGulosa ? 'cg-bloco-guloso' : ''}`}
                        style={{ left: pos(r.inicio), width: pos(r.fim - r.inicio) }}
                        title={`${formatarHora(r.inicio)}–${formatarHora(r.fim)}`}
                      />
                    </span>
                  </td>
                  <td className="cg-marca"><Marca ligada={naPd} tipo="pd" /></td>
                  <td className="cg-marca"><Marca ligada={naG1} tipo="guloso" /></td>
                  <td className="cg-marca"><Marca ligada={naG2} tipo="guloso" /></td>
                  <td className="cg-num">{pd.predecessores[j]}</td>
                  <td className="cg-num cg-opt">{formatarReais(pd.vetor_opt[j])}</td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr className="cg-rodape">
              <td className="cg-j" />
              <td className="cg-nome" colSpan={2}>Total obtido por algoritmo</td>
              <td className="cg-marca cg-total cor-pd">{formatarReais(pd.valor_total)}</td>
              <td className="cg-marca cg-total cor-guloso">{formatarReais(termino.valor_total)}</td>
              <td className="cg-marca cg-total cor-guloso">{formatarReais(valor.valor_total)}</td>
              <td className="cg-num" />
              <td className="cg-num" />
            </tr>
            {(perdaG1 > 0 || perdaG2 > 0) && (
              <tr className="cg-rodape-perda">
                <td className="cg-j" />
                <td className="cg-nome" colSpan={2}>Diferença frente à PD</td>
                <td className="cg-marca cg-total cor-pd">Ótimo</td>
                <td className="cg-marca cg-total cor-guloso">
                  {perdaG1 > 0 ? `−${formatarReais(perdaG1)}` : 'Empate'}
                </td>
                <td className="cg-marca cg-total cor-guloso">
                  {perdaG2 > 0 ? `−${formatarReais(perdaG2)}` : 'Empate'}
                </td>
                <td className="cg-num" />
                <td className="cg-num" />
              </tr>
            )}
          </tfoot>
        </table>
      </div>
      <figcaption>
        Pedidos em azul foram aceitos pela programação dinâmica; em âmbar, os que enganaram G1 ou G2.{' '}
        <b>p(j)</b> é o último pedido que termina antes de <i>j</i> começar; <b>OPT(j)</b> é o melhor valor usando só
        os pedidos 1 a <i>j</i>. G1 aceita quem termina primeiro; G2, o pedido que vale mais.
      </figcaption>
    </figure>
  )
}

function Marca({ ligada, tipo }) {
  return <span className={`marca-ponto ${ligada ? `ligada-${tipo}` : ''}`} aria-label={ligada ? 'aceito' : 'recusado'} />
}
