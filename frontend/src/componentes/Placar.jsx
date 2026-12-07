import { formatarPercentual, formatarReais } from '../utils/formatar.js'

// Uma barra por algoritmo, todas na mesma escala. A cor diz quem é quem:
// azul para a programação dinâmica, âmbar para os gulosos.
export default function Placar({ linhas, armadilha = null }) {
  const maior = Math.max(1, ...linhas.map((l) => l.valor))
  return (
    <div className="placar-bloco">
      {armadilha && (
        <div className="armadilha-alerta" role="status">
          <div className="armadilha-alerta-topo">
            <strong>{armadilha.titulo}</strong>
            {armadilha.ehCenarioArmadilha && <span className="armadilha-tag">Cenário armadilha</span>}
          </div>
          {armadilha.descricao && <p className="armadilha-alerta-texto">{armadilha.descricao}</p>}
          {armadilha.perdas?.length > 0 && (
            <ul className="armadilha-perdas">
              {armadilha.perdas.map((p) => (
                <li key={p.nome}>
                  <span>{p.nome}</span>
                  <strong className="cor-guloso">
                    −{formatarReais(p.perda)} ({formatarPercentual(p.percentual)} a menos)
                  </strong>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="placar" role="list">
        {linhas.map((l) => (
          <div key={l.nome} className={`placar-linha placar-${l.tipo}`} role="listitem">
            <span className="placar-nome">
              {l.nome}
              {l.detalhe && <small className="placar-detalhe">{l.detalhe}</small>}
            </span>
            <span className="placar-trilho">
              <span className="placar-barra" style={{ width: `${(l.valor / maior) * 100}%` }} />
            </span>
            <span className="placar-valor">
              {formatarReais(l.valor)}
              {typeof l.diferenca === 'number' && l.diferenca < 0 && (
                <small className="placar-diferenca cor-guloso">−{formatarReais(Math.abs(l.diferenca))}</small>
              )}
              {typeof l.ganho === 'number' && l.ganho > 0 && (
                <small className="placar-diferenca cor-pd">+{formatarReais(l.ganho)}</small>
              )}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
