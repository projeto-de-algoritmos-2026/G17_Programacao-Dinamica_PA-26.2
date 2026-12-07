import { useEffect, useState } from 'react'

import { mdc, reconstruirMochila } from '../utils/mochila.js'
import { formatarReais } from '../utils/formatar.js'

const MAX_COLUNAS_RESUMO = 13
const COLUNAS_POR_PAGINA = 10
const numero = new Intl.NumberFormat('pt-BR')

function gerarColunasBase(itens, orcamento) {
  if (orcamento <= 0) return [0]
  const passo = Math.max(1, itens.reduce((g, it) => (it.custo > 0 ? mdc(g, it.custo) : g), orcamento))
  const colunas = []
  for (let w = 0; w <= orcamento; w += passo) colunas.push(w)
  if (colunas[colunas.length - 1] !== orcamento) colunas.push(orcamento)
  return colunas
}

function resumirColunas(todas, caminhoWs) {
  if (todas.length <= MAX_COLUNAS_RESUMO) return todas
  const passo = Math.ceil((todas.length - 1) / (MAX_COLUNAS_RESUMO - 1))
  const selecionadas = new Set([0, todas[todas.length - 1]])
  for (let idx = 0; idx < todas.length; idx += passo) {
    selecionadas.add(todas[idx])
  }
  // Garante que as colunas exatas visitadas pelo backtracking apareçam quando couberem.
  if (caminhoWs.length <= 8) {
    for (const w of caminhoWs) selecionadas.add(w)
  }
  return Array.from(selecionadas).sort((a, b) => a - b)
}

// A tabela dp[i][w] que o backend calculou: linha i = primeiros i serviços,
// coluna w = orçamento disponível. O tom de azul é o valor; o contorno é o
// caminho que a reconstrução percorre para descobrir o que entrou.
// No modo memoizado, células nunca visitadas (null) são sinalizadas com "—".
export default function TabelaMochila({ tabela, itens, orcamento }) {
  const [apenasBacktracking, setApenasBacktracking] = useState(false)
  const [modoColunas, setModoColunas] = useState('resumo')
  const [pagina, setPagina] = useState(0)

  const valida = Boolean(tabela?.length && tabela.length === itens.length + 1 && (tabela[0]?.length ?? 0) > orcamento)

  const todasColunas = valida ? gerarColunasBase(itens, orcamento) : [0]
  const totalPaginas = Math.max(1, Math.ceil(todasColunas.length / COLUNAS_POR_PAGINA))

  useEffect(() => {
    setPagina((atual) => Math.min(atual, Math.max(0, totalPaginas - 1)))
  }, [orcamento, itens.length, totalPaginas])

  if (!valida) return null

  const { caminho, escolhidos } = reconstruirMochila(tabela, itens, orcamento)
  const caminhoWs = Array.from(new Set(caminho.map(([, w]) => w)))
  const colunasResumo = resumirColunas(todasColunas, caminhoWs)
  const precisaPaginar = todasColunas.length > COLUNAS_POR_PAGINA

  const paginaSegura = Math.min(pagina, totalPaginas - 1)
  const colunas =
    modoColunas === 'paginado' && precisaPaginar
      ? todasColunas.slice(paginaSegura * COLUNAS_POR_PAGINA, (paginaSegura + 1) * COLUNAS_POR_PAGINA)
      : colunasResumo

  const maior = Math.max(1, tabela[tabela.length - 1][orcamento] ?? 0)
  const temNaoVisitadas = tabela.some((linha) => linha.some((v) => v === null || v === undefined))

  // célula do caminho -> coluna exata (no paginado) ou mais próxima (no resumo amostrado)
  const noCaminho = new Set()
  for (const [i, w] of caminho) {
    const exata = colunas.indexOf(w)
    if (exata !== -1) {
      noCaminho.add(`${i}:${exata}`)
    } else if (modoColunas === 'resumo') {
      const c = colunas.reduce((m, cw, k) => (Math.abs(cw - w) < Math.abs(colunas[m] - w) ? k : m), 0)
      noCaminho.add(`${i}:${c}`)
    }
  }
  const amostrada = colunas.length < todasColunas.length

  return (
    <figure className="tabela-dp">
      <div className="tdp-controles">
        <label className="campo-check">
          <input
            type="checkbox"
            checked={apenasBacktracking}
            onChange={(e) => setApenasBacktracking(e.target.checked)}
          />
          <span>Destacar apenas o caminho de backtracking</span>
        </label>

        {precisaPaginar && (
          <div className="tdp-paginacao-barra">
            <div className="tdp-modo-grupo" role="group" aria-label="Modo de exibição das colunas">
              <button
                type="button"
                className={`botao-mini ${modoColunas === 'resumo' ? 'ativo' : ''}`}
                onClick={() => setModoColunas('resumo')}
              >
                Resumo ({colunasResumo.length} cols)
              </button>
              <button
                type="button"
                className={`botao-mini ${modoColunas === 'paginado' ? 'ativo' : ''}`}
                onClick={() => setModoColunas('paginado')}
              >
                Paginado ({todasColunas.length} cols)
              </button>
            </div>

            {modoColunas === 'paginado' && (
              <div className="tdp-paginas">
                <button
                  type="button"
                  className="botao-mini"
                  disabled={paginaSegura === 0}
                  onClick={() => setPagina((p) => Math.max(0, p - 1))}
                >
                  ← Anterior
                </button>
                <span className="tdp-pagina-info">
                  Página {paginaSegura + 1} de {totalPaginas}
                </span>
                <button
                  type="button"
                  className="botao-mini"
                  disabled={paginaSegura >= totalPaginas - 1}
                  onClick={() => setPagina((p) => Math.min(totalPaginas - 1, p + 1))}
                >
                  Próxima →
                </button>
                {paginaSegura < totalPaginas - 1 && (
                  <button
                    type="button"
                    className="botao-mini"
                    onClick={() => setPagina(totalPaginas - 1)}
                  >
                    Ir para W = {numero.format(orcamento)}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="tdp-legenda" aria-label="Legenda da tabela">
        <span><i className="tdp-amostra tdp-amostra-caminho" /> Caminho da reconstrução</span>
        {temNaoVisitadas && (
          <span><i className="tdp-amostra tdp-amostra-nao-visitada" /> Estado não visitado (memoização sob demanda)</span>
        )}
      </div>

      <div className="tabela-dp-rolagem">
        <div
          className="tabela-dp-grade"
          style={{ gridTemplateColumns: `minmax(8.5rem, 14rem) repeat(${colunas.length}, minmax(3.2rem, 1fr))` }}
        >
          <span className="tdp-canto">serviço ↓ · orçamento →</span>
          {colunas.map((w) => (
            <span key={w} className="tdp-coluna">{numero.format(w)}</span>
          ))}

          {tabela.map((linha, i) => {
            const itemEscolhido = i > 0 && escolhidos.has(i - 1)
            const rotuloAtenuado = apenasBacktracking && i > 0 && !itemEscolhido
            return (
              <div key={i} className="tdp-linha" style={{ display: 'contents' }}>
                <span className={`tdp-rotulo ${itemEscolhido ? 'tdp-escolhido' : ''} ${rotuloAtenuado ? 'tdp-rotulo-atenuado' : ''}`}>
                  <span className="tdp-i">{i}</span>
                  {i === 0 ? 'nenhum serviço' : itens[i - 1].nome}
                </span>
                {colunas.map((w, c) => {
                  const valor = linha[w]
                  const naoVisitada = valor === null || valor === undefined
                  const caminhoAqui = noCaminho.has(`${i}:${c}`)
                  const celulaAtenuada = apenasBacktracking && !caminhoAqui
                  return (
                    <span
                      key={w}
                      className={`tdp-celula ${naoVisitada ? 'tdp-nao-visitada' : ''} ${
                        caminhoAqui ? 'tdp-caminho' : ''
                      } ${celulaAtenuada ? 'tdp-atenuada' : ''}`}
                      style={naoVisitada ? undefined : { '--t': valor / maior }}
                      title={
                        naoVisitada
                          ? `dp[${i}][${w}] — não visitado (memoização sob demanda)`
                          : `dp[${i}][${w}] = ${formatarReais(valor)}`
                      }
                    >
                      {naoVisitada ? '—' : numero.format(valor)}
                    </span>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
      <figcaption>
        Cada célula é o maior retorno possível usando só os primeiros <i>i</i> serviços com até <i>w</i> reais.
        A resposta fica na coluna do orçamento final (<i>W</i> = {formatarReais(orcamento)}). As células contornadas são
        o caminho de volta: onde o valor muda de uma linha para a de cima, o serviço daquela linha entrou.
        {temNaoVisitadas && ' Células marcadas com “—” não precisaram ser calculadas pela memoização top-down.'}
        {amostrada &&
          ` Mostrando ${colunas.length} de ${todasColunas.length} colunas (alterne para "Paginado" para percorrer todas).`}
      </figcaption>
    </figure>
  )
}
