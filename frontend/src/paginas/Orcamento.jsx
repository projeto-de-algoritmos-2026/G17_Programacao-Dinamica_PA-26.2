import { useEffect, useState } from 'react'

import { otimizarOrcamento } from '../api/cliente.js'
import Aviso from '../componentes/Aviso.jsx'
import ListaPassos from '../componentes/ListaPassos.jsx'
import Placar from '../componentes/Placar.jsx'
import SeletorCenario from '../componentes/SeletorCenario.jsx'
import SeletorModoDp, { ComparadorModoDp } from '../componentes/SeletorModoDp.jsx'
import TabelaMochila from '../componentes/TabelaMochila.jsx'
import usePresets from '../hooks/usePresets.js'
import { formatarPercentual, formatarReais, paraInteiro } from '../utils/formatar.js'

// Problema da mochila 0/1: quais serviços contratar sem passar do orçamento mensal.

function copiarWorkload(w) {
  const { id, nome, instancia, custo, valor, categoria, vcpu, ram_gb } = w
  return { id, nome, instancia, custo, valor, categoria, vcpu, ram_gb }
}

function novoWorkload() {
  return { id: `w${Date.now()}`, nome: 'Novo serviço', instancia: 'Básico', custo: 0, valor: 0, categoria: 'Uso geral', vcpu: 0, ram_gb: 0 }
}

export default function Orcamento() {
  const { presets, erro: erroPresets, carregando: carregandoPresets } = usePresets()
  const [cenarioId, setCenarioId] = useState('')
  const [orcamento, setOrcamento] = useState(1000)
  const [modoDp, setModoDp] = useState('iterativo')
  const [workloads, setWorkloads] = useState([])
  const [resultado, setResultado] = useState(null)
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  const cenarios = presets?.cenarios_orcamento ?? []
  const catalogo = presets?.catalogo_aws?.instancias ?? []
  const cenario = cenarios.find((c) => c.id === cenarioId)

  function aplicarCenario(id) {
    const escolhido = cenarios.find((c) => c.id === id)
    if (!escolhido) return
    setCenarioId(id)
    setOrcamento(escolhido.orcamento)
    setWorkloads(escolhido.workloads.map(copiarWorkload))
    setResultado(null)
    setErro('')
  }

  useEffect(() => {
    if (cenarios.length && !cenarioId) aplicarCenario(cenarios[0].id)
  }, [presets])

  function editar(indice, campo, valor) {
    setWorkloads((lista) =>
      lista.map((w, i) => {
        if (i !== indice) return w
        const atualizado = { ...w, [campo]: valor }
        // Trocar a instância puxa o preço do catálogo, se ela existir lá.
        if (campo === 'instancia') {
          const doCatalogo = catalogo.find((inst) => inst.instancia === valor)
          if (doCatalogo) atualizado.custo = doCatalogo.custo_mensal
        }
        return atualizado
      }),
    )
  }

  async function otimizar(modo = modoDp) {
    setCarregando(true)
    setErro('')
    try {
      const dados = await otimizarOrcamento({ orcamento, workloads, modo_dp: modo })
      setResultado({ ...dados, itensCalculados: workloads })
    } catch (e) {
      setErro(e.message)
      setResultado(null)
    } finally {
      setCarregando(false)
    }
  }

  function trocarModoDp(novoModo) {
    setModoDp(novoModo)
    if (resultado && workloads.length) otimizar(novoModo)
  }

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <h1>Orçamento de servidores</h1>
        <p>Com o dinheiro que dá para gastar no mês, quais serviços colocar no ar para ter o maior retorno? Problema da mochila 0/1.</p>
      </header>

      <Aviso tipo="info">{carregandoPresets ? 'Carregando cenários e catálogo do servidor…' : ''}</Aviso>
      <Aviso>{erroPresets}</Aviso>

      <section className="bloco">
        <h2>Dados</h2>
        <div className="grade-campos">
          {cenarios.length > 0 && <SeletorCenario cenarios={cenarios} valor={cenarioId} aoMudar={aplicarCenario} />}
          <label className="campo">
            <span className="campo-rotulo">Orçamento (R$/mês)</span>
            <input type="number" min="0" max="10000" step="50" value={orcamento} onChange={(e) => setOrcamento(paraInteiro(e.target.value))} />
          </label>
          <SeletorModoDp valor={modoDp} aoMudar={trocarModoDp} consistencia={resultado?.consistencia_pd} />
        </div>
        {cenario && <p className="descricao-cenario">{cenario.descricao}</p>}

        <div className="tabela-rolagem">
          <table>
            <thead>
              <tr>
                <th>Serviço</th>
                <th>Plano</th>
                <th className="numero">Custo (R$/mês)</th>
                <th className="numero">Retorno (R$/mês)</th>
                <th className="numero">Retorno por real</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {workloads.map((w, i) => (
                <tr key={w.id}>
                  <td><input value={w.nome} onChange={(e) => editar(i, 'nome', e.target.value)} /></td>
                  <td><input list="instancias" value={w.instancia} onChange={(e) => editar(i, 'instancia', e.target.value)} /></td>
                  <td><input type="number" min="0" className="numero" value={w.custo} onChange={(e) => editar(i, 'custo', paraInteiro(e.target.value))} /></td>
                  <td><input type="number" min="0" className="numero" value={w.valor} onChange={(e) => editar(i, 'valor', paraInteiro(e.target.value))} /></td>
                  <td className="numero">{w.custo > 0 ? (w.valor / w.custo).toFixed(2).replace('.', ',') : '—'}</td>
                  <td><button className="botao-icone" title="Remover" aria-label="Remover" onClick={() => setWorkloads((l) => l.filter((_, j) => j !== i))}>×</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <datalist id="instancias">
            {catalogo.map((inst) => (
              <option key={inst.instancia} value={inst.instancia}>{formatarReais(inst.custo_mensal)}/mês</option>
            ))}
          </datalist>
        </div>

        <div className="acoes">
          <button className="botao botao-secundario" onClick={() => setWorkloads((l) => [...l, novoWorkload()])} disabled={carregandoPresets}>Adicionar serviço</button>
          <button className="botao" onClick={() => otimizar()} disabled={carregando || carregandoPresets || !workloads.length}>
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
  const { itensCalculados: itens, pd, guloso, comparativo, consistencia_pd: consistencia } = resultado
  const modoCalculado = consistencia?.abordagem_principal ?? (pd.algoritmo.includes('memoizado') ? 'memoizado' : 'iterativo')

  return (
    <section className="bloco resultado">
      <h2>Resultado</h2>
      <p className="resultado-frase">
        {comparativo.pd_venceu
          ? `A programação dinâmica rende ${formatarReais(comparativo.ganho_valor_absoluto)} a mais por mês que o guloso, ${formatarPercentual(comparativo.ganho_percentual)} de ganho.`
          : 'Neste caso os dois chegaram ao mesmo retorno. Experimente o cenário de armadilha.'}
      </p>

      <Placar
        linhas={[
          { nome: 'Programação dinâmica', valor: pd.valor_total, tipo: 'pd' },
          { nome: 'Guloso (retorno por real)', valor: guloso.valor_total, tipo: 'guloso' },
        ]}
      />

      <h3>A tabela da programação dinâmica</h3>
      <TabelaMochila tabela={pd.tabela_dp} itens={itens} orcamento={pd.orcamento} />

      <div className="escolhas">
        {[
          { dados: pd, nome: 'Programação dinâmica', tipo: 'pd' },
          { dados: guloso, nome: 'Guloso', tipo: 'guloso' },
        ].map(({ dados, nome, tipo }) => (
          <div key={nome} className={`escolha escolha-${tipo}`}>
            <h4>{nome}</h4>
            <ul>
              {dados.itens_selecionados.map((w) => (
                <li key={w.id}>
                  <span>{w.nome} <small>{w.instancia}</small></span>
                  <span className="numero">{formatarReais(w.custo)}</span>
                </li>
              ))}
            </ul>
            <p className="escolha-uso">
              <span className="escolha-medidor"><span style={{ width: `${dados.orcamento ? (dados.custo_total / dados.orcamento) * 100 : 0}%` }} /></span>
              {formatarReais(dados.custo_total)} de {formatarReais(dados.orcamento)}
            </p>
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
