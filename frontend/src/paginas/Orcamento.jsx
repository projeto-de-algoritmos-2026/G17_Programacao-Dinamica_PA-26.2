import { useEffect, useRef, useState } from 'react'

import { otimizarOrcamento } from '../api/cliente.js'
import Aviso from '../componentes/Aviso.jsx'
import ListaPassos from '../componentes/ListaPassos.jsx'
import Placar from '../componentes/Placar.jsx'
import SeletorCenario from '../componentes/SeletorCenario.jsx'
import SeletorModoDp, { ComparadorModoDp } from '../componentes/SeletorModoDp.jsx'
import TabelaMochila from '../componentes/TabelaMochila.jsx'
import usePresets from '../hooks/usePresets.js'
import { copiarTexto } from '../utils/copiar.js'
import { formatarPercentual, formatarReais, paraInteiro } from '../utils/formatar.js'

// Problema da mochila 0/1: quais serviços contratar sem passar do orçamento mensal.

let contadorWorkloadId = 1

function copiarWorkload(w) {
  const { id, nome, instancia, custo, valor, categoria, vcpu, ram_gb } = w
  return { id, nome, instancia, custo, valor, categoria, vcpu, ram_gb }
}

function novoWorkload() {
  contadorWorkloadId += 1
  return {
    id: `w_${Date.now()}_${contadorWorkloadId}`,
    nome: 'Novo serviço',
    instancia: 'Básico',
    custo: 165,
    valor: 300,
    categoria: 'Uso geral',
    vcpu: 2,
    ram_gb: 4,
  }
}

function razao(w) {
  return w.custo > 0 ? w.valor / w.custo : 0
}

function ordenarListaWorkloads(lista, criterio) {
  const copia = [...lista]
  if (criterio === 'razao_desc') {
    return copia.sort((a, b) => razao(b) - razao(a) || b.valor - a.valor)
  }
  if (criterio === 'custo_asc') {
    return copia.sort((a, b) => a.custo - b.custo || b.valor - a.valor)
  }
  if (criterio === 'custo_desc') {
    return copia.sort((a, b) => b.custo - a.custo || b.valor - a.valor)
  }
  if (criterio === 'valor_desc') {
    return copia.sort((a, b) => b.valor - a.valor || a.custo - b.custo)
  }
  return copia
}

export default function Orcamento() {
  const {
    presets,
    erro: erroPresets,
    carregando: carregandoPresets,
    atualizandoPrecos,
    recarregar,
  } = usePresets()
  const [cenarioId, setCenarioId] = useState('')
  const [orcamento, setOrcamento] = useState(1000)
  const [modoDp, setModoDp] = useState('iterativo')
  const [workloads, setWorkloads] = useState([])
  const [ordenacao, setOrdenacao] = useState('original')
  const [filtroTexto, setFiltroTexto] = useState('')
  const [filtroCategoria, setFiltroCategoria] = useState('todas')
  const [autoCalcular, setAutoCalcular] = useState(true)
  const [resultado, setResultado] = useState(null)
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)
  const prontoParaAuto = useRef(false)

  const cenarios = presets?.cenarios_orcamento ?? []
  const catalogoInfo = presets?.catalogo_aws ?? null
  const catalogo = catalogoInfo?.instancias ?? []
  const cenario = cenarios.find((c) => c.id === cenarioId)

  const categorias = Array.from(new Set(workloads.map((w) => w.categoria).filter(Boolean)))

  function aplicarCenario(id) {
    const escolhido = cenarios.find((c) => c.id === id)
    if (!escolhido) return
    prontoParaAuto.current = false
    setCenarioId(id)
    setOrdenacao('original')
    setFiltroTexto('')
    setFiltroCategoria('todas')
    setOrcamento(escolhido.orcamento)
    setWorkloads(escolhido.workloads.map(copiarWorkload))
    setResultado(null)
    setErro('')
  }

  useEffect(() => {
    if (cenarios.length && !cenarioId) aplicarCenario(cenarios[0].id)
  }, [presets])

  function editarPorId(id, campo, valor) {
    prontoParaAuto.current = true
    setWorkloads((lista) =>
      lista.map((w) => {
        if (w.id !== id) return w
        const atualizado = { ...w, [campo]: valor }
        // Trocar a instância puxa o preço do catálogo, se ela existir lá.
        if (campo === 'instancia') {
          const doCatalogo = catalogo.find((inst) => inst.instancia === valor)
          if (doCatalogo) {
            atualizado.custo = doCatalogo.custo_mensal
            atualizado.categoria = doCatalogo.categoria ?? atualizado.categoria
            atualizado.vcpu = doCatalogo.vcpu ?? atualizado.vcpu
            atualizado.ram_gb = doCatalogo.ram_gb ?? atualizado.ram_gb
          }
        }
        return atualizado
      }),
    )
  }

  function removerPorId(id) {
    prontoParaAuto.current = true
    setWorkloads((lista) => lista.filter((w) => w.id !== id))
  }

  function adicionarServico() {
    prontoParaAuto.current = true
    const basico = catalogo.find((i) => i.instancia === 'Básico')
    const item = novoWorkload()
    if (basico) item.custo = basico.custo_mensal
    setWorkloads((lista) => [...lista, item])
  }

  function mudarOrdenacao(novoCriterio) {
    if (resultado) prontoParaAuto.current = true
    setOrdenacao(novoCriterio)
    if (novoCriterio === 'original' && cenario) {
      const ordemBase = new Map(cenario.workloads.map((w, idx) => [w.id, idx]))
      setWorkloads((lista) =>
        [...lista].sort((a, b) => (ordemBase.get(a.id) ?? 999) - (ordemBase.get(b.id) ?? 999)),
      )
      return
    }
    setWorkloads((lista) => ordenarListaWorkloads(lista, novoCriterio))
  }

  async function otimizar(modo = modoDp, orc = orcamento, lista = workloads) {
    setCarregando(true)
    setErro('')
    try {
      const dados = await otimizarOrcamento({ orcamento: orc, workloads: lista, modo_dp: modo })
      setResultado({ ...dados, itensCalculados: lista })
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
    if (!workloads.length || orcamento < 0 || orcamento > 10000) return
    if (workloads.some((w) => w.custo < 0 || w.valor < 0)) return
    const timer = setTimeout(() => {
      otimizar(modoDp, orcamento, workloads)
    }, 200)
    return () => clearTimeout(timer)
  }, [orcamento, workloads, modoDp, autoCalcular])

  function trocarModoDp(novoModo) {
    setModoDp(novoModo)
    if (resultado && workloads.length) otimizar(novoModo, orcamento, workloads)
  }

  function alterarOrcamento(novoValor) {
    prontoParaAuto.current = true
    const ajustado = Math.max(0, Math.min(10000, novoValor))
    setOrcamento(ajustado)
  }

  const termo = filtroTexto.trim().toLowerCase()
  const workloadsVisiveis = workloads.filter((w) => {
    if (filtroCategoria !== 'todas' && w.categoria !== filtroCategoria) return false
    if (!termo) return true
    return w.nome.toLowerCase().includes(termo) || w.instancia.toLowerCase().includes(termo)
  })

  const origemApi = catalogoInfo?.origem === 'api'

  return (
    <div className="pagina">
      <header className="pagina-topo">
        <h1>Orçamento de servidores</h1>
        <p>Com o dinheiro que dá para gastar no mês, quais serviços colocar no ar para ter o maior retorno? Problema da mochila 0/1.</p>
      </header>

      <Aviso tipo="info">{carregandoPresets ? 'Carregando cenários e catálogo do servidor…' : ''}</Aviso>
      {erroPresets && (
        <div className="aviso aviso-erro aviso-com-acao" role="alert">
          <span>{erroPresets}</span>
          <button type="button" className="botao botao-secundario" onClick={() => recarregar()}>
            Tentar novamente
          </button>
        </div>
      )}

      <section className="bloco">
        <div className="bloco-topo-linha">
          <h2>Dados</h2>
          {catalogoInfo && (
            <div className="origem-precos" title={catalogoInfo.fonte}>
              <span className={`origem-selo ${origemApi ? 'origem-api' : 'origem-local'}`}>
                {catalogoInfo.origem_label ?? 'Preços: Catálogo local'}
              </span>
              <button
                type="button"
                className="botao-texto"
                onClick={() => recarregar({ atualizarPrecos: true })}
                disabled={atualizandoPrecos || carregandoPresets}
              >
                {atualizandoPrecos ? 'Atualizando…' : 'Atualizar preços'}
              </button>
            </div>
          )}
        </div>

        <div className="grade-campos">
          {cenarios.length > 0 && <SeletorCenario cenarios={cenarios} valor={cenarioId} aoMudar={aplicarCenario} />}
          <label className="campo">
            <span className="campo-rotulo">Orçamento W (R$/mês): {formatarReais(orcamento)}</span>
            <div className="campo-orcamento-grupo">
              <input
                type="range"
                min="0"
                max="10000"
                step="50"
                value={orcamento}
                aria-label="Controle deslizante do orçamento"
                onChange={(e) => alterarOrcamento(paraInteiro(e.target.value))}
              />
              <input
                type="number"
                min="0"
                max="10000"
                step="50"
                className="numero campo-orcamento-num"
                value={orcamento}
                onChange={(e) => alterarOrcamento(paraInteiro(e.target.value))}
              />
            </div>
          </label>
          <SeletorModoDp valor={modoDp} aoMudar={trocarModoDp} consistencia={resultado?.consistencia_pd} />
        </div>
        {cenario && <p className="descricao-cenario">{cenario.descricao}</p>}

        <div className="barra-filtros">
          <label className="campo-inline">
            <span>Ordenar serviços</span>
            <select value={ordenacao} onChange={(e) => mudarOrdenacao(e.target.value)}>
              <option value="original">Ordem do cenário</option>
              <option value="razao_desc">Razão valor/custo ↓ (ordem gulosa)</option>
              <option value="custo_asc">Custo (crescente ↑)</option>
              <option value="custo_desc">Custo (decrescente ↓)</option>
              <option value="valor_desc">Retorno (decrescente ↓)</option>
            </select>
          </label>

          {categorias.length > 1 && (
            <label className="campo-inline">
              <span>Categoria</span>
              <select value={filtroCategoria} onChange={(e) => setFiltroCategoria(e.target.value)}>
                <option value="todas">Todas</option>
                {categorias.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </label>
          )}

          <label className="campo-inline campo-busca">
            <span>Filtrar</span>
            <input
              type="search"
              placeholder="Buscar serviço ou plano…"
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
                <th>Serviço</th>
                <th>Plano</th>
                <th className="numero">Custo (R$/mês)</th>
                <th className="numero">Retorno (R$/mês)</th>
                <th className="numero">Retorno por real</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {workloadsVisiveis.map((w) => (
                <tr key={w.id}>
                  <td><input value={w.nome} onChange={(e) => editarPorId(w.id, 'nome', e.target.value)} /></td>
                  <td><input list="instancias" value={w.instancia} onChange={(e) => editarPorId(w.id, 'instancia', e.target.value)} /></td>
                  <td><input type="number" min="0" className="numero" value={w.custo} onChange={(e) => editarPorId(w.id, 'custo', paraInteiro(e.target.value))} /></td>
                  <td><input type="number" min="0" className="numero" value={w.valor} onChange={(e) => editarPorId(w.id, 'valor', paraInteiro(e.target.value))} /></td>
                  <td className="numero">{w.custo > 0 ? (w.valor / w.custo).toFixed(2).replace('.', ',') : '—'}</td>
                  <td><button className="botao-icone" title="Remover" aria-label="Remover" onClick={() => removerPorId(w.id)}>×</button></td>
                </tr>
              ))}
              {workloadsVisiveis.length === 0 && (
                <tr>
                  <td colSpan={6} className="tabela-vazia">
                    {workloads.length === 0
                      ? 'Nenhum serviço cadastrado. Clique em "Adicionar serviço" para montar seu cenário.'
                      : 'Nenhum serviço corresponde ao filtro.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <datalist id="instancias">
            {catalogo.map((inst) => (
              <option key={inst.instancia} value={inst.instancia}>{formatarReais(inst.custo_mensal)}/mês</option>
            ))}
          </datalist>
        </div>

        <div className="acoes">
          <button type="button" className="botao botao-secundario" onClick={adicionarServico} disabled={carregandoPresets}>
            Adicionar serviço
          </button>
          <button
            type="button"
            className="botao botao-secundario"
            onClick={() => {
              prontoParaAuto.current = false
              setWorkloads([])
              setResultado(null)
              setErro('')
            }}
            disabled={!workloads.length}
          >
            Limpar lista
          </button>
          {cenario && (
            <button type="button" className="botao botao-secundario" onClick={() => aplicarCenario(cenario.id)}>
              Restaurar cenário
            </button>
          )}
          <button type="button" className="botao" onClick={() => otimizar()} disabled={carregando || carregandoPresets || !workloads.length}>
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

function resumirNomes(lista) {
  return lista.map((item) => item.nome).join(', ')
}

function montarResumoOrcamento({ pd, guloso, comparativo, cenario }) {
  const selecionados = pd.itens_selecionados
    .map((w) => `- ${w.nome} (${w.instancia}): custo ${formatarReais(w.custo)} · retorno +${formatarReais(w.valor)}`)
    .join('\n')
  const economiaOuGanho = comparativo.pd_venceu
    ? `Ganho da PD sobre o guloso: +${formatarReais(comparativo.ganho_valor_absoluto)}/mês (${formatarPercentual(comparativo.ganho_percentual)})`
    : 'Empate entre PD e heurística gulosa neste cenário.'

  return [
    `CloudPilot · Resumo de Alocação de Orçamento${cenario ? ` (${cenario.titulo})` : ''}`,
    `Orçamento W: ${formatarReais(pd.orcamento)}/mês | Custo alocado pela PD: ${formatarReais(pd.custo_total)}/mês`,
    `Retorno ótimo (PD): ${formatarReais(pd.valor_total)}/mês | Guloso: ${formatarReais(guloso.valor_total)}/mês`,
    economiaOuGanho,
    'Serviços alocados pela PD:',
    selecionados || '- Nenhum',
  ].join('\n')
}

function Resultados({ resultado, cenario, aoSelecionarModo, carregando }) {
  const [copiado, setCopiado] = useState(false)
  const { itensCalculados: itens, pd, guloso, comparativo, consistencia_pd: consistencia } = resultado
  const modoCalculado = consistencia?.abordagem_principal ?? (pd.algoritmo.includes('memoizado') ? 'memoizado' : 'iterativo')
  const idsPd = new Set(pd.itens_selecionados.map((w) => w.id))
  const idsGuloso = new Set(guloso.itens_selecionados.map((w) => w.id))
  const soNaPd = pd.itens_selecionados.filter((w) => !idsGuloso.has(w.id))
  const soNoGuloso = guloso.itens_selecionados.filter((w) => !idsPd.has(w.id))

  const armadilha = comparativo.pd_venceu
    ? {
        titulo: `Custo da armadilha gulosa: ${formatarReais(comparativo.ganho_valor_absoluto)}/mês deixados na mesa`,
        ehCenarioArmadilha: Boolean(cenario?.destaque_adversarial),
        descricao: [
          soNoGuloso.length ? `O guloso priorizou ${resumirNomes(soNoGuloso)} pela razão retorno/custo` : '',
          soNaPd.length ? `e acabou deixando de fora ${resumirNomes(soNaPd)}.` : '',
        ]
          .filter(Boolean)
          .join(' '),
        perdas: [
          {
            nome: 'Guloso (retorno por real)',
            perda: comparativo.ganho_valor_absoluto,
            percentual: pd.valor_total > 0 ? (comparativo.ganho_valor_absoluto / pd.valor_total) * 100 : 0,
          },
        ],
      }
    : null

  async function copiarResumo() {
    const ok = await copiarTexto(montarResumoOrcamento({ pd, guloso, comparativo, cenario }))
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
        {comparativo.pd_venceu
          ? `A programação dinâmica rende ${formatarReais(comparativo.ganho_valor_absoluto)} a mais por mês que o guloso, ${formatarPercentual(comparativo.ganho_percentual)} de ganho.`
          : 'Neste caso os dois chegaram ao mesmo retorno. Experimente o cenário de armadilha.'}
      </p>

      <Placar
        armadilha={armadilha}
        linhas={[
          {
            nome: 'Programação dinâmica',
            detalhe: `${pd.itens_selecionados.length} de ${itens.length} serviços · ${formatarReais(pd.custo_total)} gastos`,
            valor: pd.valor_total,
            ganho: comparativo.pd_venceu ? comparativo.ganho_valor_absoluto : 0,
            tipo: 'pd',
          },
          {
            nome: 'Guloso (retorno por real)',
            detalhe: `${guloso.itens_selecionados.length} de ${itens.length} serviços · ${formatarReais(guloso.custo_total)} gastos`,
            valor: guloso.valor_total,
            diferenca: comparativo.pd_venceu ? -comparativo.ganho_valor_absoluto : 0,
            tipo: 'guloso',
          },
        ]}
      />

      <h3>A tabela da programação dinâmica</h3>
      <TabelaMochila tabela={pd.tabela_dp} itens={itens} orcamento={pd.orcamento} />

      {comparativo.pd_venceu && (soNaPd.length > 0 || soNoGuloso.length > 0) && (
        <div className="diferenca-escolhas" aria-label="Diferença entre as escolhas">
          {soNaPd.length > 0 && (
            <p>
              <strong className="cor-pd">Só a PD encaixou:</strong>{' '}
              {soNaPd.map((w) => `${w.nome} (+${formatarReais(w.valor)})`).join(', ')}
            </p>
          )}
          {soNoGuloso.length > 0 && (
            <p>
              <strong className="cor-guloso">Isca escolhida só pelo guloso:</strong>{' '}
              {soNoGuloso.map((w) => `${w.nome} (+${formatarReais(w.valor)})`).join(', ')}
            </p>
          )}
        </div>
      )}

      <div className="escolhas">
        {[
          { dados: pd, nome: 'Programação dinâmica', tipo: 'pd', outroIds: idsGuloso },
          { dados: guloso, nome: 'Guloso', tipo: 'guloso', outroIds: idsPd },
        ].map(({ dados, nome, tipo, outroIds }) => (
          <div key={nome} className={`escolha escolha-${tipo}`}>
            <div className="escolha-topo">
              <h4>{nome}</h4>
              <span className={`escolha-retorno ${tipo === 'pd' ? 'cor-pd' : 'cor-guloso'}`}>
                Retorno: {formatarReais(dados.valor_total)}
              </span>
            </div>
            <ul>
              {dados.itens_selecionados.map((w) => {
                const exclusivo = !outroIds.has(w.id)
                return (
                  <li key={w.id} className={exclusivo ? `escolha-item-exclusivo-${tipo}` : ''}>
                    <span>
                      {w.nome} <small>{w.instancia}</small>
                      {exclusivo && (
                        <span className={`escolha-tag escolha-tag-${tipo}`}>
                          {tipo === 'pd' ? 'Exclusivo da PD' : 'Só no guloso'}
                        </span>
                      )}
                    </span>
                    <span className="numero">
                      {formatarReais(w.custo)} → +{formatarReais(w.valor)}
                    </span>
                  </li>
                )
              })}
            </ul>
            <p className="escolha-uso">
              <span className="escolha-medidor"><span style={{ width: `${Math.min(100, dados.orcamento ? (dados.custo_total / dados.orcamento) * 100 : 0)}%` }} /></span>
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
