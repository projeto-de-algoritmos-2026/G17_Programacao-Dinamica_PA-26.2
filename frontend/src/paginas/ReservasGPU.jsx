import { useEffect, useState } from 'react'

import { agendarGpus } from '../api/cliente.js'
import Aviso from '../componentes/Aviso.jsx'
import CronogramaGPU from '../componentes/CronogramaGPU.jsx'
import ListaPassos from '../componentes/ListaPassos.jsx'
import Placar from '../componentes/Placar.jsx'
import SeletorCenario from '../componentes/SeletorCenario.jsx'
import SeletorModoDp, { ComparadorModoDp } from '../componentes/SeletorModoDp.jsx'
import usePresets from '../hooks/usePresets.js'
import { formatarPercentual, formatarReais, paraInteiro } from '../utils/formatar.js'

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

      {resultado && <Resultados resultado={resultado} aoSelecionarModo={trocarModoDp} carregando={carregando} />}
    </div>
  )
}

function Resultados({ resultado, aoSelecionarModo, carregando }) {
  const { pd, guloso_termino: termino, guloso_valor: valor, comparativo, consistencia_pd: consistencia } = resultado
  const modoCalculado = consistencia?.abordagem_principal ?? (pd.algoritmo.includes('memoizado') ? 'memoizado' : 'iterativo')
  const melhorGuloso = Math.max(termino.valor_total, valor.valor_total)
  const pdVenceu = pd.valor_total > melhorGuloso

  return (
    <section className="bloco resultado">
      <h2>Resultado</h2>
      <p className="resultado-frase">
        {pdVenceu
          ? `A programação dinâmica rende ${formatarReais(pd.valor_total - melhorGuloso)} a mais que o melhor guloso: ${formatarPercentual(comparativo.ganho_percentual_termino)} sobre quem aceita o que termina primeiro e ${formatarPercentual(comparativo.ganho_percentual_valor)} sobre quem aceita o que vale mais.`
          : 'Neste caso um guloso chegou ao mesmo valor. Experimente o cenário de armadilha.'}
      </p>

      <Placar
        linhas={[
          { nome: 'Programação dinâmica', valor: pd.valor_total, tipo: 'pd' },
          { nome: 'G1 · termina primeiro', valor: termino.valor_total, tipo: 'guloso' },
          { nome: 'G2 · maior valor', valor: valor.valor_total, tipo: 'guloso' },
        ]}
      />

      <h3>O dia e o vetor OPT</h3>
      <CronogramaGPU pd={pd} termino={termino} valor={valor} />

      <div className="escolhas tres">
        {[
          { dados: pd, nome: 'Programação dinâmica', tipo: 'pd' },
          { dados: termino, nome: 'G1 · termina primeiro', tipo: 'guloso' },
          { dados: valor, nome: 'G2 · maior valor', tipo: 'guloso' },
        ].map(({ dados, nome, tipo }) => (
          <div key={nome} className={`escolha escolha-${tipo}`}>
            <h4>{nome}</h4>
            <p className="escolha-uso">{dados.reservas_aceitas.length} pedidos aceitos, {formatarReais(dados.valor_total)}</p>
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
