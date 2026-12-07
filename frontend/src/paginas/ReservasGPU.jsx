import { useEffect, useRef, useState } from 'react'

import { agendarGpus } from '../api/cliente.js'
import Aviso from '../componentes/Aviso.jsx'
import CronogramaGPU from '../componentes/CronogramaGPU.jsx'
import ListaPassos from '../componentes/ListaPassos.jsx'
import Placar from '../componentes/Placar.jsx'
import SeletorCenario from '../componentes/SeletorCenario.jsx'
import SeletorModoDp, { ComparadorModoDp } from '../componentes/SeletorModoDp.jsx'
import usePresets from '../hooks/usePresets.js'
import { copiarTexto } from '../utils/copiar.js'
import { formatarHora, formatarPercentual, formatarReais, paraInteiro } from '../utils/formatar.js'

// Interval scheduling ponderado: quais pedidos de GPU aceitar sem sobrepor horários.

let contadorId = 1

function copiarReserva(r) {
  const { id, nome, equipe, inicio, fim, valor, gpu_tipo } = r
  return { id, nome, equipe, inicio, fim, valor, gpu_tipo }
}

function novaReserva() {
  contadorId += 1
  return {
    id: `r_${Date.now()}_${contadorId}`,
    nome: 'Novo pedido',
    equipe: 'Grupo',
    inicio: 0,
    fim: 2,
    valor: 100,
    gpu_tipo: 'GPU do laboratório',
  }
}

function ordenarListaReservas(lista, criterio) {
  const copia = [...lista]
  if (criterio === 'inicio') {
    return copia.sort((a, b) => a.inicio - b.inicio || a.fim - b.fim)
  }
  if (criterio === 'fim') {
    return copia.sort((a, b) => a.fim - b.fim || a.inicio - b.inicio)
  }
  if (criterio === 'valor') {
    return copia.sort((a, b) => b.valor - a.valor || a.fim - b.fim)
  }
  if (criterio === 'duracao') {
    return copia.sort((a, b) => a.fim - a.inicio - (b.fim - b.inicio) || b.valor - a.valor)
  }
  return copia
}

function reservasValidas(lista) {
  return (
    lista.length > 0 &&
    lista.every((r) => r.inicio >= 0 && r.inicio < 24 && r.fim > r.inicio && r.fim <= 24 && r.valor >= 0)
  )
}

export default function ReservasGPU() {
  const { presets, erro: erroPresets, carregando: carregandoPresets, recarregar } = usePresets()
  const [cenarioId, setCenarioId] = useState('')
  const [modoDp, setModoDp] = useState('iterativo')
  const [reservas, setReservas] = useState([])
  const [ordenacao, setOrdenacao] = useState('original')
  const [filtroTexto, setFiltroTexto] = useState('')
  const [autoCalcular, setAutoCalcular] = useState(true)
  const [resultado, setResultado] = useState(null)
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)
  const prontoParaAuto = useRef(false)

  const cenarios = presets?.cenarios_gpu ?? []
  const cenario = cenarios.find((c) => c.id === cenarioId)

  function aplicarCenario(id) {
    const escolhido = cenarios.find((c) => c.id === id)
    if (!escolhido) return
    prontoParaAuto.current = false
    setCenarioId(id)
    setOrdenacao('original')
    setFiltroTexto('')
    setReservas(escolhido.reservas.map(copiarReserva))
    setResultado(null)
    setErro('')
  }

  useEffect(() => {
    if (cenarios.length && !cenarioId) aplicarCenario(cenarios[0].id)
  }, [presets])

  function editarPorId(id, campo, valor) {
    prontoParaAuto.current = true
    setReservas((lista) => lista.map((r) => (r.id === id ? { ...r, [campo]: valor } : r)))
  }

  function removerPorId(id) {
    prontoParaAuto.current = true
    setReservas((lista) => lista.filter((r) => r.id !== id))
  }

  function adicionarPedido() {
    prontoParaAuto.current = true
    setReservas((lista) => [...lista, novaReserva()])
  }

  function mudarOrdenacao(novoCriterio) {
    setOrdenacao(novoCriterio)
    if (novoCriterio === 'original' && cenario) {
      const ordemBase = new Map(cenario.reservas.map((r, idx) => [r.id, idx]))
      setReservas((lista) =>
        [...lista].sort((a, b) => (ordemBase.get(a.id) ?? 999) - (ordemBase.get(b.id) ?? 999)),
      )
      return
    }
    setReservas((lista) => ordenarListaReservas(lista, novoCriterio))
  }

  async function agendar(modo = modoDp, lista = reservas) {
    setCarregando(true)
    setErro('')
    try {
      const dados = await agendarGpus({ reservas: lista, modo_dp: modo })
      setResultado(dados)
      prontoParaAuto.current = true
    } catch (e) {
      setErro(e.message)
      setResultado(null)
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    if (!autoCalcular || !prontoParaAuto.current) return
    if (!reservasValidas(reservas)) return
    const timer = setTimeout(() => {
      agendar(modoDp, reservas)
    }, 220)
    return () => clearTimeout(timer)
  }, [reservas, modoDp, autoCalcular])

  function trocarModoDp(novoModo) {
    setModoDp(novoModo)
    if (resultado && reservas.length) agendar(novoModo, reservas)
  }

  const termo = filtroTexto.trim().toLowerCase()
  const reservasVisiveis = termo
    ? reservas.filter(
        (r) => r.nome.toLowerCase().includes(termo) || r.equipe.toLowerCase().includes(termo),
      )
    : reservas

  const temIntervaloInvalido = reservas.some((r) => r.inicio < 0 || r.inicio >= 24 || r.fim <= r.inicio || r.fim > 24)

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <h1>Reservas de GPU</h1>
        <p>Vários grupos querem usar a GPU do laboratório no mesmo dia. Quais pedidos aceitar para o dia render mais? Escalonamento de intervalos com peso.</p>
      </header>

      <Aviso tipo="info">{carregandoPresets ? 'Carregando cenários do servidor…' : ''}</Aviso>
      {erroPresets && (
        <div className="aviso aviso-erro aviso-com-acao" role="alert">
          <span>{erroPresets}</span>
          <button type="button" className="botao botao-secundario" onClick={() => recarregar()}>
            Tentar novamente
          </button>
        </div>
      )}

      <section className="bloco">
        <h2>Dados</h2>
        <div className="grade-campos">
          {cenarios.length > 0 && <SeletorCenario cenarios={cenarios} valor={cenarioId} aoMudar={aplicarCenario} />}
          <SeletorModoDp valor={modoDp} aoMudar={trocarModoDp} consistencia={resultado?.consistencia_pd} />
        </div>
        {cenario && <p className="descricao-cenario">{cenario.descricao}</p>}

        <div className="barra-filtros">
          <label className="campo-inline">
            <span>Ordenar pedidos</span>
            <select value={ordenacao} onChange={(e) => mudarOrdenacao(e.target.value)}>
              <option value="original">Ordem do cenário</option>
              <option value="inicio">Início (crescente)</option>
              <option value="fim">Término (ordem de G1)</option>
              <option value="valor">Valor/prioridade (ordem de G2)</option>
              <option value="duracao">Duração (crescente)</option>
            </select>
          </label>
          <label className="campo-inline campo-busca">
            <span>Filtrar</span>
            <input
              type="search"
              placeholder="Buscar pedido ou grupo…"
              value={filtroTexto}
              onChange={(e) => setFiltroTexto(e.target.value)}
            />
          </label>
          <label className="campo-check">
            <input
              type="checkbox"
              checked={autoCalcular}
              onChange={(e) => setAutoCalcular(e.target.checked)}
            />
            <span>Recálculo automático</span>
          </label>
        </div>

        <div className="tabela-rolagem">
          <table>
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Quem pediu</th>
                <th className="numero">Início (h)</th>
                <th className="numero">Fim (h)</th>
                <th className="numero">Duração</th>
                <th className="numero">Valor (R$)</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {reservasVisiveis.map((r) => {
                const invalido = r.fim <= r.inicio || r.inicio < 0 || r.fim > 24
                return (
                  <tr key={r.id} className={invalido ? 'linha-invalida' : ''}>
                    <td><input value={r.nome} onChange={(e) => editarPorId(r.id, 'nome', e.target.value)} /></td>
                    <td><input value={r.equipe} onChange={(e) => editarPorId(r.id, 'equipe', e.target.value)} /></td>
                    <td><input type="number" min="0" max="23" className="numero" value={r.inicio} onChange={(e) => editarPorId(r.id, 'inicio', paraInteiro(e.target.value))} /></td>
                    <td><input type="number" min="1" max="24" className="numero" value={r.fim} onChange={(e) => editarPorId(r.id, 'fim', paraInteiro(e.target.value))} /></td>
                    <td className="numero">{r.fim > r.inicio ? `${r.fim - r.inicio}h` : 'inválido'}</td>
                    <td><input type="number" min="0" className="numero" value={r.valor} onChange={(e) => editarPorId(r.id, 'valor', paraInteiro(e.target.value))} /></td>
                    <td><button className="botao-icone" title="Remover" aria-label="Remover" onClick={() => removerPorId(r.id)}>×</button></td>
                  </tr>
                )
              })}
              {reservasVisiveis.length === 0 && (
                <tr>
                  <td colSpan={7} className="tabela-vazia">
                    {reservas.length === 0
                      ? 'Nenhum pedido cadastrado. Clique em "Adicionar pedido" para montar seu cenário.'
                      : 'Nenhum pedido corresponde ao filtro.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {temIntervaloInvalido && (
          <Aviso>Há pedido com horário inválido (garanta 0 ≤ início &lt; fim ≤ 24).</Aviso>
        )}

        <div className="acoes">
          <button type="button" className="botao botao-secundario" onClick={adicionarPedido} disabled={carregandoPresets}>
            Adicionar pedido
          </button>
          <button
            type="button"
            className="botao botao-secundario"
            onClick={() => {
              prontoParaAuto.current = false
              setReservas([])
              setResultado(null)
              setErro('')
            }}
            disabled={!reservas.length}
          >
            Limpar lista
          </button>
          {cenario && (
            <button type="button" className="botao botao-secundario" onClick={() => aplicarCenario(cenario.id)}>
              Restaurar cenário
            </button>
          )}
          <button type="button" className="botao" onClick={() => agendar()} disabled={carregando || carregandoPresets || !reservas.length}>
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

function montarResumoGpu({ pd, termino, valor, cenario, perdaG1, perdaG2 }) {
  const aceitas = pd.reservas_aceitas
    .map((r) => `- ${r.nome} (${r.equipe}): ${formatarHora(r.inicio)}–${formatarHora(r.fim)} · ${formatarReais(r.valor)}`)
    .join('\n')
  return [
    `CloudPilot · Resumo de Reservas de GPU${cenario ? ` (${cenario.titulo})` : ''}`,
    `Retorno ótimo (PD): ${formatarReais(pd.valor_total)} (${pd.reservas_aceitas.length} aceitas, ${horasOcupadas(pd.reservas_aceitas)}h ocupadas)`,
    `G1 (termina primeiro): ${formatarReais(termino.valor_total)}${perdaG1 > 0 ? ` (perda de ${formatarReais(perdaG1)})` : ''}`,
    `G2 (maior valor): ${formatarReais(valor.valor_total)}${perdaG2 > 0 ? ` (perda de ${formatarReais(perdaG2)})` : ''}`,
    'Pedidos aceitos pela PD:',
    aceitas || '- Nenhum',
  ].join('\n')
}

function Resultados({ resultado, cenario, aoSelecionarModo, carregando }) {
  const [copiado, setCopiado] = useState(false)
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

  async function copiarResumo() {
    const ok = await copiarTexto(montarResumoGpu({ pd, termino, valor, cenario, perdaG1, perdaG2 }))
    if (ok) {
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2200)
    }
  }

  return (
    <section className="bloco resultado">
      <div className="resultado-cabecalho">
        <h2>Resultado</h2>
        <button type="button" className="botao botao-secundario" onClick={copiarResumo}>
          {copiado ? 'Resumo copiado!' : 'Copiar resumo da alocação'}
        </button>
      </div>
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
