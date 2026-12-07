import { Link } from 'react-router-dom'

import MochilaAnimada from '../componentes/MochilaAnimada.jsx'
import { rotas } from '../rotas.jsx'

export default function Inicio() {
  const ferramentas = rotas.filter((rota) => rota.descricao)

  return (
    <div className="pagina inicio">
      <section className="inicio-topo">
        <div className="inicio-texto">
          <h1>
            O guloso decide rápido.
            <br />A programação dinâmica decide certo.
          </h1>
          <p className="inicio-lide">
            O CloudPilot resolve dois problemas comuns de quem usa computação: o que dá para colocar no ar com
            o orçamento do mês e quem usa a GPU do laboratório em cada horário. Ele roda os dois métodos, mostra o
            resultado de cada um em reais e a tabela que a programação dinâmica montou para chegar lá.
          </p>
        </div>
        <MochilaAnimada />
      </section>

      <section className="inicio-ferramentas" aria-label="Ferramentas">
        {ferramentas.map((rota) => (
          <Link key={rota.caminho} to={rota.caminho} className="ferramenta-link">
            <span className="ferramenta-titulo">{rota.titulo}</span>
            <span className="ferramenta-descricao">{rota.descricao}</span>
            <span className="ferramenta-algoritmo">{rota.algoritmo}</span>
            <span className="ferramenta-seta" aria-hidden="true">→</span>
          </Link>
        ))}
      </section>
    </div>
  )
}
