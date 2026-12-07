import { Link } from 'react-router-dom'

import MochilaAnimada from '../componentes/MochilaAnimada.jsx'
import { rotas } from '../rotas.jsx'

export default function Inicio() {
  const ferramentas = rotas.filter((rota) => rota.descricao)

  return (
    <div className="pagina inicio">
      <section className="inicio-topo">
        <div className="inicio-texto">
          <p className="inicio-etiqueta">FinOps &amp; MLOps · Programação Dinâmica</p>
          <h1>
            O guloso decide rápido.
            <br />A programação dinâmica decide certo.
          </h1>
          <p className="inicio-lide">
            O CloudPilot otimiza decisões reais de <strong>FinOps</strong> e <strong>MLOps</strong>: quanto
            investir em servidores na nuvem dentro do orçamento mensal (<strong>Knapsack 0/1</strong>) e quais
            reservas aprovar em um cluster de GPU sem conflitos de horário (<strong>Weighted Interval Scheduling</strong>).
          </p>
          <p className="inicio-subtexto">
            Compare a solução ótima iterativa e memoizada contra heurísticas gulosas, visualize o custo de cada
            armadilha em reais e inspecione o backtracking passo a passo.
          </p>
          <div className="inicio-acoes">
            <Link to="/orcamento" className="botao">
              Simular Orçamento Cloud
            </Link>
            <Link to="/reservas-gpu" className="botao botao-secundario">
              Simular Reservas de GPU
            </Link>
          </div>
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
