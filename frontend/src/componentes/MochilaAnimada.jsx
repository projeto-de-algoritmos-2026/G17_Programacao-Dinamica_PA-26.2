import { useEffect, useState } from 'react'

import { preencherMochila, reconstruirMochila } from '../utils/mochila.js'

// Exemplo pequeno, em centenas de reais, montado para o guloso errar:
// os Lembretes têm o melhor retorno por real e ocupam o espaço da dupla ótima.
const ITENS = [
  { nome: 'Lembretes', custo: 1, valor: 2 },
  { nome: 'Loja', custo: 3, valor: 5 },
  { nome: 'Agenda', custo: 3, valor: 5 },
  { nome: 'Site', custo: 2, valor: 2 },
]
const CAPACIDADE = 6
const DP = preencherMochila(ITENS, CAPACIDADE)
const { caminho, escolhidos } = reconstruirMochila(DP, ITENS, CAPACIDADE)
const CAMINHO = new Set(caminho.map(([i, w]) => `${i}:${w}`))
const LARGURA = CAPACIDADE + 1
const TOTAL = DP.length * LARGURA

function semMovimento() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

// A única animação do site: a tabela se preenche linha a linha, como o
// algoritmo faz, e depois o caminho de volta aparece.
export default function MochilaAnimada() {
  const [preenchidas, setPreenchidas] = useState(() => (semMovimento() ? TOTAL : 0))
  const [rodada, setRodada] = useState(0)
  const [soCaminho, setSoCaminho] = useState(false)
  const pronto = preenchidas >= TOTAL

  useEffect(() => {
    if (semMovimento()) return
    setPreenchidas(0)
    const id = setInterval(() => {
      setPreenchidas((n) => {
        if (n >= TOTAL) {
          clearInterval(id)
          return n
        }
        return n + 1
      })
    }, 55)
    return () => clearInterval(id)
  }, [rodada])

  return (
    <figure className="demo">
      <div className="demo-grade" style={{ gridTemplateColumns: `6.5rem repeat(${LARGURA}, 1fr)` }}>
        <span />
        {Array.from({ length: LARGURA }, (_, w) => (
          <span key={w} className="demo-coluna">{w * 100}</span>
        ))}
        {DP.map((linha, i) => (
          <div key={i} style={{ display: 'contents' }}>
            <span
              className={`demo-rotulo ${pronto && i > 0 && escolhidos.has(i - 1) ? 'demo-escolhido' : ''} ${
                pronto && soCaminho && i > 0 && !escolhidos.has(i - 1) ? 'demo-atenuado' : ''
              }`}
            >
              {i === 0 ? '—' : ITENS[i - 1].nome}
            </span>
            {linha.map((v, w) => {
              const k = i * LARGURA + w
              const visivel = k < preenchidas
              const atual = k === preenchidas - 1 && !pronto
              const destaque = pronto && CAMINHO.has(`${i}:${w}`)
              const atenuado = pronto && soCaminho && !destaque
              return (
                <span
                  key={w}
                  className={`demo-celula ${visivel ? 'visivel' : ''} ${atual ? 'atual' : ''} ${
                    destaque ? 'caminho' : ''
                  } ${atenuado ? 'atenuado' : ''}`}
                  style={{ '--t': v / 10 }}
                >
                  {visivel ? v * 100 : ''}
                </span>
              )
            })}
          </div>
        ))}
      </div>
      <figcaption>
        <span>
          Orçamento de R$ 600. O guloso pega os Lembretes primeiro e chega a <b className="cor-guloso">R$ 900</b>.
          A tabela mostra que Loja + Agenda dão <b className="cor-pd">R$ 1.000</b>.
        </span>
        <span className="demo-controles">
          <button
            type="button"
            className="botao-texto"
            onClick={() => setSoCaminho((v) => !v)}
            disabled={!pronto}
          >
            {soCaminho ? 'Mostrar tudo' : 'Só backtracking'}
          </button>
          <button type="button" className="botao-texto" onClick={() => setRodada((r) => r + 1)} disabled={!pronto}>
            Rodar de novo
          </button>
        </span>
      </figcaption>
    </figure>
  )
}
