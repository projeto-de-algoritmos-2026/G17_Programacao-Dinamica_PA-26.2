import { useEffect, useState } from 'react'

import { agendarGpus } from '../api/cliente.js'
import Aviso from '../componentes/Aviso.jsx'
import CronogramaGPU from '../componentes/CronogramaGPU.jsx'
import ListaPassos from '../componentes/ListaPassos.jsx'
import Placar from '../componentes/Placar.jsx'
import SeletorCenario from '../componentes/SeletorCenario.jsx'
import SeletorModoDp, { ComparadorModoDp } from '../componentes/SeletorModoDp.jsx'
import usePresets from '../hooks/usePresets.js'
import { formatarHora, formatarPercentual, formatarReais, paraInteiro } from '../utils/formatar.js'

// Interval scheduling ponderado: quais pedidos de GPU aceitar sem sobrepor horários.

function copiarReserva(r) {
  const { id, nome, equipe, inicio, fim, valor, gpu_tipo } = r
  return { id, nome, equipe, inicio, fim, valor, gpu_tipo }
}

function novaReserva() {
  return { id: `r${Date.now()}`, nome: 'Novo pedido', equipe: 'Grupo', inicio: 0, fim: 1, valor: 0, gpu_tipo: 'GPU do laboratório' }
}

export default function ReservasGPU() {
  const { presets, erro: erroPresets, carregando: carregandoPresets } = usePresets()
  const [cenarioId, setCenarioId] = useState('')
  const [modoDp, setModoDp] = useState('iterativo')
  const [reservas, setReservas] = useState([])
  const [resultado, setResultado] = useState(null)
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  const cenarios = presets?.cenarios_gpu ?? []
  const cenario = cenarios.find((c) => c.id === cenarioId)

  function aplicarCenario(id) {
    const escolhido = cenarios.find((c) => c.id === id)
    if (!escolhido) return
    setCenarioId(id)
    setReservas(escolhido.reservas.map(copiarReserva))
    setResultado(null)
    setErro('')
  }

  useEffect(() => {
    if (cenarios.length && !cenarioId) aplicarCenario(cenarios[0].id)
  }, [presets])

  function editar(indice, campo, valor) {
    setReservas((lista) => lista.map((r, i) => (i === indice ? { ...r, [campo]: valor } : r)))
  }

  async function agendar(modo = modoDp) {
    setCarregando(true)
    setErro('')
    try {
      const dados = await agendarGpus({ reservas, modo_dp: modo })
      setResultado(dados)
    } catch (e) {
      setErro(e.message)
      setResultado(null)
    } finally {
      setCarregando(false)
    }
  }

  function trocarModoDp(novoModo) {
    setModoDp(novoModo)
    if (resultado && reservas.length) agendar(novoModo)
  }

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <h1>Reservas de GPU</h1>
        <p>Vários grupos querem usar a GPU do laboratório no mesmo dia. Quais pedidos aceitar para o dia render mais? Escalonamento de intervalos com peso.</p>
      </header>

      <Aviso tipo="info">{carregandoPresets ? 'Carregando cenários do servidor…' : ''}</Aviso>
      <Aviso>{erroPresets}</Aviso>

      <section className="bloco">
        <h2>Dados</h2>
        <div className="grade-campos">
          {cenarios.length > 0 && <SeletorCenario cenarios={cenarios} valor={cenarioId} aoMudar={aplicarCenario} />}
          <SeletorModoDp valor={modoDp} aoMudar={trocarModoDp} consistencia={resultado?.consistencia_pd} />
        </div>
        {cenario && <p className="descricao-cenario">{cenario.descricao}</p>}

        <div className="tabela-rolagem">
          <table>
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Quem pediu</th>
                <th className="numero">Início (h)</th>
                <th className="numero">Fim (h)</th>
                <th className="numero">Valor (R$)</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {reservas.map((r, i) => (
                <tr key={r.id}>
                  <td><input value={r.nome} onChange={(e) => editar(i, 'nome', e.target.value)} /></td>
                  <td><input value={r.equipe} onChange={(e) => editar(i, 'equipe', e.target.value)} /></td>
                  <td><input type="number" min="0" max="23" className="numero" value={r.inicio} onChange={(e) => editar(i, 'inicio', paraInteiro(e.target.value))} /></td>
                  <td><input type="number" min="1" max="24" className="numero" value={r.fim} onChange={(e) => editar(i, 'fim', paraInteiro(e.target.value))} /></td>
                  <td><input type="number" min="0" className="numero" value={r.valor} onChange={(e) => editar(i, 'valor', paraInteiro(e.target.value))} /></td>
                  <td><button className="botao-icone" title="Remover" aria-label="Remover" onClick={() => setReservas((l) => l.filter((_, j) => j !== i))}>×</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="acoes">
          <button className="botao botao-secundario" onClick={() => setReservas((l) => [...l, novaReserva()])} disabled={carregandoPresets}>Adicionar pedido</button>
          <button className="botao" onClick={() => agendar()} disabled={carregando || carregandoPresets || !reservas.length}>
            {carregando ? 'Calculando…' : 'Calcular'}
          </button>
        </div>
        <Aviso>{erro}</Aviso>
      </section>

      {resultado && (
        <Resultados
          resultado={resultado}
          cenario={cenario}
          aoSelecionarModo={trocarModoDp}
          carregando={carregando}
        />
      )}
    </div>
  )
}

function horasOcupadas(reservas) {
  return reservas.reduce((total, r) => total + (r.fim - r.inicio), 0)
}

function Resultados({ resultado, cenario, aoSelecionarModo, carregando }) {
  const { pd, guloso_termino: termino, guloso_valor: valor, comparativo, consistencia_pd: consistencia } = resultado
  const modoCalculado = consistencia?.abordagem_principal ?? (pd.algoritmo.includes('memoizado') ? 'memoizado' : 'iterativo')
  const melhorGuloso = Math.max(termino.valor_total, valor.valor_total)
  const pdVenceu = pd.valor_total > melhorGuloso
  const perdaG1 = pd.valor_total - termino.valor_total
  const perdaG2 = pd.valor_total - valor.valor_total
  const houvePerdaGulosa = perdaG1 > 0 || perdaG2 > 0

  const idsPd = new Set(pd.reservas_aceitas.map((r) => r.id))
  const perdas = []
  if (perdaG1 > 0) {
    perdas.push({
      nome: 'G1 · termina primeiro',
      perda: perdaG1,
      percentual: pd.valor_total > 0 ? (perdaG1 / pd.valor_total) * 100 : 0,
    })
  }
  if (perdaG2 > 0) {
    perdas.push({
      nome: 'G2 · maior valor',
      perda: perdaG2,
      percentual: pd.valor_total > 0 ? (perdaG2 / pd.valor_total) * 100 : 0,
    })
  }

  const armadilha = houvePerdaGulosa
    ? {
        titulo: pdVenceu
          ? `Custo da armadilha gulosa: até ${formatarReais(Math.max(perdaG1, perdaG2))} perdidos na agenda`
          : 'Uma heurística gulosa empatou, mas a outra caiu na armadilha',
        ehCenarioArmadilha: Boolean(cenario?.destaque_adversarial),
        descricao:
          'Aceitar pedidos curtos no início ou um pedido longo de valor isolado alto bloqueia combinações mais rentáveis ao longo do dia.',
        perdas,
      }
    : null

  return (
    <section className="bloco resultado">
      <h2>Resultado</h2>
      <p className="resultado-frase">
        {pdVenceu
          ? `A programação dinâmica rende ${formatarReais(pd.valor_total - melhorGuloso)} a mais que o melhor guloso: ${formatarPercentual(comparativo.ganho_percentual_termino)} sobre quem aceita o que termina primeiro e ${formatarPercentual(comparativo.ganho_percentual_valor)} sobre quem aceita o que vale mais.`
          : 'Neste caso um guloso chegou ao mesmo valor. Experimente o cenário de armadilha.'}
      </p>

      <Placar
        armadilha={armadilha}
        linhas={[
          {
            nome: 'Programação dinâmica',
            detalhe: `${pd.reservas_aceitas.length} aceitas · ${horasOcupadas(pd.reservas_aceitas)}h ocupadas`,
            valor: pd.valor_total,
            ganho: pdVenceu ? pd.valor_total - melhorGuloso : 0,
            tipo: 'pd',
          },
          {
            nome: 'G1 · termina primeiro',
            detalhe: `${termino.reservas_aceitas.length} aceitas · ${horasOcupadas(termino.reservas_aceitas)}h ocupadas`,
            valor: termino.valor_total,
            diferenca: perdaG1 > 0 ? -perdaG1 : 0,
            tipo: 'guloso',
          },
          {
            nome: 'G2 · maior valor',
            detalhe: `${valor.reservas_aceitas.length} aceitas · ${horasOcupadas(valor.reservas_aceitas)}h ocupadas`,
            valor: valor.valor_total,
            diferenca: perdaG2 > 0 ? -perdaG2 : 0,
            tipo: 'guloso',
          },
        ]}
      />

      <h3>O dia e o vetor OPT</h3>
      <CronogramaGPU pd={pd} termino={termino} valor={valor} />

      <div className="escolhas tres">
        {[
          { dados: pd, nome: 'Programação dinâmica', tipo: 'pd', perda: 0 },
          { dados: termino, nome: 'G1 · termina primeiro', tipo: 'guloso', perda: perdaG1 },
          { dados: valor, nome: 'G2 · maior valor', tipo: 'guloso', perda: perdaG2 },
        ].map(({ dados, nome, tipo, perda }) => (
          <div key={nome} className={`escolha escolha-${tipo}`}>
            <div className="escolha-topo">
              <h4>{nome}</h4>
              <span className={`escolha-retorno ${tipo === 'pd' ? 'cor-pd' : 'cor-guloso'}`}>
                {formatarReais(dados.valor_total)}
                {perda > 0 && ` (−${formatarReais(perda)})`}
              </span>
            </div>
            <p className="escolha-uso">
              {dados.reservas_aceitas.length} aceitos · {horasOcupadas(dados.reservas_aceitas)}h de uso ·{' '}
              {dados.reservas_rejeitadas.length} recusados
            </p>

            <ul>
              {dados.reservas_aceitas.map((r) => {
                const isca = tipo === 'guloso' && !idsPd.has(r.id)
                return (
                  <li key={r.id} className={isca ? 'escolha-item-exclusivo-guloso' : ''}>
                    <span>
                      {r.nome} <small>{formatarHora(r.inicio)}–{formatarHora(r.fim)}</small>
                      {isca && <span className="escolha-tag escolha-tag-guloso">Isca gulosa</span>}
                    </span>
                    <span className="numero">{formatarReais(r.valor)}</span>
                  </li>
                )
              })}
            </ul>

            {dados.reservas_rejeitadas.length > 0 && (
              <p className="escolha-recusadas">
                <strong>Recusadas:</strong>{' '}
                {dados.reservas_rejeitadas
                  .map((r) => `${r.nome} (${formatarReais(r.valor)})`)
                  .join(', ')}
              </p>
            )}

            <ListaPassos passos={dados.passos_reconstrucao} />
          </div>
        ))}
      </div>

      <ComparadorModoDp
        consistencia={consistencia}
        modoAtivo={modoCalculado}
        aoSelecionar={aoSelecionarModo}
        carregando={carregando}
      />
    </section>
  )
}
