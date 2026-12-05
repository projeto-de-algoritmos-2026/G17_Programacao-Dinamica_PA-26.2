import { formatarReais } from '../utils/formatar.js'

// Uma barra por algoritmo, todas na mesma escala. A cor diz quem é quem:
// azul para a programação dinâmica, âmbar para os gulosos.
export default function Placar({ linhas }) {
  const maior = Math.max(1, ...linhas.map((l) => l.valor))
  return (
    <div className="placar" role="list">
      {linhas.map((l) => (
        <div key={l.nome} className={`placar-linha placar-${l.tipo}`} role="listitem">
          <span className="placar-nome">{l.nome}</span>
          <span className="placar-trilho">
            <span className="placar-barra" style={{ width: `${(l.valor / maior) * 100}%` }} />
          </span>
          <span className="placar-valor">{formatarReais(l.valor)}</span>
        </div>
      ))}
    </div>
  )
}
