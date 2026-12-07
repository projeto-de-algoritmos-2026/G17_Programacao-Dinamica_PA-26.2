import { mdc, reconstruirMochila } from '../utils/mochila.js'
import { formatarReais } from '../utils/formatar.js'

const MAX_COLUNAS = 21
const numero = new Intl.NumberFormat('pt-BR')

// Colunas de orçamento: o passo é o mdc dos custos, para cada coluna ser um
// valor que a tabela de fato usa. Se ficar largo demais, pula colunas,
// sempre terminando no orçamento total.
function colunasDe(itens, orcamento) {
  if (orcamento <= 0) return [0]
  let passo = itens.reduce((g, it) => (it.custo > 0 ? mdc(g, it.custo) : g), orcamento)
  const total = orcamento / passo
  if (total + 1 > MAX_COLUNAS) passo *= Math.ceil(total / (MAX_COLUNAS - 1))
  const colunas = []
  for (let w = orcamento; w >= 0; w -= passo) colunas.unshift(w)
  if (colunas[0] !== 0) colunas.unshift(0)
  return colunas
}

// A tabela dp[i][w] que o backend calculou: linha i = primeiros i serviços,
// coluna w = orçamento disponível. O tom de azul é o valor; o contorno é o
// caminho que a reconstrução percorre para descobrir o que entrou.
// No modo memoizado, células nunca visitadas (null) são sinalizadas com "—".
export default function TabelaMochila({ tabela, itens, orcamento }) {
  if (!tabela?.length) return null
  const colunas = colunasDe(itens, orcamento)
  const { caminho, escolhidos } = reconstruirMochila(tabela, itens, orcamento)
  const maior = Math.max(1, tabela[tabela.length - 1][orcamento] ?? 0)
  const temNaoVisitadas = tabela.some((linha) => linha.some((v) => v === null || v === undefined))

  // célula do caminho -> coluna mais próxima na grade mostrada
  const noCaminho = new Set(
    caminho.map(([i, w]) => {
      const c = colunas.reduce((m, cw, k) => (Math.abs(cw - w) < Math.abs(colunas[m] - w) ? k : m), 0)
      return `${i}:${c}`
    }),
  )
  const amostrada = colunas.length > 1 && colunas[1] - colunas[0] !== colunas.at(-1) - colunas.at(-2)

  return (
    <figure className="tabela-dp">
      <div className="tdp-legenda" aria-label="Legenda da tabela">
        <span><i className="tdp-amostra tdp-amostra-caminho" /> Caminho da reconstrução</span>
        {temNaoVisitadas && (
          <span><i className="tdp-amostra tdp-amostra-nao-visitada" /> Estado não visitado (memoização sob demanda)</span>
        )}
      </div>

      <div className="tabela-dp-rolagem">
        <div className="tabela-dp-grade" style={{ gridTemplateColumns: `minmax(8rem, 14rem) repeat(${colunas.length}, minmax(3.2rem, 1fr))` }}>
          <span className="tdp-canto">serviço ↓ · orçamento →</span>
          {colunas.map((w) => (
            <span key={w} className="tdp-coluna">{numero.format(w)}</span>
          ))}

          {tabela.map((linha, i) => (
            <div key={i} className="tdp-linha" style={{ display: 'contents' }}>
              <span className={`tdp-rotulo ${i > 0 && escolhidos.has(i - 1) ? 'tdp-escolhido' : ''}`}>
                <span className="tdp-i">{i}</span>
                {i === 0 ? 'nenhum serviço' : itens[i - 1].nome}
              </span>
              {colunas.map((w, c) => {
                const valor = linha[w]
                const naoVisitada = valor === null || valor === undefined
                const caminhoAqui = noCaminho.has(`${i}:${c}`)
                return (
                  <span
                    key={w}
                    className={`tdp-celula ${naoVisitada ? 'tdp-nao-visitada' : ''} ${caminhoAqui ? 'tdp-caminho' : ''}`}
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
          ))}
        </div>
      </div>
      <figcaption>
        Cada célula é o maior retorno possível usando só os primeiros <i>i</i> serviços com até <i>w</i> reais.
        A resposta fica no canto inferior direito. As células contornadas são o caminho de volta: onde o valor muda
        de uma linha para a de cima, o serviço daquela linha entrou.
        {temNaoVisitadas && ' Células marcadas com “—” não precisaram ser calculadas pela memoização top-down.'}
        {amostrada && ' Algumas colunas foram omitidas para caber na tela.'}
      </figcaption>
    </figure>
  )
}
